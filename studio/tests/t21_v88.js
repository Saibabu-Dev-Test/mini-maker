(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v97 (missed at v96): the app OPENS in landscape (always, v97); this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (HSland.exit() test hook)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v88 test · real-finger taps on the timeline (gap, empty row, blank spot, clip) with 3–16 px jitter, one click per tap;
//   the preview stays completely still while the timeline is swiped (and while the address bar height changes),
//   the page never scrolls sideways in any tab, no page pinch-zoom, service worker v88.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t21_v88.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; const portrait=innerHeight>innerWidth;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
const tlR=()=>$('tl').getBoundingClientRect();
let clicks=0; $('tltrack').addEventListener('click',()=>clicks++,true);
// a finger tap: down, wobble by j px, up
async function jtap(x,y,j){ clicks=0; await __touch('touchStart',[{x,y}]); await sleep(25);
  if(j){ await __touch('touchMove',[{x:x+j*0.5,y:y+j*0.3}]); await sleep(20); await __touch('touchMove',[{x:x+j,y:y+j*0.6}]); await sleep(20); await __touch('touchMove',[{x:x+j*0.6,y:y-j*0.2}]); await sleep(20); }
  await __touch('touchEnd',[]); await sleep(450); }
async function swipe(x0,y0,dx,n,jy){ let x=x0,y=y0; await __touch('touchStart',[{x,y}]); for(let i=0;i<n;i++){ x+=dx; y+=(i%2?jy:-jy); await __touch('touchMove',[{x,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(350); }
// project: scene · 3 s gap · scene, a character; zoomed in so the strip scrolls
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
$('blank').click(); await sleep(700);
H.clips()[1].gap=3; H.recompute(); H.layoutTL(); await sleep(600);
for(let i=0;i<3;i++){ $('zin').click(); await sleep(120); }
o.gaps=MMR.gaps().map(g=>g.map(v=>+v.toFixed(2)));
ok('setup', H.clips().length===2 && chars.length===1 && o.gaps.length===1 && $('tltrack').offsetWidth>$('tl').clientWidth*2);
window.scrollTo(0,1e6); await sleep(400);
const g=MMR.gaps()[0];
function gapPt(){ $('tlclips').scrollIntoView({block:'nearest',inline:'nearest'}); const gm=(g[0]+g[1])/2; $('tl').scrollLeft=Math.max(0,H.LP+gm*H.pps()-tlR().width*0.6); const cr=$('tlclips').getBoundingClientRect(); const ch=$('tlclips').children[0].getBoundingClientRect(); return { x: tlR().left + H.LP + gm*H.pps() - $('tl').scrollLeft, y: ch.top+ch.height/2 }; }
function rowPt(){ const mr=document.querySelector('#tlaudio .x-lrow[data-k=mus]'); mr.scrollIntoView({block:'nearest',inline:'nearest'}); const r=mr.getBoundingClientRect(); return { x: tlR().right-40, y: r.top+r.height/2 }; }
// 1 · taps with a wobbling finger: 3, 5, 8 px (browser still clicks) and 12, 16 px (browser starts a scroll and cancels: our tap)
o.taps={};
for(const j of [0,3,5,8,12,16]){
  let p=gapPt(); await sleep(120); await jtap(p.x,p.y,j); const gOk=!!MMR.gapSel() && Math.abs(MMR.gapSel()[0]-g[0])<0.06, c1=clicks;
  p=rowPt(); await jtap(p.x,p.y,j); const rOk=!!MMR.rowSel() && MMR.rowSel().k==='mus' && !MMR.gapSel(), c2=clicks;
  o.taps['j'+j]=[gOk,c1,rOk,c2].join(',');
  ok('tapGap_j'+j, gOk && c1===1); ok('tapEmptyRow_j'+j, rOk && c2===1);
}
// 2 · a blank spot in the character row picks the character (v89; 16 px wobble)
HSlayers.deselect(true); await sleep(300);
const crow=document.querySelector('#tllayers .x-lrow[data-k=char]'); crow.scrollIntoView({block:'nearest',inline:'nearest'}); const cbar=crow.querySelector('.x-lbar').getBoundingClientRect(), cr=crow.getBoundingClientRect();
$('tl').scrollLeft=Math.max(0, cbar.right - tlR().left + $('tl').scrollLeft - 100); await sleep(200);
const cb2=crow.querySelector('.x-lbar').getBoundingClientRect();
await jtap(Math.min(tlR().right-30, cb2.right+50), cr.top+cr.height/2, 16);
// v89: a blank spot on a row that has a bar now picks that row's layer (owner request); a blank spot elsewhere still lets go (gap taps above)
// v92: a blank spot on a row with a bar selects only that row's gap (no layer, nothing deleted)
ok('blankRowTapGap_j16', !HSlayers.sel() && !!MMR.rowGap() && MMR.rowGap().k==='char' && chars.length===1 && clicks===1); MMR.clearRowGap();
// 3 · a clip tap with a wobble picks the clip
$('tl').scrollLeft=0; $('tlclips').scrollIntoView({block:'nearest',inline:'nearest'}); $('tl').scrollLeft=0; await sleep(200); const c0=$('tlclips').children[0].getBoundingClientRect();
H.setSel(1); H.drawTimeline&&H.drawTimeline(); await sleep(100); o.selBefore=H.sel(); const evs=[]; const lg=e=>evs.push(e.type+':'+String(e.target.className||e.target.tagName).slice(0,10)); ['pointerdown','pointercancel','pointerup','click','touchend'].forEach(t=>window.addEventListener(t,lg,true)); await jtap(Math.max(c0.left+70, tlR().left+H.LP+70), c0.top+c0.height/2, 14);
o.clipEv=evs.join(' '); ['pointerdown','pointercancel','pointerup','click','touchend'].forEach(t=>window.removeEventListener(t,lg,true)); o.clipDbg=[H.sel(),clicks,JSON.stringify(MMR.tapFix()),c0.left,c0.width,tlR().left+H.LP].join('|'); ok('clipTap_j14', H.sel()===0 && clicks===1);
// 4 · the preview stays still while the timeline is swiped left / right (with a wobbling finger, past both ends,
//     on the strip, on a bar, on the empty row) and while the address bar height changes
const R=e=>{ const r=e.getBoundingClientRect(); return [r.left,r.top,r.width,r.height].map(v=>Math.round(v*4)/4).join(','); };
const state=()=>'pv'+R($('preview'))+' stage'+R($('stage'))+' sx'+scrollX+' vv'+Math.round(visualViewport.offsetLeft)+'/'+visualViewport.scale.toFixed(2);
async function stillWhileSwiping(tab){
$(tab).click(); await sleep(300); window.scrollTo(0,1e6); $('tlaudio').scrollIntoView({block:'nearest',inline:'nearest'}); await sleep(300);
const seen={}; let on=true, frames=0; (function f(){ if(!on) return; seen[state()]=1; frames++; requestAnimationFrame(f); })();
let slMax=0, slMin=1e9; const sw=()=>{ slMax=Math.max(slMax,$('tl').scrollLeft); slMin=Math.min(slMin,$('tl').scrollLeft); };
const T=tlR(), yStrip=$('tlclips').children[0].getBoundingClientRect().top+10, yRow=rowPt().y;
for(let k=0;k<3;k++){
  await swipe(T.right-30, yStrip, -22, 14, 5); sw();
  await swipe(T.left+H.LP-40, yRow, 22, 14, 6); sw();
  if(portrait && k===1){ await __vh(innerHeight-56); await sleep(250); await swipe(T.right-30, yStrip, -20, 10, 4); sw(); await __vh(o.viewport.split('x')[1]); await sleep(250); }
}
$('tl').scrollLeft=0; await sleep(100); await swipe(T.left+H.LP+30, yStrip, 25, 12, 4); sw(); // past the start
$('tl').scrollLeft=1e6; await sleep(100); await swipe(T.right-60, yStrip, -25, 12, 4); sw(); // past the end
on=false; await sleep(50);
o['states_'+tab]=Object.keys(seen); o['scrolled_'+tab]=[slMin,slMax];
ok('timelineScrolled_'+tab, slMax-slMin>200);
ok('previewStill_'+tab, o['states_'+tab].length===1 && /sx0 vv0\/1.00$/.test(o['states_'+tab][0]));
}
await stillWhileSwiping('tab-edit'); await stillWhileSwiping('tab-export');
// a sideways swipe on the page itself (the Export tab's notes) does not move the screen either
{ $('tab-export').click(); await sleep(300); const dn=$('draftnote'); dn.scrollIntoView({block:'center'}); await sleep(300); const r=dn.getBoundingClientRect(); const seen={}; let on=true; (function f(){ if(!on) return; seen[state()]=1; requestAnimationFrame(f); })();
  await swipe(r.left+300, r.top+r.height/2, -15, 15, 2); await swipe(r.left+50, r.top+r.height/2, 15, 15, 2); on=false; o.pageSwipe=Object.keys(seen);
  ok('pageSwipeStill', o.pageSwipe.length===1 && /sx0 vv0\/1.00$/.test(o.pageSwipe[0])); $('tab-edit').click(); await sleep(200); }
// 5 · the page never moves sideways: in every tab it is as wide as the screen, and scrollTo(x) does nothing
o.wideTabs=[];
for(const t of [...document.querySelectorAll('.x-tabs [role=tab]')]){ if(!t.offsetParent) continue; t.click(); await sleep(250); document.querySelectorAll('.x-panels details').forEach(d=>d.open=true); await sleep(100);
  window.scrollTo(200, scrollY); await sleep(60); if(scrollX!==0 || visualViewport.offsetLeft!==0) o.wideTabs.push(t.id+':'+scrollX); }
$('tab-edit').click(); await sleep(200);
ok('noSidewaysPage', o.wideTabs.length===0);
ok('noPageZoom', /user-scalable=no/.test(document.querySelector('meta[name=viewport]').content) && /pan-x pan-y/.test(getComputedStyle(document.documentElement).touchAction) && getComputedStyle(document.documentElement).overflowX==='hidden');
// 6 · new version: sw cache mm-v88, takes over at once, label v88
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('swV88', +((swt.match(/const C='mm-v(\d+)'/)||[])[1])>=88 && /skipWaiting\(\)/.test(swt) && /clients\.claim\(\)/.test(swt) && +(($('appver').textContent.match(/v(\d+)/)||[])[1])>=88);
ok('swReloadWired', [...document.scripts].some(s=>/controllerchange/.test(s.textContent) && /New version( ready)? · Reload/.test(s.textContent))); // v97 rule: a new version only offers a small "New version · Reload" chip (never reloads by itself)
window.scrollTo(0,0);
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
