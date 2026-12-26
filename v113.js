/* Mini Maker v113 · Video → Animation for an upright phone video of one person DANCING (owner's real clip, 15 Dec 2026:
   a young woman dancing in a field, portrait 1080x1920, 60 fps → v112 made a tiny man lying sideways in the sky).
   window.MM113:
   A. ROTATION  probe(): the 0° reading comes first and alone (no turned frame in between, the reader's tracking stays on the
      real picture). A confident upright person at 0° = never turned, also when ↻ Rotate asks for a turn (refused, the sheet
      says "video is upright"); 90° / 270° only when 0° finds nobody upright AND the turned reading finds an upright person
      clearly. MM109.prep's after-read turn is skipped when the probe saw the person upright.
      The probe also says whether ONE whole-body person is there (q = fine-move read) and how fast the reader is (plan()).
   B. FINE MOVES  a whole-body person is read at 30 fps (not 15), light zero-lag smoothing (no window-9 pass on top), and
      a clip that stays in place with lots of limb motion is one "Dancing" part: the captured whole-body pose plays as it is
      (legs too: no library walk / jump legs), hips height only from real jumps, depth steadied (knee bends are not steps
      toward the camera), no "eating" / punch / kick marks inside a dance.
   C. LOOK  read from the person crops with the body points: body colour of the top + a lower band of another colour,
      left / right sleeve colours, a hood (neck rim colour), long hair falling over the shoulders + wavy, sunglasses (a dark
      lens band across the eyes on the face crop), loose (cargo) pants, white sneakers; long hair + no beard → woman.
      3d/mm3d.js and index.html draw them (sleeveL / sleeveR, band, hood, loose / cargo, wavy hair).
   D. fid(): the 2D fit error of the moves against the reader's own points (% of body height) + jitter, for tests. */
