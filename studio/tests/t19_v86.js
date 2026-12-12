(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v96: the app now OPENS in landscape; this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (Exit landscape)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v86 test · every option once per screen, Layers as timeline track headers (icon, name, show/hide, lock), New project = blank
//   python3 studio/tests/run.py index.html studio/tests/t19_v86.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
// labels that are the same word for different things (a body action vs a face, a move segment's walk vs the character's Walk, ◀ Move / Move ▶)
const SAME_WORD_OK=new Set(['move','walk','run','jump','surprised','shy','scared','happy','sad','angry','laugh','cry','normal']);
function vis(el){ if(!el.getClientRects().length) return false; const s=getComputedStyle(el); if(s.visibility==='hidden'||s.display==='none') return false; for(let p=el;p;p=p.parentElement) if(p.hidden) return false; const r=el.getBoundingClientRect(); return r.width>2&&r.height>2; }
const norm=t=>t.replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim().toLowerCase();
function dups(){ const m={}; [...document.querySelectorAll('button,label.x-btn,[role=tab],[role=button]')].filter(vis).filter(e=>!e.closest('#tltrack')&&!e.closest('#mmstudio')).forEach(e=>{ const k=norm((e.textContent||'').trim()||e.getAttribute('aria-label')||''); if(!k||SAME_WORD_OK.has(k)) return; (m[k]=m[k]||[]).push(e.id||e.className||e.tagName); }); return Object.keys(m).filter(k=>m[k].length>1).map(k=>k+'×'+m[k].length); }
const oc=document.createElement('canvas'), og=oc.getContext('2d',{willReadFrequently:true});
const pix=()=>{ const cv=$('preview'); oc.width=cv.width; oc.height=cv.height; og.drawImage(cv,0,0); const d=og.getImageData(0,0,oc.width,oc.height).data; let s=0; for(let i=0;i<d.length;i+=89) s+=d[i]+d[i+1]*3+d[i+2]*7; return s; };
// 1 · duplicates: empty app, every tab, with a clip / character / object selected and the edit tools open
const all=[]; const chk=n=>{ const d=dups(); if(d.length) all.push(n+': '+d.join(',')); };
chk('start');
$('blank').click(); await sleep(500);
$('addchar').click(); await sleep(400); $('padd').click(); await sleep(400);
$('tab-objects').click(); await sleep(200); $('obadd').click(); await sleep(400);
for(const t of [...document.querySelectorAll('[role=tab]')].filter(vis)){ t.click(); await sleep(300); chk(t.id); }
$('tab-edit').click(); await sleep(300);
HSlayers.select('char',chars[0]); await sleep(300); $('edopen').click(); await sleep(500); chk('charTools');
HSlayers.select('obj',objs[0]); await sleep(300); $('edopen').click(); await sleep(500); chk('objTools');
HSlayers.deselect(); H.setSel(0); H.showClip(); await sleep(300); $('edopen').click(); await sleep(500); chk('clipTools');
if(!$('tlsheet').hidden) $('tlshclose').click(); await sleep(200);
o.dups=all; ok('noDuplicates', all.length===0);
ok('tabsOnce', !vis(document.querySelector('#home [data-go="tab-music"]')) && !vis($('tab-studio3d')) && vis($('st3top')) && vis($('tab-music')));
ok('featuresKept', !!$('cdel') && !!$('csplit') && !!$('cdup') && !!$('plist') && !!$('oblist')); // still in the page for the code that clicks them
// 2 · track headers: icon, name, 👁, 🔒 for characters / objects; time 0 starts after the header column
await sleep(500); const hd=k=>document.querySelector('#tlicons .x-th[data-k="'+k+'"]');
o.heads=[...document.querySelectorAll('#tlicons .x-th')].map(d=>d.getAttribute('data-k')+':'+d.querySelector('.x-thn').textContent).join(' | ');
const tl=$('tl');
ok('headsLayers', !!(hd('char')&&hd('obj')&&hd('clip')&&hd('char').querySelector('[data-th=vis]')&&hd('char').querySelector('[data-th=lock]')&&hd('obj').querySelector('[data-th=lock]')));
ok('headName', hd('char').querySelector('.x-thn').textContent===chars[0].name);
const cb=document.querySelector('#tllayers .x-lbar--char').getBoundingClientRect(); ok('barsAfterHeads', cb.left>=hd('char').getBoundingClientRect().right-1);
tl.scrollLeft=150; await sleep(400); ok('headsStayLeft', Math.abs(hd('char').getBoundingClientRect().left-tl.getBoundingClientRect().left)<3); tl.scrollLeft=0; await sleep(300);
// name tap selects the layer
// the header lets a finger through to the bar under it; only 👁 / 🔒 take taps
{ hd('char').scrollIntoView({block:'center',inline:'nearest'}); /* v95: in landscape the timeline is a small scrolling box under the preview */ tl.scrollLeft=H.LP+20; await sleep(300); const hr=hd('char').getBoundingClientRect(), px=hr.left+30, py=hr.top+hr.height/2, el=document.elementFromPoint(px,py), vb=document.elementFromPoint(hd('char').querySelector('[data-th=vis]').getBoundingClientRect().left+5,py); ok('headPassThrough', !!(el&&el.closest('.x-lbar'))&&!!(vb&&vb.closest('[data-th=vis]'))); tl.scrollLeft=0; await sleep(300); }
// 👁 hide: left out of the preview (and export: same render), bar dimmed, header struck; undo puts it back
H.seek(1); await sleep(300); H.drawNow(); const p0=pix();
hd('char').querySelector('[data-th=vis]').click(); await sleep(400); H.drawNow(); const p1=pix();
ok('hideFlag', chars[0].hid===true && document.querySelector('#tllayers .x-lbar--char').classList.contains('is-hid') && hd('char').classList.contains('is-off'));
ok('hiddenNotDrawn', p1!==p0 && chars.length===1);
hd('char').querySelector('[data-th=vis]').click(); await sleep(400); H.drawNow(); ok('showAgain', !chars[0].hid && pix()===p0);
hd('char').querySelector('[data-th=vis]').click(); await sleep(1200); HSundo.flush&&HSundo.flush(); $('tlundo').click(); await sleep(600); ok('undoHide', !window.chars[0].hid);
// 🔒 lock: no delete, no drag, no linked move; unlock
await sleep(400); hd('char').querySelector('[data-th=lock]').click(); await sleep(400); ok('lockFlag', chars[0].lk===true);
HSlayers.select('char',chars[0]); await sleep(200); const n0=chars.length; $('tldel').click(); await sleep(300); ok('lockedNoDelete', chars.length===n0);
const bar=document.querySelector('#tllayers .x-lbar--char'); bar.scrollIntoView({block:'center',inline:'center',behavior:'instant'}); await sleep(200);
const r=bar.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2, a0=chars[0].a;
await __touch('touchStart',[{x,y}]); for(let k=1;k<=10;k++){ await __touch('touchMove',[{x:x+8*k,y}]); await sleep(16);} await __touch('touchEnd',[]); await sleep(500);
ok('lockedNoDrag', chars[0].a===a0);
hd('char').querySelector('[data-th=lock]').click(); await sleep(300); ok('unlock', !chars[0].lk);
// saved with the project
hd('obj').querySelector('[data-th=lock]').click(); await sleep(300); const snap=HSproj.snapshot(); ok('savedInProject', snap.objs[0].lk===true);
// 3 · New project: confirm (there is work), then a fully blank project: empty stage and timeline
let asked=0; window.confirm=()=>{asked++; return true;};
// v87: New project opens a dialog (name; with work: Save to Drafts / Delete / Cancel) instead of window.confirm
async function newP(){ $('pjnew').click(); await sleep(500); if(!$('npsave').hidden){ asked++; $('npsave').click(); } else $('npgo').click(); }
await newP(); await sleep(3500);
const S=H.S; o.afterNew={clips:H.clips().length, chars:chars.length, objs:objs.length, music:S.music.length, fx:S.fx.length, anims:S.anims.length, lines:(window.lines||[]).length, bars:document.querySelectorAll('#tltrack .x-lbar').length, clipBtns:$('tlclips').children.length, clock:$('clock').textContent, dir:JSON.stringify(MMDIR.state().plan), story:MMDIR.state().story||''};
ok('askedOnce', asked===1);
ok('newBlank', H.clips().length===0&&chars.length===0&&objs.length===0&&S.music.length===0&&S.fx.length===0&&S.anims.length===0&&(window.lines||[]).length===0&&o.afterNew.bars===0&&o.afterNew.clipBtns===0);
ok('newNoScript', !(MMScript.state().text||'').trim() && !MMDIR.state().plan && !(MMDIR.state().story||'').trim());
ok('newClock', $('clock').textContent==='0:00 / 0:00' && !HSlayers.sel() && $('tlundo').disabled);
await sleep(300); const cv=$('preview'); oc.width=cv.width; oc.height=cv.height; og.drawImage(cv,0,0); const d=og.getImageData(0,0,oc.width,oc.height).data; let plain=true; for(let i=0;i<d.length;i+=4*97) if(Math.abs(d[i]-242)>3||Math.abs(d[i+1]-242)>3||Math.abs(d[i+2]-247)>3){plain=false;break;}
ok('emptyStage', plain && !$('empty').hidden);
// an empty project needs no question
asked=0; await newP(); await sleep(3000); ok('emptyNoAsk', asked===0 && H.clips().length===0);
// 4 · first character into the blank project: a plain stage appears so it shows and plays
$('addchar').click(); await sleep(400); $('padd').click(); await sleep(800);
ok('stageForChar', H.clips().length===1 && H.clips()[0].bg==='plain' && chars.length===1 && !!H.S.kind);
H.seek(1); await sleep(300); H.drawNow(); oc.width=cv.width; og.drawImage(cv,0,0); const d2=og.getImageData(0,0,oc.width,oc.height).data; let other=0; for(let i=0;i<d2.length;i+=4*13) if(Math.abs(d2[i]-242)>20) other++; ok('charOnStage', other>20);
$('tab-objects').click(); await sleep(200); $('obadd').click(); await sleep(500); ok('noSecondStage', H.clips().length===1 && objs.length===1);
$('tab-edit').click(); await sleep(300);
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
