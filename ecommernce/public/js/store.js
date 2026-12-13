// Client-side session, bag and wishlist state.
// Signed-in customers: persisted in the database. Guests: localStorage, priced by the server,
// and merged into the account on sign-in.
import { get, post, patch, del } from './api.js';
import { setCurrency } from './util.js';

const LS_CART = 'vf.cart.v1';
const LS_WISH = 'vf.wishlist.v1';
const listeners = new Map();

export const state = {
  user: null,
  config: null,
  cart: { lines: [], totals: { item_count: 0, subtotal_cents: 0, shipping_cents: 0, tax_cents: 0, total_cents: 0 } },
  wishlist: new Set(),
  ready: false,
};

export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
  return () => listeners.get(event).delete(fn);
}
function emit(event) { (listeners.get(event) || []).forEach(fn => fn(state)); }

const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or disabled */ } };

/** Canonical customisation key, identical to the server's normalisation. */
export function customizationKey(c) {
  const regions = c && c.regions ? c.regions : {};
  const keys = Object.keys(regions).sort((a, b) => a - b);
  if (!keys.length) return '{}';
  return JSON.stringify({ regions: Object.fromEntries(keys.map(k => [k, Number(regions[k])])) });
}
const lineKey = (variantId, custom) => `${variantId}|${typeof custom === 'string' ? custom : customizationKey(custom)}`;

function setCart(data) {
  state.cart = {
    lines: data.lines.map(l => ({ ...l, key: l.id ? `id:${l.id}` : lineKey(l.variant_id, l.customization) })),
    totals: data.totals,
  };
  emit('cart');
}

async function refreshGuestCart() {
  const local = readLS(LS_CART, []);
  if (!local.length) { setCart({ lines: [], totals: { item_count: 0, subtotal_cents: 0, shipping_cents: 0, tax_cents: 0, total_cents: 0 } }); return; }
  const data = await post('/cart/quote', { lines: local });
  // Drop lines the server no longer recognises.
  const known = new Set(data.lines.map(l => lineKey(l.variant_id, l.customization)));
  writeLS(LS_CART, local.filter(l => known.has(lineKey(l.variant_id, l.customization))));
  setCart(data);
}

export async function init() {
  const [me, config] = await Promise.all([get('/auth/me'), get('/config')]);
  state.user = me.user;
  state.config = config;
  setCurrency(config.currency);
  if (state.user) await Promise.all([refreshCart(), refreshWishlist()]);
  else {
    state.wishlist = new Set(readLS(LS_WISH, []));
    await refreshGuestCart().catch(() => {});
  }
  state.ready = true;
  emit('user'); emit('wishlist');
}

export async function refreshCart() {
  if (state.user) setCart(await get('/cart'));
  else await refreshGuestCart();
}

/* ---------- bag ---------- */
export async function addToCart({ variant_id, quantity = 1, customization = null }) {
  if (state.user) {
    const data = await post('/cart/items', { variant_id, quantity, customization });
    setCart(data);
    return { capped: data.capped };
  }
  const local = readLS(LS_CART, []);
  const key = lineKey(variant_id, customization);
  const existing = local.find(l => lineKey(l.variant_id, l.customization) === key);
  if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
  else local.push({ variant_id, quantity, customization: customization || null });
  writeLS(LS_CART, local);
  await refreshGuestCart();
  const line = state.cart.lines.find(l => l.key === key);
  if (line && existing && line.quantity > line.stock) {
    existing.quantity = line.stock; writeLS(LS_CART, local); await refreshGuestCart();
    return { capped: true };
  }
  return { capped: false };
}

export async function setLineQuantity(line, quantity) {
  quantity = Math.max(1, Math.min(99, quantity));
  if (state.user) { const d = await patch(`/cart/items/${line.id}`, { quantity }); setCart(d); return d; }
  const local = readLS(LS_CART, []);
  const l = local.find(x => lineKey(x.variant_id, x.customization) === line.key);
  if (l) l.quantity = Math.min(quantity, Math.max(1, line.stock));
  writeLS(LS_CART, local);
  await refreshGuestCart();
  return { capped: quantity > line.stock };
}

export async function removeLine(line) {
  if (state.user) { setCart(await del(`/cart/items/${line.id}`)); return; }
  writeLS(LS_CART, readLS(LS_CART, []).filter(x => lineKey(x.variant_id, x.customization) !== line.key));
  await refreshGuestCart();
}

/* ---------- wishlist ---------- */
export async function refreshWishlist() {
  if (!state.user) return;
  const d = await get('/wishlist');
  state.wishlist = new Set(d.product_ids);
  emit('wishlist');
  return d;
}

export async function toggleWishlist(productId) {
  const has = state.wishlist.has(productId);
  if (state.user) {
    const d = has ? await del(`/wishlist/${productId}`) : await post('/wishlist', { product_id: productId });
    state.wishlist = new Set(d.product_ids);
  } else {
    has ? state.wishlist.delete(productId) : state.wishlist.add(productId);
    writeLS(LS_WISH, [...state.wishlist]);
  }
  emit('wishlist');
  return !has;
}

/* ---------- auth ---------- */
async function afterSignIn(user) {
  state.user = user;
  const localCart = readLS(LS_CART, []);
  const localWish = readLS(LS_WISH, []);
  if (localCart.length) { await post('/cart/merge', { lines: localCart }).catch(() => {}); writeLS(LS_CART, []); }
  if (localWish.length) { await post('/wishlist/merge', { product_ids: localWish }).catch(() => {}); writeLS(LS_WISH, []); }
  await Promise.all([refreshCart(), refreshWishlist()]);
  emit('user');
}

export async function login(email, password) {
  const d = await post('/auth/login', { email, password });
  await afterSignIn(d.user);
}
export async function register(name, email, password) {
  const d = await post('/auth/register', { name, email, password });
  await afterSignIn(d.user);
}
export async function logout() {
  await post('/auth/logout');
  state.user = null;
  state.wishlist = new Set();
  writeLS(LS_WISH, []);
  await refreshGuestCart();
  emit('user'); emit('wishlist');
}
