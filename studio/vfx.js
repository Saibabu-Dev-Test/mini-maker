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

/* ---------- v73 blockbuster hero FX: hand / chest beams with charge-up, energy disc throw-and-return, sky lightning summon,
   suit-up armour reveal, jet trails + sonic boom, superhero landing, ground slam, giant energy explosion with heat haze,
   building destruction, speed dash, portal opening, glowing eyes, impact frames. Same rules as above: every layer is a pure
   function of the effect's local time; screen-space parts (camera shake, impact frames, flash, heat haze, dash blur) are
   collected into ST.heroPost each evaluation and drawn by the post chain in look.js, so the final render = the preview. ---------- */
const clamp01 = x => Math.max(0, Math.min(1, x));
const ease3 = x => 1 - Math.pow(1 - clamp01(x), 3);
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
function shifted(layer, dt) { const u = layer.userData.update; layer.userData.update = lt => { layer.visible = true; u(lt - dt); }; return layer; }
function gated(layer, from, to) { const u = layer.userData.update; layer.userData.update = lt => { layer.visible = true; if (u) u(lt); layer.visible = layer.visible && lt >= from && lt < to; }; return layer; }
function group(kids, upd) { const g = new THREE.Group(); kids.forEach(k => g.add(k)); g.userData.update = lt => { g.visible = true; kids.forEach(k => { k.visible = true; if (k.userData.update) k.userData.update(lt); }); if (upd) upd(lt, g); }; return g; }
function vring(o) { const r = ringWave(o); r.position.y = 0; const g = group([r]); g.rotation.x = Math.PI / 2; return g; }
// screen-space parts collected per evaluation
const POST = ST.heroPost = { shake: 0, flash: 0, impact: -1, istyle: 'flash', heat: [], dash: [] };
function postFx(fn) { const o = new THREE.Object3D(); o.userData.update = () => {}; o.userData.post = fn; return o; }
const shakeFx = (amp, decay, at) => postFx((lt, o, d) => { const x = lt - (at || 0); if (x >= 0 && x < 2.5) POST.shake += amp * (d.shake ?? 1) * Math.exp(-x * decay); });
const flashFx = (at, soft) => postFx((lt, o, d) => {
  const x = lt - (at || 0); if (x < 0) return;
  if (x < 0.5) POST.flash = Math.max(POST.flash, (soft ?? 0.5) * Math.exp(-x * 9));
  if (d.impact) { const f = Math.floor(x * ST.fps + 1e-3); if (f < (d.frames || 2) && POST.impact < 0) { POST.impact = f; POST.istyle = d.istyle || 'flash'; } }
});
const heatFx = (r, k, dur, at) => postFx((lt, o) => { const x = lt - (at || 0); if (x < 0 || x > dur || POST.heat.length >= 4) return; const sc = o.getWorldScale(new THREE.Vector3()); POST.heat.push({ p: o.getWorldPosition(new THREE.Vector3()), r: r * (sc.x + sc.y + sc.z) / 3 * (0.4 + 0.6 * ease3(x / 0.6)), k: k * (1 - x / dur) }); });
const dashFx = (dur, k) => postFx((lt, o, d) => { if (lt < 0 || lt > dur) return; const q = o.getWorldQuaternion(new THREE.Quaternion()); POST.dash.push({ p: o.getWorldPosition(new THREE.Vector3()), dir: new THREE.Vector3(0, 0, -1).applyQuaternion(q), k: k * d.intensity * Math.min(1, lt / 0.08, (dur - lt) / 0.15) }); });

