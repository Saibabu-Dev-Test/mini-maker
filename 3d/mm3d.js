/* Mini Maker 3D mode (phase 1).
   three.js renders rigged CC0 Quaternius humans into an offscreen WebGL canvas that index.html composites onto the
   2D preview/export canvas. Everything is a pure function of timeline time t, so seek, scrub and export match.
   Assets: Quaternius Universal Base Characters + Universal Animation Library 1 & 2 (CC0). three.js (MIT). */
import * as THREE from "./three.module.min.js";
import { GLTFLoader } from "./GLTFLoader.min.js";
import { clone as skClone } from "./SkeletonUtils.min.js";
import { MeshoptDecoder } from "./meshopt_decoder.module.js";

var BASE = new URL(".", import.meta.url).href;
var MOBILE = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || "");
var CAP_H = MOBILE ? 540 : 720;          // internal WebGL height cap for the live preview
var EXP_CAP = window.__mm3dExpCap || 2160; // v107: 4K export renders 3D at 2160 on phones too (was 1440 → upscaled, soft); the GL context-loss rebuild (v105) covers a phone that runs out of GPU memory
var STILL_CAP = 720;                      // v84: a paused phone preview draws 3D sharper (720p); while playing it stays at CAP_H for speed      // v61: export renders 3D at the export size (up to this), so 4K and close-ups stay sharp
// v61: pixel height to render 3D at: the frame height times any zoom on the 2D canvas (close-up shots), capped
function capFor(H, z) { var S0 = window.HS && window.HS.S, cap = S0 && (S0.recording || S0.hq) && !S0.draft ? EXP_CAP : MOBILE && S0 && !S0.playing ? STILL_CAP : CAP_H; /* v62: Quick draft keeps 3D at preview resolution */ return Math.min(cap, H * Math.max(1, z || 1)); }
function zoomOf(ctx) { try { var m = ctx.getTransform(); return Math.max(1, Math.hypot(m.a, m.b)); } catch (e) { return 1; } }
var SHADOW = MOBILE ? 512 : 1024;
var REF = { y: 1.27, d: 3.88, fov: 40 }; // reference camera: an adult (1.78 m) at the 2D default spot is ~62% of frame height
var P_SZ = { baby: 0.45, boy: 0.72, girl: 0.72, man: 1, woman: 0.94, oldman: 0.95, oldwoman: 0.9 };
var FEM = { girl: 1, woman: 1, oldwoman: 1 };

/* ---------- renderer ---------- */
// v105 (owner: "while editing / editing VFX the preview glitches and the video / characters disappear"): the whole 3D
// picture (set + people) comes from this one WebGL canvas. A phone can take its GPU context away (low GPU memory, too
// many GPU contexts open, the app sent to the background); three.js then only waits for a "restored" event that does not
// always come, so the preview stayed on the 2D sky for good. Now: a lost context is noticed, the caches are dropped, the
// editor draws the people in 2D for that moment (HS3D.ready() is false while lost), and if the browser does not give the
// context back within GL_WAIT ms a NEW canvas + renderer is made and the scene is drawn again.
var cv = null, R = null, GL_LOST = 0, glGen = 0, glTry = 0, glTimer = 0;
function GL_WAIT() { return window.__mmGLWait != null ? +window.__mmGLWait : 1200; }
function makeR() {
  var c = document.createElement("canvas");
  var r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: !MOBILE, preserveDrawingBuffer: true, powerPreference: "default" });
  r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setClearColor(0x000000, 0);
  c.addEventListener("webglcontextlost", function (e) { if (c !== cv) return; e.preventDefault(); onLost(); }, false);
  c.addEventListener("webglcontextrestored", function () { if (c !== cv) return; onBack("restored"); }, false);
  cv = c; R = r;
}
function glLost() { if (GL_LOST) return true; try { var g = R && R.getContext(); return !g || g.isContextLost(); } catch (e) { return true; } }
function redrawSoon() { try { if (typeof invalidate === "function") invalidate(); window.HS && window.HS.drawNow && window.HS.drawNow(); } catch (e) {} }
function onLost() {
  if (GL_LOST) return; GL_LOST = 1; glTry = 0;
  if (window.console) console.info("Mini Maker 3D: the phone took the 3D drawing surface away · getting it back");
  redrawSoon(); // the editor now draws the people in 2D until 3D is back
  clearTimeout(glTimer); glTimer = setTimeout(rebuild, GL_WAIT());
}
function onBack(how) {
  GL_LOST = 0; glGen++; clearTimeout(glTimer);
  window.__mm3dGL = { gen: glGen, how: how };
  envKey = "";
  redrawSoon();
}
// the browser did not give the context back: drop the old renderer and make a new one (the scene objects are uploaded again)
function rebuild() {
  if (!GL_LOST) return;
  var old = R;
  try { old.dispose(); } catch (e) {}
  try { makeR(); } catch (e) {
    // no context available right now (GPU still busy): try again a few times, the 2D people stay on screen meanwhile
    if (++glTry < 20) glTimer = setTimeout(rebuild, Math.min(8000, 1000 * glTry));
    return;
  }
  onBack("rebuilt");
}
makeR();

var cam = new THREE.PerspectiveCamera(REF.fov, 16 / 9, 0.1, 200);
var refCam = new THREE.PerspectiveCamera(REF.fov, 16 / 9, 0.1, 200);
var ray = new THREE.Raycaster(), GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function lights(scene, sun) {
  var hemi = new THREE.HemisphereLight(0xdfefff, 0x6b5a45, 1.25); scene.add(hemi);
  var d = new THREE.DirectionalLight(0xfff3e0, 2.1); d.position.set(4, 9, 6); scene.add(d); scene.add(d.target);
  if (sun) {
    d.castShadow = true; d.shadow.mapSize.set(SHADOW, SHADOW);
    var sc = d.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30;
    d.shadow.bias = -0.0008; d.shadow.normalBias = 0.02;
  }
  return { hemi: hemi, sun: d };
}
var envScene = new THREE.Scene(), charScene = new THREE.Scene();
var envL = lights(envScene, false), chL = lights(charScene, true);
// v128: Cartoon 3D fill (cool, front-left) + rim (cool, from behind) lights; intensity 0 in the normal look (= the same picture)
function addFR(scene) { var f = new THREE.DirectionalLight(0x9cc2ff, 0); f.position.set(-6, 4, 5); scene.add(f); var r = new THREE.DirectionalLight(0xcfe6ff, 0); r.position.set(-3, 6, -8); scene.add(r); return { fill: f, rim: r }; }
var chFR = addFR(charScene), envFR = addFR(envScene), blobTexG = null;
function toonLights(L, FR, T, ch) {
  var K = T && window.MM128.K, base = L.hemi.intensity / 1.25;
  L.sun.color.set(T ? K.key : 0xfff3e0); L.hemi.color.set(T ? K.hemiSky : 0xdfefff); L.hemi.groundColor.set(T ? K.hemiGround : 0x6b5a45);
  FR.fill.intensity = T ? K.fillI * base : 0; FR.rim.intensity = T ? K.rimI * base * (ch ? 1 : 0.4) : 0;
  if (T) { FR.fill.target.position.copy(L.sun.target.position); FR.rim.target.position.copy(L.sun.target.position); FR.fill.position.set(L.sun.target.position.x - 6, 4, L.sun.target.position.z + 5); FR.rim.position.set(L.sun.target.position.x - 3, 6, L.sun.target.position.z - 8); FR.fill.target.updateMatrixWorld(); FR.rim.target.updateMatrixWorld(); }
}
var catcher = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.32 }));
catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; charScene.add(catcher);
var seatMat = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.8 });

/* ---------- assets ---------- */
var loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
function load(f) { return new Promise(function (ok, no) { loader.load(BASE + f, ok, undefined, no); }); }
var BODY = {}, CLIPS = {}, MANN_PELVIS = 0.9167;

// per-vertex body regions from the skin weights: head, torso, upper arm, lower arm | hand, hips+thigh, calf, foot
var GROUP = function (n) {
  if (/^(Head|neck_01)$/.test(n)) return 0;
  if (/^(spine_0\d|clavicle_)/.test(n)) return 1;
  if (/^upperarm_/.test(n)) return 2;
  if (/^lowerarm_/.test(n)) return 3;
  if (/^(hand_|index_|middle_|pinky_|ring_|thumb_)/.test(n)) return 4;
  if (/^(pelvis|thigh_|root)/.test(n)) return 5;
  if (/^calf_/.test(n)) return 6;
  if (/^(foot_|ball_)/.test(n)) return 7;
  return 1;
};
function addRegions(mesh) {
  var g = mesh.geometry; if (g.getAttribute("rgA")) return;
  var si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), n = si.count, A = new Float32Array(n * 4), B = new Float32Array(n * 4), S = new Float32Array(n);
  var bones = mesh.skeleton.bones, gm = bones.map(function (b) { return GROUP(b.name); }), sd = bones.map(function (b) { return /_l$/.test(b.name) ? 1 : /_r$/.test(b.name) ? -1 : 0; });
  for (var i = 0; i < n; i++) for (var k = 0; k < 4; k++) {
    var w = sw.getComponent(i, k); if (!w) continue; var bi = si.getComponent(i, k), gi = gm[bi];
    if (gi < 4) A[i * 4 + gi] += w; else B[i * 4 + gi - 4] += w;
    S[i] += w * sd[bi]; // v113: + the person's own left (+) / right (−) side (left / right sleeve colours)
  }
  g.setAttribute("rgA", new THREE.BufferAttribute(A, 4)); g.setAttribute("rgB", new THREE.BufferAttribute(B, 4)); g.setAttribute("rgS", new THREE.BufferAttribute(S, 1));
  // v118: the torso (waist → chest) and the left leg in the bind pose (geometry units): an oversized hoodie hangs as a box
  // round the torso, wide cargo trousers as a straight tube round each leg (the curvy body shape no longer shows through)
  try {
    var P = g.getAttribute("position"), y0 = Infinity, y1 = -Infinity, j; for (j = 0; j < n; j++) { var yy = P.getY(j); if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    var hh = Math.max(1e-6, y1 - y0), T = [1e9, -1e9, 1e9, -1e9], LL = [[0, 0, 0], [0, 0, 0]];
    for (j = 0; j < n; j++) {
      var hy = (P.getY(j) - y0) / hh, x = P.getX(j), z = P.getZ(j);
      if (A[j * 4 + 1] > 0.6 && hy > 0.55 && hy < 0.72) { T[0] = Math.min(T[0], x); T[1] = Math.max(T[1], x); T[2] = Math.min(T[2], z); T[3] = Math.max(T[3], z); }
      if (S[j] > 0.6) { if (B[j * 4 + 2] > 0.6 && hy > 0.1 && hy < 0.2) { LL[0][0] += x; LL[0][1] += z; LL[0][2]++; } if (B[j * 4 + 1] > 0.6 && hy > 0.38 && hy < 0.45) { LL[1][0] += x; LL[1][1] += z; LL[1][2]++; } }
    }
    if (T[1] > T[0] && LL[0][2] && LL[1][2]) g.userData.v118 = { box: [(T[0] + T[1]) / 2, (T[2] + T[3]) / 2, (T[1] - T[0]) / 2, (T[3] - T[2]) / 2], leg: [LL[0][0] / LL[0][2], LL[0][1] / LL[0][2], LL[1][0] / LL[1][2], LL[1][1] / LL[1][2]], ly: [0.15, 0.415] };
  } catch (e) {}
}
// body material: skin re-tinted to the character's skin colour, clothes painted per region (keeps a little texture shading)
function bodyMat(src) {
  var m = new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.82, metalness: 0 });
  var U = { uSkin: { value: new THREE.Color(1, 1, 1) }, uRef: { value: new THREE.Vector3(0.37, 0.17, 0.08) },
    uG: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return new THREE.Vector4(1, 1, 1, 0); }) }, uEmo: { value: new THREE.Vector4(1, 1, 1, 0) },
    uInfA: { value: new THREE.Vector4() }, uInfB: { value: new THREE.Vector4() }, uShp: { value: new THREE.Vector4() }, uToon: { value: new THREE.Vector4() }, uGeo: { value: new THREE.Vector4(-1, 2, 1, 0) },
    uCamo: { value: new THREE.Vector4(0, 12, 0, 0) },
    // v113: colour-block tops (hoodie): left / right sleeve colours (a = on), a lower band (a = on) from the hem up to uBandY.x (torso)
    // and over the hips above uBandY.y
    uSl: { value: new THREE.Vector4(1, 1, 1, 0) }, uSr: { value: new THREE.Vector4(1, 1, 1, 0) }, uBand: { value: new THREE.Vector4(1, 1, 1, 0) }, uBandY: { value: new THREE.Vector4(0.6, 0.5, 0, 0) },
    // v117: the top's hem follows her hips (x / z sway m, twist rad, flare 0..1) + breathing chest swell (m)
    uHem: { value: new THREE.Vector4(0, 0, 0, 0) }, uBr: { value: new THREE.Vector4(0, 0, 0, 0) },
    // v118: baggy clothes: uBag = (hoodie hem height 0..1, hoodie box on, how much a curve outside the box is pulled in, oversize),
    // uBox = torso centre x / z + half width / depth, uLeg = left leg centre x / z low + high, uLeg2 = (trouser radius m, on, low, high)
    uBag: { value: new THREE.Vector4(0.47, 0, 0, 1) }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uLeg: { value: new THREE.Vector4(0, 0, 0, 0) }, uLeg2: { value: new THREE.Vector4(0.11, 0, 0.15, 0.415) }, uLeg3: { value: new THREE.Vector4(0.03, 0.075, 0.6, 0.3) }, uLeg4: { value: new THREE.Vector4(1, 0, 0, 0) }, uLeg5: { value: new THREE.Vector4(1, 0, 1, 0) } }; // v121: uLeg5 = trouser radius × x below the knee, fading to 1 from f = y to z (MM121: a straight knee shows the leg tube square on) // v120: uLeg3 = trouser widening fades in from x to y (body height 0..1), pull-in of points outside the leg, w = how near the body's middle the inner thigh is still pulled to its leg (v119 0.3)
  m.userData.U = U;
  m.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace("#include <tonemapping_fragment>", "if (uToon.x > 0.0) { vec3 c9 = gl_FragColor.rgb; float l9 = dot(c9, vec3(0.2126,0.7152,0.0722)); float b9 = (floor(l9 * 3.0) + smoothstep(0.25, 0.75, fract(l9 * 3.0))) / 3.0; c9 *= mix(1.0, clamp(b9 / max(l9, 1e-3), 0.8, 1.3), 0.3 * uToon.x * (1.0 - 0.85 * mmSkW)); c9 += mmSkW * uToon.x * vec3(0.045, 0.02, 0.012) * (1.0 - smoothstep(0.2, 0.8, l9)); c9 += uToon.y * vec3(0.05, 0.028, 0.02) * (1.0 - smoothstep(0.0, 0.6, l9)); if (uToon.z > 0.0) { float fr9 = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); c9 += uToon.z * pow(fr9, 2.6) * vec3(1.0, 0.66, 0.36); c9 += uToon.z * 0.035 * vec3(1.0, 0.45, 0.3); } float m9 = dot(c9, vec3(0.2126,0.7152,0.0722)); c9 = mix(vec3(m9), c9, 1.0 + 0.16 * uToon.x); gl_FragColor.rgb = max(c9, 0.0); }\n#include <tonemapping_fragment>"); // v128: Cartoon 3D soft toon shading
    // advanced body shapes: push the skin out/in along the normal per body region (before skinning, so it moves with the bones)
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 rgA; attribute vec4 rgB; attribute float rgS; varying vec4 vA; varying vec4 vB; varying vec3 vP; varying float vS; varying float vHy;\nuniform vec4 uInfA; uniform vec4 uInfB; uniform vec4 uShp; uniform vec4 uGeo; uniform vec4 uHem; uniform vec4 uBr; uniform vec4 uBag; uniform vec4 uBox; uniform vec4 uLeg; uniform vec4 uLeg2; uniform vec4 uLeg3; uniform vec4 uLeg4; uniform vec4 uLeg5;")
      // v118: the baggy clothes' light follows their new shape (the box / tubes), not the body's curves under them; tilted a little up (cloth hanging from the shoulders catches the sky light: a flat sideways normal made her light-blue hoodie read dark grey-blue)
      .replace("#include <beginnormal_vertex>", [
        "#include <beginnormal_vertex>",
        "{ float hy8 = (position.y - uGeo.x) / uGeo.y;",
        "  if (uBag.y > 0.0) { float w8 = (rgA.y + rgB.y) * smoothstep(uBag.x - 0.02, uBag.x + 0.005, hy8) * (1.0 - smoothstep(0.765, 0.815, hy8)); vec2 q8 = position.xz - uBox.xy;",
        "    if (w8 > 0.0) { vec2 h8 = normalize(vec2(q8.x / (uBox.z * uBox.z), q8.y / (uBox.w * uBox.w)) + vec2(1e-5)); vec3 en = normalize(vec3(h8.x, 0.3 + max(objectNormal.y, 0.0) * 0.5, h8.y)); objectNormal = normalize(mix(objectNormal, en, 0.7 * w8 * uBag.y)); } }",
        "  if (uLeg2.y > 0.0) { float l8 = (rgB.y + rgB.z) * (1.0 - smoothstep(uBag.x - 0.035, uBag.x + 0.005, hy8)) * smoothstep(uLeg3.x, uLeg3.y, hy8) * smoothstep(uLeg3.w, uLeg3.w * 2.0 + 0.2, abs(rgS));",
        "    if (l8 > 0.0) { float sd8 = rgS >= 0.0 ? 1.0 : -1.0; float f8 = clamp((hy8 - uLeg2.z) / max(1e-3, uLeg2.w - uLeg2.z), 0.0, 1.0); vec2 c8 = vec2(sd8 * mix(uLeg.x, uLeg.z, f8) * (1.0 + uLeg4.z * smoothstep(uLeg4.w, 1.0, f8)), mix(uLeg.y, uLeg.w, f8)); vec2 q8 = position.xz - c8; vec3 tn = normalize(vec3(q8.x, 0.0, q8.y) + vec3(0.0, 1e-4, 0.0)); objectNormal = normalize(mix(objectNormal, tn, 0.75 * l8 * uLeg2.y)); } } }"
      ].join("\n"))
      .replace("#include <begin_vertex>", [
        "#include <begin_vertex>",
        "vA = rgA; vB = rgB; vP = position;",
        "float hy = (position.y - uGeo.x) / uGeo.y; vec3 nn = normalize(objectNormal); vS = rgS; vHy = hy;",
        "float inf = dot(rgA, uInfA) + dot(rgB, uInfB);",
        "float tor = rgA.y + rgB.x;",
        "inf += uShp.x * tor * smoothstep(0.44, 0.53, hy) * (1.0 - smoothstep(0.62, 0.71, hy)) * max(nn.z, 0.0);",
        "inf += uShp.y * rgA.y * smoothstep(0.66, 0.71, hy) * (1.0 - smoothstep(0.77, 0.81, hy)) * max(nn.z, 0.0);",
        "inf += uShp.z * rgB.x * smoothstep(0.43, 0.48, hy) * (1.0 - smoothstep(0.54, 0.6, hy)) * abs(nn.x);",
        "inf += uBr.x * rgA.y * smoothstep(0.62, 0.68, hy) * (1.0 - smoothstep(0.78, 0.83, hy)) * (0.35 + 0.65 * max(nn.z, 0.0));",
        "transformed += nn * inf * uGeo.z;",
        // v118: oversized hoodie = the torso + hips above its hem pushed out to a box (an ellipse round the torso), curves outside it pulled in
        "float hbW = 0.0; if (uBag.y > 0.0) { hbW = (rgA.y + rgB.y) * smoothstep(uBag.x - 0.02, uBag.x + 0.005, hy) * (1.0 - smoothstep(0.765, 0.815, hy));",
        "  if (hbW > 0.0) { vec2 q = transformed.xz - uBox.xy; float e = length(q / uBox.zw); float k = e < 1.0 ? 1.0 : uBag.z; transformed.xz = uBox.xy + mix(q, q / max(e, 0.05), k * hbW * uBag.y); } }",
        // v118: wide cargo trousers = each leg below the hem a straight tube round the leg's line (gathered just above the shoe)
        "if (uLeg2.y > 0.0) { float lb = (rgB.y + rgB.z) * (1.0 - smoothstep(uBag.x - 0.035, uBag.x + 0.005, hy)) * smoothstep(uLeg3.x, uLeg3.y, hy) * smoothstep(uLeg3.w, uLeg3.w * 2.0 + 0.2, abs(rgS));",
        "  if (lb > 0.0) { float sd = rgS >= 0.0 ? 1.0 : -1.0; float f = clamp((hy - uLeg2.z) / max(1e-3, uLeg2.w - uLeg2.z), 0.0, 1.0); vec2 c = vec2(sd * mix(uLeg.x, uLeg.z, f) * (1.0 + uLeg4.z * smoothstep(uLeg4.w, 1.0, f)), mix(uLeg.y, uLeg.w, f)); vec2 q = transformed.xz - c; float r = length(q), R = uLeg2.x * uGeo.z * (1.0 + uBag.w * (1.0 - f)) * mix(1.0, uLeg4.x, smoothstep(uLeg4.y, 1.0, f)) * mix(uLeg5.x, 1.0, smoothstep(uLeg5.y, uLeg5.z, f)); float k = r < R ? 1.0 : uLeg3.z; transformed.xz = c + mix(q, q * (R / max(r, 1e-5)), k * lb * uLeg2.y); } }",
        "float hemW = max(rgA.y * (1.0 - smoothstep(0.53, 0.645, hy)), hbW * (1.0 - smoothstep(0.53, 0.645, hy)));",
        "if (hemW > 0.0) { vec2 hq = transformed.xz; float tw = uHem.z * hemW; float ct = cos(tw), st = sin(tw); transformed.x = hq.x * ct - hq.y * st; transformed.z = hq.x * st + hq.y * ct; transformed.xz += (uHem.xy * hemW + normalize(hq + vec2(1e-5)) * uHem.w * 0.035 * hemW) * uGeo.z; }"
      ].join("\n"));
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nfloat mmSkW = 0.0; uniform vec4 uToon; uniform vec3 uSkin; uniform vec3 uRef; uniform vec4 uG[8]; uniform vec4 uEmo; uniform vec4 uCamo; uniform vec4 uSl; uniform vec4 uSr; uniform vec4 uBand; uniform vec4 uBandY; varying vec4 vA; varying vec4 vB; varying vec3 vP; varying float vS; varying float vHy;\n" +
        "float mmH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n" +
        "float mmN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(mmH(i), mmH(i + vec3(1,0,0)), f.x), mix(mmH(i + vec3(0,1,0)), mmH(i + vec3(1,1,0)), f.x), f.y), mix(mix(mmH(i + vec3(0,0,1)), mmH(i + vec3(1,0,1)), f.x), mix(mmH(i + vec3(0,1,1)), mmH(i + vec3(1,1,1)), f.x), f.y), f.z); }")
      .replace("#include <map_fragment>", [
        "#include <map_fragment>",
        "vec3 tx = diffuseColor.rgb; float tl = dot(tx, vec3(0.2126,0.7152,0.0722)); float rl = dot(uRef, vec3(0.2126,0.7152,0.0722));",
        "vec3 sk = uSkin * clamp(tx / uRef, 0.35, 1.8);",
        "if (uToon.x > 0.0) sk = mix(sk, uSkin * clamp(0.92 + 0.5 * (tl - rl), 0.85, 1.08), 0.85 * uToon.x);", // v128 WIP 4: smooth cartoon skin (the photo texture's pores / blotches flattened)
        "float w[8]; w[0]=vA.x; w[1]=vA.y; w[2]=vA.z; w[3]=vA.w; w[4]=vB.x; w[5]=vB.y; w[6]=vB.z; w[7]=vB.w; float ws = 0.0;",
        "for (int i = 0; i < 8; i++) { w[i] = pow(w[i] + 0.02, 6.0); ws += w[i]; } for (int i = 0; i < 8; i++) w[i] /= ws;",
        "float ca = 0.0; vec3 cc = vec3(0.0); vec3 g0[8]; float a0[8]; for (int i = 0; i < 8; i++) { g0[i] = uG[i].rgb; a0[i] = uG[i].a; }",
        "if (uSl.a > 0.5) { vec3 sc = vS > 0.0 ? uSl.rgb : uSr.rgb; g0[2] = sc; g0[3] = sc; }",
        "if (uBand.a > 0.5) { if (vHy < uBandY.x) g0[1] = uBand.rgb; if (vHy > uBandY.y) { g0[5] = uBand.rgb; a0[5] = 1.0; } }",
        "for (int i = 0; i < 8; i++) { ca += w[i] * a0[i]; cc += w[i] * a0[i] * g0[i]; }",
        "cc /= max(ca, 1e-3); vec3 cl = cc * clamp(0.9 + 0.9 * (tl - rl), 0.65, 1.15);",
        // military camouflage on the clothes (not on shoes/boots), fixed to the body so it moves with it
        "if (uCamo.x > 0.0) { float cn = mmN(vP * uCamo.y) * 0.65 + mmN(vP * uCamo.y * 2.3 + 7.0) * 0.35;",
        "  vec3 cm = cn < 0.4 ? vec3(0.36,0.42,0.21) : cn < 0.5 ? vec3(0.23,0.27,0.14) : cn < 0.6 ? vec3(0.43,0.34,0.22) : vec3(0.61,0.56,0.37);",
        "  cl = mix(cl, cm * clamp(0.9 + 0.9 * (tl - rl), 0.65, 1.15), uCamo.x * (1.0 - w[7]) * (1.0 - w[0]) * (1.0 - w[4])); }",
        "diffuseColor.rgb = mix(sk, cl, clamp(ca, 0.0, 1.0)); mmSkW = 1.0 - clamp(ca, 0.0, 1.0);",
        "diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uEmo.rgb, uEmo.a * w[0]);"
      ].join("\n"));
  };
  m.customProgramCacheKey = function () { return "mm3d-body"; };
  return m;
}
function hairMat(src) {
  var m = new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.7, metalness: 0, alphaTest: src.alphaTest || 0, transparent: false, side: src.side });
  var U = { uHair: { value: new THREE.Color(0.1, 0.1, 0.1) }, uToon: { value: new THREE.Vector4() } }; m.userData.U = U;
  m.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uHair; uniform vec4 uToon;").replace("#include <tonemapping_fragment>", "if (uToon.x > 0.0) { vec3 c9 = gl_FragColor.rgb; float l9 = dot(c9, vec3(0.2126,0.7152,0.0722)); float b9 = (floor(l9 * 3.0) + smoothstep(0.25, 0.75, fract(l9 * 3.0))) / 3.0; c9 *= mix(1.0, clamp(b9 / max(l9, 1e-3), 0.8, 1.3), 0.3 * uToon.x); c9 += uToon.y * vec3(0.05, 0.028, 0.02) * (1.0 - smoothstep(0.0, 0.6, l9)); if (uToon.z > 0.0) { float fr9 = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); c9 += uToon.z * pow(fr9, 2.6) * vec3(1.0, 0.66, 0.36); c9 += uToon.z * 0.035 * vec3(1.0, 0.45, 0.3); } float m9 = dot(c9, vec3(0.2126,0.7152,0.0722)); c9 = mix(vec3(m9), c9, 1.0 + 0.16 * uToon.x); gl_FragColor.rgb = max(c9, 0.0); }\n#include <tonemapping_fragment>")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = uHair * clamp(diffuseColor.rgb / 0.27, 0.3, 2.2);");
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec4 uToon;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += objectNormal * uToon.w; // v128: fuller hair in Cartoon 3D");
  };
  m.customProgramCacheKey = function () { return "mm3d-hair"; };
  return m;
}

