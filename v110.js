/* Mini Maker v110 — the look from a photo / video, closer to the real person (window.MM110, after v109.js).
   - photo (face.js fromPhoto calls MM110.photo): eyewear (none / clear / sunglasses, wayfarer / round, lens colour, mirrored),
     facial hair (moustache / beard, greying, beard colour), hair (darkest cluster + grey), skin from the cheeks,
     the top (shirt / T-shirt / jacket, collar, full / rolled / short sleeves, sleeve colour, a print strip), the chest colour below
     the chin when the hips are out of the picture, shoes vs sandals, "not seen" for parts that are not in the photo.
   - video (wraps MM108.looks / onMade / card): the same eyewear / facial hair / hair from the look crops, "not seen" bottom when the
     legs are out of the picture (v109 waistUp), jacket with two-tone sleeves.
   - low light: MM110.lowLight(canvas) brightens a dark analysis canvas (brightness / contrast filter) before the pose / face readers.
   - card: extra rows (Eyewear, Shape, Lens colour, Facial hair, Beard colour, Top type, Sleeves, Sleeve colour, Print, Shoes,
     Photo face on the character) under MM108's Detected card and in the 📷 Photo → Character sheet; each editable.
   - photo pose: MM110.photoPose(pose landmarks) = a still pose (arm angles, hand in pocket) the 2D / 3D character holds. */
