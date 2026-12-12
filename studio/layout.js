/* Mini Maker Studio v76 - pro workspace layout (v76: ⛶ big view hides shelf, side panel and timeline for building) (landscape, full screen, no wasted space):
   menu bar (File … Help) with every action · shelf tabs with one-tap tools · left tool bar (select / move / rotate / scale /
   repeat last) · viewport with single / 4-view (Top, Front, Side, Perspective, each with its own view menu) · right Channel
   box (translate / rotate / scale / visibility) + Attribute and Layers panel, both collapsible · bottom timeline with frame
   numbers, range slider, playback buttons, fps and auto-key. Phone touch + desktop. Original look. */
import ST from './app.js';
const THREE = ST.THREE, el = ST.el, $ = ST.$;
const R2D = 180 / Math.PI;

/* ---------- styles ---------- */
document.head.append(el('style', { text: `
  body.pro #app { flex-direction: column; }
  body.pro #top { gap: 2px; padding: 2px 4px; padding-top: max(2px, env(safe-area-inset-top)); min-height: 34px; }
  body.pro #top .b { min-height: 30px; min-width: 30px; padding: 0 8px; border-radius: 7px; }
  body.pro #bmenu { display: none; }
  #menus { display: flex; flex: 1 1 auto; min-width: 0; overflow-x: auto; scrollbar-width: none; gap: 0; }
  #menus::-webkit-scrollbar { display: none; }
  #menus .mn { flex: none; background: transparent; border: 0; padding: 0 9px; min-height: 30px; border-radius: 6px; cursor: pointer; font-size: 13px; color: var(--tx); }
  #menus .mn.on, #menus .mn:hover { background: var(--pn2); }
  body.pro #pname { max-width: 150px; min-width: 60px; flex: 0 1 150px; font-size: 13px; }
  #mdrop { position: fixed; z-index: 45; background: #23262c; border: 1px solid var(--ln); border-radius: 10px; padding: 4px; min-width: 210px; max-width: min(320px, 92vw); max-height: calc(100vh - 44px); overflow-y: auto; box-shadow: 0 10px 30px rgba(0,0,0,.5); display: none; }
  #mdrop.on { display: block; }
  #mdrop .mi { display: flex; width: 100%; align-items: center; gap: 8px; text-align: left; background: transparent; border: 0; border-radius: 7px; padding: 0 10px; min-height: 34px; cursor: pointer; font-size: 13px; }
  #mdrop .mi:hover, #mdrop .mi:active { background: var(--pn2); }
  #mdrop .mi .k { margin-left: auto; color: var(--mu); font-size: 11px; }
  #mdrop .mh { color: var(--mu); font-size: 11px; padding: 8px 10px 2px; text-transform: uppercase; letter-spacing: .05em; }
  #mdrop hr { border: 0; border-top: 1px solid var(--ln); margin: 4px 2px; }
  #shelf { flex: none; display: flex; flex-direction: column; background: #24272d; border-bottom: 1px solid var(--ln); }
  #shelfTabs { display: flex; flex-wrap: nowrap; gap: 2px; padding: 2px 4px 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; flex: none; -webkit-overflow-scrolling: touch; scroll-snap-type: x proximity; overscroll-behavior-x: contain; touch-action: pan-x; }
  #shelfTabs .st { white-space: nowrap; scroll-snap-align: start; }
  #shelfTabs::-webkit-scrollbar, #shelfTools::-webkit-scrollbar { display: none; }
  #shelfTabs .st { flex: none; border: 0; background: transparent; color: var(--mu); font-size: 12px; padding: 0 10px; min-height: 24px; border-radius: 6px 6px 0 0; cursor: pointer; }
  #shelfTabs .st.on { background: var(--pn2); color: var(--tx); box-shadow: inset 0 -2px 0 var(--ac); }
  #shelfTools { display: flex; gap: 3px; padding: 3px 4px; overflow-x: auto; scrollbar-width: none; background: var(--pn2); flex: none; -webkit-overflow-scrolling: touch; }
  #shelfTools .tl { flex: none; width: 52px; height: 42px; border: 0; border-radius: 8px; background: #3a3f48; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; padding: 0 2px; }
  #shelfTools .tl:active { filter: brightness(1.35); }
  #shelfTools .tl i { font-style: normal; font-size: 16px; line-height: 1; }
  #shelfTools .tl span { font-size: 9px; line-height: 1.05; color: #c9ced8; max-width: 50px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #shelfTools .sep { flex: none; width: 1px; background: var(--ln); margin: 4px 3px; }
  body.pro #mid { flex-direction: row; }
  #lbar { flex: none; width: 46px; display: flex; flex-direction: column; gap: 3px; padding: 4px 3px; background: #24272d; border-right: 1px solid var(--ln); overflow-y: auto; scrollbar-width: none; }
  #lbar::-webkit-scrollbar { display: none; }
  body.pro #rail { position: static; display: flex; flex-direction: column; gap: 3px; }
  body.pro #rail .b, #lbar .b { width: 40px; height: 40px; min-height: 40px; padding: 0; font-size: 17px; background: #3a3f48; border-radius: 8px; }
  body.pro #rail .b.on { background: var(--ac); }
  body.pro #vpw { margin-right: 0 !important; flex: 1 1 auto; }
  body.pro #views { display: none; }
  body.pro #hud { left: 8px; bottom: 6px !important; }
  body.pro #mbar { bottom: 6px !important; left: 8px !important; }
  #rpanel { flex: none; width: 300px; display: flex; flex-direction: column; background: var(--pn); border-left: 1px solid var(--ln); min-height: 0; }
  #rpanel.off { display: none; }
  body.pro #sheet { position: static !important; flex: 1 1 auto; width: auto !important; height: auto !important; max-height: none; min-height: 0; border: 0; padding-bottom: 0; }
  body.pro #grab { display: none; }
  body.pro #tabs { padding: 4px 6px; gap: 2px; border-bottom: 1px solid var(--ln); }
  body.pro #tabs .b { min-height: 28px; font-size: 12px; padding: 0 8px; }
  #chbox { flex: none; border-bottom: 1px solid var(--ln); background: #24272d; }
  #chbox h5 { margin: 0; padding: 0 8px; min-height: 30px; display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--mu); cursor: pointer; user-select: none; }
  #chbox h5 b { color: var(--tx); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #chbox h5::before { content: "▾"; font-size: 10px; } #chbox.shut h5::before { content: "▸"; } #chbox.shut .cb { display: none; }
  #chbox .cb { padding: 0 6px 6px; display: grid; grid-template-columns: 58px 1fr 1fr 1fr; gap: 3px; align-items: center; }
  #chbox .cb label { font-size: 11.5px; color: var(--mu); }
  #chbox .cb input.ch { height: 28px; min-width: 0; width: 100%; border: 1px solid var(--ln); background: #1b1d22; border-radius: 6px; text-align: center; font-size: 12px; font-variant-numeric: tabular-nums; touch-action: none; color: var(--tx); }
  #chbox .cb input.ch.x { border-bottom: 2px solid #e5484d; } #chbox .cb input.ch.y { border-bottom: 2px solid #4cc35a; } #chbox .cb input.ch.z { border-bottom: 2px solid #3e8ef7; }
  #chbox .cb .vis { grid-column: 2 / 5; display: flex; gap: 6px; align-items: center; }
  #tl { flex: none; display: flex; flex-direction: column; background: #24272d; border-top: 1px solid var(--ln); padding-bottom: env(safe-area-inset-bottom); }
  body.pro #tbar { position: static !important; height: 40px !important; background: transparent !important; border-top: 0 !important; padding: 2px 6px !important; gap: 3px !important; }
  #tl .row2 { display: flex; align-items: center; gap: 4px; padding: 0 6px 3px; height: 30px; }
  #tl .row2 .b { min-height: 26px; min-width: 30px; padding: 0 6px; border-radius: 7px; font-size: 13px; }
  #tl .row2 input.fr { width: 52px; height: 26px; border: 1px solid var(--ln); background: #1b1d22; border-radius: 6px; text-align: center; color: var(--tx); font-size: 12px; }
  #tl .row2 select { height: 26px; flex: none; width: auto; font-size: 12px; padding: 0 4px; }
  #rng { position: relative; flex: 1 1 auto; height: 18px; background: #1b1d22; border-radius: 9px; touch-action: none; min-width: 60px; }
  #rng .bar { position: absolute; top: 3px; bottom: 3px; background: #4b5563; border-radius: 6px; }
  #rng .h { position: absolute; top: -3px; width: 22px; height: 24px; margin-left: -11px; border-radius: 7px; background: var(--ac2); }
  #quad { position: absolute; inset: 0; display: none; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 2px; background: #0f1013; z-index: 0; }
  #quad.on { display: grid; }
  #quad .vc { position: relative; overflow: hidden; background: #1b1d22; }
  #quad .vc canvas { width: 100%; height: 100%; display: block; }
  #quad .vc.act { outline: 2px solid var(--ac); outline-offset: -2px; }
  .vlab { position: absolute; left: 4px; top: 4px; z-index: 4; min-height: 24px; padding: 0 8px; border: 0; border-radius: 6px; background: rgba(36,39,45,.88); color: var(--tx); font-size: 11.5px; cursor: pointer; }
  body.pro #vp { position: absolute; z-index: 1; }
  /* phones held sideways: tighter rows, bigger touch targets kept at 40px */
  @media (max-height: 560px) {
    #shelfTabs .st { min-height: 22px; font-size: 11px; padding: 0 8px; }
    #shelfTools .tl { width: 46px; height: 38px; } #shelfTools .tl span { font-size: 8.5px; }
    #rpanel { width: min(270px, 32vw); }
    #chbox .cb { grid-template-columns: 44px 1fr 1fr 1fr; } #chbox .cb input.ch { height: 26px; font-size: 11px; }
    body.pro #tbar { height: 36px !important; } #tl .row2 { height: 28px; }
    #lbar { width: 44px; } body.pro #rail .b, #lbar .b { width: 38px; height: 38px; min-height: 38px; font-size: 16px; }
  }
  @media (max-width: 1100px) { body.pro #pname { display: none; } body.pro #bmode { min-width: 78px !important; max-width: 110px; } }
  @media (max-width: 700px) { #rpanel { position: absolute; right: 0; top: 0; bottom: 0; z-index: 8; width: min(280px, 80vw); box-shadow: -8px 0 20px rgba(0,0,0,.4); } body.pro #mid { position: relative; } }
` }));
document.head.append(el('style', { text: `
  body.vpmax #top, body.vpmax #shelf, body.vpmax #rpanel, body.vpmax #tl, body.vpmax #views { display: none !important; }
  #bvpx { position: absolute; right: 8px; top: 8px; z-index: 9; display: none; min-height: 40px; min-width: 40px; font-size: 18px; background: rgba(30,32,36,.85); }
  body.vpmax #bvpx { display: block; }
  #bmax.on { background: var(--ac, #ff8c1a); color: #111; }
` }));
document.body.classList.add('pro');

