// Orders (manager+) and administrator accounts (owner).
import { get, post, patch, del } from '../api.js';
import { $, html, raw, money, dateFmt, toast, setBusy } from '../util.js';
import { modal, confirmDialog, errorText, statusPill } from './ui.js';

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export async function ordersView({ view }) {
  const status = new URLSearchParams(location.hash.split('?')[1] || '').get('status') || '';
  const { orders } = await get(`/admin/orders${status ? `?status=${status}` : ''}`);
  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow">Sales</p><h1>Orders</h1></div></div>
    <div class="tabs"><a href="#/orders" class="${!status ? 'on' : ''}">All</a>${STATUSES.map(s => html`<a href="#/orders?status=${s}" class="${s === status ? 'on' : ''}">${s}</a>`)}</div>
    <div class="panel flush"><table class="table"><thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th class="num">Items</th><th>Payment</th><th>Status</th><th class="num">Total</th></tr></thead><tbody>
    ${orders.length ? orders.map(o => html`<tr>
      <td><a href="#/orders/${o.id}"><b>${o.order_number}</b></a></td><td>${o.ship_name}<small class="muted block">${o.email}</small></td>
      <td>${dateFmt(o.created_at)}</td><td class="num">${o.item_count}</td>
      <td>${o.payment_method.replace(/_/g, ' ')}<small class="muted block">${o.payment_status}</small></td>
      <td>${statusPill(o.status)}</td><td class="num">${money(o.total_cents)}</td></tr>`) : html`<tr><td colspan="7" class="muted">No orders${status ? ` with status “${status}”` : ''} yet.</td></tr>`}
    </tbody></table></div>`;
}

export async function orderDetail({ view, id }) {
  const { order: o } = await get(`/admin/orders/${id}`);
  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow"><a href="#/orders">Orders</a></p><h1>${o.order_number}</h1>
      <p class="muted">Placed ${new Date(o.created_at).toLocaleString()} by ${o.email}</p></div></div>
    <div class="two-col wide-left">
      <section class="panel flush"><table class="table"><thead><tr><th>Item</th><th>SKU</th><th class="num">Qty</th><th class="num">Unit</th><th class="num">Total</th></tr></thead><tbody>
        ${o.items.map(i => html`<tr><td><div class="item-cell">${i.image_url ? html`<img src="${i.image_url}" alt="">` : ''}<div>
          ${i.product_id ? html`<a href="#/products/${i.product_id}"><b>${i.product_name}</b></a>` : html`<b>${i.product_name}</b> <small class="muted">(deleted)</small>`}
          <small class="muted block">${[i.color_name, i.size_label, i.material_name].filter(Boolean).join(' · ')}</small>
          ${i.customization.length ? html`<small class="block">${i.customization.map(c => html`<span class="tagx"><i class="dot" style="background:${c.hex}"></i>${c.region}: ${c.color}</span>`)}</small>` : ''}
        </div></div></td><td class="mono">${i.sku}</td><td class="num">${i.quantity}</td><td class="num">${money(i.unit_price_cents)}</td><td class="num">${money(i.line_total_cents)}</td></tr>`)}
      </tbody><tfoot>
        <tr><td colspan="4" class="num">Subtotal</td><td class="num">${money(o.subtotal_cents)}</td></tr>
        <tr><td colspan="4" class="num">Shipping</td><td class="num">${money(o.shipping_cents)}</td></tr>
        ${o.tax_cents ? html`<tr><td colspan="4" class="num">Tax</td><td class="num">${money(o.tax_cents)}</td></tr>` : ''}
        <tr class="grand"><td colspan="4" class="num">Total</td><td class="num">${money(o.total_cents)}</td></tr></tfoot></table></section>
      <aside>
        <section class="panel"><h2>Fulfilment</h2>
          <label class="field"><span>Order status</span><select id="status" ${o.status === 'cancelled' ? raw('disabled') : ''}>${STATUSES.map(s => html`<option ${s === o.status ? raw('selected') : ''}>${s}</option>`)}</select></label>
          <label class="field"><span>Payment (${o.payment_method.replace(/_/g, ' ')})</span><select id="payment">${['unpaid', 'paid', 'refunded'].map(s => html`<option ${s === o.payment_status ? raw('selected') : ''}>${s}</option>`)}</select></label>
          <p class="hint">Cancelling returns all items to stock and cannot be undone.</p>
          <div class="form-error" id="err"></div>
          <button class="btn btn-block" id="saveOrder">Update order</button></section>
        <section class="panel"><h2>Ship to</h2><address>${o.ship_name}<br>${o.ship_address1}${o.ship_address2 ? html`<br>${o.ship_address2}` : ''}<br>${o.ship_city}${o.ship_region ? `, ${o.ship_region}` : ''} ${o.ship_postal}<br>${o.ship_country}${o.ship_phone ? html`<br>${o.ship_phone}` : ''}</address>
          ${o.notes ? html`<h3 class="sub">Notes</h3><p>${o.notes}</p>` : ''}</section>
      </aside>
    </div>`;
  $('#saveOrder').addEventListener('click', async e => {
    const status = $('#status').value;
    const payment_status = $('#payment').value;
    if (status === 'cancelled' && o.status !== 'cancelled' && !(await confirmDialog(`Cancel ${o.order_number} and return its items to stock?`, { confirmLabel: 'Cancel order' }))) return;
    setBusy(e.currentTarget, true);
    try {
      await patch(`/admin/orders/${o.id}`, { status: o.status === 'cancelled' ? undefined : status, payment_status });
      toast('Order updated');
      orderDetail({ view, id });
    } catch (err) { $('#err').innerHTML = errorText(err); setBusy(e.currentTarget, false); }
  });
}

