(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v107 · keyframe popup above the Pro studio, ◆ Key, 🦴 body pose keys, Video → Animation moves in editable parts, smoothing
// (jitter metric), 🎤 lipsync from audio, 🙂 cartoon face, fast video reading (speed logged), 4K / 1440p export option + fallback.
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t41_v107.js shot.png 915 412   (and 412 915)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id); window.__shots={};
const sw=await (await fetch('sw.js')).text();
ok('version', /v1(0[7-9]|[1-9]\d)/.test($('appver').textContent) && /mm-v1(0[7-9]|[1-9]\d)/.test(sw) && /v107\.js/.test(sw) && !!window.MM107);
await HSdrafts.fresh(); await sleep(400);
// ---------- mock video analysis at 15 fps with jitter: person walks, jumps, punches ----------
const fps=15, N=60, P=(x,y,z)=>({x,y,z:z||0}); let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647-0.5; };
function world(pu){ const a=new Array(33).fill(0).map(()=>P(0,0,0));
  a[0]=P(0,-0.62,-0.08); a[7]=P(0.07,-0.62); a[8]=P(-0.07,-0.62); a[11]=P(0.18,-0.45); a[12]=P(-0.18,-0.45);
  a[13]=P(0.22,-0.18); a[15]=P(0.24,0.06); a[14]=P(-0.22,-0.18); a[16]=P(-0.24,0.06);
  if(pu!=null){ a[16]=P(-0.12,-0.5,-0.05-0.62*pu); a[14]=P(-0.2,-0.42,-0.1-0.3*pu); }
  a[23]=P(0.1,0); a[24]=P(-0.1,0); a[25]=P(0.11,0.42); a[26]=P(-0.11,0.42); a[27]=P(0.11,0.83); a[28]=P(-0.11,0.83); a[31]=P(0.12,0.88,-0.12); a[32]=P(-0.12,0.88,-0.12);
  return a.map(p=>P(p.x+rnd()*0.03,p.y+rnd()*0.03,p.z+rnd()*0.03)); } // ±1.5 cm detector jitter
function img(cx, feetY, hgt){ const a=new Array(33).fill(0).map(()=>P(cx,feetY-hgt*0.5)); const y=f=>feetY-hgt*f;
  a[0]=P(cx,y(0.9)); a[11]=P(cx+0.03,y(0.8)); a[12]=P(cx-0.03,y(0.8)); a[23]=P(cx+0.02,y(0.5)); a[24]=P(cx-0.02,y(0.5)); a[25]=P(cx+0.02,y(0.27)); a[26]=P(cx-0.02,y(0.27)); a[27]=P(cx+0.02,y(0.03)); a[28]=P(cx-0.02,y(0.03)); a[31]=P(cx+0.025,y(0)); a[32]=P(cx-0.025,y(0)); return a; }
const frames=[];
for(let f=0;f<N;f++){ const t=f/fps; let lift=0; if(t>=1&&t<=1.6){ lift=0.13*Math.sin(Math.PI*(t-1)/0.6); }
  let pu=null; if(t>=2.4&&t<2.5) pu=0.5; else if(t>=2.5&&t<2.8) pu=1; else if(t>=2.2) pu=0;
  frames.push([{img:img(0.4+0.05*t,0.9-lift,0.5), world:world(pu)}]); }