/* ---------- DOM restructure ---------- */
const top = $('top'), mid = $('mid'), vpw = $('vpw'), sheet = $('sheet'), rail = $('rail'), app = $('app');
const menus = el('div', { id: 'menus' }); top.insertBefore(menus, $('bmenu').nextSibling);
top.insertBefore($('pname'), $('bundo'));
const bQuad = el('button', { class: 'b', id: 'bquad', title: 'Single view / four views', text: '⊞' });
const bPanel = el('button', { class: 'b on', id: 'bpanel', title: 'Show / hide the Channel box and Attribute panel', text: '▥' });
const bMax = el('button', { class: 'b', id: 'bmax', title: 'Big view: hide the tool shelf, side panel and timeline (full screen for building)', 'aria-label': 'Big view', text: '⛶' });
top.append(bQuad, bPanel, bMax);
const shelf = el('div', { id: 'shelf' }, [el('div', { id: 'shelfTabs', role: 'tablist' }), el('div', { id: 'shelfTools' })]);
app.insertBefore(shelf, mid);
const lbar = el('div', { id: 'lbar' }); mid.insertBefore(lbar, vpw); lbar.append(rail);
const bLast = el('button', { class: 'b', id: 'blast', title: 'Repeat last tool', text: '↻' }); rail.insertBefore(bLast, $('badd'));
const rpanel = el('div', { id: 'rpanel' }); mid.append(rpanel);
const chbox = el('div', { id: 'chbox' }); rpanel.append(chbox, sheet);
const tl = el('div', { id: 'tl' }); app.append(tl);
function moveBar() { const b = $('tbar'); if (b && b.parentNode !== tl) tl.insertBefore(b, tl.firstChild); }
moveBar();

