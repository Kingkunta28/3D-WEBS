import crypto from 'node:crypto';
import { q } from '../db.js';
import { hashPassword } from '../auth.js';

/**
 * Create an administrator, or reset the password/role of an existing one.
 * Credentials come from arguments or environment variables — never from source code.
 */
export async function ensureAdmin({ email, password, name = 'Store Owner', role = 'owner' }) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('A valid --email (or ADMIN_EMAIL) is required.');
  if (!['owner', 'manager', 'editor'].includes(role)) throw new Error('--role must be owner, manager or editor.');
  let generated = false;
  if (!password) { password = crypto.randomBytes(12).toString('base64url'); generated = true; }
  if (password.length < 10) throw new Error('Admin passwords must be at least 10 characters.');
  const hash = await hashPassword(password);
  const existing = q.get('SELECT id FROM admin_users WHERE email = ?', email);
  if (existing) {
    q.run('UPDATE admin_users SET password_hash = ?, role = ?, is_active = 1 WHERE id = ?', hash, role, existing.id);
    q.run('DELETE FROM sessions WHERE admin_id = ?', existing.id);
  } else {
    q.run('INSERT INTO admin_users (email, password_hash, name, role) VALUES (?, ?, ?, ?)', email.toLowerCase(), hash, name, role);
  }
  return { email, password: generated ? password : null, updated: !!existing };
}
