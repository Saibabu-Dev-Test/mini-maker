(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v122 · owner 2026-12-23: "v122 continue cheyy ekkada stop ayyindo akkadi nundi" = the two items v121 left open on his clip:
//   the 2D (non-3D) person's hip joint spacing still from v117, and the 3D hoodie hem a little low (median 0.27 vs hers 0.21).
//  t56 = t55 (3D: owner clip vs animation every 0.25 s, torso-length units) + v122 checks:
//   hemMatch     3D |anim − video| hem (trousers' top below the hip joints) median ≤ 0.04 torso
//   hip2d        2D |anim − video| hip joint spacing median ≤ 0.04 torso (2D joints from MM122.probe2d)
//   stance2d     2D stance (ankle spacing) not further from hers than before v122 hip joints (same run, MM122 hips off)
//   t55's checks kept (hip joints / knees / hair / trousers / limbs 3D)
//  window.__v122Off = 1 (scratch copies only) = v122 off: the v121 numbers in one run
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t56_v122.js shot.png 412 915
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; const $=id=>document.getElementById(id); window.__shots={};
const T=window.__v120Thr||{};
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text(); o.ver=$('appver').textContent;
ok('version', /Mini Maker v12[2-9]/.test($('appver').textContent) && /mm-v12[2-9]/.test(sw) && /v122\.js/.test(sw) && /v121\.js/.test(sw) && !!window.MM122 && !!window.MM121);
if(window.__v122Off) MM122.ST.on=false; o.v122on=MM122.ST.on;
await HSdrafts.fresh(); await sleep(300);
const M=await HS3D.load(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
let have=false; try{ const hr=await fetch('studio/tests/assets/_v113/clip.mp4',{method:'HEAD',cache:'no-store'}); have=hr.ok && +(hr.headers.get('content-length')||0)>100000; }catch(e){}
const srcUrl=have?'studio/tests/assets/_v113/clip.mp4':'studio/tests/assets/_v116/v20.webm'; o.clip=have?'owner clip':'_v116/v20.webm';
window.chars.length=0; H.setFrame('9:16'); await sleep(200); window.__v113Keep=1;
const vb=await (await fetch(srcUrl)).blob(), vf=new File([vb],have?'clip.mp4':'v20.webm',{type:have?'video/mp4':'video/webm',lastModified:1});
MMV2A.open(vf); let tr0=performance.now();
for(let i=0;i<3000 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
const c=window.chars[window.chars.length-1]; o.read={secs:+((performance.now()-tr0)/1000).toFixed(1),status:($('v2ast')||{}).textContent};
try{ $('v2ax').click(); }catch(e){} await sleep(400);
ok('readDone', /Done · 1 person/.test(o.read.status) && !!c && !!c.mocap);
if(c){
o.look={hair:c.o.hair, hairCol:c.o.hairCol, botCol:c.o.botCol, topKind:c.o.topKind, fit:c.o.pantsFit, curly:c.o.hairCurl, v120:c.v120||null};
const fr=window.__v113Raw; const asp0=fr.aspect||16/9; const fps=fr.fps;
const W=360,Hh=640, cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const g=cv.getContext('2d',{willReadFrequently:true});
const vc=document.createElement('canvas'); vc.width=W; vc.height=Hh; const vg=vc.getContext('2d',{willReadFrequently:true});
const vid=document.createElement('video'); vid.muted=true; vid.src=URL.createObjectURL(vb); await new Promise(r=>{vid.onloadeddata=r; vid.load();});
const vAt=async t=>{ await new Promise(r=>{ vid.onseeked=r; vid.currentTime=t; }); await sleep(10); vg.drawImage(vid,0,0,W,Hh); return vg.getImageData(0,0,W,Hh); };
MM115.setView(false); H.S.v3.on=true; H.recompute(); window.__mm3dProbe=1; window.__mm3dProbeLive=1;
const at=async(ch,t)=>{ H.render(g,W,Hh,t); await sleep(15); H.render(g,W,Hh,t+0.00001); return M.probe(ch); };
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI, wrap=d=>{d=((d+180)%360+360)%360-180;return Math.abs(d);}, mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2], mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN, med=a=>{const s=a.slice().sort((x,y)=>x-y); return s.length?s[Math.floor(s.length/2)]:NaN;};
const bend=(h,k,a)=>{ const u=[h[0]-k[0],h[1]-k[1]], v=[a[0]-k[0],a[1]-k[1]]; const cs=(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)*Math.hypot(...v))||1); return 180-Math.acos(Math.max(-1,Math.min(1,cs)))*180/Math.PI; };
// pixel measures on one picture: J = joints in pixels {sL,sR,hL,hR,kL,kR,aL,aR,head}, cols = [hair rgb, trousers rgb]
// (the same rules as the frame check of v120: colour masks, the hair kept only where it joins the hair on her head)
const pix=(im,J,side)=>{ const d=im.data, w=im.width, hgt=im.height, N=w*hgt; const H=new Uint8Array(N), P=new Uint8Array(N);
  for(let i=0;i<N;i++){ const r=d[i*4],g2=d[i*4+1],b=d[i*4+2], lum=(r*3+g2*6+b)/10;
    H[i]=(lum<120 && r>=b+(side==='v'?10:4) && g2<=r+4 && r<150 && r-b<70)?1:0;
    P[i]=(lum<135 && lum>25 && Math.abs(r-b)<22 && g2<=r+10 && b<=r+16 && !(r>=b+4 && lum<60 && r-b>12))?1:0; }
  const sm=mid(J.sL,J.sR), hm=mid(J.hL,J.hR), tl=Math.hypot(sm[0]-hm[0],sm[1]-hm[1])||1, kn=mid(J.kL,J.kR);
  const cl=(v,m)=>Math.max(0,Math.min(m-1,Math.round(v)));
  // hair: flood fill from the hair round her head inside the band head-0.6 torso … hips, ±0.6 torso of the shoulder centre
  const y0=cl(J.head[1]-0.6*tl,hgt), y1=cl(hm[1]-0.05*tl,hgt), x0=cl(sm[0]-0.6*tl,w), x1=cl(sm[0]+0.6*tl,w);
  const K=new Uint8Array(N), st=[]; const hy=cl(J.head[1]+0.15*tl,hgt), hx=cl(J.head[0],w);
  for(let y=Math.max(y0,hy-Math.floor(0.35*tl));y<Math.min(y1,hy+Math.floor(0.25*tl));y++) for(let x=Math.max(x0,hx-Math.floor(0.35*tl));x<Math.min(x1,hx+Math.floor(0.35*tl));x++){ const i=y*w+x; if(H[i]&&!K[i]){ K[i]=1; st.push(i); } }
  while(st.length){ const i=st.pop(), x=i%w, y=(i-x)/w; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){ const xx=x+dx, yy=y+dy; if(xx<x0||xx>=x1||yy<y0||yy>=y1) continue; const j=yy*w+xx; if(H[j]&&!K[j]){ K[j]=1; st.push(j); } } }
  let low=null; for(let y=cl(sm[1]-0.3*tl,hgt);y<y1;y++){ let n=0; for(let x=0;x<w;x++) n+=K[y*w+x]; if(n>=Math.max(3,0.05*tl)) low=y; }
  let hem=null; for(let y=cl(sm[1]+0.5*tl,hgt);y<cl(kn[1],hgt);y++){ let n=0; for(let x=cl(hm[0]-0.2*tl,w);x<cl(hm[0]+0.2*tl,w);x++) n+=P[y*w+x]; if(n>=Math.max(3,0.15*tl)){ hem=y; break; } }
  let hipW=null; if(hem!=null){ const y=cl(hem+0.06*tl,hgt); let a=null,b=null; for(let x=cl(hm[0]-tl,w);x<cl(hm[0]+tl,w);x++) if(P[y*w+x]){ if(a==null) a=x; b=x; } hipW=a==null?0:(b-a+1)/tl; }
  const legw=p=>{ const y=cl(p[1],hgt); let x=cl(p[0],w); if(!P[y*w+x]){ const c=[]; for(let xx=cl(x-0.1*tl,w);xx<cl(x+0.1*tl,w);xx++) if(P[y*w+xx]) c.push(xx); if(!c.length) return null; x=c[c.length>>1]; } let a=x,b=x; while(a>0&&P[y*w+a-1]) a--; while(b<w-1&&P[y*w+b+1]) b++; return (b-a+1)/tl; };
  const av=a=>{ a=a.filter(x=>x); return a.length?a.reduce((x,y)=>x+y,0)/a.length:null; };
  const hp=[]; for(let i=0;i<N;i+=2) if(K[i]) hp.push([d[i*4],d[i*4+1],d[i*4+2]]); const md=k=>{ const a=hp.map(c=>c[k]).sort((x,y)=>x-y); return a.length?a[a.length>>1]:null; };
  const hrgb=hp.length>=20?[md(0),md(1),md(2)]:null;
  return { hrgb, hair: low==null?null:(low-sm[1])/tl, hipW, thighW: av(['L','R'].map(s=>legw(mid(J['h'+s],J['k'+s])))), shinW: av(['L','R'].map(s=>legw(mid(J['k'+s],J['a'+s])))), hem: hem==null?null:(hem-hm[1])/tl, tl };
};
const hc=hex(c.o.hairCol||'#2b1a12'), bc=hex(c.o.botCol||'#444444');
const VJ=Q=>{ const P=k=>[Q.img[k].x*asp0/asp0*W, Q.img[k].y*Hh]; return {sL:P(11),sR:P(12),eL:P(13),eR:P(14),wL:P(15),wR:P(16),hL:P(23),hR:P(24),kL:P(25),kR:P(26),aL:P(27),aR:P(28),head:[P(0)[0],Math.min(P(0)[1],P(2)[1],P(5)[1])-0.6*Math.abs(P(11)[0]-P(12)[0])*0.5]}; };
const AJ=p=>{ const P=n=>p.scr[n]?[p.scr[n][0]*W,p.scr[n][1]*Hh]:null; const hd=P('Head'); return {sL:P('upperarm_l'),sR:P('upperarm_r'),eL:P('lowerarm_l'),eR:P('lowerarm_r'),wL:P('hand_l'),wR:P('hand_r'),hL:P('thigh_l'),hR:P('thigh_r'),kL:P('calf_l'),kR:P('calf_r'),aL:P('foot_l'),aR:P('foot_r'),head:[hd[0],hd[1]-30]}; };
const legs=J=>{ const sm=mid(J.sL,J.sR), hm=mid(J.hL,J.hR), tl=Math.hypot(sm[0]-hm[0],sm[1]-hm[1])||1; return { stance:Math.abs(J.aL[0]-J.aR[0])/tl, hipSp:Math.abs(J.hL[0]-J.hR[0])/tl, knee:Math.max(bend(J.hL,J.kL,J.aL),bend(J.hR,J.kR,J.aR)), kneeL:bend(J.hL,J.kL,J.aL), kneeR:bend(J.hR,J.kR,J.aR) }; };
const SEG=[['uaL','sL','eL'],['uaR','sR','eR'],['faL','eL','wL'],['faR','eR','wR'],['thL','hL','kL'],['thR','hR','kR'],['shL','kL','aL'],['shR','kR','aR']];
const thrV=T.v||[52,40], thrA=T.a||[48,36];
const rows=[]; const dur=Math.min(c.b-c.a, fr.length/fps)-0.3; const shotsAt=window.__v120Shots||[1.0,5.0,9.0,13.0,17.0];
const pickT=window.__v120Step||0.25;
for(let t=0.25;t<=dur;t+=pickT){ const i=Math.min(fr.length-1,Math.round(t*fps)); const Q=(fr[i]||[])[0]; if(!Q) continue;
  const p=await at(c,c.a+t); if(!p||!p.scr||!p.scr.Head) continue; const im=g.getImageData(0,0,W,Hh); const vim=await vAt(Math.min(vid.duration-0.01,i/fps));
  const jv=VJ(Q), ja=AJ(p); const lv=legs(jv), la=legs(ja); const pv=pix(vim,jv,'v'), pa=pix(im,ja,'a');
  const se={}; for(const s of SEG) se[s[0]]=wrap(ang(jv[s[1]],jv[s[2]])-ang(ja[s[1]],ja[s[2]]));
  rows.push({t:+t.toFixed(2),v:{...lv,...pv},a:{...la,...pa},se});
  if(window.__v120All!==0 && Math.abs(t*2-Math.round(t*2))<1e-6 && Math.round(t*2)%2===1){ const k=t.toFixed(2).replace('.','_'); vg.putImageData(vim,0,0); window.__shots['fv'+k]=vc.toDataURL('image/jpeg',0.85); window.__shots['fa'+k]=cv.toDataURL('image/jpeg',0.85); }
  rows[rows.length-1].jv=jv; rows[rows.length-1].ja=ja;
  if(shotsAt.some(x=>Math.abs(x-t)<1e-6)){ const sb=document.createElement('canvas'); sb.width=W*2; sb.height=Hh; const sg=sb.getContext('2d'); sg.putImageData(vim,0,0); sg.drawImage(cv,W,0);
    const mk=(J,dx,col)=>{ sg.strokeStyle=col; sg.lineWidth=2; for(const s of SEG){ sg.beginPath(); sg.moveTo(J[s[1]][0]+dx,J[s[1]][1]); sg.lineTo(J[s[2]][0]+dx,J[s[2]][1]); sg.stroke(); } };
    mk(jv,0,'#00e676'); mk(ja,W,'#ff1744'); window.__shots['cmp'+t.toFixed(0)]=sb.toDataURL('image/png'); }
}
const S=(k,side)=>{ const a=rows.map(r=>r[side][k]).filter(x=>x!=null&&isFinite(x)); return a.length?+med(a).toFixed(3):null; };
const Mx=(k,side)=>{ const a=rows.map(r=>r[side][k]).filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y); return a.length?+a[Math.floor(a.length*0.9)].toFixed(3):null; };
const keys=['stance','hipSp','knee','hair','hipW','thighW','shinW','hem'];
o.n=rows.length; o.sum={}; for(const k of keys) o.sum[k]={video:S(k,'v'),anim:S(k,'a'),videoP90:Mx(k,'v'),animP90:Mx(k,'a')};
// frame by frame errors
const err=k=>{ const a=rows.filter(r=>r.v[k]!=null&&r.a[k]!=null).map(r=>Math.abs(r.v[k]-r.a[k])); return a.length?{mean:+mean(a).toFixed(3),p90:+a.sort((x,y)=>x-y)[Math.floor(a.length*0.9)].toFixed(3)}:null; };
o.err={}; for(const k of keys) o.err[k]=err(k);
const L=[]; const per={}; for(const r of rows) for(const k in r.se){ L.push(r.se[k]); (per[k]=per[k]||[]).push(r.se[k]); }
o.limbs={mean:+mean(L).toFixed(2), p90:+(L.sort((x,y)=>x-y)[Math.floor(L.length*0.9)]||0).toFixed(1), per:Object.fromEntries(Object.entries(per).map(([k,v])=>[k,+mean(v).toFixed(1)]))};
o.bentFrames={video:+(rows.filter(r=>r.v.knee>20).length/rows.length).toFixed(2), anim:+(rows.filter(r=>r.a.knee>20).length/rows.length).toFixed(2)};
window.__dump=JSON.stringify(rows);
// v120 owner 20 Dec: the hair is the video's colour: median hair RGB video vs animation per frame + CIE76 ΔE
const lab=c=>{ const f=v=>{v/=255; return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);}; const [r,g3,b]=c.map(f); let X=(r*0.4124+g3*0.3576+b*0.1805)/0.95047, Y=r*0.2126+g3*0.7152+b*0.0722, Z=(r*0.0193+g3*0.1192+b*0.9505)/1.08883; const F=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116; X=F(X);Y=F(Y);Z=F(Z); return [116*Y-16,500*(X-Y),200*(Y-Z)]; };
const dE=(a,b)=>{ const p=lab(a),q=lab(b); return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]); };
const hc2=rows.filter(r=>r.v.hrgb&&r.a.hrgb).map(r=>({t:r.t,video:r.v.hrgb,anim:r.a.hrgb,dE:+dE(r.v.hrgb,r.a.hrgb).toFixed(1)}));
const mc=(k)=>[0,1,2].map(j=>med(hc2.map(x=>x[k][j])));
o.hairRGB={n:hc2.length, video:hc2.length?mc('video'):null, anim:hc2.length?mc('anim'):null, dEmed:hc2.length?+med(hc2.map(x=>x.dE)).toFixed(1):null, set:window.MM120&&MM120.hcstat?MM120.hcstat.last:null, at:hc2.filter(x=>[1,5,9,13,17].some(t=>Math.abs(x.t-t)<1e-6))};
// pass marks (v120 targets): stance / knee / limbs / hair / hips / hem close to the video
const sm=o.sum, E=o.err;
ok('stanceWide', sm.stance.anim>=sm.stance.video*0.85 && E.stance.mean<=0.25);
ok('kneeBent', Math.abs(sm.knee.anim-sm.knee.video)<=8 && Math.abs(o.bentFrames.anim-o.bentFrames.video)<=0.15);
ok('limbsMatch', o.limbs.mean<=8);
ok('hairLong', sm.hair.video!=null && sm.hair.anim!=null && sm.hair.anim>=sm.hair.video-0.05);
ok('hipsStraight', sm.hipW.anim!=null && sm.shinW.anim!=null && sm.thighW.anim!=null && sm.hipW.anim<=sm.hipW.video*1.12 && Math.abs(sm.shinW.anim-sm.shinW.video)<=0.07 && Math.abs(sm.thighW.anim-sm.thighW.video)<=0.07); // owner 20 Dec: NO balloon, straight like the video // v119 was hip 1.10 / thigh 0.58 / shin 0.42 (video 0.88 / 0.29 / 0.29)
ok('hairColour', o.hairRGB.dEmed!=null && o.hairRGB.dEmed<=12);
ok('hemAtHips', sm.hem.anim!=null && Math.abs(sm.hem.anim-sm.hem.video)<=0.12);
// v121: hip joint spacing + knee bend like hers; hair colour kept
ok('hipJoints', sm.hipSp.anim!=null && Math.abs(sm.hipSp.anim-sm.hipSp.video)<=0.04);
// v123 (owner clip 23 Dec): the knee bend is bimodal (straight ~5-15°, bent 35-90°), so the median of each side lands in the gap and jumps
// 15.7 ↔ 17.5° between reads of the same clip; frame by frame the animation is +0.3° off. kneeMatch = median of the per-frame difference.
{ const kd=rows.filter(r=>isFinite(r.v.knee)&&isFinite(r.a.knee)).map(r=>r.a.knee-r.v.knee); o.kneeDiff={med:+med(kd).toFixed(2), medOfMed:+(sm.knee.anim-sm.knee.video).toFixed(2)};
ok('kneeMatch', Math.abs(o.kneeDiff.med)<=2.5 && Math.abs(o.bentFrames.anim-o.bentFrames.video)<=0.12); }
ok('hairColourKept', o.hairRGB.dEmed!=null && o.hairRGB.dEmed<=6);
// v122 (1): the 3D hem like hers
ok('hemMatch', sm.hem.anim!=null && sm.hem.video!=null && Math.abs(sm.hem.anim-sm.hem.video)<=0.04);
// v122 (2): the 2D person: same frames, 2D drawing (H.S.v3.on = false), the 2D joints from MM122.probe2d
H.S.v3.on=false; H.recompute(); await sleep(200);
const at2=(t)=>{ window.__mm2dProbe=[]; H.render(g,W,Hh,t); const a=window.__mm2dProbe; window.__mm2dProbe=null; return a.length?a[a.length-1]:null; };
const J2=q=>{ const sm2=mid(q.sL,q.sR); return {sL:q.sL,sR:q.sR,hL:q.hL,hR:q.hR,kL:q.kL,kR:q.kR,aL:q.aL,aR:q.aR,head:[sm2[0],sm2[1]-30]}; };
const run2=async(lab)=>{ const R2=[]; for(const r of rows){ const i=Math.min(fr.length-1,Math.round(r.t*fps)); const q=at2(c.a+r.t); if(!q||!q.kL||!q.aL) continue; const ja=J2(q), la=legs(ja), pa=pix(g.getImageData(0,0,W,Hh),ja,'a');
  R2.push({t:r.t,v:{hipSp:r.v.hipSp,stance:r.v.stance,hem:r.v.hem},a:{hipSp:la.hipSp,stance:la.stance,hem:pa.hem}});
  if(window.__v120All!==0 && Math.abs(r.t*2-Math.round(r.t*2))<1e-6 && Math.round(r.t*2)%2===1) window.__shots[lab+r.t.toFixed(2).replace('.','_')]=cv.toDataURL('image/jpeg',0.85); }
  const S2=(k,sd)=>{ const a=R2.map(x=>x[sd][k]).filter(x=>x!=null&&isFinite(x)); return a.length?+med(a).toFixed(3):null; };
  const E2=k=>{ const a=R2.filter(x=>x.v[k]!=null&&x.a[k]!=null).map(x=>Math.abs(x.v[k]-x.a[k])); return a.length?+mean(a).toFixed(3):null; };
  return {n:R2.length, hipSp:{video:S2('hipSp','v'),anim:S2('hipSp','a'),errMean:E2('hipSp')}, stance:{video:S2('stance','v'),anim:S2('stance','a'),errMean:E2('stance')}, hem:{video:S2('hem','v'),anim:S2('hem','a')}, hj:MM122.stat().hj}; };
const on0=MM122.ST.on, hp0=MM122.ST.hips2d;
MM122.ST.hips2d=0; o.d2off=await run2('f2o');   // 2D as v121 drew it (v117 hip width)
MM122.ST.hips2d=hp0; o.d2=await run2('f2a');    // 2D now
ok('hip2d', o.d2.hipSp.anim!=null && Math.abs(o.d2.hipSp.anim-o.d2.hipSp.video)<=0.04);
ok('stance2d', o.d2.stance.errMean!=null && o.d2.stance.errMean<=o.d2off.stance.errMean+0.02);
o.v122=MM122.stat(); H.S.v3.on=true; H.recompute();
o.v121=window.MM121?MM121.stat():null; o.v121k=(c.v121||null);
window.__mm3dProbe=0; window.__mm3dProbeLive=0;
}
}catch(e){ o.err2=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
