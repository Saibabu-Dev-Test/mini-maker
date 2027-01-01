(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v129 · owner 2026-12-26: automatic Lite mode for weak phones (+ manual Auto/On/Off, remembered) and screen checks
// 360x800 412x915 915x412 768x1024 1024x768 1280x800 (no side scroll, rail + Play/Undo/Redo reachable, stage visible).
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t69_v129.js shot.png 915 412
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id); window.__shots={};
const vis=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'; };
try{
await sleep(1500);
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v129/.test($('appver').textContent) && /mm-v129/.test(sw) && /v129\.js/.test(sw) && window.MM129 && MM129.VERSION==='v129');
// ---- Lite mode: auto detection
const M=window.MM129;
window.__mm129Dev={mem:2,cores:8,ft:16}; await M.probe(true); o.lowRam=M.state(); ok('autoLowRam', M.lite() && /RAM/.test(o.lowRam.why.join()) && document.body.classList.contains('mm-lite'));
window.__mm129Dev={mem:8,cores:4,ft:16}; await M.probe(true); ok('autoFewCores', M.lite() && /cores/.test(M.state().why.join()));
window.__mm129Dev={mem:8,cores:8,ft:60}; await M.probe(true); ok('autoSlowFrames', M.lite() && /slow frames/.test(M.state().why.join()));
window.__mm129Dev={mem:8,cores:8,ft:16}; await M.probe(true); ok('autoFastOff', !M.lite() && !document.body.classList.contains('mm-lite'));
// ---- manual toggle in Project, remembered
const sel=$('mm129sel'); ok('toggleInProject', !!sel && $('proj').contains(sel));
sel.value='on'; sel.dispatchEvent(new Event('change')); ok('manualOn', M.lite() && localStorage.getItem('mm-v129-lite')==='on' && /your choice/.test($('mm129st').textContent));
window.__mm129Dev={mem:2,cores:2,ft:80}; await M.probe(true);
sel.value='off'; sel.dispatchEvent(new Event('change')); ok('manualOffBeatsWeak', !M.lite() && localStorage.getItem('mm-v129-lite')==='off');
sel.value='auto'; sel.dispatchEvent(new Event('change')); ok('autoAgain', M.lite() && localStorage.getItem('mm-v129-lite')==='auto');
// ---- 3D renderer follows it (smaller live 3D, no shadows)
let m3=null; try{ m3=await HS3D.load(); }catch(e){ o.err3d=String(e); }
if(m3){ HS.S.playing=false; M.setMode('on'); m3.info(); const a=m3.info().capNow(1080); M.setMode('off'); const b=m3.info().capNow(1080);
  o.cap={lite:a,normal:b}; ok('lite3dCap', a===480 && b===720 && m3.info().lite===false); }
else ok('lite3dCap', false);
ok('liteModel', /!window\.MM_LITE\) p\.model = "full"/.test(await (await fetch('v113.js')).text()));
M.setMode('auto'); delete window.__mm129Dev; await M.probe(true); o.real=M.state();
// ---- screen sizes
const W0=innerWidth, H0=innerHeight; const SIZES=[[360,800],[412,915],[915,412],[768,1024],[1024,768],[1280,800]]; o.sizes={};
const inView=(e,vw,vh)=>{ const r=e.getBoundingClientRect(); return r.left>=-1&&r.top>=-1&&r.right<=vw+1&&r.bottom<=vh+1&&r.width>=20&&r.height>=20; };
for(const [w,h] of SIZES){ await __vp(w,h); await sleep(1200);
  const vw=innerWidth, vh=innerHeight, de=document.documentElement;
  const rail=$('mmrail'), btns=rail?[...rail.querySelectorAll('[data-rail]'),$('play'),$('tlundo'),$('tlredo')]:[];
  const off=btns.filter(b=>!(vis(b)&&inView(b,vw,vh))).map(b=>b.id||b.getAttribute('data-rail'));
  const s=$('stage'), sr=s?s.getBoundingClientRect():{left:0,top:0,right:0,bottom:0};
  const sv=[Math.max(0,Math.min(sr.right,vw)-Math.max(sr.left,0)), Math.max(0,Math.min(sr.bottom,vh)-Math.max(sr.top,0))].map(Math.round);
  const r={vw,vh,rot:document.body.classList.contains('x-rot'),scrollW:de.scrollWidth,scrollX:Math.round(scrollX),off,stage:sv};
  o.sizes[w+'x'+h]=r;
  ok('noSideScroll_'+w+'x'+h, de.scrollWidth<=vw+1);
  ok('railReach_'+w+'x'+h, btns.length===10 && off.length===0);
  ok('stage_'+w+'x'+h, !!s && vis(s) && sv[0]>=120 && sv[1]>=68);
}
await __vp(W0,H0); await sleep(800);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.PASS=fails.length===0; return o; })()
