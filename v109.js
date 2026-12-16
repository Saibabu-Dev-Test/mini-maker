/* v109 · Video → Animation: sideways videos, sitting on the floor, the main person, kids sitting (window.MM109)
   Owner (real Realme RMX5116, v107/v108): a phone video shown SIDEWAYS (filmed turned) of a small girl sitting
   cross-legged on the floor eating from a plate, other kids partly in the picture → Mini Maker made an ADULT MAN
   FLOATING high in the air in a flailing sit pose.
   A. ROTATION: (1) on the phone, before reading, a few frames are read turned 0° / 90° / 270° (probe) and the reading is
      done the way the people stand upright (pixels turned: small reader canvas, look crops and face crops alike);
      (2) after reading (every path, also tests): when the main person's body axis (hips → shoulders) lies ~90° off for
      most frames, every pose (picture points, world points) and look crop is turned back (prep); (3) the sheet has
      "↻ Rotate video" (Auto → 90° → 180° → 270° → 0°): reads again turned that way.
   B. SITTING ON THE FLOOR: hips about as low as the knees / feet, knees bent, body upright → a "Sit on floor" part
      (v103 floorsit.js cross-legged / hug knees): the hips sit ON the ground (3D floorLayer + 2D), no float. The hips
      path stays still while seated, the height (root.y) is 0 there.
   C. GROUND: root.y (jumps) only where the legs are in the picture and a real take-off is seen (a "jump" part); a
      partial body / bad scale never lifts the character.
   D. MAIN PERSON: people cut by the picture's edge (few points inside, box on the edge) are dropped when a clearer
      person is there; an.main = the largest / most central / most visible person.
   E. EATING: a hand going to the mouth again and again → "eat" moments (✦) and "Sitting (eating)"; the arms are the
      video's own moves (no new library action).
   The look (v108.js bodyKid / lookOf, changed in v109): a seated person / legs out of view → kid from head vs trunk and
   shoulder width; hair ornaments (flowers / clips) → girl; two-colour tops ("blue-pink top"); teal colour name. */
