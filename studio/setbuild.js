/* Mini Maker Studio - set & building builder + texture paint (v72).
   New shapes (editable in the Object tab like any primitive, saved as {prim, p}): wall with windows and a door,
   floor, stairs, window frame, door, building (storeys with a window texture), city block (grid of buildings in one mesh).
   City block generator: buildings + a street ground plane + glowing window texture for night shots.
   Texture paint mode: paint straight onto a mesh (uses its UVs); the painted image is saved as the material's colour map. */
import ST from './app.js';
const THREE = ST.THREE, el = ST.el;

/* ---------- geometry helpers ---------- */
function merge(geos) { // plain non-indexed merge (position / normal / uv)
  const parts = geos.map(g => g.index ? g.toNonIndexed() : g); let n = 0; parts.forEach(g => { n += g.attributes.position.count; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  parts.forEach(g => { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c; });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  geos.forEach(g => g.dispose()); parts.forEach(g => g.dispose && g.dispose()); return out;
}
function boxAt(w, h, d, x, y, z, uvS) { const g = new THREE.BoxGeometry(w, h, d); if (uvS) scaleBoxUV(g, w, h, d, uvS); g.translate(x, y, z); return g; }
// box UVs in metres / uvS (so a texture repeats by size, not per face); roof and floor faces get u,v near 0.97 (plain wall pixel)
function scaleBoxUV(g, w, h, d, s, roof) {
  const uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (roof && (f === 2 || f === 3)) { uv.setXY(i, 0.97, 0.97); continue; } uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s); }
}
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const R = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));