/* ground crack decal: dark radial cracks + scorch (and optional glowing hot cracks) */
function crackTex(seed, glow) {
  return canvasTex('crack' + seed + (glow ? 'g' : ''), 512, (g, s) => {
    const R = rnd(seed * 77 + 3), c = s / 2;
    if (!glow) { const r = g.createRadialGradient(c, c, 0, c, c, c * 0.6); r.addColorStop(0, 'rgba(14,11,9,0.9)'); r.addColorStop(0.45, 'rgba(24,19,15,0.5)'); r.addColorStop(1, 'rgba(30,25,20,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }
    g.strokeStyle = glow ? '#ffffff' : 'rgba(6,5,4,1)'; g.lineCap = 'round'; g.lineJoin = 'round';
    const crack = (x, y, a, len, w, depth) => {
      let L = 0; g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
      while (L < len) {
        const st = 6 + R() * 10; a += (R() - 0.5) * 0.8; x += Math.cos(a) * st; y += Math.sin(a) * st; L += st; g.lineTo(x, y);
        if (depth < 2 && R() < 0.12) { g.stroke(); crack(x, y, a + (R() - 0.5) * 1.6, (len - L) * 0.6, w * 0.6, depth + 1); g.lineWidth = Math.max(1, w * (1 - L / len * 0.6)); g.beginPath(); g.moveTo(x, y); }
      }
      g.stroke();
    };
    for (let i = 0; i < 14; i++) crack(c + (R() - 0.5) * 16, c + (R() - 0.5) * 16, i / 14 * Math.PI * 2 + R() * 0.3, c * (0.5 + R() * 0.42), glow ? 4 : 6 + R() * 3, 0);
    g.lineWidth = 3; g.globalAlpha = 0.6;
    for (let i = 0; i < 3; i++) { const rr = c * (0.14 + i * 0.12); g.beginPath(); for (let a = 0; a < 6.3; a += 0.2) { const q = rr * (1 + (R() - 0.5) * 0.18); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } g.stroke(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in';
    const m = g.createRadialGradient(c, c, c * 0.55, c, c, c); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, s, s);
  });
}
function crackDecal(o) {
  const mk = (tex, add) => { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m); me.raycast = () => {}; me.position.y = 0.012; me.renderOrder = add ? 16 : 14; return me; };
  const dark = mk(crackTex(o.seed % 7, false), false), hot = o.glow ? mk(crackTex(o.seed % 7, true), true) : null;
  if (hot) hot.material.color.set(o.glow).multiplyScalar(4);
  const g = new THREE.Group(); g.add(dark); if (hot) g.add(hot);
  g.userData.update = lt => { const k = ease3(lt / 0.12), fade = o.dur ? 1 - clamp01((lt - o.dur) / 1.2) : 1; g.visible = lt >= 0 && fade > 0; g.scale.setScalar(Math.max(1e-3, o.r * (0.35 + 0.65 * k))); dark.material.opacity = fade; if (hot) hot.material.opacity = Math.exp(-lt * 1.4) * fade; };
  return g;
}
const dustRing = (d, s, o) => { const p = particles({ count: (o.count || 200) * d.density, burst: 1, burstSpread: 0.04, life: o.life || 1.8, speed: o.speed || 6, radial: 1, shape: 'ring', shapeSize: [0.35, 0, 0], drag: 2.4, grav: [0, 0.35, 0], size0: o.size0 || 0.3, size1: o.size1 || 1.5, c0: o.col || '#9b8f80', c1: o.col || '#a09486', c2: o.col || '#a09486', alpha: 0.5, add: 0, tex: 'puff', origins: n => new Float32Array(n * 3) }, s); p.rotation.x = Math.PI / 2; return p; };

/* chunks: concrete blocks falling and tumbling out of a box volume (deterministic, like debris) */
function chunks(o) {
  const n = o.count, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, 0.9), new THREE.MeshStandardMaterial({ color: o.color || '#8a8580', roughness: 0.95, flatShading: true }), n);
  mesh.castShadow = true; mesh.raycast = () => {}; mesh.frustumCulled = false;
  const R = rnd(o.seed * 17 + 9), P = [], [W, H, D] = o.vol;
  for (let i = 0; i < n; i++) { const p0 = new THREE.Vector3((R() - 0.5) * W, R() * H, (R() - 0.5) * D); const out = p0.clone().setY(0).normalize().multiplyScalar(o.speed * (0.3 + R())); P.push({ p0, v: new THREE.Vector3(out.x, (R() - 0.3) * o.speed * 0.5, out.z), s: o.size * (0.4 + R()), r: new THREE.Vector3(R() * 6, R() * 6, R() * 6), w: new THREE.Vector3((R() - 0.5) * 8, (R() - 0.5) * 8, (R() - 0.5) * 8), delay: (1 - p0.y / H) * 0.0 + R() * 0.25 }); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), dt = 1 / 120;
  mesh.userData.update = lt => {
    mesh.visible = lt >= 0;
    P.forEach((p, i) => {
      const pos = p.p0.clone(), v = p.v.clone(); let t = 0, rest = false; const T = Math.max(0, lt - p.delay), steps = Math.min(1000, Math.floor(T / dt));
      for (let k = 0; k < steps && !rest; k++) { v.y -= 9.8 * dt; pos.addScaledVector(v, dt); t += dt; if (pos.y < p.s * 0.35) { pos.y = p.s * 0.35; v.y = -v.y * 0.25; v.x *= 0.6; v.z *= 0.6; if (Math.abs(v.y) < 0.5) rest = true; } }
      const spin = rest ? t : T; e.set(p.r.x + p.w.x * spin, p.r.y + p.w.y * spin, p.r.z + p.w.z * spin); q.setFromEuler(e);
      M.compose(pos, q, new THREE.Vector3(p.s, p.s, p.s)); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

/* hand / chest beam: charge-up glow with particles pulled in, then the beam fires along −Z with a muzzle ring, impact sparks and heat at the far end */
function heroBeam(d, s, o) {
  const ch = o.charge, L = o.len * d.length, W = o.width, dur = o.dur, end = ch + dur;
  const core = glowSphere({ color: d.color, radius: lt => lt < 0 || lt > end + 0.25 ? 0 : (lt < ch ? 0.015 + o.core * ease3(lt / ch) : o.core * 1.3 * (lt > end ? 1 - (lt - end) / 0.25 : 1)) * (1 + 0.12 * Math.sin(lt * 60)), int: lt => (lt < ch ? 0.8 + 1.2 * lt / ch : 2) * d.intensity * (o.glow || 0.7) });
  const pull = gated(particles({ count: 160 * d.density, cycle: 0.35, life: 0.3, lifeVar: 0.3, speed: -1.7 * o.core / 0.1, speedVar: 0.3, radial: 1, shape: 'sphere', shapeSize: [0.55 * o.core / 0.1, 0, 0], drag: 0.4, size0: 0.025, size1: 0.008, c0: '#ffffff', c1: d.color, c2: d.color, hot: 2, tex: 'spark', stretch: 0.15 }, s), 0, ch);
  const bm = shifted(group([beam({ color: d.color, len: L, width: W, dur })]), ch); bm.rotation.y = Math.PI; // the beam layer grows along +Z; hero beams fire along −Z
  const muzzle = shifted(vring({ color: d.color2 || '#ffffff', r: W * 9, dur: 0.35, int: 3 }), ch);
  const hit = particles({ count: 140 * d.density, cycle: 0.5, life: 0.45, speed: 4, spread: 1.3, dir: [0, 0, 1], drag: 1.5, grav: [0, -9.8, 0], size0: 0.05, size1: 0.012, c0: '#ffffff', c1: d.color, c2: d.color, hot: 2.5, tex: 'spark', stretch: 0.1 }, s + 2);
  const endG = group([hit, glowSphere({ color: d.color, radius: lt => 0.25 + 0.06 * Math.sin(lt * 47), int: () => 2.5 * d.intensity }), light(d.color, () => d.intensity * 35), heatFx(1.6, 0.7, 99, 0)]);
  endG.position.z = -L; gated(shifted(endG, ch + 0.12), ch + 0.12, end);
  return [core, pull, bm, muzzle, endG, light(d.color, lt => lt < 0 ? 0 : lt < ch ? d.intensity * 8 * lt / ch : lt < end ? d.intensity * 22 : 0), shakeFx(0.18 * W / 0.07, 3, ch), flashFx(ch, 0.12)];
}
/* energy disc: a glowing disc thrown on a curved arc that comes back, ghost trail, sparks where it turns */
function discTex() { return canvasTex('edisc', 256, (g, s) => { const c = s / 2; g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = s * 0.06; g.beginPath(); g.arc(c, c, s * 0.42, 0, 7); g.stroke(); g.lineWidth = s * 0.025; g.beginPath(); g.arc(c, c, s * 0.3, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.beginPath(); g.arc(c, c, s * 0.36, a, a + 0.5); g.lineWidth = s * 0.05; g.stroke(); } const r = g.createRadialGradient(c, c, 0, c, c, s * 0.2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }); }
function energyDisc(d, s) {
  const D = 7 * d.length, T = 1.8, path = lt => { const u = clamp01(lt / T); return new THREE.Vector3(Math.sin(u * Math.PI * 2) * D * 0.22, Math.sin(u * Math.PI) * 0.5, -Math.sin(u * Math.PI) * D); };
  const mats = [], meshes = [];
  for (let i = 0; i < 9; i++) { const m = new THREE.MeshBasicMaterial({ map: discTex(), color: new THREE.Color(d.color).multiplyScalar(i ? 1.5 : 3.5), transparent: true, opacity: i ? 0.5 * (1 - i / 9) : 1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); const me = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), m); me.raycast = () => {}; me.renderOrder = 19; mats.push(m); meshes.push(me); }
  const g = new THREE.Group(); meshes.forEach(m => g.add(m));
  g.userData.update = lt => { g.visible = lt >= 0 && lt <= T; meshes.forEach((m, i) => { const t = lt - i * 0.03; m.visible = t >= 0; m.position.copy(path(t)); m.rotation.set(-1.25, 0, t * 26); }); };
  const L = light(d.color, lt => lt < 0 || lt > T ? 0 : d.intensity * 25); const lu = L.userData.update; L.userData.update = lt => { lu(lt); L.position.copy(path(lt)); };
  const turn = group([particles({ count: 120 * d.density, burst: 1, burstSpread: 0.02, life: 0.6, speed: 6, radial: 1, shape: 'sphere', shapeSize: [0.1, 0, 0], drag: 2, grav: [0, -6, 0], size0: 0.06, size1: 0.015, c0: '#ffffff', c1: d.color, c2: d.color, hot: 3, tex: 'spark', stretch: 0.08 }, s), vring({ color: d.color, r: 1.6, dur: 0.35, int: 3 })]);
  turn.position.copy(path(T / 2)); shifted(turn, T / 2);
  return [g, L, turn, shakeFx(0.15, 6, T / 2)];
}
/* suit-up: an armour shell over the target model, revealed from the chest outwards with a glowing nano edge */
function suitShell(d) {
  const g = new THREE.Group(); let builtFor = null, built = [], H = 1.8;
  const U = { uR: { value: 0 }, uC: { value: new THREE.Vector3() }, uEdge: { value: new THREE.Color(d.color2) }, uPush: { value: 0.012 } };
  const mat = new THREE.MeshStandardMaterial({ color: d.color, metalness: 0.85, roughness: 0.32 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uPush; varying vec3 vSW;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vec4 swp = modelMatrix * vec4(transformed, 1.0); swp.xyz += normalize(mat3(modelMatrix) * objectNormal) * uPush; vSW = swp.xyz; transformed = (inverse(modelMatrix) * swp).xyz;\n#include <project_vertex>');
    sh.fragmentShader = 'uniform float uR; uniform vec3 uC; uniform vec3 uEdge; varying vec3 vSW;\nfloat shh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n' +
      sh.fragmentShader.replace('void main() {', 'void main() {\n float sd = distance(vSW, uC) + (shh(floor(vSW * 38.0)) - 0.5) * 0.07; if (sd > uR) discard; float edgeK = 1.0 - smoothstep(0.0, 0.07, uR - sd); vec3 gq = abs(fract(vSW * 9.0) - 0.5); float panel = step(0.47, max(gq.x, max(gq.y, gq.z)));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uEdge * (edgeK * 6.0 + panel * 0.35);\n diffuseColor.rgb *= 1.0 - panel * 0.35;');
  };
  function build(t) {
    built.forEach(m => g.remove(m)); built = []; builtFor = t; if (!t) return;
    t.updateMatrixWorld(true); const b = new THREE.Box3(); t.traverse(m => { if (m.isMesh && m.visible && !m.userData.helper && !m.userData.proxy) { b.expandByObject(m); const sm = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, mat) : new THREE.Mesh(m.geometry, mat); if (m.isSkinnedMesh) { sm.bind(m.skeleton, m.bindMatrix); sm.bindMode = m.bindMode; } sm.matrixAutoUpdate = false; sm.frustumCulled = false; sm.raycast = () => {}; sm.castShadow = true; sm.userData.src = m; sm.onBeforeRender = () => { sm.matrixWorld.copy(m.matrixWorld); if (sm.isSkinnedMesh) sm.bindMatrixInverse.copy(m.bindMatrixInverse); }; built.push(sm); } });
    H = Math.max(0.3, b.isEmpty() ? 1.8 : b.max.y - b.min.y); built.forEach(m => g.add(m));
  }
  g.userData.update = lt => {
    const t = ST.byId(d.target || d.attach); if (t !== builtFor || (t && built.length && !built[0].userData.src.parent)) build(t);
    const T = 1.8 * d.length, k = smooth(lt / T), R = H * 0.95 * (d.reverse ? 1 - k : k);
    g.visible = !!t && lt >= 0 && R > 0.002; U.uR.value = R; built.forEach(m => { m.visible = !!m.userData.src.visible; });
    if (t) { const c = partWorld(t, 'chest'); U.uC.value.copy(c); }
  };
  return g;
}
/* glowing eyes: two hot points and anamorphic flare streaks */
function streakTex() { return canvasTex('streak', 256, (g, s) => { const r = g.createLinearGradient(0, 0, s, 0); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, s * 0.47, s, s * 0.06); const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.12); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }); }
function glowEyes(d) {
  const sep = 0.034 * d.length, L = [];
  [-1, 1].forEach(e => {
    const dot = glowSphere({ color: d.color, radius: lt => lt < 0 ? 0 : 0.008 * d.length * ease3(lt / 0.3) * (1 + 0.1 * Math.sin(lt * 33 + e)), int: () => 1.6 * d.intensity }); dot.position.x = e * sep; L.push(dot);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTex(), color: new THREE.Color(d.color).multiplyScalar(1.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.raycast = () => {}; sp.renderOrder = 22; sp.position.x = e * sep;
    sp.userData.update = lt => { sp.visible = lt >= 0; const k = ease3(lt / 0.3) * d.intensity; sp.scale.set(0.3 * k * (1 + 0.08 * Math.sin(lt * 21 + e)), 0.3 * k, 1); sp.material.opacity = Math.min(1, k) * 0.7; }; L.push(sp);
  });
  L.push(light(d.color, lt => lt < 0 ? 0 : d.intensity * 0.4 * ease3(lt / 0.3)));
  return L;
}
/* portal opening: a spark rim grows from a point, swirling inner vortex */
function vortex(d) {
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color(d.color) }, uB: { value: new THREE.Color(d.color2) }, uI: { value: d.intensity } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform float uT, uI; uniform vec3 uA, uB; varying vec2 vUv; void main(){ vec2 p = vUv*2.0-1.0; float r = length(p); if (r > 1.0) discard; float a = atan(p.y, p.x); float sw = sin(a*5.0 + r*14.0 - uT*5.0)*0.5+0.5; float sw2 = sin(a*3.0 - r*9.0 + uT*3.0)*0.5+0.5; vec3 c = mix(uB, uA, sw) * (0.35 + 0.65*sw2*r); float rim = smoothstep(0.75, 1.0, r); float al = (0.35 + rim*1.2) * (1.0 - smoothstep(0.96, 1.0, r)) * uI; gl_FragColor = vec4(c*al*1.6, al); }' });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.raycast = () => {}; me.renderOrder = 17; me.userData.update = lt => { m.uniforms.uT.value = lt; }; return me;
}

const HERO = {
  repulsor: { hero: 1, label: '✋ Hand blast beam', part: 'hand_l', loop: false, dur: 2.3, color: '#7fe3ff', color2: '#ffffff', build: (d, s) => heroBeam(d, s, { charge: 0.6, len: 9, width: 0.07, core: 0.1, dur: 1.3 }) },
  chestbeam: { hero: 1, label: '💠 Chest power beam', part: 'chest', loop: false, dur: 3, color: '#9fdcff', color2: '#ffffff', build: (d, s) => heroBeam(d, s, { charge: 0.9, len: 14, width: 0.15, core: 0.13, dur: 1.7, glow: 0.6 }) },
  disc: { hero: 1, label: '🥏 Energy disc throw', part: 'chest', loop: false, dur: 2.2, color: '#b07bff', build: energyDisc },
  skybolt: { hero: 1, label: '🌩 Sky lightning summon', part: 'root', impact: true, loop: false, dur: 3.6, color: '#9ec8ff', build: (d, s) => {
    const H = 14 * d.length, cloud = group([particles({ count: 160 * d.density, cycle: 6, life: 6, speed: 0.25, spread: 1.5, shape: 'disc', shapeSize: [5, 0, 0], drag: 0.2, turb: 0.25, size0: 2.2, size1: 3.6, c0: '#2b3040', c1: '#3a4158', c2: '#22252f', alpha: 0.75, add: 0, tex: 'puff' }, s)], (lt, g) => { g.rotation.y = lt * 0.5; g.visible = lt >= 0 && lt < 3.4; });
    cloud.position.y = H;
    const bolt = shifted(lightning({ color: d.color, to: [0, -(H - 1.75), 0], width: 0.1, spread: 0.4, bolts: 2, rate: 6, seed: s, dur: 2.4 }), 0.35); bolt.position.y = H;
    const crackle = gated(lightning({ color: d.color, to: [0, 1.9, 0], width: 0.022, spread: 0.9, bolts: 3, rate: 15, seed: s + 5 }), 0.35, 3.2);
    const sparks = gated(particles({ count: 220 * d.density, cycle: 0.8, life: 0.7, speed: 2.2, spread: 0.3, shape: 'disc', shapeSize: [0.45, 0, 0], grav: [0, 2, 0], drag: 0.8, turb: 0.6, turbF: 3, size0: 0.05, size1: 0.01, c0: '#ffffff', c1: d.color, c2: d.color, hot: 2.5, tex: 'spark', stretch: 0.15 }, s + 1), 0.35, 3.2);
    return [cloud, bolt, crackle, sparks, shifted(ringWave({ color: d.color, r: 6, dur: 0.6, int: 3 }), 0.35), light(d.color, lt => lt < 0.35 || lt > 2.75 ? 0 : d.intensity * 260 * (0.4 + 0.6 * rnd(Math.floor(lt * 6) + 3)())), shakeFx(0.7, 2.5, 0.35), flashFx(0.35, 0.55)];
  } },
  suitup: { hero: 1, label: '🦾 Suit-up armour reveal', part: 'chest', target: 1, loop: false, dur: 0, color: '#4b5866', color2: '#4fe8ff', build: (d, s) => [suitShell(d),
    gated(particles({ count: 200 * d.density, cycle: 0.5, life: 0.45, speed: 1.2, radial: 1, shape: 'sphere', shapeSize: [0.25, 0, 0], drag: 1, turb: 0.4, size0: 0.03, size1: 0.008, c0: '#ffffff', c1: d.color2, c2: d.color2, hot: 2, tex: 'spark' }, s), 0, 1.8 * d.length),
    light(d.color2, lt => lt < 0 || lt > 1.8 * d.length ? 0 : d.intensity * 14)] },
  jets: { hero: 1, label: '🚀 Flight jet trails + sonic boom', part: 'feet', loop: true, color: '#8fd8ff', color2: '#ffffff', build: (d, s) => {
    const B = d.boom ?? 1;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1.6, 40, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dff2ff'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); cone.raycast = () => {}; cone.position.z = 0.6;
    cone.userData.update = lt => { const x = lt - B; cone.visible = B > 0 && x >= 0 && x < 0.6; const k = ease3(x / 0.6); cone.scale.set(0.3 + 1.6 * k, 0.3 + 1.6 * k, 0.6 + 1.2 * k); cone.material.opacity = 0.12 * (1 - k) * (1 - k); };
    return [particles({ count: 320 * d.density, cycle: 0.25, life: 0.22, lifeVar: 0.3, speed: 9, speedVar: 0.2, spread: 0.07, dir: [0, 0, 1], shape: 'sphere', shapeSize: [0.06, 0, 0], drag: 0.5, size0: 0.09, size1: 0.02, c0: '#ffffff', c1: d.color, c2: '#3060ff', hot: 1, alpha: 0.7, tex: 'soft', stretch: 0.03 }, s),
      particles({ count: 120 * d.density, cycle: 1.4, life: 1.3, speed: 6, spread: 0.05, dir: [0, 0, 1], drag: 2.2, turb: 0.15, size0: 0.12, size1: 0.6, c0: d.color2, c1: '#dfe8f0', c2: '#dfe8f0', alpha: 0.35, add: 0, tex: 'puff' }, s + 1),
      particles({ count: 60 * d.density, cycle: 0.3, life: 0.15, speed: 28, spread: 0.02, dir: [0, 0, 1], shape: 'box', shapeSize: [3, 3, 1], drag: 0, size0: 0.015, size1: 0.01, c0: '#ffffff', c1: '#ffffff', c2: '#ffffff', alpha: 0.5, tex: 'spark', stretch: 0.03 }, s + 2),
      cone, shifted(vring({ color: '#ffffff', r: 2.4, dur: 0.5, int: 1.4 }), B), shifted(vring({ color: d.color, r: 1.6, dur: 0.4, int: 1.2, delay: 0.06 }), B),
      light(d.color, lt => d.intensity * 10 + (lt >= B && lt < B + 0.3 ? 40 * (1 - (lt - B) / 0.3) : 0)), shakeFx(0.5, 4, B), flashFx(B, 0.12)];
  } },
  landing: { hero: 1, label: '🦸 Superhero landing', part: '', impact: true, loop: false, dur: 0, color: '#bfe8ff', color2: '#9b8f80', build: (d, s) => [crackDecal({ r: 2.2 * d.length, seed: s }), dustRing(d, s, { col: d.color2, speed: 7 * d.length }), ringWave({ color: d.color, r: 5 * d.length, dur: 0.5, int: 2.5 }),
    debris({ count: Math.round(14 * d.density), speed: 4, size: 0.06, seed: s, y0: 0.1 }), light(d.color, lt => lt < 0 ? 0 : d.intensity * 60 * Math.exp(-lt * 7)), shakeFx(1.1, 3.5, 0), flashFx(0, 0.35)] },
  slam: { hero: 1, label: '👊 Ground slam', part: '', impact: true, loop: false, dur: 0, color: '#ff9a3c', color2: '#8f8478', build: (d, s) => [crackDecal({ r: 3.4 * d.length, seed: s + 3, glow: d.color }), dustRing(d, s, { col: d.color2, speed: 10 * d.length, count: 300, size1: 2.2 }),
    ringWave({ color: d.color, r: 9 * d.length, dur: 0.7, int: 3 }), ringWave({ color: '#ffffff', r: 5 * d.length, dur: 0.45, int: 2, delay: 0.04 }), debris({ count: Math.round(30 * d.density), speed: 6.5, size: 0.13, seed: s, y0: 0.15 }),
    particles({ count: 160 * d.density, burst: 1, burstSpread: 0.03, life: 0.9, speed: 9, speedVar: 0.5, radial: 1, shape: 'sphere', shapeSize: [0.3, 0, 0], drag: 1, grav: [0, -9.8, 0], size0: 0.05, size1: 0.015, c0: '#fff4c0', c1: d.color, c2: '#ff3000', hot: 3, tex: 'spark', stretch: 0.08, floor: 0.02 }, s + 4),
    light(d.color, lt => lt < 0 ? 0 : d.intensity * 160 * Math.exp(-lt * 5)), shakeFx(1.7, 2.6, 0), flashFx(0, 0.5), heatFx(2.2, 0.5, 1.2, 0)] },
  megablast: { hero: 1, label: '☢ Giant energy explosion', part: '', impact: true, loop: false, dur: 7, color: '#ff8a2a', color2: '#ffe08a', build: (d, s) => {
    const big = group(PRESETS.explosion.build(d, s)); big.scale.setScalar(2.6);
    const column = particles({ count: 140 * d.density, burst: 1, burstSpread: 0.4, life: 6, lifeVar: 0.2, speed: 7, spread: 0.25, shape: 'disc', shapeSize: [1.5, 0, 0], drag: 0.7, grav: [0, 0.8, 0], turb: 0.3, size0: 2, size1: 5.5, grow: 0.5, c0: '#ff9a40', c1: '#4a3a30', c2: '#2a2522', alpha: 0.65, add: 0, tex: 'puff' }, s + 7);
    const glow = glowSphere({ color: d.color2, radius: lt => lt < 0 ? 0 : 5.5 * Math.pow(Math.min(1, lt / 0.35), 0.5) * Math.max(0, 1 - lt / 1.1), int: () => 4 * d.intensity });
    return [big, column, glow, ringWave({ color: d.color2, r: 22 * d.length, dur: 1.4, int: 3 }), crackDecal({ r: 6, seed: s + 1, glow: d.color, dur: 5 }), light(d.color, lt => lt < 0 ? 0 : d.intensity * 1500 * Math.exp(-lt * 2.2)), heatFx(7, 1, 3.5, 0.05), shakeFx(2.4, 1.4, 0), flashFx(0, 0.85)];
  } },
  collapse: { hero: 1, label: '🏚 Building destruction', part: '', target: 1, impact: false, loop: false, dur: 0, color: '#8a8580', color2: '#b0a79a', build: (d, s) => [chunks({ count: Math.round(60 * d.density), vol: [4 * d.length, 9 * d.length, 4 * d.length], speed: 3, size: 0.55 * d.length, seed: s, color: d.color }),
    group([particles({ count: 260 * d.density, burst: 1, burstSpread: 1.2, life: 5, lifeVar: 0.3, speed: 3, radial: 1, shape: 'box', shapeSize: [4 * d.length, 6 * d.length, 4 * d.length], drag: 0.9, grav: [0, -0.4, 0], turb: 0.25, size0: 1.2, size1: 4, grow: 0.5, c0: d.color2, c1: '#9a9288', c2: '#8a847c', alpha: 0.55, add: 0, tex: 'puff', floor: 0.5 }, s + 1)], (lt, g) => { g.position.y = 3 * d.length; }),
    dustRing(d, s + 2, { col: d.color2, speed: 9, count: 320, size1: 3, life: 3 }), particles({ count: 120 * d.density, burst: 1, burstSpread: 0.6, life: 1, speed: 6, radial: 1, shape: 'box', shapeSize: [4, 8, 4], grav: [0, -9.8, 0], size0: 0.05, size1: 0.02, c0: '#ffe9a0', c1: '#ff9a40', c2: '#ff4000', hot: 3, tex: 'spark', stretch: 0.08, floor: 0.02 }, s + 3),
    shakeFx(1.3, 0.9, 0), flashFx(0, 0.15)] },
  dash: { hero: 1, label: '💨 Speed dash blur', part: 'center', loop: false, dur: 1.2, color: '#ffffff', build: (d, s) => [gated(particles({ count: 220 * d.density, cycle: 0.2, life: 0.14, speed: 30, spread: 0.02, dir: [0, 0, 1], shape: 'box', shapeSize: [1.6, 2, 2], size0: 0.02, size1: 0.012, c0: '#ffffff', c1: d.color, c2: d.color, alpha: 0.6, tex: 'spark', stretch: 0.035 }, s), 0, 1.2),
    gated(particles({ count: 90 * d.density, cycle: 0.6, life: 0.5, speed: 7, spread: 0.1, dir: [0, 0, 1], shape: 'sphere', shapeSize: [0.35, 0, 0], drag: 2.5, size0: 0.25, size1: 0.8, c0: '#d8dde5', c1: '#c8ccd4', c2: '#c8ccd4', alpha: 0.25, add: 0, tex: 'puff' }, s + 1), 0, 1.2), dashFx(1.2, 1)] },
  portalopen: { hero: 1, label: '🌀 Portal opening', part: '', loop: true, color: '#9b5cff', color2: '#2fd6ff', build: (d, s) => {
    const R = 1.6 * d.length, open = lt => ease3((lt - 0.15) / 0.9);
    const rim = group([particles({ count: 900 * d.density, cycle: 0.8, life: 0.7, lifeVar: 0.4, speed: 3, speedVar: 0.3, shape: 'ring', shapeSize: [1, 0, 0], tan: 1, spread: 0.05, dir: [0, 0, 1], drag: 0.8, grav: [0, -3, 0], size0: 0.04, size1: 0.015, c0: '#ffffff', c1: d.color2, c2: d.color, hot: 2.5, tex: 'spark', stretch: 0.12 }, s), vortex(d)], (lt, g) => { const k = open(lt); g.visible = lt >= 0 && k > 0.01; g.scale.setScalar(Math.max(1e-3, R * k)); });
    return [rim, shifted(vring({ color: d.color2, r: R * 2.2, dur: 0.6, int: 2.5 }), 0.15), shifted(particles({ count: 200 * d.density, burst: 1, burstSpread: 0.02, life: 0.8, speed: 5, radial: 1, shape: 'sphere', shapeSize: [0.05, 0, 0], drag: 1.5, size0: 0.05, size1: 0.01, c0: '#ffffff', c1: d.color2, c2: d.color, hot: 3, tex: 'spark', stretch: 0.1 }, s + 1), 0.1),
      light(d.color, lt => lt < 0 ? 0 : d.intensity * 45 * open(lt)), shakeFx(0.2, 4, 0.15)];
  } },
  eyes: { hero: 1, label: '👁 Glowing eyes', part: 'eyes', loop: true, color: '#ffcf4a', build: (d, s) => glowEyes(d) },
  impactframe: { hero: 1, label: '⚡ Impact frame', part: '', impact: true, loop: false, dur: 0.3, color: '#ffffff', build: (d, s) => [flashFx(0, 0.3), shakeFx(0.9, 6, 0)] }
};
Object.assign(PRESETS, HERO);

/* stick an effect to a character / model body part (bone world positions, so it follows the animation and any camera) */
const BONE_RX = { hand_r: /^(hand_r|hand\.r|righthand|mixamorig:?righthand|hand_right)$/i, hand_l: /^(hand_l|hand\.l|lefthand|mixamorig:?lefthand|hand_left)$/i, chest: /^(spine_03|chest|spine2|upperchest|mixamorig:?spine2)$/i, head: /^(head|mixamorig:?head)$/i, foot_l: /^(foot_l|foot\.l|leftfoot|mixamorig:?leftfoot)$/i, foot_r: /^(foot_r|foot\.r|rightfoot|mixamorig:?rightfoot)$/i };
function findBone(o, key) { const c = o.userData._bc = o.userData._bc || {}; if (c[key] && c[key].parent) return c[key]; let f = null; o.traverse(x => { if (!f && x.isBone && BONE_RX[key].test(x.name)) f = x; }); if (f) c[key] = f; return f; }
const PARTS = [['', '— not stuck (use its own place) —'], ['hand_r', 'Right hand'], ['hand_l', 'Left hand'], ['chest', 'Chest'], ['eyes', 'Eyes'], ['head', 'Head'], ['feet', 'Feet'], ['center', 'Body (middle)'], ['root', 'Body (ground)']];
function partWorld(o, part) {
  o.updateMatrixWorld(true);
  const q = o.getWorldQuaternion(new THREE.Quaternion()), sc = o.getWorldScale(new THREE.Vector3()), k = (sc.x + sc.y + sc.z) / 3;
  const loc = (x, y, z) => new THREE.Vector3(x, y, z).multiplyScalar(k).applyQuaternion(q), bp = n => { const b = findBone(o, n); return b ? b.getWorldPosition(new THREE.Vector3()) : null; };
  let box = null; const B = () => box || (box = (() => { const b = new THREE.Box3(); o.traverse(m => { if (m.isMesh && !m.userData.helper && !m.userData.proxy && m.visible) b.expandByObject(m); }); return b.isEmpty() ? new THREE.Box3(o.getWorldPosition(new THREE.Vector3()), o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.8, 0))) : b; })());
  const ctr = () => B().getCenter(new THREE.Vector3()), hgt = () => B().max.y - B().min.y;
  switch (part) {
    case 'hand_r': case 'hand_l': { const p = bp(part); return p ? p.add(loc(0, 0, 0.03)) : ctr(); }
    case 'chest': { const p = bp('chest'); return p ? p.add(loc(0, 0.05, 0.14)) : ctr().add(loc(0, hgt() * 0.2, 0.15)); }
    case 'head': { const p = bp('head'); return p ? p.add(loc(0, 0.1, 0)) : ctr().setY(B().max.y - hgt() * 0.08); }
    case 'eyes': { const p = bp('head'); return p ? p.add(loc(0, 0.075, 0.095)) : ctr().setY(B().max.y - hgt() * 0.07).add(loc(0, 0, 0.1)); }
    case 'feet': { const a = bp('foot_l'), b = bp('foot_r'); if (a && b) return a.add(b).multiplyScalar(0.5).add(loc(0, 0, -0.05)); return ctr().setY(B().min.y); }
    case 'center': return ctr();
    default: return o.getWorldPosition(new THREE.Vector3());
  }
}
ST.partWorld = partWorld;
// which way the character faces (level): feet → toes when the rig has toe bones, else the model's +Z
function forwardOf(o) {
  const f = findBone(o, 'foot_l'), b = f && f.children.find(x => x.isBone); let v = null;
  if (f && b) { v = b.getWorldPosition(new THREE.Vector3()).sub(f.getWorldPosition(new THREE.Vector3())); const f2 = findBone(o, 'foot_r'), b2 = f2 && f2.children.find(x => x.isBone); if (b2) v.add(b2.getWorldPosition(new THREE.Vector3()).sub(f2.getWorldPosition(new THREE.Vector3()))); v.y = 0; }
  if (!v || v.lengthSq() < 1e-6) { v = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())); v.y = 0; }
  return v.lengthSq() < 1e-8 ? new THREE.Vector3(0, 0, 1) : v.normalize();
}
ST.forwardOf = forwardOf;
function anchor(o) {
  const d = o.userData.d, piv = o.userData.pivot; if (!piv) return;
  const c = d.attach && d.part ? ST.byId(d.attach) : null;
  if (!c) { if (!piv.matrixAutoUpdate) { piv.matrixAutoUpdate = true; piv.position.set(0, 0, 0); piv.quaternion.identity(); piv.scale.set(1, 1, 1); piv.updateMatrix(); } return; }
  const p = partWorld(c, d.part), fw = forwardOf(c);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), fw).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((d.aimX || 0) * Math.PI / 180, (d.aimY || 0) * Math.PI / 180, 0, 'YXZ')));
  o.updateMatrixWorld(true); const sc = o.getWorldScale(new THREE.Vector3());
  const M = new THREE.Matrix4().compose(p, q, sc);
  piv.matrixAutoUpdate = false; piv.matrix.copy(o.matrixWorld).invert().multiply(M); piv.matrixWorldNeedsUpdate = true;
}

