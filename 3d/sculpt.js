/* Mini Maker 3D Studio - sculpt + vertex paint brushes (v63).
   Works in the object's local space on a mmesh ({p, f, c?}); positions are changed in place.
   Raycast and brush queries go through uniform spatial hashes (triangles and vertices), so strokes stay quick on phones
   without a BVH library. Pure JS. */
import { tris, neighbors, count } from "./mmesh.js";

function Sculptor(m) { this.set(m); }
Sculptor.prototype.set = function (m) {
  this.m = m; this.n = count(m); var T = tris(m); this.idx = T.idx; this.face = T.face;
  this.nb = neighbors(m); this.nrm = new Float32Array(this.n * 3); this.normals(); this.grid(); this.dabs = 0;
};
Sculptor.prototype.normals = function (only) {
  var P = this.m.p, N = this.nrm, I = this.idx, i;
  N.fill(0);
  for (i = 0; i < I.length; i += 3) {
    var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
  }
  for (i = 0; i < N.length; i += 3) { var L = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= L; N[i + 1] /= L; N[i + 2] /= L; }
};
// spatial hashes: cell size ~ bbox/40 (triangles) and the same for vertices
Sculptor.prototype.grid = function () {
  var P = this.m.p, n = this.n, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], i, d;
  for (i = 0; i < n; i++) for (d = 0; d < 3; d++) { var v = P[i * 3 + d]; if (v < mn[d]) mn[d] = v; if (v > mx[d]) mx[d] = v; }
  var diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
  this.mn = mn; this.mx = mx; this.diag = diag;
  var cs = this.cs = Math.max(diag / 40, 1e-4); var TG = this.tg = new Map(), I = this.idx;
  for (i = 0; i < I.length; i += 3) {
    var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, lo = [], hi = [];
    for (d = 0; d < 3; d++) { lo[d] = Math.floor(Math.min(P[a + d], P[b + d], P[c + d]) / cs); hi[d] = Math.floor(Math.max(P[a + d], P[b + d], P[c + d]) / cs); }
    for (var x = lo[0]; x <= hi[0]; x++) for (var y = lo[1]; y <= hi[1]; y++) for (var z = lo[2]; z <= hi[2]; z++) { var k = x + "," + y + "," + z, L = TG.get(k); if (L) L.push(i / 3); else TG.set(k, [i / 3]); }
  }
  var VG = this.vg = new Map();
  for (i = 0; i < n; i++) { var kk = Math.floor(P[i * 3] / cs) + "," + Math.floor(P[i * 3 + 1] / cs) + "," + Math.floor(P[i * 3 + 2] / cs), V = VG.get(kk); if (V) V.push(i); else VG.set(kk, [i]); }
  this.dirty = 0;
};
function triHit(P, a, b, c, o, r) { // Moller-Trumbore, both sides; returns t or -1
  var e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
  var px = r[1] * e2z - r[2] * e2y, py = r[2] * e2x - r[0] * e2z, pz = r[0] * e2y - r[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-12) return -1; var inv = 1 / det, tx = o[0] - P[a], ty = o[1] - P[a + 1], tz = o[2] - P[a + 2];
  var u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) return -1;
  var qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (r[0] * qx + r[1] * qy + r[2] * qz) * inv; if (v < 0 || u + v > 1) return -1;
  var t = (e2x * qx + e2y * qy + e2z * qz) * inv; return t > 1e-7 ? t : -1;
}
// ray in local space (o, unit r): walk the cells along the ray, nearest hit wins
Sculptor.prototype.raycast = function (o, r) {
  var mn = this.mn, mx = this.mx, t0 = 0, t1 = Infinity, d;
  for (d = 0; d < 3; d++) { // slab test against the (slightly padded) bounds
    var pad = this.cs, lo = mn[d] - pad, hi = mx[d] + pad;
    if (Math.abs(r[d]) < 1e-12) { if (o[d] < lo || o[d] > hi) return null; continue; }
    var a = (lo - o[d]) / r[d], b = (hi - o[d]) / r[d]; if (a > b) { var s = a; a = b; b = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, b);
  }
  if (t0 > t1) return null;
  var cs = this.cs, step = cs * 0.5, seen = new Set(), tested = new Set(), best = Infinity, bt = -1, P = this.m.p, I = this.idx;
  for (var t = t0; t <= t1 + step; t += step) {
    var k = Math.floor((o[0] + r[0] * t) / cs) + "," + Math.floor((o[1] + r[1] * t) / cs) + "," + Math.floor((o[2] + r[2] * t) / cs);
    if (!seen.has(k)) {
      seen.add(k); var L = this.tg.get(k);
      if (L) for (var j = 0; j < L.length; j++) { var ti = L[j]; if (tested.has(ti)) continue; tested.add(ti); var h = triHit(P, I[ti * 3] * 3, I[ti * 3 + 1] * 3, I[ti * 3 + 2] * 3, o, r); if (h > 0 && h < best) { best = h; bt = ti; } }
    }
    if (bt >= 0 && best < t - cs * 1.8) break;
  }
  if (bt < 0) return null;
  var pt = [o[0] + r[0] * best, o[1] + r[1] * best, o[2] + r[2] * best], a3 = I[bt * 3] * 3, b3 = I[bt * 3 + 1] * 3, c3 = I[bt * 3 + 2] * 3;
  var ux = P[b3] - P[a3], uy = P[b3 + 1] - P[a3 + 1], uz = P[b3 + 2] - P[a3 + 2], vx = P[c3] - P[a3], vy = P[c3 + 1] - P[a3 + 1], vz = P[c3 + 2] - P[a3 + 2];
  var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L2 = Math.hypot(nx, ny, nz) || 1;
  return { t: best, point: pt, normal: [nx / L2, ny / L2, nz / L2], tri: bt, face: this.face[bt] };
};
Sculptor.prototype.near = function (c, rad) {
  var cs = this.cs, P = this.m.p, out = [], lo = [], hi = [], d;
  for (d = 0; d < 3; d++) { lo[d] = Math.floor((c[d] - rad) / cs); hi[d] = Math.floor((c[d] + rad) / cs); }
  if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 20000) { // brush bigger than the model: scan everything
    for (var i = 0; i < this.n; i++) { var q = Math.hypot(P[i * 3] - c[0], P[i * 3 + 1] - c[1], P[i * 3 + 2] - c[2]); if (q < rad) out.push(i, q); }
    return out;
  }
  for (var x = lo[0]; x <= hi[0]; x++) for (var y = lo[1]; y <= hi[1]; y++) for (var z = lo[2]; z <= hi[2]; z++) {
    var L = this.vg.get(x + "," + y + "," + z); if (!L) continue;
    for (var j = 0; j < L.length; j++) { var v = L[j], dd = Math.hypot(P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]); if (dd < rad) out.push(v, dd); }
  }
  return out;
};
var FALL = {
  smooth: function (x) { var k = 1 - x * x; return k * k; },
  sphere: function (x) { return Math.sqrt(Math.max(0, 1 - x * x)); },
  sharp: function (x) { var k = 1 - x; return k * k * k; },
  linear: function (x) { return 1 - x; },
  constant: function () { return 1; }
};
var BRUSHES = ["draw", "clay", "smooth", "grab", "inflate", "pinch", "flatten", "crease"];

