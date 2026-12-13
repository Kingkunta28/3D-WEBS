-- VirtualFit initial schema
-- Money is stored as integer cents. Timestamps are ISO-8601 UTC text.

CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE admin_users (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner','manager','editor')),
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  last_login_at TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Opaque session tokens; only the SHA-256 hash of the token is stored.
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('customer','admin')),
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  admin_id    INTEGER REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((kind = 'customer' AND user_id IS NOT NULL AND admin_id IS NULL)
      OR (kind = 'admin' AND admin_id IS NOT NULL AND user_id IS NULL))
);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);

CREATE TABLE categories (
  id          INTEGER PRIMARY KEY,
  parent_id   INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_categories_parent ON categories(parent_id);

-- 3D model library. A model can be shared by several products.
CREATE TABLE product_models (
  id             INTEGER PRIMARY KEY,
  name           TEXT NOT NULL,
  file_url       TEXT NOT NULL,
  format         TEXT NOT NULL CHECK (format IN ('glb','gltf')),
  file_size      INTEGER NOT NULL,
  materials_json TEXT NOT NULL DEFAULT '[]',  -- material names found in the file
  mesh_count     INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE products (
  id               INTEGER PRIMARY KEY,
  category_id      INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  model_id         INTEGER REFERENCES product_models(id) ON DELETE SET NULL,
  name             TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  description      TEXT NOT NULL DEFAULT '',
  base_price_cents INTEGER NOT NULL CHECK (base_price_cents >= 0),
  status           TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  is_featured      INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0,1)),
  is_new_arrival   INTEGER NOT NULL DEFAULT 0 CHECK (is_new_arrival IN (0,1)),
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_status ON products(status);

CREATE TABLE product_images (
  id         INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  alt        TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_product_images_product ON product_images(product_id);

-- Global option libraries.
CREATE TABLE colors (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  hex  TEXT NOT NULL CHECK (hex GLOB '#[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]')
);

CREATE TABLE materials (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description   TEXT NOT NULL DEFAULT '',
  roughness     REAL NOT NULL DEFAULT 0.8 CHECK (roughness BETWEEN 0 AND 1),
  metalness     REAL NOT NULL DEFAULT 0   CHECK (metalness BETWEEN 0 AND 1),
  texture_url   TEXT,                       -- tileable fabric/surface texture
  texture_scale REAL NOT NULL DEFAULT 4 CHECK (texture_scale > 0)
);

CREATE TABLE sizes (
  id         INTEGER PRIMARY KEY,
  label      TEXT NOT NULL,
  size_group TEXT NOT NULL DEFAULT 'apparel',
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (label, size_group)
);

-- Which mesh materials of the product's model are customizable, and how.
--   primary : follows the selected variant colour and material
--   accent  : customer may pick from the region's own colour list (no stock impact)
--   fixed   : always rendered with fixed_color_id / fixed_material_id
CREATE TABLE product_regions (
  id                INTEGER PRIMARY KEY,
  product_id        INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  material_name     TEXT NOT NULL,
  label             TEXT NOT NULL,
  mode              TEXT NOT NULL DEFAULT 'primary' CHECK (mode IN ('primary','accent','fixed')),
  fixed_color_id    INTEGER REFERENCES colors(id) ON DELETE SET NULL,
  fixed_material_id INTEGER REFERENCES materials(id) ON DELETE SET NULL,
  sort_order        INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, material_name)
);

CREATE TABLE product_region_colors (
  region_id INTEGER NOT NULL REFERENCES product_regions(id) ON DELETE CASCADE,
  color_id  INTEGER NOT NULL REFERENCES colors(id) ON DELETE CASCADE,
  PRIMARY KEY (region_id, color_id)
);

CREATE TABLE product_variants (
  id          INTEGER PRIMARY KEY,
  product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_id    INTEGER REFERENCES colors(id) ON DELETE RESTRICT,
  size_id     INTEGER REFERENCES sizes(id) ON DELETE RESTRICT,
  material_id INTEGER REFERENCES materials(id) ON DELETE RESTRICT,
  sku         TEXT NOT NULL UNIQUE,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1))
);
-- One variant per option combination (NULL options are normalised to 0 for uniqueness).
CREATE UNIQUE INDEX idx_variants_combo ON product_variants(product_id, IFNULL(color_id,0), IFNULL(size_id,0), IFNULL(material_id,0));

CREATE TABLE inventory (
  variant_id INTEGER PRIMARY KEY REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity   INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE cart_items (
  id                 INTEGER PRIMARY KEY,
  user_id            INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  variant_id         INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity           INTEGER NOT NULL CHECK (quantity > 0),
  customization_json TEXT NOT NULL DEFAULT '{}',
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (user_id, variant_id, customization_json)
);

CREATE TABLE wishlist_items (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE orders (
  id               INTEGER PRIMARY KEY,
  order_number     TEXT NOT NULL UNIQUE,
  user_id          INTEGER REFERENCES users(id) ON DELETE SET NULL,
  email            TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','shipped','delivered','cancelled')),
  payment_method   TEXT NOT NULL CHECK (payment_method IN ('pay_on_delivery','bank_transfer')),
  payment_status   TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','refunded')),
  subtotal_cents   INTEGER NOT NULL,
  shipping_cents   INTEGER NOT NULL,
  tax_cents        INTEGER NOT NULL,
  total_cents      INTEGER NOT NULL,
  ship_name        TEXT NOT NULL,
  ship_phone       TEXT NOT NULL DEFAULT '',
  ship_address1    TEXT NOT NULL,
  ship_address2    TEXT NOT NULL DEFAULT '',
  ship_city        TEXT NOT NULL,
  ship_region      TEXT NOT NULL DEFAULT '',
  ship_postal      TEXT NOT NULL DEFAULT '',
  ship_country     TEXT NOT NULL,
  notes            TEXT NOT NULL DEFAULT '',
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_orders_user ON orders(user_id);

-- Order lines keep a snapshot so history survives catalog edits and deletions.
CREATE TABLE order_items (
  id                 INTEGER PRIMARY KEY,
  order_id           INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id         INTEGER REFERENCES products(id) ON DELETE SET NULL,
  variant_id         INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name       TEXT NOT NULL,
  product_slug       TEXT NOT NULL DEFAULT '',
  image_url          TEXT,
  sku                TEXT NOT NULL,
  color_name         TEXT,
  color_hex          TEXT,
  size_label         TEXT,
  material_name      TEXT,
  customization_json TEXT NOT NULL DEFAULT '{}',
  unit_price_cents   INTEGER NOT NULL,
  quantity           INTEGER NOT NULL CHECK (quantity > 0),
  line_total_cents   INTEGER NOT NULL
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
