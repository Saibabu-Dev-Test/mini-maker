(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v99 test (built as WIP "v98") · smooth finger scrolling of the timeline (owner report 2026-12-12, Realme RMX5116, phone upright, app turned to
//   landscape by CSS: "the timeline does not move easily, it must move smoothly"). On v97 four swipes over the timeline moved it
//   0 px when turned. Checks, in the app's own axes (CSS-turned 412x915 and straight 915x412):
//   (1) a swipe along the timeline (also starting ON a bar that is not selected) scrolls it with the finger (1:1 when turned),
//       a fast swipe glides on (momentum) when turned, an up/down swipe scrolls the rows, nothing gets moved or selected,
//       the preview stays still;
//   (2) a tap on a bar selects it, then a drag on the selected bar moves it (the timeline does not scroll), a trim handle trims
//       a bar that is not selected (as before), the ruler / playhead follows the finger, pinch and −/+ zoom;
//   (3) other scrolling boxes when turned: the right column (up/down), the tools line (sideways), a slider sets its value along
//       the slider; a small wobbly tap on a button still clicks.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t31_v99.js shot.png 412 915   (and 915 412, 1280 720)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id), B=document.body;
const rot=B.classList.contains('x-rot'); o.rot=rot; const L=e=>H.lrect(e);
const mobile=matchMedia('(pointer:coarse)').matches; o.mobile=mobile;
ok('panOnlyWhenTurned', !!window.MMPan && MMPan.on()===rot);
if(!mobile){ // desktop: nothing of the finger rules applies, the mouse drags bars as before
  ok('desktopNoSurface', MMPan.surface({isTrusted:true,pointerType:'mouse',target:document.body},false)===false);
  return {fails, ...o};
}
const toS=(x,y)=>rot?{x:innerWidth-y,y:x}:{x,y};           // app point -> screen point
async function touchPath(pts,dt,hold){ await __touch('touchStart',[toS(pts[0].x,pts[0].y)]); for(let i=1;i<pts.length;i++){ await __touch('touchMove',[toS(pts[i].x,pts[i].y)]); await sleep(dt||16);} if(hold) await sleep(hold); await __touch('touchEnd',[]); }
const line=(a,dx,dy,n)=>{ const p=[]; for(let i=0;i<=n;i++) p.push({x:a.x+dx*i/n,y:a.y+dy*i/n}); return p; };
// ---- a big project: 1:25, 10 characters + 4 objects, zoomed in
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
H.clips()[0].b=85; H.recompute(); H.layoutTL(); await sleep(300);
const base=JSON.stringify(chars[0]); chars.length=0;
for(let i=0;i<10;i++){ const c=JSON.parse(base); c.name='P'+i; c.uid='u98_'+i; delete c.lane; c.a=i*0.5; c.b=80; chars.push(c); }
['car','tree','rock','house'].forEach((t,i)=>objs.push({type:t,x:20+i*10,y:40,s:100,layer:'back',a:i,b:84}));
HSlayers.draw(); H.recompute(); H.layoutTL(); await sleep(400);
if(HSlayers.sel()) HSlayers.deselect(true);
for(let i=0;i<3;i++){ $('zin').click(); await sleep(120); }
await sleep(500);
const tl=$('tl'), box=$('tlbox');
ok('bigTimeline', tl.scrollWidth>tl.clientWidth*4 && box.scrollHeight>box.clientHeight+40);
// a point on a character row, on its (not selected) bar, inside the visible timeline box
tl.scrollLeft=400; box.scrollTop=0; await sleep(300);
const br=L(box), row=[...document.querySelectorAll('#tllayers .x-lrow')][1], rr=L(row);
const P={x:br.left+br.width*0.55, y:Math.max(br.top+8,Math.min(br.top+br.height-8, rr.top+rr.height/2))};
const under=document.elementFromPoint(toS(P.x,P.y).x,toS(P.x,P.y).y); o.under=under&&String(under.className);
ok('startsOnBar', !!under && !!under.closest('.x-lbar') && !under.closest('.x-lbar').classList.contains('is-sel'));
const stage0=JSON.stringify(L($('stage'))), snap=()=>JSON.stringify(chars.map(c=>[c.a,c.b]).concat(objs.map(b=>[b.a,b.b])));
const s0=snap();
// 1a · slow swipe along the timeline (finger to the left = later times come in)
{ tl.scrollLeft=400; await sleep(200); const a=tl.scrollLeft;
  await touchPath(line(P,-150,0,10),20,150); await sleep(500); const d=tl.scrollLeft-a; o.slowSwipe=d;
  ok('swipeFollowsFinger', rot ? Math.abs(d-150)<=3 : d>=100); }
// 1b · fast swipe back: glides on after the finger lifts (turned: own momentum; straight: the browser's fling)
{ tl.scrollLeft=2000; await sleep(200); const a=tl.scrollLeft; let atLift=0;
  await __touch('touchStart',[toS(P.x,P.y)]); for(let i=1;i<=8;i++){ await __touch('touchMove',[toS(P.x+30*i,P.y)]); await sleep(8);} atLift=tl.scrollLeft; await __touch('touchEnd',[]);
  await sleep(1400); o.fast={atLift:a-atLift, after:a-tl.scrollLeft};
  ok('fastSwipeScrolls', a-tl.scrollLeft>=200);
  if(rot) ok('momentumGlides', (a-tl.scrollLeft)-(a-atLift)>=20); }
// 1c · up / down: the rows scroll, not the time
{ box.scrollTop=0; const a=tl.scrollLeft; await touchPath(line(P,0,-60,8),20,120); await sleep(400); o.vSwipe=[box.scrollTop, tl.scrollLeft-a];
  ok('upDownScrollsRows', box.scrollTop>=30 && Math.abs(tl.scrollLeft-a)<=2); box.scrollTop=0; await sleep(200); }
ok('swipesMoveNothing', snap()===s0 && !HSlayers.sel());
ok('previewStill', JSON.stringify(L($('stage')))===stage0);
// 2a · tap a bar = select it; then dragging the SELECTED bar moves it and the timeline stays
const tgt=chars[1], bar=()=>[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===tgt);
{ bar().closest('.x-lrow').scrollIntoView({block:'center',inline:'nearest'}); tl.scrollLeft=0; await sleep(300); const r=L(bar()); const q={x:r.left+Math.min(60,r.width*0.4), y:r.top+r.height/2};
  const uq=document.elementFromPoint(toS(q.x,q.y).x,toS(q.x,q.y).y); o.tapUnder=uq&&String(uq.className)+'|'+(uq.closest('.x-lbar')===bar());
  await touchPath([q,{x:q.x+3,y:q.y+1}],20); await sleep(500); o.selAfterTap=HSlayers.sel()&&HSlayers.sel().ref.name;
  ok('tapSelectsBar', !!HSlayers.sel() && HSlayers.sel().ref===tgt);
  const a0=tgt.a, sl=tl.scrollLeft, r2=L(bar()), q2={x:r2.left+Math.min(60,r2.width*0.4), y:r2.top+r2.height/2};
  await touchPath(line(q2,2*H.pps(),0,10),25); await sleep(600);
  o.selDrag={da:+(tgt.a-a0).toFixed(2), scroll:tl.scrollLeft-sl};
  ok('selectedBarDrags', tgt.a-a0>1.5 && tgt.a-a0<2.5 && Math.abs(tl.scrollLeft-sl)<=2);
  const ln=tgt.b-tgt.a; tgt.a=a0; tgt.b=a0+ln; HSlayers.draw(); H.layoutTL(); await sleep(300); }
// 2b · a trim handle trims a bar that is not selected (as before v98)
{ if(HSlayers.sel()) HSlayers.deselect(true); await sleep(200); const t2=chars[3]; tl.scrollLeft=0; await sleep(200);
  const hb=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===t2).querySelector('b.x-lh');
  hb.closest('.x-lrow').scrollIntoView({block:'center',inline:'nearest'}); tl.scrollLeft=0; await sleep(300);
  const r=L(hb), a0=t2.a; await touchPath(line({x:r.left+r.width/2,y:r.top+r.height/2},1*H.pps(),0,8),25); await sleep(600);
  o.trim=+(t2.a-a0).toFixed(2); ok('handleTrimsUnselected', t2.a-a0>0.7 && t2.a-a0<1.3); t2.a=a0; HSlayers.draw(); H.layoutTL(); await sleep(300); box.scrollTop=0; }
// 2c · ruler / playhead follows the finger along the timeline
{ tl.scrollLeft=0; await sleep(200); H.seek(0); const rr2=L($('ruler')); const x0=rr2.left+H.LP+H.pps()*1, y0=rr2.top+rr2.height/2;
  await touchPath(line({x:x0,y:y0},H.pps()*3,0,10),20); await sleep(300); o.ruler=+H.S.time.toFixed(2);
  ok('rulerScrubs', Math.abs(H.S.time-4)<0.35); }
// 2d · zoom: − / + and two-finger pinch
{ const p0=H.pps(); $('zout').click(); await sleep(200); const p1=H.pps(); $('zin').click(); await sleep(200); ok('zoomButtons', p1<p0 && Math.abs(H.pps()-p0)<0.5);
  const c=toS(P.x,P.y), A=(d)=>rot?[{x:c.x,y:c.y-d},{x:c.x,y:c.y+d}]:[{x:c.x-d,y:c.y},{x:c.x+d,y:c.y}];
  await __touch('touchStart',A(30)); for(let i=1;i<=6;i++){ await __touch('touchMove',A(30+i*10)); await sleep(20);} await __touch('touchEnd',[]); await sleep(300);
  o.pinch=[p0,H.pps()].map(v=>+v.toFixed(1)); ok('pinchZooms', H.pps()>p0*1.4); }
ok('stillNothingMoved', snap()===s0);
// 3 · other boxes (turned only: the straight layout is the browser's own scrolling)
if(rot){
  const rc=document.querySelector('.x-right'); $('tab-edit').click(); HSlayers.select('char',chars[0]); await sleep(400); if($('edopen')) $('edopen').click(); await sleep(400);
  rc.scrollTop=0; await sleep(100); const R=L(rc); { const q=toS(R.left+R.width/2,R.top+R.height*0.7), e=document.elementFromPoint(q.x,q.y); o.rcUnder=e&&(e.tagName+'#'+e.id+'.'+e.className+' ta='+getComputedStyle(e).touchAction); o.rcDims=[rc.scrollHeight,rc.clientHeight,getComputedStyle(rc).overflowY]; }
  let sp=null; for(const fy of [0.7,0.6,0.8,0.5,0.4,0.3]) for(const fx of [0.5,0.2,0.8,0.1,0.9]){ if(sp) break; const q=toS(R.left+R.width*fx,R.top+R.height*fy), e=document.elementFromPoint(q.x,q.y); if(e&&rc.contains(e)&&!e.closest('input,select,textarea,canvas,.x-tabs,#v3row')&&getComputedStyle(e).touchAction!=='none') sp={x:R.left+R.width*fx,y:R.top+R.height*fy}; }
  o.rcStart=!!sp;
  if(sp && rc.scrollHeight>rc.clientHeight+60){ await touchPath(line(sp,0,-120,10),20,120); await sleep(400); o.rightCol=rc.scrollTop; ok('rightColumnScrolls', rc.scrollTop>=100); }
  const rt=$('rtools'); rt.scrollLeft=0; const T=L(rt);
  if(rt.scrollWidth>rt.clientWidth+40){ await touchPath(line({x:T.left+T.width*0.7,y:T.top+T.height/2},-120,0,10),20,120); await sleep(400); o.tools=rt.scrollLeft; ok('toolsLineSlides', rt.scrollLeft>=100); }
  // a slider: 20 % -> 80 % along it gives about 80 %
  const rg=[...document.querySelectorAll('.x-right input[type=range]')].find(r=>r.offsetParent&&L(r).width>60);
  if(rg){ rg.scrollIntoView({block:'center'}); await sleep(300); const g=L(rg), y=g.top+g.height/2, mn=+rg.min, mx=+rg.max;
    await touchPath(line({x:g.left+11+(g.width-22)*0.2,y},(g.width-22)*0.6,0,10),20); await sleep(300);
    const f=(+rg.value-mn)/(mx-mn); o.slider=[rg.id||rg.dataset.k||rg.dataset.ce, +f.toFixed(2)]; ok('sliderAlongItself', f>0.7 && f<0.9);
    // an up / down swipe that starts on a slider scrolls the column and leaves the value alone
    const v1=rg.value, st1=rc.scrollTop, g2=L(rg); await touchPath(line({x:g2.left+g2.width*0.5,y:g2.top+g2.height/2},0,-80,8),20,120); await sleep(400);
    o.sliderV=[v1,rg.value,rc.scrollTop-st1]; ok('sliderUpDownScrolls', rg.value===v1 && rc.scrollTop-st1>=50); }
  // a wobbly tap (8 px) on a tab still clicks it
  document.querySelector('.x-tabs').scrollIntoView({block:'center'}); await sleep(300); const TB=L(document.querySelector('.x-tabs')), RC=L(rc);
  const tb=[...document.querySelectorAll('.x-tabs [role=tab], .x-tabs button')].find(b=>{ const g=L(b); return b.offsetParent&&!/Edit/.test(b.textContent)&&b.getAttribute('aria-selected')!=='true'&&g.left>=TB.left&&g.left+g.width<=TB.left+TB.width&&g.top>=RC.top&&g.top+g.height<=RC.top+RC.height; });
  if(tb){ let n=0; tb.addEventListener('click',()=>n++); const g=L(tb), c={x:g.left+g.width/2,y:g.top+g.height/2};
    await touchPath([c,{x:c.x+4,y:c.y+3},{x:c.x+8,y:c.y-2},{x:c.x+6,y:c.y}],20); await sleep(400); o.wobbleTab=[tb.textContent.trim(),n]; ok('wobblyTapClicks', n===1); }
}
}catch(e){ fails.push('EXC '+e.message); o.exc=String(e.stack).slice(0,600); }
return {fails, ...o};
})()
