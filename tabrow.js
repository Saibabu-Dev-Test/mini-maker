/* v90 (owner request 2026-12-12, Realme RMX5116, Telugu: "all tabs names size chinnaga pettu and slide cheste slide
   ayyela undali right to left"): every tab / option row is ONE line with small names and slides sideways by finger.
   Rows: the main tab row (.x-tabs), the top bar (.x-bar), the Home chips (#home), the + Add Video / Blank Scene / Character /
   Object row (.x-addrow), the timeline toolbar (.x-tlbar) and the timeline sync bar (#mmrbar). Each row gets the class mm-srow: no wrapping, overflow-x auto, touch-action pan-x
   (a sideways swipe scrolls the row only; the page is already locked sideways since v88), overscroll contained,
   hidden scrollbar, momentum. The selected tab is scrolled into view. A tap whose finger wobbles enough for the
   browser to start a row scroll (pointercancel, no click) still presses the button under the first touch point
   (same rule as the v88 timeline tap watch: one finger, < 1 s, moved <= 20 px, row scrolled <= 20 px).
   Also: smaller timeline track headers (names 10 px, column 96 px under 600 px wide; index.html headW()). */
(function () {
  "use strict";
  var ROWS = [".x-tabs", ".x-bar", "#home", ".x-tlbar", "#mmrbar", ".x-addrow"];
  var css = [
    ".mm-srow{display:flex!important;flex-wrap:nowrap!important;align-items:center;gap:4px!important;overflow-x:auto!important;overflow-y:hidden!important;",
    "-webkit-overflow-scrolling:touch;touch-action:pan-x;overscroll-behavior-x:contain;scrollbar-width:none;max-width:100%;min-width:0;flex-shrink:0!important;scroll-padding:0 12px}",
    ".mm-srow::-webkit-scrollbar{display:none}",
    ".mm-srow>*{flex:none!important}",
    ".mm-srow .x-btn,.mm-srow .x-tab,.mm-srow label.x-btn{font-size:12px!important;line-height:1.15!important;min-height:34px!important;height:34px;padding:0 10px!important;white-space:nowrap!important;border-radius:10px!important;min-width:0!important;width:auto}",
    ".mm-srow .x-btn--icon{min-width:34px!important;width:34px;padding:0!important;font-size:16px!important}",
    ".mm-srow .x-time,.mm-srow .x-pill{white-space:nowrap;font-size:12px!important}",
    ".mm-srow h1.x-pill{font-size:13px!important;padding:0 10px!important;min-height:34px;height:34px}",
    ".mm-srow{padding-top:3px;padding-bottom:3px;padding-left:2px;padding-right:2px}",   /* pressed / focus rings are not cut off */
    ".mm-srow .x-sp{flex:1 1 0px!important;min-width:0}",
    ".x-tabs.mm-srow{gap:5px!important;padding:5px 3px}",           /* room for the selected tab's ring */
    ".x-tabs.mm-srow .x-tab{scroll-snap-align:start}",
    ".x-tabs.mm-srow .x-tab[aria-selected=true]{box-shadow:0 0 0 2px #111,0 0 0 3px #fff}",
    ".x-bar.mm-srow{justify-content:flex-start!important}",
    ".x-bar.mm-srow>h1{margin-right:auto!important}",
    "#mmrbar.mm-srow .mmr-n{font-size:11px!important}"
  ].join("");
  var st = document.createElement("style"); st.id = "mm-srow-css"; st.textContent = css; document.head.appendChild(st);

  var TAPMOVE = 20, lastTap = null;
  function pt(e) { var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]); return t ? { x: t.clientX, y: t.clientY } : null; }
  function hitBtn(el, row) { var b = el && el.closest ? el.closest("button,label,a,[role=tab]") : null; return b && row.contains(b) ? b : null; }

  function wire(row) {
    if (row._mmsrow) return; row._mmsrow = true; row.classList.add("mm-srow");
    var g = null;
    row.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { g = null; return; }
      var p = pt(e); if (!p) return;
      g = { x: p.x, y: p.y, t: Date.now(), m: 0, sl: row.scrollLeft, el: e.target, cancel: false, clicked: false };
    }, { capture: true, passive: true });
    row.addEventListener("touchmove", function (e) {
      if (!g) return; if (e.touches.length !== 1) { g = null; return; }
      var p = pt(e); if (p) g.m = Math.max(g.m, Math.abs(p.x - g.x), Math.abs(p.y - g.y));
    }, { capture: true, passive: true });
    row.addEventListener("pointercancel", function (e) { if (g && e.pointerType === "touch") g.cancel = true; }, true);
    row.addEventListener("click", function () { if (g) g.clicked = true; }, true);
    row.addEventListener("touchcancel", function () { g = null; }, { capture: true, passive: true });
    row.addEventListener("touchend", function (e) {
      var s = g; g = null;
      if (!s || e.touches.length) return;
      var p = pt(e); if (p) s.m = Math.max(s.m, Math.abs(p.x - s.x), Math.abs(p.y - s.y));
      if (s.m > TAPMOVE || Date.now() - s.t > 1000 || Math.abs(row.scrollLeft - s.sl) > TAPMOVE) return;
      if (!s.cancel) return; // the browser's own click comes
      var b = hitBtn(s.el, row); if (!b || b.disabled) return;
      if (b.closest("input,select,textarea")) return;
      g = s; // so a late real click is still seen
      setTimeout(function () {
        if (s.clicked) { if (g === s) g = null; return; }
        if (g === s) g = null;
        if (!b.isConnected) { b = hitBtn(document.elementFromPoint(s.x, s.y), row); if (!b) return; }
        lastTap = { x: s.x, y: s.y, id: b.id || b.textContent.trim(), at: Date.now() };
        try { b.click(); } catch (er) {}
      }, 30);
    }, { capture: true, passive: true });
  }

  /* keep the selected tab in view, without moving the page (only the row's own scrollLeft changes) */
  function showSel(row, el, smooth) {
    if (!row || !el || !el.offsetParent) return;
    var r = row.getBoundingClientRect(), b = el.getBoundingClientRect(), pad = 12, to = null;
    if (b.left < r.left + pad) to = row.scrollLeft + (b.left - r.left) - pad;
    else if (b.right > r.right - pad) to = row.scrollLeft + (b.right - r.right) + pad;
    if (to === null) return;
    to = Math.max(0, Math.min(row.scrollWidth - row.clientWidth, to));
    try { row.scrollTo({ left: to, behavior: smooth ? "smooth" : "auto" }); } catch (e) { row.scrollLeft = to; }
  }
  function selTab() { var t = document.querySelector('.x-tabs .x-tab[aria-selected="true"]'); return t; }

  function init() {
    ROWS.forEach(function (q) { Array.prototype.forEach.call(document.querySelectorAll(q), wire); });
    var tabs = document.querySelector(".x-tabs");
    if (tabs && !tabs._mmobs) {
      tabs._mmobs = true;
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) if (ms[i].attributeName === "aria-selected" && ms[i].target.getAttribute("aria-selected") === "true") { var t = ms[i].target; requestAnimationFrame(function () { showSel(tabs, t, true); }); break; }
      }).observe(tabs, { subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
      requestAnimationFrame(function () { showSel(tabs, selTab(), false); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  /* rows built later (tlsync.js adds #mmrbar) */
  var n = 0, iv = setInterval(function () { init(); if (++n > 20) clearInterval(iv); }, 500);
  window.addEventListener("resize", function () { showSel(document.querySelector(".x-tabs"), selTab(), false); });

  window.MMSRow = { rows: function () { return Array.prototype.slice.call(document.querySelectorAll(".mm-srow")); }, tapFix: function () { return lastTap; }, show: function () { showSel(document.querySelector(".x-tabs"), selTab(), false); } };
})();