// bind-pose measurements used by the body-shape shader and the 3D accessories (glasses, caps, watch, bag, tie)
function bindInfo(scene) {
  var body = null, eyes = null, brows = null, v = new THREE.Vector3(), r = { head: new THREE.Box3(), torso: new THREE.Box3(), eyes: new THREE.Box3(), brows: new THREE.Box3(), bodyBox: new THREE.Box3() };
  scene.traverse(function (o) { if (o.isSkinnedMesh || o.isMesh) { if (o.geometry.getAttribute("rgA")) body = o; else if (/^Eyes$/.test(o.name)) eyes = o; else if (/^Eyebrows$/.test(o.name)) brows = o; } });
  if (!body) return null;
  var g = body.geometry, P = g.getAttribute("position"), si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), names = body.skeleton.bones.map(function (b) { return b.name; });
  g.computeBoundingBox();
  for (var i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); body.applyBoneTransform(i, v); v.applyMatrix4(body.matrixWorld); r.bodyBox.expandByPoint(v);
    var hw = 0, tw = 0;
    for (var k = 0; k < 4; k++) { var n = names[si.getComponent(i, k)], w = sw.getComponent(i, k); if (n === "Head") hw += w; if (/^spine_0[23]$/.test(n)) tw += w; }
    if (hw > 0.6) r.head.expandByPoint(v); if (tw > 0.6) r.torso.expandByPoint(v);
  }
  if (eyes) { var EP = eyes.geometry.getAttribute("position"); for (i = 0; i < EP.count; i++) { v.fromBufferAttribute(EP, i); if (eyes.isSkinnedMesh) eyes.applyBoneTransform(i, v); v.applyMatrix4(eyes.matrixWorld); r.eyes.expandByPoint(v); } }
  if (brows) { var BP = brows.geometry.getAttribute("position"); for (i = 0; i < BP.count; i++) { v.fromBufferAttribute(BP, i); if (brows.isSkinnedMesh) brows.applyBoneTransform(i, v); v.applyMatrix4(brows.matrixWorld); r.brows.expandByPoint(v); } }
  if (r.eyes.isEmpty()) { var hb = r.head; r.eyes.set(new THREE.Vector3(hb.min.x * 0.4, hb.min.y + (hb.max.y - hb.min.y) * 0.5, hb.max.z - 0.03), new THREE.Vector3(hb.max.x * 0.4, hb.min.y + (hb.max.y - hb.min.y) * 0.56, hb.max.z - 0.01)); }
  // v62: front (chest) and back profile of the body near the centre line, per height: places the emblem and keeps the cape off the back
  var NB = 120, y0 = r.bodyBox.min.y, yh = Math.max(1e-3, r.bodyBox.max.y - y0), cxb = (r.bodyBox.min.x + r.bodyBox.max.x) / 2, fz = [], bz = [];
  for (i = 0; i < NB; i++) { fz.push(-1e9); bz.push(1e9); }
  for (i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); body.applyBoneTransform(i, v); v.applyMatrix4(body.matrixWorld);
    var dx = Math.abs(v.x - cxb), bi = Math.max(0, Math.min(NB - 1, Math.floor((v.y - y0) / yh * NB)));
    if (dx < yh * 0.03 && v.z > fz[bi]) fz[bi] = v.z;
    if (dx < yh * 0.075 && v.z < bz[bi]) bz[bi] = v.z;
  }
  r.prof = { y0: y0, yh: yh, NB: NB, fz: fz, bz: bz };
  var gb = g.boundingBox, gh = gb.max.y - gb.min.y, wh = r.bodyBox.max.y - r.bodyBox.min.y;
  r.gy0 = gb.min.y; r.gyH = gh; r.m2g = gh / Math.max(0.01, wh); // metres -> geometry units
  return r;
}

var ready = null;
function init() {
  if (ready) return ready;
  ready = Promise.all([load("body_m.glb"), load("body_f.glb"), load("anims.glb")]).then(function (r) {
    var an = r[2];
    an.scene.traverse(function (o) { if (o.name === "pelvis") MANN_PELVIS = o.position.length(); });
    [["m", r[0]], ["f", r[1]]].forEach(function (p) {
      var g = p[1], pel = null, top = 0;
      g.scene.traverse(function (o) {
        if (o.name === "pelvis" && o.isBone) pel = o;
        if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; if (/Superhero|Retopology/.test(o.name) || /Superhero/.test(o.material.name)) addRegions(o); }
      });
      g.scene.updateMatrixWorld(true);
      var box = new THREE.Box3().setFromObject(g.scene); top = box.max.y;
      var geo = bindInfo(g.scene);
      var k = pel ? pel.position.length() / MANN_PELVIS : 1;
      CLIPS[p[0]] = {};
      an.animations.forEach(function (c) {
        var cc = c.clone();
        cc.tracks.forEach(function (t) { if (/^(pelvis|root)\.position$/.test(t.name) && t.name.indexOf("pelvis") === 0) for (var i = 0; i < t.values.length; i++) t.values[i] *= k; });
        CLIPS[p[0]][c.name] = cc;
      });
      BODY[p[0]] = { gltf: g, h: top, geo: geo };
    });
    return true;
  });
  return ready;
}

/* ---------- character instances ---------- */
var INST = new Map();
function hexC(h, d) { var c = new THREE.Color(); try { c.set(h || d); } catch (e) { c.set(d); } return c; }
// v113: a pale peach / pink cloth band next to the skin reads as a bare belly in 3D; keep its hue but move it clearly away
// from the skin tone (pink, more saturated, a little lighter) so the colour-block band looks like cloth
function clothOff(c, skin) { var a = {}, b = {}, SC = THREE.SRGBColorSpace; c.getHSL(a, SC); skin.getHSL(b, SC); var dh = Math.abs(a.h - b.h); dh = Math.min(dh, 1 - dh);
  if (dh < 0.09 && a.l > 0.45) { var o = c.clone(); o.setHSL(0.955, 0.75, Math.min(0.78, Math.max(0.68, a.l - 0.06)), SC); return o; } return c; }
function hairFor(o, fem) {
  var h = o.hair || "short";
  if (h === "bald") return null;
  if (fem) return h === "long" ? "Hair_Long" : h === "ponytail" || h === "curly" ? "Hair_Buns" : "Hair_BuzzedFemale";
  return h === "long" ? "Hair_SimpleParted" : h === "curly" ? "Hair_Buzzed" : "Hair_SimpleParted";
}
function make(c) {
  var o = c.o || {}, fem = !!FEM[o.type], key = (fem ? "f" : "m");
  var B = BODY[key], root = skClone(B.gltf.scene), bones = {}, mats = { body: [], hair: [] }, meshes = [];
  root.traverse(function (x) {
    if (x.isBone) bones[x.name] = x;
    if (x.isSkinnedMesh) {
      x.frustumCulled = false; x.castShadow = true; meshes.push(x);
      var nm = x.material.name || "";
      if (x.geometry.getAttribute("rgA")) { x.material = bodyMat(x.material); mats.body.push(x.material); var g8 = x.geometry.userData.v118; if (g8) { var U8 = x.material.userData.U; U8.uBox.value.fromArray(g8.box); U8.v118box = g8.box; U8.uLeg.value.fromArray(g8.leg); U8.uLeg2.value.z = g8.ly[0]; U8.uLeg2.value.w = g8.ly[1]; U8.v118 = 1; } }
      else if (/Hair/.test(nm)) { x.material = hairMat(x.material); mats.hair.push(x.material); }
      else x.material = x.material.clone();
    }
  });
  var holder = new THREE.Group(); holder.add(root);
  var seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1, 0.34), seatMat); seat.castShadow = true; seat.visible = false;
  var rest = {}; Object.keys(bones).forEach(function (k) { rest[k] = bones[k].quaternion.clone(); });
  var it = { rest: rest, key: key, holder: holder, root: root, bones: bones, mats: mats, meshes: meshes, mixer: new THREE.AnimationMixer(root), acts: {}, on: {}, seat: seat, h: B.h, look: "", geo: B.geo };
  root.updateMatrixWorld(true);
  it.restInv = {}; it.restPos = {}; it.rootInv = root.matrixWorld.clone().invert();
  ["Head", "spine_03", "lowerarm_l", "pelvis", "thigh_l", "thigh_r", "foot_l", "foot_r", "hand_r", "hand_l", "lowerarm_r", "upperarm_l", "upperarm_r"].forEach(function (n) { if (bones[n]) it.restInv[n] = bones[n].matrixWorld.clone().invert(); }); // v114: + feet (3D sneakers)
  ["upperarm_l", "upperarm_r", "thigh_l", "thigh_r"].forEach(function (n) { if (bones[n]) it.restPos[n] = bones[n].position.clone(); });
  it.bindW = {}; Object.keys(bones).forEach(function (n) { it.bindW[n] = bones[n].getWorldPosition(new THREE.Vector3()); }); // v117: bind-pose joint places (proportions, foot pitch)
  // v115: how high the foot / ball bones sit above the floor standing (model units): video people keep the lowest foot there
  try { var gy0 = B.geo && B.geo.bodyBox ? B.geo.bodyBox.min.y : 0, lw = Infinity, tv = new THREE.Vector3(); ["foot_l", "foot_r", "ball_l", "ball_r"].forEach(function (n) { if (bones[n]) lw = Math.min(lw, bones[n].getWorldPosition(tv).y); }); it.restLow = isFinite(lw) ? lw - gy0 : null; } catch (e) { it.restLow = null; }
  var gi = B.geo; if (gi) it.mats.body.forEach(function (m) { m.userData.U.uGeo.value.set(gi.gy0, gi.gyH, gi.m2g, 0); });
  it.acc = accessories(it);
  return it;
}
function inst(c) {
  var o = c.o || {}, key = FEM[o.type] ? "f" : "m", it = INST.get(c);
  if (!it || it.key !== key) { if (it) drop(c); it = make(c); INST.set(c, it); charScene.add(it.holder); charScene.add(it.seat); charScene.add(it.acc.group); }
  return it;
}
function drop(c) { var it = INST.get(c); if (!it) return; if (it.blob) charScene.remove(it.blob); charScene.remove(it.holder); charScene.remove(it.seat); if (it.acc) charScene.remove(it.acc.group); it.mixer.stopAllAction(); INST.delete(c); }

