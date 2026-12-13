# VirtualFit

VirtualFit is a 3D fashion store. Customers spin and recolour real GLB/glTF garment models before buying. Store staff manage everything from an admin dashboard: categories, products, 3D models, colours, fabrics, sizes, variants, stock and orders. No code changes are needed.

- **Storefront:** home showroom, shop with filters, categories, a product page with a 3D configurator, search, wishlist, bag, checkout, order confirmation and order history.
- **Admin** (`/admin`): dashboard, products (with a live 3D preview), categories, 3D models, colours/materials/sizes library, inventory, orders and administrators.
- **Backend:** Node.js and Express with SQLite through Node's built-in `node:sqlite`. Nothing needs compiling and there is no separate database server.
- **Frontend:** plain ES modules and Three.js, served without a build step.

---

## 1. Requirements

- **Node.js 22.13 or newer.** Node 24 LTS is recommended. `node:sqlite` is built in from 22.13 onwards.
- About 100 MB of disk for `node_modules`, plus space for the database and uploads.
- For the browser end-to-end test only: Chrome or Edge installed locally.

## 2. Local setup

```bash
cd ecommernce
npm install
cp .env.example .env          # optional: every setting has a default
npm run seed                  # creates the database, the sample catalogue and the first owner account
npm start                     # http://localhost:3000   ·   admin: http://localhost:3000/admin
```

`npm run seed` creates the first **owner** account:

- **With `ADMIN_EMAIL` and `ADMIN_PASSWORD` set** (in `.env` or the environment): it uses those.
- **Without them:** it generates a strong password and prints it **once** in the terminal. Store it safely.

Seeding is idempotent. If the catalogue already has data, the sample products are skipped.

Use `npm run dev` for development. It restarts the server when files change.

### Other commands

| Command | What it does |
| --- | --- |
| `npm run migrate` | Applies any pending SQL migrations. `npm start` also does this automatically. |
| `npm run create-admin -- --email you@store.com [--password "…"] [--name "Jane"] [--role owner\|manager\|editor]` | Creates an administrator, or resets an existing one's password. Without `--password`, a password is generated and printed once. |
| `npm test` | Runs the API integration tests. Each run uses its own temporary database. |
| `npm run test:e2e` | Runs the full acceptance test in headless Chrome/Edge. Set `BROWSER_PATH` if the browser is installed somewhere unusual. |

## 3. Configuration

Settings are read from real environment variables first, then from `.env`. See `.env.example`.

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `3000` | |
| `NODE_ENV` | `development` | Set to `production` when deployed. This turns on secure cookies and longer static caching. |
| `DATABASE_PATH` | `data/virtualfit.db` | Must be on a **persistent** disk. |
| `UPLOAD_DIR` | `uploads` | Product images, GLB models and fabric textures. Must be on a **persistent** disk. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | – | Used only by `seed` and `create-admin`. Never put real values in a committed file. |
| `COOKIE_SECURE` | `true` in production | Marks cookies `Secure` and sends HSTS. Requires HTTPS. |
| `TRUST_PROXY` | `false` | Set to `true` behind a reverse proxy or a platform load balancer. Rate limiting then sees real client IPs. |
| `CUSTOMER_SESSION_DAYS` / `ADMIN_SESSION_HOURS` | `30` / `12` | Session lifetimes. |
| `CURRENCY` | `USD` | Display currency. |
| `SHIPPING_FLAT_CENTS` / `FREE_SHIPPING_THRESHOLD_CENTS` | `800` / `15000` | $8 shipping, free from $150. |
| `TAX_RATE_BPS` | `0` | Tax in basis points. For example, `750` = 7.5%. |
| `MAX_IMAGE_MB` / `MAX_MODEL_MB` | `5` / `30` | Upload size limits. |

## 4. Deployment

VirtualFit is a **server application**. It needs Node.js and a **persistent disk** for the SQLite database and uploads.

> **GitHub Pages cannot run it.** Pages only serves static files: no Node.js, no database, no uploads. `ecommernce/index.html` is a static note for the GitHub Pages site that explains this. The real store is served from `public/` by the Node server.

Any host that can run `npm start` with a persistent volume works. Examples: Render (with a disk), Railway (with a volume), Fly.io (with a volume), or a VPS.

1. **Root directory:** `ecommernce`. **Build command:** `npm ci --omit=dev`. **Start command:** `npm start`.
2. Mount a persistent volume, for example at `/var/data`, and set:
   ```
   NODE_ENV=production
   DATABASE_PATH=/var/data/virtualfit.db
   UPLOAD_DIR=/var/data/uploads
   TRUST_PROXY=true
   ```
