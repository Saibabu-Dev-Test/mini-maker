/* Mini Maker Studio - core: viewport, objects, selection, gizmos, outliner, properties, undo/redo, drafts, files.
   Feature modules (modeling, look, anim, vfx, render) register through the ST object. */
import * as THREE from 'three';
import { OrbitControls, TransformControls, RoomEnvironment } from './lib/addons.js';

const ST = window.ST = { THREE, version: 'studio-1', types: {}, tabs: [], modes: {}, _ev: {}, _syncs: [], time: 0, fps: 30, frameStart: 0, frameEnd: 120 };
export default ST;

/* ---------- small helpers ---------- */
const $ = id => document.getElementById(id);
ST.$ = $;
ST.el = function el(tag, attrs, kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
  return e;
};
const el = ST.el;
ST.on = (n, f) => { (ST._ev[n] = ST._ev[n] || []).push(f); };
ST.emit = (n, ...a) => { let r; (ST._ev[n] || []).forEach(f => { const x = f(...a); if (x !== undefined) r = x; }); return r; };
let toastT = 0;
// v98: GLB export without the console warning three's GLTFExporter prints for every compressed (meshopt, 8-bit) normal
// attribute ("Creating normalized normal attribute…"). The exporter fixes those normals itself; only that one line is kept off.
ST.gltfParse = (Exporter, target, opts) => new Promise((ok, no) => {
  // (and the matching console.log three prints when that fix copies an interleaved attribute)
  const w = console.warn, l = console.log;
  console.warn = function (m) { if (typeof m === 'string' && m.indexOf('GLTFExporter: Creating normalized normal attribute') >= 0) return; return w.apply(console, arguments); };
  console.log = function (m) { if (typeof m === 'string' && m.indexOf('Cloning an interleaved buffer attribute will de-interleave') >= 0) return; return l.apply(console, arguments); };
  const end = () => { console.warn = w; console.log = l; };
  try { new Exporter().parse(target, r => { end(); ok(r); }, e => { end(); no(e); }, opts); } catch (e) { end(); no(e); }
});
ST.toast = (m, ms) => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 2200); };
ST.uid = () => Math.random().toString(36).slice(2, 10);
ST.busy = (on, text, frac, cancel) => {
  $('busy').classList.toggle('on', !!on); if (text != null) $('busyt').textContent = text;
  $('busyb').style.width = ((frac || 0) * 100).toFixed(1) + '%';
  const x = $('busyx'); x.style.display = cancel ? '' : 'none'; x.onclick = cancel || null;
};
ST.sleep = ms => new Promise(r => setTimeout(r, ms));
ST.frame = () => new Promise(r => requestAnimationFrame(() => r()));
ST.isTouch = matchMedia('(pointer: coarse)').matches;
ST.modal = function (title, build, opts) {
  const box = el('div'); const m = el('div', { class: 'modal' }, box);
  const close = () => { m.remove(); opts && opts.onclose && opts.onclose(); };
  m.addEventListener('pointerdown', e => { if (e.target === m) close(); });
  box.append(el('div', { class: 'row' }, [el('h3', { class: 'grow', text: title }), el('button', { class: 'b sm', text: '✕ Close', 'aria-label': 'Close', onclick: close })]));
  build(box, close);
  document.body.append(m);
  m._close = close; // v125: Esc closes the top-most popup
  return close;
};
// v125: Esc closes the top-most studio popup (the editor's Back button does the same through index.html / v125.js)
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const ms = document.querySelectorAll('.modal'); const m = ms[ms.length - 1]; if (m && m._close) { e.preventDefault(); m._close(); } });
ST.pickFile = (accept, multiple) => new Promise(res => {
  const i = el('input', { type: 'file', accept: accept || '' }); if (multiple) i.multiple = true;
  i.style.display = 'none'; document.body.append(i);
  i.onchange = () => { res(multiple ? [...i.files] : i.files[0]); i.remove(); };
  i.click();
});
ST.download = (blob, name) => {
  // v77: inside Mini Maker (iframe / APK WebView) a download from the frame is often blocked, so the editor saves it:
  // videos open its "Your video is ready" panel (Download, Download alt, Share / Save to gallery, Save in app)
  if (window.parent && window.parent !== window) {
    try { window.parent.postMessage({ mmstudio: 'save', file: new File([blob], name, { type: blob.type || '' }), name }, '*'); ST.toast(/^video\//.test(blob.type) ? 'Opening the save panel…' : 'Saving ' + name + '…'); return; } catch (e) { console.warn('save via editor', e); }
  }
  const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
};
ST.b64 = {
  enc: async blob => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); },
  dec: (s, mime) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime || '' }); }
};

/* ---------- renderer / scene ---------- */
const canvas = $('vp');
const renderer = ST.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, ST.isTouch ? 1.75 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = ST.scene = new THREE.Scene();
ST.world = { bg: '#2b2f37', envInt: 0.45 };
scene.background = new THREE.Color(ST.world.bg);
const pmrem = ST.pmrem = new THREE.PMREMGenerator(renderer);
ST.roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = ST.roomEnv;
scene.environmentIntensity = ST.world.envInt;
const root = ST.root = new THREE.Group(); root.name = 'ST-root'; scene.add(root);
const helpers = ST.helpers = new THREE.Group(); helpers.name = 'ST-helpers'; scene.add(helpers);
const grid = ST.grid = new THREE.GridHelper(40, 40, 0x666b78, 0x3e434d); grid.material.transparent = true; grid.material.opacity = 0.55; grid.position.y = 0.004; helpers.add(grid);
const axX = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-20, 0.001, 0), new THREE.Vector3(20, 0.001, 0)]), new THREE.LineBasicMaterial({ color: 0xc0494e }));
const axZ = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.001, -20), new THREE.Vector3(0, 0.001, 20)]), new THREE.LineBasicMaterial({ color: 0x3f7ed6 }));
helpers.add(axX, axZ);

