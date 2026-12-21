/* Mini Maker v121 (window.MM121) · owner 2026-12-21 with his dance clip: "everything exactly match avvali"
   Two leg mismatches left after v120 (t54 on his clip, torso-length units / degrees, median of every 0.25 s):
   1 HIP JOINT SPACING: the animation's hip joints sat 0.47 torso apart, hers 0.37. The rig took the hip width from the 3D
     pose read (which reads the hips wide: 0.445 on the picture) through v117's shape. Now her own hip width comes from her
     PICTURE: per frame hip-to-hip ÷ torso on the picture, divided by how much the turn of her hips / lean of her torso
     shortens each line on the picture (from the 3D read) = her true ratio; the rig's two thigh joints are moved toward
     each other (only sideways) until the rig's own ratio is the same. The trousers' top keeps its v120 place and width (the leg tube's centre near the hoodie hem is pushed back out by
     what the joint moved in, mid-thigh down follows her leg), so the trouser widths stay v120's.
   2 KNEE BEND: the animation's knees read 21-22° (hers 16-17°). Cause: v118's lift keeps each bone's full 3D length and
     puts whatever the picture does not show into depth, with the sign of the 3D read; a phone filming from chest height
     shows her legs a little short, so thigh and shin got depth of opposite signs = a knee pushed toward the camera
     (3D knee bend median 55° while the picture shows 11°). The 3D camera (above the legs, perspective) then shows part of
     that depth bend as a bend on the picture. Now the knee's depth sits on the straight line from the hip to the ankle
     (thigh and shin share one depth slope): the bend she shows on the picture is kept exactly, only the bend invented in
     depth is taken out (ST.kneeKeep of it kept); hips, ankles and feet stay where they were (no foot slide, no ankle bend). The picture directions of every bone stay v118's (pose for pose).
   Pure data at reading time (preview == export). */
