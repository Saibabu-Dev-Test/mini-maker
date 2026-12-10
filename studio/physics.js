/* Mini Maker Studio - rigid-body physics (cannon-es, vendored MIT) baked to a per-frame cache: fall, collide, bounce,
   and shatter/destruction (three.js ConvexObjectBreaker pieces become their own bodies on impact or at a set time).
   Playback and the final render read the cache, so results are identical every time. */
import ST from './app.js';
import { ConvexObjectBreaker } from './lib/addons.js';
const THREE = ST.THREE, el = ST.el;
let CANNON = null;
async function lib() { if (!CANNON) CANNON = await import('./lib/phys.js'); return CANNON; }

ST.physCfg = { gravity: -9.81, ground: true, sub: 4 };
let cache = null, stale = true;
const fxGroup = new THREE.Group(); fxGroup.name = 'ST-phys'; ST.scene.add(fxGroup);
const phys = o => o.userData.st.x && o.userData.st.x.phys && o.userData.st.x.phys.mode && o.userData.st.x.phys.mode !== 'off' ? o.userData.st.x.phys : null;
ST.on('changed', l => { if (!/Key|Bake/.test(l || '')) stale = true; });
ST.on('load', () => { stale = true; clearFrags(); cache = null; });
function clearFrags() { fxGroup.children.slice().forEach(c => { fxGroup.remove(c); c.geometry && c.geometry.dispose(); }); }

