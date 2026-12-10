/* Mini Maker Studio - polygon mesh data + modelling operations (no three.js objects inside, only maths).
   A mesh = { v: [x,y,z, x,y,z, ...], f: [[i,j,k,l], ...] } with counter-clockwise faces (outward normal). */
export class PM {
  constructor(v, f) { this.v = v || []; this.f = f || []; }
  get nv() { return this.v.length / 3; }
  clone() { return new PM(this.v.slice(), this.f.map(a => a.slice())); }
  add(x, y, z) { this.v.push(x, y, z); return this.v.length / 3 - 1; }
  p(i) { return [this.v[i * 3], this.v[i * 3 + 1], this.v[i * 3 + 2]]; }
  set(i, x, y, z) { this.v[i * 3] = x; this.v[i * 3 + 1] = y; this.v[i * 3 + 2] = z; }
  toJSON() { return { v: this.v.map(x => Math.round(x * 1e5) / 1e5), f: this.f }; }
  static from(j) { return new PM((j && j.v || []).slice(), (j && j.f || []).map(a => a.slice())); }
}
export const EK = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a; // edge key (up to 4M verts)
export const EA = k => [Math.floor(k / 4194304), k % 4194304];

/* ---------- vector helpers ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const addv = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const V = { sub, add: addv, mul, dot, len, norm };

export function faceNormal(pm, f) { // Newell
  let x = 0, y = 0, z = 0; const v = pm.v;
  for (let i = 0; i < f.length; i++) {
    const a = f[i] * 3, b = f[(i + 1) % f.length] * 3;
    x += (v[a + 1] - v[b + 1]) * (v[a + 2] + v[b + 2]);
    y += (v[a + 2] - v[b + 2]) * (v[a] + v[b]);
    z += (v[a] - v[b]) * (v[a + 1] + v[b + 1]);
  }
  return norm([x, y, z]);
}
export function faceCenter(pm, f) { let c = [0, 0, 0]; f.forEach(i => { c = addv(c, pm.p(i)); }); return mul(c, 1 / f.length); }

/* ---------- conversion from triangle soup (three.js geometry arrays) ---------- */
export function fromTriangles(pos, index, tol) {
  tol = tol || 1e-5;
  const map = new Map(), v = [], remap = new Int32Array(pos.length / 3);
  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const k = Math.round(x / tol) + ',' + Math.round(y / tol) + ',' + Math.round(z / tol);
    let j = map.get(k); if (j === undefined) { j = v.length / 3; v.push(x, y, z); map.set(k, j); }
    remap[i] = j;
  }
  const idx = index || Array.from({ length: pos.length / 3 }, (_, i) => i);
  const tris = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = remap[idx[i]], b = remap[idx[i + 1]], c = remap[idx[i + 2]];
    if (a !== b && b !== c && a !== c) tris.push([a, b, c]);
  }
  const pm = new PM(v, []);
  // merge consecutive triangle pairs that form a flat quad (how three.js builds its primitives)
  for (let t = 0; t < tris.length; t++) {
    const A = tris[t], B = tris[t + 1];
    if (B) {
      const q = mergeTris(pm, A, B);
      if (q) { pm.f.push(q); t++; continue; }
    }
    pm.f.push(A);
  }
  return pm;
}
function mergeTris(pm, A, B) {
  for (let k = 0; k < 3; k++) {
    const p = A[k], q = A[(k + 1) % 3], r = A[(k + 2) % 3];
    const bi = B.indexOf(q);
    if (bi < 0 || B[(bi + 1) % 3] !== p) continue; // B must contain edge q->p
    const x = B[(bi + 2) % 3];
    if (x === r) return null;
    const n1 = faceNormal(pm, A), n2 = faceNormal(pm, B);
    if (dot(n1, n2) < 0.9995) return null;
    const quad = [p, x, q, r];
    // convexity check
    const n = faceNormal(pm, quad);
    for (let i = 0; i < 4; i++) {
      const a = pm.p(quad[i]), b = pm.p(quad[(i + 1) % 4]), c = pm.p(quad[(i + 2) % 4]);
      const cr = cross(sub(b, a), sub(c, b)); if (dot(cr, n) < -1e-9) return null;
    }
    return quad;
  }
  return null;
}
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---------- to render arrays ---------- */
// shade: 'flat' | 'smooth' | 'auto' (smooth below the angle, sharp above), returns {pos, nrm, uv, index|null, triFace}
export function toArrays(pm, shade, angle) {
  const fN = pm.f.map(f => faceNormal(pm, f));
  const tris = [], triFace = [];
  pm.f.forEach((f, fi) => { for (let i = 1; i < f.length - 1; i++) { tris.push(f[0], f[i], f[i + 1]); triFace.push(fi); } });
  if (shade === 'smooth') {
    const nv = pm.nv, nrm = new Float32Array(nv * 3);
    pm.f.forEach((f, fi) => { const n = fN[fi], a = Math.max(1e-6, faceArea(pm, f)); f.forEach(i => { nrm[i * 3] += n[0] * a; nrm[i * 3 + 1] += n[1] * a; nrm[i * 3 + 2] += n[2] * a; }); });
    for (let i = 0; i < nv; i++) { const l = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; nrm[i * 3] /= l; nrm[i * 3 + 1] /= l; nrm[i * 3 + 2] /= l; }
    const pos = new Float32Array(pm.v), uv = new Float32Array(nv * 2);
    for (let i = 0; i < nv; i++) boxUV(pos, i * 3, [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]], uv, i * 2);
    return { pos, nrm, uv, index: tris.length / 3 > 65535 || nv > 65535 ? new Uint32Array(tris) : new Uint16Array(tris), triFace: new Int32Array(triFace) };
  }
  const cosA = Math.cos((angle ?? 35) * Math.PI / 180);
  let vf = null;
  if (shade === 'auto') { vf = Array.from({ length: pm.nv }, () => []); pm.f.forEach((f, fi) => f.forEach(i => vf[i].push(fi))); }
  const n = tris.length, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let t = 0; t < n; t++) {
    const vi = tris[t], fi = triFace[(t / 3) | 0];
    pos[t * 3] = pm.v[vi * 3]; pos[t * 3 + 1] = pm.v[vi * 3 + 1]; pos[t * 3 + 2] = pm.v[vi * 3 + 2];
    let nn = fN[fi];
    if (vf) { let s = [0, 0, 0]; vf[vi].forEach(g => { if (dot(fN[g], fN[fi]) >= cosA) s = addv(s, mul(fN[g], Math.max(1e-6, faceArea(pm, pm.f[g])))); }); nn = norm(s); }
    nrm[t * 3] = nn[0]; nrm[t * 3 + 1] = nn[1]; nrm[t * 3 + 2] = nn[2];
    boxUV(pos, t * 3, fN[fi], uv, t * 2);
  }
  return { pos, nrm, uv, index: null, triFace: new Int32Array(triFace) };
}
function boxUV(pos, o, n, uv, u) {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  if (ax >= ay && ax >= az) { uv[u] = pos[o + 2] * Math.sign(n[0] || 1); uv[u + 1] = pos[o + 1]; }
  else if (ay >= az) { uv[u] = pos[o]; uv[u + 1] = -pos[o + 2] * Math.sign(n[1] || 1); }
  else { uv[u] = -pos[o] * Math.sign(n[2] || 1); uv[u + 1] = pos[o + 1]; }
}
export function faceArea(pm, f) { let s = [0, 0, 0]; const p0 = pm.p(f[0]); for (let i = 1; i < f.length - 1; i++) s = addv(s, cross(sub(pm.p(f[i]), p0), sub(pm.p(f[i + 1]), p0))); return len(s) / 2; }

