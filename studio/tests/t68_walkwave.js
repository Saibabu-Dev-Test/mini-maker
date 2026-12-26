(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v127.3 · "Man walks and waves" in the Prompt tab (the guide's Animate chapter) must really make the character walk, then wave.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t68_walkwave.js shot.png 915 412   (and 412 915)
// Before v127.3 the Prompt tab only knew effects: the line was "didn't understand" and the character stood still.
// Checks: Blank Scene → + Character → Done puts "Man 1" on the stage; Prompt "Man walks and waves" → Apply gives it a Walk
// step then a Wave step (toast says 2 actions); the stage picture changes while it walks and the figure moves right; at the
// wave time the figure stops moving and its picture still changes (arm); a pure effect line ("rain") still works; no errors.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id);
window.__shots={};
try{
await sleep(1200); window.__mmNoTips=1; try{ MMScript.state().voice=false; }catch(e){}
await HSdrafts.fresh(); await sleep(600);
$('blank').click(); await sleep(900);
$('addchar').click(); await sleep(900); $('padd').click(); await sleep(900);
const L=window.chars||[]; o.chars=L.map(c=>c.name); ok('charAdded', L.length===1 && L[0].type==='person');
$('tab-prompt').click(); await sleep(300);
$('prompt').value='Man walks and waves';
$('apply').click(); await sleep(300); const toastTxt=($('toast')||{}).textContent||'';
const c=L[0]; o.acts=(c.acts||[]).map(s=>s.act+':'+s.from+'-'+s.to+':'+s.dir); o.span=[c.a,c.b];
ok('walkThenWave', c.acts.length===2 && c.acts[0].act==='Walk' && c.acts[1].act==='Wave' && c.acts[1].from>=c.acts[0].to);
ok('promptCleared', $('prompt').value==='');
// the picture: figure position from the stage canvas (pixels that differ from the empty-scene frame)
const pv=$('preview'); const W=pv.width, H=pv.height;
const grab=()=>{ const cv=document.createElement('canvas'); cv.width=W; cv.height=H; cv.getContext('2d').drawImage(pv,0,0); return cv.getContext('2d').getImageData(0,0,W,H).data; };
const at=async t=>{ HS.seek(t); try{ HS.drawNow&&HS.drawNow(); }catch(e){} await sleep(500); return grab(); };
const shot=(k)=>{ try{ window.__shots[k]=pv.toDataURL('image/png'); }catch(e){} };
// empty scene reference: hide the character for one frame
c.op=0; const bg=await at(0.2); c.op=1;
const fig=d=>{ let n=0,sx=0; for(let y=0;y<H;y+=2) for(let x=0;x<W;x+=2){ const i=(y*W+x)*4; if(Math.abs(d[i]-bg[i])+Math.abs(d[i+1]-bg[i+1])+Math.abs(d[i+2]-bg[i+2])>60){ n++; sx+=x; } } return {n, cx: n? sx/n/W : null}; };
const diff=(a,b)=>{ let n=0; for(let i=0;i<a.length;i+=16) if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>60) n++; return n; };
const f05=await at(c.a+0.5); shot('walk_0_5s'); const p05=fig(f05);
const f30=await at(c.a+3.0); shot('walk_3s'); const p30=fig(f30);
const f48=await at(c.a+4.8); shot('wave_4_8s'); const p48=fig(f48);
const f60=await at(c.a+5.6); shot('wave_5_6s'); const p60=fig(f60);
o.fig={p05,p30,p48,p60};
ok('figureVisible', p05.n>50 && p30.n>50 && p48.n>50);
ok('walksRight', p30.cx - p05.cx > 0.04);
ok('waveInPlace', Math.abs(p60.cx - p48.cx) < 0.03);
o.waveDiff=diff(f48,f60); ok('waveMoves', o.waveDiff>20);
o.toast=toastTxt; ok('toastActions', /2 actions/.test(toastTxt));
// effects still work
$('prompt').value='rain'; $('apply').click(); await sleep(300); ok('effectStillWorks', HS.S && HS.S.fx ? HS.S.fx.some(f=>f.type==='particles') : /rain/i.test($('fxlist').textContent));
// a line with no character word and no effect is still reported
$('prompt').value='blorp zzz'; $('apply').click(); await sleep(300); ok('unknownKept', $('prompt').value==='blorp zzz');
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
