/* Mini Maker v127.3 · guide.js (window.MMGuide)
   Owner 2026-12-26 (Tenglish): "prathi button / tool first time open chesinappudu chinna tip ravali; 2-5 min guide video
   1080p, multiple scenes lo app ela vadalo; 'How to?' button nunchi eppudaina, enni saarlaina chudochu."
   1. ▶ Play on the timeline (#tlplay): always visible in the timeline bar, toggles play / pause, the same as the app's
      own #play (it just presses #play, and follows its ▶ / ❚❚ state, so both always agree).
   2. First-open tips: one short tip the first time a rail group, a tab or a main tool is opened (seen-state in
      localStorage "mm-tips-seen"). ✕ closes it, Esc / Android Back close it (v125 popup manager: role=dialog), it hides
      by itself after a few seconds, it never covers the video stage and never blocks the app (only the small bubble
      takes taps). One tip at a time. "Show tips again" in the How to? player resets them.
   3. "❓ How to?" on the tool rail (always visible, with Play / Undo / Redo) opens the guide player: the 1080p guide
      video (guide/guide_1080p.mp4) + a chapter list (one per scene), ✕ Close / Esc / Back, replay any time. */
(function () {
  "use strict";
  var VERSION = "v127.3";
  var $ = function (id) { return document.getElementById(id); };
  var GUIDE_URL = "guide/guide_1080p.mp4", POSTER = "guide/poster.jpg";
  // chapters (seconds) of guide/guide_1080p.mp4 — one per scene of the guide video
  var CHAPTERS = [
    { t: 0, k: "intro", en: "Welcome · the screen", te: "స్వాగతం · స్క్రీన్" },
    { t: 13, k: "add", en: "＋ Add a character", te: "క్యారెక్టర్ జోడించండి" },
    { t: 48, k: "animate", en: "◆ Animate: actions & steps", te: "యాక్షన్లు" },
    { t: 84, k: "edit", en: "✂ Edit the timeline", te: "టైమ్‌లైన్ ఎడిట్" },
    { t: 116, k: "scene", en: "🎥 Scene · 3D view & 3D Scene", te: "3D సీన్" },
    { t: 158, k: "story", en: "🎬 Story → Build Animation", te: "కథ → యానిమేషన్" },
    { t: 196, k: "export", en: "📤 Export your video", te: "వీడియో ఎగుమతి" },
    { t: 222, k: "howto", en: "❓ How to? · watch again", te: "మళ్ళీ చూడండి" }];

  /* ------------------------------------------------------------------------------------------------ tips text */
  var TIPS = {
    "rail-project": ["📁 Project: name, save, open and start a new project. Your drafts are kept on this phone.", "ప్రాజెక్ట్ సేవ్ / ఓపెన్ / కొత్తది"],
    "rail-add": ["＋ Add: a blank scene, a character, an object or your own video / photo. Start here.", "ఇక్కడ నుండి మొదలు పెట్టండి"],
    "rail-animate": ["◆ Animate: give a character actions (walk, wave, dance…), keyframes ◆ and the Pro studio.", "క్యారెక్టర్‌కి యాక్షన్లు ఇవ్వండి"],
    "rail-edit": ["✂ Edit: tap a bar on the timeline, then Split, Duplicate, Delete or Reverse it. Pinch − / + to zoom.", "టైమ్‌లైన్‌లో బార్ ట్యాప్ చేసి ఎడిట్ చేయండి"],
    "rail-scene": ["🎥 Scene: 2D / 3D view, camera, set, music, the 3D Studio and 🎭 3D Scene Script.", "3D వ్యూ, కెమెరా, మ్యూజిక్"],
    "rail-story": ["🎬 Story: paste or type a story (English / తెలుగు / Tenglish / Hindi) and tap 🎬 Build Animation.", "కథ రాసి Build Animation నొక్కండి"],
    "rail-export": ["📤 Export: pick the size and tap Render to make your MP4 video, then save or share it.", "Render నొక్కి వీడియో సేవ్ చేయండి"],
    "tab-edit": ["Edit tab: size, position, speed and effects of the picked bar.", ""],
    "tab-colour": ["Colour tab: brightness, contrast and colour looks for the picked clip.", ""],
    "tab-prompt": ["Prompt tab: write what should happen (\"Man walks and waves\") and it is turned into actions.", ""],
    "tab-script": ["Script tab: your story → scenes, people, voices. Then 🎬 Build Animation.", ""],
    "tab-director": ["Director: the plan of shots, camera and takes made from your story.", ""],
    "tab-draw": ["Draw tab: draw on the video with your finger.", ""],
    "tab-music": ["Music tab: add music, sounds and voices; mute all voices here.", ""],
    "tab-people": ["People tab: make a character (look, clothes, hair), then tap Done to put it on the stage.", ""],
    "tab-objects": ["Objects tab: props, places and backdrops (also Ramayana & Mahabharata).", ""],
    "tab-export": ["Export tab: size 720p / 1080p, 16:9 or 9:16 Reels, then Render.", ""],
    "tab-studio3d": ["3D Studio: build a full 3D set and film it.", ""],
    "tlplay": ["▶ Play / ❚❚ Pause right on the timeline. Same as the green Play on the rail.", "టైమ్‌లైన్ మీదే Play / Pause"],
    "mm127open": ["🎭 3D Scene Script: write \"A turn to B, B walks to C\" and press ▶ to act it out in 3D.", ""],
    "mm125build": ["🎬 Build Animation makes the whole animation from your story: people, places, moves and voices.", ""],
    "render": ["Render makes the MP4. Keep the app open until it says “Your video is ready”.", ""],
    "mmprobtn": ["⭐ Pro studio: keyframes, body sliders and camera moves for each character.", ""],
    "v2aadd": ["🎞 Video → Animation: pick a video of a person and the moves are copied to a 3D character.", ""],
    "howto": ["❓ How to? opens the guide video any time. Watch it as many times as you like.", "గైడ్ వీడియో ఎప్పుడైనా చూడండి"]
  };
  var SEEN_KEY = "mm-tips-seen";
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function mark(k) { var s = seen(); s[k] = Date.now(); try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) {} }
  function tipsOff() { return !!window.__mmNoTips; }

  /* ------------------------------------------------------------------------------------------------ css */
  function css() {
    if ($("mmguidecss")) return;
    var s = document.createElement("style"); s.id = "mmguidecss";
    s.textContent = [
      // Play on the timeline: top-left corner of the timeline box, never hidden by a rail group
      "#tlplaywrap{position:sticky;top:0;left:0;height:0;overflow:visible;z-index:12;pointer-events:none}",
      "html body #tlplay{position:absolute;top:1px;left:8px;display:inline-flex !important;visibility:visible !important;align-items:center;justify-content:center;gap:3px;width:86px;min-width:86px;height:20px;min-height:20px;padding:0 6px;margin:0;border:0;border-radius:7px;background:#30d158;color:#000;font:700 11px/1 system-ui,sans-serif;cursor:pointer;pointer-events:auto;box-shadow:0 1px 4px rgba(0,0,0,.4)}",
      "html body #tlplay[aria-pressed=\"true\"]{background:#ffd60a}",
      "html body #tlplay:focus-visible{outline:3px solid #0a84ff}",
      // rail: How to? button (with Play / Undo / Redo), a little tighter so all 7 groups still fit a 412 px tall app
      "html body #mmrail .mmr-a > #tlundo,html body #mmrail .mmr-a > #tlredo{height:28px !important;min-height:28px !important}",
      "#mmrail .mmr-g{height:34px !important;min-height:34px !important}",
      "html body #mmrail .mmr-a > #howto{display:flex !important;align-items:center;justify-content:center;width:52px;height:28px;min-height:28px;margin:0;padding:0;border:0;border-radius:10px;background:#0a84ff;color:#fff;font:700 10.5px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap}",
      "html body #mmrail .mmr-a > #howto:focus-visible{outline:3px solid #ffd60a}",
      // tips layer (turns with the app while the phone is upright)
      "#mmtiplayer{position:fixed;inset:0;pointer-events:none;z-index:9000}",
      "body.x-rot #mmtiplayer{inset:auto;top:0;left:0;width:100vh;width:100dvh;height:100vw;transform-origin:top left;transform:rotate(90deg) translateY(-100%)}",
      ".mmtip{position:absolute;pointer-events:auto;box-sizing:border-box;width:236px;max-width:calc(100% - 16px);padding:9px 34px 9px 11px;border-radius:12px;background:#ffd60a;color:#000;font:600 13px/1.35 system-ui,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.45)}",
      ".mmtip small{display:block;margin-top:3px;font:500 12px/1.3 'Noto Sans Telugu',system-ui,sans-serif;color:#3a3a3c}",
      ".mmtip .mmtipx{position:absolute;top:4px;right:4px;width:26px;height:26px;min-width:26px;padding:0;border:0;border-radius:8px;background:rgba(0,0,0,.12);color:#000;font:700 14px/26px system-ui,sans-serif;cursor:pointer}",
      ".mmtip i{position:absolute;width:12px;height:12px;background:#ffd60a;transform:rotate(45deg)}",
      // guide player
      "#mmguide{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.78)}",
      "#mmguide[hidden]{display:none !important}",
      "body.x-rot #mmguide{inset:auto;top:0;left:0;width:100vh;width:100dvh;height:100vw;transform-origin:top left;transform:rotate(90deg) translateY(-100%)}",
      ".mmg-box{position:relative;display:flex;gap:10px;width:min(96%,1100px);max-height:94%;box-sizing:border-box;padding:10px;border-radius:14px;background:#1c1c1e;color:#fff;font:14px system-ui,sans-serif}",
      ".mmg-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px}",
      ".mmg-hd{display:flex;align-items:center;gap:8px;padding-right:44px}.mmg-hd h2{margin:0;font-size:16px;flex:1}",
      "#mmgvid{display:block;width:100%;max-height:calc(94vh - 70px);aspect-ratio:16/9;background:#000;border-radius:10px;object-fit:contain}",
      "body.x-rot #mmgvid{max-height:calc(94vw - 70px)}",
      ".mmg-side{flex:0 0 210px;display:flex;flex-direction:column;gap:4px;overflow-y:auto;max-height:calc(94vh - 20px)}",
      "body.x-rot .mmg-side{max-height:calc(94vw - 20px)}",
      ".mmg-side h3{margin:2px 0 2px;font-size:13px;color:#aeaeb2}",
      ".mmg-ch{display:flex;gap:6px;align-items:baseline;text-align:left;width:100%;padding:6px 8px;border:0;border-radius:8px;background:#2c2c2e;color:#fff;font:600 12.5px/1.25 system-ui,sans-serif;cursor:pointer}",
      ".mmg-ch b{flex:none;font:600 11px ui-monospace,monospace;color:#ffd60a}",
      ".mmg-ch.is-on{background:#ffd60a;color:#000}.mmg-ch.is-on b{color:#000}",
      ".mmg-row{display:flex;gap:6px;flex-wrap:wrap}",
      ".mmg-row button{border:0;border-radius:8px;background:#3a3a3c;color:#fff;padding:6px 10px;font:600 12.5px system-ui,sans-serif;cursor:pointer;min-height:30px}",
      "#mmgx{position:absolute;top:8px;right:8px;width:36px;height:36px;min-width:36px;padding:0;border:0;border-radius:10px;background:#3a3a3c;color:#fff;font:700 17px/36px system-ui,sans-serif;cursor:pointer;z-index:2}",
      "#mmgerr{margin:0;color:#ff9f0a;font-size:12.5px}",
      "@media (max-height:500px){.mmg-side{flex-basis:170px}.mmg-ch{padding:4px 6px;font-size:11.5px}}",
      "body.x-rot .mmg-side{flex-basis:170px}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------------------------------------ 1. Play on the timeline */
  function isPlaying() { var p = $("play"); return !!p && /❚/.test(p.textContent); }
  function syncPlay() {
    var b = $("tlplay"); if (!b) return;
    var on = isPlaying(), t = on ? "❚❚ Pause" : "▶ Play";
    if (b.textContent !== t) b.textContent = t;
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "Pause (timeline)" : "Play (timeline)");
  }
  var playObs = null;
  function mountPlay() {
    // the timeline box itself (its toolbar lives in the Edit group since v125, so it is hidden in the other groups):
    // the button sits in the empty top-left corner (left of the time ruler, above the row names), sticky while it scrolls
    var box = $("tlbox"), p = $("play"); if (!box || !p) return false;
    var w = $("tlplaywrap");
    if (!w) { w = document.createElement("div"); w.id = "tlplaywrap"; }
    if (w.parentNode !== box || box.firstElementChild !== w) box.insertBefore(w, box.firstChild);
    var bar = w;
    var b = $("tlplay");
    if (!b) {
      b = document.createElement("button"); b.type = "button"; b.id = "tlplay"; b.className = "x-btn x-btn--small";
      b.title = "Play / Pause";
      b.addEventListener("click", function (e) { e.preventDefault(); var pp = $("play"); if (pp) pp.click(); setTimeout(syncPlay, 0); });
    }
    if (b.parentNode !== bar || bar.firstElementChild !== b) bar.insertBefore(b, bar.firstChild);
    if (!playObs || playObs.el !== p) {
      if (playObs) playObs.disconnect();
      playObs = new MutationObserver(syncPlay); playObs.observe(p, { childList: true, characterData: true, subtree: true }); playObs.el = p;
    }
    syncPlay();
    return true;
  }

  /* ------------------------------------------------------------------------------------------------ 2. tips */
  function layer() {
    var l = $("mmtiplayer");
    if (!l) { l = document.createElement("div"); l.id = "mmtiplayer"; document.body.appendChild(l); }
    return l;
  }
  function lr(el) { return (window.HS && HS.lrect) ? HS.lrect(el) : el.getBoundingClientRect(); }
  function appSize() { var rot = document.body.classList.contains("x-rot"); return rot ? { w: innerHeight, h: innerWidth } : { w: innerWidth, h: innerHeight }; }
  function vis(el) { if (!el || !el.isConnected) return false; var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return false; return el.getClientRects().length > 0; }
  var cur = null, curTimer = 0, lastTip = 0;
  function hideTip() {
    clearTimeout(curTimer);
    if (cur) { var c = cur; cur = null; c.hidden = true; setTimeout(function () { if (c.parentNode) c.remove(); }, 0); }
  }
  function overlap(a, b) { return a.left < b.left + b.width && a.left + a.width > b.left && a.top < b.top + b.height && a.top + a.height > b.top; }
  function place(tip, anchor) {
    var A = appSize(), r = lr(anchor), w = tip.offsetWidth, h = tip.offsetHeight, m = 8, gap = 10;
    var st = $("stage"), S = st && vis(st) ? lr(st) : null;
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var cand = [
      { s: "left", left: r.left - w - gap, top: cy - h / 2 },
      { s: "below", left: cx - w / 2, top: r.top + r.height + gap },
      { s: "above", left: cx - w / 2, top: r.top - h - gap },
      { s: "right", left: r.left + r.width + gap, top: cy - h / 2 }];
    var best = null;
    for (var pass = 0; pass < 2 && !best; pass++) for (var i = 0; i < cand.length; i++) {
      var c = cand[i];
      var L = Math.max(m, Math.min(A.w - w - m, c.left)), T = Math.max(m, Math.min(A.h - h - m, c.top));
      var box = { left: L, top: T, width: w, height: h };
      if (overlap(box, r)) continue;                              // never on its own button
      if (pass === 0 && S && overlap(box, S)) continue;            // never on the video stage
      best = { s: c.s, left: L, top: T }; break;
    }
    if (!best) best = { s: "below", left: Math.max(m, A.w - w - 70), top: m };
    tip.style.left = Math.round(best.left) + "px"; tip.style.top = Math.round(best.top) + "px";
    var ar = tip.querySelector("i");
    if (ar) {
      ar.style.cssText = "";
      if (best.s === "left") { ar.style.right = "-6px"; ar.style.top = Math.max(8, Math.min(h - 20, cy - best.top - 6)) + "px"; }
      else if (best.s === "right") { ar.style.left = "-6px"; ar.style.top = Math.max(8, Math.min(h - 20, cy - best.top - 6)) + "px"; }
      else if (best.s === "below") { ar.style.top = "-6px"; ar.style.left = Math.max(10, Math.min(w - 22, cx - best.left - 6)) + "px"; }
      else { ar.style.bottom = "-6px"; ar.style.left = Math.max(10, Math.min(w - 22, cx - best.left - 6)) + "px"; }
    }
    return best.s;
  }
  function showTip(k, anchor, force) {
    var t = TIPS[k]; if (!t) return null;
    if (!force && (tipsOff() || seen()[k])) return null;
    if (!anchor || !vis(anchor)) return null;
    hideTip(); mark(k);
    var d = document.createElement("div"); d.className = "mmtip"; d.id = "mmtip"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Tip");
    d.setAttribute("data-tip", k);
    d.innerHTML = "<i></i><span></span>" + (t[1] ? "<small></small>" : "") + '<button type="button" class="mmtipx mm125x" aria-label="Close tip" title="Close">✕</button>';
    d.querySelector("span").textContent = t[0]; if (t[1]) d.querySelector("small").textContent = t[1];
    d.querySelector(".mmtipx").addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); hideTip(); });
    d.addEventListener("click", function (e) { if (e.target === d) hideTip(); });   // v125 Esc / Back close = a click on the box
    d.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    layer().appendChild(d); cur = d; lastTip = Date.now();
    d.__side = place(d, anchor);
    curTimer = setTimeout(hideTip, 9000);
    return d;
  }
  // which tip a tap opens: rail group buttons, tabs and the main tools
  var TOOL_IDS = ["tlplay", "mm127open", "mm125build", "render", "mmprobtn", "v2aadd", "howto"];
  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest("#mmtip,#mmguide")) return;
    var el, k;
    if ((el = t.closest("#mmrail [data-rail]"))) k = "rail-" + el.dataset.rail;
    else if ((el = t.closest('.x-tabs [role="tab"]'))) { k = el.id; if (Date.now() - lastTip < 700 && cur) return; }  // the rail just opened its first tab
    else { for (var i = 0; i < TOOL_IDS.length && !k; i++) { var b = t.closest("#" + TOOL_IDS[i]); if (b) { el = b; k = TOOL_IDS[i]; } } }
    if (!k || !TIPS[k] || seen()[k] || tipsOff()) return;
    if (k === "howto") { mark(k); return; }   // the player itself explains it
    var anchor = el;
    setTimeout(function () { showTip(k, anchor); }, 120);
  }
  // Esc closes the tip when no other popup is open (v125 also does it, the tip is a role=dialog)
  function onKey(e) { if ((e.key === "Escape" || e.key === "Esc") && cur && !(window.MM125 && MM125.top && MM125.top())) hideTip(); }

  /* ------------------------------------------------------------------------------------------------ 3. How to? + guide player */
  function mountHowto() {
    var a = $("mmrail-a"); if (!a) return false;
    var b = $("howto");
    if (!b) {
      b = document.createElement("button"); b.type = "button"; b.id = "howto"; b.textContent = "How to?";
      b.setAttribute("aria-label", "How to? · watch the guide video"); b.title = "How to use Mini Maker · guide video";
      b.addEventListener("click", function (e) { e.preventDefault(); open(); });
    }
    if (b.parentNode !== a || a.lastElementChild !== b) a.appendChild(b);
    return true;
  }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function player() {
    var g = $("mmguide"); if (g) return g;
    g = document.createElement("div"); g.id = "mmguide"; g.hidden = true;
    g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); g.setAttribute("aria-label", "How to use Mini Maker");
    g.innerHTML = '<div class="mmg-box"><button type="button" id="mmgx" class="mm125x" aria-label="Close the guide" title="Close">✕</button>' +
      '<div class="mmg-main"><div class="mmg-hd"><h2>❓ How to use Mini Maker</h2></div>' +
      '<video id="mmgvid" controls playsinline preload="metadata"></video><p id="mmgerr" hidden></p>' +
      '<div class="mmg-row"><button type="button" id="mmgreplay">⟲ Watch from the start</button><button type="button" id="mmgtips">💡 Show tips again</button></div></div>' +
      '<div class="mmg-side"><h3>Chapters · అధ్యాయాలు</h3>' + CHAPTERS.map(function (c, i) {
        return '<button type="button" class="mmg-ch" data-ch="' + i + '"><b>' + fmt(c.t) + '</b><span></span></button>';
      }).join("") + "</div></div>";
    document.body.appendChild(g);
    [].forEach.call(g.querySelectorAll(".mmg-ch"), function (b) { var c = CHAPTERS[+b.dataset.ch]; b.querySelector("span").textContent = c.en; b.title = c.te; b.setAttribute("aria-label", "Chapter " + fmt(c.t) + " " + c.en); });
    var v = g.querySelector("#mmgvid");
    v.poster = POSTER;
    v.addEventListener("timeupdate", function () { chapterOn(v.currentTime); });
    v.addEventListener("error", function () { var p = $("mmgerr"); if (p) { p.hidden = false; p.textContent = "The guide video could not load. Check the internet and tap ⟲ Watch from the start."; } });
    v.addEventListener("loadeddata", function () { var p = $("mmgerr"); if (p) p.hidden = true; });
    g.querySelector("#mmgx").addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); close(); });
    g.addEventListener("click", function (e) { if (e.target === g) close(); });  // backdrop / v125 Esc + Back
    g.querySelector("#mmgreplay").addEventListener("click", function () { seek(0); });
    g.querySelector("#mmgtips").addEventListener("click", function () { try { localStorage.removeItem(SEEN_KEY); } catch (e) {} this.textContent = "💡 Tips will show again"; });
    g.querySelector(".mmg-side").addEventListener("click", function (e) { var b = e.target.closest(".mmg-ch"); if (b) seek(CHAPTERS[+b.dataset.ch].t); });
    return g;
  }
  function chapterOn(t) {
    var i = 0; for (var j = 0; j < CHAPTERS.length; j++) if (t + 0.25 >= CHAPTERS[j].t) i = j;
    [].forEach.call(document.querySelectorAll("#mmguide .mmg-ch"), function (b) { b.classList.toggle("is-on", +b.dataset.ch === i); });
    return i;
  }
  function vid() { return $("mmgvid"); }
  function srcOn(v) { if (!v.getAttribute("src")) { v.src = GUIDE_URL; try { v.load(); } catch (e) {} } }
  function seek(t) {
    var v = vid(); if (!v) return; srcOn(v);
    var go = function () { try { v.currentTime = t; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () {}); chapterOn(t); };
    if (v.readyState >= 1) go(); else v.addEventListener("loadedmetadata", go, { once: true });
  }
  function open(t) {
    hideTip(); hideTip();
    var g = player(); g.hidden = false;
    try { if (isPlaying()) $("play").click(); } catch (e) {}   // the app's own playback pauses while the guide plays
    seek(typeof t === "number" ? t : 0);
    setTimeout(function () { var x = $("mmgx"); if (x) try { x.focus({ preventScroll: true }); } catch (e) {} }, 50);
    return g;
  }
  function close() {
    var g = $("mmguide"); if (!g) return false;
    var v = vid(); if (v) try { v.pause(); } catch (e) {}
    g.hidden = true;
    var b = $("howto"); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }
  function isOpen() { var g = $("mmguide"); return !!g && !g.hidden; }
  // a hidden player (closed by v125's fallback) must stop its sound too
  setInterval(function () { var g = $("mmguide"), v = vid(); if (g && g.hidden && v && !v.paused) try { v.pause(); } catch (e) {} }, 700);

  /* ------------------------------------------------------------------------------------------------ boot */
  function mount() { css(); mountPlay(); mountHowto(); }
  function boot() {
    mount(); setInterval(mount, 1500);
    document.addEventListener("click", onClick, false);
    window.addEventListener("keydown", onKey, false);
    window.addEventListener("resize", function () { if (cur) hideTip(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);

  window.MMGuide = { VERSION: VERSION, URL: GUIDE_URL, CHAPTERS: CHAPTERS, TIPS: TIPS, open: open, close: close, isOpen: isOpen, seek: seek,
    showTip: showTip, hideTip: hideTip, tip: function () { return cur; }, seen: seen, resetTips: function () { try { localStorage.removeItem(SEEN_KEY); } catch (e) {} },
    syncPlay: syncPlay, mount: mount, chapterOn: chapterOn };
})();
