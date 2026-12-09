/* Mini Maker 3D Studio - turns saved models into three.js objects (v63). Used by the Studio and by the animation (mm3d.js).
   Model record: { id, name, src: "own" | "lib" | "import", objects: [obj], file?: { data: ArrayBuffer, ext, name } }
   obj: { name, m (mmesh) or pk (packed mmesh), pos, rot (radians), scl, smooth, mat, mods: { mirror, subd } } */
import * as THREE from "./three.module.min.js";
import * as MM from "./mmesh.js";

var texCache = new Map();
function tex(url) {
  if (!url) return null;
  var t = texCache.get(url); if (t) return t;
  t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  texCache.set(url, t); return t;
}
function material(mt, vc) {
  mt = mt || {};
  var m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(mt.col || "#cccccc"), metalness: +mt.met || 0, roughness: mt.rou == null ? 0.7 : +mt.rou,
    emissive: new THREE.Color(mt.emi || "#000000"), emissiveIntensity: +mt.emiI || 0,
    transparent: (mt.op == null ? 1 : +mt.op) < 0.999, opacity: mt.op == null ? 1 : +mt.op, vertexColors: !!vc, side: mt.ds ? THREE.DoubleSide : THREE.FrontSide
  });
  if (mt.tex) { m.map = tex(mt.tex); if (mt.texS) m.map.repeat.set(mt.texS, mt.texS); }
  return m;
}
function updMaterial(m, mt, vc) {
  m.color.set(mt.col || "#cccccc"); m.metalness = +mt.met || 0; m.roughness = mt.rou == null ? 0.7 : +mt.rou;
  m.emissive.set(mt.emi || "#000000"); m.emissiveIntensity = +mt.emiI || 0;
  var op = mt.op == null ? 1 : +mt.op; m.opacity = op; m.transparent = op < 0.999; m.side = mt.ds ? THREE.DoubleSide : THREE.FrontSide;
  var map = mt.tex ? tex(mt.tex) : null; if (map && mt.texS) map.repeat.set(mt.texS, mt.texS);
  if (m.map !== map || m.vertexColors !== !!vc) { m.map = map; m.vertexColors = !!vc; m.needsUpdate = true; }
}
function meshOf(o) { if (o.m) return o.m; if (o.pk) { o.m = MM.unpack(o.pk); return o.m; } return { p: new Float32Array(0), f: [] }; }
// the mesh as displayed: with the mirror and subdivision preview applied (they stay editable until "Apply")
function display(o, withMods) {
  var m = meshOf(o), md = o.mods || {};
  if (withMods !== false) {
    if (md.mirror) m = MM.mirrorX(m);
    for (var i = 0; i < Math.min(3, md.subd || 0); i++) m = MM.subdivide(m, true);
  }
  return m;
}
// BufferGeometry sharing the vertex array (sculpting edits it in place)
function geometry(m, smooth) {
  var g = new THREE.BufferGeometry(), T = MM.tris(m);
  g.setAttribute("position", new THREE.BufferAttribute(m.p, 3));
  g.setIndex(new THREE.BufferAttribute(T.idx, 1));
  if (m.c) g.setAttribute("color", new THREE.BufferAttribute(m.c, 3));
  g.computeVertexNormals();
  g.setAttribute("uv", new THREE.BufferAttribute(m.uv || MM.boxUV(m, g.attributes.normal.array), 2));
  g.userData.face = T.face; g.userData.smooth = smooth;
  g.computeBoundingSphere();
  return g;
}
function objMesh(o, withMods) {
  var m = display(o, withMods), g = geometry(m, o.smooth), mt = material(o.mat, !!m.c);
  mt.flatShading = !o.smooth;
  var me = new THREE.Mesh(g, mt); me.name = o.name || "Object"; me.castShadow = true; me.receiveShadow = true;
  me.position.fromArray(o.pos || [0, 0, 0]); me.rotation.fromArray((o.rot || [0, 0, 0]).concat(["XYZ"]).slice(0, 4)); me.scale.fromArray(o.scl || [1, 1, 1]);
  return me;
}
var _imp = null;
function importers() { return _imp || (_imp = import("./importers.min.js")); }
var _gltf = null;
function gltfLoader() { return _gltf || (_gltf = import("./GLTFLoader.min.js").then(function (M) { return import("./meshopt_decoder.module.js").then(function (D) { var l = new M.GLTFLoader(); l.setMeshoptDecoder(D.MeshoptDecoder); return l; }); })); }
// parse a model file -> { scene, clips }
function parseFile(data, ext, extra) {
  ext = (ext || "").toLowerCase();
  if (ext === "glb" || ext === "gltf") return gltfLoader().then(function (l) { return new Promise(function (ok, no) { l.parse(ext === "gltf" && typeof data !== "string" ? new TextDecoder().decode(data) : data, "", function (g) { ok({ scene: g.scene, clips: g.animations || [] }); }, no); }); });
  return importers().then(function (I) {
    var txt = function () { return typeof data === "string" ? data : new TextDecoder().decode(data); };
    if (ext === "fbx") { var f = new I.FBXLoader().parse(data, ""); return { scene: f, clips: f.animations || [] }; }
    if (ext === "obj") {
      var L = new I.OBJLoader();
      if (extra && extra.mtl) { var mc = new I.MTLLoader().parse(extra.mtl, ""); mc.preload(); L.setMaterials(mc); }
      return { scene: L.parse(txt()), clips: [] };
    }
    if (ext === "stl") { var g = new I.STLLoader().parse(data); return { scene: new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xbbbbbb, vertexColors: !!g.attributes.color })), clips: [] }; }
    if (ext === "ply") { var gp = new I.PLYLoader().parse(data); if (!gp.index && !gp.attributes.normal) gp.computeVertexNormals(); return { scene: new THREE.Mesh(gp, new THREE.MeshStandardMaterial({ color: 0xbbbbbb, vertexColors: !!gp.attributes.color })), clips: [] }; }
    throw new Error("Unsupported file type: ." + ext);
  });
}
function isRigged(root) { var r = false; root.traverse(function (o) { if (o.isSkinnedMesh) r = true; }); return r; }
// a static imported scene -> editable objects (world transforms baked into the vertices, textures kept as data URLs)
function sceneToObjects(root, maxTris) {
  var out = [], tot = 0; root.updateMatrixWorld(true);
  root.traverse(function (o) {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    var g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    var mats = Array.isArray(o.material) ? o.material : [o.material], groups = g.groups && g.groups.length && mats.length > 1 ? g.groups : [{ start: 0, count: g.index ? g.index.count : g.attributes.position.count, materialIndex: 0 }];
    groups.forEach(function (gr) {
      var idx = g.index ? Array.from(g.index.array.slice(gr.start, gr.start + gr.count)) : null;
      if (!idx) { idx = []; for (var i = gr.start; i < gr.start + gr.count; i++) idx.push(i); }
      var m = MM.fromArrays(g.attributes.position.array, idx, g.attributes.uv ? g.attributes.uv.array : null, g.attributes.color ? g.attributes.color.array : null);
      if (!m.uv) m = MM.trisToQuads(m);
      tot += MM.triCount(m); if (maxTris && tot > maxTris) throw new Error("too many triangles");
      var mt = mats[gr.materialIndex] || mats[0] || {};
      out.push({ name: o.name || "Imported", m: m, pos: [0, 0, 0], rot: [0, 0, 0], scl: [1, 1, 1], smooth: true, mods: { mirror: false, subd: 0 }, mat: matToPlain(mt) });
    });
  });
  return out;
}
function matToPlain(mt) {
  var o = { col: mt.color ? "#" + mt.color.getHexString() : "#cccccc", met: mt.metalness || 0, rou: mt.roughness == null ? 0.7 : mt.roughness, emi: mt.emissive ? "#" + mt.emissive.getHexString() : "#000000", emiI: mt.emissiveIntensity || (mt.emissive && mt.emissive.getHex() ? 1 : 0), op: mt.opacity == null ? 1 : mt.opacity };
  if (mt.map && mt.map.image) { try { o.tex = imgURL(mt.map.image, 1024); } catch (e) {} }
  return o;
}
function imgURL(img, max) {
  var w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, s = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85);
}
// whole record -> Promise<{ group, clips, rigged }>, feet on y = 0 when ground is set
function build(rec, opt) {
  opt = opt || {};
  if (rec.file) return parseFile(rec.file.data, rec.file.ext, rec.file).then(function (r) {
    var g = new THREE.Group(); g.add(r.scene); r.scene.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    if (rec.xf) { r.scene.scale.setScalar(rec.xf.s || 1); r.scene.position.fromArray(rec.xf.p || [0, 0, 0]); }
    return { group: g, clips: r.clips, rigged: isRigged(r.scene), root: r.scene };
  });
  var g = new THREE.Group(); (rec.objects || []).forEach(function (o) { g.add(objMesh(o, true)); });
  return Promise.resolve({ group: g, clips: [], rigged: false });
}
function ground(group) { var b = new THREE.Box3().setFromObject(group); if (b.isEmpty()) return 1; group.position.x -= (b.min.x + b.max.x) / 2; group.position.z -= (b.min.z + b.max.z) / 2; group.position.y -= b.min.y; return b.max.y - b.min.y; }
function serialObj(o) { // for IndexedDB: packed faces
  return { name: o.name, pk: MM.pack(meshOf(o)), pos: (o.pos || [0, 0, 0]).slice(), rot: (o.rot || [0, 0, 0]).slice(), scl: (o.scl || [1, 1, 1]).slice(), smooth: !!o.smooth, mat: Object.assign({}, o.mat), mods: Object.assign({ mirror: false, subd: 0 }, o.mods) };
}
export { material, updMaterial, geometry, objMesh, display, meshOf, parseFile, sceneToObjects, isRigged, build, ground, serialObj, imgURL, importers, gltfLoader, tex };
