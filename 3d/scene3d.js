/* Mini Maker v127 · 3D Scene mode (window.MM127 in v127.js drives it).
   Several rigged people (A, B, C, D …) act out a text script: turn to, walk to, walk N steps, run to, sit, stand, kick,
   point at (warning), wave, say, wait. Skinned CC0 Quaternius bodies (body_m.glb / body_f.glb) + Quaternius Universal
   Animation Library clips (anims.glb + scene_anims.glb), one THREE.AnimationMixer per person, every clip change is a
   cross-fade. Bones are only rotated by clips / aim (plus the clip's own pelvis translation), so limbs never stretch.
   Turning in place = Turn90 / Turn180 stepping clips while the body yaws with an ease (feet step, no sliding snap).
   Pointing / waving / head look = bone aim on top of the clip (upper arm → forearm → hand aimed AT the named person).
   The world is stepped by step(dt): play() runs it from requestAnimationFrame, pause freezes it (mixers stop too). */
import * as THREE from "./three.module.min.js";
import { GLTFLoader } from "./GLTFLoader.min.js";
import { clone as skClone } from "./SkeletonUtils.min.js";
import { MeshoptDecoder } from "./meshopt_decoder.module.js";

var BASE = new URL(".", import.meta.url).href;
var MOBILE = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || "");
var loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
function load(f) { return new Promise(function (ok, no) { loader.load(BASE + f, ok, undefined, no); }); }

var LOOKS = [
  { key: "m", shirt: "#1f6fd6", pants: "#2a2f3b", shoes: "#151515", hair: ["Hair_SimpleParted"], hc: "#2b1d14" },
  { key: "f", shirt: "#d6345a", pants: "#34406a", shoes: "#f2f2f2", hair: ["Hair_Long"], hc: "#1a1210" },
  { key: "m", shirt: "#2f9b57", pants: "#b89f78", shoes: "#3b2a1e", hair: ["Hair_Buzzed", "Hair_Beard"], hc: "#141010" },
  { key: "f", shirt: "#f0b429", pants: "#222326", shoes: "#8a1c1c", hair: ["Hair_Buns"], hc: "#5a3420" },
  { key: "m", shirt: "#7b4bd1", pants: "#3d3d3d", shoes: "#151515", hair: ["Hair_Buzzed"] },
  { key: "f", shirt: "#1fb5b0", pants: "#2a2f3b", shoes: "#151515", hair: ["Hair_BuzzedFemale"] },
  { key: "m", shirt: "#e0702a", pants: "#24324a", shoes: "#151515", hair: ["Hair_SimpleParted", "Hair_Beard"] },
  { key: "f", shirt: "#ececec", pants: "#5a2b2b", shoes: "#151515", hair: ["Hair_Long"] }];
var LCOL = ["#1f6fd6", "#d6345a", "#2f9b57", "#e0a400", "#7b4bd1", "#1fb5b0", "#e0702a", "#9e9e9e"];

var BODY = {}, CLIPS = {}, MANN_PELVIS = 0.9167, FIST = {}, ready = null;
var SHIRT = /^(spine_0\d|clavicle_|upperarm_|lowerarm_|neck_01)/, PANTS = /^(pelvis|thigh_|calf_|root)/, SHOES = /^(foot_|ball_)/;
function regions(mesh) {
  var g = mesh.geometry; if (g.getAttribute("cw")) return;
  var si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), n = si.count, A = new Float32Array(n * 3), bones = mesh.skeleton.bones;
  var cls = bones.map(function (b) { return b.name === "neck_01" ? -1 : SHIRT.test(b.name) ? 0 : PANTS.test(b.name) ? 1 : SHOES.test(b.name) ? 2 : -1; });
  for (var i = 0; i < n; i++) for (var k = 0; k < 4; k++) { var w = sw.getComponent(i, k), c = cls[si.getComponent(i, k)]; if (w && c >= 0) A[i * 3 + c] += w; }
  g.setAttribute("cw", new THREE.BufferAttribute(A, 3));
}
function bodyMat(src, look) {
  var m = new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.78, metalness: 0 });
  var U = { uShirt: { value: new THREE.Color(look.shirt) }, uPants: { value: new THREE.Color(look.pants) }, uShoes: { value: new THREE.Color(look.shoes) } };
  m.userData.U = U;
  m.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 cw; varying vec3 vCw;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCw = cw;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCw; uniform vec3 uShirt; uniform vec3 uPants; uniform vec3 uShoes;")
      .replace("#include <map_fragment>", [
        "#include <map_fragment>",
        "{ float lm = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));",
        "  float ws = smoothstep(0.35, 0.65, vCw.x), wp = smoothstep(0.35, 0.65, vCw.y), wf = smoothstep(0.35, 0.65, vCw.z);",
        "  float det = 0.82 + 0.36 * clamp(lm * 1.6, 0.0, 1.0);",
        "  diffuseColor.rgb = mix(diffuseColor.rgb, uShirt * det, ws);",
        "  diffuseColor.rgb = mix(diffuseColor.rgb, uPants * det, wp * (1.0 - ws));",
        "  diffuseColor.rgb = mix(diffuseColor.rgb, uShoes * (0.9 + 0.2 * lm), wf); }"].join("\n"));
  };
  m.customProgramCacheKey = function () { return "mm127body"; };
  return m;
}

