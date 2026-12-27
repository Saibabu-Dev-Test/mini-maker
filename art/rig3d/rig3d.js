/* Mini Maker · Art Rig 3D (MMRIG3D). Mahabharatam cast as real 3D actors: skinned CC0 Quaternius bodies (3d/body_m.glb,
   body_f.glb) + Quaternius clips (anims.glb, scene_anims.glb), with epic costumes built on the bones: dhoti / saree colours
   (shader regions), bare chest, crown, necklace, sash (angavastram), arm bands, gada / bow, saree pallu.
   Deterministic: actor.pose(t) sets every clip weight + time from the actor's own timeline (no clock), so preview = export.
   Bones are only rotated by clips (plus clip pelvis translation, scaled per body), so limbs never stretch or break. */
import * as THREE from "../../3d/three.module.min.js";
import { GLTFLoader } from "../../3d/GLTFLoader.min.js";
import { clone as skClone } from "../../3d/SkeletonUtils.min.js";
import { MeshoptDecoder } from "../../3d/meshopt_decoder.module.js";

const BASE = new URL("../../3d/", import.meta.url).href;
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const load = f => new Promise((ok, no) => loader.load(BASE + f, ok, undefined, no));
const SKIN = "#b07a52", GOLD = "#e3b23c";
// te = Telugu name; key = body; top: colour or "bare"; dhoti / saree colour; crown: tall | band | none; sash colour; weapon
export const CAST3D = {
  bhishma: { te: "భీష్ముడు", key: "m", top: "#f4efe2", dhoti: "#f4efe2", shoes: "#8a5a2b", hair: ["Hair_SimpleParted", "Hair_Beard"], hc: "#e8e8e8", crown: "tall", sash: "#c62828", weapon: "bow" },
  kunti: { te: "కుంతి", key: "f", top: "#ad1457", dhoti: "#ad1457", shoes: "#8a5a2b", hair: ["Hair_Buns"], hc: "#151010", crown: "band", sash: "#f9a825", saree: 1 },
  yudhishthira: { te: "యుధిష్ఠిరుడు", key: "m", top: "bare", dhoti: "#f9a825", shoes: "#6d4c41", hair: ["Hair_SimpleParted"], hc: "#151010", crown: "tall", sash: "#1565c0" },
  bhima: { te: "భీముడు", key: "m", top: "bare", dhoti: "#2e7d32", shoes: "#4e342e", hair: ["Hair_Buzzed", "Hair_Beard"], hc: "#151010", crown: "band", sash: "#e65100", weapon: "gada", big: 1.12 },
  arjuna: { te: "అర్జునుడు", key: "m", top: "bare", dhoti: "#1565c0", shoes: "#4e342e", hair: ["Hair_SimpleParted"], hc: "#151010", crown: "tall", sash: "#f9a825", weapon: "bow" },
  krishna: { te: "కృష్ణుడు", key: "m", top: "bare", dhoti: "#f9a825", shoes: "#6d4c41", hair: ["Hair_SimpleParted"], hc: "#151010", crown: "tall", sash: "#2e7d32", skin: "#4f6fa8" },
  draupadi: { te: "ద్రౌపది", key: "f", top: "#c62828", dhoti: "#c62828", shoes: "#8a5a2b", hair: ["Hair_Long"], hc: "#151010", crown: "band", sash: "#f9a825", saree: 1 },
  duryodhana: { te: "దుర్యోధనుడు", key: "m", top: "bare", dhoti: "#4a148c", shoes: "#3e2723", hair: ["Hair_Buzzed"], hc: "#151010", crown: "tall", sash: "#b71c1c", weapon: "gada" },
  karna: { te: "కర్ణుడు", key: "m", top: GOLD, dhoti: "#bf360c", shoes: "#3e2723", hair: ["Hair_SimpleParted"], hc: "#151010", crown: "tall", sash: "#ffd54f", weapon: "bow" },
  shakuni: { te: "శకుని", key: "m", top: "#37474f", dhoti: "#263238", shoes: "#212121", hair: ["Hair_Buzzed", "Hair_Beard"], hc: "#3a2a20", crown: "band", sash: "#6a1b9a" },
  drona: { te: "ద్రోణుడు", key: "m", top: "#f4efe2", dhoti: "#ff8f00", shoes: "#6d4c41", hair: ["Hair_SimpleParted", "Hair_Beard"], hc: "#bdbdbd", crown: "none", sash: "#ff8f00", weapon: "bow" },
  dushasana: { te: "దుశ్శాసనుడు", key: "m", top: "bare", dhoti: "#263238", shoes: "#212121", hair: ["Hair_Buzzed"], hc: "#151010", crown: "band", sash: "#b71c1c", weapon: "gada" },
};
const BODY = {}, CLIPS = {};
const SHIRT = /^(spine_0\d|clavicle_|upperarm_|lowerarm_)/, PANTS = /^(pelvis|thigh_|calf_|root)/, SHOES = /^(foot_|ball_)/;
function regions(mesh) {
  const g = mesh.geometry; if (g.getAttribute("cw")) return;
  const si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), n = si.count, A = new Float32Array(n * 3), bones = mesh.skeleton.bones;
  const cls = bones.map(b => SHIRT.test(b.name) ? 0 : PANTS.test(b.name) ? 1 : SHOES.test(b.name) ? 2 : -1);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k), c = cls[si.getComponent(i, k)]; if (w && c >= 0) A[i * 3 + c] += w; }
  g.setAttribute("cw", new THREE.BufferAttribute(A, 3));
}
function bodyMat(src, L) {
  const m = new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.7, metalness: 0 });
  const top = L.top === "bare" ? (L.skin || SKIN) : L.top;
  const U = { uShirt: { value: new THREE.Color(top) }, uPants: { value: new THREE.Color(L.dhoti) }, uShoes: { value: new THREE.Color(L.shoes) }, uSkin: { value: new THREE.Color(L.skin || SKIN) }, uBare: { value: L.top === "bare" ? 1 : 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 cw; varying vec3 vCw;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCw = cw;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCw; uniform vec3 uShirt,uPants,uShoes,uSkin; uniform float uBare;")
      .replace("#include <map_fragment>", `#include <map_fragment>
{ float lm = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11)); float det = 0.85 + 0.3*clamp(lm*1.6,0.,1.);
  float ws = smoothstep(0.35,0.65,vCw.x), wp = smoothstep(0.35,0.65,vCw.y), wf = smoothstep(0.35,0.65,vCw.z);
  float sk = 1.0 - max(max(ws,wp),wf); diffuseColor.rgb = mix(diffuseColor.rgb, uSkin*(0.8+0.4*lm), sk*0.75);
  diffuseColor.rgb = mix(diffuseColor.rgb, uShirt*(uBare>0.5?(0.8+0.4*lm):det), ws);
  diffuseColor.rgb = mix(diffuseColor.rgb, uPants*det, wp*(1.0-ws));
  diffuseColor.rgb = mix(diffuseColor.rgb, uShoes*(0.9+0.2*lm), wf); }`);
  };
  m.customProgramCacheKey = () => "mmrig3d";
  return m;
}
let ready = null;
export function init() {
  if (ready) return ready;
  ready = Promise.all(["body_m.glb", "body_f.glb", "anims.glb", "scene_anims.glb"].map(load)).then(r => {
    let MP = 0.9167; r[2].scene.traverse(o => { if (o.name === "pelvis") MP = o.position.length(); });
    const all = r[2].animations.concat(r[3].animations);
    [["m", r[0]], ["f", r[1]]].forEach(([key, g]) => {
      let pel = null; g.scene.traverse(o => { if (o.name === "pelvis" && o.isBone) pel = o; if (o.isSkinnedMesh) { o.frustumCulled = false; if (/Superhero|Retopology/.test(o.name) || /Superhero/.test(o.material.name)) regions(o); } });
      g.scene.updateMatrixWorld(true);
      const k = pel ? pel.position.length() / MP : 1; CLIPS[key] = {};
      all.forEach(c => { const cc = c.clone(); cc.tracks = cc.tracks.filter(t => t.name !== "root.position");
        cc.tracks.forEach(t => { if (t.name === "pelvis.position") for (let i = 0; i < t.values.length; i++) t.values[i] *= k; }); CLIPS[key][c.name] = cc; });
      BODY[key] = { g, h: new THREE.Box3().setFromObject(g.scene).max.y };
    });
    return true;
  });
  return ready;
}
const metal = c => new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: 0.3 });
const cloth = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide });
function attach(bones, name, mesh, pos, rot) { const b = bones[name]; if (!b) return; const s = 1 / b.getWorldScale(new THREE.Vector3()).x; mesh.scale.multiplyScalar(s); if (pos) mesh.position.set(pos[0] * s, pos[1] * s, pos[2] * s); if (rot) mesh.rotation.set(...rot); mesh.castShadow = true; b.add(mesh); }
// bone-local "up" for Head is +Y in these rigs; measured offsets in metres (world scale)
function costume(bones, L, h) {
  const gold = metal(GOLD);
  if (L.crown === "tall") { const c = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.098, 0.06, 20, 1, true), gold); c.add(base);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 16), gold); top.position.y = 0.11; c.add(top);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: "#d50000", metalness: 0.3, roughness: 0.2 })); gem.position.set(0, 0.0, 0.1); c.add(gem);
    attach(bones, "Head", c, [0, 0.2, 0.0]); }
  else if (L.crown === "band") attach(bones, "Head", new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.012, 8, 24), gold), [0, 0.135, 0.01], [Math.PI / 2, 0, 0]);
  attach(bones, "neck_01", new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 24), gold), [0, 0.02, 0.02], [Math.PI / 2 + 0.35, 0, 0]);
  ["upperarm_l", "upperarm_r"].forEach(b => attach(bones, b, new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 18), gold), [0, 0.12, 0], [Math.PI / 2, 0, 0]));
  ["hand_l", "hand_r"].forEach(b => attach(bones, b, new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 16), gold), [0, -0.02, 0], [Math.PI / 2, 0, 0]));
  if (L.sash) { const sg = new THREE.TorusGeometry(0.2, 0.028, 6, 32); sg.rotateX(Math.PI / 2); sg.scale(1, 1, 0.68);
    attach(bones, "spine_03", new THREE.Mesh(sg, cloth(L.sash)), [0, -0.02, 0.01], [0, 0, 0.85]); }
  if (L.saree) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.62, 20, 1, true), cloth(L.dhoti)); attach(bones, "pelvis", p, [0, -0.28, 0], [Math.PI, 0, 0]); }
  else { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 18, 1, true), cloth(L.dhoti)); attach(bones, "pelvis", d, [0, -0.05, 0], [Math.PI, 0, 0]);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.016, 6, 24), gold); attach(bones, "pelvis", belt, [0, 0.05, 0], [Math.PI / 2, 0, 0]); }
  if (L.weapon === "gada") { const w = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 8), gold); sh.position.y = -0.3; w.add(sh);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), gold); hd.position.y = -0.68; w.add(hd); attach(bones, "hand_r", w, [0, 0.06, 0.02]); }
  if (L.weapon === "bow") { const m = 0.375 * Math.PI, bg = new THREE.TorusGeometry(0.5, 0.013, 6, 32, Math.PI * 0.75); bg.rotateZ(-m + Math.PI / 2); bg.translate(0, -0.4, 0);
    attach(bones, "spine_02", new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: "#6d3b1a", roughness: 0.6 })), [0, 0.15, -0.17], [0, 0, 0.7]); }
}
// Mouth for lip sync: the bodies have no jaw bone / morph targets, so a small mouth (dark opening + lips) is fitted on the
// face surface below the eyes (measured from the mesh in its rest pose) and parented to the Head bone; open(0..1) scales it.
function mouth(root, bones, L, fsign) {
  let eyes = null, body = null; root.traverse(n => { if (n.isMesh && n.name === "Eyes") eyes = n; if (n.isSkinnedMesh && n.geometry.getAttribute("cw")) body = n; });
  if (!eyes || !body || !bones.Head) return null;
  const v = new THREE.Vector3(), pts = m => { const P = [], n = m.geometry.getAttribute("position").count; for (let i = 0; i < n; i++) { (m.getVertexPosition ? m.getVertexPosition(i, v) : v.fromBufferAttribute(m.geometry.attributes.position, i)); P.push(m.localToWorld(v.clone())); } return P; };
  const E = pts(eyes); let cx = 0, ey = 0, ez = -1e9; E.forEach(p => { cx += p.x; ey += p.y; ez = Math.max(ez, p.z * fsign); }); cx /= E.length; ey /= E.length;
  const eyeW = E.reduce((a, p) => Math.max(a, Math.abs(p.x - cx)), 0);           // half distance between the eyes' outer edges
  const B = pts(body), my = ey - eyeW * 1.45;                                     // mouth height below the eye line (face proportion)
  let fz = -1e9; B.forEach(p => { if (Math.abs(p.x - cx) < eyeW * 0.25 && Math.abs(p.y - my) < eyeW * 0.12) fz = Math.max(fz, p.z * fsign); });
  if (fz < -1e8) fz = ez - eyeW * 0.2;
  const wp = new THREE.Vector3(cx, my, (fz + eyeW * 0.03) * fsign), H = bones.Head, g = new THREE.Group();
  const s = 1 / H.getWorldScale(new THREE.Vector3()).x, mw = eyeW * 0.42;
  const lipC = new THREE.Color(L.skin || SKIN).multiplyScalar(0.62); lipC.r = Math.min(1, lipC.r * 1.18);
  const lips = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: lipC, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: "#2a0707", polygonOffset: true, polygonOffsetFactor: -4 }));
  const teeth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.35), new THREE.MeshBasicMaterial({ color: "#efe9dc", polygonOffset: true, polygonOffsetFactor: -6 }));
  hole.position.z = mw * 0.02; teeth.position.set(0, mw * 0.34, mw * 0.03); hole.add(teeth); g.add(lips); g.add(hole);
  H.add(g); H.updateMatrixWorld(true); g.position.copy(H.worldToLocal(wp.clone()));
  const qH = H.getWorldQuaternion(new THREE.Quaternion()), qF = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), fsign > 0 ? 0 : Math.PI);
  g.quaternion.copy(qH.invert().multiply(qF)); g.scale.setScalar(s);
  const set = (o, k) => { const op = Math.max(0, Math.min(1, o)); lips.scale.set(mw * (1 - 0.18 * op * k), mw * (0.2 + 0.42 * op), 1);
    hole.scale.set(mw * (0.86 - 0.22 * op * k) + 1e-4, mw * (0.035 + 0.5 * op) + 1e-4, 1); teeth.visible = op > 0.25; teeth.scale.set(1, 1 / Math.max(0.3, 0.035 + 0.5 * op) * 0.18, 1); };
  set(0, 0); return { g, set, wp };
}
/* actor(id, {x, z, yaw}) -> { root, play(t, clip, {once}), pose(t), headOf(), talk(t0, t1, env?, hz?), open(t), mouth } */
export function actor(id, o = {}) {
  const L = CAST3D[id] || CAST3D.yudhishthira, B = BODY[L.key], root = skClone(B.g.scene), bones = {};
  root.traverse(n => { if (n.isBone) bones[n.name] = n;
    if (n.isSkinnedMesh) { n.frustumCulled = false; n.castShadow = true;
      if (n.geometry.getAttribute("cw")) n.material = bodyMat(n.material, L);
      else if (/^Hair_/.test(n.name)) { n.visible = L.hair.indexOf(n.name) >= 0; n.material = n.material.clone(); n.material.color.set(L.hc); } }
    if (n.isMesh && /^Hair_/.test(n.name)) n.visible = L.hair.indexOf(n.name) >= 0; });
  root.updateMatrixWorld(true);
  const fa = bones.foot_l.getWorldPosition(new THREE.Vector3()), ba = bones.ball_l.getWorldPosition(new THREE.Vector3());
  const MO = mouth(root, bones, L, ba.z - fa.z >= 0 ? 1 : -1);   // measured before the actor is parented (root space)
  const holder = new THREE.Group(), inner = new THREE.Group(); inner.add(root); holder.add(inner); inner.rotation.y = ba.z - fa.z >= 0 ? 0 : Math.PI;
  if (L.big) holder.scale.setScalar(L.big);
  holder.position.set(o.x || 0, 0, o.z || 0); holder.rotation.y = o.yaw || 0;
  costume(bones, L, B.h);
  const mixer = new THREE.AnimationMixer(root), acts = {};
  const A = { id, te: L.te, L, holder, bones, tl: [{ t: -99, c: "Idle_Loop", once: false }], talks: [], seed: (id.length * 1.37) % 2,
    act(name) { if (!acts[name]) { const c = CLIPS[L.key][name] || CLIPS[L.key].Idle_Loop; acts[name] = mixer.clipAction(c); acts[name].play(); acts[name].setEffectiveWeight(0); } return acts[name]; },
    play(t, c, op = {}) { this.tl.push({ t, c, once: !!op.once }); this.tl.sort((a, b) => a.t - b.t); this.act(c); return this; },
    talk(t0, t1, env, hz) { this.talks.push([t0, t1, env || null, hz || 50]); },
    // mouth opening 0..1 at time t: amplitude envelope of the line's voice (sampled, lightly smoothed); 0 when silent
    open(t) { for (const [a, b, env, hz] of this.talks) if (t >= a && t < b) {
        if (!env) return 0.35 + 0.35 * Math.sin(t * 17);
        const x = (t - a) * hz, i = Math.floor(x), f = x - i, e = k => env[Math.max(0, Math.min(env.length - 1, k))] || 0;
        const v = (e(i - 1) * 0.25 + e(i) * (1 - f) + e(i + 1) * f + e(i + 2) * 0.25) / 1.5; return Math.max(0, Math.min(1, (v - 0.1) / 0.55)); }
      return 0; },
    mouth: MO,
    pose(t) {
      let i = 0; while (i + 1 < this.tl.length && this.tl[i + 1].t <= t) i++;
      const cur = this.tl[i], prev = this.tl[i - 1], FADE = 0.35, w = prev ? Math.min(1, (t - cur.t) / FADE) : 1;
      Object.values(acts).forEach(a => a.setEffectiveWeight(0));
      const set = (e, wt) => { const a = this.act(e.c), d = a.getClip().duration, lt = e.t < -50 ? t + this.seed : t - e.t;
        a.enabled = true; a.setEffectiveTimeScale(1); a.setEffectiveWeight(wt); a.time = e.once ? Math.min(lt, d - 1e-3) : ((lt % d) + d) % d; };
      if (prev && w < 1) set(prev, 1 - w); set(cur, w);
      mixer.update(0);
      // speaking: small head nods + jaw-like bob of the head on top of the clip (bones only rotate)
      const sp = this.talks.find(([a, b]) => t >= a && t < b), op = sp ? this.open(t) : 0;
      if (sp && bones.Head) { const u = t - sp[0]; bones.Head.rotateX(-0.07 * op + Math.sin(u * 2.4) * 0.035); bones.Head.rotateY(Math.sin(u * 1.3 + this.seed) * 0.05); bones.Head.rotateZ(Math.sin(u * 0.9) * 0.02); }
      if (MO) MO.set(op, Math.floor(t * 6 + this.seed * 3) % 3 === 0 ? 1 : 0.2);
      holder.updateMatrixWorld(true);
    },
    headOf(v = new THREE.Vector3()) { return bones.Head.getWorldPosition(v); },
    chestOf(v = new THREE.Vector3()) { return (bones.spine_03 || bones.pelvis).getWorldPosition(v); },
  };
  A.act("Idle_Loop");
  return A;
}
// The palace set: marble floor, two rows of pillars, steps, a throne, red carpet, warm hanging lamps
export function palace(scene, place) {
  const day = place !== "ayodhya";
  scene.background = new THREE.Color(day ? "#f3c98a" : "#bfe0f2"); scene.fog = new THREE.Fog(scene.background, 16, 40);
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x6b4a2a, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.6); sun.position.set(-4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const x = cv.getContext("2d");
  x.fillStyle = "#efe6d6"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#c9b48e"; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(120,100,70,${(i % 7) * 0.008})`; x.fillRect((i * 97) % 256, (i * 53) % 256, 2, 2); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 14); tex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 16), new THREE.MeshStandardMaterial({ color: "#a31515", roughness: 0.95 }));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.005, 1); carpet.receiveShadow = true; scene.add(carpet);
  const stone = new THREE.MeshStandardMaterial({ color: day ? "#e9d3a8" : "#f1ece2", roughness: 0.6 }), goldM = metal(GOLD);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5, 20), stone); col.position.y = 2.5; g.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.9), goldM); cap.position.y = 5.1; g.add(cap);
    const bs = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 0.85), stone); bs.position.y = 0.15; g.add(bs);
    g.position.set(sx * 4.2, 0, 4 - i * 2.6); g.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; } }); scene.add(g); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 0.4), stone); back.position.set(0, 3, -10.5); back.receiveShadow = true; scene.add(back);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.18, 10, 40, Math.PI), goldM); arch.position.set(0, 3.2, -10.2); scene.add(arch);
  for (let s = 0; s < 3; s++) { const st = new THREE.Mesh(new THREE.BoxGeometry(5 - s * 0.8, 0.18, 1.2 - s * 0.25), stone); st.position.set(0, 0.09 + s * 0.18, -8.6 - s * 0.2); st.receiveShadow = st.castShadow = true; scene.add(st); }
  const th = new THREE.Group(), seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.9), goldM); seat.position.y = 0.8; th.add(seat);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 0.18), goldM); bk.position.set(0, 1.6, -0.4); th.add(bk);
  const cush = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.75), cloth("#8e0000")); cush.position.y = 1.1; th.add(cush);
  th.position.set(0, 0.54, -9.2); th.traverse(n => { if (n.isMesh) n.castShadow = true; }); scene.add(th);
  for (const sx of [-2.5, 2.5]) { const l = new THREE.PointLight(0xffb74d, 6, 7); l.position.set(sx, 3.2, -1); scene.add(l);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffe0a0" })); bulb.position.copy(l.position); scene.add(bulb); }
  return { sun };
}
export { THREE };
window.MMRIG3D = { CAST3D, init, actor, palace, THREE };