/* slow-motion time ramps: timeline time → scene time (speed dips to `speed` with eased in/out), used by every evaluation */
ST.ramps = [];
ST.sceneTime = function (t) {
  let lost = 0;
  (ST.ramps || []).forEach(r => {
    const a = r.at, b = r.at + Math.max(0.01, r.len), k = Math.max(0.02, Math.min(1, r.speed)), e = Math.min(Math.max(0, r.ease ?? 0.3), (b - a) / 2), x = Math.min(t, b);
    if (x <= a) return; const f = 1 - k;
    const inEnd = a + e, outStart = b - e;
    const part1 = e > 0 ? f * Math.pow(Math.min(x, inEnd) - a, 2) / (2 * e) : 0;
    const part2 = x > inEnd ? f * (Math.min(x, outStart) - inEnd) : 0;
    const part3 = x > outStart && e > 0 ? f * ((x - outStart) - Math.pow(x - outStart, 2) / (2 * e)) : 0;
    lost += part1 + part2 + part3;
  });
  return Math.max(0, t - lost);
};
ST.on('save', P => { P.ramps = JSON.parse(JSON.stringify(ST.ramps || [])); });
ST.on('load', P => { ST.ramps = (P.ramps || []).map(r => Object.assign({ at: 0, len: 1, speed: 0.25, ease: 0.3 }, r)); });

