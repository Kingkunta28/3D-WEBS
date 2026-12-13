// Product list and the full product editor (details, images, 3D model + regions, variants, stock).
import { get, post, put, patch, del, upload } from '../api.js';
import { $, $$, html, raw, money, centsToInput, toast, debounce, setBusy } from '../util.js';
import { confirmDialog, errorText, statusPill, can } from './ui.js';
import { setDirty } from './app.js';
import { ProductViewer, webglAvailable } from '../viewer.js';
import { viewerConfig } from '../configurator.js';

/* ================================================================ list */

export async function productList({ view, admin }) {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const [{ categories }] = await Promise.all([get('/admin/categories')]);
  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow">Catalog</p><h1>Products</h1></div><a class="btn" href="#/products/new">+ New product</a></div>
    <div class="toolbar">
      <input type="search" id="q" placeholder="Search products…" value="${params.get('q') || ''}" aria-label="Search products">
      <select id="status" aria-label="Status"><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
      <select id="cat" aria-label="Category"><option value="">All categories</option>${categoryOptions(categories, null)}</select>
    </div>
    <div class="panel flush"><table class="table" id="table"><thead><tr>
      <th></th><th>Product</th><th>Category</th><th class="num">Price</th><th class="num">Stock</th><th>Status</th><th></th></tr></thead>
      <tbody><tr><td colspan="7" class="muted">Loading…</td></tr></tbody></table></div>`;
  const load = async () => {
    const u = new URLSearchParams();
    if ($('#q').value.trim()) u.set('q', $('#q').value.trim());
    if ($('#status').value) u.set('status', $('#status').value);
    if ($('#cat').value) u.set('category', $('#cat').value);
    const r = await get(`/admin/products?${u}`);
    $('#table tbody').innerHTML = r.items.length ? html`${r.items.map(p => html`<tr data-id="${p.id}">
      <td class="thumb-cell">${p.image_url ? html`<img src="${p.image_url}" alt="">` : html`<span class="noimg"></span>`}</td>
      <td><a href="#/products/${p.id}"><b>${p.name}</b></a><small class="muted block">${p.variant_count} variant${p.variant_count === 1 ? '' : 's'}${p.model_id ? ' · 3D' : ''}${p.is_featured ? ' · Featured' : ''}${p.is_new_arrival ? ' · New' : ''}</small></td>
      <td>${p.category_name}</td>
      <td class="num">${p.price_from === p.price_to ? money(p.price_from) : `${money(p.price_from)}–${money(p.price_to)}`}</td>
      <td class="num ${p.stock_total === 0 ? 'bad' : ''}">${p.stock_total}</td>
      <td><button class="toggle-status" data-status="${p.status}" title="Click to ${p.status === 'published' ? 'unpublish' : 'publish'}">${statusPill(p.status)}</button></td>
      <td class="row-actions"><a class="btn btn-ghost btn-sm" href="#/products/${p.id}">Edit</a>
        ${p.status === 'published' ? html`<a class="btn btn-ghost btn-sm" href="/product/${p.slug}" target="_blank" rel="noopener">View</a>` : ''}
        ${can(admin, 'manager') ? html`<button class="btn btn-ghost btn-sm danger" data-delete>Delete</button>` : ''}</td></tr>`)}`
      : html`<tr><td colspan="7"><div class="empty small"><p>No products match.</p><a class="btn btn-sm" href="#/products/new">Create a product</a></div></td></tr>`;
  };
  $('#status').value = params.get('status') || '';
  $('#q').addEventListener('input', debounce(load, 250));
  $('#status').addEventListener('change', load);
  $('#cat').addEventListener('change', load);
  $('#table').addEventListener('click', async e => {
    const tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    const id = tr.dataset.id;
    const name = $('b', tr).textContent;
    if (e.target.closest('.toggle-status')) {
      const next = e.target.closest('.toggle-status').dataset.status === 'published' ? 'draft' : 'published';
      try { await patch(`/admin/products/${id}/status`, { status: next }); toast(`${name} ${next === 'published' ? 'published' : 'unpublished'}`); load(); } catch (err) { toast(err.message, { type: 'error' }); }
    }
    if (e.target.closest('[data-delete]')) {
      if (!(await confirmDialog(`Delete “${name}”? Its variants, images and stock records are removed. Past orders keep their snapshot.`))) return;
      try { await del(`/admin/products/${id}`); toast('Product deleted'); load(); } catch (err) { toast(err.message, { type: 'error' }); }
    }
  });
  await load();
}

export function categoryOptions(categories, selected, { exclude } = {}) {
  const byParent = new Map();
  for (const c of categories) {
    const k = c.parent_id || 0;
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k).push(c);
  }
  const out = [];
  const walk = (pid, depth) => {
    for (const c of byParent.get(pid) || []) {
      if (c.id === exclude) continue;
      out.push(html`<option value="${c.id}" ${c.id === selected ? raw('selected') : ''}>${'— '.repeat(depth)}${c.name}</option>`);
      walk(c.id, depth + 1);
    }
  };
  walk(0, 0);
  return out;
}

/* ================================================================ editor */

export async function productEditor({ view, admin, go, id }) {
  const [cats, models, colors, sizes, materials, existing] = await Promise.all([
    get('/admin/categories'), get('/admin/models'), get('/admin/colors'), get('/admin/sizes'), get('/admin/materials'),
    id ? get(`/admin/products/${id}`) : Promise.resolve(null),
  ]);
  const lib = {
    colors: colors.colors, sizes: sizes.sizes, materials: materials.materials, models: models.models,
    color: cid => colors.colors.find(c => c.id === cid), size: sid => sizes.sizes.find(s => s.id === sid), material: mid => materials.materials.find(m => m.id === mid),
  };
  const p = existing?.product;

  // Editable state
  const st = {
    model_id: p?.model_id ?? null,
    regions: (p?.regions || []).map(r => ({ material_name: r.material_name, label: r.label, mode: r.mode, fixed_color_id: r.fixed_color_id, fixed_material_id: r.fixed_material_id, color_ids: r.colors.map(c => c.id) })),
    variants: (p?.variants || []).map(v => ({ ...v, price: centsToInput(v.price_cents) })),
    pick: {
      colors: [...new Set((p?.variants || []).map(v => v.color_id).filter(Boolean))],
      sizes: [...new Set((p?.variants || []).map(v => v.size_id).filter(Boolean))],
      materials: [...new Set((p?.variants || []).map(v => v.material_id).filter(Boolean))],
    },
    images: p?.images || [],
    pendingFiles: [],
    previewColor: null,
    previewMaterial: null,
  };
  let viewer = null;
  let modelMaterials = [];

  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow"><a href="#/products">Products</a></p><h1>${p ? p.name : 'New product'}</h1></div>
      <div class="head-actions">${p && p.status === 'published' ? html`<a class="btn btn-ghost" href="/product/${p.slug}" target="_blank" rel="noopener">View in store ↗</a>` : ''}</div></div>
    <form id="pf" class="editor" novalidate>
      <div class="editor-main">
        <section class="panel"><h2>Details</h2>
          <div class="form-grid">
            <label class="field span-2"><span>Name *</span><input name="name" required maxlength="120" value="${p?.name || ''}"></label>
            <label class="field"><span>URL slug</span><input name="slug" maxlength="120" pattern="[a-z0-9-]+" placeholder="auto from name" value="${p?.slug || ''}"></label>
            <label class="field"><span>Category *</span><select name="category_id" required><option value="">Choose…</option>${categoryOptions(cats.categories, p?.category_id)}</select></label>
            <label class="field span-2"><span>Description</span><textarea name="description" rows="5" maxlength="5000">${p?.description || ''}</textarea></label>
            <label class="field"><span>Base price *</span><input name="base_price" inputmode="decimal" required value="${p ? centsToInput(p.base_price_cents) : ''}" placeholder="45.00"></label>
            <p class="hint span-1">Used as the default for new variants and as the price when a product has no options.</p>
          </div>
        </section>

        <section class="panel"><h2>Images</h2>
          <div class="img-grid" id="images"></div>
          <div class="upload-row">
            <label class="btn btn-ghost btn-sm file-btn">Upload images<input type="file" id="imgInput" accept="image/png,image/jpeg,image/webp" multiple hidden></label>
            <span class="hint">PNG, JPEG or WebP · max 5 MB each. The first image is the product card image and the 3D fallback.</span>
          </div>
        </section>

        <section class="panel"><h2>3D model</h2>
          <div class="form-grid">
            <label class="field span-2"><span>Model</span><select id="modelSelect"><option value="">No 3D model (images only)</option>
              ${lib.models.map(m => html`<option value="${m.id}" ${m.id === st.model_id ? raw('selected') : ''}>${m.name} · ${m.format.toUpperCase()} · ${(m.file_size / 1024).toFixed(0)} KB</option>`)}</select></label>
          </div>
          <div class="upload-row">
            <label class="btn btn-ghost btn-sm file-btn">Upload new GLB / glTF<input type="file" id="modelInput" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" hidden></label>
            <span class="hint">Materials in the file become customisable regions. Max 30 MB. Draco/Meshopt-compressed GLB supported.</span>
          </div>
          <div class="model-preview" id="previewWrap" hidden>
            <div class="preview-stage" id="preview"><div class="viewer-status" id="previewStatus"></div></div>
            <div class="preview-side">
              <p class="hint">Preview with:</p>
              <div class="mini-swatches" id="previewColors"></div>
              <select id="previewMaterial" aria-label="Preview material"></select>
              <button type="button" class="btn btn-ghost btn-sm" id="capture">Capture image from 3D view</button>
              <p class="hint">Saves the current view as a product image.</p>
            </div>
          </div>
          <div id="regions"></div>
        </section>

        <section class="panel"><h2>Options &amp; variants</h2>
          <p class="hint">Choose the colours, sizes and materials this product offers, then generate variants. Every combination gets its own SKU, price and stock.</p>
          <div class="opt-pickers">
            <div><h3>Colours</h3><div class="chip-picker" id="pickColors">${lib.colors.map(c => html`<button type="button" class="pchip" data-kind="colors" data-id="${c.id}"><i style="background:${c.hex}"></i>${c.name}</button>`)}</div></div>
            <div><h3>Sizes</h3><div class="chip-picker" id="pickSizes">${groupSizes(lib.sizes).map(([g, list]) => html`<span class="pgroup">${g}</span>${list.map(s => html`<button type="button" class="pchip" data-kind="sizes" data-id="${s.id}">${s.label}</button>`)}`)}</div></div>
            <div><h3>Materials</h3><div class="chip-picker" id="pickMaterials">${lib.materials.map(m => html`<button type="button" class="pchip" data-kind="materials" data-id="${m.id}">${m.name}</button>`)}</div></div>
          </div>
          <div class="variant-tools">
            <button type="button" class="btn btn-sm" id="genVariants">Generate variants</button>
            <span class="spacer"></span>
            <label class="inline">Set all prices <input id="bulkPrice" inputmode="decimal" placeholder="0.00" size="7"></label>
            <label class="inline">Set all stock <input id="bulkStock" inputmode="numeric" placeholder="0" size="5"></label>
            <button type="button" class="btn btn-ghost btn-sm" id="applyBulk">Apply</button>
          </div>
          <div class="table-wrap"><table class="table variants" id="variants"></table></div>
        </section>
      </div>

      <aside class="editor-side">
        <section class="panel sticky"><h2>Publishing</h2>
          <label class="field"><span>Status</span><select name="status">
            <option value="draft" ${p?.status !== 'published' ? raw('selected') : ''}>Draft — hidden from store</option>
            <option value="published" ${p?.status === 'published' ? raw('selected') : ''}>Published — visible in store</option></select></label>
          ${!can(admin, 'manager') ? html`<p class="hint">Editors can save drafts; a manager publishes.</p>` : ''}
          <label class="check"><input type="checkbox" name="is_featured" ${p?.is_featured ? raw('checked') : ''}> Featured (homepage showroom)</label>
          <label class="check"><input type="checkbox" name="is_new_arrival" ${p?.is_new_arrival ? raw('checked') : ''}> New arrival</label>
          <div class="form-error" id="formError" role="alert"></div>
          <button class="btn btn-block" id="saveBtn">${p ? 'Save changes' : 'Create product'}</button>
          ${p && can(admin, 'manager') ? html`<button type="button" class="btn btn-ghost btn-block danger" id="deleteBtn">Delete product</button>` : ''}
          ${p ? html`<p class="hint">Last updated ${new Date(p.updated_at).toLocaleString()}</p>` : ''}
        </section>
      </aside>
    </form>`;

  const form = $('#pf');
  const markDirty = () => setDirty(true);
  form.addEventListener('input', markDirty);
  form.addEventListener('change', markDirty);
  form.elements.name.addEventListener('input', e => {
    if (!p && !form.elements.slug.dataset.touched) form.elements.slug.placeholder = slug(e.target.value) || 'auto from name';
  });
  form.elements.slug.addEventListener('input', e => { e.target.dataset.touched = '1'; });

  /* ---------- images ---------- */
  function renderImages() {
    const items = [
      ...st.images.map((img, i) => html`<figure class="img-item" data-image="${img.id}"><img src="${img.url}" alt="">
        <figcaption>${i === 0 ? html`<span class="badge-sm">Cover</span>` : ''}
          <span class="img-actions">
            <button type="button" data-move="-1" ${i === 0 ? raw('disabled') : ''} aria-label="Move left">←</button>
            <button type="button" data-move="1" ${i === st.images.length - 1 ? raw('disabled') : ''} aria-label="Move right">→</button>
            <button type="button" data-remove-image aria-label="Delete image">✕</button></span></figcaption></figure>`),
      ...st.pendingFiles.map((f, i) => html`<figure class="img-item pending" data-pending="${i}"><img src="${URL.createObjectURL(f)}" alt="">
        <figcaption><span class="badge-sm">Uploads on save</span><span class="img-actions"><button type="button" data-remove-pending aria-label="Remove">✕</button></span></figcaption></figure>`),
    ];
    $('#images').innerHTML = items.length ? html`${items}` : html`<p class="hint">No images yet.</p>`;
  }
  renderImages();
  $('#imgInput').addEventListener('change', async e => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    if (!p) { st.pendingFiles.push(...files); renderImages(); return; }
    await uploadImages(files);
  });
  async function uploadImages(files, productId = p.id) {
    const fd = new FormData();
    files.forEach(f => fd.append('images', f));
    try {
      const r = await upload(`/admin/products/${productId}/images`, fd);
      st.images = r.images;
      renderImages();
      toast(`${files.length} image${files.length === 1 ? '' : 's'} uploaded`);
    } catch (err) { toast(err.message, { type: 'error' }); throw err; }
  }
  $('#images').addEventListener('click', async e => {
    const fig = e.target.closest('figure');
    if (!fig) return;
    if (e.target.closest('[data-remove-pending]')) { st.pendingFiles.splice(Number(fig.dataset.pending), 1); renderImages(); return; }
    const imgId = Number(fig.dataset.image);
    if (e.target.closest('[data-remove-image]')) {
      if (!(await confirmDialog('Delete this image?'))) return;
      try { st.images = (await del(`/admin/products/${p.id}/images/${imgId}`)).images; renderImages(); } catch (err) { toast(err.message, { type: 'error' }); }
    }
    const mv = e.target.closest('[data-move]');
    if (mv) {
      const i = st.images.findIndex(x => x.id === imgId);
      const j = i + Number(mv.dataset.move);
      [st.images[i], st.images[j]] = [st.images[j], st.images[i]];
      try { st.images = (await patch(`/admin/products/${p.id}/images`, { order: st.images.map(x => x.id) })).images; renderImages(); } catch (err) { toast(err.message, { type: 'error' }); }
    }
  });

  /* ---------- model + regions ---------- */
  const currentModel = () => lib.models.find(m => m.id === st.model_id) || null;

  function syncRegionsWithModel() {
    const m = currentModel();
    if (!m) { st.regions = []; return; }
    const byName = new Map(st.regions.map(r => [r.material_name, r]));
    // Keep configured regions that exist in the model; add any new materials as primary.
    st.regions = m.materials.map(name => byName.get(name) || { material_name: name, label: name.replace(/[_-]+/g, ' '), mode: 'primary', fixed_color_id: null, fixed_material_id: null, color_ids: [], include: true });
    for (const r of st.regions) if (r.include === undefined) r.include = true;
  }
  if (p) { syncRegionsWithModel(); const configured = new Set((p.regions || []).map(r => r.material_name)); st.regions.forEach(r => { r.include = !p.regions.length || configured.has(r.material_name); }); }

  function renderRegions() {
    const m = currentModel();
    if (!m) { $('#regions').innerHTML = ''; return; }
    $('#regions').innerHTML = html`<h3 class="sub">Material regions</h3>
      <p class="hint"><b>Primary</b> regions follow the customer’s colour and material choice. <b>Accent</b> regions let the customer pick from your colour list. <b>Fixed</b> regions always use the colour/material you set. Unticked regions keep the look from the model file.</p>
      <table class="table regions"><thead><tr><th>Use</th><th>Material in file</th><th>Label shown to customers</th><th>Mode</th><th>Settings</th></tr></thead><tbody>
      ${st.regions.map((r, i) => html`<tr data-i="${i}" class="${r.include ? '' : 'off'}">
        <td><input type="checkbox" data-f="include" ${r.include ? raw('checked') : ''} aria-label="Customise ${r.material_name}"></td>
        <td class="mono">${r.material_name}</td>
        <td><input data-f="label" value="${r.label}" maxlength="60" aria-label="Label"></td>
        <td><select data-f="mode" aria-label="Mode">${['primary', 'accent', 'fixed'].map(md => html`<option ${md === r.mode ? raw('selected') : ''}>${md}</option>`)}</select></td>
        <td>${r.mode === 'primary' ? html`<span class="hint">Follows selected colour &amp; material</span>` : html`
          ${r.mode === 'fixed' ? html`<select data-f="fixed_color_id" aria-label="Fixed colour"><option value="">Model colour</option>${lib.colors.map(c => html`<option value="${c.id}" ${c.id === r.fixed_color_id ? raw('selected') : ''}>${c.name}</option>`)}</select>` : ''}
          <select data-f="fixed_material_id" aria-label="Surface material"><option value="">${r.mode === 'fixed' ? 'Model surface' : 'Selected material'}</option>${lib.materials.map(mt => html`<option value="${mt.id}" ${mt.id === r.fixed_material_id ? raw('selected') : ''}>${mt.name}</option>`)}</select>
          ${r.mode === 'accent' ? html`<div class="chip-picker tight">${lib.colors.map(c => html`<button type="button" class="pchip ${r.color_ids.includes(c.id) ? 'on' : ''}" data-accent-color="${c.id}" title="${c.name}"><i style="background:${c.hex}"></i></button>`)}</div>` : ''}`}</td>
      </tr>`)}</tbody></table>`;
  }

  async function renderPreview() {
    const m = currentModel();
    $('#previewWrap').hidden = !m;
    renderRegions();
    if (!m) { viewer?.dispose(); viewer = null; return; }
    if (!webglAvailable()) { $('#previewStatus').textContent = 'WebGL is not available in this browser.'; return; }
    if (!viewer) viewer = new ProductViewer($('#preview'), { autoRotate: false, preserveDrawingBuffer: true });
    $('#previewStatus').innerHTML = '<span class="spinner"></span>';
    try {
      modelMaterials = await viewer.load(m.file_url) || [];
      $('#previewStatus').innerHTML = '';
      applyPreview();
    } catch (err) {
      $('#previewStatus').textContent = `Could not load model: ${err.message || 'unknown error'}`;
    }
  }

  function previewProduct() {
    const used = { colors: st.pick.colors.map(lib.color).filter(Boolean), materials: lib.materials };
    return {
      regions: st.regions.filter(r => r.include).map((r, i) => ({
        id: i + 1, material_name: r.material_name, label: r.label, mode: r.mode,
        fixed_color_hex: lib.color(r.fixed_color_id)?.hex, fixed_material_id: r.fixed_material_id,
        colors: r.color_ids.map(lib.color).filter(Boolean),
      })),
      options: used,
    };
  }
  function applyPreview() {
    if (!viewer) return;
    const pp = previewProduct();
    const colorId = st.previewColor && st.pick.colors.includes(st.previewColor) ? st.previewColor : st.pick.colors[0] ?? null;
    const materialId = st.previewMaterial ?? st.pick.materials[0] ?? null;
    $('#previewColors').innerHTML = html`${st.pick.colors.map(cid => { const c = lib.color(cid); return html`<button type="button" class="swatch-btn ${cid === colorId ? 'on' : ''}" data-preview-color="${cid}" style="background:${c.hex}" title="${c.name}"></button>`; })}`
      || html`<span class="hint">Pick colours below to preview them.</span>`;
    $('#previewMaterial').innerHTML = html`<option value="">No fabric texture</option>${lib.materials.map(m => html`<option value="${m.id}" ${m.id === materialId ? raw('selected') : ''}>${m.name}</option>`)}`;
    viewer.resetMaterials();
    viewer.apply(viewerConfig(pp, { color_id: colorId, material_id: materialId, accents: {} }, modelMaterials), { animate: false });
  }

  $('#modelSelect').addEventListener('change', e => {
    st.model_id = Number(e.target.value) || null;
    syncRegionsWithModel();
    renderPreview();
  });
  $('#modelInput').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', file.name.replace(/\.(glb|gltf)$/i, ''));
    const label = e.target.closest('label');
    label.classList.add('is-busy');
    try {
      const { model } = await upload('/admin/models', fd);
      lib.models.unshift(model);
      $('#modelSelect').insertAdjacentHTML('beforeend', html`<option value="${model.id}">${model.name} · ${model.format.toUpperCase()} · ${(model.file_size / 1024).toFixed(0)} KB</option>`);
      $('#modelSelect').value = String(model.id);
      st.model_id = model.id;
      syncRegionsWithModel();
      renderPreview();
      markDirty();
      toast(`Model uploaded — ${model.materials.length} material region${model.materials.length === 1 ? '' : 's'} found`);
    } catch (err) { toast(err.message, { type: 'error', timeout: 6000 }); } finally { label.classList.remove('is-busy'); }
  });
  $('#regions').addEventListener('change', e => {
    const tr = e.target.closest('tr[data-i]'); if (!tr) return;
    const r = st.regions[Number(tr.dataset.i)];
    const f = e.target.dataset.f;
    if (f === 'include') r.include = e.target.checked;
    else if (f === 'label') r.label = e.target.value;
    else if (f === 'mode') { r.mode = e.target.value; if (r.mode === 'accent' && !r.color_ids.length) r.color_ids = st.pick.colors.slice(0, 4); }
    else if (f === 'fixed_color_id' || f === 'fixed_material_id') r[f] = Number(e.target.value) || null;
    if (f !== 'label') renderRegions();
    applyPreview();
  });
  $('#regions').addEventListener('input', e => { if (e.target.dataset.f === 'label') { const r = st.regions[Number(e.target.closest('tr').dataset.i)]; r.label = e.target.value; } });
  $('#regions').addEventListener('click', e => {
    const b = e.target.closest('[data-accent-color]');
    const tr = e.target.closest('tr[data-i]');
    if (tr && viewer) viewer.highlight(st.regions[Number(tr.dataset.i)].material_name);
    if (!b) return;
    const r = st.regions[Number(tr.dataset.i)];
    const cid = Number(b.dataset.accentColor);
    r.color_ids = r.color_ids.includes(cid) ? r.color_ids.filter(x => x !== cid) : [...r.color_ids, cid];
    b.classList.toggle('on');
    markDirty();
    applyPreview();
  });
  $('#previewColors').addEventListener('click', e => { const b = e.target.closest('[data-preview-color]'); if (b) { st.previewColor = Number(b.dataset.previewColor); applyPreview(); } });
  $('#previewMaterial').addEventListener('change', e => { st.previewMaterial = Number(e.target.value) || 0; applyPreview(); });
  $('#capture').addEventListener('click', async e => {
    if (!viewer) return;
    if (!p) { toast('Create the product first, then capture images.'); return; }
    setBusy(e.currentTarget, true, 'Capturing…');
    try {
      const blob = await viewer.snapshot('image/png');
      await uploadImages([new File([blob], `${slug(p.name)}-3d.png`, { type: 'image/png' })]);
    } catch { /* toast already shown */ } finally { setBusy(e.currentTarget, false); }
  });

  /* ---------- options & variants ---------- */
  function renderPickers() {
    for (const kind of ['colors', 'sizes', 'materials']) {
      $$(`.pchip[data-kind="${kind}"]`).forEach(b => b.classList.toggle('on', st.pick[kind].includes(Number(b.dataset.id))));
    }
  }
  form.addEventListener('click', e => {
    const b = e.target.closest('.pchip[data-kind]'); if (!b) return;
    const kind = b.dataset.kind; const pid = Number(b.dataset.id);
    st.pick[kind] = st.pick[kind].includes(pid) ? st.pick[kind].filter(x => x !== pid) : [...st.pick[kind], pid];
    renderPickers();
    markDirty();
    if (kind !== 'sizes') applyPreview();
  });

  function renderVariants() {
    const t = $('#variants');
    if (!st.variants.length) {
      t.innerHTML = html`<tbody><tr><td class="hint">No variants yet. Pick options above and click <b>Generate variants</b>. A product saved without variants gets one default variant at the base price.</td></tr></tbody>`;
      return;
    }
    t.innerHTML = html`<thead><tr><th>Colour</th><th>Size</th><th>Material</th><th>SKU</th><th class="num">Price</th><th class="num">Stock</th><th>Active</th><th></th></tr></thead><tbody>
      ${st.variants.map((v, i) => { const c = lib.color(v.color_id); return html`<tr data-v="${i}">
        <td>${c ? html`<i class="dot" style="background:${c.hex}"></i> ${c.name}` : html`<span class="hint">—</span>`}</td>
        <td>${lib.size(v.size_id)?.label || html`<span class="hint">—</span>`}</td>
        <td>${lib.material(v.material_id)?.name || html`<span class="hint">—</span>`}</td>
        <td><input data-f="sku" value="${v.sku || ''}" placeholder="auto" maxlength="64" class="mono" aria-label="SKU"></td>
        <td class="num"><input data-f="price" value="${v.price}" inputmode="decimal" size="7" aria-label="Price"></td>
        <td class="num"><input data-f="stock" value="${v.stock ?? 0}" inputmode="numeric" size="5" aria-label="Stock"></td>
        <td><input type="checkbox" data-f="is_active" ${v.is_active === 0 || v.is_active === false ? '' : raw('checked')} aria-label="Active"></td>
        <td><button type="button" class="icon-x" data-remove-variant aria-label="Remove variant">✕</button></td></tr>`; })}</tbody>`;
  }
  $('#variants').addEventListener('input', e => {
    const tr = e.target.closest('tr[data-v]'); if (!tr) return;
    const v = st.variants[Number(tr.dataset.v)];
    const f = e.target.dataset.f;
    v[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  });
  $('#variants').addEventListener('change', e => {
    const tr = e.target.closest('tr[data-v]'); if (!tr) return;
    if (e.target.dataset.f === 'is_active') st.variants[Number(tr.dataset.v)].is_active = e.target.checked;
  });
  $('#variants').addEventListener('click', e => {
    if (!e.target.closest('[data-remove-variant]')) return;
    st.variants.splice(Number(e.target.closest('tr').dataset.v), 1);
    renderVariants();
    markDirty();
  });
  $('#genVariants').addEventListener('click', () => {
    const base = form.elements.base_price.value.trim() || '0.00';
    const cs = st.pick.colors.length ? st.pick.colors : [null];
    const ss = st.pick.sizes.length ? [...st.pick.sizes].sort((a, b) => (lib.size(a)?.sort_order ?? 0) - (lib.size(b)?.sort_order ?? 0)) : [null];
    const ms = st.pick.materials.length ? st.pick.materials : [null];
    const key = v => `${v.color_id || 0}-${v.size_id || 0}-${v.material_id || 0}`;
    const existingByKey = new Map(st.variants.map(v => [key(v), v]));
    const next = [];
    for (const c of cs) for (const m of ms) for (const s of ss) {
      const k = `${c || 0}-${s || 0}-${m || 0}`;
      next.push(existingByKey.get(k) || { color_id: c, size_id: s, material_id: m, sku: '', price: base, stock: 0, is_active: true });
    }
    const removed = st.variants.filter(v => !next.includes(v)).length;
    st.variants = next;
    renderVariants();
    markDirty();
    toast(`${next.length} variant${next.length === 1 ? '' : 's'}${removed ? ` · ${removed} removed` : ''}`);
  });
  $('#applyBulk').addEventListener('click', () => {
    const price = $('#bulkPrice').value.trim();
    const stock = $('#bulkStock').value.trim();
    if (price && !/^\d{1,7}(\.\d{1,2})?$/.test(price)) { toast('Enter a price like 45 or 45.99', { type: 'error' }); return; }
    if (stock && !/^\d+$/.test(stock)) { toast('Stock must be a whole number', { type: 'error' }); return; }
    st.variants.forEach(v => { if (price) v.price = price; if (stock) v.stock = Number(stock); });
    renderVariants();
    markDirty();
  });

  /* ---------- save / delete ---------- */
  function payload() {
    const f = form.elements;
    return {
      name: f.name.value,
      slug: f.slug.value.trim() || undefined,
      category_id: f.category_id.value,
      description: f.description.value,
      base_price: f.base_price.value.trim(),
      status: f.status.value,
      is_featured: f.is_featured.checked,
      is_new_arrival: f.is_new_arrival.checked,
      model_id: st.model_id || undefined,
      regions: st.model_id ? st.regions.filter(r => r.include).map(r => ({
        material_name: r.material_name, label: r.label || r.material_name, mode: r.mode,
        fixed_color_id: r.mode === 'fixed' ? r.fixed_color_id || undefined : undefined,
        fixed_material_id: r.mode !== 'primary' ? r.fixed_material_id || undefined : undefined,
        color_ids: r.mode === 'accent' ? r.color_ids : [],
      })) : [],
      variants: st.variants.map(v => ({
        id: v.id || undefined, color_id: v.color_id || undefined, size_id: v.size_id || undefined, material_id: v.material_id || undefined,
        sku: (v.sku || '').trim() || undefined, price: String(v.price).trim(), stock: Number(v.stock) || 0, is_active: v.is_active !== false && v.is_active !== 0,
      })),
    };
  }
  function localErrors(d) {
    const errs = {};
    if (!d.name.trim() || d.name.trim().length < 2) errs.name = 'Enter a product name (2+ characters).';
    if (!d.category_id) errs.category_id = 'Choose a category.';
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(d.base_price)) errs.base_price = 'Enter a price like 45 or 45.99.';
    d.variants.forEach((v, i) => {
      if (!/^\d{1,7}(\.\d{1,2})?$/.test(v.price)) errs[`variants.${i}`] = `Row ${i + 1}: price must look like 45 or 45.99.`;
      if (!Number.isInteger(v.stock) || v.stock < 0) errs[`variants.${i}`] = `Row ${i + 1}: stock must be 0 or more.`;
    });
    if (d.model_id && d.regions.length && !d.regions.some(r => r.mode === 'primary')) errs.regions = 'At least one ticked region must be “primary”.';
    if (d.regions.some(r => r.mode === 'accent' && !r.color_ids.length)) errs.regions = 'Each accent region needs at least one colour.';
    return errs;
  }
  function showErrors(errs, message = 'Please fix the following:') {
    $$('.field [aria-invalid]', form).forEach(x => x.removeAttribute('aria-invalid'));
    for (const k of Object.keys(errs)) form.elements[k]?.setAttribute?.('aria-invalid', 'true');
    $('#formError').innerHTML = errorText({ message, details: errs });
    $('#formError').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = payload();
    const errs = localErrors(d);
    $('#formError').innerHTML = '';
    if (Object.keys(errs).length) { showErrors(errs); return; }
    const btn = $('#saveBtn');
    setBusy(btn, true, 'Saving…');
    try {
      const r = p ? await put(`/admin/products/${p.id}`, d) : await post('/admin/products', d);
      setDirty(false);
      if (!p && st.pendingFiles.length) {
        try { await uploadImages(st.pendingFiles, r.product.id); } catch { /* product saved; user can retry upload */ }
      }
      toast(p ? 'Product saved' : 'Product created');
      if (!p) go(`#/products/${r.product.id}`); else go(location.hash);
    } catch (err) {
      setBusy(btn, false);
      showErrors(err.details || {}, err.message);
    }
  });
  $('#deleteBtn')?.addEventListener('click', async () => {
    if (!(await confirmDialog(`Delete “${p.name}”? This removes its variants, images and stock. Past orders keep their snapshot.`))) return;
    try { await del(`/admin/products/${p.id}`); setDirty(false); toast('Product deleted'); go('#/products'); } catch (err) { toast(err.message, { type: 'error' }); }
  });

  renderPickers();
  renderVariants();
  renderPreview();
  return () => viewer?.dispose();
}

function groupSizes(sizes) {
  const groups = new Map();
  for (const s of sizes) { if (!groups.has(s.size_group)) groups.set(s.size_group, []); groups.get(s.size_group).push(s); }
  return [...groups];
}
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
