/* Mini Maker v119 (window.MM119) · owner 2026-12-18 on his phone with his dance clip (Video → Animation of a woman dancing):
   "big oversized hoodie with the hood + pink drawstrings, full baggy wide cargo pants" · "turns, legs and hair like the video" ·
   "render is slow" · "the animation must play as smooth as the real video, render and download fast".
   1 HER LOOK (3d/mm3d.js + index.html drawPerson, sizes in window.MM3D119 / MM119.ST): a big hood that stands up behind the
     head (around the neck and the back of the head), PINK drawstrings hanging down the front with tips; the cargo trousers
     are full wide straight tubes that get a little wider toward the ankle (no leg-hugging shape anywhere), 2D the same.
   2 TURNS, FEET, HAIR (after v118's pose-for-pose lift, MM107.onMade):
     · turn: a pose reader often reads a dancer seen from the BACK as seen from the front (a 180° flip of the facing for a few
       frames in the middle of a spin). A flip is a facing jump far faster than any real spin; the frames inside it are read
       again as the back view (depth mirrored + left / right swapped: the picture stays exactly the same), so the facing turns
       on smoothly through the spin.
     · feet: v118 placed the legs from the picture after v113 had planted the feet; v119 plants the standing foot again on
       the new legs (the hips move by the planted foot, the long-term path stays the video's), so the foot does not slide.
     · hair: a little less damping (follows the head through turns and stops with it, swings out further in spins).
   3 FAST EXPORT: the HQ export of "Original + Animation" (side by side, 2 files) no longer seeks the original video for every
     frame (a seek decodes from the last key frame: 5-15 frames of 1080p for each exported frame). The original plays once,
     muted, through a hidden video; every frame it shows is caught (requestVideoFrameCallback), kept small (the size it is
     drawn at) and handed to the export frame by frame in order; the hidden video pauses when it is far enough ahead. A frame
     the reader could not catch (a phone that skipped it, the app in the background) falls back to the old exact seek.
   Everything else stays as v118 (preview == export, pure functions of the timeline time). */
