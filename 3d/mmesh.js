/* Mini Maker 3D Studio - polygon mesh core (v63).
   A mesh is { p: Float32Array (xyz per vertex), f: [[i,j,k,...], ...] faces (counter-clockwise seen from outside),
   c?: Float32Array (rgb per vertex, vertex paint), uv?: Float32Array (uv per vertex) }.
   Topology operations never change their input: they return a new mesh, so undo can keep old face lists by reference.
   Pure JS, no three.js, so it can be tested on its own. */

var ATTR = [["c", 3], ["uv", 2]];

/* ---------- builder: copy a mesh, then add vertices (attributes blended from source vertices) ---------- */
function Builder(m) {
  this.p = Array.from(m.p); this.n = m.p.length / 3; this.at = {};
  var self = this;
  ATTR.forEach(function (a) { if (m[a[0]]) self.at[a[0]] = Array.from(m[a[0]]); });
}
Builder.prototype.add = function (x, y, z, src, w) {
  var i = this.n++; this.p.push(x, y, z);
  for (var k in this.at) {
    var st = k === "c" ? 3 : 2, A = this.at[k];
    for (var d = 0; d < st; d++) { var v = 0, ws = 0; if (src) for (var s = 0; s < src.length; s++) { var ww = w ? w[s] : 1; v += A[src[s] * st + d] * ww; ws += ww; } A.push(ws ? v / ws : (k === "c" ? 1 : 0)); }
  }
  return i;
};
Builder.prototype.pos = function (i) { return [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]; };
Builder.prototype.done = function (f) { var m = { p: new Float32Array(this.p), f: f }; for (var k in this.at) m[k] = new Float32Array(this.at[k]); return m; };

function vget(m, i) { return [m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]]; }
function ek(a, b) { return a < b ? a + "_" + b : b + "_" + a; }
function count(m) { return m.p.length / 3; }

