/* Mini Maker v130 · 🎬 Make Film (Story group). One screen that turns a story into a finished film:
   1 story: a Mahabharatam scene (stories/film/plan.json; text in English and Telugu, any other language reads the English
     words) or the user's own story ("Name: line" per line, other lines = narrator, "# Title" starts a new scene)
   2 cast: every speaker is an Art Rig 2 character (art/rig2, 33: Meera + Mahabharatam + Ramayana + everyday)
   3 language + a voice per character (Piper voices of tts.js, real audio made on the phone, remembered per character)
   4 Make film = voices + background music (made here, ducked under speech) + subtitles, then ▶ Preview and ⬇ Export MP4
     (WebCodecs H.264 + AAC/Opus into MP4 with studio/lib/mp4.js; frame-exact: preview = export).
   Everything is free and offline once the voice is downloaded; nothing is invented: no voice = an error, never a silent film.
   API window.MMFILM: open(), close(), state(), build(), play(), pause(), seek(t), exportMp4(), frame(t), last. */
(function () {
  "use strict";
  var W = 1280, H = 720, FPS = 24, SR = 48000;
  var $ = function (id) { return document.getElementById(id); };
  var PLAN = null, FILM = null, MIX = null, LAST = null, BUSY = false;
  var ST = { src: "0", own: "", lang: "en", rig: {}, voice: {}, music: true, subs: true };
  try { var sv = JSON.parse(localStorage.getItem("mm-v130-film") || "null"); if (sv) { ST.src = sv.src || "0"; ST.own = sv.own || ""; ST.lang = sv.lang || "en"; ST.rig = sv.rig || {}; ST.music = sv.music !== false; ST.subs = sv.subs !== false; } } catch (e) {}
  function save() { try { localStorage.setItem("mm-v130-film", JSON.stringify({ src: ST.src, own: ST.own, lang: ST.lang, rig: ST.rig, music: ST.music, subs: ST.subs })); } catch (e) {} }
  function toast(m) { try { if (window.HS && window.HS.toast) return window.HS.toast(m); } catch (e) {} var s = $("mmf-st"); if (s) s.textContent = m; }
  function status(m) { var s = $("mmf-st"); if (s) s.textContent = m; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function script(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { no(new Error("couldn't load " + src)); }; document.head.appendChild(s); }); }
  function deps() {
    var p = window.MMRIG2 ? Promise.resolve() : (window.MMRIG2_CAST ? Promise.resolve() : script("art/rig2/cast.js")).then(function () { return script("art/rig2/artrig2.js"); });
    return p.then(function () { return PLAN || fetch("stories/film/plan.json").then(function (r) { if (!r.ok) throw new Error("story file " + r.status); return r.json(); }).then(function (j) { PLAN = j; return j; }); })
      .then(function () { var f = document.fonts; return f && f.load ? Promise.all([f.load("600 32px 'MM Indic'", "తెలుగు"), f.load("600 32px 'MM Indic'", "हिन्दी")]).catch(function () {}) : null; })
      .then(function () { return new Promise(function (ok) { var n = 0; (function w() { if (window.MMRIG2.CAST.every(function (c) { return window.MMRIG2.load(c.id).ok; }) || n++ > 100) ok(); else setTimeout(w, 50); })(); }); });
  }
  // ------------------------------------------------------------------ story (generic shape)
  // {title, scenes:[{title, sub, narr, place, pos:{name:x}, shots:[{who, text, action, expression, camera, shot, vfx}]}]}
  function textLang() { return ST.lang === "te" ? "te" : "en"; }
  function fromPlan(i) {
    var s = PLAN.scenes[i], te = textLang() === "te", pos = Object.assign({}, s.positions);
    var shots = s.shots.map(function (x) { return { who: x.who, text: (te ? x.say : x.say_en) || "", action: x.action, expression: x.expression, camera: x.camera, shot: x.shot, vfx: x.vfx }; });
    shots.forEach(function (x) { if (x.who && pos[x.who] == null) { pos[x.who] = 0.85; } });
    return { title: te ? s.title_te : s.title_en, sub: te ? s.title_en.replace(/^\d+ · /, "") : "", narr: te ? s.narr_te : s.narr_en, place: s.place, pos: pos, shots: shots };
  }
  function parseOwn(txt) {
    var scenes = [], cur = null;
    function sc(title) { var pl = "hastinapura", dv = null, mm = String(title || "").match(/\s*@(car|కారు)(-stop|-ఆగింది)?(?::\s*(.+))?\s*$/i), stp = false; if (mm) { pl = "car"; stp = !!mm[2]; dv = mm[3] ? mm[3].trim() : null; title = title.slice(0, mm.index).trim(); } cur = { title: title || "", sub: "", narr: "", place: pl, drv: dv, stop: stp, pos: {}, shots: [] }; scenes.push(cur); }
    var EMO = [[/^(sad|cry|crying|worried|upset|బాధ|బాధగా|దుఃఖం|ఏడుపు)$/i, "Sad"], [/^(happy|smile|laugh|laughing|నవ్వు|సంతోషం|సంతోషంగా)$/i, "Happy"]];
    String(txt || "").split(/\r?\n/).forEach(function (raw) {
      var l = raw.trim(); if (!l) return;
      if (/^#/.test(l)) { sc(l.replace(/^#+\s*/, "")); return; }
      if (!cur) sc("");
      var m = l.match(/^([^:：]{1,24})[:：]\s*(.+)$/);
      if (m && !/^(narrator|కథకుడు)$/i.test(m[1].trim())) { var who = m[1].trim(), ex = "", em = who.match(/\s*[(（]([^)）]+)[)）]\s*$/); if (em) { who = who.slice(0, em.index).trim(); EMO.forEach(function (q) { if (q[0].test(em[1].trim())) ex = q[1]; }); } cur.shots.push({ who: who, text: m[2].trim(), expression: ex, action: cur.shots.length ? "" : "Hi", camera: ["push_in", "", "pull_out", ""][cur.shots.length % 4], shot: ["mid", "full", "mid", "wide"][cur.shots.length % 4] }); cur.pos[who] = 1; }
      else { var t = m ? m[2].trim() : l; if (!cur.shots.length) cur.narr = (cur.narr ? cur.narr + " " : "") + t; else cur.shots.push({ who: "", text: t, narr: 1, shot: "wide" }); }
    });
    scenes = scenes.filter(function (s) { return s.narr || s.shots.length; });
    scenes.forEach(function (s, k) {
      var names = Object.keys(s.pos).slice(0, 5); s.pos = {};
      names.forEach(function (n, i) { s.pos[n] = names.length === 1 ? 0.5 : 0.18 + 0.64 * i / (names.length - 1); });
      s.shots = s.shots.filter(function (x) { return !x.who || s.pos[x.who] != null; });
      if (!s.title) s.title = scenes.length > 1 ? (textLang() === "te" ? "దృశ్యం " : "Scene ") + (k + 1) : (textLang() === "te" ? "నా కథ" : "My story");
    });
    return scenes;
  }
  function story() {
    if (ST.src === "own") return { title: "My story", scenes: parseOwn(ST.own) };
    var i = +ST.src || 0; return { title: PLAN.title, scenes: [fromPlan(i)] };
  }
  function speakers(S) { var a = []; S.scenes.forEach(function (s) { if (s.narr && a.indexOf("Narrator") < 0) a.push("Narrator"); s.shots.forEach(function (x) { var w = x.who || "Narrator"; if (a.indexOf(w) < 0) a.push(w); }); Object.keys(s.pos).forEach(function (n) { if (a.indexOf(n) < 0) a.push(n); }); }); return a; }
  // Art Rig character of a speaker: chosen, else the cast entry with that name, else an unused everyday / art character
  function rigOf(name, S) {
    var R = window.MMRIG2; if (ST.rig[name] && R.find(ST.rig[name])) return ST.rig[name];
    var f = R.find(name); if (f) return f.id;
    var used = speakers(S).map(function (n) { return ST.rig[n] || (R.find(n) || {}).id; }), free = R.CAST.filter(function (c) { return (c.grp === "art" || c.grp === "app") && used.indexOf(c.id) < 0; });
    var pool = free.length ? free : R.CAST, k = speakers(S).filter(function (n) { return n !== "Narrator" && !R.find(n) && !ST.rig[n]; }).indexOf(name);
    return pool[Math.max(0, k) % pool.length].id;
  }
  function typeOf(name, S) { if (name === "Narrator") return "man"; var c = window.MMRIG2.find(rigOf(name, S)); return (c && c.type) || "man"; }
  function voiceOf(name, S) { var T = window.MMTTS; if (!T) return ""; return (ST.voice[ST.lang] && ST.voice[ST.lang][name]) || T.chosen(ST.lang, name) || T.pick(ST.lang, typeOf(name, S), name); }
  // speakers that share one voice model get a small pitch step each, so two men never sound the same
  function pitchOf(name, S) {
    var v = voiceOf(name, S), same = speakers(S).filter(function (n) { return voiceOf(n, S) === v; }), k = same.indexOf(name);
    return [1, 0.92, 1.08, 0.86, 1.14, 0.96, 1.04][k % 7] * (window.MMTTS ? window.MMTTS.forType(typeOf(name, S)).rate : 1);
  }
  // ------------------------------------------------------------------ drawing (deterministic: frame(t) = the film at t)
  var PAL = { hastinapura: ["#f6d58e", "#e9a75a", "#7a3e1d", "palace"], ayodhya: ["#bfe3f5", "#f3d9a4", "#8a5a2b", "palace"], forest: ["#cfe8b0", "#7fb069", "#3e5c2a", "trees"],
    ashram: ["#e8f0c8", "#a5c27a", "#6b4f2a", "trees"], kurukshetra: ["#f2c27b", "#d0794a", "#6d4a2b", "field"] };
  // v131 · car scenes ("# Title @car" or "@car:Name" = who drives): road, city and trees passing, a luxury car (two-tone, upright chrome grille)
  function roadBg(g, t) {
    t = t || 0; var i, sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, "#9fd3f2"); sk.addColorStop(0.65, "#e8f2f7"); g.fillStyle = sk; g.fillRect(-W, -H, W * 3, H * 3);
    var o1 = (t * 40) % 260; g.fillStyle = "rgba(90,110,130,.35)"; for (i = -4; i < 10; i++) { var bx = i * 260 - o1, bh = 120 + (Math.abs(i * 73) % 140); g.fillRect(bx, 470 - bh, 120, bh); g.fillRect(bx + 140, 470 - bh * 0.7, 90, bh * 0.7); }
    var o2 = (t * 520) % 340; for (i = -3; i < 7; i++) { var tx = i * 340 - o2; g.fillStyle = "rgba(80,55,30,.8)"; g.fillRect(tx - 8, 380, 16, 110); g.fillStyle = "rgba(50,120,50,.85)"; g.beginPath(); g.ellipse(tx, 370, 55, 70, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#8d9399"; g.fillRect(-W, 490, W * 3, 20); g.fillStyle = "#3a3d42"; g.fillRect(-W, 510, W * 3, H);
    var o3 = (t * 900) % 200; g.fillStyle = "#f5f5f5"; for (i = -4; i < 10; i++) g.fillRect(i * 200 - o3, 640, 100, 10);
  }
  var CAR = { cx: W / 2, front: 105, rear: -150 };
  function carInterior(g, t) { var cx = CAR.cx, b = 2 * Math.sin(t * 9); g.fillStyle = "#e8dcc6"; g.fillRect(cx - 300, 345 + b, 525, 125); g.fillStyle = "#cbb894"; g.fillRect(cx - 245, 380 + b, 70, 95); g.fillRect(cx + 30, 380 + b, 70, 95); }
  function carBody(g, t) {
    var cx = CAR.cx, b = 2 * Math.sin(t * 9), i; g.save(); g.translate(0, b);
    g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(cx, 628 - b, 500, 22, 0, 0, Math.PI * 2); g.fill();
    // steering wheel in front of the driver
    g.strokeStyle = "#2b2b2b"; g.lineWidth = 9; g.beginPath(); g.ellipse(cx + CAR.front + 70, 448, 12, 34, -0.3, 0, Math.PI * 2); g.stroke();
    // upper body (dark) with the two side windows cut out (even-odd)
    g.beginPath(); g.moveTo(cx - 470, 478); g.lineTo(cx - 335, 470); g.quadraticCurveTo(cx - 300, 345, cx - 230, 332); g.lineTo(cx + 140, 332); g.quadraticCurveTo(cx + 200, 340, cx + 265, 470); g.lineTo(cx + 465, 478); g.lineTo(cx + 465, 500); g.lineTo(cx - 470, 500); g.closePath();
    g.moveTo(cx - 300, 462); g.lineTo(cx - 30, 462); g.lineTo(cx - 30, 352); g.lineTo(cx - 240, 352); g.quadraticCurveTo(cx - 285, 365, cx - 300, 462); g.closePath();
    g.moveTo(cx - 5, 462); g.lineTo(cx + 240, 462); g.quadraticCurveTo(cx + 190, 360, cx + 135, 352); g.lineTo(cx - 5, 352); g.closePath();
    g.fillStyle = "#16181d"; g.fill("evenodd");
    g.fillStyle = "rgba(160,200,230,.16)"; g.fillRect(cx - 300, 352, 270, 110); g.fillRect(cx - 5, 352, 245, 110);
    // lower body (silver), chrome line, grille, lights
    g.fillStyle = "#c9ccd1"; g.beginPath(); g.moveTo(cx - 472, 500); g.lineTo(cx + 468, 500); g.lineTo(cx + 470, 560); g.quadraticCurveTo(cx + 470, 590, cx + 440, 592); g.lineTo(cx - 445, 592); g.quadraticCurveTo(cx - 474, 590, cx - 472, 560); g.closePath(); g.fill();
    g.fillStyle = "#eef0f3"; g.fillRect(cx - 470, 497, 938, 6);
    g.fillStyle = "#dfe3e8"; g.fillRect(cx + 450, 470, 22, 92); g.strokeStyle = "#8a9099"; g.lineWidth = 2; for (i = 0; i < 6; i++) { g.beginPath(); g.moveTo(cx + 454 + i * 3, 474); g.lineTo(cx + 454 + i * 3, 558); g.stroke(); }
    g.fillStyle = "#fff8d6"; g.fillRect(cx + 430, 505, 20, 16); g.fillStyle = "#c62828"; g.fillRect(cx - 472, 505, 10, 18);
    g.strokeStyle = "#9aa0a8"; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 20, 352); g.lineTo(cx - 20, 585); g.stroke(); g.beginPath(); g.moveTo(cx + 255, 470); g.lineTo(cx + 255, 585); g.stroke();
    [cx - 310, cx + 300].forEach(function (wx) { g.fillStyle = "#111"; g.beginPath(); g.arc(wx, 585 - b, 62, 0, Math.PI * 2); g.fill(); g.fillStyle = "#cfd3d8"; g.beginPath(); g.arc(wx, 585 - b, 38, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#7b818a"; g.lineWidth = 5; for (var k = 0; k < 5; k++) { var a = t * 14 + k * Math.PI * 2 / 5; g.beginPath(); g.moveTo(wx, 585 - b); g.lineTo(wx + Math.cos(a) * 36, 585 - b + Math.sin(a) * 36); g.stroke(); } });
    g.restore();
  }
  function bg(g, place, t) {
    if (place === "car") { roadBg(g, t); return; }
    var p = PAL[place] || PAL.hastinapura, sk = g.createLinearGradient(0, 0, 0, H), i; sk.addColorStop(0, p[0]); sk.addColorStop(0.7, p[1]); g.fillStyle = sk; g.fillRect(-W, -H, W * 3, H * 3);
    if (p[3] === "palace") {
      g.fillStyle = "rgba(120,60,20,.18)"; for (i = -2; i < 9; i++) { var x = i * 190 + 40; g.fillRect(x, 120, 46, 470); g.fillRect(x - 12, 110, 70, 22); g.fillRect(x - 12, 575, 70, 20); }
      g.fillStyle = "rgba(255,230,160,.35)"; g.beginPath(); g.ellipse(W / 2, 150, 260, 120, 0, Math.PI, 0); g.fill();
    } else if (p[3] === "trees") {
      for (i = -3; i < 12; i++) { var tx = i * 140 + (i % 2) * 50, th = 260 + (i * 37 % 90); g.fillStyle = "rgba(70,45,20,.55)"; g.fillRect(tx - 9, 590 - th * 0.55, 18, th * 0.55);
        g.fillStyle = i % 2 ? "rgba(40,90,30,.55)" : "rgba(60,110,40,.5)"; g.beginPath(); g.ellipse(tx, 590 - th * 0.62, 70, th * 0.32, 0, 0, Math.PI * 2); g.fill(); }
    } else {
      g.fillStyle = "rgba(90,40,20,.25)"; for (i = -3; i < 14; i++) { g.beginPath(); g.moveTo(i * 110, 590); g.lineTo(i * 110 + 6, 380 - (i * 53 % 80)); g.lineTo(i * 110 + 12, 590); g.fill();
        g.fillStyle = i % 3 ? "rgba(200,40,30,.35)" : "rgba(250,200,60,.4)"; g.fillRect(i * 110 + 10, 380 - (i * 53 % 80), 34, 20); g.fillStyle = "rgba(90,40,20,.25)"; }
      g.fillStyle = "rgba(255,240,200,.25)"; g.beginPath(); g.arc(1040, 140, 60, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = p[2]; g.fillRect(-W, 590, W * 3, H); g.fillStyle = "rgba(255,255,255,.07)";
    for (i = -6; i < 14; i++) { g.beginPath(); g.moveTo(i * 110, 590); g.lineTo(i * 170 - 300, H + 200); g.lineTo(i * 170 - 250, H + 200); g.lineTo(i * 110 + 20, 590); g.fill(); }
    if (p[3] === "palace") { g.fillStyle = "#b71c1c"; g.fillRect(W / 2 - 170, 560, 340, 30); }
  }
  var FONT = "'MM Indic', system-ui, sans-serif";
  function wrap(g, t, max) { var w = String(t).split(/\s+/), L = [], s = ""; w.forEach(function (x) { var n = s ? s + " " + x : x; if (g.measureText(n).width > max && s) { L.push(s); s = x; } else s = n; }); if (s) L.push(s); return L; }
  function sub(g, text, who) {
    g.font = "600 34px " + FONT; var L = wrap(g, text, 1060), h = L.length * 46 + 24, y = H - 30 - h;
    g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(90, y, W - 180, h);
    if (who) { g.fillStyle = "#ffd54f"; g.font = "600 24px " + FONT; g.fillText(who, 104, y - 10); }
    g.fillStyle = "#fff"; g.font = "600 34px " + FONT; g.textAlign = "center"; L.forEach(function (l, i) { g.fillText(l, W / 2, y + 46 + i * 46 - 8); }); g.textAlign = "left";
  }
  function title(g, s, a, subs) {
    g.fillStyle = "rgba(10,6,2," + 0.85 * a + ")"; g.fillRect(0, 0, W, H); g.globalAlpha = a; g.textAlign = "center";
    g.fillStyle = "#ffd54f"; g.font = "700 54px " + FONT; g.fillText(s.title, W / 2, H / 2 - 60);
    if (s.sub) { g.fillStyle = "#fff"; g.font = "500 30px " + FONT; g.fillText(s.sub, W / 2, H / 2 - 12); }
    if (subs && s.narr) { g.font = "500 30px " + FONT; g.fillStyle = "#e0e0e0"; wrap(g, s.narr, 1040).forEach(function (l, i) { g.fillText(l, W / 2, H / 2 + 60 + i * 42); }); }
    g.textAlign = "left"; g.globalAlpha = 1;
  }
  function cam(seg, f) {
    var sh = seg.sh, A = seg.A, z = { mid: 1.7, full: 1.25, wide: 1 }[sh.shot] || 1, zz = z, cy = 0, cx = A ? A.state(seg.lt0 || 0).x : W / 2;
    if (!A) zz = 1;
    if (sh.camera === "push_in") zz = zz * (1 + 0.12 * f); if (sh.camera === "pull_out") zz = zz * (1.15 - 0.15 * f); if (sh.camera === "low_angle") cy = 40; if (sh.camera === "crane_up") cy = -60 * f + 30;
    var fy = sh.shot === "mid" ? 380 : sh.shot === "full" ? 430 : 400; if (seg.s.place === "car") fy = sh.shot === "wide" ? 430 : 410; return { zz: zz, cx: zz === 1 ? W / 2 : cx, fy: fy + cy };
  }
  function frame(g, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); if (!FILM) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); return; }
    var segs = FILM.segs, seg = segs[segs.length - 1]; for (var i = 0; i < segs.length; i++) if (t >= segs[i].t0 && t < segs[i].t1) { seg = segs[i]; break; }
    var f = Math.min(1, (t - seg.t0) / (seg.t1 - seg.t0));
    if (seg.k === "title") { bg(g, seg.s.place, t); title(g, seg.s, Math.min(1, (1 - f) * 6), FILM.subs); return; }
    var c = cam(seg, f), lt = t - seg.T0;
    if (seg.s.place === "car" && window.MMCAR3D && window.MMCAR3D.ready) { // v132 · the 3D car, comic ink style
      var C3 = window.MMCAR3D, who = seg.sh.who || "", shot = C3.shotFor(seg.si, who, who && who === seg.drv);
      C3.draw(g, seg.s.stop ? 0 : t, { W: W, H: H, stop: seg.s.stop, shot: shot, drv: seg.drv, actors: seg.actors, lt: lt, f: f, ink: ST.ink !== false });
      var fa3 = Math.min(1, (t - seg.t0) * 4, (seg.t1 - t) * 4); if (fa3 < 1) { g.fillStyle = "rgba(0,0,0," + (1 - fa3) * 0.6 + ")"; g.fillRect(0, 0, W, H); }
      if (FILM.subs && seg.sh.text) sub(g, seg.sh.text, seg.label); return;
    }
    g.save(); g.translate(W / 2, c.fy); g.scale(c.zz, c.zz); g.translate(-c.cx, -c.fy); var ct = seg.s.stop ? 0 : t; bg(g, seg.s.place, ct); var inCar = seg.s.place === "car"; if (inCar) carInterior(g, ct);
    Object.keys(seg.actors).forEach(function (n) { var A = seg.actors[n]; if (!inCar) { g.save(); g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(A.state(lt).x, A.y, A.h * 0.16, A.h * 0.03, 0, 0, 7); g.fill(); g.restore(); } if (inCar) { g.save(); g.translate(0, 2 * Math.sin(ct * 9)); g.beginPath(); g.rect(CAR.cx - 305, 320, 550, 150); g.clip(); } A.draw(g, lt); if (inCar) g.restore(); });
    if (inCar) carBody(g, ct);
    if (seg.sh.vfx && seg.sh.vfx.indexOf("aura") >= 0 && seg.A) { var ax = seg.A.state(lt).x, r = g.createRadialGradient(ax, seg.A.y - seg.A.h * 0.5, 10, ax, seg.A.y - seg.A.h * 0.5, seg.A.h * 0.7); r.addColorStop(0, "rgba(255,200,60,.35)"); r.addColorStop(1, "rgba(255,200,60,0)"); g.fillStyle = r; g.fillRect(-W, -H, W * 3, H * 3); }
    g.restore();
    var fa = Math.min(1, (t - seg.t0) * 4, (seg.t1 - t) * 4); if (fa < 1) { g.fillStyle = "rgba(0,0,0," + (1 - fa) * 0.6 + ")"; g.fillRect(0, 0, W, H); }
    if (FILM.subs && seg.sh.text) sub(g, seg.sh.text, seg.label);
  }
  // ------------------------------------------------------------------ voices + timeline
  var ACT = { Hi: "smile", Nod: "talk", Think: "idle", Laugh: "smile", Point: "talk", Celebrate: "dance", Wave: "smile", Walk: "walk", Run: "run", Jump: "jump", Slap: "slap", Dance: "dance" };
  var EXPR = { Happy: "smile", Laughing: "smile", Sad: "sad", Crying: "sad", Worried: "sad" };
  function envAt(L, t) { var a = 0; for (var i = 0; i < L.length; i++) { var l = L[i]; if (t >= l.t && t < l.t + l.d) { a = l.env.a[Math.floor((t - l.t) * l.env.hz)] || 0; break; } } return a; }
  function voiceAll(S, onp) {
    var T = window.MMTTS; if (!T || !T.say) return Promise.reject(new Error("voice engine missing"));
    var jobs = []; S.scenes.forEach(function (s) { if (s.narr) jobs.push({ who: "Narrator", text: s.narr }); s.shots.forEach(function (x) { if (x.text) jobs.push({ who: x.who || "Narrator", text: x.text }); }); });
    var out = [], i = 0;
    return (function next() {
      if (i >= jobs.length) return Promise.resolve(out);
      var j = jobs[i], v = voiceOf(j.who, S);
      onp("🔊 Voice " + (i + 1) + "/" + jobs.length + " · " + j.who);
      return T.say(j.text, { lang: ST.lang, voice: v, rate: pitchOf(j.who, S), progress: function (f) { onp("⬇ Voice download " + Math.round(f * 100) + "%"); } })
        .then(function (r) { if (!r || !r.pcm || !r.pcm.length) throw new Error("empty voice"); j.r = r; out.push(j); i++; return next(); },
          function (e) { throw new Error("Voice " + (i + 1) + " (" + j.who + "): " + ((e && e.message) || e)); });
    })();
  }
  function timeline(S, V) {
    var segs = [], t = 0, k = 0, lines = [], R = window.MMRIG2, lbl = function (n) { var c = R.find(rigOf(n, S)); return textLang() === "te" && c && c.te && R.find(n) ? c.te : n; };
    function take() { return V[k++]; }
    S.scenes.forEach(function (s) {
      var names = Object.keys(s.pos), actors = {}, al = {};
      var drv = s.place === "car" ? (s.drv && s.pos[s.drv] != null ? s.drv : names[0]) : null, rr = 0;
      names.forEach(function (n) { var x = s.pos[n] * W, car = s.place === "car"; if (car) x = CAR.cx + (n === drv ? CAR.front : CAR.rear + (rr++) * 70);
        var A = R.actor(rigOf(n, S), car ? { x: x, y: 655, h: 310, dir: 1 } : { x: x, y: 600, h: names.length > 2 ? 330 : 380, dir: s.pos[n] > 0.5 ? -1 : 1 }); actors[n] = A; al[n] = [];
        var op = A.pose; A.pose = function (tt) { var P = op(tt), a = envAt(al[n], tt); P.face = P.face || {}; P.face.talk = a > 0.05 ? 0.15 + 0.85 * a : 0; return P; }; });
      var si = 0, T0 = t, nv = s.narr ? take() : null, td = Math.max(4, nv ? nv.r.dur + 1.4 : 4);
      if (nv) lines.push({ t: t + 0.6, d: nv.r.dur, v: nv, text: s.narr, who: "Narrator" });
      segs.push({ k: "title", s: s, t0: t, t1: t + td }); t += td;
      s.shots.forEach(function (sh) {
        var A = sh.who ? actors[sh.who] : null, v = sh.text ? take() : null, d = v ? Math.max(2.4, v.r.dur + 0.9) : 2.6, lt = t - T0;
        if (A) { A.play(lt, ACT[sh.action] || "idle"); A.emote(lt, EXPR[sh.expression] || ""); if (v) { A.say(lt + 0.35, sh.text, v.r.dur); al[sh.who].push({ t: lt + 0.35, d: v.r.dur, env: v.r.env }); } A.play(lt + Math.min(2.2, d * 0.6), "idle"); }
        if (v) lines.push({ t: t + 0.35, d: v.r.dur, v: v, text: sh.text, who: sh.who || "Narrator" });
        segs.push({ k: "shot", s: s, sh: sh, A: A, actors: actors, T0: T0, lt0: lt, t0: t, t1: t + d, label: sh.who ? lbl(sh.who) : "", drv: drv, si: si++ }); t += d;
      });
    });
    return { segs: segs, dur: Math.ceil(t * FPS) / FPS, lines: lines, subs: ST.subs, lang: ST.lang, src: ST.src };
  }
  // ------------------------------------------------------------------ music (made here: tanpura drone + plucked raga notes + soft drum) and mix
  function music(dur, seed) {
    var n = Math.ceil(dur * SR), L = new Float32Array(n), Rr = new Float32Array(n), sa = 138.6, i, k;
    var scale = [0, 1, 4, 5, 7, 8, 11, 12], beat = 60 / 72; // Mayamalavagowla, 72 bpm
    // drone: Pa - Sa - Sa - low Sa plucks every beat, long decay, a little detune = tanpura shimmer
    var dr = [sa * 1.5, sa * 2, sa * 2, sa];
    for (k = 0; k * beat < dur; k++) {
      var f0 = dr[k % 4], s0 = Math.floor(k * beat * SR), len = Math.min(n - s0, Math.floor(beat * 4 * SR));
      for (i = 0; i < len; i++) { var tt = i / SR, e = Math.exp(-tt * 1.1) * Math.min(1, tt * 40), v = 0;
        for (var h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * f0 * h * tt * (1 + 0.0007 * h)) / (h * h * 0.8 + 0.2);
        v *= 0.055 * e; L[s0 + i] += v * (k % 2 ? 0.8 : 1); Rr[s0 + i] += v * (k % 2 ? 1 : 0.8); }
    }
    // melody: a plucked (Karplus-Strong) note on the raga every 2 beats, slow walk up and down
    var rnd = (function (x) { return function () { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }; })(seed || 7), deg = 3;
    for (k = 1; k * beat * 2 < dur - 1; k++) {
      deg = Math.max(0, Math.min(scale.length - 1, deg + (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.75 ? 1 : 2)));
      var fq = sa * 2 * Math.pow(2, scale[deg] / 12), p = Math.max(2, Math.round(SR / fq)), buf = new Float32Array(p), st = Math.floor(k * beat * 2 * SR), ln = Math.min(n - st, Math.floor(2.4 * SR));
      for (i = 0; i < p; i++) buf[i] = rnd() * 2 - 1;
      for (i = 0; i < ln; i++) { var b = buf[i % p], nb = buf[(i + 1) % p]; buf[i % p] = 0.4985 * (b + nb); var o = b * 0.07; L[st + i] += o * 0.9; Rr[st + i] += o; }
    }
    // soft low drum on beats 1 and 3
    for (k = 0; k * beat < dur; k += 2) { var d0 = Math.floor(k * beat * SR), dl = Math.min(n - d0, Math.floor(0.35 * SR));
      for (i = 0; i < dl; i++) { var td = i / SR, dv = Math.sin(2 * Math.PI * (70 + 60 * Math.exp(-td * 30)) * td) * Math.exp(-td * 9) * 0.12; L[d0 + i] += dv; Rr[d0 + i] += dv; } }
    // fade in / out
    var fi = Math.min(n, SR * 2), fo = Math.min(n, SR * 3);
    for (i = 0; i < fi; i++) { L[i] *= i / fi; Rr[i] *= i / fi; } for (i = 0; i < fo; i++) { var g = i / fo; L[n - 1 - i] *= g; Rr[n - 1 - i] *= g; }
    return { L: L, R: Rr };
  }
  function mix(F, withMusic) {
    var n = Math.ceil(F.dur * SR), L = new Float32Array(n), Rr = new Float32Array(n), duck = new Float32Array(n), i;
    F.lines.forEach(function (l) {
      var r = l.v.r, k = r.sr / SR, s0 = Math.floor(l.t * SR), m = Math.min(n - s0, Math.floor(r.pcm.length / k));
      for (i = 0; i < m; i++) { var x = i * k, a = Math.floor(x), fr = x - a, v = (r.pcm[a] || 0) * (1 - fr) + (r.pcm[a + 1] || 0) * fr; L[s0 + i] += v * 0.9; Rr[s0 + i] += v * 0.9; }
      var d0 = Math.max(0, s0 - SR * 0.15), d1 = Math.min(n, s0 + m + SR * 0.25); for (i = d0; i < d1; i++) duck[i] = 1;
    });
    var musicPeak = 0;
    if (withMusic) {
      var M = music(F.dur, (F.src === "own" ? 11 : 3 + (+F.src || 0))), g = 0, at = 1 - Math.exp(-1 / (SR * 0.06)), rl = 1 - Math.exp(-1 / (SR * 0.4));
      for (i = 0; i < n; i++) { var want = duck[i] ? 0.22 : 1; g += (want - g) * (want < g ? at : rl); var ml = M.L[i] * g * 0.55, mr = M.R[i] * g * 0.55; L[i] += ml; Rr[i] += mr; if (Math.abs(ml) > musicPeak) musicPeak = Math.abs(ml); }
    }
    var pk = 0; for (i = 0; i < n; i++) { if (Math.abs(L[i]) > pk) pk = Math.abs(L[i]); if (Math.abs(Rr[i]) > pk) pk = Math.abs(Rr[i]); }
    if (pk > 0.95) { var s = 0.95 / pk; for (i = 0; i < n; i++) { L[i] *= s; Rr[i] *= s; } }
    return { L: L, R: Rr, sr: SR, peak: Math.min(pk, 0.95), music: withMusic, musicPeak: musicPeak };
  }
  // ------------------------------------------------------------------ build / preview
  function build() {
    if (BUSY) return Promise.reject(new Error("busy")); BUSY = true; pause(); FILM = null; MIX = null; refreshBtns();
    var S;
    return deps().then(function () {
      S = story(); if (!S.scenes.length) throw new Error(textLang() === "te" ? "మీ కథ రాయండి" : "Write your story first (Name: line)");
      var car = S.scenes.some(function (x) { return x.place === "car"; });
      return (car && window.MMCAR3D ? (status("🚗 3D car…"), window.MMCAR3D.init().catch(function (e) { if (window.console) console.warn(e); })) : Promise.resolve()).then(function () { return voiceAll(S, status); });
    }).then(function (V) {
      status("🎵 Music + mix…"); FILM = timeline(S, V); FILM.story = S; MIX = mix(FILM, ST.music); POS = 0; BUSY = false; draw(0); refreshBtns();
      status("✅ Film ready · " + FILM.dur.toFixed(1) + " s · " + FILM.lines.length + " voice lines" + (ST.music ? " + music" : "") + (ST.subs ? " + subtitles" : "") + " · ▶ Preview or ⬇ Export MP4");
      return FILM;
    }).catch(function (e) { BUSY = false; FILM = null; refreshBtns(); status("⚠ " + ((e && e.message) || e)); if (window.console) console.warn("Make Film:", e); throw e; });
  }
  var POS = 0, PLAY = null;
  function cv() { return $("mmf-cv"); }
  function draw(t) { var c = cv(); if (c) frame(c.getContext("2d"), t); var s = $("mmf-seek"); if (s && FILM) { s.max = FILM.dur; s.value = t; } var tm = $("mmf-time"); if (tm && FILM) tm.textContent = t.toFixed(1) + " / " + FILM.dur.toFixed(1) + " s"; }
  function play() {
    if (!FILM || PLAY) return false; if (POS >= FILM.dur - 0.05) POS = 0;
    var AC = window.AudioContext || window.webkitAudioContext, ac = null, src = null, t0 = performance.now() / 1000 - POS;
    try { ac = new AC({ sampleRate: SR }); var b = ac.createBuffer(2, MIX.L.length, SR); b.copyToChannel(MIX.L, 0); b.copyToChannel(MIX.R, 1); src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); src.start(0, POS); if (ac.resume) ac.resume(); } catch (e) { ac = null; }
    var p0 = POS, a0 = ac ? ac.currentTime : 0;
    PLAY = { ac: ac, src: src, raf: 0 };
    (function tick() { if (!PLAY) return; var t = ac && ac.state === "running" ? p0 + ac.currentTime - a0 : performance.now() / 1000 - t0; POS = Math.min(t, FILM.dur); draw(POS); if (POS >= FILM.dur) { pause(); return; } PLAY.raf = requestAnimationFrame(tick); })();
    refreshBtns(); return true;
  }
  function pause() { if (!PLAY) return; var P = PLAY; PLAY = null; cancelAnimationFrame(P.raf); try { P.src && P.src.stop(); } catch (e) {} try { P.ac && P.ac.close(); } catch (e) {} refreshBtns(); }
  function seek(t) { var was = !!PLAY; pause(); POS = Math.max(0, Math.min(FILM ? FILM.dur : 0, +t || 0)); draw(POS); if (was) play(); }
  // ------------------------------------------------------------------ export MP4 (frame by frame, not real time)
  function vCodec() {
    if (!window.VideoEncoder) return Promise.resolve(null);
    var c = ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.42001f", "vp09.00.31.08"], i = 0;
    return (function next() { if (i >= c.length) return Promise.resolve(null); var k = c[i++], cfg = { codec: k, width: W, height: H, bitrate: 4e6, framerate: FPS };
      if (/^avc/.test(k)) cfg.avc = { format: "avc" };
      return VideoEncoder.isConfigSupported(cfg).then(function (r) { return r && r.supported ? cfg : next(); }, next); })();
  }
  function aCodec() {
    if (!window.AudioEncoder) return Promise.resolve(null);
    var c = [{ codec: "mp4a.40.2", mux: "aac" }, { codec: "opus", mux: "opus" }], i = 0;
    return (function next() { if (i >= c.length) return Promise.resolve(null); var o = c[i++];
      return AudioEncoder.isConfigSupported({ codec: o.codec, sampleRate: SR, numberOfChannels: 2, bitrate: 160000 }).then(function (r) { return r && r.supported ? o : next(); }, next); })();
  }
  function fileName() { var b = ST.src === "own" ? "my-story" : "mahabharatam-scene" + (+ST.src + 1); return "MiniMaker-Film-" + b + "-" + ST.lang + ".mp4"; }
  function exportMp4(opt) {
    opt = opt || {};
    if (!FILM || !MIX) return Promise.reject(new Error("Make the film first"));
    if (BUSY) return Promise.reject(new Error("busy")); BUSY = true; pause(); refreshBtns();
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d"), t0 = performance.now();
    return Promise.all([vCodec(), aCodec(), new Function("u", "return import(u)")(new URL("studio/lib/mp4.js", location.href).href)]).then(function (r) {
      var vc = r[0], ac = r[1], M = r[2]; if (!vc) throw new Error("This phone can't make MP4 video (no WebCodecs encoder)");
      var mux = new M.Muxer({ target: new M.ArrayBufferTarget(), video: { codec: /^vp09/.test(vc.codec) ? "vp9" : "avc", width: W, height: H, frameRate: FPS }, audio: ac && !opt.noAudio ? { codec: ac.mux, numberOfChannels: 2, sampleRate: SR } : undefined, fastStart: "in-memory", firstTimestampBehavior: "offset" });
      var err = null, ve = new VideoEncoder({ output: function (ch, m) { mux.addVideoChunk(ch, m); }, error: function (e) { err = e; } }); ve.configure(vc);
      var N = Math.round(FILM.dur * FPS), i0 = Math.max(0, opt.from || 0), i = i0; if (opt.to != null) N = Math.min(N, opt.to);   // v132e: a frame range (long exports in parts)
      function wait() { return ve.encodeQueueSize > 6 ? new Promise(function (ok) { setTimeout(ok, 5); }).then(wait) : Promise.resolve(); }
      return (function next() {
        if (err) throw err;
        if (i >= N) return ve.flush();
        frame(g, i / FPS); var vf = new VideoFrame(c, { timestamp: Math.round((i - i0) * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); ve.encode(vf, { keyFrame: i === i0 || i % (FPS * 2) === 0 }); vf.close();
        if (i % 6 === 0) { status("⬇ Export " + Math.round(i / N * 100) + "% · frame " + i + "/" + N); var pv = cv(); if (pv) pv.getContext("2d").drawImage(c, 0, 0); }
        i++; return wait().then(function () { return i % 4 ? next() : new Promise(function (ok) { setTimeout(ok, 0); }).then(next); });
      })().then(function () {
        ve.close(); if (err) throw err; if (!ac || opt.noAudio) return;
        var ae = new AudioEncoder({ output: function (ch, m) { mux.addAudioChunk(ch, m); }, error: function (e) { err = e; } });
        ae.configure({ codec: ac.codec, sampleRate: SR, numberOfChannels: 2, bitrate: 160000 });
        var Nn = MIX.L.length, B = 4096; for (var p = 0; p < Nn; p += B) { var n = Math.min(B, Nn - p), d = new Float32Array(n * 2); d.set(MIX.L.subarray(p, p + n), 0); d.set(MIX.R.subarray(p, p + n), n);
          var ad = new AudioData({ format: "f32-planar", sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(p * 1e6 / SR), data: d }); ae.encode(ad); ad.close(); if (err) throw err; }
        return ae.flush().then(function () { ae.close(); if (err) throw err; });
      }).then(function () {
        mux.finalize(); var blob = new Blob([mux.target.buffer], { type: "video/mp4" }), name = fileName();
        LAST = { blob: blob, name: name, size: blob.size, frames: N, dur: FILM.dur, w: W, h: H, fps: FPS, video: vc.codec, audio: ac ? ac.mux : null, secs: (performance.now() - t0) / 1000, lines: FILM.lines.length, music: MIX.music, subs: FILM.subs, lang: FILM.lang };
        window.MMFILM.last = LAST; BUSY = false; refreshBtns(); draw(POS);
        if (!opt.noDownload) { var a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
        status("✅ Saved " + name + " · " + (blob.size / 1048576).toFixed(1) + " MB · " + FILM.dur.toFixed(1) + " s · " + (vc.codec.split(".")[0] === "avc1" ? "H.264" : "VP9") + (ac ? " + " + ac.mux.toUpperCase() : ""));
        return LAST;
      });
    }).catch(function (e) { BUSY = false; refreshBtns(); status("⚠ Export: " + ((e && e.message) || e)); throw e; });
  }
  // ------------------------------------------------------------------ screen
  function css() {
    if ($("mmf-css")) return; var s = document.createElement("style"); s.id = "mmf-css";
    s.textContent = [
      "#mmfilm[hidden]{display:none!important}",
      "#mmfilm{position:fixed;inset:0;z-index:2147483000;background:#0b0b0d;color:#fff;font:14px system-ui,'MM Indic',sans-serif;display:flex;gap:8px;padding:8px;box-sizing:border-box}",
      "body.x-rot #mmfilm{inset:auto;top:0;left:0;width:100vh;width:100dvh;height:100vw;transform-origin:top left;transform:rotate(90deg) translateY(-100%)}",
      "#mmfilm.is-tall{flex-direction:column}",
      "#mmfilm .mmf-view{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;gap:6px}",
      "#mmfilm.is-tall .mmf-view{flex:0 0 auto}",
      "#mmf-cv{width:100%;max-height:calc(100% - 44px);aspect-ratio:16/9;object-fit:contain;background:#000;border-radius:8px;display:block}",
      "#mmfilm.is-tall #mmf-cv{max-height:none}",
      ".mmf-bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap}",
      ".mmf-bar input[type=range]{flex:1;min-width:80px}",
      "#mmfilm .mmf-side{flex:0 0 340px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;min-height:0}",
      "#mmfilm.is-tall .mmf-side{flex:1 1 auto}",
      "#mmfilm h2{margin:0;font-size:16px;display:flex;align-items:center;gap:8px}",
      "#mmfilm h3{margin:4px 0 0;font-size:12px;color:#aeaeb2;font-weight:600}",
      "#mmfilm select,#mmfilm textarea{width:100%;box-sizing:border-box;background:#1c1c1e;color:#fff;border:1px solid #3a3a3c;border-radius:8px;padding:6px;font:13px system-ui,'MM Indic',sans-serif}",
      "#mmfilm textarea{min-height:110px;resize:vertical}",
      ".mmf-b{border:0;border-radius:10px;padding:8px 12px;background:#2c2c2e;color:#fff;font:600 13px system-ui,'MM Indic',sans-serif;cursor:pointer;min-height:36px}",
      ".mmf-b.is-main{background:#ffd60a;color:#000}.mmf-b:disabled{opacity:.4}",
      ".mmf-cast{display:grid;grid-template-columns:auto 1fr 1fr;gap:4px 6px;align-items:center}",
      ".mmf-cast b{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:96px}",
      ".mmf-cast select{padding:4px;font-size:12px}",
      "#mmf-st{font-size:12.5px;color:#ffd54f;min-height:18px}",
      ".mmf-x{margin-left:auto}", ".mmf-chk{display:flex;gap:14px;font-size:13px}", ".mmf-hint{font-size:11.5px;color:#8e8e93;margin:0}"
    ].join("\n"); document.head.appendChild(s);
  }
  function appSize() { var rot = document.body.classList.contains("x-rot"); return rot ? { w: innerHeight, h: innerWidth } : { w: innerWidth, h: innerHeight }; }
  function layout() { var d = $("mmfilm"); if (!d) return; var a = appSize(); d.classList.toggle("is-tall", a.h > a.w); }
  function castHtml() {
    if (!window.MMRIG2 || !PLAN) return "";
    var S = story(), sp = speakers(S), T = window.MMTTS, R = window.MMRIG2;
    if (!sp.length) return '<p class="mmf-hint">' + (textLang() === "te" ? "కథ రాస్తే పాత్రలు ఇక్కడ వస్తాయి" : "Characters show here when the story has lines") + "</p>";
    var vs = T ? T.voices(ST.lang) : [];
    return '<div class="mmf-cast">' + sp.map(function (n) {
      var rid = n === "Narrator" ? "" : rigOf(n, S), vid = voiceOf(n, S);
      var rigSel = n === "Narrator" ? '<span class="mmf-hint">' + (textLang() === "te" ? "కథకుడు (వాయిస్ మాత్రమే)" : "voice only") + "</span>" :
        '<select data-rig="' + esc(n) + '" aria-label="Art Rig character for ' + esc(n) + '">' + R.CAST.map(function (c) { return '<option value="' + c.id + '"' + (c.id === rid ? " selected" : "") + ">" + esc(c.name + (c.te ? " · " + c.te : "")) + "</option>"; }).join("") + "</select>";
      var vSel = '<select data-voice="' + esc(n) + '" aria-label="Voice for ' + esc(n) + '">' + vs.map(function (v) { return '<option value="' + esc(v.id) + '"' + (v.id === vid ? " selected" : "") + ">" + esc(v.label) + "</option>"; }).join("") + "</select>";
      return "<b title=\"" + esc(n) + "\">" + esc(n) + "</b>" + rigSel + vSel;
    }).join("") + "</div>";
  }
  function fill() {
    var d = $("mmfilm"); if (!d || !PLAN) return;
    var T = window.MMTTS, langs = T ? T.langs() : [["en", "English"]];
    $("mmf-src").innerHTML = PLAN.scenes.map(function (s, i) { return '<option value="' + i + '"' + (ST.src === String(i) ? " selected" : "") + ">" + esc(s.title_en + " · " + s.title_te.replace(/^\d+ · /, "")) + "</option>"; }).join("") +
      '<option value="own"' + (ST.src === "own" ? " selected" : "") + ">✍ My own story</option>";
    $("mmf-lang").innerHTML = langs.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === ST.lang ? " selected" : "") + ">" + esc(l[1]) + "</option>"; }).join("");
    $("mmf-ownbox").hidden = ST.src !== "own"; $("mmf-own").value = ST.own;
    $("mmf-tnote").textContent = ST.src === "own" ? "" : textLang() === "te" ? "కథ తెలుగులో." : ST.lang === "en" ? "Story text in English." : "This story has English and Telugu text only · the voice reads the English words.";
    $("mmf-music").checked = ST.music; $("mmf-subs").checked = ST.subs;
    $("mmf-castbox").innerHTML = castHtml(); refreshBtns();
  }
  function refreshBtns() {
    var b = $("mmf-make"); if (!b) return; b.disabled = BUSY; $("mmf-play").disabled = BUSY || !FILM; $("mmf-exp").disabled = BUSY || !FILM; $("mmf-seek").disabled = !FILM;
    $("mmf-play").textContent = PLAY ? "❚❚ Pause" : "▶ Preview";
  }
  function changed() { if (FILM) { pause(); FILM = null; MIX = null; draw(0); status("Settings changed · tap 🎬 Make film again"); } save(); refreshBtns(); }
  function open() {
    css(); var d = $("mmfilm");
    if (!d) {
      d = document.createElement("div"); d.id = "mmfilm"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Make Film");
      d.innerHTML = '<div class="mmf-view"><canvas id="mmf-cv" width="' + W + '" height="' + H + '"></canvas>' +
        '<div class="mmf-bar"><button class="mmf-b" id="mmf-play" type="button">▶ Preview</button><input type="range" id="mmf-seek" min="0" max="1" step="0.04" value="0" aria-label="Film position"><span id="mmf-time" class="mmf-hint">0.0 s</span>' +
        '<button class="mmf-b is-main" id="mmf-exp" type="button">⬇ Export MP4</button></div></div>' +
        '<div class="mmf-side"><h2>🎬 Make Film<button class="mmf-b mmf-x mm125x" id="mmf-close" type="button" aria-label="Close Make Film">✕</button></h2>' +
        '<h3>Story</h3><select id="mmf-src" aria-label="Story"></select><p class="mmf-hint" id="mmf-tnote"></p>' +
        '<div id="mmf-ownbox" hidden><textarea id="mmf-own" aria-label="Your story" placeholder="Meera: Hello Ravi!&#10;Ravi: Hi Meera, let us go to the temple."></textarea><p class="mmf-hint">One line each: Name: what they say · other lines = narrator · # Title = new scene</p></div>' +
        '<h3>Language</h3><select id="mmf-lang" aria-label="Language"></select>' +
        '<h3>Characters (Art Rig) and voices</h3><div id="mmf-castbox"></div>' +
        '<div class="mmf-chk"><label><input type="checkbox" id="mmf-music"> Background music</label><label><input type="checkbox" id="mmf-subs"> Subtitles</label></div>' +
        '<button class="mmf-b is-main" id="mmf-make" type="button">🎬 Make film</button><div id="mmf-st" role="status"></div>' +
        '<p class="mmf-hint">Voices are made on this phone (free). A voice downloads once, then works offline.</p></div>';
      document.body.appendChild(d);
      $("mmf-close").onclick = close;
      $("mmf-src").onchange = function () { ST.src = this.value; fill(); changed(); };
      $("mmf-lang").onchange = function () { ST.lang = this.value; fill(); changed(); };
      $("mmf-own").oninput = function () { ST.own = this.value; clearTimeout(this._t); this._t = setTimeout(function () { $("mmf-castbox").innerHTML = castHtml(); }, 400); changed(); };
      $("mmf-music").onchange = function () { ST.music = this.checked; changed(); };
      $("mmf-subs").onchange = function () { ST.subs = this.checked; changed(); };
      $("mmf-castbox").onchange = function (e) { var t = e.target, S = story();
        if (t.dataset.rig) { ST.rig[t.dataset.rig] = t.value; }
        if (t.dataset.voice) { (ST.voice[ST.lang] = ST.voice[ST.lang] || {})[t.dataset.voice] = t.value; if (window.MMTTS) window.MMTTS.setVoice(ST.lang, t.dataset.voice, t.value); }
        $("mmf-castbox").innerHTML = castHtml(); changed(); void S; };
      $("mmf-make").onclick = function () { build().catch(function () {}); };
      $("mmf-play").onclick = function () { if (PLAY) pause(); else play(); };
      $("mmf-seek").oninput = function () { seek(this.value); };
      $("mmf-exp").onclick = function () { exportMp4().catch(function () {}); };
      addEventListener("resize", layout);
    }
    d.hidden = false; layout(); draw(POS); status("Loading…");
    return deps().then(function () { fill(); if (!BUSY) status(FILM ? "Film ready" : "Pick a story, characters and voices, then 🎬 Make film"); return true; }, function (e) { status("⚠ " + ((e && e.message) || e)); return false; });
  }
  // Back / Esc / the ✕ are handled by the app's popup manager (v125 §3: role=dialog = its ✕ + Esc + Back + history step);
  // whoever hides the screen, the preview stops (watched below)
  function close() { pause(); var d = $("mmfilm"); if (d) d.hidden = true; }
  setInterval(function () { var d = $("mmfilm"); if (PLAY && (!d || d.hidden || !d.isConnected)) pause(); }, 300);
  // 🎬 Make Film button in the rail's Story group (data-g125="story": shown only while Story is on)
  function mountBtn() {
    if ($("mkfilm")) return; var tabs = document.querySelector("#top .x-tabs"); if (!tabs) return;
    var row = document.createElement("div"); row.id = "mkfilmrow"; row.className = "mmf-row"; row.setAttribute("data-g125", "story"); row.style.cssText = "display:flex;gap:6px;padding:4px";
    row.innerHTML = '<button class="x-btn" id="mkfilm" type="button" style="background:#ffd60a;color:#000;font-weight:700">🎬 Make Film</button>';
    tabs.parentNode.insertBefore(row, tabs); $("mkfilm").onclick = function () { open(); };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountBtn); else mountBtn();
  setTimeout(mountBtn, 1500);
  window.MMFILM = { VERSION: "film-v130", open: open, close: close, build: build, play: play, pause: pause, seek: seek, exportMp4: exportMp4, last: null, mix: function () { return MIX; }, fps: function () { return FPS; }, sr: function () { return SR; },
    frame: function (t) { draw(t); }, film: function () { return FILM; }, mix: function () { return MIX; },
    state: function () { var d = $("mmfilm"); return { open: !!(d && !d.hidden), src: ST.src, lang: ST.lang, music: ST.music, subs: ST.subs, busy: BUSY, playing: !!PLAY, pos: POS, ready: !!FILM, dur: FILM ? FILM.dur : 0, lines: FILM ? FILM.lines.length : 0,
      speakers: PLAN && window.MMRIG2 ? speakers(story()).map(function (n) { var S = story(); return { name: n, rig: n === "Narrator" ? "" : rigOf(n, S), voice: voiceOf(n, S) }; }) : [] }; },
    set: function (o) { o = o || {}; ["src", "own", "lang", "music", "subs"].forEach(function (k) { if (o[k] != null) ST[k] = k === "src" ? String(o[k]) : o[k]; }); if (o.rig) Object.assign(ST.rig, o.rig); if (o.voice) { ST.voice[ST.lang] = Object.assign(ST.voice[ST.lang] || {}, o.voice); } fill(); changed(); },
    parseOwn: parseOwn };
})();
