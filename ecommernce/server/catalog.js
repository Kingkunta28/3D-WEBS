// Catalog queries shared by the storefront and admin APIs.
import { q } from './db.js';
import { HttpError } from './http.js';

export function allCategories() {
  return q.all(`
    SELECT c.id, c.parent_id, c.name, c.slug, c.description, c.sort_order,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'published') AS direct_count,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS direct_count_all
    FROM categories c ORDER BY c.sort_order, c.name`);
}

/** Nested tree; product_count includes descendants. */
export function categoryTree({ includeEmpty = true } = {}) {
  const rows = allCategories().map(c => ({ ...c, children: [] }));
  const byId = new Map(rows.map(c => [c.id, c]));
  const roots = [];
  for (const c of rows) {
    const parent = c.parent_id && byId.get(c.parent_id);
    (parent ? parent.children : roots).push(c);
  }
  const total = c => (c.product_count = c.direct_count + c.children.reduce((s, ch) => s + total(ch), 0));
  roots.forEach(total);
  const prune = list => list.filter(c => includeEmpty || c.product_count > 0).map(c => ({ ...c, children: prune(c.children) }));
  return prune(roots);
}

export function descendantIds(categoryId) {
  return q.all(`
    WITH RECURSIVE tree(id) AS (
      SELECT id FROM categories WHERE id = ?
      UNION ALL SELECT c.id FROM categories c JOIN tree t ON c.parent_id = t.id
    ) SELECT id FROM tree`, categoryId).map(r => r.id);
}

export function categoryBreadcrumb(categoryId) {
  return q.all(`
    WITH RECURSIVE up(id, parent_id, name, slug, depth) AS (
      SELECT id, parent_id, name, slug, 0 FROM categories WHERE id = ?
      UNION ALL SELECT c.id, c.parent_id, c.name, c.slug, up.depth + 1 FROM categories c JOIN up ON c.id = up.parent_id
    ) SELECT id, name, slug FROM up ORDER BY depth DESC`, categoryId);
}

const SORTS = {
  newest: 'created_at DESC, id DESC',
  price_asc: 'price_from ASC, id DESC',
  price_desc: 'price_from DESC, id DESC',
  name: 'name COLLATE NOCASE ASC',
  featured: 'is_featured DESC, created_at ASC, id ASC',
};

const CARD_SELECT = `
  SELECT p.id, p.name, p.slug, p.status, p.is_featured, p.is_new_arrival, p.created_at, p.updated_at,
         p.base_price_cents, p.category_id, p.model_id,
         c.name AS category_name, c.slug AS category_slug,
         COALESCE((SELECT MIN(v.price_cents) FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1), p.base_price_cents) AS price_from,
         COALESCE((SELECT MAX(v.price_cents) FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1), p.base_price_cents) AS price_to,
         (SELECT i.url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_url,
         (SELECT COUNT(*) FROM product_variants v WHERE v.product_id = p.id) AS variant_count,
         (SELECT COALESCE(SUM(inv.quantity), 0) FROM product_variants v JOIN inventory inv ON inv.variant_id = v.id
            WHERE v.product_id = p.id AND v.is_active = 1) AS stock_total
  FROM products p JOIN categories c ON c.id = p.category_id`;

/**
 * Filterable, sortable, paginated product listing.
 * Public callers always get published products only.
 */
