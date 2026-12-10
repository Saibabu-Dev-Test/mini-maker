/* Mini Maker Studio - materials & look: PBR materials with texture maps, world (colour, studio, procedural sky, HDRI,
   fog), area lights, volumetric spot beams, lens flares, and the cinematic post chain used by the viewport's
   "Rendered" mode and by the final render: SSAO (GTAO) → depth of field → bloom → filmic/ACES/AgX tone mapping →
   colour grade (lift/gamma/gain, temperature, split toning, contrast, saturation, vignette, chromatic aberration,
   film grain, letterbox) → 3D LUT (.cube). */
import ST from './app.js';
import { EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, BokehPass, GTAOPass, OutputPass, LUTPass, LUTCubeLoader, RGBELoader, Sky, Lensflare, LensflareElement, RectAreaLightUniformsLib, RectAreaLightHelper } from './lib/addons.js';
const THREE = ST.THREE, el = ST.el, R = ST.renderer, scene = ST.scene;
RectAreaLightUniformsLib.init();
R.shadowMap.type = THREE.PCFShadowMap; // PCF honours the per-light "Shadow soft" radius

/* ---------- textures from assets ---------- */
const texCache = new Map();
ST.tex = function (id, srgb) {
  const key = id + (srgb ? ':s' : ':l');
  if (texCache.has(key)) return texCache.get(key);
  const p = ST.assets.get(id).then(rec => new Promise((ok, no) => {
    if (!rec) return no(new Error('missing texture'));
    const url = URL.createObjectURL(rec.blob);
    new THREE.TextureLoader().load(url, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); ok(t); }, undefined, no);
  }));
  texCache.set(key, p); return p;
};
const MAPS = [['map', 'Colour map', true], ['normalMap', 'Normal map', false], ['roughnessMap', 'Roughness map', false], ['metalnessMap', 'Metal map', false], ['emissiveMap', 'Glow map', true], ['alphaMap', 'Alpha map', false], ['aoMap', 'AO map', false]];
Object.assign(ST.mat.defaults, { normalScale: 1, uv: 1, specular: 0.5, iridescence: 0, anisotropy: 0, attenuationColor: '#ffffff', attenuationDistance: 0, alphaClip: 0 });
ST.on('matApply', (m, d) => {
  m.normalScale.set(d.normalScale ?? 1, d.normalScale ?? 1); m.specularIntensity = d.specular ?? 0.5; m.iridescence = d.iridescence || 0;
  m.attenuationColor.set(d.attenuationColor || '#ffffff'); m.attenuationDistance = d.attenuationDistance > 0 ? d.attenuationDistance : Infinity;
  m.alphaTest = d.alphaClip || 0; if (d.alphaMap) m.transparent = true;
  MAPS.forEach(([k, , srgb]) => {
    const id = d[k];
    if (!id) { if (m[k]) { m[k] = null; m.needsUpdate = true; } return; }
    ST.tex(id, srgb).then(t => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(d.uv || 1, d.uv || 1); if (m.userData.d !== d || d[k] !== id) return; m[k] = c; if (k === 'emissiveMap' && d.emissive === '#000000') m.emissive.set('#ffffff'); m.needsUpdate = true; ST.dirty(); }).catch(() => {});
  });
});
const PRESETS = {
  'Plastic': { color: '#d94040', metalness: 0, roughness: 0.35, clearcoat: 0.3 },
  'Rubber': { color: '#222222', metalness: 0, roughness: 0.9 },
  'Steel': { color: '#b8bcc2', metalness: 1, roughness: 0.3 },
  'Chrome': { color: '#ffffff', metalness: 1, roughness: 0.04 },
  'Gold': { color: '#ffc85a', metalness: 1, roughness: 0.18 },
  'Copper': { color: '#e3896a', metalness: 1, roughness: 0.25 },
  'Armour red (metal)': { color: '#a3141b', metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 },
  'Nano alloy (dark)': { color: '#1b1d24', metalness: 0.9, roughness: 0.35, iridescence: 0.6, clearcoat: 0.6 },
  'Car paint': { color: '#0d3fa6', metalness: 0.5, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.03 },
  'Glass': { color: '#ffffff', metalness: 0, roughness: 0.02, transmission: 1, ior: 1.5, thickness: 0.3, specular: 1 },
  'Frosted glass': { color: '#e8f2ff', metalness: 0, roughness: 0.35, transmission: 1, ior: 1.45, thickness: 0.5 },
  'Water': { color: '#bfe6ff', metalness: 0, roughness: 0.05, transmission: 0.95, ior: 1.33, thickness: 1, attenuationColor: '#2a8bb3', attenuationDistance: 2 },
  'Diamond': { color: '#ffffff', metalness: 0, roughness: 0, transmission: 1, ior: 2.4, thickness: 0.6, iridescence: 0.4, specular: 1 },
  'Skin': { color: '#d9a07a', metalness: 0, roughness: 0.55, sheen: 0.3 },
  'Cloth': { color: '#5b6b8c', metalness: 0, roughness: 0.95, sheen: 1 },
  'Stone': { color: '#8a8782', metalness: 0, roughness: 0.92 },
  'Wood': { color: '#8b5a2b', metalness: 0, roughness: 0.7 },
  'Neon glow': { color: '#111111', emissive: '#28d7ff', emissiveIntensity: 6, roughness: 0.4 },
  'Lava': { color: '#200500', emissive: '#ff4a00', emissiveIntensity: 4, roughness: 0.8 },
  'Hologram': { color: '#3ad8ff', emissive: '#3ad8ff', emissiveIntensity: 2, opacity: 0.35, roughness: 0.2, side: 'double' },
  'Energy core': { color: '#ffffff', emissive: '#9ae7ff', emissiveIntensity: 5, roughness: 0.2 }
};
ST.matPresets = PRESETS;

/* model sub-material overrides (per instance) */
ST.on('added', o => {
  if (o.userData.st && (o.userData.st.type === 'model' || o.userData.st.type === 'character') && o.userData.inner) {
    const d = o.userData.d; let i = 0;
    o.userData.inner.traverse(c => {
      if (!c.isMesh) return;
      const conv = m => { const n = m.clone(); const k = i++; n.userData.idx = k; const ov = d.mats && d.mats[k]; if (ov) applyOverride(n, ov); return n; };
      c.material = Array.isArray(c.material) ? c.material.map(conv) : conv(c.material);
    });
  }
});
function applyOverride(m, ov) {
  if (ov.color) m.color.set(ov.color); if (ov.metalness != null) m.metalness = ov.metalness; if (ov.roughness != null) m.roughness = ov.roughness;
  if (ov.emissive && m.emissive) m.emissive.set(ov.emissive); if (ov.emissiveIntensity != null) m.emissiveIntensity = ov.emissiveIntensity;
  if (ov.clearcoat != null && 'clearcoat' in m) m.clearcoat = ov.clearcoat; if (ov.opacity != null) { m.opacity = ov.opacity; m.transparent = ov.opacity < 1; }
  m.needsUpdate = true;
}
function modelMats(o) { const a = []; o.userData.inner && o.userData.inner.traverse(c => { if (c.isMesh) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => { if (!a.includes(m)) a.push(m); }); }); return a; }

