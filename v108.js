/* v108 · Video → Animation that does not glitch + auto look (who / age / dress) + actions per part (window.MM108)
   Owner (Telugu, real phone, v107): "video glitch chala undi, and it does not predict boy or girl, walking or jumping,
   kid / young / older, and which dress. Needs to match at least the dress, walk etc."
   A. CLEAN MOVES (MM108.clean, called by vid2anim analyse() for every tracked person, 15 fps samples):
      left/right flip fix (arms / legs / ears swapped back when that is far closer to the last frame), per-landmark
      visibility gate (a joint the reader is not sure of is filled from its neighbours, not snapped), spike rejection
      (1-2 frame jumps away from both neighbours → re-interpolated; a frame with many jumps is dropped whole), zero-lag
      One Euro per joint (torso calm, wrists / ankles quick), bone lengths kept at their median, so arms and legs never
      stretch or shrink. After the 30 fps resample (MM107.up): Strong smoothing by default (Savitzky-Golay 7 + 9),
      root (hips) path smoothed, FOOT LOCK (a foot on the floor does not slide: the hips move by the planted foot,
      the long-term path still follows the video).
   B. ACTIONS (MM108.actions): walk / run / jump / stand / sit / wave / dance / punch / kick / turn per part of the video,
      from the clean pose (both feet up = jump, leg swing cadence + speed = walk / run, thigh flat = sit, wrist above the
      head swinging = wave, …). The character gets the library's matching action for each part (c.acts, Walk / Run timed
      to the video's own steps, Jump timed to take-off / landing), blended with the captured pose (c.mocap.lw: legs part
      clean cycle, arms / body always the video), parts on the bar are named by action (v107 c.segs).
   B. LOOK (MM108.looks): per person, all on the phone and free: body proportions (head vs height) + a face age / gender
      net (face-api.js ageGenderNet, MIT, lazy from jsDelivr, CPU) → Boy / Girl / Man / Woman and Kid / Teen / Adult / Older;
      MediaPipe Image Segmenter (selfie_multiclass_256x256, Apache-2.0, lazy from storage.googleapis.com) on a few person
      crops → hair / skin / top / bottom / shoe colours, short or full sleeves, pants / shorts / skirt / frock / long
      dress, hair length. Without the models (offline) the colours are read at the pose points. Not a face swap: the
      character is an original cartoon person with those colours and that outfit type.
   C. "Detected: …" card in the result sheet with Change selects (gender look, age, top, bottom, colours).
   Everything ends up as data on the character (c.o, c.acts, c.mocap, c.root), so preview = export. */
