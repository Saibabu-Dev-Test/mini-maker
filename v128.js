/* v128 (owner 2026-12-25): "Cartoon 3D" style for the 3D people, an animated-film look that stays phone-friendly.
   An EXTRA style next to the normal 3D look (never the default): 3D → Style: Normal / Cartoon 3D, saved per project in
   S.v3.style ("normal" | "cartoon"). 3d/mm3d.js reads window.MM128 for the look (preview and export use the same render):
   - big heads (Head bone × head, kids less), the neck and shoulders stay as they are
   - big shiny eyes: bigger whites + iris, two highlights, lashes for women
   - soft light: warm key, cool fill, cool rim, lighter shadow + a soft contact shadow under the feet, gentle toon shading
   - painted backgrounds: a soft painted sky (paintSky) and a painted filter on the 3D sets (paintSet)
   Animals (2D drawn, also in 3D) get a bigger head + eye2d. v127 Scene mode (3d/scene3d.js) does NOT follow it yet (open). */
(function () {
  "use strict";
  var K = {
    head: { adult: 1.42, kid: 1.22, baby: 1.06 }, // × the normal head scale
    eye: 1.34, iris: 1.85, sep: 1.12, irisCol: 0x7a4422, blush: 0.3,               // eye white size, iris size (x / y), eyes a little apart
    key: 0xffbf6a, fill: 0xa8c4ff, rim: 0xffd9a0, fillI: 0.6, rimI: 2.1, glow: 0.55, hairVol: 0.007, setBlur: 1 / 260, leaves: 14, // v128 WIP 3: golden key + warm rim, skin glow, fuller hair, soft-focus set, flying leaves
    hemiSky: 0xd6e6ff, hemiGround: 0xa07c5c, shadow: 0.17, blob: 0.38,
    toon: 1, lift: 1, hairLift: 0,
    slim: -0.55, hips: 0.2, lid: 0.24, smile: 0.55, flare: 1.1, skirtLen: 0.3, // v128 WIP 4 (owner: match the refs): slim women, soft lid over the iris top, a gentle smile, long flared skirt
    body: { thigh: 0.86, shin: 0.84, upper: 0.92, fore: 0.9, back: 0.93, neck: 0.8 } // chibi-ish: shorter legs / arms / back (bone lengths)
  };
  // v128 WIP 4: the long skirt's folk pattern (refs: teal skirt, embroidered hem band, small flowers). A canvas texture that
  // multiplies the skirt colour (white = the colour itself); v = 0 is the hem. Made once.
  var skTex = null;
  function skirtTex(THREE) {
    if (skTex) return skTex;
    var c = document.createElement("canvas"); c.width = 512; c.height = 256; var x = c.getContext("2d");
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, 512, 256);
    var g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,0.12)"); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    for (var i = 0; i < 16; i++) { var fx = 16 + i * 32, fy = 70 + (i % 2) * 40; x.fillStyle = "rgba(255,236,170,0.9)"; for (var k = 0; k < 5; k++) { var a = k / 5 * 6.2832; x.beginPath(); x.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3.5, 0, 6.2832); x.fill(); } x.fillStyle = "#e57373"; x.beginPath(); x.arc(fx, fy, 2.5, 0, 6.2832); x.fill(); }
    x.fillStyle = "#b8862b"; x.fillRect(0, 196, 512, 6); x.fillRect(0, 246, 512, 6);
    x.fillStyle = "#f3dca0"; x.fillRect(0, 202, 512, 44);
    for (i = 0; i < 32; i++) { var dx = i * 16 + 8; x.fillStyle = i % 2 ? "#c0392b" : "#d4a017"; x.beginPath(); x.moveTo(dx, 206); x.lineTo(dx + 7, 224); x.lineTo(dx, 242); x.lineTo(dx - 7, 224); x.closePath(); x.fill(); }
    x.fillStyle = "#b8862b"; for (i = 0; i < 64; i++) { x.beginPath(); x.arc(i * 8 + 4, 190, 2, 0, 6.2832); x.fill(); }
    skTex = new THREE.CanvasTexture(c); skTex.wrapS = THREE.RepeatWrapping; skTex.repeat.set(3, 1); skTex.flipY = true; if (THREE.SRGBColorSpace) skTex.colorSpace = THREE.SRGBColorSpace;
    return skTex;
  }
  function S() { return window.HS && window.HS.S; }
  function on() { var s = S(); return !!(s && s.v3 && s.v3.style === "cartoon"); }
  function headFor(type) { return type === "baby" ? K.head.baby : type === "boy" || type === "girl" ? K.head.kid : K.head.adult; }
  function hexA(h, a) { var c = String(h || "#888").replace("#", ""); if (c.length === 3) c = c.replace(/./g, "$&$&"); var n = parseInt(c, 16) || 0; return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function mix(a, b, k) {
    var p = function (h) { var c = String(h).replace("#", ""); if (c.length === 3) c = c.replace(/./g, "$&$&"); var n = parseInt(c, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    var x = p(a), y = p(b); return "rgb(" + x.map(function (v, i) { return Math.round(v + (y[i] - v) * k); }).join(",") + ")";
  }
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  // a soft brush-stroke texture (made once), laid over skies and sets with a low alpha
  var brush = null;
  function brushTex() {
    if (brush) return brush;
    brush = document.createElement("canvas"); brush.width = 256; brush.height = 256; var x = brush.getContext("2d");
    for (var i = 0; i < 260; i++) {
      var px = rnd(i, 1) * 256, py = rnd(i, 2) * 256, l = 18 + rnd(i, 3) * 46, a = -0.5 + rnd(i, 4) * 0.4, w = 3 + rnd(i, 5) * 7, li = rnd(i, 6) > 0.5;
      for (var ox = -256; ox <= 256; ox += 256) for (var oy = -256; oy <= 256; oy += 256) { // seamless tile
        x.save(); x.translate(px + ox, py + oy); x.rotate(a); x.globalAlpha = 0.04 + rnd(i, 7) * 0.06; x.fillStyle = li ? "#fff" : "#000";
        x.beginPath(); x.ellipse(0, 0, l, w, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
    }
    return brush;
  }
  function strokes(ctx, W, H, a) {
    var t = brushTex(), pat = ctx.createPattern(t, "repeat"); if (!pat) return;
    var k = Math.max(1, H / 540); try { pat.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); } catch (e) {}
    ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = "soft-light"; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // the painted sky (animated-film backdrop): warm gradient (blue → peach at the horizon), hazy layered mountains, big soft
  // cumulus clouds, a warm glow, light brush strokes. Deterministic (same picture every frame = preview == export).
  function cloud(ctx, cx, cy, r, night) {
    var parts = [[0, 0, 1], [-0.9, 0.25, 0.72], [0.95, 0.22, 0.78], [-0.45, -0.45, 0.75], [0.4, -0.55, 0.8], [1.6, 0.45, 0.5], [-1.6, 0.45, 0.5], [0.05, 0.4, 0.85]];
    parts.forEach(function (q) { var x = cx + q[0] * r, y = cy + q[1] * r, rr = q[2] * r, g = ctx.createRadialGradient(x - rr * 0.25, y - rr * 0.35, rr * 0.1, x, y, rr);
      g.addColorStop(0, night ? "rgba(210,205,255,0.5)" : "rgba(255,255,255,0.97)"); g.addColorStop(0.65, night ? "rgba(170,165,230,0.35)" : "rgba(255,244,236,0.9)"); g.addColorStop(1, night ? "rgba(150,140,220,0)" : "rgba(255,226,210,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill(); });
    // a warm shaded underside
    var u = ctx.createLinearGradient(0, cy, 0, cy + r * 0.9); u.addColorStop(0, "rgba(255,190,150,0)"); u.addColorStop(1, night ? "rgba(90,70,140,0.25)" : "rgba(255,170,140,0.28)");
    ctx.fillStyle = u; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.45, r * 1.9, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  }
  function range(ctx, W, H, base, amp, col, snow, seed) {
    ctx.beginPath(); ctx.moveTo(0, H); var n = 9, pts = [];
    for (var i = 0; i <= n; i++) pts.push([i / n * W, base - amp * (0.35 + 0.65 * rnd(i, seed)) * (i % 2 ? 1 : 0.55)]);
    ctx.lineTo(0, pts[0][1]); for (i = 1; i <= n; i++) { var p = pts[i - 1], q = pts[i]; ctx.quadraticCurveTo(p[0] + (q[0] - p[0]) * 0.5, Math.min(p[1], q[1]) - amp * 0.08, q[0], q[1]); }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    if (snow) { ctx.save(); ctx.clip(); var g = ctx.createLinearGradient(0, base - amp, 0, base - amp * 0.55); g.addColorStop(0, "rgba(255,250,245,0.85)"); g.addColorStop(1, "rgba(255,250,245,0)"); ctx.fillStyle = g; ctx.fillRect(0, base - amp * 1.1, W, amp * 0.6); ctx.restore(); }
  }
  function paintSky(ctx, W, H, st, op, night) {
    ctx.save(); ctx.globalAlpha = op;
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    if (night) { g.addColorStop(0, "#1b1d4a"); g.addColorStop(0.6, "#4a3f7a"); g.addColorStop(1, "#b27a8f"); }
    else { g.addColorStop(0, mix(st[0], "#3f86e0", 0.55)); g.addColorStop(0.45, mix(st[1], "#8cc4f5", 0.55)); g.addColorStop(0.78, "#ffdcb8"); g.addColorStop(1, "#ffbf8a"); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // warm sun glow near the horizon
    var sg = ctx.createRadialGradient(W * 0.72, H * 0.5, 0, W * 0.72, H * 0.5, H * 0.6); sg.addColorStop(0, night ? "rgba(255,220,200,0.12)" : "rgba(255,214,140,0.62)"); sg.addColorStop(1, "rgba(255,236,190,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    // a soft painted sun (the project sky with its sun is not drawn over the painted sky)
    if (!night) { var sx = W * 0.78, sy = H * 0.14, sr = H * 0.055, su = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 4); su.addColorStop(0, "rgba(255,250,225,1)"); su.addColorStop(0.24, "rgba(255,244,205,0.95)"); su.addColorStop(0.3, "rgba(255,230,170,0.45)"); su.addColorStop(1, "rgba(255,220,160,0)"); ctx.fillStyle = su; ctx.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8); }
    else { ctx.fillStyle = "rgba(255,250,230,0.9)"; ctx.beginPath(); ctx.arc(W * 0.8, H * 0.13, H * 0.04, 0, 6.2832); ctx.fill(); }
    for (var i = 0; i < 5; i++) cloud(ctx, (0.06 + i * 0.2 + rnd(i, 21) * 0.06) * W, (0.08 + rnd(i, 22) * 0.12) * H, H * (0.035 + rnd(i, 23) * 0.03), night);
    // distant hazy mountains (behind the 3D set; its sky is see-through)
    range(ctx, W, H, H * 0.56, H * 0.24, night ? "rgba(70,70,130,0.85)" : "rgba(150,170,210,0.9)", !night, 31);
    range(ctx, W, H, H * 0.58, H * 0.15, night ? "rgba(50,55,100,0.9)" : "rgba(120,150,170,0.92)", false, 37);
    var hz = ctx.createLinearGradient(0, H * 0.4, 0, H * 0.6); hz.addColorStop(0, "rgba(255,225,200,0)"); hz.addColorStop(1, night ? "rgba(140,110,160,0.35)" : "rgba(255,220,190,0.3)");
    ctx.fillStyle = hz; ctx.fillRect(0, H * 0.4, W, H * 0.25);
    strokes(ctx, W, H, 0.07);
    ctx.restore();
    if (!night && window.MM128.t8 != null) leaves(ctx, W, H, window.MM128.t8, false);
  }
  // the painted filter on a rendered 3D set (cached with the set): softer edges, richer colour, warm haze, brush strokes
  var tmp = null;
  function paintSet(cv, night) {
    var w = cv.width, h = cv.height, x = cv.getContext("2d");
    if (!tmp) tmp = document.createElement("canvas");
    if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; }
    var tx = tmp.getContext("2d"); tx.clearRect(0, 0, w, h); tx.drawImage(cv, 0, 0);
    x.clearRect(0, 0, w, h);
    var hasF = typeof x.filter === "string";
    if (hasF) x.filter = "blur(" + Math.max(1.2, h * K.setBlur).toFixed(2) + "px) saturate(1.2) contrast(0.92) brightness(1.05)"; // v128 WIP 3: soft focus (depth of field feel)
    x.drawImage(tmp, 0, 0); if (hasF) x.filter = "none";
    if (!hasF) { x.save(); x.globalAlpha = 0.35; x.globalCompositeOperation = "source-atop"; x.drawImage(tmp, 0, 0); x.restore(); }
    x.save(); x.globalCompositeOperation = "source-atop";
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, night ? "rgba(120,110,200,0.16)" : "rgba(255,230,190,0.18)"); g.addColorStop(0.55, "rgba(255,240,220,0.05)"); g.addColorStop(1, night ? "rgba(40,30,80,0.10)" : "rgba(255,200,150,0.08)");
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
    x.save(); x.globalCompositeOperation = "source-atop"; strokes(x, w, h, 0.1); x.restore();
  }
  // v128 WIP 3: a few flying leaves drifting across the frame (deterministic in t: preview = export). far = small + soft
  // (behind the people, drawn with the sky), near = bigger, blurred (in front of the people). Cheap: ~14 small paths.
  function leaves(ctx, W, H, t, near) {
    var n = near ? 4 : K.leaves - 4, u = H / 540; ctx.save();
    for (var i = 0; i < n; i++) { var k = i + (near ? 50 : 0), sp = 0.035 + rnd(k, 1) * 0.04, ph = rnd(k, 2);
      var f = (ph + t * sp) % 1, x = ((rnd(k, 3) + f * 0.9) % 1.1 - 0.05) * W, y = (0.05 + rnd(k, 4) * (near ? 0.8 : 0.55)) * H + Math.sin(t * (0.8 + rnd(k, 5)) + k) * 18 * u + f * H * 0.12;
      var sz = (near ? 9 + rnd(k, 6) * 7 : 3.2 + rnd(k, 6) * 3) * u, a = t * (1 + rnd(k, 7) * 2) + k, fl = Math.cos(t * (2 + rnd(k, 8) * 2) + k);
      var col = ["#e8b13a", "#f0c94e", "#c9d65a", "#e98a3a", "#9fc94a"][k % 5];
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(1, 0.35 + 0.65 * Math.abs(fl)); ctx.globalAlpha = near ? 0.85 : 0.75;
      if (near && typeof ctx.filter === "string") ctx.filter = "blur(" + (1.6 * u).toFixed(1) + "px)";
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.55, sz, 0); ctx.quadraticCurveTo(0, sz * 0.55, -sz, 0); ctx.fill();
      ctx.strokeStyle = "rgba(120,80,20,0.45)"; ctx.lineWidth = Math.max(0.5, sz * 0.06); ctx.beginPath(); ctx.moveTo(-sz * 0.9, 0); ctx.lineTo(sz * 0.8, 0); ctx.stroke();
      ctx.restore(); }
    ctx.restore();
  }
  // the radial soft contact shadow (ambient-occlusion feel) under each person
  var blob = null;
  function blobTex() {
    if (blob) return blob;
    blob = document.createElement("canvas"); blob.width = blob.height = 128; var x = blob.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(40,25,20,1)"); g.addColorStop(0.45, "rgba(40,25,20,0.55)"); g.addColorStop(1, "rgba(40,25,20,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return blob;
  }
  // the project sky (HSskyBack, drawn after HS3D.bg) must not paint over the painted sky of the same frame
  function skipSky(t) { return on() && window.MM128.painted === t && !!(window.HS3D && window.HS3D.ready && window.HS3D.ready()); }
  // v128: the cartoon eye for 2D-drawn characters (animals): white, warm iris, big pupil, two highlights, soft rosy cheek.
  // Drawn in the animal's own units (x, y = eye centre, r = eye radius; bx, by, br = cheek), k = blink (1 open)
  function eye2d(c, x, y, r, k, bx, by, br) {
    k = k == null ? 1 : k;
    var g = c.createRadialGradient(bx, by, 0, bx, by, br * 0.45); g.addColorStop(0, "rgba(255,110,130,0.45)"); g.addColorStop(1, "rgba(255,110,130,0)");
    c.fillStyle = g; c.beginPath(); c.ellipse(bx, by, br * 0.45, br * 0.3, 0, 0, 6.2832); c.fill();
    if (k < 0.5) { c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * 0.6, x + r, y); c.lineWidth = r * 0.25; c.strokeStyle = "#1a1210"; c.stroke(); return; }
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, r, r * 1.12, 0, 0, 6.2832); c.fill();
    c.lineWidth = r * 0.12; c.strokeStyle = "rgba(40,25,20,0.55)"; c.stroke();
    var ig = c.createRadialGradient(x + r * 0.15, y + r * 0.1, r * 0.1, x + r * 0.15, y + r * 0.1, r * 0.75); ig.addColorStop(0, "#b8743c"); ig.addColorStop(1, "#4a2614");
    c.fillStyle = ig; c.beginPath(); c.ellipse(x + r * 0.15, y + r * 0.1, r * 0.72, r * 0.8, 0, 0, 6.2832); c.fill();
    c.fillStyle = "#0b0706"; c.beginPath(); c.ellipse(x + r * 0.17, y + r * 0.12, r * 0.42, r * 0.48, 0, 0, 6.2832); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x + r * 0.38, y - r * 0.22, r * 0.24, r * 0.24, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(x - r * 0.05, y + r * 0.42, r * 0.11, r * 0.11, 0, 0, 6.2832); c.fill();
  }
  window.MM128 = { K: K, skirtTex: skirtTex, on: on, eye2d: eye2d, skipSky: skipSky, painted: null, headFor: headFor, paintSky: paintSky, leaves: leaves, paintSet: paintSet, blobTex: blobTex, hexA: hexA };
})();
