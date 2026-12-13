// VirtualFit 3D configurator: loads GLB/GLTF products and recolours / re-materials their regions live.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let webglOk;
export function webglAvailable() {
  if (webglOk !== undefined) return webglOk;
  try {
    const c = document.createElement('canvas');
    webglOk = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { webglOk = false; }
  return webglOk;
}

/* ---------- shared, cached loaders (one parse per model URL per page) ---------- */
let loader;
function getLoader() {
  if (loader) return loader;
  const draco = new DRACOLoader().setDecoderPath('/vendor/three/addons/libs/draco/gltf/');
  loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  return loader;
}
const gltfCache = new Map();
function loadGltf(url, onProgress) {
  if (!gltfCache.has(url)) {
    const p = new Promise((resolve, reject) => getLoader().load(url, resolve, onProgress, reject));
    p.catch(() => gltfCache.delete(url));
    gltfCache.set(url, p);
  }
  return gltfCache.get(url);
}

const texLoader = new THREE.TextureLoader();
const texCache = new Map();
function loadTexture(url) {
  if (!texCache.has(url)) {
    const p = texLoader.loadAsync(url);
    p.catch(() => texCache.delete(url));
    texCache.set(url, p);
  }
  return texCache.get(url);
}
/** Per-scale texture variants share the decoded image but keep their own repeat. */
const variantCache = new Map();
async function fabricMaps(url, scale, anisotropy) {
  const key = `${url}|${scale}`;
  if (!variantCache.has(key)) {
    variantCache.set(key, loadTexture(url).then(base => {
      const mk = cs => {
        const t = base.clone();
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(scale, scale);
        t.colorSpace = cs;
        t.anisotropy = anisotropy;
        t.needsUpdate = true;
        return t;
      };
      return { map: mk(THREE.SRGBColorSpace), bump: mk(THREE.NoColorSpace) };
    }));
  }
  return variantCache.get(key);
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,0.38)');
  grd.addColorStop(0.5, 'rgba(0,0,0,0.12)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class ProductViewer {
  /**
   * @param {HTMLElement} container
   * @param {object} opts { autoRotate, controls, onProgress(0..1), preserveDrawingBuffer, zoom: [min,max] }
   */
  constructor(container, opts = {}) {
    if (!webglAvailable()) throw new Error('WebGL is not available on this device.');
    this.container = container;
    this.opts = { autoRotate: true, controls: true, ...opts };
    this.regions = new Map();      // material name -> MeshStandardMaterial (one per region per viewer)
    this.defaults = new Map();     // material name -> original properties, for reset
    this.tweens = [];
    this.disposed = false;
    this.loadToken = 0;

    const renderer = new THREE.WebGLRenderer({
      antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserveDrawingBuffer, powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'vf-canvas';
    renderer.domElement.setAttribute('aria-label', '3D product preview. Drag to rotate, scroll or pinch to zoom.');
    renderer.domElement.setAttribute('role', 'img');
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(2.5, 4, 3);
    scene.add(key, new THREE.HemisphereLight(0xffffff, 0xd9d9d6, 0.35));
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
    this.camera.position.set(0, 0.1, 4);

    this.pivot = new THREE.Group();
    scene.add(this.pivot);
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    scene.add(this.shadow);

    const controls = new OrbitControls(this.camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = this.opts.autoRotate && !REDUCED_MOTION;
    controls.autoRotateSpeed = 1.6;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.enabled = this.opts.controls;
    controls.addEventListener('start', () => { this.interacting = true; this.container.classList.add('is-grabbing'); });
    controls.addEventListener('end', () => { this.interacting = false; this.container.classList.remove('is-grabbing'); });
    this.controls = controls;

    this.resize = this.resize.bind(this);
    this.loop = this.loop.bind(this);
    this.ro = new ResizeObserver(this.resize);
    this.ro.observe(container);
    this.visible = true;
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.kick(); });
    this.io.observe(container);
    this.onVis = () => this.kick();
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
    this.kick();
  }

  resize() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    if (w === this.width && h === this.height) { this.kick(); return; }
    this.width = w; this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.kick();
  }

  kick() {
    if (this.raf || this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
  }

  loop(now) {
    this.raf = 0;
    if (this.disposed || !this.visible || document.hidden) return;
    const moving = this.controls.update();
    const tweening = this.stepTweens(now);
    this.renderer.render(this.scene, this.camera);
    // Keep animating while anything moves; otherwise idle until the next interaction.
    if (moving || tweening || this.controls.autoRotate || this.interacting || this.intro) this.kick();
  }

  stepTweens(now) {
    if (!this.tweens.length) return false;
    this.tweens = this.tweens.filter(t => {
      t.start ??= now;
      const k = Math.min(1, (now - t.start) / t.duration);
      const e = 1 - Math.pow(1 - k, 3);
      t.step(e);
      return k < 1;
    });
    return true;
  }

  /** Load a GLB/GLTF model. Resolves with the list of material (region) names. */
  async load(url) {
    const token = ++this.loadToken;
    this.opts.onProgress?.(0);
    const gltf = await loadGltf(url, e => {
      if (e.lengthComputable && token === this.loadToken) this.opts.onProgress?.(e.loaded / e.total);
    });
    if (this.disposed || token !== this.loadToken) return null;

    // Clear the previous model (geometry is shared through the cache, materials are ours).
    for (const m of this.regions.values()) m.dispose();
    this.pivot.clear();
    this.regions.clear();
    this.defaults.clear();

    const root = gltf.scene.clone(true);
    root.traverse(o => {
      if (!o.isMesh) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      const mats = list.map((src, i) => {
        const name = (src.name || '').trim() || `Material_${i}`;
        if (!this.regions.has(name)) {
          const m = src.isMeshStandardMaterial ? src.clone() : new THREE.MeshStandardMaterial({ color: src.color || 0xcccccc });
          m.name = name;
          this.regions.set(name, m);
          this.defaults.set(name, { color: m.color.clone(), roughness: m.roughness, metalness: m.metalness, map: m.map, bumpMap: m.bumpMap });
        }
        return this.regions.get(name);
      });
      o.material = Array.isArray(o.material) ? mats : mats[0];
    });

    // Normalise size and sit the product on the shadow.
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const scale = 1.6 / Math.max(size.x, size.y, size.z);
    root.scale.setScalar(scale);
    box.setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    root.position.sub(center);
    this.pivot.add(root);
    const fitted = new THREE.Box3().setFromObject(root);
    const fsize = fitted.getSize(new THREE.Vector3());
    this.shadow.position.y = fitted.min.y - 0.002;
    const sw = Math.max(fsize.x, fsize.z) * 1.05;
    this.shadow.scale.set(sw, sw, 1);

    const radius = fitted.getBoundingSphere(new THREE.Sphere()).radius;
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    this.fitDistance = (radius / Math.sin(fov / 2)) * 1.02;
    this.controls.minDistance = this.fitDistance * (this.opts.zoom?.[0] ?? 0.45);
    this.controls.maxDistance = this.fitDistance * (this.opts.zoom?.[1] ?? 1.8);
    this.resetView(false);

    // Gentle intro.
    if (!REDUCED_MOTION) {
      this.intro = true;
      this.pivot.scale.setScalar(0.92);
      this.pivot.rotation.y = -0.5;
      this.tweens.push({ duration: 700, step: e => { this.pivot.scale.setScalar(0.92 + 0.08 * e); this.pivot.rotation.y = -0.5 * (1 - e); if (e === 1) this.intro = false; } });
    }
    this.opts.onProgress?.(1);
    this.kick();
    return [...this.regions.keys()];
  }

  /**
   * Apply a configuration:
   *   { [materialName]: { color?: '#RRGGBB', material?: { roughness, metalness, texture_url, texture_scale } | null } }
   * Regions not listed keep their current look.
   */
  async apply(config, { animate = true } = {}) {
    const jobs = [];
    for (const [name, spec] of Object.entries(config || {})) {
      const mat = this.regions.get(name);
      if (!mat || !spec) continue;
      if (spec.color) this.tweenColor(mat, spec.color, animate);
      if (spec.material !== undefined) jobs.push(this.applySurface(mat, spec.material));
    }
    await Promise.all(jobs);
    this.kick();
  }

  tweenColor(mat, hex, animate) {
    const to = new THREE.Color(hex);
    if (!animate || REDUCED_MOTION) { mat.color.copy(to); this.kick(); return; }
    const from = mat.color.clone();
    this.tweens = this.tweens.filter(t => t.mat !== mat || t.kind !== 'color');
    this.tweens.push({ mat, kind: 'color', duration: 380, step: e => mat.color.copy(from).lerp(to, e) });
    this.kick();
  }

  async applySurface(mat, surface) {
    if (!surface) return;
    mat.roughness = surface.roughness ?? mat.roughness;
    mat.metalness = surface.metalness ?? mat.metalness;
    if (surface.texture_url) {
      const token = (mat.userData.surfaceToken = (mat.userData.surfaceToken || 0) + 1);
      try {
        const maps = await fabricMaps(surface.texture_url, surface.texture_scale || 4, this.renderer.capabilities.getMaxAnisotropy());
        if (token !== mat.userData.surfaceToken || this.disposed) return;
        mat.map = maps.map;
        mat.bumpMap = maps.bump;
        mat.bumpScale = 0.9;
      } catch {
        // Texture failed to load: keep the flat material rather than breaking the viewer.
        mat.map = null; mat.bumpMap = null;
      }
    } else {
      mat.userData.surfaceToken = (mat.userData.surfaceToken || 0) + 1;
      mat.map = null;
      mat.bumpMap = null;
    }
    mat.needsUpdate = true;
    this.kick();
  }

  /** Restore every region to how the model file defined it. */
  resetMaterials() {
    for (const [name, mat] of this.regions) {
      const d = this.defaults.get(name);
      mat.color.copy(d.color); mat.roughness = d.roughness; mat.metalness = d.metalness;
      mat.map = d.map; mat.bumpMap = d.bumpMap; mat.needsUpdate = true;
    }
    this.kick();
  }

  /** Briefly pulse a region (used by the admin region editor). */
  highlight(name) {
    const mat = this.regions.get(name);
    if (!mat) return;
    const base = mat.emissive.clone();
    this.tweens.push({ duration: 900, step: e => mat.emissive.setRGB(0.35 * Math.sin(e * Math.PI), 0.35 * Math.sin(e * Math.PI), 0.35 * Math.sin(e * Math.PI)).add(base) });
    this.kick();
  }

  resetView(animate = true) {
    const d = this.fitDistance || 4;
    const target = new THREE.Vector3(0.0, 0.0, 0);
    const pos = new THREE.Vector3(d * 0.34, d * 0.16, d * 0.92);
    if (!animate || REDUCED_MOTION) {
      this.controls.target.copy(target);
      this.camera.position.copy(pos);
    } else {
      const fromPos = this.camera.position.clone();
      const fromT = this.controls.target.clone();
      this.tweens.push({ duration: 600, step: e => { this.camera.position.lerpVectors(fromPos, pos, e); this.controls.target.lerpVectors(fromT, target, e); } });
    }
    this.controls.update();
    this.kick();
  }

  zoom(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const len = THREE.MathUtils.clamp(offset.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    const from = this.camera.position.clone();
    const to = this.controls.target.clone().add(offset.setLength(len));
    this.tweens.push({ duration: 300, step: e => this.camera.position.lerpVectors(from, to, e) });
    this.kick();
  }

  setAutoRotate(on) {
    this.controls.autoRotate = !!on && !REDUCED_MOTION;
    this.kick();
  }

  /** PNG snapshot of the current view (requires preserveDrawingBuffer for reliability). */
  snapshot(type = 'image/png') {
    this.renderer.render(this.scene, this.camera);
    return new Promise(resolve => this.renderer.domElement.toBlob(resolve, type, 0.92));
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    document.removeEventListener('visibilitychange', this.onVis);
    this.controls.dispose();
    for (const m of this.regions.values()) m.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.map.dispose();
    this.shadow.material.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