const vcam = ST.vcam = new THREE.PerspectiveCamera(45, 1, 0.05, 2000);
vcam.position.set(6, 4.5, 8);
const controls = ST.controls = new OrbitControls(vcam, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.12; controls.target.set(0, 0.8, 0);
controls.screenSpacePanning = true;
controls.addEventListener('change', () => ST.dirty());
controls.addEventListener('start', () => { if (ST.lookCam) { ST.lookCam = null; updViewBtns(); hud(); } });
const gizmo = ST.gizmo = new TransformControls(vcam, canvas);
if (ST.isTouch) gizmo.setSize(1.35);
helpers.add(gizmo.getHelper());
gizmo.addEventListener('dragging-changed', e => { controls.enabled = !e.value; if (!e.value) { ST.commit('Transform'); } });
gizmo.addEventListener('change', () => { ST.dirty(); ST.sync(); });
gizmo.addEventListener('objectChange', () => ST.emit('transform', ST.sel));
ST.lookCam = null; // when set, viewport looks through this scene camera
ST.activeCamera = () => ST.lookCam && ST.lookCam.parent ? ST.lookCam : vcam;

let dirty = true;
ST.dirty = () => { dirty = true; };
function resize() {
  const w = $('vp').clientWidth, h = $('vp').clientHeight; // v74: the canvas can be one cell of the 4-view layout
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  vcam.aspect = w / h; vcam.updateProjectionMatrix();
  ST.emit('resize', w, h); dirty = true;
}
new ResizeObserver(resize).observe($('vpw')); new ResizeObserver(resize).observe($('vp'));
ST.size = () => ({ w: $('vp').clientWidth, h: $('vp').clientHeight });
ST.resize = resize;

/* helpers hidden while rendering (grid, gizmo, light/camera icons) */
ST.setHelpersVisible = v => {
  helpers.visible = v;
  root.traverse(o => { if (o.userData.helper) o.visible = v; });
  if (selBox) selBox.visible = v && !!ST.sel;
};

/* ---------- materials (extended later by look.js) ---------- */
ST.mat = {
  defaults: { color: '#c8c8c8', metalness: 0, roughness: 0.5, emissive: '#000000', emissiveIntensity: 1, opacity: 1, transmission: 0, ior: 1.5, thickness: 0.2, clearcoat: 0, clearcoatRoughness: 0.1, sheen: 0, flat: false, wire: false, side: 'front' },
  create(d) {
    d = Object.assign({}, ST.mat.defaults, d || {});
    const m = new THREE.MeshPhysicalMaterial();
    ST.mat.apply(m, d);
    return m;
  },
  apply(m, d) {
    m.userData.d = d;
    m.color.set(d.color); m.metalness = d.metalness; m.roughness = d.roughness;
    m.emissive.set(d.emissive); m.emissiveIntensity = d.emissiveIntensity;
    m.transmission = d.transmission; m.ior = d.ior; m.thickness = d.thickness;
    m.clearcoat = d.clearcoat; m.clearcoatRoughness = d.clearcoatRoughness; m.sheen = d.sheen;
    m.opacity = d.opacity; m.transparent = d.opacity < 1; m.depthWrite = d.opacity >= 0.999 || d.transmission > 0;
    m.flatShading = !!d.flat; m.wireframe = !!d.wire; m.side = d.side === 'double' ? THREE.DoubleSide : THREE.FrontSide;
    ST.emit('matApply', m, d);
    m.needsUpdate = true;
  },
  save(m) { return Object.assign({}, (m && m.userData.d) || ST.mat.defaults); }
};

/* ---------- primitive geometry ---------- */
ST.prims = {
  cube: { label: 'Cube', p: { w: 1, h: 1, d: 1, seg: 1 }, make: p => new THREE.BoxGeometry(p.w, p.h, p.d, p.seg, p.seg, p.seg) },
  sphere: { label: 'UV Sphere', p: { r: 0.6, seg: 32 }, make: p => new THREE.SphereGeometry(p.r, p.seg, Math.max(6, p.seg >> 1)) },
  ico: { label: 'Ico Sphere', p: { r: 0.6, detail: 2 }, make: p => new THREE.IcosahedronGeometry(p.r, p.detail) },
  cylinder: { label: 'Cylinder', p: { r: 0.5, h: 1.2, seg: 32 }, make: p => new THREE.CylinderGeometry(p.r, p.r, p.h, p.seg) },
  cone: { label: 'Cone', p: { r: 0.6, h: 1.2, seg: 32 }, make: p => new THREE.ConeGeometry(p.r, p.h, p.seg) },
  torus: { label: 'Torus', p: { r: 0.6, tube: 0.2, seg: 48 }, make: p => new THREE.TorusGeometry(p.r, p.tube, Math.max(8, p.seg >> 2), p.seg) },
  plane: { label: 'Plane', p: { w: 2, d: 2, seg: 1 }, make: p => new THREE.PlaneGeometry(p.w, p.d, p.seg, p.seg).rotateX(-Math.PI / 2) },
  capsule: { label: 'Capsule', p: { r: 0.35, h: 0.8, seg: 16 }, make: p => new THREE.CapsuleGeometry(p.r, p.h, 6, p.seg) }
};
/* geometry builders by data shape; modeling.js adds {poly}; models use assets */
ST.geoFrom = function (g) {
  if (g && g.prim && ST.prims[g.prim]) { const geo = ST.prims[g.prim].make(Object.assign({}, ST.prims[g.prim].p, g.p)); return geo; }
  const r = ST.emit('geoFrom', g);
  return r || new THREE.BoxGeometry(1, 1, 1);
};

/* ---------- object types ---------- */
function helperMat(c) { return new THREE.MeshBasicMaterial({ color: c, depthTest: true, toneMapped: false }); }
function pickProxy(r) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); m.userData.helper = true; m.userData.proxy = true; return m; }
function lineFrom(pts, c) { const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, toneMapped: false })); l.userData.helper = true; return l; }

ST.types.mesh = {
  icon: '▣', label: 'Mesh',
  create(d) {
    const m = new THREE.Mesh(ST.geoFrom(d.geo), ST.mat.create(d.mat));
    m.castShadow = true; m.receiveShadow = true;
    m.userData.geo = d.geo; m.userData.mods = d.mods || [];
    return m;
  },
  save(o) { return { geo: o.userData.geo, mat: ST.mat.save(o.material), mods: o.userData.mods }; }
};
ST.types.empty = {
  icon: '✛', label: 'Empty',
  create(d) { const o = new THREE.Group(); const a = new THREE.AxesHelper(0.5 * (d.size || 1)); a.userData.helper = true; o.add(a, pickProxy(0.25)); return o; },
  save(o) { return {}; }
};
const LIGHTS = {
  point: (d) => new THREE.PointLight(d.color, d.intensity, d.distance || 0, 2),
  spot: (d) => new THREE.SpotLight(d.color, d.intensity, d.distance || 0, THREE.MathUtils.degToRad(d.angle || 35), d.penumbra ?? 0.4, 2),
  sun: (d) => new THREE.DirectionalLight(d.color, d.intensity),
  hemi: (d) => new THREE.HemisphereLight(d.color, d.ground || '#3a3328', d.intensity)
};
ST.lightDefaults = { point: { intensity: 40, distance: 0 }, spot: { intensity: 120, angle: 35, penumbra: 0.4 }, sun: { intensity: 3 }, hemi: { intensity: 0.8, ground: '#3a3328' }, area: { intensity: 8, w: 2, h: 1 } };
ST.types.light = {
  icon: '💡', label: 'Light',
  create(d) {
    d = Object.assign({ kind: 'point', color: '#ffffff', shadow: true, soft: 3, size: 0.1 }, ST.lightDefaults[d.kind || 'point'], d);
    const mk = LIGHTS[d.kind] || ST.emit('lightMake', d) ;
    const L = typeof mk === 'function' ? mk(d) : mk;
    L.userData.d = d;
    if (L.target) { L.target.position.set(0, 0, -1); L.add(L.target); }
    if (L.shadow && d.kind !== 'hemi') {
      L.castShadow = !!d.shadow; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; L.shadow.radius = d.soft;
      if (d.kind === 'sun') { const c = L.shadow.camera; c.left = c.bottom = -12; c.right = c.top = 12; c.near = 0.1; c.far = 80; }
    }
    const ic = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), helperMat(d.color)); ic.userData.helper = true; L.add(ic, pickProxy(0.3));
    if (d.kind === 'sun' || d.kind === 'spot' || d.kind === 'area') L.add(lineFrom([new THREE.Vector3(), new THREE.Vector3(0, 0, -1.4)], 0xffe08a));
    return L;
  },
  save(o) { return Object.assign({}, o.userData.d); },
  update(o) { // re-apply light params in place
    const d = o.userData.d; o.color && o.color.set(d.color); o.intensity = d.intensity;
    if (o.isPointLight || o.isSpotLight) o.distance = d.distance || 0;
    if (o.isSpotLight) { o.angle = THREE.MathUtils.degToRad(d.angle); o.penumbra = d.penumbra; }
    if (o.isHemisphereLight) o.groundColor.set(d.ground);
    if (o.shadow && o.castShadow !== undefined) { o.castShadow = !!d.shadow; o.shadow.radius = d.soft; }
    o.children.forEach(c => { if (c.material && c.material.color && c.userData.helper && !c.userData.proxy && c.isMesh) c.material.color.set(d.color); });
    ST.emit('lightUpdate', o, d);
  }
};
ST.types.camera = {
  icon: '🎥', label: 'Camera',
  create(d) {
    d = Object.assign({ fov: 40, near: 0.05, far: 1000, focus: 5, fstop: 2.8 }, d);
    const c = new THREE.PerspectiveCamera(d.fov, 16 / 9, d.near, d.far); c.userData.d = d;
    const w = 0.32, h = 0.18, z = -0.5;
    const P = [[0, 0, 0], [-w, -h, z], [0, 0, 0], [w, -h, z], [0, 0, 0], [w, h, z], [0, 0, 0], [-w, h, z], [-w, -h, z], [w, -h, z], [w, -h, z], [w, h, z], [w, h, z], [-w, h, z], [-w, h, z], [-w, -h, z], [-0.1, h + 0.03, z], [0.1, h + 0.03, z], [0.1, h + 0.03, z], [0, h + 0.13, z], [0, h + 0.13, z], [-0.1, h + 0.03, z]].map(a => new THREE.Vector3(...a));
    c.add(lineFrom(P, 0xd0d6e0)); const px = pickProxy(0.3); px.position.z = -0.25; c.add(px);
    return c;
  },
  save(o) { return Object.assign({}, o.userData.d); },
  update(o) { const d = o.userData.d; o.fov = d.fov; o.near = d.near; o.far = d.far; o.updateProjectionMatrix(); ST.emit('camUpdate', o); }
};

