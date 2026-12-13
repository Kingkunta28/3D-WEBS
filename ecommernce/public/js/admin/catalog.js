// Categories, 3D model library, option libraries (colours / materials / sizes) and inventory.
import { get, post, put, patch, del, upload } from '../api.js';
import { $, html, raw, money, centsToInput, toast, formData, setBusy, debounce } from '../util.js';
import { modal, confirmDialog, errorText, can } from './ui.js';
import { categoryOptions } from './products.js';
import { ProductViewer, webglAvailable } from '../viewer.js';

/** Open a form in a modal; onSave(data, form) may throw ApiError to show errors inline. */
function formModal({ title, fields, onSave, saveLabel = 'Save' }) {
  const m = modal({
    title,
    body: html`<div class="modal-form">${raw(fields)}<div class="form-error" data-error role="alert"></div>
      <div class="modal-actions"><button class="btn btn-ghost" value="cancel" formnovalidate>Cancel</button><button class="btn" value="save" data-save>${saveLabel}</button></div></div>`,
  });
  const form = $('form', m.el);
  form.addEventListener('submit', async e => {
    if (e.submitter?.value !== 'save') return;
    e.preventDefault();
    const btn = $('[data-save]', form);
    setBusy(btn, true);
    try {
      await onSave(formData(form), form);
      m.close('saved');
    } catch (err) {
      $('[data-error]', form).innerHTML = errorText(err);
      setBusy(btn, false);
    }
  });
  return m;
}

/* ================================================================ categories */

export async function categoriesView({ view, admin }) {
  const draw = async () => {
    const { categories } = await get('/admin/categories');
    const byParent = new Map();
    categories.forEach(c => { const k = c.parent_id || 0; if (!byParent.has(k)) byParent.set(k, []); byParent.get(k).push(c); });
    const rows = [];
    const walk = (pid, depth) => (byParent.get(pid) || []).forEach(c => { rows.push([c, depth]); walk(c.id, depth + 1); });
    walk(0, 0);
    view.innerHTML = html`
      <div class="page-head"><div><p class="eyebrow">Catalog</p><h1>Categories</h1></div><button class="btn" id="newCat">+ New category</button></div>
      <p class="hint">The store navigation, category pages and filters are generated from this list. Top-level categories with published products appear in the header.</p>
      <div class="panel flush"><table class="table"><thead><tr><th>Name</th><th>Slug</th><th class="num">Products</th><th class="num">Order</th><th></th></tr></thead><tbody>
      ${rows.length ? rows.map(([c, depth]) => html`<tr data-id="${c.id}">
        <td style="padding-left:${16 + depth * 22}px">${depth ? html`<span class="tree">└</span> ` : ''}<b>${c.name}</b></td>
        <td class="mono">/category/${c.slug}</td><td class="num">${c.direct_count_all}</td><td class="num">${c.sort_order}</td>
        <td class="row-actions"><a class="btn btn-ghost btn-sm" href="/category/${c.slug}" target="_blank" rel="noopener">View</a>
          <button class="btn btn-ghost btn-sm" data-edit>Edit</button>
          ${can(admin, 'manager') ? html`<button class="btn btn-ghost btn-sm danger" data-delete>Delete</button>` : ''}</td></tr>`)
        : html`<tr><td colspan="5" class="muted">No categories yet.</td></tr>`}</tbody></table></div>`;

    const edit = c => formModal({
      title: c ? `Edit ${c.name}` : 'New category',
      fields: html`<div class="form-grid">
        <label class="field span-2"><span>Name *</span><input name="name" required maxlength="80" value="${c?.name || ''}"></label>
        <label class="field"><span>Slug</span><input name="slug" maxlength="120" placeholder="auto from name" value="${c?.slug || ''}"></label>
        <label class="field"><span>Parent</span><select name="parent_id"><option value="">— Top level —</option>${categoryOptions(categories, c?.parent_id, { exclude: c?.id })}</select></label>
        <label class="field span-2"><span>Description</span><textarea name="description" rows="3" maxlength="1000">${c?.description || ''}</textarea></label>
        <label class="field"><span>Sort order</span><input name="sort_order" type="number" value="${c?.sort_order ?? 0}"></label></div>`,
      onSave: async d => {
        const body = { ...d, slug: d.slug || undefined, parent_id: d.parent_id || undefined };
        if (c) await put(`/admin/categories/${c.id}`, body); else await post('/admin/categories', body);
        toast(c ? 'Category saved' : 'Category created');
        draw();
      },
    });
    $('#newCat').addEventListener('click', () => edit(null));
    view.querySelector('tbody').addEventListener('click', async e => {
      const tr = e.target.closest('tr[data-id]'); if (!tr) return;
      const c = categories.find(x => x.id === Number(tr.dataset.id));
      if (e.target.closest('[data-edit]')) edit(c);
      if (e.target.closest('[data-delete]')) {
        if (!(await confirmDialog(`Delete the “${c.name}” category?`))) return;
        try { await del(`/admin/categories/${c.id}`); toast('Category deleted'); draw(); } catch (err) { toast(err.message, { type: 'error', timeout: 6000 }); }
      }
    });
  };
  await draw();
}

