(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v109 · owner's real video: a small GIRL sitting CROSS-LEGGED on the floor eating, the phone video SIDEWAYS, another kid
// partly in the picture at the edge → v108 made an adult man floating in the air. Mock "video" (canvas pixels for the look +
// mock pose frames turned 90°, ±1.5 cm jitter): checks rotation detected (poses + look crops turned upright), the main person
// kept / the edge partial dropped, Sitting (floor, cross-legged) with the hips ON the ground in 3D + 2D and root.y = 0 (no
// float), Girl · Kid · blue-pink top, teal pants, eating (hand to mouth), face channels (eyes look, head turn / nod / tilt,
// mouth) present and applied (3D head bone + 2D head turn), the probe picks the upright turn, and the REAL reader on a
// sideways person video through the sheet (auto turn) + ↻ Rotate video.
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t43_v109.js shot.png 915 412
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id); window.__shots={};
const sw=await (await fetch('sw.js')).text();
ok('version', /v1(09|[1-9]\d)/.test($('appver').textContent) && /mm-v1(09|[1-9]\d)/.test(sw) && /v109\.js/.test(sw) && !!window.MM109);
await HSdrafts.fresh(); await sleep(400);
const fps=15, N=75, UW=360, UH=640; let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647-0.5; };
const P=(x,y,z)=>({x,y,z:z||0}), sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,k)=>a.map(v=>v*k), len=a=>Math.hypot(...a), nrm=a=>mul(a,1/(len(a)||1));
// 2-bone arm: shoulder S → wrist target T with upper / fore lengths, elbow bent toward hint
function ik(S,T,l1,l2,hint){ let d=sub(T,S), L=Math.min(len(d),l1+l2-1e-3); const dn=nrm(d); T=add(S,mul(dn,L)); const a=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-a*a)); let pr=sub(hint,mul(dn,hint[0]*dn[0]+hint[1]*dn[1]+hint[2]*dn[2])); pr=nrm(pr); return [add(add(S,mul(dn,a)),mul(pr,h)),T]; }
// seated cross-legged kid, world (m, hips at 0, y down, z away from the camera); u = eating phase 0..1 (1 = hand at the mouth)
function seated(sc,u){ const w=new Array(33).fill(0).map(()=>[0,0,0]); const S=v=>v.map(x=>x*sc);
  w[0]=S([0,-0.62,-0.1]); for(let i=1;i<=10;i++) w[i]=S([0,-0.66,-0.08]); w[2]=S([0.03,-0.66,-0.08]); w[5]=S([-0.03,-0.66,-0.08]); w[7]=S([0.08,-0.63,0]); w[8]=S([-0.08,-0.63,0]); w[9]=S([0.02,-0.58,-0.1]); w[10]=S([-0.02,-0.58,-0.1]);
  w[11]=S([0.15,-0.45,0]); w[12]=S([-0.15,-0.45,0]); w[23]=S([0.08,0,0]); w[24]=S([-0.08,0,0]);
  w[25]=S([0.27,0.04,-0.16]); w[26]=S([-0.27,0.04,-0.16]); w[27]=S([-0.06,0.07,-0.3]); w[28]=S([0.06,0.07,-0.3]); w[29]=w[27]; w[30]=w[28]; w[31]=S([-0.12,0.08,-0.34]); w[32]=S([0.12,0.08,-0.34]);
  const lap=S([-0.05,0.0,-0.28]), mouth=S([0,-0.56,-0.16]), T=add(lap,mul(sub(mouth,lap),u));
  const r=ik(w[12],T,0.24*sc,0.22*sc,[-0.3,1,-0.4]); w[14]=r[0]; w[16]=r[1]; const l=ik(w[11],S([0.12,0.0,-0.25]),0.24*sc,0.22*sc,[0.3,1,-0.3]); w[13]=l[0]; w[15]=l[1];
  w[17]=w[19]=w[21]=w[15]; w[18]=w[20]=w[22]=w[16];
  return w; }
