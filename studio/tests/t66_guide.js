(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v127.3 · owner 2026-12-26 (Tenglish): "prathi button / tool first time open chesinappudu chinna tip ravali; 2-5 min guide
// video 1080p multiple scenes; 'How to?' button nunchi eppudaina enni saarlaina chudochu" + ▶ Play on the timeline.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t66_guide.js shot.png 915 412   (and 412 915)
// Checks: ▶ Play on the timeline visible in all 7 rail groups, toggles play / pause, stays in step with the rail's #play;
// first-open tips: shown once per rail group / tool, never on the video stage or its own button, stage still usable under
// it, ✕ / Esc / Back close it, never again after it was seen, "Show tips again" resets; How to? on the rail in every group,
// opens the guide player (video + chapters), the video PLAYS, a chapter seeks, ✕ / Esc / Back close it and pause it, it
// opens again and replays from the start; the guide file is a real 1080p MP4 of 2-5 min.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id);
o.viewport=innerWidth+'x'+innerHeight; o.turned=document.body.classList.contains('x-rot');
const G=['project','add','animate','edit','scene','story','export'];
const LR=e=>(window.HS&&HS.lrect)?HS.lrect(e):e.getBoundingClientRect();
const vis=e=>{ if(!e||!e.isConnected) return false; for(let p=e;p&&p!==document.documentElement;p=p.parentElement){ const cs=getComputedStyle(p); if(p.hidden||cs.display==='none'||cs.visibility==='hidden') return false; } const r=e.getBoundingClientRect(); return r.width>4&&r.height>4&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight; };
const hit=e=>{ const r=e.getBoundingClientRect(); const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return !!h&&(h===e||e.contains(h)); };
const tap=async el=>{ const r=el.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2; await __touch('touchStart',[{x,y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(450); };
const rail=async g=>{ await tap(document.querySelector('#mmrail [data-rail="'+g+'"]')); };
const ov=(a,b)=>a.left<b.left+b.width&&a.left+a.width>b.left&&a.top<b.top+b.height&&a.top+a.height>b.top;
const esc=async()=>{ window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(500); };
const playing=()=>/❚/.test($('play').textContent);
const tipNow=()=>{ const t=MMGuide.tip(); return t&&t.isConnected&&!t.hidden&&vis(t)?t:null; };
try{
await sleep(1500); try{ MMScript.state().voice=false; }catch(e){}
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v12(7\.3|[89])/.test($('appver').textContent) && /mm-v12(7\.3|[89])/.test(sw) && /guide\.js/.test(sw) && window.MMGuide && MMGuide.VERSION==='v127.3');
MMGuide.resetTips(); await HSdrafts.fresh(); await sleep(700);
// the app opens on a group: its tip only shows on a tap. Start from a blank scene so the timeline has a clip.
$('blank').click(); await sleep(900);
// ---------------- tips
// 1 first tap on Scene: tip shown, next to its rail button, not on the stage, stage still reachable
await rail('scene'); await sleep(300);
let t=tipNow(); ok('tipShown', !!t && t.dataset.tip==='rail-scene');
if(t){ const a=LR(t), s=LR($('stage')), b=LR(document.querySelector('#mmrail [data-rail=scene]'));
  o.tipRect=[a.left,a.top,a.width,a.height].map(Math.round); o.tipSide=t.__side;
  ok('tipNotOnStage', !ov(a,s)); ok('tipNotOnButton', !ov(a,b)); ok('tipOnScreen', a.left>=0&&a.top>=0&&a.left+a.width<=(o.turned?innerHeight:innerWidth)+1&&a.top+a.height<=(o.turned?innerWidth:innerHeight)+1);
  ok('tipHasX', !!t.querySelector('.mmtipx') && t.querySelectorAll('.mm125x').length===1);
  ok('tipEnglish', /3D/.test(t.textContent)); ok('stageFreeUnderTip', hit($('stage')));
  ok('tipSeenStored', !!MMGuide.seen()['rail-scene']);
  await tap(t.querySelector('.mmtipx')); await sleep(200); ok('tipXCloses', !tipNow()); }
// 2 again: never shown twice
await rail('add'); await sleep(250); if(tipNow()){ await tap(tipNow().querySelector('.mmtipx')); }
await rail('scene'); await sleep(400); ok('tipOnce', !tipNow() || tipNow().dataset.tip!=='rail-scene');
if(tipNow()) await tap(tipNow().querySelector('.mmtipx'));
// 3 Esc closes a tip
await rail('story'); await sleep(300); t=tipNow(); ok('tipStory', !!t && t.dataset.tip==='rail-story');
await esc(); ok('tipEscCloses', !tipNow());
// 4 Android Back closes a tip
await rail('export'); await sleep(300); t=tipNow(); ok('tipExport', !!t && t.dataset.tip==='rail-export');
history.back(); await sleep(700); ok('tipBackCloses', !tipNow()); ok('stageAfterBack', !!$('stage')&&$('stage').isConnected&&vis($('stage')));
// 5 a tool tip (3D Scene Script) – one tip at a time, and the 3D Scene screen opens
await rail('scene'); await sleep(300); if(tipNow()) await esc();
const m127=$('mm127open'); if(m127&&vis(m127)){ await tap(m127); await sleep(900); ok('toolTip', [...document.querySelectorAll('.mmtip')].filter(e=>!e.hidden).length<=1);
  if(tipNow()) await esc(); o.m127open=!!(window.MM127&&MM127.isOpen&&MM127.isOpen()); if(o.m127open){ await tap($('mm127x')); await sleep(400); } ok('m127closed', !(window.MM127&&MM127.isOpen&&MM127.isOpen())); }
if(tipNow()) await esc();
// ---------------- Play on the timeline
const tp=$('tlplay'); ok('tlplayExists', !!tp && $('tlbox').contains(tp));
const inAll={}; for(const g of G){ await rail(g); await sleep(150); if(tipNow()) await esc(); inAll[g]=vis(tp)&&hit(tp); }
o.tlplayGroups=inAll; ok('tlplayAllGroups', Object.values(inAll).every(v=>v===true));
ok('howtoAllGroups', await (async()=>{ for(const g of G){ await rail(g); await sleep(120); if(tipNow()) await esc(); if(!(vis($('howto'))&&hit($('howto'))&&$('mmrail').contains($('howto')))) return g; } return true; })());
// rail still fits: all 7 groups + Play / Undo / Redo / How to? on screen
ok('railFits', G.every(g=>{ const b=document.querySelector('#mmrail [data-rail='+g+']'); return vis(b)&&hit(b); }) && ['play','tlundo','tlredo','howto'].every(id=>vis($(id))));
await rail('edit'); await sleep(200); if(tipNow()) await esc();
const t0=HS.S? HS.S.time : 0; ok('pausedAtStart', !playing() && /Play/.test(tp.textContent));
await tap(tp); await sleep(1200); if(tipNow()) await esc();
ok('tlplayPlays', playing() && /Pause/.test(tp.textContent) && tp.getAttribute('aria-pressed')==='true');
o.timeMoved = HS.S ? +(HS.S.time - t0).toFixed(2) : null; if(HS.S) ok('timeMoves', HS.S.time > t0 + 0.2);
await tap(tp); await sleep(400); ok('tlplayPauses', !playing() && /Play/.test(tp.textContent) && tp.getAttribute('aria-pressed')==='false');
const tA=HS.S?HS.S.time:0; await sleep(500); if(HS.S) ok('pausedStays', Math.abs(HS.S.time-tA)<0.05);
$('play').click(); await sleep(400); ok('syncFromRailPlay', /Pause/.test(tp.textContent)); $('play').click(); await sleep(400); ok('syncFromRailPause', /Play/.test(tp.textContent));
// tip for the timeline Play was shown once (first tap)
ok('tlplayTipSeen', !!MMGuide.seen()['tlplay']);
// ---------------- How to? player
const vcan=document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"'); o.h264=vcan;
await tap($('howto')); await sleep(600);
const g=$('mmguide'), v=$('mmgvid'); ok('guideOpens', !!g && vis(g) && !!v && /guide\/guide_1080p\.mp4/.test(v.currentSrc||v.src));
ok('chapters', g.querySelectorAll('.mmg-ch').length===MMGuide.CHAPTERS.length && MMGuide.CHAPTERS.length>=7);
ok('guideX', vis($('mmgx')) && hit($('mmgx')));
let waited=0; while(waited<15000 && !(v.currentTime>0.6 && !v.paused)){ await sleep(300); waited+=300; }
o.vt=+v.currentTime.toFixed(2); o.vdur=+(v.duration||0).toFixed(1); o.vsize=[v.videoWidth,v.videoHeight];
ok('guidePlays', v.currentTime>0.6 && !v.paused); ok('guide1080p', v.videoWidth===1920 && v.videoHeight===1080);
ok('guide2to5min', v.duration>=120 && v.duration<=300);
const last=MMGuide.CHAPTERS[MMGuide.CHAPTERS.length-1].t; ok('chaptersInVideo', last < v.duration);
const ch=g.querySelectorAll('.mmg-ch')[3]; await tap(ch); await sleep(1200);
ok('chapterSeeks', Math.abs(v.currentTime-MMGuide.CHAPTERS[3].t)<3 && ch.classList.contains('is-on'));
await tap($('mmgx')); await sleep(400); ok('guideXCloses', !vis(g) && v.paused);
ok('stageAfterGuide', vis($('stage')));
await tap($('howto')); await sleep(800); ok('reopens', vis(g)); ok('replayFromStart', v.currentTime<3);
await esc(); ok('guideEscCloses', !vis(g) && v.paused);
await tap($('howto')); await sleep(700); history.back(); await sleep(800); ok('guideBackCloses', !vis(g) && v.paused);
ok('stageAfterAll', !!$('stage')&&$('stage').isConnected&&vis($('stage')));
// Show tips again
await tap($('howto')); await sleep(500); await tap($('mmgtips')); ok('tipsReset', Object.keys(MMGuide.seen()).length===0); await esc();
await rail('animate'); await sleep(300); ok('tipAgain', !!tipNow() && tipNow().dataset.tip==='rail-animate'); if(tipNow()) await esc();
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
