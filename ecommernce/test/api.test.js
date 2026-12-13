// API integration tests: run with `npm test`. Uses a throwaway database and upload folder.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-test-'));
process.env.DATABASE_PATH = path.join(tmp, 'test.db');
process.env.UPLOAD_DIR = path.join(tmp, 'uploads');
process.env.NODE_ENV = 'test';
process.env.SHIPPING_FLAT_CENTS = '800';
process.env.FREE_SHIPPING_THRESHOLD_CENTS = '15000';

const { migrate, closeDb, q } = await import('../server/db.js');
const { createApp } = await import('../server/app.js');
const { seedCatalog } = await import('../server/seed/seed.js');
const { ensureAdmin } = await import('../server/cli/admin-account.js');
const { garmentGlb } = await import('../server/seed/garments.js');

let server;
let base;

/** Minimal cookie-keeping client. */
function client() {
  const jar = new Map();
  return async function call(method, url, { body, form, csrf = true } = {}) {
    const headers = { Accept: 'application/json' };
    if (csrf) headers['X-VF-Request'] = '1';
    if (jar.size) headers.Cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    let payload;
    if (form) payload = form;
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(base + url, { method, headers, body: payload });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const [k, v] = pair.split('=');
      if (v) jar.set(k, v); else jar.delete(k);
    }
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, headers: res.headers };
  };
}

const admin = client();
const editor = client();
const shopper = client();
const guest = client();

before(async () => {
  migrate();
  await seedCatalog();
  await ensureAdmin({ email: 'owner@test.local', password: 'owner-password-1', role: 'owner' });
  await ensureAdmin({ email: 'editor@test.local', password: 'editor-password-1', role: 'editor' });
  server = createApp().listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await admin('POST', '/api/admin/auth/login', { body: { email: 'owner@test.local', password: 'owner-password-1' } })).status, 200);
  assert.equal((await editor('POST', '/api/admin/auth/login', { body: { email: 'editor@test.local', password: 'editor-password-1' } })).status, 200);
});

after(() => {
  server?.close();
  closeDb();
  fs.rmSync(tmp, { recursive: true, force: true });
});

/* ---------------- security ---------------- */

test('admin endpoints reject anonymous users and customers', async () => {
  assert.equal((await guest('GET', '/api/admin/products')).status, 401);
  await shopper('POST', '/api/auth/register', { body: { name: 'Sam Shopper', email: 'sam@example.com', password: 'shopper-pass-1' } });
  assert.equal((await shopper('GET', '/api/admin/stats')).status, 401);
  assert.equal((await shopper('POST', '/api/admin/categories', { body: { name: 'Hack' } })).status, 401);
});

test('state-changing requests without the CSRF header are refused', async () => {
  const r = await admin('POST', '/api/admin/categories', { body: { name: 'No header' }, csrf: false });
  assert.equal(r.status, 403);
});

test('wrong admin password is rejected with a generic message', async () => {
  const r = await client()('POST', '/api/admin/auth/login', { body: { email: 'owner@test.local', password: 'nope-nope-nope' } });
  assert.equal(r.status, 401);
  assert.match(r.data.error, /Incorrect email or password/);
});

test('session cookies are httpOnly and passwords are hashed', async () => {
  const r = await client()('POST', '/api/admin/auth/login', { body: { email: 'owner@test.local', password: 'owner-password-1' } });
  const cookie = r.headers.getSetCookie().join(';');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
  const row = q.get(`SELECT password_hash FROM admin_users WHERE email = 'owner@test.local'`);
  assert.match(row.password_hash, /^scrypt\$/);
});

test('editors cannot delete, publish, or see orders', async () => {
  const p = (await admin('GET', '/api/products/basic-t-shirt')).data.product;
  assert.equal((await editor('DELETE', `/api/admin/products/${p.id}`)).status, 403);
  assert.equal((await editor('PATCH', `/api/admin/products/${p.id}/status`, { body: { status: 'published' } })).status, 403);
  assert.equal((await editor('GET', '/api/admin/orders')).status, 403);
  assert.equal((await editor('GET', '/api/admin/users')).status, 403);
});

