(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v110 · the look from a photo / video closer to the real person. Mock PHOTO (canvas, synthetic face + body points through the
// fromPhoto detector hook): a bearded man with blue wayfarer sunglasses, a white collared shirt with a black vertical print strip,
// sleeves rolled up, blue jeans, sandals → eyewear / shape / lens colour, beard + moustache, shirt + collar, print, rolled
// sleeves, jeans, sandals, the photo sheet's Detected line + Change rows + "Photo face on the character", 2D + 3D drawing.
// Mock VIDEO: a DARK waist-up clip (red jacket, grey sleeves, legs out of the picture) → standing (never Sitting / jump),
// library idle legs, no float, adult (not Teen), "bottom not seen" (no pink pants), jacket with grey sleeves, low light gain.
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t44_v110.js shot.png 915 412
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id); window.__shots={};
const sw=await (await fetch('sw.js')).text();
ok('version', /v1([1-9]\d)/.test($('appver').textContent) && /mm-v1([1-9]\d)/.test(sw) && /v110\.js/.test(sw) && !!window.MM110);
await HSdrafts.fresh(); await sleep(400);
// ---------- A: photo ----------
const PW=400, PH=720, cx=200, cy=110, a=40, b=52, near=(hex,rgb,d)=>{ const v=parseInt(String(hex||'').slice(1),16); return Math.hypot((v>>16&255)-rgb[0],(v>>8&255)-rgb[1],(v&255)-rgb[2])<d; };
const F=new Array(478).fill(0).map(()=>[cx,cy]);
const OV=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
OV.forEach((k,i)=>{ const t=-Math.PI/2+i/OV.length*2*Math.PI; F[k]=[cx+Math.cos(t)*a, cy+Math.sin(t)*b]; });
const S=(k,x,y)=>{ F[k]=[cx+x*a, cy+y*b]; }, M=(k1,k2,x,y)=>{ S(k1,-x,y); S(k2,x,y); };
S(10,0,-1); S(152,0,1); M(234,454,1,0); M(127,356,0.95,-0.15); S(168,0,-0.15); S(1,0,0.15); S(0,0,0.42); S(13,0,0.48); S(14,0,0.52); S(164,0,0.33); M(167,393,0.12,0.36); M(37,267,0.1,0.42);
S(18,0,0.65); S(200,0,0.75); M(172,397,0.7,0.65); M(150,379,0.5,0.82); M(50,280,0.55,0.1); S(151,0,-0.6); M(108,337,0.3,-0.6); M(205,425,0.5,0.3);
// eyes: image-left eye (33 outer … 133 inner), image-right eye (362 inner … 263 outer)
M(33,263,0.58,-0.15); M(133,362,0.18,-0.15); M(159,386,0.38,-0.2); M(145,374,0.38,-0.1); M(160,387,0.48,-0.19); M(144,373,0.48,-0.11);
const face=F.map(p=>({x:p[0]/PW,y:p[1]/PH,z:0}));
const BP=new Array(33).fill(0).map(()=>[cx,cy]); const B=(k,x,y)=>{ BP[k]=[cx+x*a, cy+y*b]; }, BM=(k1,k2,x,y)=>{ B(k1,-x,y); B(k2,x,y); };
B(0,0,0.15); BM(2,5,0.38,-0.15); BM(7,8,1,0); BM(9,10,0.15,0.45); BM(11,12,1.6,1.6); BM(13,14,1.95,3.4); BM(15,16,1.85,5.0); BM(23,24,1.0,5.2); BM(25,26,0.9,7.6); BM(27,28,0.9,9.8); BM(29,30,0.85,10.0); BM(31,32,1.15,10.3);
BM(17,18,1.85,5.2); BM(19,20,1.85,5.25); BM(21,22,1.8,5.15);
const pose=BP.map(p=>({x:p[0]/PW,y:p[1]/PH,z:0,visibility:0.99}));
const cv=document.createElement('canvas'); cv.width=PW; cv.height=PH; const x=cv.getContext('2d');
const P=k=>BP[k], ln=(p,q,w,c)=>{ x.strokeStyle=c; x.lineWidth=w; x.lineCap='round'; x.beginPath(); x.moveTo(p[0],p[1]); x.lineTo(q[0],q[1]); x.stroke(); }, lerp=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u];
const SKIN='#b5774f', WHITE='#f4f4f2', JEANS='#24406f';
x.fillStyle='#8fb3cf'; x.fillRect(0,0,PW,PH); x.fillStyle='#9a9a92'; x.fillRect(0,PH*0.8,PW,PH*0.2);
// legs (jeans) + sandals (skin feet, dark straps)
ln(P(23),P(25),30,JEANS); ln(P(24),P(26),30,JEANS); ln(P(25),lerp(P(25),P(27),0.9),26,JEANS); ln(P(26),lerp(P(26),P(28),0.9),26,JEANS);
[[27,31],[28,32]].forEach(([h,t])=>{ ln(P(h),P(t),22,SKIN); const m=lerp(P(h),P(t),0.5), dx=(P(t)[1]-P(h)[1])*0.5, dy=-(P(t)[0]-P(h)[0])*0.5; ln([m[0]-dx,m[1]-dy],[m[0]+dx,m[1]+dy],5,'#3a2a20'); });
// shirt: body from the neck line to the hips, open V at the neck, collar, a black print strip
x.fillStyle=WHITE; x.beginPath(); x.moveTo(cx-1.75*a,cy+1.25*b); x.lineTo(cx+1.75*a,cy+1.25*b); x.lineTo(cx+1.15*a,cy+5.35*b); x.lineTo(cx-1.15*a,cy+5.35*b); x.closePath(); x.fill();
x.fillStyle=SKIN; x.beginPath(); x.moveTo(cx-0.3*a,cy+1.25*b); x.lineTo(cx+0.3*a,cy+1.25*b); x.lineTo(cx,cy+1.75*b); x.closePath(); x.fill(); // the neck in the open collar
x.fillStyle=SKIN; x.fillRect(cx-0.3*a,cy+0.9*b,0.6*a,0.4*b); // neck
x.fillStyle='#111'; x.fillRect(cx-0.55*a,cy+2.0*b,0.28*a,3.0*b); // the print strip
// arms: sleeves rolled up (upper arm + the first part of the forearm white, then skin)
[[11,13,15],[12,14,16]].forEach(([s,e,w])=>{ ln(P(s),P(e),22,WHITE); ln(P(e),P(w),17,SKIN); ln(P(e),lerp(P(e),P(w),0.3),24,WHITE); });
// head: hair cap, face, beard (chin + jaw), moustache, sunglasses (blue wayfarer, black frame)
x.fillStyle='#141210'; x.beginPath(); x.ellipse(cx,cy-0.45*b,a*1.15,b*1.05,0,0,7); x.fill();
x.fillStyle=SKIN; x.beginPath(); x.ellipse(cx,cy,a,b,0,0,7); x.fill();
x.save(); x.beginPath(); x.ellipse(cx,cy,a,b,0,0,7); x.clip(); x.fillStyle='#2a221e'; x.fillRect(cx-a,cy+0.56*b,2*a,b); x.fillRect(cx-0.3*a,cy+0.3*b,0.6*a,0.1*b); x.restore();
x.fillStyle='#8a3a30'; x.fillRect(cx-0.2*a,cy+0.46*b,0.4*a,0.06*b); // lips
[[-0.38],[0.38]].forEach(([u])=>{ const ex=cx+u*a, ey=cy-0.15*b; x.fillStyle='#111'; x.fillRect(ex-0.34*a,ey-0.17*b,0.68*a,0.34*b); x.fillStyle='#2f6fb0'; x.fillRect(ex-0.3*a,ey-0.13*b,0.6*a,0.26*b); x.fillStyle='#6fa6dd'; x.fillRect(ex-0.18*a,ey-0.12*b,0.1*a,0.06*b); });
x.fillStyle='#111'; x.fillRect(cx-0.1*a,cy-0.2*b,0.2*a,0.06*b); // bridge
window.__shots.photo=cv.toDataURL('image/png');
const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
const det=()=>({face, pose});
const R=await MMFACE.fromPhoto(blob,{detector:det}), L=R.look, V=R.v110||{};
o.photo={glasses:L.glasses,glassType:L.glassType,shape:L.glassShape,lens:L.lensCol,mirror:L.mirror,beard:L.beard,mus:L.mustache,beardCol:L.beardCol,top:L.top,topKind:L.topKind,collar:L.collar,sleeves:L.sleeves,print:L.print,printCol:L.printCol,topCol:L.topCol,botCol:L.botCol,shoes:L.shoes,hairCol:L.hairCol,skin:L.skin,v110:L.v110,pose:L.pose110,eyeDbg:V.eyeDbg,shapeDbg:V.shapeDbg,fh:V.fhDbg,col:V.colDbg,arm:V.armDbg,shoe:V.shoeDbg,err:V.err};
ok('eyewear', L.glasses===true && L.glassType==='sun' && L.glassShape==='wayfarer' && near(L.lensCol,[0x2f,0x6f,0xb0],70));
ok('facialHair', L.beard===true && L.mustache===true && !!L.beardCol);
ok('topShirt', L.top==='shirt' && L.topKind==='shirt' && L.collar===true && near(L.topCol,[0xf4,0xf4,0xf2],40));
ok('print', L.print==='strip' && near(L.printCol,[17,17,17],60));
ok('sleevesRolled', L.sleeves==='rolled');
ok('jeansSandals', L.v110 && L.v110.jeans===true && L.shoes==='sandals' && near(L.botCol,[0x24,0x40,0x6f],50));
ok('hairSkin', near(L.hairCol,[0x14,0x12,0x10],40) && near(L.skin,[0xb5,0x77,0x4f],40));
o.line=MM110.photoLine(L,R.info);
ok('photoLine', /sunglasses/.test(o.line) && /wayfarer/.test(o.line) && /beard/.test(o.line) && /jeans/.test(o.line) && /sandals/.test(o.line) && /vertical print/.test(o.line) && /rolled/.test(o.line));
// waist-up photo (hips out of the picture): upper body found, bottom not seen
const pose2=pose.map((p,i)=>i>=23?Object.assign({},p,{y:1.2,visibility:0.05}):p);
const R2=await MMFACE.fromPhoto(blob,{detector:()=>({face,pose:pose2})});
o.photo2={info:R2.info,v110:R2.look.v110,line:MM110.photoLine(R2.look,R2.info)};
ok('upperBody', R2.info.body===false && R2.info.upper===true && R2.look.v110.botSeen===false && /bottom not seen/.test(o.photo2.line) && !R2.look.pose110);
// still pose from the photo: one hand at the hip = pocket
o.pose=MM110.photoPose(pose.map((p,i)=>i===16?Object.assign({},p,{visibility:0.2}):p));
ok('photoPose', o.pose.pkR===true && o.pose.pkL===false);
// ---------- B: the photo sheet (Detected + Change + photo face toggle) ----------
window.__mmFaceDet=det;
MMFACE.photoSheet(blob); let sh=null; for(let i=0;i<60 && !(sh=document.querySelector('.mm10ed'));i++) await sleep(150);
const dl=document.querySelector('[data-m10line]'); o.sheetLine=dl&&dl.textContent;
ok('sheetCard', !!sh && !!dl && /sunglasses/.test(dl.textContent) && ['eye','glassShape','lensCol','fh','beardCol','topKind','sleeves','sleeveCol','print','shoes','faceOn'].every(k=>!!sh.querySelector('[data-m10k="'+k+'"]')));
const setv=(k,v)=>{ const el=sh.querySelector('[data-m10k="'+k+'"]'); if(el.type==='checkbox') el.checked=v; else el.value=v; el.dispatchEvent(new Event(el.type==='color'?'input':'change',{bubbles:true})); };
setv('fh','mustache'); const l1=dl.textContent; setv('fh','beard'); setv('topKind','jacket'); setv('sleeveCol','#888888'); const l2=dl.textContent; setv('topKind','shirt'); setv('sleeves','rolled'); setv('faceOn',false);
o.sheetEdits={l1,l2};
ok('sheetEdits', /moustache/.test(l1) && !/beard/.test(l1) && /jacket/.test(l2) && /grey sleeves/.test(l2));
document.querySelector('#mmfsave').click(); await sleep(400);
const pc=chars[chars.length-1]; o.pc=pc&&{name:pc.name,faceOff:pc.o.faceOff,glasses:pc.o.glasses,sleeveCol:pc.o.sleeveCol,pose:!!pc.o.pose110};
ok('savedChar', !!pc && pc.o.faceOff===true && pc.o.glasses===true && pc.o.sleeveCol==='#888888');
MMFACE.close(); window.__mmFaceDet=null;
// 2D: draws (sunglasses / beard colour / collar / print / rolled sleeves) without errors; the photo's still pose holds a hand at the hip
const c2=document.createElement('canvas'); c2.width=300; c2.height=420; const g2=c2.getContext('2d'); g2.fillStyle='#bfe3ff'; g2.fillRect(0,0,300,420);
HSdrawPerson(g2,pc.o,150,400,380,{face:'front',emo:'Happy',et:0.3,seed:0}); window.__shots.char2d=c2.toDataURL('image/png');
{ const d=g2.getImageData(0,0,300,420).data; let lensPx=0; for(let i=0;i<d.length;i+=4){ if(Math.abs(d[i]-0x2f)<25&&Math.abs(d[i+1]-0x6f)<25&&Math.abs(d[i+2]-0xb0)<25) lensPx++; } o.lensPx2d=lensPx; ok('sunglasses2d', lensPx>20); }
pc.o.pose110={v:1,pkR:true,pkL:false}; const st=MM110.still(pc), rp=MM110.pose2d(pc.o,{});
ok('pose2d', st===true && rp.wR>0.5 && rp.tR && rp.tR.r==='hip');
// ---------- C: dark waist-up video ----------
await HSdrafts.fresh(); await sleep(300);
const fps=15, N=60, UW=640, UH=360; let seed=11; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647-0.5; };
const vid=document.createElement('canvas'); vid.width=UW; vid.height=UH; const vx=vid.getContext('2d'), frames=[], stt={};
const gain=MM110.lowLight((()=>{ const d=document.createElement('canvas'); d.width=64; d.height=36; const q=d.getContext('2d'); q.fillStyle='#141418'; q.fillRect(0,0,64,36); return d; })(),{once:true}); MM110.resetLow();
ok('lowLightGain', gain>1.2);
for(let f=0;f<N;f++){ const t=f/fps, hx=UW*0.5+rnd()*1.2, sc=150, talk=Math.sin(t*6)*0.01;
  // picture px: nose at the top third, shoulders, hips at the bottom edge, legs below the picture
  const pt=(X,Y)=>[hx+X*sc,UH*0.22+Y*sc]; const I=new Array(33).fill(0).map(()=>pt(0,0));
  const set=(k,X,Y)=>{ I[k]=pt(X,Y); }; set(0,0,0); set(2,0.06,-0.04); set(5,-0.06,-0.04); [1,3].forEach(k=>set(k,0.05,-0.04)); [4,6].forEach(k=>set(k,-0.05,-0.04)); set(7,0.15,0); set(8,-0.15,0); set(9,0.05,0.12+talk); set(10,-0.05,0.12+talk);
  set(11,0.42,0.55); set(12,-0.42,0.55); set(13,0.55,1.05); set(14,-0.55,1.05); set(15,0.25,0.95+0.1*Math.sin(t)); set(16,-0.1,0.2); [17,19,21].forEach(k=>set(k,0.25,0.98)); [18,20,22].forEach(k=>set(k,-0.1,0.18));
  set(23,0.25,1.3); set(24,-0.25,1.3); set(25,0.27,2.1); set(26,-0.27,2.1); set(27,0.27,2.9); set(28,-0.27,2.9); set(29,0.27,2.95); set(30,-0.27,2.95); set(31,0.3,3.0); set(32,-0.3,3.0);
  const img=I.map((p,i)=>({x:p[0]/UW,y:p[1]/UH,z:0,visibility:i>=25?0.08:0.95,presence:0.95}));
  const W=I.map((p,i)=>({x:(p[0]-hx)/sc*0.6+rnd()*0.01,y:(p[1]-UH*0.22)/sc*0.6-0.6*1.3+rnd()*0.01,z:rnd()*0.01}));
  // dark night picture: red jacket, grey sleeves, dark hair, clear-ish face
  vx.fillStyle='#0b0c12'; vx.fillRect(0,0,UW,UH); vx.fillStyle='#1d2030'; for(let k=0;k<6;k++) vx.fillRect(40+k*100,40,40,120);
  const lnv=(p,q,w,c)=>{ vx.strokeStyle=c; vx.lineWidth=w; vx.lineCap='round'; vx.beginPath(); vx.moveTo(p[0],p[1]); vx.lineTo(q[0],q[1]); vx.stroke(); };
  vx.fillStyle='#7a1622'; vx.beginPath(); vx.moveTo(I[11][0],I[11][1]); vx.lineTo(I[12][0],I[12][1]); vx.lineTo(I[24][0]-10,UH); vx.lineTo(I[23][0]+10,UH); vx.closePath(); vx.fill();
  lnv(I[11],I[13],34,'#55555c'); lnv(I[12],I[14],34,'#55555c'); lnv(I[13],I[15],28,'#55555c'); lnv(I[14],I[16],28,'#55555c');
  vx.fillStyle='#141010'; vx.beginPath(); vx.ellipse(I[0][0],I[0][1]-0.12*sc,0.17*sc,0.15*sc,0,0,7); vx.fill();
  vx.fillStyle='#6a4632'; vx.beginPath(); vx.ellipse(I[0][0],I[0][1],0.13*sc,0.17*sc,0,0,7); vx.fill();
  const pp={img, world:W}; MM108.grab(stt, vid, t, [pp]); frames.push([pp]);
  if(f===20) window.__shots.night=vid.toDataURL('image/png');
}
frames.fps=fps; frames.aspect=UW/UH;
const an=MMV2A.fromFrames(frames,fps,{aspect:frames.aspect}); const tr=an.tracks[0];
o.v={tracks:an.tracks.length, waistUp:tr.v109&&tr.v109.waistUp, legsMed:tr.v109&&tr.v109.legsMed, segs:(tr.v108&&tr.v108.segs||[]).map(s=>s.k), acts:tr.v108&&tr.v108.acts, yMax:Math.max(...tr.root.y), acts2:(tr.acts2||[]).map(q=>q.kind), lw:tr.mocap.lw, err:tr.v109err, samples:(tr.lookSamples||[]).length};
ok('waistUpStanding', tr.v109.waistUp===true && tr.v109.seated===0 && (tr.v108.segs||[]).every(s=>s.k==='stand') && !(tr.v108.acts||[]).some(q=>/Sitting|Jump|Kick|Walk|Run/.test(q)));
ok('noFloatIdleLegs', o.v.yMax===0 && !(tr.acts2||[]).some(q=>/jump|kick|land|run|fall/.test(q.kind)) && JSON.stringify(tr.mocap.lw)===JSON.stringify([[0,+(tr.mocap.n/tr.mocap.fps).toFixed(3),0]]));
ok('adultNotTeen', MM108.bodyKid(tr).kid<0.35);
const LK=await MM108.looks(an), lk=LK[0];
o.look=lk&&{type:lk.type,age:lk.age,top:lk.top,topCol:lk.topCol,top2:lk.top2Col,bot:lk.botCol,botSeen:lk.botSeen,names:lk.names,v110:lk.v110};
ok('videoLook', !!lk && lk.age==='adult' && lk.v110 && lk.v110.botSeen===false && lk.botSeen===false && lk.names.bot==='');
const made=MMV2A.apply(an,0,LK), vc=made[0]; await sleep(300);
const html=MM108.card(made); const dv=document.createElement('div'); dv.innerHTML=html; document.body.appendChild(dv); MM108.wireCard(made,dv);
const vl=dv.querySelector('[data-m8line]').textContent; o.vline=vl; o.vo=vc&&{top:vc.o.top,topKind:vc.o.topKind,sleeveCol:vc.o.sleeveCol,botCol:vc.o.botCol,v110:vc.o.v110};
ok('videoLine', /^Man · Adult/.test(vl) && !/Sitting|Teen|pink/.test(vl) && /bottom not seen/.test(vl) && !!dv.querySelector('.mm10ed [data-m10k="eye"]'));
ok('jacketSleeves', vc.o.topKind==='jacket' && !!vc.o.sleeveCol && /grey/.test(MM108.cname([parseInt(vc.o.sleeveCol.slice(1,3),16),parseInt(vc.o.sleeveCol.slice(3,5),16),parseInt(vc.o.sleeveCol.slice(5,7),16)])) && /jacket/.test(vl));
{ const el=dv.querySelector('.mm10ed [data-m10k="eye"]'); el.value='sun'; el.dispatchEvent(new Event('change')); o.vline2=dv.querySelector('[data-m8line]').textContent; ok('videoChange', vc.o.glasses===true && vc.o.glassType==='sun' && /sunglasses/.test(o.vline2)); }
dv.remove();
// ---------- D: 3D draws the new parts ----------
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
vc.o=Object.assign({},vc.o,{collar:true,print:'strip',printCol:'#111111',glassShape:'wayfarer',lensCol:'#2f6fb0',mirror:true,beard:true,mustache:true,beardCol:'#777777',sleeves:'rolled',top:'shirt'});
const g3c=document.createElement('canvas'); g3c.width=412; g3c.height=600; const g3=g3c.getContext('2d');
H.render(g3,412,600,vc.a+1); await sleep(50); H.render(g3,412,600,vc.a+1.01); window.__shots.char3d=g3c.toDataURL('image/png');
ok('render3d', true);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=!fails.length; return o; })()
