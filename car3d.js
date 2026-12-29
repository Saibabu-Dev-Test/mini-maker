/* Mini Maker v132 · 3D car scenes for 🎬 Make Film (window.MMCAR3D), comic-book ink style. Free / offline: three.js r170 from ./3d.
   Owner 2026-12-28: "real car shape, tirige wheels, steering tippe driver, bounce, leather seats, city road, 7 shots, comic ink style".
   A luxury sedan (two-tone: silver lower body, black upper, upright chrome grille, no brand logo) drives on a city road
   (buildings, trees, poles, lane marks passing); wheels turn with the speed; the body bounces a little; tan leather seats,
   dashboard and a steering wheel that turns with the driver's hands. Comic ink look: toon light (3 steps), thick black ink
   outlines (inverted hull) round every part, cross-hatch strokes in the shadows; the Art Rig 2 people get the same black ink
   line. Drawing is two passes so the 2D Art Rig people sit INSIDE the car: pass A = road, city, interior, seats, steering
   wheel; then the people (clipped to the cabin, so legs never show under the car); pass B = the car body with open windows.
   Deterministic: draw(g, t, ...) is a pure function of t (preview == export).
   API: MMCAR3D.init() -> Promise; MMCAR3D.ready; MMCAR3D.draw(g, t, o) with o = { W, H, stop, shot, drv, rear: [names],
   actors: {name: A}, lt, ink }; MMCAR3D.SHOTS (7 names); MMCAR3D.shotFor(i, who, isDriver). */
