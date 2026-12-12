(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v97 (missed at v96): the app OPENS in landscape (always, v97); this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (HSland.exit() test hook)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v85 test · timeline lanes (auto-pack per kind), track icons, trim from both ends (video clip, music, character), snapping, undo/redo
//   python3 studio/tests/run.py index.html studio/tests/t18_tl.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
// a finger drag on an element (real touch events through CDP), dx in CSS px
const center=el=>{ el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}); const r=el.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return {x:r.left+r.width/2,y:r.top+r.height/2,ok:!!h&&(h===el||el.contains(h)),hit:h&&(h.tagName+'.'+String(h.className).slice(0,20))}; };
const tdrag=async(el,dx,steps)=>{ await sleep(250); const p=center(el); await sleep(200); const q=center(el); (o.hits=o.hits||[]).push((q.ok?'ok ':'MISS '+q.hit+' ')+String(el.className).slice(0,24)); steps=steps||12;
  await __touch('touchStart',[{x:q.x,y:q.y}]); for(let k=1;k<=steps;k++){ await __touch('touchMove',[{x:q.x+dx*k/steps,y:q.y}]); await sleep(16); } await __touch('touchEnd',[]); await sleep(500); };
const rowsK=k=>document.querySelectorAll('#tltrack .x-lrow[data-k="'+k+'"]').length;
const redraw=async()=>{ HSlayers.draw(); H.layoutTL(); await sleep(400); };
// 0 · a 4 s synthetic video (recorded first: the recorder gets no frames while the editor is busy building)
const cv=document.createElement('canvas'); cv.width=320; cv.height=180; const g=cv.getContext('2d');
const rec=new MediaRecorder(cv.captureStream(30),{mimeType:MediaRecorder.isTypeSupported('video/webm;codecs=vp8')?'video/webm;codecs=vp8':'video/webm'}); const ch=[]; rec.ondataavailable=e=>ch.push(e.data); rec.start(200); const t0=performance.now();
while(performance.now()-t0<4200){ const s=(performance.now()-t0)/1000; g.fillStyle='hsl('+(s*80|0)+',70%,50%)'; g.fillRect(0,0,320,180); g.fillStyle='#fff'; g.font='40px sans-serif'; g.fillText(s.toFixed(1),100,100); await sleep(33); }
rec.stop(); await new Promise(r=>rec.onstop=r);
const VF=new File(ch,'clip.webm',{type:'video/webm'}); o.videoKB=Math.round(VF.size/1024);
// 1 · a 2D scene with two people from the Auto Director, then a video clip (synthetic webm) after it
document.getElementById('tab-director').click(); await sleep(200);
MMDIR.state().mode='2d'; MMDIR.setPlan(MMDIR.offline('Ravi waves at the park. Sita waves at Ravi. Ravi jumps.',[{name:'Ravi',type:'man',clothes:'casual'},{name:'Sita',type:'woman',clothes:'casual'}]),'test');
ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
document.querySelectorAll('.x-scsheet button').forEach(b=>{ if(/^Close$/.test(b.textContent.trim())) b.click(); }); await sleep(200);
document.getElementById('tab-edit').click(); await sleep(400); if(!$('tlsheet').hidden) $('tlshclose').click();
window.HSaddClipFile(VF);
let vc=null; for(let i=0;i<100;i++){ vc=H.clips().find(c=>c.kind==='video'); if(vc&&vc.w&&vc.dur>3&&!vc.durFix) break; await sleep(150); }
ok('videoClip', !!(vc&&vc.w&&vc.dur>3)); o.video=vc&&(vc.dur.toFixed(2)+' s');
HSundo.flush&&HSundo.flush(); await sleep(300);
const C=window.chars, ravi=C.find(c=>c.name==='Ravi'), sita=C.find(c=>c.name==='Sita');
ok('twoPeople', !!(ravi&&sita));
// 2 · non-overlapping people share one row; overlap → 2nd row; apart again → one row
const clip0=H.starts()[0], L0=H.cdur(H.clips()[0]);
ravi.a=+(clip0).toFixed(2); ravi.b=+(clip0+2).toFixed(2); sita.a=+(clip0+2.5).toFixed(2); sita.b=+(clip0+4.5).toFixed(2); ravi.acts=[]; sita.acts=[];
await redraw(); HSundo.later(); await sleep(450); MMR.link(false); ok('sharedRow', rowsK('char')===1 && ravi.lane===sita.lane); o.charRows1=rowsK('char');
// drag Sita (by touch) onto Ravi's time: she goes to the next free row, Ravi keeps his
const sb=()=>[...document.querySelectorAll('#tllayers .x-lbar--char')].find(b=>b._it.ref===sita);
H.seek(H.S.duration); await sleep(200);
HSlayers.select('char',sita); await sleep(400); await tdrag(sb(), -2.0*H.pps()); o.sitaAfterDrag=(+sita.a).toFixed(2)+'..'+(+sita.b).toFixed(2)+' lane '+sita.lane+' ravi lane '+ravi.lane;
ok('overlapNewRow', sita.a<ravi.b-0.1 && rowsK('char')===2 && ravi.lane===0 && sita.lane===1);
// delete Ravi → Sita comes back to the one row
HSlayers.select('char',ravi); await sleep(300); $('tldel').click(); await sleep(500); await redraw();
ok('deleteOneRow', !window.chars.includes(ravi) && rowsK('char')===1 && sita.lane===0);
$('tlundo').click(); await sleep(600); const ravi2=window.chars.find(c=>c.name==='Ravi'); await redraw();
ok('undoDeleteTwoRows', !!ravi2 && rowsK('char')===2);
// objects: two at different times = one row, the objects row has its own icon
window.objs.length=0; H.S.music.length=0; H.listMusic(); await redraw();
const ob1={type:'sun',x:30,y:20,s:100,layer:'back',a:0.2,b:1.2}, ob2={type:'cloud',x:60,y:20,s:100,layer:'back',a:1.5,b:2.5}; window.objs.push(ob1,ob2); await redraw();
ok('objectsOneRow', rowsK('obj')===1 && ob1.lane===ob2.lane);
// music: two pieces apart = one row, overlapping = two
const buf=await H.genTrack('happy',0); const m1={id:H.S.seq++,name:'Happy 1',buf:buf,start:0,end:2,vol:0.5,fade:false,loop:false}, m2={id:H.S.seq++,name:'Happy 2',buf:buf,start:3,end:5,vol:0.5,fade:false,loop:false};
H.S.music.push(m1,m2); H.listMusic(); HSalane.layout(104); await redraw(); HSundo.later(); await sleep(450);
ok('musicOneRow', rowsK('mus')===1 && m1.lane===0 && m2.lane===0);
m2.start=1; m2.end=3; HSalane.layout(104); H.layoutTL(); await sleep(400); o.mrows=rowsK('mus'); ok('musicOverlapTwoRows', rowsK('mus')===2 && m2.lane===1);
m2.start=3; m2.end=5; HSalane.layout(104); H.layoutTL(); await sleep(400); ok('musicBackToOne', rowsK('mus')===1);
HSundo.flush&&HSundo.flush();
// 3 · track icons at the start of the tracks
await sleep(700); const ic=k=>!!document.querySelector('#tlicons s[data-k="'+k+'"]');
o.icons=[...document.querySelectorAll('#tlicons s')].map(s=>s.getAttribute('data-k')+s.textContent).join(' ');
ok('iconsVideoMusic', ic('clip')&&ic('mus')&&document.querySelector('#tlicons s[data-k="clip"]').textContent==='🎬'&&document.querySelector('#tlicons s[data-k="mus"]').textContent==='🎵');
ok('iconsOthers', ic('char')&&ic('obj'));
const tl=$('tl'); tl.scrollLeft=200; await sleep(400); const icr=document.querySelector('#tlicons s[data-k="clip"]').getBoundingClientRect(), tlr=tl.getBoundingClientRect(); ok('iconsStayLeft', Math.abs(icr.left-tlr.left)<3); tl.scrollLeft=0;
// 4 · trim a video clip from the front and from the back (undo gives new clip objects: find it again)
vc=H.clips().find(c=>c.kind==='video');
const vi=H.clips().indexOf(vc), pps=H.pps(), tol=10/pps;
H.seek(0); await sleep(200);
const cb=()=>$('tlclips').children[H.clips().indexOf(vc)];
const sv=H.starts()[vi], ev=sv+H.cdur(vc), a0=vc.a;
await tdrag(cb().querySelector('.x-ch-l'), 1.0*pps);
const sv1=H.starts()[H.clips().indexOf(vc)], ev1=sv1+H.cdur(vc); o.videoLeft='in '+a0.toFixed(2)+'→'+vc.a.toFixed(2)+' start '+sv.toFixed(2)+'→'+sv1.toFixed(2)+' end '+ev.toFixed(2)+'→'+ev1.toFixed(2);
ok('videoLeftTrim', vc.a>a0+1-tol && vc.a<a0+1+tol && Math.abs(ev1-ev)<0.02 && sv1>sv+0.8);
const b0=vc.b; await tdrag(cb().querySelector('.x-ch-r'), -1.0*pps);
o.videoRight='out '+b0.toFixed(2)+'→'+vc.b.toFixed(2); ok('videoRightTrim', vc.b<b0-1+tol && vc.b>b0-1-tol && H.cdur(vc)>0.5);
$('tlundo').click(); await sleep(600); const vcU=H.clips().find(c=>c.kind==='video'); ok('undoVideoTrim', !!vcU && Math.abs(vcU.b-b0)<0.02);
$('tlredo').click(); await sleep(600); const vcR=H.clips().find(c=>c.kind==='video'); ok('redoVideoTrim', !!vcR && Math.abs(vcR.b-b0)>0.5);
// 5 · music: front (start later, in-point moves with it) and back
const mb=()=>[...document.querySelectorAll('#tlaudio .x-lbar--mus')].find(b=>b._it.ref.id===m1.id);
const M1=()=>H.S.music.find(m=>m.id===m1.id);
const ms0=M1().start, mo0=+M1().off||0, me0=H.mEnd(M1()); HSalane.select(M1()); await sleep(500); if(!$('tlsheet').hidden) $('tlshclose').click(); await sleep(300);
await tdrag(mb().querySelector('b.x-lh'), 0.5*pps);
o.musicLeft='start '+ms0+'→'+M1().start+' off '+mo0+'→'+(M1().off||0)+' end '+me0.toFixed(2)+'→'+H.mEnd(M1()).toFixed(2);
ok('musicLeftTrim', M1().start>ms0+0.5-tol && Math.abs((M1().off||0)-mo0-(M1().start-ms0))<0.02 && Math.abs(H.mEnd(M1())-me0)<0.02);
await tdrag(mb().querySelector('i'), -0.5*pps); o.musicRight='end '+me0.toFixed(2)+'→'+H.mEnd(M1()).toFixed(2); ok('musicRightTrim', H.mEnd(M1())<me0-0.5+tol && H.mEnd(M1())>me0-0.5-tol);
// 6 · a character: front trim keeps its steps where they were on the timeline, back trim, snap to the playhead
const S2=window.chars.find(c=>c.name==='Sita'); S2.acts=[{act:'Wave',dir:'lr',from:1,to:1.8}]; S2.b=+(S2.a+3).toFixed(2); await redraw(); HSundo.later(); await sleep(450);
const cbar=()=>[...document.querySelectorAll('#tllayers .x-lbar--char')].find(b=>b._it.ref===S2);
const ca0=S2.a, cb0=S2.b, step0=S2.a+S2.acts[0].from;
H.seek(H.S.duration); await sleep(200);
await tdrag(cbar().querySelector('b.x-lh'), 0.6*pps);
o.charLeft='a '+ca0.toFixed(2)+'→'+S2.a.toFixed(2)+' b '+cb0+'→'+S2.b+' step at '+step0.toFixed(2)+'→'+(S2.a+(S2.acts[0]||{}).from).toFixed(2);
ok('charLeftTrim', S2.a>ca0+0.6-tol && S2.a<ca0+0.6+tol && Math.abs(S2.b-cb0)<0.01 && S2.acts.length===1 && Math.abs(S2.a+S2.acts[0].from-step0)<0.02);
HSundo.flush&&HSundo.flush();
$('tlundo').click(); await sleep(600); const S3=window.chars.find(c=>c.name==='Sita'); ok('undoCharTrim', Math.abs(S3.a-ca0)<0.01 && Math.abs(S3.a+S3.acts[0].from-step0)<0.02);
$('tlredo').click(); await sleep(600); const S4=window.chars.find(c=>c.name==='Sita'); ok('redoCharTrim', Math.abs(S4.a-(ca0+(S2.a-ca0)))<0.02);
// back trim snaps to the playhead when it ends near it
const S5=window.chars.find(c=>c.name==='Sita'); S5.b=+(S5.a+6).toFixed(2); await redraw(); HSundo.later(); await sleep(450); const E5=MMPack.edges([S5]).filter(e=>Math.abs(e-H.S.time)>1e-6); let ph=null; for(let x=S5.a+1;x<S5.b-0.3;x+=0.05){ if(E5.every(e=>Math.abs(e-x)>0.35)){ ph=+x.toFixed(3); break; } } o.phSpot=ph; H.seek(ph); await sleep(250);
const cbar5=[...document.querySelectorAll('#tllayers .x-lbar--char')].find(b=>b._it.ref===S5);
await tdrag(cbar5.querySelector('i'), (ph-S5.b)*pps+5); o.snap='b '+S5.b+' playhead '+H.S.time.toFixed(3);
ok('snapToPlayhead', Math.abs(S5.b-H.S.time)<0.005);
// touch-friendly: handles on a selected bar are at least 20 px wide, clip handles 22 px
HSlayers.select('char',S5); await sleep(300); const hw=cbar5.isConnected?cbar5.querySelector('b.x-lh').getBoundingClientRect().width:([...document.querySelectorAll('#tllayers .x-lbar--char.is-sel b.x-lh')][0]||{getBoundingClientRect:()=>({width:0})}).getBoundingClientRect().width;
o.handleW=hw; ok('handleSize', hw>=19);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
try{ document.getElementById('tl').scrollIntoView({block:'center',behavior:'instant'}); }catch(e){}
return o;})()
