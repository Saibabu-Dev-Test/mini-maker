/* Mini Maker Studio - VFX: GPU particle effects (instanced billboards animated in the vertex shader as a pure function of
   time, so scrubbing and the final render match), lightning, energy beams and blasts, shields, portals, shockwaves,
   debris, light flashes. Each effect is an object (type 'vfx') you can move, rotate, scale, key, parent or put on a path. */
import ST from './app.js';
const THREE = ST.THREE, el = ST.el;

/* ---------- sprite textures (made on a canvas, no image files) ---------- */
const TEX = {};
function canvasTex(name, size, draw) {
  if (TEX[name]) return TEX[name];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return TEX[name] = t;
}
function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const sprite = {
  soft: () => canvasTex('soft', 128, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }),
  spark: () => canvasTex('spark', 64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.15, 'rgba(255,255,255,0.9)'); r.addColorStop(0.4, 'rgba(255,255,255,0.15)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }),
  puff: () => canvasTex('puff', 256, (g, s) => {
    const R = rnd(7); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { const x = s / 2 + (R() - 0.5) * s * 0.45, y = s / 2 + (R() - 0.5) * s * 0.45, rr = s * (0.12 + R() * 0.2); const r = g.createRadialGradient(x, y, 0, x, y, rr); r.addColorStop(0, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s / 2); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, s, s);
  }),
  flame: () => canvasTex('flame', 128, (g, s) => { const R = rnd(3); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = s / 2 + (R() - 0.5) * s * 0.3, y = s * (0.35 + R() * 0.35), rr = s * (0.1 + R() * 0.18); const r = g.createRadialGradient(x, y, 0, x, y, rr); r.addColorStop(0, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); } }),
  snow: () => canvasTex('snow', 64, (g, s) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.22, 0, 7); g.fill(); const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0.4, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }),
  runes: () => canvasTex('runes', 512, (g, s) => {
    const c = s / 2, R = rnd(11); g.strokeStyle = 'rgba(255,200,90,1)'; g.lineCap = 'round';
    [[0.47, 5], [0.43, 2.5], [0.3, 2], [0.26, 4], [0.12, 2]].forEach(([r, w]) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, s * r, 0, 7); g.stroke(); });
    g.lineWidth = 2.5; for (let i = 0; i < 2; i++) { g.beginPath(); for (let k = 0; k <= 4; k++) { const a = (k * 2 * 2 * Math.PI) / 4 + i * Math.PI / 4; g.lineTo(c + Math.cos(a) * s * 0.3, c + Math.sin(a) * s * 0.3); } g.stroke(); }
    g.save(); g.translate(c, c); for (let i = 0; i < 36; i++) { g.rotate(Math.PI * 2 / 36); g.beginPath(); const x = s * 0.35; for (let k = 0; k < 3; k++) { g.moveTo(x + (R() - 0.5) * 14, (R() - 0.5) * 14); g.lineTo(x + (R() - 0.5) * 14, (R() - 0.5) * 14); } g.stroke(); } g.restore();
  })
};

