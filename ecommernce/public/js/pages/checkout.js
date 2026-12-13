import { get, post } from '../api.js';
import { $, html, raw, money, dateFmt, toast, formData, showFieldErrors, setBusy } from '../util.js';
import * as store from '../store.js';
import { variantBits } from '../components.js';
import { authForms } from './account.js';

const PAYMENT = {
  pay_on_delivery: ['Pay on delivery', 'Pay in cash or by card when your order arrives.'],
  bank_transfer: ['Bank transfer', 'The store sends transfer details after you order. Your order ships once payment is received.'],
};

export async function renderCheckout(main, { navigate, isCurrent }) {
  document.title = 'Checkout — VirtualFit';
  await store.refreshCart().catch(() => {});
  if (!isCurrent()) return;
  const { lines, totals } = store.state.cart;
  if (!lines.length) {
    main.innerHTML = html`<section class="empty-state page-pad"><h1 class="display">Your bag is empty</h1>
      <p class="muted">Add something before checking out.</p><a class="btn" href="/shop" data-link>Continue shopping</a></section>`;
    return;
  }

  const summary = html`<aside class="summary">
    <h2 class="h-sm">Order summary</h2>
    <ul class="summary-lines">${lines.map(l => html`<li class="${l.issue ? 'has-issue' : ''}">
      <span class="sum-thumb">${l.image_url ? html`<img src="${l.image_url}" alt="">` : ''}<i>${l.quantity}</i></span>
      <span class="sum-info"><b>${l.product_name}</b><small class="variant-bits">${variantBits(l)}</small>${l.issue ? html`<small class="issue">${l.issue}</small>` : ''}</span>
      <span>${money(l.line_total_cents)}</span></li>`)}</ul>
    <dl class="totals">
      <div><dt>Subtotal</dt><dd>${money(totals.subtotal_cents)}</dd></div>
      <div><dt>Shipping</dt><dd>${totals.shipping_cents ? money(totals.shipping_cents) : 'Free'}</dd></div>
      ${totals.tax_cents ? html`<div><dt>Tax</dt><dd>${money(totals.tax_cents)}</dd></div>` : ''}
      <div class="grand"><dt>Total</dt><dd>${money(totals.total_cents)}</dd></div>
    </dl>
    <a class="link-btn" href="/cart" data-link>Edit bag</a>
  </aside>`;

  if (!store.state.user) {
    main.innerHTML = html`<section class="page-pad checkout">
      <div><h1 class="display">Checkout</h1>
        <p class="muted">Sign in or create an account to place your order. Your bag comes with you.</p>
        <div id="auth"></div></div>${summary}</section>`;
    authForms($('#auth'), { onDone: () => navigate('/checkout', { replace: true }) });
    return;
  }

  const issues = lines.filter(l => l.issue);
  main.innerHTML = html`<section class="page-pad checkout">
    <form id="checkoutForm" novalidate>
      <h1 class="display">Checkout</h1>
      ${issues.length ? html`<div class="notice warn">Some items need attention before you can order: ${issues.map(l => `${l.product_name} — ${l.issue}`).join('; ')} <a href="/cart" data-link>Review bag</a></div>` : ''}
      <fieldset class="form-section"><legend>Contact</legend>
        <p class="muted">Ordering as <b>${store.state.user.email}</b></p></fieldset>
      <fieldset class="form-section"><legend>Shipping address</legend>
        <div class="form-grid">
          <div class="field span-2"><label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name" required maxlength="120" value="${store.state.user.name}"></div>
          <div class="field span-2"><label for="f-a1">Address</label><input id="f-a1" name="address1" autocomplete="address-line1" required maxlength="200"></div>
          <div class="field span-2"><label for="f-a2">Apartment, suite (optional)</label><input id="f-a2" name="address2" autocomplete="address-line2" maxlength="200"></div>
          <div class="field"><label for="f-city">City</label><input id="f-city" name="city" autocomplete="address-level2" required maxlength="100"></div>
          <div class="field"><label for="f-region">State / region</label><input id="f-region" name="region" autocomplete="address-level1" maxlength="100"></div>
          <div class="field"><label for="f-postal">Postal code</label><input id="f-postal" name="postal" autocomplete="postal-code" maxlength="20"></div>
          <div class="field"><label for="f-country">Country</label><input id="f-country" name="country" autocomplete="country-name" required maxlength="80"></div>
          <div class="field span-2"><label for="f-phone">Phone (for delivery updates)</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" maxlength="40"></div>
        </div></fieldset>
      <fieldset class="form-section"><legend>Payment</legend>
        <div class="radio-cards">${Object.entries(PAYMENT).map(([k, [label, desc]], i) => html`
          <label class="radio-card"><input type="radio" name="payment_method" value="${k}" ${i === 0 ? raw('checked') : ''}>
            <span><b>${label}</b><small class="muted">${desc}</small></span></label>`)}</div></fieldset>
      <fieldset class="form-section"><legend>Notes (optional)</legend>
        <div class="field"><label class="sr-only" for="f-notes">Order notes</label><textarea id="f-notes" name="notes" rows="3" maxlength="500" placeholder="Delivery instructions…"></textarea></div></fieldset>
      <p class="form-error" id="formError" role="alert"></p>
      <button class="btn btn-lg btn-block" id="placeBtn" ${issues.length === lines.length ? raw('disabled') : ''}>Place order · ${money(totals.total_cents)}</button>
    </form>
    ${summary}</section>`;

  const form = $('#checkoutForm');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('#placeBtn');
    $('#formError').textContent = '';
    const data = formData(form);
    const missing = ['name', 'address1', 'city', 'country'].filter(k => !data[k].trim());
    if (missing.length) {
      showFieldErrors(form, Object.fromEntries(missing.map(k => [k, 'This field is required.'])));
      form.elements[missing[0]].focus();
      return;
    }
    setBusy(btn, true, 'Placing order…');
    try {
      const { order } = await post('/orders', data);
      await store.refreshCart();
      navigate(`/order/${order.order_number}?placed=1`, { replace: true });
    } catch (err) {
      setBusy(btn, false);
      showFieldErrors(form, err.details);
      $('#formError').textContent = err.message;
      if (err.status === 409) { await store.refreshCart(); toast('Your bag was updated — please review it.', { type: 'error' }); }
    }
  });
}

