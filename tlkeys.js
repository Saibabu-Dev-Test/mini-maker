/* v101 · keyframes on the main timeline: every key time of a character / object / effect layer (ref.kf, local time from
   the bar start) is a small ◆ on its bar, and every camera key time (S.v3.ck, timeline time) is a ◆ on the top edge of
   the video strip. Tap = select it + a small popup (time, each channel's value as slider + number, ease, Delete);
   drag left / right = move it in time (all channels keyed at that time move together; snaps to the playhead, the bar
   ends and other keys within 8 px, else 0.05 s; stays between its neighbours); one undo step per drag / edit.
   Finger maths in app space (HS.lpt / HS.lrect), so it follows the finger while the app is drawn turned; the ◆ has
   touch-action:none so tlpan.js (MMPan) leaves it to this drag. Data / channels / eases are pro.js's (HSpro).
   window.MMKeys { list, refresh, open, close, sel, move, set, ease, del } */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function P() { return window.HSpro || {}; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  var EPS = 0.002, SNAP = 8, MINGAP = 0.02;
  var cur = null, drag = null, pop = null, sigLast = "", raf = 0;

  function css() {
    if ($("mm-v101k")) return;
    var s = document.createElement("style"); s.id = "mm-v101k";
    s.textContent = ".mmk{position:absolute;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;background:#fff;border:1.5px solid #1c1c1e;transform:rotate(45deg);border-radius:2px;z-index:3;touch-action:none;cursor:ew-resize;box-sizing:border-box;padding:0}" +
      ".mmk::after{content:'';position:absolute;inset:-7px}" +
      ".mmk.is-sel{background:#ffd60a;border-color:#000;box-shadow:0 0 0 2px rgba(255,214,10,.45)}.mmk.is-drag{background:#ffd60a}" +
      "#mmkcam{position:absolute;left:0;top:0;height:12px;width:100%;pointer-events:none;z-index:4}#mmkcam .mmk{pointer-events:auto;background:#64d2ff;top:7px}#mmkcam .mmk.is-sel{background:#ffd60a}" +
      "#mmstudio #mmkpop{z-index:9600}#mmkpop{position:fixed;z-index:4800;background:#1c1d26;color:#fff;border-radius:12px;padding:8px 10px;box-shadow:0 6px 24px rgba(0,0,0,.5);width:250px;max-width:92%;font-size:12px;display:flex;flex-direction:column;gap:6px}" +
      "#mmkpop .mmk-hd{display:flex;align-items:center;gap:6px}#mmkpop .mmk-hd b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#mmkpop label{display:grid;grid-template-columns:62px 1fr 58px;align-items:center;gap:6px;margin:0;font-size:12px}#mmkpop input[type=range]{width:100%;min-height:22px;touch-action:none}#mmkpop input[type=number],#mmkpop select{width:100%;min-height:26px;font-size:12px;padding:2px 4px;box-sizing:border-box}" +
      "#mmkpop .mmk-row{display:flex;gap:6px;align-items:center}";
    document.head.appendChild(s);
  }

  /* ---------- targets ---------- */
  function camT() { var h = H(); if (!h || !h.S) return null; var S = h.S; if (!S.v3) S.v3 = { on: false, env: "park", cam: { angle: "front", zoom: 1, height: 0 } }; if (!S.v3.ck) S.v3.ck = {}; return { cam: true, kf: S.v3.ck, chs: P().CAMCH || {}, off: 0, span: Math.max(0.1, S.duration || 0), name: "Camera" }; }
  // v107: characters also have the body pose channels (MM107.PCH)
  function refT(ref) { if (!ref.kf || typeof ref.kf !== "object") ref.kf = {}; return { ref: ref, kf: ref.kf, chs: ref.o && window.MM107 ? Object.assign({}, P().CH || {}, window.MM107.PCH) : P().CH || {}, off: +ref.a || 0, span: Math.max(0.1, (+ref.b || 0) - (+ref.a || 0)), name: ref.name || (ref.type ? String(ref.type).replace(/^pro_hx_/, "") : "Layer") }; }
  function times(kf) { var o = []; if (!kf) return o; Object.keys(kf).forEach(function (c) { (kf[c] || []).forEach(function (k) { if (!o.some(function (x) { return Math.abs(x - k[0]) < EPS; })) o.push(+k[0]); }); }); return o.sort(function (a, b) { return a - b; }); }
  function same(T, t) { return T && cur && cur.T.kf === T.kf && Math.abs(cur.t - t) < EPS; }

  /* ---------- drawing the diamonds ---------- */
  function sig() {
    var h = H(); if (!h || !h.S) return "";
    var s = [h.pps ? h.pps() : 0, h.LP, (h.S.duration || 0).toFixed(2), JSON.stringify((h.S.v3 && h.S.v3.ck) || {})];
    (window.chars || []).concat(window.objs || []).forEach(function (r) { if (r && r.kf) s.push((+r.a).toFixed(3) + ":" + (+r.b).toFixed(3) + ":" + JSON.stringify(r.kf)); });
    var box = $("tllayers"); s.push(box ? box.childElementCount + ":" + box.querySelectorAll(".x-lbar").length : 0);
    // v104: the ◆ actually on screen: when the timeline rebuilds its bars (same number of bars, e.g. after a draft opens) the
    // old diamonds go with them, so a missing diamond / camera row must also bring a redraw
    s.push(document.querySelectorAll(".mmk").length + ":" + (!!$("mmkcam") && !!$("mmkcam").parentNode));
    return s.join("|");
  }
  function mk(T, t, host, left) {
    var d = document.createElement("button"); d.type = "button"; d.className = "mmk" + (same(T, t) ? " is-sel" : "");
    d.setAttribute("aria-label", T.name + " key at " + (T.off + t).toFixed(2) + " s"); d.tabIndex = -1;
    d.style.left = left; d._k = { T: T, t: t }; wire(d); host.appendChild(d); return d;
  }
  function draw() {
    raf = 0; if (drag) return; var h = H(); if (!h || !h.S) return;
    css();
    var box = $("tllayers");
    if (box) Array.prototype.forEach.call(box.querySelectorAll(".x-lbar"), function (b) {
      Array.prototype.forEach.call(b.querySelectorAll(".mmk"), function (x) { x.remove(); });
      var it = b._it, ref = it && it.ref; if (!ref || !ref.kf) return;
      var T = refT(ref), L = times(ref.kf); if (!L.length) return;
      L.forEach(function (t) { mk(T, t, b, clamp(t / T.span * 100, 0, 100) + "%"); });
    });
    var tr = $("tltrack"), cw = $("mmkcam");
    var C = camT(), CL = C ? times(C.kf) : [];
    if (!CL.length) { if (cw) cw.remove(); }
    else if (tr) {
      if (!cw) { cw = document.createElement("div"); cw.id = "mmkcam"; tr.appendChild(cw); }
      var tc = $("tlclips"); cw.style.top = (tc ? tc.offsetTop : 0) + "px";
      cw.innerHTML = ""; var pps = h.pps(), lp = h.LP;
      CL.forEach(function (t) { mk(C, t, cw, (lp + t * pps) + "px"); });
    }
    sigLast = sig();
    if (cur && pop) place();
  }
  function refresh() { if (!raf) raf = requestAnimationFrame(draw); }
  function list() { return Array.prototype.map.call(document.querySelectorAll(".mmk"), function (d) { return { el: d, cam: !!d._k.T.cam, ref: d._k.T.ref || null, t: d._k.t, abs: d._k.T.off + d._k.t }; }); }

  /* ---------- moving a key time ---------- */
  function move(T, t0, t1) {
    var L = times(T.kf), i = -1; L.forEach(function (x, j) { if (Math.abs(x - t0) < EPS) i = j; }); if (i < 0) return t0;
    var lo = i > 0 ? L[i - 1] + MINGAP : (T.cam ? 0 : 0), hi = i < L.length - 1 ? L[i + 1] - MINGAP : T.span;
    t1 = +clamp(t1, lo, Math.max(lo, hi)).toFixed(3);
    Object.keys(T.kf).forEach(function (c) { (T.kf[c] || []).forEach(function (k) { if (Math.abs(k[0] - t0) < EPS) k[0] = t1; }); T.kf[c] && T.kf[c].sort(function (a, b) { return a[0] - b[0]; }); });
    return t1;
  }
  function snapT(T, tRaw, t0) {
    var h = H(), pps = h.pps(), cand = [h.S.time - T.off, 0, T.span], best = null, bd = SNAP;
    // other layers' keys + camera keys, in this target's time
    (window.chars || []).concat(window.objs || []).forEach(function (r) { if (r && r.kf && r.kf !== T.kf) times(r.kf).forEach(function (x) { cand.push(+r.a + x - T.off); }); });
    var C = camT(); if (C && C.kf !== T.kf) times(C.kf).forEach(function (x) { cand.push(x - T.off); });
    cand.forEach(function (x) { var d = Math.abs(x - tRaw) * pps; if (d < bd && Math.abs(x - t0) > EPS / 2) { bd = d; best = x; } });
    return best != null ? { t: best, snap: true } : { t: Math.round(tRaw / 0.05) * 0.05, snap: false };
  }
  function changed() {
    var h = H();
    try { if (window.HS3D && window.HS3D.mod && window.HS3D.mod()) window.HS3D.mod().invalidate(); } catch (e) {}
    try { h.drawNow(); } catch (e) {}
  }
  function commit() { try { document.dispatchEvent(new Event("change")); } catch (e) {} try { window.HSundo && window.HSundo.later(); } catch (e) {} }

  function wire(d) {
    d.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      var h = H(), p = h.lpt(e), k = d._k;
      try { window.HSundo && window.HSundo.flush(); } catch (er) {}
      drag = { d: d, id: e.pointerId, x: p.x, T: k.T, t0: k.t, t: k.t, moved: false };
      try { d.setPointerCapture(e.pointerId); } catch (er) {}
    });
    d.addEventListener("pointermove", function (e) {
      if (!drag || drag.d !== d || e.pointerId !== drag.id) return;
      e.preventDefault(); e.stopPropagation();
      var h = H(), p = h.lpt(e), dx = p.x - drag.x;
      if (!drag.moved && Math.abs(dx) < 5) return;
      if (!drag.moved) { drag.moved = true; d.classList.add("is-drag"); select(drag.T, drag.t, true); }
      var sn = snapT(drag.T, drag.t0 + dx / h.pps(), drag.t);
      var nt = move(drag.T, drag.t, sn.t); drag.t = nt; drag.snap = sn.snap; d._k.t = nt;
      if (cur && cur.T.kf === drag.T.kf) cur.t = nt;
      d.style.left = drag.T.cam ? (h.LP + nt * h.pps()) + "px" : clamp(nt / drag.T.span * 100, 0, 100) + "%";
      changed(); if (pop) fill();
    });
    var end = function (e) {
      if (!drag || drag.d !== d || e.pointerId !== drag.id) return;
      e.stopPropagation();
      var g = drag; drag = null; d.classList.remove("is-drag");
      if (g.moved) { commit(); toast("Key moved to " + (g.T.off + g.t).toFixed(2) + " s" + (g.snap ? " · snapped" : "")); refresh(); }
      else if (e.type === "pointerup") select(g.T, g.t);
    };
    d.addEventListener("pointerup", end); d.addEventListener("pointercancel", end);
    d.addEventListener("click", function (e) { e.stopPropagation(); e.preventDefault(); });
  }

  /* ---------- select + popup ---------- */
  function select(T, t, noPop) {
    cur = { T: T, t: t };
    Array.prototype.forEach.call(document.querySelectorAll(".mmk"), function (x) { x.classList.toggle("is-sel", same(x._k.T, x._k.t)); });
    if (!noPop) open(T, t);
  }
  function keysAt(T, t) { var o = {}; Object.keys(T.kf).forEach(function (c) { (T.kf[c] || []).forEach(function (k) { if (Math.abs(k[0] - t) < EPS) o[c] = k; }); }); return o; }
  function open(T, t) {
    css(); cur = { T: T, t: t };
    // v107: inside the Pro studio when it is open: the popup was appended to .x-app (z 4800) and showed BEHIND the studio (z 9000)
    var app = window.MMSTUDIO && window.MMSTUDIO.isOpen() && $("mmstudio") ? $("mmstudio") : document.querySelector(".x-app") || document.body;
    if (pop && pop.parentNode !== app) app.appendChild(pop);
    if (!pop) {
      pop = document.createElement("div"); pop.id = "mmkpop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Keyframe");
      pop.addEventListener("input", onInput); pop.addEventListener("change", onInput); pop.addEventListener("click", onClick);
      pop.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      app.appendChild(pop);
    }
    fill(); place(); return pop;
  }
  function close() { if (pop) { pop.remove(); pop = null; } cur = null; Array.prototype.forEach.call(document.querySelectorAll(".mmk.is-sel"), function (x) { x.classList.remove("is-sel"); }); }
  function fmtV(v, d) { var st = d.st || 0.01, n = st >= 1 ? 0 : st >= 0.1 ? 1 : 2; return (+v).toFixed(n); }
  function fill() {
    if (!pop || !cur) return; var T = cur.T, K = keysAt(T, cur.t), E = P().EASES || { lin: "Linear", io: "Ease in-out" };
    var first = K[Object.keys(K)[0]], ez = first ? first[2] || "lin" : "io";
    var h = '<div class="mmk-hd"><b>◆ ' + (T.cam ? "Camera" : String(T.name).replace(/[<>&"]/g, "")) + " key</b>" + '<button class="x-btn x-btn--small" type="button" data-mk="close" aria-label="Close">✕</button></div>' +
      '<label>Time (s)<input type="range" data-mk="t" min="' + T.off.toFixed(2) + '" max="' + (T.off + T.span).toFixed(2) + '" step="0.05" value="' + (T.off + cur.t).toFixed(2) + '"><input type="number" data-mk="tn" step="0.05" value="' + (T.off + cur.t).toFixed(2) + '"></label>' +
      Object.keys(K).map(function (c) { var d = T.chs[c] || { n: c, min: -100, max: 100, st: 0.01 }; return '<label>' + d.n + '<input type="range" data-mc="' + c + '" min="' + d.min + '" max="' + d.max + '" step="' + d.st + '" value="' + K[c][1] + '"><input type="number" data-mn="' + c + '" step="' + d.st + '" value="' + fmtV(K[c][1], d) + '"></label>'; }).join("") +
      '<div class="mmk-row"><label style="grid-template-columns:62px 1fr;flex:1">Ease<select data-mk="ease">' + Object.keys(E).map(function (k) { return '<option value="' + k + '"' + (k === ez ? " selected" : "") + ">" + E[k] + "</option>"; }).join("") + "</select></label>" +
      '<button class="x-btn x-btn--small" type="button" data-mk="del">🗑 Delete</button></div>';
    var ae = document.activeElement, keepId = ae && pop.contains(ae) && (ae.dataset.mc || ae.dataset.mn || ae.dataset.mk);
    if (keepId) { // a finger / keyboard is on a control: only update the other values
      Array.prototype.forEach.call(pop.querySelectorAll("[data-mn]"), function (x) { if (x !== ae && K[x.dataset.mn]) x.value = fmtV(K[x.dataset.mn][1], T.chs[x.dataset.mn] || {}); });
      Array.prototype.forEach.call(pop.querySelectorAll("[data-mc]"), function (x) { if (x !== ae && K[x.dataset.mc]) x.value = K[x.dataset.mc][1]; });
      Array.prototype.forEach.call(pop.querySelectorAll('[data-mk="t"],[data-mk="tn"]'), function (x) { if (x !== ae) x.value = (T.off + cur.t).toFixed(2); });
      return;
    }
    pop.innerHTML = h;
  }
  function place() {
    if (!pop || !cur) return; var h = H();
    var d = Array.prototype.filter.call(document.querySelectorAll(".mmk"), function (x) { return same(x._k.T, x._k.t); })[0];
    var app = pop.parentNode && pop.parentNode !== document.body ? pop.parentNode : document.querySelector(".x-app"), ar = app && h.lrect ? h.lrect(app) : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    var W = ar.width || innerWidth, Hh = ar.height || innerHeight, pw = Math.min(250, W * 0.92), ph = pop.offsetHeight || 160;
    var x = W / 2 - pw / 2, y = 8;
    if (d) { var r = h.lrect(d); x = r.left - ar.left - pw / 2; y = r.top - ar.top - ph - 8; if (y < 4) y = r.top - ar.top + r.height + 8; }
    pop.style.left = clamp(x, 4, Math.max(4, W - pw - 4)) + "px"; pop.style.top = clamp(y, 4, Math.max(4, Hh - ph - 4)) + "px";
  }
  function setVal(c, v) {
    if (!cur) return; var T = cur.T, k = keysAt(T, cur.t)[c], d = T.chs[c] || {}; if (!k) return;
    k[1] = +clamp(+v, d.min != null ? d.min : -1e9, d.max != null ? d.max : 1e9).toFixed(4); changed();
  }
  function setEase(e) { if (!cur) return; var K = keysAt(cur.T, cur.t); Object.keys(K).forEach(function (c) { K[c][2] = e; }); changed(); }
  function del() {
    if (!cur) return; var T = cur.T, t = cur.t;
    Object.keys(T.kf).forEach(function (c) { T.kf[c] = (T.kf[c] || []).filter(function (k) { return Math.abs(k[0] - t) >= EPS; }); if (!T.kf[c].length) delete T.kf[c]; });
    close(); changed(); commit(); refresh(); toast("Key deleted");
  }
  function onInput(e) {
    var x = e.target; if (!cur) return;
    if (x.dataset.mc) { setVal(x.dataset.mc, x.value); var n = pop.querySelector('[data-mn="' + x.dataset.mc + '"]'); if (n) n.value = fmtV(x.value, cur.T.chs[x.dataset.mc] || {}); }
    else if (x.dataset.mn && e.type === "change") { setVal(x.dataset.mn, x.value); var r = pop.querySelector('[data-mc="' + x.dataset.mn + '"]'); if (r) r.value = x.value; }
    else if ((x.dataset.mk === "t" || (x.dataset.mk === "tn" && e.type === "change")) && x.value !== "") { cur.t = move(cur.T, cur.t, +x.value - cur.T.off); changed(); refresh(); var o = pop.querySelector(x.dataset.mk === "t" ? '[data-mk="tn"]' : '[data-mk="t"]'); if (o) o.value = (cur.T.off + cur.t).toFixed(2); }
    else if (x.dataset.mk === "ease") setEase(x.value);
    if (e.type === "change") commit();
  }
  function onClick(e) { var b = e.target.closest("[data-mk]"); if (!b || b.tagName !== "BUTTON") return; e.stopPropagation(); if (b.dataset.mk === "close") close(); else if (b.dataset.mk === "del") del(); }
  document.addEventListener("pointerdown", function (e) { if (pop && !pop.contains(e.target) && !(e.target.closest && e.target.closest(".mmk"))) close(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && pop) close(); });

  function boot() {
    var box = $("tllayers"); if (!box || !H() || !H().pps) { setTimeout(boot, 300); return; }
    css();
    new MutationObserver(function () { if (!drag) refresh(); }).observe(box, { childList: true });
    setInterval(function () { if (!drag && sig() !== sigLast) refresh(); }, 400);
    refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.MMKeys = { list: list, refresh: function () { draw(); return list().length; }, open: open, close: close, sel: function () { return cur && { cam: !!cur.T.cam, ref: cur.T.ref || null, t: cur.t, keys: keysAt(cur.T, cur.t) }; },
    move: function (T, t0, t1) { var r = move(T, t0, t1); changed(); commit(); refresh(); return r; }, set: setVal, ease: setEase, del: del, cam: camT, of: refT, times: times };
})();
