// Starter catalog. Everything is written through the same tables and upload storage
// the admin dashboard uses, so it can be edited or deleted there like any other data.
import { q, tx } from '../db.js';
import { slugify } from '../http.js';
import { saveBuffer, inspectGltf } from '../uploads.js';
import { garmentGlb, GARMENTS } from './garments.js';
import { texturePng } from './textures.js';
import { productSvg } from './images.js';

const CATEGORIES = [
  ['Tops', 'Everyday essentials, from tees to knitwear.', ['T-Shirts', 'Shirts', 'Hoodies', 'Sweatshirts']],
  ['Bottoms', 'Denim, tailoring and shorts.', ['Jeans', 'Trousers', 'Shorts']],
  ['Outerwear', 'Layers built for the season.', ['Jackets', 'Coats']],
  ['Shoes', 'Footwear made to walk in.', ['Sneakers']],
  ['Accessories', 'Finishing pieces.', []],
];

const COLORS = {
  White: '#F4F2EE', Ash: '#C9C7C2', Charcoal: '#3B3C3F', Navy: '#27324D', Black: '#1F1F21',
  Oat: '#DDD3C2', Sage: '#B9C2AE', Sand: '#D9CCB4', Sky: '#BCD0E2', Olive: '#717556',
  Heather: '#A9A9A8', Bone: '#E6E1D6', Forest: '#33463A', Red: '#A8322D', Green: '#3E6B4C',
  Indigo: '#2C3A5C', 'Washed Blue': '#7D93B2', Khaki: '#B8A57E', Camel: '#B08856', Stone: '#B9B4AA',
  Cream: '#EFE6D3', Rust: '#9A4A2A', Gum: '#B98A55', Natural: '#E8DFCC', Silver: '#B8BBBE',
};