/* registry of user objects */
ST.objects = () => { const a = []; root.traverse(o => { if (o.userData.st) a.push(o); }); return a; };
ST.byId = id => { let f = null; root.traverse(o => { if (!f && o.userData.st && o.userData.st.id === id) f = o; }); return f; };
ST.stParent = o => { let p = o.parent; while (p && p !== root && !p.userData.st) p = p.parent; return p && p !== root ? p : null; };
ST.addObject = function (type, data, opt) {
  opt = opt || {};
  const T = ST.types[type]; if (!T) throw new Error('Unknown type ' + type);
  const o = T.create(data || {});
  o.userData.st = { id: opt.id || ST.uid(), type, name: opt.name || uniqueName(T.label === 'Light' ? cap((data && data.kind) || 'point') + ' light' : (data && data.geo && data.geo.prim && ST.prims[data.geo.prim] ? ST.prims[data.geo.prim].label : T.label)) };
  if (opt.pos) o.position.fromArray(opt.pos);
  (opt.parent || root).add(o);
  ST.emit('added', o);
  return o;
};
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function uniqueName(base) {
  const names = new Set(ST.objects().map(o => o.userData.st.name));
  if (!names.has(base)) return base;
  for (let i = 1; ; i++) { const n = base + '.' + String(i).padStart(3, '0'); if (!names.has(n)) return n; }
}
ST.uniqueName = uniqueName;
ST.removeObject = o => {
  if (!o) return; if (ST.sel === o || (ST.sel && isDesc(ST.sel, o))) ST.select(null);
  o.parent && o.parent.remove(o);
  o.traverse(c => { if (c.geometry && !c.userData.sharedGeo) c.geometry.dispose(); });
  ST.emit('removed', o);
};
function isDesc(a, b) { for (let p = a; p; p = p.parent) if (p === b) return true; return false; }

/* ---------- selection ---------- */
let selBox = null;
ST.sel = null;
ST.select = function (o) {
  if (o && !o.userData.st) o = null;
  ST.sel = o;
  if (selBox) { helpers.remove(selBox); selBox.geometry.dispose(); selBox = null; }
  if (o) { selBox = new THREE.BoxHelper(o, 0xff8a3d); selBox.material.depthTest = false; selBox.material.transparent = true; selBox.material.opacity = 0.85; helpers.add(selBox); }
  attachGizmo();
  ST.emit('select', o);
  refreshTabs(); dirty = true;
};
function attachGizmo() {
  if (ST.mode !== 'object') return; // edit/sculpt modes manage the gizmo themselves
  const o = ST.sel;
  if (o && ST.tool !== 'select' && ST.mode === 'object') { gizmo.attach(o); gizmo.setMode(ST.tool); } else gizmo.detach();
}
ST.attachGizmo = attachGizmo;
ST.tool = 'select';
ST.setTool = t => {
  ST.tool = t; document.querySelectorAll('#rail [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  attachGizmo(); ST.emit('tool', t); hud();
};

/* ---------- picking ---------- */
const ray = ST.ray = new THREE.Raycaster();
ST.ndc = (cx, cy) => { const r = canvas.getBoundingClientRect(); return new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); };
function visibleChain(o) { for (let p = o; p && p !== root; p = p.parent) { if (!p.visible && !(p.userData.helper && helpers.visible)) return false; } return true; }
ST.pick = function (cx, cy) {
  ray.setFromCamera(ST.ndc(cx, cy), ST.activeCamera());
  ray.params.Line.threshold = 0.05; ray.params.Points.threshold = 0.1;
  const hits = ray.intersectObject(root, true);
  for (const h of hits) {
    let o = h.object;
    if (o.isLine || o.isLineSegments) continue;
    if (o.userData.noPick) continue;
    if (!o.userData.proxy && !visibleChain(o)) continue;
    while (o && !o.userData.st) o = o.parent;
    if (o && (o.visible || h.object.userData.proxy)) { h.st = o; return h; }
  }
  return null;
};

/* pointer routing: modes may take a gesture (sculpt, edit select) */
let pdown = null, lastTap = 0, pointers = new Map();
const vpw = $('vpw');
vpw.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, e);
  const md = ST.modes[ST.mode];
  if (pointers.size === 1) {
    pdown = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, taken: false };
    let onGizmo = false;
    if (gizmo.object) { const n = ST.ndc(e.clientX, e.clientY); gizmo.camera = ST.activeCamera(); gizmo.pointerHover({ x: n.x, y: n.y, button: 0 }); onGizmo = gizmo.axis !== null; }
    if (md && md.down && !gizmo.dragging && !onGizmo) {
      if (md.down(e) === true) { pdown.taken = true; e.stopImmediatePropagation(); controls.enabled = false; try { vpw.setPointerCapture(e.pointerId); } catch (_) {} }
    }
  } else if (pdown && pdown.taken) { md && md.cancel && md.cancel(); pdown.taken = false; controls.enabled = true; }
}, true);
vpw.addEventListener('pointermove', e => {
  if (pdown && pdown.taken && e.pointerId === pdown.id) { const md = ST.modes[ST.mode]; md && md.move && md.move(e); e.stopImmediatePropagation(); dirty = true; }
}, true);
function pup(e) {
  pointers.delete(e.pointerId);
  if (!pdown || e.pointerId !== pdown.id) return;
  const md = ST.modes[ST.mode];
  if (pdown.taken) { md && md.up && md.up(e); controls.enabled = true; pdown = null; e.stopImmediatePropagation(); dirty = true; return; }
  const moved = Math.hypot(e.clientX - pdown.x, e.clientY - pdown.y), dt = performance.now() - pdown.t;
  pdown = null;
  if (e.type === 'pointercancel' || moved > 8 || dt > 450 || gizmo.dragging) return;
  const now = performance.now();
  if (now - lastTap < 320) { lastTap = 0; ST.focus(); return; }
  lastTap = now;
  if (md && md.tap && md.tap(e) === true) return;
  const h = ST.pick(e.clientX, e.clientY);
  ST.select(h ? h.st : null);
}
vpw.addEventListener('pointerup', pup, true);
vpw.addEventListener('pointercancel', pup, true);

