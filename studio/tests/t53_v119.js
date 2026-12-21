(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v119 · owner 2026-12-18 on his Realme with his dance clip of a woman: her look (big hoodie, hood up, PINK drawstrings, full
//   baggy wide cargo), turns (back view in spins), feet planted, hair with the head, render / export fast, smooth.
//  A version (v119 label, sw mm-v119 caches v119.js, MM119)
//  B REAL read of studio/tests/assets/v119_port60.mp4 (1080x1920, 60 fps, H.264 High with B-frames, AAC; made with ffmpeg from
//    person.webm + a moving yellow box / red bar so a wrong frame shows): feet planted again (slide lower than v118's),
//    no turn invented on a clip without a spin
//  C TURN on a synthetic spin (17 points, 30 fps): the back half of the spin read as the front (π − yaw, labels swapped,
//    depth mirrored) → v119 turns it round (facing error < 10°); a twist to 100° and back, a still body, a spin read right
//    stay untouched
//  D 3D LOOK (person pixels = frame with her − frame without her, 360x640): PINK drawstrings on the chest, a big hood behind
//    the head / neck, wide cargo legs (row widths at the knee / ankle vs v118's shape, not narrower down the leg)
//  E 2D LOOK: pink drawstring pixels, wider trouser legs at the ankle than v118, the hood round the neck
//  F HAIR: less damping (MM115.ST.hairDamp 4.6) → swings further than v118's 6.0, follows (no NaN)
//  G FAST EXPORT: HQ 9:16 720p "Both together" (split) of 2 s, v118 way (exact seek of the original every frame) vs v119
//    (decoder in order): original-frame time (MM115.prep) ≤ 25 % of v118's, whole export not slower, each source frame decoded
//    once (no decoder restarts), frames in order, every frame the one the exact seek shows (|t − pts| < 1 frame), the two
//    files' pixels equal within the encoder's tolerance; "2 separate files" timed the same way
//  H WATERMARK: Pro export has no mark (pay.js mark → false), the centre of a Pro frame = the preview (free mark: t45 MM_FREE=1)
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t53_v119.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; const $=id=>document.getElementById(id); window.__shots={};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN;
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v1(19|2\d)/.test($('appver').textContent) && /mm-v1(19|2\d)/.test(sw) && /v119\.js/.test(sw) && !!window.MM119);
// ---------- C: synthetic spin (no page state needed) ----------
{ const M=MM119, K=MMV2A.KEYS, deg=Math.PI/180, wr=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
  const L={0:[0,-0.62,-0.08],7:[0.07,-0.6,0],8:[-0.07,-0.6,0],11:[0.18,-0.45,0],12:[-0.18,-0.45,0],13:[0.25,-0.2,0.02],14:[-0.25,-0.2,0.02],15:[0.28,0.02,-0.05],16:[-0.28,0.02,-0.05],
    23:[0.1,0,0],24:[-0.1,0,0],25:[0.11,0.42,-0.03],26:[-0.11,0.42,-0.03],27:[0.12,0.82,0.02],28:[-0.12,0.82,0.02],31:[0.13,0.86,-0.1],32:[-0.13,0.86,-0.1]};
  let seed=11; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647-0.5;};
  const make=(n,yawF,flipF,noise)=>{ const d=[]; for(let j=0;j<n;j++){ const y=yawF(j),c=Math.cos(y),s=Math.sin(y); K.forEach(k=>{ const p=L[k]; d.push(p[0]*c-p[2]*s, p[1], p[0]*s+p[2]*c); }); }
    const D=Float64Array.from(d); const Q=M.pairs(); for(let j=0;j<n;j++) if(flipF(j)) M.backView(D,j,Q); return {n,fps:30,d:Array.from(D).map(v=>v+rnd()*noise)}; };
  const spin=(st,dur,tot)=>j=>j<st?0:j<st+dur?(j-st)/dur*tot:tot, misF=f=>j=>Math.abs(wr(f(j)))>95*deg;
  const run=(yawF,flipF,noise)=>{ const n=90, t=M.yawTrack(make(n,yawF,()=>false,0).d,n), c={mocap:make(n,yawF,flipF,noise)}; const e0=M.yawTrack(c.mocap.d,n); const r=M.turnFix(c); const a=M.yawTrack(c.mocap.d,n);
    let eb=0,ea=0; for(let j=0;j<n;j++){ eb=Math.max(eb,Math.abs(wr(e0[j]-t[j]))/deg); ea=Math.max(ea,Math.abs(wr(a[j]-t[j]))/deg); } return {fixed:r.fixed, errBefore:+eb.toFixed(1), errAfter:+ea.toFixed(1), dp:r.dp}; };
  const s1=spin(20,30,2*Math.PI), s2=spin(10,60,4*Math.PI), s3=spin(20,18,2*Math.PI);
  o.turn={spin:run(s1,misF(s1),0.01), spin720:run(s2,misF(s2),0.01), fastSpin:run(s3,misF(s3),0.01),
    twist100:run(j=>Math.sin(Math.max(0,Math.min(1,(j-20)/40))*Math.PI)*100*deg,()=>false,0.01), still:run(()=>0,()=>false,0.01), spinReadRight:run(s1,()=>false,0.01)};
  const T=o.turn;
  ok('turnBackViewFixed', [T.spin,T.spin720,T.fastSpin].every(r=>r.errBefore>150 && r.errAfter<10 && r.fixed>=8));
  ok('turnNoFalseFix', [T.twist100,T.still,T.spinReadRight].every(r=>r.fixed===0 && r.errAfter<10)); }
