(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v130 · 🎬 Make Film screen (makefilm.js, window.MMFILM). Owner: pick a Mahabharatam scene (English / Telugu text) or own
// story, Art Rig characters, a language and a voice per character; film gets voices, background music and subtitles, then
// preview and ⬇ Export MP4; everything free / offline, real data only.
//  MM_TTS_LOCAL=1 MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t72_makefilm.js shot.png 915 412   (and 412 915)
//  (MM_TTS_LOCAL=1 = local copies of the voice engine + en_US hfc_male/female + te_IN venkatesh/maya in studio/tests/_tts/)
// Checks: button only in the Story group, opens the screen over the whole app, controls on screen; 13 scenes + own story;
// scene 1 English: Narrator + Bhishma (Art Rig bhishma), 4 real voice lines, music under the voices (ducked), mouth moves only
// inside the speaker's own lines, subtitles drawn; ▶ preview plays / pauses / seeks; ⬇ Export MP4 = every frame, H.264/VP9 +
// AAC/Opus, plays back as 1280x720 with the film's length; Telugu: Telugu words + Telugu voices, a voice chosen per character
// is used and remembered; own story ("Name: line"): its speakers, Meera rig; ✕ / Esc / Back close it and it opens again.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id);
o.viewport=innerWidth+'x'+innerHeight; await sleep(1500); o.turned=document.body.classList.contains('x-rot');
const vis=e=>{ if(!e||!e.isConnected) return false; for(let p=e;p&&p!==document.documentElement;p=p.parentElement){ const cs=getComputedStyle(p); if(p.hidden||cs.display==='none'||cs.visibility==='hidden') return false; } const r=e.getBoundingClientRect(); return r.width>4&&r.height>4&&r.right>0&&r.bottom>0&&r.left<innerWidth+1&&r.top<innerHeight+1; };
const hit=e=>{ const r=e.getBoundingClientRect(); const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return !!h&&(h===e||e.contains(h)); };
const tap=async el=>{ if(el.closest&&el.closest('#mmfilm')){ el.scrollIntoView({block:'nearest'}); await sleep(150); } const r=el.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2; await __touch('touchStart',[{x,y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(450); };
const rail=async g=>{ await tap(document.querySelector('#mmrail [data-rail="'+g+'"]')); await sleep(300); };
const until=async(f,ms)=>{ const t=Date.now(); while(Date.now()-t<ms){ if(f()) return true; await sleep(250);} return false; };
const setSel=(el,v)=>{ el.value=v; el.dispatchEvent(new Event('change',{bubbles:true})); };
const onScreen=e=>{ const r=e.getBoundingClientRect(); return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1; };
try{
try{ if(window.MMGuide&&MMGuide.tip&&MMGuide.tip()) MMGuide.hideTip(); }catch(e){} window.__mmNoTips=1;
// A · the button lives in the Story group only
await rail('add'); ok('btnHiddenInAdd', !vis($('mkfilm')));
await rail('story'); const B=$('mkfilm'); ok('btnInStory', vis(B)&&hit(B));
// B · it opens the screen over the whole app
await tap(B); await until(()=>vis($('mmfilm'))&&$('mmf-src')&&$('mmf-src').options.length>1, 30000);
const D=$('mmfilm'), dr=D.getBoundingClientRect(); o.screen=[Math.round(dr.width),Math.round(dr.height)];
ok('opens', vis(D)); ok('coversApp', dr.width*dr.height>=innerWidth*innerHeight*0.95);
const cv=$('mmf-cv'), cr=cv.getBoundingClientRect(); o.canvasBox=[Math.round(cr.width),Math.round(cr.height)];
ok('previewSize', Math.min(cr.width,cr.height)>=110&&Math.max(cr.width,cr.height)>=200);
const ctrls=['mmf-make','mmf-src','mmf-lang','mmf-close'].map($); o.ctrlOnScreen=ctrls.map(e=>e.id+':'+(vis(e)&&onScreen(e)));
ok('controlsOnScreen', ctrls.every(e=>vis(e)&&onScreen(e)));
o.stories=$('mmf-src').options.length; ok('scenesPlusOwn', o.stories===14&&$('mmf-src').options[13].value==='own');
// C · scene 1, English
setSel($('mmf-src'),'0'); setSel($('mmf-lang'),'en'); await sleep(300);
let st=MMFILM.state(); o.sp1=st.speakers.map(s=>s.name+'/'+s.rig+'/'+s.voice);
ok('scene1Cast', st.speakers.length===2&&st.speakers[0].name==='Narrator'&&st.speakers[1].rig==='bhishma'&&/^en_/.test(st.speakers[1].voice));
ok('castRowsShown', $('mmf-castbox').querySelectorAll('select[data-voice]').length===2&&$('mmf-castbox').querySelectorAll('select[data-rig]').length===1);
let t0=Date.now(); await tap($('mmf-make')); await until(()=>MMFILM.state().ready||/⚠/.test($('mmf-st').textContent), 400000);
o.buildEnS=(Date.now()-t0)/1000; o.statusEn=$('mmf-st').textContent; st=MMFILM.state();
ok('builtEn', st.ready&&st.lines===4&&st.dur>15&&st.dur<90); o.durEn=+st.dur.toFixed(2);
let F=MMFILM.film(), M=MMFILM.mix();
o.lineDurs=F.lines.map(l=>+l.d.toFixed(2)); ok('realVoices', F.lines.every(l=>l.d>0.8&&l.v.r.pcm.length>l.v.r.sr*0.8&&/^en_/.test(l.v.r.voice)));
ok('linesEnglish', F.lines.every(l=>!/[\u0C00-\u0C7F]/.test(l.text)&&/[a-z]/i.test(l.text)));
// D · music under the voices: music between lines, voices louder, music ducked (rms inside lines vs between)
const rms=(a,s,e)=>{ s=Math.max(0,Math.floor(s*M.sr)); e=Math.min(a.length,Math.floor(e*M.sr)); let q=0; for(let i=s;i<e;i++) q+=a[i]*a[i]; return Math.sqrt(q/Math.max(1,e-s)); };
const inL=t=>F.lines.some(l=>t>=l.t-0.2&&t<l.t+l.d+0.3);
let gaps=[]; for(let t=2.5;t<F.dur-3;t+=0.25) if(!inL(t)&&!inL(t+0.25)) gaps.push(rms(M.L,t,t+0.25));
const voiceR=F.lines.map(l=>rms(M.L,l.t,l.t+l.d)); o.musicGapRms=gaps.length?+(gaps.reduce((a,b)=>a+b,0)/gaps.length).toFixed(4):null; o.voiceRms=voiceR.map(v=>+v.toFixed(4));
ok('musicThere', M.music===true&&M.musicPeak>0.01&&o.musicGapRms>0.004);
ok('voiceOverMusic', voiceR.every(v=>v>o.musicGapRms*2));
// E · lip sync: the speaker's mouth moves only inside his own voice lines
let inside=0, outside=0;
F.segs.filter(s=>s.k==='shot').forEach(seg=>{ Object.keys(seg.actors).forEach(n=>{ const A=seg.actors[n];
  for(let t=seg.t0;t<seg.t1;t+=0.1){ const lt=t-seg.T0, talk=A.pose(lt).face.talk||0, own=F.lines.some(l=>l.who===n&&t>=l.t&&t<l.t+l.d);
    if(talk>0.05){ if(own) inside++; else outside++; } } }); });
o.mouth={inside,outside}; ok('lipSync', inside>20&&outside===0);
// F · frames: picture drawn, subtitles drawn on a dialogue frame
const g=cv.getContext('2d'); const L1=F.lines.find(l=>l.who!=='Narrator'); const tm=L1.t+L1.d/2;
const rc=document.createElement('canvas'); rc.width=cv.width; rc.height=cv.height; const rg=rc.getContext('2d',{willReadFrequently:true});
const px=()=>{ rg.drawImage(cv,0,0); return rg.getImageData(0,0,cv.width,cv.height).data; };
MMFILM.seek(tm); const a=px(); F.subs=false; MMFILM.seek(tm); const b=px(); F.subs=true; MMFILM.seek(tm);
let sd=0,n=0,mean=0,vv=0; for(let y=cv.height-170;y<cv.height-30;y+=2) for(let x=100;x<cv.width-100;x+=2){ const i=(y*cv.width+x)*4; sd+=Math.abs(a[i]-b[i]); n++; }
for(let i=0;i<a.length;i+=400){ mean+=a[i]; } mean/=a.length/400; for(let i=0;i<a.length;i+=400){ vv+=(a[i]-mean)**2; } o.frameStd=+Math.sqrt(vv/(a.length/400)).toFixed(1);
o.subDiff=+(sd/n).toFixed(1); ok('pictureDrawn', o.frameStd>15); ok('subtitlesDrawn', o.subDiff>8);
window.__shots={film_en:cv.toDataURL('image/jpeg',0.85)};
// G · preview: play, pause, seek
MMFILM.seek(0); await tap($('mmf-play')); await sleep(1800); const p1=MMFILM.state();
ok('previewPlays', p1.playing&&p1.pos>0.8&&/❚/.test($('mmf-play').textContent));
await tap($('mmf-play')); const pz=MMFILM.state().pos; await sleep(700); ok('previewPauses', !MMFILM.state().playing&&Math.abs(MMFILM.state().pos-pz)<0.05);
const sk=$('mmf-seek'); sk.value=10; sk.dispatchEvent(new Event('input',{bubbles:true})); ok('seek', Math.abs(MMFILM.state().pos-10)<0.05);
// H · ⬇ Export MP4 (every frame, then the MP4 is played back)
t0=Date.now(); MMFILM.last=null; await tap($('mmf-exp')); await until(()=>MMFILM.last||/⚠/.test($('mmf-st').textContent), 600000);
const X=MMFILM.last; o.exportS=(Date.now()-t0)/1000;
o.mp4=X?{name:X.name,mb:+(X.size/1048576).toFixed(2),frames:X.frames,dur:+X.dur.toFixed(2),video:X.video,audio:X.audio,secs:+X.secs.toFixed(1)}:$('mmf-st').textContent;
ok('exported', !!X&&X.size>200000&&X.frames===Math.round(F.dur*24)&&/^(avc1|vp09)/.test(X.video)&&/^(aac|opus)$/.test(X.audio)&&/\.mp4$/.test(X.name));
if(X){ const v=document.createElement('video'); v.muted=true; v.src=URL.createObjectURL(X.blob); await new Promise(r=>{ v.onloadedmetadata=r; v.onerror=r; setTimeout(r,15000); });
  o.mp4Play={w:v.videoWidth,h:v.videoHeight,dur:+(v.duration||0).toFixed(2)}; ok('mp4Plays', v.videoWidth===1280&&v.videoHeight===720&&Math.abs(v.duration-F.dur)<0.5); URL.revokeObjectURL(v.src); }
// I · Telugu + a voice chosen per character
setSel($('mmf-lang'),'te'); await sleep(400);
ok('teluguNote', /తెలుగు/.test($('mmf-tnote').textContent));
const vs=$('mmf-castbox').querySelector('select[data-voice="Bhishma"]'); ok('voiceListTe', !!vs&&[...vs.options].some(x=>x.value==='te_IN-venkatesh-medium'));
setSel(vs,'te_IN-maya-medium'); await sleep(300);
st=MMFILM.state(); o.spTe=st.speakers.map(s=>s.name+'/'+s.voice);
ok('voiceChosen', st.speakers.find(s=>s.name==='Bhishma').voice==='te_IN-maya-medium'&&MMTTS.chosen('te','Bhishma')==='te_IN-maya-medium');
t0=Date.now(); await tap($('mmf-make')); await until(()=>MMFILM.state().ready||/⚠/.test($('mmf-st').textContent), 400000);
o.buildTeS=(Date.now()-t0)/1000; o.statusTe=$('mmf-st').textContent; F=MMFILM.film();
ok('builtTe', MMFILM.state().ready&&F.lines.length===4);
ok('teluguWords', F.lines.every(l=>/[\u0C00-\u0C7F]/.test(l.text)));
ok('teluguVoices', F.lines.every(l=>/^te_IN/.test(l.v.r.voice)&&l.d>0.8)&&F.lines.filter(l=>l.who==='Bhishma').every(l=>l.v.r.voice==='te_IN-maya-medium'));
MMFILM.seek(F.lines[1].t+0.5); window.__shots.film_te=cv.toDataURL('image/jpeg',0.85);
MMTTS.setVoice('te','Bhishma',''); MMFILM.set({voice:{Bhishma:''}});
// J · own story
setSel($('mmf-src'),'own'); setSel($('mmf-lang'),'en'); await sleep(300);
ok('ownBoxShown', vis($('mmf-own')));
const ta=$('mmf-own'); ta.value='# At the temple\nMeera: Hello Ravi, shall we go to the temple today?\nRavi: Yes Meera, let us go now.\nThey walked to the temple together.'; ta.dispatchEvent(new Event('input',{bubbles:true})); await sleep(700);
st=MMFILM.state(); o.spOwn=st.speakers.map(s=>s.name+'/'+s.rig+'/'+s.voice);
ok('ownCast', st.speakers.some(s=>s.name==='Meera'&&s.rig==='meera')&&st.speakers.some(s=>s.name==='Ravi'&&s.rig&&s.rig!=='meera')&&st.speakers.some(s=>s.name==='Narrator'));
await tap($('mmf-make')); await until(()=>MMFILM.state().ready||/⚠/.test($('mmf-st').textContent), 300000);
F=MMFILM.film(); ok('builtOwn', MMFILM.state().ready&&F.lines.length===3&&F.segs[0].s.title==='At the temple'); o.durOwn=+(F.dur||0).toFixed(2);
MMFILM.seek(F.lines[0].t+0.6); window.__shots.film_own=cv.toDataURL('image/jpeg',0.85);
// K · ✕ / Esc / Back close it; it opens again with the film kept
await tap($('mmf-close')); ok('closeX', !vis($('mmfilm')));
await rail('story'); await tap($('mkfilm')); await sleep(800); ok('reopens', vis($('mmfilm'))&&MMFILM.state().ready);
window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(700); ok('closeEsc', !vis($('mmfilm')));
await tap($('mkfilm')); await sleep(800); history.back(); await sleep(900); ok('closeBack', !vis($('mmfilm')));
ok('stageKept', !!$('stage')&&$('stage').isConnected);
// leave it open on scene 1 English for the screenshot
await tap($('mkfilm')); await sleep(500); setSel($('mmf-src'),'0'); setSel($('mmf-lang'),'en'); await sleep(200);
await tap($('mmf-make')); await until(()=>MMFILM.state().ready, 300000); F=MMFILM.film(); const L2=F.lines.find(l=>l.who!=='Narrator'); MMFILM.seek(L2.t+L2.d*0.4);
}catch(e){ o.error=String(e&&e.stack||e); fails.push('error'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
