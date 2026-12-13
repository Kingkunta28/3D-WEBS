import path from 'node:path';
import fs from 'node:fs';

const ROOT = path.resolve(import.meta.dirname, '..');

// Minimal .env loader (KEY=VALUE lines). Real environment variables win.
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    const value = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

const env = process.env;
const int = (v, d) => (v === undefined || v === '' ? d : Number.parseInt(v, 10));
const resolve = p => (p === ':memory:' ? p : path.resolve(ROOT, p));

export const config = {
  root: ROOT,
  env: env.NODE_ENV || 'development',
  isProd: env.NODE_ENV === 'production',
  port: int(env.PORT, 3000),
  dbPath: resolve(env.DATABASE_PATH || 'data/virtualfit.db'),
  uploadDir: resolve(env.UPLOAD_DIR || 'uploads'),
  publicDir: path.join(ROOT, 'public'),
  // Set COOKIE_SECURE=true when served over HTTPS (required in production).
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : env.NODE_ENV === 'production',
  trustProxy: env.TRUST_PROXY === 'true',
  sessionDays: { customer: int(env.CUSTOMER_SESSION_DAYS, 30), admin: int(env.ADMIN_SESSION_HOURS, 12) / 24 },
  currency: env.CURRENCY || 'USD',
  shipping: {
    flatCents: int(env.SHIPPING_FLAT_CENTS, 800),
    freeOverCents: int(env.FREE_SHIPPING_THRESHOLD_CENTS, 15000),
  },
  taxRateBps: int(env.TAX_RATE_BPS, 0), // basis points, e.g. 825 = 8.25 %
  uploadLimits: {
    imageBytes: int(env.MAX_IMAGE_MB, 5) * 1024 * 1024,
    modelBytes: int(env.MAX_MODEL_MB, 30) * 1024 * 1024,
  },
};
