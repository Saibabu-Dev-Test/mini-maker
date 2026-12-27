/* Mini Maker v129 (window.MM129) · owner 2026-12-26:
   1) automatic LITE MODE for weak phones: low RAM (navigator.deviceMemory ≤ 3 GB), few cores (≤ 4) or a slow frame time
      (median > 40 ms ≈ under 25 fps, measured once over ~1.5 s while the app is idle) → lite on:
        · 3D preview drawn smaller (CAP 360 playing / 480 paused, was 540 / 720), no shadows (3d/mm3d.js reads MM_LITE)
        · 3D Scene Script: pixel ratio 1, no antialias, no shadows (3d/scene3d.js)
        · lighter models: the video reader keeps the LITE pose model (v113 never switches to "full")
        · fewer effects: no CSS animations / transitions / blur / big shadows (body.mm-lite)
      Manual choice in Project → "⚡ Lite mode: Auto / On / Off", remembered in localStorage "mm-v129-lite".
      The auto result (weak or not + why) is kept in "mm-v129-probe" so the app does not flip each open.
   2) screen sizes 360 px phones … 1280 tablets: small CSS fixes (no side scroll, rail buttons fit).
   Test hooks: window.__mm129Dev = { mem, cores, ft } fakes the device; MM129.probe(true) measures again. */