/* ---------- particle layer (instanced billboards) ---------- */
const PVS = `
attribute vec4 aSeed; attribute vec4 aSeed2; attribute vec3 aOrigin;
uniform float uT, uCycle, uLife, uLifeVar, uBurst, uBurstSpread, uSpeed, uSpeedVar, uSpread, uDrag, uTurb, uTurbF, uSize0, uSize1, uStretch, uSpin, uRadial, uFadeIn, uGrow, uH, uCount, uTan, uFloor;
uniform vec3 uDir, uGrav, uShape; uniform float uShapeKind;
varying float vLife; varying vec2 vUv; varying float vSeed;
vec3 hash3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
vec3 turb(vec3 p, float t){ return vec3(sin(p.y*1.7+t*1.3+p.z), sin(p.z*1.9+t*1.1+p.x*1.3), sin(p.x*1.5+t*1.7+p.y)) ; }
void main(){
  float life = uLife * (1.0 + (aSeed.y - 0.5) * 2.0 * uLifeVar);
  float age;
  if (uBurst > 0.5) { age = uT - aSeed.x * uBurstSpread; }
  else { float birth = aSeed.x * uCycle; age = uT - birth; if (age >= 0.0) age = mod(age, uCycle); }
  float alive = step(0.0, age) * step(age, life);
  float f = clamp(age / life, 0.0, 1.0);
  // emission point
  vec3 o = aOrigin; float a1 = aSeed.z * 6.2831853; float u = aSeed2.x * 2.0 - 1.0; float rr = sqrt(1.0 - u*u);
  vec3 sph = vec3(rr*cos(a1), u, rr*sin(a1));
  vec3 off = vec3(0.0);
  if (uShapeKind < 0.5) off = vec3(0.0);
  else if (uShapeKind < 1.5) off = sph * uShape.x * pow(aSeed2.y, 0.333);
  else if (uShapeKind < 2.5) { float r = uShape.x * sqrt(aSeed2.y); off = vec3(cos(a1)*r, 0.0, sin(a1)*r); }
  else if (uShapeKind < 3.5) off = (vec3(aSeed2.y, aSeed2.z, aSeed2.w) - 0.5) * uShape;
  else if (uShapeKind < 4.5) { off = vec3(cos(a1), sin(a1), 0.0) * uShape.x; }
  else off = vec3(0.0, 0.0, -aSeed2.y * uShape.z);
  o += off;
  // velocity: cone around uDir, or radial from the centre
  vec3 d = normalize(uDir + 1e-5); vec3 t1 = normalize(abs(d.y) < 0.99 ? cross(d, vec3(0.0,1.0,0.0)) : cross(d, vec3(1.0,0.0,0.0))); vec3 t2 = cross(d, t1);
  float ca = mix(1.0, cos(uSpread), aSeed2.z); float sa = sqrt(max(0.0, 1.0 - ca*ca)); float ph = aSeed2.w * 6.2831853;
  vec3 dir = normalize(d*ca + (t1*cos(ph) + t2*sin(ph))*sa);
  if (uRadial > 0.5) dir = normalize(length(off) > 1e-4 ? off : sph);
  if (uTan > 0.0) dir = normalize(mix(dir, normalize(vec3(-off.y, off.x, 0.0) + 1e-5), uTan));
  float sp = uSpeed * (1.0 + (aSeed.w - 0.5) * 2.0 * uSpeedVar);
  vec3 v0 = dir * sp;
  float k = max(uDrag, 1e-3); float dd = (1.0 - exp(-k*age)) / k;
  vec3 p = o + v0 * dd + 0.5 * uGrav * age * age + turb(o * uTurbF + aSeed.xyz * 10.0, age) * uTurb * age;
  if (uFloor > -1e4) p.y = max(p.y, uFloor);
  vec3 vel = v0 * exp(-k*age) + uGrav * age;
  float size = mix(uSize0, uSize1, pow(f, uGrow)) * (0.6 + 0.8 * aSeed2.x) * alive;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec2 c = position.xy;
  float ang = aSeed.z * 6.28 + uSpin * age;
  vec2 cr = vec2(c.x*cos(ang) - c.y*sin(ang), c.x*sin(ang) + c.y*cos(ang));
  if (uStretch > 0.0) {
    vec3 vv = (modelViewMatrix * vec4(vel, 0.0)).xyz; vec2 sv = vv.xy; float L = length(sv);
    vec2 ax = L > 1e-4 ? sv / L : vec2(0.0, 1.0); vec2 px = vec2(-ax.y, ax.x);
    cr = px * c.x + ax * c.y * (1.0 + L * uStretch);
  }
  mv.xy += cr * size;
  gl_Position = projectionMatrix * mv;
  vLife = f; vUv = position.xy + 0.5; vSeed = aSeed.y;
}`;
const PFS = `
uniform sampler2D uTex; uniform vec3 uC0, uC1, uC2; uniform float uAlpha, uFadeIn, uAdd, uHot;
varying float vLife; varying vec2 vUv; varying float vSeed;
void main(){
  vec4 tx = texture2D(uTex, vUv);
  vec3 col = vLife < 0.5 ? mix(uC0, uC1, vLife * 2.0) : mix(uC1, uC2, (vLife - 0.5) * 2.0);
  float a = tx.a * uAlpha * smoothstep(0.0, uFadeIn, vLife) * (1.0 - smoothstep(0.6, 1.0, vLife));
  if (a < 0.003) discard;
  col *= tx.rgb * (1.0 + uHot * (1.0 - vLife));
  gl_FragColor = uAdd > 0.5 ? vec4(col * a, a) : vec4(col * a, a);
}`;
const PDEF = { count: 300, cycle: 2, life: 1.5, lifeVar: 0.3, burst: 0, burstSpread: 0.05, speed: 1, speedVar: 0.3, spread: 0.4, dir: [0, 1, 0], grav: [0, 0, 0], drag: 0.5, turb: 0, turbF: 1, size0: 0.1, size1: 0.3, grow: 1, stretch: 0, spin: 0, radial: 0, tan: 0, shape: 'point', shapeSize: [0.1, 0.1, 0.1], c0: '#ffffff', c1: '#ffaa33', c2: '#331100', alpha: 1, fadeIn: 0.05, add: 1, hot: 0, tex: 'soft', floor: -1e5 };
const SHAPES = { point: 0, sphere: 1, disc: 2, box: 3, ring: 4, line: 5 };
function particles(p, seed) {
  p = Object.assign({}, PDEF, p); const n = Math.max(1, Math.round(p.count));
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = n;
  const R = rnd(seed * 9973 + 17), s1 = new Float32Array(n * 4), s2 = new Float32Array(n * 4), org = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { s1[i * 4] = (i + R() * 0.5) / n; for (let k = 1; k < 4; k++) s1[i * 4 + k] = R(); for (let k = 0; k < 4; k++) s2[i * 4 + k] = R(); if (p.burst) s1[i * 4] = R(); }
  if (p.origins) { const o = p.origins(n, s1); org.set(o); }
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s1, 4)); g.setAttribute('aSeed2', new THREE.InstancedBufferAttribute(s2, 4)); g.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(org, 3));
  const U = {
    uT: { value: 0 }, uCycle: { value: p.cycle }, uLife: { value: p.life }, uLifeVar: { value: p.lifeVar }, uBurst: { value: p.burst ? 1 : 0 }, uBurstSpread: { value: p.burstSpread }, uSpeed: { value: p.speed }, uSpeedVar: { value: p.speedVar }, uSpread: { value: p.spread },
    uDir: { value: new THREE.Vector3(...p.dir) }, uGrav: { value: new THREE.Vector3(...p.grav) }, uDrag: { value: p.drag }, uTurb: { value: p.turb }, uTurbF: { value: p.turbF }, uSize0: { value: p.size0 }, uSize1: { value: p.size1 }, uGrow: { value: p.grow }, uStretch: { value: p.stretch }, uSpin: { value: p.spin },
    uRadial: { value: p.radial }, uTan: { value: p.tan }, uShapeKind: { value: SHAPES[p.shape] || 0 }, uShape: { value: new THREE.Vector3(...p.shapeSize) }, uFadeIn: { value: p.fadeIn }, uH: { value: 1080 }, uCount: { value: n }, uFloor: { value: p.floor },
    uTex: { value: sprite[p.tex]() }, uC0: { value: new THREE.Color(p.c0) }, uC1: { value: new THREE.Color(p.c1) }, uC2: { value: new THREE.Color(p.c2) }, uAlpha: { value: p.alpha }, uAdd: { value: p.add }, uHot: { value: p.hot }
  };
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: p.add ? THREE.AdditiveBlending : THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide });
  if (p.add) { m.blending = THREE.AdditiveBlending; }
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = p.add ? 20 : 15;
  const gw = new THREE.Vector3(...p.grav);
  mesh.onBeforeRender = () => { // gravity is world-down even when the effect is rotated
    const q = new THREE.Quaternion(); mesh.getWorldQuaternion(q); const sc = new THREE.Vector3(); mesh.getWorldScale(sc);
    U.uGrav.value.copy(gw).applyQuaternion(q.invert()).divideScalar(Math.max(1e-4, (sc.x + sc.y + sc.z) / 3));
  };
  mesh.userData.update = lt => { U.uT.value = lt; };
  return mesh;
}