/* ---------- Material tab ---------- */
let matSlot = 0;
ST.addTab('material', 'Material', function (p) {
  const o = ST.sel;
  if (!o || !(o.isMesh || o.userData.st.type === 'model' || o.userData.st.type === 'character')) { p.append(el('p', { class: 'muted', text: 'Select a mesh or model to edit its material.' })); return; }
  if (o.userData.st.type === 'model' || o.userData.st.type === 'character') {
    const mats = modelMats(o); if (!mats.length) return;
    matSlot = Math.min(matSlot, mats.length - 1);
    const d = o.userData.d; d.mats = d.mats || {};
    const b = ST.ui.sec(p, 'Model materials (' + mats.length + ')');
    ST.ui.select(b, 'Material', mats.map((m, i) => [i, (m.name || 'Material') + ' #' + i]), () => matSlot, v => { matSlot = +v; ST.refresh(); });
    const m = mats[matSlot], k = m.userData.idx ?? matSlot, ov = d.mats[k] = d.mats[k] || {};
    const set = (key, v) => { ov[key] = v; applyOverride(m, ov); ST.dirty(); };
    ST.ui.color(b, 'Colour', () => '#' + m.color.getHexString(), v => set('color', v));
    ST.ui.range(b, 'Metallic', () => m.metalness ?? 0, v => set('metalness', v));
    ST.ui.range(b, 'Roughness', () => m.roughness ?? 0.5, v => set('roughness', v));
    if (m.emissive) { ST.ui.color(b, 'Glow colour', () => '#' + m.emissive.getHexString(), v => set('emissive', v)); ST.ui.range(b, 'Glow strength', () => m.emissiveIntensity, v => set('emissiveIntensity', v), { min: 0, max: 20, step: 0.1, dp: 1 }); }
    if ('clearcoat' in m) ST.ui.range(b, 'Clear coat', () => m.clearcoat, v => set('clearcoat', v));
    ST.ui.range(b, 'Opacity', () => m.opacity, v => set('opacity', v));
    b.append(el('p', { class: 'muted', text: 'Changes apply to this copy of the model only.' }));
    return;
  }
  const m = o.material, d = m.userData.d, ap = () => ST.mat.apply(m, d);
  const pre = ST.ui.sec(p, 'Presets');
  const g = el('div', { class: 'grid' });
  Object.keys(PRESETS).forEach(n => g.append(el('button', { class: 'b sm', text: n, onclick: () => { MAPS.forEach(([k]) => { if (!d[k]) delete d[k]; }); Object.assign(d, ST.mat.defaults, keepMaps(d), PRESETS[n]); ap(); ST.commit('Material ' + n); ST.refresh(); } })));
  pre.append(g);
  const b = ST.ui.sec(p, 'Surface');
  ST.ui.color(b, 'Base colour', () => d.color, v => { d.color = v; ap(); });
  ST.ui.range(b, 'Metallic', () => d.metalness, v => { d.metalness = v; ap(); });
  ST.ui.range(b, 'Roughness', () => d.roughness, v => { d.roughness = v; ap(); });
  ST.ui.range(b, 'Specular', () => d.specular ?? 0.5, v => { d.specular = v; ap(); });
  ST.ui.range(b, 'Clear coat', () => d.clearcoat, v => { d.clearcoat = v; ap(); });
  ST.ui.range(b, 'Coat rough', () => d.clearcoatRoughness, v => { d.clearcoatRoughness = v; ap(); });
  ST.ui.range(b, 'Sheen (cloth)', () => d.sheen, v => { d.sheen = v; ap(); });
  ST.ui.range(b, 'Iridescence', () => d.iridescence || 0, v => { d.iridescence = v; ap(); });
  const e = ST.ui.sec(p, 'Emission (glow)');
  ST.ui.color(e, 'Glow colour', () => d.emissive, v => { d.emissive = v; ap(); });
  ST.ui.range(e, 'Glow strength', () => d.emissiveIntensity, v => { d.emissiveIntensity = v; ap(); }, { min: 0, max: 40, step: 0.1, dp: 1 });
  e.append(el('p', { class: 'muted', text: 'Strength above 1 blooms in Rendered view and the final render.' }));
  const t = ST.ui.sec(p, 'Transparency & glass');
  ST.ui.range(t, 'Opacity', () => d.opacity, v => { d.opacity = v; ap(); });
  ST.ui.range(t, 'Glass (transm.)', () => d.transmission, v => { d.transmission = v; ap(); });
  ST.ui.range(t, 'IOR', () => d.ior, v => { d.ior = v; ap(); }, { min: 1, max: 2.5, step: 0.01 });
  ST.ui.range(t, 'Thickness', () => d.thickness, v => { d.thickness = v; ap(); }, { min: 0, max: 3, step: 0.01 });
  ST.ui.color(t, 'Tint (inside)', () => d.attenuationColor || '#ffffff', v => { d.attenuationColor = v; ap(); });
  ST.ui.range(t, 'Tint distance', () => d.attenuationDistance || 0, v => { d.attenuationDistance = v; ap(); }, { min: 0, max: 10, step: 0.1, dp: 1 });
  ST.ui.range(t, 'Alpha clip', () => d.alphaClip || 0, v => { d.alphaClip = v; ap(); });
  ST.ui.select(t, 'Sides', [['front', 'Front'], ['double', 'Both']], () => d.side, v => { d.side = v; ap(); });
  const x = ST.ui.sec(p, 'Textures');
  MAPS.forEach(([k, label, srgb]) => {
    const r = ST.ui.row(x, label, []);
    r.append(el('span', { class: 'grow muted', text: d[k] ? '✓ image' : '—' }));
    r.append(el('button', { class: 'b sm', text: d[k] ? 'Change' : 'Upload', onclick: async () => { const f = await ST.pickFile('image/*'); if (!f) return; d[k] = await ST.assets.put(f, { kind: 'texture' }); ap(); ST.commit('Texture'); ST.refresh(); } }));
    if (d[k]) r.append(el('button', { class: 'b sm dan', text: '✕', onclick: () => { delete d[k]; ap(); ST.commit('Remove texture'); ST.refresh(); } }));
  });
  ST.ui.range(x, 'Normal strength', () => d.normalScale ?? 1, v => { d.normalScale = v; ap(); }, { min: 0, max: 3, step: 0.05 });
  ST.ui.range(x, 'Tiling', () => d.uv || 1, v => { d.uv = v; ap(); }, { min: 0.1, max: 20, step: 0.1, dp: 1 });
}, 20);
function keepMaps(d) { const r = {}; MAPS.forEach(([k]) => { if (d[k]) r[k] = d[k]; }); return r; }

