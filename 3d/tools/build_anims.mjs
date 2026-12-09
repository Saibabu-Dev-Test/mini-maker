import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { resample, prune, dedup, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read('/tmp/q/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb');
const root = doc.getRoot();
const KEEP2 = ['Idle_FoldArms_Loop','Idle_No_Loop','Yes','Idle_TalkingPhone_Loop','Hit_Knockback','LayToIdle','Melee_Hook','Idle_Shield_Loop','Sword_Block','Consume','Chest_Open','NinjaJump_Start','NinjaJump_Idle_Loop','NinjaJump_Land','A_TPose'];
for (const a of root.listAnimations()) { if (!KEEP2.includes(a.getName())) a.dispose(); }
const nodes = {}; root.listNodes().forEach(n => nodes[n.getName()] = n);
const buf = root.listBuffers()[0];
const R = JSON.parse(fs.readFileSync('/tmp/q/ual1_ret.json'));
for (const name in R) {
  const c = R[name], anim = doc.createAnimation(name);
  const inp = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(c.times)).setBuffer(buf);
  for (const bn in c.tracks) {
    const tr = c.tracks[bn], node = nodes[bn]; if (!node) { console.error('no node', bn); continue; }
    const add = (path, arr, type) => { const out = doc.createAccessor().setType(type).setArray(new Float32Array(arr)).setBuffer(buf);
      const s = doc.createAnimationSampler().setInput(inp).setOutput(out).setInterpolation('LINEAR');
      anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s)); };
    add('rotation', tr.q, 'VEC4'); if (tr.p) add('translation', tr.p, 'VEC3');
  }
}
// drop translation/scale channels except root/pelvis translation
for (const a of root.listAnimations()) for (const ch of a.listChannels()) {
  const n = ch.getTargetNode().getName(), p = ch.getTargetPath();
  if (p === 'scale' || (p === 'translation' && n !== 'pelvis' && n !== 'root')) { const s = ch.getSampler(); ch.dispose(); s.dispose(); }
}
// remove mesh + skin, keep the skeleton nodes
for (const n of root.listNodes()) { if (n.getMesh()) n.setMesh(null); if (n.getSkin()) n.setSkin(null); }
root.listSkins().forEach(s => s.dispose()); root.listMeshes().forEach(m => m.dispose());
await doc.transform(resample({ tolerance: 2e-4 }), dedup(), prune({ keepLeaves: true, keepAttributes: false }));
console.log('anims:', root.listAnimations().map(a => a.getName()).join(','));
const plain = '/tmp/q/anims_plain.glb'; await io.write(plain, doc);
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write('/tmp/q/anims.glb', doc);
console.log(fs.statSync(plain).size, fs.statSync('/tmp/q/anims.glb').size);
