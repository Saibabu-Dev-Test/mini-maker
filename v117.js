/* v117: Video → Animation looks like the REAL video + original / animation side by side by default + an English export popup.
   Owner 2026-12-17 (Telugu-English): "the animation must come exactly like the real video: breathing, body shape, style, feet,
   hands, dress moves, hair moves — whatever is in the video. Original video and animation side by side (pakka pakkane) by
   default after the conversion. At export a popup in English: Both together (side by side) or Only animation."
   Why the v115 split "did not work" for him: the ⧉ Side by side view started OFF after every conversion (it copied the old
   people's view flag, which is off on a first conversion) and the export choice lived in a select deep in the Export tab with
   "Animation only" as its default, so Render always wrote the animation alone and nobody was asked.
   What v117 adds (all pure functions of timeline time: preview == HQ export == recorder export):
   A  side by side is ON after every Video → Animation (the people carry vsrc.view = 1); the Export button asks in English
      "Both together (side by side)" / "Only animation" (+ "2 separate files") whenever the project has an original video;
      the answer sets the Export tab's Video choice and the export runs (HQ + old recorder + Quick draft); fits 412x915 / 915x412.
   B  matching the video person (read from her own 33-point frames, tr._raw, per character in c.v117):
      1 body proportions: shoulder width, hip width, upper arm / forearm / thigh / shin length vs her torso (vs typical
        proportions, ±15 %, 70 % of the reading) → 3D bone lengths (overall height kept) + 2D shoulder / hip width + leg length
      2 breathing: the chest / shoulders rise from her own torso when she stands still (0.12-0.7 Hz of the shoulder height over
        the hips, only when it is breathing-sized), else a calm breath whose rate rises when she moves (0.25 → 0.5 Hz)
        → 3D chest swell + shoulders lift, 2D shoulders + chest
      3 feet: heel → toe from the video (toe-out, toe up / down, on the toes) with a flat foot while the foot is planted
        (no tilting / sliding sole on the floor); the pitch is measured against her OWN flat-foot slope (median while planted:
        the reader's heel point sits above the toe tip, so a standing person read as tiptoes before) → 3D foot + toe bones
        (before the v115 ground contact), 2D foot angle (dead zone, ±0.35)
      4 hands: wrist bend + wrist roll from the wrist / index / pinky points → 3D hand bone aim + roll, 2D hand angle
      5 dress: the top's hem (hoodie / shirt / kurta / dress / skirt / saree) lags, twists and flares with her real hip
        motion (damped spring on the hip path + turn speed) → 3D body shader hem offset, 2D hem / skirt shape
      6 hair: the v115 hair springs are driven by the head at 6 Hz (was 3.5 Hz: quick head flicks now reach the hair)
   window.MM117 (tests: MM117.ST, build, at, ask, shapeK, stat) */
