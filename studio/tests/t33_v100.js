(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v100 test · faces and body language for every 3D person (heroes and normal people; owner: "face expressions and actions
//   are not good, even for normal characters"):
//   (1) an expression change blends over ~0.36 s (mix in pp.emoMix; brows / mouth move through in-between values, no snap);
//   (2) each expression shows clearly on the face (brows, lids, mouth line / opening, teeth, tears) and in the body
//       (Sad: head + chest lower than Happy; Surprised leans back; Scared trembles);
//   (3) breathing while standing still, blinking, lip + head movement while talking;
//   (4) every Script / Director action has a 3D move (none falls back to standing still), a gesture keeps its own pose;
//   (5) same time twice = same pixels; preview = export.
//   python3 studio/tests/run.py index.html studio/tests/t33_v100.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(600); }
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
$('tab-director').click(); await sleep(200);
MMDIR.state().mode='3d';
MMDIR.setPlan(MMDIR.offline('Ravi stands in the park. Ravi smiles.',[{name:'Ravi',type:'man',clothes:'casual'}]),'test');
ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
$('tab-edit').click(); await sleep(300);
const c=chars.find(x=>x.name==='Ravi'); ok('cast', !!c);
c.b=c.a+16; if(H.clips()[0].b<c.b) H.clips()[0].b=c.b+0.5; H.recompute&&H.recompute(); H.S.v3.ck={}; delete c.emos; c.bp&&delete c.bp;
window.lines=(window.lines||[]).filter(l=>l.cid!==c.uid);
// steps: Normal 0-3, Happy 3-6, Sad 6-9, Surprised 9-11, Scared 11-13, Angry 13-16 (all standing still)
c.acts=[{act:'Idle',from:0,to:3,emo:'Normal'},{act:'Idle',from:3,to:6,emo:'Happy'},{act:'Idle',from:6,to:9,emo:'Sad'},{act:'Idle',from:9,to:11,emo:'Surprised'},{act:'Idle',from:11,to:13,emo:'Scared'},{act:'Idle',from:13,to:16,emo:'Angry'}];
HSlayers.draw(); await sleep(200);
const W=360, Hh=640, m=HS3D.mod(); window.__mm3dProbe=1;
const cvs=document.createElement('canvas'); cvs.width=W; cvs.height=Hh; const gx=cvs.getContext('2d',{willReadFrequently:true});
const pr=async t=>{ H.render(gx,W,Hh,t); await sleep(10); H.render(gx,W,Hh,t+1e-4); return m.probe(c); };
// 1 · smooth change Normal -> Happy at 3 s
const mixAt=t=>window.charAt(c,c.a+t,W,Hh).pp.emoMix;
o.mix=[2.9,3.05,3.2,3.5].map(t=>JSON.stringify(mixAt(t)));
ok('mixBlends', (mixAt(3.05).Happy||0)>0 && (mixAt(3.05).Happy||0)<1 && (mixAt(3.05).Normal||0)>0 && mixAt(3.5).Happy===1 && mixAt(2.9).Normal===1);
const br=[]; for(let k=0;k<=12;k++){ const p=await pr(c.a+2.95+k/30); br.push(p.face?p.face.arc:null); }
o.arcSeq=br; const steps=br.slice(1).map((v,i)=>Math.abs(v-br[i])), tot=Math.abs(br[br.length-1]-br[0]);
ok('faceChangesSmoothly', br.every(v=>v!=null) && tot>0 && Math.max(...steps)<=tot*0.4 && new Set(br.map(v=>v.toFixed(4))).size>=4);
// 2 · each expression is clear on the face and in the body
const at={}; for(const [n,t] of [['Normal',1.5],['Happy',4.5],['Sad',7.5],['Surprised',10],['Scared',12],['Angry',14.5]]) at[n]=await pr(c.a+t);
o.faces=Object.fromEntries(Object.entries(at).map(([k,v])=>[k,v.face]));
const F=at; ok('smileVsFrown', F.Happy.face.arc>0.0005 && F.Sad.face.arc<-0.0005 && F.Angry.face.arc<0);
ok('browsMove', F.Surprised.face.brow>F.Normal.face.brow+1e-4 && F.Angry.face.brow<F.Normal.face.brow-1e-4 && Math.abs(F.Angry.face.browRot)>Math.abs(F.Normal.face.browRot)+0.01);
ok('surprisedMouthOpen', F.Surprised.face.open>0);
o.heads=Object.fromEntries(Object.entries(at).map(([k,v])=>[k,v.head[1]]));
ok('sadSlumps', F.Sad.head[1]<F.Happy.head[1]-0.01);
const fwd=v=>{ const yaw=at.Normal.yaw; return v[0]*Math.sin(yaw)+v[2]*Math.cos(yaw); };
ok('surprisedLeansBack', fwd(F.Surprised.head)-fwd(F.Surprised.pelvis)<fwd(F.Normal.head)-fwd(F.Normal.pelvis)-0.005);
const s1=await pr(c.a+12.01), s2=await pr(c.a+12.02); ok('scaredTrembles', Math.abs(s1.head[0]-s2.head[0])+Math.abs(s1.head[2]-s2.head[2])>1e-4);
// 3 · breathing, blinking, talking
const b1=await pr(c.a+0.5), b2=await pr(c.a+2.3); ok('breathes', Math.abs(b1.head[1]-b2.head[1])>0.001 || Math.abs(fwd(b1.head)-fwd(b2.head))>0.001);
let shut=false, open0=null; for(let k=0;k<150;k++){ const p=await pr(c.a+k/30); if(open0==null) open0=p.face.lid; if(p.face.lid>open0+1.2){ shut=true; break; } } ok('blinks', shut);
window.lines.push({cid:c.uid, a:c.a+1, b:c.a+2.6, text:'Hello friends, how are you all today?', emo:'Happy'});
const tk=[]; for(let k=0;k<10;k++){ const p=await pr(c.a+1.1+k*0.13); tk.push([p.face.open, p.head[0]]); }
o.talk=tk.map(v=>v[0]); ok('lipsMove', tk.filter(v=>v[0]>0).length>=4 && new Set(tk.map(v=>v[0].toFixed(4))).size>=4);
ok('headMovesWhileTalking', Math.max(...tk.map(v=>v[1]))-Math.min(...tk.map(v=>v[1]))>0.002);
window.lines=window.lines.filter(l=>l.cid!==c.uid);
// 4 · every action of the Script tab and the Director has a 3D move
const A3=m.ACT, names=MMScript.LISTS.ACTS.map(a=>a[0]).filter(Boolean).concat(window.MMPOW?MMPOW.ALL:[]);
const missing=names.filter(n=>!A3[n]); o.missingActs=missing; ok('allActionsIn3D', missing.length===0);
c.acts=[{act:'Wave',from:0,to:3,emo:'Happy'},{act:'Point',from:3,to:6,emo:'Angry'},{act:'Surprised',from:6,to:9,emo:'Surprised'}];
const wv=await pr(c.a+1.5), pt=await pr(c.a+4.5), sp=await pr(c.a+8);
ok('waveHandUp', wv.hand_r[1]>wv.head[1]-0.15);
ok('pointArmForward', fwd(pt.hand_r)-fwd(pt.spine)>0.3);
ok('surprisedHandsUp', sp.hand_r[1]>sp.spine[1] && sp.hand_l[1]>sp.spine[1]);
window.__mm3dProbe=0;
// 5 · pure function of time + preview = export
const px=x=>x.getImageData(0,0,x.canvas.width,x.canvas.height).data, diff=(P,Q)=>{ let d=0; for(let k=0;k<P.length;k+=4) d+=Math.abs(P[k]-Q[k])+Math.abs(P[k+1]-Q[k+1])+Math.abs(P[k+2]-Q[k+2]); return d/(P.length/4); };
const R=async(t,w,h)=>{ const q=document.createElement('canvas'); q.width=w; q.height=h; const x=q.getContext('2d',{willReadFrequently:true}); H.render(x,w,h,t); return x; };
const p1=px(await R(c.a+7.3,360,640)), p2=px(await R(c.a+7.3,360,640)); o.same=+diff(p1,p2).toFixed(3); ok('sameTimeSamePixels', o.same<0.01);
const e1=px(await R(c.a+4.2,320,180)); H.S.hq=true; const e2=px(await R(c.a+4.2,320,180)); H.S.hq=false; o.exportVsPreview=+diff(e1,e2).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
H.seek(c.a+7.5); await sleep(300);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