/* ---------- primitives (sizes in metres, centred on the origin) ---------- */
function grid(nu, nv, fn) { // a (nu+1)x(nv+1) vertex grid mapped by fn(u,v) -> [x,y,z]
  var p = [], f = [], i, j;
  for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { var q = fn(i / nu, j / nv); p.push(q[0], q[1], q[2]); }
  for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = j * (nu + 1) + i; f.push([a, a + nu + 1, a + nu + 2, a + 1]); }
  return { p: p, f: f };
}
function cubeRaw(n) { // connected cube, n segments per edge, side 1
  var p = [], f = [], map = {};
  function V(x, y, z) { var k = Math.round(x * 1e4) + "," + Math.round(y * 1e4) + "," + Math.round(z * 1e4); if (map[k] != null) return map[k]; map[k] = p.length / 3; p.push(x, y, z); return map[k]; }
  // each side: origin + u axis + v axis, (u x v) points outwards
  var S = [[[-1, -1, 1], [2, 0, 0], [0, 2, 0]], [[1, -1, -1], [-2, 0, 0], [0, 2, 0]], [[1, -1, 1], [0, 0, -2], [0, 2, 0]], [[-1, -1, -1], [0, 0, 2], [0, 2, 0]], [[-1, 1, 1], [2, 0, 0], [0, 0, -2]], [[-1, -1, -1], [2, 0, 0], [0, 0, 2]]];
  S.forEach(function (s) {
    var ids = [], i, j;
    for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { var u = i / n, v = j / n; ids.push(V((s[0][0] + s[1][0] * u + s[2][0] * v) / 2, (s[0][1] + s[1][1] * u + s[2][1] * v) / 2, (s[0][2] + s[1][2] * u + s[2][2] * v) / 2)); }
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var a = j * (n + 1) + i; f.push([ids[a], ids[a + 1], ids[a + n + 2], ids[a + n + 1]]); }
  });
  return { p: p, f: f };
}
function prim(kind, o) {
  o = o || {}; var r, i, p, f, n, seg;
  if (kind === "cube") { r = cubeRaw(o.seg || 1); }
  else if (kind === "sphere") { // quad sphere: a subdivided cube pushed out to a sphere (all quads: good for loop cuts and sculpting)
    r = cubeRaw(o.seg || 6);
    for (i = 0; i < r.p.length; i += 3) { var x = r.p[i], y = r.p[i + 1], z = r.p[i + 2], L = Math.hypot(x, y, z) || 1; r.p[i] = x / L * 0.5; r.p[i + 1] = y / L * 0.5; r.p[i + 2] = z / L * 0.5; }
  } else if (kind === "plane") { n = o.seg || 1; r = grid(n, n, function (u, v) { return [u - 0.5, 0, v - 0.5]; }); }
  else if (kind === "cylinder" || kind === "cone") {
    seg = o.seg || 16; var rows = kind === "cone" ? 1 : (o.rows || 1); p = []; f = [];
    for (var j = 0; j <= rows; j++) for (i = 0; i < seg; i++) { var a = i / seg * Math.PI * 2, rr = kind === "cone" ? 0.5 * (1 - j / rows) : 0.5; if (kind === "cone" && j === rows) break; p.push(Math.sin(a) * rr, -0.5 + j / rows, Math.cos(a) * rr); }
    if (kind === "cone") {
      var tip = p.length / 3; p.push(0, 0.5, 0);
      for (i = 0; i < seg; i++) f.push([i, (i + 1) % seg, tip]);
      var bot = []; for (i = seg - 1; i >= 0; i--) bot.push(i); f.push(bot);
    } else {
      for (j = 0; j < rows; j++) for (i = 0; i < seg; i++) { var i2 = (i + 1) % seg; f.push([j * seg + i, j * seg + i2, (j + 1) * seg + i2, (j + 1) * seg + i]); }
      var top = [], bt = []; for (i = 0; i < seg; i++) top.push(rows * seg + i); for (i = seg - 1; i >= 0; i--) bt.push(i);
      f.push(top); f.push(bt);
    }
    r = { p: p, f: f };
  } else if (kind === "torus") {
    var R = o.R || 0.4, rt = o.r || 0.12, nu = o.seg || 24, nv = o.rows || 12; p = []; f = [];
    for (var a2 = 0; a2 < nu; a2++) for (var b2 = 0; b2 < nv; b2++) { var A = a2 / nu * Math.PI * 2, B = b2 / nv * Math.PI * 2, d = R + rt * Math.cos(B); p.push(Math.sin(A) * d, rt * Math.sin(B), Math.cos(A) * d); }
    for (a2 = 0; a2 < nu; a2++) for (b2 = 0; b2 < nv; b2++) { var A1 = (a2 + 1) % nu, B1 = (b2 + 1) % nv; f.push([a2 * nv + b2, A1 * nv + b2, A1 * nv + B1, a2 * nv + B1]); }
    r = { p: p, f: f };
  } else throw new Error("unknown primitive " + kind);
  return { p: new Float32Array(r.p), f: r.f };
}
// bake a transform into a mesh: scale [sx,sy,sz], rotation euler XYZ radians, then translate
function xform(m, s, rot, t) {
  var out = clone(m), P = out.p, cx = Math.cos(rot ? rot[0] : 0), sx = Math.sin(rot ? rot[0] : 0), cy = Math.cos(rot ? rot[1] : 0), sy = Math.sin(rot ? rot[1] : 0), cz = Math.cos(rot ? rot[2] : 0), sz = Math.sin(rot ? rot[2] : 0);
  for (var i = 0; i < P.length; i += 3) {
    var x = P[i] * (s ? s[0] : 1), y = P[i + 1] * (s ? s[1] : 1), z = P[i + 2] * (s ? s[2] : 1), q;
    q = y * cx - z * sx; z = y * sx + z * cx; y = q;   // X
    q = x * cy + z * sy; z = -x * sy + z * cy; x = q;  // Y
    q = x * cz - y * sz; y = x * sz + y * cz; x = q;   // Z
    P[i] = x + (t ? t[0] : 0); P[i + 1] = y + (t ? t[1] : 0); P[i + 2] = z + (t ? t[2] : 0);
  }
  var neg = s && s[0] * s[1] * s[2] < 0; if (neg) out.f = out.f.map(function (fc) { return fc.slice().reverse(); });
  return out;
}
function clone(m) { var o = { p: new Float32Array(m.p), f: m.f.map(function (x) { return x.slice(); }) }; ATTR.forEach(function (a) { if (m[a[0]]) o[a[0]] = new Float32Array(m[a[0]]); }); return o; }
// merge several meshes into one (no welding)
function merge(list) {
  var p = [], f = [], c = [], anyC = list.some(function (m) { return m.c; }), off = 0;
  list.forEach(function (m) {
    var n = count(m); for (var i = 0; i < m.p.length; i++) p.push(m.p[i]);
    if (anyC) for (i = 0; i < n * 3; i++) c.push(m.c ? m.c[i] : 1);
    m.f.forEach(function (fc) { f.push(fc.map(function (v) { return v + off; })); }); off += n;
  });
  var o = { p: new Float32Array(p), f: f }; if (anyC) o.c = new Float32Array(c); return o;
}

