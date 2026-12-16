/* v116: Video → Animation reads + analyses videos FASTER with the same smoothness, a real progress bar and a working Cancel.
   Owner 2026-12-16: "fast ga videos ni read chesi analyse chesi fast and smooth ga results ravali".
   Where the time went (headless 412x915 Android emulation, 20 s test video, sandbox CPU):
   1. the editor's preview loop draws EVERY animation frame, paused or not (index.html tick → render → 3D frame), and ~5 other
      requestAnimationFrame loops run all the time (~300 callbacks a second). With the 3D view on, the 3D scene was rendered
      ~60 times a second WHILE the pose reader ran on the same CPU / GPU: 20 s video = 74 s instead of 46 s.
      → BUSY MODE while a video is read: every requestAnimationFrame loop of the page (and of the 3D Studio frame) is held
      and run at most ~3 times a second (the reading sheet covers the preview anyway); a playing preview is paused. Back to
      normal the moment the reading ends, fails or is cancelled.
   2. ~12 s before the first frame was read: the GPU pose reader was made, timed on 4 probe frames (685 ms a read on a
      software GPU), then thrown away for the CPU reader.
      → GPU delegate with CPU fallback, decided BEFORE making a reader: a software WebGL renderer (SwiftShader, llvmpipe,
      softpipe, "Basic Render") = CPU reader at once; a GPU this phone already found slow (remembered for 14 days, per
      browser) = CPU reader at once; otherwise the GPU reader as before (and the old slow-GPU → CPU switch stays).
   3. the readers were closed 15 s after a video and made again for the next one.
      → CPU readers (pose / face / hands: no GPU memory held next to the 3D preview) are kept 90 s (reused by the next
      video); a GPU pose reader keeps the old 15 s (v105: GPU memory). Cancel closes all of them at once.
   The read itself is unchanged (same frame rate decision, same frames, same blending + smoothing) = same smoothness.
   Progress: stage name (Telugu + English), overall %, time left; Cancel stops the read at once (video paused + emptied,
   readers closed, busy mode off, the sheet closed, nothing added to the project).
   window.MM116 (tests: MM116.ST, stat(), busy(), soft(), cpuFirst()) */
