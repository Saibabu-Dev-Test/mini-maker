(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v114 · owner 2026-12-16: "all videos ki ilage smooth ga undali, with music or music track, any dialogues or voice kuda
// thisukovali. animation videos lo appudappudu hands or any part cut avtundi, ala kakunda undali" + 9:16 Reels / Shorts
// export + ₹10 Reels rule (5 free per user). Checks:
//  A version (v114+ label, sw mm-v114+ caches v114.js)
//  B look: a light blue hoodie half in shade + a colour cast → light blue (v113 median: grey); a grey top stays grey
//  C 3D sneakers (shoe parts at the feet, never culled; hidden under a hero suit) + 2D sneaker shape
//  D nothing cut: a wide-armed jumping mocap person near the edge of a 9:16 frame → 0 frames with a bone point outside
//    (without auto framing: cut), the camera moves smoothly; a big library-action person in 9:16 also never cut; a person
//    already inside = the user's camera untouched
//  E every video smooth (REAL reader): a 60 fps 1280x720 landscape video, a 24 fps 720x1280 portrait one, a sideways
//    (turned) 30 fps one and the fallback SEEK reader → all get the fine-move read (q113, 30 fps moves, light smoothing);
//    the seek reader reads fingers
//  F the video's own sound: on the timeline at the animation's time 0 (music block "(video sound)"), its length = the moves,
//    no sound track = nothing added + no error, ↻ Rotate takes it away, "Keep video sound" off / on
//  G 9:16 export: Export → Frame 9:16 = 720×1280 / 1080×1920, HQ WebCodecs MP4 720×1280 with the video's sound track (onset
//    at 0.5 s), file name MiniMaker-REEL-<id>-…; the old recorder in 9:16 too
//  H Reels price: free user: 5 Reels downloads free, the same video again free (no count), the 6th = ₹10 pay sheet, after
//    the (test-mode) unlock it downloads; 16:9 downloads not counted; Pro free; ₹99 Pro / ₹99 3D video unchanged
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t48_v114.js shot.png 915 412   (and 412 915)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
const $=id=>document.getElementById(id); window.__shots={};
const hsl=c=>{ const r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2,sv=mx?d/mx:0; let h=0; if(d>0){ h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; if(h<0)h+=360; } return {h:Math.round(h),s:+sv.toFixed(3),l:+l.toFixed(3)}; };
const lightBlue=c=>{ const q=hsl(c); return q.h>=190&&q.h<255&&q.s>=(q.l>0.55?0.12:0.2)&&q.l>0.55; };
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v11[4-9]/.test($('appver').textContent) && /mm-v11[4-9]/.test(sw) && /v114\.js/.test(sw) && !!window.MM114);   // v114 or later (v115 keeps v114.js)
await HSdrafts.fresh(); await sleep(300);
// ---------- B: lit cloth colour ----------
{ let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  const cast=c=>[c[0]*1.04,c[1]*1.09,c[2]*0.9].map(v=>Math.min(255,Math.round(v)));
  const shade=(c,k,g)=>c.map(v=>v*k*(1-g)+128*k*g);
  const blue=[], grey=[], white=[];
  for(let i=0;i<400;i++){ const sh=rnd()<0.62; const base=[168,204,232]; blue.push(cast(sh?shade(base,0.5+rnd()*0.12,0.55):base.map(v=>v*(0.92+rnd()*0.1)))); }
  for(let i=0;i<400;i++){ const sh=rnd()<0.62; grey.push(cast(sh?shade([128,128,128],0.55,0):[128,128,128].map(v=>v*(0.92+rnd()*0.12)))); }
  for(let i=0;i<120;i++) white.push(cast([238,238,238].map(v=>v*(0.95+rnd()*0.05))));
  const med=a=>[0,1,2].map(k=>a.map(c=>c[k]).sort((x,y)=>x-y)[a.length>>1]);
  const wb=MM113.wbGains(blue.concat(white)), nb=MM113.litC(blue,wb), ng=MM113.litC(grey,MM113.wbGains(grey.concat(white))), old=med(blue);
  o.look={old:hsl(old),new:hsl(nb),grey:hsl(ng),wb:wb&&wb.map(v=>+v.toFixed(3))};
  ok('hoodieLightBlue', lightBlue(nb) && !lightBlue(old)); ok('greyStaysGrey', hsl(ng).s<0.12); }