function init() {
  if (ready) return ready;
  ready = Promise.all([load("body_m.glb"), load("body_f.glb"), load("anims.glb"), load("scene_anims.glb")]).then(function (r) {
    r[2].scene.traverse(function (o) { if (o.name === "pelvis") MANN_PELVIS = o.position.length(); });
    var all = r[2].animations.concat(r[3].animations);
    [["m", r[0]], ["f", r[1]]].forEach(function (p) {
      var g = p[1], pel = null;
      g.scene.traverse(function (o) { if (o.name === "pelvis" && o.isBone) pel = o; if (o.isSkinnedMesh) { o.frustumCulled = false; if (/Superhero|Retopology/.test(o.name) || /Superhero/.test(o.material.name)) regions(o); } });
      g.scene.updateMatrixWorld(true);
      var box = new THREE.Box3().setFromObject(g.scene), k = pel ? pel.position.length() / MANN_PELVIS : 1;
      CLIPS[p[0]] = {};
      all.forEach(function (c) {
        var cc = c.clone();
        cc.tracks = cc.tracks.filter(function (t) { return t.name !== "root.position"; });
        cc.tracks.forEach(function (t) { if (t.name === "pelvis.position") for (var i = 0; i < t.values.length; i++) t.values[i] *= k; });
        CLIPS[p[0]][c.name] = cc;
      });
      BODY[p[0]] = { gltf: g, h: box.max.y };
    });
    // a fist (Punch_Jab, mid punch) for the pointing hand: middle / ring / pinky / thumb curled, index straight
    var pj = r[2].animations.filter(function (c) { return c.name === "Punch_Jab"; })[0];
    if (pj) pj.tracks.forEach(function (t) {
      var m = /^((middle|ring|pinky|thumb)_0[123]_r)\.quaternion$/.exec(t.name); if (!m) return;
      var v = t.createInterpolant().evaluate(Math.min(pj.duration, 0.35)); FIST[m[1]] = new THREE.Quaternion(v[0], v[1], v[2], v[3]).normalize();
    });
    // stride speeds (m / s at timeScale 1) of the in-place loops, from the foot sweep, so the feet do not slide
    STRIDE.Walk_Loop = strideOf("m", "Walk_Loop", 1.25); STRIDE.Jog_Fwd_Loop = strideOf("m", "Jog_Fwd_Loop", 3.0);
    return true;
  });
  return ready;
}
var STRIDE = {};
function strideOf(key, name, def) {
  try {
    var B = BODY[key], root = skClone(B.gltf.scene), mx = new THREE.AnimationMixer(root), c = CLIPS[key][name], a = mx.clipAction(c); a.play();
    var foot = null; root.traverse(function (o) { if (o.name === "foot_l" && o.isBone) foot = o; });
    var lo = Infinity, hi = -Infinity, v = new THREE.Vector3(), N = 40;
    for (var i = 0; i <= N; i++) { mx.setTime(c.duration * i / N); root.updateMatrixWorld(true); foot.getWorldPosition(v); lo = Math.min(lo, v.z); hi = Math.max(hi, v.z); }
    var s = 2 * (hi - lo) / c.duration; mx.stopAllAction();
    return s > 0.3 && s < 8 ? s : def;
  } catch (e) { return def; }
}

