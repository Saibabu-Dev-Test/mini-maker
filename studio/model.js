/* Mini Maker Studio - modelling: editable polygon meshes, modifiers (mirror, subdivision), edit mode
   (vertex / edge / face, extrude, inset, bevel, loop cut, merge, fill, delete), sculpt mode (draw, smooth,
   grab, inflate, flatten, pinch), import GLB/GLTF/OBJ/FBX, export GLB. */
import ST from './app.js';
import * as PMx from './polymesh.js';
import { GLTFLoader, OBJLoader, FBXLoader, GLTFExporter, SkeletonUtils, MeshoptDecoder } from './lib/addons.js';
const { PM, EK, EA } = PMx;
const THREE = ST.THREE, el = ST.el;

/* ---------- display geometry ---------- */
function basePM(o) {
  if (o.userData.pm) return o.userData.pm;
  const g = o.userData.geo;
  const tg = ST.geoFrom(g); const pm = PMx.fromThreeGeometry(tg); tg.dispose(); return pm;
}
function evalPM(o, skipMods) {
  let pm = basePM(o);
  if (!skipMods) for (const m of (o.userData.mods || [])) {
    if (m.off) continue;
    if (m.type === 'mirror') pm = PMx.mirror(pm, m.axis, m.merge);
    else if (m.type === 'subsurf') for (let i = 0; i < Math.min(4, m.levels || 1); i++) pm = PMx.subdivide(pm, false);
  }
  return pm;
}
function geomFromPM(pm, shade, angle) {
  const a = PMx.toArrays(pm, shade, angle), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(a.nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2));
  if (a.index) g.setIndex(new THREE.BufferAttribute(a.index, 1));
  g.userData.triFace = a.triFace; g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
ST.meshRebuild = function (o, opt) {
  opt = opt || {};
  const mods = (o.userData.mods || []).filter(m => !m.off);
  let g;
  if (!o.userData.pm && !mods.length && o.userData.geo && o.userData.geo.prim) g = ST.geoFrom(o.userData.geo);
  else g = geomFromPM(evalPM(o, opt.base), opt.shade || o.userData.shade || 'auto', o.userData.angle);
  if (o.geometry) o.geometry.dispose();
  o.geometry = g; ST.emit('geoChanged', o); ST.dirty();
};
ST.toPoly = function (o) { if (!o.userData.pm) { o.userData.pm = basePM(o); o.userData.geo = { poly: true }; } return o.userData.pm; };

const meshCreate = ST.types.mesh.create, meshSave = ST.types.mesh.save;
ST.types.mesh.create = function (d) {
  const m = meshCreate.call(this, d.geo && d.geo.poly ? { geo: { prim: 'cube', p: {} }, mat: d.mat, mods: d.mods } : d);
  m.userData.shade = d.shade || 'auto'; m.userData.angle = d.angle ?? 35; m.userData.mods = (d.mods || []).map(x => Object.assign({}, x));
  if (d.geo && d.geo.poly) { m.userData.pm = PM.from(d.geo.poly); m.userData.geo = { poly: true }; }
  if (m.userData.pm || m.userData.mods.length) ST.meshRebuild(m);
  return m;
};
ST.types.mesh.save = function (o) {
  const d = meshSave.call(this, o);
  if (o.userData.pm) d.geo = { poly: o.userData.pm.toJSON() };
  d.shade = o.userData.shade; d.angle = o.userData.angle; d.mods = (o.userData.mods || []).map(x => Object.assign({}, x));
  return d;
};
ST.types.mesh.iconOf = o => o.userData.pm ? '◈' : '▣';

/* modifiers + shading in the Object tab */
ST.on('objectPanel', (p, o) => {
  if (!(o.isMesh && o.userData.st.type === 'mesh')) return;
  const b = ST.ui.sec(p, 'Modifiers & shading');
  ST.ui.select(b, 'Shading', [['auto', 'Auto smooth'], ['smooth', 'Smooth'], ['flat', 'Flat']], () => o.userData.shade || 'auto', v => { o.userData.shade = v; ST.toPoly(o); ST.meshRebuild(o); });
  if ((o.userData.shade || 'auto') === 'auto') ST.ui.range(b, 'Smooth angle', () => o.userData.angle ?? 35, v => { o.userData.angle = v; ST.meshRebuild(o); }, { min: 1, max: 180, step: 1, dp: 0 });
  (o.userData.mods || []).forEach((m, i) => {
    const r = ST.ui.row(b, m.type === 'mirror' ? '🪞 Mirror' : '◍ Subdivision', []);
    if (m.type === 'mirror') { const s = el('select'); ['x', 'y', 'z'].forEach(a => s.append(el('option', { value: a, text: a.toUpperCase() }))); s.value = m.axis || 'x'; s.onchange = () => { m.axis = s.value; ST.meshRebuild(o); ST.commit('Mirror axis'); }; r.append(s); }
    else { const s = el('select'); [1, 2, 3].forEach(a => s.append(el('option', { value: a, text: 'Level ' + a }))); s.value = m.levels || 1; s.onchange = () => { m.levels = +s.value; ST.meshRebuild(o); ST.commit('Subdivision level'); }; r.append(s); }
    r.append(el('button', { class: 'b sm', text: m.off ? 'Off' : 'On', onclick: () => { m.off = !m.off; ST.meshRebuild(o); ST.commit('Modifier on/off'); ST.refresh(); } }));
    r.append(el('button', { class: 'b sm', text: 'Apply', onclick: () => applyMod(o, i) }));
    r.append(el('button', { class: 'b sm dan', text: '✕', onclick: () => { o.userData.mods.splice(i, 1); ST.meshRebuild(o); ST.commit('Remove modifier'); ST.refresh(); } }));
  });
  ST.ui.btns(b, [['＋ Mirror', () => addMod(o, { type: 'mirror', axis: 'x', merge: 0.001 })], ['＋ Subdivision', () => addMod(o, { type: 'subsurf', levels: 2 })], ['Edit mesh ▸', () => { ST.setMode('edit'); }], ['Sculpt ▸', () => { ST.setMode('sculpt'); }]]);
  const pm = o.userData.pm; if (pm) b.append(el('p', { class: 'muted', text: pm.nv + ' points · ' + pm.f.length + ' faces (before modifiers)' }));
});
function addMod(o, m) { ST.toPoly(o); (o.userData.mods = o.userData.mods || []).push(m); ST.meshRebuild(o); ST.commit('Add modifier'); ST.refresh(); }
function applyMod(o, i) {
  ST.toPoly(o); const mods = o.userData.mods, m = mods[i]; let pm = o.userData.pm;
  if (m.type === 'mirror') pm = PMx.mirror(pm, m.axis, m.merge); else for (let k = 0; k < (m.levels || 1); k++) pm = PMx.subdivide(pm, false);
  o.userData.pm = pm; mods.splice(i, 1); ST.meshRebuild(o); ST.commit('Apply modifier'); ST.refresh();
}

