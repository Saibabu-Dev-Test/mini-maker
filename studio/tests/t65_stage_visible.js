(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v127.2 fix · owner 2026-12-26: "Edit lo stage (video screen) poorthiga daagipothondi, scroll chesina raavatledu".
// REAL CAUSE: v125's popup manager (v125.js §3) kept a record of the full-screen video ("body.mm-vfull #stage") after the
// video left full screen through its own ✕ / ⛶ (the selector stopped matching, so the record never went away). The ✕ calls
// history.back(); v125's Back handler then found that stale record as the "top-most popup", had no entry for it any more
// and ran genericClose(#stage) → #stage.remove(). The stage was gone from the page (any rail group, both orientations),
// so no scrolling could bring it back. Fix: stale records are dropped, core boxes are never closed, and a safety net puts
// the stage back above the timeline if anything ever takes it out.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t65_stage_visible.js shot.png 915 412   (and 412 915)
// Checks the stage (video screen) is in the page, shown, on screen, not covered, at a usable size and ABOVE the timeline in
// every rail group (Project/Add/Animate/Edit/Scene/Story/Export), after: a blank project, a character added, Advanced
// models opened, Pro studio opened + closed, full screen video on → ✕ off, on → Android Back, on → Esc, and the safety net.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id);
o.viewport=innerWidth+'x'+innerHeight;
const G=['project','add','animate','edit','scene','story','export'];
const LR=e=>(window.HS&&HS.lrect)?HS.lrect(e):e.getBoundingClientRect();
const tap=async el=>{ const r=el.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2; await __touch('touchStart',[{x,y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(450); };
const rail=async g=>{ await tap(document.querySelector('#mmrail [data-rail="'+g+'"]')); };
const stageOk=()=>{ const st=$('stage'); if(!st||!st.isConnected) return 'gone';
  for(let p=st;p&&p!==document.documentElement;p=p.parentElement){ const cs=getComputedStyle(p); if(p.hidden||cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return 'hidden by '+(p.id||p.className); }
  const r=st.getBoundingClientRect(); if(r.width<80||r.height<60) return 'tiny '+Math.round(r.width)+'x'+Math.round(r.height);
  if(r.right<=0||r.bottom<=0||r.left>=innerWidth||r.top>=innerHeight) return 'off screen';
  const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); if(!h||!(h===st||st.contains(h))) return 'covered by '+(h&&(h.id||h.className));
  const tl=$('tlbox'); if(tl&&tl.getClientRects().length&&st.parentNode===tl.parentNode){ const a=LR(st), b=LR(tl); if(a.bottom>b.top+2) return 'not above timeline'; }
  return true; };
const allGroups=async tag=>{ const bad={}; for(const g of G){ await rail(g); const t=document.querySelector('.x-tabs [role=tab][aria-selected=true]'); if(t&&t.getClientRects().length) await tap(t); const v=stageOk(); if(v!==true) bad[g]=v; }
  ok(tag, Object.keys(bad).length===0 || JSON.stringify(bad)); };
const fsCycle=async how=>{ await rail('edit'); const vf=$('vfull'); if(!vf||!vf.getClientRects().length){ await tap($('stage')); }
  await tap($('vfull')); const on=document.body.classList.contains('mm-vfull');
  if(how==='x') await tap($('vfull')); else if(how==='back') { history.back(); await sleep(600); } else { document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(500); }
  await sleep(500); return on && !document.body.classList.contains('mm-vfull'); };
try{
MMScript.state().voice=false; await HSdrafts.fresh(); await sleep(700);
await allGroups('blank');
$('blank').click(); await sleep(900); await rail('add'); $('tab-people').click(); await sleep(300); $('padd').click(); await sleep(800);
await allGroups('withChar');
// Advanced models · best in 3D opened (the screen the owner was on)
await rail('add'); $('tab-people').click(); await sleep(300);
const h=[...document.querySelectorAll('#panel-people button.x-acc')].find(b=>/^Advanced models/.test(b.textContent.trim())); if(h&&h.getAttribute('aria-expanded')!=='true') await tap(h);
await allGroups('afterAdvanced');
// Pro studio open → close (the cause the earlier session guessed)
await rail('animate'); await tap($('mmprobtn')); await sleep(800); ok('proOpened', !!(window.MMSTUDIO&&MMSTUDIO.isOpen()));
MMSTUDIO.cancel(); await sleep(800);
await allGroups('afterProStudio');
// full screen video, then off by its ✕ (the real cause), by Android Back and by Esc — twice each
for(const how of ['x','back','esc','x']){ ok('fs_'+how+'_toggles', await fsCycle(how)); await sleep(300); await allGroups('afterFull_'+how); }
// Back pressed again with nothing open must not take the stage either
history.back(); await sleep(600); history.back(); await sleep(600); await allGroups('afterExtraBacks');
// safety net: even if something moves the stage out of the editor, it comes back above the timeline
document.body.appendChild($('stage')); await sleep(1800); ok('safetyNetBack', !!$('stage') && $('stage').parentNode===document.querySelector('.x-sticky'));
await allGroups('afterSafetyNet');
await rail('edit');
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; o.pass=fails.length===0; return o;})()