/* ---------- extra light features: area light, volumetric beam, lens flare ---------- */
ST.extraLightKinds = [['area', 'Area (soft panel)']];
ST.on('lightMake', d => { if (d.kind === 'area') { const L = new THREE.RectAreaLight(d.color, d.intensity, d.w || 2, d.h || 1); return L; } });
ST.addItems.find(x => x[0] === 'Light')[1].push(['Area', () => ST.addObject('light', { kind: 'area' })]);
let flareTex = null;
function flareTextures() {
  if (flareTex) return flareTex;
  const mk = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glow = mk(256, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.15, 'rgba(255,240,220,0.7)'); r.addColorStop(0.5, 'rgba(255,200,150,0.12)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke(); });
  const hex = mk(128, (g, s) => { g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(s / 2 + Math.cos(a) * s * 0.45, s / 2 + Math.sin(a) * s * 0.45); } g.closePath(); g.fill(); });
  const ring = mk(128, (g, s) => { g.strokeStyle = 'rgba(160,220,255,0.25)'; g.lineWidth = 5; g.beginPath(); g.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2); g.stroke(); });
  return flareTex = { glow, hex, ring };
}
function beamMesh(d) {
  const len = d.beamLen || 6, ang = THREE.MathUtils.degToRad(d.angle || 35), r = Math.tan(ang) * len;
  const g = new THREE.ConeGeometry(r, len, 48, 1, true); g.translate(0, -len / 2, 0); g.rotateX(-Math.PI / 2); // apex at light, opens toward -Z
  const m = new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(d.color) }, k: { value: (d.beam || 0.5) * 0.35 }, len: { value: len } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vZ; uniform float len; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); vZ=clamp(-position.z/len,0.0,1.0); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; varying float vZ; void main(){ float f = pow(abs(dot(normalize(vN), vV)), 1.6); float a = k * f * pow(1.0 - vZ, 1.8) * smoothstep(0.0, 0.05, vZ); gl_FragColor = vec4(col * a, a); }'
  });
  const mesh = new THREE.Mesh(g, m); mesh.userData.fx = 'beam'; mesh.raycast = () => {}; mesh.renderOrder = 5; return mesh;
}
ST.on('lightUpdate', (L, d) => {
  L.children.filter(c => c.userData.fx).forEach(c => { L.remove(c); c.geometry && c.geometry.dispose(); });
  if (L.isRectAreaLight) { L.width = d.w || 2; L.height = d.h || 1; }
  if (d.beam > 0 && L.isSpotLight) L.add(beamMesh(d));
  if (d.flare) {
    const t = flareTextures(), f = new Lensflare(), c = new THREE.Color(d.color);
    f.addElement(new LensflareElement(t.glow, 380 * (d.flare || 1), 0, c));
    f.addElement(new LensflareElement(t.hex, 50, 0.45, c)); f.addElement(new LensflareElement(t.ring, 90, 0.65, c)); f.addElement(new LensflareElement(t.hex, 120, 0.85, c)); f.addElement(new LensflareElement(t.hex, 60, 1.0, c));
    f.userData.fx = 'flare'; f.raycast = () => {}; L.add(f);
  }
  if (L.isRectAreaLight && !L.children.some(c => c.userData.areaHelper)) { const h = new RectAreaLightHelper(L); h.userData.helper = true; h.userData.areaHelper = true; h.raycast = () => {}; L.add(h); }
});
ST.on('added', o => { if (o.userData.st && o.userData.st.type === 'light') ST.types.light.update(o); });
ST.on('lightPanel', (b, o) => {
  const d = o.userData.d, up = () => ST.types.light.update(o);
  if (d.kind === 'area') { ST.ui.range(b, 'Width', () => d.w || 2, v => { d.w = v; up(); }, { min: 0.1, max: 10, step: 0.1, dp: 1 }); ST.ui.range(b, 'Height', () => d.h || 1, v => { d.h = v; up(); }, { min: 0.1, max: 10, step: 0.1, dp: 1 }); b.append(el('p', { class: 'muted', text: 'Area lights give soft studio light (no shadows in the live view).' })); }
  if (d.kind === 'spot') { ST.ui.range(b, 'Light beam (haze)', () => d.beam || 0, v => { d.beam = v; up(); }, { min: 0, max: 2, step: 0.05 }); if (d.beam > 0) ST.ui.range(b, 'Beam length', () => d.beamLen || 6, v => { d.beamLen = v; up(); }, { min: 1, max: 30, step: 0.5, dp: 1 }); }
  if (d.kind !== 'hemi') ST.ui.range(b, 'Lens flare', () => d.flare || 0, v => { d.flare = v; up(); }, { min: 0, max: 2, step: 0.05 });
});

