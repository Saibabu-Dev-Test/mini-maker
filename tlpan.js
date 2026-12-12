/* v99 · smooth finger scrolling while the app is CSS-turned (window.MMPan)
   Owner report 2026-12-12 (Realme RMX5116, phone upright, app turned to landscape by CSS since v93/v96/v97):
   "the timeline does not move easily, it must move smoothly".
   Root cause: while the app is turned with a CSS transform (body.x-rot) the browser still reads the finger in SCREEN
   axes: `touch-action: pan-x` / `pan-y` and the native scrolling of every overflow box (timeline, its rows, the right
   column, the tools line, tab bars, sheets) are decided on the screen, so a swipe along the timeline (a physical up / down
   swipe) was either refused, sent to the wrong box, or fought with the bars' own drags. Headless check on v97: four
   swipes over the timeline at 412x915 moved it 0 px in every direction.
   Fix: while body.x-rot, this file scrolls every overflow box inside the app ITSELF in the app's own axes:
   - one finger; the axis is locked after a small move (like the browser does), the box is the innermost one that can
     scroll on that axis (one with room in the swipe's direction first), honouring the elements' own touch-action
     (read as app axes, which is what it was written for: `none` = no scroll, `pan-x` = sideways only …);
   - the box follows the finger 1:1 (scrollLeft / scrollTop written once per animation frame), then glides on with
     momentum (velocity from the last 100 ms, exponential slow-down, stops at the ends or on the next touch);
   - the native (screen-axis) scroll is held off with preventDefault on touchmove (only while turned, listener added only
     then), so pointer events keep flowing to the app's own drags (playhead / ruler, bars, trims, preview, pop-up bar);
   - a tap that moved a little (≤ 20 px, no scroll) still clicks.
   Not turned (phone really landscape, desktop): nothing changes, the browser scrolls natively (and mouse / wheel too).
   MMPan.surface / MMPan.moved: shared rule for timeline bars (index.html): a finger on a bar that is NOT selected is part
   of the timeline surface (a swipe scrolls, a tap selects), only a selected bar is dragged; the trim handles at its
   ends still trim any bar. */
