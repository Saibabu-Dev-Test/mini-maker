# Rebuilding the 3D assets

Node 18+, in a scratch folder: `npm i three@0.170.0 @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp`

1. Download (all CC0): Universal Animation Library Standard and UAL2 Standard zips from OpenGameArt, Universal Base Characters Standard from quaternius.itch.io. Unzip under /tmp/q (paths are at the top of each script).
2. `node retarget.mjs Idle_Loop Walk_Loop Jog_Fwd_Loop Sprint_Loop Jump_Start Jump_Loop Jump_Land Dance_Loop Sitting_Enter Sitting_Idle_Loop Sitting_Exit PickUp_Table Idle_Talking_Loop Punch_Jab Punch_Cross Punch_Enter Hit_Chest Hit_Head Death01 Roll Crouch_Idle_Loop Spell_Simple_Shoot Interact Swim_Fwd_Loop` - UAL1 clips onto the UE rig (world-space delta from the shared bind pose).
3. `node build_anims.mjs` - anims.glb (UAL2 clips kept as-is + retargeted UAL1, rotations only + pelvis/root translation, meshopt).
4. `node build_body.mjs` - body_m.glb / body_f.glb (body + head-rigged hair meshes, textures 1024/256 webp, no normal/roughness maps, meshopt).