export function listProducts(opts = {}) {
  const {
    search, categorySlug, categoryId, minPrice, maxPrice, sort = 'newest',
    page = 1, limit = 24, featured, newArrival, colorIds, sizeIds, status, publicOnly = true, ids,
  } = opts;
  const where = [];
  const params = [];
  if (ids) {
    if (!ids.length) return { items: [], total: 0, page: 1, limit, category: null };
    where.push(`id IN (${ids.map(() => '?').join(',')})`);
    params.push(...ids);
  }
  if (publicOnly) where.push(`status = 'published'`);
  else if (status) { where.push('status = ?'); params.push(status); }

  let category = null;
  if (categorySlug || categoryId) {
    category = categorySlug
      ? q.get('SELECT * FROM categories WHERE slug = ?', categorySlug)
      : q.get('SELECT * FROM categories WHERE id = ?', categoryId);
    if (!category) throw new HttpError(404, 'Category not found.');
    const ids = descendantIds(category.id);
    where.push(`category_id IN (${ids.map(() => '?').join(',')})`);
    params.push(...ids);
  }
  if (search) {
    const like = `%${search.replace(/[%_\\]/g, m => '\\' + m)}%`;
    where.push(`(name LIKE ? ESCAPE '\\' OR category_name LIKE ? ESCAPE '\\' OR id IN (SELECT id FROM products WHERE description LIKE ? ESCAPE '\\'))`);
    params.push(like, like, like);
  }
  if (Number.isInteger(minPrice)) { where.push('price_from >= ?'); params.push(minPrice); }
  if (Number.isInteger(maxPrice)) { where.push('price_from <= ?'); params.push(maxPrice); }
  if (featured) where.push('is_featured = 1');
  if (newArrival) where.push('is_new_arrival = 1');
  if (colorIds?.length) {
    where.push(`id IN (SELECT product_id FROM product_variants WHERE is_active = 1 AND color_id IN (${colorIds.map(() => '?').join(',')}))`);
    params.push(...colorIds);
  }
  if (sizeIds?.length) {
    where.push(`id IN (SELECT product_id FROM product_variants WHERE is_active = 1 AND size_id IN (${sizeIds.map(() => '?').join(',')}))`);
    params.push(...sizeIds);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const base = `SELECT * FROM (${CARD_SELECT}) ${whereSql}`;
  const total = q.get(`SELECT COUNT(*) AS n FROM (${base})`, ...params).n;
  const lim = Math.min(Math.max(1, limit | 0), 100);
  const offset = (Math.max(1, page | 0) - 1) * lim;
  const items = q.all(`${base} ORDER BY ${SORTS[sort] || SORTS.newest} LIMIT ? OFFSET ?`, ...params, lim, offset);
  attachSwatches(items);
  return { items, total, page: Math.max(1, page | 0), limit: lim, category };
}

function attachSwatches(items) {
  if (!items.length) return;
  const ids = items.map(i => i.id);
  const rows = q.all(`
    SELECT DISTINCT v.product_id, c.id, c.name, c.hex FROM product_variants v JOIN colors c ON c.id = v.color_id
    WHERE v.is_active = 1 AND v.product_id IN (${ids.map(() => '?').join(',')}) ORDER BY c.id`, ...ids);
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.product_id)) map.set(r.product_id, []);
    map.get(r.product_id).push({ id: r.id, name: r.name, hex: r.hex });
  }
  for (const it of items) it.colors = map.get(it.id) || [];
}

