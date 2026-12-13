import { get } from '../api.js';
import { $, $$, html, money, dateFmt, toast, formData, showFieldErrors, setBusy } from '../util.js';
import * as store from '../store.js';

/** Sign-in / create-account tabs. Calls onDone() after success. */
export function authForms(container, { onDone }) {
  container.innerHTML = html`<div class="auth">
    <div class="auth-tabs" role="tablist">
      <button role="tab" aria-selected="true" data-tab="login" class="on">Sign in</button>
      <button role="tab" aria-selected="false" data-tab="register">Create account</button>
    </div>
    <form class="auth-form" data-form="login" novalidate>
      <div class="field"><label for="l-email">Email</label><input id="l-email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="l-pass">Password</label><input id="l-pass" name="password" type="password" autocomplete="current-password" required></div>
      <p class="form-error" role="alert"></p>
      <button class="btn btn-block">Sign in</button>
    </form>
    <form class="auth-form" data-form="register" hidden novalidate>
      <div class="field"><label for="r-name">Name</label><input id="r-name" name="name" autocomplete="name" required minlength="2" maxlength="80"></div>
      <div class="field"><label for="r-email">Email</label><input id="r-email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="r-pass">Password</label><input id="r-pass" name="password" type="password" autocomplete="new-password" required minlength="8">
        <small class="muted">At least 8 characters.</small></div>
      <p class="form-error" role="alert"></p>
      <button class="btn btn-block">Create account</button>
    </form></div>`;
  $$('.auth-tabs button', container).forEach(b => b.addEventListener('click', () => {
    $$('.auth-tabs button', container).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
    $$('.auth-form', container).forEach(f => { f.hidden = f.dataset.form !== b.dataset.tab; });
    $(`[data-form="${b.dataset.tab}"] input`, container).focus();
  }));
  $$('.auth-form', container).forEach(form => form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button', form);
    const err = $('.form-error', form);
    err.textContent = '';
    showFieldErrors(form, null);
    const d = formData(form);
    setBusy(btn, true);
    try {
      if (form.dataset.form === 'login') await store.login(d.email, d.password);
      else await store.register(d.name, d.email, d.password);
      toast(form.dataset.form === 'login' ? `Welcome back, ${store.state.user.name.split(' ')[0]}` : 'Account created — welcome to VirtualFit');
      onDone();
    } catch (ex) {
      err.textContent = ex.message;
      showFieldErrors(form, ex.details);
      setBusy(btn, false);
    }
  }));
}

export async function renderAccount(main, { query, navigate, isCurrent }) {
  const next = query.get('next');
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
  if (!store.state.user) {
    document.title = 'Sign in — VirtualFit';
    main.innerHTML = html`<section class="page-pad auth-page">
      <div><p class="eyebrow">Account</p><h1 class="display">Welcome to VirtualFit.</h1>
        <p class="muted">Sign in to see your orders, keep your bag and wishlist on every device, and check out faster.</p></div>
      <div id="auth"></div></section>`;
    authForms($('#auth'), { onDone: () => navigate(safeNext || '/account', { replace: true }) });
    return;
  }
  document.title = 'Your account — VirtualFit';
  const u = store.state.user;
  main.innerHTML = html`<section class="page-pad narrow">
    <div class="account-head">
      <div><p class="eyebrow">Account</p><h1 class="display">Hello, ${u.name.split(' ')[0]}.</h1><p class="muted">${u.email}</p></div>
      <button class="btn btn-ghost" id="logout">Sign out</button>
    </div>
    <h2 class="h-sm">Order history</h2>
    <div id="orders"><p class="muted">Loading orders…</p></div>
  </section>`;
  $('#logout').addEventListener('click', async e => {
    setBusy(e.currentTarget, true);
    await store.logout();
    toast('Signed out');
    navigate('/', { replace: true });
  });
  const { orders } = await get('/orders');
  if (!isCurrent()) return;
  $('#orders').innerHTML = orders.length
    ? html`<ul class="order-list">${orders.map(o => html`<li><a href="/order/${o.order_number}" data-link>
        <span class="sum-thumb">${o.image_url ? html`<img src="${o.image_url}" alt="">` : ''}</span>
        <span class="ol-main"><b>${o.order_number}</b><small class="muted">${dateFmt(o.created_at)} · ${o.item_count} item${o.item_count === 1 ? '' : 's'}</small></span>
        <span class="status status-${o.status}">${o.status}</span>
        <span class="ol-total">${money(o.total_cents)}</span></a></li>`)}</ul>`
    : html`<div class="empty-state small"><h3>No orders yet</h3><p class="muted">When you place an order it will appear here.</p><a class="btn" href="/shop" data-link>Start shopping</a></div>`;
}