/* ---------------- catalog management ---------------- */

let categoryId;
let modelId;
let productId;

test('admin creates a category; duplicate slugs are rejected', async () => {
  const parent = q.get(`SELECT id FROM categories WHERE slug = 'accessories'`).id;
  const r = await admin('POST', '/api/admin/categories', { body: { name: 'Belts', parent_id: parent } });
  assert.equal(r.status, 201);
  categoryId = r.data.category.id;
  assert.equal(r.data.category.slug, 'belts');
  const dup = await admin('POST', '/api/admin/categories', { body: { name: 'Belts' } });
  assert.equal(dup.status, 409);
});

test('admin uploads a GLB model and its material regions are detected', async () => {
  const fd = new FormData();
  fd.append('file', new Blob([await garmentGlb('cap')]), 'belt-cap.glb');
  const r = await admin('POST', '/api/admin/models', { form: fd });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  modelId = r.data.model.id;
  assert.deepEqual(r.data.model.materials.sort(), ['Brim', 'Button', 'Crown']);
});

test('uploads are validated by content, not just extension', async () => {
  const fake = new FormData();
  fake.append('file', new Blob(['not really a model']), 'evil.glb');
  assert.equal((await admin('POST', '/api/admin/models', { form: fake })).status, 422);
  const exe = new FormData();
  exe.append('file', new Blob(['MZ']), 'tool.exe');
  assert.equal((await admin('POST', '/api/admin/models', { form: exe })).status, 415);
  const pid = q.get(`SELECT id FROM products WHERE slug = 'basic-t-shirt'`).id;
  const img = new FormData();
  img.append('images', new Blob(['<svg onload=alert(1)>']), 'x.png');
  assert.equal((await admin('POST', `/api/admin/products/${pid}/images`, { form: img })).status, 415);
});

test('product validation reports field errors', async () => {
  const r = await admin('POST', '/api/admin/products', { body: { name: '', base_price: 'abc' } });
  assert.equal(r.status, 422);
  assert.ok(r.data.details.name && r.data.details.category_id && r.data.details.base_price);
});

