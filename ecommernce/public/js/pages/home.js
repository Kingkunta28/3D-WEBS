// Homepage: the VirtualFit "spatial showroom" (draggable arc of featured products around a live 3D model),
// followed by new arrivals and category entry points. Only the centred product's model is ever loaded.
import { get } from '../api.js';
import { $, html, raw, money, icons, toast } from '../util.js';
import * as store from '../store.js';
import { productCard, bindCardActions } from '../components.js';
import { ProductViewer, webglAvailable } from '../viewer.js';
import {
  initialSelection, viewerConfig, resolveVariant, optionStatus, displayPrice, customizationPayload,
} from '../configurator.js';
import { openBag } from '../app.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mod = (a, n) => ((a % n) + n) % n;

export async function renderHome(main, { navigate, isCurrent }) {
  document.title = 'VirtualFit — 3D Fashion Store';
  main.innerHTML = html`
    <section class="showroom" id="showroom" aria-label="Featured products in 3D">
      <div class="ghost" aria-hidden="true"><span>F</span><span>I</span><span>T</span></div>
      <div class="hero-copy">
        <p class="eyebrow">Spatial try-on</p>
        <h1 class="display">Configure it in 3D.<br><em>Wear what you built.</em></h1>
      </div>
      <div class="stage" id="stage"><div class="arc" id="arc"></div></div>
      <div class="hero-viewer" id="heroViewer">
        <div class="viewer-status" id="heroStatus"><span class="spinner"></span></div>
      </div>
      <button class="arrow prev glass" id="prev" aria-label="Previous product">${raw(icons.prev)}</button>
      <button class="arrow next glass" id="next" aria-label="Next product">${raw(icons.next)}</button>
      <section class="buy glass" id="buy" aria-live="polite">
        <a class="thumb" id="bThumb" href="#" data-link aria-label="View product details"></a>
        <div class="info">
          <div class="ln b-name" id="bName"><span>&nbsp;</span></div>
          <div class="ln b-price" id="bPrice"><span>&nbsp;</span></div>
        </div>
        <div class="blk"><div class="lbl">Size</div><div class="chips" id="chips"></div></div>
        <div class="blk colblk"><div class="lbl ln" id="bColor"><span>Colour</span></div><div class="dots" id="dots"></div></div>
        <div class="buy-actions">
          <button class="btn btn-sm" id="bAdd">Add to bag</button>
          <a class="btn btn-sm btn-ghost" id="bMore" href="#" data-link>Customise</a>
        </div>
      </section>
      <div class="cur" id="cur" aria-hidden="true"><div class="ring"></div><div class="cdot"></div><span class="t t-try">VIEW</span><span class="t t-drag">DRAG</span></div>
    </section>

    <section class="section page-pad">
      <div class="section-head"><h2 class="display-sm">New arrivals</h2><a class="link-arrow" href="/shop?sort=newest" data-link>Shop all →</a></div>
      <div class="grid" id="newGrid"></div>
    </section>

    <section class="section page-pad">
      <div class="section-head"><h2 class="display-sm">Shop by category</h2></div>
      <div class="cat-grid" id="catGrid"></div>
    </section>

    <section class="section page-pad how">
      <div class="how-step"><span>01</span><h3>Pick a piece</h3><p class="muted">Every product with a 3D badge has a real model you can turn, zoom and inspect.</p></div>
      <div class="how-step"><span>02</span><h3>Make it yours</h3><p class="muted">Swap colours, fabrics and trims and see the model update instantly.</p></div>
      <div class="how-step"><span>03</span><h3>Order that exact build</h3><p class="muted">Your bag keeps the precise variant and customisation you configured.</p></div>
    </section>`;

  const cleanups = [];
  const [featured, fresh, cats] = await Promise.all([
    get('/products?featured=1&sort=featured&limit=12'),
    get('/products?new=1&sort=newest&limit=8'),
    get('/categories'),
  ]);
  if (!isCurrent()) return;

  // New arrivals (images only — no 3D on the grid).
  const newGrid = $('#newGrid');
  const newItems = fresh.items.length ? fresh.items : (await get('/products?sort=newest&limit=8')).items;
  newGrid.innerHTML = newItems.length
    ? html`${newItems.map(p => productCard(p))}`
    : html`<p class="muted">New products will appear here as soon as they are published.</p>`;
  cleanups.push(bindCardActions(newGrid));

  $('#catGrid').innerHTML = html`${cats.categories.filter(c => c.product_count > 0).map(c => html`
    <a class="cat-tile" href="/category/${c.slug}" data-link>
      <span class="cat-name">${c.name}</span>
      <span class="cat-sub">${c.children.filter(x => x.product_count).map(x => x.name).join(' · ') || c.description}</span>
      <span class="cat-count">${c.product_count} piece${c.product_count === 1 ? '' : 's'} →</span>
    </a>`)}`;

  const items = featured.items.length ? featured.items : (await get('/products?sort=newest&limit=8')).items;
  if (!items.length) {
    $('#showroom').innerHTML = html`<div class="empty-state"><p class="eyebrow">VirtualFit</p><h1 class="display">The showroom is being prepared.</h1>
      <p class="muted">Products published from the admin dashboard will appear here.</p></div>`;
    return () => cleanups.forEach(f => f());
  }
  cleanups.push(showroom(items, navigate));
  return () => cleanups.forEach(f => f());
}

