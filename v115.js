/* Mini Maker v115 (window.MM115) · owner 2026-12-16 on v114 (his phone, his dance clip):
   1 smooth + stylish moves (no jitter, no steps, no mushy over-smoothing, real dance timing, spins, weight shift)
   2 nothing cut (hands / fingers) in 2D + 3D, 16:9 + 9:16 + the side-by-side view (2D auto framing here, 3D in mm3d)
   3 the real colour-block hoodie (pink band / hood, dark grey cargo pants, dark hair) from the clip
   4 long hair with secondary motion (spring chains driven by the head, flies out on spins) in 2D + 3D, preview = export
   5 she leaves the ground on hops (real airborne height from the video), feet planted only when they touch
   6 "Side by side" view: original video in one half (9:16 top / bottom, 16:9 left / right), synced, with its sound
   7 export choice: Animation only / Original + Animation / Both (two files), HQ + old recorder, 9:16 + 16:9, paywall kept
   Everything here is a pure function of the timeline time (the hair track, the framing, the video frame), so the preview and
   the exported file show the same picture. */
(function () {
  "use strict";
  var ST = { hairFps: 30, sub: 4, splitKey: "mm-v115-exmode" };
  function H() { return window.HS; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }
  function pct(a, q) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function say(t) { try { if (window.HS && HS.toast) HS.toast(t); } catch (e) {} }

  /* ================= 1. smooth moves: zero-phase low-pass per joint (no lag, peaks kept) ================= */
  // 2nd-order Butterworth run forward + backward (zero phase) after a spike filter (Hampel). The cut-off is per joint: the body
  // core slower (4.5-5 Hz), hands / feet faster (6.5-7 Hz), so arm swings and steps keep their snap while the 15-20 fps
  // reading's steps (each read frame held / joined by straight lines) and the jitter are gone. Dance moves live below 4 Hz.
  var CUT = [5, 5, 5, 5, 5, 6, 6, 7, 7, 4.5, 4.5, 6, 6, 6.5, 6.5, 6.5, 6.5];
  function bw(x, fc, fs) {
    var n = x.length; if (n < 8 || !(fc > 0) || fc >= fs / 2) return x.slice();
    var wc = Math.tan(Math.PI * fc / fs), k1 = Math.SQRT2 * wc, k2 = wc * wc, a0 = k2 / (1 + k1 + k2), a1 = 2 * a0, a2 = a0, b1 = 2 * a0 * (1 / k2 - 1), b2 = 1 - (a0 + a1 + a2 + b1);
    var pad = Math.min(n - 1, Math.round(fs)), e = [], i;
    for (i = pad; i >= 1; i--) e.push(2 * x[0] - x[i]); for (i = 0; i < n; i++) e.push(x[i]); for (i = n - 2; i >= n - 1 - pad; i--) e.push(2 * x[n - 1] - x[i]);
    var run = function (s) { var y = new Array(s.length); y[0] = s[0]; y[1] = s[1]; for (var j = 2; j < s.length; j++) y[j] = a0 * s[j] + a1 * s[j - 1] + a2 * s[j - 2] + b1 * y[j - 1] + b2 * y[j - 2]; return y; };
    var y = run(e); y.reverse(); y = run(y); y.reverse();
    return y.slice(pad, pad + n);
  }
  function hampel(x, k, th) {
    var n = x.length, y = x.slice(), i, j;
    for (i = 0; i < n; i++) { var w = []; for (j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) w.push(x[j]); var m = med(w), mad = med(w.map(function (v) { return Math.abs(v - m); })) * 1.4826; if (mad > 1e-6 && Math.abs(x[i] - m) > th * mad && Math.abs(x[i] - m) > 0.03) y[i] = m; }
    return y;
  }
  // jitter: mean |2nd difference| over the 17 joints (m / frame²)
  function jitter(d, n) { var s = 0, c = 0; for (var i = 2; i < n; i++) for (var k = 0; k < 51; k++) { s += Math.abs(d[i * 51 + k] - 2 * d[(i - 1) * 51 + k] + d[(i - 2) * 51 + k]); c++; } return c ? s / c : 0; }
  function smoothMocap(m) {
    if (!m || !m.d || !(m.n > 8)) return null;
    var n = m.n, fs = m.fps || 30, d = m.d, out = d.slice(), j0 = jitter(d, n);
    for (var k = 0; k < 17; k++) for (var q = 0; q < 3; q++) {
      var a = new Array(n); for (var i = 0; i < n; i++) a[i] = +d[i * 51 + k * 3 + q] || 0;
      a = bw(hampel(a, 3, 3.5), CUT[k], fs);
      for (i = 0; i < n; i++) out[i * 51 + k * 3 + q] = r3(a[i]);
    }
    m.d = out; m.v115 = 1;
    return { before: +j0.toFixed(5), after: +jitter(out, n).toFixed(5) };
  }

  /* ================= 5. airborne: both feet AND the hips up from where they stand (from the video's own picture) ================= */
  function airFrom(raw, fpsOut, nOut, t0Out) {
    if (!raw || !raw.f) return null;
    var F = raw.fps, f0 = raw.first, f1 = raw.last, n = f1 - f0 + 1; if (n < F) return null;
    var yl = [], yr = [], hy = [], tor = [], ok = [];
    for (var i = 0; i < n; i++) {
      var p = raw.f[f0 + i], I = p && p.img; if (!I || I.length < 33) { yl.push(NaN); yr.push(NaN); hy.push(NaN); tor.push(NaN); ok.push(0); continue; }
      yl.push(Math.max(I[29].y, I[31].y)); yr.push(Math.max(I[30].y, I[32].y)); var h = (I[23].y + I[24].y) / 2; hy.push(h); tor.push(Math.abs(h - (I[11].y + I[12].y) / 2)); ok.push(1);
    }
    var fill = function (a) { var last = NaN; for (var i = 0; i < a.length; i++) { if (isFinite(a[i])) last = a[i]; else a[i] = last; } last = NaN; for (i = a.length - 1; i >= 0; i--) { if (isFinite(a[i])) last = a[i]; else a[i] = last; } };
    [yl, yr, hy, tor].forEach(fill); if (!isFinite(tor[0])) return null;
    var w = Math.max(2, Math.round(0.6 * F)), up = [], hu = [];
    for (i = 0; i < n; i++) {
      var a = Math.max(0, i - w), b = Math.min(n, i + w + 1), m = 0.52 / Math.max(0.02, med(tor.slice(a, b)));
      var el = pct(yl.slice(a, b), 0.8), er = pct(yr.slice(a, b), 0.8), eh = med(hy.slice(a, b));
      up.push(Math.min(el - yl[i], er - yr[i]) * m); hu.push((eh - hy[i]) * m);
    }
    var base = med(up), thr = base + 0.035, seg = [], cur = null;
    for (i = 0; i < n; i++) {
      var on = ok[i] && up[i] > thr && hu[i] > 0.02 && hu[i] > (up[i] - base) * 0.45;
      if (on) { if (!cur) { cur = { a: i, b: i }; seg.push(cur); } else cur.b = i; } else cur = null;
    }
    var minF = Math.max(2, Math.round(0.09 * F));
    seg = seg.filter(function (s) { var d = (s.b - s.a + 1) / F; return s.b - s.a + 1 >= minF && d <= 0.8; });
    var lift = new Array(n).fill(0);
    seg.forEach(function (s) {
      var A = Math.max(0, s.a - 1), B = Math.min(n - 1, s.b + 1);
      for (var j = A; j <= B; j++) { var v = j < s.a || j > s.b ? 0 : Math.max(0, up[j] - base); lift[j] = Math.max(lift[j], Math.min(0.6, v)); }
    });
    // to the output grid (timeline-local, fpsOut), linear, then a tiny smoothing (take-off / landing curves, no corners)
    var out = new Array(nOut).fill(0);
    for (i = 0; i < nOut; i++) { var tt = (i / fpsOut + (t0Out || 0)) * F, k0 = Math.floor(tt), u = tt - k0; if (k0 < 0 || k0 >= n) continue; var v0 = lift[k0], v1 = lift[Math.min(n - 1, k0 + 1)]; out[i] = v0 + (v1 - v0) * u; }
    var sm = out.slice(); for (i = 1; i < nOut - 1; i++) sm[i] = out[i] * 0.5 + (out[i - 1] + out[i + 1]) * 0.25; out = sm.map(r3);
    return { y: out, segs: seg.map(function (s) { var pk = 0; for (var j = s.a; j <= s.b; j++) pk = Math.max(pk, up[j] - base); return [r3(s.a / F), r3((s.b + 1) / F), r3(pk)]; }), base: r3(base) };
  }

  function wrapAnalysis() {
    var M7 = window.MM107; if (!M7 || !M7.__v113) return false; if (M7.__v115) return true;
    var oa = M7.onAnalysis;
    M7.onAnalysis = function (an, opt) {
      var r = oa.apply(this, arguments); if (window.__v115Off || !r || !r.tracks || (opt && (opt.v107 || opt.v108))) return r;
      r.tracks.forEach(function (tr) {
        try {
          var info = tr.v115 = {};
          if (tr.mocap && tr.mocap.d) info.jit = smoothMocap(tr.mocap);
          var R = tr.root, raw = tr._raw;
          // where she stands: zero-phase 6 Hz (only the foot-pivot path's frame-to-frame shake goes; 3 Hz made the planted foot slide)
          if (R && R.x && R.n > 8) { var ax = R.x.map(Number), az = R.z.map(Number), j0 = 0, j1 = 0; for (var q2 = 2; q2 < R.n; q2++) j0 += Math.abs(ax[q2] - 2 * ax[q2 - 1] + ax[q2 - 2]) + Math.abs(az[q2] - 2 * az[q2 - 1] + az[q2 - 2]);
            ax = bw(ax, 6, R.fps || 30); az = bw(az, 6, R.fps || 30); for (q2 = 0; q2 < R.n; q2++) { R.x[q2] = r3(ax[q2]); R.z[q2] = r3(az[q2]); } for (q2 = 2; q2 < R.n; q2++) j1 += Math.abs(R.x[q2] - 2 * R.x[q2 - 1] + R.x[q2 - 2]) + Math.abs(R.z[q2] - 2 * R.z[q2 - 1] + R.z[q2 - 2]); info.rootJit = [r3(j0 / R.n * 1000), r3(j1 / R.n * 1000)]; }
          if (R && R.y && raw && an.q113) {
            var A = airFrom(raw, R.fps || 30, R.n, 0);
            if (A) { info.air = A.segs; info.airBase = A.base; var top = 0; for (var i = 0; i < R.n; i++) { R.y[i] = r3(Math.max(+R.y[i] || 0, A.y[i] || 0)); top = Math.max(top, R.y[i]); } info.airTop = r3(top);
              if (A.segs.length && tr.v108 && tr.v108.acts && tr.v113 && tr.v113.dance) { /* hops inside a dance stay one Dancing part (the lift plays on the captured legs) */ } }
          }
        } catch (e) { tr.v115err = String(e && e.message || e); }
      });
      return r;
    };
    var om = M7.onMade;
    M7.onMade = function (made, an) {
      var r = om.apply(this, arguments);
      try { (made || []).forEach(function (c, i) { var tr = an && an.tracks && an.tracks[i]; if (tr && tr.v115) c.v115 = { jit: tr.v115.jit, air: tr.v115.air, airTop: tr.v115.airTop }; fixLook(c); }); } catch (e) {}
      return r;
    };
    M7.__v115 = 1; return true;
  }

  /* ================= 3. the look: pastel colour blocks + dark cloth read true ================= */
  function parseC(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; var v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function hex(c) { return "#" + c.map(function (v) { return ("0" + clamp(Math.round(v), 0, 255).toString(16)).slice(-2); }).join(""); }
  function hsl(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, s, l]; }
  function fromHsl(h, s, l) { var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0; if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; } return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
  function lum(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
  // a pale warm (red / orange hue) cloth block on a colour-block hoodie = the pastel pink the phone washed out (white balance
  // + sun push pink toward peach); a cool pastel stays its own colour with its colour back
  function pastel(h) {
    var c = parseC(h); if (!c) return h; var q = hsl(c);
    if (q[2] > 0.62 && q[1] > 0.12 && (q[0] >= 330 || q[0] <= 32)) return hex(fromHsl(348, Math.max(0.62, q[1]), clamp(q[2] - 0.04, 0.74, 0.82)));
    if (q[2] > 0.6 && q[1] > 0.12 && q[1] < 0.55) return hex(fromHsl(q[0], Math.min(0.75, q[1] * 1.4 + 0.08), q[2]));
    return h;
  }
  function fixLook(c) {
    var o = c && c.o; if (!o || o.v115look || window.__v115NoLook) return;
    var blocks = !!(o.bandCol || (o.sleeveL && o.sleeveR) || o.hood), changed = {};
    if (blocks && o.bandCol) { var b2 = pastel(o.bandCol); if (b2 !== o.bandCol) { changed.band = [o.bandCol, b2]; o.bandCol = b2; } }
    // the hood rim in the sample sits on skin / hair / sleeve: a neutral hood on a hoodie with a coloured band = the band colour
    var hN = c.v2look && c.v2look.v113 ? +c.v2look.v113.hoodN || 0 : 0;
    if (o.hood && o.bandCol) { var hc = parseC(o.hoodCol), bc = parseC(o.bandCol); if (!hc || (bc && hsl(bc)[1] > 0.25 && (hsl(hc)[1] < 0.18 || hN >= 0.025))) { changed.hood = [o.hoodCol, o.bandCol]; o.hoodCol = o.bandCol; o.hoodStrCol = o.hoodStrCol || o.bandCol; } }
    if (blocks && o.topCol) { var t2 = pastel(o.topCol); if (t2 !== o.topCol) { changed.top = [o.topCol, t2]; o.topCol = t2; } }
    // a white sleeve / white sneakers against the sky pick up its blue (then the vivid step made it teal): near-white = white
    ["sleeveL", "sleeveR", "shoeCol"].forEach(function (k) { var w = parseC(o[k]); if (!w) return; var mx = Math.max(w[0], w[1], w[2]), mn = Math.min(w[0], w[1], w[2]); if (lum(w) > 195 && (mx - mn) / mx < 0.26) { changed[k] = [o[k], "#f3f3f1"]; o[k] = "#f3f3f1"; } });
    // dark cargo / jeans in the sun: the lit side reads light; a grey (low colour) bottom is darker and neutral in the shade
    if (o.botCol && (o.cargo || o.pantsFit === "loose")) { var p = parseC(o.botCol); if (p) { var q = hsl(p); if (q[1] < 0.25 && q[2] > 0.3) { var L = clamp(q[2] * 0.68, 0.24, 0.38); var g = fromHsl(q[0], q[1] * 0.35, L); changed.bot = [o.botCol, hex(g)]; o.botCol = hex(g); } } }
    // long hair on a phone video: the sky behind lights its edge; the hair itself is darker
    if (o.hair === "long" && o.hairCol) { var hh = parseC(o.hairCol); if (hh && lum(hh) > 62 && lum(hh) < 150) { var k = 52 / lum(hh); changed.hair = [o.hairCol, hex(hh.map(function (v) { return v * k; }))]; o.hairCol = changed.hair[1]; } }
    o.v115look = 1; c.v115look = changed;
  }

  /* ================= 4. hair with secondary motion (spring chains on the head, deterministic per character) ================= */
  // strand anchors round the back / sides of the head (head-local metres: x = her left, y = up, z = forward)
  // v118: 24 strands (was 16) in two rings, the back ones longer (her hair reaches below the shoulder blades): with the wider
  // ribbons in hair3d they overlap into one full, wavy mass instead of separate thin cords
  var STR = []; [88, -88, 102, -102, 116, -116, 130, -130, 144, -144, 158, -158, 172, -172, 180, 96, -96, 123, -123, 151, -151, 166, -166, 180].forEach(function (a, i) {
    var r = a * Math.PI / 180, lo = i >= 15; STR.push({ ax: Math.sin(r) * 0.093, ay: lo ? -0.035 : 0.03, az: Math.cos(r) * 0.09 - 0.01, ox: Math.sin(r), oz: Math.cos(r), L: Math.abs(a) < 100 ? 0.38 : Math.abs(a) < 140 ? 0.43 : 0.47, ph: i * 1.7 });
  });
  var NK = 4, CACHE = new Map();
  function v3(a, b, c) { return [a, b, c]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function nrm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mj(m, i, k) { var b = (i * 17 + k) * 3; return [+m.d[b] || 0, -(+m.d[b + 1] || 0), -(+m.d[b + 2] || 0)]; } // y up, z toward the camera (like mm3d)
  function hairKey(c) { var m = c.mocap; return m ? [c.uid, m.n, m.fps, m.a, m.d.length, m.d[51 * Math.floor(m.n / 2)], m.d[m.d.length - 1], c.root ? c.root.n : 0, ST.hairHeadHz || 3.5, ST.hairDamp || 6].join("|") : ""; }
  // the head frame + the torso at mocap frame i, world metres (feet on the floor: the lowest foot at y = lift)
  // the hair is driven by the body's real motion, not by the reading's left-over shake: the joints it reads (head, shoulders,
  // hips, feet) and where she stands are low-passed first (3.5 Hz / 2.5 Hz, zero phase)
  function driver(c) {
    var m = c.mocap, R = c.root, n = m.n, fs = m.fps, d = new Float32Array(m.d.length), k, q, i, a;
    for (k = 0; k < 17; k++) for (q = 0; q < 3; q++) { a = new Array(n); for (i = 0; i < n; i++) a[i] = +m.d[i * 51 + k * 3 + q] || 0; a = bw(a, k < 3 && ST.hairHeadHz ? ST.hairHeadHz : 3.5, fs); /* v117: head (nose / eyes) at ST.hairHeadHz = 6 Hz: quick head flicks reach the hair */ for (i = 0; i < n; i++) d[i * 51 + k * 3 + q] = a[i]; }
    var Rs = null; if (R && R.n) { Rs = { n: R.n, x: bw(R.x.map(Number), 2.5, R.fps || 30), z: bw(R.z.map(Number), 2.5, R.fps || 30), y: R.y.map(Number) }; }
    return { mocap: { d: d, n: n, fps: fs }, root: Rs };
  }
  function bodyAt(c, i) {
    var m = c.mocap, R = c.root, lift = 0, rx = 0, rz = 0;
    if (R && R.n) { var j = Math.min(R.n - 1, i); lift = +R.y[j] || 0; rx = +R.x[j] || 0; rz = +R.z[j] || 0; }
    var lowY = Math.min(mj(m, i, 13)[1], mj(m, i, 14)[1], mj(m, i, 15)[1], mj(m, i, 16)[1]), off = [rx, lift - lowY + 0.06, rz];
    var P = function (k) { return add(mj(m, i, k), off); };
    var eL = P(1), eR = P(2), nose = P(0), sL = P(3), sR = P(4), hL = P(9), hR = P(10);
    var hc = mul(add(eL, eR), 0.5), sm = mul(add(sL, sR), 0.5), hm = mul(add(hL, hR), 0.5);
    var e = nrm(sub(eL, eR)), u0 = nrm(sub(hc, sm)), f = nrm(crs(e, u0)); if (dot(f, sub(nose, hc)) < 0) f = mul(f, -1);
    var u = nrm(crs(f, e)); e = nrm(crs(u, f));
    var te = nrm(sub(sL, sR)), tu = nrm(sub(sm, hm)), tf = nrm(crs(te, tu)); tu = nrm(crs(tf, te));
    return { c: hc, e: e, u: u, f: f, hm: hm, te: te, tu: tu, tf: tf, tl: Math.hypot(sm[0] - hm[0], sm[1] - hm[1], sm[2] - hm[2]), sL: sL, sR: sR };
  }
  function lerpB(A, B, a) {
    var L = function (x, y) { return [x[0] + (y[0] - x[0]) * a, x[1] + (y[1] - x[1]) * a, x[2] + (y[2] - x[2]) * a]; };
    var e = nrm(L(A.e, B.e)), u = nrm(L(A.u, B.u)), f = nrm(crs(e, u)); u = nrm(crs(f, e));
    return { c: L(A.c, B.c), e: e, u: u, f: f, hm: L(A.hm, B.hm), te: nrm(L(A.te, B.te)), tu: nrm(L(A.tu, B.tu)), tf: nrm(L(A.tf, B.tf)), tl: A.tl + (B.tl - A.tl) * a, sL: L(A.sL, B.sL), sR: L(A.sR, B.sR) };
  }
  function toW(B, l) { return [B.c[0] + B.e[0] * l[0] + B.u[0] * l[1] + B.f[0] * l[2], B.c[1] + B.e[1] * l[0] + B.u[1] * l[1] + B.f[1] * l[2], B.c[2] + B.e[2] * l[0] + B.u[2] * l[1] + B.f[2] * l[2]]; }
  function toL(B, w) { var d = sub(w, B.c); return [dot(d, B.e), dot(d, B.u), dot(d, B.f)]; }
  function restL(s, k) { var t = k / NK, dir = nrm([s.ox * 0.28, -1, s.oz * 0.28 - 0.12]), seg = s.L / NK; return [s.ax + dir[0] * seg * k, s.ay + dir[1] * seg * k - 0.02 * t * t, s.az + dir[2] * seg * k]; }
  // the rest shape in the world: the first segment leaves the head the way it grows (turns with the head), the rest hangs by
  // gravity a little outward (a head tilt / nod does not swing the whole hair like a stick)
  function restW(B, st, k, ps) {
    if (k === 1) return toW(B, restL(st, 1));
    var o = [B.e[0] * st.ox + B.f[0] * st.oz, 0, B.e[2] * st.ox + B.f[2] * st.oz], ol = Math.hypot(o[0], o[2]) || 1, dir = nrm([o[0] / ol * 0.3, -1, o[2] / ol * 0.3]);
    return add(ps[k - 1], mul(dir, st.L / NK));
  }
  function collide(B, p) {
    // head ball
    var hc = add(B.c, mul(B.u, 0.012)), d = sub(p, hc), l = Math.hypot(d[0], d[1], d[2]), R0 = 0.084; if (l < R0) p = add(hc, mul(d, R0 / Math.max(1e-6, l))); // inside the hair roots (the anchors sit outside it)
    // torso: an elliptic cylinder from the hips to the shoulders (half width 0.19, half depth 0.125)
    // shoulders: a ball on each (the hair at the side of the neck slides over them)
    if (B.sL) [B.sL, B.sR].forEach(function (S0) { var d2 = sub(p, S0), l3 = Math.hypot(d2[0], d2[1], d2[2]); if (l3 < 0.075) p = add(S0, mul(d2, 0.075 / Math.max(1e-6, l3))); });
    var q = sub(p, B.hm), y = dot(q, B.tu); if (y > -0.05 && y < B.tl - 0.1) { var x = dot(q, B.te), z = dot(q, B.tf), e = (x / 0.19) * (x / 0.19) + (z / 0.13) * (z / 0.13); if (e < 1) { var zb = 0.13 * Math.sqrt(Math.max(0, 1 - (x / 0.19) * (x / 0.19))), z2 = z > zb * 0.5 ? zb : -zb; p = add(p, mul(B.tf, (z2 - z) * 0.6)); } } // onto the back (or the chest): never flung sideways
    // hair flies out and swings, it does not stand up over the head: no point above the top of the head
    var top = B.c[1] + 0.09; if (p[1] > top) p = [p[0], top, p[2]];
    return p;
  }
  function hairTrack(c) {
    var m = c && c.mocap; if (!m || !m.d || !(m.n > 2) || !(m.fps > 0)) return null;
    var key = hairKey(c), hit = CACHE.get(c.uid); if (hit && hit.key === key) return hit;
    var c0 = c; c = driver(c0);
    var n = m.n, fps = m.fps, S = STR.length, dt = 1 / (fps * ST.sub), g = [0, -9.81, 0], damp = ST.hairDamp > 0 ? ST.hairDamp : 6.0, KS = [0, 190, 85, 36, 14]; // v118: more damping (no stiff spikes standing out sideways), the spin still throws it out
    var loc = new Float32Array(n * S * (NK + 1) * 3), wld = new Float32Array(n * S * (NK + 1) * 3);
    var B0 = bodyAt(c, 0), P = [], Q = [], s, k, it, i;
    for (s = 0; s < S; s++) { P.push([]); Q.push([]); for (k = 0; k <= NK; k++) { var w = toW(B0, restL(STR[s], k)); P[s].push(w); Q[s].push(w.slice()); } }
    var step = function (B) {
      for (var s2 = 0; s2 < S; s2++) {
        var st = STR[s2], ps = P[s2], qs = Q[s2]; ps[0] = toW(B, [st.ax, st.ay, st.az]); qs[0] = ps[0];
        for (var k2 = 1; k2 <= NK; k2++) {
          var p = ps[k2], q = qs[k2], rw = restW(B, st, k2, ps), v = mul(sub(p, q), 1 - damp * dt), a = add(g, mul(sub(rw, p), KS[k2]));
          qs[k2] = p; ps[k2] = add(add(p, v), mul(a, dt * dt));
        }
        for (var itn = 0; itn < 3; itn++) for (k2 = 1; k2 <= NK; k2++) { var d = sub(ps[k2], ps[k2 - 1]), l = Math.hypot(d[0], d[1], d[2]) || 1e-6, L = st.L / NK; ps[k2] = add(ps[k2 - 1], mul(d, L / l)); ps[k2] = collide(B, ps[k2]); }
      }
    };
    for (it = 0; it < fps * ST.sub; it++) step(B0); // 1 s to settle at the first pose
    var Bp = B0;
    for (i = 0; i < n; i++) {
      var Bn = i ? bodyAt(c, i) : B0;
      if (i) for (it = 1; it <= ST.sub; it++) step(lerpB(Bp, Bn, it / ST.sub));
      for (s = 0; s < S; s++) for (k = 0; k <= NK; k++) { var o = ((i * S + s) * (NK + 1) + k) * 3, p2 = P[s][k], l2 = toL(Bn, p2); loc[o] = l2[0]; loc[o + 1] = l2[1]; loc[o + 2] = l2[2]; wld[o] = p2[0] - Bn.c[0]; wld[o + 1] = p2[1] - Bn.c[1]; wld[o + 2] = p2[2] - Bn.c[2]; }
      Bp = Bn;
    }
    var T = { key: key, n: n, fps: fps, S: S, K: NK + 1, loc: loc, wld: wld, a: +m.a || 0 };
    CACHE.set(c0.uid, T); if (CACHE.size > 12) CACHE.delete(CACHE.keys().next().value);
    return T;
  }
  // the chain points of strand s at timeline-local time lt (interpolated between track frames): [[x,y,z] × K]
  function hairAt(T, lt, s, world) {
    var f = clamp((lt - T.a) * T.fps, 0, T.n - 1), i = Math.floor(f), j = Math.min(T.n - 1, i + 1), a = f - i, A = world ? T.wld : T.loc, out = [];
    for (var k = 0; k < T.K; k++) { var o = ((i * T.S + s) * T.K + k) * 3, q = ((j * T.S + s) * T.K + k) * 3; out.push([A[o] + (A[q] - A[o]) * a, A[o + 1] + (A[q + 1] - A[o + 1]) * a, A[o + 2] + (A[q + 2] - A[o + 2]) * a]); }
    return out;
  }
  // how far the hair tips fly out sideways from the head (m, mean horizontal distance of the tips from the head centre)
  function hairSpread(c, lt) { var T = hairTrack(c); if (!T) return 0; var s = 0; for (var k = 0; k < T.S; k++) { var p = hairAt(T, lt, k, true)[T.K - 1]; s += Math.hypot(p[0], p[2]); } return s / T.S; }
  function hairOn(c) { var o = c && c.o; return !!(o && o.hair === "long" && c.mocap && !window.__v115NoHair && o.mask !== "full"); }
  // how far the hair swings from hanging still at time lt (m, mean tip offset from its rest): used by the tests + spin check
  function hairSwing(c, lt) { var T = hairTrack(c); if (!T) return 0; var s = 0; for (var k = 0; k < T.S; k++) { var p = hairAt(T, lt, k, false)[T.K - 1], r = restL(STR[k], NK); s += Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]); } return s / T.S; }
  // 3D: fill the hair-strand tubes (mm3d part "hairsim", built in the bind pose, carried by the Head bone)
  var RAD = 6, SMP = 12;
  function cr(p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return [0, 1, 2].map(function (k) { return 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3); }); }
  // v118: no garbage per frame (the old version made ~400 small arrays a frame = GC pauses on a phone): scratch buffers,
  // wider + flatter ribbons (the strands overlap into a full mass), deeper waves
  var HB = { ch: new Float64Array(5 * 3), pts: new Float64Array(SMP * 3) };
  function hair3d(it, c, lt) {
    var A = it && it.acc, HS2 = A && A.hairsim, part = A && A.parts && A.parts.hairsim; if (!HS2 || !part) return;
    var on = hairOn(c) && part.visible; if (!on) return;
    var T = hairTrack(c); if (!T) { part.visible = false; return; }
    var pos = HS2.geo.attributes.position.array, nor = HS2.geo.attributes.normal.array, k0 = HS2.k, C0 = HS2.c0, v = 0, K = T.K, ch = HB.ch, pts = HB.pts;
    if (ch.length < K * 3) ch = HB.ch = new Float64Array(K * 3);
    var f = clamp((lt - T.a) * T.fps, 0, T.n - 1), fi = Math.floor(f), fj = Math.min(T.n - 1, fi + 1), fa = f - fi, L = T.loc;
    it.v115hair = it.v115hair || {}; var tipSum = 0;
    for (var s = 0; s < T.S; s++) {
      for (var k = 0; k < K; k++) { var o = ((fi * T.S + s) * K + k) * 3, q2 = ((fj * T.S + s) * K + k) * 3; ch[k * 3] = L[o] + (L[q2] - L[o]) * fa; ch[k * 3 + 1] = L[o + 1] + (L[q2 + 1] - L[o + 1]) * fa; ch[k * 3 + 2] = L[o + 2] + (L[q2 + 2] - L[o + 2]) * fa; }
      var st = STR[s];
      for (var q = 0; q < SMP; q++) {
        var u = q / (SMP - 1), fu = u * (K - 1), i = Math.min(K - 2, Math.floor(fu)), a = fu - i, i0 = Math.max(0, i - 1) * 3, i1 = i * 3, i2 = (i + 1) * 3, i3 = Math.min(K - 1, i + 2) * 3, a2 = a * a, a3 = a2 * a;
        for (var d = 0; d < 3; d++) { var p0 = ch[i0 + d], p1 = ch[i1 + d], p2 = ch[i2 + d], p3 = ch[i3 + d]; pts[q * 3 + d] = 0.5 * (2 * p1 + (-p0 + p2) * a + (2 * p0 - 5 * p1 + 4 * p2 - p3) * a2 + (-p0 + 3 * p1 - 3 * p2 + p3) * a3); }
        var wv = Math.sin(u * Math.PI * 3.4 + st.ph) * 0.02 * (0.2 + u); pts[q * 3] += st.oz * wv; pts[q * 3 + 2] -= st.ox * wv; // waves across the strand
      }
      var tx0 = pts[(SMP - 1) * 3], tz0 = pts[(SMP - 1) * 3 + 2]; tipSum += Math.hypot(tx0, tz0);
      for (q = 0; q < SMP; q++) {
        var a0 = Math.max(0, q - 1) * 3, b0 = Math.min(SMP - 1, q + 1) * 3, tgx = pts[b0] - pts[a0], tgy = pts[b0 + 1] - pts[a0 + 1], tgz = pts[b0 + 2] - pts[a0 + 2], tl = Math.hypot(tgx, tgy, tgz) || 1; tgx /= tl; tgy /= tl; tgz /= tl;
        // ribbon side = across the strand, round the head (outward x tangent), so the flat side faces out from the head
        var nx = tgy * st.oz, ny = tgz * st.ox - tgx * st.oz, nz = -tgy * st.ox, nl = Math.hypot(nx, ny, nz);
        if (nl < 0.25) { var rx = Math.abs(tgy) > 0.9 ? 1 : 0, ry = 1 - rx; nx = -tgz * ry; ny = tgz * rx; nz = tgx * ry - tgy * rx; nl = Math.hypot(nx, ny, nz) || 1; } // strand flying straight out: any side
        nx /= nl; ny /= nl; nz /= nl;
        var bx = tgy * nz - tgz * ny, by = tgz * nx - tgx * nz, bz = tgx * ny - tgy * nx;
        var r = 0.032 * (1 - 0.45 * q / (SMP - 1)), flat = 2.5, px = pts[q * 3], py = pts[q * 3 + 1], pz = pts[q * 3 + 2];
        for (var rr = 0; rr < RAD; rr++) { var an = rr / RAD * Math.PI * 2, cx = Math.cos(an), sy = Math.sin(an), dx = nx * cx * flat + bx * sy, dy = ny * cx * flat + by * sy, dz = nz * cx * flat + bz * sy;
          pos[v] = C0[0] + (px + dx * r) * k0; pos[v + 1] = C0[1] + (py + dy * r) * k0; pos[v + 2] = C0[2] + (pz + dz * r) * k0;
          var dl = Math.hypot(dx, dy, dz) || 1; nor[v] = dx / dl; nor[v + 1] = dy / dl; nor[v + 2] = dz / dl; v += 3; }
      }
    }
    HS2.geo.attributes.position.needsUpdate = true; HS2.geo.attributes.normal.needsUpdate = true;
    it.v115hair.spread = +(tipSum / T.S).toFixed(3); it.v115hair.t = lt;
  }
  // the index list of the strand tubes (mm3d builds the geometry once with this)
  function hairIndex(S) { var idx = []; for (var s = 0; s < S; s++) for (var q = 0; q < SMP - 1; q++) for (var r = 0; r < RAD; r++) { var a = (s * SMP + q) * RAD + r, b = (s * SMP + q) * RAD + (r + 1) % RAD, c2 = a + RAD, d = b + RAD; idx.push(a, c2, b, b, c2, d); } return idx; }
  // 2D: the strands of the same track, as seen from the front (world offsets from the head centre, metres)
  function hairFor2d(c, lt) { if (!hairOn(c)) return null; var T = hairTrack(c); if (!T) return null; var out = []; for (var s = 0; s < T.S; s++) out.push(hairAt(T, lt, s, true)); return out; }
  function hair2d(ctx, HP, hx, hy, R, sy, rem, col, h) {
    if (!HP || !HP.length) return false;
    var k = h / 1.7, cy = hy + R * 0.15;
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = col; ctx.fillStyle = col;
    // the hair on the head and down to the neck (always there), then each strand from its root along its swinging chain
    ctx.beginPath(); ctx.ellipse(hx, hy - R * 0.05, R * 1.12, R * 1.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx - R * 1.1, hy); ctx.lineTo(hx + R * 1.1, hy); ctx.lineTo(hx + R * 1.12, sy + rem * 0.02); ctx.lineTo(hx - R * 1.12, sy + rem * 0.02); ctx.closePath(); ctx.fill();
    HP.forEach(function (ch, s) {
      var P = ch.map(function (p) { return [hx + p[0] * k, cy - p[1] * k]; });
      for (var pass = 0; pass < 2; pass++) {
        ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
        for (var i = 1; i < P.length - 1; i++) { var mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2; ctx.quadraticCurveTo(P[i][0], P[i][1], mx, my); }
        ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
        ctx.lineWidth = pass ? R * 0.28 : R * 0.55; ctx.globalAlpha = pass ? 1 : 0.92; ctx.stroke();
      }
    });
    ctx.restore(); return true;
  }

  /* ================= 2. nothing cut in 2D: auto framing for video people ================= */
  // the person's own box (joints of the moves + a margin for the head top / hands / shoes) at time lt, in figure units
  // (1 = the figure's height), relative to the feet point; the frame is then fitted by a slide + a scale about the feet,
  // smoothed over a moving window (pure function of time = preview == export)
  var FB = new Map();
  function boxAt(c, lt) {
    var m = c.mocap; if (!m || !m.d) return null; var f = clamp((lt - (+m.a || 0)) * m.fps, 0, m.n - 1), i = Math.round(f), R = c.root;
    var xs = [], ys = []; for (var k = 0; k < 17; k++) { var b = (i * 17 + k) * 3; xs.push(+m.d[b] || 0); ys.push(+m.d[b + 1] || 0); }
    var foot = Math.max(ys[13], ys[14], ys[15], ys[16]), top = Math.min.apply(null, ys) - 0.13, lift = R && R.n ? +R.y[Math.min(R.n - 1, i)] || 0 : 0, dx = R && R.n ? +R.x[Math.min(R.n - 1, i)] || 0 : 0;
    var H0 = 1.7; return { l: (Math.min.apply(null, xs) - 0.1 + dx) / H0, r: (Math.max.apply(null, xs) + 0.1 + dx) / H0, t: -(foot - top + lift) / H0, b: 0.03 };
  }
  function frame2d(c, cs, W, H2, t) {
    if (!c || !c.mocap || window.__v115NoFrame2d || !cs || !cs.pz) return null;
    var pz = cs.pz, U = pz.U, m = Math.min(W, H2) * 0.025, key = c.uid + "|" + W + "x" + H2 + "|" + r3(pz.cx) + "|" + r3(pz.fy) + "|" + r3(U) + "|" + (c.mocap.n) + "|" + c.a, cache = FB.get(key);
    if (!cache) { cache = {}; FB.set(key, cache); if (FB.size > 40) FB.delete(FB.keys().next().value); }
    var need = function (g) { if (cache[g]) return cache[g]; var lt = g * 0.1 - c.a, b = boxAt(c, lt); if (!b) return (cache[g] = [1, 0]);
      // the box in pixels round the feet point; slide first (up to a quarter of the frame), then scale about the feet
      var L = pz.cx + b.l * U, Rr = pz.cx + b.r * U, T = pz.fy + b.t * U, sh = 0, s = 1;
      var wbox = Rr - L; if (wbox < W - 2 * m) { if (L < m) sh = m - L; else if (Rr > W - m) sh = W - m - Rr; sh = clamp(sh, -W * 0.25, W * 0.25); }
      var cx = pz.cx + sh, l2 = L + sh - cx, r2 = Rr + sh - cx;
      if (cx + r2 > W - m) s = Math.min(s, (W - m - cx) / Math.max(1, r2)); if (cx + l2 < m) s = Math.min(s, (cx - m) / Math.max(1, -l2));
      if (T < m) s = Math.min(s, (pz.fy - m) / Math.max(1, pz.fy - T)); if (pz.fy > H2 - m) s = Math.min(s, 1);
      return (cache[g] = [clamp(s, 0.3, 1), sh]); };
    var g0 = Math.round(t * 10), ws = 0, S = 0, X = 0, sMin = 1;
    for (var g = g0 - 8; g <= g0 + 10; g++) { var q = need(g), d = Math.abs(g / 10 - t), w = d <= 0.5 ? 1 : Math.max(0, 0.5 + 0.5 * Math.cos(Math.PI * (d - 0.5) / 0.6)); if (!(w > 0)) continue; ws += w; S += w * q[0]; X += w * q[1]; if (d <= 0.45) sMin = Math.min(sMin, q[0]); }
    var s = ws ? Math.min(S / ws, sMin + 0.04) : 1, sh = ws ? X / ws : 0;
    // forced: t's own box always fits (exact)
    var b = boxAt(c, t - c.a); if (b) { var L = pz.cx + sh + (b.l * U) * s, Rr = pz.cx + sh + (b.r * U) * s, T = pz.fy + b.t * U * s;
      if (L < m) sh += m - L; if (Rr > W - m) sh -= Rr - (W - m);
      var L2 = pz.cx + sh + b.l * U * s, R2 = pz.cx + sh + b.r * U * s;
      if (L2 < m || R2 > W - m) { var s2 = Math.min((W - 2 * m) / Math.max(1, (b.r - b.l) * U), s); sh = W / 2 - (pz.cx + (b.l + b.r) / 2 * U * s2); s = s2; }
      if (T < m) s = Math.min(s, (pz.fy - m) / Math.max(1, -b.t * U)); }
    if (Math.abs(1 - s) < 0.002 && Math.abs(sh) < 0.5) return null;
    var st = window.__v115F2 = window.__v115F2 || []; if (st.length < 600) st.push([r3(t), r3(s), r3(sh)]);
    return { s: s, sx: sh, cx: pz.cx, fy: pz.fy };
  }
  // test helper: is the person's box inside the frame after the framing (2D)
  function cut2d(c, W, H2, t) { var cs = window.charAt(c, t, W, H2); if (!cs) return null; var F = frame2d(c, cs, W, H2, t), b = boxAt(c, t - c.a); if (!b) return null; var s = F ? F.s : 1, sh = F ? F.sx : 0, U = cs.pz.U;
    var L = cs.pz.cx + sh + b.l * U * s, R = cs.pz.cx + sh + b.r * U * s, T = cs.pz.fy + b.t * U * s; return { cut: L < -0.5 || R > W + 0.5 || T < -0.5, L: r3(L), R: r3(R), T: r3(T), s: r3(s) }; }

  /* ================= 6. the original video beside the animation ================= */
  var DB = null, BLOBS = {}, VID = {};
  function idb() { if (DB) return DB; DB = new Promise(function (ok, no) { try { var r = indexedDB.open("mm-v115", 1); r.onupgradeneeded = function () { r.result.createObjectStore("src"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); } }); return DB; }
  function idbPut(id, blob, name) { return idb().then(function (db) { return new Promise(function (ok) { try { var tx = db.transaction("src", "readwrite"); tx.objectStore("src").put({ blob: blob, name: name, at: Date.now() }, id); tx.oncomplete = function () { ok(true); }; tx.onerror = function () { ok(false); }; } catch (e) { ok(false); } }); }, function () { return false; }); }
  function idbGet(id) { return idb().then(function (db) { return new Promise(function (ok) { try { var q = db.transaction("src").objectStore("src").get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); } }); }, function () { return null; }); }
  function srcId(file) { return "S" + [file.name || "v", file.size || 0, file.lastModified || 0].join("_").replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 60) + "_" + Math.random().toString(36).slice(2, 7); }
  // after Video → Animation: the people made from this video carry {id, t0 = video time at c.a}; the file is kept on the phone
  function putSource(file, an, at, made) {
    if (!file || !made || !made.length || typeof file === "string") return;
    var id = srcId(file); BLOBS[id] = file; idbPut(id, file, file.name || "video");
    var view = viewOn(), ar = an && an.aspect ? an.aspect : 16 / 9;
    made.forEach(function (c, i) { var tr = an.tracks[i]; c.vsrc = { id: id, name: (file.name || "video").slice(0, 60), t0: r3(tr ? tr.t0 || 0 : 0), ar: r3(ar), rot: an.rotAll || 0, view: view ? 1 : 0 }; });
    mountUi();
  }
  function srcChars() { return (window.chars || []).filter(function (c) { return c && c.vsrc && c.vsrc.id; }); }
  function srcAt(t) { var L = srcChars(); if (!L.length) return null; var best = null; L.forEach(function (c) { if (t >= c.a - 0.05 && t <= c.b + 0.05 && !best) best = c; }); if (!best) { best = L[0]; L.forEach(function (c) { if (Math.abs(t - c.a) < Math.abs(t - best.a)) best = c; }); } return best; }
  function hasSrc() { return srcChars().length > 0; }
  function viewOn() { return srcChars().some(function (c) { return c.vsrc.view === 1; }); }
  function setView(on) { srcChars().forEach(function (c) { c.vsrc.view = on ? 1 : 0; }); try { H().drawNow(); } catch (e) {} uiSync(); }
  function vidFor(id) {
    var V = VID[id]; if (V) return V;
    V = VID[id] = { el: document.createElement("video"), ready: false, url: null, want: null };
    var el = V.el; el.muted = true; el.defaultMuted = true; el.playsInline = true; el.preload = "auto"; el.setAttribute("playsinline", "");
    el.addEventListener("loadeddata", function () { V.ready = true; });
    var go = function (b) { if (!b) { V.missing = true; return; } var blob = b.blob || b; V.url = URL.createObjectURL(blob); el.src = V.url; try { el.load(); } catch (e) {} };
    if (BLOBS[id]) go(BLOBS[id]); else idbGet(id).then(go);
    return V;
  }
  function vtime(c, t) { var V = c && c.vsrc; return V ? Math.max(0, (+V.t0 || 0) + (t - c.a)) : 0; }
  // keep the preview video at the timeline time (plays along while the timeline plays, exact frame while paused)
  function sync(V, vt, playing) {
    if (window.MM118 && window.MM118.sync) return window.MM118.sync(V, vt, playing); // v118: playbackRate nudges, seek only on a big drift / scrub
    var el = V.el; if (!V.ready || !isFinite(el.duration)) return;
    vt = Math.min(vt, el.duration - 0.02);
    if (playing) { if (el.paused) { try { el.currentTime = vt; } catch (e) {} var p = el.play(); if (p && p.catch) p.catch(function () {}); } else if (Math.abs(el.currentTime - vt) > 0.25) { try { el.currentTime = vt; } catch (e) {} } }
    else { if (!el.paused) el.pause(); if (Math.abs(el.currentTime - vt) > 0.02 && !el.seeking) { try { el.currentTime = vt; } catch (e) {} } }
  }
  // HQ export: the exact frame before the frame is drawn
  function prep(t) {
    if (!wantSplitEx()) return Promise.resolve();
    var c = srcAt(t); if (!c) return Promise.resolve(); var V = vidFor(c.vsrc.id), el = V.el;
    var ready = V.ready ? Promise.resolve() : new Promise(function (ok) { var to = setTimeout(ok, 8000); el.addEventListener("loadeddata", function f() { clearTimeout(to); el.removeEventListener("loadeddata", f); ok(); }); });
    return ready.then(function () {
      if (!el.paused) el.pause(); var vt = Math.min(vtime(c, t), (el.duration || 1e9) - 0.02);
      if (Math.abs(el.currentTime - vt) < 0.004 && el.readyState >= 2 && !el.seeking) return;
      return new Promise(function (ok) { var done = false, to = setTimeout(fin, 3000); function fin() { if (done) return; done = true; clearTimeout(to); el.removeEventListener("seeked", fin); ok(); } el.addEventListener("seeked", fin); try { el.currentTime = vt; } catch (e) { fin(); } });
    });
  }
  // export mode: anim | split | both (the Export tab's "Video" choice); the view toggle decides the preview
  function exMode() { var s = document.getElementById("v115ex"); var v = s ? s.value : "anim"; return hasSrc() ? v : "anim"; }
  function exporting() { var h = H(); return !!(h && (h.S.recording || h.S.hq)); }
  function wantSplitEx() { var m = exMode(); return m === "split" || m === "both"; }
  var NOSPLIT = 0, FORCE = 0;
  function wantSplit() { if (NOSPLIT) return false; if (FORCE) return true; if (!hasSrc()) return false; if (exporting()) return exMode() === "split"; return viewOn(); }
  var OFF = null, OFFX = null;
  // the side-by-side frame: 9:16 (taller than wide) = video on top, animation below; wide = video left, animation right
  function split(ctx, W, H2, t, base) {
    var tall = H2 > W, aw = tall ? W : Math.floor(W / 2), ah = tall ? Math.floor(H2 / 2) : H2, vx = 0, vy = 0, ax = tall ? 0 : W - aw, ay = tall ? H2 - ah : 0;
    if (!OFF) { OFF = document.createElement("canvas"); OFFX = OFF.getContext("2d"); }
    if (OFF.width !== aw || OFF.height !== ah) { OFF.width = aw; OFF.height = ah; }
    OFFX.save(); OFFX.setTransform(1, 0, 0, 1, 0, 0); OFFX.clearRect(0, 0, aw, ah); OFFX.restore();
    NOSPLIT++; var r; try { r = base(OFFX, aw, ah, t); } finally { NOSPLIT--; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H2);
    var vw = tall ? W : W - aw, vh = tall ? H2 - ah : H2;
    drawVideo(ctx, vx, vy, vw, vh, t);
    ctx.drawImage(OFF, 0, 0, aw, ah, ax, ay, aw, ah);
    ctx.fillStyle = "rgba(255,255,255,0.85)"; if (tall) ctx.fillRect(0, ah - 1, W, 2); else ctx.fillRect(vw - 1, 0, 2, H2);
    var fz = Math.max(10, Math.round(Math.min(W, H2) * 0.026)); ctx.font = "700 " + fz + "px system-ui, Roboto, sans-serif"; ctx.textBaseline = "top";
    var tag = function (s, x, y) { var w = ctx.measureText(s).width; ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(x, y, w + fz * 0.8, fz * 1.4); ctx.fillStyle = "#fff"; ctx.fillText(s, x + fz * 0.4, y + fz * 0.2); };
    tag("Original", vx + fz * 0.5, vy + fz * 0.5); tag("Animation", ax + fz * 0.5, ay + fz * 0.5);
    ctx.restore();
    window.__v115Split = { W: W, H: H2, tall: tall, vid: [vx, vy, vw, vh], anim: [ax, ay, aw, ah], t: t };
    return r;
  }
  function drawVideo(ctx, x, y, w, h, t) {
    // v118: the preview draws the light copy made while reading (by the timeline time: no seek, no drift); the HQ export and
    // the old recorder draw the full-quality video as before
    var c0 = srcAt(t), M8 = window.MM118, PXf = null;
    if (c0 && M8 && M8.proxyFor && !exporting()) { var PX0 = M8.proxyFor(c0.vsrc.id); if (PX0) PXf = M8.proxyFrame(PX0, vtime(c0, t)); if (PX0 && VID[c0.vsrc.id] && !VID[c0.vsrc.id].el.paused) try { VID[c0.vsrc.id].el.pause(); } catch (e) {} }
    if (!PXf && c0 && M8 && exporting() && window.MM119 && window.MM119.exFrame) { var r9 = c0.vsrc.rot === 90 || c0.vsrc.rot === 270; PXf = window.MM119.exFrame(c0.vsrc.id, vtime(c0, t), r9 ? h : w, r9 ? w : h); } // v119: the export's original read in order (no seek per frame)
    if (PXf) {
      var rot0 = c0.vsrc.rot || 0, sw0 = rot0 === 90 || rot0 === 270 ? PXf.h : PXf.w, sh0 = rot0 === 90 || rot0 === 270 ? PXf.w : PXf.h, kc0 = Math.max(w / sw0, h / sh0), kf0 = Math.min(w / sw0, h / sh0);
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      M8.backdrop(ctx, PXf.img, rot0, x + w / 2, y + h / 2, sw0 * kc0, sh0 * kc0);
      ctx.imageSmoothingEnabled = true; blit(ctx, PXf.img, rot0, x + w / 2, y + h / 2, sw0 * kf0, sh0 * kf0);
      ctx.restore(); window.__v115VidT = PXf.t; window.__v118Px = 1; if (M8.drift) M8.drift(PXf.t, vtime(c0, t)); return;
    }
    if (c0 && M8 && M8.proxyFor && !exporting() && M8.proxyFor(c0.vsrc.id)) { ctx.save(); ctx.fillStyle = "#1c1c1e"; ctx.fillRect(x, y, w, h); ctx.restore(); window.__v118Px = 1; return; } // v118: the copy's first picture is still decoding
    window.__v118Px = 0;
    var c = c0, V = c ? vidFor(c.vsrc.id) : null, el = V && V.el, h0 = H();
    if (V && !exporting()) sync(V, vtime(c, t), !!(h0 && h0.S.playing));
    else if (V && h0 && h0.S.recording && !h0.S.hq) sync(V, vtime(c, t), true);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (el && V.ready && el.videoWidth) {
      var iw = el.videoWidth, ih = el.videoHeight, rot = c.vsrc.rot || 0, sw = rot === 90 || rot === 270 ? ih : iw, sh = rot === 90 || rot === 270 ? iw : ih;
      // blurred, darkened fill behind (cover), then the whole picture (contain): nothing of the person is cut
      var kc = Math.max(w / sw, h / sh), kf = Math.min(w / sw, h / sh);
      if (window.MM118 && window.MM118.backdrop) window.MM118.backdrop(ctx, el, rot, x + w / 2, y + h / 2, sw * kc, sh * kc); // v118: a cheap blur (tiny copy scaled up)
      else { try { ctx.filter = "blur(" + Math.round(Math.max(4, Math.min(w, h) * 0.03)) + "px) brightness(0.55)"; } catch (e) {}
      blit(ctx, el, rot, x + w / 2, y + h / 2, sw * kc, sh * kc);
      try { ctx.filter = "none"; } catch (e) {} }
      blit(ctx, el, rot, x + w / 2, y + h / 2, sw * kf, sh * kf);
      window.__v115VidT = el.currentTime; if (window.MM118 && window.MM118.drift) window.MM118.drift(el.currentTime, vtime(c, t));
    } else {
      ctx.fillStyle = "#1c1c1e"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "600 " + Math.max(10, Math.round(Math.min(w, h) * 0.06)) + "px system-ui, sans-serif"; ctx.fillText(V && V.missing ? "Original video not on this phone" : "Original video…", x + w / 2, y + h / 2);
    }
    ctx.restore();
  }
  function blit(ctx, el, rot, cx, cy, dw, dh) { ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot * Math.PI / 180); var w = rot === 90 || rot === 270 ? dh : dw, h = rot === 90 || rot === 270 ? dw : dh; ctx.drawImage(el, -w / 2, -h / 2, w, h); ctx.restore(); }
  // index.html render(): split when the view / export asks for it
  function wrapRender(ctx, W, H2, t, base) { if (!wantSplit()) return undefined; return split(ctx, W, H2, t, base) || true; }
  function renderAnim(ctx, W, H2, t, base) { NOSPLIT++; try { return base(ctx, W, H2, t); } finally { NOSPLIT--; } }
  function renderSplit(ctx, W, H2, t, base) { return split(ctx, W, H2, t, base); }
  function splitName(n) { return String(n || "MiniMaker.mp4").replace(/^MiniMaker-(REEL-[A-Z0-9]+-)?/, function (m) { return m + "SPLIT-"; }); }

  /* ----- the old real-time recorder: a 2nd recorder for "Both" ----- */
  var REC2 = null;
  function recStart(ex, audioTrack, mime, opts, fps) {
    REC2 = null; if (exMode() !== "both" || !ex) return;
    try {
      var c2 = document.createElement("canvas"); c2.width = ex.width; c2.height = ex.height; var x2 = c2.getContext("2d");
      var st = c2.captureStream(fps || 30); if (audioTrack) { try { st.addTrack(audioTrack.clone ? audioTrack.clone() : audioTrack); } catch (e) {} }
      var r = new MediaRecorder(st, opts), ch = [];
      r.ondataavailable = function (e) { if (e.data && e.data.size) ch.push(e.data); };
      REC2 = { cv: c2, x: x2, r: r, ch: ch, mime: mime, done: new Promise(function (ok) { r.onstop = function () { ok(new Blob(ch, { type: r.mimeType || mime || "video/webm" })); }; }) };
      r.start(250);
    } catch (e) { REC2 = null; }
  }
  function recTick(t, base) { if (!REC2) return; FORCE++; try { split(REC2.x, REC2.cv.width, REC2.cv.height, t, base); } finally { FORCE--; } if (window.MMPay) try { window.MMPay.mark(REC2.x, REC2.cv.width, REC2.cv.height); } catch (e) {} }
  function recStop() { if (REC2 && REC2.r.state !== "inactive") try { REC2.r.stop(); } catch (e) {} }
  function recDone(blobA, nameA) { var R = REC2; REC2 = null; if (!R) return; R.done.then(function (b) { pair(blobA, nameA, b, splitName(nameA)); }); }

  /* ----- the ready sheet with two files ----- */
  var PAIR = null;
  function pair(blobA, nameA, blobB, nameB) {
    PAIR = { a: { blob: blobA, name: nameA }, b: { blob: blobB, name: nameB } }; window.__v115Pair = { a: { size: blobA.size, name: nameA, type: blobA.type }, b: { size: blobB.size, name: nameB, type: blobB.type } };
    var row = document.getElementById("dlrow");
    if (row && !row.querySelector("a[data-v115b]")) { var a = document.createElement("a"); a.className = "x-btn x-btn--go"; a.setAttribute("data-v115b", "1"); a.href = URL.createObjectURL(blobB); a.download = nameB; a.textContent = "Download Side by side · " + (blobB.size / 1048576).toFixed(1) + " MB"; row.appendChild(a); }
    var rdy = document.getElementById("rdy"), box = rdy && rdy.querySelector(".x-rdy__box"); if (!box) return;
    var bar = document.getElementById("rdypair"); if (!bar) { bar = document.createElement("div"); bar.id = "rdypair"; bar.className = "x-row"; var ref = document.getElementById("rdyn"); box.insertBefore(bar, ref); }
    bar.innerHTML = '<span class="x-time">2 files:</span><button class="x-btn x-btn--small" type="button" data-v115p="a">▶ Animation</button><button class="x-btn x-btn--small" type="button" data-v115p="b">▶ Side by side</button><button class="x-btn x-btn--small x-btn--go" type="button" id="rdyboth">⬇ Download both</button>';
    bar.querySelector('[data-v115p="a"]').addEventListener("click", function () { if (PAIR) { window.HSexport.show(PAIR.a.blob, PAIR.a.name, false, {}); setTimeout(function () { pair(PAIR.a.blob, PAIR.a.name, PAIR.b.blob, PAIR.b.name); }, 0); } });
    bar.querySelector('[data-v115p="b"]').addEventListener("click", function () { if (PAIR) { var P2 = PAIR; window.HSexport.show(P2.b.blob, P2.b.name, false, {}); setTimeout(function () { pair(P2.a.blob, P2.a.name, P2.b.blob, P2.b.name); }, 0); } });
    document.getElementById("rdyboth").addEventListener("click", function () { if (!PAIR) return; dl(PAIR.a.blob, PAIR.a.name); setTimeout(function () { if (PAIR) dl(PAIR.b.blob, PAIR.b.name); }, 700); say("Downloading 2 files · check Downloads"); });
  }
  function dl(blob, name) { var u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; a.style.display = "none"; document.body.appendChild(a); a.click(); window.__v115Dl = (window.__v115Dl || []).concat([name]); setTimeout(function () { try { a.remove(); URL.revokeObjectURL(u); } catch (e) {} }, 60000); }

  /* ----- UI: "⧉ Side by side" on the preview, "Video" choice in the Export tab ----- */
  function mountUi() {
    var exr = document.getElementById("exframe"); if (exr && !document.getElementById("v115ex")) {
      var row = exr.closest(".x-row"), d = document.createElement("div"); d.className = "x-row x-row--tight"; d.id = "v115exrow";
      d.style.maxWidth = "100%"; // stays inside the Export panel on a narrow phone (t45 exportNoteFits): label + select shrink, the note wraps
      d.innerHTML = '<label class="x-lab" style="max-width:100%;min-width:0;box-sizing:border-box">Video <select id="v115ex" aria-label="What to export" style="min-width:0;max-width:100%;flex:1 1 auto;text-overflow:ellipsis"><option value="anim">Animation only</option><option value="split">Original + Animation (side by side)</option><option value="both">Both (2 files)</option></select></label><span class="x-time" id="v115exnote" style="white-space:normal;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere"></span>';
      row.parentNode.insertBefore(d, row.nextSibling);
      var s = document.getElementById("v115ex"); try { var sv = localStorage.getItem(ST.splitKey); if (sv) s.value = sv; } catch (e) {}
      s.addEventListener("change", function () { try { localStorage.setItem(ST.splitKey, s.value); } catch (e) {} uiSync(); say(s.value === "anim" ? "Export: animation only" : s.value === "split" ? "Export: original video + animation in one file" : "Export: 2 files (animation + side by side)"); });
    }
    var stg = document.getElementById("stage"); if (stg && !document.getElementById("v115sbs")) {
      var b = document.createElement("button"); b.type = "button"; b.id = "v115sbs"; b.className = "x-btn x-btn--small"; b.textContent = "⧉ Side by side";
      b.style.cssText = "position:absolute;right:6px;top:6px;z-index:6;padding:4px 10px;font-size:12px;opacity:0.92";
      if (getComputedStyle(stg).position === "static") stg.style.position = "relative";
      b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); var on = !viewOn(); setView(on); say(on ? "Side by side · original video + animation" : "Animation only"); });
      stg.appendChild(b);
    }
    uiSync();
  }
  function uiSync() {
    var has = hasSrc(), b = document.getElementById("v115sbs"), s = document.getElementById("v115ex"), n = document.getElementById("v115exnote");
    if (b) { b.hidden = !has; b.textContent = viewOn() ? "▣ Animation only" : "⧉ Side by side"; b.setAttribute("aria-pressed", viewOn() ? "true" : "false"); }
    if (s) { s.disabled = !has; Array.prototype.forEach.call(s.options, function (o) { if (o.value !== "anim") o.disabled = !has; }); if (!has && s.value !== "anim") s.value = "anim"; }
    if (n) n.textContent = has ? (s && s.value === "both" ? "2 files · the same video id (one Reels count)" : s && s.value === "split" ? "the original video in one half, with its sound" : "") : "Original video: after 🎞 Video → Animation";
  }

  function boot() {
    var a = wrapAnalysis();
    var V2 = window.MMV2A;
    if (V2 && !V2.__v115 && V2.pose2d) { var p2 = V2.pose2d; V2.pose2d = function (c, t, cs) { var r = p2.apply(this, arguments); if (r && r.pp && hairOn(c)) { try { r.pp.hair115 = hairFor2d(c, t - (+c.a || 0)); } catch (e) {} } return r; }; V2.__v115 = 1; }
    mountUi();
    if (!a || !V2 || !document.getElementById("v115ex")) setTimeout(boot, 250);
  }
  setInterval(function () { try { uiSync(); } catch (e) {} }, 1500);
  window.MM115 = { ST: ST, bw: bw, smoothMocap: smoothMocap, jitter: jitter, airFrom: airFrom, fixLook: fixLook, pastel: pastel,
    hairTrack: hairTrack, hairAt: hairAt, hairOn: hairOn, hairSwing: hairSwing, hairSpread: hairSpread, hair3d: hair3d, hairIndex: hairIndex, hair2d: hair2d, hairFor2d: hairFor2d, STR: STR, SMP: SMP, RAD: RAD,
    frame2d: frame2d, cut2d: cut2d, boxAt: boxAt,
    putSource: putSource, hasSrc: hasSrc, srcAt: srcAt, viewOn: viewOn, setView: setView, vidFor: vidFor, vtime: vtime, prep: prep, exMode: exMode,
    wrapRender: wrapRender, renderAnim: renderAnim, renderSplit: renderSplit, split: split, splitName: splitName, wantSplit: wantSplit,
    recStart: recStart, recTick: recTick, recStop: recStop, recDone: recDone, pair: pair, mountUi: mountUi, uiSync: uiSync, idbGet: idbGet };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