const SIZES = [
  ...['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((label, i) => [label, 'apparel', i]),
  ...['28', '30', '32', '34', '36'].map((label, i) => [label, 'waist', i]),
  ...['39', '40', '41', '42', '43', '44', '45'].map((label, i) => [`EU ${label}`, 'shoes', i]),
  ['One Size', 'one-size', 0],
];

// name, pattern, roughness, metalness, texture scale, description
const MATERIALS = [
  ['Cotton Jersey', 'jersey', 0.92, 0, 6, 'Soft single-knit combed cotton.'],
  ['Heavy Fleece', 'fleece', 0.95, 0, 4, 'Brushed-back 400 gsm loopback fleece.'],
  ['Merino Wool', 'rib', 0.9, 0, 5, 'Fine-gauge extra-fine merino.'],
  ['Linen', 'linen', 0.88, 0, 3, 'Washed European flax linen.'],
  ['Cotton Poplin', 'poplin', 0.8, 0, 6, 'Crisp tightly woven cotton.'],
  ['Raw Denim', 'denim', 0.85, 0, 3, '13.5 oz selvedge denim.'],
  ['Cotton Twill', 'twill', 0.85, 0, 5, 'Durable brushed twill.'],
  ['Wool Melton', 'melton', 0.95, 0, 4, 'Dense felted wool for outerwear.'],
  ['Nylon Shell', 'ripstop', 0.45, 0, 4, 'Water-repellent ripstop nylon.'],
  ['Suede', 'suede', 0.98, 0, 5, 'Napped calf suede.'],
  ['Full-Grain Leather', 'leather', 0.55, 0, 3, 'Smooth vegetable-tanned leather.'],
  ['Canvas', 'canvas', 0.9, 0, 4, 'Heavyweight cotton duck canvas.'],
  ['Rubber', 'rubber', 0.75, 0, 2, 'Vulcanised natural rubber.'],
  ['Brushed Metal', 'brushed', 0.35, 1, 2, 'Brushed metal hardware.'],
];

/*
 * Products. regions: [materialName, label, mode, extra]
 *   mode 'accent' takes a list of colour names; 'fixed' takes { color, material }.
 * variants come from colours × sizes × materials; material entries are [name, priceDelta].
 */
const PRODUCTS = [
  {
    name: 'Basic T-shirt', category: 'T-Shirts', model: 'tshirt', price: 45, featured: true,
    description: 'The everyday crew tee in a soft, mid-weight cotton jersey. Relaxed through the body with a clean rib collar.',
    colors: ['White', 'Ash', 'Charcoal', 'Navy'], sizes: ['XS', 'S', 'M', 'L', 'XL'], materials: [['Cotton Jersey', 0]],
    regions: [['Body', 'Body', 'primary'], ['Sleeves', 'Sleeves', 'primary'], ['Collar', 'Collar', 'primary']],
  },
  {
    name: 'Ringer Tee', category: 'T-Shirts', model: 'tshirt', price: 55, featured: true, isNew: true,
    description: 'A retro ringer with contrast collar and sleeve bands. Pick your trim colour in the configurator.',
    colors: ['White', 'Cream', 'Ash'], sizes: ['S', 'M', 'L', 'XL'], materials: [['Cotton Jersey', 0]],
    regions: [['Body', 'Body', 'primary'], ['Sleeves', 'Sleeves', 'primary'], ['Collar', 'Trim', 'accent', ['Black', 'Navy', 'Red', 'Green']]],
  },
  {
    name: 'Linen Shirt', category: 'Shirts', model: 'shirt', price: 95, featured: true,
    description: 'An easy button-up in washed linen, cut with a soft collar and a relaxed fit. Also available in cotton poplin.',
    colors: ['White', 'Sand', 'Sky', 'Olive'], sizes: ['S', 'M', 'L', 'XL'], materials: [['Linen', 0], ['Cotton Poplin', -10]],
    regions: [['Body', 'Body', 'primary'], ['Collar', 'Collar & cuffs', 'primary'], ['Buttons', 'Buttons', 'fixed', { color: 'Bone' }]],
  },
  {
    name: 'Grey Hoodie', category: 'Hoodies', model: 'hoodie', price: 110, featured: true,
    description: 'Heavyweight loopback fleece hoodie with a double-layer hood, kangaroo pocket and ribbed cuffs.',
    colors: ['Heather', 'Bone', 'Forest', 'Black'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], materials: [['Heavy Fleece', 0]],
    regions: [['Body', 'Body', 'primary'], ['Hood', 'Hood', 'primary'], ['Rib', 'Rib trims', 'primary'],
      ['Drawcord', 'Drawcord', 'accent', ['White', 'Black', 'Rust', 'Silver']]],
  },
  {
    name: 'Basic Sweater', category: 'Sweatshirts', model: 'sweatshirt', price: 105, featured: true,
    description: 'A clean crewneck with ribbed trims. Choose brushed fleece or a lighter, finer merino knit.',
    colors: ['White', 'Oat', 'Sage', 'Black'], sizes: ['XS', 'S', 'M', 'L', 'XL'], materials: [['Heavy Fleece', 0], ['Merino Wool', 20]],
    regions: [['Body', 'Body', 'primary'], ['Rib', 'Ribbing', 'primary']],
  },
  {
    name: 'Selvedge Jeans', category: 'Jeans', model: 'jeans', price: 130, isNew: true,
    description: 'Straight-leg five-pocket jeans in 13.5 oz selvedge denim with copper-tone rivets.',
    colors: ['Indigo', 'Washed Blue', 'Black'], sizes: ['28', '30', '32', '34', '36'], materials: [['Raw Denim', 0]],
    regions: [['Fabric', 'Denim', 'primary'], ['Waistband', 'Waistband', 'primary'], ['Hardware', 'Rivets', 'fixed', { color: 'Gum', material: 'Brushed Metal' }]],
  },
  {
    name: 'Pleated Trousers', category: 'Trousers', model: 'trousers', price: 120,
    description: 'Tailored single-pleat trousers with a tapered leg. In wool melton or brushed cotton twill.',
    colors: ['Charcoal', 'Sand', 'Black'], sizes: ['28', '30', '32', '34', '36'], materials: [['Cotton Twill', 0], ['Wool Melton', 40]],
    regions: [['Fabric', 'Fabric', 'primary'], ['Waistband', 'Waistband', 'primary'], ['Hardware', 'Button', 'fixed', { color: 'Black' }]],
  },
  {
    name: 'Utility Shorts', category: 'Shorts', model: 'shorts', price: 65, isNew: true,
    description: 'Canvas shorts with a relaxed fit and patch pocket. Built for warm days.',
    colors: ['Khaki', 'Olive', 'Black'], sizes: ['28', '30', '32', '34', '36'], materials: [['Canvas', 0]],
    regions: [['Fabric', 'Fabric', 'primary'], ['Waistband', 'Waistband', 'primary'], ['Hardware', 'Button', 'fixed', { color: 'Silver', material: 'Brushed Metal' }]],
  },
  {
    name: 'Bomber Jacket', category: 'Jackets', model: 'jacket', price: 220, featured: true, isNew: true,
    description: 'A modern MA-1 inspired bomber with ribbed collar, cuffs and hem. Nylon shell or upgrade to suede.',
    colors: ['Black', 'Olive', 'Navy'], sizes: ['S', 'M', 'L', 'XL'], materials: [['Nylon Shell', 0], ['Suede', 100]],
    regions: [['Shell', 'Shell', 'primary'], ['Rib', 'Rib trims', 'accent', ['Black', 'Charcoal', 'Rust', 'Bone']],
      ['Zipper', 'Zipper', 'fixed', { color: 'Silver', material: 'Brushed Metal' }]],
  },
  {
    name: 'Wool Overcoat', category: 'Coats', model: 'coat', price: 340,
    description: 'A long double-breasted overcoat in dense wool melton with a self-tie belt.',
    colors: ['Camel', 'Charcoal', 'Black'], sizes: ['S', 'M', 'L', 'XL'], materials: [['Wool Melton', 0]],
    regions: [['Shell', 'Body', 'primary'], ['Lapels', 'Lapels', 'primary'], ['Belt', 'Belt', 'primary'],
      ['Buttons', 'Buttons', 'accent', ['Black', 'Bone', 'Gum']]],
  },
  {
    name: 'Court Sneaker', category: 'Sneakers', model: 'sneaker', price: 140, featured: true,
    description: 'A low-profile court sneaker on a vulcanised sole. Choose leather, suede or canvas, then customise the sole, laces and heel tab.',
    colors: ['White', 'Black', 'Bone', 'Navy'], sizes: ['EU 39', 'EU 40', 'EU 41', 'EU 42', 'EU 43', 'EU 44', 'EU 45'],
    materials: [['Full-Grain Leather', 0], ['Suede', 10], ['Canvas', -30]],
    regions: [['Upper', 'Upper', 'primary'], ['Sole', 'Sole', 'accent', ['Gum', 'White', 'Black'], 'Rubber'],
      ['Laces', 'Laces', 'accent', ['White', 'Black', 'Bone', 'Red'], 'Cotton Twill'], ['Accent', 'Heel tab', 'accent', ['Black', 'White', 'Red', 'Green', 'Navy']],
      ['Lining', 'Lining', 'fixed', { color: 'Charcoal', material: 'Cotton Jersey' }]],
  },
  {
    name: 'Six-Panel Cap', category: 'Accessories', model: 'cap', price: 40,
    description: 'A structured six-panel cap in cotton twill with a curved brim.',
    colors: ['Black', 'Navy', 'Stone', 'Olive'], sizes: ['One Size'], materials: [['Cotton Twill', 0]],
    regions: [['Crown', 'Crown', 'primary'], ['Brim', 'Brim', 'accent', ['Black', 'Navy', 'Stone', 'Olive', 'Red']], ['Button', 'Top button', 'primary']],
  },
  {
    name: 'Ribbed Beanie', category: 'Accessories', model: 'beanie', price: 35, isNew: true,
    description: 'A soft merino rib beanie with a fold-over cuff and removable pompom.',
    colors: ['Charcoal', 'Cream', 'Forest', 'Rust'], sizes: ['One Size'], materials: [['Merino Wool', 0]],
    regions: [['Knit', 'Knit', 'primary'], ['Cuff', 'Cuff', 'primary'], ['Pompom', 'Pompom', 'accent', ['Cream', 'Charcoal', 'Rust', 'Forest']]],
  },
  {
    name: 'Canvas Tote', category: 'Accessories', model: 'tote', price: 55,
    description: 'An oversized tote in heavyweight duck canvas with leather-look handles.',
    colors: ['Natural', 'Black', 'Olive'], sizes: ['One Size'], materials: [['Canvas', 0]],
    regions: [['Body', 'Bag', 'primary'], ['Handles', 'Handles', 'accent', ['Black', 'Camel', 'Natural']]],
  },
];

// Deterministic pseudo-random stock levels, with a few low/out-of-stock variants.
function stockFor(i) {
  const r = (Math.sin(i * 12.9898) * 43758.5453) % 1;
  const x = Math.abs(r);
  if (x < 0.06) return 0;
  if (x < 0.14) return 2;
  return 5 + Math.floor(x * 40);
}

export function isCatalogEmpty() {
  return !q.get('SELECT 1 FROM categories LIMIT 1') && !q.get('SELECT 1 FROM products LIMIT 1');
}

export async function seedCatalog({ log = () => {} } = {}) {
  // Generate binary assets first (async), then write all rows in a single transaction.
  log('generating fabric textures…');
  const textures = Object.fromEntries(MATERIALS.map(([name, pattern]) => [name, saveBuffer('textures', texturePng(pattern), '.png')]));

  log('generating 3D garment models…');
  const models = {};
  for (const key of new Set(PRODUCTS.map(p => p.model))) {
    const glb = await garmentGlb(key);
    const meta = inspectGltf(glb, `${key}.glb`); // same validation as admin uploads
    models[key] = { url: saveBuffer('models', glb, '.glb'), size: glb.length, meta };
  }

  log('generating product images…');
  const images = PRODUCTS.map(p => p.colors.slice(0, 2).map((c, k) => saveBuffer('images', productSvg(p.model, COLORS[c], { angle: k }), '.svg')));

  tx(() => {
    const catId = {};
    CATEGORIES.forEach(([name, description, children], i) => {
      const r = q.run('INSERT INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, ?)', name, slugify(name), description, i);
      catId[name] = Number(r.lastInsertRowid);
      children.forEach((child, j) => {
        const rc = q.run('INSERT INTO categories (name, slug, parent_id, sort_order) VALUES (?, ?, ?, ?)', child, slugify(child), catId[name], j);
        catId[child] = Number(rc.lastInsertRowid);
      });
    });

    const colorId = {};
    for (const [name, hex] of Object.entries(COLORS)) colorId[name] = Number(q.run('INSERT INTO colors (name, hex) VALUES (?, ?)', name, hex).lastInsertRowid);
    const sizeId = {};
    for (const [label, group, order] of SIZES) sizeId[label] = Number(q.run('INSERT INTO sizes (label, size_group, sort_order) VALUES (?, ?, ?)', label, group, order).lastInsertRowid);
    const materialId = {};
    for (const [name, , rough, metal, scale, desc] of MATERIALS) {
      materialId[name] = Number(q.run('INSERT INTO materials (name, description, roughness, metalness, texture_url, texture_scale) VALUES (?, ?, ?, ?, ?, ?)',
        name, desc, rough, metal, textures[name], scale).lastInsertRowid);
    }

    const modelId = {};
    for (const [key, m] of Object.entries(models)) {
      modelId[key] = Number(q.run('INSERT INTO product_models (name, file_url, format, file_size, materials_json, mesh_count) VALUES (?, ?, ?, ?, ?, ?)',
        GARMENTS[key].name, m.url, 'glb', m.size, JSON.stringify(m.meta.materials), m.meta.meshCount).lastInsertRowid);
    }

    let variantCounter = 0;
    PRODUCTS.forEach((p, idx) => {
      const slug = slugify(p.name);
      const r = q.run(`INSERT INTO products (category_id, model_id, name, slug, description, base_price_cents, status, is_featured, is_new_arrival, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)`,
        catId[p.category], modelId[p.model], p.name, slug, p.description, p.price * 100, p.featured ? 1 : 0, p.isNew ? 1 : 0,
        new Date(Date.now() - (PRODUCTS.length - idx) * 3600 * 1000).toISOString());
      const productId = Number(r.lastInsertRowid);

      images[idx].forEach((url, k) => q.run('INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)', productId, url, `${p.name} — ${p.colors[k]}`, k));

      p.regions.forEach(([materialName, label, mode, extra, accentMaterial], i) => {
        const fixed = mode === 'fixed' ? extra : { material: accentMaterial };
        const rr = q.run(`INSERT INTO product_regions (product_id, material_name, label, mode, fixed_color_id, fixed_material_id, sort_order)
                          VALUES (?, ?, ?, ?, ?, ?, ?)`,
          productId, materialName, label, mode, fixed.color ? colorId[fixed.color] : null, fixed.material ? materialId[fixed.material] : null, i);
        if (mode === 'accent') for (const c of extra) q.run('INSERT INTO product_region_colors (region_id, color_id) VALUES (?, ?)', Number(rr.lastInsertRowid), colorId[c]);
      });

      const base = slug.replace(/-/g, '').toUpperCase().slice(0, 10);
      for (const color of p.colors) for (const size of p.sizes) for (const [mat, delta] of p.materials) {
        const sku = [base, slugify(color).replace(/-/g, '').toUpperCase().slice(0, 6), slugify(size).replace(/-/g, '').toUpperCase(),
          p.materials.length > 1 ? slugify(mat).replace(/-/g, '').toUpperCase().slice(0, 6) : null].filter(Boolean).join('-');
        const vr = q.run('INSERT INTO product_variants (product_id, color_id, size_id, material_id, sku, price_cents) VALUES (?, ?, ?, ?, ?, ?)',
          productId, colorId[color], sizeId[size], materialId[mat], sku, (p.price + delta) * 100);
        q.run('INSERT INTO inventory (variant_id, quantity) VALUES (?, ?)', Number(vr.lastInsertRowid), stockFor(++variantCounter));
      }
    });
  });
  log(`seeded ${CATEGORIES.length} top-level categories, ${PRODUCTS.length} products, ${Object.keys(models).length} 3D models`);
}
