(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v127 · owner 2026-12-24: 3D Scene Script — "A turn towards B … D C vaipu finger chupinchi warning ivvali", rigged 3D people
// that turn / walk / run / sit / kick / point, no breaking; a normal small Play/Pause toggle on the scene screen.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t60_v127.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id); window.__shots={};
const vis=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]'); };
const onScreen=e=>{ const r=e.getBoundingClientRect(); return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1; };
const tap=async e=>{ const r=e.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2; const t=document.elementFromPoint(x,y); o.tapHit=(o.tapHit||[]).concat([t===e||e.contains(t)]); await window.__touch('touchStart',[{x,y}]); await window.__touch('touchEnd',[]); await sleep(120); };
const ang=(a,b)=>{ let d=((a-b)%360+540)%360-180; return Math.abs(d); };
try{
await sleep(1500);
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v12[7-9]/.test($('appver').textContent) && /mm-v12[7-9]/.test(sw) && /v127\.js/.test(sw) && /scene3d\.js/.test(sw));
// ---- reach it from the app: rail → Scene → 🎭 3D Scene Script
const rb=document.querySelector('#mmrail [data-rail=scene]'); if(rb){ rb.click(); await sleep(300); }
const ob=$('mm127open'); ok('entryVisible', vis(ob) && ob.getAttribute('data-g125')==='scene');
ob.click(); for(let i=0;i<120&&!(MM127.api());i++) await sleep(250);
const api=MM127.api(); ok('loaded', !!api && MM127.isOpen() && vis($('mm127')));
await sleep(600);
// ---- small Play/Pause toggle (a normal video control), Replay, Stop: visible on the scene screen, both orientations
const ctl=()=>['mm127pp','mm127rep','mm127stop'].map($);
const ctlOk=()=>ctl().every(e=>vis(e)&&onScreen(e)) && (()=>{ const r=$('mm127pp').getBoundingClientRect(); const s=[r.width,r.height].sort((a,b)=>a-b); return s[1]<=48 && s[0]<=44 && s[0]>=24; })();
const W0=innerWidth,H0=innerHeight;
o.ppRect=(()=>{const r=$('mm127pp').getBoundingClientRect(); return [r.left,r.top,r.width,r.height].map(Math.round);})();
ok('toggleSmallVisible_'+(W0>H0?'land':'port'), ctlOk());
const inView=()=>{ const v=$('mm127view').getBoundingClientRect(), r=$('mm127pp').getBoundingClientRect(); return r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1; };
ok('toggleOnView', inView());
__shots['ui_'+(W0>H0?'land':'port')]=api.snapshot();
await window.__vp(H0,W0); await sleep(900);
o.ppRect2=(()=>{const r=$('mm127pp').getBoundingClientRect(); return [r.left,r.top,r.width,r.height].map(Math.round);})();
ok('toggleSmallVisible_'+(H0>W0?'land':'port'), ctlOk() && inView());
await window.__vp(W0,H0); await sleep(900);
ok('toggleBack', ctlOk());
// ---- a bad line shows a clear inline error (no crash); good lines still parse
const t=$('mm127txt'); t.value='A turn to B\nX dance wildly\nC fly to the moon\nA point'; t.dispatchEvent(new Event('input'));
await sleep(200);
const li=[...$('mm127err').querySelectorAll('li')].map(e=>e.textContent);
o.errs=li; ok('badLineError', li.length===3 && /Line 2/.test(li[0]) && /Line 3/.test(li[1]) && /Point at whom/.test(li[2]) && vis($('mm127err')));
await tap($('mm127pp')); await sleep(1500); ok('runsWithErrors', api.playing() && api.state().line===0); await tap($('mm127stop'));
// ---- Play / Pause: pause freezes (time + bones), play resumes
t.value=MM127.SAMPLE.en; t.dispatchEvent(new Event('input')); await sleep(100);
ok('sampleNoErrors', $('mm127err').children.length===0);
await tap($('mm127pp')); await sleep(400);
ok('playShowsPause', api.playing() && $('mm127pp').getAttribute('aria-label')==='Pause' && $('mm127pp').textContent==='❚❚');
await sleep(2600);
await tap($('mm127pp')); await sleep(300);
const s1=api.state(); await sleep(1200); const s2=api.state();
o.pause={t1:+s1.t.toFixed(2),t2:+s2.t.toFixed(2),A1:s1.people.A.hand,A2:s2.people.A.hand};
ok('pauseFreezes', !api.playing() && s1.t>0.5 && s1.t===s2.t && JSON.stringify(s1.people)===JSON.stringify(s2.people) && $('mm127pp').getAttribute('aria-label')==='Play');
await tap($('mm127pp')); await sleep(1500); const s3=api.state();
o.resumeT=+s3.t.toFixed(2); ok('playResumes', api.playing() && s3.t>s2.t+0.4);
o.fpsLive=+(api.state().fps||0).toFixed(1);
__shots.live=api.snapshot(true);
await tap($('mm127pp'));
// ---- the sample script, stepped exactly (1/30 s): facing, places, no NaN, no stretching
const prog=MM127.parse(MM127.SAMPLE.en), te=MM127.parse(MM127.SAMPLE.te);
const sig=p=>p.map(l=>l.acts.map(a=>[a.type,a.who,a.target||'',a.steps||0,!!a.warn].join(':')).join('&')).join('|');
o.teSig=sig(te); ok('teluguSameActions', sig(te)===sig(prog) && te.every(l=>!l.err));
api.load(prog); api.start();
const ends={}, seen={kick:false,hit:false,wave:false,bye:false,warnBubble:false,sitLow:1}; let last=0, ptErr=[], tt=0, maxRat=1, nan=false;
const S=()=>api.state().people;
api.runToEnd(90,1/30,(tm)=>{ tt=tm; const st=api.state(), P=st.people;
  if(st.line!==last){ ends[last]=JSON.parse(JSON.stringify(P)); ends[last].yawTo={AB:api.yawTo('A','B'),BC:api.yawTo('B','C'),CA:api.yawTo('C','A'),DC:api.yawTo('D','C'),CD:api.yawTo('C','D'),DA:api.yawTo('D','A')}; ends[last].dist={AB:Math.hypot(P.A.x-P.B.x,P.A.z-P.B.z),CD:Math.hypot(P.C.x-P.D.x,P.C.z-P.D.z)}; last=st.line; }
  if(st.line===3 && P.D.aim>0.95){ ptErr.push(api.pointErr('D','C')); if(P.D.bubble==='Jagratha!') seen.warnBubble=true; if(!__shots.point && ptErr.length>20) __shots.point=api.snapshot(); }
  if(st.line===5 && !__shots.run && P.C.clip==='Jog_Fwd_Loop' && Math.abs(P.C.x-0.8)>0.25) __shots.run=api.snapshot();
  if(st.line===5) seen.sitLow=Math.min(seen.sitLow,P.B.pelvisY);
  if(P.C.clip==='Kick'){ seen.kick=true; } if(P.D.clip==='Hit_Chest'){ seen.hit=true; if(!__shots.kick) __shots.kick=api.snapshot(); }
  if(st.line===9 && P.D.aimKind==='wave' && P.D.aim>0.9){ seen.wave=true; if(P.D.bubble==='Bye!') seen.bye=true; if(!__shots.wave) __shots.wave=api.snapshot(); }
  for(const L in P){ if(P[L].nan) nan=true; maxRat=Math.max(maxRat,P[L].lenRatio); }
});
ends[last]=S(); o.total=+tt.toFixed(1); o.maxLenRatio=maxRat; o.ptErr=ptErr.length?+ptErr.reduce((a,b)=>Math.max(a,b),0).toFixed(1):null; o.seen=seen;
const E=ends;
const f=(i,L,k)=>({yaw:E[i][L].yaw,want:E[i].yawTo[k]});
o.face={A_B:f(0,'A','AB'),B_C:f(1,'B','BC'),C_A:f(2,'C','CA'),D_C:f(3,'D','DC'),A_B2:f(4,'A','AB'),C_D:f(5,'C','CD'),C_Dk:f(6,'C','CD'),D_A:f(9,'D','DA')};
ok('scriptDone', api.done() && tt<60);
ok('turnAtoB', ang(o.face.A_B.yaw,o.face.A_B.want)<=10);
ok('turnBtoC', ang(o.face.B_C.yaw,o.face.B_C.want)<=10);
ok('turnCtoA', ang(o.face.C_A.yaw,o.face.C_A.want)<=10);
ok('pointDatC', ang(o.face.D_C.yaw,o.face.D_C.want)<=10 && o.ptErr!==null && o.ptErr<=12 && seen.warnBubble);
o.walkAB=+E[4].dist.AB.toFixed(2); ok('walkAtoB', o.walkAB>=0.8 && o.walkAB<=1.15 && ang(o.face.A_B2.yaw,o.face.A_B2.want)<=10);
o.runCD=+E[5].dist.CD.toFixed(2); ok('runCtoD', o.runCD>=0.85 && o.runCD<=1.25 && ang(o.face.C_D.yaw,o.face.C_D.want)<=10);
ok('sitB', E[5].B.sit===true && seen.sitLow<0.55);
ok('kickCD', seen.kick && seen.hit && ang(o.face.C_Dk.yaw,o.face.C_Dk.want)<=10);
ok('standB', E[7].B.sit===false && E[7].B.pelvisY>0.8);
o.steps3=+Math.hypot(E[8].A.x-E[7].A.x,E[8].A.z-E[7].A.z).toFixed(2); ok('walk3steps', o.steps3>=1.7 && o.steps3<=2.7);
ok('waveDA', seen.wave && seen.bye && ang(o.face.D_A.yaw,o.face.D_A.want)<=10);
ok('noNaN', !nan);
ok('noStretch', maxRat<=1.01);
o.endPos=Object.fromEntries(Object.entries(S()).map(([L,p])=>[L,[p.x,p.z,p.yaw]]));
// people never stand inside each other at the end
const pp=Object.values(S()); let minD=9; for(let i=0;i<pp.length;i++) for(let j=i+1;j<pp.length;j++) minD=Math.min(minD,Math.hypot(pp[i].x-pp[j].x,pp[i].z-pp[j].z)); o.minGap=+minD.toFixed(2); ok('noOverlap', minD>0.6);
__shots.end=api.snapshot();
// ---- closes with ✕, the app is still there
$('mm127x').click(); await sleep(200); ok('closes', !MM127.isOpen() && $('mm127').hidden && vis($('mmrail')));
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
