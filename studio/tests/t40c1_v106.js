(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v106 · part C step 1 of 2: a photo character (real models) in a close shot, saved by autosave; run2.py reloads, then t40c2
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run2.py index.html shot 412 915 studio/tests/t40c1_v106.js studio/tests/t40c2_v106.js
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
try{
MMScript.state().voice=false; await HSdrafts.fresh(); await sleep(400);
const pb=await (await fetch('studio/tests/assets/person.jpg')).blob(); const R=await MMFACE.fromPhoto(new File([pb],'person.jpg',{type:'image/jpeg'}));
const c=MMFACE.addToScene('Ravi',R.look,0); MMFACE.saveCast('Ravi',R.look); c.shot='close'; c.b=2; HS.clips()[0].b=2; HS.recompute(); HS.S.v3.on=false;
ok('made', !!c.o.face); localStorage.setItem('__t40face', c.o.face.id);
document.dispatchEvent(new Event('change')); await sleep(3000);
const all=await new Promise(r=>{const q=indexedDB.open('hark-studio',2);q.onsuccess=()=>{const tx=q.result.transaction(q.result.objectStoreNames[0],'readonly');const g=tx.objectStore(q.result.objectStoreNames[0]).get('snapshot');g.onsuccess=()=>r(g.result);};});
const d=JSON.parse(all); ok('savedWithFace', d.chars.some(x=>x.name==='Ravi'&&x.o.face&&x.o.face.id===c.o.face.id&&/^data:image/.test(x.o.face.img)));
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
