// Administrator API. Every route below the auth endpoints requires an admin session;
// destructive and order/user management routes require higher roles.
import { Router } from 'express';
import { q, tx } from '../db.js';
import { HttpError, validate, v, slugify, idParam } from '../http.js';
import {
  hashPassword, verifyPassword, burnPasswordCheck, createSession, destroySession, requireAdmin, rateLimit,
} from '../auth.js';
import { allCategories, listProducts, productDetail, descendantIds } from '../catalog.js';
import { getOrder, cancelOrder } from '../commerce.js';
import {
  imageUpload, modelUpload, wrapUpload, sniffImage, inspectGltf, saveBuffer, removeUpload,
} from '../uploads.js';

export const admin = Router();
const now = () => new Date().toISOString();

/* ---------------- auth ---------------- */

admin.post('/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), async (req, res) => {
  const data = validate(req.body, { email: v.email(), password: v.string({ max: 200, trim: false }) });
  const a = q.get('SELECT * FROM admin_users WHERE email = ?', data.email);
  if (!a) { await burnPasswordCheck(data.password); throw new HttpError(401, 'Incorrect email or password.'); }
  if (!(await verifyPassword(data.password, a.password_hash)) || !a.is_active) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  q.run('UPDATE admin_users SET last_login_at = ? WHERE id = ?', now(), a.id);
  createSession(res, 'admin', a.id);
  res.json({ admin: { id: a.id, email: a.email, name: a.name, role: a.role } });
});

admin.post('/auth/logout', (req, res) => {
  destroySession(req, res, 'admin');
  res.json({ ok: true });
});

admin.get('/auth/me', (req, res) => res.json({ admin: req.admin || null }));

// Everything after this line needs at least an editor session.
admin.use(requireAdmin('editor'));

/* ---------------- dashboard ---------------- */

admin.get('/stats', (_req, res) => {
  const one = sql => q.get(sql).n;
  res.json({
    products: one('SELECT COUNT(*) n FROM products'),
    published: one(`SELECT COUNT(*) n FROM products WHERE status = 'published'`),
    drafts: one(`SELECT COUNT(*) n FROM products WHERE status = 'draft'`),
    categories: one('SELECT COUNT(*) n FROM categories'),
    models: one('SELECT COUNT(*) n FROM product_models'),
    customers: one('SELECT COUNT(*) n FROM users'),
    orders: one('SELECT COUNT(*) n FROM orders'),
    pending_orders: one(`SELECT COUNT(*) n FROM orders WHERE status = 'pending'`),
    revenue_cents: one(`SELECT COALESCE(SUM(total_cents),0) n FROM orders WHERE status <> 'cancelled'`),
    low_stock: q.all(`
      SELECT v.id, v.sku, p.id AS product_id, p.name, COALESCE(i.quantity,0) AS stock
      FROM product_variants v JOIN products p ON p.id = v.product_id LEFT JOIN inventory i ON i.variant_id = v.id
      WHERE v.is_active = 1 AND COALESCE(i.quantity,0) <= 3 ORDER BY stock, p.name LIMIT 12`),
    recent_orders: q.all(`SELECT id, order_number, email, status, total_cents, created_at FROM orders ORDER BY created_at DESC LIMIT 6`),
  });
});

/* ---------------- categories ---------------- */

const categorySchema = {
  name: v.string({ min: 1, max: 80 }),
  slug: v.slug(),
  parent_id: v.id({ optional: true }),
  description: v.string({ max: 1000, def: '' }),
  sort_order: v.int({ min: -1000, max: 1000, def: 0 }),
};

function checkCategory(data, selfId) {
  if (data.parent_id) {
    if (!q.get('SELECT 1 FROM categories WHERE id = ?', data.parent_id)) throw new HttpError(422, 'Parent category not found.', { parent_id: 'Not found.' });
    if (selfId && descendantIds(selfId).includes(data.parent_id)) {
      throw new HttpError(422, 'A category cannot be placed inside itself.', { parent_id: 'Choose a different parent.' });
    }
  }
  const slug = data.slug || slugify(data.name);
  const clash = q.get('SELECT id FROM categories WHERE slug = ? AND id IS NOT ?', slug, selfId ?? null);
  if (clash) throw new HttpError(409, 'Another category already uses this slug.', { slug: 'Already in use.' });
  return slug;
}

