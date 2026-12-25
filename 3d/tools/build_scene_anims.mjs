// v127: extra CC0 clips for the 3D Scene mode -> 3d/scene_anims.glb (same UE rig as anims.glb, no retarget needed)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, prune, dedup, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const SRC = process.env.SRC || '../src';
const KEEP = { 'UAL1.glb': ['Kick','Turn90_L','Turn90_R','GroundSit_Enter','GroundSit_Idle_Loop','GroundSit_Exit','Celebration','Counter_Angry','Idle_LookAround_Loop'],
               'UAL2.glb': ['Turn180_L','Turn180_R','Surprise'] };
const main = await io.read(SRC + '/UAL1.glb'); const root = main.getRoot();
for (const a of root.listAnimations()) if (!KEEP['UAL1.glb'].includes(a.getName())) { a.listSamplers().forEach(s=>{const i=s.getInput(),o=s.getOutput();s.dispose();}); a.listChannels().forEach(c=>c.dispose()); a.dispose(); }
const nodes = {}; root.listNodes().forEach(n => nodes[n.getName()] = n);
const buf = root.listBuffers()[0];
// copy UAL2 clips by node name
const d2 = await io.read(SRC + '/UAL2.glb');
for (const a of d2.getRoot().listAnimations()) {
  if (!KEEP['UAL2.glb'].includes(a.getName())) continue;
  const na = main.createAnimation(a.getName());
  for (const ch of a.listChannels()) {
    const n = nodes[ch.getTargetNode().getName()]; if (!n) continue;
    const s = ch.getSampler();
    const i = main.createAccessor().setType('SCALAR').setArray(s.getInput().getArray().slice()).setBuffer(buf);
    const o = main.createAccessor().setType(s.getOutput().getType()).setArray(s.getOutput().getArray().slice()).setBuffer(buf);
    const ns = main.createAnimationSampler().setInput(i).setOutput(o).setInterpolation(s.getInterpolation());
    na.addSampler(ns).addChannel(main.createAnimationChannel().setTargetNode(n).setTargetPath(ch.getTargetPath()).setSampler(ns));
  }
}
for (const a of root.listAnimations()) for (const ch of a.listChannels()) {
  const n = ch.getTargetNode().getName(), p = ch.getTargetPath();
  if (p === 'scale' || (p === 'translation' && n !== 'pelvis' && n !== 'root')) { const s = ch.getSampler(); ch.dispose(); s.dispose(); }
}
for (const n of root.listNodes()) { if (n.getMesh()) n.setMesh(null); if (n.getSkin()) n.setSkin(null); }
root.listSkins().forEach(s => s.dispose()); root.listMeshes().forEach(m => m.dispose());
root.listTextures().forEach(t => t.dispose()); root.listMaterials().forEach(m => m.dispose());
for (const acc of root.listAccessors()) if (acc.listParents().filter(p => p !== root).length === 0) acc.dispose();
await main.transform(resample({ tolerance: 2e-4 }), dedup(), prune({ keepLeaves: true, keepAttributes: false }));
console.log('anims:', root.listAnimations().map(a => a.getName() + ':' + a.listChannels().length).join(','));
const orph=()=>{let k=0;for (const acc of root.listAccessors()) if (acc.listParents().every(p => p === root || (p.propertyType==='AnimationSampler' && p.listParents().every(q=>q===root)))) {acc.dispose();k++;} return k;};
console.log('orphans',orph());
await io.write('plain.glb', main); console.log('plain', fs.statSync('plain.glb').size);
await main.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
console.log('orphans2',orph());
await io.write('scene_anims.glb', main);
console.log(fs.statSync('scene_anims.glb').size);
