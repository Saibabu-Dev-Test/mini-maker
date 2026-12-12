(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v80 test · run at 412x915 (portrait) and 915x412 (landscape), on the editor and on the Studio page:
//   python3 studio/tests/run.py studio/index.html studio/tests/t13_v80.js shot.png 412 915   (and 915 412)
//   python3 studio/tests/run.py index.html studio/tests/t13_v80.js shot.png 412 915
//   python3 studio/tests/run.py index.html studio/tests/t13_v80.js shot.png 915 412
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
// v98 (missed at v96/v97): the editor OPENS in landscape (always, v97); this older test checks the pre-v96 start state
//   (portrait editor, or the auto landscape in a short landscape window), so leave the launch landscape first (HSland.exit() test hook),
//   as t14/t18/t21/t23/t24 already do. On the Studio page HSland does not exist and nothing changes.
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
async function studioUI(fw, touch){
  const SD=fw.ST, fd=fw.document, R=id=>fd.getElementById(id).getBoundingClientRect();
  const chip=[...fd.querySelectorAll('#elay .b')].find(b=>/Cube/.test(b.textContent));
  if(!chip){ fails.push('studioNoCube'); return; }
  if(touch){ const cr=chip.getBoundingClientRect(); await __touch('touchStart',[{x:cr.left+cr.width/2,y:cr.top+cr.height/2}]); await sleep(50); await __touch('touchEnd',[]); } else chip.click();
  await sleep(400);
  const er=fd.getElementById('erow'); o.stRow=[...er.children].map(b=>b.textContent).join(' · ');
  ok('studioSelect', !!(SD.sel&&SD.sel.userData.st.name==='Cube'));
  ok('studioRow', er.children.length>=6 && er.scrollHeight<=er.clientHeight+2 && fw.getComputedStyle(er).flexWrap==='nowrap' && fw.getComputedStyle(er).overflowX==='auto');
  ok('studioLayersBelow', R('tbar').bottom<=R('erow').top+1 && R('erow').bottom<=R('elay').top+1);
  er.children[0].click(); await sleep(300); o.stTitles=[...er.children].map(b=>b.textContent).slice(0,8).join(' · ');
  ok('studioTitlesOnly', fd.getElementById('edet').children.length===0 && er.children.length>3);
  er.children[1].click(); await sleep(300); const n1=fd.getElementById('edet').querySelectorAll('.sec').length; er.children[2].click(); await sleep(300);
  ok('studioOneGroup', n1===1 && fd.getElementById('edet').querySelectorAll('.sec').length===1 && fd.getElementById('edet').querySelectorAll('input,select,button').length>0);
  const vp=R('vp'); o.stViewport=Math.round(vp.width)+'x'+Math.round(vp.height); ok('studioViewportVisible', vp.height>=80);
}
if(window.ST&&!window.MMScript){ for(let i=0;i<60&&!ST.edrow;i++) await sleep(200); await sleep(500); try{ await studioUI(window,true); }catch(e){ fails.push('exception: '+e); } o.fails=fails; o.pass=fails.length===0; return o; }
try{
const closeSheets=()=>document.querySelectorAll('.x-scsheet button').forEach(b=>{ if(/^Close$/.test(b.textContent.trim())) b.click(); });
const tap=async(el,dx)=>{ await sleep(400); el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}); await sleep(300); const r=el.getBoundingClientRect(); let x=r.left+(dx!=null?dx:r.width/2); const y=r.top+r.height/2; const cb=(el.closest('.x-tl')||document.documentElement).getBoundingClientRect(), hw=(el.closest('.x-tl')&&window.HS&&HS.headW)?HS.headW():0, vl=Math.max(r.left,cb.left+hw,0), vr=Math.min(r.right,cb.right,innerWidth); x=Math.max(vl+Math.min(24,(vr-vl)/2),Math.min(x,vr-Math.min(10,(vr-vl)/2))); const hit=document.elementFromPoint(x,y); (o.hits=o.hits||[]).push((el.contains(hit)?'ok:':'MISS:')+(hit&&(hit.tagName+'#'+hit.id+'.'+hit.className))+' @'+Math.round(x)+','+Math.round(y)+' r='+[r.left,r.top,r.right,r.bottom].map(Math.round)); await __touch('touchStart',[{x,y}]); await sleep(50); await __touch('touchEnd',[]); await sleep(250); };
// v98: since v86/v89 the sticky track-header column (names, +N badge, 👁/🔒; HS.headW() px) covers the left of the timeline,
//   so a tap on a bar that starts under it must land right of the column (it tapped the v94 "+N" badge = sub-timeline sheet)
const drag=async(el,px,dx0)=>{ await sleep(600); el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}); await sleep(300); const r=el.getBoundingClientRect(); const x=r.left+(dx0!=null?dx0:r.width*0.6), y=r.top+r.height/2; const hit=document.elementFromPoint(x,y); (o.hits=o.hits||[]).push('drag '+(el.contains(hit)?'ok:':'MISS:')+(hit&&hit.className)); await __touch('touchStart',[{x,y}]); for(let k=1;k<=10;k++){ await __touch('touchMove',[{x:x+k*px/10,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(300); };

const M=MMScript, S=M.state(); S.voice=false;
/* ---- 1 + 2 + 3: Auto Director story -> 3D build ---- */
document.getElementById('tab-director').click(); await sleep(300);
const D=MMDIR.state(); D.mode='3d';
const story='At rathri on the city road a robot attacks. Ravi punches the robot. Ravi kicks the robot. Sita runs to Ravi. Ravi blasts the robot with energy. The robot explodes. Sita jumps. Ravi flies up.';
const pl=MMDIR.offline(story,[]);
o.plan=pl.scenes.map(s=>s.place+'/'+s.time+': '+s.shots.map(b=>b.who+':'+(b.action||'')+':'+(b.vfx||[]).join('+')+':'+b.camera).join(' | ')).join(' || ');
const acts=[].concat(...pl.scenes.map(s=>s.shots.map(b=>b.action)));
ok('planActions', ['Punch','Kick','Run','Punch R','Jump','Fly'].every(a=>acts.includes(a)));
ok('planNight', pl.scenes.every(s=>s.time==='night'));
ok('teluguWords', MMDIR.offline('Ravi robot ni guddadu. Ravi thannadu. Sita parigettindi. Ravi Sita.',[]).scenes[0].shots.map(b=>b.action).join(',')==='Punch,Kick,Run');
ok('scriptWords', ['(Ravi punches the robot)','(Ravi kicks)','(Sita runs)','(Ravi fights)'].map(t=>{ const s0=M.empty(); S.scenes=[s0]; s0.src='EXT. PARK - DAY\n\n'+t.slice(1,-1)+'.'; const r=M.reparse(0); return (r.items.find(i=>i.kind==='action')||{}).act; }).join(',')==='Punch,Kick,Run,Fight');
MMDIR.setPlan(pl,'test'); const built=await MMDIR.build(MMDIR.state().plan,'replace'); ok('built', built===true);
for(let i=0;i<160 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
ok('ready3d', !!(window.HS3D&&HS3D.ready())); closeSheets();
const H=HS, m=HS3D.mod(); window.__mm3dProbe=1;
const rav=window.chars.find(c=>c.name==='Ravi'), sit=window.chars.find(c=>c.name==='Sita');
const pose=async(c,act)=>{ const s=charSteps(c).find(x=>x.act===act); if(!s) return null; const t=c.a+(s.from+s.to)/2; H.seek(t); m.invalidate(); H.drawNow(); await sleep(120); const p=m.probe(c); return p&&{acts:p.acts.join('+'),pel:p.pelvis}; };
const P={punch:await pose(rav,'Punch'),kick:await pose(rav,'Kick'),blast:await pose(rav,'Punch R'),fly:await pose(rav,'Fly'),run:await pose(sit,'Run'),jump:await pose(sit,'Jump')};
o.poses=JSON.stringify(P);
ok('3dPunch', !!P.punch && /Punch_/.test(P.punch.acts)); ok('3dKick', !!P.kick && /Shield/.test(P.kick.acts)); ok('3dBlast', !!P.blast && /Punch_Cross/.test(P.blast.acts));
ok('3dRun', !!P.run && /Jog_Fwd/.test(P.run.acts)); ok('3dFly', !!P.fly && P.fly.pel[1]>1.2); ok('3dJump', !!P.jump && /Jump/.test(P.jump.acts));
const hx=(window.objs||[]).filter(x=>String(x.type).indexOf('pro_hx_')===0).map(x=>x.type.slice(7)); o.heroFx=hx.join(',');
ok('heroFx', ['impact','blast','shock'].every(k=>hx.includes(k)));
// 2: night sky + night lighting behind / over the 3D set
const cl=H.clips(); o.clipBg=cl.map(c=>c.bg).join(',');
const fr=async(t,W,Hh)=>{ const cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const g=cv.getContext('2d',{willReadFrequently:true}); H.render(g,W,Hh,t); await sleep(50); H.render(g,W,Hh,t); return g; };
const top=(g)=>{ const d=g.getImageData(0,0,g.canvas.width,6).data; let s=[0,0,0]; for(let k=0;k<d.length;k+=4){ s[0]+=d[k]; s[1]+=d[k+1]; s[2]+=d[k+2]; } const n=d.length/4; return s.map(v=>Math.round(v/n)); };
ok('nightClip', cl.every(c=>c.bg==='night')); o.skyTod=window.HSskyTod(1); ok('skyTodNight', o.skyTod==='night');
// a park at night (open sky): the top of the frame must be a dark night sky, not the day blue
MMDIR.setPlan(MMDIR.offline('Ravi walks in the park at night. Ravi waves. Ravi dances.',[]),'test'); await MMDIR.build(MMDIR.state().plan,'replace'); await sleep(400); closeSheets();
let g=await fr(1.0,320,180); o.parkNightTop=top(g).join(','); ok('parkNightSky', top(g)[2]<90 && top(g)[0]<60);
MMDIR.setPlan(MMDIR.offline('Ravi walks in the park in the morning. Ravi waves. Ravi dances.',[]),'test'); await MMDIR.build(MMDIR.state().plan,'replace'); await sleep(400); closeSheets();
g=await fr(1.0,320,180); o.parkDayTop=top(g).join(','); ok('parkDaySky', top(g)[2]>150);
// 3: camera keys from the plan move the real 3D camera (same frame with and without the keys differs)
MMDIR.setPlan(pl,'test'); await MMDIR.build(MMDIR.state().plan,'replace'); await sleep(400); closeSheets();
const ck=H.S.v3.ck||{}; o.camKeys=Object.keys(ck).map(k=>k+':'+ck[k].length).join(',');
ok('camKeysAllShots', (ck.z||[]).length>=6 && (ck.o||[]).length>=3 && (ck.h||[]).length>=3);
const rv2=window.chars.find(c=>c.name==='Ravi'); const ps=charSteps(rv2).find(x=>x.act==='Kick'); const tk=rv2.a+ps.from+(ps.to-ps.from)*0.7;
H.seek(tk); o.camAt=JSON.stringify(HSproCam());
const A=(await fr(tk,320,180)).getImageData(0,0,320,180).data; H.S.v3.ck={}; m.invalidate(); const B=(await fr(tk,320,180)).getImageData(0,0,320,180).data; H.S.v3.ck=ck; m.invalidate();
let df=0; for(let k=0;k<A.length;k+=4) df+=Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1]); o.camDiff=+(df/A.length).toFixed(2); ok('camMoves', o.camDiff>1);
// export uses the same render(t): HQ flag on, same frame again
H.S.hq=true; const E=(await fr(tk,320,180)).getImageData(0,0,320,180).data; H.S.hq=false; let de=0; for(let k=0;k<A.length;k+=4) de+=Math.abs(A[k]-E[k]); o.exportVsPreview=+(de/(A.length/4)).toFixed(2); ok('exportCam', o.exportVsPreview<12);

/* ---- 4: audio bars on the timeline: tap selects, touch-drag moves (music, SFX, voice) ---- */
S.mode3d=true; S.scenes=[M.empty()]; S.scenes[0].src='EXT. PARK - DAY\n\nRAVI\nHello friends!\n\nSITA\nHi Ravi, how are you today?';
M.reparse(0); try{M.view();}catch(e){} document.querySelectorAll('textarea[data-src="0"]').forEach(t=>t.value=S.scenes[0].src); await M.buildAll(); for(let i=0;i<120 && (M.busy()||!H.clips().length);i++) await sleep(250); closeSheets();
H.S.music=(H.S.music||[]).filter(x=>!x.dir); const buf=await H.genTrack('happy',0); H.S.music.push({id:H.S.seq++,name:'Happy 1',buf,start:1,end:4,vol:0.7,fade:false,loop:true}); H.listMusic();
H.S.sfx={auto:false,vol:0.6,items:[{t:2,type:'Punch',vol:1}]};
document.getElementById('tab-edit').click(); H.layoutTL(); await sleep(500);
const aud=[];
for(const kind of ['mus','sfx','voc']){
  let b=[...document.querySelectorAll('#tlaudio .x-lbar')].find(x=>x._it.kind===kind); if(!b){ aud.push(kind+':missing'); fails.push('audio_'+kind); continue; }
  const ref=b._it.ref, val=()=>kind==='mus'?ref.start:kind==='sfx'?ref.t:ref.a, v0=val();
  await tap(b, b.getBoundingClientRect().width*0.6); const selA=((document.querySelector('#tlaudio .x-lbar.is-sel')||{})._it||{}).ref===ref;
  b=[...document.querySelectorAll('#tlaudio .x-lbar')].find(x=>x._it.ref===ref); await drag(b,60); const v1=val();
  aud.push(kind+': sel='+selA+' '+v0+'->'+v1); if(!(selA && v1>v0+0.5)) fails.push('audio_'+kind);
}
o.audio=aud.join(' | ');

/* ---- 5: 3D timeline UI: one tap = one row of options, Edit = titles only, title = that group's controls ---- */
const sheet=document.getElementById('tlsheet'), row=document.getElementById('mmorow');
if(!sheet.hidden) document.getElementById('tlshclose').click(); await sleep(200);
const cbar=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.kind==='char'); await tap(cbar, Math.min(40,cbar.getBoundingClientRect().width/2)); await sleep(500);
const clickRow=t=>{ const b=[...row.children].find(x=>x.textContent===t); if(b) b.click(); else fails.push('noRow:'+t); };
const rowBtns=()=>[...row.children].map(b=>b.textContent);
o.uiRow=rowBtns().join(' · '); const rr=row.getBoundingClientRect();
ok('uiOneTap', !sheet.hidden && MMtlrow.state().on && MMtlrow.state().mode==='opts');
ok('uiOneLine', rr.height<60 && getComputedStyle(row).flexWrap==='nowrap' && getComputedStyle(row).overflowX==='auto' && rowBtns().length>=4);
const visCtl=()=>[...document.querySelectorAll('#tlsheet input,#tlsheet select,#tlsheet button')].filter(e=>e.offsetParent!==null&&!row.contains(e)&&e.id!=='tlshclose').length;
ok('uiOptsNoControls', visCtl()===0);
// swipe the row right-to-left
const sl0=row.scrollLeft; { const r=row.getBoundingClientRect(), y=r.top+r.height/2; await __touch('touchStart',[{x:r.right-20,y}]); for(let k=1;k<=8;k++){ await __touch('touchMove',[{x:r.right-20-k*25,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(400); }
o.rowSwipe=sl0+'->'+Math.round(row.scrollLeft)+' ('+row.scrollWidth+'/'+row.clientWidth+')'; ok('uiSwipe', row.scrollWidth<=row.clientWidth || row.scrollLeft>sl0);
row.scrollLeft=0; row.querySelector('[data-mmo="edit"]').click(); await sleep(250);
o.uiTitles=rowBtns().join(' · '); ok('uiTitlesOnly', visCtl()===0 && rowBtns().includes('Fight') && rowBtns().includes('Size & position'));
clickRow('Fight'); await sleep(250);
const vb=[...document.querySelectorAll('#cebox button')].filter(e=>e.offsetParent!==null).map(b=>b.textContent); o.uiFight=vb.join(',');
ok('uiGroupOpen', vb.includes('Punch') && vb.includes('Kick') && !vb.includes('Wave') && !vb.includes('Flip'));
clickRow('Size & position'); await sleep(250);
const vi=[...document.querySelectorAll('#cebox input')].filter(e=>e.offsetParent!==null).map(i=>i.dataset.ce); o.uiSize=vi.join(',');
ok('uiOneGroup', vi.join(',')==='sz,x,y,op' && ![...document.querySelectorAll('#cebox button')].some(e=>e.offsetParent!==null&&e.textContent==='Punch'));
// a slider in the open group still edits the character
const sz=document.querySelector('#cebox input[data-ce="sz"]'), c0=window.chars.find(c=>c.uid===HSlayers.sel().ref.uid), s0=c0.sz||100; sz.value=150; sz.dispatchEvent(new Event('input',{bubbles:true})); await sleep(100); ok('uiControlWorks', +c0.sz===150); sz.value=s0; sz.dispatchEvent(new Event('input',{bubbles:true}));
// layers sit below the timeline strip
const tc=document.getElementById('tlclips').getBoundingClientRect(), tlay=document.getElementById('tllayers').getBoundingClientRect(); ok('uiLayersBelow', tlay.top>=tc.bottom-1);
// a clip: quick row + titles from the clip groups
document.getElementById('tlshclose').click(); await sleep(150); await tap(document.querySelector('#tlclips .x-clip'), 20); await sleep(500);
o.uiClipRow=rowBtns().join(' · '); row.querySelector('[data-mmo="edit"]').click(); await sleep(250); o.uiClipTitles=rowBtns().join(' · ');
ok('uiClip', /Split/.test(o.uiClipRow) && /Background/.test(o.uiClipTitles) && visCtl()===0);
document.getElementById('tlshclose').click(); await sleep(150);
// 2D projects keep the old sheet
H.S.v3.on=false; MMtlrow.apply(); await sleep(100); ok('ui2dUnchanged', !document.getElementById('tlsheet').classList.contains('mm-h3')); H.S.v3.on=true;

/* ---- 6: 3D Studio: option row + layers under its timeline ---- */
if(window.HS3DSTUDIO){
  HS3DSTUDIO.open(); let fw=null; for(let i=0;i<120;i++){ const f=document.querySelector('iframe'); fw=f&&f.contentWindow; if(fw&&fw.ST&&fw.ST.ready&&fw.ST.edrow) break; await sleep(250); }
  if(!fw||!fw.ST||!fw.ST.edrow) fails.push('studioLoad'); else { await sleep(800); await studioUI(fw, false); }
  try{ HS3DSTUDIO.close(); }catch(e){} await sleep(300);
}
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