// v62: body profile lookups (z of the chest / back at a height, bind pose); NaN where the body has no vertex near the centre
function profZ(g, y, back) {
  var P = g && g.prof; if (!P) return NaN; var b = Math.floor((y - P.y0) / P.yh * P.NB), best = NaN;
  for (var k = 0; k <= 2; k++) [b - k, b + k].forEach(function (j) { if (j < 0 || j >= P.NB) return; var z = back ? P.bz[j] : P.fz[j]; if (Math.abs(z) > 1e8) return; if (isNaN(best) || (back ? z < best : z > best)) best = z; });
  return best;
}
/* ---------- 3D accessories + outfit hats (built in the bind pose, then carried by a bone every frame) ---------- */
function accessories(it) {
  var g = it.geo, grp = new THREE.Group(), A = { group: grp, parts: {} };
  grp.matrixAutoUpdate = false;
  if (!g) return A;
  var hb = g.head, eb = g.eyes, tb = g.torso, hw = hb.max.x - hb.min.x, hd = hb.max.z - hb.min.z, cx = (hb.min.x + hb.max.x) / 2, cz = (hb.min.z + hb.max.z) / 2, top = hb.max.y;
  var r = hw * 0.56, M2 = function (c, rough, met) { return new THREE.MeshStandardMaterial({ color: c, roughness: rough == null ? 0.7 : rough, metalness: met || 0 }); };
  function part(name, bone, build) { var o = new THREE.Group(); o.matrixAutoUpdate = false; o.userData.bone = bone; build(o); o.traverse(function (x) { if (x.isMesh) { x.castShadow = true; x.frustumCulled = false; } }); o.visible = false; grp.add(o); A.parts[name] = o; return o; } // v114: bone-carried parts are never culled (their bind-pose bounds are not where the bone takes them)
  function mesh(o, geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); o.add(m); return m; }
  // v56 face: eyes (whites, pupils, upper + lower lids that blink), brows, mouth (lip-sync + shapes), tears, blush.
  // Built in the Head bone's bind space and carried by the Head bone; driven only by timeline time t (preview = export).
  part("face", "Head", function (o) {
    var ew = eb.max.x - eb.min.x, eh = Math.max(0.014, eb.max.y - eb.min.y), ey = (eb.min.y + eb.max.y) / 2;
    var er = Math.min(eh * 0.52, ew * 0.17), sep = Math.max(er * 1.4, ew / 2 - er), ez = Math.max(eb.max.z, hb.max.z - hd * 0.2) - er * 0.25;
    var white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0x777770 }), iris = new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.3 }),
      pupil = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.2 }), lidM = new THREE.MeshStandardMaterial({ color: 0xe8b98f, roughness: 0.8 }),
      browM = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 }), lipM = new THREE.MeshStandardMaterial({ color: 0x5a1a1a, roughness: 0.6 }),
      lineM = new THREE.MeshStandardMaterial({ color: 0x7a2e2e, roughness: 0.6 }), toothM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
      tearM = new THREE.MeshStandardMaterial({ color: 0x4fc3f7, roughness: 0.1, transparent: true, opacity: 0.85 }), blushM = new THREE.MeshStandardMaterial({ color: 0xff6987, roughness: 0.9, transparent: true, opacity: 0.0, depthWrite: false });
    A.faceMats = { lid: lidM, brow: browM, blush: blushM };
    var F = o.userData; F.eyes = []; F.er = er;
    [-1, 1].forEach(function (sd) {
      var g = new THREE.Group(); g.position.set(cx + sd * sep, ey, ez); g.scale.set(er, er * 1.08, er * 0.5); o.add(g);
      var w = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), white); g.add(w);
      var pg = new THREE.Group(); g.add(pg);
      var ir = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), iris); ir.scale.set(1, 1, 0.5); ir.position.z = 0.78; pg.add(ir);
      var pu = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), pupil); pu.scale.set(1, 1, 0.5); pu.position.z = 0.93; pg.add(pu);
      var hi = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), white); hi.position.set(0.16, 0.18, 1.0); pg.add(hi);
      var hiM = A.hiM || (A.hiM = new THREE.MeshBasicMaterial({ color: 0xffffff })), hi1 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), hiM); hi1.scale.set(1, 1, 0.4); hi1.position.set(0.22, 0.24, 1.02); hi1.visible = false; pg.add(hi1); // v128: big + small glossy highlights
      var hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), hiM); hi2.scale.set(1, 1, 0.4); hi2.position.set(-0.17, -0.15, 1.0); hi2.visible = false; pg.add(hi2);
      var up = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidM); g.add(up);
      var lo = new THREE.Mesh(new THREE.SphereGeometry(1.08, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM); g.add(lo);
      var lash = new THREE.Group(), lashM = A.lashM || (A.lashM = new THREE.MeshStandardMaterial({ color: 0x150d0a, roughness: 0.6 })); lash.visible = false; g.add(lash); // v128: lashes on the upper lid edge (women)
      (function () { var pts = []; for (var k = 0; k <= 12; k++) { var an = (-1 + k / 6) * 1.35, x = Math.sin(an) * 0.99, y = Math.cos(an) * 0.5 + 0.12 * (1 - Math.abs(an) / 1.35), z = Math.sqrt(Math.max(0.02, 1.3 - x * x - y * y)); pts.push(new THREE.Vector3(x, y, z)); }
        var cu = new THREE.CatmullRomCurve3(pts), tb2 = new THREE.TubeGeometry(cu, 24, 0.13, 5, false), pa = tb2.attributes.position; lash.add(new THREE.Mesh(tb2, lashM)); // v128: dark upper lash line (eyeliner)
        for (var k2 = 0; k2 < 5; k2++) { var u = 0.62 + k2 * 0.09, q = cu.getPointAt(sd < 0 ? 1 - u : u), ln = 0.32 + k2 * 0.07, lm = new THREE.Mesh(new THREE.ConeGeometry(0.07, ln, 4), lashM); // flicked lashes at the outer corner
          var dir = new THREE.Vector3(q.x * 1.2 * (sd < 0 ? 1 : 1), q.y + 0.9, 0.25).normalize(); lm.position.copy(q).addScaledVector(dir, ln * 0.45); lm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); lash.add(lm); } })();
      var tears = [0, 1].map(function () { var m = new THREE.Mesh(new THREE.SphereGeometry(er * 0.28, 8, 6), tearM.clone()); m.scale.set(1, 1.5, 0.7); m.visible = false; o.add(m); return m; });
      var bl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), blushM); bl.scale.set(er * 1.4, er * 0.75, er * 0.3); bl.position.set(cx + sd * (sep + er * 0.4), ey - er * 2.1, ez - er * 0.35); o.add(bl);
      // brow: above the eye; height and tilt follow the expression
      var bw = new THREE.Mesh(new THREE.BoxGeometry(er * 2.5, er * 0.36, er * 0.5), browM); var BB = g.brows, hasB = BB && !BB.isEmpty(), by0 = hasB ? Math.max(ey + er * 1.5, (BB.min.y + BB.max.y) / 2) : ey + er * 1.75;
      bw.position.set(cx + sd * sep, by0, (hasB ? BB.max.z : ez + er * 0.6) + er * 0.12); o.add(bw);
      F.eyes.push({ cx0: cx, hi: hi, hi1: hi1, hi2: hi2, lash: lash, iris: ir, sd: sd, g: g, pg: pg, up: up, lo: lo, tears: tears, blush: bl, brow: bw, by0: by0, x: cx + sd * sep, y: ey, z: ez });
    });
    function g0b(sd) { var b = g.brows; return b && !b.isEmpty() ? (b.min.y + b.max.y) / 2 : -1; }
    // mouth: a dark opening (voice / laugh / shout) + a lip line that curves (smile, frown, flat)
    var my = ey - (top - ey) * 0.62, mz = hb.max.z - hd * 0.12, mw = hw * 0.13;
    var open = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), lipM); open.scale.set(mw, hw * 0.022, hw * 0.04); open.position.set(cx, my, mz); o.add(open);
    var teeth = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), toothM); teeth.visible = false; o.add(teeth);
    var arc = new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 6, 24, Math.PI), lineM); arc.position.set(cx, my, mz + hw * 0.025); o.add(arc);
    F.mouth = { open: open, teeth: teeth, arc: arc, y: my, z: mz, w: mw, base: open.scale.clone() };
  });
  // v106: the photo face (face.js) on the front of the head: part of an ellipsoid round the head, its texture laid out so the
  // photo's eyes and mouth land on the head's eye and mouth spots (MMFACE.L); the texture is redrawn when the expression changes
  part("photo", "Head", function (o) {
    var Lf = (window.MMFACE && window.MMFACE.L) || { ex: [0.33, 0.67], ey: 0.42, my: 0.73, W: 192, H: 240 };
    var ew = eb.max.x - eb.min.x, eh = Math.max(0.014, eb.max.y - eb.min.y), ey = (eb.min.y + eb.max.y) / 2, er = Math.min(eh * 0.52, ew * 0.17), sep = Math.max(er * 1.4, ew / 2 - er);
    var my = ey - (top - ey) * 0.62, cy = ey - (top - ey) * 0.25, ry = (top - ey) * 1.35, rx = hw * 0.53, rz = Math.max(hd * 0.5, hb.max.z - cz) * 1.06;
    var th = function (y) { return Math.acos(Math.max(-0.99, Math.min(0.99, (y - cy) / ry))); }, te = th(ey), tm = th(my);
    var pad = 1.12, tl = (tm - te) / (Lf.my - Lf.ey), ts = te - Lf.ey * tl; tl *= pad; // the canvas is 12 % taller (room for an open jaw)
    var sE = Math.min(0.98, sep / (rx * Math.sin(te))), L0 = Math.asin(sE) / ((Lf.ex[1] - Lf.ex[0]) / 2);
    var geo = new THREE.SphereGeometry(1, 28, 20, Math.PI / 2 - L0 / 2, L0, Math.max(0.01, ts), Math.min(Math.PI - Math.max(0.01, ts), tl));
    var cvs = document.createElement("canvas"); cvs.width = Lf.W; cvs.height = Math.round(Lf.H * pad);
    var tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
    var mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0x555555, transparent: true, alphaTest: 0.04, roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }); // a little self-lit: a photo already has its own light
    var m = new THREE.Mesh(geo, mat); m.scale.set(rx, ry, rz); m.position.set(cx, cy, cz); m.castShadow = false; m.renderOrder = 2; o.add(m);
    o.userData.cv = cvs; o.userData.tex = tex; o.userData.key = "";
  });
  // glasses
  part("glasses", "Head", function (o) {
    var ey = (eb.min.y + eb.max.y) / 2, ez = Math.max(eb.max.z, hb.max.z - 0.015) + 0.012, ew = eb.max.x - eb.min.x, eh = Math.max(0.018, eb.max.y - eb.min.y);
    var sep = Math.max(0.03, (ew - eh) / 2), rr = Math.max(0.016, eh * 0.62), mat = M2("#111111", 0.4, 0.3), lens = new THREE.MeshStandardMaterial({ color: 0x223344, transparent: true, opacity: 0.35, roughness: 0.1 });
    o.userData.lens = lens; o.userData.rims = []; // v110: sunglasses lens colour / mirror, wayfarer vs round
    [-1, 1].forEach(function (sd) {
      var ring = mesh(o, new THREE.TorusGeometry(rr, 0.0028, 8, 24), mat, cx + sd * sep, ey, ez);
      var ln = mesh(o, new THREE.CircleGeometry(rr, 20), lens, cx + sd * sep, ey, ez - 0.001); o.userData.rims.push(ring, ln);
      var tmp = mesh(o, new THREE.BoxGeometry(0.006, 0.006, hd * 0.62), mat, cx + sd * (hw / 2 + 0.004), ey + 0.004, ez - hd * 0.31); tmp.rotation.x = 0;
      mesh(o, new THREE.BoxGeometry(Math.max(0.004, hw / 2 - sep - rr + 0.004), 0.006, 0.006), mat, cx + sd * (sep + rr + (hw / 2 - sep - rr) / 2), ey + 0.004, ez);
    });
    mesh(o, new THREE.BoxGeometry(Math.max(0.006, sep * 2 - rr * 2 + 0.004), 0.005, 0.006), mat, cx, ey + rr * 0.35, ez);
  });
  // baseball cap
  part("cap", "Head", function (o) {
    var m = M2("#e53935", 0.8); A.capMat = m;
    var d = mesh(o, new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, cx, top - r * 0.55, cz); d.scale.set(1.02, 0.85, 1.12);
    var b = mesh(o, new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.01, 24, 1, false, -Math.PI / 2, Math.PI), m, cx, top - r * 0.52, cz + r * 0.62); b.scale.set(1, 1, 0.9);
  });
  // military helmet
  part("helmet", "Head", function (o) {
    var m = M2("#4b5a2a", 0.9);
    var d = mesh(o, new THREE.SphereGeometry(r * 1.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, cx, top - r * 0.72, cz); d.scale.set(1, 0.9, 1.1);
    mesh(o, new THREE.CylinderGeometry(r * 1.22, r * 1.24, 0.02, 24), m, cx, top - r * 0.72, cz).scale.set(1, 1, 1.1);
  });
  // police peaked cap
  part("police", "Head", function (o) {
    var m = M2("#1f2a44", 0.8), bl = M2("#111111", 0.4), gold = M2("#d4af37", 0.3, 0.6);
    mesh(o, new THREE.CylinderGeometry(r * 1.08, r * 0.92, r * 0.55, 24), m, cx, top - r * 0.12, cz).scale.set(1, 1, 1.08);
    var b = mesh(o, new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.01, 24, 1, false, -Math.PI / 2, Math.PI), bl, cx, top - r * 0.38, cz + r * 0.55); b.scale.set(1, 1, 0.75); b.rotation.x = 0.15;
    mesh(o, new THREE.BoxGeometry(r * 0.35, r * 0.2, 0.01), gold, cx, top - r * 0.05, hb.max.z + r * 0.05);
  });
  // chef hat
  part("chef", "Head", function (o) {
    var m = M2("#ffffff", 0.9);
    mesh(o, new THREE.CylinderGeometry(r * 0.95, r * 0.9, r * 1.1, 24), m, cx, top + r * 0.3, cz);
    mesh(o, new THREE.SphereGeometry(r * 1.15, 20, 12), m, cx, top + r * 0.95, cz).scale.set(1, 0.6, 1);
  });
  // watch on the left wrist (rides the forearm)
  part("watch", "lowerarm_l", function (o) {
    var la = it.bones.lowerarm_l, hd2 = it.bones.hand_l; if (!la || !hd2) return;
    var a = la.getWorldPosition(new THREE.Vector3()), b = hd2.getWorldPosition(new THREE.Vector3()), p = a.clone().lerp(b, 0.86), dir = b.clone().sub(a).normalize();
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.007, 8, 20), M2("#222222", 0.6)); band.position.copy(p); band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); o.add(band);
    var face = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.008, 20), M2("#cfd8dc", 0.2, 0.8)); face.position.copy(p).add(new THREE.Vector3(0, 0.034, 0)); o.add(face);
  });
  // backpack
  part("bag", "spine_03", function (o) {
    var m = M2("#5d4037", 0.85), tw = tb.max.x - tb.min.x, y = (tb.min.y + tb.max.y) / 2 - 0.02;
    mesh(o, new THREE.BoxGeometry(tw * 0.78, 0.38, 0.13), m, (tb.min.x + tb.max.x) / 2, y, tb.min.z - 0.07);
    mesh(o, new THREE.BoxGeometry(tw * 0.6, 0.14, 0.05), m, (tb.min.x + tb.max.x) / 2, y - 0.08, tb.min.z - 0.155);
  });
  // v62 hero costume: chest emblem (canvas texture), cape (a cloth sheet re-shaped every frame by capeAnim), eye mask
  part("emblem", "spine_03", function (o) {
    var tw = tb.max.x - tb.min.x, es = tw * 0.5, x = (tb.min.x + tb.max.x) / 2, y = tb.max.y - es * 0.8, z = profZ(g, y, false);
    if (isNaN(z)) z = tb.max.z;
    var cvs = document.createElement("canvas"); cvs.width = cvs.height = 256;
    var tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
    var m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35, transparent: false, alphaTest: 0.35, roughness: 0.45, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var pl = mesh(o, new THREE.PlaneGeometry(es, es), m, x, y, z + 0.012); pl.castShadow = false; pl.rotation.x = -0.12;
    A.emb = { cv: cvs, tex: tex, key: "" };
  });
  part("cape", "spine_03", function (o) {
    var NX = 8, NY = 16, geo = new THREE.PlaneGeometry(1, 1, NX, NY), m = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.62, side: THREE.DoubleSide });
    var cp = new THREE.Mesh(geo, m); cp.frustumCulled = false; o.add(cp); o.userData.pin = 1; // pinned at the shoulders, hangs in the body frame (not the spine's tilt)
    var tw = tb.max.x - tb.min.x, top = tb.max.y + 0.005, z0 = profZ(g, top, true); if (isNaN(z0)) z0 = tb.min.z;
    A.capeMat = m;
    A.cape = { mesh: cp, NX: NX, NY: NY, x: (tb.min.x + tb.max.x) / 2, top: top, z0: z0 - 0.035, w0: tw * 0.5, L: Math.max(0.3, (top - g.bodyBox.min.y) * 0.62), g: g };
    capeAnim(A, 0, [0.12, 0.012, 0]);
  });
  part("mask", "Head", function (o) {
    var ew = eb.max.x - eb.min.x, eh = Math.max(0.014, eb.max.y - eb.min.y), ey = (eb.min.y + eb.max.y) / 2;
    var er = Math.min(eh * 0.52, ew * 0.17), sep = Math.max(er * 1.4, ew / 2 - er), ez = Math.max(eb.max.z, hb.max.z - hd * 0.2) - er * 0.25;
    var ax = hw / 2 * 1.04, th = Math.asin(Math.min(0.95, sep / ax)), az = Math.max(hd * 0.3, (ez + er * 0.75 - cz) / Math.cos(th)), L = 3.7, bh = er * 4.4;
    var cvs = document.createElement("canvas"); cvs.width = 512; cvs.height = 128; var x = cvs.getContext("2d");
    x.fillStyle = "#ffffff";
    x.beginPath(); x.moveTo(0, 50); x.bezierCurveTo(130, 44, 180, 6, 256, 22); x.bezierCurveTo(332, 6, 382, 44, 512, 50); x.lineTo(512, 78); x.bezierCurveTo(382, 84, 330, 124, 280, 104); x.lineTo(256, 84); x.lineTo(232, 104); x.bezierCurveTo(182, 124, 130, 84, 0, 78); x.closePath(); x.fill();
    var hu = function (sd) { return ((sd * th) + L / 2) / L * 512; }, hwp = er * 1.3 / ((ax + az) / 2) / L * 512, hhp = er * 1.05 / bh * 128;
    [-1, 1].forEach(function (sd) {
      x.save(); x.globalCompositeOperation = "destination-out"; x.beginPath(); x.ellipse(hu(sd), 62, hwp, hhp, sd * 0.12, 0, Math.PI * 2); x.fill(); x.restore();
      x.strokeStyle = "#9a9a9a"; x.lineWidth = 3; x.beginPath(); x.ellipse(hu(sd), 62, hwp + 3, hhp + 3, sd * 0.12, 0, Math.PI * 2); x.stroke();
    });
    var tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
    var m = new THREE.MeshStandardMaterial({ color: 0x111111, map: tex, alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide });
    var band = mesh(o, new THREE.CylinderGeometry(1, 1, 1, 48, 1, true, -L / 2, L), m, cx, ey + er * 0.15, cz); band.scale.set(ax, bh, az); band.castShadow = false;
    A.maskMat = m;
  });
  // v108: frock / dress / skirt / long dress: a flared cloth cone from the waist (rides the pelvis), its length set by dress()
  part("skirt", "pelvis", function (o) {
    var bb = g.bodyBox, Hh = bb.max.y - bb.min.y, tw = tb.max.x - tb.min.x, td = tb.max.z - tb.min.z, wy = tb.min.y + 0.01;
    var geo = new THREE.CylinderGeometry(1, 1.75, 1, 28, 1, true); geo.translate(0, -0.5, 0);
    var m = new THREE.MeshStandardMaterial({ color: 0xec5fa0, roughness: 0.8, side: THREE.DoubleSide });
    var sk = mesh(o, geo, m, (tb.min.x + tb.max.x) / 2, wy, (tb.min.z + tb.max.z) / 2); sk.scale.set(tw * 0.56, 1, Math.max(td, tw * 0.6) * 0.62);
    A.skirt = { mesh: sk, mat: m, wy: wy, knee: bb.min.y + Hh * 0.29, ankle: bb.min.y + Hh * 0.06 };
  });
  // tie (suit)
  // v110: shirt collar + a vertical print strip on the chest (photo / video look)
  part("collar", "spine_03", function (o) {
    var m = M2("#ffffff", 0.8), x = (tb.min.x + tb.max.x) / 2; A.collarMat = m;
    [-1, 1].forEach(function (sd) { var c = mesh(o, new THREE.BoxGeometry(0.07, 0.035, 0.01), m, x + sd * 0.04, tb.max.y + 0.055, tb.max.z - 0.035); c.rotation.z = sd * 0.6; c.rotation.x = -0.5; });
  });
  part("print", "spine_03", function (o) {
    var m = M2("#111111", 0.8); A.printMat = m; var x = (tb.min.x + tb.max.x) / 2;
    var p = mesh(o, new THREE.BoxGeometry(0.035, 0.3, 0.004), m, x - 0.045, tb.max.y - 0.2, tb.max.z + 0.006); p.rotation.x = -0.1; A.printMesh = p; A.printX0 = x;
  });
  // v113: hood (folded on the upper back, a rim round the neck + 2 drawstrings), cargo side pockets, wavy long hair strands
  // v119: a BIG hood lying open behind the head (a shell round the back of the neck and the lower back of the head, its
  // opening facing up / forward), a thick rim round the neck and two PINK drawstrings hanging down the chest with tips
  part("hood", "spine_03", function (o) {
    var m = M2("#f4a6b8", 0.85), x = (tb.min.x + tb.max.x) / 2, tw = tb.max.x - tb.min.x, z0 = (tb.min.z + tb.max.z) / 2, ny = tb.max.y + 0.015, H9 = window.MM3D119 || {}; A.hoodMat = m; m.side = THREE.DoubleSide;
    var hs = H9.hood || 1, shell = mesh(o, new THREE.SphereGeometry(1, 28, 16, Math.PI * 0.85, Math.PI * 1.3, 0, Math.PI * 0.62), m, x, ny + r * 0.3 * hs, Math.min(cz - r * 0.5, tb.min.z + 0.03)); shell.scale.set(r * 1.6 * hs, r * 1.2 * hs, r * 1.0 * hs); /* wider than long hair: the hood shows on both sides of the neck / over the shoulders */ shell.rotation.x = -0.35; A.hoodShell = shell;
    var back = mesh(o, new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), m, x, ny - 0.02, tb.min.z + 0.005); back.scale.set(tw * 0.42, 0.16, 0.08); back.rotation.x = Math.PI * 0.62;
    var rim = mesh(o, new THREE.TorusGeometry(1, 0.3, 10, 32), m, x, ny + 0.005, z0 + 0.005); rim.scale.set(tw * 0.24, (tb.max.z - tb.min.z) * 0.52, 0.1); rim.rotation.x = Math.PI / 2;
    var sm = M2("#f06292", 0.6); A.hoodStr = sm; var tip = M2("#f8bbd0", 0.4); A.hoodTip = tip; var L9 = H9.strLen || 0.27;
    [-1, 1].forEach(function (sd) { var c = mesh(o, new THREE.CylinderGeometry(0.0065, 0.0065, L9, 8), sm, x + sd * tw * 0.075, ny - 0.02 - L9 / 2, tb.max.z + 0.014); c.rotation.x = -0.1; c.rotation.z = sd * 0.04;
      mesh(o, new THREE.CylinderGeometry(0.009, 0.008, 0.03, 8), tip, x + sd * tw * 0.075 + sd * 0.001, ny - 0.035 - L9, tb.max.z + 0.014 + L9 * 0.1); });
  });
  ["l", "r"].forEach(function (sd) {
    part("pocket_" + sd, "thigh_" + sd, function (o) {
      var b = it.bones["thigh_" + sd], c = it.bones["calf_" + sd]; if (!b || !c) return;
      var p0 = new THREE.Vector3(), p1 = new THREE.Vector3(); b.getWorldPosition(p0); c.getWorldPosition(p1);
      var cxb = (g.bodyBox.min.x + g.bodyBox.max.x) / 2, out = p0.x > cxb ? 1 : -1, pc = p0.clone().lerp(p1, 0.5), m = M2("#555555", 0.9); A["pocketMat_" + sd] = m;
      var po = window.MM3D120 && window.MM3D120.on ? window.MM3D120.legR * 0.93 : 0.085; /* v120: flush on the straighter cargo leg */ var bx = mesh(o, new THREE.BoxGeometry(0.03, 0.13, 0.11), m, pc.x + out * po, pc.y, pc.z + 0.005);
      var fl = mesh(o, new THREE.BoxGeometry(0.034, 0.03, 0.115), m, pc.x + out * (po + 0.002), pc.y + 0.065, pc.z + 0.005); fl.userData.flap = 1;
    });
  });
  part("waves", "Head", function (o) {
    var m = M2("#2b1d16", 0.75); A.waveMat = m; var hh = hb.max.y - hb.min.y, ys = hb.min.y + hh * 0.45, ye = tb.max.y - 0.16;
    [[-1, 0.02], [-1, -0.04], [-1, -0.1], [1, 0.02], [1, -0.04], [1, -0.1], [-0.55, -0.16], [0, -0.17], [0.55, -0.16]].forEach(function (q, k) {
      var sd = q[0], dz = q[1], pts = [];
      for (var i = 0; i <= 8; i++) { var u = i / 8, y = ys + (ye - ys) * u, xo = sd * (hw * 0.5 + 0.02 + 0.03 * u) + Math.sin(u * Math.PI * 3 + k) * 0.014 * (0.4 + u), zo = cz + dz * (0.6 + 0.4 * (Math.abs(sd) < 1 ? 1 : 0)) * hd * 5 * 0.2 + Math.cos(u * Math.PI * 3 + k) * 0.01;
        if (Math.abs(sd) < 1) { xo = sd * hw * 0.3 + Math.sin(u * Math.PI * 3 + k) * 0.012; zo = hb.min.z - 0.01 - 0.02 * u; }
        pts.push(new THREE.Vector3(cx + xo, y, zo)); }
      var tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.024 - 0.002 * (k % 3), 7, false); mesh(o, tube, m, 0, 0, 0);
    });
  });
  // v128 (Cartoon 3D, women): a thick side braid from behind the right ear down over the front of the shoulder, and gold
  // jhumka earrings (stud, dome bell, bead fringe) on both ear lobes. Head-bone carried (follow the big cartoon head).
  part("braid", "Head", function (o) {
    var m = M2("#2b1d16", 0.62); A.braidMat = m; var sd = -1, hh = hb.max.y - hb.min.y;
    var p0 = new THREE.Vector3(cx + sd * hw * 0.40, hb.min.y + hh * 0.42, cz - hd * 0.28), p1 = new THREE.Vector3(cx + sd * hw * 0.58, hb.min.y + hh * 0.05, cz - hd * 0.02),
      p2 = new THREE.Vector3(cx + sd * hw * 0.62, hb.min.y - hh * 0.32, cz + hd * 0.30), p3 = new THREE.Vector3(cx + sd * hw * 0.52, hb.min.y - hh * 0.62, cz + hd * 0.46);
    var cu = new THREE.CatmullRomCurve3([p0, p1, p2, p3]), N = 11, sg = new THREE.SphereGeometry(1, 14, 10);
    for (var i = 0; i < N; i++) { var u = i / (N - 1), q = cu.getPointAt(u * 0.92), tg = cu.getTangentAt(u * 0.92), r0 = hw * (0.19 - 0.07 * u);
      var b = mesh(o, sg, m, q.x, q.y, q.z); b.scale.set(r0 * 0.72, r0 * 1.15, r0 * 0.62); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); b.rotateZ((i % 2 ? 1 : -1) * 0.55); b.rotateY((i % 2 ? 1 : -1) * 0.4); }
    var e = cu.getPointAt(0.95), tie = mesh(o, new THREE.TorusGeometry(hw * 0.07, hw * 0.025, 6, 12), M2("#d4423a", 0.5), e.x, e.y, e.z); tie.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), cu.getTangentAt(0.95));
    var tf = mesh(o, new THREE.ConeGeometry(hw * 0.085, hh * 0.16, 10), m, p3.x, p3.y - hh * 0.02, p3.z); tf.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), cu.getTangentAt(1));
  });
  part("jhumka", "Head", function (o) {
    var gold = new THREE.MeshStandardMaterial({ color: 0xffc24a, roughness: 0.28, metalness: 0.55, emissive: 0x6a3d00 }), gem = M2("#c2185b", 0.3), hh = hb.max.y - hb.min.y, s9 = hw * 0.07;
    [-1, 1].forEach(function (sd) { var x = cx + sd * (hw * 0.56 + s9 * 0.3), y = hb.min.y + hh * 0.3, z = cz + hd * 0.04;
      mesh(o, new THREE.SphereGeometry(s9 * 0.55, 10, 8), gold, x, y, z); mesh(o, new THREE.SphereGeometry(s9 * 0.3, 8, 6), gem, x, y, z + s9 * 0.42);
      mesh(o, new THREE.CylinderGeometry(s9 * 0.12, s9 * 0.12, s9 * 0.8, 6), gold, x, y - s9 * 0.7, z);
      var bell = mesh(o, new THREE.SphereGeometry(s9 * 1.15, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), gold, x, y - s9 * 2.3, z); bell.scale.y = 1.15; bell.material = gold; bell.material.side = THREE.DoubleSide;
      for (var k = 0; k < 10; k++) { var a = k / 10 * Math.PI * 2; mesh(o, new THREE.SphereGeometry(s9 * 0.2, 6, 4), k % 2 ? gem : gold, x + Math.cos(a) * s9 * 0.98, y - s9 * 2.55, z + Math.sin(a) * s9 * 0.98); }
    });
  });
  // v115: long hair that moves: 13 strand tubes (flattened, tapering) whose points MM115.hair3d writes every frame from the
  // character's hair track (spring chains on the head, simulated from the video moves); built round the head centre in the
  // bind pose, carried by the Head bone
  part("hairsim", "Head", function (o) {
    if (!window.MM115) return; var M5 = window.MM115, S = M5.STR.length, NV = S * M5.SMP * M5.RAD;
    var geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); geo.setIndex(M5.hairIndex(S));
    geo.attributes.position.setUsage(THREE.DynamicDrawUsage); geo.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    var m = new THREE.MeshStandardMaterial({ color: 0x2b1d16, roughness: 0.7, side: THREE.DoubleSide }); A.hairsimMat = m;
    var ms = new THREE.Mesh(geo, m); ms.frustumCulled = false; o.add(ms);
    var Hh = g.bodyBox.max.y - g.bodyBox.min.y; A.hairsim = { geo: geo, mesh: ms, c0: [cx, (hb.min.y + hb.max.y) / 2 - (hb.max.y - hb.min.y) * 0.05, cz], k: Hh / 1.7 };
  });
  // v120: ONE hair layer for a video person with moving hair: the model's own textured hair (light brown under the dark
  // strands = doubled, two-coloured hair) is hidden and this curly cap covers the crown, the back and the sides of the head
  // (open over the face), with ringlet bumps round it, in the SAME material as the ringlet strands (one colour)
  part("hairscalp", "Head", function (o) {
    var m = A.hairsimMat || new THREE.MeshStandardMaterial({ color: 0x2b1d16, roughness: 0.7, side: THREE.DoubleSide }); A.hairsimMat = m;
    var rx = hw * 0.56, ry = (top - hb.min.y) * 0.5, rz = hd * 0.58, yc = top - ry * 0.98, zc = cz - hd * 0.03, P = [], N = [];
    var add = function (geo, sx, sy, sz, tx, ty, tz) { var g2 = geo.index ? geo.toNonIndexed() : geo, pa = g2.getAttribute("position"), na = g2.getAttribute("normal");
      for (var i = 0; i < pa.count; i++) { P.push(cx + tx + pa.getX(i) * sx, yc + ty + pa.getY(i) * sy, zc + tz + pa.getZ(i) * sz); var nx = na.getX(i) / sx, ny = na.getY(i) / sy, nz = na.getZ(i) / sz, nl = Math.hypot(nx, ny, nz) || 1; N.push(nx / nl, ny / nl, nz / nl); } };
    add(new THREE.SphereGeometry(1, 30, 10, 0, Math.PI * 2, 0, Math.PI * 0.3), rx * 1.06, ry * 1.08, rz * 1.06, 0, 0, 0); // crown down to the hairline
    add(new THREE.SphereGeometry(1, 30, 16, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.7), rx * 1.08, ry * 1.1, rz * 1.08, 0, 0, 0); // back + sides, open over the face
    for (var k = 0; k < 64; k++) { // ringlet bumps on the cap (volume, a curly outline)
      var th = 0.1 + (k % 8) / 7 * 0.58, ph = Math.PI * (0.85 + ((k * 0.618) % 1) * 1.3); if (th < 0.3) ph = (k * 2.39996) % (Math.PI * 2);
      var sx = Math.sin(th * Math.PI), bx = -Math.cos(ph) * sx, bz = Math.sin(ph) * sx, by = Math.cos(th * Math.PI), r = (th < 0.3 ? 0.013 : 0.017) + 0.006 * ((k * 5) % 3) / 2;
      if (bz > 0.55 && by < 0.75) continue; // not over the face
      add(new THREE.SphereGeometry(1, 7, 5), r, r * 1.15, r, bx * rx * 1.1, by * ry * 1.1, bz * rz * 1.1);
    }
    var geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    var ms = new THREE.Mesh(geo, m); ms.frustumCulled = false; o.add(ms); A.hairscalp = ms;
  });
  // v114: real 3D sneakers (the body's feet alone looked like bare feet / legs): sole + toe box + ankle collar + toe cap +
  // laces + heel tab, built round the foot / ball bones in the bind pose and carried by the foot bone
  ["l", "r"].forEach(function (sd) {
    part("shoe_" + sd, "foot_" + sd, function (o) {
      var fb = it.bones["foot_" + sd], bb = it.bones["ball_" + sd]; if (!fb || !bb) return;
      var A0 = new THREE.Vector3(), B0 = new THREE.Vector3(); fb.getWorldPosition(A0); bb.getWorldPosition(B0);
      var y0 = g.bodyBox.min.y, dx = B0.x - A0.x, dz = B0.z - A0.z, dl = Math.hypot(dx, dz) || 0.1; dx /= dl; dz /= dl;
      var Hh = g.bodyBox.max.y - g.bodyBox.min.y, k = Hh / 1.75; // shoe sizes in metres for a 1.75 m body
      var toe = new THREE.Vector3(B0.x + dx * 0.075 * k, y0, B0.z + dz * 0.075 * k), heel = new THREE.Vector3(A0.x - dx * 0.055 * k, y0, A0.z - dz * 0.055 * k);
      var L = toe.distanceTo(heel), W = 0.112 * k, C = toe.clone().add(heel).multiplyScalar(0.5), yaw = Math.atan2(dx, dz), ank = Math.max(0.06 * k, A0.y - y0);
      var up = M2("#eeeeee", 0.55), sole = M2("#fafafa", 0.8), edge = M2("#9e9e9e", 0.85), lace = M2("#ffffff", 0.6);
      A["shoeUp_" + sd] = up; A["shoeSole_" + sd] = sole; A["shoeLace_" + sd] = lace; A["shoeEdge_" + sd] = edge;
      var grp = new THREE.Group(); grp.position.copy(C); grp.rotation.y = yaw; o.add(grp); // shoe space: +z = toes, y up from the floor
      var sm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28), sole); sm.scale.set(W / 2 + 0.006 * k, 0.03 * k, L / 2 + 0.008 * k); sm.position.set(0, 0.012 * k, 0); grp.add(sm);
      var em = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28), edge); em.scale.set(W / 2 + 0.0075 * k, 0.006 * k, L / 2 + 0.0095 * k); em.position.set(0, 0.002 * k, 0); grp.add(em);
      var tb2 = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), up); tb2.scale.set(W / 2, 0.062 * k, L / 2); tb2.position.set(0, 0.026 * k, 0); grp.add(tb2);
      var hz = -L / 2 + 0.06 * k, ch = ank + 0.03 * k - 0.026 * k;
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.047 * k, 0.056 * k, ch, 20), up); col.position.set(0, 0.026 * k + ch / 2, hz); grp.add(col);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), sole); cap.scale.set(W / 2 + 0.002 * k, 0.034 * k, L * 0.2); cap.position.set(0, 0.024 * k, L / 2 - L * 0.2 + 0.004 * k); grp.add(cap);
      for (var li = 0; li < 4; li++) { var u = li / 3, z = L * 0.22 - u * L * 0.32, yy = 0.026 * k + 0.062 * k * Math.sqrt(Math.max(0, 1 - Math.pow(z / (L / 2), 2))) + 0.002 * k + u * 0.02 * k; var lm = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.005 * k, 0.008 * k), lace); lm.position.set(0, yy, z); grp.add(lm); }
      var tab = new THREE.Mesh(new THREE.BoxGeometry(0.03 * k, 0.03 * k, 0.012 * k), edge); tab.position.set(0, 0.026 * k + ch - 0.006 * k, hz - 0.05 * k); grp.add(tab);
    });
  });
  part("tie", "spine_03", function (o) {
    var m = M2("#b71c1c", 0.6), x = (tb.min.x + tb.max.x) / 2;
    var t = mesh(o, new THREE.BoxGeometry(0.055, 0.28, 0.012), m, x, tb.max.y - 0.2, tb.max.z + 0.004); t.rotation.x = -0.12;
    mesh(o, new THREE.BoxGeometry(0.04, 0.035, 0.02), m, x, tb.max.y - 0.045, tb.max.z - 0.01);
  });
  // v128 WIP 4 (Cartoon women, refs): puffy short sleeves on the blouse (tshirt / shirt / kurta / dress), carried by the upper arm bones
  ["l", "r"].forEach(function (sd) { var ua = it.bones && it.bones["upperarm_" + sd], la = it.bones && it.bones["lowerarm_" + sd]; if (!ua || !la) return;
    part("puff_" + sd, "upperarm_" + sd, function (o) { var S0 = ua.getWorldPosition(new THREE.Vector3()), E0 = la.getWorldPosition(new THREE.Vector3()), d = E0.clone().sub(S0), L = d.length(); d.normalize();
      var m = A["puffMat_" + sd] = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.85 }), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      var b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m); b.scale.set(L * 0.36, L * 0.34, L * 0.34); b.position.copy(S0).addScaledVector(d, L * 0.24); b.quaternion.copy(q); o.add(b);
      var r2 = new THREE.Mesh(new THREE.TorusGeometry(L * 0.2, L * 0.035, 8, 20), A.puffBand = A.puffBand || new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.5, metalness: 0.4 })); r2.position.copy(S0).addScaledVector(d, L * 0.52); r2.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)); o.add(r2); }); });
  if (window.MM3D123) try { window.MM3D123.parts({ THREE: THREE, part: part, mesh: mesh, M2: M2, g: g, tb: tb, hb: hb, eb: eb, r: r, cx: cx, cz: cz, top: top, hw: hw, hd: hd, A: A, it: it, profZ: profZ }); } catch (e) { if (window.console) console.warn("v123 parts", e); } // v123: crowns, jewellery, sash, armour, tail, wings, muzzle, weapons, ten heads
  return A;
}
// v62 cape: rows hang from the shoulders along a bent centre line (angle a0 back from straight down), ripple with time and
// never go inside the body's back (bind-pose profile). p = [a0, slow ripple, fast ripple]; all from timeline time t.
function capeAnim(A, t, p, prof) {
  var C = A.cape; if (!C) return;
  function backAt(y) { var r = NaN; if (prof) for (var i = 0; i < prof.length; i++) if (Math.abs(prof[i][0] - y) < 0.035 && !(prof[i][1] >= r)) r = prof[i][1]; return isNaN(r) ? profZ(C.g, y, true) : r; }
  var pos = C.mesh.geometry.attributes.position, NX = C.NX, NY = C.NY, seg = C.L / NY, y = C.top, z = C.z0, a, ix, iy, v, u;
  for (iy = 0; iy <= NY; iy++) {
    v = iy / NY;
    if (iy) {
      a = p[0] + p[0] * 0.25 * v + Math.sin(t * 2.1 - v * 3) * p[1] * 2 * v + Math.sin(t * 8.5 - v * 5) * p[2] * 1.5 * v;
      y -= Math.cos(a) * seg; z -= Math.sin(a) * seg;
      var lim = backAt(y), gap = 0.035 + 0.04 * Math.min(1, v * 3); if (!isNaN(lim) && z > lim - gap) z = lim - gap;
    }
    for (ix = 0; ix <= NX; ix++) {
      u = ix / NX * 2 - 1;
      var hw = C.w0 * (1 + 0.85 * v) * (1 - 0.15 * Math.min(1, p[0]) * v), wav = Math.sin(t * 2.1 - v * 5 + u * 2.2) * p[1] + Math.sin(t * 8.5 - v * 7 + u * 3.1) * p[2];
      var curl = (0.1 * (1 - v) * (1 - v) + 0.07 * v) * u * u, fold = Math.sin(u * Math.PI * 2.5 + t * 1.3 + v * 2) * (0.012 + 0.6 * p[2]) * v;
      pos.setXYZ(iy * (NX + 1) + ix, C.x + u * hw, y + Math.abs(u) * 0.015 * v, z + curl + fold + wav * v);
    }
  }
  pos.needsUpdate = true; C.mesh.geometry.computeVertexNormals(); C.mesh.geometry.computeBoundingSphere();
}
// cape motion from the step: hanging, walking, running, jumping, flying (pitch: body tilts, so the cape trails along it)
function capeOf(act, ex) {
  ex = ex || {};
  if (ex.fp) return ex.fp.lift > 0.2 || ex.fp.speed ? [0.22, 0.03, 0.06] : [0.25, 0.025, 0.03];
  if (ex.jp) return [0.55, 0.03, 0.045];
  if (/^(Run|Jog)/.test(act) || act === "Fly") return [0.9, 0.03, 0.045];
  if (act === "Walk" || act === "Collide & fall") return [0.38, 0.03, 0.02];
  if (/Dance|Fight|Punch|Kick|Dodge|Celebrate/.test(act)) return [0.25, 0.03, 0.015];
  return [0.12, 0.014, 0];
}
var PIN = { m: new THREE.Matrix4(), m2: new THREE.Matrix4(), mi: new THREE.Matrix4(), c1: new THREE.Matrix4(), c2: new THREE.Matrix4(), a: new THREE.Vector3(), b: new THREE.Vector3(), v: new THREE.Vector3() };
// v62 cape frame: the body's frame (root: yaw, flying pitch, scale), moved so the shoulder point follows the spine bone
function pinMat(it, out) {
  var C = it.acc.cape, b = it.bones.spine_03, inv = it.restInv.spine_03;
  var RM = out.multiplyMatrices(it.root.matrixWorld, it.rootInv), anc = PIN.a.set(C.x, C.top, C.z0);
  var pw = PIN.b.copy(anc).applyMatrix4(PIN.c1.multiplyMatrices(b.matrixWorld, inv)), pr = anc.applyMatrix4(RM);
  RM.elements[12] += pw.x - pr.x; RM.elements[13] += pw.y - pr.y; RM.elements[14] += pw.z - pr.z;
  return RM;
}
// the body's back as it is posed now (upper back carried by spine_03, lower by the pelvis), in the cape's frame
function capeProf(it) {
  var C = it.acc.cape, P = C.g.prof, tb = C.g.torso, out = []; if (!P || !it.bones.spine_03) return out;
  var Mi = PIN.mi.copy(pinMat(it, PIN.m2)).invert(), A1 = PIN.c1.multiplyMatrices(it.bones.spine_03.matrixWorld, it.restInv.spine_03);
  var A2 = it.bones.pelvis && it.restInv.pelvis ? PIN.c2.multiplyMatrices(it.bones.pelvis.matrixWorld, it.restInv.pelvis) : A1;
  for (var j = 0; j < P.NB; j++) {
    var z = P.bz[j]; if (z > 1e8) continue; var y = P.y0 + (j + 0.5) / P.NB * P.yh; if (y > C.top + 0.03 || y < C.top - C.L * 1.15) continue;
    var v = PIN.v.set(C.x, y, z).applyMatrix4(y > tb.min.y - 0.03 ? A1 : A2).applyMatrix4(Mi); out.push([v.y, v.z]);
  }
  return out;
}
function placeAcc(it) {
  var A = it.acc; if (!A) return;
  A.group.visible = it.holder.visible;
  for (var k in A.parts) {
    var o = A.parts[k]; if (!o.visible) continue;
    var b = it.bones[o.userData.bone], inv = it.restInv[o.userData.bone]; if (!b || !inv) { o.visible = false; continue; }
    o.matrix.multiplyMatrices(b.matrixWorld, inv);
    if (o.userData.pin && A.cape && it.rootInv) o.matrix.copy(pinMat(it, PIN.m));
    o.matrixWorldNeedsUpdate = true;
  }
  A.group.updateMatrixWorld(true);
}

