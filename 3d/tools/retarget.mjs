import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import fs from 'fs';
const load = p => new Promise((ok,no)=>{const b=fs.readFileSync(p);new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',ok,no);});
const A = await load('/tmp/q/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb');
const B = await load('/tmp/q/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb');
const skOf = g => { let s; g.scene.traverse(o=>{ if(o.isSkinnedMesh) s=o; }); return s; };
const sA = skOf(A), sB = skOf(B);
const map = { root:'root','DEF-hips':'pelvis','DEF-spine.001':'spine_01','DEF-spine.002':'spine_02','DEF-spine.003':'spine_03','DEF-neck':'neck_01','DEF-head':'Head' };
for (const [s,u] of [['L','l'],['R','r']]) {
  Object.assign(map, {[`DEF-shoulder.${s}`]:`clavicle_${u}`,[`DEF-upper_arm.${s}`]:`upperarm_${u}`,[`DEF-forearm.${s}`]:`lowerarm_${u}`,[`DEF-hand.${s}`]:`hand_${u}`,
    [`DEF-thigh.${s}`]:`thigh_${u}`,[`DEF-shin.${s}`]:`calf_${u}`,[`DEF-foot.${s}`]:`foot_${u}`,[`DEF-toe.${s}`]:`ball_${u}`});
  for (const f of ['index','middle','pinky','ring']) for (const k of [1,2,3]) map[`DEF-f_${f}.0${k}.${s}`]=`${f}_0${k}_${u}`;
  for (const k of [1,2,3]) map[`DEF-thumb.0${k}.${s}`]=`thumb_0${k}_${u}`;
}
for (const k of Object.keys(map)) { const s=k.replace(/\./g,''); if (s!==k) { map[s]=map[k]; delete map[k]; } }
const inv = {}; for (const k in map) inv[map[k]] = k;
const bA = n => sA.skeleton.getBoneByName(n), bB = n => sB.skeleton.getBoneByName(n);
for (const k in map) if (!bA(k) || !bB(map[k])) console.error('missing', k, map[k]);
// bind world matrices (mesh space)
const bind = sk => { const m = {}; sk.skeleton.bones.forEach((b,i)=>{ m[b.name] = new THREE.Matrix4().copy(sk.skeleton.boneInverses[i]).invert(); }); return m; };
const BA = bind(sA), BB = bind(sB);
const q = m => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m));
const restLocal = {}; sB.skeleton.bones.forEach(b=>{ restLocal[b.name] = { q: b.quaternion.clone(), p: b.position.clone(), s: b.scale.clone() }; });
const order = []; (function walk(b){ order.push(b); b.children.forEach(c=>{ if(c.isBone) walk(c); }); })(sB.skeleton.bones[0]);
const mixer = new THREE.AnimationMixer(sA);
const want = process.argv.slice(2);
const out = {};
const meshInvA = new THREE.Matrix4();
for (const name of want) {
  const clip = A.animations.find(c=>c.name===name); if (!clip) { console.error('no clip', name); continue; }
  const act = mixer.clipAction(clip); mixer.stopAllAction(); act.reset().play();
  const fps = 30, n = Math.max(2, Math.round(clip.duration*fps)+1), times = [];
  const tr = {}; order.forEach(b=>{ tr[b.name] = { q: [], p: [] }; });
  for (let i=0;i<n;i++) {
    const t = Math.min(clip.duration, i/fps); times.push(+t.toFixed(4));
    act.time = t; mixer.update(0); A.scene.updateMatrixWorld(true);
    meshInvA.copy(sA.matrixWorld).invert();
    const W = {}; // target world (mesh space) matrices
    for (const b of order) {
      const pW = b.parent && b.parent.isBone ? W[b.parent.name] : new THREE.Matrix4();
      const src = inv[b.name] && bA(inv[b.name]);
      let local;
      if (src) {
        const sw = new THREE.Matrix4().multiplyMatrices(meshInvA, src.matrixWorld); // src world in mesh space
        const D = q(sw).multiply(q(BA[src.name]).invert());
        const tq = D.multiply(q(BB[b.name]));
        const lq = q(pW).invert().multiply(tq);
        let lp = restLocal[b.name].p.clone();
        if (b.name === 'pelvis' || b.name === 'root') {
          const sp = new THREE.Vector3().setFromMatrixPosition(sw);
          lp = sp.applyMatrix4(new THREE.Matrix4().copy(pW).invert());
        }
        local = new THREE.Matrix4().compose(lp, lq, restLocal[b.name].s);
        tr[b.name].q.push(...lq.toArray().map(v=>+v.toFixed(5)));
        if (b.name === 'pelvis' || b.name === 'root') tr[b.name].p.push(...lp.toArray().map(v=>+v.toFixed(5)));
      } else local = new THREE.Matrix4().compose(restLocal[b.name].p, restLocal[b.name].q, restLocal[b.name].s);
      W[b.name] = new THREE.Matrix4().multiplyMatrices(pW, local);
    }
  }
  for (const k in tr) { if (!tr[k].q.length) delete tr[k]; else if (!tr[k].p.length) delete tr[k].p; }
  out[name] = { dur: clip.duration, times, tracks: tr };
  console.error(name, n, 'frames');
}
fs.writeFileSync('/tmp/q/ual1_ret.json', JSON.stringify(out));
