/* Mini Maker Art Rig 2 (2026-12-27, branch wip/art-rig2). Owner: "correct joints — limbs turn on the real joint, no gaps
   at shoulder / elbow / hip / knee, bone lengths never change; ALL characters (Meera + men + every app character + the
   Mahabharatam cast), each with its own face and style; one-tap Walk, Run, Blink, Smile, Jump, Dance (+ Idle, Slap, Talk)".
   HOW IT KEEPS JOINTS CORRECT
   - A real bone tree (hip root > torso > head / arms; hip > thighs > shins > feet). Every bone only ROTATES about its own
     pivot; a child's pivot is a fixed point of its parent, so forward kinematics carries it: joints stay attached and every
     bone length stays the same by construction (the test measures it anyway).
   - Every limb part carries a round cap centred on its joint (vector characters: round-capped limbs; Meera: the cut
     layers of art/rig2/cut_meera2.py share a disc around each pivot), so a turn never opens a gap or a break.
   - Legs are posed by 2-bone IK (foot on the ground / lifted, knee bends, foot stays flat), angles stored as editable keys.
   API (window.MMRIG2)
     CAST, ACTIONS, find(nameOrTelugu) -> cast entry, load(id, cb) -> rig, clips(rig) (editable keys), pose(rig, clip, t),
     joints(rig, pose) -> { bone: [x, y] } picture coords, draw(ctx, rig, x, yFeet, height, pose, opt), pivot(...) (gizmo),
     face point helpers, actor(id, opt) = the film scripting API (place / play / moveTo / face / say / emote / draw). */
