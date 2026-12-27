(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v129 · owner 2026-12-26: "MediaPipe latest test (fallback to 0.10.21)". Latest 1.5.0 is an OPTION (Project → 🧠 Body reader),
// default stays 0.10.21. Checks: default = Standard, the Project row exists, Standard loads + reads a frame; Latest loads
// 1.5.0 (jsDelivr) + reads a frame; a broken Latest falls back to 0.10.21; Lite mode / no choice never tries Latest.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t70_mediapipe.js shot.png 915 412
//  (run.py keeps Lite OFF for t70; no internet in headless Chromium: MM_MP_LATEST=http://localhost:8766/studio/tests/_mp150/ = local copy of 1.5.0)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id);
const read=async X=>{ const MU=await X.model('pose_landmarker_lite.task'); const lm=await X.V.PoseLandmarker.createFromOptions(X.fs,{baseOptions:{modelAssetPath:MU,delegate:'CPU'},runningMode:'IMAGE',numPoses:1});
  const c=document.createElement('canvas'); c.width=256; c.height=256; const g=c.getContext('2d'); g.fillStyle='#888'; g.fillRect(0,0,256,256); const r=lm.detect(c); lm.close(); return !!r&&Array.isArray(r.landmarks); };
try{
await sleep(1200);
ok('api', !!(window.MMMP&&MMMP.setPref&&MMMP.LATEST==='1.5.0'&&MMMP.VER==='0.10.21'));
localStorage.removeItem('mm-v129-mp'); MMMP.reset();
ok('defaultStd', MMMP.pref()==='std');
try{ MM125.setGroup('project'); }catch(e){} await sleep(500); try{ MM129.setMode(MM129.state().mode); }catch(e){}
const sel=$('mm129mpsel'); ok('row', !!sel && sel.options.length===2 && sel.value==='std'); o.rowText=$('mm129mpst')&&$('mm129mpst').textContent;
o.simd=MMMP.simd();
let t=performance.now(), X=await MMMP.vision(); o.stdMs=Math.round(performance.now()-t);
ok('stdVer', X.ver==='0.10.21' && MMMP.stat.ver==='0.10.21' && MMMP.stat.fallback==='');
ok('stdReads', await read(X));
// Latest chosen in the select
sel.value='latest'; sel.dispatchEvent(new Event('change',{bubbles:true})); await sleep(200);
ok('prefSaved', localStorage.getItem('mm-v129-mp')==='latest' && MMMP.pref()==='latest');
t=performance.now(); X=await MMMP.vision(); o.latestMs=Math.round(performance.now()-t); o.latestVer=X.ver; o.latestFallback=MMMP.stat.fallback; o.tries=MMMP.stat.tries.slice(-4);
ok('latestVer', o.simd ? X.ver==='1.5.0' : X.ver==='0.10.21');
ok('latestReads', await read(X));
// broken latest → falls back to 0.10.21
window.__mmMpLatest='http://localhost:9/nope/'; MMMP.reset();
X=await MMMP.vision(); ok('fallbackVer', X.ver==='0.10.21' && /latest failed/.test(MMMP.stat.fallback)); o.fbWhy=MMMP.stat.fallback;
ok('fallbackReads', await read(X)); delete window.__mmMpLatest;
// Lite mode: never tries latest
window.MM_LITE=true; MMMP.reset(); X=await MMMP.vision(); ok('liteStd', X.ver==='0.10.21' && /Lite/.test(MMMP.stat.fallback)); window.MM_LITE=false;
try{ MM129.setMode(MM129.state().mode); }catch(e){}
MMMP.setPref('std'); ok('backStd', MMMP.pref()==='std');
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.PASS=fails.length===0; return o;})()