/* ---------- world ---------- */
var W = null;
function makeWorld(canvas) {
  var LITE = !!window.MM_LITE; // v129: Lite mode (weak phone): pixel ratio 1, no antialias, no shadows
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !LITE, powerPreference: "high-performance" });
  renderer.setPixelRatio(LITE ? 1 : Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene(); scene.background = new THREE.Color("#9fc4e8"); scene.fog = new THREE.Fog("#9fc4e8", 18, 45);
  var cam = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  var hemi = new THREE.HemisphereLight(0xdfefff, 0x5d5140, 1.15); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff1dc, 2.4); sun.position.set(4, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 30; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);
  // ground: soft paved plaza with a faint tile grid (canvas texture)
  var cv = document.createElement("canvas"); cv.width = cv.height = 256; var x = cv.getContext("2d");
  x.fillStyle = "#b9b2a4"; x.fillRect(0, 0, 256, 256);
  for (var i = 0; i < 900; i++) { x.fillStyle = "rgba(" + (90 + Math.random() * 60 | 0) + "," + (85 + Math.random() * 50 | 0) + ",70," + (Math.random() * 0.08) + ")"; x.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
  x.strokeStyle = "rgba(80,72,60,0.35)"; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256);
  var tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(30, 30); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  var ground = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  var grass = new THREE.Mesh(new THREE.RingGeometry(9, 60, 64), new THREE.MeshStandardMaterial({ color: "#6f9a4b", roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = 0.003; scene.add(grass);
  return { renderer: renderer, scene: scene, cam: cam, sun: sun, camC: new THREE.Vector3(0, 1, 0), camD: 8, camInit: false };
}

/* ---------- people ---------- */
var PEOPLE = {}, ORDER = [];
var TMPV = new THREE.Vector3(), TMPV2 = new THREE.Vector3(), TMPQ = new THREE.Quaternion(), TMPQ2 = new THREE.Quaternion();
function makePerson(L, idx) {
  var look = LOOKS[idx % LOOKS.length], B = BODY[look.key], root = skClone(B.gltf.scene), bones = {};
  root.traverse(function (o) {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh) {
      o.frustumCulled = false; o.castShadow = true;
      var nm = o.name || "";
      if (o.geometry.getAttribute("cw")) o.material = bodyMat(o.material, look);
      else if (/^Hair_/.test(nm)) { o.visible = look.hair.indexOf(nm) >= 0; o.material = o.material.clone(); o.material.color.set(look.hc || "#2b1d14"); o.material.roughness = 0.6; }
    }
    if (o.isMesh && /^Hair_/.test(o.name)) o.visible = look.hair.indexOf(o.name) >= 0;
  });
  var holder = new THREE.Group(); holder.add(root); W.scene.add(holder);
  root.updateMatrixWorld(true);
  // which way the body faces in its own space (toes ahead of the ankles): yaw 0 = facing +Z
  var fa = bones.foot_l.getWorldPosition(new THREE.Vector3()), ba = bones.ball_l.getWorldPosition(new THREE.Vector3());
  root.rotation.y = ba.z - fa.z >= 0 ? 0 : Math.PI;
  var rest = {}; Object.keys(bones).forEach(function (k) { rest[k] = bones[k].quaternion.clone(); });
  var P = { L: L, idx: idx, look: look, holder: holder, root: root, bones: bones, rest: rest, mixer: new THREE.AnimationMixer(root), acts: {}, cur: null,
    pos: new THREE.Vector2(), yaw: 0, sit: false, h: B.h, aim: { w: 0, goal: 0, kind: "", tgt: null }, head: { w: 0, goal: 0, tgt: null }, bubble: null, bubbleT: 0 };
  // bone pairs whose length must stay constant (no stretching / breaking)
  P.pairs = [["upperarm_l", "lowerarm_l"], ["lowerarm_l", "hand_l"], ["upperarm_r", "lowerarm_r"], ["lowerarm_r", "hand_r"], ["thigh_l", "calf_l"], ["calf_l", "foot_l"],
    ["thigh_r", "calf_r"], ["calf_r", "foot_r"], ["spine_03", "neck_01"], ["neck_01", "Head"], ["clavicle_r", "upperarm_r"], ["pelvis", "spine_01"]].filter(function (p) { return bones[p[0]] && bones[p[1]]; });
  P.len = P.pairs.map(function () { return { min: Infinity, max: -Infinity }; });
  play(P, "Idle_Loop", { fade: 0 });
  P.mixer.update(Math.random() * 2); // not all in step
  return P;
}
function act(P, name) {
  var a = P.acts[name]; if (a) return a;
  var c = CLIPS[P.look.key][name]; if (!c) return null;
  a = P.acts[name] = P.mixer.clipAction(c); return a;
}
// cross-fade to a clip. once: play one time and hold the last frame (clampWhenFinished)
function play(P, name, o) {
  o = o || {}; var fade = o.fade == null ? 0.28 : o.fade, a = act(P, name); if (!a) return null;
  if (P.cur === name && !o.restart) { if (o.ts != null) a.timeScale = o.ts; return a; }
  var prev = P.cur ? P.acts[P.cur] : null;
  a.reset(); a.enabled = true; a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once;
  a.timeScale = o.ts == null ? 1 : o.ts; a.setEffectiveWeight(1);
  if (o.at) a.time = o.at;
  if (prev && prev !== a && fade > 0) { a.fadeIn(fade); prev.fadeOut(fade); } else if (prev && prev !== a) prev.stop();
  a.play(); P.cur = name; return a;
}
function clipT(P) { var a = P.cur && P.acts[P.cur]; return a ? { t: a.time, d: a.getClip().duration / Math.abs(a.timeScale || 1), raw: a.getClip().duration, done: !a.isRunning() || a.time >= a.getClip().duration - 1e-3 } : null; }

var LAYOUT = function (n) { var out = [], gap = n <= 4 ? 1.6 : 1.35; for (var i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * gap, (i % 2 ? -0.5 : 0) * (n > 4 ? 1 : 0.6)]); return out; };
function ensure(letters) {
  letters = letters.slice().sort();
  ORDER.forEach(function (L) { if (letters.indexOf(L) < 0) { W.scene.remove(PEOPLE[L].holder); delete PEOPLE[L]; } });
  ORDER = letters;
  letters.forEach(function (L, i) { if (!PEOPLE[L]) PEOPLE[L] = makePerson(L, L.charCodeAt(0) - 65); });
  resetPlaces();
}
function resetPlaces() {
  var lay = LAYOUT(ORDER.length);
  ORDER.forEach(function (L, i) {
    var P = PEOPLE[L]; P.pos.set(lay[i][0], lay[i][1]); P.yaw = 0; P.sit = false; P.aim.w = P.aim.goal = 0; P.head.w = P.head.goal = 0; P.bubbleT = 0;
    P.mixer.stopAllAction(); P.cur = null; play(P, "Idle_Loop", { fade: 0 }); P.mixer.update(0.37 * i);
    P.len.forEach(function (l) { l.min = Infinity; l.max = -Infinity; });
    place(P);
  });
}
function place(P) { P.holder.position.set(P.pos.x, 0, P.pos.y); P.holder.rotation.y = P.yaw; }
function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function yawTo(P, Q) { return Math.atan2(Q.pos.x - P.pos.x, Q.pos.y - P.pos.y); }
function dist(P, Q) { return Math.hypot(Q.pos.x - P.pos.x, Q.pos.y - P.pos.y); }
function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

