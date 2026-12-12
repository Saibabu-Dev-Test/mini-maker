(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v97 test · ALWAYS landscape + app-like open (owner report 2026-12-12 15:29: app showed the portrait editor on a blank
//   project; "no website-like loading"). Landscape on launch, after New project (blank), after a reload (frame, offline),
//   after Pro on/off, after the 3D Studio, after leaving full screen; no portrait toggle visible; splash shown then hidden;
//   service worker serves the shell offline; no automatic reload on a new version (small Reload chip only).
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t30_v97.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
const W0=innerWidth, H0=innerHeight; o.viewport=W0+'x'+H0; const portrait=H0>W0;
try{
const H=HS, $=id=>document.getElementById(id), B=document.body;
const L=e=>H.lrect(e), vis=e=>!!e && e.offsetParent!==null && getComputedStyle(e).display!=='none' && getComputedStyle(e).visibility!=='hidden';
const land=()=>HSland.on() && B.classList.contains('x-land') && (!portrait || (HSland.rot() && B.classList.contains('x-rot')));
function noToggle(tag){ ok('noPortraitToggle_'+tag, !vis($('rotate')) && !vis($('landx')) && ![...document.querySelectorAll('button')].some(b=>vis(b) && /Exit landscape|^\s*Landscape\s*$/.test(b.textContent))); }
function layout70(tag){ const sk=document.querySelector('.x-sticky'), col=L(sk), st=L($('stage')), tb=L($('tlbox')); const fr=st.height/col.height; o['vidFrac_'+tag]=+fr.toFixed(3);
  ok('v96layout_'+tag, fr>=0.68 && fr<=0.72 && tb.top>=st.top+st.height-1 && L($('rtools')).left>=col.left+col.width-1 && L(document.querySelector('.x-right')).left>=col.left+col.width-1); }
// ---------- 0 · launch ----------
ok('launchLandscape', land()); noToggle('launch');
ok('splashGone', !!window.MMsplash && !MMsplash.on() && !$('mmsplash') && typeof window.__mmSplashOff==='number'); o.splashOffMs=window.__mmSplashOff;
ok('darkBg', getComputedStyle(document.documentElement).backgroundColor==='rgb(17, 17, 17)');
ok('blankAtStart', document.documentElement.classList.contains('mm-blank')); layout70('launchBlank');
ok('blankNoSyncBar', !vis($('mmrbar')) && !vis($('tldel')));
// tools line has its own row: nothing of the right column is under it
{ const rt=L($('rtools')), rr=L(document.querySelector('.x-right')); o.rt=[rt.top,rt.height,rr.top].map(Math.round); ok('toolsAboveOptions', rt.top+rt.height<=rr.top+1); }
// ---------- 1 · manifest + sw ----------
const man=await fetch('manifest.json').then(r=>r.json()); o.man=[man.display,man.orientation,man.background_color,man.start_url];
ok('manifest', man.display==='fullscreen' && man.orientation==='landscape' && /^#1{6}$/.test(man.background_color) && /^#1{6}$/.test(man.theme_color) && man.icons.some(i=>i.purpose==='maskable') && man.icons.some(i=>/512/.test(i.sizes)) && !!man.start_url);
ok('swV97', await fetch('sw.js').then(r=>r.text()).then(t=>/mm-v(\d+)/.test(t) && +RegExp.$1>=97));
for(let i=0;i<40 && !navigator.serviceWorker.controller;i++) await sleep(250);
ok('swControls', !!navigator.serviceWorker.controller);
const cached=await caches.keys().then(k=>Promise.all(k.map(n=>caches.open(n).then(c=>c.keys())))).then(a=>a.flat().map(r=>new URL(r.url).pathname));
ok('shellCached', ['/index.html','/script.js','/pro.js','/tlsync.js','/director.js','/manifest.json'].every(p=>cached.includes(p)));
// ---------- 2 · New project (blank) ----------
MMScript.state().voice=false;
$('blank').click(); await sleep(500); $('addchar').click(); await sleep(400); if($('padd')) $('padd').click(); await sleep(800);
ok('contentLandscape', land() && !document.documentElement.classList.contains('mm-blank'));
$('pjnew1').click(); await sleep(900);
ok('newProjectLandscape', land() && document.documentElement.classList.contains('mm-blank')); noToggle('new'); layout70('newBlank');
// ---------- 3 · Pro on / off ----------
$('blank').click(); await sleep(500);
const pb=$('mmprobtn'); ok('proBtn', !!pb);
if(pb){ pb.click(); await sleep(900); ok('proOn', !!(window.MMSTUDIO && MMSTUDIO.isOpen()) && HSland.on()); MMSTUDIO.done(); await sleep(900);
  ok('afterProLandscape', !B.classList.contains('mm-pro') && land() && !!$('rtools') && $('stage').contains($('playrow'))); noToggle('pro'); layout70('afterPro'); }
// ---------- 4 · leaving full screen / 3D Studio / stray clicks never switch to portrait ----------
document.dispatchEvent(new Event('fullscreenchange')); await sleep(400); ok('fsChangeLandscape', land());
$('rotate').click(); await sleep(300); $('landx').click(); await sleep(300); ok('hiddenButtonsNoPortrait', land());
if(window.HS3DSTUDIO){ HS3DSTUDIO.open(); await sleep(1500); HS3DSTUDIO.close(); await sleep(600); ok('after3DStudioLandscape', land()); noToggle('studio'); }
// ---------- 5 · no automatic reload on a new version ----------
window.__mmStay=1; navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); await sleep(1200);
ok('noAutoReload', window.__mmStay===1 && !!$('mmupd') && $('mmupd').offsetHeight<=30 && window.MMupd.changed>=1);
$('mmupd').remove();
// ---------- 6 · reload / second open with the network cut: served by the service worker, still landscape ----------
await __offline(true);
const fr=document.createElement('iframe'); fr.style.cssText='position:fixed;left:0;top:0;border:0;z-index:99999;width:'+W0+'px;height:'+H0+'px';
fr.src='index.html?again=1'; document.body.appendChild(fr);
let w=null; for(let i=0;i<80;i++){ await sleep(250); try{ w=fr.contentWindow; if(w.HSland && w.HS && w.__mmSplashOff) break; }catch(e){} }
await sleep(600);
ok('offlineOpens', !!(w && w.HS && w.HSland));
ok('offlineLandscape', !!(w && w.HSland.on() && w.document.body.classList.contains('x-land') && (!portrait || w.document.body.classList.contains('x-rot'))));
ok('offlineSplashHidden', !!(w && w.MMsplash && !w.MMsplash.on()));
ok('offlineScripts', !!(w && w.MMScript && w.MMPack && w.MMR && w.HSlayers));
ok('offlineNoToggle', !!(w && w.document.getElementById('rotate').offsetParent===null));
await __offline(false); fr.remove();
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