/* ---------- world ---------- */
const WDEF = { mode: 'color', bg: '#2b2f37', envInt: 0.45, bgInt: 1, blur: 0, rot: 0, showBg: true, sky: { elev: 18, azim: 140, turb: 4, ray: 1.6, link: true }, fog: { on: false, color: '#8d97a8', density: 0.03 } };
let skyMesh = null, skyEnv = null, hdriTex = null, hdriEnv = null, hdriId = null, skyKey = '';
function sunDir(s) { const phi = THREE.MathUtils.degToRad(90 - s.elev), th = THREE.MathUtils.degToRad(s.azim); return new THREE.Vector3().setFromSphericalCoords(1, phi, th); }
function buildSky(w) {
  const patch = (m, gain, clamp) => { m.uniforms.skyGain = { value: gain }; m.uniforms.skyClamp = { value: clamp }; m.fragmentShader = 'uniform float skyGain; uniform float skyClamp;\n' + m.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );', 'gl_FragColor = vec4( min( retColor * skyGain, vec3( skyClamp ) ), 1.0 );'); m.needsUpdate = true; return m; };
  if (!skyMesh) { skyMesh = new Sky(); patch(skyMesh.material, 0.35, 30); skyMesh.scale.setScalar(900); skyMesh.frustumCulled = false; skyMesh.userData.noPick = true; skyMesh.raycast = () => {}; skyMesh.userData.envMat = patch(new Sky().material, 0.35, 1.5); }
  const s = w.sky;
  [skyMesh.material, skyMesh.userData.envMat].forEach(m => { const u = m.uniforms; u.turbidity.value = s.turb; u.rayleigh.value = s.ray; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(sunDir(s)); });
  const key = JSON.stringify(s);
  if (key !== skyKey) {
    skyKey = key; if (skyEnv) skyEnv.dispose();
    const sc = new THREE.Scene(); const m2 = new THREE.Mesh(skyMesh.geometry, skyMesh.userData.envMat); m2.scale.setScalar(900); sc.add(m2);
    skyEnv = ST.pmrem.fromScene(sc, 0, 0.1, 1000); }
  return skyEnv.texture;
}
async function loadHDRI(id) {
  if (hdriId === id && hdriTex) return;
  const rec = await ST.assets.get(id); if (!rec) throw new Error('missing HDRI');
  const url = URL.createObjectURL(rec.blob), isHdr = /\.hdr$/i.test(rec.name || '') || rec.mime === 'image/vnd.radiance' || !rec.mime;
  const tex = await new Promise((ok, no) => (isHdr ? new RGBELoader() : new THREE.TextureLoader()).load(url, ok, undefined, no));
  tex.mapping = THREE.EquirectangularReflectionMapping; if (!isHdr) tex.colorSpace = THREE.SRGBColorSpace;
  if (hdriTex) hdriTex.dispose(); if (hdriEnv) hdriEnv.dispose();
  hdriTex = tex; hdriEnv = ST.pmrem.fromEquirectangular(tex); hdriId = id;
}
ST.on('world', async w => {
  for (const k in WDEF) if (w[k] === undefined) w[k] = JSON.parse(JSON.stringify(WDEF[k]));
  if (skyMesh && skyMesh.parent) skyMesh.parent.remove(skyMesh);
  scene.backgroundIntensity = w.bgInt; scene.backgroundBlurriness = w.blur; scene.environmentIntensity = w.envInt;
  const rot = new THREE.Euler(0, THREE.MathUtils.degToRad(w.rot || 0), 0); scene.backgroundRotation.copy(rot); scene.environmentRotation.copy(rot);
  if (w.mode === 'sky') {
    scene.environment = buildSky(w);
    if (w.showBg) { scene.background = null; scene.add(skyMesh); } else scene.background = new THREE.Color(w.bg);
    if (w.sky.link) { const sun = ST.objects().find(o => o.isDirectionalLight); if (sun) { const d = sunDir(w.sky); sun.position.copy(d.clone().multiplyScalar(12)); sun.lookAt(0, 0, 0); } }
  } else if (w.mode === 'hdri' && w.hdri) {
    try { await loadHDRI(w.hdri); scene.environment = hdriEnv.texture; scene.background = w.showBg ? hdriTex : new THREE.Color(w.bg); } catch (e) { ST.toast('HDRI could not be loaded'); }
  } else if (w.mode === 'room') { scene.environment = ST.roomEnv; scene.background = w.showBg ? ST.roomEnv : new THREE.Color(w.bg); if (w.showBg && !w.blur) scene.backgroundBlurriness = 0.4; }
  else { scene.environment = ST.roomEnv; scene.background = new THREE.Color(w.bg); }
  scene.fog = w.fog && w.fog.on ? new THREE.FogExp2(w.fog.color, w.fog.density) : null;
  ST.dirty();
});

/* ---------- cinematic post pipeline ---------- */
const LDEF = { tone: 'aces', exposure: 1, ao: { on: !ST.isTouch, radius: 0.5, intensity: 1 }, dof: { on: false, focus: 5, fstop: 2.8, auto: '' }, bloom: { on: true, strength: 0.35, radius: 0.35, threshold: 1.6 },
  grade: { contrast: 1.05, saturation: 1.05, temp: 0, tint: 0, lift: 0, gamma: 1, gain: 1, shadows: '#1f4a63', highlights: '#ffb36b', split: 0, vignette: 0.3, grain: 0.04, ca: 0.15, letterbox: 0 }, lut: '', lutInt: 1, streak: 0, streakCol: '#5fb0ff', streakThr: 1.1, preset: 'Natural' };