// ---------- C: 3D sneakers + 2D shape ----------
const M=await HS3D.load();
const mkC=(o2,extra)=>Object.assign({type:'person',name:'T',uid:'t'+Math.random().toString(36).slice(2,7),o:Object.assign({type:'woman',skin:'#d9a477',hair:'long',hairCol:'#2b1a12',top:'tshirt',bottom:'pants',shoes:'sneakers',topCol:'#a9c3e3',botCol:'#4b4650',shoeCol:'#f4f4f4',shapePreset:'normal',shape:{},outfit:''},o2||{}),act:'Idle',dir:'lr',shot:'wide',face:'front',facePk:false,head:{turn:0,tilt:0},acts:[{act:'Idle',dir:'lr',from:0,to:4}],a:0,b:4,x:0.5,y:0.92,sz:100,op:1,flip:false},extra||{});
H.setFrame('16:9');
if(!H.clips().length){ const c0={id:H.S.seq++,name:'Blank',kind:'blank',url:'',el:null,bg:'sky',a:0,b:8,dur:600,w:1920,h:1080,thumb:null}; for(const k in H.TDEF) c0[k]=H.TDEF[k]; c0.env='park'; H.clips().push(c0); }
if(!H.S.v3) H.S.v3={on:true,env:'park',cam:{angle:'front',zoom:1,height:0}}; H.S.v3.on=true; H.recompute();
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
const g3c=document.createElement('canvas'); g3c.width=640; g3c.height=360; const g3=g3c.getContext('2d',{willReadFrequently:true});
{ const c=mkC(); window.chars.push(c); H.recompute(); H.render(g3,640,360,1); await sleep(100); H.render(g3,640,360,1.01); window.__shots.shoes3d=g3c.toDataURL('image/png');
  const p=M.probe(c); o.shoe=p&&p.shoe&&{vis:p.shoe.vis,l:p.shoe.l,r:p.shoe.r,meshes:p.shoe.meshes,culled:p.shoe.culled,foot:p.foot_l,ball:p.ball_l};
  const near=(s,a,b)=>s&&a&&b&&Math.hypot(s[0]-(a[0]+b[0])/2,s[2]-(a[2]+b[2])/2)<0.16&&s[1]<0.2;
  ok('shoes3d', !!o.shoe && o.shoe.vis===true && o.shoe.meshes>=8 && o.shoe.culled===0 && near(p.shoe.l,p.foot_l,p.ball_l) && near(p.shoe.r,p.foot_r,p.ball_r));
  c.o=Object.assign({},c.o,{suit:true,suitCol:'#1565c0',suitAcc:'#c62828'}); H.render(g3,640,360,1.02); const p2=M.probe(c); ok('noShoesUnderSuit', !!p2.shoe && p2.shoe.vis===false);
  window.chars.splice(window.chars.indexOf(c),1); H.recompute();
  const c2=document.createElement('canvas'); c2.width=300; c2.height=420; const x2=c2.getContext('2d',{willReadFrequently:true}); x2.fillStyle='#000'; x2.fillRect(0,0,300,420);
  HSdrawPerson(x2,Object.assign({},mkC().o,{shoeCol:'#ff2020'}),150,400,360,{face:'front',emo:'Normal',seed:0}); window.__shots.shoes2d=c2.toDataURL('image/png');
  const D=x2.getImageData(0,0,300,420).data; let red=0, ry0=999, ry1=0, wsole=0; for(let y=300;y<420;y++) for(let x=0;x<300;x++){ const i=(y*300+x)*4; if(D[i]>220&&D[i+1]<70&&D[i+2]<70){ red++; ry0=Math.min(ry0,y); ry1=Math.max(ry1,y);} if(D[i]>240&&D[i+1]>240&&D[i+2]>240&&y>390) wsole++; }
  o.shoe2d={red,h:ry1-ry0,wsole}; ok('shoes2d', red>120 && ry1-ry0>=7 && wsole>20); }