/* one dab: o = { brush, c (centre), rad, str (0..1), inv, fall, sym, grab: {delta} } */
Sculptor.prototype.dab = function (o) {
  var self = this, centres = [[o.c, o.delta]];
  if (o.sym) { var mc = [-o.c[0], o.c[1], o.c[2]]; if (Math.abs(o.c[0]) > o.rad * 0.05) centres.push([mc, o.delta ? [-o.delta[0], o.delta[1], o.delta[2]] : null]); }
  centres.forEach(function (cc, k) { self.one(o, cc[0], cc[1], k); });
  this.dabs++; this.dirty++;
  if (this.dirty > 20) this.grid(); // keep the hashes close to the moving surface
};
Sculptor.prototype.one = function (o, c, delta, side) {
  var P = this.m.p, N = this.nrm, rad = o.rad, f = FALL[o.fall] || FALL.smooth, s = Math.max(0, Math.min(1, o.str)), sg = o.inv ? -1 : 1, i, d;
  if (o.brush === "grab") { // the vertices picked when the stroke started follow the finger
    var G = side ? this.grabB : this.grabA; if (!G || !delta) return;
    for (i = 0; i < G.length; i += 2) { var v = G[i], w = G[i + 1]; P[v * 3] += delta[0] * w; P[v * 3 + 1] += delta[1] * w; P[v * 3 + 2] += delta[2] * w; }
    return;
  }
  var L = this.near(c, rad); if (!L.length) return;
  // area normal + centre of the touched surface
  var an = [0, 0, 0], ac = [0, 0, 0], ws = 0;
  for (i = 0; i < L.length; i += 2) { var vi = L[i], ww = f(L[i + 1] / rad); for (d = 0; d < 3; d++) { an[d] += N[vi * 3 + d] * ww; ac[d] += P[vi * 3 + d] * ww; } ws += ww; }
  var al = Math.hypot(an[0], an[1], an[2]) || 1; an = an.map(function (x) { return x / al; }); if (ws) ac = ac.map(function (x) { return x / ws; });
  var amt = rad * 0.12 * s, nb = this.nb, tmp = new Float32Array(L.length / 2 * 3);
  if (o.brush === "smooth") { // average of neighbours, computed first so the result doesn't depend on order
    for (i = 0; i < L.length; i += 2) { var v1 = L[i], a = nb.off[v1], b = nb.off[v1 + 1], k3 = i / 2 * 3; if (b <= a) { tmp[k3] = P[v1 * 3]; tmp[k3 + 1] = P[v1 * 3 + 1]; tmp[k3 + 2] = P[v1 * 3 + 2]; continue; } for (var j = a; j < b; j++) for (d = 0; d < 3; d++) tmp[k3 + d] += P[nb.adj[j] * 3 + d]; for (d = 0; d < 3; d++) tmp[k3 + d] /= (b - a); }
  }
  for (i = 0; i < L.length; i += 2) {
    var vv = L[i], fw = f(L[i + 1] / rad), w2 = fw * s, p = vv * 3, dd2, tx, ty, tz, dot;
    switch (o.brush) {
      case "draw": for (d = 0; d < 3; d++) P[p + d] += an[d] * amt * fw * sg; break;
      case "inflate": for (d = 0; d < 3; d++) P[p + d] += N[p + d] * amt * fw * sg; break;
      case "smooth": for (d = 0; d < 3; d++) P[p + d] += (tmp[i / 2 * 3 + d] - P[p + d]) * Math.min(1, w2 * 0.9); break;
      case "flatten": dd2 = (P[p] - ac[0]) * an[0] + (P[p + 1] - ac[1]) * an[1] + (P[p + 2] - ac[2]) * an[2]; for (d = 0; d < 3; d++) P[p + d] -= an[d] * dd2 * Math.min(1, w2 * 0.6); break;
      case "clay": { // build up towards a plane a little above the surface, never past it
        var off = rad * 0.08 * s * sg; dd2 = (P[p] - ac[0]) * an[0] + (P[p + 1] - ac[1]) * an[1] + (P[p + 2] - ac[2]) * an[2] - off;
        if (dd2 * sg < 0) for (d = 0; d < 3; d++) P[p + d] -= an[d] * dd2 * Math.min(1, fw * 0.5);
        break;
      }
      case "pinch": case "crease":
        tx = c[0] - P[p]; ty = c[1] - P[p + 1]; tz = c[2] - P[p + 2]; dot = tx * an[0] + ty * an[1] + tz * an[2]; tx -= an[0] * dot; ty -= an[1] * dot; tz -= an[2] * dot;
        var pk = (o.brush === "crease" ? 0.18 : 0.25) * w2 * sg;
        P[p] += tx * pk; P[p + 1] += ty * pk; P[p + 2] += tz * pk;
        if (o.brush === "crease") for (d = 0; d < 3; d++) P[p + d] -= an[d] * amt * 0.6 * fw * sg;
        break;
    }
  }
};
Sculptor.prototype.startGrab = function (c, rad, fall, sym) {
  var f = FALL[fall] || FALL.smooth, self = this;
  function pick(cc) { var L = self.near(cc, rad), o = []; for (var i = 0; i < L.length; i += 2) o.push(L[i], f(L[i + 1] / rad)); return o; }
  this.grabA = pick(c); this.grabB = sym && Math.abs(c[0]) > rad * 0.05 ? pick([-c[0], c[1], c[2]]) : null;
};
/* vertex paint: blend colour into m.c */
Sculptor.prototype.paint = function (o) {
  var m = this.m, n = this.n; if (!m.c || m.c.length !== n * 3) { m.c = new Float32Array(n * 3).fill(1); }
  var self = this, f = FALL[o.fall] || FALL.smooth, cs = [o.c]; if (o.sym && Math.abs(o.c[0]) > o.rad * 0.05) cs.push([-o.c[0], o.c[1], o.c[2]]);
  cs.forEach(function (c) { var L = self.near(c, o.rad); for (var i = 0; i < L.length; i += 2) { var v = L[i], w = Math.min(1, f(L[i + 1] / o.rad) * o.str); for (var d = 0; d < 3; d++) m.c[v * 3 + d] += (o.col[d] - m.c[v * 3 + d]) * w; } });
};
export { Sculptor, BRUSHES, FALL };