(function () {
  "use strict";
  var KEYS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
  // index into KEYS: 0 nose, 1/2 ears, 3/4 shoulders, 5/6 elbows, 7/8 wrists, 9/10 hips, 11/12 knees, 13/14 ankles, 15/16 toes
  var GROUPS = [[[3, 4], [5, 6], [7, 8]], [[9, 10], [11, 12], [13, 14], [15, 16]], [[1, 2]]];
  var BONES = [[9, 11], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [3, 5], [4, 6], [5, 7], [6, 8]]; // parent → child
  var KIND = [0, 0, 0, 0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2, 2, 2]; // 0 torso / head, 1 elbow / knee, 2 wrist / ankle / toe
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
  var ST = { strong: true, models: !!window.__v108Models }; // default smoothing: Strong; models: the optional online face age / gender net + cloth segmenter (OFF by default: v108 release = fast, nothing new downloaded; colours / clothes / age come from the video pixels under the pose points + body proportions)

  /* ================= A. clean moves ================= */
  function oneEuro(arr, fps, minCut, beta, dCut) {
    var out = new Array(arr.length), te = 1 / fps, xp = null, dxp = 0;
    function alpha(c) { var r = 2 * Math.PI * c * te; return r / (r + 1); }
    for (var i = 0; i < arr.length; i++) {
      var x = arr[i]; if (x == null || !isFinite(x)) { out[i] = xp; continue; }
      if (xp == null) { xp = x; out[i] = x; continue; }
      var dx = (x - xp) / te, ad = alpha(dCut); dxp = ad * dx + (1 - ad) * dxp;
      var c = minCut + beta * Math.abs(dxp), a = alpha(c); xp = a * x + (1 - a) * xp; out[i] = xp;
    }
    return out;
  }
  // forward + backward One Euro, averaged: no lag (a causal filter shifts every move later)
  function euro2(arr, fps, minCut, beta) {
    var f = oneEuro(arr, fps, minCut, beta, 1), b = oneEuro(arr.slice().reverse(), fps, minCut, beta, 1).reverse();
    return f.map(function (v, i) { return (v + b[i]) / 2; });
  }
  function fillGaps(a, ok) { // linear between good samples, held at the ends; a = numbers, ok = booleans
    var n = a.length, last = -1, out = a.slice();
    for (var i = 0; i < n; i++) {
      if (!ok[i]) continue;
      if (last < 0) { for (var j = 0; j < i; j++) out[j] = a[i]; }
      else if (i - last > 1) { for (j = last + 1; j < i; j++) out[j] = a[last] + (a[i] - a[last]) * (j - last) / (i - last); }
      last = i;
    }
    if (last >= 0) for (j = last + 1; j < n; j++) out[j] = a[last];
    return out;
  }
  function d3(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }
  // P = per frame the detected person ({img:[33], world:[33]}) or null; returns cleaned world (KEYS × xyz × n) + image (KEYS × xy × n)
  function clean(P, fps, opt) {
    opt = opt || {}; var n = P.length, K = KEYS.length, i, k, q, f;
    var W = [], I = [], V = [], miss = [];
    for (f = 0; f < n; f++) {
      var p = P[f]; miss.push(!p);
      W.push(KEYS.map(function (kk) { var w = p && p.world[kk]; return w ? [+w.x || 0, +w.y || 0, +w.z || 0] : [0, 0, 0]; }));
      I.push(KEYS.map(function (kk) { var m = p && p.img[kk]; return m ? [+m.x || 0, +m.y || 0] : [0, 0]; }));
      V.push(KEYS.map(function (kk) { var m = p && p.img[kk]; if (!m) return 0; var v = m.visibility != null ? +m.visibility : 1; if (m.presence != null) v = Math.min(v, +m.presence); return isFinite(v) ? v : 1; }));
    }
    var stat = { n: n, flips: 0, gated: 0, spikes: 0, dropped: 0, missing: miss.filter(Boolean).length };
    // 1. left / right flips: per group, swapped labels that sit far closer to the last good frame are swapped back
    var prev = -1;
    for (f = 0; f < n; f++) {
      if (miss[f]) continue;
      if (prev >= 0 && f - prev <= 3) {
        GROUPS.forEach(function (G) {
          var keep = 0, swap = 0;
          G.forEach(function (pr) { var a = pr[0], b = pr[1], A = I[f], B = I[prev]; keep += Math.hypot(A[a][0] - B[a][0], A[a][1] - B[a][1]) + Math.hypot(A[b][0] - B[b][0], A[b][1] - B[b][1]); swap += Math.hypot(A[a][0] - B[b][0], A[a][1] - B[b][1]) + Math.hypot(A[b][0] - B[a][0], A[b][1] - B[a][1]); });
          var wk = 0, ws = 0; G.forEach(function (pr) { var a = pr[0], b = pr[1], A = W[f], B = W[prev]; wk += d3(A[a], B[a]) + d3(A[b], B[b]); ws += d3(A[a], B[b]) + d3(A[b], B[a]); });
          if (swap < keep * 0.5 && keep > 0.03 * G.length && ws < wk) {
            G.forEach(function (pr) { var a = pr[0], b = pr[1], t; t = W[f][a]; W[f][a] = W[f][b]; W[f][b] = t; t = I[f][a]; I[f][a] = I[f][b]; I[f][b] = t; t = V[f][a]; V[f][a] = V[f][b]; V[f][b] = t; });
            stat.flips++;
          }
        });
      }
      prev = f;
    }
    // 2. visibility gate (a joint seen in < 40 % of the frames keeps its raw values: better than nothing)
    var ok = []; for (k = 0; k < K; k++) ok.push(new Array(n));
    for (k = 0; k < K; k++) {
      var good = 0; for (f = 0; f < n; f++) { ok[k][f] = !miss[f] && V[f][k] >= 0.5; if (ok[k][f]) good++; }
      if (good < 0.4 * (n - stat.missing)) for (f = 0; f < n; f++) ok[k][f] = !miss[f];
      else for (f = 0; f < n; f++) if (!miss[f] && !ok[k][f]) stat.gated++;
    }
    // 3. spikes: 1-2 frames far from the line between their neighbours while the neighbours agree (a real fast move does not)
    var bad = new Array(n).fill(0);
    for (k = 0; k < K; k++) {
      var thr = KIND[k] === 2 ? 0.2 : KIND[k] === 1 ? 0.15 : 0.1;
      for (var span = 1; span <= 2; span++) for (f = 1; f + span < n; f++) {
        var a0 = f - 1, a1 = f + span; if (!ok[k][a0] || !ok[k][a1]) continue;
        var nb = d3(W[a0][k], W[a1][k]); if (nb > thr) continue;
        for (var s = 0; s < span; s++) { var g = f + s; if (!ok[k][g]) continue; var u = (s + 1) / (span + 1), L = [0, 1, 2].map(function (z) { return W[a0][k][z] + (W[a1][k][z] - W[a0][k][z]) * u; });
          if (d3(W[g][k], L) > thr * 1.2) { ok[k][g] = false; bad[g]++; stat.spikes++; } }
      }
    }
    for (f = 0; f < n; f++) if (bad[f] >= 6 && !miss[f]) { stat.dropped++; for (k = 0; k < K; k++) ok[k][f] = false; }
    // 4. fill + zero-lag One Euro per joint
    var mc = opt.strong === false ? 1 : 0.7; // Strong: lower cut-offs
    var CUT = [[0.9 * mc, 0.5], [1.3 * mc, 1.5], [1.7 * mc, 3]];
    var Wc = [], Ic = [];
    for (k = 0; k < K; k++) {
      var okk = ok[k], any = okk.some(Boolean);
      Wc.push([0, 1, 2].map(function (z) { var col = W.map(function (fr) { return fr[k][z]; }); if (any) col = fillGaps(col, okk); return euro2(col, fps, CUT[KIND[k]][0], CUT[KIND[k]][1]); }));
      Ic.push([0, 1].map(function (z) { var col = I.map(function (fr) { return fr[k][z]; }); if (any) col = fillGaps(col, okk); return euro2(col, fps, CUT[KIND[k]][0] * 1.5, CUT[KIND[k]][1] * 2); }));
    }
    // 5. bone lengths: medians over the frames where both ends were seen; every frame keeps them (hips / shoulders kept centred)
    var pt = function (k, f) { return [Wc[k][0][f], Wc[k][1][f], Wc[k][2][f]]; }, put = function (k, f, v) { Wc[k][0][f] = v[0]; Wc[k][1][f] = v[1]; Wc[k][2][f] = v[2]; };
    var bl = BONES.map(function (b) { var L = []; for (f = 0; f < n; f++) if (ok[b[0]][f] && ok[b[1]][f]) L.push(d3(pt(b[0], f), pt(b[1], f))); return L.length ? med(L) : 0; });
    var widthOf = function (a, b) { var L = []; for (f = 0; f < n; f++) if (ok[a][f] && ok[b][f]) L.push(d3(pt(a, f), pt(b, f))); return med(L); };
    var hipW = widthOf(9, 10), shW = widthOf(3, 4);
    var spineL = (function () { var L = []; for (f = 0; f < n; f++) if (ok[3][f] && ok[4][f] && ok[9][f] && ok[10][f]) { var hm = mid(pt(9, f), pt(10, f)), sm = mid(pt(3, f), pt(4, f)); L.push(d3(hm, sm)); } return med(L); })();
    function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }
    function setLen(a, b, L) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(d[0], d[1], d[2]); if (!(m > 1e-6) || !(L > 0)) return b; return [a[0] + d[0] / m * L, a[1] + d[1] / m * L, a[2] + d[2] / m * L]; }
    function pair(a, b, W2) { var m = mid(a, b), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); if (!(l > 1e-6) || !(W2 > 0)) return [a, b]; var h = W2 / 2 / l; return [[m[0] - d[0] * h, m[1] - d[1] * h, m[2] - d[2] * h], [m[0] + d[0] * h, m[1] + d[1] * h, m[2] + d[2] * h]]; }
    for (f = 0; f < n; f++) {
      var hp = pair(pt(9, f), pt(10, f), hipW); put(9, f, hp[0]); put(10, f, hp[1]);
      var hm = mid(hp[0], hp[1]), sm0 = mid(pt(3, f), pt(4, f)), sm = setLen(hm, sm0, spineL), sh = [sm[0] - sm0[0], sm[1] - sm0[1], sm[2] - sm0[2]];
      var sp = pair(pt(3, f), pt(4, f), shW); put(3, f, [sp[0][0] + sh[0], sp[0][1] + sh[1], sp[0][2] + sh[2]]); put(4, f, [sp[1][0] + sh[0], sp[1][1] + sh[1], sp[1][2] + sh[2]]);
      [0, 1, 2].forEach(function (hk) { var v = pt(hk, f); put(hk, f, [v[0] + sh[0], v[1] + sh[1], v[2] + sh[2]]); });
      BONES.forEach(function (b, bi) { put(b[1], f, setLen(pt(b[0], f), pt(b[1], f), bl[bi])); });
    }
    stat.bones = bl.map(r3);
    return { W: Wc, I: Ic, stat: stat, ok: ok };
  }

  // joint pops (test / debug metric): frames where a joint jumps away from both neighbours by more than thr metres
  // (|2nd difference| of the 17 world points); a real fast move is smooth over 3 frames, a pop is not
  function pops(d, n, thr) {
    thr = thr || 0.06; var K = 17, c = 0;
    for (var i = 1; i < n - 1; i++) for (var k = 0; k < K; k++) { var b = (i * K + k) * 3, a = b - K * 3, e = b + K * 3, s = 0;
      for (var q = 0; q < 3; q++) { var v = d[a + q] - 2 * d[b + q] + d[e + q]; s += v * v; }
      if (Math.sqrt(s) > thr) { c++; break; } }
    return c;
  }
  /* ----- after the 30 fps resample: root smoothing + foot lock ----- */
  function gauss(a, sig) { // Gaussian low-pass (sig in samples), edges held
    var n = a.length, r = Math.max(1, Math.ceil(sig * 2.5)), w = [], s = 0, i, k;
    for (k = -r; k <= r; k++) { var g = Math.exp(-k * k / (2 * sig * sig)); w.push(g); s += g; }
    var out = new Array(n);
    for (i = 0; i < n; i++) { var acc = 0; for (k = -r; k <= r; k++) acc += w[k + r] * a[clamp(i + k, 0, n - 1)]; out[i] = acc / s; }
    return out;
  }
  // Gaussian low-pass with point-reflected edges (a steady drift / slope is kept to the last frame, no pull toward the end value)
  function gaussOdd(a, sig) {
    var n = a.length; if (n < 3) return a.slice(); var r = Math.max(1, Math.ceil(sig * 2.5)), w = [], s = 0, i, k;
    for (k = -r; k <= r; k++) { var g = Math.exp(-k * k / (2 * sig * sig)); w.push(g); s += g; }
    var at = function (j) { if (j < 0) { j = Math.min(n - 1, -j); return 2 * a[0] - a[j]; } if (j > n - 1) { j = Math.max(0, 2 * (n - 1) - j); return 2 * a[n - 1] - a[j]; } return a[j]; };
    var out = new Array(n); for (i = 0; i < n; i++) { var acc = 0; for (k = -r; k <= r; k++) acc += w[k + r] * at(i + k); out[i] = acc / s; }
    return out;
  }
  function mc(m, i, k) { var b = (i * 17 + k) * 3; return [m.d[b], m.d[b + 1], m.d[b + 2]]; }
  // feet in the 3D frame (x right, z toward the camera) = hips path + foot point of the pose; contact = lowest foot, on the floor, slow
  function feet(m, R) {
    var n = m.n, F = [[], []], Hh = [[], []];
    for (var i = 0; i < n; i++) {
      var aL = mc(m, i, 13), aR = mc(m, i, 14), tL = mc(m, i, 15), tR = mc(m, i, 16);
      var yL = Math.max(aL[1], tL[1]), yR = Math.max(aR[1], tR[1]), low = Math.max(yL, yR);
      F[0].push([R.x[i] + (aL[0] + tL[0]) / 2, R.z[i] - (aL[2] + tL[2]) / 2]); F[1].push([R.x[i] + (aR[0] + tR[0]) / 2, R.z[i] - (aR[2] + tR[2]) / 2]);
      Hh[0].push(low - yL + (+R.y[i] || 0)); Hh[1].push(low - yR + (+R.y[i] || 0));
    }
    return { F: F, H: Hh };
  }
  function contacts(m, R, fe) {
    var n = m.n, fps = m.fps, C = [[], []], SP = [[], []];
    for (var s = 0; s < 2; s++) for (var i = 0; i < n; i++) {
      var j = Math.max(0, i - 1), k = Math.min(n - 1, i + 1), sp = Math.hypot(fe.F[s][k][0] - fe.F[s][j][0], fe.F[s][k][1] - fe.F[s][j][1]) / ((k - j) / fps || 1);
      var rel = Math.hypot(mc(m, k, 13 + s)[0] - mc(m, j, 13 + s)[0], mc(m, k, 13 + s)[2] - mc(m, j, 13 + s)[2]) / ((k - j) / fps || 1);
      C[s].push((+R.y[i] || 0) < 0.03 && fe.H[s][i] < 0.05 && Math.min(sp, rel) < 0.9); SP[s].push(sp);
    }
    C.sp = SP; return C;
  }
  // mean sliding speed (m/s) of the foot that stands on the floor (the lowest one, while on the ground) — the test metric
  function slide(m, R) {
    if (!m || !R || !m.n) return 0; var fe = feet(m, R), n = m.n, fps = m.fps, s = 0, c = 0;
    for (var i = 1; i < n; i++) {
      if ((+R.y[i] || 0) > 0.03 || (+R.y[i - 1] || 0) > 0.03) continue;
      var f = fe.H[0][i] <= fe.H[1][i] ? 0 : 1; if (fe.H[f][i - 1] > 0.02) continue;
      s += Math.hypot(fe.F[f][i][0] - fe.F[f][i - 1][0], fe.F[f][i][1] - fe.F[f][i - 1][1]) * fps; c++;
    }
    return c ? s / c : 0;
  }
  function footLock(m, R) {
    var n = m.n; if (!R || n < 4) return null;
    var before = slide(m, R);
    // hips path: zero-lag smoothing (x / z from the image are noisy, z most)
    R.x = euro2(R.x, m.fps, 0.8, 0.6); R.z = euro2(R.z, m.fps, 0.35, 0.3);
    var fe = feet(m, R), C = contacts(m, R, fe), nx = [R.x[0]], nz = [R.z[0]], locked = 0;
    for (var i = 1; i < n; i++) {
      var dx = R.x[i] - R.x[i - 1], dz = R.z[i] - R.z[i - 1], ax = 0, az = 0, k = 0;
      // v108: both feet down → only the one that moves least in the world holds the body (a foot starting its swing is not averaged in)
      var both = C[0][i] && C[0][i - 1] && C[1][i] && C[1][i - 1], pick = both ? (C.sp[0][i] <= C.sp[1][i] ? 0 : 1) : -1;
      for (var s = 0; s < 2; s++) if (C[s][i] && C[s][i - 1] && (pick < 0 || pick === s)) {
        var p1 = mc(m, i, 13 + s), p0 = mc(m, i - 1, 13 + s), t1 = mc(m, i, 15 + s), t0 = mc(m, i - 1, 15 + s);
        ax += -(((p1[0] + t1[0]) - (p0[0] + t0[0])) / 2); az += (((p1[2] + t1[2]) - (p0[2] + t0[2])) / 2); k++;
      }
      if (k) { dx = ax / k; dz = az / k; locked++; }
      nx.push(nx[i - 1] + dx); nz.push(nz[i - 1] + dz);
    }
    nx = gauss(nx, 0.12 * m.fps); nz = gauss(nz, 0.12 * m.fps); // a foot change-over does not jerk the hips
    // long-term: still the video's path (drift between the two, low-passed over ~0.7 s, is added back)
    var sig = 1.6 * m.fps, ddx = gaussOdd(R.x.map(function (v, i) { return v - nx[i]; }), sig), ddz = gaussOdd(R.z.map(function (v, i) { return v - nz[i]; }), sig);
    R.x = nx.map(function (v, i) { return r3(v + ddx[i]); }); R.z = nz.map(function (v, i) { return r3(v + ddz[i]); });
    return { before: +before.toFixed(4), after: +slide(m, R).toFixed(4), locked: locked };
  }

  /* ================= B. actions per part ================= */
  var ACTN = { floorsit: "Sit on floor", walk: "Walk", run: "Run", jump: "Jump", stand: "Idle", sit: "Sit", wave: "Wave", dance: "Dance", punch: "Punch", kick: "Kick", turn: "Idle" };
  var LABEL = { floorsit: "Sitting", walk: "Walking", run: "Running", jump: "Jumping", stand: "Standing", sit: "Sitting", wave: "Waving", dance: "Dancing", punch: "Punching", kick: "Kicking", turn: "Turning" };
  function actions(tr) {
    var m = tr.mocap, R = tr.root, n = m.n, fps = m.fps, i, j, P = function (i, k) { return mc(m, i, k); };
    if (!n || !R) return { segs: [], lab: [] };
    var sm = function (a, s) { return gauss(a, s * fps); };
    // features per frame
    var spd = [], air = [], stride = [], sit = [], waveA = [], energy = [], yaw = tr.yaw && tr.yaw.length === n ? tr.yaw : null;
    for (i = 0; i < n; i++) {
      var j0 = Math.max(0, i - 1), j1 = Math.min(n - 1, i + 1), dt = (j1 - j0) / fps || 1;
      spd.push(Math.hypot(R.x[j1] - R.x[j0], 0.5 * (R.z[j1] - R.z[j0])) / dt); // the depth (z) comes from the body's size on the picture: bending changes it, so it counts half
      air.push(+R.y[i] || 0);
      // leg swing along the way the hips face (a step), not along the hip line (jumping jacks / side steps spread the feet sideways)
      var aL = P(i, 13), aR = P(i, 14), hl = P(i, 9), hr = P(i, 10), lx = hl[0] - hr[0], lz = hl[2] - hr[2], ll = Math.hypot(lx, lz) || 1;
      stride.push(Math.abs(((aL[0] - aR[0]) * -lz + (aL[2] - aR[2]) * lx) / ll));
      var hipY = (P(i, 9)[1] + P(i, 10)[1]) / 2, knY = (P(i, 11)[1] + P(i, 12)[1]) / 2, anY = (aL[1] + aR[1]) / 2, shY = (P(i, 3)[1] + P(i, 4)[1]) / 2;
      sit.push((knY - hipY) / Math.max(0.05, anY - hipY) < 0.42 && hipY - shY > 0.3 ? 1 : 0); // knees almost as high as the hips, body upright
      var hy = Math.min(P(i, 0)[1], (P(i, 1)[1] + P(i, 2)[1]) / 2);
      waveA.push(P(i, 7)[1] < hy - 0.02 ? 1 : P(i, 8)[1] < hy - 0.02 ? 2 : 0);
      var e = 0; [5, 6, 7, 8, 11, 12, 13, 14].forEach(function (k) { var a = P(j1, k), b = P(j0, k); e += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / dt; }); energy.push(e / 8);
    }
    spd = sm(spd, 0.25); energy = sm(energy, 0.3);
    // leg swing: alternating ankles (stride distance rises and falls) → cadence (steps / s) in a 1.2 s window
    var swing = stride.map(function (v, i) { return v; }), swS = sm(swing, 0.08), cad = [], amp = [];
    var W2 = Math.round(0.6 * fps);
    for (i = 0; i < n; i++) {
      var a = Math.max(1, i - W2), b = Math.min(n - 2, i + W2), pk = 0, mx = 0, mn = 9;
      for (j = a; j <= b; j++) { if (swS[j] > swS[j - 1] && swS[j] >= swS[j + 1] && swS[j] > 0.12) pk++; mx = Math.max(mx, swS[j]); mn = Math.min(mn, swS[j]); }
      cad.push(pk / ((b - a + 1) / fps)); amp.push(mx - mn);
    }
    // wrist above the head going side to side = wave
    var wv = []; for (i = 0; i < n; i++) { var a2 = Math.max(1, i - W2), b2 = Math.min(n - 1, i + W2), up = 0, sw = 0, last = 0, turns = 0;
      for (j = a2; j <= b2; j++) { if (waveA[j]) up++; var k2 = waveA[j] === 2 ? 8 : 7, vx = P(j, k2)[0] - P(j - 1, k2)[0]; if (waveA[j] && Math.abs(vx) > 0.004) { var sg = vx > 0 ? 1 : -1; if (last && sg !== last) turns++; last = sg; sw += Math.abs(vx); } }
      wv.push(up > (b2 - a2) * 0.5 && turns >= 2 && sw > 0.12 ? 1 : 0); }
    var lab = [];
    for (i = 0; i < n; i++) {
      var L = "stand";
      if (air[i] > 0.02) L = "jump";
      else if (sit[i]) L = "sit";
      else if (wv[i]) L = "wave";
      else if (spd[i] > 2.3 || (cad[i] > 2.6 && amp[i] > 0.3 && spd[i] > 1.2)) L = "run";
      else if ((spd[i] > 0.35 && amp[i] > 0.12) || (cad[i] >= 0.8 && amp[i] > 0.2)) L = "walk";
      else if (energy[i] > 1.1) L = "dance";
      lab.push(L);
    }
    // turn: the hips turn > 100° within a second while not moving much
    if (yaw) for (i = 0; i < n; i++) { var i2 = Math.min(n - 1, i + fps); if (Math.abs(yaw[i2] - yaw[i]) > 1.75 && lab[i] === "stand") for (j = i; j <= i2; j++) if (lab[j] === "stand") lab[j] = "turn"; }
    // jumps: from the crouch before take-off to the landing (+ a short settle)
    for (i = 1; i < n; i++) if (lab[i] === "jump" && lab[i - 1] !== "jump") { for (j = Math.max(0, i - Math.round(0.22 * fps)); j < i; j++) lab[j] = "jump"; }
    for (i = n - 2; i >= 0; i--) if (lab[i] === "jump" && lab[i + 1] !== "jump") { for (j = i + 1; j <= Math.min(n - 1, i + Math.round(0.15 * fps)); j++) lab[j] = "jump"; }
    // punch / kick moments (v104 acts2) own a short window
    (tr.acts2 || []).forEach(function (a) { if (a.kind !== "punch" && a.kind !== "kick") return; var c0 = Math.round((a.t - 0.25) * fps), c1 = Math.round((a.t + 0.2) * fps); for (j = Math.max(0, c0); j <= Math.min(n - 1, c1); j++) if (lab[j] !== "jump") lab[j] = a.kind; });
    // tidy: runs shorter than 0.4 s (jumps / hits 0.2 s) join their neighbour
    var segs = runs(lab, fps);
    for (var pass = 0; pass < 3; pass++) {
      var changed = false;
      for (i = 0; i < segs.length; i++) {
        var s = segs[i], len = (s.f1 - s.f0 + 1) / fps, minL = s.k === "jump" || s.k === "punch" || s.k === "kick" ? 0.2 : 0.4;
        if (len >= minL || segs.length === 1) continue;
        var nb = segs[i - 1] && segs[i + 1] ? ((segs[i - 1].f1 - segs[i - 1].f0) >= (segs[i + 1].f1 - segs[i + 1].f0) ? segs[i - 1] : segs[i + 1]) : segs[i - 1] || segs[i + 1];
        for (j = s.f0; j <= s.f1; j++) lab[j] = nb.k; changed = true;
      }
      segs = runs(lab, fps); if (!changed) break;
    }
    // walk / run: the left foot's steps (for timing the clean cycle) — when the left ankle is furthest in front of the right
    segs.forEach(function (s) {
      s.t0 = r3(s.f0 / fps); s.t1 = r3((s.f1 + 1) / fps);
      if (s.k === "walk" || s.k === "run") {
        var dir = Math.sign((R.x[s.f1] - R.x[s.f0]) || 1), st = [];
        var fw = []; for (j = s.f0; j <= s.f1; j++) { var dl = (P(j, 13)[0] - P(j, 14)[0]) * dir; fw.push(dl); }
        fw = gauss(fw, 0.05 * fps);
        for (j = 1; j < fw.length - 1; j++) if (fw[j] > 0.05 && fw[j] >= fw[j - 1] && fw[j] > fw[j + 1]) { if (!st.length || (j / fps - st[st.length - 1]) > 0.35) st.push(r3(j / fps)); }
        s.steps = st; s.cad = st.length > 1 ? r3((st.length - 1) / (st[st.length - 1] - st[0])) : 0;
      }
      if (s.k === "jump") { var up = -1, dn = -1; for (j = s.f0; j <= s.f1; j++) { if (air[j] > 0.05 && up < 0) up = j; if (air[j] > 0.05) dn = j; } s.tk = r3(Math.max(0, (up - s.f0) / fps)); s.ld = r3(Math.max(s.tk + 0.05, (dn + 1 - s.f0) / fps)); }
    });
    return { segs: segs, lab: lab };
  }
  function runs(lab, fps) { var out = [], i0 = 0; for (var i = 1; i <= lab.length; i++) if (i === lab.length || lab[i] !== lab[i0]) { out.push({ k: lab[i0], f0: i0, f1: i - 1 }); i0 = i; } return out; }
  // the character's steps (library actions, in place: the hips path comes from the video) + legs blend + parts
  var LEGW = { walk: 0.55, run: 0.55, jump: 0.5, floorsit: 0 }; // v109: floor sit = the legs of the floor style (floorsit.js / mm3d floorLayer)
  function steps(segs) {
    return segs.map(function (s) {
      var st = { act: ACTN[s.k] || "Idle", dir: "in", from: s.t0, to: s.t1, v2a: s.k };
      if (s.steps && s.steps.length) st.sync = s.steps.slice(0, 64);
      if (s.k === "jump") { st.tk = s.tk; st.ld = s.ld; }
      if (s.k === "floorsit" && s.t0 <= 0.05) st.v2in = 1; // v109: seated from the first frame (no sit-down ease)
      return st;
    });
  }
  function legW(segs) { var o = []; segs.forEach(function (s) { if (LEGW[s.k] != null) o.push([s.t0, s.t1, LEGW[s.k]]); }); return o; }
  // legs weight of the captured pose at local mocap time u (1 = only the video, < 1 = mixed with the clean library cycle), eased 0.2 s at the edges
  function legsAt(M, u) {
    var L = M && M.lw; if (!L || !L.length) return 1;
    for (var i = 0; i < L.length; i++) { var a = L[i][0], b = L[i][1]; if (u >= a - 0.2 && u <= b + 0.2) { var e = Math.min(1, (u - a + 0.2) / 0.4, (b + 0.2 - u) / 0.4); e = clamp(e, 0, 1); e = e * e * (3 - 2 * e); return 1 - (1 - L[i][2]) * e; } }
    return 1;
  }
  function summaryActs(segs) { var out = []; segs.forEach(function (s) { var l = LABEL[s.k] || s.k; if (s.k === "turn") return; if (!out.length || out[out.length - 1] !== l) out.push(l); }); return out.length ? out : ["Standing"]; }

  /* ================= B. look: samples while reading ================= */
  var LOOK_EVERY = 0.7, LOOK_MAX = 8;
  // called by vid2anim for every read frame: keeps a few person crops (+ a face crop) from the full-size video
  function grab(stt, v, t, ps) {
    if (!ps || !ps.length || window.__v108NoLook) return;
    stt.look = stt.look || { last: -9, n: 0 };
    var L = stt.look; if (L.n >= LOOK_MAX || t - L.last < LOOK_EVERY) return;
    var vw = v.videoWidth || v.width, vh = v.videoHeight || v.height; if (!vw || !vh) return;
    L.last = t; L.n++;
    ps.forEach(function (p) {
      if (!p || !p.img || p.img.length < 33) return;
      var xs = [], ys = []; p.img.forEach(function (q, i) { if (i > 10 || i === 0 || (q.visibility == null || q.visibility > 0.3)) { xs.push(q.x); ys.push(q.y); } });
      if (xs.length < 6) return;
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var hh = y1 - y0; y0 -= hh * 0.16; y1 += hh * 0.05;
      // v109: the whole head (hair ornaments) also when the body is short (sitting) or the video is sideways: a circle round the nose
      var edp = Math.hypot((p.img[7].x - p.img[8].x) * vw, (p.img[7].y - p.img[8].y) * vh) * 1.6, nz = p.img[0];
      x0 = Math.min(x0, nz.x - edp / vw); x1 = Math.max(x1, nz.x + edp / vw); y0 = Math.min(y0, nz.y - edp / vh); y1 = Math.max(y1, nz.y + edp / vh); hh = y1 - y0; var ww = x1 - x0, cx = (x0 + x1) / 2; ww = Math.max(ww, hh * 0.45) * 1.25; x0 = cx - ww / 2; x1 = cx + ww / 2;
      x0 = clamp(x0, 0, 1); x1 = clamp(x1, 0, 1); y0 = clamp(y0, 0, 1); y1 = clamp(y1, 0, 1); if (x1 - x0 < 0.02 || y1 - y0 < 0.05) return;
      var sx = x0 * vw, sy = y0 * vh, sw = (x1 - x0) * vw, sh = (y1 - y0) * vh, k = Math.min(1, 256 / Math.max(sw, sh));
      var cv = document.createElement("canvas"); cv.width = Math.max(8, Math.round(sw * k)); cv.height = Math.max(8, Math.round(sh * k));
      try { cv.getContext("2d").drawImage(v, sx, sy, sw, sh, 0, 0, cv.width, cv.height); } catch (e) { return; }
      var smp = { cv: cv, box: [x0, y0, x1 - x0, y1 - y0], img: p.img.map(function (q) { return { x: (q.x - x0) / (x1 - x0), y: (q.y - y0) / (y1 - y0), v: q.visibility == null ? 1 : +q.visibility }; }), t: t, aspect: vw / vh };
      // face: frontal enough (nose + both eyes seen), big enough
      var I = p.img, vis = function (i) { return I[i].visibility == null ? 1 : +I[i].visibility; };
      if (vis(0) > 0.7 && vis(2) > 0.6 && vis(5) > 0.6) {
        var ed = Math.hypot((I[7].x - I[8].x) * vw, (I[7].y - I[8].y) * vh), fs = Math.max(ed * 1.5, Math.hypot((I[2].x - I[5].x) * vw, (I[2].y - I[5].y) * vh) * 3.2);
        if (fs >= 36) {
          var fc = document.createElement("canvas"); fc.width = fc.height = 128;
          try { fc.getContext("2d").drawImage(v, I[0].x * vw - fs / 2, I[0].y * vh - fs * 0.55, fs, fs, 0, 0, 128, 128); smp.face = fc; } catch (e) {}
        }
      }
      p._ls = smp;
    });
  }

  /* ----- the models (lazy, free) ----- */
  var SEG_URL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";
  var FACE_BASE = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/";
  var segP = null, agP = null;
  function mpBase() { var s = document.querySelector('script[src*="vid2anim.js"]'); return (s ? s.src.replace(/vid2anim\.js.*$/, "") : "./") + "lib/mediapipe/"; }
  function segmenter() {
    if (segP) return segP; var B = mpBase();
    segP = window.MMMP.vision().then(function (X) { // v112: one shared loader (mpload.js)
      var V = X.V, fs = X.fs; return Promise.resolve().then(function () {
        return V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: window.__mmSegUrl || SEG_URL, delegate: "CPU" }, runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: false });
      });
    });
    segP.catch(function () { segP = null; });
    return segP;
  }
  function ageNet() {
    if (agP) return agP; var B = window.__mmFaceBase || FACE_BASE;
    agP = import(B + "dist/face-api.esm.js").then(function (F) {
      var tf = F.tf; return Promise.resolve(tf.setBackend ? tf.setBackend("cpu") : 0).then(function () { return tf.ready ? tf.ready() : 0; })
        .then(function () { return F.nets.ageGenderNet.loadFromUri(B + "model/"); }).then(function () { return F; });
    });
    agP.catch(function () { agP = null; });
    return agP;
  }
  function withTimeout(p, ms) { return Promise.race([p, new Promise(function (ok, no) { setTimeout(function () { no(new Error("timeout")); }, ms); })]); }

  /* ----- colours ----- */
  function hex(c) { return "#" + c.map(function (v) { return ("0" + clamp(Math.round(v), 0, 255).toString(16)).slice(-2); }).join(""); }
  function medCol(arr) { if (!arr.length) return null; var ch = [0, 1, 2].map(function (k) { return arr.map(function (c) { return c[k]; }).sort(function (a, b) { return a - b; })[Math.floor(arr.length / 2)]; }); return ch; }
  function cdist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  var NAMES = [["black", [25, 25, 25]], ["white", [240, 240, 240]], ["grey", [128, 128, 128]], ["red", [210, 40, 40]], ["pink", [240, 130, 170]], ["orange", [240, 140, 40]], ["yellow", [240, 210, 50]], ["green", [60, 160, 70]], ["blue", [40, 90, 200]], ["navy", [30, 40, 90]], ["purple", [130, 60, 160]], ["brown", [120, 80, 50]], ["beige", [215, 190, 150]], ["maroon", [120, 25, 40]], ["sky blue", [120, 180, 230]], ["teal", [20, 150, 140]], ["dark grey", [70, 70, 75]]];
  function cname(c) {
    if (!c) return ""; var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]), l = (mx + mn) / 2, s = mx - mn;
    if (s < 28) return l < 50 ? "black" : l < 100 ? "dark grey" : l < 175 ? "grey" : "white";
    var best = null, bd = 1e9; NAMES.forEach(function (n) { if (n[0] === "black" || n[0] === "white" || /grey/.test(n[0])) return; var d = cdist(c, n[1]); if (d < bd) { bd = d; best = n[0]; } }); return best;
  }
  function px(ctx, w, h, data, x, y) { var X = clamp(Math.round(x * (w - 1)), 0, w - 1), Y = clamp(Math.round(y * (h - 1)), 0, h - 1), i = (Y * w + X) * 4; return [data[i], data[i + 1], data[i + 2]]; }
  // points along the body (crop coords 0..1) per region
  function regions(I, ky) { // ky = crop width / height (an x distance in crop units × ky = the same length in y units)
    ky = ky || 1;
    var lerp = function (a, b, u) { return { x: I[a].x + (I[b].x - I[a].x) * u, y: I[a].y + (I[b].y - I[a].y) * u }; }, R = {};
    var quad = function (a, b, c, d, nu, nv) { var o = []; for (var i = 1; i <= nu; i++) for (var j = 1; j <= nv; j++) { var u = i / (nu + 1), v = j / (nv + 1); var top = { x: I[a].x + (I[b].x - I[a].x) * u, y: I[a].y + (I[b].y - I[a].y) * u }, bot = { x: I[d].x + (I[c].x - I[d].x) * u, y: I[d].y + (I[c].y - I[d].y) * u }; o.push({ x: top.x + (bot.x - top.x) * v, y: top.y + (bot.y - top.y) * v }); } return o; };
    R.torso = quad(11, 12, 24, 23, 4, 4);
    R.upArm = [0.35, 0.5, 0.65].map(function (u) { return lerp(11, 13, u); }).concat([0.35, 0.5, 0.65].map(function (u) { return lerp(12, 14, u); }));
    R.foreArm = [0.45, 0.65, 0.85].map(function (u) { return lerp(13, 15, u); }).concat([0.45, 0.65, 0.85].map(function (u) { return lerp(14, 16, u); }));
    R.thigh = [0.3, 0.5, 0.7].map(function (u) { return lerp(23, 25, u); }).concat([0.3, 0.5, 0.7].map(function (u) { return lerp(24, 26, u); }));
    R.shin = [0.35, 0.55, 0.75].map(function (u) { return lerp(25, 27, u); }).concat([0.35, 0.55, 0.75].map(function (u) { return lerp(26, 28, u); }));
    R.gapKnee = [0.4, 0.5, 0.6].map(function (u) { return lerp(25, 26, u); }); // between the knees: cloth = skirt / frock
    R.gapShin = [0.4, 0.5, 0.6].map(function (u) { var a = lerp(25, 27, 0.6), b = lerp(26, 28, 0.6); return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }; });
    R.shoe = [lerp(27, 31, 0.5), lerp(28, 32, 0.5), lerp(29, 31, 0.5), lerp(30, 32, 0.5)];
    var ed = Math.abs(I[7].x - I[8].x) || 0.05, nose = I[0];
    // v108: forehead + cheeks + nose (not under the nose: a beard / moustache there made dark "skin" → grey pants read as bare legs)
    var eyY = (I[2].y + I[5].y) / 2; R.face = [{ x: nose.x, y: nose.y }, { x: nose.x - ed * 0.28, y: nose.y - ed * 0.05 }, { x: nose.x + ed * 0.28, y: nose.y - ed * 0.05 }, { x: (I[2].x + I[5].x) / 2, y: eyY - ed * 0.25 }, { x: (I[2].x + I[5].x) / 2, y: eyY - ed * 0.4 }];
    R.hairTop = [{ x: nose.x, y: nose.y - ed * 1.0 }, { x: nose.x - ed * 0.3, y: nose.y - ed * 0.9 }, { x: nose.x + ed * 0.3, y: nose.y - ed * 0.9 }];
    // v109: on the hair cap (flowers / clips / hair bands = a girl's hair ornaments)
    R.hairDeco = []; for (var hd = 0; hd < 9; hd++) { var ha = -Math.PI * (0.15 + 0.7 * hd / 8); R.hairDeco.push({ x: nose.x + Math.cos(ha) * ed * 0.62, y: nose.y - (ed * 0.55 - Math.sin(ha) * ed * 0.45) * ky }); }
    var shY = (I[11].y + I[12].y) / 2; R.hairLong = [{ x: I[7].x, y: (I[7].y + shY) / 2 + ed * 0.3 }, { x: I[8].x, y: (I[8].y + shY) / 2 + ed * 0.3 }, { x: (I[7].x + I[11].x) / 2, y: shY + ed * 0.2 }, { x: (I[8].x + I[12].x) / 2, y: shY + ed * 0.2 }];
    return R;
  }
  // one crop → per region: colours + segmenter classes (0 bg, 1 hair, 2 body skin, 3 face skin, 4 clothes, 5 other)
  function readCrop(sm, mask) {
    var cv = sm.cv, w = cv.width, h = cv.height, data; try { data = cv.getContext("2d").getImageData(0, 0, w, h).data; } catch (e) { return null; }
    var R = regions(sm.img, w / h), out = {}, I = sm.img;
    out.legsApart = Math.abs(I[25].x - I[26].x) > Math.abs(I[23].x - I[24].x) * 0.9 && Math.abs(I[23].x - I[24].x) > 0.04; // knees at least hip width apart
    Object.keys(R).forEach(function (k) {
      out[k] = R[k].map(function (p) {
        if (!(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1)) return null;
        var c = px(null, w, h, data, p.x, p.y), cls = -1;
        if (mask) { var X = clamp(Math.round(p.x * (mask.w - 1)), 0, mask.w - 1), Y = clamp(Math.round(p.y * (mask.h - 1)), 0, mask.h - 1); cls = mask.a[Y * mask.w + X]; }
        return { c: c, cls: cls };
      }).filter(Boolean);
    });
    if (mask) { // whole-mask colours per class (more pixels than the pose points)
      var acc = { 1: [], 2: [], 3: [], 4: [] };
      for (var y = 0; y < mask.h; y += 2) for (var x = 0; x < mask.w; x += 2) { var cl = mask.a[y * mask.w + x]; if (acc[cl] && acc[cl].length < 4000) { var cc = px(null, w, h, data, x / (mask.w - 1), y / (mask.h - 1)); acc[cl].push(cc); } }
      out.cls = acc; out.body = (acc[2].length + acc[3].length + acc[4].length) * 4 / (mask.w * mask.h); // share of the crop that is the person
      // hair below the ears = long hair
      var sY = (sm.img[11].y + sm.img[12].y) / 2, eY = (sm.img[7].y + sm.img[8].y) / 2, hl = 0, ht = 0;
      for (y = Math.round(eY * mask.h); y < Math.round(Math.min(1, sY + 0.04) * mask.h); y++) for (x = 0; x < mask.w; x++) { if (mask.a[y * mask.w + x] === 1) hl++; ht++; }
      out.hairBelow = ht ? hl / ht : 0;
      var hairAll = 0; for (var i = 0; i < mask.a.length; i++) if (mask.a[i] === 1) hairAll++; out.hairFrac = hairAll / mask.a.length;
    }
    return out;
  }
  function segCrop(S, sm) {
    try {
      var r = S.segment(sm.cv), m = r && r.categoryMask; if (!m) return null;
      var a = m.getAsUint8Array(), o = { a: new Uint8Array(a), w: m.width, h: m.height }; try { m.close(); } catch (e) {} try { r.close && r.close(); } catch (e) {} return o;
    } catch (e) { return null; }
  }
  // one person's look from its samples (+ face net results)
  function lookOf(reads, faces, body, seg) {
    // the segmenter is used only where it really found the person (a tiny / blurry person comes back as background)
    if (seg && med(reads.map(function (r) { return r.body || 0; })) < 0.12) { seg = false; reads.forEach(function (r) { Object.keys(r).forEach(function (k) { if (Array.isArray(r[k])) r[k].forEach(function (x) { if (x && x.cls != null) x.cls = -1; }); }); r.cls = null; r.hairBelow = null; }); }
    var all = function (k) { var a = []; reads.forEach(function (r) { (r[k] || []).forEach(function (x) { a.push(x); }); }); return a; };
    var skinRef = medCol(seg ? reads.reduce(function (a, r) { return a.concat(r.cls ? r.cls[3].slice(0, 600) : []); }, []) : all("face").map(function (x) { return x.c; }).filter(function (c) { return c[0] - c[2] > 12 && c[0] > 60; })) || medCol(all("face").map(function (x) { return x.c; })) || [220, 180, 140];
    // a point is "skin" when the segmenter says skin, else when its colour is near the face skin
    var warm = skinRef[0] - skinRef[2] > 18; // skin is warm (red > blue); a grey / blue cloth near the skin's brightness is not skin
    var isSkin = function (x) { return x.cls === 2 || x.cls === 3 ? true : x.cls === 4 || x.cls === 0 ? false : cdist(x.c, skinRef) < 45 && (!warm || x.c[0] - x.c[2] > 10); };
    var isCloth = function (x) { return seg ? x.cls === 4 || x.cls === 5 : !isSkin(x); };
    var frac = function (k, fn) { var a = all(k); if (!a.length) return null; return a.filter(fn).length / a.length; };
    var colOf = function (k, fn) { return medCol(all(k).filter(fn).map(function (x) { return x.c; })); };
    var torsoCloth = frac("torso", isCloth), bare = torsoCloth != null && torsoCloth < 0.3; // no shirt: the torso is skin
    var top = bare ? skinRef : colOf("torso", isCloth) || colOf("torso", function () { return true; });
    // arms: looser skin test (arm skin is lit differently from the face; a warm colour near it, never grey / blue cloth or background)
    var armSkin = function (x) { return x.cls === 2 || x.cls === 3 ? true : x.cls === 4 || x.cls === 0 ? false : cdist(x.c, skinRef) < 70 && (!warm || x.c[0] - x.c[2] > 12); };
    var upSkin = frac("upArm", armSkin), foreSkin = frac("foreArm", armSkin), thighSkin = frac("thigh", isSkin), shinSkin = frac("shin", isSkin);
    // between the knees / shins only counts when the legs are apart on the picture (a side view puts one leg over the other)
    var gapPts = function (k) { var a = []; reads.forEach(function (r) { if (r.legsApart) (r[k] || []).forEach(function (x) { a.push(x); }); }); return a; };
    var gfrac = function (k) { var a = gapPts(k); if (a.length < 3) return null; return a.filter(function (x) { return seg ? x.cls === 4 : !isSkin(x) && (top ? cdist(x.c, top) < 60 : false); }).length / a.length; };
    var gapK = gfrac("gapKnee"), gapS = gfrac("gapShin");
    var thighCol = colOf("thigh", isCloth), shinCol = colOf("shin", isCloth);
    var bot = thighCol || shinCol || top;
    var sleeves = bare ? "none" : upSkin == null ? "short" : upSkin > 0.85 ? "none" : foreSkin != null && foreSkin < 0.4 ? "long" : "short";
    var sameTB = !bare && top && bot ? cdist(top, bot) < 55 : false, bottom, topT;
    var shinBare = shinSkin != null && shinSkin > 0.55, thighCl = thighSkin == null || thighSkin < 0.5;
    if (gapS != null && gapS > 0.6 && sameTB) { topT = "saree"; bottom = "skirt"; } // cloth between the shins, top colour = long dress / saree
    else if ((gapK != null && gapK > 0.6 && sameTB) || (sameTB && thighCl && shinBare)) { topT = "dress"; bottom = "skirt"; } // frock / dress to the knees (same cloth top to thighs, bare shins)
    else if (gapK != null && gapK > 0.6) { bottom = "skirt"; topT = sleeves === "long" ? "shirt" : "tshirt"; }
    else { bottom = shinBare && thighCl ? "shorts" : shinBare && !thighCl ? "shorts" : "pants"; topT = sleeves === "long" ? "shirt" : "tshirt"; }
    var shoeAll = all("shoe"), shoeSkin = shoeAll.length ? shoeAll.filter(isSkin).length / shoeAll.length : 0, barefoot = shoeSkin > 0.6;
    var shoe = barefoot ? skinRef : medCol(shoeAll.filter(function (x) { return !isSkin(x); }).map(function (x) { return x.c; })) || medCol(shoeAll.map(function (x) { return x.c; }));
    var hairC = medCol(seg ? reads.reduce(function (a, r) { return a.concat(r.cls ? r.cls[1].slice(0, 800) : []); }, []) : all("hairTop").map(function (x) { return x.c; })) || [30, 25, 22];
    var hb = reads.map(function (r) { return r.hairBelow; }).filter(function (v) { return v != null; }), hairFrac = reads.map(function (r) { return r.hairFrac; }).filter(function (v) { return v != null; });
    var hairLong = hb.length ? med(hb) > 0.08 : null, bald = false;
    if (!hb.length) { // v108 (no segmenter): hair colour on the neck / shoulders = long hair, skin or other colour there = short
      var hlp = all("hairLong"), hn = hlp.filter(function (x) { return !isSkin(x) && cdist(x.c, hairC) < 48 && (!top || cdist(x.c, top) > 40 || cdist(hairC, top) < 40); }).length;
      if (hlp.length >= 4) { var hf = hn / hlp.length; hairLong = hf > 0.55 ? true : hf < 0.25 ? false : null; }
    } // bald is not guessed (a small head in the picture shows little hair)
    // v109: hair ornaments (flowers / clips / a hair band on the hair cap: bright colour or white on dark hair) → a girl
    var decoR = 0, decoN = 0; reads.forEach(function (r) { var a = r.hairDeco || []; if (a.length < 4) return; decoN++;
      var k = a.filter(function (x) { var c = x.c, mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); if (cdist(c, hairC) < 70 || cdist(c, skinRef) < 45) return false; return (mx - mn > 70 && mx > 140) || (mn > 200 && Math.max(hairC[0], hairC[1], hairC[2]) < 110); }).length;
      if (k >= 2) decoR++; });
    var hairDeco = decoN >= 2 && decoR / decoN >= 0.3;
    // v109: a top of two colours (sleeves another colour than the body: "blue-pink top")
    var upCol = sleeves === "short" || sleeves === "long" ? colOf("upArm", function (x) { return !armSkin(x); }) : null;
    var top2 = !bare && top && upCol && cdist(upCol, top) > 80 && cname(upCol) !== cname(top) ? upCol : null;
    // who: face net (age / gender) + body proportions + clothes
    var fa = faces.filter(Boolean), age = null, male = null, conf = 0;
    if (fa.length) { age = med(fa.map(function (f) { return f.age; })); var pm = fa.reduce(function (s, f) { return s + (f.gender === "male" ? f.genderProbability : 1 - f.genderProbability); }, 0) / fa.length; male = pm; conf = Math.abs(pm - 0.5) * 2; }
    var ageG = body.kid > 0.6 ? "kid" : body.kid > 0.35 ? "teen" : "adult";
    if (age != null) { var ag = age < 12 ? "kid" : age < 18 ? "teen" : age < 55 ? "adult" : "older"; // the face wins unless the body clearly says child
      ageG = body.kid > 0.75 && ag !== "kid" ? (ag === "teen" ? "kid" : "teen") : ag; }
    var femScore = 0; // > 0 girl / woman
    if (male != null) femScore += (0.5 - male) * 4 * Math.max(0.3, conf);
    if (topT === "dress" || topT === "saree") femScore += 1.2; else if (bottom === "skirt") femScore += 0.9;
    if (hairLong === true) femScore += 0.6; else if (hairLong === false) femScore -= 0.35;
    if (hairDeco) femScore += 0.9; // v109
    if (bald) femScore -= 0.5;
    if (body.sh != null && ageG !== "kid") femScore += clamp((1.5 - body.sh) * 2.5, -0.6, 0.6); // v108: shoulders much wider than the hips = man (weak)
    var fem = femScore > 0;
    var type = ageG === "kid" ? (fem ? "girl" : "boy") : ageG === "older" ? (fem ? "oldwoman" : "oldman") : (fem ? "woman" : "man");
    var hair = bald ? "bald" : hairDeco && !hairLong && fem ? "ponytail" : hairLong ? (ageG === "kid" && fem ? "ponytail" : "long") : fem && hairLong == null ? (ageG === "kid" ? "ponytail" : "long") : "short";
    return {
      type: type, age: ageG, fem: fem, faceAge: age != null ? Math.round(age) : null, faceMale: male != null ? +male.toFixed(2) : null, kidScore: +body.kid.toFixed(2),
      top: topT, bottom: bottom, sleeves: sleeves, bare: bare, barefoot: barefoot, topCol: top ? hex(top) : null, botCol: bot ? hex(bot) : null, shoeCol: shoe ? hex(shoe) : null, hairCol: hex(hairC), skin: hex(skinRef), hair: hair,
      names: { top: cname(top), top2: top2 ? cname(top2) : "", bot: cname(bot), shoe: cname(shoe), hair: cname(hairC) }, top2Col: top2 ? hex(top2) : null, hairDeco: hairDeco, seated: !!body.seated, seg: !!seg, faces: fa.length,
      dbg: { torsoCloth: torsoCloth, shoeSkin: shoeSkin, upSkin: upSkin, foreSkin: foreSkin, thighSkin: thighSkin, shinSkin: shinSkin, gapK: gapK, gapS: gapS, hairBelow: hb.length ? +med(hb).toFixed(3) : null }
    };
  }
  // body proportions from the 2D landmarks of a track (head height vs body height): ~0.2+ for small kids, ~0.13 for adults
  // v109: + a SEATED person or one with the legs out of the picture: the body's height can't be measured, so the head is
  // compared with the trunk (shoulders → hips) and the shoulder width instead (a small child: head ~0.7 of the trunk and the
  // shoulders < 2 heads wide; an adult: ~0.45 and ~2.5 heads)
  function bodyKid(tr) {
    if (tr.v109 && tr.v109.waistUp) return { kid: 0.15, ratio: null, legs: null, seated: false, waistUp: true }; // v110: hips / legs out of the picture: head ÷ trunk can't be trusted → adult unless the face says otherwise
    var r = [], lt = [], sr = [], ht = [], hw = [], seatN = 0, nS = 0, seatTr = tr.v109 && tr.v109.seated > 0.5;
    (tr.lookSamples || []).forEach(function (s) {
      var I = s.img, A = s.aspect || 1, sw = s.box[2] * A, sh = s.box[3]; // to square units
      var P = function (i) { return [I[i].x * sw, I[i].y * sh]; }, dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
      var vis = function (i) { return I[i].v > 0.5; }; if (!vis(0)) return;
      var sm = [(P(11)[0] + P(12)[0]) / 2, (P(11)[1] + P(12)[1]) / 2], hm = [(P(23)[0] + P(24)[0]) / 2, (P(23)[1] + P(24)[1]) / 2];
      var head = Math.max(dist(P(7), P(8)) * 1.25, dist(P(0), sm) * 1.05); // ear width or nose → shoulders
      var torso = dist(sm, hm); if (!(torso > 0)) return; nS++;
      if (vis(11) && vis(12) && vis(23) && vis(24)) { ht.push(head / torso); var ew = dist(P(7), P(8)); if (ew > 0.01 && vis(7) && vis(8)) hw.push(dist(P(11), P(12)) / (ew * 1.25)); }
      var legsIn = vis(27) || vis(28);
      var an = vis(27) && vis(28) ? [(P(27)[0] + P(28)[0]) / 2, (P(27)[1] + P(28)[1]) / 2] : vis(27) ? P(27) : P(28);
      var seated = !legsIn || an[1] - hm[1] < torso * 0.75; // feet not far below the hips (sitting) or not in the picture
      if (seated) { seatN++; return; }
      var legs = dist(hm, an); if (!(legs > 0)) return;
      r.push(head / (torso + legs)); lt.push(legs / torso);
      if (vis(11) && vis(12) && vis(23) && vis(24)) { var hw2 = dist(P(23), P(24)); if (hw2 > 0.01 && dist(P(11), P(12)) > hw2 * 0.8) sr.push(dist(P(11), P(12)) / hw2); } // frontal only
    });
    var kT = ht.length ? clamp((med(ht) - 0.36) / 0.14, 0, 1) : null, kW = hw.length ? clamp((2.25 - med(hw)) / 0.45, 0, 1) : null;
    var kHead = kT == null ? null : kW == null ? kT : 0.6 * kT + 0.4 * kW;
    var seatedMost = seatTr || (nS && seatN / nS > 0.5);
    if (!r.length || seatedMost) {
      if (kHead == null) return { kid: 0.3, ratio: null, seated: !!seatedMost };
      return { kid: +kHead.toFixed(2), ratio: ht.length ? +med(ht).toFixed(3) : null, legs: null, seated: !!seatedMost, headTorso: ht.length ? +med(ht).toFixed(2) : null, shHead: hw.length ? +med(hw).toFixed(2) : null };
    }
    // small children: big head for the body AND short legs for the trunk (adults: legs ~1.5× the shoulders → hips line)
    var m = med(r), l2 = med(lt), k1 = clamp((m - 0.2) / 0.1, 0, 1), k2 = clamp((1.45 - l2) / 0.4, 0, 1);
    return { kid: +(0.5 * k1 + 0.5 * k2).toFixed(2), ratio: +m.toFixed(3), legs: +l2.toFixed(2), sh: sr.length >= 2 ? +med(sr).toFixed(2) : null, headTorso: ht.length ? +med(ht).toFixed(2) : null };
  }
  // per track: segment the crops, read the faces, decide the look (models are optional: offline still gives colours)
  function looks(an, onp) {
    var tracks = (an && an.tracks) || []; if (!tracks.length) return Promise.resolve([]);
    var anyS = tracks.some(function (t) { return t.lookSamples && t.lookSamples.length; }), anyF = tracks.some(function (t) { return (t.lookSamples || []).some(function (s) { return s.face; }); });
    if (!anyS) return Promise.resolve(tracks.map(function () { return null; }));
    var T0 = performance.now(); if (onp) onp("👕 Looking at the clothes and faces…");
    var useM = ST.models || !!window.__v108Models;
    var sP = !useM || window.__v108NoSeg ? Promise.resolve(null) : withTimeout(segmenter(), window.__v108SegMs || 25000).catch(function (e) { window.__v108SegErr = String(e && e.message || e); return null; });
    var fP = !useM || !anyF || window.__v108NoFace ? Promise.resolve(null) : withTimeout(ageNet(), window.__v108FaceMs || 25000).catch(function (e) { window.__v108FaceErr = String(e && e.message || e); return null; });
    return Promise.all([sP, fP]).then(function (x) {
      var S = x[0], F = x[1];
      var jobs = tracks.map(function (tr) {
        var ss = (tr.lookSamples || []).slice(0, LOOK_MAX), reads = [], fq = [];
        ss.forEach(function (sm) { var mk = S ? segCrop(S, sm) : null; var rd = readCrop(sm, mk); if (rd) reads.push(rd); if (F && sm.face) fq.push(sm.face); });
        var fP2 = fq.reduce(function (pr, fc) { return pr.then(function (acc) { return F.nets.ageGenderNet.predictAgeAndGender(fc).then(function (r) { acc.push(r && { age: +r.age, gender: r.gender, genderProbability: +r.genderProbability }); return acc; }, function () { return acc; }); }); }, Promise.resolve([]));
        return fP2.then(function (faces) { var body = bodyKid(tr); var L = reads.length ? lookOf(reads, faces, body, !!S) : null; if (L) { L.ratio = body.ratio; L.legs = body.legs; } return L; });
      });
      return Promise.all(jobs).then(function (L) { window.__v108LookMs = Math.round(performance.now() - T0); return L; });
    });
  }
  // a detected look → the character's look (keeps accessories off; a character's own extras are not invented)
  var SZ = { kid: 100, teen: 92, adult: 100, older: 100 };
  function toO(L, base) {
    var o = JSON.parse(JSON.stringify(base || {}));
    o.type = L.type; o.top = L.top; o.bottom = L.bottom; o.hair = L.hair;
    if (L.topCol) o.topCol = L.topCol; if (L.botCol) o.botCol = (L.top === "dress" || L.top === "saree") ? L.topCol : L.botCol; if (L.hairCol) o.hairCol = L.hairCol; if (L.skin) o.skin = L.skin;
    if (L.shoeCol) o.shoeCol = L.shoeCol;
    o.shoes = "sneakers"; o.beard = false; o.mustache = false; o.outfit = ""; o.shapePreset = L.age === "teen" ? "slim" : "normal";
    o.sleeves = L.sleeves; o.v108 = { age: L.age, fem: L.fem };
    return o;
  }
  function describe(L, acts) {
    if (!L) return (acts || []).join(" → ");
    var who = { boy: "Boy", girl: "Girl", man: "Man", woman: "Woman", oldman: "Man", oldwoman: "Woman" }[L.type] || "Person", age = { kid: "Kid", teen: "Teen", adult: "Adult", older: "Older" }[L.age];
    var cloth = L.top === "dress" ? (L.age === "kid" ? "frock" : "dress") : L.top === "saree" ? "long dress" : L.top === "shirt" ? "full-sleeve top" : L.sleeves === "none" ? "sleeveless top" : "T-shirt";
    var two = L.names.top2 && L.names.top2 !== L.names.top && L.top !== "dress" && L.top !== "saree";
    var tn = L.names.top ? L.names.top + (two ? "-" + L.names.top2 : "") + " " : ""; if (two && cloth === "T-shirt") cloth = "top";
    var parts = [L.bare ? "no shirt" : tn + cloth];
    if (L.top !== "dress" && L.top !== "saree") parts.push((L.names.bot ? L.names.bot + " " : "") + L.bottom);
    if (L.barefoot) parts.push("barefoot"); else if (L.names.shoe) parts.push(L.names.shoe + " shoes");
    var s = who + " · " + age + (acts && acts.length ? " · " + acts.join(" → ") : "") + " · " + parts.join(", ");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /* ================= wiring: vid2anim calls these ================= */
  // the analysis of every person got its look samples + moves; this adds actions, foot lock, Strong smoothing
  function onTrack(tr) {
    var m = tr.mocap; if (!m || !m.n) return tr;
    tr.v108 = tr.v108 || {};
    tr.acts2 = (tr.acts2 || []).filter(function (a) { if (a.kind !== "punch") return true; var f = clamp(Math.round(a.t * m.fps), 0, m.n - 1), s = a.bone === "hand_l" ? 0 : 1, w = mc(m, f, 7 + s), sh = mc(m, f, 3 + s); return w[1] - sh[1] < 0.22; }); // a punch reaches out near shoulder height
    tr.v108.slideRaw = +slide(m, tr.root).toFixed(4);
    var fl = footLock(m, tr.root); if (fl) tr.v108.foot = fl;
    var A = actions(tr); tr.v108.segs = A.segs.map(function (s) { var o = { k: s.k, t0: s.t0, t1: s.t1 }; if (s.steps) { o.steps = s.steps; o.cad = s.cad; } if (s.k === "jump") { o.tk = s.tk; o.ld = s.ld; } return o; });
    tr.v108.acts = summaryActs(A.segs);
    m.lw = legW(A.segs);
    return tr;
  }
  // characters made: c.acts = library steps per part, parts on the bar = these actions (+ hits), Strong smoothing
  function onMade(made, an, looksArr) {
    (made || []).forEach(function (c, i) {
      var tr = an && an.tracks && an.tracks[i]; if (!tr || !tr.v108) return;
      var segs = tr.v108.segs || [];
      c.acts = steps(segs); c.v2acts = tr.v108.acts; c.mocap.lw = legW(segs);
      if (looksArr && looksArr[i]) { c.v2look = looksArr[i]; }
    });
    return made;
  }
  function partsOf(c) { // v107 parts = the action parts (stand / turn parts are not parts: nothing to edit there)
    var segs = (c.acts || []).filter(function (s) { return s.v2a && s.v2a !== "stand" && s.v2a !== "turn"; }), out = [];
    segs.forEach(function (s) { out.push({ id: "s" + Math.random().toString(36).slice(2, 8), k: s.v2a, o0: r3(s.from), o1: r3(s.to), s0: r3(s.from), s1: r3(s.to), at: r3(s.from) }); });
    return out;
  }

  /* ================= C. the Detected card ================= */
  var TYPES = [["boy", "Boy"], ["girl", "Girl"], ["man", "Man"], ["woman", "Woman"]], AGES = [["kid", "Kid"], ["teen", "Teen"], ["adult", "Adult"], ["older", "Older"]];
  var TOPS = [["tshirt", "T-shirt"], ["shirt", "Full sleeves"], ["dress", "Frock / dress"], ["saree", "Long dress / saree"], ["kurta", "Kurta"]], BOTS = [["pants", "Pants"], ["shorts", "Shorts"], ["skirt", "Skirt"], ["dhoti", "Dhoti"]];
  function genderOf(o) { return o.type === "girl" || o.type === "woman" || o.type === "oldwoman" ? "f" : "m"; }
  function typeFrom(fem, age) { return age === "kid" ? (fem ? "girl" : "boy") : age === "older" ? (fem ? "oldwoman" : "oldman") : (fem ? "woman" : "man"); }
  function ageOf(c) { var o = c.o || {}; if (o.v108 && o.v108.age) return o.v108.age; return o.type === "boy" || o.type === "girl" ? "kid" : o.type === "oldman" || o.type === "oldwoman" ? "older" : "adult"; }
  function setO(c, fn) {
    try { H().editStart(); } catch (e) {}
    var o = JSON.parse(JSON.stringify(c.o || {})); fn(o); c.o = o;
    var ag = o.v108 && o.v108.age; c.sz = ag === "teen" ? SZ.teen : 100;
    try { var m = window.HS3D && window.HS3D.mod && window.HS3D.mod(); if (m && m.invalidate) m.invalidate(); } catch (e) {}
    try { window.HS3D && window.HS3D.sync(); } catch (e) {}
    if (window.MMFACE) try { window.MMFACE.refresh(); } catch (e) {}
    try { H().drawNow(); } catch (e) {}
    try { document.dispatchEvent(new Event("change")); } catch (e) {} try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {}
  }
  function opts(list, v) { return list.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? " selected" : "") + ">" + x[1] + "</option>"; }).join(""); }
  function lineOf(c) {
    var o = c.o || {}, L = c.v2look ? JSON.parse(JSON.stringify(c.v2look)) : null;
    if (L) { L.type = o.type; L.age = ageOf(c); L.top = o.top; L.bottom = o.bottom; L.names = { top2: L.names && L.names.top2 && (o.topCol || "").toLowerCase() === (c.v2look.topCol || "").toLowerCase() ? L.names.top2 : "", top: cname(rgb(o.topCol)), bot: cname(rgb(o.botCol)), shoe: o.shoeCol ? cname(rgb(o.shoeCol)) : L.names.shoe, hair: L.names.hair }; }
    return describe(L, c.v2acts || []);
  }
  function rgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; var v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function card(made) {
    var list = (made || []).filter(function (c) { return c.v2look || c.v2acts; }); if (!list.length) return "";
    return '<div class="mm8card" id="mm8card">' + list.map(function (c) {
      var i = made.indexOf(c), o = c.o || {};
      return '<div class="mm8p" data-m8="' + i + '"><p class="mm8l"><b>Detected:</b> <span data-m8line>' + esc(lineOf(c)) + '</span></p>' +
        '<div class="mm8row"><button class="x-btn x-btn--small" type="button" data-m8chg>Change</button>' + (made.length > 1 ? '<span class="mm8n">' + esc(c.name) + "</span>" : "") + "</div>" +
        '<div class="mm8ed" hidden>' +
        '<label>Who<select data-m8k="who">' + opts(TYPES, typeFrom(genderOf(o) === "f", ageOf(c) === "older" ? "adult" : ageOf(c)).replace("old", "")) + "</select></label>" +
        '<label>Age<select data-m8k="age">' + opts(AGES, ageOf(c)) + "</select></label>" +
        '<label>Top<select data-m8k="top">' + opts(TOPS, o.top) + "</select></label>" +
        '<label>Bottom<select data-m8k="bottom">' + opts(BOTS, o.bottom) + "</select></label>" +
        '<label>Top colour<input type="color" data-m8k="topCol" value="' + esc(o.topCol || "#1e88e5") + '"></label>' +
        '<label>Bottom colour<input type="color" data-m8k="botCol" value="' + esc(o.botCol || "#263238") + '"></label>' +
        '<label>Shoes<input type="color" data-m8k="shoeCol" value="' + esc(o.shoeCol || "#eeeeee") + '"></label>' +
        '<label>Hair<input type="color" data-m8k="hairCol" value="' + esc(o.hairCol || "#1b1b1b") + '"></label>' +
        "</div></div>";
    }).join("") + "</div>";
  }
  function wireCard(made, root) {
    root = root || document; if (!root.querySelectorAll) return;
    Array.prototype.forEach.call(root.querySelectorAll(".mm8p"), function (box) {
      var c = made[+box.dataset.m8]; if (!c) return;
      box.querySelector("[data-m8chg]").addEventListener("click", function () { var ed = box.querySelector(".mm8ed"); ed.hidden = !ed.hidden; this.textContent = ed.hidden ? "Change" : "Done"; });
      Array.prototype.forEach.call(box.querySelectorAll("[data-m8k]"), function (el) {
        el.addEventListener(el.type === "color" ? "input" : "change", function () { change(c, el.dataset.m8k, el.value); var ln = box.querySelector("[data-m8line]"); if (ln) ln.textContent = lineOf(c); });
      });
    });
  }
  function change(c, k, v) {
    setO(c, function (o) {
      var age = (o.v108 && o.v108.age) || ageOf(c), fem = genderOf(o) === "f";
      if (k === "who") { fem = v === "girl" || v === "woman"; var kidT = v === "boy" || v === "girl"; if (kidT && age !== "kid" && age !== "teen") age = "kid"; if (!kidT && age === "kid") age = "adult"; }
      if (k === "age") age = v;
      if (k === "who" || k === "age") { o.type = typeFrom(fem, age); o.v108 = Object.assign({}, o.v108 || {}, { age: age, fem: fem }); if (k === "who" && fem && o.hair === "short") o.hair = age === "kid" ? "ponytail" : "long"; if (k === "who" && !fem && (o.hair === "long" || o.hair === "ponytail")) o.hair = "short"; o.shapePreset = age === "teen" ? "slim" : "normal"; }
      if (k === "top") { o.top = v; if (v === "dress" || v === "saree") { o.bottom = "skirt"; o.botCol = o.topCol; } else if (o.bottom === "skirt" && c.o.top !== v && (c.o.top === "dress" || c.o.top === "saree")) o.bottom = "pants"; }
      if (k === "bottom") o.bottom = v;
      if (k === "topCol") { o.topCol = v; if (o.top === "dress" || o.top === "saree") o.botCol = v; }
      if (k === "botCol" || k === "shoeCol" || k === "hairCol") o[k] = v;
    });
  }
  function css() {
    if ($("mm-v108s")) return; var s = document.createElement("style"); s.id = "mm-v108s";
    s.textContent = ".mm8card{display:flex;flex-direction:column;gap:6px;background:#26283a;border-radius:12px;padding:8px 10px}.mm8l{margin:0;line-height:1.35}.mm8row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.mm8n{opacity:.7;font-size:12px}" +
      ".mm8ed{display:grid;grid-template-columns:1fr 1fr;gap:6px 8px;margin-top:4px}.mm8ed[hidden]{display:none}.mm8ed label{display:flex;flex-direction:column;gap:2px;font-size:12px}.mm8ed select{min-height:30px}.mm8ed input[type=color]{width:100%;height:30px;padding:0;border:0;background:none}";
    document.head.appendChild(s);
  }

  window.MM108 = { KEYS: KEYS, clean: clean, euro2: euro2, oneEuro: oneEuro, footLock: footLock, slide: slide, actions: actions, steps: steps, legW: legW, legsAt: legsAt, summaryActs: summaryActs,
    grab: grab, looks: looks, lookOf: lookOf, readCrop: readCrop, regions: regions, bodyKid: bodyKid, toO: toO, describe: describe, cname: cname, segmenter: segmenter, ageNet: ageNet,
    pops: pops, onTrack: onTrack, onMade: onMade, partsOf: partsOf, card: card, wireCard: wireCard, change: change, lineOf: lineOf, css: css, ST: ST, LABEL: LABEL, ACTN: ACTN };
})();