/* camera shake from hero effects (applied only while drawing, restored after) */
ST.heroCamShake = function (cam) {
  const s = Math.min(3, POST.shake); if (!cam || s < 1e-3 || (cam === ST.vcam && !ST.playing && !ST.rendering)) return null;
  const t = ST.evalT ?? ST.time, n = k => Math.sin(t * 41 + k * 1.7) * 0.55 + Math.sin(t * 77 + k * 4.1) * 0.3 + Math.sin(t * 13 + k) * 0.15;
  const p0 = cam.position.clone(), q0 = cam.quaternion.clone();
  cam.position.x += n(1) * 0.035 * s; cam.position.y += n(2) * 0.035 * s; cam.rotateZ(n(3) * 0.008 * s); cam.rotateX(n(4) * 0.006 * s); cam.updateMatrixWorld();
  return () => { cam.position.copy(p0); cam.quaternion.copy(q0); cam.updateMatrixWorld(); };
};

ST.vfxPresets = PRESETS;
const VDEF = { preset: 'fire', start: 0, dur: 0, loop: true, color: '', color2: '', intensity: 1, density: 1, length: 1, seed: 1, attach: '', part: '', aimX: 0, aimY: 0, shake: 1, impact: false, frames: 2, istyle: 'flash', target: '', reverse: false, boom: 1 };
ST.types.vfx = {
  icon: '✦', label: 'Effect',
  iconOf: o => (PRESETS[o.userData.d.preset] || {}).label ? PRESETS[o.userData.d.preset].label.split(' ')[0] : '✦',
  create(d) {
    const P = PRESETS[d.preset] || PRESETS.fire; d = Object.assign({}, VDEF, { loop: P.loop, dur: P.dur || 0, impact: !!P.impact }, d);
    const g = new THREE.Group(); g.userData.d = d;
    const dd = Object.assign({}, d, { color: d.color || P.color, color2: d.color2 || P.color2 || P.color });
    const piv = new THREE.Group(); g.add(piv); g.userData.pivot = piv;
    const layers = P.build(dd, d.seed * 10); layers.forEach(l => { piv.add(l); }); g.userData.layers = layers;
    const ic = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffd24a, wireframe: true, toneMapped: false })); ic.userData.helper = true; g.add(ic);
    const px = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); px.userData.helper = true; px.userData.proxy = true; g.add(px);
    upd(g, ST.time); return g;
  },
  save(o) { return Object.assign({}, o.userData.d); }
};
function localT(d, t) { let lt = t - d.start; if (d.loop && d.dur > 0 && lt > 0) lt = lt % d.dur; return lt; }
function upd(o, t) {
  const d = o.userData.d, lt = localT(d, t), hide = !d.loop && d.dur && lt > d.dur + 2;
  (o.userData.layers || []).forEach(l => { l.visible = true; if (l.userData.update) l.userData.update(lt); if (hide) l.visible = false; });
  if (o.visible && !hide && lt >= 0) (o.userData.layers || []).forEach(l => l.traverseVisible(c => { if (c.userData.post) c.userData.post(lt, c, d); }));
}
ST.onEval(t => { POST.shake = 0; POST.flash = 0; POST.impact = -1; POST.heat.length = 0; POST.dash.length = 0; ST.evalT = t; ST.objects().forEach(o => { if (o.userData.st.type === 'vfx') { anchor(o); upd(o, t); } }); });
ST.addItems.push(['Effects (VFX)', Object.keys(PRESETS).map(k => [PRESETS[k].label, () => { const o = ST.addObject('vfx', { preset: k, start: +ST.time.toFixed(2) }, { name: PRESETS[k].label.replace(/^\S+\s/, '') }); return o; }])]);

