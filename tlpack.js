/* Mini Maker v85/v86 · Timeline lanes, track headers (v86: icon, name, show/hide, lock) and trim handles for the main editor.
   - Auto-pack: items of one kind (characters · objects/stickers · FX layers · music · sound effects · voices) share the
     fewest lanes. An item stays on the first lane where nothing else is at that time; a 2nd lane only appears when two
     items really overlap; empty lanes disappear. An item dropped onto a busy time goes to the next free lane (the item
     that was already there keeps its place). `MMPack.pack()` is used by the layer rows and the audio rows in index.html.
   - Track icons: a small icon at the start of every track (🎬 video/clips, 🎵 music, 🎤 voices, 🔊 sounds, 👤 characters,
     🧸 objects, ✨ effects). They stay at the left edge while the timeline scrolls.
   - Trim from both ends: every video clip / photo / blank scene on the clip track gets a left and a right handle (left =
     later start + in-point, the clip's end stays where it is; right = length, the clips after it move). Characters,
     objects and music have the same two handles (index.html). Edges snap to the playhead and to other items' edges.
   Everything goes through the editor's own undo (snapshots on pointerup). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function H() { return window.HS; }
  if (!$("tltrack") || !H()) return;
  var EPS = 1e-3, SNAP_PX = 9, MINC = 0.2;
  function say(m) { try { H().toast(m); } catch (e) {} }
  function r2(v) { return Math.round(v * 100) / 100; }

  /* ---------- packing ---------- */
  // list: [{ ref, a, b, lane }] (lane = where it was last time, null = new). Returns the number of lanes; sets it.ln.
  function pack(list, hot) {
    var L = list.map(function (it, i) { return { it: it, i: i, p: hot && it.ref === hot ? 1 : 0, l: it.lane == null || !isFinite(+it.lane) ? 1e9 : +it.lane }; });
    L.sort(function (x, y) { return x.p - y.p || x.l - y.l || x.it.a - y.it.a || x.i - y.i; });
    var lanes = [];
    L.forEach(function (q) {
      var a = +q.it.a || 0, b = Math.max(a + EPS * 2, +q.it.b || 0), k;
      for (k = 0; k < lanes.length; k++) if (!lanes[k].some(function (s) { return a < s[1] - EPS && b > s[0] + EPS; })) break;
      if (k === lanes.length) lanes.push([]);
      lanes[k].push([a, b]); q.it.ln = k;
    });
    return lanes.length;
  }

  /* ---------- snapping ---------- */
  function edges(skip) {
    var h = H(), S = h.S, out = [0, S.time], st = h.starts();
    st.forEach(function (t) { out.push(t); });
    h.clips().forEach(function (c, i) { if (skip && skip.indexOf(c) >= 0) return; out.push(st[i] + h.cdur(c)); });
    (window.chars || []).concat(window.objs || []).forEach(function (r) { if (skip && skip.indexOf(r) >= 0) return; if (+r.b < 1e5) { out.push(+r.a || 0, +r.b || 0); } });
    (S.music || []).forEach(function (m) { if (skip && skip.indexOf(m) >= 0) return; out.push(+m.start || 0); try { out.push(h.mEnd(m)); } catch (e) {} });
    (window.lines || []).forEach(function (l) { if (!l || !l.text || (skip && skip.indexOf(l) >= 0)) return; out.push(+l.a || 0, +l.b || 0); });
    return out;
  }
  // the nearest edge within a few pixels, or t itself
  function snap(t, skip, E) {
    var h = H(), tol = SNAP_PX / Math.max(1, h.pps()), best = t, bd = tol;
    (E || edges(skip)).forEach(function (e) { var d = Math.abs(e - t); if (d < bd) { bd = d; best = e; } });
    return best;
  }
  // a moving block [a, a+len): the shift (s) that puts its start or end on the closest edge
  function snapMove(a, len, skip, E) {
    E = E || edges(skip);
    var s1 = snap(a, skip, E) - a, s2 = snap(a + len, skip, E) - (a + len);
    if (!s1) return s2; if (!s2) return s1; return Math.abs(s1) <= Math.abs(s2) ? s1 : s2;
  }

  /* ---------- styles: handles + icons ---------- */
  var css = document.createElement("style");
  css.textContent = [
    ".x-lbar b.x-lh,.x-lbar i{width:14px;z-index:1}",
    ".x-lbar.is-sel b.x-lh,.x-lbar.is-sel i{width:20px;background:rgba(0,0,0,0.32)}",
    ".x-lbar b.x-lh::after,.x-lbar i::after{content:'';position:absolute;top:5px;bottom:5px;left:50%;width:2px;margin-left:-1px;border-radius:1px;background:rgba(0,0,0,0.45)}",
    ".x-lbar.is-short b.x-lh,.x-lbar.is-short i{width:8px}",
    ".x-lbar--char,.x-lbar--obj{padding-left:16px}",
    ".x-lbar--mus{padding-left:24px !important}",
    ".x-lrow--aud::before{content:none !important}",
    ".x-clip .x-ch{position:absolute;top:0;bottom:0;width:16px;z-index:3;touch-action:none;cursor:ew-resize;background:rgba(255,255,255,0.28)}",
    ".x-clip .x-ch::after{content:'';position:absolute;top:30%;bottom:30%;left:50%;width:3px;margin-left:-1.5px;border-radius:2px;background:#fff}",
    ".x-clip .x-ch-l{left:0;border-radius:8px 0 0 8px}.x-clip .x-ch-r{right:0;border-radius:0 8px 8px 0}",
    ".x-clip.is-sel .x-ch{width:22px;background:#ffd60a}.x-clip.is-sel .x-ch::after{background:#000}",
    ".x-clip.is-thin .x-ch{width:7px}",
    ".x-tlbox{--v86:1}"
  ].join("\n");
  document.head.appendChild(css);

  /* ---------- v86: track headers (the Layers list lives in the timeline) ----------
     Every track row starts with a header that stays at the left edge while the timeline scrolls: its icon, its name
     (the layer on it, or "Ravi +1" when auto-packing put several on one row) and, for characters / objects / effects,
     👁 show/hide and 🔒 lock. Hide and lock are kept on each item (ref.hid / ref.lk), so they survive re-packing, undo,
     drafts and project files. A hidden layer is left out of the preview and the export (render() in index.html); a locked
     one can't be moved, trimmed, deleted or picked on the preview. Only 👁 / 🔒 take taps: the rest of the header lets a
     finger through to the bar under it. */
  var ICON = { clip: "🎬", mus: "🎵", voc: "🎤", sfx: "🔊", char: "👤", obj: "🧸", fx: "✨", text: "🔤" };
  var NAME = { clip: "Video", mus: "Music", voc: "Voices", sfx: "Sounds", char: "Characters", obj: "Objects", fx: "Effects", text: "Text" };
  var LAYER = { char: 1, obj: 1, fx: 1 };
  var box = document.createElement("div"); box.id = "tlicons"; $("tltrack").insertBefore(box, $("tltrack").firstChild);
  var hcss = document.createElement("style");
  hcss.textContent = [
    // v89: the header column is pinned by the browser itself (position:sticky inside the scrolling #tl), so it never moves while the
    // timeline is swiped. It used to be absolute + a translateX(scrollLeft) set from a scroll handler: the compositor scrolls first and
    // the JS caught up a frame later, so on a phone the names / 👁 / 🔒 jumped left and back on every swipe frame.
    "#tlicons{position:-webkit-sticky;position:sticky;left:0;top:auto;display:block;float:none;width:0;height:0;margin:0;padding:0;z-index:7;pointer-events:none;transform:none!important}",
    "#tlicons .x-th{position:absolute;left:0;height:22px;display:flex;align-items:center;gap:2px;box-sizing:border-box;padding:0 2px 0 0;background:#1c1c1e;border-right:1px solid #48484a;border-radius:0 6px 6px 0;pointer-events:none;box-shadow:4px 0 6px rgba(0,0,0,0.35)}",
    "#tlicons .x-th s{position:static;flex:none;width:15px;height:100%;display:flex;align-items:center;justify-content:center;text-decoration:none;font-size:11px;line-height:1;background:none;border-radius:0}",
    "#tlicons .x-th.is-clip s{font-size:13px}",
    "#tlicons .x-thn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 10px/1.2 system-ui,sans-serif;color:#e5e5ea}",
    "#tlicons .x-th:not(.is-lay) .x-thn{color:#aeaeb2}",
    "#tlicons .x-thb{pointer-events:auto;flex:none;width:19px;height:20px;padding:0;border:0;border-radius:5px;background:#2c2c2e;color:#fff;font-size:10px;line-height:20px;text-align:center;cursor:pointer}",
    "#tlicons .x-thb[aria-pressed=true]{background:#ffd60a;color:#000}",
    "#tlicons .x-thv[aria-pressed=true]{background:#636366}",
    "#tlicons .x-th.is-off .x-thn{color:#8e8e93;text-decoration:line-through}",
    // v94: the "+N layers" badge sits where the icon was (keeps the 96 px column and room for the name)
    "#tlicons .x-th.is-multi > s{display:none}",
    "#tlicons .x-thm{width:24px;margin-left:1px;background:#ffd60a;color:#000;font:700 10px/20px system-ui,sans-serif;border-radius:10px}",
    ".x-lbar.is-hid{opacity:0.35;background-image:repeating-linear-gradient(45deg,transparent 0 6px,rgba(0,0,0,0.18) 6px 12px)}",
    ".x-lbar.is-lk{outline:1px dashed rgba(255,214,10,0.9);outline-offset:-1px}",
    ".x-lbar.is-lk b.x-lh,.x-lbar.is-lk i{display:none}"
  ].join("\n");
  document.head.appendChild(hcss);
  function headW() { try { return H().headW(); } catch (e) { return 96; } } // v90: narrower names column (96 / 112 px)
  function rowItems(rw) {
    var out = [];
    Array.prototype.forEach.call(rw.querySelectorAll(".x-lbar"), function (b) { if (b._it && b._it.ref) out.push({ kind: b._it.kind, ref: b._it.ref, name: ((b.querySelector("span") || b).textContent || "").trim() }); });
    return out;
  }
  function rowName(k, its) {
    var ns = its.map(function (x) { return x.name; }).filter(Boolean);
    if (!ns.length) return NAME[k] || "";
    return ns.length > 1 ? ns[0] + " +" + (ns.length - 1) : ns[0];
  }
  var rowsNow = [], isig = "";
  function heads() {
    var tr = $("tltrack"), tl = $("tl"); if (!tr) return;
    if (box.parentNode !== tr) tr.insertBefore(box, tr.firstChild);
    var LR = function (el) { try { return H().lrect(el); } catch (e) { return el.getBoundingClientRect(); } }; // v93: app space (CSS-turned landscape too)
    var R = LR(tr), list = [], cl = $("tlclips"), W = headW();
    if (cl && cl.children.length) { var c0 = LR(cl.children[0]); list.push({ k: "clip", top: Math.round(c0.top - R.top), h: Math.round(c0.height) || 26, its: [] }); }
    Array.prototype.forEach.call(tr.querySelectorAll(".x-lrow[data-k]"), function (rw) {
      var r = LR(rw); if (!r.height) return;
      list.push({ k: rw.getAttribute("data-k"), top: Math.round(r.top - R.top), h: Math.round(r.height), its: rowItems(rw) });
    });
    var sig = W + "|" + list.map(function (x) { return x.k + x.top + "/" + x.h + ":" + x.its.map(function (i) { return i.name + (i.ref.hid ? "h" : "") + (i.ref.lk ? "l" : ""); }).join(","); }).join(";");
    rowsNow = list;
    if (sig !== isig) {
      isig = sig; box.innerHTML = "";
      list.forEach(function (x, n) {
        var d = document.createElement("div"); d.className = "x-th is-" + x.k; d.setAttribute("data-k", x.k); d.setAttribute("data-row", n);
        d.style.top = x.top + "px"; d.style.height = Math.max(18, x.h) + "px"; d.style.width = W + "px";
        var s = document.createElement("s"); s.className = "is-" + x.k; s.textContent = ICON[x.k] || "•"; s.title = (NAME[x.k] || "") + " track"; s.setAttribute("data-k", x.k); s.setAttribute("aria-hidden", "true");
        d.appendChild(s);
        var lay = LAYER[x.k] && x.its.length, nm = rowName(x.k, x.its);
        // v94: several layers on one auto-packed row: a "+N" badge in the icon's place opens the sub-timeline (tlsub.js)
        // listing each of them on its own row; the name then shows only the first layer (the badge carries the "+N").
        if (lay && x.its.length > 1) {
          var mb = document.createElement("button"); mb.type = "button"; mb.className = "x-thb x-thm"; mb.setAttribute("data-th", "sub");
          mb.textContent = "+" + (x.its.length - 1); mb.setAttribute("aria-label", "+" + (x.its.length - 1) + " layers · open the " + x.its.length + " layers on this row");
          mb.title = x.its.length + " layers on this row · tap to open them";
          d.appendChild(mb); d.classList.add("is-multi"); nm = x.its[0].name || nm;
        }
        // the header lets a finger through to the bars under it (a bar that starts under the header can still be dragged);
        // only 👁 and 🔒 take taps. Tap a bar to select its layer.
        var n1 = document.createElement("span"); n1.className = "x-thn"; n1.textContent = nm; d.title = nm;
        d.appendChild(n1); if (lay) d.classList.add("is-lay");
        if (lay) {
          var hid = x.its.every(function (i) { return i.ref.hid; }), lk = x.its.every(function (i) { return i.ref.lk; });
          var v = document.createElement("button"); v.type = "button"; v.className = "x-thb x-thv"; v.setAttribute("data-th", "vis");
          v.textContent = hid ? "🚫" : "👁"; v.setAttribute("aria-pressed", hid ? "true" : "false"); v.setAttribute("aria-label", (hid ? "Show " : "Hide ") + nm); v.title = hid ? "Hidden · tap to show" : "Shown · tap to hide";
          var l = document.createElement("button"); l.type = "button"; l.className = "x-thb x-thl"; l.setAttribute("data-th", "lock");
          l.textContent = lk ? "🔒" : "🔓"; l.setAttribute("aria-pressed", lk ? "true" : "false"); l.setAttribute("aria-label", (lk ? "Unlock " : "Lock ") + nm); l.title = lk ? "Locked · tap to unlock" : "Unlocked · tap to lock";
          d.appendChild(v); d.appendChild(l);
          if (hid) d.classList.add("is-off");
        } else d.setAttribute("aria-label", (NAME[x.k] || "") + " track");
        box.appendChild(d);
      });
    }
    // the "+ Add music" shortcut on an empty music row starts after the header; it rests while the Music tab (with its own + Add Music) is open
    var mp = $("panel-music"), mOn = !!(mp && mp.classList.contains("is-on"));
    Array.prototype.forEach.call(tr.querySelectorAll(".x-addmus"), function (b) { var L = (H().LP || 0) + 4 + "px"; if (b.style.left !== L) b.style.left = L; if (b.hidden !== mOn) b.hidden = mOn; });
  }
  function stop(e) { if (e.target.closest && e.target.closest(".x-th")) e.stopPropagation(); }
  ["pointerdown", "pointerup", "mousedown", "touchstart", "touchend"].forEach(function (ev) { box.addEventListener(ev, stop); });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-th]"), d = e.target.closest(".x-th"); e.stopPropagation();
    if (!b || !d) return; e.preventDefault();
    var x = rowsNow[+d.getAttribute("data-row")]; if (!x || !x.its.length) return;
    if (b.getAttribute("data-th") === "sub") { if (window.MMSub) window.MMSub.open(x); return; } // v94
    var h = H(), act = b.getAttribute("data-th"), nm = rowName(x.k, x.its);
    try { h.editStart(); } catch (er) {}
    if (act === "vis") {
      var hide = !x.its.every(function (i) { return i.ref.hid; });
      x.its.forEach(function (i) { if (hide) i.ref.hid = true; else delete i.ref.hid; });
      say(hide ? "🚫 " + nm + " hidden · it won't show in the video" : "👁 " + nm + " shown");
    } else if (act === "lock") {
      var lock = !x.its.every(function (i) { return i.ref.lk; });
      x.its.forEach(function (i) { if (lock) i.ref.lk = true; else delete i.ref.lk; });
      say(lock ? "🔒 " + nm + " locked" : "🔓 " + nm + " unlocked");
    }
    try { if (window.HSundo && window.HSundo.later) window.HSundo.later(); } catch (er) {}
    try { if (window.HSlayers) window.HSlayers.draw(); h.drawNow(); } catch (er) {}
    isig = ""; heads();
  });
  setInterval(heads, 300);
  // v89: no scroll handler here any more (the header column is CSS sticky)
  window.addEventListener("resize", function () { try { H().layoutTL(); } catch (e) {} isig = ""; });
  window.MMHeads = { refresh: function () { isig = ""; heads(); }, rows: function () { return rowsNow; } };

  /* ---------- clip track: trim handles on both ends ---------- */
  var cdrag = null, eatClick = 0;
  function cap(c) { return c.kind === "image" ? 60 : c.kind === "blank" ? 600 : (+c.dur || c.b); }
  function addHandles() {
    Array.prototype.forEach.call($("tlclips").children, function (b, i) {
      if (b._ch) return; b._ch = 1;
      ["l", "r"].forEach(function (s) {
        var e = document.createElement("b"); e.className = "x-ch x-ch-" + s; e.setAttribute("aria-hidden", "true"); e._side = s;
        e.addEventListener("pointerdown", down); e.addEventListener("pointermove", move); e.addEventListener("pointerup", up); e.addEventListener("pointercancel", up);
        e.addEventListener("click", function (ev) { ev.stopPropagation(); ev.preventDefault(); });
        b.appendChild(e);
      });
    });
  }
  new MutationObserver(addHandles).observe($("tlclips"), { childList: true });
  addHandles();
  function idxOf(el) { var b = el.closest(".x-clip"); return Array.prototype.indexOf.call($("tlclips").children, b); }
  function down(e) {
    var h = H(); if (!h || (e.button != null && e.button > 0)) return;
    var i = idxOf(e.target), c = h.clips()[i]; if (!c || !c.w) return;
    e.preventDefault(); e.stopPropagation();
    var st = h.starts();
    cdrag = { el: e.target, id: e.pointerId, side: e.target._side, c: c, i: i, x: h.lpt(e).x, a0: +c.a, b0: +c.b, g0: h.cgap(c), s0: st[i], e0: st[i] + h.cdur(c), moved: false, E: null };
    try { e.target.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function move(e) {
    var D = cdrag; if (!D || e.pointerId !== D.id) return;
    e.preventDefault(); e.stopPropagation();
    var h = H(), dx = h.lpt(e).x - D.x; if (!D.moved && Math.abs(dx) < 3) return;
    var c = D.c, sp = +c.spd || 1, dt = dx / h.pps();
    if (!D.moved) {
      D.moved = true; h.editStart(); D.E = edges([c]);
      if (D.side === "r" && window.MMR && window.MMR.clipSes) D.ses = window.MMR.clipSes();
      if (h.sel() !== D.i) { h.setSel(D.i); }
    }
    if (D.side === "l") {
      // left edge: start later / earlier, the end stays put (the clip's own empty time in front grows or shrinks)
      var ns = snap(D.s0 + dt, null, D.E), lo = D.s0 - Math.min(D.g0, D.a0 / sp), hi = D.e0 - MINC;
      ns = Math.max(lo, Math.min(hi, ns));
      if (ns <= lo + 1e-6 && D.s0 + dt < lo - 0.05 && !D.warn) { D.warn = 1; say(D.a0 / sp <= D.g0 ? "That's the start of the video" : "No free space before this clip"); }
      var d = ns - D.s0; c.a = r2(Math.max(0, D.a0 + d * sp)); c.gap = r2(Math.max(0, D.g0 + d)); if (c.gap < 0.005) delete c.gap;
    } else {
      var ne = snap(D.e0 + dt, null, D.E), len = Math.max(MINC, ne - D.s0), mx = cap(c);
      if (c.kind !== "video") c.dur = mx;
      c.b = r2(Math.min(mx, c.a + len * sp));
      if (c.a + len * sp > mx + 0.05 && !D.warn) { D.warn = 1; say(c.kind === "video" ? "That's the end of the video" : "Longest length reached"); }
    }
    h.layoutTL(); h.drawNow();
  }
  function up(e) {
    var D = cdrag; if (!D || e.pointerId !== D.id) return;
    cdrag = null; e.stopPropagation();
    var h = H(); if (!D.moved) return;
    eatClick = Date.now();
    try { h.recompute(); } catch (er) {}
    if (D.ses && window.MMR.clipApply) window.MMR.clipApply(D.ses); // clips after it moved: their characters, voices, sounds… follow
    try { if (window.HSlayers) window.HSlayers.draw(); h.layoutTL(); h.seek(Math.min(Math.max(h.S.time, 0), h.S.duration)); h.drawNow(); } catch (er) {}
    var c = D.c; say("Clip " + (D.side === "l" ? "start" : "end") + " trimmed · " + h.cdur(c).toFixed(1) + " s");
  }
  // a tap on a clip right after a trim is not a click on the clip
  $("tlclips").addEventListener("click", function (e) { if (Date.now() - eatClick < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

  window.MMPack = { pack: pack, snap: snap, snapMove: snapMove, edges: edges, icons: heads, heads: heads, ICON: ICON, hot: null, MIN: MINC };
})();
