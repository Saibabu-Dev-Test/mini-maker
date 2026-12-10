/* Mini Maker Studio - animation & rigging: keyframes with easing + graph, timeline bar (play / scrub / ◆ key / auto-key),
   camera animation + camera shake, follow-path, Mini Maker characters with action strips (CC0 clips), imported clips,
   pose mode (bone keys), humanoid auto-rig for non-rigged models, weight paint. Everything is a pure function of the
   time t (ST.setTime) so the final render matches the preview. */
import ST from './app.js';
import { GLTFLoader, MeshoptDecoder, SkeletonUtils, BufferGeometryUtils } from './lib/addons.js';
const THREE = ST.THREE, el = ST.el;

/* ---------- keyframe data ---------- */
// ST.anim.k[objId][chan] = [{t, v, e}] sorted by t. chan: px py pz rx ry rz sx sy sz | li (light power) | fov | emi | op | b:<bone>:rx/ry/rz
ST.anim = { k: {}, auto: false, loop: true };
const TR = ['px', 'py', 'pz', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz'];
const EASES = [['linear', 'Linear'], ['ease', 'Ease in-out'], ['in', 'Ease in'], ['out', 'Ease out'], ['back', 'Overshoot'], ['bounce', 'Bounce'], ['elastic', 'Elastic'], ['hold', 'Hold (jump)']];
const easeF = {
  linear: u => u, ease: u => u * u * (3 - 2 * u), in: u => u * u * u, out: u => 1 - Math.pow(1 - u, 3), hold: () => 0,
  back: u => { const c = 1.70158 + 1; return 1 + c * Math.pow(u - 1, 3) + (c - 1) * Math.pow(u - 1, 2); },
  bounce: u => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375; return n * (u -= 2.625 / d) * u + 0.984375; },
  elastic: u => u === 0 || u === 1 ? u : Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * (2 * Math.PI) / 3) + 1
};
ST.easeF = easeF;
function interp(keys, t) {
  if (!keys.length) return undefined;
  if (t <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1]; if (t >= last.t) return last.v;
  let i = 0; while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[i + 1], u = (t - a.t) / Math.max(1e-6, b.t - a.t);
  return a.v + (b.v - a.v) * (easeF[a.e] || easeF.ease)(u);
}
function boneOf(o, name) { let b = null; o.traverse(c => { if (!b && c.isBone && c.name === name) b = c; }); return b; }
function getV(o, ch) {
  if (ch[0] === 'b') { const [, bn, a] = ch.split(':'); const b = boneOf(o, bn); return b ? b.rotation[a[1]] : 0; }
  switch (ch) {
    case 'px': return o.position.x; case 'py': return o.position.y; case 'pz': return o.position.z;
    case 'rx': return o.rotation.x; case 'ry': return o.rotation.y; case 'rz': return o.rotation.z;
    case 'sx': return o.scale.x; case 'sy': return o.scale.y; case 'sz': return o.scale.z;
    case 'li': return o.intensity; case 'fov': return o.fov; case 'emi': return o.material ? o.material.emissiveIntensity : 0; case 'op': return o.material ? o.material.opacity : 1;
  }
  return 0;
}
function setV(o, ch, v) {
  if (ch[0] === 'b') { const [, bn, a] = ch.split(':'); const b = boneOf(o, bn); if (b) b.rotation[a[1]] = v; return; }
  switch (ch) {
    case 'px': o.position.x = v; break; case 'py': o.position.y = v; break; case 'pz': o.position.z = v; break;
    case 'rx': o.rotation.x = v; break; case 'ry': o.rotation.y = v; break; case 'rz': o.rotation.z = v; break;
    case 'sx': o.scale.x = v; break; case 'sy': o.scale.y = v; break; case 'sz': o.scale.z = v; break;
    case 'li': o.intensity = v; if (o.userData.d) o.userData.d.intensity = v; break;
    case 'fov': o.fov = v; o.updateProjectionMatrix && o.updateProjectionMatrix(); if (o.userData.d) o.userData.d.fov = v; break;
    case 'emi': if (o.material) { o.material.emissiveIntensity = v; if (o.material.userData.d) o.material.userData.d.emissiveIntensity = v; } break;
    case 'op': if (o.material) { o.material.opacity = v; o.material.transparent = v < 1; if (o.material.userData.d) o.material.userData.d.opacity = v; } break;
  }
}
ST.setKey = function (o, chans, t) {
  t = t ?? ST.time; const id = o.userData.st.id, K = ST.anim.k[id] = ST.anim.k[id] || {};
  chans.forEach(ch => {
    const a = K[ch] = K[ch] || [], v = getV(o, ch), ex = a.find(k => Math.abs(k.t - t) < 1e-4);
    if (ex) ex.v = v; else { a.push({ t: +t.toFixed(4), v, e: 'ease' }); a.sort((x, y) => x.t - y.t); }
  });
};
function keyChans(o) { const c = TR.slice(); if (o.isLight) c.push('li'); if (o.isPerspectiveCamera) c.push('fov'); if (o.isMesh && o.material && o.material.emissive) c.push('emi'); return c; }
function keyTimes(o) { const K = o && ST.anim.k[o.userData.st.id]; const s = new Set(); if (K) for (const ch in K) K[ch].forEach(k => s.add(k.t)); return [...s].sort((a, b) => a - b); }
ST.keyTimes = keyTimes;

/* ---------- evaluation at time t ---------- */
const evalHooks = [];
ST.onEval = f => evalHooks.push(f);
function evaluate(t) {
  if (ST.sceneTime) t = ST.sceneTime(t); // v73 slow-motion time ramps
  const objs = ST.objects();
  objs.forEach(o => { const x = o.userData.st.x; if (x && x.strips && x.strips.length) playStrips(o, x.strips, t); }); // actions first, keys can override bones
  for (const id in ST.anim.k) {
    const o = ST.byId(id); if (!o) continue; const K = ST.anim.k[id];
    for (const ch in K) { const v = interp(K[ch], t); if (v !== undefined) setV(o, ch, v); }
  }
  objs.forEach(o => {
    const x = o.userData.st.x; if (!x) return;
    if (x.follow && x.follow.path) followPath(o, x.follow, t);
    if (x.shake && x.shake.amp > 0) shake(o, x.shake, t);
  });
  evalHooks.forEach(f => f(t));
  ST.root.updateMatrixWorld(true);
}
ST.evaluate = evaluate;
ST.on('time', t => { evaluate(t); updateBar(); });
function noise1(x, s) { const i = Math.floor(x), f = x - i, h = n => { const v = Math.sin((n + s * 17.13) * 127.1) * 43758.5453; return v - Math.floor(v); }; const u = f * f * (3 - 2 * f); return (h(i) * (1 - u) + h(i + 1) * u) * 2 - 1; }
function shake(o, s, t) { const k = s.amp * 0.02, f = s.freq || 6; o.rotation.x += noise1(t * f, 1) * k; o.rotation.y += noise1(t * f, 2) * k; o.rotation.z += noise1(t * f, 3) * k * 0.5; }

