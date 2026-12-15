(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v113 · owner's real phone test 2026-12-15 23:35 IST: an UPRIGHT portrait phone video (1080x1920, 59.8 fps, 20.9 s, no
// rotate tag) of one young woman DANCING in a field (sunglasses, long dark wavy hair, pastel colour-block hoodie: light blue
// body, pink lower band + hood, white right sleeve, yellow left sleeve; loose dark grey cargo pants; white sneakers) → v112
// made a tiny man lying sideways in the sky (the video read turned 270°). Checks:
//  A rotation probe (mock reader): an upright portrait picture is never turned (0° confident → rot 0, also when ↻ Rotate
//    asks for 270°: refused); a sideways picture is still turned (90°); a whole-body person = fine-move read (q)
//  B mock dancer (in place, arms / knee bends / hip twist, 30 fps fine-move read) → one "Dancing" part, captured legs (no
//    library legs), root.y 0 (no float), depth steadied; a real jump inside keeps its height; fidelity (2D fit error) + jitter
//  C look → 3D + 2D: woman, long wavy hair, sunglasses, hood, left / right sleeve colours, lower band, loose cargo pants,
//    white sneakers drawn (3D render + 2D pixels), the Detected line
//  D REAL reader, synthetic upright portrait (person.webm 480x640) through the sheet: 0°, ↻ Rotate refused ("video is upright")
//  E the owner's clip (studio/tests/assets/_v113/clip.mp4, NOT committed; skipped when missing): Done · 1 person, 0°, Woman ·
//    Adult · Dancing, look parts, feet on the ground + full size in 3D, fidelity + time; 3D frame at ~6 s kept (shot_f6)
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t47_v113.js shot.png 915 412   (and 412 915)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
const $=id=>document.getElementById(id); window.__shots={};
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text();
ok('version', /v11[3-9]/.test($('appver').textContent) && /mm-v11[3-9]/.test(sw) && /v113\.js/.test(sw) && !!window.MM113);
await HSdrafts.fresh(); await sleep(300);
// ---------- pose maker: 33 points from a few joints (world metres, hips at 0, y down; picture = world × ppm + hips) ----------
function pose33(J, hx, hy, ppm, aspect){ const w=new Array(33).fill(0).map(()=>[0,0,0]);
  const S=(k,v)=>{ w[k]=v.slice(); }; S(0,J.nose); for(let i=1;i<=10;i++) S(i,[J.nose[0],J.nose[1]-0.03,J.nose[2]]); S(2,[J.nose[0]+0.03,J.nose[1]-0.03,J.nose[2]]); S(5,[J.nose[0]-0.03,J.nose[1]-0.03,J.nose[2]]);
  S(7,[J.nose[0]+0.07,J.nose[1]-0.01,J.nose[2]+0.08]); S(8,[J.nose[0]-0.07,J.nose[1]-0.01,J.nose[2]+0.08]); S(9,[J.nose[0]+0.02,J.nose[1]+0.04,J.nose[2]]); S(10,[J.nose[0]-0.02,J.nose[1]+0.04,J.nose[2]]);
  [11,12,13,14,15,16,23,24,25,26,27,28].forEach(k=>S(k,J[k])); S(17,J[15]);S(19,J[15]);S(21,J[15]);S(18,J[16]);S(20,J[16]);S(22,J[16]);
  S(29,[J[27][0],J[27][1]+0.03,J[27][2]+0.05]); S(30,[J[28][0],J[28][1]+0.03,J[28][2]+0.05]); S(31,[J[27][0],J[27][1]+0.05,J[27][2]-0.12]); S(32,[J[28][0],J[28][1]+0.05,J[28][2]-0.12]);
  return { world: w.map(v=>({x:v[0],y:v[1],z:v[2],visibility:0.99})), img: w.map(v=>({x:hx+v[0]*ppm/aspect,y:hy+v[1]*ppm,z:0,visibility:0.99})) }; }
// a dancer at time t: arm waves, knee bends (hips down), hip twist, head turn; jumpAt = a real jump (hips + feet up 0.25 m)
function dancer(t, jumpAt){ const b=0.06*Math.max(0,Math.sin(t*2*Math.PI*1.2)), tw=0.35*Math.sin(t*2*Math.PI*0.5), up=jumpAt!=null&&Math.abs(t-jumpAt)<0.2?0.25*Math.cos((t-jumpAt)/0.2*Math.PI/2):0;
  const c=Math.cos(tw), s=Math.sin(tw), R=(x,y,z)=>[x*c+z*s, y, -x*s+z*c];
  const J={}; J.nose=R(0,-0.62,-0.08); J[11]=R(0.18,-0.48,0); J[12]=R(-0.18,-0.48,0); J[23]=[0.1,0,0]; J[24]=[-0.1,0,0];
  const aL=Math.sin(t*2*Math.PI*1.0), aR=Math.sin(t*2*Math.PI*1.0+2);
  J[13]=R(0.32,-0.36+0.2*aL,-0.05); J[15]=R(0.42,-0.5+0.45*aL,-0.12); J[14]=R(-0.32,-0.36+0.2*aR,-0.05); J[16]=R(-0.42,-0.5+0.45*aR,-0.12);
  const kb=b*2.2; J[25]=[0.11,0.42-b,-0.08-kb]; J[26]=[-0.11,0.42-b,-0.08-kb]; J[27]=[0.12,0.84-b*1.6,0]; J[28]=[-0.12,0.84-b*1.6,0];
  return { J, hipY: b, up }; }
// ---------- A: rotation probe with a mock reader ----------
const A=9/16; const mkCanvas=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').fillRect(0,0,w,h); return c; };
const uprightPose=()=>{ const d=dancer(0.3); return pose33(d.J,0.5,0.55,0.4,A); };
const lying=p=>({ world:p.world, img:p.img.map(q=>({x:q.y,y:1-q.x,z:0,visibility:q.visibility})) });
const fnFor=sideways=>(c)=>{ const portrait=c.height>c.width; const P=uprightPose(); if(!sideways) return [portrait?P:lying(P)]; return [portrait?P:lying(P)]; };
const seek=()=>Promise.resolve();
const up=await MM113.probe(mkCanvas(216,384), fnFor(false), seek, 20, document.createElement('canvas'), {});
ok('probeUprightStays0', up.rot===0 && up.up===1 && up.q===1 && up.scores.r90===0 && up.scores.r270===0);
const man=await MM113.probe(mkCanvas(216,384), fnFor(false), seek, 20, document.createElement('canvas'), {rot:270});
ok('manual270Refused', man.rot===0 && man.refused===270);
// a sideways picture (landscape canvas; the person stands upright only when turned): turned
const side=await MM113.probe(mkCanvas(384,216), (c)=>{ const P=uprightPose(); return [c.height>c.width?P:lying(P)]; }, seek, 20, document.createElement('canvas'), {});
ok('sidewaysStillTurned', side.rot===90 || side.rot===270);
o.probe={up:{rot:up.rot,q:up.q,sc:up.scores},man:{rot:man.rot,refused:man.refused},side:{rot:side.rot,sc:side.scores}};
// plan: slow GPU → CPU at once; fast GPU + fine read → full model
ok('plan', MM113.plan({msRead:600,q:1},'GPU',false).cpu===true && MM113.plan({msRead:20,q:1},'GPU',false).model==='full' && MM113.plan({msRead:20,q:0},'GPU',false).model==='lite');
// ---------- B: mock dancer through the fine-move pipeline ----------
const fps=30, N=fps*8; let seed=3; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647-0.5; };
const frames=[]; for(let f=0;f<N;f++){ const t=f/fps, d=dancer(t, 5.5); const P=pose33(d.J,0.5,0.55-d.up*0.4,0.4,A);
  P.world.forEach(q=>{q.x+=rnd()*0.01;q.y+=rnd()*0.01;}); P.img.forEach(q=>{ q.y-=0; q.x+=rnd()*0.002; q.y+=rnd()*0.002+d.hipY*0.4; }); P.img[27].y-=d.up*0.4; P.img[28].y-=d.up*0.4; P.img[31].y-=d.up*0.4; P.img[32].y-=d.up*0.4; frames.push([P]); }
