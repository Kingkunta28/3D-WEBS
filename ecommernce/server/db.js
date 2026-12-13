import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const MIGRATIONS_DIR = path.join(import.meta.dirname, 'migrations');

let db;

/** Open (once) the SQLite database with safe pragmas. */
export function getDb() {
  if (db) return db;
  if (config.dbPath !== ':memory:') fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  db = new DatabaseSync(config.dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  return db;
}

export function closeDb() {
  if (db) { db.close(); db = undefined; }
}

/** Apply every migrations/NNN_*.sql file not yet recorded, each in its own transaction. */
export function migrate({ log = () => {} } = {}) {
  const d = getDb();
  d.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`);
  const applied = new Set(d.prepare('SELECT name FROM schema_migrations').all().map(r => r.name));
  const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => /^\d+_.+\.sql$/.test(f)).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    tx(() => {
      d.exec(sql);
      d.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(file);
    });
    log(`applied migration ${file}`);
  }
}

/** Run fn inside a transaction (nested calls join the outer one). */
let depth = 0;
export function tx(fn) {
  const d = getDb();
  if (depth > 0) return fn();
  d.exec('BEGIN IMMEDIATE');
  depth++;
  try {
    const result = fn();
    d.exec('COMMIT');
    return result;
  } catch (err) {
    d.exec('ROLLBACK');
    throw err;
  } finally {
    depth--;
  }
}

// Small query helpers. Rows from node:sqlite have a null prototype; spread them into plain objects.
const plain = r => (r ? { ...r } : undefined);
export const q = {
  get: (sql, ...params) => plain(getDb().prepare(sql).get(...params)),
  all: (sql, ...params) => getDb().prepare(sql).all(...params).map(plain),
  run: (sql, ...params) => getDb().prepare(sql).run(...params),
};
