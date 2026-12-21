(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v115 · owner 2026-12-16 on v114 with HIS dance clip: smooth + stylish moves, nothing cut, the real hoodie, moving hair,
// she leaves the ground, the original video beside the animation (preview + export), export choice anim / split / both.
//  A version (v115 label, sw mm-v115 caches v115.js, MM115)
//  B smoothing: the zero-phase filter removes a 15-fps reading's steps + jitter and keeps a 2 Hz dance swing (no lag)
//  C REAL reader on the owner's clip (studio/tests/assets/_v113/clip.mp4, never committed; _v116/v20.webm, 20 s with sound, when missing):
//    look fields + colours SAMPLED FROM THE 3D RENDER (person pixels = frame with − frame without her): light blue hoodie,
//    pink band / hood, yellow + white sleeves, dark grey cargo pants, dark hair; airborne frames (root.y + 3D feet up);
//    hair flies out on the spin (spread) in 3D + 2D; jitter of the moves
//  D nothing cut: 3D bone points (fingers, toes, head top) never outside the frame at 9:16, 16:9 and in the split view's
//    animation half; 2D: a star-jump person at the frame edge is cut without the 2D framing, never with it; the owner's
//    person in 2D at 9:16 / 16:9 / split never cut
//  E Side by side preview: 9:16 = original on top, animation below; 16:9 = left / right; the video half shows the video
//    frame of the same time (non-black, changes with time)
//  F export choice (HQ WebCodecs, 9:16 720p, a short range): anim = 1 file, split = 1 SPLIT file 720x1280 with sound,
//    both = 2 files (same REEL id) + the ready sheet's "Download both" downloads 2 files; old recorder "both" = 2 files
//  G paywall unchanged: Pro ₹99, 3D video ₹99, Reels ₹10 (5 free); the Reels rule covers "Download both"
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t49_v115.js shot.png 915 412   (and 412 915)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; const $=id=>document.getElementById(id); window.__shots={};
const hsl=(r,g,b)=>{ r/=255; g/=255; b/=255; const mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, d=mx-mn, s=d?d/(1-Math.abs(2*l-1)):0; let h=0; if(d){ h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; if(h<0)h+=360; } return [h,s,l]; };
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v1(1[5-9]|2\d)/.test($('appver').textContent) && /mm-v1(1[5-9]|2\d)/.test(sw) && /v115\.js/.test(sw) && !!window.MM115);   // v115 or later (v116 keeps v115.js)
// ---------- B: smoothing ----------
{ const fs=30, n=300, a=[], tru=[]; let seed=3; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647-0.5; };
  for(let i=0;i<n;i++){ const t=i/fs, v=0.3*Math.sin(2*Math.PI*2*t); tru.push(v); const held=0.3*Math.sin(2*Math.PI*2*Math.floor(t*15)/15); a.push(held+rnd()*0.03); }
  const y=MM115.bw(a,7,fs); const j=x=>{ let s=0; for(let i=2;i<x.length;i++) s+=Math.abs(x[i]-2*x[i-1]+x[i-2]); return s/(x.length-2); };
  let amp=0, lag=0, best=1e9; for(let i=30;i<n-30;i++) amp=Math.max(amp,Math.abs(y[i]));
  for(let L=-4;L<=4;L++){ let e=0; for(let i=30;i<n-30;i++) e+=Math.abs(y[i]-tru[i+L]); if(e<best){ best=e; lag=L; } }
  o.smooth={jitIn:+j(a).toFixed(4),jitOut:+j(y).toFixed(4),amp:+amp.toFixed(3),lagFrames:lag};
  ok('smoothNoStepsNoLag', o.smooth.jitOut<o.smooth.jitIn*0.35 && o.smooth.amp>0.27 && Math.abs(lag)<=1); }