// picture (upright, px): hips at (hx, hy), ppm px per metre — x / y follow the world (MediaPipe: same signs)
const proj=(w,hx,hy,ppm)=>w.map(p=>[hx+p[0]*ppm, hy+p[1]*ppm]);
function draw(ctx,a,L,ed){ const line=(i,j,wd,c)=>{ ctx.strokeStyle=c; ctx.lineWidth=wd; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(a[i][0],a[i][1]); ctx.lineTo(a[j][0],a[j][1]); ctx.stroke(); };
  const lw=ed*0.55;
  line(23,25,lw*1.3,L.bot); line(24,26,lw*1.3,L.bot); line(25,27,lw*1.2,L.bot); line(26,28,lw*1.2,L.bot); line(27,31,lw*0.9,L.skin); line(28,32,lw*0.9,L.skin);
  ctx.fillStyle=L.top; ctx.beginPath(); ctx.moveTo(a[11][0]+ed*0.15,a[11][1]); ctx.lineTo(a[12][0]-ed*0.15,a[12][1]); ctx.lineTo(a[24][0]-ed*0.2,a[24][1]+ed*0.15); ctx.lineTo(a[23][0]+ed*0.2,a[23][1]+ed*0.15); ctx.closePath(); ctx.fill();
  line(11,13,lw,L.sleeve); line(12,14,lw,L.sleeve); line(13,15,lw*0.8,L.skin); line(14,16,lw*0.8,L.skin);
  const n=a[0]; ctx.fillStyle=L.hair; ctx.beginPath(); ctx.ellipse(n[0],n[1]-ed*0.5,ed*0.85,ed*0.85,0,0,7); ctx.fill();
  ctx.fillStyle=L.skin; ctx.beginPath(); ctx.ellipse(n[0],n[1]-ed*0.05,ed*0.6,ed*0.64,0,0,7); ctx.fill();
  if(L.flowers){ [[-0.5,-1.0,'#ff7a1a'],[-0.15,-1.15,'#ffffff'],[0.2,-1.12,'#ff7a1a'],[0.5,-0.95,'#ffffff'],[0.0,-0.95,'#ff7a1a']].forEach(([dx,dy,c])=>{ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(n[0]+dx*ed,n[1]+dy*ed,ed*0.2,0,7); ctx.fill(); }); }
}
const toImg=(a,vis)=>a.map((p,i)=>({x:p[0]/UW,y:p[1]/UH,z:0,visibility:vis?vis(p,i):0.99,presence:0.99}));
async function scene(sideways){
  const up=document.createElement('canvas'); up.width=UW; up.height=UH; const ux=up.getContext('2d');
  const vid=document.createElement('canvas'); const frames=[], st={};
  const Lg={top:'#2a5bd0',sleeve:'#f07aa8',bot:'#14a0a0',skin:'#c68a62',hair:'#1a1412',flowers:true};
  const Lp={top:'#e8659a',sleeve:'#e8659a',bot:'#28306e',skin:'#8a5a3c',hair:'#151010',flowers:false};
  for(let f=0;f<N;f++){ const t=f/fps, u=Math.max(0,Math.sin(2*Math.PI*t/1.6-0.6)); // hand to the mouth every 1.6 s
    const sc=0.6, ppm=330, w=seated(sc,u).map(p=>[p[0]+rnd()*0.03,p[1]+rnd()*0.03,p[2]+rnd()*0.03]);
    const hx=UW*0.45+rnd()*1.5, hy=UH*0.72+rnd()*1.5, a=proj(seated(sc,u),hx,hy,ppm);
    // 2nd kid, mostly out of the picture on the right (only an arm / a shoulder / a knee inside)
    const w2=seated(0.62,0.2), a2=proj(w2,UW*1.12,UH*0.66,330);
    ux.fillStyle='#4a4a4c'; ux.fillRect(0,0,UW,UH); ux.fillStyle='#2c2c2e'; ux.fillRect(0,UH*0.78,UW,UH*0.22); ux.fillStyle='#d01818'; ux.fillRect(0,0,12,12); // a red mark at the top-left (probe test)
    const ed=Math.abs(a[7][0]-a[8][0]); draw(ux,a2,Lp,Math.abs(a2[7][0]-a2[8][0])); draw(ux,a,Lg,ed);
    let img=toImg(a), img2=toImg(a2,(p)=>p[0]>UW*0.99?0.25:0.9), W1=w.map(p=>P(...p)), W2=w2.map(p=>P(...p));
    // face reader values (as face.js gives them): eyes look to her left a bit, head turned / nodding with the eating, mouth opens at the hand
    const face={jaw:Math.min(1,u*0.9), blL:(f%40<2)?0.9:0.05, blR:(f%40<2)?0.9:0.05, sm:0.2, bu:0.1, bd:0, pk:u>0.7?0.5:0.1, lx:0.68, ly:0.45, hy:0.5+0.25*Math.sin(t*1.3), hp:0.45+0.06*u, hr:0.5+0.03};
    const hands={l:0.12, r:u>0.5?0.85:0.15}; // the eating hand closes round the food, the other stays open
    let ps=[{img,world:W1,face,hands:f%3===1?hands:undefined},{img:img2,world:W2}];
    if(sideways){ // the phone video stands sideways: picture turned 270° (up = to the left), world the same way, face eye line too
      ps=ps.map(p=>({hands:p.hands, img:p.img.map(q=>{ const r=MM109.rp(q.x,q.y,270); return Object.assign({},q,{x:r[0],y:r[1]}); }), world:p.world.map(q=>{ const r=MM109.rw(q.x,q.y,270); return {x:r[0],y:r[1],z:q.z}; }), face:p.face&&Object.assign({},p.face,{hr:((p.face.hr+0.75)%1)})}));
      MM109.drawRot(up,270,vid,640);
    } else { vid.width=UW; vid.height=UH; vid.getContext('2d').drawImage(up,0,0); }
    MM108.grab(st, vid, t, ps); frames.push(ps);
    if(f===20) window.__shots[(sideways?'side':'up')+'_video']=vid.toDataURL('image/png');
  }
  frames.fps=fps; frames.aspect=vid.width/vid.height; return frames;
}
// ---- A: sideways video
const fr=await scene(true);
o.aspectIn=+fr.aspect.toFixed(3);
const an=MMV2A.fromFrames(fr,fps,{aspect:fr.aspect});
const tr=an.tracks[0];
o.an={rot:an.rotAll, auto:an.autoRot, aspect:+an.aspect.toFixed(3), tracks:an.tracks.length, dropped:an.dropped, prep:fr.v109, acts:tr.v108&&tr.v108.acts, segs:(tr.v108&&tr.v108.segs||[]).map(s=>s.k+'@'+s.t0+'-'+s.t1), seated:tr.v109&&+tr.v109.seated.toFixed(2), yMax:Math.max(...tr.root.y), yMax0:tr.v109&&tr.v109.yMax0, eat:tr.v109&&tr.v109.eat, err:tr.v109err, xSpread:+(Math.max(...tr.root.x)-Math.min(...tr.root.x)).toFixed(3)};
ok('rotationDetected', an.autoRot===90 && an.rotAll===90 && Math.abs(an.aspect-UW/UH)<0.01);
// upright again: shoulders above the hips in the turned picture + world
const m=tr.mocap, mc=(i,k)=>[m.d[(i*17+k)*3],m.d[(i*17+k)*3+1],m.d[(i*17+k)*3+2]];
ok('uprightWorld', mc(10,3)[1] < mc(10,9)[1]-0.15 && mc(10,0)[1] < mc(10,3)[1]);
ok('mainPerson', an.tracks.length===1 && an.dropped>=1 && an.main===0);
ok('sitting', (tr.v108.acts||[]).some(a=>/^Sitting/.test(a)) && tr.v108.segs.every(s=>s.k==='floorsit') && tr.v109.seated>0.9);
ok('noFloat', o.an.yMax===0 && o.an.xSpread<0.02);
{ let mn=9; const lg=(()=>{const a=mc(0,9),b=mc(0,11),c2=mc(0,13); return Math.hypot(...sub(a,b))+Math.hypot(...sub(b,c2));})(); for(let i=0;i<m.n;i++){ mn=Math.min(mn,Math.hypot(...sub(mc(i,8),mc(i,0))),Math.hypot(...sub(mc(i,7),mc(i,0)))); } o.eatDbg={min:+mn.toFixed(3),leg:+lg.toFixed(3),n:m.n}; }
ok('eating', tr.v109.eat>=2 && (tr.acts2||[]).filter(a=>a.kind==='eat').length>=2 && (tr.v108.acts||[]).includes('Sitting (eating)'));
// look
const T0=performance.now(); const LK=await MM108.looks(an); o.lookMs=Math.round(performance.now()-T0); const lk=LK[0];
o.look=lk&&{type:lk.type,age:lk.age,top:lk.top,bottom:lk.bottom,sleeves:lk.sleeves,topCol:lk.topCol,top2:lk.top2Col,botCol:lk.botCol,hair:lk.hair,deco:lk.hairDeco,seated:lk.seated,kid:lk.kidScore,names:lk.names,dbg:lk.dbg};
const near=(hex,rgb,d)=>{ const v=parseInt(String(hex||'').slice(1),16); return Math.hypot((v>>16&255)-rgb[0],(v>>8&255)-rgb[1],(v&255)-rgb[2])<d; };
ok('kidGirl', !!lk && lk.type==='girl' && lk.age==='kid' && lk.hairDeco===true);
ok('clothes', !!lk && lk.bottom==='pants' && near(lk.topCol,[0x2a,0x5b,0xd0],60) && near(lk.botCol,[0x14,0xa0,0xa0],60) && lk.names.top2==='pink' && lk.names.bot==='teal');
// characters
await HSdrafts.fresh(); await sleep(300);
const made=MMV2A.apply(an,0,LK), c=made[0]; await sleep(300);
o.char=c&&{type:c.o.type,top:c.o.top,bottom:c.o.bottom,acts:(c.acts||[]).map(s=>s.act+'@'+s.from+'-'+s.to+(s.v2in?' in':'')),line:MM108.lineOf(c),fkeys:c.fcap&&Object.keys(c.fcap).filter(k=>Array.isArray(c.fcap[k])),rot:c.v2rot};
ok('charGirl', made.length===1 && c.o.type==='girl' && c.o.v108 && c.o.v108.age==='kid');
ok('lineSays', /^Girl · Kid · Sitting/.test(o.char.line) && /blue-pink top/.test(o.char.line) && /teal pants/.test(o.char.line));
ok('floorStep', c.acts.length===1 && c.acts[0].act==='Sit on floor' && c.acts[0].v2in===1);
// 2D: seated from the first frame, the head turned by the video's face, draws
const W=360, Hh=640, r1=window.charAt(c,c.a+1.2,W,Hh), r2=window.charAt(c,c.a+3.6,W,Hh);
o.d2={fsit:r1.pp.fsit, fse:r1.pp.fse, by:+(r1.pp.by||0).toFixed(3), turn1:+(r1.pp.turn||0).toFixed(1), turn2:+(r2.pp.turn||0).toFixed(1), h:r2.pp.v109h};
ok('seated2d', r1.pp.fsit==='cross' && r1.pp.fse===1 && r2.pp.fsit==='cross');
ok('head2d', Array.isArray(r2.pp.v109h) && Math.abs(o.d2.turn1-o.d2.turn2)>20);
// face channels present (eyes look, head turn / nod / tilt, mouth) and their values
const fv=MMFACE.fcapAt(c,c.a+1.0); o.fv=fv&&Object.fromEntries(Object.entries(fv).map(([k,v])=>[k,+(+v).toFixed(3)]));
// hands: curl from 21 points (straight finger = 0, fist = ~1), hcap on the character, 2D + 3D fingers
{ const pt=(x,y,z)=>({x,y,z:z||0}); const flat=[pt(0,0)]; for(let f=0;f<5;f++) for(let j=1;j<=4;j++) flat.push(pt(f*0.02,-0.03*j)); const fist=[pt(0,0)]; for(let f=0;f<5;f++){ fist.push(pt(f*0.02,-0.03)); fist.push(pt(f*0.02,-0.06)); fist.push(pt(f*0.02,-0.05,-0.03)); fist.push(pt(f*0.02,-0.025,-0.03)); }
  o.curl=[MM109.curlOf(flat),MM109.curlOf(fist)]; ok('curlMath', o.curl[0]<0.1 && o.curl[1]>0.7); }