/* ---------- aim layer (after the mixer): point / wave / head look ---------- */
function aimBone(b, axisLocal, target, w) {
  if (!b || w <= 0) return;
  b.updateWorldMatrix(true, false);
  var bp = TMPV.setFromMatrixPosition(b.matrixWorld), wq = b.getWorldQuaternion(TMPQ);
  var cur = axisLocal.clone().applyQuaternion(wq).normalize(), want = TMPV2.copy(target).sub(bp).normalize();
  var d = new THREE.Quaternion().setFromUnitVectors(cur, want); d.slerp(new THREE.Quaternion(), 1 - w);
  var nw = d.multiply(wq), pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  b.quaternion.copy(pq.multiply(nw)); b.updateMatrixWorld(true);
}
function axisOf(P, n, child) { return P.bones[child].position.clone().normalize(); }
function chestOf(Q, out) { var b = Q.bones.spine_03 || Q.bones.pelvis; b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld); }
function headOf(Q, out) { var b = Q.bones.Head; b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld); }
function aimLayer(P, t) {
  var A = P.aim, H = P.head;
  if (A.w > 0.001) {
    var bn = P.bones, R = "_r";
    if (A.kind === "point" && A.tgt) {
      var tg = chestOf(A.tgt, new THREE.Vector3()); tg.y += 0.12;
      if (A.warn) tg.y += 0.1 * Math.sin(t * Math.PI * 2 * 2.2) * Math.min(1, A.w * 1.5); // the warning wag: finger up / down
      var lw = A.w;
      aimBone(bn["upperarm" + R], axisOf(P, "upperarm" + R, "lowerarm" + R), tg, lw);
      aimBone(bn["lowerarm" + R], axisOf(P, "lowerarm" + R, "hand" + R), tg, lw);
      aimBone(bn["hand" + R], axisOf(P, "hand" + R, "index_01" + R), tg, lw * 0.9);
      ["index_01", "index_02", "index_03"].forEach(function (f) { var b = bn[f + R]; if (b) b.quaternion.slerp(P.rest[f + R], lw); });
      ["middle", "ring", "pinky", "thumb"].forEach(function (f) { for (var k = 1; k <= 3; k++) { var n = f + "_0" + k + R, b = bn[n]; if (b && FIST[n]) b.quaternion.slerp(FIST[n], lw); } });
    } else if (A.kind === "wave") {
      var sh = bn["upperarm" + R]; sh.updateWorldMatrix(true, false);
      var sp = new THREE.Vector3().setFromMatrixPosition(sh.matrixWorld), fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), rt = new THREE.Vector3(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
      if (A.tgt) { var dq = new THREE.Vector3(A.tgt.pos.x - P.pos.x, 0, A.tgt.pos.y - P.pos.y).normalize(); fw.lerp(dq, 0.5).normalize(); }
      var el = sp.clone().addScaledVector(rt, 0.26).addScaledVector(fw, 0.12).add(new THREE.Vector3(0, 0.08, 0));
      var sw = Math.sin(t * Math.PI * 2 * 1.6) * 0.16;
      var hd = el.clone().add(new THREE.Vector3(0, 0.3, 0)).addScaledVector(rt, sw).addScaledVector(fw, 0.05);
      aimBone(sh, axisOf(P, "upperarm" + R, "lowerarm" + R), el, A.w);
      aimBone(bn["lowerarm" + R], axisOf(P, "lowerarm" + R, "hand" + R), hd, A.w);
      aimBone(bn["hand" + R], axisOf(P, "hand" + R, "middle_01" + R), hd.clone().add(new THREE.Vector3(0, 0.3, 0)), A.w * 0.8);
      ["index", "middle", "ring", "pinky"].forEach(function (f) { for (var k = 1; k <= 3; k++) { var n = f + "_0" + k + R, b = bn[n]; if (b) b.quaternion.slerp(P.rest[n], A.w * 0.8); } });
    }
  }
  if (H.w > 0.001 && H.tgt) {
    var hb = P.bones.Head, nb = P.bones.neck_01, tp = headOf(H.tgt, new THREE.Vector3());
    // the face looks along the body's forward: in the head's own space that is the bind-pose forward
    if (!P.headFw) { P.root.updateMatrixWorld(true); var q0 = hb.getWorldQuaternion(new THREE.Quaternion()).invert(), f0 = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); P.headFw = f0.applyQuaternion(q0).normalize(); var qn = nb.getWorldQuaternion(new THREE.Quaternion()).invert(); P.neckFw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)).applyQuaternion(qn).normalize(); }
    // limit to what a neck can do: keep the look within ~70° of the body's facing
    var dy = wrap(yawTo(P, H.tgt) - P.yaw); var lim = Math.max(0, 1 - Math.max(0, Math.abs(dy) - 1.2) / 0.6);
    aimBone(nb, P.neckFw, tp, H.w * 0.4 * lim); aimBone(hb, P.headFw, tp, H.w * 0.7 * lim);
  }
}

