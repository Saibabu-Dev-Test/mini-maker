/* Mini Maker v133 (window.MM133) · 🦴 3D Rig mode for ready-made 3D characters (owner 2027-01-01 / 2027-01-02)
   1. RIG MODE: one entry, the 🦴 Rig button in the character box (#cebox). A full-screen editor shows the scene at the
      playhead with a dot on every body part (head, neck, chest, stomach / spine, hips, shoulders, elbows, hands / palms,
      legs, knees, feet, toes). Tap a dot (or near it) = select it (ring + the bone lit + a name chip). Drag = rotate it:
      ball joints turn in the screen plane, elbows / knees bend (drag up / down). Every part has joint limits, so a limb
      can't fold the wrong way, and bones are only rotated (FK), so nothing ever comes off its joint. Bend / Turn / Tilt
      sliders (− / + / number) give exact values. ✋ Hand tab: a curl per finger (thumb … pinky, both hands) + Open / Fist /
      Point / Peace / Thumbs up. 🙂 Face tab: blink, eyebrows (lift + tilt), eyes look, mouth open, smile, teeth, cheeks,
      hair swing. ↶ Undo, Reset part, Reset pose.
   2. KEYS: every edit writes a key at the playhead (channels c.kf["rg.<bone>.<x|y|z>"], c.kf["rg.f.<finger>_<l|r>"],
      c.kf["rg.face.<part>"], pro.js keys, eased in-out between keys), so two poses at two times play as a smooth move.
      ◆ Key = key the whole current rig pose at the playhead; 🗑 Key = delete the rig keys there; ⏮ / ⏭ jump between keys;
      ▶ plays the character's bar in the editor. The keys are also ◆ on the main timeline (tlkeys.js: drag / delete).
   3. PRESETS: Blink, Breathing, Eating, Talking join the character box's "Add at playhead" actions (mm3d ACT + the motion
      here), next to Walk / Run / Jump / Dance / …
   4. READINGS: per action number controls (− / slider / + / number / ↺ Reset / ◆ key): Walk / Run speed, stride length,
      arm swing; Jump height; Dance energy; Breathing depth + breaths per minute; Blink rate + closed time; Talking mouth
      size, speed, head move; Eating bite size, bites per minute, chewing; Idle look around + breathing; every other action
      speed + energy. Saved per character per action in c.rd[action][key]; ◆ keys it on the timeline (c.kf["rd.<action>.<key>"]).
      Live in the preview and the export (mm3d pose() → MM133.rate / clip3d / pose3d / face3d = pure functions of time). */
