(async()=>{const o={};const T=ST.THREE;
// v73 blockbuster hero FX: stuck to bones, screen-space post (shake / impact / heat / dash), time ramps, determinism, save/load
window.__shots=[];
ST.world.mode='color'; ST.world.bg='#10131a'; ST.world.envInt=0.35; ST.applyWorld();
const ground=ST.addObject('mesh',{geo:{prim:'plane',p:{w:40,d:40,seg:1}},mat:Object.assign({},ST.matPresets['Stone'])},{name:'Ground'});
const cube=ST.objects().find(x=>x.userData.st.name==='Cube'); if(cube) cube.visible=false;
const hero=await ST.addObjectAsync('character',{body:'body_m'},'Hero'); hero.userData.st.x={strips:[{clip:'Spell_Simple_Shoot',start:0,len:2.2,speed:1},{clip:'Walk_Loop',start:2.2,len:6,speed:1}]};
ST.applyLook('IMAX hero (teal-orange)'); ST.look.ao.on=false; ST.setShading('Rendered');
const cam=ST.renderCam(); cam.userData.d.dof=false; ST.lookCam=cam; ST.select(null);
const shot=async(name,t)=>{ST.setTime(t);ST.dirty();await ST.frame();ST.renderNow();const R=ST.renderer.domElement,c=document.createElement('canvas');c.width=R.width;c.height=R.height;c.getContext('2d').drawImage(R,0,0);window.__shots.push({name,url:c.toDataURL('image/png')});};
const px=async t=>{ST.setTime(t);ST.dirty();await ST.frame();ST.renderNow();const c=document.createElement('canvas');c.width=64;c.height=36;const g=c.getContext('2d');g.drawImage(ST.renderer.domElement,0,0,64,36);return Array.from(g.getImageData(0,0,64,36).data);};
const dif=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s;};
const add=(k,extra,pos)=>{const v=ST.addObject('vfx',Object.assign({preset:k,start:0},extra||{}),{name:k}); if(pos) v.position.set(...pos); ST.setTime(0); return v;};
const view=(p,t)=>{cam.position.set(...p); cam.lookAt(...t); cam.updateMatrixWorld();};
const id=hero.userData.st.id; o.det={}; o.errs=[];
const cases=[
 ['repulsor',{attach:id,part:'hand_l'},null,[4.5,1.6,3.5],[0,1.2,-2],[1.25]],
 ['chestbeam',{attach:id,part:'chest'},null,[5,1.8,2],[0,1.3,-3],[1.7]],
 ['eyes',{attach:id,part:'eyes'},null,[0.35,1.75,1.1],[0,1.68,0],[1]],
 ['suitup',{target:id,attach:id,part:'chest'},null,[1.6,1.3,3],[0,1,0],[0.9,2.4]],
 ['skybolt',{attach:id,part:'root'},null,[6,4,10],[0,4,0],[0.6]],
 ['landing',{},[0,0,0],[3,2.2,5],[0,0.3,0],[0,0.35]],
 ['slam',{},[0,0,0],[4,3,7],[0,0.5,0],[0.3]],
 ['megablast',{},[0,0,-6],[0,5,22],[0,4,-6],[0.6]],
 ['jets',{attach:id,part:'feet'},null,[4,1.2,1],[0,0.6,-1],[1.08]],
 ['collapse',{},[0,0,-4],[8,6,12],[0,3,-4],[1.2]],
 ['dash',{attach:id,part:'center'},null,[3,1.4,4],[0,1,0],[0.5]],
 ['portalopen',{},[0,1.8,-2],[1.5,1.6,4],[0,1.6,-2],[1.5]],
 ['disc',{attach:id,part:'chest'},null,[-7,3.5,2],[0,1.2,4],[0.5]],
 ['impactframe',{},[0,0,0],[3,2,5],[0,1,0],[0]]
];
for(const [k,ex,pos,cp,ct,times] of cases){
  try{
    const v=add(k,ex,pos); view(cp,ct); hero.visible=true;
    if(k==='megablast'||k==='collapse') hero.visible=false;
    for(const t of times) await shot('v73_'+k+'_'+t,t);
    const a=await px(times[0]), b=await px(times[0]); o.det[k]=dif(a,b);
    if(k==='repulsor'){ ST.setTime(1.25); const hb=ST.partWorld(hero,'hand_l'); const pw=v.userData.pivot.getWorldPosition(new T.Vector3()); o.repulsorToHand=+pw.distanceTo(hb).toFixed(4);
      ST.setTime(3.1); const pw2=v.userData.pivot.getWorldPosition(new T.Vector3()), hb2=ST.partWorld(hero,'hand_l'); o.repulsorFollows=+pw2.distanceTo(hb2).toFixed(4); o.handMoved=+hb.distanceTo(hb2).toFixed(3);}
    if(k==='landing'){ ST.setTime(0); o.landingImpact0=ST.heroPost.impact; o.landingShake0=+ST.heroPost.shake.toFixed(3); ST.setTime(1/30); o.landingImpact1=ST.heroPost.impact; ST.setTime(0.2); o.landingImpactLater=ST.heroPost.impact; }
    if(k==='impactframe'){ const p=await px(0); o.impactBright=p.reduce((s,x,i)=>i%4===3?s:s+x,0)/(p.length*0.75); const q=await px(0.25); o.afterBright=q.reduce((s,x,i)=>i%4===3?s:s+x,0)/(q.length*0.75); }
    if(k==='megablast'){ ST.setTime(0.6); o.heat=ST.heroPost.heat.length; o.megaShake=+ST.heroPost.shake.toFixed(3); }
    if(k==='dash'){ ST.setTime(0.5); o.dash=ST.heroPost.dash.length; }
    ST.removeObject(v);
  }catch(e){o.errs.push(k+': '+e.message);}
}
// time ramp: 1 s → 3 s at 0.25× with 0.3 s ease: scene time at 3 s = 3 − 0.75 × (2 − 0.3) = 1.725
ST.ramps=[{at:1,len:2,speed:0.25,ease:0.3}]; o.ramp3=+ST.sceneTime(3).toFixed(4); o.ramp1=ST.sceneTime(1); o.ramp5=+ST.sceneTime(5).toFixed(4); o.rampMono=true; let prev=-1; for(let t=0;t<5;t+=0.01){const s=ST.sceneTime(t); if(s<prev-1e-9) o.rampMono=false; prev=s;}
ST.setTime(2); o.evalT=+ST.evalT.toFixed(4);
// save / load keeps stuck effects and ramps
const v=add('repulsor',{attach:id,part:'hand_l',aimY:15}); ST.commit('t6');
const P=ST.serialize(); o.savedRamps=P.ramps.length; await ST.deserialize(JSON.parse(JSON.stringify(P)));
const v2=ST.objects().find(x=>x.userData.st.type==='vfx'); o.loadedAttach=!!(v2&&v2.userData.d.attach===id&&v2.userData.d.part==='hand_l'&&v2.userData.d.aimY===15); o.loadedRamps=ST.ramps.length;
ST.ramps=[]; ST.setTime(1); ST.select(v2); ST.refresh();
return o;})()
