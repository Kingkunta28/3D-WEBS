// Tileable fabric/surface textures, encoded as real PNG files with no dependencies.
// Textures are light greyscale so the configurator can tint them with any colour.
import zlib from 'node:zlib';

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** Encode an 8-bit greyscale image as PNG. */
export function encodePngGray(size, pixels) {
  const raw = Buffer.alloc((size + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size + 1)] = 0;
    for (let x = 0; x < size; x++) raw[y * (size + 1) + 1 + x] = pixels[y * size + x];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 0; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* -------- deterministic, periodic noise -------- */
function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const smooth = t => t * t * (3 - 2 * t);
/** Value noise that wraps every `period` cells, sampled at u,v in [0,1). */
function noise(u, v, period, seed = 1) {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x); const y0 = Math.floor(y);
  const fx = smooth(x - x0); const fy = smooth(y - y0);
  const w = n => ((n % period) + period) % period;
  const a = hash(w(x0), w(y0), seed); const b = hash(w(x0 + 1), w(y0), seed);
  const c = hash(w(x0), w(y0 + 1), seed); const d = hash(w(x0 + 1), w(y0 + 1), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(u, v, period, octaves = 4, seed = 1) {
  let s = 0; let amp = 0.5; let p = period; let norm = 0;
  for (let i = 0; i < octaves; i++) { s += noise(u, v, p, seed + i) * amp; norm += amp; amp *= 0.5; p *= 2; }
  return s / norm;
}
/** Periodic cellular (Worley) noise: distance to nearest feature point. */
function cells(u, v, period, seed = 7) {
  const x = u * period; const y = v * period;
  const xi = Math.floor(x); const yi = Math.floor(y);
  let best = 9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = xi + dx; const cy = yi + dy;
    const wx = ((cx % period) + period) % period; const wy = ((cy % period) + period) % period;
    const px = cx + hash(wx, wy, seed); const py = cy + hash(wx, wy, seed + 1);
    best = Math.min(best, Math.hypot(px - x, py - y));
  }
  return Math.min(1, best);
}

const TAU = Math.PI * 2;
const PATTERNS = {
  jersey: (u, v) => 0.55 + 0.25 * Math.abs(Math.sin((u * 48 + Math.abs(((v * 64) % 1) - 0.5) * 0.8) * Math.PI)) + 0.2 * fbm(u, v, 16, 2),
  fleece: (u, v) => 0.6 + 0.4 * fbm(u, v, 24, 4),
  rib: (u, v) => 0.5 + 0.35 * (0.5 + 0.5 * Math.sin(u * 40 * TAU)) + 0.15 * fbm(u, v, 32, 2),
  linen: (u, v) => {
    const slub = fbm(u * 0.2, v, 8, 3, 3);
    const warp = 0.5 + 0.5 * Math.sin(u * 72 * TAU + slub * 3);
    const weft = 0.5 + 0.5 * Math.sin(v * 64 * TAU + fbm(u, v * 0.2, 8, 3, 9) * 3);
    return 0.45 + 0.3 * (((Math.floor(u * 72) + Math.floor(v * 64)) & 1) ? warp : weft) + 0.25 * fbm(u, v, 32, 3);
  },
  poplin: (u, v) => 0.65 + 0.2 * (((Math.floor(u * 96) + Math.floor(v * 96)) & 1) ? 1 : 0) + 0.15 * fbm(u, v, 32, 2),
  twill: (u, v) => 0.5 + 0.35 * (0.5 + 0.5 * Math.sin((u + v) * 64 * TAU)) + 0.15 * fbm(u, v, 64, 2),
  denim: (u, v) => {
    const diag = 0.5 + 0.5 * Math.sin((u * 2 + v) * 48 * TAU);
    const fade = fbm(u, v, 4, 4, 5);
    return 0.35 + 0.35 * diag + 0.3 * fade;
  },
  melton: (u, v) => 0.62 + 0.38 * fbm(u, v, 48, 5, 11),
  ripstop: (u, v) => {
    const g = Math.min(Math.abs(((u * 12) % 1) - 0.5), Math.abs(((v * 12) % 1) - 0.5));
    return 0.7 + 0.15 * (g < 0.04 ? 1 : 0) + 0.15 * fbm(u, v, 64, 2);
  },
  suede: (u, v) => 0.6 + 0.4 * fbm(u, v, 64, 5, 21),
  leather: (u, v) => 0.5 + 0.4 * Math.pow(cells(u, v, 24), 0.6) + 0.1 * fbm(u, v, 32, 3),
  canvas: (u, v) => 0.5 + 0.3 * (((Math.floor(u * 40) + Math.floor(v * 40)) & 1) ? 1 : 0.2) + 0.2 * fbm(u, v, 40, 3),
  rubber: (u, v) => 0.82 + 0.18 * fbm(u, v, 32, 2),
  brushed: (u, v) => 0.6 + 0.4 * fbm(u * 0.05, v, 128, 3, 31),
};

/** Render a pattern to a PNG (values mapped into a light range so tints stay vivid). */
export function texturePng(pattern, size = 256) {
  const fn = PATTERNS[pattern];
  if (!fn) throw new Error(`unknown pattern ${pattern}`);
  const px = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = Math.max(0, Math.min(1, fn(x / size, y / size)));
      px[y * size + x] = Math.round(178 + t * 77);
    }
  }
  return encodePngGray(size, px);
}

export const PATTERN_NAMES = Object.keys(PATTERNS);