/* ---------- floating mode bar ---------- */
const bar = el('div', { id: 'mbar', style: 'position:absolute;left:60px;right:8px;bottom:26px;display:none;flex-wrap:wrap;gap:6px;z-index:4;align-items:center' });
ST.$('vpw').append(bar);
function showBar(items) { bar.innerHTML = ''; if (!items) { bar.style.display = 'none'; return; } bar.style.display = 'flex'; items.forEach(x => bar.append(x)); }
function bb(text, fn, on) { return el('button', { class: 'b sm' + (on ? ' on' : ''), text, onclick: fn, style: 'background:' + (on ? '' : 'rgba(48,52,60,.92)') }); }

/* ---------- EDIT MODE ---------- */
const E = ST.edit = { obj: null, sel: 'vert', V: new Set(), Ed: new Set(), F: new Set(), xray: false, amt: { extrude: 0.3, inset: 0.25, bevel: 0.08, cut: 0.5 } };
let overlay = null, pivot = null, dragStart = null;
function cageColors() { }
function buildOverlay() {
  const o = E.obj; if (!o) return;
  if (!overlay) { overlay = new THREE.Group(); overlay.userData.helper = true; overlay.renderOrder = 10; }
  overlay.children.forEach(c => { c.geometry.dispose(); c.material.dispose(); }); overlay.clear();
  if (overlay.parent !== o) o.add(overlay);
  const pm = o.userData.pm, n = pm.nv;
  // edges
  const edges = PMx.allEdges(pm), ep = new Float32Array(edges.size * 6), ec = new Float32Array(edges.size * 6); let i = 0;
  const selV = selectedVerts();
  edges.forEach(k => {
    const [a, b] = EA(k); ep.set(pm.p(a), i * 6); ep.set(pm.p(b), i * 6 + 3);
    const s = E.sel === 'edge' ? E.Ed.has(k) : (selV.has(a) && selV.has(b));
    const c = s ? [1, 0.55, 0.15] : [0.05, 0.05, 0.06]; ec.set(c, i * 6); ec.set(c, i * 6 + 3); i++;
  });
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('color', new THREE.BufferAttribute(ec, 3));
  const lines = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: !E.xray, transparent: true, opacity: 0.95, toneMapped: false }));
  lines.userData.helper = true; lines.renderOrder = 11; overlay.add(lines);
  if (E.sel === 'vert') {
    const pp = new Float32Array(pm.v), pc = new Float32Array(n * 3);
    for (let j = 0; j < n; j++) pc.set(selV.has(j) ? [1, 0.55, 0.15] : [0.02, 0.02, 0.02], j * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: ST.isTouch ? 9 : 6, sizeAttenuation: false, vertexColors: true, depthTest: !E.xray, toneMapped: false }));
    pts.userData.helper = true; pts.renderOrder = 12; overlay.add(pts);
  }
  if (E.F.size && E.sel === 'face') {
    const sub = new PM(pm.v, [...E.F].map(fi => pm.f[fi]).filter(Boolean));
    const a = PMx.toArrays(sub, 'flat'); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(a.pos, 3));
    const fm = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.35, depthTest: !E.xray, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
    fm.userData.helper = true; fm.userData.noPick = true; fm.renderOrder = 10; overlay.add(fm);
  }
  overlay.traverse(c => { c.userData.noPick = true; c.raycast = () => {}; });
  ST.dirty();
}
function selectedVerts() {
  const pm = E.obj && E.obj.userData.pm, s = new Set(); if (!pm) return s;
  if (E.sel === 'vert') E.V.forEach(i => s.add(i));
  else if (E.sel === 'edge') E.Ed.forEach(k => EA(k).forEach(i => s.add(i)));
  else E.F.forEach(fi => (pm.f[fi] || []).forEach(i => s.add(i)));
  return s;
}
function clearSel() { E.V.clear(); E.Ed.clear(); E.F.clear(); }
function refreshEdit(full) {
  const o = E.obj; if (!o) return;
  if (full !== false) ST.meshRebuild(o);
  buildOverlay(); placePivot(); ST.hud(); if (ST.curTab() === 'mesh') ST.refresh();
}
function placePivot() {
  const o = E.obj; if (!o) return;
  if (!pivot) { pivot = new THREE.Object3D(); pivot.userData.helper = true; pivot.userData.noPick = true; }
  if (pivot.parent !== o) o.add(pivot);
  const S = selectedVerts();
  if (!S.size || ST.tool === 'select') { ST.gizmo.detach(); return; }
  let c = [0, 0, 0]; S.forEach(i => { c = PMx.V.add(c, o.userData.pm.p(i)); }); c = PMx.V.mul(c, 1 / S.size);
  pivot.position.fromArray(c); pivot.quaternion.identity(); pivot.scale.set(1, 1, 1); pivot.updateMatrix();
  ST.gizmo.attach(pivot); ST.gizmo.setMode(ST.tool);
}
ST.gizmo.addEventListener('mouseDown', () => {
  if (ST.mode !== 'edit' || !E.obj) return;
  pivot.updateMatrix(); const S = [...selectedVerts()];
  dragStart = { inv: pivot.matrix.clone().invert(), verts: S, pos: S.map(i => E.obj.userData.pm.p(i)) };
});
ST.gizmo.addEventListener('objectChange', () => {
  if (ST.mode !== 'edit' || !dragStart) return;
  pivot.updateMatrix(); const M = pivot.matrix.clone().multiply(dragStart.inv), v = new THREE.Vector3(), pm = E.obj.userData.pm;
  dragStart.verts.forEach((i, j) => { v.fromArray(dragStart.pos[j]).applyMatrix4(M); pm.set(i, v.x, v.y, v.z); });
  ST.meshRebuild(E.obj); buildOverlay();
});
ST.gizmo.addEventListener('mouseUp', () => { if (ST.mode === 'edit') { dragStart = null; } });

