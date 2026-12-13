(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v104 draft keyframes, step 2: after a reload the draft continues; then a fresh project, and the draft opened from Drafts
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
try{
const H=HS, $=id=>document.getElementById(id);
for(let i=0;i<60 && !(chars.length);i++) await sleep(250);
await sleep(1500);
const chk=(tag)=>{ const rv=chars.find(x=>x.name==='Ravi'), fx=objs.find(x=>x.type==='pro_hx_shock'), cl=H.clips()[0], m=H.S.music[0];
  o[tag]={rvkf:rv&&JSON.stringify(rv.kf), ck:JSON.stringify(H.S.v3&&H.S.v3.ck), fxkf:fx&&JSON.stringify(fx.kf), clip:cl&&[cl.op,cl.cbr,cl.vol], music:m&&[m.start,m.end,m.vol,m.off,m.mute,m.lane], undo:HSundo.size()};
  return rv&&rv.kf&&rv.kf.x&&rv.kf.x.length===2&&H.S.v3.ck.z&&H.S.v3.ck.z.length===2&&fx&&fx.kf&&fx.kf.o.length===2&&cl&&cl.op===0.8&&cl.cbr===1.2&&cl.vol===0.5; };
ok('continued', chk('afterReload'));
$('tab-edit').click(); let w0=0; while(w0<25 && MMKeys.list().length<6){ await sleep(200); w0++; } o.waitDiamonds=w0*0.2;
let L=MMKeys.list(); o.diamonds1={rv:L.filter(k=>k.ref&&k.ref.name==='Ravi').length, fx:L.filter(k=>k.ref&&k.ref.type==='pro_hx_shock').length, cam:L.filter(k=>k.cam).length};
ok('diamondsAfterReload', o.diamonds1.rv===2&&o.diamonds1.fx===2&&o.diamonds1.cam===2);
// a new project, then open the old draft from the Drafts screen
const pid=localStorage.getItem('__t37pid');
await HSdrafts.fresh(); await sleep(800); ok('freshEmpty', chars.length===0);
HSdrafts.open(); await sleep(800);
const li=document.querySelector('#drgrid li[data-did="'+pid+'"], #drlist li[data-did="'+pid+'"]'); ok('draftListed', !!li);
li.querySelector('[data-dr="open"]').click();
for(let i=0;i<40 && !chars.length;i++) await sleep(250); await sleep(2500);
ok('opened', chk('afterOpen'));
ok('undoClean', HSundo.size()<=1);
$('tab-edit').click(); await sleep(300); HSlayers.draw(); await sleep(300);
L=MMKeys.list(); o.diamonds2={rv:L.filter(k=>k.ref&&k.ref.name==='Ravi').length, fx:L.filter(k=>k.ref&&k.ref.type==='pro_hx_shock').length, cam:L.filter(k=>k.cam).length, onScreen:L.filter(k=>{const r=k.el.getBoundingClientRect(); return r.width>0;}).length};
ok('diamondsAfterOpen', o.diamonds2.rv===2&&o.diamonds2.fx===2&&o.diamonds2.cam===2);
// edit a key: tap the 2nd Ravi diamond, change Move X, then undo/redo
const rk=L.filter(k=>k.ref&&k.ref.name==='Ravi')[1]; const T=MMKeys.of(rk.ref); MMKeys.open(T,rk.t); await sleep(100);
const u0=HSundo.size(); const inp=document.querySelector('#mmkpop [data-mn="x"]'); inp.value='35'; inp.dispatchEvent(new Event('change',{bubbles:true})); await sleep(800); HSundo.flush&&HSundo.flush();
const rv=chars.find(x=>x.name==='Ravi'); ok('editKey', rv.kf.x[1][1]===35); ok('editUndoable', HSundo.size()>u0);
HSundo.undo(); await sleep(400); const rv2=chars.find(x=>x.name==='Ravi'); ok('undoRestores', rv2.kf.x[1][1]===20); HSundo.redo(); await sleep(400); ok('redo', chars.find(x=>x.name==='Ravi').kf.x[1][1]===35);
MMKeys.close();
// the timeline rebuilds its bars (same count): the diamonds come back by themselves
Array.prototype.forEach.call(document.querySelectorAll('#tllayers .mmk'),x=>x.remove()); const lb=document.querySelector('#tllayers .x-lbar'); if(lb){ const cp=lb.cloneNode(true); cp._it=lb._it; lb.replaceWith(cp); }
await sleep(1200); ok('diamondsComeBack', MMKeys.list().filter(k=>k.ref&&k.ref.name==='Ravi').length===2);
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
