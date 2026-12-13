import { html } from '../util.js';
import { renderHome } from './home.js';
import { renderShop } from './shop.js';
import { renderProduct } from './product.js';
import { renderCart, renderWishlist } from './bag.js';
import { renderCheckout, renderOrder } from './checkout.js';
import { renderAccount } from './account.js';

export const routes = [
  { name: 'home', pattern: /^\/$/, render: renderHome },
  { name: 'shop', pattern: /^\/shop\/?$/, render: renderShop },
  { name: 'shop', pattern: /^\/category\/(?<slug>[a-z0-9-]+)\/?$/, render: renderShop },
  { name: 'product', pattern: /^\/product\/(?<slug>[a-z0-9-]+)\/?$/, render: renderProduct },
  { name: 'cart', pattern: /^\/cart\/?$/, render: renderCart },
  { name: 'wishlist', pattern: /^\/wishlist\/?$/, render: renderWishlist },
  { name: 'checkout', pattern: /^\/checkout\/?$/, render: renderCheckout },
  { name: 'order', pattern: /^\/orders?\/(?<number>VF-[0-9A-Z-]+)\/?$/, render: renderOrder },
  { name: 'account', pattern: /^\/account\/?$/, render: renderAccount },
  { name: 'account', pattern: /^\/login\/?$/, render: renderAccount },
];

export function notFound(main) {
  document.title = 'Not found — VirtualFit';
  main.innerHTML = html`<section class="empty-state page-pad">
    <p class="eyebrow">404</p><h1 class="display">This page doesn’t exist.</h1>
    <p class="muted">The link may be outdated, or the product may have been removed.</p>
    <a class="btn" href="/shop" data-link>Browse the shop</a></section>`;
}
