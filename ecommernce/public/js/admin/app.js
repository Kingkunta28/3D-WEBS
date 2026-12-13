// VirtualFit admin dashboard: authentication, shell, hash router, dashboard view.
import { get, post } from '../api.js';
import { $, html, raw, money, dateFmt, toast, formData, setBusy, setCurrency } from '../util.js';
import { can, statusPill } from './ui.js';
import { productList, productEditor } from './products.js';
import { categoriesView, modelsView, libraryView, inventoryView } from './catalog.js';
import { ordersView, orderDetail, usersView } from './orders.js';

const app = $('#app');
export const session = { admin: null };

const NAV = [
  ['dashboard', 'Dashboard', 'editor'],
  ['products', 'Products', 'editor'],
  ['categories', 'Categories', 'editor'],
  ['models', '3D models', 'editor'],
  ['library', 'Colours, materials & sizes', 'editor'],
  ['inventory', 'Inventory', 'editor'],
  ['orders', 'Orders', 'manager'],
  ['users', 'Administrators', 'owner'],
];

const ROUTES = [
  [/^#\/dashboard$/, dashboard],
  [/^#\/products$/, productList],
  [/^#\/products\/new$/, ctx => productEditor({ ...ctx, id: null })],
  [/^#\/products\/(\d+)$/, (ctx, m) => productEditor({ ...ctx, id: Number(m[1]) })],
  [/^#\/categories$/, categoriesView],
  [/^#\/models$/, modelsView],
  [/^#\/library$/, libraryView],
  [/^#\/inventory$/, inventoryView],
  [/^#\/orders$/, ordersView],
  [/^#\/orders\/(\d+)$/, (ctx, m) => orderDetail({ ...ctx, id: Number(m[1]) })],
  [/^#\/users$/, usersView],
];

let cleanup = null;
let dirty = false;
export function setDirty(v) { dirty = v; }
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

export function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

async function route() {
  if (!session.admin) return;
  if (!location.hash || location.hash === '#/' || location.hash === '#') { location.replace('#/dashboard'); return; }
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } }
  cleanup = null;
  dirty = false;
  const view = $('#view');
  const hit = ROUTES.map(([re, fn]) => [location.hash.match(re), fn]).find(([m]) => m);
  const section = location.hash.split('/')[1];
  document.querySelectorAll('.side-nav a').forEach(a => a.classList.toggle('on', a.dataset.section === section));
  $('#sidebar').classList.remove('open');
  if (!hit) { view.innerHTML = html`<div class="empty"><h2>Page not found</h2><a href="#/dashboard">Back to dashboard</a></div>`; return; }
  view.innerHTML = '<div class="loading"><span class="spinner"></span></div>';
  view.scrollTop = 0;
  try {
    cleanup = await hit[1]({ view, admin: session.admin, go }, hit[0]);
  } catch (err) {
    console.warn(err);
    view.innerHTML = html`<div class="empty"><h2>${err.status === 403 ? 'Not permitted' : err.status === 404 ? 'Not found' : 'Something went wrong'}</h2>
      <p class="muted">${err.message}</p><a class="btn btn-ghost" href="#/dashboard">Back to dashboard</a></div>`;
  }
}
addEventListener('hashchange', route);

function shell() {
  const a = session.admin;
  app.className = 'admin';
  app.innerHTML = html`
    <aside class="sidebar" id="sidebar">
      <a class="brand" href="#/dashboard">Virtual<b>Fit</b> <span>Admin</span></a>
      <nav class="side-nav">${NAV.filter(([, , role]) => can(a, role)).map(([key, label]) => html`<a href="#/${key}" data-section="${key}">${label}</a>`)}</nav>
      <div class="side-foot">
        <a href="/" target="_blank" rel="noopener">View store ↗</a>
        <div class="me"><b>${a.name}</b><small>${a.email} · ${a.role}</small></div>
        <button class="btn btn-ghost btn-sm" id="logout">Sign out</button>
      </div>
    </aside>
    <div class="main">
      <header class="topbar"><button class="btn btn-ghost btn-sm menu" id="menuBtn" aria-label="Menu">Menu</button></header>
      <main id="view" class="view" tabindex="-1"></main>
    </div>`;
  $('#logout').addEventListener('click', async () => {
    await post('/admin/auth/logout');
    session.admin = null;
    location.hash = '';
    loginView();
  });
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
}

function loginView(message) {
  app.className = 'admin-login';
  app.innerHTML = html`<form class="login-card" id="loginForm" novalidate>
    <p class="brand">Virtual<b>Fit</b> <span>Admin</span></p>
    <h1>Sign in</h1>
    <p class="muted">Store administrators only.</p>
    <label class="field"><span>Email</span><input name="email" type="email" autocomplete="username" required></label>
    <label class="field"><span>Password</span><input name="password" type="password" autocomplete="current-password" required></label>
    <p class="form-error" id="loginError" role="alert">${message || ''}</p>
    <button class="btn btn-block" id="loginBtn">Sign in</button>
    <a class="muted small" href="/">← Back to store</a>
  </form>`;
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('#loginBtn');
    setBusy(btn, true);
    try {
      const d = formData(e.currentTarget);
      const r = await post('/admin/auth/login', d);
      session.admin = r.admin;
      shell();
      route();
    } catch (err) {
      $('#loginError').textContent = err.message;
      setBusy(btn, false);
    }
  });
  $('#loginForm input').focus();
}

async function dashboard({ view, admin }) {
  const s = await get('/admin/stats');
  const tiles = [
    ['Products', s.products, `${s.published} published · ${s.drafts} drafts`, '#/products'],
    ['Categories', s.categories, 'Dynamic storefront navigation', '#/categories'],
    ['3D models', s.models, 'GLB / glTF library', '#/models'],
    ...(can(admin, 'manager') ? [
      ['Orders', s.orders, `${s.pending_orders} pending`, '#/orders'],
      ['Revenue', money(s.revenue_cents), 'Excluding cancelled orders', '#/orders'],
    ] : []),
    ['Customers', s.customers, 'Registered accounts', null],
  ];
  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow">Overview</p><h1>Dashboard</h1></div>
      <a class="btn" href="#/products/new">+ New product</a></div>
    <div class="tiles">${tiles.map(([label, value, sub, href]) => html`
      <${raw(href ? 'a' : 'div')} class="tile" ${href ? raw(`href="${href}"`) : ''}><span>${label}</span><b>${value}</b><small>${sub}</small></${raw(href ? 'a' : 'div')}>`)}</div>
    <div class="two-col">
      <section class="panel"><h2>Low stock</h2>
        ${s.low_stock.length ? html`<table class="table"><thead><tr><th>Product</th><th>SKU</th><th class="num">Stock</th></tr></thead><tbody>
          ${s.low_stock.map(r => html`<tr><td><a href="#/products/${r.product_id}">${r.name}</a></td><td class="mono">${r.sku}</td>
            <td class="num ${r.stock === 0 ? 'bad' : 'warn'}">${r.stock}</td></tr>`)}</tbody></table>
          <a class="link" href="#/inventory">Manage inventory →</a>` : html`<p class="muted">All variants have healthy stock.</p>`}
      </section>
      ${can(admin, 'manager') ? html`<section class="panel"><h2>Recent orders</h2>
        ${s.recent_orders.length ? html`<table class="table"><thead><tr><th>Order</th><th>Status</th><th class="num">Total</th></tr></thead><tbody>
          ${s.recent_orders.map(o => html`<tr><td><a href="#/orders/${o.id}">${o.order_number}</a><small class="muted block">${o.email} · ${dateFmt(o.created_at)}</small></td>
            <td>${statusPill(o.status)}</td><td class="num">${money(o.total_cents)}</td></tr>`)}</tbody></table>` : html`<p class="muted">No orders yet.</p>`}
      </section>` : ''}
    </div>`;
}

(async () => {
  try {
    const cfg = await get('/config');
    setCurrency(cfg.currency);
    const { admin } = await get('/admin/auth/me');
    session.admin = admin;
  } catch (e) {
    toast(e.message, { type: 'error' });
  }
  if (session.admin) { shell(); route(); } else loginView();
})();

// Session expired mid-use → back to sign-in.
addEventListener('unhandledrejection', e => {
  if (e.reason?.status === 401 && session.admin) { session.admin = null; loginView('Your session expired. Please sign in again.'); }
});