/* ---------- FX tab ---------- */
const addFx = ST.addFx = k => { const t = ST.controls.target, P = PRESETS[k], sel = ST.sel && ST.sel.userData.st && ST.sel.userData.st.type !== 'vfx' ? ST.sel : null;
    const data = { preset: k, start: +ST.time.toFixed(2) };
    if (P.hero && sel && (P.part || P.target)) { if (P.part) { data.attach = sel.userData.st.id; data.part = P.part; } if (P.target) data.target = sel.userData.st.id; }
    const o = ST.addObject('vfx', data, { name: P.label.replace(/^\S+\s/, '') });
    if (sel && P.hero && !P.part) { const w = sel.getWorldPosition(new THREE.Vector3()); o.position.set(w.x, 0, w.z); }
    else o.position.set(t.x, k === 'beam' || k === 'blast' || k === 'portal' || k === 'shield' || k === 'lightning' || k === 'portalopen' || k === 'disc' ? 1.2 : 0, t.z);
    if (k === 'lightning') o.position.y = 5;
    ST.select(o); ST.commit('Add ' + k); ST.setTime(ST.time); ST.refresh();
    if (P.hero && (P.part || P.target) && !sel) ST.toast('Tip: select a character first and the effect sticks to its ' + (PARTS.find(x => x[0] === P.part) || ['', 'body'])[1].toLowerCase() + '.', 3500); };