(function () {
  "use strict";
  var VERSION = "v129", KEY = "mm-v129-lite", PKEY = "mm-v129-probe";
  function $(id) { return document.getElementById(id); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var st = { mode: "auto", weak: false, why: [], ft: 0, lite: false, measured: false };

  function dev() {
    var d = window.__mm129Dev || {};
    return { mem: d.mem != null ? d.mem : navigator.deviceMemory || 0, cores: d.cores != null ? d.cores : navigator.hardwareConcurrency || 0, ft: d.ft };
  }
  // low RAM / few cores: known at once
  function quick() {
    var d = dev(), why = [];
    if (d.mem && d.mem <= 3) why.push("RAM " + d.mem + " GB");
    if (d.cores && d.cores <= 4) why.push(d.cores + " cores");
    return why;
  }
  function decide() {
    var m = get(KEY); st.mode = m === "on" || m === "off" ? m : "auto";
    st.lite = st.mode === "on" || (st.mode === "auto" && st.weak);
    window.MM_LITE = st.lite;
    document.documentElement.classList.toggle("mm-lite", st.lite);
    if (document.body) document.body.classList.toggle("mm-lite", st.lite);
    ui();
    try { window.HS3D && window.HS3D.redraw && window.HS3D.redraw(); window.HS && window.HS.drawNow && window.HS.drawNow(); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("mm-lite", { detail: { lite: st.lite } })); } catch (e) {}
    return st.lite;
  }
  function setWeak(why, ft) { st.why = why; st.weak = why.length > 0; if (ft) st.ft = ft; put(PKEY, JSON.stringify({ why: why, ft: st.ft, t: Date.now() })); decide(); }

  // frame time: median of ~90 animation frames (not while playing / exporting / hidden)
  function measure() {
    return new Promise(function (res) {
      var d = dev(); if (d.ft != null) { res(+d.ft); return; }
      if (document.hidden) { res(0); return; }
      var ts = [], last = 0, n = 0;
      function f(t) { if (last) ts.push(t - last); last = t; if (++n < 90) requestAnimationFrame(f); else { ts.sort(function (a, b) { return a - b; }); res(ts.length ? ts[ts.length >> 1] : 0); } }
      requestAnimationFrame(f);
    });
  }
  function probe(force) {
    var why = quick();
    var old = null; try { old = JSON.parse(get(PKEY) || "null"); } catch (e) {}
    if (old && !force && !window.__mm129Dev) { st.ft = old.ft || 0; st.measured = true; setWeak(old.why || [], old.ft); return Promise.resolve(st); }
    setWeak(why, 0); // RAM / cores now, frame time when measured
    return new Promise(function (r) { setTimeout(r, window.__mm129Dev ? 0 : 2500); }).then(measure).then(function (ft) {
      st.measured = true; st.ft = Math.round(ft * 10) / 10;
      var w = quick(); if (ft > 40) w.push("slow frames " + Math.round(ft) + " ms");
      setWeak(w, st.ft); return st;
    });
  }
  function setMode(m) { m = m === "on" || m === "off" ? m : "auto"; put(KEY, m); return decide(); }

  /* ---------- settings row (Project group, under the version line) ---------- */
  function ui() {
    var p = $("proj"); if (!p) return;
    var row = $("mm129lite");
    if (!row) {
      row = document.createElement("div"); row.id = "mm129lite"; row.className = "x-row";
      row.innerHTML = '<label class="x-lab" for="mm129sel">⚡ Lite mode</label> <select id="mm129sel" aria-label="Lite mode"><option value="auto">Auto</option><option value="on">On</option><option value="off">Off</option></select> <span class="x-note" id="mm129st"></span>';
      var av = $("appver"); if (av && av.parentNode === p) p.insertBefore(row, av.nextSibling); else p.appendChild(row);
      $("mm129sel").addEventListener("change", function (e) { setMode(e.target.value); });
    }
    var mrow = $("mm129mp");
    if (!mrow && window.MMMP && MMMP.setPref) {
      mrow = document.createElement("div"); mrow.id = "mm129mp"; mrow.className = "x-row";
      mrow.innerHTML = '<label class="x-lab" for="mm129mpsel">🧠 Body reader</label> <select id="mm129mpsel" aria-label="Body reader version"><option value="std">Standard 0.10.21</option><option value="latest">Latest 1.5.0 (+14 MB, newer phones)</option></select> <span class="x-note" id="mm129mpst"></span>';
      row.parentNode.insertBefore(mrow, row.nextSibling);
      $("mm129mpsel").addEventListener("change", function (e) { MMMP.setPref(e.target.value); ui(); });
    }
    if (mrow) {
      $("mm129mpsel").value = MMMP.pref();
      var wn = MMMP.latestWhyNot(), s2 = MMMP.stat || {};
      $("mm129mpst").textContent = MMMP.pref() === "std" ? "small, works on every phone" : wn ? "uses Standard: " + wn : s2.ver === MMMP.LATEST ? "latest in use" : s2.fallback ? "uses Standard (" + s2.fallback + ")" : "loads when you read a video (falls back to Standard if it fails)";
    }
    $("mm129sel").value = st.mode;
    $("mm129st").textContent = st.lite ? (st.mode === "on" ? "on (your choice)" : "on · weak phone" + (st.why.length ? " (" + st.why.join(", ") + ")" : "")) : (st.mode === "off" ? "off (your choice)" : "off · phone is fast enough");
  }

  /* ---------- CSS: lite effects + small-screen fixes ---------- */
  var css = document.createElement("style"); css.id = "mm129css";
  css.textContent = [
    // lite: fewer effects
    "html.mm-lite *, html.mm-lite *::before, html.mm-lite *::after { animation-duration: 0s !important; animation-iteration-count: 1 !important; transition: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }",
    "html.mm-lite .x-btn, html.mm-lite .x-panel, html.mm-lite #mmrail { box-shadow: none !important; }",
    // screens 360 px … tablets: never a side scroll; rail buttons may shrink but stay tappable
    "#mm129lite, #mm129mp { align-items: center; gap: 6px; flex-wrap: wrap; } #mm129sel, #mm129mpsel { min-height: 32px; max-width: 100%; }",
    // short rail (app height under ~400 px: 360 px phones turned, small landscape): the 10 rail buttons fit without scrolling
    "@media (max-height: 400px) { html body.x-land:not(.x-rot) #mmrail { gap: 2px !important; padding: 4px !important; } html body.x-land:not(.x-rot) #mmrail .mmr-g { height: 28px !important; min-height: 28px !important; } html body.x-land:not(.x-rot) #mmrail .mmr-a { gap: 2px !important; padding-bottom: 2px !important; } html body.x-land:not(.x-rot) #mmrail .mmr-a > *, html body.x-land:not(.x-rot) #mmrail .mmr-a > #play, html body.x-land:not(.x-rot) #mmrail .mmr-a > #tlundo, html body.x-land:not(.x-rot) #mmrail .mmr-a > #tlredo { height: 26px !important; min-height: 26px !important; } }",
    "@media (max-width: 400px) { html body.x-rot #mmrail { gap: 2px !important; padding: 4px !important; } html body.x-rot #mmrail .mmr-g { height: 28px !important; min-height: 28px !important; } html body.x-rot #mmrail .mmr-a { gap: 2px !important; padding-bottom: 2px !important; } html body.x-rot #mmrail .mmr-a > *, html body.x-rot #mmrail .mmr-a > #play, html body.x-rot #mmrail .mmr-a > #tlundo, html body.x-rot #mmrail .mmr-a > #tlredo { height: 26px !important; min-height: 26px !important; } }"
  ].join("\n");
  (document.head || document.documentElement).appendChild(css);

  // the choice applies before anything draws (mm3d.js reads MM_LITE on every frame)
  st.weak = (function () { try { var o = JSON.parse(get(PKEY) || "null"); return !!(o && o.why && o.why.length); } catch (e) { return false; } })();
  decide();
  function boot() { decide(); probe(false); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.MM129 = { VERSION: VERSION, state: function () { return JSON.parse(JSON.stringify(st)); }, setMode: setMode, probe: probe, lite: function () { return !!window.MM_LITE; } };
})();
