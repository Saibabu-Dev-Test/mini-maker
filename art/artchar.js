/* Mini Maker "Art characters" (owner 2026-12-25: "exact reference animated characters laga 100% undali, mobile ki alternate way").
   A character is ONE finished film-style picture (made once by Hark, shipped as a PNG: no AI runs in the app, no limits) that
   is animated as a 2D puppet on the canvas: the head bobs / tilts on the neck, the chest breathes, the long skirt sways and
   swings when walking, the eyes blink (lids painted in the skin colour + lash line) and the mouth opens for speech (lip-sync
   amount 0..1). Deterministic in t (preview == export), light on a phone (a few drawImage calls a frame).
   window.MMART.draw(ctx, id, x, yFeet, height, t, { talk: 0..1, walk: 0|1, dir: 1|-1, emo }) */
(function () {
  "use strict";
  var base = (document.currentScript && document.currentScript.src || "").replace(/[^/]*$/, "");
  var CH = {
    meera: { src: "meera.png", w: 688, h: 1505, top: 140, feet: 1405, cx: 348, neckY: 392, waistY: 600,
      eyes: [[313, 265, 18, 11.5], [385, 264, 18, 11.5]], mouth: [348, 318, 23, 6], skin: [230, 157, 116], lid: [196, 120, 90], lash: "#2a140c", lip: "#5a1d1a",
      name: "Meera", te: "మీరా", look: "white puffy-sleeve blouse, teal patchwork skirt, side braid, jhumkas" }
  };
  var IMG = {};
  function img(id) { var c = CH[id]; if (!c) return null; var I = IMG[id]; if (!I) { I = IMG[id] = new Image(); I.src = (window.MMART_BASE || base) + c.src; } return I.complete && I.naturalWidth ? I : null; }
  function rgb(a, k) { return "rgb(" + a.map(function (v) { return Math.round(v * (k || 1)); }).join(",") + ")"; }
  function nz(x) { var i = Math.floor(x), f = x - i, a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin((i + 1) * 12.9898) * 43758.5453; a -= Math.floor(a); b -= Math.floor(b); f = f * f * (3 - 2 * f); return a + (b - a) * f; }
  function draw(ctx, id, x, yF, hgt, t, o) {
    var c = CH[id], I = img(id); if (!c || !I) return false; o = o || {};
    var k = hgt / (c.feet - c.top), dir = o.dir < 0 ? -1 : 1, walk = o.walk ? 1 : 0, talk = Math.max(0, Math.min(1, o.talk || 0));
    var br = Math.sin(t * 2.1), sw = Math.sin(t * 1.3) * 0.6 + (walk ? Math.sin(t * 7.2) * 1.6 : 0), bob = walk ? Math.abs(Math.sin(t * 7.2)) * 6 : 0;
    var tilt = (Math.sin(t * 0.9) * 0.025 + (nz(t * 0.4 + 3) - 0.5) * 0.03 + talk * Math.sin(t * 5) * 0.015);
    ctx.save(); ctx.translate(x, yF - bob * k); ctx.scale(dir * k, k); ctx.translate(-c.cx, -c.feet);
    // skirt: horizontal strips, the hem swings most
    var H = c.h, wy = c.waistY, st = 6;
    for (var y = wy; y < H; y += st) { var f = Math.pow((y - wy) / (H - wy), 1.6), dx = sw * 14 * f; ctx.drawImage(I, 0, y, c.w, st + 1, dx, y, c.w, st + 1); }
    // torso (breathing: a tiny swell about the waist)
    var s = 1 + br * 0.006; ctx.save(); ctx.translate(c.cx, wy); ctx.scale(s, 1 + br * 0.008); ctx.translate(-c.cx, -wy); ctx.drawImage(I, 0, c.neckY - 20, c.w, wy - c.neckY + 22, 0, c.neckY - 20, c.w, wy - c.neckY + 22); ctx.restore();
    // head + hair on the neck
    ctx.save(); ctx.translate(c.cx, c.neckY); ctx.rotate(tilt); ctx.translate(-c.cx, -c.neckY + br * 0.8);
    ctx.drawImage(I, 0, 0, c.w, c.neckY, 0, 0, c.w, c.neckY);
    // blink: every 2.6-4.4 s, ~0.16 s
    var per = 2.6 + nz(Math.floor(t / 3) + 7) * 1.8, ph = (t % per) / per, bl = ph > 0.955 ? Math.sin((ph - 0.955) / 0.045 * Math.PI) : 0;
    if (o.emo === "Happy") bl = Math.max(bl, 0.25);
    if (bl > 0.02) c.eyes.forEach(function (e) {
      var ex = e[0], ey = e[1], rx = e[2], ry = e[3], yl = ey - ry + bl * ry * 2.05;
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx * 1.06, ry * 1.1, 0, 0, Math.PI * 2); ctx.clip();
      var g = ctx.createLinearGradient(0, ey - ry, 0, yl); g.addColorStop(0, rgb(c.lid, 0.9)); g.addColorStop(0.7, rgb(c.lid)); g.addColorStop(1, rgb(c.skin, 0.93)); ctx.fillStyle = g; ctx.fillRect(ex - rx * 1.2, ey - ry * 1.3, rx * 2.4, yl - (ey - ry * 1.3)); ctx.restore();
      ctx.beginPath(); ctx.moveTo(ex - rx * 1.05, yl - (1 - bl) * 2); ctx.quadraticCurveTo(ex, yl + ry * 0.35 * bl, ex + rx * 1.1, yl - (1 - bl) * 3); ctx.lineWidth = 2.6; ctx.strokeStyle = c.lash; ctx.lineCap = "round"; ctx.stroke();
    });
    // mouth: an opening for speech
    if (talk > 0.04) { var m = c.mouth, mh = m[3] + talk * 9; ctx.save(); ctx.beginPath(); ctx.ellipse(m[0], m[1] + mh * 0.35, m[2] * (0.62 - talk * 0.1), mh * 0.62, 0, 0, Math.PI * 2); ctx.fillStyle = c.lip; ctx.fill(); ctx.clip();
      ctx.fillStyle = "#f4eee8"; ctx.fillRect(m[0] - m[2], m[1] + mh * 0.35 - mh * 0.62, m[2] * 2, mh * 0.28); ctx.fillStyle = "rgba(220,90,90,0.8)"; ctx.beginPath(); ctx.ellipse(m[0], m[1] + mh * 0.85, m[2] * 0.35, mh * 0.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    ctx.restore(); ctx.restore(); return true;
  }
  window.MMART = { CH: CH, draw: draw, img: img, ready: function (id) { return !!img(id); } };
})();
