(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v96: the app now OPENS in landscape; this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (Exit landscape)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v92 test · a tap on the empty part of a layer row selects ONLY that gap (yellow block on that row + "✕ Delete gap" popup);
//   Delete gap removes just that empty time (bars after it on the same row move left, Linked takes a character's voice along,
//   Unlinked does not), nothing is deleted, one undo step; tap the same gap again / elsewhere = let go; header name still picks the layer.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t25_v92.js shot.png 412 900   (and 900 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
const tlR=()=>$('tl').getBoundingClientRect();
let clicks=0; $('tltrack').addEventListener('click',()=>clicks++,true);
async function jtap(x,y,j){ clicks=0; await __touch('touchStart',[{x,y}]); await sleep(25);
  if(j){ await __touch('touchMove',[{x:x+j*0.5,y:y+j*0.3}]); await sleep(20); await __touch('touchMove',[{x:x+j,y:y+j*0.6}]); await sleep(20); }
  await __touch('touchEnd',[]); await sleep(450); }
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
H.clips()[0].b=24; H.recompute(); H.layoutTL(); await sleep(300);
const c0=chars[0]; c0.a=3; c0.b=6; c0.uid=c0.uid||'u92';
window.lines=window.lines||[]; lines.length=0; lines.push({cid:c0.uid,text:'Hello there',a:3.5,b:5});
objs.length=0; [['car',2,4],['tree',8,10],['rock',14,16]].forEach(([t,a,b])=>objs.push({type:t,x:30,y:40,s:100,layer:'back',a,b}));
HSlayers.draw(); H.recompute(); H.layoutTL(); await sleep(500); MMHeads.refresh(); await sleep(200);
const rowOf=ref=>{ const b=[...document.querySelectorAll('#tllayers .x-lbar, #tlaudio .x-lbar')].find(b=>b._it&&b._it.ref===ref); return b&&b.closest('.x-lrow'); };
const orow=rowOf(objs[0]); ok('sharedObjRow', !!orow && orow===rowOf(objs[1]) && orow===rowOf(objs[2]));
window.scrollTo(0,1e6); await sleep(200);
const X=t=>tlR().left+H.LP+t*H.pps()-$('tl').scrollLeft;
async function tapRow(ref,t,j){ const rw=rowOf(ref); rw.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=Math.max(0,H.LP+t*H.pps()-tlR().width/2); await sleep(200); const r=rw.getBoundingClientRect(); await jtap(X(t), r.top+r.height/2, j||0); return rw; }
const times=()=>objs.map(x=>x.a+'-'+x.b).join(',');
// 1 · gap between car (2-4) and tree (8-10)
let rw=await tapRow(objs[0],6,10);
let g=MMR.rowGap(); o.gap1=g; const hl=[...document.querySelectorAll('.mmr-rgap')];
ok('gapSelected', !!g && Math.abs(g.a-4)<0.01 && Math.abs(g.b-8)<0.01 && !g.tail);
ok('onlyThatGapLit', hl.length===1 && hl[0].parentNode===rw && Math.abs(hl[0].getBoundingClientRect().width-4*H.pps())<3 && !rw.classList.contains('mmr-lsel'));
ok('noLayerPicked', !HSlayers.sel() && !(HSalane.sel()) && clicks===1);
const pop=$('mmrgpop'); ok('popupShown', !!pop && !pop.hidden && pop.getBoundingClientRect().width>40 && !$('mmrgdel').disabled);
// 2 · Delete gap: tree + rock move left by 4 s, car / character / clip untouched, nothing deleted
const before={t:times(), c:c0.a+'-'+c0.b, n:objs.length+'/'+chars.length, d:H.clips()[0].b};
const pr=$('mmrgdel').getBoundingClientRect(); await jtap(pr.left+pr.width/2, pr.top+pr.height/2, 4); await sleep(300);
o.after=times(); ok('gapDeleted', times()==='2-4,4-6,10-12' && chars[0].a===3 && chars[0].b===6 && objs.length===3 && chars.length===1 && H.clips()[0].b===before.d && !MMR.rowGap());
await sleep(500); $('tlundo').click(); await sleep(800);
ok('undo', times()===before.t); $('tlredo').click(); await sleep(800); ok('redo', times()==='2-4,4-6,10-12'); $('tlundo').click(); await sleep(800);
// 3 · gap before the first bar (0-2)
await tapRow(objs[0],1,6); g=MMR.rowGap(); ok('gapBefore', !!g && g.a===0 && Math.abs(g.b-2)<0.01);
MMR.deleteRowGap(); await sleep(400); ok('deleteBefore', times()==='0-2,6-8,12-14'); await sleep(400); $('tlundo').click(); await sleep(800); ok('undoBefore', times()===before.t);
// 4 · tap the same gap again = let go; tap a clip = let go
await tapRow(objs[0],12,0); ok('gapB', !!MMR.rowGap() && Math.abs(MMR.rowGap().a-10)<0.01);
await tapRow(objs[0],12.5,5); ok('sameTapLetsGo', !MMR.rowGap() && document.querySelectorAll('.mmr-rgap').length===0 && $('mmrgpop').hidden);
await tapRow(objs[0],12,0); ok('gapAgain', !!MMR.rowGap());
{ const cb=$('tlclips').children[0].getBoundingClientRect(); window.scrollTo(0,1e6); await sleep(100); const cr=$('tlclips').children[0].getBoundingClientRect(); await jtap(Math.max(cr.left,tlR().left+H.LP)+20, cr.top+cr.height/2, 0); }
ok('elsewhereLetsGo', !MMR.rowGap() && $('mmrgpop').hidden);
// 5 · trailing gap: selectable, Delete gap off, nothing moves
await tapRow(objs[0],20,0); g=MMR.rowGap(); ok('tailGap', !!g && g.tail && $('mmrgdel').disabled); MMR.deleteRowGap(); await sleep(300); ok('tailNoChange', times()===before.t); MMR.clearRowGap();
// 6 · Linked: deleting the gap before the character moves its voice line too; Unlinked moves only the character
MMR.link(true); await tapRow(chars[0],1.5,6); g=MMR.rowGap(); ok('charGap', !!g && g.a===0 && g.b===3);
MMR.deleteRowGap(); await sleep(400); o.linked=[chars[0].a,chars[0].b,lines[0].a,lines[0].b]; ok('linkedMovesVoice', chars[0].a===0 && chars[0].b===3 && lines[0].a===0.5 && lines[0].b===2 && times()===before.t);
await sleep(400); $('tlundo').click(); await sleep(800); ok('undoLinked', chars[0].a===3 && lines[0].a===3.5);
MMR.link(false); await tapRow(chars[0],1.5,0); MMR.deleteRowGap(); await sleep(400); o.unlinked=[chars[0].a,chars[0].b,lines[0].a]; ok('unlinkedOnlyRow', chars[0].a===0 && chars[0].b===3 && lines[0].a===3.5);
await sleep(400); $('tlundo').click(); await sleep(800); MMR.link(true);
// 7 · the header name still picks the layer
{ const r2=rowOf(objs[1]); r2.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=300; await sleep(200);
  const th=[...document.querySelectorAll('#tlicons .x-th.is-lay')].find(d=>Math.abs(d.getBoundingClientRect().top-r2.getBoundingClientRect().top)<3);
  const n=th.querySelector('.x-thn').getBoundingClientRect(); await jtap(n.left+n.width/2, n.top+n.height/2, 5);
  ok('headerPicksLayer', !!HSlayers.sel() && objs.indexOf(HSlayers.sel().ref)>=0 && !MMR.rowGap()); }
// 8 · version
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('swV92', (+(swt.match(/const C='mm-v(\d+)'/)||[0,0])[1])>=92 && (+(($('appver').textContent.match(/v(\d+)/)||[0,0])[1]))>=92);
window.scrollTo(0,1e6); await sleep(100); await tapRow(objs[0],6,0); await sleep(200);
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
