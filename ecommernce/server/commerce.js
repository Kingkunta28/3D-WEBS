// Cart pricing and order placement. The server is the only source of truth for prices and stock.
import crypto from 'node:crypto';
import { q, tx } from './db.js';
import { config } from './config.js';
import { HttpError } from './http.js';
import { normalizeCustomization, describeCustomization } from './catalog.js';

const VARIANT_SELECT = `
  SELECT v.id AS variant_id, v.sku, v.price_cents, v.is_active, v.product_id,
         p.name AS product_name, p.slug AS product_slug, p.status AS product_status,
         col.name AS color_name, col.hex AS color_hex, s.label AS size_label, m.name AS material_name,
         COALESCE(inv.quantity, 0) AS stock,
         (SELECT i.url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_url
  FROM product_variants v
  JOIN products p ON p.id = v.product_id
  LEFT JOIN colors col ON col.id = v.color_id
  LEFT JOIN sizes s ON s.id = v.size_id
  LEFT JOIN materials m ON m.id = v.material_id
  LEFT JOIN inventory inv ON inv.variant_id = v.id`;

export function variantInfo(variantId) {
  return q.get(`${VARIANT_SELECT} WHERE v.id = ?`, variantId);
}

/** Price a list of {variant_id, quantity, customization} lines and flag problems. */
export function priceLines(rawLines) {
  const lines = [];
  for (const raw of rawLines) {
    const info = variantInfo(raw.variant_id);
    if (!info) continue; // variant deleted: silently drop
    const available = info.is_active === 1 && info.product_status === 'published';
    const quantity = Math.max(1, Math.min(99, raw.quantity | 0));
    let issue = null;
    if (!available) issue = 'This item is no longer available.';
    else if (info.stock <= 0) issue = 'Out of stock.';
    else if (quantity > info.stock) issue = `Only ${info.stock} left in stock.`;
    lines.push({
      id: raw.id ?? null,
      variant_id: info.variant_id,
      product_id: info.product_id,
      product_name: info.product_name,
      product_slug: info.product_slug,
      image_url: info.image_url,
      sku: info.sku,
      color_name: info.color_name,
      color_hex: info.color_hex,
      size_label: info.size_label,
      material_name: info.material_name,
      customization: raw.customization_json || '{}',
      customization_details: describeCustomization(raw.customization_json),
      unit_price_cents: info.price_cents,
      quantity,
      stock: info.stock,
      line_total_cents: info.price_cents * quantity,
      issue,
    });
  }
  return { lines, totals: computeTotals(lines.filter(l => !l.issue)), currency: config.currency };
}

export function computeTotals(lines) {
  const subtotal = lines.reduce((s, l) => s + l.line_total_cents, 0);
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= config.shipping.freeOverCents ? 0 : config.shipping.flatCents;
  const tax = Math.round((subtotal * config.taxRateBps) / 10000);
  return {
    item_count: itemCount,
    subtotal_cents: subtotal,
    shipping_cents: shipping,
    tax_cents: tax,
    total_cents: subtotal + shipping + tax,
    free_shipping_threshold_cents: config.shipping.freeOverCents,
  };
}

/** Validate a line coming from a client before it touches the DB cart. */
export function normalizeIncomingLine({ variant_id, quantity, customization }) {
  const info = variantInfo(variant_id);
  if (!info || info.is_active !== 1 || info.product_status !== 'published') {
    throw new HttpError(404, 'This product option is not available.');
  }
  return {
    variant_id: info.variant_id,
    quantity: Math.max(1, Math.min(99, quantity | 0)),
    customization_json: normalizeCustomization(info.product_id, customization),
    stock: info.stock,
  };
}

export function userCart(userId) {
  const rows = q.all('SELECT id, variant_id, quantity, customization_json FROM cart_items WHERE user_id = ? ORDER BY id', userId);
  return priceLines(rows);
}