(function () {
  "use strict";
  var ST = { fine: true, fps: 30, fullMs: 28, slowMs: 120 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }
  function vis(q) { return q ? (q.visibility == null ? (q.v == null ? 1 : +q.v) : +q.visibility) : 0; }

  /* ================= A. rotation probe ================= */
  // how upright a pose stands (0..1): shoulders over the hips, head on top, the main points seen; size only has to be
  // big enough to be a person (a small far dancer is as upright as a close one)
  function upright(p, A) {
    var I = p && p.img; if (!I || I.length < 33) return 0;
    var sx = (I[11].x + I[12].x) / 2 * A, sy = (I[11].y + I[12].y) / 2, hx = (I[23].x + I[24].x) / 2 * A, hy = (I[23].y + I[24].y) / 2;
    var ux = sx - hx, uy = sy - hy, L = Math.hypot(ux, uy); if (!(L > 0.02)) return 0;
    var u = -uy / L, head = I[0].y < sy ? 1 : 0.4, vv = 0; [0, 11, 12, 23, 24].forEach(function (k) { vv += vis(I[k]); });
    return Math.max(0, u) * head * (vv / 5) * Math.min(1, L * 12);
  }
  function wholeBody(p) { var I = p.img; return (vis(I[27]) > 0.5 || vis(I[28]) > 0.5) && Math.max(I[27].y, I[28].y) < 1.02 && I[0].y > -0.02 && vis(I[0]) > 0.5; }
  function probe(v, fn, seek, dur, cv, opt) {
    opt = opt || {}; var M9 = window.MM109, T0 = performance.now();
    var times = [0.15, 0.4, 0.65, 0.9].map(function (u) { return Math.max(0, Math.min(dur - 0.05, dur * u)); });
    var sc = { 0: 0, 90: 0, 270: 0 }, conf0 = 0, n0 = 0, full = 0, people = [], ms = 0, reads = [], up0 = [];
    try { cv.getContext("2d", { willReadFrequently: true }); } catch (e) {}
    function read(r) { var c = M9.drawRot(v, r, cv, 384), A = c.width / c.height, ps = [], a = performance.now(); try { ps = fn(c, ms += 400) || []; } catch (e) { ps = []; } reads.push(performance.now() - a); return { ps: ps, A: A }; }
    var chain = Promise.resolve();
    // pass 1: 0° only (the reader's tracking stays on the real picture); stops after 2 confident upright frames
    times.forEach(function (t) {
      chain = chain.then(function () { if (conf0 >= 2) return; return seek(t).then(function () {
        var R = read(0), best = 0, bp = null; n0++;
        R.ps.forEach(function (p) { var u = upright(p, R.A); if (u > best) { best = u; bp = p; } });
        sc[0] += best; up0.push(+best.toFixed(2)); if (best > 0.55) conf0++;
        people.push(R.ps.filter(function (p) { return upright(p, R.A) > 0.3; }).length); if (bp && best > 0.4 && wholeBody(bp)) full++;
      }); });
    });
    var manual = opt.rot != null && +opt.rot ? +opt.rot : null;
    return chain.then(function () {
      var out = { rot: 0, scores: null, dg: opt.dg, conf0: conf0, n0: n0, up0: up0, people: med(people), full: n0 ? +(full / n0).toFixed(2) : 0 };
      var upOk = conf0 >= 2 || (conf0 >= 1 && sc[0] >= 0.9);
      if (upOk || manual != null && conf0 >= 1) { out.up = 1; if (manual != null) out.refused = manual; return out; }
      if (manual != null) { out.rot = manual; return out; }
      // pass 2: 0° found nobody clearly upright → the turned readings
      var c2 = Promise.resolve();
      times.forEach(function (t) { c2 = c2.then(function () { return seek(t).then(function () { [90, 270].forEach(function (r) { var R = read(r), b = 0; R.ps.forEach(function (p) { b = Math.max(b, upright(p, R.A)); }); sc[r] += b; }); }); }); });
      return c2.then(function () {
        var best = sc[90] >= sc[270] ? 90 : 270;
        if (sc[best] >= 1.1 && sc[best] > sc[0] * 2 + 0.4) out.rot = best;
        return out;
      });
    }).then(function (out) {
      out.scores = { r0: r3(sc[0]), r90: r3(sc[90]), r270: r3(sc[270]) }; out.ms = Math.round(performance.now() - T0);
      out.msRead = Math.round(med(reads.slice(1).length ? reads.slice(1) : reads));
      // one whole-body person, upright = fine-move read (30 fps)
      out.q = out.rot === 0 && out.up === 1 && out.people <= 1 && out.full >= 0.5 ? 1 : 0;
      window.__v109Probe = out; window.__v113Probe = out; return out;
    }, function () { return { rot: manual != null ? 0 : 0, scores: null, q: 0 }; });
  }
  // which reader for the real read: a slow GPU reader (software GL / weak GPU) → the CPU reader right away (no 3 slow
  // frames + restart); the full model only when the GPU reader is fast and the clip is a fine-move one
  function plan(r, dg, cpu, opt) {
    var p = { cpu: !!cpu, model: "lite" };
    if (window.__v113Model) p.model = window.__v113Model;
    if (dg === "GPU" && !cpu && r && r.msRead > (window.__v2aSlowGpu || ST.slowMs)) p.cpu = true;
    else if (r && r.q && dg === "GPU" && !p.cpu && r.msRead > 0 && r.msRead <= ST.fullMs && !window.__v113Model && !window.MM_LITE) p.model = "full"; // v129: Lite mode keeps the lite pose model
    return p;
  }

  /* ================= B. fine moves: smoothing, dance, root ================= */
  function sgMaybe(tr) {
    var M7 = window.MM107, m = tr.mocap; if (!M7 || !m || !m.d) return;
    var j0 = M7.jitter(m.d, 51, m.n); m.d = M7.sg(M7.sg(m.d, 51, m.n, 5), 51, m.n, 7); m.sm = 7; // zero-lag (centred) passes: fast arm peaks stay (window-9 Strong flattened them)
    tr.jit = { before: +j0.toFixed(5), normal: +M7.jitter(m.d, 51, m.n).toFixed(5), after: +M7.jitter(m.d, 51, m.n).toFixed(5) };
  }
  function mcp(m, i, k) { var b = (i * 17 + k) * 3; return [m.d[b], m.d[b + 1], m.d[b + 2]]; }
  // limb energy (m/s, mean of elbows, wrists, knees, ankles) and hips travel → a dance stays in place with lots of motion
  function danceOf(tr) {
    var m = tr.mocap, R = tr.root, n = m && m.n, fps = m && m.fps; if (!n || !R || n < fps * 2) return null;
    var e = [], J = [5, 6, 7, 8, 11, 12, 13, 14];
    for (var i = 1; i < n; i++) { var s = 0; J.forEach(function (k) { var a = mcp(m, i, k), b = mcp(m, i - 1, k); s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * fps; }); e.push(s / J.length); }
    var xs = R.x.slice().sort(function (a, b) { return a - b; }), span = xs[Math.floor(n * 0.95)] - xs[Math.floor(n * 0.05)];
    var travel = 0; for (i = 1; i < n; i++) travel += Math.abs(R.x[i] - R.x[i - 1]); var tv = travel / (n / fps);
    var segs = (tr.v108 && tr.v108.segs) || [], moving = 0, sitF = 0;
    segs.forEach(function (s) { var d = s.t1 - s.t0; if (/^(walk|run|jump|kick|punch|wave|dance|turn)$/.test(s.k)) moving += d; if (/sit/.test(s.k)) sitF += d; });
    var dur = n / fps, en = med(e);
    var waist = tr.v109 && tr.v109.waistUp;
    var jumpT = 0; segs.forEach(function (s) { if (s.k === "jump") jumpT += s.t1 - s.t0; });
    var isD = !waist && sitF < dur * 0.2 && en > 0.45 && span < Math.max(1.6, dur * 0.12) && (moving > dur * 0.12 || en > 0.5) && jumpT < Math.max(1.2, moving * 0.5, dur * 0.15);
    return { dance: isD, energy: +en.toFixed(2), span: +span.toFixed(2), speed: +tv.toFixed(2), moving: +(moving / dur).toFixed(2) };
  }
  function postTrack(tr, an) {
    var m = tr.mocap, R = tr.root; if (!m || !R) return;
    var D = danceOf(tr); tr.v113 = D || {}; if (!D || !D.dance) return;
    var n = m.n, fps = m.fps, i, A = tr.v108 || (tr.v108 = {});
    // a real jump: the v108 jump part with the hips + feet clearly up (> 10 cm); anything else stays on the ground
    var keep = new Array(n).fill(false);
    (A.segs || []).forEach(function (s) { if (s.k !== "jump") return; var a = Math.round(s.t0 * fps), b = Math.min(n - 1, Math.round(s.t1 * fps)); var top = 0; for (i = a; i <= b; i++) top = Math.max(top, +R.y[i] || 0); if (top > 0.1) for (i = a; i <= b; i++) keep[i] = true; });
    var yCut = 0; for (i = 0; i < n; i++) if (!keep[i] && R.y[i] > 0) { R.y[i] = 0; yCut++; }
    // depth from the body's size on the picture: knee bends / arms up change it → slow and small
    var G = window.MM108 && window.MM108.euro2 ? function (a) { return window.MM108.euro2(a, fps, 0.15, 0.05); } : function (a) { return a; };
    var z = G(R.z), mz = med(z); R.z = z.map(function (v) { return r3(mz + clamp(v - mz, -0.5, 0.5)); });
    // feet planted: the lower foot holds the body (no sliding while it stands); the planted foot changes only when the other one
    // is clearly lower (2 cm); a slow pull (~2 s) back to the video's own path keeps where she stands in the picture
    tr.v113.slideBefore = window.MM108 ? +window.MM108.slide(m, R).toFixed(4) : null; plant(m, R, keep);
    var mz2 = med(R.z); R.z = R.z.map(function (v) { return r3(mz2 + clamp(v - mz2, -0.5, 0.5)); });
    tr.v113.slideAfter = window.MM108 ? +window.MM108.slide(m, R).toFixed(4) : null;
    // one Dancing part (a short real jump keeps its own part)
    var segs = [], cur = null;
    for (i = 0; i < n; i++) { var k = keep[i] ? "jump" : "dance"; if (!cur || cur.k !== k) { cur = { k: k, f0: i, f1: i }; segs.push(cur); } else cur.f1 = i; }
    var old = A.segs || [];
    A.segs = segs.map(function (s) { var o = { k: s.k, t0: r3(s.f0 / fps), t1: r3((s.f1 + 1) / fps) }; if (s.k === "jump") { var q = old.filter(function (x) { return x.k === "jump" && x.t0 <= o.t1 && x.t1 >= o.t0; })[0]; if (q) { o.tk = q.tk; o.ld = q.ld; } } return o; });
    A.acts = segs.some(function (s) { return s.k === "jump"; }) ? ["Dancing", "Jumping", "Dancing"].slice(0, 1 + (segs.length > 1 ? 2 : 0)) : ["Dancing"];
    if (segs.length > 1) { var w = []; A.segs.forEach(function (s) { var l = s.k === "jump" ? "Jumping" : "Dancing"; if (w[w.length - 1] !== l) w.push(l); }); A.acts = w; }
    m.lw = []; // the captured legs everywhere (knee bends, steps, kicks of the dance), no library walk / jump legs
    tr.acts2 = (tr.acts2 || []).filter(function (a) { return a.kind === "jump" || a.kind === "spin" || a.kind === "land"; });
    if (tr.v109) { tr.v109.eat = 0; }
    tr.v113.yCut = yCut; tr.v113.zSpan = r3(Math.max.apply(null, R.z) - Math.min.apply(null, R.z));
  }
  function gaussL(a, sig, odd) { var n = a.length; if (n < 3 || !(sig > 0)) return a.slice(); var r = Math.max(1, Math.ceil(sig * 2.5)), w = [], S = 0, k, i; for (k = -r; k <= r; k++) { var g = Math.exp(-k * k / (2 * sig * sig)); w.push(g); S += g; }
    var at = function (j) { if (j < 0) { j = Math.min(n - 1, -j); return odd ? 2 * a[0] - a[j] : a[0]; } if (j > n - 1) { j = Math.max(0, 2 * (n - 1) - j); return odd ? 2 * a[n - 1] - a[j] : a[n - 1]; } return a[j]; };
    var out = new Array(n); for (i = 0; i < n; i++) { var acc = 0; for (k = -r; k <= r; k++) acc += w[k + r] * at(i + k); out[i] = acc / S; } return out; }
  function plant(m, R, air) {
    var n = m.n, fps = m.fps, foot = function (i, s) { var a = mcp(m, i, 13 + s), t = mcp(m, i, 15 + s); return [(a[0] + t[0]) / 2, Math.max(a[1], t[1]), (a[2] + t[2]) / 2]; };
    var nx = [R.x[0]], nz = [R.z[0]], cur = foot(0, 0)[1] >= foot(0, 1)[1] ? 0 : 1;
    for (var i = 1; i < n; i++) {
      var L0 = foot(i, 0), R0 = foot(i, 1); if (cur === 0 && R0[1] > L0[1] + 0.02) cur = 1; else if (cur === 1 && L0[1] > R0[1] + 0.02) cur = 0;
      if (air && (air[i] || air[i - 1])) { nx.push(nx[i - 1] + R.x[i] - R.x[i - 1]); nz.push(nz[i - 1] + R.z[i] - R.z[i - 1]); continue; }
      var a = foot(i, cur), b = foot(i - 1, cur);
      nx.push(nx[i - 1] - (a[0] - b[0])); nz.push(nz[i - 1] + (a[2] - b[2]));
    }
    var sig = 2 * fps, dx = gaussL(R.x.map(function (v, i) { return v - nx[i]; }), sig, true), dz = gaussL(R.z.map(function (v, i) { return v - nz[i]; }), sig, true);
    nx = gaussL(nx, 0.04 * fps); nz = gaussL(nz, 0.06 * fps);
    for (i = 0; i < n; i++) { R.x[i] = r3(nx[i] + dx[i]); R.z[i] = r3(nz[i] + dz[i]); }
  }
  function wrapAnalysis() {
    var M7 = window.MM107; if (!M7 || M7.__v113) return !!(M7 && M7.__v113);
    var oa = M7.onAnalysis;
    M7.onAnalysis = function (an, opt) {
      if (!an || !an.q113 || !window.MM108 || (opt && opt.v107)) return oa.apply(this, arguments); // only a fine-move read (one whole-body person) is judged for a dance
      an.tracks.forEach(function (tr) {
        M7.up(tr, 30); sgMaybe(tr); tr.dNorm = tr.mocap.d.slice();
        window.MM108.onTrack(tr);
        try { postTrack(tr, an); } catch (e) { tr.v113err = String(e && e.message || e); }
      });
      if (an.tracks[0]) { an.fps = an.tracks[0].mocap.fps; an.n = an.tracks[0].mocap.n; an.jit = an.tracks.map(function (t) { return t.jit; }); }
      return an;
    };
    var om = M7.onMade;
    M7.onMade = function (made, an) { var r = om.apply(this, arguments); if (an && an.q113) (made || []).forEach(function (c) { if (c.segs) c.v2sm = 5; }); return r; };
    M7.__v113 = 1; return true;
  }
  function wrapPrep() {
    var M9 = window.MM109; if (!M9 || M9.__v113) return !!(M9 && M9.__v113);
    var pp = M9.prep; M9.prep = function (frames) { if (frames && frames.up113 && !frames.rotSet) { frames.v109 = { n: 0, skipped: "upright at 0°" }; return frames; } return pp.apply(this, arguments); };
    M9.__v113 = 1; return true;
  }

  /* ================= C. look ================= */
  var NAMEF = function (c) { return window.MM108 ? window.MM108.cname(c) : ""; };
  function hex(c) { return "#" + c.map(function (v) { return ("0" + clamp(Math.round(v), 0, 255).toString(16)).slice(-2); }).join(""); }
  function cd(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function lum(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
  function sat(c) { var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mx ? (mx - mn) / mx : 0; }
  function medC(a) { if (!a || !a.length) return null; return [0, 1, 2].map(function (k) { return a.map(function (c) { return c[k]; }).sort(function (x, y) { return x - y; })[Math.floor(a.length / 2)]; }); }
  // pixels of a crop through one scratch canvas made for reading (no slow-readback warning, no 2nd context on the crop)
  var SCR = null;
  function pixels(c) { if (!SCR) SCR = document.createElement("canvas"); SCR.width = c.width; SCR.height = c.height; var x = SCR.getContext("2d", { willReadFrequently: true }); x.clearRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }
  // one look sample (crop canvas + crop-local body points) → colours of the parts
  function readSample(s) {
    if (!s || !s.cv || !s.img || s.img.length < 33) return null;
    var w = s.cv.width, h = s.cv.height, D; try { D = pixels(s.cv); } catch (e) { return null; }
    var I = s.img, P = function (i) { return [I[i].x * w, I[i].y * h]; }, V = function (i) { return I[i].v == null ? 1 : +I[i].v; };
    var L = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
    var px = function (x, y) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return null; var i = (y * w + x) * 4; return [D[i], D[i + 1], D[i + 2]]; };
    var disc = function (c, r, out) { out = out || []; var R = Math.max(1, Math.round(r)); for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R) { var q = px(c[0] + dx, c[1] + dy); if (q) out.push(q); } return out; };
    var sL = P(11), sR = P(12), hL = P(23), hR = P(24), sw = Math.hypot(sL[0] - sR[0], sL[1] - sR[1]), sm = L(sL, sR, 0.5), hm = L(hL, hR, 0.5), tl = Math.hypot(sm[0] - hm[0], sm[1] - hm[1]);
    if (!(sw > 4 && tl > 6)) return null;
    var r = Math.max(1.5, sw * 0.08), o = { sw: sw, tl: tl };
    var grid = function (us, vs) { var a = []; us.forEach(function (u) { vs.forEach(function (vv) { disc(L(L(sL, hL, u), L(sR, hR, u), vv), r, a); }); }); return a; };
    o.up = grid([0.25, 0.35, 0.45], [0.35, 0.5, 0.65]); o.band = grid([0.85, 0.95, 1.05], [0.3, 0.5, 0.7]);
    o.upArmL = disc(L(P(11), P(13), 0.5), r); o.upArmR = disc(L(P(12), P(14), 0.5), r);
    o.foreL = disc(L(P(13), P(15), 0.4), r); o.foreR = disc(L(P(14), P(16), 0.4), r);
    o.armV = [Math.min(V(11), V(13)), Math.min(V(12), V(14))];
    o.neck = disc([sm[0], sm[1] - tl * 0.02], r); o.neckRing = disc([sm[0], sm[1] - tl * 0.04], sw * 0.2);
    var nose = P(0), ed = Math.hypot(P(7)[0] - P(8)[0], P(7)[1] - P(8)[1]) || sw * 0.4;
    o.hairTop = disc([nose[0], nose[1] - ed * 1.0], r * 0.8);
    o.hairSide = []; [11, 12].forEach(function (k) { var c = L(sm, P(k), 0.55); disc([c[0], c[1] + tl * 0.12], r, o.hairSide); });
    o.hairWide = []; [-1, 1].forEach(function (sd) { disc([nose[0] + sd * ed * 0.95, nose[1] + ed * 0.4], r * 0.7, o.hairWide); });
    o.thigh = disc(L(P(23), P(25), 0.5), r).concat(disc(L(P(24), P(26), 0.5), r)); o.shin = disc(L(P(25), P(27), 0.5), r).concat(disc(L(P(26), P(28), 0.5), r));
    o.legV = Math.min(V(25), V(26), V(27), V(28));
    o.shoe = disc(L(P(29), P(31), 0.5), r * 0.7).concat(disc(L(P(30), P(32), 0.5), r * 0.7)); o.footV = Math.max(V(31), V(32));
    o.skin = disc(L(nose, L(P(9), P(10), 0.5), 0.5), Math.max(1, ed * 0.1));
    // leg width: pants-coloured run across the thigh / shin (perpendicular to the bone), in shoulder widths
    // leg width: from the bone outward both ways while the cloth looks like the bone's own spot (the background stops it), in
    // shoulder widths (slim jeans ~0.3 at the shin, loose / cargo pants 0.4+)
    var widthAt = function (a, b, u) { var c = L(P(a), P(b), u), dx = P(b)[0] - P(a)[0], dy = P(b)[1] - P(a)[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      var rs = [-1, 0, 1].map(function (t) { return px(c[0] + nx * t, c[1] + ny * t); }).filter(Boolean); if (!rs.length) return null; var ref = medC(rs), tot = 0;
      [-1, 1].forEach(function (sd) { var t = 0, miss = 0, last = 0; while (t < sw * 0.8) { var q = px(c[0] + sd * nx * t, c[1] + sd * ny * t); if (!q) break; if (cd(q, ref) < 60) { last = t; miss = 0; } else if (++miss > 4) break; t += 0.5; } tot += last; });
      return tot / sw; };
    o.legW = function () { return [widthAt(23, 25, 0.55), widthAt(24, 26, 0.55), widthAt(25, 27, 0.5), widthAt(26, 28, 0.5)]; };
    o.ok = V(11) > 0.5 && V(12) > 0.5 && V(23) > 0.5 && V(24) > 0.5;
    // sunglasses on the 128 px face crop (made round the nose: nose at (64, 70), fs from the ears / eyes like MM108.grab)
    if (s.face && V(2) > 0.5 && V(5) > 0.5) {
      try {
        var b = s.box, A = s.aspect || 1, vp = function (i) { return [(b[0] + I[i].x * b[2]) * A, b[1] + I[i].y * b[3]]; };
        var e7 = vp(7), e8 = vp(8), e2 = vp(2), e5 = vp(5), n0 = vp(0), fs = Math.max(Math.hypot(e7[0] - e8[0], e7[1] - e8[1]) * 1.5, Math.hypot(e2[0] - e5[0], e2[1] - e5[1]) * 3.2);
        var f = function (p) { return [(p[0] - (n0[0] - fs / 2)) / fs * 128, (p[1] - (n0[1] - fs * 0.55)) / fs * 128]; };
        var F = pixels(s.face), fp = function (x, y) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x > 127 || y > 127) return null; var i = (y * 128 + x) * 4; return [F[i], F[i + 1], F[i + 2]]; };
        var eL = f(e2), eR = f(e5), d = Math.hypot(eL[0] - eR[0], eL[1] - eR[1]);
        if (d > 8) {
          var x0 = Math.min(eL[0], eR[0]) - d * 0.3, x1 = Math.max(eL[0], eR[0]) + d * 0.3, y0 = (eL[1] + eR[1]) / 2 - d * 0.05, y1 = y0 + d * 0.35, band = [], cheek = [];
          for (var yy = y0; yy <= y1; yy += 1) for (var xx = x0; xx <= x1; xx += 1) { var q = fp(xx, yy); if (q) band.push(q); }
          [eL, eR].forEach(function (e) { for (var dy = 0.65; dy <= 0.9; dy += 0.08) for (var dx = -0.15; dx <= 0.15; dx += 0.05) { var q = fp(e[0] + dx * d, e[1] + dy * d); if (q) cheek.push(q); } });
          var cl = med(cheek.map(lum)), bl = band.map(lum), dark = bl.filter(function (v) { return v < cl * 0.72; }).length / Math.max(1, bl.length);
          o.glass = { band: +(med(bl) / Math.max(1, cl)).toFixed(2), dark: +dark.toFixed(2), lens: hex(medC(band.filter(function (q) { return lum(q) < cl * 0.72; })) || [30, 30, 30]) };
        }
      } catch (e) {}
    }
    return o;
  }
  function lookFrom(tr, base) {
    var ss = (tr && tr.lookSamples) || []; if (!ss.length) return null;
    var R = ss.map(readSample).filter(Boolean); if (!R.length) return null;
    var all = function (k, f) { var a = []; R.forEach(function (r) { if (!f || f(r)) (r[k] || []).forEach(function (c) { a.push(c); }); }); return a; };
    var skin = medC(all("skin")) || [200, 150, 120];
    var isSkin = function (c) { return cd(c, skin) < 42 && c[0] > c[2] + 8; };
    var hairC = medC(all("hairTop").filter(function (c) { return lum(c) < 150 && !isSkin(c); })) || medC(all("hairTop"));
    // hair = dark, not bluish (black / brown); the lit top of the head reads lighter than the hair on the shoulders
    var hl = hairC ? Math.max(105, lum(hairC) * 0.85) : 105;
    var isHair = function (c) { return lum(c) < hl && c[0] >= c[2] - 8 && !isSkin(c); };
    var sideH = medC(all("hairSide").filter(isHair)); if (sideH && (!hairC || lum(sideH) < lum(hairC))) hairC = [0, 1, 2].map(function (k) { return Math.round(sideH[k] * 0.7 + (hairC ? hairC[k] : sideH[k]) * 0.3); });
    var cloth = function (k, f) { return medC(all(k, f).filter(function (c) { return !isSkin(c) && !isHair(c); })); };
    // v114: top / band / sleeve colours from the LIT cloth, white-balance aware (owner's clip: the light blue hoodie came out
    // grey: the median took the shaded side; a phone video in a green field also has a colour cast)
    var wb = wbGains(all("up").concat(all("upArmL"), all("upArmR"), all("band"), all("shoe")).filter(function (c) { return !isSkin(c); }));
    var clothL = function (k, f) { return litC(all(k, f).filter(function (c) { return !isSkin(c) && !isHair(c); }), wb); };
    var up = clothL("up", function (r) { return r.ok; }), band = clothL("band", function (r) { return r.ok; });
    var slL = clothL("upArmL", function (r) { return r.armV[0] > 0.5; }), slR = clothL("upArmR", function (r) { return r.armV[1] > 0.5; });
    var foL = medC(all("foreL", function (r) { return r.armV[0] > 0.5; })), foR = medC(all("foreR", function (r) { return r.armV[1] > 0.5; }));
    var neck = cloth("neck");
    // a hood rim round the neck in the lower band's colour (a colour-block hoodie: the hood matches the band) / its own colour
    var ring = all("neckRing", function (r) { return r.ok; }), hoodN = band && up && cd(band, up) > 55 && ring.length ? ring.filter(function (c) { return cd(c, band) < 40; }).length / ring.length : 0;
    // long hair: hair colour beside the neck / on the shoulders in most samples; wavy = hair also wide beside the face
    var hs = R.map(function (r) { var a = r.hairSide || []; return a.length ? a.filter(isHair).length / a.length : null; }).filter(function (v) { return v != null; });
    var hw = R.map(function (r) { var a = r.hairWide || []; return a.length ? a.filter(isHair).length / a.length : null; }).filter(function (v) { return v != null; });
    // long: hair on the shoulders in ≥ 30 % of the samples, or hair wide beside the face + on the shoulders at least once
    var longHair = hs.length ? (hs.filter(function (v) { return v > 0.4; }).length / hs.length >= 0.3 || (hw.length && med(hw) > 0.35 && hs.some(function (v) { return v > 0.3; }))) : null, wavy = !!longHair && hw.length && med(hw) > 0.35;
    // sunglasses: a dark band across both eyes in ≥ 40 % of the face crops
    var gl = R.map(function (r) { return r.glass; }).filter(Boolean), sunN = gl.filter(function (g) { return g.band < 0.78 && g.dark > 0.45; }).length;
    var sun = gl.length >= 2 && sunN / gl.length >= 0.4;
    var lens = sun ? medC(gl.filter(function (g) { return g.band < 0.78; }).map(function (g) { var v = parseInt(g.lens.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; })) : null;
    // pants: colour, loose (wide legs for the body) → cargo look when not jeans-blue
    var legsOk = function (r) { return r.legV > 0.5; };
    var pants = cloth("thigh", legsOk) || cloth("shin", legsOk);
    var shA = all("shoe", function (r) { return r.footV > 0.5; }).sort(function (a, b) { return lum(a) - lum(b); });
    var shoe = shA.length ? medC(shA.slice(Math.floor(shA.length * 0.6))) : null; // the brightest part of the foot spot (white shoes against grass / pants)
    var lw = []; R.forEach(function (r) { if (r.legV > 0.5) { var a = r.legW(); [a[2], a[3]].forEach(function (v) { if (v != null) lw.push(v); }); [a[0], a[1]].forEach(function (v) { if (v != null) lw.push(v * 0.8); }); } });
    var loose = lw.length >= 4 && med(lw) > 0.36;
    var jeans = pants && pants[2] > pants[0] + 25 && pants[2] > 90;
    var o = {
      n: R.length, skin: hex(skin), hairCol: hairC ? hex(hairC) : null, longHair: longHair, wavy: !!wavy,
      topCol: up ? hex(up) : null, bandCol: band && up && cd(band, up) > 55 ? hex(band) : null,
      sleeveL: slL ? hex(slL) : null, sleeveR: slR ? hex(slR) : null, foreL: foL ? hex(foL) : null, foreR: foR ? hex(foR) : null,
      hood: hoodN >= 0.05 || !!(neck && up && cd(neck, up) > 45 && !isSkin(neck) && !isHair(neck)), hoodCol: hoodN >= 0.05 && band ? hex(band) : neck ? hex(neck) : null, hoodN: +hoodN.toFixed(2),
      sun: sun, lensCol: lens ? hex(lens) : null, pantsCol: pants ? hex(pants) : null, loose: loose, cargo: loose && !jeans, legW: +med(lw).toFixed(2),
      shoeCol: shoe ? hex(whiteUp(shoe)) : null, white: !!shoe && lum(shoe) > 160 && sat(shoe) < 0.25,
      wb: wb ? wb.map(function (v) { return +v.toFixed(3); }) : null,
      dbg: { hs: hs.map(function (v) { return +v.toFixed(2); }), hw: hw.map(function (v) { return +v.toFixed(2); }), gl: gl }
    };
    // sleeves: long when the forearm is not skin; each side its own colour when they differ
    var fs = function (c) { return c && !isSkin(c); };
    o.sleeves = fs(foL) || fs(foR) ? "long" : "short";
    o.twoSleeves = !!(slL && slR && cd(slL, slR) > 60);
    o.blocks = !!(o.twoSleeves || o.bandCol || (slL && up && cd(slL, up) > 60) || (slR && up && cd(slR, up) > 60));
    return o;
  }
  // v114: white balance from the bright near-neutral cloth of the person (a white sleeve, white sneakers): per-channel gains
  // that make them neutral (0.85 … 1.18); not enough neutral pixels = no correction
  function wbGains(px) {
    var nb = px.filter(function (c) { return lum(c) > 150 && sat(c) < 0.2; }); if (nb.length < 16) return null;
    nb.sort(function (a, b) { return lum(b) - lum(a); }); nb = nb.slice(0, Math.max(16, Math.floor(nb.length * 0.6)));
    var m = [0, 0, 0]; nb.forEach(function (c) { m[0] += c[0]; m[1] += c[1]; m[2] += c[2]; }); m = m.map(function (v) { return v / nb.length; });
    var g = (m[0] + m[1] + m[2]) / 3; return m.map(function (v) { return clamp(g / Math.max(1, v), 0.85, 1.18); });
  }
  // v114: cloth colour of the lit side: pixels in the upper half of the brightness (shade dropped, specular top 3 % dropped);
  // the colour itself from the most coloured 40 % of them (shade greys a pastel colour, the lit side keeps it) at the lit
  // brightness; a cloth that is grey / white / black everywhere stays neutral
  function litC(arr, wb) {
    if (!arr || !arr.length) return null;
    var a = wb ? arr.map(function (c) { return [clamp(c[0] * wb[0], 0, 255), clamp(c[1] * wb[1], 0, 255), clamp(c[2] * wb[2], 0, 255)]; }) : arr.slice();
    if (a.length < 6) return medC(a);
    var L = a.map(lum).sort(function (x, y) { return x - y; }), lo = L[Math.floor(L.length * 0.5)], hi = L[Math.min(L.length - 1, Math.floor(L.length * 0.97))];
    var lit = a.filter(function (c) { var l = lum(c); return l >= lo && l <= hi; }); if (lit.length < 4) lit = a;
    var base = medC(lit), chr = function (c) { return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); };
    var byC = lit.slice().sort(function (x, y) { return chr(y) - chr(x); }).slice(0, Math.max(3, Math.ceil(lit.length * 0.4)));
    var col = medC(byC); if (!col || chr(col) < 16 || sat(col) < 0.1) return base;
    var k = Math.max(lum(base), lum(col)) / Math.max(1, lum(col));
    return col.map(function (v) { return clamp(v * k, 0, 255); });
  }
  // the look from MM108 / MM110 + v113 parts
  function fixLook(tr, L) {
    if (!L || L.seated) return L; // v113 parts are read from a standing whole body; a seated person (arms in the lap, legs folded) keeps the v108 / v110 look
    var X = null; try { X = lookFrom(tr, L); } catch (e) { X = null; }
    if (!X) return L; L.v113 = X;
    // sunglasses: the lens band is near its threshold in some crops (head turned, hair over an eye); v110's own eyewear vote
    // saying "sun", or 3+ face crops with a dark lens band, is enough
    if (!X.sun && X.dbg && X.dbg.gl) { var g3 = X.dbg.gl.filter(function (g) { return g.band < 0.8 && g.dark > 0.4; }).length; if ((L.v110 && L.v110.eyewear === "sun") || (g3 >= 3 && g3 / X.dbg.gl.length >= 0.3)) { X.sun = true; if (!X.lensCol) { var lz = X.dbg.gl.filter(function (g) { return g.band < 0.8; }).map(function (g) { return parseC(g.lens); }).filter(Boolean); if (lz.length) X.lensCol = hex(medC(lz)); } } }
    var beard = L.v110 && (L.v110.beard || L.v110.mustache);
    // sunglasses / long hair round the chin can tip v110's facial-hair vote; long hair + a beard in under 3 of 4 face crops = a woman
    if (beard && X.longHair && L.v110 && Array.isArray(L.v110.dbg) && L.v110.dbg.length >= 4) { var bf = L.v110.dbg.filter(function (d) { return d && (d[2] > 0.38 || (d[3] > 0.8 && d[2] > 0.2)); }).length / L.v110.dbg.length; if (bf < 0.75) { beard = false; if (L.faceMale == null) L.fem = true; } }
    if (X.longHair && !beard) { L.fem = true; if (L.age === "kid") L.type = "girl"; else if (L.age === "older") L.type = "oldwoman"; else L.type = "woman"; L.hair = "long"; }
    if (X.hairCol) L.hairCol = X.hairCol; if (X.skin) L.skin = X.skin;
    // the cloth parts (sleeves, band, hood, loose pants, colours) only for a colour-block top: a plain T-shirt / frock / saree
    // keeps the v108 / v110 reading (tested on many more looks); hair, sunglasses and woman / man still apply
    X.gar = !!X.blocks && L.top !== "dress" && L.top !== "saree";
    if (X.gar) { if (X.topCol) L.topCol = X.topCol; if (X.pantsCol) L.botCol = X.pantsCol; if (X.shoeCol) L.shoeCol = X.shoeCol; }
    if (X.gar && X.sleeves === "long") { L.top = "shirt"; L.sleeves = "long"; }
    if (X.gar && X.loose) L.bottom = "pants"; // wide trouser legs read as "cloth between the knees" (skirt) by v108
    if (L.fem && L.v110) { L.v110.beard = false; L.v110.mustache = false; } // the dark lens edge / hair at the chin is not a moustache on a woman with long hair
    if (L.v110) { if (X.sun) { L.v110.eyewear = "sun"; L.v110.lensCol = X.lensCol || L.v110.lensCol; } if (X.hairCol) L.v110.hairCol = X.hairCol; if (X.gar) L.v110.topKind = "hoodie"; if (X.gar && X.shoeCol) L.v110.shoesSeen = true; }
    if (X.gar) {L.names = L.names || {}; L.names.top = NAMEF(parseC(X.topCol) || [128, 128, 128]); L.names.bot = X.pantsCol ? NAMEF(parseC(X.pantsCol)) : L.names.bot; L.names.shoe = X.shoeCol ? NAMEF(parseC(X.shoeCol)) : L.names.shoe; L.names.hair = X.hairCol ? NAMEF(parseC(X.hairCol)) : L.names.hair; }
    if (X.gar && (X.twoSleeves || X.bandCol)) L.names.top2 = "";
    return L;
  }
  // white sneakers in the shade of the legs read light grey on a phone video: a bright near-neutral shoe is lifted to white (tint kept)
  function whiteUp(c) { if (!c || lum(c) <= 160 || sat(c) >= 0.25 || lum(c) >= 225) return c; var k = 232 / Math.max(1, lum(c)); return c.map(function (v) { return clamp(v * k, 0, 255); }); }
  function parseC(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; var v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  // the character's look fields drawn by mm3d.js / index.html
  // phone video colours come out pale (sun, auto exposure): cloth colours get some of their colour back (saturation × 1.45)
  function vivid(h) { var c = parseC(h); if (!c) return h; var l = lum(c); return hex(c.map(function (v) { return clamp(l + (v - l) * 1.45, 0, 255); })); }
  function toO(o, X) {
    if (!o || !X) return o;
    if (X.loose && X.blocks && X.gar !== false && o.top !== "dress" && o.top !== "saree") o.bottom = "pants";
    if (/woman|girl/.test(o.type || "")) { o.beard = false; o.mustache = false; }
    if (X.longHair) { o.hair = "long"; if (X.wavy) o.hairWavy = true; }
    if (X.hairCol) o.hairCol = X.hairCol;
    var G = X.gar !== false && X.blocks && o.top !== "dress" && o.top !== "saree"; // cloth parts only for a colour-block top (see fixLook)
    if (G && X.topCol) o.topCol = vivid(X.topCol);
    if (G && X.sleeves === "long") { o.top = "shirt"; o.sleeves = "long"; }
    if (G && X.twoSleeves) { o.sleeveL = vivid(X.sleeveL); o.sleeveR = vivid(X.sleeveR); delete o.sleeveCol; }
    else if (G && X.sleeveL && X.topCol && cd(parseC(X.sleeveL), parseC(X.topCol)) > 60) o.sleeveCol = vivid(X.sleeveL);
    if (G && X.bandCol) o.bandCol = vivid(X.bandCol);
    if (G && X.hood) { o.hood = true; o.hoodCol = vivid(X.hoodCol || X.bandCol || X.topCol); o.topKind = "hoodie"; o.collar = false; }
    if (X.sun) { o.glasses = true; o.glassType = "sun"; o.glassShape = "wayfarer"; var lc = parseC(X.lensCol) || [40, 40, 40]; o.lensCol = hex(lc.map(function (v) { return v * 0.45; })); } // the lens seen through a bright face crop is lighter than it is
    if (G) { if (X.pantsCol) o.botCol = X.pantsCol; if (X.loose) o.pantsFit = "loose"; if (X.cargo) o.cargo = true; }
    if (G) { if (X.shoeCol) o.shoeCol = X.shoeCol; if (X.white) { o.shoes = "sneakers"; o.shoeCol = X.shoeCol; } }
    o.v113 = { blocks: !!G, sun: !!X.sun, long: !!X.longHair };
    return o;
  }
  // colour words by hue (light blue / pink / yellow read right on pale video colours)
  function cname2(h) { var c = parseC(h); if (!c) return ""; var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, sv = mx ? d / mx : 0, hu = 0;
    if (d > 0) { hu = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hu *= 60; if (hu < 0) hu += 360; }
    if (sv < (hu >= 190 && hu < 255 && l > 0.55 ? 0.12 : 0.2)) return l > 0.82 ? "white" : l > 0.6 ? "light grey" : l > 0.3 ? "grey" : l > 0.15 ? "dark grey" : "black";
    var nm = hu < 15 || hu >= 340 ? (l > 0.7 ? "pink" : "red") : hu < 34 ? (l > 0.7 ? "peach" : l < 0.35 ? "brown" : "orange") : hu < 70 ? (l < 0.35 ? "brown" : "yellow") : hu < 160 ? "green" : hu < 200 ? "teal" : hu < 255 ? (l > 0.62 ? "light blue" : "blue") : hu < 290 ? "purple" : "pink";
    if (sv < 0.25 && l < 0.45 && nm !== "pink") nm = (l < 0.3 ? "dark " : "") + "grey"; return nm; }
  function line13(c) {
    var o = c.o || {}, W = { boy: "Boy", girl: "Girl", man: "Man", woman: "Woman", oldman: "Man", oldwoman: "Woman" }[o.type] || "Person";
    var age = { kid: "Kid", teen: "Teen", adult: "Adult", older: "Older" }[(o.v108 && o.v108.age) || (o.type === "boy" || o.type === "girl" ? "kid" : "adult")] || "Adult";
    var acts = (c.v2acts || []).join(" → ");
    var top = (o.topCol ? cname2(o.topCol) + " " : "") + (o.hood ? "hoodie" : o.sleeves === "short" ? "T-shirt" : "top"), bits = [];
    if (o.sleeveL && o.sleeveR) bits.push(cname2(o.sleeveR) + " right sleeve, " + cname2(o.sleeveL) + " left sleeve"); else if (o.sleeveCol) bits.push(cname2(o.sleeveCol) + " sleeves");
    if (o.bandCol) bits.push(cname2(o.bandCol) + " lower band"); if (o.hood) bits.push((o.hoodCol ? cname2(o.hoodCol) + " " : "") + "hood");
    var parts = [top + (bits.length ? " (" + bits.join(", ") + ")" : "")];
    if (o.bottom === "pants" || !o.bottom) parts.push((o.botCol ? cname2(o.botCol) + " " : "") + (o.pantsFit === "loose" ? (o.cargo ? "loose cargo pants" : "loose pants") : "pants"));
    parts.push((o.shoeCol ? cname2(o.shoeCol) + " " : "") + (o.shoes === "sandals" ? "sandals" : "sneakers"));
    var ex = []; if (o.glasses) ex.push(o.glassType === "sun" ? "sunglasses" : "glasses"); if (o.hair === "long") ex.push("long " + (o.hairWavy ? "wavy " : "") + (o.hairCol ? cname2(o.hairCol).replace(/grey/, "dark") + " " : "") + "hair");
    return [W, age].concat(acts ? [acts] : []).concat([parts.join(", ")]).concat(ex.length ? [ex.join(", ")] : []).join(" · ");
  }
  function extras(o) {
    var p = [], cn = function (h) { var c = parseC(h); return c ? NAMEF(c) : ""; };
    if (o.hood) p.push("hood");
    if (o.sleeveL && o.sleeveR) p.push(cn(o.sleeveR) + " right sleeve, " + cn(o.sleeveL) + " left sleeve");
    if (o.bandCol) p.push(cn(o.bandCol) + " lower band");
    if (o.pantsFit === "loose") p.push(o.cargo ? "loose cargo pants" : "loose pants");
    if (o.hairWavy) p.push("long wavy hair");
    return p;
  }
  function wrapLook() {
    var M8 = window.MM108; if (!M8 || !M8.__v110) return false; if (M8.__v113) return true;
    var lk = M8.looks; M8.looks = function (an) { return lk.apply(this, arguments).then(function (L) { return (L || []).map(function (l, i) { try { return fixLook(an.tracks[i], l); } catch (e) { return l; } }); }); };
    var om = M8.onMade; M8.onMade = function (made, an, Ls) {
      var r = om.apply(this, arguments);
      (made || []).forEach(function (c, i) {
        var L = Ls && Ls[i]; if (L && L.v113 && c.o) { toO(c.o, L.v113); if (L.fem) { c.o.type = L.type; if (c.o.v108) c.o.v108.fem = true; } }
        var tr = an && an.tracks && an.tracks[i]; if (tr && tr.v113 && tr.v113.dance) { c.v2acts = (tr.v108 && tr.v108.acts) || ["Dancing"]; c.v113 = { dance: 1, energy: tr.v113.energy }; }
      });
      return r;
    };
    // the Detected line: + hood, sleeve colours, band, loose cargo pants, wavy hair
    var M10 = window.MM110;
    if (M10 && M10.lineOf && !M10.__v113) { var l10 = M10.lineOf; M10.lineOf = function (c) { var o = (c && c.o) || {}; if (o.v113 && (o.hood || o.bandCol || (o.sleeveL && o.sleeveR))) return line13(c); var s = l10.apply(this, arguments), ex = extras(o); return s + (ex.length ? " · " + ex.join(", ") : ""); }; M10.__v113 = 1; }
    M8.__v113 = 1; return true;
  }

  /* ================= D. fidelity (tests) ================= */
  var KEYS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
  // m: mocap (17 world points, y down), t0: its start in the video (s), raw: frames [[{img}],…] at rawFps, aspect
  // → mean / p90 of the per-frame RMS 2D error after a scale + shift fit (% of body height), + jitter (m / frame²)
  function fid(m, t0, raw, rawFps, aspect) {
    var errs = [], n = m.n;
    for (var i = 0; i < n; i++) {
      var t = t0 + i / m.fps, j = Math.round(t * rawFps); var ps = raw[j]; if (!ps || !ps.length) continue;
      var p = ps.slice().sort(function (a, b) { return sz(b) - sz(a); })[0]; if (!p || !p.img) continue;
      var W = [], Q = [];
      KEYS.forEach(function (k, ki) { var q = p.img[k]; if (vis(q) < 0.5) return; var b = (i * 17 + ki) * 3; W.push([m.d[b], m.d[b + 1]]); Q.push([q.x * aspect, q.y]); });
      if (W.length < 8) continue;
      var mw = [0, 0], mq = [0, 0]; W.forEach(function (w, k) { mw[0] += w[0]; mw[1] += w[1]; mq[0] += Q[k][0]; mq[1] += Q[k][1]; }); mw = mw.map(function (v) { return v / W.length; }); mq = mq.map(function (v) { return v / W.length; });
      var num = 0, den = 0; W.forEach(function (w, k) { num += (w[0] - mw[0]) * (Q[k][0] - mq[0]) + (w[1] - mw[1]) * (Q[k][1] - mq[1]); den += Math.pow(w[0] - mw[0], 2) + Math.pow(w[1] - mw[1], 2); });
      var s = num / (den || 1), e = 0; W.forEach(function (w, k) { e += Math.pow(s * (w[0] - mw[0]) + mq[0] - Q[k][0], 2) + Math.pow(s * (w[1] - mw[1]) + mq[1] - Q[k][1], 2); });
      var bh = Math.abs(Math.max(p.img[27].y, p.img[28].y) - p.img[0].y) || 0.3;
      errs.push(Math.sqrt(e / W.length) / bh * 100);
    }
    function sz(p) { var I = p.img; return Math.abs(Math.max(I[27].y, I[28].y) - I[0].y); }
    var s2 = errs.slice().sort(function (a, b) { return a - b; });
    return { frames: errs.length, mean: errs.length ? +(errs.reduce(function (a, b) { return a + b; }, 0) / errs.length).toFixed(2) : null, p90: s2.length ? +s2[Math.floor(s2.length * 0.9)].toFixed(2) : null, jitter: window.MM107 ? +window.MM107.jitter(m.d, 51, n).toFixed(5) : null };
  }

  function boot() { wrapAnalysis(); wrapPrep(); if (!wrapLook()) setTimeout(boot, 200); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("load", boot);
  window.MM113 = { litC: litC, wbGains: wbGains, ST: ST, probe: probe, plan: plan, upright: upright, danceOf: danceOf, postTrack: postTrack, readSample: readSample, lookFrom: lookFrom, fixLook: fixLook, toO: toO, extras: extras, fid: fid, boot: boot };
})();