/* ---------- topology helpers ---------- */
export function edgeFaces(pm) { // key -> [faceIndex,...]
  const m = new Map();
  pm.f.forEach((f, fi) => { for (let i = 0; i < f.length; i++) { const k = EK(f[i], f[(i + 1) % f.length]); let a = m.get(k); if (!a) m.set(k, a = []); a.push(fi); } });
  return m;
}
export function vertFaces(pm) { const a = Array.from({ length: pm.nv }, () => []); pm.f.forEach((f, fi) => f.forEach(i => a[i].push(fi))); return a; }
export function neighbors(pm) { const s = Array.from({ length: pm.nv }, () => new Set()); pm.f.forEach(f => { for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; s[a].add(b); s[b].add(a); } }); return s.map(x => Int32Array.from(x)); }
export function allEdges(pm) { const s = new Set(); pm.f.forEach(f => { for (let i = 0; i < f.length; i++) s.add(EK(f[i], f[(i + 1) % f.length])); }); return s; }
/* remove unused vertices and degenerate faces; returns old->new index map */
export function compact(pm) {
  pm.f = pm.f.map(f => f.filter((x, i) => x !== f[(i + 1) % f.length])).filter(f => new Set(f).size >= 3);
  const used = new Int32Array(pm.nv).fill(-1); const v = [];
  pm.f.forEach(f => f.forEach(i => { if (used[i] < 0) { used[i] = v.length / 3; v.push(pm.v[i * 3], pm.v[i * 3 + 1], pm.v[i * 3 + 2]); } }));
  pm.f = pm.f.map(f => f.map(i => used[i])); pm.v = v; return used;
}