/** Add to (or increase) a user's DB cart line, capped by stock. */
export function addToUserCart(userId, line, { mode = 'add' } = {}) {
  const n = normalizeIncomingLine(line);
  if (n.stock <= 0) throw new HttpError(409, 'Sorry, this option is out of stock.');
  return tx(() => {
    const existing = q.get(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND variant_id = ? AND customization_json = ?',
      userId, n.variant_id, n.customization_json,
    );
    const wanted = existing && mode === 'add' ? existing.quantity + n.quantity : n.quantity;
    const qty = Math.min(wanted, n.stock, 99);
    if (existing) q.run('UPDATE cart_items SET quantity = ? WHERE id = ?', qty, existing.id);
    else q.run('INSERT INTO cart_items (user_id, variant_id, quantity, customization_json) VALUES (?, ?, ?, ?)', userId, n.variant_id, qty, n.customization_json);
    return { capped: qty < wanted, quantity: qty };
  });
}

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `VF-${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

/**
 * Turn the user's cart into an order atomically: re-validate every line,
 * decrement stock with a guarded UPDATE, snapshot line data, clear the cart.
 */
export function placeOrder(user, shipping, paymentMethod) {
  return tx(() => {
    const { lines } = userCart(user.id);
    if (!lines.length) throw new HttpError(409, 'Your bag is empty.');
    const problem = lines.find(l => l.issue);
    if (problem) throw new HttpError(409, `${problem.product_name}: ${problem.issue}`, { variant_id: problem.variant_id });

    for (const l of lines) {
      const r = q.run(
        `UPDATE inventory SET quantity = quantity - ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
         WHERE variant_id = ? AND quantity >= ?`, l.quantity, l.variant_id, l.quantity);
      if (r.changes !== 1) throw new HttpError(409, `${l.product_name}: not enough stock.`);
    }

    const totals = computeTotals(lines);
    let number = orderNumber();
    while (q.get('SELECT 1 FROM orders WHERE order_number = ?', number)) number = orderNumber();

    const res = q.run(`
      INSERT INTO orders (order_number, user_id, email, payment_method, subtotal_cents, shipping_cents, tax_cents, total_cents,
        ship_name, ship_phone, ship_address1, ship_address2, ship_city, ship_region, ship_postal, ship_country, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      number, user.id, user.email, paymentMethod, totals.subtotal_cents, totals.shipping_cents, totals.tax_cents, totals.total_cents,
      shipping.name, shipping.phone || '', shipping.address1, shipping.address2 || '', shipping.city, shipping.region || '',
      shipping.postal || '', shipping.country, shipping.notes || '');
    const orderId = Number(res.lastInsertRowid);

    for (const l of lines) {
      q.run(`
        INSERT INTO order_items (order_id, product_id, variant_id, product_name, product_slug, image_url, sku, color_name, color_hex,
          size_label, material_name, customization_json, unit_price_cents, quantity, line_total_cents)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        orderId, l.product_id, l.variant_id, l.product_name, l.product_slug, l.image_url, l.sku, l.color_name, l.color_hex,
        l.size_label, l.material_name, JSON.stringify(l.customization_details), l.unit_price_cents, l.quantity, l.line_total_cents);
    }
    q.run('DELETE FROM cart_items WHERE user_id = ?', user.id);
    return getOrder({ orderNumber: number });
  });
}

export function getOrder({ orderNumber, id }) {
  const o = id
    ? q.get('SELECT * FROM orders WHERE id = ?', id)
    : q.get('SELECT * FROM orders WHERE order_number = ?', orderNumber);
  if (!o) return null;
  o.items = q.all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', o.id)
    .map(i => ({ ...i, customization: JSON.parse(i.customization_json || '[]') }));
  return o;
}

/** Cancel an order and return its stock (idempotent on already-cancelled orders). */
export function cancelOrder(orderId) {
  return tx(() => {
    const o = q.get('SELECT id, status FROM orders WHERE id = ?', orderId);
    if (!o) throw new HttpError(404, 'Order not found.');
    if (o.status === 'cancelled') return;
    if (['shipped', 'delivered'].includes(o.status)) throw new HttpError(409, 'Shipped orders cannot be cancelled.');
    for (const item of q.all('SELECT variant_id, quantity FROM order_items WHERE order_id = ? AND variant_id IS NOT NULL', orderId)) {
      q.run(`INSERT INTO inventory (variant_id, quantity) VALUES (?, ?)
             ON CONFLICT(variant_id) DO UPDATE SET quantity = quantity + excluded.quantity, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
        item.variant_id, item.quantity);
    }
    q.run(`UPDATE orders SET status = 'cancelled', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`, orderId);
  });
}
