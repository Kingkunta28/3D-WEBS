// Reusable storefront UI pieces.
import { html, raw, money, icons, toast, $$ } from './util.js';
import * as store from './store.js';

export function priceLabel(p) {
  return p.price_from === p.price_to || p.price_to === undefined ? money(p.price_from) : `From ${money(p.price_from)}`;
}

export function productCard(p, { eager = false } = {}) {
  const wished = store.state.wishlist.has(p.id);
  const soldOut = p.variant_count > 0 && p.stock_total <= 0;
  return html`<article class="card" data-product="${p.id}">
    <a class="card-media" href="/product/${p.slug}" data-link aria-label="${p.name}">
      ${p.image_url
        ? html`<img src="${p.image_url}" alt="${p.name}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`
        : html`<span class="card-placeholder">${p.name.slice(0, 1)}</span>`}
      <span class="card-tags">
        ${p.is_new_arrival ? html`<span class="tag">New</span>` : ''}
        ${p.model_id ? html`<span class="tag tag-3d" title="Configurable in 3D">3D</span>` : ''}
        ${soldOut ? html`<span class="tag tag-muted">Sold out</span>` : ''}
      </span>
    </a>
    <button class="wish ${wished ? 'on' : ''}" data-wish="${p.id}" aria-pressed="${wished}" aria-label="${wished ? 'Remove from' : 'Add to'} wishlist: ${p.name}">${raw(icons.heart)}</button>
    <div class="card-body">
      <a href="/product/${p.slug}" data-link class="card-title">${p.name}</a>
      <p class="card-meta"><span>${p.category_name}</span><span class="card-price">${priceLabel(p)}</span></p>
      ${p.colors?.length ? html`<span class="mini-swatches" aria-label="${p.colors.length} colours">${p.colors.slice(0, 6).map(c => html`<i style="background:${c.hex}" title="${c.name}"></i>`)}${p.colors.length > 6 ? html`<small>+${p.colors.length - 6}</small>` : ''}</span>` : ''}
    </div>
  </article>`;
}

export function skeletonCards(n = 8) {
  return html`${Array.from({ length: n }, () => html`<div class="card skeleton" aria-hidden="true"><div class="card-media"></div><div class="card-body"><i></i><i></i></div></div>`)}`;
}

/** Delegate wishlist toggles inside a container. */
export function bindCardActions(root) {
  const handler = async e => {
    const btn = e.target.closest('[data-wish]');
    if (!btn || !root.contains(btn)) return;
    e.preventDefault();
    const id = Number(btn.dataset.wish);
    btn.disabled = true;
    try {
      const added = await store.toggleWishlist(id);
      $$(`[data-wish="${id}"]`).forEach(b => { b.classList.toggle('on', added); b.setAttribute('aria-pressed', String(added)); });
      toast(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) { toast(err.message, { type: 'error' }); } finally { btn.disabled = false; }
  };
  root.addEventListener('click', handler);
  return () => root.removeEventListener('click', handler);
}

function variantBits(l) {
  return html`
    ${l.color_name ? html`<span><i class="dot" style="background:${l.color_hex}"></i>${l.color_name}</span>` : ''}
    ${l.size_label ? html`<span>${l.size_label}</span>` : ''}
    ${l.material_name ? html`<span>${l.material_name}</span>` : ''}
    ${(l.customization_details || l.customization || []).map?.(c => html`<span><i class="dot" style="background:${c.hex}"></i>${c.region}: ${c.color}</span>`) || ''}`;
}
export { variantBits };

/** Render bag contents (drawer or full page). */
export function renderBag(container, { compact = false } = {}) {
  const { lines, totals } = store.state.cart;
  if (!lines.length) {
    container.innerHTML = html`<div class="empty-state small">
      <span class="empty-icon">${raw(icons.bag)}</span>
      <h3>Your bag is empty</h3>
      <p class="muted">Configure something you love in 3D and it will appear here.</p>
      <a class="btn" href="/shop" data-link>Start shopping</a></div>`;
    return;
  }
  const threshold = totals.free_shipping_threshold_cents;
  const remaining = threshold ? Math.max(0, threshold - totals.subtotal_cents) : 0;
  container.innerHTML = html`
    ${threshold ? html`<div class="ship-meter" role="status">
        <p>${remaining > 0 ? html`Add <b>${money(remaining)}</b> for free shipping` : 'You’ve unlocked free shipping'}</p>
        <span class="meter"><i style="width:${Math.min(100, (totals.subtotal_cents / threshold) * 100)}%"></i></span></div>` : ''}
    <ul class="bag-lines">${lines.map(l => html`
      <li class="bag-line ${l.issue ? 'has-issue' : ''}" data-key="${l.key}">
        <a class="bag-thumb" href="/product/${l.product_slug}" data-link>${l.image_url ? html`<img src="${l.image_url}" alt="" loading="lazy">` : ''}</a>
        <div class="bag-info">
          <a class="bag-name" href="/product/${l.product_slug}" data-link>${l.product_name}</a>
          <p class="variant-bits">${variantBits(l)}</p>
          ${l.issue ? html`<p class="issue">${l.issue}</p>` : ''}
          <div class="bag-row">
            <div class="stepper" aria-label="Quantity">
              <button data-qty="-1" aria-label="Decrease quantity" ${l.quantity <= 1 ? raw('disabled') : ''}>${raw(icons.minus)}</button>
              <span aria-live="polite">${l.quantity}</span>
              <button data-qty="1" aria-label="Increase quantity" ${l.quantity >= Math.min(99, l.stock) ? raw('disabled') : ''}>${raw(icons.plus)}</button>
            </div>
            <span class="bag-price">${money(l.line_total_cents)}</span>
          </div>
          <button class="link-btn" data-remove>Remove</button>
        </div>
      </li>`)}</ul>
    <dl class="totals">
      <div><dt>Subtotal</dt><dd>${money(totals.subtotal_cents)}</dd></div>
      <div><dt>Shipping</dt><dd>${totals.shipping_cents ? money(totals.shipping_cents) : 'Free'}</dd></div>
      ${totals.tax_cents ? html`<div><dt>Tax</dt><dd>${money(totals.tax_cents)}</dd></div>` : ''}
      <div class="grand"><dt>Total</dt><dd>${money(totals.total_cents)}</dd></div>
    </dl>
    <div class="bag-cta">
      <a class="btn btn-block" href="/checkout" data-link ${lines.every(l => l.issue) ? raw('aria-disabled="true"') : ''}>Checkout</a>
      ${compact ? html`<a class="btn btn-ghost btn-block" href="/cart" data-link>View bag</a>` : ''}
    </div>`;

  container.onclick = async e => {
    const li = e.target.closest('.bag-line');
    if (!li) return;
    const line = store.state.cart.lines.find(l => l.key === li.dataset.key);
    if (!line) return;
    const qtyBtn = e.target.closest('[data-qty]');
    try {
      if (qtyBtn) {
        li.classList.add('busy');
        const r = await store.setLineQuantity(line, line.quantity + Number(qtyBtn.dataset.qty));
        if (r?.capped) toast('That’s all the stock we have for this option.');
      } else if (e.target.closest('[data-remove]')) {
        li.classList.add('busy');
        await store.removeLine(line);
        toast(`${line.product_name} removed`);
      }
    } catch (err) {
      toast(err.message, { type: 'error' });
      li.classList.remove('busy');
    }
  };
}
