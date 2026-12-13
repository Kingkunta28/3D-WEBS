// Seeds the starter catalog (only when the catalog is empty) and, if no administrator
// exists yet, creates one from ADMIN_EMAIL / ADMIN_PASSWORD (or a generated password).
import { migrate, closeDb, q } from '../db.js';
import { isCatalogEmpty, seedCatalog } from '../seed/seed.js';
import { ensureAdmin } from './admin-account.js';

migrate({ log: m => console.log(`[db] ${m}`) });
try {
  if (isCatalogEmpty()) await seedCatalog({ log: m => console.log(`[seed] ${m}`) });
  else console.log('[seed] Catalog already contains data — skipping catalog seed.');

  if (!q.get('SELECT 1 FROM admin_users LIMIT 1')) {
    const email = process.env.ADMIN_EMAIL || 'admin@virtualfit.local';
    const r = await ensureAdmin({ email, password: process.env.ADMIN_PASSWORD, name: process.env.ADMIN_NAME || 'Store Owner' });
    console.log(`[seed] Created owner account ${r.email}`);
    if (r.password) console.log(`[seed] Generated password (shown once — store it safely): ${r.password}`);
  }
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  closeDb();
}