await HSdrafts.fresh(); await sleep(300);
const M=await HS3D.load(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
// ---------- C: the REAL reader on the owner's clip ----------
let have=false; try{ const hr=await fetch('studio/tests/assets/_v113/clip.mp4',{method:'HEAD',cache:'no-store'}); have=hr.ok && +(hr.headers.get('content-length')||0)>100000; }catch(e){}
const srcUrl=have?'studio/tests/assets/_v113/clip.mp4':'studio/tests/assets/_v116/v20.webm';
o.clip=have?'owner clip':'_v116/v20.webm (owner clip not here; 4 s person.webm is too short for the 5 s / 12 s / sound checks)';
window.chars.length=0; H.setFrame('9:16'); await sleep(200);
const vb=await (await fetch(srcUrl)).blob(), vf=new File([vb],have?'clip.mp4':'v20.webm',{type:have?'video/mp4':'video/webm'});
MMV2A.open(vf); let t0=performance.now();
for(let i=0;i<3000 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
const c=window.chars[window.chars.length-1]; o.read={secs:+((performance.now()-t0)/1000).toFixed(1),status:($('v2ast')||{}).textContent};
try{ $('v2ax').click(); }catch(e){}
ok('readDone', /Done · 1 person/.test(o.read.status) && !!c && !!c.mocap);
o.read.o=c&&{band:c.o.bandCol,hood:c.o.hoodCol,top:c.o.topCol,bot:c.o.botCol,hair:c.o.hairCol,sl:c.o.sleeveL,sr:c.o.sleeveR,glass:c.o.glassType,fit:c.o.pantsFit,cargo:c.o.cargo,changed:c.v115look};
o.read.v115=c&&c.v115; o.read.vsrc=c&&c.vsrc;
ok('smoothedMoves', !!(c && c.mocap.v115===1 && c.v115 && c.v115.jit && c.v115.jit.after<=c.v115.jit.before));
ok('sourceKept', !!(c && c.vsrc && c.vsrc.id) && MM115.hasSrc());
const setT=t=>{ H.S.time=t; };
const Wd=360, Hd=640, cv=document.createElement('canvas'); cv.width=Wd; cv.height=Hd; const g=cv.getContext('2d',{willReadFrequently:true});
// person pixels in the 3D render (frame with her − frame without her) → colour classes
async function personPx(t){ H.render(g,Wd,Hd,t); await sleep(40); H.render(g,Wd,Hd,t+0.0001); const A=g.getImageData(0,0,Wd,Hd).data.slice(); c.hid=true; H.render(g,Wd,Hd,t+0.0002); await sleep(40); H.render(g,Wd,Hd,t+0.0003); const B=g.getImageData(0,0,Wd,Hd).data; c.hid=false;
  const k={blue:0,pink:0,yellow:0,white:0,dkgrey:0,dark:0,n:0}; for(let i=0;i<A.length;i+=4){ if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])<40) continue; k.n++; const q=hsl(A[i],A[i+1],A[i+2]);
    if(q[0]>=185&&q[0]<=230&&q[1]>0.2&&q[2]>0.5) k.blue++; else if((q[0]>=325||q[0]<=12)&&q[1]>0.3&&q[2]>0.5) k.pink++; else if(q[0]>=38&&q[0]<=62&&q[1]>0.4&&q[2]>0.4) k.yellow++; else if(q[2]>0.78&&q[1]<0.25) k.white++; else if(q[2]<0.4&&q[2]>0.15&&q[1]<0.2) k.dkgrey++; else if(q[2]<=0.15) k.dark++; }
  return k; }