/* ================================================================ 3D models */

export async function modelsView({ view, admin }) {
  let viewer = null;
  const draw = async () => {
    const { models } = await get('/admin/models');
    view.innerHTML = html`
      <div class="page-head"><div><p class="eyebrow">Catalog</p><h1>3D models</h1></div>
        <label class="btn file-btn">Upload GLB / glTF<input type="file" id="upModel" accept=".glb,.gltf" hidden></label></div>
      <p class="hint">Upload binary glTF (.glb) or self-contained .gltf files (max 30 MB). Each material in the file becomes a region you can make customisable on a product. Draco- and Meshopt-compressed GLB files are supported.</p>
      <div class="models-layout">
        <div class="panel flush"><table class="table"><thead><tr><th>Model</th><th>Material regions</th><th class="num">Size</th><th class="num">Used by</th><th></th></tr></thead><tbody>
        ${models.length ? models.map(m => html`<tr data-id="${m.id}">
          <td><b class="model-name">${m.name}</b><small class="muted block">${m.format.toUpperCase()} · ${m.mesh_count} mesh${m.mesh_count === 1 ? '' : 'es'}</small></td>
          <td>${m.materials.map(x => html`<span class="tagx">${x}</span>`)}</td>
          <td class="num">${(m.file_size / 1024).toFixed(0)} KB</td><td class="num">${m.usage}</td>
          <td class="row-actions"><button class="btn btn-ghost btn-sm" data-preview>Preview</button><button class="btn btn-ghost btn-sm" data-rename>Rename</button>
            ${can(admin, 'manager') ? html`<button class="btn btn-ghost btn-sm danger" data-delete>Delete</button>` : ''}</td></tr>`)
          : html`<tr><td colspan="5" class="muted">No models uploaded yet.</td></tr>`}</tbody></table></div>
        <div class="panel preview-panel"><h2 id="pvTitle">Preview</h2><div class="preview-stage tall" id="pv"><div class="viewer-status" id="pvStatus"><span class="hint">Choose “Preview” on a model.</span></div></div></div>
      </div>`;

    $('#upModel').addEventListener('change', async e => {
      const file = e.target.files[0]; e.target.value = '';
      if (!file) return;
      const fd = new FormData(); fd.append('file', file); fd.append('name', file.name.replace(/\.(glb|gltf)$/i, ''));
      const label = e.target.closest('label'); label.classList.add('is-busy');
      try { const { model } = await upload('/admin/models', fd); toast(`Uploaded ${model.name} — ${model.materials.length} region(s)`); viewer?.dispose(); viewer = null; await draw(); }
      catch (err) { toast(err.message, { type: 'error', timeout: 7000 }); label.classList.remove('is-busy'); }
    });
    view.querySelector('tbody').addEventListener('click', async e => {
      const tr = e.target.closest('tr[data-id]'); if (!tr) return;
      const m = models.find(x => x.id === Number(tr.dataset.id));
      if (e.target.closest('[data-preview]')) {
        $('#pvTitle').textContent = m.name;
        if (!webglAvailable()) { $('#pvStatus').textContent = 'WebGL is not available.'; return; }
        viewer ??= new ProductViewer($('#pv'), { autoRotate: true });
        $('#pvStatus').innerHTML = '<span class="spinner"></span>';
        try { await viewer.load(m.file_url); $('#pvStatus').innerHTML = ''; } catch (err) { $('#pvStatus').textContent = `Could not load: ${err.message || err}`; }
      }
      if (e.target.closest('[data-rename]')) {
        formModal({
          title: 'Rename model',
          fields: html`<label class="field"><span>Name</span><input name="name" required maxlength="100" value="${m.name}"></label>`,
          onSave: async d => { await patch(`/admin/models/${m.id}`, d); toast('Renamed'); viewer?.dispose(); viewer = null; draw(); },
        });
      }
      if (e.target.closest('[data-delete]')) {
        if (!(await confirmDialog(`Delete the model “${m.name}”?`))) return;
        try { await del(`/admin/models/${m.id}`); toast('Model deleted'); viewer?.dispose(); viewer = null; draw(); } catch (err) { toast(err.message, { type: 'error', timeout: 6000 }); }
      }
    });
  };
  await draw();
  return () => viewer?.dispose();
}