admin.get('/categories', (_req, res) => res.json({ categories: allCategories() }));

admin.post('/categories', (req, res) => {
  const data = validate(req.body, categorySchema);
  const slug = checkCategory(data);
  const r = q.run('INSERT INTO categories (name, slug, parent_id, description, sort_order) VALUES (?, ?, ?, ?, ?)',
    data.name, slug, data.parent_id ?? null, data.description, data.sort_order);
  res.status(201).json({ category: q.get('SELECT * FROM categories WHERE id = ?', Number(r.lastInsertRowid)) });
});

admin.put('/categories/:id', (req, res) => {
  const id = idParam(req);
  if (!q.get('SELECT 1 FROM categories WHERE id = ?', id)) throw new HttpError(404, 'Category not found.');
  const data = validate(req.body, categorySchema);
  const slug = checkCategory(data, id);
  q.run('UPDATE categories SET name = ?, slug = ?, parent_id = ?, description = ?, sort_order = ? WHERE id = ?',
    data.name, slug, data.parent_id ?? null, data.description, data.sort_order, id);
  res.json({ category: q.get('SELECT * FROM categories WHERE id = ?', id) });
});

admin.delete('/categories/:id', requireAdmin('manager'), (req, res) => {
  const id = idParam(req);
  const products = q.get('SELECT COUNT(*) n FROM products WHERE category_id = ?', id).n;
  const children = q.get('SELECT COUNT(*) n FROM categories WHERE parent_id = ?', id).n;
  if (products) throw new HttpError(409, `Move or delete the ${products} product(s) in this category first.`);
  if (children) throw new HttpError(409, `Delete or move the ${children} sub-categor${children === 1 ? 'y' : 'ies'} first.`);
  const r = q.run('DELETE FROM categories WHERE id = ?', id);
  if (!r.changes) throw new HttpError(404, 'Category not found.');
  res.json({ ok: true });
});

/* ---------------- colours ---------------- */

admin.get('/colors', (_req, res) => {
  res.json({ colors: q.all(`SELECT c.*, (SELECT COUNT(*) FROM product_variants v WHERE v.color_id = c.id) AS usage FROM colors c ORDER BY c.name`) });
});
const colorSchema = { name: v.string({ min: 1, max: 60 }), hex: v.hex() };
function uniqueOr409(fn, msg) {
  try { return fn(); } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw new HttpError(409, msg);
    throw e;
  }
}
admin.post('/colors', (req, res) => {
  const d = validate(req.body, colorSchema);
  const r = uniqueOr409(() => q.run('INSERT INTO colors (name, hex) VALUES (?, ?)', d.name, d.hex.toUpperCase()), 'A colour with this name exists.');
  res.status(201).json({ color: q.get('SELECT * FROM colors WHERE id = ?', Number(r.lastInsertRowid)) });
});
admin.put('/colors/:id', (req, res) => {
  const id = idParam(req);
  const d = validate(req.body, colorSchema);
  const r = uniqueOr409(() => q.run('UPDATE colors SET name = ?, hex = ? WHERE id = ?', d.name, d.hex.toUpperCase(), id), 'A colour with this name exists.');
  if (!r.changes) throw new HttpError(404, 'Colour not found.');
  res.json({ color: q.get('SELECT * FROM colors WHERE id = ?', id) });
});
admin.delete('/colors/:id', requireAdmin('manager'), (req, res) => {
  const id = idParam(req);
  const used = q.get('SELECT COUNT(*) n FROM product_variants WHERE color_id = ?', id).n;
  if (used) throw new HttpError(409, `This colour is used by ${used} variant(s). Remove those variants first.`);
  q.run('DELETE FROM colors WHERE id = ?', id);
  res.json({ ok: true });
});

/* ---------------- sizes ---------------- */

