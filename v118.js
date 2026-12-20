/* Mini Maker v118 (window.MM118) · owner 2026-12-18 on his phone (Realme RMX5116) with his dance clip:
   "this video laga correct ga raledu dance and her body and her hairs and her moves, not even smoothness, lagging somewhere,
    original video also struking"
   1 POSE FOR POSE: the 3D pose read by the pose reader is good at turning and depth but poor at where the arms and legs are
     in the picture (a knee lifted toward the camera, arms spread wide read short). v118 "lifts" every limb from the picture:
     the direction of each bone ON THE PICTURE comes from her own image points (smoothed, zero lag) and only the depth
     (toward / away from the camera) comes from the 3D read, with the bone's own length. So the animation's arms, legs,
     knees, squats, kicks and head land where hers are in the video (same angles side by side).
   2 HER LOOK: long dark wavy hair with volume (more, wider, wavy strands + a hair mass on the back of the head), a
     baggy oversized hoodie and wide straight cargo pants on a slim body (the v117 limb shortening read from baggy sleeves
     is limited: her real arms are not short).
   3 SMOOTH ON A PHONE: the play clock runs on the wall clock (a slow frame never slows the animation down), the hair
     mesh / auto framing reuse their memory (no per-frame garbage), the preview skips work a frame does not need.
   4 THE ORIGINAL VIDEO NEVER STUTTERS: while the video is read, a light copy (≤ 640 px, 30 frames a second, JPEG in
     memory) is kept of every frame; the side-by-side preview draws that copy by the timeline time (no seeking, no drift,
     audio follows the same clock). Before the copy exists (or for an old project) the <video> plays and small
     playbackRate nudges keep it in step; it seeks only on a big drift or a scrub. Export still uses the full-quality video.
   Everything stays a pure function of the timeline time (preview == export). */