(function () {
  "use strict";
  var SLOP = 8, TAP = 20, WOB = 14;
  var on = false, g = null, fl = null, raf = 0, pend = null;
  /* v99: also every turned box OUTSIDE .x-app (index.html v98 turns the Pro studio .mm-st and the full-screen sheets the
     same way: rotate(90deg) translateY(-100%) from the top left), so their sliders and scrolling follow the finger too.
     A page inside a turned frame (the 3D Studio, studio/index.html) sets window.MMPanCfg = { rot: fn } before loading this
     file: there the browser already gives the touches in the frame's own (turned) space, so only the scroll / slider axis
     rule is needed, not the point mapping. */
  var CFG = window.MMPanCfg || null;
  var TURN = ".x-app, .mm-st, .x-drfs, .x-rdy, .x-npd, .x-scsheet, .x-scdlg, #mmpay";
  function rot() { if (CFG) { try { return !!CFG.rot(); } catch (e) { return false; } } return document.body.classList.contains("x-rot"); }
  function rootOf(t) { if (!t || t.nodeType !== 1) return null; return CFG ? document.documentElement : (t.closest ? t.closest(TURN) : null); }
  // a touch / pointer point in the app's own space (same rule as HS.lpt: rotate(90deg) translateY(-100%))
  function ap(t) { return rot() && !CFG ? { x: t.clientY, y: window.innerWidth - t.clientX } : { x: t.clientX, y: t.clientY }; }
  function cs(el) { return window.getComputedStyle(el); }
  function scrollsX(el, st) { var o = st.overflowX; return (o === "auto" || o === "scroll") && el.scrollWidth > el.clientWidth + 1; }
  function scrollsY(el, st) { var o = st.overflowY; return (o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight + 1; }
  function ta(v) {
    if (!v || v === "auto" || v === "manipulation") return { x: true, y: true };
    if (v === "none") return { x: false, y: false };
    return { x: /pan-x|pan-left|pan-right/.test(v), y: /pan-y|pan-up|pan-down/.test(v) };
  }
  /* the boxes a finger at `el` may scroll, innermost first, per axis. touch-action of the elements between the finger and
     a box limits that box (as the browser does); a box's own limits stop at the box. */
  function chain(el) {
    var A = rootOf(el), ax = { x: true, y: true }, out = { x: [], y: [] };
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var st = cs(e), t = isRange(e) ? { x: false, y: true } : ta(st.touchAction); // a slider: sideways = its value (below), up / down = scroll
      if (!t.x && !t.y) return { x: [], y: [] }; // touch-action: none = the element does its own drag (bar, trim, playhead …)
      ax.x = ax.x && t.x; ax.y = ax.y && t.y;
      var sx = scrollsX(e, st), sy = scrollsY(e, st);
      if (sx && ax.x) out.x.push(e);
      if (sy && ax.y) out.y.push(e);
      if (sx || sy) ax = { x: true, y: true }; // past a scrolling box the limits below it no longer apply
      if (e === A) break;
    }
    return out;
  }
  function room(e, axis, d) { // d = content move (finger delta); scroll goes the other way
    if (axis === "x") return d < 0 ? e.scrollLeft < e.scrollWidth - e.clientWidth - 1 : e.scrollLeft > 0;
    return d < 0 ? e.scrollTop < e.scrollHeight - e.clientHeight - 1 : e.scrollTop > 0;
  }
  function pick(list, axis, d) { for (var i = 0; i < list.length; i++) if (room(list[i], axis, d)) return list[i]; return list[0] || null; }
  function apply(el, axis, d) { // move the content by d px; returns what was really moved
    if (axis === "x") { var a = el.scrollLeft; el.scrollLeft = a - d; return a - el.scrollLeft; }
    var b = el.scrollTop; el.scrollTop = b - d; return b - el.scrollTop;
  }
  function flush() { raf = 0; if (!pend) return; var p = pend; pend = null; if (p.d) apply(p.el, p.axis, p.d); }
  function queue(el, axis, d) {
    if (pend && pend.el === el && pend.axis === axis) pend.d += d; else { if (pend) apply(pend.el, pend.axis, pend.d); pend = { el: el, axis: axis, d: d }; }
    if (!raf) raf = requestAnimationFrame(flush);
  }
  // v99: a scroll-snap box snaps every scrollLeft / scrollTop write back to the nearest snap point (the 3D Studio's tab bar
  // did not move at all while turned), so snapping is held off while the finger / glide moves it and given back after
  var held = null;
  function hold(el) { if (held === el) return; release(); held = el; el._mmSnap = el.style.scrollSnapType; el.style.scrollSnapType = "none"; }
  function release() { var el = held; held = null; if (el) el.style.scrollSnapType = el._mmSnap || ""; }
  function stopFling() { if (fl) { cancelAnimationFrame(fl.raf); fl = null; } release(); }
  function fling(el, axis, v) { // v = content speed px/ms
    stopFling(); if (Math.abs(v) < 0.08) return;
    hold(el);
    var f = fl = { el: el, axis: axis, v: Math.max(-6, Math.min(6, v)), t: performance.now(), raf: 0 };
    function step(now) {
      if (fl !== f) return;
      var dt = Math.min(40, now - f.t); f.t = now;
      var moved = apply(f.el, f.axis, f.v * dt);
      f.v *= Math.exp(-dt / 325); // ~ the phone's own fling: slows to a stop in about a second
      if (Math.abs(f.v) < 0.02 || Math.abs(moved) < 0.01 && Math.abs(f.v * dt) >= 0.5) { fl = null; release(); return; }
      f.raf = requestAnimationFrame(step);
    }
    f.raf = requestAnimationFrame(step);
  }
  function inApp(t) { return !!rootOf(t); }
  function isRange(e) { return e.tagName === "INPUT" && e.type === "range" && e.id !== "scrub"; }
  function skip(t) { return !!(t.closest && t.closest("canvas,#ruler,.x-ruler,.mmr-gpop,#scrub")); }

  function start(e) {
    var wasFling = !!fl; stopFling();
    if (e.touches.length !== 1) { g = null; return; }
    var t = e.touches[0], tg = e.target;
    if (!inApp(tg)) { g = null; return; }
    var p = ap(t);
    g = { x: p.x, y: p.y, sx: t.clientX, sy: t.clientY, t: performance.now(), el: tg, axis: null, box: null, m: 0, smp: [], none: skip(tg), stopFling: wasFling, clicked: false, scrolled: 0 };
  }
  function move(e) {
    if (!g) return;
    if (e.touches.length !== 1) { g = null; return; } // two fingers = pinch (timeline zoom has its own handler)
    var t = e.touches[0], p = ap(t), dx = p.x - g.x, dy = p.y - g.y;
    g.m = Math.max(g.m, Math.abs(t.clientX - g.sx), Math.abs(t.clientY - g.sy));
    // the screen-axis native scroll must never start while turned (it went the wrong way or not at all)
    if (e.cancelable && g.m > 2) e.preventDefault();
    if (g.none) return;
    if (!g.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
      var axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y", c = chain(g.el), d = axis === "x" ? dx : dy;
      var box = pick(c[axis], axis, d);
      if (!box) { g.none = true; return; } // nothing to scroll that way (or the element does its own drag)
      g.axis = axis; g.box = box; hold(box);
      g.lx = g.x; g.ly = g.y; // move from the first touch point: no lost pixels
    }
    var dd = g.axis === "x" ? p.x - g.lx : p.y - g.ly; g.lx = p.x; g.ly = p.y;
    if (dd) { queue(g.box, g.axis, dd); g.scrolled += Math.abs(dd); }
    var now = performance.now(); g.smp.push([now, dd]); while (g.smp.length > 2 && now - g.smp[1][0] > 150) g.smp.shift();
  }
  function end(e) {
    var s = g; g = null; if (!s) return;
    if (e.touches && e.touches.length) return;
    if (s.axis && s.box) {
      flush();
      // speed of the last ~100 ms of the swipe (from the sample before that window, so sparse events still count);
      // a finger that stopped before lifting gives no glide
      var now = performance.now(), L = s.smp, v = 0;
      if (L.length >= 2 && now - L[L.length - 1][0] < 120) {
        var n = L.length - 1, lt = L[n][0], j = n, sum = 0;
        while (j > 1 && lt - L[j - 1][0] <= 100) j--;            // samples j..n = the last ~100 ms
        for (var k = j; k <= n; k++) sum += L[k][1];              // sample k moved L[k][1] px since sample k-1
        v = sum / Math.max(8, lt - L[j - 1][0]);
      }
      window.__mmPanV = v;
      last = { at: Date.now(), px: s.scrolled };
      if (!(s.m <= WOB && performance.now() - s.t < 450)) { fling(s.box, s.axis, v); if (!fl) release(); return; }
      release();
      // a short wobble of a tapping finger that just passed the scroll threshold: still a tap (below)
    }
    // a tap that wobbled a little: the browser may not send its click (the move was held off above), so send it here
    if (s.stopFling || s.m <= 2 || s.m > TAP || performance.now() - s.t > 1000) return;
    var el = s.el; if (!el || !el.isConnected) return;
    if (el.closest && el.closest("input,select,textarea,canvas,.x-lbar,.x-clip,#ruler,.x-ruler,.mms-bar")) return; // these run on pointer events
    if (el.closest && el.closest("#tlwin")) return; // the timeline's own tap watch (tlsync.js v88) sends it there
    tap = s;
    setTimeout(function () {
      if (tap !== s) return; tap = null; if (s.clicked) return;
      try { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, clientX: s.sx, clientY: s.sy, screenX: s.sx, screenY: s.sy })); } catch (er) {}
    }, 60);
  }
  var tap = null, last = null;

  /* sliders while turned: a native range reads the finger on the SCREEN axis, so in the turned app a drag along a slider
     moved it the wrong way / a few steps only (headless v97: 20 % → 80 % along the Size slider gave 100 → 61 with one
     input event). While turned, the finger sets the value along the slider's own (app) axis. #scrub has its own (v96). */
  var rg = null;
  function rangeVal(r, e) {
    var R = !CFG && window.HS && window.HS.lrect ? window.HS.lrect(r) : r.getBoundingClientRect(), p = ap(e);
    var mn = +r.min || 0, mx = r.max === "" ? 100 : +r.max, st = r.step === "any" ? 0 : (+r.step || 1), th = 22;
    var f = Math.max(0, Math.min(1, (p.x - R.left - th / 2) / Math.max(1, R.width - th))), v = mn + f * (mx - mn);
    if (st) v = mn + Math.round((v - mn) / st) * st;
    v = Math.max(mn, Math.min(mx, v));
    return st && st < 1 ? +v.toFixed(Math.min(6, String(st).split(".")[1] ? String(st).split(".")[1].length : 0)) : v;
  }
  function setRange(r, e, fin) {
    var v = String(rangeVal(r, e));
    r._mmv = v;
    if (r.value !== v) { r.value = v; r.dispatchEvent(new Event("input", { bubbles: true })); }
    if (fin) r.dispatchEvent(new Event("change", { bubbles: true }));
  }
  // like a slider in a scrolling page: a sideways move drags it, an up / down move scrolls (left to the pan above), a tap jumps
  function rDown(e) {
    var r = e.target; if (!r || !isRange(r) || r.disabled || !inApp(r)) return;
    if (e.button != null && e.button > 0) return;
    e.preventDefault(); var p = ap(e); rg = { r: r, id: e.pointerId, x: p.x, y: p.y, act: false, off: false }; r._mmv = r.value;
    if (e.pointerType !== "touch") { rg.act = true; try { r.setPointerCapture(e.pointerId); } catch (er) {} setRange(r, e); }
  }
  function rMove(e) {
    if (!rg || e.pointerId !== rg.id || rg.off) return;
    if (!rg.act) {
      var p = ap(e), dx = Math.abs(p.x - rg.x), dy = Math.abs(p.y - rg.y);
      if (dy > 6 && dy > dx) { rg.off = true; return; }   // the column scrolls instead
      if (dx < 6) return;
      rg.act = true; try { rg.r.setPointerCapture(e.pointerId); } catch (er) {}
    }
    e.preventDefault(); setRange(rg.r, e);
  }
  function rUp(e) {
    if (!rg || e.pointerId !== rg.id) return; var q = rg; rg = null;
    if (q.off || e.type === "pointercancel") return;
    var p = ap(e); if (q.act || (Math.abs(p.x - q.x) < 8 && Math.abs(p.y - q.y) < 8)) setRange(q.r, e, true);
  }
  // the browser's own slider still jumps to where the finger landed (read on the screen axis): undo that, only this file moves
  // sliders while turned (its own events are not trusted, the browser's are)
  function rNative(e) {
    var t = e.target; if (!e.isTrusted || !t || !isRange(t) || t._mmv == null || !inApp(t)) return;
    if (t.value !== t._mmv) t.value = t._mmv;
    e.stopImmediatePropagation();
  }
  function rTouch(e) { var t = e.target; if (t && isRange(t) && e.cancelable) e.preventDefault(); } // no native slider move on top (pointer events still come)
  function onTS(e) { start(e); }
  function onTM(e) { move(e); }
  function onTE(e) { end(e); }
  function onClick() { if (tap) tap.clicked = true; }
  function sync() {
    var want = rot(), A = document; if (want === on) return;
    on = want;
    var f = on ? "addEventListener" : "removeEventListener";
    A[f]("touchstart", onTS, { capture: true, passive: true });
    A[f]("touchmove", onTM, { capture: true, passive: false });
    A[f]("touchend", onTE, { capture: true, passive: true });
    A[f]("touchcancel", onTE, { capture: true, passive: true });
    A[f]("click", onClick, true);
    A[f]("pointerdown", rDown, true); A[f]("pointermove", rMove, true); A[f]("pointerup", rUp, true); A[f]("pointercancel", rUp, true);
    A[f]("touchstart", rTouch, { capture: true, passive: false });
    A[f]("input", rNative, true); A[f]("change", rNative, true);
    document.documentElement.classList.toggle("mm-jspan", on);
    if (!on) { g = null; rg = null; stopFling(); }
  }
  function init() {
    // v99: while turned no slider may start the browser's own gesture (a turned frame read it as a scroll and cancelled the
    // drag after a few px); this file moves them (rDown / rMove). Smooth scroll-behavior would swallow the 1:1 finger writes.
    try { var stl = document.createElement("style"); stl.textContent = "html.mm-jspan input[type=range]{touch-action:none}html.mm-jspan *{scroll-behavior:auto!important}"; (document.head || document.documentElement).appendChild(stl); } catch (e) {}
    sync();
    try { new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
    window.addEventListener("resize", sync);
    if (CFG) setInterval(sync, 500); // the frame is turned by its parent page
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  window.MMPan = {
    on: function () { return on; },
    // timeline bars: a real finger on a bar that is not selected (and not in ☑ Select mode) = timeline surface
    surface: function (e, selected) {
      if (selected || !e || !e.isTrusted || e.pointerType !== "touch") return false;
      if (e.target && (e.target.tagName === "I" || e.target.tagName === "B" || (e.target.closest && e.target.closest(".x-vmute,.x-mmute")))) return false; // trim handles / mute keep working on any bar
      if (window.MMR && window.MMR.selOn && window.MMR.selOn()) return false;
      return true;
    },
    moved: function (e, g0) { return Math.abs(e.clientX - g0.x) > 10 || Math.abs(e.clientY - g0.y) > 10; },
    flinging: function () { return !!fl; },
    stop: stopFling,
    last: function () { return last; }
  };
})();