/* ---------- other layers ---------- */
function light(color, fn) { const L = new THREE.PointLight(color, 0, 0, 2); L.userData.update = lt => { L.intensity = Math.max(0, fn(lt)); }; return L; }
function ringWave(o) { // expanding shock ring on the ground
  const m = new THREE.ShaderMaterial({ uniforms: { uF: { value: 0 }, uC: { value: new THREE.Color(o.color) }, uI: { value: o.int || 2 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform float uF; uniform vec3 uC; uniform float uI; varying vec2 vUv; void main(){ float r = length(vUv-0.5)*2.0; float w = 0.06 + 0.25*uF; float band = smoothstep(1.0-w, 1.0-w*0.5, r) * (1.0 - smoothstep(0.98, 1.0, r)); float a = band * (1.0-uF) * uI; gl_FragColor = vec4(uC*a, a); }' });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m); mesh.position.y = 0.03; mesh.raycast = () => {}; mesh.renderOrder = 18;
  mesh.userData.update = lt => { const f = Math.min(1, Math.max(0, (lt - (o.delay || 0)) / o.dur)); mesh.visible = lt >= (o.delay || 0) && f < 1; const e = 1 - Math.pow(1 - f, 3); mesh.scale.setScalar(Math.max(0.001, o.r * e)); m.uniforms.uF.value = f; };
  return mesh;
}
function glowSphere(o) { // fireball core / energy ball / flash
  const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(o.color) }, uI: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform vec3 uC; uniform float uI; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(normalize(vN), vV)), 1.5); vec3 c = mix(uC, vec3(1.0), f*f) * (f*1.5+0.2) * uI; gl_FragColor = vec4(c, 1.0); }' });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m); mesh.raycast = () => {}; mesh.renderOrder = 19;
  mesh.userData.update = lt => { const r = o.radius(lt); mesh.visible = r > 1e-3; mesh.scale.setScalar(Math.max(1e-3, r)); m.uniforms.uI.value = o.int ? o.int(lt) : 1; if (o.pos) mesh.position.copy(o.pos(lt)); };
  return mesh;
}
function beam(o) { // energy beam along -Z
  const len = o.len, m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(o.color) }, uL: { value: 1 }, uI: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uT, uL, uI; uniform vec3 uC; varying vec2 vUv; varying vec3 vN; varying vec3 vV; float h(float x){ return fract(sin(x)*43758.5); } float n(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.0),f*f*(3.0-2.0*f)); } void main(){ float along = vUv.y; if (1.0-along > uL) discard; float edge = pow(abs(dot(normalize(vN), vV)), 2.0); float flick = 0.75 + 0.25*n(along*40.0 - uT*30.0) + 0.15*n(vUv.x*12.0 + uT*20.0); vec3 c = mix(uC, vec3(1.0), edge*0.8) * (0.3 + edge*2.5) * flick * uI; gl_FragColor = vec4(c, 1.0); }' });
  const g = new THREE.CylinderGeometry(1, 1, len, 24, 1, true); g.translate(0, -len / 2, 0); g.rotateX(-Math.PI / 2); // starts at 0, goes to -Z
  const outer = new THREE.Mesh(g, m); outer.raycast = () => {};
  const core = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); core.raycast = () => {};
  const grp = new THREE.Group(); grp.add(outer, core); grp.renderOrder = 19;
  grp.userData.update = lt => { const on = Math.min(1, lt / 0.15), off = o.dur ? 1 - Math.min(1, Math.max(0, (lt - o.dur) / 0.3)) : 1; const w = o.width * (0.85 + 0.15 * Math.sin(lt * 40)) * off;
    grp.visible = lt >= 0 && off > 0; m.uniforms.uT.value = lt; m.uniforms.uL.value = on; m.uniforms.uI.value = off;
    outer.scale.set(w, w, on); core.scale.set(w * 0.28, w * 0.28, on); };
  return grp;
}
function lightning(o) { // branching bolts that re-strike several times a second
  const g = new THREE.BufferGeometry(), m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(o.color) }, uI: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aNext; attribute float aSide; attribute float aW; varying float vS; void main(){ vec4 a = modelViewMatrix*vec4(position,1.0); vec4 b = modelViewMatrix*vec4(aNext,1.0); vec2 d = normalize(b.xy - a.xy + 1e-6); vec2 p = vec2(-d.y, d.x); a.xy += p * aSide * aW; vS = aSide; gl_Position = projectionMatrix*a; }',
    fragmentShader: 'uniform vec3 uC; uniform float uI; varying float vS; void main(){ float c = 1.0 - abs(vS); float core = smoothstep(0.55, 1.0, c); vec3 col = (uC * c * c + vec3(1.0) * core * 2.0) * uI; gl_FragColor = vec4(col, c); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = 21; let last = -1;
  function build(seed) {
    const R = rnd(seed), pos = [], nxt = [], side = [], wid = [], idx = [];
    const bolt = (a, b, w, depth) => {
      let pts = [a, b];
      for (let it = 0; it < 6; it++) { const np = []; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], mid = p.clone().lerp(q, 0.5), L = p.distanceTo(q); mid.add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(L * 0.45)); np.push(p, mid); } np.push(pts[pts.length - 1]); pts = np; }
      const base = pos.length / 3;
      pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], pp = i === pts.length - 1 ? p.clone().add(p.clone().sub(pts[i - 1])) : q; const ww = w * (1 - i / pts.length * 0.6); [-1, 1].forEach(s => { pos.push(p.x, p.y, p.z); nxt.push(pp.x, pp.y, pp.z); side.push(s); wid.push(ww); }); });
      for (let i = 0; i < pts.length - 1; i++) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      if (depth < 2) for (let i = 4; i < pts.length - 4; i += 6) if (R() < 0.35) { const s = pts[i], e = s.clone().add(b.clone().sub(a).multiplyScalar(0.25 + R() * 0.2)).add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(a.distanceTo(b) * 0.3)); bolt(s, e, w * 0.5, depth + 1); }
    };
    for (let b = 0; b < (o.bolts || 1); b++) { const a = new THREE.Vector3((R() - 0.5) * o.spread, 0, (R() - 0.5) * o.spread), e = new THREE.Vector3(...o.to).add(new THREE.Vector3((R() - 0.5) * o.spread, 0, (R() - 0.5) * o.spread)); bolt(a, e, o.width, 0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aNext', new THREE.Float32BufferAttribute(nxt, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('aW', new THREE.Float32BufferAttribute(wid, 1)); g.setIndex(idx);
  }
  mesh.userData.update = lt => { const k = Math.floor(lt * (o.rate || 8)); const ph = lt * (o.rate || 8) - k; mesh.visible = lt >= 0 && (!o.dur || lt < o.dur); if (k !== last) { last = k; build(o.seed * 131 + k * 7 + 1); } m.uniforms.uI.value = (1.3 - ph) * (0.6 + 0.4 * rnd(k + 5)()); };
  return mesh;
}
function shield(o) {
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(o.color) }, uI: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT, uI; uniform vec3 uC; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float hex(vec2 p){ p.x *= 1.1547; p.y += mod(floor(p.x), 2.0)*0.5; p = abs(mod(p, 1.0) - 0.5); return abs(max(p.x*1.5 + p.y, p.y*2.0) - 1.0); }
      void main(){ vec3 n = normalize(vP); vec2 uv = vec2(atan(n.z, n.x)*3.0, asin(n.y)*3.0); float h = smoothstep(0.0, 0.08, hex(uv*2.0));
        float fr = pow(1.0 - abs(dot(normalize(vN), vV)), 2.5);
        float hitT = mod(uT, 1.6); vec3 hp = normalize(vec3(0.6, 0.3, 0.75)); float d = acos(clamp(dot(n, hp), -1.0, 1.0)); float ring = smoothstep(0.12, 0.0, abs(d - hitT*1.8)) * (1.0 - hitT/1.6);
        float a = (fr*1.6 + (1.0-h)*0.35*(0.5+fr) + ring*1.5) * uI * (0.85 + 0.15*sin(uT*9.0));
        gl_FragColor = vec4(uC*a + vec3(1.0)*ring*0.6*uI, a); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), m); mesh.raycast = () => {}; mesh.renderOrder = 17;
  mesh.userData.update = lt => { const on = Math.min(1, Math.max(0, lt / 0.35)), off = o.dur ? 1 - Math.min(1, Math.max(0, (lt - o.dur) / 0.4)) : 1; mesh.visible = lt >= 0 && off > 0; const s = o.r * (0.6 + 0.4 * (1 - Math.pow(1 - on, 3))); mesh.scale.setScalar(s); m.uniforms.uT.value = lt; m.uniforms.uI.value = on * off; };
  return mesh;
}
function runeDisc(o) {
  const m = new THREE.MeshBasicMaterial({ map: sprite.runes(), color: new THREE.Color(o.color).multiplyScalar(o.int || 3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.raycast = () => {}; mesh.renderOrder = 18;
  mesh.userData.update = lt => { const on = Math.min(1, Math.max(0, lt / 0.8)), off = o.dur ? 1 - Math.min(1, Math.max(0, (lt - o.dur) / 0.5)) : 1; mesh.visible = lt >= 0 && off > 0; mesh.scale.setScalar(Math.max(1e-3, o.r * (1 - Math.pow(1 - on, 3)) * off)); mesh.rotation.z = lt * (o.spin || 0.8); };
  return mesh;
}
function debris(o) { // rock chunks thrown out, falling and bouncing on the ground (simulated deterministically)
  const n = o.count, mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: o.color || '#3b3530', roughness: 0.9, flatShading: true }), n);
  mesh.castShadow = true; mesh.raycast = () => {}; mesh.frustumCulled = false;
  const R = rnd(o.seed * 31 + 5), P = []; for (let i = 0; i < n; i++) { const a = R() * 6.283, up = 0.4 + R() * 0.9, sp = o.speed * (0.4 + R()); P.push({ v: new THREE.Vector3(Math.cos(a) * sp, up * sp, Math.sin(a) * sp), s: o.size * (0.3 + R()), r: new THREE.Vector3(R() * 9, R() * 9, R() * 9), w: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(14) }); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  mesh.userData.update = lt => {
    mesh.visible = lt >= 0;
    const ground = o.ground ?? 0, dt = 1 / 120;
    P.forEach((p, i) => {
      const pos = new THREE.Vector3(0, o.y0 || 0.2, 0), v = p.v.clone(); let t = 0, rest = false;
      const steps = Math.min(1200, Math.max(0, Math.floor(lt / dt)));
      for (let s = 0; s < steps && !rest; s++) { v.y -= 9.8 * dt; v.multiplyScalar(0.998); pos.addScaledVector(v, dt); if (pos.y < ground + p.s * 0.5) { pos.y = ground + p.s * 0.5; if (Math.abs(v.y) < 0.6) { v.set(0, 0, 0); rest = true; } else { v.y = -v.y * 0.35; v.x *= 0.6; v.z *= 0.6; } } t += dt; }
      const spinT = rest ? t : lt; e.set(p.r.x + p.w.x * spinT, p.r.y + p.w.y * spinT, p.r.z + p.w.z * spinT); q.setFromEuler(e);
      M.compose(pos, q, new THREE.Vector3(p.s, p.s, p.s)); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

/* ---------- presets: recipes of layers (times in seconds, sizes in metres before Scale) ---------- */
const PRESETS = {
  fire: { label: '🔥 Fire', loop: true, color: '#ff7a1a', color2: '#ffd36b', build: (d, s) => [
    particles({ count: 220 * d.density, cycle: 1.2, life: 1.1, speed: 1.3, spread: 0.25, shape: 'disc', shapeSize: [0.35, 0, 0], turb: 0.35, turbF: 2.2, drag: 1.2, grav: [0, 1.2, 0], size0: 0.55, size1: 0.12, grow: 0.7, c0: d.color2, c1: d.color, c2: '#3a0a00', alpha: 0.9, hot: 1.5, tex: 'flame', spin: 1 }, s),
    particles({ count: 60 * d.density, cycle: 2.5, life: 2.4, speed: 0.9, spread: 0.3, shape: 'disc', shapeSize: [0.3, 0, 0], drag: 0.6, grav: [0, 0.8, 0], turb: 0.4, size0: 0.5, size1: 1.4, c0: '#2a2622', c1: '#3a3430', c2: '#1b1918', alpha: 0.5, add: 0, tex: 'puff', fadeIn: 0.25 }, s + 1),
    particles({ count: 50 * d.density, cycle: 2, life: 1.6, speed: 2, spread: 0.35, shape: 'disc', shapeSize: [0.3, 0, 0], turb: 0.8, turbF: 3, drag: 0.5, size0: 0.03, size1: 0.01, c0: '#fff2b0', c1: '#ffae40', c2: '#ff4000', hot: 2, tex: 'spark', stretch: 0.15 }, s + 2),
    light(d.color, lt => d.intensity * 18 * (0.8 + 0.2 * Math.sin(lt * 23) * Math.sin(lt * 7.3)))] },
  smoke: { label: '💨 Smoke', loop: true, color: '#5b5753', color2: '#9a958f', build: (d, s) => [
    particles({ count: 90 * d.density, cycle: 4, life: 3.8, speed: 0.8, spread: 0.35, shape: 'disc', shapeSize: [0.4, 0, 0], drag: 0.4, grav: [0.15, 0.25, 0], turb: 0.3, turbF: 1, size0: 0.6, size1: 2.6, grow: 0.6, c0: d.color, c1: d.color2, c2: d.color2, alpha: 0.55 * d.intensity, add: 0, tex: 'puff', fadeIn: 0.15, spin: 0.3 }, s)] },
  explosion: { label: '💥 Explosion', loop: false, dur: 4, color: '#ff8a2a', color2: '#ffe08a', build: (d, s) => [
    glowSphere({ color: d.color2, radius: lt => lt < 0 ? 0 : 1.6 * Math.pow(Math.min(1, lt / 0.25), 0.5) * Math.max(0, 1 - lt / 0.55), int: lt => 3 * d.intensity }),
    particles({ count: 160 * d.density, burst: 1, burstSpread: 0.08, life: 1.6, lifeVar: 0.4, speed: 6, speedVar: 0.5, radial: 1, shape: 'sphere', shapeSize: [0.3, 0, 0], drag: 3.5, grav: [0, 1.5, 0], turb: 0.3, size0: 0.7, size1: 1.6, grow: 0.5, c0: '#ffe9b0', c1: d.color, c2: '#2a120a', hot: 1.0, alpha: 0.75, tex: 'flame', spin: 1.5 }, s),
    particles({ count: 120 * d.density, burst: 1, burstSpread: 0.3, life: 4, lifeVar: 0.3, speed: 3.5, radial: 1, shape: 'sphere', shapeSize: [0.5, 0, 0], drag: 1.6, grav: [0, 0.9, 0], turb: 0.35, size0: 0.9, size1: 3.2, grow: 0.5, c0: '#3a3028', c1: '#4a4540', c2: '#2a2826', alpha: 0.7, add: 0, tex: 'puff', fadeIn: 0.1, spin: 0.4 }, s + 1),
    particles({ count: 220 * d.density, burst: 1, burstSpread: 0.03, life: 1.4, lifeVar: 0.5, speed: 11, speedVar: 0.5, radial: 1, shape: 'sphere', shapeSize: [0.2, 0, 0], drag: 1, grav: [0, -9.8, 0], size0: 0.05, size1: 0.02, c0: '#fff8d0', c1: '#ffb040', c2: '#ff3000', hot: 3, tex: 'spark', stretch: 0.06, floor: 0.02 }, s + 2),
    debris({ count: Math.round(26 * d.density), speed: 7, size: 0.12, seed: s, y0: 0.3 }),
    ringWave({ color: d.color2, r: 7, dur: 0.7, int: 2.5 }),
    light(d.color, lt => lt < 0 ? 0 : d.intensity * 400 * Math.exp(-lt * 4))] },
  sparks: { label: '✨ Sparks', loop: true, color: '#ffb347', color2: '#fff1b8', build: (d, s) => [
    particles({ count: 200 * d.density, cycle: 1, life: 0.9, lifeVar: 0.5, speed: 5, speedVar: 0.5, spread: 0.8, drag: 0.6, grav: [0, -9.8, 0], size0: 0.035, size1: 0.015, c0: d.color2, c1: d.color, c2: '#ff3000', hot: 3, tex: 'spark', stretch: 0.08, floor: 0.01 }, s),
    light(d.color, lt => d.intensity * 12 * (0.6 + 0.4 * Math.abs(Math.sin(lt * 31))))] },
  debris: { label: '🪨 Debris burst', loop: false, dur: 3, color: '#4a423b', build: (d, s) => [debris({ count: Math.round(40 * d.density), speed: 6, size: 0.15, seed: s, color: d.color, y0: 0.3 }), particles({ count: 80 * d.density, burst: 1, burstSpread: 0.1, life: 2.5, speed: 3, radial: 1, shape: 'sphere', shapeSize: [0.3, 0, 0], drag: 1.5, grav: [0, 0.3, 0], size0: 0.4, size1: 1.6, c0: '#6b6157', c1: '#857a6e', c2: '#857a6e', alpha: 0.5, add: 0, tex: 'puff' }, s + 1)] },
  lightning: { label: '⚡ Lightning', loop: true, color: '#8fb8ff', build: (d, s) => [lightning({ color: d.color, to: [0, -4, 0], width: 0.05, spread: 0.6, bolts: 2, rate: 9, seed: s }), light(d.color, lt => d.intensity * 120 * (0.4 + 0.6 * rnd(Math.floor(lt * 9) + 3)()))] },
  beam: { label: '🔆 Energy beam', loop: true, color: '#3fd2ff', build: (d, s) => [beam({ color: d.color, len: 8 * d.length, width: 0.12 }),
    particles({ count: 120 * d.density, cycle: 0.6, life: 0.5, speed: 3, spread: 1.4, dir: [0, 0, 1], shape: 'point', drag: 2, size0: 0.05, size1: 0.01, c0: '#ffffff', c1: d.color, c2: d.color, hot: 2, tex: 'spark', stretch: 0.1, origins: n => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 2] = -8 * d.length; return a; } }, s),
    glowSphere({ color: d.color, radius: () => 0.28, int: lt => 2 + Math.sin(lt * 50) * 0.4 }), light(d.color, () => d.intensity * 30)] },
  blast: { label: '☄️ Energy blast', loop: false, dur: 2, color: '#ff4fd8', build: (d, s) => {
    const sp = 9, pos = lt => new THREE.Vector3(0, 0, -sp * Math.max(0, lt)); const L = light(d.color, lt => lt < 0 || lt > 1.2 ? 0 : d.intensity * 40); const up = L.userData.update; L.userData.update = lt => { up(lt); L.position.copy(pos(Math.min(lt, 1.2))); };
    return [glowSphere({ color: d.color, radius: lt => lt < 0 || lt > 1.2 ? 0 : 0.3, int: () => 3, pos: lt => pos(lt) }),
      particles({ count: 260 * d.density, cycle: 1.2, life: 0.45, speed: 0.4, spread: 3, size0: 0.25, size1: 0.02, c0: '#ffffff', c1: d.color, c2: d.color, hot: 1.5, tex: 'soft', burst: 0, origins: (n, s1) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 2] = -sp * s1[i * 4] * 1.2; return a; } }, s),
      particles({ count: 120 * d.density, burst: 1, burstSpread: 0.02, life: 0.7, speed: 6, radial: 1, shape: 'sphere', shapeSize: [0.2, 0, 0], drag: 2, size0: 0.08, size1: 0.02, c0: '#ffffff', c1: d.color, c2: d.color, hot: 3, tex: 'spark', stretch: 0.08, origins: n => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 2] = -sp * 1.2; return a; } }, s + 1), L].map((x, i) => { if (i === 2) { const u = x.userData.update; x.userData.update = lt => u(lt - 1.2); } return x; }); } },
  shield: { label: '🛡 Shield', loop: true, color: '#55b6ff', build: (d, s) => [shield({ color: d.color, r: 1.4 * d.length }), light(d.color, () => d.intensity * 10)] },
  portal: { label: '🌀 Portal (rings)', loop: true, color: '#ff9a2a', color2: '#ffd36b', build: (d, s) => [
    runeDisc({ color: d.color, r: 1.5, spin: 0.6, int: 2.5 }), (() => { const r = runeDisc({ color: d.color2, r: 1.15, spin: -1.1, int: 1.8 }); return r; })(),
    particles({ count: 900 * d.density, cycle: 0.8, life: 0.75, lifeVar: 0.4, speed: 3.2, speedVar: 0.3, shape: 'ring', shapeSize: [1.55, 0, 0], tan: 1, spread: 0.05, dir: [0, 0, 1], drag: 0.8, grav: [0, -3, 0], size0: 0.04, size1: 0.015, c0: '#fff3c0', c1: d.color, c2: '#ff3a00', hot: 3, tex: 'spark', stretch: 0.12 }, s),
    particles({ count: 200 * d.density, cycle: 1.5, life: 1.4, speed: 0.2, shape: 'ring', shapeSize: [1.5, 0, 0], grav: [0, -2.5, 0], drag: 0.2, size0: 0.03, size1: 0.01, c0: '#fff3c0', c1: d.color, c2: '#ff2a00', hot: 2, tex: 'spark', stretch: 0.15 }, s + 1),
    light(d.color, lt => d.intensity * 40 * Math.min(1, lt / 0.8))] },
  trail: { label: '💫 Magic trail', loop: true, color: '#b48bff', color2: '#7ff0ff', build: (d, s) => [
    particles({ count: 500 * d.density, cycle: 2, life: 1.2, speed: 0.15, spread: 3, drag: 1, turb: 0.25, turbF: 3, size0: 0.12, size1: 0.01, c0: '#ffffff', c1: d.color, c2: d.color2, hot: 1.5, tex: 'soft', origins: (n, s1) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = s1[i * 4] * 2; a[i * 3] = Math.sin(t * 3.1) * 1.6; a[i * 3 + 1] = 1 + Math.sin(t * 5.3) * 0.4; a[i * 3 + 2] = Math.cos(t * 2.3) * 1.6; } return a; } }, s),
    particles({ count: 150 * d.density, cycle: 2, life: 1.5, speed: 0.4, spread: 3, grav: [0, -0.6, 0], size0: 0.04, size1: 0.01, c0: '#ffffff', c1: d.color2, c2: d.color, hot: 2, tex: 'spark', origins: (n, s1) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = s1[i * 4] * 2; a[i * 3] = Math.sin(t * 3.1) * 1.6; a[i * 3 + 1] = 1 + Math.sin(t * 5.3) * 0.4; a[i * 3 + 2] = Math.cos(t * 2.3) * 1.6; } return a; } }, s + 1)] },
  dust: { label: '🌫 Dust', loop: true, color: '#b8a890', build: (d, s) => [particles({ count: 120 * d.density, cycle: 5, life: 5, speed: 0.4, spread: 1.4, dir: [1, 0.2, 0], shape: 'box', shapeSize: [6, 0.3, 6], drag: 0.3, turb: 0.2, size0: 0.8, size1: 2.4, c0: d.color, c1: d.color, c2: d.color, alpha: 0.25 * d.intensity, add: 0, tex: 'puff', fadeIn: 0.3, spin: 0.15 }, s)] },
  rain: { label: '🌧 Rain', loop: true, color: '#aebfd6', build: (d, s) => [particles({ count: 2500 * d.density, cycle: 0.8, life: 0.8, speed: 12, speedVar: 0.1, spread: 0.05, dir: [0.1, -1, 0], shape: 'box', shapeSize: [16, 0.5, 16], drag: 0.01, size0: 0.012, size1: 0.012, c0: d.color, c1: d.color, c2: d.color, alpha: 0.5 * d.intensity, tex: 'soft', stretch: 0.7, origins: n => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 1] = 9; return a; } }, s)] },
  snow: { label: '❄️ Snow', loop: true, color: '#ffffff', build: (d, s) => [particles({ count: 1600 * d.density, cycle: 8, life: 8, speed: 1.1, speedVar: 0.2, spread: 0.2, dir: [0, -1, 0], shape: 'box', shapeSize: [16, 0.5, 16], drag: 0.01, turb: 0.25, turbF: 0.8, size0: 0.04, size1: 0.04, c0: d.color, c1: d.color, c2: d.color, alpha: 0.9 * d.intensity, add: 0, tex: 'snow', fadeIn: 0.05, origins: n => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 1] = 9; return a; } }, s)] },
  shockwave: { label: '◎ Shockwave', loop: false, dur: 2, color: '#bfe8ff', build: (d, s) => [ringWave({ color: d.color, r: 9 * d.length, dur: 0.9, int: 3 }), ringWave({ color: '#ffffff', r: 5 * d.length, dur: 0.6, int: 2, delay: 0.05 }),
    particles({ count: 260 * d.density, burst: 1, burstSpread: 0.05, life: 1.6, speed: 9 * d.length, radial: 1, shape: 'ring', shapeSize: [0.4, 0, 0], drag: 2.2, grav: [0, 0.3, 0], size0: 0.3, size1: 1.4, c0: '#9b8f80', c1: '#a09486', c2: '#a09486', alpha: 0.45, add: 0, tex: 'puff', origins: n => new Float32Array(n * 3) }, s),
    light(d.color, lt => lt < 0 ? 0 : d.intensity * 150 * Math.exp(-lt * 6))].map(x => { if (x.isMesh && x.material && x.material.uniforms && x.material.uniforms.uShapeKind) { x.rotation.x = Math.PI / 2; } return x; }) },
  aura: { label: '🔥 Power aura', loop: true, color: '#58e1ff', color2: '#ffffff', build: (d, s) => [
    particles({ count: 400 * d.density, cycle: 0.9, life: 0.8, speed: 1.8, spread: 0.2, shape: 'disc', shapeSize: [0.45, 0, 0], drag: 1, grav: [0, 1.5, 0], turb: 0.5, turbF: 3, size0: 0.22, size1: 0.02, c0: d.color2, c1: d.color, c2: d.color, hot: 1.5, tex: 'flame', stretch: 0.25 }, s),
    particles({ count: 80 * d.density, cycle: 1.4, life: 1.2, speed: 2.5, spread: 0.3, shape: 'disc', shapeSize: [0.5, 0, 0], drag: 0.6, size0: 0.03, size1: 0.01, c0: '#ffffff', c1: d.color, c2: d.color, hot: 3, tex: 'spark', stretch: 0.2 }, s + 1), light(d.color, lt => d.intensity * 15 * (0.85 + 0.15 * Math.sin(lt * 17)))] }
};
ST.vfxPresets = PRESETS;
const VDEF = { preset: 'fire', start: 0, dur: 0, loop: true, color: '', color2: '', intensity: 1, density: 1, length: 1, seed: 1 };
ST.types.vfx = {
  icon: '✦', label: 'Effect',
  iconOf: o => (PRESETS[o.userData.d.preset] || {}).label ? PRESETS[o.userData.d.preset].label.split(' ')[0] : '✦',
  create(d) {
    const P = PRESETS[d.preset] || PRESETS.fire; d = Object.assign({}, VDEF, { loop: P.loop, dur: P.dur || 0 }, d);
    const g = new THREE.Group(); g.userData.d = d;
    const dd = Object.assign({}, d, { color: d.color || P.color, color2: d.color2 || P.color2 || P.color });
    const layers = P.build(dd, d.seed * 10); layers.forEach(l => { g.add(l); }); g.userData.layers = layers;
    const ic = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffd24a, wireframe: true, toneMapped: false })); ic.userData.helper = true; g.add(ic);
    const px = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); px.userData.helper = true; px.userData.proxy = true; g.add(px);
    upd(g, ST.time); return g;
  },
  save(o) { return Object.assign({}, o.userData.d); }
};
function localT(d, t) { let lt = t - d.start; if (d.loop && d.dur > 0 && lt > 0) lt = lt % d.dur; return lt; }
function upd(o, t) { const d = o.userData.d, lt = localT(d, t); (o.userData.layers || []).forEach(l => { if (l.userData.update) l.userData.update(lt); if (!d.loop && d.dur && lt > d.dur + 2) l.visible = false; }); }
ST.onEval(t => { ST.objects().forEach(o => { if (o.userData.st.type === 'vfx') upd(o, t); }); });
ST.addItems.push(['Effects (VFX)', Object.keys(PRESETS).map(k => [PRESETS[k].label, () => { const o = ST.addObject('vfx', { preset: k, start: +ST.time.toFixed(2) }, { name: PRESETS[k].label.replace(/^\S+\s/, '') }); return o; }])]);

