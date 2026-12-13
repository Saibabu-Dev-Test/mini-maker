(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v103 test · floor sitting for 3D (and 2D) characters (owner, Telugu: "Auto sit should also work without a bench or chair:
//   sit on the earth, floor or any surface with the legs and knees folded"):
//   (1) no seat → the hips go down to the surface (ground) + the pelvis offset (±3 cm), knees bent more than 90°, feet and
//       knees on or above the surface, no stool under the person; all 4 styles (cross-legged, hug knees, kneel, side sit);
//   (2) stand → sit → stand eases over ~0.5 s;  (3) Sit with a chair present = the old chair sit (Sitting clip + seat, no floor sit);
//   (4) over a Table object → on its top;  (5) Auto sit with no chair / bench sits on the floor (style chip);
//   (6) Script / Director words pick floor sit ("sits on the floor", "nela meeda kurchunnadu", "cross-legged", "kneels"),
//       a chair word keeps the chair Sit;  (7) the Edit tab "Sit on floor" chips add a step, Undo removes it;
//   (8) 2D: the same rule on the 2D rig (hips on the surface, legs folded) and it draws;  (9) same time = same pixels, preview = export.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t35_v103.js shot.png 412 915   (turned)  and 915 412
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; o.turned=!!(window.HSland&&HSland.rot&&HSland.rot());
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id), M=window.MMFLOOR;
ok('floorLib', !!M && M.NAMES.length===4);
$('tab-director').click(); await sleep(200);
MMDIR.state().mode='3d';
MMDIR.setPlan(MMDIR.offline('Ravi stands in the park.',[{name:'Ravi',type:'man',clothes:'casual'}]),'test');
ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
$('tab-edit').click(); await sleep(300);
const c=chars.find(x=>x.name==='Ravi'); ok('cast', !!c);
c.b=c.a+12; if(H.clips()[0].b<c.b) H.clips()[0].b=c.b+0.5; H.recompute&&H.recompute(); H.S.v3.ck={}; delete c.emos; delete c.bp; delete c.autoSit; delete c.autoRoad;
window.lines=(window.lines||[]).filter(l=>l.cid!==c.uid);
const keepObjs=window.objs.slice(); window.objs.length=0; // no chair, bench, sofa or table anywhere
HSlayers.draw(); await sleep(200);
const W=360, Hh=640, m=HS3D.mod(); window.__mm3dProbe=1;
const cvs=document.createElement('canvas'); cvs.width=W; cvs.height=Hh; const gx=cvs.getContext('2d',{willReadFrequently:true});
const pr=async t=>{ H.render(gx,W,Hh,t); await sleep(10); H.render(gx,W,Hh,t+1e-4); return m.probe(c); };
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], nrm=v=>{const l=Math.hypot(...v)||1; return v.map(x=>x/l);}, dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const knee=(p,s)=>{ const th=nrm(sub(p['calf_'+s],p['thigh_'+s])), sh=nrm(sub(p['foot_'+s],p['calf_'+s])); return Math.acos(Math.max(-1,Math.min(1,dot(th,sh))))*180/Math.PI; };
const low=p=>Math.min(p.calf_l[1],p.calf_r[1],p.foot_l[1],p.foot_r[1],p.ball_l[1],p.ball_r[1]);
// 2D hip (joint between the legs and the body) in px, as drawPerson places it
const hip2d=(r)=>{ const U=r.pz.U, ty=c.o.type, hd=U*(ty==='baby'?0.34:ty==='boy'||ty==='girl'?0.2:0.14), rem=U-hd; return r.pz.fy-U+hd+rem*0.04+rem*(ty==='baby'?0.36:0.38)+(r.pp.by||0)*U; };
// standing reference
c.acts=[{act:'Idle',from:0,to:12}];
const st=await pr(c.a+2); o.standPelvis=st.pelvis[1];
// 1 · every style on the ground, no seat object
o.styles={}; let allOk=true, all2d=true;
for(const a of M.NAMES){
  c.acts=[{act:a,from:0,to:4},{act:'Idle',from:4,to:8}];
  const p=await pr(c.a+2), r=window.charAt(c,c.a+2,W,Hh), sty=M.STY[a];
  const kl=knee(p,'l'), kr=knee(p,'r'), hipErr=p.fl?p.pelvis[1]-p.fl.surf-p.fl.off:null;
  const U=r.pz.U, h2=hip2d(r), surf2=r.pz.fy-(r.pp.surf||0)*U, err2=(h2-(surf2-M.OFF2D[sty]*U))/U*178; // cm on a 1.78 m person
  const res={fl:p.fl, pelvis:p.pelvis[1], hipErrCm:hipErr==null?null:+(hipErr*100).toFixed(2), kneeL:+kl.toFixed(1), kneeR:+kr.toFixed(1), lowCm:+((low(p)-(p.fl?p.fl.surf:0))*100).toFixed(2), seat:p.seat, pp2d:r.pp.fsit, hip2dErrCm:+err2.toFixed(2)};
  o.styles[a]=res;
  const good=!!p.fl && p.fl.st===sty && p.fl.e===1 && Math.abs(p.fl.surf)<0.01 && Math.abs(hipErr)<=0.03 && kl>90 && kr>90 && low(p)>=p.fl.surf-0.005 && low(p)<=p.fl.surf+0.12 && !p.seat && p.pelvis[1]<o.standPelvis-0.3;
  if(!good) allOk=false;
  if(!(r.pp.fsit===sty && r.pp.fse===1 && Math.abs(err2)<=3)) all2d=false;
}
ok('allStylesOnGround3D', allOk); ok('allStylesOnGround2D', all2d);
// 2 · ease in / out (0.5 s) and standing again after
c.acts=[{act:'Sit on floor',from:0,to:4},{act:'Idle',from:4,to:8}];
const e0=await pr(c.a+0.001), e1=await pr(c.a+0.25), e2=await pr(c.a+2), e3=await pr(c.a+3.75), e4=await pr(c.a+5);
o.ease=[e0,e1,e2,e3,e4].map(p=>p.fl?+p.fl.e.toFixed(3):null); o.easePelvis=[e0,e1,e2,e3,e4].map(p=>+p.pelvis[1].toFixed(3));
ok('easeIn', e1.fl && e1.fl.e>0.1 && e1.fl.e<0.9 && e1.pelvis[1]<e0.pelvis[1]-0.05 && e1.pelvis[1]>e2.pelvis[1]+0.05);
ok('easeOut', e3.fl && e3.fl.e>0.1 && e3.fl.e<0.9 && e3.pelvis[1]>e2.pelvis[1]+0.05);
ok('standsAfter', !e4.fl && Math.abs(e4.pelvis[1]-o.standPelvis)<0.05);
const smooth=[]; for(let k=0;k<=15;k++){ const p=await pr(c.a+k/30); smooth.push(p.pelvis[1]); } o.easeSeq=smooth.map(v=>+v.toFixed(3));
ok('easeSmooth', Math.max(...smooth.slice(1).map((v,i)=>Math.abs(v-smooth[i])))<0.12);
// 3 · chair present → the old chair sit
window.objs.push({type:'chair',a:0,b:99,x:+(c.x*100).toFixed(2),y:+((c.y!=null?+c.y:0.95)*100).toFixed(2),s:100,layer:'back'});
c.acts=[{act:'Sit',from:0,to:8}];
const cs=await pr(c.a+2), cr=window.charAt(c,c.a+2,W,Hh);
o.chair={fl:cs.fl, seat:cs.seat, acts:cs.acts, sit:cr.pp.sit, fsit:cr.pp.fsit, by:cr.pp.by};
ok('chairSitUnchanged', !cs.fl && cs.seat===true && cs.acts.indexOf('Sitting_Idle_Loop')>=0 && cr.pp.sit===1 && !cr.pp.fsit && cr.pp.by!==0.27);
// 4 · a Table object under the person → sits on its top
window.objs.length=0; window.objs.push({type:'table',a:0,b:99,x:+(c.x*100).toFixed(2),y:+((c.y!=null?+c.y:0.95)*100).toFixed(2),s:100,layer:'back'});
c.acts=[{act:'Sit on floor',from:0,to:8}];
const tp=await pr(c.a+2), tr=window.charAt(c,c.a+2,W,Hh), hu=Hh*0.062, U=tr.pz.U;
o.table={surf2d:tr.pp.surf, expect:+(4.35*hu/U).toFixed(4), fl:tp.fl, pelvis:tp.pelvis[1]};
const hgt=1.78*(tp.fl?tp.fl.k:1);
ok('tableTop2D', Math.abs(tr.pp.surf-4.35*hu/U)<0.002 && Math.abs(hip2d(tr)-((tr.pz.fy-tr.pp.surf*U)-M.OFF2D.cross*U))<0.017*U);
ok('tableTop3D', !!tp.fl && Math.abs(tp.fl.surf-tr.pp.surf*hgt)<0.01 && tp.fl.surf>0.3 && Math.abs(tp.pelvis[1]-tp.fl.surf-tp.fl.off)<=0.03 && low(tp)>=tp.fl.surf-0.005);
// 3D set pieces (sofa / coffee table / bench) answer the downward ray; open ground = 0
ok('setPieceRay', typeof m.floorAt==='function' && m.floorAt(50,50,0.9)===0);
// 5 · Auto sit with no chair → floor (chip in the Edit box)
window.objs.length=0; c.acts=[]; c.act='Idle';
HSlayers.select('char', c); await sleep(300);
const asit=document.querySelector('#ceauto [data-asit]'); ok('autoSitChip', !!asit);
if(asit){ asit.click(); await sleep(200); }
ok('autoSitOnWithoutSeat', c.autoSit===true);
const ap=await pr(c.a+3), ar=window.charAt(c,c.a+3,W,Hh);
o.auto={fl:ap.fl, fsit:ar.pp.fsit};
ok('autoSitFloor', !!ap.fl && ap.fl.st==='cross' && ap.fl.e===1 && Math.abs(ap.pelvis[1]-ap.fl.surf-ap.fl.off)<=0.03 && ar.pp.fsit==='cross');
const fsb=document.querySelector('#ceauto [data-afs]'); await sleep(700); ok('floorStyleChip', !!fsb && !fsb.hidden);
if(fsb){ fsb.click(); fsb.click(); await sleep(100); }
const ak=await pr(c.a+3); o.autoKneel=ak.fl; ok('autoSitStyle', c.fs==='kneel' && !!ak.fl && ak.fl.st==='kneel');
delete c.autoSit; delete c.fs;
// 6 · Script and Director words
const sc=MMScript.parse('INT. PARK - DAY\n\nRAVI sits on the floor.\n\nSITA kneels.\n\nRAVI nela meeda kurchunnadu.\n\nSITA kurchundi.\n\nRAVI sits cross-legged.\n\nSITA sits on the chair.\n\nRAVI hugs his knees.');
const items=[]; sc.scenes.forEach(s=>s.items.forEach(it=>{ if(it.kind==='action') items.push(it.act); }));
o.scriptActs=items;
ok('scriptWords', JSON.stringify(items)===JSON.stringify(['Sit on floor','Kneel','Sit on floor','Sit on floor','Sit on floor','Sit','Hug knees']));
const pl=MMDIR.offline('Ravi sits on the grass. Sita kurchundi. Ravi sits cross-legged. Sita kneels. Ravi sits on the sofa.',[{name:'Ravi',type:'man'},{name:'Sita',type:'woman'}]);
const dacts=[]; (pl.scenes||[]).forEach(s=>(s.shots||[]).forEach(x=>dacts.push(x.action||'')));
o.directorActs=dacts;
ok('directorWords', dacts.filter(Boolean).join('|')==='Sit on floor|Sit on floor|Sit on floor|Kneel|Sit');
ok('listsHaveFloor', ['Sit on floor','Hug knees','Kneel','Side sit'].every(a=>MMScript.LISTS.ACTS.some(x=>x[0]===a) && m.ACT[a]));
// 7 · Edit tab chips + undo
c.acts=[]; HSlayers.select('char', c); await sleep(300); H.seek(c.a+1); await sleep(200);
const q=document.querySelector('#ceqa [data-qa="Kneel"]'), qs=[...document.querySelectorAll('#ceqa [data-qa]')].filter(b=>M.is(b.getAttribute('data-qa'))).length;
ok('editChips', !!q && qs===4);
const before=JSON.stringify(c.acts||[]);
if(q){ q.click(); await sleep(700); }
const cc=chars.find(x=>x.uid===c.uid)||c;
o.afterAdd=(cc.acts||[]).map(s=>s.act);
ok('chipAddsStep', (cc.acts||[]).some(s=>s.act==='Kneel'));
if(H.S.playing) $('play').click(); await sleep(200);
window.HSundo.undo(); await sleep(500);
const cu=chars.find(x=>x.uid===c.uid)||chars.find(x=>x.name==='Ravi');
o.afterUndo=(cu&&cu.acts||[]).map(s=>s.act);
ok('undo', !!cu && JSON.stringify(cu.acts||[])===before);
// People tab group
ok('peopleGroup', document.querySelectorAll('#pact [data-pa="Side sit"]').length===1);
// 8 · 2D rig: draws folded legs on the 2D stage (front and side), no errors
const c2=chars.find(x=>x.name==='Ravi'); c2.acts=[{act:'Side sit',from:0,to:8}];
const was3d=H.S.v3.on; H.S.v3.on=false;
const g2=document.createElement('canvas'); g2.width=W; g2.height=Hh; const x2=g2.getContext('2d',{willReadFrequently:true});
let drew=true; try{ for(const a of M.NAMES){ c2.acts=[{act:a,from:0,to:8}]; for(const f of ['front','right']){ c2.face=f; H.render(x2,W,Hh,c2.a+2); } } }catch(e){ drew='err '+e; }
c2.face='front'; ok('draws2D', drew===true);
H.S.v3.on=was3d;
// 9 · pure function of time + preview = export
c2.acts=[{act:'Hug knees',from:0,to:8}];
const px=x=>x.getImageData(0,0,x.canvas.width,x.canvas.height).data, diff=(P,Q)=>{ let d=0; for(let k=0;k<P.length;k+=4) d+=Math.abs(P[k]-Q[k])+Math.abs(P[k+1]-Q[k+1])+Math.abs(P[k+2]-Q[k+2]); return d/(P.length/4); };
const R=async(t,w,h)=>{ const qq=document.createElement('canvas'); qq.width=w; qq.height=h; const x=qq.getContext('2d',{willReadFrequently:true}); H.render(x,w,h,t); return x; };
const p1=px(await R(c2.a+2.3,360,640)), p2=px(await R(c2.a+2.3,360,640)); o.same=+diff(p1,p2).toFixed(3); ok('sameTimeSamePixels', o.same<0.01);
const x1=px(await R(c2.a+0.3,320,180)); H.S.hq=true; const x3=px(await R(c2.a+0.3,320,180)); H.S.hq=false; o.exportVsPreview=+diff(x1,x3).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
window.__mm3dProbe=0;
// leave a floor-sit frame on screen for the screenshot
c2.acts=[{act:'Sit on floor',from:0,to:8}]; window.objs.length=0; keepObjs.forEach(x=>window.objs.push(x)); H.seek(c2.a+2); await sleep(400);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
