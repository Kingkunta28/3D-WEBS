import { get } from '../api.js';
import { $, html } from '../util.js';
import * as store from '../store.js';
import { renderBag, productCard, bindCardActions, skeletonCards } from '../components.js';

export async function renderCart(main) {
  document.title = 'Your bag — VirtualFit';
  main.innerHTML = html`<section class="page-pad narrow">
    <h1 class="display">Your bag</h1>
    <div class="bag-page" id="bagPage"><p class="muted">Loading…</p></div></section>`;
  await store.refreshCart().catch(() => {});
  const el = $('#bagPage');
  const draw = () => renderBag(el, { compact: false });
  draw();
  return store.on('cart', draw);
}

export async function renderWishlist(main, { isCurrent }) {
  document.title = 'Wishlist — VirtualFit';
  main.innerHTML = html`<section class="page-pad">
    <h1 class="display">Wishlist</h1>
    <p class="muted" id="wishNote"></p>
    <div class="grid" id="wishGrid">${skeletonCards(4)}</div></section>`;
  const grid = $('#wishGrid');
  async function draw() {
    let items;
    if (store.state.user) items = (await store.refreshWishlist())?.items || [];
    else {
      const ids = [...store.state.wishlist];
      items = ids.length ? (await get(`/products?ids=${ids.join(',')}&limit=100`)).items : [];
    }
    if (!isCurrent()) return;
    $('#wishNote').innerHTML = store.state.user
      ? ''
      : html`Saved on this device. <a href="/account?next=/wishlist" data-link>Sign in</a> to keep your wishlist across devices.`;
    grid.innerHTML = items.length
      ? html`${items.map(p => productCard(p))}`
      : html`<div class="empty-state wide"><h3>Nothing saved yet</h3><p class="muted">Tap the heart on any product to save it here.</p>
          <a class="btn" href="/shop" data-link>Explore the shop</a></div>`;
  }
  await draw();
  const unbind = bindCardActions(grid);
  // Re-render when an item is removed so it disappears from the list.
  const off = store.on('wishlist', () => {
    for (const card of grid.querySelectorAll('.card[data-product]')) {
      if (!store.state.wishlist.has(Number(card.dataset.product))) card.remove();
    }
    if (!grid.querySelector('.card[data-product]')) draw();
  });
  return () => { unbind(); off(); };
}
