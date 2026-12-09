import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, meshopt, textureCompress, copyToDocument, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs'; import path from 'path';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const BD = '/tmp/q/Universal Base Characters[Standard]/Base Characters/Godot - UE';
const HD = '/tmp/q/Universal Base Characters[Standard]/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)';
for (const [a,b] of [['T_Hair_1_Normal.png','T_Hair_1_Normal_png.png'],['T_Eye_Normal.png','T_Eye_Normal_png.png']]) if (!fs.existsSync(path.join(BD,b))) fs.copyFileSync(path.join(BD,a), path.join(BD,b));
const TEX = +(process.env.TEX || 1024);
async function build(src, hairs, out) {
  const doc = await io.read(path.join(BD, src)); const root = doc.getRoot();
  const skin = root.listSkins()[0]; const jn = skin.listJoints().map(j => j.getName());
  const scene = root.listScenes()[0];
  for (const h of hairs) {
    const hd = await io.read(path.join(HD, h + '.gltf'));
    const hs = hd.getRoot().listSkins()[0], hj = hs.listJoints().map(j => j.getName());
    if (hj.join() !== jn.join()) throw new Error('joint order differs ' + h);
    const mesh = hd.getRoot().listMeshes()[0];
    const map = copyToDocument(doc, hd, [mesh]);
    const m2 = map.get(mesh); m2.setName(h);
    const n = doc.createNode(h).setMesh(m2).setSkin(skin); scene.addChild(n);
  }
  for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setMetallicFactor(0); m.setRoughnessFactor(0.85); }
  await doc.transform(prune(), dedup());
  // resize: body atlas TEX, hair/eyes smaller
  for (const t of root.listTextures()) {
    const nm = t.getURI() || t.getName(); const big = /Superhero/.test(nm); const sz = big ? TEX : /Eye/.test(nm) ? 128 : 256;
    const buf = await sharp(Buffer.from(t.getImage())).resize(sz, sz).webp({ quality: big ? 82 : 78 }).toBuffer();
    t.setImage(new Uint8Array(buf)).setMimeType('image/webp').setURI(path.basename(nm).replace(/\.png$/, '.webp'));
  }
  doc.createExtension((await import('@gltf-transform/extensions')).EXTTextureWebP).setRequired(true);
  console.log(out, 'meshes', root.listMeshes().map(m => m.getName()), 'textures', root.listTextures().map(t => t.getURI()));
  await doc.transform(unpartition(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(out, doc);
  console.log(out, fs.statSync(out).size);
}
await build('Superhero_Male_FullBody.gltf', ['Hair_SimpleParted', 'Hair_Buzzed', 'Hair_Beard'], '/tmp/q/body_m.glb');
await build('Superhero_Female_FullBody.gltf', ['Hair_Long', 'Hair_Buns', 'Hair_BuzzedFemale'], '/tmp/q/body_f.glb');
