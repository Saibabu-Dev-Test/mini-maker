/* Mini Maker v57 · Cartoon superpowers, squash & stretch, real jumps and superhero flying.
   Shared by the 2D editor (index.html), the Script tab (script.js) and 3D mode (3d/mm3d.js).
   Everything is a pure function of the step's local time u and its length D, so the export matches the preview. */
(function () {
  "use strict";
  var GROUPS = [
    ["Powers", ["Stretch punch", "Stretch arms grab", "Stretch legs tall", "Stretch body", "Squash & stretch face", "Big head", "Neck stretch", "Eyes pop out", "Jaw drop", "Bounce", "Rubber snap", "Inflate body"]],
    ["Jumps", ["Jump", "Super jump", "Long jump", "Jump onto", "Double jump", "Bouncy jumps", "Sky jump"]],
    ["Sky powers", ["Take off", "Fly", "Hover", "Land", "Fly punch", "Fly stretch"]]
  ];
  var JUMPS = { Jump: 1, "Super jump": 1, "Long jump": 1, "Jump onto": 1, "Double jump": 1, "Bouncy jumps": 1, "Sky jump": 1 };
  var FLY = { "Take off": 1, Fly: 1, Hover: 1, Land: 1, "Fly punch": 1, "Fly stretch": 1 };
  var ALL = []; GROUPS.forEach(function (g) { g[1].forEach(function (a) { if (ALL.indexOf(a) < 0) ALL.push(a); }); });

  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(x) { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }
  function eo(x) { x = cl(x, 0, 1); return 1 - (1 - x) * (1 - x) * (1 - x); }
  function ei(x) { x = cl(x, 0, 1); return x * x * x; }
  // overshoot then settle: 0 → 1 with a cartoon wobble
  function spring(x, f, d) { if (x <= 0) return 0; return 1 - Math.exp(-(d || 6) * x) * Math.cos((f || 14) * x); }
  // a damped wobble that starts at 1 and dies away (snap back)
  function wob(x, f, d) { if (x < 0) return 0; return Math.exp(-(d || 5) * x) * Math.cos((f || 18) * x); }

  /* jump plans: lift (m), fwd (m), sq (body scale-y factor, <1 squash, >1 stretch), phase, puff (s since landing or -1) */
  function seg(u, crouch, air, h, land, fwd, endLift) {
    var r = { lift: 0, fwd: 0, sq: 1, ph: "stand", pt: 0, puff: -1, air: 0 };
    endLift = endLift || 0;
    if (u < crouch) { var c = u / crouch; r.ph = "crouch"; r.pt = u; r.sq = 1 - 0.28 * Math.sin(c * Math.PI * 0.5); return r; }
    u -= crouch;
    if (u < air) {
      var p = u / air; r.ph = "air"; r.pt = u; r.air = p;
      r.lift = 4 * h * p * (1 - p) + endLift * p; r.fwd = fwd * sm(p);
      var v = Math.abs(1 - 2 * p); r.sq = 1 + 0.22 * v; // stretched while fast, round at the top
      if (p < 0.08) r.sq = 1 - 0.28 + (0.28 + 0.22) * (p / 0.08);
      return r;
    }
    u -= air; r.fwd = fwd; r.lift = endLift; r.puff = u;
    if (u < land) { r.ph = "land"; r.pt = u; r.sq = 1 - 0.32 * wob(u / land * 1.2, 9, 3); if (r.sq > 1.1) r.sq = 1.1; return r; }
    r.ph = "stand"; r.pt = u; return r;
  }
  function jplan(name, u, D) {
    D = Math.max(0.6, +D || 2); u = Math.max(0, u);
    switch (name) {
      case "Jump": var cy = 1.5; return seg(u % cy, 0.25, 0.75, 0.75, 0.3, 0);
      case "Bouncy jumps": var cb = 0.78; var r0 = seg(u % cb, 0.1, 0.5, 0.42, 0.18, 0); if (r0.ph === "stand") r0.ph = "land"; return r0;
      case "Long jump": var cl2 = Math.max(1.8, Math.min(D, 2.4)); return seg(Math.min(u, cl2), 0.3, 1.0, 0.8, 0.4, 3.2);
      case "Jump onto": return seg(Math.min(u, 2), 0.28, 0.75, 0.55, 0.35, 1.4, 0.45);
      case "Double jump": {
        if (u < 0.25) return seg(u, 0.25, 1, 1, 1, 0);
        var a = u - 0.25, r = { lift: 0, fwd: 0, sq: 1, ph: "air", pt: a, puff: -1, air: 0 };
        if (a < 0.45) { var p1 = a / 0.45; r.lift = 1.0 * eo(p1); r.sq = 1.15; r.air = p1 * 0.3; return r; }
        if (a < 1.45) { var p2 = (a - 0.45) / 1.0; r.lift = 1.0 + 4 * 1.0 * p2 * (1 - p2) * 1.0 - p2 * 1.0; r.sq = p2 < 0.1 ? 0.85 : 1 + 0.2 * Math.abs(1 - 2 * p2); r.air = 0.3 + p2 * 0.7; r.flip = p2 < 0.5 ? p2 * 2 : 1; return r; }
        var l = a - 1.45; r.lift = 0; r.puff = l; r.ph = l < 0.35 ? "land" : "stand"; r.sq = l < 0.35 ? 1 - 0.32 * wob(l / 0.35 * 1.2, 9, 3) : 1; return r;
      }
      case "Super jump": case "Sky jump": {
        // crouch, blast off out of the top of the frame, (super jump) fall back and land hard at the end of the step
        var cr = Math.min(0.45, D * 0.2), up = Math.min(0.7, D * 0.25), fall = name === "Sky jump" ? 0 : Math.min(0.7, D * 0.25), ld = name === "Sky jump" ? 0 : Math.min(0.5, D * 0.2), H = 14;
        var o = { lift: 0, fwd: 0, sq: 1, ph: "air", pt: 0, puff: -1, air: 0.5, big: 1 };
        if (u < cr) { o.ph = "crouch"; o.sq = 1 - 0.38 * sm(u / cr); o.lift = 0; o.air = 0; return o; }
        if (u < cr + up) { var q = (u - cr) / up; o.lift = H * ei(q) * 0.25 + H * 0.75 * q * q; o.sq = 1 + 0.45 * (1 - q * 0.5); o.speed = 1; o.air = 0.2; return o; }
        var fs = D - ld - fall;
        if (name === "Sky jump" || u < fs) { o.lift = H; o.sq = 1.2; o.gone = 1; return o; }
        if (u < fs + fall) { var f = (u - fs) / fall; o.lift = H * (1 - f * f); o.sq = 1.4; o.speed = -1; o.air = 0.9; return o; }
        var ll = u - fs - fall; o.lift = 0; o.puff = ll; o.ph = "land"; o.sq = 1 - 0.45 * wob(ll / Math.max(0.2, ld) * 1.2, 9, 3); o.air = 1; return o;
      }
    }
    return { lift: 0, fwd: 0, sq: 1, ph: "stand", pt: u, puff: -1, air: 0 };
  }
  /* flying plans: lift (m), fwd (m along facing), pitch (0 upright .. 1 horizontal), sq, speed lines */
  function fplan(name, u, D) {
    D = Math.max(0.6, +D || 3); u = Math.max(0, u);
    var FH = 1.3, bob = 0.06 * Math.sin(u * 2.4), r = { lift: FH + bob, fwd: 0, pitch: 1, sq: 1, speed: 0, puff: -1, arms: "super" };
    if (name === "Hover") { r.lift = 0.9 + 0.1 * Math.sin(u * 2.2); r.pitch = 0.05; r.arms = "hover"; return r; }
    if (name === "Take off") {
      if (u < 0.35) { r.lift = 0; r.pitch = 0; r.sq = 1 - 0.3 * sm(u / 0.35); r.arms = "crouch"; return r; }
      var p = Math.min(1, (u - 0.35) / 0.9); r.lift = FH * eo(p) + (p >= 1 ? bob : 0); r.pitch = 0.15 * p; r.sq = 1 + 0.35 * (1 - p); r.speed = p < 1 ? 1 : 0; r.arms = "up"; r.puff = u - 0.35; return r;
    }
    if (name === "Land") {
      var fl = Math.min(1.1, D * 0.6), q = Math.min(1, u / fl);
      if (q < 1) { r.lift = FH * (1 - sm(q)); r.pitch = 0.3 * (1 - q); r.arms = "land"; r.sq = 1.1; return r; }
      var l = u - fl; r.lift = 0; r.pitch = 0; r.puff = l; r.sq = 1 - 0.3 * wob(l * 2.5, 9, 3); r.arms = "land"; return r;
    }
    // Fly / Fly punch / Fly stretch: rise into the sky, tilt into the superhero pose and cross the frame
    var tk = Math.min(0.7, D * 0.25), k = Math.min(1, u / tk);
    r.lift = FH * eo(k) + bob; r.pitch = sm(k); r.fwd = 3.5 * Math.max(0, u - tk * 0.5) / Math.max(1.5, D - tk * 0.5); r.speed = k >= 1 ? 1 : 0;
    if (name === "Fly punch") { r.arms = "punch"; r.stretch = 1 + 1.6 * Math.max(0, Math.sin(Math.max(0, u - tk) * 2.6)); }
    if (name === "Fly stretch") { r.sq = 1 + 0.35 * Math.sin(u * 5); r.arms = "super"; }
    return r;
  }

  /* stretch / squash powers: what to scale, eased with overshoot and spring back */
  function pplan(name, u, D) {
    D = Math.max(0.8, +D || 2); var out = Math.min(0.45, D * 0.25), back = Math.max(out + 0.2, D - 0.6), k;
    // amount 0..1 that springs out, holds, then snaps back with a wobble
    if (u < back) k = spring(u / out * 0.6, 11, 4.5); else k = wob((u - back) * 1.4, 16, 4) * 0.35 * (1 - Math.min(1, (u - back) / 0.8)) + 0;
    k = Math.max(-0.4, Math.min(1.25, k));
    var r = { k: k, name: name };
    switch (name) {
      case "Stretch punch": r.arm = 1 + 2.2 * k; r.side = "r"; r.speed = k > 0.6 && u < back ? 1 : 0; break;
      case "Stretch arms grab": r.arm = 1 + 2.0 * k; r.side = "both"; break;
      case "Stretch legs tall": r.leg = 1 + 0.85 * k; break;
      case "Stretch body": r.body = 1 + 0.5 * k * (1 + 0.15 * Math.sin(u * 7)); break;
      case "Squash & stretch face": r.head = [1 + 0.35 * Math.sin(u * 6) * k, 1 - 0.3 * Math.sin(u * 6) * k + 0.2 * k, 1]; r.cheeks = k; break;
      case "Big head": r.head = [1 + 0.9 * k, 1 + 0.9 * k, 1 + 0.9 * k]; break;
      case "Neck stretch": r.neck = 1 + 2.6 * k; break;
      case "Eyes pop out": r.eyePop = k * 1.0; r.head = [1, 1 + 0.08 * k, 1]; break;
      case "Jaw drop": r.jaw = k; break;
      case "Bounce": { var c = 0.6, b = (u % c) / c; r.lift = 0.35 * 4 * b * (1 - b); r.body = b < 0.12 || b > 0.88 ? 0.78 : 1 + 0.12 * Math.abs(1 - 2 * b); r.puff = b > 0.92 ? 0 : -1; r.k = 1; break; }
      case "Rubber snap": { var pull = Math.min(1, u / Math.max(0.4, D * 0.45)); if (u < D * 0.45) { r.lean = -0.5 * sm(pull); r.body = 1 + 0.35 * sm(pull); } else { var sn = u - D * 0.45; r.lean = 0.5 * wob(sn * 1.5, 20, 4); r.body = 1 + 0.35 * wob(sn * 1.5, 20, 4); r.speed = sn < 0.3 ? 1 : 0; } break; }
      case "Inflate body": r.inflate = Math.max(0, k); break;
    }
    return r;
  }
  function kind(a) { return JUMPS[a] ? "jump" : FLY[a] ? "fly" : ALL.indexOf(a) >= 0 ? "power" : null; }

  /* script keywords (English + Telugu / Tenglish): first match wins */
  var KW = [
    ["Sky jump", /sky ?jump|aakasam(lo)?ki? (egiri|duki)|ఆకాశంలోకి ఎగిరి/i],
    ["Super jump", /super ?jump|high ?jump|pedda (jump|egiri)|ఎత్తుకు దూకు/i],
    ["Long jump", /long ?jump|dooram ?duk/i],
    ["Double jump", /double ?jump|rendu ?sarlu ?(egiri|duki)/i],
    ["Bouncy jumps", /bouncy|ganthul|gantulu|గెంతు/i],
    ["Jump onto", /jump (onto|on top|on the)|meedaki (duk|egir)/i],
    ["Take off", /take ?off|egiripo|ఎగిరిపో/i],
    ["Land", /\bland(s|ed|ing)?\b|kinda ?digu|దిగు/i],
    ["Hover", /hover|gaal(i)?lo ?(aagu|undu|tel)/i],
    ["Fly punch", /fly(ing)? ?punch/i],
    ["Fly", /\bfl(y|ies|ying)\b|egaru|egur|egir(i)?pot|aakasam|akasam|\bsky\b|ఎగురు|ఆకాశం/i],
    ["Jump", /\bjump|egiri|egir|duku|dooku|dookudu|దూకు|ఎగిరి/i],
    ["Eyes pop out", /eyes? pop|kallu ?bayataki|కళ్ళు బయటకి/i],
    ["Jaw drop", /jaw ?drop|noru ?teri|నోరు తెరి/i],
    ["Stretch punch", /stretch(y)? ?punch|long ?punch|chey(yi)? ?saagu|చెయ్యి సాగు/i],
    ["Stretch arms grab", /stretch(ed)? arms?|arms? (long|saagu)|grab/i],
    ["Stretch legs tall", /stretch(ed)? legs?|tall legs|kaallu ?saagu|కాళ్ళు సాగు/i],
    ["Neck stretch", /neck ?stretch|meda ?saagu|మెడ సాగు/i],
    ["Big head", /big ?head|pedda ?(tala|thala)|పెద్ద తల/i],
    ["Squash & stretch face", /stretch(y)? face|pull(s|ed)? cheeks|mokham ?saagu|ముఖం సాగు/i],
    ["Inflate body", /inflate|balloon|ubbu|ఉబ్బు/i],
    ["Rubber snap", /rubber|snap back/i],
    ["Bounce", /\bbounce|bouncing/i],
    ["Stretch body", /\bstretch|saagu|saagadam|సాగు|elastic/i]
  ];
  function guess(text) { for (var i = 0; i < KW.length; i++) if (KW[i][1].test(text)) return KW[i][0]; return ""; }
  // the 2D figure has no bones to stretch: jumps and flying lift it, other powers keep a standing pose
  function base2d(a) { var k = kind(a); return k === "fly" ? "Fly" : k ? "Idle" : null; }
  // 2D: lift in metres for the step (also used by 3D for the jump arc)
  function lift(a, u, D) { var k = kind(a); if (k === "jump") return jplan(a, u, D).lift; if (k === "fly") return fplan(a, u, D).lift; if (a === "Bounce") return pplan(a, u, D).lift || 0; return 0; }

  window.MMPOW = { GROUPS: GROUPS, ALL: ALL, kind: kind, jplan: jplan, fplan: fplan, pplan: pplan, guess: guess, KW: KW, base2d: base2d, lift: lift, spring: spring, wob: wob };
})();