/* ---------- set pieces as primitives ---------- */
Object.assign(ST.prims, {
  wall: { label: 'Wall', p: { w: 4, h: 2.8, d: 0.2, windows: 1, door: 0, winW: 1.2, winH: 1.2, sill: 0.9 }, make: p => {
    const W = Math.max(0.3, p.w), Hh = Math.max(0.3, p.h), sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, Hh); sh.lineTo(-W / 2, Hh); sh.lineTo(-W / 2, 0);
    const nw = R(p.windows, 0, 12), door = R(p.door, 0, 1), dw = Math.min(1, W * 0.3), dh = Math.min(2.1, Hh - 0.2);
    const slots = nw + door, ww = Math.min(p.winW, W / Math.max(1, slots) - 0.2), wh = Math.min(p.winH, Hh - p.sill - 0.15);
    let k = 0; for (let i = 0; i < slots; i++) {
      const cx = -W / 2 + (i + 0.5) * W / slots, hole = new THREE.Path();
      if (door && i === Math.floor(slots / 2)) { hole.moveTo(cx - dw / 2, 0.001); hole.lineTo(cx - dw / 2, dh); hole.lineTo(cx + dw / 2, dh); hole.lineTo(cx + dw / 2, 0.001); }
      else { if (ww <= 0.1 || wh <= 0.1) continue; k++; hole.moveTo(cx - ww / 2, p.sill); hole.lineTo(cx + ww / 2, p.sill); hole.lineTo(cx + ww / 2, p.sill + wh); hole.lineTo(cx - ww / 2, p.sill + wh); }
      sh.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.02, p.d), bevelEnabled: false, UVGenerator: THREE.ExtrudeGeometry.WorldUVGenerator });
    g.translate(0, -Hh / 2, -p.d / 2); return g;
  } },
  floor: { label: 'Floor', p: { w: 6, d: 6, h: 0.1 }, make: p => { const g = boxAt(p.w, p.h, p.d, 0, 0, 0, 1); return g; } },
  stairs: { label: 'Stairs', p: { w: 1.2, steps: 10, rise: 0.18, run: 0.28 }, make: p => {
    const n = R(p.steps, 1, 60), L = [], tot = n * p.run, H = n * p.rise;
    for (let i = 0; i < n; i++) { const h = (i + 1) * p.rise; L.push(boxAt(p.w, h, p.run, 0, h / 2 - H / 2, -tot / 2 + (i + 0.5) * p.run, 1)); }
    return merge(L);
  } },
  frame: { label: 'Window frame', p: { w: 1.2, h: 1.2, d: 0.12, bar: 0.06, panes: 2 }, make: p => {
    const b = p.bar, L = [boxAt(p.w, b, p.d, 0, p.h / 2 - b / 2, 0), boxAt(p.w, b, p.d, 0, -p.h / 2 + b / 2, 0), boxAt(b, p.h, p.d, -p.w / 2 + b / 2, 0, 0), boxAt(b, p.h, p.d, p.w / 2 - b / 2, 0, 0)];
    const n = R(p.panes, 1, 6); for (let i = 1; i < n; i++) L.push(boxAt(b * 0.7, p.h - 2 * b, p.d * 0.7, -p.w / 2 + i * p.w / n, 0, 0));
    return merge(L);
  } },
  door: { label: 'Door', p: { w: 0.9, h: 2.05, d: 0.05 }, make: p => merge([boxAt(p.w, p.h, p.d, 0, 0, 0), new THREE.SphereGeometry(0.035, 10, 8).translate(p.w * 0.38, -0.05, p.d / 2 + 0.03), new THREE.SphereGeometry(0.035, 10, 8).translate(p.w * 0.38, -0.05, -p.d / 2 - 0.03)]) },
  building: { label: 'Building', p: { w: 10, d: 10, floors: 6, storey: 3 }, make: p => { const h = R(p.floors, 1, 120) * p.storey, g = new THREE.BoxGeometry(p.w, h, p.d); scaleBoxUV(g, p.w, h, p.d, 12, true); return g; } },
  lots: { label: 'Sidewalk lots', p: { rows: 4, cols: 4, lot: 17, street: 7, h: 0.15 }, make: p => {
    const rows = R(p.rows, 1, 12), cols = R(p.cols, 1, 12), cell = p.lot + p.street, L = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) L.push(boxAt(p.lot, p.h, p.lot, (j - (cols - 1) / 2) * cell, p.h / 2, (i - (rows - 1) / 2) * cell, 1));
    return merge(L);
  } },
  city: { label: 'City block', p: { rows: 4, cols: 4, lot: 14, street: 10, maxFloors: 30, seed: 1 }, make: p => {
    const rows = R(p.rows, 1, 12), cols = R(p.cols, 1, 12), r = rng(R(p.seed, 0, 99999)), L = [], cell = p.lot + p.street;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const n = 1 + Math.floor(r() * 3); // 1-3 buildings per lot
      for (let k = 0; k < n; k++) {
        const w = p.lot * (n === 1 ? 0.8 + r() * 0.2 : 0.42 + r() * 0.08), d = p.lot * (0.5 + r() * 0.45), fl = Math.max(2, Math.round(2 + Math.pow(r(), 1.6) * (p.maxFloors - 2))), h = fl * 3;
        const x = (j - (cols - 1) / 2) * cell + (n === 1 ? 0 : (k - (n - 1) / 2) * p.lot * 0.5), z = (i - (rows - 1) / 2) * cell + (r() - 0.5) * (p.lot - d) * 0.5;
        const g = new THREE.BoxGeometry(w, h, d); scaleBoxUV(g, w, h, d, 12, true); g.translate(x, h / 2, z); L.push(g);
        if (r() < 0.35) { const g2 = new THREE.BoxGeometry(w * 0.4, 2.4, d * 0.4); scaleBoxUV(g2, w * 0.4, 2.4, d * 0.4, 12, true); g2.translate(x, h + 1.2, z); L.push(g2); } // rooftop box
      }
    }
    const out = merge(L); return out;
  } }
});
/* window facade textures (made once per project, kept as assets so drafts / project files carry them) */
async function facadeMaps(night) {
  const key = night ? 'facadeNight' : 'facade'; ST.setAssets = ST.setAssets || {};
  if (ST.setAssets[key]) return ST.setAssets[key];
  const mk = glow => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(glow ? 9 : 5); g.fillStyle = glow ? '#000' : '#b9b2a6'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const lit = r() < 0.45; g.fillStyle = glow ? (lit ? ['#ffd27a', '#ffe9b0', '#9fd0ff'][Math.floor(r() * 3)] : '#000') : (lit ? '#3d5368' : '#26323e'); g.fillRect(x * 128 + 22, y * 128 + 26, 84, 78); if (!glow) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x * 128 + 22, y * 128 + 26, 84, 10); } }
    if (!glow) { g.fillStyle = '#9b948a'; for (let y = 0; y < 4; y++) g.fillRect(0, y * 128 + 110, 512, 6); }
    return new Promise(ok => c.toBlob(ok, 'image/png')); };
  const map = await ST.assets.put(await mk(false), { kind: 'texture', name: 'facade.png' });
  const glow = await ST.assets.put(await mk(true), { kind: 'texture', name: 'facade-glow.png' });
  return ST.setAssets[key] = { map, glow };
}
ST.on('save', P => { if (ST.setAssets) P.setAssets = ST.setAssets; });
ST.on('load', P => { ST.setAssets = P.setAssets || {}; });
async function addBuilding(prim, p, night, name) {
  const fm = await facadeMaps();
  const mat = { color: '#ffffff', roughness: 0.75, map: fm.map };
  if (night) Object.assign(mat, { emissiveMap: fm.glow, emissive: '#ffffff', emissiveIntensity: 1.6 });
  return ST.addObject('mesh', { geo: { prim, p: p || {} }, mat }, name ? { name: ST.uniqueName(name) } : undefined);
}
ST.cityBlock = async function (o) {
  o = Object.assign({ rows: 4, cols: 4, seed: Math.floor(Math.random() * 9999), night: false }, o || {});
  const lot = 14, street = 10, cell = lot + street, gw = o.cols * cell + street, gd = o.rows * cell + street;
  const ground = ST.addObject('mesh', { geo: { prim: 'plane', p: { w: gw, d: gd, seg: 1 } }, mat: { color: '#2f3237', roughness: 0.92 } }, { name: ST.uniqueName('Streets') });
  const b = await addBuilding('city', { rows: o.rows, cols: o.cols, lot, street, maxFloors: o.maxFloors || 30, seed: o.seed }, o.night, 'City block');
  const walks = ST.addObject('mesh', { geo: { prim: 'lots', p: { rows: o.rows, cols: o.cols, lot: lot + 3, street: street - 3 } }, mat: { color: '#8d8a84', roughness: 0.9 } }, { name: ST.uniqueName('Sidewalks') });
  [ground, b, walks].forEach(x => { x.userData.keepPos = true; });
  ST.select(b); ST.commit('City block'); ST.refresh(); ST.dirty();
  return b;
};
ST.addItems.push(['Set builder', [
  ['Wall + window', () => ST.addObject('mesh', { geo: { prim: 'wall', p: {} }, mat: { color: '#e8e1d4', roughness: 0.85 } })],
  ['Wall + door', () => ST.addObject('mesh', { geo: { prim: 'wall', p: { windows: 0, door: 1 } }, mat: { color: '#e8e1d4', roughness: 0.85 } })],
  ['Floor', () => ST.addObject('mesh', { geo: { prim: 'floor', p: {} }, mat: { color: '#9c7451', roughness: 0.7 } })],
  ['Stairs', () => ST.addObject('mesh', { geo: { prim: 'stairs', p: {} }, mat: { color: '#bdb6aa', roughness: 0.8 } })],
  ['Window frame', () => ST.addObject('mesh', { geo: { prim: 'frame', p: {} }, mat: { color: '#f4f4f4', roughness: 0.5 } })],
  ['Door', () => ST.addObject('mesh', { geo: { prim: 'door', p: {} }, mat: { color: '#7a4b2a', roughness: 0.6 } })],
  ['Glass pane', () => ST.addObject('mesh', { geo: { prim: 'cube', p: { w: 1.1, h: 1.1, d: 0.02 } }, mat: { color: '#ffffff', roughness: 0.02, transmission: 1, thickness: 0.02, ior: 1.5 } })],
  ['Building', () => addBuilding('building', {})],
  ['Room (4 walls + floor)', () => ST.room()],
  ['🏙 City block (day)', () => { ST.cityBlock({}); return null; }],
  ['🌃 City block (night)', () => { ST.cityBlock({ night: true }); return null; }]
]]);
ST.room = function (w = 6, d = 5, h = 2.8) {
  const fl = ST.addObject('mesh', { geo: { prim: 'floor', p: { w, d, h: 0.1 } }, mat: { color: '#9c7451', roughness: 0.7 } }, { pos: [0, -0.05, 0], name: ST.uniqueName('Room floor') });
  const wall = (p, pos, ry, nm) => { const o = ST.addObject('mesh', { geo: { prim: 'wall', p }, mat: { color: '#e8e1d4', roughness: 0.85 } }, { pos, name: ST.uniqueName(nm) }); o.rotation.y = ry; o.userData.keepPos = true; return o; };
  wall({ w, h, windows: 2 }, [0, h / 2, -d / 2], 0, 'Back wall'); wall({ w: d, h, windows: 1 }, [-w / 2, h / 2, 0], Math.PI / 2, 'Left wall'); wall({ w: d, h, windows: 0, door: 1 }, [w / 2, h / 2, 0], -Math.PI / 2, 'Right wall');
  fl.userData.keepPos = true; ST.commit('Room'); ST.refresh(); return null;
};

