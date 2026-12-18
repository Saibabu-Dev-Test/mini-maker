(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v104 test · 🎞 Video → Animation (vid2anim.js): mock landmarks for 2 people (one walks left → right, one jumps and punches),
// tracking, root motion, action moments (✦), characters, ✨ VFX at actions anchored to the hand, one undo step each,
// preview = export, drafts keep it. Part B runs the real vendored MediaPipe model (4 people) on a 2-person clip.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t36_v104.js shot.png 844 390   (and 390 844)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
await HSdrafts.fresh(); await sleep(400);
ok('loaded', !!window.MMV2A && !!$('v2aadd'));
$('tab-director').click(); await sleep(300); ok('directorButton', !!$('v2adir') || !document.getElementById('dirtakes'));
// ---------- mock frames ----------
// v118: the mock picture points carry no arms (elbows / wrists sit at the hips) while its 3D points punch; v118 places the
// limbs from the picture (MM118.ST.lift), so the mock part runs without the lift and the real clip (part B) with it
if(window.MM118) MM118.ST.lift=0;
const fps=30, N=90, P=(x,y,z)=>({x,y,z:z||0});
function world(punch){ // metres, y down, x = the person's left
  const a=new Array(33).fill(0).map(()=>P(0,0,0));
  a[0]=P(0,-0.62,-0.08); a[7]=P(0.07,-0.62); a[8]=P(-0.07,-0.62); a[11]=P(0.18,-0.45); a[12]=P(-0.18,-0.45);
  a[13]=P(0.22,-0.18); a[15]=P(0.24,0.06); a[14]=P(-0.22,-0.18); a[16]=P(-0.24,0.06);
  if(punch!=null){ const e=punch; // right arm from bent (fist at the chin) to straight forward
    a[14]=P(-0.2,-0.42,-0.15-0.15*e); a[16]=P(-0.19+0.0*e,-0.45+0.02*(1-e),-0.15-0.45*e-(1-e)*(-0.05)); if(e<1){ a[16]=P(-0.12,-0.5,-0.05-0.58*e); a[14]=P(-0.24,-0.3+0.0*e,-0.1-0.2*e); } }
  a[23]=P(0.1,0); a[24]=P(-0.1,0); a[25]=P(0.11,0.42); a[26]=P(-0.11,0.42); a[27]=P(0.11,0.83); a[28]=P(-0.11,0.83); a[31]=P(0.12,0.88,-0.12); a[32]=P(-0.12,0.88,-0.12); return a; }
function img(cx, feetY, hgt){ // normalised image points of a standing person: hips at cx, feet at feetY, height hgt (frame heights)
  const a=new Array(33).fill(0).map(()=>P(cx,feetY-hgt*0.5)); const y=f=>feetY-hgt*f;
  a[0]=P(cx,y(0.9)); a[11]=P(cx+0.03,y(0.8)); a[12]=P(cx-0.03,y(0.8)); a[23]=P(cx+0.02,y(0.5)); a[24]=P(cx-0.02,y(0.5)); a[25]=P(cx+0.02,y(0.27)); a[26]=P(cx-0.02,y(0.27)); a[27]=P(cx+0.02,y(0.03)); a[28]=P(cx-0.02,y(0.03)); a[31]=P(cx+0.025,y(0)); a[32]=P(cx-0.025,y(0)); return a; }
const frames=[];
for(let f=0;f<N;f++){ const t=f/fps, ps=[];
  ps.push({img:img(0.2+0.25*t/3,0.9,0.5), world:world(null)}); // Person 1 walks right
  let lift=0; if(t>=1&&t<=1.5){ const u=(t-1)/0.5; lift=0.12*Math.sin(Math.PI*u); } // Person 2 jumps (≈ 0.4 m)
  let pu=null; if(t>=2&&t<2.1) pu=(t-2)/0.1; else if(t>=2.1&&t<2.4) pu=1; else if(t>=1.9) pu=0;
  ps.push({img:img(0.75,0.9-lift,0.5), world:world(pu)});
  if(f%2) ps.reverse(); // detection order changes: tracking must keep who is who
  frames.push(ps); }
frames.fps=fps; frames.aspect=16/9;
const an=MMV2A.fromFrames(frames,fps,{aspect:16/9});
o.tracks=an.tracks.map(t=>({t0:t.t0,t1:+t.t1.toFixed(2),x0:t.x0,rootXend:t.root.x[t.root.x.length-1],maxY:Math.max(...t.root.y),acts:t.acts2.map(m=>m.kind+'@'+m.t+(m.bone?':'+m.bone:''))}));
ok('twoTracks', an.tracks.length===2 && an.tracks[0].x0<0.5 && an.tracks[1].x0>0.5);
ok('walkRoot', an.tracks[0].root.x[N-1]>0.8 && Math.max(...an.tracks[0].root.y)<0.05);
ok('jumpRoot', Math.max(...an.tracks[1].root.y)>0.25 && Math.abs(an.tracks[0].root.x[N-1]-an.tracks[0].root.x[0])>0.8);
const A2=an.tracks[1].acts2;
ok('jumpLanding', A2.some(m=>m.kind==='jump' && m.t>1.35 && m.t<1.75));
ok('punchHit', A2.some(m=>m.kind==='punch' && m.bone==='hand_r' && m.t>=1.95 && m.t<=2.2));
ok('walkerNoFalseActs', an.tracks[0].acts2.filter(m=>m.kind!=='run').length===0);
let er=''; try{ MMV2A.fromFrames([[],[]],30); }catch(e){ er=e.message; } ok('noPersonMessage', /No person/.test(er));
// One Euro keeps a fast peak better than the old 1-2-1 smoothing
const sp=[0,0,0,0,1,0,0,0,0]; ok('oneEuroKeepsPeaks', Math.max(...MMV2A.oneEuro(sp,30,1.5,4,1))>0.6 && Math.max(...MMV2A.oneEuro(sp,30,1.5,4,1))<1);
// ---------- characters ----------
$('tab-edit').click(); await sleep(200);
const u0=HSundo.size(), made=MMV2A.apply(an,0); await sleep(900); HSundo.flush&&HSundo.flush();
ok('charsMade', made.length===2 && chars.length===2 && chars.every(c=>c.mocap&&c.root&&c.acts2&&/^Person \d$/.test(c.name)));
ok('lengthIsVideo', Math.abs(made[0].b-made[0].a-3)<0.05 && H.S.duration>=2.95);
ok('threeDOn', H.S.v3.on===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
ok('undoStepImport', HSundo.size()>u0);
HSlayers.draw(); await sleep(700); MMV2A.marks(true);
const mk=[...document.querySelectorAll('#tllayers .mmact')]; o.markers=mk.map(m=>m.dataset.kind+'@'+m.dataset.t);
ok('markersShown', mk.length===an.tracks[0].acts2.length+A2.length && mk.length>=2);
const pm=mk.find(m=>m.dataset.kind==='punch'); pm.click(); await sleep(200); ok('markerSeeks', Math.abs(H.S.time-(+pm.dataset.t))<0.02);
// 3D: root motion moves the people (pure function of time)
window.__mm3dProbe=1; const M=await HS3D.load();
const R=(tt,w,h,hq)=>{ const q=document.createElement('canvas'); q.width=w; q.height=h; const x=q.getContext('2d',{willReadFrequently:true}); H.S.hq=!!hq; H.render(x,w,h,tt); H.S.hq=false; return x.getImageData(0,0,w,h).data; };
R(0.1,320,180); const p0=M.probe(made[0]).pelvis, q0=M.probe(made[1]).pelvis; R(2.9,320,180); const p1=M.probe(made[0]).pelvis; R(1.25,320,180); const q1=M.probe(made[1]).pelvis;
o.walk3d=[p0[0],p1[0]]; o.jump3d=[q0[1],q1[1]];
ok('walk3d', p1[0]-p0[0]>0.6); ok('jump3d', q1[1]-q0[1]>0.2);
R(2.25,320,180); const hr=M.probe(made[1]).hand_r, hl=M.probe(made[1]).hand_l; o.punch3d=[hr,hl]; ok('punchArmForward', hr[2]>hl[2]+0.25);
// ---------- ✨ VFX ----------
const ob0=objs.length, u1=HSundo.size(); const n=MMV2A.addVfx(made); await sleep(900); HSundo.flush&&HSundo.flush();
const fx=objs.filter(x=>x.v2a); o.fx=fx.map(x=>x.type+'@'+x.a+(x.pa.bone?':'+x.pa.bone:''));
ok('vfxAdded', n===fx.length && fx.some(x=>x.type==='pro_hx_impact'&&x.pa.bone==='hand_r'&&Math.abs(x.a-(made[1].a+A2.find(m=>m.kind==='punch').t-0.05))<0.03) && fx.some(x=>x.type==='pro_hx_shock'));
ok('vfxNoDuplicates', MMV2A.addVfx(made)===0);
ok('vfxOneUndo', HSundo.size()===u1+1);
// the impact sits on the punching hand on screen
const imp=fx.find(x=>x.type==='pro_hx_impact'), ti=imp.a+0.1; R(ti,640,360); const A=HS3D.anchor(made[1],ti), F=MMHERO.figure(imp,ti,640,360,null,imp.pa);
o.pin=[F&&F.chx,A&&A.hand_r&&A.hand_r[0]*640]; ok('vfxOnHand', !!F && !!A && Math.abs(F.chx-A.hand_r[0]*640)<1 && Math.abs(F.chy-A.hand_r[1]*360)<1);
// preview = export
const diff=(P,Q)=>{ let d=0; for(let k=0;k<P.length;k+=4) d+=Math.abs(P[k]-Q[k])+Math.abs(P[k+1]-Q[k+1])+Math.abs(P[k+2]-Q[k+2]); return d/(P.length/4); };
R(1.25,320,180); await sleep(60); const e1=R(1.25,320,180); await sleep(60); R(1.25,320,180,1); await sleep(60); const e2=R(1.25,320,180,1);
o.exportVsPreview=+diff(e1,e2).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
// drafts keep the moves and markers (snapshot)
const snap=HSproj.snapshot(); ok('draftKeeps', snap.chars.length===2 && snap.chars.every(c=>c.mocap&&c.mocap.d.length===c.mocap.n*51&&c.root&&c.root.x.length===c.root.n&&Array.isArray(c.acts2)) && snap.objs.filter(x=>x.v2a).length===fx.length);
// undo: VFX first, then the whole import
HSundo.undo(); await sleep(400); ok('undoVfx', objs.filter(x=>x.v2a).length===0 && chars.length===2);
HSundo.undo(); await sleep(400); ok('undoImport', chars.length===0);
// ---------- UI: the sheet from + Add with a real file, real model (2 people) ----------
if(window.MM118) MM118.ST.lift=1;
window.__v2aFps=6; window.__v2aMax=3;
const rr=await fetch('studio/tests/_tmp_duo.webm'); if(!rr.ok){ o.real='skipped: put a short 2-person clip at studio/tests/_tmp_duo.webm'; o.fails=fails; return o; } const blob=await rr.blob(); const file=new File([blob],'duo.webm',{type:'video/webm'});
const dtf=new DataTransfer(); dtf.items.add(file); const inp=$('v2aadd').querySelector('input'); inp.files=dtf.files; inp.dispatchEvent(new Event('change',{bubbles:true}));
await sleep(300); ok('sheetOpens', MMV2A.isOpen() && /nothing is uploaded/.test($('mmv2a').textContent));
const sb=$('mmv2a').querySelector('.x-v2a__box').getBoundingClientRect(); o.sheetRect=[sb.left,sb.top,sb.right,sb.bottom].map(Math.round); ok('sheetOnScreen', Math.max(sb.width,sb.height)>200 && sb.left>=-1 && sb.right<=innerWidth+1 && sb.top>=-1 && sb.bottom<=innerHeight+1);
let t=0; while(t<170 && !/^Done|No person|Couldn/.test($('v2ast').textContent)){ await sleep(500); t++; }
o.real=$('v2ast').textContent; o.realSec=t/2;
ok('realTwoPeople', /^Done · 2 people/.test(o.real) && chars.length===2 && chars.every(c=>c.mocap&&c.mocap.n>=12));
if(chars.length===2){ const d0=chars[0].mocap.d, d1=chars[1].mocap.d; let df=0; for(let k=0;k<d0.length&&k<d1.length;k++) df+=Math.abs(d0[k]-d1[k]); o.realPoseDiff=+(df/d0.length).toFixed(3); ok('realPosesDiffer', o.realPoseDiff>0.005); }
await sleep(300);
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,400)); }
o.fails=fails; return o; })()