admin.get('/sizes', (_req, res) => {
  res.json({ sizes: q.all(`SELECT s.*, (SELECT COUNT(*) FROM product_variants v WHERE v.size_id = s.id) AS usage FROM sizes s ORDER BY s.size_group, s.sort_order`) });
});
const sizeSchema = {
  label: v.string({ min: 1, max: 20 }),
  size_group: v.string({ min: 1, max: 40, pattern: /^[a-z0-9-]+$/, patternMsg: 'Lowercase letters, numbers, hyphens.' }),
  sort_order: v.int({ min: 0, max: 1000, def: 0 }),
};
admin.post('/sizes', (req, res) => {
  const d = validate(req.body, sizeSchema);
  const r = uniqueOr409(() => q.run('INSERT INTO sizes (label, size_group, sort_order) VALUES (?, ?, ?)', d.label, d.size_group, d.sort_order), 'This size already exists in that group.');
  res.status(201).json({ size: q.get('SELECT * FROM sizes WHERE id = ?', Number(r.lastInsertRowid)) });
});
admin.put('/sizes/:id', (req, res) => {
  const id = idParam(req);
  const d = validate(req.body, sizeSchema);
  const r = uniqueOr409(() => q.run('UPDATE sizes SET label = ?, size_group = ?, sort_order = ? WHERE id = ?', d.label, d.size_group, d.sort_order, id), 'This size already exists in that group.');
  if (!r.changes) throw new HttpError(404, 'Size not found.');
  res.json({ size: q.get('SELECT * FROM sizes WHERE id = ?', id) });
});
admin.delete('/sizes/:id', requireAdmin('manager'), (req, res) => {
  const id = idParam(req);
  const used = q.get('SELECT COUNT(*) n FROM product_variants WHERE size_id = ?', id).n;
  if (used) throw new HttpError(409, `This size is used by ${used} variant(s). Remove those variants first.`);
  q.run('DELETE FROM sizes WHERE id = ?', id);
  res.json({ ok: true });
});

/* ---------------- materials (fabric / surface) ---------------- */

admin.get('/materials', (_req, res) => {
  res.json({ materials: q.all(`SELECT m.*, (SELECT COUNT(*) FROM product_variants v WHERE v.material_id = m.id) AS usage FROM materials m ORDER BY m.name`) });
});
const materialSchema = {
  name: v.string({ min: 1, max: 60 }),
  description: v.string({ max: 300, def: '' }),
  roughness: v.number({ min: 0, max: 1, def: 0.8 }),
  metalness: v.number({ min: 0, max: 1, def: 0 }),
  texture_scale: v.number({ min: 0.1, max: 64, def: 4 }),
  remove_texture: v.bool(),
};
function storeTexture(file) {
  if (!file) return undefined;
  const ext = sniffImage(file.buffer);
  if (!ext) throw new HttpError(415, 'Texture must be a real PNG, JPEG or WebP image.');
  return saveBuffer('textures', file.buffer, ext);
}
admin.post('/materials', wrapUpload(imageUpload.single('texture')), (req, res) => {
  const d = validate(req.body, materialSchema);
  const texture = storeTexture(req.file) ?? null;
  const r = uniqueOr409(() => q.run('INSERT INTO materials (name, description, roughness, metalness, texture_url, texture_scale) VALUES (?, ?, ?, ?, ?, ?)',
    d.name, d.description, d.roughness, d.metalness, texture, d.texture_scale), 'A material with this name exists.');
  res.status(201).json({ material: q.get('SELECT * FROM materials WHERE id = ?', Number(r.lastInsertRowid)) });
});
admin.put('/materials/:id', wrapUpload(imageUpload.single('texture')), (req, res) => {
  const id = idParam(req);
  const current = q.get('SELECT * FROM materials WHERE id = ?', id);
  if (!current) throw new HttpError(404, 'Material not found.');
  const d = validate(req.body, materialSchema);
  let texture = current.texture_url;
  const uploaded = storeTexture(req.file);
  if (uploaded || d.remove_texture) { removeUpload(current.texture_url); texture = uploaded ?? null; }
  uniqueOr409(() => q.run('UPDATE materials SET name = ?, description = ?, roughness = ?, metalness = ?, texture_url = ?, texture_scale = ? WHERE id = ?',
    d.name, d.description, d.roughness, d.metalness, texture, d.texture_scale, id), 'A material with this name exists.');
  res.json({ material: q.get('SELECT * FROM materials WHERE id = ?', id) });
});
admin.delete('/materials/:id', requireAdmin('manager'), (req, res) => {
  const id = idParam(req);
  const used = q.get('SELECT COUNT(*) n FROM product_variants WHERE material_id = ?', id).n;
  if (used) throw new HttpError(409, `This material is used by ${used} variant(s). Remove those variants first.`);
  const m = q.get('SELECT texture_url FROM materials WHERE id = ?', id);
  q.run('DELETE FROM materials WHERE id = ?', id);
  if (m) removeUpload(m.texture_url);
  res.json({ ok: true });
});