(function () {
  "use strict";
  var VERSION = "v133";
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function P() { return window.HSpro || {}; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
  function commit() { try { document.dispatchEvent(new Event("change")); } catch (e) {} try { window.HSundo && window.HSundo.later && window.HSundo.later(); } catch (e) {} }
  function mod() { try { return window.HS3D && window.HS3D.mod && window.HS3D.mod(); } catch (e) { return null; } }
  function redraw() { try { var m = mod(); if (m && m.invalidate) m.invalidate(); } catch (e) {} try { H().drawNow(); } catch (e) {} }
  function selChar() { var s = window.HSlayers && window.HSlayers.sel(); return s && s.kind === "char" ? s.ref : null; }
  var D2R = Math.PI / 180, PI = Math.PI;

  /* ================================================================ parts + joint limits (degrees, character space:
     x = the character's left axis (Bend: − brings a hanging limb forward), y = up (Turn), z = forward (Tilt)) */
  var AX = { x: "Bend", y: "Turn", z: "Tilt" };
  function part(b, n, L, hinge) { return { b: b, n: n, L: L, hinge: hinge || null }; }
  var PARTS = [
    part("pelvis", "Hips", { x: [-30, 30], y: [-45, 45], z: [-25, 25] }),
    part("spine_01", "Stomach / spine", { x: [-30, 45], y: [-35, 35], z: [-30, 30] }),
    part("spine_03", "Chest", { x: [-30, 40], y: [-40, 40], z: [-30, 30] }),
    part("neck_01", "Neck", { x: [-30, 30], y: [-45, 45], z: [-25, 25] }),
    part("Head", "Head", { x: [-45, 45], y: [-80, 80], z: [-40, 40] })
  ];
  ["l", "r"].forEach(function (s) {
    var N = s === "l" ? "Left " : "Right ";
    PARTS.push(part("upperarm_" + s, N + "shoulder", { x: [-160, 60], y: [-90, 90], z: [-120, 120] }));
    PARTS.push(part("lowerarm_" + s, N + "elbow", { x: [-150, 0], y: [-20, 20], z: [-20, 20] }, { ax: "x", sg: -1 })); // bends forward only
    PARTS.push(part("hand_" + s, N + "hand (palm)", { x: [-70, 70], y: [-40, 40], z: [-80, 80] }));
    PARTS.push(part("thigh_" + s, N + "leg", { x: [-120, 45], y: [-45, 45], z: [-50, 50] }));
    PARTS.push(part("calf_" + s, N + "knee", { x: [0, 150], y: [-10, 10], z: [-10, 10] }, { ax: "x", sg: 1 })); // bends backward only
    PARTS.push(part("foot_" + s, N + "foot", { x: [-45, 45], y: [-30, 30], z: [-25, 25] }));
    PARTS.push(part("ball_" + s, N + "toes", { x: [-40, 40], y: [0, 0], z: [0, 0] }));
  });
  var BYB = {}; PARTS.forEach(function (p) { BYB[p.b] = p; });
  // parents first, so a child's turn is measured after its parent moved
  var ORDER = ["pelvis", "spine_01", "spine_03", "neck_01", "Head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "ball_l", "thigh_r", "calf_r", "foot_r", "ball_r"];
  // the bone a part's "line" goes to (highlight + screen direction)
  var CHILD = { pelvis: "spine_01", spine_01: "spine_03", spine_03: "neck_01", neck_01: "Head", Head: null, upperarm_l: "lowerarm_l", lowerarm_l: "hand_l", hand_l: "middle_01_l", upperarm_r: "lowerarm_r", lowerarm_r: "hand_r", hand_r: "middle_01_r",
    thigh_l: "calf_l", calf_l: "foot_l", foot_l: "ball_l", ball_l: null, thigh_r: "calf_r", calf_r: "foot_r", foot_r: "ball_r", ball_r: null };
  var FINGERS = ["thumb", "index", "middle", "ring", "pinky"];
  var HANDPOSE = { Open: [0, 0, 0, 0, 0], Fist: [70, 100, 100, 100, 100], Point: [60, 0, 100, 100, 100], Peace: [60, 0, 0, 100, 100], "Thumbs up": [0, 100, 100, 100, 100] };
  var FACE = [
    { k: "blink", n: "Blink (eyes closed)", min: 0, max: 100, u: "%" },
    { k: "brow", n: "Eyebrows up / down", min: -100, max: 100, u: "" },
    { k: "browTilt", n: "Eyebrow tilt (angry ↔ sad)", min: -100, max: 100, u: "" },
    { k: "lookX", n: "Eyes look left / right", min: -100, max: 100, u: "" },
    { k: "lookY", n: "Eyes look down / up", min: -100, max: 100, u: "" },
    { k: "mouth", n: "Mouth open (lips)", min: 0, max: 100, u: "%" },
    { k: "smile", n: "Smile / frown", min: -100, max: 100, u: "" },
    { k: "teeth", n: "Teeth show", min: 0, max: 100, u: "%" },
    { k: "cheek", n: "Cheeks (blush)", min: 0, max: 100, u: "%" },
    { k: "hair", n: "Hair swing", min: -100, max: 100, u: "" }
  ];

  /* ================================================================ readings (per action amounts) */
  function R_(n, d, min, max, st, u) { return { n: n, d: d, min: min, max: max, st: st, u: u }; }
  var SPEED = R_("Speed", 1, 0.25, 3, 0.05, "×"), ENERGY = R_("Energy (move size)", 1, 0, 2.5, 0.05, "×");
  var READ = {
    Walk: { speed: R_("Walk speed", 1, 0.25, 3, 0.05, "×"), stride: R_("Stride length", 1, 0.3, 2, 0.05, "×"), arms: R_("Arm swing", 1, 0, 2.5, 0.05, "×"), energy: ENERGY },
    Run: { speed: R_("Run speed", 1, 0.25, 3, 0.05, "×"), stride: R_("Stride length", 1, 0.3, 2, 0.05, "×"), arms: R_("Arm swing", 1, 0, 2.5, 0.05, "×"), energy: ENERGY },
    Jump: { height: R_("Jump height", 1, 0.2, 3, 0.05, "×"), energy: ENERGY },
    Dance: { energy: R_("Dance energy", 1, 0, 2.5, 0.05, "×"), speed: R_("Dance speed", 1, 0.25, 3, 0.05, "×"), arms: R_("Arm swing", 1, 0, 2.5, 0.05, "×") },
    Breathing: { depth: R_("Breathing depth", 1, 0, 4, 0.05, "×"), bpm: R_("Breaths per minute", 16, 4, 40, 1, "/min") },
    Blink: { rate: R_("Blinks per minute", 20, 2, 80, 1, "/min"), hold: R_("Eyes closed time", 0.15, 0.05, 1, 0.01, "s") },
    Talking: { mouth: R_("Talk mouth size", 1, 0, 2.5, 0.05, "×"), speed: R_("Talk speed", 1, 0.25, 3, 0.05, "×"), head: R_("Head move", 1, 0, 3, 0.05, "×") },
    Eating: { bite: R_("Bite size (mouth)", 1, 0, 2.5, 0.05, "×"), bpm: R_("Bites per minute", 12, 3, 40, 1, "/min"), chew: R_("Chewing", 1, 0, 2.5, 0.05, "×") },
    Idle: { look: R_("Head turn (look around)", 0, 0, 60, 1, "°"), breath: R_("Breathing depth", 0, 0, 4, 0.05, "×"), energy: ENERGY }
  };
  var NOSPEED = { Jump: 1, Breathing: 1, Blink: 1, Eating: 1 };
  function readDefs(act) { if (READ[act]) return READ[act]; return { speed: SPEED, energy: ENERGY }; }
  function sampleK(keys, lt, d) { var sm = P().sample; return sm ? sm(keys, lt, d) : d; }
  // the value of one reading at the character's local time lt: its timeline keys, else the saved number, else the default
  function R(c, act, k, lt) {
    var defs = readDefs(act), df = defs[k]; if (!df) return k === "speed" || k === "energy" || k === "stride" || k === "arms" || k === "height" ? 1 : 0;
    var ch = c && c.kf && c.kf["rd." + act + "." + k]; if (ch && ch.length) return clamp(sampleK(ch, lt, df.d), df.min, df.max);
    var v = c && c.rd && c.rd[act] && c.rd[act][k]; return v == null || !isFinite(+v) ? df.d : clamp(+v, df.min, df.max);
  }

  /* ================================================================ 3D: hooks called by mm3d.js pose() */
  function rate(c, act, lt) { return NOSPEED[act] ? 1 : (readDefs(act).speed ? R(c, act, "speed", lt) : 1); }
  // mean pose of a clip per bone (quaternion average over the loop), cached: stride / arm swing / energy scale the motion
  // around it, so a bigger value = bigger swings, the same average stance
  var MEAN = new WeakMap();
  function meanOf(clip, THREE) {
    if (!clip) return null; var m = MEAN.get(clip); if (m) return m; m = {};
    clip.tracks.forEach(function (tr) {
      var mt = /^(.+)\.quaternion$/.exec(tr.name); if (!mt) return;
      var ip = tr.createInterpolant(), acc = [0, 0, 0, 0], ref = null, N = 24;
      for (var i = 0; i < N; i++) { var v = ip.evaluate(clip.duration * i / N); if (!ref) ref = [v[0], v[1], v[2], v[3]]; var sg = v[0] * ref[0] + v[1] * ref[1] + v[2] * ref[2] + v[3] * ref[3] < 0 ? -1 : 1; for (var j = 0; j < 4; j++) acc[j] += sg * v[j]; }
      m[mt[1]] = new THREE.Quaternion(acc[0], acc[1], acc[2], acc[3]).normalize();
    });
    MEAN.set(clip, m); return m;
  }
  var LEG = /^(thigh|calf|foot|ball)_[lr]$/, ARM = /^(clavicle|upperarm|lowerarm|hand)_[lr]$/, FING = /^(thumb|index|middle|ring|pinky)_/;
  var _qi = null, _qd = null;
  function amplify(b, mean, k, THREE) {
    if (!_qi) { _qi = new THREE.Quaternion(); _qd = new THREE.Quaternion(); }
    _qd.copy(mean).invert().multiply(b.quaternion); if (_qd.w < 0) { _qd.x = -_qd.x; _qd.y = -_qd.y; _qd.z = -_qd.z; _qd.w = -_qd.w; }
    var w = clamp(_qd.w, -1, 1), ang = 2 * Math.acos(w), s = Math.sqrt(1 - w * w); if (s < 1e-6 || ang < 1e-5) return;
    var na = Math.min(PI * 0.95, ang * k), sn = Math.sin(na / 2) / s;
    _qd.set(_qd.x * sn, _qd.y * sn, _qd.z * sn, Math.cos(na / 2));
    b.quaternion.copy(mean).multiply(_qd);
  }
  function clip3d(it, c, lt, act, cur, clips, THREE) {
    var d = readDefs(act); if (!d.stride && !d.arms && !d.energy) return;
    var ks = d.stride ? R(c, act, "stride", lt) : 1, ka = d.arms ? R(c, act, "arms", lt) : 1, ke = d.energy ? R(c, act, "energy", lt) : 1;
    if (Math.abs(ks - 1) < 1e-3 && Math.abs(ka - 1) < 1e-3 && Math.abs(ke - 1) < 1e-3) return;
    var first = cur && cur.list && cur.list[0]; if (!first) return; var mean = meanOf(clips[first[0]], THREE); if (!mean) return;
    for (var n in it.bones) {
      if (FING.test(n) || !mean[n]) continue;
      var k = ke * (LEG.test(n) ? ks : ARM.test(n) ? ka : 1); if (Math.abs(k - 1) < 1e-3) continue;
      amplify(it.bones[n], mean[n], k, THREE);
    }
    it.v133amp = [ks, ka, ke];
  }
  function nz(x) { var i = Math.floor(x), f = x - i, a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin((i + 1) * 12.9898) * 43758.5453; a -= Math.floor(a); b -= Math.floor(b); f = f * f * (3 - 2 * f); return (a + (b - a) * f) * 2 - 1; }
  function seedOf(c) { var s = String(c.uid || c.name || ""), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997; return h / 97; }
  // eating: raise the right hand to the mouth, bite, lower it, chew (phase 0..1 of one bite)
  function eatPhase(c, lt) { var per = 60 / R(c, "Eating", "bpm", lt); return { per: per, ph: ((lt % per) + per) % per / per }; }
  function eatLift(ph) { return ph < 0.3 ? Math.sin(ph / 0.3 * PI / 2) : ph < 0.5 ? 1 : ph < 0.75 ? Math.cos((ph - 0.5) / 0.25 * PI / 2) : 0; }
  function rigChans(c) { var o = []; if (!c || !c.kf) return o; for (var k in c.kf) if (/^rg\./.test(k) && c.kf[k] && c.kf[k].length) o.push(k); return o; }
  function rg(c, ch, lt) { var L = c.kf && c.kf[ch]; return L && L.length ? sampleK(L, lt, 0) : 0; }
  function pose3d(it, c, lt, act, u, ex, F) {
    var turn = F.turn, X = F.X, Y = F.Y, Z = F.Z;
    it.v133 = it.v133 || {};
    // Jump height: the lift of the jump (the holder above the floor) × height
    if (ex && ex.jp) { var kh = R(c, act, "height", lt); if (READ[act] || act === "Jump") { if (Math.abs(kh - 1) > 1e-3) it.holder.position.y *= kh; } it.v133.lift = it.holder.position.y; }
    // Breathing (preset) / Idle breathing: chest widens + rises, shoulders lift
    var bd = act === "Breathing" ? R(c, act, "depth", lt) : act === "Idle" ? R(c, act, "breath", lt) : 0, bpm = act === "Breathing" ? R(c, act, "bpm", lt) : 16;
    if (bd > 0) {
      var bp = 0.5 - 0.5 * Math.cos(2 * PI * lt * bpm / 60), a = 0.045 * bd * bp;
      F.sclB(it, "spine_03", 1 + a, 1 + a * 0.5, 1 + a * 1.3); F.sclB(it, "spine_02", 1 + a * 0.5, 1, 1 + a * 0.7);
      turn(it, "clavicle_l", Z, 0.06 * bd * bp); turn(it, "clavicle_r", Z, -0.06 * bd * bp); turn(it, "Head", X, -0.02 * bd * bp);
      var sb = it.bones.spine_03; it.v133.chest = sb ? +sb.scale.x.toFixed(5) : null;
    } else it.v133.chest = null;
    if (act === "Idle") { var lk = R(c, act, "look", lt); if (lk > 0) turn(it, "Head", Y, lk * D2R * nz(lt * 0.35 + seedOf(c))); }
    if (act === "Talking") { var hm = R(c, act, "head", lt), sp = R(c, act, "speed", lt); if (hm > 0) { turn(it, "Head", X, 0.05 * hm * nz(lt * 1.7 * sp + 3)); turn(it, "Head", Y, 0.09 * hm * nz(lt * 0.9 * sp + seedOf(c))); } }
    if (act === "Eating") {
      var E = eatPhase(c, lt), w = eatLift(E.ph);
      if (w > 0.01) { F.arm(it, "r", [0.2, -0.5, 0.8], [-0.45, 0.85, 0.3], w); turn(it, "Head", X, 0.08 * w); }
      var ch = R(c, act, "chew", lt); if (E.ph > 0.5 && ch > 0) turn(it, "Head", X, 0.025 * ch * Math.abs(Math.sin(lt * PI * 4)));
      it.v133.eat = +w.toFixed(3);
    }
    // 🦴 Rig keys: each part turns by its keyed Bend / Turn / Tilt (clamped to its joint limits), parents first
    var chs = rigChans(c); if (!chs.length) return;
    var A = { x: X, y: Y, z: Z };
    ORDER.forEach(function (bn) {
      var p = BYB[bn]; if (!p || !it.bones[bn]) return;
      ["x", "y", "z"].forEach(function (a) { var ch = "rg." + bn + "." + a; if (!c.kf[ch] || !c.kf[ch].length) return; var v = clamp(rg(c, ch, lt), p.L[a][0], p.L[a][1]); if (v) turn(it, bn, A[a], v * D2R); });
    });
    // fingers: curl each toward the palm (0 = straight, 100 = closed, − = bent back a little)
    ["l", "r"].forEach(function (sd) { FINGERS.forEach(function (f) { var ch = "rg.f." + f + "_" + sd; if (c.kf[ch] && c.kf[ch].length) curlFinger(it, sd, f, clamp(rg(c, ch, lt), -20, 100) / 100, F.THREE); }); });
  }
  function curlFinger(it, sd, f, k, THREE) {
    var B = it.bones, hb = B["hand_" + sd], i1 = B["index_01_" + sd], p1 = B["pinky_01_" + sd], t2 = B["thumb_02_" + sd] || B["thumb_01_" + sd]; if (!hb || !i1 || !p1 || !k) return;
    hb.updateWorldMatrix(true, true);
    var Hp = hb.getWorldPosition(new THREE.Vector3()), Av = i1.getWorldPosition(new THREE.Vector3()).sub(Hp), Bv = p1.getWorldPosition(new THREE.Vector3()).sub(Hp), n = new THREE.Vector3().crossVectors(Av, Bv).normalize();
    if (t2 && t2.getWorldPosition(new THREE.Vector3()).sub(Hp).dot(n) < 0) n.negate();
    var q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
    function bend(bn, ang) {
      var b = B[bn]; if (!b || !b.parent) return; var ch = null; for (var i = 0; i < b.children.length; i++) if (b.children[i].isBone) { ch = b.children[i]; break; }
      b.updateWorldMatrix(true, false); var p0 = b.getWorldPosition(new THREE.Vector3()), dir = ch ? ch.getWorldPosition(new THREE.Vector3()).sub(p0) : p0.clone().sub(b.parent.getWorldPosition(new THREE.Vector3()));
      var ax = new THREE.Vector3().crossVectors(dir, n); if (ax.lengthSq() < 1e-12) return; ax.normalize();
      q2.setFromAxisAngle(ax, ang); b.getWorldQuaternion(q3); q3.premultiply(q2); b.parent.getWorldQuaternion(q); b.quaternion.copy(q.invert().multiply(q3)); b.updateWorldMatrix(false, true);
    }
    if (f === "thumb") { bend("thumb_02_" + sd, k * 0.7); bend("thumb_03_" + sd, k * 0.8); }
    else { bend(f + "_01_" + sd, k * 1.0); bend(f + "_02_" + sd, k * 1.3); bend(f + "_03_" + sd, k * 0.9); }
  }
  // face: after mm3d's own faceAnim (expressions, lip-sync, its own blinks); rig keys and presets on top
  function face3d(it, c, lt, act, u, t) {
    var Pf = it.acc && it.acc.parts && it.acc.parts.face; if (!Pf || !Pf.visible) return;
    var F = Pf.userData, er = F.er, M = F.mouth, Bm = M.base, f = function (k) { return c.kf && c.kf["rg.face." + k] && c.kf["rg.face." + k].length ? sampleK(c.kf["rg.face." + k], lt, 0) : 0; };
    var bl = clamp(f("blink") / 100, 0, 1);
    if (act === "Blink") { var rt = R(c, act, "rate", lt), hold = R(c, act, "hold", lt), per = 60 / rt, ph = ((lt + 0.3) % per + per) % per; if (ph < hold) bl = Math.max(bl, Math.sin(ph / hold * PI)); }
    var brow = f("brow") / 100, tilt = f("browTilt") / 100, lx = f("lookX") / 100, ly = f("lookY") / 100, cheek = f("cheek") / 100;
    F.eyes.forEach(function (e) {
      if (bl > 0) { var c0 = (e.up.rotation.x + PI / 2) / (PI * 0.98), upC = Math.max(c0, bl); e.up.rotation.x = -PI / 2 + upC * PI * 0.98; }
      if (brow) e.brow.position.y += brow * er * 1.35;
      if (tilt) e.brow.rotation.z += e.sd * tilt * 0.75;
      if (lx || ly) { e.pg.position.set(lx * 0.6 * 0.45, ly * 0.5 * 0.42, 0); e.pg.rotation.set(-ly * 0.5 * 0.45, lx * 0.6 * 0.5, 0); }
      if (cheek > 0) { e.blush.material.opacity = Math.max(e.blush.material.opacity, 0.7 * cheek); e.blush.visible = true; }
    });
    var op0 = M.open.visible ? Math.max(0, (M.open.scale.y / Bm.y - 1) / 4) : 0, op = f("mouth") / 100 * 0.9;
    if (act === "Talking") { var ms = R(c, act, "mouth", lt), sp = R(c, act, "speed", lt), x = lt * sp; var syl = Math.abs(Math.sin(x * PI * 4.2)) * (0.55 + 0.45 * nz(x * 2.1 + 5)), gap = nz(x * 0.8 + 11) > 0.55 ? 0 : 1; op = Math.max(op, clamp(0.32 * ms * syl * gap, 0, 0.95)); }
    if (act === "Eating") { var E = eatPhase(c, lt), bt = R(c, act, "bite", lt), chw = R(c, act, "chew", lt); var bite = E.ph > 0.28 && E.ph < 0.5 ? Math.sin((E.ph - 0.28) / 0.22 * PI) : 0; var chew = E.ph >= 0.5 ? 0.09 * chw * Math.abs(Math.sin(lt * PI * 4)) : 0; op = Math.max(op, clamp(0.45 * bt * bite + chew, 0, 0.95)); }
    var teeth = f("teeth") / 100;
    if (teeth > 0.5) op = Math.max(op, 0.32);
    it.v133face = { bl: +bl.toFixed(3), op: +Math.max(op0, op).toFixed(3) };
    if (op > op0 + 1e-3) {
      var wide = M.open.visible ? M.open.scale.x / Bm.x : 1;
      M.open.visible = op > 0.06; M.open.scale.set(Bm.x * wide, Bm.y * (1 + op * 4), Bm.z); M.open.position.y = M.y - Bm.y * op * 2.2; M.arc.visible = op < 0.5;
      if (M.teeth.visible || teeth > 0.5) { M.teeth.visible = op > 0.2; M.teeth.scale.set(Bm.x * wide * 1.3, Bm.y * 1.4, Bm.z * 0.6); M.teeth.position.set(M.open.position.x, M.open.position.y + Bm.y * (op * 4) * 0.55, M.z + Bm.z * 0.55); }
    } else if (teeth > 0.5 && M.open.visible) { M.teeth.visible = true; M.teeth.scale.set(M.open.scale.x * 1.3, Bm.y * 1.4, Bm.z * 0.6); M.teeth.position.set(M.open.position.x, M.open.position.y + (M.open.scale.y - Bm.y) * 0.55, M.z + Bm.z * 0.55); }
    var sm = f("smile") / 100; if (sm && M.arc.visible) { var cu = sm * 1.25; M.arc.scale.set(M.arc.scale.x, M.w * Math.max(0.08, Math.abs(cu)) * 0.6, M.w * 0.3); M.arc.rotation.z = cu >= 0 ? PI : 0; M.arc.position.y = M.y + (cu >= 0 ? M.w * Math.abs(cu) * 0.3 : -M.w * Math.abs(cu) * 0.3); }
    var hs = f("hair") / 100, hp = it.acc.parts.hairsim; if (hp && hp.visible && hs) { hp.rotation.z = hs * 0.35; hp.rotation.x = Math.abs(hs) * 0.1; } else if (hp && !hs) { hp.rotation.z = 0; hp.rotation.x = 0; }
  }

  /* ================================================================ editing data */
  function lt0(c) { var h = H(); return +clamp((+h.S.time || 0) - (+c.a || 0), 0, Math.max(0, (+c.b || 0) - (+c.a || 0))).toFixed(3); }
  function kf(c) { if (!c.kf || typeof c.kf !== "object") c.kf = {}; return c.kf; }
  function val(c, ch) { return c.kf && c.kf[ch] && c.kf[ch].length ? sampleK(c.kf[ch], lt0(c), 0) : 0; }
  function setCh(c, ch, v) { var p = P(); if (!p.setKey) return; p.setKey(kf(c), ch, lt0(c), v); }
  function snapshot(c) { var o = { kf: {}, rd: c.rd ? JSON.parse(JSON.stringify(c.rd)) : null }; for (var k in (c.kf || {})) if (/^(rg|rd)\./.test(k)) o.kf[k] = JSON.parse(JSON.stringify(c.kf[k])); return o; }
  function restore(c, s) { var K = kf(c); Object.keys(K).forEach(function (k) { if (/^(rg|rd)\./.test(k)) delete K[k]; }); for (var k in s.kf) K[k] = s.kf[k]; if (s.rd) c.rd = s.rd; else delete c.rd; }
  var st = { open: false, c: null, sel: "lowerarm_r", tab: "body", side: "r", act: null, undo: [], playing: false, pt: 0, raf: 0, drag: null, pts: null, W: 640, H: 360, pend: false };
  function pushUndo() { if (!st.c) return; st.undo.push(snapshot(st.c)); if (st.undo.length > 60) st.undo.shift(); }
  function changed() { commit(); try { window.MMKeys && window.MMKeys.refresh(); } catch (e) {} redraw(); drawSoon(); }
  function partVal(c, bn, a) { var p = BYB[bn]; return clamp(val(c, "rg." + bn + "." + a), p.L[a][0], p.L[a][1]); }
  function setPart(c, bn, a, v) { var p = BYB[bn]; setCh(c, "rg." + bn + "." + a, Math.round(clamp(v, p.L[a][0], p.L[a][1]) * 10) / 10); }
  function keyAll(c) {
    var chs = rigChans(c); if (!chs.length) { toast("Move a part first, then ◆ Key"); return 0; }
    pushUndo(); var lt = lt0(c), vals = chs.map(function (ch) { return sampleK(c.kf[ch], lt, 0); }); chs.forEach(function (ch, i) { P().setKey(c.kf, ch, lt, vals[i]); });
    changed(); toast("◆ Rig key at " + ((+c.a || 0) + lt).toFixed(2) + " s"); return chs.length;
  }
  function rigTimes(c) { var o = []; rigChans(c).forEach(function (ch) { c.kf[ch].forEach(function (k) { if (!o.some(function (x) { return Math.abs(x - k[0]) < 0.002; })) o.push(+k[0]); }); }); return o.sort(function (a, b) { return a - b; }); }
  function delKey(c) {
    var lt = lt0(c), n = 0; pushUndo();
    rigChans(c).forEach(function (ch) { var L = c.kf[ch], m = L.length; c.kf[ch] = L.filter(function (k) { return Math.abs(k[0] - lt) >= 1 / 30; }); n += m - c.kf[ch].length; if (!c.kf[ch].length) delete c.kf[ch]; });
    if (!n) { st.undo.pop(); toast("No rig key at the playhead"); return 0; }
    changed(); toast("🗑 Rig key deleted"); return n;
  }
  function resetPart(c, bn) { pushUndo(); ["x", "y", "z"].forEach(function (a) { if (c.kf && c.kf["rg." + bn + "." + a]) setPart(c, bn, a, 0); }); changed(); }
  function resetPose(c) { pushUndo(); rigChans(c).forEach(function (ch) { P().setKey(c.kf, ch, lt0(c), 0); }); changed(); toast("Pose reset at the playhead"); }
  function undo() { var c = st.c, s = st.undo.pop(); if (!c || !s) { toast("Nothing to undo"); return false; } restore(c, s); changed(); syncPanel(); return true; }
  function setReading(c, act, k, v) {
    var df = readDefs(act)[k]; if (!df) return; v = clamp(+v, df.min, df.max); v = Math.round(v / df.st) * df.st; v = +v.toFixed(3);
    var ch = "rd." + act + "." + k; if (c.kf && c.kf[ch] && c.kf[ch].length) setCh(c, ch, v);
    c.rd = c.rd || {}; c.rd[act] = c.rd[act] || {}; c.rd[act][k] = v;
  }
  function resetReading(c, act, k) { if (c.kf) delete c.kf["rd." + act + "." + k]; if (c.rd && c.rd[act]) { delete c.rd[act][k]; if (!Object.keys(c.rd[act]).length) delete c.rd[act]; if (!Object.keys(c.rd).length) delete c.rd; } }
  function keyReading(c, act, k) { var v = R(c, act, k, lt0(c)); setCh(c, "rd." + act + "." + k, v); }

  /* ================================================================ the Rig screen */
  function css() {
    if ($("mm133css")) return; var s = document.createElement("style"); s.id = "mm133css";
    s.textContent = "#mm133{position:fixed;inset:0;z-index:9100;background:#0b0b0d;color:#fff;display:flex;flex-direction:column;font:14px/1.35 system-ui,sans-serif;touch-action:manipulation}#mm133[hidden]{display:none}" +
      "#mm133 .hd{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid #222;flex:none}#mm133 .hd b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}" +
      "#mm133x{min-width:40px;min-height:40px;border-radius:20px;border:1px solid #444;background:#1b1b20;color:#fff;font-size:18px;position:static!important}" +
      "#mm133 .bd{flex:1;display:flex;flex-direction:column;min-height:0}#mm133 .vw{position:relative;flex:none;background:#000;display:flex;justify-content:center;align-items:center}" +
      "#mm133cv{display:block;max-width:100%;max-height:100%;touch-action:none}#mm133chip{position:absolute;left:8px;top:8px;background:#ffd34d;color:#111;border-radius:12px;padding:3px 10px;font-weight:700;font-size:13px;pointer-events:none}" +
      "#mm133tip{position:absolute;left:8px;right:8px;bottom:8px;background:rgba(20,20,28,.94);border:1px solid #ffd34d;border-radius:10px;padding:8px 40px 8px 10px;font-size:13px}#mm133tip button{position:absolute;right:6px;top:6px;min-width:30px;min-height:30px;border-radius:15px;border:1px solid #555;background:#222;color:#fff}" +
      "#mm133 .pn{flex:1;overflow:auto;padding:6px 8px 12px;min-height:0}#mm133 .tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}#mm133 .tabs button[aria-pressed=true]{background:#ffd34d;color:#111}" +
      "#mm133 .tl{display:flex;align-items:center;gap:4px;padding:4px 8px;border-top:1px solid #222;flex:none;flex-wrap:wrap}#mm133 .tl input[type=range]{flex:1;min-width:120px}#mm133keys{position:relative;height:12px;flex-basis:100%;margin:0 4px}#mm133keys i{position:absolute;top:0;width:10px;height:10px;margin-left:-5px;background:#ffd34d;transform:rotate(45deg)}" +
      "#mm133 button.b{min-height:36px;min-width:36px;padding:4px 9px;border-radius:9px;border:1px solid #3a3a44;background:#1d1d24;color:#fff;font-size:13px}#mm133 button.b.go{background:#2f6bff;border-color:#2f6bff}" +
      "#mm133 .r{display:grid;grid-template-columns:minmax(90px,1.2fr) 36px minmax(80px,2fr) 36px 58px auto;align-items:center;gap:4px;margin:3px 0}#mm133 .r span{font-size:12.5px;color:#ddd}#mm133 .r output{font-variant-numeric:tabular-nums;font-size:12.5px;text-align:right}#mm133 .r .ex{display:flex;gap:3px}" +
      "#mm133 .row{display:flex;gap:5px;flex-wrap:wrap;margin:5px 0}#mm133 .note{color:#aaa;font-size:12px;margin:4px 0}#mm133 h4{margin:8px 0 3px;font-size:13px;color:#ffd34d}#mm133 .chips button[aria-pressed=true]{background:#ffd34d;color:#111}" +
      "@media (orientation:landscape){#mm133 .bd{flex-direction:row}#mm133 .vw{flex:1.35;height:auto}#mm133 .side{flex:1;display:flex;flex-direction:column;min-width:0;border-left:1px solid #222}}" +
      "@media (orientation:portrait){#mm133 .vw{height:42vh}#mm133 .side{flex:1;display:flex;flex-direction:column;min-height:0}}" +
      "#mm133open{margin:4px 0}";
    document.head.appendChild(s);
  }
  function btn(attrs, txt, cls) { return '<button type="button" class="b ' + (cls || "") + '" ' + attrs + ">" + txt + "</button>"; }
  function row(k, label, min, max, st2, v, u, extra) {
    return '<div class="r" data-k="' + esc(k) + '"><span>' + esc(label) + "</span>" + btn('data-d="-1" aria-label="Less ' + esc(label) + '"', "−") + '<input type="range" min="' + min + '" max="' + max + '" step="' + st2 + '" value="' + v + '" aria-label="' + esc(label) + '" />' + btn('data-d="1" aria-label="More ' + esc(label) + '"', "+") + "<output>" + fmt(v, u) + '</output><div class="ex">' + (extra || "") + "</div></div>";
  }
  function fmt(v, u) { v = +v; var s = Math.abs(v) >= 10 || u === "°" || u === "%" || u === "/min" || u === "" ? Math.round(v) : v.toFixed(2); return s + (u || ""); }
  function el() {
    var d = $("mm133"); if (d) return d; css();
    d = document.createElement("div"); d.id = "mm133"; d.hidden = true; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Rig mode");
    d.innerHTML = '<div class="hd"><b id="mm133ttl">🦴 Rig</b>' + btn('id="mm133undo" aria-label="Undo rig change"', "↶ Undo") + '<button type="button" id="mm133x" class="mm125x" aria-label="Close Rig mode" title="Close">✕</button></div>' +
      '<div class="bd"><div class="vw"><canvas id="mm133cv" width="640" height="360" aria-label="Rig preview: tap a dot to pick a body part, drag to rotate it"></canvas><span id="mm133chip"></span>' +
      '<div id="mm133tip" hidden>🦴 Tap a dot on the body to pick a part, then drag to rotate it (elbows and knees: drag up / down to bend). Each change is a ◆ key at the playhead; move the playhead, pose again, and it animates. ✋ Hand = fingers, 🙂 Face = blink, brows, lips, teeth, cheeks, hair; 🎚 Readings = how big / fast each action is.<button type="button" id="mm133tipx" aria-label="Close tip">✕</button></div></div>' +
      '<div class="side"><div class="pn"><div class="tabs" role="tablist">' + btn('data-tab="body" aria-pressed="true"', "🦴 Body") + btn('data-tab="hand" aria-pressed="false"', "✋ Hand") + btn('data-tab="face" aria-pressed="false"', "🙂 Face") + btn('data-tab="read" aria-pressed="false"', "🎚 Readings") + '</div><div id="mm133pn"></div></div>' +
      '<div class="tl">' + btn('id="mm133pp" aria-label="Play"', "▶") + btn('id="mm133prev" aria-label="Previous key"', "⏮") + '<input type="range" id="mm133t" min="0" max="1" step="0.01" aria-label="Playhead" />' + btn('id="mm133next" aria-label="Next key"', "⏭") + '<output id="mm133tt">0.00 s</output>' +
      btn('id="mm133key" aria-label="Key the whole pose at the playhead"', "◆ Key", "go") + btn('id="mm133del" aria-label="Delete the rig key at the playhead"', "🗑 Key") + '<div id="mm133keys" aria-hidden="true"></div></div></div></div>';
    document.body.appendChild(d);
    $("mm133x").addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); close(); });
    d.addEventListener("click", function (e) { if (e.target === d && !e.isTrusted) close(); }); // v125 Esc / Back = a click on the box
    new MutationObserver(function () { if (d.hidden && st.open) cleanup(); }).observe(d, { attributes: true, attributeFilter: ["hidden"] });
    $("mm133tipx").addEventListener("click", function () { $("mm133tip").hidden = true; });
    $("mm133undo").addEventListener("click", undo);
    d.querySelector(".tabs").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (b) setTab(b.dataset.tab); });
    $("mm133pp").addEventListener("click", function () { if (st.playing) pause(); else play(); });
    $("mm133t").addEventListener("input", function () { pause(); H().seek(+this.value); syncPanel(); drawSoon(); });
    $("mm133prev").addEventListener("click", function () { jumpKey(-1); });
    $("mm133next").addEventListener("click", function () { jumpKey(1); });
    $("mm133key").addEventListener("click", function () { if (st.c) { pause(); keyAll(st.c); syncPanel(); } });
    $("mm133del").addEventListener("click", function () { if (st.c) { pause(); delKey(st.c); syncPanel(); } });
    var pn = $("mm133pn");
    pn.addEventListener("input", function (e) { var inp = e.target; if (inp.type !== "range") return; var r = inp.closest(".r"); if (r) onRow(r, +inp.value, true); });
    pn.addEventListener("change", function (e) { if (e.target.type === "range") { st.dragRow = null; commit(); } });
    pn.addEventListener("click", onPanelClick);
    var cv = $("mm133cv");
    cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove); cv.addEventListener("pointerup", onUp); cv.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", function () { if (st.open) drawSoon(); });
    return d;
  }
  function setTab(t) { st.tab = t; Array.prototype.forEach.call(document.querySelectorAll("#mm133 [data-tab]"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.tab === t)); }); buildPanel(); }
  function actsOf(c) { var o = []; (c.acts || []).forEach(function (s) { if (s && s.act && o.indexOf(s.act) < 0) o.push(s.act); }); ["Blink", "Breathing", "Eating", "Talking", "Idle", "Walk", "Run", "Jump", "Dance"].forEach(function (a) { if (o.indexOf(a) < 0) o.push(a); }); return o; }
  function actAtHead(c) { var lt = lt0(c), a = null; (c.acts || []).forEach(function (s) { if (lt >= s.from && lt < s.to) a = s.act; }); return a; }
  function buildPanel() {
    var c = st.c, pn = $("mm133pn"); if (!c || !pn) return; var h = "";
    if (st.tab === "body") {
      var p = BYB[st.sel];
      h += '<p class="note">Tap a dot on the body (or pick below), drag on the picture to rotate. Limits keep every joint natural.</p><div class="row chips">' + PARTS.map(function (q) { return btn('data-part="' + q.b + '" aria-pressed="' + (q.b === st.sel) + '"', esc(q.n)); }).join("") + "</div>";
      h += "<h4>" + esc(p.n) + (p.hinge ? " · bends one way" : "") + "</h4>" + ["x", "y", "z"].filter(function (a) { return p.L[a][0] !== p.L[a][1]; }).map(function (a) { var v = partVal(c, p.b, a), L = p.L[a]; return row("p:" + a, AX[a], L[0], L[1], 1, v, "°"); }).join("");
      h += '<div class="row">' + btn('id="mm133rpart"', "Reset part") + btn('id="mm133rpose"', "Reset pose") + "</div>";
    } else if (st.tab === "hand") {
      h += '<div class="row chips">' + btn('data-side="l" aria-pressed="' + (st.side === "l") + '"', "Left hand") + btn('data-side="r" aria-pressed="' + (st.side === "r") + '"', "Right hand") + "</div>";
      h += '<div class="row">' + Object.keys(HANDPOSE).map(function (k) { return btn('data-hp="' + esc(k) + '"', esc(k)); }).join("") + "</div>";
      h += FINGERS.map(function (f) { return row("f:" + f, f.charAt(0).toUpperCase() + f.slice(1) + " curl", -20, 100, 1, val(c, "rg.f." + f + "_" + st.side), "%"); }).join("");
      h += '<p class="note">Wrist / palm turn: 🦴 Body → Left / Right hand (palm).</p>';
    } else if (st.tab === "face") {
      var hasFace = false; try { var it = mod() && mod().rigInst && mod().rigInst(c); hasFace = !!(it && it.acc && it.acc.parts && it.acc.parts.face && it.acc.parts.face.visible); } catch (e) {}
      if (!hasFace) h += '<p class="note">This look has no 3D cartoon face (photo / video face): face keys apply when the 3D face is shown.</p>';
      h += FACE.map(function (q) { return row("face:" + q.k, q.n, q.min, q.max, 1, val(c, "rg.face." + q.k), q.u); }).join("");
      h += '<div class="row">' + btn('id="mm133lips"', "🎤 Lip-sync from audio…") + '</div><p class="note">Lip-sync from a voice / music track lives in the character box (🙂 Cartoon face · 🎤 Lipsync); 🎚 Readings → Talking moves the lips without audio.</p>';
    } else {
      var acts = actsOf(c); if (!st.act || acts.indexOf(st.act) < 0) st.act = actAtHead(c) || acts[0];
      h += '<p class="note">Pick an action, then set how big / fast it is. Saved for this character; ◆ keys a value at the playhead so it can change over time.</p><div class="row chips">' + acts.map(function (a) { return btn('data-act="' + esc(a) + '" aria-pressed="' + (a === st.act) + '"', esc(a)); }).join("") + "</div>";
      var defs = readDefs(st.act), lt = lt0(c), has = (c.acts || []).some(function (s) { return s.act === st.act; });
      if (!has) h += '<div class="row"><span class="note">' + esc(st.act) + ' is not in this character\'s steps yet.</span>' + btn('id="mm133add"', "＋ Add at playhead") + "</div>";
      h += Object.keys(defs).map(function (k) { var df = defs[k], keyed = !!(c.kf && c.kf["rd." + st.act + "." + k] && c.kf["rd." + st.act + "." + k].length); return row("rd:" + k, df.n, df.min, df.max, df.st, R(c, st.act, k, lt), df.u, btn('data-rs="' + k + '" aria-label="Reset ' + esc(df.n) + '"', "↺") + btn('data-rk="' + k + '" aria-label="Key ' + esc(df.n) + ' at the playhead" aria-pressed="' + keyed + '"', "◆")); }).join("");
      h += '<div class="row">' + btn('id="mm133rall"', "Reset all for " + esc(st.act)) + "</div>";
    }
    pn.innerHTML = h; chip();
  }
  function syncPanel() {
    var c = st.c; if (!c) return; var pn = $("mm133pn"); if (!pn) return; var ae = document.activeElement;
    Array.prototype.forEach.call(pn.querySelectorAll(".r"), function (r) {
      var inp = r.querySelector("input"); if (inp === ae && st.dragRow === r) return; var v = rowVal(r.dataset.k);
      if (v == null) return; inp.value = v; r.querySelector("output").textContent = fmt(v, rowUnit(r.dataset.k));
    });
    var h = H(), t = +h.S.time || 0, T = $("mm133t"); T.min = (+c.a || 0).toFixed(2); T.max = (+c.b || 0).toFixed(2); if (ae !== T) T.value = t; $("mm133tt").textContent = t.toFixed(2) + " s";
    var K = $("mm133keys"), span = Math.max(0.1, c.b - c.a); K.innerHTML = rigTimes(c).map(function (x) { return '<i style="left:' + (x / span * 100).toFixed(2) + '%"></i>'; }).join("");
  }
  function rowVal(k) {
    var c = st.c, m = /^(p|f|face|rd):(.+)$/.exec(k); if (!m) return null;
    if (m[1] === "p") return partVal(c, st.sel, m[2]);
    if (m[1] === "f") return val(c, "rg.f." + m[2] + "_" + st.side);
    if (m[1] === "face") return val(c, "rg.face." + m[2]);
    return R(c, st.act, m[2], lt0(c));
  }
  function rowUnit(k) { var m = /^(p|f|face|rd):(.+)$/.exec(k); if (!m) return ""; if (m[1] === "p") return "°"; if (m[1] === "f") return "%"; if (m[1] === "face") { var q = FACE.filter(function (x) { return x.k === m[2]; })[0]; return q ? q.u : ""; } var df = readDefs(st.act)[m[2]]; return df ? df.u : ""; }
  function onRow(r, v, drag) {
    var c = st.c, k = r.dataset.k, m = /^(p|f|face|rd):(.+)$/.exec(k); if (!c || !m) return;
    if (!drag || st.dragRow !== r) { pushUndo(); st.dragRow = drag ? r : null; }
    pause();
    if (m[1] === "p") setPart(c, st.sel, m[2], v);
    else if (m[1] === "f") setCh(c, "rg.f." + m[2] + "_" + st.side, Math.round(clamp(v, -20, 100)));
    else if (m[1] === "face") { var q = FACE.filter(function (x) { return x.k === m[2]; })[0]; setCh(c, "rg.face." + m[2], Math.round(clamp(v, q.min, q.max))); }
    else setReading(c, st.act, m[2], v);
    var nv = rowVal(k); r.querySelector("input").value = nv; r.querySelector("output").textContent = fmt(nv, rowUnit(k));
    if (!drag) commit(); try { window.MMKeys && window.MMKeys.refresh(); } catch (e) {} redraw(); drawSoon(); syncKeysBar();
  }
  function syncKeysBar() { var c = st.c; if (!c) return; var K = $("mm133keys"), span = Math.max(0.1, c.b - c.a); K.innerHTML = rigTimes(c).map(function (x) { return '<i style="left:' + (x / span * 100).toFixed(2) + '%"></i>'; }).join(""); }
  function onPanelClick(e) {
    var b = e.target.closest("button"), c = st.c; if (!b || !c) return; var r = b.closest(".r");
    if (r && b.dataset.d) { var inp = r.querySelector("input"); onRow(r, +inp.value + (+b.dataset.d) * (+inp.step || 1) * (r.dataset.k.indexOf("rd:") === 0 ? 1 : 5), false); return; }
    if (b.dataset.part) { select(b.dataset.part); return; }
    if (b.dataset.side) { st.side = b.dataset.side; buildPanel(); return; }
    if (b.dataset.hp) { pushUndo(); HANDPOSE[b.dataset.hp].forEach(function (v, i) { setCh(c, "rg.f." + FINGERS[i] + "_" + st.side, v); }); changed(); buildPanel(); toast("✋ " + b.dataset.hp + " · " + (st.side === "l" ? "left" : "right") + " hand"); return; }
    if (b.dataset.act) { st.act = b.dataset.act; buildPanel(); return; }
    if (b.dataset.rs) { pushUndo(); resetReading(c, st.act, b.dataset.rs); changed(); buildPanel(); return; }
    if (b.dataset.rk) { pushUndo(); keyReading(c, st.act, b.dataset.rk); changed(); buildPanel(); toast("◆ " + readDefs(st.act)[b.dataset.rk].n + " keyed at " + (+H().S.time).toFixed(2) + " s"); return; }
    if (b.id === "mm133rall") { pushUndo(); Object.keys(readDefs(st.act)).forEach(function (k) { resetReading(c, st.act, k); }); changed(); buildPanel(); return; }
    if (b.id === "mm133rpart") { resetPart(c, st.sel); buildPanel(); return; }
    if (b.id === "mm133rpose") { resetPose(c); buildPanel(); return; }
    if (b.id === "mm133add") { addAct(c, st.act); return; }
    if (b.id === "mm133lips") { close(); setTimeout(function () { var f = $("mm7face"); if (f) { f.open = true; try { f.scrollIntoView({ block: "center" }); } catch (x) {} } }, 250); return; }
  }
  // the same "Add at playhead" button the character box has (one feature, one undo step)
  function addAct(c, a) {
    var qb = document.querySelector('#ceqa [data-qa="' + a + '"]'); if (!qb) { toast("Open the character box to add " + a); return false; }
    qb.click(); setTimeout(function () { buildPanel(); syncPanel(); drawSoon(); }, 60); return true;
  }

  /* ---------------- drawing + picking ---------------- */
  function chip() { var ch = $("mm133chip"); if (!ch) return; var p = BYB[st.sel]; ch.textContent = st.tab === "hand" ? "✋ " + (st.side === "l" ? "Left" : "Right") + " hand fingers" : st.tab === "face" ? "🙂 Face" : p ? "🦴 " + p.n : ""; }
  function drawSoon() { if (st.pend || !st.open) return; st.pend = true; requestAnimationFrame(function () { st.pend = false; draw(); }); }
  function fitCanvas() {
    var cv = $("mm133cv"), pv = $("preview"), W = pv ? pv.width : 640, Hh = pv ? pv.height : 360; if (!cv) return;
    if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
    st.W = W; st.H = Hh;
    var box = cv.parentNode.getBoundingClientRect(), k = Math.min(box.width / W, box.height / Hh) || 1; cv.style.width = Math.floor(W * k) + "px"; cv.style.height = Math.floor(Hh * k) + "px";
  }
  function draw(tOverride) {
    var c = st.c, cv = $("mm133cv"); if (!c || !cv || !st.open) return; fitCanvas();
    var ctx = cv.getContext("2d"), t = tOverride != null ? tOverride : (+H().S.time || 0);
    try { H().render(ctx, st.W, st.H, t); } catch (e) { if (window.console) console.warn("v133 render", e); }
    var m = mod(), info = m && m.rigPts ? m.rigPts(c, PARTS.map(function (p) { return p.b; }).concat(["middle_01_l", "middle_01_r", "head_end", "index_03_l", "index_03_r"])) : null; st.pts = info;
    if (!info || st.playing) return;
    var W = st.W, Hh = st.H, px = function (n) { var q = info.pts[n]; return q ? [q[0] * W, q[1] * Hh] : null; }, r = Math.max(5, Hh / 75);
    ctx.save(); ctx.lineWidth = Math.max(2, Hh / 180);
    PARTS.forEach(function (p) { var a = px(p.b), ch = CHILD[p.b] && px(CHILD[p.b]); if (a && ch) { ctx.strokeStyle = p.b === st.sel ? "#ffd34d" : "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(ch[0], ch[1]); ctx.stroke(); } });
    PARTS.forEach(function (p) { var a = px(p.b); if (!a) return; var on = p.b === st.sel; ctx.beginPath(); ctx.arc(a[0], a[1], on ? r * 1.6 : r, 0, PI * 2); ctx.fillStyle = on ? "#ffd34d" : "rgba(47,107,255,.9)"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke(); });
    ctx.restore();
  }
  function toCanvas(e) { var cv = $("mm133cv"), b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * st.W, (e.clientY - b.top) / b.height * st.H, st.W / b.width]; }
  function nearest(x, y, maxPx) { var info = st.pts; if (!info) return null; var best = null, bd = maxPx * maxPx; PARTS.forEach(function (p) { var q = info.pts[p.b]; if (!q) return; var dx = q[0] * st.W - x, dy = q[1] * st.H - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = p.b; } }); return best; }
  function select(bn) { if (!BYB[bn]) return; st.sel = bn; if (st.tab !== "body") setTab("body"); else buildPanel(); drawSoon(); }
  function onDown(e) {
    if (!st.c) return; pause(); var p = toCanvas(e), hit = nearest(p[0], p[1], 46 * p[2]);
    if (hit) { if (hit !== st.sel) select(hit); } else if (!st.pts || !st.pts.pts[st.sel]) return;
    try { e.target.setPointerCapture(e.pointerId); } catch (x) {}
    st.drag = { x: p[0], y: p[1], moved: false, undo: false }; e.preventDefault();
  }
  function onMove(e) {
    var D = st.drag, c = st.c; if (!D || !c || !st.pts) return; var p = toCanvas(e), bn = st.sel, part0 = BYB[bn], J = st.pts.pts[bn]; if (!J) return;
    if (!D.moved && Math.hypot(p[0] - D.x, p[1] - D.y) < 4 * p[2]) return;
    if (!D.undo) { pushUndo(); D.undo = true; } D.moved = true;
    if (part0.hinge) { var dy = (D.y - p[1]) / st.H * 240; setPart(c, bn, part0.hinge.ax, partVal(c, bn, part0.hinge.ax) + part0.hinge.sg * dy); }
    else {
      var jx = J[0] * st.W, jy = J[1] * st.H, a0 = Math.atan2(D.y - jy, D.x - jx), a1 = Math.atan2(p[1] - jy, p[0] - jx), da = a1 - a0; if (da > PI) da -= 2 * PI; if (da < -PI) da += 2 * PI;
      if (Math.hypot(p[0] - jx, p[1] - jy) < 8 * p[2]) { D.x = p[0]; D.y = p[1]; return; }
      var v = st.pts.view, deg = da / D2R; ["x", "y", "z"].forEach(function (a, i) { if (Math.abs(v[i]) > 0.05) setPart(c, bn, a, partVal(c, bn, a) + deg * v[i]); });
    }
    D.x = p[0]; D.y = p[1]; redraw(); drawSoon(); syncPanel();
  }
  function onUp() { var D = st.drag; st.drag = null; if (D && D.moved) { commit(); try { window.MMKeys && window.MMKeys.refresh(); } catch (e) {} syncPanel(); } }

  /* ---------------- play / keys ---------------- */
  function play() { var c = st.c; if (!c) return; st.playing = true; $("mm133pp").textContent = "❚❚"; $("mm133pp").setAttribute("aria-label", "Pause"); var t0 = performance.now(), s0 = +H().S.time || c.a; if (s0 >= c.b - 0.05) s0 = c.a;
    (function loop() { if (!st.playing || !st.open) return; var t = s0 + (performance.now() - t0) / 1000; if (t >= c.b) { t = c.a; s0 = c.a; t0 = performance.now(); } st.pt = t; draw(t); $("mm133tt").textContent = t.toFixed(2) + " s"; $("mm133t").value = t; st.raf = requestAnimationFrame(loop); })(); }
  function pause() { if (!st.playing) return; st.playing = false; cancelAnimationFrame(st.raf); var b = $("mm133pp"); if (b) { b.textContent = "▶"; b.setAttribute("aria-label", "Play"); } try { H().seek(st.pt); } catch (e) {} syncPanel(); drawSoon(); }
  function jumpKey(dir) { var c = st.c; if (!c) return; pause(); var lt = lt0(c), T = rigTimes(c), n = null; T.forEach(function (x) { if (dir > 0 ? x > lt + 0.01 && n == null : x < lt - 0.01) n = x; }); if (n == null) { toast(dir > 0 ? "No later key" : "No earlier key"); return; } H().seek((+c.a || 0) + n); syncPanel(); drawSoon(); }

  /* ---------------- open / close ---------------- */
  function open(c) {
    c = c || selChar(); if (!c || !c.o) { toast("Select a character first, then 🦴 Rig"); return false; }
    var h = H(); if (h.S.playing) try { h.setPlaying(false); } catch (e) {}
    if (!(window.HS3D && window.HS3D.on())) { var b3 = $("v3_3d"); if (b3) b3.click(); toast("🦴 Rig works on the 3D character: 3D view is on"); }
    var t = +h.S.time || 0; if (t < c.a || t > c.b) h.seek((+c.a || 0) + Math.min(0.5, (c.b - c.a) / 2));
    var d = el(); st.c = c; st.open = true; st.undo = []; d.hidden = false;
    $("mm133ttl").textContent = "🦴 Rig · " + (c.name || "Character");
    var first = false; try { first = !localStorage.getItem("mm-v133-tip"); localStorage.setItem("mm-v133-tip", "1"); } catch (e) {}
    $("mm133tip").hidden = !first;
    setTab(st.tab || "body"); syncPanel();
    var tries = 0; (function wait() { if (!st.open) return; if (window.HS3D && window.HS3D.ready()) { draw(); if (!st.pts && tries++ < 40) setTimeout(wait, 250); else { buildPanel(); syncPanel(); } } else if (tries++ < 120) setTimeout(wait, 250); })();
    return true;
  }
  function close() { var d = $("mm133"); if (d && !d.hidden) d.hidden = true; cleanup(); }
  function cleanup() { if (!st.open) return; pause(); st.open = false; st.drag = null; redraw(); }

  /* ---------------- entry: 🦴 Rig in the character box + the new presets in "Add at playhead" ---------------- */
  function mount() {
    var ce = $("cebox"); if (!ce) return false;
    if (!$("mm133open")) {
      css(); var b = document.createElement("button"); b.type = "button"; b.id = "mm133open"; b.className = "x-btn x-btn--small"; b.textContent = "🦴 Rig";
      b.title = "Rig mode: tap a body part, drag to rotate, ◆ keys, fingers, face, readings"; b.setAttribute("aria-label", "Rig mode: pose every body part, fingers and face, keys and readings");
      var box = $("mm7box"); if (box) box.parentNode.insertBefore(b, box); else { var chips = ce.querySelector(".x-chips"); if (chips) chips.parentNode.insertBefore(b, chips.nextSibling); else ce.appendChild(b); }
      b.addEventListener("click", function () { open(); });
    }
    var qa = $("ceqa");
    if (qa && !qa.querySelector('[data-qa="Breathing"]')) {
      var firstGrp = qa.querySelectorAll(".x-chips")[0], lab = document.createElement("p"); lab.className = "x-note"; lab.textContent = "Face & breath";
      var g = document.createElement("div"); g.className = "x-chips"; g.innerHTML = ["Blink", "Breathing", "Eating", "Talking"].map(function (a) { return '<button class="x-btn x-btn--small" type="button" data-qa="' + a + '">' + a + "</button>"; }).join("");
      if (firstGrp && firstGrp.nextSibling) { firstGrp.parentNode.insertBefore(lab, firstGrp.nextSibling); lab.parentNode.insertBefore(g, lab.nextSibling); } else qa.appendChild(lab), qa.appendChild(g);
    }
    return !!$("mm133open") && !!qa;
  }
  (function boot() { if (!mount()) setTimeout(boot, 400); else setTimeout(mount, 1500); })();
  setInterval(function () { if (st.open && !st.playing && !st.drag) syncPanel(); }, 500);

  window.MM133 = { VERSION: VERSION, PARTS: PARTS, READ: READ, FACE: FACE, FINGERS: FINGERS, R: R, rate: rate, clip3d: clip3d, pose3d: pose3d, face3d: face3d,
    open: open, close: close, isOpen: function () { return st.open; }, state: function () { return st; }, select: select, setTab: setTab,
    setPart: function (c, bn, a, v) { pushUndo(); setPart(c, bn, a, v); changed(); }, partVal: partVal, keyAll: keyAll, delKey: delKey, undo: undo, resetPose: resetPose,
    setReading: function (c, act, k, v) { setReading(c, act, k, v); changed(); }, resetReading: resetReading, rigTimes: rigTimes, draw: draw, addAct: addAct };
})();