/* picking elements */
function screenOf(o, p, cam, r) { const v = new THREE.Vector3(...p).applyMatrix4(o.matrixWorld).project(cam); return { x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top, z: v.z }; }
function pickElement(cx, cy) {
  const o = E.obj, pm = o.userData.pm, cam = ST.activeCamera(), r = ST.renderer.domElement.getBoundingClientRect();
  o.updateMatrixWorld();
  // depth test via a ray hit on the cage
  const tmp = new THREE.Mesh(geomFromPM(pm, 'flat'), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  tmp.matrixWorld.copy(o.matrixWorld); tmp.matrixAutoUpdate = false;
  ST.ray.setFromCamera(ST.ndc(cx, cy), cam);
  const hit = ST.ray.intersectObject(tmp, false)[0];
  const triFace = tmp.geometry.userData.triFace; tmp.geometry.dispose();
  const hitDist = hit ? hit.distance : Infinity, camPos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  const visible = p => E.xray || !hit || camPos.distanceTo(new THREE.Vector3(...p).applyMatrix4(o.matrixWorld)) <= hitDist * 1.02 + 0.01;
  const R = ST.isTouch ? 28 : 16;
  if (E.sel === 'face') return hit ? { face: triFace[hit.faceIndex] } : null;
  if (E.sel === 'vert') {
    let best = null, bd = R;
    for (let i = 0; i < pm.nv; i++) { const p = pm.p(i), s = screenOf(o, p, cam, r); if (s.z > 1) continue; const d = Math.hypot(s.x - cx, s.y - cy); if (d < bd && visible(p)) { bd = d; best = i; } }
    return best === null ? null : { vert: best };
  }
  let best = null, bd = R;
  PMx.allEdges(pm).forEach(k => {
    const [a, b] = EA(k), pa = pm.p(a), pb = pm.p(b), sa = screenOf(o, pa, cam, r), sb = screenOf(o, pb, cam, r);
    if (sa.z > 1 || sb.z > 1) return;
    const dx = sb.x - sa.x, dy = sb.y - sa.y, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((cx - sa.x) * dx + (cy - sa.y) * dy) / L));
    const d = Math.hypot(sa.x + dx * t - cx, sa.y + dy * t - cy);
    if (d < bd && visible(PMx.V.add(PMx.V.mul(pa, 1 - t), PMx.V.mul(pb, t)))) { bd = d; best = k; }
  });
  return best === null ? null : { edge: best };
}
function editBar() {
  showBar([
    bb('• Vert', () => setSel('vert'), E.sel === 'vert'), bb('╱ Edge', () => setSel('edge'), E.sel === 'edge'), bb('■ Face', () => setSel('face'), E.sel === 'face'),
    bb('All', () => selAll()), bb('None', () => { clearSel(); refreshEdit(false); }), bb('X-ray', () => { E.xray = !E.xray; editBar(); buildOverlay(); }, E.xray),
    bb('Extrude', () => op('extrude')), bb('Inset', () => op('inset')), bb('Bevel', () => op('bevel')), bb('Loop cut', () => op('loopcut'))
  ]);
}
function setSel(m) {
  const S = selectedVerts(), pm = E.obj.userData.pm; clearSel(); E.sel = m;
  if (m === 'vert') S.forEach(i => E.V.add(i));
  else if (m === 'edge') PMx.allEdges(pm).forEach(k => { const [a, b] = EA(k); if (S.has(a) && S.has(b)) E.Ed.add(k); });
  else pm.f.forEach((f, fi) => { if (f.every(i => S.has(i))) E.F.add(fi); });
  editBar(); refreshEdit(false);
}
function selAll() {
  const pm = E.obj.userData.pm; const any = E.V.size || E.Ed.size || E.F.size; clearSel();
  if (!any) { if (E.sel === 'vert') for (let i = 0; i < pm.nv; i++) E.V.add(i); else if (E.sel === 'edge') PMx.allEdges(pm).forEach(k => E.Ed.add(k)); else pm.f.forEach((_, i) => E.F.add(i)); }
  refreshEdit(false);
}
ST.addMode('edit', 'Edit', {
  canEnter() {
    const o = ST.sel; if (!o || !o.isMesh || o.userData.st.type !== 'mesh') { ST.toast('Select a mesh first (add one with ＋)'); return false; } return true;
  },
  enter() { E.obj = ST.sel; ST.toPoly(E.obj); clearSel(); if (ST.tool === 'select') ST.setTool('translate'); editBar(); refreshEdit(); ST.showTab('mesh'); },
  exit() { if (overlay && overlay.parent) overlay.parent.remove(overlay); if (pivot && pivot.parent) pivot.parent.remove(pivot); ST.gizmo.detach(); showBar(null); const o = E.obj; E.obj = null; if (o) { ST.meshRebuild(o); ST.commit('Edit mesh'); } },
  tap(e) {
    if (!E.obj) return true;
    const h = pickElement(e.clientX, e.clientY);
    if (!h) { clearSel(); refreshEdit(false); return true; }
    const t = (S, x) => { S.has(x) ? S.delete(x) : S.add(x); };
    if (h.vert !== undefined) t(E.V, h.vert); if (h.edge !== undefined) t(E.Ed, h.edge); if (h.face !== undefined) t(E.F, h.face);
    refreshEdit(false); return true;
  },
  hud() { const pm = E.obj && E.obj.userData.pm; return 'Edit mode · ' + (pm ? pm.nv + ' points, ' + pm.f.length + ' faces' : '') + ' · tap to (de)select ' + E.sel + 's · ' + (E.V.size + E.Ed.size + E.F.size) + ' selected'; }
});
ST.on('tool', () => { if (ST.mode === 'edit') placePivot(); });
ST.on('deleteInMode', () => { if (ST.mode === 'edit') op('delete'); });
ST.on('key', e => {
  if (ST.mode !== 'edit') return; const k = e.key.toLowerCase();
  if (k === 'e') { op('extrude'); return true; } if (k === 'i') { op('inset'); return true; } if (k === 'a') { selAll(); return true; }
  if (k === '1') { setSel('vert'); return true; } if (k === '2') { setSel('edge'); return true; } if (k === '3') { setSel('face'); return true; }
  if (k === 'b' && e.ctrlKey) { e.preventDefault(); op('bevel'); return true; } if (k === 'r' && e.ctrlKey) { e.preventDefault(); op('loopcut'); return true; }
  if (k === 'm') { op('merge'); return true; } if (k === 'f') { op('fill'); return true; }
});
ST.meshOp = n => op(n); ST.meshSelMode = m => setSel(m);
function op(name) {
  const o = E.obj; if (!o) return; const pm = o.userData.pm;
  const facesSel = () => E.sel === 'face' ? [...E.F] : pm.f.map((f, i) => f.every(x => selectedVerts().has(x)) ? i : -1).filter(i => i >= 0);
  const edgesSel = () => E.sel === 'edge' ? [...E.Ed] : (() => { const S = selectedVerts(), r = []; PMx.allEdges(pm).forEach(k => { const [a, b] = EA(k); if (S.has(a) && S.has(b)) r.push(k); }); return r; })();
  let msg = '';
  try {
    if (name === 'extrude') {
      if (E.sel === 'edge') { const r = PMx.extrudeEdges(pm, edgesSel()); if (!r.edges.length) return ST.toast('Extrude edges works on open (border) edges'); clearSel(); r.edges.forEach(k => E.Ed.add(k)); msg = 'Extruded - drag the arrows'; ST.setTool('translate'); }
      else { const f = facesSel(); if (!f.length) return ST.toast('Select faces to extrude'); const r = PMx.extrudeFaces(pm, f, E.amt.extrude); clearSel(); E.sel = 'face'; r.faces.forEach(x => E.F.add(x)); msg = 'Extruded ' + f.length + ' face(s)'; }
    } else if (name === 'inset') {
      const f = facesSel(); if (!f.length) return ST.toast('Select faces to inset'); const r = PMx.insetFaces(pm, f, E.amt.inset); clearSel(); E.sel = 'face'; r.faces.forEach(x => E.F.add(x)); msg = 'Inset';
    } else if (name === 'bevel') {
      const ed = edgesSel(); if (!ed.length) return ST.toast('Select edges (or faces) to bevel'); const r = PMx.bevelEdges(pm, ed, E.amt.bevel); clearSel(); E.sel = 'face'; r.faces.forEach(x => E.F.add(x)); msg = 'Bevelled ' + ed.length + ' edge(s)';
    } else if (name === 'loopcut') {
      const ed = E.sel === 'edge' ? [...E.Ed] : []; if (!ed.length) { setSel('edge'); return ST.toast('Tap one edge across the loop you want, then Loop cut'); }
      const r = PMx.loopCut(pm, ed[ed.length - 1], E.amt.cut); clearSel(); E.sel = 'vert'; r.verts.forEach(i => E.V.add(i)); msg = 'Loop cut through ' + r.rings + ' edges';
    } else if (name === 'delete') {
      if (E.sel === 'vert') PMx.deleteVerts(pm, [...E.V]); else if (E.sel === 'edge') PMx.deleteEdges(pm, [...E.Ed]); else PMx.deleteFaces(pm, [...E.F]); clearSel(); msg = 'Deleted';
    } else if (name === 'merge') {
      const v = [...selectedVerts()]; const k = PMx.mergeVerts(pm, v); if (k == null) return ST.toast('Select 2+ points to merge'); clearSel(); E.sel = 'vert'; E.V.add(k); msg = 'Merged at centre';
    } else if (name === 'fill') {
      const v = [...selectedVerts()]; const dir = new THREE.Vector3(); ST.activeCamera().getWorldDirection(dir); dir.transformDirection(o.matrixWorld.clone().invert());
      const fi = PMx.fillFace(pm, v, dir.toArray()); if (fi < 0) return ST.toast('Select 3+ points to make a face'); clearSel(); E.sel = 'face'; E.F.add(fi); msg = 'Face made';
    } else if (name === 'flip') { PMx.flipFaces(pm, facesSel()); msg = 'Normals flipped'; }
    else if (name === 'subdiv') { o.userData.pm = PMx.subdivide(pm, true); clearSel(); msg = 'Subdivided'; }
    else if (name === 'smooth') { o.userData.pm = PMx.subdivide(pm, false); clearSel(); msg = 'Smoothed (Catmull-Clark)'; }
    else if (name === 'linked') { const s = PMx.linked(pm, [...selectedVerts()]); clearSel(); E.sel = 'vert'; s.forEach(i => E.V.add(i)); }
    else if (name === 'invert') { const S = selectedVerts(); clearSel(); E.sel = 'vert'; for (let i = 0; i < pm.nv; i++) if (!S.has(i)) E.V.add(i); }
  } catch (err) { console.warn(err); ST.toast('That did not work on this mesh: ' + err.message); return; }
  editBar(); refreshEdit(); ST.commit(name); if (msg) ST.toast(msg, 1500);
}
E.op = op; E.setSel = setSel; E.selAll = selAll;