/* ---------- path objects + follow ---------- */
ST.types.path = {
  icon: '〰', label: 'Path',
  create(d) {
    d = Object.assign({ pts: [[-3, 0.1, 0], [-1, 0.1, 2], [1.5, 0.1, 1.5], [3, 0.1, -1]], closed: false }, d);
    const g = new THREE.Group(); g.userData.d = d;
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x9fe870, toneMapped: false })); line.userData.helper = true; line.userData.pathLine = true; g.add(line);
    d.pts.forEach((p, i) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fe870, toneMapped: false })); h.position.fromArray(p); h.userData.helper = true; h.userData.pathPt = i; g.add(h); });
    const px = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); px.userData.helper = true; px.userData.proxy = true; px.position.fromArray(d.pts[0]); g.add(px);
    updPath(g); return g;
  },
  save(o) { o.children.forEach(c => { if (c.userData.pathPt !== undefined) o.userData.d.pts[c.userData.pathPt] = c.position.toArray().map(v => +v.toFixed(4)); }); return JSON.parse(JSON.stringify(o.userData.d)); }
};
function curveOf(g) { const pts = g.userData.d.pts.map(p => new THREE.Vector3(...p)); return new THREE.CatmullRomCurve3(pts, !!g.userData.d.closed, 'centripetal'); }
function updPath(g) { const c = curveOf(g), line = g.children.find(x => x.userData.pathLine); line.geometry.dispose(); line.geometry = new THREE.BufferGeometry().setFromPoints(c.getPoints(120)); g.userData.curve = c; }
ST.addItems.find(x => x[0] === 'Other')[1].push(['Path (curve)', () => ST.addObject('path', {})]);
function followPath(o, f, t) {
  const g = ST.byId(f.path); if (!g || !g.userData.curve) return;
  const t0 = f.start ?? 0, t1 = f.end ?? 4; let u = (t - t0) / Math.max(0.01, t1 - t0);
  u = f.loop ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u)); u = (easeF[f.ease || 'linear'] || easeF.linear)(u);
  g.updateMatrixWorld(true);
  const c = g.userData.curve, p = c.getPointAt(u).applyMatrix4(g.matrixWorld);
  const par = o.parent; par.updateMatrixWorld(true); const lp = par.worldToLocal(p.clone()); o.position.copy(lp); o.position.y += f.lift || 0;
  if (f.orient !== false) { const tg = c.getTangentAt(Math.min(0.999, u)).transformDirection(g.matrixWorld); const look = p.clone().add(tg); if (o.isCamera || o.isLight) o.lookAt(look); else { const m = new THREE.Matrix4().lookAt(look, p, new THREE.Vector3(0, 1, 0)); o.quaternion.setFromRotationMatrix(m); } }
}
// move path points with the gizmo: tap a point while the path is selected
ST.on('objectPanel', (p, o) => {
  if (o.userData.st.type === 'path') {
    const b = ST.ui.sec(p, 'Path'), d = o.userData.d;
    ST.ui.check(b, 'Closed loop', () => d.closed, v => { d.closed = v; updPath(o); });
    d.pts.forEach((pt, i) => ST.ui.vec(b, 'Point ' + (i + 1), () => o.children.find(c => c.userData.pathPt === i).position.toArray(), a => { o.children.find(c => c.userData.pathPt === i).position.fromArray(a); d.pts[i] = a; updPath(o); }, { step: 0.05 }));
    ST.ui.btns(b, [['＋ Point', () => { const l = d.pts[d.pts.length - 1]; d.pts.push([l[0] + 1, l[1], l[2] + 0.5]); ST.replaceObj(o, 'path', d); }], ['− Point', () => { if (d.pts.length > 2) { d.pts.pop(); ST.replaceObj(o, 'path', d); } }]]);
  }
});

