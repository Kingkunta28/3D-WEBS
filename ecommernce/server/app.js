import express from 'express';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';
import { getDb } from './db.js';
import { HttpError, parseCookies } from './http.js';
import { loadIdentity, requireCsrfHeader } from './auth.js';
import { store } from './routes/store.js';
import { admin } from './routes/admin.js';

const THREE_DIR = path.join(config.root, 'node_modules', 'three');

/** Hash every inline <script type="importmap"> so the CSP can allow exactly those. */
function importMapHashes() {
  const hashes = new Set();
  const walk = dir => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.html')) {
        const html = fs.readFileSync(full, 'utf8');
        for (const m of html.matchAll(/<script type="importmap">([\s\S]*?)<\/script>/g)) {
          hashes.add(`'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
        }
      }
    }
  };
  walk(config.publicDir);
  return [...hashes].join(' ');
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' ${importMapHashes()}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; ');

  app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (config.cookieSecure) res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
    next();
  });
  app.use(compression());

  // Uploaded files have random, never-reused names: cache them forever.
  app.use('/uploads', express.static(config.uploadDir, {
    immutable: true, maxAge: '365d', index: false, dotfiles: 'deny', fallthrough: false,
    setHeaders(res, file) {
      if (file.endsWith('.glb')) res.setHeader('Content-Type', 'model/gltf-binary');
      if (file.endsWith('.gltf')) res.setHeader('Content-Type', 'model/gltf+json');
      res.setHeader('Content-Disposition', 'inline');
    },
  }));

  // Three.js from the installed package (no CDN dependency).
  app.use('/vendor/three/build', express.static(path.join(THREE_DIR, 'build'), { maxAge: '7d', index: false }));
  app.use('/vendor/three/addons', express.static(path.join(THREE_DIR, 'examples', 'jsm'), { maxAge: '7d', index: false }));

  // API
  const api = express.Router();
  api.use(express.json({ limit: '300kb' }));
  api.use(parseCookies, loadIdentity, requireCsrfHeader);
  api.use((_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  api.use('/admin', admin);
  api.use('/', store);
  api.use((_req, _res, next) => next(new HttpError(404, 'API route not found.')));
  // Liveness + database check for load balancers / hosting health probes.
  app.get('/healthz', (req, res) => {
    try { getDb().prepare('SELECT 1').get(); res.set('Cache-Control', 'no-store').json({ ok: true }); }
    catch { res.status(503).json({ ok: false }); }
  });
  app.use('/api', api);

  app.use(express.static(config.publicDir, { maxAge: config.isProd ? '1h' : 0, index: false }));
  app.get('/favicon.ico', (req, res) => res.redirect(301, '/favicon.svg'));

  // SPA entry points.
  const sendShell = file => (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(config.publicDir, file));
  };
  app.get(['/admin', '/admin/{*rest}'], sendShell('admin/index.html'));
  app.get('/{*rest}', (req, res, next) => {
    if (path.extname(req.path)) return next(new HttpError(404, 'Not found.'));
    return sendShell('index.html')(req, res);
  });

  // Errors
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, _next) => {
    let status = err instanceof HttpError ? err.status : err.status || err.statusCode || 500;
    if (err.type === 'entity.parse.failed') status = 400;
    if (err.type === 'entity.too.large') status = 413;
    if (status >= 500) console.error(err);
    const message = status >= 500 ? 'Something went wrong on our side.' : err.message;
    if (req.path.startsWith('/api')) return res.status(status).json({ error: message, details: err.details });
    res.status(status).type('text').send(status === 404 ? 'Not found' : message);
  });

  return app;
}