(function () {
  "use strict";
  var ST = { on: true, ask: true, fac: 0.7, lim: 0.15, hemK: 80, hemZ: 0.28, brAmp: 1, hairHeadHz: 6 };
  function H() { return window.HS; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : NaN; }
  function say(t) { try { if (window.HS && HS.toast) HS.toast(t); } catch (e) {} }
  function bw(a, fc, fs) { return window.MM115 && window.MM115.bw ? window.MM115.bw(a, fc, fs) : a.slice(); }
  var stat = { built: 0, asked: 0, answered: [], err: null };

  /* ================= B. the video person's own details ================= */
  // world landmark k of a frame in character space (x = image x, y up, z toward the camera = the character's front)
  function Wp(p, k) { var q = p && p.world && p.world[k]; return q ? [+q.x || 0, -(+q.y || 0), -(+q.z || 0)] : null; }
  function Ip(p, k) { var q = p && p.img && p.img[k]; return q ? [+q.x || 0, +q.y || 0, q.visibility == null ? 1 : +q.visibility] : null; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function len(a) { return Math.hypot(a[0], a[1], a[2]); }
  function nrm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }
  // typical MediaPipe world-landmark proportions vs the torso (shoulder centre → hip centre), man / woman
  var NORM = { m: { sh: 0.68, hp: 0.4, ua: 0.6, fa: 0.52, th: 0.86, sn: 0.82 }, f: { sh: 0.66, hp: 0.43, ua: 0.6, fa: 0.51, th: 0.87, sn: 0.81 } };
  function fill(arr) { // NaN gaps → linear between the nearest good values (ends held)
    var n = arr.length, out = arr.slice(), last = -1, i, j;
    for (i = 0; i < n; i++) if (isFinite(out[i])) { if (last < 0) for (j = 0; j < i; j++) out[j] = out[i]; else for (j = last + 1; j < i; j++) out[j] = out[last] + (out[i] - out[last]) * (j - last) / (i - last); last = i; }
    if (last < 0) return null; for (j = last + 1; j < n; j++) out[j] = out[last]; return out;
  }
  function build(c, raw, fem) {
    if (!raw || !raw.f || !(raw.last > raw.first + 4)) return null;
    var fps = raw.fps || 30, f0 = raw.first, n = raw.last - f0 + 1, i, k, P = [];
    for (i = 0; i < n; i++) { var p = raw.f[f0 + i]; P.push(p && p.world && p.world.length >= 33 ? p : null); }
    var good = P.filter(Boolean).length; if (good < Math.max(5, n * 0.3)) return null;
    var vis = function (p, k2) { var q = Ip(p, k2); return q && q[2] > 0.5 && q[1] > -0.02 && q[1] < 1.02; };
    // 1. proportions (medians over clearly seen frames)
    var M = { sh: [], hp: [], ua: [], fa: [], th: [], sn: [], tl: [] };
    P.forEach(function (p) { if (!p) return; var L = function (a, b) { return vis(p, a) && vis(p, b) ? len(sub(Wp(p, a), Wp(p, b))) : NaN; };
      var tl = vis(p, 11) && vis(p, 12) && vis(p, 23) && vis(p, 24) ? len(sub(mid(Wp(p, 11), Wp(p, 12)), mid(Wp(p, 23), Wp(p, 24)))) : NaN; if (!(tl > 0.2)) return;
      M.tl.push(tl); M.sh.push(L(11, 12) / tl); M.hp.push(L(23, 24) / tl); M.ua.push((L(11, 13) + L(12, 14)) / 2 / tl); M.fa.push((L(13, 15) + L(14, 16)) / 2 / tl); M.th.push((L(23, 25) + L(24, 26)) / 2 / tl); M.sn.push((L(25, 27) + L(26, 28)) / 2 / tl); });
    var NM = NORM[fem ? "f" : "m"], shape = { n: M.tl.length };
    ["sh", "hp", "ua", "fa", "th", "sn"].forEach(function (q) { var v = med(M[q]); shape[q] = M[q].filter(isFinite).length >= 5 && isFinite(v) ? r3(clamp(1 + (v / NM[q] - 1) * ST.fac, 1 - ST.lim, 1 + ST.lim)) : 1; shape["raw_" + q] = isFinite(v) ? r3(v) : null; });
    // per-frame signals
    var T = [], A = [], hd = [], wr2 = [], sole = [], fa2 = [], plantRaw = [[], []], sx = [], hipx = [], yaw = [], hY = [], g2 = [];
    for (i = 0; i < n; i++) {
      var p2 = P[i]; if (!p2) { T.push(NaN); A.push(NaN); hd.push(null); wr2.push(null); sole.push(null); fa2.push(null); sx.push(NaN); hipx.push(NaN); yaw.push(NaN); hY.push(NaN); g2.push(NaN); continue; }
      var sm = mid(Wp(p2, 11), Wp(p2, 12)), hm = mid(Wp(p2, 23), Wp(p2, 24)); T.push(sm[1] - hm[1]);
      var hand = [], w2 = [];
      [[15, 17, 19, 21, 13], [16, 18, 20, 22, 14]].forEach(function (s) {
        var ok = vis(p2, s[0]) && (vis(p2, s[1]) || vis(p2, s[2]));
        var w = Wp(p2, s[0]), dir = nrm(sub(mid(Wp(p2, s[1]), Wp(p2, s[2])), w)), acr = nrm(sub(Wp(p2, s[2]), Wp(p2, s[1])));
        hand.push(ok ? dir.concat(acr) : null);
        var e = Ip(p2, s[4]), wi = Ip(p2, s[0]), m2 = Ip(p2, s[1]), m3 = Ip(p2, s[2]);
        if (ok && e && wi) { var a1 = Math.atan2(wi[1] - e[1], wi[0] - e[0]), a2 = Math.atan2((m2[1] + m3[1]) / 2 - wi[1], (m2[0] + m3[0]) / 2 - wi[0]), d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; w2.push(d); } else w2.push(NaN);
      });
      hd.push(hand); wr2.push(w2);
      var so = [], f2 = [];
      [[27, 29, 31], [28, 30, 32]].forEach(function (s, si) {
        var ok = vis(p2, s[1]) && vis(p2, s[2]), sv = ok ? nrm(sub(Wp(p2, s[2]), Wp(p2, s[1]))) : null;
        if (sv) { var hl = sub(Wp(p2, 23), Wp(p2, 24)), fw = nrm([-hl[2], 0, hl[0]]), dp = sv[0] * fw[0] + sv[2] * fw[2]; if (dp < -0.3) { sv = [sv[0] - 2 * dp * fw[0], sv[1], sv[2] - 2 * dp * fw[2]]; } } // a toe pointing backwards = a heel / toe mix-up: mirrored forward
        so.push(sv);
        var he = Ip(p2, s[1]), to = Ip(p2, s[2]); f2.push(ok ? Math.atan2(to[1] - he[1], Math.abs(to[0] - he[0]) + 1e-3) : NaN); // image: + = toe lower than heel
        plantRaw[si].push(ok ? Math.max(he[1], to[1]) : NaN);
      });
      sole.push(so); fa2.push(f2);
      var lw = Wp(p2, 15), rw = Wp(p2, 16), la = Wp(p2, 27), ra = Wp(p2, 28); A.push(0); hipx.push(0); // activity filled below
      sx.push([lw, rw, la, ra]);
      var L23 = Wp(p2, 23), R24 = Wp(p2, 24); yaw.push(Math.atan2(-(L23[2] - R24[2]), L23[0] - R24[0]));
      var s1 = Ip(p2, 11), s2 = Ip(p2, 12); hY.push(s1 && s2 ? (s1[0] < s2[0] ? 1 : 0) : NaN);
      var i23 = Ip(p2, 23), i24 = Ip(p2, 24), nose = Ip(p2, 0), ft = Math.max(Ip(p2, 27)[1], Ip(p2, 28)[1]); g2.push(i23 && i24 && nose ? [(i23[0] + i24[0]) / 2, (i23[1] + i24[1]) / 2, Math.max(0.05, ft - nose[1])] : NaN);
    }
    // activity: wrists + ankles speed (m/s), 1 Hz
    var act = new Array(n); for (i = 0; i < n; i++) { var a0 = sx[i], b0 = sx[i - 1]; act[i] = a0 && b0 && a0.length ? (len(sub(a0[0], b0[0])) + len(sub(a0[1], b0[1])) + len(sub(a0[2], b0[2])) + len(sub(a0[3], b0[3]))) / 4 * fps : NaN; }
    act = fill(act) || new Array(n).fill(0); act = bw(act, 1, fps).map(function (v) { return Math.max(0, v); });
    // 2. breathing
    var Tf = fill(T) || new Array(n).fill(0), lo = bw(Tf, 0.12, fps), hi = bw(Tf, 0.7, fps), meas = hi.map(function (v, j) { return v - lo[j]; });
    var br = new Array(n), ph = 0, mw = [];
    for (i = 0; i < n; i++) {
      var a = act[i], f = 0.25 + 0.25 * clamp(a / 1.0, 0, 1); ph += 2 * Math.PI * f / fps;
      var syn = Math.sin(ph) * (0.6 + 0.4 * clamp(a, 0, 1));
      // measured: only while still, and only when its size looks like breathing (1-12 mm)
      var w0 = 0; if (a < 0.25) { var rms = 0, c2 = 0; for (var j2 = Math.max(0, i - Math.round(fps * 2)); j2 <= Math.min(n - 1, i + Math.round(fps * 2)); j2++) { rms += meas[j2] * meas[j2]; c2++; } rms = Math.sqrt(rms / Math.max(1, c2)); if (rms > 0.001 && rms < 0.012) w0 = clamp(1 - a / 0.25, 0, 1); }
      mw.push(w0); br[i] = clamp(w0 * clamp(meas[i] / 0.006, -1, 1) + (1 - w0) * syn, -1, 1);
    }
    // 3. feet: toe heading + pitch (character space), planted flag from the picture
    var foot = [[], []], plant = [[], []], pbase = [0, 0];
    for (var s = 0; s < 2; s++) {
      var X = [], Y = [], Z = []; sole.forEach(function (so2) { var v = so2 && so2[s]; X.push(v ? v[0] : NaN); Y.push(v ? v[1] : NaN); Z.push(v ? v[2] : NaN); });
      X = fill(X); Y = fill(Y); Z = fill(Z); if (!X) { foot[s] = null; continue; }
      X = bw(X, 5, fps); Y = bw(Y, 5, fps); Z = bw(Z, 5, fps);
      var fy = fill(plantRaw[s]) || new Array(n).fill(0), fo = fill(plantRaw[1 - s]) || fy, bh = (fill(g2.map(function (g) { return g && g[2]; })) || new Array(n).fill(0.5));
      var win = Math.round(fps * 0.6);
      for (i = 0; i < n; i++) {
        // the local floor = the lowest picture point of either foot within ±0.6 s (filled once: was refilled per sample)
        var gr = -Infinity; for (var q = Math.max(0, i - win); q <= Math.min(n - 1, i + win); q++) gr = Math.max(gr, fy[q], fo[q]);
        var ht = (gr - fy[i]) / Math.max(0.05, bh[i]), sp = i ? Math.abs(fy[i] - fy[i - 1]) / Math.max(0.05, bh[i]) * fps : 0;
        plant[s].push(ht < 0.03 && sp < 0.35 ? 1 : 0);
      }
      // 0/1 → smooth 0..1 (no pops)
      plant[s] = bw(plant[s], 3, fps).map(function (v) { return clamp(v, 0, 1); });
      // her own flat-foot slope: the reader's heel point sits higher than the toe tip and the depth of a foot seen from the
      // front is rough, so the slope while planted (median) is "flat"; pitch = the change from it (a standing person read
      // -0.34 rad = toes 20° down without this)
      var pits = [], flat = []; for (i = 0; i < n; i++) { var hz0 = Math.hypot(X[i], Z[i]) || 1e-6; pits.push(Math.atan2(Y[i], hz0)); if (plant[s][i] > 0.7) flat.push(pits[i]); }
      var base = clamp(isFinite(med(flat)) ? med(flat) : (isFinite(med(pits)) ? med(pits) : 0), -0.7, 0.4); pbase[s] = r3(base);
      for (i = 0; i < n; i++) { var hz = Math.hypot(X[i], Z[i]) || 1e-6, pit = clamp(pits[i] - base, -0.9, 0.6), pl = plant[s][i];
        // planted: the sole flat on the floor, unless she stands on her toes (heel up > ~17°)
        if (pit > -0.3) pit = pit * (1 - pl); foot[s].push([X[i] / hz, pit, Z[i] / hz]); }
    }
    // 4. hands: wrist direction + across (index − pinky), smoothed 6 Hz; 2D wrist bend (image)
    var hand3 = [null, null], hw = [0, 0];
    for (s = 0; s < 2; s++) {
      var ch = []; for (q = 0; q < 6; q++) ch.push([]); var seen = 0;
      hd.forEach(function (h2) { var v = h2 && h2[s]; if (v) seen++; for (var q2 = 0; q2 < 6; q2++) ch[q2].push(v ? v[q2] : NaN); });
      hw[s] = r3(clamp((seen / n - 0.3) / 0.4, 0, 1)); if (!hw[s]) continue;
      ch = ch.map(function (a2) { return bw(fill(a2), 6, fps); }); hand3[s] = ch;
    }
    var wr = [0, 1].map(function (s3) { var a3 = fill(wr2.map(function (w) { return w ? w[s3] : NaN; })); return a3 ? bw(a3, 5, fps).map(function (v) { return clamp(v, -1.1, 1.1); }) : null; });
    // 2D foot angle (+ = toe down on the screen; the 2D feet point right): from the foot's pitch change, small dead zone, ±0.35
    var fa = [0, 1].map(function (s3) { var F3 = foot[s3]; if (!F3) return null; return F3.map(function (q) { var p = q[1]; return Math.abs(p) < 0.12 ? 0 : clamp(-(p - (p > 0 ? 0.12 : -0.12)) * 0.6, -0.35, 0.35); }); });
    // 5. dress: a damped spring on the hip path (picture x / height in metres for a 1.7 m person) + the hips' turn speed
    var gx = fill(g2.map(function (g) { return g && g[0]; })) || new Array(n).fill(0.5), gy = fill(g2.map(function (g) { return g && g[1]; })) || new Array(n).fill(0.5), gh = fill(g2.map(function (g) { return g && g[2]; })) || new Array(n).fill(0.5);
    var ar = (window.HS && HS.S && HS.S.v115ar) || 1, bodyH = med(gh) || 0.5, mpu = 1.7 / bodyH; // metres per picture height
    var aspect = c.vsrc && c.vsrc.ar ? +c.vsrc.ar : 9 / 16;
    var px = bw(gx.map(function (v) { return v * aspect * mpu; }), 4, fps), py = bw(gy.map(function (v) { return -v * mpu; }), 4, fps);
    var yw = fill(yaw) || new Array(n).fill(0); for (i = 1; i < n; i++) { var dY = yw[i] - yw[i - 1]; while (dY > Math.PI) { yw[i] -= 2 * Math.PI; dY -= 2 * Math.PI; } while (dY < -Math.PI) { yw[i] += 2 * Math.PI; dY += 2 * Math.PI; } } yw = bw(yw, 3, fps);
    var hem = [], K = ST.hemK, Cd = 2 * ST.hemZ * Math.sqrt(K), sub2 = 4, dt = 1 / (fps * sub2), o = [0, 0, 0], v = [0, 0, 0], fl = 0;
    var acc = function (arr, j3) { var a4 = arr[Math.max(0, j3 - 1)], b4 = arr[j3], c4 = arr[Math.min(n - 1, j3 + 1)]; return (a4 - 2 * b4 + c4) * fps * fps; };
    for (i = 0; i < n; i++) {
      var ax = clamp(acc(px, i), -25, 25), ay = clamp(acc(py, i), -25, 25), aw = clamp(acc(yw, i), -120, 120), cy = Math.cos(yw[i]), sy2 = Math.sin(yw[i]);
      var lx = ax * cy, lz = -ax * sy2; // the sideways push seen in the picture, in the body's own frame
      for (var it = 0; it < sub2; it++) {
        var F = [-lx, -ay * 0.3, -aw]; // the cloth lags the hips (opposite their acceleration); hops lift it a little
        for (var q3 = 0; q3 < 3; q3++) { var kq = q3 === 2 ? K * 0.7 : K; v[q3] += (F[q3] * (q3 === 2 ? 0.05 : 1) - kq * o[q3] - Cd * v[q3]) * dt; o[q3] += v[q3] * dt; }
        o[0] = clamp(o[0], -0.07, 0.07); o[1] = clamp(o[1], -0.04, 0.04); o[2] = clamp(o[2], -0.35, 0.35);
      }
      var spin = i ? Math.abs(yw[i] - yw[i - 1]) * fps : 0; fl += (clamp(spin / 6, 0, 1) - fl) * clamp(4 / fps, 0, 1);
      hem.push([o[0], lz * 0 + o[1] * 0.5, o[2], fl]);
    }
    var D = { v: 1, fps: fps, n: n, shape: shape, pbase: pbase, br: br.map(function (x2) { return Math.round(x2 * 100); }), mw: r3(mw.reduce(function (x2, y2) { return x2 + y2; }, 0) / n),
      hand: hand3.map(function (h3) { if (!h3) return null; var out = []; for (var j4 = 0; j4 < n; j4++) for (var q4 = 0; q4 < 6; q4++) out.push(r3(h3[q4][j4])); return out; }), hw: hw,
      foot: foot.map(function (f3) { if (!f3) return null; var out = []; f3.forEach(function (x3) { out.push(r3(x3[0]), r3(x3[1]), r3(x3[2])); }); return out; }),
      plant: plant.map(function (p3) { return p3 && p3.length ? p3.map(function (x3) { return Math.round(x3 * 100); }) : null; }),
      wr: wr.map(function (a5) { return a5 ? a5.map(r3) : null; }), fa: fa.map(function (a5) { return a5 ? a5.map(r3) : null; }),
      sl: hY.map(function (x3) { return isFinite(x3) ? x3 : 1; }),
      hem: (function () { var out = []; hem.forEach(function (h4) { out.push(r3(h4[0]), r3(h4[1]), r3(h4[2]), r3(h4[3])); }); return out; })() };
    D.sl = fill(D.sl.map(Number)).map(function (x3) { return x3 > 0.5 ? 1 : 0; });
    return D;
  }
  // the dress kind's looseness (how much the hem moves)
  function hemAmp(o) { if (!o || o.suit || o.outfit) return 0; var T = o.top || "tshirt"; return o.topKind === "hoodie" || T === "kurta" || T === "dress" || T === "saree" ? 1 : T === "shirt" ? 0.7 : 0.6; }

  /* sampling at timeline-local time u (seconds from the moves' start) */
  function lerpA(A, i, j, a, w, k) { return A[i * w + k] + (A[j * w + k] - A[i * w + k]) * a; }
  function at(c, lt) {
    var D = c && c.v117, m = c && c.mocap; if (!D || !ST.on || !m) return null;
    var u = lt - (+m.a || 0), f = clamp(u * D.fps, 0, D.n - 1), i = Math.floor(f), j = Math.min(D.n - 1, i + 1), a = f - i, k;
    var r = { br: ((D.br[i] + (D.br[j] - D.br[i]) * a) / 100) * ST.brAmp, hand: [null, null], hw: D.hw || [0, 0], foot: [null, null], plant: [0, 0], hem: null, amp: hemAmp(c.o), shape: D.shape, wr: [0, 0], fa: [0, 0], sl: D.sl ? D.sl[Math.round(f)] : 1 };
    for (var s = 0; s < 2; s++) {
      if (D.hand && D.hand[s]) { var h = []; for (k = 0; k < 6; k++) h.push(lerpA(D.hand[s], i, j, a, 6, k)); r.hand[s] = h; }
      if (D.foot && D.foot[s]) { var q = []; for (k = 0; k < 3; k++) q.push(lerpA(D.foot[s], i, j, a, 3, k)); r.foot[s] = q; }
      if (D.plant && D.plant[s]) r.plant[s] = (D.plant[s][i] + (D.plant[s][j] - D.plant[s][i]) * a) / 100;
      if (D.wr && D.wr[s]) r.wr[s] = D.wr[s][i] + (D.wr[s][j] - D.wr[s][i]) * a;
      if (D.fa && D.fa[s]) r.fa[s] = D.fa[s][i] + (D.fa[s][j] - D.fa[s][i]) * a;
    }
    if (D.hem) { r.hem = []; for (k = 0; k < 4; k++) r.hem.push(lerpA(D.hem, i, j, a, 4, k)); }
    return r;
  }

  /* 3D: bone lengths / widths from her proportions (mm3d calls this right after the body-shape bones are set) */
  var LIMB = [["lowerarm_l", "ua"], ["lowerarm_r", "ua"], ["hand_l", "fa"], ["hand_r", "fa"], ["calf_l", "th"], ["calf_r", "th"], ["foot_l", "sn"], ["foot_r", "sn"]];
  function pre3d(it, c, lt) {
    if (!it || !it.bones) return;
    if (!it.v117rest) { it.v117rest = {}; LIMB.forEach(function (q) { var b = it.bones[q[0]]; if (b) it.v117rest[q[0]] = b.position.clone(); }); }
    var S = ST.on && c && c.mocap && c.v117 && c.v117.shape;
    LIMB.forEach(function (q) { var b = it.bones[q[0]], r0 = it.v117rest[q[0]]; if (b && r0) b.position.copy(r0).multiplyScalar(S ? S[q[1]] || 1 : 1); });
    if (!S) { it.v117k = null; return; }
    ["upperarm_l", "upperarm_r"].forEach(function (n) { var b = it.bones[n]; if (b) b.position.multiplyScalar(S.sh || 1); });
    ["thigh_l", "thigh_r"].forEach(function (n) { var b = it.bones[n]; if (b) b.position.multiplyScalar(S.hp || 1); });
    // keep her overall height (longer legs = a shorter-looking torso, not a taller person)
    var BW = it.bindW, dh = 0;
    if (BW && BW.thigh_l && BW.calf_l && BW.foot_l) dh = BW.thigh_l.distanceTo(BW.calf_l) * ((S.th || 1) - 1) + BW.calf_l.distanceTo(BW.foot_l) * ((S.sn || 1) - 1);
    var k = (it.h || 1) / Math.max(1e-6, (it.h || 1) + dh); if (isFinite(k) && Math.abs(1 - k) < 0.2) it.holder.scale.multiplyScalar(k); else k = 1;
    it.v117k = { sh: S.sh, hp: S.hp, ua: S.ua, fa: S.fa, th: S.th, sn: S.sn, k: r3(k) };
  }

  /* 2D: the pose the editor draws gets her details (drawPerson reads pose.v117) */
  function pose2dWrap() {
    var V2 = window.MMV2A; if (!V2 || !V2.pose2d || V2.__v117) return !!(V2 && V2.__v117);
    var p2 = V2.pose2d;
    V2.pose2d = function (c, t, cs) {
      var r = p2.apply(this, arguments);
      if (r && r.pp && c && c.v117 && ST.on) { try { var A = at(c, t - (+c.a || 0)); if (A) {
        var S = A.shape || {}, sl = A.sl; // sl = 1: her left shoulder is on the screen's left
        r.pp.v117 = { sw: S.sh || 1, hw: S.hp || 1, leg: ((S.th || 1) + (S.sn || 1)) / 2, br: A.br,
          wr: sl ? [A.wr[0], A.wr[1]] : [A.wr[1], A.wr[0]], fa: sl ? [A.fa[0], A.fa[1]] : [A.fa[1], A.fa[0]],
          hem: A.hem && A.amp ? [A.hem[0] * A.amp / 1.7, A.hem[3] * A.amp] : null };
        r.pp.v117.wr = r.pp.v117.wr.map(function (v) { return clamp(v * 0.8, -0.9, 0.9); });
      } } catch (e) {} }
      return r;
    };
    V2.__v117 = 1; return true;
  }

  /* after Video → Animation: build each person's details from her own read frames; the side by side view ON */
  function wrapMade() {
    var M7 = window.MM107; if (!M7 || !M7.__v115) return false; if (M7.__v117) return true;
    var om = M7.onMade;
    M7.onMade = function (made, an) {
      var r = om.apply(this, arguments);
      try { (made || []).forEach(function (c, i) { var tr = an && an.tracks && an.tracks[i], raw = tr && tr._raw; if (!raw) return;
        var fem = c.o && /^(woman|girl|oldwoman)$/.test(c.o.type || "");
        try { var D = build(c, raw, fem); if (D) { c.v117 = D; stat.built++; } } catch (e) { stat.err = String(e && e.message || e); } }); } catch (e) {}
      try { if (window.HS3D) window.HS3D.sync(); if (H()) H().drawNow(); } catch (e) {}
      return r;
    };
    M7.__v117 = 1; return true;
  }
  function wrapSource() {
    var M5 = window.MM115; if (!M5 || !M5.putSource) return false; if (M5.__v117) return true;
    var ps = M5.putSource;
    M5.putSource = function (file, an, at2, made) {
      var r = ps.apply(this, arguments);
      // v117: the original video beside the animation is the DEFAULT after every conversion
      try { if (!window.__v117Legacy && made && made.some(function (c) { return c.vsrc; })) { made.forEach(function (c) { if (c.vsrc) c.vsrc.view = 1; }); M5.setView(true); } } catch (e) {}
      return r;
    };
    M5.__v117 = 1;
    if (M5.ST) M5.ST.hairHeadHz = ST.hairHeadHz; // 6: the hair follows quick head moves
    return true;
  }

  /* ================= A. the export popup (English) ================= */
  var PASS = 0, POP = null;
  function css() {
    if (document.getElementById("v117css")) return; var s = document.createElement("style"); s.id = "v117css";
    s.textContent = "#v117ask{position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box}" +
      "#v117ask .b{background:#1c1c1e;color:#fff;border-radius:16px;width:100%;max-width:380px;max-height:calc(100% - 8px);overflow:auto;padding:14px 14px 10px;box-sizing:border-box;font:15px/1.35 system-ui,Roboto,sans-serif;box-shadow:0 8px 32px rgba(0,0,0,.5)}" +
      "#v117ask h3{margin:0 0 4px;font-size:17px}#v117ask p{margin:0 0 10px;color:#c7c7cc;font-size:13px}" +
      "#v117ask .o{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:0 0 8px;padding:10px 12px;border-radius:12px;border:1px solid #3a3a3c;background:#2c2c2e;color:#fff;font:600 15px system-ui,Roboto,sans-serif;text-align:left;cursor:pointer;min-height:48px}" +
      "#v117ask .o.go{background:#0a84ff;border-color:#0a84ff}#v117ask .o small{display:block;font-weight:400;font-size:12px;opacity:.8}#v117ask .o .i{font-size:22px;flex:0 0 auto}" +
      "#v117ask .r{display:flex;gap:8px;justify-content:space-between;align-items:center}#v117ask .l{background:none;border:0;color:#8ab4ff;font:13px system-ui,sans-serif;padding:8px 4px;cursor:pointer}" +
      "@media (max-height:460px){#v117ask .b{max-width:560px;padding:10px 12px 6px}#v117ask .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}#v117ask .o{margin:0 0 6px}#v117ask p{margin:0 0 6px}}";
    document.head.appendChild(s);
  }
  function hasSrc() { try { return !!(window.MM115 && window.MM115.hasSrc()); } catch (e) { return false; } }
  function close(v) { if (POP) { POP.remove(); POP = null; } return v; }
  // ask: shows the popup; cb(mode) with "split" | "anim" | "both" | null (cancel)
  function ask(cb, draft) {
    css(); close(); stat.asked++;
    var d = document.createElement("div"); d.id = "v117ask"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Export video");
    d.innerHTML = '<div class="b"><h3>Export video</h3><p>' + (draft ? "Quick draft · " : "") + 'This video was made from your original video. What should the exported video show?</p>' +
      '<div class="g"><button type="button" class="o go" data-v117="split"><span class="i">⧉</span><span>Both together (side by side)<small>Original video + animation in one video</small></span></button>' +
      '<button type="button" class="o" data-v117="anim"><span class="i">▶</span><span>Only animation<small>Just the animated video</small></span></button></div>' +
      '<div class="r">' + (draft ? '<span></span>' : '<button type="button" class="l" data-v117="both">2 separate files</button>') + '<button type="button" class="l" data-v117="cancel">Cancel</button></div></div>';
    document.body.appendChild(d); POP = d;
    d.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-v117]"); if (!b && e.target === d) b = { getAttribute: function () { return "cancel"; } }; if (!b) return;
      var m = b.getAttribute("data-v117"); close(); stat.answered.push(m); cb(m === "cancel" ? null : m);
    });
    try { d.querySelector(".o.go").focus(); } catch (e) {}
    return d;
  }
  function setMode(m) {
    var s = document.getElementById("v115ex"); if (!s) return;
    if (s.value !== m) { s.value = m; try { localStorage.setItem("mm-v115-exmode", m); } catch (e) {} }
    try { window.MM115.uiSync(); } catch (e) {}
  }
  function onClick(e) {
    if (PASS || !ST.ask || window.__v117NoAsk || window.__v117Legacy) return;
    var b = e.target && e.target.closest && e.target.closest("#render, #renderdraft"); if (!b || b.disabled) return;
    var h = H(); if (!h || !h.S || !h.S.kind || h.S.recording) return;
    if (!hasSrc()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var draft = b.id === "renderdraft";
    ask(function (m) {
      if (!m) { say("Export cancelled"); return; }
      setMode(draft && m === "both" ? "split" : m);
      say(m === "split" ? "Exporting: original + animation side by side" : m === "both" ? "Exporting 2 files: animation + side by side" : "Exporting: only animation");
      PASS++; try { b.click(); } finally { PASS--; }
    }, draft);
  }

  function boot() {
    var a = wrapMade(), b = wrapSource(), c = pose2dWrap();
    if (!(a && b && c)) setTimeout(boot, 250);
  }
  document.addEventListener("click", onClick, true);
  window.MM117 = { ST: ST, build: build, at: at, pre3d: pre3d, hemAmp: hemAmp, ask: ask, close: close, setMode: setMode, stat: stat, NORM: NORM };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