/* ---------- SCULPT MODE ---------- */
const SC = ST.sculpt = { brush: 'draw', radius: 60, strength: 0.5, invert: false, sym: true, stroke: null };
let cursor = null, nbCache = null;
function hasSharp(pm) { // sharp edges -> keep the shape (plain split); soft shapes -> Catmull-Clark (smooth surface)
  const fn = pm.f.map(f => PMx.faceNormal(pm, f)); let sharp = false;
  PMx.edgeFaces(pm).forEach(a => { if (!sharp && a.length === 2 && PMx.V.dot(fn[a[0]], fn[a[1]]) < 0.64) sharp = true; });
  return sharp;
}
function sculptGeo(o) { // indexed smooth geometry sharing points 1:1 with the polygon mesh
  ST.meshRebuild(o, { base: true, shade: 'smooth' }); maskShow(o);
}
/* v72 mask: painted points are protected from the other brushes (darker on the model while sculpting) */
function maskOf(o) { const n = o.userData.pm.nv; let m = o.userData.smask; if (!m || m.length !== n) m = o.userData.smask = new Float32Array(n); return m; }
function maskShow(o) {
  if (!o || !o.geometry || !o.userData.pm) return; const m = maskOf(o), n = o.geometry.attributes.position.count;
  if (n !== m.length) return;
  let c = o.geometry.attributes.color; if (!c || c.count !== n) { c = new THREE.BufferAttribute(new Float32Array(n * 3), 3); o.geometry.setAttribute('color', c); }
  for (let i = 0; i < n; i++) { const v = 1 - 0.65 * m[i]; c.array[i * 3] = v; c.array[i * 3 + 1] = v; c.array[i * 3 + 2] = v * (1 - 0.25 * m[i]); }
  c.needsUpdate = true; const mt = o.material; if (mt && !Array.isArray(mt) && !mt.vertexColors) { mt.vertexColors = true; mt.needsUpdate = true; }
}
function maskHide(o) { const mt = o && o.material; if (mt && !Array.isArray(mt) && mt.vertexColors) { mt.vertexColors = false; mt.needsUpdate = true; } if (o && o.geometry && o.geometry.attributes.color) o.geometry.deleteAttribute('color'); }
ST.sculptMask = { clear() { const o = SC.obj; if (!o) return; maskOf(o).fill(0); maskShow(o); ST.dirty(); }, invert() { const o = SC.obj; if (!o) return; const m = maskOf(o); for (let i = 0; i < m.length; i++) m[i] = 1 - m[i]; maskShow(o); ST.dirty(); } };
function sculptBar() {
  const brushes = [['draw', 'Draw'], ['smooth', 'Smooth'], ['grab', 'Grab'], ['inflate', 'Inflate'], ['flatten', 'Flatten'], ['pinch', 'Pinch'], ['crease', 'Crease'], ['mask', 'Mask']];
  const r = el('input', { type: 'range', min: 10, max: 200, step: 1, value: SC.radius, style: 'width:90px' }); r.oninput = () => { SC.radius = +r.value; };
  const s = el('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: SC.strength, style: 'width:80px' }); s.oninput = () => { SC.strength = +s.value; };
  showBar(brushes.map(([k, t]) => bb(t, () => { SC.brush = k; sculptBar(); }, SC.brush === k)).concat([
    bb(SC.invert ? '− Sub' : '＋ Add', () => { SC.invert = !SC.invert; sculptBar(); }, SC.invert), bb('Sym X', () => { SC.sym = !SC.sym; sculptBar(); }, SC.sym),
    el('span', { class: 'muted', text: 'Size' }), r, el('span', { class: 'muted', text: 'Str' }), s]));
}
function hitMesh(o, cx, cy) { ST.ray.setFromCamera(ST.ndc(cx, cy), ST.activeCamera()); return ST.ray.intersectObject(o, false)[0] || null; }
function worldRadius(hit) { const cam = ST.activeCamera(), h = ST.renderer.domElement.clientHeight; const d = hit.distance; return SC.radius * (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / h); }
function showCursor(o, hit) {
  if (!cursor) { cursor = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide, toneMapped: false })); cursor.userData.helper = true; cursor.raycast = () => {}; ST.helpers.add(cursor); }
  if (!hit) { cursor.visible = false; return; }
  const n = hit.face.normal.clone().transformDirection(o.matrixWorld); cursor.visible = true; cursor.position.copy(hit.point).addScaledVector(n, 0.002);
  cursor.lookAt(hit.point.clone().add(n)); const r = worldRadius(hit); cursor.scale.set(r, r, r);
}
function applyBrush(o, hit, first) {
  const pm = o.userData.pm, g = o.geometry, pos = g.attributes.position.array, nrm = g.attributes.normal.array;
  const inv = o.matrixWorld.clone().invert(), lp = hit.point.clone().applyMatrix4(inv);
  const sc = o.getWorldScale(new THREE.Vector3()), R = worldRadius(hit) / Math.max(1e-6, (sc.x + sc.y + sc.z) / 3), R2 = R * R;
  const centers = [lp]; if (SC.sym) { const m = lp.clone(); m.x = -m.x; if (Math.abs(m.x) > R * 0.2) centers.push(m); }
  const sgn = SC.invert ? -1 : 1, st = SC.strength, MK = maskOf(o);
  const changed = [];
  centers.forEach((c, ci) => {
    const idx = [], w = [];
    for (let i = 0; i < pm.nv; i++) {
      const dx = pos[i * 3] - c.x, dy = pos[i * 3 + 1] - c.y, dz = pos[i * 3 + 2] - c.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < R2) { const t = 1 - Math.sqrt(d2) / R; idx.push(i); w.push(t * t * (3 - 2 * t)); }
    }
    if (!idx.length) return;
    let an = [0, 0, 0], ac = [0, 0, 0];
    idx.forEach((i, j) => { an[0] += nrm[i * 3] * w[j]; an[1] += nrm[i * 3 + 1] * w[j]; an[2] += nrm[i * 3 + 2] * w[j]; ac[0] += pos[i * 3] * w[j]; ac[1] += pos[i * 3 + 1] * w[j]; ac[2] += pos[i * 3 + 2] * w[j]; });
    const ws = w.reduce((a, b) => a + b, 0) || 1; an = PMx.V.norm(an); ac = PMx.V.mul(ac, 1 / ws);
    const b = SC.brush, k = R * 0.06 * st;
    if (b === 'smooth' && !nbCache) nbCache = PMx.neighbors(pm);
    if (b === 'mask') { idx.forEach((i, j) => { MK[i] = Math.max(0, Math.min(1, MK[i] + sgn * st * w[j] * 0.8)); changed.push(i); }); return; }
    idx.forEach((i, j) => {
      const f = w[j] * (1 - MK[i]); if (f <= 0) return; let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      if (b === 'draw') { x += an[0] * k * f * sgn; y += an[1] * k * f * sgn; z += an[2] * k * f * sgn; }
      else if (b === 'inflate') { x += nrm[i * 3] * k * f * sgn; y += nrm[i * 3 + 1] * k * f * sgn; z += nrm[i * 3 + 2] * k * f * sgn; }
      else if (b === 'smooth') { const nb = nbCache[i]; if (!nb.length) return; let sx = 0, sy = 0, sz = 0; for (const q of nb) { sx += pos[q * 3]; sy += pos[q * 3 + 1]; sz += pos[q * 3 + 2]; } const a = Math.min(1, st * f); x += (sx / nb.length - x) * a; y += (sy / nb.length - y) * a; z += (sz / nb.length - z) * a; }
      else if (b === 'flatten') { const d = (x - ac[0]) * an[0] + (y - ac[1]) * an[1] + (z - ac[2]) * an[2]; const a = 0.3 * st * f * sgn; x -= an[0] * d * a; y -= an[1] * d * a; z -= an[2] * d * a; }
      else if (b === 'crease') { const a = 0.22 * st * f; x += (c.x - x) * a - an[0] * k * f * sgn * 0.7; y += (c.y - y) * a - an[1] * k * f * sgn * 0.7; z += (c.z - z) * a - an[2] * k * f * sgn * 0.7; }
      else if (b === 'pinch') { const a = 0.15 * st * f * sgn; x += (c.x - x) * a; y += (c.y - y) * a; z += (c.z - z) * a; }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; pm.v[i * 3] = x; pm.v[i * 3 + 1] = y; pm.v[i * 3 + 2] = z; changed.push(i);
    });
  });
  return changed.length;
}
function grabStart(o, hit) {
  const MKg = maskOf(o);
  const pm = o.userData.pm, inv = o.matrixWorld.clone().invert(), lp = hit.point.clone().applyMatrix4(inv);
  const sc = o.getWorldScale(new THREE.Vector3()), R = worldRadius(hit) / Math.max(1e-6, (sc.x + sc.y + sc.z) / 3);
  const sets = [];
  const centers = [lp]; if (SC.sym) { const m = lp.clone(); m.x = -m.x; if (Math.abs(m.x) > R * 0.2) centers.push(m); }
  centers.forEach((c, ci) => { const idx = [], w = [], p0 = []; for (let i = 0; i < pm.nv; i++) { const p = pm.p(i), d = Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z); if (d < R) { const t = 1 - d / R; idx.push(i); w.push(t * t * (3 - 2 * t) * (1 - MKg[i])); p0.push(p); } } sets.push({ idx, w, p0, mirror: ci === 1 }); });
  const n = new THREE.Vector3(); ST.activeCamera().getWorldDirection(n);
  return { sets, plane: new THREE.Plane().setFromNormalAndCoplanarPoint(n, hit.point), start: hit.point.clone(), inv };
}
function grabMove(o, gs, cx, cy) {
  ST.ray.setFromCamera(ST.ndc(cx, cy), ST.activeCamera());
  const p = new THREE.Vector3(); if (!ST.ray.ray.intersectPlane(gs.plane, p)) return;
  const d = p.clone().applyMatrix4(gs.inv).sub(gs.start.clone().applyMatrix4(gs.inv));
  const pm = o.userData.pm, pos = o.geometry.attributes.position.array;
  gs.sets.forEach(s => s.idx.forEach((i, j) => { const dx = s.mirror ? -d.x : d.x; const x = s.p0[j][0] + dx * s.w[j], y = s.p0[j][1] + d.y * s.w[j], z = s.p0[j][2] + d.z * s.w[j]; pm.set(i, x, y, z); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }));
}
function sculptUpdateGeo(o, normals) { const g = o.geometry; g.attributes.position.needsUpdate = true; if (normals) { g.computeVertexNormals(); } g.computeBoundingSphere(); g.computeBoundingBox(); ST.dirty(); }
ST.addMode('sculpt', 'Sculpt', {
  canEnter() { const o = ST.sel; if (!o || !o.isMesh || o.userData.st.type !== 'mesh') { ST.toast('Select a mesh first'); return false; } return true; },
  enter() {
    const o = SC.obj = ST.sel; ST.toPoly(o);
    let n = 0; while (o.userData.pm.nv < 6000 && n++ < 5) o.userData.pm = PMx.subdivide(o.userData.pm, hasSharp(o.userData.pm));
    if (n) ST.toast('Added detail for sculpting (' + o.userData.pm.nv + ' points)');
    nbCache = null; sculptGeo(o); sculptBar(); ST.showTab('mesh');
  },
  exit() { const o = SC.obj; SC.obj = null; maskHide(o); showBar(null); if (cursor) cursor.visible = false; nbCache = null; if (o) { ST.meshRebuild(o); ST.commit('Sculpt'); } },
  down(e) {
    const o = SC.obj; if (!o) return false; const hit = hitMesh(o, e.clientX, e.clientY); if (!hit) return false;
    SC.stroke = { last: { x: e.clientX, y: e.clientY }, n: 0 };
    if (SC.brush === 'grab') SC.stroke.grab = grabStart(o, hit); else { applyBrush(o, hit, true); if (SC.brush === 'mask') { maskShow(o); ST.dirty(); } else sculptUpdateGeo(o, true); }
    showCursor(o, hit); return true;
  },
  move(e) {
    const o = SC.obj, s = SC.stroke; if (!o || !s) return;
    if (s.grab) { grabMove(o, s.grab, e.clientX, e.clientY); sculptUpdateGeo(o, (++s.n % 3) === 0); return; }
    if (Math.hypot(e.clientX - s.last.x, e.clientY - s.last.y) < Math.max(3, SC.radius * 0.15)) return;
    s.last = { x: e.clientX, y: e.clientY };
    const hit = hitMesh(o, e.clientX, e.clientY); showCursor(o, hit); if (!hit) return;
    applyBrush(o, hit); if (SC.brush === 'mask') { maskShow(o); ST.dirty(); } else sculptUpdateGeo(o, true);
  },
  up() { const o = SC.obj; if (!o) return; SC.stroke = null; sculptUpdateGeo(o, true); if (cursor) cursor.visible = false; ST.commit('Sculpt stroke'); },
  cancel() { SC.stroke = null; },
  tap() { return true; },
  hud() { const pm = SC.obj && SC.obj.userData.pm; return 'Sculpt · ' + SC.brush + (pm ? ' · ' + pm.nv + ' points' : '') + ' · drag on the model (1 finger), drag off it to orbit'; }
});
let reenter = null;
ST.on('beforeLoad', () => {
  reenter = null;
  if (ST.mode === 'object') return;
  const m = ST.mode, o = m === 'edit' ? E.obj : SC.obj; reenter = o ? { m, id: o.userData.st.id, sel: E.sel } : null;
  ST.mode = 'object'; ST.$('bmode').value = 'object';
  if (overlay && overlay.parent) overlay.parent.remove(overlay); if (pivot && pivot.parent) pivot.parent.remove(pivot);
  ST.gizmo.detach(); E.obj = null; SC.obj = null; SC.stroke = null; nbCache = null; showBar(null);
});
ST.on('load', () => { // undo/redo inside edit or sculpt mode stays in that mode
  if (!reenter) return; const o = ST.byId(reenter.id), r = reenter; reenter = null; if (!o) return;
  ST.select(o); if (r.m === 'edit') E.sel = r.sel; ST.setMode(r.m);
});