ST.focus = function (o) {
  o = o || ST.sel;
  const box = new THREE.Box3();
  if (o) box.setFromObject(o); else root.children.forEach(c => box.expandByObject(c));
  if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1.5, 1));
  const c = box.getCenter(new THREE.Vector3()), r = Math.max(0.3, box.getSize(new THREE.Vector3()).length() * 0.5);
  const dir = vcam.position.clone().sub(controls.target).normalize();
  controls.target.copy(c); vcam.position.copy(c).addScaledVector(dir, r / Math.sin(THREE.MathUtils.degToRad(vcam.fov / 2)) * 1.05);
  ST.lookCam = null; updViewBtns(); controls.update(); dirty = true;
};
ST.view = function (v) {
  if (v === 'cam') {
    const cams = ST.objects().filter(o => o.isPerspectiveCamera);
    const c = ST.renderCam && ST.renderCam() || cams[0];
    if (!c) { ST.toast('Add a camera first (＋ → Camera)'); return; }
    ST.lookCam = ST.lookCam ? null : c; updViewBtns(); resize(); dirty = true; return;
  }
  ST.lookCam = null; updViewBtns();
  const t = controls.target, d = vcam.position.distanceTo(t);
  const off = { front: [0, 0, 1], side: [1, 0, 0], top: [0, 1, 0.0001] }[v];
  vcam.position.set(t.x + off[0] * d, t.y + off[1] * d, t.z + off[2] * d); controls.update(); dirty = true;
};
function updViewBtns() { const b = document.querySelector('[data-view="cam"]'); b.classList.toggle('on', !!ST.lookCam); }

/* ---------- serialisation ---------- */
function saveObj(o) {
  const s = o.userData.st, p = ST.stParent(o);
  return { id: s.id, type: s.type, name: s.name, parent: p ? p.userData.st.id : null, p: o.position.toArray().map(r4), r: [o.rotation.x, o.rotation.y, o.rotation.z].map(r4), ro: o.rotation.order, s: o.scale.toArray().map(r4), vis: o.visible || !!o.userData.physHidden, cs: o.castShadow, rs: o.receiveShadow, x: s.x, d: ST.types[s.type].save(o) };
}
function r4(v) { return Math.round(v * 1e5) / 1e5; }
ST.serialize = function () {
  const P = { studio: 1, name: $('pname').value || 'Untitled', fps: ST.fps, frameStart: ST.frameStart, frameEnd: ST.frameEnd, time: ST.time, world: Object.assign({}, ST.world), objects: [], view: { cam: vcam.position.toArray(), tgt: controls.target.toArray() }, sel: ST.sel ? ST.sel.userData.st.id : null };
  ST.objects().forEach(o => P.objects.push(saveObj(o)));
  ST.emit('save', P);
  return P;
};
ST.loading = 0;
ST.deserialize = async function (P, keepView) {
  ST.loading++;
  try {
    ST.select(null);
    [...root.children].forEach(c => ST.removeObject(c));
    ST.emit('beforeLoad', P);
    $('pname').value = P.name || 'Untitled';
    ST.fps = P.fps || 30; ST.frameStart = P.frameStart || 0; ST.frameEnd = P.frameEnd ?? 120;
    ST.world = Object.assign({ bg: '#2b2f37', envInt: 0.45 }, P.world || {});
    applyWorld();
    const made = {};
    const list = (P.objects || []).slice();
    // create parents first
    let guard = 0;
    while (list.length && guard++ < 1000) {
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        if (d.parent && !made[d.parent] && list.some(x => x.id === d.parent)) continue;
        list.splice(i--, 1);
        if (!ST.types[d.type]) continue;
        let o;
        try { o = ST.types[d.type].create(d.d || {}); } catch (e) { console.warn('create failed', d, e); continue; }
        if (o && o.then) o = await o;
        o.userData.st = { id: d.id, type: d.type, name: d.name, x: d.x };
        o.position.fromArray(d.p); o.rotation.set(d.r[0], d.r[1], d.r[2], d.ro || 'XYZ'); o.scale.fromArray(d.s);
        o.visible = d.vis !== false; if (d.cs !== undefined) o.castShadow = d.cs; if (d.rs !== undefined) o.receiveShadow = d.rs;
        (made[d.parent] || root).add(o); made[d.id] = o;
        ST.emit('added', o, true);
      }
    }
    if (!keepView && P.view) { vcam.position.fromArray(P.view.cam); controls.target.fromArray(P.view.tgt); controls.update(); }
    ST.emit('load', P);
    ST.setTime(P.time || 0);
    ST.select(P.sel ? ST.byId(P.sel) : null);
  } finally { ST.loading--; }
  dirty = true;
};
function applyWorld() { scene.background = new THREE.Color(ST.world.bg); scene.environmentIntensity = ST.world.envInt; ST.emit('world', ST.world); dirty = true; }
ST.applyWorld = applyWorld;

/* ---------- undo / redo ---------- */
const undo = { stack: [], i: -1, max: 60 };
ST.commit = function (label) {
  if (ST.loading) return;
  const s = JSON.stringify(ST.serialize());
  if (undo.i >= 0 && undo.stack[undo.i].s === s) return;
  undo.stack.length = undo.i + 1;
  undo.stack.push({ s, label: label || 'Change' });
  if (undo.stack.length > undo.max) undo.stack.shift();
  undo.i = undo.stack.length - 1;
  updUndo(); autosave(); ST.emit('changed', label);
};
async function goUndo(d) {
  const j = undo.i + d; if (j < 0 || j >= undo.stack.length) return;
  const label = d < 0 ? undo.stack[undo.i].label : undo.stack[j].label;
  undo.i = j; await ST.deserialize(JSON.parse(undo.stack[j].s), true);
  updUndo(); autosave(); ST.toast((d < 0 ? 'Undo: ' : 'Redo: ') + label, 1200);
}
ST.undo = () => goUndo(-1); ST.redo = () => goUndo(1);
ST.resetUndo = () => { undo.stack = []; undo.i = -1; ST.commit('Open'); };
function updUndo() { $('bundo').disabled = undo.i <= 0; $('bredo').disabled = undo.i >= undo.stack.length - 1; }