function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function shapeFor(C, o) {
  const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), g = o.userData.geo;
  const ws = o.getWorldScale(new THREE.Vector3());
  if (g && g.prim === 'sphere' || g && g.prim === 'ico') { const r = (g.p && g.p.r || 0.6) * Math.max(ws.x, ws.y, ws.z); return { shape: new C.Sphere(r), off: box.getCenter(new THREE.Vector3()).sub(o.getWorldPosition(new THREE.Vector3())) }; }
  // box in the object's own orientation: use local bounding box scaled
  const lb = new THREE.Box3(); o.traverse(c => { if (c.isMesh && c.geometry) { c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox.clone(); if (c !== o) b.applyMatrix4(c.matrixWorld.clone().premultiply(o.matrixWorld.clone().invert())); lb.union(b); } });
  const ls = lb.getSize(new THREE.Vector3()).multiply(ws), lc = lb.getCenter(new THREE.Vector3()).multiply(ws);
  return { shape: new C.Box(new C.Vec3(Math.max(0.01, ls.x / 2), Math.max(0.01, ls.y / 2), Math.max(0.01, ls.z / 2))), off: lc, local: true };
}
ST.bakePhysics = async function (quiet) {
  const objs = ST.objects().filter(phys); clearFrags();
  if (!objs.length) { cache = null; stale = false; if (!quiet) ST.toast('No physics objects (Object tab → Physics)'); return; }
  const C = await lib();
  const fps = ST.fps, t0 = ST.frameStart / fps, t1 = ST.frameEnd / fps, n = Math.max(1, Math.round((t1 - t0) * fps)) + 1;
  const keepT = ST.time; ST.evaluate(t0);
  const world = new C.World({ gravity: new C.Vec3(0, ST.physCfg.gravity, 0) }); world.allowSleep = true;
  world.defaultContactMaterial.friction = 0.4; world.defaultContactMaterial.restitution = 0.25;
  if (ST.physCfg.ground) { const gb = new C.Body({ mass: 0, shape: new C.Plane() }); gb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(gb); }
  const R0 = Math.random; Math.random = seeded(12345); // shatter pieces are the same every bake
  const bodies = [];
  try {
    objs.forEach(o => {
      const p = phys(o); o.updateMatrixWorld(true);
      const { shape, off, local } = shapeFor(C, o);
      const b = new C.Body({ mass: p.mode === 'static' ? 0 : Math.max(0.01, p.mass ?? 1), material: new C.Material({ friction: p.friction ?? 0.4, restitution: p.bounce ?? 0.3 }) });
      b.addShape(shape, local ? new C.Vec3(off.x, off.y, off.z) : new C.Vec3(0, 0, 0));
      const wp = o.getWorldPosition(new THREE.Vector3()), wq = o.getWorldQuaternion(new THREE.Quaternion());
      b.position.set(wp.x, wp.y, wp.z); b.quaternion.set(wq.x, wq.y, wq.z, wq.w);
      if (p.vel) b.velocity.set(...p.vel); if (p.spin) b.angularVelocity.set(...p.spin);
      b.linearDamping = 0.05; b.angularDamping = 0.08;
      world.addBody(b); bodies.push({ o, b, p, data: new Float32Array(n * 7), alive: true, broken: -1 });
      if (p.shatter) b.addEventListener('collide', e => { const rec = bodies.find(x => x.b === b); if (!rec || rec.broken >= 0 || rec.pending) return; const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v >= (p.shatterSpeed ?? 2)) { const cp = e.contact.bi === b ? e.contact.ri.vadd(e.contact.bi.position) : e.contact.rj.vadd(e.contact.bj.position); rec.pending = { point: new THREE.Vector3(cp.x, cp.y, cp.z), normal: new THREE.Vector3(e.contact.ni.x, e.contact.ni.y, e.contact.ni.z) }; } });
    });
    const frags = [];
    const breaker = new ConvexObjectBreaker(0.05, 0.0001);
    const shatter = (rec, f, point, normal) => {
      const o = rec.o, b = rec.b; rec.broken = f; world.removeBody(b);
      const src = o.isMesh ? o : (() => { let m = null; o.traverse(c => { if (!m && c.isMesh) m = c; }); return m; })(); if (!src) return;
      const geo = src.geometry.index ? src.geometry.toNonIndexed() : src.geometry.clone(); geo.deleteAttribute('normal'); geo.computeVertexNormals();
      const ws = src.getWorldScale(new THREE.Vector3()); geo.scale(ws.x, ws.y, ws.z);
      const m = new THREE.Mesh(geo, src.material); m.position.set(b.position.x, b.position.y, b.position.z); m.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); m.updateMatrixWorld(true);
      breaker.prepareBreakableObject(m, rec.p.mass ?? 1, new THREE.Vector3(b.velocity.x, b.velocity.y, b.velocity.z), new THREE.Vector3(), true);
      const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).length(); breaker.minSizeForBreak = size / Math.max(2, Math.sqrt(rec.p.pieces || 12));
      let pieces = breaker.subdivideByImpact(m, point || m.position.clone(), normal || new THREE.Vector3(0, 1, 0), 2, 3);
      pieces = pieces.slice(0, 80);
      pieces.forEach((pc, i) => {
        pc.geometry.computeBoundingBox(); const c = pc.geometry.boundingBox.getCenter(new THREE.Vector3()); pc.geometry.translate(-c.x, -c.y, -c.z); pc.position.add(c.applyQuaternion(pc.quaternion));
        const hs = pc.geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
        const fb = new C.Body({ mass: Math.max(0.01, (rec.p.mass ?? 1) / pieces.length), shape: new C.Box(new C.Vec3(Math.max(0.005, hs.x), Math.max(0.005, hs.y), Math.max(0.005, hs.z))) });
        fb.position.set(pc.position.x, pc.position.y, pc.position.z); fb.quaternion.set(pc.quaternion.x, pc.quaternion.y, pc.quaternion.z, pc.quaternion.w);
        const out = pc.position.clone().sub(point || m.position).normalize().multiplyScalar(rec.p.force ?? 2.5);
        fb.velocity.set(b.velocity.x * 0.5 + out.x, Math.abs(b.velocity.y) * 0.2 + out.y + 1, b.velocity.z * 0.5 + out.z); fb.angularVelocity.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
        world.addBody(fb);
        const mesh = new THREE.Mesh(pc.geometry, src.material); mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; mesh.userData.helperless = true; fxGroup.add(mesh);
        const data = new Float32Array(n * 7); for (let k = 0; k < f; k++) data[k * 7 + 6] = NaN; // hidden before the break
        frags.push({ body: fb, mesh, data, from: f, parent: o.userData.st.id });
      });
    };
    const dt = 1 / fps;
    for (let f = 0; f < n; f++) {
      const t = t0 + f * dt;
      bodies.forEach(rec => { if (rec.broken < 0 && rec.p.shatter && rec.p.shatterAt > 0 && t >= rec.p.shatterAt) shatter(rec, f, null, null); if (rec.broken < 0 && rec.pending) { const pd = rec.pending; rec.pending = null; shatter(rec, f, pd.point, pd.normal); } });
      bodies.forEach(rec => { const b = rec.b, d = rec.data; d[f * 7] = b.position.x; d[f * 7 + 1] = b.position.y; d[f * 7 + 2] = b.position.z; d[f * 7 + 3] = b.quaternion.x; d[f * 7 + 4] = b.quaternion.y; d[f * 7 + 5] = b.quaternion.z; d[f * 7 + 6] = rec.broken >= 0 && f >= rec.broken ? NaN : b.quaternion.w; });
      frags.forEach(fr => { if (f < fr.from) return; const b = fr.body, d = fr.data; d[f * 7] = b.position.x; d[f * 7 + 1] = b.position.y; d[f * 7 + 2] = b.position.z; d[f * 7 + 3] = b.quaternion.x; d[f * 7 + 4] = b.quaternion.y; d[f * 7 + 5] = b.quaternion.z; d[f * 7 + 6] = b.quaternion.w; });
      world.step(dt / ST.physCfg.sub, dt, ST.physCfg.sub);
      if (f % 30 === 0 && !quiet) { ST.busy(true, 'Baking physics… ' + Math.round(f / n * 100) + '%', f / n); await new Promise(r => setTimeout(r, 0)); }
    }
    cache = { t0, fps, n, bodies: bodies.filter(r => r.p.mode !== 'static').map(r => ({ id: r.o.userData.st.id, data: r.data })), frags };
    stale = false;
  } finally { Math.random = R0; if (!quiet) ST.busy(false); }
  ST.setTime(keepT);
  if (!quiet) ST.toast('Physics baked: ' + cache.bodies.length + ' bodies' + (cache.frags.length ? ', ' + cache.frags.length + ' pieces' : ''));
};
ST.physStale = () => stale && ST.objects().some(phys);
const q = new THREE.Quaternion(), p = new THREE.Vector3(), q2 = new THREE.Quaternion(), p2 = new THREE.Vector3();
function sample(d, ft, n) {
  const f0 = Math.max(0, Math.min(n - 1, Math.floor(ft))), f1 = Math.min(n - 1, f0 + 1), u = Math.max(0, Math.min(1, ft - f0));
  if (isNaN(d[f0 * 7 + 6])) return false;
  p.set(d[f0 * 7], d[f0 * 7 + 1], d[f0 * 7 + 2]); q.set(d[f0 * 7 + 3], d[f0 * 7 + 4], d[f0 * 7 + 5], d[f0 * 7 + 6]);
  if (!isNaN(d[f1 * 7 + 6]) && u > 0) { p2.set(d[f1 * 7], d[f1 * 7 + 1], d[f1 * 7 + 2]); q2.set(d[f1 * 7 + 3], d[f1 * 7 + 4], d[f1 * 7 + 5], d[f1 * 7 + 6]); p.lerp(p2, u); q.slerp(q2, u); }
  return true;
}
ST.onEval(t => {
  if (!cache) return;
  if (stale) { cache.frags.forEach(fr => { fr.mesh.visible = false; }); ST.objects().forEach(o => { if (o.userData.physHidden) { o.visible = true; o.userData.physHidden = false; } }); return; } const ft = (t - cache.t0) * cache.fps;
  cache.bodies.forEach(b => {
    const o = ST.byId(b.id); if (!o) return;
    const ok = sample(b.data, ft, cache.n); o.userData.physHidden = !ok;
    if (!ok) { o.visible = false; return; } o.visible = o.userData.st.vis !== false;
    const par = o.parent; par.updateMatrixWorld(true); const inv = par.matrixWorld.clone().invert();
    const m = new THREE.Matrix4().compose(p, q, o.getWorldScale(new THREE.Vector3())).premultiply(inv); m.decompose(o.position, o.quaternion, new THREE.Vector3());
  });
  cache.frags.forEach(fr => { const ok = ft >= fr.from && sample(fr.data, ft, cache.n); fr.mesh.visible = ok; if (ok) { fr.mesh.position.copy(p); fr.mesh.quaternion.copy(q); } });
});
// objects hidden by a shatter must come back when the cache is cleared
ST.clearPhysics = () => { cache = null; clearFrags(); ST.objects().forEach(o => { if (o.userData.physHidden) { o.visible = true; o.userData.physHidden = false; } }); ST.setTime(ST.time); };