ST.addTab('fx', 'FX', function (p) {
  const b = ST.ui.sec(p, 'Add an effect at the playhead');
  const g = el('div', { class: 'grid' }); Object.keys(PRESETS).filter(k => !PRESETS[k].hero).forEach(k => g.append(el('button', { class: 'b sm', text: PRESETS[k].label, onclick: () => addFx(k) }))); b.append(g);
  b.append(el('p', { class: 'muted', text: 'Effects glow in the Rendered view and the final render (bloom). Beams and blasts fire along the effect\'s −Z: rotate it to aim. Put a blast on a path or key it to move it.' }));
  const hb = ST.ui.sec(p, '🎬 Blockbuster hero FX');
  const hg = el('div', { class: 'grid' }); Object.keys(PRESETS).filter(k => PRESETS[k].hero).forEach(k => hg.append(el('button', { class: 'b sm', text: PRESETS[k].label, onclick: () => addFx(k) }))); hb.append(hg);
  hb.append(el('p', { class: 'muted', text: 'Select a character first: beams stick to its hand / chest, eyes to its eyes, the armour grows over it, and they follow its animation. Landing, slam and explosions shake the camera and can flash impact frames. Use the Look tab → "Blockbuster" / "IMAX hero" for the film look.' }));
  rampUI(p);
  const o = ST.sel;
  if (o && o.userData.st.type === 'vfx') vfxProps(p, o);
  ST.emit('fxPanel', p);
}, 45);
function rampUI(p) {
  const b = ST.ui.sec(p, '🐢 Slow motion (time ramps)', !(ST.ramps && ST.ramps.length));
  (ST.ramps || []).forEach((r, i) => {
    ST.ui.num(b, 'Slow-mo ' + (i + 1) + ' at (s)', () => r.at, v => { r.at = Math.max(0, v); ST.setTime(ST.time); }, { step: 0.05 });
    ST.ui.num(b, 'Length (s)', () => r.len, v => { r.len = Math.max(0.05, v); ST.setTime(ST.time); }, { step: 0.05 });
    ST.ui.range(b, 'Speed', () => r.speed, v => { r.speed = v; ST.setTime(ST.time); }, { min: 0.05, max: 1, step: 0.01 });
    ST.ui.range(b, 'Ease in/out (s)', () => r.ease, v => { r.ease = v; ST.setTime(ST.time); }, { min: 0, max: 1.5, step: 0.05 });
    ST.ui.btns(b, [['✕ Remove slow-mo ' + (i + 1), () => { ST.ramps.splice(i, 1); ST.commit('Remove slow-mo'); ST.setTime(ST.time); ST.refresh(); }]]);
  });
  ST.ui.btns(b, [['＋ Slow-mo at the playhead', () => { ST.ramps = ST.ramps || []; ST.ramps.push({ at: +ST.time.toFixed(2), len: 1.5, speed: 0.25, ease: 0.3 }); ST.ramps.sort((x, y) => x.at - y.at); ST.commit('Add slow-mo'); ST.setTime(ST.time); ST.refresh(); }]]);
  b.append(el('p', { class: 'muted', text: 'The timeline keeps running while the whole scene (animation, effects, physics) slows down, then speeds back up. Purple bands on the timeline. The final render uses it too.' }));
}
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
  if (['beam', 'shield', 'shockwave'].includes(d.preset) || P.hero) ST.ui.range(b, P.hero ? (d.preset === 'suitup' ? 'Reveal time ×' : 'Size / length') : 'Length / size', () => d.length, v => { d.length = v; re(); }, { min: 0.2, max: 5, step: 0.05 });
  if (P.hero) {
    const chars = ST.objects().filter(x => x !== o && x.userData.st.type !== 'vfx' && !x.isLight && !x.isCamera);
    if (P.part !== undefined && d.preset !== 'impactframe') {
      ST.ui.select(b, 'Stick to', [['', '— nothing —']].concat(chars.map(x => [x.userData.st.id, x.userData.st.name])), () => d.attach || '', v => { d.attach = v; if (v && !d.part) d.part = P.part || 'center'; ST.setTime(ST.time); ST.refresh(); });
      if (d.attach) { ST.ui.select(b, 'Body part', PARTS.slice(1), () => d.part || 'center', v => { d.part = v; ST.setTime(ST.time); });
        ST.ui.range(b, 'Aim turn (°)', () => d.aimY || 0, v => { d.aimY = v; ST.setTime(ST.time); }, { min: -180, max: 180, step: 1, dp: 0 });
        ST.ui.range(b, 'Aim up / down (°)', () => d.aimX || 0, v => { d.aimX = v; ST.setTime(ST.time); }, { min: -90, max: 90, step: 1, dp: 0 });
        b.append(el('p', { class: 'muted', text: 'Stuck effects follow the body part through animation and any camera move; the effect\'s own place is not used.' })); }
    }
    if (P.target) ST.ui.select(b, d.preset === 'suitup' ? 'Armour over' : 'Building / model', [['', '— choose —']].concat(chars.map(x => [x.userData.st.id, x.userData.st.name])), () => d.target || '', v => { d.target = v; re(); });
    if (d.preset === 'suitup') ST.ui.check(b, 'Reverse (armour off)', () => d.reverse, v => { d.reverse = v; ST.setTime(ST.time); });
    if (d.preset === 'jets') ST.ui.num(b, 'Sonic boom at (s, 0 = none)', () => d.boom, v => { d.boom = Math.max(0, v); re(); }, { step: 0.05 });
    if (d.preset === 'collapse' && d.target) ST.ui.btns(b, [['💥 Shatter the model with physics at this time', () => { const t = ST.byId(d.target); if (!t) return; const x = t.userData.st.x = t.userData.st.x || {}; x.phys = Object.assign({ mode: 'off', mass: 1, bounce: 0.3, friction: 0.4, shatter: false, shatterSpeed: 2, pieces: 12, force: 2.5, shatterAt: 0 }, x.phys || {}, { mode: 'dynamic', mass: 50, shatter: true, shatterAt: Math.max(0.05, d.start), pieces: 24, force: 4 }); if (ST.clearPhysics) ST.clearPhysics(); ST.commit('Shatter model'); ST.toast('The model breaks at ' + d.start.toFixed(2) + ' s · FX tab → Bake physics (play bakes too).', 4000); ST.refresh(); }]]);
    ST.ui.range(b, 'Camera shake', () => d.shake ?? 1, v => { d.shake = v; }, { min: 0, max: 3, step: 0.05 });
    ST.ui.check(b, 'Impact frames (1–2 frame flash)', () => d.impact, v => { d.impact = v; ST.refresh(); });
    if (d.impact) { ST.ui.select(b, 'Impact style', [['flash', 'White flash → ink'], ['ink', 'Ink (inverted)'], ['red', 'Red / black']], () => d.istyle || 'flash', v => { d.istyle = v; }); ST.ui.select(b, 'Impact frames', [[1, '1 frame'], [2, '2 frames']], () => d.frames || 2, v => { d.frames = +v; }); }
  }
  ST.ui.num(b, 'Variation seed', () => d.seed, v => { d.seed = Math.max(1, Math.round(v)); re(); }, { step: 1 });
  ST.ui.btns(b, [['▶ Play from start', () => { ST.setTime(Math.max(0, d.start - 0.2)); if (!ST.playing) ST.togglePlay && ST.togglePlay(); }]]);
}
