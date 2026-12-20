/* Mini Maker v120 (window.MM120) · owner 2026-12-19 with his real dance clip (a woman with long dark CURLY hair, oversized
   colour-block hoodie, loose dark grey cargo):
   1 HAIR: in 3D two hair layers overlapped (the model's own textured long hair, light brown, under the moving strands, dark),
     so the hair looked doubled and two-coloured, and the strands were flat ribbons with no curl. Now: ONE layer only — the
     model's hair mesh is hidden for a video person with moving hair, a curly scalp cap (same material as the strands) covers
     the head, and every moving strand is drawn as two spiral RINGLET tubes (a coil round the strand's swinging centre line,
     tight at the root, wider lower down = volume). ONE dark brown colour for the cap, the ringlets, the 2D head and the 2D
     curls (hairHex). The hair motion is v119's spring track unchanged (MM115.hairTrack, damping 4.6), preview == export.
   2 LEGS / CARGO: measured on his clip (dark-grey trouser pixels, row widths / trouser length at thigh / knee / ankle):
     the video 0.47 / 0.43 / 0.38; v119 3D a balloon 0.56-0.73 / 0.53-0.75 / 0.19-0.43 (pinched round the ankle = the legs
     looked thin at the bottom). 3D cargo is now a straight loose leg down to the shoe (MM3D120: radius, flare, the widening
     reaches the shoe top), 2D keeps v119's full shape.
   3 HANDS always show (see handFix / MM3D120 notes).
   4 SMOOTH playback (see ST.smooth).
*/
(function () {
  "use strict";
  var ST = { on: true, vidCol: 1, visLo: 0.12, visSpan: 0.25, gain: 1.27, pants2d: [0.68, 0.66, 0.72], hair: 1, curls: 1, turns: 5.5, coilR: 0.021, tubeR: 0.012, pair: 0.017, puff: 0.022, hairHex: 1, flat: 0.4 };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ================= 1. hair: one dark brown colour ================= */
  function parseC(h) { var m = /^#?([0-9a-f]{6})$/i.exec(String(h || "").trim()); if (!m) return null; var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hx2(v) { return ("0" + Math.round(clamp(v, 0, 255)).toString(16)).slice(-2); }
  function rgb2hsl(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) { var d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
  function hsl2hex(h, s, l) { function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); } return "#" + hx2(f(0) * 255) + hx2(f(8) * 255) + hx2(f(4) * 255); }
  var HCACHE = {};
  // the one hair colour of a video person with moving hair: a DARK BROWN (brown hue, lightness 0.11-0.19); a lighter read
  // (the sky lights the edge of her hair on a phone video) or a grey / black read becomes the same dark brown family
  function hairHex(col, o) {
    if (o && o.hairVid && parseC(col)) return col; // v120 owner 20 Dec: the hair is the video's OWN colour (no fixed dark brown)
    if (!ST.on || !ST.hairHex) return col; var k = String(col || ""); if (HCACHE[k]) return HCACHE[k];
    var c = parseC(col), out = "#3a2618";
    if (c) { var q = rgb2hsl(c), h = q[0], s = q[1], l = q[2], brown = s > 0.12 && (h < 0.12 || h > 0.97);
      out = hsl2hex(brown ? (h > 0.5 ? 0.03 : clamp(h, 0.03, 0.09)) : 0.065, brown ? clamp(s, 0.33, 0.5) : 0.4, clamp(l, 0.11, 0.17)); }
    HCACHE[k] = out; return out;
  }
  function isOne(c) { var M5 = window.MM115; return !!(ST.on && ST.hair && M5 && M5.hairOn && M5.hairOn(c)); }


  /* ================= 1a. the hair colour = the video's hair pixels (owner 20 Dec: "same colour as in the video") =================
     every look sample of the read (MM113.readSample: the hair on top of the head + the hair on the shoulders), the hair
     pixels (dark, not bluish sky, not skin), base = per-channel median, shade = median of the darkest quarter, highlight =
     median of the brightest quarter. Set on the character after v115's look fix (which darkened long hair to lum 52). */
  var TONES = {};
  function lumC(c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
  function medC(a) { if (!a.length) return null; return [0, 1, 2].map(function (k) { var v = a.map(function (c) { return c[k]; }).sort(function (x, y) { return x - y; }); return v[Math.floor(v.length / 2)]; }); }
  function hexC(c) { return "#" + c.map(hx2).join(""); }
  function hairFromVideo(tr) {
    var M3 = window.MM113, ss = tr && tr.lookSamples; if (!M3 || !M3.readSample || !ss || !ss.length) return null;
    var R = ss.map(function (x) { try { return M3.readSample(x); } catch (e) { return null; } }).filter(Boolean); if (!R.length) return null;
    var sk = []; R.forEach(function (r) { (r.skin || []).forEach(function (c) { sk.push(c); }); }); var skin = medC(sk) || [200, 150, 120];
    var isSkin = function (c) { return Math.hypot(c[0] - skin[0], c[1] - skin[1], c[2] - skin[2]) < 42 && c[0] > c[2] + 8; };
    var px = []; R.forEach(function (r) { (r.hairTop || []).concat(r.hairSide || []).forEach(function (c) { if (c && lumC(c) < 130 && c[0] >= c[2] - 8 && !isSkin(c)) px.push(c); }); });
    if (px.length < 30) return null;
    px.sort(function (a, b) { return lumC(a) - lumC(b); }); var q = Math.max(1, Math.floor(px.length / 4));
    return { base: hexC(medC(px)), lo: hexC(medC(px.slice(0, q))), hi: hexC(medC(px.slice(px.length - q))), n: px.length };
  }
  var hcstat = { set: 0, last: null };
  function onMade(made, an) {
    if (!ST.on || !ST.vidCol) return;
    (made || []).forEach(function (c, i) { var tr = an && an.tracks && an.tracks[i], o = c && c.o; if (!tr || !o || o.hair !== "long") return;
      var h = null; try { h = hairFromVideo(tr); } catch (e) { h = null; } if (!h) return;
      o.hairCol = h.base; o.hairHi = h.hi; o.hairLo = h.lo; o.hairVid = 1; TONES[h.base.toLowerCase()] = h; c.v120hair = h; hcstat.set++; hcstat.last = h; });
  }
  function hook() {
    var M7 = window.MM107; if (!M7 || !M7.onMade || !M7.__v119 || M7.__v120) return !!(M7 && M7.__v120); // after v119 (and v115's look fix)
    var om = M7.onMade; M7.onMade = function (made, an) { var r = om.apply(this, arguments); try { onMade(made, an); } catch (e) {} return r; }; M7.__v120 = 1; return true;
  }
  function tones(col) { var t = TONES[String(col || "").toLowerCase()]; return t || { base: col, hi: col, lo: col }; }
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function linC(h) { var c = parseC(h) || [58, 38, 24]; return [lin(c[0]), lin(c[1]), lin(c[2])]; }
  // 3D colours every frame: strands = vertex colours shade → highlight along the coil, the cap its own copy of the material (base)
  function colours3d(A, c, HS2) {
    var o = c && c.o; if (!o || !o.hairVid || !A.hairsimMat) return null; var m = A.hairsimMat, T = tones(o.hairCol), g = ST.gain, E = ST.flat;
    var b = linC(T.base); m.vertexColors || (m.vertexColors = true, m.needsUpdate = true); m.color.setRGB(g * (1 - E), g * (1 - E), g * (1 - E)); m.emissive.setRGB(b[0] * E * g, b[1] * E * g, b[2] * E * g);
    if (A.hairscalp) { if (A.hairscalp.material === m) { A.hairscalp.material = m.clone(); A.hairscalp.material.vertexColors = false; } var cm = A.hairscalp.material; cm.color.setRGB(b[0] * g * (1 - E), b[1] * g * (1 - E), b[2] * g * (1 - E)); cm.emissive.copy(m.emissive); cm.roughness = m.roughness; }
    return { lo: linC(T.lo), hi: linC(T.hi), b: b };
  }

  /* ================= 1b. 3D: ringlet strands (replace MM115's flat ribbons, same spring track) ================= */
  var SMP2 = 56, RAD2 = 5, NR = 3; // samples along a ringlet, sides of its tube, ringlets per spring strand
  var CS = [], SN = []; for (var i0 = 0; i0 < RAD2; i0++) { CS.push(Math.cos(i0 / RAD2 * Math.PI * 2)); SN.push(Math.sin(i0 / RAD2 * Math.PI * 2)); }
  var B = { ch: new Float64Array(8 * 3), c: new Float64Array(SMP2 * 3), n: new Float64Array(SMP2 * 3), b: new Float64Array(SMP2 * 3), h: new Float64Array(SMP2 * 3), r: new Float64Array(SMP2 * 3) };
  function hairIndex(S) { var idx = []; for (var s = 0; s < S * NR; s++) for (var q = 0; q < SMP2 - 1; q++) for (var r = 0; r < RAD2; r++) { var a = (s * SMP2 + q) * RAD2 + r, b = (s * SMP2 + q) * RAD2 + (r + 1) % RAD2, c2 = a + RAD2, d = b + RAD2; idx.push(a, c2, b, b, c2, d); } return idx; }
  var hstat = { frames: 0, ms: 0 };
  function hair3d(it, c, lt) {
    var M5 = window.MM115, A = it && it.acc, HS2 = A && A.hairsim, part = A && A.parts && A.parts.hairsim; if (!M5 || !HS2 || !part) return;
    var on = M5.hairOn(c) && part.visible; if (!on) return;
    var T = M5.hairTrack(c); if (!T) { part.visible = false; return; }
    var t0 = performance.now();
    var TC = colours3d(A, c, HS2), col = null;
    if (TC) { var ga = HS2.geo.attributes; if (!ga.color || ga.color.array.length !== ga.position.array.length) { var BA = ga.position.constructor; HS2.geo.setAttribute("color", new BA(new Float32Array(ga.position.array.length), 3)); } col = HS2.geo.attributes.color.array; }
    var pos = HS2.geo.attributes.position.array, nor = HS2.geo.attributes.normal.array, k0 = HS2.k, C0 = HS2.c0, v = 0, K = T.K, STR = M5.STR;
    if (pos.length < T.S * NR * SMP2 * RAD2 * 3) return; // geometry built for another layout
    var ch = B.ch; if (ch.length < K * 3) ch = B.ch = new Float64Array(K * 3);
    var f = clamp((lt - T.a) * T.fps, 0, T.n - 1), fi = Math.floor(f), fj = Math.min(T.n - 1, fi + 1), fa = f - fi, L = T.loc, cl = B.c, nn = B.n, bb = B.b, hp = B.h, rd = B.r;
    var curl = ST.curls ? 1 : 0, tipSum = 0;
    it.v115hair = it.v115hair || {};
    for (var s = 0; s < T.S; s++) {
      for (var k = 0; k < K; k++) { var o = ((fi * T.S + s) * K + k) * 3, q2 = ((fj * T.S + s) * K + k) * 3; ch[k * 3] = L[o] + (L[q2] - L[o]) * fa; ch[k * 3 + 1] = L[o + 1] + (L[q2 + 1] - L[o + 1]) * fa; ch[k * 3 + 2] = L[o + 2] + (L[q2 + 2] - L[o + 2]) * fa; }
      var st = STR[s], ox = st.ox, oz = st.oz;
      // the strand's centre line (Catmull-Rom through the chain), pushed out a little in the middle = volume
      for (var q = 0; q < SMP2; q++) {
        var u = q / (SMP2 - 1), fu = u * (K - 1), i = Math.min(K - 2, Math.floor(fu)), a = fu - i, i0 = Math.max(0, i - 1) * 3, i1 = i * 3, i2 = (i + 1) * 3, i3 = Math.min(K - 1, i + 2) * 3, a2 = a * a, a3 = a2 * a;
        for (var d = 0; d < 3; d++) { var p0 = ch[i0 + d], p1 = ch[i1 + d], p2 = ch[i2 + d], p3 = ch[i3 + d]; cl[q * 3 + d] = 0.5 * (2 * p1 + (-p0 + p2) * a + (2 * p0 - 5 * p1 + 4 * p2 - p3) * a2 + (-p0 + 3 * p1 - 3 * p2 + p3) * a3); }
        var pf = ST.puff * Math.sin(Math.PI * Math.min(1, u * 1.6)); cl[q * 3] += ox * pf; cl[q * 3 + 2] += oz * pf;
      }
      tipSum += Math.hypot(cl[(SMP2 - 1) * 3], cl[(SMP2 - 1) * 3 + 2]);
      // a frame along it: n = across the strand round the head, b = out of the head
      for (q = 0; q < SMP2; q++) {
        var a0 = Math.max(0, q - 1) * 3, b0 = Math.min(SMP2 - 1, q + 1) * 3, tgx = cl[b0] - cl[a0], tgy = cl[b0 + 1] - cl[a0 + 1], tgz = cl[b0 + 2] - cl[a0 + 2], tl = Math.hypot(tgx, tgy, tgz) || 1; tgx /= tl; tgy /= tl; tgz /= tl;
        var nx = tgy * oz, ny = tgz * ox - tgx * oz, nz = -tgy * ox, nl = Math.hypot(nx, ny, nz);
        if (nl < 0.25) { var rx = Math.abs(tgy) > 0.9 ? 1 : 0, ry = 1 - rx; nx = -tgz * ry; ny = tgz * rx; nz = tgx * ry - tgy * rx; nl = Math.hypot(nx, ny, nz) || 1; }
        nx /= nl; ny /= nl; nz /= nl; nn[q * 3] = nx; nn[q * 3 + 1] = ny; nn[q * 3 + 2] = nz;
        bb[q * 3] = tgy * nz - tgz * ny; bb[q * 3 + 1] = tgz * nx - tgx * nz; bb[q * 3 + 2] = tgx * ny - tgy * nx;
      }
      for (var rg = 0; rg < NR; rg++) {
        var side = rg - (NR - 1) / 2, ph = st.ph * 2.3 + rg * 2.1, turns = ST.turns * (0.9 + 0.2 * ((s * 7 + rg * 3) % 5) / 4);
        // the ringlet: a coil round the centre line (tight at the root, wider lower down)
        for (q = 0; q < SMP2; q++) {
          u = q / (SMP2 - 1); var th = ph + u * turns * Math.PI * 2, hr = curl * ST.coilR * (0.35 + 0.65 * Math.min(1, u * 2.2)), co = Math.cos(th), si = Math.sin(th), lat = side * ST.pair * (0.5 + 0.5 * u);
          var j = q * 3, rdx = nn[j] * co + bb[j] * si, rdy = nn[j + 1] * co + bb[j + 1] * si, rdz = nn[j + 2] * co + bb[j + 2] * si;
          rd[j] = rdx; rd[j + 1] = rdy; rd[j + 2] = rdz;
          hp[j] = cl[j] + nn[j] * lat + rdx * hr; hp[j + 1] = cl[j + 1] + nn[j + 1] * lat + rdy * hr; hp[j + 2] = cl[j + 2] + nn[j + 2] * lat + rdz * hr;
        }
        for (q = 0; q < SMP2; q++) {
          j = q * 3; var qa = Math.max(0, q - 1) * 3, qb = Math.min(SMP2 - 1, q + 1) * 3, hx = hp[qb] - hp[qa], hy = hp[qb + 1] - hp[qa + 1], hz = hp[qb + 2] - hp[qa + 2], hl = Math.hypot(hx, hy, hz) || 1; hx /= hl; hy /= hl; hz /= hl;
          // tube side vectors: the coil's radial direction made square to the coil's own tangent, and their cross
          var ex = rd[j], ey = rd[j + 1], ez = rd[j + 2], dp = ex * hx + ey * hy + ez * hz; ex -= hx * dp; ey -= hy * dp; ez -= hz * dp; var el = Math.hypot(ex, ey, ez);
          if (el < 1e-4) { ex = nn[j]; ey = nn[j + 1]; ez = nn[j + 2]; el = 1; } ex /= el; ey /= el; ez /= el;
          var fx = hy * ez - hz * ey, fy = hz * ex - hx * ez, fz = hx * ey - hy * ex;
          var tr = ST.tubeR * (1 - 0.35 * q / (SMP2 - 1)) * (curl ? 1 : 2.2), px = hp[j], py = hp[j + 1], pz = hp[j + 2];
          for (var rr = 0; rr < RAD2; rr++) {
            var dx = ex * CS[rr] + fx * SN[rr], dy = ey * CS[rr] + fy * SN[rr], dz = ez * CS[rr] + fz * SN[rr];
            pos[v] = C0[0] + (px + dx * tr) * k0; pos[v + 1] = C0[1] + (py + dy * tr) * k0; pos[v + 2] = C0[2] + (pz + dz * tr) * k0;
            nor[v] = dx; nor[v + 1] = dy; nor[v + 2] = dz;
            if (col) { var wt = clamp(0.5 + 0.45 * dy + 0.15 * Math.cos(ph + (q / (SMP2 - 1)) * turns * Math.PI * 2 + CS[rr]), 0, 1); col[v] = TC.lo[0] + (TC.hi[0] - TC.lo[0]) * wt; col[v + 1] = TC.lo[1] + (TC.hi[1] - TC.lo[1]) * wt; col[v + 2] = TC.lo[2] + (TC.hi[2] - TC.lo[2]) * wt; }
            v += 3;
          }
        }
      }
    }
    HS2.geo.attributes.position.needsUpdate = true; HS2.geo.attributes.normal.needsUpdate = true; if (col) HS2.geo.attributes.color.needsUpdate = true;
    it.v115hair.spread = +(tipSum / T.S).toFixed(3); it.v115hair.t = lt; it.v115hair.ringlets = T.S * NR;
    hstat.frames++; hstat.ms += performance.now() - t0;
  }

  /* ================= 1c. 2D: one colour, curly head + ringlet strands ================= */
  function hair2d(ctx, HP, hx, hy, R, sy, rem, col, h) {
    if (!HP || !HP.length) return false;
    var k = h / 1.7, cy = hy + R * 0.15, i, an;
    var TN = tones(col); // v120: the video's base / shade / highlight
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.globalAlpha = 1;
    // the hair on the head and down to the neck with a curly (bumpy) outline
    ctx.beginPath(); ctx.ellipse(hx, hy - R * 0.05, R * 1.14, R * 1.1, 0, 0, Math.PI * 2); ctx.fill();
    for (i = 0; i < 14; i++) { an = Math.PI * (0.72 + i / 13 * 1.56); ctx.beginPath(); ctx.arc(hx + Math.cos(an) * R * 1.12, hy - R * 0.05 + Math.sin(an) * R * 1.08, R * 0.24, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(hx - R * 1.12, hy); ctx.lineTo(hx + R * 1.12, hy); ctx.lineTo(hx + R * 1.16, sy + rem * 0.02); ctx.lineTo(hx - R * 1.16, sy + rem * 0.02); ctx.closePath(); ctx.fill();
    HP.forEach(function (ch, s) {
      var P = ch.map(function (p) { return [hx + p[0] * k, cy - p[1] * k]; }), n = P.length, seg = [], tot = 0;
      for (i = 1; i < n; i++) { var l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); tot += l; }
      if (!(tot > 0)) return;
      // the strand's body (same colour) ...
      ctx.lineWidth = R * 0.3; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (i = 1; i < n; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke();
      // ... and a ringlet coil round it (loops that stand out of the silhouette = curls)
      if (!ST.curls) return;
      var N = 44, turns = ST.turns * (0.9 + 0.2 * (s % 5) / 4), ph = s * 1.7; ctx.lineWidth = R * 0.13; ctx.strokeStyle = s % 2 ? TN.hi : TN.lo; ctx.beginPath();
      for (var q = 0; q <= N; q++) {
        var u = q / N, d = u * tot, si = 0; while (si < seg.length - 1 && d > seg[si]) { d -= seg[si]; si++; }
        var w = seg[si] ? clamp(d / seg[si], 0, 1) : 0, x = P[si][0] + (P[si + 1][0] - P[si][0]) * w, y = P[si][1] + (P[si + 1][1] - P[si][1]) * w;
        var tx = (P[si + 1][0] - P[si][0]) / (seg[si] || 1), ty = (P[si + 1][1] - P[si][1]) / (seg[si] || 1), th = ph + u * turns * Math.PI * 2, A = R * 0.17 * (0.45 + 0.55 * Math.min(1, u * 2));
        var px = x - ty * A * Math.sin(th) + tx * A * 0.55 * Math.cos(th), py = y + tx * A * Math.sin(th) + ty * A * 0.55 * Math.cos(th);
        if (q) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.stroke();
    });
    ctx.restore(); return true;
  }

  function hairOn() {
    var M5 = window.MM115; if (!M5 || !M5.hairTrack || !M5.STR) return false; if (M5.__v120) return true;
    // the 3D geometry layout (mm3d builds it from these when a character is made): S strands × NR ringlets × SMP2 × RAD2
    M5.SMP = SMP2 * NR; M5.RAD = RAD2; M5.hairIndex = hairIndex; M5.hair3d = hair3d; M5.hair2d = hair2d; M5.__v120 = 1; return true;
  }

  function liftOn() { var M8 = window.MM118; if (!M8 || !M8.ST) return false; if (ST.on && ST.visLo != null) { M8.ST.visLo = ST.visLo; M8.ST.visSpan = ST.visSpan; } return true; } // v120: lift a blurred (low visibility) limb from the picture too
  function pantsOn() { var M9 = window.MM119; if (!M9 || !M9.ST) return false; if (ST.on && ST.pants2d) M9.ST.pants2d = ST.pants2d.slice(); return true; } // v120: straight cargo like the video in 2D
  function boot() { var a = hairOn(), b = hook(), p = pantsOn(); if (!a || !b || !p) setTimeout(boot, 200); }
  window.MM120 = { ST: ST, hairFromVideo: hairFromVideo, tones: tones, TONES: TONES, hcstat: hcstat, onMade: onMade, hairHex: hairHex, isOne: isOne, hair3d: hair3d, hair2d: hair2d, hairIndex: hairIndex, SMP2: SMP2, RAD2: RAD2, NR: NR,
    hairStat: function () { return { frames: hstat.frames, msPerFrame: hstat.frames ? +(hstat.ms / hstat.frames).toFixed(3) : 0 }; } };
  boot();
})();