/* ---------- actions (each = { step(dt) → true when done }) ---------- */
var SIM = { prog: [], line: -1, tasks: [], t: 0, lineT: 0, done: true, onLine: null, onEnd: null, playing: false };
function blockers(P, dir, speedSlow) {
  // steer round the other people in the way (simple local avoidance)
  var out = dir.clone();
  ORDER.forEach(function (L) {
    var Q = PEOPLE[L]; if (Q === P || Q === P.goalP) return;
    var rel = new THREE.Vector2(Q.pos.x - P.pos.x, Q.pos.y - P.pos.y), ahead = rel.dot(dir); if (ahead < 0 || ahead > 2.2) return;
    var side = rel.x * dir.y - rel.y * dir.x, lat = Math.abs(side); if (lat > 0.75) return;
    var push = (0.75 - lat) / 0.75 * (1 - ahead / 2.2) * 1.6, s = side >= 0 ? -1 : 1; // perpendicular, away from Q
    out.x += s * dir.y * push; out.y += s * -dir.x * push;
  });
  return out.normalize();
}
function turnTask(P, getYaw, o) {
  o = o || {}; var st = null;
  return { P: P, step: function (dt) {
    if (!st) {
      var want = getYaw(), d = wrap(want - P.yaw), ad = Math.abs(d);
      st = { y0: P.yaw, d: d, t: 0 };
      if (ad < 0.06) return true;
      if (ad < 0.55) { st.dur = 0.35 + ad * 0.6; st.clip = null; }
      else { var big = ad > 2.35, nm = (big ? "Turn180_" : "Turn90_") + (d > 0 ? "L" : "R"), c = CLIPS[P.look.key][nm];
        var ts = big ? 1.25 : 1.45 * Math.max(0.75, Math.min(1.25, 1.5708 / ad + 0.25)); play(P, nm, { once: true, ts: ts, fade: 0.2, restart: true });
        st.clip = nm; st.dur = c.duration / ts; }
    }
    st.t += dt;
    var f = st.clip ? ease((st.t / st.dur - 0.08) / 0.78) : ease(st.t / st.dur);
    P.yaw = wrap(st.y0 + st.d * f); place(P);
    if (st.t >= st.dur * (st.clip ? 0.86 : 1)) { P.yaw = wrap(st.y0 + st.d); place(P); if (!o.keepClip) play(P, P.sit ? "GroundSit_Idle_Loop" : "Idle_Loop", { fade: 0.35 }); return true; }
    return false;
  } };
}
function seq(list) { var i = 0; return { step: function (dt) { while (i < list.length) { var t = list[i]; if (typeof t === "function") { list[i] = t = t(); if (!t) { i++; continue; } } if (!t.step(dt)) return false; i++; dt = 0; } return true; } }; }
function standUp(P) { if (!P.sit) return null; var st = 0; return { step: function (dt) { if (!st) { play(P, "GroundSit_Exit", { once: true, fade: 0.25, restart: true }); st = 1; } var c = clipT(P); if (c && c.t >= c.raw - 0.2) { P.sit = false; play(P, "Idle_Loop", { fade: 0.3 }); return true; } return false; } }; }
// walk / run along to a goal point (or a person, stopping `gap` metres short), facing it at the end
function moveTask(P, o) {
  var st = null, clip = o.run ? "Jog_Fwd_Loop" : "Walk_Loop", sp0 = (STRIDE[clip] || (o.run ? 3 : 1.25)) * (P.look.key === "f" ? 0.96 : 1);
  return seq([function () { return standUp(P); },
    function () { var g = goalPt(); if (!g) return null; var d0 = Math.atan2(g.x - P.pos.x, g.y - P.pos.y); return Math.abs(wrap(d0 - P.yaw)) > 0.7 ? turnTask(P, function () { return d0; }) : null; },
    { step: function (dt) {
      if (!st) { st = { t: 0, v: 0, total: 0 }; var g0 = goalPt(); st.len = o.steps ? o.steps * sp0 * CLIPS[P.look.key][clip].duration / 2 : null; if (o.steps) { st.dir = new THREE.Vector2(Math.sin(P.yaw), Math.cos(P.yaw)); if (o.to) st.dir.set(g0.x - P.pos.x, g0.y - P.pos.y).normalize(); st.end = P.pos.clone().addScaledVector(st.dir, st.len); } P.goalP = o.to || null; }
      st.t += dt;
      var g = st.end || goalPt(), rel = new THREE.Vector2(g.x - P.pos.x, g.y - P.pos.y), left = rel.length() - (st.end ? 0 : o.gap);
      if (left <= 0.02 || st.t > 30) {
        if (o.to) P.yaw = wrap(yawTo(P, o.to)); place(P); P.goalP = null;
        play(P, P.sit ? "GroundSit_Idle_Loop" : "Idle_Loop", { fade: 0.35 }); return true;
      }
      var dir = blockers(P, rel.clone().normalize());
      var vmax = sp0, brake = Math.min(1, left / (o.run ? 1.1 : 0.55)), acc = Math.min(1, st.t / (o.run ? 0.45 : 0.35));
      var v = vmax * Math.max(o.run ? 0.35 : 0.45, Math.min(acc, brake)); if (left < 0.25) v = Math.min(v, left / Math.max(dt, 1e-3));
      var a = play(P, clip, { fade: 0.3 }); if (a) a.timeScale = Math.max(0.5, v / vmax);
      var want = Math.atan2(dir.x, dir.y), dy = wrap(want - P.yaw); P.yaw = wrap(P.yaw + dy * Math.min(1, dt * (o.run ? 6 : 5)));
      var step = Math.min(v * dt, left), fw = new THREE.Vector2(Math.sin(P.yaw), Math.cos(P.yaw));
      P.pos.addScaledVector(fw, step); place(P); return false;
    } },
    function () { return o.to ? turnTask(P, function () { return yawTo(P, o.to); }) : null; }]);
  function goalPt() { return st && st.end ? st.end : o.to ? o.to.pos : o.pt; }
}
function faceTask(P, Q) { return seq([function () { return turnTask(P, function () { return yawTo(P, Q); }); }]); }
function holdTask(P, secs, fn) { var t = 0; return { step: function (dt) { t += dt; if (fn) fn(t); return t >= secs; } }; }
function say(P, text, secs) { if (!text) return; P.bubble = text; P.bubbleT = secs || Math.max(2.2, Math.min(5, 1.2 + text.length * 0.08)); }
function pointTask(P, Q, o) {
  return seq([function () { return standUp(P); }, function () { return faceTask(P, Q); }, function () {
    P.aim.kind = "point"; P.aim.tgt = Q; P.aim.warn = !!o.warn; P.aim.goal = 1; P.head.tgt = Q; P.head.goal = 1;
    if (o.text || o.warn) say(P, o.text || "⚠", o.text ? null : 2.4);
    if (o.warn && act(P, "Idle_No_Loop")) play(P, "Idle_No_Loop", { fade: 0.4 });
    return holdTask(P, o.warn ? 2.8 : 2.0);
  }, function () { P.aim.goal = 0; P.head.goal = 0.6; play(P, "Idle_Loop", { fade: 0.5 }); return holdTask(P, 0.45); }]);
}
function waveTask(P, Q, o) {
  return seq([function () { return standUp(P); }, function () { return Q ? faceTask(P, Q) : null; }, function () {
    P.aim.kind = "wave"; P.aim.tgt = Q || null; P.aim.goal = 1; if (Q) { P.head.tgt = Q; P.head.goal = 1; } if (o.text) say(P, o.text);
    return holdTask(P, 2.4);
  }, function () { P.aim.goal = 0; return holdTask(P, 0.45); }]);
}
function kickTask(P, Q, o) {
  var hit = false;
  return seq([function () { return dist(P, Q) > 1.25 ? moveTask(P, { to: Q, gap: 0.92, run: o.run }) : standUp(P); },
    function () { return faceTask(P, Q); },
    function () { if (o.text) say(P, o.text); play(P, "Kick", { once: true, fade: 0.18, restart: true }); var t = 0;
      return { step: function (dt) { t += dt; if (!hit && t > 0.42 && dist(P, Q) < 1.6 && !Q.busyHit) { hit = true; reactHit(Q, P); } var c = clipT(P); if (c && c.t >= c.raw - 0.12) { play(P, "Idle_Loop", { fade: 0.35 }); return true; } return false; } }; }]);
}
function reactHit(Q, by) {
  if (Q.sit) return; Q.busyHit = 1.0; play(Q, "Hit_Chest", { once: true, fade: 0.12, restart: true });
}
function sitTask(P) { var st = 0; return { step: function (dt) { if (P.sit) return true; if (!st) { P.aim.goal = 0; play(P, "GroundSit_Enter", { once: true, fade: 0.3, restart: true }); st = 1; } var c = clipT(P); if (c && c.t >= c.raw - 0.2) { P.sit = true; play(P, "GroundSit_Idle_Loop", { fade: 0.3 }); return true; } return false; } }; }
function idleTask(P) { return seq([function () { return standUp(P); }, function () { P.aim.goal = 0; P.head.goal = 0; play(P, "Idle_Loop", { fade: 0.35 }); return holdTask(P, 0.6); }]); }
function sayTask(P, Q, text) { return seq([function () { return Q ? faceTask(P, Q) : null; }, function () { say(P, text); if (Q) { P.head.tgt = Q; P.head.goal = 1; } if (!P.sit) play(P, "Idle_Talking_Loop", { fade: 0.35 }); return holdTask(P, P.bubbleT); }, function () { if (!P.sit) play(P, "Idle_Loop", { fade: 0.4 }); return null; }]); }