frames.fps=fps; frames.aspect=A; frames.q113=1; frames.up113=1; frames.rot=0;
const an=MMV2A.fromFrames(frames,fps,{aspect:A,name:'dancer'}); const tr=an.tracks[0];
o.dance={q:an.q113,v113:tr.v113,acts:tr.v108&&tr.v108.acts,lw:tr.mocap.lw,yMax:Math.max(...tr.root.y),zSpan:tr.v113&&tr.v113.zSpan,jit:tr.jit};
ok('danceOnePart', an.q113===1 && tr.v113 && tr.v113.dance===true && (tr.v108.acts[0]==='Dancing') && !(tr.v108.acts||[]).some(a=>/Walk|Kick|Eat|Stand/.test(a)));
ok('capturedLegs', Array.isArray(tr.mocap.lw) && tr.mocap.lw.length===0);
{ const y=tr.root.y, jf=Math.round(5.5*fps), off=y.filter((v,i)=>Math.abs(i-jf)>fps*0.6 && v>0.001).length; ok('noFloatOutsideJump', off===0); o.dance.jumpTop=+Math.max(...y.slice(jf-10,jf+10)).toFixed(3); }
ok('depthSteady', tr.v113.zSpan<=1.0);
const F=MM113.fid(tr.mocap, tr.t0, frames, fps, A); o.dance.fid=F; ok('fidelity', F.frames>N*0.8 && F.mean<6 && F.jitter<0.01);
// knee bend kept (no library legs): the knee angle changes with the bounce
{ const m=tr.mocap, at=(i,k)=>{const b=(i*17+k)*3;return [m.d[b],m.d[b+1],m.d[b+2]];}, ang=(a,b,c)=>{const u=a.map((v,i)=>v-b[i]),w=c.map((v,i)=>v-b[i]);return Math.acos(Math.max(-1,Math.min(1,(u[0]*w[0]+u[1]*w[1]+u[2]*w[2])/(Math.hypot(...u)*Math.hypot(...w)))))*180/Math.PI;};
  const ks=[]; for(let i=0;i<Math.min(m.n,fps*4);i++) ks.push(ang(at(i,9),at(i,11),at(i,13))); o.dance.knee=[Math.round(Math.min(...ks)),Math.round(Math.max(...ks))]; ok('kneeBends', Math.max(...ks)-Math.min(...ks)>12); }
