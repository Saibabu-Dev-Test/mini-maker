/* Mini Maker v64 · Pro studio
   Tapping "Pro" opens a separate full-screen studio (portrait and landscape) with its own preview, play button and
   scrubber. "Work on" picks a character, object, effect layer or the camera. Tabs reuse the v60/v62 Pro engine in pro.js
   (keys, graph, lights, particles, VFX, Hero FX, layer settings). Done keeps the changes as one undo step,
   ← puts the project back exactly as it was when the studio opened. v64: ↶ / ↷ (and Ctrl+Z / Ctrl+Shift+Z) undo and redo
   single changes inside the session; they use the editor's own undo stacks, floored at the state the studio opened with. Nothing here renders frames itself: the studio shows the
   editor's own preview canvas, so preview smoothness and export quality are unchanged. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function H() { return window.HS; }
  function toast(m) { try { window.HS.toast(m); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var P = window.MMPRO; if (!P || !P.panel) return;

  var HELP = {
    keys: "Move the playhead to a time, then move a slider: a ◆ key is added. Keys at two times animate smoothly between them.",
    graph: "Drag the key dots to change the speed: ease in (slow start), ease out (slow end) or hold (jump).",
    lights: "Add a light, vignette or colour grade as a layer. In 3D view the lights light the characters.",
    parts: "Add rain, snow, sparks, smoke, confetti, fire or dust as a layer at the playhead.",
    vfx: "Add glow, lens flare, shake, flash, glitch, speed lines or an explosion at the playhead.",
    hero: "One-tap hero effects that move with this character.",
    layer: "Change this layer's colour, size, speed and direction."
  };

  var css = document.createElement("style");
  css.textContent = [
    ".mm-st{position:fixed;inset:0;z-index:9000;background:#0b0b0d;color:#fff;display:flex;flex-direction:column;height:100vh;height:100dvh;overflow:hidden}",
    ".mm-st[hidden]{display:none}",
    "body.mm-studio{overflow:hidden}",
    ".mm-st-top{display:flex;align-items:center;gap:6px;padding:6px 8px;background:#151518;flex:none}",
    ".mm-st-top b{font-size:15px;white-space:nowrap}",
    ".mm-st-top .mm-st-back{min-width:44px;font-size:20px;padding:4px 8px}",
    ".mm-st-top label{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600}",
    ".mm-st-top select{flex:1 1 auto;min-width:0;max-width:100%;background:#e5e5ea;color:#000;border:0;border-radius:8px;padding:6px;font-size:14px}",
    ".mm-st-done{background:#ffd60a !important;color:#000 !important;font-weight:800}",
    ".mm-st-top .mm-st-ur{min-width:36px;font-size:18px;padding:4px 6px;flex:none}",
    ".mm-st-top .mm-st-ur:disabled{opacity:.35}",
    "@media (max-width:520px){.mm-st-top>b{display:none}.mm-st-top{gap:5px;padding:6px}}", // phone portrait: room for Work on + ↶ ↷
    ".mm-st-view{flex:none;padding:4px 8px 0;background:#0b0b0d}",
    ".mm-st-view #stage{height:min(40vh,56.25vw);height:min(40dvh,56.25vw)}",
    ".mm-st-play{flex:none;display:flex;align-items:center;gap:8px;padding:4px 8px}",
    ".mm-st-play input[type=range]{flex:1 1 auto;width:100%;margin:0}",
    ".mm-st-sc{position:relative;flex:1 1 auto;display:flex;align-items:center;min-width:0;height:34px}",
    ".mm-st-keys{position:absolute;left:8px;right:8px;top:0;height:10px;pointer-events:none}",
    ".mm-st-keys s{position:absolute;top:1px;width:8px;height:8px;margin-left:-4px;background:#ffd60a;transform:rotate(45deg);border:1px solid #000}",
    ".mm-st-play .x-time{font-size:12px;white-space:nowrap}",
    // v103 (owner: "when the Pro version is opened, the timeline does not show for editing"): the editor's own timeline
    // (#tlbox: bars, ◆ keys, trim, drag, toolbar) is parked under the play row while the studio is open
    ".mm-st-tl{flex:none;height:34vh;height:34dvh;min-height:96px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:0 8px;background:#0b0b0d;-webkit-overflow-scrolling:touch}",
    ".mm-st-tl > .x-tlbox{margin:0}",
    ".mm-st-tl .x-tlbar{position:sticky;top:0;z-index:8;background:#1c1c1e}",
    ".mm-st-tools{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 8px 12px;-webkit-overflow-scrolling:touch}",
    ".mm-st .mm-pro-panel{border-radius:12px}",
    ".mm-st .mm-pro-panel > .mm-pro-row:first-child{display:none}", // old "Pro tools · target" header: the studio's top bar shows it
    ".mm-st #mmpwho{display:none}", ".mm-st label:has(> #mmpwho){display:none}",
    ".mm-st .mm-pro-tabs{position:sticky;top:0;z-index:2;background:#1c1c1e;padding-bottom:4px}",
    ".mm-st-help{margin:0;font-size:13px;line-height:1.35;color:#fff;background:#2c2c2e;border-left:3px solid #ffd60a;border-radius:8px;padding:6px 8px}",
    // phone held sideways: preview left, tools right
    "@media (orientation:landscape) and (max-height:600px){.mm-st{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr)}.mm-st[hidden]{display:none}.mm-st-top{grid-column:1 / span 2}.mm-st-view{grid-column:1;grid-row:2}.mm-st-view #stage{height:calc((100dvh - 84px) * 0.5)}.mm-st-play{grid-column:1;grid-row:3;align-self:start}.mm-st-tl{grid-column:1;grid-row:4;height:auto;min-height:0}.mm-st-tools{grid-column:2;grid-row:2 / span 3;padding-top:4px}}",
    // v98: the app is always landscape (v97); while the phone is upright the editor is drawn turned (body.x-rot, index.html
    // .x-rot .x-app). The Pro studio sits outside .x-app, so it showed upright (portrait) over the turned editor. Turn it the
    // same way (same box + transform, so HS.lpt / lrect touch maths on the stage stay right) with the side-by-side layout.
    "body.x-rot .mm-st:not([hidden]){inset:auto;top:0;left:0;width:100vh;width:100dvh;height:100vw;transform-origin:top left;transform:rotate(90deg) translateY(-100%);display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr)}",
    "body.x-rot .mm-st-top{grid-column:1 / span 2}body.x-rot .mm-st-view{grid-column:1;grid-row:2}body.x-rot .mm-st-view #stage{height:calc((100vw - 84px) * 0.5)}body.x-rot .mm-st-play{grid-column:1;grid-row:3;align-self:start}body.x-rot .mm-st-tl{grid-column:1;grid-row:4;height:auto;min-height:0}body.x-rot .mm-st-tools{grid-column:2;grid-row:2 / span 3;padding-top:4px}",
    "body.x-rot .mm-st input[type=range]{touch-action:none}"
  ].join("\n");
  document.head.appendChild(css);

  var st = document.createElement("div");
  st.className = "mm-st"; st.id = "mmstudio"; st.hidden = true;
  st.setAttribute("role", "dialog"); st.setAttribute("aria-label", "Pro studio");
  st.innerHTML =
    '<div class="mm-st-top"><button class="x-btn x-btn--small mm-st-back" type="button" id="mmstback" aria-label="Cancel and go back">←</button><b>Pro studio</b>' +
    '<label>Work on <select id="mmstwho" aria-label="Work on"></select></label>' +
    '<button class="x-btn x-btn--small mm-st-ur" type="button" id="mmstundo" aria-label="Undo" title="Undo (Ctrl+Z)" disabled>↶</button>' +
    '<button class="x-btn x-btn--small mm-st-ur" type="button" id="mmstredo" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled>↷</button>' +
    '<button class="x-btn x-btn--small mm-st-done" type="button" id="mmstdone">Done</button></div>' +
    '<div class="mm-st-view" id="mmstview"></div>' +
    '<div class="mm-st-play"><button class="x-btn x-btn--icon" type="button" id="mmstplay" aria-label="Play or pause">▶</button>' +
    '<div class="mm-st-sc"><div class="mm-st-keys" id="mmstkeys" aria-hidden="true"></div><input type="range" id="mmstscrub" min="0" max="0" step="0.01" value="0" aria-label="Studio scrubber" /></div>' +
    '<span class="x-time" id="mmsttime">0:00</span></div>' +
    '<div class="mm-st-tl" id="mmsttl" aria-label="Timeline"></div>' +
    '<div class="mm-st-tools" id="mmsttools"></div>';
  document.body.appendChild(st);

  // one-line help at the top of every tab
  Array.prototype.forEach.call(P.panel.querySelectorAll("[data-ps]"), function (sec) {
    var k = sec.dataset.ps; if (!HELP[k]) return;
    var p = document.createElement("p"); p.className = "mm-st-help"; p.textContent = HELP[k]; sec.insertBefore(p, sec.firstChild);
  });

  var open = false, snap = null, n0 = 0, homes = {}, raf = 0;
  function park(el, key, into) {
    if (!el) return;
    if (!homes[key]) { homes[key] = document.createComment("mmst-" + key); el.parentNode.insertBefore(homes[key], el); }
    into.appendChild(el);
  }
  function unpark(el, key) { if (el && homes[key] && homes[key].parentNode) homes[key].parentNode.insertBefore(el, homes[key]); }
  function fmt(t) { t = Math.max(0, t || 0); var m = Math.floor(t / 60), s = t - m * 60; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); }
  function resize() { setTimeout(function () { try { window.dispatchEvent(new Event("resize")); H().drawNow(); H().layoutTL(); if (window.HSlayers) window.HSlayers.draw(); } catch (e) {} }, 30); }

  /* ---------- Work on ---------- */
  function objName(o) { return (P.names[o.type]) || (window.HSobjects && window.HSobjects.names && window.HSobjects.names[o.type]) || o.type; }
  function items() {
    var cs = window.chars || [], os = window.objs || [], out = [];
    cs.forEach(function (c, i) { out.push({ v: "c:" + i, g: "Characters", n: (c.name || "Character") + " · " + (+c.a).toFixed(1) + "–" + (+c.b).toFixed(1) + "s", kind: "char", ref: c }); });
    os.forEach(function (o, i) { if (!P.isPro(o)) out.push({ v: "o:" + i, g: "Objects", n: objName(o) + " · " + (+o.a).toFixed(1) + "–" + (+o.b).toFixed(1) + "s", kind: "obj", ref: o }); });
    os.forEach(function (o, i) { if (P.isPro(o)) out.push({ v: "o:" + i, g: "Layers (lights & effects)", n: objName(o) + " · " + (+o.a).toFixed(1) + "–" + (+o.b).toFixed(1) + "s", kind: "obj", ref: o }); });
    return out;
  }
  var whoSig = "", camMode = false;
  function curVal(list) {
    if (camMode) return "cam";
    var L = window.HSlayers && window.HSlayers.sel(); if (!L) return "";
    for (var i = 0; i < list.length; i++) if (list[i].ref === L.ref) return list[i].v;
    return "";
  }
  function fillWho(force) {
    var list = items(), sel = $("mmstwho"), v = curVal(list);
    var sig = list.map(function (x) { return x.v + x.n; }).join("|") + "#" + v;
    if (!force && sig === whoSig) return; whoSig = sig;
    var h = '<option value="">＋ Add a light, particles or effect</option>', g = null;
    list.forEach(function (x) { if (x.g !== g) { if (g) h += "</optgroup>"; g = x.g; h += '<optgroup label="' + esc(g) + '">'; } h += '<option value="' + x.v + '">' + esc(x.n) + "</option>"; });
    if (g) h += "</optgroup>";
    h += '<optgroup label="Camera"><option value="cam">🎥 Camera (whole video)</option></optgroup>';
    sel.innerHTML = h; sel.value = v;
  }
  function pick(v) {
    var list = items(), it = null; list.forEach(function (x) { if (x.v === v) it = x; });
    if (v === "cam") { camMode = true; try { window.HSlayers.deselect(true); } catch (e) {} P.setWho("cam"); }
    else if (it) { camMode = false; P.setWho("layer"); try { window.HSlayers.select(it.kind, it.ref, true); } catch (e) {} P.refresh(); }
    else { camMode = false; P.setWho("layer"); try { window.HSlayers.deselect(true); } catch (e) {} P.refresh(); }
    fillWho(true); keyMarks(true); updTabs(true);
  }
  $("mmstwho").addEventListener("change", function () { pick(this.value); });

  /* only the tools that belong to what you work on (owner, v63): character = keys, graph, Hero FX;
     effect layer = its own settings + keys; ready-made object = keys; camera = camera keys (shots); nothing picked = add layers */
  var TABS_FOR = { cam: ["keys", "graph"], char: ["keys", "graph", "hero"], fx: ["layer", "keys", "graph"], obj: ["keys", "graph"], none: ["lights", "parts", "vfx"] };
  var tabSig = "";
  function ctxKind() {
    if (camMode) return "cam";
    var L = window.HSlayers && window.HSlayers.sel(); if (!L || !L.ref) return "none";
    if (L.kind === "char") return "char";
    return P.isPro(L.ref) ? "fx" : "obj";
  }
  function updTabs(force) {
    var k = ctxKind(), ok = TABS_FOR[k], cur = P.tab();
    if (!force && tabSig === k + cur) return;
    Array.prototype.forEach.call(P.panel.querySelectorAll("[data-pt]"), function (b) { b.hidden = ok.indexOf(b.dataset.pt) < 0; });
    if (ok.indexOf(cur) < 0) P.showTab(ok[0]);
    tabSig = k + P.tab();
  }

  /* ---------- play / scrub / key marks ---------- */
  // pro.js calls MMSTUDIO.open() from the Pro button: open on whatever is selected on the timeline
  $("mmstplay").addEventListener("click", function () { var b = $("play"); if (b) b.click(); });
  $("mmstscrub").addEventListener("input", function () { try { H().editStart(); H().seek(+this.value); } catch (e) {} });
  var kSig = "";
  function keyMarks(force) {
    var box = $("mmstkeys"), h = H(); if (!h) return;
    var T = null; try { T = P.target(); } catch (e) {}
    var dur = Math.max(0.01, h.S.duration || 0), ts = [];
    if (T && T.kf) { var base = T.cam ? 0 : T.ref.a; P.allTimes(T.kf).forEach(function (t) { ts.push(base + t); }); }
    var sig = ts.join(",") + "|" + dur; if (!force && sig === kSig) return; kSig = sig;
    box.innerHTML = ts.filter(function (t) { return t >= 0 && t <= dur; }).map(function (t) { return '<s style="left:' + (t / dur * 100).toFixed(2) + '%"></s>'; }).join("");
  }
  var lastTxt = 0;
  function loop() {
    raf = 0; if (!open) return;
    var h = H();
    if (h) {
      var S = h.S, sc = $("mmstscrub"), d = +(S.duration || 0);
      if (+sc.max !== d) sc.max = d;
      if (document.activeElement !== sc) sc.value = S.time;
      var now = performance.now();
      if (now - lastTxt > 200) {
        lastTxt = now;
        $("mmsttime").textContent = fmt(S.time) + " / " + fmt(d);
        $("mmstplay").textContent = S.playing ? "❚❚" : "▶";
        fillWho(false); keyMarks(false); updTabs(false);
      }
    }
    raf = requestAnimationFrame(loop);
  }

  /* ---------- v64: undo / redo inside the studio session ---------- */
  function urSync(u, r) {
    if (!open) return;
    var U = window.HSundo; if (!U) return;
    if (u == null) { u = U.size(); r = U.rsize ? U.rsize() : 0; }
    $("mmstundo").disabled = !(u > n0); $("mmstredo").disabled = !(r > 0);
  }
  // undo/redo rebuilds chars/objs and clears the timeline selection: pick the same item again (by its place in the list)
  function urAfter() {
    if (!open) return;
    var v = $("mmstwho").value;
    try { if (window.HS3D && window.HS3D.mod && window.HS3D.mod()) window.HS3D.mod().invalidate(); } catch (e) {}
    var ok = v === "cam" || items().some(function (x) { return x.v === v; });
    var tab = P.tab();
    pick(ok ? v : "");
    try { if (TABS_FOR[ctxKind()].indexOf(tab) >= 0) { P.showTab(tab); updTabs(true); } } catch (e) {}
    try { H().drawNow(); } catch (e) {}
  }
  function urHook(on) {
    var U = window.HSundo; if (!U || !U.begin) return;
    if (on) { U.onSync = urSync; U.onStep = urAfter; U.begin(n0); urSync(); }
    else { U.onSync = null; U.onStep = null; U.end(); }
  }
  $("mmstundo").addEventListener("click", function (e) { e.stopPropagation(); try { window.HSundo.undo(); } catch (er) {} urSync(); });
  $("mmstredo").addEventListener("click", function (e) { e.stopPropagation(); try { window.HSundo.redo(); } catch (er) {} urSync(); });

  /* ---------- open / Done / cancel ---------- */
  function openStudio(want) {
    if (open) return;
    var h = H(); if (!h) return;
    if (!h.clips().length && !(window.chars || []).length) { toast("Add a video, a Blank Scene or a character first"); return; }
    try { h.editStart(); } catch (e) {}
    try { if (window.HSundo) { window.HSundo.flush(); n0 = window.HSundo.size(); snap = window.HSundo.snapshot(); } } catch (e) { snap = null; }
    open = true; st.hidden = false; document.body.classList.add("mm-studio");
    urHook(true);
    park($("stage"), "stage", $("mmstview"));
    try { if (window.HSplaceTL) window.HSplaceTL(); } catch (e) {} // v103: toolbars back inside #tlbox (the v96 landscape moved them out)
    park($("tlbox"), "tl", $("mmsttl"));
    park(P.panel, "panel", $("mmsttools"));
    camMode = !!(want && want.cam);
    if (want && want.ref) try { window.HSlayers.select(want.kind, want.ref, true); } catch (e) {}
    if (camMode) try { window.HSlayers.deselect(true); } catch (e) {}
    P.setWho(camMode ? "cam" : "layer"); P.on(true);
    updTabs(true); if (want && want.tab) { P.showTab(want.tab); updTabs(true); }
    fillWho(true); keyMarks(true); resize();
    if (!raf) raf = requestAnimationFrame(loop);
    // phone back button = ← (cancel): one history entry while the studio is open
    try { history.pushState({ mmst: 1 }, ""); pushed = true; } catch (e) { pushed = false; }
  }
  var pushed = false;
  window.addEventListener("popstate", function () { if (open && pushed) { pushed = false; cancel(); } });
  function closeStudio() {
    urHook(false);
    if (pushed) { pushed = false; try { history.back(); } catch (e) {} }
    open = false; st.hidden = true; document.body.classList.remove("mm-studio");
    try { if (H().S.playing) H().setPlaying(false); } catch (e) {}
    unpark($("stage"), "stage"); unpark($("tlbox"), "tl"); unpark(P.panel, "panel");
    try { if (window.HSplaceTL) window.HSplaceTL(); } catch (e) {}
    P.setWho("layer"); P.on(false); camMode = false;
    Array.prototype.forEach.call(P.panel.querySelectorAll("[data-pt]"), function (b) { b.hidden = false; });
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    try { H().drawTimeline(); if (window.HSlayers) window.HSlayers.draw(); } catch (e) {}
    resize();
  }
  function done() {
    try { if (window.HSundo) window.HSundo.commit(n0); } catch (e) {}
    closeStudio(); toast("Pro changes applied");
  }
  function cancel() {
    var changed = false;
    try { if (window.HSundo && snap) { window.HSundo.flush(); changed = window.HSundo.ser(window.HSundo.snapshot()) !== window.HSundo.ser(snap); if (changed) window.HSundo.cancel(n0, snap); } } catch (e) { if (window.console) console.error(e); }
    closeStudio();
    try { if (window.HS3D && window.HS3D.mod && window.HS3D.mod()) window.HS3D.mod().invalidate(); H().drawNow(); } catch (e) {}
    toast(changed ? "Pro changes discarded" : "Closed Pro studio");
  }
  $("mmstdone").addEventListener("click", done);
  $("mmstback").addEventListener("click", cancel);
  // Android back button / browser back while the studio is open = cancel
  document.addEventListener("keydown", function (e) { if (open && e.key === "Escape") { e.preventDefault(); cancel(); } });

  window.MMSTUDIO = { open: openStudio, done: done, cancel: cancel, undo: function () { $("mmstundo").click(); }, redo: function () { $("mmstredo").click(); }, isOpen: function () { return open; }, pick: pick, ctx: ctxKind };
})();
