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
  var GUIDE_URL = "guide/guide_1080p.mp4?v=129", POSTER = "guide/poster.jpg?v=129"; // v129: ?v= so phones never play the old cached guide
  // chapters (seconds) of guide/guide_1080p.mp4 — one per scene of the guide video
  // v130 (2026-12-29): re-recorded (5:14) with a new "Make Film" chapter
  // v129 (2026-12-27): guide re-recorded English-only (4:16) with a new "Multiple scenes" chapter
  var CHAPTERS = [
    { t: 0, k: "intro", en: "Welcome · the screen", te: "స్వాగతం · స్క్రీన్" },
    { t: 15.4, k: "add", en: "＋ Add a character", te: "క్యారెక్టర్ జోడించండి" },
    { t: 56.9, k: "animate", en: "◆ Animate: actions & steps", te: "యాక్షన్లు" },
    { t: 85.2, k: "edit", en: "✂ Edit the timeline", te: "టైమ్‌లైన్ ఎడిట్" },
    { t: 118.0, k: "scene", en: "🎥 Scene · 3D view & 3D Scene", te: "3D సీన్" },
    { t: 148.4, k: "story", en: "🎬 Story → Build Animation", te: "కథ → యానిమేషన్" },
    { t: 176.3, k: "scenes", en: "🎞 Multiple scenes", te: "చాలా సీన్లు" },
    { t: 217.8, k: "film", en: "🎬 Make Film", te: "సినిమా తయారీ" },
    { t: 270.9, k: "export", en: "📤 Export your video", te: "వీడియో ఎగుమతి" },
    { t: 295.8, k: "howto", en: "❓ How to? · watch again", te: "మళ్ళీ చూడండి" }];

  /* ------------------------------------------------------------------------------------------------ tips text */
  var TIPS = {
    // the 7 rail groups
    "rail-project": ["📁 Project: name, save, open and start a new project. Your drafts are kept on this phone.", "ప్రాజెక్ట్ సేవ్ / ఓపెన్ / కొత్తది"],
    "rail-add": ["＋ Add: a blank scene, a character, an object or your own video / photo. Start here.", "ఇక్కడ నుండి మొదలు పెట్టండి"],
    "rail-animate": ["◆ Animate: give a character actions (walk, wave, dance…), keyframes ◆ and the Pro studio.", "క్యారెక్టర్‌కి యాక్షన్లు ఇవ్వండి"],
    "rail-edit": ["✂ Edit: tap a bar on the timeline, then Split, Duplicate, Delete or Reverse it. Pinch − / + to zoom.", "టైమ్‌లైన్‌లో బార్ ట్యాప్ చేసి ఎడిట్ చేయండి"],
    "rail-scene": ["🎥 Scene: 2D / 3D view, camera, set, music, the 3D Studio and 🎭 3D Scene Script.", "3D వ్యూ, కెమెరా, మ్యూజిక్"],
    "rail-story": ["🎬 Story: paste or type a story (English / తెలుగు / Tenglish / Hindi) and tap 🎬 Build Animation, or 🎬 Make Film for a script with voices, music and MP4.", "కథ రాసి Build Animation నొక్కండి"],
    "rail-export": ["📤 Export: pick the size and tap Render to make your MP4 video, then save or share it.", "Render నొక్కి వీడియో సేవ్ చేయండి"],
    // always-visible rail buttons
    "play": ["▶ Play / ❚❚ Pause the video from the playhead.", "వీడియో ప్లే / పాజ్"],
    "tlundo": ["Undo: takes back your last change.", "చివరి మార్పు వెనక్కి"],
    "tlredo": ["Redo: brings back what Undo took away.", "Undo చేసింది మళ్ళీ తెస్తుంది"],
    "howto": ["❓ How to? opens the guide video any time. Watch it as many times as you like.", "గైడ్ వీడియో ఎప్పుడైనా చూడండి"],
    // tabs
    "tab-edit": ["Edit tab: size, position, speed and effects of the picked bar.", "ఎంచుకున్న బార్ సైజ్, పొజిషన్, స్పీడ్, ఎఫెక్ట్స్"],
    "tab-colour": ["Colour tab: brightness, contrast and colour looks for the picked clip.", "బ్రైట్‌నెస్, కాంట్రాస్ట్, రంగులు"],
    "tab-prompt": ["Prompt tab: write what should happen (\"Man walks and waves\") and it is turned into actions.", "ఏం జరగాలో రాయండి, అది యాక్షన్లుగా మారుతుంది"],
    "tab-script": ["Script tab: your story → scenes, people, voices. Then 🎬 Build Animation.", "మీ కథ → సీన్లు, పాత్రలు, వాయిస్‌లు"],
    "tab-director": ["Director: the plan of shots, camera and takes made from your story.", "కథ నుండి షాట్లు, కెమెరా ప్లాన్"],
    "tab-draw": ["Draw tab: draw on the video with your finger.", "వేలితో వీడియో మీద గీయండి"],
    "tab-music": ["Music tab: add music, sounds and voices; mute all voices here.", "మ్యూజిక్, సౌండ్స్, వాయిస్‌లు జోడించండి"],
    "tab-people": ["People tab: make a character (look, clothes, hair), then tap Done to put it on the stage.", "క్యారెక్టర్ తయారు చేసి Done నొక్కండి"],
    "tab-objects": ["Objects tab: props, places and backdrops (also Ramayana & Mahabharata).", "వస్తువులు, ప్రదేశాలు, బ్యాక్‌డ్రాప్‌లు"],
    "tab-export": ["Export tab: size 720p / 1080p, 16:9 or 9:16 Reels, then Render.", "సైజ్ ఎంచుకుని Render నొక్కండి"],
    "tab-studio3d": ["3D Studio: build a full 3D set and film it.", "పూర్తి 3D సెట్ తయారు చేసి షూట్ చేయండి"],
    // Project
    "pjchip": ["Tap the project name to rename it.", "పేరు మార్చడానికి ట్యాప్ చేయండి"],
    "pjnew1": ["＋ New project: starts fresh; the open one stays in Drafts.", "కొత్త ప్రాజెక్ట్; పాతది డ్రాఫ్ట్స్‌లో ఉంటుంది"],
    "godrafts": ["Drafts: your saved projects on this phone. Tap one to open it.", "ఈ ఫోన్‌లో సేవ్ అయిన ప్రాజెక్ట్‌లు"],
    // stage + timeline (every group)
    "vfull": ["⛶ Full screen video. ✕ or Back brings you back to the editor.", "ఫుల్ స్క్రీన్; ✕ / Back తో వెనక్కి"],
    "tlplay": ["▶ Play / ❚❚ Pause right on the timeline. Same as the green Play on the rail.", "టైమ్‌లైన్ మీదే Play / Pause"],
    "clipbar": ["Tap a bar to pick it, drag it to move it, drag its ends to trim it.", "బార్ ట్యాప్ చేసి ఎంచుకోండి, చివర్లు లాగి ట్రిమ్ చేయండి"],
    "addmusic": ["♪ Add music: pick a song or a sound for the video.", "వీడియోకి మ్యూజిక్ జోడించండి"],
    // Add
    "addvideo": ["+ Add Video: your own video or photo from the phone.", "ఫోన్ నుండి వీడియో / ఫోటో జోడించండి"],
    "blank": ["+ Blank Scene: an empty scene to put characters in.", "ఖాళీ సీన్ జోడించండి"],
    "addchar": ["+ Character: puts a person on the stage; drag it to move it.", "స్టేజ్ మీద క్యారెక్టర్ జోడించండి"],
    "addobj": ["+ Object: props, places and backdrops for the scene (Objects tab).", "వస్తువులు, ప్రదేశాలు జోడించండి"],
    "artrig": ["+ Art Rig: opens the Meera rig editor — Idle / Walk / Run / Slap, layers, keys. ← Mini Maker brings you back. Tap again to open.", "మీరా రిగ్ ఎడిటర్: లేయర్లు, కీలు. మళ్ళీ నొక్కితే ఓపెన్ అవుతుంది"],
    "v2aadd": ["🎞 Video → Animation: pick a video of a person and the moves are copied to a 3D character.", "వ్యక్తి వీడియో ఎంచుకోండి, మూవ్స్ క్యారెక్టర్‌కి కాపీ అవుతాయి"],
    // Animate
    "mmprobtn": ["⭐ Pro studio: keyframes, body sliders and camera moves for each character.", "కీఫ్రేమ్‌లు, బాడీ స్లైడర్లు, కెమెరా మూవ్స్"],
    "tlkey": ["◆ Key: saves the character's pose at the playhead (a keyframe).", "ఈ క్షణంలో పోజ్ సేవ్ అవుతుంది (కీఫ్రేమ్)"],
    "apply": ["Apply: turns your prompt into actions on the timeline.", "ప్రాంప్ట్‌ని యాక్షన్లుగా మార్చండి"],
    // Edit
    "zout": ["− zooms the timeline out. You can also pinch.", "టైమ్‌లైన్ జూమ్ అవుట్"],
    "zin": ["+ zooms the timeline in. You can also pinch.", "టైమ్‌లైన్ జూమ్ ఇన్"],
    "xsmany": ["👥 Group on stage: pick many characters / objects and move them together.", "చాలా వాటిని ఎంచుకుని కలిపి కదపండి"],
    "tlsplit": ["✂ Split: cuts the picked bar in two at the playhead.", "ప్లేహెడ్ దగ్గర బార్‌ని రెండుగా కట్ చేయండి"],
    "tldel": ["Delete: removes the picked bar. Undo brings it back.", "ఎంచుకున్న బార్ తొలగించండి"],
    "tldup": ["Duplicate: makes a copy of the picked bar.", "ఎంచుకున్న బార్ కాపీ"],
    "edopen": ["Show edit tools: Split, Speed, Reverse and more for the picked bar.", "మరిన్ని ఎడిట్ టూల్స్"],
    "slowmo": ["Slow-mo: mark where the slow motion starts and ends.", "స్లో మోషన్ మొదలు / ముగింపు"],
    // Scene
    "st3top": ["🧊 3D Studio: a full 3D set; it opens in landscape.", "పూర్తి 3D స్టూడియో"],
    "mm127open": ["🎭 3D Scene Script: write \"A turn to B, B walks to C\" and press ▶ to act it out in 3D.", "స్క్రిప్ట్ రాసి ▶ నొక్కండి, 3Dలో నటిస్తారు"],
    "v3_2d": ["2D: see the characters flat, like a cartoon.", "2D వ్యూ"],
    "v3_3d": ["3D: see the characters in 3D.", "3D వ్యూ"],
    // Story
    "mm125build": ["🎬 Build Animation makes the whole animation from your story: people, places, moves and voices.", "కథ నుండి పూర్తి యానిమేషన్ తయారవుతుంది"],
    // Export
    "render": ["Render makes the MP4. Keep the app open until it says “Your video is ready”.", "వీడియో రెడీ అయ్యే వరకు యాప్ ఓపెన్‌లో ఉంచండి"],
    "stop": ["Stop: stops the render.", "రెండర్ ఆపండి"],
    "appshare": ["Share: send the Mini Maker app to a friend.", "యాప్‌ని ఫ్రెండ్స్‌కి పంపండి"]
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
      ".mmtip small{display:block;margin-top:3px;font:500 12px/1.3 system-ui,'MM Indic',sans-serif;color:#3a3a3c}",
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
    for (var pass = 0; pass < 1 && !best; pass++) for (var i = 0; i < cand.length; i++) {
      var c = cand[i];
      var L = Math.max(m, Math.min(A.w - w - m, c.left)), T = Math.max(m, Math.min(A.h - h - m, c.top));
      var box = { left: L, top: T, width: w, height: h };
      if (overlap(box, r)) continue;                              // never on its own button
      if (pass === 0 && S && overlap(box, S)) continue;            // never on the video stage
      best = { s: c.s, left: L, top: T }; break;
    }
    if (!best && S) {
      // no side of the button is free of the stage (a button right under / beside the video): the free spot nearest to it
      var bd = 1e9;
      for (var yy = m; yy <= A.h - h - m; yy += 16) for (var xx = m; xx <= A.w - w - m; xx += 16) {
        var bx = { left: xx, top: yy, width: w, height: h };
        if (overlap(bx, S) || overlap(bx, r)) continue;
        var dd = Math.hypot(xx + w / 2 - cx, yy + h / 2 - cy);
        if (dd < bd) { bd = dd; best = { s: "near", left: xx, top: yy }; }
      }
    }
    if (!best) for (var i2 = 0; i2 < cand.length && !best; i2++) {   // a tiny screen: anywhere off its own button
      var c2 = cand[i2], L2 = Math.max(m, Math.min(A.w - w - m, c2.left)), T2 = Math.max(m, Math.min(A.h - h - m, c2.top));
      if (!overlap({ left: L2, top: T2, width: w, height: h }, r)) best = { s: c2.s, left: L2, top: T2 };
    }
    if (!best) best = { s: "below", left: Math.max(m, A.w - w - 70), top: m };
    tip.style.left = Math.round(best.left) + "px"; tip.style.top = Math.round(best.top) + "px";
    var ar = tip.querySelector("i");
    if (ar) {
      ar.style.cssText = "";
      if (best.s === "left") { ar.style.right = "-6px"; ar.style.top = Math.max(8, Math.min(h - 20, cy - best.top - 6)) + "px"; }
      else if (best.s === "right") { ar.style.left = "-6px"; ar.style.top = Math.max(8, Math.min(h - 20, cy - best.top - 6)) + "px"; }
      else if (best.s === "below") { ar.style.top = "-6px"; ar.style.left = Math.max(10, Math.min(w - 22, cx - best.left - 6)) + "px"; }
      else if (best.s === "near") { ar.style.display = "none"; }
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
  // which tip a tap opens: the rail groups, every tab and every tool button that has a tip (by id), and a few buttons
  // without an id (by their words: + Add Video, ♪ Add music, Slow-mo, a clip bar on the timeline)
  var BY_TEXT = [[/^\+\s*Add Video/i, "addvideo"], [/Add music/i, "addmusic"], [/^Slow-mo/i, "slowmo"]];
  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest("#mmtip,#mmguide,#mmtiplayer")) return;
    var el, k;
    if ((el = t.closest("#mmrail [data-rail]"))) k = "rail-" + el.dataset.rail;
    else if ((el = t.closest('.x-tabs [role="tab"]'))) { k = el.id; if (Date.now() - lastTip < 700 && cur) return; }  // the rail just opened its first tab
    else if ((el = t.closest("button,[role=button],label.x-btn"))) {
      if (el.id && TIPS[el.id]) k = el.id;
      else if (/^Clip \d/.test(el.getAttribute("aria-label") || "")) k = "clipbar";
      else { var tx = (el.textContent || "").trim(); for (var i = 0; i < BY_TEXT.length && !k; i++) if (BY_TEXT[i][0].test(tx)) k = BY_TEXT[i][1]; }
    }
    if (!k || !TIPS[k] || seen()[k] || tipsOff()) return;
    if (k === "howto") { mark(k); return; }   // the player itself explains it
    var anchor = el;
    setTimeout(function () { if (anchor.isConnected) showTip(k, anchor); }, 120);
  }
  // + Art Rig leaves the editor (location.href = art/rigedit.html), so a tip after the tap would never be seen: the FIRST
  // tap on it only shows its tip (capture phase, before the button's own onclick); the next tap opens the rig editor.
  var LEAVE = { artrig: 1 };
  function onClickCapture(e) {
    var t = e.target; if (!t || !t.closest) return;
    var el = t.closest("button"); if (!el || !LEAVE[el.id]) return;
    var k = el.id; if (!TIPS[k] || seen()[k] || tipsOff()) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    showTip(k, el);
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


  /* ------------------------------------------------------------------------------------------------ 4. Prompt → character actions */
  // The Prompt tab only knew effects (titles, fades, rain, colour looks, music): "Man walks and waves" was "didn't understand"
  // and nothing moved, although the tips and the guide say the prompt turns into actions. promptActs(line) finds the
  // character (by name / type word, else the one being edited, else the last one added) and appends one step per action word,
  // in the order written (Walk / Run go left→right, 4 s; others 3 s), after its own steps; its span grows to fit.
  var ACT_WORDS = [
    [/\bwalk(s|ed|ing)?\b|\bnadu(stu|chu|st|v)|నడ/i, "Walk"], [/\brun(s|ning)?\b|\bran\b|\bparigett|\bperigett|పరుగ|పరిగెత్త/i, "Run"],
    [/\bjump(s|ed|ing)?\b|\begur|ఎగుర|దూక/i, "Jump"], [/\bdanc(e|es|ed|ing)\b|\bstep(s)? vey|డాన్స|నాట్య/i, "Dance"],
    [/\bwav(e|es|ed|ing)\b|\btata\b|\bcheyyi oop|చేయి ఊప/i, "Wave"], [/\bclap(s|ped|ping)?\b|చప్పట్ల/i, "Clap"],
    [/\bpoint(s|ed|ing)?\b|చూపి/i, "Point"], [/\bnod(s|ded|ding)?\b/i, "Nod"], [/\bsit(s|ting)?( down)?\b|\bsat\b|\bkoorch|కూర్చ/i, "Sit down"],
    [/\bstand(s|ing)?( up)?\b|\bstood\b|\bnilabad|నిలబడ/i, "Stand"], [/\bthink(s|ing)?\b|ఆలోచ/i, "Think"], [/\blaugh(s|ed|ing)?\b|\bnavv|నవ్వ/i, "Laugh"],
    [/\bcr(y|ies|ied|ying)\b|\bedu(stu|ch)|ఏడ/i, "Cry"], [/\bpunch(es|ed|ing)?\b/i, "Punch"], [/\bkick(s|ed|ing)?\b|\bthann|తన్న/i, "Kick"],
    [/\bfl(y|ies|ying|ew)\b/i, "Fly"], [/\bcelebrat(e|es|ed|ing)\b/i, "Celebrate"], [/\bphone\b/i, "Phone call"], [/\bhi\b|\bhello\b|\bnamaste\b/i, "Hi"]];
  function promptActs(line) {
    var L = window.chars, txt = String(line || "").trim(); if (!txt || !L || !L.length) return 0;
    var found = [];
    ACT_WORDS.forEach(function (w) { var re = new RegExp(w[0].source, "gi"), m; while ((m = re.exec(txt))) found.push({ i: m.index, act: w[1] }); });
    if (!found.length) return 0;
    found.sort(function (a, b) { return a.i - b.i; });
    var seq = []; found.forEach(function (f) { if (!seq.length || seq[seq.length - 1] !== f.act) seq.push(f.act); });
    var people = L.filter(function (c) { return c && c.type === "person"; }); if (!people.length) return 0;
    var low = txt.toLowerCase(), c = null;
    people.forEach(function (p) { var nm = String(p.name || "").toLowerCase(), first = nm.split(/\s+/)[0]; if (!c && nm && (low.indexOf(nm) >= 0 || (first.length > 1 && new RegExp("\\b" + first.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(low)))) c = p; });
    if (!c) { try { var st = window.HSpeople && HSpeople.st && HSpeople.st(); if (st && st[2] >= 0 && L[st[2]] && L[st[2]].type === "person") c = L[st[2]]; } catch (e) {} }
    if (!c) c = people[people.length - 1];
    c.acts = c.acts || [];
    var at = 0; c.acts.forEach(function (s) { at = Math.max(at, +s.to || 0); });
    seq.forEach(function (a) {
      var d = a === "Walk" || a === "Run" ? 4 : 3;
      c.acts.push({ act: a, dir: a === "Walk" || a === "Run" || a === "Fly" ? (c.dir === "rl" ? "rl" : "lr") : "in", from: +at.toFixed(2), to: +(at + d).toFixed(2) });
      at += d;
    });
    c.b = Math.max(+c.b || 0, (+c.a || 0) + at);
    try { if (window.HSpeople) { HSpeople.list(); HSpeople.refresh(); } } catch (e) {}
    try { if (window.HS && HS.drawNow) HS.drawNow(); } catch (e) {}
    return seq.length;
  }

  /* ------------------------------------------------------------------------------------------------ boot */
  function mount() { css(); mountPlay(); mountHowto(); }
  function boot() {
    mount(); setInterval(mount, 1500);
    document.addEventListener("click", onClickCapture, true);
    document.addEventListener("click", onClick, false);
    window.addEventListener("keydown", onKey, false);
    window.addEventListener("resize", function () { if (cur) hideTip(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);

  window.MMGuide = { VERSION: VERSION, URL: GUIDE_URL, CHAPTERS: CHAPTERS, TIPS: TIPS, open: open, close: close, isOpen: isOpen, seek: seek,
    showTip: showTip, hideTip: hideTip, tip: function () { return cur; }, seen: seen, resetTips: function () { try { localStorage.removeItem(SEEN_KEY); } catch (e) {} },
    syncPlay: syncPlay, mount: mount, chapterOn: chapterOn, promptActs: promptActs };
})();
