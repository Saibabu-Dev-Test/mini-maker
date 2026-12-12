(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v96: the app now OPENS in landscape; this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (Exit landscape)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v93 test · the Landscape button opens a real side-by-side editor at once (no waiting on fullscreen / orientation lock):
//   preview + play controls on the left, top bar + project bar + everything else (View, add buttons, timeline + toolbars,
//   tabs, panels) on the right in one scrolling column; CSS-turned while the screen is upright, straight once it is landscape;
//   timeline headers + row-gap taps still line up when turned; ✕ Exit goes back.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t26_v93.js shot.png 412 900   (and 900 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
const W0=innerWidth, H0=innerHeight; o.viewport=W0+'x'+H0; const portrait=H0>W0;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
H.clips()[0].b=20; H.recompute(); objs.length=0; [['car',2,4],['tree',8,10]].forEach(([t,a,b])=>objs.push({type:t,x:30,y:40,s:100,layer:'back',a,b}));
HSlayers.draw(); H.recompute(); H.layoutTL(); await sleep(500);
const L=e=>H.lrect(e), vis=e=>!!e && e.offsetParent!==null && getComputedStyle(e).visibility!=='hidden';
const right=document.querySelector('.x-right');
function cols(tag){
  const st=L($('stage')), pl=L($('play')), tb=L($('tlbox')), tabs=L(document.querySelector('.x-tabs')), rb=L($('rotate')), hm=L($('home')), app=L(document.querySelector('.x-app'));
  const sr=st.left+st.width;
  o['cols_'+tag]={app:[app.width,app.height].map(Math.round), stage:[st.left,st.width,st.height].map(Math.round), tl:Math.round(tb.left), tabs:Math.round(tabs.left), rot:Math.round(rb.left), home:Math.round(hm.left), play:Math.round(pl.left)};
  // v95: the left column is ~63 % wide with the preview at the top (~72 % of its height) and the TIMELINE under the play row;
  // the right column keeps top bar, project bar, tabs and panels (was: left 46 % = preview only, timeline on the right)
  ok('leftHasPreview_'+tag, st.width>app.width*0.56 && st.width<app.width*0.68 && st.height>app.height*0.6 && pl.left<sr && L($('preview')).width>180);
  ok('rightHasAll_'+tag, tb.left<sr && tb.top>pl.top && tabs.left>=sr-1 && (!vis($('rotate')) /* v97: no Landscape button */ || rb.left>=sr-1) && hm.left>=sr-1 && vis($('tlbox')) && vis($('tldel')) && vis(document.querySelector('.x-tabs')) && vis($('zin')));
  ok('rightScrolls_'+tag, getComputedStyle(right).overflowY==='auto' && right.scrollHeight>right.clientHeight);
  ok('exitShown_'+tag, !vis($('landx')) && !vis($('rotate'))); // v97 rule: ALWAYS landscape = no ✕ Exit chip and no Exit landscape button (was: both shown)
}
// 1 · press Landscape while upright (headless: fullscreen ok, orientation lock never answers)
const t0=performance.now(); $('rotate').click(); await sleep(250);
o.after250=document.body.className; ok('landAtOnce', document.body.classList.contains('x-land') && HSland.on());
if(portrait){ ok('turnedWhileUpright', HSland.rot() && document.body.classList.contains('x-rot') && getComputedStyle(document.querySelector('.x-app')).transform!=='none'); }
else ok('straightInLandscape', !HSland.rot() && getComputedStyle(document.querySelector('.x-app')).transform==='none');
await sleep(1800); cols(portrait?'turned':'land');
// timeline headers sit on their rows (app space), also when turned
MMHeads.refresh(); await sleep(400);
const rows=[...document.querySelectorAll('#tllayers .x-lrow[data-k]')];
ok('headsInStep', rows.length>=2 && rows.every(rw=>[...document.querySelectorAll('#tlicons .x-th')].some(d=>Math.abs(L(d).top-L(rw).top)<3)));
// a tap on a row gap (real touch at the screen point of that app point)
{ const rw=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===objs[0]).closest('.x-lrow');
  rw.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=0; await sleep(300);
  const ax=L($('tltrack')).left+H.LP+6*H.pps(), ay=L(rw).top+L(rw).height/2;
  const sx=HSland.rot()?innerWidth-ay:ax, sy=HSland.rot()?ax:ay;
  await __touch('touchStart',[{x:sx,y:sy}]); await sleep(40); await __touch('touchEnd',[]); await sleep(500);
  const g=MMR.rowGap(); o.gapTap=[Math.round(sx),Math.round(sy),g&&(g.a+'-'+g.b)];
  ok('rowGapTapWorks', !!g && Math.abs(g.a-4)<0.01 && Math.abs(g.b-8)<0.01 && !HSlayers.sel()); MMR.clearRowGap(); }
// play / pause from the left column
$('play').click(); await sleep(500); const pl=H.S.playing; $('play').click(); await sleep(200); ok('playWorks', pl===true && !H.S.playing);
// 2 · the phone is turned (or the lock finally worked): drawn straight, same columns; upright again: turned again
if(portrait){
  await __vp(H0,W0); await sleep(900); ok('straightAfterTurn', document.body.classList.contains('x-land') && !HSland.rot() && !document.body.classList.contains('x-rot') && getComputedStyle(document.querySelector('.x-app')).transform==='none');
  cols('turnedPhone');
  await __vp(W0,H0); await sleep(900); ok('turnedAgainUpright', HSland.rot() && document.body.classList.contains('x-rot'));
}
// 3 · ✕ Exit goes back to the normal editor
// v97 rule: a (stray) click on the hidden ✕ Exit / Landscape button keeps landscape; the portrait editor is reached only by the HSland.exit() test hook
const lx=$('landx'); lx.click(); await sleep(500); ok('exitChipKeepsLand', HSland.on());
await HSland.exit(); await sleep(900);
ok('exitBack', !HSland.on() && !document.body.classList.contains('x-rot') && $('landx').hidden && $('rotate').hidden && (portrait ? !document.body.classList.contains('x-land') && L($('stage')).top < L($('tlbox')).top : true));
if(portrait){ ok('portraitNormalAgain', getComputedStyle(document.querySelector('.x-app')).transform==='none' && Math.abs(L($('stage')).width-innerWidth)<40); }
else ok('autoSideBySide', document.body.classList.contains('x-land') && document.body.classList.contains('x-auto') && L($('tlbox')).left<L($('stage')).left+L($('stage')).width && L($('tlbox')).top>L($('play')).top); // v95: timeline under the preview
// and the top-bar button toggles it too
$('rotate').click(); await sleep(400); ok('buttonEnters', HSland.on()); $('rotate').click(); await sleep(700); ok('buttonKeepsLand', HSland.on()); // v97 rule (was buttonExits)
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('swV93', (+(swt.match(/const C='mm-v(\d+)'/)||[0,0])[1])>=93 && (+(($('appver').textContent.match(/v(\d+)/)||[0,0])[1]))>=93);
$('rotate').click(); await sleep(1500);
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
