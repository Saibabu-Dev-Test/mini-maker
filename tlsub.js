/* Mini Maker v94 · Sub-timeline for a shared row (owner request 2026-12-12, Telugu).
   When auto-packing (tlpack.js) puts several layers on one timeline row, its header shows a "+N" badge. Tapping the badge
   opens this sheet: every layer of that row gets its own sub-row with its icon, its name, 👁 show/hide, 🔒 lock, 🗑 delete
   and its bar on the same time scale (px per second) as the main timeline.
   - Same rules as the main timeline: a tap / drag / trim on a sub-row bar is handed to that layer's own bar in the main
     timeline (index.html wire(): select, move with snapping + linked items via tlsync.js MMR, left / right trim, lock),
     so nothing here has its own copy of those rules. 🗑 picks the layer and presses the timeline's Delete (lock check,
     one undo step). 👁 / 🔒 work on that one layer only (the row header's 👁 / 🔒 work on the whole row).
   - Closes with ✕ Close, a tap outside the sheet, or Esc. Lives inside .x-app, so it turns with the v93 CSS-rotated
     landscape; all points go through HS.lpt / HS.lrect (app space). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function H() { return window.HS; }
  if (!$("tltrack") || !H()) return;
  function say(m) { try { H().toast(m); } catch (e) {} }
  var ICON = { char: "👤", obj: "🧸", fx: "✨" };
  var ROWH = 30, PAD = 6;
  function HW() { var a = app(), w = a ? H().lrect(a).width : innerWidth; return w < 600 ? 150 : 176; }
  function app() { return document.querySelector(".x-app") || document.body; }

  var css = document.createElement("style"); css.id = "mm-v94";
  css.textContent = [
    ".mms-bg{position:fixed;left:0;top:0;right:0;bottom:0;z-index:950;background:rgba(0,0,0,.45)}",
    ".mms{position:fixed;left:0;right:0;bottom:0;z-index:951;display:flex;flex-direction:column;max-height:62%;background:#1c1c1e;border-radius:14px 14px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.6);padding:6px 0 8px;color:#fff;font:12px system-ui,sans-serif}",
    ".mms[hidden],.mms-bg[hidden]{display:none!important}",
    ".mms-hd{display:flex;align-items:center;gap:6px;padding:0 8px 6px;flex:none}",
    ".mms-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:12px}",
    ".mms-win{position:relative;overflow:auto;flex:1;min-height:0;overscroll-behavior:contain;touch-action:pan-x pan-y;scrollbar-width:none}",
    ".mms-win::-webkit-scrollbar{display:none}",
    ".mms-tr{position:relative}",
    ".mms-row{position:relative;height:" + ROWH + "px;border-bottom:1px solid #2c2c2e}",
    ".mms-row.is-sel{background:rgba(255,214,10,.12)}",
    ".mms-h{position:-webkit-sticky;position:sticky;left:0;z-index:3;height:100%;display:flex;align-items:center;gap:3px;padding:0 4px;box-sizing:border-box;background:#1c1c1e;border-right:1px solid #48484a;box-shadow:4px 0 6px rgba(0,0,0,.35)}",
    ".mms-h s{flex:none;width:16px;text-align:center;text-decoration:none;font-size:12px}",
    ".mms-n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:11px;color:#e5e5ea}",
    ".mms-row.is-sel .mms-n{color:#ffd60a}",
    ".mms-row.is-off .mms-n{color:#8e8e93;text-decoration:line-through}",
    ".mms-b{flex:none;width:26px;height:26px;padding:0;border:0;border-radius:6px;background:#2c2c2e;color:#fff;font-size:12px;line-height:26px;text-align:center;cursor:pointer}",
    ".mms-b[aria-pressed=true]{background:#ffd60a;color:#000}",
    ".mms-b.mms-v[aria-pressed=true]{background:#636366;color:#fff}",
    ".mms-bar{position:absolute;top:4px;height:22px;box-sizing:border-box;display:flex;align-items:center;padding:0 16px;border-radius:6px;color:#000;font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab;min-width:8px}",
    ".mms-bar.k-char{background:#ffe1c4}.mms-bar.k-obj{background:#cfe6ff}.mms-bar.k-fx{background:#e6d4ff}",
    ".mms-bar.is-sel{box-shadow:0 0 0 2px #ffd60a;touch-action:none}",
    ".mms-bar.is-hid{opacity:.35;background-image:repeating-linear-gradient(45deg,transparent 0 6px,rgba(0,0,0,.18) 6px 12px)}",
    ".mms-bar.is-lk{outline:1px dashed rgba(255,214,10,.9);outline-offset:-1px}",
    ".mms-bar.is-lk b,.mms-bar.is-lk i{display:none}",
    ".mms-bar span{overflow:hidden;text-overflow:ellipsis;pointer-events:none}",
    ".mms-bar b,.mms-bar i{position:absolute;top:0;bottom:0;width:14px;background:rgba(0,0,0,.22);touch-action:none;cursor:ew-resize}",
    ".mms-bar b{left:0}.mms-bar i{right:0}",
    ".mms-bar.is-short b,.mms-bar.is-short i{width:8px}",
    ".mms-ph{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#ff453a;z-index:2;pointer-events:none}"
  ].join("\n");
  document.head.appendChild(css);

  var bg = document.createElement("div"); bg.className = "mms-bg"; bg.id = "mmsubbg"; bg.hidden = true;
  var sh = document.createElement("div"); sh.className = "mms"; sh.id = "mmsub"; sh.hidden = true;
  sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Layers on this row");
  sh.innerHTML = '<div class="mms-hd"><span class="mms-t" id="mmsubt"></span><button type="button" class="x-btn x-btn--small" id="mmsubx">✕ Close</button></div>' +
    '<div class="mms-win" id="mmsubw"><div class="mms-tr" id="mmsubtr"></div></div>';
  function mount() { var a = app(); if (bg.parentNode !== a) { a.appendChild(bg); a.appendChild(sh); } }
  mount();
  var win = sh.querySelector("#mmsubw"), tr = sh.querySelector("#mmsubtr");

  var list = null, rowK = "char", sig = "", fw = null, syncing = 0;
  function kindOf(it) { return it.kind === "char" ? "char" : /^pro_/.test(it.ref.type || "") ? "fx" : "obj"; }
  function alive(it) { return (it.kind === "char" ? window.chars : window.objs || []).indexOf(it.ref) >= 0; }
  function mainBar(ref) {
    var bs = $("tllayers").querySelectorAll(".x-lbar");
    for (var i = 0; i < bs.length; i++) if (bs[i]._it && bs[i]._it.ref === ref) return bs[i];
    return null;
  }
  function nameOf(it) {
    var b = mainBar(it.ref), s = b && b.querySelector("span");
    return ((s && s.textContent) || it.name || (it.kind === "char" ? "Person" : "Object")).trim();
  }
  function selRef() { try { var c = window.HSlayers && window.HSlayers.sel(); return c ? c.ref : null; } catch (e) { return null; } }
  function trackW() {
    var h = H(), m = h.S.duration || 0;
    list.forEach(function (it) { m = Math.max(m, +it.ref.b || 0); });
    return HW() + PAD + (m + 2) * h.pps() + 40;
  }

  function render() {
    if (!list) return;
    list = list.filter(alive);
    if (!list.length) { close(); return; }
    var h = H(), pps = h.pps(), sr = selRef(), W = HW();
    var s = W + "|" + pps + "|" + (h.S.duration || 0) + "|" + (sr ? list.map(function (x) { return x.ref === sr ? 1 : 0; }).join("") : "") + "|" +
      list.map(function (it) { var r = it.ref; return [r.a, r.b, r.hid ? 1 : 0, r.lk ? 1 : 0, nameOf(it)].join(","); }).join(";");
    if (s === sig) return; sig = s;
    $("mmsubt").textContent = (ICON[rowK] || "") + " " + nameOf(list[0]) + (list.length > 1 ? " +" + (list.length - 1) : "") + " · " + list.length + " layers";
    tr.innerHTML = ""; tr.style.width = trackW() + "px";
    var ph = document.createElement("i"); ph.className = "mms-ph"; tr.appendChild(ph);
    list.forEach(function (it, n) {
      var r = it.ref, k = kindOf(it), nm = nameOf(it), on = sr === r;
      var row = document.createElement("div"); row.className = "mms-row" + (on ? " is-sel" : "") + (r.hid ? " is-off" : ""); row.setAttribute("data-i", n);
      var hd = document.createElement("div"); hd.className = "mms-h"; hd.style.width = W + "px";
      hd.innerHTML = '<s aria-hidden="true"></s><span class="mms-n"></span>' +
        '<button type="button" class="mms-b mms-v" data-a="vis"></button><button type="button" class="mms-b mms-l" data-a="lock"></button><button type="button" class="mms-b mms-d" data-a="del">🗑</button>';
      hd.querySelector("s").textContent = ICON[k] || "•";
      hd.querySelector(".mms-n").textContent = nm; hd.title = nm;
      var v = hd.querySelector(".mms-v"), l = hd.querySelector(".mms-l"), d = hd.querySelector(".mms-d");
      v.textContent = r.hid ? "🚫" : "👁"; v.setAttribute("aria-pressed", r.hid ? "true" : "false"); v.setAttribute("aria-label", (r.hid ? "Show " : "Hide ") + nm);
      l.textContent = r.lk ? "🔒" : "🔓"; l.setAttribute("aria-pressed", r.lk ? "true" : "false"); l.setAttribute("aria-label", (r.lk ? "Unlock " : "Lock ") + nm);
      d.setAttribute("aria-label", "Delete " + nm);
      row.appendChild(hd);
      var b = document.createElement("div"); b.className = "mms-bar k-" + k + (on ? " is-sel" : "") + (r.hid ? " is-hid" : "") + (r.lk ? " is-lk" : "");
      b.setAttribute("role", "button"); b.tabIndex = 0; b.setAttribute("aria-label", nm + ", " + (+r.a).toFixed(1) + " to " + (+r.b).toFixed(1) + " s");
      b.innerHTML = '<b aria-hidden="true"></b><span></span><i aria-hidden="true"></i>';
      b.querySelector("span").textContent = nm;
      b._it = it; row.appendChild(b); wire(b);
      tr.appendChild(row);
    });
    place();
  }
  // bar positions only (cheap: every move frame)
  function place() {
    if (!list) return;
    var h = H(), pps = h.pps(), L = HW() + PAD;
    Array.prototype.forEach.call(tr.querySelectorAll(".mms-bar"), function (b) {
      var r = b._it.ref, w = Math.max(8, ((+r.b || 0) - (+r.a || 0)) * pps);
      b.style.left = (L + (+r.a || 0) * pps) + "px"; b.style.width = w + "px"; b.classList.toggle("is-short", w < 52);
    });
    var ph = tr.querySelector(".mms-ph"); if (ph) ph.style.left = (L + (h.S.time || 0) * pps) + "px";
  }

  /* a tap / drag / trim on a sub-row bar = the same gesture on the layer's own bar in the main timeline */
  function fire(type, el, e) {
    var o = { bubbles: true, cancelable: true, composed: true, view: window, pointerId: e.pointerId, pointerType: e.pointerType || "mouse", isPrimary: true,
      clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, button: type === "pointermove" ? -1 : 0, buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1 };
    var ev; try { ev = new PointerEvent(type, o); } catch (er) { ev = new MouseEvent(type, o); }
    el.dispatchEvent(ev);
  }
  function wire(b) {
    b.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button > 0) return;
      var mb = mainBar(b._it.ref); if (!mb) { sig = ""; render(); return; }
      e.preventDefault(); e.stopPropagation();
      var part = e.target.tagName === "B" ? mb.querySelector("b.x-lh") : e.target.tagName === "I" ? mb.querySelector("i") : mb;
      fw = { id: e.pointerId, el: part || mb, b: b };
      try { b.setPointerCapture(e.pointerId); } catch (er) {}
      fire("pointerdown", fw.el, e);
      markSel();
    });
    b.addEventListener("pointermove", function (e) {
      if (!fw || fw.b !== b || e.pointerId !== fw.id) return;
      e.preventDefault();
      if (fw.el.isConnected) fire("pointermove", fw.el, e);
      place();
    });
    function end(e) {
      if (!fw || fw.b !== b || e.pointerId !== fw.id) return;
      var f = fw; fw = null;
      if (f.el.isConnected) fire(e.type, f.el, e);
      setTimeout(function () { sig = ""; render(); }, 0);
    }
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", end);
    b.addEventListener("lostpointercapture", function (e) { if (fw && fw.b === b && e.pointerId === fw.id) end({ type: "pointerup", pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, pointerType: e.pointerType }); });
    b.addEventListener("click", function (e) { e.stopPropagation(); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(b._it); } });
  }
  function markSel() {
    var sr = selRef();
    Array.prototype.forEach.call(tr.querySelectorAll(".mms-row"), function (row) {
      var b = row.querySelector(".mms-bar"), on = !!(b && b._it.ref === sr);
      row.classList.toggle("is-sel", on); if (b) b.classList.toggle("is-sel", on);
    });
  }
  function pick(it) { try { window.HSlayers.select(it.kind, it.ref); } catch (e) {} try { if (window.MMR && window.MMR.markPick) window.MMR.markPick(); } catch (e) {} markSel(); }

  /* 👁 / 🔒 / 🗑 on one layer */
  tr.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-a]"); if (!btn) return;
    e.stopPropagation(); e.preventDefault();
    var row = btn.closest(".mms-row"), it = list && list[+row.getAttribute("data-i")]; if (!it || !alive(it)) return;
    var h = H(), r = it.ref, nm = nameOf(it), a = btn.getAttribute("data-a");
    if (a === "del") {
      if (r.lk) { say("🔒 Locked · unlock it first"); return; }
      pick(it);
      $("tldel").click(); // the timeline's own Delete: same rules, one undo step
      sig = ""; render(); return;
    }
    try { h.editStart(); } catch (er) {}
    if (a === "vis") { if (r.hid) delete r.hid; else r.hid = true; say(r.hid ? "🚫 " + nm + " hidden · it won't show in the video" : "👁 " + nm + " shown"); }
    else if (a === "lock") { if (r.lk) delete r.lk; else r.lk = true; say(r.lk ? "🔒 " + nm + " locked" : "🔓 " + nm + " unlocked"); }
    try { if (window.HSundo && window.HSundo.later) window.HSundo.later(); } catch (er) {}
    try { if (window.HSlayers) window.HSlayers.draw(); h.drawNow(); } catch (er) {}
    try { if (window.MMHeads) window.MMHeads.refresh(); } catch (er) {}
    sig = ""; render();
  });

  /* the sheet's strip and the main timeline scroll together (same time at the left edge) */
  win.addEventListener("scroll", function () { if (syncing) return; var tl = $("tl"); if (tl && tl.scrollLeft !== win.scrollLeft) { syncing = 1; tl.scrollLeft = win.scrollLeft; syncing = 0; } }, { passive: true });

  function open(row) {
    var its = row && row.its ? row.its : row;
    if (!its || !its.length) return;
    mount();
    rowK = (row && row.k) || kindOf(its[0]);
    list = its.map(function (x) { return { kind: x.kind, ref: x.ref, name: x.name }; }).filter(alive);
    if (!list.length) { list = null; return; }
    sig = ""; bg.hidden = false; sh.hidden = false; document.documentElement.classList.add("mm-subopen");
    render();
    var tl = $("tl"); if (tl) win.scrollLeft = tl.scrollLeft;
    loop();
  }
  function close() {
    if (fw) { var f = fw; fw = null; try { if (f.el.isConnected) fire("pointercancel", f.el, { pointerId: f.id, clientX: 0, clientY: 0 }); } catch (e) {} } // a finger still on a bar: end its gesture first
    list = null; sig = ""; bg.hidden = true; sh.hidden = true; tr.innerHTML = ""; document.documentElement.classList.remove("mm-subopen");
  }
  function loop() { if (!list) return; if (fw && fw.b && !fw.b.isConnected) fw = null; if (!fw) render(); place(); requestAnimationFrame(loop); }
  $("mmsubx").addEventListener("click", function (e) { e.stopPropagation(); close(); });
  bg.addEventListener("click", function (e) { e.stopPropagation(); close(); });
  ["pointerdown", "touchstart"].forEach(function (t) { bg.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  document.addEventListener("keydown", function (e) { if (list && e.key === "Escape") { e.preventDefault(); close(); } });
  window.MMSub = { open: open, close: close, isOpen: function () { return !!list; }, list: function () { return list ? list.slice() : []; } };
})();
