// Usage: npm run create-admin -- --email you@store.com [--password "..."] [--name "Jane"] [--role owner|manager|editor]
// Falls back to ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME. Without a password, a strong one is generated and printed once.
import { migrate, closeDb } from '../db.js';
import { parseArgs } from './args.js';
import { ensureAdmin } from './admin-account.js';

const args = parseArgs();
migrate();
try {
  const r = await ensureAdmin({
    email: args.email || process.env.ADMIN_EMAIL,
    password: typeof args.password === 'string' ? args.password : process.env.ADMIN_PASSWORD,
    name: args.name || process.env.ADMIN_NAME || 'Store Owner',
    role: args.role || 'owner',
  });
  console.log(`${r.updated ? 'Updated' : 'Created'} administrator ${r.email}.`);
  if (r.password) console.log(`Generated password (shown once): ${r.password}`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  closeDb();
}