/* ---------------- 3D models ---------------- */

admin.get('/models', (_req, res) => {
  const models = q.all(`SELECT m.*, (SELECT COUNT(*) FROM products p WHERE p.model_id = m.id) AS usage FROM product_models m ORDER BY m.created_at DESC`)
    .map(m => ({ ...m, materials: JSON.parse(m.materials_json) }));
  res.json({ models });
});

admin.post('/models', wrapUpload(modelUpload.single('file')), (req, res) => {
  if (!req.file) throw new HttpError(422, 'Choose a .glb or .gltf file to upload.', { file: 'Required.' });
  const meta = inspectGltf(req.file.buffer, req.file.originalname);
  const { name } = validate(req.body, { name: v.string({ max: 100, optional: true }) });
  const url = saveBuffer('models', req.file.buffer, `.${meta.format}`);
  const r = q.run('INSERT INTO product_models (name, file_url, format, file_size, materials_json, mesh_count) VALUES (?, ?, ?, ?, ?, ?)',
    name || req.file.originalname.replace(/\.(glb|gltf)$/i, ''), url, meta.format, req.file.size, JSON.stringify(meta.materials), meta.meshCount);
  const m = q.get('SELECT * FROM product_models WHERE id = ?', Number(r.lastInsertRowid));
  res.status(201).json({ model: { ...m, materials: meta.materials } });
});

admin.patch('/models/:id', (req, res) => {
  const id = idParam(req);
  const { name } = validate(req.body, { name: v.string({ min: 1, max: 100 }) });
  const r = q.run('UPDATE product_models SET name = ? WHERE id = ?', name, id);
  if (!r.changes) throw new HttpError(404, 'Model not found.');
  res.json({ ok: true });
});

admin.delete('/models/:id', requireAdmin('manager'), (req, res) => {
  const id = idParam(req);
  const m = q.get('SELECT * FROM product_models WHERE id = ?', id);
  if (!m) throw new HttpError(404, 'Model not found.');
  const used = q.get('SELECT COUNT(*) n FROM products WHERE model_id = ?', id).n;
  if (used) throw new HttpError(409, `This model is assigned to ${used} product(s). Assign another model to them first.`);
  q.run('DELETE FROM product_models WHERE id = ?', id);
  removeUpload(m.file_url);
  res.json({ ok: true });
});

/* ---------------- products ---------------- */

admin.get('/products', (req, res) => {
  const { q: search, status, category, page } = req.query;
  const result = listProducts({
    publicOnly: false,
    search: typeof search === 'string' && search.trim() ? search.trim().slice(0, 100) : undefined,
    status: ['draft', 'published'].includes(status) ? status : undefined,
    categoryId: Number(category) || undefined,
    page: Number(page) || 1,
    limit: 50,
    sort: 'newest',
  });
  res.json(result);
});

admin.get('/products/:id', (req, res) => {
  res.json({ product: productDetail(idParam(req), { publicOnly: false }) });
});

const regionSchema = {
  material_name: v.string({ min: 1, max: 100 }),
  label: v.string({ min: 1, max: 60 }),
  mode: v.oneOf(['primary', 'accent', 'fixed'], { def: 'primary' }),
  fixed_color_id: v.id({ optional: true }),
  fixed_material_id: v.id({ optional: true }),
  color_ids: v.array(v.id(), { max: 50 }),
};
const variantSchema = {
  id: v.id({ optional: true }),
  color_id: v.id({ optional: true }),
  size_id: v.id({ optional: true }),
  material_id: v.id({ optional: true }),
  sku: v.string({ max: 64, optional: true, pattern: /^[A-Za-z0-9._-]+$/, patternMsg: 'Letters, numbers, dot, dash, underscore.' }),
  price: v.money(),
  stock: v.int({ min: 0, max: 1000000, def: 0 }),
  is_active: v.bool({ def: true }),
};
const productSchema = {
  name: v.string({ min: 2, max: 120 }),
  slug: v.slug(),
  category_id: v.id(),
  description: v.string({ max: 5000, def: '' }),
  base_price: v.money(),
  status: v.oneOf(['draft', 'published'], { def: 'draft' }),
  is_featured: v.bool(),
  is_new_arrival: v.bool(),
  model_id: v.id({ optional: true }),
  regions: v.array(v.object(regionSchema), { max: 30 }),
  variants: v.array(v.object(variantSchema), { max: 400 }),
};