/* ---------- Catmull-Clark subdivision (linear=true keeps the shape: plain split) ---------- */
export function subdivide(pm, linear) {
  const nv = pm.nv, v = pm.v, out = new PM([], []);
  const ef = edgeFaces(pm);
  const fp = pm.f.map(f => faceCenter(pm, f));
  // vertices: originals first (positions fixed later), then face points, then edge points
  for (let i = 0; i < nv; i++) out.v.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
  const fIdx = fp.map(c => out.add(c[0], c[1], c[2]));
  const eIdx = new Map();
  ef.forEach((faces, k) => {
    const [a, b] = EA(k); const pa = pm.p(a), pb = pm.p(b);
    let e;
    if (linear || faces.length !== 2) e = mul(addv(pa, pb), 0.5);
    else e = mul(addv(addv(pa, pb), addv(fp[faces[0]], fp[faces[1]])), 0.25);
    eIdx.set(k, out.add(e[0], e[1], e[2]));
  });
  if (!linear) {
    const vf = vertFaces(pm), vE = Array.from({ length: nv }, () => []);
    ef.forEach((faces, k) => { const [a, b] = EA(k); vE[a].push(k); vE[b].push(k); });
    for (let i = 0; i < nv; i++) {
      const P = pm.p(i), edges = vE[i]; if (!edges.length) continue;
      const bnd = edges.filter(k => ef.get(k).length !== 2);
      let np;
      if (bnd.length) {
        if (bnd.length !== 2) np = P; else { const o = bnd.map(k => { const [a, b] = EA(k); return pm.p(a === i ? b : a); }); np = addv(mul(P, 0.75), mul(addv(o[0], o[1]), 0.125)); }
      } else {
        const n = vf[i].length; let F = [0, 0, 0], R = [0, 0, 0];
        vf[i].forEach(f => { F = addv(F, fp[f]); }); F = mul(F, 1 / n);
        edges.forEach(k => { const [a, b] = EA(k); R = addv(R, mul(addv(pm.p(a), pm.p(b)), 0.5)); }); R = mul(R, 1 / edges.length);
        const m = edges.length; np = mul(addv(addv(F, mul(R, 2)), mul(P, m - 3)), 1 / m);
      }
      out.set(i, np[0], np[1], np[2]);
    }
  }
  pm.f.forEach((f, fi) => {
    const n = f.length;
    for (let i = 0; i < n; i++) {
      const a = f[i], nxt = f[(i + 1) % n], prv = f[(i - 1 + n) % n];
      out.f.push([a, eIdx.get(EK(a, nxt)), fIdx[fi], eIdx.get(EK(prv, a))]);
    }
  });
  return out;
}

