// Pure logic linking a product's variants/regions to the current selection and the 3D viewer.

const byId = (list, id) => list.find(x => x.id === id) || null;

/** Variants matching the given partial selection (null/undefined = any). */
export function matching(product, sel) {
  return product.variants.filter(v =>
    (sel.color_id == null || v.color_id === sel.color_id) &&
    (sel.size_id == null || v.size_id === sel.size_id) &&
    (sel.material_id == null || v.material_id === sel.material_id));
}

/** The single variant for a complete selection, or null. */
export function resolveVariant(product, sel) {
  const needs = {
    color_id: product.options.colors.length > 0,
    size_id: product.options.sizes.length > 0,
    material_id: product.options.materials.some(m => m.selectable),
  };
  for (const [k, required] of Object.entries(needs)) if (required && sel[k] == null) return null;
  return product.variants.find(v =>
    v.color_id === (needs.color_id ? sel.color_id : v.color_id) &&
    v.size_id === (needs.size_id ? sel.size_id : v.size_id) &&
    v.material_id === (needs.material_id ? sel.material_id : v.material_id)) || null;
}

/** Is option `value` of dimension `key` purchasable given the rest of the selection? */
export function optionStatus(product, sel, key, value) {
  const vs = matching(product, { ...sel, [key]: value });
  if (!vs.length) return 'unavailable';
  return vs.some(v => v.stock > 0) ? 'available' : 'soldout';
}

export function selectableMaterials(product) {
  return product.options.materials.filter(m => m.selectable);
}

export function initialSelection(product, query) {
  const pick = (key, list) => {
    const fromUrl = query && Number(query.get(key.replace('_id', '')));
    if (fromUrl && list.some(x => x.id === fromUrl)) return fromUrl;
    if (!list.length) return null;
    const inStock = list.find(x => product.variants.some(v => v[key] === x.id && v.stock > 0));
    return (inStock || list[0]).id;
  };
  const sel = {
    color_id: pick('color_id', product.options.colors),
    material_id: pick('material_id', selectableMaterials(product)),
    size_id: null,
    accents: {},
  };
  const sizes = product.options.sizes;
  const fromUrl = query && Number(query.get('size'));
  if (fromUrl && sizes.some(s => s.id === fromUrl)) sel.size_id = fromUrl;
  else if (sizes.length === 1) sel.size_id = sizes[0].id;
  for (const r of product.regions) if (r.mode === 'accent' && r.colors.length) sel.accents[r.id] = r.colors[0].id;
  return sel;
}

/** Price to show: exact variant, else the cheapest match for the partial selection. */
export function displayPrice(product, sel) {
  const v = resolveVariant(product, sel);
  if (v) return { cents: v.price_cents, exact: true };
  const vs = matching(product, { color_id: sel.color_id, material_id: sel.material_id });
  const list = vs.length ? vs : product.variants;
  if (!list.length) return { cents: product.base_price_cents, exact: true };
  const min = Math.min(...list.map(x => x.price_cents));
  const max = Math.max(...list.map(x => x.price_cents));
  return { cents: min, exact: min === max };
}

const surfaceOf = m => (m ? { roughness: m.roughness, metalness: m.metalness, texture_url: m.texture_url, texture_scale: m.texture_scale } : null);

/**
 * Build the viewer configuration for the current selection.
 *  primary regions → selected colour + selected material
 *  accent regions  → customer's accent colour + region material (or the selected material)
 *  fixed regions   → fixed colour / material where set
 * Products without configured regions recolour every material in the model.
 */
export function viewerConfig(product, sel, modelMaterials = []) {
  const color = byId(product.options.colors, sel.color_id);
  const material = byId(product.options.materials, sel.material_id);
  const config = {};
  if (!product.regions.length) {
    for (const name of modelMaterials) config[name] = { color: color?.hex, material: material ? surfaceOf(material) : undefined };
    return config;
  }
  for (const r of product.regions) {
    const regionMaterial = r.fixed_material_id ? byId(product.options.materials, r.fixed_material_id) : null;
    if (r.mode === 'primary') {
      config[r.material_name] = { color: color?.hex, material: material ? surfaceOf(material) : undefined };
    } else if (r.mode === 'accent') {
      const c = byId(r.colors, sel.accents[r.id]) || r.colors[0];
      config[r.material_name] = { color: c?.hex, material: surfaceOf(regionMaterial || material) ?? undefined };
    } else {
      config[r.material_name] = { color: r.fixed_color_hex || undefined, material: regionMaterial ? surfaceOf(regionMaterial) : undefined };
    }
  }
  return config;
}

/** Customisation payload for the bag (accent regions only). */
export function customizationPayload(product, sel) {
  const regions = {};
  for (const r of product.regions) if (r.mode === 'accent' && sel.accents[r.id]) regions[r.id] = sel.accents[r.id];
  return Object.keys(regions).length ? { regions } : null;
}