const exists = (table, id) => !!q.get(`SELECT 1 FROM ${table} WHERE id = ?`, id);

function skuPart(table, id, col) {
  if (!id) return '';
  const row = q.get(`SELECT ${col} AS v FROM ${table} WHERE id = ?`, id);
  return row ? '-' + slugify(row.v).replace(/-/g, '').toUpperCase().slice(0, 6) : '';
}

function validateProductRefs(d, productId) {
  const errors = {};
  if (!exists('categories', d.category_id)) errors.category_id = 'Category not found.';
  let modelMaterials = null;
  if (d.model_id) {
    const m = q.get('SELECT materials_json FROM product_models WHERE id = ?', d.model_id);
    if (!m) errors.model_id = '3D model not found.';
    else modelMaterials = JSON.parse(m.materials_json);
  }
  const seenRegion = new Set();
  d.regions.forEach((r, i) => {
    if (modelMaterials && !modelMaterials.includes(r.material_name)) errors[`regions.${i}`] = `Material "${r.material_name}" is not in the selected model.`;
    if (seenRegion.has(r.material_name)) errors[`regions.${i}`] = `Region "${r.material_name}" is listed twice.`;
    seenRegion.add(r.material_name);
    if (r.fixed_color_id && !exists('colors', r.fixed_color_id)) errors[`regions.${i}`] = 'Fixed colour not found.';
    if (r.fixed_material_id && !exists('materials', r.fixed_material_id)) errors[`regions.${i}`] = 'Fixed material not found.';
    if (r.mode === 'accent' && !r.color_ids.length) errors[`regions.${i}`] = 'Accent regions need at least one colour choice.';
    for (const c of r.color_ids) if (!exists('colors', c)) errors[`regions.${i}`] = 'Unknown colour in region choices.';
  });
  if (d.regions.length && !d.regions.some(r => r.mode === 'primary')) {
    errors.regions = 'At least one region must follow the selected colour (mode "primary").';
  }
  const combos = new Set();
  const skus = new Set();
  d.variants.forEach((va, i) => {
    if (va.color_id && !exists('colors', va.color_id)) errors[`variants.${i}`] = 'Colour not found.';
    if (va.size_id && !exists('sizes', va.size_id)) errors[`variants.${i}`] = 'Size not found.';
    if (va.material_id && !exists('materials', va.material_id)) errors[`variants.${i}`] = 'Material not found.';
    const key = `${va.color_id || 0}-${va.size_id || 0}-${va.material_id || 0}`;
    if (combos.has(key)) errors[`variants.${i}`] = 'Duplicate option combination.';
    combos.add(key);
    if (va.sku) {
      if (skus.has(va.sku.toUpperCase())) errors[`variants.${i}`] = `SKU ${va.sku} is used twice.`;
      skus.add(va.sku.toUpperCase());
      const clash = q.get('SELECT product_id FROM product_variants WHERE sku = ? COLLATE NOCASE AND product_id IS NOT ?', va.sku, productId ?? null);
      if (clash) errors[`variants.${i}`] = `SKU ${va.sku} belongs to another product.`;
    }
    if (va.id && productId && !q.get('SELECT 1 FROM product_variants WHERE id = ? AND product_id = ?', va.id, productId)) {
      errors[`variants.${i}`] = 'Variant does not belong to this product.';
    }
  });
  if (Object.keys(errors).length) throw new HttpError(422, 'Please correct the highlighted fields.', errors);
}