(function () {
  "use strict";
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function med(a) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.floor(s.length / 2)]; }
  function lum(c) { return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; }
  function sat(c) { var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mx ? (mx - mn) / mx : 0; }
  function cd(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function hex(c) { return c ? "#" + c.map(function (v) { return ("0" + clamp(Math.round(v), 0, 255).toString(16)).slice(-2); }).join("") : null; }
  function rgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; var v = parseInt(m[1], 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  function mcol(arr) { if (!arr.length) return null; return [0, 1, 2].map(function (k) { return med(arr.map(function (c) { return c[k]; })); }); }
  function cname(c) { return c && window.MM108 ? window.MM108.cname(c) : ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function r2(v) { return v == null ? null : Math.round(v * 100) / 100; }

  /* ---------------- pixels ---------------- */
  function pix(cv) { var t = document.createElement("canvas"); t.width = cv.width; t.height = cv.height; var x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(cv, 0, 0); var d = x.getImageData(0, 0, cv.width, cv.height); return { w: cv.width, h: cv.height, d: d.data }; } // a copy: one read-back per canvas
  function at(I, x, y) { var X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= I.w || Y >= I.h) return null; var i = (Y * I.w + X) * 4; return [I.d[i], I.d[i + 1], I.d[i + 2]]; }
  function box(I, cx, cy, rx, ry, step) { var o = [], s = step || Math.max(1, Math.round(Math.min(rx, ry) / 6)); for (var y = cy - ry; y <= cy + ry; y += s) for (var x = cx - rx; x <= cx + rx; x += s) { var c = at(I, x, y); if (c) o.push(c); } return o; }
  function disc(I, p, r) { return box(I, p[0], p[1], r, r); }
  function darkest(arr, f) { var s = arr.slice().sort(function (a, b) { return lum(a) - lum(b); }); return mcol(s.slice(0, Math.max(1, Math.round(s.length * (f || 0.4))))); }
  // is this pixel skin? near the skin colour (lighting scaled) and warm like it
  function skinT(skin) {
    var L0 = Math.max(20, lum(skin)), warm = skin[0] - skin[2];
    return function (c) { var k = clamp(lum(c) / L0, 0.45, 1.8), s2 = [skin[0] * k, skin[1] * k, skin[2] * k]; return cd(c, s2) < 42 + 12 * Math.abs(1 - k) && (warm < 12 || c[0] - c[2] > warm * 0.35); };
  }
  // two colour groups (k-means, k = 2) → { a: big group, b: small group, fb }
  function two(arr) {
    if (arr.length < 6) return { a: mcol(arr), b: null, fb: 0 };
    var s = arr.slice().sort(function (x, y) { return lum(x) - lum(y); }), A = s[Math.floor(s.length * 0.85)], B = s[Math.floor(s.length * 0.15)], ga, gb;
    for (var it = 0; it < 6; it++) { ga = []; gb = []; arr.forEach(function (c) { (cd(c, A) <= cd(c, B) ? ga : gb).push(c); }); A = mcol(ga) || A; B = mcol(gb) || B; }
    if (gb.length > ga.length) { var t = ga; ga = gb; gb = t; t = A; A = B; B = t; }
    return { a: A, b: gb.length ? B : null, fb: gb.length / arr.length, gb: gb, ga: ga };
  }

  /* ---------------- low light ---------------- */
  var LL = { n: 0, k: 0 };
  function meanLum(cv) { var t = document.createElement("canvas"); t.width = 32; t.height = Math.max(8, Math.round(32 * cv.height / cv.width)); var x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(cv, 0, 0, t.width, t.height); var d = x.getImageData(0, 0, t.width, t.height).data, s = 0; for (var i = 0; i < d.length; i += 4) s += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; return s / (d.length / 4); }
  function filt(k) { return "brightness(" + k.toFixed(2) + ") contrast(1.18)"; }
  // a dark canvas → drawn again brighter (in place). Checks the light every 20th call (a video), returns the gain used (1 = none)
  function lowLight(cv, opt) {
    if (window.__v110NoLow || !cv || !cv.width) return 1;
    opt = opt || {};
    if (opt.src && opt.src !== LL.src) { LL.src = opt.src; LL.n = 0; LL.k = 0; LL.seen = []; } // a new video: decide again
    if (opt.once) { var m0 = meanLum(cv); LL.k = m0 < 72 ? clamp(105 / Math.max(12, m0), 1.25, 2.6) : 0; LL.m = m0; }
    else if (LL.n < 4) { LL.n++; LL.seen = (LL.seen || []).concat([meanLum(cv)]); var m = med(LL.seen); LL.k = m < 60 ? clamp(100 / Math.max(12, m), 1.25, 2.4) : 0; LL.m = m; } // a video: one steady gain from its first frames (a changing gain made the tracks jump)
    if (!LL.k) return 1;
    try { var t = document.createElement("canvas"); t.width = cv.width; t.height = cv.height; var tx = t.getContext("2d"); tx.filter = filt(LL.k); tx.drawImage(cv, 0, 0); var x = cv.getContext("2d"); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(t, 0, 0); } catch (e) { return 1; }
    return LL.k;
  }
  function resetLow() { LL.n = 0; LL.k = 0; LL.src = null; LL.seen = []; }

  /* ---------------- eyewear / facial hair / hair from points ---------------- */
  // E = { eyes: [[cx, cy, rx, ry] × 2], bridge, temples:[p,p], skin, nose, mouth, chin, mus:[p..], beard:[p..], jaw:[p..], hair:[p..], r }
  function faceParts(I, E) {
    var skin = E.skin, isSkin = skinT(skin), SL = Math.max(20, lum(skin)), out = {};
    // eyewear: the lens windows round both eyes
    var lens = [], all = [], skinN = 0, shp = [];
    E.eyes.forEach(function (e) {
      var px = box(I, e[0], e[1], e[2] * 1.25, e[3] * 1.5);
      px.forEach(function (c) { all.push(c); if (isSkin(c)) skinN++; else lens.push(c); });
    });
    var skinF = all.length ? skinN / all.length : 1, lensC = mcol(lens), lensL = lensC ? lum(lensC) : SL, lensS = lensC ? sat(lensC) : 0;
    var lstd = lens.length ? Math.sqrt(lens.reduce(function (s, c) { return s + Math.pow(lum(c) - lensL, 2); }, 0) / lens.length) : 0;
    var blue = lensC ? lensC[2] - lensC[0] : 0;
    var sun = skinF < 0.3 && lens.length > 8 && (lensL < SL * 0.62 || (lensS > 0.22 && blue > 10) || blue > 25);
    // clear glasses: a dark frame on the bridge of the nose and the temples, the eyes themselves skin + eye
    var frame = 0; if (!sun && E.bridge) { var bc = mcol(disc(I, E.bridge, E.r * 0.5)); if (bc && (lum(bc) < SL * 0.55 || !isSkin(bc))) frame++; (E.temples || []).forEach(function (p) { var tc = mcol(disc(I, p, E.r * 0.4)); if (tc && lum(tc) < SL * 0.5) frame++; }); }
    if (sun && E.dark && lensC && lensC[0] - lensC[2] > 12) { sun = false; frame = 2; } // a dark video: dark warm "lenses" are the eyes in shadow behind clear glasses, not sunglasses
    var clear = !sun && frame >= 2;
    out.eyewear = sun ? "sun" : clear ? "clear" : "none";
    out.eyeDbg = { skinF: r2(skinF), lensL: Math.round(lensL), SL: Math.round(SL), lensS: r2(lensS), blue: Math.round(blue), lstd: Math.round(lstd), frame: frame };
    if (sun) {
      out.lensCol = hex(lensC); out.lensName = cname(lensC);
      var bright = lens.filter(function (c) { return lum(c) > SL * 0.95; }).length / lens.length;
      out.mirror = lstd > 28 && (bright > 0.06 || lensS > 0.3) && lensL > 45;
      // shape: from each eye centre, how far the lens colour runs left / right vs up / down (lens only: the frame and brows stop it)
      E.eyes.forEach(function (e) {
        var like = function (x, y) { var c = at(I, x, y); return c && !isSkin(c) && cd(c, lensC) < 95; };
        var run = function (dx, dy, lim) { var st2 = Math.max(0.5, e[2] / 14), miss = 0, d = 0, last = 0; for (d = st2; d < lim; d += st2) { if (like(e[0] + dx * d, e[1] + dy * d)) { miss = 0; last = d; } else if (++miss > 2) break; } return last; };
        var wl = run(-1, 0, e[2] * 2.2), wr = run(1, 0, e[2] * 2.2), hu = run(0, -1, e[2] * 1.6), hd = run(0, 1, e[2] * 1.6);
        // corners: a rectangle-ish (wayfarer) lens fills its upper corners, a round one does not
        var cw = Math.min(wl, wr) * 0.8, ch = hu * 0.8, cn2 = (like(e[0] - cw, e[1] - ch) ? 1 : 0) + (like(e[0] + cw, e[1] - ch) ? 1 : 0);
        if (wl + wr > 0 && hu + hd > 0) shp.push({ a: (wl + wr) / (hu + hd), f: cn2 / 2 });
      });
      var asp = med(shp.map(function (q) { return q.a; })), fill = med(shp.map(function (q) { return q.f; }));
      out.shape = asp == null ? "wayfarer" : asp >= 1.38 ? "wayfarer" : "round";
      out.shapeDbg = { asp: r2(asp), fill: r2(fill) };
    } else if (clear) { out.shape = "round"; out.lensCol = null; }
    // facial hair: below the mouth (chin / jaw) and over the lip vs the cheek skin
    var reg = function (pts, r) { var a = []; pts.forEach(function (p) { if (p) a = a.concat(disc(I, p, r)); }); return a; };
    var bpx = reg(E.beard, E.r * 0.45), mpx = reg(E.mus, E.r * 0.3), jpx = reg(E.jaw || [], E.r * 0.4);
    var hairish = function (arr) { if (!arr.length) return { f: 0 }; var nh = arr.filter(function (c) { return !isSkin(c) || lum(c) < SL * 0.62; }); return { f: nh.length / arr.length, px: nh }; };
    var hb = hairish(bpx.concat(jpx)), hm = hairish(mpx);
    out.mustache = hm.f > 0.42; out.beard = hb.f > 0.38 || (hm.f > 0.8 && hb.f > 0.2); // a strong moustache + some chin hair = a short beard
    var allF = bpx.concat(mpx, jpx), greyAll = allF.length ? allF.filter(function (c) { return sat(c) < 0.2 && lum(c) > SL * 0.55; }).length / allF.length : 0;
    var fpx = (hb.px || []).concat(hm.px || []);
    if (fpx.length > 6) {
      var satQ = allF.map(sat).sort(function (a, b) { return a - b; })[Math.floor(allF.length * 0.15)], sk = sat(skin) || 0.4;
      var grey = Math.max(fpx.filter(function (c) { return sat(c) < 0.16 && lum(c) > SL * 0.7; }).length / fpx.length, greyAll * 0.8, satQ < sk * 0.72 && med(allF.map(lum)) > SL * 0.6 ? clamp((sk * 0.72 - satQ) / sk * 2.5 + 0.15, 0.15, 0.5) : 0); // grey hairs take the colour out of the beard (vs the cheek skin)
      var dk = darkest(fpx, 0.5);
      out.fhGrey = r2(grey); var dl = lum(dk), dsat = dk.map(function (q) { return q * 0.45 + dl * 0.55; }); out.beardCol = grey > 0.12 ? hex(dsat.map(function (q) { return q * (1 - grey) + 165 * grey; })) : hex(dk);
      out.greying = grey > 0.12;
    }
    out.fhDbg = { beard: r2(hb.f), mus: r2(hm.f), greyAll: r2(greyAll), sat: r2(med(allF.map(sat))), lum: Math.round(med(allF.map(lum)) || 0), satQ: r2(allF.length ? allF.map(sat).sort(function (a, b) { return a - b; })[Math.floor(allF.length * 0.15)] : null), SL: Math.round(SL), skS: r2(sat(skin)) };
    // hair: the darkest cluster above the forehead + how much grey in it
    var hp = reg(E.hair, E.r * 0.5).filter(function (c) { return !isSkin(c); });
    if (hp.length > 6) { var hk = darkest(hp, 0.35); if (lum(hk) < 150) { out.hairCol = hex(hk); var hairPx = hp.filter(function (c) { return cd(c, hk) < 70 || (sat(c) < 0.14 && lum(c) < 190); }); out.hairGrey = r2(hairPx.filter(function (c) { return sat(c) < 0.14 && lum(c) > lum(hk) + 55; }).length / Math.max(1, hairPx.length)); } }
    return out;
  }

  /* ---------------- photo ---------------- */
  // cv = the analysis canvas, D = { face: 478 normalised points, pose: 33 normalised points }, look / info from face.js
  function photo(cv, D, look, info) {
    var I = pix(cv), W = cv.width, H = cv.height, F = D.face, P = function (i) { return [F[i].x * W, F[i].y * H]; };
    var po = D.pose && D.pose.length >= 33 ? D.pose : null, vis = function (i) { return po && (po[i].visibility == null || po[i].visibility > 0.5) && po[i].x > 0.01 && po[i].x < 0.99 && po[i].y > 0.01 && po[i].y < 0.99; };
    var Q = function (i) { return [po[i].x * W, po[i].y * H]; }, lerp = function (a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
    var fh = Math.hypot(P(152)[0] - P(10)[0], P(152)[1] - P(10)[1]), fw = Math.hypot(P(454)[0] - P(234)[0], P(454)[1] - P(234)[1]), r = Math.max(2, fh * 0.05);
    var up = [(P(10)[0] - P(152)[0]) / fh, (P(10)[1] - P(152)[1]) / fh], side = [-up[1], up[0]], off = function (p, u, s) { return [p[0] + up[0] * u * fh + side[0] * s * fw, p[1] + up[1] * u * fh + side[1] * s * fw]; };
    // skin: cheeks + forehead, warm, middle brightness
    var cand = [234, 454, 50, 280, 151, 108, 337, 205, 425].map(function (i) { return mcol(disc(I, i === 234 ? lerp(P(234), P(1), 0.3) : i === 454 ? lerp(P(454), P(1), 0.3) : P(i), r * 0.6)); }).filter(function (c) { return c && c[0] > c[2] + 8 && lum(c) > 40 && lum(c) < 235; });
    var skin = mcol(cand.length ? cand : [rgb(look.skin) || [198, 134, 66]]);
    var eye = function (ids) { var xs = ids.map(function (i) { return P(i)[0]; }), ys = ids.map(function (i) { return P(i)[1]; }); var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys); return [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(2, (x1 - x0) / 2), Math.max(2, (y1 - y0) / 2, (x1 - x0) / 5)]; };
    var E = {
      skin: skin, r: r,
      eyes: [eye([33, 133, 159, 145, 160, 144]), eye([362, 263, 386, 374, 387, 373])],
      bridge: P(168), temples: [lerp(P(33), P(127), 0.65), lerp(P(263), P(356), 0.65)],
      mus: [lerp(P(164), P(0), 0.4), lerp(P(167), P(37), 0.5), lerp(P(393), P(267), 0.5)],
      beard: [lerp(P(18), P(152), 0.45), lerp(P(200), P(152), 0.5), lerp(P(18), P(152), 0.2)],
      jaw: [lerp(P(172), P(152), 0.35), lerp(P(397), P(152), 0.35), lerp(P(150), P(152), 0.2), lerp(P(379), P(152), 0.2)],
      hair: [off(P(10), 0.1, 0), off(P(10), 0.16, -0.18), off(P(10), 0.16, 0.18), off(P(10), 0.06, -0.38), off(P(10), 0.06, 0.38), off(P(10), 0.22, 0)]
    };
    var fp = faceParts(I, E), v = { skin: hex(skin) }; Object.keys(fp).forEach(function (k) { v[k] = fp[k]; });
    var isSkin = skinT(skin);
    // chest / top: the torso when the body is seen, else the area below the chin (hips out of the picture)
    var chin = P(152), shOK = vis(11) && vis(12), hipOK = vis(23) && vis(24), tpx = [];
    var bx;
    if (shOK) { var sL = Q(11), sR = Q(12), smid = lerp(sL, sR, 0.5), sw = Math.hypot(sL[0] - sR[0], sL[1] - sR[1]), hmid = hipOK ? lerp(Q(23), Q(24), 0.5) : [smid[0], Math.min(H - 2, smid[1] + sw * 1.1)];
      bx = { x0: Math.min(sL[0], sR[0]) + sw * 0.12, x1: Math.max(sL[0], sR[0]) - sw * 0.12, y0: smid[1] + (hmid[1] - smid[1]) * 0.12, y1: smid[1] + (hmid[1] - smid[1]) * 0.85 }; }
    else bx = { x0: chin[0] - fw * 0.95, x1: chin[0] + fw * 0.95, y0: chin[1] + fh * 0.45, y1: Math.min(H - 2, chin[1] + fh * 1.6) };
    var st = Math.max(1, Math.round((bx.x1 - bx.x0) / 40));
    for (var y = bx.y0; y <= bx.y1; y += st) for (var x = bx.x0; x <= bx.x1; x += st) { var c = at(I, x, y); if (c && !isSkin(c)) tpx.push({ c: c, x: (x - bx.x0) / Math.max(1, bx.x1 - bx.x0) }); }
    var seenTop = tpx.length > 20;
    if (seenTop) {
      var g = two(tpx.map(function (q) { return q.c; }));
      var ga = g.ga || []; v.topCol = hex(sat(g.a) < 0.15 && ga.length > 8 ? mcol(ga.slice().sort(function (x, y) { return lum(y) - lum(x); }).slice(0, Math.ceil(ga.length * 0.5))) : g.a); // light cloth in shade: the lit half
      v.printDbg = { fb: r2(g.fb), d: g.b ? Math.round(cd(g.a, g.b)) : null };
      // the print: much darker (or lighter) pixels than the cloth, how many and where (a narrow band = a vertical strip)
      var TL = lum(rgb(v.topCol)), prt = tpx.filter(function (q) { return TL > 120 ? lum(q.c) < Math.min(85, TL * 0.4) : lum(q.c) > Math.max(170, TL * 2.2); }), fd = prt.length / tpx.length;
      v.printDbg.fd = r2(fd);
      if (fd > 0.02 && fd < 0.4) {
        var xs = prt.map(function (q) { return q.x; }).sort(function (a, b) { return a - b; });
        var spread = xs[Math.floor(xs.length * 0.85)] - xs[Math.floor(xs.length * 0.15)];
        v.print = spread < 0.45 ? "strip" : "pattern"; v.printCol = hex(mcol(prt.map(function (q) { return q.c; }))); v.printX = r2(med(xs)); v.printDbg.spread = r2(spread);
      } else v.print = "none";
    }
    // collar: cloth right under the jaw at both sides of the neck, skin (an open neck) in the middle → shirt collar
    var cl = [off(chin, -0.22, -0.42), off(chin, -0.22, 0.42), off(chin, -0.12, -0.32), off(chin, -0.12, 0.32)].map(function (p) { var c = mcol(disc(I, p, r * 0.5)); return c && !isSkin(c) && (!v.topCol || cd(c, rgb(v.topCol)) < 80); });
    var mid = mcol(disc(I, off(chin, -0.2, 0), r * 0.5)), midSkin = mid && isSkin(mid);
    v.collar = !!((cl[0] && cl[1]) && (midSkin || cl[2] || cl[3]));
    v.colDbg = { sides: cl, mid: midSkin };
    // sleeves (arms in the picture): upper arm / forearm near the elbow / forearm near the wrist: cloth or skin
    var arm = function (s, e, w) { if (!(vis(s) && vis(e))) return null; var A = Q(s), B = Q(e), C = vis(w) ? Q(w) : null, rr = Math.max(2, fh * 0.07);
      var f = function (a, b, u) { var cc = mcol(disc(I, lerp(a, b, u), rr)); return cc ? (isSkin(cc) ? 0 : 1) : null; };
      var o = { up: f(A, B, 0.5), up2: f(A, B, 0.85), f1: C ? f(B, C, 0.15) : null, f2: C ? f(B, C, 0.65) : null, f3: C ? f(B, C, 0.85) : null };
      o.col = o.up ? mcol(disc(I, lerp(A, B, 0.45), rr)) : null; return o; };
    var arms = [arm(11, 13, 15), arm(12, 14, 16)].filter(Boolean), sl = null, slc = null;
    arms.forEach(function (a) {
      var k = a.f2 === 1 && a.f3 !== 0 ? "long" : a.f1 === 1 && a.f2 === 0 ? "rolled" : a.up === 1 && a.up2 === 1 && a.f2 === 0 ? "rolled" : a.up === 0 || a.up2 === 0 ? "short" : a.up === 1 && a.f1 === null ? null : null;
      if (k && (!sl || k === "rolled" || (k === "long" && sl === "short"))) sl = k; if (a.col && !slc) slc = a.col;
    });
    v.sleeves = sl; v.armDbg = arms;
    if (slc && v.topCol && cd(slc, rgb(v.topCol)) > 85 && cname(slc) !== cname(rgb(v.topCol))) v.sleeveCol = hex(slc);
    if (!v.collar && (sl === "long" || sl === "rolled") && !v.sleeveCol) v.collar = true; // a full-sleeve / rolled-up shirt with buttons (inferred)
    v.topKind = v.sleeveCol && sl === "long" ? "jacket" : v.collar || sl === "long" || sl === "rolled" ? "shirt" : seenTop ? "tshirt" : null;
    // bottom + feet
    var legs = vis(23) && vis(24) && vis(25) && vis(26);
    v.botSeen = !!legs;
    if (legs) { var bc = mcol(disc(I, lerp(Q(23), Q(25), 0.45), fh * 0.06).concat(disc(I, lerp(Q(24), Q(26), 0.45), fh * 0.06))); if (bc) { v.botCol = hex(bc); v.jeans = bc[2] > bc[0] + 12 && lum(bc) < 150; } }
    var feet = vis(27) && vis(28) && (vis(31) || vis(32));
    v.shoesSeen = !!feet;
    if (feet) {
      var fpx = []; [[27, 31], [28, 32], [29, 31], [30, 32]].forEach(function (pq) { if (vis(pq[0]) && vis(pq[1])) [0.35, 0.6, 0.85].forEach(function (u) { var cc = mcol(disc(I, lerp(Q(pq[0]), Q(pq[1]), u), fh * 0.035)); if (cc) fpx.push(cc); }); });
      var skF = fpx.length ? fpx.filter(isSkin).length / fpx.length : 0, nonS = fpx.filter(function (c) { return !isSkin(c); });
      v.shoes = skF > 0.3 ? "sandals" : "shoes"; v.shoeCol = hex(mcol(nonS.length ? nonS : fpx)); v.shoeDbg = r2(skF);
    }
    v.pose = po && shOK && hipOK ? photoPose(po) : null; // a still pose only when the body is in the picture
    apply(look, v, true);
    if (!info.body && seenTop) { info.top = v.topCol; info.upper = true; }
    return v;
  }
  // detected v110 values → a character look (keeps what was not seen)
  function apply(o, v, photoMode) {
    if (!v) return o;
    if (v.skin) o.skin = v.skin;
    if (v.hairCol) o.hairCol = v.hairCol; if (v.hairGrey != null) o.hairGrey = v.hairGrey;
    o.glasses = v.eyewear === "sun" || v.eyewear === "clear"; o.glassType = v.eyewear === "sun" ? "sun" : v.eyewear === "clear" ? "clear" : "";
    if (o.glasses) { o.glassShape = v.shape || "round"; o.lensCol = v.lensCol || null; o.mirror = !!v.mirror; } else { delete o.glassShape; delete o.lensCol; delete o.mirror; }
    o.beard = !!v.beard; o.mustache = !!(v.mustache || v.beard); if (v.beardCol && (o.beard || o.mustache)) o.beardCol = v.beardCol; else delete o.beardCol;
    if (v.topCol) o.topCol = v.topCol;
    if (v.topKind) { o.topKind = v.topKind; o.top = v.topKind === "tshirt" ? "tshirt" : "shirt"; }
    o.collar = !!v.collar && o.top === "shirt";
    if (v.sleeves) o.sleeves = v.sleeves; else if (photoMode && o.top === "shirt" && !o.sleeves) o.sleeves = "long";
    if (v.sleeveCol) o.sleeveCol = v.sleeveCol; else delete o.sleeveCol;
    if (v.print && v.print !== "none") { o.print = v.print; o.printCol = v.printCol; o.printX = v.printX; } else { delete o.print; delete o.printCol; }
    if (v.botCol) o.botCol = v.botCol;
    if (v.shoes) { o.shoes = v.shoes === "sandals" ? "sandals" : "formal"; if (v.shoes === "shoes" && v.shoeCol && lum(rgb(v.shoeCol)) > 150) o.shoes = "sneakers"; if (v.shoeCol) o.shoeCol = v.shoes === "sandals" ? v.shoeCol : v.shoeCol; }
    o.v110 = { botSeen: v.botSeen !== false, shoesSeen: v.shoesSeen !== false, topSeen: !!v.topCol, jeans: !!v.jeans, greying: !!v.greying, eyewear: v.eyewear || "none" };
    if (v.pose) o.pose110 = v.pose;
    return o;
  }

  /* ---------------- photo pose (a still pose: arm angles, hand in pocket) ---------------- */
  function photoPose(po) {
    var P = function (i) { return [po[i].x, po[i].y]; }, ang = function (a, b) { return Math.atan2(b[0] - a[0], b[1] - a[1]); }; // 0 = straight down
    var out = { v: 1 };
    [[11, 13, 15, "L"], [12, 14, 16, "R"]].forEach(function (s) {
      var a = P(s[0]), b = P(s[1]), c = P(s[2]), u = ang(a, b), l = ang(b, c);
      var wv = po[s[2]].visibility == null ? 1 : po[s[2]].visibility, hip = P(s[0] === 11 ? 23 : 24);
      var pocket = wv < 0.6 || (Math.hypot(c[0] - hip[0], c[1] - hip[1]) < Math.hypot(a[0] - hip[0], a[1] - hip[1]) * 0.28);
      out["a" + s[3]] = r2(u); out["e" + s[3]] = r2(l - u); out["pk" + s[3]] = !!pocket;
    });
    return out;
  }
  // 2D person pose bits (index.html reads these when no action moves the arms)
  function pose2d(o, P) { // a hand in the pocket = the hand held at the hip (the 2D arm IK)
    var p = o && o.pose110; if (!p) return P; var Q = Object.assign({}, P || {});
    if (p.pkL && !(Q.wL > 0)) { Q.wL = 0.92; Q.tL = { r: "hip", dx: 0.005, dy: 0.02 }; }
    if (p.pkR && !(Q.wR > 0)) { Q.wR = 0.92; Q.tR = { r: "hip", dx: 0.005, dy: 0.02 }; }
    return Q;
  }
  function still(c) { return c && c.o && c.o.pose110 && !c.mocap && !c.kf && (!c.acts || !c.acts.length) && (!c.act || c.act === "Idle"); }

  /* ---------------- video ---------------- */
  function videoParts(tr, L) {
    var ss = (tr.lookSamples || []).filter(function (s) { return s.cv && s.img; }), V = [];
    var skin = rgb(L.skin) || [200, 150, 110];
    ss.forEach(function (sm) {
      var I; try { I = pix(sm.cv); } catch (e) { return; } var Ip = sm.img, w = I.w, h = I.h;
      var P = function (i) { return [Ip[i].x * w, Ip[i].y * h]; }, ok = function (i) { return Ip[i].v > 0.55; };
      if (!(ok(0) && ok(2) && ok(5))) return;
      var ed = Math.hypot(P(7)[0] - P(8)[0], P(7)[1] - P(8)[1]) || Math.hypot(P(2)[0] - P(5)[0], P(2)[1] - P(5)[1]) * 2.2; if (ed < 14) return;
      var n = P(0), mo = ok(9) && ok(10) ? [(P(9)[0] + P(10)[0]) / 2, (P(9)[1] + P(10)[1]) / 2] : [n[0], n[1] + ed * 0.28], dn = [mo[0] - n[0], mo[1] - n[1]], r = ed * 0.07;
      var eyeR = [ed * 0.1, ed * 0.06];
      var E = { skin: skin, r: r, dark: !!LL.k || lum(skin) < 90, eyes: [[P(2)[0], P(2)[1], eyeR[0], eyeR[1]], [P(5)[0], P(5)[1], eyeR[0], eyeR[1]]],
        bridge: [(P(2)[0] + P(5)[0]) / 2, (P(2)[1] + P(5)[1]) / 2], temples: [[P(2)[0] + (P(7)[0] - P(2)[0]) * 0.55, P(2)[1] + (P(7)[1] - P(2)[1]) * 0.55], [P(5)[0] + (P(8)[0] - P(5)[0]) * 0.55, P(5)[1] + (P(8)[1] - P(5)[1]) * 0.55]],
        mus: [[n[0] + dn[0] * 0.55, n[1] + dn[1] * 0.55]], beard: [[mo[0] + dn[0] * 0.9, mo[1] + dn[1] * 0.9], [mo[0] + dn[0] * 0.6, mo[1] + dn[1] * 0.6]],
        jaw: [[mo[0] - ed * 0.25, mo[1] + dn[1] * 0.4], [mo[0] + ed * 0.25, mo[1] + dn[1] * 0.4]],
        hair: [[n[0], n[1] - ed * 0.95], [n[0] - ed * 0.25, n[1] - ed * 0.85], [n[0] + ed * 0.25, n[1] - ed * 0.85]] };
      try { V.push(faceParts(I, E)); } catch (e) {}
    });
    var out = { n: V.length };
    if (V.length) {
      var vote = function (k, val) { return V.filter(function (x) { return x[k] === val; }).length / V.length; };
      out.eyewear = vote("eyewear", "sun") >= 0.5 ? "sun" : vote("eyewear", "clear") + vote("eyewear", "sun") >= 0.4 ? "clear" : "none";
      if (out.eyewear === "sun") { var sv = V.filter(function (x) { return x.eyewear === "sun"; }); out.lensCol = hex(mcol(sv.map(function (x) { return rgb(x.lensCol); }).filter(Boolean))); out.shape = vote("shape", "round") > 0.5 ? "round" : "wayfarer"; out.mirror = sv.filter(function (x) { return x.mirror; }).length > sv.length / 2; }
      else if (out.eyewear === "clear") out.shape = "round";
      out.beard = vote("beard", true) >= 0.5; out.mustache = vote("mustache", true) >= 0.5;
      var bcs = V.map(function (x) { return rgb(x.beardCol); }).filter(Boolean); if (bcs.length && (out.beard || out.mustache)) out.beardCol = hex(mcol(bcs));
      var hcs = V.map(function (x) { return rgb(x.hairCol); }).filter(Boolean); if (hcs.length) out.hairCol = hex(darkest(hcs, 0.5));
      out.dbg = V.map(function (x) { return [x.eyewear, x.eyeDbg && x.eyeDbg.skinF, x.fhDbg && x.fhDbg.beard, x.fhDbg && x.fhDbg.mus]; }).slice(0, 8);
    }
    out.botSeen = !(tr.v109 && tr.v109.waistUp) && !(L.legs == null && (tr.v109 && tr.v109.legsMed < 0.5));
    out.shoesSeen = out.botSeen && !(tr.v109 && tr.v109.legsMed < 0.75);
    if (L.top2Col && L.top === "shirt") { out.sleeveCol = L.top2Col; out.topKind = "jacket"; out.sleeves = "long"; }
    else out.topKind = L.top === "shirt" ? "shirt" : L.top === "tshirt" ? "tshirt" : null;
    out.topCol = L.topCol;
    return out;
  }
  function fixVideoLook(tr, L) {
    if (!L) return L;
    var v = videoParts(tr, L); L.v110 = v;
    if (v.hairCol) { L.hairCol = v.hairCol; L.names.hair = cname(rgb(v.hairCol)); }
    if (!v.botSeen) { L.botSeen = false; L.botCol = "#37474f"; L.names.bot = ""; L.shoeCol = null; L.names.shoe = "";
      if (/^(dress|saree)$/.test(L.top) || L.bottom === "skirt") { L.v110.dressFix = L.top + "/" + L.bottom; L.top = L.sleeves === "long" ? "shirt" : "tshirt"; L.bottom = "pants"; if (!L.hairDeco && L.faceMale == null && L.hair !== "long") L.fem = false; } } // the legs are not seen: a "dress" there was only the top
    if (v.beard && v.mustache && L.faceMale == null) L.fem = false; // v110: a beard + moustache = a man / boy (no face model)
    if (L.fem === false && L.type !== "man" && L.type !== "boy" && L.type !== "oldman") { L.type = L.age === "kid" ? "boy" : L.age === "older" ? "oldman" : "man"; if (L.hair === "long" || L.hair === "ponytail") L.hair = "short"; }
    if (L.top === "shirt" && L.top2Col) { L.v110.topKind = "jacket"; L.v110.sleeveCol = L.top2Col; L.v110.sleeves = "long"; }
    if (!v.shoesSeen) { L.names.shoe = ""; }
    return L;
  }

  /* ---------------- words + editor ---------------- */
  var TOPK = [["shirt", "Shirt (collar)"], ["tshirt", "T-shirt"], ["jacket", "Jacket"]], SLV = [["long", "Full sleeves"], ["rolled", "Rolled up"], ["short", "Short sleeves"]];
  var EYE = [["none", "None"], ["clear", "Glasses"], ["sun", "Sunglasses"]], SHP = [["wayfarer", "Wayfarer"], ["round", "Round"]];
  var FH = [["none", "None"], ["mustache", "Moustache"], ["beard", "Beard + moustache"]], PRN = [["none", "None"], ["strip", "Vertical print"], ["pattern", "Print all over"]];
  var SHO = [["sneakers", "Sneakers"], ["formal", "Shoes"], ["sandals", "Sandals"], ["unseen", "Not seen"]];
  function fhOf(o) { return o.beard ? "beard" : o.mustache ? "mustache" : "none"; }
  function eyeOf(o) { return o.glasses ? (o.glassType === "sun" ? "sun" : "clear") : "none"; }
  function extras(o) {
    var p = [], cn = function (h) { return cname(rgb(h)); };
    if (o.glasses) p.push(o.glassType === "sun" ? (o.lensCol ? cn(o.lensCol) + " " : "") + (o.mirror ? "mirrored " : "") + (o.glassShape || "") + " sunglasses" : "glasses");
    if (o.beard || o.mustache) p.push((o.v110 && o.v110.greying ? "greying " : "") + (o.beard ? "moustache + beard" : "moustache"));
    if (o.collar) p.push("collar");
    if (o.sleeves === "rolled") p.push("sleeves rolled up");
    if (o.sleeveCol) p.push(cn(o.sleeveCol) + " sleeves");
    if (o.print) p.push((o.printCol ? cn(o.printCol) + " " : "") + (o.print === "strip" ? "vertical print" : "print"));
    if (o.shoes === "sandals" && !(o.v110 && o.v110.shoesSeen === false)) p.push("sandals");
    return p.map(function (s) { return s.replace(/\s+/g, " ").trim(); });
  }
  // the whole "Detected" line for a character (MM108's words, then v110's extras; parts not seen are left out)
  function lineOf(c) {
    var M8 = window.MM108, base = M8 ? M8.lineOf(c) : "", o = c.o || {}, v = o.v110 || {};
    var tk = o.topKind === "jacket" ? "jacket" : o.topKind === "shirt" ? "shirt" : null;
    if (tk === "jacket" && o.sleeveCol) base = base.replace(/\b([a-z]+)-[a-z ]+? (full-sleeve top|top|T-shirt)\b/, "$1 $2");
    if (tk) base = base.replace(/full-sleeve top|T-shirt|\btop\b/, tk === "jacket" ? "jacket" : (o.sleeves === "short" ? "half-sleeve shirt" : "shirt"));
    if (v.botSeen === false) base = base.replace(/,\s*[a-z\- ]*\b(pants|shorts|skirt|dhoti)\b/i, ", bottom not seen").replace(/,\s*[a-z\- ]*shoes\b/i, "");
    else if (v.jeans) base = base.replace(/\bpants\b/, "jeans");
    if (v.shoesSeen === false) base = base.replace(/,\s*[a-z\- ]*shoes\b/i, "");
    if (o.shoes === "sandals") base = base.replace(/,\s*[a-z\- ]*shoes\b/i, "");
    var ex = extras(o); return base + (ex.length ? " · " + ex.join(", ") : "");
  }
  function opts(list, v) { return list.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? " selected" : "") + ">" + x[1] + "</option>"; }).join(""); }
  function editorHtml(o) {
    var col = function (k, lab, d) { return '<label>' + lab + '<input type="color" data-m10k="' + k + '" value="' + esc(o[k] || d) + '"></label>'; };
    var sel = function (k, lab, list, v) { return '<label>' + lab + '<select data-m10k="' + k + '">' + opts(list, v) + "</select></label>"; };
    return sel("eye", "Eyewear", EYE, eyeOf(o)) + sel("glassShape", "Shape", SHP, o.glassShape || "wayfarer") + col("lensCol", "Lens colour", "#3a6ea5") +
      sel("fh", "Facial hair", FH, fhOf(o)) + col("beardCol", "Beard colour", o.hairCol || "#2b2b2b") +
      sel("topKind", "Top type", TOPK, o.topKind || (o.top === "tshirt" ? "tshirt" : "shirt")) + sel("sleeves", "Sleeves", SLV, o.sleeves || (o.top === "tshirt" ? "short" : "long")) + col("sleeveCol", "Sleeve colour", o.topCol || "#1e88e5") +
      sel("print", "Print", PRN, o.print || "none") + col("printCol", "Print colour", "#111111") +
      sel("shoes", "Shoes", SHO, o.v110 && o.v110.shoesSeen === false ? "unseen" : o.shoes || "sneakers") +
      (o.face ? '<label class="mm10t"><span><input type="checkbox" data-m10k="faceOn"' + (o.faceOff ? "" : " checked") + "> Photo face on the character</span></label>" : "");
  }
  function changeO(o, k, v) {
    if (k === "eye") { o.glasses = v !== "none"; o.glassType = v === "sun" ? "sun" : v === "clear" ? "clear" : ""; if (o.glasses && !o.glassShape) o.glassShape = v === "sun" ? "wayfarer" : "round"; if (v === "sun" && !o.lensCol) o.lensCol = "#3a6ea5"; }
    else if (k === "fh") { o.beard = v === "beard"; o.mustache = v !== "none"; }
    else if (k === "topKind") { o.topKind = v; o.top = v === "tshirt" ? "tshirt" : "shirt"; o.collar = v === "shirt"; if (v === "tshirt" && o.sleeves !== "short") o.sleeves = "short"; }
    else if (k === "sleeves") { o.sleeves = v; if (v !== "short" && o.top === "tshirt") { o.top = "shirt"; o.topKind = o.topKind === "tshirt" ? "shirt" : o.topKind; } }
    else if (k === "print") { if (v === "none") { delete o.print; } else { o.print = v; if (!o.printCol) o.printCol = "#111111"; } }
    else if (k === "shoes") { o.v110 = Object.assign({}, o.v110 || {}, { shoesSeen: v !== "unseen" }); if (v !== "unseen") o.shoes = v; }
    else if (k === "faceOn") o.faceOff = !v;
    else if (k === "lensCol") { o.lensCol = v; if (!o.glasses) { o.glasses = true; o.glassType = "sun"; o.glassShape = o.glassShape || "wayfarer"; } }
    else if (k === "sleeveCol") { o.sleeveCol = v; }
    else o[k] = v;
  }
  function refreshChar() {
    try { var m = window.HS3D && window.HS3D.mod && window.HS3D.mod(); if (m && m.invalidate) m.invalidate(); } catch (e) {}
    try { window.HS3D && window.HS3D.sync(); } catch (e) {}
    try { window.HS && window.HS.drawNow(); } catch (e) {}
    try { document.dispatchEvent(new Event("change")); } catch (e) {} try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {}
  }
  function wireEditor(root, getO, onDone) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-m10k]"), function (el) {
      el.addEventListener(el.type === "color" ? "input" : "change", function () { var o = getO(); changeO(o, el.dataset.m10k, el.type === "checkbox" ? el.checked : el.value); if (onDone) onDone(o); });
    });
  }
  function css() {
    if (document.getElementById("mm-v110s")) return; var s = document.createElement("style"); s.id = "mm-v110s";
    s.textContent = ".mm10ed{display:grid;grid-template-columns:1fr 1fr;gap:6px 8px;margin-top:4px}.mm10ed label{display:flex;flex-direction:column;gap:2px;font-size:12px}.mm10ed select{min-height:30px}.mm10ed input[type=color]{width:100%;height:30px;padding:0;border:0;background:none}.mm10t{grid-column:1/-1}.mm10t span{display:flex;gap:6px;align-items:center}.mm10l{margin:2px 0 0;font-size:13px;opacity:.9}";
    document.head.appendChild(s);
  }

  /* ---------------- wiring: MM108 (video) ---------------- */
  function wrap8() {
    var M8 = window.MM108; if (!M8 || !M8.__v109) return false; if (M8.__v110) return true;
    var lk = M8.looks; M8.looks = function (an) { return lk.apply(this, arguments).then(function (L) { return (L || []).map(function (l, i) { try { return fixVideoLook(an.tracks[i], l); } catch (e) { return l; } }); }); };
    var om = M8.onMade; M8.onMade = function (made, an, Ls) {
      var r = om.apply(this, arguments);
      (made || []).forEach(function (c, i) { var L = Ls && Ls[i]; if (!L || !L.v110 || !c.o) return; var v = L.v110;
        apply(c.o, { skin: null, hairCol: v.hairCol, eyewear: v.eyewear, shape: v.shape, lensCol: v.lensCol, mirror: v.mirror, beard: v.beard, mustache: v.mustache, beardCol: v.beardCol, topKind: v.topKind, sleeves: v.sleeves || c.o.sleeves, sleeveCol: v.sleeveCol, botSeen: v.botSeen, shoesSeen: v.shoesSeen }, false);
        if (!v.botSeen) c.o.botCol = "#37474f";
      });
      return r;
    };
    var cd8 = M8.card; M8.card = function (made) {
      var h = cd8.apply(this, arguments); if (!h) return h; css();
      var list = (made || []).filter(function (c) { return c.v2look || c.v2acts; }), k = 0;
      h = h.replace(/<span data-m8line>[^<]*<\/span>/g, function (m) { var c = list[k++]; return c ? "<span data-m8line>" + esc((window.MM110 && window.MM110.lineOf || lineOf)(c)) + "</span>" : m; });
      k = 0; h = h.replace(/<div class="mm8ed" hidden>/g, function (m) { var c = list[k++]; return c ? m + '<div class="mm10ed" style="grid-column:1/-1">' + editorHtml(c.o || {}) + "</div>" : m; });
      return h;
    };
    var wc = M8.wireCard; M8.wireCard = function (made, root) {
      var r = wc.apply(this, arguments); root = root || document; if (!root.querySelectorAll) return r;
      Array.prototype.forEach.call(root.querySelectorAll(".mm8p"), function (bx) {
        var c = made[+bx.dataset.m8]; if (!c) return; var ln = bx.querySelector("[data-m8line]");
        var upd = function () { if (ln) ln.textContent = (window.MM110 && window.MM110.lineOf || lineOf)(c); };
        Array.prototype.forEach.call(bx.querySelectorAll("[data-m8k]"), function (el) { el.addEventListener(el.type === "color" ? "input" : "change", function () { setTimeout(upd, 0); }); });
        var ed = bx.querySelector(".mm10ed"); if (ed) wireEditor(ed, function () { try { window.HS.editStart(); } catch (e) {} c.o = JSON.parse(JSON.stringify(c.o || {})); return c.o; }, function () { refreshChar(); upd(); });
      });
      return r;
    };
    M8.__v110 = 1; return true;
  }
  if (!wrap8()) { var iv = setInterval(function () { if (wrap8()) clearInterval(iv); }, 200); setTimeout(function () { clearInterval(iv); }, 30000); }

  /* ---------------- 📷 photo sheet extras ---------------- */
  function sheetExtras(sh, R, look, preview) {
    if (!sh || !R) return; css();
    var res = sh.querySelector("#mmfres"); if (!res || res.querySelector(".mm10ed")) return;
    var d = document.createElement("div");
    d.innerHTML = '<p class="mm10l"><b>Detected:</b> <span data-m10line></span></p><div class="x-v2a__row"><button class="x-btn x-btn--small" type="button" data-m10chg>Change</button></div><div class="mm10ed" hidden>' + editorHtml(look) + "</div>";
    var save = res.querySelector("#mmfsave"); var row = save ? save.closest(".x-v2a__row") : null; if (row) res.insertBefore(d, row); else res.appendChild(d);
    var ln = d.querySelector("[data-m10line]"), upd = function () { ln.textContent = photoLine(look, R.info); };
    upd();
    d.querySelector("[data-m10chg]").addEventListener("click", function () { var e = d.querySelector(".mm10ed"); e.hidden = !e.hidden; this.textContent = e.hidden ? "Change" : "Done"; });
    wireEditor(d.querySelector(".mm10ed"), function () { return look; }, function () { upd(); if (preview) preview(); });
  }
  function photoLine(o, info) {
    var cn = function (h) { return cname(rgb(h)); }, v = o.v110 || {}, p = [];
    var who = { boy: "Boy", girl: "Girl", man: "Man", woman: "Woman" }[o.type] || "Person";
    if (v.topSeen) p.push(cn(o.topCol) + " " + (o.topKind === "jacket" ? "jacket" : o.topKind === "tshirt" ? "T-shirt" : o.sleeves === "short" ? "half-sleeve shirt" : "shirt"));
    p.push(v.botSeen ? cn(o.botCol) + " " + (v.jeans ? "jeans" : "pants") : "bottom not seen");
    if (v.botSeen && v.shoesSeen && o.shoes !== "sandals") p.push((o.shoeCol ? cn(o.shoeCol) + " " : "") + "shoes");
    var ex = extras(o);
    return who + " · " + p.concat(ex).join(", ") + (info && !info.body && !info.upper ? " · body not seen" : "");
  }

  window.MM110 = { photo: photo, apply: apply, faceParts: faceParts, videoParts: videoParts, fixVideoLook: fixVideoLook, lowLight: lowLight, resetLow: resetLow, LL: LL, meanLum: meanLum,
    photoPose: photoPose, pose2d: pose2d, still: still, lineOf: lineOf, extras: extras, editorHtml: editorHtml, changeO: changeO, wireEditor: wireEditor, sheetExtras: sheetExtras, photoLine: photoLine, css: css, two: two };
})();