await HSdrafts.fresh(); await sleep(300);
const M=await HS3D.load(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
// ---------- B: the real read ----------
window.chars.length=0; H.setFrame('9:16'); await sleep(200);
const vb=await (await fetch('studio/tests/assets/v119_port60.mp4')).blob(), vf=new File([vb],'port60.mp4',{type:'video/mp4',lastModified:1});
MMV2A.open(vf); let tr0=performance.now();
for(let i=0;i<3000 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
const c=window.chars[window.chars.length-1]; o.read={secs:+((performance.now()-tr0)/1000).toFixed(1),status:($('v2ast')||{}).textContent};
try{ $('v2ax').click(); }catch(e){} await sleep(400);
ok('readDone', /Done · 1 person/.test(o.read.status) && !!c && !!c.mocap);
o.read.v119=JSON.parse(JSON.stringify(MM119.stat()));
const F=o.read.v119.feet; ok('feetPlanted', !!F && F.after < F.before*0.95 && !o.read.v119.err);
ok('noTurnInvented', !!o.read.v119.turn && o.read.v119.turn.fixed===0);
if(c){
// her look (owner's clip, as the look reader gives it on v118)
Object.assign(c.o,{type:'woman',hair:'long',hairCol:'#2a2220',top:'shirt',sleeves:'long',topKind:'hoodie',topCol:'#a9cdea',hood:true,hoodCol:'#f4a6b8',bandCol:'#f4a6b8',sleeveL:'#f2d64b',sleeveR:'#f5f5f5',bottom:'pants',pantsFit:'loose',cargo:true,botCol:'#4a4a4e',shoes:'sneakers',shoeCol:'#f3f3f1',beard:false,mustache:false});
delete c.o.hoodStrCol; H.recompute();
// ---------- D: 3D look ----------
MM115.setView(false); H.S.v3.on=true; H.recompute(); window.__mm3dProbe=1;
const W=360,Hh=640, cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const g=cv.getContext('2d',{willReadFrequently:true});
const tL=c.a+2.0; let bump=0;
const shot=async(t)=>{ c.o._t=++bump; H.recompute(); H.render(g,W,Hh,t); await sleep(30); H.render(g,W,Hh,t+0.00001); return g.getImageData(0,0,W,Hh); };
const without=async(t)=>{ const keep=window.chars.slice(); window.chars.length=0; H.recompute(); H.render(g,W,Hh,t); await sleep(30); H.render(g,W,Hh,t+0.00001); const d=g.getImageData(0,0,W,Hh); window.chars.push(...keep); H.recompute(); return d; };
const bg=await without(tL);
const mask=(A)=>{ const m=new Uint8Array(W*Hh); for(let i=0;i<W*Hh;i++){ const k=i*4; m[i]=(Math.abs(A.data[k]-bg.data[k])+Math.abs(A.data[k+1]-bg.data[k+1])+Math.abs(A.data[k+2]-bg.data[k+2]))>40?1:0; } return m; };
const pinkStr=(A,m,box)=>{ let n=0; for(let y=box[1];y<box[3];y++) for(let x=box[0];x<box[2];x++){ const i=y*W+x; if(!m[i]) continue; const r=A.data[i*4],gg=A.data[i*4+1],b=A.data[i*4+2]; if(r>150 && r-gg>55 && b>gg+15 && r>b) n++; } return n; };
const rowW=(m,y)=>{ let n=0; for(let x=0;x<W;x++) n+=m[y*W+x]; return n; };
const P0=(await shot(tL), M.probe(c)); const S=P0.scr, px=nm=>S[nm]?[S[nm][0]*W,S[nm][1]*Hh]:null;
const sh=[px('upperarm_l'),px('upperarm_r')], nk=px('neck_01'), hd=px('Head'), sp=px('spine_01');
o.look3d={scr:{neck:nk&&nk.map(Math.round),head:hd&&hd.map(Math.round),spine:sp&&sp.map(Math.round),sh:sh.map(p=>p&&p.map(Math.round))}};
if(sh[0]&&sh[1]&&nk&&sp&&hd){
  const xa=Math.floor(Math.min(sh[0][0],sh[1][0])), xb=Math.ceil(Math.max(sh[0][0],sh[1][0])), shw=xb-xa;
  const chest=[Math.max(0,xa),Math.max(0,Math.floor(nk[1])),Math.min(W,xb),Math.min(Hh,Math.ceil(sp[1]))];
  // strings: hood + band light blue (so only the strings are pink), pink strings vs white strings
  c.o.hoodCol='#a9cdea'; c.o.bandCol='#a9cdea';
  const A1=await shot(tL), m1=mask(A1); c.o.hoodStrCol='#ffffff'; const A2=await shot(tL), m2=mask(A2); delete c.o.hoodStrCol;
  o.look3d.pinkStrings=pinkStr(A1,m1,chest); o.look3d.pinkWhenWhite=pinkStr(A2,m2,chest); window.__shots.look3d_strings=cv.toDataURL('image/png');
  ok('pinkStrings3d', o.look3d.pinkStrings>=12 && o.look3d.pinkStrings>o.look3d.pinkWhenWhite*3);
  c.o.hoodCol='#f4a6b8'; c.o.bandCol='#f4a6b8';
  // the big hood: person pixels round the head / neck, hood on vs off
  const hb=[Math.max(0,Math.floor(hd[0]-shw*1.0)),Math.max(0,Math.floor(hd[1]-shw*0.6)),Math.min(W,Math.ceil(hd[0]+shw*1.0)),Math.min(Hh,Math.ceil(nk[1]+shw*0.5))];
  // hood-pink pixels (#f4a6b8 lit): the hood shows round the neck AND on both sides of the head / neck beside her long hair
  const hoodPink=(A,m,b)=>{ let n=0,l=0,r=0; for(let y=b[1];y<b[3];y++) for(let x=b[0];x<b[2];x++){ const i=y*W+x; if(!m[i]) continue; const R0=A.data[i*4],G0=A.data[i*4+1],B0=A.data[i*4+2]; if(R0>150 && R0-G0>40 && B0-G0>4 && R0>B0){ n++; if(x<hd[0]-shw*0.35) l++; if(x>hd[0]+shw*0.35) r++; } } return {n,l,r}; };
  const cnt=(m,b)=>{ let n=0; for(let y=b[1];y<b[3];y++) for(let x=b[0];x<b[2];x++) n+=m[y*W+x]; return n; };
  const H1=await shot(tL), mh1=mask(H1); window.__shots.look3d=cv.toDataURL('image/png'); c.o.hood=false; const mh0=mask(await shot(tL)); c.o.hood=true;
  const hp1=hoodPink(H1,mh1,hb); c.o.hood=false; const Hoff=await shot(tL); const hpOff=hoodPink(Hoff,mask(Hoff),hb); c.o.hood=true; await shot(tL);
  o.look3d.hood={on:cnt(mh1,hb),off:cnt(mh0,hb),pinkOn:hp1,pinkOff:hpOff};
  ok('bigHood3d', hp1.n>=80 && hp1.n>=hpOff.n*3+40 && hp1.l>=8 && hp1.r>=8);
  // wide cargo: row widths at mid-thigh, the knee and just above the ankle, v119 vs v118's shape
  const kn=px('calf_l'), kr=px('calf_r'), fl=px('foot_l'), fr=px('foot_r'), th=px('thigh_l');
  const yK=Math.round((kn[1]+kr[1])/2), yF=Math.round((fl[1]+fr[1])/2), yA=Math.round(yK+(yF-yK)*0.8), yT=Math.round(th[1]+(yK-th[1])*0.5);
  const widths=m=>({thigh:rowW(m,yT),knee:rowW(m,yK),ankle:rowW(m,yA)});
  const w119=widths(mh1); window.MM3D119.on=0; const m118=mask(await shot(tL)); window.__shots.look3d_v118=cv.toDataURL('image/png'); const w118=widths(m118); window.MM3D119.on=1; await shot(tL);
  o.look3d.legs={rows:[yT,yK,yA],v119:w119,v118:w118};
  // v120 owner 20 Dec "balloon pant vaddu, original video lo ela undo alage": the v119 wide-to-the-ankle cargo is replaced by v120's straight
  // cargo (MM3D120, checked against his clip by t54 hipsStraight), so with v120 on these two v119 shape checks are skipped
  const v120c=!!(window.MM3D120&&window.MM3D120.on&&window.MM120); o.look3d.legs.v120straight=v120c;
  ok('wideCargo3d', v120c || w119.ankle>=w118.ankle*1.12 && w119.knee>=w118.knee*1.04 && w119.ankle>=w119.knee*0.95 && w119.thigh>=w118.thigh*0.98);
} else ok('look3dProbe', false);
window.__mm3dProbe=0;
// ---------- E: 2D look ----------
H.S.v3.on=false; H.recompute(); await sleep(200);
{ const R2=async()=>{ c.o._t=++bump; H.recompute(); H.render(g,W,Hh,tL); await sleep(30); H.render(g,W,Hh,tL+0.00001); return g.getImageData(0,0,W,Hh); };
  const near=(A,col,tol)=>{ const r0=parseInt(col.slice(1,3),16),g0=parseInt(col.slice(3,5),16),b0=parseInt(col.slice(5,7),16); let n=0; const rows={}; for(let i=0;i<W*Hh;i++){ const k=i*4; if(Math.abs(A.data[k]-r0)+Math.abs(A.data[k+1]-g0)+Math.abs(A.data[k+2]-b0)<=tol){ n++; const y=Math.floor(i/W); rows[y]=(rows[y]||0)+1; } } return {n,rows}; };
  const D1=await R2(); window.__shots.look2d=cv.toDataURL('image/png');
  const str=near(D1,'#f06292',40), hood=near(D1,'#f4a6b8',30), pants=near(D1,'#4a4a4e',24);
  const L2=window.MM119.leg2d, HD=window.MM119.hood2d; window.MM119.leg2d=null; window.MM119.hood2d=null; const D0=await R2(); window.__shots.look2d_v118=cv.toDataURL('image/png'); window.MM119.leg2d=L2; window.MM119.hood2d=HD;
  const str0=near(D0,'#f06292',40), hood0=near(D0,'#f4a6b8',30), pants0=near(D0,'#4a4a4e',24);
  const ys=Object.keys(pants.rows).map(Number).sort((a,b)=>a-b), ys0=Object.keys(pants0.rows).map(Number).sort((a,b)=>a-b);
  const low=(rows,ys)=>{ if(ys.length<10) return 0; const y1=ys[ys.length-1], y0=ys[0], cut=y1-(y1-y0)*0.15; return mean(ys.filter(y=>y>=cut).map(y=>rows[y])); };
  o.look2d={strings:str.n,strings118:str0.n,hood:hood.n,hood118:hood0.n,pants:pants.n,pants118:pants0.n,ankleRow:+low(pants.rows,ys).toFixed(1),ankleRow118:+low(pants0.rows,ys0).toFixed(1)};
  ok('pinkStrings2d', str.n>=15 && str.n>str0.n*2);
  ok('hood2d', hood.n>=hood0.n*1.1);
  ok('wideCargo2d', !!(window.MM3D120&&window.MM3D120.on&&window.MM120) || pants.n>=pants0.n*1.1 && o.look2d.ankleRow>=o.look2d.ankleRow118*1.12); }
H.S.v3.on=true; H.recompute();
// ---------- F: hair ----------
{ const sp=d=>{ MM115.ST.hairDamp=d; const a=[]; for(let t=0.2;t<c.b-c.a-0.2;t+=0.1) a.push(MM115.hairSpread(c,t)); return a; };
  const h46=sp(4.6), h60=sp(6.0); MM115.ST.hairDamp=MM119.ST.hairDamp; sp(MM119.ST.hairDamp);
  const sd=a=>{ const m=mean(a); return Math.sqrt(mean(a.map(v=>(v-m)*(v-m)))); };
  o.hair={damp:MM115.ST.hairDamp, on:MM115.hairOn(c), max46:+Math.max(...h46).toFixed(3), max60:+Math.max(...h60).toFixed(3), sd46:+sd(h46).toFixed(4), sd60:+sd(h60).toFixed(4), finite:h46.every(isFinite)};
  ok('hairFollows', o.hair.damp===4.6 && o.hair.on && o.hair.finite && o.hair.sd46>=o.hair.sd60 && o.hair.max46>=o.hair.max60*0.97); }
// ---------- G: fast export ----------
$('tab-export').click(); await sleep(250); const ef=$('exframe'); ef.value='9:16'; ef.dispatchEvent(new Event('change',{bubbles:true})); await sleep(300);
$('res').value='720'; $('res').dispatchEvent(new Event('change',{bubbles:true})); await sleep(200); H.S.sfx={auto:false,vol:0.6,items:[]};
const unlock=async()=>{ for(let i=0;i<40 && $('stop').disabled;i++){ const b=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); if(b) b.click(); await sleep(250); } };
const PT={ms:0,n:0}; const pr0=MM115.prep; MM115.prep=function(){ const t0=performance.now(), r=pr0.apply(this,arguments); const fin=()=>{ PT.ms+=performance.now()-t0; PT.n++; }; if(r&&r.then) return r.then(v=>{fin();return v;}); fin(); return r; }; // the time the original's frame costs each export frame
const ord=[]; const ef0=MM119.exFrame; MM119.exFrame=function(){ const r=ef0.apply(this,arguments); ord.push(r?r.t:null); return r; };
const run=async(mode,seq)=>{ window.__v119Seq=seq?1:0; MM119.exReset(); MM119.decReset(); ord.length=0; PT.ms=0; PT.n=0; H.S.trimA=+(c.a+1).toFixed(2); H.S.trimB=+(c.a+3).toFixed(2); window.HSlastHQ=null; const t1=performance.now(); $('render').click(); await sleep(300); const p=$('v117ask'); if(!p) return {err:'no popup'}; p.querySelector('[data-v117="'+mode+'"]').click(); await unlock();
  for(let i=0;i<4800 && !window.HSlastHQ;i++) await sleep(250); const R=window.HSlastHQ||{}; const r={secs:+((performance.now()-t1)/1000).toFixed(1),mode:R.mode,frames:R.frames,size:R.blob&&R.blob.size,size2:R.blob2&&R.blob2.size,w:R.w,h:R.h,failed:R.failed||null,dec:MM119.decStat(),prepMs:Math.round(PT.ms),prepN:PT.n,blob:R.blob,blob2:R.blob2,ord:ord.slice()}; $('rdy').hidden=true; await sleep(300); window.__v119Seq=1; return r; };
const frameOf=async (blob,t)=>{ const v=document.createElement('video'); v.muted=true; v.src=URL.createObjectURL(blob); await new Promise(r=>{ v.onloadeddata=r; setTimeout(r,4000); }); v.currentTime=t; await new Promise(r=>{ v.onseeked=r; setTimeout(r,3000); }); const k=document.createElement('canvas'); k.width=v.videoWidth; k.height=v.videoHeight; const x=k.getContext('2d',{willReadFrequently:true}); x.drawImage(v,0,0); return {d:x.getImageData(0,0,k.width,k.height),url:k.toDataURL('image/png')}; };
const SO=await run('split',false), SN=await run('split',true);
const ordT=SN.ord.filter(x=>x!=null), inOrder=ordT.every((t,i)=>!i||t>=ordT[i-1]-1e-6);
o.export={split:{v118:{secs:SO.secs,prepMs:SO.prepMs,frames:SO.frames,size:SO.size,w:SO.w,h:SO.h,failed:SO.failed}, v119:{secs:SN.secs,prepMs:SN.prepMs,frames:SN.frames,size:SN.size,w:SN.w,h:SN.h,failed:SN.failed,dec:SN.dec}, caught:ordT.length, nulls:SN.ord.length-ordT.length, inOrder}};
o.export.split.speedup=+(SO.secs/SN.secs).toFixed(2);
o.export.cmp=[]; for(const tt of [0.1,0.6,1.1,1.6,1.95]){ const A=(await frameOf(SO.blob,tt)).d, Bf=await frameOf(SN.blob,tt), B=Bf.d; if(tt===1.1) window.__shots.ex_split=Bf.url; let s=0,n=0,s2=0,n2=0; const hh=A.height/2; for(let y=0;y<A.height;y+=2) for(let x=0;x<A.width;x+=2){ const i=(y*A.width+x)*4; const d=(Math.abs(A.data[i]-B.data[i])+Math.abs(A.data[i+1]-B.data[i+1])+Math.abs(A.data[i+2]-B.data[i+2]))/3; if(y<hh){s+=d;n++;} else {s2+=d;n2++;} } o.export.cmp.push({t:tt,original:+(s/n).toFixed(2),animation:+(s2/n2).toFixed(2)}); }
ok('exportDecoded', SN.dec.mode==='dec' && SN.dec.frames>=SN.frames && SN.dec.fallbacks===0 && SN.dec.errMax<1/60+0.002 && /^avc1\./.test(SN.dec.codec||'') && inOrder && ordT.length>=SN.frames);
ok('exportSameFrames', SO.frames===SN.frames && SN.frames===60 && SN.w===720 && SN.h===1280 && !SN.failed && o.export.cmp.every(x=>x.original<=4 && x.animation<=4));
// the original's frame (MM115.prep) costs far less: on this headless box the 3D render + encoder take most of a frame, so
// the whole export is only a little faster here; on a phone a 1080p / 60 fps seek costs far more (the owner's "render slow")
ok('exportFaster', SN.prepMs<=SO.prepMs*0.25 && SN.secs<=SO.secs*1.02 && SN.dec.decoded<=SN.frames*2+70 && SN.dec.resets===0);
const BO=await run('both',false), BN=await run('both',true);
o.export.both={v118:{secs:BO.secs,prepMs:BO.prepMs,frames:BO.frames,size:BO.size,size2:BO.size2}, v119:{secs:BN.secs,prepMs:BN.prepMs,frames:BN.frames,size:BN.size,size2:BN.size2,dec:BN.dec}, speedup:+(BO.secs/BN.secs).toFixed(2)};
ok('exportBoth', BN.mode==='both' && BN.size>20000 && BN.size2>20000 && BN.dec.mode==='dec' && BN.dec.fallbacks===0 && BN.prepMs<=BO.prepMs*0.25 && BN.secs<=BO.secs*1.02);
MM119.exFrame=ef0; MM115.prep=pr0;
// a WebM original (no MP4 sample table) keeps the exact seek: same file as v118
// ---------- H: watermark ----------
{ const k=document.createElement('canvas'); k.width=1280; k.height=720; const x=k.getContext('2d'); x.fillStyle='#00f'; x.fillRect(0,0,1280,720);
  const drew=MMPay.mark(x,1280,720); const d=x.getImageData(440,300,400,120).data; let ch=0; for(let i=0;i<d.length;i+=4) if(d[i+2]<250) ch++;
  o.mark={proDrew:drew, changed:ch, note:$('exprice').textContent};
  ok('proNoMark', drew===false && ch===0 && /Pro|Owner/.test(o.mark.note)); }
}
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