(function () {
  "use strict";
  var ST = { on: true, lift: 1, limbLim: 0.05, proxyPx: 640, proxyFps: 30, proxyQ: 0.72, maxProxyMB: 60 };
  var CUTI = [5, 5, 5, 5, 5, 6, 6, 7, 7, 4.5, 4.5, 6, 6, 6.5, 6.5, 6.5, 6.5]; // per key (same order as MMV2A.KEYS), like v115
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : NaN; }
  function fillGaps(a) { var n = a.length, last = -1, i, j; for (i = 0; i < n; i++) if (isFinite(a[i])) { if (last < 0) for (j = 0; j < i; j++) a[j] = a[i]; else for (j = last + 1; j < i; j++) a[j] = a[last] + (a[i] - a[last]) * (j - last) / (i - last); last = i; } if (last < 0) return false; for (j = last + 1; j < n; j++) a[j] = a[last]; return true; }
  function bw(x, fc, fs) { var B = window.MM115 && window.MM115.bw; if (!B) return x.slice(); return B(x, Math.min(fc, fs / 2 - 0.4), fs); }

  /* ================= 1. pose for pose: limbs lifted from the picture ================= */
  // chains (parent → child), in the order they are rebuilt: torso / head first, then arms and legs from the new shoulders / hips
  var LIMBS = [[11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
  var stat = { lifted: 0, err: null, last: null };
  function lift(c, raw, aspect) {
    var M = c && c.mocap; if (!ST.on || !ST.lift || !M || !M.d || !raw || !raw.f || M.v118 || !window.MMV2A) return null;
    var K = window.MMV2A.KEYS, n = M.n, fm = M.fps || 30, F = raw.fps || 15, f0 = raw.first, nr = raw.last - f0 + 1, asp = aspect > 0 ? aspect : 16 / 9;
    if (!(n > 8) || !(nr > 4)) return null;
    var ix = function (k) { return K.indexOf(k); }, kk, i, j, q;
    // her image points (x in picture heights, y down), visibility; gaps filled, zero-lag low-pass, then at the mocap rate
    var IX = [], IY = [], VS = [];
    for (kk = 0; kk < 17; kk++) {
      var ax = new Array(nr), ay = new Array(nr), av = new Array(nr);
      for (i = 0; i < nr; i++) { var p = raw.f[f0 + i], m = p && p.img && p.img[K[kk]]; ax[i] = m ? +m.x * asp : NaN; ay[i] = m ? +m.y : NaN; av[i] = m ? (m.visibility == null ? 1 : +m.visibility) : NaN; }
      if (!fillGaps(ax) || !fillGaps(ay)) return null; fillGaps(av);
      ax = bw(ax, CUTI[kk], F); ay = bw(ay, CUTI[kk], F); av = bw(av, 2, F);
      var rx = new Float64Array(n), ry = new Float64Array(n), rv = new Float64Array(n);
      for (j = 0; j < n; j++) { var r = clamp(j * F / fm, 0, nr - 1), a = Math.floor(r), b = Math.min(nr - 1, a + 1), w = r - a; rx[j] = ax[a] + (ax[b] - ax[a]) * w; ry[j] = ay[a] + (ay[b] - ay[a]) * w; rv[j] = av[a] + (av[b] - av[a]) * w; }
      IX.push(rx); IY.push(ry); VS.push(rv);
    }
    var d = M.d, D = new Float64Array(d.length); for (i = 0; i < d.length; i++) D[i] = +d[i] || 0; // world (pose-reader axes: x right, y down, z away)
    var g = function (A, jj, k, qq) { return A[(jj * 17 + ix(k)) * 3 + qq]; }, s3 = function (A, jj, k, v) { var o = (jj * 17 + ix(k)) * 3; A[o] = v[0]; A[o + 1] = v[1]; A[o + 2] = v[2]; };
    var W = function (jj, k) { return [g(D, jj, k, 0), g(D, jj, k, 1), g(D, jj, k, 2)]; }, I2 = function (jj, k) { var t = ix(k); return [IX[t][jj], IY[t][jj]]; };
    var mid3 = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }, mid2 = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    // metres per picture height at her: her 3D torso / her picture torso, slowly varying (a 1-2 s bend does not change it)
    var ratio = []; for (j = 0; j < n; j++) { var wt = mid3(W(j, 11), W(j, 12)), wh = mid3(W(j, 23), W(j, 24)), it2 = mid2(I2(j, 11), I2(j, 12)), ih = mid2(I2(j, 23), I2(j, 24)); var lw = Math.hypot(wt[0] - wh[0], wt[1] - wh[1], wt[2] - wh[2]), li = Math.hypot(it2[0] - ih[0], it2[1] - ih[1]); ratio.push(li > 0.01 ? lw / li : NaN); }
    var s0 = med(ratio); if (!(s0 > 0)) return null;
    ratio = ratio.map(function (v) { return isFinite(v) ? clamp(v, s0 * 0.75, s0 * 1.3) : s0; }); var S = bw(ratio, 0.25, fm);
    // bone lengths: the longer of her 3D read and what the picture shows when the bone lies flat to the camera (p90)
    var LEN = {}; LIMBS.concat([[0, 0]]).forEach(function (L) { if (!L[1]) return; var a3 = [], a2 = []; for (j = 0; j < n; j++) { var p0 = W(j, L[0]), p1 = W(j, L[1]); a3.push(Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])); var i0 = I2(j, L[0]), i1 = I2(j, L[1]); a2.push(Math.hypot(i1[0] - i0[0], i1[1] - i0[1]) * S[j]); }
      var s2 = a2.slice().sort(function (x, y) { return x - y; }); LEN[L[0] + "-" + L[1]] = Math.max(med(a3), s2[Math.floor(s2.length * 0.9)] || 0); });
    var O = new Float64Array(D); // output
    var seg = function (jj, pa, ch, P, key, wv) { // the new child point from the new parent point P
      var i0 = I2(jj, pa), i1 = I2(jj, ch), s = S[jj], dx = (i1[0] - i0[0]) * s, dy = (i1[1] - i0[1]) * s, L = LEN[key], l2 = dx * dx + dy * dy;
      var w0 = W(jj, pa), w1 = W(jj, ch), wz = w1[2] - w0[2], wl = Math.hypot(w1[0] - w0[0], w1[1] - w0[1], wz) || 1e-6;
      var dz = Math.sqrt(Math.max(0, L * L - l2)), sg = Math.abs(wz) < 0.015 * wl / 0.3 ? (wz <= 0 ? -1 : 1) : (wz < 0 ? -1 : 1);
      // depth: the size the bone's length leaves, toward the side the 3D read says; little room left = in the picture plane
      var nz = sg * dz, nl = Math.hypot(dx, dy, nz) || 1e-6, k = wl / nl; // the 3D read's own length (mocapLayer uses the direction)
      var liftd = [dx * k, dy * k, nz * k], orig = [w1[0] - w0[0], w1[1] - w0[1], wz];
      var v = wv; return [P[0] + orig[0] + (liftd[0] - orig[0]) * v, P[1] + orig[1] + (liftd[1] - orig[1]) * v, P[2] + orig[2] + (liftd[2] - orig[2]) * v];
    };
    var vLo = ST.visLo != null ? ST.visLo : 0.35, vSp = ST.visSpan || 0.35; /* v120: MM120 sets them (a fast arm in motion blur reads low visibility: v119 kept the 3D read's forearm there, 122° off at 0:05) */ var visW = function (jj, k) { var v = VS[ix(k)][jj]; return isFinite(v) ? clamp((v - vLo) / vSp, 0, 1) : 0; };
    var Wl = ST.lift;
    for (j = 0; j < n; j++) {
      // torso: shoulder middle from the hip middle (lean / side bend on the picture), shoulders + head carried with it
      var hm = mid3(W(j, 23), W(j, 24)), sm = mid3(W(j, 11), W(j, 12)), ihm = mid2(I2(j, 23), I2(j, 24)), ism = mid2(I2(j, 11), I2(j, 12)), s = S[j];
      var tdx = (ism[0] - ihm[0]) * s, tdy = (ism[1] - ihm[1]) * s, tl = Math.hypot(sm[0] - hm[0], sm[1] - hm[1], sm[2] - hm[2]) || 1e-6, tz = Math.sqrt(Math.max(0, tl * tl - tdx * tdx - tdy * tdy)) * (sm[2] - hm[2] < 0 ? -1 : 1);
      var tn = Math.hypot(tdx, tdy, tz) || 1e-6, nsm = [hm[0] + tdx * tl / tn, hm[1] + tdy * tl / tn, hm[2] + tz * tl / tn];
      var tw = Wl * 0.85; nsm = [sm[0] + (nsm[0] - sm[0]) * tw, sm[1] + (nsm[1] - sm[1]) * tw, sm[2] + (nsm[2] - sm[2]) * tw];
      var dS = [nsm[0] - sm[0], nsm[1] - sm[1], nsm[2] - sm[2]];
      [11, 12, 0, 7, 8].forEach(function (k) { var p = W(j, k); s3(O, j, k, [p[0] + dS[0], p[1] + dS[1], p[2] + dS[2]]); });
      // head: ears' middle from the shoulders' middle on the picture (tilt / nod as seen)
      var em = mid3(W(j, 7), W(j, 8)), iem = mid2(I2(j, 7), I2(j, 8)), hl = Math.hypot(em[0] - sm[0], em[1] - sm[1], em[2] - sm[2]) || 1e-6;
      var hdx = (iem[0] - ism[0]) * s, hdy = (iem[1] - ism[1]) * s, hz = Math.sqrt(Math.max(0, hl * hl - hdx * hdx - hdy * hdy)) * (em[2] - sm[2] < 0 ? -1 : 1), hn = Math.hypot(hdx, hdy, hz) || 1e-6;
      var nem = [nsm[0] + hdx * hl / hn, nsm[1] + hdy * hl / hn, nsm[2] + hz * hl / hn], ow = [em[0] + dS[0], em[1] + dS[1], em[2] + dS[2]], hw2 = Wl * 0.7;
      var dH = [(nem[0] - ow[0]) * hw2, (nem[1] - ow[1]) * hw2, (nem[2] - ow[2]) * hw2];
      [0, 7, 8].forEach(function (k) { var o = (j * 17 + ix(k)) * 3; O[o] += dH[0]; O[o + 1] += dH[1]; O[o + 2] += dH[2]; });
      // limbs, parent first
      for (q = 0; q < LIMBS.length; q++) {
        var L = LIMBS[q], pa = L[0], ch = L[1], o2 = (j * 17 + ix(pa)) * 3, P = [O[o2], O[o2 + 1], O[o2 + 2]];
        var wv = Wl * Math.min(visW(j, pa), visW(j, ch)) * (ch === 31 || ch === 32 ? 0.6 : 1);
        s3(O, j, ch, seg(j, pa, ch, P, pa + "-" + ch, wv));
      }
    }
    // a last light zero-lag pass (the depth's square root can turn sharply when a bone passes flat to the camera)
    for (kk = 0; kk < 17; kk++) for (q = 0; q < 3; q++) { var arr = new Array(n); for (j = 0; j < n; j++) arr[j] = O[(j * 17 + kk) * 3 + q]; arr = bw(arr, q === 2 ? 3 : 7, fm); for (j = 0; j < n; j++) O[(j * 17 + kk) * 3 + q] = arr[j]; }
    var out = new Array(d.length); for (i = 0; i < d.length; i++) out[i] = r3(O[i]);
    M.d = out; M.v118 = 1; stat.lifted++;
    return { s0: r3(s0), len: LEN };
  }
  // v117's limb lengths were read from her 3D points, which read short in baggy sleeves / wide trousers (her arms read
  // 15 % short): the limbs keep at most ±5 % (shoulder / hip width stay as v117 read them)
  function limitShape(c) { var S = c && c.v117 && c.v117.shape; if (!ST.on || !S || S.v118) return; ["ua", "fa", "th", "sn"].forEach(function (k) { if (isFinite(S[k])) S[k] = r3(clamp(S[k], 1 - ST.limbLim, 1 + ST.limbLim)); }); S.v118 = 1; }
  function onMade(made, an) {
    (made || []).forEach(function (c, i) {
      var tr = an && an.tracks && an.tracks[i], raw = tr && tr._raw; if (!raw) return;
      try { stat.last = lift(c, raw, an.aspect); } catch (e) { stat.err = String(e && e.message || e); }
      try { limitShape(c); } catch (e) {}
    });
  }
  function hook() {
    var M7 = window.MM107; if (!M7 || !M7.onMade || !M7.__v117 || M7.__v118) return !!(M7 && M7.__v118); // after v117's wrap (her v117 details exist when this runs)
    var om = M7.onMade; M7.onMade = function (made, an) { var r = om.apply(this, arguments); onMade(made, an); return r; }; M7.__v118 = 1; return true;
  }

  /* ================= 4. the original video: a light copy made while reading, drawn by the timeline time ================= */
  // grabber(file): the reader calls g(videoEl, mediaTime) for every video frame it sees (play read: every decoded frame;
  // seek read: every read frame); a frame on the 1/30 s grid is drawn small (long side ≤ 640 px) and kept as a JPEG blob
  var PX = new Map(), BYFILE = typeof WeakMap === "function" ? new WeakMap() : null, pst = { made: 0, grabbed: 0, bytes: 0, draws: 0, miss: 0, decodes: 0, seeks: 0, nudges: 0 };
  function grabber(file) {
    if (!ST.on || !file || typeof file === "string" || window.__v118NoProxy) return null;
    var P = { fps: ST.proxyFps, frames: [], w: 0, h: 0, bytes: 0, n: 0, done: false, cv: document.createElement("canvas"), pend: 0, bm: new Map(), want: new Set(), full: false };
    if (BYFILE) BYFILE.set(file, P); pst.made++;
    var g = function (v, t) {
      if (P.done || P.full || !v || !(v.videoWidth > 0)) return;
      var i = Math.round(t * P.fps); if (!(i >= 0) || Math.abs(t * P.fps - i) > 0.55 || P.frames[i]) return;
      if (!P.w) { var k = Math.min(1, ST.proxyPx / Math.max(v.videoWidth, v.videoHeight)); P.w = Math.max(2, Math.round(v.videoWidth * k / 2) * 2); P.h = Math.max(2, Math.round(v.videoHeight * k / 2) * 2); P.cv.width = P.w; P.cv.height = P.h; }
      try { P.cv.getContext("2d").drawImage(v, 0, 0, P.w, P.h); } catch (e) { return; }
      P.frames[i] = 1; P.pend++; // placeholder: the blob comes in a moment (toBlob takes the picture now)
      P.cv.toBlob(function (b) { P.pend--; if (!b) { P.frames[i] = 0; return; } P.frames[i] = b; P.bytes += b.size; pst.grabbed++; pst.bytes += b.size; if (P.bytes > ST.maxProxyMB * 1048576) P.full = true; }, "image/jpeg", ST.proxyQ);
    };
    g.done = function () { P.n = P.frames.length; P.done = true; P.cv.width = 1; P.cv.height = 1; };
    g.proxy = P; return g;
  }
  function attach(id, file) { var P = BYFILE && file && typeof file !== "string" ? BYFILE.get(file) : null; if (id && P) { PX.set(id, P); return true; } return false; }
  // how many of the clip's 1/30 s frames the copy holds (≥ 85 % = used for the preview)
  // cover = share of the clip's 1/15 s slots that hold a frame (the read keeps 15-30 frames a second; an idle pass fills to 30)
  function cover(P, per) { if (!P || !P.done || !P.frames.length) return 0; per = per || 2; var n = 0, m = 0, i, j; for (i = 0; i < P.frames.length; i += per) { m++; for (j = i; j < Math.min(P.frames.length, i + per); j++) if (P.frames[j] && P.frames[j] !== 1) { n++; break; } } return m ? n / m : 0; }
  function proxyFor(id) { var P = PX.get(id); if (!P || !P.done) return null; if (P.ok == null && !P.pend) P.ok = cover(P) >= 0.7; return P.ok ? P : null; }
  function decode(P, i) {
    if (i < 0 || i >= P.frames.length || P.bm.has(i) || P.want.has(i)) return; var b = P.frames[i]; if (!b || b === 1) return;
    P.want.add(i); pst.decodes++;
    createImageBitmap(b).then(function (bm) { P.want.delete(i); P.bm.set(i, bm); trim(P, P.cur || i); try { if (window.HS && window.HS.S && !window.HS.S.playing) window.HS.drawNow(); } catch (e) {} }, function () { P.want.delete(i); });
  }
  function trim(P, cur) { if (P.bm.size <= 24) return; P.bm.forEach(function (bm, k) { if ((k < cur - 6 || k > cur + 14) && k !== P.lastI) { try { bm.close(); } catch (e) {} P.bm.delete(k); } }); }
  // the frame to draw at video time vt: the decoded frame at vt (or the nearest decoded one before it); the next frames
  // are decoded ahead (off the main thread) so the preview never waits
  function proxyFrame(P, vt) {
    var n = P.frames.length; if (!n) return null; var i = Math.max(0, Math.min(n - 1, Math.round(vt * P.fps))); P.cur = i;
    for (var a = 0; a <= 12; a++) decode(P, i + a);
    var bm = P.bm.get(i), at = i;
    if (!bm) { for (var d = 1; d <= 20 && !bm; d++) { if (P.bm.has(i - d)) { bm = P.bm.get(i - d); at = i - d; } else if (P.bm.has(i + d) && d <= 2) { bm = P.bm.get(i + d); at = i + d; } } pst.miss++; }
    if (!bm && P.lastI != null && P.bm.has(P.lastI)) { bm = P.bm.get(P.lastI); at = P.lastI; } // still decoding: keep the last picture (never fall back to seeking the big video)
    if (bm) { pst.draws++; P.lastI = at; }
    return bm ? { img: bm, w: P.w, h: P.h, t: at / P.fps } : null;
  }
  // the <video> (no copy yet / an old project): plays on its own; small playbackRate nudges keep it with the timeline, it
  // seeks only when it is far off (a scrub, a jump) or paused on another frame
  function sync(V, vt, playing) {
    var el = V.el; if (!V.ready || !isFinite(el.duration)) return;
    vt = Math.min(vt, el.duration - 0.02);
    var seek = function (x) { try { el.currentTime = x; pst.seeks++; } catch (e) {} };
    if (playing) {
      if (el.paused) { if (Math.abs(el.currentTime - vt) > 0.08) seek(vt); try { el.playbackRate = 1; } catch (e) {} var p = el.play(); if (p && p.catch) p.catch(function () {}); return; }
      if (el.seeking) return;
      var dr = el.currentTime - vt;
      if (Math.abs(dr) > 0.6) { seek(vt + 0.05); try { el.playbackRate = 1; } catch (e) {} return; }
      var r = Math.abs(dr) < 0.025 ? 1 : clamp(1 - dr * 1.6, 0.85, 1.15); r = Math.round(r * 50) / 50;
      if (Math.abs((el.playbackRate || 1) - r) > 0.009) { try { el.playbackRate = r; pst.nudges++; } catch (e) {} }
    } else { if (!el.paused) el.pause(); if (Math.abs(el.currentTime - vt) > 0.02 && !el.seeking) seek(vt); }
  }
  // the blurred, darkened fill behind the picture: a 24 px copy scaled up (a canvas blur filter on the whole half of a
  // phone screen cost several ms every frame)
  var TINY = null;
  function backdrop(ctx, src, rot, cx, cy, dw, dh) {
    if (!TINY) TINY = document.createElement("canvas");
    var sw = src.videoWidth || src.displayWidth || src.width, sh = src.videoHeight || src.displayHeight || src.height; if (!sw || !sh) return; // v119: a decoded VideoFrame has displayWidth / displayHeight
    var tw = 24, th = Math.max(2, Math.round(24 * sh / sw)); if (TINY.width !== tw || TINY.height !== th) { TINY.width = tw; TINY.height = th; }
    var tx = TINY.getContext("2d"); tx.imageSmoothingEnabled = true; try { tx.drawImage(src, 0, 0, tw, th); } catch (e) { return; }
    ctx.save(); ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = "low"; } catch (e) {} ctx.translate(cx, cy); if (rot) ctx.rotate(rot * Math.PI / 180);
    var w = rot === 90 || rot === 270 ? dh : dw, h = rot === 90 || rot === 270 ? dw : dh; ctx.drawImage(TINY, -w / 2, -h / 2, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
  }
  function wrapSource() {
    var M5 = window.MM115; if (!M5 || !M5.putSource || !M5.__v117) return false; if (M5.__v118) return true;
    var ps = M5.putSource; M5.putSource = function (file, an, at2, made) { var r = ps.apply(this, arguments); try { (made || []).forEach(function (c) { if (c.vsrc && c.vsrc.id) attach(c.vsrc.id, file); }); } catch (e) {} return r; };
    M5.__v118 = 1; return true;
  }
  function waitProxy(c, ms) { var id = c && c.vsrc && c.vsrc.id, t0 = performance.now(); return new Promise(function (ok) { (function w() { var P = id && PX.get(id); if ((P && P.done && !P.pend) || performance.now() - t0 > (ms || 30000)) return ok(!!(P && proxyFor(id))); setTimeout(w, 100); })(); }); }
  function proxyStat(id) { var P = id ? PX.get(id) : null; if (!P && PX.size) P = Array.from(PX.values()).pop(); return P ? { frames: P.frames.length, cover: +cover(P).toFixed(3), cover30: +cover(P, 1).toFixed(3), w: P.w, h: P.h, mb: +(P.bytes / 1048576).toFixed(2), used: !!(P.ok), bm: P.bm.size } : null; }

  // a copy for a video that has none yet (a project opened again, a seek read that saw too few frames): the hidden video
  // plays once (muted, up to 2x) while the preview is idle and every frame on the grid is grabbed
  var BUILD = new Map(), IDLE = {};
  function buildProxy(file, id) {
    if (!file || typeof file === "string" || !window.HTMLVideoElement || !HTMLVideoElement.prototype.requestVideoFrameCallback) return Promise.resolve(false);
    var key = id || file; if (BUILD.has(key)) return BUILD.get(key);
    var pr = new Promise(function (ok) {
      var g = grabber(file); if (!g) return ok(false);
      var v = document.createElement("video"), url = URL.createObjectURL(file), done = false; v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
      var fin = function (r) { if (done) return; done = true; clearInterval(iv); try { v.pause(); } catch (e) {} g.done(); URL.revokeObjectURL(url); v.removeAttribute("src"); try { v.load(); } catch (e) {}
        // the new copy replaces the read's copy only when it holds more of the clip (a slow phone may present few frames)
        var wait = function () { if (g.proxy.pend) return setTimeout(wait, 100); var old = id && PX.get(id); if (id && (!old || cover(g.proxy, 1) > cover(old, 1) + 0.02)) { PX.set(id, g.proxy); g.proxy.ok = null; pst.upgraded = (pst.upgraded || 0) + 1; } ok(r); }; wait(); };
      var last = performance.now(), iv = setInterval(function () { if (performance.now() - last > 4000) fin(false); }, 500);
      var cb = function (now, meta) { if (done) return; last = performance.now(); var t = meta && meta.mediaTime != null ? meta.mediaTime : v.currentTime; g(v, t); if (v.ended || t >= (v.duration || 0) - 0.02) return fin(true); v.requestVideoFrameCallback(cb); };
      v.addEventListener("ended", function () { setTimeout(function () { fin(true); }, 300); });
      v.addEventListener("loadedmetadata", function () { try { v.playbackRate = window.__v118BuildRate || 1; } catch (e) {} v.requestVideoFrameCallback(cb); var p = v.play(); if (p && p.catch) p.catch(function () { fin(false); }); });
      v.addEventListener("error", function () { fin(false); });
    });
    BUILD.set(key, pr); return pr;
  }
  // idle check: a source shown side by side without any copy (an old / re-opened project) gets one while the preview is paused
  setInterval(function () {
    try {
      var h = window.HS, M5 = window.MM115; if (!ST.on || !h || !h.S || h.S.playing || h.S.recording || h.S.hq || !M5 || !M5.viewOn || !M5.viewOn() || window.__v118NoIdle) return;
      if (window.MM116 && window.MM116.isBusy && window.MM116.isBusy()) return;
      (window.chars || []).forEach(function (c) { var id = c && c.vsrc && c.vsrc.id; if (!id || PX.has(id) || BUILD.has(id) || IDLE[id]) return; /* only a source with no copy at all (a project opened again): the read's copy (15-30 a second) is kept as it is */ IDLE[id] = 1; M5.idbGet(id).then(function (r) { var b = r && (r.blob || r); if (b && b.size) buildProxy(b, id); }); });
    } catch (e) {}
  }, 2500);
  // how far the drawn original is from the animation's time, per drawn frame while playing (tests / a phone check)
  var DR = [];
  function drift(shown, want) { var h = window.HS; if (!h || !h.S || !h.S.playing) return; DR.push(Math.abs(shown - want)); if (DR.length > 4000) DR.shift(); }
  function driftTake() { var a = DR.slice(); DR.length = 0; return a; }
  function boot() { var a = hook(), b = wrapSource(); if (!a || !b) setTimeout(boot, 200); }
  window.MM118 = { ST: ST, lift: lift, limitShape: limitShape, onMade: onMade, stat: function () { return { lift: stat, px: pst, proxy: proxyStat() }; },
    grabber: grabber, attach: attach, buildProxy: buildProxy, drift: drift, driftTake: driftTake, proxyFor: proxyFor, proxyFrame: proxyFrame, sync: sync, backdrop: backdrop, waitProxy: waitProxy, proxyStat: proxyStat, PX: PX, pst: pst };
  boot();
})();