/* ---------- characters & action strips ---------- */
const BUILTIN = { body_m: { file: '../3d/body_m.glb', label: 'Man (Mini Maker)' }, body_f: { file: '../3d/body_f.glb', label: 'Woman (Mini Maker)' } };
let animsP = null, pelvisRef = 0.9167;
function loader() { const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); return L; }
function loadAnims() { if (!animsP) animsP = loader().loadAsync('../3d/anims.glb').then(g => { g.scene.traverse(o => { if (o.name === 'pelvis') pelvisRef = o.position.length(); }); return g.animations; }); return animsP; }
const builtinP = {};
function loadBuiltin(k) { if (!builtinP[k]) builtinP[k] = Promise.all([loader().loadAsync(BUILTIN[k].file), loadAnims()]).then(([g, anims]) => {
  let pel = null; g.scene.traverse(o => { if (o.isBone && o.name === 'pelvis') pel = o; });
  const s = pel ? pel.position.length() / pelvisRef : 1;
  const clips = anims.map(c => { const cc = c.clone(); cc.tracks.forEach(t => { if (t.name === 'pelvis.position') for (let i = 0; i < t.values.length; i++) t.values[i] *= s; }); return cc; });
  return { scene: g.scene, clips };
}); return builtinP[k]; }
ST.types.character = {
  icon: '🧍', label: 'Character',
  async create(d) {
    d = Object.assign({ body: 'body_m', hair: 0, beard: false }, d);
    const g = new THREE.Group(); g.userData.d = d;
    try {
      const src = await loadBuiltin(d.body);
      const inner = SkeletonUtils.clone(src.scene); g.add(inner); g.userData.inner = inner; g.userData.clips = src.clips;
      let hi = 0;
      inner.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false; c.userData.sharedGeo = true; c.material = c.material.clone();
        if (/Hair_Beard/.test(c.name)) c.visible = !!d.beard; else if (/^Hair_/.test(c.name)) { c.visible = (d.hair === hi); hi++; } } });
      g.userData.hairCount = hi;
    } catch (e) { console.warn(e); }
    return g;
  },
  save(o) { return Object.assign({}, o.userData.d); }
};
ST.addItems.push(['Characters', Object.keys(BUILTIN).map(k => [BUILTIN[k].label, async () => { ST.busy(true, 'Loading character…', 0.5); try { const o = await ST.addObjectAsync('character', { body: k }, k === 'body_m' ? 'Man' : 'Woman'); o.userData.st.x = { strips: [{ clip: 'Idle_Loop', start: 0, len: 4, speed: 1 }] }; evaluate(ST.time); return o; } finally { ST.busy(false); } }])]);
const mixers = new WeakMap();
function playStrips(o, strips, t) {
  const clips = o.userData.clips; if (!clips || !clips.length) return;
  const root = o.userData.rigRoot || o.userData.inner || o;
  let m = mixers.get(o); if (!m || m.root !== root) { m = { mixer: new THREE.AnimationMixer(root), acts: {}, root }; mixers.set(o, m); }
  const fade = 0.25; let any = false;
  Object.values(m.acts).forEach(a => { a.weight = 0; });
  strips.forEach(s => {
    const clip = clips.find(c => c.name === s.clip); if (!clip) return;
    const a = m.acts[s.clip] || (m.acts[s.clip] = m.mixer.clipAction(clip)); a.play(); a.enabled = true;
    const lt = t - s.start; if (lt < -fade || lt > s.len + fade) return;
    let w = 1; if (lt < 0) w = 1 + lt / fade; else if (lt > s.len) w = 1 - (lt - s.len) / fade;
    if (s === strips[0] && lt < 0) w = 1; if (s === strips[strips.length - 1] && lt > s.len) w = 1; // hold first / last pose
    const lt2 = Math.max(0, Math.min(s.len, lt)) * (s.speed || 1);
    a.time = s.loop === false ? Math.min(clip.duration - 1e-4, lt2) : lt2 % clip.duration;
    a.weight = Math.max(a.weight, w); any = true;
  });
  if (!any) { const s = t < strips[0].start ? strips[0] : strips[strips.length - 1]; const a = m.acts[s.clip]; if (a) { a.weight = 1; a.time = t < s.start ? 0 : Math.min(a.getClip().duration - 1e-4, s.len * (s.speed || 1) % a.getClip().duration); } }
  Object.values(m.acts).forEach(a => a.setEffectiveWeight(a.weight)); m.mixer.update(0);
  // root motion is not used: clips play in place; move the character with keys or a path
}