function makeTask(a) {
  var P = PEOPLE[a.who], Q = a.target ? PEOPLE[a.target] : null;
  if (a.type === "wait") return holdTask(null, a.secs || 1);
  if (!P) return null;
  switch (a.type) {
    case "turn": return seq([function () { return standUp(P); }, function () { if (Q) { P.head.tgt = Q; P.head.goal = 1; } return Q ? faceTask(P, Q) : turnTask(P, function () { return wrap(P.yaw + (a.deg || 90) * Math.PI / 180); }); }, function () { return a.text ? sayTask(P, null, a.text) : null; }]);
    case "walk": case "run":
      return seq([function () { return Q ? moveTask(P, { to: Q, gap: a.run ? 1.05 : 0.95, run: a.type === "run", steps: a.steps || 0 }) : moveTask(P, { steps: a.steps || 3, run: a.type === "run" }); }, function () { return a.text ? sayTask(P, Q, a.text) : null; }]);
    case "sit": return seq([function () { return Q ? faceTask(P, Q) : null; }, function () { return sitTask(P); }]);
    case "stand": return seq([function () { return standUp(P) || holdTask(P, 0.2); }]);
    case "kick": return Q ? kickTask(P, Q, a) : seq([function () { return standUp(P); }, function () { play(P, "Kick", { once: true, restart: true }); return { step: function () { var c = clipT(P); if (c && c.t >= c.raw - 0.12) { play(P, "Idle_Loop", { fade: 0.35 }); return true; } return false; } }; }]);
    case "point": return pointTask(P, Q, a);
    case "wave": return waveTask(P, Q, a);
    case "say": return sayTask(P, Q, a.text);
    case "idle": return idleTask(P);
  }
  return null;
}
function startLine(i) {
  SIM.line = i; SIM.lineT = 0; SIM.tasks = [];
  if (i >= SIM.prog.length) { SIM.done = true; if (SIM.onEnd) try { SIM.onEnd(); } catch (e) {} return; }
  var ln = SIM.prog[i]; (ln.acts || []).forEach(function (a) { var t = makeTask(a); if (t) SIM.tasks.push(t); });
  if (SIM.onLine) try { SIM.onLine(i); } catch (e) {}
}
var FIX = 1 / 60;
function step(dt) {
  dt = Math.max(0, Math.min(0.1, dt || 0));
  var n = Math.max(1, Math.ceil(dt / FIX)), h = dt / n;
  for (var k = 0; k < n; k++) sub(h);
}
function sub(dt) {
  SIM.t += dt;
  if (!SIM.done) {
    SIM.lineT += dt;
    SIM.tasks = SIM.tasks.filter(function (t) { return !t.step(dt); });
    if (!SIM.tasks.length) startLine(SIM.line + 1);
  }
  ORDER.forEach(function (L) {
    var P = PEOPLE[L];
    if (P.busyHit) { P.busyHit -= dt; if (P.busyHit <= 0) { P.busyHit = 0; if (P.cur === "Hit_Chest") play(P, "Idle_Loop", { fade: 0.4 }); } }
    P.aim.w += (P.aim.goal - P.aim.w) * Math.min(1, dt * 7); if (P.aim.goal === 0 && P.aim.w < 0.01) P.aim.w = 0;
    P.head.w += (P.head.goal - P.head.w) * Math.min(1, dt * 5);
    if (P.bubbleT > 0) { P.bubbleT -= dt; if (P.bubbleT <= 0) P.bubble = null; }
    P.mixer.update(dt); P.root.updateMatrixWorld(true);
    aimLayer(P, SIM.t);
  });
  measure();
}
function measure() {
  ORDER.forEach(function (L) {
    var P = PEOPLE[L];
    P.pairs.forEach(function (p, i) { var a = P.bones[p[0]].getWorldPosition(TMPV), b = P.bones[p[1]].getWorldPosition(TMPV2), d = a.distanceTo(b), l = P.len[i]; if (d < l.min) l.min = d; if (d > l.max) l.max = d; if (!isFinite(d)) l.nan = true; });
  });
}