/* ---------- storage: drafts + assets in IndexedDB ---------- */
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open('mmstudio', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('drafts', { keyPath: 'id' }); d.createObjectStore('assets', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); });
}
ST.idb = { put: (s, v) => tx(s, 'readwrite', o => o.put(v)), get: (s, k) => tx(s, 'readonly', o => o.get(k)), del: (s, k) => tx(s, 'readwrite', o => o.delete(k)), all: (s) => tx(s, 'readonly', o => o.getAll()) };
/* assets: binary files (models, textures, HDRI, audio) referenced by id from the project */
const assetMem = new Map();
ST.assets = {
  async put(blob, meta) { const id = (meta && meta.id) || ('a' + ST.uid()); const rec = Object.assign({ id, blob, name: blob.name || '', mime: blob.type || '' }, meta || {}); assetMem.set(id, rec); try { await ST.idb.put('assets', rec); } catch (e) { console.warn('asset store', e); } return id; },
  async get(id) { if (assetMem.has(id)) return assetMem.get(id); const r = await ST.idb.get('assets', id).catch(() => null); if (r) assetMem.set(id, r); return r; },
  used(P) { const ids = new Set(); JSON.stringify(P, (k, v) => { if (typeof v === 'string' && /^a[a-z0-9]{6,}$/.test(v) && (k === 'asset' || k.endsWith('Asset') || k === 'map' || k.endsWith('Map') || k === 'hdri' || k === 'audio' || k === 'lut')) ids.add(v); return v; }); return [...ids]; }
};
let draftId = localStorage.getItem('mmstudio.last') || null, saveT = 0;
function autosave() { clearTimeout(saveT); saveT = setTimeout(saveDraft, 1200); }
async function thumb() {
  try { renderNow(); const c = document.createElement('canvas'); c.width = 160; c.height = 100; const g = c.getContext('2d'); const s = renderer.domElement; const k = Math.max(160 / s.width, 100 / s.height); g.drawImage(s, (160 - s.width * k) / 2, (100 - s.height * k) / 2, s.width * k, s.height * k); return c.toDataURL('image/jpeg', 0.7); } catch (e) { return ''; }
}
async function saveDraft() {
  if (ST.loading) return;
  if (!draftId) { draftId = 'd' + ST.uid(); localStorage.setItem('mmstudio.last', draftId); }
  const P = ST.serialize();
  try { await ST.idb.put('drafts', { id: draftId, name: P.name, updated: Date.now(), json: JSON.stringify(P), thumb: await thumb() }); } catch (e) { console.warn('draft save', e); }
}
ST.saveDraft = saveDraft;
ST.newProject = async function (empty) {
  if (draftId) await saveDraft();
  draftId = 'd' + ST.uid(); localStorage.setItem('mmstudio.last', draftId);
  await ST.deserialize(defaultProject(empty));
  ST.resetUndo(); ST.focus(); saveDraft();
};
ST.openDraft = async function (id) {
  const r = await ST.idb.get('drafts', id); if (!r) return false;
  if (draftId && draftId !== id) await saveDraft();
  draftId = id; localStorage.setItem('mmstudio.last', id);
  await ST.deserialize(JSON.parse(r.json)); ST.resetUndo(); return true;
};
ST.lookRot = function (pos, tgt) { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...pos), new THREE.Vector3(...tgt), new THREE.Vector3(0, 1, 0)); const e = new THREE.Euler().setFromRotationMatrix(m); return [e.x, e.y, e.z].map(r4); };
function defaultProject(empty) {
  const P = { studio: 1, name: 'Untitled', fps: 30, frameStart: 0, frameEnd: 120, world: { bg: '#2b2f37', envInt: 0.45 }, objects: [] };
  if (empty) return P;
  const id = () => ST.uid();
  P.objects.push({ id: id(), type: 'mesh', name: 'Cube', p: [0, 0.5, 0], r: [0, 0, 0], s: [1, 1, 1], d: { geo: { prim: 'cube', p: {} }, mat: { color: '#d9d9d9', roughness: 0.45 } } });
  P.objects.push({ id: id(), type: 'mesh', name: 'Ground', p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], d: { geo: { prim: 'plane', p: { w: 30, d: 30 } }, mat: { color: '#55585e', roughness: 0.85 } } });
  P.objects.push({ id: id(), type: 'light', name: 'Sun', p: [4, 7, 3], r: ST.lookRot([4, 7, 3], [0, 0, 0]), s: [1, 1, 1], d: { kind: 'sun', intensity: 2.2, color: '#fff4e0', shadow: true, soft: 3 } });
  P.objects.push({ id: id(), type: 'camera', name: 'Camera', p: [5.5, 2.6, 6.5], r: ST.lookRot([5.5, 2.6, 6.5], [0, 0.6, 0]), s: [1, 1, 1], d: { fov: 40 } });
  return P;
}
/* file export / import (assets inlined) */
ST.exportFile = async function () {
  const P = ST.serialize(), out = { mmstudio: 1, project: P, assets: {} };
  for (const id of ST.assets.used(P)) { const a = await ST.assets.get(id); if (a) out.assets[id] = { name: a.name, mime: a.mime, kind: a.kind, b64: await ST.b64.enc(a.blob) }; }
  ST.download(new Blob([JSON.stringify(out)], { type: 'application/json' }), (P.name || 'studio').replace(/[^\w\- ]+/g, '') + '.mmstudio.json');
};
ST.importFile = async function (f) {
  try {
    const j = JSON.parse(await f.text()); if (!j.mmstudio || !j.project) throw new Error('Not a Studio project file');
    for (const id in j.assets) { const a = j.assets[id]; const b = ST.b64.dec(a.b64, a.mime); await ST.assets.put(b, { id, name: a.name, mime: a.mime, kind: a.kind }); }
    if (draftId) await saveDraft();
    draftId = 'd' + ST.uid(); localStorage.setItem('mmstudio.last', draftId);
    await ST.deserialize(j.project); ST.resetUndo(); saveDraft(); ST.toast('Opened ' + (j.project.name || 'project'));
  } catch (e) { ST.toast('Could not open: ' + e.message, 3500); }
};

/* ---------- UI widgets for panels ---------- */
ST.ui = {
  sec(parent, title, shut, key) {
    key = key || title; const s = el('div', { class: 'sec' + ((secState[key] ?? shut) ? ' shut' : '') }); const bd = el('div', { class: 'bd' });
    const h = el('h4', { text: title, onclick: () => { s.classList.toggle('shut'); secState[key] = s.classList.contains('shut'); } });
    s.append(h, bd); parent.append(s); return bd;
  },
  row(parent, label, kids) { const r = el('div', { class: 'row' }, [label != null ? el('label', { text: label, title: label }) : null].concat(kids || [])); parent.append(r); return r; },
  num(parent, label, get, set, o) {
    o = o || {}; const inp = numInput(get, set, o); ST.ui.row(parent, label, [inp]); return inp;
  },
  vec(parent, label, get, set, o) {
    const ins = [0, 1, 2].map(i => numInput(() => get()[i], v => { const a = get().slice(); a[i] = v; set(a); }, Object.assign({ cls: 'xyz'[i] }, o)));
    ST.ui.row(parent, label, ins); return ins;
  },
  range(parent, label, get, set, o) {
    o = o || {}; const val = el('span', { class: 'val' });
    const r = el('input', { type: 'range', min: o.min ?? 0, max: o.max ?? 1, step: o.step ?? 0.01 });
    const show = () => { const v = get(); r.value = v; val.textContent = fmt(v, o.dp ?? 2); };
    r.addEventListener('input', () => { set(+r.value); val.textContent = fmt(+r.value, o.dp ?? 2); ST.dirty(); });
    r.addEventListener('change', () => ST.commit(label));
    show(); ST._syncs.push(show); ST.ui.row(parent, label, [r, val]); return r;
  },
  color(parent, label, get, set) {
    const c = el('input', { type: 'color' }); const show = () => { c.value = get(); };
    c.addEventListener('input', () => { set(c.value); ST.dirty(); }); c.addEventListener('change', () => ST.commit(label));
    show(); ST._syncs.push(show); ST.ui.row(parent, label, [c, el('span', { class: 'grow' })]); return c;
  },
  check(parent, label, get, set) {
    const c = el('input', { type: 'checkbox' }); const show = () => { c.checked = !!get(); };
    c.addEventListener('change', () => { set(c.checked); ST.dirty(); ST.commit(label); });
    show(); ST._syncs.push(show); ST.ui.row(parent, label, [c, el('span', { class: 'grow' })]); return c;
  },
  select(parent, label, opts, get, set) {
    const s = el('select'); opts.forEach(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; s.append(el('option', { value: v, text: t })); });
    const show = () => { s.value = get(); };
    s.addEventListener('change', () => { set(s.value); ST.dirty(); ST.commit(label); });
    show(); ST._syncs.push(show); ST.ui.row(parent, label, [s]); return s;
  },
  text(parent, label, get, set) {
    const t = el('input', { type: 'text', class: 'grow' }); const show = () => { if (document.activeElement !== t) t.value = get(); };
    t.addEventListener('change', () => { set(t.value); ST.commit(label); });
    show(); ST._syncs.push(show); ST.ui.row(parent, label, [t]); return t;
  },
  btn(parent, text, fn, cls) { const b = el('button', { class: 'b sm ' + (cls || ''), text, onclick: fn }); parent.append(b); return b; },
  btns(parent, list) { const r = el('div', { class: 'row', style: 'flex-wrap:wrap' }); list.forEach(([t, f, c]) => r.append(el('button', { class: 'b sm ' + (c || ''), text: t, onclick: f }))); parent.append(r); return r; }
};
const secState = {};
function fmt(v, dp) { return (+v).toFixed(dp).replace(/\.?0+$/, m => m.includes('.') ? '' : m) || '0'; }
function numInput(get, set, o) {
  o = o || {}; const i = el('input', { class: 'num ' + (o.cls || ''), inputmode: 'decimal' });
  const step = o.step || 0.01, dp = o.dp ?? (step >= 1 ? 0 : step >= 0.1 ? 2 : 3);
  const show = () => { if (document.activeElement !== i) i.value = fmt(get(), dp); };
  const clamp = v => Math.min(o.max ?? Infinity, Math.max(o.min ?? -Infinity, v));
  let sx = null, sv = 0, drag = false;
  i.addEventListener('pointerdown', e => { if (document.activeElement === i) return; sx = e.clientX; sv = +get(); drag = false; i.setPointerCapture(e.pointerId); e.preventDefault(); });
  i.addEventListener('pointermove', e => { if (sx == null) return; const dx = e.clientX - sx; if (!drag && Math.abs(dx) > 4) drag = true; if (drag) { set(clamp(sv + Math.round(dx / 3) * step)); i.value = fmt(get(), dp); ST.dirty(); ST.sync(i); } });
  i.addEventListener('pointerup', () => { if (sx == null) return; sx = null; if (drag) ST.commit(o.label || 'Value'); else { i.focus(); i.select(); } });
  i.addEventListener('change', () => { const v = parseFloat(i.value); if (!isNaN(v)) { set(clamp(v)); ST.dirty(); ST.commit(o.label || 'Value'); } show(); ST.sync(i); });
  i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); });
  show(); ST._syncs.push(show); return i;
}
ST.sync = function () { ST._syncs.forEach(f => { try { f(); } catch (e) {} }); if (selBox) selBox.update(); };

