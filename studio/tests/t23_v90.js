(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v97 (missed at v96): the app OPENS in landscape (always, v97); this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (HSland.exit() test hook)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v90 test · tab bars + narrower timeline names column
//   (1) every tab bar (.x-tabs editor tabs, .mm-pro-tabs Pro tools tabs) is ONE line, smaller (font ≤ 12 px, height ≤ 34 px),
//       slides sideways: nowrap, overflow-x auto, scroll-snap, hidden scrollbar; a right-to-left touch swipe shows more tabs;
//       a tab picked off-screen is scrolled into view.
//   (2) the timeline names column is narrower (96 px under 600 px wide, else 112 px) and time 0 starts right after it.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t23_v90.js shot.png 412 900     (and 900 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
o.ver=$('appver').textContent;
async function swipe(el,dx,n){ const r=el.getBoundingClientRect(); let x=r.right-20,y=r.top+r.height/2; await __touch('touchStart',[{x,y}]); for(let i=0;i<n;i++){ x+=dx; await __touch('touchMove',[{x,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(700); }
function check(bar,tag){
  const cs=getComputedStyle(bar), vis=[...bar.children].filter(b=>b.offsetParent!==null&&getComputedStyle(b).display!=='none');
  const tops=new Set(vis.map(b=>Math.round(b.getBoundingClientRect().top)));
  ok(tag+'_oneLine', tops.size===1);
  ok(tag+'_nowrap', cs.flexWrap==='nowrap');
  ok(tag+'_overflowAuto', cs.overflowX==='auto'||cs.overflowX==='scroll');
  ok(tag+'_snap', /x/.test(cs.scrollSnapType));
  ok(tag+'_noScrollbar', cs.scrollbarWidth==='none' || bar.offsetHeight-bar.clientHeight===0);
  const fs=Math.max(...vis.map(b=>parseFloat(getComputedStyle(b).fontSize))), hh=Math.max(...vis.map(b=>b.getBoundingClientRect().height));
  o[tag+'_font']=fs; o[tag+'_h']=hh; ok(tag+'_small', fs<=12 && hh<=34);
  ok(tag+'_noWrapText', vis.every(b=>b.getBoundingClientRect().height<=hh+0.5 && b.scrollWidth<=b.clientWidth+1));
  o[tag+'_scrollW']=bar.scrollWidth; o[tag+'_clientW']=bar.clientWidth; o[tag+'_nTabs']=vis.length;
  return vis;
}
// ---- (1) editor tabs with a project (all tabs shown)
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
const bar=document.querySelector('.x-tabs'); bar.scrollLeft=0; await sleep(300);
const vis=check(bar,'tabs');
ok('tabs_pageNotWide', document.documentElement.scrollWidth<=innerWidth+1);
if(bar.scrollWidth>bar.clientWidth+2){
  await swipe(bar,-30,10); o.tabs_afterSwipe=bar.scrollLeft; ok('tabs_swipeScrolls', bar.scrollLeft>20);
  bar.scrollLeft=0; await sleep(500);
  const last=vis[vis.length-1]; last.click(); await sleep(900);
  const lr=last.getBoundingClientRect(), br=bar.getBoundingClientRect();
  ok('tabs_pickedInView', lr.right<=br.right+1 && lr.left>=br.left-1);
  vis[0].click(); await sleep(900); ok('tabs_firstBack', vis[0].getBoundingClientRect().left>=br.left-1);
  ok('tabs_fadeMore', bar.classList.contains('mm-more'));
} else { o.tabs_allFit=true; }
$('tab-edit').click(); await sleep(300);
// ---- Pro tools tabs (if Pro panel is in the page)
const pt=document.querySelector('.mm-pro-tabs');
if(pt){ const pv=pt.closest('.mm-pro-panel'); const wasHidden=getComputedStyle(pv).display==='none'; if(wasHidden){ pv.style.display='block'; await sleep(200); }
  check(pt,'pro'); if(wasHidden) pv.style.display=''; } else o.pro='not in page';
// ---- (2) names column
const W=H.headW(); o.headW=W; o.LP=H.LP; ok('headW', W===($('tl').clientWidth<600?96:112)); ok('LP', H.LP===W+6);
H.layoutTL(); await sleep(500);
const th=[...document.querySelectorAll('#tlicons .x-th')]; o.nHeads=th.length; ok('heads', th.length>0 && th.every(d=>Math.abs(d.getBoundingClientRect().width-W)<1.5));
const lay=th.find(d=>d.classList.contains('is-lay'));
if(lay){ const n=lay.querySelector('.x-thn').getBoundingClientRect(); o.nameW=Math.round(n.width); ok('nameRoom', n.width>=20);
  const bs=[...lay.querySelectorAll('.x-thb')]; ok('buttonsInside', bs.length===2 && bs.every(b=>b.getBoundingClientRect().right<=lay.getBoundingClientRect().right+0.5)); }
// tap header name selects layer (v89 rule still works)
if(lay){ const r=lay.querySelector('.x-thn').getBoundingClientRect(); const x=r.left+Math.min(10,r.width/2), y=r.top+r.height/2;
  await __touch('touchStart',[{x,y}]); await sleep(30); await __touch('touchEnd',[]); await sleep(500);
  ok('nameTapPicks', !!(window.HSlayers&&HSlayers.sel()) && !!document.querySelector('#tlicons .x-th.is-pick')); }
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=!fails.length; return o;})()