function saveProduct(d, req, productId) {
  validateProductRefs(d, productId);
  const slug = d.slug || slugify(d.name);
  if (q.get('SELECT 1 FROM products WHERE slug = ? AND id IS NOT ?', slug, productId ?? null)) {
    throw new HttpError(409, 'Another product already uses this URL slug.', { slug: 'Already in use — choose another.' });
  }
  if (req.admin.role === 'editor' && d.status === 'published') {
    const prev = productId && q.get('SELECT status FROM products WHERE id = ?', productId);
    if (!prev || prev.status !== 'published') throw new HttpError(403, 'Editors can save drafts; a manager must publish.');
  }

  return tx(() => {
    if (productId) {
      q.run(`UPDATE products SET name = ?, slug = ?, category_id = ?, description = ?, base_price_cents = ?, status = ?,
               is_featured = ?, is_new_arrival = ?, model_id = ?, updated_at = ? WHERE id = ?`,
        d.name, slug, d.category_id, d.description, d.base_price, d.status, +d.is_featured, +d.is_new_arrival, d.model_id ?? null, now(), productId);
    } else {
      const r = q.run(`INSERT INTO products (name, slug, category_id, description, base_price_cents, status, is_featured, is_new_arrival, model_id)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        d.name, slug, d.category_id, d.description, d.base_price, d.status, +d.is_featured, +d.is_new_arrival, d.model_id ?? null);
      productId = Number(r.lastInsertRowid);
    }

    // Regions: replace wholesale.
    q.run('DELETE FROM product_regions WHERE product_id = ?', productId);
    d.regions.forEach((r, i) => {
      const rr = q.run(`INSERT INTO product_regions (product_id, material_name, label, mode, fixed_color_id, fixed_material_id, sort_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        productId, r.material_name, r.label, r.mode, r.fixed_color_id ?? null, r.fixed_material_id ?? null, i);
      for (const c of new Set(r.color_ids)) q.run('INSERT INTO product_region_colors (region_id, color_id) VALUES (?, ?)', Number(rr.lastInsertRowid), c);
    });

    // Variants: upsert by id, delete the rest. A product always keeps at least one variant.
    const variants = d.variants.length ? d.variants : [{ price: d.base_price, stock: 0, is_active: true }];
    const keep = new Set(variants.filter(x => x.id).map(x => x.id));
    for (const old of q.all('SELECT id FROM product_variants WHERE product_id = ?', productId)) {
      if (!keep.has(old.id)) q.run('DELETE FROM product_variants WHERE id = ?', old.id);
    }
    // Temporarily free SKUs being reassigned within this product to avoid UNIQUE collisions.
    for (const va of variants.filter(x => x.id)) q.run(`UPDATE product_variants SET sku = 'tmp-' || id WHERE id = ?`, va.id);
    const base = slugify(slug).toUpperCase().replace(/-/g, '').slice(0, 10);
    for (const va of variants) {
      let sku = va.sku || `${base}${skuPart('colors', va.color_id, 'name')}${skuPart('sizes', va.size_id, 'label')}${skuPart('materials', va.material_id, 'name')}`;
      let n = 2;
      const original = sku;
      while (q.get('SELECT 1 FROM product_variants WHERE sku = ? COLLATE NOCASE AND id IS NOT ?', sku, va.id ?? null)) sku = `${original}-${n++}`;
      let variantId = va.id;
      if (variantId) {
        q.run('UPDATE product_variants SET color_id = ?, size_id = ?, material_id = ?, sku = ?, price_cents = ?, is_active = ? WHERE id = ?',
          va.color_id ?? null, va.size_id ?? null, va.material_id ?? null, sku, va.price, +va.is_active, variantId);
      } else {
        const r = q.run('INSERT INTO product_variants (product_id, color_id, size_id, material_id, sku, price_cents, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
          productId, va.color_id ?? null, va.size_id ?? null, va.material_id ?? null, sku, va.price, +va.is_active);
        variantId = Number(r.lastInsertRowid);
      }
      q.run(`INSERT INTO inventory (variant_id, quantity, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(variant_id) DO UPDATE SET quantity = excluded.quantity, updated_at = excluded.updated_at`, variantId, va.stock, now());
    }
    return productId;
  });
}

admin.post('/products', (req, res) => {
  const d = validate(req.body, productSchema);
  const id = saveProduct(d, req);
  res.status(201).json({ product: productDetail(id, { publicOnly: false }) });
});

admin.put('/products/:id', (req, res) => {
  const id = idParam(req);
  if (!exists('products', id)) throw new HttpError(404, 'Product not found.');
  const d = validate(req.body, productSchema);
  saveProduct(d, req, id);
  res.json({ product: productDetail(id, { publicOnly: false }) });
});

admin.patch('/products/:id/status', (req, res) => {
  const id = idParam(req);
  const { status } = validate(req.body, { status: v.oneOf(['draft', 'published']) });
  if (status === 'published' && req.admin.role === 'editor') throw new HttpError(403, 'Editors can save drafts; a manager must publish.');
  const r = q.run('UPDATE products SET status = ?, updated_at = ? WHERE id = ?', status, now(), id);
  if (!r.changes) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true, status });
});

