(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v130 · owner 2026-12-28: 🎬 Make Film (rail → Story): paste a "Name: line" script → scenes + cast → one English voice per
// character (Piper LibriTTS, local copy in studio/tests/_tts) → lip sync → WebAudio music (ducked) → preview → MP4 export.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t72_film.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id); window.__shots={};
const vis=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]'); };
const onScreen=e=>{ const r=e.getBoundingClientRect(); return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1; };
try{
await sleep(1500);
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v130/.test($('appver').textContent) && /mm-v130/.test(sw) && /v130\.js/.test(sw));
// ---- reach it from the app: rail → Story → 🎬 Make Film (one entry, no copies)
const rb=document.querySelector('#mmrail [data-rail=story]'); if(rb){ rb.click(); await sleep(300); }
const ob=$('mm130open'); ok('entryInStory', vis(ob) && ob.getAttribute('data-g125')==='story' && document.querySelectorAll('#mm130open').length===1);
ob.click(); await sleep(400);
ok('opened', MM130.isOpen() && vis($('mm130')) && vis($('mm130x')) && onScreen($('mm130x')));
// ---- script reader
const P=MM130.parse(MM130.SAMPLE);
o.cast=P.cast.map(c=>c.name+'/'+c.g+'/'+c.sid);
ok('parse', P.scenes.length===2 && P.cast.length===4 && new Set(P.cast.map(c=>c.sid)).size===4 && P.scenes[0].who.join()==='ravi,sita,chintu' && P.scenes[1].items[0].kind==='act' && P.scenes[1].minor===true);
ok('genders', P.cast.map(c=>c.g).join()==='m,f,c,d');
const q=MM130.parse('Scene 1: Palace\nBhishma (angry): I will never marry!\nKunti: Children, walk the path of dharma.\nScene 2: Forest\nArjuna: I see only the bird.\nNote: this is a note line');
ok('parse2', q.scenes.length===2 && q.cast.find(c=>c.name==='Kunti').g==='f' && q.scenes[0].items[0].mood==='angry' && q.scenes[1].items[1].narr===true);
// ---- build: voices + music + mix
const api=MM130.api(); $('mm130txt').value=MM130.SAMPLE;
const t0=performance.now(); const built=await api.build(); o.buildMs=Math.round(performance.now()-t0); o.msg=$('mm130msg').textContent;
const plan=api.plan(), says=plan.ev.filter(e=>e.kind==='say');
ok('built', built===true && says.length===8 && says.every(e=>e.v&&e.v.dur>0.5) && plan.dur>20);
o.dur=+plan.dur.toFixed(2); o.lines=says.map(e=>e.name+' '+e.v.dur.toFixed(2));
ok('castUi', document.querySelectorAll('#mm130cast li').length===4 && document.querySelectorAll('#mm130scenes .mm130sc').length===2);
// ---- lip sync: a mouth opens only during that character's own line, and every speaker's mouth does open
const keys=plan.cast.map(c=>c.key); let outside=0; const inside={}; keys.forEach(k=>inside[k]=0);
for(let t=0;t<plan.dur;t+=0.05){ const e=plan.ev.find(x=>t>=x.t0&&t<x.t1); keys.forEach(k=>{ const m=api.mouth(k,t); if(m>0){ if(e&&e.kind==='say'&&e.who===k) inside[k]++; else outside++; } }); }
o.mouthInside=inside; o.mouthOutside=outside;
ok('lipSync', outside===0 && keys.every(k=>inside[k]>3));
// pauses inside a line close the mouth too (it follows the voice, not just the line)
const sl=says[1]; let closedIn=0; for(let t=sl.t0;t<sl.t1;t+=1/60) if(api.mouth(sl.who,t)===0) closedIn++; o.closedInLine=closedIn; ok('mouthFollowsVoice', closedIn>2);
// ---- music + mix: music under the title card (no voice there), voice louder than music, music ducked under lines
const mb=api.mix(); const rms=(a,b)=>{ const d=mb.getChannelData(0), sr=mb.sampleRate; let s=0,n=0; for(let i=Math.floor(a*sr);i<Math.min(d.length,b*sr);i++){ s+=d[i]*d[i]; n++; } return Math.sqrt(s/Math.max(1,n)); };
const e1=says[0]; o.rmsTitle=+rms(0.9,1.6).toFixed(4); o.rmsLine=+rms(e1.t0+0.2,e1.t1-0.2).toFixed(4);
ok('mix', !!mb && Math.abs(mb.duration-plan.dur)<0.05 && o.rmsTitle>0.004 && o.rmsLine>o.rmsTitle*1.5);
// ---- preview: play runs on the clock, pause freezes, scene list jumps
api.play(0); await sleep(1600); const tp=api.t(); ok('plays', api.playing() && tp>1.0 && tp<3.5); o.tPlay=+tp.toFixed(2);
api.pause(); const tz=api.t(); await sleep(500); ok('pauseFreezes', !api.playing() && Math.abs(api.t()-tz)<1e-6);
document.querySelectorAll('#mm130scenes .mm130sc')[1].click(); await sleep(300); o.tScene2=+api.t().toFixed(2);
ok('sceneJump', api.playing() && api.t()>=plan.scenes[1].t0-0.05 && api.t()<plan.scenes[1].t0+1.0); api.pause();
// stills for the review: Sita talking in scene 1, Chintu laughing at night in scene 2
const sita=says.find(e=>e.who==='sita'); let ts=sita.t0+0.3; for(let t=sita.t0;t<sita.t1;t+=0.02) if(api.mouth('sita',t)>0.5){ ts=t; break; }
api.seek(ts); await sleep(100); __shots['sita_'+(innerWidth>innerHeight?'land':'port')]=api.snapshot();
const ch=says.filter(e=>e.who==='chintu')[1]; let tc=ch.t0+0.3; for(let t=ch.t0;t<ch.t1;t+=0.02) if(api.mouth('chintu',t)>0.5){ tc=t; break; }
api.seek(tc); await sleep(100); __shots['night']=api.snapshot();
// ---- controls fit both ways
const ctl=()=>['mm130pp','mm130go','mm130exp','mm130x'].map($).every(e=>vis(e)&&onScreen(e));
$('mm130').querySelector('.mm130bd').scrollTop=0; await sleep(100);
ok('controls_'+(innerWidth>innerHeight?'land':'port'), ctl());
const W0=innerWidth,H0=innerHeight; await window.__vp(H0,W0); await sleep(700); $('mm130').querySelector('.mm130bd').scrollTop=0; await sleep(100);
ok('controls_'+(innerWidth>innerHeight?'land':'port'), ctl()); await window.__vp(W0,H0); await sleep(600);
// ---- MP4 export (small size here to keep the test quick; the app makes 1280×720, 854×480 in Lite mode)
const te=performance.now(); let ex=null, exErr='';
try{ ex=await api.exportMp4({w:640,noSave:true}); }catch(e){ exErr=String(e&&e.message||e); }
o.exportMs=Math.round(performance.now()-te); o.exportErr=exErr;
if(ex){ const u=new Uint8Array(await ex.blob.arrayBuffer()), s=new TextDecoder('latin1').decode(u); o.export={w:ex.w,h:ex.h,frames:ex.frames,video:ex.video,audio:ex.audio,mb:+(ex.blob.size/1e6).toFixed(2)};
  ok('mp4', ex.frames===Math.ceil(plan.dur*24) && ex.blob.size>100000 && s.slice(4,8)==='ftyp' && /moov/.test(s.slice(0,200000)) && /avc1/.test(s) && (/mp4a/.test(s)||/Opus/.test(s)) && !!ex.audio); }
else ok('mp4', false);
// ---- close
$('mm130x').click(); await sleep(300); ok('closed', !MM130.isOpen() && !vis($('mm130')));
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.PASS=fails.length===0; return o;})()
