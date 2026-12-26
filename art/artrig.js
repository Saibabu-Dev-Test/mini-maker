/* Mini Maker Art Rig (owner 2026-12-26: "teda rakunda undali, 3D studio laga rigging chesi walk, run every step cheyyochu,
   side layers lo which part is which layer chupinchali").
   One finished picture is CUT into part layers (same pixels, no new art => the look never drifts), each part hangs on a bone
   (body > head > braid, body > upper arm > forearm, legs), and clips are KEYFRAMES of bone angles / offsets, so walk, run and
   every step can be edited key by key. window.MMRIG.load(id) -> rig; MMRIG.draw(ctx, rig, x, yFeet, height, pose, opt);
   MMRIG.pose(clip, t) -> pose (interpolated keys); MMRIG.CLIPS = editable key lists. */
(function () {
  "use strict";
  var base = (document.currentScript && document.currentScript.src || "").replace(/[^/]*$/, "");
  var RIGS = {};
  function load(id, cb) {
    if (RIGS[id]) { cb && RIGS[id].ok && cb(RIGS[id]); return RIGS[id]; }
    var R = RIGS[id] = { id: id, ok: false, img: {} }, dir = (window.MMRIG_BASE || base) + id + "/";
    fetch(dir + "rig.json").then(function (r) { return r.json(); }).then(function (j) {
      for (var k in j) R[k] = j[k];
      var n = 0, keys = Object.keys(j.layers);
      keys.forEach(function (k) { var I = new Image(); I.onload = function () { if (++n === keys.length) { R.ok = true; cb && cb(R); } }; I.src = dir + k + ".png"; R.img[k] = I; });
    });
    return R;
  }
  // ---- keyframe clips: angles in degrees, offsets in picture pixels. Every key is one "step" the owner can edit.
  var CLIPS = {
    idle: { len: 4, loop: 1, keys: [
      { t: 0, p: { head: { r: 0 }, armUL: { r: 0 }, armUR: { r: 0 }, braid: { r: 0 } } },
      { t: 2, p: { head: { r: 1.5 }, armUL: { r: 1 }, armUR: { r: -1 }, braid: { r: 1.5 } } },
      { t: 4, p: { head: { r: 0 }, armUL: { r: 0 }, armUR: { r: 0 }, braid: { r: 0 } } } ] },
    walk: { len: 1.0, loop: 1, keys: [
      { t: 0.00, name: "L contact", p: { body: { y: 4, sway: -1 }, head: { r: -1.5 }, braid: { r: 2 }, armUL: { r: -4 }, armLL: { r: -4 }, armUR: { r: 4 }, armLR: { r: 4 }, thighL: { y: 0 }, thighR: { y: -4 } } },
      { t: 0.25, name: "R passing", p: { body: { y: -3, sway: 0 }, head: { r: 0 }, braid: { r: 0 }, armUL: { r: 0 }, armLL: { r: -3 }, armUR: { r: 0 }, armLR: { r: 3 }, thighL: { y: 0 }, thighR: { y: -16 } } },
      { t: 0.50, name: "R contact", p: { body: { y: 4, sway: 1 }, head: { r: 1.5 }, braid: { r: -2 }, armUL: { r: 3 }, armLL: { r: -2 }, armUR: { r: -3 }, armLR: { r: 2 }, thighL: { y: -4 }, thighR: { y: 0 } } },
      { t: 0.75, name: "L passing", p: { body: { y: -3, sway: 0 }, head: { r: 0 }, braid: { r: 0 }, armUL: { r: 0 }, armLL: { r: -3 }, armUR: { r: 0 }, armLR: { r: 3 }, thighL: { y: -16 }, thighR: { y: 0 } } },
      { t: 1.00, name: "L contact", p: { body: { y: 4, sway: -1 }, head: { r: -1.5 }, braid: { r: 2 }, armUL: { r: -4 }, armLL: { r: -4 }, armUR: { r: 4 }, armLR: { r: 4 }, thighL: { y: 0 }, thighR: { y: -4 } } } ] },
    slap: { len: 1.2, loop: 0, keys: [
      { t: 0.00, name: "Rest", p: {} },
      { t: 0.40, name: "Wind up", p: { body: { r: 2 }, head: { r: 3 }, armUR: { r: -125 }, armLR: { r: -35 }, handR: { r: -15 } } },
      { t: 0.55, name: "Slap", p: { body: { r: -3, sway: -1.5 }, head: { r: -2 }, armUR: { r: -70 }, armLR: { r: 45 }, handR: { r: 25 } } },
      { t: 0.75, name: "Follow", p: { body: { r: -2 }, armUR: { r: -40 }, armLR: { r: 50 }, handR: { r: 15 } } },
      { t: 1.20, name: "Rest", p: {} } ] },
    run: { len: 0.6, loop: 1, keys: [
      { t: 0.00, name: "L push", p: { body: { y: 6, sway: -2, r: 0 }, head: { r: -2 }, braid: { r: 5 }, armUL: { r: -6 }, armLL: { r: -30 }, armUR: { r: 4 }, armLR: { r: 24 }, thighL: { y: 0 }, thighR: { y: -22 } } },
      { t: 0.15, name: "Flight", p: { body: { y: -14, sway: 0 }, head: { r: 0 }, braid: { r: -4 }, armUL: { r: -5 }, armLL: { r: -27 }, armUR: { r: 5 }, armLR: { r: 27 }, thighL: { y: -14 }, thighR: { y: -14 } } },
      { t: 0.30, name: "R push", p: { body: { y: 6, sway: 2 }, head: { r: 2 }, braid: { r: -5 }, armUL: { r: -4 }, armLL: { r: -24 }, armUR: { r: 6 }, armLR: { r: 30 }, thighL: { y: -22 }, thighR: { y: 0 } } },
      { t: 0.45, name: "Flight", p: { body: { y: -14, sway: 0 }, head: { r: 0 }, braid: { r: 4 }, armUL: { r: -5 }, armLL: { r: -27 }, armUR: { r: 5 }, armLR: { r: 27 }, thighL: { y: -14 }, thighR: { y: -14 } } },
      { t: 0.60, name: "L push", p: { body: { y: 6, sway: -2 }, head: { r: -2 }, braid: { r: 5 }, armUL: { r: -6 }, armLL: { r: -30 }, armUR: { r: 4 }, armLR: { r: 24 }, thighL: { y: 0 }, thighR: { y: -22 } } } ] }
  };
  function ease(f) { return f * f * (3 - 2 * f); }
  function pose(clip, t) {
    var C = typeof clip === "string" ? CLIPS[clip] : clip; if (!C) return {};
    var tt = C.loop ? ((t % C.len) + C.len) % C.len : Math.min(t, C.len), K = C.keys, i = 0;
    while (i < K.length - 2 && K[i + 1].t <= tt) i++;
    var a = K[i], b = K[i + 1] || a, f = b.t > a.t ? ease((tt - a.t) / (b.t - a.t)) : 0, out = {};
    [a.p, b.p].forEach(function (p) { for (var bn in p) out[bn] = out[bn] || {}; });
    for (var bn in out) { var A = a.p[bn] || {}, B = b.p[bn] || {}, o = {}; ["r", "x", "y", "sway"].forEach(function (q) { var va = A[q] || 0, vb = B[q] || 0; if (va || vb) o[q] = va + (vb - va) * f; }); out[bn] = o; }
    return out;
  }
  function chain(R, bn) { var c = []; while (bn) { c.unshift(bn); bn = R.bones[bn] && R.bones[bn].parent; } return c; }
  function draw(ctx, R, x, yF, hgt, P, o) {
    if (!R || !R.ok) return false; P = P || {}; o = o || {};
    var top = 140, k = hgt / (R.feet - top), dir = o.dir < 0 ? -1 : 1;
    ctx.save(); ctx.translate(x, yF); ctx.scale(dir * k, k); ctx.translate(-R.cx, -R.feet);
    R.order.forEach(function (ln) {
      if (o.hide && o.hide[ln]) return;
      var L = R.layers[ln], I = R.img[ln]; ctx.save();
      chain(R, ln).forEach(function (bn) {
        var B = R.bones[bn], q = P[bn] || {}; ctx.translate(q.x || 0, q.y || 0);
        if (q.r) { ctx.translate(B.p[0], B.p[1]); ctx.rotate(q.r * Math.PI / 180); ctx.translate(-B.p[0], -B.p[1]); }
      });
      if (ln === "body") { // skirt sways below the waist, the hem most
        var wy = R.bones.body.p[1] - L[1], sw = (P.body && P.body.sway) || 0, st = 6;
        ctx.drawImage(I, 0, 0, L[2], wy, L[0], L[1], L[2], wy);
        for (var y = wy; y < L[3]; y += st) { var f = Math.pow((y - wy) / (L[3] - wy), 1.5); ctx.drawImage(I, 0, y, L[2], st + 1, L[0] + sw * 12 * f, L[1] + y, L[2], st + 1); }
      } else ctx.drawImage(I, L[0], L[1]);
      ctx.restore();
      if (o.sel === ln) { // highlight the picked layer
        ctx.save(); chain(R, ln).forEach(function (bn) { var B = R.bones[bn], q = P[bn] || {}; ctx.translate(q.x || 0, q.y || 0); if (q.r) { ctx.translate(B.p[0], B.p[1]); ctx.rotate(q.r * Math.PI / 180); ctx.translate(-B.p[0], -B.p[1]); } });
        ctx.strokeStyle = "#ff3d7f"; ctx.lineWidth = 4 / k; ctx.setLineDash([10 / k, 6 / k]); ctx.strokeRect(L[0], L[1], L[2], L[3]);
        var B = R.bones[ln]; ctx.setLineDash([]); ctx.fillStyle = "#ff3d7f"; ctx.beginPath(); ctx.arc(B.p[0], B.p[1], 7 / k, 0, 7); ctx.fill(); ctx.restore();
      }
    });
    ctx.restore(); return true;
  }
  // where a bone's pivot is on the canvas, and the turn of its parents (for the move / rotate gizmo)
  function pivot(R, x, yF, hgt, P, bn, o) {
    o = o || {}; var k = hgt / (R.feet - 140), dir = o.dir < 0 ? -1 : 1, m = new DOMMatrix();
    m.translateSelf(x, yF); m.scaleSelf(dir * k, k); m.translateSelf(-R.cx, -R.feet);
    var c = chain(R, bn), par = 0;
    c.forEach(function (b, i) { var B = R.bones[b], q = P[b] || {}; m.translateSelf(q.x || 0, q.y || 0);
      if (i < c.length - 1) { if (q.r) { m.translateSelf(B.p[0], B.p[1]); m.rotateSelf(q.r); m.translateSelf(-B.p[0], -B.p[1]); } par += q.r || 0; } });
    var B = R.bones[bn], pt = m.transformPoint(new DOMPoint(B.p[0], B.p[1]));
    return { x: pt.x, y: pt.y, k: k, parent: par, r: (P[bn] && P[bn].r) || 0 };
  }
  window.MMRIG = { pivot: pivot, load: load, draw: draw, pose: pose, CLIPS: CLIPS, RIGS: RIGS };
})();
