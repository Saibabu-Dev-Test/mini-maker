import * as THREE from '../../3d/three.module.min.js';
import * as P from '../polymesh.js';
const manifold = pm => { const ef = P.edgeFaces(pm); let bad = 0; ef.forEach(a => { if (a.length !== 2) bad++; }); return bad; };
const vol = pm => { let v = 0; pm.f.forEach(f => { for (let i = 1; i < f.length - 1; i++) { const a = pm.p(f[0]), b = pm.p(f[i]), c = pm.p(f[i + 1]); v += P.V.dot(a, P.cross(b, c)) / 6; } }); return v; };
let cube = P.fromThreeGeometry(new THREE.BoxGeometry(1, 1, 1));
console.log('cube', cube.nv, cube.f.length, cube.f.map(f => f.length).join(''), 'bad', manifold(cube), 'vol', vol(cube).toFixed(3));
const s = P.fromThreeGeometry(new THREE.SphereGeometry(1, 16, 8)); console.log('sphere', s.nv, s.f.length, 'quads', s.f.filter(f => f.length === 4).length, 'bad', manifold(s), 'vol', vol(s).toFixed(3));
const cyl = P.fromThreeGeometry(new THREE.CylinderGeometry(0.5, 0.5, 1, 12)); console.log('cyl', cyl.nv, cyl.f.length, 'bad', manifold(cyl), vol(cyl).toFixed(3));
const tor = P.fromThreeGeometry(new THREE.TorusGeometry(0.6, 0.2, 12, 48)); console.log('torus', tor.nv, tor.f.length, 'quads', tor.f.filter(f => f.length === 4).length, 'bad', manifold(tor));
let c2 = P.subdivide(cube, false); console.log('cc1', c2.nv, c2.f.length, 'bad', manifold(c2), 'vol', vol(c2).toFixed(3));
let c3 = P.subdivide(P.subdivide(c2, false), false); console.log('cc3 vol', vol(c3).toFixed(3), 'bad', manifold(c3));
let lin = P.subdivide(cube, true); console.log('lin vol', vol(lin).toFixed(3), lin.nv);
// half cube mirror
let half = P.fromThreeGeometry(new THREE.BoxGeometry(1, 1, 1)); // shift so x in [0,1]
for (let i = 0; i < half.nv; i++) half.v[i * 3] += 0.5; P.deleteFaces(half, half.f.map((f, i) => P.faceCenter(half, f)[0] < 0.01 ? i : -1).filter(i => i >= 0));
const m = P.mirror(half, 'x'); console.log('mirror', m.nv, m.f.length, 'bad', manifold(m), 'vol', vol(m).toFixed(3));
let e = cube.clone(); const top = e.f.findIndex(f => P.faceNormal(e, f)[1] > 0.9); P.extrudeFaces(e, [top], 0.5); console.log('extrude', e.nv, e.f.length, 'bad', manifold(e), 'vol', vol(e).toFixed(3));
let ins = cube.clone(); P.insetFaces(ins, [top], 0.3); console.log('inset', ins.nv, ins.f.length, 'bad', manifold(ins), vol(ins).toFixed(3));
let bv = cube.clone(); const all = [...P.allEdges(bv)]; P.bevelEdges(bv, all, 0.1); console.log('bevel all', bv.nv, bv.f.length, 'bad', manifold(bv), 'vol', vol(bv).toFixed(4), 'exp', (1 - 12*0.1*0.1/2*1 + 0).toFixed(4));
let b1 = cube.clone(); P.bevelEdges(b1, [all[0]], 0.1); console.log('bevel one', b1.nv, b1.f.length, 'bad', manifold(b1), 'vol', vol(b1).toFixed(4), 'exp', (1-0.005).toFixed(4));
let lc = cube.clone(); const r = P.loopCut(lc, all[0], 0.5); console.log('loopcut', r.rings, lc.nv, lc.f.length, 'bad', manifold(lc), vol(lc).toFixed(3));
let lcs = s.clone(); const se = [...P.allEdges(lcs)]; const r2 = P.loopCut(lcs, se[40], 0.3); console.log('loopcut sphere', r2.rings, lcs.nv, lcs.f.length, 'bad', manifold(lcs), vol(lcs).toFixed(3));
let lcy = cyl.clone(); const ce = [...P.allEdges(lcy)].filter(k => { const [a, b] = P.EA(k); return Math.abs(lcy.p(a)[1] - lcy.p(b)[1]) > 0.5; }); const r3 = P.loopCut(lcy, ce[0], 0.5); console.log('loopcut cyl', r3.rings, lcy.nv, lcy.f.length, 'bad', manifold(lcy));
const a = P.toArrays(c2, 'auto'); console.log('arrays', a.pos.length / 3, a.triFace.length);
let mg = cube.clone(); P.mergeVerts(mg, [0, 1]); console.log('merge', mg.nv, mg.f.length);
// bevel a loop on a subdivided cube & an edge ring on cylinder
let sc = P.subdivide(cube, true); const ring = [...P.allEdges(sc)].filter(k => { const [a, b] = P.EA(k); return Math.abs(sc.p(a)[1] - 0.5) < 1e-6 && Math.abs(sc.p(b)[1] - 0.5) < 1e-6; });
P.bevelEdges(sc, ring, 0.05); console.log('bevel top ring', ring.length, sc.nv, sc.f.length, 'bad', manifold(sc), vol(sc).toFixed(4));
let c4 = cube.clone(); const e4 = [...P.allEdges(c4)].slice(0, 3); P.bevelEdges(c4, e4, 0.1); console.log('bevel 3', 'bad', manifold(c4), vol(c4).toFixed(4));