/* ---------- humanoid auto-rig + weight paint ---------- */
const RIG = [ // name, parent, head (fraction of height / width), tail
  ['hips', null, [0, 0.53, 0], [0, 0.6, 0]], ['spine', 'hips', [0, 0.6, 0], [0, 0.7, 0]], ['chest', 'spine', [0, 0.7, 0], [0, 0.82, 0]], ['neck', 'chest', [0, 0.82, 0], [0, 0.87, 0]], ['head', 'neck', [0, 0.87, 0], [0, 1.0, 0]],
  ['upperarm_l', 'chest', [0.11, 0.81, 0], [0.26, 0.8, 0]], ['forearm_l', 'upperarm_l', [0.26, 0.8, 0], [0.4, 0.79, 0]], ['hand_l', 'forearm_l', [0.4, 0.79, 0], [0.48, 0.79, 0]],
  ['upperarm_r', 'chest', [-0.11, 0.81, 0], [-0.26, 0.8, 0]], ['forearm_r', 'upperarm_r', [-0.26, 0.8, 0], [-0.4, 0.79, 0]], ['hand_r', 'forearm_r', [-0.4, 0.79, 0], [-0.48, 0.79, 0]],
  ['thigh_l', 'hips', [0.08, 0.52, 0], [0.08, 0.28, 0]], ['shin_l', 'thigh_l', [0.08, 0.28, 0], [0.08, 0.05, 0]], ['foot_l', 'shin_l', [0.08, 0.05, 0], [0.08, 0.0, 0.08]],
  ['thigh_r', 'hips', [-0.08, 0.52, 0], [-0.08, 0.28, 0]], ['shin_r', 'thigh_r', [-0.08, 0.28, 0], [-0.08, 0.05, 0]], ['foot_r', 'shin_r', [-0.08, 0.05, 0], [-0.08, 0.0, 0.08]]
];
function segDist(p, a, b) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()))); return p.distanceTo(a.clone().addScaledVector(ab, t)); }
function buildRig(o) {
  const d = o.userData.d, inner = o.userData.inner; if (!inner) return;
  o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert();
  const geos = []; let mat = null;
  inner.traverse(c => { if (c.isMesh && !c.isSkinnedMesh) { let g = c.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); g.clearGroups(); geos.push(g); if (!mat) mat = Array.isArray(c.material) ? c.material[0] : c.material; } });
  if (!geos.length) return false;
  const geo = BufferGeometryUtils.mergeGeometries(geos, false); geos.forEach(g => g.dispose());
  geo.computeBoundingBox(); const bb = geo.boundingBox, H = bb.max.y - bb.min.y, W = Math.max(bb.max.x - bb.min.x, H * 0.5), cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2;
  const armW = Math.max(0.48, (bb.max.x - bb.min.x) / 2 / H); // T-pose models are wide: stretch the arms to the hands
  const P = ([x, y, z], isArm) => new THREE.Vector3(cx + x * H * (isArm ? armW / 0.48 : 1), bb.min.y + y * H, cz + z * H);
  const bones = {}, heads = {}, tails = {};
  RIG.forEach(([n, par, h, t]) => {
    const arm = /arm|hand/.test(n), b = new THREE.Bone(); b.name = n; heads[n] = P(h, arm); tails[n] = P(t, arm);
    if (par) { bones[par].add(b); b.position.copy(heads[n]).sub(heads[par]); } else b.position.copy(heads[n]);
    bones[n] = b;
  });
  const list = RIG.map(r => bones[r[0]]), skel = new THREE.Skeleton(list);
  const pos = geo.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i); const ds = RIG.map(([nm], j) => ({ j, d: segDist(v, heads[nm], tails[nm]) + 1e-4 })).sort((a, b) => a.d - b.d).slice(0, 3);
    let s = 0; ds.forEach(x => { x.w = 1 / Math.pow(x.d, 4); s += x.w; }); ds.forEach((x, k) => { si[i * 4 + k] = x.j; sw[i * 4 + k] = x.w / s; });
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  // weight paint edits
  if (d.wp) Object.keys(d.wp).forEach(bn => { const j = RIG.findIndex(r => r[0] === bn); if (j < 0) return; const m = d.wp[bn]; for (const vi in m) setWeight(geo, +vi, j, m[vi]); });
  const sm = new THREE.SkinnedMesh(geo, mat ? mat.clone() : new THREE.MeshStandardMaterial()); sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false;
  sm.add(bones.hips); sm.userData.rig = true;
  const hold = new THREE.Group(); hold.userData.rigRoot = true; hold.add(sm); o.add(hold);
  const pos0 = o.position.clone(), q0 = o.quaternion.clone(), s0 = o.scale.clone(); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
  o.updateMatrixWorld(true); sm.bind(skel, sm.matrixWorld);
  o.position.copy(pos0); o.quaternion.copy(q0); o.scale.copy(s0); o.updateMatrixWorld(true);
  inner.visible = false; o.userData.rigRoot = hold; o.userData.skin = sm;
  const helper = new THREE.SkeletonHelper(sm); helper.userData.helper = true; helper.material.depthTest = false; helper.material.toneMapped = false; o.add(helper); o.userData.skelHelper = helper;
  return true;
}
function setWeight(geo, vi, j, w) {
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight; let slot = -1, min = 9, ms = 0;
  for (let k = 0; k < 4; k++) { if (si.getComponent(vi, k) === j) slot = k; const x = sw.getComponent(vi, k); if (x < min) { min = x; ms = k; } }
  if (slot < 0) { slot = ms; si.setComponent(vi, slot, j); }
  sw.setComponent(vi, slot, Math.max(0, Math.min(1, w)));
  let s = 0; for (let k = 0; k < 4; k++) if (k !== slot) s += sw.getComponent(vi, k);
  const rest = 1 - sw.getComponent(vi, slot);
  for (let k = 0; k < 4; k++) if (k !== slot) sw.setComponent(vi, k, s > 1e-6 ? sw.getComponent(vi, k) / s * rest : (k === (slot + 1) % 4 ? rest : 0));
  si.needsUpdate = sw.needsUpdate = true;
}
ST.on('added', o => { const d = o.userData.d; if (o.userData.st && o.userData.st.type === 'model' && d && d.rig) buildRig(o); });
ST.autoRig = function (o) {
  o = o || ST.sel; if (!o || o.userData.st.type !== 'model') return ST.toast('Select an imported (not rigged) model');
  let skinned = false; o.traverse(c => { if (c.isSkinnedMesh && !c.userData.rig) skinned = true; }); if (skinned) return ST.toast('This model already has its own rig – use Pose mode');
  if (o.userData.d.rig) return ST.toast('Already rigged');
  o.userData.d.rig = 'humanoid'; if (!buildRig(o)) { delete o.userData.d.rig; return ST.toast('No mesh found to rig'); }
  ST.commit('Auto-rig'); ST.refresh(); ST.toast('Rigged with ' + RIG.length + ' bones (T/A-pose, facing +Z works best). Use Pose mode to pose and key it.', 4000);
};

/* pose mode: pick a bone, rotate it with the gizmo, key it */
const PS = { bone: null, obj: null };
function bonesOf(o) { const a = []; o.traverse(c => { if (c.isBone && !/leaf/.test(c.name)) a.push(c); }); return a; }
function selectBone(b) { PS.bone = b; if (b) { ST.gizmo.attach(b); ST.gizmo.setMode('rotate'); ST.gizmo.setSpace('local'); } else ST.gizmo.detach(); ST.hud(); if (ST.curTab() === 'animate') ST.refresh(); }
ST.addMode('pose', 'Pose', {
  canEnter() { const o = ST.sel; if (!o || !bonesOf(o).length) { ST.toast('Select a character or rigged model (Animate → Auto-rig for others)'); return false; } return true; },
  enter() { PS.obj = ST.sel; if (PS.obj.userData.skelHelper) PS.obj.userData.skelHelper.visible = true; selectBone(null); ST.showTab('animate'); },
  exit() { ST.gizmo.detach(); ST.gizmo.setSpace('world'); PS.obj = null; PS.bone = null; },
  tap(e) {
    const o = PS.obj; if (!o) return true; const cam = ST.activeCamera(), r = ST.renderer.domElement.getBoundingClientRect(); let best = null, bd = ST.isTouch ? 40 : 24;
    o.updateMatrixWorld(true);
    bonesOf(o).forEach(b => { const p = b.getWorldPosition(new THREE.Vector3()).project(cam); const x = (p.x + 1) / 2 * r.width + r.left, y = (1 - p.y) / 2 * r.height + r.top; const dd = Math.hypot(x - e.clientX, y - e.clientY); if (dd < bd) { bd = dd; best = b; } });
    selectBone(best); return true;
  },
  hud() { return 'Pose mode · ' + (PS.bone ? 'bone ' + PS.bone.name + ' – rotate it, then ◆ Key' : 'tap a joint to pick a bone'); }
});
ST.gizmo.addEventListener('mouseUp', () => { if (ST.mode === 'pose' && PS.bone && ST.anim.auto) keyBone(); });
function keyBone(b) { b = b || PS.bone; const o = PS.obj; if (!o) return; const list = b ? [b] : bonesOf(o); const ch = []; list.forEach(x => ch.push('b:' + x.name + ':rx', 'b:' + x.name + ':ry', 'b:' + x.name + ':rz')); ST.setKey(o, ch); ST.commit(b ? 'Key bone' : 'Key pose'); updateBar(); ST.toast(b ? '◆ Bone ' + b.name : '◆ Whole pose keyed', 900); }