ST.look = JSON.parse(JSON.stringify(LDEF));
const LOOKS = {
  'Natural': {},
  'Blockbuster': { tone: 'aces', exposure: 1.05, bloom: { strength: 0.5, threshold: 1.4 }, grade: { contrast: 1.18, saturation: 1.1, split: 0.45, shadows: '#16485e', highlights: '#ffaa5c', vignette: 0.45, grain: 0.05, letterbox: 2.39, ca: 0.25 }, streak: 0.3 },
  'IMAX hero (teal-orange)': { tone: 'aces', exposure: 1.08, bloom: { strength: 0.6, threshold: 1.3, radius: 0.4 }, streak: 0.6, streakCol: '#5aa8ff', grade: { contrast: 1.22, saturation: 1.12, split: 0.55, shadows: '#0f4a5e', highlights: '#ffa252', vignette: 0.4, grain: 0.06, letterbox: 2.39, ca: 0.3 } },
  'Epic hero (warm)': { tone: 'aces', exposure: 1.1, bloom: { strength: 0.6, threshold: 1.3, radius: 0.4 }, grade: { contrast: 1.15, saturation: 1.15, temp: 0.35, split: 0.3, shadows: '#2b3d5c', highlights: '#ffc27a', vignette: 0.4, letterbox: 2.39 } },
  'Cosmic (cold)': { tone: 'agx', exposure: 1.1, bloom: { strength: 0.7, threshold: 1.2, radius: 0.45 }, grade: { contrast: 1.12, saturation: 1.2, temp: -0.35, tint: 0.15, split: 0.35, shadows: '#25124f', highlights: '#7fe8ff', vignette: 0.5, ca: 0.4 } },
  'Noir': { tone: 'aces', grade: { contrast: 1.35, saturation: 0, vignette: 0.6, grain: 0.12 } },
  'Sunset': { tone: 'aces', exposure: 1.05, bloom: { strength: 0.55, threshold: 1.3 }, grade: { temp: 0.6, saturation: 1.2, split: 0.3, shadows: '#3e2a5a', highlights: '#ffb070', vignette: 0.35 } },
  'Horror': { tone: 'aces', exposure: 0.85, grade: { contrast: 1.25, saturation: 0.6, tint: -0.4, split: 0.4, shadows: '#0f2a1a', highlights: '#c8d9a0', vignette: 0.7, grain: 0.1 } },
  'Neutral (flat)': { tone: 'neutral', bloom: { on: false }, grade: { contrast: 1, saturation: 1, vignette: 0, grain: 0, ca: 0 } }
};
ST.lookPresets = LOOKS;
/* v73 hero post: heat haze around explosions, directional dash blur, anamorphic streaks (linear HDR, before tone mapping) */
const HeroShader = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, offset: { value: new THREE.Vector4(0, 0, 1, 1) }, aspect: { value: 1 }, t: { value: 0 }, heat: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, nHeat: { value: 0 }, streak: { value: 0 }, streakCol: { value: new THREE.Color('#5fb0ff') }, streakThr: { value: 1.1 }, dash: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform vec4 offset; uniform float aspect, t, streak, streakThr; uniform vec4 heat[4]; uniform int nHeat; uniform vec3 streakCol; uniform vec3 dash; varying vec2 vUv;
    void main(){
      vec2 fu = offset.xy + vUv * offset.zw; vec2 uv = vUv;
      for (int i = 0; i < 4; i++) { if (i >= nHeat) break; vec2 d = fu - heat[i].xy; d.x *= aspect; float r = length(d) / max(1e-4, heat[i].z); float fall = 1.0 - smoothstep(0.25, 1.0, r);
        vec2 n = vec2(sin(fu.y * 150.0 + t * 23.0 + sin(fu.x * 60.0) * 2.0), cos(fu.x * 130.0 - t * 19.0 + sin(fu.y * 70.0) * 2.0)); uv += n * fall * heat[i].w * 0.0045 / offset.zw; }
      vec3 c = texture2D(tDiffuse, uv).rgb;
      if (dash.z > 0.0) { vec3 a = c; for (int i = 1; i < 12; i++) a += texture2D(tDiffuse, uv - dash.xy * dash.z * 0.04 * float(i) / 11.0 / offset.zw).rgb; c = a / 12.0; }
      if (streak > 0.0) { vec3 s = vec3(0.0); float px = res.x / 1920.0 / (res.x * offset.z);
        for (int i = 1; i <= 20; i++) { float o = float(i * i) * 1.2 * px; float w = 1.0 - float(i) / 21.0; vec3 a = texture2D(tDiffuse, uv + vec2(o, 0.0)).rgb, b = texture2D(tDiffuse, uv - vec2(o, 0.0)).rgb;
          s += vec3(max(dot(a, vec3(0.3333)) - streakThr, 0.0) + max(dot(b, vec3(0.3333)) - streakThr, 0.0)) * w; }
        c += s * streakCol * streak * 0.08; }
      gl_FragColor = vec4(c, 1.0);
    }`
};
/* v73 impact frames + flash (display space, last pass) */
const FlashShader = {
  uniforms: { tDiffuse: { value: null }, flash: { value: 0 }, impact: { value: 0 }, imode: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float flash, impact, imode; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
      if (impact > 0.5) { if (imode < 0.5) c = vec3(1.0) - c * 0.12; else if (imode < 1.5) c = vec3(1.0 - smoothstep(0.22, 0.42, l)); else c = mix(vec3(0.03, 0.0, 0.0), vec3(1.0, 0.22, 0.1), smoothstep(0.28, 0.48, l)); }
      c = mix(c, vec3(1.0), clamp(flash, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }`
};
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, contrast: { value: 1 }, saturation: { value: 1 }, temp: { value: 0 }, tint: { value: 0 }, lift: { value: 0 }, gamma: { value: 1 }, gain: { value: 1 }, shadows: { value: new THREE.Color() }, highlights: { value: new THREE.Color() }, split: { value: 0 }, vignette: { value: 0 }, grain: { value: 0 }, ca: { value: 0 }, letterbox: { value: 0 }, aspect: { value: 1.77 }, seed: { value: 0 }, res: { value: new THREE.Vector2(1920, 1080) }, offset: { value: new THREE.Vector4(0, 0, 1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float contrast, saturation, temp, tint, lift, gamma, gain, split, vignette, grain, ca, letterbox, aspect, seed; uniform vec3 shadows, highlights; uniform vec2 res; uniform vec4 offset;
    varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      vec2 uv = vUv; vec2 fu = offset.xy + uv * offset.zw; // position in the full frame (for tiles)
      vec2 d = fu - 0.5; float r2 = dot(d, d);
      vec2 sh = d * ca * 0.012 * r2 / max(offset.z, 1e-4);
      vec3 c = vec3(texture2D(tDiffuse, uv - sh).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + sh).b);
      c *= vec3(1.0 + temp * 0.12, 1.0 + tint * 0.06, 1.0 - temp * 0.12);
      c = c * gain + lift * (1.0 - c);
      c = pow(max(c, 0.0), vec3(1.0 / max(gamma, 0.01)));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c, mix(c * shadows * 2.0, c, smoothstep(0.0, 0.6, l)), split * (1.0 - l));
      c = mix(c, mix(c, 1.0 - (1.0 - c) * (1.0 - highlights * 0.5), l), split * l);
      l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c = (c - 0.5) * contrast + 0.5;
      float v = smoothstep(0.95, 0.25, length(d * vec2(aspect, 1.0) / vec2(aspect, 1.0) * 1.35));
      c *= mix(1.0, v, vignette);
      float n = hash(fu * res + seed * 61.7) - 0.5; c += n * grain * (1.0 - 0.5 * l);
      if (letterbox > 0.0) { float vis = aspect / letterbox; if (vis < 1.0 && abs(fu.y - 0.5) > vis * 0.5) c = vec3(0.0); }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`
};
const TONES = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping, neutral: THREE.NeutralToneMapping, filmic: THREE.CineonToneMapping, none: THREE.NoToneMapping };
let lutTex = null, lutId = '';
async function loadLUT(id) {
  if (lutId === id) return lutTex; const rec = await ST.assets.get(id); if (!rec) return null;
  const r = new LUTCubeLoader().parse(await rec.blob.text()); lutTex = r.texture3D; lutId = id; return lutTex;
}
/* createPipeline(renderer, w, h) → { render(cam, opts), setSize(w,h), dispose() } ; used by the viewport and the final render */
ST.createPipeline = function (renderer, w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
  const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(1); comp.setSize(w, h);
  const rp = new RenderPass(scene, ST.vcam);
  const ao = new GTAOPass(scene, ST.vcam, w, h); ao.output = 0;
  const bokeh = new BokehPass(scene, ST.vcam, { focus: 5, aperture: 0.002, maxblur: 0.012 });
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.35, 1.0);
  { // filmic bloom: only the light above the threshold glows (soft knee) and very hot pixels are clamped, so highlights glow without veiling the frame
    const m = bloom.materialHighPassFilter; m.uniforms.bloomClamp = { value: 2.0 };
    m.fragmentShader = m.fragmentShader.replace('uniform float luminosityThreshold;', 'uniform float luminosityThreshold; uniform float bloomClamp;')
      .replace('gl_FragColor = mix( outputColor, texel, alpha );', 'vec3 cc = texel.rgb * ( max( v - luminosityThreshold, 0.0 ) / max( v, 1e-4 ) ); gl_FragColor = vec4( min( cc, vec3( bloomClamp ) ), 1.0 );');
    m.needsUpdate = true;
    bloom.compositeMaterial.uniforms.bloomFactors.value = [1.0, 0.45, 0.2, 0.08, 0.03]; // tight glow, small wide halo
  }
  const out = new OutputPass();
  const grade = new ShaderPass(GradeShader);
  const lut = new LUTPass({ intensity: 1 });
  const hero = new ShaderPass(HeroShader), flash = new ShaderPass(FlashShader);
  [rp, ao, bokeh, bloom, hero, out, grade, lut, flash].forEach(p => comp.addPass(p));
  const P = { comp, w, h, frame: 0 };
  P.setSize = (W, H) => { P.w = W; P.h = H; comp.setSize(W, H); ao.setSize(W, H); bloom.setSize(W, H); };
  P.render = (cam, opt) => {
    opt = opt || {}; const L = ST.look;
    const unShake = ST.heroCamShake ? ST.heroCamShake(cam) : null;
    rp.camera = ao.camera = bokeh.camera = cam;
    ao.enabled = !!(L.ao.on && !opt.noAO); if (ao.enabled && P.aoKey !== L.ao.radius) { P.aoKey = L.ao.radius; ao.updateGtaoMaterial({ radius: L.ao.radius, thickness: 1 }); }
    ao.blendIntensity = L.ao.intensity;
    const dof = ST.camDOF(cam); bokeh.enabled = dof.on;
    if (dof.on) { const u = bokeh.uniforms; u.focus.value = dof.focus; u.aperture.value = 0.0056 / Math.max(0.5, dof.fstop) * (opt.dofScale || 1); u.maxblur.value = 0.014; u.nearClip.value = cam.near; u.farClip.value = cam.far; u.aspect.value = cam.aspect; }
    bloom.enabled = !!L.bloom.on; bloom.strength = L.bloom.strength; bloom.radius = L.bloom.radius; bloom.threshold = L.bloom.threshold;
    const tm = TONES[L.tone] ?? THREE.ACESFilmicToneMapping; renderer.toneMapping = tm; renderer.toneMappingExposure = L.exposure;
    const g = L.grade, u = grade.uniforms;
    u.contrast.value = g.contrast; u.saturation.value = g.saturation; u.temp.value = g.temp; u.tint.value = g.tint; u.lift.value = g.lift; u.gamma.value = g.gamma; u.gain.value = g.gain;
    u.shadows.value.set(g.shadows); u.highlights.value.set(g.highlights); u.split.value = g.split; u.vignette.value = g.vignette; u.grain.value = opt.noGrain ? 0 : g.grain; u.ca.value = g.ca;
    u.letterbox.value = g.letterbox || 0; u.aspect.value = opt.fullAspect || (P.w / P.h); u.seed.value = opt.seed ?? (P.frame++ % 997); u.res.value.set(opt.fullW || P.w, opt.fullH || P.h);
    if (opt.offset) u.offset.value.set(...opt.offset); else u.offset.value.set(0, 0, 1, 1);
    lut.enabled = !!(L.lut && lutTex && lutId === L.lut); if (lut.enabled) { lut.lut = lutTex; lut.intensity = L.lutInt; }
    { // hero post (v73)
      const HP = ST.heroPost || { heat: [], dash: [], flash: 0, impact: -1 }, hu = hero.uniforms, off = opt.offset || [0, 0, 1, 1], fa = opt.fullAspect || (P.w / P.h);
      const toFull = v => [off[0] + (v.x + 1) / 2 * off[2], off[1] + (v.y + 1) / 2 * off[3]];
      cam.updateMatrixWorld(); const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0); let n = 0;
      HP.heat.forEach(h => { if (n >= 4) return; const v = h.p.clone().project(cam); if (v.z > 1 || v.z < -1) return; const e = h.p.clone().addScaledVector(right, h.r).project(cam); const a = toFull(v), b = toFull(e); const r = Math.hypot((b[0] - a[0]) * fa, b[1] - a[1]); hu.heat.value[n++].set(a[0], a[1], Math.max(0.01, r), h.k); });
      hu.nHeat.value = n; hu.t.value = ST.evalT ?? ST.time; hu.aspect.value = fa; hu.res.value.set(opt.fullW || P.w, opt.fullH || P.h); hu.offset.value.set(...off);
      hu.streak.value = L.streak || 0; hu.streakCol.value.set(L.streakCol || '#5fb0ff'); hu.streakThr.value = L.streakThr ?? 1.1;
      let dk = 0; hu.dash.value.set(0, 0, 0);
      HP.dash.forEach(dd => { const a = dd.p.clone().project(cam), b = dd.p.clone().add(dd.dir).project(cam); const dx = (b.x - a.x) * fa, dy = b.y - a.y, L2 = Math.hypot(dx, dy); if (L2 > 1e-4 && dd.k > dk) { dk = dd.k; hu.dash.value.set(dx / L2 / fa / 2, dy / L2 / 2, dd.k); } });
      hero.enabled = n > 0 || hu.streak.value > 0 || dk > 0;
      const fu = flash.uniforms; fu.flash.value = HP.flash || 0; fu.impact.value = HP.impact >= 0 ? 1 : 0; fu.imode.value = HP.istyle === 'red' ? 2 : HP.istyle === 'ink' ? 1 : (HP.impact === 0 ? 0 : 1);
      flash.enabled = fu.flash.value > 0.003 || HP.impact >= 0;
    }
    comp.render();
    if (unShake) unShake();
  };
  P.dispose = () => { comp.passes.forEach(p => p.dispose && p.dispose()); rt.dispose(); comp.dispose && comp.dispose(); };
  return P;
};
/* depth of field from the camera (its own focus / f-stop / autofocus object) or the Look settings for the viewport */
ST.camDOF = function (cam) {
  const L = ST.look.dof;
  if (cam && cam.userData.d && cam !== ST.vcam) {
    const d = cam.userData.d; if (!d.dof) return { on: false };
    let focus = d.focus || 5; if (d.autofocus) { const t = ST.byId(d.autofocus); if (t) focus = t.getWorldPosition(new THREE.Vector3()).distanceTo(cam.getWorldPosition(new THREE.Vector3())); }
    return { on: true, focus, fstop: d.fstop || 2.8 };
  }
  if (!L.on) return { on: false };
  let focus = L.focus; if (L.auto) { const t = ST.byId(L.auto); if (t) focus = t.getWorldPosition(new THREE.Vector3()).distanceTo(cam.position); }
  return { on: true, focus, fstop: L.fstop };
};
let vp = null;
ST.shadings.push('Rendered');
ST.renderView = function (cam) {
  if (ST.shading === 'Rendered') {
    const { w, h } = ST.size(), pr = R.getPixelRatio(), W = Math.round(w * pr), H = Math.round(h * pr);
    if (!vp) vp = ST.createPipeline(R, W, H); else if (vp.w !== W || vp.h !== H) vp.setSize(W, H);
    if (ST.look.lut && lutId !== ST.look.lut) loadLUT(ST.look.lut).then(() => ST.dirty());
    vp.render(cam, { noGrain: !ST.playing });
  } else {
    R.toneMapping = TONES[ST.look.tone] ?? THREE.ACESFilmicToneMapping; R.toneMappingExposure = ST.look.exposure;
    const un = ST.heroCamShake ? ST.heroCamShake(cam) : null;
    if (ST.shading === 'Wire') { scene.overrideMaterial = wireMat; R.render(scene, cam); scene.overrideMaterial = null; }
    else R.render(scene, cam);
    if (un) un();
  }
};
const wireMat = new THREE.MeshBasicMaterial({ color: 0xc8ccd4, wireframe: true });
ST.on('shading', s => { if (s === 'Rendered' && ST.isTouch) R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25)); else R.setPixelRatio(Math.min(devicePixelRatio || 1, ST.isTouch ? 1.75 : 2)); const { w, h } = ST.size(); R.setSize(w, h, false); });

/* camera lens extras: DOF per camera */
ST.on('camPanel', (b, o) => {
  const d = o.userData.d;
  ST.ui.check(b, 'Depth of field', () => !!d.dof, v => { d.dof = v; ST.refresh(); });
  if (d.dof) {
    ST.ui.range(b, 'Focus distance', () => d.focus || 5, v => { d.focus = v; }, { min: 0.1, max: 60, step: 0.05 });
    ST.ui.range(b, 'f-stop', () => d.fstop || 2.8, v => { d.fstop = v; }, { min: 0.7, max: 22, step: 0.1, dp: 1 });
    ST.ui.select(b, 'Autofocus on', [['', '— off —']].concat(ST.objects().filter(x => x !== o).map(x => [x.userData.st.id, x.userData.st.name])), () => d.autofocus || '', v => { d.autofocus = v; });
  }
  ST.ui.check(b, 'Render camera', () => ST.renderCamId === o.userData.st.id || (!ST.renderCamId && ST.objects().find(x => x.isPerspectiveCamera) === o), v => { if (v) ST.renderCamId = o.userData.st.id; ST.commit('Render camera'); ST.refresh(); });
});
ST.renderCam = () => (ST.renderCamId && ST.byId(ST.renderCamId)) || ST.objects().find(x => x.isPerspectiveCamera) || null;

/* ---------- save / load ---------- */
function merge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { a[k] = a[k] && typeof a[k] === 'object' ? a[k] : {}; merge(a[k], b[k]); } else a[k] = b[k]; } return a; }
ST.on('save', P => { P.look = JSON.parse(JSON.stringify(ST.look)); P.renderCam = ST.renderCamId || ''; });
ST.on('load', P => { ST.look = merge(JSON.parse(JSON.stringify(LDEF)), P.look || {}); ST.renderCamId = P.renderCam || ''; if (ST.look.lut) loadLUT(ST.look.lut).then(() => ST.dirty()); });
ST.applyLook = function (name) { ST.look = merge(JSON.parse(JSON.stringify(LDEF)), JSON.parse(JSON.stringify(LOOKS[name] || {}))); ST.look.preset = name; ST.dirty(); };

/* ---------- Look tab (world + camera look + post) ---------- */
ST.addTab('look', 'Look', function (p) {
  const w = ST.world, L = ST.look, aw = () => ST.applyWorld();
  if (ST.shading !== 'Rendered') ST.ui.btns(p, [['👁 Show Rendered view', () => { ST.setShading('Rendered'); ST.refresh(); }, 'pri']]);
  const pr = ST.ui.sec(p, 'Film look presets');
  const g = el('div', { class: 'grid' }); Object.keys(LOOKS).forEach(n => g.append(el('button', { class: 'b sm' + (L.preset === n ? ' on' : ''), text: n, onclick: () => { ST.applyLook(n); if (ST.shading !== 'Rendered') ST.setShading('Rendered'); ST.commit('Look ' + n); ST.refresh(); } }))); pr.append(g);
  const wb = ST.ui.sec(p, 'World & environment light');
  ST.ui.select(wb, 'World', [['color', 'Colour + studio light'], ['room', 'Studio'], ['sky', 'Sky (sun)'], ['hdri', 'HDRI image']], () => w.mode, v => { w.mode = v; aw(); ST.refresh(); });
  if (w.mode === 'color' || !w.showBg) ST.ui.color(wb, 'Background', () => w.bg, v => { w.bg = v; aw(); });
  if (w.mode !== 'color') ST.ui.check(wb, 'Show as backdrop', () => w.showBg, v => { w.showBg = v; aw(); ST.refresh(); });
  ST.ui.range(wb, 'Light strength', () => w.envInt, v => { w.envInt = v; aw(); }, { min: 0, max: 4, step: 0.05 });
  if (w.mode === 'hdri' || w.mode === 'room') { ST.ui.range(wb, 'Backdrop bright', () => w.bgInt, v => { w.bgInt = v; aw(); }, { min: 0, max: 4, step: 0.05 }); ST.ui.range(wb, 'Backdrop blur', () => w.blur, v => { w.blur = v; aw(); }); }
  if (w.mode === 'hdri' || w.mode === 'sky') ST.ui.range(wb, 'Rotate °', () => w.rot || 0, v => { w.rot = v; aw(); }, { min: -180, max: 180, step: 1, dp: 0 });
  if (w.mode === 'hdri') ST.ui.btns(wb, [[w.hdri ? 'Change HDRI' : 'Upload HDRI (.hdr / .jpg 360°)', async () => { const f = await ST.pickFile('.hdr,image/*'); if (!f) return; w.hdri = await ST.assets.put(f, { kind: 'hdri' }); aw(); ST.commit('HDRI'); ST.refresh(); }]]);
  if (w.mode === 'sky') {
    ST.ui.range(wb, 'Sun height °', () => w.sky.elev, v => { w.sky.elev = v; aw(); }, { min: -5, max: 90, step: 0.5, dp: 1 });
    ST.ui.range(wb, 'Sun direction °', () => w.sky.azim, v => { w.sky.azim = v; aw(); }, { min: 0, max: 360, step: 1, dp: 0 });
    ST.ui.range(wb, 'Haze', () => w.sky.turb, v => { w.sky.turb = v; aw(); }, { min: 0, max: 20, step: 0.1, dp: 1 });
    ST.ui.range(wb, 'Blue sky', () => w.sky.ray, v => { w.sky.ray = v; aw(); }, { min: 0, max: 4, step: 0.05 });
    ST.ui.check(wb, 'Sun light follows', () => w.sky.link, v => { w.sky.link = v; aw(); });
  }
  ST.ui.check(wb, 'Fog / haze', () => w.fog.on, v => { w.fog.on = v; aw(); ST.refresh(); });
  if (w.fog.on) { ST.ui.color(wb, 'Fog colour', () => w.fog.color, v => { w.fog.color = v; aw(); }); ST.ui.range(wb, 'Fog density', () => w.fog.density, v => { w.fog.density = v; aw(); }, { min: 0, max: 0.3, step: 0.002, dp: 3 }); }
  const cb = ST.ui.sec(p, 'Camera & exposure');
  ST.ui.select(cb, 'Tone mapping', [['aces', 'ACES filmic'], ['agx', 'AgX (Blender)'], ['neutral', 'Neutral'], ['filmic', 'Cineon'], ['none', 'None']], () => L.tone, v => { L.tone = v; });
  ST.ui.range(cb, 'Exposure', () => L.exposure, v => { L.exposure = v; }, { min: 0.1, max: 4, step: 0.01 });
  ST.ui.check(cb, 'Viewport depth of field', () => L.dof.on, v => { L.dof.on = v; ST.refresh(); });
  if (L.dof.on) { ST.ui.range(cb, 'Focus distance', () => L.dof.focus, v => { L.dof.focus = v; }, { min: 0.1, max: 60, step: 0.05 }); ST.ui.range(cb, 'f-stop', () => L.dof.fstop, v => { L.dof.fstop = v; }, { min: 0.7, max: 22, step: 0.1, dp: 1 }); }
  cb.append(el('p', { class: 'muted', text: 'Scene cameras have their own depth of field (Object tab of the camera).' }));
  const fx = ST.ui.sec(p, 'Lens & light effects');
  ST.ui.check(fx, 'Ambient occlusion', () => L.ao.on, v => { L.ao.on = v; });
  ST.ui.range(fx, 'AO radius', () => L.ao.radius, v => { L.ao.radius = v; }, { min: 0.05, max: 3, step: 0.05 });
  ST.ui.range(fx, 'AO strength', () => L.ao.intensity, v => { L.ao.intensity = v; }, { min: 0, max: 2, step: 0.05 });
  ST.ui.check(fx, 'Bloom (glow)', () => L.bloom.on, v => { L.bloom.on = v; });
  ST.ui.range(fx, 'Bloom strength', () => L.bloom.strength, v => { L.bloom.strength = v; }, { min: 0, max: 3, step: 0.05 });
  ST.ui.range(fx, 'Bloom size', () => L.bloom.radius, v => { L.bloom.radius = v; }, { min: 0, max: 1.5, step: 0.05 });
  ST.ui.range(fx, 'Bloom threshold', () => L.bloom.threshold, v => { L.bloom.threshold = v; }, { min: 0, max: 3, step: 0.05 });
  ST.ui.range(fx, 'Chromatic aberr.', () => L.grade.ca, v => { L.grade.ca = v; }, { min: 0, max: 2, step: 0.05 });
  ST.ui.range(fx, 'Film grain', () => L.grade.grain, v => { L.grade.grain = v; }, { min: 0, max: 0.3, step: 0.005, dp: 3 });
  ST.ui.range(fx, 'Vignette', () => L.grade.vignette, v => { L.grade.vignette = v; }, { min: 0, max: 1, step: 0.01 });
  ST.ui.select(fx, 'Letterbox', [[0, 'Off'], [1.85, '1.85 : 1'], [2.39, '2.39 : 1 (scope / IMAX)']], () => L.grade.letterbox || 0, v => { L.grade.letterbox = +v; });
  ST.ui.range(fx, 'Anamorphic streaks', () => L.streak || 0, v => { L.streak = v; }, { min: 0, max: 2, step: 0.05 });
  ST.ui.color(fx, 'Streak colour', () => L.streakCol || '#5fb0ff', v => { L.streakCol = v; });
  ST.ui.range(fx, 'Streak threshold', () => L.streakThr ?? 1.1, v => { L.streakThr = v; }, { min: 0.3, max: 4, step: 0.05 });
  const gr = ST.ui.sec(p, 'Colour grade');
  ST.ui.range(gr, 'Contrast', () => L.grade.contrast, v => { L.grade.contrast = v; }, { min: 0.5, max: 2, step: 0.01 });
  ST.ui.range(gr, 'Saturation', () => L.grade.saturation, v => { L.grade.saturation = v; }, { min: 0, max: 2, step: 0.01 });
  ST.ui.range(gr, 'Temperature', () => L.grade.temp, v => { L.grade.temp = v; }, { min: -1, max: 1, step: 0.01 });
  ST.ui.range(gr, 'Tint', () => L.grade.tint, v => { L.grade.tint = v; }, { min: -1, max: 1, step: 0.01 });
  ST.ui.range(gr, 'Lift (shadows)', () => L.grade.lift, v => { L.grade.lift = v; }, { min: -0.2, max: 0.2, step: 0.005, dp: 3 });
  ST.ui.range(gr, 'Gamma (mids)', () => L.grade.gamma, v => { L.grade.gamma = v; }, { min: 0.5, max: 2, step: 0.01 });
  ST.ui.range(gr, 'Gain (highs)', () => L.grade.gain, v => { L.grade.gain = v; }, { min: 0.5, max: 2, step: 0.01 });
  ST.ui.range(gr, 'Split toning', () => L.grade.split, v => { L.grade.split = v; }, { min: 0, max: 1, step: 0.01 });
  ST.ui.color(gr, 'Shadow tint', () => L.grade.shadows, v => { L.grade.shadows = v; });
  ST.ui.color(gr, 'Highlight tint', () => L.grade.highlights, v => { L.grade.highlights = v; });
  const lr = ST.ui.row(gr, '3D LUT (.cube)', [el('span', { class: 'grow muted', text: L.lut ? '✓ loaded' : '—' })]);
  lr.append(el('button', { class: 'b sm', text: L.lut ? 'Change' : 'Upload', onclick: async () => { const f = await ST.pickFile('.cube'); if (!f) return; L.lut = await ST.assets.put(f, { kind: 'lut' }); try { await loadLUT(L.lut); } catch (e) { ST.toast('Could not read that .cube file'); L.lut = ''; } ST.commit('LUT'); ST.refresh(); } }));
  if (L.lut) { lr.append(el('button', { class: 'b sm dan', text: '✕', onclick: () => { L.lut = ''; ST.commit('Remove LUT'); ST.refresh(); } })); ST.ui.range(gr, 'LUT strength', () => L.lutInt, v => { L.lutInt = v; }, { min: 0, max: 1, step: 0.01 }); }
  p.querySelectorAll('input,select').forEach(i => i.addEventListener('input', () => ST.dirty()));
}, 30);