/* ---------- bottom sheet / tabs ---------- */
let curTab = 'outliner';
ST.addTab = function (id, label, build, order) { ST.tabs.push({ id, label, build, order: order ?? ST.tabs.length * 10 }); ST.tabs.sort((a, b) => a.order - b.order); drawTabs(); };
function drawTabs() {
  const t = $('tabs'); t.innerHTML = '';
  ST.tabs.forEach(tb => t.append(el('button', { class: 'b' + (tb.id === curTab ? ' on' : ''), text: tb.label, role: 'tab', 'data-tab': tb.id, onclick: () => ST.showTab(tb.id) })));
}
ST.showTab = function (id) { curTab = id; drawTabs(); refreshTabs(); const sh = $('sheet'); if (sh.offsetHeight < 80 && innerWidth < 900) sh.style.height = '42vh'; };
ST.curTab = () => curTab;
function refreshTabs() {
  const p = $('pane'), st = p.scrollTop; p.innerHTML = ''; ST._syncs = [];
  const tb = ST.tabs.find(t => t.id === curTab) || ST.tabs[0]; if (tb) tb.build(p);
  p.scrollTop = st;
}
ST.refresh = refreshTabs;
(function sheetDrag() {
  const g = $('grab'), sh = $('sheet'); let sy = 0, sh0 = 0;
  g.addEventListener('pointerdown', e => { sy = e.clientY; sh0 = sh.offsetHeight; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (!g.hasPointerCapture(e.pointerId)) return; sh.style.height = Math.max(46, Math.min(innerHeight * 0.85, sh0 + sy - e.clientY)) + 'px'; });
  g.addEventListener('pointerup', e => { if (Math.abs(e.clientY - sy) < 5) sh.style.height = sh.offsetHeight > 80 ? '46px' : '42vh'; });
})();

/* Outliner */
ST.addTab('outliner', 'Outliner', function (p) {
  const ul = el('ul', { class: 'ol' });
  const walk = (parent, depth) => parent.children.forEach(o => {
    if (o.userData.st) {
      const s = o.userData.st, T = ST.types[s.type];
      const eye = el('button', { class: 'b sm', text: o.visible ? '👁' : '—', title: 'Show/hide', onclick: ev => { ev.stopPropagation(); o.visible = !o.visible; ST.commit('Visibility'); refreshTabs(); ST.dirty(); } });
      ul.append(el('li', { class: o === ST.sel ? 'sel' : '', style: 'padding-left:' + (8 + depth * 18) + 'px', onclick: () => ST.select(o), ondblclick: () => ST.focus(o) }, [el('span', { class: 'ty', text: (T.iconOf ? T.iconOf(o) : T.icon) }), el('span', { class: 'nm', text: s.name }), eye]));
      walk(o, depth + 1);
    } else if (!o.userData.helper) walk(o, depth);
  });
  walk(root, 0);
  if (!ul.children.length) p.append(el('p', { class: 'muted', text: 'Empty scene. Tap ＋ to add a cube, sphere, light, camera…' }));
  p.append(ul);
  ST.ui.btns(p, [['＋ Add', () => addMenu()], ['Scene: ' + ST.objects().length + ' objects', () => {}]]);
}, 0);

/* Properties (Object) */
ST.addTab('object', 'Object', function (p) {
  const o = ST.sel;
  if (!o) { p.append(el('p', { class: 'muted', text: 'Select an object in the viewport or the Outliner.' })); return; }
  const s = o.userData.st, T = ST.types[s.type];
  const b = ST.ui.sec(p, (T.iconOf ? T.iconOf(o) : T.icon) + ' ' + T.label);
  ST.ui.text(b, 'Name', () => s.name, v => { s.name = v || s.name; });
  ST.ui.vec(b, 'Location', () => o.position.toArray(), a => o.position.fromArray(a), { step: 0.05, label: 'Move' });
  ST.ui.vec(b, 'Rotation °', () => [o.rotation.x, o.rotation.y, o.rotation.z].map(THREE.MathUtils.radToDeg), a => o.rotation.set(...a.map(THREE.MathUtils.degToRad)), { step: 1, dp: 1, label: 'Rotate' });
  ST.ui.vec(b, 'Scale', () => o.scale.toArray(), a => o.scale.fromArray(a), { step: 0.02, label: 'Scale' });
  ST.ui.check(b, 'Visible', () => o.visible, v => { o.visible = v; });
  if (o.isMesh || s.type === 'model') { ST.ui.check(b, 'Cast shadow', () => o.castShadow, v => { o.castShadow = v; o.traverse(c => { if (c.isMesh) c.castShadow = v; }); }); ST.ui.check(b, 'Receive shadow', () => o.receiveShadow, v => { o.receiveShadow = v; o.traverse(c => { if (c.isMesh) c.receiveShadow = v; }); }); }
  const par = ST.objects().filter(x => x !== o && !isDesc(x, o));
  ST.ui.select(b, 'Parent', [['', '— none —']].concat(par.map(x => [x.userData.st.id, x.userData.st.name])), () => { const pp = ST.stParent(o); return pp ? pp.userData.st.id : ''; }, v => { const np = v ? ST.byId(v) : root; np.attach(o); });
  if (s.type === 'light') lightProps(p, o);
  if (s.type === 'camera') camProps(p, o);
  if (o.isMesh && s.type === 'mesh') meshProps(p, o);
  ST.emit('objectPanel', p, o);
}, 10);