/* weight paint mode */
const WP = { obj: null, bone: 'chest', radius: 50, str: 0.3, sub: false, mat: null, old: null };
function wpColors() {
  const sm = WP.obj && WP.obj.userData.skin; if (!sm) return; const g = sm.geometry, j = RIG.findIndex(r => r[0] === WP.bone), n = g.attributes.position.count;
  let col = g.attributes.color; if (!col) { col = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('color', col); }
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (g.attributes.skinIndex.getComponent(i, k) === j) w = g.attributes.skinWeight.getComponent(i, k); c.setHSL((1 - w) * 0.66, 1, 0.5); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true; ST.dirty();
}
ST.addMode('weight', 'Weight paint', {
  canEnter() { const o = ST.sel; if (!o || !o.userData.skin) { ST.toast('Auto-rig a model first (Animate tab)'); return false; } return true; },
  enter() { WP.obj = ST.sel; const sm = WP.obj.userData.skin; WP.old = sm.material; WP.mat = new THREE.MeshBasicMaterial({ vertexColors: true }); sm.material = WP.mat; wpColors(); ST.showTab('animate'); },
  exit() { const sm = WP.obj && WP.obj.userData.skin; if (sm) sm.material = WP.old; WP.obj = null; ST.commit('Weight paint'); },
  down(e) { return paint(e, true); }, move(e) { paint(e); }, up() { ST.commit('Weight stroke'); }, tap() { return true; },
  hud() { return 'Weight paint · bone ' + WP.bone + ' (red = 1, blue = 0) · drag on the model'; }
});
function paint(e, first) {
  const sm = WP.obj && WP.obj.userData.skin; if (!sm) return false;
  ST.ray.setFromCamera(ST.ndc(e.clientX, e.clientY), ST.activeCamera()); const h = ST.ray.intersectObject(sm, false)[0]; if (!h) return false;
  const g = sm.geometry, j = RIG.findIndex(r => r[0] === WP.bone), pos = g.attributes.position, v = new THREE.Vector3();
  const lp = sm.worldToLocal(h.point.clone()), R = WP.radius * (2 * h.distance * Math.tan(THREE.MathUtils.degToRad(ST.activeCamera().fov / 2)) / ST.renderer.domElement.clientHeight);
  const d = WP.obj.userData.d; d.wp = d.wp || {}; const m = d.wp[WP.bone] = d.wp[WP.bone] || {};
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const dist = v.distanceTo(lp); if (dist > R) continue; const f = 1 - dist / R; let w = 0; for (let k = 0; k < 4; k++) if (g.attributes.skinIndex.getComponent(i, k) === j) w = g.attributes.skinWeight.getComponent(i, k); w = Math.max(0, Math.min(1, w + (WP.sub ? -1 : 1) * WP.str * f * 0.5)); setWeight(g, i, j, w); m[i] = +w.toFixed(3); }
  wpColors(); return true;
}

/* ---------- timeline bar ---------- */
const vpw = ST.$('vpw');
const bar = el('div', { id: 'tbar', style: 'position:absolute;left:0;right:0;bottom:0;height:46px;display:flex;align-items:center;gap:6px;padding:4px 8px;background:rgba(29,31,36,.94);border-top:1px solid #3b404a;z-index:5' });
const bPlay = el('button', { class: 'b sm', text: '▶', title: 'Play (space)', onclick: () => togglePlay() });
const bKey = el('button', { class: 'b sm', text: '◆', title: 'Key the selection at this time (I)', onclick: () => keySel() });
const bAuto = el('button', { class: 'b sm', text: '● Auto', title: 'Auto-key: moving something adds a key', onclick: () => { ST.anim.auto = !ST.anim.auto; bAuto.classList.toggle('on', ST.anim.auto); } });
const tLab = el('span', { class: 'muted', style: 'min-width:64px;font-variant-numeric:tabular-nums' });
const track = el('div', { style: 'position:relative;flex:1 1 auto;height:34px;touch-action:none;cursor:pointer' });
const tcv = el('canvas', { style: 'position:absolute;inset:0;width:100%;height:100%' }); track.append(tcv);
bar.append(bPlay, tLab, track, bKey, bAuto); vpw.append(bar);
ST.$('hud').style.bottom = '52px'; const mb = document.getElementById('mbar'); if (mb) mb.style.bottom = '70px';
const range = () => [ST.frameStart / ST.fps, ST.frameEnd / ST.fps];
function updateBar() {
  const [a, b] = range(); tLab.textContent = ST.time.toFixed(2) + 's / ' + Math.round(ST.time * ST.fps);
  const w = track.clientWidth, h = track.clientHeight; if (!w) return; const dpr = devicePixelRatio || 1;
  if (tcv.width !== w * dpr) { tcv.width = w * dpr; tcv.height = h * dpr; }
  const g = tcv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.fillStyle = '#1b1d22'; g.fillRect(0, 8, w, h - 16);
  const X = t => (t - a) / Math.max(1e-6, b - a) * w;
  g.fillStyle = '#6b7280'; g.font = '9px sans-serif';
  const step = (b - a) > 20 ? 5 : (b - a) > 6 ? 1 : 0.5; for (let t = Math.ceil(a / step) * step; t <= b; t += step) { g.fillRect(X(t), h - 10, 1, 6); }
  const o = ST.sel;
  if (o) { const st = o.userData.st.x && o.userData.st.x.strips; if (st) st.forEach(s => { g.fillStyle = 'rgba(78,161,255,.35)'; g.fillRect(X(s.start), 10, X(s.start + s.len) - X(s.start), h - 20); }); }
  keyTimes(o).forEach(t => { const x = X(t); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 5, h / 2); g.lineTo(x, h - 10); g.lineTo(x - 5, h / 2); g.closePath(); g.fill(); });
  { // v74: frame numbers
    const f0 = ST.frameStart, f1 = ST.frameEnd, px = w / Math.max(1, f1 - f0), sf = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(q => q * px >= 34) || 1200;
    g.fillStyle = '#8b93a1'; g.font = '9px sans-serif'; g.textAlign = 'center';
    for (let f = Math.ceil(f0 / sf) * sf; f <= f1; f += sf) { const x = (f - f0) * px; g.fillRect(x, 8, 1, 4); g.fillText(String(f), Math.min(w - 8, Math.max(8, x)), 7); }
    g.textAlign = 'left';
  }
  (ST.ramps || []).forEach(r => { g.fillStyle = 'rgba(176,123,255,.55)'; g.fillRect(X(r.at), 8, Math.max(2, X(r.at + r.len) - X(r.at)), 5); });
  g.fillStyle = '#ff8a3d'; g.fillRect(X(ST.time) - 1, 0, 2, h);
}
ST.updateBar = updateBar;
let scrubbing = false;
const scrubTo = e => { const r = track.getBoundingClientRect(), [a, b] = range(); let t = a + (e.clientX - r.left) / r.width * (b - a); t = Math.round(Math.max(a, Math.min(b, t)) * ST.fps) / ST.fps; ST.setTime(t); };
track.addEventListener('pointerdown', e => { scrubbing = true; track.setPointerCapture(e.pointerId); ST.playing = false; bPlay.textContent = '▶'; scrubTo(e); });
track.addEventListener('pointermove', e => { if (scrubbing) scrubTo(e); });
track.addEventListener('pointerup', () => { scrubbing = false; });
new ResizeObserver(updateBar).observe(track);
function togglePlay() { ST.playing = !ST.playing; bPlay.textContent = ST.playing ? '❚❚' : '▶'; if (ST.playing) { const [a, b] = range(); if (ST.time >= b - 1e-3) ST.setTime(a); } }
ST.togglePlay = togglePlay;
ST.on('tick', dt => {
  if (!ST.playing) return; const [a, b] = range(); let t = ST.time + dt;
  if (t > b) { if (ST.anim.loop) t = a + (t - b) % Math.max(0.01, b - a); else { t = b; togglePlay(); } }
  ST.setTime(t);
});
function keySel() {
  if (ST.mode === 'pose') return keyBone();
  const o = ST.sel; if (!o) return ST.toast('Select something to key');
  ST.setKey(o, keyChans(o)); ST.commit('Key'); updateBar(); ST.toast('◆ Key at ' + ST.time.toFixed(2) + 's', 900); if (ST.curTab() === 'animate') ST.refresh();
}
ST.keySel = keySel;
ST.gizmo.addEventListener('mouseUp', () => { if (ST.mode === 'object' && ST.anim.auto && ST.sel) { ST.setKey(ST.sel, keyChans(ST.sel)); ST.commit('Auto key'); updateBar(); } });
ST.on('key', e => { const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); togglePlay(); return true; } if (k === 'i') { keySel(); return true; } });
ST.on('select', updateBar);

