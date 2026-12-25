(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v125 · owner 2026-12-24: one tool rail on the right, 7 groups, Play / Undo / Redo always visible, each option in one place;
// Story → Animation (one 🎬 Build Animation button); Hindi speaker tag + Cut/Ready stage words fixed.
//  MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t58_v125.js shot.png 412 915   (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id); window.__shots={};
const vis=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'; };
const shot=async k=>{ HS.drawNow&&HS.drawNow(); await sleep(300); };
try{
await sleep(1500); try{MMScript.state().voice=false;}catch(e){}
const M=window.MM125, sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v12[5-9]/.test($('appver').textContent) && /mm-v12[5-9]/.test(sw) && /v125\.js/.test(sw));
// ---- rail
const rail=$('mmrail'), top=$('top'); ok('rail', !!rail && top.contains(rail) && vis(rail));
const rr=rail.getBoundingClientRect(), tr=top.getBoundingClientRect();
// right side of the app: in the turned (412x915) layout the app's right edge is the screen's bottom
const turned=document.body.classList.contains('x-rot');
o.turned=turned; o.railRect=[rr.left,rr.top,rr.width,rr.height].map(Math.round);
ok('railRight', turned ? rr.bottom>=tr.bottom-2 && rr.height<90 : rr.right>=tr.right-2 && rr.width<90);
const G=['project','add','animate','edit','scene','story','export'];
ok('groups7', JSON.stringify(M.rail().rail)===JSON.stringify(G) && rail.querySelectorAll('[data-rail]').length===7);
const always=()=>['play','tlundo','tlredo'].every(id=>vis($(id)) && rail.contains($(id)));
ok('ppuEmpty', always());               // empty project: Play / Undo / Redo on the rail
$('play').click(); await sleep(250); $('play').click(); await sleep(150);
// ---- each control in exactly one group (tags unique, rail groups only show their own)
const tags={}; document.querySelectorAll('[data-g125]').forEach(e=>{ const k=e.id||e.className; (tags[k]=tags[k]||[]).push(e.getAttribute('data-g125')); });
ok('oneGroupEach', Object.values(tags).every(a=>a.length===1));
$('blank').click(); await sleep(700); $('addchar').click(); await sleep(1200);
o.shown={};
for(const g of G){ rail.querySelector('[data-rail='+g+']').click(); await sleep(350);
  const on=[...document.querySelectorAll('[data-g125]')].filter(vis), bad=on.filter(e=>e.getAttribute('data-g125')!==g);
  o.shown[g]=on.map(e=>e.id||e.className).join(' ');
  ok('only_'+g, bad.length===0 && on.length>0 && always());
  if(g==='scene'||g==='story'){ __shots['rail_'+g]=1; }
}
// key controls: never two visible copies at once, and each reachable from a group
const KEY=[['play'],['tlundo'],['tlredo'],['pjnew1','#pjnew'],['tlsplit','#csplit'],['tldel','#cdel'],['tldup','#cdup'],['mm125build'],['render'],['blank'],['addchar'],['tab-objects'],['tlkey']];
const reach={};
for(const g of G){ rail.querySelector('[data-rail='+g+']').click(); await sleep(300);
  KEY.forEach(([id,...alt])=>{ if(vis($(id))) (reach[id]=reach[id]||[]).push(g); alt.forEach(s=>{ const e=document.querySelector(s); if(vis(e)) (reach[id+'_dup']=reach[id+'_dup']||[]).push(g); }); }); }
o.reach=reach;
ok('noDuplicates', Object.keys(reach).every(k=>!/_dup$/.test(k)));
ok('keyReachable', KEY.every(([id])=>(reach[id]||[]).length>=1) && KEY.filter(([id])=>!['play','tlundo','tlredo'].includes(id)).every(([id])=>reach[id].length===1));
// tab picked by code → the rail follows
rail.querySelector('[data-rail=export]').click(); await sleep(200); $('tab-script').click(); await sleep(300);
ok('railFollows', M.rail().cur==='story');
// ---- Hindi speaker tag + stage words
const P=lg=>{ const n=M.norm(M.SAMPLES[lg]); const p=MMDIR.offline(n.text,[]); p.cast=M.cleanCast(p.cast); const q=M.stage(MMDIR.validate(p).plan);
  return {cast:q.cast.map(c=>c.name), raw:p.cast.map(c=>c.name), says:[].concat(...q.scenes.map(s=>s.shots.filter(b=>b.say).map(b=>b.who)))}; };
o.lang={}; for(const lg of ['en','te','tg','hi']) o.lang[lg]=P(lg);
ok('hindiTag', JSON.stringify(o.lang.hi.says)==='["Sita","Ravi"]');
ok('noStageWords', ['en','te','tg','hi'].every(lg=>o.lang[lg].raw.concat(o.lang[lg].cast).every(n=>!/^(cut|ready|scene|fade)$/i.test(n))) && ['en','tg','hi'].every(lg=>o.lang[lg].cast.join()==='Sita,Ravi'));
// ---- Story → Animation build (one button)
rail.querySelector('[data-rail=story]').click(); await sleep(300);
$('mm125story').value=M.SAMPLES.en; const bok=await M.build(); await sleep(2500);
o.scenes=M.scenes().length; o.cast=MMDIR.state().plan.cast.map(c=>c.name);
ok('storyBuild', bok===true && o.scenes===3 && o.cast.join()==='Sita,Ravi' && always());
HS.drawNow&&HS.drawNow(); await sleep(800);
// ---- popups keep ✕ / Esc
rail.querySelector('[data-rail=project]').click(); await sleep(200); HSnewProject.open(); for(let i=0;i<20&&!($('npdlg')&&$('npdlg').querySelector('.mm125x'));i++) await sleep(200);
const np=$('npdlg'); o.npOpen=vis(np); o.npX=!!(np&&np.querySelector('.mm125x'));
if(o.npOpen){ document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(400); }
ok('popupX', o.npOpen && o.npX && !vis(np));
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
