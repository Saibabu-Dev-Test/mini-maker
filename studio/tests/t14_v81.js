(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v97 (missed at v96): the app OPENS in landscape (always, v97); this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (HSland.exit() test hook)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v81 test · timeline sync (ripple delete, 🔗 link, multi-select drag, gaps, trims, undo/redo, duration) on a Team Shakti 3D episode
//   python3 studio/tests/run.py index.html studio/tests/t14_v81.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
const closeSheets=()=>document.querySelectorAll('.x-scsheet button').forEach(b=>{ if(/^Close$/.test(b.textContent.trim())) b.click(); });
const settle=async()=>{ await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); let y=-1,n=0; for(let q=0;q<80&&n<10;q++){ const sy=scrollY+':'+((document.querySelector('.x-right')||{}).scrollTop||0); if(sy===y) n++; else { n=0; y=sy; } await sleep(100);} };
// v81: put a point of el on screen and make sure el is what a finger there hits (the page may still be scrolling after a tap opened the option row)
const vscroller=el=>{ let p=el.parentNode; while(p&&p!==document.body&&p!==document.documentElement){ const cs=getComputedStyle(p); if(/auto|scroll/.test(cs.overflowY)&&p.scrollHeight>p.clientHeight+1) return p; p=p.parentNode; } return document.querySelector('.x-right'); };
const place=async(el,dx)=>{ let x=0,y=0; for(let k=0;k<5;k++){ await settle(); const r=el.getBoundingClientRect(), cb=(el.closest('.x-tl')||document.documentElement).getBoundingClientRect(); const vl=Math.max(r.left,cb.left,0), vr=Math.min(r.right,cb.right,innerWidth); y=r.top+r.height/2; const x0=r.left+(dx!=null?dx:r.width/2); for(const off of [0,30,60,90,-30]){ x=Math.max(vl+Math.min(24,(vr-vl)/2),Math.min(x0+off,vr-Math.min(10,(vr-vl)/2))); const hit=document.elementFromPoint(x,y); if(hit&&(el===hit||el.contains(hit))&&!(hit!==el&&hit.closest&&hit.closest('.x-mmute,.x-lh,i'))) return {x,y,ok:true}; } const land=document.body.classList.contains('x-land')||document.body.classList.contains('x-rot'), sc=land?vscroller(el):null /* v97: since v95/v96 the landscape timeline scrolls inside the LEFT column, not .x-right */, vb=sc?sc.getBoundingClientRect():{top:0,bottom:innerHeight}; const st=document.querySelector('.x-sticky'), top=(!sc&&st)?st.getBoundingClientRect().bottom:vb.top; const dyy=y-(top+vb.bottom)/2; if(sc) sc.scrollTop+=dyy; else window.scrollBy(0,dyy); const tl=el.closest('.x-tl'); if(tl&&(r.right<cb.left+30||r.left>cb.right-30)) tl.scrollLeft+=r.left-cb.left-40; } return {x,y,ok:false}; };
const tap=async(el,dx)=>{ await sleep(300); const P=await place(el,dx); const hit=document.elementFromPoint(P.x,P.y); (o.hits=o.hits||[]).push((P.ok?'ok:':'MISS:')+(hit&&(hit.tagName+'#'+hit.id+'.'+String(hit.className).slice(0,30)))); await __touch('touchStart',[{x:P.x,y:P.y}]); await sleep(50); await __touch('touchEnd',[]); await sleep(250); await settle(); };
const tapXY=async(x,y)=>{ const hit=document.elementFromPoint(x,y); (o.hits=o.hits||[]).push('xy:'+(hit&&(hit.tagName+'#'+hit.id))); await __touch('touchStart',[{x,y}]); await sleep(50); await __touch('touchEnd',[]); await sleep(300); };
const drag=async(el,px,dx0)=>{ await sleep(400); const P=await place(el,dx0!=null?dx0:Math.min(el.getBoundingClientRect().width*0.5,30)); const x=P.x,y=P.y; const hit=document.elementFromPoint(x,y); (o.hits=o.hits||[]).push('drag '+(P.ok?'ok:':'MISS:')+(hit&&String(hit.className).slice(0,30))); await __touch('touchStart',[{x,y}]); for(let k=1;k<=10;k++){ await __touch('touchMove',[{x:x+k*px/10,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(400); await settle(); };
const M=MMScript, S=M.state(); S.voice=false; const H=HS;
const st=()=>H.starts(), cl=()=>H.clips();
// sync: every scene's characters sit exactly on their clip, its voices inside it
const syncErr=()=>{ const c=cl(), s=st(); let e=0; const out=[]; c.forEach((k,i)=>{ if(!k.ssc) return; const a=s[i], b=a+H.cdur(k); window.chars.filter(x=>x.ssc===k.ssc).forEach(x=>{ const d=Math.max(Math.abs(x.a-a),Math.abs(x.b-b)); if(d>0.06){ e++; out.push(x.name+'@'+i+':'+(+x.a).toFixed(2)+'/'+a.toFixed(2)); } (window.lines||[]).filter(l=>l.cid===x.uid).forEach(l=>{ if(l.a<a-0.06||l.b>b+0.06){ e++; out.push('line@'+i); } }); }); (window.objs||[]).filter(x=>x.ssc===k.ssc&&String(x.type).indexOf('pro_hx_')===0).forEach(x=>{ if(x.a<a-0.06||x.a>b+0.06){ e++; out.push('fx@'+i); } }); }); return {e,out:out.slice(0,4).join(' ')}; };
const sig=()=>JSON.stringify({c:cl().map(c=>[c.id,+(c.gap||0).toFixed(2),H.cdur(c).toFixed(2)]),h:window.chars.map(c=>[c.uid,(+c.a).toFixed(2)]),l:(window.lines||[]).map(l=>(+l.a).toFixed(2)),x:((H.S.sfx||{}).items||[]).map(x=>(+x.t).toFixed(2)),m:H.S.music.map(m=>(+m.start).toFixed(2)),k:Object.values((H.S.v3||{}).ck||{}).map(L=>L.map(q=>(+q[0]).toFixed(2)))});
// v94: since v91 the timeline toolbar is one line that slides sideways; at 412 px Delete / Duplicate / Split sit past the right edge,
// so slide the toolbar to the button first (as a finger would) before tapping it
// v97: since v96 (landscape) the toolbar sits in the sliding #rtools line, so slide the nearest ancestor that scrolls sideways
const tlBtn=id=>{ const b=document.getElementById(id); let p=b&&b.parentNode; while(p&&p!==document.body&&!(p.scrollWidth>p.clientWidth+1&&/auto|scroll/.test(getComputedStyle(p).overflowX))) p=p.parentNode; if(p===document.body) p=null; if(p&&p.scrollWidth>p.clientWidth+1){ const br=b.getBoundingClientRect(), pr=p.getBoundingClientRect(); if(br.left<pr.left||br.right>pr.right) p.scrollLeft+=br.left-pr.left-(pr.width-br.width)/2; } return b; };

/* ---- 5: build the Team Shakti sample episode in Auto Director (3D) and check it ---- */
document.getElementById('tab-director').click(); await sleep(300);
MMDIR.state().mode='3d'; MMDIR.setPlan(MMTEAM.episode(),'test'); const built=await MMDIR.build(MMDIR.state().plan,'replace'); ok('built', built===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready())); closeSheets();
document.getElementById('tab-edit').click(); await sleep(300); const sh0=document.getElementById('tlsheet'); if(!sh0.hidden) document.getElementById('tlshclose').click();
o.clips0=cl().map((c,i)=>st()[i].toFixed(1)+'+'+H.cdur(c).toFixed(1)).join(' ');
let se=syncErr(); o.buildSync=se.out; ok('buildInSync', se.e===0 && cl().length===4);
ok('buildNoGaps', MMR.gaps().length===0);
ok('durationCoversAll', Math.abs(H.S.duration-Math.max(st()[cl().length],H.contentEnd()))<0.01 && H.S.duration>=H.contentEnd()-0.01);
// a scene SFX + per-scene music to follow edits
H.S.sfx={auto:false,vol:0.6,items:[{t:+(st()[2]+1).toFixed(2),type:'Punch',vol:1}]}; H.layoutTL(); await sleep(500);
// root cause: a saved project opened without media used to drop every blank scene clip (characters + voices stayed with no clip)
const snapP=HSproj.snapshot(); HSproj.restore(JSON.parse(JSON.stringify(snapP))); await sleep(600);
se=syncErr(); ok('projectOpenKeepsScenes', cl().length===4 && se.e===0); o.afterOpen=cl().length+' clips, '+se.out;
if(!H.S.music.length){ const mbuf=await H.genTrack('happy',0); H.S.music.push({id:H.S.seq++,name:'Happy 1',buf:mbuf,start:+(st()[2]+0.5).toFixed(1),end:null,vol:0.5,fade:false,loop:true}); H.listMusic(); }
H.S.sfx={auto:false,vol:0.6,items:[{t:+(st()[2]+1).toFixed(2),type:'Punch',vol:1}]}; HSundo.flush&&HSundo.flush(); H.layoutTL(); await sleep(600);
// the video lasts as long as its content: an object past the last clip extends it and plays to the end
const endC=st()[cl().length]; window.objs.push({type:'star',x:50,y:50,s:100,layer:'front',a:endC-1,b:endC+3,tmp:1}); H.durSync(); ok('durationGrows', Math.abs(H.S.duration-(endC+3))<0.02);
H.seek(endC+0.5); H.setPlaying(true); for(let q=0;q<50 && H.S.playing && H.S.time<endC+0.85;q++) await sleep(100); const tPlay=H.S.time; H.setPlaying(false); ok('tailPlays', tPlay>endC+0.8 && tPlay<=endC+3.01); o.tail=endC.toFixed(2)+'->'+tPlay.toFixed(2);
window.objs=window.objs.filter(x=>!x.tmp); H.durSync(); H.seek(0); await sleep(300); HSundo.flush&&HSundo.flush();

/* ---- 1: ripple delete by touch: clip 2 goes, everything after moves left, its own characters / voices go with it (🔗 on) ---- */
ok('linkDefaultOn', MMR.link()===true && /Linked/.test(tlBtn('mmrlink').textContent));
const c1=cl()[1], len1=H.cdur(c1), s2=st()[2], sfx0=H.S.sfx.items[0].t, key2=((H.S.v3.ck||{}).z||[]).filter(q=>q[0]>=s2-0.01).map(q=>q[0]), mus2=H.S.music.filter(m=>m.start>=s2-0.05).map(m=>m.start);
const ssc1=c1.ssc, nChar=window.chars.length, before=sig();
await tap(document.querySelectorAll('#tlclips .x-clip')[1], 30); await sleep(300);
ok('clipSelected', H.sel()===1);
const tsh=document.getElementById('tlsheet'); if(!tsh.hidden) document.getElementById('tlshclose').click(); await sleep(200);
await tap(tlBtn('tldel')); await sleep(500);
o.clips1=cl().map((c,i)=>st()[i].toFixed(1)+'+'+H.cdur(c).toFixed(1)).join(' ');
se=syncErr(); o.delSync=se.out;
const key2b=((H.S.v3.ck||{}).z||[]).filter(q=>q[0]>=s2-len1-0.01).map(q=>q[0]);
ok('rippleDelete', cl().length===3 && Math.abs(st()[1]-(s2-len1))<0.02 && se.e===0 && !window.chars.some(c=>c.ssc===ssc1) && window.chars.length<nChar);
ok('rippleSfx', Math.abs(H.S.sfx.items[0].t-(sfx0-len1))<0.02);
ok('rippleCamKeys', key2.length>0 && key2.every((t,i)=>Math.abs(key2b[key2b.length-key2.length+i]-(t-len1))<0.02));
ok('rippleMusic', mus2.every(v=>H.S.music.some(m=>Math.abs(m.start-(v-len1))<0.06)));
ok('noGapAfterDelete', MMR.gaps().length===0);
const afterDel=sig();
await tap(tlBtn('tlundo')); await sleep(500); ok('undoDelete', sig()===before && syncErr().e===0);
await tap(tlBtn('tlredo')); await sleep(500); ok('redoDelete', sig()===afterDel && syncErr().e===0);

/* ---- 4: trim keeps sync: clip 1 shorter by 2 s, later scenes and their characters / voices / SFX follow ---- */
H.setSel(0); H.showClip(); await sleep(100);
const cd=document.getElementById('cdur'), s1b=st()[1], sfx1=H.S.sfx.items[0].t, d0=H.cdur(cl()[0]);
cd.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); cd.value=(d0-2).toFixed(2); cd.dispatchEvent(new Event('input',{bubbles:true})); cd.dispatchEvent(new Event('change',{bubbles:true})); await sleep(400);
se=syncErr(); o.trim=d0.toFixed(2)+'->'+H.cdur(cl()[0]).toFixed(2)+' '+se.out;
// scene 1's own characters keep their start, the scenes after it move with their clips
const sc0=cl()[0].ssc; window.chars.filter(c=>c.ssc===sc0).forEach(c=>{ c.__ok=1; });
const se2=(()=>{ const c=cl(), s=st(); let e=0; c.forEach((k,i)=>{ if(i===0) return; window.chars.filter(x=>x.ssc===k.ssc).forEach(x=>{ if(Math.abs(x.a-s[i])>0.06) e++; }); }); return e; })();
ok('trimSync', Math.abs(H.cdur(cl()[0])-(d0-2))<0.05 && Math.abs(st()[1]-(s1b-2))<0.05 && se2===0 && Math.abs(H.S.sfx.items[0].t-(sfx1-2))<0.05);
await sleep(400); await tap(tlBtn('tlundo')); await sleep(500); ok('undoTrim', sig()===afterDel && syncErr().e===0);

/* ---- 2: 🔗 linked: dragging a character drags its whole scene (clip, voices, SFX); unlinked moves it alone ---- */
const lastC=cl()[cl().length-1], lch=window.chars.find(c=>c.ssc===lastC.ssc&&(window.lines||[]).some(l=>l.cid===c.uid&&l.text))||window.chars.find(c=>c.ssc===lastC.ssc), lln=(window.lines||[]).find(l=>l.cid===lch.uid);
const a0=lch.a, l0=lln?lln.a:0, g0=+lastC.gap||0;
let bar=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===lch);
await tap(bar, 20); bar=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===lch); await drag(bar, 60);
const dA=lch.a-a0; o.linked='char +'+dA.toFixed(2)+' clip gap +'+((+lastC.gap||0)-g0).toFixed(2)+' line +'+(lln?(lln.a-l0).toFixed(2):'-');
ok('linkedDrag', dA>0.5 && Math.abs(((+lastC.gap||0)-g0)-dA)<0.03 && (!lln || Math.abs((lln.a-l0)-dA)<0.03) && syncErr().e===0);
if(!tsh.hidden) document.getElementById('tlshclose').click();
await tap(tlBtn('mmrlink')); ok('unlinkButton', MMR.link()===false && /Unlinked/.test(tlBtn('mmrlink').textContent));
const ls=(window.lines||[]).filter(l=>l.cid===lch.uid); const vl=ls[ls.length-1]; const va=vl.a, ca=lch.a, cg=+lastC.gap||0;
let vb=[...document.querySelectorAll('#tlaudio .x-lbar')].find(b=>b._it&&b._it.ref===vl); await tap(vb, 48); vb=[...document.querySelectorAll('#tlaudio .x-lbar')].find(b=>b._it&&b._it.ref===vl); await drag(vb, -30, 48);
o.unlinked='voice '+(vl.a-va).toFixed(2)+' char '+(lch.a-ca).toFixed(2);
ok('unlinkedDrag', Math.abs(vl.a-va)>0.2 && Math.abs(lch.a-ca)<0.001 && Math.abs((+lastC.gap||0)-cg)<0.001);
await tap(tlBtn('tlundo')); await sleep(400);
await tap(tlBtn('mmrlink')); ok('relink', MMR.link()===true);
if(!tsh.hidden) document.getElementById('tlshclose').click();