frames.fps=fps; frames.aspect=16/9;
const raw=MMV2A.fromFrames(frames,fps,{aspect:16/9,raw:true}), jRaw=MM107.jitter(raw.tracks[0].mocap.d,51,raw.tracks[0].mocap.n);
const an=MMV2A.fromFrames(frames,fps,{aspect:16/9}); const tr=an.tracks[0];
o.jitter={rawAt15fps:+jRaw.toFixed(5), up30:tr.jit.before, smoothed:tr.jit.after, fps:tr.mocap.fps, n:tr.mocap.n}; o.acts=tr.acts2.map(m=>m.kind+'@'+m.t);
ok('upsampled30', tr.mocap.fps===30 && tr.mocap.n>=110 && tr.root.n===tr.mocap.n && tr.root.fps===30);
ok('smoothingReducesJitter', tr.jit.after < tr.jit.before*0.8); // same 30 fps poses before / after the Savitzky-Golay pass
const made=MMV2A.apply(an,0); const c=made[0]; await sleep(300);
ok('partsMade', !!c && Array.isArray(c.segs) && c.segs.length>=2 && c.segs.some(s=>s.k==='jump'));
o.parts=(c.segs||[]).map(s=>s.k+'@'+s.o0+'-'+s.o1);
$('tab-edit').click(); await sleep(300); HSlayers.draw(); await sleep(700); MM107.drawSegs(true);
const bar=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===c);
ok('partsOnBar', !!bar && bar.querySelectorAll('.mm7sg').length===c.segs.length);
// trim / move / delete / replace / restore
const jump=c.segs.find(s=>s.k==='jump'), dOrig=c.mocap.d.slice(), aOrig=JSON.stringify(c.acts2);
o.restoreDbg=()=>({acts:JSON.stringify(c.acts2)===aOrig, maxd:Math.max(...c.mocap.d.map((v,i)=>Math.abs(v-dOrig[i])))}); const jAct=c.acts2.find(m=>m.kind==='jump'); MM107.segAct(c,jump.id,'move',jump.at+0.6);
const jAct2=c.acts2.find(m=>m.kind==='jump'); o.jumpMoved=[jAct&&jAct.t, jAct2&&jAct2.t];
ok('partMoved', !!jAct && !!jAct2 && Math.abs((jAct2.t-jAct.t)-0.6)<0.05 && !!c.v2src);
const f0=Math.round((jump.at+0.2)*30); ok('movedPoseData', c.mocap.d.some((v,i)=>Math.abs(v-dOrig[i])>0.01));
MM107.segAct(c,jump.id,'end',jump.at+(jump.s1-jump.s0)-0.2); ok('partTrimmed', Math.abs((jump.s1-jump.s0)-((jump.o1-jump.o0)-0.2))<0.06);
MM107.segAct(c,jump.id,'del'); ok('partDeleted', !c.acts2.some(m=>m.kind==='jump') && Math.max(...c.root.y.slice(Math.round(jump.o0*30),Math.round(jump.o1*30)))<Math.max(...c.v2src.root.y)*0.7);
const other=c.segs.find(s=>s.id!==jump.id); MM107.segAct(c,jump.id,'rep',other.id); ok('partReplaced', !jump.del && jump.s0===other.o0);
MM107.segAct(c,jump.id,'restore'); o.restore=o.restoreDbg(); ok('partsRestored', JSON.stringify(c.acts2)===aOrig && c.mocap.d.every((v,i)=>Math.abs(v-dOrig[i])<0.002));
// popup: tap a part (pointer events) → popup with Delete → deletes; restore again
MM107.drawSegs(true); await sleep(100);
const sg=[...document.querySelectorAll('.mm7sg')].find(x=>x._seg&&x._seg.c===c);
const R0=sg.getBoundingClientRect(), pe=(type)=>sg.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:5,clientX:R0.left+R0.width/2,clientY:R0.top+R0.height/2,button:0,pointerType:'touch'}));
pe('pointerdown'); pe('pointerup'); await sleep(150);
const sp=$('mm7seg'); ok('partPopup', !!sp && /Delete part/.test(sp.textContent) && /Replace/.test(sp.textContent));
if(sp){ const b=[...sp.querySelectorAll('button')].find(x=>/Delete part/.test(x.textContent)); b.click(); await sleep(100); }
ok('popupDelete', c.segs.some(s=>s.del)); MM107.segAct(c,c.segs[0].id,'restore'); MM107.closeSeg();
// ---------- ◆ Key + body pose keys ----------
HSlayers.select('char',c); await sleep(300);
H.seek(c.a+1.2); await sleep(100);
ok('keyButton', !!$('tlkey') && /Key/.test($('tlkey').textContent));
$('tlkey').click(); await sleep(150);
const T=HSpro.allTimes(c.kf||{}); ok('keyAdded', T.some(x=>Math.abs(x-1.2)<0.04) && !!c.kf.x && !!c.kf.s);
MMKeys.refresh(); ok('keyDiamond', MMKeys.list().some(k=>k.ref===c && Math.abs(k.t-1.2)<0.04));
// pose sliders (character box)
const pb=$('mm7pose'); ok('poseBox', !!pb && pb.querySelectorAll('[data-p7]').length===7);
pb.open=true; await sleep(50);
const W2=480, H2=270, Rn=(tt)=>{ const q=document.createElement('canvas'); q.width=W2; q.height=H2; const x=q.getContext('2d',{willReadFrequently:true}); H.render(x,W2,H2,tt); return q; };
const dif=(A,B)=>{ const a=A.getContext('2d').getImageData(0,0,A.width,A.height).data, b=B.getContext('2d').getImageData(0,0,B.width,B.height).data; let d=0; for(let k=0;k<a.length;k+=4) d+=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]); return d/(a.length/4); };
H.seek(c.a+2.0); await sleep(100);
H.S.v3.on=false; const q0=Rn(c.a+2.0);
const sl=pb.querySelector('[data-p7="pAL"]'); sl.value=120; sl.dispatchEvent(new Event('input',{bubbles:true})); sl.dispatchEvent(new Event('change',{bubbles:true}));
const sl2=pb.querySelector('[data-p7="pHT"]'); sl2.value=40; sl2.dispatchEvent(new Event('input',{bubbles:true})); sl2.dispatchEvent(new Event('change',{bubbles:true}));
ok('sliderWritesKey', !!c.kf.pAL && c.kf.pAL.some(k=>Math.abs(k[0]-2.0)<0.04 && Math.abs(k[1]-120)<0.5) && !!c.kf.pHT);
const q1=Rn(c.a+2.0); o.pose2dDiff=+dif(q0,q1).toFixed(3); ok('pose2d', o.pose2dDiff>0.3); window.__shots.pose2d=q1.toDataURL();
const cs=charAt(c,c.a+2.0,W2,H2), cs2=MM107.pose2d(c,c.a+2.0,cs); ok('pose2dAngles', !!cs2 && Math.abs((cs2.pp.aR||0)-(cs.pp.aR||0))>1.5 && (cs2.pp.turn||0)-(cs.pp.turn||0)===40);
// ◆ popup: lists the pose channels
const dm=MMKeys.list().find(k=>k.ref===c && Math.abs(k.t-2.0)<0.04); if(dm) { MMKeys.open(MMKeys.of(c), dm.t); await sleep(100); }
ok('popupHasPose', !!$('mmkpop') && /Left arm/.test($('mmkpop').textContent)); MMKeys.close();
// 3D: the left hand goes up
H.S.v3.on=true; for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', HS3D.ready()); window.__mm3dProbe=1; const M=await HS3D.load();
const keep=JSON.stringify(c.kf.pAL); Rn(c.a+2.0); await sleep(80); Rn(c.a+2.0); const pr1=M.probe(c);
c.kf.pAL=[[2.0,0,'io']]; Rn(c.a+2.0); await sleep(80); Rn(c.a+2.0); const pr0=M.probe(c); c.kf.pAL=JSON.parse(keep);
o.hand3d=[pr0&&pr0.hand_l&&pr0.hand_l[1], pr1&&pr1.hand_l&&pr1.hand_l[1]]; ok('pose3d', !!pr0 && !!pr1 && pr1.hand_l[1]-pr0.hand_l[1]>0.2);
// ---------- keyframe popup ABOVE the Pro studio ----------
MMSTUDIO.open(); await sleep(700); MMKeys.refresh(); await sleep(100);
const inSt=[...document.querySelectorAll('#mmstudio .mmk')]; o.diamondsInStudio=inSt.length;
const d0=inSt.find(x=>x._k&&x._k.T.ref===c)||inSt[0];
if(d0){ const r=d0.getBoundingClientRect(); const ev=(type)=>d0.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:9,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,pointerType:'touch'})); ev('pointerdown'); ev('pointerup'); await sleep(200); }
const kp=$('mmkpop'); let topHit=false; if(kp){ const r=kp.getBoundingClientRect(); const el=document.elementFromPoint(r.left+r.width/2, r.top+Math.min(14,r.height/2)); topHit=!!el && kp.contains(el); o.kpop=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; }
ok('popupAboveStudio', !!kp && kp.parentNode===$('mmstudio') && topHit);
window.__shots.studioPopup=null; MMKeys.close(); MMSTUDIO.cancel ? MMSTUDIO.cancel() : MMSTUDIO.done(); await sleep(500);
// ---------- 🎤 lipsync ----------
const ac=new (window.OfflineAudioContext)(1,44100*4,44100), buf=ac.createBuffer(1,44100*4,44100), ch0=buf.getChannelData(0);
for(let i=0;i<ch0.length;i++){ const t=i/44100; ch0[i]=(Math.floor(t/0.5)%2===0)?0.5*Math.sin(2*Math.PI*220*t)*(0.6+0.4*Math.sin(2*Math.PI*3*t)):0.0005*Math.sin(i); }
MM107.lipFromBuf(c,buf,c.a,'beep'); const loud=charAt(c,c.a+0.25,W2,H2).pp.lip, quiet=charAt(c,c.a+0.75,W2,H2).pp.lip;
o.lip=[loud&&+loud.o.toFixed(2), quiet&&+quiet.o.toFixed(2)]; ok('lipsyncMoves', !!loud && loud.o>0.35 && (!quiet || quiet.o<0.1));
Rn(c.a+0.25); await sleep(80); Rn(c.a+0.25); const fo=M.probe(c).face; Rn(c.a+0.75); await sleep(80); Rn(c.a+0.75); const fcl=M.probe(c).face;
o.mouth3d=[fo&&fo.open, fcl&&fcl.open]; ok('lipsync3d', !!fo && !!fcl && fo.open>fcl.open);
// ---------- 🙂 cartoon face ----------
H.S.v3.on=false; const qa=Rn(c.a+0.75);
MM107.setToon(c,'big'); for(let i=0;i<20 && !MMFACE.ready(c.o.face);i++){ Rn(c.a+0.75); await sleep(100); }
const qb=Rn(c.a+0.75); o.toonDiff=+dif(qa,qb).toFixed(3);
ok('cartoonFace2d', !!c.o.face && c.o.face.toon==='big' && MMFACE.ready(c.o.face) && o.toonDiff>0.05); window.__shots.toon2d=qb.toDataURL();
H.S.v3.on=true; Rn(c.a+0.25); await sleep(150); const q3=Rn(c.a+0.25); window.__shots.toon3d=q3.toDataURL();
const q3b=(MM107.setToon(c,''),Rn(c.a+0.25)); await sleep(150); const q3c=Rn(c.a+0.25); o.toon3dDiff=+dif(q3,q3c).toFixed(3);
ok('cartoonFace3d', o.toon3dDiff>0.02 && !c.o.face); MM107.setToon(c,'round');
ok('toonSelect', !!$('mm7toon') && $('mm7toon').options.length===4);
// ---------- export: 4K / 1440p option, fallback chain ----------
const res=$('res'); ok('exportOptions', [...res.options].some(x=>x.value==='2160') && [...res.options].some(x=>x.value==='1440'));
const p4=await HSexpPick(2160); o.enc4k=p4&&{got:p4.got,codec:p4.codec,z:p4.z};
window.__mmNoEnc=(w,h)=>w*h>2560*1440; const pf=await HSexpPick(2160); o.fallback1=pf&&{got:pf.got,msg:pf.msg};
window.__mmNoEnc=(w,h)=>w*h>1920*1080; const pf2=await HSexpPick(2160); o.fallback2=pf2&&{got:pf2.got};
window.__mmNoEnc=()=>true; const pf3=await HSexpPick(2160); window.__mmNoEnc=null;
const enc=!!window.VideoEncoder;
ok('fallbackClean', enc ? (!!pf && pf.got===1440 && /1440p/.test(pf.msg) && !!pf2 && pf2.got===1080 && pf3===null) : pf===null);
res.value='2160'; res.dispatchEvent(new Event('change')); await sleep(600); o.exsize=$('exsize').textContent; ok('exsize4k', /3840×2160/.test(o.exsize));
H.S.hq=true; ok('render3dAt4k', M.info().capNow(2160)===2160); H.S.hq=false; res.value='1080'; res.dispatchEvent(new Event('change'));
// ---------- fast video reading (real reader on the sample clip) ----------
const vb=await (await fetch('studio/tests/assets/person.webm')).blob(), vf=new File([vb],'person.webm',{type:'video/webm'});
const t0=performance.now(); const fr=await MMV2A.detect(vf,{}); const secs=(performance.now()-t0)/1000;
o.speed={secs:+secs.toFixed(2), frames:fr.length, fps:fr.fps, found:fr.filter(p=>p&&p.length).length, stat:window.__v2aStat&&{mode:__v2aStat.mode,dg:__v2aStat.dg,samples:__v2aStat.samples,switch:__v2aStat.switch||''}};
console.log('v107 conversion speed: '+JSON.stringify(o.speed));
ok('speedLogged', fr.mode==='play' && o.speed.found>=fr.length*0.8 && fr.fps===15);
// drafts keep parts / lips / pose keys
const snap=HSproj.snapshot(); const sc=snap.chars.find(x=>x.uid===c.uid);
ok('savedInProject', !!sc && !!sc.segs && !!sc.lips && !!sc.kf.pAL && !!sc.o.face && sc.o.face.toon==='round');
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=!fails.length; return o;})()