/* ---------- mirror ---------- */
export function mirror(pm, axis, merge) {
  const ax = { x: 0, y: 1, z: 2 }[axis || 'x'], eps = merge ?? 0.001, out = pm.clone(), map = new Int32Array(pm.nv);
  for (let i = 0; i < pm.nv; i++) {
    const c = pm.v[i * 3 + ax];
    if (Math.abs(c) <= eps) { out.v[i * 3 + ax] = 0; map[i] = i; }
    else { const p = pm.p(i); p[ax] = -p[ax]; map[i] = out.add(p[0], p[1], p[2]); }
  }
  pm.f.forEach(f => { if (f.every(i => map[i] === i)) return; out.f.push(f.map(i => map[i]).reverse()); });
  return out;
}

/* ---------- edit operations (all mutate pm, return info for the new selection) ---------- */
export function extrudeFaces(pm, faces, dist) {
  const F = new Set(faces); if (!F.size) return { faces: [] };
  const cnt = new Map();
  F.forEach(fi => { const f = pm.f[fi]; for (let i = 0; i < f.length; i++) { const k = EK(f[i], f[(i + 1) % f.length]); cnt.set(k, (cnt.get(k) || 0) + 1); } });
  const vn = new Map();
  F.forEach(fi => { const n = faceNormal(pm, pm.f[fi]); pm.f[fi].forEach(i => vn.set(i, addv(vn.get(i) || [0, 0, 0], n))); });
  const dup = new Map();
  vn.forEach((n, i) => { const p = pm.p(i); dup.set(i, pm.add(p[0], p[1], p[2])); });
  const side = [];
  F.forEach(fi => { const f = pm.f[fi]; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; if (cnt.get(EK(a, b)) === 1) side.push([a, b, dup.get(b), dup.get(a)]); } });
  F.forEach(fi => { pm.f[fi] = pm.f[fi].map(i => dup.get(i)); });
  vn.forEach((n, i) => { const d = dup.get(i), nn = norm(n), p = pm.p(d); const k = dist / Math.max(0.35, dot(nn, faceNormalSafe(n))); pm.set(d, p[0] + nn[0] * dist, p[1] + nn[1] * dist, p[2] + nn[2] * dist); });
  pm.f.push(...side);
  const keep = [...F];
  const map = compact(pm);
  return { faces: keep };
}
function faceNormalSafe(n) { return norm(n); }
export function extrudeEdges(pm, edges) {
  const ef = edgeFaces(pm), dup = new Map(), nf = [];
  const D = i => { if (!dup.has(i)) { const p = pm.p(i); dup.set(i, pm.add(p[0], p[1], p[2])); } return dup.get(i); };
  edges.forEach(k => {
    const fs = ef.get(k); if (!fs || fs.length !== 1) return;
    const f = pm.f[fs[0]], [a0, b0] = EA(k); let a = a0, b = b0;
    const ia = f.indexOf(a); if (f[(ia + 1) % f.length] !== b) { a = b0; b = a0; }
    nf.push([b, a, D(a), D(b)]);
  });
  const first = pm.f.length; pm.f.push(...nf);
  const newEdges = []; nf.forEach(q => newEdges.push(EK(q[2], q[3])));
  return { edges: newEdges, verts: [...dup.values()], faces: nf.map((_, i) => first + i) };
}
export function insetFaces(pm, faces, amount) {
  const out = [];
  faces.forEach(fi => {
    const f = pm.f[fi], c = faceCenter(pm, f);
    const nvs = f.map(i => { const p = pm.p(i); const q = addv(p, mul(sub(c, p), amount)); return pm.add(q[0], q[1], q[2]); });
    for (let i = 0; i < f.length; i++) { const j = (i + 1) % f.length; pm.f.push([f[i], f[j], nvs[j], nvs[i]]); }
    pm.f[fi] = nvs; out.push(fi);
  });
  return { faces: out };
}
/* single-segment edge bevel (works on closed manifold meshes: cube edges, edge loops, all edges) */
export function bevelEdges(pm, edges, width) {
  const S = new Set(edges); if (!S.size) return { faces: [] };
  const BV = new Set(); S.forEach(k => EA(k).forEach(i => BV.add(i)));
  // limit width by the shortest edge touching a bevelled vertex
  let minL = Infinity; pm.f.forEach(f => { for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; if (BV.has(a) || BV.has(b)) minL = Math.min(minL, len(sub(pm.p(a), pm.p(b)))); } });
  const w = Math.min(width, minL * 0.45);
  const corner = new Map(); // "v,f" -> new index
  const posKey = new Map(); // dedupe identical corner positions per vertex
  const origF = pm.f.map(f => f.slice());
  origF.forEach((f, fi) => {
    const n = f.length;
    for (let i = 0; i < n; i++) {
      const v = f[i]; if (!BV.has(v)) continue;
      const prv = f[(i - 1 + n) % n], nxt = f[(i + 1) % n], P = pm.p(v);
      let off = [0, 0, 0];
      if (S.has(EK(prv, v))) off = addv(off, mul(norm(sub(pm.p(nxt), P)), w));
      if (S.has(EK(v, nxt))) off = addv(off, mul(norm(sub(pm.p(prv), P)), w));
      let idx = v;
      if (len(off) > 1e-9) {
        const q = addv(P, off), key = v + ':' + q.map(x => Math.round(x * 1e5)).join(',');
        idx = posKey.get(key); if (idx === undefined) { idx = pm.add(q[0], q[1], q[2]); posKey.set(key, idx); }
      }
      corner.set(v + ',' + fi, idx);
    }
  });
  const C = (v, fi) => BV.has(v) ? corner.get(v + ',' + fi) : v;
  const ef = new Map(); origF.forEach((f, fi) => { for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; const k = EK(a, b); let e = ef.get(k); if (!e) ef.set(k, e = []); e.push({ fi, a, b, i }); } });
  // unbevelled edges whose two faces moved their corners differently: put the other face's corner points into the edge (no T-junction gaps)
  const ins = new Map(); // "fi,i" -> [vertex, ...] inserted after corner i
  ef.forEach((e, k) => {
    if (S.has(k) || e.length !== 2) return;
    const [x, y] = e, A = pm.p(x.a), B = pm.p(x.b), D = sub(B, A), L2 = dot(D, D) || 1;
    const tOf = q => dot(sub(pm.p(q), A), D) / L2;
    const side = (me, other) => {
      const s0 = C(me.a, me.fi), s1 = C(me.b, me.fi); // traversed me.a -> me.b
      const t0 = tOf(s0), t1 = tOf(s1), dir = t1 >= t0 ? 1 : -1;
      const extra = [C(other.a, other.fi), C(other.b, other.fi)].filter(q => q !== s0 && q !== s1).filter((q, j, arr) => arr.indexOf(q) === j)
        .map(q => ({ q, t: tOf(q) })).filter(o => (o.t - t0) * dir > 1e-7 && (t1 - o.t) * dir > 1e-7).sort((m, n) => (m.t - n.t) * dir).map(o => o.q);
      if (extra.length) ins.set(me.fi + ',' + me.i, extra);
    };
    side(x, y); side(y, x);
  });
  pm.f = origF.map((f, fi) => { const g = []; f.forEach((v, i) => { g.push(C(v, fi)); const add = ins.get(fi + ',' + i); if (add) g.push(...add); }); return g; });
  const made = [];
  S.forEach(k => {
    const e = ef.get(k); if (!e || e.length !== 2) return;
    const f1 = e[0], f2 = e[1];
    const q = [corner.get(f1.b + ',' + f1.fi), corner.get(f1.a + ',' + f1.fi), corner.get(f1.a + ',' + f2.fi), corner.get(f1.b + ',' + f2.fi)];
    if (new Set(q).size >= 3) { made.push(pm.f.length); pm.f.push(dedupeRing(q)); }
  });
  // corner fills around each bevelled vertex
  const vf = Array.from({ length: origF.length ? Math.max(...origF.flat()) + 1 : 0 }, () => []);
  origF.forEach((f, fi) => f.forEach((v, i) => { if (BV.has(v)) vf[v].push({ fi, prv: f[(i - 1 + f.length) % f.length], nxt: f[(i + 1) % f.length] }); }));
  BV.forEach(v => {
    const fan = vf[v]; if (fan.length < 3) return;
    // order faces around v: face whose 'nxt' equals another face's 'prv'
    const ord = [fan[0]]; const used = new Set([0]);
    for (let s = 1; s < fan.length; s++) {
      const last = ord[ord.length - 1]; const j = fan.findIndex((x, ii) => !used.has(ii) && x.prv === last.nxt);
      if (j < 0) return; used.add(j); ord.push(fan[j]);
    }
    const keep = ord.filter(x => corner.get(v + ',' + x.fi) === v);
    if (keep.length === 1) { const g = keep[0].fi; pm.f[g] = pm.f[g].filter(q => q !== v); return; } // that face takes the corner itself
    const ring = dedupeRing(ord.map(x => corner.get(v + ',' + x.fi)));
    if (ring.length >= 3) {
      // fan order follows the faces' winding, so the polygon must be reversed to face outward
      const poly = ring.slice().reverse();
      let n0 = [0, 0, 0]; ord.forEach(x => { n0 = addv(n0, faceNormal(pm, origF[x.fi].map(i => i))); });
      const nn = faceNormal(pm, poly); made.push(pm.f.length); pm.f.push(dot(nn, n0) < 0 ? poly.reverse() : poly);
    }
  });
  compact(pm);
  return { faces: made };
}
function dedupeRing(a) { const r = []; a.forEach(x => { if (r[r.length - 1] !== x) r.push(x); }); while (r.length > 1 && r[0] === r[r.length - 1]) r.pop(); return r; }