/* ---------- actions (remembered for "repeat last") ---------- */
ST.lastAct = null;
function act(label, fn) { return () => { if (!/^(Undo|Redo|Repeat)/.test(label)) { ST.lastAct = { label, fn }; bLast.title = 'Repeat: ' + label; } try { const r = fn(); if (r && r.catch) r.catch(e => { console.warn(e); ST.toast(e.message || String(e)); }); } catch (e) { console.warn(e); ST.toast(e.message || String(e)); } }; }
bLast.onclick = () => { if (ST.lastAct) act(ST.lastAct.label, ST.lastAct.fn)(); else ST.toast('No tool used yet'); };
const add = (t, f) => () => ST.runAdd(t, f);
const addItem = (cat, label) => { const c = ST.addItems.find(x => x[0] === cat); const it = c && c[1].find(x => x[0] === label || x[0].includes(label)); return it ? ST.runAdd(it[0], it[1]) : ST.toast('Not available: ' + label); };
const setMode = m => { if (ST.mode !== m) ST.setMode(m); return ST.mode === m; };
const meshOp = n => { if (setMode('edit')) ST.meshOp(n); };
const brush = b => { if (setMode('sculpt')) { ST.sculpt.brush = b; ST.refresh(); ST.hud(); ST.toast('Brush: ' + b); } };
const tab = id => { if (rpanel.classList.contains('off')) togglePanel(true); ST.showTab(id); };
const needSel = f => () => { if (!ST.sel) return ST.toast('Select an object first'); return f(ST.sel); };
let helpersOn = true;
const reset = k => needSel(o => { if (k === 'p') o.position.set(0, 0, 0); else if (k === 'r') o.rotation.set(0, 0, 0); else o.scale.set(1, 1, 1); ST.commit('Reset'); ST.sync(); ST.dirty(); })();
function cycleSel(d) { const L = ST.objects().filter(o => o.visible || true); if (!L.length) return; const i = L.indexOf(ST.sel); ST.select(L[(i + d + L.length) % L.length]); ST.refresh(); }
function help() {
  ST.modal('3D Studio help', box => {
    [['Phone', '1 finger = orbit · 2 fingers = zoom + pan · double-tap = focus · tap = select · ✋ in a view menu = one-finger pan.'],
     ['Keys', 'G move · R rotate · S scale · Esc select · F focus · Shift+D duplicate · X delete · Ctrl+Z / Ctrl+Y undo / redo · Space play · I key · Q four views · Edit mode: E extrude, I inset, Ctrl+B bevel, Ctrl+R loop cut, 1/2/3 points/edges/faces.'],
     ['Layout', 'Menus at the top have every action. The shelf under them has one-tap tools per job (Modeling, Sculpting, Rigging, Animation, Rendering, FX, Hero FX, Set builder). ↻ on the left repeats the last tool. ⊞ = four views (tap a view to work in it; its label opens its own view menu). ▥ = Channel box + Attribute / Layers panel. Timeline: frame numbers, range bar (drag the blue handles), playback, fps, auto-key.'],
     ['Saving', 'Projects auto-save to Drafts on this device. File → Export project file to keep a copy.']].forEach(([h, t]) => box.append(el('h4', { text: h, style: 'margin:10px 0 4px' }), el('p', { class: 'muted', text: t, style: 'font-size:13px;margin:0' })));
  });
}