/* ---------- camera: keep everyone in frame ---------- */
function frame(dt, snap) {
  if (!ORDER.length) return;
  var cam = W.cam, minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  ORDER.forEach(function (L) { var p = PEOPLE[L].pos; minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); minz = Math.min(minz, p.y); maxz = Math.max(maxz, p.y); });
  var cx = (minx + maxx) / 2, cz = (minz + maxz) / 2, hw = (maxx - minx) / 2 + 0.75, hd = (maxz - minz) / 2 + 0.6;
  var asp = cam.aspect, vf = cam.fov * Math.PI / 180 / 2, hf = Math.atan(Math.tan(vf) * asp);
  var need = Math.max(hw / Math.tan(hf), 1.25 / Math.tan(vf)) + hd + 1.2;
  var c = new THREE.Vector3(cx, 0.95, cz);
  var k = snap || !W.camInit ? 1 : Math.min(1, dt * 1.6);
  W.camC.lerp(c, k); W.camD += (need - W.camD) * k; W.camInit = true;
  var az = 0.32, el = 0.3, D = W.camD;
  cam.position.set(W.camC.x + Math.sin(az) * Math.cos(el) * D, W.camC.y + Math.sin(el) * D, W.camC.z + Math.cos(az) * Math.cos(el) * D);
  cam.lookAt(W.camC); cam.updateMatrixWorld();
  W.sun.position.set(W.camC.x + 4, 9, W.camC.z + 6); W.sun.target.position.set(W.camC.x, 0, W.camC.z); W.sun.target.updateMatrixWorld();
}

/* ---------- labels + speech bubbles (HTML over the canvas) ---------- */
var UI = { box: null, tags: {} };
function labels() {
  if (!UI.box) return;
  var w = W.renderer.domElement.clientWidth, h = W.renderer.domElement.clientHeight;
  ORDER.forEach(function (L) {
    var P = PEOPLE[L], t = UI.tags[L];
    if (!t) { t = UI.tags[L] = document.createElement("div"); t.className = "mm127tag"; t.innerHTML = '<span class="mm127bub"></span><b style="background:' + LCOL[P.idx % 8] + '">' + L + "</b>"; UI.box.appendChild(t); }
    var hb = P.bones.Head; hb.updateWorldMatrix(true, false); var v = TMPV.setFromMatrixPosition(hb.matrixWorld); v.y += 0.32; v.project(W.cam);
    t.style.transform = "translate(" + ((v.x + 1) / 2 * w).toFixed(1) + "px," + ((1 - v.y) / 2 * h).toFixed(1) + "px)";
    var bb = t.firstChild; if ((P.bubble || "") !== bb.textContent) bb.textContent = P.bubble || ""; bb.style.display = P.bubble ? "block" : "none";
  });
  Object.keys(UI.tags).forEach(function (L) { if (!PEOPLE[L]) { UI.tags[L].remove(); delete UI.tags[L]; } });
}

/* ---------- loop ---------- */
var LOOP = { raf: 0, last: 0, fps: 0, frames: 0, fpsT: 0, vis: false };
function render() {
  var cv = W.renderer.domElement, w = cv.clientWidth | 0, h = cv.clientHeight | 0;
  if (w && h && (cv.width !== Math.round(w * W.renderer.getPixelRatio()) || cv.height !== Math.round(h * W.renderer.getPixelRatio()))) { W.renderer.setSize(w, h, false); W.cam.aspect = w / h; W.cam.updateProjectionMatrix(); }
  W.renderer.render(W.scene, W.cam); labels();
}
function tick(now) {
  LOOP.raf = 0; if (!LOOP.vis) return;
  var dt = LOOP.last ? (now - LOOP.last) / 1000 : 0; LOOP.last = now;
  if (SIM.playing) step(Math.min(dt, 0.1));
  frame(Math.min(dt, 0.1)); render();
  LOOP.frames++; LOOP.fpsT += dt; if (LOOP.fpsT >= 1) { LOOP.fps = LOOP.frames / LOOP.fpsT; LOOP.frames = 0; LOOP.fpsT = 0; }
  LOOP.raf = requestAnimationFrame(tick);
}
function show(on) { LOOP.vis = !!on; LOOP.last = 0; if (on && !LOOP.raf) LOOP.raf = requestAnimationFrame(tick); }

