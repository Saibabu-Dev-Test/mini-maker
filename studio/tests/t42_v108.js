(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v108 · Video → Animation without glitches + auto look. Mock "videos" drawn on a canvas (pixels for the look) + mock pose
// reader frames (jitter, joint pops, a left / right flip): (A) a grown man in a blue T-shirt + dark pants WALKING across,
// (B) a small girl in a pink frock JUMPING twice. Checks: joint pops / jitter / foot slide before (v107 path) → after (v108),
// walk / jump parts, gender + age + top / bottom type + colours on the character, the Detected card + Change, 2D draw,
// then the REAL reader on person.webm (man, blue T-shirt, grey pants) through the app's sheet with its Detected card.
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t42_v108.js shot.png 915 412   (and 412 915)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id); window.__shots={};
const sw=await (await fetch('sw.js')).text();
ok('version', /v1(0[8-9]|[1-9]\d)/.test($('appver').textContent) && /mm-v1(0[8-9]|[1-9]\d)/.test(sw) && /v108\.js/.test(sw) && !!window.MM108 && MM108.ST.models===false);
await HSdrafts.fresh(); await sleep(400);
const fps=15, CW=640, CH=360, AS=CW/CH; let seed=11; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647-0.5; };
const P=(x,y,z)=>({x,y,z:z||0});
// ---- image landmarks in pixels → normalised; prop = body proportions (y up, in body heights)
function body(cx, feetPx, Hp, kid, sw, lift){ // sw = leg swing (-1..1)
  const pr=kid?{an:0.04,kn:0.2,hip:0.38,sh:0.66,nose:0.83,ear:0.85,eye:0.86,top:1,earW:0.08,shW:0.13,hipW:0.075}:{an:0.04,kn:0.28,hip:0.52,sh:0.81,nose:0.9,ear:0.915,eye:0.925,top:1,earW:0.05,shW:0.12,hipW:0.065};
  const y=f=>feetPx-lift-Hp*f, X=d=>cx+d*Hp, a=new Array(33).fill(0).map(()=>[cx,y(0.5)]);
  a[0]=[X(0),y(pr.nose)]; a[1]=a[2]=a[3]=[X(0.02),y(pr.eye)]; a[4]=a[5]=a[6]=[X(-0.02),y(pr.eye)]; a[2]=[X(0.02),y(pr.eye)]; a[5]=[X(-0.02),y(pr.eye)];
  a[7]=[X(pr.earW),y(pr.ear)]; a[8]=[X(-pr.earW),y(pr.ear)]; a[9]=[X(0.01),y(pr.nose-0.02)]; a[10]=[X(-0.01),y(pr.nose-0.02)];
  a[11]=[X(pr.shW),y(pr.sh)]; a[12]=[X(-pr.shW),y(pr.sh)];
  const armL=(pr.sh-pr.hip)*0.55; a[13]=[X(pr.shW+0.02),y(pr.sh-armL)]; a[14]=[X(-pr.shW-0.02),y(pr.sh-armL)]; a[15]=[X(pr.shW+0.03),y(pr.sh-2*armL)]; a[16]=[X(-pr.shW-0.03),y(pr.sh-2*armL)];
  a[17]=a[19]=a[21]=a[15]; a[18]=a[20]=a[22]=a[16];
  a[23]=[X(pr.hipW),y(pr.hip)]; a[24]=[X(-pr.hipW),y(pr.hip)];
  const s=0.09*sw; a[25]=[X(pr.hipW+0.012+s*0.5),y(pr.kn)]; a[26]=[X(-pr.hipW-0.012-s*0.5),y(pr.kn)]; a[27]=[X(pr.hipW+0.01+s),y(pr.an)]; a[28]=[X(-pr.hipW-0.01-s),y(pr.an)];
  a[29]=[a[27][0]-0.01*Hp,y(0.01)]; a[30]=[a[28][0]-0.01*Hp,y(0.01)]; a[31]=[a[27][0]+0.03*Hp,y(0)]; a[32]=[a[28][0]+0.03*Hp,y(0)];
  return a;
}
const norm=a=>a.map(p=>({x:p[0]/CW,y:p[1]/CH,z:0,visibility:0.99,presence:0.99}));
// ---- draw that body on the canvas (an original simple person, not a real one)
function draw(ctx, a, L){
  ctx.fillStyle='#7d8c80'; ctx.fillRect(0,0,CW,CH); ctx.fillStyle='#6b7a6e'; ctx.fillRect(0,CH*0.82,CW,CH*0.18);
  const line=(i,j,w,c)=>{ ctx.strokeStyle=c; ctx.lineWidth=w; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(a[i][0],a[i][1]); ctx.lineTo(a[j][0],a[j][1]); ctx.stroke(); };
  const mid=(i,j,u)=>[a[i][0]+(a[j][0]-a[i][0])*u,a[i][1]+(a[j][1]-a[i][1])*u];
  const ed=Math.abs(a[7][0]-a[8][0]), lw=ed*0.55;
  // legs: thigh + shin
  if(L.frock){ line(25,27,lw,L.skin); line(26,28,lw,L.skin); }
  else { line(23,25,lw*1.2,L.bot); line(24,26,lw*1.2,L.bot); line(25,27,lw*1.1,L.bot); line(26,28,lw*1.1,L.bot); }
  line(27,31,lw*0.9,L.shoe); line(28,32,lw*0.9,L.shoe);
  // torso (+ frock to below the knees, between the knees too)
  ctx.fillStyle=L.top; ctx.beginPath(); ctx.moveTo(a[11][0]+ed*0.15,a[11][1]); ctx.lineTo(a[12][0]-ed*0.15,a[12][1]);
  if(L.frock){ const k1=mid(26,28,0.15), k0=mid(25,27,0.15); ctx.lineTo(k1[0]-ed*0.5,k1[1]); ctx.lineTo(k0[0]+ed*0.5,k0[1]); }
  else { ctx.lineTo(a[24][0]-ed*0.2,a[24][1]+ed*0.15); ctx.lineTo(a[23][0]+ed*0.2,a[23][1]+ed*0.15); }
  ctx.closePath(); ctx.fill();
  // arms: sleeve (upper arm) + skin (forearm)
  line(11,13,lw,L.top); line(12,14,lw,L.top); line(13,15,lw*0.8,L.skin); line(14,16,lw*0.8,L.skin);
  // head: hair cap, face, long hair strands on the shoulders
  const n=a[0]; ctx.fillStyle=L.hair; ctx.beginPath(); ctx.ellipse(n[0],n[1]-ed*0.5,ed*0.85,ed*0.85,0,0,7); ctx.fill();
  ctx.fillStyle=L.skin; ctx.beginPath(); ctx.ellipse(n[0],n[1]-ed*0.05,ed*0.6,ed*0.64,0,0,7); ctx.fill();
  if(L.longHair){ ctx.fillStyle=L.hair; [[7,11],[8,12]].forEach(([e,s])=>{ const x0=Math.min(a[e][0],(a[e][0]+a[s][0])/2)-ed*0.25, x1=Math.max(a[e][0],(a[e][0]+a[s][0])/2)+ed*0.25; ctx.fillRect(x0,a[e][1],x1-x0,a[s][1]+ed*0.7-a[e][1]); }); }
}
// ---- world pose (metres, hips at 0, y down) for walk / jump / stand, + detector jitter
function world(kind, t, sc){
  const a=new Array(33).fill(0).map(()=>P(0,0,0)), S=v=>v*sc;
  a[0]=P(0,S(-0.62),S(-0.08)); for(let i=1;i<=10;i++) a[i]=P(0,S(-0.64),S(-0.06)); a[7]=P(S(0.07),S(-0.62)); a[8]=P(S(-0.07),S(-0.62));
  a[11]=P(S(0.18),S(-0.45)); a[12]=P(S(-0.18),S(-0.45)); a[23]=P(S(0.1),0); a[24]=P(S(-0.1),0);
  let ph=0, crouch=0; if(kind==='walk') ph=Math.sin(2*Math.PI*0.9*t);
  if(kind==='jump'){ const u=((t%2)-0.6); if(u>-0.25&&u<0) crouch=Math.sin(Math.PI*(u+0.25)/0.25)*0.12; }
  // walk: legs swing along x (walking sideways across the picture; the hip line is along z)
  if(kind==='walk'){ a[23]=P(0,0,S(0.1)); a[24]=P(0,0,S(-0.1)); a[11]=P(0,S(-0.45),S(0.18)); a[12]=P(0,S(-0.45),S(-0.18)); }
  // a real gait: the standing foot moves back under the hips at the walking speed (1.2 m/s), the other swings forward
  const gait=q=>{ const A=0.333, p=((q%1)+1)%1; if(p<0.5) return [A-2*A*p/0.5,0]; const u=(p-0.5)/0.5, e=u*u*(3-2*u); return [-A+2*A*e, 0.08*Math.sin(Math.PI*u)]; };
  const gL=kind==='walk'?gait(0.9*t):[0,0], gR=kind==='walk'?gait(0.9*t+0.5):[0,0];
  const sw=S(0.3)*ph, zL=kind==='walk'?S(0.1):0, zR=kind==='walk'?S(-0.1):0, xL=kind==='walk'?gL[0]:S(0.11), xR=kind==='walk'?gR[0]:S(-0.11);
  a[25]=P(xL*0.5,S(0.42)-crouch-gL[1],zL); a[26]=P(xR*0.5,S(0.42)-crouch-gR[1],zR); a[27]=P(xL,S(0.83)-crouch*0.5-gL[1],zL); a[28]=P(xR,S(0.83)-crouch*0.5-gR[1],zR);
  a[31]=P(xL+S(0.12),S(0.88)-gL[1],zL); a[32]=P(xR+S(0.12),S(0.88)-gR[1],zR); a[29]=a[27]; a[30]=a[28];
  a[13]=P(a[11].x+S(0.04)-sw*0.4,S(-0.18),a[11].z); a[14]=P(a[12].x-S(0.04)+sw*0.4,S(-0.18),a[12].z); a[15]=P(a[13].x-sw*0.3,S(0.06),a[11].z); a[16]=P(a[14].x+sw*0.3,S(0.06),a[12].z);
  return a.map(p=>P(p.x+rnd()*0.03,p.y+rnd()*0.03,p.z+rnd()*0.03)); // ±1.5 cm jitter
}
// glitches the reader makes: joint pops (a wrist / ankle / knee 25-35 cm off for one frame) + a left / right leg swap for 2 frames
function glitch(fr, f){ const w=fr.world, im=fr.img;
  if(f%9===4){ const k=[15,16,27,28,25,26][f%6]; w[k]=P(w[k].x+0.3,w[k].y-0.15,w[k].z+0.1); }
  if(f===20||f===21){ [[23,24],[25,26],[27,28],[31,32],[29,30]].forEach(([l,r])=>{ let t=w[l]; w[l]=w[r]; w[r]=t; t=im[l]; im[l]=im[r]; im[r]=t; }); }
}
async function scene(kind){
  const cv=document.createElement('canvas'); cv.width=CW; cv.height=CH; const ctx=cv.getContext('2d');
  const N=60, frames=[], st={}, kid=kind==='jump';
  const L=kid?{top:'#ec5fa0',bot:'#ec5fa0',skin:'#c68a62',hair:'#1a1412',shoe:'#f2f2f2',frock:true,longHair:true}:{top:'#2456c8',bot:'#3a3a40',skin:'#b07650',hair:'#151515',shoe:'#f4f4f4',frock:false,longHair:false};
  for(let f=0;f<N;f++){ const t=f/fps;
    let cx, lift=0, sw=0;
    if(kid){ cx=CW*0.5; const u=t%2; if(u>=0.6&&u<1.15) lift=CH*0.09*Math.sin(Math.PI*(u-0.6)/0.55); }
    else { cx=CW*(0.14+0.19*t); sw=Math.sin(2*Math.PI*0.9*t); }
    const a=body(cx, CH*0.9, kid?CH*0.42:CH*0.62, kid, sw, lift);
    draw(ctx,a,L); const fr={img:norm(a), world:world(kind,t,kid?0.6:1)};
    glitch(fr,f); const ps=[fr];
    MM108.grab(st, cv, t, ps); frames.push(ps);
    if(f===30) window.__shots[kind+'_video']=cv.toDataURL('image/png');
  }
  frames.fps=fps; frames.aspect=AS; return frames;
}
const res={};
for(const kind of ['walk','jump']){
  const frames=await scene(kind);
  const old=MMV2A.fromFrames(frames,fps,{aspect:AS,v107:true}), an=MMV2A.fromFrames(frames,fps,{aspect:AS});
  const t7=old.tracks[0], t8=an.tracks[0];
  const r={ pops:[MM108.pops(t7.mocap.d,t7.mocap.n), MM108.pops(t8.mocap.d,t8.mocap.n)], jitter:[+MM107.jitter(t7.mocap.d,51,t7.mocap.n).toFixed(5), +MM107.jitter(t8.mocap.d,51,t8.mocap.n).toFixed(5)],
    slide:[+MM108.slide(t7.mocap,t7.root).toFixed(3), +MM108.slide(t8.mocap,t8.root).toFixed(3)], flips:t8.clean&&t8.clean.flips, spikes:t8.clean&&t8.clean.spikes,
    rootJit:[+MM107.jitter(t7.root.x,1,t7.root.n).toFixed(5), +MM107.jitter(t8.root.x,1,t8.root.n).toFixed(5)], acts:t8.v108&&t8.v108.acts, segs:(t8.v108&&t8.v108.segs||[]).map(s=>s.k+'@'+s.t0+'-'+s.t1), samples:(t8.lookSamples||[]).length };
  const T0=performance.now(); const LK=await MM108.looks(an); r.lookMs=Math.round(performance.now()-T0); const lk=LK[0];
  r.look=lk&&{type:lk.type,age:lk.age,top:lk.top,bottom:lk.bottom,sleeves:lk.sleeves,topCol:lk.topCol,botCol:lk.botCol,shoeCol:lk.shoeCol,hair:lk.hair,kid:lk.kidScore,ratio:lk.ratio,legs:lk.legs,names:lk.names,dbg:lk.dbg};
  await HSdrafts.fresh(); await sleep(300);
  const made=MMV2A.apply(an,0,LK); const c=made[0]; await sleep(300);
  r.char=c&&{type:c.o.type,top:c.o.top,bottom:c.o.bottom,topCol:c.o.topCol,botCol:c.o.botCol,hair:c.o.hair,acts:(c.acts||[]).map(s=>s.act+'@'+s.from+'-'+s.to),segs:(c.segs||[]).map(s=>s.k)};
  r.line=c&&MM108.lineOf(c);
  // 2D draw of the made character at a few times: no errors, something drawn
  H.seek(1.2); await sleep(200); try{ H.drawNow(); }catch(e){ r.drawErr=String(e); }
  const stg=document.querySelector('#stage canvas'); if(stg&&stg.toDataURL) window.__shots[kind+'_char']=stg.toDataURL('image/png');
  res[kind]={r,an,c,made};
  o[kind]=r;
}
const W=res.walk.r, J=res.jump.r;
const near=(hex,rgb,d)=>{ const v=parseInt(String(hex||'').slice(1),16); return Math.hypot((v>>16&255)-rgb[0],(v>>8&255)-rgb[1],(v&255)-rgb[2])<d; };
// glitch cleanup
ok('popsRemoved', W.pops[1]<=Math.max(1,W.pops[0]*0.25) && J.pops[1]<=Math.max(1,J.pops[0]*0.25) && W.pops[0]>=3);
ok('jitterDown', W.jitter[1]<W.jitter[0]*0.7 && J.jitter[1]<J.jitter[0]*0.7);
ok('flipFixed', W.flips>=1 || J.flips>=1);
ok('rootSmooth', W.rootJit[1]<=Math.max(0.0025,W.rootJit[0]*1.5) && J.rootJit[1]<=0.0025); // hips path: no surges (|2nd diff| m / frame at 30 fps)
ok('footSlideDown', W.slide[1]<=W.slide[0]*1.05);
// actions
ok('walkDetected', (W.acts||[]).includes('Walking') && !(W.acts||[]).includes('Jumping') && res.walk.c.acts.some(s=>s.act==='Walk'&&s.sync&&s.sync.length>=2));
ok('jumpDetected', (J.acts||[]).includes('Jumping') && !(J.acts||[]).includes('Walking') && res.jump.c.acts.filter(s=>s.act==='Jump').length>=2);
ok('partsNamed', res.walk.c.segs.some(s=>s.k==='walk') && res.jump.c.segs.some(s=>s.k==='jump'));
// look
ok('lookFast', W.lookMs<3000 && J.lookMs<3000 && W.samples>=4);
ok('manAdult', W.look && W.look.type==='man' && W.look.age==='adult');
ok('manClothes', W.look && W.look.top==='tshirt' && W.look.bottom==='pants' && near(W.look.topCol,[0x24,0x56,0xc8],50) && near(W.look.botCol,[0x3a,0x3a,0x40],45) && W.look.hair==='short');
ok('girlKid', J.look && J.look.type==='girl' && J.look.age==='kid');
ok('frock', J.look && J.look.top==='dress' && J.look.bottom==='skirt' && near(J.look.topCol,[0xec,0x5f,0xa0],50));
ok('lookOnChar', res.walk.c.o.type==='man' && res.walk.c.o.top==='tshirt' && res.jump.c.o.type==='girl' && res.jump.c.o.top==='dress' && res.jump.c.o.botCol===res.jump.c.o.topCol);
ok('lineSays', /Man · Adult · Walking/.test(W.line) && /blue T-shirt/.test(W.line) && /pants/.test(W.line) && /Girl · Kid · .*Jumping/.test(J.line) && /frock/.test(J.line));
ok('drawsOk', !W.drawErr && !J.drawErr);
// the Detected card + Change (the owner fixes a wrong guess)
const box=document.createElement('div'); box.id='t42card'; document.body.appendChild(box); MM108.css(); box.innerHTML=MM108.card(res.jump.made); MM108.wireCard(res.jump.made, box);
ok('cardShown', /Detected:/.test(box.textContent) && /Girl · Kid/.test(box.textContent));
box.querySelector('[data-m8chg]').click(); await sleep(50);
const ed=box.querySelector('.mm8ed'); ok('changeOpens', !!ed && !ed.hidden);
const setSel=(k,v)=>{ const el=box.querySelector('[data-m8k="'+k+'"]'); el.value=v; el.dispatchEvent(new Event(el.type==='color'?'input':'change',{bubbles:true})); };
const cj=res.jump.c; setSel('who','boy'); await sleep(50); const t1=cj.o.type; setSel('top','tshirt'); setSel('bottom','shorts'); setSel('topCol','#22aa44'); await sleep(50);
o.changed={type:cj.o.type,top:cj.o.top,bottom:cj.o.bottom,topCol:cj.o.topCol,line:box.querySelector('[data-m8line]').textContent};
ok('changeApplies', t1==='boy' && cj.o.top==='tshirt' && cj.o.bottom==='shorts' && cj.o.topCol==='#22aa44' && /Boy · Kid/.test(o.changed.line) && /green T-shirt/.test(o.changed.line));
setSel('age','older'); await sleep(50); ok('ageChange', cj.o.type==='oldman');
box.remove();
// ---- the REAL reader on person.webm through the app's sheet (Video → Animation) → Detected card
await HSdrafts.fresh(); await sleep(400); window.__v2aFps=15;
const vb=await (await fetch('studio/tests/assets/person.webm')).blob(), vf=new File([vb],'person.webm',{type:'video/webm'});
const pick=(f)=>{ const dt=new DataTransfer(); dt.items.add(f); const inp=$('file'); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true})); };
pick(vf); await sleep(400); $('mmaskanim').click(); await sleep(300);
let t0=performance.now();
for(let i=0;i<480 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.real={secs:+((performance.now()-t0)/1000).toFixed(1), status:($('v2ast')||{}).textContent, lookMs:window.__v108LookMs};
const rc=chars[0]; o.real.look=rc&&rc.v2look&&{type:rc.v2look.type,age:rc.v2look.age,top:rc.v2look.top,bottom:rc.v2look.bottom,topCol:rc.v2look.topCol,botCol:rc.v2look.botCol,shoeCol:rc.v2look.shoeCol,names:rc.v2look.names,kid:rc.v2look.kidScore,ratio:rc.v2look.ratio,dbg:rc.v2look.dbg};
o.real.card=(($('v2ares')||{}).textContent||'').slice(0,240);
ok('realDone', /Done · 1 person/.test(o.real.status));
ok('realCard', !!$('mm8card') && /Detected:/.test($('mm8card').textContent));
ok('realLook', !!rc && rc.o.type==='man' && near(rc.o.topCol,[40,80,170],80) && (rc.o.top==='tshirt') && (rc.o.bottom==='pants'));
window.__shots.real=null; try{ const st=document.querySelector('#stage canvas'); if(st) window.__shots.real_char=st.toDataURL('image/png'); }catch(e){}
try{ $('v2ax').click(); }catch(e){}
await sleep(300);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;
})()