o.hcap=c.hcap&&{n:c.hcap.n,fps:c.hcap.fps,l:c.hcap.l&&c.hcap.l[20],r0:c.hcap.r&&c.hcap.r[Math.round(0.55*30)],r1:c.hcap.r&&c.hcap.r[Math.round(1.35*30)]};
ok('handsCap', !!c.hcap && c.hcap.n===c.mocap.n && o.hcap.r0>60 && o.hcap.r1<35 && o.hcap.l<25);
{ const h1=window.charAt(c,c.a+0.55,W,Hh).pp.hc, h2=window.charAt(c,c.a+1.35,W,Hh).pp.hc; o.hc2d=[h1,h2]; ok('hands2d', !!h1 && h1[1]>0.6 && h2[1]<0.35); }
ok('faceChannels', !!c.fcap && ['lx','ly','hy','hp','hr','jaw','bl','pk'].every(k=>Array.isArray(c.fcap[k])) && fv.lx>0.2 && Math.abs(fv.hr)<0.3);
// 3D: hips on the ground (no float), floor style, head bone + eyes from the face
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
const m3=HS3D.mod(); window.__mm3dProbe=1; const cvs=document.createElement('canvas'); cvs.width=W; cvs.height=Hh; const gx=cvs.getContext('2d',{willReadFrequently:true});
const pr=async t=>{ H.render(gx,W,Hh,t); await sleep(10); H.render(gx,W,Hh,t+1e-4); return m3.probe(c); };
const p1=await pr(c.a+0.2), p2=await pr(c.a+3.0); const pc=await pr(c.a+0.55), po=await pr(c.a+1.35); const dT=p=>Math.hypot(p.tip_r[0]-p.thumb_r[0],p.tip_r[1]-p.thumb_r[1],p.tip_r[2]-p.thumb_r[2]);
o.p3={hand:[pc.v109hand,po.v109hand], tipThumb:[+dT(pc).toFixed(4),+dT(po).toFixed(4)], pel1:p1.pelvis, fl1:p1.fl, head1:p1.head, pel2:p2.pelvis, hd:p2.v109head};
const onFloor=p=>p.fl && p.fl.st==='cross' && p.fl.e===1 && Math.abs(p.pelvis[1]-p.fl.surf-p.fl.off)<0.04 && p.head[1]<1.2;
ok('grounded3d', onFloor(p1) && onFloor(p2));
ok('fingers3d', Array.isArray(pc.v109hand) && pc.v109hand[1]>0.6 && dT(pc)<dT(po)*0.85);
ok('head3d', Array.isArray(p2.v109head) && p2.v109head.some(v=>Math.abs(v)>0.02));
try{ H.seek(1.5); await sleep(200); H.drawNow(); const stg=document.querySelector('#stage canvas'); if(stg) window.__shots.char=stg.toDataURL('image/png'); }catch(e){ o.drawErr=String(e); }
ok('drawsOk', !o.drawErr);
// ---- B: the same scene upright: nothing turned (no false rotation)
const fu=await scene(false), au=MMV2A.fromFrames(fu,fps,{aspect:fu.aspect});
o.upright={rot:au.rotAll, tracks:au.tracks.length, acts:au.tracks[0].v108.acts};
ok('noFalseRot', au.autoRot===0 && au.rotAll===0 && au.tracks.length===1);
// ---- C: the probe (on the phone, before reading): a reader that finds the girl upright only in the upright picture
{ const fr2=await scene(true), src=document.createElement('canvas'); MM109.drawRot(document.createElement('canvas'),0,src,10); // placeholder
  const up=document.createElement('canvas'); up.width=UW; up.height=UH; const vid=document.createElement('canvas');
  // the sideways video frame = the last drawn one: rebuild it (red mark top-left upright)
  const ux=up.getContext('2d'); ux.fillStyle='#4a4a4c'; ux.fillRect(0,0,UW,UH); ux.fillStyle='#d01818'; ux.fillRect(0,0,12,12); MM109.drawRot(up,270,vid,640);
  const pose=fr2[10][0], upr=MM109.rp; // sideways landmarks of frame 10
  const fake=(cv)=>{ const d=cv.getContext('2d').getImageData(2,2,1,1).data; const red=d[0]>150&&d[1]<80;
    if(cv.width<cv.height && red) return [{img:pose.img.map(q=>{ const r=upr(q.x,q.y,90); return Object.assign({},q,{x:r[0],y:r[1]}); }), world:pose.world}];
    if(cv.width<cv.height) return [{img:pose.img.map(q=>{ const r=upr(q.x,q.y,270); return Object.assign({},q,{x:r[0],y:r[1]}); }), world:pose.world}]; // upside down
    return [{img:pose.img, world:pose.world}]; }; // sideways
  const res=await MM109.probe(vid, fake, ()=>Promise.resolve(), 3, document.createElement('canvas'));
  o.probe=res; ok('probePicks', res.rot===90 && res.scores.r90>res.scores.r0); }
