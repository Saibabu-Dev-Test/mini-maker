(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v118 · owner 2026-12-18 on his phone with HIS dance clip: "correct ga raledu dance and her body and her hairs and her moves,
//   not even smoothness, lagging somewhere, original video also struking"
//  A version (v118 label, sw mm-v118 caches v118.js, MM118)
//  B REAL read of the owner clip (studio/tests/assets/_v113/clip.mp4, else _v116/v20.webm, 20 s): limbs lifted from her picture
//    (c.mocap.v118), v117 limb lengths kept within ±5 %, a light copy of the video made while reading (≥ 70 % of 1/15 s slots)
//  C POSE ACCURACY against the pose reader's own picture points (every 0.25 s): 2D angle of upper arms / forearms / thighs /
//    shins (deg) + elbows / wrists / knees / ankles / head place vs the hips (torso lengths), the SAME frames made the v117
//    way (no lift) measured too → v118 must beat it (limb angle ≤ 7°, ≤ 75 % of v117; places ≤ 90 % of v117)
//  D LOOK: the hoodie box + straight trouser legs are on (uBag / uLeg2), 24 hair strands, hair still flies on the spin
//  E SMOOTH: side by side ON + 3D, play 4 s at CPU 1x and 4x (CDP throttling, like the phone): the animation clock keeps
//    the wall clock (0.93-1.07), the original is drawn from the copy (0 seeks of a video element, drift p95 ≤ 0.1 s)
//  F no copy (old project): the <video> plays with playbackRate nudges, no seek every frame (≤ 3 or ≤ 1 per 10 frames), clock kept
//  G frames for the eye: original next to the animation (shot_sbsa/b/c.png) + animation alone (shot_an*.png)
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t52_v118.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; const $=id=>document.getElementById(id); window.__shots={};
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v1(1[89]|2\d)/.test($('appver').textContent) && /mm-v1(1[89]|2\d)/.test(sw) && /v118\.js/.test(sw) && !!window.MM118);
await HSdrafts.fresh(); await sleep(300);
const M=await HS3D.load(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
// ---------- B: the real read ----------
let have=false; try{ const ls=await (await fetch('studio/tests/assets/',{cache:'no-store'})).text(); if(/_v113\//.test(ls)){ const ls2=await (await fetch('studio/tests/assets/_v113/',{cache:'no-store'})).text(); have=/clip\.mp4/.test(ls2); } }catch(e){}
const srcUrl=have?'studio/tests/assets/_v113/clip.mp4':'studio/tests/assets/_v116/v20.webm'; o.clip=have?'owner clip':'_v116/v20.webm (owner clip not here; 4 s person.webm is too short for the play checks)';
window.chars.length=0; H.setFrame('9:16'); await sleep(200); window.__v113Keep=1;
const vb=await (await fetch(srcUrl)).blob(), vf=new File([vb],have?'clip.mp4':'v20.webm',{type:have?'video/mp4':'video/webm',lastModified:1});
MMV2A.open(vf); let tr0=performance.now();
for(let i=0;i<3000 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
const c=window.chars[window.chars.length-1]; o.read={secs:+((performance.now()-tr0)/1000).toFixed(1),status:($('v2ast')||{}).textContent, samples:window.__v2aStat&&window.__v2aStat.samples};
try{ $('v2ax').click(); }catch(e){} await sleep(400);
ok('readDone', /Done · 1 person/.test(o.read.status) && !!c && !!c.mocap);
o.read.lift=MM118.stat().lift; o.read.shape=c&&c.v117&&c.v117.shape;
ok('lifted', !!(c && c.mocap.v118===1 && MM118.stat().lift.lifted>=1 && !MM118.stat().lift.err));
ok('limbsKept', !!(c && c.v117 && ['ua','fa','th','sn'].every(k=>Math.abs(c.v117.shape[k]-1)<=0.0501)));
await MM118.waitProxy(c, 20000); o.proxy=MM118.proxyStat(c.vsrc&&c.vsrc.id);
ok('proxyMade', !!(o.proxy && o.proxy.cover>=0.7 && o.proxy.used && Math.max(o.proxy.w,o.proxy.h)<=640 && o.proxy.mb<60));
// ---------- C: pose accuracy ----------
const fr=window.__v113Raw; const asp0=fr.aspect||16/9; const fps=fr.fps;
const W=360,Hh=640, cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const g=cv.getContext('2d',{willReadFrequently:true});
MM115.setView(false); H.S.v3.on=true; H.recompute(); window.__mm3dProbe=1;
const at=async(ch,t)=>{ H.render(g,W,Hh,t); await sleep(15); H.render(g,W,Hh,t+0.00001); return M.probe(ch); };
const SEG=[['uaL',11,13,'upperarm_l','lowerarm_l'],['uaR',12,14,'upperarm_r','lowerarm_r'],['faL',13,15,'lowerarm_l','hand_l'],['faR',14,16,'lowerarm_r','hand_r'],['thL',23,25,'thigh_l','calf_l'],['thR',24,26,'thigh_r','calf_r'],['shL',25,27,'calf_l','foot_l'],['shR',26,28,'calf_r','foot_r']];
const PJ=[['elbL',13,'lowerarm_l'],['elbR',14,'lowerarm_r'],['wriL',15,'hand_l'],['wriR',16,'hand_r'],['kneL',25,'calf_l'],['kneR',26,'calf_r'],['ankL',27,'foot_l'],['ankR',28,'foot_r'],['head',0,'Head']];
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI, wrap=d=>{d=((d+180)%360+360)%360-180;return Math.abs(d);}, mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2], mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN;
const measure=async(ch,shots)=>{ const E=[],P=[],per={}; const dur=Math.min(ch.b-ch.a, fr.length/fps)-0.3; let n=0;
  for(let t=0.25;t<=dur;t+=0.25){ const p=await at(ch,ch.a+t); const i=Math.min(fr.length-1,Math.round(t*fps)); let Q=(fr[i]||[])[0]; for(let d=1;!Q&&d<8;d++) Q=(fr[i-d]||[])[0]||(fr[i+d]||[])[0]; if(!Q||!p||!p.scr) continue;
    const V=k=>[Q.img[k].x*asp0,Q.img[k].y], A=nm=>p.scr[nm]?[p.scr[nm][0]*W/Hh,p.scr[nm][1]]:null; n++;
    for(const s of SEG){ const a=A(s[3]),b=A(s[4]); if(!a||!b) continue; const e=wrap(ang(V(s[1]),V(s[2]))-ang(a,b)); E.push(e); (per[s[0]]=per[s[0]]||[]).push(e); }
    const vh=mid(V(23),V(24)), vs=mid(V(11),V(12)), ah=mid(A('thigh_l'),A('thigh_r')), as=mid(A('upperarm_l'),A('upperarm_r')), tv=Math.hypot(vs[0]-vh[0],vs[1]-vh[1]), ta=Math.hypot(as[0]-ah[0],as[1]-ah[1]);
    for(const q of PJ){ const a=V(q[1]), b=A(q[2]); if(!b) continue; P.push(Math.hypot((a[0]-vh[0])/tv-(b[0]-ah[0])/ta,(a[1]-vh[1])/tv-(b[1]-ah[1])/ta)); }
    if(shots && shots.some(x=>Math.abs(x-t)<1e-6)) window.__shots['an'+t.toFixed(2).replace('.','_')]=cv.toDataURL('image/png'); }
  const s=E.slice().sort((x,y)=>x-y); const pr={}; for(const k in per) pr[k]=+mean(per[k]).toFixed(1);
  return {n, limbMean:+mean(E).toFixed(2), limbP90:+(s[Math.floor(s.length*0.9)]||0).toFixed(1), posMean:+mean(P).toFixed(3), per:pr}; };
if(c){
  o.acc={v118:await measure(c,[2.25,6.25,11.25,18.25])};
  // the same frames made the v117 way (no lift, v117 limb lengths), measured the same way
  const keep=window.chars.slice(); MM118.ST.on=false; const an2=MMV2A.fromFrames(fr, fr.fps, {aspect:fr.aspect, name:fr.name}); const made2=MMV2A.apply(an2, c.a, null); MM118.ST.on=true;
  const c2=made2[0]; c2.o=JSON.parse(JSON.stringify(c.o)); window.chars.length=0; window.chars.push(c2); H.recompute();
  o.acc.v117way=await measure(c2,null); o.acc.v117way.lifted=!!c2.mocap.v118;
  window.chars.length=0; window.chars.push(...keep); H.recompute();
  o.acc.gainLimb=+(1-o.acc.v118.limbMean/o.acc.v117way.limbMean).toFixed(3); o.acc.gainPos=+(1-o.acc.v118.posMean/o.acc.v117way.posMean).toFixed(3);
  ok('poseAccuracy', o.acc.v118.n>=20 && o.acc.v118.limbMean<=7 && o.acc.v118.limbMean<=o.acc.v117way.limbMean*0.75 && o.acc.v118.posMean<=o.acc.v117way.posMean*0.9 && !o.acc.v117way.lifted);
// ---------- D: look ----------
  const p=await at(c,c.a+3); o.look={bag:p&&p.bag, strands:MM115.STR.length, hairOn:MM115.hairOn(c)};
  ok('baggyLook', !!(p && p.bag && p.bag.on && p.bag.bag[1]===1 && p.bag.leg2[1]===1 && p.bag.box[2]>0.05) || !(c.o.topKind==='hoodie' && c.o.pantsFit==='loose'));
  const sp=[]; for(let t=0.2;t<c.b-c.a-0.2;t+=0.1) sp.push([t,MM115.hairSpread(c,t)]); const medS=sp.map(x=>x[1]).sort((a,b)=>a-b)[Math.floor(sp.length/2)];
  o.look.hair={med:+medS.toFixed(3), max:+Math.max(...sp.map(x=>x[1])).toFixed(3)};
  ok('hairFull', MM115.STR.length===24 && (!MM115.hairOn(c) || sp.some(x=>x[1]>medS*1.25)));
  window.__mm3dProbe=0;
// ---------- E: smooth playback, side by side, CPU 1x + 4x ----------
  MM115.setView(true); H.S.v3.on=true; H.recompute(); await sleep(500);
  const seeks={n:0}; const desc=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
  Object.defineProperty(HTMLMediaElement.prototype,'currentTime',{configurable:true,get(){return desc.get.call(this);},set(v){ if(window.__countSeeks && this.tagName==='VIDEO') seeks.n++; return desc.set.call(this,v);} });
  const play=async(rate,ms)=>{ await window.__cpu(rate); H.seek(c.a+1.0); await sleep(600); seeks.n=0; window.__countSeeks=1; const iv=[],dr=[],st=[],px=[]; let last=performance.now(),run=true;
    const loop=(now)=>{ iv.push(now-last); last=now; const vt=window.__v115VidT; if(vt!=null&&H.S.playing) dr.push(Math.abs(vt-MM115.vtime(c,H.S.time))); px.push(window.__v118Px?1:0); st.push([now,H.S.time]); if(run) requestAnimationFrame(loop); };
    const n0=MM118.pst.nudges; $('play').click(); await sleep(150); MM118.driftTake(); requestAnimationFrame(loop); await sleep(ms); run=false; window.__countSeeks=0; const DRW=MM118.driftTake(); $('play').click(); await sleep(250); await window.__cpu(1);
    iv.shift(); const s=iv.slice().sort((a,b)=>a-b), q=x=>+(s[Math.min(s.length-1,Math.floor(s.length*x))]||0).toFixed(1), d=DRW.slice().sort((a,b)=>a-b), dq=x=>d.length?+d[Math.min(d.length-1,Math.floor(d.length*x))].toFixed(3):null;
    const wall=(st[st.length-1][0]-st[0][0])/1000, adv=st[st.length-1][1]-st[0][1];
    return {frames:iv.length, fps:+(iv.length/wall).toFixed(1), p50:q(0.5), p95:q(0.95), max:q(1), hitches:iv.filter(x=>x>2.5*q(0.5)).length, over100:iv.filter(x=>x>100).length, draws:DRW.length, clock:+(adv/wall).toFixed(3), seeks:seeks.n, nudges:MM118.pst.nudges-n0, driftP50:dq(0.5), driftP95:dq(0.95), driftMax:dq(1), proxy:+mean(px).toFixed(2)}; };
  // warm-up: the first frames of the side-by-side view (3D canvas resize, shaders, the first decodes) are one-time costs
  o.warm=await play(1,1500);
  o.play={x1:await play(1,4000), x4:await play(4,4000)};
  ok('clockKeptX1', o.play.x1.clock>=0.93 && o.play.x1.clock<=1.07);
  ok('clockKeptX4', o.play.x4.clock>=0.93 && o.play.x4.clock<=1.07);
  ok('originalFromCopy', o.play.x1.proxy>=0.95 && o.play.x4.proxy>=0.95 && o.play.x1.seeks===0 && o.play.x4.seeks===0);
  ok('originalInSync', o.play.x1.driftP95!=null && o.play.x1.driftP95<=0.1 && o.play.x4.driftP95<=0.1);
// ---------- F: no copy → the <video> with playbackRate nudges ----------
  window.__v118NoIdle=1; const id=c.vsrc.id, P0=MM118.PX.get(id); MM118.PX.delete(id);
  o.warmNoCopy=await play(1,1500); // the <video> is made + loaded here (one time)
  o.play.noCopy=await play(1,4000);
  // the headless software decoder cannot play a 1080p60 video in real time (it falls behind), so only "no seek every
  // frame" + "the animation clock is kept" are checked here; drift is reported (the phone decodes it in hardware)
  ok('videoNudged', o.play.noCopy.proxy===0 && o.play.noCopy.seeks<=Math.max(3, o.play.noCopy.frames/10) && o.play.noCopy.clock>=0.93 && o.play.noCopy.clock<=1.07);
  if(P0) MM118.PX.set(id,P0); window.__v118NoIdle=0; Object.defineProperty(HTMLMediaElement.prototype,'currentTime',desc);
// ---------- G: frames for the eye ----------
  const pv=document.createElement('canvas'); pv.width=360; pv.height=640; const gp=pv.getContext('2d');
  const dur=Math.min(c.b-c.a, fr.length/fps)-0.3;
  for(const [k,tt] of [['a',0.25],['b',0.5],['c',0.8]]){ const t=c.a+dur*tt; H.render(gp,360,640,t); for(let i=0;i<15;i++){ await sleep(60); H.render(gp,360,640,t+0.00001*i); if(Math.abs((window.__v115VidT||0)-MM115.vtime(c,t))<0.07) break; } window.__shots['sbs'+k]=pv.toDataURL('image/png'); }
  o.stat=MM118.stat().px;
}
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
