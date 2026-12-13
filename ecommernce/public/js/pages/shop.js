// Shop, category and search results with URL-synced filters.
import { get } from '../api.js';
import { $, html, raw, money } from '../util.js';
import { productCard, skeletonCards, bindCardActions } from '../components.js';
import { setTopCategory } from '../app.js';

const SORTS = [['newest', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['name', 'Name A–Z']];
const PAGE = 24;

export async function renderShop(main, { params, query, navigate, isCurrent }) {
  const slug = params.slug || '';
  const q = (query.get('q') || '').trim();
  const sort = SORTS.some(([k]) => k === query.get('sort')) ? query.get('sort') : 'newest';
  const min = query.get('min') || '';
  const max = query.get('max') || '';
  const colors = new Set((query.get('colors') || '').split(',').filter(Boolean).map(Number));
  const sizes = new Set((query.get('sizes') || '').split(',').filter(Boolean).map(Number));

  main.innerHTML = html`<section class="shop page-pad">
    <header class="shop-head">
      <nav class="crumbs" id="crumbs" aria-label="Breadcrumb"></nav>
      <h1 class="display" id="shopTitle">${q ? html`Results for “${q}”` : 'All products'}</h1>
      <p class="muted" id="shopDesc"></p>
    </header>
    <div class="shop-toolbar">
      <button class="btn btn-ghost btn-sm filter-toggle" id="filterToggle" aria-expanded="false" aria-controls="filters">Filters</button>
      <p class="muted small" id="count" aria-live="polite"></p>
      <label class="select"><span class="sr-only">Sort by</span>
        <select id="sort">${SORTS.map(([k, l]) => html`<option value="${k}" ${k === sort ? raw('selected') : ''}>${l}</option>`)}</select>
      </label>
    </div>
    <div class="shop-layout">
      <aside class="filters" id="filters" aria-label="Filters"></aside>
      <div>
        <div class="grid" id="grid">${skeletonCards(8)}</div>
        <div class="load-more"><button class="btn btn-ghost" id="more" hidden>Load more</button></div>
      </div>
    </div>
  </section>`;

  const setTitle = t => { document.title = `${t} — VirtualFit`; };
  setTitle(q ? `Search: ${q}` : 'Shop');

  const [cats, filters, cat] = await Promise.all([
    get('/categories'),
    get('/filters'),
    slug ? get(`/categories/${slug}`) : Promise.resolve(null),
  ]);
  if (!isCurrent()) return;

  if (cat) {
    const c = cat.category;
    $('#shopTitle').textContent = q ? `“${q}” in ${c.name}` : c.name;
    $('#shopDesc').textContent = c.description || '';
    setTitle(c.name);
    $('#crumbs').innerHTML = html`<a href="/" data-link>Home</a><a href="/shop" data-link>Shop</a>${c.breadcrumb.map((b, i) =>
      i === c.breadcrumb.length - 1 ? html`<span aria-current="page">${b.name}</span>` : html`<a href="/category/${b.slug}" data-link>${b.name}</a>`)}`;
    setTopCategory(c.breadcrumb[0]?.slug);
  } else {
    $('#crumbs').innerHTML = html`<a href="/" data-link>Home</a><span aria-current="page">Shop</span>`;
    setTopCategory('');
  }

  const buildUrl = changes => {
    const u = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(changes)) { if (v === '' || v == null) u.delete(k); else u.set(k, v); }
    u.delete('page');
    const s = u.toString();
    return `${location.pathname}${s ? `?${s}` : ''}`;
  };

  // Filters sidebar
  const tree = list => html`<ul>${list.map(c => html`<li>
      <a href="/category/${c.slug}${location.search}" data-link class="${c.slug === slug ? 'on' : ''}" ${c.slug === slug ? raw('aria-current="page"') : ''}>${c.name}<small>${c.product_count}</small></a>
      ${c.children.length ? tree(c.children.filter(ch => ch.product_count > 0)) : ''}</li>`)}</ul>`;
  const visibleCats = cats.categories.filter(c => c.product_count > 0);
  const pr = filters.price || {};
  $('#filters').innerHTML = html`
    <div class="filter-block"><h3>Category</h3>
      <a href="/shop${location.search}" data-link class="${!slug ? 'on' : ''}">All products</a>${tree(visibleCats)}</div>
    <form class="filter-block" id="priceForm"><h3>Price</h3>
      <div class="price-row">
        <label><span class="sr-only">Minimum price</span><input name="min" type="number" min="0" step="1" inputmode="numeric" placeholder="${pr.min_cents != null ? Math.floor(pr.min_cents / 100) : 'Min'}" value="${min}"></label>
        <span>–</span>
        <label><span class="sr-only">Maximum price</span><input name="max" type="number" min="0" step="1" inputmode="numeric" placeholder="${pr.max_cents != null ? Math.ceil(pr.max_cents / 100) : 'Max'}" value="${max}"></label>
        <button class="btn btn-sm" type="submit">Go</button>
      </div></form>
    ${filters.colors.length ? html`<div class="filter-block"><h3>Colour</h3><div class="swatch-filter">${filters.colors.map(c => html`
      <button class="swatch ${colors.has(c.id) ? 'on' : ''}" data-color="${c.id}" style="--sw:${c.hex}" aria-pressed="${colors.has(c.id)}" title="${c.name}"><span class="sr-only">${c.name}</span></button>`)}</div></div>` : ''}
    ${filters.sizes.length ? html`<div class="filter-block"><h3>Size</h3><div class="size-filter">${filters.sizes.map(s => html`
      <button class="chip-sq ${sizes.has(s.id) ? 'on' : ''}" data-size="${s.id}" aria-pressed="${sizes.has(s.id)}">${s.label}</button>`)}</div></div>` : ''}
    ${q || min || max || colors.size || sizes.size ? html`<a class="link-btn" href="${location.pathname}" data-link>Clear all filters</a>` : ''}`;

  $('#priceForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.currentTarget.elements;
    let lo = f.min.value; let hi = f.max.value;
    if (lo && hi && Number(lo) > Number(hi)) [lo, hi] = [hi, lo];
    navigate(buildUrl({ min: lo, max: hi }), { scroll: false });
  });
  $('#filters').addEventListener('click', e => {
    const c = e.target.closest('[data-color]');
    const s = e.target.closest('[data-size]');
    if (!c && !s) return;
    const set = new Set(c ? colors : sizes);
    const id = Number((c || s).dataset[c ? 'color' : 'size']);
    set.has(id) ? set.delete(id) : set.add(id);
    navigate(buildUrl({ [c ? 'colors' : 'sizes']: [...set].join(',') }), { scroll: false });
  });
  $('#sort').addEventListener('change', e => navigate(buildUrl({ sort: e.target.value === 'newest' ? '' : e.target.value }), { scroll: false }));
  $('#filterToggle').addEventListener('click', e => {
    const open = $('#filters').classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  // Products
  const grid = $('#grid');
  const cleanupCards = bindCardActions(grid);
  let page = 1;
  const apiQuery = () => {
    const u = new URLSearchParams({ sort, page: String(page), limit: String(PAGE) });
    if (slug) u.set('category', slug);
    if (q) u.set('q', q);
    if (min) u.set('min', min);
    if (max) u.set('max', max);
    if (colors.size) u.set('colors', [...colors].join(','));
    if (sizes.size) u.set('sizes', [...sizes].join(','));
    return u.toString();
  };
  async function load(append) {
    const r = await get(`/products?${apiQuery()}`);
    if (!isCurrent()) return;
    const cards = html`${r.items.map((p, i) => productCard(p, { eager: !append && i < 4 }))}`;
    if (append) grid.insertAdjacentHTML('beforeend', cards); else grid.innerHTML = cards;
    if (!r.total) {
      grid.innerHTML = html`<div class="empty-state wide"><h3>No products found</h3>
        <p class="muted">${q ? 'Try a different search term' : 'Try removing a filter'}${min || max ? html` or widening the ${money((Number(min) || 0) * 100)}–${max ? money(Number(max) * 100) : 'any'} price range` : ''}.</p>
        <a class="btn btn-ghost" href="/shop" data-link>View all products</a></div>`;
    }
    $('#count').textContent = `${r.total} product${r.total === 1 ? '' : 's'}`;
    const more = $('#more');
    more.hidden = page * PAGE >= r.total;
  }
  $('#more').addEventListener('click', async e => {
    page++;
    e.currentTarget.disabled = true;
    try { await load(true); } finally { e.currentTarget.disabled = false; }
  });
  await load(false);
  return cleanupCards;
}