(function () {
  "use strict";
  var ST = { on: true, turn: 1, feet: 1, hairDamp: 4.6, seq: 1, vfPick: 1, seqRate: 1.5, seqWait: 2500, flipDeg: 100, backCost: 0.2, swCost: 3, dpGain: 8 };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function H() { return window.HS; }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : NaN; }

  /* ================= 2a. turns: a facing flip in a spin read again as the back view ================= */
  // mocap.d: n frames × 17 points (MMV2A.KEYS order) × xyz, pose-reader axes (x right, y down, z away from the camera)
  var PAIRS = null;
  function pairs() {
    if (PAIRS) return PAIRS; var K = window.MMV2A && window.MMV2A.KEYS; if (!K) return null;
    var P = [], seen = {}; K.forEach(function (k, i) { var o = k === 0 ? -1 : (k % 2 === 1 ? k + 1 : k - 1); var j = K.indexOf(o); if (j >= 0 && !seen[i] && !seen[j] && i !== j) { P.push([i, j]); seen[i] = seen[j] = 1; } });
    PAIRS = { P: P, L: K.indexOf(23), R: K.indexOf(24), SL: K.indexOf(11), SR: K.indexOf(12) }; return PAIRS;
  }
  function yawOf(D, j, Q) { // facing from the hip line + shoulder line (radians, 0 = facing the camera)
    var g = function (k, q) { return D[(j * 17 + k) * 3 + q]; };
    var hx = g(Q.L, 0) - g(Q.R, 0), hz = g(Q.L, 2) - g(Q.R, 2), sx = g(Q.SL, 0) - g(Q.SR, 0), sz = g(Q.SL, 2) - g(Q.SR, 2);
    return Math.atan2(-(hz + sz), hx + sx);
  }
  function wrapA(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function yawTrack(D, n) { var Q = pairs(), y = []; if (!Q) return null; for (var j = 0; j < n; j++) y.push(yawOf(D, j, Q)); return y; }
  // jumps per second faster than flipDeg in ONE frame at 30 fps (a real fast spin turns ~25-35° a frame)
  function yawStat(D, n, fps) { var y = yawTrack(D, n); if (!y) return null; var jumps = 0, mx = 0, s2 = 0, k = 0, lim = ST.flipDeg * Math.PI / 180 * 30 / fps;
    for (var j = 1; j < n; j++) { var d = Math.abs(wrapA(y[j] - y[j - 1])); if (d > lim) jumps++; if (d > mx) mx = d; if (j > 1) { var a = wrapA(y[j] - y[j - 1]) - wrapA(y[j - 1] - y[j - 2]); s2 += Math.abs(wrapA(a)); k++; } }
    return { jumps: jumps, maxStepDeg: +(mx * 180 / Math.PI).toFixed(1), jerkDeg: k ? +(s2 / k * 180 / Math.PI).toFixed(2) : 0 }; }
  // the back view of frame j: depth mirrored about the hips + left / right labels swapped (same picture)
  function backView(D, j, Q) {
    var o = j * 51, hz = (D[o + Q.L * 3 + 2] + D[o + Q.R * 3 + 2]) / 2, k, q, t;
    for (k = 0; k < 17; k++) D[o + k * 3 + 2] = 2 * hz - D[o + k * 3 + 2];
    Q.P.forEach(function (p) { for (q = 0; q < 3; q++) { t = D[o + p[0] * 3 + q]; D[o + p[0] * 3 + q] = D[o + p[1] * 3 + q]; D[o + p[1] * 3 + q] = t; } });
  }
  // 4 states per frame: (reading of this frame, reading of the frame before) · 0 = as read, 1 = back view (yaw → π − yaw)
  function turnDP(D, n, fps, Q) {
    if (n < 6) return null; var y0 = [], y1 = [], j, s, a, b, k = 30 / (fps || 30);
    for (j = 0; j < n; j++) { var y = yawOf(D, j, Q); y0.push(y); y1.push(wrapA(Math.PI - y)); }
    var Y = function (j, s) { return s ? y1[j] : y0[j]; }, lam = ST.backCost * Math.PI / 180 * k, sw = ST.swCost * Math.PI / 180, deg = 180 / Math.PI;
    // cost[s1*2+s0]: s1 = this frame, s0 = the frame before
    var cost = [0, lam + sw, lam + sw, 2 * lam], from = [];
    for (j = 2; j < n; j++) {
      var nc = [Infinity, Infinity, Infinity, Infinity], fr = [0, 0, 0, 0];
      for (s = 0; s < 2; s++) for (a = 0; a < 2; a++) for (b = 0; b < 2; b++) { // s = frame j, a = j-1, b = j-2
        var acc = Math.abs(wrapA(wrapA(Y(j, s) - Y(j - 1, a)) - wrapA(Y(j - 1, a) - Y(j - 2, b))));
        var v = cost[a * 2 + b] + acc + (s ? lam : 0) + (s !== a ? sw : 0);
        if (v < nc[s * 2 + a]) { nc[s * 2 + a] = v; fr[s * 2 + a] = b; }
      }
      cost = nc; from.push(fr);
    }
    var best = 0; for (s = 1; s < 4; s++) if (cost[s] < cost[best]) best = s;
    // the path as read (all 0) for comparison: keep it unless the turn path is clearly steadier
    var asRead = 0; for (j = 2; j < n; j++) asRead += Math.abs(wrapA(wrapA(y0[j] - y0[j - 1]) - wrapA(y0[j - 1] - y0[j - 2])));
    var path = new Array(n), cs = best >> 1, ps = best & 1; path[n - 1] = cs; path[n - 2] = ps;
    for (j = n - 1; j >= 2; j--) { var bb = from[j - 2][cs * 2 + ps]; path[j - 2] = bb; cs = ps; ps = bb; }
    var flip = []; for (j = 0; j < n; j++) if (path[j]) flip.push(j);
    if (!(asRead - cost[best] > ST.dpGain * Math.PI / 180)) flip = [];
    return { flip: flip, asReadDeg: +(asRead * deg).toFixed(1), pathDeg: +(cost[best] * deg).toFixed(1) };
  }
  function turnFix(c) {
    var M = c && c.mocap; if (!ST.on || !ST.turn || !M || !M.d || M.v119t || !(M.n > 4)) return null;
    var Q = pairs(); if (!Q || Q.L < 0 || Q.R < 0 || Q.SL < 0 || Q.SR < 0) return null;
    var n = M.n, fps = M.fps || 30, D = new Float64Array(M.d.length), i; for (i = 0; i < D.length; i++) D[i] = +M.d[i] || 0;
    var before = yawStat(D, n, fps), lim = ST.flipDeg * Math.PI / 180 * 30 / fps, fixed = 0;
    // walk the frames: a frame whose facing jumps (vs the last kept facing) by more than lim and whose back view is close to
    // it is turned to its back view; the comparison uses the last frame as it is now (a flip lasts until it jumps back)
    var prev = yawOf(D, 0, Q);
    for (var j = 1; j < n; j++) {
      var y = yawOf(D, j, Q), d = Math.abs(wrapA(y - prev));
      if (d > lim) { var yb = wrapA(Math.PI - y), db = Math.abs(wrapA(yb - prev)); if (db < d * 0.5 && db < lim) { backView(D, j, Q); y = yawOf(D, j, Q); fixed++; } }
      prev = y;
    }
    // v119 (tested on a synthetic spin): a reader that reads the BACK view as the front gives the facing π − yaw (a mirror,
    // not a 180° jump): in a spin the facing seems to turn to the side and come back instead of going round. Per frame
    // there are 2 readings (as read / its back view, same picture); the one path through them with the steadiest turning
    // (least |turn acceleration|) wins, a back view costing a little (the reader is usually right), so a twist to the
    // side and back stays as read and a spin goes round. Mirroring keeps |acceleration| inside a stretch, so only the
    // turn-arounds at the side decide.
    var dp = turnDP(D, n, fps, Q); if (dp && dp.flip.length) { dp.flip.forEach(function (j) { backView(D, j, Q); }); fixed += dp.flip.length; }
    var after = yawStat(D, n, fps);
    if (fixed) { var out = new Array(D.length); for (i = 0; i < D.length; i++) out[i] = r3(D[i]); M.d = out; }
    M.v119t = 1; return { fixed: fixed, before: before, after: after, dp: dp ? { flipped: dp.flip.length, asReadDeg: dp.asReadDeg, pathDeg: dp.pathDeg } : null };
  }

  /* ================= 2b. feet planted again on the v118 legs ================= */
  function gaussL(a, sig, odd) { var n = a.length; if (n < 3 || !(sig > 0)) return a.slice(); var r = Math.max(1, Math.ceil(sig * 2.5)), w = [], S = 0, k, i; for (k = -r; k <= r; k++) { var g = Math.exp(-k * k / (2 * sig * sig)); w.push(g); S += g; }
    var at = function (j) { if (j < 0) { j = Math.min(n - 1, -j); return odd ? 2 * a[0] - a[j] : a[0]; } if (j > n - 1) { j = Math.max(0, 2 * (n - 1) - j); return odd ? 2 * a[n - 1] - a[j] : a[n - 1]; } return a[j]; };
    var out = new Array(n); for (i = 0; i < n; i++) { var acc = 0; for (k = -r; k <= r; k++) acc += w[k + r] * at(i + k); out[i] = acc / S; } return out; }
  function mcp(m, i, k) { var o = (i * 17 + k) * 3; return [+m.d[o] || 0, +m.d[o + 1] || 0, +m.d[o + 2] || 0]; }
  function feetFix(c) {
    var m = c && c.mocap, R = c && c.root; if (!ST.on || !ST.feet || !m || !m.d || !R || !R.x || !R.z || m.v119f || !(m.n > 4) || !window.MM108 || !window.MM108.slide) return null;
    var n = m.n, fps = m.fps || 30; if (R.x.length < n || R.z.length < n) return null;
    var before = window.MM108.slide(m, R), x0 = R.x.slice(), z0 = R.z.slice();
    var foot = function (i, s) { var a = mcp(m, i, 13 + s), t = mcp(m, i, 15 + s); return [(a[0] + t[0]) / 2, Math.max(a[1], t[1]), (a[2] + t[2]) / 2]; };
    var air = function (i) { return (+R.y[i] || 0) > 0.03; };
    var nx = [R.x[0]], nz = [R.z[0]], cur = foot(0, 0)[1] >= foot(0, 1)[1] ? 0 : 1;
    for (var i = 1; i < n; i++) {
      var L0 = foot(i, 0), R0 = foot(i, 1); if (cur === 0 && R0[1] > L0[1] + 0.02) cur = 1; else if (cur === 1 && L0[1] > R0[1] + 0.02) cur = 0;
      if (R.y && (air(i) || air(i - 1))) { nx.push(nx[i - 1] + R.x[i] - R.x[i - 1]); nz.push(nz[i - 1] + R.z[i] - R.z[i - 1]); continue; }
      var a = foot(i, cur), b = foot(i - 1, cur); nx.push(nx[i - 1] - (a[0] - b[0])); nz.push(nz[i - 1] + (a[2] - b[2]));
    }
    var sig = 2 * fps, dx = gaussL(R.x.map(function (v, i) { return v - nx[i]; }), sig, true), dz = gaussL(R.z.map(function (v, i) { return v - nz[i]; }), sig, true);
    nx = gaussL(nx, 0.04 * fps); nz = gaussL(nz, 0.06 * fps);
    for (i = 0; i < n; i++) { R.x[i] = r3(nx[i] + dx[i]); R.z[i] = r3(nz[i] + dz[i]); }
    var after = window.MM108.slide(m, R);
    if (!(after < before)) { R.x = x0; R.z = z0; after = before; } // never worse than v118
    m.v119f = 1; return { before: +before.toFixed(4), after: +after.toFixed(4) };
  }
  var stat = { turn: null, feet: null, err: null };
  function onMade(made, an) {
    (made || []).forEach(function (c, i) {
      var tr = an && an.tracks && an.tracks[i]; if (!tr || !tr._raw) return;
      try { stat.turn = turnFix(c); } catch (e) { stat.err = String(e && e.message || e); }
      try { stat.feet = feetFix(c); } catch (e) { stat.err = String(e && e.message || e); }
    });
  }
  function hook() {
    var M7 = window.MM107; if (!M7 || !M7.onMade || !M7.__v118 || M7.__v119) return !!(M7 && M7.__v119); // after v118's lift
    var om = M7.onMade; M7.onMade = function (made, an) { var r = om.apply(this, arguments); onMade(made, an); return r; }; M7.__v119 = 1; return true;
  }
  function hairOn() { var M5 = window.MM115; if (!M5 || !M5.ST) return false; if (ST.on && ST.hairDamp > 0) M5.ST.hairDamp = ST.hairDamp; return true; }

  /* ================= 3. fast export: the original read in order, not seeked per frame ================= */
  var SEQ = null, xs = { runs: 0, frames: 0, hits: 0, fallbacks: 0, restarts: 0, caught: 0, kept: 0, errMax: 0, errSum: 0, waitMs: 0, broken: 0, rate: 0 };
  function exporting() { var h = H(); return !!(h && h.S && h.S.hq); }
  function closeSeq() {
    var R = SEQ; SEQ = null; if (!R) return;
    R.dead = true; clearInterval(R.iv); R.fr.forEach(function (f) { try { f.bm.close(); } catch (e) {} }); R.fr.length = 0;
    try { R.el.pause(); } catch (e) {} try { R.el.removeAttribute("src"); R.el.load(); } catch (e) {} if (R.url) try { URL.revokeObjectURL(R.url); } catch (e) {}
  }
  function blobOf(id) { var M5 = window.MM115; return M5 && M5.idbGet ? M5.idbGet(id).then(function (r) { return r && (r.blob || r); }) : Promise.resolve(null); }
  function openSeq(id) {
    var R = { id: id, el: document.createElement("video"), url: null, fr: [], bytes: 0, ready: false, dead: false, broken: false, lastVt: -1, head: -1, fd: 1 / 60, last: 0, wants: [], size: null, playing: false, rate: ST.seqRate, gaps: 0, pres: -1, step: 1 / 30, cbOn: false, retries: 0 };
    var el = R.el; el.muted = true; el.defaultMuted = true; el.playsInline = true; el.preload = "auto"; el.setAttribute("playsinline", "");
    R.p = blobOf(id).then(function (b) {
      if (!b || R.dead) { R.broken = true; return; }
      R.url = URL.createObjectURL(b); el.src = R.url;
      return new Promise(function (ok) { var to = setTimeout(function () { R.broken = true; ok(); }, 8000); el.addEventListener("loadeddata", function () { clearTimeout(to); R.ready = true; ok(); }, { once: true }); el.addEventListener("error", function () { clearTimeout(to); R.broken = true; ok(); }, { once: true }); });
    });
    // "pump": the hidden video plays ONLY while the export waits for a frame (the main thread is free then, so every frame the
    // video shows is caught); it pauses as soon as the frame is there, so nothing is skipped while the export draws / encodes
    var cb = function (now, meta) {
      R.cbOn = false; if (R.dead) return; R.last = performance.now();
      var mt = meta && meta.mediaTime != null ? meta.mediaTime : el.currentTime, pf = meta && meta.presentedFrames;
      if (R.playing && R.pres >= 0 && pf != null && pf - R.pres > 1) R.gaps++; R.pres = pf != null ? pf : R.pres;
      if (R.head >= 0 && mt > R.head && mt - R.head < 0.2) R.fd = R.fd * 0.8 + (mt - R.head) * 0.2;
      xs.caught++;
      if ((R.lastVt < 0 || mt >= R.lastVt - R.fd * 1.5 - 0.003) && !R.fr.some(function (f) { return Math.abs(f.mt - mt) < 1e-4; })) {
        var sz = R.size, vw = el.videoWidth, vh = el.videoHeight, opt = sz && sz[0] < vw - 1 ? { resizeWidth: sz[0], resizeHeight: sz[1], resizeQuality: "high" } : undefined;
        var slot = { mt: mt, bm: null, w: opt ? sz[0] : vw, h: opt ? sz[1] : vh }; R.fr.push(slot); R.bytes += slot.w * slot.h * 4; xs.kept++;
        createImageBitmap(el, opt).then(function (bm) { if (R.dead) { bm.close(); return; } slot.bm = bm; R.kick(); }, function () { slot.bad = true; R.kick(); });
      }
      if (mt > R.head) R.head = mt;
      if (el.ended || mt >= (el.duration || 0) - 0.005) { R.ended = true; R.kick(); }
      flow(R);
    };
    R.cb = cb; R.listen = function () { if (!R.cbOn && !R.dead) { R.cbOn = true; el.requestVideoFrameCallback(cb); } };
    R.kick = function () { var w = R.wants.slice(); R.wants.length = 0; w.forEach(function (f) { f(); }); flow(R); };
    el.addEventListener("ended", function () { R.ended = true; R.kick(); });
    R.iv = setInterval(function () { if (R.dead || R.broken) return; if (R.playing && performance.now() - R.last > ST.seqWait) { R.broken = true; xs.broken++; try { el.pause(); } catch (e) {} R.playing = false; R.kick(); } }, 250);
    return R;
  }
  function flow(R) { // play while the export waits for a frame, pause otherwise (a pump stops at the first frame past the wanted time, so few frames are ever kept)
    var go = R.wants.length > 0 && !R.ended && !R.broken && R.started;
    if (!go && R.playing) { try { R.el.pause(); } catch (e) {} R.playing = false; }
    else if (go && !R.playing) { R.playing = true; R.last = performance.now(); R.listen(); var p = R.el.play(); if (p && p.catch) p.catch(function () { R.broken = true; R.playing = false; R.kick(); }); }
  }
  function startAt(R, vt) {
    R.fr.forEach(function (f) { try { f.bm && f.bm.close(); } catch (e) {} }); R.fr.length = 0; R.bytes = 0; R.head = -1; R.ended = false; R.pres = -1; R.started = true; R.broken = false; xs.restarts++;
    var el = R.el; try { el.pause(); } catch (e) {} R.playing = false;
    return new Promise(function (ok) { var done = false, fin = function () { if (done) return; done = true; el.removeEventListener("seeked", fin); ok(); }; el.addEventListener("seeked", fin); setTimeout(fin, 3000); R.listen(); try { el.currentTime = Math.max(0, vt - 0.03); } catch (e) { fin(); } })
      .then(function () { try { el.playbackRate = R.rate; } catch (e) {} R.last = performance.now(); });
  }
  // the frame for video time vt: the latest caught frame at or before it, once a later one has come (or the video ended)
  function pick(R, vt) {
    var best = null, later = false; R.fr.forEach(function (f) { if (f.mt <= vt + 0.0015) { if (!best || f.mt > best.mt) best = f; } else later = true; });
    if (!best && later) { R.fr.forEach(function (f) { if (!best || f.mt < best.mt) best = f; }); if (best && best.mt - vt > R.fd * 0.6) best = null; } // vt before the first frame
    var settled = later || R.ended; return { f: best, settled: settled };
  }
  function prune(R) { var keep = []; R.fr.forEach(function (f) { if (f.mt < R.lastVt - 0.12) { if (f.bm) try { f.bm.close(); } catch (e) {} R.bytes -= f.w * f.h * 4; } else keep.push(f); }); R.fr = keep; }
  var CUR = null; // {id, vt, bm, w, h, t} the frame the export draws now (MM115 drawVideo asks exFrame)
  function prepSeq(t, base) {
    var M5 = window.MM115; if (!M5 || !exporting() || !ST.on || !ST.seq || window.__v119Seq === 0 || !window.HTMLVideoElement || !HTMLVideoElement.prototype.requestVideoFrameCallback || typeof createImageBitmap !== "function") { CUR = null; return base(t); }
    var w = M5.exMode && M5.exMode(); if (w !== "split" && w !== "both") { CUR = null; return base(t); }
    var c = M5.srcAt(t); if (!c || !c.vsrc) { CUR = null; return base(t); }
    var id = c.vsrc.id, vt = M5.vtime(c, t);
    if (!SEQ || SEQ.id !== id) { closeSeq(); SEQ = openSeq(id); xs.runs++; }
    var R = SEQ, t0 = performance.now();
    var fall = function () { CUR = null; xs.fallbacks++; return base(t); };
    return R.p.then(function () {
      if (!R.ready) return fall();
      if (R.broken) { if (R.retries >= 2) return fall(); R.retries++; R.started = false; } // a stalled reader starts again at this frame (twice at most)
      var dur = R.el.duration || 1e9; vt = Math.min(vt, dur - 0.02);
      if (R.lastVt >= 0 && vt > R.lastVt) R.step = clamp(vt - R.lastVt, 1 / 240, 0.5);
      var restart = !R.started || vt < R.lastVt - 0.0005 || vt > R.head + 1.0 || (R.head >= 0 && vt < R.fr.reduce(function (a, f) { return Math.min(a, f.mt); }, 1e9) - R.fd);
      R.lastVt = vt; prune(R);
      return (restart ? startAt(R, vt) : Promise.resolve()).then(function () {
        return new Promise(function (ok0) {
          var done = false, ok = function (v) { if (!done) { done = true; clearTimeout(to); ok0(v); } }, to = setTimeout(function () { R.wants.length = 0; flow(R); ok(null); }, ST.seqWait * 3); // never hangs: the exact seek takes over
          (function look() { if (done) return;
            if (R.dead || R.broken) return ok(null);
            var P = pick(R, vt);
            if (P.settled && P.f && P.f.bm) return ok(P.f);
            if (P.settled && (!P.f || P.f.bad)) return ok(null);
            R.wants.push(look); flow(R);
          })();
        });
      }).then(function (f) {
        xs.waitMs += performance.now() - t0;
        var err = f ? Math.abs(vt - f.mt) : 1;
        // a frame further off than one frame of the video (a skipped frame) → the exact seek for this one
        if (!f || err > Math.max(R.fd * 1.5, 0.02)) return fall();
        xs.frames++; xs.hits++; xs.errSum += err; if (err > xs.errMax) xs.errMax = err; xs.rate = R.rate;
        if (R.gaps > 6 && R.rate > 1) { R.rate = 1; try { R.el.playbackRate = 1; } catch (e) {} } // a phone that skips frames at 1.5x: real time
        CUR = { id: id, vt: vt, img: f.bm, w: f.w, h: f.h, t: f.mt, vw: R.el.videoWidth, vh: R.el.videoHeight };
      });
    });
  }
  // MM115 drawVideo (export only): the caught frame for this export frame (null = draw the seeked <video> as before);
  // dw / dh = the size the picture is drawn at, the next caught frames are made that size
  function exFrame(id, vt, dw, dh) {
    if (!CUR || CUR.id !== id || Math.abs(CUR.vt - vt) > 0.0005 || !exporting()) return null;
    if (SEQ && dw > 0 && dh > 0) { var k = Math.min(1, Math.min(dw / CUR.vw, dh / CUR.vh) * 1.02); var s = [Math.max(2, Math.round(CUR.vw * k)), Math.max(2, Math.round(CUR.vh * k))]; if (!SEQ.size || SEQ.size[0] !== s[0]) SEQ.size = s; }
    return CUR;
  }
  function wrapPrep() {
    var M5 = window.MM115; if (!M5 || !M5.prep || !M5.__v118) return false; if (M5.__v119) return true;
    var base = M5.prep; M5.prep = function (t) { var self = this; return prepSeq(t, function (tt) { return base.call(self, tt); }); }; M5.__v119 = 1;
    // the export ended (or stopped): the hidden reader goes
    setInterval(function () { if (!exporting()) { if (SEQ) { closeSeq(); CUR = null; } VF.cpu = VF.cx = null; } }, 500);
    return true;
  }
  function exStat() { var o = {}; for (var k in xs) o[k] = xs[k]; o.errMean = xs.hits ? +(xs.errSum / xs.hits).toFixed(4) : null; o.errMax = +xs.errMax.toFixed(4); o.waitMs = Math.round(xs.waitMs); return o; }
  function exReset() { for (var k in xs) xs[k] = 0; }


  /* ================= 4. fast 4K / 1440p export: the faster way to hand a frame to the encoder, chosen on this phone ================= */
  // The export canvas goes to the encoder as a VideoFrame. Made straight from the canvas, the encoder converts the canvas's
  // GPU picture itself; on some devices (the headless software GPU: ~2.5 s a 4K frame) that is far slower than reading the
  // pixels once (getImageData) and giving the encoder plain RGBA. Which one is faster depends on the phone's GPU + encoder,
  // so a big export (≥ 1440p) times both on its first frames (frames 1-4 straight, 5-8 RGBA, the frame period = everything
  // the export does for one frame) and keeps the faster one for the rest. Smaller exports keep the straight way (as before).
  var VF = { mode: "canvas", pick: null, per: { canvas: [], rgba: [] }, last: 0, n: 0, big: false, frames: { canvas: 0, rgba: 0 } };
  function vfReset(big) { if (!big) { VF.cpu = VF.cx = null; } VF.mode = "canvas"; VF.pick = null; VF.per = { canvas: [], rgba: [] }; VF.last = 0; VF.n = 0; VF.big = !!big; VF.frames = { canvas: 0, rgba: 0 }; }
  function meanA(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : Infinity; }
  // i = the export frame number, main = the first canvas of this frame (the 2nd file of "2 separate files" follows its choice)
  function vframe(cv, init, i, main) {
    if (main) {
      if (i === 0) vfReset(cv.width * cv.height >= 2560 * 1440 && ST.on && ST.vfPick && window.__v119VfPick !== 0);
      var now = performance.now();
      if (VF.big && VF.pick == null && i > 0 && VF.last) { var w = i <= 4 ? "canvas" : i <= 8 ? "rgba" : null; if (w && i > 1 && i !== 5) VF.per[w].push(now - VF.last); }
      VF.last = now;
      if (VF.big && VF.pick == null) { if (i >= 4 && i < 8) VF.mode = "rgba"; else if (i >= 8) { VF.pick = meanA(VF.per.rgba) < meanA(VF.per.canvas) * 0.9 ? "rgba" : "canvas"; VF.mode = VF.pick; } }
      if (window.__v119VfForce) VF.mode = window.__v119VfForce; // tests
    }
    if (VF.mode === "rgba") {
      try { // one reused CPU canvas (willReadFrequently): the picture is read back once into it, then its pixels go out as RGBA
        if (!VF.cpu || VF.cpu.width !== cv.width || VF.cpu.height !== cv.height) { VF.cpu = document.createElement("canvas"); VF.cpu.width = cv.width; VF.cpu.height = cv.height; VF.cx = VF.cpu.getContext("2d", { willReadFrequently: true }); }
        VF.cx.clearRect(0, 0, cv.width, cv.height); VF.cx.drawImage(cv, 0, 0); var d = VF.cx.getImageData(0, 0, cv.width, cv.height); VF.frames.rgba++;
        return new VideoFrame(d.data, { format: "RGBA", codedWidth: cv.width, codedHeight: cv.height, timestamp: init.timestamp, duration: init.duration }); } catch (e) { VF.mode = VF.pick = "canvas"; }
    }
    VF.frames.canvas++; return new VideoFrame(cv, init);
  }
  function vfStat() { return { mode: VF.mode, pick: VF.pick, big: VF.big, canvasMs: isFinite(meanA(VF.per.canvas)) ? Math.round(meanA(VF.per.canvas)) : null, rgbaMs: isFinite(meanA(VF.per.rgba)) ? Math.round(meanA(VF.per.rgba)) : null, frames: VF.frames }; }

  /* ================= 1. her look in 2D (index.html drawPerson) ================= */
  ST.pants2d = [0.98, 1.05, 1.22]; // half-widths (× the leg width) at the hip, the knee, the ankle: full, wide, a little wider down
  // a baggy trouser leg: one filled shape hip → knee → ankle with round joins (not a thin stroke that hugs the leg)
  function leg2d(ctx, fx, hip, j, legW, col) {
    if (!j) return; var W = ST.pants2d, P = [[fx, hip, legW * W[0]], [j.kx, j.ky, legW * W[1]], [j.ax, j.ay, legW * W[2]]];
    ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = Math.max(1, legW * 0.06);
    for (var k = 0; k < 2; k++) { var a = P[k], b = P[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6, nx = -dy / l, ny = dx / l;
      ctx.beginPath(); ctx.moveTo(a[0] + nx * a[2], a[1] + ny * a[2]); ctx.lineTo(b[0] + nx * b[2], b[1] + ny * b[2]); ctx.lineTo(b[0] - nx * b[2], b[1] - ny * b[2]); ctx.lineTo(a[0] - nx * a[2], a[1] - ny * a[2]); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill(); }
    // folds: a soft crease down the leg + the gathered hem over the shoe
    ctx.beginPath(); ctx.moveTo(P[1][0], P[1][1]); ctx.lineTo(P[2][0] + (P[2][0] - P[1][0]) * 0.02, P[2][1] - legW * 0.3); ctx.stroke();
    ctx.restore();
  }
  // the big hood: a puffy hood round the neck / behind the head (drawn before the head), pink drawstrings down the chest
  function hood2d(ctx, q) {
    var R = q.R, x = q.x, sy = q.sy, len = (q.hip - sy) * 0.5, c = q.col;
    ctx.save(); ctx.fillStyle = c;
    if (q.back) { ctx.beginPath(); ctx.ellipse(x, sy + q.h * 0.02, q.sw * 0.34, q.h * 0.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(x, sy + q.h * 0.028, q.sw * 0.2, q.h * 0.026, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
    ctx.beginPath(); ctx.ellipse(q.hx, q.hy + R * 1.0, R * 1.3, R * 0.62, 0, 0, Math.PI * 2); ctx.fill(); // the hood lying round the neck
    ctx.fillStyle = "rgba(0,0,0,0.13)"; ctx.beginPath(); ctx.ellipse(q.hx, q.hy + R * 1.08, R * 0.8, R * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    if (!q.side) { ctx.strokeStyle = q.str; ctx.lineCap = "round"; ctx.lineWidth = Math.max(1.5, q.h * 0.006);
      [-1, 1].forEach(function (sd) { var x0 = x + sd * q.sw * 0.08, y0 = sy + q.h * 0.012; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + sd * q.sw * 0.015, y0 + len * 0.5, x0 + sd * q.sw * 0.01, y0 + len); ctx.stroke();
        ctx.fillStyle = "#f8bbd0"; ctx.fillRect(x0 + sd * q.sw * 0.01 - q.h * 0.005, y0 + len - q.h * 0.002, q.h * 0.01, q.h * 0.016); }); }
    ctx.restore();
  }

  function boot() { var a = hook(), b = wrapPrep(), c = hairOn(); if (!a || !b || !c) setTimeout(boot, 200); }
  window.MM119 = { ST: ST, turnFix: turnFix, feetFix: feetFix, yawStat: yawStat, yawTrack: yawTrack, backView: backView, pairs: pairs, onMade: onMade,
    stat: function () { return stat; }, leg2d: leg2d, hood2d: hood2d, exFrame: exFrame, exStat: exStat, exReset: exReset, closeSeq: closeSeq, vframe: vframe, vfStat: vfStat };
  boot();
})();
