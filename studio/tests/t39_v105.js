(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={log:[]}; window.confirm=()=>true;
// v105 · owner (Telugu): "editing chesetapudu or vfx edit chesetapudu automatically glitch vachi video or characters
//   kanapadakunda potundi" = while editing / editing VFX the preview glitches and the set + characters disappear (only the
//   2D sky is left). The 3D picture is one WebGL canvas; when the phone takes that context away nothing brought it back.
//   Checks: people + 3D set stay visible through editing (Light / Glow / Hero FX layers, Clip · Stage sheet, Background,
//   Pro studio, key edits, play); NaN / null / string keys never blank a Light or hide a person; a lost context that comes
//   back redraws the set (no stale blank set); a lost context that never comes back is rebuilt (new renderer); while it
//   is lost the people are drawn in 2D instead of vanishing; the GPU pose readers can be released.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t39_v105.js shot.png 915 412   (and 390 844)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id), pv=$('preview');
await HSdrafts.fresh(); await sleep(500);
const rd=document.createElement('canvas'), rx=rd.getContext('2d',{willReadFrequently:true});
const px=()=>{ rd.width=pv.width; rd.height=pv.height; rx.drawImage(pv,0,0); return rx.getImageData(0,0,rd.width,rd.height).data; };
// pixels that belong to the people: preview vs the same frame drawn with nobody in it
const charPx=()=>{ const W=pv.width,Hh=pv.height,t=H.S.time,q=document.createElement('canvas'); q.width=W; q.height=Hh; const x=q.getContext('2d',{willReadFrequently:true});
  const sv=window.chars.slice(); window.chars.length=0; try{ const m=HS3D.mod(); m&&m.invalidate(); H.render(x,W,Hh,t); } finally{ sv.forEach(c=>window.chars.push(c)); const m=HS3D.mod(); m&&m.invalidate(); }
  const A=px(), B=x.getImageData(0,0,W,Hh).data; let n=0; for(let i=0;i<A.length;i+=4) if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>60) n++; return n; };
