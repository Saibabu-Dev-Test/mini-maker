(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
// v96: the app now OPENS in landscape; this older test starts from the pre-v96 start state (portrait editor, or the auto
//   landscape in a short landscape window), so leave the launch landscape first (Exit landscape)
if(window.HSland&&HSland.on()){ await HSland.exit(); await sleep(700); }
 window.confirm=()=>true;
// v87 test · empty timeline rows (pick + Delete, undo/redo, no overlap), last clip deleted keeps a plain stage,
//   New project dialog (name; Save to Drafts / Delete / Cancel), name chip rename, blank project = fewer options
//   python3 studio/tests/run.py index.html studio/tests/t20_v87.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
function vis(el){ if(!el||!el.getClientRects().length) return false; const s=getComputedStyle(el); if(s.visibility==='hidden'||s.display==='none') return false; for(let p=el;p;p=p.parentElement) if(p.hidden) return false; const r=el.getBoundingClientRect(); return r.width>2&&r.height>2; }
const SAME_WORD_OK=new Set(['move','walk','run','jump','surprised','shy','scared','happy','sad','angry','laugh','cry','normal']);
const norm=t=>t.replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim().toLowerCase();
function dups(){ const m={}; [...document.querySelectorAll('button,label.x-btn,[role=tab],[role=button]')].filter(vis).filter(e=>!e.closest('#tltrack')&&!e.closest('#mmstudio')).forEach(e=>{ const k=norm((e.textContent||'').trim()||e.getAttribute('aria-label')||''); if(!k||SAME_WORD_OK.has(k)) return; (m[k]=m[k]||[]).push(e.id||e.className||e.tagName); }); return Object.keys(m).filter(k=>m[k].length>1).map(k=>k+'×'+m[k].length); }
async function tap(x,y){ await __touch('touchStart',[{x,y}]); await sleep(60); await __touch('touchEnd',[]); await sleep(450); }
const rowsR=()=>[...document.querySelectorAll('#tltrack .x-lrow')].map(r=>r.getBoundingClientRect());
const overlap=()=>{ const R=rowsR(); for(let i=0;i<R.length;i++) for(let j=i+1;j<R.length;j++){ const a=R[i],b=R[j]; if(a.top<b.bottom-1&&b.top<a.bottom-1) return true; } return false; };
const tlR=()=>$('tl').getBoundingClientRect();
const drNames=()=>[...document.querySelectorAll('#drlist li b')].map(b=>b.textContent);
// 1 · New project from a fresh app (no work): the dialog asks only for the name
$('pjnew').click(); await sleep(600);
ok('dlgOpen', !$('npdlg').hidden && vis($('npname')) && /^Movie \d+$/.test($('npname').value) && $('npsave').hidden && $('npdel').hidden && vis($('npgo')) && vis($('npno')));
$('npname').value='Alpha'; $('npgo').click(); await sleep(3200);
ok('named', $('pjname').value==='Alpha' && $('pjchip').textContent.indexOf('Alpha')>=0 && $('npdlg').hidden);
// 2 · a blank project shows only what is needed to start
await sleep(400);
ok('blankMode', MMBlank.on());
o.blankVisible=['file','blank','addchar','addobj','tab-script','tab-director','tab-people','tab-objects','pjchip','godrafts','tlundo'].filter(id=>!vis(id==='file'?document.querySelector('label[for=file]'):$(id)));
ok('blankHasEssentials', o.blankVisible.length===0);
o.blankHidden=['tab-edit','tab-colour','tab-prompt','tab-draw','tab-music','tab-export','tldel','tldup','tlsplit','mmrbar','zout','play','mmprobtn'].filter(id=>vis($(id)));
ok('blankFewer', o.blankHidden.length===0);
o.dupBlank=dups(); ok('blankNoDup', o.dupBlank.length===0);
// 3 · first character: everything comes back
$('addchar').click(); await sleep(400); $('padd').click(); await sleep(900);
ok('fullMode', !MMBlank.on() && vis($('tab-export')) && vis($('tab-music')) && vis($('tldel')) && vis($('play')) && !vis($('addobj')) && H.clips().length===1 && chars.length===1);
$('tab-edit').click(); await sleep(300);
o.dupFull=dups(); ok('fullNoDup', o.dupFull.length===0);
// 4 · the empty "+ Add music" row: its own space (no row on top of it), tap = picked, Delete removes only the row
await sleep(500);
ok('noOverlap', !overlap());
$('tlclips').children[0].scrollIntoView({block:'center',behavior:'instant'}); await sleep(200); let cb=$('tlclips').children[0].getBoundingClientRect(); await tap(Math.min(cb.left+60,tlR().right-30), cb.top+cb.height/2);
ok('clipPicked', H.sel()===0);
let mr=document.querySelector('#tlaudio .x-lrow[data-k=mus]'); ok('musRowEmpty', !!mr && !mr.querySelector('.x-lbar'));
mr.scrollIntoView({block:'center',behavior:'instant'}); await sleep(200); let r=mr.getBoundingClientRect(); await tap(tlR().right-40, r.top+r.height/2);
ok('rowPicked', !!MMR.rowSel() && MMR.rowSel().k==='mus' && mr.classList.contains('mmr-rsel') && !$('tldel').disabled);
// a tap on a clip gives Delete back to the clip
$('tlclips').children[0].scrollIntoView({block:'center',behavior:'instant'}); await sleep(200); cb=$('tlclips').children[0].getBoundingClientRect(); await tap(Math.min(cb.left+60,tlR().right-30), cb.top+cb.height/2); await sleep(450);
ok('clipTapEndsRowPick', !MMR.rowSel() && !mr.classList.contains('mmr-rsel'));
mr=document.querySelector('#tlaudio .x-lrow[data-k=mus]'); mr.scrollIntoView({block:'center',behavior:'instant'}); await sleep(200); r=mr.getBoundingClientRect(); await tap(tlR().right-40, r.top+r.height/2);
const h0=parseInt($('tltrack').style.height), c0=H.clips().length, n0=chars.length; await sleep(900);
$('tldel').click(); await sleep(900);
ok('rowDeleted', !document.querySelector('#tlaudio .x-lrow') && !document.querySelector('#tlicons .x-th[data-k=mus]') && H.clips().length===c0 && chars.length===n0 && parseInt($('tltrack').style.height)<h0 && !overlap() && H.S.tlh && H.S.tlh.mus===1);
ok('rowSavedInProject', HSproj.snapshot().tlh && HSproj.snapshot().tlh.mus===1);
ok('headsInStep', (()=>{ const ch=document.querySelector('#tlicons .x-th[data-k=char]'), rw=document.querySelector('#tllayers .x-lrow[data-k=char]'); return !!(ch&&rw) && Math.abs(ch.getBoundingClientRect().top-rw.getBoundingClientRect().top)<3; })());
$('tlundo').click(); await sleep(900);
ok('undoRow', !!document.querySelector('#tlaudio .x-lrow[data-k=mus]') && !(H.S.tlh&&H.S.tlh.mus) && chars.length===n0 && !overlap());
$('tlredo').click(); await sleep(900);
ok('redoRow', !document.querySelector('#tlaudio .x-lrow') && !overlap());
// 5 · v89: a tap on a blank spot of a character row picks that character (was: lets go, v87)
HSlayers.deselect(true); await sleep(300);
if(!chars[0]) throw new Error('no character left'); chars[0].b=3; HSlayers.draw(); await sleep(400);
document.querySelector('#tllayers .x-lrow[data-k=char]').scrollIntoView({block:'center',behavior:'instant'}); await sleep(200); const crow=document.querySelector('#tllayers .x-lrow[data-k=char]').getBoundingClientRect();
await tap(tlR().right-30, crow.top+crow.height/2);
// v89: a blank spot on a row that has a bar picks that row's layer (lit row + header) instead of letting go
// v92: a blank spot on a row with a bar selects only that row's gap (yellow block) instead
ok('blankRowTapGap', !HSlayers.sel() && !!MMR.rowGap() && MMR.rowGap().k==='char' && chars.length===1 && !!document.querySelector('#tllayers .x-lrow[data-k=char] .mmr-rgap')); MMR.clearRowGap();
// 6 · deleting the last clip (🔓 Unlinked) while a character stays: a plain stage keeps it on screen and playable
await newP('Delta'); await sleep(300);
$('blank').click(); await sleep(500); $('addchar').click(); await sleep(400); $('padd').click(); await sleep(800); $('tab-edit').click(); await sleep(300);
ok('blankScene', H.clips().length===1 && H.clips()[0].name!=='Stage');
MMR.link(false); HSlayers.deselect(); H.setSel(0); H.showClip(); await sleep(1200);
$('tldel').click(); await sleep(1200);
ok('stageKept', H.clips().length===1 && H.clips()[0].name==='Stage' && H.clips()[0].bg==='plain' && chars.length===1 && H.S.duration>0 && !!H.S.kind && !overlap());
$('tlundo').click(); await sleep(900);
ok('undoClip', H.clips().length===1 && H.clips()[0].name!=='Stage' && chars.length===1);
MMR.link(true);
// 7 · New project with work: Save to Drafts / Delete / Cancel
$('pjnew').click(); await sleep(600);
ok('dlgWork', vis($('npsave')) && vis($('npdel')) && vis($('npno')) && !vis($('npgo')) && /Delta/.test($('npmsg').textContent));
$('npno').click(); await sleep(400);
ok('cancelKeeps', $('npdlg').hidden && H.clips().length===1 && chars.length===1 && $('pjname').value==='Delta');
await sleep(1600); // autosave
$('pjnew').click(); await sleep(500); $('npname').value='Beta'; $('npsave').click(); await sleep(3500);
ok('savedToDrafts', $('pjname').value==='Beta' && H.clips().length===0 && chars.length===0 && MMBlank.on());
document.querySelector('#home [data-go=projects]').click(); await sleep(900);
o.drafts1=drNames(); ok('draftKept', o.drafts1.indexOf('Delta')>=0);
$('addchar').click(); await sleep(400); $('padd').click(); await sleep(900); $('tab-edit').click(); await sleep(2500); // Beta gets work + autosave
document.querySelector('#home [data-go=projects]').click(); await sleep(300); document.querySelector('#home [data-go=projects]').click(); await sleep(900);
o.drafts2=drNames(); ok('betaSaved', o.drafts2.indexOf('Beta')>=0);
$('pjnew').click(); await sleep(500); $('npname').value='Gamma';
$('npdel').click(); await sleep(300);
ok('deleteAsksAgain', !$('npdlg').hidden && /again/i.test($('npdel').textContent) && chars.length===1);
$('npdel').click(); await sleep(3500);
document.querySelector('#home [data-go=projects]').click(); await sleep(300); document.querySelector('#home [data-go=projects]').click(); await sleep(1200);
o.drafts3=drNames();
ok('deleted', $('pjname').value==='Gamma' && chars.length===0 && H.clips().length===0 && o.drafts3.indexOf('Beta')<0 && o.drafts3.indexOf('Delta')>=0);
// 8 · the name chip renames the project
$('pjchip').click(); await sleep(400);
ok('renameDlg', !$('npdlg').hidden && $('npname').value==='Gamma' && vis($('npgo')) && $('npgo').textContent==='Save' && !vis($('npsave')));
$('npname').value='Gamma Two'; $('npgo').click(); await sleep(500);
ok('renamed', $('pjname').value==='Gamma Two' && $('pjchip').textContent.indexOf('Gamma Two')>=0);
// Escape closes
$('pjnew').click(); await sleep(400); $('npname').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(200);
ok('escCloses', $('npdlg').hidden && $('pjname').value==='Gamma Two');
$('tab-edit').click(); window.scrollTo(0,0);
async function newP(nm){ $('pjnew').click(); await sleep(500); $('npname').value=nm; if(!$('npsave').hidden) $('npsave').click(); else $('npgo').click(); await sleep(3300); }
}catch(e){ o.exception=String(e)+' '+(e.stack||'').split('\n').slice(0,3).join(' / '); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o;})()
