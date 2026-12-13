// Public storefront API: catalog, customer auth, cart, wishlist, orders.
import { Router } from 'express';
import { q, tx } from '../db.js';
import { config } from '../config.js';
import { HttpError, validate, v } from '../http.js';
import {
  hashPassword, verifyPassword, burnPasswordCheck, createSession, destroySession, requireUser, rateLimit,
} from '../auth.js';
import { categoryTree, categoryBreadcrumb, listProducts, productDetail } from '../catalog.js';
import {
  priceLines, userCart, addToUserCart, normalizeIncomingLine, placeOrder, getOrder, cancelOrder,
} from '../commerce.js';

export const store = Router();

const idList = s => (s ? String(s).split(',').map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 100) : undefined);
const centsParam = s => (s === undefined || s === '' ? undefined : Math.round(Number(s) * 100));

/* ---------------- catalog ---------------- */

store.get('/config', (_req, res) => {
  res.json({ currency: config.currency, shipping: config.shipping, tax_rate_bps: config.taxRateBps });
});

store.get('/categories', (_req, res) => {
  res.json({ categories: categoryTree() });
});

store.get('/categories/:slug', (req, res) => {
  const c = q.get('SELECT id, parent_id, name, slug, description FROM categories WHERE slug = ?', req.params.slug);
  if (!c) throw new HttpError(404, 'Category not found.');
  c.breadcrumb = categoryBreadcrumb(c.id);
  c.children = q.all('SELECT id, name, slug FROM categories WHERE parent_id = ? ORDER BY sort_order, name', c.id);
  res.json({ category: c });
});

store.get('/filters', (_req, res) => {
  const colors = q.all(`
    SELECT DISTINCT c.id, c.name, c.hex FROM colors c
    JOIN product_variants v ON v.color_id = c.id JOIN products p ON p.id = v.product_id
    WHERE p.status = 'published' AND v.is_active = 1 ORDER BY c.name`);
  const sizes = q.all(`
    SELECT DISTINCT s.id, s.label, s.size_group, s.sort_order FROM sizes s
    JOIN product_variants v ON v.size_id = s.id JOIN products p ON p.id = v.product_id
    WHERE p.status = 'published' AND v.is_active = 1 ORDER BY s.size_group, s.sort_order`);
  const range = q.get(`
    SELECT MIN(v.price_cents) AS min_cents, MAX(v.price_cents) AS max_cents FROM product_variants v
    JOIN products p ON p.id = v.product_id WHERE p.status = 'published' AND v.is_active = 1`);
  res.json({ colors, sizes, price: range });
});

store.get('/products', (req, res) => {
  const qs = req.query;
  const minPrice = centsParam(qs.min);
  const maxPrice = centsParam(qs.max);
  const result = listProducts({
    search: typeof qs.q === 'string' ? qs.q.trim().slice(0, 100) : undefined,
    categorySlug: typeof qs.category === 'string' && qs.category ? qs.category : undefined,
    minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    sort: qs.sort,
    page: Number(qs.page) || 1,
    limit: Number(qs.limit) || 24,
    featured: qs.featured === '1',
    newArrival: qs.new === '1',
    colorIds: idList(qs.colors),
    sizeIds: idList(qs.sizes),
    ids: qs.ids !== undefined ? idList(qs.ids) || [] : undefined,
  });
  res.json(result);
});

store.get('/products/:slug', (req, res) => {
  res.json({ product: productDetail(req.params.slug) });
});

/* ---------------- customer auth ---------------- */

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

store.post('/auth/register', authLimiter, async (req, res) => {
  const data = validate(req.body, {
    name: v.string({ min: 2, max: 80 }),
    email: v.email(),
    password: v.string({ min: 8, max: 200, trim: false }),
  });
  if (q.get('SELECT 1 FROM users WHERE email = ?', data.email)) {
    throw new HttpError(409, 'An account with this email already exists.', { email: 'Already registered — sign in instead.' });
  }
  const hash = await hashPassword(data.password);
  const r = q.run('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)', data.email.toLowerCase(), hash, data.name);
  createSession(res, 'customer', Number(r.lastInsertRowid));
  res.status(201).json({ user: q.get('SELECT id, email, name FROM users WHERE id = ?', Number(r.lastInsertRowid)) });
});

store.post('/auth/login', authLimiter, async (req, res) => {
  const data = validate(req.body, { email: v.email(), password: v.string({ max: 200, trim: false }) });
  const user = q.get('SELECT id, email, name, password_hash FROM users WHERE email = ?', data.email);
  if (!user) { await burnPasswordCheck(data.password); throw new HttpError(401, 'Incorrect email or password.'); }
  if (!(await verifyPassword(data.password, user.password_hash))) throw new HttpError(401, 'Incorrect email or password.');
  createSession(res, 'customer', user.id);
  res.json({ user: { id: user.id, email: user.email, name: user.name } });
});

store.post('/auth/logout', (req, res) => {
  destroySession(req, res, 'customer');
  res.json({ ok: true });
});

store.get('/auth/me', (req, res) => {
  res.json({ user: req.user || null });
});

/* ---------------- cart ---------------- */

const lineSchema = {
  variant_id: v.id(),
  quantity: v.int({ min: 1, max: 99, def: 1 }),
  customization: raw => (raw && typeof raw === 'object' ? raw : undefined),
};