admin.delete('/products/:id', requireAdmin('manager'), (req, res) => {
  const id = idParam(req);
  const images = q.all('SELECT url FROM product_images WHERE product_id = ?', id);
  const r = q.run('DELETE FROM products WHERE id = ?', id);
  if (!r.changes) throw new HttpError(404, 'Product not found.');
  // Order history keeps its own snapshot; only uncited image files are removed.
  for (const img of images) {
    if (!q.get('SELECT 1 FROM order_items WHERE image_url = ?', img.url)) removeUpload(img.url);
  }
  res.json({ ok: true });
});

/* product images */

admin.post('/products/:id/images', wrapUpload(imageUpload.array('images', 12)), (req, res) => {
  const id = idParam(req);
  if (!exists('products', id)) throw new HttpError(404, 'Product not found.');
  const files = req.files || [];
  if (!files.length) throw new HttpError(422, 'Choose at least one image.');
  const checked = files.map(f => {
    const ext = sniffImage(f.buffer);
    if (!ext) throw new HttpError(415, `"${f.originalname}" is not a valid PNG, JPEG or WebP image.`);
    return { f, ext };
  });
  const name = q.get('SELECT name FROM products WHERE id = ?', id).name;
  let order = q.get('SELECT COALESCE(MAX(sort_order), -1) AS m FROM product_images WHERE product_id = ?', id).m;
  for (const { f, ext } of checked) {
    const url = saveBuffer('images', f.buffer, ext);
    q.run('INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)', id, url, name, ++order);
  }
  res.status(201).json({ images: q.all('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order, id', id) });
});

admin.patch('/products/:id/images', (req, res) => {
  const id = idParam(req);
  const { order } = validate(req.body, { order: v.array(v.id(), { max: 100 }) });
  tx(() => order.forEach((imgId, i) => q.run('UPDATE product_images SET sort_order = ? WHERE id = ? AND product_id = ?', i, imgId, id)));
  res.json({ images: q.all('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order, id', id) });
});

admin.delete('/products/:id/images/:imageId', (req, res) => {
  const id = idParam(req);
  const img = q.get('SELECT * FROM product_images WHERE id = ? AND product_id = ?', idParam(req, 'imageId'), id);
  if (!img) throw new HttpError(404, 'Image not found.');
  q.run('DELETE FROM product_images WHERE id = ?', img.id);
  if (!q.get('SELECT 1 FROM order_items WHERE image_url = ?', img.url)) removeUpload(img.url);
  res.json({ images: q.all('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order, id', id) });
});

/* ---------------- inventory ---------------- */

admin.get('/inventory', (req, res) => {
  const low = req.query.low === '1';
  res.json({
    rows: q.all(`
      SELECT v.id, v.sku, v.price_cents, v.is_active, p.id AS product_id, p.name AS product_name, p.status,
             c.name AS color_name, c.hex AS color_hex, s.label AS size_label, m.name AS material_name,
             COALESCE(i.quantity, 0) AS stock
      FROM product_variants v JOIN products p ON p.id = v.product_id
      LEFT JOIN colors c ON c.id = v.color_id LEFT JOIN sizes s ON s.id = v.size_id
      LEFT JOIN materials m ON m.id = v.material_id LEFT JOIN inventory i ON i.variant_id = v.id
      ${low ? 'WHERE COALESCE(i.quantity, 0) <= 3' : ''}
      ORDER BY p.name, v.id LIMIT 1000`),
  });
});

admin.patch('/variants/:id', (req, res) => {
  const id = idParam(req);
  const d = validate(req.body, { stock: v.int({ min: 0, max: 1000000, optional: true }), price: v.money({ optional: true }) });
  if (!exists('product_variants', id)) throw new HttpError(404, 'Variant not found.');
  tx(() => {
    if (d.price !== undefined) q.run('UPDATE product_variants SET price_cents = ? WHERE id = ?', d.price, id);
    if (d.stock !== undefined) {
      q.run(`INSERT INTO inventory (variant_id, quantity, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(variant_id) DO UPDATE SET quantity = excluded.quantity, updated_at = excluded.updated_at`, id, d.stock, now());
    }
  });
  res.json({ ok: true });
});

/* ---------------- orders (manager+) ---------------- */