/** Everything the product page / configurator needs. */
export function productDetail(where, { publicOnly = true } = {}) {
  const p = typeof where === 'number'
    ? q.get('SELECT * FROM products WHERE id = ?', where)
    : q.get('SELECT * FROM products WHERE slug = ?', where);
  if (!p || (publicOnly && p.status !== 'published')) throw new HttpError(404, 'Product not found.');

  const category = q.get('SELECT id, name, slug, parent_id FROM categories WHERE id = ?', p.category_id);
  const images = q.all('SELECT id, url, alt, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order, id', p.id);
  const model = p.model_id
    ? q.get('SELECT id, name, file_url, format, file_size, materials_json, mesh_count FROM product_models WHERE id = ?', p.model_id)
    : null;
  if (model) model.materials = JSON.parse(model.materials_json || '[]');

  const regions = q.all(`
    SELECT r.id, r.material_name, r.label, r.mode, r.sort_order,
           fc.id AS fixed_color_id, fc.name AS fixed_color_name, fc.hex AS fixed_color_hex,
           r.fixed_material_id
    FROM product_regions r LEFT JOIN colors fc ON fc.id = r.fixed_color_id
    WHERE r.product_id = ? ORDER BY r.sort_order, r.id`, p.id);
  const regionColors = q.all(`
    SELECT rc.region_id, c.id, c.name, c.hex FROM product_region_colors rc
    JOIN colors c ON c.id = rc.color_id JOIN product_regions r ON r.id = rc.region_id
    WHERE r.product_id = ? ORDER BY rc.rowid`, p.id);
  for (const r of regions) r.colors = regionColors.filter(c => c.region_id === r.id).map(({ region_id, ...c }) => c);

  const variantWhere = publicOnly ? 'AND v.is_active = 1' : '';
  const variants = q.all(`
    SELECT v.id, v.sku, v.color_id, v.size_id, v.material_id, v.price_cents, v.is_active,
           COALESCE(inv.quantity, 0) AS stock
    FROM product_variants v LEFT JOIN inventory inv ON inv.variant_id = v.id
    WHERE v.product_id = ? ${variantWhere} ORDER BY v.id`, p.id);

  const distinct = key => [...new Set(variants.map(v => v[key]).filter(Boolean))];
  const inList = ids => ids.map(() => '?').join(',') || 'NULL';
  const colorIds = distinct('color_id');
  const sizeIds = distinct('size_id');
  const usedMaterialIds = new Set([...distinct('material_id'), ...regions.map(r => r.fixed_material_id).filter(Boolean)]);
  const materialIds = [...usedMaterialIds];

  // Colours and materials follow the order the admin listed variants in; sizes follow their size-chart order.
  const firstSeen = (list, key) => list.sort((a, b) => {
    const ia = variants.findIndex(v => v[key] === a.id);
    const ib = variants.findIndex(v => v[key] === b.id);
    return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
  });
  const options = {
    colors: firstSeen(q.all(`SELECT id, name, hex FROM colors WHERE id IN (${inList(colorIds)})`, ...colorIds), 'color_id'),
    sizes: q.all(`SELECT id, label, size_group, sort_order FROM sizes WHERE id IN (${inList(sizeIds)}) ORDER BY sort_order, id`, ...sizeIds),
    materials: firstSeen(q.all(`SELECT id, name, description, roughness, metalness, texture_url, texture_scale FROM materials WHERE id IN (${inList(materialIds)})`, ...materialIds), 'material_id')
      .map(m => ({ ...m, selectable: distinct('material_id').includes(m.id) })),
  };

  return {
    ...p,
    is_featured: !!p.is_featured,
    is_new_arrival: !!p.is_new_arrival,
    category,
    breadcrumb: categoryBreadcrumb(p.category_id),
    images,
    model: model && { id: model.id, name: model.name, url: model.file_url, format: model.format, materials: model.materials, file_size: model.file_size },
    regions,
    options,
    variants,
    price_from: variants.length ? Math.min(...variants.map(v => v.price_cents)) : p.base_price_cents,
  };
}

/** Validate and normalise accent-region customisation to a canonical JSON string. */
export function normalizeCustomization(productId, raw) {
  const input = raw && typeof raw === 'object' && raw.regions && typeof raw.regions === 'object' ? raw.regions : {};
  const entries = Object.entries(input);
  if (!entries.length) return '{}';
  if (entries.length > 20) throw new HttpError(422, 'Too many customisations.');
  const out = {};
  for (const [regionIdRaw, colorIdRaw] of entries) {
    const regionId = Number(regionIdRaw);
    const colorId = Number(colorIdRaw);
    const ok = q.get(`
      SELECT 1 FROM product_regions r JOIN product_region_colors rc ON rc.region_id = r.id
      WHERE r.id = ? AND r.product_id = ? AND r.mode = 'accent' AND rc.color_id = ?`, regionId, productId, colorId);
    if (!ok) throw new HttpError(422, 'That customisation is not available for this product.');
    out[regionId] = colorId;
  }
  const sorted = Object.fromEntries(Object.keys(out).sort((a, b) => a - b).map(k => [k, out[k]]));
  return JSON.stringify({ regions: sorted });
}

/** Human-readable description of a canonical customisation string. */
export function describeCustomization(json) {
  let parsed;
  try { parsed = JSON.parse(json || '{}'); } catch { return []; }
  const regions = parsed.regions || {};
  return Object.entries(regions).map(([rid, cid]) => {
    const r = q.get('SELECT label FROM product_regions WHERE id = ?', Number(rid));
    const c = q.get('SELECT name, hex FROM colors WHERE id = ?', Number(cid));
    return r && c ? { region_id: Number(rid), region: r.label, color_id: Number(cid), color: c.name, hex: c.hex } : null;
  }).filter(Boolean);
}