3. Create the first owner once, from the platform's shell:
   ```bash
   npm run seed                                   # sample catalogue + owner (or skip the catalogue: see below)
   # or, for an empty store with just an account:
   npm run create-admin -- --email you@store.com
   ```
4. Point the platform health check at **`/healthz`**. It returns `{"ok":true}` when the database responds.
5. Serve over **HTTPS**. All the platforms above do this for you. Secure cookies need it.

**VPS with Nginx:** run the app with a process manager (systemd or pm2) on `127.0.0.1:3000`, then proxy to it:

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
  client_max_body_size 35m;   # must exceed MAX_MODEL_MB
}
```

**Backups:** copy the database file and the uploads folder. To copy the database while the server runs, use `sqlite3 virtualfit.db ".backup backup.db"`.

**Run one instance.** SQLite and the in-memory rate limiter assume a single server process. That is plenty for a typical boutique store. Scaling horizontally would mean moving to Postgres and shared storage.

## 5. Using the admin

Sign in at `/admin` with the owner account.

1. **Categories:** create, rename, nest (for example, *Hoodies* under *Tops*), describe and reorder categories. New categories appear in the storefront navigation and filters immediately. A category that still contains products or subcategories cannot be deleted.
2. **3D models:** upload `.glb` or `.gltf` files (single-file; Draco and Meshopt compression are supported). Each **material in the file becomes a region**, for example *Body*, *Sleeves* or *Laces*. Name materials sensibly in Blender or similar.
3. **Colours, materials and sizes:** a shared library.
   - Colours have a HEX value.
   - Materials (fabrics) have roughness, metalness and an optional tileable texture.
   - Sizes are grouped into apparel, waist, shoes, one-size, and so on.
4. **Products:** name, slug, category, description, base price, images, and the 3D model.
   - **Region modes:**
     - *Primary:* follows the colour and fabric the customer picks.
     - *Accent:* the customer picks from a colour list you choose. The price and stock don't change.
     - *Fixed:* always uses the colour and fabric you set.
   - **Variants:** choose the colours, sizes and fabrics the product offers, then **Generate variants**. Each combination gets its own SKU, price and stock.
   - **Publishing:** drafts are invisible to customers. *Featured* puts the product in the homepage showroom; *New arrival* adds it to the homepage grid.
   - **Capture image from 3D view:** saves the live preview as a product image.
5. **Inventory:** edit prices and stock across all variants in one table.
6. **Orders:** update order and payment status. Cancelling an order returns its stock.
7. **Administrators** (owner only): add staff, change roles, deactivate accounts and reset passwords.

### Roles

| Role | Can |
| --- | --- |
| **editor** | Create and edit drafts, categories, the library, models and inventory. Cannot publish products, delete anything, or see orders or customers. |
| **manager** | Everything an editor can do, plus publish and unpublish, delete, and manage orders. |
| **owner** | Everything, plus managing administrator accounts. |

## 6. How it works

```
ecommernce/
├─ server/
│  ├─ index.js            start-up: migrate → purge expired sessions → listen
│  ├─ app.js              security headers / CSP, static files, /api, SPA fallbacks, /healthz
│  ├─ db.js               node:sqlite connection, migrations runner, transactions
│  ├─ migrations/         numbered .sql files (tracked in schema_migrations)
│  ├─ auth.js             scrypt passwords, sessions, RBAC, CSRF header, rate limiting
│  ├─ uploads.js          upload validation (magic bytes, glTF parsing), storage
│  ├─ catalog.js          listing / filtering / product detail queries
│  ├─ commerce.js         pricing, cart, checkout (transactional), cancellation
│  ├─ routes/store.js     public + customer API   (/api/…)
│  ├─ routes/admin.js     admin API               (/api/admin/…)
│  ├─ cli/                migrate, seed, create-admin
│  └─ seed/               sample catalogue: procedurally generated GLB garments, fabric textures, images
├─ public/
│  ├─ index.html, js/     storefront SPA (history routing)
│  ├─ admin/, js/admin/   admin SPA (hash routing)
│  ├─ js/viewer.js        Three.js viewer: GLTF (+Draco/Meshopt), live material/colour changes, orbit/zoom, snapshot
│  └─ js/configurator.js  variant resolution and option availability
└─ test/                  API tests (node:test) and the browser acceptance test
```

**Database tables:**
- People and sessions: `users`, `admin_users`, `sessions`.
- Catalogue: `categories`, `products`, `product_images`, `product_models`, `product_regions`, `product_region_colors`.
- Options and stock: `product_variants`, `colors`, `materials`, `sizes`, `inventory`.
- Shopping: `cart_items`, `wishlist_items`, `orders`, `order_items`.
- Housekeeping: `schema_migrations`.

All money is stored as integer cents. To change the schema, add a new file such as `server/migrations/002_….sql`. It is applied once, in order, inside a transaction.

**3D pipeline:**
1. Product cards and the shop grid use images only.
2. Models are fetched lazily when a product page (or the homepage showroom) needs one, then cached.
3. Colour and fabric changes rewrite only the affected materials on the loaded model.
4. Rendering happens only when something changes and pauses when the viewer is off-screen.
5. If WebGL is unavailable or a model fails to load, the product images are shown instead.

**Commerce rules:**
- The server is the source of truth for prices and stock. The browser never sends a price.
- Guests keep their bag and wishlist in `localStorage`, priced live through `/api/cart/quote`. These merge into the account when the guest signs in.
- Checkout runs in a single transaction. Stock is decremented with a guarded update, so two buyers can never oversell the last item.
- Each order keeps a snapshot of product name, variant, price and customisation, so editing or deleting a product never changes past orders.
- Payment methods are *pay on delivery* and *bank transfer*. To take cards, integrate a payment provider such as Stripe Checkout in `server/commerce.js#placeOrder`. Never collect card numbers yourself.