// Guests keep their bag in localStorage; the server still prices it.
store.post('/cart/quote', (req, res) => {
  const { lines } = validate(req.body, { lines: v.array(v.object(lineSchema), { max: 50 }) });
  const normalised = [];
  for (const l of lines) {
    try {
      const n = normalizeIncomingLine(l);
      normalised.push({ variant_id: n.variant_id, quantity: l.quantity, customization_json: n.customization_json });
    } catch { /* unavailable lines are dropped from the quote */ }
  }
  res.json(priceLines(normalised));
});

store.get('/cart', requireUser, (req, res) => res.json(userCart(req.user.id)));

store.post('/cart/items', requireUser, (req, res) => {
  const line = validate(req.body, lineSchema);
  const result = addToUserCart(req.user.id, line);
  res.status(201).json({ ...userCart(req.user.id), capped: result.capped });
});

store.patch('/cart/items/:id', requireUser, (req, res) => {
  const { quantity } = validate(req.body, { quantity: v.int({ min: 1, max: 99 }) });
  const item = q.get('SELECT * FROM cart_items WHERE id = ? AND user_id = ?', Number(req.params.id), req.user.id);
  if (!item) throw new HttpError(404, 'Bag item not found.');
  const stock = q.get('SELECT COALESCE(quantity,0) AS s FROM inventory WHERE variant_id = ?', item.variant_id)?.s ?? 0;
  const qty = Math.min(quantity, Math.max(stock, 1));
  q.run('UPDATE cart_items SET quantity = ? WHERE id = ?', qty, item.id);
  res.json({ ...userCart(req.user.id), capped: qty < quantity });
});

store.delete('/cart/items/:id', requireUser, (req, res) => {
  q.run('DELETE FROM cart_items WHERE id = ? AND user_id = ?', Number(req.params.id), req.user.id);
  res.json(userCart(req.user.id));
});

store.post('/cart/merge', requireUser, (req, res) => {
  const { lines } = validate(req.body, { lines: v.array(v.object(lineSchema), { max: 50 }) });
  tx(() => {
    for (const l of lines) {
      try { addToUserCart(req.user.id, l); } catch { /* skip unavailable */ }
    }
  });
  res.json(userCart(req.user.id));
});

/* ---------------- wishlist ---------------- */

function wishlistFor(userId) {
  const ids = q.all('SELECT product_id FROM wishlist_items WHERE user_id = ? ORDER BY created_at DESC', userId).map(r => r.product_id);
  const { items } = listProducts({ ids, limit: 100 });
  return { product_ids: ids, items: ids.map(id => items.find(i => i.id === id)).filter(Boolean) };
}

store.get('/wishlist', requireUser, (req, res) => res.json(wishlistFor(req.user.id)));

store.post('/wishlist', requireUser, (req, res) => {
  const { product_id } = validate(req.body, { product_id: v.id() });
  if (!q.get(`SELECT 1 FROM products WHERE id = ? AND status = 'published'`, product_id)) throw new HttpError(404, 'Product not found.');
  q.run('INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)', req.user.id, product_id);
  res.status(201).json(wishlistFor(req.user.id));
});

store.delete('/wishlist/:productId', requireUser, (req, res) => {
  q.run('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?', req.user.id, Number(req.params.productId));
  res.json(wishlistFor(req.user.id));
});

store.post('/wishlist/merge', requireUser, (req, res) => {
  const { product_ids } = validate(req.body, { product_ids: v.array(v.id(), { max: 100 }) });
  tx(() => {
    for (const id of product_ids) {
      if (q.get(`SELECT 1 FROM products WHERE id = ? AND status = 'published'`, id)) {
        q.run('INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)', req.user.id, id);
      }
    }
  });
  res.json(wishlistFor(req.user.id));
});

/* ---------------- orders ---------------- */

store.post('/orders', requireUser, rateLimit({ windowMs: 60 * 1000, max: 10 }), (req, res) => {
  const data = validate(req.body, {
    name: v.string({ min: 2, max: 120 }),
    phone: v.string({ max: 40, optional: true }),
    address1: v.string({ min: 3, max: 200 }),
    address2: v.string({ max: 200, optional: true }),
    city: v.string({ min: 2, max: 100 }),
    region: v.string({ max: 100, optional: true }),
    postal: v.string({ max: 20, optional: true }),
    country: v.string({ min: 2, max: 80 }),
    notes: v.string({ max: 500, optional: true }),
    payment_method: v.oneOf(['pay_on_delivery', 'bank_transfer']),
  });
  const order = placeOrder(req.user, data, data.payment_method);
  res.status(201).json({ order });
});

store.get('/orders', requireUser, (req, res) => {
  const orders = q.all(`
    SELECT o.id, o.order_number, o.status, o.payment_status, o.total_cents, o.created_at,
           (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS item_count,
           (SELECT image_url FROM order_items WHERE order_id = o.id ORDER BY id LIMIT 1) AS image_url
    FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC`, req.user.id);
  res.json({ orders });
});

function ownOrder(req) {
  const order = getOrder({ orderNumber: req.params.number });
  if (!order || order.user_id !== req.user.id) throw new HttpError(404, 'Order not found.');
  return order;
}

store.get('/orders/:number', requireUser, (req, res) => res.json({ order: ownOrder(req) }));

store.post('/orders/:number/cancel', requireUser, (req, res) => {
  const order = ownOrder(req);
  if (order.status !== 'pending') throw new HttpError(409, 'Only pending orders can be cancelled.');
  cancelOrder(order.id);
  res.json({ order: getOrder({ id: order.id }) });
});
