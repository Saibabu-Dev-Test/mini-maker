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
// turned: a phone held upright draws the sheet turned with the app
if(innerWidth>innerHeight && window.__vp){ await __vp(412,915); await sleep(900); MMTakes.open(); await sleep(400);
  const r=$('mmtakes').querySelector('.x-scsheet__box').getBoundingClientRect(); o.turnedBox=[r.left,r.top,r.right,r.bottom].map(Math.round);
  ok('turnedSheet', document.body.classList.contains('x-rot') && getComputedStyle($('mmtakes')).transform!=='none' && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 && r.width>100);
  MMTakes.close(); await __vp(915,412); await sleep(600); }
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