(function () {
  "use strict";
  var ST = { on: true, hips: 1, hipLim: [0.6, 1.15], topOut: 1, topLo: 0.5, knee: 1, kneeKeep: 0, shin: [0.64, 0.35, 0.75] };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function med(a) { var s = a.filter(function (v) { return isFinite(v); }).sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : NaN; }
  var stat = { hips: null, knee: null, err: null, pre: null };
  var IX = { lS: 3, rS: 4, lH: 9, rH: 10, lK: 11, rK: 12, lA: 13, rA: 14, lT: 15, rT: 16 }; // MMV2A.KEYS order

  /* ================= 1. her hip width from the picture ================= */
  function hipsRead(c, raw, aspect) {
    var M = c && c.mocap; if (!M || !M.d || !raw || !raw.f) return null;
    var asp = aspect > 0 ? aspect : 16 / 9, pic = [], fh = [], ft = [], i, j;
    for (i = raw.first; i <= raw.last; i++) { var p = raw.f[i], m = p && p.img; if (!m || !m[11] || !m[12] || !m[23] || !m[24]) continue;
      var vis = [11, 12, 23, 24].every(function (k) { return m[k].visibility == null || +m[k].visibility > 0.5; }); if (!vis) continue;
      var sx = (+m[11].x + +m[12].x) / 2 * asp, sy = (+m[11].y + +m[12].y) / 2, hx = (+m[23].x + +m[24].x) / 2 * asp, hy = (+m[23].y + +m[24].y) / 2, tl = Math.hypot(sx - hx, sy - hy);
      if (tl > 0.02) pic.push(Math.abs(+m[23].x - +m[24].x) * asp / tl); }
    var d = M.d, P = function (jj, k) { var o = (jj * 17 + k) * 3; return [+d[o] || 0, +d[o + 1] || 0, +d[o + 2] || 0]; };
    for (j = 0; j < M.n; j++) { var hl = P(j, IX.lH), hr = P(j, IX.rH), sl = P(j, IX.lS), sr = P(j, IX.rS);
      var h3 = Math.hypot(hl[0] - hr[0], hl[1] - hr[1], hl[2] - hr[2]), h2 = Math.abs(hl[0] - hr[0]);
      var sm = [(sl[0] + sr[0]) / 2, (sl[1] + sr[1]) / 2, (sl[2] + sr[2]) / 2], hm = [(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2, (hl[2] + hr[2]) / 2];
      var t3 = Math.hypot(sm[0] - hm[0], sm[1] - hm[1], sm[2] - hm[2]), t2 = Math.hypot(sm[0] - hm[0], sm[1] - hm[1]);
      if (h3 > 1e-3 && t3 > 1e-3) { fh.push(h2 / h3); ft.push(t2 / t3); } }
    var pr = med(pic), a = med(fh), b = med(ft); if (!(pr > 0) || !(a > 0.3) || !(b > 0.3)) return null;
    return { pic: r3(pr), foreHip: r3(a), foreTorso: r3(b), ratio: r3(pr * b / a) }; // her hip spacing ÷ torso length, as if seen square on
  }
  // 3D: after v117's shape, the two thigh joints move sideways toward their middle until the rig's ratio is hers
  function pre3d(it, c) {
    if (!it || !it.bones || !it.restPos || !it.bindW) return;
    shinR(it, ST.on && ST.knee && c && c.mocap && c.mocap.v121k ? ST.shin : null);
    var R = ST.on && ST.hips && c && c.mocap && c.v121 && c.v121.hips && c.v121.hips.ratio; if (!(R > 0)) { it.v121k = null; topOut(it, 0); return; }
    var bl = it.bones.thigh_l, br = it.bones.thigh_r, rl = it.restPos.thigh_l, rr = it.restPos.thigh_r, BW = it.bindW;
    if (!bl || !br || !rl || !rr || !BW.thigh_l || !BW.thigh_r || !BW.upperarm_l || !BW.upperarm_r) return;
    var dx = rl.x - rr.x, dy = rl.y - rr.y, dz = rl.z - rr.z, dl = Math.hypot(dx, dy, dz); if (!(dl > 1e-6)) return; dx /= dl; dy /= dl; dz /= dl;
    var cx = (bl.position.x + br.position.x) / 2, cy = (bl.position.y + br.position.y) / 2, cz = (bl.position.z + br.position.z) / 2;
    var lat = (bl.position.x - cx) * dx + (bl.position.y - cy) * dy + (bl.position.z - cz) * dz; if (!(Math.abs(lat) > 1e-6)) return;
    var scl = Math.abs(lat) * 2 / dl; // the lateral spacing now (after v117 / body shape) ÷ the rest spacing
    var tor = Math.hypot((BW.upperarm_l.x + BW.upperarm_r.x) / 2 - (BW.thigh_l.x + BW.thigh_r.x) / 2, (BW.upperarm_l.y + BW.upperarm_r.y) / 2 - (BW.thigh_l.y + BW.thigh_r.y) / 2, (BW.upperarm_l.z + BW.upperarm_r.z) / 2 - (BW.thigh_l.z + BW.thigh_r.z) / 2);
    var rig = BW.thigh_l.distanceTo(BW.thigh_r) * scl / Math.max(1e-6, tor); if (!(rig > 0)) return;
    var k = clamp(R / rig, ST.hipLim[0], ST.hipLim[1]), sh = lat * (1 - k);
    bl.position.x -= dx * sh; bl.position.y -= dy * sh; bl.position.z -= dz * sh; br.position.x += dx * sh; br.position.y += dy * sh; br.position.z += dz * sh;
    topOut(it, (1 / k - 1) * ST.topOut);
    it.v121k = { rig: r3(rig), want: R, k: r3(k) }; stat.pre = it.v121k;
  }
  // the trousers' top (toward the hoodie hem) stays out where it was: the leg tube's centre is pushed out by what the joint
  // moved in, fading from ST.topLo of the thigh (mid-thigh follows her leg) to the top (mm3d shader uLeg4.z / w)
  // a straight knee (no bend in depth) shows the lower trouser leg square on: v120's radius was set on knees bent 55° in
  // depth, so below the knee the tube is ST.shin[0] of it (fading back to 1 from f = shin[1] to shin[2]), same width as v120 showed
  function shinR(it, S) { (it.mats && it.mats.body || []).forEach(function (m) { var U = m.userData && m.userData.U; if (U && U.uLeg5) { if (S && U.v118) U.uLeg5.value.set(S[0], S[1], S[2], 0); else U.uLeg5.value.set(1, 0, 1, 0); } }); }
  function topOut(it, z) { (it.mats && it.mats.body || []).forEach(function (m) { var U = m.userData && m.userData.U; if (U && U.uLeg4 && U.v118) { U.uLeg4.value.z = z; U.uLeg4.value.w = ST.topLo; } }); }

  /* ================= 2. knees: no bend invented in depth ================= */
  function kneeFix(c) {
    var M = c && c.mocap; if (!ST.on || !ST.knee || !M || !M.d || M.v121k || !(M.n > 0)) return null;
    var d = M.d, n = M.n, kk = ST.kneeKeep, b0 = [], b1 = [];
    var G = function (jj, k) { var o = (jj * 17 + k) * 3; return [+d[o] || 0, +d[o + 1] || 0, +d[o + 2] || 0]; };
    var bend = function (h, k, a) { var u = [h[0] - k[0], h[1] - k[1], h[2] - k[2]], v = [a[0] - k[0], a[1] - k[1], a[2] - k[2]], cs = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2])) || 1); return 180 - Math.acos(clamp(cs, -1, 1)) * 180 / Math.PI; };
    var out = d.slice();
    for (var j = 0; j < n; j++) [["lH", "lK", "lA"], ["rH", "rK", "rA"]].forEach(function (s) {
      var H = G(j, IX[s[0]]), K = G(j, IX[s[1]]), A = G(j, IX[s[2]]);
      var tx = K[0] - H[0], ty = K[1] - H[1], tz = K[2] - H[2], sx = A[0] - K[0], sy = A[1] - K[1], sz = A[2] - K[2];
      var tp = Math.hypot(tx, ty), sp = Math.hypot(sx, sy); if (!(tp > 1e-4) || !(sp > 1e-4)) return;
      b0.push(bend(H, K, A));
      // the knee's depth on the straight line hip → ankle (by picture length), the hip and ankle stay where they are
      var zk = H[2] + (A[2] - H[2]) * tp / (tp + sp), nz = zk + (K[2] - zk) * kk, dz = nz - K[2];
      var ok = (j * 17 + IX[s[1]]) * 3 + 2; out[ok] = r3((+d[ok] || 0) + dz);
      b1.push(bend(H, [K[0], K[1], K[2] + dz], A));
    });
    M.d = out; M.v121k = 1;
    return { bend3dBefore: r3(med(b0)), bend3dAfter: r3(med(b1)) };
  }

  function onMade(made, an) {
    if (!ST.on) return;
    (made || []).forEach(function (c, i) {
      var tr = an && an.tracks && an.tracks[i], raw = tr && tr._raw; if (!raw || !c || !c.mocap) return;
      try { var h = hipsRead(c, raw, an.aspect); if (h) { c.v121 = c.v121 || {}; c.v121.hips = h; stat.hips = h; } } catch (e) { stat.err = String(e && e.message || e); }
      try { var k = kneeFix(c); if (k) { c.v121 = c.v121 || {}; c.v121.knee = k; stat.knee = k; } } catch (e) { stat.err = String(e && e.message || e); }
    });
  }
  function hook() {
    var M7 = window.MM107; if (!M7 || !M7.onMade || !M7.__v120 || M7.__v121) return !!(M7 && M7.__v121); // after v120 (v118 lift, v119 turns / feet)
    var om = M7.onMade; M7.onMade = function (made, an) { var r = om.apply(this, arguments); try { onMade(made, an); } catch (e) { stat.err = String(e && e.message || e); } return r; }; M7.__v121 = 1; return true;
  }
  function preHook() {
    var M17 = window.MM117; if (!M17 || !M17.pre3d) return false; if (M17.__v121) return true;
    var p = M17.pre3d; M17.pre3d = function (it, c, lt) { var r = p.apply(this, arguments); try { pre3d(it, c); } catch (e) { stat.err = String(e && e.message || e); } return r; }; M17.__v121 = 1; return true;
  }
  function boot() { var a = hook(), b = preHook(); if (!a || !b) setTimeout(boot, 200); }
  window.MM121 = { ST: ST, hipsRead: hipsRead, kneeFix: kneeFix, pre3d: pre3d, onMade: onMade, stat: function () { return stat; } };
  boot();
})();