/* ---------- IMPORT / EXPORT ---------- */
const parsed = new Map(); // asset id -> {scene, animations}
async function parseModel(id, fmt) {
  if (parsed.has(id)) return parsed.get(id);
  const rec = await ST.assets.get(id); if (!rec) throw new Error('model file missing');
  const buf = await rec.blob.arrayBuffer(); let out;
  if (fmt === 'glb' || fmt === 'gltf') {
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    out = await new Promise((res, rej) => L.parse(fmt === 'gltf' ? new TextDecoder().decode(buf) : buf, '', g => res({ scene: g.scene, animations: g.animations || [] }), rej));
  } else if (fmt === 'obj') {
    out = { scene: new OBJLoader().parse(new TextDecoder().decode(buf)), animations: [] };
  } else if (fmt === 'fbx') {
    const s = new FBXLoader().parse(buf, ''); out = { scene: s, animations: s.animations || [] };
  } else throw new Error('Unsupported format ' + fmt);
  // PBR materials everywhere (OBJ/FBX bring Phong/Lambert)
  out.scene.traverse(c => {
    if (!c.isMesh) return;
    const conv = m => { if (m.isMeshStandardMaterial) return m; const n = new THREE.MeshPhysicalMaterial({ color: m.color ? m.color.clone() : 0xcccccc, map: m.map || null, normalMap: m.normalMap || null, emissive: m.emissive ? m.emissive.clone() : 0, emissiveMap: m.emissiveMap || null, transparent: m.transparent, opacity: m.opacity ?? 1, side: m.side, roughness: 0.6, metalness: 0, alphaTest: m.alphaTest || 0, vertexColors: m.vertexColors }); n.name = m.name; return n; };
    c.material = Array.isArray(c.material) ? c.material.map(conv) : conv(c.material);
  });
  parsed.set(id, out); return out;
}
ST.types.model = {
  icon: '📦', label: 'Model',
  async create(d) {
    const g = new THREE.Group(); g.userData.d = Object.assign({}, d);
    try {
      const src = await parseModel(d.asset, d.fmt);
      const inner = SkeletonUtils.clone(src.scene); inner.userData.modelRoot = true;
      if (d.fit) inner.scale.setScalar(d.fit);
      if (d.lift != null) inner.position.y = d.lift;
      inner.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.userData.sharedGeo = true; if (c.isSkinnedMesh) c.frustumCulled = false; } });
      g.add(inner); g.userData.clips = src.animations; g.userData.inner = inner;
    } catch (e) { console.warn('model load', e); const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xff3355, wireframe: true })); g.add(m); }
    return g;
  },
  save(o) { return Object.assign({}, o.userData.d); }
};
ST.addObjectAsync = async function (type, data, name) {
  const o = await ST.types[type].create(data); o.userData.st = { id: ST.uid(), type, name: ST.uniqueName(name || ST.types[type].label) };
  ST.root.add(o); ST.emit('added', o); return o;
};
ST.importModel = async function (file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!['glb', 'gltf', 'obj', 'fbx'].includes(ext)) { ST.toast('Use a .glb, .gltf, .obj or .fbx file'); return null; }
  ST.busy(true, 'Importing ' + file.name + '…', 0.3);
  try {
    const id = await ST.assets.put(file, { kind: 'model', fmt: ext });
    const src = await parseModel(id, ext);
    const box = new THREE.Box3().setFromObject(src.scene), size = box.getSize(new THREE.Vector3()), mx = Math.max(size.x, size.y, size.z) || 1;
    let fit = 1; if (mx > 20 || mx < 0.05) fit = 1.8 / mx;
    const lift = -box.min.y * fit;
    const o = await ST.addObjectAsync('model', { asset: id, fmt: ext, fit: +fit.toPrecision(6), lift: +lift.toPrecision(6), file: file.name }, file.name.replace(/\.[^.]+$/, ''));
    ST.select(o); ST.focus(o); ST.commit('Import ' + file.name);
    const nAnim = (o.userData.clips || []).length, skinned = (() => { let s = false; o.traverse(c => { if (c.isSkinnedMesh) s = true; }); return s; })();
    ST.toast('Imported ' + file.name + (fit !== 1 ? ' (resized to fit)' : '') + (nAnim ? ' · ' + nAnim + ' animation(s)' : '') + (skinned ? ' · rigged' : ''), 3500);
    if (ext === 'gltf') ST.toast('Note: a .gltf with separate .bin/texture files needs a single .glb instead', 4000);
    return o;
  } catch (e) { console.warn(e); ST.toast('Import failed: ' + e.message, 4000); return null; }
  finally { ST.busy(false); }
};
/* turn a (non-rigged) model or a primitive into an editable polygon mesh object */
ST.makeEditable = function (o) {
  o = o || ST.sel; if (!o) return;
  if (o.userData.st.type === 'mesh') { ST.toPoly(o); ST.meshRebuild(o); ST.commit('Make editable'); ST.refresh(); return o; }
  if (o.userData.st.type !== 'model') return;
  const geos = []; o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(); let mat = null;
  o.traverse(c => { if (c.isMesh && !c.isSkinnedMesh) { const g = c.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); geos.push(g); if (!mat) mat = Array.isArray(c.material) ? c.material[0] : c.material; } });
  if (!geos.length) { ST.toast('This model is rigged; editing points is not possible here (pose it in Animate instead)'); return; }
  const pms = geos.map(g => PMx.fromThreeGeometry(g)); geos.forEach(g => g.dispose());
  const all = new PM([], []); pms.forEach(p => { const off = all.nv; all.v.push(...p.v); p.f.forEach(f => all.f.push(f.map(i => i + off))); });
  const d = { geo: { poly: all.toJSON() }, mat: { color: mat && mat.color ? '#' + mat.color.getHexString() : '#cccccc', roughness: mat && mat.roughness != null ? mat.roughness : 0.5, metalness: mat && mat.metalness || 0 }, shade: 'auto' };
  const n = ST.addObject('mesh', d, { name: o.userData.st.name + ' mesh' });
  n.position.copy(o.position); n.quaternion.copy(o.quaternion); n.scale.copy(o.scale); o.parent.add(n);
  o.visible = false; ST.select(n); ST.commit('Make editable'); ST.toast('Made an editable copy (' + all.nv + ' points); the original model is hidden'); return n;
};
ST.exportGLB = async function (onlySel) {
  ST.busy(true, 'Exporting GLB…', 0.4);
  try {
    if (ST.mode !== 'object') ST.setMode('object');
    ST.setHelpersVisible(false);
    const target = onlySel && ST.sel ? ST.sel : ST.root;
    const clips = ST.emit('exportClips', target) || [];
    const res = await new Promise((ok, no) => new GLTFExporter().parse(target, ok, no, { binary: true, onlyVisible: true, animations: clips, maxTextureSize: 4096 }));
    ST.download(new Blob([res], { type: 'model/gltf-binary' }), (onlySel && ST.sel ? ST.sel.userData.st.name : ST.$('pname').value || 'studio').replace(/[^\w\- ]+/g, '') + '.glb');
    ST.toast('GLB exported' + (clips.length ? ' with ' + clips.length + ' animation(s)' : ''));
  } catch (e) { console.warn(e); ST.toast('Export failed: ' + e.message, 4000); }
  finally { ST.setHelpersVisible(true); ST.busy(false); }
};
ST.addItems.push(['Import', [['📥 Model file (GLB, GLTF, OBJ, FBX)', async () => { const f = await ST.pickFile('.glb,.gltf,.obj,.fbx'); if (f) await ST.importModel(f); return null; }]]]);
ST.menuItems.push(['📥 Import model', async () => { const f = await ST.pickFile('.glb,.gltf,.obj,.fbx'); if (f) ST.importModel(f); }], ['📤 Export GLB (scene)', () => ST.exportGLB(false)], ['📤 Export GLB (selected)', () => ST.exportGLB(true)]);
ST.on('objectPanel', (p, o) => {
  if (o.userData.st.type !== 'model') return;
  const b = ST.ui.sec(p, 'Model'), d = o.userData.d; let tris = 0, meshes = 0, skinned = false; o.traverse(c => { if (c.isMesh) { meshes++; tris += c.geometry.index ? c.geometry.index.count / 3 : c.geometry.attributes.position.count / 3; if (c.isSkinnedMesh) skinned = true; } });
  b.append(el('p', { class: 'muted', text: (d.file || '') + ' · ' + meshes + ' meshes · ' + Math.round(tris) + ' triangles' + (skinned ? ' · rigged' : '') + ' · ' + ((o.userData.clips || []).length) + ' animations' }));
  ST.ui.btns(b, [['Make editable copy', () => ST.makeEditable(o)], ['Export GLB', () => { ST.select(o); ST.exportGLB(true); }]]);
});

