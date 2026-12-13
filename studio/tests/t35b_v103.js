(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v103 · Pro bug (owner, Realme, landscape / turned, v101-v102: "When the Pro version is opened, the timeline does not show
//   for editing"). The Pro button opens the Pro studio (studio.js .mm-st, full screen) which had only a scrubber; the editing
//   timeline stayed behind it in the editor. Now #tlbox is parked in the studio under its play row.
//   Pro on → #tlbox inside the studio, on screen, ≥ 80 px tall, toolbar there, a bar tap selects, a ◆ drag moves the key;
//   Done → back to the v96 layout (timeline in the left column under the video, toolbars in #rtools).
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t35b_v103.js shot.png 412 915   (turned)  and 915 412
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; o.turned=document.body.classList.contains('x-rot'); o.land=document.body.classList.contains('x-land');
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
$('tab-director').click(); await sleep(200); MMDIR.state().mode='3d';
MMDIR.setPlan(MMDIR.offline('Ravi waves in the park. Sita walks in.',[{name:'Ravi',type:'man'},{name:'Sita',type:'woman'}]),'test');
ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
document.querySelectorAll('.x-scsheet').forEach(x=>x.remove()); // the Script "What next" sheet after a build
$('tab-edit').click(); await sleep(400);
const v96Parent=$('tlbox').parentNode; o.v96Parent=v96Parent.className||v96Parent.id;
const rv=chars.find(x=>x.name==='Ravi'); rv.kf={x:[[0.6,0,'io'],[1.6,20,'io']]};
HSlayers.select('char', rv); await sleep(300);
$('mmprobtn').click(); await sleep(900);
const st=$('mmstudio'); ok('studioOpen', !!st && !st.hidden);
const tb=$('tlbox'), box=$('mmsttl'), r=box.getBoundingClientRect(), app=HS.lrect(box);
o.tlRect=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; o.tlApp=[Math.round(app.width),Math.round(app.height)];
const inView=r.width>0&&r.height>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
ok('tlInStudio', !!tb.closest('#mmstudio'));
ok('tlVisible', inView && getComputedStyle(tb).display!=='none' && getComputedStyle(tb).visibility!=='hidden');
ok('tlTall', Math.min(app.width,app.height)>=80 || Math.min(r.width,r.height)>=80);
ok('toolbarThere', !!tb.querySelector('.x-tlbar') && tb.querySelector('.x-tlbar').getBoundingClientRect().height>0);
const center=el=>{ const q=el.getBoundingClientRect(); return {x:q.left+q.width/2, y:q.top+q.height/2}; };
// a character bar tap (finger) selects that character
const sita=chars.find(x=>x.name==='Sita'); HSlayers.select('char', rv, true); await sleep(200);
MMKeys.refresh(); await sleep(150);
const bars=[...tb.querySelectorAll('.x-lbar')]; o.bars=bars.length;
const sb=bars.find(b=>/Sita/.test(b.textContent||''));
let tapped=false;
if(sb){ try{ sb.scrollIntoView({block:'center',inline:'nearest'}); }catch(e){} await sleep(250);
  const q=sb.getBoundingClientRect(), long=q.height>q.width; let p=null;
  for(let f=0.1;f<=0.9 && !p;f+=0.05){ const c={x:long?q.left+q.width/2:q.left+q.width*f, y:long?q.top+q.height*f:q.top+q.height/2}; const h=document.elementFromPoint(c.x,c.y); if(h&&(h===sb||h.parentElement===sb)&&h.tagName!=='I') p=c; }
  o.tapPoint=!!p;
  if(p){ await __touch('touchStart',[{x:p.x,y:p.y,id:1}]); await sleep(60); await __touch('touchEnd',[]); await sleep(500); }
  const s2=HSlayers.sel(); o.selAfterTap=s2&&s2.ref&&s2.ref.name; tapped=!!(s2&&s2.ref&&s2.ref.name==='Sita'); }
ok('barTapSelects', tapped);
// ◆ drag along the timeline (app axis, also when turned)
const rvN=()=>chars.find(x=>x.name==='Ravi'); HSlayers.select('char', rvN(), true); await sleep(200); MMKeys.refresh(); await sleep(150);
const k0=MMKeys.list().find(k=>k.ref===rvN()); o.keys=MMKeys.list().length; ok('diamondInStudio', !!k0 && !!k0.el.closest('#mmstudio'));
if(k0){ try{ k0.el.scrollIntoView({block:'center',inline:'center'}); }catch(e){} await sleep(250);
  const p=center(k0.el), rot=document.body.classList.contains('x-rot'), d=Math.round(0.45*HS.pps())+3; o.kHit=(document.elementFromPoint(p.x,p.y)||{}).className;
  await __touch('touchStart',[{x:p.x,y:p.y,id:1}]); for(let i=1;i<=8;i++){ const q=d*i/8; await __touch('touchMove',[{x:p.x+(rot?0:q),y:p.y+(rot?q:0),id:1}]); await sleep(16); }
  await __touch('touchEnd',[]); await sleep(300); }
const rv2=rvN()||{}; o.keyAfter=rv2.kf&&rv2.kf.x&&rv2.kf.x[0][0];
ok('diamondDrags', !!(rv2.kf&&rv2.kf.x&&rv2.kf.x[0][0]>0.8&&rv2.kf.x[0][0]<1.3));
// Done → back to the editor layout
$('mmstdone').click(); await sleep(900);
ok('studioClosed', st.hidden===true);
const back=$('tlbox'); o.backParent=back.parentNode.className||back.parentNode.id;
ok('backToV96', back.parentNode===v96Parent && !back.closest('#mmstudio') && back.getBoundingClientRect().height>40);
if(o.land) ok('toolbarBackInRtools', !!document.querySelector('#rtools .x-tlbar'));
// open again + ← cancel also brings it back
$('mmprobtn').click(); await sleep(700); ok('reopenHasTl', !!$('tlbox').closest('#mmstudio'));
$('mmstback').click(); await sleep(900); ok('cancelBack', $('tlbox').parentNode===v96Parent);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0; return o;})()
