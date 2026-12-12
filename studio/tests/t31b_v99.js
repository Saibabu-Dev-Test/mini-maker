(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v99 test · the turned parts outside the editor box (owner said sliders, the 3D Studio and the Install button were wrong
//   while the phone is upright and the app is drawn turned): (1) a slider in the Pro studio (.mm-st, turned since v98) moves
//   along itself; (2) the 3D Studio frame (turned by HS3DSTUDIO.layout since v72): sideways bars (top menu / tabs) slide and
//   panels scroll with a finger along the turned axes, a tap on a button still clicks, a slider in it moves along itself;
//   (3) the Install chip is small, turned with the app, under the 3D Studio, only one, and gone after installing.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t31b_v99.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id), B=document.body;
const rot=B.classList.contains('x-rot'); o.rot=rot;
const toS=(x,y)=>rot?{x:innerWidth-y,y:x}:{x,y};
async function touchPath(pts,dt,hold,map){ const m=map||toS; await __touch('touchStart',[m(pts[0].x,pts[0].y)]); for(let i=1;i<pts.length;i++){ await __touch('touchMove',[m(pts[i].x,pts[i].y)]); await sleep(dt||16);} if(hold) await sleep(hold); await __touch('touchEnd',[]); }
const line=(a,dx,dy,n)=>{ const p=[]; for(let i=0;i<=n;i++) p.push({x:a.x+dx*i/n,y:a.y+dy*i/n}); return p; };
ok('pan', !!window.MMPan && MMPan.on()===rot);
// ---- (3) Install chip
{ const e=new Event('beforeinstallprompt'); let asked=0; e.prompt=()=>{asked++;}; e.userChoice=Promise.resolve({outcome:'dismissed'}); window.dispatchEvent(e);
  const e2=new Event('beforeinstallprompt'); e2.prompt=()=>{}; e2.userChoice=Promise.resolve({}); window.dispatchEvent(e2); await sleep(200);
  const all=document.querySelectorAll('#mminst'); ok('installOne', all.length===1);
  const b=all[0], r=b.getBoundingClientRect(), cs=getComputedStyle(b);
  ok('installSmall', Math.min(r.width,r.height)<=30 && parseFloat(cs.fontSize)<=12.5);
  ok('installUnderStudio', +cs.zIndex<9999);
  if(rot) ok('installTurned', /matrix\(0, 1, -1, 0|matrix\(6\.12323e-17, 1, -1, 6\.12323e-17/.test(cs.transform) && r.height>r.width); else ok('installStraight', cs.transform==='none' && r.width>r.height);
  ok('installOnScreen', r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight);
  window.dispatchEvent(new Event('appinstalled')); await sleep(100); ok('installGoneAfter', !$('mminst')); }
// ---- (1) Pro studio slider
{ $('blank').click(); await sleep(500); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900);
  const pb=$('mmprobtn'); if(pb) pb.click(); await sleep(900);
  const st=document.querySelector('.mm-st'); o.proOpen=!!st && !st.hidden;
  const L=e=>H.lrect(e);
  const rg=st && [...st.querySelectorAll('input[type=range]')].find(r=>r.offsetParent&&L(r).width>60&&!r.disabled);
  o.proRange=!!rg;
  if(rg){ rg.scrollIntoView({block:'center'}); await sleep(300); const g=L(rg), y=g.top+g.height/2, mn=+rg.min, mx=+rg.max; rg.value=mn; let inp=0; rg.addEventListener('input',()=>inp++);
    await touchPath(line({x:g.left+11+(g.width-22)*0.2,y},(g.width-22)*0.6,0,10),20); await sleep(300);
    const f=(+rg.value-mn)/(mx-mn); o.proSlider=[rg.id||rg.className, +f.toFixed(2), inp]; ok('proSliderAlongItself', f>0.7 && f<0.9 && inp>=3); }
  if(pb) pb.click(); await sleep(600); }
// ---- (2) 3D Studio
{ HS3DSTUDIO.open(); await sleep(1500);
  const f=$('studio3dov').firstChild, w=f.contentWindow; for(let i=0;i<120&&!(w.ST&&w.ST.ready);i++) await sleep(250);
  ok('studioReady', !!(w.ST&&w.ST.ready)); const d=w.document;
  ok('studioTurned', HS3DSTUDIO.rotated()===rot && w.innerWidth>w.innerHeight);
  for(let i=0;i<10&&!(w.MMPan&&w.MMPan.on()===rot);i++) await sleep(200);
  ok('studioPan', !!w.MMPan && w.MMPan.on()===rot);
  const fr=f.getBoundingClientRect(); // frame point -> screen point
  const fS=(x,y)=>rot?{x:fr.left+fr.width-y,y:fr.top+x}:{x:fr.left+x,y:fr.top+y};
  const sx=[...d.querySelectorAll('#top,#tabs,#shelfTabs,#erow')].filter(e=>e.scrollWidth>e.clientWidth+30&&e.getBoundingClientRect().width>100);
  o.sideBars=sx.map(e=>e.id);
  let slid=0; for(const e of sx){ e.scrollLeft=0; await sleep(50); const q=e.getBoundingClientRect(); const a={x:q.left+q.width*0.75,y:q.top+q.height/2};
    const tt=d.elementFromPoint(a.x,a.y); if(!tt||!e.contains(tt)) continue;
    await touchPath(line(a,-q.width*0.4,0,10),20,120,fS); await sleep(500); o['slide_'+e.id]=[Math.round(e.scrollLeft),e.scrollWidth-e.clientWidth]; if(e.scrollLeft>=40) slid++; e.scrollLeft=0; }
  // straight (phone really landscape) = the browser's own scrolling: headless touch scrolling inside the frame moved #tabs 0 px on
  //   plain v98 too (not this file's rule), so only reported there
  if(rot) ok('studioBarsSlide', sx.length>0 && slid===sx.length); else o.studioBarsSlideNative=slid+'/'+sx.length;
  const ys=[...d.querySelectorAll('#lbar,#pane')].filter(e=>e.scrollHeight>e.clientHeight+30&&e.getBoundingClientRect().height>60);
  o.vBoxes=ys.map(e=>e.id); let sc=0;
  for(const e of ys){ e.scrollTop=0; const q=e.getBoundingClientRect(); let a=null; for(const fx of [0.5,0.2,0.8]) for(const fy of [0.75,0.6,0.85]){ if(a) break; const p={x:q.left+q.width*fx,y:q.top+q.height*fy}, t=d.elementFromPoint(p.x,p.y); if(t&&e.contains(t)&&!t.closest('input,select,textarea,canvas,.num')&&w.getComputedStyle(t).touchAction!=='none') a=p; }
    if(!a) continue; await touchPath(line(a,0,-q.height*0.4,10),20,120,fS); await sleep(500); o['scroll_'+e.id]=Math.round(e.scrollTop); if(e.scrollTop>=20) sc++; }
  ok('studioPanelsScroll', ys.length===0 || sc>=1);
  // a tap on a mode tab still clicks
  const bt=[...d.querySelectorAll('button')].find(x=>/^Sculpting$/.test(x.textContent.trim())&&x.getBoundingClientRect().width>0)||[...d.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>20&&x.getBoundingClientRect().left>40);
  if(bt){ let n=0; bt.addEventListener('click',()=>n++); const q=bt.getBoundingClientRect(), c={x:q.left+q.width/2,y:q.top+q.height/2}; await touchPath([c,{x:c.x+3,y:c.y+2}],20,0,fS); await sleep(400); o.studioTap=[bt.textContent.trim(),n]; ok('studioTapClicks', n===1); }
  // a slider inside the Studio (select the cube, find one in the panels)
  try{ const cb=[...d.querySelectorAll('*')].find(x=>x.children.length<=2&&x.textContent.trim()==='Cube'&&x.closest('#pane,#outl,#lbar')); if(cb) cb.click(); }catch(e){}
  await sleep(500);
  let rg=null; const tabs=[...d.querySelectorAll('#tabs [role=tab], #tabs button, #shelfTabs button')];
  for(const tb of [null,...tabs]){ if(tb) { tb.click(); await sleep(400); } rg=[...d.querySelectorAll('input[type=range]')].find(r=>r.offsetParent&&r.getBoundingClientRect().width>60&&!r.disabled); if(rg){ o.studioRangeTab=tb?tb.textContent.trim():'-'; break; } }
  o.studioRange=!!rg;
  if(rg){ rg.scrollIntoView({block:'center'}); await sleep(300); const g=rg.getBoundingClientRect(), y=g.top+g.height/2, mn=+rg.min||0, mx=rg.max===''?100:+rg.max; rg.value=mn;
    await touchPath(line({x:g.left+11+(g.width-22)*0.2,y},(g.width-22)*0.6,0,10),20,0,fS); await sleep(300);
    const fv=(+rg.value-mn)/(mx-mn); o.studioSlider=[rg.id||rg.className, +fv.toFixed(2)]; ok('studioSliderAlongItself', fv>0.7 && fv<0.9); }
  HS3DSTUDIO.close(); await sleep(400); }
ok('stillTurned', B.classList.contains('x-rot')===rot);
}catch(e){ fails.push('EXC '+e.message); o.exc=String(e.stack).slice(0,600); }
return {fails, ...o};
})()
