/* v103 · sitting on the floor (or on the top of whatever is under the character) without a chair or bench.
   Owner (Telugu): "Auto sit should also work without a bench or chair: sit on the earth, floor or any surface with the
   legs and knees folded."
   - 4 floor styles, each its own action name (so steps, Script, Director, 2D and 3D all carry them as before):
       "Sit on floor" = cross-legged (default) · "Hug knees" = knees up, arms round them · "Kneel" = sitting on the heels ·
       "Side sit" = both legs folded to one side.
   - Auto sit with no Chair / Sofa / Bench sits on the floor where the character stands (style c.fs, default cross-legged).
   - The surface: the top of a Table / Dining table / Bed / Counter / Chair / Sofa / Bench under the character (2D object,
     same span of time, same floor line), else the ground. 3D also looks down at its own set pieces (sofa, coffee table,
     park bench) with a ray.
   - The hips go down to the surface plus the pelvis offset of the style; feet and knees stay on or above it.
   - Stand → sit over 0.5 s at the start of the step, sit → stand over the last 0.5 s when a standing step follows.
   - Everything is a pure function of the timeline time (preview = export).
   The editor (charAt, wrapped on DOMContentLoaded so it is the outermost wrapper) writes onto the pose:
     pp.fsit = style, pp.fse = 0..1 (how far down), pp.surf = surface height above the feet line in standing heights.
   2D drawPerson folds the legs from pp.fsit / pp.fse (MMFLOOR.legs2d); 3D (3d/mm3d.js) bends the bones and lowers the hips. */