/* ---- 3: multi-select: Select all, drag any item, every track moves by the same time ---- */
await tap(tlBtn('mmrsel')); ok('selectMode', MMR.selOn()===true && !tlBtn('mmrall').hidden);
await tap(tlBtn('mmrall')); const nAll=MMR.select().length; o.selected=nAll+' '+document.getElementById('mmrn').textContent;
ok('selectAll', nAll>=MMR.items().length && document.querySelectorAll('.x-clip.mmr-s').length===cl().length && document.querySelectorAll('#tlaudio .x-lbar.mmr-s').length>0);
const T0=MMR.items().map(it=>MMR.t0(it));
bar=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.ref===window.chars[0]); await drag(bar, 80);
const T1=MMR.items().map(it=>MMR.t0(it)), D=T1.map((v,i)=>v-T0[i]), dmin=Math.min(...D), dmax=Math.max(...D);
o.allDrag='dt '+dmin.toFixed(3)+'..'+dmax.toFixed(3)+' gap0 '+(+(cl()[0].gap||0)).toFixed(2);
ok('selectAllDrag', dmin>0.5 && dmax-dmin<0.01 && Math.abs((+(cl()[0].gap||0))-dmin)<0.01 && syncErr().e===0);
// several by tap: a music bar and a voice bar only
await tap(tlBtn('mmrclr'));
const mb=[...document.querySelectorAll('#tlaudio .x-lbar')].find(b=>b._it&&b._it.kind==='mus'), lsc=cl()[cl().length-1].ssc, vb2=[...document.querySelectorAll('#tlaudio .x-lbar')].find(b=>b._it&&b._it.kind==='voc'&&(window.chars.find(c=>c.uid===b._it.ref.cid)||{}).ssc===lsc); // the last scene: free time after it (linked groups only move into free time)
await tap(mb, 60); await tap(vb2, 48); ok('selectTwoByTap', MMR.select().length===2);
const mS=mb._it.ref.start, vA=vb2._it.ref.a, vch=window.chars.find(c=>c.uid===vb2._it.ref.cid), vcA=vch.a, others=window.chars.map(c=>c.a);
await drag(mb, 50, 60);
const dm=mb._it.ref.start-mS, dv=vb2._it.ref.a-vA; o.twoDrag='mus +'+dm.toFixed(2)+' voice +'+dv.toFixed(2);
// 🔗 on: the voice brings its scene; the music moves the same time
ok('selectTapDrag', dm>0.3 && Math.abs(dm-dv)<0.02 && Math.abs((vch.a-vcA)-dv)<0.02);
await tap(tlBtn('tlundo')); await sleep(400);
await tap(tlBtn('mmrsel')); ok('selectOff', MMR.selOn()===false);