test('admin creates a product with model, regions and variants', async () => {
  const color = name => q.get('SELECT id FROM colors WHERE name = ?', name).id;
  const size = q.get(`SELECT id FROM sizes WHERE label = 'One Size'`).id;
  const material = q.get(`SELECT id FROM materials WHERE name = 'Full-Grain Leather'`).id;
  const r = await admin('POST', '/api/admin/products', {
    body: {
      name: 'Leather Belt Cap', category_id: categoryId, base_price: '60', status: 'published', model_id: modelId,
      regions: [
        { material_name: 'Crown', label: 'Crown', mode: 'primary', color_ids: [] },
        { material_name: 'Brim', label: 'Brim', mode: 'accent', color_ids: [color('Black'), color('Red')] },
      ],
      variants: [
        { color_id: color('Camel'), size_id: size, material_id: material, price: '60', stock: 3 },
        { color_id: color('Black'), size_id: size, material_id: material, price: '65.50', stock: 1 },
      ],
    },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  productId = r.data.product.id;
  assert.equal(r.data.product.variants.length, 2);
  assert.ok(r.data.product.variants.every(v => v.sku.startsWith('LEATHERBEL')));
});

test('region names must exist in the selected model', async () => {
  const r = await admin('PUT', `/api/admin/products/${productId}`, {
    body: { name: 'Leather Belt Cap', category_id: categoryId, base_price: '60', model_id: modelId, regions: [{ material_name: 'Sleeves', label: 'x', mode: 'primary' }], variants: [] },
  });
  assert.equal(r.status, 422);
});

test('new products appear in their category and parent category automatically', async () => {
  const child = await guest('GET', '/api/products?category=belts');
  assert.ok(child.data.items.some(p => p.id === productId));
  const parent = await guest('GET', '/api/products?category=accessories');
  assert.ok(parent.data.items.some(p => p.id === productId));
  const tree = await guest('GET', '/api/categories');
  const acc = tree.data.categories.find(c => c.slug === 'accessories');
  assert.ok(acc.children.some(c => c.slug === 'belts' && c.product_count === 1));
});

test('drafts are hidden from the storefront', async () => {
  await admin('PATCH', `/api/admin/products/${productId}/status`, { body: { status: 'draft' } });
  assert.equal((await guest('GET', '/api/products/leather-belt-cap')).status, 404);
  await admin('PATCH', `/api/admin/products/${productId}/status`, { body: { status: 'published' } });
  assert.equal((await guest('GET', '/api/products/leather-belt-cap')).status, 200);
});

test('search, price filter and sort work', async () => {
  const s = await guest('GET', '/api/products?q=hoodie');
  assert.ok(s.data.items.length >= 1 && s.data.items.every(p => /hoodie/i.test(p.name + p.category_name)));
  const priced = await guest('GET', '/api/products?min=100&max=150&sort=price_asc');
  const prices = priced.data.items.map(p => p.price_from);
  assert.ok(prices.every(c => c >= 10000 && c <= 15000));
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
});

/* ---------------- shopping ---------------- */

test('product detail only exposes options the product supports', async () => {
  const p = (await guest('GET', '/api/products/leather-belt-cap')).data.product;
  assert.deepEqual(p.options.colors.map(c => c.name), ['Camel', 'Black']);
  assert.equal(p.options.sizes.length, 1);
  assert.equal(p.model.materials.length, 3);
  assert.equal(p.regions.find(r => r.mode === 'accent').colors.length, 2);
});

test('guest quote prices lines server-side and validates customisation', async () => {
  const p = (await guest('GET', '/api/products/leather-belt-cap')).data.product;
  const black = p.variants.find(v => v.price_cents === 6550);
  const brim = p.regions.find(r => r.mode === 'accent');
  const red = brim.colors.find(c => c.name === 'Red');
  const ok = await guest('POST', '/api/cart/quote', { body: { lines: [{ variant_id: black.id, quantity: 1, customization: { regions: { [brim.id]: red.id } } }] } });
  assert.equal(ok.data.lines[0].unit_price_cents, 6550);
  assert.equal(ok.data.lines[0].customization_details[0].color, 'Red');
  assert.equal(ok.data.totals.shipping_cents, 800);
  const bad = await guest('POST', '/api/cart/quote', { body: { lines: [{ variant_id: black.id, quantity: 1, customization: { regions: { [brim.id]: 99999 } } }] } });
  assert.equal(bad.data.lines.length, 0, 'invalid customisation is rejected');
});

test('cart stores the exact variant, caps at stock, and checkout decrements inventory', async () => {
  const p = (await shopper('GET', '/api/products/leather-belt-cap')).data.product;
  const camel = p.variants.find(v => v.price_cents === 6000);
  const black = p.variants.find(v => v.price_cents === 6550);
  const brim = p.regions.find(r => r.mode === 'accent');

  let r = await shopper('POST', '/api/cart/items', { body: { variant_id: camel.id, quantity: 5 } });
  assert.equal(r.status, 201);
  assert.equal(r.data.lines[0].quantity, 3, 'quantity capped at stock');
  assert.equal(r.data.capped, true);
  r = await shopper('POST', '/api/cart/items', { body: { variant_id: black.id, quantity: 1, customization: { regions: { [brim.id]: brim.colors[0].id } } } });
  assert.equal(r.data.lines.length, 2);
  assert.equal(r.data.totals.subtotal_cents, 3 * 6000 + 6550);
  assert.equal(r.data.totals.shipping_cents, 0, 'free shipping above threshold');

  const order = await shopper('POST', '/api/orders', { body: { name: 'Sam Shopper', address1: '1 Main St', city: 'Mombasa', country: 'Kenya', payment_method: 'pay_on_delivery' } });
  assert.equal(order.status, 201, JSON.stringify(order.data));
  assert.equal(order.data.order.total_cents, 3 * 6000 + 6550);
  assert.equal(order.data.order.items.length, 2);
  assert.equal(order.data.order.items.find(i => i.unit_price_cents === 6550).customization[0].region, 'Brim');

  const after = (await guest('GET', '/api/products/leather-belt-cap')).data.product;
  assert.equal(after.variants.find(v => v.id === camel.id).stock, 0);
  assert.equal(after.variants.find(v => v.id === black.id).stock, 0);
  assert.equal((await shopper('GET', '/api/cart')).data.lines.length, 0, 'cart cleared');

  const sold = await shopper('POST', '/api/cart/items', { body: { variant_id: camel.id, quantity: 1 } });
  assert.equal(sold.status, 409, 'cannot add sold-out variant');

  const history = await shopper('GET', '/api/orders');
  assert.equal(history.data.orders.length, 1);

  // Cancelling returns stock.
  const num = order.data.order.order_number;
  assert.equal((await shopper('POST', `/api/orders/${num}/cancel`)).status, 200);
  const restocked = (await guest('GET', '/api/products/leather-belt-cap')).data.product;
  assert.equal(restocked.variants.find(v => v.id === camel.id).stock, 3);
});

test('customers cannot read other customers’ orders', async () => {
  const other = client();
  await other('POST', '/api/auth/register', { body: { name: 'Other Person', email: 'other@example.com', password: 'other-pass-1' } });
  const num = q.get('SELECT order_number FROM orders LIMIT 1').order_number;
  assert.equal((await other('GET', `/api/orders/${num}`)).status, 404);
});

test('wishlist persists for signed-in customers', async () => {
  await shopper('POST', '/api/wishlist', { body: { product_id: productId } });
  const w = await shopper('GET', '/api/wishlist');
  assert.deepEqual(w.data.product_ids, [productId]);
});

/* ---------------- edit & delete ---------------- */

test('admin edits a product (price change applies) and deletes it; order history keeps its snapshot', async () => {
  const p = (await admin('GET', `/api/admin/products/${productId}`)).data.product;
  const body = {
    name: 'Leather Belt Cap', category_id: categoryId, base_price: '60', status: 'published', model_id: modelId,
    regions: p.regions.map(r => ({ material_name: r.material_name, label: r.label, mode: r.mode, color_ids: r.colors.map(c => c.id) })),
    variants: p.variants.map(v => ({ id: v.id, color_id: v.color_id, size_id: v.size_id, material_id: v.material_id, sku: v.sku, price: '70', stock: v.stock })),
  };
  const r = await admin('PUT', `/api/admin/products/${productId}`, { body });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.ok(r.data.product.variants.every(v => v.price_cents === 7000));

  assert.equal((await admin('DELETE', `/api/admin/categories/${categoryId}`)).status, 409, 'category with products cannot be deleted');
  assert.equal((await admin('DELETE', `/api/admin/models/${modelId}`)).status, 409, 'model in use cannot be deleted');
  assert.equal((await admin('DELETE', `/api/admin/products/${productId}`)).status, 200);
  assert.equal((await guest('GET', '/api/products/leather-belt-cap')).status, 404);
  const history = await shopper('GET', '/api/orders');
  assert.equal(history.data.orders.length, 1, 'order survives product deletion');
  assert.equal((await admin('DELETE', `/api/admin/categories/${categoryId}`)).status, 200);
  assert.equal((await admin('DELETE', `/api/admin/models/${modelId}`)).status, 200);
});
