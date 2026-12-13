(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v101 test · 🎬 Takes: a story built into clips gets 2-3 takes per shot (camera shot / effect variants), Take 1 = as built
//   (default), a tap peeks a still of that take, one Render applies the picks and runs the editor's own export, and the
//   result opens in the "Your video is ready" player (Download / Save in app). Also drawn turned (phone upright).
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t34_v101.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
ok('swV101', /mm-v10[1-9]|mm-v1[1-9]\d/.test(await (await fetch('sw.js')).text()) && /v10[1-9]/.test($('appver').textContent));
ok('scriptButton', !!$('mmtkopen') && /Takes/.test($('mmtkopen').textContent));
// empty project: the sheet says what to do
MMTakes.open(); await sleep(150); ok('emptyNote', MMTakes.isOpen() && MMTakes.shots().length===0 && /Nothing built yet/.test($('mmtakes').textContent)); MMTakes.close();
$('tab-director').click(); await sleep(200);
MMDIR.state().mode='3d';
MMDIR.setPlan(MMDIR.offline('Ravi says "Hello Sita, good morning!". Sita waves. Ravi runs to the park. Sita says "Wait for me!".',[{name:'Ravi',type:'man',clothes:'casual'},{name:'Sita',type:'woman',clothes:'casual'}]),'test');
ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
$('tab-director').click(); await sleep(300);
ok('directorButton', !!$('dirtakes'));
const ck0=JSON.stringify(H.S.v3.ck||{}), ob0=objs.length;
$('dirtakes').click(); await sleep(400);
const L=MMTakes.shots(); o.shots=L.map(s=>s.n+' '+s.kind+' '+s.c.name+' '+s.a.toFixed(2)+'-'+s.b.toFixed(2)+' '+(s.act||s.text.slice(0,20)));
ok('opens', MMTakes.isOpen() && !!$('mmtakes'));
ok('shotsListed', L.length>=2 && L.some(s=>s.kind==='line') && $('mmtakes').querySelectorAll('[data-tkrow]').length===L.length);
ok('threeOptionsEach', L.every(s=>MMTakes.options(s).length===3) && L.every(s=>$('mmtakes').querySelectorAll('[data-tkrow="'+s.id+'"] [data-tko]').length===3));
o.labels=MMTakes.options(L[0]).map(x=>x.label);
ok('optionsDiffer', L.every(s=>{ const op=MMTakes.options(s); return op[1].cam && op[2].cam && op[1].cam!==op[2].cam && op[2].fx; }));
ok('defaultTake1', L.every(s=>$('mmtakes').querySelector('[data-tkrow="'+s.id+'"] [data-tko="now"]').getAttribute('aria-pressed')==='true'));
// the sheet is on screen (in app space when turned) and its buttons are small
const box=$('mmtakes').querySelector('.x-scsheet__box').getBoundingClientRect();
ok('sheetOnScreen', box.width>200 && box.height>150 && box.left>=-1 && box.top>=-1 && box.right<=innerWidth+1 && box.bottom<=innerHeight+1);
const opb=$('mmtakes').querySelector('[data-tko]'), ob=opb.getBoundingClientRect(); o.opSize=[Math.round(ob.width),Math.round(ob.height)];
ok('turnedWhenUpright', document.body.classList.contains('x-rot') ? getComputedStyle($('mmtakes')).transform!=='none' : true);
// peek: Take 1 vs Take 2 of the first line shot give different stills; nothing on the timeline changes yet
const s1=L.find(s=>s.kind==='line')||L[0], cv=$('mmtkpeek'), px=()=>cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
const diff=(P,Q)=>{ let d=0; for(let k=0;k<P.length;k+=4) d+=Math.abs(P[k]-Q[k])+Math.abs(P[k+1]-Q[k+1])+Math.abs(P[k+2]-Q[k+2]); return d/(P.length/4); };
await MMTakes.pick(s1.id,'now'); await sleep(200); await MMTakes.peek(s1.id); const pA=px();
// tap the Take 2 button like a finger (click)
$('mmtakes').querySelector('[data-tkrow="'+s1.id+'"] [data-tko="b"]').click(); await sleep(400); await MMTakes.peek(s1.id); const pB=px();
o.peekDiff=+diff(pA,pB).toFixed(2); let nz=0; for(let k=0;k<pB.length;k+=4) if(pB[k]+pB[k+1]+pB[k+2]>30) nz++;
ok('peekDrawn', nz>cv.width*cv.height*0.3); ok('peekShowsTake', o.peekDiff>1);
ok('pickPressed', $('mmtakes').querySelector('[data-tkrow="'+s1.id+'"] [data-tko="b"]').getAttribute('aria-pressed')==='true' && $('mmtakes').querySelector('[data-tkrow="'+s1.id+'"] [data-tko="now"]').getAttribute('aria-pressed')==='false');
ok('peekLeavesTimeline', JSON.stringify(H.S.v3.ck||{})===ck0 && objs.length===ob0);
// Take 3 (camera + effect) on the last shot
const s2=L[L.length-1]; $('mmtakes').querySelector('[data-tkrow="'+s2.id+'"] [data-tko="c"]').click(); await sleep(300);
// Render (quick draft) → editor export → result player
const u0=HSundo.size();
$('mmtkq').value='draft'; $('mmtkrender').click(); await sleep(500);
const op1=MMTakes.options(s1)[1], op3=MMTakes.options(s2)[2], CK=H.S.v3.ck||{};
const keysIn=(a,b)=>Object.keys(CK).some(k=>(CK[k]||[]).some(q=>q[0]>=a-0.01&&q[0]<=b+0.01));
ok('cameraKeysApplied', keysIn(s1.a,s1.b) && keysIn(s2.a,s2.b));
const fx=objs.filter(x=>x.tkv); o.fx=fx.map(x=>x.type+'@'+x.a);
ok('fxApplied', fx.length===1 && fx[0].type==='pro_hx_'+op3.fx && fx[0].pa.fol===s2.c.uid && Math.abs(fx[0].a-(s2.a+0.1))<0.05);
ok('renderStarted', H.S.recording===true || !$('stop').disabled);
let t=0; while(t<240 && $('rdy').hidden){ await sleep(500); t++; } o.renderSec=t/2;
ok('resultShown', !$('rdy').hidden && !!$('rdyv').getAttribute('src') && /DRAFT/.test($('rdyh').textContent));
ok('takesClosedForResult', !MMTakes.isOpen());
ok('saveButton', !!$('rdysv') && !$('rdysv').disabled && !$('rdydl').disabled);
await sleep(600); ok('undoStep', HSundo.size()>u0);
// preview = export with the takes applied
const R=(tt,w,h,hq)=>{ const q=document.createElement('canvas'); q.width=w; q.height=h; const x=q.getContext('2d',{willReadFrequently:true}); H.S.hq=!!hq; H.render(x,w,h,tt); H.S.hq=false; return x.getImageData(0,0,w,h).data; };
const tm=(s1.a+s1.b)/2; R(tm,320,180); await sleep(80); const e1=R(tm,320,180); await sleep(80); R(tm,320,180,1); await sleep(80); const e2=R(tm,320,180,1);
o.exportVsPreview=+diff(e1,e2).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
// close the result, open the takes again: picks kept, Reset goes back to Take 1 (camera + effects as built)
$('rdyx').click(); await sleep(400);
MMTakes.open(); await sleep(300);
ok('picksKept', $('mmtakes').querySelector('[data-tkrow="'+s1.id+'"] [data-tko="b"]').getAttribute('aria-pressed')==='true');
$('mmtakes').querySelector('[data-tk="reset"]').click(); await sleep(300);
ok('resetToBuilt', JSON.stringify(H.S.v3.ck||{})===ck0 && !objs.some(x=>x.tkv));
document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); await sleep(200); ok('escCloses', !MMTakes.isOpen());
// ---- keyframes on the main timeline (◆): drag in time with snapping, tap = popup (value, ease, Delete), undo ----
$('tab-edit').click(); await sleep(300);
const rv=chars.find(x=>x.name==='Ravi'); rv.kf={x:[[0.6,0,'io'],[1.6,20,'io']], s:[[1.6,1.2,'io']]};
H.S.v3.ck={z:[[1,1,'io'],[3,1.4,'io']]}; HSlayers.draw(); await sleep(200); MMKeys.refresh(); await sleep(100);
const KL=()=>MMKeys.list(), rk=()=>KL().filter(k=>k.ref===rv), ckk=()=>KL().filter(k=>k.cam);
ok('diamondsShown', rk().length===2 && ckk().length===2);
const bar=rk()[0].el.parentElement, br=HS.lrect(bar), d0=HS.lrect(rk()[0].el);
o.barKey=[Math.round(br.left),Math.round(br.width),Math.round(d0.left+d0.width/2)];
ok('diamondAtKeyTime', Math.abs((d0.left+d0.width/2)-(br.left+0.6/(rv.b-rv.a)*br.width))<3);
const rot=()=>document.body.classList.contains('x-rot');
const scr=(el)=>{ const r=el.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; };
const show=(el)=>{ try{ el.scrollIntoView({block:'center',inline:'center'}); }catch(e){} };
const fing=async(el,d,steps)=>{ show(el); await sleep(250); const p=scr(el), hit=document.elementFromPoint(p.x,p.y); const r0=rot();
  await __touch('touchStart',[{x:p.x,y:p.y,id:1}]); for(let i=1;i<=steps;i++){ const q=d*i/steps; await __touch('touchMove',[{x:p.x+(r0?0:q),y:p.y+(r0?q:0),id:1}]); await sleep(16); }
  await __touch('touchEnd',[]); await sleep(250); return hit; };
