/* Mini Maker v81 · Timeline sync for the main editor.
   - Every timed thing is one "item": clips (clip track, can have empty time before them = c.gap), characters, objects,
     voices (dialogue lines), sounds (SFX), music, texts / effects (S.fx), drawings (S.anims) and 3D camera keys.
   - 🔗 Linked (default on): a scene clip and its characters, voices, sounds, effects and camera keys move together
     (same script scene id `ssc`, or inside the clip's time). Off = move one item alone.
   - Clip edits (delete, trim, speed, split, duplicate, freeze, move left/right) keep everything in sync: items follow
     the clip they sit on (ripple). Deleting a clip closes its space; with 🔗 on its own characters / voices go with it.
   - ☑ Select: tap clips and bars on any track to pick several, "Select all" picks everything; drag one of them and all
     move by the same time (relative timing never changes). Items only move into free space, never over another clip.
   - Gaps (time where no track has anything) show as hatched areas: tap one, then "Delete gap", or "Remove all gaps".
   - v87: a tap on a blank spot of the timeline lets go of the selected clip / bar (so Delete can't remove something else);
     a tap on an EMPTY ROW (a track row with nothing in it) selects that row, and the toolbar's Delete removes it.
   Everything goes through the editor's own undo (snapshots), so Undo / Redo restore every move. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function H() { return window.HS; }
  if (!$("tltrack") || !H()) return;
  var EPS = 0.02, LKEY = "mm.link";
  function S() { return H().S; }
  function CL() { return H().clips(); }
  function say(m) { try { H().toast(m); } catch (e) {} }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function sfxL() { var s = S().sfx; return s && Array.isArray(s.items) ? s.items : []; }
  function musL() { return S().music || []; }
  function ckO() { var v = S().v3; return v && v.ck ? v.ck : null; }
  function charByUid(u) { var cs = window.chars || []; for (var i = 0; i < cs.length; i++) if (cs[i].uid === u) return cs[i]; return null; }
  var link = true; try { link = localStorage.getItem(LKEY) !== "0"; } catch (e) {}

  /* ---------- items ---------- */
  function fxTimed(f) { return f && (!f.rel || f.rel === "range" || f.rel === "from") && isFinite(+f.a); }
  function all(withKeys) {
    var out = [];
    CL().forEach(function (c) { out.push({ k: "clip", r: c }); });
    (window.chars || []).forEach(function (r) { out.push({ k: "char", r: r }); });
    (window.objs || []).forEach(function (r) { if (+r.b < 1e5) out.push({ k: "obj", r: r }); });
    (window.lines || []).forEach(function (r) { if (r && r.text) out.push({ k: "line", r: r }); });
    sfxL().forEach(function (r) { out.push({ k: "sfx", r: r }); });
    musL().forEach(function (r) { out.push({ k: "mus", r: r }); });
    (S().fx || []).forEach(function (r) { if (fxTimed(r)) out.push({ k: "fx", r: r }); });
    (S().anims || []).forEach(function (r) { out.push({ k: "anim", r: r }); });
    var ck = ckO(); if (ck && withKeys !== false) Object.keys(ck).forEach(function (ch) { (ck[ch] || []).forEach(function (q) { out.push({ k: "key", r: q, ch: ch }); }); });
    return out;
  }
  function clipStart(c) { var cl = CL(), i = cl.indexOf(c); return i < 0 ? 0 : H().starts()[i]; }
  function t0(it) {
    var r = it.r;
    switch (it.k) { case "clip": return clipStart(r); case "sfx": return +r.t || 0; case "mus": return +r.start || 0; case "key": return +r[0] || 0; default: return +r.a || 0; }
  }
  function t1(it) {
    var r = it.r;
    switch (it.k) {
      case "clip": return clipStart(r) + H().cdur(r);
      case "sfx": return (+r.t || 0) + 0.3;
      case "mus": try { return H().mEnd(r); } catch (e) { return +r.start || 0; }
      case "key": return +r[0] || 0;
      case "fx": return r.rel === "from" ? +r.a : +r.b;
      default: return +r.b || 0;
    }
  }
  function norm(x) { // from the editor's own drag records
    if (!x) return null;
    if (x.k) return x;
    var k = x.kind === "voc" ? "line" : x.kind;
    return { k: k, r: x.ref };
  }
  function same(a, b) { return a.k === b.k && a.r === b.r; }
  function has(list, it) { for (var i = 0; i < list.length; i++) if (same(list[i], it)) return true; return false; }
  function add(list, it) { if (!has(list, it)) list.push(it); }

  /* ---------- linked groups ---------- */
  function clipOfSsc(id) { if (!id) return null; var cl = CL(); for (var i = 0; i < cl.length; i++) if (cl[i].ssc === id) return cl[i]; return null; }
  function ownerChar(it) {
    if (it.k === "char") return it.r;
    if (it.k === "line") return charByUid(it.r.cid);
    if (it.k === "obj" && it.r.pa && it.r.pa.fol) return charByUid(it.r.pa.fol);
    return null;
  }
  function sceneClip(it) {
    if (it.k === "clip") return it.r;
    var oc = ownerChar(it), c = clipOfSsc((oc && oc.ssc) || it.r.ssc);
    if (c) return c;
    if (it.k === "mus" && !it.r.dir) return null; // background music is never tied to one clip
    var a = t0(it), b = t1(it), cl = CL(), st = H().starts();
    for (var i = 0; i < cl.length; i++) { var s = st[i], e = s + H().cdur(cl[i]); if (a >= s - EPS && b <= e + EPS && e > s) return cl[i]; }
    return null;
  }
  function charGroup(c, out) {
    add(out, { k: "char", r: c });
    (window.lines || []).forEach(function (l) { if (l.cid === c.uid && l.text) add(out, { k: "line", r: l }); });
    (window.objs || []).forEach(function (o) { if (o.pa && o.pa.fol === c.uid) add(out, { k: "obj", r: o }); });
  }
  // v81: a dragged item brings its scene only when it really belongs to it (same script scene, its character's scene, Director music);
  // a sound / object / music that only sits inside a clip's time moves alone when dragged (it still rides along when its clip moves)
  function boundClip(it) {
    if (it.k === "clip") return it.r;
    var oc = ownerChar(it), c = clipOfSsc((oc && oc.ssc) || it.r.ssc);
    if (c) return c;
    if (it.k === "mus" && it.r.dir) return sceneClip(it);
    return null;
  }
  function group(it) {
    var out = [], c = boundClip(it);
    if (c) {
      add(out, { k: "clip", r: c });
      var s = clipStart(c), e = s + H().cdur(c);
      all().forEach(function (x) {
        if (x.k === "clip") return;
        var oc = ownerChar(x), mine = c.ssc && ((x.r.ssc && x.r.ssc === c.ssc) || (oc && oc.ssc === c.ssc));
        var inside = t0(x) >= s - EPS && t1(x) <= e + EPS && !(x.k === "mus" && !x.r.dir) && !(oc && oc.ssc && oc.ssc !== c.ssc) && !(x.r.ssc && x.r.ssc !== c.ssc);
        if (x.k === "mus" && x.r.dir && +x.r.start >= s - EPS && +x.r.start < e - EPS) inside = true;
        if (mine || inside) { if (x.k === "char") charGroup(x.r, out); else add(out, x); }
      });
      return out;
    }
    var oc2 = ownerChar(it);
    if (oc2) { charGroup(oc2, out); return out; }
    return [it];
  }

  /* ---------- moving a set by one time step ---------- */
  function snapItem(it) {
    var r = it.r, o = { it: it };
    if (it.k === "clip") o.g = +r.gap || 0;
    else if (it.k === "sfx") o.t = +r.t || 0;
    else if (it.k === "mus") { o.s = +r.start || 0; o.e = r.end; }
    else if (it.k === "key") o.t = +r[0] || 0;
    else { o.a = +r.a || 0; o.b = +r.b || 0; if (r.segs) o.sg = r.segs.map(function (g) { return [+g.a, +g.b]; }); }
    return o;
  }
  function setItem(o, d) {
    var r = o.it.r;
    switch (o.it.k) {
      case "clip": r.gap = r3(Math.max(0, o.g + d)); if (r.gap < 0.0005) delete r.gap; break;
      case "sfx": r.t = r3(Math.max(0, o.t + d)); break;
      case "mus": r.start = r3(Math.max(0, o.s + d)); if (o.e != null) r.end = r3(+o.e + d); break;
      case "key": r[0] = r3(Math.max(0, o.t + d)); break;
      case "fx": r.a = r3(o.a + d); if (r.rel !== "from") r.b = r3(o.b + d); break;
      default:
        r.a = r3(o.a + d); r.b = r3(o.b + d);
        if (o.sg && r.segs) r.segs.forEach(function (g, i) { if (o.sg[i]) { g.a = r3(o.sg[i][0] + d); g.b = r3(o.sg[i][1] + d); } });
    }
  }
  function prep(set) {
    var cl = CL(), idx = [], items = [], lo = -1e9, hi = 1e9;
    set.forEach(function (it) { if (it.k === "clip") { var i = cl.indexOf(it.r); if (i >= 0 && idx.indexOf(i) < 0) idx.push(i); } else items.push(snapItem(it)); });
    idx.sort(function (a, b) { return a - b; });
    var runs = [];
    idx.forEach(function (i) { var r = runs[runs.length - 1]; if (r && r.l === i - 1) r.l = i; else runs.push({ f: i, l: i }); });
    var cs = [];
    runs.forEach(function (r) {
      var f = cl[r.f], g = +f.gap || 0; cs.push(snapItem({ k: "clip", r: f })); lo = Math.max(lo, -g);
      var n = cl[r.l + 1]; if (n) { var o = snapItem({ k: "clip", r: n }); o.comp = true; cs.push(o); hi = Math.min(hi, +n.gap || 0); }
    });
    items.forEach(function (o) { var a = o.a != null ? o.a : o.t != null ? o.t : o.s; if (a != null) lo = Math.max(lo, -a); });
    var key = {}; cs.forEach(function (o) { key[o.it.r.id] = (key[o.it.r.id] || 0) + 1; });
    return { items: items, clips: cs, lo: lo, hi: hi, n: set.length, dt: 0, clamped: false };
  }
  function move(g, dt) {
    var d = Math.max(g.lo, Math.min(g.hi, dt));
    if (Math.abs(d - dt) > 0.05) g.clamped = true;
    g.dt = d;
    // a run of selected clips: the first takes the change in its gap, the clip after it gives the time back
    var acc = {};
    g.clips.forEach(function (o) { var id = o.it.r.id; if (!(id in acc)) acc[id] = o.g; acc[id] += o.comp ? -d : d; });
    g.clips.forEach(function (o) { var r = o.it.r, v = acc[r.id]; r.gap = r3(Math.max(0, v)); if (r.gap < 0.0005) delete r.gap; });
    g.items.forEach(function (o) { setItem(o, d); });
    try { H().durSync(); H().layoutTL(); H().drawNow(); } catch (e) {}
    mark();
  }
  function refresh(full) {
    var h = H();
    try { h.recompute(); } catch (e) {}
    try { if (window.HSlayers) window.HSlayers.draw(); } catch (e) {}
    try { if (full && window.HSpeople) { window.HSpeople.list(); window.HSpeople.refresh(); } } catch (e) {}
    try { if (full && window.HSdList) window.HSdList(); } catch (e) {}
    try { h.listMusic(); if (h.S.playing) h.musicSync(); } catch (e) {}
    try { h.layoutTL(); h.seek(Math.min(h.S.time, h.S.duration)); h.drawNow(); } catch (e) {}
    try { if (window.HS3D) window.HS3D.sync(); } catch (e) {}
    gsig = ""; mark(); drawGaps();
  }
  function end(g) {
    try { if (window.HSundo && window.HSundo.later) window.HSundo.later(); } catch (e) {}
    if (g.clamped) say(g.dt === 0 ? "No free space there · move the clips after it too (☑ Select)" : "Stopped at the next clip");
    refresh(false);
  }
  // called by the editor's own bar drags (layers + audio lane): null = move the item alone like before
  function begin(x) {
    var it = norm(x); if (!it || !it.r) return null;
    var set;
    if (selOn && has(sel, it)) set = expand(sel);
    else if (link) set = group(it);
    else return null;
    set = set.filter(function (x) { return !(x && x.r && x.r.lk && x.r !== it.r); }); // v86: a locked layer stays where it is
    if (set.length <= 1 && set[0] && set[0].k !== "clip") return null;
    try { H().editStart(); } catch (e) {}
    return prep(set);
  }
  function expand(list) { if (!link) return list.slice(); var out = []; list.forEach(function (it) { group(it).forEach(function (x) { add(out, x); }); add(out, it); }); return out; }

  /* ---------- gaps: time where no track has anything ---------- */
  function gaps() {
    var iv = [];
    all(false).forEach(function (it) { if (it.k === "mus") return; var a = t0(it), b = t1(it); if (it.k === "sfx") b = a + 0.3; if (b > a) iv.push([a, b]); });
    iv.sort(function (x, y) { return x[0] - y[0]; });
    var out = [], end = 0;
    iv.forEach(function (v) { if (v[0] > end + 0.05) out.push([r3(end), r3(v[0])]); end = Math.max(end, v[1]); });
    return out;
  }
  function removeGap(g0, g1) {
    var d = g1 - g0; if (!(d > 0)) return false;
    var cl = CL(), st = H().starts();
    for (var i = 0; i < cl.length; i++) if (st[i] >= g1 - EPS) { var c = cl[i]; c.gap = r3(Math.max(0, (+c.gap || 0) - d)); if (c.gap < 0.0005) delete c.gap; break; }
    all().forEach(function (it) {
      if (it.k === "clip") return;
      var a = t0(it);
      if (a >= g1 - EPS) setItem(snapItem(it), -d);
      else if (it.k === "key" && a > g0) it.r[0] = r3(g0);
      else if (it.k === "mus" && it.r.end != null && +it.r.end > g1) it.r.end = r3(+it.r.end - d);
    });
    var so = S().slo; if (so && +so.a >= g1 - EPS) { so.a = r3(+so.a - d); so.b = r3(+so.b - d); }
    return true;
  }
  function removeAll() {
    var gs = gaps(); if (!gs.length) { say("No gaps · everything is back to back"); return 0; }
    try { H().editStart(); } catch (e) {}
    var tot = 0;
    for (var i = gs.length - 1; i >= 0; i--) { removeGap(gs[i][0], gs[i][1]); tot += gs[i][1] - gs[i][0]; }
    gsel = null; refresh(true);
    say(gs.length + " gap" + (gs.length > 1 ? "s" : "") + " removed · " + tot.toFixed(1) + "s");
    return gs.length;
  }
  function deleteGap() {
    if (!gsel) return false;
    var g = gaps().filter(function (x) { return Math.abs(x[0] - gsel[0]) < 0.06 && Math.abs(x[1] - gsel[1]) < 0.06; })[0];
    if (!g) { gsel = null; ui(); return false; }
    try { H().editStart(); } catch (e) {}
    removeGap(g[0], g[1]); gsel = null; refresh(true); say("Gap deleted · " + (g[1] - g[0]).toFixed(1) + "s");
    return true;
  }

  /* ---------- clip edits keep everything in sync (ripple) ---------- */
  var ses = null;
  function busy() { var M = window.MMScript; return !!((M && M.busy && M.busy()) || S().recording || S().hq); }
  function clipMap() { var cl = CL(), st = H().starts(), m = {}, ord = []; cl.forEach(function (c, i) { m[c.id] = { s: st[i], e: st[i] + H().cdur(c), c: c, i: i }; ord.push(c.id); }); return { m: m, ord: ord, end: cl.length ? st[cl.length] : 0 }; }
  function anchorOf(it, M) {
    var oc = ownerChar(it), sc = (oc && oc.ssc) || it.r.ssc;
    if (sc && it.k !== "key" && it.k !== "sfx" && it.k !== "mus") for (var id in M.m) if (M.m[id].c.ssc === sc) return id;
    var a = t0(it), prev = 0;
    for (var j = 0; j < M.ord.length; j++) { var q = M.m[M.ord[j]]; if (a < q.e - 1e-6 || (a < q.s + EPS)) return M.ord[j]; prev = q.e; }
    return "END";
  }
  function startSes() {
    var M = clipMap(), items = [];
    all().forEach(function (it) { if (it.k === "clip") return; var o = snapItem(it); o.an = anchorOf(it, M); items.push(o); });
    return { M: M, items: items };
  }
  function applySes(z) {
    var N = clipMap(), A = z.M, changed = false, gone = {};
    A.ord.forEach(function (id) { if (!N.m[id]) gone[id] = 1; });
    // where a deleted clip collapsed to: the new end of the clip before it that is still there
    function collapsed(id) { var k = A.ord.indexOf(id), e = 0; for (var j = k - 1; j >= 0; j--) if (N.m[A.ord[j]]) { e = N.m[A.ord[j]].e; break; } return e; }
    var dead = [];
    z.items.forEach(function (o) {
      var d, an = o.an;
      if (an === "END") d = N.end - A.end;
      else if (N.m[an]) d = N.m[an].s - A.m[an].s;
      else {
        d = collapsed(an) - A.m[an].s;
        var q = A.m[an], oc = ownerChar(o.it), sc = (oc && oc.ssc) || o.it.r.ssc;
        var a0 = o.a != null ? o.a : o.t != null ? o.t : o.s, b0 = o.b != null ? o.b : a0;
        if (link && o.it.k !== "mus" && ((sc && sc === q.c.ssc) || (a0 >= q.s - EPS && b0 <= q.e + EPS))) { dead.push(o.it); return; }
      }
      if (Math.abs(d) > 1e-6 || o.moved) { setItem(o, d); o.moved = Math.abs(d) > 1e-6; changed = true; }
    });
    dead.forEach(function (it) { if (removeItem(it)) changed = true; });
    return changed;
  }
  function removeItem(it) {
    var L = it.k === "char" ? window.chars : it.k === "obj" ? window.objs : it.k === "line" ? window.lines : it.k === "sfx" ? sfxL() : it.k === "fx" ? S().fx : it.k === "anim" ? S().anims : it.k === "key" ? (ckO() || {})[it.ch] : null;
    if (!L) return false; var i = L.indexOf(it.r); if (i < 0) return false;
    L.splice(i, 1);
    if (it.k === "char") for (var j = window.lines.length - 1; j >= 0; j--) if (window.lines[j].cid === it.r.uid) window.lines.splice(j, 1);
    return true;
  }
  function inClipUI(t) { return !!(t && t.closest && t.closest("#clipbar")); }
  ["pointerdown", "keydown", "input", "change", "click"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (!ses && inClipUI(e.target) && !busy()) ses = startSes(); }, true);
    window.addEventListener(ev, function (e) {
      if (!ses || !inClipUI(e.target)) return;
      if (applySes(ses)) refresh(true);
      if (ev === "change" || ev === "click") ses = null;
    });
  });
  window.addEventListener("pointerup", function () { if (ses) setTimeout(function () { if (ses) { if (applySes(ses)) refresh(true); ses = null; } }, 0); }, true);
  window.addEventListener("pointercancel", function () { ses = null; }, true);

  /* ---------- the toolbar under the timeline bar ---------- */
  var css = document.createElement("style");
  css.textContent = [
    "#mmrbar{display:flex;flex-wrap:nowrap;gap:6px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-x;scrollbar-width:none;align-items:center}",
    "#mmrbar::-webkit-scrollbar{display:none}",
    "#mmrbar .x-btn{flex:none;white-space:nowrap}",
    "#mmrbar .x-btn[aria-pressed=true]{background:#ffd60a;color:#000}",
    "#mmrbar .mmr-n{flex:none;color:#c7c7cc;font:600 12px system-ui,sans-serif;white-space:nowrap}",
    ".x-clip.mmr-s,.x-lbar.mmr-s{box-shadow:0 0 0 3px #ffd60a !important;touch-action:none}",
    ".mmr-on .x-clip,.mmr-on .x-lbar{touch-action:pan-y}",
    // v85: in Select mode a tap anywhere on a bar or clip selects it; the 🔊 mute buttons rest (a finger near one used to mute the music instead)
    ".mmr-on .x-mmute,.mmr-on .x-cmute{pointer-events:none;opacity:.45}",
    ".x-clip.is-sel{touch-action:pan-y}",
    ".mmr-gap{position:absolute;top:0;bottom:0;z-index:0;pointer-events:none;background:repeating-linear-gradient(135deg,rgba(255,69,58,.16) 0 6px,transparent 6px 12px);border-left:1px dashed rgba(255,69,58,.7);border-right:1px dashed rgba(255,69,58,.7)}",
    ".mmr-gap.is-on{background:rgba(255,214,10,.28);border-color:#ffd60a}",
    ".x-lrow.mmr-rsel{box-shadow:inset 0 0 0 2px #ffd60a;background:rgba(255,214,10,.14)}",
    // v89: the row of the picked layer (and its header) is lit, so a pick far along in time is still seen
    ".x-lrow.mmr-lsel{box-shadow:inset 0 0 0 2px rgba(255,214,10,.8);background:rgba(255,214,10,.10)}",
    "#tlicons .x-th.is-pick{background:#3a3300;border-right-color:#ffd60a}",
    "#tlicons .x-th.is-pick .x-thn{color:#ffd60a}"
  ].join("\n");
  document.head.appendChild(css);
  var bar = document.createElement("div"); bar.id = "mmrbar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Timeline sync");
  function B(id, txt, lab) { var b = document.createElement("button"); b.type = "button"; b.className = "x-btn x-btn--small"; b.id = id; b.textContent = txt; if (lab) b.setAttribute("aria-label", lab); bar.appendChild(b); return b; }
  var bLink = B("mmrlink", "", "Link clips with their voices, sounds and characters");
  var bSel = B("mmrsel", "☑ Select", "Select several items on the timeline");
  var bAll = B("mmrall", "Select all", "Select every item on every track");
  var bClr = B("mmrclr", "Clear", "Clear the selection");
  var nEl = document.createElement("span"); nEl.className = "mmr-n"; nEl.id = "mmrn"; bar.appendChild(nEl);
  var bGap = B("mmrgapdel", "✕ Delete gap", "Delete the selected empty gap");
  var bGaps = B("mmrgaps", "⇤ Remove all gaps", "Remove every empty gap on the timeline");
  var tlb = document.querySelector("#tlbox .x-tlbar"); tlb.parentNode.insertBefore(bar, tlb.nextSibling);
  var selOn = false, sel = [], gsel = null;
  function ui() {
    bLink.textContent = link ? "🔗 Linked" : "🔓 Unlinked"; bLink.setAttribute("aria-pressed", link ? "true" : "false");
    bSel.setAttribute("aria-pressed", selOn ? "true" : "false");
    bAll.hidden = !selOn; bClr.hidden = !selOn || !sel.length;
    nEl.hidden = !selOn; nEl.textContent = sel.length + " selected";
    bGap.hidden = !gsel;
    $("tlbox").classList.toggle("mmr-on", selOn);
  }
  function prune() { var A = all(); sel = sel.filter(function (it) { return has(A, it); }); }
  function mark() {
    var cl = CL();
    Array.prototype.forEach.call($("tlclips").children, function (b, i) { b.classList.toggle("mmr-s", selOn && has(sel, { k: "clip", r: cl[i] })); });
    Array.prototype.forEach.call(document.querySelectorAll("#tllayers .x-lbar, #tlaudio .x-lbar"), function (b) { var it = b._it && norm(b._it); b.classList.toggle("mmr-s", !!(selOn && it && has(sel, it))); });
  }
  bLink.addEventListener("click", function () { link = !link; try { localStorage.setItem(LKEY, link ? "1" : "0"); } catch (e) {} ui(); say(link ? "🔗 Linked · clips move with their voices, sounds and characters" : "🔓 Unlinked · items move on their own"); });
  bSel.addEventListener("click", function () { selOn = !selOn; if (!selOn) sel = []; else { gsel = null; drawGaps(); } ui(); mark(); say(selOn ? "Tap items on any track to select · drag one to move them all" : "Selection off"); });
  bAll.addEventListener("click", function () { sel = all(); ui(); mark(); say(sel.length + " items selected · drag any of them"); });
  bClr.addEventListener("click", function () { sel = []; ui(); mark(); });
  bGap.addEventListener("click", function () { deleteGap(); ui(); });
  bGaps.addEventListener("click", function () { removeAll(); ui(); });

  /* gap overlays on the track; a tap on an empty spot inside a gap picks it */
  var gsig = "";
  function drawGaps() {
    var h = H(), tr = $("tltrack"), gs = gaps(), k = JSON.stringify([gs, h.pps(), gsel]);
    if (k === gsig) return; gsig = k;
    Array.prototype.forEach.call(tr.querySelectorAll(".mmr-gap"), function (e) { e.remove(); });
    gs.forEach(function (g) {
      var d = document.createElement("i"); d.className = "mmr-gap" + (gsel && Math.abs(gsel[0] - g[0]) < 0.06 ? " is-on" : "");
      d.style.left = (h.LP + g[0] * h.pps()) + "px"; d.style.width = Math.max(2, (g[1] - g[0]) * h.pps()) + "px"; d.title = "Empty gap " + (g[1] - g[0]).toFixed(1) + "s";
      tr.insertBefore(d, tr.firstChild);
    });
    bGaps.disabled = !gs.length;
  }
  /* v87: empty rows. A row with no bar in it (the "+ Add music" row of a project without sound, or a row left over) can be
     picked with a tap and removed with the toolbar's Delete. Removing the music row is kept with the project (S.tlh.mus,
     saved, undoable); adding music brings the music rows back. Nothing moves in time, so everything stays in sync. */
  var rsel = null;
  function emptyRows() { return Array.prototype.filter.call($("tltrack").querySelectorAll(".x-lrow[data-k]"), function (rw) { return !rw.querySelector(".x-lbar"); }); }
  function rowEl() { if (!rsel) return null; var L = emptyRows(); for (var i = 0; i < L.length; i++) if (L[i].getAttribute("data-k") === rsel.k && L[i].parentNode && L[i].parentNode.id === rsel.box) return L[i]; return null; }
  function markRow() {
    var el = rowEl(); if (rsel && !el) rsel = null;
    Array.prototype.forEach.call(document.querySelectorAll(".x-lrow.mmr-rsel"), function (x) { if (x !== el) x.classList.remove("mmr-rsel"); });
    if (el) el.classList.add("mmr-rsel");
  }
  function letGo() { // a selected character / object / sound bar is let go after a tap on a blank spot
    var h = H();
    try { if (window.HSlayers && window.HSlayers.sel()) window.HSlayers.deselect(true); } catch (e) {}
    try { if (window.HSalane && window.HSalane.desel) window.HSalane.desel(); } catch (e) {}
    try { h.showClip(); } catch (e) {} // (the clip under the playhead stays the Edit tab's clip, shown in yellow)
    try { var sh = $("tlsheet"); if (sh && !sh.hidden && $("tlshclose")) $("tlshclose").click(); } catch (e) {}
  }
  function deleteRow() {
    var el = rowEl(); if (!el) { rsel = null; markRow(); return false; }
    var k = rsel.k, s = S(); rsel = null;
    try { H().editStart(); } catch (e) {}
    if (k === "mus" && !musL().length && !sfxL().length && !(window.lines || []).some(function (l) { return l && l.text; })) { s.tlh = Object.assign({}, s.tlh || {}, { mus: 1 }); }
    refresh(true);
    try { if (window.HSalane) window.HSalane.layout(); H().layoutTL(); } catch (e) {}
    try { if (window.MMHeads) window.MMHeads.refresh(); } catch (e) {}
    try { if (window.HSundo && window.HSundo.later) window.HSundo.later(); } catch (e) {}
    markRow(); ui();
    say(k === "mus" ? "Empty music row deleted · add music in the Music tab" : "Empty row deleted");
    return true;
  }
  /* v89: a tap on the blank part of a row that has bars (or on its header name, which lets the finger through) picks the layer
     on that row: the one nearest in time to the tap when auto-packing put several on it. Same pick as tapping the bar. */
  function pickRow(rw, e) {
    var bs = rw.querySelectorAll(".x-lbar"), best = null, bd = 1e18, x = H().lpt(e).x; // v92: app space (CSS-rotated landscape too)
    Array.prototype.forEach.call(bs, function (b) { if (!b._it || !b._it.ref) return; var r = H().lrect(b), rr = r.left + r.width, d = x < r.left ? r.left - x : x > rr ? x - rr : 0; if (d < bd) { bd = d; best = b; } });
    if (!best) return false;
    var it = best._it, aud = !!best.closest("#tlaudio");
    rsel = null; gsel = null; gsig = ""; drawGaps(); markRow();
    try {
      if (aud) { if (window.HSlayers && window.HSlayers.sel()) window.HSlayers.deselect(true); if (window.HSalane && window.HSalane.pick) window.HSalane.pick(it); }
      else if (window.HSlayers) window.HSlayers.select(it.kind, it.ref);
    } catch (er) {}
    ui(); markPick();
    var nm = ((best.querySelector("span") || best).textContent || "").trim();
    say((nm || "Layer") + " selected" + (it.ref.lk ? " · 🔒 locked" : ""));
    return true;
  }
  function markPick() {
    var tr = $("tltrack"); if (!tr) return;
    var sb = tr.querySelector("#tllayers .x-lbar.is-sel, #tlaudio .x-lbar.is-sel"), row = sb && sb.closest(".x-lrow");
    Array.prototype.forEach.call(tr.querySelectorAll(".x-lrow.mmr-lsel"), function (x) { if (x !== row) x.classList.remove("mmr-lsel"); });
    if (row && !row.classList.contains("mmr-lsel")) row.classList.add("mmr-lsel");
    var top = row ? Math.round(H().lrect(row).top - H().lrect(tr).top) : null, rs = window.MMHeads ? window.MMHeads.rows() : [];
    Array.prototype.forEach.call(document.querySelectorAll("#tlicons .x-th[data-row]"), function (d) {
      var x = rs[+d.getAttribute("data-row")], on = !!(x && top != null && Math.abs(x.top - top) < 2 && x.k === row.getAttribute("data-k"));
      if (d.classList.contains("is-pick") !== on) d.classList.toggle("is-pick", on);
    });
  }
  /* v92 (owner request 2026-12-12): a tap on the EMPTY part of a layer row (between, before or after its bars) selects only
     that empty span on that row: a yellow block + a small "✕ Delete gap" popup. Delete gap removes only that empty time:
     the bars after it on the same row move left by its length (🔗 Linked: a character's own voice lines and the objects that
     follow it go along; 🔓 Unlinked: only the bars on the row). No clip, layer or row is deleted. One undo step. Tapping the
     same gap again, or anywhere else, lets it go. The row's header name still picks the layer (v89 pickRow). */
  var rg = null, rgPrev = null, EPSG = 0.02;
  var gpop = document.createElement("div"); gpop.id = "mmrgpop"; gpop.className = "mmr-gpop"; gpop.hidden = true; gpop.setAttribute("role", "dialog"); gpop.setAttribute("aria-label", "Empty gap");
  gpop.innerHTML = '<span class="mmr-gpl"></span><button type="button" class="x-btn x-btn--small" id="mmrgdel">✕ Delete gap</button>';
  var gcss = document.createElement("style");
  gcss.textContent = [
    ".mmr-rgap{position:absolute;top:0;bottom:0;z-index:0;pointer-events:none;border-radius:4px;background:rgba(255,214,10,.34);box-shadow:inset 0 0 0 2px #ffd60a}",
    ".mmr-gpop{position:absolute;z-index:30;display:flex;align-items:center;gap:6px;padding:3px 4px 3px 8px;border-radius:14px;background:#1c1c1e;box-shadow:0 0 0 1px #ffd60a,0 4px 14px rgba(0,0,0,.55);white-space:nowrap}",
    ".mmr-gpop .mmr-gpl{color:#ffd60a;font:600 11px system-ui,sans-serif}",
    ".mmr-gpop .x-btn{min-height:24px !important;height:24px;padding:0 9px !important;font-size:11.5px !important;background:#ffd60a;color:#000}",
    ".mmr-gpop .x-btn[disabled]{background:#3a3a3c;color:#8e8e93}"
  ].join("\n");
  document.head.appendChild(gcss);
  function itsOf(rw) { var out = []; Array.prototype.forEach.call(rw.querySelectorAll(".x-lbar"), function (b) { var it = b._it && b._it.ref && norm(b._it); if (it) out.push(it); }); return out; }
  function sfxW() { var h = H(); return Math.max(0.6, 14 / Math.max(1, h.pps())); }
  function iv(it) { var a = t0(it), b = t1(it); if (it.k === "sfx") b = a + sfxW(); if (it.k === "line") b = Math.max(b, a + 0.3); return [a, b]; }
  function gapIn(its, tm) {
    var a = 0, b = null;
    for (var i = 0; i < its.length; i++) { var v = iv(its[i]); if (tm > v[0] + EPSG && tm < v[1] - EPSG) return null; if (v[1] <= tm + EPSG) a = Math.max(a, v[1]); else if (v[0] >= tm - EPSG) b = b == null ? v[0] : Math.min(b, v[0]); }
    var tail = b == null; if (tail) b = Math.max(S().duration || 0, a);
    if (b - a < 0.05) return null;
    return { a: r3(a), b: r3(b), tail: tail };
  }
  function rgRow() {
    if (!rg) return null;
    var L = $("tltrack").querySelectorAll(".x-lrow[data-k]");
    for (var i = 0; i < L.length; i++) { var rw = L[i]; if (rw.getAttribute("data-k") !== rg.k || !rw.parentNode || rw.parentNode.id !== rg.box) continue; var its = itsOf(rw); for (var j = 0; j < its.length; j++) for (var q = 0; q < rg.refs.length; q++) if (its[j].r === rg.refs[q]) return rw; }
    return null;
  }
  function rgClear() { rg = null; drawRg(); }
  function drawRg() {
    var tr = $("tltrack"), rw = rgRow();
    if (rg && rw) { var g = gapIn(itsOf(rw), rg.tm); if (!g) rg = null; else { rg.a = g.a; rg.b = g.b; rg.tail = g.tail; } }
    if (rg && !rw) rg = null;
    Array.prototype.forEach.call(tr.querySelectorAll(".mmr-rgap"), function (x) { if (!rg || x.parentNode !== rw) x.remove(); });
    if (!rg) { gpop.hidden = true; return; }
    var h = H(), pps = h.pps(), el = rw.querySelector(".mmr-rgap");
    if (!el) { el = document.createElement("i"); el.className = "mmr-rgap"; rw.insertBefore(el, rw.firstChild); }
    var L = (h.LP + rg.a * pps) + "px", W = Math.max(3, (rg.b - rg.a) * pps) + "px";
    if (el.style.left !== L) el.style.left = L; if (el.style.width !== W) el.style.width = W;
    if (gpop.parentNode !== tr) tr.appendChild(gpop);
    gpop.querySelector(".mmr-gpl").textContent = "Gap " + (rg.b - rg.a).toFixed(1) + "s";
    var db = gpop.querySelector("#mmrgdel"); db.disabled = !!rg.tail; db.title = rg.tail ? "Nothing after this gap on this row" : "Remove this empty space";
    gpop.hidden = false;
    var rr = h.lrect(rw), tR = h.lrect(tr), tl = $("tl"), top = rr.top - tR.top + rr.height + 3, pw = gpop.offsetWidth || 150;
    if (top + 30 > tr.offsetHeight) top = rr.top - tR.top - 31;
    var x = h.LP + rg.tm * pps - pw / 2, lo = tl.scrollLeft + h.headW() + 4, hi = tl.scrollLeft + tl.clientWidth - pw - 4;
    x = Math.max(lo, Math.min(Math.max(lo, hi), x));
    gpop.style.top = Math.max(0, top) + "px"; gpop.style.left = x + "px";
  }
  function pickGapRow(rw, e) {
    var h = H(), tr = $("tltrack"), tm = (h.lpt(e).x - h.lrect(tr).left - h.LP) / h.pps();
    var its = itsOf(rw); if (!its.length) return false;
    var g = gapIn(its, tm); if (!g) return false;
    var same = rgPrev && rgPrev.k === rw.getAttribute("data-k") && rgPrev.box === (rw.parentNode && rw.parentNode.id) && Math.abs(rgPrev.a - g.a) < 0.03 && Math.abs(rgPrev.b - g.b) < 0.03 && rgPrev.refs.some(function (r) { return its.some(function (x) { return x.r === r; }); });
    letGo(); rsel = null; gsel = null; gsig = ""; drawGaps(); markRow();
    if (same) { rg = null; drawRg(); ui(); say("Gap let go"); return true; }
    rg = { k: rw.getAttribute("data-k"), box: rw.parentNode && rw.parentNode.id, refs: its.map(function (x) { return x.r; }), a: g.a, b: g.b, tail: g.tail, tm: Math.max(g.a, Math.min(g.b, tm)) };
    drawRg(); ui(); markPick();
    say("Empty gap " + (g.b - g.a).toFixed(1) + "s on this row" + (g.tail ? " · nothing after it" : " · tap ✕ Delete gap"));
    return true;
  }
  function deleteRowGap() {
    var rw = rgRow(); if (!rg || !rw) { rgClear(); return false; }
    var its = itsOf(rw), g = gapIn(its, rg.tm); if (!g) { rgClear(); return false; }
    var d = r3(g.b - g.a), after = its.filter(function (it) { return iv(it)[0] >= g.b - EPSG; });
    if (g.tail || !after.length) { say("Nothing after this gap on this row"); return false; }
    if (after.some(function (it) { return it.r && it.r.lk; })) { say("🔒 A locked layer is after this gap · unlock it first"); return false; }
    var set = after.slice();
    if (link) after.forEach(function (it) { var oc = ownerChar(it); if (it.k === "char" && oc) charGroup(oc, set); });
    set = set.filter(function (x) { return !(x.r && x.r.lk) || has(after, x); });
    try { H().editStart(); } catch (e) {}
    set.forEach(function (it) { setItem(snapItem(it), -d); });
    rg = null; drawRg(); refresh(true);
    try { if (window.HSundo && window.HSundo.later) window.HSundo.later(); } catch (e) {}
    ui();
    say("Gap deleted · " + d.toFixed(1) + "s · " + after.length + " item" + (after.length > 1 ? "s" : "") + " moved left" + (link && set.length > after.length ? " (with " + (set.length - after.length) + " linked)" : ""));
    return true;
  }
  gpop.addEventListener("click", function (e) { e.stopPropagation(); var b = e.target.closest("#mmrgdel"); if (b && !b.disabled) deleteRowGap(); else if (b) say("Nothing after this gap on this row"); });
  ["pointerdown", "pointerup", "touchstart", "touchend"].forEach(function (ev) { gpop.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
  // any other tap lets the gap go (a second tap on the same gap toggles it off: rgPrev)
  document.addEventListener("click", function (e) { if (gpop.contains(e.target)) return; rgPrev = rg; if (rg) rgClear(); setTimeout(function () { rgPrev = null; }, 0); }, true);
  $("tl").addEventListener("scroll", function () { if (rg) drawRg(); }, { passive: true });
  $("tltrack").addEventListener("click", function (e) {
    if (selOn) return;
    var t = e.target; if (t !== this && t !== $("tlclips") && t !== $("tllayers") && t !== $("tlaudio") && !(t.classList && t.classList.contains("x-lrow"))) return;
    if (t.classList && t.classList.contains("x-lrow") && t.querySelector(".x-lbar")) {
      var hx = H().lpt(e).x - H().lrect($("tl")).left;
      if (hx < H().headW() && pickRow(t, e)) return; // the header name: pick the layer (v89)
      if (pickGapRow(t, e)) return; // v92: the empty part of the row: only that gap
      if (pickRow(t, e)) return;
    }
    letGo();
    if (t.classList && t.classList.contains("x-lrow") && !t.querySelector(".x-lbar")) {
      rsel = { k: t.getAttribute("data-k"), box: t.parentNode && t.parentNode.id }; gsel = null; gsig = ""; drawGaps(); markRow(); ui();
      say("Empty row selected · tap Delete to remove it");
      return;
    }
    rsel = null; markRow();
    var h = H(), r = h.lrect(this), p = h.lpt(e), tm = (p.x - r.left - h.LP) / h.pps();
    var g = gaps().filter(function (x) { return tm >= x[0] - 0.02 && tm <= x[1] + 0.02; })[0];
    gsel = g || null; gsig = ""; drawGaps(); ui();
    if (g) say("Empty gap " + (g[1] - g[0]).toFixed(1) + "s · tap ✕ Delete gap");
  });
  $("tlclips").addEventListener("click", function () { if (rsel) { rsel = null; markRow(); } }, true); // a clip picked: Delete is for the clip again
  function rowWatch() { // another pick (clip, bar, sound) ends the row pick
    if (!rsel) return;
    var h = H(), other = false;
    try { other = !!((window.HSlayers && window.HSlayers.sel()) || (window.HSalane && window.HSalane.sel()) || selOn); } catch (e) {}
    if (other) rsel = null;
    markRow();
  }

  /* ---------- touch: select mode taps / drags, dragging a selected clip ---------- */
  var pd = null, noClick = 0;
  function itemAt(t) {
    if (!t || !t.closest || t.closest(".x-cmute,.x-mmute")) return null;
    var c = t.closest(".x-clip"); if (c) { var i = Array.prototype.indexOf.call($("tlclips").children, c); return i >= 0 && CL()[i] ? { it: { k: "clip", r: CL()[i] }, el: c } : null; }
    var b = t.closest("#tllayers .x-lbar, #tlaudio .x-lbar"); if (b && b._it) return { it: norm(b._it), el: b };
    return null;
  }
  var win = $("tlwin");
  win.addEventListener("pointerdown", function (e) {
    if (e.button != null && e.button > 0) return;
    var hit = itemAt(e.target); if (!hit) return;
    if (selOn) {
      if (hit.el.tagName === "I" || e.target.tagName === "I" || e.target.tagName === "B") { /* handles still select in select mode */ }
      e.preventDefault(); e.stopPropagation();
      pd = { id: e.pointerId, x: H().lpt(e).x, it: hit.it, moved: false, g: null, sel: true };
      return;
    }
    if (hit.it.k === "clip" && hit.el.classList.contains("is-sel")) pd = { id: e.pointerId, x: H().lpt(e).x, it: hit.it, moved: false, g: null, sel: false };
  }, true);
  window.addEventListener("pointermove", function (e) {
    if (!pd || e.pointerId !== pd.id) return;
    var dx = H().lpt(e).x - pd.x;
    if (!pd.moved && Math.abs(dx) < 6) return;
    if (pd.sel) { e.preventDefault(); e.stopPropagation(); }
    if (!pd.moved) {
      pd.moved = true;
      if (pd.sel) { if (!has(sel, pd.it)) { sel.push(pd.it); ui(); } try { H().editStart(); } catch (er) {} pd.g = prep(expand(sel)); }
      else { pd.g = begin(pd.it) || (function () { try { H().editStart(); } catch (er) {} return prep([pd.it]); })(); }
    }
    if (pd.g) { e.preventDefault(); move(pd.g, dx / H().pps()); }
  }, { capture: true, passive: false });
  function up(e) {
    if (!pd || e.pointerId !== pd.id) return;
    var p = pd; pd = null;
    if (p.moved) { noClick = Date.now(); if (p.g) end(p.g); if (p.sel) e.stopPropagation(); return; }
    if (p.sel && e.type === "pointerup") { e.stopPropagation(); var i = -1; sel.forEach(function (x, j) { if (same(x, p.it)) i = j; }); if (i >= 0) sel.splice(i, 1); else sel.push(p.it); ui(); mark(); }
  }
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", up, true);
  win.addEventListener("click", function (e) {
    if ((selOn && itemAt(e.target)) || Date.now() - noClick < 400) { e.stopPropagation(); e.preventDefault(); }
  }, true);

  /* v88: a real finger is never still. On a phone a tap that moves a few pixels makes the browser start a sideways
     scroll of the timeline (pointercancel) and then it sends no click, so a tap on a gap, an empty row or a bar did
     nothing. Watch the touch ourselves: one finger, under 1 s, moved no more than TAPMOVE px (and the strip scrolled no
     more than that) = a tap; when the browser cancelled it, send the click it would have sent, at the first touch point. */
  var TAPMOVE = 20, tt = null;
  function tpt(e) { var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]); return t ? { x: t.clientX, y: t.clientY } : null; }
  win.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) { tt = null; return; }
    var p = tpt(e); if (!p) return;
    tt = { x: p.x, y: p.y, t: Date.now(), m: 0, sl: $("tl").scrollLeft, el: e.target, cancel: false, clicked: false };
  }, { capture: true, passive: true });
  win.addEventListener("touchmove", function (e) {
    if (!tt) return; if (e.touches.length !== 1) { tt = null; return; }
    var p = tpt(e); if (p) tt.m = Math.max(tt.m, Math.abs(p.x - tt.x), Math.abs(p.y - tt.y));
    if (tt.m > 2 && window.MMPan && window.MMPan.on()) tt.cancel = true; // v98: while turned, tlpan.js holds the browser's scroll off (no pointercancel, maybe no click)
  }, { capture: true, passive: true });
  win.addEventListener("pointercancel", function (e) { if (tt && e.pointerType === "touch") tt.cancel = true; }, true);
  win.addEventListener("click", function () { if (tt) tt.clicked = true; }, true);
  win.addEventListener("touchcancel", function () { tt = null; }, { capture: true, passive: true });
  win.addEventListener("touchend", function (e) {
    var g = tt; tt = null;
    if (!g || e.touches.length) return;
    var p = tpt(e); if (p) g.m = Math.max(g.m, Math.abs(p.x - g.x), Math.abs(p.y - g.y));
    if (g.m > TAPMOVE || Date.now() - g.t > 1000 || Math.abs($("tl").scrollLeft - g.sl) > TAPMOVE) return;
    if (!g.cancel || pd || (Date.now() - noClick < 400)) return; // the browser's own click comes (or a drag ran): nothing to do
    var el = g.el; if (!el || !el.isConnected || !$("tltrack").contains(el) && el !== $("tltrack")) return;
    if (el.closest && el.closest("input,select,textarea")) return;
    tt = g; // so a late real click is seen
    setTimeout(function () {
      if (g.clicked) { tt = null; return; }
      tt = null; lastTap = { x: g.x, y: g.y, at: Date.now() };
      if (!el.isConnected) { el = document.elementFromPoint(g.x, g.y); if (!el || !$("tltrack").contains(el)) return; } // redrawn meanwhile: what is under the finger now
      try { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, clientX: g.x, clientY: g.y, screenX: g.x, screenY: g.y })); } catch (er) {}
    }, 30);
  }, { capture: true, passive: true });
  var lastTap = null;
  setInterval(function () { if (!H()) return; if (selOn) { prune(); ui(); } mark(); drawGaps(); rowWatch(); markPick(); if (rg) { if ((window.HSlayers && window.HSlayers.sel()) || (window.HSalane && window.HSalane.sel()) || selOn) rgClear(); else drawRg(); } }, 400);
  ui();
  window.MMR = {
    begin: begin, move: move, end: end, gaps: gaps, removeAll: removeAll, deleteGap: deleteGap, group: group, items: all, sceneClip: sceneClip,
    tapFix: function () { return lastTap; }, markPick: markPick, rowSel: function () { if (rsel && !rowEl()) { rsel = null; markRow(); } return rsel; }, deleteRow: deleteRow, emptyRows: emptyRows,
    link: function (v) { if (v != null) { link = !!v; ui(); } return link; },
    select: function (list) { if (list) { selOn = true; sel = list.map(norm); ui(); mark(); } return sel; },
    selOn: function () { return selOn; },
    gapSel: function () { return gsel; },
    rowGap: function () { if (rg && !rgRow()) rgClear(); return rg ? { k: rg.k, a: rg.a, b: rg.b, tail: rg.tail } : null; }, deleteRowGap: deleteRowGap, clearRowGap: rgClear, // v92
    pickGap: function (t) { var g = gaps().filter(function (x) { return t >= x[0] && t <= x[1]; })[0]; gsel = g || null; gsig = ""; drawGaps(); ui(); return g || null; },
    prep: prep, t0: t0, t1: t1,
    // v85: trim handles on the clip track (tlpack.js) keep everything after the clip in step, like the clip box does
    clipSes: function () { return busy() ? null : startSes(); }, clipApply: function (z) { if (z && applySes(z)) refresh(true); }
  };
})();
