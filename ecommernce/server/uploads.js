import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { config } from './config.js';
import { HttpError } from './http.js';

export const UPLOAD_SUBDIRS = ['images', 'models', 'textures'];
for (const d of UPLOAD_SUBDIRS) fs.mkdirSync(path.join(config.uploadDir, d), { recursive: true });

/** Files are buffered in memory, content-sniffed, then written with random names. */
function memoryUpload({ maxBytes, maxFiles, extensions }) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: maxFiles, fields: 20 },
    fileFilter(_req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!extensions.includes(ext)) {
        return cb(new HttpError(415, `Unsupported file type "${ext || 'none'}". Allowed: ${extensions.join(', ')}.`));
      }
      cb(null, true);
    },
  });
}

export const imageUpload = memoryUpload({
  maxBytes: config.uploadLimits.imageBytes, maxFiles: 12, extensions: ['.jpg', '.jpeg', '.png', '.webp'],
});
export const modelUpload = memoryUpload({
  maxBytes: config.uploadLimits.modelBytes, maxFiles: 1, extensions: ['.glb', '.gltf'],
});

/** Translate multer errors into readable HTTP errors. */
export function wrapUpload(mw) {
  return (req, res, next) => mw(req, res, err => {
    if (!err) return next();
    if (err instanceof HttpError) return next(err);
    if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, 'File is too large.'));
    if (err.code === 'LIMIT_FILE_COUNT') return next(new HttpError(413, 'Too many files.'));
    next(new HttpError(400, err.message || 'Upload failed.'));
  });
}

/** Identify an image by magic bytes; returns canonical extension or null. */
export function sniffImage(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  return null;
}

/**
 * Validate a glTF 2.0 file and extract metadata.
 * GLB must have a valid header and JSON chunk; .gltf must be self-contained (data: URIs only).
 */
export function inspectGltf(buf, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  let json;
  let format;
  if (buf.toString('ascii', 0, 4) === 'glTF') {
    format = 'glb';
    if (buf.length < 20) throw new HttpError(422, 'GLB file is truncated.');
    const version = buf.readUInt32LE(4);
    const length = buf.readUInt32LE(8);
    if (version !== 2) throw new HttpError(422, `Only glTF 2.0 is supported (file is version ${version}).`);
    if (length !== buf.length) throw new HttpError(422, 'GLB length header does not match file size.');
    const chunkLen = buf.readUInt32LE(12);
    const chunkType = buf.readUInt32LE(16);
    if (chunkType !== 0x4e4f534a || 20 + chunkLen > buf.length) throw new HttpError(422, 'GLB JSON chunk is missing or corrupt.');
    try { json = JSON.parse(buf.toString('utf8', 20, 20 + chunkLen)); } catch { throw new HttpError(422, 'GLB JSON chunk is not valid JSON.'); }
    const external = [...(json.buffers || []), ...(json.images || [])].filter(b => b.uri && !b.uri.startsWith('data:'));
    if (external.length) throw new HttpError(422, 'GLB references external files. Re-export with all resources embedded.');
  } else {
    if (ext !== '.gltf') throw new HttpError(422, 'File is not a valid GLB (missing glTF header).');
    format = 'gltf';
    try { json = JSON.parse(buf.toString('utf8')); } catch { throw new HttpError(422, '.gltf file is not valid JSON.'); }
    const external = [...(json.buffers || []), ...(json.images || [])].filter(b => b.uri && !b.uri.startsWith('data:'));
    if (external.length) {
      throw new HttpError(422, 'This .gltf references external .bin/texture files. Upload a .glb or a .gltf with embedded resources.');
    }
  }
  if (!json.asset || !String(json.asset.version || '').startsWith('2')) {
    throw new HttpError(422, 'Only glTF 2.0 assets are supported.');
  }
  const meshes = json.meshes || [];
  if (!meshes.length) throw new HttpError(422, 'The model contains no meshes.');
  const materials = [...new Set((json.materials || []).map((m, i) => (m.name && String(m.name).trim()) || `Material_${i}`))];
  return { format, materials, meshCount: meshes.length };
}

export function saveBuffer(subdir, buffer, ext) {
  if (!UPLOAD_SUBDIRS.includes(subdir)) throw new Error('bad upload dir');
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(config.uploadDir, subdir, name), buffer);
  return `/uploads/${subdir}/${name}`;
}

/** Delete a stored upload by its public URL (ignores anything outside /uploads). */
export function removeUpload(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  const rel = url.slice('/uploads/'.length);
  const full = path.resolve(config.uploadDir, rel);
  if (!full.startsWith(path.resolve(config.uploadDir) + path.sep)) return;
  fs.rm(full, { force: true }, () => {});
}