/* ---------- advanced: body shapes + pro outfits ---------- */
var SHAPE_PRESETS = {
  normal: {}, slim: { weight: -0.9, height: 0.25 }, fat: { weight: 1, belly: 1, hips: 0.4 }, muscular: { muscle: 1, shoulders: 0.7, weight: 0.15 },
  tall: { height: 1 }, short: { height: -1 }, bodybuilder: { muscle: 1, shoulders: 1, weight: 0.4 }, curvy: { hips: 1, weight: 0.3 }
};
function shapeOf(o) {
  var s = Object.assign({}, SHAPE_PRESETS[o.shapePreset] || {}, o.shape || {}), c = function (v) { return Math.max(-1, Math.min(1, +v || 0)); };
  if (toonOn() && (o.type === "woman" || o.type === "girl") && (!o.shapePreset || o.shapePreset === "normal") && !(o.shape && Object.keys(o.shape).length)) s = { weight: window.MM128.K.slim, hips: window.MM128.K.hips }; // v128 WIP 4: slim cartoon women (refs)
  return { height: c(s.height), weight: c(s.weight), belly: Math.max(0, c(s.belly)), muscle: Math.max(0, c(s.muscle)), shoulders: c(s.shoulders), hips: c(s.hips), head: c(s.head) };
}
var OUTFITS = {
  military: { top: "#5b6b35", bot: "#5b6b35", shoe: "#1a1a1a", camo: 1, long: 1, hat: "helmet" },
  police: { top: "#c2a46e", bot: "#c2a46e", shoe: "#111111", long: 1, hat: "police" },
  doctor: { top: "#f5f7f8", bot: "#5c8fc7", shoe: "#eeeeee", long: 1, coat: 1 },
  chef: { top: "#fafafa", bot: "#222222", shoe: "#111111", long: 1, hat: "chef" },
  suit: { top: "#1f2937", bot: "#1f2937", shoe: "#2a1d15", long: 1, tie: 1 }
};
// v118: the baggy look's sizes (tests / tuning: window.MM3D118)
var ST8 = window.MM3D118 = window.MM3D118 || { hem: 0.485, pull: 0.85, overX: 1.3, overZ: 1.2, legR: 0.112, band: 0.09 };
// v119: full baggy wide cargo trousers (a wider leg that widens toward the ankle) + the big hood (window.MM3D119)
var ST9 = window.MM3D119 = window.MM3D119 || { on: 1, legR: 0.13, flare: 0.22, hood: 1.15, strLen: 0.27 };
// v120: loose STRAIGHT cargo like his clip (v119 was a balloon pinched round the ankle): leg radius, widening toward the
// ankle, the widening reaches down to the shoe top (lo / hi = body height), pull-in of points outside the leg (window.MM3D120)
var ST20 = window.MM3D120 = window.MM3D120 || { on: 1, legR: 0.108, flare: 0.04, lo: 0.0, hi: 0.02, kOut: 1.0, inner: 0.06, top: 0.65, topLo: 0.2, pk: 0 }; // v120 WIP 5: thighs taper to 0.65 of the leg radius toward the hips (f 0.2 → 1) so the two legs stay apart like hers (thigh 0.56 → 0.32, hips 1.12 → 0.86; video 0.27 / 0.85), no side pocket boxes (her cargo has none sticking out) // owner 20 Dec: NO balloon, straight like the video (mid-thigh 0.28 / mid-shin 0.29 torso)
function dress(it, c) {
  var o = c.o || {}, sig = JSON.stringify(o) + "|" + (c.op == null ? 1 : c.op); if (sig === it.look) return; it.look = sig;
  var fem = it.key === "f", old = o.type === "oldman" || o.type === "oldwoman";
  var skin = hexC(o.skin, "#e8b98f"), top = hexC(o.topCol, "#1e88e5"), bot = hexC(o.botCol, "#fafafa");
  var shoe = o.shoeCol ? hexC(o.shoeCol, "#eeeeee") : o.shoes === "formal" ? hexC("#2a1d15") : o.shoes === "sandals" ? hexC("#7a4a2a") : hexC("#eeeeee"); // v108: detected shoe colour
  var T = o.top || "tshirt", Bt = o.bottom || "pants", long = T === "shirt" || T === "kurta" || T === "saree";
  var G = [[skin, 0], [top, 1], [top, 1], [top, long ? 1 : 0], [skin, 0], [bot, 1], [bot, Bt === "pants" || Bt === "dhoti" ? 1 : 0], [shoe, o.shoes === "sandals" ? 0.55 : 1]];
  if (T === "dress" || T === "saree") { G[5] = [top, 1]; G[6] = [top, T === "saree" ? 1 : 0]; G[3] = [top, T === "saree" ? 0 : 0]; }
  if (T === "kurta") { G[5] = [top, 1]; }
  if (T === "shirt") { var slc = o.sleeveCol ? hexC(o.sleeveCol, "#1e88e5") : top; G[2] = [slc, 1]; G[3] = [slc, o.sleeves === "rolled" ? 0.35 : o.sleeves === "short" ? 0 : 1]; } // v110: sleeve colour + rolled / short sleeves
  if (Bt === "skirt" && T !== "dress" && T !== "saree") G[6] = [skin, 0];
  if (Bt === "dhoti") { G[6] = [bot, 1]; }
  var OF = OUTFITS[o.outfit];
  if (OF) {
    var t2 = hexC(OF.top), b2 = hexC(OF.bot), s2 = hexC(OF.shoe);
    G = [[skin, 0], [t2, 1], [t2, 1], [t2, OF.long ? 1 : 0], [skin, 0], [OF.coat ? t2 : b2, 1], [b2, 1], [s2, 1]];
  }
  // v62 hero suit: one colour, gloves and knee boots in the accent colour; a full mask paints the head and hides the hair
  var HS0 = !!o.suit, FM = o.mask === "full";
  if (HS0) { var sc0 = hexC(o.suitCol, "#1565c0"), ac0 = hexC(o.suitAcc, "#c62828"); G = [[skin, 0], [sc0, 1], [sc0, 1], [sc0, 1], [ac0, 1], [sc0, 1], [ac0, 1], [ac0, 1]]; }
  if (FM) G[0] = [hexC(o.maskCol, "#c62828"), 1];
  var sh = shapeOf(o), mu = sh.muscle, wt = sh.weight, fat = Math.max(0, wt), thin = Math.min(0, wt);
  // metres pushed out (+) or in (-) per region: head, torso, upper arm, lower arm | hand, hips+thigh, calf, foot
  var IA = [0, 0.055 * fat + 0.016 * thin + 0.008 * mu, 0.016 * fat + 0.007 * thin + 0.02 * mu, 0.01 * fat + 0.005 * thin + 0.011 * mu];
  var IB = [0, 0.045 * fat + 0.013 * thin + 0.012 * mu, 0.013 * fat + 0.006 * thin + 0.009 * mu, 0];
  // v118: baggy clothes as real shapes (a boxy oversized hoodie over the hips, straight wide trouser legs) instead of a
  // swollen body; the v115 swelling stays for a body without the v118 measurements
  var bagTop = o.topKind === "hoodie" && !OF && !HS0 && T !== "dress" && T !== "saree" && T !== "kurta", bagLeg = o.pantsFit === "loose" && !OF && !HS0 && Bt === "pants", has8 = it.mats.body.some(function (m) { return m.userData.U.v118; });
  if (bagLeg) { if (has8) { IB[1] += 0.012; IB[2] += 0.03; } else { IB[1] += 0.046; IB[2] += 0.058; } } // v113: loose (cargo) pants · v115: baggier (she wears wide cargo pants)
  if (bagTop) { if (has8) { IA[1] += 0.012; IA[2] += 0.024; IA[3] += 0.02; } else { IA[1] += 0.022; IA[2] += 0.014; IA[3] += 0.012; } } // v115: an oversized hoodie (body + sleeves) · v118: roomier sleeves
  var sl2 = !OF && !HS0 && o.sleeveL && o.sleeveR && T !== "dress" && T !== "saree", bd2 = !OF && !HS0 && !!o.bandCol && T !== "dress" && T !== "saree";
  var op = c.op == null ? 1 : Math.max(0, Math.min(1, +c.op));
  it.mats.body.forEach(function (m) {
    var U = m.userData.U; U.uSkin.value.copy(skin);
    G.forEach(function (g, i) { U.uG.value[i].set(g[0].r, g[0].g, g[0].b, g[1]); });
    U.uInfA.value.set(IA[0], IA[1], IA[2], IA[3]); U.uInfB.value.set(IB[0], IB[1], IB[2], IB[3]); it.infA = IA; it.infB = IB;
    U.uShp.value.set(0.12 * sh.belly, 0.03 * mu, sh.hips > 0 ? 0.035 * sh.hips : 0.018 * sh.hips, 0);
    U.uCamo.value.set(OF && OF.camo && !HS0 ? 1 : 0, 12, 0, 0);
    var cL = hexC(o.sleeveL, "#ffffff"), cR = hexC(o.sleeveR, "#ffffff"), cB = clothOff(hexC(o.bandCol, "#ffffff"), skin);
    U.uSl.value.set(cL.r, cL.g, cL.b, sl2 ? 1 : 0); U.uSr.value.set(cR.r, cR.g, cR.b, sl2 ? 1 : 0); U.uBand.value.set(cB.r, cB.g, cB.b, bd2 ? 1 : 0); U.uBandY.value.set(0.64, 0.565, 0, 0);
    var hem8 = ST8.hem; U.uBag.value.set(hem8, bagTop && U.v118 ? 1 : 0, ST8.pull, ST9.on ? ST9.flare : 0); /* v119: w = the trousers widen toward the ankle */ if (U.v118box) U.uBox.value.set(U.v118box[0], U.v118box[1], U.v118box[2] * ST8.overX, U.v118box[3] * ST8.overZ); U.uLeg2.value.x = ST20.on ? ST20.legR : ST9.on ? ST9.legR : ST8.legR; if (ST20.on) { U.uBag.value.w = ST20.flare; U.uLeg3.value.set(ST20.lo, ST20.hi, ST20.kOut, ST20.inner); U.uLeg4.value.set(ST20.top != null ? ST20.top : 1, ST20.topLo || 0, U.uLeg4.value.z, U.uLeg4.value.w); /* v121: z / w = the trouser top kept out where it was when the hip joints move in (MM121.pre3d) */ } else { U.uLeg3.value.set(0.03, 0.075, 0.6, 0.3); U.uLeg4.value.set(1, 0, 0, 0); } U.uLeg2.value.y = bagLeg && U.v118 ? 1 : 0;
    if (bagTop && U.v118) U.uBandY.value.set(hem8 + ST8.band, hem8, 0, 0); // the band sits at the bottom of the longer hoodie
    m.transparent = op < 1; m.opacity = op; m.depthWrite = op >= 1;
  });
  var hc = hexC(old ? "#c8c8c8" : o.hairCol, "#1b1b1b");
  it.mats.hair.forEach(function (m) { m.userData.U.uHair.value.copy(hc); m.transparent = op < 1; m.opacity = op; });
  it.shape = sh;
  if (it.acc && it.acc.parts) {
    var P = it.acc.parts, hat = OF && OF.hat;
    var PH = !!(o.face && o.face.img && !o.faceOff && window.MMFACE && !FM); // v106: a photo face replaces the cartoon eyes / mouth
    if (P.face) P.face.visible = !PH;
    if (P.photo) P.photo.visible = PH && window.MMFACE.ready(o.face);
    if (it.acc.faceMats) { it.acc.faceMats.lid.color.copy(FM ? hexC(o.maskCol, "#c62828") : skin).multiplyScalar(0.92); it.acc.faceMats.brow.color.copy(hexC(old ? "#9e9e9e" : o.hairCol, "#1b1b1b")).multiplyScalar(0.8); }
    if (P.face && P.face.userData.eyes) P.face.userData.eyes.forEach(function (e) { e.brow.visible = !FM; });
    if (P.emblem) P.emblem.visible = HS0 && !!o.emblem;
    if (P.cape) P.cape.visible = !!o.cape;
    // v108: frock / dress (top colour, to the knees), long dress / saree (to the ankles), skirt (bottom colour, to the knees)
    var SKa = !OF && !HS0 && (T === "dress" || T === "saree" || Bt === "skirt"), SK = it.acc.skirt;
    if (P.skirt) P.skirt.visible = SKa;
        if (SKa && SK) { var sy = T === "saree" ? SK.ankle : SK.knee + (T === "dress" ? 0.02 : 0); SK.mesh.scale.y = Math.max(0.1, SK.wy - sy); SK.mat.color.copy(T === "dress" || T === "saree" ? top : bot); SK.mat.opacity = op; SK.mat.transparent = op < 1; }
    if (P.mask) P.mask.visible = o.mask === "eye";
    if (it.acc.capeMat) it.acc.capeMat.color.copy(hexC(o.capeCol, "#c62828"));
    if (it.acc.maskMat) it.acc.maskMat.color.copy(hexC(o.maskCol, "#111111"));
    var EB = it.acc.emb, ek = [o.emblem, o.embCol, o.suitCol, o.embTxt].join("|");
    if (EB && HS0 && o.emblem && EB.key !== ek && window.MMHERO) { var ex2 = EB.cv.getContext("2d"); ex2.clearRect(0, 0, 256, 256); window.MMHERO.emblem(ex2, o.emblem, 128, 128, 112, o.embCol, o.suitCol || "#1565c0", o.embTxt); EB.tex.needsUpdate = true; EB.key = ek; }
    if (P.glasses) { P.glasses.visible = !!o.glasses && !PH; var GU = P.glasses.userData; if (GU.lens) { var sun = o.glassType === "sun"; GU.lens.color.copy(sun ? hexC(o.lensCol, "#1c2a38") : hexC("#223344")); GU.lens.opacity = sun ? 0.96 : 0.35; GU.lens.userData.base = GU.lens.opacity; /* v113: the opacity loop below starts from this (a look changed to sunglasses after the first dress kept clear lenses) */ GU.lens.metalness = sun && o.mirror ? 0.85 : 0; GU.lens.roughness = sun && o.mirror ? 0.12 : 0.1; (GU.rims || []).forEach(function (r) { r.scale.set(o.glassShape === "wayfarer" ? 1.22 : 1, o.glassShape === "wayfarer" ? 0.82 : 1, 1); }); } }
    if (P.collar) { P.collar.visible = !!o.collar && T === "shirt" && !OF && !HS0; if (it.acc.collarMat) it.acc.collarMat.color.copy(top); }
    if (P.print) { P.print.visible = !!o.print && T === "shirt" && !OF && !HS0; if (it.acc.printMat) it.acc.printMat.color.copy(hexC(o.printCol, "#111111")); if (it.acc.printMesh && o.printX != null) it.acc.printMesh.position.x = it.acc.printX0 + Math.max(-0.3, Math.min(0.3, o.printX - 0.5)) * 0.25; }
    if (P.hood) { P.hood.visible = !!o.hood && !OF && !HS0 && T !== "dress" && T !== "saree"; if (it.acc.hoodMat) it.acc.hoodMat.color.copy(clothOff(hexC(o.hoodCol || o.bandCol || o.topCol, "#f4a6b8"), skin)); if (it.acc.hoodStr) { var pk9 = hexC(o.hoodStrCol || "#f06292", "#f06292"); it.acc.hoodStr.color.copy(pk9); if (it.acc.hoodTip) it.acc.hoodTip.color.copy(pk9).lerp(new THREE.Color(1, 1, 1), 0.45); } } // v119: PINK drawstrings (owner)
    ["l", "r"].forEach(function (sd) { var pk = P["pocket_" + sd]; if (pk) { pk.visible = !!o.cargo && Bt === "pants" && !OF && !HS0 && !(ST20.on && ST20.pk === 0); var pm = it.acc["pocketMat_" + sd]; if (pm) pm.color.copy(bot).multiplyScalar(0.82); } });
    // v114: 3D sneakers (sneakers only: not sandals / formal shoes, not under a hero suit's boots or an outfit's shoes)
    ["l", "r"].forEach(function (sd) { var sp = P["shoe_" + sd]; if (!sp) return; var on = (o.shoes || "sneakers") === "sneakers" && !OF && !HS0 && !window.__v114NoShoes; sp.visible = on; if (!on) return;
      var sc2 = hexC(o.shoeCol, "#eeeeee"), wh = (sc2.r + sc2.g + sc2.b) / 3 > 0.7;
      if (it.acc["shoeUp_" + sd]) it.acc["shoeUp_" + sd].color.copy(sc2); if (it.acc["shoeSole_" + sd]) it.acc["shoeSole_" + sd].color.copy(wh ? new THREE.Color(0.97, 0.97, 0.97) : new THREE.Color(0.93, 0.93, 0.93));
      if (it.acc["shoeLace_" + sd]) it.acc["shoeLace_" + sd].color.copy(wh ? new THREE.Color(0.86, 0.86, 0.88) : new THREE.Color(1, 1, 1)); if (it.acc["shoeEdge_" + sd]) it.acc["shoeEdge_" + sd].color.copy(wh ? new THREE.Color(0.55, 0.57, 0.6) : sc2.clone().multiplyScalar(0.6)); });
    var HSIM = !!(P.hairsim && window.MM115 && window.MM115.hairOn(c)); // v115: moving hair strands for a video person with long hair
    var ONE = HSIM && !!(window.MM120 && window.MM120.isOne(c)); it.v120one = ONE; // v120: one hair layer, one dark brown colour
    if (P.hairsim) { P.hairsim.visible = HSIM; if (it.acc.hairsimMat) { var hm0 = it.acc.hairsimMat; if (ONE && o.hairVid) { /* v120: the video's own hair colours, set per frame by MM120.hair3d */ } else if (ONE) { var h20 = hexC(window.MM120.hairHex(o.hairCol), "#3a2618"), E20 = window.MM120.ST.flat; hm0.color.copy(h20).multiplyScalar(1 - E20); hm0.emissive.copy(h20).multiplyScalar(E20); hm0.roughness = 0.85; } else { hm0.color.copy(hc).multiplyScalar(0.92); hm0.emissive.setRGB(0, 0, 0); hm0.roughness = 0.7; } } }
    if (P.hairscalp) P.hairscalp.visible = ONE;
    if (P.waves) { P.waves.visible = !!o.hairWavy && (o.hair === "long") && !FM && !HSIM; if (it.acc.waveMat) it.acc.waveMat.color.copy(hc).multiplyScalar(0.9); }
    if (P.cap) P.cap.visible = !!o.cap && !hat;
    if (P.helmet) P.helmet.visible = hat === "helmet";
    if (P.police) P.police.visible = hat === "police";
    if (P.chef) P.chef.visible = hat === "chef";
    if (P.watch) P.watch.visible = !!o.watch;
    if (P.bag) P.bag.visible = !!o.bag;
    if (P.tie) P.tie.visible = !!(OF && OF.tie) && !HS0;
    if (it.acc.capMat) it.acc.capMat.color.copy(hexC(o.capCol, "#e53935"));
    it.c8 = { puff: it.key === "f" && !OF && !HS0 && (T === "tshirt" || T === "shirt" || T === "kurta" || T === "dress") && !(o.epic && o.epic.bare), skirt: SKa && Bt === "skirt" && T !== "saree" && T !== "dress", flare: SKa && T !== "saree", sy: SK ? SK.mesh.scale.y : 1, top: top.clone() }; // v128 WIP 4: what the Cartoon look changes per frame (puff sleeves, long patterned skirt)
    if (window.MM3D123) try { window.MM3D123.dress(P, o, it, hexC, skin); } catch (e) { if (window.console) console.warn("v123 dress", e); } // v123: the epic pieces on / off + colours
    it.acc.group.traverse(function (x) { if (x.isMesh) { var mt = x.material; if (mt.userData.base == null) mt.userData.base = mt.opacity; mt.opacity = mt.userData.base * op; mt.transparent = mt.opacity < 1; } });
  }
  var hair = hairFor(o, fem); it.c0hair = o.hair || "short"; // v128: braid / jhumkas only with long hair
  it.meshes.forEach(function (x) {
    if (/^Hair_/.test(x.name)) x.visible = !FM && ((x.name === hair && !it.v120one) || (x.name === "Hair_Beard" && !!(o.beard || o.mustache) && !(o.face && o.face.img && !o.faceOff)));
    if (x.name === "Hair_Beard" && x.material && x.material.userData && x.material.userData.U) { // v110: its own beard colour (greying)
      if (o.beardCol && !x.userData.ownMat) { var bm = hairMat(x.material); bm.map = x.material.map; x.material = bm; x.userData.ownMat = 1; }
      if (x.userData.ownMat) x.material.userData.U.uHair.value.copy(hexC(old ? "#c8c8c8" : (o.beardCol || o.hairCol), "#1b1b1b"));
    }
    if (/^(Eyes|Eyebrows)$/.test(x.name)) x.visible = !(it.acc && it.acc.parts.face); // replaced by the animated face
    if (x.material && x.material.opacity !== undefined && !it.mats.body.includes(x.material) && !it.mats.hair.includes(x.material)) { x.material.transparent = op < 1; x.material.opacity = op; }
  });
}

/* ---------- actions → clips (+ procedural layers) ---------- */
// each entry: list of [clip, seconds-or-null(loop)] played in order; loop:true repeats the whole sequence
var Q = function (seq, opt) { return Object.assign({ seq: seq }, opt || {}); };
var ACT = {
  Idle: Q([["Idle_Loop"]]), Stand: Q([["Sitting_Exit", 1.03], ["Idle_Loop"]], { seatTill: 0.55 }), "Stand up": null,
  Walk: Q([["Walk_Loop"]], { rate: 1.15 }), Run: Q([["Jog_Fwd_Loop"]]),
  Jump: Q([["Jump_Loop"]], { jp: 1 }),
  Dance: Q([["Dance_Loop"]]),
  Sit: Q([["Sitting_Idle_Loop"]], { seat: 1 }), "Sit down": Q([["Sitting_Enter", 1.3], ["Sitting_Idle_Loop"]], { seatFrom: 0.5 }),
  Wave: Q([["Idle_Loop"]], { proc: "wave" }), Hi: Q([["Idle_Loop"]], { proc: "wave" }),
  Clap: Q([["Idle_Loop"]], { proc: "clap" }), Point: Q([["Idle_Loop"]], { proc: "point" }),
  Nod: Q([["Yes"]]), "Shake head": Q([["Idle_No_Loop"]]),
  "Pick up": Q([["PickUp_Table", 0.83], ["Idle_Loop"]]), "Phone call": Q([["Idle_TalkingPhone_Loop"]]),
  Think: Q([["Idle_Loop"]], { proc: "think" }), "Shake hands": Q([["Idle_Loop"]], { proc: "shake" }),
  Fly: Q([["Idle_Loop"]], { fp: 1 }),
  "Collide & fall": Q([["Hit_Chest", 0.33], ["Death01", 2.4]]), Fall: Q([["Death01", 2.4]]),
  Laugh: Q([["Idle_Talking_Loop"]], { proc: "laugh" }), Cry: Q([["Idle_Loop"]], { proc: "cry" }),
  "Angry stomp": Q([["Idle_FoldArms_Loop"]], { proc: "stomp" }), Surprised: Q([["Idle_Loop"]], { proc: "surprised" }),
  Shy: Q([["Idle_Loop"]], { proc: "shy" }), Scared: Q([["Crouch_Idle_Loop"]], { proc: "scared" }),
  Celebrate: Q([["Idle_Loop"]], { proc: "celebrate" }),
  Punch: Q([["Punch_Jab", 0.87], ["Punch_Cross", 1.0]], { loop: true }), "Punch R": Q([["Punch_Cross", 1.0]], { loop: true }), "Punch L": Q([["Punch_Jab", 0.87]], { loop: true }),
  Kick: Q([["Idle_Shield_Loop"]], { proc: "kick" }), Block: Q([["Idle_Shield_Loop"]]), Dodge: Q([["Roll", 1.47], ["Idle_Loop"]]),
  Hit: Q([["Hit_Chest", 0.33], ["Idle_Loop"]]), "Hit reaction": null, Knockback: Q([["Hit_Knockback", 0.83], ["Idle_Loop"]]),
  "Fall down": Q([["Death01", 2.4]]), "Get up": Q([["LayToIdle", 1.53], ["Idle_Loop"]]),
  Fight: Q([["Punch_Jab", 0.87], ["Punch_Cross", 1.0], ["Melee_Hook", 0.47], ["Idle_Shield_Loop", 0.6]], { loop: true })
};
ACT["Stand up"] = ACT.Stand; ACT["Hit reaction"] = ACT.Hit;
// v103 floor sitting (floorsit.js): the upper body keeps the idle clip (breathing, emotions, talking); legs and hips are bent by floorLayer()
["Sit on floor", "Hug knees", "Kneel", "Side sit"].forEach(function (a) { ACT[a] = Q([["Idle_Loop"]], { floor: 1 }); });
// v57 powers, jumps and sky powers (names and plans shared with 2D and the Script tab in powers.js)
(window.MMPOW ? window.MMPOW.ALL : []).forEach(function (a) {
  var k = window.MMPOW.kind(a);
  ACT[a] = k === "jump" ? Q([["Jump_Loop"]], { jp: 1 }) : k === "fly" ? Q([["Idle_Loop"]], { fp: 1 }) : a === "Stretch punch" ? Q([["Idle_Shield_Loop"]], { pw: 1 }) : Q([["Idle_Loop"]], { pw: 1 });
});
var APPROX = ["Wave/Hi", "Clap", "Point", "Think", "Shake hands", "Laugh", "Cry", "Surprised", "Shy", "Celebrate", "Kick", "Angry stomp", "Scared", "Pick up", "Dodge", "Jump", "Fly"];

function clipDur(g, n) { var c = CLIPS[g][n]; return c ? c.duration : 1; }
/* v108: a step made by Video → Animation (vid2anim + v108.js: s.v2a = walk / run / jump / …) plays the library clip TIMED TO THE
   VIDEO: Walk / Run follow the person's own steps (s.sync = left-foot strikes, local seconds: the clip's left strike lands on
   each), Jump goes crouch → air → land at the video's take-off / landing (s.tk / s.ld) with NO library lift (the height is
   the video's, c.root.y). Pure function of time. */
var V2A_PH = { Walk_Loop: 0, Jog_Fwd_Loop: 0 }; // clip time of the left foot strike (measured, see v108 notes)
function v2aSample(g, s, act, u, rate, D) {
  var ex = { lift: 0, seat: 0 };
  if (act === "Jump" && s.tk != null && s.ld != null) {
    var tk = +s.tk, ld = +s.ld, cn;
    if (u < tk - 0.28) cn = ["Idle_Loop", u % clipDur(g, "Idle_Loop")];
    else if (u < tk) cn = ["Jump_Start", u - (tk - 0.28)];
    else if (u < ld) cn = ["Jump_Loop", (u - tk) % clipDur(g, "Jump_Loop")];
    else cn = ["Jump_Land", u - ld + 0.1];
    return { list: [[cn[0], Math.max(0, Math.min(cn[1], clipDur(g, cn[0]) - 1e-4))]], ex: ex };
  }
  if ((act === "Walk" || act === "Run") && s.sync && s.sync.length) {
    var clip = act === "Walk" ? "Walk_Loop" : "Jog_Fwd_Loop", cyc = clipDur(g, clip), st = s.sync, ph = V2A_PH[clip] || 0, n = st.length, T;
    var per = n > 1 ? Math.max(0.4, (st[n - 1] - st[0]) / (n - 1)) : (act === "Walk" ? 1.1 : 0.7);
    if (u <= st[0]) T = ph - (st[0] - u) / per * cyc;
    else if (u >= st[n - 1]) T = ph + (n - 1) * cyc + (u - st[n - 1]) / per * cyc;
    else { for (var j = 0; j < n - 1; j++) if (u < st[j + 1]) { T = ph + j * cyc + (u - st[j]) / Math.max(0.2, st[j + 1] - st[j]) * cyc; break; } }
    T = ((T % cyc) + cyc) % cyc;
    return { list: [[clip, Math.min(T, cyc - 1e-4)]], ex: ex };
  }
  // punch / kick / wave / dance / turn parts: the video's own arms and body do the move; the library clip under it would
  // twist the body its own way (a library punch turned the torso against the video's punch), so the base is Idle
  return sample(g, s.v2a && !/^(walk|run|jump|sit)$/.test(s.v2a) ? "Idle" : act, u, rate, D);
}
// which clip(s) and times for action name at local time u (seconds); returns [[clip, time, weight]], extra
function sample(g, name, u, rate, D) {
  var A = ACT[name] || ACT.Idle, s = A.seq, i, d, tot = 0, ex = { lift: 0, seat: 0 }, MP = window.MMPOW;
  if (MP && A.jp) {
    var jp = MP.jplan(name, u, D); ex.jp = jp; ex.pname = name;
    var cn = jp.ph === "crouch" ? ["Jump_Start", Math.min(jp.pt, 0.28)] : jp.ph === "air" ? ["Jump_Loop", jp.pt % clipDur(g, "Jump_Loop")] : jp.ph === "land" ? ["Jump_Land", Math.min(jp.pt + 0.1, clipDur(g, "Jump_Land") - 0.01)] : ["Idle_Loop", jp.pt % clipDur(g, "Idle_Loop")];
    return { list: [[cn[0], Math.max(0, Math.min(cn[1], clipDur(g, cn[0]) - 1e-4))]], ex: ex };
  }
  if (MP && A.fp) { ex.fp = MP.fplan(name, u, D); ex.pname = name; return { list: [["Idle_Loop", u % clipDur(g, "Idle_Loop")]], ex: ex }; }
  if (MP && A.pw) { ex.pw = MP.pplan(name, u, D); ex.pname = name; }
  u = Math.max(0, u) * (rate || 1) * (A.rate || 1);
  if (A.loop) { for (i = 0; i < s.length; i++) tot += s[i][1]; u = u % tot; }
  var acc = 0;
  for (i = 0; i < s.length; i++) {
    d = s[i][1];
    if (d == null || u < acc + d || i === s.length - 1) {
      var lu = u - acc, cd = clipDur(g, s[i][0]), tm;
      if (A.jump) { var st = s[i][2] || 0, span = Math.min(cd - st, d); tm = st + Math.min(span, lu / d * span); }
      else if (d == null) tm = lu % cd; else tm = Math.min(lu, cd);
      if (A.jump && i === 1) ex.lift = Math.sin(Math.PI * Math.min(1, lu / d)) * 0.12;
      if (A.seat) ex.seat = 1;
      if (A.seatFrom != null) ex.seat = u > A.seatFrom ? 1 : 0;
      if (A.seatTill != null) ex.seat = u < A.seatTill ? 1 : 0;
      if (A.fly) ex.fly = 1;
      return { list: [[s[i][0], Math.min(tm, cd - 1e-4)]], ex: ex, proc: A.proc };
    }
    acc += d;
  }
  return { list: [["Idle_Loop", 0]], ex: ex };
}