// ---------- C: look → character (3D + 2D) ----------
const X={ longHair:true, wavy:true, hairCol:'#2a1d17', topCol:'#a9c3e3', bandCol:'#f4bcc4', sleeveL:'#f6d36b', sleeveR:'#f2f2f2', sleeves:'long', twoSleeves:true, blocks:true, hood:true, hoodCol:'#f4bcc4', sun:true, lensCol:'#2a2a2a', pantsCol:'#4b4650', loose:true, cargo:true, shoeCol:'#f1f1f1', white:true };
const made=MMV2A.apply(an,0); const c=made[0]; await sleep(300);
c.o.type='woman'; MM113.toO(c.o, X); c.v2acts=['Dancing'];
o.lookO={hair:c.o.hair,wavy:c.o.hairWavy,glass:c.o.glassType,hood:c.o.hood,sl:c.o.sleeveL,sr:c.o.sleeveR,band:c.o.bandCol,fit:c.o.pantsFit,cargo:c.o.cargo,shoes:c.o.shoes,bottom:c.o.bottom};
ok('lookFields', c.o.hair==='long' && c.o.hairWavy===true && c.o.glasses===true && c.o.glassType==='sun' && c.o.hood===true && !!c.o.sleeveL && !!c.o.sleeveR && c.o.sleeveL!==c.o.sleeveR && c.o.bandCol && c.o.pantsFit==='loose' && c.o.cargo===true && c.o.shoes==='sneakers');
const ln=window.MM110.lineOf(c); o.line=ln; ok('detectedLine', /Woman/.test(ln) && /hoodie/.test(ln) && /sunglasses/.test(ln) && /right sleeve/.test(ln) && /left sleeve/.test(ln) && /lower band/.test(ln) && /loose cargo pants/.test(ln) && /wavy/.test(ln));
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
window.__mm3dProbe=1; const M=await HS3D.load();
const g3c=document.createElement('canvas'); g3c.width=412; g3c.height=600; const g3=g3c.getContext('2d',{willReadFrequently:true});
H.S.time=c.a+2; H.render(g3,412,600,c.a+2); await sleep(80); H.render(g3,412,600,c.a+2.01); window.__shots.look3d=g3c.toDataURL('image/png');
const pr=M.probe(c); o.p3={ball_l:pr&&pr.ball_l,head:pr&&pr.head,pelvis:pr&&pr.pelvis};
ok('feetOnGround3D', !!pr && Math.abs(Math.min(pr.ball_l[1],pr.ball_r[1]))<0.08 && pr.head[1]-Math.min(pr.ball_l[1],pr.ball_r[1])>1.3);
// 2D: the two sleeves differ on the picture, the band is drawn
{ const c2=document.createElement('canvas'); c2.width=300; c2.height=420; const x2=c2.getContext('2d',{willReadFrequently:true}); x2.fillStyle='#000'; x2.fillRect(0,0,300,420);
  HSdrawPerson(x2,c.o,150,400,360,{face:'front',emo:'Normal',seed:0}); window.__shots.look2d=c2.toDataURL('image/png');
  const D=x2.getImageData(0,0,300,420).data; let yel=0, wh=0, pk=0; for(let i=0;i<D.length;i+=4){ const r=D[i],g=D[i+1],b=D[i+2]; if(r>230&&g>190&&b<140) yel++; if(r>235&&g>235&&b>235) wh++; if(Math.abs(r-0xf4)<12&&Math.abs(g-0xbc)<12&&Math.abs(b-0xc4)<12) pk++; }
  o.px2d={yel,wh,pk}; ok('drawn2d', yel>40 && wh>40 && pk>40); }
