(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v96 test · landscape editor (owner request 2026-12-12): app OPENS in landscape; LEFT column = video in the top 70 %, ONLY
//   the timeline rows under it (no toolbar / play row); play row = pop-up bar over the video (tap video shows it, scrub drag
//   seeks, play/pause, auto-hides after 3 s while playing, stays while paused); ⛶ full-screen video (✕ / back return);
//   every option in the RIGHT column: timeline tools = one sliding line (#rtools) at its top, working (Delete on a picked
//   layer, Undo, zoom); Exit landscape still works and puts everything back.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t29_v96.js shot.png 915 412   (and 412 915 = turned, 1280 720)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
const W0=innerWidth, H0=innerHeight; o.viewport=W0+'x'+H0; const portrait=H0>W0, big=W0>=1000;
try{
const H=HS, $=id=>document.getElementById(id);
const L=e=>H.lrect(e), vis=e=>!!e && e.offsetParent!==null && getComputedStyle(e).visibility!=='hidden' && getComputedStyle(e).display!=='none';
const scr=(ax,ay)=>HSland.rot()?{x:innerWidth-ay,y:ax}:{x:ax,y:ay};
async function tapAt(ax,ay){ const p=scr(ax,ay); await __touch('touchStart',[p]); await sleep(40); await __touch('touchEnd',[]); await sleep(60); }
async function tapEl(e){ const r=L(e); await tapAt(r.left+r.width/2, r.top+r.height/2); }
async function dragAt(ax,ay,bx,by,n){ n=n||8; await __touch('touchStart',[scr(ax,ay)]); for(let i=1;i<=n;i++){ await sleep(30); await __touch('touchMove',[scr(ax+(bx-ax)*i/n, ay+(by-ay)*i/n)]); } await sleep(40); await __touch('touchEnd',[]); await sleep(80); }
// ---------- 0 · opens in landscape (no tap yet) ----------
ok('startsLandscape', HSland.on() && document.body.classList.contains('x-land'));
if(portrait) ok('startsTurned', HSland.rot());
ok('manifestLandscape', await fetch('manifest.json').then(r=>r.json()).then(j=>j.orientation==='landscape'));
ok('swV96', await fetch('sw.js').then(r=>r.text()).then(t=>/mm-v(\d+)/.test(t) && +RegExp.$1>=96));
MMScript.state().voice=false;
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); if($('padd')) $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
H.clips()[0].b=20; H.recompute(); objs.length=0; [['car',2,4],['tree',8,10]].forEach(([t,a,b])=>objs.push({type:t,x:30,y:40,s:100,layer:'back',a,b}));
HSlayers.draw(); H.recompute(); H.layoutTL(); await sleep(600);
// ---------- 1 · left column: video 70 %, only timeline rows under it ----------
function layoutChecks(tag){
  const sk=document.querySelector('.x-sticky'), col=L(sk), st=L($('stage')), pv=L($('preview')), tb=L($('tlbox')), app=L(document.querySelector('.x-app'));
  const fr=st.height/col.height; o['vidFrac_'+tag]=+fr.toFixed(3); o['col_'+tag]=[col.top,col.height,col.width,app.height].map(Math.round);
  ok('video70_'+tag, fr>=0.68 && fr<=0.72 && st.top-col.top<2 && pv.top-st.top<2 && pv.height>st.height*(big?0.85:0.95));
  ok('videoTopOfScreen_'+tag, st.height/app.height>=0.66 && st.height/app.height<=0.72);
  const kids=[...sk.children].filter(vis).map(e=>e.id||e.className); o['leftKids_'+tag]=kids;
  ok('onlyTimelineUnder_'+tag, kids.length===2 && kids[0]==='stage' && kids[1]==='tlbox' && tb.top>=st.top+st.height-1 && tb.top+tb.height<=col.top+col.height+1.5);
  const stray=[...$('tlbox').querySelectorAll('button,.x-btn,input,select,.x-tlbar,#mmrbar,#playrow,#tlsheet')].filter(e=>vis(e) && !e.closest('#tl'));
  o['strayInTL_'+tag]=stray.slice(0,5).map(e=>e.id||e.className);
  ok('noToolbarUnderVideo_'+tag, stray.length===0 && !$('tlbox').contains(document.querySelector('.x-tlbar')) && !$('tlbox').contains($('mmrbar')) && !$('tlbox').contains($('playrow')));
  const rows=[$('tlclips'),...document.querySelectorAll('#tllayers .x-lrow'),...document.querySelectorAll('#tlaudio > *')].filter(e=>vis(e)&&e.offsetHeight>8);
  const inView=rows.filter(e=>{ const r=L(e); return r.top>=tb.top-1 && r.top+Math.min(r.height,20)<=tb.top+tb.height+1; });
  o['rowsVisible_'+tag]=inView.length;
  ok('rows2_'+tag, inView.length>=2);
  ok('popupOnVideo_'+tag, $('stage').contains($('playrow')) && (()=>{const r=L($('playrow'));return r.top>=pv.top-1 && r.top+r.height<=pv.top+pv.height+1 && r.left>=pv.left-1 && r.left+r.width<=pv.left+pv.width+1;})());
  ok('fullIcon_'+tag, vis($('vfull')) && (()=>{const r=L($('vfull'));return r.left>=pv.left-1 && r.top>=pv.top-1 && r.left+r.width<=pv.left+pv.width+1 && r.top+r.height<=pv.top+pv.height+1;})());
  // right column: every option, timeline tools in the one sliding line at its top
  const rc=document.querySelector('.x-right'), rr=L(rc), rt=$('rtools');
  const tools=['zout','zin','zoomv','tlundo','tlredo','tldel','tldup','tlsplit'].map($).concat([...$('mmrbar').querySelectorAll('.x-btn')]);
  const grp=[...document.querySelectorAll('.x-tlbar .x-btn')].find(b=>/Group on stage/.test(b.textContent)); if(grp) tools.push(grp);
  o['nTools_'+tag]=tools.length;
  ok('toolsRight_'+tag, !!rt && rt.nextElementSibling===rc && tools.every(e=>e && rt.contains(e)) && L(rt).left>=col.left+col.width-1 && L(rt).top+L(rt).height<=rr.top+1 && rr.top-(L(rt).top+L(rt).height)<12); // v97: own row right ABOVE the scrolling right column (was sticky inside it)
  ok('toolsOneLine_'+tag, L(rt).height<=34 && tools.every(e=>!vis(e) || e.offsetHeight<=30.5) && getComputedStyle(rt).overflowX==='auto');
  ok('noDupToolbar_'+tag, document.querySelectorAll('.x-tlbar').length===1 && document.querySelectorAll('#mmrbar').length===1 && document.querySelectorAll('#play').length===1);
  ok('sheetRight_'+tag, rc.contains($('tlsheet')));
}
layoutChecks(portrait?'turned':'land');
// ---------- 2 · pop-up play bar ----------
ok('popShownPaused', HSpop.shown()); await sleep(3400); ok('popStaysPaused', HSpop.shown());
await tapEl($('play')); await sleep(300); ok('playTap', /❚/.test($('play').textContent) && H.S.playing===true);
const t1=H.S.time; await sleep(3600); ok('autoHide', !HSpop.shown() && getComputedStyle($('playrow')).pointerEvents==='none'); ok('playsOn', H.S.time>t1+1);
{ const pv=L($('preview')); await tapAt(pv.left+pv.width*0.85, pv.top+pv.height*0.3); await sleep(250); ok('tapShows', HSpop.shown()); }
await tapEl($('play')); await sleep(300); ok('pauseTap', $('play').textContent.trim()==='▶' && !H.S.playing);
{ const s=L($('scrub')), before=H.S.time; await dragAt(s.left+6, s.top+s.height/2, s.left+s.width*0.62, s.top+s.height/2, 10); await sleep(300);
  o.scrub=[+before.toFixed(2), +H.S.time.toFixed(2), +$('scrub').value];
  ok('scrubDrag', Math.abs(H.S.time-before)>3 && Math.abs(H.S.time-20*0.62)<2.5); }
// a tap on the video still picks as before (the bar only shows on top of it): select the clip via tap, nothing blocked
// ---------- 3 · full-screen video ----------
await tapEl($('vfull')); await sleep(500);
{ const st=L($('stage')), app=L(document.querySelector('.x-app')), pv=L($('preview'));
  o.full=[st.left,st.top,st.width,st.height,pv.width,pv.height].map(Math.round);
  ok('fullOn', document.body.classList.contains('mm-vfull') && Math.abs(st.width-app.width)<2 && Math.abs(st.height-app.height)<2 && (pv.width>=app.width-2 || pv.height>=app.height-2));
  ok('fullPopup', HSpop.shown() && vis($('play')) && (()=>{const r=L($('playrow'));return r.top+r.height<=pv.top+pv.height+1 && r.top>pv.top+pv.height*0.7;})());
  const before=HSlayers.sel(); await tapAt(pv.left+pv.width*0.5, pv.top+pv.height*0.5); await sleep(200);
  ok('fullPreviewOnly', HSlayers.sel()===before && document.body.classList.contains('mm-vfull'));
  await tapEl($('play')); await sleep(400); ok('fullPlay', H.S.playing===true); await tapEl($('play')); await sleep(200); }
if(!big){ window.__shotFull=true; }
await tapEl($('vfull')); await sleep(500);
ok('fullClose', !document.body.classList.contains('mm-vfull') && $('vfull').textContent.trim()==='⛶');
{ const col=L(document.querySelector('.x-sticky')), st=L($('stage')); ok('backTo70', Math.abs(st.height/col.height-0.70)<0.02); }
await tapEl($('vfull')); await sleep(400); history.back(); await sleep(600);
ok('fullBack', !document.body.classList.contains('mm-vfull') && HSland.on());
// ---------- 4 · right-column tools work ----------
{ const n=objs.length; HSlayers.select('obj', objs[0]); await sleep(300);
  const rt=$('rtools'), del=$('tldel'); del.scrollIntoView({inline:'center',block:'nearest'}); await sleep(250);
  ok('delEnabled', !del.disabled);
  await tapEl(del); await sleep(500); ok('deleteWorks', objs.length===n-1);
  const un=$('tlundo'); un.scrollIntoView({inline:'center',block:'nearest'}); await sleep(250); await tapEl(un); await sleep(600);
  ok('undoWorks', objs.length===n);
  const z0=H.pps(); $('zin').scrollIntoView({inline:'center',block:'nearest'}); await sleep(200); await tapEl($('zin')); await sleep(300); ok('zoomWorks', H.pps()>z0); }
// headers still line up with rows (app space)
if(window.MMHeads) { MMHeads.refresh(); await sleep(300); }
{ const rows=[...document.querySelectorAll('#tllayers .x-lrow[data-k]')];
  ok('headsInStep', rows.length>=1 && rows.every(rw=>[...document.querySelectorAll('#tlicons .x-th')].some(d=>Math.abs(L(d).top-L(rw).top)<3))); }
ok('noWidePage', document.documentElement.scrollWidth<=innerWidth+1);
// ---------- 5 · Exit landscape puts everything back; Landscape brings v96 again ----------
if(!big || true){
  await HSland.exit(); await sleep(800);
  const stillLand=document.body.classList.contains('x-land'); o.afterExit=document.body.className;
  if(!stillLand){ ok('exitRestores', $('tlbox').contains(document.querySelector('.x-tlbar')) && $('tlbox').contains($('mmrbar')) && $('tlbox').contains($('tlsheet')) && $('playrow').parentNode===document.querySelector('.x-sticky') && !$('rtools') && $('vfull').hidden && !$('playrow').classList.contains('mm-pop')); }
  else ok('exitAutoLandStays', true); // a short landscape window keeps the side-by-side editor (v80 auto landscape)
  await HSland.enter(); await sleep(1200);
  ok('reenter', HSland.on() && !!$('rtools') && $('stage').contains($('playrow')));
}
window.scrollTo(0,0); HSpop.show(); await sleep(300);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
