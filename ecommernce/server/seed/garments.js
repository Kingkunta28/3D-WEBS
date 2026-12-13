// Procedural garment models exported as real glTF 2.0 binaries (GLB).
// Each garment is split into named materials ("regions") that the configurator recolours.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// GLTFExporter's binary path uses FileReader, which Node lacks.
if (!globalThis.FileReader) {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then(buf => { this.result = buf; this.onload?.({ target: this }); this.onloadend?.(); });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then(buf => {
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(buf).toString('base64')}`;
        this.onload?.({ target: this }); this.onloadend?.();
      });
    }
  };
}

const V2 = (x, y) => new THREE.Vector2(x, y);
const prep = g => {
  const out = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(out.attributes)) if (!['position', 'normal', 'uv'].includes(k)) out.deleteAttribute(k);
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((out.attributes.position.count) * 2), 2));
  out.clearGroups();
  return out;
};

/** Torso / tube built by revolving a profile, flattened front-to-back. */
function lathe(profile, depth = 0.62, segments = 56) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => V2(r, y)), segments);
  g.scale(1, 1, depth);
  return g;
}

/** Tapered open tube hanging from origin along direction set by angle (radians from straight down). */
function limb({ rTop, rBottom, length, angle = 0, tilt = 0, at = [0, 0, 0], segments = 28 }) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, length, segments, 4, true);
  g.translate(0, -length / 2, 0);
  g.rotateX(tilt);
  g.rotateZ(angle);
  g.translate(...at);
  return g;
}

/** Ring (rib, cuff, collar, hem). */
function ring({ radius, tube, at = [0, 0, 0], depth = 1, rotX = Math.PI / 2, rotZ = 0, arc = Math.PI * 2 }) {
  const g = new THREE.TorusGeometry(radius, tube, 12, 64, arc);
  g.rotateX(rotX);
  g.scale(1, 1, depth);
  g.rotateZ(rotZ);
  g.translate(...at);
  return g;
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Thin rounded panel facing +Z (pockets, plackets, lapels, labels). */
function panel({ w, h, r = 0.01, depth = 0.008, at = [0, 0, 0], rotX = 0, rotY = 0, rotZ = 0 }) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w, h, Math.min(r, w / 2.1, h / 2.1)), {
    depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: Math.min(0.004, r), bevelSegments: 2, curveSegments: 6,
  });
  g.translate(0, 0, -depth / 2);
  g.rotateZ(rotZ); g.rotateX(rotX); g.rotateY(rotY);
  g.translate(...at);
  return g;
}

function sphere({ r, at = [0, 0, 0], scale = [1, 1, 1], phiStart = 0, phiLength = Math.PI * 2, thetaStart = 0, thetaLength = Math.PI, seg = 32 }) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2), phiStart, phiLength, thetaStart, thetaLength);
  g.scale(...scale);
  g.translate(...at);
  return g;
}

function cyl({ r, h, at = [0, 0, 0], rotX = 0, rotZ = 0, seg = 16 }) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.rotateX(rotX); g.rotateZ(rotZ);
  g.translate(...at);
  return g;
}

function box({ w, h, d, at = [0, 0, 0], rotX = 0, rotY = 0, rotZ = 0 }) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateX(rotX); g.rotateY(rotY); g.rotateZ(rotZ);
  g.translate(...at);
  return g;
}

const mirrorX = g => { const m = g.clone(); m.scale(-1, 1, 1); flipWinding(m); return m; };
function flipWinding(g) {
  const p = g.index ? g.toNonIndexed() : g;
  const pos = p.attributes.position.array;
  const nor = p.attributes.normal?.array;
  const uv = p.attributes.uv?.array;
  for (let i = 0; i < pos.length; i += 9) {
    for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
    if (nor) for (let k = 0; k < 3; k++) { const t = nor[i + 3 + k]; nor[i + 3 + k] = nor[i + 6 + k]; nor[i + 6 + k] = t; }
  }
  if (uv) for (let i = 0; i < uv.length; i += 6) {
    for (let k = 0; k < 2; k++) { const t = uv[i + 2 + k]; uv[i + 2 + k] = uv[i + 4 + k]; uv[i + 4 + k] = t; }
  }
  if (p !== g) { g.copy(p); }
  return g;
}
const pair = g => [g, mirrorX(g)];

/* ------------------------------------------------------------------ garments */

const TORSO = [[0.345, 0], [0.352, 0.12], [0.348, 0.3], [0.36, 0.48], [0.37, 0.58], [0.355, 0.66], [0.3, 0.72], [0.2, 0.765], [0.135, 0.78]];

function tshirt() {
  const at = [0.31, 0.665, 0];
  return {
    Body: [lathe(TORSO)],
    Sleeves: pair(limb({ rTop: 0.135, rBottom: 0.125, length: 0.26, angle: 1.0, at })),
    Collar: [ring({ radius: 0.137, tube: 0.018, depth: 0.66, at: [0, 0.778, 0] }), ...cuffAt(0.26, 1.0, 0.127, at, 0.012)],
  };
}

const SHOULDER = [0.32, 0.66, 0];
function longSleeves(len = 0.6, angle = 0.36) {
  return pair(limb({ rTop: 0.135, rBottom: 0.095, length: len, angle, at: SHOULDER }));
}
/** Band around the open end of a sleeve built by limb() with the same length/angle/shoulder. */
function cuffAt(len, angle, r = 0.098, at = SHOULDER, tube = 0.02) {
  const c = ring({ radius: r, tube, rotX: Math.PI / 2, at: [0, -len, 0] });
  c.rotateZ(angle);
  c.translate(...at);
  return pair(c);
}

function sweatshirt() {
  return {
    Body: [lathe(TORSO), ...longSleeves()],
    Rib: [
      ring({ radius: 0.34, tube: 0.026, depth: 0.62, at: [0, 0.01, 0] }),
      ring({ radius: 0.138, tube: 0.022, depth: 0.66, at: [0, 0.778, 0] }),
      ...cuffAt(0.6, 0.36),
    ],
  };
}

function hoodie() {
  const hood = sphere({ r: 0.2, phiStart: Math.PI, phiLength: Math.PI, thetaStart: 0.05, thetaLength: Math.PI * 0.72, scale: [0.95, 1.12, 0.9], at: [0, 0.82, -0.05] });
  return {
    Body: [lathe(TORSO), ...longSleeves(), panel({ w: 0.36, h: 0.17, r: 0.04, depth: 0.012, at: [0, 0.2, 0.218] })],
    Hood: [hood, ring({ radius: 0.15, tube: 0.03, depth: 0.7, at: [0, 0.78, 0] })],
    Rib: [ring({ radius: 0.34, tube: 0.026, depth: 0.62, at: [0, 0.01, 0] }), ...cuffAt(0.6, 0.36)],
    Drawcord: [
      cyl({ r: 0.006, h: 0.2, at: [0.045, 0.68, 0.18], rotZ: 0.05 }),
      cyl({ r: 0.006, h: 0.2, at: [-0.045, 0.68, 0.18], rotZ: -0.05 }),
      sphere({ r: 0.011, at: [0.05, 0.58, 0.18] }), sphere({ r: 0.011, at: [-0.05, 0.58, 0.18] }),
    ],
  };
}

function shirt() {
  const collarWing = panel({ w: 0.12, h: 0.07, r: 0.008, depth: 0.006, at: [0.06, 0.765, 0.13], rotX: -0.9, rotZ: -0.5 });
  const buttons = [];
  for (let i = 0; i < 6; i++) buttons.push(cyl({ r: 0.008, h: 0.006, rotX: Math.PI / 2, at: [0, 0.08 + i * 0.12, 0.225 + (i > 3 ? -0.01 : 0)] }));
  return {
    Body: [lathe(TORSO.map(([r, y]) => [r * 0.98, y])), ...longSleeves(0.58, 0.3),
      panel({ w: 0.035, h: 0.7, r: 0.004, depth: 0.004, at: [0, 0.38, 0.218] }),
      panel({ w: 0.09, h: 0.1, r: 0.01, depth: 0.004, at: [0.15, 0.55, 0.215], rotY: 0.35 })],
    Collar: [ring({ radius: 0.137, tube: 0.02, depth: 0.66, at: [0, 0.79, 0] }), ...pair(collarWing), ...cuffAt(0.58, 0.3, 0.096)],
    Buttons: buttons,
  };
}

function jacket() {
  const body = TORSO.map(([r, y]) => [r * 1.06, y * 0.9 + 0.05]);
  return {
    Shell: [lathe(body), ...pair(limb({ rTop: 0.145, rBottom: 0.11, length: 0.56, angle: 0.36, at: [0.34, 0.66, 0] })),
      ...pair(panel({ w: 0.13, h: 0.035, r: 0.008, depth: 0.01, at: [0.17, 0.32, 0.225], rotY: 0.3 }))],
    Rib: [ring({ radius: 0.355, tube: 0.034, depth: 0.62, at: [0, 0.06, 0] }), ring({ radius: 0.15, tube: 0.03, depth: 0.7, at: [0, 0.755, 0] }), ...cuffAt(0.56, 0.36, 0.108, [0.34, 0.66, 0])],
    Zipper: [box({ w: 0.016, h: 0.68, d: 0.012, at: [0, 0.4, 0.228] }), box({ w: 0.02, h: 0.04, d: 0.012, at: [0, 0.7, 0.235] })],
  };
}

function coat() {
  const body = [[0.42, -0.55], [0.4, -0.3], [0.37, 0], [0.35, 0.2], [0.37, 0.48], [0.38, 0.58], [0.36, 0.66], [0.3, 0.72], [0.2, 0.765], [0.14, 0.78]];
  const lapel = panel({ w: 0.11, h: 0.32, r: 0.02, depth: 0.008, at: [0.08, 0.58, 0.215], rotZ: -0.32, rotY: 0.18 });
  const buttons = [];
  for (const y of [0.05, 0.22, 0.39]) for (const x of [-0.07, 0.07]) buttons.push(cyl({ r: 0.016, h: 0.008, rotX: Math.PI / 2, at: [x, y, 0.222] }));
  return {
    Shell: [lathe(body), ...pair(limb({ rTop: 0.14, rBottom: 0.11, length: 0.64, angle: 0.3, at: [0.33, 0.66, 0] }))],
    Lapels: [...pair(lapel), ring({ radius: 0.15, tube: 0.026, depth: 0.7, at: [0, 0.77, 0] })],
    Belt: [ring({ radius: 0.36, tube: 0.022, depth: 0.63, at: [0, 0.27, 0] }), panel({ w: 0.06, h: 0.05, depth: 0.01, at: [0, 0.27, 0.235] })],
    Buttons: buttons,
  };
}

function trousers({ legLength = 0.95, rTop = 0.165, rBottom = 0.105, rivets = false, shorts = false } = {}) {
  const hip = lathe([[0.3, 0.8], [0.32, 0.88], [0.315, 1.0]], 0.72);
  const leg = limb({ rTop, rBottom, length: legLength, angle: shorts ? -0.06 : -0.035, at: [0.15, 0.84, 0] });
  const loops = [];
  for (const a of [-1.2, -0.45, 0.45, 1.2, Math.PI]) {
    loops.push(box({ w: 0.014, h: 0.06, d: 0.008, at: [Math.sin(a) * 0.318, 0.995, Math.cos(a) * 0.318 * 0.72 + 0.005], rotY: a }));
  }
  const hardware = [cyl({ r: 0.012, h: 0.008, rotX: Math.PI / 2, at: [0, 0.995, 0.236] })];
  if (rivets) for (const x of [0.17, -0.17]) hardware.push(sphere({ r: 0.006, at: [x, 0.92, 0.218], seg: 10 }));
  return {
    Fabric: [hip, ...pair(leg),
      panel({ w: 0.02, h: 0.16, r: 0.004, depth: 0.004, at: [0.012, 0.88, 0.226] }),
      ...pair(panel({ w: 0.12, h: 0.13, r: 0.02, depth: 0.006, at: [0.13, 0.84, -0.222], rotY: Math.PI - 0.2 }))],
    Waistband: [lathe([[0.318, 0.96], [0.318, 1.03]], 0.72), ...loops],
    Hardware: hardware,
  };
}

function sneaker() {
  const foot = new THREE.Shape();
  foot.moveTo(-0.14, 0);
  foot.bezierCurveTo(-0.14, 0.05, -0.1, 0.05, -0.05, 0.048);
  foot.bezierCurveTo(0.03, 0.045, 0.1, 0.062, 0.135, 0.04);
  foot.bezierCurveTo(0.158, 0.02, 0.158, -0.02, 0.135, -0.04);
  foot.bezierCurveTo(0.1, -0.058, 0.03, -0.05, -0.05, -0.046);
  foot.bezierCurveTo(-0.1, -0.048, -0.14, -0.05, -0.14, 0);
  const sole = new THREE.ExtrudeGeometry(foot, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 12 });
  sole.rotateX(-Math.PI / 2); sole.translate(0, 0.006, 0);

  const upperShape = new THREE.Shape(foot.getPoints(20).map(p => new THREE.Vector2(p.x * 0.93, p.y * 0.86)));
  const upper = new THREE.ExtrudeGeometry(upperShape, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 6, curveSegments: 12 });
  upper.rotateX(-Math.PI / 2); upper.translate(0, 0.064, 0);
  // Raise the heel and lower the toe for a sneaker silhouette.
  const k = x => 1 + THREE.MathUtils.smoothstep(-x, -0.02, 0.12) * 0.55 - THREE.MathUtils.smoothstep(x, 0.03, 0.15) * 0.62;
  const pos = upper.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > 0.06) pos.setY(i, 0.06 + (y - 0.06) * k(pos.getX(i)));
  }
  upper.computeVertexNormals();
  const topY = x => 0.06 + 0.074 * k(x);
  const slope = x => Math.atan2(topY(x + 0.002) - topY(x - 0.002), 0.004);

  const laces = [];
  for (let i = 0; i < 5; i++) {
    const x = -0.022 + i * 0.022;
    laces.push(box({ w: 0.011, h: 0.006, d: 0.058, at: [x, topY(x) + 0.003, 0], rotZ: slope(x) }));
  }
  const opening = new THREE.CircleGeometry(1, 40);
  opening.rotateX(-Math.PI / 2);
  opening.scale(0.05, 1, 0.034);
  opening.rotateZ(slope(-0.08));
  opening.translate(-0.08, topY(-0.08) + 0.0015, 0);
  return {
    Upper: [upper],
    Sole: [sole],
    Laces: laces,
    Lining: [opening],
    Accent: [box({ w: 0.012, h: 0.06, d: 0.032, at: [-0.141, topY(-0.13) - 0.03, 0], rotZ: 0.1 })],
  };
}

function cap() {
  const brim = new THREE.Shape();
  // Crescent: outer curve in front, inner edge following the crown's elliptical base.
  brim.moveTo(-0.1, 0);
  brim.bezierCurveTo(-0.128, 0.25, 0.128, 0.25, 0.1, 0);
  brim.absellipse(0, 0, 0.1, 0.108, 0, Math.PI, false);
  const b = new THREE.ExtrudeGeometry(brim, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 32 });
  b.rotateX(Math.PI / 2 + 0.14); b.translate(0, 0.006, 0);
  return {
    Crown: [sphere({ r: 0.1, thetaLength: Math.PI / 2, scale: [1, 0.78, 1.08], seg: 48 })],
    Brim: [b],
    Button: [sphere({ r: 0.009, at: [0, 0.078, 0], scale: [1, 0.6, 1], seg: 16 })],
  };
}

function beanie() {
  return {
    Knit: [lathe([[0.1, 0.0], [0.103, 0.06], [0.098, 0.11], [0.08, 0.16], [0.045, 0.19], [0.0, 0.198]], 1, 48)],
    Cuff: [lathe([[0.108, -0.005], [0.11, 0.03], [0.108, 0.065]], 1, 48)],
    Pompom: [sphere({ r: 0.04, at: [0, 0.225, 0], seg: 24 })],
  };
}

function tote() {
  const handle = ring({ radius: 0.07, tube: 0.008, rotX: 0, arc: Math.PI, at: [0, 0.34, 0.012] });
  const handle2 = handle.clone(); handle2.translate(0, 0, -0.024);
  return {
    Body: [panel({ w: 0.34, h: 0.34, r: 0.012, depth: 0.04, at: [0, 0.17, 0] })],
    Handles: [handle, handle2],
  };
}

export const GARMENTS = {
  tshirt: { name: 'Crew T-shirt', build: tshirt },
  sweatshirt: { name: 'Crewneck Sweatshirt', build: sweatshirt },
  hoodie: { name: 'Pullover Hoodie', build: hoodie },
  shirt: { name: 'Button-up Shirt', build: shirt },
  jacket: { name: 'Bomber Jacket', build: jacket },
  coat: { name: 'Long Overcoat', build: coat },
  jeans: { name: 'Five-pocket Jeans', build: () => trousers({ rivets: true }) },
  trousers: { name: 'Tailored Trousers', build: () => trousers({ rTop: 0.17, rBottom: 0.12 }) },
  shorts: { name: 'Utility Shorts', build: () => trousers({ legLength: 0.36, rTop: 0.19, rBottom: 0.175, shorts: true }) },
  sneaker: { name: 'Court Sneaker', build: sneaker },
  cap: { name: 'Six-panel Cap', build: cap },
  beanie: { name: 'Ribbed Beanie', build: beanie },
  tote: { name: 'Canvas Tote', build: tote },
};

/** Build a garment and return its GLB bytes. */
export async function garmentGlb(key) {
  const spec = GARMENTS[key];
  const regions = spec.build();
  const scene = new THREE.Scene();
  const group = new THREE.Group();
  group.name = spec.name;
  for (const [regionName, geoms] of Object.entries(regions)) {
    const raw = mergeGeometries(geoms.map(prep), false);
    if (!raw) throw new Error(`could not merge ${key}/${regionName}`);
    const merged = mergeVertices(raw, 1e-5);
    merged.computeBoundingBox();
    const mat = new THREE.MeshStandardMaterial({ name: regionName, color: 0xdddddd, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = regionName;
    group.add(mesh);
  }
  scene.add(group);
  const out = await new GLTFExporter().parseAsync(scene, { binary: true });
  return Buffer.from(out);
}
