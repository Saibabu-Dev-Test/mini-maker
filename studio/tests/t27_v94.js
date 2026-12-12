(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v96: the app now OPENS in landscape; this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (Exit landscape)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v94 test · a timeline row shared by several layers (auto-packed) shows a "+N" badge on its header; tapping it opens the
//   sub-timeline sheet: one sub-row per layer (icon, name, 👁, 🔒, 🗑, its bar on the same time scale); tap selects, drag moves,
//   both handles trim, lock stops the drag, hide is per layer, 🗑 deletes (undoable), ✕ / tap outside / Esc close.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t27_v94.js shot.png 412 915   (and 915 412)
//   In portrait it runs again in the v93 CSS-turned landscape (Landscape button).
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
const W0=innerWidth, H0=innerHeight; o.viewport=W0+'x'+H0; const portrait=H0>W0;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id), L=e=>H.lrect(e);
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
H.clips()[0].b=24; H.recompute(); H.layoutTL(); await sleep(300);
const c0=chars[0]; c0.a=3; c0.b=6;
function setup(){ objs.length=0; [['car',2,4],['tree',8,10],['rock',14,16]].forEach(([t,a,b])=>objs.push({type:t,x:30,y:40,s:100,layer:'back',a,b})); HSlayers.draw(); H.recompute(); H.layoutTL(); MMHeads.refresh(); }
const ctr=e=>{ const r=e.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; };
async function tap(e){ const p=ctr(e); await __touch('touchStart',[{x:p.x,y:p.y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(350); }
// drag by dt seconds along the app's time axis (screen y when CSS-turned), from a point inside element e (fx = 0..1 of its width)
async function drag(e, dt, fx){ const r=e.getBoundingClientRect(), rot=HSland.rot(); let x, y;
  if(rot){ x=r.left+r.width/2; y=r.top+r.height*(fx==null?0.5:fx); } else { x=r.left+r.width*(fx==null?0.5:fx); y=r.top+r.height/2; }
  const d=dt*H.pps(); await __touch('touchStart',[{x,y}]); await sleep(40);
  for(let k=1;k<=8;k++){ await __touch('touchMove',[{x:rot?x:x+d*k/8, y:rot?y+d*k/8:y}]); await sleep(25); }
  await __touch('touchEnd',[]); await sleep(450); }
// bring a sub-row bar (or its part) into view inside the sheet's strip before a real touch
const show=e=>{ const b=e.closest('.mms-bar'), w=$('mmsubw'); w.scrollLeft=Math.max(0,b.offsetLeft-(b.parentNode.querySelector('.mms-h').offsetWidth)-30); return e; };
const bar=(ref,sel)=>{ const b=rowFor(ref).querySelector('.mms-bar'+(sel?' '+sel:'')); show(b); return b; };
const sub=()=>$('mmsub'), rows=()=>[...document.querySelectorAll('#mmsub .mms-row')], rowFor=ref=>rows().find(r=>r.querySelector('.mms-bar')._it.ref===ref);
const near=(a,b,t)=>Math.abs(a-b)<=(t||0.06);
async function phase(tag){
  setup(); await sleep(600); window.scrollTo(0,1e6);
  const rw=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===objs[0]).closest('.x-lrow');
  rw.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=0; await sleep(400);
  const th=[...document.querySelectorAll('#tlicons .x-th.is-multi')]; const hd=th[0], bd=hd&&hd.querySelector('.x-thm');
  o['head_'+tag]=hd&&hd.textContent;
  ok('badge_'+tag, th.length===1 && !!bd && bd.textContent==='+2' && /\+2 layers/.test(bd.getAttribute('aria-label')) && getComputedStyle(bd).pointerEvents==='auto');
  ok('headTidy_'+tag, !!hd && !/\+/.test(hd.querySelector('.x-thn').textContent) && L(hd.querySelector('.x-thn')).width>=20 && Math.abs(L(hd).width-H.headW())<1.5 && getComputedStyle(hd.querySelector('s')).display==='none');
  // open with a real tap on the badge
  await tap(bd); await sleep(200);
  const sh=sub(), app=L(document.querySelector('.x-app')), sr=L(sh);
  ok('opens_'+tag, MMSub.isOpen() && !sh.hidden && rows().length===3 && sr.width>app.width-2 && sr.top>=app.top-1 && sr.top+sr.height<=app.top+app.height+1 && sr.height>60);
  ok('rowParts_'+tag, rows().every(r=>!!r.querySelector('s') && r.querySelector('.mms-n').textContent.length>0 && r.querySelectorAll('[data-a]').length===3 && !!r.querySelector('.mms-bar b') && !!r.querySelector('.mms-bar i')));
  const bars=rows().map(r=>r.querySelector('.mms-bar')), pps=H.pps();
  o['bars_'+tag]=bars.map(b=>[Math.round(L(b).left),Math.round(L(b).width)]);
  ok('sameScale_'+tag, bars.every(b=>Math.abs(L(b).width-2*pps)<2) && Math.abs((L(bars[1]).left-L(bars[0]).left)-6*pps)<2 && Math.abs((L(bars[2]).left-L(bars[0]).left)-12*pps)<2);
  const btn=[...sh.querySelectorAll('button')].filter(b=>b.offsetParent!==null); o['btnH_'+tag]=[...new Set(btn.map(b=>Math.round(L(b).height)))];
  ok('compact_'+tag, btn.every(b=>L(b).height>=22 && L(b).height<=32 && parseFloat(getComputedStyle(b).fontSize)<=12.5));
  // tap a layer = selected (main timeline too)
  await tap(bar(objs[1])); await sleep(200);
  ok('tapSelects_'+tag, !!HSlayers.sel() && HSlayers.sel().ref===objs[1] && rowFor(objs[1]).classList.contains('is-sel') && rows().filter(r=>r.classList.contains('is-sel')).length===1);
  // drag it 1 s later (main timeline rules: snapping, undo)
  await drag(bar(objs[1]), 1); o['drag_'+tag]=objs[1].a+'-'+objs[1].b;
  ok('dragMoves_'+tag, near(objs[1].a,9) && near(objs[1].b,11) && near(objs[0].a,2) && near(objs[2].a,14) && MMSub.isOpen());
  ok('barFollows_'+tag, Math.abs((L(rowFor(objs[1]).querySelector('.mms-bar')).left-L(rowFor(objs[0]).querySelector('.mms-bar')).left)-7*pps)<2.5);
  // trim: rock's right handle +1 s, car's left handle +0.5 s
  await drag(bar(objs[2],'i'), 1); o['trimR_'+tag]=objs[2].a+'-'+objs[2].b;
  ok('trimRight_'+tag, near(objs[2].a,14) && near(objs[2].b,17));
  await drag(bar(objs[0],'b'), 0.5); o['trimL_'+tag]=objs[0].a+'-'+objs[0].b;
  ok('trimLeft_'+tag, near(objs[0].a,2.5) && near(objs[0].b,4));
  // 🔒 one layer: no drag; 👁 one layer: only that one hidden
  rowFor(objs[1]).querySelector('[data-a=lock]').click(); await sleep(250);
  const a1=objs[1].a; await drag(bar(objs[1]), 1.5);
  ok('lockStops_'+tag, objs[1].lk===true && objs[1].a===a1 && !objs[0].lk && !objs[2].lk && rowFor(objs[1]).querySelector('[data-a=lock]').getAttribute('aria-pressed')==='true');
  rowFor(objs[1]).querySelector('[data-a=lock]').click(); await sleep(250);
  rowFor(objs[2]).querySelector('[data-a=vis]').click(); await sleep(250);
  ok('hideOne_'+tag, objs[2].hid===true && !objs[0].hid && !objs[1].hid && rowFor(objs[2]).classList.contains('is-off') && !objs[1].lk);
  rowFor(objs[2]).querySelector('[data-a=vis]').click(); await sleep(250); ok('showAgain_'+tag, !objs[2].hid);
  // the strip scrolls with the main timeline
  const w=$('mmsubw'); w.scrollLeft=0; await sleep(100); w.scrollLeft=120; await sleep(150); ok('scrollSync_'+tag, w.scrollLeft>100 && Math.abs($('tl').scrollLeft-w.scrollLeft)<2); w.scrollLeft=0; await sleep(100);
  // 🗑 delete one layer (tap), then close by tapping outside, then Undo brings it back
  const n0=objs.length, car=objs[0]; await tap(rowFor(car).querySelector('[data-a=del]')); await sleep(300);
  ok('deleteOne_'+tag, objs.length===n0-1 && objs.indexOf(car)<0 && rows().length===2 && MMSub.isOpen());
  const bgp=HSland.rot()?{x:innerWidth-20,y:innerHeight/2}:{x:innerWidth/2,y:20}; o['bgHit_'+tag]=document.elementFromPoint(bgp.x,bgp.y)===$('mmsubbg');
  await __touch('touchStart',[{x:bgp.x,y:bgp.y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(400);
  ok('tapOutsideCloses_'+tag, !MMSub.isOpen() && sub().hidden && $('mmsubbg').hidden);
  await sleep(400); $('tlundo').click(); await sleep(800);
  ok('undoDelete_'+tag, objs.length===n0 && objs.some(x=>x.type==='car'));
  // ✕ Close and Esc
  setup(); await sleep(500); let b2=document.querySelector('#tlicons .x-thm'); b2.click(); await sleep(250);
  ok('reopen_'+tag, MMSub.isOpen()); $('mmsubx').click(); await sleep(200); ok('closeBtn_'+tag, !MMSub.isOpen());
  b2=document.querySelector('#tlicons .x-thm'); b2.click(); await sleep(250); document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(200); ok('escCloses_'+tag, !MMSub.isOpen());
  // a row with one layer has no badge
  objs.splice(1,2); HSlayers.draw(); H.layoutTL(); MMHeads.refresh(); await sleep(400);
  ok('noBadgeSingle_'+tag, !document.querySelector('#tlicons .x-thm') && !document.querySelector('#tlicons .x-th.is-multi'));
}
await phase(portrait?'portrait':'land');
if(portrait){ $('rotate').click(); await sleep(1800); ok('turned', HSland.rot()); await phase('turned'); $('landx').click(); await sleep(900); }
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('swV94', (+(swt.match(/const C='mm-v(\d+)'/)||[0,0])[1])>=94 && swt.indexOf('./tlsub.js')>=0 && (+(($('appver').textContent.match(/v(\d+)/)||[0,0])[1]))>=94); // v95: accepts ≥ v94
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
