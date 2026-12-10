(async()=>{const o={};const T=ST.THREE;
const add=(prim,p,mat,pos,name)=>{const m=ST.addObject('mesh',{geo:{prim,p},mat},{name}); m.position.set(...pos); return m;};
const chrome=add('sphere',{r:0.6,seg:48},Object.assign({},ST.matPresets['Chrome']),[-1.6,0.6,0],'Chrome');
const glass=add('sphere',{r:0.6,seg:48},Object.assign({},ST.matPresets['Glass']),[0,0.6,0.8],'Glass');
const neon=add('torus',{r:0.7,tube:0.07,seg:64},Object.assign({},ST.matPresets['Energy core'],{emissive:'#36c8ff'}),[1.7,0.9,0],'Ring'); neon.rotation.y=0.6;
const suit=add('capsule',{r:0.35,h:0.8},Object.assign({},ST.matPresets['Armour red (metal)']),[0.2,0.75,-1.2],'Suit');
const cube=ST.objects().find(x=>x.userData.st.name==='Cube'); cube.position.set(-0.4,0.5,-2.2); ST.mat.apply(cube.material,Object.assign(cube.material.userData.d,ST.matPresets['Stone']));
const sp=ST.addObject('light',{kind:'spot',intensity:300,angle:22,penumbra:0.5,beam:0.8,beamLen:8,flare:1,color:'#ffd9a8'}); sp.position.set(3,5,2); sp.lookAt(0,0,0); ST.types.light.update(sp);
const ar=ST.addObject('light',{kind:'area',intensity:6,w:3,h:1.2,color:'#9fd0ff'}); ar.position.set(-3,2.5,2); ar.lookAt(0,0.6,0); ST.types.light.update(ar);
ST.world.mode='sky'; ST.world.sky.elev=8; ST.world.sky.azim=200; ST.world.fog.on=true; ST.world.fog.density=0.02; ST.applyWorld();
await new Promise(r=>setTimeout(r,300));
ST.applyLook('Blockbuster'); ST.setShading('Rendered');
const cam=ST.renderCam(); cam.position.set(4.2,1.6,5.2); cam.lookAt(0,0.6,0); cam.userData.d.dof=true; cam.userData.d.focus=6; cam.userData.d.fstop=2;
ST.select(null); ST.lookCam=cam; ST.commit('scene');
for(let i=0;i<4;i++) await ST.frame();
o.objs=ST.objects().length; o.tone=ST.renderer.toneMapping; o.env=!!ST.scene.environment;
// save/load roundtrip keeps look and world
const P=ST.serialize(); o.lookSaved=P.look.preset; o.worldMode=P.world.mode;
return o;})()
