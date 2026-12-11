/* Mini Maker Studio v80 - one-row options under the timeline (phone first).
   Under the timeline bar: the selected item's options as ONE horizontal row (swipe right-to-left for more):
     ✎ Edit · ◆ Key · ⧉ Duplicate · 🗑 Delete · 👁 Hide · ⌖ Focus · ⟲ Reset …
   ✎ Edit shows only the titles of the item's option groups (the sections of its Object / Material / Animate / FX … tabs);
   tapping a title opens that one group's controls under the row (one at a time). Below them sits the Layers row: every
   object in the scene as a chip (tap = select it, its options appear above). The Channel box / Attribute panel stay as they
   were; this is the same tools in a shorter, touch-friendly place. */
import ST from './app.js';
const el = ST.el, $ = ST.$;

document.head.append(el('style', { text: `
  #erow, #elay { display: flex; flex-wrap: nowrap; gap: 4px; overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch; touch-action: pan-x; scrollbar-width: none; padding: 3px 6px; flex: none; align-items: center; }
  #erow::-webkit-scrollbar, #elay::-webkit-scrollbar { display: none; }
  #erow .b, #elay .b { flex: none; white-space: nowrap; min-height: 30px; padding: 0 10px; border-radius: 8px; font-size: 12px; }
  #erow .b.on, #elay .b.on { background: var(--ac); color: #000; }
  #erow .ttl { font-weight: 700; }
  #erow:empty { display: none; }
  #elay { border-top: 1px solid var(--ln); background: #1f2227; }
  #elay .lh { flex: none; color: var(--mu); font-size: 11px; padding: 0 4px; }
  #edet { flex: none; max-height: 34vh; overflow-y: auto; padding: 0 6px 4px; background: var(--pn); border-top: 1px solid var(--ln); }
  #edet:empty { display: none; }
  #edet .sec h4 { display: none; }
  #edet .sec.shut .bd { display: block; }
  /* short screens (landscape phones): an open group hides the tool shelf and the playback row, the view keeps its room */
  @media (max-height: 560px) { #erow .b, #elay .b { min-height: 26px; } #erow, #elay { padding: 2px 6px; } #edet { max-height: 30vh; } body.mm-edopen #shelf, body.mm-edopen #tl .row2 { display: none !important; } body.pro #mid { min-height: 34vh; } }
  body.pro #mid { min-height: 120px; overflow: hidden; } /* the side panel scrolls inside, never over the timeline */
  body.vpmax #erow, body.vpmax #elay, body.vpmax #edet { display: none !important; }
` }));