/* ---------- procedural layers (aim a bone at a direction given in the character's own space) ---------- */
var _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _p = new THREE.Vector3();
function aim(it, bn, cn, dir, w) {
  var b = it.bones[bn], ch = it.bones[cn]; if (!b || !ch || w <= 0) return;
  b.updateWorldMatrix(true, true);
  var a = b.getWorldPosition(_p), cur = ch.getWorldPosition(_v).sub(a).normalize();
  var tgt = _w.copy(dir).normalize().applyQuaternion(it.holder.quaternion);
  _q.setFromUnitVectors(cur, tgt); _q2.identity().slerp(_q, w);
  b.getWorldQuaternion(_q3); _q3.premultiply(_q2);
  b.parent.getWorldQuaternion(_q); b.quaternion.copy(_q.invert().multiply(_q3));
  b.updateWorldMatrix(false, true);
}
function turn(it, bn, axis, ang) {
  var b = it.bones[bn]; if (!b || !ang) return;
  b.updateWorldMatrix(true, false);
  var ax = _w.copy(axis).applyQuaternion(it.holder.quaternion).normalize();
  _q2.setFromAxisAngle(ax, ang); b.getWorldQuaternion(_q3); _q3.premultiply(_q2);
  b.parent.getWorldQuaternion(_q); b.quaternion.copy(_q.invert().multiply(_q3)); b.updateWorldMatrix(false, true);
}
var V = function (x, y, z) { return new THREE.Vector3(x, y, z); }, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
// character space: +z forward, +x the character's left, +y up
function arm(it, side, up, lo, w) { var s = side === "l" ? 1 : -1; aim(it, "upperarm_" + side, "lowerarm_" + side, V(up[0] * s, up[1], up[2]), w); aim(it, "lowerarm_" + side, "hand_" + side, V(lo[0] * s, lo[1], lo[2]), w); }
/* v109: fingers from a video (MM109 c.hcap: 0 open … 1 fist): each finger joint bends toward the palm (the palm side =
   the side of the knuckle plane the thumb is on), so it works for both hands without knowing the rig's bone axes */
var _hv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function bendW(b, axis, ang) { if (!b || !b.parent || !ang) return; b.updateWorldMatrix(true, false); _q2.setFromAxisAngle(axis, ang); b.getWorldQuaternion(_q3); _q3.premultiply(_q2); b.parent.getWorldQuaternion(_q); b.quaternion.copy(_q.invert().multiply(_q3)); b.updateWorldMatrix(false, true); }
function curlHand(it, sd, k) {
  var B = it.bones, hb = B["hand_" + sd], i1 = B["index_01_" + sd], p1 = B["pinky_01_" + sd], t2 = B["thumb_02_" + sd] || B["thumb_01_" + sd]; if (!hb || !i1 || !p1 || !(k > 0.02)) return;
  hb.updateWorldMatrix(true, true);
  var H = hb.getWorldPosition(_hv[0]), A = i1.getWorldPosition(_hv[1]).sub(H), Bv = p1.getWorldPosition(_hv[2]).sub(H), n = _hv[3].crossVectors(A, Bv).normalize();
  if (t2 && t2.getWorldPosition(_hv[4]).sub(H).dot(n) < 0) n.negate();
  var bendTo = function (bn, ang) { var b = B[bn]; if (!b) return; var ch = null; for (var q = 0; q < b.children.length; q++) if (b.children[q].isBone) { ch = b.children[q]; break; }
    var p0 = b.getWorldPosition(new THREE.Vector3()), dir = ch ? ch.getWorldPosition(new THREE.Vector3()).sub(p0) : p0.clone().sub(b.parent.getWorldPosition(new THREE.Vector3()));
    var ax = new THREE.Vector3().crossVectors(dir, n); if (ax.lengthSq() < 1e-12) return; bendW(b, ax.normalize(), ang); };
  ["index", "middle", "ring", "pinky"].forEach(function (f) { bendTo(f + "_01_" + sd, k * 1.0); bendTo(f + "_02_" + sd, k * 1.3); bendTo(f + "_03_" + sd, k * 0.9); });
  bendTo("thumb_02_" + sd, k * 0.5); bendTo("thumb_03_" + sd, k * 0.6);
}
// open a hand (fingers back to the relaxed rest pose); only: limit to one finger name, e.g. index
function openHand(it, side, w, only) {
  for (var k in it.bones) if (/^(index|middle|ring|pinky|thumb)_0[123]_/.test(k) && k.slice(-1) === side && (!only || k.indexOf(only) === 0)) {
    var b = it.bones[k]; b.quaternion.slerp(it.rest[k], w); b.updateMatrixWorld(true);
  }
}
function proc(it, kind, u, w, ex) {
  var PI = Math.PI, sn = Math.sin;
  if (kind === "wave" || kind === "shake") openHand(it, "r", w);
  if (kind === "point") openHand(it, "r", w, "index");
  if (kind === "clap" || kind === "shy" || kind === "surprised" || kind === "celebrate" || kind === "cry") { openHand(it, "r", w); openHand(it, "l", w); }
  switch (kind) {
    case "wave": arm(it, "r", [0.8, 0.6, 0.2], [0.1 + 0.45 * sn(u * PI * 4.4), 1, 0.12], w); break;
    case "point": arm(it, "r", [0.15, 0.08, 1], [0.08, 0.1, 1], w); break;
    case "shake": var k = 0.08 * sn(u * PI * 5); arm(it, "r", [0.12, -0.55, 0.8], [0.02, -0.08 + k, 1], w); break;
    case "clap": var c = 0.35 + 0.5 * Math.abs(sn(u * PI * 3)); arm(it, "l", [0.3, -0.5, 0.8], [-c, 0.25, 0.8], w); arm(it, "r", [0.3, -0.5, 0.8], [-c, 0.25, 0.8], w); break;
    case "think": arm(it, "r", [0.25, -0.65, 0.55], [-0.25, 0.95, 0.3], w); arm(it, "l", [0.15, -0.8, 0.45], [-0.75, 0.1, 0.5], w * 0.8); turn(it, "Head", X, 0.12 * w); turn(it, "Head", Z, 0.12 * w); break;
    case "cry": arm(it, "l", [0.25, -0.45, 0.75], [-0.3, 0.9, 0.25], w); arm(it, "r", [0.25, -0.45, 0.75], [-0.3, 0.9, 0.25], w); turn(it, "spine_03", X, (0.25 + 0.04 * sn(u * PI * 7)) * w); turn(it, "Head", X, 0.3 * w); break;
    case "laugh": arm(it, "l", [0.2, -0.9, 0.35], [-0.7, 0.1, 0.6], w); arm(it, "r", [0.2, -0.9, 0.35], [-0.7, 0.1, 0.6], w); turn(it, "spine_03", X, (-0.12 + 0.07 * Math.abs(sn(u * PI * 6))) * w); turn(it, "Head", X, -0.25 * w); break;
    case "surprised": var e = Math.min(1, u / 0.25); arm(it, "l", [0.6, 0.55, 0.35], [0.1, 1, 0.25], w * e); arm(it, "r", [0.6, 0.55, 0.35], [0.1, 1, 0.25], w * e); turn(it, "spine_03", X, -0.18 * w * e); turn(it, "Head", X, -0.15 * w * e); break;
    case "shy": arm(it, "l", [0.1, -1, 0.3], [-0.45, -0.55, 0.6], w); arm(it, "r", [0.1, -1, 0.3], [-0.45, -0.55, 0.6], w); turn(it, "Head", X, 0.35 * w); turn(it, "Head", Y, 0.3 * w); break;
    case "scared": var tr = 0.03 * sn(u * PI * 22); arm(it, "l", [0.25, -0.15, 0.9], [-0.25, 0.9, 0.35], w); arm(it, "r", [0.25, -0.15, 0.9], [-0.25, 0.9, 0.35], w); turn(it, "spine_03", Y, tr * w); break;
    case "celebrate": arm(it, "l", [0.5, 0.85, 0.1], [0.3, 1, 0.05], w); arm(it, "r", [0.5, 0.85, 0.1], [0.3, 1, 0.05], w); ex.lift = Math.max(ex.lift, 0.12 * Math.abs(sn(u * PI * 1.6))); break;
    case "stomp": var p = Math.max(0, sn(u * PI * 3)); aim(it, "thigh_r", "calf_r", V(-0.1, -0.75, 0.6 * p + 0.05), w * p); aim(it, "calf_r", "foot_r", V(-0.05, -1, -0.1 * p), w * p); break;
    case "kick": var f = (u % 1.1) / 1.1, kk = Math.pow(Math.sin(PI * Math.min(1, f / 0.7)), 2) * (f < 0.7 ? 1 : 0);
      aim(it, "thigh_r", "calf_r", V(-0.08, -0.15, 1), w * kk); aim(it, "calf_r", "foot_r", V(-0.05, 0.15, 1), w * kk); turn(it, "spine_01", X, -0.2 * kk * w); break;
  }
}
var EMO = { Happy: [1.06, 1.0, 0.97, 0.3, -0.08], Sad: [0.9, 0.93, 1.05, 0.35, 0.3], Angry: [1.35, 0.78, 0.72, 0.55, 0.12], Surprised: [1, 1, 1, 0, -0.18],
  Crying: [0.92, 0.94, 1.08, 0.4, 0.32], Laughing: [1.08, 0.98, 0.95, 0.3, -0.2], Scared: [0.88, 0.95, 1.05, 0.45, 0.05], Shy: [1.2, 0.88, 0.88, 0.45, 0.25] };

/* ---------- placing ---------- */
var FACE = { front: 0, right: Math.PI / 2, left: -Math.PI / 2, back: Math.PI, tqr: Math.PI / 4, tql: -Math.PI / 4 };
function setRef(aspect) { refCam.aspect = aspect; refCam.fov = REF.fov; refCam.position.set(0, REF.y, REF.d); refCam.lookAt(0, REF.y, 0); refCam.updateProjectionMatrix(); refCam.updateMatrixWorld(); }
function groundAt(nx, ny, out) {
  // screen fractions → point on the ground through the reference (front) camera; feet above the horizon go far back
  var yy = Math.min(ny, 0.999), hy = 0.5 + 0.002; if (yy < hy + 0.01) yy = hy + 0.01;
  ray.setFromCamera({ x: nx * 2 - 1, y: -(yy * 2 - 1) }, refCam);
  if (!ray.ray.intersectPlane(GROUND, out)) out.set((nx - 0.5) * 5, 0, -40);
  if (out.z < -40) out.z = -40;
  return out;
}
var CAMS = { front: [0, 0], tql: [-40, 6], tqr: [40, 6], side: [90, 4], high: [0, 28], top: [0, 62], low: [0, -8] };
function v3() { var S = window.HS && window.HS.S; return (S && S.v3) || {}; }
// v60 Pro mode: camera keyframes (zoom / height / orbit) override the static camera at the current time
function camNow() { var k = null; try { k = window.HSproCam && window.HSproCam(); } catch (e) {} return k || v3().cam || {}; }
// v60 Pro mode: Light layers become real point / directional lights in both 3D scenes
var PROL = new Map();
function proLights(scene) {
  var L = []; try { L = (window.HSproLights && window.HSproLights()) || []; } catch (e) {}
  var pool = PROL.get(scene); if (!pool) { pool = []; PROL.set(scene, pool); }
  // grow only (changing the number of lights recompiles shaders); unused ones are switched to intensity 0
  while (pool.length < L.length) {
    var it = { p: new THREE.PointLight(0xffffff, 0, 0, 2), d: new THREE.DirectionalLight(0xffffff, 0) };
    scene.add(it.p); scene.add(it.d); scene.add(it.d.target); pool.push(it);
  }
  pool.forEach(function (it, i) {
    var l = L[i]; if (!l) { it.p.intensity = 0; it.d.intensity = 0; return; }
    // v105: one NaN here (a bad key on a Light layer) made every lit pixel of the set and the people NaN = the whole 3D picture gone
    l = { kind: l.kind, col: l.col || "#ffffff", int: fin(l.int, 0), x: fin(l.x, 0.5), y: fin(l.y, 0.5), h: fin(l.h, 2.2) };
    // screen X → left/right, screen Y → depth (top = behind the people, bottom = in front, toward the camera)
    var P = { x: (l.x - 0.5) * 6, z: (l.y - 0.5) * 5 };
    if (l.kind === "dir") { it.p.intensity = 0; it.d.color.set(l.col); it.d.intensity = 2.2 * l.int; it.d.position.set((l.x - 0.5) * 14, Math.max(0.5, l.h) * 2, 6 - l.y * 4); it.d.target.position.set(0, 0, 0); it.d.target.updateMatrixWorld(); }
    else { it.d.intensity = 0; it.p.color.set(l.col); it.p.intensity = 14 * l.int; it.p.position.set(P.x, Math.max(0.1, l.h), P.z + 0.6); }
  });
  return JSON.stringify(L);
}
function fin(v, d) { v = +v; return v === v && v !== Infinity && v !== -Infinity ? v : d; }
function setCam(aspect) {
  if (!(aspect > 0) || !isFinite(aspect)) aspect = 16 / 9; // v105
  var c = camNow(), a = CAMS[c.angle] || CAMS.front, z = Math.max(0.3, +c.zoom || 1), h = +c.height || 0;
  var yaw = (a[0] + (+c.orbit || 0)) * Math.PI / 180, pit = a[1] * Math.PI / 180, d = REF.d / z, ty = REF.y * (1 - Math.min(0.6, pit / 1.6));
  cam.aspect = aspect; cam.fov = REF.fov;
  // v84 movie shots: track = slide sideways with the action, aim = look higher (faces) or lower, roll = dutch tilt
  var tx = +c.track || 0, ay = +c.aim || 0, rl = (+c.roll || 0) * Math.PI / 180;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d + tx * Math.cos(yaw), ty + Math.sin(pit) * d + h + ay * 0.5, Math.cos(yaw) * Math.cos(pit) * d - tx * Math.sin(yaw));
  cam.lookAt(tx * Math.cos(yaw), ty + ay, -tx * Math.sin(yaw)); if (rl) cam.rotateZ(rl); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (AF.on && Math.abs(AF.asp - aspect) < 1e-3) { // v114: auto framing (whole bodies in the picture)
    _afR.set(1, 0, 0).applyQuaternion(cam.quaternion); _afU.set(0, 1, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(_afF);
    cam.position.addScaledVector(_afR, AF.px).addScaledVector(_afU, AF.py).addScaledVector(_afF, -AF.dz); cam.updateMatrixWorld();
  }
}
/* ---------- v114: auto framing · no body part is ever cut (owner: "hands or any part cut avtundi") ----------
   Before a frame is drawn (set + people use the SAME camera) the people are posed at times around t (every 0.1 s, 1 s back
   to 1.2 s ahead, cached) and their bones (fingertips, toes, the top of the head, + a margin for the mesh) are put in one
   box per time; boxes further from t count less. The camera slides / steps back the LEAST needed so the box fits inside
   92 % of the frame (any frame: 16:9, 9:16, 1:1 …), averaged over ± 0.4 s (smooth, no jitter, it starts moving before an
   arm goes up) and then checked against t's own box (never cut). Nothing out of the frame = the camera stays exactly where the user put it. Pure function of t (preview =
   export). S.v3.autoFrame === false turns it off; a walking-across part (travel) is not followed. */
var AF = { on: false, t: -1, asp: 0, px: 0, py: 0, dz: 0, sig: "" }, _afR = new THREE.Vector3(), _afU = new THREE.Vector3(), _afF = new THREE.Vector3(), _afP = new THREE.Vector3();
var AFC = new Map(), AFS = new Map(), AFsig = "", AF_SAFE = 0.92, AF_STEP = 0.1, AF_BACK = 1.0, AF_AHEAD = 1.2, AF_FULL = 0.5;
var AF_PTS = ["Head", "neck_01", "spine_03", "pelvis", "hand_l", "hand_r", "lowerarm_l", "lowerarm_r", "upperarm_l", "upperarm_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r", "ball_leaf_l", "ball_leaf_r",
  "middle_04_leaf_l", "middle_04_leaf_r", "index_04_leaf_l", "index_04_leaf_r", "thumb_04_leaf_l", "thumb_04_leaf_r", "pinky_04_leaf_l", "pinky_04_leaf_r"];
function afOff() { var S0 = window.HS && window.HS.S; return window.__v114NoFrame || !S0 || (S0.v3 && S0.v3.autoFrame === false); }
// the world box of everyone on screen at time t (null = nobody to keep in)
function afBox(W, H, t) {
  var cs = window.chars || [], box = null;
  setRef(W / H);
  cs.forEach(function (c) {
    if (!c || !c.o || !(t >= c.a && t <= c.b)) return;
    var r = null; try { r = window.charAt(c, t, W, H); } catch (e) { return; } if (r && r.pp && r.pp.travel && !c.mocap) return; // walking across: let them walk out
    var it = inst(c); dress(it, c); pose(it, c, t, W, H); it.holder.updateMatrixWorld(true);
    var sz = it.h * it.holder.scale.y, m = sz * 0.07; // mesh thickness / hair / hand beyond the bone points
    AF_PTS.forEach(function (n) { var b = it.bones[n]; if (!b) return; b.getWorldPosition(_afP); if (!isFinite(_afP.x + _afP.y + _afP.z)) return;
      var mm = n === "Head" ? sz * 0.13 : m;
      if (!box) box = [_afP.x - mm, _afP.y - mm, _afP.z - mm, _afP.x + mm, _afP.y + mm, _afP.z + mm];
      else { box[0] = Math.min(box[0], _afP.x - mm); box[1] = Math.min(box[1], _afP.y - mm); box[2] = Math.min(box[2], _afP.z - mm); box[3] = Math.max(box[3], _afP.x + mm); box[4] = Math.max(box[4], _afP.y + mm); box[5] = Math.max(box[5], _afP.z + mm); } });
    if (it.sv) it.bl.forEach(function (b, i) { b.quaternion.fromArray(it.sv, i * 7); b.position.fromArray(it.sv, i * 7 + 4); });
  });
  if (box) box[1] = Math.max(box[1], -0.02); // the floor (feet go no lower)
  return box;
}
function afSig(W, H) { var cs = window.chars || [], s = (W / H).toFixed(4); try { s += JSON.stringify(cs, sigRep); } catch (e) { s += Math.random(); } return s; }
function autoFrame(W, H, t) {
  if (afOff()) { AF.on = false; AF.t = -1; return; }
  var ps = afSig(W, H), sg = ps + "#" + JSON.stringify(camNow());
  if (AF.t === t && AF.sig === sg) return;
  if (ps !== AFsig) { AFsig = ps; var keep = AFS.get(ps); if (!keep) { if (AFS.size >= 3) AFS.delete(AFS.keys().next().value); keep = new Map(); AFS.set(ps, keep); } AFC = keep; } // people / frame changed: their own cached boxes (the People preview's copy keeps its own)
  AF.on = false; AF.t = t; AF.asp = W / H; AF.sig = sg;
  var now = afBox(W, H, t); if (!now) return;
  // one box per time on the 0.1 s grid (cached); the box "around" a time = those within 1 s back / 1.2 s ahead, pulled toward
  // that time's own box the further they are (weight 1 within 0.5 s, then a cosine taper) — a repeated move (arms up every
  // 1-2 s) keeps the camera out instead of breathing in between
  function gbox(tg) { if (tg < 0) return null; tg = +tg.toFixed(3); var bx = AFC.get(tg); if (bx === undefined) { bx = afBox(W, H, tg); if (AFC.size > 1500) AFC.clear(); AFC.set(tg, bx); } return bx; }
  function winBox(tc, own) {
    var base = own || gbox(Math.round(tc / AF_STEP) * AF_STEP); if (!base) return null; var B = base.slice();
    for (var gi = Math.ceil((tc - AF_BACK) / AF_STEP); gi <= Math.floor((tc + AF_AHEAD) / AF_STEP); gi++) {
      var tg = gi * AF_STEP, d = tg - tc, edge = d < 0 ? AF_BACK : AF_AHEAD, ad = Math.abs(d), w = ad <= AF_FULL ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, (ad - AF_FULL) / (edge - AF_FULL)));
      if (!(w > 0.001)) continue; var bx = gbox(tg); if (!bx) continue;
      for (var k = 0; k < 6; k++) { var v = base[k] + (bx[k] - base[k]) * w; B[k] = k < 3 ? Math.min(B[k], v) : Math.max(B[k], v); }
    }
    return B;
  }
  // base camera (no auto)
  AF.on = false; setCam(W / H);
  var T = Math.tan(cam.fov * Math.PI / 360), asp = W / H, cp = cam.position.clone();
  _afR.set(1, 0, 0).applyQuaternion(cam.quaternion); _afU.set(0, 1, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(_afF);
  var minCamY = 0.12 - cp.y; // the camera never goes under the floor
  function corners(B) { var pts = []; for (var i = 0; i < 8; i++) { _afP.set(i & 1 ? B[3] : B[0], i & 2 ? B[4] : B[1], i & 4 ? B[5] : B[2]).sub(cp); pts.push([_afP.dot(_afR), _afP.dot(_afU), _afP.dot(_afF)]); } return pts; }
  function iv(pts, dz) { // allowed pan per axis for this step back; null = does not fit
    var x0 = -1e9, x1 = 1e9, y0 = -1e9, y1 = 1e9;
    for (var j = 0; j < pts.length; j++) { var p = pts[j], z = p[2] + dz; if (z < 0.4) return null; var hx = AF_SAFE * z * T * asp, hy = AF_SAFE * z * T; x0 = Math.max(x0, p[0] - hx); x1 = Math.min(x1, p[0] + hx); y0 = Math.max(y0, p[1] - hy); y1 = Math.min(y1, p[1] + hy); }
    if (_afU.y > 0.2) y0 = Math.max(y0, minCamY / _afU.y);
    return x0 > x1 || y0 > y1 ? null : [x0, x1, y0, y1];
  }
  function least(pts, dz0) { // the least step back (≥ dz0) that fits
    if (iv(pts, dz0)) return dz0; var lo = dz0, hi = dz0 + 2; while (!iv(pts, hi) && hi < 80) hi = dz0 + (hi - dz0) * 2; for (var k2 = 0; k2 < 22; k2++) { var md = (lo + hi) / 2; if (iv(pts, md)) hi = md; else lo = md; } return hi;
  }
  function need(B) { var pts = corners(B), dz = least(pts, 0), I = iv(pts, dz); return I ? [Math.min(Math.max(0, I[0]), I[1]), Math.min(Math.max(0, I[2]), I[3]), dz] : null; }
  // the camera at t = a Gaussian mean of what nearby times need (± 0.4 s) … then made to fit t's own box for sure
  var acc = [0, 0, 0], ws = 0;
  for (var q = -4; q <= 4; q++) { var tq = t + q * AF_STEP, Bq = q === 0 ? winBox(t, now) : winBox(tq); if (!Bq) continue; var nq = need(Bq); if (!nq) continue; var wq = Math.exp(-q * q / 8); acc[0] += nq[0] * wq; acc[1] += nq[1] * wq; acc[2] += nq[2] * wq; ws += wq; }
  if (!(ws > 0)) return;
  var px = acc[0] / ws, py = acc[1] / ws, dz = acc[2] / ws, P0 = corners(winBox(t, now));
  dz = least(P0, dz); var I0 = iv(P0, dz); if (!I0) return;
  px = Math.min(Math.max(px, I0[0]), I0[1]); py = Math.min(Math.max(py, I0[2]), I0[3]);
  if (Math.abs(px) < 1e-4 && Math.abs(py) < 1e-4 && dz < 1e-4) return; // all in: the user's camera as it is
  AF.on = true; AF.px = +px.toFixed(4); AF.py = +py.toFixed(4); AF.dz = +dz.toFixed(4);
  if (window.__v114AF) window.__v114AF.push([+t.toFixed(3), AF.px, AF.py, AF.dz]);
}
// tests: how many bone points of the people fall outside the drawn frame (after everything moved them)
function cutProbe() {
  var st = window.__mm3dCutStat || (window.__mm3dCutStat = { frames: 0, cutFrames: 0, worst: 0, pts: 0 }), bad = 0, worst = 0;
  INST.forEach(function (it) { if (!it.holder.visible) return; var sz = it.h * it.holder.scale.y;
    AF_PTS.forEach(function (n) { var b = it.bones[n]; if (!b) return; b.getWorldPosition(_afP); if (n === "Head") _afP.y += sz * 0.1; _afP.project(cam); st.pts++; var o = Math.max(Math.abs(_afP.x), Math.abs(_afP.y)); if (o > worst) worst = o; if (o > 1 || _afP.z > 1 || _afP.z < -1) bad++; }); });
  st.frames++; if (bad) st.cutFrames++; st.worst = Math.max(st.worst, +worst.toFixed(3)); st.last = +worst.toFixed(3);
}

/* ---------- environments (built from simple geometry) ---------- */
var env = new THREE.Group(); envScene.add(env); var envKey = "";
var SKY = { sky: ["#3a7bd5", "#a8d8ff"], sunset: ["#ff5e3a", "#ffb347"], night: ["#060a24", "#1d2a5c"], white: ["#cfd8e3", "#f4f6f8"], black: ["#111", "#2a2a2a"] };
function M(c, r) { return new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.9 : r }); }
function box(w, h, d, m, x, y, z, ry) { var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); if (ry) o.rotation.y = ry; env.add(o); return o; }
function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
function buildEnv(kind, bg) {
  env.clear();
  var night = bg === "night";
  envL.hemi.intensity = night ? 0.45 : 1.25; envL.sun.intensity = night ? 0.5 : 2.1; chL.hemi.intensity = envL.hemi.intensity; chL.sun.intensity = envL.sun.intensity;
  if (kind === "none") return;
  var gm, plane = function (w, d, m, y) { var p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.y = y || 0; env.add(p); return p; };
  if (kind === "studio") { plane(200, 200, M(night ? "#20263a" : bg === "black" ? "#262626" : "#d9dde3")); return; }
  if (window.MM3D123 && window.MM3D123.env(kind, { THREE: THREE, env: env, M: M, box: box, plane: plane, rnd: rnd, night: night, bg: bg })) return; // v123: Ayodhya palace, Panchavati ashram, Lanka, Kishkindha, Kurukshetra, Hastinapura court
  if (kind === "park" || kind === "road") {
    plane(300, 300, M(night ? "#1f3a22" : "#5d9b45"));
    var trunk = M("#6b4a2b"), leaf = M(night ? "#1d4a26" : "#3f8a3a"), leaf2 = M(night ? "#24502a" : "#5aa548");
    for (var i = 0; i < 26; i++) {
      var x = (rnd(i, 1) - 0.5) * 44, z = -7 - rnd(i, 2) * 30; if (kind === "road" && z > -14) z -= 9;
      var s = 0.8 + rnd(i, 3) * 0.7; box(0.25 * s, 1.6 * s, 0.25 * s, trunk, x, 0, z);
      var cn = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 * s, 0), i % 2 ? leaf : leaf2); cn.position.set(x, 2.2 * s, z); env.add(cn);
    }
    if (kind === "park") {
      plane(300, 1.6, M("#c9b48a"), 0.005).position.z = -2.2;
      var wood = M("#8a5a3a"); box(1.6, 0.08, 0.45, wood, -3.2, 0.42, -3.6); box(0.08, 0.42, 0.4, wood, -3.9, 0, -3.6); box(0.08, 0.42, 0.4, wood, -2.5, 0, -3.6); box(1.6, 0.45, 0.06, wood, -3.2, 0.5, -3.85);
      for (i = 0; i < 10; i++) { var b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + rnd(i, 5) * 0.3, 0), leaf2); b.position.set((rnd(i, 6) - 0.5) * 24, 0.3, -4.5 - rnd(i, 7) * 3); env.add(b); }
    } else {
      plane(300, 7, M("#3b3d42", 0.95), 0.004).position.z = -5.6;
      plane(300, 4, M("#b9b4aa"), 0.006).position.z = 0;
      plane(300, 3, M("#b9b4aa"), 0.006).position.z = -10.6;
      var dash = M("#f2f2f2");
      for (i = -30; i < 30; i++) plane(1.6, 0.14, dash, 0.008).position.set(i * 3.2, 0.008, -5.6);
      var cols = ["#c9a27e", "#9aa7b8", "#d9cfc0", "#b07a5a", "#7f8c99"], win = M(night ? "#ffe08a" : "#3a4a5e", 0.4);
      for (i = 0; i < 16; i++) {
        var w = 4 + rnd(i, 8) * 4, h = 5 + rnd(i, 9) * 12, bx = -36 + i * 4.8 + rnd(i, 10);
        box(w, h, 6, M(cols[i % 5]), bx, 0, -16.5);
        for (var r = 1; r < h / 2.4; r++) for (var q = 0; q < Math.floor(w / 1.6); q++) box(0.7, 1, 0.05, win, bx - w / 2 + 0.8 + q * 1.6, r * 2.4 - 1, -13.47);
      }
      var pole = M("#555"), lamp = M(night ? "#fff2b0" : "#ddd", 0.3);
      for (i = -4; i <= 4; i++) { box(0.1, 3.4, 0.1, pole, i * 6, 0, -1.8); box(0.5, 0.15, 0.25, lamp, i * 6 + 0.2, 3.4, -1.8); }
    }
    return;
  }
  if (kind === "room") {
    plane(14, 12, M("#a87b52", 0.75));
    var wall = M(night ? "#6b6f86" : "#e9e1d3"), wall2 = M(night ? "#5e6278" : "#ddd3c2");
    box(14, 4, 0.2, wall, 0, 0, -4.5); box(0.2, 4, 12, wall2, -6.5, 0, 0); box(0.2, 4, 12, wall2, 6.5, 0, 0);
    box(2.4, 1.5, 0.05, M(night ? "#1b2550" : "#9fd3ff", 0.2), 2.6, 1.2, -4.38); box(2.6, 0.1, 0.12, M("#fff"), 2.6, 1.15, -4.35);
    var sofa = M("#6d5b9e"); box(2.6, 0.45, 0.9, sofa, -2.6, 0, -3.8); box(2.6, 0.55, 0.22, sofa, -2.6, 0.45, -4.2); box(0.25, 0.65, 0.9, sofa, -3.85, 0, -3.8); box(0.25, 0.65, 0.9, sofa, -1.35, 0, -3.8);
    var tw = M("#7a5232"); box(1.2, 0.06, 0.6, tw, -2.6, 0.42, -2.6); box(0.06, 0.42, 0.06, tw, -3.1, 0, -2.4); box(0.06, 0.42, 0.06, tw, -2.1, 0, -2.4); box(0.06, 0.42, 0.06, tw, -3.1, 0, -2.8); box(0.06, 0.42, 0.06, tw, -2.1, 0, -2.8);
    box(0.08, 1.5, 0.08, M("#333"), 4.8, 0, -3.9); var sh = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 12, 1, true), M("#f5e6c4")); sh.position.set(4.8, 1.65, -3.9); env.add(sh);
    var rug = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), M("#b34d4d")); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.006, -1.2); env.add(rug);
    return;
  }
}

