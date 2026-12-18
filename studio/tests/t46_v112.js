(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v112 · owner's phone 2026-12-15 22:38 + 22:44 (after Reload, on v111): Video → Animation → "Couldn't load the pose reader:
// Cannot read properties of undefined (reading 'forVisionTasks')". GitHub Pages served lib/mediapipe/vision_bundle.mjs (and
// other files) as an EMPTY 200 (Content-Length 0) and the v111 service worker kept it. Checks, through srv.py's /__ctl:
//  A upgrade: an old mm-v111 cache with an empty bundle + an empty entry in the MediaPipe cache → a new release of the
//    worker deletes mm-v111, keeps mm-mp-*; the empty entry is dropped, never served
//  B the server answers EMPTY for the bundle, the SIMD wasm and face_landmarker.task (every query, like Pages) → the REAL
//    Video → Animation (person.webm through the sheet) still works: bundle + wasm from the jsDelivr stand-in (/__cdn/),
//    face model from the Google stand-in (/__gm/); no empty answer is ever cached
//  C empty only for the plain URL → the fresh network copy (?mmfresh) is used; D server fine → local; E every source
//    empty → clear error; F `V.default` exports accepted; G reader fails → ⚠ + ↻ Retry, Retry works; H a new version is
//    waiting → tapping Video → Animation saves + reloads first (no file picker on old + new files)
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t46_v112.js shot.png 915 412   (and 412 915)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
const $=id=>document.getElementById(id);
const ctl=q=>fetch('/__ctl?'+q+'&_='+Math.random(),{cache:'no-store'}).then(r=>r.text());
const BUN='lib/mediapipe/vision_bundle.mjs', WS='lib/mediapipe/wasm/vision_wasm_internal.wasm', FACE='lib/mediapipe/face_landmarker.task';
const mpCache=async()=>{ const ks=await caches.keys(); const out=[]; for(const k of ks){ const c=await caches.open(k); for(const r of await c.keys()){ if(/lib\/mediapipe\//.test(r.url)){ const h=await c.match(r); const b=await h.blob(); out.push({cache:k, f:new URL(r.url).pathname.replace(/^.*mediapipe\//,''), size:b.size}); } } } return out; };
const frame=async()=>{ const f=document.createElement('iframe'); f.style.cssText='position:fixed;left:-9999px;width:10px;height:10px'; f.src='studio/tests/assets/mp_probe.html?'+Math.random(); document.body.appendChild(f); for(let i=0;i<80 && !(f.contentWindow&&f.contentWindow.probe);i++) await sleep(100); return f; };
try{
await ctl('empty=&q=1&swtag=');
for(let i=0;i<60 && !navigator.serviceWorker.controller;i++) await sleep(250);
ok('swControls', !!navigator.serviceWorker.controller);
ok('appV112', /v11[2-9]/.test(($('appver')||{}).textContent||'')); // v113: ≥ v112 on purpose
ok('swV112', await fetch('sw.js').then(r=>r.text()).then(t=>/const C='mm-v11[2-9]'/.test(t) && /mm-mp-0\.10\.21/.test(t)));
ok('loaderShared', !!window.MMMP && typeof MMMP.vision==='function' && document.querySelectorAll('script[src*="mpload.js"]').length===1);

// ---- A: upgrade from a poisoned v111 state
const reg=await navigator.serviceWorker.getRegistration();
const emptyR=t=>new Response('',{headers:{'content-type':t,'content-length':'0'}});
await (await caches.open('mm-v111')).put(new URL(BUN,location.href).href, emptyR('text/javascript'));
await (await caches.open('mm-v111')).put(new URL('script.js',location.href).href, emptyR('text/javascript'));
await (await caches.open('mm-mp-0.10.21')).put(new URL(BUN,location.href).href, emptyR('text/javascript'));
o.before=await caches.keys();
const CUR=(await fetch('sw.js').then(r=>r.text())).match(/const C='(mm-v\d+)'/)[1];
window.__mmStay=1; await ctl('swtag=u'); // the next "release" of the worker (cache name mm-u-v112)
await reg.update(); for(let i=0;i<120 && (await caches.keys()).includes('mm-v111');i++) await sleep(250);
o.after=await caches.keys();
ok('upgradeDropsOldCache', !o.after.includes('mm-v111') && !o.after.includes(CUR) && o.after.includes('mm-u-'+CUR.slice(3)) && o.after.includes('mm-mp-0.10.21'));
const sb=await fetch(BUN).then(r=>r.text()); o.bundleViaSw=sb.length;
ok('emptyCachedEntryNotServed', sb.length>100000 && /FilesetResolver/.test(sb));
for(let i=0;i<40 && !(await mpCache()).some(x=>x.f==='vision_bundle.mjs'&&x.size>100000);i++) await sleep(100);
ok('mpCacheRepaired', (await mpCache()).filter(x=>x.f==='vision_bundle.mjs').every(x=>x.size>100000));
await ctl('swtag=');
const upd=$('mmupd'); if(upd) upd.remove(); if(window.MMupd) MMupd.changed=0;

// ---- B: the server gives EMPTY files (like Pages) → the real Video → Animation still works through the fallbacks
for(const n of await caches.keys()){ if(/^mm-mp/.test(n)) await caches.delete(n); } // first use on this phone
await ctl('empty='+[BUN,WS,FACE].join(',')+'&q=1');
window.__mmMpCdn=new URL('__cdn/',location.href).href; window.__mmMpModels=new URL('__gm/',location.href).href;
ok('serverReallyEmpty', (await fetch(BUN+'?x=1',{cache:'no-store'}).then(r=>r.text())).length===0);
MMMP.reset(); try{ MMV2A.release(); }catch(e){}
await HSdrafts.fresh(); await sleep(400); window.__v2aFps=15; window.__v2aMax=4;
const vb=await (await fetch('studio/tests/assets/person.webm')).blob(), vf=new File([vb],'person.webm',{type:'video/webm'});
const n0=chars.length; MMV2A.open(vf); let t0=performance.now();
for(let i=0;i<480 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.B={secs:+((performance.now()-t0)/1000).toFixed(1), status:($('v2ast')||{}).textContent, stat:JSON.parse(JSON.stringify(MMMP.stat)), chars:chars.length-n0};
ok('B_conversionWorks', /^Done · 1 person/.test(o.B.status) && o.B.chars>=1);
ok('B_bundleFromCdn', o.B.stat.bundle==='cdn' && o.B.stat.wasm==='cdn' && o.B.stat.models['pose_landmarker_lite.task']==='local');
ok('B_faceModelFallback', o.B.stat.models['face_landmarker.task']==='cdn');
ok('B_triedFreshFirst', o.B.stat.tries.some(t=>/no exports .*mmfresh/.test(t)));
o.B.cache=await mpCache();
ok('B_noEmptyCached', o.B.cache.every(x=>x.size>0) && !o.B.cache.some(x=>x.f==='vision_bundle.mjs'||x.f==='face_landmarker.task'));
try{ $('v2ax').click(); }catch(e){} await sleep(300);

// ---- C: plain URL empty, fresh network copy fine → 'network'
await ctl('empty='+BUN+'&q=0'); for(const n of await caches.keys()){ if(/^mm-mp/.test(n)) await caches.delete(n); }
let f=await frame(); o.C=await f.contentWindow.probe({cdn:'/__nope/'}); f.remove();
ok('C_freshNetworkCopy', o.C.ok && o.C.stat.bundle==='network' && o.C.people===1);
// ---- D: all fine → local
await ctl('empty=&q=1'); f=await frame(); o.D=await f.contentWindow.probe(); f.remove();
ok('D_local', o.D.ok && o.D.stat.bundle==='local' && o.D.stat.wasm==='local' && o.D.people===1);
// ---- E: every source empty → clear error (no TypeError)
await ctl('empty='+[BUN,'__cdn/vision_bundle.mjs'].join(',')+'&q=1'); for(const n of await caches.keys()){ if(/^mm-mp/.test(n)) await caches.delete(n); }
// v119: the jsDelivr stand-in /__cdn/ is SAME-origin here, so the app-shell worker may have kept B's good copy (cache-first:
// whether it did depends on install timing; the real CDN is another site and never goes through the worker): drop it
for(const n of await caches.keys()){ const c=await caches.open(n); for(const r of await c.keys()) if(/\/__cdn\//.test(r.url)) await c.delete(r); }
f=await frame(); o.E=await f.contentWindow.probe({cdn:new URL('__cdn/',location.href).href}); f.remove();
ok('E_clearError', !o.E.ok && /did not download.*Retry/.test(o.E.err) && !/forVisionTasks/.test(o.E.err));
await ctl('empty=&q=1');
// ---- F: exports under `default`
const realV=await MMMP.vision().then(X=>X.V);
ok('F_defaultExports', MMMP.norm({default:realV})===realV && MMMP.norm(realV)===realV && MMMP.norm({})===null && MMMP.norm(null)===null);
// ---- G: the reader fails → ⚠ + Retry → works
try{ MMV2A.release(); }catch(e){} MMMP.reset();
const real=MMMP.vision; let failN=1; MMMP.vision=function(){ if(failN-->0) return Promise.reject(new Error('the reader files did not download (vision_bundle) · check the internet and tap Retry')); return real(); };
MMV2A.open(vf);
for(let i=0;i<120 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.G={status:($('v2ast')||{}).textContent, retry:!!$('v2aretry')};
ok('G_errorAndRetry', /⚠ Couldn't load the pose reader: the reader files did not download/.test(o.G.status) && o.G.retry && !/forVisionTasks/.test(o.G.status));
$('v2aretry').click(); await sleep(300);
for(let i=0;i<480 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.G.after=($('v2ast')||{}).textContent; MMMP.vision=real;
ok('G_retryWorks', /^Done · 1 person/.test(o.G.after));
try{ $('v2ax').click(); }catch(e){} await sleep(300);
// ---- H: new version waiting → update first
const add=$('v2aadd'); let saved=0; const sv=window.MMsaveNow; window.MMsaveNow=()=>{saved++; return sv();};
window.__mmNoReload=1; MMupd.changed=1; window.__mmReloaded=0;
let picked=0; const inp=add.querySelector('input'); const pk=e=>{picked++; e.preventDefault();}; inp.addEventListener('click',pk);
add.click(); for(let i=0;i<30 && !window.__mmReloaded;i++) await sleep(200);
o.H={saved, reloaded:window.__mmReloaded, picked};
ok('H_updateFirst', saved===1 && window.__mmReloaded===1 && picked===0 && !$('v2ast'));
MMupd.changed=0; if($('mmupd')) $('mmupd').remove(); add.click(); await sleep(200); o.H.pickedAfter=picked;
ok('H_normalPickWithoutUpdate', picked===1);
inp.removeEventListener('click',pk); window.MMsaveNow=sv;
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
try{ await ctl('empty=&q=1&swtag='); }catch(e){}
o.fails=fails; o.pass=fails.length===0; return o;
})()
