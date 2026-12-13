(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v104 storage: persist() asked once, storage bar + draft sizes on Drafts, low-space / QuotaExceededError warning (Telugu + English)
// with Delete selected drafts / Clear undo history / Delete saved videos & photos; a failed save keeps the previous saved copy.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t38_v104.js shot.png 844 390   (and 390 844)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
const idb=(fn)=>new Promise(r=>{const q=indexedDB.open('hark-studio',2);q.onsuccess=()=>{const d=q.result,tx=d.transaction(d.objectStoreNames.contains('project')?'project':d.objectStoreNames[0],'readwrite'),st=tx.objectStore(tx.objectStoreNames[0]);const out=fn(st);tx.oncomplete=()=>r(out&&out.result!==undefined?out.result:out);};});
const getAll=()=>new Promise(r=>{const q=indexedDB.open('hark-studio',2);q.onsuccess=()=>{const d=q.result,n=d.objectStoreNames[0]==='exports'?d.objectStoreNames[1]:d.objectStoreNames[0],tx=d.transaction(n,'readonly'),st=tx.objectStore(n),o={};const c=st.openCursor();c.onsuccess=()=>{const x=c.result;if(!x)return;o[String(x.key)]=x.value;x.continue();};tx.oncomplete=()=>r(o);};});
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
await sleep(2500);
ok('persistAskedOnce', localStorage.getItem('mmPersistAsked')==='1' || localStorage.getItem('mmPersist')==='1');
await HSdrafts.fresh(); await sleep(500);
$('tab-director').click(); await sleep(200); MMDIR.state().mode='2d';
MMDIR.setPlan(MMDIR.offline('Ravi waves.',[{name:'Ravi',type:'man',clothes:'casual'}]),'test'); await MMDIR.build(MMDIR.state().plan,'replace');
$('tab-edit').click(); const rv=chars.find(x=>x.name==='Ravi'); rv.kf={x:[[0.5,0,'io'],[1.5,10,'io']]};
document.dispatchEvent(new Event('change')); await sleep(2500);
let all=await getAll(); const pidA=Object.keys(all).filter(k=>k.startsWith('d:')).map(k=>k.slice(2)).find(id=>/Ravi/.test(all['d:'+id]));
ok('savedA', !!pidA);
// Drafts: bar + sizes
HSdrafts.open(); await sleep(1200);
ok('storageBar', !!document.querySelector('#drstore .x-drbar') && /Mini Maker uses/.test($('drstore').textContent));
o.barText=$('drstore').textContent;
const sz=document.querySelector('[data-drsz="'+pidA+'"]'); ok('draftSize', !!sz && /\d+(\.\d)? (KB|MB)/.test(sz.textContent)); o.size=sz&&sz.textContent;
ok('noWarnWhenRoomy', $('drwarn').hidden===true);
// low storage (free < 300 MB) → warning on Drafts, banner in the editor
window.__mmEstimate=()=>({usage:120*1048576, quota:400*1048576}); await MMSTO.check(); await sleep(200);
ok('warnLow', !$('drwarn').hidden && /Phone storage takkuva undi/.test($('drwarn').textContent) && /low/.test($('drwarn').textContent));
ok('warnButtons', !!$('drwdel') && !!$('drwundo') && !!$('drwcache'));
const wb=$('drwarn').getBoundingClientRect(); ok('warnOnScreen', Math.max(wb.width,wb.height)>150 && wb.top>=-1 && wb.bottom<=innerHeight+1 && wb.left>=-1 && wb.right<=innerWidth+1);
HSdrafts.close(); await sleep(300); await MMSTO.check(); await sleep(100);
ok('bannerInEditor', !!$('mmlow') && !$('mmlow').hidden && /takkuva/.test($('mmlow').textContent));
window.__mmEstimate=()=>({usage:120*1048576, quota:4000*1048576}); await MMSTO.check(); ok('bannerGoesAway', $('mmlow').hidden===true);
// percentage rule: 10% free of a big quota is low too
window.__mmEstimate=()=>({usage:9000*1048576, quota:10000*1048576}); const s1=await MMSTO.check(); ok('lowByPercent', s1.low===true);
window.__mmEstimate=()=>({usage:120*1048576, quota:4000*1048576}); await MMSTO.check();
// a save that does not fit: the previous copy stays, the warning shows
const before=(await getAll())['d:'+pidA];
const P=IDBObjectStore.prototype.put; IDBObjectStore.prototype.put=function(v,k){ if(typeof k==='string'&&(k.startsWith('d:')||k==='snapshot')) throw new DOMException('The quota has been exceeded.','QuotaExceededError'); return P.apply(this,arguments); };
rv.kf.x[1][1]=42; document.dispatchEvent(new Event('change')); await sleep(2600);
const after=(await getAll())['d:'+pidA];
ok('previousCopyKept', before===after && JSON.parse(after).chars[0].kf.x[1][1]===10);
ok('quotaWarning', !!$('mmlow') && !$('mmlow').hidden && /didn't fit/.test($('mmlow').textContent) && MMSTO.state().quotaErr===true);
IDBObjectStore.prototype.put=P;
document.dispatchEvent(new Event('change')); await sleep(2600);
const fixed=(await getAll())['d:'+pidA]; ok('nextSaveWorks', JSON.parse(fixed).chars[0].kf.x[1][1]===42 && MMSTO.state().quotaErr===false);
ok('bannerClearedAfterSave', $('mmlow').hidden===true);
// a second draft, then delete the first one by ticking it
await HSdrafts.fresh(); await sleep(500);
$('tab-director').click(); await sleep(200); MMDIR.setPlan(MMDIR.offline('Sita smiles.',[{name:'Sita',type:'woman',clothes:'casual'}]),'test'); await MMDIR.build(MMDIR.state().plan,'replace');
document.dispatchEvent(new Event('change')); await sleep(2500);
// a stray imported video blob + a thumbnail, for the cache button
await idb(st=>st.put(new Blob([new Uint8Array(300000)],{type:'video/mp4'}),'m:zzold'));
window.__mmEstimate=()=>({usage:120*1048576, quota:400*1048576});
HSdrafts.open(); await sleep(1200);
const cb=document.querySelector('[data-drsel="'+pidA+'"]'); ok('selectBox', !!cb);
cb.click(); await sleep(100); $('drwdel').click(); await sleep(1500);
all=await getAll(); ok('deletedSelected', !all['d:'+pidA] && !all['i:'+pidA] && Object.keys(all).some(k=>k.startsWith('d:')));
ok('gridUpdated', !document.querySelector('#drgrid li[data-did="'+pidA+'"]'));
ok('currentNotSelectable', !document.querySelector('#drgrid li.is-cur [data-drsel]'));
// clear undo
rv.kf=null; chars[0].x=0.3; document.dispatchEvent(new Event('pointerup')); await sleep(1200); HSundo.flush&&HSundo.flush();
$('drwundo').click(); await sleep(300); ok('undoCleared', HSundo.size()<=1 && chars.length===1);
$('drwcache').click(); await sleep(1200);
all=await getAll(); ok('cacheCleared', !all['m:zzold'] && Object.keys(all).filter(k=>k.startsWith('i:')).every(k=>!JSON.parse(all[k]).thumb));
ok('currentDraftKept', chars.length===1 && chars[0].name==='Sita');
window.__mmEstimate=null; await MMSTO.check();
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