/* ---------- menus ---------- */
const hd = t => ({ h: t }), SEP = '-';
function fxEntries(hero) { const P = ST.vfxPresets || {}; return Object.keys(P).filter(k => !!P[k].hero === hero).map(k => [P[k].label, () => ST.addFx(k)]); }
const MENUS = {
  File: () => [['✎ Rename project…', () => { const n = prompt('Project name', $('pname').value); if (n) { $('pname').value = n; $('pname').dispatchEvent(new Event('change')); } }], ['🆕 New scene', () => ST.newProject()], ['📄 New empty scene', () => ST.newProject(true)], SEP, ['🗂 Drafts…', () => ST.draftsDlg()], ['💾 Save draft', async () => { await ST.saveDraft(); ST.toast('Saved in Drafts'); }, 'Ctrl+S'],
    ['⬆️ Open project file…', async () => { const f = await ST.pickFile('.json,application/json'); if (f) ST.importFile(f); }], ['⬇️ Export project file', async () => { ST.busy(true, 'Preparing file…'); try { await ST.exportFile(); } finally { ST.busy(false); } }], SEP]
    .concat(ST.menuItems.map(([t, f]) => [t, f])).concat([SEP, ['✕ Close 3D Studio', () => $('bclose').click()]]),
  Edit: () => [['↶ Undo', () => $('bundo').click(), 'Ctrl+Z'], ['↷ Redo', () => $('bredo').click(), 'Ctrl+Y'], ['↻ Repeat last tool', () => bLast.click()], SEP, ['⧉ Duplicate', () => ST.duplicate(), 'Shift+D'], ['🗑 Delete', () => $('bdel').click(), 'X'], SEP, ['Object properties…', () => tab('object')]],
  Create: () => { const a = []; ST.addItems.forEach(([cat, items]) => { a.push(hd(cat)); items.forEach(([t, f]) => a.push([t, add(t, f)])); }); return a; },
  Select: () => [['Select nothing', () => { ST.select(null); ST.refresh(); }, 'Esc'], ['Select parent', needSel(o => { const p = ST.stParent(o); if (p) { ST.select(p); ST.refresh(); } else ST.toast('No parent'); })], ['Next object', () => cycleSel(1)], ['Previous object', () => cycleSel(-1)], ['◎ Focus selected', () => ST.focus(), 'F'], SEP, hd('Objects')]
    .concat(ST.objects().slice(0, 60).map(o => [(o === ST.sel ? '● ' : '') + o.userData.st.name, () => { ST.select(o); ST.refresh(); }])),
  Modify: () => [['👆 Select tool', () => ST.setTool('select'), 'Esc'], ['✥ Move', () => ST.setTool('translate'), 'G'], ['⟳ Rotate', () => ST.setTool('rotate'), 'R'], ['⤢ Scale', () => ST.setTool('scale'), 'S'], SEP,
    ['Reset location', () => reset('p')], ['Reset rotation', () => reset('r')], ['Reset scale', () => reset('s')], SEP, ['Parent, modifiers, physics…', () => tab('object')], ['Material…', () => tab('material')], ['Make editable copy (imported model)', needSel(o => ST.makeEditable ? ST.makeEditable(o) : null)]],
  Display: () => [['Solid', () => ST.setShading('Solid')], ['Wireframe', () => ST.setShading('Wire')], ['Rendered (film look)', () => ST.setShading('Rendered')], SEP, [Q.quad ? '▣ Single view' : '⊞ Four views', () => setQuad(!Q.quad), 'Q'], [document.body.classList.contains('vpmax') ? '⤡ Show panels' : '⛶ Big view (full screen)', () => setMax(!document.body.classList.contains('vpmax'))],
    ['Top view', () => setCellView(Q.active, 'top')], ['Front view', () => setCellView(Q.active, 'front')], ['Side view', () => setCellView(Q.active, 'side')], ['Perspective', () => setCellView(Q.active, 'persp')], ['🎥 Through the camera', () => setCellView(Q.active, 'cam')], SEP,
    [(helpersOn ? 'Hide' : 'Show') + ' grid & icons', () => { helpersOn = !helpersOn; ST.setHelpersVisible(helpersOn); ST.dirty(); }], [(rpanel.classList.contains('off') ? 'Show' : 'Hide') + ' Channel box & Attributes', () => togglePanel()], [(shelf.style.display === 'none' ? 'Show' : 'Hide') + ' shelf', () => { shelf.style.display = shelf.style.display === 'none' ? '' : 'none'; }], [(tl.style.display === 'none' ? 'Show' : 'Hide') + ' timeline', () => { tl.style.display = tl.style.display === 'none' ? '' : 'none'; }],
    [(ST.controls.enablePan && pan1 ? '✋ One-finger pan: on' : '✋ One-finger pan: off'), () => $('bpan').click()]],
  Mesh: () => [['Edit mode', () => setMode('edit')], ['Object mode', () => setMode('object')], SEP, ['Points', () => setMode('edit') && ST.meshSelMode('vert'), '1'], ['Edges', () => setMode('edit') && ST.meshSelMode('edge'), '2'], ['Faces', () => setMode('edit') && ST.meshSelMode('face'), '3'], SEP,
    ['Extrude', () => meshOp('extrude'), 'E'], ['Inset', () => meshOp('inset'), 'I'], ['Bevel', () => meshOp('bevel'), 'Ctrl+B'], ['Loop cut', () => meshOp('loopcut'), 'Ctrl+R'], ['Merge', () => meshOp('merge'), 'M'], ['Fill', () => meshOp('fill'), 'F'], ['Flip faces', () => meshOp('flip')], ['Delete selection', () => meshOp('delete')], SEP, ['Mirror / Subdivision modifiers…', () => tab('object')], ['Mesh tools panel…', () => tab('mesh')]],
  Sculpt: () => [['Sculpt mode', () => setMode('sculpt')], SEP].concat(['draw', 'smooth', 'grab', 'inflate', 'flatten', 'pinch', 'crease', 'mask'].map(b => [b[0].toUpperCase() + b.slice(1) + ' brush', () => brush(b)]))
    .concat([SEP, ['Clear mask', () => ST.sculptMask && ST.sculptMask.clear()], ['Invert mask', () => ST.sculptMask && ST.sculptMask.invert()], SEP, ['🖌 Texture paint mode', () => setMode('paint')], ['Brush settings…', () => tab('mesh')]]),
  Animate: () => [['▶ Play / pause', () => ST.togglePlay(), 'Space'], ['◆ Set key', () => ST.keySel(), 'I'], [(ST.anim.auto ? '● Auto-key: on' : '○ Auto-key: off'), () => autoBtn().click()], ['⏮ Go to start', () => ST.setTime(range()[0])], ['⏭ Go to end', () => ST.setTime(range()[1])], SEP,
    ['🦴 Pose mode', () => setMode('pose')], ['Auto-rig (humanoid)', needSel(o => ST.autoRig(o))], ['Weight paint', () => setMode('weight')], SEP, ['Keys, graph, paths, action strips…', () => tab('animate')], ['🐢 Slow-mo at playhead', () => addRamp()]],
  FX: () => [hd('Effects')].concat(fxEntries(false), [hd('Blockbuster hero FX')], fxEntries(true), [SEP, ['🐢 Slow-mo at playhead', () => addRamp()], ['Bake physics', () => ST.bakePhysics && ST.bakePhysics()], ['Effect settings…', () => tab('fx')]]),
  Render: () => [['Rendered view', () => ST.setShading('Rendered')], ['🖼 Render still (PNG)', () => ST.renderStill && ST.renderStill()], ['🎬 Render video…', () => tab('render')], SEP, hd('Film look')].concat(Object.keys(ST.lookPresets || {}).map(n => [n, () => { ST.applyLook(n); ST.setShading('Rendered'); ST.commit('Look'); ST.refresh(); }])).concat([SEP, ['Look settings…', () => tab('look')]]),
  Help: () => [['❔ Gestures, keys & layout', help], ['About', () => ST.toast('Mini Maker 3D Studio · ' + (document.title || ''), 2500)]]
};
const drop = el('div', { id: 'mdrop' }); document.body.append(drop);
let openMenu = null;
function closeMenu() { drop.classList.remove('on'); openMenu = null; menus.querySelectorAll('.mn').forEach(b => b.classList.remove('on')); }
function showMenu(name, btn) {
  if (openMenu === name) return closeMenu();
  closeMenu(); openMenu = name; btn.classList.add('on'); drop.innerHTML = '';
  MENUS[name]().forEach(it => {
    if (it === SEP) return drop.append(el('hr'));
    if (it.h) return drop.append(el('div', { class: 'mh', text: it.h }));
    const [t, f, k] = it; drop.append(el('button', { class: 'mi', onclick: () => { closeMenu(); act(t.replace(/^[^\w(]+\s/, ''), f)(); } }, [el('span', { text: t }), k ? el('span', { class: 'k', text: k }) : null]));
  });
  const r = btn.getBoundingClientRect(); drop.classList.add('on');
  drop.style.left = Math.max(2, Math.min(r.left, innerWidth - drop.offsetWidth - 2)) + 'px'; drop.style.top = (r.bottom + 2) + 'px';
  drop.style.maxHeight = (innerHeight - r.bottom - 8) + 'px';
}
Object.keys(MENUS).forEach(n => { const b = el('button', { class: 'mn', text: n, 'data-menu': n }); b.onclick = e => { e.stopPropagation(); showMenu(n, b); }; menus.append(b); });
document.addEventListener('pointerdown', e => { if (openMenu && !drop.contains(e.target) && !e.target.closest('#menus')) closeMenu(); }, true);
ST.openMenu = n => showMenu(n, menus.querySelector('[data-menu="' + n + '"]'));

/* ---------- shelves ---------- */
const prim = k => () => ST.runAdd(ST.prims[k] ? ST.prims[k].label : k, () => ST.addObject('mesh', { geo: { prim: k, p: {} }, mat: {} }));
const light = k => () => ST.runAdd(k + ' light', () => ST.addObject('light', { kind: k }));
const T = (icon, label, fn) => ({ icon, label, fn });
const SHELVES = [
  ['Modeling', () => ['cube', 'sphere', 'ico', 'cylinder', 'cone', 'torus', 'plane', 'capsule'].filter(k => ST.prims[k]).map(k => T({ cube: '◼', sphere: '●', cylinder: '▮', cone: '▲', plane: '▬', torus: '◯', capsule: '💊', ico: '⬢', icosphere: '⬢' }[k] || '◆', ST.prims[k].label, prim(k)))
    .concat([null, T('✏️', 'Edit mode', () => setMode('edit')), T('⇡', 'Extrude', () => meshOp('extrude')), T('⊡', 'Inset', () => meshOp('inset')), T('◢', 'Bevel', () => meshOp('bevel')), T('⫼', 'Loop cut', () => meshOp('loopcut')), T('⤓', 'Merge', () => meshOp('merge')), T('▦', 'Modifiers', () => tab('object')), T('🧱', 'Mesh panel', () => tab('mesh'))])],
  ['Sculpting', () => [T('🗿', 'Sculpt mode', () => setMode('sculpt'))].concat([['✍️', 'draw'], ['〰️', 'smooth'], ['✊', 'grab'], ['🎈', 'inflate'], ['▭', 'flatten'], ['🤏', 'pinch'], ['⋎', 'crease'], ['🛡', 'mask']].map(([i, b]) => T(i, b[0].toUpperCase() + b.slice(1), () => brush(b))))
    .concat([T('⌫', 'Clear mask', () => ST.sculptMask && ST.sculptMask.clear()), null, T('🖌', 'Paint', () => setMode('paint')), T('⚙️', 'Brush', () => tab('mesh'))])],
  ['Rigging', () => [T('🧍', 'Man', () => addItem('Characters', 'Man')), T('🧍‍♀️', 'Woman', () => addItem('Characters', 'Woman')), null, T('🦴', 'Pose mode', () => setMode('pose')), T('🤖', 'Auto-rig', needSel(o => ST.autoRig(o))), T('🎨', 'Weights', () => setMode('weight')), T('↩', 'Object', () => setMode('object')), null, T('✛', 'Empty', () => addItem('Other', 'Empty')), T('〽️', 'Path', () => addItem('Other', 'Path'))]],
  ['Animation', () => [T('▶', 'Play', () => ST.togglePlay()), T('◆', 'Key', () => ST.keySel()), T('●', 'Auto-key', () => autoBtn().click()), T('⏮', 'Start', () => ST.setTime(range()[0])), T('⏭', 'End', () => ST.setTime(range()[1])), null, T('📈', 'Keys & graph', () => tab('animate')), T('🎥', 'Camera', () => addItem('Other', 'Camera')), T('〽️', 'Path', () => addItem('Other', 'Path')), T('🐢', 'Slow-mo', () => addRamp()), T('🦴', 'Pose', () => setMode('pose'))]],
  ['Rendering', () => [T('◐', 'Solid', () => ST.setShading('Solid')), T('▦', 'Wire', () => ST.setShading('Wire')), T('✨', 'Rendered', () => ST.setShading('Rendered')), null].concat(Object.keys(ST.lookPresets || {}).map(n => T('🎞', n.replace(/\s*\(.*\)/, ''), () => { ST.applyLook(n); ST.setShading('Rendered'); ST.commit('Look'); ST.refresh(); })))
    .concat([null, T('💡', 'Point', light('point')), T('🔦', 'Spot', light('spot')), T('☀️', 'Sun', light('sun')), T('▭', 'Area', light('area')), T('🎥', 'Camera', () => addItem('Other', 'Camera')), null, T('🖼', 'Still', () => ST.renderStill && ST.renderStill()), T('🎬', 'Video', () => tab('render')), T('🎨', 'Look', () => tab('look'))])],
  ['FX', () => Object.keys(ST.vfxPresets || {}).filter(k => !ST.vfxPresets[k].hero).map(k => { const L = ST.vfxPresets[k].label, i = L.split(' ')[0]; return T(i, L.replace(/^\S+\s/, ''), () => ST.addFx(k)); }).concat([null, T('🧲', 'Bake physics', () => ST.bakePhysics && ST.bakePhysics()), T('⚙️', 'Settings', () => tab('fx'))])],
  ['Hero FX', () => Object.keys(ST.vfxPresets || {}).filter(k => ST.vfxPresets[k].hero).map(k => { const L = ST.vfxPresets[k].label, i = L.split(' ')[0]; return T(i, L.replace(/^\S+\s/, ''), () => ST.addFx(k)); }).concat([null, T('🐢', 'Slow-mo', () => addRamp()), T('🎞', 'IMAX look', () => { ST.applyLook('IMAX hero (teal-orange)'); ST.setShading('Rendered'); ST.commit('Look'); ST.refresh(); }), T('⚙️', 'Settings', () => tab('fx'))])],
  ['Set builder', () => { const c = ST.addItems.find(x => x[0] === 'Set builder'); return (c ? c[1] : []).map(([t, f]) => T({ Wall: '🧱', Floor: '▬', Stairs: '𝄛', Door: '🚪', Glass: '🪟', Building: '🏢', Room: '🏠', City: '🌆', Window: '🪟' }[(t.match(/[A-Z][a-z]+/) || [''])[0]] || (t.match(/\p{Extended_Pictographic}/u) || ['▦'])[0], t.replace(/^\p{Extended_Pictographic}\S*\s*/u, ''), add(t, f))).concat([null, T('🖌', 'Paint', () => setMode('paint'))]); }]
];
let curShelf = +(localStorage.getItem('mmstudio.shelf') || 0) || 0;
function drawShelf() {
  const tb = $('shelfTabs'), tt = $('shelfTools'); tb.innerHTML = ''; tt.innerHTML = '';
  SHELVES.forEach(([n], i) => tb.append(el('button', { class: 'st' + (i === curShelf ? ' on' : ''), text: n, role: 'tab', 'data-shelf': n, onclick: () => { curShelf = i; localStorage.setItem('mmstudio.shelf', i); drawShelf(); } })));
  const sh = SHELVES[curShelf] || SHELVES[0];
  sh[1]().forEach(t => { if (!t) return tt.append(el('div', { class: 'sep' })); tt.append(el('button', { class: 'tl', title: t.label, 'aria-label': t.label, onclick: act(t.label, t.fn) }, [el('i', { text: t.icon }), el('span', { text: t.label })])); });
  tt.scrollLeft = 0;
}
ST.shelves = SHELVES.map(s => s[0]); ST.showShelf = n => { const i = SHELVES.findIndex(s => s[0] === n); if (i >= 0) { curShelf = i; drawShelf(); } };

/* ---------- right panel: Channel box + Attribute / Layers ---------- */
function togglePanel(v) { const on = v ?? rpanel.classList.contains('off'); rpanel.classList.toggle('off', !on); bPanel.classList.toggle('on', on); requestAnimationFrame(() => { ST.resize(); placeVp(); }); }
bPanel.onclick = () => togglePanel();
/* v76 big view: the viewport takes almost the whole screen (phone full screen too); ⛶ or ⤡ brings the panels back */
function setMax(on) {
  document.body.classList.toggle('vpmax', on); bMax.classList.toggle('on', on);
  try { localStorage.setItem('mmstudio.max', on ? '1' : ''); } catch (e) {}
  const d = document, fe = d.fullscreenElement || d.webkitFullscreenElement;
  // inside Mini Maker the editor page owns full screen (the frame alone cannot hide the phone bars)
  if (window.parent !== window) try { window.parent.postMessage({ mmstudio: 'fs', on }, '*'); } catch (e) {}
  try {
    if (on && !fe) { const r = d.documentElement, f = r.requestFullscreen || r.webkitRequestFullscreen; if (f) { const p = f.call(r); if (p && p.catch) p.catch(() => {}); } }
    else if (!on && fe) { const x = d.exitFullscreen || d.webkitExitFullscreen; if (x) { const p = x.call(d); if (p && p.catch) p.catch(() => {}); } }
  } catch (e) {}
  requestAnimationFrame(() => { ST.resize(); placeVp(); });
}
ST.setMax = setMax;
bMax.onclick = () => setMax(!document.body.classList.contains('vpmax'));
const bVpx = el('button', { class: 'b', id: 'bvpx', title: 'Show panels again', 'aria-label': 'Show panels again', text: '⤡' });
vpw.append(bVpx); bVpx.onclick = () => setMax(false);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('vpmax')) requestAnimationFrame(() => { ST.resize(); placeVp(); }); });
try { if (localStorage.getItem('mmstudio.max') === '1') requestAnimationFrame(() => { document.body.classList.add('vpmax'); bMax.classList.add('on'); ST.resize(); placeVp(); }); } catch (e) {}
if (innerWidth < 700) togglePanel(false);
const CH = [['Translate', 'position', 1], ['Rotate', 'rotation', R2D], ['Scale', 'scale', 1]];
let chInputs = [];
function buildCh() {
  chbox.innerHTML = '';
  const o = ST.sel, h = el('h5', { onclick: () => { chbox.classList.toggle('shut'); localStorage.setItem('mmstudio.chshut', chbox.classList.contains('shut') ? '1' : ''); } }, [el('span', { text: 'Channels' }), el('b', { text: o ? o.userData.st.name : '— nothing selected —' })]);
  chbox.append(h); const cb = el('div', { class: 'cb' }); chbox.append(cb); chInputs = [];
  if (!o) { cb.append(el('span', { class: 'muted', text: 'Tap an object to see and type its numbers.', style: 'grid-column:1/5;font-size:11.5px' })); return; }
  CH.forEach(([lab, prop, k]) => {
    cb.append(el('label', { text: lab }));
    ['x', 'y', 'z'].forEach(ax => {
      const i = el('input', { class: 'ch ' + ax, inputmode: 'decimal', 'aria-label': lab + ' ' + ax.toUpperCase() });
      const get = () => o[prop][ax] * k, set = v => { if (!isFinite(v)) return; if (prop === 'scale' && Math.abs(v) < 1e-4) v = 1e-4; o[prop][ax] = v / k; ST.dirty(); ST.sync(); };
      i._show = () => { if (document.activeElement !== i) i.value = (+get().toFixed(3)).toString(); };
      const done = lbl => { ST.commit(lbl); if (ST.anim && ST.anim.auto) { ST.keySel(); } };
      i.addEventListener('change', () => { set(parseFloat(i.value)); done(lab); i._show(); });
      let sx = null, sv = 0, drag = false;
      i.addEventListener('pointerdown', e => { sx = e.clientX; sv = get(); drag = false; });
      i.addEventListener('pointermove', e => { if (sx == null || !(e.buttons || e.pointerType === 'touch')) return; const dx = e.clientX - sx; if (!drag && Math.abs(dx) > 5) { drag = true; i.setPointerCapture(e.pointerId); i.blur(); } if (drag) { set(sv + dx * (prop === 'rotation' ? 0.5 : prop === 'scale' ? 0.01 : 0.01)); i._show(); } });
      i.addEventListener('pointerup', () => { if (drag) done(lab); sx = null; drag = false; });
      i._show(); chInputs.push(i); cb.append(i);
    });
  });
  cb.append(el('label', { text: 'Visible' }));
  const v = el('input', { type: 'checkbox' }); v.checked = o.visible; v.onchange = () => { o.visible = v.checked; ST.commit('Visible'); ST.dirty(); ST.refresh(); };
  const kb = el('button', { class: 'b sm', text: '◆ Key', title: 'Key translate / rotate / scale', onclick: () => ST.keySel() });
  cb.append(el('div', { class: 'vis' }, [v, el('span', { class: 'muted', text: 'on', style: 'font-size:11.5px' }), el('span', { style: 'flex:1' }), kb]));
}
if (localStorage.getItem('mmstudio.chshut')) chbox.classList.add('shut');
const sync0 = ST.sync; ST.sync = function () { sync0.apply(this, arguments); chInputs.forEach(i => i._show()); };
ST.on('select', () => buildCh());
ST.on('time', () => chInputs.forEach(i => i._show()));