/* ---------- v72: models sent from the 3D Studio stand in the story sets (S.v3.models; GLB kept in IndexedDB) ---------- */
var umg = new THREE.Group(); umg.name = "studio-models"; envScene.add(umg);
var UM = new Map(); // id -> { obj, state: "loading" | "ok" | "fail" }
function mdb() { return new Promise(function (ok, no) { var r = indexedDB.open("mm-studio-models", 1); r.onupgradeneeded = function () { r.result.createObjectStore("m"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
function mput(id, blob) { return mdb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction("m", "readwrite"); t.objectStore("m").put(blob, id); t.oncomplete = function () { ok(); }; t.onerror = function () { no(t.error); }; }); }); }
function mget(id) { return mdb().then(function (d) { return new Promise(function (ok, no) { var q = d.transaction("m").objectStore("m").get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { no(q.error); }; }); }); }
function umList() { var v = v3(); return Array.isArray(v.models) ? v.models : []; }
function umLoad(e) {
  var rec = UM.get(e.id); if (rec) return;
  rec = { state: "loading", obj: null }; UM.set(e.id, rec);
  mget(e.id).then(function (b) { if (!b) throw new Error("model file missing on this device"); return b.arrayBuffer(); }).then(function (buf) {
    return new Promise(function (ok, no) { loader.parse(buf, "", ok, no); });
  }).then(function (g) { rec.obj = g.scene; rec.state = "ok"; g.scene.traverse(function (o) { if (o.isMesh) { o.frustumCulled = true; } }); umg.add(g.scene); invalidate(); try { window.HS && window.HS.drawNow(); } catch (x) {} },
    function (er) { rec.state = "fail"; if (window.console) console.warn("Studio model:", er); });
}
function umPlace(kind) {
  var L = umList(), live = {};
  L.forEach(function (e) { live[e.id] = 1; umLoad(e); var r = UM.get(e.id); if (!r || !r.obj) return; var o = r.obj;
    o.visible = !e.off && (!e.env || e.env === "all" || e.env === kind); o.position.set(+e.x || 0, +e.y || 0, e.z == null ? -3 : +e.z); o.rotation.set(0, (+e.ry || 0) * Math.PI / 180, 0); var sc = e.s == null ? 1 : +e.s; o.scale.set(sc, sc, sc); });
  UM.forEach(function (r, id) { if (!live[id] && r.obj) r.obj.visible = false; });
  return JSON.stringify(L) + "|" + Array.from(UM.values()).filter(function (r) { return r.state === "ok"; }).length;
}
function addModel(file, name) {
  var id = "um" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), S0 = window.HS && window.HS.S; if (!S0) return Promise.reject(new Error("editor not ready"));
  if (!S0.v3) S0.v3 = { on: true, env: "park", cam: { angle: "front", zoom: 1, height: 0 } };
  return mput(id, file).then(function () { (S0.v3.models = S0.v3.models || []).push({ id: id, name: String(name || "Studio model").slice(0, 40), env: "all", x: 0, z: -3, ry: 0, s: 1 }); invalidate(); umPlace(S0.v3.env || "park"); return id; });
}
var envCv = document.createElement("canvas"), envCx = envCv.getContext("2d");
function envDraw(W, H, kind, bg, z) {
  var T8 = toonOn(), k = [T8 ? "toon" : "", kind, bg, W, H, Math.round(capFor(H, z)), JSON.stringify(camNow()), proLights(envScene), umPlace(kind), AF.on ? [AF.px, AF.py, AF.dz].join(",") : ""].join("|");
  if (k === envKey) return envCv;
  if (kind + bg !== envKey.split("|").slice(1, 3).join("")) buildEnv(kind, bg);
  toonLights(envL, envFR, T8, false);
  envKey = k;
  var s = capFor(H, z) / H, w = Math.max(2, Math.round(W * s)), h = Math.max(2, Math.round(H * s));
  if (envCv.width !== w || envCv.height !== h) { envCv.width = w; envCv.height = h; }
  var st = kind === "room" ? ["#2b2622", "#4a3f36"] : SKY[bg] || SKY.sky;
  envCx.clearRect(0, 0, w, h);
  if (kind !== "none") {
    envScene.fog = kind === "room" ? null : T8 ? new THREE.Fog(new THREE.Color(st[1]).lerp(new THREE.Color(0xffe2b8), 0.35), 14, 80) : new THREE.Fog(new THREE.Color(st[1]), 25, 110); // v128: softer distance haze in Cartoon 3D
    fitGL(w, h); setCam(W / H); R.shadowMap.enabled = false;
    R.render(envScene, cam); envCx.drawImage(cv, 0, 0, w, h, 0, 0, w, h); R.shadowMap.enabled = true;
    if (T8) try { window.MM128.paintSet(envCv, bg === "night" || bg === "black"); } catch (e) {} // v128: painted look on the 3D set
    lastT = -1; // the shared WebGL canvas now holds the set, not the people
    if (glLost()) envKey = ""; // v105: a set drawn while the context is lost is empty: draw it again next time
  }
  return envCv;
}

/* ---------- per-frame ---------- */
var lastT = -1, lastAt = 0, lastAsp = 0, lastW = 0, lastH = 0;
// v119: the WebGL picture is w x h in the TOP-LEFT of the shared canvas. During an HQ export the canvas keeps the biggest
// size it needed and only the viewport changes: "2 separate files" draws the animation (full frame) and the side-by-side
// half every frame, and resizing a 4K WebGL canvas twice a frame re-made its buffers each time (t53: ~1.9 s a frame headless).
// Outside an export the canvas is exactly w x h as before.
var GLFIT = { keep: 0, resizes: 0 };
function fitGL(w, h) {
  var S0 = window.HS && window.HS.S, keep = !!(S0 && S0.hq && !S0.draft) && window.__v119NoFit !== 1;
  if (keep) { if (cv.width < w || cv.height < h) { R.setSize(Math.max(cv.width, w), Math.max(cv.height, h), false); GLFIT.resizes++; } GLFIT.keep++; }
  else if (cv.width !== w || cv.height !== h) { R.setSize(w, h, false); GLFIT.resizes++; }
  R.setViewport(0, cv.height - h, w, h);
}
window.MM3D119FIT = GLFIT;
function stepAt(c, lt) {
  var st = window.charSteps ? window.charSteps(c) : [{ act: c.act || "Idle", from: 0, to: c.b - c.a }], i;
  for (i = 0; i < st.length; i++) if (lt >= st[i].from && lt < st[i].to) return { s: st[i], p: st[i - 1] || null };
  return { s: st[st.length - 1], p: null };
}
function pose(it, c, t, W, H) {
  var o = c.o || {}, r = window.charAt(c, t, W, H), pz = r.pz, pp = r.pp || {}, lt = t - c.a, sp = stepAt(c, lt), s = sp.s || { act: "Idle", from: 0 };
  var g = it.key, rate = o.type === "oldman" || o.type === "oldwoman" ? 0.85 : 1, act = s.act || "Idle", u = lt - s.from;
  var D = (s.to != null ? s.to : c.b - c.a) - (s.from || 0);
  var cur = s.v2a ? v2aSample(g, s, act, u, rate, D) : sample(g, act, u, rate, D), list = [], fade = 0.25, w = 1, prev = null;
  if (sp.p && u < fade && sp.p.act !== act) { w = u / fade; w = w * w * (3 - 2 * w); prev = sample(g, sp.p.act, sp.p.to - sp.p.from + u, rate, sp.p.to - sp.p.from); }
  cur.list.forEach(function (x) { list.push([x[0], x[1], w]); });
  if (prev) prev.list.forEach(function (x) { list.push([x[0], x[1], 1 - w]); });
  // drive the mixer straight from timeline time (no wall clock)
  var used = {};
  list.forEach(function (x) {
    var clip = CLIPS[g][x[0]]; if (!clip) return;
    var a = it.acts[x[0]] || (it.acts[x[0]] = it.mixer.clipAction(clip));
    if (!it.on[x[0]]) { a.reset(); a.play(); it.on[x[0]] = 1; }
    a.enabled = true; a.setEffectiveTimeScale(1); a.setEffectiveWeight((used[x[0]] || 0) + x[2]); a.time = x[1]; used[x[0]] = (used[x[0]] || 0) + x[2];
  });
  for (var k in it.on) if (!used[k]) { it.acts[k].stop(); delete it.on[k]; }
  it.mixer.update(0);
  // the mixer only writes a bone when its sampled value changes, so keep the pure clip pose and put it back after
  // drawing; otherwise procedural layers (waving arm, head tilt) would pile up while paused on one frame
  if (!it.bl) it.bl = Object.keys(it.bones).map(function (k) { return it.bones[k]; });
  if (!it.sv) it.sv = new Float32Array(it.bl.length * 7);
  it.bl.forEach(function (b, i) { b.quaternion.toArray(it.sv, i * 7); b.position.toArray(it.sv, i * 7 + 4); });
  // place: same spot as the 2D figure, seen through the reference camera
  var P = groundAt(pz.cx / W, pz.fy / H, new THREE.Vector3());
  var sz = (+c.sz || 100) / 100 * (r.ks > 0 ? r.ks : 1), hgt = 1.78 * (P_SZ[o.type] || 1) * sz, sc = hgt / it.h;
  var yaw = FACE[pp.face] != null ? FACE[pp.face] : 0; if (c.flip) yaw = -yaw;
  if (r.kr) yaw += r.kr * Math.PI / 180; // Pro keyframe rotation turns the 3D person around its vertical axis
  var ex = cur.ex;
  if (!isFinite(sc) || sc <= 0) sc = 1.78 * (P_SZ[o.type] || 1) / it.h; if (!isFinite(yaw)) yaw = 0; // v105: a NaN key never hides a person
  it.holder.position.set(fin(P.x, 0), 0, fin(P.z, 0)); it.holder.rotation.set(0, yaw, 0); it.holder.scale.setScalar(sc);
  var RT = rootAt(c, lt, hgt); if (RT) { it.holder.position.x += fin(RT[0], 0); it.holder.position.z += fin(RT[1], 0); } // v104: walk / run / step from the video (vid2anim.js)
  it.root.position.y = ex.fly ? 1.1 : 0; // the swim clip is already face-down: lifted, it reads as flying
  // kids and babies: bigger heads; old: a little stoop
  var sh = it.shape || shapeOf(o);
  var T8 = toonOn(), hb = it.bones.Head; if (hb) hb.scale.setScalar((o.type === "baby" ? 1.45 : o.type === "boy" || o.type === "girl" ? 1.18 : 1) * (1 + 0.16 * sh.head) * (T8 ? window.MM128.headFor(o.type) : 1)); it.v128 = T8 ? { head: hb ? hb.scale.x : 1 } : null;
  it.holder.scale.y = sc * (1 + 0.1 * sh.height);
  ["upperarm_l", "upperarm_r"].forEach(function (n) { var b = it.bones[n], r0 = it.restPos[n]; if (b && r0) b.position.copy(r0).multiplyScalar(1 + 0.32 * sh.shoulders); });
  ["thigh_l", "thigh_r"].forEach(function (n) { var b = it.bones[n], r0 = it.restPos[n]; if (b && r0) b.position.copy(r0).multiplyScalar(1 + 0.18 * sh.hips + 0.08 * Math.max(0, sh.weight)); });
  if (window.MM117) { try { window.MM117.pre3d(it, c, lt); } catch (e) {} } // v117: her own shoulder / hip widths + limb lengths (video people)
  resetScales(it);
  if (T8) chibi(it, ex);
  var size = hgt / 1.78; it.fxl = [];
  holderPowers(it, c, cur.ex, sc, size, yaw); it.ex = cur.ex;
  if (r.kq && Math.abs(r.kq - 1) > 1e-3) squash(it, sc, r.kq); // v71 squash & stretch key
  it.holder.updateMatrixWorld(true);
  if (o.type === "oldman" || o.type === "oldwoman") turn(it, "spine_03", X, 0.16);
  if (cur.proc) proc(it, cur.proc, u, w, ex);
  if (prev && prev.proc) proc(it, prev.proc, sp.p.to - sp.p.from + u, 1 - w, ex);
  // v100: expressions mix over a moment (pp.emoMix from the editor: the last 0.36 s), so faces and bodies change smoothly
  var MX = emoMix(pp), e = [0, 0, 0, 0, 0], em = it.mats.body[0] && it.mats.body[0].userData.U.uEmo.value;
  for (var ek in MX) { var ev = EMO[ek] || [1, 1, 1, 0, 0]; for (var ei = 0; ei < 5; ei++) e[ei] += ev[ei] * MX[ek]; }
  turn(it, "Head", X, e[4]); if (em) em.set(e[0], e[1], e[2], e[3]);
  if (MX.Laughing) turn(it, "Head", X, -0.06 * MX.Laughing * Math.abs(Math.sin(t * 18)));
  if (MX.Scared) turn(it, "Head", Y, 0.04 * MX.Scared * Math.sin(t * 60));
  emoBody(it, c, pp, MX, t, !!(cur.proc || (prev && prev.proc)) || !!(ex.jp || ex.fp));
  if (!ex.jp && !ex.fp && !(ex.pw && ex.pw.lift)) it.holder.position.y = (ex.lift || 0) * sc;
  if (RT && RT[2] > 0) it.holder.position.y += RT[2]; // v104: jumps from the video
  bonePowers(it, c, ex, sc, size, u);
  var FL = pp.fsit && pp.fse > 0 ? pp : null; it.fl = null;
  if (FL && !cur.proc) floorArms(it, FL.fsit, FL.fse);
  bodyLayer(it, c, lt);
  it.v115mc = 0; mocapLayer(it, c, lt); // v83: moves copied from a video (pose.js)
  v117Layer(it, c, lt); // v117: her breathing, wrists, feet (before the ground contact) + the dress hem
  if (it.v115mc > 0 && it.restLow != null && !FL && !ex.seat && !ex.jp && !ex.fp && !window.__v115NoGround) groundMocap(it, RT, it.v115mc); // v115: the lowest foot on the floor (knee bends lower the body), up only on a real hop
  var HF = pp.fc; if (HF && HF.hy != null && c.mocap) { // v109: head turn / nod / tilt from the video's face (on top of the body's neck aim)
    it.v109head = [+(HF.hy * 0.75).toFixed(3), +(HF.hp * 0.45).toFixed(3), +(-HF.hr * 0.8).toFixed(3)];
    turn(it, "Head", Y, Math.max(-0.9, Math.min(0.9, HF.hy * 0.75))); turn(it, "Head", X, Math.max(-0.5, Math.min(0.5, HF.hp * 0.45))); turn(it, "Head", Z, Math.max(-0.6, Math.min(0.6, -HF.hr * 0.8)));
  } else it.v109head = null;
  it.v109hand = null; if (c.hcap && c.mocap && window.MM109) { var hu = lt - (+c.mocap.a || 0), kl = window.MM109.hcAt(c, hu, "l"), kr = window.MM109.hcAt(c, hu, "r"); // v109: fingers from the video
    if (kl != null) curlHand(it, "l", kl); if (kr != null) curlHand(it, "r", kr); it.v109hand = [kl, kr]; }
  if (c.kf && window.MM107) window.MM107.pose3d(it, c, lt, turn, X, Y, Z); // v107: 🦴 body pose keys (head, arms, legs, lean)
  faceAnim(it, c, pp, t);
  photoAnim(it, c, pp, t);
  if (window.MM115 && it.acc && it.acc.hairsim) { try { window.MM115.hair3d(it, c, lt); } catch (e) {} } // v115: hair strands swing with the head
  if (FL) floorLayer(it, FL.fsit, FL.fse, FL.surf, P, size);
  // seat under the hips while sitting
  if (ex.seat) {
    it.holder.updateMatrixWorld(true);
    var pv = it.bones.pelvis.getWorldPosition(new THREE.Vector3()), back = new THREE.Vector3(0, 0, -0.16 * sc).applyAxisAngle(Y, yaw);
    var top = Math.max(0.1, pv.y - 0.09 * sc); it.seat.visible = true; it.seat.scale.set(sc, top, sc); it.seat.position.set(pv.x + back.x, top / 2, pv.z + back.z); it.seat.rotation.y = yaw;
  } else it.seat.visible = false;
  it.holder.updateMatrixWorld(true);
  if (it.acc && it.acc.cape && it.acc.parts.cape && it.acc.parts.cape.visible) {
    var cpa = capeOf(act, ex);
    if (prev && sp.p) { var cpb = capeOf(sp.p.act, prev.ex); cpa = cpa.map(function (q, i) { return cpb[i] + (q - cpb[i]) * w; }); }
    capeAnim(it.acc, t, cpa, capeProf(it));
  }
  placeAcc(it);
  return P;
}
/* ---------- v103: sitting on the floor / on the top of what is under the person (floorsit.js gives pp.fsit, pp.fse, pp.surf) ---------- */
// leg directions in the character's own space (+x = its left, +y up, +z forward), [thigh→knee, knee→ankle, ankle→ball] per side (left, right = x mirrored)
var FLEG = {
  cross: [[0.78, -0.1, 0.62], [-0.86, -0.05, 0.3], [-0.55, 0.05, 0.6]],
  hug: [[0.14, 0.74, 0.66], [0.04, -0.84, -0.54], [0.02, -0.25, 0.97]],
  kneel: [[0.1, -0.12, 1], [0.04, -0.14, -1], [0, 0.05, -1]],
  side: null // both legs to the person's right, see below
};
var FSIDE = { l: [[-0.32, -0.1, 0.94], [-0.82, -0.05, -0.55], [-0.6, 0, -0.8]], r: [[-0.55, -0.1, 0.83], [-0.62, -0.06, -0.78], [-0.4, 0, -0.9]] };
var FOFF = { cross: 0.11, hug: 0.11, kneel: 0.16, side: 0.12 }; // pelvis bone above the surface for a 1.78 m person (= MMFLOOR.OFF3D)
var _fr = new THREE.Raycaster(), _fo = new THREE.Vector3(), _fd = new THREE.Vector3(0, -1, 0);
// height of the set piece right under (x, z): sofa seat, coffee table, park bench, a Studio model…; 0 = the ground
function floorAt(x, z, top) {
  var objs = []; env.children.forEach(function (o) { objs.push(o); }); umg.children.forEach(function (o) { objs.push(o); });
  if (!objs.length) return 0;
  env.updateMatrixWorld(true); umg.updateMatrixWorld(true);
  _fr.set(_fo.set(x, top, z), _fd); _fr.near = 0; _fr.far = top;
  var hit = _fr.intersectObjects(objs, true).filter(function (h) { return h.object.visible !== false && h.point.y > 0.03; })[0];
  return hit ? hit.point.y : 0;
}
function floorArms(it, st, e) {
  if (st === "cross") { arm(it, "l", [0.3, -0.82, 0.48], [0.3, -0.62, 0.72], e); arm(it, "r", [0.3, -0.82, 0.48], [0.3, -0.62, 0.72], e); }
  else if (st === "hug") { turn(it, "spine_01", X, 0.32 * e); arm(it, "l", [0.3, -0.25, 0.92], [-0.75, -0.25, 0.6], e); arm(it, "r", [0.3, -0.25, 0.92], [-0.75, -0.25, 0.6], e); }
  else if (st === "kneel") { arm(it, "l", [0.12, -0.9, 0.4], [0.06, -0.5, 0.86], e); arm(it, "r", [0.12, -0.9, 0.4], [0.06, -0.5, 0.86], e); }
  else if (st === "side") { turn(it, "spine_01", Z, 0.1 * e); arm(it, "l", [0.42, -0.9, 0.05], [0.28, -0.96, 0.02], e); arm(it, "r", [-0.08, -0.85, 0.5], [-0.45, -0.4, 0.8], e); }
}
function floorLayer(it, st, e, surf, P, size) {
  var k = size; // 1 = a 1.78 m person
  ["l", "r"].forEach(function (sd) {
    var L = st === "side" ? FSIDE[sd] : FLEG[st] || FLEG.cross, s = sd === "l" ? 1 : -1, d = function (v) { return V(v[0] * (st === "side" ? 1 : s), v[1], v[2]); };
    aim(it, "thigh_" + sd, "calf_" + sd, d(L[0]), e);
    aim(it, "calf_" + sd, "foot_" + sd, d(L[1]), e);
    aim(it, "foot_" + sd, "ball_" + sd, d(L[2]), e * 0.9);
  });
  it.holder.updateMatrixWorld(true);
  // the surface: the editor's 2D object top (pp.surf, in standing heights), else a set piece under the hips, else the ground
  var hgt = 1.78 * k, sy = surf > 0 ? surf * hgt : floorAt(P.x, P.z, 0.9 * k);
  var pv = it.bones.pelvis.getWorldPosition(new THREE.Vector3()), y0 = it.holder.position.y;
  var tgt = sy + FOFF[st] * k, want = pv.y + (tgt - pv.y) * e;
  // feet, ankles and knees stay on or above the surface (joint centres a limb's half-thickness above it)
  var low = Infinity, b = new THREE.Vector3();
  ["calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r"].forEach(function (n) { var x = it.bones[n]; if (x) low = Math.min(low, x.getWorldPosition(b).y); });
  var dy = want - pv.y, minLow = sy * e + 0.035 * k * e;
  if (low + dy < minLow) dy = minLow - low;
  it.holder.position.y = y0 + dy; it.holder.updateMatrixWorld(true);
  it.fl = { st: st, e: e, surf: +sy.toFixed(4), off: FOFF[st] * k, k: k };
}
/* ---------- v58: per-line body controls (Hands / Head / Body layered over the step) ---------- */
function bodyLayer(it, c, lt) {
  var L = c.bp; if (!L || !L.length) return;
  var b = null; for (var i = 0; i < L.length; i++) if (lt >= L[i].from && lt < L[i].to) { b = L[i]; break; } if (!b) return;
  var u = lt - b.from, w = Math.min(1, u / 0.25, (b.to - lt) / 0.25), sn = Math.sin, PI = Math.PI; if (w <= 0) return;
  var ex = { lift: 0 };
  switch (b.hands) {
    case "wave": case "point": case "clap": proc(it, b.hands, u, w, ex); break;
    case "fold": arm(it, "l", [0.3, -0.75, 0.55], [-0.95, 0.15, 0.25], w); arm(it, "r", [0.3, -0.7, 0.6], [-0.95, 0.25, 0.2], w); break;
    case "hips": arm(it, "l", [0.75, -0.6, -0.15], [-0.55, -0.35, 0.3], w); arm(it, "r", [0.75, -0.6, -0.15], [-0.55, -0.35, 0.3], w); break;
    case "raise": openHand(it, "l", w); openHand(it, "r", w); arm(it, "l", [0.35, 0.95, 0.05], [0.15, 1, 0.05], w); arm(it, "r", [0.35, 0.95, 0.05], [0.15, 1, 0.05], w); break;
  }
  switch (b.head) {
    case "nod": turn(it, "Head", X, 0.22 * w * sn(u * PI * 3)); break;
    case "shake": turn(it, "Head", Y, 0.35 * w * sn(u * PI * 3.2)); break;
    case "tilt": turn(it, "Head", Z, 0.3 * w); break;
    case "left": turn(it, "Head", Y, 0.6 * w); break;
    case "right": turn(it, "Head", Y, -0.6 * w); break;
    case "up": turn(it, "Head", X, -0.35 * w); break;
    case "down": turn(it, "Head", X, 0.4 * w); break;
  }
  switch (b.body) {
    case "lean": turn(it, "spine_01", X, 0.22 * w); break;
    case "turn": turn(it, "spine_01", Y, 0.7 * w); break;
    case "bow": turn(it, "spine_01", X, 0.75 * w * Math.min(1, u / 0.6)); turn(it, "Head", X, 0.2 * w); break;
    case "dance": turn(it, "spine_01", Z, 0.18 * w * sn(u * PI * 2.4)); turn(it, "spine_03", Y, 0.25 * w * sn(u * PI * 1.2)); it.holder.position.y += 0.04 * Math.abs(sn(u * PI * 2.4)) * it.holder.scale.x * it.h / 1.78 * 1.78; arm(it, "l", [0.6, 0.6 + 0.3 * sn(u * 7), 0.2], [0.2, 1, 0.2], w * 0.8); arm(it, "r", [0.6, 0.6 - 0.3 * sn(u * 7), 0.2], [0.2, 1, 0.2], w * 0.8); break;
  }
}
/* ---------- v83: moves copied from a video (pose.js · MediaPipe world landmarks, metres, x = the person's left as seen, y down, z away from the camera) ---------- */
var MC_I = {}; [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32].forEach(function (k, i) { MC_I[k] = i; });
var MC_A = [], MC_B = []; for (var mci = 0; mci < 17; mci++) { MC_A.push(new THREE.Vector3()); MC_B.push(new THREE.Vector3()); }
/* v104: root motion from a video (vid2anim.js c.root = {fps, n, x[], z[], y[]} in metres for a 1.7 m person, timeline-local
   like c.mocap): [dx, dz, lift] scaled to this character's height, linear between frames, pure function of time */
function rootAt(c, lt, hgt) {
  var R = c.root, M = c.mocap; if (!R || !(R.n > 0) || !(R.fps > 0) || !R.x) return null;
  var u = lt - (M && M.a ? +M.a : 0); if (u < 0) u = 0;
  var f = Math.min(R.n - 1, u * R.fps), i = Math.floor(f), j = Math.min(R.n - 1, i + 1), a = f - i, k = (hgt || 1.78) / 1.7, i0 = Math.max(0, i - 1), j1 = Math.min(R.n - 1, j + 1);
  // v115: Catmull-Rom between the frames (smooth speed through each frame; the straight lines made small steps at 60 fps)
  var L = function (A) { if (!A) return 0; var p0 = +A[i0] || 0, p1 = +A[i] || 0, p2 = +A[j] || 0, p3 = +A[j1] || 0; return crm(p0, p1, p2, p3, a) * k; };
  var y = L(R.y); return [L(R.x), L(R.z), y > 0 ? y : 0];
}
function crm(p0, p1, p2, p3, a) { var a2 = a * a; return 0.5 * (2 * p1 + (p2 - p0) * a + (2 * p0 - 5 * p1 + 4 * p2 - p3) * a2 + (3 * p1 - p0 - 3 * p2 + p3) * a2 * a); }
function mocapLayer(it, c, lt) {
  var M = c.mocap; if (!M || !M.d || !(M.n > 0) || !(M.fps > 0)) return;
  var u = lt - (+M.a || 0), D = M.n / M.fps; if (u < 0 || u > D) return;
  var fin = (+M.a || 0) > 0.01 ? u / 0.2 : 1, fout = lt >= (c.b - c.a) - 0.25 ? 1 : (D - u) / 0.2; // ease in/out of the clip pose, no fade at the character's own start/end
  var w = Math.min(1, fin, fout) * (M.w == null ? 1 : +M.w); if (!(w > 0)) return;
  var f = Math.min(M.n - 1, u * M.fps), i = Math.floor(f), j = Math.min(M.n - 1, i + 1), a = f - i, d = M.d, i0 = Math.max(0, i - 1), j1 = Math.min(M.n - 1, j + 1);
  // v115: Catmull-Rom through the frames (was straight lines: the speed jumped at every frame = small steps on a 60 Hz screen)
  for (var k = 0; k < 17; k++) { var p0 = (i0 * 17 + k) * 3, p = (i * 17 + k) * 3, q = (j * 17 + k) * 3, q1 = (j1 * 17 + k) * 3; MC_A[k].set(crm(d[p0], d[p], d[q], d[q1], a), -crm(d[p0 + 1], d[p + 1], d[q + 1], d[q1 + 1], a), -crm(d[p0 + 2], d[p + 2], d[q + 2], d[q1 + 2], a)); }
  it.v115mc = w;
  var P = function (n) { return MC_A[MC_I[n]]; }, dv = function (x, y) { return MC_B[0].copy(P(y)).sub(P(x)); }, mid = function (x, y, o) { return o.copy(P(x)).add(P(y)).multiplyScalar(0.5); };
  // hips: turn the body to the recorded hip line (left hip − right hip points to the character's left, +x)
  var L = dv(24, 23), yaw = Math.atan2(-L.z, L.x); if (isFinite(yaw)) turn(it, "pelvis", Y, yaw * w);
  var hm = mid(23, 24, MC_B[1]), sm = mid(11, 12, MC_B[2]), em = mid(7, 8, MC_B[3]);
  aim(it, "spine_01", "neck_01", MC_B[4].copy(sm).sub(hm), w);
  aim(it, "neck_01", "Head", MC_B[5].copy(em).sub(sm), w * 0.8);
  var wl = w * (window.MM108 ? window.MM108.legsAt(M, u) : 1); // v108: walk / run / jump legs partly the clean library cycle (timed to the video)
  [["l", 11, 13, 15, 23, 25, 27, 31], ["r", 12, 14, 16, 24, 26, 28, 32]].forEach(function (s) {
    aim(it, "upperarm_" + s[0], "lowerarm_" + s[0], dv(s[1], s[2]).clone(), w);
    aim(it, "lowerarm_" + s[0], "hand_" + s[0], dv(s[2], s[3]).clone(), w);
    aim(it, "thigh_" + s[0], "calf_" + s[0], dv(s[4], s[5]).clone(), wl);
    aim(it, "calf_" + s[0], "foot_" + s[0], dv(s[5], s[6]).clone(), wl);
    aim(it, "foot_" + s[0], "ball_" + s[0], dv(s[6], s[7]).clone(), wl * 0.7);
  });
}
/* v117: her own breathing (chest swell + shoulders lift), wrist bend + roll, feet (toe heading / pitch, flat while planted) and
   the top's hem (lags / twists / flares with her hips), from MM117.at (v117.js, read from her own video frames). Runs right
   after mocapLayer, so the v115 ground contact sees the new feet. Pure function of time (preview == export). */