export async function usersView({ view, admin }) {
  const { users } = await get('/admin/users');
  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow">Security</p><h1>Administrators</h1></div><button class="btn" id="newUser">+ Invite administrator</button></div>
    <p class="hint"><b>Owner</b>: everything, including administrator accounts. <b>Manager</b>: catalog, publishing, deletions and orders. <b>Editor</b>: create and edit catalog content as drafts.</p>
    <div class="panel flush"><table class="table"><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Last sign-in</th><th></th></tr></thead><tbody>
    ${users.map(u => html`<tr data-id="${u.id}"><td><b>${u.name}</b><small class="muted block">${u.email}</small></td>
      <td><select data-role ${u.id === admin.id ? raw('disabled') : ''} aria-label="Role">${['owner', 'manager', 'editor'].map(r => html`<option ${r === u.role ? raw('selected') : ''}>${r}</option>`)}</select></td>
      <td>${u.is_active ? 'Active' : html`<span class="bad">Deactivated</span>`}</td><td>${u.last_login_at ? dateFmt(u.last_login_at) : '—'}</td>
      <td class="row-actions">${u.id === admin.id ? html`<span class="hint">You</span>` : html`
        <button class="btn btn-ghost btn-sm" data-reset>Reset password</button>
        <button class="btn btn-ghost btn-sm" data-toggle>${u.is_active ? 'Deactivate' : 'Activate'}</button>
        <button class="btn btn-ghost btn-sm danger" data-delete>Delete</button>`}</td></tr>`)}</tbody></table></div>`;
  const redraw = () => usersView({ view, admin });
  $('#newUser').addEventListener('click', () => {
    const m = modal({
      title: 'New administrator',
      body: html`<div class="modal-form"><div class="form-grid">
        <label class="field span-2"><span>Name</span><input name="name" required></label>
        <label class="field span-2"><span>Email</span><input name="email" type="email" required></label>
        <label class="field"><span>Temporary password</span><input name="password" type="password" minlength="10" required autocomplete="new-password"></label>
        <label class="field"><span>Role</span><select name="role"><option>editor</option><option>manager</option><option>owner</option></select></label></div>
        <div class="form-error" data-error></div>
        <div class="modal-actions"><button class="btn btn-ghost" value="cancel" formnovalidate>Cancel</button><button class="btn" value="save">Create</button></div></div>`,
    });
    const form = $('form', m.el);
    form.addEventListener('submit', async e => {
      if (e.submitter?.value !== 'save') return;
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try { await post('/admin/users', d); toast('Administrator created'); m.close('ok'); redraw(); } catch (err) { $('[data-error]', form).innerHTML = errorText(err); }
    });
  });
  view.querySelector('tbody').addEventListener('change', async e => {
    const sel = e.target.closest('[data-role]'); if (!sel) return;
    try { await patch(`/admin/users/${sel.closest('tr').dataset.id}`, { role: sel.value }); toast('Role updated'); } catch (err) { toast(err.message, { type: 'error' }); redraw(); }
  });
  view.querySelector('tbody').addEventListener('click', async e => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const u = users.find(x => x.id === Number(tr.dataset.id));
    try {
      if (e.target.closest('[data-toggle]')) { await patch(`/admin/users/${u.id}`, { is_active: !u.is_active }); toast('Updated'); redraw(); }
      if (e.target.closest('[data-delete]') && await confirmDialog(`Delete administrator ${u.email}?`)) { await del(`/admin/users/${u.id}`); toast('Deleted'); redraw(); }
      if (e.target.closest('[data-reset]')) {
        const pw = prompt(`New password for ${u.email} (10+ characters):`);
        if (pw) { await patch(`/admin/users/${u.id}`, { password: pw }); toast('Password reset — their sessions were signed out'); }
      }
    } catch (err) { toast(err.message, { type: 'error' }); }
  });
}