/* loop cut through the quad ring that contains edge k; t = position along the ring edges (0..1) */
export function loopCut(pm, k, t) {
  t = t ?? 0.5;
  const ef = edgeFaces(pm);
  const ringEdges = new Map(); // key -> [aSide, bSide]
  const split = new Map(); // face -> [i] index of the entry edge in that face
  const [a0, b0] = EA(k);
  ringEdges.set(k, [a0, b0]);
  const walk = (startFace) => {
    let fi = startFace, ea = a0, eb = b0, guard = 0;
    while (fi !== undefined && guard++ < 100000) {
      const f = pm.f[fi]; if (f.length !== 4 || split.has(fi)) return;
      let i = f.findIndex((x, j) => (x === ea && f[(j + 1) % 4] === eb) || (x === eb && f[(j + 1) % 4] === ea)); if (i < 0) return;
      split.set(fi, i);
      // the entry edge as stored in the face is f[i] -> f[i+1]; opposite edge f[i+2] -> f[i+3]; f[i] pairs with f[i+3]
      const s0 = f[i], s1 = f[(i + 1) % 4], o1 = f[(i + 2) % 4], o0 = f[(i + 3) % 4];
      const aSide = ea === s0 ? o0 : o1, bSide = ea === s0 ? o1 : o0;
      const ok = EK(o0, o1); if (ringEdges.has(ok)) return;
      ringEdges.set(ok, [aSide, bSide]);
      const nf = (ef.get(ok) || []).filter(x => x !== fi); fi = nf[0]; ea = aSide; eb = bSide;
    }
  };
  (ef.get(k) || []).forEach(fi => walk(fi));
  const mid = new Map();
  ringEdges.forEach(([a, b], key) => { const p = addv(mul(pm.p(a), 1 - t), mul(pm.p(b), t)); mid.set(key, pm.add(p[0], p[1], p[2])); });
  const newF = [], newVerts = [...mid.values()];
  pm.f.forEach((f, fi) => {
    if (split.has(fi)) {
      const i = split.get(fi), A = f[i], B = f[(i + 1) % 4], C = f[(i + 2) % 4], D = f[(i + 3) % 4];
      const m1 = mid.get(EK(A, B)), m2 = mid.get(EK(C, D));
      newF.push([A, m1, m2, D], [m1, B, C, m2]);
    } else {
      // insert midpoints into other faces that touch a ring edge (T-junction into n-gons)
      const g = [];
      for (let j = 0; j < f.length; j++) { g.push(f[j]); const kk = EK(f[j], f[(j + 1) % f.length]); if (mid.has(kk)) g.push(mid.get(kk)); }
      newF.push(g);
    }
  });
  pm.f = newF;
  return { verts: newVerts, rings: ringEdges.size };
}
export function deleteFaces(pm, faces) { const S = new Set(faces); pm.f = pm.f.filter((_, i) => !S.has(i)); compact(pm); }
export function deleteVerts(pm, verts) { const S = new Set(verts); pm.f = pm.f.filter(f => !f.some(i => S.has(i))); compact(pm); }
export function deleteEdges(pm, edges) { const S = new Set(edges); pm.f = pm.f.filter(f => { for (let i = 0; i < f.length; i++) if (S.has(EK(f[i], f[(i + 1) % f.length]))) return false; return true; }); compact(pm); }
export function mergeVerts(pm, verts) {
  if (verts.length < 2) return null; let c = [0, 0, 0]; verts.forEach(i => { c = addv(c, pm.p(i)); }); c = mul(c, 1 / verts.length);
  const keep = verts[0], S = new Set(verts); pm.set(keep, c[0], c[1], c[2]);
  pm.f = pm.f.map(f => f.map(i => S.has(i) ? keep : i)); const map = compact(pm); return map[keep];
}
export function fillFace(pm, verts, viewDir) {
  if (verts.length < 3) return -1;
  const P = verts.map(i => pm.p(i)); let c = [0, 0, 0]; P.forEach(p => { c = addv(c, p); }); c = mul(c, 1 / P.length);
  // plane normal from points (Newell over centroid fan)
  let n = [0, 0, 0]; for (let i = 0; i < P.length; i++) n = addv(n, cross(sub(P[i], c), sub(P[(i + 1) % P.length], c)));
  if (len(n) < 1e-9) n = viewDir ? mul(viewDir, -1) : [0, 1, 0]; n = norm(n);
  const u = norm(Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), w = cross(n, u);
  const ord = verts.map((i, j) => ({ i, a: Math.atan2(dot(sub(P[j], c), w), dot(sub(P[j], c), u)) })).sort((x, y) => x.a - y.a).map(x => x.i);
  let f = ord; const fn = faceNormal(pm, f);
  if (viewDir && dot(fn, viewDir) > 0) f = f.reverse();
  pm.f.push(f); return pm.f.length - 1;
}
export function flipFaces(pm, faces) { (faces && faces.length ? faces : pm.f.map((_, i) => i)).forEach(fi => pm.f[fi].reverse()); }
/* connected vertices from a seed set */
export function linked(pm, seed) {
  const nb = neighbors(pm), out = new Set(seed), st = [...seed];
  while (st.length) { const i = st.pop(); nb[i].forEach(j => { if (!out.has(j)) { out.add(j); st.push(j); } }); }
  return out;
}

/* ---------- primitive builders as polygon meshes (for edit / sculpt) ---------- */
export function fromThreeGeometry(geo) {
  const pos = geo.attributes.position.array, idx = geo.index ? geo.index.array : null;
  return fromTriangles(pos, idx);
}