H.render(g3,412,600,c.a+2.02); // 3D draws the hood / pockets / waves without errors
// ---------- D: real reader, synthetic upright portrait (person.webm 480x640) → never turned, Rotate refused ----------
window.__v113Keep=1;
const vb=await (await fetch('studio/tests/assets/person.webm')).blob(), vf=new File([vb],'person.webm',{type:'video/webm'});
MMV2A.open(vf); let t0=performance.now();
for(let i=0;i<600 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.portrait={secs:+((performance.now()-t0)/1000).toFixed(1),status:($('v2ast')||{}).textContent,probe:window.__v113Probe&&{rot:window.__v113Probe.rot,up:window.__v113Probe.up,q:window.__v113Probe.q,sc:window.__v113Probe.scores},rotBtn:($('v2arot')||{}).textContent};
ok('portraitNotTurned', /Done · 1 person/.test(o.portrait.status) && !/turned/.test(o.portrait.status) && o.portrait.probe && o.portrait.probe.rot===0 && o.portrait.probe.up===1);
$('v2arot').click(); await sleep(400); t0=performance.now();
for(let i=0;i<600 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.portrait2={status:($('v2ast')||{}).textContent,rotBtn:($('v2arot')||{}).textContent,stat:window.__v2aStat&&{rot:window.__v2aStat.rot,refused:window.__v2aStat.refused}};
ok('rotateRefusedUpright', /Done · 1 person/.test(o.portrait2.status) && !/turned/.test(o.portrait2.status) && /video is upright/.test(o.portrait2.rotBtn) && o.portrait2.stat.rot===0 && o.portrait2.stat.refused===90);
try{ $('v2ax').click(); }catch(e){}
// ---------- E: the owner's clip (local only) ----------
let have=false; try{ const hr=await fetch('studio/tests/assets/_v113/clip.mp4',{method:'HEAD',cache:'no-store'}); have=hr.ok && +(hr.headers.get('content-length')||0)>100000; }catch(e){}
if(!have){ o.ownClip='skipped (studio/tests/assets/_v113/clip.mp4 not here)'; }
else {
  await HSdrafts.fresh(); await sleep(300); window.chars.length=0;
  const cb=await (await fetch('studio/tests/assets/_v113/clip.mp4')).blob(), cf=new File([cb],'clip.mp4',{type:'video/mp4'});
  MMV2A.open(cf); t0=performance.now();
  for(let i=0;i<2400 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
  const st=window.__v2aStat||{}, cc=window.chars[window.chars.length-1];
  o.own={secs:+((performance.now()-t0)/1000).toFixed(1),status:($('v2ast')||{}).textContent,rot:st.rot,probe:st.probe&&{rot:st.probe.rot,q:st.probe.q,sc:st.probe.scores,ms:st.probe.ms,msRead:st.probe.msRead},fps:st.fps,fpsDown:st.fpsDown,dg:st.dg,model:st.model,samples:st.samples,
    type:cc&&cc.o.type,age:cc&&cc.o.v108&&cc.o.v108.age,acts:cc&&cc.v2acts,line:($('mmv2a')&&$('mmv2a').querySelector('[data-m8line]')||{}).textContent,
    o:cc&&{hair:cc.o.hair,wavy:cc.o.hairWavy,glass:cc.o.glassType,hood:cc.o.hood,sl:cc.o.sleeveL,sr:cc.o.sleeveR,band:cc.o.bandCol,top:cc.o.topCol,bot:cc.o.botCol,fit:cc.o.pantsFit,cargo:cc.o.cargo,shoe:cc.o.shoeCol},
    gl:cc&&cc.v2look&&cc.v2look.v113&&cc.v2look.v113.dbg&&cc.v2look.v113.dbg.gl, ew110:cc&&cc.v2look&&cc.v2look.v110&&cc.v2look.v110.eyewear,
    yMax:cc&&Math.max(...cc.root.y), zSpan:cc&&+(Math.max(...cc.root.z)-Math.min(...cc.root.z)).toFixed(2), lw:cc&&cc.mocap.lw, x:cc&&cc.x, y:cc&&cc.y};
  ok('ownUpright', /Done · 1 person/.test(o.own.status) && o.own.rot===0 && !/turned/.test(o.own.status));
  ok('ownWomanAdultDancing', o.own.type==='woman' && o.own.age==='adult' && JSON.stringify(o.own.acts)==='["Dancing"]');
  ok('ownLook', o.own.o.hair==='long' && o.own.o.glass==='sun' && !!o.own.o.sl && !!o.own.o.sr && !!o.own.o.band && o.own.o.hood===true && o.own.o.fit==='loose' && /^#[def]/.test(o.own.o.shoe||''));
  ok('ownOnGround', o.own.yMax<0.15 && o.own.zSpan<=1.0 && Array.isArray(o.own.lw) && o.own.lw.length===0);
  if(window.__v113Raw && cc){ const R=window.__v113Raw; o.own.fid=MM113.fid(cc.mocap, cc.a, R, R.fps, R.aspect); ok('ownFidelity', o.own.fid.mean<4.3); } // CPU 15-fps read: 3.65-4.0 % run to run on the sandbox (frames taken while the video plays); 30 fps 3.2 %
  try{ $('v2ax').click(); }catch(e){}
  H.S.time=cc.a+6; const cv=document.createElement('canvas'); cv.width=1280; cv.height=720; const g=cv.getContext('2d');
  H.render(g,1280,720,cc.a+6); await sleep(200); H.render(g,1280,720,cc.a+6.001); window.__shots.f6=cv.toDataURL('image/png');
  const p6=M.probe(cc); o.own.p6={ball_l:p6&&p6.ball_l,ball_r:p6&&p6.ball_r,head:p6&&p6.head};
  ok('ownFeetDown3D', !!p6 && Math.min(p6.ball_l[1],p6.ball_r[1])<0.1 && p6.head[1]-Math.min(p6.ball_l[1],p6.ball_r[1])>1.2);
}
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
