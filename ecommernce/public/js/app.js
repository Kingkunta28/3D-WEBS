import { get } from './api.js';
import { $, $$, html, icons, debounce, money } from './util.js';
import * as store from './store.js';
import { renderBag } from './components.js';
import { routes, notFound } from './pages/index.js';

/* ---------------- router ---------------- */
const main = $('#main');
let cleanup = null;
let navToken = 0;

function match(pathname) {
  for (const r of routes) {
    const m = pathname.match(r.pattern);
    if (m) return { route: r, params: m.groups || {} };
  }
  return { route: { render: notFound, title: 'Not found' }, params: {} };
}

export async function navigate(url, { replace = false, scroll = true } = {}) {
  const u = new URL(url, location.origin);
  if (u.origin !== location.origin) { location.href = url; return; }
  if (replace) history.replaceState({}, '', u.pathname + u.search + u.hash);
  else if (u.pathname + u.search !== location.pathname + location.search) history.pushState({}, '', u.pathname + u.search + u.hash);
  await render({ scroll });
}

async function render({ scroll = true } = {}) {
  const token = ++navToken;
  closeOverlays();
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } }
  cleanup = null;
  const { route, params } = match(location.pathname);
  document.body.dataset.page = route.name || 'page';
  main.setAttribute('aria-busy', 'true');
  try {
    const query = new URLSearchParams(location.search);
    const result = await route.render(main, { params, query, navigate, isCurrent: () => token === navToken });
    if (token !== navToken) { if (typeof result === 'function') result(); return; }
    cleanup = result;
  } catch (err) {
    if (token !== navToken) return;
    console.warn(err);
    const nf = err.status === 404;
    main.innerHTML = html`<section class="empty-state page-pad">
      <p class="eyebrow">${nf ? '404' : 'Error'}</p>
      <h1 class="display">${nf ? 'We couldn’t find that page.' : 'Something went wrong.'}</h1>
      <p class="muted">${err.message || ''}</p>
      <a class="btn" href="/shop" data-link>Continue shopping</a></section>`;
  } finally {
    if (token === navToken) main.removeAttribute('aria-busy');
  }
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  updateActiveTab();
}

document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.target && a.target !== '_self') return;
  const url = new URL(a.href, location.origin);
  if (url.origin !== location.origin || url.pathname.startsWith('/admin') || url.pathname.startsWith('/uploads') || a.hasAttribute('download')) return;
  e.preventDefault();
  navigate(url.href);
});
addEventListener('popstate', () => render({ scroll: false }));

/* ---------------- header ---------------- */
$('#menuBtn').innerHTML = icons.menu;
$('#searchBtn').innerHTML = icons.search;
$('#wishBtn').insertAdjacentHTML('afterbegin', icons.heart);
$('#accountBtn').innerHTML = icons.user;
$('#bagBtn').insertAdjacentHTML('afterbegin', icons.bag);
$('#bagClose').innerHTML = icons.close;
$('#searchClose').innerHTML = icons.close;

const tabs = $('#catTabs');
let categories = [];
async function loadCategories() {
  const { categories: tree } = await get('/categories');
  categories = tree;
  const visible = tree.filter(c => c.product_count > 0);
  tabs.insertAdjacentHTML('beforeend', html`
    <a href="/shop" data-link data-slug="">Shop all</a>
    ${visible.map(c => html`<a href="/category/${c.slug}" data-link data-slug="${c.slug}">${c.name}</a>`)}`);
  $('#mobileMenu').innerHTML = html`
    <a href="/shop" data-link>Shop all</a>
    ${visible.map(c => html`<a href="/category/${c.slug}" data-link>${c.name}</a>
      ${c.children.filter(ch => ch.product_count > 0).map(ch => html`<a class="sub" href="/category/${ch.slug}" data-link>${ch.name}</a>`)}`)}
    <hr><a href="/wishlist" data-link>Wishlist</a><a href="/account" data-link>Account &amp; orders</a>`;
  updateActiveTab();
}
export const getCategories = () => categories;

function topSlugFor(slug) {
  for (const c of categories) {
    if (c.slug === slug) return c.slug;
    const stack = [...c.children];
    while (stack.length) { const n = stack.pop(); if (n.slug === slug) return c.slug; stack.push(...n.children); }
  }
  return null;
}
function updateActiveTab() {
  const path = location.pathname;
  let slug = null;
  if (path === '/shop') slug = '';
  else if (path.startsWith('/category/')) slug = topSlugFor(decodeURIComponent(path.split('/')[2] || ''));
  else if (path.startsWith('/product/')) slug = document.body.dataset.topCategory ? topSlugFor(document.body.dataset.topCategory) : null;
  const links = $$('a', tabs);
  links.forEach(a => a.classList.toggle('on', slug !== null && a.dataset.slug === slug));
  movePill();
}
export function setTopCategory(slug) { document.body.dataset.topCategory = slug || ''; updateActiveTab(); }
function movePill() {
  const pill = $('.pill', tabs);
  const on = $('a.on', tabs);
  if (!on) { pill.style.opacity = '0'; return; }
  pill.style.opacity = '1';
  pill.style.width = `${on.offsetWidth}px`;
  pill.style.transform = `translateX(${on.offsetLeft}px)`;
}
addEventListener('resize', debounce(movePill, 100));