(function () {
  "use strict";
  var ST = { on: true, rafMs: 333, keepCpuMs: 90000, slowDays: 14 };
  var LS = "mm-v116-dg";

  /* ---------- A. busy mode: page animation loops held while a video is read ---------- */
  var busyN = 0, stat = { busyMs: 0, held: 0, flushes: 0, paused: false, since: 0 };
  function wrapWin(w) {
    if (!w || w.__mm116raf) return;
    var oR = w.requestAnimationFrame && w.requestAnimationFrame.bind(w), oC = w.cancelAnimationFrame && w.cancelAnimationFrame.bind(w);
    if (!oR) return;
    var q = [], ids = 0, tmr = 0;
    function flush() {
      tmr = 0; if (!q.length) return; stat.flushes++;
      oR(function (ts) { var list = q; q = []; list.forEach(function (it) { if (!it.x) try { it.f(ts); } catch (e) { setTimeout(function () { throw e; }, 0); } }); });
    }
    w.requestAnimationFrame = function (f) {
      if (!busyN || !ST.on) return oR(f);
      var id = -(++ids); q.push({ id: id, f: f }); stat.held++;
      if (!tmr) tmr = setTimeout(flush, ST.rafMs);
      return id;
    };
    w.cancelAnimationFrame = function (id) { if (id < 0) { q.forEach(function (it) { if (it.id === id) it.x = 1; }); return; } return oC(id); };
    w.__mm116raf = { flush: function () { clearTimeout(tmr); flush(); } };
  }
  function studioWin() { try { var f = document.querySelector("#studio3dov iframe"); return f && f.contentWindow && f.contentWindow.document ? f.contentWindow : null; } catch (e) { return null; } }
  wrapWin(window);
  function busy(on) {
    if (on) {
      if (busyN++ === 0) {
        stat.since = performance.now(); var sw = studioWin(); if (sw) wrapWin(sw);
        try { var h = window.HS; if (h && h.S && h.S.playing && !h.S.recording && h.setPlaying) { h.setPlaying(false); stat.paused = true; } } catch (e) {}
      }
    } else if (busyN > 0 && --busyN === 0) {
      stat.busyMs += performance.now() - stat.since;
      [window, studioWin()].forEach(function (w) { if (w && w.__mm116raf) w.__mm116raf.flush(); });
      try { if (window.HS) window.HS.drawNow(); } catch (e) {}
    }
    return busyN;
  }

  /* ---------- B. which pose reader: GPU, or the CPU at once ---------- */
  var softV = null;
  function renderer() {
    try {
      var c = document.createElement("canvas"), g = c.getContext("webgl2") || c.getContext("webgl"); if (!g) return "";
      var ex = g.getExtension("WEBGL_debug_renderer_info"), r = ex ? g.getParameter(ex.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
      try { var lc = g.getExtension("WEBGL_lose_context"); if (lc) lc.loseContext(); } catch (e) {}
      return String(r || "");
    } catch (e) { return ""; }
  }
  function soft() {
    if (softV == null) { var r = renderer(); stat.gl = r; softV = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r); }
    return softV;
  }
  function mem() { try { var m = JSON.parse(localStorage.getItem(LS) || "null"); if (m && m.ua === navigator.userAgent && Date.now() - m.at < ST.slowDays * 864e5) return m; } catch (e) {} return null; }
  function rememberSlow(ms) { try { localStorage.setItem(LS, JSON.stringify({ cpu: 1, ms: Math.round(ms || 0), at: Date.now(), ua: navigator.userAgent })); } catch (e) {} }
  function cpuFirst() {
    if (!ST.on || window.__v116Gpu) return false;
    if (soft()) { stat.why = "software GPU (" + (stat.gl || "?").slice(0, 40) + ") → CPU reader"; return true; }
    var m = mem(); if (m && m.cpu) { stat.why = "GPU found slow on this phone (" + m.ms + " ms/read) → CPU reader"; return true; }
    return false;
  }
  function keepMs(dg) { return window.__mmLmIdle != null ? +window.__mmLmIdle : dg === "GPU" ? 15000 : ST.keepCpuMs; }

  /* ---------- C. progress: stage, %, time left ---------- */
  // stage → [from %, to %, English, Telugu]
  var STG = {
    load: [0, 6, "Loading the reader", "reader load avuthondi"],
    probe: [6, 10, "Checking the video", "video check chesthunnam"],
    read: [10, 90, "Reading the moves", "moves chaduvuthunnam"],
    smooth: [90, 94, "Smoothing the moves", "moves smooth chesthunnam"],
    look: [94, 98, "Clothes + face", "battalu + face chusthunnam"],
    place: [98, 100, "Putting on the timeline", "timeline lo pedthunnam"]
  };
  function css() {
    if (document.getElementById("mm-v116s")) return;
    var s = document.createElement("style"); s.id = "mm-v116s";
    s.textContent = ".x-v116pg{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;font-size:12px;line-height:1.35}.x-v116pg b{font-weight:600;color:#fff}.x-v116pg span{color:#c7c7cc}.x-v116pg .v116pc{color:#64d2ff;font-variant-numeric:tabular-nums}.x-v116pg .v116et{margin-left:auto;font-variant-numeric:tabular-nums}";
    document.head.appendChild(s);
  }
  function fmtS(s) { s = Math.max(1, Math.ceil(s)); return s >= 60 ? Math.floor(s / 60) + " min " + (s % 60) + " s" : s + " s"; }
  function prog(sheet) {
    css();
    var bar = sheet.querySelector("#v2abar"), box = document.createElement("div"); box.className = "x-v116pg"; box.id = "v116pg"; box.setAttribute("aria-live", "polite");
    box.innerHTML = '<b id="v116stg"></b><span id="v116te"></span><span class="v116pc" id="v116pc">0 %</span><span class="v116et" id="v116et">…</span>';
    var b0 = bar && bar.parentNode; if (b0 && b0.parentNode) b0.parentNode.insertBefore(box, b0.nextSibling);
    var T0 = performance.now(), cur = null, pct = 0, rd = null, log = [], P = { log: log, t0: T0 };
    function q(id) { return box.querySelector("#" + id); }
    function show(p, et) {
      pct = Math.max(pct, Math.min(100, p)); if (bar) bar.style.width = pct.toFixed(1) + "%";
      q("v116pc").textContent = Math.floor(pct) + " %";
      q("v116et").textContent = et == null ? (pct >= 100 ? "" : "estimating… / anchana") : "~" + fmtS(et) + " left / migilindi";
      P.pct = pct; P.et = et;
    }
    function after() { return cur === "read" || !cur ? 1.5 : 0.8; } // the stages after the read take ~1-2 s
    P.stage = function (k) {
      if (!STG[k] || k === cur) return; cur = k; P.cur = k; var g = STG[k];
      log.push([k, Math.round(performance.now() - T0)]);
      q("v116stg").textContent = g[2]; q("v116te").textContent = "· " + g[3];
      var et = null; if (rd && k !== "read") et = after(); show(g[0], k === "load" || k === "probe" ? null : et);
    };
    // the read: i of n frames; the time left = the read's own pace + the short stages after it
    P.frame = function (i, n) {
      if (cur !== "read") P.stage("read"); var g = STG.read, u = n ? Math.min(1, i / n) : 0, now = performance.now();
      if (!rd || i < rd.i0) rd = { t: now, i0: i };
      var et = null, dn = i - rd.i0; if (dn >= 3 && now - rd.t > 600) et = (now - rd.t) / 1000 / dn * (n - i) + after();
      show(g[0] + (g[1] - g[0]) * u, et);
    };
    P.done = function () { log.push(["done", Math.round(performance.now() - T0)]); cur = "done"; show(100, null); box.hidden = true; };
    P.fail = function () { box.hidden = true; };
    return P;
  }

  window.MM116 = { ST: ST, busy: busy, isBusy: function () { return busyN > 0; }, soft: soft, cpuFirst: cpuFirst, rememberSlow: rememberSlow, keepMs: keepMs, prog: prog, STG: STG,
    stat: function () { return stat; }, forget: function () { try { localStorage.removeItem(LS); } catch (e) {} softV = null; } };
})();