/* ---------- Animate tab ---------- */
let graphCh = 'all';
ST.addTab('animate', 'Animate', function (p) {
  const pb = ST.ui.sec(p, 'Playback');
  ST.ui.num(pb, 'FPS', () => ST.fps, v => { const s = ST.frameStart / ST.fps, e = ST.frameEnd / ST.fps; ST.fps = Math.max(1, Math.min(120, Math.round(v))); ST.frameStart = Math.round(s * ST.fps); ST.frameEnd = Math.round(e * ST.fps); updateBar(); }, { step: 1 });
  ST.ui.num(pb, 'Start (s)', () => ST.frameStart / ST.fps, v => { ST.frameStart = Math.max(0, Math.round(v * ST.fps)); updateBar(); }, { step: 0.1 });
  ST.ui.num(pb, 'End (s)', () => ST.frameEnd / ST.fps, v => { ST.frameEnd = Math.max(ST.frameStart + 1, Math.round(v * ST.fps)); updateBar(); }, { step: 0.1 });
  ST.ui.check(pb, 'Loop playback', () => ST.anim.loop, v => { ST.anim.loop = v; });
  const o = ST.sel;
  if (ST.mode === 'pose' && PS.obj) {
    const b = ST.ui.sec(p, 'Pose · ' + PS.obj.userData.st.name);
    ST.ui.select(b, 'Bone', [['', '— tap a joint —']].concat(bonesOf(PS.obj).map(x => [x.name, x.name])), () => PS.bone ? PS.bone.name : '', v => selectBone(v ? boneOf(PS.obj, v) : null));
    if (PS.bone) { ST.ui.vec(b, 'Rotation °', () => ['x', 'y', 'z'].map(a => THREE.MathUtils.radToDeg(PS.bone.rotation[a])), a => PS.bone.rotation.set(...a.map(THREE.MathUtils.degToRad)), { step: 1, dp: 1 }); ST.ui.btns(b, [['◆ Key this bone', () => keyBone()], ['Reset bone', () => { PS.bone.rotation.set(0, 0, 0); if (PS.bone.userData.rest) PS.bone.quaternion.copy(PS.bone.userData.rest); ST.dirty(); }]]); }
    ST.ui.btns(p, [['◀ Object mode', () => ST.setMode('object'), 'pri']]);
  }
  if (ST.mode === 'weight' && WP.obj) {
    const b = ST.ui.sec(p, 'Weight paint');
    ST.ui.select(b, 'Bone', RIG.map(r => [r[0], r[0]]), () => WP.bone, v => { WP.bone = v; wpColors(); });
    ST.ui.range(b, 'Size (px)', () => WP.radius, v => { WP.radius = v; }, { min: 10, max: 200, step: 1, dp: 0 });
    ST.ui.range(b, 'Strength', () => WP.str, v => { WP.str = v; }, { min: 0.05, max: 1, step: 0.05 });
    ST.ui.check(b, 'Subtract', () => WP.sub, v => { WP.sub = v; });
    ST.ui.btns(p, [['◀ Object mode', () => ST.setMode('object'), 'pri']]);
    return;
  }
  if (!o) { p.append(el('p', { class: 'muted', text: 'Select an object, move the playhead, change it, then tap ◆ (or turn on ● Auto). Keys at two times animate smoothly between them.' })); return; }
  const id = o.userData.st.id, K = ST.anim.k[id] || {}, x = o.userData.st.x = o.userData.st.x || {};
  const kb = ST.ui.sec(p, 'Keys · ' + o.userData.st.name);
  ST.ui.btns(kb, [['◆ Key all', () => keySel()], ['◆ Location', () => { ST.setKey(o, ['px', 'py', 'pz']); ST.commit('Key'); ST.refresh(); updateBar(); }], ['◆ Rotation', () => { ST.setKey(o, ['rx', 'ry', 'rz']); ST.commit('Key'); ST.refresh(); updateBar(); }], ['◆ Scale', () => { ST.setKey(o, ['sx', 'sy', 'sz']); ST.commit('Key'); ST.refresh(); updateBar(); }],
    ['✕ Key here', () => { for (const ch in K) K[ch] = K[ch].filter(k => Math.abs(k.t - ST.time) > 1e-3); ST.commit('Delete key'); ST.refresh(); updateBar(); }], ['Clear all', () => { delete ST.anim.k[id]; ST.commit('Clear keys'); ST.refresh(); updateBar(); }, 'dan']]);
  const times = keyTimes(o);
  times.forEach(t => {
    const ks = []; for (const ch in K) K[ch].forEach(k => { if (Math.abs(k.t - t) < 1e-4) ks.push(k); });
    const r = ST.ui.row(kb, '◆ ' + t.toFixed(2) + 's', []);
    const s = el('select'); EASES.forEach(([v, n]) => s.append(el('option', { value: v, text: n }))); s.value = ks[0] ? ks[0].e : 'ease';
    s.onchange = () => { ks.forEach(k => { k.e = s.value; }); ST.commit('Ease'); drawGraph(); ST.setTime(ST.time); };
    r.append(s, el('button', { class: 'b sm', text: 'Go', onclick: () => ST.setTime(t) }), el('button', { class: 'b sm', text: '⇠', title: 'Move key earlier', onclick: () => { ks.forEach(k => { k.t = Math.max(0, +(k.t - 1 / ST.fps * 5).toFixed(4)); }); for (const ch in K) K[ch].sort((a, b) => a.t - b.t); ST.commit('Move key'); ST.refresh(); updateBar(); } }), el('button', { class: 'b sm', text: '⇢', title: 'Move key later', onclick: () => { ks.forEach(k => { k.t = +(k.t + 1 / ST.fps * 5).toFixed(4); }); for (const ch in K) K[ch].sort((a, b) => a.t - b.t); ST.commit('Move key'); ST.refresh(); updateBar(); } }));
  });
  if (!times.length) kb.append(el('p', { class: 'muted', text: 'No keys yet.' }));
  const gb = ST.ui.sec(p, 'Graph (curves & easing)');
  const chans = Object.keys(K);
  ST.ui.select(gb, 'Show', [['all', 'All channels']].concat(chans.map(c => [c, c])), () => graphCh, v => { graphCh = v; drawGraph(); });
  const gc = el('canvas', { style: 'width:100%;height:150px;background:#1b1d22;border-radius:8px;display:block' }); gb.append(gc);
  function drawGraph() {
    const w = gc.clientWidth || 300, h = 150, dpr = devicePixelRatio || 1; gc.width = w * dpr; gc.height = h * dpr; const g = gc.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const [a, b] = range(); const list = graphCh === 'all' ? chans : chans.filter(c => c === graphCh); const cols = ['#e5484d', '#4cc35a', '#3e8ef7', '#ffb02e', '#c86bff', '#3dd6d0'];
    list.forEach((ch, ci) => {
      const ks = K[ch]; if (!ks || !ks.length) return; let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 100; i++) { const v = interp(ks, a + (b - a) * i / 100); lo = Math.min(lo, v); hi = Math.max(hi, v); } if (hi - lo < 1e-6) { hi += 0.5; lo -= 0.5; }
      const Y = v => h - 10 - (v - lo) / (hi - lo) * (h - 20); g.strokeStyle = cols[ci % cols.length]; g.lineWidth = 1.5; g.beginPath();
      for (let i = 0; i <= 200; i++) { const t = a + (b - a) * i / 200, v = interp(ks, t); const xx = i / 200 * w; i ? g.lineTo(xx, Y(v)) : g.moveTo(xx, Y(v)); } g.stroke();
      g.fillStyle = '#ffd24a'; ks.forEach(k => { g.fillRect((k.t - a) / (b - a) * w - 3, Y(k.v) - 3, 6, 6); });
    });
    g.fillStyle = '#ff8a3d'; g.fillRect((ST.time - a) / (b - a) * w, 0, 1, h);
  }
  requestAnimationFrame(drawGraph);
  if (o.isPerspectiveCamera) {
    const cb = ST.ui.sec(p, 'Camera moves'); x.shake = x.shake || { amp: 0, freq: 6 };
    ST.ui.range(cb, 'Camera shake', () => x.shake.amp, v => { x.shake.amp = v; ST.setTime(ST.time); }, { min: 0, max: 3, step: 0.05 });
    ST.ui.range(cb, 'Shake speed', () => x.shake.freq, v => { x.shake.freq = v; ST.setTime(ST.time); }, { min: 0.5, max: 25, step: 0.5, dp: 1 });
    cb.append(el('p', { class: 'muted', text: 'Animate the camera like any object: keys on location/rotation/FOV, or follow a path below. Look through it with 🎥 Cam.' }));
  }
  const paths = ST.objects().filter(q => q.userData.st.type === 'path');
  const fb = ST.ui.sec(p, 'Follow a path', !x.follow);
  if (!paths.length) fb.append(el('p', { class: 'muted', text: 'Add a path first (＋ → Path), then pick it here.' }));
  else {
    x.follow = x.follow || { path: '', start: 0, end: 4, loop: false, orient: true, ease: 'ease', lift: 0 }; const f = x.follow;
    ST.ui.select(fb, 'Path', [['', '— off —']].concat(paths.map(q => [q.userData.st.id, q.userData.st.name])), () => f.path, v => { f.path = v; ST.setTime(ST.time); });
    ST.ui.num(fb, 'Start (s)', () => f.start, v => { f.start = v; ST.setTime(ST.time); }, { step: 0.1 });
    ST.ui.num(fb, 'End (s)', () => f.end, v => { f.end = v; ST.setTime(ST.time); }, { step: 0.1 });
    ST.ui.num(fb, 'Height offset', () => f.lift || 0, v => { f.lift = v; ST.setTime(ST.time); }, { step: 0.05 });
    ST.ui.select(fb, 'Speed curve', EASES.filter(e => e[0] !== 'hold'), () => f.ease || 'linear', v => { f.ease = v; ST.setTime(ST.time); });
    ST.ui.check(fb, 'Face along path', () => f.orient !== false, v => { f.orient = v; ST.setTime(ST.time); });
    ST.ui.check(fb, 'Loop', () => !!f.loop, v => { f.loop = v; ST.setTime(ST.time); });
  }
  const clips = o.userData.clips || [];
  if (clips.length) {
    const ab = ST.ui.sec(p, 'Actions (' + clips.length + ' clips)'); x.strips = x.strips || [];
    x.strips.forEach((s, i) => {
      const r = ST.ui.row(ab, (i + 1) + '.', []); const cs = el('select'); clips.forEach(c => cs.append(el('option', { value: c.name, text: c.name.replace(/_/g, ' ') }))); cs.value = s.clip; cs.onchange = () => { s.clip = cs.value; ST.commit('Action'); ST.setTime(ST.time); };
      r.append(cs, el('button', { class: 'b sm dan', text: '✕', onclick: () => { x.strips.splice(i, 1); ST.commit('Remove action'); ST.refresh(); ST.setTime(ST.time); } }));
      const r2 = ST.ui.row(ab, '', []); r2.firstChild && r2.firstChild.remove();
      [['start', 'at', 0.1], ['len', 'for', 0.1], ['speed', '×', 0.05]].forEach(([k, lab, step]) => { r2.append(el('span', { class: 'muted', text: lab })); const n = el('input', { class: 'num', value: s[k] ?? 1, inputmode: 'decimal' }); n.onchange = () => { s[k] = Math.max(k === 'start' ? -100 : 0.05, parseFloat(n.value) || 0); ST.commit('Action'); ST.setTime(ST.time); updateBar(); }; r2.append(n); });
    });
    ST.ui.btns(ab, [['＋ Action at playhead', () => { const last = x.strips[x.strips.length - 1]; x.strips.push({ clip: (clips.find(c => /Walk/.test(c.name)) || clips[0]).name, start: last ? +(last.start + last.len).toFixed(2) : +ST.time.toFixed(2), len: 2, speed: 1 }); ST.commit('Add action'); ST.refresh(); ST.setTime(ST.time); updateBar(); }]]);
    ab.append(el('p', { class: 'muted', text: 'Actions play in place and blend into each other (0.25 s). Move the character with keys or a path; combine a Walk action with a path to walk along it.' }));
  }
  if (o.userData.st.type === 'model' || o.userData.st.type === 'character') {
    const rb = ST.ui.sec(p, 'Rig');
    const has = bonesOf(o).length;
    ST.ui.btns(rb, [[has ? '🦴 Pose mode' : '🦴 Auto-rig (humanoid)', () => has ? ST.setMode('pose') : ST.autoRig(o)]].concat(o.userData.skin ? [['🎨 Weight paint', () => ST.setMode('weight')]] : []));
    if (o.userData.st.type === 'character') {
      const d = o.userData.d; ST.ui.select(rb, 'Hair', Array.from({ length: o.userData.hairCount || 0 }, (_, i) => [i, 'Style ' + (i + 1)]).concat([[-1, 'None']]), () => d.hair, v => { d.hair = +v; ST.replaceObjAsync(o); });
      ST.ui.check(rb, 'Beard', () => d.beard, v => { d.beard = v; ST.replaceObjAsync(o); });
    }
  }
}, 40);
ST.replaceObjAsync = async function (o) { const P = ST.serialize(); await ST.deserialize(P, true); ST.commit('Change'); };