function updateBadges() {
  const n = store.state.cart.totals.item_count || 0;
  const b = $('#bagBtn .badge');
  b.hidden = !n; b.textContent = n;
  $('#bagBtn').setAttribute('aria-label', `Shopping bag, ${n} item${n === 1 ? '' : 's'}`);
  const w = store.state.wishlist.size;
  const wb = $('#wishBtn .badge');
  wb.hidden = !w; wb.textContent = w;
}
store.on('cart', () => { updateBadges(); if (drawerOpen) renderBag($('#bagBody'), { compact: true }); });
store.on('wishlist', updateBadges);
store.on('user', () => $('#accountBtn').setAttribute('aria-label', store.state.user ? `Account (${store.state.user.name})` : 'Sign in'));

/* ---------------- overlays ---------------- */
const scrim = $('#scrim');
const drawer = $('#bagDrawer');
let drawerOpen = false;
let lastFocus = null;

export function openBag() {
  lastFocus = document.activeElement;
  drawerOpen = true;
  renderBag($('#bagBody'), { compact: true });
  drawer.removeAttribute('inert');
  drawer.setAttribute('aria-hidden', 'false');
  drawer.classList.add('open');
  scrim.hidden = false;
  requestAnimationFrame(() => scrim.classList.add('on'));
  $('#bagBtn').setAttribute('aria-expanded', 'true');
  $('#bagClose').focus();
}
function closeBag() {
  if (!drawerOpen) return;
  drawerOpen = false;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.setAttribute('inert', '');
  $('#bagBtn').setAttribute('aria-expanded', 'false');
  hideScrim();
  lastFocus?.focus?.();
}
function hideScrim() {
  scrim.classList.remove('on');
  setTimeout(() => { if (!drawerOpen && $('#mobileMenu').hidden) scrim.hidden = true; }, 250);
}
$('#bagBtn').addEventListener('click', openBag);
$('#bagClose').addEventListener('click', closeBag);
scrim.addEventListener('click', closeOverlays);

const menu = $('#mobileMenu');
$('#menuBtn').addEventListener('click', () => {
  const open = menu.hidden;
  menu.hidden = !open;
  $('#menuBtn').setAttribute('aria-expanded', String(open));
  if (open) { scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('on')); } else hideScrim();
});

const searchLayer = $('#searchLayer');
const searchInput = $('#searchInput');
const searchResults = $('#searchResults');
function openSearch() {
  searchLayer.hidden = false;
  requestAnimationFrame(() => searchLayer.classList.add('on'));
  searchInput.focus();
  searchInput.select();
}
function closeSearch() {
  if (searchLayer.hidden) return;
  searchLayer.classList.remove('on');
  setTimeout(() => { searchLayer.hidden = true; }, 200);
}
$('#searchBtn').addEventListener('click', openSearch);
$('#searchClose').addEventListener('click', closeSearch);
searchLayer.addEventListener('click', e => { if (e.target === searchLayer) closeSearch(); });
let searchAbort;
const liveSearch = debounce(async () => {
  const term = searchInput.value.trim();
  if (term.length < 2) { searchResults.innerHTML = ''; return; }
  searchAbort?.abort();
  searchAbort = new AbortController();
  try {
    const r = await get(`/products?q=${encodeURIComponent(term)}&limit=6`, { signal: searchAbort.signal });
    searchResults.innerHTML = r.items.length
      ? html`<div class="search-grid">${r.items.map(p => html`
          <a class="search-hit" href="/product/${p.slug}" data-link>
            <span class="search-thumb">${p.image_url ? html`<img src="${p.image_url}" alt="" loading="lazy">` : ''}</span>
            <span><b>${p.name}</b><small>${p.category_name} · ${money(p.price_from)}</small></span></a>`)}</div>
          <a class="link-arrow" href="/shop?q=${encodeURIComponent(term)}" data-link>See all ${r.total} result${r.total === 1 ? '' : 's'} →</a>`
      : html`<p class="muted">No products match “${term}”.</p>`;
  } catch (e) { if (e.name !== 'AbortError') searchResults.innerHTML = html`<p class="muted">${e.message}</p>`; }
}, 220);
searchInput.addEventListener('input', liveSearch);
$('#searchForm').addEventListener('submit', e => {
  e.preventDefault();
  const term = searchInput.value.trim();
  navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop');
});

function closeOverlays() {
  closeBag();
  closeSearch();
  if (!menu.hidden) { menu.hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); hideScrim(); }
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') closeOverlays();
  if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
});

// Header elevation on scroll.
const header = $('#siteHeader');
addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 8), { passive: true });

/* ---------------- boot ---------------- */
(async () => {
  try {
    await Promise.all([store.init(), loadCategories()]);
  } catch (e) {
    console.warn('Startup error', e);
  }
  updateBadges();
  const cfg = store.state.config;
  if (cfg) $('#footerNote').textContent = `Free shipping on orders over ${money(cfg.shipping.freeOverCents)}. Prices in ${cfg.currency}.`;
  await render();
  document.fonts?.ready.then(movePill);
})();

