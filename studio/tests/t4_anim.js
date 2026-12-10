(async()=>{const o={};const T=ST.THREE;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let dl=[]; ST.download=(b,n)=>dl.push([n,b.size]);
const c=ST.objects().find(x=>x.userData.st.name==='Cube'); ST.select(c);
ST.setTime(0); c.position.set(-2,0.5,0); ST.keySel(); ST.setTime(2); c.position.set(2,0.5,0); c.rotation.y=Math.PI; ST.keySel();
ST.setTime(1); o.mid=+c.position.x.toFixed(3); o.midRot=+c.rotation.y.toFixed(3);
const K=ST.anim.k[c.userData.st.id]; K.px[0].e='linear'; ST.setTime(0.5); o.linQ=+c.position.x.toFixed(3);
K.px[0].e='bounce'; ST.setTime(1.5); o.bounce=+c.position.x.toFixed(3);
ST.showTab('animate'); o.keyRows=document.querySelectorAll('#pane select').length;
await ST.undo(); await ST.redo(); o.keysAfterUndo=ST.keyTimes(ST.byId(c.userData.st.id)).length;
// path follow
const p=ST.addObject('path',{}); ST.commit('path'); const s=ST.addObject('mesh',{geo:{prim:'sphere',p:{r:0.3}},mat:{}}); s.userData.st.x={follow:{path:p.userData.st.id,start:0,end:4,orient:true,ease:'linear'}};
ST.setTime(0); const a0=s.position.toArray(); ST.setTime(4); const a1=s.position.toArray(); o.path=[a0.map(v=>+v.toFixed(2)),a1.map(v=>+v.toFixed(2))];
// character
const it=ST.addItems.find(x=>x[0]==='Characters')[1][0][1]; const ch=await it(); ch.position.set(0,0,-2); ST.select(ch);
ch.userData.st.x.strips=[{clip:'Idle_Loop',start:0,len:1,speed:1},{clip:'Walk_Loop',start:1,len:2,speed:1}];
const ua=ch.getObjectByName('upperarm_l'); ST.setTime(0.2); const q1=ua.quaternion.clone(); ST.setTime(2); const q2=ua.quaternion.clone(); o.charAnim=+q1.angleTo(q2).toFixed(3);
ST.setTime(2); const qa=ua.quaternion.clone(); ST.setTime(0.2); ST.setTime(2); o.deterministic=+qa.angleTo(ua.quaternion).toFixed(6);
ST.commit('char');
// pose mode key
ST.setMode('pose'); o.poseMode=ST.mode; const b=ch.getObjectByName('Head'); 
// auto-rig on an imported static model (use the cube as GLB through exporter? use a capsule exported)
ST.setMode('object');
const cap=ST.addObject('mesh',{geo:{prim:'capsule',p:{r:0.3,h:1.2}},mat:{}}); cap.scale.set(1,1.2,1);
// export capsule as GLB then import as model
let blob=null; ST.download=(bb,n)=>{blob=bb;}; ST.select(cap); await ST.exportGLB(true); ST.download=(b,n)=>dl.push([n,b.size]);
const m=await ST.importModel(new File([blob],'capsule.glb')); m.position.set(3,0,-2); ST.autoRig(m); o.rigged=!!m.userData.skin; o.rigBones=m.userData.skin&&m.userData.skin.skeleton.bones.length;
ST.select(m); ST.setMode('pose'); const sp=m.getObjectByName('spine'); sp.rotation.z=0.6; ST.edit; ST.keySel(); ST.setMode('object');
ST.setTime(0); o.boneKey=+sp.rotation.z.toFixed(2);
// weight paint enter/exit
ST.select(m); ST.setMode('weight'); o.wmode=ST.mode; ST.setMode('object');
// reload keeps rig, strips, keys
const P=JSON.parse(JSON.stringify(ST.serialize())); await ST.deserialize(P); o.keysBefore=Object.keys(P.anim.k).map(id=>(ST.byId(id)||{userData:{st:{name:'?'}}}).userData.st.name+':'+Object.keys(P.anim.k[id]).join('/')); o.reload=[ST.objects().length, !!ST.objects().find(x=>x.userData.skin), Object.keys(ST.anim.k).length];
ST.setTime(1); o.midAfterReload=+ST.objects().find(x=>x.userData.st.name==='Cube').position.x.toFixed(3);
await ST.exportGLB(false); o.dl=dl;
// play
ST.togglePlay(); await sleep(600); ST.togglePlay(); o.played=ST.time>1;
ST.select(ST.objects().find(x=>x.userData.st.type==='character')); ST.showTab('animate'); ST.focus(); for(let i=0;i<3;i++) await ST.frame();
return o;})()
