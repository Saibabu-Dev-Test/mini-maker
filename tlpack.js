/* Mini Maker v85 · Timeline lanes, track icons and trim handles for the main editor.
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
    "#tlicons{position:absolute;left:0;top:0;width:0;height:0;z-index:6;pointer-events:none}",
    "#tlicons s{position:absolute;left:0;width:14px;height:20px;display:flex;align-items:center;justify-content:center;text-decoration:none;font-size:10px;line-height:1;background:rgba(28,28,30,0.88);border-radius:0 6px 6px 0}",
    "#tlicons s.is-clip{height:26px;font-size:12px;width:16px}"
  ].join("\n");
  document.head.appendChild(css);

  /* ---------- track icons ---------- */
  var ICON = { clip: "🎬", mus: "🎵", voc: "🎤", sfx: "🔊", char: "👤", obj: "🧸", fx: "✨", text: "🔤" };
  var NAME = { clip: "Video track", mus: "Music track", voc: "Voice track", sfx: "Sound effects track", char: "Characters track", obj: "Objects track", fx: "Effects track", text: "Text track" };
  var box = document.createElement("div"); box.id = "tlicons"; box.setAttribute("aria-hidden", "true"); $("tltrack").appendChild(box);
  var isig = "";
  function icons() {
    var tr = $("tltrack"), tl = $("tl"); if (!tr) return;
    if (box.parentNode !== tr) tr.appendChild(box);
    var R = tr.getBoundingClientRect(), list = [], cl = $("tlclips");
    if (cl && cl.children.length) { var c0 = cl.children[0].getBoundingClientRect(); list.push(["clip", Math.round(c0.top - R.top + c0.height / 2 - 13)]); }
    Array.prototype.forEach.call(tr.querySelectorAll(".x-lrow[data-k]"), function (rw) { var r = rw.getBoundingClientRect(); if (r.height) list.push([rw.getAttribute("data-k"), Math.round(r.top - R.top + 1)]); });
    var k = JSON.stringify(list);
    if (k !== isig) {
      isig = k; box.innerHTML = "";
      list.forEach(function (x) { var s = document.createElement("s"); s.className = "is-" + x[0]; s.style.top = x[1] + "px"; s.textContent = ICON[x[0]] || "•"; s.title = NAME[x[0]] || ""; s.setAttribute("data-k", x[0]); box.appendChild(s); });
    }
    box.style.transform = "translateX(" + (tl ? tl.scrollLeft : 0) + "px)";
  }
  setInterval(icons, 300);
  if ($("tl")) $("tl").addEventListener("scroll", function () { box.style.transform = "translateX(" + $("tl").scrollLeft + "px)"; }, { passive: true });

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

  window.MMPack = { pack: pack, snap: snap, snapMove: snapMove, edges: edges, icons: icons, ICON: ICON, hot: null, MIN: MINC };
})();