/* Layers: display layers that show / hide groups of objects */
ST.layers = [];
const objLayer = o => (o.userData.st.x && o.userData.st.x.layer) || '';
function applyLayers() {
  ST.objects().forEach(o => { const L = ST.layers.find(l => l.id === objLayer(o)); if (!L) { if (o.userData.layerHid) { o.visible = true; o.userData.layerHid = false; } return; }
    if (!L.vis && o.visible) { o.visible = false; o.userData.layerHid = true; } else if (L.vis && o.userData.layerHid) { o.visible = true; o.userData.layerHid = false; } });
  ST.dirty();
}
ST.applyLayers = applyLayers;
ST.on('save', P => { P.layers = JSON.parse(JSON.stringify(ST.layers)); });
ST.on('load', P => { ST.layers = (P.layers || []).map(l => Object.assign({ vis: true }, l)); setTimeout(() => { ST.objects().forEach(o => { const L = ST.layers.find(l => l.id === objLayer(o)); if (L && !L.vis && !o.visible) o.userData.layerHid = true; }); }, 0); });
ST.addTab('layers', 'Layers', function (p) {
  const b = ST.ui.sec(p, 'Display layers');
  if (!ST.layers.length) b.append(el('p', { class: 'muted', text: 'Make layers to show / hide groups of objects (set, heroes, effects…). Layers are saved with the project.' }));
  ST.layers.forEach(L => {
    const n = ST.objects().filter(o => objLayer(o) === L.id).length;
    const row = el('div', { class: 'row' }, [
      el('button', { class: 'b sm' + (L.vis ? ' on' : ''), text: L.vis ? '👁' : '—', title: 'Show / hide', onclick: () => { L.vis = !L.vis; applyLayers(); ST.commit('Layer'); ST.refresh(); } }),
      (() => { const t = el('input', { type: 'text', class: 'grow', value: L.name }); t.onchange = () => { L.name = t.value || L.name; ST.commit('Layer name'); }; return t; })(),
      el('span', { class: 'muted', text: n + '', style: 'min-width:20px;text-align:center' }),
      el('button', { class: 'b sm', text: '＋ sel', title: 'Put the selection in this layer', onclick: () => { if (!ST.sel) return ST.toast('Select an object first'); const x = ST.sel.userData.st.x = ST.sel.userData.st.x || {}; x.layer = L.id; applyLayers(); ST.commit('To layer'); ST.refresh(); } }),
      el('button', { class: 'b sm dan', text: '✕', title: 'Delete layer (objects stay)', onclick: () => { ST.objects().forEach(o => { if (objLayer(o) === L.id) delete o.userData.st.x.layer; }); ST.layers = ST.layers.filter(x => x !== L); applyLayers(); ST.commit('Delete layer'); ST.refresh(); } })]);
    b.append(row);
  });
  ST.ui.btns(b, [['＋ New layer', () => { const id = 'L' + Date.now().toString(36); ST.layers.push({ id, name: 'Layer ' + (ST.layers.length + 1), vis: true }); if (ST.sel) { const x = ST.sel.userData.st.x = ST.sel.userData.st.x || {}; x.layer = id; } ST.commit('New layer'); ST.refresh(); }],
    ['Remove selection from layer', () => { if (ST.sel && ST.sel.userData.st.x) { delete ST.sel.userData.st.x.layer; applyLayers(); ST.commit('Layer'); ST.refresh(); } }]]);
}, 5);