/* ---------- Mesh tab ---------- */
ST.addTab('mesh', 'Mesh', function (p) {
  if (ST.mode === 'edit' && E.obj) {
    const b = ST.ui.sec(p, 'Edit mesh · ' + E.obj.userData.st.name);
    ST.ui.btns(b, [['• Vertices', () => setSel('vert'), E.sel === 'vert' ? 'on' : ''], ['╱ Edges', () => setSel('edge'), E.sel === 'edge' ? 'on' : ''], ['■ Faces', () => setSel('face'), E.sel === 'face' ? 'on' : '']]);
    ST.ui.btns(b, [['Select all/none', selAll], ['Select linked', () => op('linked')], ['Invert', () => op('invert')]]);
    const t = ST.ui.sec(p, 'Tools');
    ST.ui.range(t, 'Extrude dist', () => E.amt.extrude, v => { E.amt.extrude = v; }, { min: 0, max: 2, step: 0.01 });
    ST.ui.range(t, 'Inset amount', () => E.amt.inset, v => { E.amt.inset = v; }, { min: 0.02, max: 0.95, step: 0.01 });
    ST.ui.range(t, 'Bevel width', () => E.amt.bevel, v => { E.amt.bevel = v; }, { min: 0.005, max: 0.5, step: 0.005, dp: 3 });
    ST.ui.range(t, 'Loop cut pos', () => E.amt.cut, v => { E.amt.cut = v; }, { min: 0.05, max: 0.95, step: 0.01 });
    ST.ui.btns(t, [['Extrude (E)', () => op('extrude')], ['Inset (I)', () => op('inset')], ['Bevel', () => op('bevel')], ['Loop cut', () => op('loopcut')], ['Merge (M)', () => op('merge')], ['Fill face (F)', () => op('fill')], ['Flip normals', () => op('flip')], ['Subdivide', () => op('subdiv')], ['Smooth subdivide', () => op('smooth')], ['Delete', () => op('delete'), 'dan']]);
    t.append(el('p', { class: 'muted', text: 'Tap points/edges/faces to select (tap again to unselect). Move/Rotate/Scale on the left moves the selection. Loop cut: select one edge across the ring.' }));
    ST.ui.btns(p, [['◀ Back to Object mode', () => ST.setMode('object'), 'pri']]);
    return;
  }
  if (ST.mode === 'sculpt' && SC.obj) {
    const b = ST.ui.sec(p, 'Sculpt · ' + SC.obj.userData.st.name);
    ST.ui.select(b, 'Brush', [['draw', 'Draw'], ['smooth', 'Smooth'], ['grab', 'Grab'], ['inflate', 'Inflate'], ['flatten', 'Flatten'], ['pinch', 'Pinch'], ['crease', 'Crease'], ['mask', 'Mask']], () => SC.brush, v => { SC.brush = v; sculptBar(); });
    ST.ui.range(b, 'Size (px)', () => SC.radius, v => { SC.radius = v; sculptBar(); }, { min: 10, max: 200, step: 1, dp: 0 });
    ST.ui.range(b, 'Strength', () => SC.strength, v => { SC.strength = v; sculptBar(); }, { min: 0.05, max: 1, step: 0.05 });
    ST.ui.check(b, 'Subtract', () => SC.invert, v => { SC.invert = v; sculptBar(); });
    ST.ui.check(b, 'Mirror X', () => SC.sym, v => { SC.sym = v; sculptBar(); });
    ST.ui.btns(b, [['Clear mask', () => ST.sculptMask.clear()], ['Invert mask', () => ST.sculptMask.invert()]]);
    ST.ui.btns(b, [['Add detail (×4 points)', () => { const o = SC.obj; if (o.userData.pm.nv > 250000) return ST.toast('Already very dense'); o.userData.pm = PMx.subdivide(o.userData.pm, hasSharp(o.userData.pm)); nbCache = null; sculptGeo(o); ST.commit('Add detail'); ST.refresh(); ST.hud(); }], ['Smooth all', () => { const o = SC.obj, pm = o.userData.pm, nb = PMx.neighbors(pm), v = pm.v.slice(); for (let i = 0; i < pm.nv; i++) { const n = nb[i]; if (!n.length) continue; let s = [0, 0, 0]; n.forEach(q => { s[0] += v[q * 3]; s[1] += v[q * 3 + 1]; s[2] += v[q * 3 + 2]; }); pm.set(i, (v[i * 3] + s[0] / n.length) / 2, (v[i * 3 + 1] + s[1] / n.length) / 2, (v[i * 3 + 2] + s[2] / n.length) / 2); } sculptGeo(o); ST.commit('Smooth all'); }]]);
    b.append(el('p', { class: 'muted', text: SC.obj.userData.pm.nv + ' points. One finger on the model sculpts; starting off the model orbits; two fingers zoom/pan.' }));
    ST.ui.btns(p, [['◀ Back to Object mode', () => ST.setMode('object'), 'pri']]);
    return;
  }
  const b = ST.ui.sec(p, 'Modelling');
  ST.ui.btns(b, [['＋ Add shape', () => ST.addMenu()], ['✎ Edit mode', () => ST.setMode('edit')], ['🖌 Sculpt', () => ST.setMode('sculpt')], ['Make editable', () => ST.makeEditable()]]);
  const io = ST.ui.sec(p, 'Import / export');
  ST.ui.btns(io, [['📥 Import GLB / GLTF / OBJ / FBX', async () => { const f = await ST.pickFile('.glb,.gltf,.obj,.fbx'); if (f) ST.importModel(f); }], ['📤 Export scene GLB', () => ST.exportGLB(false)], ['📤 Export selected GLB', () => ST.exportGLB(true)]]);
  io.append(el('p', { class: 'muted', text: 'Use self-contained files (.glb, or .gltf with embedded data). Rigged/animated models keep their skeleton and animations.' }));
}, 15);