function lightProps(p, o) {
  const d = o.userData.d, b = ST.ui.sec(p, 'Light'), up = () => ST.types.light.update(o);
  ST.ui.select(b, 'Type', [['point', 'Point'], ['spot', 'Spot'], ['sun', 'Sun'], ['hemi', 'Sky (hemi)']].concat(ST.extraLightKinds || []), () => d.kind, v => {
    const nd = Object.assign({}, d, ST.lightDefaults[v] || {}, { kind: v });
    replaceObj(o, 'light', nd);
  });
  ST.ui.color(b, 'Colour', () => d.color, v => { d.color = v; up(); });
  ST.ui.range(b, 'Power', () => d.intensity, v => { d.intensity = v; up(); }, { min: 0, max: d.kind === 'sun' ? 20 : d.kind === 'hemi' ? 5 : 500, step: 0.1, dp: 1 });
  if (d.kind === 'point' || d.kind === 'spot') ST.ui.range(b, 'Range (0=∞)', () => d.distance || 0, v => { d.distance = v; up(); }, { min: 0, max: 60, step: 0.5, dp: 1 });
  if (d.kind === 'spot') { ST.ui.range(b, 'Cone °', () => d.angle, v => { d.angle = v; up(); }, { min: 1, max: 89, step: 1, dp: 0 }); ST.ui.range(b, 'Edge soft', () => d.penumbra, v => { d.penumbra = v; up(); }, { min: 0, max: 1 }); }
  if (d.kind === 'hemi') ST.ui.color(b, 'Ground', () => d.ground, v => { d.ground = v; up(); });
  if (d.kind !== 'hemi' && o.shadow) { ST.ui.check(b, 'Shadows', () => d.shadow, v => { d.shadow = v; up(); }); ST.ui.range(b, 'Shadow soft', () => d.soft, v => { d.soft = v; up(); }, { min: 0, max: 12, step: 0.5, dp: 1 }); }
  ST.emit('lightPanel', b, o);
}
function camProps(p, o) {
  const d = o.userData.d, b = ST.ui.sec(p, 'Camera'), up = () => ST.types.camera.update(o);
  ST.ui.range(b, 'Field of view', () => d.fov, v => { d.fov = v; up(); }, { min: 8, max: 120, step: 1, dp: 0 });
  ST.ui.range(b, 'Focal mm', () => +(18 / Math.tan(THREE.MathUtils.degToRad(d.fov / 2))).toFixed(0), v => { d.fov = THREE.MathUtils.radToDeg(2 * Math.atan(18 / v)); up(); }, { min: 12, max: 200, step: 1, dp: 0 });
  ST.ui.btns(b, [['🎥 Look through', () => { ST.lookCam = o; updViewBtns(); resize(); ST.dirty(); }], ['Camera = view', () => { o.position.copy(vcam.position); o.quaternion.copy(vcam.quaternion); ST.commit('Camera to view'); ST.sync(); }]]);
  ST.emit('camPanel', b, o);
}
function meshProps(p, o) {
  const g = o.userData.geo;
  if (g && g.prim && ST.prims[g.prim]) {
    const b = ST.ui.sec(p, ST.prims[g.prim].label + ' shape');
    const P = Object.assign({}, ST.prims[g.prim].p, g.p);
    Object.keys(ST.prims[g.prim].p).forEach(k => {
      const isInt = k === 'seg' || k === 'detail';
      ST.ui.num(b, { w: 'Width', h: 'Height', d: 'Depth', r: 'Radius', seg: 'Segments', detail: 'Detail', tube: 'Tube' }[k] || k, () => P[k], v => { P[k] = isInt ? Math.max(k === 'detail' ? 0 : 1, Math.min(k === 'detail' ? 5 : 128, Math.round(v))) : Math.max(0.001, v); g.p = Object.assign({}, P); if (ST.meshRebuild) ST.meshRebuild(o); else { o.geometry.dispose(); o.geometry = ST.geoFrom(g); ST.emit('geoChanged', o); } }, { step: isInt ? 1 : 0.05, label: 'Shape' });
    });
  }
  const m = o.material, d = m.userData.d, b = ST.ui.sec(p, 'Material (quick)'), ap = () => ST.mat.apply(m, d);
  ST.ui.color(b, 'Base colour', () => d.color, v => { d.color = v; ap(); });
  ST.ui.range(b, 'Metallic', () => d.metalness, v => { d.metalness = v; ap(); });
  ST.ui.range(b, 'Roughness', () => d.roughness, v => { d.roughness = v; ap(); });
  ST.ui.check(b, 'Flat shading', () => d.flat, v => { d.flat = v; ap(); });
}
function replaceObj(o, type, data) {
  const s = o.userData.st, par = o.parent, n = ST.types[type].create(data);
  n.userData.st = s; n.position.copy(o.position); n.quaternion.copy(o.quaternion); n.scale.copy(o.scale); n.visible = o.visible;
  [...o.children].filter(c => c.userData.st).forEach(c => n.add(c));
  par.remove(o); par.add(n); ST.emit('added', n, true); ST.select(n); ST.commit('Change type');
}
ST.replaceObj = replaceObj;

/* Add menu */
ST.addItems = [
  ['Mesh', Object.keys(ST.prims).map(k => [ST.prims[k].label, () => ST.addObject('mesh', { geo: { prim: k, p: {} }, mat: {} })])],
  ['Light', [['Point', 'point'], ['Spot', 'spot'], ['Sun', 'sun'], ['Sky light', 'hemi']].map(([t, k]) => [t, () => ST.addObject('light', { kind: k })])],
  ['Other', [['Camera', () => ST.addObject('camera', {})], ['Empty', () => ST.addObject('empty', {})]]]
];
function addMenu() {
  ST.modal('Add', (box, close) => {
    ST.addItems.forEach(([title, items]) => {
      box.append(el('h4', { class: 'muted', text: title, style: 'margin:10px 0 6px' }));
      const g = el('div', { class: 'grid' });
      items.forEach(([t, f]) => g.append(el('button', { class: 'b', text: t, onclick: async () => {
        close(); await ST.runAdd(t, f);
      } })));
      box.append(g);
    });
  });
}
ST.runAdd = async function (t, f) {
        let o = f(); if (o && o.then) o = await o; if (!o) return null;
        if (o.userData && o.userData.st) { const t2 = controls.target; if (!o.userData.keepPos && o.position.lengthSq() === 0) { o.position.set(t2.x, o.isLight ? Math.max(t2.y, 0) + 3 : (o.isMesh ? 0.5 : 0), t2.z); if (o.isMesh && o.userData.geo && o.userData.geo.prim === 'plane') o.position.y = 0; } if (o.isLight && !o.isPointLight) o.lookAt(t2); ST.select(o); ST.commit('Add ' + t); }
        return o;
};
ST.addMenu = addMenu;

ST.duplicate = async function () {
  const o = ST.sel; if (!o) return;
  const P = { objects: [] }; o.traverse(c => { if (c.userData.st) P.objects.push(saveObj(c)); });
  const map = {}; P.objects.forEach(d => { map[d.id] = ST.uid(); });
  const made = {};
  for (let i = 0; i < P.objects.length; i++) {
    const d = P.objects[i];
    let n = ST.types[d.type].create(JSON.parse(JSON.stringify(d.d))); if (n && n.then) n = await n;
    n.userData.st = { id: map[d.id], type: d.type, name: i === 0 ? uniqueName(d.name.replace(/\.\d{3}$/, '')) : d.name, x: d.x };
    n.position.fromArray(d.p); n.rotation.set(...d.r); n.scale.fromArray(d.s); n.visible = d.vis;
    (i === 0 ? o.parent : made[d.parent]).add(n); made[d.id] = n; ST.emit('added', n, true); ST.emit('duplicated', n, d.id);
  }
  const n = made[P.objects[0].id]; ST.select(n); if (ST.tool === 'select') ST.setTool('translate'); ST.commit('Duplicate'); ST.toast('Duplicated - drag the arrows to move it');
};