/* ---------- FX tab ---------- */
ST.addTab('fx', 'FX', function (p) {
  const b = ST.ui.sec(p, 'Add an effect at the playhead');
  const g = el('div', { class: 'grid' }); Object.keys(PRESETS).forEach(k => g.append(el('button', { class: 'b sm', text: PRESETS[k].label, onclick: () => { const t = ST.controls.target; const o = ST.addObject('vfx', { preset: k, start: +ST.time.toFixed(2) }, { name: PRESETS[k].label.replace(/^\S+\s/, '') }); o.position.set(t.x, k === 'beam' || k === 'blast' || k === 'portal' || k === 'shield' || k === 'lightning' ? 1.2 : 0, t.z); if (k === 'lightning') o.position.y = 5; ST.select(o); ST.commit('Add ' + k); ST.setTime(ST.time); ST.refresh(); } }))); b.append(g);
  b.append(el('p', { class: 'muted', text: 'Effects glow in the Rendered view and the final render (bloom). Beams and blasts fire along the effect\'s −Z: rotate it to aim. Put a blast on a path or key it to move it.' }));
  const o = ST.sel;
  if (o && o.userData.st.type === 'vfx') vfxProps(p, o);
  ST.emit('fxPanel', p);
}, 45);
function vfxProps(p, o) {
  const d = o.userData.d, P = PRESETS[d.preset], b = ST.ui.sec(p, 'Effect · ' + P.label), re = () => { const n = ST.replaceObj(o, 'vfx', d); };
  ST.ui.select(b, 'Type', Object.keys(PRESETS).map(k => [k, PRESETS[k].label]), () => d.preset, v => { d.preset = v; d.loop = PRESETS[v].loop; d.dur = PRESETS[v].dur || 0; d.color = ''; d.color2 = ''; re(); });
  ST.ui.num(b, 'Starts at (s)', () => d.start, v => { d.start = v; ST.setTime(ST.time); }, { step: 0.05 });
  ST.ui.check(b, 'Repeat', () => d.loop, v => { d.loop = v; if (v && !d.dur) d.dur = 3; ST.setTime(ST.time); ST.refresh(); });
  if (d.loop || PRESETS[d.preset].dur) ST.ui.num(b, d.loop ? 'Repeat every (s)' : 'Length (s)', () => d.dur, v => { d.dur = Math.max(0, v); ST.setTime(ST.time); }, { step: 0.1 });
  ST.ui.color(b, 'Colour', () => d.color || P.color, v => { d.color = v; re(); });
  if (P.color2) ST.ui.color(b, 'Colour 2', () => d.color2 || P.color2, v => { d.color2 = v; re(); });
  ST.ui.range(b, 'Brightness', () => d.intensity, v => { d.intensity = v; re(); }, { min: 0, max: 4, step: 0.05 });
  ST.ui.range(b, 'Amount', () => d.density, v => { d.density = v; re(); }, { min: 0.1, max: 4, step: 0.05 });
  if (['beam', 'shield', 'shockwave'].includes(d.preset)) ST.ui.range(b, 'Length / size', () => d.length, v => { d.length = v; re(); }, { min: 0.2, max: 5, step: 0.05 });
  ST.ui.num(b, 'Variation seed', () => d.seed, v => { d.seed = Math.max(1, Math.round(v)); re(); }, { step: 1 });
  ST.ui.btns(b, [['▶ Play from start', () => { ST.setTime(Math.max(0, d.start - 0.2)); if (!ST.playing) ST.togglePlay && ST.togglePlay(); }]]);
}
