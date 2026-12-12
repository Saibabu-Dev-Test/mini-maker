(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v95 test · (1) landscape editor: LEFT column = preview at the top (70-75 % of the column), play row under it, then the
//   editing timeline (toolbar, headers, rows) in the rest; RIGHT column = top bar, project bar, tabs, panels in SMALL size
//   (controls <= 30 px tall, text <= 12.5 px); ✕ Exit on the preview; headers / row-gap taps / v94 sheet still line up.
//   (2) "＋ New project" in the project bar: one tap, no dialog, the open project goes to Drafts, a blank "Movie N" opens,
//   the old one reopens from Drafts with its content.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t28_v95.js shot.png 915 412   (and 412 915 = turned, 1280 720)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
const W0=innerWidth, H0=innerHeight; o.viewport=W0+'x'+H0; const portrait=H0>W0, big=W0>=1000;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
const L=e=>H.lrect(e), vis=e=>!!e && e.offsetParent!==null && getComputedStyle(e).visibility!=='hidden' && getComputedStyle(e).display!=='none';
const scr=(ax,ay)=>HSland.rot()?{x:innerWidth-ay,y:ax}:{x:ax,y:ay};
async function tapAt(ax,ay){ const p=scr(ax,ay); await __touch('touchStart',[p]); await sleep(40); await __touch('touchEnd',[]); }
// blank mode: the button is there before anything is added
ok('newBtnBlank', vis($('pjnew1')) && /New project/.test($('pjnew1').textContent));
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
H.clips()[0].b=20; H.recompute(); objs.length=0; [['car',2,4],['tree',8,10]].forEach(([t,a,b])=>objs.push({type:t,x:30,y:40,s:100,layer:'back',a,b}));
HSlayers.draw(); H.recompute(); H.layoutTL(); await sleep(500);
$('pjname').value='Old95'; $('pjname').dispatchEvent(new Event('change',{bubbles:true})); await sleep(300);
ok('newBtnPortraitOrNow', vis($('pjnew1')) && L($('pjnew1')).height<=30.5);
// ---------- 1 · landscape layout ----------
if(!HSland.on()){ $('rotate').click(); await sleep(2000); }
ok('land', document.body.classList.contains('x-land'));
if(portrait) ok('turned', HSland.rot());
function measure(tag){
  const sk=document.querySelector('.x-sticky'), st=L($('stage')), pv=L($('preview')), col=L(sk), pl=L($('play')), tb=L($('tlbox')), app=L(document.querySelector('.x-app'));
  const rgt=L(document.querySelector('.x-right')), bar=L(document.querySelector('.x-bar'));
  o['m_'+tag]={app:[app.width,app.height],col:[col.left,col.top,col.width,col.height],pv:[pv.left,pv.top,pv.width,pv.height],play:[pl.top,pl.height],tl:[tb.left,tb.top,tb.width,tb.height],right:[rgt.left,rgt.width]}.valueOf();
  Object.keys(o['m_'+tag]).forEach(k=>o['m_'+tag][k]=o['m_'+tag][k].map(Math.round));
  ok('tlInLeft_'+tag, $('tlbox').parentNode===sk && tb.left<pv.left+pv.width && tb.left+tb.width<=col.left+col.width+1);
  ok('previewTop_'+tag, pv.top-col.top<6 && st.top-col.top<2);
  const fr=pv.height/col.height; o['pvFrac_'+tag]=+fr.toFixed(3);
  if(!big) ok('previewHeight_'+tag, fr>=0.68 && fr<=0.755 /* v96: 70 % (was 72 %) */ && pv.width>col.width*0.7);
  else ok('previewBig_'+tag, pv.width>=col.width-2 || fr>=0.70);
  ok('leftWide_'+tag, col.width>app.width*0.58 && col.width<app.width*0.68);
  ok('playUnder_'+tag, /* v96 rule: the play row is a pop-up bar ON the video and the timeline starts right under the video */ pl.top>=pv.top-1 && pl.top+pl.height<=pv.top+pv.height+1 && tb.top>=st.top+st.height-1 && tb.top-(st.top+st.height)<14);
  ok('tlFillsRest_'+tag, tb.top+tb.height<=col.top+col.height+1.5 && tb.height>=(big?60:col.height*0.15) && vis($('tldel')) && vis($('zin')));
  ok('rightCol_'+tag, rgt.left>=col.left+col.width-1 && bar.left>=col.left+col.width-1 && vis(document.querySelector('.x-tabs')) && getComputedStyle(document.querySelector('.x-right')).overflowY==='auto');
  ok('exitOnPreview_'+tag, /* v97 rule: the editor is ALWAYS landscape, so NO ✕ Exit chip on the preview and no Landscape / Exit landscape button (was: ✕ Exit inside the preview) */ !vis($('landx')) && !vis($('rotate')) && HSland.on());
  // small controls in the right column
  const els=[...document.querySelectorAll('.x-left > .x-bar *, .x-left > .x-home *, .x-right *')].filter(e=>e.matches('.x-btn,.x-tab,select,.x-lab,summary,.x-pill,input[type=text]') && !e.closest('.x-tl,.x-th') && vis(e) && e.offsetHeight>0);
  const big1=els.filter(e=>{ const fs=parseFloat(getComputedStyle(e).fontSize), icon=e.matches('.x-btn--icon'); return e.offsetHeight>30.5 || fs>(icon?14:12.5); });
  o['bigCtl_'+tag]=big1.slice(0,6).map(e=>(e.id||e.className||e.tagName)+':'+e.offsetHeight+'/'+getComputedStyle(e).fontSize);
  o['nCtl_'+tag]=els.length;
  ok('rightSmall_'+tag, els.length>15 && big1.length===0);
  ok('newBtnLand_'+tag, vis($('pjnew1')) && $('pjnew1').offsetHeight<=30.5);
  ok('noWidePage_'+tag, document.documentElement.scrollWidth<=innerWidth+1 && document.body.scrollWidth<=innerWidth+1);
}
measure(portrait?'turned':'land');
// timeline headers line up and a row-gap tap works in the new place
MMHeads.refresh(); await sleep(400);
const rows=[...document.querySelectorAll('#tllayers .x-lrow[data-k]')];
ok('headsInStep', rows.length>=2 && rows.every(rw=>[...document.querySelectorAll('#tlicons .x-th')].some(d=>Math.abs(L(d).top-L(rw).top)<3)));
{ const rw=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===objs[0]).closest('.x-lrow');
  rw.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=0; await sleep(300);
  const tbr=L($('tlbox')), rr=L(rw); o.rowInView=[Math.round(rr.top),Math.round(tbr.top),Math.round(tbr.height)];
  await tapAt(L($('tltrack')).left+H.LP+6*H.pps(), rr.top+rr.height/2); await sleep(500);
  const g=MMR.rowGap(); o.gapTap=g&&(g.a+'-'+g.b);
  ok('rowGapTap', !!g && Math.abs(g.a-4)<0.01 && Math.abs(g.b-8)<0.01); MMR.clearRowGap(); await sleep(200);
  // v94 sheet from the +N badge (real tap)
  const bd=document.querySelector('#tlicons .x-thm');
  if(bd){ const r=L(bd); await tapAt(r.left+r.width/2, r.top+r.height/2); await sleep(400); }
  ok('subSheetOpens', !!bd && MMSub.isOpen()); if(MMSub.isOpen()){ $('mmsubx').click(); await sleep(200); } }