/* ---- gaps: tap an empty gap → Delete gap; Remove all gaps closes every gap at once (undoable) ---- */
const lc=cl()[cl().length-1], g=MMR.prep(MMR.group({k:'clip',r:lc})); MMR.move(g,3); MMR.end(g); HSundo.flush&&HSundo.flush(); await sleep(400);
const gs=MMR.gaps(); o.gaps=JSON.stringify(gs);
ok('gapsShown', gs.length>=2 && document.querySelectorAll('#tltrack .mmr-gap').length===gs.length);
const mid=gs[gs.length-1], tlr=document.getElementById('tl'), tx=H.LP+(mid[0]+mid[1])/2*H.pps();
tlr.scrollLeft=Math.max(0,tx-tlr.clientWidth/2); await sleep(300);
document.getElementById('tlclips').scrollIntoView({block:'center',behavior:'instant'}); await sleep(250);
const tr=document.getElementById('tltrack').getBoundingClientRect(), cr=document.getElementById('tlclips').getBoundingClientRect();
await tapXY(tr.left+tx, cr.top+cr.height/2);
ok('gapPicked', !tlBtn('mmrgapdel').hidden);
const nG=MMR.gaps().length; await tap(tlBtn('mmrgapdel')); await sleep(300);
ok('deleteGap', MMR.gaps().length===nG-1 && syncErr().e===0);
await tap(tlBtn('mmrgaps')); await sleep(400);
ok('removeAllGaps', MMR.gaps().length===0 && !cl().some(c=>+c.gap>0) && syncErr().e===0 && Math.abs(Math.min(...window.chars.map(c=>c.a)))<0.02);
const noGap=sig(); await tap(tlBtn('tlundo')); await sleep(400); ok('undoRemoveGaps', MMR.gaps().length>0 && syncErr().e===0);
await tap(tlBtn('tlredo')); await sleep(400); ok('redoRemoveGaps', sig()===noGap);

/* ---- preview = export, v80 option row still opens ---- */
const fr=async(t)=>{ const cv=document.createElement('canvas'); cv.width=320; cv.height=180; const gx=cv.getContext('2d',{willReadFrequently:true}); H.render(gx,320,180,t); await sleep(50); H.render(gx,320,180,t); return gx.getImageData(0,0,320,180).data; };
const tt=st()[1]+1.2; H.seek(tt); const P1=await fr(tt); H.S.hq=true; const E1=await fr(tt); H.S.hq=false; let de=0; for(let k=0;k<P1.length;k+=4) de+=Math.abs(P1[k]-E1[k]); o.exportVsPreview=+(de/(P1.length/4)).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
const cb2=[...document.querySelectorAll('#tllayers .x-lbar')].find(b=>b._it&&b._it.kind==='char'); await tap(cb2, 20); await sleep(500);
ok('v80RowWorks', !document.getElementById('tlsheet').hidden && MMtlrow.state().on);
o.clock=document.getElementById('clock').textContent; ok('clockShowsFull', o.clock.split(' / ')[1]===(()=>{const t=H.S.duration,m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+(s<10?'0':'')+s;})() && H.S.duration>30);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
delete o.hits;
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