/* ---------- viewport: single / four views ---------- */
const Q = ST.quadState = { quad: false, active: 3, views: ['top', 'front', 'side', 'persp'], persp: null };
const VNAME = { top: 'Top', front: 'Front', side: 'Side', persp: 'Perspective', cam: '🎥 Camera' };
const quad = el('div', { id: 'quad' }); vpw.insertBefore(quad, vpw.firstChild);
const cells = [0, 1, 2, 3].map(i => { const c = el('div', { class: 'vc' }), cv = el('canvas'); c.append(cv); quad.append(c); cv.addEventListener('pointerdown', () => activate(i)); return { div: c, cv, lab: null }; });
const vlab = el('button', { class: 'vlab' }); vpw.append(vlab);
cells.forEach((c, i) => { c.lab = el('button', { class: 'vlab', onclick: e => { e.stopPropagation(); viewMenu(i, c.lab); } }); c.div.append(c.lab); });
vlab.onclick = e => { e.stopPropagation(); viewMenu(Q.active, vlab); };
let pan1 = false;
function viewMenu(i, btn) {
  closeMenu(); openMenu = 'view' + i; drop.innerHTML = '';
  const items = [hd((VNAME[Q.views[i]] || '') + ' view')].concat(['top', 'front', 'side', 'persp', 'cam'].map(v => [(Q.views[i] === v ? '● ' : '') + VNAME[v], () => setCellView(i, v)]), [SEP,
    ['◎ Focus selected', () => { activate(i); ST.focus(); }], ['✋ One-finger pan ' + (pan1 ? '(on)' : '(off)'), () => { $('bpan').click(); pan1 = !pan1; }], [Q.quad ? '▣ Make this the only view' : '⊞ Four views', () => { if (Q.quad) { activate(i); setQuad(false); } else setQuad(true); }],
    ['Solid', () => ST.setShading('Solid')], ['Wireframe', () => ST.setShading('Wire')], ['Rendered', () => ST.setShading('Rendered')]]);
  items.forEach(it => { if (it === SEP) return drop.append(el('hr')); if (it.h) return drop.append(el('div', { class: 'mh', text: it.h })); drop.append(el('button', { class: 'mi', text: it[0], onclick: () => { closeMenu(); it[1](); } })); });
  const r = btn.getBoundingClientRect(); drop.classList.add('on'); drop.style.left = Math.min(r.left, innerWidth - drop.offsetWidth - 2) + 'px'; drop.style.top = (r.bottom + 2) + 'px'; drop.style.maxHeight = (innerHeight - r.bottom - 8) + 'px';
}
function savePersp() { Q.persp = { p: ST.vcam.position.clone(), t: ST.controls.target.clone() }; }
function applyView(v) {
  if (v === 'cam') { if (!ST.lookCam) ST.view('cam'); return; }
  if (ST.lookCam) ST.view('cam'); // leave the camera view
  if (v === 'persp') { if (Q.persp) { ST.vcam.position.copy(Q.persp.p); ST.controls.target.copy(Q.persp.t); ST.controls.update(); } else ST.view('front'), ST.vcam.position.add(new THREE.Vector3(3, 2, 0)), ST.controls.update(); ST.dirty(); return; }
  ST.view(v);
}
function setCellView(i, v) { if (Q.views[Q.active] === 'persp' && i === Q.active && v !== 'persp') savePersp(); Q.views[i] = v; if (i === Q.active) applyView(v); labels(); ST.dirty(); }
function activate(i) {
  if (i === Q.active) return;
  if (Q.views[Q.active] === 'persp') savePersp();
  Q.active = i; applyView(Q.views[i]); placeVp(); labels();
}
function labels() {
  cells.forEach((c, i) => { c.lab.textContent = (VNAME[Q.views[i]] || '') + ' ▾'; c.div.classList.toggle('act', Q.quad && i === Q.active); c.lab.style.display = Q.quad && i !== Q.active ? '' : 'none'; });
  vlab.textContent = (VNAME[Q.views[Q.active]] || '') + ' ▾';
}
function placeVp() {
  const vp = $('vp');
  if (!Q.quad) { Object.assign(vp.style, { left: '0', top: '0', width: '100%', height: '100%' }); vlab.style.left = '4px'; vlab.style.top = '4px'; }
  else { const col = Q.active % 2, row = Math.floor(Q.active / 2); Object.assign(vp.style, { left: col ? 'calc(50% + 1px)' : '0', top: row ? 'calc(50% + 1px)' : '0', width: 'calc(50% - 1px)', height: 'calc(50% - 1px)' }); vlab.style.left = col ? 'calc(50% + 5px)' : '4px'; vlab.style.top = row ? 'calc(50% + 5px)' : '4px'; }
  ST.resize(); ST.dirty();
}
function setQuad(on) { if (on === Q.quad) return; if (Q.views[Q.active] === 'persp') savePersp(); Q.quad = on; quad.classList.toggle('on', on); bQuad.classList.toggle('on', on); bQuad.textContent = on ? '▣' : '⊞'; placeVp(); labels(); }
ST.setQuad = setQuad; ST.setCellView = setCellView; ST.activateView = activate;
bQuad.onclick = () => setQuad(!Q.quad);
ST.on('key', e => { if (e.key.toLowerCase() === 'q' && !e.ctrlKey && !e.metaKey) { setQuad(!Q.quad); return true; } });
// other cells: drawn with the same renderer just before the main view (plain solid render, true orthographic for Top / Front / Side)
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 4000), pcam = new THREE.PerspectiveCamera(45, 1, 0.05, 2000);
ST.preRender = function () {
  if (!Q.quad) return;
  const Rr = ST.renderer, src = Rr.domElement, w = src.width, h = src.height; if (!w || !h) return;
  const t = ST.controls.target, d = Math.max(0.5, ST.vcam.position.distanceTo(t)), half = d * Math.tan(THREE.MathUtils.degToRad(ST.vcam.fov / 2)), asp = w / h;
  const gh = ST.gizmo && (ST.gizmo.getHelper ? ST.gizmo.getHelper() : ST.gizmo), gv = gh && gh.visible; if (gh) gh.visible = false;
  cells.forEach((c, i) => {
    if (i === Q.active) return; const v = Q.views[i]; let cam;
    if (v === 'persp') { cam = pcam; cam.aspect = asp; if (Q.persp) { cam.position.copy(Q.persp.p); cam.lookAt(Q.persp.t); } else { cam.position.set(t.x + d * 0.6, t.y + d * 0.45, t.z + d * 0.65); cam.lookAt(t); } cam.updateProjectionMatrix(); }
    else if (v === 'cam') { cam = ST.renderCam && ST.renderCam(); if (!cam) return; cam.aspect = asp; cam.updateProjectionMatrix(); }
    else { cam = ortho; cam.left = -half * asp; cam.right = half * asp; cam.top = half; cam.bottom = -half; cam.updateProjectionMatrix(); const off = { front: [0, 0, 1], side: [1, 0, 0], top: [0, 1, 0.0001] }[v]; cam.position.set(t.x + off[0] * d * 4, t.y + off[1] * d * 4, t.z + off[2] * d * 4); cam.up.set(0, 1, 0); if (v === 'top') cam.up.set(0, 0, -1); cam.lookAt(t); }
    cam.updateMatrixWorld();
    Rr.render(ST.scene, cam);
    const cv = c.cv; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    cv.getContext('2d').drawImage(src, 0, 0);
  });
  if (gh) gh.visible = gv;
};
ST.on('time', () => { if (Q.quad) ST.dirty(); });

