// Product detail page with the full 3D configurator.
import { get } from '../api.js';
import { $, $$, html, raw, money, icons, toast } from '../util.js';
import * as store from '../store.js';
import { ProductViewer, webglAvailable } from '../viewer.js';
import {
  initialSelection, viewerConfig, resolveVariant, optionStatus, displayPrice, customizationPayload, selectableMaterials,
} from '../configurator.js';
import { openBag, setTopCategory } from '../app.js';
import { productCard, bindCardActions } from '../components.js';

export async function renderProduct(main, { params, query, isCurrent }) {
  const { product: p } = await get(`/products/${params.slug}`);
  if (!isCurrent()) return;
  document.title = `${p.name} — VirtualFit`;
  setTopCategory(p.breadcrumb[0]?.slug);

  let sel = initialSelection(p, query);
  let qty = 1;
  let viewer = null;
  let modelMaterials = [];
  let mode = p.model && webglAvailable() ? '3d' : 'image';
  let imageIndex = 0;
  const materials = selectableMaterials(p);
  const accents = p.regions.filter(r => r.mode === 'accent' && r.colors.length);

  main.innerHTML = html`<section class="pdp page-pad">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/" data-link>Home</a>${p.breadcrumb.map(b => html`<a href="/category/${b.slug}" data-link>${b.name}</a>`)}<span aria-current="page">${p.name}</span></nav>
    <div class="pdp-grid">
      <div class="pdp-media">
        <div class="pdp-stage" id="stage">
          <div class="pdp-viewer" id="viewer" ${mode !== '3d' ? raw('hidden') : ''}></div>
          <img class="pdp-image" id="mainImage" alt="${p.name}" ${mode === '3d' ? raw('hidden') : ''}>
          <div class="viewer-status" id="status" hidden></div>
          ${p.model ? html`<div class="viewer-tools glass" id="tools" role="toolbar" aria-label="3D view controls">
            <button id="tRotate" class="on" aria-pressed="true" title="Auto-rotate">${raw(icons.rotate)}<span class="sr-only">Toggle auto-rotate</span></button>
            <button id="tZoomOut" title="Zoom out">${raw(icons.minus)}<span class="sr-only">Zoom out</span></button>
            <button id="tZoomIn" title="Zoom in">${raw(icons.plus)}<span class="sr-only">Zoom in</span></button>
            <button id="tReset" title="Reset view">${raw(icons.reset)}<span class="sr-only">Reset view</span></button>
            <button id="tFull" title="Fullscreen">${raw(icons.expand)}<span class="sr-only">Fullscreen</span></button>
          </div>
          <p class="viewer-hint muted small" id="hint">Drag to rotate 360° · Scroll or pinch to zoom</p>` : ''}
        </div>
        <div class="thumbs" id="thumbs" role="tablist" aria-label="Product views">
          ${p.model ? html`<button class="thumb-btn ${mode === '3d' ? 'on' : ''}" data-view="3d" role="tab" aria-selected="${mode === '3d'}" ${!webglAvailable() ? raw('disabled title="3D is not supported on this device"') : ''}>${raw(icons.cube)}<span>3D</span></button>` : ''}
          ${p.images.map((img, i) => html`<button class="thumb-btn img ${mode === 'image' && i === 0 ? 'on' : ''}" data-view="image" data-index="${i}" role="tab" aria-selected="${mode === 'image' && i === 0}">
            <img src="${img.url}" alt="${img.alt || p.name}" loading="lazy"></button>`)}
        </div>
      </div>

      <div class="pdp-panel">
        ${p.is_new_arrival ? html`<p class="eyebrow">New arrival</p>` : ''}
        <h1 class="display pdp-title">${p.name}</h1>
        <p class="pdp-price" id="price" aria-live="polite"></p>
        <p class="stock" id="stock" aria-live="polite"></p>

        ${p.options.colors.length ? html`<fieldset class="opt"><legend>Colour <b id="colorName"></b></legend>
          <div class="swatches" id="colors">${p.options.colors.map(c => html`
            <button class="swatch" data-color="${c.id}" style="--sw:${c.hex}" title="${c.name}"><span class="sr-only">${c.name}</span></button>`)}</div></fieldset>` : ''}

        ${materials.length > 1 ? html`<fieldset class="opt"><legend>Material <b id="materialName"></b></legend>
          <div class="materials" id="materials">${materials.map(m => html`
            <button class="material" data-material="${m.id}">
              <span class="mat-swatch" style="${m.texture_url ? `background-image:url('${m.texture_url}')` : ''}"></span>
              <span><b>${m.name}</b><small id="matPrice${m.id}"></small></span></button>`)}</div></fieldset>`
        : materials.length === 1 ? html`<p class="opt-static"><span class="muted">Material</span> ${materials[0].name}</p>` : ''}

        ${p.options.sizes.length ? html`<fieldset class="opt"><legend>Size <b id="sizeName"></b></legend>
          <div class="sizes" id="sizes">${p.options.sizes.map(s => html`<button class="chip-sq" data-size="${s.id}">${s.label}</button>`)}</div></fieldset>` : ''}

        ${accents.length ? html`<fieldset class="opt"><legend>Customise</legend><div class="accents" id="accents">
          ${accents.map(r => html`<div class="accent" data-region="${r.id}">
            <span class="accent-label">${r.label} <b data-accent-name="${r.id}"></b></span>
            <div class="swatches sm">${r.colors.map(c => html`<button class="swatch" data-accent="${r.id}" data-color="${c.id}" style="--sw:${c.hex}" title="${c.name}"><span class="sr-only">${r.label}: ${c.name}</span></button>`)}</div>
          </div>`)}</div></fieldset>` : ''}

        <div class="buy-row">
          <div class="stepper lg" aria-label="Quantity">
            <button id="qMinus" aria-label="Decrease quantity">${raw(icons.minus)}</button>
            <span id="qty" aria-live="polite">1</span>
            <button id="qPlus" aria-label="Increase quantity">${raw(icons.plus)}</button>
          </div>
          <button class="btn btn-lg grow" id="add">Add to bag</button>
          <button class="icon-btn wish-lg" id="wish" aria-pressed="false" aria-label="Save to wishlist">${raw(icons.heart)}</button>
        </div>
        <p class="muted small" id="addHint"></p>
        <button class="link-btn" id="resetCustom">${raw(icons.reset)} Reset customisation</button>

        <div class="pdp-desc">
          <h2 class="h-sm">Details</h2>
          <p>${p.description || 'No description yet.'}</p>
          <dl class="spec" id="spec"></dl>
        </div>
      </div>
    </div>
    <section class="section" id="relatedWrap" hidden>
      <div class="section-head"><h2 class="display-sm">More in ${p.category.name}</h2></div>
      <div class="grid" id="related"></div>
    </section>
  </section>`;

  const status = $('#status');
  const mainImage = $('#mainImage');

  /* ---------- rendering of option state ---------- */
  function syncUrl() {
    const u = new URLSearchParams();
    if (sel.color_id) u.set('color', sel.color_id);
    if (sel.material_id && materials.length > 1) u.set('material', sel.material_id);
    if (sel.size_id) u.set('size', sel.size_id);
    history.replaceState({}, '', `${location.pathname}${u.toString() ? `?${u}` : ''}`);
  }

  function update() {
    const color = p.options.colors.find(c => c.id === sel.color_id);
    const material = p.options.materials.find(m => m.id === sel.material_id);
    const size = p.options.sizes.find(s => s.id === sel.size_id);
    const variant = resolveVariant(p, sel);
    const price = displayPrice(p, sel);

    $('#price').textContent = (price.exact ? '' : 'From ') + money(price.cents);
    if ($('#colorName')) $('#colorName').textContent = color ? `· ${color.name}` : '';
    if ($('#materialName')) $('#materialName').textContent = material ? `· ${material.name}` : '';
    if ($('#sizeName')) $('#sizeName').textContent = size ? `· ${size.label}` : '';

    $$('#colors [data-color]').forEach(b => {
      const id = Number(b.dataset.color);
      const st = optionStatus(p, { ...sel, size_id: null }, 'color_id', id);
      b.classList.toggle('on', id === sel.color_id);
      b.classList.toggle('soldout', st !== 'available');
      b.setAttribute('aria-pressed', String(id === sel.color_id));
      b.title = `${p.options.colors.find(c => c.id === id).name}${st === 'soldout' ? ' (sold out)' : ''}`;
    });
    $$('#materials [data-material]').forEach(b => {
      const id = Number(b.dataset.material);
      const st = optionStatus(p, { ...sel, size_id: null }, 'material_id', id);
      b.classList.toggle('on', id === sel.material_id);
      b.classList.toggle('soldout', st !== 'available');
      b.disabled = st === 'unavailable';
      b.setAttribute('aria-pressed', String(id === sel.material_id));
      const dp = displayPrice(p, { ...sel, material_id: id });
      const small = $(`#matPrice${id}`);
      if (small) small.textContent = st === 'soldout' ? 'Sold out' : (dp.exact ? '' : 'from ') + money(dp.cents);
    });
    $$('#sizes [data-size]').forEach(b => {
      const id = Number(b.dataset.size);
      const st = optionStatus(p, sel, 'size_id', id);
      b.classList.toggle('on', id === sel.size_id);
      b.classList.toggle('soldout', st === 'soldout');
      b.disabled = st !== 'available';
      b.setAttribute('aria-pressed', String(id === sel.size_id));
      b.title = st === 'soldout' ? 'Sold out in this combination' : st === 'unavailable' ? 'Not offered in this combination' : '';
    });
    for (const r of accents) {
      const chosen = r.colors.find(c => c.id === sel.accents[r.id]);
      const label = $(`[data-accent-name="${r.id}"]`);
      if (label) label.textContent = chosen ? `· ${chosen.name}` : '';
      $$(`[data-accent="${r.id}"]`).forEach(b => {
        const on = Number(b.dataset.color) === sel.accents[r.id];
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }

    const stock = $('#stock');
    const add = $('#add');
    const hint = $('#addHint');
    const maxQty = variant ? Math.min(99, variant.stock) : 99;
    if (qty > maxQty && maxQty > 0) qty = maxQty;
    $('#qty').textContent = qty;
    $('#qMinus').disabled = qty <= 1;
    $('#qPlus').disabled = qty >= maxQty;
    if (!p.variants.length) {
      stock.textContent = 'Currently unavailable';
      stock.className = 'stock out';
      add.disabled = true; add.textContent = 'Unavailable';
    } else if (!variant) {
      const missing = [p.options.sizes.length && !sel.size_id ? 'size' : null].filter(Boolean);
      stock.textContent = '';
      add.disabled = false;
      add.textContent = missing.length ? `Select ${missing.join(' & ')}` : 'Unavailable';
      if (!missing.length) add.disabled = true;
    } else if (variant.stock <= 0) {
      stock.textContent = 'Sold out in this combination';
      stock.className = 'stock out';
      add.disabled = true; add.textContent = 'Sold out';
    } else {
      stock.textContent = variant.stock <= 3 ? `Only ${variant.stock} left` : 'In stock';
      stock.className = `stock ${variant.stock <= 3 ? 'low' : 'in'}`;
      add.disabled = false;
      add.textContent = `Add to bag · ${money(variant.price_cents * qty)}`;
    }
    hint.textContent = '';
    $('#spec').innerHTML = html`
      ${variant ? html`<div><dt>SKU</dt><dd>${variant.sku}</dd></div>` : ''}
      ${material ? html`<div><dt>Material</dt><dd>${material.name}${material.description ? html` — <span class="muted">${material.description}</span>` : ''}</dd></div>` : ''}
      <div><dt>Category</dt><dd>${p.category.name}</dd></div>
      ${p.model ? html`<div><dt>3D model</dt><dd>${p.model.name}</dd></div>` : ''}`;
    const wished = store.state.wishlist.has(p.id);
    $('#wish').classList.toggle('on', wished);
    $('#wish').setAttribute('aria-pressed', String(wished));
    $('#wish').setAttribute('aria-label', wished ? 'Remove from wishlist' : 'Save to wishlist');
    syncUrl();
  }

  function apply3d(animate = true) {
    if (viewer && modelMaterials.length) viewer.apply(viewerConfig(p, sel, modelMaterials), { animate });
  }

  /* ---------- views (3D / images) ---------- */
  function showImage(i) {
    imageIndex = i;
    const img = p.images[i];
    mode = 'image';
    $('#viewer').hidden = true;
    mainImage.hidden = false;
    $('#tools')?.setAttribute('hidden', '');
    $('#hint')?.setAttribute('hidden', '');
    mainImage.src = img ? img.url : '';
    mainImage.alt = img?.alt || p.name;
    if (!img) mainImage.hidden = true;
    status.hidden = !!img || !!viewer;
    if (!img) { status.hidden = false; status.innerHTML = '<span class="muted small">No images yet</span>'; }
    markThumb();
  }
  function show3d() {
    mode = '3d';
    $('#viewer').hidden = false;
    mainImage.hidden = true;
    $('#tools')?.removeAttribute('hidden');
    $('#hint')?.removeAttribute('hidden');
    markThumb();
    if (!viewer) initViewer();
    else viewer.resize();
  }
  function markThumb() {
    $$('#thumbs .thumb-btn').forEach(b => {
      const on = b.dataset.view === mode && (mode === '3d' || Number(b.dataset.index) === imageIndex);
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  async function initViewer() {
    status.hidden = false;
    status.classList.remove('error');
    status.innerHTML = html`<div class="loader"><span class="spinner"></span><span class="pct" id="pct">Loading 3D model…</span></div>`;
    try {
      viewer = new ProductViewer($('#viewer'), {
        autoRotate: true,
        onProgress: f => { const el = $('#pct'); if (el) el.textContent = `Loading 3D model… ${Math.round(f * 100)}%`; },
      });
      modelMaterials = await viewer.load(p.model.url) || [];
      if (!isCurrent()) return;
      apply3d(false);
      status.hidden = true;
    } catch (err) {
      console.warn('3D load failed', err);
      viewer?.dispose();
      viewer = null;
      const b = $('#thumbs [data-view="3d"]');
      if (b) { b.disabled = true; b.title = '3D preview unavailable'; }
      if (p.images.length) {
        showImage(0);
        toast('The 3D model could not be loaded — showing photos instead.');
      } else {
        status.hidden = false;
        status.classList.add('error');
        status.innerHTML = html`<p>The 3D preview couldn’t be loaded.</p><button class="btn btn-sm btn-ghost" id="retry">Try again</button>`;
        $('#retry').addEventListener('click', () => { $('#viewer').innerHTML = ''; initViewer(); });
      }
    }
  }

  /* ---------- events ---------- */
  $('#thumbs').addEventListener('click', e => {
    const b = e.target.closest('.thumb-btn'); if (!b || b.disabled) return;
    if (b.dataset.view === '3d') show3d(); else showImage(Number(b.dataset.index));
  });
  $('#colors')?.addEventListener('click', e => {
    const b = e.target.closest('[data-color]'); if (!b) return;
    sel.color_id = Number(b.dataset.color);
    if (sel.size_id && optionStatus(p, sel, 'size_id', sel.size_id) !== 'available') sel.size_id = null;
    if (mode !== '3d' && viewer) show3d();
    update(); apply3d();
  });
  $('#materials')?.addEventListener('click', e => {
    const b = e.target.closest('[data-material]'); if (!b || b.disabled) return;
    sel.material_id = Number(b.dataset.material);
    if (sel.size_id && optionStatus(p, sel, 'size_id', sel.size_id) !== 'available') sel.size_id = null;
    if (mode !== '3d' && viewer) show3d();
    update(); apply3d();
  });
  $('#sizes')?.addEventListener('click', e => {
    const b = e.target.closest('[data-size]'); if (!b || b.disabled) return;
    sel.size_id = Number(b.dataset.size) === sel.size_id && p.options.sizes.length > 1 ? null : Number(b.dataset.size);
    update();
  });
  $('#accents')?.addEventListener('click', e => {
    const b = e.target.closest('[data-accent]'); if (!b) return;
    sel.accents[Number(b.dataset.accent)] = Number(b.dataset.color);
    if (mode !== '3d' && viewer) show3d();
    update(); apply3d();
  });
  $('#qMinus').addEventListener('click', () => { qty = Math.max(1, qty - 1); update(); });
  $('#qPlus').addEventListener('click', () => { qty = Math.min(99, qty + 1); update(); });
  $('#resetCustom').addEventListener('click', () => {
    sel = initialSelection(p);
    qty = 1;
    update(); apply3d();
    viewer?.resetView();
    toast('Customisation reset');
  });
  $('#add').addEventListener('click', async () => {
    const variant = resolveVariant(p, sel);
    if (!variant) {
      const sizes = $('#sizes');
      if (sizes) { sizes.classList.remove('nudge'); void sizes.offsetWidth; sizes.classList.add('nudge'); }
      $('#addHint').textContent = 'Please choose a size.';
      return;
    }
    const btn = $('#add');
    btn.disabled = true;
    btn.classList.add('is-busy');
    try {
      const r = await store.addToCart({ variant_id: variant.id, quantity: qty, customization: customizationPayload(p, sel) });
      toast(r.capped ? 'Added — quantity limited by available stock.' : `${p.name} added to your bag`, { action: { label: 'View bag', onClick: openBag } });
    } catch (err) {
      toast(err.message, { type: 'error' });
    } finally {
      btn.classList.remove('is-busy');
      update();
    }
  });
  $('#wish').addEventListener('click', async () => {
    try {
      const added = await store.toggleWishlist(p.id);
      toast(added ? 'Saved to wishlist' : 'Removed from wishlist');
      update();
    } catch (err) { toast(err.message, { type: 'error' }); }
  });

  // 3D toolbar
  $('#tRotate')?.addEventListener('click', e => {
    const on = !e.currentTarget.classList.contains('on');
    e.currentTarget.classList.toggle('on', on);
    e.currentTarget.setAttribute('aria-pressed', String(on));
    viewer?.setAutoRotate(on);
  });
  $('#tZoomIn')?.addEventListener('click', () => viewer?.zoom(0.8));
  $('#tZoomOut')?.addEventListener('click', () => viewer?.zoom(1.25));
  $('#tReset')?.addEventListener('click', () => viewer?.resetView());
  $('#tFull')?.addEventListener('click', () => {
    const stage = $('#stage');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => stage.classList.toggle('pseudo-full'));
    else stage.classList.toggle('pseudo-full');
  });

  const unsubWish = store.on('wishlist', update);
  update();
  if (mode === '3d') show3d(); else if (p.images.length) showImage(0); else showImage(-1);

  // Related products (images only).
  get(`/products?category=${p.category.slug}&limit=5`).then(r => {
    if (!isCurrent()) return;
    const items = r.items.filter(x => x.id !== p.id).slice(0, 4);
    if (!items.length) return;
    $('#related').innerHTML = html`${items.map(x => productCard(x))}`;
    $('#relatedWrap').hidden = false;
  }).catch(() => {});
  const unbindRelated = bindCardActions($('#related'));

  return () => {
    unsubWish();
    unbindRelated();
    viewer?.dispose();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
}