// ---- D: the REAL reader on a sideways person video through the sheet (auto turn) + ↻ Rotate video
await HSdrafts.fresh(); await sleep(400); window.__v2aFps=15;
const vb=await (await fetch('studio/tests/assets/person_side.webm')).blob(), vf=new File([vb],'person_side.webm',{type:'video/webm'});
MMV2A.open(vf); let t0=performance.now();
for(let i=0;i<480 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.real={hands:window.__v2aStat&&window.__v2aStat.hands, hcap:!!(chars[chars.length-1]||{}).hcap, secs:+((performance.now()-t0)/1000).toFixed(1), status:($('v2ast')||{}).textContent, probe:window.__v109Probe, stat:window.__v2aStat&&{rot:window.__v2aStat.rot,dg:window.__v2aStat.dg}, rotBtn:($('v2arot')||{}).textContent};
const rc=chars[chars.length-1]; o.real.look=rc&&rc.v2look&&{type:rc.v2look.type,age:rc.v2look.age,top:rc.v2look.top,bottom:rc.v2look.bottom,names:rc.v2look.names}; o.real.acts=rc&&rc.v2acts; o.real.rot=rc&&rc.v2rot;
ok('realHandsRead', (o.real.hands||0)>0);
ok('realAutoTurn', /Done · 1 person/.test(o.real.status) && (o.real.rot===90 || o.real.rot===270) && /↻ Rotate video · (90|270)° \(auto\)/.test(o.real.rotBtn));
ok('realLook', !!rc && rc.o.type==='man' && rc.o.bottom==='pants' && !(rc.v2acts||[]).some(a=>/Jumping/.test(a)) && Math.max(...rc.root.y)<0.15);
const nBefore=chars.length; $('v2arot').click(); await sleep(400); t0=performance.now();
for(let i=0;i<480 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.real2={secs:+((performance.now()-t0)/1000).toFixed(1), status:($('v2ast')||{}).textContent, rotBtn:($('v2arot')||{}).textContent, chars:chars.length, before:nBefore};
ok('rotateButton', /↻ Rotate video · (0|180)°/.test(o.real2.rotBtn) && chars.length<=nBefore);
try{ $('v2ax').click(); }catch(e){}
await sleep(300);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;
})()