// ---------- D: nothing cut (auto framing) ----------
function pose33(J,hx,hy,ppm,A){ const w=new Array(33).fill(0).map(()=>[0,0,0]); const S=(k,v)=>{w[k]=v.slice();}; S(0,J.nose); for(let i=1;i<=10;i++) S(i,[J.nose[0],J.nose[1]-0.03,J.nose[2]]);
  S(7,[J.nose[0]+0.07,J.nose[1]-0.01,J.nose[2]+0.08]); S(8,[J.nose[0]-0.07,J.nose[1]-0.01,J.nose[2]+0.08]); [11,12,13,14,15,16,23,24,25,26,27,28].forEach(k=>S(k,J[k])); S(17,J[15]);S(19,J[15]);S(21,J[15]);S(18,J[16]);S(20,J[16]);S(22,J[16]);
  S(29,[J[27][0],J[27][1]+0.03,J[27][2]+0.05]); S(30,[J[28][0],J[28][1]+0.03,J[28][2]+0.05]); S(31,[J[27][0],J[27][1]+0.05,J[27][2]-0.12]); S(32,[J[28][0],J[28][1]+0.05,J[28][2]-0.12]);
  return { world:w.map(v=>({x:v[0],y:v[1],z:v[2],visibility:0.99})), img:w.map(v=>({x:hx+v[0]*ppm/A,y:hy+v[1]*ppm,z:0,visibility:0.99})) }; }
// a star-jump person: arms straight out / up (wrists 0.85 m from the body), legs apart
function star(t){ const u=0.5-0.5*Math.cos(t*2*Math.PI*0.8), J={}; J.nose=[0,-0.62,-0.06]; J[11]=[0.18,-0.48,0]; J[12]=[-0.18,-0.48,0]; J[23]=[0.1,0,0]; J[24]=[-0.1,0,0];
  const a=-0.2+u*2.2; J[13]=[0.18+0.32*Math.cos(a),-0.48-0.32*Math.sin(a),0]; J[15]=[0.18+0.62*Math.cos(a),-0.48-0.62*Math.sin(a),0]; J[14]=[-J[13][0],J[13][1],0]; J[16]=[-J[15][0],J[15][1],0];
  const s=0.12+u*0.22; J[25]=[s*0.6,0.42,0]; J[26]=[-s*0.6,0.42,0]; J[27]=[s,0.84,0]; J[28]=[-s,0.84,0]; return {J,u}; }