/* ------------------------------------------------------------------ showroom */

function showroom(items, navigate) {
  const K = items.length;
  const reps = Math.max(1, Math.ceil(8 / K));
  const N = K * reps;
  const HALF = N / 2;
  const stage = $('#stage');
  const arc = $('#arc');
  const ghost = $('.showroom .ghost');
  const letters = [...ghost.children];
  const cur = $('#cur');
  const status = $('#heroStatus');
  const details = new Map();
  let disposed = false;

  /* ---- viewer ---- */
  let viewer = null;
  if (webglAvailable()) {
    try { viewer = new ProductViewer($('#heroViewer'), { autoRotate: true, zoom: [0.7, 1.4] }); } catch { viewer = null; }
  }
  const heroImg = document.createElement('img');
  heroImg.className = 'hero-fallback';
  heroImg.alt = '';
  if (!viewer) $('#heroViewer').appendChild(heroImg);

  /* ---- layout ---- */
  let W; let H; let XS;
  const isPhone = () => innerWidth <= 767;
  function layout() {
    W = innerWidth; H = innerHeight;
    const ph = isPhone();
    const CW = ph ? Math.min(W * 0.26, 140) : Math.min(W * 0.13, H * 0.28);
    $('#showroom').style.setProperty('--CW', `${CW}px`);
    XS = (ph ? [0, 0.36, 0.5, 0.56, 0.6, 0.62] : [0, 0.25, 0.37, 0.445, 0.49, 0.52]).map(v => v * W);
  }
  const xAt = a => {
    if (a >= 5) return XS[5];
    const i = Math.floor(a); const f = a - i;
    return XS[i] + (XS[i + 1] - XS[i]) * f;
  };

  /* ---- cards ---- */
  const cards = [];
  for (let i = 0; i < N; i++) {
    const it = items[i % K];
    const el = document.createElement('div');
    el.className = 'arc-card glass';
    el.dataset.i = i;
    el.innerHTML = html`<div class="g">${it.image_url ? html`<img src="${it.image_url}" alt="" draggable="false" loading="lazy">` : ''}</div>
      <div class="nm">${it.name}</div><div class="pr">${money(it.price_from)}</div><div class="sheen"></div>`;
    if (!RM) el.addEventListener('pointerenter', () => { el.classList.remove('sh'); void el.offsetWidth; el.classList.add('sh'); });
    el.addEventListener('animationend', () => el.classList.remove('sh'));
    arc.appendChild(el);
    cards.push({ el, seed: i * 1.37 + 0.4, vis: null, z: null, blur: null });
  }

  /* ---- state ---- */
  let pos = 0; let target = 0; let intro = RM ? 1 : 0; let introStart = 0;
  let sx = 0; let sy = 0; let tx = 0; let ty = 0;
  let dragging = false; let drag = null; let vel = 0; let lastX = 0; let lastT = 0;
  let shown = -1;
  let product = null; let sel = null;

  /* ---- buy card ---- */
  const ROLL = { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' };
  function roll(ln, text) {
    const curSpan = ln.querySelector('span:not(.out)');
    if (curSpan && curSpan.textContent === text) return;
    ln.querySelectorAll('span.out').forEach(s => s.remove());
    const nw = document.createElement('span'); nw.textContent = text;
    if (RM || !curSpan) { ln.innerHTML = ''; ln.appendChild(nw); return; }
    curSpan.classList.add('out');
    ln.appendChild(nw);
    curSpan.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], { ...ROLL, fill: 'forwards' }).onfinish = () => curSpan.remove();
    nw.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], ROLL);
  }

  function renderBuy() {
    if (!product) return;
    const color = product.options.colors.find(c => c.id === sel.color_id);
    const price = displayPrice(product, sel);
    roll($('#bName'), product.name);
    roll($('#bPrice'), (price.exact ? '' : 'From ') + money(price.cents));
    roll($('#bColor'), color ? `Colour · ${color.name}` : 'Colour');
    $('#chips').innerHTML = html`${product.options.sizes.map(s => {
      const st = optionStatus(product, sel, 'size_id', s.id);
      return html`<button class="chip ${s.id === sel.size_id ? 'on' : ''}" data-size="${s.id}" ${st !== 'available' ? raw('disabled') : ''}
        aria-pressed="${s.id === sel.size_id}" title="${st === 'soldout' ? 'Sold out' : s.label}">${s.label.replace(/^EU /, '')}</button>`;
    })}`;
    $('#dots').innerHTML = html`${product.options.colors.map(c => html`
      <button class="dot ${c.id === sel.color_id ? 'on' : ''}" data-color="${c.id}" style="background:${c.hex}" aria-label="${c.name}" aria-pressed="${c.id === sel.color_id}"></button>`)}`;
    const variant = resolveVariant(product, sel);
    const add = $('#bAdd');
    add.disabled = !!variant && variant.stock <= 0;
    add.textContent = variant ? (variant.stock > 0 ? 'Add to bag' : 'Sold out') : (product.options.sizes.length > 1 ? 'Select size' : 'Add to bag');
    const link = `/product/${product.slug}?color=${sel.color_id ?? ''}${sel.material_id ? `&material=${sel.material_id}` : ''}${sel.size_id ? `&size=${sel.size_id}` : ''}`;
    $('#bMore').href = link;
    $('#bThumb').href = link;
  }

  async function loadDetail(slug) {
    if (!details.has(slug)) details.set(slug, get(`/products/${slug}`).then(r => r.product));
    return details.get(slug);
  }

  async function tryOn(idx) {
    shown = idx;
    const it = items[idx];
    const thumb = $('#bThumb');
    thumb.innerHTML = it.image_url ? html`<img src="${it.image_url}" alt="">` : '';
    if (!RM) thumb.animate([{ transform: 'translateY(40%) scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
    try {
      const p = await loadDetail(it.slug);
      if (disposed || shown !== idx) return;
      product = p;
      sel = initialSelection(p);
      renderBuy();
      if (viewer && p.model) {
        status.hidden = false;
        status.classList.remove('error');
        status.innerHTML = '<span class="spinner"></span>';
        const names = await viewer.load(p.model.url);
        if (disposed || shown !== idx || !names) return;
        await viewer.apply(viewerConfig(p, sel, names), { animate: false });
        status.hidden = true;
      } else {
        heroImg.src = p.images[0]?.url || it.image_url || '';
        if (viewer) { status.hidden = false; status.innerHTML = '<span class="muted small">3D preview not available</span>'; }
      }
    } catch (e) {
      if (disposed || shown !== idx) return;
      status.hidden = false;
      status.classList.add('error');
      status.innerHTML = html`<span class="small">Couldn’t load the 3D model.</span>`;
      console.warn(e);
    }
  }

  $('#chips').addEventListener('click', e => {
    const c = e.target.closest('[data-size]'); if (!c || !product) return;
    sel.size_id = Number(c.dataset.size);
    renderBuy();
  });
  $('#dots').addEventListener('click', e => {
    const d = e.target.closest('[data-color]'); if (!d || !product) return;
    sel.color_id = Number(d.dataset.color);
    if (sel.size_id && optionStatus(product, sel, 'size_id', sel.size_id) !== 'available') sel.size_id = null;
    renderBuy();
    viewer?.apply(viewerConfig(product, sel, [...(viewer.regions?.keys() || [])]));
  });
  $('#bAdd').addEventListener('click', async () => {
    if (!product) return;
    const variant = resolveVariant(product, sel);
    if (!variant) {
      $('#chips').classList.remove('nudge'); void $('#chips').offsetWidth; $('#chips').classList.add('nudge');
      toast('Choose a size first.');
      return;
    }
    const btn = $('#bAdd');
    btn.disabled = true;
    try {
      const r = await store.addToCart({ variant_id: variant.id, quantity: 1, customization: customizationPayload(product, sel) });
      toast(r.capped ? 'Added — limited by available stock.' : `${product.name} added to your bag`, { action: { label: 'View bag', onClick: openBag } });
    } catch (err) { toast(err.message, { type: 'error' }); } finally { btn.disabled = false; renderBuy(); }
  });

  /* ---- frame loop (ported from the original VirtualFit showroom) ---- */
  let cx = -100; let cy = -100; let mx = -100; let my = -100;
  let raf = 0;
  function frame(now) {
    const t = now / 1000;
    if (!dragging) pos = RM ? target : pos + (target - pos) * 0.11;
    if (intro < 1) { introStart ||= now; intro = Math.min(1, (now - introStart) / 1400); }
    const ie = 1 - Math.pow(1 - intro, 3);
    sx += (tx - sx) * 0.06; sy += (ty - sy) * 0.06;

    for (let i = 0; i < N; i++) {
      const c = cards[i];
      const u = mod(i - pos + HALF, N) - HALF; const a = Math.abs(u); const sg = Math.sign(u);
      let s; let z; let op; let ry; let blur = 0;
      if (a < 1) { s = 0.55 + 0.45 * a; z = -260 * (1 - a); op = a; ry = -sg * 16 * a; } else {
        s = 1 / (1 + 0.3 * Math.pow(a - 1, 1.15)); z = -110 * (a - 1); op = 1;
        ry = -sg * (16 + 9 * Math.min(2, a - 1));
        blur = Math.max(0, a - 1.6) * 2.4;
      }
      if (a > 3.4) op = Math.max(0, 1 - (a - 3.4) / 0.8);
      const bob = RM ? 0 : Math.sin(t * 1.1 + c.seed) * H * 0.006 * Math.min(1, a);
      const y = bob - (1 - s) * H * 0.04;
      ry += sx * 10;
      const x = sg * xAt(a) * ie;
      op *= ie;
      const el = c.el;
      const vis = op >= 0.01;
      if (vis !== c.vis) { el.style.visibility = vis ? 'visible' : 'hidden'; c.vis = vis; }
      if (!vis) continue;
      el.style.opacity = op.toFixed(3);
      el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) perspective(1300px) translateZ(${z.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${(-sy * 6).toFixed(2)}deg) scale(${(s * (0.6 + 0.4 * ie)).toFixed(4)})`;
      const zi = a < 1 ? 1 : Math.round(100 - 10 * a);
      if (zi !== c.z) { el.style.zIndex = zi; c.z = zi; }
      const bl = Math.round(blur * 10) / 10;
      if (bl !== c.blur) { el.style.filter = bl > 0 ? `blur(${bl}px)` : 'none'; c.blur = bl; }
    }
    ghost.style.transform = `translate(calc(-50% - ${(sx * 40).toFixed(2)}px),${(-sy * 16).toFixed(2)}px)`;
    letters.forEach((l, i) => { l.style.transform = `translateY(${((1 - ie) * (60 + 30 * i)).toFixed(2)}px)`; });

    if (!dragging && Math.abs(target - pos) < 0.02) {
      const idx = mod(Math.round(target), K);
      if (idx !== shown) tryOn(idx);
    }
    cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
    cur.style.transform = `translate3d(${(cx - 29).toFixed(2)}px,${(cy - 29).toFixed(2)}px,0)`;
    raf = requestAnimationFrame(frame);
  }

  /* ---- cursor ---- */
  const showroomEl = $('#showroom');
  function setCursor(el) {
    let st = '';
    if (dragging) st = 'drag';
    else if (el && el.closest('.arc-card')) st = 'try';
    else if (el && el.closest('button, a')) st = 'btn';
    else if (el && el.closest('.stage, .hero-viewer')) st = 'drag';
    cur.classList.toggle('try', st === 'try');
    cur.classList.toggle('drag', st === 'drag');
    cur.classList.toggle('btn', st === 'btn');
  }
  const onMove = e => {
    mx = e.clientX; my = e.clientY;
    const r = showroomEl.getBoundingClientRect();
    const inside = e.clientY >= r.top && e.clientY <= r.bottom;
    cur.classList.toggle('vis', inside && e.pointerType === 'mouse');
    if (!inside) return;
    tx = e.clientX / W - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    setCursor(dragging ? null : document.elementFromPoint(e.clientX, e.clientY));
  };
  addEventListener('pointermove', onMove);
  const onDown = () => cur.classList.add('down');
  const onUp = () => cur.classList.remove('down');
  addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp);

  /* ---- drag / flick / click ---- */
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    dragging = true;
    drag = { x: e.clientX, y: e.clientY, p0: pos, moved: false, card: e.target.closest('.arc-card') };
    lastX = e.clientX; lastT = performance.now(); vel = 0;
    try { stage.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    setCursor(null);
  });
  stage.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) >= 6) drag.moved = true;
    pos = drag.p0 - dx / XS[1];
    const now = performance.now(); const dt = now - lastT;
    if (dt > 0) { const v = (e.clientX - lastX) / dt; vel = vel * 0.5 + v * 0.5; }
    lastX = e.clientX; lastT = now;
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    if (!drag.moved && drag.card) {
      const i = +drag.card.dataset.i;
      const u = mod(i - pos + HALF, N) - HALF;
      if (Math.abs(u) < 0.5 && product) navigate(`/product/${product.slug}`);
      else target = Math.round(pos + u);
    } else {
      if (performance.now() - lastT > 90) vel = 0;
      target = Math.round(pos - vel * 3.2);
    }
    drag = null;
    setCursor(e && document.elementFromPoint(e.clientX, e.clientY));
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  let wAcc = 0; let wLast = 0;
  stage.addEventListener('wheel', e => {
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!horizontal) return; // let vertical wheel scroll the page
    e.preventDefault();
    wAcc += e.deltaX;
    const now = performance.now();
    if (Math.abs(wAcc) > 60) { if (now - wLast >= 260) { target += Math.sign(wAcc); wLast = now; } wAcc = 0; }
  }, { passive: false });

  const step = d => { target = Math.round(target) + d; };
  const onKey = e => {
    if (/input|textarea|select/i.test(document.activeElement.tagName)) return;
    const r = showroomEl.getBoundingClientRect();
    if (r.bottom < 0) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };
  addEventListener('keydown', onKey);
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));

  layout();
  addEventListener('resize', layout);
  raf = requestAnimationFrame(frame);

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerdown', onDown);
    removeEventListener('pointerup', onUp);
    removeEventListener('keydown', onKey);
    removeEventListener('resize', layout);
    viewer?.dispose();
  };
}