var _v7 = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function v117Layer(it, c, lt) {
  var A = null, w = 0;
  if (window.MM117 && c.mocap && c.v117 && it.v115mc > 0) { try { A = window.MM117.at(c, lt); } catch (e) { A = null; } w = A ? Math.min(1, it.v115mc) : 0; }
  var amp = A ? A.amp : 0, hm = A && A.hem ? A.hem : null, br = A ? A.br * w : 0;
  it.mats.body.forEach(function (m) { var U = m.userData.U; if (!U.uHem) return; if (hm && amp > 0) U.uHem.value.set(hm[0] * amp * w, hm[1] * amp * w, hm[2] * amp * w, hm[3] * amp * w); else U.uHem.value.set(0, 0, 0, 0); U.uBr.value.set(0.006 * br, 0, 0, 0); });
  if (!A) { it.v117 = null; return; }
  // breathing: shoulders rise, chest opens a little
  turn(it, "clavicle_l", Z, 0.03 * br); turn(it, "clavicle_r", Z, -0.03 * br); turn(it, "spine_03", X, -0.008 * br);
  var out = { br: +br.toFixed(3), roll: [0, 0], foot: [null, null] }, B = it.bones, hq = it.holder.quaternion;
  // wrists: the hand bone aims along wrist → knuckles, then rolls so index − pinky matches the video
  ["l", "r"].forEach(function (sd, i) {
    var h = A.hand[i], hw = (A.hw && A.hw[i]) || 0; if (!h || !(hw > 0)) return;
    var ww = w * hw; aim(it, "hand_" + sd, "middle_01_" + sd, V(h[0], h[1], h[2]), 0.85 * ww);
    var hb = B["hand_" + sd], m1 = B["middle_01_" + sd], i1 = B["index_01_" + sd], p1 = B["pinky_01_" + sd]; if (!hb || !m1 || !i1 || !p1) return;
    hb.updateWorldMatrix(true, true);
    var hp = hb.getWorldPosition(_v7[0]), ax = m1.getWorldPosition(_v7[1]).sub(hp).normalize(), cur = i1.getWorldPosition(_v7[2]).sub(p1.getWorldPosition(_v7[3])), tg = _v7[4].set(h[3], h[4], h[5]).applyQuaternion(hq);
    cur.addScaledVector(ax, -cur.dot(ax)); tg.addScaledVector(ax, -tg.dot(ax)); if (cur.lengthSq() < 1e-10 || tg.lengthSq() < 1e-10) return; cur.normalize(); tg.normalize();
    var ang = Math.atan2(_v7[5].crossVectors(cur, tg).dot(ax), cur.dot(tg)); ang = Math.max(-1.2, Math.min(1.2, ang)) * 0.75 * ww;
    bendW(hb, ax.clone(), ang); out.roll[i] = +ang.toFixed(3);
  });
  // feet: toe heading + pitch from heel → toe (flat while planted), toes flat on the floor when she is on her toes
  var M = c.mocap, wl = w * (window.MM108 ? window.MM108.legsAt(M, lt - (+M.a || 0)) : 1), BW = it.bindW;
  ["l", "r"].forEach(function (sd, i) {
    var f = A.foot[i]; if (!f || !(wl > 0) || !BW || !BW["foot_" + sd] || !BW["ball_" + sd]) return;
    var d = _v7[0].copy(BW["ball_" + sd]).sub(BW["foot_" + sd]), rp = Math.atan2(-d.y, Math.hypot(d.x, d.z)), hx = f[0], hz = f[2], p = Math.max(-0.9, Math.min(0.6, f[1]));
    var hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
    var e = p - rp; aim(it, "foot_" + sd, "ball_" + sd, V(hx * Math.cos(e), Math.sin(e), hz * Math.cos(e)), 0.9 * wl);
    if (BW["ball_leaf_" + sd]) { var d2 = _v7[1].copy(BW["ball_leaf_" + sd]).sub(BW["ball_" + sd]), rp2 = Math.atan2(-d2.y, Math.hypot(d2.x, d2.z)), tp = p < -0.15 ? 0 : p, e2 = tp - rp2; aim(it, "ball_" + sd, "ball_leaf_" + sd, V(hx * Math.cos(e2), Math.sin(e2), hz * Math.cos(e2)), 0.9 * wl); }
    out.foot[i] = [+hx.toFixed(3), +p.toFixed(3), +hz.toFixed(3), +(A.plant[i] || 0).toFixed(2)];
  });
  it.v117 = out;
}
// v115: video people stand on their feet: the lowest foot / ball bone at its standing height (+ the hop height from the video);
// the hips were fixed, so a knee bend lifted the feet off the floor (floating) and a hop never left the ground
function groundMocap(it, RT, w) {
  it.holder.updateMatrixWorld(true);
  var low = Infinity, v = new THREE.Vector3(); ["foot_l", "foot_r", "ball_l", "ball_r"].forEach(function (n) { var b = it.bones[n]; if (b) low = Math.min(low, b.getWorldPosition(v).y); });
  if (!isFinite(low)) return;
  var want = (RT && RT[2] > 0 ? RT[2] : 0) + it.restLow * it.holder.scale.y, dy = (want - low) * Math.min(1, w);
  it.holder.position.y += dy; it.holder.updateMatrixWorld(true); it.v115g = [+low.toFixed(4), +want.toFixed(4)];
}
/* ---------- v57 powers: squash & stretch, jumps, superhero flying (pure functions of timeline time) ---------- */
// v128: Cartoon 3D proportions: shorter legs / forearms / back (bone lengths, the mesh keeps its width = chunkier), feet kept on the
// floor by lowering the body by what the legs lost. Every bone position is put back after the frame (it.sv), so nothing piles up.
function chibi(it, ex) {
  var K = window.MM128.K.body, B = it.bones, v = new THREE.Vector3(), low = function () { var m = Infinity; ["foot_l", "foot_r", "ball_l", "ball_r"].forEach(function (n) { if (B[n]) m = Math.min(m, B[n].getWorldPosition(v).y); }); return m; };
  it.holder.updateMatrixWorld(true); var y0 = low();
  [["calf_l", K.thigh], ["calf_r", K.thigh], ["foot_l", K.shin], ["foot_r", K.shin], ["hand_l", K.fore], ["hand_r", K.fore], ["lowerarm_l", K.upper], ["lowerarm_r", K.upper], ["spine_02", K.back], ["spine_03", K.back], ["neck_01", K.neck]].forEach(function (q) { var b = B[q[0]]; if (b) b.position.multiplyScalar(q[1]); });
  it.holder.updateMatrixWorld(true); var y1 = low();
  if (!ex.fly && isFinite(y0) && isFinite(y1) && y1 > y0) it.root.position.y -= (y1 - y0) / (it.holder.scale.y || 1);
}
function resetScales(it) {
  (it.scaled || []).forEach(function (b) { b.scale.set(1, 1, 1); }); it.scaled = [];
  it.root.rotation.set(0, 0, 0); it.root.position.z = 0; it.holder.rotation.order = "YXZ"; it.pw = null;
}
function sclB(it, n, x, y, z) { var b = it.bones[n]; if (!b) return; b.scale.set(b.scale.x * x, b.scale.y * y, b.scale.z * z); if (n !== "Head" && it.scaled.indexOf(b) < 0) it.scaled.push(b); }
function fwdVec(yaw) { return new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); }
function squash(it, sc, k) { var s = 1 / Math.sqrt(Math.max(0.2, k)); it.holder.scale.x *= s; it.holder.scale.z *= s; it.holder.scale.y *= k; }
function holderPowers(it, c, ex, sc, size, yaw) {
  var H0 = it.holder, d;
  if (ex.jp) {
    var j = ex.jp; H0.position.y = j.lift * size;
    if (ex.pname === "Long jump" || ex.pname === "Jump onto") { // jump across the frame, not into the camera
      var sy = (c.x == null ? 0.5 : +c.x) < 0.5 ? Math.PI / 2 : -Math.PI / 2; if (c.flip) sy = -sy; H0.rotation.y = sy; yaw = sy;
    }
    if (j.fwd) { d = fwdVec(yaw).multiplyScalar(j.fwd * size); H0.position.add(d); }
    squash(it, sc, j.sq);
    if (j.flip) { var th = j.flip * Math.PI * 2, hp = it.h * 0.55; it.root.rotation.x = th; it.root.position.y += hp - hp * Math.cos(th); it.root.position.z = -hp * Math.sin(th); }
    if (j.puff >= 0 && j.puff < 0.7) it.fxl.push({ k: "puff", age: j.puff, big: j.big ? 1.8 : 1 });
    if (j.speed) it.fxl.push({ k: "vlines", dir: j.speed });
    if (j.puff < 0 && j.ph === "air" && j.air < 0.15 && !j.flip) it.fxl.push({ k: "puff", age: j.air * 2, big: (j.big ? 1.4 : 0.7) });
  }
  if (ex.fp) {
    var f = ex.fp, side = (c.x == null ? 0.5 : +c.x) < 0.5 ? Math.PI / 2 : -Math.PI / 2, fy = f.pitch > 0.3 || ex.pname === "Fly" || ex.pname === "Fly punch" || ex.pname === "Fly stretch" ? side : yaw;
    if (c.flip && fy === side) fy = -side;
    H0.rotation.set(1.35 * f.pitch, fy, 0);
    // pitch about the hips (not the feet), so the flyer stays where it took off and then crosses the frame
    var th = 1.35 * f.pitch, hpw = 0.95 * size;
    H0.position.y = f.lift * size + hpw * (1 - Math.cos(th)); H0.position.add(fwdVec(fy).multiplyScalar((f.fwd || 0) * size - hpw * Math.sin(th)));
    squash(it, sc, f.sq || 1);
    if (f.puff >= 0 && f.puff < 0.7) it.fxl.push({ k: "puff", age: f.puff, big: 1.2 });
    if (f.speed) it.fxl.push({ k: "hlines", dir: Math.sin(fy) >= 0 ? 1 : -1 });
    if (f.lift > 1 && f.pitch > 0.5) it.fxl.push({ k: "sky", dir: Math.sin(fy) >= 0 ? 1 : -1 });
  }
  if (ex.pw) {
    var p = ex.pw;
    if (p.body) squash(it, sc, p.body);
    if (p.lift) H0.position.y = p.lift * size;
    if (p.puff === 0) it.fxl.push({ k: "puff", age: 0.05, big: 0.6 });
    if (p.speed) it.fxl.push({ k: "hlines", dir: 1, small: 1 });
  }
}
function bonePowers(it, c, ex, sc, size, u) {
  var f = ex.fp, p = ex.pw, k;
  if (f) {
    var A = f.arms;
    if (A === "super") { arm(it, "r", [0.12, 1, 0.12], [0.05, 1, 0.1], 1); arm(it, "l", [0.12, -1, -0.15], [0.05, -1, -0.1], 1); }
    else if (A === "punch") { arm(it, "r", [0.05, 1, 0.08], [0.02, 1, 0.05], 1); arm(it, "l", [0.12, -1, -0.15], [0.05, -1, -0.1], 1); k = f.stretch || 1; sclB(it, "upperarm_r", 0.8, k, 0.8); sclB(it, "hand_r", 1.25, 1 / k, 1.25); }
    else if (A === "up") { arm(it, "r", [0.2, 1, 0.1], [0.1, 1, 0.05], 1); arm(it, "l", [0.2, 1, 0.1], [0.1, 1, 0.05], 1); }
    else if (A === "hover") { arm(it, "r", [0.6, -0.6, 0.2], [0.5, -0.3, 0.4], 1); arm(it, "l", [0.6, -0.6, 0.2], [0.5, -0.3, 0.4], 1); }
    else if (A === "land") { arm(it, "r", [1, 0.25, 0.1], [1, 0.3, 0.1], 0.9); arm(it, "l", [1, 0.25, 0.1], [1, 0.3, 0.1], 0.9); }
    if (A !== "crouch" && A !== "land" && f.lift > 0.3) { // legs straight together, toes pointed
      aim(it, "thigh_l", "calf_l", V(0.04, -1, A === "hover" ? 0.08 : -0.06), 1); aim(it, "calf_l", "foot_l", V(0.02, -1, A === "hover" ? -0.05 : -0.12), 1);
      aim(it, "thigh_r", "calf_r", V(-0.04, -1, A === "hover" ? 0.02 : -0.06), 1); aim(it, "calf_r", "foot_r", V(-0.02, -1, A === "hover" ? -0.1 : -0.12), 1);
    }
  }
  if (!p) return;
  it.pw = p;
  if (p.arm) {
    var a = 1 / Math.sqrt(p.arm) * 0.9 + 0.1;
    (p.side === "both" ? ["l", "r"] : [p.side]).forEach(function (sd) {
      var g = p.side === "both" ? [0.18, 0.05, 1] : [0.05, 0.12, 1];
      arm(it, sd, g, [g[0] * 0.5, g[1], 1], Math.min(1, Math.max(0, p.k) * 1.5));
      sclB(it, "upperarm_" + sd, a, p.arm, a); sclB(it, "hand_" + sd, 1 / a, 1 / p.arm, 1 / a);
      if (sd === "r" || p.side === "both") openHand(it, sd, 1);
    });
  }
  if (p.leg) { var b = 1 / Math.sqrt(p.leg) * 0.85 + 0.15; ["l", "r"].forEach(function (sd) { sclB(it, "thigh_" + sd, b, p.leg, b); sclB(it, "foot_" + sd, 1 / b, 1 / p.leg, 1 / b); }); }
  if (p.head) sclB(it, "Head", p.head[0], p.head[1], p.head[2]);
  if (p.neck) { sclB(it, "neck_01", 0.85, p.neck, 0.85); sclB(it, "Head", 1 / 0.85, 1 / p.neck, 1 / 0.85); }
  if (p.lean) turn(it, "spine_01", X, p.lean);
  if (p.leg) { // keep the feet on the ground while the legs grow
    it.holder.updateMatrixWorld(true);
    var fl = it.bones.ball_l, fr = it.bones.ball_r;
    if (fl && fr) { var y = Math.min(fl.getWorldPosition(new THREE.Vector3()).y, fr.getWorldPosition(new THREE.Vector3()).y); it.holder.position.y -= y - 0.02 * size; }
  }
  if (p.inflate != null && it.mats.body[0] && it.infA) {
    var q = p.inflate; it.mats.body.forEach(function (m) {
      var U = m.userData.U; U.uInfA.value.set(it.infA[0] + 0.02 * q, it.infA[1] + 0.17 * q, it.infA[2] + 0.06 * q, it.infA[3] + 0.04 * q); U.uInfB.value.set(it.infB[0] + 0.02 * q, it.infB[1] + 0.12 * q, it.infB[2] + 0.06 * q, it.infB[3] + 0.03 * q);
    }); it.infl = 1;
  }
}
function unInflate(it) { if (!it.infl || !it.infA) return; it.infl = 0; it.mats.body.forEach(function (m) { var U = m.userData.U; U.uInfA.value.set(it.infA[0], it.infA[1], it.infA[2], it.infA[3]); U.uInfB.value.set(it.infB[0], it.infB[1], it.infB[2], it.infB[3]); }); }
// 2D effects drawn over the frame (so they reach the export): landing dust, speed lines, passing clouds while flying
var FXL = [], _pv = new THREE.Vector3();
function collectFx(it) {
  if (!it.fxl || !it.fxl.length) return;
  var fl = it.bones.ball_l, hd = it.bones.Head; if (!fl || !hd) return;
  var feet = fl.getWorldPosition(new THREE.Vector3()), head = hd.getWorldPosition(new THREE.Vector3());
  var gf = new THREE.Vector3(feet.x, Math.max(0, it.holder.position.y > 0.05 ? 0 : feet.y), feet.z);
  var pf = gf.clone().project(cam), ph = head.clone().project(cam), pm = feet.clone().lerp(head, 0.5).project(cam);
  var sz = Math.abs(ph.y - feet.clone().project(cam).y) / 2 || 0.2;
  it.fxl.forEach(function (e) { FXL.push({ k: e.k, age: e.age, big: e.big, dir: e.dir, small: e.small, x: (pf.x + 1) / 2, y: (1 - pf.y) / 2, mx: (pm.x + 1) / 2, my: (1 - pm.y) / 2, s: sz }); });
}
function cloudsFx(ctx, W, H, t) {
  var any = null; FXL.forEach(function (e) { if (e.k === "sky") any = e; }); if (!any) return;
  ctx.save();
  for (var i = 0; i < 7; i++) {
    var sp = 0.35 + (i % 3) * 0.2, x = ((i * 0.37 - any.dir * t * sp) % 1.4 + 1.4) % 1.4 - 0.2, y = 0.06 + ((i * 0.29) % 0.4), r = H * (0.035 + (i % 3) * 0.02);
    ctx.globalAlpha = 0.75; ctx.fillStyle = "#ffffff";
    [[0, 0, 1], [0.9, 0.15, 0.8], [-0.9, 0.18, 0.75], [0.35, -0.35, 0.8]].forEach(function (b) { ctx.beginPath(); ctx.arc(x * W + b[0] * r, y * H + b[1] * r, r * b[2], 0, 7); ctx.fill(); });
  }
  ctx.restore();
}
function drawFx(ctx, W, H, t) {
  if (!FXL.length) return;
  ctx.save(); ctx.lineCap = "round";
  FXL.forEach(function (e, n) {
    var S = e.s * H;
    if (e.k === "puff") {
      var a = Math.max(0, Math.min(1, e.age / 0.7)), R = S * 0.16 * (e.big || 1) * (0.5 + a);
      ctx.globalAlpha = 0.8 * (1 - a); ctx.fillStyle = "#e8e2d6";
      for (var i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(e.x * W + i * R * 0.7 * (1 + a), e.y * H - Math.abs(i) * R * 0.1 - R * 0.3 * a, R * (1 - Math.abs(i) * 0.1), 0, 7); ctx.fill(); }
    } else if (e.k === "hlines" || e.k === "vlines") {
      ctx.globalAlpha = 0.7; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1.5, H * 0.004);
      for (var j = 0; j < (e.small ? 5 : 9); j++) {
        var ph = ((t * 3 + j * 0.37) % 1), off = (j / 8 - 0.5) * S * 1.6, len = S * (0.5 + (j % 3) * 0.25);
        ctx.beginPath();
        if (e.k === "hlines") { var x0 = e.mx * W - e.dir * (S * 0.5 + ph * S * 1.2); ctx.moveTo(x0, e.my * H + off * 0.6); ctx.lineTo(x0 - e.dir * len, e.my * H + off * 0.6); }
        else { var y0 = e.my * H + e.dir * (S * 0.6 + ph * S); ctx.moveTo(e.mx * W + off * 0.5, y0); ctx.lineTo(e.mx * W + off * 0.5, y0 + e.dir * len); }
        ctx.stroke();
      }
    }
  });
  ctx.restore();
}
/* ---------- v100 body language + breathing + talking ----------
   Owner (2026-12-12): faces and actions "not good, even for normal characters". The face alone is small on screen, so the
   whole body now shows the feeling (weighted by the expression mix, so it blends in and out): Happy = chest up, Sad = slumped
   + head down, Angry = leaning in, Surprised = leaning back, Scared = cowering + trembling, Crying = slumped + sobbing
   shoulders, Laughing = bouncing chest, Shy = head down and to the side. Everyone breathes (slow chest rise) and a speaking
   person moves the head a little with the words. Small values on top of the clip; while a gesture / jump / flight runs only
   half of it (the gesture already poses the body). Pure functions of time t (preview = export). */