/* ---------- public ---------- */
function setup(canvas, overlay) {
  return init().then(function () { if (!W) W = makeWorld(canvas); UI.box = overlay; ensure(["A", "B", "C", "D"]); frame(0, true); render(); return api; });
}
function letters(prog) { var s = { A: 1, B: 1, C: 1, D: 1 }; prog.forEach(function (ln) { (ln.acts || []).forEach(function (a) { if (a.who) s[a.who] = 1; if (a.target) s[a.target] = 1; }); }); return Object.keys(s).slice(0, 8); }
function loadProg(prog) { SIM.prog = prog || []; ensure(letters(SIM.prog)); SIM.t = 0; SIM.done = true; SIM.line = -1; SIM.tasks = []; frame(0, true); }
function start() { resetPlaces(); SIM.t = 0; SIM.done = false; startLine(0); W.camInit = false; frame(0, true); }
var api = {
  setup: setup, load: loadProg, start: start, step: step, show: show, render: function () { frame(0, true); render(); },
  play: function () { if (SIM.done) start(); SIM.playing = true; LOOP.last = 0; },
  pause: function () { SIM.playing = false; },
  stop: function () { SIM.playing = false; SIM.done = true; SIM.tasks = []; SIM.line = -1; resetPlaces(); frame(0, true); render(); },
  playing: function () { return SIM.playing; }, done: function () { return SIM.done; },
  on: function (k, fn) { if (k === "line") SIM.onLine = fn; if (k === "end") SIM.onEnd = fn; },
  // run the whole program without drawing (tests): returns seconds simulated
  runToEnd: function (maxSecs, dt, cb) { dt = dt || 1 / 30; var t = 0; while (!SIM.done && t < (maxSecs || 120)) { step(dt); t += dt; if (cb) cb(t); } return t; },
  state: function () {
    var o = { t: SIM.t, line: SIM.line, done: SIM.done, playing: SIM.playing, fps: LOOP.fps, stride: STRIDE, people: {} };
    ORDER.forEach(function (L) {
      var P = PEOPLE[L], nan = false, rat = 1;
      P.root.traverse(function (b) { if (b.isBone && (!isFinite(b.quaternion.x + b.quaternion.y + b.quaternion.z + b.quaternion.w) || !isFinite(b.position.x + b.position.y + b.position.z))) nan = true; });
      P.len.forEach(function (l) { if (l.nan) nan = true; if (isFinite(l.min) && l.min > 0) rat = Math.max(rat, l.max / l.min); });
      var hp = P.bones.hand_r.getWorldPosition(new THREE.Vector3()), ip = (P.bones.index_03_r || P.bones.hand_r).getWorldPosition(new THREE.Vector3());
      o.people[L] = { x: +P.pos.x.toFixed(3), z: +P.pos.y.toFixed(3), yaw: +(P.yaw * 180 / Math.PI).toFixed(1), clip: P.cur, sit: P.sit, aim: +P.aim.w.toFixed(2), aimKind: P.aim.kind, bubble: P.bubble, nan: nan, lenRatio: +rat.toFixed(4),
        hand: [hp.x, hp.y, hp.z].map(function (v) { return +v.toFixed(3); }), tip: [ip.x, ip.y, ip.z].map(function (v) { return +v.toFixed(3); }),
        pelvisY: +P.bones.pelvis.getWorldPosition(new THREE.Vector3()).y.toFixed(3) };
    });
    return o;
  },
  yawTo: function (a, b) { var P = PEOPLE[a], Q = PEOPLE[b]; return P && Q ? yawTo(P, Q) * 180 / Math.PI : NaN; },
  // where a person's right index finger points vs the direction to a target's chest (degrees), for tests
  pointErr: function (a, b) {
    var P = PEOPLE[a], Q = PEOPLE[b]; if (!P || !Q) return NaN;
    var h = P.bones.hand_r.getWorldPosition(new THREE.Vector3()), tip = P.bones.index_03_r.getWorldPosition(new THREE.Vector3()), c = chestOf(Q, new THREE.Vector3());
    var d1 = tip.clone().sub(P.bones.lowerarm_r.getWorldPosition(new THREE.Vector3())).setY(0).normalize(), d2 = c.clone().sub(h).setY(0).normalize();
    return Math.acos(Math.max(-1, Math.min(1, d1.dot(d2)))) * 180 / Math.PI;
  },
  // the 3D frame + the letter tags and speech bubbles drawn in (tests / thumbnails)
  snapshot: function (keepCam) {
    if (!keepCam) frame(0, true); render();
    var g = W.renderer.domElement, c = document.createElement("canvas"); c.width = g.width; c.height = g.height; var x = c.getContext("2d"), k = g.width / Math.max(1, g.clientWidth);
    x.drawImage(g, 0, 0);
    ORDER.forEach(function (L) {
      var P = PEOPLE[L], hb = P.bones.Head, v = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld); v.y += 0.32; v.project(W.cam);
      var px = (v.x + 1) / 2 * g.width, py = (1 - v.y) / 2 * g.height, r = 11 * k;
      x.fillStyle = LCOL[P.idx % 8]; x.strokeStyle = "#fff"; x.lineWidth = 2 * k; x.beginPath(); x.arc(px, py - r, r, 0, 7); x.fill(); x.stroke();
      x.fillStyle = "#fff"; x.font = "800 " + (13 * k | 0) + "px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(L, px, py - r);
      if (P.bubble) { x.font = "700 " + (14 * k | 0) + "px system-ui,sans-serif"; var tw = x.measureText(P.bubble).width + 20 * k, bh = 26 * k, by = py - r * 2 - 10 * k - bh;
        x.fillStyle = "#fff"; x.beginPath(); if (x.roundRect) x.roundRect(px - tw / 2, by, tw, bh, 12 * k); else x.rect(px - tw / 2, by, tw, bh); x.fill();
        x.beginPath(); x.moveTo(px - 6 * k, by + bh); x.lineTo(px + 6 * k, by + bh); x.lineTo(px, by + bh + 6 * k); x.fill(); x.fillStyle = "#111"; x.fillText(P.bubble, px, by + bh / 2); }
    });
    return c.toDataURL("image/jpeg", 0.85);
  },
  people: function () { return ORDER.slice(); }
};
export { setup, api };