const fpsD=30, ND=fpsD*5, frD=[]; for(let f=0;f<ND;f++){ const d=star(f/fpsD); frD.push([pose33(d.J,0.5,0.55,0.4,9/16)]); } frD.fps=fpsD; frD.aspect=9/16; frD.q113=1; frD.up113=1; frD.rot=0;
const anD=MMV2A.fromFrames(frD,fpsD,{aspect:9/16,name:'star'});
H.setFrame('9:16'); await sleep(200);
const madeD=MMV2A.apply(anD,0); const cD=madeD[0]; cD.x=0.82; cD.sz=118; H.recompute();
const Wd=405, Hd=720, cvD=document.createElement('canvas'); cvD.width=Wd; cvD.height=Hd; const gD=cvD.getContext('2d',{willReadFrequently:true});
async function sweep(tag, ts){ window.__mm3dCutStat=null; window.__mm3dCutProbe=1; window.__v114AF=[]; for(const t of ts){ H.render(gD,Wd,Hd,t); } window.__mm3dCutProbe=0; const st=window.__mm3dCutStat||{}; return {frames:st.frames,cutFrames:st.cutFrames,worst:st.worst,af:window.__v114AF.slice()}; }
const tsD=[]; for(let t=cD.a+0.05;t<cD.b-0.05;t+=1/15) tsD.push(+t.toFixed(3));
window.__v114NoFrame=1; const offD=await sweep('off',tsD); window.__v114NoFrame=0;
const onD=await sweep('on',tsD); H.render(gD,Wd,Hd,cD.a+0.62); window.__shots.star916=cvD.toDataURL('image/png');
// smooth: the camera's step back / slide changes little between frames (no jitter)
const dzs=onD.af.map(a=>a[3]), pxs=onD.af.map(a=>a[1]); let j2=0; for(let i=2;i<dzs.length;i++) j2=Math.max(j2,Math.abs(dzs[i]-2*dzs[i-1]+dzs[i-2]),Math.abs(pxs[i]-2*pxs[i-1]+pxs[i-2]));
o.cut={off:{frames:offD.frames,cut:offD.cutFrames,worst:offD.worst},on:{frames:onD.frames,cut:onD.cutFrames,worst:onD.worst,afN:onD.af.length,dzMax:+Math.max(0,...dzs).toFixed(3),j2:+j2.toFixed(4)}};
ok('cutWithoutAuto', offD.cutFrames>0); ok('neverCut916', onD.frames>=tsD.length && onD.cutFrames===0 && onD.worst<=1); ok('cameraSmooth', onD.af.length>0 && j2<0.15);
// 16:9 too, and a person already well inside = camera untouched
H.setFrame('16:9'); await sleep(150); cD.x=0.5; cD.sz=70; H.recompute();
const cv16=document.createElement('canvas'); cv16.width=640; cv16.height=360; const g16=cv16.getContext('2d');
window.__mm3dCutStat=null; window.__mm3dCutProbe=1; window.__v114AF=[]; for(const t of tsD.slice(0,30)) H.render(g16,640,360,t); window.__mm3dCutProbe=0;
o.cut.inside={cut:window.__mm3dCutStat.cutFrames,afMoves:window.__v114AF.length,af:M.afInfo()}; ok('insideUntouched', window.__mm3dCutStat.cutFrames===0 && window.__v114AF.length===0);
unmakeAll();
// a big library-action person (regular scene) in 9:16
H.setFrame('9:16'); await sleep(150);
const acts=Object.keys(M.ACT||{}); const big=acts.find(a=>/jump/i.test(a))||acts.find(a=>/danc/i.test(a))||'Idle';
const cR=mkC({},{act:big,acts:[{act:big,dir:'lr',from:0,to:4}],x:0.8,sz:150}); window.chars.push(cR); H.recompute();
const tsR=[]; for(let t=0.1;t<3.9;t+=0.2) tsR.push(+t.toFixed(2)); const rR=await sweep('lib',tsR); H.render(gD,Wd,Hd,1.0); window.__shots.lib916=cvD.toDataURL('image/png');
o.cut.lib={act:big,frames:rR.frames,cut:rR.cutFrames,worst:rR.worst}; ok('libraryNeverCut', rR.cutFrames===0);
window.chars.splice(window.chars.indexOf(cR),1); H.recompute(); H.setFrame('16:9');
function unmakeAll(){ for(let i=window.chars.length-1;i>=0;i--) window.chars.splice(i,1); try{H.recompute();}catch(e){} }
// ---------- E + F: real reader on several videos, the video's own sound ----------
async function run(name,type,opts){ await HSdrafts.fresh(); await sleep(300); unmakeAll(); H.S.music.length=0;
  const b=await (await fetch('studio/tests/assets/_v114/'+name)).blob(), f=new File([b],name,{type});
  window.__v114Snd=null; MMV2A.open(f,opts); const t0=performance.now();
  for(let i=0;i<1200 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
  for(let i=0;i<20 && !window.__v114Snd;i++) await sleep(100);
  const st=window.__v2aStat||{}, c=window.chars[window.chars.length-1], snd=H.S.music.filter(m=>m.vsnd);
  const r={secs:+((performance.now()-t0)/1000).toFixed(1),status:($('v2ast')||{}).textContent,mode:st.mode,fps:st.fps,q:st.q,rot:st.rot,hands:st.hands,probeQ14:window.__v114Probe&&window.__v114Probe.q14,
    mfps:c&&c.mocap&&c.mocap.fps,sm:c&&c.v2sm,jit:c&&window.MM107?+MM107.jitter(c.mocap.d,51,c.mocap.n).toFixed(5):null,dur:c?+(c.b-c.a).toFixed(2):null,a:c&&c.a,
    snd:snd.map(m=>({name:m.name,start:m.start,dur:+m.buf.duration.toFixed(2),blob:m.blob&&m.blob.size,ch:m.buf.numberOfChannels})),sndStat:window.__v114Snd};
  if(snd[0]){ const d=snd[0].buf.getChannelData(0); let on=-1; for(let k=0;k<d.length;k++){ if(Math.abs(d[k])>0.05){ on=k; break; } } r.onset=on<0?null:+(on/snd[0].buf.sampleRate).toFixed(2); }
  return r; }
const can=document.createElement('video'); o.codecs={webm:can.canPlayType('video/webm; codecs="vp8, opus"'),mp4:can.canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"')};
o.v60=await run('v60_land.webm','video/webm');
ok('v60Smooth', /Done · 1 person/.test(o.v60.status) && o.v60.q===1 && o.v60.mfps===30 && o.v60.sm===5);
ok('v60Sound', o.v60.snd.length===1 && /video sound/.test(o.v60.snd[0].name) && Math.abs(o.v60.snd[0].start-o.v60.a)<0.02 && Math.abs(o.v60.snd[0].dur-o.v60.dur)<0.3 && o.v60.onset!=null && Math.abs(o.v60.onset-0.5)<0.08 && o.v60.snd[0].blob>1000);
// keep video sound: off removes it, on adds it back; ↻ Rotate takes it away with the people
{ const cb=$('v2asnd'); o.toggle={box:!!cb};
  if(cb){ cb.checked=false; cb.dispatchEvent(new Event('change')); await sleep(200); o.toggle.off=H.S.music.filter(m=>m.vsnd).length; cb.checked=true; cb.dispatchEvent(new Event('change')); await sleep(600); o.toggle.on=H.S.music.filter(m=>m.vsnd).length; }
  ok('soundToggle', o.toggle.box && o.toggle.off===0 && o.toggle.on===1); }
// 9:16 export of THIS project (the video's sound inside) — section G — before the next video replaces it
{ $('tab-export').click(); await sleep(250); const ef=$('exframe'); ef.value='9:16'; ef.dispatchEvent(new Event('change',{bubbles:true})); await sleep(300);
  $('res').value='720'; $('res').dispatchEvent(new Event('change',{bubbles:true})); await sleep(200); o.ex={frame:H.frame(),size720:$('exsize').textContent};
  $('res').value='1080'; $('res').dispatchEvent(new Event('change',{bubbles:true})); await sleep(200); o.ex.size1080=$('exsize').textContent;
  ok('frame916Sizes', o.ex.frame==='9:16' && /^720×1280/.test(o.ex.size720) && /^1080×1920/.test(o.ex.size1080));
  $('res').value='720'; $('res').dispatchEvent(new Event('change',{bubbles:true})); await sleep(150);
  H.S.sfx={auto:false,vol:0.6,items:[]};
  const unlock=async()=>{ for(let i=0;i<40 && $('stop').disabled;i++){ const b=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); if(b) b.click(); await sleep(250); } };
  window.HSlastHQ=null; $('render').click(); await unlock(); for(let i=0;i<1600 && !window.HSlastHQ;i++) await sleep(250);
  const R=window.HSlastHQ||{}; o.ex.hq={size:R.w+'x'+R.h,frames:R.frames,audio:R.audio,name:R.name,failed:R.failed||null};
  if(R.blob){ const ab=new Uint8Array(await R.blob.arrayBuffer()), dv=new DataView(ab.buffer), tracks=[];
    (function walk(a,b){ let p=a; while(p+8<=b){ let sz=dv.getUint32(p), ty=String.fromCharCode(ab[p+4],ab[p+5],ab[p+6],ab[p+7]), hh=8; if(sz===1){ sz=Number(dv.getBigUint64(p+8)); hh=16; } if(sz<8) break;
      if(['moov','trak','mdia','minf','stbl'].includes(ty)){ if(ty==='trak') tracks.push({}); walk(p+hh,p+sz); } else if(ty==='hdlr') tracks[tracks.length-1].type=String.fromCharCode(ab[p+16],ab[p+17],ab[p+18],ab[p+19]); else if(ty==='stsz') tracks[tracks.length-1].samples=dv.getUint32(p+16); else if(ty==='tkhd'){ const v=ab[p+8]; const off=p+8+(v===1?92:76); tracks[tracks.length-1].wh=[dv.getUint32(off)>>>16,dv.getUint32(off+4)>>>16]; }
      p+=sz; } })(0,ab.length);
    o.ex.tracks=tracks;
    try{ const AC2=new OfflineAudioContext(1,48000,48000); const ad=await AC2.decodeAudioData(ab.buffer.slice(0)); const d=ad.getChannelData(0); let on=-1; for(let k=0;k<d.length;k++){ if(Math.abs(d[k])>0.03){ on=k; break; } } o.ex.audioOnset=on<0?null:+(on/ad.sampleRate).toFixed(2); o.ex.audioDur=+ad.duration.toFixed(2); }catch(e){ o.ex.audioErr=String(e); }
    const v=tracks.find(t=>t.type==='vide'); o.ex.vertical=!!v && !!v.wh && v.wh[0]===720 && v.wh[1]===1280; }
  ok('hq916', o.ex.hq.size==='720x1280' && o.ex.vertical===true && (o.ex.tracks||[]).some(t=>t.type==='soun') && o.ex.audioOnset!=null && Math.abs(o.ex.audioOnset-(o.v60.a+0.5))<0.12 && /^MiniMaker-REEL-[A-Z0-9]{12}-\d{8}-\d{4}\.mp4$/.test(R.name||''));
  o.ex.panelName=$('rdyn').textContent; $('rdy').hidden=true;
  // the old recorder (no WebCodecs) in 9:16
  const VE=window.VideoEncoder; window.VideoEncoder=undefined; window.HSlastHQ=null; $('render').click(); await unlock(); for(let i=0;i<60 && !H.S.recording;i++) await sleep(100);
  o.ex.rec={recording:!!H.S.recording}; for(let i=0;i<600 && $('rdy').hidden;i++) await sleep(250); window.VideoEncoder=VE;
  o.ex.rec.panel=!$('rdy').hidden; o.ex.rec.name=$('rdyn').textContent; o.ex.rec.dl=$('dlrow').textContent;
  try{ const vv=$('rdyv'); for(let i=0;i<40 && !(vv.videoWidth>0);i++) await sleep(100); o.ex.rec.wh=[vv.videoWidth,vv.videoHeight]; }catch(e){}
  ok('recorder916', o.ex.rec.recording && o.ex.rec.panel && /MiniMaker-REEL-[A-Z0-9]{12}-/.test(o.ex.rec.name) && (!o.ex.rec.wh || !o.ex.rec.wh[0] || o.ex.rec.wh[1]>o.ex.rec.wh[0]));
  // ---------- H: Reels price for a free user ----------
  const P=MMPay; localStorage.setItem('mm-unlock2-test',JSON.stringify({vids:{}})); localStorage.removeItem('mm-reels-free-test'); await P._t.reverify(); MMLock.refresh();
  o.reel={pro:P.isPro(),prices:{pro:P.priceOf('pro'),vid:P.priceOf('vid:ABCDEFGH'),reel:P.priceOf('reel:ABCDEFGH')},left0:P.reelFreeLeft()};
  ok('prices', o.reel.pro===false && o.reel.prices.pro===99 && o.reel.prices.vid===99 && o.reel.prices.reel===10 && o.reel.left0===5);
  const nm=$('rdyn'), orig=nm.textContent, dls=[]; const ids=['AAAAAAAAAAA1','AAAAAAAAAAA2','AAAAAAAAAAA3','AAAAAAAAAAA4','AAAAAAAAAAA5','AAAAAAAAAAA6'];
  const tryDl=async id=>{ nm.textContent='MiniMaker-REEL-'+id+'-20261216-0100.mp4'; window.__dl=0; $('rdydl').click(); await sleep(400); const sheet=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); return {sheet:!!sheet, text:sheet?(sheet.closest('div')||{}).textContent||'':'' , left:P.reelFreeLeft()}; };
  const dlCount=()=>dls.length; const oDl=HTMLAnchorElement.prototype.click; let clicks=0; HTMLAnchorElement.prototype.click=function(){ if(this.download) clicks++; return oDl.call(this); };
  const res=[]; for(let i=0;i<5;i++) res.push(await tryDl(ids[i]));
  const again=await tryDl(ids[0]);
  const sixth=await tryDl(ids[5]); const sheetTxt=[...document.querySelectorAll('div')].map(d=>d.textContent).find(t=>/Reels \/ Shorts video/.test(t)&&/₹10/.test(t))||'';
  o.reel.free=res.map(r=>r.left); o.reel.again={sheet:again.sheet,left:again.left}; o.reel.sixth={sheet:sixth.sheet,priced:!!sheetTxt}; o.reel.clicksBefore=clicks;
  ok('reelsFiveFree', res.every(r=>!r.sheet) && JSON.stringify(o.reel.free)==='[4,3,2,1,0]' && !again.sheet && again.left===0);
  ok('reelSixthPays10', sixth.sheet===true && !!sheetTxt);
  const tb=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); if(tb) tb.click(); await sleep(600);
  o.reel.unlocked=P.has('reel:'+ids[5]); o.reel.clicksAfter=clicks;
  ok('reelPaidDownloads', o.reel.unlocked===true && clicks>o.reel.clicksBefore);
  // a 16:9 video is not a Reels video (no count, no ₹10); a Pro member downloads Reels free
  nm.textContent='MiniMaker-20261216-0100.mp4'; const c0=clicks; $('rdydl').click(); await sleep(300); const s169=[...document.querySelectorAll('button')].some(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent);
  ok('wideNotCounted', !s169 && P.reelFreeLeft()===0);
  localStorage.setItem('mm-unlock2-test',JSON.stringify({pro:{test:1,exp:Date.now()+30*864e5},vids:{}})); await P._t.reverify();
  const pr7=await tryDl('AAAAAAAAAAA7'); ok('proReelsFree', !pr7.sheet && P.reelState('AAAAAAAAAAA7')==='pro');
  HTMLAnchorElement.prototype.click=oDl; nm.textContent=orig; $('rdy').hidden=true;
  ef.value='16:9'; ef.dispatchEvent(new Event('change',{bubbles:true})); await sleep(200); }
