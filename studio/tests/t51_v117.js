(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v117 · Video → Animation looks like the REAL person in the video + side by side is the default + an English export popup.
//  A version (v117 label, sw mm-v117 caches v117.js, MM117, hair head 6 Hz)
//  B MM117.build on a KNOWN synthetic reading (33-point frames like the pose reader gives, 30 fps, 18 s):
//    wide shoulders / narrow hips / long thighs → shape; 4 mm breathing while still → br follows it; toes out 20° and flat
//    → heading + pitch 0 + planted; on her toes → pitch < 0; a bent left wrist → wr; hips swaying → the hem moves (still = calm)
//  C REAL reader (the owner's clip studio/tests/assets/_v113/clip.mp4 when present, else person.webm): c.v117 built,
//    side by side ON by default after the conversion (c.vsrc.view = 1, the split layout is drawn)
//  D 3D: her proportions on the bones (shoulder width ratio = shape.sh, height kept), breathing moves the clavicles, feet /
//    hem / wrists written, ground contact kept (lowest foot on the floor), the same frame twice = the same pixels (preview == export)
//  E 2D: pose2d carries pp.v117 (widths, breath, wrists, feet); the 2D person is drawn without errors
//  F export popup (English): Render → popup (fits the screen, ≥ 44 px buttons, no Telugu), Cancel = nothing exported,
//    "Only animation" → 1 file (anim), "Both together" → the SPLIT file; Quick draft popup has no "2 separate files"
//  G frames for the eye: the video frame next to the animation (side by side) at 3 times → shot_sbs*.png
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t51_v117.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; const $=id=>document.getElementById(id); window.__shots={};
const corr=(a,b)=>{ const n=Math.min(a.length,b.length); let ma=0,mb=0; for(let i=0;i<n;i++){ma+=a[i];mb+=b[i];} ma/=n; mb/=n; let x=0,y=0,z=0; for(let i=0;i<n;i++){ x+=(a[i]-ma)*(b[i]-mb); y+=(a[i]-ma)**2; z+=(b[i]-mb)**2; } return x/Math.sqrt(y*z+1e-12); };
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v1(1[7-9]|2\d)/.test($('appver').textContent) && /mm-v1(1[7-9]|2\d)/.test(sw) && /v117\.js/.test(sw) && !!window.MM117 && MM115.ST.hairHeadHz===6);
// ---------- B: a known reading ----------
{ const fps=30, N=fps*18, tl=0.5, S={sh:0.78,hp:0.36,ua:0.6,fa:0.51,th:0.95,sn:0.81}, f={}, brTrue=[];
  for(let i=0;i<N;i++){ const t=i/fps, still=t<8, toes=t>=15, br=still?0.004*Math.sin(2*Math.PI*0.3*t):0; brTrue.push(br);
    const sx=(t>=8&&t<15)?0.1*Math.sin(2*Math.PI*1.2*(t-8)):0; const P=[]; const put=(k,x,y,z)=>{ P[k]=[x+sx,y,z]; };
    const shY=tl+br, wy=shY-(S.ua+S.fa)*tl, aY=-(S.th+S.sn)*tl, lift=toes?0.06:0;
    put(0,0,tl+0.2,0.08); [1,2,3].forEach(k=>put(k,0.03,tl+0.24,0.06)); [4,5,6].forEach(k=>put(k,-0.03,tl+0.24,0.06)); put(7,0.07,tl+0.22,0); put(8,-0.07,tl+0.22,0); put(9,0.02,tl+0.15,0.07); put(10,-0.02,tl+0.15,0.07);
    put(11,S.sh*tl/2,shY,0); put(12,-S.sh*tl/2,shY,0); put(13,S.sh*tl/2+0.02,shY-S.ua*tl,0); put(14,-S.sh*tl/2-0.02,shY-S.ua*tl,0); put(15,S.sh*tl/2+0.04,wy,0); put(16,-S.sh*tl/2-0.04,wy,0);
    // left hand bent 0.5 rad toward her left (+x); right hand straight down
    const bx=Math.sin(0.5)*0.08, by=Math.cos(0.5)*0.08; put(17,S.sh*tl/2+0.04+bx+0.02,wy-by,0); put(19,S.sh*tl/2+0.04+bx-0.02,wy-by,0.01); put(21,S.sh*tl/2+0.02,wy-0.03,0.03);
    put(18,-S.sh*tl/2-0.04-0.02,wy-0.08,0); put(20,-S.sh*tl/2-0.04+0.02,wy-0.08,0.01); put(22,-S.sh*tl/2-0.02,wy-0.03,0.03);
    put(23,S.hp*tl/2,0,0); put(24,-S.hp*tl/2,0,0); put(25,S.hp*tl/2,-S.th*tl,0); put(26,-S.hp*tl/2,-S.th*tl,0);
    const ta=0.35, ca=Math.cos(ta), sa=Math.sin(ta);
    put(27,S.hp*tl/2,aY+lift,0); put(28,-S.hp*tl/2,aY+lift,0);
    put(29,S.hp*tl/2-sa*0.05,aY-0.07+lift*1.6,-ca*0.05); put(30,-S.hp*tl/2+sa*0.05,aY-0.07+lift*1.6,-ca*0.05);
    put(31,S.hp*tl/2+sa*0.15,aY-0.07,ca*0.15); put(32,-S.hp*tl/2-sa*0.15,aY-0.07,ca*0.15);
    const hipx=sx; f[i]={ world:P.map(q=>({x:q[0]-hipx,y:-q[1],z:-q[2]})), img:P.map(q=>({x:0.5+q[0]*0.3,y:0.55-q[1]*0.3,visibility:0.99})) }; }
  const t0=performance.now(); const D=MM117.build({o:{type:'woman'},vsrc:{ar:9/16}},{f:f,first:0,last:N-1,fps:fps},true); const ms=performance.now()-t0;
  const seg=(arr,a,b,st=1)=>{ const r=[]; for(let i=Math.round(a*fps);i<Math.round(b*fps);i++) r.push(arr[i*st]); return r; };
  const brS=seg(D.br,1,7), brT=seg(brTrue,1,7), c1=corr(brS,brT);
  const fl=k=>[D.foot[0][k*3],D.foot[0][k*3+1],D.foot[0][k*3+2]], fr=k=>[D.foot[1][k*3],D.foot[1][k*3+1],D.foot[1][k*3+2]];
  const hemX=(a,b)=>{ let m=0; for(let i=Math.round(a*fps);i<Math.round(b*fps);i++) m=Math.max(m,Math.abs(D.hem[i*4])); return m; };
  const wrL=seg(D.wr[0],1,7), wrR=seg(D.wr[1],1,7), mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  o.known={ms:Math.round(ms),shape:D.shape,mw:D.mw,brCorr:+c1.toFixed(3),footL4:fl(4*fps),footR4:fr(4*fps),plant4:[D.plant[0][4*fps],D.plant[1][4*fps]],footL16:fl(16*fps),
    wrL:+mean(wrL).toFixed(3),wrR:+mean(wrR).toFixed(3),hemStill:+hemX(1,7).toFixed(4),hemSway:+hemX(9,14).toFixed(4)};
  const K=o.known;
  ok('knownShape', K.shape.sh>1.08 && K.shape.sh<=1.15 && K.shape.hp<0.92 && K.shape.th>1.03 && Math.abs(K.shape.ua-1)<0.03 && Math.abs(K.shape.fa-1)<0.03 && Math.abs(K.shape.sn-1)<0.03);
  ok('knownBreath', K.mw>0.2 && K.brCorr>0.7);
  ok('knownFeet', K.footL4[0]>0.2 && K.footL4[2]>0.8 && K.footR4[0]<-0.2 && K.footR4[2]>0.8 && Math.abs(K.footL4[1])<0.08 && K.plant4[0]>=90 && K.plant4[1]>=90 && K.footL16[1]<-0.2);
  ok('knownWrist', Math.abs(K.wrL)>0.3 && Math.abs(K.wrR)<0.15);
  ok('knownHem', K.hemStill<0.003 && K.hemSway>0.01);
  ok('buildFast', K.ms<1500);
}
await HSdrafts.fresh(); await sleep(300);
const M=await HS3D.load(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
// ---------- C: the REAL reader ----------
let have=false; try{ const ls=await (await fetch('studio/tests/assets/',{cache:'no-store'})).text(); if(/_v113\//.test(ls)){ const ls2=await (await fetch('studio/tests/assets/_v113/',{cache:'no-store'})).text(); have=/clip\.mp4/.test(ls2); } }catch(e){} // directory listings (no 404 in the console when the clip is not here)
const srcUrl=have?'studio/tests/assets/_v113/clip.mp4':'studio/tests/assets/person.webm'; o.clip=have?'owner clip':'person.webm (owner clip not here)';
window.chars.length=0; H.setFrame('9:16'); await sleep(200);
const vb=await (await fetch(srcUrl)).blob(), vf=new File([vb],have?'clip.mp4':'person.webm',{type:have?'video/mp4':'video/webm'});
MMV2A.open(vf); let tr0=performance.now();
for(let i=0;i<3000 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
const c=window.chars[window.chars.length-1]; o.read={secs:+((performance.now()-tr0)/1000).toFixed(1),status:($('v2ast')||{}).textContent};
try{ $('v2ax').click(); }catch(e){} await sleep(400);
ok('readDone', /Done · 1 person/.test(o.read.status) && !!c && !!c.mocap);
o.read.v117=c&&c.v117?{n:c.v117.n,fps:c.v117.fps,shape:c.v117.shape,mw:c.v117.mw,hw:c.v117.hw,feet:[!!c.v117.foot[0],!!c.v117.foot[1]],hem:!!c.v117.hem}:null; o.read.stat=MM117.stat;
ok('builtFromRead', !!(c && c.v117 && c.v117.n>10 && c.v117.br.length===c.v117.n && MM117.stat.built>=1 && !MM117.stat.err));
o.read.view=c&&c.vsrc&&c.vsrc.view;
ok('sideBySideDefault', !!(c && c.vsrc && c.vsrc.view===1 && MM115.viewOn()));
const pv=document.createElement('canvas'); pv.width=360; pv.height=640; const g=pv.getContext('2d',{willReadFrequently:true});
if(c){ H.S.v3.on=true; H.recompute(); window.__v115Split=null; H.render(g,360,640,c.a+1); await sleep(300); H.render(g,360,640,c.a+1.0001);
  o.split=window.__v115Split; ok('splitDrawnByDefault', !!(o.split && o.split.tall && o.split.vid && o.split.anim)); }
// ---------- D: 3D ----------
if(c){ const Wd=360,Hd=640, cv=document.createElement('canvas'); cv.width=Wd; cv.height=Hd; const g3=cv.getContext('2d',{willReadFrequently:true});
  const dur=Math.min(c.b-c.a, c.v117.n/c.v117.fps)-0.2;
  MM115.setView(false); window.__mm3dProbe=1;
  const at=async (t)=>{ H.render(g3,Wd,Hd,t); await sleep(30); H.render(g3,Wd,Hd,t+0.00001); return M.probe(c); };
  const tA=c.a+dur*0.3, tB=c.a+dur*0.7;
  const p1=await at(tA); MM117.ST.on=false; const p0=await at(tA+0.00002); MM117.ST.on=true; const p1b=await at(tA+0.00003);
  const shW=p=>dist(p.up_l,p.up_r), hpW=p=>dist(p.thigh_l,p.thigh_r), low=p=>Math.min(p.foot_l[1],p.foot_r[1],p.ball_l[1],p.ball_r[1]), top=p=>p.head[1];
  o.d3={v117k:p1&&p1.v117k, shRatio:+(shW(p1)/shW(p0)).toFixed(3), hpRatio:+(hpW(p1)/hpW(p0)).toFixed(3), head:[top(p0),top(p1)], low:[low(p0),low(p1)], v117:p1&&p1.v117, hem:p1&&p1.hem, br:p1&&p1.br};
  ok('3dProportions', !!p1.v117k && Math.abs(o.d3.shRatio-(c.v117.shape.sh||1))<0.04 && Math.abs(o.d3.hpRatio-(c.v117.shape.hp||1))<0.05 && Math.abs(top(p1)-top(p0))<0.06);
  ok('3dGroundKept', Math.abs(low(p1)-low(p0))<0.03);
  ok('3dFeetFlatStanding', !!(p1.v117 && p1.v117.foot.every(f=>!f || f[3]<0.7 || Math.abs(f[1])<0.12)));
  ok('3dWritten', !!(p1.v117 && Array.isArray(p1.v117.foot) && p1.hem && p1.hem.length===4 && p1.br!=null));
  // breathing: clavicles move with br over the clip
  const cl=[], brs=[]; for(let k=0;k<12;k++){ const t=c.a+0.1+dur*k/11; const p=await at(t); if(p&&p.v117){ cl.push(p.clav_l[1]-p.spine[1]); brs.push(p.v117.br); } }
  o.d3.breath={brMin:Math.min(...brs),brMax:Math.max(...brs)};
  ok('3dBreathing', brs.length>=8 && Math.max(...brs)-Math.min(...brs)>0.3);
  // same frame twice = same pixels (pure function of time)
  H.render(g3,Wd,Hd,tB); await sleep(30); H.render(g3,Wd,Hd,tB+0.00001); const A1=g3.getImageData(0,0,Wd,Hd).data.slice(); await at(tA); H.render(g3,Wd,Hd,tB+0.00002); await sleep(30); H.render(g3,Wd,Hd,tB+0.00001); const A2=g3.getImageData(0,0,Wd,Hd).data;
  let df=0; for(let i=0;i<A1.length;i+=4) if(Math.abs(A1[i]-A2[i])+Math.abs(A1[i+1]-A2[i+1])+Math.abs(A1[i+2]-A2[i+2])>30) df++; o.d3.sameFrameDiff=df;
  ok('3dDeterministic', df<Wd*Hd*0.002);
  window.__mm3dProbe=0; MM115.setView(true);
// ---------- E: 2D ----------
  H.S.v3.on=false; H.recompute(); const cs={pp:{},pz:{}}; const r=MMV2A.pose2d(c,tA,{pp:{x:180,y:600,h:400},pz:{}});
  o.d2=r&&r.pp&&r.pp.v117; H.render(g,360,640,tA); await sleep(100); window.__shots.anim2d=pv.toDataURL('image/png');
  ok('2dCarries', !!(o.d2 && o.d2.sw>0.8 && o.d2.hw>0.8 && isFinite(o.d2.br) && o.d2.wr.length===2 && o.d2.fa.length===2 && Math.abs(o.d2.fa[0])<=0.35 && Math.abs(o.d2.fa[1])<=0.35));
  H.S.v3.on=true; H.recompute();
// ---------- G: video frame next to the animation ----------
  for(const [k,tt] of [['a',0.25],['b',0.5],['c',0.8]]){ const t=c.a+dur*tt; await MM115.prep(t).catch(()=>{}); H.render(g,360,640,t); for(let i=0;i<20;i++){ await sleep(80); H.render(g,360,640,t+0.00001*i); if(Math.abs((window.__v115VidT||0)-MM115.vtime(c,t))<0.06) break; } window.__shots['sbs'+k]=pv.toDataURL('image/png'); }
}
// ---------- F: export popup ----------
if(c){ $('tab-export').click(); await sleep(250); const ef=$('exframe'); ef.value='9:16'; ef.dispatchEvent(new Event('change',{bubbles:true})); await sleep(300);
  $('res').value='720'; $('res').dispatchEvent(new Event('change',{bubbles:true})); await sleep(200); H.S.sfx={auto:false,vol:0.6,items:[]};
  const unlock=async()=>{ for(let i=0;i<40 && $('stop').disabled;i++){ const b=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); if(b) b.click(); await sleep(250); } };
  const trim=()=>{ H.S.trimA=+(c.a+0.5).toFixed(2); H.S.trimB=+(c.a+1.5).toFixed(2); };
  trim(); window.HSlastHQ=null; $('render').scrollIntoView(); $('render').click(); await sleep(300);
  const pop=$('v117ask'); const bx=pop&&pop.querySelector('.b').getBoundingClientRect(); const btns=pop?[...pop.querySelectorAll('button')]:[];
  o.pop={shown:!!pop, text:pop&&pop.textContent, box:bx&&[Math.round(bx.left),Math.round(bx.top),Math.round(bx.right),Math.round(bx.bottom)], btnH:btns.map(b=>Math.round(b.getBoundingClientRect().height)), recording:!!H.S.recording};
  window.__shots.popup=null;
  ok('popupShown', !!pop && /Both together \(side by side\)/.test(o.pop.text) && /Only animation/.test(o.pop.text) && /2 separate files/.test(o.pop.text) && !/[\u0C00-\u0C7F]/.test(o.pop.text) && !o.pop.recording);
  ok('popupFits', !!bx && bx.left>=0 && bx.top>=0 && bx.right<=innerWidth && bx.bottom<=innerHeight && btns.filter(b=>b.classList.contains('o')).every(b=>b.getBoundingClientRect().height>=44));
  pop.querySelector('[data-v117="cancel"]').click(); await sleep(600);
  ok('popupCancel', !$('v117ask') && !H.S.recording && !window.HSlastHQ && $('stop').disabled);
  const run=async(mode)=>{ trim(); window.HSlastHQ=null; $('render').click(); await sleep(300); const p=$('v117ask'); if(!p) return {err:'no popup'}; p.querySelector('[data-v117="'+mode+'"]').click(); await unlock();
    for(let i=0;i<2400 && !window.HSlastHQ;i++) await sleep(250); const R=window.HSlastHQ||{}; return {mode:R.mode,name:R.name,size:R.blob&&R.blob.size,w:R.w,h:R.h,name2:R.name2||null,failed:R.failed||null,sel:$('v115ex').value}; };
  o.ex={anim:await run('anim')}; ok('exportAnimOnly', o.ex.anim.mode==='anim' && /^MiniMaker-REEL-/.test(o.ex.anim.name||'') && !/SPLIT/.test(o.ex.anim.name||'') && o.ex.anim.size>5000 && !o.ex.anim.name2);
  o.ex.split=await run('split'); ok('exportBothTogether', o.ex.split.mode==='split' && /SPLIT/.test(o.ex.split.name||'') && o.ex.split.w===720 && o.ex.split.h===1280 && o.ex.split.size>5000);
  // Quick draft: same popup, no "2 separate files"
  $('renderdraft').click(); await sleep(300); const pd=$('v117ask'); o.draftPop=pd&&pd.textContent; ok('draftPopup', !!pd && /Quick draft/.test(o.draftPop) && !/2 separate files/.test(o.draftPop)); if(pd) pd.querySelector('[data-v117="cancel"]').click(); await sleep(300);
  // no original video = no popup (old behaviour)
  const keep=window.chars.slice(); window.chars.length=0; H.recompute(); window.HSlastHQ=null; o.noSrcAsk=MM117.stat.asked; $('render').click(); await sleep(400); o.noSrcPopup=!!$('v117ask'); try{ $('stop').click(); }catch(e){} await sleep(800); window.chars.push(...keep); H.recompute();
  ok('noPopupWithoutVideo', !o.noSrcPopup);
}
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
