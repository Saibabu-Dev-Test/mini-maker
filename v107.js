/* v107 · animation editing on top of v106 (window.MM107)
   1. ◆ Key button (timeline toolbar + Body pose box): adds / updates a keyframe at the playhead on the selected character
      or object (every channel it has, at its value right now), one undo step.
   2. 🦴 Body pose sliders (character box): head turn, head tilt, body lean, left / right arm, left / right leg. Each slider
      writes a key at the playhead (pro.js keys in c.kf, channels PCH, eased "io" between keys) = an offset in degrees added on
      top of the action / the video moves, in 2D (pose2d, after the video moves) and 3D (pose3d, called by mm3d after mocapLayer).
   3. Video → Animation moves in PARTS: every detected move (punch / kick / jump / spin / run / fall, + "Move" = a stretch of
      fast body motion) is a coloured part on the character's bar (c.segs). Tap = popup: trim start / end, move (drag the part or
      the Move slider), replace (Idle = no move there, or a copy of another part), delete, restore all. The edit is BAKED into the
      same data the player reads (c.mocap / c.root / c.fcap / c.acts2) from the untouched original (c.v2src), so preview = export.
      Gaps left by a moved / deleted part are bridged with an eased blend of the poses either side (no jump).
   4. Smooth moves: the reader samples at 15 fps (vid2anim v107); the poses are made smooth at 30 fps (Catmull-Rom, MM107.up) and
      filtered with a zero-phase Savitzky-Golay pass (window 7 = Normal, + a window-9 pass = Strong, keeps punch peaks) on top of v104's One Euro.
      Smooth: Off / Normal / Strong per character (c.v2sm). MM107.jitter() = mean |2nd difference| (test metric).
   5. 🎤 Lipsync from audio: an audio / video file (added as a music track at the playhead so it plays + exports) or a music
      track already on the timeline → envelope at 30 fps (RMS, zero crossings, low band) → mouth shapes (closed M/B/P on silence,
      wide E/S on hiss, round O/U on low sounds, open A by loudness) → c.lips {ta (timeline start), fps, o[], r[]}; charAt sets
      pp.lip from it (2D cartoon mouth, 3D face, photo / cartoon face, export) = a pure function of time.
   6. 🙂 Cartoon face: an original drawn face (Big eyes / Round / Bold comic, skin + hair colours of the character) made as a
      face image in the v106 face layout, so the v106 face pipeline animates it (blinks, jaw / lipsync, smile, brows) on the 2D
      figure, the 3D head patch and in the export. Not a real person's face (no face swap).
   7. Popups open ABOVE the Pro studio when it is open (the v101 ◆ popup was behind it: z 4800 inside .x-app < .mm-st z 9000). */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function P() { return window.HSpro || {}; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
  function edit() { try { H().editStart(); } catch (e) {} }
  function commit() { try { document.dispatchEvent(new Event("change")); } catch (e) {} try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {} }
  function redraw() { try { var m = window.HS3D && window.HS3D.mod && window.HS3D.mod(); if (m && m.invalidate) m.invalidate(); } catch (e) {} try { H().drawNow(); } catch (e) {} }
  function selChar() { var s = window.HSlayers && window.HSlayers.sel(); return s && s.kind === "char" ? s.ref : null; }
  // where a popup goes: inside the Pro studio when it is open (above it), else inside the app box (turns with it)
  function host() { return window.MMSTUDIO && window.MMSTUDIO.isOpen() && $("mmstudio") ? $("mmstudio") : document.querySelector(".x-app") || document.body; }

  /* ---------- 2. body pose channels (degrees, offsets) ---------- */
  var PCH = {
    pHT: { n: "Head turn", min: -80, max: 80, st: 1, d: 0, u: "°" },
    pHN: { n: "Head tilt", min: -40, max: 40, st: 1, d: 0, u: "°" },
    pTL: { n: "Body lean", min: -45, max: 45, st: 1, d: 0, u: "°" },
    pAL: { n: "Left arm", min: -60, max: 170, st: 1, d: 0, u: "°" },
    pAR: { n: "Right arm", min: -60, max: 170, st: 1, d: 0, u: "°" },
    pLL: { n: "Left leg", min: -30, max: 90, st: 1, d: 0, u: "°" },
    pLR: { n: "Right leg", min: -30, max: 90, st: 1, d: 0, u: "°" }
  };
  var D2R = Math.PI / 180;
  function poseAt(c, lt) {
    var kf = c && c.kf; if (!kf) return null; var o = null, sm = P().sample;
    if (!sm) return null;
    for (var k in PCH) if (kf[k] && kf[k].length) { var v = sm(kf[k], lt, 0); if (v) { o = o || {}; o[k] = v; } }
    return o;
  }
  // 2D: after charAt + the video moves (index.html draw loop). Character's left arm = the screen-right arm in the front view.
  function pose2d(c, t, cs) {
    if (!cs || !cs.pp) return null; var q = poseAt(c, t - (+c.a || 0)); if (!q) return null;
    var pp = Object.assign({}, cs.pp), g = function (k) { return (q[k] || 0) * D2R; };
    if (q.pHT) pp.turn = (pp.turn || 0) + q.pHT;
    if (q.pHN) pp.tilt = (pp.tilt || 0) + q.pHN;
    if (q.pTL) pp.lean = (pp.lean || 0) + g("pTL");
    if (q.pAL) pp.aR = (pp.aR || 0) - g("pAL");
    if (q.pAR) pp.aL = (pp.aL || 0) + g("pAR");
    if (q.pLL) pp.lR = (pp.lR || 0) - g("pLL") * 0.6;
    if (q.pLR) pp.lL = (pp.lL || 0) + g("pLR") * 0.6;
    if (q.pLL || q.pLR) pp.gait = false;
    return Object.assign({}, cs, { pp: pp });
  }
  // 3D: mm3d pose() calls this after mocapLayer with its own turn() + axes (character space: +x its left, +y up, +z forward)
  function pose3d(it, c, lt, turn, X, Y, Z) {
    var q = poseAt(c, lt); if (!q) return;
    if (q.pTL) turn(it, "spine_01", Z, -q.pTL * D2R);
    if (q.pHT) turn(it, "Head", Y, q.pHT * D2R);
    if (q.pHN) turn(it, "Head", Z, -q.pHN * D2R);
    if (q.pAL) turn(it, "upperarm_l", Z, q.pAL * D2R);
    if (q.pAR) turn(it, "upperarm_r", Z, -q.pAR * D2R);
    if (q.pLL) turn(it, "thigh_l", X, -q.pLL * D2R);
    if (q.pLR) turn(it, "thigh_r", X, -q.pLR * D2R);
  }

  /* ---------- 1. ◆ Key at the playhead ---------- */
  function keyNow(ref) {
    ref = ref || (window.HSlayers && window.HSlayers.sel() && window.HSlayers.sel().ref);
    var p = P(), h = H(); if (!ref || !p.setKey || !h) { toast("Select a character or object first, then ◆ Key"); return null; }
    var lt = clamp((+h.S.time || 0) - (+ref.a || 0), 0, Math.max(0, (+ref.b || 0) - (+ref.a || 0)));
    lt = +lt.toFixed(3);
    if (!ref.kf || typeof ref.kf !== "object") ref.kf = {};
    var chs = Object.assign({}, p.CH || {}), isC = !!ref.o; if (isC) for (var k in PCH) if (ref.kf[k] && ref.kf[k].length) chs[k] = PCH[k];
    var had = (p.allTimes ? p.allTimes(ref.kf) : []).some(function (x) { return Math.abs(x - lt) < 1 / 30; });
    edit();
    Object.keys(chs).forEach(function (c) { var d = chs[c].d; p.setKey(ref.kf, c, lt, p.sample(ref.kf[c], lt, d)); });
    commit(); try { window.MMKeys && window.MMKeys.refresh(); } catch (e) {} redraw();
    toast("◆ Key " + (had ? "updated" : "added") + " at " + ((+ref.a || 0) + lt).toFixed(2) + " s");
    return lt;
  }
  function setPose(c, ch, v) {
    var p = P(), h = H(); if (!c || !p.setKey) return;
    var lt = +clamp((+h.S.time || 0) - (+c.a || 0), 0, Math.max(0, c.b - c.a)).toFixed(3);
    if (!c.kf || typeof c.kf !== "object") c.kf = {};
    p.setKey(c.kf, ch, lt, clamp(+v, PCH[ch].min, PCH[ch].max));
    try { window.MMKeys && window.MMKeys.refresh(); } catch (e) {} redraw();
  }

  /* ---------- 4. smoothing ---------- */
  var SG = { 5: [-3, 12, 17, 12, -3], 7: [-2, 3, 6, 7, 6, 3, -2], 9: [-21, 14, 39, 54, 59, 54, 39, 14, -21] };
  function sgPass(a, stride, n, win) {
    var cf = SG[win]; if (!cf || n < win) return a; var h = (win - 1) / 2, sum = cf.reduce(function (x, y) { return x + y; }, 0), out = a.slice();
    for (var s = 0; s < stride; s++) for (var i = 0; i < n; i++) {
      var acc = 0; for (var k = -h; k <= h; k++) { var j = clamp(i + k, 0, n - 1); acc += cf[k + h] * a[j * stride + s]; }
      out[i * stride + s] = r3(acc / sum);
    }
    return out;
  }
  function jitter(a, stride, n) {
    var s = 0, m = 0; for (var c = 0; c < stride; c++) for (var i = 1; i < n - 1; i++) { s += Math.abs(a[(i + 1) * stride + c] - 2 * a[i * stride + c] + a[(i - 1) * stride + c]); m++; }
    return m ? s / m : 0;
  }
  // Catmull-Rom resample of a strided series from n frames to n2 frames
  function upArr(a, stride, n, n2, round) {
    if (!a || n < 2) return a; var out = new Array(n2 * stride);
    for (var i = 0; i < n2; i++) {
      var f = i * (n - 1) / Math.max(1, n2 - 1), j = Math.floor(f), u = f - j;
      var i0 = clamp(j - 1, 0, n - 1), i1 = clamp(j, 0, n - 1), i2 = clamp(j + 1, 0, n - 1), i3 = clamp(j + 2, 0, n - 1);
      for (var s = 0; s < stride; s++) {
        var p0 = +a[i0 * stride + s] || 0, p1 = +a[i1 * stride + s] || 0, p2 = +a[i2 * stride + s] || 0, p3 = +a[i3 * stride + s] || 0;
        var v = 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
        out[i * stride + s] = round ? Math.round(v) : r3(v);
      }
    }
    return out;
  }
  var FC = ["jaw", "bl", "br", "sm", "bu", "bd", "pk", "lx", "ly", "hy", "hp", "hr"]; // v109: + eyes look, head turn / nod / tilt
  function up(tr, fps2) {
    var m = tr.mocap; if (!m || !(m.fps < 24)) return tr;
    fps2 = fps2 || 30; var n = m.n, n2 = Math.max(2, Math.round(n * fps2 / m.fps));
    m.d = upArr(m.d, 51, n, n2); m.n = n2; m.fps = fps2;
    var R = tr.root; if (R) { ["x", "z", "y"].forEach(function (k) { R[k] = upArr(R[k], 1, n, n2).map(function (v) { return k === "y" ? Math.max(0, v) : v; }); }); R.n = n2; R.fps = fps2; }
    var F = tr.fcap; if (F) { FC.forEach(function (k) { if (F[k]) F[k] = upArr(F[k], 1, n, n2, true).map(function (v) { return clamp(v, 0, 100); }); }); F.n = n2; F.fps = fps2; }
    tr.n = n2; return tr;
  }
  function smoothTrack(tr, win) {
    var m = tr.mocap; if (!m || !m.d) return;
    var j0 = jitter(m.d, 51, m.n); if (win) m.d = sgPass(m.d, 51, m.n, win); m.sm = win || 0;
    tr.jit = { before: +j0.toFixed(5), after: +jitter(m.d, 51, m.n).toFixed(5) };
  }

  /* ---------- 3. moves in parts ---------- */
  var KN = { punch: "Punch", kick: "Kick", jump: "Jump", spin: "Spin", run: "Run", fall: "Fall", move: "Move", idle: "Idle", walk: "Walk", stand: "Stand", sit: "Sit", wave: "Wave", dance: "Dance", turn: "Turn" };
  var KC = { punch: "#ff453a", kick: "#ff9f0a", jump: "#30d158", spin: "#64d2ff", run: "#bf5af2", fall: "#ac8e68", move: "#0a84ff", idle: "#8e8e93", walk: "#5e5ce6", stand: "#8e8e93", sit: "#a2845e", wave: "#ffd60a", dance: "#ff375f", turn: "#64d2ff" };
  var WIN = { punch: [0.35, 0.25], kick: [0.35, 0.3], jump: [0.7, 0.25], spin: [0.3, 0.4], run: [0.4, 0.6], fall: [0.5, 0.5] };
  function sid() { return "s" + Math.random().toString(36).slice(2, 8); }
  function derive(c) {
    var m = c.mocap; if (!m || !m.n || !m.d) return [];
    var fps = m.fps, n = m.n, dur = n / fps, out = [];
    (c.acts2 || []).forEach(function (a) {
      var w = WIN[a.kind] || [0.3, 0.3], s0 = clamp(a.t - w[0], 0, dur), s1 = clamp(a.t + w[1], 0, dur);
      var last = out[out.length - 1];
      if (last && last.k === a.kind && s0 <= last.o1 + 0.05) { last.o1 = last.s1 = r3(Math.max(last.o1, s1)); return; }
      if (s1 - s0 > 0.1) out.push({ id: sid(), k: a.kind, o0: r3(s0), o1: r3(s1), s0: r3(s0), s1: r3(s1), at: r3(s0) });
    });
    // fast body motion (wrists 7/8, ankles 13/14 of the 17 points) for ≥ 0.4 s outside the detected actions = "Move"
    var sp = [], d = m.d, KK = [7, 8, 13, 14];
    for (var i = 0; i < n; i++) { if (!i) { sp.push(0); continue; } var s = 0; KK.forEach(function (k) { var a = (i * 17 + k) * 3, b = ((i - 1) * 17 + k) * 3; s += Math.hypot(d[a] - d[b], d[a + 1] - d[b + 1], d[a + 2] - d[b + 2]) * fps; }); sp.push(s / KK.length); }
    var sm = sp.map(function (v, i) { var a = 0, k = 0; for (var j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) { a += sp[j]; k++; } return a / k; });
    var st = -1;
    for (i = 0; i <= n; i++) {
      var on = i < n && sm[i] > 0.8;
      if (on && st < 0) st = i;
      if (!on && st >= 0) {
        var a0 = st / fps, a1 = i / fps; st = -1;
        if (a1 - a0 < 0.4) continue;
        if (out.some(function (q) { return a0 < q.o1 && a1 > q.o0; })) continue;
        out.push({ id: sid(), k: "move", o0: r3(a0), o1: r3(a1), s0: r3(a0), s1: r3(a1), at: r3(a0) });
      }
    }
    out.sort(function (a, b) { return a.o0 - b.o0; });
    return out.slice(0, 40);
  }
  function snapSrc(c) {
    if (c.v2src) return c.v2src;
    var m = c.mocap, R = c.root, F = c.fcap;
    c.v2src = { fps: m.fps, n: m.n, d: m.d.slice(), root: R ? { x: R.x.slice(), z: R.z.slice(), y: R.y.slice() } : null, fcap: F ? FC.reduce(function (o, k) { if (F[k]) o[k] = F[k].slice(); return o; }, {}) : null, acts2: JSON.parse(JSON.stringify(c.acts2 || [])) };
    return c.v2src;
  }
  function bake(c) {
    var S0 = c.v2src; if (!S0) return;
    var fps = S0.fps, n = S0.n, segs = c.segs || [];
    var ch = [{ src: S0.d, st: 51, set: function (a) { c.mocap.d = a; } }];
    if (S0.root && c.root) { ch.push({ src: S0.root.x, st: 1, rel: 1, set: function (a) { c.root.x = a; } }); ch.push({ src: S0.root.z, st: 1, rel: 1, set: function (a) { c.root.z = a; } }); ch.push({ src: S0.root.y, st: 1, set: function (a) { c.root.y = a.map(function (v) { return Math.max(0, v); }); } }); }
    if (S0.fcap && c.fcap) FC.forEach(function (k) { if (S0.fcap[k]) ch.push({ src: S0.fcap[k], st: 1, int: 1, set: function (a) { c.fcap[k] = a; } }); });
    var fill = new Uint8Array(n); for (var i = 0; i < n; i++) fill[i] = 1;
    segs.forEach(function (s) { for (var f = Math.floor(s.o0 * fps + 1e-6); f <= Math.min(n - 1, Math.ceil(s.o1 * fps - 1e-6)); f++) if (f >= 0) fill[f] = 0; });
    var outs = ch.map(function (C) { return C.src.slice(); });
    var at = function (C, fs, s) { fs = clamp(fs, 0, n - 1); var j = Math.floor(fs), u = fs - j, k = Math.min(n - 1, j + 1); return (+C.src[j * C.st + s]) * (1 - u) + (+C.src[k * C.st + s]) * u; };
    var acts = [];
    S0.acts2.forEach(function (a) { if (!segs.some(function (s) { return a.t >= s.o0 && a.t <= s.o1; })) acts.push({ t: a.t, kind: a.kind, bone: a.bone }); });
    segs.forEach(function (s) {
      if (s.del) return; var len = s.s1 - s.s0; if (!(len > 0.02)) return;
      var f0 = Math.max(0, Math.floor(s.at * fps + 1e-6)), f1 = Math.min(n - 1, Math.ceil((s.at + len) * fps - 1e-6));
      for (var f = f0; f <= f1; f++) {
        var fs = (s.s0 + (f / fps - s.at)) * fps;
        ch.forEach(function (C, ci) { for (var q = 0; q < C.st; q++) { var v = at(C, fs, q); if (C.rel) v = v - at(C, s.s0 * fps, q) + at(C, s.at * fps, q); outs[ci][f * C.st + q] = C.int ? Math.round(v) : r3(v); } });
        fill[f] = 1;
      }
      S0.acts2.forEach(function (a) { if (a.t >= s.s0 && a.t <= s.s1) { var t = r3(a.t - s.s0 + s.at); if (t >= 0 && t <= n / fps) acts.push({ t: t, kind: a.kind, bone: a.bone }); } });
    });
    // bridge the empty frames: eased blend between the poses either side
    for (i = 0; i < n; i++) {
      if (fill[i]) continue; var j = i; while (j < n && !fill[j]) j++;
      var A = i - 1, B = j < n ? j : -1;
      for (var f = i; f < j; f++) {
        var u = A < 0 || B < 0 ? 0 : (f - A) / (B - A); u = u * u * (3 - 2 * u);
        ch.forEach(function (C, ci) { var o = outs[ci]; for (var q = 0; q < C.st; q++) { var a = A >= 0 ? o[A * C.st + q] : o[B * C.st + q], b = B >= 0 ? o[B * C.st + q] : a; var v = a + (b - a) * u; o[f * C.st + q] = C.int ? Math.round(v) : r3(v); } });
      }
      i = j - 1;
    }
    // the original already carries the import smoothing (Normal = window 7 at 30 fps); Strong adds a window-9 pass
    if (+c.v2sm === 9) outs[0] = sgPass(outs[0], 51, n, 9);
    ch.forEach(function (C, ci) { C.set(outs[ci]); });
    acts.sort(function (a, b) { return a.t - b.t; }); c.acts2 = acts;
  }
  function changedSegs(c) {
    snapSrc(c); bake(c); commit(); redraw(); drawSegs(true);
    try { window.MMV2A && window.MMV2A.marks(true); } catch (e) {}
  }
  function segAct(c, id, what, val) {
    var s = (c.segs || []).filter(function (x) { return x.id === id; })[0]; if (!s) return false;
    var dur = c.mocap.n / c.mocap.fps; edit();
    if (what === "del") s.del = 1;
    else if (what === "start") { var ns = clamp(+val, s.at - (s.s0 - 0), s.at + (s.s1 - s.s0) - 0.1); var dd = ns - s.at; s.s0 = r3(clamp(s.s0 + dd, 0, s.s1 - 0.1)); s.at = r3(s.at + dd); }
    else if (what === "end") { s.s1 = r3(clamp(s.s0 + (+val - s.at), s.s0 + 0.1, dur)); }
    else if (what === "move") { s.at = r3(clamp(+val, 0, Math.max(0, dur - (s.s1 - s.s0)))); }
    else if (what === "rep") {
      if (val === "idle") { s.del = 1; s.rk = "idle"; }
      else { var o = c.segs.filter(function (x) { return x.id === val; })[0]; if (o) { s.del = 0; s.rk = o.rk || o.k; var len = s.s1 - s.s0; s.s0 = o.o0; s.s1 = o.o1; s.k2 = o.k; void len; } }
    }
    else if (what === "restore") { c.segs.forEach(function (x) { x.s0 = x.o0; x.s1 = x.o1; x.at = x.o0; x.del = 0; delete x.rk; delete x.k2; }); }
    changedSegs(c); return true;
  }
  function css() {
    if ($("mm-v107")) return;
    var s = document.createElement("style"); s.id = "mm-v107";
    s.textContent = ".mm7sl{position:absolute;top:6px;font-size:8px;line-height:9px;color:#fff;text-shadow:0 0 2px #000,0 0 2px #000;pointer-events:none;overflow:hidden;white-space:nowrap;z-index:2;padding-left:1px}" + ".mm7sg{position:absolute;top:0;height:6px;border-radius:3px;opacity:.95;z-index:2;padding:0;border:0;cursor:pointer;touch-action:none;box-sizing:border-box}.mm7sg::after{content:'';position:absolute;left:0;right:0;top:-4px;bottom:-8px}.mm7sg.is-del{opacity:.35;background-image:repeating-linear-gradient(45deg,transparent 0 3px,rgba(0,0,0,.6) 3px 5px)!important}.mm7sg.is-sel{box-shadow:0 0 0 2px #ffd60a}" +
      ".mm7pop{position:fixed;z-index:9600;background:#1c1d26;color:#fff;border-radius:12px;padding:8px 10px;box-shadow:0 6px 24px rgba(0,0,0,.5);width:260px;max-width:92%;font-size:12px;display:flex;flex-direction:column;gap:6px}" +
      ".mm7pop .mm7hd{display:flex;align-items:center;gap:6px}.mm7pop .mm7hd b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mm7pop label{display:grid;grid-template-columns:58px 1fr 44px;align-items:center;gap:6px;margin:0}.mm7pop input[type=range]{width:100%;min-height:22px;touch-action:none}.mm7pop select{min-height:26px;font-size:12px;width:100%}.mm7pop .mm7row{display:flex;gap:6px;flex-wrap:wrap}" +
      ".mm-st #mmkpop{z-index:9600}#exsize{white-space:normal}" +
      "#mm7box details{margin:4px 0}#mm7box summary{font-size:12px;font-weight:600;cursor:pointer;padding:2px 0}#mm7box .x-slider{margin:0}#mm7box .mm7row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}";
    document.head.appendChild(s);
  }
  var segSig = "", pop = null, popC = null, popId = null, sdrag = null;
  function drawSegs(force) {
    var box = $("tllayers"); if (!box) return;
    var sg = []; (window.chars || []).forEach(function (c) { if (c.segs && c.segs.length) sg.push(c.uid + ":" + c.a + ":" + c.b + ":" + JSON.stringify(c.segs)); });
    sg.push(box.querySelectorAll(".x-lbar").length, box.querySelectorAll(".mm7sg").length, popId || "");
    var k = sg.join("|"); if (!force && k === segSig) return;
    css();
    Array.prototype.forEach.call(box.querySelectorAll(".mm7sg"), function (x) { if (!sdrag || x !== sdrag.el) x.remove(); });
    Array.prototype.forEach.call(box.querySelectorAll(".mm7sl"), function (x) { x.remove(); });
    Array.prototype.forEach.call(box.querySelectorAll(".x-lbar"), function (b) {
      var c = b._it && b._it.ref; if (!c || !c.segs || !c.segs.length || !c.mocap) return;
      var span = Math.max(0.1, (+c.b || 0) - (+c.a || 0)), off = +c.mocap.a || 0;
      c.segs.forEach(function (s) {
        var a = off + (s.del ? s.o0 : s.at), len = s.del ? s.o1 - s.o0 : s.s1 - s.s0; if (a > span) return;
        var d = document.createElement("button"); d.type = "button"; d.className = "mm7sg" + (s.del ? " is-del" : "") + (s.id === popId ? " is-sel" : ""); d.tabIndex = -1;
        d.style.left = (a / span * 100).toFixed(2) + "%"; d.style.width = Math.max(0.6, len / span * 100).toFixed(2) + "%"; d.style.background = KC[s.k2 || s.k] || "#0a84ff";
        d.dataset.sid = s.id; d.setAttribute("aria-label", (c.name || "Person") + " · " + (KN[s.rk || s.k2 || s.k] || s.k) + " part " + (+c.a + a).toFixed(2) + " s");
        d._seg = { c: c, s: s }; wireSeg(d); b.appendChild(d); d.title = KN[s.rk || s.k2 || s.k] || s.k;
        // v108: the part's action name under its strip (Walk / Jump / …)
        var lb = document.createElement("span"); lb.className = "mm7sl"; lb.textContent = KN[s.rk || s.k2 || s.k] || s.k; lb.style.left = d.style.left; lb.style.maxWidth = d.style.width; b.appendChild(lb);
      });
    });
    segSig = k;
  }
  function wireSeg(d) {
    d.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button > 0) return; e.preventDefault(); e.stopPropagation();
      var h = H(), p = h.lpt ? h.lpt(e) : { x: e.clientX }; sdrag = { el: d, id: e.pointerId, x: p.x, at0: d._seg.s.at, moved: false };
      try { d.setPointerCapture(e.pointerId); } catch (er) {}
    });
    d.addEventListener("pointermove", function (e) {
      if (!sdrag || sdrag.el !== d || e.pointerId !== sdrag.id) return; e.preventDefault(); e.stopPropagation();
      var h = H(), p = h.lpt ? h.lpt(e) : { x: e.clientX }, dx = p.x - sdrag.x; if (!sdrag.moved && Math.abs(dx) < 6) return;
      var s = d._seg.s, c = d._seg.c; if (s.del) return;
      if (!sdrag.moved) { sdrag.moved = true; edit(); }
      var dur = c.mocap.n / c.mocap.fps; s.at = r3(clamp(sdrag.at0 + dx / h.pps(), 0, Math.max(0, dur - (s.s1 - s.s0))));
      var span = Math.max(0.1, c.b - c.a); d.style.left = (((+c.mocap.a || 0) + s.at) / span * 100).toFixed(2) + "%";
    });
    var end = function (e) {
      if (!sdrag || sdrag.el !== d || e.pointerId !== sdrag.id) return; e.stopPropagation();
      var g = sdrag; sdrag = null;
      if (g.moved) { changedSegs(d._seg.c); toast("Part moved to " + (+d._seg.c.a + d._seg.s.at).toFixed(2) + " s"); }
      else if (e.type === "pointerup") openSeg(d._seg.c, d._seg.s.id);
    };
    d.addEventListener("pointerup", end); d.addEventListener("pointercancel", end);
    d.addEventListener("click", function (e) { e.stopPropagation(); e.preventDefault(); });
  }
  function closeSeg() { if (pop) pop.remove(); pop = null; popC = null; popId = null; drawSegs(true); }
  function openSeg(c, id) {
    css(); var s = (c.segs || []).filter(function (x) { return x.id === id; })[0]; if (!s) return null;
    if (pop) pop.remove(); popC = c; popId = id;
    pop = document.createElement("div"); pop.className = "mm7pop"; pop.id = "mm7seg"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Move part");
    pop.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    host().appendChild(pop); fillSeg(); placeSeg(); drawSegs(true); return pop;
  }
  function fillSeg() {
    var c = popC, s = c && (c.segs || []).filter(function (x) { return x.id === popId; })[0]; if (!s || !pop) return;
    var dur = c.mocap.n / c.mocap.fps, A = +c.a + (+c.mocap.a || 0), len = s.s1 - s.s0;
    var others = c.segs.filter(function (x) { return x.id !== s.id; });
    pop.innerHTML = '<div class="mm7hd"><b>✦ ' + esc(c.name || "Person") + " · " + (KN[s.rk || s.k2 || s.k] || s.k) + (s.del ? " (deleted)" : "") + " · " + (A + s.at).toFixed(2) + "–" + (A + s.at + len).toFixed(2) + ' s</b><button class="x-btn x-btn--small" type="button" data-s7="x" aria-label="Close">✕</button></div>' +
      '<label>Start<input type="range" data-s7="start" min="0" max="' + dur.toFixed(2) + '" step="0.05" value="' + s.at.toFixed(2) + '"' + (s.del ? " disabled" : "") + '><span>' + (A + s.at).toFixed(2) + "</span></label>" +
      '<label>End<input type="range" data-s7="end" min="0" max="' + dur.toFixed(2) + '" step="0.05" value="' + (s.at + len).toFixed(2) + '"' + (s.del ? " disabled" : "") + '><span>' + (A + s.at + len).toFixed(2) + "</span></label>" +
      '<label>Move<input type="range" data-s7="move" min="0" max="' + Math.max(0, dur - len).toFixed(2) + '" step="0.05" value="' + s.at.toFixed(2) + '"' + (s.del ? " disabled" : "") + '><span>' + (A + s.at).toFixed(2) + "</span></label>" +
      '<label style="grid-template-columns:58px 1fr">Replace<select data-s7="rep"><option value="">—</option><option value="idle">Idle (no move here)</option>' + others.map(function (o) { return '<option value="' + o.id + '">Copy of ' + (KN[o.k] || o.k) + " " + (A + o.o0).toFixed(1) + " s</option>"; }).join("") + "</select></label>" +
      '<div class="mm7row"><button class="x-btn x-btn--small" type="button" data-s7="del">🗑 Delete part</button><button class="x-btn x-btn--small" type="button" data-s7="restore">↺ Restore all</button></div>';
    Array.prototype.forEach.call(pop.querySelectorAll("input[data-s7],select[data-s7]"), function (x) {
      x.addEventListener("change", function () { if (x.dataset.s7 === "rep" && !x.value) return; segAct(c, s.id, x.dataset.s7, x.value); fillSeg(); placeSeg(); });
      x.addEventListener("input", function () { var sp = x.nextElementSibling; if (sp && sp.tagName === "SPAN") sp.textContent = (A + +x.value).toFixed(2); });
    });
    Array.prototype.forEach.call(pop.querySelectorAll("button[data-s7]"), function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); var w = b.dataset.s7; if (w === "x") return closeSeg(); segAct(c, s.id, w); if (w === "del") toast("Part deleted · the moves around it blend"); if (w === "restore") toast("All parts back as read from the video"); fillSeg(); placeSeg(); });
    });
  }
  function placeSeg() {
    if (!pop) return; var h = H(), hb = host(), ar = h.lrect ? h.lrect(hb) : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    var d = document.querySelector('.mm7sg[data-sid="' + popId + '"]'), W = ar.width || innerWidth, Hh = ar.height || innerHeight, pw = Math.min(260, W * 0.92), ph = pop.offsetHeight || 180, x = W / 2 - pw / 2, y = 8;
    if (d && h.lrect) { var r = h.lrect(d); x = r.left - ar.left - pw / 2 + r.width / 2; y = r.top - ar.top - ph - 8; if (y < 4) y = r.top - ar.top + r.height + 8; }
    pop.style.left = clamp(x, 4, Math.max(4, W - pw - 4)) + "px"; pop.style.top = clamp(y, 4, Math.max(4, Hh - ph - 4)) + "px";
  }
  document.addEventListener("pointerdown", function (e) { if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest(".mm7sg"))) closeSeg(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && pop) closeSeg(); });

  /* ---------- 5. lipsync from audio ---------- */
  var LFPS = 30;
  function envelope(buf, ta, len) {
    var sr = buf.sampleRate, ch = buf.numberOfChannels, L = buf.length, a0 = buf.getChannelData(0), a1 = ch > 1 ? buf.getChannelData(1) : null;
    var n = Math.max(1, Math.floor(Math.min(len || 1e9, L / sr) * LFPS)), hop = sr / LFPS, rms = [], zc = [], lo = [], lp = 0;
    for (var i = 0; i < n; i++) {
      var s0 = Math.floor(i * hop), s1 = Math.min(L, Math.floor((i + 1) * hop)), e = 0, el = 0, z = 0, pv = 0;
      for (var j = s0; j < s1; j++) { var v = a1 ? (a0[j] + a1[j]) * 0.5 : a0[j]; e += v * v; lp += (v - lp) * 0.06; el += lp * lp; if ((v >= 0) !== (pv >= 0)) z++; pv = v; }
      var k = Math.max(1, s1 - s0); rms.push(Math.sqrt(e / k)); lo.push(Math.sqrt(el / k)); zc.push(z / k);
    }
    var sorted = rms.slice().sort(function (a, b) { return a - b; }), p95 = sorted[Math.floor(n * 0.95)] || 1e-6, flo = sorted[Math.floor(n * 0.2)] || 0;
    var thr = Math.max(flo * 1.5, p95 * 0.12), o = [], r = [], cur = 0;
    for (i = 0; i < n; i++) {
      var lv = rms[i] < thr ? 0 : clamp((rms[i] - thr) / Math.max(1e-6, p95 - thr), 0, 1), low = lo[i] / Math.max(1e-6, rms[i]), round = 0, want;
      if (!lv) want = 0; // silence → closed (M / B / P)
      else if (zc[i] > 0.18 && low < 0.45) want = 0.3 + 0.15 * lv; // hiss → narrow (E / S)
      else if (low > 0.8) { want = 0.45 + 0.35 * lv; round = 1; } // low sound → round (O / U)
      else want = 0.25 + 0.75 * lv; // open (A)
      cur += (want - cur) * (want > cur ? 0.75 : 0.5); // fast open, a little slower close
      o.push(Math.round(clamp(cur, 0, 1) * 100)); r.push(round);
    }
    return { v: 1, ta: r3(ta), fps: LFPS, n: n, o: o, r: r };
  }
  function lipAt(c, t) {
    var L = c && c.lips; if (!L || !L.n) return null; var f = (t - L.ta) * L.fps; if (f < 0 || f > L.n - 1) return null;
    var i = Math.floor(f), u = f - i, j = Math.min(L.n - 1, i + 1);
    return { o: ((+L.o[i] || 0) * (1 - u) + (+L.o[j] || 0) * u) / 100, r: !!L.r[Math.round(f)] };
  }
  function lipFromBuf(c, buf, ta, name) {
    edit(); c.lips = envelope(buf, ta, null); c.lips.name = name || "audio";
    commit(); redraw(); return c.lips;
  }
  function lipFile(c, file) {
    var h = H(), ta = +(h.S.time || 0).toFixed(2);
    return file.arrayBuffer().then(function (ab) {
      var AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
      return new Promise(function (ok, no) { ac.decodeAudioData(ab, ok, no); }).then(function (buf) { try { ac.close(); } catch (e) {} return buf; });
    }).then(function (buf) {
      edit();
      var m = { id: h.S.seq++, name: (file.name || "Voice").replace(/\.[^.]+$/, ""), buf: buf, start: ta, end: null, vol: 0.9, fade: false, loop: false, blob: file };
      h.S.music.push(window.HSmusX ? window.HSmusX(m, m) : m);
      c.lips = envelope(buf, ta, null); c.lips.name = m.name;
      try { h.recompute(); h.durSync && h.durSync(); h.drawTimeline(); } catch (e) {}
      commit(); redraw(); toast("🎤 Lipsync · " + esc(m.name) + " · " + (c.lips.n / LFPS).toFixed(1) + " s");
      return c.lips;
    }, function () { toast("⚠ This audio can't be opened here · try MP3 / M4A / WAV"); return null; });
  }

  /* ---------- 6. cartoon face (original drawing in the v106 face layout: eyes at 33 % / 67 %, 42 %; mouth 73 %) ---------- */
  var TOON = { big: "Big eyes", round: "Round", bold: "Bold comic" };
  function shade(hex, k) { var v = parseInt(String(hex || "#c68642").slice(1), 16); if (!(v >= 0)) v = 0xc68642; var r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255, f = function (x) { return clamp(Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k), 0, 255); }; return "#" + [f(r), f(g), f(b)].map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function toonImg(style, o) {
    var W = 192, Hh = 240, cv = document.createElement("canvas"); cv.width = W; cv.height = Hh; var x = cv.getContext("2d");
    var skin = (o && o.skin) || "#e8b98f", hair = (o && o.hairCol) || "#1b1b1b", line = style === "bold" ? "#111" : shade(skin, -0.55);
    x.fillStyle = skin; x.beginPath(); x.ellipse(W / 2, Hh * 0.52, W * 0.46, Hh * 0.47, 0, 0, Math.PI * 2); x.fill();
    if (style === "bold") { x.lineWidth = 5; x.strokeStyle = "#111"; x.stroke(); }
    var ey = Hh * 0.42, exs = [W * 0.33, W * 0.67];
    // brows
    x.strokeStyle = hair; x.lineCap = "round"; x.lineWidth = style === "bold" ? 7 : 5;
    exs.forEach(function (ex, i) { var s = i ? 1 : -1; x.beginPath(); x.moveTo(ex - 14 * s * -1, ey - 22); x.quadraticCurveTo(ex, ey - 29, ex + 14 * s * -1, ey - 24); x.stroke(); });
    // eyes (inside the blink lid area: about 16 × 8 px half sizes)
    exs.forEach(function (ex) {
      if (style === "round") { x.fillStyle = "#1a1a1a"; x.beginPath(); x.ellipse(ex, ey, 7, 8, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(ex + 2.5, ey - 3, 2.4, 0, Math.PI * 2); x.fill(); return; }
      x.fillStyle = "#fff"; x.beginPath(); x.ellipse(ex, ey, 15, style === "big" ? 9 : 8, 0, 0, Math.PI * 2); x.fill(); x.lineWidth = style === "bold" ? 3 : 1.6; x.strokeStyle = line; x.stroke();
      x.fillStyle = style === "big" ? "#5b3a1e" : "#222"; x.beginPath(); x.ellipse(ex, ey + 0.5, style === "big" ? 7.5 : 6, style === "big" ? 8.5 : 6.5, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#111"; x.beginPath(); x.arc(ex, ey + 0.5, 3.4, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#fff"; x.beginPath(); x.arc(ex + 2.8, ey - 2.6, style === "big" ? 2.8 : 2, 0, Math.PI * 2); x.fill();
    });
    // nose
    x.strokeStyle = shade(skin, -0.3); x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2 + 2, Hh * 0.52); x.quadraticCurveTo(W / 2 + 7, Hh * 0.6, W / 2 - 3, Hh * 0.61); x.stroke();
    // cheeks
    if (style !== "bold") { x.fillStyle = "rgba(255,110,110,.28)"; exs.forEach(function (ex) { x.beginPath(); x.ellipse(ex + (ex < W / 2 ? -6 : 6), Hh * 0.6, 13, 7, 0, 0, Math.PI * 2); x.fill(); }); }
    // mouth: a closed smile line on the mouth row (the face pipeline opens it by the jaw / lipsync)
    x.strokeStyle = style === "bold" ? "#111" : "#7a2e2e"; x.lineWidth = style === "bold" ? 5 : 3.5; x.beginPath(); x.moveTo(W * 0.38, Hh * 0.725); x.quadraticCurveTo(W / 2, Hh * 0.765, W * 0.62, Hh * 0.725); x.stroke();
    return cv.toDataURL("image/png");
  }
  function setToon(c, style) {
    if (!c || !c.o) return false; edit();
    if (!style) { if (c.o.face && c.o.face.toon) delete c.o.face; delete c.o.toon; }
    else {
      if (c.o.face && !c.o.face.toon && !c.v107face) c.v107face = c.o.face; // a photo face is kept, comes back with Off
      c.o.toon = style; c.o.face = { v: 1, id: "toon-" + style + "-" + String(c.o.skin || "").replace("#", "") + String(c.o.hairCol || "").replace("#", ""), img: toonImg(style, c.o), skin: c.o.skin || "#e8b98f", toon: style };
    }
    if (!style && c.v107face) { c.o.face = c.v107face; delete c.v107face; }
    commit(); if (window.MMFACE && window.MMFACE.refresh) window.MMFACE.refresh(); else redraw();
    return true;
  }

  /* ---------- the character box: Body pose · Cartoon face · Lipsync · Moves ---------- */
  function boxHtml() {
    return '<details id="mm7pose"><summary>🦴 Body pose · keys at the playhead</summary>' +
      Object.keys(PCH).map(function (k) { var d = PCH[k]; return '<label class="x-slider"><span>' + d.n + '</span><input type="range" data-p7="' + k + '" min="' + d.min + '" max="' + d.max + '" step="' + d.st + '" value="0" /><output>0°</output></label>'; }).join("") +
      '<div class="mm7row"><button class="x-btn x-btn--small" type="button" id="mm7key">◆ Key</button><button class="x-btn x-btn--small" type="button" id="mm7p0">Reset pose here</button></div></details>' +
      '<details id="mm7face"><summary>🙂 Cartoon face · 🎤 Lipsync</summary><div class="mm7row"><label class="x-lab">Cartoon face <select id="mm7toon"><option value="">Off</option>' + Object.keys(TOON).map(function (k) { return '<option value="' + k + '">' + TOON[k] + "</option>"; }).join("") + '</select></label></div>' +
      '<div class="mm7row"><label class="x-btn x-btn--small x-file">🎤 Lipsync from audio…<input id="mm7lipf" type="file" accept="audio/*,video/*" hidden /></label><select id="mm7lips" aria-label="Lipsync to a music track"></select><button class="x-btn x-btn--small" type="button" id="mm7lipx">Remove lipsync</button></div><p class="x-note" id="mm7lipn"></p></details>' +
      '<details id="mm7mv" hidden><summary>🎞 Video moves · parts</summary><p class="x-note" id="mm7mvn"></p><div class="mm7row">Smooth <button class="x-btn x-btn--small" type="button" data-sm7="5">Normal</button><button class="x-btn x-btn--small" type="button" data-sm7="9">Strong</button><button class="x-btn x-btn--small" type="button" id="mm7rest">↺ Restore all parts</button></div></details>';
  }
  var dragP = false;
  function boxInstall() {
    var ce = $("cebox"); if (!ce || $("mm7box")) return !!ce;
    css(); var d = document.createElement("div"); d.id = "mm7box"; d.innerHTML = boxHtml();
    var chips = ce.querySelector(".x-chips"); if (chips) chips.parentNode.insertBefore(d, chips.nextSibling); else ce.appendChild(d);
    d.addEventListener("pointerdown", function (e) { if (e.target.dataset && e.target.dataset.p7) { dragP = false; } });
    Array.prototype.forEach.call(d.querySelectorAll("[data-p7]"), function (inp) {
      inp.addEventListener("input", function () { var c = selChar(); if (!c) return; if (!dragP) { edit(); dragP = true; } setPose(c, inp.dataset.p7, +inp.value); inp.nextElementSibling.textContent = Math.round(+inp.value) + "°"; });
      inp.addEventListener("change", function () { dragP = false; commit(); });
    });
    $("mm7key").addEventListener("click", function () { keyNow(selChar()); });
    $("mm7p0").addEventListener("click", function () { var c = selChar(); if (!c) return; edit(); Object.keys(PCH).forEach(function (k) { if (c.kf && c.kf[k] && c.kf[k].length) setPose(c, k, 0); }); commit(); boxSync(true); });
    $("mm7toon").addEventListener("change", function () { var c = selChar(); if (c) { setToon(c, this.value); toast(this.value ? "🙂 Cartoon face · " + TOON[this.value] + " (blinks, lipsync, smile move it)" : "Cartoon face off"); } });
    $("mm7lipf").addEventListener("change", function () { var c = selChar(), f = this.files && this.files[0]; this.value = ""; if (c && f) lipFile(c, f).then(function () { boxSync(true); }); });
    $("mm7lips").addEventListener("change", function () { var c = selChar(), v = this.value; if (!c || v === "") return; var m = H().S.music[+v]; if (m && m.buf) { lipFromBuf(c, m.buf, +m.start || 0, m.name); toast("🎤 Lipsync · " + m.name); } this.value = ""; boxSync(true); });
    $("mm7lipx").addEventListener("click", function () { var c = selChar(); if (c && c.lips) { edit(); delete c.lips; commit(); redraw(); toast("Lipsync removed"); boxSync(true); } });
    Array.prototype.forEach.call(d.querySelectorAll("[data-sm7]"), function (b) { b.addEventListener("click", function () { var c = selChar(); if (c && c.segs) { edit(); c.v2sm = +b.dataset.sm7; changedSegs(c); boxSync(true); toast("Smooth · " + b.textContent); } }); });
    $("mm7rest").addEventListener("click", function () { var c = selChar(); if (c && c.segs && c.segs[0]) { segAct(c, c.segs[0].id, "restore"); boxSync(true); } });
    return true;
  }
  var lastSel = null;
  function boxSync(force) {
    var d = $("mm7box"); if (!d || !d.offsetParent) return; var c = selChar(); if (!c) return;
    var h = H(), lt = (+h.S.time || 0) - (+c.a || 0), ae = document.activeElement;
    Array.prototype.forEach.call(d.querySelectorAll("[data-p7]"), function (inp) { if (inp === ae && !force) return; var v = c.kf && c.kf[inp.dataset.p7] ? P().sample(c.kf[inp.dataset.p7], lt, 0) : 0; inp.value = v; inp.nextElementSibling.textContent = Math.round(v) + "°"; });
    if (force || lastSel !== c) {
      lastSel = c;
      $("mm7toon").value = c.o && c.o.toon && c.o.face && c.o.face.toon ? c.o.toon : "";
      var M = (h.S.music || []); $("mm7lips").innerHTML = '<option value="">' + (M.length ? "Lipsync to a track…" : "No music / voice track yet") + "</option>" + M.map(function (m, i) { return m.buf ? '<option value="' + i + '">♪ ' + esc(m.name) + "</option>" : ""; }).join("");
      $("mm7lipn").textContent = c.lips ? "🎤 Lipsync: " + (c.lips.name || "audio") + " · " + (c.lips.n / c.lips.fps).toFixed(1) + " s from " + c.lips.ta.toFixed(1) + " s" : "Mouth follows typed lines; add audio for lipsync.";
      var mv = $("mm7mv"); mv.hidden = !(c.segs && c.mocap);
      if (c.segs) $("mm7mvn").textContent = c.segs.length + " part" + (c.segs.length === 1 ? "" : "s") + " on the bar · tap one to trim / move / replace / delete" + (c.segs.some(function (s) { return s.del; }) ? " · " + c.segs.filter(function (s) { return s.del; }).length + " deleted" : "");
      Array.prototype.forEach.call(d.querySelectorAll("[data-sm7]"), function (b) { b.setAttribute("aria-pressed", String(+b.dataset.sm7 === (+c.v2sm === 9 ? 9 : 5))); });
    }
  }

  /* ---------- ◆ Key in the timeline toolbar ---------- */
  function barInstall() {
    var bar = document.querySelector("#tlbox .x-tlbar") || document.querySelector(".x-tlbar"); if (!bar || $("tlkey")) return !!bar;
    var b = document.createElement("button"); b.className = "x-btn x-btn--small"; b.id = "tlkey"; b.type = "button"; b.textContent = "◆ Key"; b.setAttribute("aria-label", "Add or update a keyframe at the playhead");
    var sp = $("tlsplit"); bar.insertBefore(b, sp ? sp.nextSibling : null);
    b.addEventListener("click", function () { keyNow(); });
    return true;
  }

  /* ---------- wiring into vid2anim (import: up to 30 fps + smoothing + parts) and charAt (lipsync) ---------- */
  // vid2anim.js calls these (its open() / movesOnto() use its own local fromFrames / apply)
  function onAnalysis(an, opt) {
    var v8 = window.MM108 && !(opt && opt.v107);
    an.tracks.forEach(function (tr) {
      up(tr, 30); smoothTrack(tr, 7);
      // v108: Strong by default (window-9 pass on top), the Normal poses kept for the parts editor (c.v2src), foot lock + actions
      if (v8) { var m = tr.mocap, j0 = tr.jit.before; tr.dNorm = m.d.slice(); if (window.MM108.ST.strong) { m.d = sgPass(m.d, 51, m.n, 9); m.sm = 9; } tr.jit = { before: j0, normal: tr.jit.after, after: +jitter(m.d, 51, m.n).toFixed(5) }; window.MM108.onTrack(tr); }
    });
    if (an.tracks[0]) { an.fps = an.tracks[0].mocap.fps; an.n = an.tracks[0].mocap.n; an.jit = an.tracks.map(function (t) { return t.jit; }); }
    return an;
  }
  function onMade(made, an) {
    (made || []).forEach(function (c, i) {
      delete c.v2src; var tr = an && an.tracks && an.tracks[an.tracks.length === 1 ? 0 : i];
      // v108: parts = the detected actions (walk / run / jump / sit / wave / dance / punch / kick), Strong smoothing, the
      // parts editor bakes from the Normal poses (+ Strong again), so editing never smooths twice
      if (window.MM108 && tr && tr.dNorm && tr.dNorm.length === c.mocap.d.length) {
        var P8 = window.MM108.partsOf(c); c.segs = P8.length ? P8 : derive(c); c.v2sm = window.MM108.ST.strong ? 9 : 5;
        snapSrc(c); c.v2src.d = tr.dNorm.slice();
      } else { c.segs = derive(c); c.v2sm = 5; }
    });
    setTimeout(function () { drawSegs(true); }, 50); return made;
  }
  function wrapV2A() { return !!window.MMV2A; }
  function wrapCharAt() {
    if (typeof window.charAt !== "function" || window.charAt.__v107) return;
    var base = window.charAt;
    var w = function (c, t) {
      var r = base.apply(this, arguments);
      if (!r || !r.pp || !c || !c.lips) return r;
      var L = lipAt(c, t); if (L && !(L.o === 0 && r.pp.lip && r.pp.lip.o > 0)) r.pp.lip = { o: L.o, r: L.r }; // a typed line still talks where the audio is silent
      return r;
    };
    w.__v107 = 1; window.charAt = w;
  }

  function boot() {
    css(); var ok = barInstall() & boxInstall(); wrapV2A();
    if (!ok || !$("tllayers") || !H()) { setTimeout(boot, 300); return; }
    setInterval(function () { try { drawSegs(); boxSync(); if (pop) placeSeg(); } catch (e) {} }, 350);
  }
  if (document.readyState === "complete") { wrapCharAt(); boot(); } else window.addEventListener("load", function () { wrapCharAt(); boot(); });
  if (document.readyState !== "loading") wrapV2A(); else document.addEventListener("DOMContentLoaded", wrapV2A);

  window.MM107 = { PCH: PCH, poseAt: poseAt, pose2d: pose2d, pose3d: pose3d, keyNow: keyNow, setPose: setPose, derive: derive, bake: bake, segAct: segAct, drawSegs: drawSegs, openSeg: openSeg, closeSeg: closeSeg,
    onAnalysis: onAnalysis, onMade: onMade, up: up, sg: sgPass, jitter: jitter, envelope: envelope, lipAt: lipAt, lipFromBuf: lipFromBuf, lipFile: lipFile, toonImg: toonImg, setToon: setToon, TOON: TOON, host: host, boxSync: boxSync };
})();