const STATUS_STEPS = ['pending', 'processing', 'shipped', 'delivered'];

export async function renderOrder(main, { params, query, navigate, isCurrent }) {
  if (!store.state.user) { navigate(`/account?next=${encodeURIComponent(location.pathname)}`, { replace: true }); return; }
  const { order: o } = await get(`/orders/${params.number}`);
  if (!isCurrent()) return;
  document.title = `Order ${o.order_number} — VirtualFit`;
  const placed = query.get('placed') === '1';
  const stepIndex = STATUS_STEPS.indexOf(o.status);
  main.innerHTML = html`<section class="page-pad narrow order">
    ${placed ? html`<div class="confirm-hero"><span class="confirm-check" aria-hidden="true">✓</span>
      <p class="eyebrow">Order confirmed</p><h1 class="display">Thank you, ${store.state.user.name.split(' ')[0]}.</h1>
      <p class="muted">We’ve received order <b>${o.order_number}</b>. You can follow its status here and in your account.</p></div>`
    : html`<nav class="crumbs"><a href="/account" data-link>Account</a><span aria-current="page">${o.order_number}</span></nav>
      <h1 class="display">Order ${o.order_number}</h1>`}
    <div class="order-meta">
      <div><span class="muted small">Placed</span><b>${dateFmt(o.created_at)}</b></div>
      <div><span class="muted small">Status</span><b class="status status-${o.status}">${o.status}</b></div>
      <div><span class="muted small">Payment</span><b>${PAYMENT[o.payment_method]?.[0]} · ${o.payment_status}</b></div>
      <div><span class="muted small">Total</span><b>${money(o.total_cents)}</b></div>
    </div>
    ${o.status !== 'cancelled' ? html`<ol class="progress">${STATUS_STEPS.map((s, i) => html`<li class="${i <= stepIndex ? 'done' : ''}">${s}</li>`)}</ol>` : ''}
    ${o.payment_method === 'bank_transfer' && o.payment_status === 'unpaid' && o.status !== 'cancelled'
      ? html`<div class="notice">Payment by bank transfer: the store will send transfer details to <b>${o.email}</b>. Use <b>${o.order_number}</b> as the payment reference.</div>` : ''}
    <ul class="order-lines">${o.items.map(i => html`<li>
      <span class="sum-thumb">${i.image_url ? html`<img src="${i.image_url}" alt="">` : ''}</span>
      <span class="sum-info">${i.product_id ? html`<a href="/product/${i.product_slug}" data-link><b>${i.product_name}</b></a>` : html`<b>${i.product_name}</b>`}
        <small class="variant-bits">${variantBits(i)}</small><small class="muted">SKU ${i.sku} · ${i.quantity} × ${money(i.unit_price_cents)}</small></span>
      <span>${money(i.line_total_cents)}</span></li>`)}</ul>
    <div class="order-foot">
      <div><h2 class="h-sm">Shipping to</h2><address>${o.ship_name}<br>${o.ship_address1}${o.ship_address2 ? html`<br>${o.ship_address2}` : ''}<br>
        ${o.ship_city}${o.ship_region ? `, ${o.ship_region}` : ''} ${o.ship_postal}<br>${o.ship_country}${o.ship_phone ? html`<br>${o.ship_phone}` : ''}</address></div>
      <dl class="totals">
        <div><dt>Subtotal</dt><dd>${money(o.subtotal_cents)}</dd></div>
        <div><dt>Shipping</dt><dd>${o.shipping_cents ? money(o.shipping_cents) : 'Free'}</dd></div>
        ${o.tax_cents ? html`<div><dt>Tax</dt><dd>${money(o.tax_cents)}</dd></div>` : ''}
        <div class="grand"><dt>Total</dt><dd>${money(o.total_cents)}</dd></div>
      </dl>
    </div>
    <div class="order-actions">
      <a class="btn" href="/shop" data-link>Continue shopping</a>
      <a class="btn btn-ghost" href="/account" data-link>All orders</a>
      ${o.status === 'pending' ? html`<button class="btn btn-ghost danger" id="cancelOrder">Cancel order</button>` : ''}
    </div>
  </section>`;
  $('#cancelOrder')?.addEventListener('click', async e => {
    if (!confirm(`Cancel order ${o.order_number}? This cannot be undone.`)) return;
    setBusy(e.currentTarget, true, 'Cancelling…');
    try {
      await post(`/orders/${o.order_number}/cancel`);
      toast('Order cancelled');
      navigate(`/order/${o.order_number}`, { replace: true });
    } catch (err) { toast(err.message, { type: 'error' }); setBusy(e.currentTarget, false); }
  });
}