/* ---------- UI ---------- */
ST.on('objectPanel', (pn, o) => {
  if (!(o.isMesh || o.userData.st.type === 'model')) return;
  const x = o.userData.st.x = o.userData.st.x || {}; const P = x.phys = x.phys || { mode: 'off', mass: 1, bounce: 0.3, friction: 0.4, shatter: false, shatterSpeed: 2, pieces: 12, force: 2.5, shatterAt: 0 };
  const b = ST.ui.sec(pn, 'Physics', P.mode === 'off');
  ST.ui.select(b, 'Body', [['off', 'None'], ['dynamic', 'Falls / moves (dynamic)'], ['static', 'Solid, does not move']], () => P.mode, v => { P.mode = v; ST.refresh(); });
  if (P.mode === 'dynamic') {
    ST.ui.num(b, 'Mass (kg)', () => P.mass, v => { P.mass = Math.max(0.01, v); }, { step: 0.1 });
    ST.ui.vec(b, 'Start velocity', () => P.vel || [0, 0, 0], a => { P.vel = a; }, { step: 0.1 });
    ST.ui.vec(b, 'Start spin', () => P.spin || [0, 0, 0], a => { P.spin = a; }, { step: 0.1 });
  }
  if (P.mode !== 'off') { ST.ui.range(b, 'Bounciness', () => P.bounce, v => { P.bounce = v; }); ST.ui.range(b, 'Friction', () => P.friction, v => { P.friction = v; }); }
  if (P.mode === 'dynamic' && o.isMesh) {
    ST.ui.check(b, 'Shatter (destruction)', () => P.shatter, v => { P.shatter = v; ST.refresh(); });
    if (P.shatter) { ST.ui.range(b, 'Break at impact ≥ (m/s)', () => P.shatterSpeed, v => { P.shatterSpeed = v; }, { min: 0.2, max: 20, step: 0.1, dp: 1 }); ST.ui.num(b, 'Or break at time (s, 0=off)', () => P.shatterAt || 0, v => { P.shatterAt = Math.max(0, v); }, { step: 0.1 }); ST.ui.range(b, 'Pieces (about)', () => P.pieces, v => { P.pieces = Math.round(v); }, { min: 4, max: 60, step: 1, dp: 0 }); ST.ui.range(b, 'Burst force', () => P.force, v => { P.force = v; }, { min: 0, max: 10, step: 0.1, dp: 1 }); b.append(el('p', { class: 'muted', text: 'Shatter works best on convex shapes (cube, sphere, cylinder).' })); }
  }
  if (P.mode !== 'off') ST.ui.btns(b, [['⚙ Bake physics', () => ST.bakePhysics()], ['Clear bake', () => ST.clearPhysics()]]);
});
ST.on('fxPanel', pn => {
  const b = ST.ui.sec(pn, 'Physics simulation');
  const n = ST.objects().filter(phys).length;
  b.append(el('p', { class: 'muted', text: n ? n + ' physics object(s). ' + (stale ? 'Needs baking.' : 'Baked.') : 'Make an object fall, bounce or shatter: select it → Object tab → Physics.' }));
  ST.ui.check(b, 'Ground collides', () => ST.physCfg.ground, v => { ST.physCfg.ground = v; stale = true; });
  ST.ui.num(b, 'Gravity (m/s²)', () => ST.physCfg.gravity, v => { ST.physCfg.gravity = v; stale = true; }, { step: 0.1 });
  ST.ui.btns(b, [['⚙ Bake physics', () => ST.bakePhysics()], ['Clear bake', () => ST.clearPhysics()]]);
});
ST.on('save', P => { P.physics = Object.assign({}, ST.physCfg); });
ST.on('load', P => { Object.assign(ST.physCfg, { gravity: -9.81, ground: true, sub: 4 }, P.physics || {}); });
// playing auto-bakes when something changed
ST.on('tick', () => { if (ST.playing && ST.physStale() && !ST._baking) { ST._baking = true; ST.bakePhysics(true).finally(() => { ST._baking = false; }); } });
