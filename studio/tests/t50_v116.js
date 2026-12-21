(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v116 · Video → Animation reads FASTER with the same smoothness: busy mode holds the page's animation loops while a
// video is read, the CPU reader is picked before a slow GPU probe, the CPU readers are kept 90 s, a real progress row
// (stage, %, time left) and Cancel stops the read at once.
//  A version (v116 label, sw mm-v116 caches v116.js, MM116)
//  B busy mode: requestAnimationFrame is held while busy and flushed after; a playing preview is paused
//  C progress row: stage text, %, time left; done hides it
//  D cpuFirst: a software GPU (headless SwiftShader) → the CPU reader at once, no GPU probe
//  E Cancel on a REAL read: the sheet closes, no character is added, busy mode is off, the readers are released
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t50_v116.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; const $=id=>document.getElementById(id); window.__shots={};
try{
MMScript.state().voice=false; const H=HS;
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v1(1[6-9]|2\d)/.test($('appver').textContent) && /mm-v1(1[6-9]|2\d)/.test(sw) && /v116\.js/.test(sw) && !!window.MM116);
// ---------- B: busy mode ----------
{ let fired=0; const f=()=>fired++;
  window.requestAnimationFrame(f); await sleep(150); const idle=fired;
  MM116.busy(true); window.requestAnimationFrame(f); window.requestAnimationFrame(f); await sleep(100); const early=fired;
  await sleep(400); const throttled=fired;
  MM116.busy(false); await sleep(150); const after=fired;
  o.busy={idle:idle,early:early,throttled:throttled,after:after,isBusy:MM116.isBusy(),stat:MM116.stat()};
  ok('busyHoldsRaf', idle>=1 && early===idle && throttled<=early+2 && after>=throttled && !MM116.isBusy() && MM116.stat().held>=2 && MM116.stat().busyMs>0); }
// ---------- C: progress row ----------
{ const sh=document.createElement('div'); sh.innerHTML='<div id="v2abar" style="width:0%"></div>'; document.body.appendChild(sh); const PG=MM116.prog(sh);
  const box=document.getElementById('v116pg'), stg=()=>box.querySelector('#v116stg').textContent, pc=()=>box.querySelector('#v116pc').textContent, et=()=>box.querySelector('#v116et').textContent;
  PG.stage('read'); PG.frame(5,10); const s1=stg(), p1=pc(); await sleep(750); PG.frame(8,10); const p2=pc(), e1=et();
  PG.done(); o.prog={stage:s1,pct1:p1,pct2:p2,et:e1,hidden:box.hidden,log:PG.log.map(x=>x[0])};
  ok('progressRow', /Reading the moves/.test(s1) && /%/.test(p1) && parseFloat(p2)>=parseFloat(p1) && /left/.test(e1) && box.hidden===true && PG.log.some(x=>x[0]==='done')); sh.remove(); }
// ---------- D: cpuFirst ----------
{ o.gl=MM116.soft()?MM116.stat().gl:''; o.cpuFirst=MM116.cpuFirst(); o.why=MM116.stat().why||'';
  ok('cpuFirstOnSoftGpu', MM116.soft() ? (o.cpuFirst===true && /software GPU/.test(o.why)) : true); }
// ---------- E: Cancel a REAL read ----------
await HSdrafts.fresh(); await sleep(300);
let M=null; try{ M=await HS3D.load(); }catch(e){}
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
window.chars.length=0; H.setFrame('9:16'); await sleep(200);
const vb=await (await fetch('studio/tests/assets/_v116/v20.webm')).blob(), vf=new File([vb],'v20.webm',{type:'video/webm'});
const n0=window.chars.length; MMV2A.open(vf);
let started=false; for(let i=0;i<300;i++){ await sleep(100); const j=window.__v116Job; if(j&&j.pg&&j.pg.pct>0){ started=true; break; } if(($('v2ast')||{}).textContent&&/⚠/.test($('v2ast').textContent)) break; }
o.cancel={started:started,pct:window.__v116Job&&window.__v116Job.pg&&window.__v116Job.pg.pct,stage:window.__v116Job&&window.__v116Job.pg&&window.__v116Job.pg.cur};
const bx=$('v2ax'); if(bx) bx.click();
let stop=null; for(let i=0;i<80;i++){ await sleep(100); if(window.__v116Stop){ stop=window.__v116Stop; break; } }
o.cancel.stop=stop; o.cancel.sheet=!!$('v2ax'); o.cancel.busy=MM116.isBusy(); o.cancel.status=($('v2ast')||{}).textContent; o.cancel.chars=window.chars.length;
ok('cancelStops', started && !!stop && !o.cancel.sheet && !o.cancel.busy && window.chars.length===n0 && stop.lmBusy===0);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