/* ---------- texture paint ---------- */
const TP = ST.tpaint = { color: '#d94040', size: 24, opacity: 0.8, res: 1024, obj: null, cv: null, tex: null, stroke: null, eraser: false };
function hitUV(o, cx, cy) { ST.ray.setFromCamera(ST.ndc(cx, cy), ST.activeCamera()); const h = ST.ray.intersectObject(o, false)[0]; return h && h.uv ? h : null; }
function startCanvas(o) {
  const m = o.material, d = m.userData.d || {}, c = document.createElement('canvas'); c.width = c.height = TP.res; const g = c.getContext('2d');
  g.fillStyle = d.color || '#c8c8c8'; g.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.flipY = true;
  TP.cv = c; TP.tex = tex; TP.keep = { map: m.map, color: m.color.getHex() };
  const done = () => { m.map = tex; m.color.set('#ffffff'); m.needsUpdate = true; ST.dirty(); };
  if (d.map) ST.tex(d.map, true).then(t => { const im = t.image; if (im) { g.save(); g.translate(0, 0); g.drawImage(im, 0, 0, c.width, c.height); g.restore(); } tex.needsUpdate = true; done(); }).catch(done); else done();
}
function dab(h) {
  const d = (TP.obj.material.userData.d || {}), rep = d.uv || 1, g = TP.cv.getContext('2d');
  let u = (h.uv.x * rep) % 1, v = (h.uv.y * rep) % 1; if (u < 0) u += 1; if (v < 0) v += 1;
  const x = u * TP.cv.width, y = (1 - v) * TP.cv.height, r = TP.size * TP.cv.width / 1024;
  g.save(); g.globalAlpha = TP.opacity; g.fillStyle = TP.eraser ? (d.color || '#c8c8c8') : TP.color;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, g.fillStyle); gr.addColorStop(0.7, g.fillStyle); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
  [[0, 0], [-TP.cv.width, 0], [TP.cv.width, 0], [0, -TP.cv.height], [0, TP.cv.height]].forEach(([dx, dy]) => { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); });
  g.restore(); TP.tex.needsUpdate = true; ST.dirty();
}
async function savePaint() {
  const o = TP.obj; if (!o || !TP.cv) return;
  const blob = await new Promise(r => TP.cv.toBlob(r, 'image/png')); const d = o.material.userData.d;
  const id = await ST.assets.put(blob, { kind: 'texture', name: 'paint.png' });
  d.map = id; d.color = '#ffffff'; ST.commit('Paint');
}
let bar = null;
function paintBar(show) {
  if (!bar) { bar = el('div', { style: 'position:absolute;left:60px;right:8px;bottom:56px;display:none;flex-wrap:wrap;gap:6px;z-index:4;align-items:center' }); ST.$('vpw').append(bar); }
  bar.innerHTML = ''; bar.style.display = show ? 'flex' : 'none'; if (!show) return;
  const c = el('input', { type: 'color', value: TP.color }); c.oninput = () => { TP.color = c.value; TP.eraser = false; paintBar(true); };
  const s = el('input', { type: 'range', min: 3, max: 120, value: TP.size, style: 'width:90px' }); s.oninput = () => { TP.size = +s.value; };
  const a = el('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: TP.opacity, style: 'width:70px' }); a.oninput = () => { TP.opacity = +a.value; };
  bar.append(c, el('span', { class: 'muted', text: 'Size' }), s, el('span', { class: 'muted', text: 'Opacity' }), a,
    el('button', { class: 'b sm' + (TP.eraser ? ' on' : ''), text: 'Eraser', onclick: () => { TP.eraser = !TP.eraser; paintBar(true); } }),
    el('button', { class: 'b sm pri', text: '✓ Done', onclick: () => ST.setMode('object') }));
}
ST.addMode('paint', 'Texture paint', {
  canEnter() { const o = ST.sel; if (!o || !o.isMesh || o.userData.st.type !== 'mesh' || Array.isArray(o.material)) { ST.toast('Select a Studio mesh first (imported models: Make editable copy)'); return false; } return true; },
  enter() { TP.obj = ST.sel; startCanvas(TP.obj); paintBar(true); ST.toast('Paint on the model with one finger · drag off it to orbit'); },
  exit() { const o = TP.obj; paintBar(false); if (o && TP.cv) { savePaint().then(() => { ST.mat.apply(o.material, o.material.userData.d); ST.refresh(); }); } TP.obj = null; },
  down(e) { if (!TP.obj) return false; const h = hitUV(TP.obj, e.clientX, e.clientY); if (!h) return false; TP.stroke = { x: e.clientX, y: e.clientY }; dab(h); return true; },
  move(e) { if (!TP.stroke) return; const s = TP.stroke, dist = Math.hypot(e.clientX - s.x, e.clientY - s.y), steps = Math.max(1, Math.ceil(dist / Math.max(2, TP.size * 0.25)));
    for (let i = 1; i <= steps; i++) { const h = hitUV(TP.obj, s.x + (e.clientX - s.x) * i / steps, s.y + (e.clientY - s.y) * i / steps); if (h) dab(h); }
    TP.stroke = { x: e.clientX, y: e.clientY }; },
  up() { TP.stroke = null; },
  cancel() { TP.stroke = null; },
  tap() { return true; },
  hud() { return 'Texture paint · ' + (TP.obj ? TP.obj.userData.st.name : '') + ' · drag on the model'; }
});