/* ---------- save / load / export ---------- */
ST.on('save', P => { P.anim = { k: ST.anim.k, loop: ST.anim.loop }; });
ST.on('beforeLoad', () => { ST.anim.k = {}; });
ST.on('load', P => { ST.anim.k = (P.anim && P.anim.k) || {}; ST.anim.loop = P.anim ? P.anim.loop !== false : true; updateBar(); });
ST.on('duplicated', (n, oldId) => { if (ST.anim.k[oldId]) ST.anim.k[n.userData.st.id] = JSON.parse(JSON.stringify(ST.anim.k[oldId])); if (n.userData.st.x) n.userData.st.x = JSON.parse(JSON.stringify(n.userData.st.x)); });
ST.on('exportClips', (target) => {
  // bake every animated object (keys, paths, shake, actions) into one glTF clip sampled at the scene fps
  const [a, b] = range(), n = Math.max(2, Math.round((b - a) * ST.fps) + 1), objs = ST.objects().filter(o => ST.anim.k[o.userData.st.id] || (o.userData.st.x && (o.userData.st.x.follow || o.userData.st.x.strips || o.userData.st.x.shake)));
  if (!objs.length) return [];
  const bones = []; objs.forEach(o => { if (o.userData.st.x && o.userData.st.x.strips) bonesOf(o).forEach(bn => bones.push(bn)); else if (ST.anim.k[o.userData.st.id] && Object.keys(ST.anim.k[o.userData.st.id]).some(c => c[0] === 'b')) bonesOf(o).forEach(bn => bones.push(bn)); });
  const inside = n => { for (let q = n; q; q = q.parent) if (q === (target || ST.root)) return true; return false; };
  const nodes = objs.concat(bones).filter(inside); if (!nodes.length) return [];
  const _n = nodes, times = new Float32Array(n), P = nodes.map(() => new Float32Array(n * 3)), Q = nodes.map(() => new Float32Array(n * 4)), S = nodes.map(() => new Float32Array(n * 3));
  const t0 = ST.time;
  for (let i = 0; i < n; i++) { const t = a + i / ST.fps; times[i] = t - a; evaluate(t); nodes.forEach((o, j) => { o.position.toArray(P[j], i * 3); o.quaternion.toArray(Q[j], i * 4); o.scale.toArray(S[j], i * 3); }); }
  evaluate(t0);
  const tracks = []; nodes.forEach((o, j) => { tracks.push(new THREE.VectorKeyframeTrack(o.uuid + '.position', times, P[j]), new THREE.QuaternionKeyframeTrack(o.uuid + '.quaternion', times, Q[j]), new THREE.VectorKeyframeTrack(o.uuid + '.scale', times, S[j])); });
  return [new THREE.AnimationClip('Studio', (b - a), tracks)];
});