(function () {
  var STY = { "Sit on floor": "cross", "Hug knees": "hug", "Kneel": "kneel", "Side sit": "side" };
  var NAMES = Object.keys(STY);
  var BY = { cross: "Sit on floor", hug: "Hug knees", kneel: "Kneel", side: "Side sit" };
  var LABEL = { cross: "Cross-legged", hug: "Hug knees", kneel: "Kneel", side: "Side sit" };
  // hip joint above the surface when seated, in standing heights (2D rig) / metres for a 1.78 m person (3D rig)
  var OFF2D = { cross: 0.055, hug: 0.055, kneel: 0.2, side: 0.06 };
  var OFF3D = { cross: 0.11, hug: 0.11, kneel: 0.16, side: 0.12 };
  var EASE = 0.5;
  // 2D object tops: [height of the top, half width of the top] in object units (hu, see HSseats.unit)
  var TOPS = { table: [4.35, 3.1], dtable: [4.35, 4.7], bed: [3.0, 5.7], counter: [5.0, 6.2], chair: [2.6, 1.4], sofa: [2.7, 5.5], bench: [2.75, 4.6] };
  function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function is(a) { return !!STY[a]; }

  /* ---------- words (Script tab + Auto Director) ---------- */
  var SEAT_W = /\b(chairs?|kurchi|kurchee|bench(es)?|sofas?|couch|stools?|seats?|table|desk|bed|mancham|swing|uyyala)\b|కుర్చీ|సోఫా|బెంచ్|బల్ల|మంచం/i;
  var KW = [
    ["Kneel", /\bkneel(s|ed|ing)?\b|\bknelt\b|\bon (his|her|their) knees\b|\bmokall?a? ?(meeda|mida|pai)\b|\bmokalla? (meeda|mida) kurchun/i, /మోకాళ్ల/],
    ["Hug knees", /\bhug(s|ged|ging)? (his |her |their )?knees\b|\bknees? (pulled )?(up )?(to|against) (his |her |their )?chest\b|\barms? (a)?round (his |her |their )?knees\b/i],
    ["Side sit", /\bsit(s|ting)? (sideways|side-saddle|on one side)\b|\bsat (sideways|side-saddle)\b|\blegs? (folded|tucked) to (one|the) side\b|\bside[- ]sit/i],
    ["Sit on floor", /\bcross[- ]legged\b|\b(sit|sits|sitting|sat)( down)? on the (floor|ground|grass|earth|sand|mat|carpet|rug|road|stage|steps?)\b|\b(sit|sits|sitting|sat)( down)? (on|in) the (dirt|mud)\b|\bnela ?(meeda|mida|pai|mee)\b|\bnelapai\b|\bkinda kurchun|\bkindha kurchun/i, /(నేల|కింద కూర్చు)/]
  ];
  // an explicit floor phrase → that style's action
  function guess(text) {
    text = String(text || ""); if (!text.trim()) return "";
    for (var i = 0; i < KW.length; i++) if (KW[i][1].test(text) || (KW[i][2] && KW[i][2].test(text))) return KW[i][0];
    return "";
  }
  // a plain "Sit" read from the words: Telugu / Tenglish "kurchunnadu / kurchundi" (sat) with no chair, bench, sofa… in the
  // sentence = floor sit; with a seat word, or plain English "sits", it stays the chair "Sit" (unchanged)
  function refine(act, text) {
    text = String(text || "");
    if (act !== "Sit") return act;
    if (SEAT_W.test(text)) return act;
    if (/\bk(oo|u)rchun|కూర్చు/i.test(text)) return "Sit on floor";
    return act;
  }

  /* ---------- 2D: pose (upper body) and the folded legs ---------- */
  function pose2d(act, t) {
    var st = STY[act] || act, S = Math.sin, s = S(t * Math.PI * 2 * 0.4);
    var p = { aL: 0.04 * s, aR: -0.04 * s, lL: 0, lR: 0, by: 0, lean: 0, travel: false, eL: -0.06, eR: -0.06, fsit: st, fse: 1 };
    if (st === "cross") { p.aL = 0.32 + 0.02 * s; p.aR = -0.32 - 0.02 * s; p.eL = -0.55; p.eR = -0.55; }
    else if (st === "hug") { p.aL = 0.42; p.aR = -0.42; p.eL = -1.25; p.eR = -1.25; p.bend = 0.28; }
    else if (st === "kneel") { p.aL = 0.12 + 0.02 * s; p.aR = -0.12 - 0.02 * s; p.eL = -0.5; p.eR = -0.5; }
    else if (st === "side") { p.aL = 0.55; p.aR = -0.18; p.eL = 0.05; p.eR = -0.6; p.bend = -0.06; }
    return p;
  }
  // knee and ankle of leg k (0 = left on screen, 1 = right) in the figure's own coordinates (before P.by moves it);
  // g = { side, x, hip, knee, ankle, feet, hw, legW, h, e, st }; the surface is hip + OFF2D[st] * h
  function legs2d(st, k, g) {
    var x = g.x, hip = g.hip, S = hip + (OFF2D[st] || 0.06) * g.h, L1 = g.knee - g.hip, L2 = g.ankle - g.knee, lw = g.legW, hw = g.hw, sg = k ? 1 : -1, kx, ky, ax, ay;
    if (g.side) {
      // profile, +x = forward
      if (st === "cross") { kx = x + L1 * 0.78; ky = S - lw * (0.6 + 0.3 * k); ax = x + L1 * (k ? 0.22 : 0.42); ay = S - lw * 0.35; }
      else if (st === "hug") { kx = x + L1 * 0.5; ky = hip - L1 * 0.72; ax = x + L1 * 0.78; ay = S - lw * 0.3; }
      else if (st === "kneel") { ky = S - lw * 0.35; var dy = ky - hip; kx = x + Math.sqrt(Math.max(0, L1 * L1 - dy * dy)); ax = kx - L2 * 0.95; ay = S - lw * 0.3; }
      else { kx = x + L1 * 0.72; ky = S - lw * (0.5 + 0.3 * k); ax = x - L1 * 0.35; ay = S - lw * 0.35; }
    } else {
      if (st === "cross") { kx = x + sg * (hw + L1 * 0.78); ky = S - lw * 0.55; ax = x - sg * hw * 0.55; ay = S - lw * 0.45; }
      else if (st === "hug") { kx = x + sg * hw * 1.2; ky = hip - L1 * 0.72; ax = x + sg * hw * 0.75; ay = S - lw * 0.3; }
      else if (st === "kneel") { kx = x + sg * hw * 0.62; ky = S - lw * 0.35; ax = x + sg * hw * 0.42; ay = S - lw * 0.3; }
      else { kx = x - hw * (0.9 + 0.75 * (1 - k)); ky = S - lw * (0.5 + 0.35 * k); ax = x + hw * (1.5 + 0.35 * k); ay = S - lw * 0.35; }
    }
    // stand → sit: from the standing knee / ankle to the folded ones
    var e = Math.max(0, Math.min(1, g.e == null ? 1 : g.e)), f = g.feet[k];
    return [f + (kx - f) * e, g.knee + (ky - g.knee) * e, f + (ax - f) * e, g.ankle + (ay - g.ankle) * e];
  }

  /* ---------- the surface under a character (2D objects) ---------- */
  function surface2d(cx, fy, t, W, Hh) {
    var list = window.objs || [], best = null, unit = window.HSseats && window.HSseats.unit;
    if (!unit) unit = function (H, ob) { return H * 0.062 * ((+ob.s || 100) / 100); };
    for (var i = 0; i < list.length; i++) {
      var ob = list[i], T = TOPS[ob.type]; if (!T || t < ob.a || t >= ob.b) continue;
      var hu = unit(Hh, ob), ox = W * ob.x / 100, floor = Hh * ob.y / 100;
      if (Math.abs(cx - ox) > T[1] * hu) continue;           // over its top
      if (Math.abs(fy - floor) > Hh * 0.08) continue;        // standing on the same floor line (depth)
      var top = floor - T[0] * hu;
      if (!best || Math.abs(fy - floor) < Math.abs(fy - best.floor)) best = { ob: ob, floor: floor, top: top };
    }
    return best;
  }

  /* ---------- the editor: which style, how far down, where the surface is ---------- */
  function stepNow(c, lt) {
    var st = typeof window.charSteps === "function" ? window.charSteps(c) : null, i;
    if (!st || !st.length) return null;
    for (i = 0; i < st.length; i++) if (lt >= st[i].from && lt < st[i].to) return { s: st[i], p: st[i - 1] || null, n: st[i + 1] || null };
    if (lt >= st[st.length - 1].to - 1e-6) return { s: st[st.length - 1], p: st[st.length - 2] || null, n: null };
    return null;
  }
  function weight(c, lt) {
    var sn = stepNow(c, lt); if (!sn || !STY[sn.s.act]) return null;
    var s = sn.s, ein = (sn.p && STY[sn.p.act] && sn.p.to >= s.from - 1e-6) || (s.v2in && !sn.p) ? 1 : (lt - s.from) / EASE; // v109: a video that starts seated (s.v2in) is seated from its first frame
    var eout = sn.n && !STY[sn.n.act] ? (s.to - lt) / EASE : 1;
    return { st: STY[s.act], e: sm(Math.min(ein, eout)) };
  }
  function apply(c, r, t, W, Hh) {
    if (!c || !r || !r.pp || !r.pz || !c.o) return r;
    var pp = r.pp, lt = t - c.a, w = null;
    if (pp.fauto) w = { st: STY[BY[c.fs]] ? c.fs : "cross", e: sm((lt - 0.3) / EASE) };   // Auto sit with no seat
    else w = weight(c, lt);
    if (!w) { delete pp.fsit; return r; }
    var pz = r.pz = Object.assign({}, r.pz), U = pz.U, ty = c.o.type, baby = ty === "baby", kid = ty === "boy" || ty === "girl";
    var fy0 = pz.fy, sf = surface2d(pz.cx, pz.fy, t, W, Hh), surfPx = pz.fy;
    if (sf) { pz.fy = sf.floor; surfPx = sf.top; }
    var hd = U * (baby ? 0.34 : kid ? 0.2 : 0.14), rem = U - hd, hip = pz.fy - U + hd + rem * 0.04 + rem * (baby ? 0.36 : 0.38);
    var e = w.e, fp = pose2d(BY[w.st], lt), idle = typeof window.poseAt === "function" ? window.poseAt("Idle", lt) : {};
    var oldBy = pp.by || 0, newBy = (idle.by || 0) * (1 - e) + e * (surfPx - OFF2D[w.st] * U - hip) / U;
    ["aL", "aR", "eL", "eR", "bend"].forEach(function (k) { var a = idle[k] || 0; pp[k] = a + ((fp[k] || 0) - a) * e; });
    pp.fsit = w.st; pp.fse = e; pp.surf = (pz.fy - surfPx) / U; pp.by = newBy; pp.sit = 0; pp.travel = false;
    pp.lean = (pp.lean || 0) * (1 - e); pp.leanF = (pp.leanF || 0) * (1 - e); delete pp.flo; delete pp.lL; delete pp.lR; delete pp.kL; delete pp.kR; delete pp.gait; delete pp.gnd;
    if (pp.prop === "box") delete pp.prop;
    if (r.shot) r.shot = Object.assign({}, r.shot, { fy: r.shot.fy + (newBy - oldBy) * U + (pz.fy - fy0) });
    return r;
  }
  function install() {
    if (install.done || typeof window.charAt !== "function") return;
    install.done = true;
    var C = window.charAt;
    window.charAt = function (c, t, W, Hh) { var r = C.apply(this, arguments); try { apply(c, r, t, W, Hh); } catch (e) {} return r; };
    try { charAt = window.charAt; } catch (e) {} // eslint-disable-line no-undef
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install); else setTimeout(install, 0);

  window.MMFLOOR = { NAMES: NAMES, STY: STY, BY: BY, LABEL: LABEL, OFF2D: OFF2D, OFF3D: OFF3D, TOPS: TOPS, EASE: EASE, KW: KW,
    is: is, style: function (a) { return STY[a] || null; }, guess: guess, refine: refine, pose2d: pose2d, legs2d: legs2d, surface2d: surface2d, weight: weight, install: install };
})();
