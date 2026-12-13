(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v99 test · Team Shakti hero powers in 3D (owner: "superpower heroes still not fixed properly"):
//   (1) the power hand is stable from frame to frame (no jumping between hands while walking / facing the camera) and the
//       effect sits exactly on it; (2) effects keep their size while the hero flies (body horizontal); (3) eye beams start at
//       the 3D face's eyes (between the head top and the chest, not at the chin); (4) blast / laser / fireball / ice aim at the
//       person in front of the hero (chest / head) and stop there, nobody behind is picked; (5) a flyer near the frame edge stays
//       in the picture (whole body, not only the head); (6) same time twice = same pixels, preview = export.
//   python3 studio/tests/run.py index.html studio/tests/t32_v99.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(600); }
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
$('tab-director').click(); await sleep(200);
MMDIR.state().mode='3d';
const PL=MMDIR.offline('Vajra waves on the road. Andhakar waves on the road.',[{name:'Vajra',type:'man',clothes:'casual'},{name:'Andhakar',type:'man',clothes:'casual'}]); PL.scenes.forEach(sc=>sc.shots.forEach(sh=>{ sh.shot='wide'; sh.camera='static'; })); MMDIR.setPlan(PL,'test'); // v100: both people in a wide still shot (the offline story gives one mid shot per person)
ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
$('tab-edit').click(); await sleep(300);
const V=chars.find(x=>x.name==='Vajra'), A=chars.find(x=>x.name==='Andhakar'); ok('cast', !!V && !!A);
const a0=Math.max(V.a,A.a); V.a=A.a=a0; V.b=A.b=a0+10; V.x=0.3; A.x=0.72; delete V.flip; delete A.flip; H.S.v3.ck={};
if(H.clips()[0] && H.clips()[0].b<a0+10) { H.clips()[0].b=a0+10.5; } H.recompute&&H.recompute(); H.durSync&&H.durSync(); HSlayers.draw(); await sleep(300);
const W=360, Hh=640;
// v100: the second person's 3D body loads on its first frame: wait until both are posed
for(let k=0;k<60;k++){ const q=document.createElement('canvas'); q.width=W; q.height=Hh; H.render(q.getContext('2d'),W,Hh,a0+2.5); if(HS3D.anchor(V,a0+2.5)&&HS3D.anchor(A,a0+2.5)) break; await sleep(250); }
const R=async(t,w,h)=>{ const q=document.createElement('canvas'); q.width=w||W; q.height=h||Hh; const x=q.getContext('2d',{willReadFrequently:true}); H.render(x,q.width,q.height,t); return x; };
const px=x=>x.getImageData(0,0,x.canvas.width,x.canvas.height).data, diff=(P,Q)=>{ let d=0; for(let k=0;k<P.length;k+=4) d+=Math.abs(P[k]-Q[k])+Math.abs(P[k+1]-Q[k+1])+Math.abs(P[k+2]-Q[k+2]); return d/(P.length/4); };
// face the camera-right side (towards Andhakar): Vajra walks in place, Andhakar stands
V.acts=[{act:'Walk',dir:'lr',from:0,to:10}]; A.acts=[];
const blast=MMHERO.add('blast',{ch:V}); ok('fxAdded', !!blast); blast.a=a0+1; blast.b=a0+4;
// 1 · stable power hand while walking
let sides=new Set(), off=0, n=0;
for(let k=0;k<20;k++){ const t=a0+1+k*0.13; await R(t); const AN=HS3D.anchor(V,t); if(!AN) continue; n++; sides.add(AN.side); const F=MMHERO.figure(blast,t,W,Hh,null,blast.pa); off=Math.max(off,Math.hypot(F.hdx-AN.hand[0]*W,F.hdy-AN.hand[1]*Hh)); }
o.hand={frames:n, sides:[...sides], off:+off.toFixed(2)}; ok('handStable', n>=18 && sides.size===1 && off<0.5);
// 2 · size kept while flying
const t2=a0+2; await R(t2); const Fs=MMHERO.figure(blast,t2,W,Hh,null,blast.pa);
V.acts=[{act:'Fly',dir:'lr',from:0,to:10}]; await R(a0+3); const Ff=MMHERO.figure(blast,a0+3,W,Hh,null,blast.pa); const AF=HS3D.anchor(V,a0+3);
o.size={stand:+Fs.U.toFixed(1), fly:+Ff.U.toFixed(1), feetHead:AF?+(((AF.feet[1]-AF.head[1])*Hh/0.93)).toFixed(1):null};
ok('flySizeKept', Ff.U>Fs.U*0.75 && Ff.U<Fs.U*1.3);
// 5 · a flyer near the right edge keeps the whole body in the picture
V.x=0.95; await R(a0+3.5,640,360); const AE=HS3D.anchor(V,a0+3.5); // v100: in a wide frame (in the 9:16 frame a lying flyer is wider than the picture; then the body is centred)
if(AE){ const xs=[AE.feet[0],AE.hand[0],AE.head[0],AE.top[0]]; o.edge=xs.map(v=>+v.toFixed(3)); ok('flyerInFrame', xs.every(v=>v>0.02&&v<0.98)); } else ok('flyerInFrame', false);
V.x=0.3; V.acts=[]; 
// 3 · eyes on the face: between the head top and the chest, near the head's middle
const t3=a0+2.5; await R(t3); const AH=HS3D.anchor(V,t3);
o.face=AH&&{top:AH.top.map(v=>+v.toFixed(3)), eyes:AH.eyes.map(v=>+v.toFixed(3)), hc:AH.hc.map(v=>+v.toFixed(3)), head:AH.head.map(v=>+v.toFixed(3)), chest:AH.chest.map(v=>+v.toFixed(3))};
ok('eyesOnFace', !!AH && AH.top[1]<AH.eyes[1] && AH.eyes[1]<AH.head[1]+0.002 && AH.eyes[1]<AH.chest[1] && Math.abs(AH.eyes[0]-AH.hc[0])<0.03);
const laser=MMHERO.add('laser',{ch:V}); laser.a=a0+2; laser.b=a0+4; await R(t3); /* v100: adding a layer redraws the playhead time, draw t3 again */ const FL=MMHERO.figure(laser,t3,W,Hh,null,laser.pa);
ok('laserFromEyes', Math.abs(FL.ey-AH.eyes[1]*Hh)<0.5 && Math.abs(FL.ex-AH.eyes[0]*Hh*W/Hh)<0.5);
// 4 · aim at the person in front (chest for the blast, head for the laser); nobody behind is picked
await R(t3); const AA=HS3D.anchor(A,t3), FB=MMHERO.figure(blast,t3,W,Hh,null,blast.pa), TG=MMHERO.aim(blast,t3,W,Hh,FB,blast.pa);
o.aim=TG&&{x:+TG.x.toFixed(1),y:+TG.y.toFixed(1),chest:[+(AA.chest[0]*W).toFixed(1),+(AA.chest[1]*Hh).toFixed(1)], d:FB.d};
ok('aimsAtChest', !!TG && !!AA && Math.abs(TG.x-AA.chest[0]*W)<0.5 && Math.abs(TG.y-AA.chest[1]*Hh)<0.5);
// the beam ends at the target: pixels just past Andhakar (towards the frame edge) are not lit by the beam
const beamAt=async(on)=>{ blast.pa.aim=on; const x=await R(t3+0.4); return x; };
const xa=await beamAt(true), xb=await beamAt(false); delete blast.pa.aim;
const pxAt=(x,X,Y)=>{ const d=x.getImageData(Math.round(X),Math.round(Y),1,1).data; return d[0]+d[1]+d[2]; };
const beyondX=Math.min(W-2, TG.x+(W-TG.x)*0.6), hy=FB.hdy;
o.beyond={aimed:pxAt(xa,beyondX,hy), straight:pxAt(xb,beyondX,hy)};
ok('beamStopsAtTarget', o.beyond.aimed<o.beyond.straight || o.beyond.straight<200);
// a target behind the hero is ignored: Vajra faces right, put Andhakar to his left
A.x=0.08; await R(t3); const FB2=MMHERO.figure(blast,t3,W,Hh,null,blast.pa), TG2=MMHERO.aim(blast,t3,W,Hh,FB2,blast.pa); o.behind={d:FB2.d, tg:!!TG2};
ok('noTargetBehind', FB2.d===1 ? !TG2 : true); A.x=0.72;
// explicit target by uid works even off the facing side
blast.pa.tgt=A.uid; A.x=0.08; await R(t3); const TG3=MMHERO.aim(blast,t3,W,Hh,MMHERO.figure(blast,t3,W,Hh,null,blast.pa),blast.pa); ok('explicitTarget', !!TG3); delete blast.pa.tgt; A.x=0.72;
// fireball / ice aimed too
const fb=MMHERO.add('fireball',{ch:V}); fb.a=a0+5; fb.b=a0+7; const ic=MMHERO.add('ice',{ch:V}); ic.a=a0+7.2; ic.b=a0+9;
let errs=0; for(const t of [a0+5.2,a0+5.8,a0+6.6,a0+7.4,a0+8.2]){ try{ await R(t); }catch(e){ errs++; o.renderErr=String(e); } } ok('aimedFxDraw', errs===0);
// 6 · pure function of time + preview = export
const p1=px(await R(a0+5.8)), p2=px(await R(a0+5.8)); o.same=+diff(p1,p2).toFixed(3); ok('sameTimeSamePixels', o.same<0.01);
const e1=px(await R(a0+3,320,180)); H.S.hq=true; const e2=px(await R(a0+3,320,180)); H.S.hq=false; o.exportVsPreview=+diff(e1,e2).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
H.seek(t3+0.4); await sleep(400);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