const S = { mode: 'opts', open: null, sel: null };
const erow = el('div', { id: 'erow', role: 'toolbar', 'aria-label': 'Item options' });
const edet = el('div', { id: 'edet', 'aria-label': 'Option details' });
const elay = el('div', { id: 'elay', role: 'toolbar', 'aria-label': 'Layers' });
function mount() {
  const tl = $('tl') || ($('tbar') && $('tbar').parentNode); if (!tl) return false;
  if (erow.parentNode !== tl) tl.append(erow, edet, elay); // timeline bar + playback row first, then options, then layers
  return true;
}
const SKIP = { outliner: 1, layers: 1, look: 1, render: 1, drafts: 1, help: 1, scene: 1 };
// the item's option groups: every section ('.sec') its property tabs build for the current selection
function groups() {
  const o = ST.sel; if (!o) return [];
  const out = [];
  ST.tabs.forEach(tb => {
    if (SKIP[tb.id]) return;
    const p = el('div'); const keep = ST._syncs; ST._syncs = [];
    try { tb.build(p); } catch (e) { ST._syncs = keep; return; }
    ST._syncs = keep;
    p.querySelectorAll(':scope > .sec').forEach((s, i) => { const h = s.querySelector('h4'); const t = h ? h.textContent.trim() : ''; if (t && !/^Select /.test(t) && s.querySelector('.bd') && s.querySelector('.bd').children.length) out.push({ tab: tb.id, i, name: t }); });
  });
  // the same title twice (e.g. two tabs with "Settings") gets its tab name
  out.forEach(g => { if (out.filter(x => x.name === g.name).length > 1) g.name = g.name + ' · ' + g.tab; });
  return out;
}
function openGroup(g) {
  const was = document.body.classList.contains('mm-edopen'); edet.innerHTML = ''; document.body.classList.remove('mm-edopen');
  if (!g) { if (was) requestAnimationFrame(() => { try { ST.resize(); } catch (e) {} }); return; }
  const tb = ST.tabs.find(t => t.id === g.tab); if (!tb) return;
  const p = el('div'); tb.build(p); // its controls push their sync functions on ST._syncs, so they follow undo / gizmo moves
  const secs = p.querySelectorAll(':scope > .sec'); const s = secs[g.i]; if (!s) return;
  s.classList.remove('shut'); edet.append(s); document.body.classList.add('mm-edopen'); requestAnimationFrame(() => { try { ST.resize(); } catch (e) {} });
}
const B = (txt, f, cls, title) => el('button', { class: 'b' + (cls ? ' ' + cls : ''), type: 'button', text: txt, title: title || txt, onclick: f });
function draw() {
  if (!mount()) return;
  const o = ST.sel; erow.innerHTML = '';
  if (o !== S.sel) { S.sel = o; S.mode = 'opts'; S.open = null; openGroup(null); }
  if (o) {
    if (S.mode === 'opts') {
      erow.append(
        B('✎ Edit', () => { S.mode = 'titles'; S.open = null; openGroup(null); draw(); }, 'ttl', 'Edit: show the option groups'),
        B('◆ Key', () => ST.keySel && ST.keySel(), '', 'Key the selection at this time'),
        B('⧉ Duplicate', () => ST.duplicate()),
        B('🗑 Delete', () => { const d = $('bdel'); if (d) d.click(); }),
        B(o.visible ? '👁 Hide' : '👁 Show', () => { o.visible = !o.visible; ST.commit('Visibility'); ST.dirty(); draw(); ST.refresh(); }),
        B('⌖ Focus', () => ST.focus(o)),
        B('⟲ Reset', () => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); ST.commit('Reset'); ST.sync(); ST.dirty(); }),
        B('✕ Deselect', () => ST.select(null)));
    } else {
      erow.append(B('‹ Back', () => { S.mode = 'opts'; S.open = null; openGroup(null); draw(); }, '', 'Back to the item options'));
      const G = groups();
      G.forEach(g => erow.append(B(g.name, () => { const same = S.open && S.open.tab === g.tab && S.open.i === g.i; S.open = same ? null : g; openGroup(S.open); draw(); }, 'ttl' + (S.open && S.open.tab === g.tab && S.open.i === g.i ? ' on' : ''))));
    }
  }
  layers();
}
function layers() {
  elay.innerHTML = '';
  elay.append(el('span', { class: 'lh', text: 'Layers' }));
  const L = ST.objects();
  if (!L.length) { elay.append(el('span', { class: 'lh', text: 'empty · tap ＋ to add' })); return; }
  L.forEach(o => { const s = o.userData.st, T = ST.types[s.type] || {}; elay.append(B((T.iconOf ? T.iconOf(o) : T.icon || '') + ' ' + s.name + (o.visible ? '' : ' (hidden)'), () => { ST.select(o); }, o === ST.sel ? 'on' : '', 'Select ' + s.name)); });
}
ST.on('select', () => setTimeout(draw, 0));
let sig = '';
setInterval(() => { const k = ST.objects().map(o => o.userData.st.id + o.userData.st.name + o.visible).join('|') + '|' + (ST.sel ? ST.sel.userData.st.id : ''); if (k !== sig) { sig = k; draw(); } }, 700);
ST.edrow = { draw, state: () => ({ mode: S.mode, open: S.open && S.open.name, sel: !!ST.sel }), groups };
setTimeout(draw, 0);
