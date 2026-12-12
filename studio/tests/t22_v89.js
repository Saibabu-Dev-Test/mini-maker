(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v96: the app now OPENS in landscape; this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (Exit landscape)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v89 test · big project (1:25, ≥14 layer rows like the owner's Auto Director project)
//   (1) v92: a tap on the blank part of a layer row selects only that row's gap (was: picks the layer, v89); the header name picks the layer, nearest in time when the row
//       holds several, with a lit row + header, also with a wobbling finger (v88 stand-in click) and on the header name;
//   (2) the sticky track headers (names, 👁 🔒) and the preview stay perfectly still while the timeline is swiped sideways:
//       header x sampled every animation frame AND inside the scroll event (before any page scroll handler) never changes,
//       the header column is CSS sticky (no transform), and it is not rebuilt during the swipe.
//   MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t22_v89.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
const tlR=()=>$('tl').getBoundingClientRect();
let clicks=0; $('tltrack').addEventListener('click',()=>clicks++,true);
async function jtap(x,y,j){ clicks=0; await __touch('touchStart',[{x,y}]); await sleep(25);
  if(j){ await __touch('touchMove',[{x:x+j*0.5,y:y+j*0.3}]); await sleep(20); await __touch('touchMove',[{x:x+j,y:y+j*0.6}]); await sleep(20); await __touch('touchMove',[{x:x+j*0.6,y:y-j*0.2}]); await sleep(20); }
  await __touch('touchEnd',[]); await sleep(450); }
async function swipe(x0,y0,dx,n,jy){ let x=x0,y=y0; await __touch('touchStart',[{x,y}]); for(let i=0;i<n;i++){ x+=dx; y+=(i%2?jy:-jy); await __touch('touchMove',[{x,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(300); }
// ---- big project: a 1:25 scene, 9 characters + 6 objects, each on its own row (they overlap late in the video), one shared row
$('blank').click(); await sleep(600); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(300);
H.clips()[0].b=85; H.recompute(); H.layoutTL(); await sleep(300);
const base=JSON.stringify(chars[0]);
const CN=['Andhakar','Vajra','Maaya','Kavach','Agni','Bheem','Garuda','Shakti','Veera'];
chars.length=0; CN.forEach((n,i)=>{ const c=JSON.parse(base); c.name=n; c.uid='u89_'+i; delete c.lane; c.a=30+i*2; c.b=80; chars.push(c); });
const ON=['car','tree','rock','house','cloud','sun'];
ON.forEach((t,i)=>{ objs.push({type:t,x:20+i*10,y:40,s:100,layer:'back',a:40+i*2,b:84}); });
// one more object that shares the first object row only by being before it in time (auto-pack puts it on the same row)
objs.push({type:'star',x:50,y:20,s:80,layer:'back',a:20,b:30});
HSlayers.draw(); H.recompute(); H.layoutTL(); await sleep(400);
for(let i=0;i<4;i++){ $('zin').click(); await sleep(120); }
await sleep(700); MMHeads.refresh(); await sleep(200);
const lrows=[...document.querySelectorAll('#tllayers .x-lrow[data-k]')];
o.rows=lrows.length; o.dur=+H.S.duration.toFixed(1); o.trackW=$('tltrack').offsetWidth;
ok('bigProject', lrows.length>=14 && H.S.duration>=84 && $('tltrack').offsetWidth>$('tl').clientWidth*4 && document.querySelectorAll('#tlicons .x-th.is-lay').length>=14);
const hd=document.querySelector('#tlicons'); o.headCss=getComputedStyle(hd).position+'/'+getComputedStyle(hd).transform;
ok('headsSticky', getComputedStyle(hd).position==='sticky' && getComputedStyle(hd).transform==='none' && !hd.style.transform);
// ---- 1 · taps on the blank part of a layer row (its bars are far to the right, off screen)
window.scrollTo(0,1e6); await sleep(300); $('tl').scrollLeft=0; await sleep(200);
const rowOf=ref=>{ const b=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===ref); return b&&b.closest('.x-lrow'); };
const lit=rw=>rw.classList.contains('mmr-lsel') && (()=>{ const top=Math.round(rw.getBoundingClientRect().top), th=[...document.querySelectorAll('#tlicons .x-th.is-pick')]; return th.length===1 && Math.abs(Math.round(th[0].getBoundingClientRect().top)-top)<3; })();
o.taps={};
const picks=[[chars[4],0],[chars[1],8],[chars[7],16],[objs[2],12],[chars[0],3]];
for(const [ref,j] of picks){
  const rw=rowOf(ref); rw.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=0; await sleep(250);
  const r=rw.getBoundingClientRect(), x=Math.min(tlR().right-30, tlR().left+H.LP+60), y=r.top+r.height/2;
  const hit=document.elementFromPoint(x,y);
  await jtap(x,y,j);
  // v92: the blank part of a row now selects ONLY that empty gap on that row (no layer); the header name still picks the layer
  const s=HSlayers.sel(), g=MMR.rowGap(), hl=[...document.querySelectorAll('.mmr-rgap')], good=!s && !!g && g.k===rw.getAttribute('data-k') && hl.length===1 && hl[0].parentNode===rw && clicks===1;
  o.taps[(ref.name||ref.type)+'_j'+j]=[g&&(g.a+'-'+g.b), clicks, rw.className, hit&&(hit.id||hit.tagName)+'.'+hit.className, Math.round(x)+','+Math.round(y)].join('|');
  ok('rowTap_'+(ref.name||ref.type)+'_j'+j, good);
}
// a tap on the header name of a row (the header lets the finger through) picks that row's layer too
{ const rw=rowOf(chars[5]); rw.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=600; await sleep(200);
  const th=[...document.querySelectorAll('#tlicons .x-th.is-lay')].find(d=>Math.abs(d.getBoundingClientRect().top-rw.getBoundingClientRect().top)<3);
  const n=th.querySelector('.x-thn').getBoundingClientRect(); await jtap(n.left+n.width/2, n.top+n.height/2, 6);
  ok('headerNameTap', !!HSlayers.sel() && HSlayers.sel().ref===chars[5] && lit(rw) && clicks===1); }
// a row that holds two layers: the one nearest in time to the tap
{ const rw=rowOf(objs[6]); const shared=rw && rw===rowOf(objs[0]); o.sharedRow=!!shared;
  rw.scrollIntoView({block:'center',inline:'nearest'});
  const at=async(t)=>{ $('tl').scrollLeft=Math.max(0,H.LP+t*H.pps()-tlR().width/2); await sleep(150); const r=rw.getBoundingClientRect(); const x=tlR().left+H.LP+t*H.pps()-$('tl').scrollLeft; const el=document.elementFromPoint(x,r.top+r.height/2); await jtap(x, r.top+r.height/2, 10); return [HSlayers.sel()&&HSlayers.sel().ref, el&&el.className]; };
  const [a,ea]=await at(32); const g1=MMR.rowGap(); const [b,eb]=await at(10); const g2=MMR.rowGap(); o.nearest=[ea,eb, g1&&(g1.a+'-'+g1.b), g2&&(g2.a+'-'+g2.b)];
  ok('sharedRowGaps', shared && !a && !b && !!g1 && g1.a===30 && g1.b===40 && !!g2 && g2.a===0 && g2.b===20); MMR.clearRowGap(); } // v92: gaps on a shared row
// the toolbar Delete then acts on the picked layer (one undo step)
{ const n0=chars.length; const rw=rowOf(chars[8]); rw.scrollIntoView({block:'center',inline:'nearest'}); $('tl').scrollLeft=0; await sleep(150); const r=rw.getBoundingClientRect();
  const th=[...document.querySelectorAll('#tlicons .x-th.is-lay')].find(d=>Math.abs(d.getBoundingClientRect().top-r.top)<3), n=th.querySelector('.x-thn').getBoundingClientRect(); // v92: pick by the header name
  await jtap(n.left+n.width/2, n.top+n.height/2, 5); const ok1=HSlayers.sel()&&HSlayers.sel().ref===chars[8] && !$('tldel').disabled;
  $('tldel').click(); await sleep(500); const ok2=chars.length===n0-1 && !chars.some(c=>c.name==='Veera');
  $('tlundo').click(); await sleep(800); ok('deletePicked', !!(ok1 && ok2 && chars.length===n0)); }
// ---- 2 · swipe the timeline sideways: header column + preview never move
const R=e=>{ const r=e.getBoundingClientRect(); return [r.left,r.top,r.width,r.height].map(v=>Math.round(v*4)/4).join(','); };
async function still(label){
  window.scrollTo(0,1e6); const mid=lrows[Math.min(6,lrows.length-1)]; mid.scrollIntoView({block:'center',inline:'nearest'}); await sleep(300);
  $('tl').scrollLeft=0; await sleep(200);
  const heads=[...document.querySelectorAll('#tlicons .x-th')].filter(d=>{ const r=d.getBoundingClientRect(); return r.bottom>0 && r.top<innerHeight; });
  const xs=heads.map(()=>({})); const pv={}; let frames=0, scrolls=0, on=true;
  const rec=()=>{ heads.forEach((d,i)=>{ xs[i][Math.round(d.getBoundingClientRect().left*4)/4]=1; }); };
  const sc=()=>{ scrolls++; rec(); };
  window.addEventListener('scroll',sc,true); // capture: runs before any scroll handler on #tl
  let muts=0; const mo=new MutationObserver(m=>{ muts+=m.length; }); mo.observe($('tlicons'),{childList:true,subtree:true,attributes:true,attributeFilter:['style']});
  (function f(){ if(!on) return; frames++; rec(); pv[R($('preview'))+' sx'+scrollX+' vv'+Math.round(visualViewport.offsetLeft)]=1; requestAnimationFrame(f); })();
  const T=tlR(), y=mid.getBoundingClientRect().top+mid.getBoundingClientRect().height/2;
  let slMax=0, slMin=1e9; const sw=()=>{ slMax=Math.max(slMax,$('tl').scrollLeft); slMin=Math.min(slMin,$('tl').scrollLeft); };
  for(let k=0;k<3;k++){ await swipe(T.right-30, y, -24, 14, 5); sw(); await swipe(T.right-40, y, -30, 10, 3); sw(); await swipe(T.left+H.LP+20, y, 26, 12, 6); sw(); }
  $('tl').scrollLeft=1e6; await sleep(80); await swipe(T.right-60, y, -25, 12, 4); sw(); // past the end
  $('tl').scrollLeft=0; await sleep(80); await swipe(T.left+H.LP+30, y, 25, 12, 4); sw(); // past the start
  // a fling: programmatic smooth scroll across the whole track
  $('tl').scrollTo({left:$('tltrack').offsetWidth,behavior:'smooth'}); await sleep(900); sw(); $('tl').scrollTo({left:0,behavior:'smooth'}); await sleep(900); sw();
  on=false; window.removeEventListener('scroll',sc,true); mo.disconnect(); await sleep(50);
  const moved=xs.map(x=>Object.keys(x)).filter(k=>k.length!==1);
  o['swipe_'+label]={heads:heads.length, frames, scrolls, range:[slMin,slMax], movedHeads:moved.length, sampleX:Object.keys(xs[0]||{}).slice(0,6), muts, preview:Object.keys(pv)};
  ok('scrolled_'+label, slMax-slMin>400 && scrolls>20);
  ok('headsStill_'+label, heads.length>=3 && moved.length===0);
  ok('headsNotRebuilt_'+label, muts===0);
  ok('previewStill_'+label, Object.keys(pv).length===1 && / sx0 vv0$/.test(Object.keys(pv)[0]));
}
await still('edit');
// with a layer picked (lit row + header) the column stays still too
HSlayers.select('char',chars[2]); await sleep(500); await still('picked');
// headers still sit on their rows after all that
ok('headsInStep', [...document.querySelectorAll('#tllayers .x-lrow[data-k]')].every(rw=>[...document.querySelectorAll('#tlicons .x-th')].some(d=>Math.abs(d.getBoundingClientRect().top-rw.getBoundingClientRect().top)<3 && Math.abs(d.getBoundingClientRect().left-tlR().left)<2)));
// ---- 3 · version
const swt=await (await fetch('sw.js',{cache:'no-store'})).text();
ok('swV89', (+(swt.match(/const C='mm-v(\d+)'/)||[0,0])[1])>=89 && (+(($('appver').textContent.match(/v(\d+)/)||[0,0])[1]))>=89); // v90: accepts ≥ v89
window.scrollTo(0,0);
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
