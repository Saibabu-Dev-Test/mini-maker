(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v97 (missed at v96): the app OPENS in landscape (always, v97); this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (HSland.exit() test hook)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v91 test · compact controls app-wide
//   (1) every visible button / select / slider / summary / label-pill outside the timeline strips is 26-32 px tall with text ≤ 12.5 px
//       (icon-only buttons may use 14 px), in the main app, in 3D view (Camera / Zoom / Height / Set) and with Pro on
//   (2) top bar, project bar, View row and both timeline toolbars are ONE line each, slide sideways (overflow-x auto, no wrap),
//       a right-to-left touch swipe on the top bar shows the rest, the page itself stays as wide as the screen
//   (3) sw.js cache mm-v91+, skipWaiting + clients.claim, label v91
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t24_v91.js shot.png 412 900     (and 900 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const $=id=>document.getElementById(id);
o.ver=$('appver').textContent;
async function swipe(el,dx,n){ const r=el.getBoundingClientRect(); let x=r.right-20,y=r.top+r.height/2; await __touch('touchStart',[{x,y}]); for(let i=0;i<n;i++){ x+=dx; await __touch('touchMove',[{x,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(600); }
function sizes(tag){
  const els=[...document.querySelectorAll('button,select,input[type=range],summary,.x-lab,[role=tab]')].filter(b=>b.offsetParent!==null && b.getBoundingClientRect().width>0 && !b.closest('.x-tl,#tlicons,.x-tlwin,#stage'));
  const L=els.map(b=>{ const r=b.getBoundingClientRect(), fs=parseFloat(getComputedStyle(b).fontSize), icon=b.matches('.x-btn--icon'); return {k:(b.id||b.tagName)+':'+(b.textContent||'').trim().slice(0,16), h:Math.round(r.height*10)/10, fs, icon, rng:b.type==='range'}; });
  const tall=L.filter(x=>x.h>32.5), low=L.filter(x=>x.h<26), bigTxt=L.filter(x=>!x.rng && x.fs>(x.icon?14:12.5));
  o[tag+'_n']=L.length; if(tall.length) o[tag+'_tall']=tall.slice(0,8); if(low.length) o[tag+'_low']=low.slice(0,8); if(bigTxt.length) o[tag+'_bigTxt']=bigTxt.slice(0,8);
  ok(tag+'_compact', L.length>20 && !tall.length && !low.length && !bigTxt.length);
  ok(tag+'_pageNotWide', document.documentElement.scrollWidth<=innerWidth+1);
}
function bars(tag){
  for(const s of ['.x-bar','.x-home','#v3row','.x-tlbar' /* v97: since v96 the timeline toolbar sits in #rtools (landscape) or #tlbox (portrait) */,'#mmrbar']){ const b=document.querySelector(s); if(!b){ ok(tag+s+'_there',false); continue; }
    const v=[...b.children].filter(c=>c.offsetParent!==null&&c.getBoundingClientRect().width>0&&!c.classList.contains('x-sp'));
    const mids=v.map(c=>{const r=c.getBoundingClientRect(); return r.top+r.height/2;}); const cs=getComputedStyle(b);
    ok(tag+s+'_oneLine', v.length>0 && Math.max(...mids)-Math.min(...mids)<3 && b.getBoundingClientRect().height<=38);
    ok(tag+s+'_slides', cs.flexWrap==='nowrap' && (cs.overflowX==='auto'||cs.overflowX==='scroll'));
  }
}
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
sizes('main'); bars('main');
// swipe the top bar right-to-left
window.scrollTo(0,0); await sleep(400); const tb=document.querySelector('.x-bar'); tb.scrollLeft=0; await sleep(200); o.topScrollW=tb.scrollWidth; o.topClientW=tb.clientWidth;
if(tb.scrollWidth>tb.clientWidth+2){ await swipe(tb,-25,8); o.topAfterSwipe=tb.scrollLeft; ok('top_swipeScrolls', tb.scrollLeft>10); ok('top_pageStill', scrollX===0); tb.scrollLeft=0; } else o.topAllFit=true;
// the timeline toolbar keeps its place while buttons change state (no snap jump)
ok('tlbar_atStart', document.querySelector('.x-tlbar').scrollLeft===0);
// 3D view: Camera / Zoom / Height / Set / Reset camera on the View row
$('v3_3d').click(); await sleep(2500); ok('v3opts_shown', !$('v3opts').hidden); sizes('v3'); bars('v3');
$('v3_2d').click(); await sleep(800);
// Pro on
$('mmprobtn').click(); await sleep(1500); ok('pro_on', $('mmprobtn').getAttribute('aria-pressed')==='true'); sizes('pro');
$('mmprobtn').click(); await sleep(800); window.scrollTo(0,0);
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('sw', +((swt.match(/const C='mm-v(\d+)'/)||[])[1])>=91 && /skipWaiting\(\)/.test(swt) && /clients\.claim\(\)/.test(swt) && +((o.ver.match(/v(\d+)/)||[])[1])>=91);
window.scrollTo(0,0); await sleep(300);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=!fails.length; return o;})()