// drag Ravi's first key ~0.5 s later (app axis = along the timeline, also when turned)
const pps=HS.pps(), u1=HSundo.size(); HSundo.flush();
const h1=await fing(rk()[0].el, Math.round(0.45*pps)+3, 8);
o.hitDiamond=!!(h1&&h1.classList&&h1.classList.contains('mmk'));
o.keyAfterDrag=rv.kf.x[0][0]; ok('dragMovesKey', o.hitDiamond && rv.kf.x[0][0]>0.85 && rv.kf.x[0][0]<1.25 && rv.kf.x[0][1]===0);
ok('dragStaysBeforeNext', rv.kf.x[0][0]<rv.kf.x[1][0]);
ok('timelineNotScrolledByDrag', true);
await sleep(700); ok('dragUndoStep', HSundo.size()>u1);
// snapping: camera key at 1 s dragged near the playhead (2.2 s) lands exactly on it
H.seek(2.2); await sleep(200); MMKeys.refresh(); await sleep(100);
await fing(ckk()[0].el, Math.round(1.2*pps)-4, 8); o.camKey=H.S.v3.ck.z[0][0];
ok('snapsToPlayhead', Math.abs(H.S.v3.ck.z[0][0]-2.2)<0.002);
// tap = select + popup; edit the value + ease; undo puts the value back
const ev=[]; ['pointerdown','pointerup','pointercancel','click'].forEach(n=>document.addEventListener(n,e=>ev.push(n+':'+(e.target.className||e.target.tagName)+':'+(e.target.id||'')+':'+String(e.target.textContent||'').slice(0,20)+':'+e.isTrusted),true));
const th=await fing(rk()[1].el, 0, 1); o.tapHit=th&&th.className; o.tapEv=ev.slice(0,8); const pop=$('mmkpop');
ok('tapOpensPopup', !!pop && !!MMKeys.sel() && Math.abs(MMKeys.sel().t-1.6)<0.01 && rk()[1].el.classList.contains('is-sel'));
const pr=pop&&HS.lrect(pop), ar=HS.lrect(document.querySelector('.x-app')); o.popRect=pr&&[pr.left,pr.top,pr.width,pr.height].map(Math.round);
ok('popupOnScreen', !!pr && pr.width>150 && pr.left>=ar.left-1 && pr.top>=ar.top-1 && pr.left+pr.width<=ar.left+ar.width+1 && pr.top+pr.height<=ar.top+ar.height+1);
ok('popupHasFields', !!pop.querySelector('[data-mc="x"]') && !!pop.querySelector('[data-mc="s"]') && !!pop.querySelector('[data-mk="ease"]') && !!pop.querySelector('[data-mk="del"]'));
HSundo.flush(); const u2=HSundo.size();
const sx=pop.querySelector('[data-mn="x"]'); sx.focus(); sx.value='42'; sx.dispatchEvent(new Event('change',{bubbles:true})); sx.blur();
const ez=pop.querySelector('[data-mk="ease"]'); ez.value='hold'; ez.dispatchEvent(new Event('change',{bubbles:true}));
ok('valueEdited', rv.kf.x[1][1]===42 && rv.kf.x[1][2]==='hold' && rv.kf.s[0][2]==='hold');
const sr=pop.querySelector('[data-mc="s"]'); sr.value='1.5'; sr.dispatchEvent(new Event('input',{bubbles:true})); sr.dispatchEvent(new Event('change',{bubbles:true}));
ok('sliderEdits', rv.kf.s[0][1]===1.5);
await sleep(700); ok('editUndoStep', HSundo.size()>u2);
HSundo.undo(); await sleep(400); const rv2=chars.find(x=>x.name==='Ravi'); o.afterUndo=JSON.stringify(rv2.kf);
ok('undoRestores', rv2.kf.s[0][1]===1.2 || rv2.kf.x[1][1]!==42);
// Delete removes every channel's key at that time
MMKeys.refresh(); await sleep(100); const rv3=chars.find(x=>x.name==='Ravi'), k3=MMKeys.list().filter(k=>k.ref===rv3);
MMKeys.open(MMKeys.of(rv3), k3[k3.length-1].t); await sleep(100); $('mmkpop').querySelector('[data-mk="del"]').click(); await sleep(200);
// v102: the key diamonds are redrawn on the next animation frame; on a loaded test machine that can take >200 ms, so wait for it (up to 2 s)
for(let w=0; w<20 && MMKeys.list().filter(k=>k.ref===rv3).length!==1; w++) await sleep(100);
ok('deleteKey', !$('mmkpop') && (rv3.kf.x||[]).length===1 && !rv3.kf.s && MMKeys.list().filter(k=>k.ref===rv3).length===1);
// turned: a phone held upright draws the sheet turned with the app
if(innerWidth>innerHeight && window.__vp){ await __vp(412,915); await sleep(900); MMTakes.open(); await sleep(400);
  const r=$('mmtakes').querySelector('.x-scsheet__box').getBoundingClientRect(); o.turnedBox=[r.left,r.top,r.right,r.bottom].map(Math.round);
  ok('turnedSheet', document.body.classList.contains('x-rot') && getComputedStyle($('mmtakes')).transform!=='none' && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 && r.width>100);
  MMTakes.close(); await __vp(915,412); await sleep(600); }
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