(function () {
  "use strict";
  var T = null, R = null, CV = null, SC = null, CAM = null, M = {}, P = {}, ready = false, loading = null;
  var SHOTS = ["front_wide", "front_mid", "two_close", "driver_single", "driver_face", "rear_single", "driver_inside", "rear_inside", "side_driver", "side_rear", "side_wide", "front34"];
  var SPEED = 13;                         // m/s
  var WHEEL_R = 0.36, CAR_L = 4.9, CAR_W = 1.86;
  function init() {
    if (ready) return Promise.resolve(true); if (loading) return loading;
    loading = import(new URL("./3d/three.module.min.js", document.baseURI).href).then(function (mod) { T = mod; setup(); ready = true; window.MMCAR3D.ready = true; return true; })
      .catch(function (e) { loading = null; throw new Error("3D car: " + ((e && e.message) || e)); });
    return loading;
  }
  // ------------------------------------------------------------------ comic ink materials
  var GRAD = null;
  function grad() { if (GRAD) return GRAD; var d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]); GRAD = new T.DataTexture(d, 3, 1, T.RGBAFormat); GRAD.minFilter = GRAD.magFilter = T.NearestFilter; GRAD.needsUpdate = true; return GRAD; }
  function hatch(m) {
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uInk = P.uInk;
      sh.fragmentShader = "uniform float uInk;\n" + sh.fragmentShader.replace("#include <dithering_fragment>",
        "#include <dithering_fragment>\n" +
        "if (uInk > 0.5) { float lum = dot(gl_FragColor.rgb, vec3(.299,.587,.114)) / max(.05, max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b));\n" +
        "  float a = fract((gl_FragCoord.x + gl_FragCoord.y) / 7.0), b = fract((gl_FragCoord.x - gl_FragCoord.y) / 7.0);\n" +
        "  float h1 = (lum < .62 && a < .28) ? .62 : 1.0, h2 = (lum < .36 && b < .28) ? .55 : 1.0;\n" +
        "  gl_FragColor.rgb *= h1 * h2; }");
    };
    m.customProgramCacheKey = function () { return "mmink"; };
    return m;
  }
  function mat(col, o) { o = o || {}; var m = o.basic ? new T.MeshBasicMaterial({ color: col }) : new T.MeshToonMaterial({ color: col, gradientMap: grad() });
    if (o.emissive) m.emissive = new T.Color(o.emissive); if (!o.basic) hatch(m); return m; }
  var INK = null;
  function inkMat() { if (INK) return INK; INK = new T.MeshBasicMaterial({ color: 0x0b0b0b, side: T.BackSide });
    INK.onBeforeCompile = function (sh) { sh.uniforms.uInkW = P.uInkW; sh.vertexShader = "uniform float uInkW;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * uInkW;"); };
    return INK; }
  // a part = mesh + ink hull (the hull shows only when ink style is on)
  function part(geo, m, parent, x, y, z, rx, ry, rz, inkK) {
    var g = new T.Group(), me = new T.Mesh(geo, m); g.add(me);
    if (inkK !== 0) { var h = new T.Mesh(geo, inkMat()); h.userData.ink = 1; g.add(h); }
    g.position.set(x || 0, y || 0, z || 0); g.rotation.set(rx || 0, ry || 0, rz || 0); parent.add(g); return g;
  }
  function box(w, h, d) { var g = new T.BoxGeometry(w, h, d, 2, 2, 2); return g; }
  function rbox(w, h, d, r) { // rounded box from an extruded rounded rect (side profile in x/y, depth z)
    var s = new T.Shape(), x0 = -w / 2, y0 = -h / 2; r = Math.min(r, w / 2, h / 2);
    s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: Math.min(.04, r), bevelThickness: Math.min(.04, r), bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g;
  }
  function profile(pts, d, bev) { var s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) { var p = pts[i]; if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); }
    var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev || .05, bevelThickness: bev || .05, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; }
  // ------------------------------------------------------------------ the scene
  function setup() {
    CV = document.createElement("canvas"); CV.width = 1280; CV.height = 720;
    R = new T.WebGLRenderer({ canvas: CV, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setClearColor(0x000000, 0);
    R.outputColorSpace = T.SRGBColorSpace;
    P.uInk = { value: 1 }; P.uInkW = { value: 0.022 };
    SC = new T.Scene(); SC.fog = new T.Fog(0xdcecf6, 45, 170); CAM = new T.PerspectiveCamera(30, 16 / 9, 0.1, 400);
    SC.add(new T.HemisphereLight(0xdfefff, 0x8a7a66, 1.25)); var sun = new T.DirectionalLight(0xfff4e0, 2.4); sun.position.set(6, 12, 9); SC.add(sun);
    M.env = new T.Group(); SC.add(M.env); M.inside = new T.Group(); M.body = new T.Group(); M.car = new T.Group(); M.fseat = new T.Group(); M.car.add(M.inside); M.car.add(M.fseat); M.car.add(M.body); SC.add(M.car);
    road(); city(); car();
  }
  function road() {
    var E = M.env, asph = mat(0x45484e), walk = mat(0x9fa4aa), kerb = mat(0xd9dadc), white = mat(0xf4f4f4, { basic: true });
    part(new T.PlaneGeometry(400, 14), asph, E, 0, 0, 0, -Math.PI / 2, 0, 0, 0);
    part(box(400, .18, 5), walk, E, 0, .09, -9.5, 0, 0, 0, 0); part(box(400, .2, .3), kerb, E, 0, .1, -7.1, 0, 0, 0, 0);
    part(box(400, .18, 4), walk, E, 0, .09, 9, 0, 0, 0, 0); part(box(400, .2, .3), kerb, E, 0, .1, 7.1, 0, 0, 0, 0);
    M.dash = []; for (var i = 0; i < 40; i++) M.dash.push(part(new T.PlaneGeometry(3, .16), white, E, 0, .012, -2.6, -Math.PI / 2, 0, 0, 0));
  }
  function city() {
    var E = M.env, cols = [0xe57373, 0xffb74d, 0x81c784, 0x64b5f6, 0xba68c8, 0xfff176, 0x4db6ac, 0xf06292, 0xa1887f, 0x90a4ae], win = mat(0x2b3a55), trunk = mat(0x6d4c2a), leaf = mat(0x3f9b3f), leaf2 = mat(0x5cb85c), pole = mat(0x37474f), lamp = mat(0xfff3c4, { basic: true });
    M.blocks = []; var rnd = seed(7);
    for (var i = 0; i < 26; i++) { var g = new T.Group(), w = 7 + rnd() * 6, h = 7 + rnd() * 22, d = 7 + rnd() * 5; part(box(w, h, d), mat(cols[i % cols.length]), g, 0, h / 2, 0);
      for (var fl = 0; fl < Math.floor(h / 3.2) - 1; fl++) for (var c = 0; c < Math.floor(w / 2.2); c++) part(box(1.1, 1.4, .1), win, g, -w / 2 + 1.3 + c * 2.2, 2.6 + fl * 3.2, d / 2 + .02, 0, 0, 0, 0);
      var side = i % 2 ? 1 : -1; g.position.set(0, 0, side * (14 + d / 2 + rnd() * 3)); if (side > 0) g.rotation.y = Math.PI; g.userData.w = (w + 1.5 + rnd() * 2) * 2; g.userData.side = side; E.add(g); M.blocks.push(g); }
    M.trees = []; for (i = 0; i < 18; i++) { var t = new T.Group(); part(new T.CylinderGeometry(.18, .25, 2.6, 8), trunk, t, 0, 1.3, 0);
      part(new T.IcosahedronGeometry(1.5, 1), i % 2 ? leaf : leaf2, t, 0, 3.5, 0); part(new T.IcosahedronGeometry(1.05, 1), leaf2, t, .7, 4.4, .2);
      t.position.set(0, .18, -8.4); E.add(t); M.trees.push(t); }
    M.poles = []; for (i = 0; i < 10; i++) { var p = new T.Group(); part(new T.CylinderGeometry(.08, .1, 6, 8), pole, p, 0, 3, 0); part(box(1.6, .12, .12), pole, p, .75, 6, 0); part(box(.6, .14, .3), lamp, p, 1.4, 5.9, 0, 0, 0, 0, 0);
      p.position.set(0, .18, 7.6); p.rotation.y = Math.PI; E.add(p); M.poles.push(p); }
    // far trees behind the camera side for the high / rear shots
    M.trees2 = []; for (i = 0; i < 12; i++) { var t2 = new T.Group(); part(new T.CylinderGeometry(.16, .22, 2.4, 8), trunk, t2, 0, 1.2, 0); part(new T.IcosahedronGeometry(1.4, 1), leaf, t2, 0, 3.2, 0); t2.position.set(0, .18, 9.8); E.add(t2); M.trees2.push(t2); }
  }
  function seed(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function car() {
    var B = M.body, I = M.inside, silver = mat(0xc9ccd1), black = mat(0x15171c), chrome = mat(0xeef1f4), glassTint = null, tyre = mat(0x161616), rim = mat(0xd5d9de), dark = mat(0x2a2a2a),
      head = mat(0xfff6c8, { basic: true }), tail = mat(0xd32f2f, { basic: true }), leather = mat(0xb98b5a), leatherD = mat(0x8d653c), dash = mat(0x3b2e24), wood = mat(0x6d3f1f);
    var L = CAR_L / 2, Wd = CAR_W;
    // lower body: side profile extruded across the width (front = +x)
    part(profile([[-L, .34], [L - .12, .34], [L, .48, L, .58], [L + .02, .86], [L - .08, .95, L - .35, .98], [-L + .3, 1.0], [-L - .02, .96, -L, .82], [-L, .34]], Wd - .1, .06), silver, B, 0, 0, 0);
    // upper body (black) as pillars + roof: windows stay open so the people inside show
    var bz = Wd / 2 - .1;
    // cabin: sedan glasshouse, windows open (people show); A pillar along the windscreen, B pillar, C pillar along the rear glass
    part(profile([[-1.72, .98], [1.15, .98], [1.2, 1.04], [-1.76, 1.04]], Wd - .14, .02), black, B, 0, 0, 0);                // belt line
    part(profile([[-.98, 1.56], [.42, 1.56], [.52, 1.6, .38, 1.64], [-.95, 1.64], [-1.06, 1.6, -.98, 1.56]], Wd - .22, .04), black, B, 0, 0, 0); // roof
    function strut(x0, y0, x1, y1, w) { var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), g = box(l, w, .07);
      [-1, 1].forEach(function (k) { part(g, black, B, (x0 + x1) / 2, (y0 + y1) / 2, k * (Wd / 2 - .15), 0, 0, Math.atan2(dy, dx)); }); }
    strut(1.12, 1.03, .44, 1.58, .1); strut(-.14, 1.03, -.16, 1.58, .12); strut(-1.68, 1.03, -.96, 1.58, .16);
    part(box(.06, .8, Wd - .3), new T.MeshBasicMaterial({ color: 0x5a7486, transparent: true, opacity: .32, depthWrite: false }), B, -1.33, 1.3, 0, 0, 0, -.86, 0); // rear glass (see-through tint, v132b)
    part(box(1.42, .02, Wd - .3), mat(0xd9cfbf), B, -.28, 1.545, 0, 0, 0, 0, 0);                                            // headliner under the roof (inside shot)
    // chrome window line + door lines + handles
    [-1, 1].forEach(function (k) { var z = k * (Wd / 2 - .02); part(box(2.8, .035, .03), chrome, B, -.28, 1.0, z, 0, 0, 0, 0); part(box(1.6, .03, .03), chrome, B, -.27, 1.57, z, 0, 0, 0, 0); part(box(2.9, .03, .02), chrome, B, -.25, .64, z, 0, 0, 0, 0);
      part(box(.02, .6, .02), dark, B, -.08, .7, z, 0, 0, 0, 0); part(box(.02, .6, .02), dark, B, 1.05, .7, z, 0, 0, 0, 0); part(box(.02, .6, .02), dark, B, -1.18, .7, z, 0, 0, 0, 0);
      part(box(.22, .05, .04), chrome, B, .55, .9, z, 0, 0, 0, 0); part(box(.22, .05, .04), chrome, B, -.6, .9, z, 0, 0, 0, 0);
      part(box(.1, .06, .16), black, B, .98, 1.08, k * (Wd / 2 + .04), 0, 0, 0); });      // mirrors
    // upright chrome grille (no logo), headlights, tail lights, bumpers
    part(box(.08, .42, .78), chrome, B, L + .02, .7, 0); for (var gi = 0; gi < 8; gi++) part(box(.02, .38, .03), dark, B, L + .07, .7, -.33 + gi * .095, 0, 0, 0, 0);
    [-1, 1].forEach(function (k) { part(box(.06, .14, .3), head, B, L, .75, k * .66, 0, 0, 0, 0); part(box(.06, .16, .26), tail, B, -L - .01, .78, k * .68, 0, 0, 0, 0); });
    part(box(.16, .12, Wd - .1), chrome, B, L + .02, .42, 0); part(box(.16, .12, Wd - .1), chrome, B, -L - .02, .44, 0);
    // wheels (turn with speed) + wheel arches
    M.wheels = []; [[1.48, 1], [1.48, -1], [-1.5, 1], [-1.5, -1]].forEach(function (w) { var g = new T.Group(); g.position.set(w[0], WHEEL_R, w[1] * (Wd / 2 - .08));
      var spin = new T.Group(); g.add(spin); part(new T.CylinderGeometry(WHEEL_R, WHEEL_R, .24, 28), tyre, spin, 0, 0, 0, Math.PI / 2, 0, 0);
      part(new T.CylinderGeometry(WHEEL_R * .66, WHEEL_R * .66, .26, 24), rim, spin, 0, 0, 0, Math.PI / 2, 0, 0, 0);
      for (var s = 0; s < 5; s++) part(box(.06, WHEEL_R * 1.2, .05), dark, spin, 0, 0, w[1] * .13, 0, 0, s * Math.PI * 2 / 5, 0);
      part(new T.CylinderGeometry(.06, .06, .28, 12), chrome, spin, 0, 0, 0, Math.PI / 2, 0, 0, 0);
      M.car.add(g); M.wheels.push(spin); part(new T.TorusGeometry(WHEEL_R + .06, .05, 6, 20, Math.PI), black, B, w[0], WHEEL_R, w[1] * (Wd / 2 - .02), 0, 0, 0); });
    // interior: floor, tan leather seats (front 2, rear bench), dashboard with wood, steering wheel on the RIGHT (India)
    part(box(3.0, .1, Wd - .25), dark, I, -.2, .42, 0, 0, 0, 0, 0);
    function seat(G, x, z, w) { part(rbox(.5, .14, w, .05), leather, G, x, .62, z); part(rbox(.14, .62, w, .06), leather, G, x - .26, .95, z, 0, 0, .12); part(rbox(.12, .2, w * .7, .05), leatherD, G, x - .3, 1.32, z, 0, 0, .12);
      for (var q = -1; q <= 1; q++) part(box(.015, .5, .02), leatherD, G, x - .19, .98, z + q * w * .28, 0, 0, .12, 0); }
    seat(M.fseat, .3, -.42, .58); seat(M.fseat, .3, .42, .58); seat(I, -.9, 0, Wd - .4);
    part(rbox(.34, .22, Wd - .25, .08), dash, B, 1.0, .94, 0); part(box(.04, .05, Wd - .4), wood, B, .84, 1.0, 0, 0, 0, 0, 0);
    M.steer = new T.Group(); M.steer.position.set(.68, 1.1, .42); M.steer.rotation.set(0, Math.PI / 2, 0); M.steer.rotation.order = "YXZ"; B.add(M.steer);
    var sw = new T.Group(); M.steer.add(sw); M.steerSpin = sw;
    part(new T.TorusGeometry(.19, .025, 8, 28), mat(0x1c1c1c), sw, 0, 0, 0); part(box(.36, .03, .03), mat(0x3a3a3a), sw, 0, 0, 0, 0, 0, 0, 0); part(box(.03, .18, .03), mat(0x3a3a3a), sw, 0, -.09, 0, 0, 0, 0, 0);
    part(new T.CylinderGeometry(.03, .03, .3, 8), dark, M.steer, 0, 0, -.15, Math.PI / 2, 0, 0, 0);
    M.steer.rotation.x = -.45;
  }
  // ------------------------------------------------------------------ per frame
  function scroll(t, stop) {
    var x = stop ? 0 : t * SPEED, i;
    M.dash.forEach(function (d, k) { d.position.x = ((k * 8 - x) % 320 + 320) % 320 - 160; });
    var acc = 0; M.blocks.forEach(function (b, k) { b.userData.x0 = acc; acc += b.userData.w / 2; }); var span = acc;
    M.blocks.forEach(function (b) { b.position.x = ((b.userData.x0 - x * 1.0) % span + span) % span - span / 2; });
    M.trees.forEach(function (tr, k) { tr.position.x = ((k * 11 - x) % 198 + 198) % 198 - 99; });
    M.trees2.forEach(function (tr, k) { tr.position.x = ((k * 15 + 5 - x) % 180 + 180) % 180 - 90; });
    M.poles.forEach(function (p, k) { p.position.x = ((k * 19 + 3 - x) % 190 + 190) % 190 - 95; });
    var a = x / WHEEL_R; M.wheels.forEach(function (w) { w.rotation.z = -a; });
    var bz = stop ? 0 : .018 * Math.sin(t * 9) + .008 * Math.sin(t * 23.3 + 1) + .006 * Math.sin(t * 3.1);
    M.body.position.y = bz; M.inside.position.y = bz; M.body.rotation.z = stop ? 0 : .004 * Math.sin(t * 4.7); M.inside.rotation.z = M.body.rotation.z;
    // steering: small turns while driving (the road curves a little), still when stopped
    var st = stop ? 0 : .35 * Math.sin(t * .9) + .12 * Math.sin(t * 2.3); M.steerSpin.rotation.z = st; return { bounce: bz, steer: st };
  }
  var VIEW = { // camera place + look at + fov, car space (car front = +x, the car drives toward the camera)
    front_wide: [[10.5, 1.7, -.6], [0, 1.0, 0], 30], front_mid: [[5.2, 1.55, -.2], [.2, 1.2, 0], 28], two_close: [[3.4, 1.5, .2], [-.3, 1.3, .2], 21],
    // v132c singles: one face each, from the front. Driver: angled so his head hides the rear seat; rear: straight through the gap between the front seats
    driver_single: [[2.9, 1.45, .78], [.28, 1.2, .42], 15], rear_single: [[-.2, 1.34, .06], [-.88, 1.26, 0], 40],
    // v132c inside + side: driver from the dashboard (wheel and hands in front), and from the side windows
    driver_face: [[3.3, 1.74, .74], [.3, 1.38, .42], 8.5], driver_inside: [[1.02, 1.44, .42], [.28, 1.22, .42], 64], side_driver: [[.62, 1.55, 3.4], [.3, 1.2, .42], 22], side_rear: [[-.3, 1.42, -4.2], [-.45, 1.2, 0], 24], side_wide: [[-.3, 1.35, -6.4], [-.3, .95, 0], 36],
    rear_inside: [[-.15, 1.36, -.18], [-.88, 1.22, 0], 55], front34: [[6.0, 1.7, 3.6], [.1, 1.1, 0], 30] };
  function setCam(shot, t, f) {
    var v = VIEW[shot] || VIEW.wide, p = v[0], l = v[1], k = 1 + (shot === "front_wide" ? .06 * f : shot === "front_mid" ? .04 * f : 0), dr = shot === "front34" ? .3 * Math.sin(t * .3) : 0;
    CAM.fov = v[2] / k; CAM.position.set(p[0], p[1] + .015 * Math.sin(t * 1.7), p[2] + dr); CAM.lookAt(l[0], l[1], l[2]); CAM.updateProjectionMatrix(); CAM.updateMatrixWorld();
  }
  function proj(x, y, z, W, H) { var v = new T.Vector3(x, y, z).project(CAM); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; }
  function setInk(on) { P.uInk.value = on ? 1 : 0; SC.traverse(function (o) { if (o.userData && o.userData.ink) o.visible = !!on; }); }
  var INKC = null;
  function inkActors(g, W, H, drawFn, on) { // draw the people on a side canvas, then a black ink line round them, then onto g
    if (!on) { drawFn(g); return; }
    if (!INKC) { INKC = [document.createElement("canvas"), document.createElement("canvas")]; }
    INKC.forEach(function (c) { if (c.width !== W) { c.width = W; c.height = H; } }); var a = INKC[0].getContext("2d"), b = INKC[1].getContext("2d");
    a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, W, H); drawFn(a);
    b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); b.globalCompositeOperation = "source-over";
    var r = 3; for (var i = 0; i < 8; i++) { var an = i * Math.PI / 4; b.drawImage(INKC[0], Math.round(Math.cos(an) * r), Math.round(Math.sin(an) * r)); }
    b.globalCompositeOperation = "source-in"; b.fillStyle = "#0b0b0b"; b.fillRect(0, 0, W, H); b.globalCompositeOperation = "source-over"; b.drawImage(INKC[0], 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(INKC[1], 0, 0); g.restore();
  }
  // seat spots in car space (x, z): driver front-right (far side, -z), the front passenger and the rear seat
  // v132b: seated person = picture foot .. head top in car metres (hip lands on the cushion, head under the roof; legs hidden)
  var SIT = [-.1, 1.5], CLIP = null;
  var SEAT = { drv: [.3, .42], fp: [.3, -.42], r0: [-.88, .38], r1: [-.88, -.36], r2: [-.88, 0] };
  function draw(g, t, o) {
    var W = o.W || 1280, H = o.H || 720; if (CV.width !== W) { CV.width = W; CV.height = H; R.setSize(W, H, false); CAM.aspect = W / H; }
    if (!CLIP) CLIP = [0, 1, 2, 3].map(function () { return new T.Plane(new T.Vector3(1, 0, 0), 0); });
    var ink = o.ink !== false, sc = scroll(t, o.stop); setCam(VIEW[o.shot] ? o.shot : "front_wide", t, o.f || 0); setInk(ink);
    var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, ink ? "#8fd0f5" : "#9fd3f2"); sky.addColorStop(.7, "#eaf5fb"); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (ink) { g.fillStyle = "rgba(255,255,255,.35)"; for (var dy = 0; dy < H * .5; dy += 9) for (var dx = (dy / 9) % 2 ? 0 : 4.5; dx < W; dx += 9) { g.beginPath(); g.arc(dx, dy, 1.4 * (1 - dy / (H * .5)), 0, 7); g.fill(); } }
    g.restore();
    function pass(env, ins, fs, body) { M.env.visible = env; M.inside.visible = ins; M.fseat.visible = fs; M.body.visible = body; M.wheels.forEach(function (w) { w.parent.visible = body; });
      R.render(SC, CAM); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(CV, 0, 0); g.restore(); }
    var names = Object.keys(o.actors || {}), rear = 0, pos = {}, others = names.filter(function (n) { return n !== o.drv; });
    names.forEach(function (n) { pos[n] = n === o.drv ? SEAT.drv : (others.length > 1 ? (rear++ === 0 ? SEAT.r1 : SEAT.r0) : SEAT.r2); });
    if (!o.drv) { var fp = names[0]; if (fp) pos[fp] = SEAT.drv; }
    var inside = o.shot === "rear_inside" || o.shot === "rear_single" || o.shot === "driver_inside", yl = inside ? .66 : .98, cab = [];
    [CAR_W / 2, -CAR_W / 2].forEach(function (z) { [[-1.7, yl], [1.15, yl], [.45, 1.62], [-.98, 1.62]].forEach(function (q) { cab.push(proj(q[0], q[1] + sc.bounce, z, W, H)); }); });
    var hull = convex(cab.filter(function (p) { return p[2] < 1; }).map(function (p) { return [p[0], p[1]]; }));
    function people(list) { if (!list.length) return; inkActors(g, W, H, function (c) {
      c.save(); if (!inside && hull.length > 2) { c.beginPath(); hull.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.clip(); }
      list.forEach(function (n) { var A = o.actors[n], s = pos[n], foot = proj(s[0] - .05, SIT[0] + sc.bounce, s[1], W, H), top = proj(s[0] - .05, SIT[1] + sc.bounce, s[1], W, H), hpx = Math.max(10, foot[1] - top[1]);
        if (foot[2] > 1 || top[2] > 1) return; var x0 = A.state(o.lt).x, y0 = A.y, h0 = A.h, k = hpx / h0;
        c.save(); if (inside) { var fl = proj(s[0], .64 + sc.bounce, s[1], W, H); c.beginPath(); c.rect(0, 0, W, fl[1]); c.clip(); }
        c.translate(foot[0], foot[1]); c.scale(k, k); c.translate(-x0, -y0);
        var sd = o.shot === "side_driver" ? 1 : /^side/.test(o.shot) ? -1 : 0; A.sideDir = sd;   // v132c side shots: side face, looking ahead
        if (n === o.drv && !o.stop && !sd) { var op = A.pose; A.pose = function (tt) { var Q = op(tt), d = sc.steer * 22; Q.armUL = { r: 40 + d }; Q.armLL = { r: -160 }; Q.armUR = { r: -(40 - d) }; Q.armLR = { r: 160 }; return Q; };
          try { A.draw(c, o.lt); } finally { A.pose = op; } } else A.draw(c, o.lt); A.sideDir = 0;   // v132b: driver's hands on the wheel (follow its turn)
        c.restore(); });
      c.restore(); }, ink); }
    var back = names.filter(function (n) { return pos[n][0] < 0; }), front = names.filter(function (n) { return pos[n][0] >= 0; });
    var xr = SEAT.r0[0] - .05, xf = SEAT.drv[0] - .05;
    function streaks() { if (o.stop) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = "round";   // v132c: speed streaks so a side shot reads as running
      for (var q = 0; q < 9; q++) { var yy = H * (.12 + .085 * q) + 9 * Math.sin(q * 3.1), L = W * (.12 + .1 * ((q * 37) % 5) / 5), xx = ((q * 271 + t * W * 1.6 * (q % 2 ? 1 : 1.3)) % (W + L)) - L, dirx = o.shot === "side_driver" ? -1 : 1;
        var x0 = dirx > 0 ? xx : W - xx; g.strokeStyle = "rgba(255,255,255," + (q % 3 ? .55 : .8) + ")"; g.lineWidth = q % 3 ? 3 : 5; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + dirx * L, yy); g.stroke(); } g.restore(); }
    if (/^side/.test(o.shot)) { pass(true, false, false, false); streaks(); pass(false, true, true, false); people(back.concat(front)); pass(false, false, false, true); }   // v132c side: no depth slices (they cut the door)
    else { pass(true, false, false, false);
    R.clippingPlanes = [CLIP[0].set(CLIP[0].normal.set(-1, 0, 0), xr)]; pass(false, true, true, true); people(back);
    R.clippingPlanes = [CLIP[1].set(CLIP[1].normal.set(1, 0, 0), -xr), CLIP[2].set(CLIP[2].normal.set(-1, 0, 0), xf)]; pass(false, true, true, true); people(front);
    R.clippingPlanes = [CLIP[3].set(CLIP[3].normal.set(1, 0, 0), -xf)]; pass(false, true, true, true); R.clippingPlanes = []; }
    M.env.visible = M.inside.visible = M.fseat.visible = M.body.visible = true;
    if (ink) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = "#0b0b0b"; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); g.restore(); }   // comic panel border
    return { hull: hull, steer: sc.steer, bounce: sc.bounce, pos: pos };
  }
  function convex(P) { P = P.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [];
    P.forEach(function (p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (var i = P.length - 1; i >= 0; i--) { var p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } up.pop(); lo.pop(); return lo.concat(up); }
  // which of the 7 shots: scene opens wide; a line by the driver = driver mid / front 3/4; a rear seat line = rear mid / rear 3/4; narration = low / high
  function shotFor(i, who, isDrv) { if (i <= 0) return "front_wide"; if (!who) return ["two_close", "side_wide", "front34", "front_wide"][i % 4]; if (isDrv) return ["driver_face", "driver_single", "driver_inside", "side_driver", "driver_face", "front_mid"][i % 6]; return ["rear_single", "rear_inside", "side_rear", "two_close"][i % 4]; }
  window.MMCAR3D = { init: init, draw: draw, ready: false, SHOTS: SHOTS, shotFor: shotFor, VIEW: VIEW, _M: M };
})();