// ---------- more videos (E) ----------
o.v24=await run('v24_port.webm','video/webm');
ok('v24PortraitSmooth', /Done · 1 person/.test(o.v24.status) && o.v24.q===1 && o.v24.mfps===30 && o.v24.sm===5);
ok('noAudioQuiet', o.v24.snd.length===0 && !/⚠/.test(o.v24.status));
o.vrot=await run('v30_rot.webm','video/webm');
ok('sidewaysSmooth', /Done · 1 person/.test(o.vrot.status) && o.vrot.q===1 && o.vrot.mfps===30 && (o.vrot.rot===90||o.vrot.rot===270||/turned/.test(o.vrot.status)) && o.vrot.snd.length===1);
// ↻ Rotate: the people AND their sound go, the new reading brings its own
{ const before=H.S.music.filter(m=>m.vsnd).length; $('v2arot').click(); await sleep(300); const mid=H.S.music.filter(m=>m.vsnd).length;
  for(let i=0;i<1200 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250); await sleep(300);
  o.rotSnd={before,mid,after:H.S.music.filter(m=>m.vsnd).length}; ok('rotateTakesSound', before===1 && mid===0 && o.rotSnd.after<=1); try{ $('v2ax').click(); }catch(e){} }
// the fallback SEEK reader (no requestVideoFrameCallback / a video that does not play)
{ await HSdrafts.fresh(); await sleep(300); unmakeAll(); const b=await (await fetch('studio/tests/assets/_v114/v60_land.webm')).blob(), f=new File([b],'v60_land.webm',{type:'video/webm'});
  const t0=performance.now(); const fr=await MMV2A.detect(f,{mode:'seek',maxSec:30}); const an=MMV2A.fromFrames(fr,fr.fps,{aspect:fr.aspect,name:'seek'}); const st=window.__v2aStat||{};
  o.seek={secs:+((performance.now()-t0)/1000).toFixed(1),mode:fr.mode,fps:fr.fps,q113:fr.q113,hands:st.hands,mfps:an.tracks[0]&&an.tracks[0].mocap.fps,an_q:an.q113,jit:an.tracks[0]&&an.tracks[0].jit};
  ok('seekReaderSmooth', fr.mode==='seek' && fr.q113===1 && an.q113===1 && fr.fps>=20 && o.seek.mfps===30 && st.hands>0); }
// mp4 (H.264 + AAC) when this browser can play it (phone Chrome can; the test browser may not have those codecs)
if(o.codecs.mp4){ o.mp4=await run('v60_land.mp4','video/mp4'); ok('mp4Sound', /Done · 1 person/.test(o.mp4.status) && o.mp4.snd.length===1 && Math.abs(o.mp4.onset-0.5)<0.1); try{ $('v2ax').click(); }catch(e){} } else o.mp4='skipped (no H.264/AAC in this test browser)';
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
