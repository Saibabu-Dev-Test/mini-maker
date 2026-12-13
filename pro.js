/* Mini Maker Pro mode (v60).
   Free, on-device tools: keyframes (move / scale / rotate / opacity) for characters and objects, a graph editor,
   camera keyframes (3D orbit/zoom/height, 2D pan/zoom), lights (3D point/directional lights, 2D light, vignette,
   colour grade), particle emitters and ready-made VFX as timeline layers.
   Everything is a pure function of timeline time, so preview, seek and the MP4 export match.
   Data lives on the existing layers (chars[i].kf, objs[i].kf, objs[i].pa, S.v3.ck), so drafts, autosave,
   .hsp.json, undo, duplicate and split carry it with no extra plumbing. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function H() { return window.HS; }
  function S() { return window.HS && window.HS.S; }
  function toast(m) { try { window.HS.toast(m); } catch (e) {} }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(i, k) { var v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var D2R = Math.PI / 180, EPS = 1 / 30;

  /* ---------------- keyframes ---------------- */
  // channels: x / y = offset in % of frame width / height, s = scale ×, r = rotation in degrees, o = opacity 0–1
  var CH = {
    x: { n: "Move X", min: -100, max: 100, st: 0.5, d: 0, u: "%" },
    y: { n: "Move Y", min: -100, max: 100, st: 0.5, d: 0, u: "%" },
    s: { n: "Scale", min: 0.1, max: 4, st: 0.01, d: 1, u: "×" },
    r: { n: "Rotate", min: -360, max: 360, st: 1, d: 0, u: "°" },
    o: { n: "Opacity", min: 0, max: 1, st: 0.01, d: 1, u: "" },
    q: { n: "Squash", min: 0.3, max: 2, st: 0.01, d: 1, u: "×" } // v71: squash (<1) / stretch (>1), volume kept
  };
  var CAMCH = {
    z: { n: "Zoom", min: 0.5, max: 2.5, st: 0.01, d: 1, u: "×" },
    h: { n: "Height", min: -1, max: 4, st: 0.05, d: 0, u: "m" },
    o: { n: "Orbit", min: -90, max: 90, st: 1, d: 0, u: "°" },
    // v84: movie shots
    r: { n: "Dutch tilt", min: -30, max: 30, st: 1, d: 0, u: "°" },
    x: { n: "Track", min: -4, max: 4, st: 0.05, d: 0, u: "m" },
    y: { n: "Aim height", min: -1, max: 1.5, st: 0.05, d: 0, u: "m" }
  };
  var EASES = { lin: "Linear", in: "Ease in", out: "Ease out", io: "Ease in-out", hold: "Hold" };
  function ease(e, p) {
    if (e === "in") return p * p * p;
    if (e === "out") return 1 - Math.pow(1 - p, 3);
    if (e === "io") return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    if (e === "hold") return 0;
    return p;
  }
  // keys: [[t, value, ease], ...] sorted by t
  // v105: a key whose time or value is not a real number (NaN from a bad edit, null after a save: JSON writes NaN as null,
  // a string from an old file) is skipped instead of turning the whole layer NaN (a Light layer then blanked all of 3D)
  function num(v) { return typeof v === "number" ? v === v && v !== Infinity && v !== -Infinity : v != null && v !== "" && isFinite(+v); }
  function cleanKeys(keys) {
    for (var i = 0; i < keys.length; i++) { var k = keys[i]; if (!k || typeof k[0] !== "number" || typeof k[1] !== "number" || !num(k[0]) || !num(k[1]) || (i && keys[i - 1] && k[0] < keys[i - 1][0])) break; }
    if (i === keys.length) return keys;
    return keys.filter(function (k) { return k && num(k[0]) && num(k[1]); }).map(function (k) { return [+k[0], +k[1], k[2]]; }).sort(function (p, q) { return p[0] - q[0]; });
  }
  function sample(keys, t, d) {
    var v = sample0(keys, t, d); return num(v) ? +v : d;
  }
  function sample0(keys, t, d) {
    if (!keys || !keys.length) return d;
    keys = cleanKeys(keys); if (!keys.length) return d;
    if (!num(t)) t = 0;
    if (t <= keys[0][0]) return keys[0][1];
    var n = keys.length; if (t >= keys[n - 1][0]) return keys[n - 1][1];
    for (var i = 0; i < n - 1; i++) {
      var a = keys[i], b = keys[i + 1];
      if (t >= a[0] && t < b[0]) { var p = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * ease(a[2], p); }
    }
    return keys[n - 1][1];
  }
  function hasKeys(kf) { if (!kf || typeof kf !== "object") return false; for (var k in kf) if (kf[k] && kf[k].length) return true; return false; }
  function kfAt(ref, t) {
    var kf = ref && ref.kf; if (!hasKeys(kf)) return null;
    var lt = t - (+ref.a || 0), o = {};
    for (var c in CH) o[c] = sample(kf[c], lt, CH[c].d);
    return o;
  }
  function setKey(kf, ch, t, v, e) {
    var L = kf[ch] || (kf[ch] = []), i;
    if (!num(t) || !num(v)) return null; // v105: never store a NaN key
    t = +(+t).toFixed(3); v = +(+v).toFixed(4);
    for (i = 0; i < L.length; i++) if (Math.abs(L[i][0] - t) < EPS) { L[i][1] = v; if (e) L[i][2] = e; return L[i]; }
    var k = [t, v, e || "io"]; L.push(k); L.sort(function (p, q) { return p[0] - q[0]; });
    return k;
  }
  function keyAt(kf, ch, t) { var L = kf && kf[ch]; if (!L) return -1; for (var i = 0; i < L.length; i++) if (Math.abs(L[i][0] - t) < EPS) return i; return -1; }
  function allTimes(kf) { var o = []; if (!kf) return o; for (var c in kf) (kf[c] || []).forEach(function (k) { if (!o.some(function (x) { return Math.abs(x - k[0]) < EPS; })) o.push(k[0]); }); return o.sort(function (a, b) { return a - b; }); }

  // split: the first part keeps keys before the cut, the second carries on from the cut (shifted to its own start)
  function splitKf(r, n, cut, chs) {
    if (!hasKeys(r.kf)) return;
    var A = {}, B = {};
    for (var c in r.kf) {
      var L = r.kf[c] || []; if (!L.length) continue;
      var d = (chs[c] || CH[c] || { d: 0 }).d, v = sample(L, cut, d), e = "io";
      for (var i = 0; i < L.length; i++) if (L[i][0] <= cut) e = L[i][2];
      A[c] = L.filter(function (k) { return k[0] < cut - 1e-6; }).map(function (k) { return k.slice(); }); A[c].push([+cut.toFixed(3), v, e]);
      B[c] = [[0, v, e]].concat(L.filter(function (k) { return k[0] > cut + 1e-6; }).map(function (k) { return [+(k[0] - cut).toFixed(3), k[1], k[2]]; }));
    }
    r.kf = A; n.kf = B;
  }

  /* characters: wrap the final charAt so keyframes ride on top of actions, walks, seats and shots */
  if (typeof window.charAt === "function") {
    var baseCharAt = window.charAt;
    window.charAt = function (c, t, W, Hh) {
      var r = baseCharAt.apply(this, arguments);
      if (!r || !c || !c.kf || window.HSproNoKF) return r;
      var k = kfAt(c, t); if (!k || !r.pz) return r;
      r.pz = Object.assign({}, r.pz);
      r.pz.cx += k.x / 100 * W; r.pz.fy += k.y / 100 * Hh; r.pz.U *= Math.max(0.01, k.s);
      r.kr = k.r; r.ko = clamp(k.o, 0, 1); r.ks = k.s; r.kq = clamp(k.q == null ? 1 : k.q, 0.2, 3);
      return r;
    };
    try { charAt = window.charAt; } catch (e) {} // eslint-disable-line no-undef
  }

  /* ---------------- Pro layers (objects with type pro_*) ---------------- */
  var NAMES = {
    pro_rain: "Rain", pro_snow: "Snow", pro_sparks: "Sparks", pro_smoke: "Smoke", pro_confetti: "Confetti", pro_fire: "Fire", pro_dust: "Dust",
    pro_glow: "Glow", pro_leak: "Light leak", pro_flare: "Lens flare", pro_shake: "Shake", pro_flash: "Flash", pro_glitch: "Glitch", pro_speed: "Speed lines", pro_burst: "Explosion burst",
    pro_light: "Light", pro_vig: "Vignette", pro_grade: "Colour grade"
  };
  // v62: hero / cartoon VFX presets (hero.js) are Pro layers too: type "pro_hx_<id>"
  var HX = window.MMHERO || null;
  if (HX) for (var hxn in HX.NAMES) NAMES[hxn] = HX.NAMES[hxn];
  function isHx(ob) { return !!(HX && ob && HX.isHx(ob.type)); }
  var PARTS = ["pro_rain", "pro_snow", "pro_sparks", "pro_smoke", "pro_confetti", "pro_fire", "pro_dust"];
  var VFX = ["pro_glow", "pro_leak", "pro_flare", "pro_shake", "pro_flash", "pro_glitch", "pro_speed", "pro_burst"];
  var POST = { pro_glow: 1, pro_leak: 1, pro_flare: 1, pro_shake: 1, pro_flash: 1, pro_glitch: 1, pro_speed: 1, pro_burst: 1, pro_light: 1, pro_vig: 1, pro_grade: 1 };
  var DEFC = { pro_rain: "#b9d3ff", pro_snow: "#ffffff", pro_sparks: "#ffd36b", pro_smoke: "#9a9a9a", pro_confetti: "multi", pro_fire: "#ff8a1f", pro_dust: "#f2e2c0",
    pro_glow: "#ffffff", pro_leak: "#ff8a3d", pro_flare: "#ffe2a8", pro_shake: "#ffffff", pro_flash: "#ffffff", pro_glitch: "#ff2e88", pro_speed: "#ffffff", pro_burst: "#ff9a2e",
    pro_light: "#ffd9a0", pro_vig: "#000000", pro_grade: "#ff9a3c" };
  var FULLW = { pro_rain: 1, pro_snow: 1, pro_confetti: 1, pro_dust: 1, pro_glow: 1, pro_leak: 1, pro_shake: 1, pro_flash: 1, pro_glitch: 1, pro_speed: 1, pro_vig: 1, pro_grade: 1 };
  var GRADES = { warm: "Warm", cool: "Cool", teal: "Teal & orange", noir: "Noir (B&W)", sepia: "Sepia", night: "Night", vivid: "Vivid" };
  function isPro(ob) { return ob && typeof ob.type === "string" && ob.type.indexOf("pro_") === 0; }
  function pa(ob) {
    var p = ob.pa || (ob.pa = {});
    if (p.amt == null) p.amt = 50; if (p.size == null) p.size = 1; if (p.spd == null) p.spd = 1; if (p.int == null) p.int = 1;
    if (!p.col) p.col = DEFC[ob.type] || (HX && HX.col(ob.type)) || "#ffffff";
    if (ob.type === "pro_light") { if (!p.kind) p.kind = "point"; if (p.h == null) p.h = 2.2; }
    if (ob.type === "pro_grade" && !p.preset) p.preset = "warm";
    return p;
  }
  function rgba(hex, a) {
    var h = String(hex || "#fff").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); if (!isFinite(n)) n = 0xffffff;
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + clamp(a, 0, 1).toFixed(3) + ")";
  }
  var CONF = ["#ff4d6d", "#ffd23f", "#3ec1d3", "#7bd389", "#a06cd5", "#ff8c42"];
  function edge(t, a, b) { var e = clamp(Math.min((t - a) / 0.3, (b - t) / 0.3), 0, 1); return e === e ? e : 0; }
  // keyframes on a Pro layer: x/y move it, s scales its size, o fades it, r rotates point emitters
  function look(ob, t) { var k = kfAt(ob, t); return k || { x: 0, y: 0, s: 1, r: 0, o: 1 }; }

  function drawParticles(ctx, W, Hh, ob, t) {
    var p = pa(ob), k = look(ob, t), lt = Math.max(0, t - ob.a) + (+ob.off || 0), sc = (ob.s || 100) / 100 * k.s;
    var u = Math.min(W, Hh) / 400 * p.size * sc, spd = Math.max(0.05, p.spd), N = Math.round(clamp(p.amt, 1, 100) * (ob.type === "pro_rain" ? 2.4 : ob.type === "pro_dust" ? 0.8 : ob.type === "pro_smoke" ? 0.35 : ob.type === "pro_fire" ? 1.2 : 1.4));
    var cx = W * ((+ob.x || 50) + k.x) / 100, cy = Hh * ((+ob.y || 50) + k.y) / 100, i, x, y, q, a, ag;
    var al = edge(t, ob.a, ob.b) * clamp(k.o, 0, 1) * clamp(p.int, 0, 2);
    if (al <= 0) return;
    ctx.save();
    if (ob.type === "pro_rain") {
      ctx.strokeStyle = rgba(p.col, 0.55 * Math.min(1, al)); ctx.lineWidth = Math.max(1, u * 0.9); ctx.lineCap = "round";
      var len = u * 14, sl = 0.18;
      ctx.beginPath();
      for (i = 0; i < N; i++) {
        var v = Hh * (1.6 + rnd(i, 3)) * spd, span = Hh * 1.3;
        y = ((rnd(i, 2) * span + lt * v) % span) - Hh * 0.15; x = rnd(i, 1) * W * 1.2 - W * 0.1 - y * sl;
        ctx.moveTo(x, y); ctx.lineTo(x - len * sl, y + len);
      }
      ctx.stroke();
    } else if (ob.type === "pro_snow" || ob.type === "pro_dust") {
      var dust = ob.type === "pro_dust";
      for (i = 0; i < N; i++) {
        var vs = Hh * (dust ? 0.03 : 0.12 + rnd(i, 3) * 0.1) * spd, sp2 = Hh * 1.2;
        y = dust ? Hh * rnd(i, 2) + Math.sin(lt * 0.4 * spd + i) * Hh * 0.05 : ((rnd(i, 2) * sp2 + lt * vs) % sp2) - Hh * 0.1;
        x = rnd(i, 1) * W + Math.sin(lt * (0.6 + rnd(i, 4)) * spd + i) * u * (dust ? 30 : 14);
        var rr = u * (dust ? 0.6 + rnd(i, 5) * 1.2 : 1.2 + rnd(i, 5) * 2.2);
        ctx.fillStyle = rgba(p.col, (dust ? 0.25 + 0.35 * Math.abs(Math.sin(lt * 1.3 + i)) : 0.85) * Math.min(1, al));
        ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fill();
      }
    } else if (ob.type === "pro_confetti") {
      for (i = 0; i < N; i++) {
        var vc = Hh * (0.18 + rnd(i, 3) * 0.2) * spd, sp3 = Hh * 1.25;
        y = ((rnd(i, 2) * sp3 + lt * vc) % sp3) - Hh * 0.12; x = rnd(i, 1) * W + Math.sin(lt * 2 * spd + i) * u * 16;
        ctx.save(); ctx.translate(x, y); ctx.rotate(lt * (2 + rnd(i, 6) * 4) * spd + i); ctx.scale(1, Math.abs(Math.cos(lt * 5 * spd + i)) + 0.15);
        ctx.fillStyle = p.col === "multi" ? CONF[i % CONF.length] : p.col; ctx.globalAlpha = Math.min(1, al);
        ctx.fillRect(-u * 2.2, -u * 1.2, u * 4.4, u * 2.4); ctx.restore();
      }
    } else if (ob.type === "pro_sparks") {
      ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
      var P = 0.9 / spd, rot = k.r * D2R;
      for (i = 0; i < N; i++) {
        ag = ((lt + rnd(i, 1) * P) % P) / P; a = -Math.PI / 2 + rot + (rnd(i, 2) - 0.5) * 2.4;
        var vel = u * (90 + rnd(i, 3) * 120), dx = Math.cos(a) * vel * ag * P, dy = Math.sin(a) * vel * ag * P + u * 260 * ag * ag * P * P;
        ctx.strokeStyle = rgba(ag < 0.4 ? "#fff6d0" : p.col, (1 - ag) * Math.min(1, al)); ctx.lineWidth = Math.max(1, u * 1.4 * (1 - ag));
        ctx.beginPath(); ctx.moveTo(cx + dx, cy + dy); ctx.lineTo(cx + dx - Math.cos(a) * u * 6, cy + dy - Math.sin(a) * u * 6 - u * 4 * ag); ctx.stroke();
      }
    } else if (ob.type === "pro_fire") {
      ctx.globalCompositeOperation = "lighter";
      var Pf = 1.1 / spd;
      for (i = 0; i < N; i++) {
        ag = ((lt + rnd(i, 1) * Pf) % Pf) / Pf;
        x = cx + (rnd(i, 2) - 0.5) * u * 40 * (1 - ag) + Math.sin(lt * 9 * spd + i) * u * 3 * ag;
        y = cy - ag * u * 110;
        var fr = u * (14 * (1 - ag) + 3);
        var g = ctx.createRadialGradient(x, y, 0, x, y, fr);
        g.addColorStop(0, ag < 0.35 ? "rgba(255,240,180," + (0.7 * al) + ")" : rgba(p.col, 0.55 * al * (1 - ag)));
        g.addColorStop(1, "rgba(255,60,0,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, fr, 0, 6.2832); ctx.fill();
      }
    } else if (ob.type === "pro_smoke") {
      var Ps = 3.2 / spd;
      for (i = 0; i < N; i++) {
        ag = ((lt + rnd(i, 1) * Ps) % Ps) / Ps;
        x = cx + (rnd(i, 2) - 0.5) * u * 30 + Math.sin(lt * 0.8 + i) * u * 12 * ag + ag * u * 30;
        y = cy - ag * u * 160;
        var sr = u * (10 + ag * 46);
        var gs = ctx.createRadialGradient(x, y, 0, x, y, sr);
        gs.addColorStop(0, rgba(p.col, 0.32 * al * Math.sin(ag * Math.PI))); gs.addColorStop(1, rgba(p.col, 0));
        ctx.fillStyle = gs; ctx.beginPath(); ctx.arc(x, y, sr, 0, 6.2832); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* objects: keyframes on ordinary objects, particle layers drawn in place, post VFX skipped here */
  if (typeof window.drawObj === "function") {
    var baseObj = window.drawObj;
    window.drawObj = function (ctx, W, Hh, ob, t) {
      if (isHx(ob)) { try { HX.draw(ctx, W, Hh, ob, t, look(ob, t), pa(ob)); } catch (e) {} return; }
      if (isPro(ob)) { if (!POST[ob.type]) { try { drawParticles(ctx, W, Hh, ob, t); } catch (e) {} } else if (ob.b > 1e8) previewPost(ctx, W, Hh, ob, t); return; }
      var k = ob && ob.kf ? kfAt(ob, t) : null;
      if (!k) return baseObj.apply(this, arguments);
      var cx = W * (+ob.x || 50) / 100, cy = Hh * (+ob.y || 50) / 100;
      ctx.save(); ctx.globalAlpha *= clamp(k.o, 0, 1);
      ctx.translate(cx + k.x / 100 * W, cy + k.y / 100 * Hh); ctx.rotate(k.r * D2R); var kq = clamp(k.q == null ? 1 : k.q, 0.2, 3); ctx.scale(k.s / Math.sqrt(kq), k.s * kq); ctx.translate(-cx, -cy);
      try { baseObj.call(this, ctx, W, Hh, ob, t); } finally { ctx.restore(); }
    };
  }
  // the Objects tab preview calls drawObj with b = 1e9: show the post effect on its small canvas
  function previewPost(ctx, W, Hh, ob, t) { try { postOne(ctx, W, Hh, ob, t); } catch (e) {} }

  /* ---------------- post effects (after the whole frame) ---------------- */
  var tmp = null, tctx = null, sm = null, smx = null;
  function copyOf(ctx, W, Hh) {
    if (!tmp) { tmp = document.createElement("canvas"); tctx = tmp.getContext("2d"); }
    if (tmp.width !== W || tmp.height !== Hh) { tmp.width = W; tmp.height = Hh; }
    tctx.clearRect(0, 0, W, Hh); tctx.drawImage(ctx.canvas, 0, 0, W, Hh, 0, 0, W, Hh);
    return tmp;
  }
  function small(src, W, Hh, f) {
    if (!sm) { sm = document.createElement("canvas"); smx = sm.getContext("2d"); }
    var w = Math.max(2, Math.round(W / f)), h = Math.max(2, Math.round(Hh / f));
    if (sm.width !== w || sm.height !== h) { sm.width = w; sm.height = h; }
    smx.clearRect(0, 0, w, h); smx.drawImage(src, 0, 0, W, Hh, 0, 0, w, h);
    return sm;
  }
  function postOne(ctx, W, Hh, ob, t) {
    var p = pa(ob), k = look(ob, t), lt = Math.max(0, t - ob.a) + (+ob.off || 0), dur = Math.max(0.1, ob.b - ob.a);
    var al = (ob.b > 1e8 ? 1 : edge(t, ob.a, ob.b)) * clamp(k.o, 0, 1), I = clamp(p.int, 0, 3), spd = Math.max(0.05, p.spd);
    var cx = W * ((+ob.x || 50) + k.x) / 100, cy = Hh * ((+ob.y || 50) + k.y) / 100, m = Math.min(W, Hh), sc = (ob.s || 100) / 100 * k.s * p.size, i;
    if (al <= 0) return;
    ctx.save();
    switch (ob.type) {
      case "pro_glow": {
        var c = copyOf(ctx, W, Hh), s1 = small(c, W, Hh, 8);
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.45 * I * al; ctx.imageSmoothingEnabled = true;
        ctx.drawImage(s1, 0, 0, s1.width, s1.height, 0, 0, W, Hh);
        ctx.globalAlpha = 0.25 * I * al; ctx.drawImage(s1, 0, 0, s1.width, s1.height, -W * 0.02, -Hh * 0.02, W * 1.04, Hh * 1.04);
        break;
      }
      case "pro_leak": {
        ctx.globalCompositeOperation = "screen";
        for (i = 0; i < 2; i++) {
          var lx = W * (0.5 + 0.6 * Math.sin(lt * 0.35 * spd + i * 2.1)), ly = Hh * (0.3 + 0.4 * Math.cos(lt * 0.27 * spd + i)), lr = m * (0.7 + 0.3 * Math.sin(lt * 0.5 + i)) * sc;
          var g = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
          g.addColorStop(0, rgba(i ? "#ffd27a" : p.col, 0.55 * I * al)); g.addColorStop(1, rgba(p.col, 0));
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
        }
        break;
      }
      case "pro_flare": {
        ctx.globalCompositeOperation = "lighter";
        var fr = m * 0.12 * sc, gf = ctx.createRadialGradient(cx, cy, 0, cx, cy, fr * 2.4);
        gf.addColorStop(0, "rgba(255,255,255," + (0.95 * al * Math.min(1, I)) + ")"); gf.addColorStop(0.25, rgba(p.col, 0.6 * al * I)); gf.addColorStop(1, rgba(p.col, 0));
        ctx.fillStyle = gf; ctx.beginPath(); ctx.arc(cx, cy, fr * 2.4, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = rgba(p.col, 0.35 * al * I); ctx.lineWidth = Math.max(1, m * 0.004);
        ctx.beginPath(); ctx.moveTo(cx - fr * 5, cy); ctx.lineTo(cx + fr * 5, cy); ctx.stroke();
        var vx = W / 2 - cx, vy = Hh / 2 - cy, RS = [[0.5, 0.25, "#7fd0ff"], [0.9, 0.12, "#ffb36b"], [1.3, 0.35, "#a0ffb0"], [1.7, 0.18, "#ff8ad0"]];
        RS.forEach(function (r) { var gx = cx + vx * r[0] * 2, gy = cy + vy * r[0] * 2, gr = fr * r[1] * 2.2, g2 = ctx.createRadialGradient(gx, gy, gr * 0.6, gx, gy, gr); g2.addColorStop(0, rgba(r[2], 0)); g2.addColorStop(0.8, rgba(r[2], 0.22 * al * I)); g2.addColorStop(1, rgba(r[2], 0)); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, 6.2832); ctx.fill(); });
        break;
      }
      case "pro_shake": {
        var amp = m * 0.025 * I * al * p.size, f = 14 * spd;
        var sx = (Math.sin(lt * f * 1.3) + Math.sin(lt * f * 2.7 + 1)) * 0.5 * amp, sy = (Math.cos(lt * f * 1.7) + Math.sin(lt * f * 3.1 + 2)) * 0.5 * amp;
        var c2 = copyOf(ctx, W, Hh), z = 1 + (amp * 2.2) / m;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(c2, 0, 0, W, Hh, sx - (z - 1) * W / 2, sy - (z - 1) * Hh / 2, W * z, Hh * z);
        break;
      }
      case "pro_flash": {
        var per = Math.max(0.15, 1 / spd), ph = (lt % per) / per, fa = Math.exp(-ph * 6) * I * al;
        ctx.fillStyle = rgba(p.col, Math.min(1, fa)); ctx.fillRect(0, 0, W, Hh);
        break;
      }
      case "pro_glitch": {
        var st = Math.floor(lt * 14 * spd), on = rnd(st, 9) < 0.55 * Math.min(1, I) + 0.1;
        if (!on) break;
        var c3 = copyOf(ctx, W, Hh), nS = 3 + Math.floor(rnd(st, 1) * 6);
        for (i = 0; i < nS; i++) {
          var y0 = rnd(st, i * 3 + 2) * Hh, hh = Hh * (0.02 + rnd(st, i * 3 + 3) * 0.09), off = (rnd(st, i * 3 + 4) - 0.5) * W * 0.12 * I;
          ctx.drawImage(c3, 0, y0, W, hh, off, y0, W, hh);
          ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = rgba(i % 2 ? "#00e5ff" : p.col, 0.18 * al); ctx.fillRect(0, y0, W, hh * 0.4); ctx.globalCompositeOperation = "source-over";
        }
        ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.35 * al;
        ctx.drawImage(c3, 0, 0, W, Hh, m * 0.006 * I, 0, W, Hh);
        break;
      }
      case "pro_speed": {
        ctx.strokeStyle = rgba(p.col, 0.6 * al * Math.min(1, I)); ctx.lineCap = "round";
        var n = Math.round(30 + p.amt * 0.9), fr2 = Math.floor(lt * 20 * spd);
        for (i = 0; i < n; i++) {
          var an = rnd(i, fr2 % 7 + 1) * 6.2832, r0 = m * (0.32 + rnd(i, fr2 % 5 + 11) * 0.25) * sc, r1 = Math.hypot(W, Hh);
          ctx.lineWidth = Math.max(1, m * 0.004 * (0.5 + rnd(i, 4)));
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.stroke();
        }
        break;
      }
      case "pro_burst": {
        var bp = Math.min(1, lt * spd / 1.2); if (bp >= 1) break;
        ctx.globalCompositeOperation = "lighter";
        var R = m * 0.45 * sc * (0.15 + bp), gb = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        gb.addColorStop(0, "rgba(255,250,220," + ((1 - bp) * al) + ")"); gb.addColorStop(0.35, rgba(p.col, 0.8 * (1 - bp) * al * Math.min(1, I))); gb.addColorStop(1, rgba("#ff3d00", 0));
        ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = rgba("#ffffff", 0.7 * (1 - bp) * al); ctx.lineWidth = m * 0.012 * (1 - bp);
        ctx.beginPath(); ctx.arc(cx, cy, R * 1.15, 0, 6.2832); ctx.stroke();
        ctx.globalCompositeOperation = "source-over";
        for (i = 0; i < 26; i++) { var da = rnd(i, 1) * 6.2832, dv = R * (0.8 + rnd(i, 2) * 0.9); ctx.fillStyle = rgba(i % 3 ? "#5a3a22" : p.col, (1 - bp) * al); ctx.beginPath(); ctx.arc(cx + Math.cos(da) * dv, cy + Math.sin(da) * dv + bp * bp * m * 0.1, m * 0.008 * (1 - bp * 0.5), 0, 6.2832); ctx.fill(); }
        if (bp < 0.15) { ctx.fillStyle = "rgba(255,255,255," + (0.6 * (1 - bp / 0.15) * al) + ")"; ctx.fillRect(0, 0, W, Hh); }
        break;
      }
      case "pro_light": {
        if (on3()) break; // 3D mode: a real light in the 3D scene instead
        ctx.globalCompositeOperation = "lighter";
        if (p.kind === "dir") {
          var gl = ctx.createLinearGradient(cx, 0, W / 2, Hh);
          gl.addColorStop(0, rgba(p.col, 0.4 * I * al)); gl.addColorStop(1, rgba(p.col, 0));
          ctx.fillStyle = gl; ctx.fillRect(0, 0, W, Hh);
        } else {
          var lr2 = m * 0.45 * sc, gp = ctx.createRadialGradient(cx, cy, 0, cx, cy, lr2);
          gp.addColorStop(0, rgba(p.col, 0.55 * I * al)); gp.addColorStop(1, rgba(p.col, 0));
          ctx.fillStyle = gp; ctx.beginPath(); ctx.arc(cx, cy, lr2, 0, 6.2832); ctx.fill();
        }
        break;
      }
      case "pro_vig": {
        var gv = ctx.createRadialGradient(W / 2, Hh / 2, m * 0.3 / Math.max(0.3, p.size), W / 2, Hh / 2, Math.hypot(W, Hh) * 0.55);
        gv.addColorStop(0, rgba(p.col, 0)); gv.addColorStop(1, rgba(p.col, Math.min(1, 0.75 * I * al)));
        ctx.fillStyle = gv; ctx.fillRect(0, 0, W, Hh);
        break;
      }
      case "pro_grade": {
        var a1 = Math.min(1, I) * al;
        var G = {
          warm: [["soft-light", "#ff9a3c", 0.45]], cool: [["soft-light", "#3c8cff", 0.45]],
          teal: [["soft-light", "#00a5a5", 0.35], ["soft-light", "#ff8c3a", 0.25]],
          noir: [["saturation", "#808080", 1], ["soft-light", "#000000", 0.25]],
          sepia: [["saturation", "#808080", 1], ["color", "#a5743a", 0.55]],
          night: [["multiply", "#3a4f8f", 0.55], ["soft-light", "#1a2a6c", 0.4]],
          vivid: [["saturation", "#ff0000", 0.25], ["soft-light", "#ffffff", 0.15]]
        }[p.preset] || [["soft-light", p.col, 0.45]];
        G.forEach(function (gg) { ctx.globalCompositeOperation = gg[0]; ctx.globalAlpha = gg[2] * a1; ctx.fillStyle = gg[1]; ctx.fillRect(0, 0, W, Hh); });
        break;
      }
    }
    ctx.restore();
  }
  var ORDER = { pro_grade: 0, pro_light: 1, pro_glow: 2, pro_leak: 3, pro_flare: 4, pro_speed: 5, pro_burst: 6, pro_vig: 7, pro_flash: 8, pro_glitch: 9, pro_shake: 10 };
  function on3() { var s = S(); return !!(s && s.v3 && s.v3.on && window.HS3D && window.HS3D.ready && window.HS3D.ready()); }

  /* ---------------- camera keys ---------------- */
  var curT = 0;
  function camKf() { var s = S(); return s && s.v3 && s.v3.ck && hasKeys(s.v3.ck) ? s.v3.ck : null; }
  function camAt(t) {
    var ck = camKf(); if (!ck) return null;
    return { z: sample(ck.z, t, CAMCH.z.d), h: sample(ck.h, t, CAMCH.h.d), o: sample(ck.o, t, CAMCH.o.d), r: sample(ck.r, t, 0), x: sample(ck.x, t, 0), y: sample(ck.y, t, 0) };
  }
  // 3D: mm3d reads this when it places its camera
  window.HSproCam = function () {
    var s = S(), c = camAt(curT); if (!c) return null;
    var base = (s && s.v3 && s.v3.cam) || {};
    return { angle: base.angle || "front", zoom: (+base.zoom || 1) * c.z, height: (+base.height || 0) + c.h, orbit: c.o, roll: c.r, track: c.x, aim: c.y };
  };
  // 3D lights from Light layers on screen at the current time
  window.HSproLights = function () {
    var out = [], t = curT;
    (window.objs || []).forEach(function (ob) {
      if (ob.type !== "pro_light" || t < ob.a || t >= ob.b) return;
      var p = pa(ob), k = look(ob, t);
      var f = function (v, d) { return num(v) ? +v : d; }; // v105: only real numbers reach the 3D lights
      out.push({ kind: p.kind === "dir" ? "dir" : "point", col: p.col, int: f(clamp(f(p.int, 1), 0, 3) * clamp(f(k.o, 1), 0, 1) * edge(t, ob.a, ob.b) * clamp(f(k.s, 1), 0, 10), 0), x: clamp(((+ob.x || 50) + f(k.x, 0)) / 100, 0, 1), y: clamp(((+ob.y || 50) + f(k.y, 0)) / 100, 0, 1), h: f(p.h, 2.2) || 2.2 });
    });
    return out;
  };

  window.HSpro = {
    pre: function (t) { curT = t; },
    post: function (ctx, W, Hh, t) {
      curT = t;
      var L = (window.objs || []).filter(function (ob) { return isPro(ob) && POST[ob.type] && t >= ob.a && t < ob.b; });
      // 2D camera keys: pan / zoom the finished frame (3D moves the real camera instead)
      var c = !on3() ? camAt(t) : null;
      if (c && (Math.abs(c.z - 1) > 1e-3 || Math.abs(c.o) > 1e-3 || Math.abs(c.h) > 1e-3)) {
        var cp = copyOf(ctx, W, Hh), z = Math.max(0.2, c.z), dx = -c.o / 90 * W * 0.25, dy = c.h * Hh * 0.06;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, Hh);
        ctx.drawImage(cp, 0, 0, W, Hh, W / 2 - W * z / 2 + dx * z, Hh / 2 - Hh * z / 2 + dy * z, W * z, Hh * z); ctx.restore();
      }
      if (!L.length) return;
      L.sort(function (a, b) { return (ORDER[a.type] || 0) - (ORDER[b.type] || 0); });
      for (var i = 0; i < L.length; i++) { try { postOne(ctx, W, Hh, L[i], t); } catch (e) {} }
    },
    split: function (r, n, cut) { try { splitKf(r, n, cut, CH); } catch (e) {} },
    kfAt: kfAt, sample: sample, names: NAMES, isPro: isPro, CH: CH, CAMCH: CAMCH, EASES: EASES, setKey: setKey, allTimes: allTimes
  };

  /* names in the Objects list and timeline bars */
  function regNames() {
    if (window.HSobjects && window.HSobjects.names) { for (var k in NAMES) window.HSobjects.names[k] = NAMES[k]; if (window.HSobjects.fullw) for (var f in FULLW) window.HSobjects.fullw[f] = 1; }
  }
  regNames();

  /* ---------------- UI ---------------- */
  var css = document.createElement("style");
  css.textContent = [
    ".mm-pro-panel{display:none;flex-direction:column;gap:8px;background:#1c1c1e;border-radius:14px;padding:10px;}",
    "body.mm-pro .mm-pro-panel{display:flex;}",
    ".mm-st .mm-pro-panel{display:flex;}",
    ".mm-pro-tabs{display:flex;gap:4px;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;overscroll-behavior-x:contain;touch-action:pan-x;scrollbar-width:none;scroll-behavior:smooth}",
    ".mm-pro-tabs::-webkit-scrollbar{display:none;width:0;height:0}",
    ".mm-pro-tabs.mm-more{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}",
    ".mm-pro-tabs button{flex:0 0 auto;min-width:0;white-space:nowrap;scroll-snap-align:start;border:0;border-radius:8px;padding:5px 9px;background:#2c2c2e;color:#fff;font-size:12px;font-weight:600;cursor:pointer}",
    ".mm-pro-tabs button[aria-selected=true]{background:#fff;color:#000}",
    ".mm-pro-sec{display:none;flex-direction:column;gap:8px}.mm-pro-sec.is-on{display:flex}",
    ".mm-pro-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}",
    ".mm-pro-ch{display:grid;grid-template-columns:72px 1fr 54px 24px;gap:6px;align-items:center;font-size:13px}",
    ".mm-pro-ch input[type=range]{width:100%;margin:0}",
    ".mm-pro-ch b{font-weight:600}.mm-pro-ch em{font-style:normal;font:12px ui-monospace,monospace;color:#c7c7cc;text-align:right}",
    ".mm-pro-ch i{font-style:normal;color:#555;text-align:center;font-size:15px}.mm-pro-ch i.on{color:#ffd60a}",
    ".mm-pro-note{font-size:12px;color:#c7c7cc;margin:0}",
    ".mm-pro-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}",
    ".mm-pro-grid button{border:0;border-radius:10px;padding:9px 6px;background:#2c2c2e;color:#fff;font-size:13px;cursor:pointer}",
    ".mm-pro-grid button:active{background:#3a3a3c}",
    "#mmgraph{width:100%;height:150px;background:#0e0e10;border-radius:10px;touch-action:none;display:block}",
    ".mm-pro-panel select,.mm-pro-panel input[type=color]{background:#e5e5ea;color:#000;border:0;border-radius:8px;padding:4px 6px;font-size:13px}",
    ".mm-pro-panel input[type=color]{width:40px;height:28px;padding:0}",
    ".x-lbar .x-kd{position:absolute;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;background:#ffd60a;transform:rotate(45deg);border:1px solid #000;pointer-events:none;z-index:2}",
    "#mmprobtn[aria-pressed=true]{background:#ffd60a;color:#000}",
    // landscape Pro layout: preview centre-left, tools at the side, timeline across the bottom
    "#mmprobot{display:none}",
    "body.x-land.mm-pro .x-app{grid-template-columns:minmax(0,1.4fr) minmax(260px,1fr);grid-template-rows:minmax(0,1fr) minmax(110px,40%);}",
    "body.x-land.mm-pro .x-left{grid-column:1;grid-row:1}",
    "body.x-land.mm-pro .x-right{grid-column:2;grid-row:1 / span 2}",
    "body.x-land.mm-pro #mmprobot{display:block;grid-column:1;grid-row:2;min-height:0;overflow:auto;overscroll-behavior:contain}",
    "body.x-land.mm-pro #mmprobot .x-tlbox{margin:0}",
    "body.x-land.mm-pro .x-right > *{flex:none}",
    "body.x-land.mm-pro .x-right > .x-bar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}",
    "body.x-land.mm-pro .x-right > .x-bar .x-btn{min-height:38px;padding-top:4px;padding-bottom:4px}",
    "body.x-land.mm-pro .x-right > .x-home .x-btn{min-height:38px}"
  ].join("\n");
  document.head.appendChild(css);

  var panel = document.createElement("section");
  panel.className = "mm-pro-panel"; panel.id = "mmpro"; panel.setAttribute("aria-label", "Pro tools");
  var TABS = [["keys", "Keys"], ["graph", "Graph"], ["lights", "Lights"], ["parts", "Particles"], ["vfx", "VFX"], ["hero", "Hero FX"], ["layer", "Layer"]];
  panel.innerHTML =
    '<div class="mm-pro-row" style="justify-content:space-between"><span class="x-pill">Pro tools</span><span class="mm-pro-note" id="mmptgt">Select a layer</span></div>' +
    '<div class="mm-pro-tabs" role="tablist">' + TABS.map(function (t, i) { return '<button type="button" role="tab" data-pt="' + t[0] + '" aria-selected="' + (i ? "false" : "true") + '">' + t[1] + "</button>"; }).join("") + "</div>" +
    // keys
    '<div class="mm-pro-sec is-on" data-ps="keys">' +
      '<div class="mm-pro-row"><label class="x-lab">Animate <select id="mmpwho"><option value="layer">Selected layer</option><option value="cam">Camera</option></select></label>' +
      '<button class="x-btn x-btn--small" type="button" id="mmpprev" aria-label="Previous key">◀ Key</button><button class="x-btn x-btn--small" type="button" id="mmpnext" aria-label="Next key">Key ▶</button></div>' +
      '<div id="mmpch"></div>' +
      '<div class="mm-pro-row"><button class="x-btn x-btn--small" type="button" id="mmpkey">◆ Key all here</button><button class="x-btn x-btn--small" type="button" id="mmpdel">Delete keys here</button><button class="x-btn x-btn--small" type="button" id="mmpclr">Clear all keys</button></div>' +
      '<div class="mm-pro-row"><label class="x-lab">Ease <select id="mmpease">' + Object.keys(EASES).map(function (k) { return '<option value="' + k + '">' + EASES[k] + "</option>"; }).join("") + '</select></label><span class="mm-pro-note">for keys at the playhead</span></div>' +
      '<p class="mm-pro-note">Move a slider to set a key at the playhead (auto-key). Keys move with the layer; ◆ marks show on its timeline bar.</p>' +
    "</div>" +
    // graph
    '<div class="mm-pro-sec" data-ps="graph">' +
      '<div class="mm-pro-row"><label class="x-lab">Curve <select id="mmgch"></select></label><span class="mm-pro-note" id="mmginfo"></span></div>' +
      '<canvas id="mmgraph" width="600" height="150" aria-label="Graph editor"></canvas>' +
      '<div class="mm-pro-row" id="mmgease">' + Object.keys(EASES).map(function (k) { return '<button class="x-btn x-btn--small" type="button" data-ge="' + k + '">' + EASES[k] + "</button>"; }).join("") + '<button class="x-btn x-btn--small" type="button" data-ge="del">Delete key</button></div>' +
      '<p class="mm-pro-note">Drag a key left/right (time) or up/down (value). Tap a key, then pick its ease. Double-tap empty space to add a key.</p>' +
    "</div>" +
    // lights
    '<div class="mm-pro-sec" data-ps="lights">' +
      '<div class="mm-pro-grid"><button type="button" data-add="pro_light" data-k="point">+ Point light</button><button type="button" data-add="pro_light" data-k="dir">+ Directional light</button><button type="button" data-add="pro_vig">+ Vignette</button><button type="button" data-add="pro_grade">+ Colour grade</button></div>' +
      '<p class="mm-pro-note">In 3D view, lights light the 3D people (colour, intensity, position, height). In 2D they draw a soft light overlay. Vignette and colour grade work in both.</p>' +
    "</div>" +
    '<div class="mm-pro-sec" data-ps="parts"><div class="mm-pro-grid">' + PARTS.map(function (k) { return '<button type="button" data-add="' + k + '">+ ' + NAMES[k] + "</button>"; }).join("") + '</div><p class="mm-pro-note">Each emitter is a timeline layer: drag, trim, split, duplicate. Tune it in the Layer tab.</p></div>' +
    '<div class="mm-pro-sec" data-ps="vfx"><div class="mm-pro-grid">' + VFX.map(function (k) { return '<button type="button" data-add="' + k + '">+ ' + NAMES[k] + "</button>"; }).join("") + '</div><p class="mm-pro-note">Effects are timeline layers too and are drawn over the finished frame, in the preview and the MP4 export.</p></div>' +
    '<div class="mm-pro-sec" data-ps="hero"><div class="mm-pro-grid mm-pro-hx">' + (HX ? HX.buttons() : "") + '</div><p class="mm-pro-note">Hero and cartoon effects as one-tap layers at the playhead. With a character selected on the timeline the effect follows that character (blast from the hand, laser from the eyes, stars over the head). Tune colour, size, speed and direction in the Layer tab.</p></div>' +
    '<div class="mm-pro-sec" data-ps="layer"><div id="mmplay"></div></div>';

  var right = document.querySelector(".x-right");
  if (right) right.insertBefore(panel, right.firstChild);
  var bar = document.querySelector(".x-bar");
  var pbtn = document.createElement("button"); pbtn.className = "x-btn"; pbtn.id = "mmprobtn"; pbtn.type = "button"; pbtn.textContent = "Pro"; pbtn.setAttribute("aria-pressed", "false"); pbtn.setAttribute("aria-label", "Pro mode");
  if (bar) { var rot = $("rotate"); if (rot) bar.insertBefore(pbtn, rot); else bar.appendChild(pbtn); }
  var app = document.querySelector(".x-app"), bot = document.createElement("div"); bot.id = "mmprobot"; if (app) app.appendChild(bot);
  var tlHome = null;

  var proOn = false;
  // v63: Pro is a separate studio now, so the editor always starts in its normal layout
  try { localStorage.removeItem("mm-pro"); } catch (e) {}
  // landscape Pro layout: the title bar and home strip move to the top of the tool column so the preview gets the height
  var homes = [];
  function moveTop(want) {
    var els = [document.querySelector(".x-bar"), $("home")];
    els.forEach(function (el, i) {
      if (!el || !right) return;
      if (want && el.parentNode !== right) { if (!homes[i]) { homes[i] = document.createComment("mmtop" + i); el.parentNode.insertBefore(homes[i], el); } right.insertBefore(el, panel); }
      else if (!want && homes[i] && el.parentNode === right) homes[i].parentNode.insertBefore(el, homes[i]);
    });
  }
  function placeTimeline() {
    var tl = $("tlbox"); if (!tl) return;
    var want = proOn && document.body.classList.contains("mm-pro") && document.body.classList.contains("x-land");
    moveTop(want);
    if (want && tl.parentNode !== bot) { if (!tlHome) { tlHome = document.createComment("tlbox"); tl.parentNode.insertBefore(tlHome, tl); } bot.appendChild(tl); after(); }
    else if (!want && tlHome && tl.parentNode === bot) { tlHome.parentNode.insertBefore(tl, tlHome); after(); }
  }
  function after() { setTimeout(function () { try { window.dispatchEvent(new Event("resize")); H().layoutTL(); } catch (e) {} }, 30); }
  function setPro(v) {
    proOn = !!v; document.body.classList.toggle("mm-pro", proOn);
    pbtn.setAttribute("aria-pressed", proOn ? "true" : "false");
    placeTimeline(); after(); refresh(true);
  }
  // v63: the Pro button opens the full-screen Pro studio (studio.js); the tools stay live only while it is open
  pbtn.addEventListener("click", function () {
    if (window.MMSTUDIO) { window.MMSTUDIO.open(); return; }
    setPro(!proOn);
  });
  function studioOn(v) { proOn = !!v; pbtn.setAttribute("aria-pressed", proOn ? "true" : "false"); layKey = ""; chKey = ""; refresh(true); }
  new MutationObserver(function () { placeTimeline(); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  // tabs
  var tab = "keys";
  panel.querySelector(".mm-pro-tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-pt]"); if (!b) return; tab = b.dataset.pt;
    Array.prototype.forEach.call(panel.querySelectorAll("[data-pt]"), function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
    Array.prototype.forEach.call(panel.querySelectorAll("[data-ps]"), function (x) { x.classList.toggle("is-on", x.dataset.ps === tab); });
    refresh(true);
  });
  function showTab(k) { var b = panel.querySelector('[data-pt="' + k + '"]'); if (b) b.click(); }

  /* target: the selected character/object layer, or the camera */
  function who() { return $("mmpwho").value; }
  function layer() { var L = window.HSlayers && window.HSlayers.sel && window.HSlayers.sel(); return L && L.ref ? L : null; }
  function target() {
    var h = H(); if (!h) return null;
    if (who() === "cam") { var s = h.S; if (!s.v3) s.v3 = { on: false, env: "park", cam: { angle: "front", zoom: 1, height: 0 } }; if (!s.v3.ck) s.v3.ck = {}; return { cam: true, kf: s.v3.ck, chs: CAMCH, lt: h.S.time, span: Math.max(0.1, h.S.duration || 0), name: "Camera" }; }
    var L = layer(); if (!L) return null;
    var r = L.ref; if (!r.kf || typeof r.kf !== "object") r.kf = {};
    var nm = L.kind === "char" ? (r.name || "Character") : (NAMES[r.type] || (window.HSobjects && window.HSobjects.names[r.type]) || r.type);
    return { ref: r, kind: L.kind, kf: r.kf, chs: CH, lt: clamp(h.S.time - r.a, 0, r.b - r.a), span: Math.max(0.1, r.b - r.a), name: nm };
  }
  function changed() {
    var h = H(); if (!h) return;
    try { if (window.HS3D && window.HS3D.mod && window.HS3D.mod()) window.HS3D.mod().invalidate(); } catch (e) {}
    try { h.drawNow(); } catch (e) {}
    // the undo watcher listens for input/change/click; nudge it for drags on the graph
    try { document.dispatchEvent(new Event("change")); } catch (e) {}
    marks(true);
  }

  /* channel sliders */
  var chKey = "";
  function buildCh(T) {
    var k = T ? (T.cam ? "cam" : "layer") : "none"; if (k === chKey) return; chKey = k;
    var box = $("mmpch"); if (!T) { box.innerHTML = '<p class="mm-pro-note">Select a character or object on the timeline (or choose Camera).</p>'; return; }
    box.innerHTML = Object.keys(T.chs).map(function (c) { var d = T.chs[c]; return '<label class="mm-pro-ch"><b>' + d.n + '</b><input type="range" data-ch="' + c + '" min="' + d.min + '" max="' + d.max + '" step="' + d.st + '" value="' + d.d + '" aria-label="' + d.n + '" /><em data-cv="' + c + '"></em><i data-ck="' + c + '">◆</i></label>'; }).join("");
  }
  function fmt(c, v, T) { var d = T.chs[c]; return (Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(2)) + d.u; }
  function syncCh(T, force) {
    if (!T) return;
    Array.prototype.forEach.call($("mmpch").querySelectorAll("input[data-ch]"), function (inp) {
      var c = inp.dataset.ch, v = sample(T.kf[c], T.lt, T.chs[c].d);
      if (force || document.activeElement !== inp) inp.value = v;
      var em = $("mmpch").querySelector('[data-cv="' + c + '"]'); if (em) em.textContent = fmt(c, +inp.value, T);
      var ik = $("mmpch").querySelector('[data-ck="' + c + '"]'); if (ik) ik.classList.toggle("on", keyAt(T.kf, c, T.lt) >= 0);
    });
    var e = null; for (var c in T.kf) { var i = keyAt(T.kf, c, T.lt); if (i >= 0) { e = T.kf[c][i][2]; break; } }
    $("mmpease").disabled = !e; if (e) $("mmpease").value = e;
  }
  panel.addEventListener("input", function (e) {
    var inp = e.target.closest && e.target.closest("input[data-ch]"); if (!inp) return;
    var T = target(); if (!T) return;
    try { H().editStart(); } catch (er) {}
    setKey(T.kf, inp.dataset.ch, T.lt, +inp.value);
    syncCh(T); changed();
  });
  $("mmpkey").addEventListener("click", function () {
    var T = target(); if (!T) { toast("Select a layer first"); return; }
    Object.keys(T.chs).forEach(function (c) { setKey(T.kf, c, T.lt, sample(T.kf[c], T.lt, T.chs[c].d)); });
    syncCh(T, true); changed(); toast("Keyed all at " + (T.cam ? T.lt : T.ref.a + T.lt).toFixed(2) + "s");
  });
  $("mmpdel").addEventListener("click", function () {
    var T = target(); if (!T) return; var n = 0;
    for (var c in T.kf) { var i = keyAt(T.kf, c, T.lt); if (i >= 0) { T.kf[c].splice(i, 1); n++; } }
    syncCh(T, true); changed(); toast(n ? "Keys deleted" : "No key at the playhead");
  });
  $("mmpclr").addEventListener("click", function () {
    var T = target(); if (!T) return; if (!hasKeys(T.kf)) { toast("No keys"); return; }
    if (!confirm("Clear every key on " + T.name + "?")) return;
    for (var c in T.kf) T.kf[c] = [];
    syncCh(T, true); changed(); toast("All keys cleared");
  });
  $("mmpease").addEventListener("change", function () {
    var T = target(); if (!T) return;
    for (var c in T.kf) { var i = keyAt(T.kf, c, T.lt); if (i >= 0) T.kf[c][i][2] = this.value; }
    changed(); drawGraph();
  });
  function jump(dir) {
    var T = target(); if (!T) return; var ts = allTimes(T.kf), base = T.cam ? 0 : T.ref.a, cur = T.lt, to = null;
    ts.forEach(function (x) { if (dir > 0 && x > cur + 1e-3 && to === null) to = x; if (dir < 0 && x < cur - 1e-3) to = x; });
    if (to === null) { toast("No more keys"); return; }
    H().seek(base + to);
    setTimeout(function () { refresh(true); }, 30);
  }
  $("mmpprev").addEventListener("click", function () { jump(-1); });
  $("mmpnext").addEventListener("click", function () { jump(1); });
  $("mmpwho").addEventListener("change", function () { refresh(true); });

  /* graph editor */
  var gsel = null, gdrag = null, gch = null, lastTap = 0;
  function gChs(T) {
    var sel = $("mmgch"), want = Object.keys(T.chs).join(",");
    if (sel.dataset.k !== want) { sel.dataset.k = want; sel.innerHTML = Object.keys(T.chs).map(function (c) { return '<option value="' + c + '">' + T.chs[c].n + "</option>"; }).join(""); }
    return sel.value;
  }
  function gRange(T, c) {
    var L = T.kf[c] || [], d = T.chs[c], lo = d.d, hi = d.d;
    L.forEach(function (k) { lo = Math.min(lo, k[1]); hi = Math.max(hi, k[1]); });
    var pad = Math.max((hi - lo) * 0.2, (d.max - d.min) * 0.05); return [lo - pad, hi + pad];
  }
  function gMap(T, c, cv) {
    var R = gRange(T, c), W = cv.width, Hh = cv.height, P = 14;
    return { tx: function (t) { return P + t / T.span * (W - 2 * P); }, ty: function (v) { return Hh - P - (v - R[0]) / (R[1] - R[0]) * (Hh - 2 * P); },
      ft: function (x) { return clamp((x - P) / (W - 2 * P) * T.span, 0, T.span); }, fv: function (y) { return R[0] + (Hh - P - y) / (Hh - 2 * P) * (R[1] - R[0]); }, R: R };
  }
  function drawGraph() {
    var cv = $("mmgraph"); if (!cv || tab !== "graph") return;
    var T = target(), g = cv.getContext("2d"), r = gRect(cv);
    if (r.width && Math.abs(cv.width - Math.round(r.width)) > 2) { cv.width = Math.round(r.width); cv.height = 150; }
    var W = cv.width, Hh = cv.height; g.clearRect(0, 0, W, Hh);
    if (!T) { g.fillStyle = "#8e8e93"; g.font = "13px system-ui"; g.fillText("Select a layer or Camera", 14, 24); $("mmginfo").textContent = ""; return; }
    var c = gChs(T); gch = c; var M = gMap(T, c, cv), L = T.kf[c] || [], d = T.chs[c];
    g.strokeStyle = "#2c2c2e"; g.lineWidth = 1;
    for (var i = 0; i <= 4; i++) { var yy = 14 + i * (Hh - 28) / 4; g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke(); }
    g.strokeStyle = "#48484a"; var y0 = M.ty(d.d); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, y0); g.lineTo(W, y0); g.stroke(); g.setLineDash([]);
    g.strokeStyle = "#0a84ff"; g.lineWidth = 2; g.beginPath();
    for (var x = 0; x <= W; x += 2) { var tt = M.ft(x), v = sample(L, tt, d.d), py = M.ty(v); if (x === 0) g.moveTo(x, py); else g.lineTo(x, py); }
    g.stroke();
    var px = M.tx(T.lt); g.fillStyle = "#ff453a"; g.fillRect(px - 1, 0, 2, Hh);
    L.forEach(function (k, j) { var kx = M.tx(k[0]), ky = M.ty(k[1]); g.save(); g.translate(kx, ky); g.rotate(Math.PI / 4); g.fillStyle = gsel === j ? "#ffd60a" : "#fff"; g.fillRect(-5, -5, 10, 10); g.restore(); });
    g.fillStyle = "#8e8e93"; g.font = "11px ui-monospace,monospace"; g.fillText(fmt(c, M.R[1], T), 4, 11); g.fillText(fmt(c, M.R[0], T), 4, Hh - 3);
    var sk = gsel != null && L[gsel];
    $("mmginfo").textContent = sk ? "Key " + (T.cam ? sk[0] : T.ref.a + sk[0]).toFixed(2) + "s = " + fmt(c, sk[1], T) + " · " + EASES[sk[2] || "lin"] : L.length + " key" + (L.length === 1 ? "" : "s");
  }
  // v99: in the app's own space (HS.lpt / HS.lrect), so the graph follows the finger in the CSS-turned landscape too
  function gRect(cv) { var H = window.HS; return H && H.lrect ? H.lrect(cv) : cv.getBoundingClientRect(); }
  function gPt(e) { var cv = $("mmgraph"), r = gRect(cv), H = window.HS, p = H && H.lpt ? H.lpt(e) : { x: e.clientX, y: e.clientY }; return { x: (p.x - r.left) * cv.width / r.width, y: (p.y - r.top) * cv.height / r.height }; }
  $("mmgraph").addEventListener("pointerdown", function (e) {
    var T = target(); if (!T) return; e.preventDefault();
    var c = gch || gChs(T), M = gMap(T, c, this), L = T.kf[c] || (T.kf[c] = []), p = gPt(e), hit = -1;
    L.forEach(function (k, j) { if (Math.hypot(M.tx(k[0]) - p.x, M.ty(k[1]) - p.y) < 14) hit = j; });
    var now = performance.now();
    if (hit < 0 && now - lastTap < 350) { try { H().editStart(); } catch (er) {} var nk = setKey(T.kf, c, M.ft(p.x), M.fv(p.y)); gsel = L.indexOf(nk); changed(); drawGraph(); lastTap = 0; return; }
    lastTap = now; gsel = hit >= 0 ? hit : null;
    if (hit >= 0) { gdrag = { id: e.pointerId, k: L[hit], c: c }; try { this.setPointerCapture(e.pointerId); } catch (er) {} try { H().editStart(); } catch (er) {} }
    drawGraph();
  });
  $("mmgraph").addEventListener("pointermove", function (e) {
    if (!gdrag || e.pointerId !== gdrag.id) return; var T = target(); if (!T) return;
    var M = gMap(T, gdrag.c, this), p = gPt(e), d = T.chs[gdrag.c];
    // v101: time snaps to the playhead and to the other keys (any channel) within 8 px, else to 0.05 s
    var nt = M.ft(p.x), sn = [T.lt].concat(allTimes(T.kf).filter(function (x) { return !(T.kf[gdrag.c] || []).some(function (k) { return Math.abs(k[0] - x) < 1e-4; }); })), bx = 8, st2 = null;
    sn.forEach(function (x) { var dx = Math.abs(M.tx(x) - p.x); if (dx < bx) { bx = dx; st2 = x; } });
    gdrag.snap = st2 != null; nt = st2 != null ? st2 : Math.round(nt / 0.05) * 0.05;
    var nv = M.fv(p.y); if (!num(nt) || !num(nv)) return; // v105: a hidden / zero-size graph gives NaN points
    gdrag.k[0] = +clamp(nt, 0, T.span).toFixed(3); gdrag.k[1] = +clamp(nv, d.min, d.max).toFixed(4);
    var L = T.kf[gdrag.c]; L.sort(function (a, b) { return a[0] - b[0]; }); gsel = L.indexOf(gdrag.k);
    try { H().drawNow(); } catch (er) {} drawGraph();
  });
  ["pointerup", "pointercancel"].forEach(function (ev) { $("mmgraph").addEventListener(ev, function (e) { if (gdrag && e.pointerId === gdrag.id) { gdrag = null; changed(); syncCh(target(), true); } }); });
  $("mmgease").addEventListener("click", function (e) {
    var b = e.target.closest("[data-ge]"); if (!b) return; var T = target(); if (!T || gch == null) return;
    var L = T.kf[gch] || []; if (gsel == null || !L[gsel]) { toast("Tap a key on the curve first"); return; }
    if (b.dataset.ge === "del") { L.splice(gsel, 1); gsel = null; } else L[gsel][2] = b.dataset.ge;
    changed(); drawGraph(); syncCh(T, true);
  });
  $("mmgch").addEventListener("change", function () { gsel = null; drawGraph(); });

  /* add Pro layers */
  function addLayer(type, kind) {
    var h = H(); if (!h) return;
    if (!h.S.kind) { toast("Add a video or a blank scene first"); return; }
    try { h.editStart(); } catch (e) {}
    var t = +h.S.time.toFixed(2), d = type === "pro_burst" || type === "pro_flash" ? 1.5 : 4;
    var ob = { type: type, a: t, b: +(t + d).toFixed(2), x: 50, y: type === "pro_fire" || type === "pro_smoke" || type === "pro_sparks" ? 75 : type === "pro_light" ? 30 : 50, s: 100, layer: "front", pa: {} };
    pa(ob); if (kind) ob.pa.kind = kind;
    if (window.HSobjects && window.HSobjects.insert) window.HSobjects.insert(ob, window.objs.length); else window.objs.push(ob);
    try { if (window.HSlayers) { window.HSlayers.draw(); window.HSlayers.select("obj", ob, true); } } catch (e) {}
    changed(); toast(NAMES[type] + (kind === "dir" ? " (directional)" : "") + " added at " + t.toFixed(1) + "s");
    showTab("layer");
  }
  if (HX) HX.onAdd = function () { if (proOn) { layKey = ""; showTab("layer"); } };
  panel.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-add]"); if (!b) return;
    addLayer(b.dataset.add, b.dataset.k);
  });

  /* Layer tab: settings of the selected Pro layer */
  var layKey = "";
  function buildLayer() {
    var L = layer(), box = $("mmplay"), ob = L && L.kind === "obj" && isPro(L.ref) ? L.ref : null;
    var k = ob ? ob.type + "|" + (window.objs.indexOf(ob)) : L ? "other" : "none"; if (k === layKey) return; layKey = k;
    if (!ob) { box.innerHTML = '<p class="mm-pro-note">' + (L ? "This layer has no Pro settings. Use the Keys tab to animate it." : "Pick a light, particle or effect layer in \"Work on\".") + "</p>"; return; }
    var p = pa(ob), rows = [];
    function rg(key, nm, min, max, st) { rows.push('<label class="mm-pro-ch"><b>' + nm + '</b><input type="range" data-pa="' + key + '" min="' + min + '" max="' + max + '" step="' + st + '" value="' + p[key] + '" aria-label="' + nm + '" /><em data-pv="' + key + '">' + (+p[key]).toFixed(2) + "</em><i></i></label>"); }
    var isP = PARTS.indexOf(ob.type) >= 0;
    if (isHx(ob)) {
      rg("size", "Size", 0.2, 4, 0.05); rg("spd", "Speed", 0.1, 4, 0.05); rg("int", "Strength", 0, 3, 0.05);
      var hid = HX.idOf(ob.type), cs = window.chars || [];
      rows.push('<div class="mm-pro-row">' + (p.col === "multi" ? '<label class="x-lab">Colours <select data-pa="col"><option value="multi">Party mix</option><option value="#ffd23f">Gold</option><option value="#ffffff">White</option><option value="#ff4d6d">Pink</option></select></label>' : '<label class="x-lab">Colour <input type="color" data-pa="col" value="' + (/^#[0-9a-f]{6}$/i.test(p.col) ? p.col : "#ffffff") + '" /></label>') +
        '<label class="x-lab">Direction <select data-pa="dir"><option value="auto">Facing</option><option value="r">Right →</option><option value="l">← Left</option></select></label>' +
        (hid === "impact" ? '<label class="x-lab">Text <select data-pa="txt">' + HX.TXT.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + "</option>"; }).join("") + "</select></label>" : "") + "</div>");
      rows.push('<div class="mm-pro-row"><label class="x-lab">Follow <select data-pa="fol"><option value="">No one (use X / Y)</option>' + cs.map(function (c) { return c.uid ? '<option value="' + esc(c.uid) + '">' + esc(c.name || "Character") + "</option>" : ""; }).join("") + "</select></label></div>");
      rows.push('<p class="mm-pro-note">' + esc(NAMES[ob.type]) + " · follows the chosen character (or sits at the object's X / Y). Keys move, scale and fade it.</p>");
      box.innerHTML = rows.join("");
      Array.prototype.forEach.call(box.querySelectorAll("select[data-pa]"), function (s) { s.value = p[s.dataset.pa] == null ? "" : p[s.dataset.pa]; });
      return;
    }
    if (isP || ob.type === "pro_speed") rg("amt", "Amount", 1, 100, 1);
    if (ob.type !== "pro_grade") rg("size", "Size", 0.2, 4, 0.05);
    if (isP || /leak|shake|flash|glitch|speed|burst/.test(ob.type)) rg("spd", "Speed", 0.1, 4, 0.05);
    rg("int", ob.type === "pro_light" ? "Intensity" : "Strength", 0, 3, 0.05);
    if (ob.type === "pro_light") rg("h", "Height (3D)", 0.2, 8, 0.1);
    rows.push('<div class="mm-pro-row">' + (ob.type !== "pro_grade" && !(ob.type === "pro_confetti") ? '<label class="x-lab">Colour <input type="color" data-pa="col" value="' + (/^#[0-9a-f]{6}$/i.test(p.col) ? p.col : "#ffffff") + '" /></label>' : "") +
      (ob.type === "pro_confetti" ? '<label class="x-lab">Colours <select data-pa="col"><option value="multi">Party mix</option><option value="#ffd23f">Gold</option><option value="#ffffff">White</option><option value="#ff4d6d">Pink</option></select></label>' : "") +
      (ob.type === "pro_light" ? '<label class="x-lab">Type <select data-pa="kind"><option value="point">Point</option><option value="dir">Directional</option></select></label>' : "") +
      (ob.type === "pro_grade" ? '<label class="x-lab">Look <select data-pa="preset">' + Object.keys(GRADES).map(function (g) { return '<option value="' + g + '">' + GRADES[g] + "</option>"; }).join("") + "</select></label>" : "") + "</div>");
    rows.push('<p class="mm-pro-note">' + esc(NAMES[ob.type]) + " · position and size also follow the object's X / Y / Size in the Edit tab, and Keys animate it.</p>");
    box.innerHTML = rows.join("");
    Array.prototype.forEach.call(box.querySelectorAll("select[data-pa]"), function (s) { s.value = p[s.dataset.pa]; });
  }
  $("mmplay").addEventListener("input", function (e) {
    var el = e.target.closest("[data-pa]"); if (!el) return; var L = layer(); if (!L || !isPro(L.ref)) return;
    var k = el.dataset.pa, p = pa(L.ref); p[k] = el.type === "range" ? +el.value : el.value;
    var em = $("mmplay").querySelector('[data-pv="' + k + '"]'); if (em) em.textContent = (+el.value).toFixed(2);
    changed();
  });
  $("mmplay").addEventListener("change", function (e) { var el = e.target.closest("select[data-pa]"); if (!el) return; var L = layer(); if (!L || !isPro(L.ref)) return; pa(L.ref)[el.dataset.pa] = el.value; changed(); });

  /* keyframe diamonds on timeline bars */
  var markSig = "";
  function marks(force) {
    var box = $("tllayers"); if (!box) return;
    var bars = box.querySelectorAll(".x-lbar"), sig = [];
    Array.prototype.forEach.call(bars, function (b) { var r = b._it && b._it.ref; sig.push(r && r.kf ? JSON.stringify(allTimes(r.kf)) + (r.b - r.a) : "-"); });
    sig = sig.join("|") + bars.length;
    var stale = false; Array.prototype.forEach.call(bars, function (b) { var r = b._it && b._it.ref; if (r && hasKeys(r.kf) && !b.querySelector(".x-kd")) stale = true; });
    if (!force && !stale && sig === markSig) return; markSig = sig;
    Array.prototype.forEach.call(bars, function (b) {
      Array.prototype.forEach.call(b.querySelectorAll(".x-kd"), function (x) { x.remove(); });
      var r = b._it && b._it.ref; if (!r || !hasKeys(r.kf)) return; var span = Math.max(0.01, r.b - r.a);
      allTimes(r.kf).forEach(function (t) { if (t < -1e-6 || t > span + 1e-6) return; var s = document.createElement("s"); s.className = "x-kd"; s.style.left = (t / span * 100) + "%"; b.appendChild(s); });
    });
  }

  /* refresh loop */
  var lastSel = null, lastT = -1;
  function refresh(force) {
    if (!proOn) return;
    var T = target(), L = layer();
    $("mmptgt").textContent = T ? T.name + (T.cam ? "" : " · " + T.ref.a.toFixed(1) + "–" + T.ref.b.toFixed(1) + "s") : "Select a layer";
    if (tab === "keys") { buildCh(T); syncCh(T, force); }
    if (tab === "graph") drawGraph();
    if (tab === "layer") buildLayer();
    if (L && L.ref !== lastSel && L.kind === "obj" && isPro(L.ref) && tab !== "layer" && tab !== "keys" && tab !== "graph") showTab("layer");
    lastSel = L && L.ref;
  }
  setInterval(function () {
    regNames(); marks(false);
    if (!proOn) return;
    var h = H(), t = h ? h.S.time : 0;
    if (t !== lastT || (layer() && layer().ref) !== lastSel) { lastT = t; refresh(false); }
  }, 250);
  proOn = false; document.body.classList.remove("mm-pro");
  window.MMPRO = {
    panel: panel, on: studioOn, refresh: function () { layKey = ""; chKey = ""; refresh(true); }, showTab: showTab, tab: function () { return tab; },
    setWho: function (v) { $("mmpwho").value = v === "cam" ? "cam" : "layer"; chKey = ""; layKey = ""; refresh(true); },
    names: NAMES, isPro: isPro, allTimes: allTimes, target: function () { return target(); }
  };
})();