(function () {
  "use strict";
  var base = (document.currentScript && document.currentScript.src || "").replace(/[^/]*$/, "");
  var D2R = Math.PI / 180, ADULT = 1265, FEET = 1405, CX = 348;
  var CAST = window.MMRIG2_CAST || [];
  var ACTIONS = [["idle", "Idle", "నిలబడు"], ["walk", "Walk", "నడక"], ["run", "Run", "పరుగు"], ["blink", "Blink", "కళ్ళు ఆర్పు"],
    ["smile", "Smile", "చిరునవ్వు"], ["jump", "Jump", "దూకు"], ["dance", "Dance", "డ్యాన్స్"], ["talk", "Talk", "మాట్లాడు"], ["slap", "Slap", "చెంపదెబ్బ"]];
  // ---------- 2D affine matrices [a b c d e f] (canvas order)
  function mul(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
  function rotAbout(p, deg) { var a = deg * D2R, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1]]; }
  function ap(m, p) { return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; }
  var I0 = [1, 0, 0, 1, 0, 0];
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  function nz(x) { var i = Math.floor(x), f = x - i, a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin((i + 1) * 12.9898) * 43758.5453; a -= Math.floor(a); b -= Math.floor(b); f = f * f * (3 - 2 * f); return a + (b - a) * f; }
  function shade(hex, f) { var h = String(hex || "#888").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (!isFinite(n)) n = 0x888888;
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; function c(v) { return Math.round(Math.max(0, Math.min(255, f < 1 ? v * f : v + (255 - v) * (f - 1)))); } return "rgb(" + c(r) + "," + c(g) + "," + c(b) + ")"; }
  function find(n) { var k = String(n || "").trim().toLowerCase(); if (!k) return null;
    for (var i = 0; i < CAST.length; i++) { var c = CAST[i]; if (c.id === k || c.name.toLowerCase() === k || c.te === n.trim()) return c; }
    var AL = { krishnudu: "krishna", kanna: "krishna", arjun: "arjuna", partha: "arjuna", bheema: "bhima", dharmaraju: "yudhishthira", dharmaraja: "yudhishthira", panchali: "draupadi", draupathi: "draupadi", sakuni: "shakuni", karnudu: "karna", bheeshma: "bhishma", dronacharya: "drona", duryodhanudu: "duryodhana", suyodhana: "duryodhana", dussasana: "dushasana", duhshasana: "dushasana", kunthi: "kunti", ram: "rama", seetha: "sita", hanumanthudu: "hanuman", anjaneya: "hanuman", grandpa: "oldman", thatha: "oldman", grandma: "oldwoman", ammamma: "oldwoman" };
    return AL[k] ? find(AL[k]) : null; }

  // =====================================================================================================================
  // Meera: picture layers cut with joint caps (art/rig2/meera/*.png, boxes from layers.json)
  function meeraRig() {
    var R = { id: "meera", kind: "img", top: 140, feet: FEET, cx: CX, img: {}, ok: false,
      boxes: { body: [115, 380, 467, 898], armUL: [174, 412, 103, 244], armUR: [420, 405, 102, 251], armLL: [154, 609, 86, 169], armLR: [460, 609, 80, 165], braid: [242, 372, 81, 264], head: [236, 142, 221, 277], handL: [150, 743, 55, 130], handR: [502, 739, 46, 123], footL: [254, 1295, 74, 109], shinL: [278, 1250, 46, 80], footR: [368, 1295, 78, 109], shinR: [372, 1250, 48, 80] },
      bones: { hip: { p: [350, 820], parent: null }, torso: { p: [348, 600], parent: "hip" }, head: { p: [348, 392], parent: "torso" }, braid: { p: [282, 380], parent: "head" },
        armUL: { p: [245, 450], parent: "torso" }, armLL: { p: [212, 632], parent: "armUL" }, handL: { p: [178, 760], parent: "armLL" },
        armUR: { p: [452, 450], parent: "torso" }, armLR: { p: [486, 632], parent: "armUR" }, handR: { p: [518, 757], parent: "armLR" },
        thighL: { p: [305, 820], parent: "hip" }, shinL: { p: [298, 1120], parent: "thighL" }, footL: { p: [297, 1311], parent: "shinL" },
        thighR: { p: [395, 820], parent: "hip" }, shinR: { p: [405, 1120], parent: "thighR" }, footR: { p: [400, 1310], parent: "shinR" } },
      face: { eyes: [[313, 265, 18, 11.5], [385, 264, 18, 11.5]], mouth: [348, 318, 23, 6], skin: [230, 157, 116], lid: [196, 120, 90], lash: "#2a140c", lip: "#5a1d1a" },
      ends: { handL: [172, 860], handR: [522, 850], footL: [288, 1400], footR: [412, 1400], head: [348, 160] }, legBend: { L: 1, R: -1 } };
    R.order = ["shinL", "footL", "shinR", "footR", "body", "armUL", "armLL", "handL", "armUR", "armLR", "handR", "head", "braid"];
    R.layerBone = { body: "torso" };
    R.layers = R.order.map(function (n) { return { n: n, bone: R.layerBone[n] || n, box: R.boxes[n] }; });
    var n = 0, dir = (window.MMRIG2_BASE || base) + "meera/";
    R.order.forEach(function (k) { var I = new Image(); I.onload = function () { if (++n === R.order.length) { R.ok = true; (R.cbs || []).forEach(function (f) { f(R); }); R.cbs = null; } }; I.src = dir + k + ".png"; R.img[k] = I; });
    return R;
  }

  // =====================================================================================================================
  // Vector Art Rig characters (every other character): proportions from type + build, own face from style + name hash
  var TYPE = { man: [1265, .088, .47, .125], woman: [1210, .088, .47, .106], boy: [1000, .112, .43, .112], girl: [980, .112, .43, .104],
    oldman: [1215, .09, .46, .118], oldwoman: [1145, .092, .45, .11], baby: [760, .15, .34, .118] };
  var BUILD = { slim: .9, normal: 1, muscular: 1.14, bodybuilder: 1.3, fat: 1.28 };
  function vecRig(S) {
    var T = TYPE[S.type] || TYPE.man, H = T[0], bw = BUILD[S.build] || 1, fem = /woman|girl/.test(S.type), kid = /boy|girl|baby/.test(S.type);
    var top = FEET - H, hr = T[1] * H, headCy = top + hr * 1.08, chinY = headCy + hr * 0.98, neckY = chinY + hr * 0.14;
    var shY = neckY + 0.036 * H, hipY = FEET - T[2] * H, waistY = hipY - 0.075 * H, ankleY = FEET - 0.042 * H, kneeY = hipY + (ankleY - hipY) * 0.5;
    var sw = T[3] * H * (1 + (bw - 1) * 0.55), hx = 0.05 * H * (1 + (bw - 1) * 0.5) * (fem ? 1.05 : 1);
    var ua = (S.type === "baby" ? .13 : .168) * H, fa = (S.type === "baby" ? .12 : .148) * H, hd = .066 * H;
    var W = { ua: .05 * H * bw, fa: .042 * H * (1 + (bw - 1) * .8), th: .078 * H * (1 + (bw - 1) * .7), sh: .058 * H * (1 + (bw - 1) * .6) };
    if (S.type === "baby") { W.th *= 1.15; W.sh *= 1.15; }
    var R = { id: S.id, kind: "vec", S: S, ok: true, top: top - (S.crown === "tall" ? 0 : 0), feet: FEET, cx: CX, H: H, hr: hr, W: W, fem: fem, kid: kid,
      y: { head: headCy, chin: chinY, neck: neckY, sh: shY, hip: hipY, waist: waistY, knee: kneeY, ankle: ankleY }, sw: sw, legBend: { L: 1, R: -1 } };
    var eL = [CX - sw - .012 * H, shY + ua], eR = [CX + sw + .012 * H, shY + ua], wL = [eL[0] - .008 * H, eL[1] + fa], wR = [eR[0] + .008 * H, eR[1] + fa];
    R.bones = { hip: { p: [CX, hipY], parent: null }, torso: { p: [CX, waistY], parent: "hip" }, head: { p: [CX, neckY], parent: "torso" },
      armUL: { p: [CX - sw, shY], parent: "torso" }, armLL: { p: eL, parent: "armUL" }, handL: { p: wL, parent: "armLL" },
      armUR: { p: [CX + sw, shY], parent: "torso" }, armLR: { p: eR, parent: "armUR" }, handR: { p: wR, parent: "armLR" },
      thighL: { p: [CX - hx, hipY], parent: "hip" }, shinL: { p: [CX - hx - .004 * H, kneeY], parent: "thighL" }, footL: { p: [CX - hx - .006 * H, ankleY], parent: "shinL" },
      thighR: { p: [CX + hx, hipY], parent: "hip" }, shinR: { p: [CX + hx + .004 * H, kneeY], parent: "thighR" }, footR: { p: [CX + hx + .006 * H, ankleY], parent: "shinR" } };
    if (S.tail) R.bones.tail = { p: [CX + hx * 0.6, hipY - .01 * H], parent: "hip" };
    R.ends = { handL: [wL[0] - .004 * H, wL[1] + hd], handR: [wR[0] + .004 * H, wR[1] + hd], footL: [CX - hx - .02 * H, FEET - 4], footR: [CX + hx + .02 * H, FEET - 4], head: [CX, top] };
    var skirt = S.top === "saree" || S.bottom === "skirt" || S.top === "frock";
    R.skirt = skirt ? (S.top === "saree" ? FEET - .05 * H : kneeY + .03 * H) : 0;
    var L = [];
    function lay(n, bone, box, fn) { L.push({ n: n, bone: bone, box: box, fn: fn }); }
    var bxArm = function (a, b) { var w = W.ua; return [Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.abs(a[0] - b[0]) + 2 * w, Math.abs(a[1] - b[1]) + 2 * w]; };
    if (S.tail) lay("tail", "tail", [CX, hipY - .3 * H, .25 * H, .35 * H], dTail);
    if (/long|braid|bun|wavy/.test(S.hair) || S.veil) lay("hairBack", "head", [CX - 1.3 * hr, top - .1 * hr, 2.6 * hr, (S.hair === "long" || S.hair === "braid" ? .45 * H : 2.6 * hr)], dHairBack);
    ["L", "R"].forEach(function (s) { var B = R.bones;
      lay("thigh" + s, "thigh" + s, bxArm(B["thigh" + s].p, B["shin" + s].p), dThigh(s)); lay("shin" + s, "shin" + s, bxArm(B["shin" + s].p, B["foot" + s].p), dShin(s)); lay("foot" + s, "foot" + s, bxArm(B["foot" + s].p, R.ends["foot" + s]), dFoot(s)); });
    if (skirt || S.bottom === "dhoti") lay("skirt", "hip", [CX - sw * 1.4, waistY, sw * 2.8, (R.skirt || hipY + .08 * H) - waistY], dSkirt);
    lay("torso", "torso", [CX - sw * 1.3, neckY, sw * 2.6, hipY - neckY + .15 * H], dTorso);
    ["L", "R"].forEach(function (s) { var B = R.bones;
      lay("armU" + s, "armU" + s, bxArm(B["armU" + s].p, B["armL" + s].p), dUpper(s)); lay("armL" + s, "armL" + s, bxArm(B["armL" + s].p, B["hand" + s].p), dFore(s)); lay("hand" + s, "hand" + s, bxArm(B["hand" + s].p, R.ends["hand" + s]), dHand(s)); });
    lay("head", "head", [CX - 1.3 * hr, top - .6 * hr, 2.6 * hr, 2.9 * hr], dHead);
    R.layers = L; R.order = L.map(function (l) { return l.n; });
    // face (in picture coords, on the head bone): unique per character
    var hs = hash(S.id), F = { eyeGap: .34 + hs * .06, eye: (S.eye || 1) * (kid ? 1.15 : 1), brow: S.brow || 1, browTilt: S.villain ? 14 : (hs - .5) * 8, nose: S.nose || 1,
      jaw: S.jaw || (fem ? .92 : 1), mouthW: (fem ? .9 : 1) * (.9 + hash(S.id + "m") * .25), lip: S.lip || shade(S.skin, .62), smileBase: S.smileBase || 0 };
    R.F = F;
    R.face = { eyes: [[CX - F.eyeGap * hr, headCy + .02 * hr, .16 * hr * F.eye, .11 * hr * F.eye], [CX + F.eyeGap * hr, headCy + .02 * hr, .16 * hr * F.eye, .11 * hr * F.eye]], mouth: [CX, headCy + .52 * hr, .22 * hr * F.mouthW, .05 * hr] };
    // ---------------- part drawings (picture coords, rest pose; the bone transform is already applied)
    function seg(ctx, a, b, w, col) { ctx.lineCap = "round"; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    function lerp(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
    var skin = S.skin, skinD = shade(skin, .82), gold = "#f2b705", goldD = "#b8860b", bot = S.botCol || "#555", topc = S.topCol || skin;
    function dThigh(s) { return function (ctx) { var B = R.bones, a = B["thigh" + s].p, b = B["shin" + s].p;
      if (S.bottom === "shorts" || S.bottom === "pants" || S.bottom === "dhoti" || skirt) { seg(ctx, a, b, W.th * (S.bottom === "dhoti" ? 1.22 : 1), skirt && !S.bottom ? skin : bot); if (skirt && S.top === "saree") seg(ctx, a, b, W.th * .9, shade(topc, .8)); }
      else seg(ctx, a, b, W.th, skin);
      if (S.bottom === "dhoti") { ctx.strokeStyle = shade(bot, .8); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1] + 30); ctx.lineTo(b[0] + (s === "L" ? 8 : -8), b[1]); ctx.stroke(); } }; }
    function dShin(s) { return function (ctx) { var B = R.bones, a = B["shin" + s].p, b = B["foot" + s].p;
      seg(ctx, a, b, W.sh, skin); seg(ctx, [a[0], a[1]], b, W.sh * .35, shade(skin, 1.06));
      if (S.bottom === "pants") seg(ctx, a, b, W.sh * 1.08, bot);
      if (S.bottom === "dhoti") { seg(ctx, a, lerp(a, b, .55), W.sh * 1.35, bot); ctx.fillStyle = shade(bot, .85); var m = lerp(a, b, .55); ctx.fillRect(m[0] - W.sh * .68, m[1] - 3, W.sh * 1.36, 6); }
      if (S.bottom === "shorts") seg(ctx, a, lerp(a, b, .08), W.sh * 1.2, bot);
      if (skirt && S.top === "saree") seg(ctx, a, lerp(a, b, .85), W.sh * 1.25, shade(topc, .8)); }; }
    function dFoot(s) { return function (ctx) { var B = R.bones, a = B["foot" + s].p, e = R.ends["foot" + s], sg = s === "L" ? -1 : 1;
      seg(ctx, [a[0], a[1] - 4], [a[0], FEET - W.sh * .45], W.sh * .9, skin);
      var shoe = S.bottom === "pants" ? "#3e2723" : (kid ? "#e53935" : null);
      ctx.fillStyle = shoe || skin; ctx.beginPath(); ctx.ellipse(a[0] + sg * W.sh * .25, FEET - W.sh * .32, W.sh * .78, W.sh * .36, 0, 0, Math.PI * 2); ctx.fill();
      if (!shoe) { ctx.fillStyle = "#6d4c41"; ctx.fillRect(a[0] - W.sh * .5 + sg * W.sh * .2, FEET - W.sh * .55, W.sh * 1, W.sh * .14); ctx.beginPath(); ctx.ellipse(a[0] + sg * W.sh * .25, FEET - 4, W.sh * .85, 6, 0, 0, Math.PI * 2); ctx.fill(); }
      if (S.jewel && !kid && !shoe) { ctx.strokeStyle = gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0] - W.sh * .45, a[1] + 2); ctx.lineTo(a[0] + W.sh * .45, a[1] + 2); ctx.stroke(); } void e; }; }
    function dSkirt(ctx, P) { var sv = (P && P.sway && P.sway.v) || 0, hipW = sw * (fem ? .95 : .85);
      if (S.bottom === "dhoti" && !skirt) { ctx.fillStyle = bot; ctx.beginPath(); ctx.moveTo(CX - sw * .78, waistY); ctx.lineTo(CX + sw * .78, waistY); ctx.lineTo(CX + hipW * 1.05, hipY + .06 * H); ctx.quadraticCurveTo(CX, hipY + .1 * H, CX - hipW * 1.05, hipY + .06 * H); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade(bot, .85); ctx.beginPath(); ctx.moveTo(CX - 10, waistY + 10); ctx.lineTo(CX + 14, waistY + 10); ctx.lineTo(CX + 6 + sv * 6, hipY + .13 * H); ctx.lineTo(CX - 18 + sv * 6, hipY + .12 * H); ctx.closePath(); ctx.fill(); return; }
      var hem = R.skirt, hw = S.top === "saree" ? sw * 1.08 : sw * 1.25, sx = sv * .018 * H, col = S.top === "saree" ? topc : (S.botCol || topc);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(CX - sw * .72, waistY - 4); ctx.lineTo(CX + sw * .72, waistY - 4);
      ctx.quadraticCurveTo(CX + hw * .95, (waistY + hem) / 2, CX + hw + sx, hem); ctx.quadraticCurveTo(CX + sx, hem + .015 * H, CX - hw + sx, hem); ctx.quadraticCurveTo(CX - hw * .95, (waistY + hem) / 2, CX - sw * .72, waistY - 4); ctx.fill();
      ctx.strokeStyle = shade(col, .78); ctx.lineWidth = 4; for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(CX + i * sw * .2, waistY + 20); ctx.quadraticCurveTo(CX + i * sw * .3 + sx * .5, (waistY + hem) / 2, CX + i * hw * .42 + sx, hem - 4); ctx.stroke(); }
      ctx.fillStyle = S.pallu || shade(col, .7); ctx.fillRect(CX - hw - 2 + sx, hem - .025 * H, hw * 2 + 4, .02 * H); }
    function dTorso(ctx) { var wW = sw * (S.build === "bodybuilder" ? .66 : S.build === "fat" ? .98 : fem ? .7 : .78), hW = sw * (fem ? .9 : .82), shT = shY - .012 * H, bare = S.top === "bare";
      // neck stub (the head draws its own neck over it: overlap, no gap on a head turn)
      seg(ctx, [CX, shY], [CX, neckY - .2 * hr], hr * .5, skinD);
      var col = bare ? skin : topc, hemY = S.top === "kurta" ? hipY + .1 * H : S.top === "suit" ? hipY + .03 * H : (S.top === "tshirt" || S.top === "shirt") ? hipY - .01 * H : waistY + 6;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(CX - sw - W.ua * .2, shT + W.ua * .3); ctx.quadraticCurveTo(CX - sw, shT - 6, CX - sw * .5, shT - 4); ctx.lineTo(CX + sw * .5, shT - 4); ctx.quadraticCurveTo(CX + sw, shT - 6, CX + sw + W.ua * .2, shT + W.ua * .3);
      if (S.build === "fat") ctx.quadraticCurveTo(CX + wW * 1.25, (shY + waistY) / 2 + .04 * H, CX + wW, waistY); else ctx.lineTo(CX + wW, waistY);
      ctx.lineTo(CX + hW, hemY); ctx.lineTo(CX - hW, hemY); ctx.lineTo(CX - wW, waistY);
      if (S.build === "fat") ctx.quadraticCurveTo(CX - wW * 1.25, (shY + waistY) / 2 + .04 * H, CX - sw - W.ua * .2, shT + W.ua * .3); ctx.closePath(); ctx.fill();
      if (bare) { ctx.strokeStyle = shade(skin, .8); ctx.lineWidth = 3; if (bw >= 1.1) { ctx.beginPath(); ctx.arc(CX - sw * .38, shY + .06 * H, sw * .36, .3, 2.6); ctx.stroke(); ctx.beginPath(); ctx.arc(CX + sw * .38, shY + .06 * H, sw * .36, .5, 2.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(CX, shY + .1 * H); ctx.lineTo(CX, waistY - 10); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(CX, waistY - .02 * H, 4, 0, 7); ctx.fillStyle = shade(skin, .7); ctx.fill(); }
      if (S.top === "kurta") { ctx.strokeStyle = shade(topc, .8); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(CX, shT); ctx.lineTo(CX, shY + .09 * H); ctx.stroke(); ctx.fillStyle = shade(topc, .75); for (var b = 0; b < 3; b++) { ctx.beginPath(); ctx.arc(CX, shY + .02 * H + b * .025 * H, 3.5, 0, 7); ctx.fill(); } }
      if (S.top === "saree") { ctx.fillStyle = skin; ctx.fillRect(CX - wW * .95, waistY - .05 * H, wW * 1.9, .05 * H); // midriff
        ctx.fillStyle = S.pallu || shade(topc, .8); ctx.beginPath(); ctx.moveTo(CX + sw * .55, shT - 4); ctx.lineTo(CX + sw + W.ua * .2, shT + 10); ctx.lineTo(CX - wW * .4, waistY + 10); ctx.lineTo(CX - wW * .95, waistY - .02 * H); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(CX + sw * .55, shT - 2); ctx.lineTo(CX - wW * .95, waistY - .02 * H); ctx.stroke(); }
      if (S.top === "frock") { ctx.fillStyle = shade(topc, 1.2); ctx.fillRect(CX - wW, waistY - 10, wW * 2, 12); }
      if (S.top === "tshirt") { ctx.strokeStyle = shade(topc, .75); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(CX, shT - 2, hr * .3, .2, Math.PI - .2); ctx.stroke(); }
      // v132 · shirt (collar + buttons), suit (white shirt V, lapels, pocket square) and a tie on either
      if (S.top === "shirt" || S.top === "suit") { var vY = S.top === "suit" ? shY + .11 * H : shY + .035 * H;
        if (S.top === "suit") { ctx.fillStyle = S.shirtCol || "#fafafa"; ctx.beginPath(); ctx.moveTo(CX - sw * .36, shT - 3); ctx.lineTo(CX + sw * .36, shT - 3); ctx.lineTo(CX, vY); ctx.closePath(); ctx.fill();
          ctx.fillStyle = shade(topc, .72); [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.moveTo(CX + k * sw * .36, shT - 3); ctx.lineTo(CX + k * sw * .5, shT + .03 * H); ctx.lineTo(CX + k * sw * .3, shT + .05 * H); ctx.lineTo(CX, vY + 4); ctx.closePath(); ctx.fill(); });
          ctx.fillStyle = shade(topc, .8); for (var sb = 0; sb < 2; sb++) { ctx.beginPath(); ctx.arc(CX, vY + .03 * H + sb * .035 * H, 3.5, 0, 7); ctx.fill(); }
          ctx.fillStyle = S.pocketCol || "#fafafa"; ctx.beginPath(); ctx.moveTo(CX - sw * .62, shY + .045 * H); ctx.lineTo(CX - sw * .38, shY + .045 * H); ctx.lineTo(CX - sw * .44, shY + .03 * H); ctx.closePath(); ctx.fill(); }
        else { ctx.strokeStyle = shade(topc, .7); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(CX, shT); ctx.lineTo(CX, hemY - 4); ctx.stroke();
          ctx.fillStyle = shade(topc, .85); [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.moveTo(CX + k * sw * .05, shT - 3); ctx.lineTo(CX + k * sw * .42, shT - 6); ctx.lineTo(CX + k * sw * .26, shT + .03 * H); ctx.closePath(); ctx.fill(); });
          ctx.fillStyle = shade(topc, .65); for (var bb = 0; bb < 4; bb++) { ctx.beginPath(); ctx.arc(CX + 5, shY + .05 * H + bb * .04 * H, 2.8, 0, 7); ctx.fill(); } }
        if (S.tie) { var tB = S.top === "suit" ? vY + 2 : shY + .15 * H; ctx.fillStyle = S.tie; ctx.beginPath(); ctx.moveTo(CX - 7, shT - 2); ctx.lineTo(CX + 7, shT - 2); ctx.lineTo(CX + 4, shT + 10); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(CX - 4, shT + 9); ctx.lineTo(CX + 4, shT + 9); ctx.lineTo(CX + 9, tB - 10); ctx.lineTo(CX, tB); ctx.lineTo(CX - 9, tB - 10); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = shade(S.tie, .7); ctx.lineWidth = 2; ctx.stroke(); } }
      if (S.armour) { ctx.fillStyle = S.armour; ctx.beginPath(); ctx.moveTo(CX - sw * .8, shT + 6); ctx.lineTo(CX + sw * .8, shT + 6); ctx.lineTo(CX + wW * .9, waistY - 8); ctx.lineTo(CX - wW * .9, waistY - 8); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = goldD; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.arc(CX, shY + .07 * H, sw * .22, 0, 7); ctx.stroke(); }
      if (S.sash) { ctx.strokeStyle = S.sash; ctx.lineWidth = .028 * H; ctx.lineCap = "butt"; ctx.beginPath(); ctx.moveTo(CX - sw * .75, shT); ctx.lineTo(CX + wW * .95, waistY - 4); ctx.stroke(); }
      if (S.quiver) { ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(CX + sw * .7, shT); ctx.lineTo(CX - wW * .8, waistY - 6); ctx.stroke(); }
      if (S.jewel) { ctx.strokeStyle = gold; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(CX, shT - .03 * H, sw * .55, .55, Math.PI - .55); ctx.stroke(); ctx.fillStyle = "#c62828"; ctx.beginPath(); ctx.arc(CX, shT + sw * .5 - .03 * H, 7, 0, 7); ctx.fill(); }
      // waist band / belt
      if (S.bottom === "dhoti" || S.bottom === "pants" || S.bottom === "shorts") { ctx.fillStyle = S.jewel ? gold : shade(bot, .8); ctx.fillRect(CX - wW - 2, waistY - 8, (wW + 2) * 2, 14); }
      if (S.bottom === "pants" || S.bottom === "shorts") { ctx.fillStyle = bot; ctx.fillRect(CX - wW, waistY + 4, wW * 2, hipY - waistY + .02 * H); }
    }
    function dUpper(s) { return function (ctx) { var B = R.bones, a = B["armU" + s].p, b = B["armL" + s].p;
      seg(ctx, a, b, W.ua, skin); seg(ctx, lerp(a, b, .15), lerp(a, b, .85), W.ua * .3, shade(skin, 1.07));
      if (S.top === "kurta" || S.top === "suit" || S.top === "shirt") seg(ctx, a, b, W.ua * (S.top === "suit" ? 1.14 : 1.08), topc);
      else if (S.top === "tshirt" || S.top === "frock" || S.top === "saree" || S.top === "blouse") seg(ctx, a, lerp(a, b, .42), W.ua * 1.18, S.top === "saree" ? shade(topc, .9) : topc);
      if (S.armour) seg(ctx, a, lerp(a, b, .25), W.ua * 1.2, S.armour);
      if (S.jewel && S.top === "bare") { var m = lerp(a, b, .32); ctx.save(); ctx.translate(m[0], m[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.fillStyle = gold; ctx.fillRect(-6, -W.ua * .55, 12, W.ua * 1.1); ctx.restore(); } }; }
    function dFore(s) { return function (ctx) { var B = R.bones, a = B["armL" + s].p, b = B["hand" + s].p;
      seg(ctx, a, b, W.fa, skin); if (S.top === "kurta" || S.top === "suit" || S.top === "shirt") { seg(ctx, a, lerp(a, b, .92), W.fa * (S.top === "suit" ? 1.14 : 1.08), topc); if (S.top === "suit") seg(ctx, lerp(a, b, .86), lerp(a, b, .95), W.fa * 1.0, S.shirtCol || "#fafafa"); }
      if (S.jewel || S.top === "saree") { var m = lerp(a, b, .86); ctx.save(); ctx.translate(m[0], m[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.fillStyle = S.top === "saree" ? "#e53935" : gold; ctx.fillRect(-5, -W.fa * .56, 10, W.fa * 1.12); ctx.restore(); } }; }
    function dHand(s) { return function (ctx) { var B = R.bones, a = B["hand" + s].p, e = R.ends["hand" + s];
      if (s === "L" && S.weapon === "bow") dWeapon(ctx, "bow", a, e);
      seg(ctx, a, e, W.fa * 1.12, skin); ctx.fillStyle = skinD; ctx.beginPath(); ctx.arc(e[0], e[1] - W.fa * .2, W.fa * .3, 0, 7); ctx.fill();
      if (s === "R" && S.weapon && S.weapon !== "bow") dWeapon(ctx, S.weapon, a, e);
      if (s === "R" && S.stick) dWeapon(ctx, "stick", a, e); }; }
    function dWeapon(ctx, w, a, e) { var x = e[0], y = e[1] - W.fa * .3;
      if (w === "gada") { seg(ctx, [x, y - .05 * H], [x, y + .17 * H], 12, "#8d6e63"); ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(x, y + .2 * H, .045 * H, 0, 7); ctx.fill(); ctx.strokeStyle = goldD; ctx.lineWidth = 4; ctx.stroke(); }
      else if (w === "bow") { ctx.strokeStyle = "#6d4c41"; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x - .1 * H, y, .24 * H, -0.95, 0.95); ctx.stroke(); ctx.strokeStyle = "#eee"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - .1 * H + .24 * H * Math.cos(.95), y - .24 * H * Math.sin(.95)); ctx.lineTo(x - .1 * H + .24 * H * Math.cos(.95), y + .24 * H * Math.sin(.95)); ctx.stroke(); }
      else if (w === "sword") { seg(ctx, [x, y - .02 * H], [x, y + .03 * H], 10, "#5d4037"); ctx.fillStyle = gold; ctx.fillRect(x - 22, y + .03 * H, 44, 9); ctx.fillStyle = "#cfd8dc"; ctx.beginPath(); ctx.moveTo(x - 8, y + .036 * H); ctx.lineTo(x + 8, y + .036 * H); ctx.lineTo(x, y + .27 * H); ctx.closePath(); ctx.fill(); }
      else if (w === "spear") { seg(ctx, [x, y - .34 * H], [x, y + .2 * H], 8, "#8d6e63"); ctx.fillStyle = "#cfd8dc"; ctx.beginPath(); ctx.moveTo(x - 12, y - .33 * H); ctx.lineTo(x + 12, y - .33 * H); ctx.lineTo(x, y - .4 * H); ctx.closePath(); ctx.fill(); }
      else if (w === "flute") { seg(ctx, [x - .09 * H, y + 2], [x + .07 * H, y - 6], 11, "#a1887f"); ctx.fillStyle = "#3e2723"; for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - .06 * H + i * 18, y + 1 - i * 1.2, 2.4, 0, 7); ctx.fill(); } }
      else if (w === "dice") { ctx.fillStyle = "#fafafa"; ctx.strokeStyle = "#333"; ctx.lineWidth = 2; [[-14, 8], [10, 14]].forEach(function (d) { ctx.fillRect(x + d[0], y + d[1], 18, 18); ctx.strokeRect(x + d[0], y + d[1], 18, 18); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x + d[0] + 9, y + d[1] + 9, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = "#fafafa"; }); }
      else if (w === "stick") { seg(ctx, [x, y - 10], [x + .01 * H, FEET - 2 - (y - (R.bones.handR.p[1] + 60)) * 0], 9, "#795548"); }
      void a; }
    function dTail(ctx) { var p = R.bones.tail.p; ctx.strokeStyle = skin; ctx.lineCap = "round"; ctx.lineWidth = .022 * H; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.bezierCurveTo(p[0] + .2 * H, p[1] + .05 * H, p[0] + .22 * H, p[1] - .25 * H, p[0] + .1 * H, p[1] - .3 * H); ctx.stroke(); }
    function dHairBack(ctx) { var hc = S.hairCol || "#1b1b1b";
      ctx.fillStyle = S.veil ? (S.pallu || topc) : hc;
      if (S.hair === "long" || S.veil) { ctx.beginPath(); ctx.ellipse(CX, headCy, hr * 1.12, hr * 1.1, 0, Math.PI, 0); ctx.lineTo(CX + hr * 1.12, shY + (S.veil ? .12 : .1) * H); ctx.quadraticCurveTo(CX, shY + .14 * H, CX - hr * 1.12, shY + (S.veil ? .12 : .1) * H); ctx.closePath(); ctx.fill(); }
      if (S.hair === "wavy") { ctx.beginPath(); ctx.ellipse(CX, headCy + hr * .2, hr * 1.1, hr * 1.1, 0, 0, Math.PI * 2); ctx.fill(); }
      if (S.hair === "bun") { ctx.beginPath(); ctx.ellipse(CX, headCy, hr * 1.05, hr * 1.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(CX + hr * .9, headCy + hr * .45, hr * .45, 0, 7); ctx.fill(); }
      if (S.hair === "braid") { ctx.beginPath(); ctx.ellipse(CX, headCy, hr * 1.06, hr * 1.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineCap = "round"; ctx.strokeStyle = hc; for (var i = 0; i < 7; i++) { ctx.lineWidth = hr * (.42 - i * .025); ctx.beginPath(); ctx.moveTo(CX - hr * .75, headCy + hr * .8 + i * hr * .42); ctx.lineTo(CX - hr * .8, headCy + hr * 1.12 + i * hr * .42); ctx.stroke(); } ctx.fillStyle = "#e53935"; ctx.beginPath(); ctx.arc(CX - hr * .8, headCy + hr * 4.2, hr * .12, 0, 7); ctx.fill(); } }
    // v132c: side face (profile, looking to +x; dir -1 mirrors it) for side shots: one eye, nose, ear, hair at the back
    function dHeadSide(ctx, P) { var fa = (P && P.face) || {}, blink = fa.blink || 0, talk = fa.talk || 0, smile = fa.sad ? 0 : Math.max(F.smileBase, fa.smile || 0), hc = S.hairCol || "#1b1b1b", cy = headCy, bc = S.beardCol || hc;
      seg(ctx, [CX - hr * .05, neckY + .02 * H], [CX + hr * .05, chinY - .1 * hr], hr * .46, skin);
      if (S.hair === "long" || S.hair === "wavy" || S.hair === "bun" || S.hair === "braid" || S.veil) { ctx.fillStyle = S.veil ? (S.pallu || hc) : hc; ctx.beginPath(); ctx.ellipse(CX - hr * .35, cy + hr * .35, hr * .7, hr * 1.1, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(CX - hr * .08, cy - hr * .02, hr * .86, hr * .97, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(CX + hr * .45, cy - hr * .75); ctx.quadraticCurveTo(CX + hr * .86, cy - hr * .45, CX + hr * .84, cy - hr * .08);
      ctx.lineTo(CX + hr * (1.05 + .08 * F.nose), cy + hr * .24); ctx.quadraticCurveTo(CX + hr * 1.02, cy + hr * .34, CX + hr * .86, cy + hr * .36);
      ctx.quadraticCurveTo(CX + hr * .9, cy + hr * .5, CX + hr * .84, cy + hr * .62); ctx.quadraticCurveTo(CX + hr * .84, cy + hr * .86, CX + hr * .55, cy + hr * .93);
      ctx.quadraticCurveTo(CX + hr * .1, cy + hr * .95, CX - hr * .2, cy + hr * .7); ctx.lineTo(CX, cy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shade(skin, .7); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(CX + hr * .84, cy - hr * .08); ctx.lineTo(CX + hr * (1.05 + .08 * F.nose), cy + hr * .24); ctx.quadraticCurveTo(CX + hr * 1.02, cy + hr * .34, CX + hr * .86, cy + hr * .36); ctx.stroke();
      if (S.beard === "short" || S.beard === "long") { ctx.fillStyle = bc; ctx.beginPath(); ctx.moveTo(CX - hr * .1, cy + hr * .1); ctx.quadraticCurveTo(CX + hr * .1, cy + hr * (S.beard === "long" ? 1.9 : 1.1), CX + hr * .8, cy + hr * (S.beard === "long" ? 1.5 : .95)); ctx.lineTo(CX + hr * .82, cy + hr * .62); ctx.quadraticCurveTo(CX + hr * .4, cy + hr * .7, CX + hr * .2, cy + hr * .2); ctx.closePath(); ctx.fill(); }
      // hair over the top and back of the head
      ctx.fillStyle = hc;
      if (S.hair === "bald") { ctx.beginPath(); ctx.ellipse(CX - hr * .45, cy + hr * .05, hr * .3, hr * .4, 0, 0, Math.PI * 2); ctx.fill(); }
      else if (S.hair !== "tuft") { ctx.beginPath(); ctx.ellipse(CX - hr * .08, cy - hr * .06, hr * .92, hr * 1.02, 0, Math.PI * .62, Math.PI * 1.82); ctx.quadraticCurveTo(CX + hr * .45, cy - hr * .5, CX + hr * .1, cy - hr * .42); ctx.quadraticCurveTo(CX - hr * .2, cy - hr * .1, CX - hr * .25, cy + hr * .45); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = skinD; ctx.beginPath(); ctx.ellipse(CX - hr * .12, cy + hr * .1, hr * .15, hr * .24, 0, 0, Math.PI * 2); ctx.fill();
      // the eye looking ahead, its brow, glasses
      var ex = CX + hr * .56, ey = cy + hr * .02, rx = .11 * hr * F.eye, ry = .12 * hr * F.eye;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#3e2723"; ctx.beginPath(); ctx.arc(ex + rx * .35, ey + ry * .05, ry * .7, 0, 7); ctx.fill(); ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(ex + rx * .45, ey + ry * .05, ry * .36, 0, 7); ctx.fill();
      if (blink > .5) { ctx.fillStyle = skinD; ctx.beginPath(); ctx.ellipse(ex, ey, rx * 1.1, ry * 1.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#1b1b1b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - rx, ey + ry * .2); ctx.lineTo(ex + rx, ey + ry * .2); ctx.stroke(); }
      else { ctx.strokeStyle = "#1b1b1b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
      ctx.strokeStyle = hc === "#fafafa" || hc === "#eeeeee" ? "#bdbdbd" : hc; ctx.lineWidth = 4 * F.brow + 1; ctx.beginPath(); ctx.moveTo(ex - rx * 1.1, ey - ry * 1.7 - (fa.sad ? ry * .4 : 0)); ctx.quadraticCurveTo(ex, ey - ry * 2.2, ex + rx * 1.3, ey - ry * 1.8); ctx.stroke();
      if (S.glasses) { ctx.strokeStyle = "#424242"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ex + rx * .2, ey, rx * 1.1, ry * 1.3, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ex - rx * .9, ey - ry * .4); ctx.lineTo(CX - hr * .12, cy - hr * .05); ctx.stroke(); }
      // mouth at the front: talk opens it
      var mx = CX + hr * .8, my = cy + hr * .5;
      if (talk > .04) { var oh = hr * (.04 + .12 * talk); ctx.fillStyle = "#5d1414"; ctx.beginPath(); ctx.ellipse(mx, my + oh * .3, hr * .09, oh, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.strokeStyle = F.lip; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(mx - hr * .14, my - (smile > .5 ? hr * .05 : 0)); ctx.lineTo(mx + hr * .04, my); ctx.stroke(); }
      if (S.mustache) { ctx.strokeStyle = bc; ctx.lineCap = "round"; ctx.lineWidth = S.mustache === "thin" ? 5 : 10; ctx.beginPath(); ctx.moveTo(CX + hr * .58, my - hr * .06); ctx.quadraticCurveTo(CX + hr * .78, my - hr * .16, CX + hr * .92, my - hr * .08); ctx.stroke(); }
      if (S.hat === "cap") { var hcol = S.hatCol || "#1a237e"; ctx.fillStyle = hcol; ctx.beginPath(); ctx.ellipse(CX - hr * .05, cy - hr * .62, hr * .98, hr * .5, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(CX - hr * 1.03, cy - hr * .68, hr * 1.96, hr * .2);
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(CX + hr * 1.05, cy - hr * .5, hr * .42, hr * .09, .08, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fbc02d"; ctx.fillRect(CX - hr * 1.0, cy - hr * .7, hr * 1.9, hr * .06); }
      if (S.bindi) { ctx.fillStyle = S.bindi; ctx.beginPath(); ctx.arc(CX + hr * .83, cy - hr * .28, hr * .05, 0, 7); ctx.fill(); }
      if (S.earrings) { ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(CX - hr * .1, cy + hr * .38, hr * .09, 0, 7); ctx.fill(); }
    }
    function dHead(ctx, P) { if (P && P.side) return dHeadSide(ctx, P); var fa = (P && P.face) || {}, blink = fa.blink || 0, sad = fa.sad || 0, smile = sad ? 0 : Math.max(F.smileBase, fa.smile || 0), talk = fa.talk || 0, hc = S.hairCol || "#1b1b1b", cy = headCy;
      seg(ctx, [CX, neckY + .02 * H], [CX, chinY - .1 * hr], hr * .48, skin); // neck (overlaps the torso stub)
      if (S.hair === "jata") { ctx.fillStyle = hc; ctx.beginPath(); ctx.ellipse(CX, cy - hr * 1.25, hr * .45, hr * .55, 0, 0, Math.PI * 2); ctx.fill(); }
      // ears
      ctx.fillStyle = skinD; [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.ellipse(CX + k * hr * .86 * F.jaw, cy + hr * .08, hr * .16, hr * .24, 0, 0, Math.PI * 2); ctx.fill(); });
      // face shape (jaw)
      ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(CX, cy, hr * .86, hr * .98, 0, Math.PI, 0); ctx.bezierCurveTo(CX + hr * .86, cy + hr * .55, CX + hr * .55 * F.jaw, cy + hr * .98, CX, cy + hr * .98);
      ctx.bezierCurveTo(CX - hr * .55 * F.jaw, cy + hr * .98, CX - hr * .86, cy + hr * .55, CX - hr * .86, cy); ctx.fill();
      if (S.muzzle) { ctx.fillStyle = S.muzzle; ctx.beginPath(); ctx.ellipse(CX, cy + hr * .5, hr * .55, hr * .42, 0, 0, Math.PI * 2); ctx.fill(); }
      if (S.type === "oldman" || S.type === "oldwoman") { ctx.strokeStyle = shade(skin, .78); ctx.lineWidth = 2; for (var w = 0; w < 2; w++) { ctx.beginPath(); ctx.moveTo(CX - hr * .3, cy - hr * (.45 - w * .1)); ctx.quadraticCurveTo(CX, cy - hr * (.5 - w * .1), CX + hr * .3, cy - hr * (.45 - w * .1)); ctx.stroke(); } }
      // beard behind the mouth
      var bc = S.beardCol || hc;
      if (S.beard === "short" || S.beard === "long") { ctx.fillStyle = bc; ctx.beginPath(); ctx.moveTo(CX - hr * .84, cy + hr * .05); ctx.bezierCurveTo(CX - hr * .8, cy + hr * .8, CX - hr * .4, cy + hr * (S.beard === "long" ? 1.9 : 1.15), CX, cy + hr * (S.beard === "long" ? 2.1 : 1.18));
        ctx.bezierCurveTo(CX + hr * .4, cy + hr * (S.beard === "long" ? 1.9 : 1.15), CX + hr * .8, cy + hr * .8, CX + hr * .84, cy + hr * .05); ctx.lineTo(CX + hr * .62, cy + hr * .3); ctx.quadraticCurveTo(CX, cy + hr * .82, CX - hr * .62, cy + hr * .3); ctx.closePath(); ctx.fill(); }
      if (S.beard === "goatee") { ctx.fillStyle = bc; ctx.beginPath(); ctx.moveTo(CX - hr * .2, cy + hr * .78); ctx.quadraticCurveTo(CX, cy + hr * 1.35, CX + hr * .2, cy + hr * .78); ctx.closePath(); ctx.fill(); }
      // eyes (+ blink lids)
      R.face.eyes.forEach(function (e, i) { var ex = e[0], ey = e[1], rx = e[2], ry = e[3];
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3e2723"; ctx.beginPath(); ctx.arc(ex + (i ? -1 : 1) * rx * .08, ey + ry * .05, ry * .78, 0, 7); ctx.fill(); ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(ex + (i ? -1 : 1) * rx * .08, ey + ry * .05, ry * .4, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex + rx * .25, ey - ry * .3, ry * .2, 0, 7); ctx.fill();
        var lidB = Math.max(blink, smile > .6 ? (smile - .6) * .6 : 0);
        if (lidB > .02) { var yl = ey - ry + lidB * ry * 2.05; ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx * 1.08, ry * 1.12, 0, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = skinD; ctx.fillRect(ex - rx * 1.2, ey - ry * 1.3, rx * 2.4, yl - (ey - ry * 1.3)); ctx.restore();
          ctx.strokeStyle = "#1b1b1b"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ex - rx * 1.05, yl); ctx.quadraticCurveTo(ex, yl + ry * .35 * lidB, ex + rx * 1.05, yl); ctx.stroke(); }
        else { ctx.strokeStyle = "#1b1b1b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
        // brows
        var k = i ? 1 : -1, tilt = F.browTilt * D2R; ctx.strokeStyle = hc === "#fafafa" || hc === "#eeeeee" ? "#bdbdbd" : hc; ctx.lineWidth = 4 * F.brow + 1; ctx.beginPath();
        ctx.moveTo(ex - k * rx * .9, ey - ry * 1.7 + Math.sin(tilt) * rx * .6 - sad * ry * .7); ctx.quadraticCurveTo(ex, ey - ry * 2.15, ex + k * rx * 1.05, ey - ry * 1.75 - Math.sin(tilt) * rx * .3); ctx.stroke(); });
      if (S.glasses) { ctx.strokeStyle = "#424242"; ctx.lineWidth = 3; R.face.eyes.forEach(function (e) { ctx.beginPath(); ctx.arc(e[0], e[1], e[2] * 1.35, 0, 7); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(R.face.eyes[0][0] + R.face.eyes[0][2] * 1.35, cy); ctx.lineTo(R.face.eyes[1][0] - R.face.eyes[1][2] * 1.35, cy); ctx.stroke(); }
      // nose
      ctx.strokeStyle = shade(skin, .7); ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(CX + hr * .03, cy + hr * .08); ctx.quadraticCurveTo(CX + hr * .1, cy + hr * (.22 + .1 * F.nose), CX - hr * .05, cy + hr * (.3 + .06 * F.nose)); ctx.stroke();
      if (S.muzzle) { ctx.fillStyle = "#3e2723"; ctx.beginPath(); ctx.ellipse(CX, cy + hr * .3, hr * .12, hr * .07, 0, 0, Math.PI * 2); ctx.fill(); }
      // blush when smiling
      if (smile > .45) { ctx.fillStyle = "rgba(255,105,120," + (0.25 * (smile - .45) / .55).toFixed(3) + ")"; [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.ellipse(CX + k * hr * .5, cy + hr * .38, hr * .16, hr * .09, 0, 0, Math.PI * 2); ctx.fill(); }); }
      // mouth: talk opens it, smile curves / opens it
      var m = R.face.mouth, mx = m[0], my = m[1], mw = m[2];
      if (talk > .04) { var oh = hr * (.05 + .17 * talk), ow = mw * (.78 + .25 * smile - .1 * talk); ctx.fillStyle = "#5d1414"; ctx.beginPath(); ctx.ellipse(mx, my + oh * .3, ow, oh, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle = "#fafafa"; ctx.fillRect(mx - ow, my + oh * .3 - oh, ow * 2, oh * .38); ctx.fillStyle = "#e57373"; ctx.beginPath(); ctx.ellipse(mx, my + oh * 1.05, ow * .55, oh * .45, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      else if (smile > .5) { var sw2 = mw * (1 + .35 * smile), dp = hr * (.08 + .16 * smile); ctx.fillStyle = "#6d1b1b"; ctx.beginPath(); ctx.moveTo(mx - sw2, my - hr * .03); ctx.quadraticCurveTo(mx, my + hr * .02, mx + sw2, my - hr * .03); ctx.quadraticCurveTo(mx, my + dp * 1.6, mx - sw2, my - hr * .03); ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle = "#fafafa"; ctx.fillRect(mx - sw2, my - hr * .05, sw2 * 2, dp * .55); ctx.restore(); }
      else if (sad > .3) { ctx.strokeStyle = F.lip; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(mx - mw, my + hr * .07); ctx.quadraticCurveTo(mx, my - hr * .1, mx + mw, my + hr * .07); ctx.stroke(); }
      else { ctx.strokeStyle = F.lip; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(mx - mw * (1 + .3 * smile), my - hr * .05 * smile); ctx.quadraticCurveTo(mx, my + hr * (.03 + .22 * smile), mx + mw * (1 + .3 * smile), my - hr * .05 * smile); ctx.stroke(); }
      // mustache over the mouth
      if (S.mustache) { ctx.strokeStyle = bc; ctx.lineCap = "round"; ctx.lineWidth = S.mustache === "thin" ? 5 : 11; ctx.beginPath(); ctx.moveTo(mx - mw * 1.15, my - hr * .02); ctx.quadraticCurveTo(mx, my - hr * .2, mx + mw * 1.15, my - hr * .02); ctx.stroke();
        if (S.mustache === "curl") { ctx.lineWidth = 6; [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.arc(mx + k * mw * 1.25, my - hr * .1, hr * .08, k > 0 ? Math.PI * .5 : Math.PI * .5, k > 0 ? Math.PI * 1.6 : -Math.PI * .6, k > 0); ctx.stroke(); }); } }
      // front hair
      ctx.fillStyle = hc;
      if (S.hair === "bald") { [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.ellipse(CX + k * hr * .78, cy - hr * .1, hr * .16, hr * .36, 0, 0, Math.PI * 2); ctx.fill(); }); }
      else if (S.hair === "tuft") { ctx.beginPath(); ctx.ellipse(CX, cy - hr * .9, hr * .35, hr * .18, -.4, 0, Math.PI * 2); ctx.fill(); }
      else { var low = S.hair === "curly" ? .38 : .32; ctx.beginPath(); ctx.ellipse(CX, cy - hr * .05, hr * .93, hr * 1.02, 0, Math.PI * 1.0, 0);
        ctx.lineTo(CX + hr * .9, cy + hr * .05); ctx.quadraticCurveTo(CX + hr * .75, cy - hr * low, CX + hr * .25, cy - hr * (low + .18)); ctx.quadraticCurveTo(CX, cy - hr * (low + .05), CX - hr * .3, cy - hr * (low + .2));
        ctx.quadraticCurveTo(CX - hr * .78, cy - hr * low, CX - hr * .9, cy + hr * .05); ctx.closePath(); ctx.fill();
        if (S.hair === "curly") for (var q = 0; q < 7; q++) { var aq = Math.PI * (1.05 + q * .15); ctx.beginPath(); ctx.arc(CX + Math.cos(aq) * hr * .9, cy - hr * .05 + Math.sin(aq) * hr * .98, hr * .2, 0, 7); ctx.fill(); }
        if (S.hair === "wavy" || S.hair === "long") { [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.ellipse(CX + k * hr * .88, cy + hr * .25, hr * .14, hr * .45, 0, 0, Math.PI * 2); ctx.fill(); }); } }
      if (S.veil) { ctx.fillStyle = S.pallu || topc; ctx.beginPath(); ctx.ellipse(CX, cy - hr * .1, hr * 1.05, hr * 1.06, 0, Math.PI, 0); ctx.lineTo(CX + hr * .95, cy + hr * .2); ctx.quadraticCurveTo(CX + hr * .7, cy - hr * .6, CX, cy - hr * .66); ctx.quadraticCurveTo(CX - hr * .7, cy - hr * .6, CX - hr * .95, cy + hr * .2); ctx.closePath(); ctx.fill(); }
      // crown
      if (S.crown === "tall") { ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(CX - hr * .8, cy - hr * .5); ctx.lineTo(CX - hr * .55, cy - hr * 1.65); ctx.lineTo(CX, cy - hr * 2.05); ctx.lineTo(CX + hr * .55, cy - hr * 1.65); ctx.lineTo(CX + hr * .8, cy - hr * .5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = goldD; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = "#c62828"; ctx.beginPath(); ctx.arc(CX, cy - hr * 1.0, hr * .13, 0, 7); ctx.fill(); ctx.fillStyle = "#1e88e5"; [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.arc(CX + k * hr * .4, cy - hr * .8, hr * .08, 0, 7); ctx.fill(); }); }
      if (S.hat === "cap") { var hcol = S.hatCol || "#1a237e"; ctx.fillStyle = hcol; ctx.beginPath(); ctx.ellipse(CX, cy - hr * .62, hr * 1.02, hr * .5, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(CX - hr * 1.0, cy - hr * .68, hr * 2.0, hr * .2); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(CX + hr * .45, cy - hr * .48, hr * .75, hr * .14, -.05, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fbc02d"; ctx.fillRect(CX - hr * .98, cy - hr * .7, hr * 1.96, hr * .06); ctx.beginPath(); ctx.arc(CX, cy - hr * .82, hr * .1, 0, 7); ctx.fill(); }
      if (S.crown === "band" || S.crown === "feather") { ctx.fillStyle = gold; ctx.fillRect(CX - hr * .9, cy - hr * .62, hr * 1.8, hr * .16); ctx.fillStyle = "#c62828"; ctx.beginPath(); ctx.arc(CX, cy - hr * .54, hr * .09, 0, 7); ctx.fill(); }
      if (S.crown === "feather") { ctx.save(); ctx.translate(CX + hr * .35, cy - hr * .7); ctx.rotate(.35); ctx.fillStyle = "#2e7d32"; ctx.beginPath(); ctx.ellipse(0, -hr * .55, hr * .2, hr * .6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#1565c0"; ctx.beginPath(); ctx.ellipse(0, -hr * .75, hr * .11, hr * .17, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#ffd600"; ctx.beginPath(); ctx.arc(0, -hr * .75, hr * .05, 0, 7); ctx.fill(); ctx.restore(); }
      if (S.tilak) { ctx.strokeStyle = S.tilak; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(CX - hr * .08, cy - hr * .42); ctx.lineTo(CX - hr * .05, cy - hr * .2); ctx.moveTo(CX + hr * .08, cy - hr * .42); ctx.lineTo(CX + hr * .05, cy - hr * .2); ctx.stroke(); ctx.fillStyle = "#d50000"; ctx.fillRect(CX - 2, cy - hr * .4, 4, hr * .2); }
      if (S.bindi) { ctx.fillStyle = S.bindi; ctx.beginPath(); ctx.arc(CX, cy - hr * .3, hr * .055, 0, 7); ctx.fill(); }
      if (S.earrings) { ctx.fillStyle = gold; [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.arc(CX + k * hr * .88 * F.jaw, cy + hr * .38, hr * .09, 0, 7); ctx.fill(); }); } }
    return R;
  }

  // =====================================================================================================================
  // kinematics
  function boneOrder(R) { if (R._bo) return R._bo; var o = [], seen = {}; function add(b) { if (seen[b]) return; var p = R.bones[b].parent; if (p) add(p); seen[b] = 1; o.push(b); } Object.keys(R.bones).forEach(add); return (R._bo = o); }
  function worlds(R, P) { P = P || {}; var M = {}; boneOrder(R).forEach(function (b) { var B = R.bones[b], q = P[b] || {}, l = rotAbout(B.p, q.r || 0);
    if (!B.parent) l = mul([1, 0, 0, 1, q.x || 0, q.y || 0], l); M[b] = B.parent ? mul(M[B.parent], l) : l; }); return M; }
  function joints(R, P) { var M = worlds(R, P), J = {}; for (var b in R.bones) J[b] = ap(M[b], R.bones[b].p);
    for (var e in (R.ends || {})) if (M[e]) J[e + "End"] = ap(M[e], R.ends[e]); return J; }
  // 2-bone leg IK: hip root transform (x, y, r) + ankle target (rest ankle + offset) -> thigh / shin / foot angles
  function legIK(R, s, hip, off) { var B = R.bones, Hj = B["thigh" + s].p, Kj = B["shin" + s].p, Aj = B["foot" + s].p;
    var root = mul([1, 0, 0, 1, hip.x || 0, hip.y || 0], rotAbout(B.hip.p, hip.r || 0)), H = ap(root, Hj);
    var A = [Aj[0] + (off[0] || 0), Aj[1] + (off[1] || 0)], L1 = Math.hypot(Kj[0] - Hj[0], Kj[1] - Hj[1]), L2 = Math.hypot(Aj[0] - Kj[0], Aj[1] - Kj[1]);
    var dx = A[0] - H[0], dy = A[1] - H[1], d = Math.hypot(dx, dy), reach = (L1 + L2) * 0.9995; if (d > reach) d = reach; if (d < Math.abs(L1 - L2) + 1) d = Math.abs(L1 - L2) + 1;
    var base0 = Math.atan2(dy, dx), cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), a = Math.acos(Math.max(-1, Math.min(1, cosA))), sg = R.legBend[s];
    var t1 = base0 + sg * a, K = [H[0] + L1 * Math.cos(t1), H[1] + L1 * Math.sin(t1)], Ar = [H[0] + d * Math.cos(base0), H[1] + d * Math.sin(base0)], t2 = Math.atan2(Ar[1] - K[1], Ar[0] - K[0]);
    var r1 = (t1 - Math.atan2(Kj[1] - Hj[1], Kj[0] - Hj[0])) / D2R - (hip.r || 0), r2 = (t2 - Math.atan2(Aj[1] - Kj[1], Aj[0] - Kj[0])) / D2R - (t1 - Math.atan2(Kj[1] - Hj[1], Kj[0] - Hj[0])) / D2R;
    function w(v) { while (v > 180) v -= 360; while (v < -180) v += 360; return +v.toFixed(2); }
    r1 = w(r1); r2 = w(r2); return { thigh: r1, shin: r2, foot: w(-((hip.r || 0) + r1 + r2) + (off[2] || 0)) }; }

  // =====================================================================================================================
  // one-tap actions -> keyframe clips (per rig: legs solved by IK for that rig's bone lengths; every key is editable)
  function makeClips(R) {
    var u = (R.feet - R.top) / ADULT, C = {};
    function K(t, name, s) { var hip = { x: (s.hx || 0) * u, y: (s.hy || 0) * u, r: s.hr || 0 }, p = { hip: hip };
      p.torso = { r: s.to || 0 }; p.head = { r: s.he || 0 };
      p.armUL = { r: s.aL || 0 }; p.armLL = { r: -(s.bL || 0) }; p.handL = { r: s.wL || 0 };
      p.armUR = { r: -(s.aR || 0) }; p.armLR = { r: s.bR || 0 }; p.handR = { r: s.wR || 0 };
      if (s.raw) for (var k in s.raw) p[k] = { r: s.raw[k] };
      if (R.bones.braid) p.braid = { r: s.br || 0 }; if (R.bones.tail) p.tail = { r: s.ta || 0 };
      ["L", "R"].forEach(function (sd) { var f = s["f" + sd] || [0, 0], ik = legIK(R, sd, hip, [f[0] * u, f[1] * u, f[2] || 0]); p["thigh" + sd] = { r: ik.thigh }; p["shin" + sd] = { r: ik.shin }; p["foot" + sd] = { r: ik.foot }; });
      p.face = { blink: s.bl || 0, smile: s.sm || 0, talk: s.tk || 0 }; p.sway = { v: s.sw || 0 };
      return { t: +t.toFixed(3), name: name, p: p }; }
    function loop(len, n, f, names) { var ks = []; for (var i = 0; i <= n; i++) { var ph = (i % n) / n * Math.PI * 2; ks.push(K(len * i / n, names ? names[i % n] : "Step " + (i % n + 1), f(ph, i % n))); } return ks; }
    var P = Math.max, S = Math.sin, Co = Math.cos;
    C.idle = { len: 4, loop: 1, keys: [K(0, "Rest", {}), K(1, "Breathe in", { hy: -2, he: 1.5, aL: 1.5, aR: 1.5, bL: 3, bR: 3 }), K(1.9, "Rest", { he: .5 }), K(2.0, "Blink", { bl: 1, he: .5 }), K(2.12, "Open", { he: 0 }),
      K(3, "Breathe in", { hy: -2, he: -1.2, aL: 1, aR: 1, bL: 2, bR: 2 }), K(4, "Rest", {})] };
    C.walk = { len: 1.0, loop: 1, keys: loop(1.0, 8, function (ph) { return { hx: 7 * S(ph), hy: 5 * Co(2 * ph), hr: -1.6 * S(ph), to: .8 * S(ph), he: 1.4 * S(ph), fL: [3 * P(0, S(ph)), -28 * P(0, S(ph))], fR: [-3 * P(0, -S(ph)), -28 * P(0, -S(ph))],
      aL: 4 - 7 * S(ph), aR: 4 + 7 * S(ph), bL: 10 + 8 * P(0, -S(ph)), bR: 10 + 8 * P(0, S(ph)), br: 3 * S(ph), sw: -1.2 * S(ph) }; }, ["R contact", "L lift", "L passing", "L down", "L contact", "R lift", "R passing", "R down"]) };
    C.run = { len: 0.6, loop: 1, keys: loop(0.6, 8, function (ph) { return { hx: 9 * S(ph), hy: -8 + 12 * Co(2 * ph), hr: -2.5 * S(ph), to: -1.5 * S(ph), he: 2 * S(ph), fL: [6 * P(0, S(ph)), -62 * P(0, S(ph))], fR: [-6 * P(0, -S(ph)), -62 * P(0, -S(ph))],
      aL: 10 - 10 * S(ph), aR: 10 + 10 * S(ph), bL: 70 + 25 * S(ph), bR: 70 - 25 * S(ph), wL: -8, wR: 8, br: 7 * S(ph), sw: -2.5 * S(ph) }; }) };
    C.jump = { len: 1.4, loop: 1, keys: [K(0, "Stand", {}), K(.3, "Crouch", { hy: 75, to: 3, he: 4, aL: -12, aR: -12, bL: 18, bR: 18, sw: .5 }), K(.48, "Push off", { hy: -30, he: -3, aL: 150, aR: 150, bL: 8, bR: 8 }),
      K(.68, "In the air", { hy: -190, he: -4, fL: [-12, -235], fR: [12, -235], aL: 165, aR: 165, bL: 20, bR: 20, sm: .7, br: -6, sw: -1 }), K(.86, "Come down", { hy: -70, fL: [0, -70], fR: [0, -70], aL: 120, aR: 120, bL: 10, bR: 10, sm: .5, sw: 1 }),
      K(1.0, "Land", { hy: 65, to: 2, he: 3, aL: 25, aR: 25, bL: 20, bR: 20, sw: .6 }), K(1.4, "Stand", {})] };
    C.dance = { len: 2.0, loop: 1, keys: loop(2.0, 8, function (ph) { return { hx: 24 * S(ph), hy: 9 * (1 - Co(2 * ph)) / 2, hr: 6 * S(ph), to: -4 * S(ph), he: 6 * S(ph + .6), fL: [-6, -32 * P(0, S(ph))], fR: [6, -32 * P(0, -S(ph))],
      aL: 95 + 55 * S(ph), aR: 95 - 55 * S(ph), bL: 45 + 30 * Co(ph), bR: 45 - 30 * Co(ph), wL: 18 * S(2 * ph), wR: -18 * S(2 * ph), sm: .9, br: -8 * S(ph), sw: 2.2 * S(ph) }; }) };
    C.blink = { len: 1.2, loop: 0, keys: [K(0, "Open", {}), K(.1, "Shut", { bl: 1 }), K(.22, "Open", {}), K(.5, "Open", {}), K(.6, "Shut", { bl: 1 }), K(.72, "Open", {}), K(1.2, "Open", {})] };
    C.smile = { len: 1.6, loop: 0, keys: [K(0, "Normal", {}), K(.5, "Smile", { sm: 1, he: 2.5 }), K(1.6, "Smile", { sm: 1, he: 2.5 })] };
    C.talk = { len: 1.6, loop: 1, keys: [K(0, "Closed", { aR: 6, bR: 30 }), K(.15, "Open", { tk: .8, he: 1, aR: 10, bR: 50 }), K(.3, "Half", { tk: .25, aR: 10, bR: 55 }), K(.45, "Open", { tk: .95, he: -1, aR: 12, bR: 60, wR: 10 }),
      K(.6, "Closed", { tk: 0, aR: 10, bR: 50 }), K(.8, "Open", { tk: .7, he: 1.5, aR: 8, bR: 40 }), K(1.0, "Half", { tk: .3, aR: 6, bR: 35 }), K(1.2, "Open", { tk: .85, he: 0, aR: 8, bR: 40 }), K(1.6, "Closed", { aR: 6, bR: 30 })] };
    C.slap = { len: 1.2, loop: 0, keys: [K(0, "Rest", {}), K(.4, "Wind up", { to: 2, he: 3, raw: { armUR: -125, armLR: -35, handR: -15 } }), K(.55, "Slap", { to: -3, he: -2, sw: -1.5, raw: { armUR: -70, armLR: 45, handR: 25 } }),
      K(.75, "Follow", { to: -2, raw: { armUR: -40, armLR: 50, handR: 15 } }), K(1.2, "Rest", {})] };
    return C;
  }
  function ease(f) { return f * f * (3 - 2 * f); }
  function pose(R, clip, t) {
    var C = typeof clip === "string" ? clips(R)[clip] : clip; if (!C) return {};
    var tt = C.loop ? ((t % C.len) + C.len) % C.len : Math.max(0, Math.min(t, C.len)), Kk = C.keys, i = 0;
    while (i < Kk.length - 2 && Kk[i + 1].t <= tt) i++;
    var a = Kk[i], b = Kk[i + 1] || a, f = b.t > a.t ? (tt - a.t) / (b.t - a.t) : 0; f = Math.max(0, Math.min(1, f)); if (!C.loop || Kk.length < 8) f = ease(f);
    var out = {}, names = {}; for (var n in a.p) names[n] = 1; for (n in b.p) names[n] = 1;
    for (n in names) { var A = a.p[n] || {}, B = b.p[n] || {}, o = {}, fl = {}; for (var q in A) fl[q] = 1; for (q in B) fl[q] = 1;
      for (q in fl) { var va = A[q] || 0, vb = B[q] || 0; o[q] = va + (vb - va) * f; } out[n] = o; }
    return out;
  }
  function clips(R) { if (!R._clips) R._clips = makeClips(R); return R._clips; }

  // =====================================================================================================================
  // drawing
  function scaleOf(R, hgt, o) { return o && o.adult ? hgt / ADULT : hgt / (R.feet - R.top); }
  function baseM(R, x, yF, hgt, o) { var k = scaleOf(R, hgt, o), dir = o && o.dir < 0 ? -1 : 1; return mul([dir * k, 0, 0, k, x, yF], [1, 0, 0, 1, -R.cx, -R.feet]); }
  function draw(ctx, R, x, yF, hgt, P, o) {
    if (!R || !R.ok) return false; P = P || {}; o = o || {};
    if (o.talk != null) { P = Object.assign({}, P); P.face = Object.assign({}, P.face || {}, { talk: o.talk }); }
    if (o.blink != null) { P = Object.assign({}, P); P.face = Object.assign({}, P.face || {}, { blink: Math.max(o.blink, (P.face && P.face.blink) || 0) }); }
    if (o.side) { P = Object.assign({}, P); P.side = 1; }
    var M = worlds(R, P), BM = baseM(R, x, yF, hgt, o), k = scaleOf(R, hgt, o);
    ctx.save();
    R.layers.forEach(function (L) {
      if (o.hide && o.hide[L.n]) return;
      var m = mul(BM, M[L.bone] || I0); ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      if (R.kind === "img") drawImgLayer(ctx, R, L, P); else L.fn(ctx, P);
      ctx.restore();
      if (o.sel === L.n || o.sel === L.bone) { ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); var b = L.box; ctx.strokeStyle = "#ff3d7f"; ctx.lineWidth = 4 / k; ctx.setLineDash([10 / k, 6 / k]); ctx.strokeRect(b[0], b[1], b[2], b[3]); ctx.restore(); }
    });
    if (o.bones) { ctx.save(); ctx.transform(BM[0], BM[1], BM[2], BM[3], BM[4], BM[5]); var J = joints(R, P); ctx.lineWidth = 3 / k; ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.fillStyle = "#ffd166";
      for (var b in R.bones) { var pa = R.bones[b].parent; if (pa) { ctx.beginPath(); ctx.moveTo(J[pa][0], J[pa][1]); ctx.lineTo(J[b][0], J[b][1]); ctx.stroke(); } ctx.beginPath(); ctx.arc(J[b][0], J[b][1], 6 / k, 0, 7); ctx.fill(); } ctx.restore(); }
    ctx.restore(); return true;
  }
  function drawImgLayer(ctx, R, L, P) {
    var I = R.img[L.n], b = R.boxes[L.n];
    if (L.n === "body") { var wy = 600 - b[1], sw = (P.sway && P.sway.v) || 0, st = 6;
      if (Math.abs(sw) < .01) ctx.drawImage(I, b[0], b[1]);
      else { ctx.drawImage(I, 0, 0, b[2], wy, b[0], b[1], b[2], wy); for (var y = wy; y < b[3]; y += st) { var f = Math.pow((y - wy) / (b[3] - wy), 1.5), h = Math.min(st + 1, b[3] - y); ctx.drawImage(I, 0, y, b[2], h, b[0] + sw * 12 * f, b[1] + y, b[2], h); } }
    } else ctx.drawImage(I, b[0], b[1]);
    if (L.n === "head") meeraFace(ctx, R, P.face || {});
  }
  function rgb(a, k) { return "rgb(" + a.map(function (v) { return Math.round(Math.min(255, v * (k || 1))); }).join(",") + ")"; }
  function meeraFace(ctx, R, fa) { var c = R.face, bl = fa.blink || 0, sm = fa.smile || 0, talk = fa.talk || 0;
    bl = Math.max(bl, sm > .6 ? (sm - .6) * .5 : 0);
    if (bl > .02) c.eyes.forEach(function (e) { var ex = e[0], ey = e[1], rx = e[2], ry = e[3], yl = ey - ry + bl * ry * 2.05;
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx * 1.06, ry * 1.1, 0, 0, Math.PI * 2); ctx.clip();
      var g = ctx.createLinearGradient(0, ey - ry, 0, yl); g.addColorStop(0, rgb(c.lid, .9)); g.addColorStop(.7, rgb(c.lid)); g.addColorStop(1, rgb(c.skin, .93)); ctx.fillStyle = g; ctx.fillRect(ex - rx * 1.2, ey - ry * 1.3, rx * 2.4, yl - (ey - ry * 1.3)); ctx.restore();
      ctx.beginPath(); ctx.moveTo(ex - rx * 1.05, yl - (1 - bl) * 2); ctx.quadraticCurveTo(ex, yl + ry * .35 * bl, ex + rx * 1.1, yl - (1 - bl) * 3); ctx.lineWidth = 2.6; ctx.strokeStyle = c.lash; ctx.lineCap = "round"; ctx.stroke(); });
    var m = c.mouth;
    if (talk > .04 || sm > .15) { // cover the painted lips with soft skin, then draw the new mouth
      var g2 = ctx.createRadialGradient(m[0], m[1] + 1, 2, m[0], m[1] + 1, m[2] * 1.5); g2.addColorStop(0, rgb(c.skin, 1.0)); g2.addColorStop(.75, rgb(c.skin, 1.0)); g2.addColorStop(1, "rgba(230,157,116,0)");
      ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(m[0], m[1] + 1, m[2] * 1.5, m[3] * 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
    if (talk > .04) { var mh = m[3] + talk * 9; ctx.save(); ctx.beginPath(); ctx.ellipse(m[0], m[1] + mh * .35, m[2] * (.62 - talk * .1 + sm * .25), mh * .62, 0, 0, Math.PI * 2); ctx.fillStyle = c.lip; ctx.fill(); ctx.clip();
      ctx.fillStyle = "#f4eee8"; ctx.fillRect(m[0] - m[2], m[1] + mh * .35 - mh * .62, m[2] * 2, mh * .28); ctx.fillStyle = "rgba(220,90,90,0.8)"; ctx.beginPath(); ctx.ellipse(m[0], m[1] + mh * .85, m[2] * .35, mh * .25, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    else if (sm > .15) { var w = m[2] * (1 + .25 * sm), dp = 4 + 9 * sm; ctx.fillStyle = c.lip; ctx.beginPath(); ctx.moveTo(m[0] - w, m[1] - 3 * sm); ctx.quadraticCurveTo(m[0], m[1] + 2, m[0] + w, m[1] - 3 * sm); ctx.quadraticCurveTo(m[0], m[1] + dp * 1.5, m[0] - w, m[1] - 3 * sm); ctx.fill();
      if (sm > .5) { ctx.save(); ctx.clip(); ctx.fillStyle = "#f4eee8"; ctx.fillRect(m[0] - w, m[1] - 2, w * 2, dp * .55); ctx.restore(); }
      ctx.fillStyle = "rgba(255,110,120," + (.18 * sm).toFixed(3) + ")"; [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.ellipse(m[0] + k * 50, m[1] - 18, 16, 9, 0, 0, Math.PI * 2); ctx.fill(); }); } }
  // canvas point of a bone pivot + its parents' turn (gizmo), and of a face point (tests / film)
  function pivot(R, x, yF, hgt, P, bn, o) { var M = worlds(R, P), BM = baseM(R, x, yF, hgt, o), B = R.bones[bn], pt = ap(mul(BM, M[bn]), B.p), par = 0, b = B.parent;
    while (b) { par += (P[b] && P[b].r) || 0; b = R.bones[b].parent; } return { x: pt[0], y: pt[1], k: scaleOf(R, hgt, o), parent: par, r: (P[bn] && P[bn].r) || 0 }; }
  function facePt(R, x, yF, hgt, P, which, o) { var M = worlds(R, P), m = mul(baseM(R, x, yF, hgt, o), M.head), f = R.face;
    var p = which === "mouth" ? f.mouth : which === "eyeR" ? f.eyes[1] : f.eyes[0], q = ap(m, [p[0], p[1]]); return { x: q[0], y: q[1], r: (which === "mouth" ? p[2] * 1.6 : p[2] * 1.3) * scaleOf(R, hgt, o) }; }

  var RIGS = {};
  function load(id, cb) { var c = find(id) || CAST[0]; id = c.id;
    var R = RIGS[id]; if (!R) { R = RIGS[id] = c.kind === "img" ? meeraRig() : vecRig(c); R.cast = c; }
    if (cb) { if (R.ok) cb(R); else (R.cbs = R.cbs || []).push(cb); } return R; }

  // =====================================================================================================================
  // FILM API: an actor replays its script events at any time t (seconds) => preview, seek and export all match.
  //   var A = MMRIG2.actor("krishna", { x: 300, y: 600, h: 380, dir: 1 });
  //   A.play(0, "walk").moveTo(0, 520, 2.5).face(2.5, -1).say(3, "Arjuna, do your duty.").play(6, "dance");  A.draw(ctx, t)
  function actor(id, opt) { opt = opt || {}; var R = load(id), ev = [], hs = hash(R.id), A = {
      id: R.id, rig: R, x: opt.x || 0, y: opt.y || 0, h: opt.h || 300, dir: opt.dir < 0 ? -1 : 1, adult: opt.adult !== false,
      place: function (x, y, h) { A.x = x; if (y != null) A.y = y; if (h != null) A.h = h; return A; },
      play: function (t, action, o) { ev.push({ t: t, k: "play", a: action, loop: o && o.loop }); return A; },
      moveTo: function (t, x, dur, action) { ev.push({ t: t, k: "move", x: x, d: Math.max(.01, dur || 1), a: action || "walk" }); return A; },
      face: function (t, dir) { ev.push({ t: t, k: "face", dir: dir < 0 ? -1 : 1 }); return A; },
      say: function (t, text, dur) { var w = String(text || "").trim().split(/\s+/).filter(Boolean).length; ev.push({ t: t, k: "say", text: String(text || ""), d: dur || Math.max(.8, w * .36) }); return A; },
      emote: function (t, e) { ev.push({ t: t, k: "emote", e: e || "" }); return A; },
      clear: function () { ev.length = 0; return A; },
      events: function () { return ev.slice(); },
      state: function (t) { var s = { x: A.x, dir: A.dir, act: "idle", t0: 0, loop: 1, say: null, emote: "", moving: null };
        ev.slice().sort(function (a, b) { return a.t - b.t; }).forEach(function (e) { if (e.t > t) return;
          if (s.moving && e.t >= s.moving.t + s.moving.d) { s.x = s.moving.x; s.moving = null; }
          if (e.k === "play") { s.act = e.a; s.t0 = e.t; s.loop = e.loop; }
          else if (e.k === "move") { if (s.moving) s.x = s.moving.x0 + (s.moving.x - s.moving.x0) * Math.min(1, (e.t - s.moving.t) / s.moving.d); s.moving = { t: e.t, d: e.d, x0: s.x, x: e.x, a: e.a }; if (e.x !== s.x) s.dir = e.x > s.x ? 1 : -1; }
          else if (e.k === "face") s.dir = e.dir; else if (e.k === "say") s.say = e; else if (e.k === "emote") s.emote = e.e; });
        var act = s.act, at = t - s.t0;
        if (s.moving) { var f = (t - s.moving.t) / s.moving.d; if (f < 1) { s.x = s.moving.x0 + (s.moving.x - s.moving.x0) * f; act = s.moving.a; at = t - s.moving.t; } else { s.x = s.moving.x; if (s.act === "walk" || s.act === "run") act = "idle"; } }
        var C = clips(R)[act] || clips(R).idle; if (!C.loop && !s.loop && at > C.len) { act = act === "smile" ? "smile" : "idle"; if (act === "idle") at = at - C.len; }
        var talk = 0; if (s.say && t >= s.say.t && t < s.say.t + s.say.d) { var fr = (t - s.say.t) / s.say.d, ch = s.say.text.charAt(Math.floor(fr * s.say.text.length)) || " ";
          talk = /[\s,.!?;:।]/.test(ch) ? .08 : .25 + .75 * Math.abs(Math.sin((t - s.say.t) * 11 + hs * 6)); }
        return { x: s.x, dir: s.dir, action: act, at: at, talk: talk, emote: s.emote, saying: talk > 0 ? s.say.text : "" }; },
      pose: function (t) { var s = A.state(t), P = pose(R, s.action, s.at);
        var bl = (s.action === "blink") ? 0 : (function () { var per = 2.8 + nz(Math.floor(t / 3.3) + hs * 50) * 1.8, ph = ((t + hs * 3) % per) / per; return ph > .955 ? Math.sin((ph - .955) / .045 * Math.PI) : 0; })();
        P.face = Object.assign({ blink: 0, smile: 0, talk: 0 }, P.face || {}); P.face.blink = Math.max(P.face.blink, bl);
        if (s.talk) P.face.talk = Math.max(P.face.talk || 0, s.talk);
        if (s.emote === "smile" || s.emote === "happy") P.face.smile = Math.max(P.face.smile, .9); if (s.emote === "sad") { P.face.sad = 1; P.face.smile = 0; }
        return P; },
      draw: function (ctx, t) { var s = A.state(t); return draw(ctx, R, s.x, A.y, A.h, A.pose(t), { dir: A.sideDir || s.dir, adult: A.adult, side: !!A.sideDir }); } };
    return A; }

  window.MMRIG2 = { CAST: CAST, ACTIONS: ACTIONS, find: find, load: load, clips: clips, makeClips: makeClips, pose: pose, joints: joints, worlds: worlds,
    draw: draw, pivot: pivot, facePt: facePt, legIK: legIK, actor: actor, RIGS: RIGS, version: "artrig2-1" };
})();