/* ---------- queries ---------- */
function tris(m) { // fan triangulation; returns { idx: Uint32Array, face: Int32Array (face index per triangle) }
  var n = 0; m.f.forEach(function (fc) { n += Math.max(0, fc.length - 2); });
  var idx = new Uint32Array(n * 3), face = new Int32Array(n), k = 0;
  m.f.forEach(function (fc, fi) { for (var j = 1; j < fc.length - 1; j++) { idx[k * 3] = fc[0]; idx[k * 3 + 1] = fc[j]; idx[k * 3 + 2] = fc[j + 1]; face[k++] = fi; } });
  return { idx: idx, face: face };
}
function triCount(m) { var n = 0; m.f.forEach(function (fc) { n += Math.max(0, fc.length - 2); }); return n; }
function fnormal(m, fc) { // Newell normal (unit)
  var nx = 0, ny = 0, nz = 0, P = m.p;
  for (var i = 0; i < fc.length; i++) { var a = fc[i] * 3, b = fc[(i + 1) % fc.length] * 3; nx += (P[a + 1] - P[b + 1]) * (P[a + 2] + P[b + 2]); ny += (P[a + 2] - P[b + 2]) * (P[a] + P[b]); nz += (P[a] - P[b]) * (P[a + 1] + P[b + 1]); }
  var L = Math.hypot(nx, ny, nz) || 1; return [nx / L, ny / L, nz / L];
}
function fcenter(m, fc) { var c = [0, 0, 0]; fc.forEach(function (v) { c[0] += m.p[v * 3]; c[1] += m.p[v * 3 + 1]; c[2] += m.p[v * 3 + 2]; }); return c.map(function (x) { return x / fc.length; }); }
function edgeMap(m) { // edge key -> [face indices]
  var E = new Map();
  m.f.forEach(function (fc, fi) { for (var i = 0; i < fc.length; i++) { var k = ek(fc[i], fc[(i + 1) % fc.length]), L = E.get(k); if (L) L.push(fi); else E.set(k, [fi]); } });
  return E;
}
function edges(m) { var out = []; edgeMap(m).forEach(function (v, k) { var s = k.split("_"); out.push([+s[0], +s[1]]); }); return out; }
function bounds(m) {
  var mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (var i = 0; i < m.p.length; i += 3) for (var d = 0; d < 3; d++) { if (m.p[i + d] < mn[d]) mn[d] = m.p[i + d]; if (m.p[i + d] > mx[d]) mx[d] = m.p[i + d]; }
  return { min: mn, max: mx };
}
function neighbors(m) { // CSR adjacency over edges
  var n = count(m), sets = []; for (var i = 0; i < n; i++) sets.push([]);
  m.f.forEach(function (fc) { for (var i = 0; i < fc.length; i++) { var a = fc[i], b = fc[(i + 1) % fc.length]; if (sets[a].indexOf(b) < 0) sets[a].push(b); if (sets[b].indexOf(a) < 0) sets[b].push(a); } });
  var off = new Int32Array(n + 1), tot = 0; for (i = 0; i < n; i++) { off[i] = tot; tot += sets[i].length; } off[n] = tot;
  var adj = new Int32Array(tot); for (i = 0; i < n; i++) adj.set(sets[i], off[i]);
  return { off: off, adj: adj };
}