(function () {
  "use strict";
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }
  var KEYS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
  var ST = { probe: true, autoRot: true, pick: true };

  /* ================= A. rotation ================= */
  // draws src (video / canvas) turned by rot (0 / 90 / 180 / 270, clockwise) into cv, long side up to maxPx
  function drawRot(src, rot, cv, maxPx) {
    var w = src.videoWidth || src.width || 384, h = src.videoHeight || src.height || 384, k = Math.min(1, (maxPx || 384) / Math.max(w, h));
    var W = Math.max(2, Math.round(w * k)), Hh = Math.max(2, Math.round(h * k)), side = rot === 90 || rot === 270;
    var cw = side ? Hh : W, ch = side ? W : Hh; if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    var x = cv.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0);
    if (rot === 90) { x.translate(cw, 0); x.rotate(Math.PI / 2); }
    else if (rot === 270) { x.translate(0, ch); x.rotate(-Math.PI / 2); }
    else if (rot === 180) { x.translate(cw, ch); x.rotate(Math.PI); }
    x.drawImage(src, 0, 0, W, Hh); x.setTransform(1, 0, 0, 1, 0, 0);
    return cv;
  }
  // a normalised picture point turned clockwise by rot: 90 → (1 − y, x), 270 → (y, 1 − x), 180 → (1 − x, 1 − y)
  function rp(x, y, rot) { return rot === 90 ? [1 - y, x] : rot === 270 ? [y, 1 - x] : rot === 180 ? [1 - x, 1 - y] : [x, y]; }
  // a world direction (x right, y down) turned the same way: 90 → (−y, x), 270 → (y, −x), 180 → (−x, −y)
  function rw(x, y, rot) { return rot === 90 ? [-y, x] : rot === 270 ? [y, -x] : rot === 180 ? [-x, -y] : [x, y]; }
  function upright(p, aspect) { // how upright a pose stands in the picture: 1 = shoulders straight over the hips, head on top
    var I = p.img; if (!I || I.length < 33) return 0;
    var sx = (I[11].x + I[12].x) / 2 * aspect, sy = (I[11].y + I[12].y) / 2, hx = (I[23].x + I[24].x) / 2 * aspect, hy = (I[23].y + I[24].y) / 2;
    var ux = sx - hx, uy = sy - hy, L = Math.hypot(ux, uy); if (!(L > 1e-4)) return 0;
    var u = -uy / L, head = I[0].y < sy ? 1 : 0.5;
    var vis = 0, nv = 0; [0, 11, 12, 23, 24].forEach(function (k) { var v = I[k].visibility; vis += v == null ? 1 : +v; nv++; });
    return Math.max(0, u) * head * (vis / nv) * Math.min(1, L * 5);
  }
  function angleOf(p, aspect) { // the body's up direction in the picture, degrees: 0 = up, +90 = to the right, −90 = to the left, ±180 = down
    var I = p.img, sx = (I[11].x + I[12].x) / 2 * aspect, sy = (I[11].y + I[12].y) / 2, hx = (I[23].x + I[24].x) / 2 * aspect, hy = (I[23].y + I[24].y) / 2;
    var ux = sx - hx, uy = sy - hy; if (!(Math.hypot(ux, uy) > 1e-4)) return null;
    return Math.atan2(ux, -uy) * 180 / Math.PI;
  }
  function sizeOf(p, aspect) { var xs = [], ys = []; KEYS.forEach(function (k) { var q = p.img[k]; if (q.visibility == null || q.visibility > 0.5) { xs.push(q.x * aspect); ys.push(q.y); } }); if (xs.length < 3) return 0; return (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * (Math.max.apply(null, ys) - Math.min.apply(null, ys)); }
  // (1) on the phone: read a few frames turned 0° / 90° / 270°, keep the turn where the people stand upright
  // fn(canvas, ms) = the pose reader; seek(t) → Promise (the video moved to t s)
  function probe(v, fn, seek, dur, cv) {
    var times = [0.2, 0.5, 0.8].map(function (u) { return Math.max(0, Math.min(dur - 0.05, dur * u)); }), rots = [0, 90, 270], sc = { 0: 0, 90: 0, 270: 0 }, ms = 0, T0 = performance.now();
    try { cv.getContext("2d", { willReadFrequently: true }); } catch (e) {}
    var chain = Promise.resolve();
    var upN = 0; // a frame where the people already stand upright (score > 0.6) is not read turned; two such frames end the probe
    times.forEach(function (t) {
      chain = chain.then(function () { if (upN >= 2) return; return seek(t).then(function () {
        for (var q = 0; q < rots.length; q++) {
          var r = rots[q], c = drawRot(v, r, cv, 384), A = c.width / c.height, ps = [];
          try { ps = fn(c, ms += 400) || []; } catch (e) { ps = []; }
          var best = 0; ps.forEach(function (p) { best = Math.max(best, upright(p, A)); }); sc[r] += best;
          if (r === 0 && best > 0.6) { upN++; break; }
        }
      }); });
    });
    return chain.then(function () {
      var best = 0; rots.forEach(function (r) { if (sc[r] > sc[best]) best = r; });
      if (best !== 0 && !(sc[best] > sc[0] * 1.3 + 0.3)) best = 0;
      var out = { rot: best, scores: { r0: r3(sc[0]), r90: r3(sc[90]), r270: r3(sc[270]) }, ms: Math.round(performance.now() - T0) };
      window.__v109Probe = out; return out;
    }, function () { return { rot: 0, scores: null }; });
  }
  // turn one pose (picture + world points) by rot
  function turnPose(p, rot) {
    if (!p || !p.img || p._r109) return p;
    p.img = p.img.map(function (q) { var a = rp(q.x, q.y, rot), o = {}; for (var k in q) o[k] = q[k]; o.x = a[0]; o.y = a[1]; return o; });
    if (p.world) p.world = p.world.map(function (q) { var a = rw(q.x, q.y, rot), o = {}; for (var k in q) o[k] = q[k]; o.x = a[0]; o.y = a[1]; return o; });
    if (p._ls) turnSample(p._ls, rot);
    if (p.face && p.face.hr != null) p.face.hr = ((p.face.hr + rot / 360) % 1 + 1) % 1; // the eye line turns with the picture
    p._r109 = rot; return p;
  }
  function turnCanvas(c, rot) { var o = document.createElement("canvas"); o.width = c.width; o.height = c.height; drawRot(c, rot, o, Math.max(c.width, c.height)); return o; }
  // a v108 look sample (crop canvas + its box in the video + crop-local points) turned by rot
  function turnSample(s, rot) {
    if (!s || s._r109 != null) return; s._r109 = rot;
    try { s.cv = turnCanvas(s.cv, rot); if (s.face) s.face = turnCanvas(s.face, rot); } catch (e) {}
    var b = s.box, x0 = b[0], y0 = b[1], w = b[2], h = b[3];
    s.box = rot === 90 ? [1 - (y0 + h), x0, h, w] : rot === 270 ? [y0, 1 - (x0 + w), h, w] : [1 - x0 - w, 1 - y0 - h, w, h];
    s.img = s.img.map(function (q) { var a = rp(q.x, q.y, rot); return { x: a[0], y: a[1], v: q.v }; });
    if (rot !== 180) s.aspect = 1 / (s.aspect || 1);
  }
  // (2) after reading: the main body lies ~90° off for most frames → every pose turned upright
  function prep(frames, fps, opt) {
    opt = opt || {}; if (!frames || !frames.length) return frames;
    var aspect = opt.aspect || frames.aspect || 16 / 9;
    if (frames.rotSet || opt.rot != null || !ST.autoRot) { return frames; }
    var cnt = { 90: 0, 270: 0, 180: 0, up: 0 }, n = 0;
    frames.forEach(function (ps) {
      var best = null, bs = 0; (ps || []).forEach(function (p) { if (!p || !p.img || p.img.length < 33) return; var s = sizeOf(p, aspect); if (s > bs) { bs = s; best = p; } });
      if (!best) return; var a = angleOf(best, aspect); if (a == null) return; n++;
      if (a <= -55 && a >= -125) cnt[90]++; else if (a >= 55 && a <= 125) cnt[270]++; else if (Math.abs(a) >= 145) cnt[180]++; else if (Math.abs(a) <= 35) cnt.up++;
    });
    var rot = 0; [90, 270, 180].forEach(function (r) { if (n >= 5 && cnt[r] >= n * 0.6) rot = r; });
    frames.v109 = { n: n, side: cnt[90] + cnt[270], down: cnt[180], up: cnt.up, rot: rot };
    if (!rot) return frames;
    frames.forEach(function (ps) { (ps || []).forEach(function (p) { turnPose(p, rot); }); });
    if (rot !== 180) frames.aspect = 1 / aspect;
    frames.v109rot = rot; frames.rotAll = ((frames.rot || 0) + rot) % 360;
    return frames;
  }

  /* ================= D. the main person / partial people at the edge ================= */
  function trackStats(tr, aspect) {
    var ins = [], edge = 0, area = [], cx = [], nf = 0;
    for (var f in tr.f) {
      var p = tr.f[f]; if (!p || !p.img) continue; nf++;
      var I = p.img, inn = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      KEYS.forEach(function (k) { var q = I[k], v = q.visibility == null ? 1 : +q.visibility, inside = q.x > 0.01 && q.x < 0.99 && q.y > 0.01 && q.y < 0.99; if (v > 0.5 && inside) inn++; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
      ins.push(inn / KEYS.length); if (x0 < 0.03 || x1 > 0.97) edge++;
      area.push(Math.max(0, Math.min(1, x1) - Math.max(0, x0)) * aspect * Math.max(0, Math.min(1, y1) - Math.max(0, y0)));
      cx.push((Math.max(0, x0) + Math.min(1, x1)) / 2);
    }
    var inF = med(ins), ed = nf ? edge / nf : 0, ar = med(area), cen = 1 - Math.min(1, Math.abs(med(cx) - 0.5) * 2);
    return { nf: nf, inside: r3(inF), edge: r3(ed), area: r3(ar), central: r3(cen), score: r3(nf * Math.sqrt(ar) * (0.2 + inF) * (0.5 + 0.5 * cen)) };
  }
  function pick(T, fps, aspect) {
    if (!T || !T.length || !ST.pick) return T;
    var S = T.map(function (tr) { var s = trackStats(tr, aspect); tr.v109 = s; return s; }), bi = 0;
    S.forEach(function (s, i) { if (s.score > S[bi].score) bi = i; });
    var main = T[bi], keep = T.filter(function (tr, i) {
      if (i === bi) return true; var s = S[i];
      if (s.inside < 0.65 && s.edge > 0.5) return false; // cut by the picture's edge (only a part of the body seen)
      if (s.score < S[bi].score * 0.15) return false; // a tiny / brief person far behind the main one
      return true;
    });
    keep.dropped = T.length - keep.length; keep.mainTrack = main;
    return keep;
  }

  /* ================= B / C / E. after the v108 actions: floor sit, ground, eating ================= */
  function mc(m, i, k) { var b = (i * 17 + k) * 3; return [m.d[b], m.d[b + 1], m.d[b + 2]]; }
  function d3(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  // legs in the picture, per analysed frame of the track (0..1)
  function legsVis(tr, f0, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var p = tr.f[f0 + i]; if (!p) { out.push(out.length ? out[out.length - 1] : 1); continue; }
      var I = p.img, s = 0; [25, 26, 27, 28].forEach(function (k) { var q = I[k], v = q.visibility == null ? 1 : +q.visibility; if (v > 0.5 && q.x > 0.005 && q.x < 0.995 && q.y > 0.005 && q.y < 0.995) s++; });
      out.push(s / 4);
    }
    return out;
  }
  function seatedOf(m) { // per frame: 0 standing, 1 floor sit (cross / hug); style
    var n = m.n, L = [], i;
    for (i = 0; i < n; i++) { L.push((d3(mc(m, i, 9), mc(m, i, 11)) + d3(mc(m, i, 11), mc(m, i, 13)) + d3(mc(m, i, 10), mc(m, i, 12)) + d3(mc(m, i, 12), mc(m, i, 14))) / 2); }
    var leg = med(L) || 0.8, out = [], sty = { cross: 0, hug: 0 };
    for (i = 0; i < n; i++) {
      var hipY = (mc(m, i, 9)[1] + mc(m, i, 10)[1]) / 2, knY = (mc(m, i, 11)[1] + mc(m, i, 12)[1]) / 2, anY = (mc(m, i, 13)[1] + mc(m, i, 14)[1]) / 2, shY = (mc(m, i, 3)[1] + mc(m, i, 4)[1]) / 2;
      var low = Math.max(knY, anY), drop = (low - hipY) / leg, up = (hipY - shY) / leg;
      var s = drop < 0.36 && up > 0.35 ? 1 : 0; out.push(s);
      if (s) { if (knY < hipY - 0.2 * leg) sty.hug++; else sty.cross++; }
    }
    return { s: out, leg: leg, style: sty.hug > sty.cross ? "hug" : "cross" };
  }
  function runs(lab) { var o = [], i0 = 0; for (var i = 1; i <= lab.length; i++) if (i === lab.length || lab[i] !== lab[i0]) { o.push({ k: lab[i0], f0: i0, f1: i - 1 }); i0 = i; } return o; }
  // before v108's actions (root.y decides jumps there): no height while seated or with the legs out of the picture
  function pre(tr) {
    var m = tr.mocap, R = tr.root; if (!m || !m.n || !R) return;
    if (tr.hcap) { tr.hcap = hcapUp(tr.hcap, m.n); tr.hcap.fps = m.fps; } // hands at the moves' 30 fps
    var n = m.n, lv0 = tr.legsVis || null, lv = [], i;
    for (i = 0; i < n; i++) lv.push(lv0 && lv0.length ? lv0[Math.min(lv0.length - 1, Math.floor(i * lv0.length / n))] : 1);
    var so = seatedOf(m), lm = med(lv);
    if (lm < 0.5) so.s = so.s.map(function () { return 0; }); // v110: legs not in the picture (waist-up) = standing, library legs, never "sitting"
    tr.v109 = Object.assign(tr.v109 || {}, { seatF: so.s, seatStyle: so.style, legs: lv, seated: so.s.reduce(function (a, b) { return a + b; }, 0) / n, legsMed: r3(lm), waistUp: lm < 0.5 });
    var y0 = R.y.slice(), cut = 0;
    for (i = 0; i < n; i++) if (R.y[i] > 0 && (so.s[i] || lv[i] < 0.5)) { R.y[i] = 0; cut++; }
    tr.v109.yCut = cut; tr.v109.yMax0 = r3(Math.max.apply(null, y0.concat([0])));
  }
  function post(tr) {
    var m = tr.mocap, R = tr.root, V = tr.v109, A = tr.v108; if (!m || !m.n || !R || !V || !A || !A.segs) return;
    var n = m.n, fps = m.fps, lab = new Array(n), i, j;
    A.segs.forEach(function (s) { var a = Math.round(s.t0 * fps), b = Math.min(n - 1, Math.round(s.t1 * fps) - 1); for (j = a; j <= b; j++) lab[j] = s.k; });
    for (i = 0; i < n; i++) if (!lab[i]) lab[i] = i ? lab[i - 1] : "stand";
    if (V.waistUp) { for (i = 0; i < n; i++) if (/^(sit|floorsit|jump|kick|walk|run)$/.test(lab[i])) lab[i] = "stand"; } // v110: waist-up = the legs are not seen: standing
    else for (i = 0; i < n; i++) { if (V.seatF[i]) lab[i] = "floorsit"; else if (lab[i] === "sit" && V.legs[i] < 0.5) lab[i] = "floorsit"; } // seated with the legs hidden (under a table / cut off) = on the floor
    // short runs join their neighbour (0.4 s; a jump 0.2 s)
    for (var pass = 0; pass < 3; pass++) {
      var sg = runs(lab), ch = false;
      sg.forEach(function (s, k) { var len = (s.f1 - s.f0 + 1) / fps; if (sg.length === 1 || len >= (s.k === "jump" || s.k === "punch" || s.k === "kick" ? 0.2 : 0.4)) return; var nb = sg[k - 1] && sg[k + 1] ? ((sg[k - 1].f1 - sg[k - 1].f0) >= (sg[k + 1].f1 - sg[k + 1].f0) ? sg[k - 1] : sg[k + 1]) : sg[k - 1] || sg[k + 1]; for (j = s.f0; j <= s.f1; j++) lab[j] = nb.k; ch = true; });
      if (!ch) break;
    }
    // C. a jump needs the legs in the picture; elsewhere the height is 0 (never floats)
    var segs = runs(lab);
    segs.forEach(function (s) { if (s.k !== "jump") return; var lv = med(V.legs.slice(s.f0, s.f1 + 1)), top = Math.max.apply(null, R.y.slice(s.f0, s.f1 + 1)); if (lv < 0.6 || top < 0.05) { for (j = s.f0; j <= s.f1; j++) lab[j] = V.seatF[j] ? "floorsit" : "stand"; } });
    for (i = 0; i < n; i++) if (lab[i] !== "jump") R.y[i] = 0;
    segs = runs(lab);
    // B. seated: the hips stay where they are (x / z still), eased 0.25 s into the neighbours
    var ez = Math.round(0.25 * fps);
    segs.forEach(function (s) {
      if (s.k !== "floorsit") return;
      var mx = med(R.x.slice(s.f0, s.f1 + 1)), mz = med(R.z.slice(s.f0, s.f1 + 1));
      for (j = s.f0; j <= s.f1; j++) { R.x[j] = mx; R.z[j] = mz; }
      for (j = 1; j <= ez; j++) { var e = j / (ez + 1), a = s.f0 - j, b = s.f1 + j; if (a >= 0 && lab[a] !== "floorsit") { R.x[a] = mx + (R.x[a] - mx) * e; R.z[a] = mz + (R.z[a] - mz) * e; } if (b < n && lab[b] !== "floorsit") { R.x[b] = mx + (R.x[b] - mx) * e; R.z[b] = mz + (R.z[b] - mz) * e; } }
    });
    // the v108 parts again (same shape as MM108.actions: t0 / t1 + steps / take-off)
    var old = A.segs;
    A.segs = segs.map(function (s) {
      var o = { k: s.k, t0: r3(s.f0 / fps), t1: r3((s.f1 + 1) / fps) };
      var same = old.filter(function (q) { return q.k === s.k && Math.abs(q.t0 - o.t0) < 0.05 && Math.abs(q.t1 - o.t1) < 0.05; })[0];
      if (same) { if (same.steps) { o.steps = same.steps; o.cad = same.cad; } if (same.tk != null) { o.tk = same.tk; o.ld = same.ld; } }
      else if (s.k === "jump") { var upF = -1, dn = -1; for (j = s.f0; j <= s.f1; j++) { if (R.y[j] > 0.05 && upF < 0) upF = j; if (R.y[j] > 0.05) dn = j; } o.tk = r3(Math.max(0, (upF - s.f0) / fps)); o.ld = r3(Math.max(o.tk + 0.05, (dn + 1 - s.f0) / fps)); }
      else if (s.k === "walk" || s.k === "run") { var near = old.filter(function (q) { return q.k === s.k && q.steps; })[0]; if (near) { o.steps = near.steps.filter(function (t) { return t >= o.t0 - near.t0 && t <= o.t1 - near.t0; }); } }
      if (s.k === "floorsit") o.sty = V.seatStyle;
      return o;
    });
    // E. eating: a wrist near the mouth (< 0.25 leg lengths from the nose, away again > 0.33) again and again
    var leg = med((function () { var a = []; for (i = 0; i < n; i += 3) a.push(d3(mc(m, i, 9), mc(m, i, 11)) + d3(mc(m, i, 11), mc(m, i, 13))); return a; })()) || 0.8, eats = [], near = false, lastT = -9;
    for (i = 0; i < n; i++) {
      var no = mc(m, i, 0), dl = d3(mc(m, i, 7), no), dr = d3(mc(m, i, 8), no), dmin = Math.min(dl, dr);
      if (!near && dmin < 0.25 * leg) { near = true; if (i / fps - lastT > 0.6) { eats.push({ t: r3(i / fps), kind: "eat", bone: dl < dr ? "hand_l" : "hand_r" }); lastT = i / fps; } }
      else if (near && dmin > 0.33 * leg) near = false;
    }
    V.eat = eats.length;
    if (eats.length >= 2) { tr.acts2 = (tr.acts2 || []).filter(function (a) { return a.kind !== "eat"; }).concat(eats).sort(function (a, b) { return a.t - b.t; }); }
    // summary words (v108 summaryActs + eating)
    var LB = window.MM108.LABEL, out = [];
    A.segs.forEach(function (s) { var l = LB[s.k] || s.k; if (s.k === "turn") return; if (!out.length || out[out.length - 1] !== l) out.push(l); });
    if (!out.length) out = ["Standing"];
    if (eats.length >= 2) { var k = out.indexOf("Sitting"); if (k >= 0) out[k] = "Sitting (eating)"; else out.push("Eating"); }
    A.acts = out;
    m.lw = []; A.segs.forEach(function (s) { var w = { walk: 0.55, run: 0.55, jump: 0.5, floorsit: 0 }[s.k]; if (w != null) m.lw.push([s.t0, s.t1, w]); });
    if (V.waistUp) { // v110: library idle legs for the whole clip, no jump / land / kick moments, no height, hips still
      m.lw = [[0, r3(n / fps), 0]];
      tr.acts2 = (tr.acts2 || []).filter(function (a) { return !/^(jump|land|kick|step|run|fall|spin)$/.test(a.kind); });
      var mx0 = med(R.x), mz0 = med(R.z); for (i = 0; i < n; i++) { R.y[i] = 0; R.x[i] = mx0 + (R.x[i] - mx0) * 0.15; R.z[i] = mz0 + (R.z[i] - mz0) * 0.15; }
    }
  }
  function wrap() {
    var M8 = window.MM108; if (!M8 || M8.__v109) return !!M8;
    var on = M8.onTrack; M8.onTrack = function (tr) { try { pre(tr); } catch (e) {} var r = on.apply(this, arguments); try { post(tr); } catch (e) { tr.v109err = String(e && e.message || e); } return r; };
    // floor-sit steps: the style seen (cross-legged / hug knees)
    var om = M8.onMade; M8.onMade = function (made, an, L) {
      var r = om.apply(this, arguments);
      (made || []).forEach(function (c, i) {
        var tr = an && an.tracks && an.tracks[i]; if (!tr || !tr.v108) return;
        var segs = tr.v108.segs || []; (c.acts || []).forEach(function (st) { if (st.v2a !== "floorsit") return; var sg = segs.filter(function (s) { return s.k === "floorsit" && Math.abs(s.t0 - st.from) < 0.05; })[0]; if (sg && sg.sty === "hug") st.act = "Hug knees"; });
        if (an.rotAll) c.v2rot = an.rotAll;
        if (tr.hcap) c.hcap = JSON.parse(JSON.stringify(tr.hcap)); else delete c.hcap; // F. hands
      });
      return r;
    };
    M8.__v109 = 1; return true;
  }
  if (!wrap()) { var iv = setInterval(function () { if (wrap()) clearInterval(iv); }, 200); }

  /* ================= F. hands: open / closed (fingers) from MediaPipe Hand Landmarker ================= */
  // lib/mediapipe/hand_landmarker.task (vendored like the pose / face models, loaded only when a video is read, cached by
  // the service worker on first use). Each person's hand is cut out around the pose wrist (big frame) and read on its own
  // (IMAGE mode, 1 hand, CPU), every HAND_EVERY-th analysed frame; between reads the curl is interpolated.
  var HAND_EVERY = 3, hP = null, hBusy = 0, hT = 0;
  function handRelease() { if (hBusy) return false; clearTimeout(hT); var p = hP; hP = null; if (p) p.then(function (H2) { try { H2.close(); } catch (e) {} }, function () {}); return !!p; } // v116: Cancel
  function handReader() {
    hBusy++; clearTimeout(hT);
    if (!hP) { hP = (window.MMFACE && window.MMFACE.vision ? window.MMFACE.vision() : Promise.reject(new Error("no vision"))).then(function (X) {
      return (X.model ? X.model("hand_landmarker.task") : Promise.resolve(X.B + "hand_landmarker.task")).then(function (MU) { return X.V.HandLandmarker.createFromOptions(X.fs, { baseOptions: { modelAssetPath: MU, delegate: "CPU" }, runningMode: "IMAGE", numHands: 1, minHandDetectionConfidence: 0.35, minHandPresenceConfidence: 0.35 }); }); });
      hP.catch(function () { hP = null; }); }
    var cv = document.createElement("canvas"); cv.width = cv.height = 160; var cx = cv.getContext("2d", { willReadFrequently: true });
    return hP.then(function (HL) {
      return {
        // people → [{ l: curl 0..1 | null, r: … }] ; el = the frame (video / turned canvas) the pose points are in
        detect: function (el, people) {
          var vw = el.videoWidth || el.width, vh = el.videoHeight || el.height;
          return (people || []).map(function (p, pi) {
            if (pi > 1 || !p || !p.img) return null; var I = p.img, o = {};
            [["l", 13, 15], ["r", 14, 16]].forEach(function (s) {
              var e = I[s[1]], w = I[s[2]], vis = w.visibility == null ? 1 : +w.visibility; if (vis < 0.4) { o[s[0]] = null; return; }
              var ex = e.x * vw, ey = e.y * vh, wx = w.x * vw, wy = w.y * vh, fa = Math.hypot(wx - ex, wy - ey); if (!(fa > 4)) { o[s[0]] = null; return; }
              var cxp = wx + (wx - ex) * 0.45, cyp = wy + (wy - ey) * 0.45, sz = Math.max(24, fa * 1.6);
              cx.fillStyle = "#808080"; cx.fillRect(0, 0, 160, 160);
              try { cx.drawImage(el, cxp - sz / 2, cyp - sz / 2, sz, sz, 0, 0, 160, 160); } catch (er) { o[s[0]] = null; return; }
              var r = null; try { r = HL.detect(cv); } catch (er) { r = null; }
              var L = r && (r.worldLandmarks && r.worldLandmarks[0] && r.worldLandmarks[0].length ? r.worldLandmarks[0] : r.landmarks && r.landmarks[0]);
              o[s[0]] = L ? curlOf(L) : null;
            });
            return o;
          });
        },
        done: function () { hBusy = Math.max(0, hBusy - 1); clearTimeout(hT); if (!hBusy) hT = setTimeout(function () { if (hBusy) return; var p = hP; hP = null; if (p) p.then(function (H2) { try { H2.close(); } catch (e) {} }, function () {}); }, window.MM116 ? window.MM116.keepMs("CPU") : window.__mmLmIdle != null ? +window.__mmLmIdle : 15000); } // v116: kept 90 s
      };
    }, function (e) { hBusy = Math.max(0, hBusy - 1); throw e; });
  }
  // 21 hand points → how closed the hand is (0 open flat … 1 fist): the bend at each finger's two middle joints
  function curlOf(L) {
    var ang = function (a, b, c) { var u = [a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0)], v = [c.x - b.x, c.y - b.y, (c.z || 0) - (b.z || 0)], d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2])) || 1); return Math.acos(clamp(d, -1, 1)); };
    var s = 0; [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]].forEach(function (f) { s += (Math.PI - ang(L[f[0]], L[f[1]], L[f[2]])) + (Math.PI - ang(L[f[1]], L[f[2]], L[f[3]])); });
    return r3(clamp(s / 4 / 2.6, 0, 1)); // a fist bends ~150° over the two joints
  }
  // per analysed track (vid2anim analyse): curls of both hands → hcap { fps, n, l:[0..100], r:[0..100] } (gaps interpolated)
  function hcapOf(tr, f0, n, fps) {
    var seen = 0, out = { v: 1, fps: fps, n: n, a: 0 };
    ["l", "r"].forEach(function (sd) {
      var raw = [], k; for (k = 0; k < n; k++) { var p = tr.f[f0 + k], h = p && p.hands ? p.hands[sd] : null; raw.push(h == null ? null : +h); if (h != null) seen++; }
      var idx = []; raw.forEach(function (v, i) { if (v != null) idx.push(i); }); if (!idx.length) return;
      var a = raw.map(function (v, i) { if (v != null) return v; var lo = null, hi = null; for (var q = 0; q < idx.length; q++) { if (idx[q] < i) lo = idx[q]; else { hi = idx[q]; break; } } if (lo == null) return raw[hi]; if (hi == null) return raw[lo]; return raw[lo] + (raw[hi] - raw[lo]) * (i - lo) / (hi - lo); });
      out[sd] = a.map(function (v) { return Math.round(clamp(v, 0, 1) * 100); });
    });
    return seen >= Math.max(2, n * 0.06) && (out.l || out.r) ? out : null;
  }
  function hcapUp(H, n2) { if (!H || H.n === n2) return H; var o = { v: 1, fps: H.fps * n2 / H.n, n: n2, a: 0 }; ["l", "r"].forEach(function (sd) { var a = H[sd]; if (!a) return; o[sd] = []; for (var i = 0; i < n2; i++) { var u = i * (H.n - 1) / Math.max(1, n2 - 1), j = Math.floor(u), f = u - j, k = Math.min(H.n - 1, j + 1); o[sd].push(Math.round(a[j] + (a[k] - a[j]) * f)); } }); return o; }
  // curl of hand sd at local time u (s) of the character's moves, 0..1, or null
  function hcAt(c, u, sd) { var H = c && c.hcap; if (!H || !H.n || !H[sd]) return null; var f = clamp(u * H.fps, 0, H.n - 1), i = Math.floor(f), j = Math.min(H.n - 1, i + 1), a = H[sd]; return ((a[i] + (a[j] - a[i]) * (f - i)) || 0) / 100; }

  /* ----- 2D: head turn / tilt from the video's face (3D: mm3d.js turns the Head bone from pp.fc) ----- */
  function head2d(c, r, t) {
    if (c && c.hcap && c.mocap && r && r.pp) { var hu = t - (+c.a || 0) - (+c.mocap.a || 0), kl = hcAt(c, hu, "l"), kr = hcAt(c, hu, "r"); if (kl != null || kr != null) r.pp.hc = [kl, kr]; } // F. 2D fingers
    if (!c || !c.fcap || !c.mocap || !r || !r.pp || !window.MMFACE) return r;
    var f = window.MMFACE.fcapAt(c, t); if (!f || f.hy == null) return r;
    r.pp.turn = (r.pp.turn || 0) + clamp(f.hy * 50, -60, 60); r.pp.tilt = (r.pp.tilt || 0) + clamp(f.hr * 180 / Math.PI * 0.8, -35, 35);
    r.pp.v109h = [r3(f.hy), r3(f.hp), r3(f.hr)];
    return r;
  }
  function install() {
    if (install.done || typeof window.charAt !== "function") return; install.done = true;
    var C = window.charAt;
    window.charAt = function (c, t) { var r = C.apply(this, arguments); try { head2d(c, r, t); } catch (e) {} return r; };
    try { charAt = window.charAt; } catch (e) {} // eslint-disable-line no-undef
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(install, 0); }); else setTimeout(install, 0);

  window.MM109 = { HAND_EVERY: HAND_EVERY, handReader: handReader, handRelease: handRelease, curlOf: curlOf, hcapOf: hcapOf, hcapUp: hcapUp, hcAt: hcAt, head2d: head2d, ST: ST, drawRot: drawRot, probe: probe, prep: prep, pick: pick, trackStats: trackStats, legsVis: legsVis, seatedOf: seatedOf, upright: upright, angleOf: angleOf, turnPose: turnPose, turnSample: turnSample, pre: pre, post: post, rp: rp, rw: rw };
})();
