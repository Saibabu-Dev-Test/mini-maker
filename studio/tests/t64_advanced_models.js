(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v128 fix · owner screenshot 2026-12-26 (phone landscape 915x412): People side panel → "Advanced models · best in 3D" opened (▾) but
// was EMPTY. Cause: the accordion (pillGroups) makes one group per top-level <div><p class="x-pill">, and #padv held only its title,
// so Body shape / Pro outfits became their own groups and Advanced models had nothing in it. Now they sit inside #padv.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t64_advanced_models.js shot.png 915 412   (and 412 915)
// Checks, with NO character and WITH a character selected, in 2D and in 3D: the section opens, shows >0 visible models
// (body shapes, shape sliders, pro outfits), a real finger tap on a model applies it (pending pick → next added character; selected
// character → changed at once, also in the 3D view), the hint "Select a character…" shows only when none is selected.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id); window.__shots={};
o.viewport=innerWidth+'x'+innerHeight;
const vis=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]')&&!e.closest('.x-acc-shut'); };
const railTo=async el=>{ const g=el&&el.closest&&el.closest('[data-g125]'); const off=g&&(g.classList.contains('mm125off')||!el.getClientRects().length); if(!off) return; const b=document.querySelector('#mmrail [data-rail="'+g.getAttribute('data-g125')+'"]'); if(!b) return; b.click(); await sleep(400); };
const tap=async el=>{ await railTo(el); el.scrollIntoView({block:'center'}); await sleep(150); const r=el.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2; const t=document.elementFromPoint(x,y); o.tapHit=(o.tapHit||[]).concat([t===el||el.contains(t)]); await __touch('touchStart',[{x,y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(350); };
const hdr=()=>[...document.querySelectorAll('#panel-people button.x-acc')].find(b=>/^Advanced models/.test(b.textContent.trim()));
const items=()=>[...$('padv').querySelectorAll('button[data-sp],button[data-of],input[data-shs]')];
const openAdv=async()=>{ const p=$('tab-people'); await railTo(p); if(p.getAttribute('aria-selected')!=='true'){ p.click(); await sleep(400); } const h=hdr(); if(!h) return false; if(h.getAttribute('aria-expanded')!=='true') await tap(h); await sleep(250); return h.getAttribute('aria-expanded')==='true'; };
const to3d=async on=>{ const b=$(on?'v3_3d':'v3_2d'); await railTo(b); b.click(); for(let i=0;i<80;i++){ const s=HS.S.v3; if(on? (s&&s.on) : !(s&&s.on)) break; await sleep(150); } await sleep(on?1500:300); };
try{
MMScript.state().voice=false; await HSdrafts.fresh(); await sleep(600); $('blank').click(); await sleep(900);
// accordion structure: no separate "Body shape" / "Pro outfits" headers left outside Advanced models
const labels=[...document.querySelectorAll('#panel-people button.x-acc')].map(b=>b.textContent.trim());
o.labels=labels.slice(-6);
ok('noStrayHeaders', !labels.some(l=>/^Body shape|^Pro outfits/.test(l)) && labels.some(l=>/^Advanced models/.test(l)));
const scen=async(tag, withChar, d3)=>{
  await to3d(d3);
  if(withChar){ if(!window.chars.length){ const pa=$('padd'); await tap(pa); await sleep(400); } const ed=document.querySelector('#plist [data-ed="0"]'); if(ed){ await railTo(ed); ed.click(); await sleep(500); } }
  else { const pe=$('pedit'); if(!pe.disabled){ pe.click(); await sleep(400); } }
  ok(tag+'_opens', await openAdv());
  const v=items().filter(vis); o[tag+'_n']=v.length;
  ok(tag+'_hasItems', v.length>=8+7+6);
  const hint=$('padvhint'); ok(tag+'_hint', !!hint && (withChar ? !vis(hint) : vis(hint) && /Select a character/.test(hint.textContent)));
  const pick=withChar?(d3?'bodybuilder':'fat'):'muscular', of=withChar?(d3?'police':'chef'):'doctor';
  await tap($('padv').querySelector('button[data-sp="'+pick+'"]')); await tap($('padv').querySelector('button[data-of="'+of+'"]'));
  ok(tag+'_pressed', $('padv').querySelector('button[data-sp="'+pick+'"]').getAttribute('aria-pressed')==='true' && $('padv').querySelector('button[data-of="'+of+'"]').getAttribute('aria-pressed')==='true');
  if(withChar){ const c=window.chars[0]; ok(tag+'_applied', c.o.shapePreset===pick && c.o.outfit===of); }
  else { const n0=window.chars.length; await tap($('padd')); await sleep(400); const c=window.chars[window.chars.length-1]; ok(tag+'_appliedToNew', window.chars.length===n0+1 && c.o.shapePreset===pick && c.o.outfit===of);
    // back to "no character selected"
    const pe=$('pedit'); if(!pe.disabled){ pe.click(); await sleep(300); } }
  if(d3){ try{ HS.drawNow(); }catch(e){ ok(tag+'_draw3d', String(e)); } await sleep(800); }
  if(tag==='char3d'){ await openAdv(); $('padv').scrollIntoView({block:'start'}); await sleep(300); }
};
await scen('none2d', false, false);
await scen('none3d', false, true);
await scen('char2d', true, false);
await scen('char3d', true, true);
o.v3on=!!(HS.S.v3&&HS.S.v3.on);
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; o.pass=fails.length===0; return o;})()
