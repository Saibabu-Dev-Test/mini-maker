/* Mini Maker v122 (window.MM122) · owner 2026-12-23 with his dance clip: "v122 continue cheyy ekkada stop ayyindo akkadi nundi"
   = the two items v121 left open (goal 2026-12-19: "this video match avvali animation, everything match avvali"):
   1 2D (non-3D) PERSON HIP JOINT SPACING: v121 gave the 3D person her own hip joint spacing (hip-to-hip ÷ torso, read from
     her picture and the turn of her hips: MM121.hipsRead, owner clip 0.37); the 2D person still drew its hip joints from
     v117's width. Now the 2D legs start where her hip joints are: hip-to-hip = her ratio × the 2D torso (shoulder joints →
     hip joints) in a front view (a three-quarter view keeps its 0.85 narrowing). Only the hip ends of the legs
     move: knees, ankles and so the stance stay v121's (moving the whole leg widened her stance, already wider than hers:
     WIP 1); the hoodie / dress / skirt shapes keep v121's width (index.html feet[] after the legs are posed, P.hipR; not
     while sitting or side on).
   2 HEM: the hoodie's hem sat a little low (t55 median 0.27 torso below the hip joints, hers 0.21): for a person read from a
     video wearing the oversized hoodie the hem (and its colour band, the trouser tube's top with it) sits ST.hem of the
     body height instead of MM3D118.hem 0.485 (per person in pre3d; other people unchanged).
   Pure data at reading / drawing time (preview == export). */
(function () {
  "use strict";
  var ST = { on: true, hips2d: 1, lim: [0.55, 1.5], hem: 0.5 };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  var stat = { hj: null, hem: null, err: null };

  /* 1. 2D: the factor on the front-view hip joint spacing (hw) so hip-to-hip ÷ torso = her ratio */
  function hj2d(R, hw, torso) {
    if (!ST.on || !ST.hips2d || !(R > 0) || !(hw > 0) || !(torso > 0)) return 1;
    var k = clamp(R * torso / hw, ST.lim[0], ST.lim[1]); stat.hj = r3(k); return k;
  }
  function pose2dWrap() {
    var V2 = window.MMV2A; if (!V2 || !V2.pose2d || !V2.__v117) return false; if (V2.__v122) return true;
    var p2 = V2.pose2d;
    V2.pose2d = function (c, t, cs) {
      var r = p2.apply(this, arguments);
      try { var R = ST.on && ST.hips2d && c && c.mocap && c.v121 && c.v121.hips && c.v121.hips.ratio; if (r && r.pp && R > 0) r.pp.hipR = R; } catch (e) { stat.err = String(e && e.message || e); }
      return r;
    };
    V2.__v122 = 1; return true;
  }

  /* 2. 3D: the hoodie hem of a video person a little higher (uBag.x = hem height, uBandY = its colour band) */
  function hem3d(it, c) {
    if (!it || !it.mats || !it.mats.body) return;
    var on = ST.on && ST.hem > 0 && c && c.mocap && c.o && c.o.topKind === "hoodie", H8 = window.MM3D118 || {}, base = H8.hem || 0.485, band = H8.band || 0.09;
    it.mats.body.forEach(function (m) { var U = m.userData && m.userData.U; if (!U || !U.uBag || !U.v118 || !(U.uBag.value.y > 0)) return;
      var h = on ? ST.hem : base; if (U.uBag.value.x !== h) { U.uBag.value.x = h; if (U.uBandY) U.uBandY.value.set(h + band, h, 0, 0); } });
    if (on) stat.hem = ST.hem;
  }
  function preHook() {
    var M17 = window.MM117; if (!M17 || !M17.pre3d || !M17.__v121) return false; if (M17.__v122) return true;
    var p = M17.pre3d; M17.pre3d = function (it, c, lt) { var r = p.apply(this, arguments); try { hem3d(it, c); } catch (e) { stat.err = String(e && e.message || e); } return r; }; M17.__v122 = 1; return true;
  }

  /* tests: the 2D joints in canvas pixels (window.__mm2dProbe = [] → one entry per drawn person) */
  function probe2d(ctx, g) {
    var A = window.__mm2dProbe; if (!A || !A.push || !ctx || !ctx.getTransform) return;
    var M = ctx.getTransform(), T = function (x, y) { var q = M.transformPoint(new DOMPoint(x, y)); return [q.x, q.y]; }, J = g.J || [];
    A.push({ hL: T(g.feet[0], g.hip), hR: T(g.feet[1], g.hip), kL: J[0] ? T(J[0].kx, J[0].ky) : null, kR: J[1] ? T(J[1].kx, J[1].ky) : null,
      aL: J[0] ? T(J[0].ax, J[0].ay) : null, aR: J[1] ? T(J[1].ax, J[1].ay) : null, sL: T(g.x - g.sw * 0.45, g.sy), sR: T(g.x + g.sw * 0.45, g.sy), tb: T(g.x, g.tb), side: !!g.side });
  }
  function boot() { var a = pose2dWrap(), b = preHook(); if (!a || !b) setTimeout(boot, 200); }
  window.MM122 = { ST: ST, hj2d: hj2d, hem3d: hem3d, probe2d: probe2d, stat: function () { return stat; } };
  boot();
})();
