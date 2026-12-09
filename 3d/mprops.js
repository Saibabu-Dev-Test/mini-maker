/* Mini Maker v63 - 3D models placed in the animation (objects of type "m3d").
   ob = { type: "m3d", mid ("lib:<key>" or a My-models id), name, x, y (feet, % of frame), s (size %), rot (yaw deg), clip, a, b, pic }
   Drawn in the 3D character scene (same camera, lights and shadows as the people), a pure function of timeline time,
   so preview and MP4 export match. Rigged models play their own clips or Mini Maker's clips ("mm:<name>") when the bones match. */
import * as THREE from "./three.module.min.js";
import { build, ground } from "./mbuild.js";
import * as store from "./mstore.js";
import { make } from "./library.js";

var INST = new Map(), REC = new Map(), pending = 0;
function rec(mid) {
  if (REC.has(mid)) return REC.get(mid);
  var p = mid && mid.indexOf("lib:") === 0 ? Promise.resolve(make(mid.slice(4))) : store.get(mid).then(function (r) {
    if (r && r.objects) { r.objects = r.objects.map(function (o) { return Object.assign({}, o); }); }
    return r;
  });
  REC.set(mid, p); return p;
}
function forget(mid) { if (mid) REC.delete(mid); INST.forEach(function (it, ob) { if (!mid || ob.mid === mid) { if (it.group && it.group.parent) it.group.parent.remove(it.group); INST.delete(ob); } }); }
function inst(ob, scene, onReady) {
  var it = INST.get(ob);
  if (it && it.mid === ob.mid) return it;
  if (it && it.group && it.group.parent) it.group.parent.remove(it.group);
  it = { mid: ob.mid, state: "loading", group: null }; INST.set(ob, it); pending++;
  rec(ob.mid).then(function (r) {
    if (!r) throw new Error("model not found");
    return build(r).then(function (b) {
      var holder = new THREE.Group(), inner = new THREE.Group(); inner.add(b.group); holder.add(inner);
      it.h = ground(b.group); it.group = holder; it.clips = b.clips || []; it.root = b.root || b.group; it.rigged = b.rigged; it.state = "ok";
      if (it.clips.length || b.rigged) it.mixer = new THREE.AnimationMixer(it.root);
      holder.visible = false; scene.add(holder);
    });
  }).catch(function (e) { it.state = "err"; it.err = e; if (window.console) console.warn("3D model:", ob.mid, e && e.message); })
    .then(function () { pending--; if (onReady) onReady(); });
  return it;
}
function pick(it, ob, mmClip) {
  var name = ob.clip || ""; if (!name || !it.mixer) return null;
  if (name.indexOf("mm:") === 0) return mmClip ? mmClip(name.slice(3)) : null;
  for (var i = 0; i < it.clips.length; i++) if (it.clips[i].name === name) return it.clips[i];
  return null;
}
function update(scene, t, W, H, groundAt, mmClip, onReady) {
  var obs = (window.objs || []).filter(function (o) { return o && o.type === "m3d" && o.mid; }), live = new Set(obs);
  INST.forEach(function (it, ob) { if (!live.has(ob)) { if (it.group && it.group.parent) it.group.parent.remove(it.group); INST.delete(ob); } });
  var kfAt = window.HSpro && window.HSpro.kfAt;
  obs.forEach(function (ob) {
    var it = inst(ob, scene, onReady); if (it.state !== "ok") return;
    var on = t >= ob.a && t < ob.b; it.group.visible = on; if (!on) return;
    var k = kfAt ? kfAt(ob, t) : null;
    var nx = ((+ob.x || 50) + (k ? k.x : 0)) / 100, ny = ((ob.y == null ? 85 : +ob.y) + (k ? k.y : 0)) / 100;
    var P = groundAt(nx, ny, new THREE.Vector3());
    var s = Math.max(0.01, (+ob.s || 100) / 100 * (k ? k.s : 1));
    it.group.position.set(P.x, (+ob.lift || 0), P.z); it.group.scale.setScalar(s);
    it.group.rotation.set(0, ((+ob.rot || 0) + (k ? k.r : 0)) * Math.PI / 180, 0);
    var op = k ? Math.max(0, Math.min(1, k.o)) : 1;
    if (op !== it.op) { it.op = op; it.group.traverse(function (o) { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.userData.op0 == null) { m.userData.op0 = m.opacity; m.userData.tr0 = m.transparent; } m.opacity = m.userData.op0 * op; m.transparent = m.userData.tr0 || op < 0.999; }); }); }
    // animation: drive the mixer straight from timeline time (no wall clock)
    var clip = pick(it, ob, mmClip);
    if (clip !== it.clip) { if (it.act) it.act.stop(); it.act = clip ? it.mixer.clipAction(clip) : null; if (it.act) it.act.play(); it.clip = clip; }
    if (it.act) { var d = Math.max(1e-3, clip.duration), lt = Math.max(0, t - ob.a) * (+ob.spd || 1); it.act.time = lt % d; it.mixer.update(0); }
  });
}
function busy() { return pending > 0; }
// test hook: how many placed models are loaded and visible
function stats() { var o = { n: 0, ok: 0, vis: 0, err: 0 }; INST.forEach(function (it) { o.n++; if (it.state === "ok") o.ok++; if (it.state === "err") o.err++; if (it.group && it.group.visible) o.vis++; }); return o; }
export { update, forget, busy, stats };