admin.get('/orders', requireAdmin('manager'), (req, res) => {
  const status = req.query.status;
  const valid = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  const rows = valid.includes(status)
    ? q.all(`SELECT o.*, (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS item_count FROM orders o WHERE status = ? ORDER BY created_at DESC LIMIT 500`, status)
    : q.all(`SELECT o.*, (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS item_count FROM orders o ORDER BY created_at DESC LIMIT 500`);
  res.json({ orders: rows });
});

admin.get('/orders/:id', requireAdmin('manager'), (req, res) => {
  const order = getOrder({ id: idParam(req) });
  if (!order) throw new HttpError(404, 'Order not found.');
  res.json({ order });
});

admin.patch('/orders/:id', requireAdmin('manager'), (req, res) => {
  const id = idParam(req);
  const d = validate(req.body, {
    status: v.oneOf(['pending', 'processing', 'shipped', 'delivered', 'cancelled'], { optional: true }),
    payment_status: v.oneOf(['unpaid', 'paid', 'refunded'], { optional: true }),
  });
  const order = q.get('SELECT * FROM orders WHERE id = ?', id);
  if (!order) throw new HttpError(404, 'Order not found.');
  if (order.status === 'cancelled' && d.status && d.status !== 'cancelled') {
    throw new HttpError(409, 'Cancelled orders cannot be reopened (stock has been returned).');
  }
  if (d.status === 'cancelled') cancelOrder(id);
  else if (d.status) q.run('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', d.status, now(), id);
  if (d.payment_status) q.run('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?', d.payment_status, now(), id);
  res.json({ order: getOrder({ id }) });
});

/* ---------------- admin accounts (owner) ---------------- */

admin.get('/users', requireAdmin('owner'), (_req, res) => {
  res.json({ users: q.all('SELECT id, email, name, role, is_active, last_login_at, created_at FROM admin_users ORDER BY created_at') });
});

admin.post('/users', requireAdmin('owner'), async (req, res) => {
  const d = validate(req.body, {
    name: v.string({ min: 2, max: 80 }), email: v.email(),
    password: v.string({ min: 10, max: 200, trim: false }), role: v.oneOf(['owner', 'manager', 'editor']),
  });
  if (q.get('SELECT 1 FROM admin_users WHERE email = ?', d.email)) throw new HttpError(409, 'An administrator with this email exists.');
  const r = q.run('INSERT INTO admin_users (email, password_hash, name, role) VALUES (?, ?, ?, ?)', d.email.toLowerCase(), await hashPassword(d.password), d.name, d.role);
  res.status(201).json({ user: q.get('SELECT id, email, name, role, is_active FROM admin_users WHERE id = ?', Number(r.lastInsertRowid)) });
});

admin.patch('/users/:id', requireAdmin('owner'), async (req, res) => {
  const id = idParam(req);
  const d = validate(req.body, {
    role: v.oneOf(['owner', 'manager', 'editor'], { optional: true }),
    is_active: raw => (raw === undefined ? undefined : v.bool()(raw)),
    password: v.string({ min: 10, max: 200, trim: false, optional: true }),
  });
  if (id === req.admin.id && (d.role && d.role !== 'owner' || d.is_active === false)) {
    throw new HttpError(409, 'You cannot demote or deactivate your own account.');
  }
  if (!exists('admin_users', id)) throw new HttpError(404, 'Administrator not found.');
  if (d.role) q.run('UPDATE admin_users SET role = ? WHERE id = ?', d.role, id);
  if (d.is_active !== undefined) {
    q.run('UPDATE admin_users SET is_active = ? WHERE id = ?', +d.is_active, id);
    if (!d.is_active) q.run('DELETE FROM sessions WHERE admin_id = ?', id);
  }
  if (d.password) {
    q.run('UPDATE admin_users SET password_hash = ? WHERE id = ?', await hashPassword(d.password), id);
    q.run('DELETE FROM sessions WHERE admin_id = ? AND admin_id <> ?', id, req.admin.id);
  }
  res.json({ user: q.get('SELECT id, email, name, role, is_active FROM admin_users WHERE id = ?', id) });
});

admin.delete('/users/:id', requireAdmin('owner'), (req, res) => {
  const id = idParam(req);
  if (id === req.admin.id) throw new HttpError(409, 'You cannot delete your own account.');
  q.run('DELETE FROM admin_users WHERE id = ?', id);
  res.json({ ok: true });
});