const green=()=>{ const d=px(); let g=0; for(let i=0;i<d.length;i+=4) if(d[i+1]>d[i+2]+10) g++; return g/(d.length/4); }; // 3D park set: grass + trees
const black=()=>{ const d=px(); let k=0; for(let i=0;i<d.length;i+=4) if(d[i]+d[i+1]+d[i+2]<30) k++; return k/(d.length/4); };
const redraw=async()=>{ await sleep(250); H.drawNow&&H.drawNow(); await sleep(350); };
const seen=async(tag)=>{ await redraw(); const c=charPx(), g=green(), b=black(); o.log.push(tag+' people='+c+' set='+g.toFixed(2)+' black='+b.toFixed(3)+' ready='+HS3D.ready()); return {c,g,b}; };
$('blank').click(); await sleep(800); document.querySelectorAll('.x-scsheet').forEach(x=>x.remove());
$('v3_3d').click(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
ok('3dReady', HS3D.ready());
$('addchar').click(); await sleep(1500); $('padd').click(); await sleep(800);
const man=chars[chars.length-1]; ok('char', !!man);
man.kf={x:[[0.5,0,'io'],[1.5,8,'io'],[2.5,-8,'io'],[4,0,'io']]};
H.seek(0.3); document.querySelector('[data-add="pro_light"]').click(); await sleep(300);
const glowB=document.querySelector('[data-add="pro_glow"]'); if(glowB) glowB.click(); await sleep(200);
MMHERO.add('shock',{ch:man,select:false});
H.seek(2.0); let r=await seen('layers'); ok('peopleWithLayers', r.c>300); ok('setWithLayers', r.g>0.4);
// the owner's screen: the clip's Clip · Stage sheet with Background / Clip colour / Transition
HSlayers.deselect&&HSlayers.deselect(); const cb=document.querySelector('#tlclips .x-clip, #tlclips [data-i]'); if(cb) cb.click(); await sleep(400);
for(const g of ['bg','col','tr']){ const b=document.querySelector('[data-cgo="'+g+'"]'); if(b) b.click(); await sleep(200); }
const bgb=document.querySelector('#bgbox [data-bg]'); if(bgb) bgb.click();
H.seek(2.0); r=await seen('clipStage'); ok('peopleClipStage', r.c>300); ok('setClipStage', r.g>0.4);
HSlayers.select('char',man); await sleep(300); $('mmprobtn').click(); await sleep(900);
HSpro.setKey(man.kf,'s',1.8,1.15); r=await seen('proStudio'); ok('peoplePro', r.c>300);
const dn=document.querySelector('#mmstudio [data-m="done"]'); if(dn) dn.click(); await sleep(500);
H.seek(0); $('play')&&$('play').click(); await sleep(1800); $('play')&&$('play').click(); await sleep(300);
H.seek(2.0); r=await seen('afterPlay'); ok('peopleAfterPlay', r.c>300); ok('setAfterPlay', r.g>0.4);
// --- NaN / null / string keys ---
ok('sampleNaN', HSpro.sample([[0,1,'io'],[1,NaN,'io']],0.5,1)===1 && HSpro.sample([[0,1,'lin'],[1,null,'lin'],[2,3,'lin']],1.5,1)===2.5 && HSpro.sample([[0,'1','io'],[1,'3','io']],0.5,0)===2);
ok('setKeyNaN', HSpro.setKey({},'x',1,NaN)===null && HSpro.setKey({},'x',NaN,1)===null);
const L=objs.find(x=>x.type==='pro_light');
L.kf={s:[[0.1,1,'io'],[0.9,NaN,'io']]}; H.seek(1.5); r=await seen('lightNaN'); ok('lightNaNNotBlack', r.b<0.05 && r.g>0.4); ok('lightNaNFinite', HSproLights().every(l=>isFinite(l.int)&&isFinite(l.x)&&isFinite(l.y)&&isFinite(l.h)));
L.kf={s:[[0.1,1,'io'],[0.9,null,'io']]}; L.a=NaN; H.seek(1.6); r=await seen('lightNull'); ok('lightNullNotBlack', r.b<0.05 && r.g>0.4);
L.a=0.3; L.kf=null;
man.kf={x:[[0.5,0,'io'],[1.5,NaN,'io']], s:[[0.5,1,'io'],[1.5,null,'io']], r:[[0.5,'10','io'],[1.5,'20','io']]};
H.seek(1.7); r=await seen('charNaN'); ok('charNaNVisible', r.c>300);
man.kf={x:[[0.5,0,'io'],[1.5,8,'io'],[2.5,-8,'io'],[4,0,'io']]};
// --- context lost, then given back by the browser ---
const m=HS3D.mod(); const gl=m.glCtx(), ext=gl.getExtension('WEBGL_lose_context'); ok('loseExt', !!ext);
window.__mmGLWait=60000; // no rebuild in this part: the browser gives the context back
H.seek(2.0); await redraw();
ext.loseContext(); await sleep(300);
H.S.v3.cam.zoom=1.15; H.seek(2.1); r=await seen('lost'); // the set key changes while lost (old code kept a blank set)
ok('lostNotReady', HS3D.ready()===false); ok('lostPeople2D', r.c>300);
ext.restoreContext(); await sleep(1200); H.S.v3.cam.zoom=1.15; H.seek(2.1); r=await seen('restored');
ok('restoredReady', HS3D.ready()===true); ok('restoredPeople', r.c>300); ok('restoredSet', r.g>0.4); ok('restoredHow', (window.__mm3dGL||{}).how==='restored');
// --- context lost for good: a new renderer is made ---
window.__mmGLWait=300; const gen0=m.info().gen;
m.glCtx().getExtension('WEBGL_lose_context').loseContext(); await sleep(200);
r=await seen('lostForGood'); ok('lostForGoodPeople2D', r.c>300 || HS3D.ready());
for(let i=0;i<40 && m.info().gen===gen0;i++) await sleep(100);
H.seek(2.2); r=await seen('rebuilt');
ok('rebuiltGen', m.info().gen>gen0 && (window.__mm3dGL||{}).how==='rebuilt' && !m.info().lost); ok('rebuiltReady', HS3D.ready()===true);
ok('rebuiltPeople', r.c>300); ok('rebuiltSet', r.g>0.4);
H.seek(0); $('play')&&$('play').click(); await sleep(1200); $('play')&&$('play').click(); H.seek(2.3); r=await seen('rebuiltPlay'); ok('rebuiltPlayPeople', r.c>300);
window.__mmGLWait=null;
// --- GPU pose readers can be let go (they no longer stay open forever) ---
ok('poseRelease', typeof MMPose.release==='function' && typeof MMV2A.release==='function' && typeof MMPose.hush==='function');
ok('ver', /v10[5-9]|v1[1-9]\d/.test(($('appver')||{}).textContent||'')); // v106: any version from v105 on
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