/* ---------- clean-up ---------- */
function compact(m) { // drop unused vertices and degenerate faces
  var n = count(m), used = new Int32Array(n).fill(-1), k = 0, f = [];
  m.f.forEach(function (fc) {
    var q = []; fc.forEach(function (v) { if (q[q.length - 1] !== v) q.push(v); }); if (q.length > 1 && q[0] === q[q.length - 1]) q.pop();
    if (q.length >= 3) f.push(q);
  });
  f.forEach(function (fc) { fc.forEach(function (v) { if (used[v] < 0) used[v] = k++; }); });
  var o = { p: new Float32Array(k * 3), f: f.map(function (fc) { return fc.map(function (v) { return used[v]; }); }) };
  ATTR.forEach(function (a) { if (m[a[0]]) o[a[0]] = new Float32Array(k * a[1]); });
  for (var i = 0; i < n; i++) if (used[i] >= 0) {
    o.p.set(m.p.subarray(i * 3, i * 3 + 3), used[i] * 3);
    ATTR.forEach(function (a) { if (m[a[0]]) o[a[0]].set(m[a[0]].subarray(i * a[1], i * a[1] + a[1]), used[i] * a[1]); });
  }
  return o;
}
function mergeByDistance(m, eps, only) { // weld vertices closer than eps (only: optional Set of vertex ids)
  eps = eps || 1e-4; var n = count(m), rep = new Int32Array(n), H = new Map(), inv = 1 / eps;
  for (var i = 0; i < n; i++) {
    rep[i] = i; if (only && !only.has(i)) continue;
    var x = m.p[i * 3], y = m.p[i * 3 + 1], z = m.p[i * 3 + 2], cx = Math.floor(x * inv), cy = Math.floor(y * inv), cz = Math.floor(z * inv), found = -1;
    for (var dx = -1; dx <= 1 && found < 0; dx++) for (var dy = -1; dy <= 1 && found < 0; dy++) for (var dz = -1; dz <= 1 && found < 0; dz++) {
      var L = H.get((cx + dx) + "," + (cy + dy) + "," + (cz + dz)); if (!L) continue;
      for (var j = 0; j < L.length; j++) { var q = L[j]; if (Math.hypot(m.p[q * 3] - x, m.p[q * 3 + 1] - y, m.p[q * 3 + 2] - z) <= eps) { found = q; break; } }
    }
    if (found >= 0) rep[i] = found; else { var key = cx + "," + cy + "," + cz, LL = H.get(key); if (LL) LL.push(i); else H.set(key, [i]); }
  }
  var o = { p: m.p, f: m.f.map(function (fc) { return fc.map(function (v) { return rep[v]; }); }) }; ATTR.forEach(function (a) { if (m[a[0]]) o[a[0]] = m[a[0]]; });
  var r = compact(o); r.removed = n - count(r); return r;
}
function deleteFaces(m, set) { var o = { p: m.p, f: m.f.filter(function (fc, i) { return !set.has(i); }) }; ATTR.forEach(function (a) { if (m[a[0]]) o[a[0]] = m[a[0]]; }); return compact(o); }
function flip(m, set) { var o = Object.assign({}, m); o.f = m.f.map(function (fc, i) { return !set || set.has(i) ? fc.slice().reverse() : fc; }); return o; }

