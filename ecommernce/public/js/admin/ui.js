// Admin UI helpers: dialogs, confirmations, form error display.
import { html, raw, esc } from '../util.js';

/** Open a modal dialog. Returns { el, close, done } where done resolves with the close value. */
export function modal({ title, body, wide = false }) {
  const dlg = document.createElement('dialog');
  dlg.className = `modal ${wide ? 'wide' : ''}`;
  dlg.innerHTML = html`<form method="dialog" class="modal-inner">
    <header class="modal-head"><h2>${title}</h2><button class="icon-btn" value="cancel" aria-label="Close">✕</button></header>
    <div class="modal-body">${raw(body)}</div></form>`;
  document.body.appendChild(dlg);
  let resolve;
  const done = new Promise(r => { resolve = r; });
  dlg.addEventListener('close', () => { resolve(dlg.returnValue); dlg.remove(); });
  dlg.showModal();
  return { el: dlg, close: v => dlg.close(v), done };
}

export function confirmDialog(message, { confirmLabel = 'Delete', danger = true } = {}) {
  const m = modal({
    title: 'Please confirm',
    body: html`<p>${message}</p><div class="modal-actions">
      <button class="btn btn-ghost" value="cancel">Cancel</button>
      <button class="btn ${danger ? 'btn-danger' : ''}" value="ok">${confirmLabel}</button></div>`,
  });
  return m.done.then(v => v === 'ok');
}

export function errorText(err) {
  if (!err.details) return esc(err.message);
  const list = Object.entries(err.details).map(([k, v]) => `<li><b>${esc(k)}</b>: ${esc(v)}</li>`).join('');
  return `${esc(err.message)}<ul class="err-list">${list}</ul>`;
}

export function statusPill(status) {
  return html`<span class="pill-status s-${status}">${status}</span>`;
}

export const can = (admin, role) => ({ editor: 1, manager: 2, owner: 3 }[admin.role] >= { editor: 1, manager: 2, owner: 3 }[role]);