// a bar tap selects that layer
{ const b=[...document.querySelectorAll('#tllayers .x-lbar')].find(x=>x._it&&x._it.ref===objs[1]); $('tl').scrollLeft=0; b.scrollIntoView({block:'center',inline:'center'}); await sleep(300);
  const r=L(b); await tapAt(r.left+r.width/2, r.top+r.height/2); await sleep(500);
  ok('barTapSelects', !!HSlayers.sel()); }
$('play').click(); await sleep(400); const pl=H.S.playing; $('play').click(); await sleep(200); ok('playWorks', pl===true && !H.S.playing);
if(portrait){ // the phone is turned: drawn straight, same layout
  await __vp(H0,W0); await sleep(1200); ok('straightAfterTurn', !HSland.rot()); measure('turnedPhone');
  await __vp(W0,H0); await sleep(1200); ok('turnedAgain', HSland.rot());
}
// ---------- 2 · ＋ New project (one tap, no dialog) ----------
const drafts=()=>[...document.querySelectorAll('#drgrid li[data-did]')];
async function drShow(){ HSdrafts.open(); await sleep(900); }
const nD0=drafts().length;
$('pjnew1').click(); await sleep(400); ok('noDialog', $('npdlg').hidden);
await sleep(3600);
ok('newBlank', H.clips().length===0 && chars.length===0 && objs.length===0 && H.S.music.length===0 && H.S.fx.length===0 && !(window.lines||[]).some(l=>l&&l.text) && /^Movie \d+$/.test($('pjname').value) && $('tlundo').disabled && MMBlank.on());
o.newName=$('pjname').value;
ok('newBtnStillThere', vis($('pjnew1')));
await drShow(); const dl=drafts(); o.drafts=dl.map(li=>li.textContent.slice(0,30));
ok('oldInDrafts', dl.some(li=>/Old95/.test(li.textContent)));
// tapping again on an empty project saves nothing new
const nD1=drafts().length; HSdrafts.close(); await sleep(300); $('pjnew1').click(); await sleep(4200); await drShow(); ok('emptyNotSaved', drafts().length===nD1 && MMBlank.on());
// reopen the old one
{ const li=drafts().find(x=>/Old95/.test(x.textContent)); li.querySelector('[data-dr="open"]').click(); await sleep(3500); HSdrafts.close(); await sleep(300);
  o.reopened=[$('pjname').value,H.clips().length,chars.length,objs.length];
  ok('reopenOld', $('pjname').value==='Old95' && H.clips().length===1 && chars.length===1 && objs.length===2); }
if(document.body.classList.contains('x-land')){ await sleep(500); H.layoutTL(); }
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('swV95', /const C='mm-v(\d+)'/.test(swt) && +RegExp.$1>=95 && /v9[5-9]/.test($('appver').textContent)); // v96: ≥ v95
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