/* ---------- editing operations (return { m, sel } where sel = new selected face ids) ---------- */
function extrude(m, set, dist) {
  if (!set || !set.size) return { m: m, sel: new Set() };
  var B = new Builder(m), nrm = {}, dup = {}, f = m.f.slice(), sel = new Set();
  set.forEach(function (fi) { var n = fnormal(m, m.f[fi]); m.f[fi].forEach(function (v) { var a = nrm[v] || (nrm[v] = [0, 0, 0, 0]); a[0] += n[0]; a[1] += n[1]; a[2] += n[2]; a[3]++; }); });
  Object.keys(nrm).forEach(function (k) { var v = +k, a = nrm[k], L = Math.hypot(a[0], a[1], a[2]) || 1, p = B.pos(v); dup[v] = B.add(p[0] + a[0] / L * dist, p[1] + a[1] / L * dist, p[2] + a[2] / L * dist, [v]); });
  var inSel = new Set(); set.forEach(function (fi) { var fc = m.f[fi]; for (var i = 0; i < fc.length; i++) inSel.add(fc[i] + ">" + fc[(i + 1) % fc.length]); });
  set.forEach(function (fi) {
    var fc = m.f[fi];
    for (var i = 0; i < fc.length; i++) { var a = fc[i], b = fc[(i + 1) % fc.length]; if (!inSel.has(b + ">" + a)) f.push([a, b, dup[b], dup[a]]); }
    f[fi] = fc.map(function (v) { return dup[v]; }); sel.add(fi);
  });
  return { m: B.done(f), sel: sel };
}
function inset(m, set, amt, depth) { // each face gets a smaller copy inside it plus a ring of quads; depth moves the inner face along its normal
  if (!set || !set.size) return { m: m, sel: new Set() };
  amt = Math.max(0.01, Math.min(0.95, amt)); depth = depth || 0;
  var B = new Builder(m), f = m.f.slice(), sel = new Set();
  set.forEach(function (fi) {
    var fc = m.f[fi], c = fcenter(m, fc), n = fnormal(m, fc);
    var inner = fc.map(function (v) { var p = B.pos(v); return B.add(p[0] + (c[0] - p[0]) * amt + n[0] * depth, p[1] + (c[1] - p[1]) * amt + n[1] * depth, p[2] + (c[2] - p[2]) * amt + n[2] * depth, [v]); });
    for (var i = 0; i < fc.length; i++) { var j = (i + 1) % fc.length; f.push([fc[i], fc[j], inner[j], inner[i]]); }
    f[fi] = inner; sel.add(fi);
  });
  return { m: B.done(f), sel: sel };
}
function bevelFaces(m, set, w) { return inset(m, set, 0.18, w == null ? 0.04 : w); }
// loop cut through the quad ring that crosses edge (a,b)
function loopCut(m, a, b, frac) {
  frac = frac == null ? 0.5 : frac;
  var E = edgeMap(m), start = ek(a, b), cut = new Map(), quads = new Map(); // edge key -> [v0,v1] (direction for frac); face -> [i (edge index in face)]
  function walk(fi, key) {
    while (fi != null && !quads.has(fi)) {
      var fc = m.f[fi]; if (fc.length !== 4) return;
      var i; for (i = 0; i < 4; i++) if (ek(fc[i], fc[(i + 1) % 4]) === key) break;
      if (i === 4) return;
      quads.set(fi, i);
      if (!cut.has(key)) cut.set(key, [fc[i], fc[(i + 1) % 4]]);
      var ok = ek(fc[(i + 2) % 4], fc[(i + 3) % 4]); if (!cut.has(ok)) cut.set(ok, [fc[(i + 3) % 4], fc[(i + 2) % 4]]);
      var nb = (E.get(ok) || []).filter(function (x) { return x !== fi; }); fi = nb.length === 1 ? nb[0] : null; key = ok;
    }
  }
  var fs = E.get(start) || []; if (!fs.length) return { m: m, n: 0 };
  walk(fs[0], start); if (fs[1] != null) walk(fs[1], start);
  if (!quads.size) return { m: m, n: 0 };
  var B = new Builder(m), mid = new Map();
  cut.forEach(function (d, key) { var p = B.pos(d[0]), q = B.pos(d[1]); mid.set(key, B.add(p[0] + (q[0] - p[0]) * frac, p[1] + (q[1] - p[1]) * frac, p[2] + (q[2] - p[2]) * frac, [d[0], d[1]], [1 - frac, frac])); });
  var f = [];
  m.f.forEach(function (fc, fi) {
    if (quads.has(fi)) {
      var i = quads.get(fi), q0 = fc[i], q1 = fc[(i + 1) % 4], q2 = fc[(i + 2) % 4], q3 = fc[(i + 3) % 4], me = mid.get(ek(q0, q1)), mo = mid.get(ek(q2, q3));
      f.push([q0, me, mo, q3]); f.push([me, q1, q2, mo]);
    } else { // keep neighbours watertight: insert the new points into their edges
      var o = []; for (var j = 0; j < fc.length; j++) { o.push(fc[j]); var k = ek(fc[j], fc[(j + 1) % fc.length]); if (mid.has(k)) o.push(mid.get(k)); }
      f.push(o);
    }
  });
  return { m: B.done(f), n: quads.size };
}
// Catmull-Clark subdivision (smooth=true) or plain split into quads (smooth=false)
function subdivide(m, smooth) {
  var n = count(m), P = m.p, E = edgeMap(m), B = new Builder(m), f = [];
  var fp = m.f.map(function (fc) { var c = fcenter(m, fc); return B.add(c[0], c[1], c[2], fc); });
  var ep = new Map();
  E.forEach(function (fs, key) {
    var s = key.split("_"), a = +s[0], b = +s[1], x = (P[a * 3] + P[b * 3]) / 2, y = (P[a * 3 + 1] + P[b * 3 + 1]) / 2, z = (P[a * 3 + 2] + P[b * 3 + 2]) / 2;
    if (smooth && fs.length === 2) { var f0 = B.pos(fp[fs[0]]), f1 = B.pos(fp[fs[1]]); x = (P[a * 3] + P[b * 3] + f0[0] + f1[0]) / 4; y = (P[a * 3 + 1] + P[b * 3 + 1] + f0[1] + f1[1]) / 4; z = (P[a * 3 + 2] + P[b * 3 + 2] + f0[2] + f1[2]) / 4; }
    ep.set(key, B.add(x, y, z, [a, b]));
  });
  if (smooth) { // move original vertices
    var vf = [], ve = [], i; for (i = 0; i < n; i++) { vf.push([]); ve.push([]); }
    m.f.forEach(function (fc, fi) { fc.forEach(function (v) { vf[v].push(fi); }); });
    var bnd = new Uint8Array(n);
    E.forEach(function (fs, key) { var s = key.split("_"), a = +s[0], b = +s[1]; ve[a].push(b); ve[b].push(a); if (fs.length === 1) { bnd[a] = 1; bnd[b] = 1; } });
    var np = new Float32Array(n * 3);
    for (i = 0; i < n; i++) {
      var p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], d;
      if (bnd[i]) { // boundary: 3/4 self + 1/8 each boundary neighbour
        var bn = ve[i].filter(function (o) { return (E.get(ek(i, o)) || []).length === 1; });
        if (bn.length === 2) for (d = 0; d < 3; d++) np[i * 3 + d] = p[d] * 0.75 + (P[bn[0] * 3 + d] + P[bn[1] * 3 + d]) * 0.125; else for (d = 0; d < 3; d++) np[i * 3 + d] = p[d];
        continue;
      }
      var k = vf[i].length; if (!k) { np.set(p, i * 3); continue; }
      var F = [0, 0, 0], R = [0, 0, 0];
      vf[i].forEach(function (fi) { var q = B.pos(fp[fi]); F[0] += q[0]; F[1] += q[1]; F[2] += q[2]; });
      ve[i].forEach(function (o) { R[0] += (P[i * 3] + P[o * 3]) / 2; R[1] += (P[i * 3 + 1] + P[o * 3 + 1]) / 2; R[2] += (P[i * 3 + 2] + P[o * 3 + 2]) / 2; });
      var ke = ve[i].length;
      for (d = 0; d < 3; d++) np[i * 3 + d] = (F[d] / k + 2 * R[d] / ke + (k - 3) * p[d]) / k;
    }
    for (i = 0; i < n * 3; i++) B.p[i] = np[i];
  }
  m.f.forEach(function (fc, fi) {
    for (var i = 0; i < fc.length; i++) { var v = fc[i], prev = fc[(i + fc.length - 1) % fc.length], next = fc[(i + 1) % fc.length]; f.push([v, ep.get(ek(v, next)), fp[fi], ep.get(ek(prev, v))]); }
  });
  return B.done(f);
}
// mirror across local X: copy, flip, weld the seam
function mirrorX(m, eps) {
  eps = eps || 1e-3; var n = count(m), B = new Builder(m), map = new Int32Array(n);
  for (var i = 0; i < n; i++) { var p = B.pos(i); map[i] = Math.abs(p[0]) <= eps ? i : B.add(-p[0], p[1], p[2], [i]); if (map[i] === i) B.p[i * 3] = 0; }
  var f = m.f.slice(); m.f.forEach(function (fc) { f.push(fc.map(function (v) { return map[v]; }).reverse()); });
  // faces lying flat on the seam would now be doubled: drop the copies
  var seen = new Set(), out = [];
  f.forEach(function (fc) { var k = fc.slice().sort(function (a, b) { return a - b; }).join(","); if (seen.has(k)) return; seen.add(k); out.push(fc); });
  return B.done(out);
}
// grow a vertex selection to the faces whose vertices are all selected
function facesOfVerts(m, vs) { var s = new Set(); m.f.forEach(function (fc, i) { if (fc.every(function (v) { return vs.has(v); })) s.add(i); }); return s; }
function vertsOfFaces(m, fs) { var s = new Set(); fs.forEach(function (i) { (m.f[i] || []).forEach(function (v) { s.add(v); }); }); return s; }