var EBODY = { // spine_03 forward (+) / back (-), spine_01 forward, head down (+), head tilt (z), head turn (y)
  Happy: [-0.07, 0, 0, 0, 0], Sad: [0.2, 0.06, 0.12, 0, 0], Angry: [0.06, 0.1, 0.05, 0, 0], Surprised: [-0.14, -0.04, -0.06, 0, 0],
  Scared: [0.16, 0.08, 0.1, 0, 0.1], Crying: [0.22, 0.06, 0.15, 0, 0], Laughing: [-0.1, 0, -0.05, 0, 0], Shy: [0.05, 0, 0.12, 0.16, 0.12]
};
function emoMix(pp) { var m = pp.emoMix, o = {}, n = 0, k; if (m) for (k in m) if (m[k] > 0) { o[k] = m[k]; n += m[k]; } if (!n) { o[pp.emo || "Normal"] = 1; return o; } for (k in o) o[k] /= n; return o; }
function emoBody(it, c, pp, MX, t, busy) {
  var k = busy ? 0.5 : 1, b = [0, 0, 0, 0, 0], sn = Math.sin, seed = hsh(c.uid || c.name) * 7;
  for (var e in MX) { var v = EBODY[e]; if (!v) continue; for (var i = 0; i < 5; i++) b[i] += v[i] * MX[e]; }
  var sob = (MX.Crying || 0) * 0.05 * sn(t * 7.5), tremble = (MX.Scared || 0) * 0.035 * sn(t * 41), bounce = (MX.Laughing || 0) * 0.06 * Math.abs(sn(t * 9)), hop = (MX.Happy || 0) * 0.015 * sn(t * 4.2);
  var breath = 0.018 * sn(t * Math.PI * 2 / 3.6 + seed); // one breath every 3.6 s
  turn(it, "spine_01", X, k * b[1]);
  turn(it, "spine_03", X, k * (b[0] + sob + hop - bounce) + breath);
  turn(it, "spine_03", Y, k * tremble);
  var lip = pp.lip && pp.lip.o != null ? Math.max(0, Math.min(1, pp.lip.o)) : -1, talk = lip >= 0 ? 0.045 * sn(t * 6.3 + seed) + 0.03 * lip : 0;
  turn(it, "Head", X, k * b[2] + talk);
  if (b[3]) turn(it, "Head", Z, k * b[3]);
  if (b[4] || lip >= 0) turn(it, "Head", Y, k * b[4] + (lip >= 0 ? 0.05 * sn(t * 1.7 + seed) : 0));
}
/* ---------- v56 facial expressions ---------- */
function hsh(s) { var h = 2166136261; s = String(s || ""); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
function nz(x) { var i = Math.floor(x), f = x - i, a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin((i + 1) * 12.9898) * 43758.5453; a -= Math.floor(a); b -= Math.floor(b); f = f * f * (3 - 2 * f); return (a + (b - a) * f) * 2 - 1; }
// per expression: upper lid (0 open..1 shut), lower lid, eye size, brow lift (er units), brow tilt (+ = inner end down/angry), mouth curve (+ smile), mouth open, look y
var FX = {
  Normal: [0.12, 0, 1, 0, 0, 0.15, 0, 0], Happy: [0.1, 0.35, 1, 0.25, -0.12, 0.75, 0.1, 0.05], Sad: [0.4, 0, 1, 0.2, -0.45, -0.6, 0, -0.35],
  Angry: [0.42, 0.12, 1, -0.45, 0.5, -0.35, 0.15, 0], Surprised: [0, 0, 1.25, 0.9, -0.1, 0, 0.85, 0.1], Crying: [0.5, 0.15, 1, 0.25, -0.5, -0.75, 0.25, -0.3],
  Laughing: [0.72, 0.55, 1, 0.35, -0.15, 0.9, 0.7, 0], Scared: [0, 0, 1.2, 0.7, -0.4, -0.25, 0.35, 0], Shy: [0.45, 0.2, 1, 0.1, -0.2, 0.35, 0, -0.45]
};
// v106: the photo face texture with the expression of this moment (MMFACE.paint: jaw, blinks, smile, brows)
function photoAnim(it, c, pp, t) {
  var P = it.acc && it.acc.parts.photo; if (!P || !P.visible || !window.MMFACE) return;
  var F = c.o.face, U = P.userData, st = window.MMFACE.state(c.o, pp, t, pp.seed != null ? pp.seed : hsh(c.uid || c.name) * 100), k = (F.id || "") + "|" + window.MMFACE.key(st);
  if (U.key === k) return;
  window.MMFACE.paint(F, st, U.cv); U.tex.needsUpdate = true; U.key = k;
}
function toonOn() { return !!(window.MM128 && window.MM128.on()); } // v128: Cartoon 3D style on (S.v3.style)
function F0x(e) { var K8 = window.MM128.K; return e.cx0 != null ? e.cx0 + (e.x - e.cx0) * K8.sep : e.x; }
function faceAnim(it, c, pp, t) {
  var P = it.acc && it.acc.parts.face; if (!P || !P.visible) return;
  // v100: the face is the mix of the last moment's expressions (smooth change); every value is weighted by it
  var MX = emoMix(pp), w = function (k) { return MX[k] || 0; }, E = [0, 0, 0, 0, 0, 0, 0, 0];
  for (var mk in MX) { var fv = FX[mk] || FX.Normal; for (var mi = 0; mi < 8; mi++) E[mi] += fv[mi] * MX[mk]; }
  var F = P.userData, er = F.er, seed = hsh(c.uid || c.name) * 100, lip = pp.lip && pp.lip.o != null ? Math.max(0, Math.min(1, pp.lip.o)) : 0;
  // blink: a short close every 2.6–4.6 s (per character), never while surprised/scared
  var per = 2.6 + (seed % 2), ph = ((t + seed) % per) / per, bl = ph > 0.955 ? Math.sin((ph - 0.955) / 0.045 * Math.PI) : 0;
  bl *= 1 - 0.8 * (w("Surprised") + w("Scared"));
  var FC = pp.fc; if (FC) { bl = Math.max(FC.bl, FC.br); E[3] += FC.bu * 0.9; E[5] += FC.sm * 0.9; } // v106: face keys from a video
  // where the eyes look: slow wander + quick saccades; scared darts, shy and sad look down
  var sp = 0.7 + 2.5 * w("Scared"), lx = nz(t * sp + seed) * 0.5 + 0.35 * Math.sign(nz(Math.floor(t * 0.8 + seed) + 0.5)) * (0.4 + 0.6 * w("Shy")), ly = E[7] + nz(t * sp * 0.8 + seed + 9) * 0.18;
  lx = lx + (0.55 - lx) * w("Shy");
  if (FC && FC.lx != null) { lx = FC.lx * 0.75; ly = FC.ly * 0.6; } // v109: the eyes look where the video's eyes look
  lx = Math.max(-0.6, Math.min(0.6, lx)); ly = Math.max(-0.55, Math.min(0.5, ly));
  var upC = Math.min(1, E[0] + bl * (1 - E[0])), loC = E[1] * (1 - bl * 0.3);
  if (w("Laughing")) upC = Math.min(1, upC + 0.12 * w("Laughing") * Math.abs(Math.sin(t * 18)));
  var T8 = toonOn(), K8 = T8 ? window.MM128.K : null; if (T8) { lx *= 0.55; ly *= 0.55; upC = Math.max(upC, K8.lid); E[5] += K8.smile * (1 - w("Sad") - w("Crying") - w("Angry") - w("Scared")); } // v128: calmer gaze (iris near the middle); WIP 4: soft lid over the iris top + a gentle smile
  F.eyes.forEach(function (e) {
    var PW = it.pw || {}, pop = Math.max(0, PW.eyePop || 0), s = E[2] * (1 + 0.5 * pop) * (T8 ? K8.eye : 1); e.g.scale.set(er * s, er * 1.08 * s, er * 0.5 * s * (1 + pop));
    e.g.position.x = T8 ? F0x(e) : e.x; e.pg.scale.set(T8 ? K8.iris : 1, T8 ? K8.iris : 1, 1); e.hi.visible = !T8; e.iris.material.color.setHex(T8 ? K8.irisCol : 0x3b2414); e.hi1.visible = e.hi2.visible = T8; e.lash.visible = T8 && it.key === "f"; // v128
    e.g.position.z = e.z + pop * er * 4.5; if (pop) upC = 0;
    e.pg.position.set(lx * 0.45, ly * 0.42, 0); e.pg.rotation.set(-ly * 0.45, lx * 0.5, 0);
    e.up.rotation.x = -Math.PI / 2 + upC * Math.PI * 0.98;
    e.lo.rotation.x = Math.PI / 2 - loC * Math.PI * 0.5;
    // brows: lift and tilt (inner end = toward the nose)
    // v100: brows move further (they carry most of an expression at phone size)
    var inner = -e.sd; e.brow.position.y = e.by0 + E[3] * er * 1.35 + w("Surprised") * 0.15 * er * Math.sin(t * 3); e.brow.rotation.z = -inner * E[4] * 0.75;
    // tears run down the cheek in a loop
    e.tears.forEach(function (m, k) {
      if (w("Crying") < 0.2) { m.visible = false; return; }
      var q = ((t * 0.8 + k * 0.5 + (e.sd > 0 ? 0.25 : 0)) % 1); m.visible = true;
      m.position.set(e.x + e.sd * er * 0.3, e.y - er * 1.1 - q * er * 5, e.z + er * 0.25 - q * er * 0.8); m.material.opacity = 0.9 * (1 - q * 0.7) * w("Crying");
    });
    e.blush.material.opacity = 0.55 * w("Shy") + 0.22 * (w("Laughing") + w("Happy")) + (T8 ? K8.blush : 0); // v128: rosy cheeks
    e.blush.visible = e.blush.material.opacity > 0;
  });
  // mouth: open = voice (lip-sync) + expression opening; curve = smile/frown line
  var M = F.mouth, B = M.base, ex = E[6], wide = 1 + 0.3 * (w("Happy") + w("Laughing")) - 0.15 * (w("Sad") + w("Crying")) - 0.4 * w("Surprised");
  if (w("Laughing")) ex *= 1 - w("Laughing") * (0.3 - 0.5 * Math.abs(Math.sin(t * 18)));
  if (w("Crying")) ex *= 1 - w("Crying") * (0.4 - 0.4 * Math.abs(Math.sin(t * 7)));
  var jaw = Math.max(0, (it.pw && it.pw.jaw) || 0), op = Math.max(lip, ex, jaw * 3.2), rnd = pp.lip && pp.lip.r ? 0.7 : 1;
  M.open.visible = op > 0.06;
  M.open.scale.set(B.x * wide * rnd * (1 - 0.15 * lip * (1 - w("Surprised"))), B.y * (1 + op * 4), B.z);
  M.open.position.y = M.y - B.y * op * 2.2;
  M.teeth.visible = op > 0.3 && w("Laughing") + w("Happy") + w("Angry") >= 0.5;
  if (M.teeth.visible) { M.teeth.scale.set(B.x * wide * 1.3, B.y * 1.4, B.z * 0.6); M.teeth.position.set(M.open.position.x, M.open.position.y + B.y * (op * 4) * 0.55, M.z + B.z * 0.55); }
  var cu = E[5] * 1.25; M.arc.visible = op < 0.5; // v100: deeper smile / frown line
  M.arc.scale.set(M.w * wide * 0.95, M.w * Math.max(0.08, Math.abs(cu)) * 0.6, M.w * 0.3);
  M.arc.rotation.z = cu >= 0 ? Math.PI : 0; // bottom half = smile, top half = frown
  M.arc.position.y = M.y + (cu >= 0 ? M.w * Math.abs(cu) * 0.3 : -M.w * Math.abs(cu) * 0.3);
  if (w("Scared")) M.arc.rotation.z += 0.08 * w("Scared") * Math.sin(t * 40);
}
// v84: what a cached 3D people frame was drawn from: the people list (the People preview draws its own copy of the edited
// person at the same time), their settings and the camera. The old cache only checked time + size, so a frame drawn for
// the preview could be reused for the main screen (a duplicate person) and the other way round.
var lastSig = "";
// v118: a long array (a read move track, breathing / hem / root curves: tens of thousands of numbers) is stood for by its
// length + a few samples; JSON of the whole people list was made 3x a frame (≈ 22 % of the phone's main thread while playing)
function sigFp(v) { var n = v.length, f = function (x) { return x != null && typeof x === "object" ? JSON.stringify(x) : String(x); }; return "#" + n + ":" + f(v[0]) + ":" + f(v[n >> 2]) + ":" + f(v[n >> 1]) + ":" + f(v[(3 * n) >> 2]) + ":" + f(v[n - 1]); }
function sigRep(k, v) { if (v && typeof v === "object" && (Array.isArray(v) || ArrayBuffer.isView(v)) && v.length > 48) return sigFp(v); if (k === "mocap") return v ? [v.n, v.a, v.w, v.fps] : v; if (k === "face" && v && typeof v === "object") return [v.id, window.MMFACE && window.MMFACE.ready(v) ? 1 : 0]; if (k === "fcap" && v) return [v.n, v.a, v.fps]; if (k === "el" || k === "thumb" || k === "buf") return undefined; return v; }
function frameSig(cs, w, h) { var s = w + "x" + h + (toonOn() ? "|toon" : ""); try { s += JSON.stringify(camNow()) + "|" + JSON.stringify(cs, sigRep); } catch (e) { s += Math.random(); } return s; }
function frame(ctx, W, H, t) {
  var cs = window.chars || [], now = performance.now(), asp = W / H;
  var s = capFor(H, zoomOf(ctx)) / H, w = Math.max(2, Math.round(W * s)), h = Math.max(2, Math.round(H * s)), sig = frameSig(cs, w, h);
  // export draws the same time right after the preview: reuse that frame
  // reuse a frame only when it was drawn for the same time AND the same pixel size (v61: the export used to reuse the small preview frame, which made 3D exports blurry)
  // and (v84) for the same people and camera
  if (t === lastT && Math.abs(asp - lastAsp) < 1e-3 && now - lastAt < 40 && lastW === w && lastH === h && sig === lastSig) return;
  var live = new Set(), cx = 0, cz = 0, n = 0;
  try { autoFrame(W, H, t); } catch (e) { AF.on = false; } // v114 (also when no set is drawn)
  setRef(asp);
  cs.forEach(function (c) {
    if (!c || !c.o) return; var it = inst(c); live.add(c); it.seen = now; it.anc = null;
    var on = t >= c.a && t <= c.b; it.holder.visible = on;
    if (!on) { it.seat.visible = false; if (it.acc) it.acc.group.visible = false; return; }
    dress(it, c); var P = pose(it, c, t, W, H); cx += P.x; cz += P.z; n++;
    if (!(it.pw && it.pw.inflate != null)) unInflate(it);
  });
  // keep a person that is only briefly off the list (the People preview draws its own copy) instead of rebuilding it
  INST.forEach(function (it, c) {
    if (live.has(c)) { it.seen = now; return; }
    it.holder.visible = false; it.seat.visible = false; if (it.acc) it.acc.group.visible = false;
    if (now - (it.seen || 0) > 4000) drop(c);
  });
  if (n) { cx /= n; cz /= n; }
  chL.sun.position.set(cx + 4, 9, cz + 6); chL.sun.target.position.set(cx, 0, cz); chL.sun.target.updateMatrixWorld();
  catcher.position.set(cx, 0.001, cz);
  var T8 = toonOn(); toonLights(chL, chFR, T8, true); catcher.material.opacity = T8 ? window.MM128.K.shadow : 0.32;
  INST.forEach(function (it) { // v128: toon shading + the soft contact shadow under each person
    var tv = T8 ? window.MM128.K.toon : 0, lv = T8 ? window.MM128.K.lift : 0; it.mats.body.forEach(function (m) { var U = m.userData.U; if (U && U.uToon) U.uToon.value.set(tv, lv, T8 ? window.MM128.K.glow : 0, 0); }); it.mats.hair.forEach(function (m) { var U = m.userData.U; if (U && U.uToon) U.uToon.value.set(tv * 0.6, 0, T8 ? window.MM128.K.glow * 0.6 : 0, T8 && it.key === "f" ? window.MM128.K.hairVol : 0); });
    if (it.acc && it.acc.parts && it.acc.parts.braid) { var cOn = T8 && it.key === "f" && !it.v120one && !(it.acc.parts.mask && it.acc.parts.mask.visible) && (it.c0hair !== "short"); it.acc.parts.braid.visible = cOn; it.acc.parts.jhumka.visible = cOn; if (cOn && it.acc.braidMat && it.mats.hair[0]) it.acc.braidMat.color.copy(it.mats.hair[0].userData.U.uHair.value).multiplyScalar(1.5).addScalar(0.03); } // v128: side braid + jhumkas (women, Cartoon 3D)
    if (it.c8 && it.acc) { var C8 = it.c8, SK8 = it.acc.skirt, K8 = window.MM128 && window.MM128.K; // v128 WIP 4: puff sleeves + long flowing patterned skirt (Cartoon only; Normal = the dress() values)
      ["l", "r"].forEach(function (sd) { var pf = it.acc.parts["puff_" + sd]; if (!pf) return; pf.visible = T8 && C8.puff; if (pf.visible && it.acc["puffMat_" + sd]) it.acc["puffMat_" + sd].color.copy(C8.top); });
      if (SK8) { if (SK8.mesh.userData.sx0 == null) { SK8.mesh.userData.sx0 = SK8.mesh.scale.x; SK8.mesh.userData.sz0 = SK8.mesh.scale.z; }
        var f8 = T8 && C8.flare ? K8.flare : 1; SK8.mesh.scale.x = SK8.mesh.userData.sx0 * f8; SK8.mesh.scale.z = SK8.mesh.userData.sz0 * f8;
        SK8.mesh.scale.y = T8 && C8.skirt ? Math.max(0.1, SK8.wy - (SK8.ankle + (SK8.knee - SK8.ankle) * K8.skirtLen)) : C8.sy;
        var mp8 = T8 && C8.skirt ? window.MM128.skirtTex(THREE) : null; if (SK8.mat.map !== mp8) { SK8.mat.map = mp8; SK8.mat.needsUpdate = true; } } }
    if (T8 && !it.blob) { if (!blobTexG) { blobTexG = new THREE.CanvasTexture(window.MM128.blobTex()); blobTexG.colorSpace = THREE.SRGBColorSpace; } it.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTexG, transparent: true, depthWrite: false, opacity: window.MM128.K.blob })); it.blob.rotation.x = -Math.PI / 2; it.blob.renderOrder = -1; charScene.add(it.blob); }
    if (it.blob) { var bv = T8 && it.holder.visible && it.holder.position.y < 0.6 * it.holder.scale.y * it.h; it.blob.visible = bv; if (bv) { var p0 = it.bones.pelvis ? it.bones.pelvis.getWorldPosition(new THREE.Vector3()) : it.holder.position, sz = it.h * it.holder.scale.y * 0.42; it.blob.position.set(p0.x, 0.004, p0.z); it.blob.scale.set(sz, sz * 0.8, 1); } }
  });
  fitGL(w, h);
  setCam(asp);
  // v84: powers (jumps, flying, lifts) stay inside the frame (Sky jump is the one that leaves on purpose); then where each person is on screen
  cs.forEach(function (c) { var it = c && INST.get(c); if (it && it.holder.visible) { inFrame(it); anchors(it, t); } });
  if (window.__mm3dCutProbe) cutProbe();
  proLights(charScene);
  FXL = []; cs.forEach(function (c) { var it = INST.get(c); if (it && it.holder.visible) collectFx(it); });
  R.render(charScene, cam);
  if (window.__mm3dProbe) { window.__mm3dProbeLive = 1; cs.forEach(function (c) { var it = INST.get(c); if (it) { it.pr = null; it.pr = probe(c); } }); window.__mm3dProbeLive = 0; }
  INST.forEach(function (it) { if (it.sv) it.bl.forEach(function (b, i) { b.quaternion.fromArray(it.sv, i * 7); b.position.fromArray(it.sv, i * 7 + 4); }); });
  lastT = t; lastAt = now; lastAsp = asp; lastSig = sig; lastW = w; lastH = h;
  if (glLost()) { lastT = -1; lastSig = ""; } // v105: never reuse a frame drawn without a context
}
function chars(ctx, W, H, t) {
  frame(ctx, W, H, t);
  cloudsFx(ctx, W, H, t);
  // v84: smooth (not blocky) scaling of the 3D frame up to the screen
  var q = ctx.imageSmoothingQuality; try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; } catch (e) {}
  ctx.drawImage(cv, 0, 0, lastW || cv.width, lastH || cv.height, 0, 0, W, H); // v119: the picture is the top-left lastW x lastH
  try { ctx.imageSmoothingQuality = q; } catch (e) {}
  if (toonOn()) try { window.MM128.leaves(ctx, W, H, t, true); } catch (e) {} // v128: near flying leaves (in front, soft)
  drawFx(ctx, W, H, t);
}
// v84: pose the people before effects that follow them are drawn (effects behind the people come first)
function prep(ctx, W, H, t) { frame(ctx, W, H, t); }
var _a = new THREE.Vector3(), _b = new THREE.Vector3();
function ndc(b, out) { return b.getWorldPosition(out).project(cam); }
var FRAME_KEEP = { "Sky jump": 1 };
function inFrame(it) {
  var ex = it.ex; if (!ex || !(ex.jp || ex.fp || (ex.pw && ex.pw.lift)) || FRAME_KEEP[ex.pname]) return;
  var hb = it.bones.Head, ft = it.bones.ball_l || it.bones.foot_l; if (!hb) return;
  it.holder.updateMatrixWorld(true);
  var tan = Math.tan(cam.fov * Math.PI / 360), fw = new THREE.Vector3(); cam.getWorldDirection(fw);
  var hp = hb.getWorldPosition(new THREE.Vector3()), dist = Math.max(0.5, hp.clone().sub(cam.position).dot(fw)), top = 0.9, side = 0.88;
  _a.copy(hp).project(cam);
  var dy = 0, dx = 0, hh = it.h * it.holder.scale.y * 0.12; // keep the top of the head (≈ 12% above the head bone) in
  var ny = _a.y + hh / (dist * tan); if (ny > top) dy = (ny - top) * dist * tan;
  // v99: the sides check the whole body (head, hands, feet), not only the head: a flyer lying across the frame kept its head
  // in and its feet out of the picture
  var lo = _a.x, hi = _a.x;
  ["ball_l", "ball_r", "hand_l", "hand_r", "foot_l", "foot_r"].forEach(function (n) { var b = it.bones[n]; if (!b) return; var x = b.getWorldPosition(_b).project(cam).x; lo = Math.min(lo, x); hi = Math.max(hi, x); });
  if (hi - lo < side * 2) { if (hi > side) dx = (hi - side) * dist * tan * cam.aspect; else if (lo < -side) dx = (lo + side) * dist * tan * cam.aspect; }
  else if (hi > side || lo < -side) dx = (hi + lo) / 2 * dist * tan * cam.aspect; // v100: wider than the frame (a big flyer in a tall frame): centre the body
  if (!dy && !dx) return;
  var up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  it.holder.position.addScaledVector(up, -dy).addScaledVector(rt, -dx);
  if (it.holder.position.y < 0 && ft) it.holder.position.y = Math.max(it.holder.position.y, 0);
  it.holder.updateMatrixWorld(true); it.kept = [dx, dy];
}
// screen points (0..1 of the frame) of a person's feet, middle, chest, head, eyes and hands, for effects that follow them
// v99 (owner: hero powers drift off the hands / body, shrink while flying):
//  - the power hand is a pure function of the pose (same frame = same hand, preview = export): the arm a power stretches,
//    else (side view) the hand on the camera's side, else the right hand (it used to be "whichever is more to the screen
//    side", which flipped between the hands from frame to frame when the hero faced the camera, so blasts jumped);
//  - eyes = the real eye spots of the 3D face (bind-space points carried by the Head bone), head = middle of the head,
//    top = top of the head (the Head bone sits at the base of the skull, so eye beams started at the chin);
//  - u = the person's standing height on screen measured upright at the hips, so effects keep their size when the
//    body is horizontal (flying) or crouched (the feet-to-head height collapsed to a few pixels while flying).
var _c = new THREE.Vector3(), _m = new THREE.Matrix4();
function anchors(it, t) {
  var B = it.bones, s0 = it.holder.scale.y || 1, P = function (v) { v.project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
  var f = function (n) { var b = B[n]; if (!b) return null; ndc(b, _a); return [(_a.x + 1) / 2, (1 - _a.y) / 2]; };
  var fl = f("ball_l") || f("foot_l"), fr = f("ball_r") || f("foot_r"), hd = f("Head"); if (!fl || !fr || !hd) return;
  var feet = [(fl[0] + fr[0]) / 2, Math.max(fl[1], fr[1])], pel = f("pelvis") || feet, ch = f("spine_03") || pel;
  // which way the person faces on screen: a point in front of the hips, projected
  var pb = B.pelvis, d = 1, fw = new THREE.Vector3(0, 0, 1).applyQuaternion(it.holder.quaternion);
  if (pb) { pb.getWorldPosition(_a); _b.copy(fw).multiplyScalar(0.4).add(_a); var x0 = _a.project(cam).x, x1 = _b.project(cam).x; if (Math.abs(x1 - x0) > 0.01) d = x1 > x0 ? 1 : -1; else d = 0; }
  // the power hand
  var hl = B.hand_l, hr = B.hand_r, hand = ch, side = "r";
  if (hl && hr) {
    var pw = it.pw || {}, ex = it.ex || {};
    if (pw.arm && pw.side === "l") side = "l";
    else if (!(pw.arm && (pw.side === "r" || pw.side === "both")) && !(ex.fp && ex.fp.arms === "punch") && d !== 0) {
      // seen from the side: the hand on the camera's side (never hidden behind the body); facing the camera: the right hand
      var dl = hl.getWorldPosition(_a).distanceTo(cam.position), dr = hr.getWorldPosition(_b).distanceTo(cam.position);
      if (dl < dr - 0.12 * s0) side = "l";
    }
    hand = f("hand_" + side) || ch;
  }
  // head middle + top: points of the head in its rest (bind) space, carried by the Head bone like the face is
  var hb = B.Head, inv = it.restInv && it.restInv.Head, hc = hd, top = hd, eyes = null;
  if (hb && inv) {
    _m.multiplyMatrices(hb.matrixWorld, inv);
    var r0 = it.hRest || (it.hRest = new THREE.Vector3().setFromMatrixPosition(inv.clone().invert()));
    hc = P(_a.copy(r0).add(new THREE.Vector3(0, 0.1, 0.02)).applyMatrix4(_m)); top = P(_a.copy(r0).add(new THREE.Vector3(0, 0.23, 0)).applyMatrix4(_m));
    var F = it.acc && it.acc.parts && it.acc.parts.face;
    if (F && F.userData.eyes && F.userData.eyes.length === 2) {
      var E = F.userData.eyes, a1 = _a.set(E[0].x, E[0].y, E[0].z).applyMatrix4(_m).clone(), a2 = _b.set(E[1].x, E[1].y, E[1].z).applyMatrix4(_m);
      eyes = P(a1.add(a2).multiplyScalar(0.5));
    }
  }
  // standing height on screen at the hips: a vertical stick of the person's height, projected
  var u = 0;
  if (pb) { pb.getWorldPosition(_c); var hgt = (it.h || 1.78) * s0, p0 = P(_a.copy(_c).addScaledVector(new THREE.Vector3(0, 1, 0), -hgt / 2)), p1 = P(_b.copy(_c).addScaledVector(new THREE.Vector3(0, 1, 0), hgt / 2)); u = Math.abs(p1[1] - p0[1]); }
  it.anc = { t: t, feet: feet, pel: pel, chest: ch, head: hd, hc: hc, top: top, eyes: eyes || hc, hand: hand, side: side, d: d, u: u, hand_l: f("hand_l"), hand_r: f("hand_r"), foot_l: fl, foot_r: fr }; // v104: each hand / foot for effects pinned to one (vid2anim.js pa.bone)
}
function anchor(c, t) { var it = INST.get(c); return it && it.anc && it.holder.visible && Math.abs(it.anc.t - t) < 1e-6 ? it.anc : null; }
// blank scenes: a sky gradient into the work canvas (graded like 2D), then the 2D sky layer (sun, clouds, weather)
// draws over it, then the 3D set (ground, trees, buildings) on top with a see-through sky
function useSet(clip) { if (!clip || clip.kind !== "blank" || clip.bg === "green") return null; var k = clip.env || v3().env || "park"; return k === "none" ? null : k; }
function bg(ctx, W, H, t, clip) {
  var k = useSet(clip); if (!k) return false;
  var st = k === "room" ? ["#2b2622", "#4a3f36"] : SKY[clip.bg] || SKY.sky, g = ctx.createLinearGradient(0, 0, 0, H);
  if (toonOn()) { window.MM128.t8 = t; var tod8 = window.HSskyTod ? window.HSskyTod(t) : ""; window.MM128.paintSky(ctx, W, H, tod8 === "evening" && clip.bg === "sky" ? SKY.sunset : st, clip.op == null ? 1 : Math.max(0, Math.min(1, +clip.op)), clip.bg === "night" || clip.bg === "black" || tod8 === "night"); window.MM128.painted = t; return true; } // v128: painted sky
  g.addColorStop(0, st[0]); g.addColorStop(1, st[1]);
  ctx.save(); ctx.globalAlpha = clip.op == null ? 1 : Math.max(0, Math.min(1, +clip.op)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  return true;
}
function set(ctx, W, H, t, clip) {
  var k = useSet(clip); if (!k) return false;
  try { autoFrame(W, H, t); } catch (e) { AF.on = false; } // v114: the set and the people get the same (auto-framed) camera
  var c = envDraw(W, H, k, clip.bg || "white", zoomOf(ctx));
  ctx.save(); ctx.globalAlpha = clip.op == null ? 1 : Math.max(0, Math.min(1, +clip.op)); ctx.drawImage(c, 0, 0, c.width, c.height, 0, 0, W, H); ctx.restore();
  return true;
}
function invalidate() { lastT = -1; lastSig = ""; envKey = ""; }
// v79: Studio models still loading (the HQ export waits for them before frame 1)
function pending() { var n = 0; UM.forEach(function (r) { if (r.state === "loading") n++; }); return n; }
function info() { return { approx: APPROX, clips: Object.keys(CLIPS.m || {}), mobile: MOBILE, cap: CAP_H, still: STILL_CAP, capNow: function (H) { return capFor(H, 1); }, gl: !!R.getContext(), lost: glLost(), gen: glGen }; }
// debug: world-space feet/head of a character (for tests)
function probe(c) {
  var it = INST.get(c); if (!it) return null; if (it.pr && !window.__mm3dProbeLive) return it.pr; it.holder.updateMatrixWorld(true);
  var f = function (n) { var b = it.bones[n]; return b ? b.getWorldPosition(new THREE.Vector3()).toArray().map(function (v) { return +v.toFixed(3); }) : null; };
  var FP = it.acc && it.acc.parts && it.acc.parts.face, fc = null; // v100: face state for tests
  if (FP && FP.userData.eyes) { var FE = FP.userData.eyes[0], FM = FP.userData.mouth; fc = { brow: +(FE.brow.position.y - FE.by0).toFixed(5), browRot: +FE.brow.rotation.z.toFixed(4), lid: +FE.up.rotation.x.toFixed(4), open: FM.open.visible ? +FM.open.scale.y.toFixed(5) : 0, arc: +(FM.arc.rotation.z === 0 ? -FM.arc.scale.y : FM.arc.scale.y).toFixed(5), teeth: FM.teeth.visible }; }
  var SP = it.acc && it.acc.parts, sh = null; // v114: 3D sneakers for tests (visible, and where their carrier puts the shoe centre)
  if (SP && SP.shoe_l) { placeAcc(it); var sc = function (k) { var o = SP[k]; if (!o || !o.children[0]) return null; var v = new THREE.Vector3(); o.children[0].getWorldPosition(v); return v.toArray().map(function (x) { return +x.toFixed(3); }); }; sh = { vis: SP.shoe_l.visible && SP.shoe_r.visible, l: sc("shoe_l"), r: sc("shoe_r"), meshes: SP.shoe_l.children[0] ? SP.shoe_l.children[0].children.length : 0, culled: (function () { var n = 0; it.acc.group.traverse(function (x) { if (x.isMesh && x.frustumCulled) n++; }); return n; })() }; }
  // v118: where each limb joint lands on the picture (0..1 of the frame, y down) for the pose-accuracy test (t52_v118)
  var scr = {}; ["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "middle_01_l", "middle_01_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r", "pelvis", "spine_01", "neck_01", "Head"].forEach(function (n) { var b = it.bones[n]; if (!b) return; b.getWorldPosition(_a).project(cam); scr[n] = [+((_a.x + 1) / 2).toFixed(4), +((1 - _a.y) / 2).toFixed(4)]; });
  var U8 = it.mats.body[0] && it.mats.body[0].userData.U, bag = U8 && U8.uBag ? { on: !!U8.v118, bag: U8.uBag.value.toArray(), box: U8.uBox.value.toArray().map(function (v) { return +v.toFixed(4); }), leg: U8.uLeg.value.toArray().map(function (v) { return +v.toFixed(4); }), leg2: U8.uLeg2.value.toArray(), geo: U8.uGeo.value.toArray() } : null;
  var v128 = it.v128 ? Object.assign({ eye: FP && FP.userData.eyes ? +FP.userData.eyes[0].g.scale.x.toFixed(5) : 0, er: FP ? FP.userData.er : 0, lash: !!(FP && FP.userData.eyes && FP.userData.eyes[0].lash.visible), hi2: !!(FP && FP.userData.eyes && FP.userData.eyes[0].hi2.visible) }, it.v128) : null;
  return { v128: v128, scr: scr, bag: bag, shoe: sh, ball_l: f("ball_l"), ball_r: f("ball_r"), head: f("Head"), hand_r: f("hand_r"), hand_l: f("hand_l"), spine: f("spine_03"), pelvis: f("pelvis"), thigh_l: f("thigh_l"), thigh_r: f("thigh_r"), calf_l: f("calf_l"), calf_r: f("calf_r"), foot_l: f("foot_l"), foot_r: f("foot_r"), fl: it.fl || null, v109head: it.v109head || null, v109hand: it.v109hand || null, tip_l: f("index_03_l"), tip_r: f("index_03_r"), thumb_l: f("thumb_01_l"), thumb_r: f("thumb_01_r"), seat: !!it.seat.visible, yaw: +it.holder.rotation.y.toFixed(3), acts: Object.keys(it.on), face: fc, v117: it.v117 || null, v117k: it.v117k || null, clav_l: f("clavicle_l"), clav_r: f("clavicle_r"), up_l: f("upperarm_l"), up_r: f("upperarm_r"), mid_l: f("middle_01_l"), mid_r: f("middle_01_r"), hem: (function () { var U = it.mats.body[0] && it.mats.body[0].userData.U; return U && U.uHem ? U.uHem.value.toArray().map(function (v) { return +v.toFixed(4); }) : null; })(), br: (function () { var U = it.mats.body[0] && it.mats.body[0].userData.U; return U && U.uBr ? +U.uBr.value.x.toFixed(5) : null; })() };
}
// v105: tests reach the live context (WEBGL_lose_context) through this
function glCtx() { return R.getContext(); }
function afInfo() { return { on: AF.on, t: AF.t, px: AF.px, py: AF.py, dz: AF.dz, cache: AFC.size }; } // v114: auto framing state (tests)
export { afInfo, glLost, glCtx, rootAt, init, chars, prep, anchor, bg, set, invalidate, info, probe, pending, ACT, SHAPE_PRESETS, OUTFITS, addModel, floorAt };