/* ---------- bottom timeline: frame numbers, range slider, playback, fps, auto-key ---------- */
const range = () => [ST.frameStart / ST.fps, ST.frameEnd / ST.fps];
const autoBtn = () => [...$('tbar').querySelectorAll('button')].find(b => /Auto/.test(b.textContent));
function addRamp() { ST.ramps = ST.ramps || []; ST.ramps.push({ at: +ST.time.toFixed(2), len: 1.5, speed: 0.25, ease: 0.3 }); ST.ramps.sort((x, y) => x.at - y.at); ST.commit('Add slow-mo'); ST.setTime(ST.time); ST.toast('🐢 Slow-mo added at ' + ST.time.toFixed(2) + ' s (FX tab to change)'); if (ST.curTab() === 'fx') ST.refresh(); }
const fr = (get, set, title) => { const i = el('input', { class: 'fr', inputmode: 'numeric', title }); i._show = () => { if (document.activeElement !== i) i.value = get(); }; i.onchange = () => { const v = Math.round(+i.value); if (isFinite(v)) set(v); ST.commit(title); drawRange(); ST.updateBar && ST.updateBar(); i._show(); }; i._show(); return i; };
const fS = fr(() => ST.frameStart, v => { ST.frameStart = Math.max(0, Math.min(v, ST.frameEnd - 1)); }, 'Start frame');
const fE = fr(() => ST.frameEnd, v => { ST.frameEnd = Math.max(ST.frameStart + 1, v); }, 'End frame');
const fNow = fr(() => Math.round(ST.time * ST.fps), v => { ST.setTime(Math.max(0, v) / ST.fps); }, 'Current frame');
const step = n => { ST.playing && ST.togglePlay(); ST.setTime(Math.max(0, Math.round(ST.time * ST.fps) + n) / ST.fps); };
const keyJump = dir => { const o = ST.sel; const ks = (o ? ST.keyTimes(o) : []).filter(t => dir > 0 ? t > ST.time + 1e-4 : t < ST.time - 1e-4); if (!ks.length) return ST.toast('No more keys'); ST.setTime(dir > 0 ? ks[0] : ks[ks.length - 1]); };
const fps = el('select', { title: 'Frames per second' }); [12, 24, 25, 30, 48, 50, 60].forEach(v => fps.append(el('option', { value: v, text: v + ' fps' })));
fps.onchange = () => { const s0 = ST.frameStart / ST.fps, s1 = ST.frameEnd / ST.fps; ST.fps = +fps.value; ST.frameStart = Math.round(s0 * ST.fps); ST.frameEnd = Math.round(s1 * ST.fps); ST.commit('FPS'); showRow(); ST.updateBar && ST.updateBar(); };
const loopB = el('button', { class: 'b', title: 'Loop playback', text: '🔁', onclick: () => { ST.anim.loop = !ST.anim.loop; loopB.classList.toggle('on', ST.anim.loop); } });
const rng = el('div', { id: 'rng', title: 'Playback range: drag the handles' }), rbar = el('div', { class: 'bar' }), h0 = el('div', { class: 'h' }), h1 = el('div', { class: 'h' }); rng.append(rbar, h0, h1);
const total = () => Math.max(ST.frameEnd, Math.ceil((ST.sceneEnd || 0) * ST.fps), ST.fps * 10, Math.round(ST.time * ST.fps)) * 1.25;
function drawRange() { const T = total(), a = ST.frameStart / T * 100, b = ST.frameEnd / T * 100; rbar.style.left = a + '%'; rbar.style.width = (b - a) + '%'; h0.style.left = a + '%'; h1.style.left = b + '%'; }
[[h0, 'frameStart'], [h1, 'frameEnd']].forEach(([h, k]) => {
  let on = false, T0 = 1;
  h.addEventListener('pointerdown', e => { on = true; T0 = total(); h.setPointerCapture(e.pointerId); e.stopPropagation(); });
  h.addEventListener('pointermove', e => { if (!on) return; const r = rng.getBoundingClientRect(); let f = Math.round((e.clientX - r.left) / r.width * T0); if (k === 'frameStart') f = Math.max(0, Math.min(f, ST.frameEnd - 1)); else f = Math.max(ST.frameStart + 1, f); ST[k] = f; drawRange(); showRow(); ST.updateBar && ST.updateBar(); });
  h.addEventListener('pointerup', () => { if (on) { on = false; ST.commit('Range'); } });
});
const B = (t, title, f) => el('button', { class: 'b', text: t, title, 'aria-label': title, onclick: f });
const row2 = el('div', { class: 'row2' }, [B('⏮', 'Go to start', () => ST.setTime(range()[0])), B('⇤', 'Previous key', () => keyJump(-1)), B('◁', 'Previous frame', () => step(-1)), B('▶', 'Play / pause', () => { ST.togglePlay(); playLab(); }), B('▷', 'Next frame', () => step(1)), B('⇥', 'Next key', () => keyJump(1)), B('⏭', 'Go to end', () => ST.setTime(range()[1])), loopB,
  fNow, el('span', { class: 'muted', text: 'range', style: 'font-size:11px' }), fS, rng, fE, fps]);
tl.append(row2);
const playLab = () => { row2.children[3].textContent = ST.playing ? '❚❚' : '▶'; };
function showRow() { [fS, fE, fNow].forEach(i => i._show()); fps.value = ST.fps; loopB.classList.toggle('on', !!ST.anim.loop); drawRange(); playLab(); }
ST.on('time', () => { fNow._show(); playLab(); });
ST.on('ready', () => { showRow(); }); ST.on('load', () => setTimeout(showRow, 0));
new ResizeObserver(drawRange).observe(rng);
/* ---------- start ---------- */
drawShelf(); buildCh(); labels(); placeVp();
ST.on('ready', () => { moveBar(); drawShelf(); buildCh(); showRow(); placeVp(); });
ST.on('mode', () => { ST.dirty(); });
