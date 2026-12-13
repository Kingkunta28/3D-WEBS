import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { q } from './db.js';
import { config } from './config.js';
import { HttpError } from './http.js';

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export const COOKIES = { customer: 'vf_session', admin: 'vf_admin' };

/** scrypt$N$r$p$salt$hash */
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, salt, hash] = parts;
  const expected = Buffer.from(hash, 'base64');
  const key = await scrypt(password, Buffer.from(salt, 'base64'), expected.length, { N: +N, r: +r, p: +p });
  return crypto.timingSafeEqual(key, expected);
}

// A fixed hash so login takes the same time whether or not the account exists.
let dummyHash;
export async function burnPasswordCheck(password) {
  dummyHash ??= await hashPassword('dummy-password-for-timing');
  await verifyPassword(password, dummyHash);
}

const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');

function cookieOptions(kind, maxAgeMs) {
  return {
    httpOnly: true,
    sameSite: kind === 'admin' ? 'strict' : 'lax',
    secure: config.cookieSecure,
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function createSession(res, kind, id) {
  const token = crypto.randomBytes(32).toString('base64url');
  const days = config.sessionDays[kind];
  const maxAgeMs = days * 24 * 3600 * 1000;
  const expires = new Date(Date.now() + maxAgeMs).toISOString();
  q.run(
    `INSERT INTO sessions (token_hash, kind, user_id, admin_id, expires_at) VALUES (?, ?, ?, ?, ?)`,
    sha256(token), kind, kind === 'customer' ? id : null, kind === 'admin' ? id : null, expires,
  );
  res.cookie(COOKIES[kind], token, cookieOptions(kind, maxAgeMs));
}

export function destroySession(req, res, kind) {
  const token = req.cookies[COOKIES[kind]];
  if (token) q.run('DELETE FROM sessions WHERE token_hash = ?', sha256(token));
  res.clearCookie(COOKIES[kind], { ...cookieOptions(kind, 0), maxAge: undefined });
}

function lookup(req, kind) {
  const token = req.cookies[COOKIES[kind]];
  if (!token || token.length > 100) return null;
  return q.get(
    'SELECT * FROM sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?',
    sha256(token), kind, new Date().toISOString(),
  );
}

/** Attach req.user / req.admin from session cookies (never throws). */
export function loadIdentity(req, _res, next) {
  const c = lookup(req, 'customer');
  if (c) req.user = q.get('SELECT id, email, name, created_at FROM users WHERE id = ?', c.user_id) || null;
  const a = lookup(req, 'admin');
  if (a) {
    const admin = q.get('SELECT id, email, name, role, is_active FROM admin_users WHERE id = ?', a.admin_id);
    req.admin = admin && admin.is_active ? admin : null;
  }
  next();
}

export function requireUser(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Please sign in to continue.'));
  next();
}

/**
 * Role-based guard for admin endpoints.
 *  owner   – everything, including admin accounts
 *  manager – catalog, deletions, orders
 *  editor  – create and edit catalog content only
 */
export const ROLE_RANK = { editor: 1, manager: 2, owner: 3 };
export function requireAdmin(minRole = 'editor') {
  return (req, _res, next) => {
    if (!req.admin) return next(new HttpError(401, 'Administrator sign-in required.'));
    if (ROLE_RANK[req.admin.role] < ROLE_RANK[minRole]) {
      return next(new HttpError(403, `This action requires the ${minRole} role.`));
    }
    next();
  };
}

/**
 * CSRF defence: every state-changing /api request must carry the X-VF-Request header.
 * Browsers cannot attach custom headers to cross-site requests without a CORS preflight,
 * and this server never grants CORS. Combined with SameSite cookies.
 */
export function requireCsrfHeader(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-VF-Request') !== '1') return next(new HttpError(403, 'Missing request header.'));
  next();
}

/** Fixed-window in-memory rate limiter, keyed by IP + route. */
export function rateLimit({ windowMs, max, message = 'Too many attempts. Try again shortly.' }) {
  const hits = new Map();
  return (req, _res, next) => {
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset < now) { entry = { count: 0, reset: now + windowMs }; hits.set(key, entry); }
    entry.count++;
    if (hits.size > 10000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    if (entry.count > max) return next(new HttpError(429, message));
    next();
  };
}

export function purgeExpiredSessions() {
  q.run('DELETE FROM sessions WHERE expires_at <= ?', new Date().toISOString());
}