/* ================================================================ libraries */

export async function libraryView({ view, admin }) {
  const tab = new URLSearchParams(location.hash.split('?')[1] || '').get('tab') || 'colors';
  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow">Catalog</p><h1>Colours, materials &amp; sizes</h1></div><button class="btn" id="addBtn">+ Add</button></div>
    <div class="tabs">${[['colors', 'Colours'], ['materials', 'Materials & fabrics'], ['sizes', 'Sizes']].map(([k, l]) => html`<a href="#/library?tab=${k}" class="${k === tab ? 'on' : ''}">${l}</a>`)}</div>
    <div id="lib"></div>`;
  const lib = $('#lib');
  const canDelete = can(admin, 'manager');

  async function colorsTab() {
    const { colors } = await get('/admin/colors');
    lib.innerHTML = html`<div class="panel flush"><table class="table"><thead><tr><th>Colour</th><th>HEX</th><th class="num">Variants</th><th></th></tr></thead><tbody>
      ${colors.map(c => html`<tr data-id="${c.id}"><td><i class="dot lg" style="background:${c.hex}"></i> <b>${c.name}</b></td><td class="mono">${c.hex}</td><td class="num">${c.usage}</td>
        <td class="row-actions"><button class="btn btn-ghost btn-sm" data-edit>Edit</button>${canDelete ? html`<button class="btn btn-ghost btn-sm danger" data-delete>Delete</button>` : ''}</td></tr>`)}</tbody></table></div>`;
    const edit = c => {
      const m = formModal({
        title: c ? `Edit ${c.name}` : 'New colour',
        fields: html`<div class="form-grid"><label class="field span-2"><span>Name *</span><input name="name" required maxlength="60" value="${c?.name || ''}"></label>
          <label class="field"><span>HEX *</span><input name="hex" required pattern="#[0-9a-fA-F]{6}" value="${c?.hex || '#'}" maxlength="7"></label>
          <label class="field"><span>Picker</span><input type="color" data-picker value="${c?.hex || '#888888'}"></label></div>`,
        onSave: async d => { if (c) await put(`/admin/colors/${c.id}`, d); else await post('/admin/colors', d); toast('Colour saved'); colorsTab(); },
      });
      const hex = $('[name="hex"]', m.el); const picker = $('[data-picker]', m.el);
      picker.addEventListener('input', () => { hex.value = picker.value.toUpperCase(); });
      hex.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(hex.value)) picker.value = hex.value; });
    };
    bindRows(colors, edit, c => `/admin/colors/${c.id}`, colorsTab);
    return () => edit(null);
  }

  async function materialsTab() {
    const { materials } = await get('/admin/materials');
    lib.innerHTML = html`<p class="hint">Materials control how the 3D model’s surface looks: roughness, metalness and a tileable fabric texture (greyscale works best — it is tinted by the selected colour).</p>
      <div class="panel flush"><table class="table"><thead><tr><th></th><th>Material</th><th class="num">Roughness</th><th class="num">Metalness</th><th class="num">Tiling</th><th class="num">Variants</th><th></th></tr></thead><tbody>
      ${materials.map(m => html`<tr data-id="${m.id}"><td class="thumb-cell">${m.texture_url ? html`<img src="${m.texture_url}" alt="">` : html`<span class="noimg"></span>`}</td>
        <td><b>${m.name}</b><small class="muted block">${m.description}</small></td><td class="num">${m.roughness}</td><td class="num">${m.metalness}</td><td class="num">${m.texture_scale}×</td><td class="num">${m.usage}</td>
        <td class="row-actions"><button class="btn btn-ghost btn-sm" data-edit>Edit</button>${canDelete ? html`<button class="btn btn-ghost btn-sm danger" data-delete>Delete</button>` : ''}</td></tr>`)}</tbody></table></div>`;
    const edit = m => formModal({
      title: m ? `Edit ${m.name}` : 'New material',
      fields: html`<div class="form-grid">
        <label class="field span-2"><span>Name *</span><input name="name" required maxlength="60" value="${m?.name || ''}"></label>
        <label class="field span-2"><span>Description</span><input name="description" maxlength="300" value="${m?.description || ''}"></label>
        <label class="field"><span>Roughness (0–1)</span><input name="roughness" type="number" min="0" max="1" step="0.05" value="${m?.roughness ?? 0.8}"></label>
        <label class="field"><span>Metalness (0–1)</span><input name="metalness" type="number" min="0" max="1" step="0.05" value="${m?.metalness ?? 0}"></label>
        <label class="field"><span>Texture tiling</span><input name="texture_scale" type="number" min="0.1" max="64" step="0.5" value="${m?.texture_scale ?? 4}"></label>
        <label class="field"><span>Texture image</span><input name="texture" type="file" accept="image/png,image/jpeg,image/webp"></label>
        ${m?.texture_url ? html`<label class="check span-2"><input type="checkbox" name="remove_texture"> Remove current texture</label>` : ''}</div>`,
      onSave: async (_d, form) => {
        const fd = new FormData();
        for (const el of form.elements) {
          if (!el.name) continue;
          if (el.type === 'file') { if (el.files[0]) fd.append(el.name, el.files[0]); } else if (el.type === 'checkbox') { if (el.checked) fd.append(el.name, 'true'); } else fd.append(el.name, el.value);
        }
        await upload(m ? `/admin/materials/${m.id}` : '/admin/materials', fd, m ? 'PUT' : 'POST');
        toast('Material saved');
        materialsTab();
      },
    });
    bindRows(materials, edit, m => `/admin/materials/${m.id}`, materialsTab);
    return () => edit(null);
  }

  async function sizesTab() {
    const { sizes } = await get('/admin/sizes');
    lib.innerHTML = html`<p class="hint">Sizes are grouped (e.g. apparel, waist, shoes) so each product can use the right size chart.</p>
      <div class="panel flush"><table class="table"><thead><tr><th>Label</th><th>Group</th><th class="num">Order</th><th class="num">Variants</th><th></th></tr></thead><tbody>
      ${sizes.map(s => html`<tr data-id="${s.id}"><td><b>${s.label}</b></td><td>${s.size_group}</td><td class="num">${s.sort_order}</td><td class="num">${s.usage}</td>
        <td class="row-actions"><button class="btn btn-ghost btn-sm" data-edit>Edit</button>${canDelete ? html`<button class="btn btn-ghost btn-sm danger" data-delete>Delete</button>` : ''}</td></tr>`)}</tbody></table></div>`;
    const edit = s => formModal({
      title: s ? `Edit size ${s.label}` : 'New size',
      fields: html`<div class="form-grid"><label class="field"><span>Label *</span><input name="label" required maxlength="20" value="${s?.label || ''}"></label>
        <label class="field"><span>Group *</span><input name="size_group" required maxlength="40" list="groups" value="${s?.size_group || 'apparel'}">
          <datalist id="groups">${[...new Set(sizes.map(x => x.size_group))].map(g => html`<option value="${g}">`)}</datalist></label>
        <label class="field"><span>Sort order</span><input name="sort_order" type="number" min="0" value="${s?.sort_order ?? 0}"></label></div>`,
      onSave: async d => { if (s) await put(`/admin/sizes/${s.id}`, d); else await post('/admin/sizes', d); toast('Size saved'); sizesTab(); },
    });
    bindRows(sizes, edit, s => `/admin/sizes/${s.id}`, sizesTab);
    return () => edit(null);
  }

  function bindRows(list, edit, urlOf, redraw) {
    lib.querySelector('tbody').addEventListener('click', async e => {
      const tr = e.target.closest('tr[data-id]'); if (!tr) return;
      const item = list.find(x => x.id === Number(tr.dataset.id));
      if (e.target.closest('[data-edit]')) edit(item);
      if (e.target.closest('[data-delete]')) {
        if (!(await confirmDialog(`Delete “${item.name || item.label}”?`))) return;
        try { await del(urlOf(item)); toast('Deleted'); redraw(); } catch (err) { toast(err.message, { type: 'error', timeout: 6000 }); }
      }
    });
  }

  const tabs = { colors: colorsTab, materials: materialsTab, sizes: sizesTab };
  const add = await (tabs[tab] || colorsTab)();
  $('#addBtn').addEventListener('click', () => add());
}

/* ================================================================ inventory */

export async function inventoryView({ view }) {
  view.innerHTML = html`
    <div class="page-head"><div><p class="eyebrow">Catalog</p><h1>Inventory</h1></div></div>
    <div class="toolbar"><input type="search" id="q" placeholder="Filter by product or SKU…" aria-label="Filter">
      <label class="check"><input type="checkbox" id="low"> Low stock only (≤ 3)</label></div>
    <div class="panel flush"><table class="table" id="inv"><tbody><tr><td class="muted">Loading…</td></tr></tbody></table></div>`;
  let rows = [];
  const render = () => {
    const term = $('#q').value.trim().toLowerCase();
    const list = rows.filter(r => !term || r.product_name.toLowerCase().includes(term) || r.sku.toLowerCase().includes(term));
    $('#inv').innerHTML = html`<thead><tr><th>Product</th><th>Variant</th><th>SKU</th><th class="num">Price</th><th class="num">Stock</th><th></th></tr></thead><tbody>
      ${list.length ? list.map(r => html`<tr data-id="${r.id}" class="${r.is_active ? '' : 'off'}">
        <td><a href="#/products/${r.product_id}">${r.product_name}</a>${r.status === 'draft' ? html` <span class="pill-status s-draft">draft</span>` : ''}</td>
        <td>${r.color_name ? html`<i class="dot" style="background:${r.color_hex}"></i> ${r.color_name}` : ''} ${r.size_label || ''} ${r.material_name ? `· ${r.material_name}` : ''}</td>
        <td class="mono">${r.sku}</td>
        <td class="num"><input data-f="price" value="${centsToInput(r.price_cents)}" size="7" inputmode="decimal" aria-label="Price"></td>
        <td class="num"><input data-f="stock" value="${r.stock}" size="5" inputmode="numeric" aria-label="Stock" class="${r.stock === 0 ? 'bad' : r.stock <= 3 ? 'warn' : ''}"></td>
        <td><button class="btn btn-ghost btn-sm" data-save disabled>Save</button></td></tr>`) : html`<tr><td colspan="6" class="muted">No variants found.</td></tr>`}</tbody>`;
  };
  const load = async () => { rows = (await get(`/admin/inventory${$('#low').checked ? '?low=1' : ''}`)).rows; render(); };
  $('#q').addEventListener('input', debounce(render, 150));
  $('#low').addEventListener('change', load);
  $('#inv').addEventListener('input', e => { const tr = e.target.closest('tr[data-id]'); if (tr) $('[data-save]', tr).disabled = false; });
  $('#inv').addEventListener('click', async e => {
    const b = e.target.closest('[data-save]'); if (!b) return;
    const tr = b.closest('tr');
    const price = $('[data-f="price"]', tr).value.trim();
    const stock = $('[data-f="stock"]', tr).value.trim();
    setBusy(b, true);
    try {
      await patch(`/admin/variants/${tr.dataset.id}`, { price, stock });
      const r = rows.find(x => x.id === Number(tr.dataset.id));
      r.price_cents = Math.round(Number(price) * 100); r.stock = Number(stock);
      toast(`Updated ${r.sku} · ${money(r.price_cents)} · ${r.stock} in stock`);
      setBusy(b, false); b.disabled = true;
    } catch (err) { toast(errorText(err).replace(/<[^>]+>/g, ' '), { type: 'error', timeout: 6000 }); setBusy(b, false); }
  });
  await load();
}

