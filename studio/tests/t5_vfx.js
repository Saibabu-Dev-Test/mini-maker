(async()=>{const o={};const T=ST.THREE;
ST.world.mode='color'; ST.world.bg='#07080c'; ST.world.envInt=0.15; ST.applyWorld();
const sun=ST.objects().find(x=>x.isDirectionalLight); sun.intensity=0.4;
const keys=Object.keys(ST.vfxPresets); o.presets=keys.length;
const made=[]; keys.forEach((k,i)=>{const v=ST.addObject('vfx',{preset:k,start:0}); v.position.set((i%4-1.5)*4, (k==='lightning'?5:(['beam','blast','portal','shield'].includes(k)?1.2:0)), Math.floor(i/4)*-4); made.push(v);});
ST.commit('fx');
ST.applyLook('Blockbuster'); ST.look.grade.letterbox=0; ST.setShading('Rendered');
const cam=ST.renderCam(); cam.position.set(0,7,12); cam.lookAt(0,1,-6); cam.userData.d.dof=false; ST.lookCam=cam; ST.select(null);
const px=async t=>{ST.setTime(t); ST.dirty(); await ST.frame(); await ST.frame(); const c=document.createElement('canvas'); c.width=64;c.height=36; const g=c.getContext('2d'); ST.renderNow(); g.drawImage(ST.renderer.domElement,0,0,64,36); return Array.from(g.getImageData(0,0,64,36).data);};
const a=await px(0.6), b=await px(1.3), a2=await px(0.6);
let diff=0, same=0; for(let i=0;i<a.length;i++){diff+=Math.abs(a[i]-b[i]); same+=Math.abs(a[i]-a2[i]);} o.diffTimes=diff; o.sameTimeDiff=same;
o.bright=a.reduce((s,v,i)=>i%4===3?s:s+v,0)/(a.length*0.75);
ST.setTime(0.6); ST.dirty();
return o;})()
