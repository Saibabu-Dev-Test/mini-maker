(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v90 test · one-line sliding tab / option rows with small names, narrower track headers
//   (1) the main tab row, top bar, Home chips, + Add row, timeline toolbar and sync bar are ONE line each, names ≤ 12.5 px,
//       buttons ≥ 32 px high; (2) a right-to-left touch swipe slides the row (its scrollLeft grows) while the page
//       (scrollX / scrollY / visual viewport / landscape pane) and the preview rect stay exactly as they were;
//   (3) a tab tap with a wobbling finger (0-18 px) selects that tab (exactly one click) and the selected tab is
//       scrolled fully into view; (4) track headers ≤ 100 px wide in portrait (names ≤ 10.5 px) and still while
//       the timeline is swiped; header name tap still picks the layer.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t23_v90.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
async function swipe(x0,y0,dx,n,jy){ let x=x0,y=y0; await __touch('touchStart',[{x,y}]); for(let i=0;i<n;i++){ x+=dx; y+=(i%2?jy:-jy); await __touch('touchMove',[{x,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(350); }
let clicks=0; document.addEventListener('click',()=>clicks++,true);
async function jtap(x,y,j){ clicks=0; await __touch('touchStart',[{x,y}]); await sleep(25);
  if(j){ await __touch('touchMove',[{x:x-j*0.5,y:y+j*0.2}]); await sleep(20); await __touch('touchMove',[{x:x-j,y:y+j*0.3}]); await sleep(20); await __touch('touchMove',[{x:x-j*0.7,y:y-j*0.2}]); await sleep(20); }
  await __touch('touchEnd',[]); await sleep(450); }
// a project with content so every tab shows
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
const land=document.body.classList.contains('x-land'); o.land=land;
const pane=document.querySelector('.x-right');
const vis=e=>!!e.offsetParent && e.getBoundingClientRect().width>0;
// ---- 1 · single line, small names, tap height
const RW={tabs:'.x-tabs',bar:'.x-bar',home:'#home',add:'.x-addrow',tlbar:'.x-tlbar',mmr:'#mmrbar'};
o.rows={};
for(const [k,q] of Object.entries(RW)){
  const r=document.querySelector(q); if(!r){ ok('row_'+k,false); continue; }
  const kids=[...r.children].filter(vis), btn=kids.filter(e=>e.matches('button,label,[role=tab]'));
  const rr=r.getBoundingClientRect(), cs=getComputedStyle(r);
  const one=kids.every(e=>{ const b=e.getBoundingClientRect(); return b.top>=rr.top-1 && b.bottom<=rr.bottom+1; }) && rr.height<=48;
  const fs=Math.max(...btn.filter(e=>!e.classList.contains('x-btn--icon')).map(e=>parseFloat(getComputedStyle(e).fontSize)).filter(v=>!isNaN(v)));
  const minH=Math.min(...btn.map(e=>e.getBoundingClientRect().height));
  o.rows[k]=[kids.length, Math.round(rr.height), r.scrollWidth+'/'+r.clientWidth, cs.flexWrap, cs.overflowX, cs.touchAction, fs, Math.round(minH)].join(' ');
  ok('oneLine_'+k, one && cs.flexWrap==='nowrap' && (cs.overflowX==='auto'||cs.overflowX==='scroll') && cs.touchAction==='pan-x');
  ok('small_'+k, btn.length>0 && fs<=12.5 && minH>=32);
}
ok('tabsFont12', parseFloat(getComputedStyle($('tab-edit')).fontSize)<=12.5);
ok('pageNotWide', document.documentElement.scrollWidth<=innerWidth);
// ---- 2 · swipe right-to-left slides the row, nothing else moves
const R=e=>{ const r=e.getBoundingClientRect(); return [r.left,r.top,r.width,r.height].map(v=>Math.round(v*4)/4).join(','); };
async function slide(k){
  const r=document.querySelector(RW[k]);
  if(r.scrollWidth<=r.clientWidth+4){ o['slide_'+k]='fits'; return; }
  r.scrollLeft=0;
  if(land) r.scrollIntoView({block:'center'}); else if(k==='bar'||k==='home') window.scrollTo(0,0); else { r.scrollIntoView({block:'end'}); window.scrollBy(0,40); }
  await sleep(350);
  const rr=r.getBoundingClientRect(); const y=rr.top+rr.height/2;
  if(y<0||y>innerHeight){ o['slide_'+k]='offscreen '+Math.round(y); ok('slide_'+k,false); return; }
  const pv={}; let on=true;
  (function f(){ if(!on) return; pv[R($('preview'))+' sx'+scrollX+' sy'+Math.round(scrollY)+' vv'+Math.round(visualViewport.offsetLeft)+','+Math.round(visualViewport.offsetTop)+' pane'+(land?pane.scrollTop+','+pane.scrollLeft:'')]=1; requestAnimationFrame(f); })();
  await swipe(rr.right-20, y, -22, 12, 4); const a=r.scrollLeft;
  await swipe(rr.right-30, y, -28, 10, 2); const b=r.scrollLeft;
  r.scrollLeft=1e6; await sleep(80); await swipe(rr.right-30, y, -25, 10, 3); // past the end
  const c=r.scrollLeft; await swipe(rr.left+30, y, 30, 14, 3); const d=r.scrollLeft; // back left-to-right
  on=false; await sleep(30);
  o['swipe_'+k]={a,b,c,d,max:r.scrollWidth-r.clientWidth,states:Object.keys(pv)};
  const mx=r.scrollWidth-r.clientWidth; ok('slide_'+k, a>=Math.min(60,mx-2) && b>=a && (b>a || b>=mx-2) && d<c);
  ok('still_'+k, Object.keys(pv).length===1 && / sx0 /.test(Object.keys(pv)[0]) && / vv0,0/.test(Object.keys(pv)[0]));
}
for(const k of ['tabs','tlbar','bar','home','add','mmr']) await slide(k);
// ---- 3 · tab taps with a wobbling finger
const tabs=document.querySelector('.x-tabs'); const tabsInView=()=>{ const r=tabs.getBoundingClientRect(); const y=r.top+r.height/2; return y>0 && y<innerHeight; };
if(land) tabs.scrollIntoView({block:'center'}); else { tabs.scrollIntoView({block:'end'}); window.scrollBy(0,40); } await sleep(300);
o.taps={};
for(const [id,j] of [['tab-colour',0],['tab-music',8],['tab-people',14],['tab-script',18],['tab-objects',12],['tab-export',18],['tab-edit',6]]){
  const t=$(id); if(!vis(t)) { o.taps[id]='hidden'; continue; }
  // bring the tab half into view (as a finger would after a slide), then tap its visible part
  const tr=tabs.getBoundingClientRect(); let b=t.getBoundingClientRect();
  if(b.left<tr.left+4 || b.right>tr.right-4){ tabs.scrollLeft+= (b.left<tr.left ? b.left-tr.left-8 : b.right-tr.right+Math.min(30,b.width/2)); await sleep(200); b=t.getBoundingClientRect(); }
  const x=Math.max(tr.left+12, Math.min(tr.right-12, b.left+Math.min(b.width/2, Math.max(10,(tr.right-b.left)/2)))), y=b.top+b.height/2;
  const sx0=scrollX, pv0=R($('preview'));
  await jtap(x,y,j); await sleep(400);
  const sel=t.getAttribute('aria-selected')==='true' && $(t.getAttribute('aria-controls')).classList.contains('is-on');
  const tb=t.getBoundingClientRect(), trr=tabs.getBoundingClientRect(); const full=tb.left>=trr.left-1 && tb.right<=trr.right+1;
  o.taps[id+'_j'+j]=[sel,clicks,full,Math.round(x)+','+Math.round(y), JSON.stringify(MMSRow.tapFix())].join('|');
  ok('tap_'+id+'_j'+j, sel && clicks===1 && full && scrollX===sx0);
}
// a tab selected from code (Home chip / other buttons) is scrolled into view too
tabs.scrollLeft=0; await sleep(100); $('tab-export').click(); await sleep(700);
{ const tb=$('tab-export').getBoundingClientRect(), trr=tabs.getBoundingClientRect(); ok('selInView', tb.left>=trr.left-1 && tb.right<=trr.right+1); }
tabs.scrollLeft=1e6; await sleep(100); $('tab-edit').click(); await sleep(700);
{ const tb=$('tab-edit').getBoundingClientRect(), trr=tabs.getBoundingClientRect(); ok('selInView2', tb.left>=trr.left-1 && tb.right<=trr.right+1); }
// timeline toolbar button with a wobbling finger: zoom in
{ const tb=document.querySelector('.x-tlbar'); tb.scrollLeft=0; if(land) tb.scrollIntoView({block:'center'}); else { $('tlbox').scrollIntoView({block:'end'}); } await sleep(300);
  const z0=H.pps(), b=$('zin').getBoundingClientRect(); await jtap(b.left+b.width/2, b.top+b.height/2, 16); o.zoom=[z0,H.pps(),clicks];
  ok('tlbarTapWobble', H.pps()>z0 && clicks===1); $('zout').click(); await sleep(200); }
// ---- 4 · narrower, smaller track headers; still while the timeline slides; header name tap picks
{ const th=[...document.querySelectorAll('#tlicons .x-th')].filter(vis); const w=th.length?th[0].getBoundingClientRect().width:0;
  const nf=parseFloat(getComputedStyle(document.querySelector('#tlicons .x-thn')).fontSize);
  o.head=[w,nf,H.headW(),$('tl').clientWidth,H.LP];
  ok('headNarrow', th.length>=2 && w<=(($('tl').clientWidth<600)?100:122) && H.LP===H.headW()+6);
  ok('headFont', nf<=10.5);
  // a long timeline to swipe
  H.clips()[0].b=60; chars[0].a=0; chars[0].b=0.8; H.recompute(); H.layoutTL(); for(let i=0;i<3;i++){ $('zin').click(); await sleep(120); } await sleep(500);
  const tl=$('tl'), lr=document.querySelector('#tllayers .x-lrow[data-k]'); if(land) tl.scrollIntoView({block:'center'}); else { lr.scrollIntoView({block:'end'}); window.scrollBy(0,60); } await sleep(300); tl.scrollLeft=0; await sleep(150);
  const T=tl.getBoundingClientRect(), y=lr.getBoundingClientRect().top+10; o.headY=[Math.round(y),Math.round($('preview').getBoundingClientRect().bottom)];
  const xs={}; const pv={}; let on=true;
  (function f(){ if(!on) return; th.forEach((d,i)=>{ xs[i+':'+Math.round(d.getBoundingClientRect().left*4)/4]=1; }); pv[R($('preview'))+' sx'+scrollX]=1; requestAnimationFrame(f); })();
  await swipe(T.right-30, y, -24, 14, 4); const s1=tl.scrollLeft; await swipe(T.left+H.LP+20, y, 26, 10, 4);
  on=false; await sleep(30);
  o.headSwipe=[s1, Object.keys(xs).length, th.length, Object.keys(pv).length];
  ok('headStill', s1>150 && Object.keys(xs).length===th.length && Object.keys(pv).length===1);
  tl.scrollLeft=0; await sleep(200);
  const d=[...document.querySelectorAll('#tlicons .x-th.is-lay')][0]; const n=d.querySelector('.x-thn').getBoundingClientRect();
  if(HSlayers.desel) HSlayers.desel(); await sleep(150);
  await jtap(n.left+n.width/2, n.top+n.height/2, 6);
  ok('headNameTap', !!HSlayers.sel() && HSlayers.sel().ref===chars[0]); }
// ---- version
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('swV90', /const C='mm-v90'/.test(swt) && /tabrow\.js/.test(swt) && /v90/.test($('appver').textContent));
window.scrollTo(0,0); tabs.scrollLeft=0;
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