## 7. Security

- Passwords are hashed with scrypt and a per-user salt. Admin and customer accounts are separate tables with separate session cookies.
- Sessions are random tokens, stored server-side only as SHA-256 hashes. Cookies are `HttpOnly`, `SameSite`, and `Secure` in production. The admin cookie is `SameSite=Strict` with a shorter lifetime.
- **CSRF:** every state-changing API request must carry the `X-VF-Request: 1` header. Browsers cannot add it cross-site without a CORS preflight, and the server allows no cross-origin requests.
- Every `/api/admin/*` route, except login, requires an admin session and the right role. Customers get `401`.
- Login, registration and order placement are rate-limited.
- **Upload checks:**
  - Images are checked by file signature (PNG/JPEG/WebP), not by extension.
  - Models must be valid glTF 2.0 with meshes. A `.gltf` file must be self-contained: embedded `data:` URIs only, no references to other files.
  - Size limits apply.
  - Files are stored under random names.
- A strict Content-Security-Policy, `X-Content-Type-Options`, `Referrer-Policy` and frame blocking are set on every response.
- No credentials live in frontend code. Admin accounts exist only in the database and are created from the CLI.

## 8. API overview

Everything is JSON under `/api`. Admin routes are under `/api/admin` and need an admin session.

**Store**
- `GET /config`, `GET /categories`, `GET /categories/:slug`, `GET /filters`
- `GET /products`
  - Filters: `q`, `category`, `min`, `max` (dollars), `colors`, `sizes` (comma-separated ids), `featured=1`, `new=1`, `ids`.
  - Sorting: `sort=newest|price_asc|price_desc|name|featured`.
  - Paging: `page`, `limit`.
- `GET /products/:slug` returns full detail: images, model, regions, options and variants.
- `POST /auth/register|login|logout`, `GET /auth/me`
- `POST /cart/quote` (guest pricing), `GET /cart`, `POST /cart/items`, `PATCH|DELETE /cart/items/:id`, `POST /cart/merge`
- `GET|POST /wishlist`, `DELETE /wishlist/:productId`, `POST /wishlist/merge`
- `POST /orders`, `GET /orders`, `GET /orders/:number`, `POST /orders/:number/cancel`

**Admin**
- `POST /auth/login|logout`, `GET /auth/me`, `GET /stats`
- `categories`, `colors`, `sizes`, `materials`, `models`: list, create, update and delete.
- `products`: list, get, create, update and delete, plus:
  - `PATCH /products/:id/status`
  - `POST /products/:id/images`, plus image reorder and delete
- `GET /inventory`, `PATCH /variants/:id`
- `GET /orders`, `GET|PATCH /orders/:id` (manager)
- `users` (owner)

Errors look like `{ "error": "message", "details": { "field": "problem" } }` with a matching HTTP status.

## 9. Adding your own 3D models

- Export **GLB** (binary glTF 2.0) with textures embedded. Keep files under the size limit. Draco or Meshopt compression is a good way to do that.
- Give every part a customer might recolour **its own material**, with a clear name such as `Body`, `Sleeves`, `Collar` or `Sole`. Parts sharing a material change together.
- On customisable materials, the chosen colour replaces the base colour. Any base-colour texture in the file is multiplied by it, so keep such textures light and neutral. You can also assign a fabric from the library, which brings its own texture.
- Centre the model at the origin, Y-up, at real-world scale or close to it. The viewer frames it automatically.