/* ---------- menu ---------- */
ST.menuItems = [];
ST.fileMenu = () => fileMenu(); ST.draftsDlg = () => draftsDlg(); ST.saveDraft = () => saveDraft();
function fileMenu() {
  ST.modal('Studio', (box, close) => {
    const g = el('div', { class: 'grid' });
    const it = [
      ['🆕 New scene', () => { close(); ST.newProject(); }],
      ['📄 New empty', () => { close(); ST.newProject(true); }],
      ['🗂 Drafts', () => { close(); draftsDlg(); }],
      ['💾 Save draft', async () => { await saveDraft(); close(); ST.toast('Saved in Drafts'); }],
      ['⬇️ Export project file', async () => { close(); ST.busy(true, 'Preparing file…'); try { await ST.exportFile(); } finally { ST.busy(false); } }],
      ['⬆️ Open project file', async () => { close(); const f = await ST.pickFile('.json,application/json'); if (f) ST.importFile(f); }]
    ].concat(ST.menuItems.map(([t, f]) => [t, () => { close(); f(); }]));
    it.forEach(([t, f]) => g.append(el('button', { class: 'b', text: t, onclick: f })));
    box.append(g);
    box.append(el('p', { class: 'muted', text: 'Gestures: 1 finger = orbit, 2 fingers = zoom + pan (or ✋ Pan for 1-finger pan), double-tap = focus. Projects auto-save to Drafts on this device.' }));
  });
}
async function draftsDlg() {
  const list = (await ST.idb.all('drafts').catch(() => [])).sort((a, b) => b.updated - a.updated);
  ST.modal('Studio drafts', (box, close) => {
    if (!list.length) box.append(el('p', { class: 'muted', text: 'No drafts yet.' }));
    list.forEach(r => box.append(el('div', { class: 'dr' }, [el('img', { src: r.thumb || '', alt: '' }), el('div', { class: 'grow' }, [el('div', { text: r.name + (r.id === draftId ? ' (open)' : '') }), el('div', { class: 'muted', text: new Date(r.updated).toLocaleString() })]),
      el('button', { class: 'b sm pri', text: 'Open', onclick: async () => { close(); ST.busy(true, 'Opening…'); try { await ST.openDraft(r.id); ST.toast('Opened ' + r.name); } finally { ST.busy(false); } } }),
      el('button', { class: 'b sm dan', text: '🗑', onclick: async () => { if (!confirm('Delete draft "' + r.name + '"?')) return; await ST.idb.del('drafts', r.id); if (r.id === draftId) { draftId = null; localStorage.removeItem('mmstudio.last'); } close(); draftsDlg(); } })])));
  });
}

/* ---------- mode / shading ---------- */
ST.mode = 'object';
ST.addMode = function (id, label, m) { ST.modes[id] = m; $('bmode').append(el('option', { value: id, text: label })); };
ST.setMode = function (id) {
  if (id === ST.mode) return;
  const old = ST.modes[ST.mode];
  if (old && old.exit) old.exit();
  const nm = ST.modes[id];
  if (nm && nm.canEnter && !nm.canEnter()) { $('bmode').value = ST.mode; return; }
  ST.mode = id; $('bmode').value = id;
  if (nm && nm.enter) nm.enter();
  attachGizmo(); refreshTabs(); hud(); ST.emit('mode', id); dirty = true;
};
$('bmode').addEventListener('change', e => ST.setMode(e.target.value));
ST.shadings = ['Solid', 'Wire'];
ST.shading = 'Solid';
$('bshade').addEventListener('click', () => { const i = ST.shadings.indexOf(ST.shading); ST.setShading(ST.shadings[(i + 1) % ST.shadings.length]); });
ST.setShading = s => { ST.shading = s; $('bshade').textContent = s; ST.emit('shading', s); dirty = true; };

/* ---------- toolbar wiring ---------- */
document.querySelectorAll('#rail [data-tool]').forEach(b => b.addEventListener('click', () => ST.setTool(b.dataset.tool)));
$('badd').onclick = addMenu;
$('bdup').onclick = () => ST.duplicate();
$('bdel').onclick = () => { if (ST.mode !== 'object') { ST.emit('deleteInMode'); return; } if (!ST.sel) return ST.toast('Nothing selected'); const n = ST.sel.userData.st.name; ST.removeObject(ST.sel); ST.commit('Delete ' + n); refreshTabs(); };
$('bundo').onclick = () => ST.undo(); $('bredo').onclick = () => ST.redo();
$('bmenu').onclick = fileMenu;
$('bfocus').onclick = () => ST.focus();
$('bpan').onclick = () => { const on = controls.touches.ONE !== THREE.TOUCH.PAN; controls.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; controls.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; $('bpan').classList.toggle('on', on); };
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => ST.view(b.dataset.view));
$('pname').addEventListener('change', () => ST.commit('Rename project'));
$('bclose').onclick = async () => { await saveDraft(); if (window.parent !== window) window.parent.postMessage({ mmstudio: 'close' }, '*'); else location.href = '../'; };
addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? ST.redo() : ST.undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); ST.redo(); return; }
  if (ST.emit('key', e) === true) return;
  if (k === 'g') ST.setTool('translate'); else if (k === 'r') ST.setTool('rotate'); else if (k === 's' && !e.ctrlKey) ST.setTool('scale');
  else if (k === 'escape') ST.setTool('select'); else if (k === 'x' || k === 'delete') $('bdel').click(); else if (k === 'd' && e.shiftKey) ST.duplicate(); else if (k === 'f') ST.focus(); else if (k === 'a' && e.shiftKey) addMenu();
  else if (k === 'tab') { e.preventDefault(); ST.setMode(ST.mode === 'object' && ST.modes.edit ? 'edit' : 'object'); }
});
function hud() {
  const s = ST.sel ? ST.sel.userData.st.name : 'nothing selected';
  const m = ST.modes[ST.mode];
  $('hud').textContent = (m && m.hud ? m.hud() : 'Object mode · ' + s + ' · ' + (ST.tool === 'select' ? 'tap to select' : ST.tool)) + (ST.lookCam ? ' · 🎥 camera view' : '');
}
ST.hud = hud;
ST.on('select', hud);

/* ---------- time (animation/VFX/physics modules hook 'time') ---------- */
ST.setTime = function (t) { ST.time = Math.max(0, t); ST.emit('time', ST.time); ST.sync(); dirty = true; };

/* ---------- render loop ---------- */
function renderNow() {
  const cam = ST.activeCamera();
  const hid = [];
  if (cam !== vcam) { const { w, h } = ST.size(); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.children.forEach(c => { if (c.userData.helper && c.visible) { c.visible = false; hid.push(c); } }); }
  gizmo.camera = cam;
  if (selBox) { selBox.update(); selBox.visible = ST.mode === 'object' && helpers.visible; }
  if (ST.preRender) ST.preRender(cam); // v74: the other cells of the 4-view layout
  if (ST.renderView) ST.renderView(cam); else renderer.render(scene, cam);
  hid.forEach(c => { c.visible = true; });
}
ST.renderNow = renderNow;
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  if (ST.rendering) { lastT = now; return; } // v72: the final render owns the GPU and the timeline
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  ST.emit('tick', dt);
  const moving = controls.update();
  if (dirty || moving || ST.playing || ST.alwaysRender) { dirty = false; renderNow(); }
}

/* ---------- start ---------- */
ST.start = async function () {
  ST.emit('init');
  resize();
  const last = draftId && await ST.idb.get('drafts', draftId).catch(() => null);
  if (last) { try { await ST.deserialize(JSON.parse(last.json)); } catch (e) { console.warn(e); await ST.deserialize(defaultProject()); } }
  else { draftId = null; await ST.deserialize(defaultProject()); }
  ST.resetUndo(); drawTabs(); refreshTabs(); hud();
  requestAnimationFrame(loop);
  ST.ready = true; ST.emit('ready');
};