/* ---------- uv: box projection per vertex (used when a mesh has no uv of its own) ---------- */
function boxUV(m, nrm) {
  var n = count(m), uv = new Float32Array(n * 2), P = m.p;
  for (var i = 0; i < n; i++) {
    var ax = Math.abs(nrm[i * 3]), ay = Math.abs(nrm[i * 3 + 1]), az = Math.abs(nrm[i * 3 + 2]), x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (ax >= ay && ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; } else if (ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; } else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
  }
  return uv;
}

/* ---------- storage: faces as two Int32Arrays (sizes + indices) ---------- */
function pack(m) {
  var sz = new Int32Array(m.f.length), tot = 0; m.f.forEach(function (fc, i) { sz[i] = fc.length; tot += fc.length; });
  var ix = new Int32Array(tot), k = 0; m.f.forEach(function (fc) { for (var j = 0; j < fc.length; j++) ix[k++] = fc[j]; });
  var o = { p: new Float32Array(m.p), fs: sz, fi: ix }; ATTR.forEach(function (a) { if (m[a[0]]) o[a[0]] = new Float32Array(m[a[0]]); }); return o;
}
function unpack(o) {
  var f = [], k = 0, sz = o.fs, ix = o.fi; for (var i = 0; i < sz.length; i++) { var fc = new Array(sz[i]); for (var j = 0; j < sz[i]; j++) fc[j] = ix[k++]; f.push(fc); }
  var m = { p: new Float32Array(o.p), f: f }; ATTR.forEach(function (a) { if (o[a[0]]) m[a[0]] = new Float32Array(o[a[0]]); }); return m;
}
// from a triangle soup / indexed geometry (positions + optional index, uv, colour): weld by position
function fromArrays(pos, index, uv, col) {
  var n = pos.length / 3, m = { p: new Float32Array(pos), f: [] };
  if (uv && uv.length === n * 2) m.uv = new Float32Array(uv);
  if (col && col.length >= n * 3) { m.c = new Float32Array(n * 3); var st = col.length / n; for (var i = 0; i < n; i++) for (var d = 0; d < 3; d++) m.c[i * 3 + d] = col[i * st + d]; }
  if (index) for (i = 0; i < index.length; i += 3) m.f.push([index[i], index[i + 1], index[i + 2]]);
  else for (i = 0; i < n; i += 3) m.f.push([i, i + 1, i + 2]);
  // weld only when there's no uv seam to keep (textured imports keep their split vertices)
  return m.uv ? compact(m) : mergeByDistance(m, 1e-5);
}
// pair triangles that share an edge and lie flat into quads (makes imported meshes nicer to edit)
function trisToQuads(m, maxAng) {
  var lim = Math.cos((maxAng || 8) * Math.PI / 180), E = edgeMap(m), used = new Uint8Array(m.f.length), f = [];
  m.f.forEach(function (fc, fi) {
    if (used[fi]) return;
    if (fc.length === 3) {
      var n0 = fnormal(m, fc);
      for (var i = 0; i < 3; i++) {
        var a = fc[i], b = fc[(i + 1) % 3], c = fc[(i + 2) % 3], L = E.get(ek(a, b)) || [];
        var o = L.filter(function (x) { return x !== fi && !used[x] && m.f[x].length === 3; })[0]; if (o == null) continue;
        var n1 = fnormal(m, m.f[o]); if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < lim) continue;
        var d = m.f[o].filter(function (v) { return v !== a && v !== b; })[0];
        used[fi] = used[o] = 1; f.push([a, d, b, c]); return;
      }
    }
    used[fi] = 1; f.push(fc);
  });
  var r = Object.assign({}, m); r.f = f; return r;
}

export { prim, xform, clone, merge, tris, triCount, fnormal, fcenter, edgeMap, edges, bounds, neighbors, compact, mergeByDistance, deleteFaces, flip,
  extrude, inset, bevelFaces, loopCut, subdivide, mirrorX, facesOfVerts, vertsOfFaces, boxUV, pack, unpack, fromArrays, trisToQuads, ek, vget, count };