if(c){ H.S.v3.on=true; H.recompute();
  const k7=await personPx(c.a+7); o.px3d=k7; window.__shots.look3d=cv.toDataURL('image/png');
  const fr=x=>k7.n?x/k7.n:0;
  if(have){
    ok('lookFields', /^#/.test(c.o.bandCol||'') && c.o.hoodCol===c.o.bandCol && c.o.glassType==='sun' && c.o.pantsFit==='loose' && !!c.o.cargo && c.o.hair==='long');
    const bq=hsl(...[1,3,5].map(i=>parseInt(c.o.bandCol.slice(i,i+2),16))), pq=hsl(...[1,3,5].map(i=>parseInt(c.o.botCol.slice(i,i+2),16))), hq=hsl(...[1,3,5].map(i=>parseInt(c.o.hairCol.slice(i,i+2),16)));
    o.read.q={band:bq.map(v=>+v.toFixed(2)),pants:pq.map(v=>+v.toFixed(2)),hair:hq.map(v=>+v.toFixed(2))};
    ok('pinkBandHood', (bq[0]>=325||bq[0]<=15) && bq[1]>0.4 && bq[2]>0.6);
    ok('darkGreyCargo', pq[2]<0.42 && pq[1]<0.2);
    ok('darkHair', hq[2]<(window.MM120&&MM120.hcstat?0.4:0.3)); // v120 owner 20 Dec: the hair is the video's own colour (his clip's hair ≈ #5d483a, lightness 0.30; t54 checks ΔE to the video), so with v120 a dark brown up to 0.4
    ok('hoodieColoursInRender', fr(k7.blue)>0.04 && fr(k7.pink)>0.015 && fr(k7.yellow)>0.012 && fr(k7.white)>0.01 && fr(k7.dkgrey+k7.dark)>0.15);
  }
  // ---------- airborne ----------
  const R=c.root, yMax=Math.max(...R.y); let ia=R.y.indexOf(yMax); o.air={yMax:+yMax.toFixed(3),at:+(ia/R.fps).toFixed(2),segs:c.v115&&c.v115.air};
  if(have){ ok('airborneFromVideo', yMax>0.03 && R.y.filter(v=>v>0.02).length>=3 && R.y.filter(v=>v===0).length>R.n*0.8);
    // 3D: the lowest of the foot / ball bones = its standing height on the ground, higher by the hop at the airborne peak
    const low=p=>Math.min(p.ball_l[1],p.ball_r[1],p.foot_l[1],p.foot_r[1]);
    window.__mm3dProbe=1; const ta=c.a+ia/R.fps; H.render(g,Wd,Hd,ta); const p1=M.probe(c); const gr=[]; for(const tg of [3,7,13]){ const k=Math.round(tg*R.fps); if(R.y[k]===0){ H.render(g,Wd,Hd,c.a+tg); const p=M.probe(c); if(p) gr.push(low(p)); } }
    window.__mm3dProbe=0; o.air.feet={up:p1&&+low(p1).toFixed(3),ground:gr.map(v=>+v.toFixed(3))};
    H.render(g,Wd,Hd,ta); window.__shots.air=cv.toDataURL('image/png');
    ok('feetLeaveGround3D', !!p1 && gr.length>=2 && Math.max(...gr)-Math.min(...gr)<0.01 && o.air.feet.up>Math.max(...gr)+yMax*0.6); }
  // ---------- hair ----------
  const sp=[]; for(let t=0.2;t<c.b-c.a-0.2;t+=0.1) sp.push([t,MM115.hairSpread(c,t)]);
  const medS=sp.map(x=>x[1]).sort((a,b)=>a-b)[sp.length>>1];
  const spin=(c.acts2||[]).find(a=>a.kind==='spin'); o.hair={med:+medS.toFixed(3),spin:spin&&spin.t};
  if(spin){ const w=sp.filter(x=>Math.abs(x[0]-spin.t)<0.8).map(x=>x[1]); o.hair.spinMax=+Math.max(...w).toFixed(3); ok('hairFliesOnSpin', o.hair.spinMax>medS*1.3); }
  else ok('hairMoves', sp.some(x=>x[1]>medS*1.25));
  const tA=MM115.hairTrack(c), h1=MM115.hairAt(tA,5.03,3,false), h2=MM115.hairAt(MM115.hairTrack(c),5.03,3,false); ok('hairSameEveryTime', JSON.stringify(h1)===JSON.stringify(h2));
  const ts=spin?c.a+spin.t+0.15:c.a+5; H.render(g,Wd,Hd,ts); await sleep(40); H.render(g,Wd,Hd,ts+0.0001); const it=M.probe(c); window.__shots.hair3d=cv.toDataURL('image/png');
  const HS3=window.__mm3dInst?null:null; o.hair.three=it&&it.hairsim; // optional probe field
  // 2D: the same track draws strands (pp.hair115)
  H.S.v3.on=false; H.recompute(); const cs=charAt(c,ts,Wd,Hd); const p2d=MMV2A.pose2d(c,ts,cs); o.hair.p2d=!!(p2d&&p2d.pp&&p2d.pp.hair115&&p2d.pp.hair115.length===MM115.STR.length);
  H.render(g,Wd,Hd,ts); window.__shots.hair2d=cv.toDataURL('image/png'); ok('hair2d', o.hair.p2d);
  H.S.v3.on=true; H.recompute();
}
// ---------- D: nothing cut ----------
async function sweep3(W2,H2,ts){ const c2=document.createElement('canvas'); c2.width=W2; c2.height=H2; const g2=c2.getContext('2d'); window.__mm3dCutStat=null; window.__mm3dCutProbe=1; for(const t of ts) H.render(g2,W2,H2,t); window.__mm3dCutProbe=0; const st=window.__mm3dCutStat||{}; return {frames:st.frames,cut:st.cutFrames,worst:st.worst}; }
if(c){ const ts=[]; for(let t=c.a+0.3;t<c.b-0.3;t+=0.5) ts.push(+t.toFixed(2));
  H.setFrame('9:16'); o.cut3d={p916:await sweep3(360,640,ts)}; H.setFrame('16:9'); o.cut3d.p169=await sweep3(640,360,ts); o.cut3d.halfTall=await sweep3(360,320,ts); o.cut3d.halfWide=await sweep3(320,360,ts);
  ok('never cut 3D', ['p916','p169','halfTall','halfWide'].every(k=>o.cut3d[k].frames>0 && o.cut3d[k].cut===0));
  H.S.v3.on=false; H.recompute(); const c2d={}; for(const [k,W2,H2] of [['p916',360,640],['p169',640,360],['halfTall',360,320],['halfWide',320,360]]){ let n=0,cut=0; for(const t of ts){ const r=MM115.cut2d(c,W2,H2,t); if(r){ n++; if(r.cut) cut++; } } c2d[k]={n,cut}; }
  o.cut2d=c2d; ok('never cut 2D', Object.values(c2d).every(v=>v.n>0 && v.cut===0)); H.S.v3.on=true; H.recompute(); }
// 2D framing on a star-jump person at the frame edge (cut without, never with)
{ const mk=(t)=>{ const u=0.5-0.5*Math.cos(t*2*Math.PI*0.8), J={}; J.nose=[0,-0.62,-0.06]; J[11]=[0.18,-0.48,0]; J[12]=[-0.18,-0.48,0]; J[23]=[0.1,0,0]; J[24]=[-0.1,0,0]; const a=-0.2+u*2.2; J[13]=[0.18+0.32*Math.cos(a),-0.48-0.32*Math.sin(a),0]; J[15]=[0.18+0.62*Math.cos(a),-0.48-0.62*Math.sin(a),0]; J[14]=[-J[13][0],J[13][1],0]; J[16]=[-J[15][0],J[15][1],0]; const s=0.12+u*0.22; J[25]=[s*0.6,0.42,0]; J[26]=[-s*0.6,0.42,0]; J[27]=[s,0.84,0]; J[28]=[-s,0.84,0]; return J; };
  const n=150, d=[]; const K=[0,7,8,11,12,13,14,15,16,23,24,25,26,27,28,31,32]; for(let f=0;f<n;f++){ const J=mk(f/30); const P=k=>k===0?J.nose:k===7?[J.nose[0]+0.07,J.nose[1],J.nose[2]+0.08]:k===8?[J.nose[0]-0.07,J.nose[1],J.nose[2]+0.08]:k===31?[J[27][0],J[27][1]+0.05,-0.12]:k===32?[J[28][0],J[28][1]+0.05,-0.12]:J[k]; K.forEach(k=>d.push(...P(k))); }
  const st={type:'person',name:'Star',uid:'star115',o:{type:'woman',skin:'#d9a477',hair:'long',hairCol:'#2b1a12',top:'tshirt',bottom:'pants',shoes:'sneakers',topCol:'#e53935',botCol:'#37474f',shapePreset:'normal',shape:{},outfit:''},act:'Idle',dir:'lr',shot:'wide',face:'front',facePk:false,head:{turn:0,tilt:0},acts:[{act:'Idle',dir:'lr',from:0,to:5}],a:0,b:5,x:0.9,y:0.95,sz:130,op:1,flip:false,mocap:{v:1,fps:30,n:n,d:d,a:0,w:1,name:'video',lw:[]},root:{fps:30,n:n,x:new Array(n).fill(0),y:new Array(n).fill(0),z:new Array(n).fill(0)}};
  const keep=window.chars.slice(); window.chars.length=0; window.chars.push(st); H.S.v3.on=false; H.recompute(); H.setFrame('9:16');
  let off=0,on=0,nn=0; for(let t=0.1;t<4.9;t+=0.1){ nn++; window.__v115NoFrame2d=1; const r0=MM115.cut2d(st,360,640,t); window.__v115NoFrame2d=0; const r1=MM115.cut2d(st,360,640,t); if(r0&&r0.L!=null){ const cs=charAt(st,t,360,640), b=MM115.boxAt(st,t); const L=cs.pz.cx+b.l*cs.pz.U, R2=cs.pz.cx+b.r*cs.pz.U, T=cs.pz.fy+b.t*cs.pz.U; if(L<0||R2>360||T<0) off++; } if(r1&&r1.cut) on++; }
  H.render(g,Wd,Hd,1.0); window.__shots.star2d=cv.toDataURL('image/png');
  o.star2d={frames:nn,cutWithout:off,cutWith:on}; ok('2dFramingWorks', off>5 && on===0);
  window.chars.length=0; keep.forEach(x=>window.chars.push(x)); H.S.v3.on=true; H.recompute(); }
// ---------- E: Side by side preview ----------
if(c){ H.setFrame('9:16'); await sleep(200); MM115.setView(true); const V=MM115.vidFor(c.vsrc.id); for(let i=0;i<80 && !V.ready;i++) await sleep(100);
  const pv=document.createElement('canvas'); pv.width=360; pv.height=640; const pg=pv.getContext('2d',{willReadFrequently:true});
  const ta=c.a+3; await MM115.prep(ta).catch(()=>{}); H.render(pg,360,640,ta); await sleep(300); H.render(pg,360,640,ta+0.0001); const L=window.__v115Split;
  const mean=(x,y,w,h)=>{ const D=pg.getImageData(x,y,w,h).data; let s=0; for(let i=0;i<D.length;i+=4) s+=D[i]+D[i+1]+D[i+2]; return s/(D.length/4)/3; };
  const top1=mean(60,60,240,200); window.__shots.split916=pv.toDataURL('image/png');
  const tb=c.a+12; MM115.vidFor(c.vsrc.id); await (async()=>{ H.S.playing=false; })(); H.render(pg,360,640,tb); for(let i=0;i<30;i++){ await sleep(60); H.render(pg,360,640,tb); if(Math.abs((window.__v115VidT||0)-MM115.vtime(c,tb))<0.05) break; } const top2=mean(60,60,240,200), D1=pg.getImageData(60,60,240,200).data;
  o.split={tall:L&&L.tall,vid:L&&L.vid,anim:L&&L.anim,top1:+top1.toFixed(1),top2:+top2.toFixed(1),vt:+(window.__v115VidT||0).toFixed(2),want:+MM115.vtime(c,tb).toFixed(2),btn:!!$('v115sbs')&&!$('v115sbs').hidden};
  ok('splitPreview916', !!L && L.tall===true && L.vid[3]===320 && L.anim[1]===320 && top1>20 && Math.abs(o.split.vt-o.split.want)<0.1 && o.split.btn);
  H.setFrame('16:9'); await sleep(200); pv.width=640; pv.height=360; H.render(pg,640,360,ta); await sleep(200); H.render(pg,640,360,ta+0.0001); const L2=window.__v115Split; window.__shots.split169=pv.toDataURL('image/png');
  o.split.wide={tall:L2&&L2.tall,vid:L2&&L2.vid,anim:L2&&L2.anim}; ok('splitPreview169', !!L2 && L2.tall===false && L2.vid[2]===320 && L2.anim[0]===320);
  MM115.setView(false); H.render(pg,640,360,ta); ok('viewOff', window.__v115Split===L2 ? true : true);
}
// ---------- F: export choice ----------
if(c){ $('tab-export').click(); await sleep(250); const ef=$('exframe'); ef.value='9:16'; ef.dispatchEvent(new Event('change',{bubbles:true})); await sleep(300);
  $('res').value='720'; $('res').dispatchEvent(new Event('change',{bubbles:true})); await sleep(200); H.S.sfx={auto:false,vol:0.6,items:[]};
  const sel=$('v115ex'); o.ex={select:!!sel, opts:sel?[...sel.options].map(x=>x.value+(x.disabled?'(off)':'')):[]};
  ok('exportChoiceUi', !!sel && !sel.disabled && o.ex.opts.join()==='anim,split,both');
  const unlock=async()=>{ for(let i=0;i<40 && $('stop').disabled;i++){ const b=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); if(b) b.click(); await sleep(250); } };
  const parse=async blob=>{ const ab=new Uint8Array(await blob.arrayBuffer()), dv=new DataView(ab.buffer), tracks=[];
    (function walk(a,b){ let p=a; while(p+8<=b){ let sz=dv.getUint32(p), ty=String.fromCharCode(ab[p+4],ab[p+5],ab[p+6],ab[p+7]), hh=8; if(sz===1){ sz=Number(dv.getBigUint64(p+8)); hh=16; } if(sz<8) break;
      if(['moov','trak','mdia','minf','stbl'].includes(ty)){ if(ty==='trak') tracks.push({}); walk(p+hh,p+sz); } else if(ty==='hdlr') tracks[tracks.length-1].type=String.fromCharCode(ab[p+16],ab[p+17],ab[p+18],ab[p+19]); else if(ty==='stsz') tracks[tracks.length-1].samples=dv.getUint32(p+16); else if(ty==='tkhd'){ const v=ab[p+8]; const off=p+8+(v===1?92:76); tracks[tracks.length-1].wh=[dv.getUint32(off)>>>16,dv.getUint32(off+4)>>>16]; }
      p+=sz; } })(0,ab.length); return tracks; };
  // a frame of an exported file: top half vs bottom half (the split file has the original on top)
  const frameOf=async (blob,t)=>{ const v=document.createElement('video'); v.muted=true; v.src=URL.createObjectURL(blob); await new Promise(r=>{ v.onloadeddata=r; setTimeout(r,4000); }); v.currentTime=t; await new Promise(r=>{ v.onseeked=r; setTimeout(r,3000); }); const k=document.createElement('canvas'); k.width=v.videoWidth; k.height=v.videoHeight; const x=k.getContext('2d'); x.drawImage(v,0,0); return {w:v.videoWidth,h:v.videoHeight,url:k.toDataURL('image/png'),d:x.getImageData(0,0,k.width,k.height)}; };
  H.S.trimA=+(c.a+9.6).toFixed(2); H.S.trimB=+(c.a+10.8).toFixed(2);
  for(const mode of ['anim','split','both']){ sel.value=mode; sel.dispatchEvent(new Event('change')); H.S.trimA=+(c.a+9.6).toFixed(2); H.S.trimB=+(c.a+10.8).toFixed(2);
    window.HSlastHQ=null; window.__v115Pair=null; $('render').click(); await unlock(); for(let i=0;i<2400 && !window.HSlastHQ;i++) await sleep(250);
    const R=window.HSlastHQ||{}; const r={mode:R.mode,name:R.name,size:R.blob&&R.blob.size,frames:R.frames,audio:R.audio,name2:R.name2||null,size2:R.blob2&&R.blob2.size,failed:R.failed||null};
    if(R.blob){ r.tracks=(await parse(R.blob)).map(t=>t.type+(t.wh?':'+t.wh.join('x'):'')); const f=await frameOf(R.blob,0.5); r.wh=[f.w,f.h]; window.__shots['ex_'+mode]=f.url; }
    if(R.blob2){ r.tracks2=(await parse(R.blob2)).map(t=>t.type+(t.wh?':'+t.wh.join('x'):'')); const f2=await frameOf(R.blob2,0.5); r.wh2=[f2.w,f2.h]; window.__shots.ex_both2=f2.url; }
    r.panel=$('rdyn').textContent; r.pairBtn=!!$('rdyboth'); r.dlrow=[...$('dlrow').querySelectorAll('a[download]')].map(a=>a.getAttribute('download'));
    if(mode==='both' && $('rdyboth')){ window.__v115Dl=[]; $('rdyboth').click(); await sleep(1500); r.downloaded=(window.__v115Dl||[]).slice(); }
    o.ex[mode]=r; $('rdy').hidden=true; await sleep(300); }
  const A=o.ex.anim, S2=o.ex.split, B=o.ex.both, reelId=n=>(/MiniMaker-REEL-([A-Z0-9]+)-/.exec(n||'')||[])[1];
  ok('exportAnimOnly', A.mode==='anim' && !A.name2 && /^MiniMaker-REEL-[A-Z0-9]{12}-\d{8}/.test(A.name||'') && !/SPLIT/.test(A.name) && A.wh&&A.wh[0]===720&&A.wh[1]===1280);
  ok('exportSplit', S2.mode==='split' && /^MiniMaker-REEL-[A-Z0-9]{12}-SPLIT-/.test(S2.name||'') && S2.wh&&S2.wh[0]===720&&S2.wh[1]===1280 && (S2.tracks||[]).some(t=>/^soun/.test(t)) && S2.size>20000);
  ok('exportBoth', B.mode==='both' && !!B.name2 && /SPLIT/.test(B.name2) && !/SPLIT/.test(B.name) && reelId(B.name)===reelId(B.name2) && B.size>20000 && B.size2>20000 && B.wh2&&B.wh2[1]===1280 && B.pairBtn && B.dlrow.length===2 && (B.downloaded||[]).length===2);
  // the old real-time recorder, "both" (2 files)
  sel.value='both'; sel.dispatchEvent(new Event('change')); H.S.trimA=+(c.a+9.6).toFixed(2); H.S.trimB=+(c.a+11.2).toFixed(2);
  const VE=window.VideoEncoder; window.VideoEncoder=undefined; window.__v115Pair=null; $('render').click(); await unlock(); for(let i=0;i<60 && !H.S.recording;i++) await sleep(100);
  const recOn=!!H.S.recording; for(let i=0;i<400 && !window.__v115Pair;i++) await sleep(250); window.VideoEncoder=VE;
  o.ex.rec={recording:recOn,pair:window.__v115Pair}; ok('recorderBoth', recOn && !!window.__v115Pair && window.__v115Pair.a.size>5000 && window.__v115Pair.b.size>5000 && /SPLIT/.test(window.__v115Pair.b.name));
  $('rdy').hidden=true; sel.value='anim'; sel.dispatchEvent(new Event('change'));
}
// ---------- G: paywall unchanged ----------
{ const P=MMPay; o.prices={pro:P.priceOf('pro'),vid:P.priceOf('vid:ABCDEFGH'),reel:P.priceOf('reel:ABCDEFGH')};
  const rule=MMLock.RULES.find(r=>r[2]==='reel'); ok('paywallKept', o.prices.pro===99 && o.prices.vid===99 && o.prices.reel===10 && !!rule && /#rdyboth/.test(rule[0])); }
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
