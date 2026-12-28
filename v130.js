/* Mini Maker v130 (window.MM130) · owner 2026-12-28: "film pipeline app lo pettu" → 🎬 MAKE FILM (rail → Story).
   Paste a script ("Name: line", "Scene 2: …", plain lines = narrator, (stage directions)) → the scenes and the cast are read
   (MM130.parse) → every line gets its own English voice (Piper LibriTTS, one speaker per character, ~79 MB once, then
   offline) → mouths open only while that character's voice is loud (lip sync from the voice's own loudness) → music is
   made in WebAudio (major / minor by the scene, ducked under every line) → preview plays scene by scene → 📤 Export MP4
   (WebCodecs H.264 + AAC/Opus through studio/lib/mp4.js; download goes through MMPay like every video).
   Light on purpose: a 2D canvas stage (no 3D), preview drawn at 640×360 (480×270 in Lite mode), voices made one at a
   time and cached by line, the whole sound track mixed once (OfflineAudioContext) and played as one buffer.
   Test hooks: MM130.parse(text) · MM130.api() → { build, play, pause, seek, t, dur, frame, mouth, mix, exportMp4 } */
(function () {
  "use strict";
  var VERSION = "v130";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------------- voices: LibriTTS-R medium speakers, sorted by pitch (measured 2026-12-29, median F0 of one phrase) ---- */
  var MODEL = "en/en_US/libritts_r/medium/en_US-libritts_r-medium", MB = 79;
  var VOICES = [
    { sid: 36, k: "m", t: "deep man" }, { sid: 22, k: "m", t: "deep man 2" }, { sid: 43, k: "m", t: "low man" }, { sid: 50, k: "m", t: "man" },
    { sid: 8, k: "m", t: "man 2" }, { sid: 5, k: "m", t: "man 3" }, { sid: 31, k: "m", t: "man 4" }, { sid: 52, k: "m", t: "man 5" },
    { sid: 6, k: "m", t: "young man" }, { sid: 3, k: "m", t: "young man 2" }, { sid: 48, k: "m", t: "young man 3" },
    { sid: 0, k: "f", t: "woman" }, { sid: 13, k: "f", t: "woman 2" }, { sid: 37, k: "f", t: "low woman" }, { sid: 56, k: "f", t: "woman 3" },
    { sid: 62, k: "f", t: "woman 4" }, { sid: 64, k: "f", t: "woman 5" }, { sid: 10, k: "f", t: "woman 6" }, { sid: 98, k: "f", t: "woman 7" },
    { sid: 54, k: "c", t: "child" }, { sid: 57, k: "c", t: "child 2" }, { sid: 85, k: "c", t: "child 3" }];
  var FEM = /^(sita|seetha|seeta|kunti|draupadi|gandhari|radha|rukmini|satyabhama|yashoda|devaki|subhadra|uttara|ganga|satyavati|amba|ambika|ambalika|madri|kaikeyi|kausalya|sumitra|mandodari|shurpanakha|surpanakha|sabari|shabari|urmila|ahalya|tara|lakshmi|parvati|saraswati|durga|meera|mira|priya|anu|anusha|sana|sneha|swathi|swati|kavya|divya|lata|geetha|gita|rani|amma|mother|mom|mum|mummy|mama|grandma|granny|nanamma|ammamma|aunty|aunt|sister|akka|chelli|queen|princess|lady|woman|girl|wife|bride|maid|nurse|alice|anna|emma|olivia|sophia|mary|sara|sarah|lucy|lily|rose|jane|kate|ella|mia|maya|zara|nina|tina|riya|pooja|puja|neha|asha|usha|uma|jaya|lila|leela|malini|nandini|keerthi|ishita|aditi|shreya|sruthi|shruti)$/i;
  var KID = /^(boy|girl|kid|child|baby|son|daughter|bunny|chintu|pinky|bittu|chinna|babu)$|\b(little|kid|child|baby|young)\b/i;
  var FEMEND = /(ita|ika|ini|ani|thi|vathi|vati|ee|elle|ette|ine|issa|ya|amma)$/i;
  var DEEPNAME = /^(narrator|bhishma|king|raja|maharaja|dhritarashtra|drona|dronacharya|kripa|vidura|shantanu|dasharatha|vishwamitra|vasishta|grandpa|grandfather|tatayya|thatha|father|dad|daddy|nanna|old man|sage|guru|god|lord|ravana)$/i;
  function guess(name) {
    var n = String(name).trim(), first = n.split(/\s+/)[0];
    if (KID.test(n)) return "c";
    if (FEM.test(n) || FEM.test(first)) return "f";
    if (DEEPNAME.test(n) || DEEPNAME.test(first)) return "d";
    if (/^(krishna|arjuna|bhima|nakula|sahadeva|karna|shakuni|rama|lakshmana|bharata|hanuman|sugriva|vali|vibhishana|indrajit|abhimanyu|ghatotkacha|balarama|yudhishthira|duryodhana|dushasana|ashwatthama|shiva|vishnu|brahma|surya|indra|yama|ravi|surya|siva|chaitanya|aditya|krishnaiah)$/i.test(first)) return "m";
    if (FEMEND.test(first) && first.length > 3) return "f";
    return "m";
  }
  // one different voice per character: deep names take the deep voices first, everyone else the next free one of their kind
  function assignVoices(cast) {
    var used = {};
    function take(kinds, start) {
      for (var p = 0; p < 2; p++) for (var i = 0; i < VOICES.length; i++) { var v = VOICES[(i + (start || 0)) % VOICES.length]; if (kinds.indexOf(v.k) >= 0 && (p || !used[v.sid])) { used[v.sid] = 1; return v; } }
      return VOICES[0];
    }
    cast.forEach(function (c) {
      if (c.sid != null && !used[c.sid]) { used[c.sid] = 1; return; }
      var g = c.g, v;
      if (g === "d") v = take(["m"], 0); else if (g === "f") v = take(["f"], 11); else if (g === "c") v = take(["c"], 19); else v = take(["m"], 3);
      c.sid = v.sid;
    });
    return cast;
  }
  function voiceOf(sid) { for (var i = 0; i < VOICES.length; i++) if (VOICES[i].sid === sid) return VOICES[i]; return VOICES[0]; }

  /* ---------------- script reader ---------------- */
  var SCENE = /^\s*(?:#+\s*)?(scene|సీన్|సన్నివేశం|दृश्य|सीन)\s*(\d+)?\s*[:.\-–—]?\s*(.*)$/i;
  var SLUG = /^\s*(INT\.|EXT\.|INT\/EXT\.?)\s*(.*)$/;
  var DLG = /^\s*([A-Za-z\u0C00-\u0C7F\u0900-\u097F][A-Za-z\u0C00-\u0C7F\u0900-\u097F .'\-]{0,30}?)\s*(?:\(([^)]{1,30})\))?\s*[:：]\s*(.+)$/;
  var NOTNAME = /^(note|notes|time|place|location|title|cast|music|mood|camera|shot|day|night|morning|evening|setting|act|part|chapter|http|https)$/i;
  var MOODS = [["angry", /angry|anger|shout|shouts|furious|yell|kopam/i], ["happy", /happy|laugh|laughing|smile|smiling|joy|excited|navv/i], ["sad", /sad|cry|crying|tears|upset|edupu/i], ["whisper", /whisper|softly|quiet/i], ["scared", /scared|afraid|fear|bhayam/i]];
  function moodOf(s) { s = s || ""; for (var i = 0; i < MOODS.length; i++) if (MOODS[i][1].test(s)) return MOODS[i][0]; return ""; }
  function parse(text) {
    var lines = String(text || "").replace(/\r/g, "").split("\n"), scenes = [], castMap = {}, cast = [], hints = {}, errs = [];
    function cur() { if (!scenes.length) scenes.push({ title: "Scene 1", items: [] }); return scenes[scenes.length - 1]; }
    function person(nm) {
      nm = nm.replace(/\s+/g, " ").trim(); var k = nm.toLowerCase();
      if (!castMap[k]) { castMap[k] = { name: nm, key: k, g: hints[k] || guess(nm), n: 0 }; cast.push(castMap[k]); }
      return castMap[k];
    }
    lines.forEach(function (raw, i) {
      var l = raw.trim(); if (!l) return;
      var m;
      // "Cast: Sita (woman), Ravi (boy)" sets voices for names that a guess would get wrong
      if ((m = /^cast\s*[:：]\s*(.+)$/i.exec(l))) {
        m[1].split(/[,;]/).forEach(function (p) { var q = /^\s*([^()]+?)\s*(?:\(([^)]*)\))?\s*$/.exec(p); if (!q) return; var k = q[1].trim().toLowerCase(), t = (q[2] || "").toLowerCase();
          hints[k] = /woman|girl|female|lady|queen|mother|she/.test(t) ? (/girl/.test(t) ? "c" : "f") : /boy|kid|child|baby/.test(t) ? "c" : /old|deep|king|narrat/.test(t) ? "d" : /man|male|he/.test(t) ? "m" : guess(q[1]);
          person(q[1].trim()).g = hints[k]; });
        return;
      }
      if ((m = SCENE.exec(l)) && (m[2] || /^\s*(?:#+\s*)?\S+\s*([:.\-–—]|$)/.test(l))) {
        scenes.push({ title: (m[3] || "").trim() || ("Scene " + (scenes.length + 1)), n: scenes.length + 1, items: [] }); return;
      }
      if ((m = SLUG.exec(l))) { scenes.push({ title: (m[2] || l).trim(), n: scenes.length + 1, items: [] }); return; }
      if (/^[(\[].*[)\]]$/.test(l)) { cur().items.push({ kind: "act", text: l.replace(/^[(\[]\s*|\s*[)\]]$/g, ""), line: i + 1 }); return; }
      if ((m = DLG.exec(l)) && !NOTNAME.test(m[1].trim()) && m[1].trim().split(/\s+/).length <= 3) {
        var who = person(m[1]), say = m[3].replace(/^["“”']+|["“”']+$/g, "").trim(), mood = moodOf(m[2]);
        var dir = /\(([^)]+)\)/.exec(say); if (dir) { mood = mood || moodOf(dir[1]); say = say.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim(); }
        if (!say) { errs.push("Line " + (i + 1) + ": " + who.name + " says nothing"); return; }
        who.n++; cur().items.push({ kind: "say", who: who.name, key: who.key, text: say, mood: mood, act: dir ? dir[1] : "", line: i + 1 });
        return;
      }
      // a plain line is told by the narrator
      var nr = person("Narrator"); nr.n++;
      cur().items.push({ kind: "say", who: nr.name, key: nr.key, text: l, mood: "", narr: true, line: i + 1 });
    });
    scenes.forEach(function (s, i) { s.n = i + 1; s.who = []; s.items.forEach(function (it) { if (it.kind === "say" && !it.narr && s.who.indexOf(it.key) < 0) s.who.push(it.key); });
      // characters named in a stage direction stand in the scene too
      s.items.forEach(function (it) { if (it.kind !== "act") return; cast.forEach(function (c) { if (c.key !== "narrator" && new RegExp("\\b" + c.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(it.text) && s.who.indexOf(c.key) < 0) { s.who.push(c.key); c.m = 1; } }); });
      s.minor = /night|war|battle|dark|fight|attack|angry|sad|storm|forest at night|danger|raatri|yuddh/i.test(s.title + " " + s.items.map(function (x) { return x.mood; }).join(" "));
    });
    scenes = scenes.filter(function (s) { return s.items.length; });
    cast = cast.filter(function (c) { return c.n > 0 || c.m; });
    assignVoices(cast);
    return { scenes: scenes, cast: cast, errs: errs };
  }

  var SAMPLE = "Cast: Ravi (man), Sita (woman), Chintu (boy)\n\nScene 1: The park in the morning\nIt is a sunny morning in the city park.\nRavi: Good morning, Sita! Are you ready for the big day?\nSita (happy): Yes, Ravi! I have been waiting all week.\nChintu: Wait for me! I want to come too!\n\nScene 2: The city road at night\n(A robot stomps down the road)\nRavi (scared): What is that? It is a giant robot!\nSita: Do not worry. We will stop it together.\nChintu (laughing): Look, it is dancing! It only wants to play.\nThe robot waves, and everyone laughs.";

  /* ---------------- voices: make each line once (cached by voice + text + speed) ---------------- */
  var VCACHE = {};
  var SPEED = { angry: 1.08, happy: 1.04, sad: 0.9, whisper: 0.92, scared: 1.1, "": 1 };
  function envOf(pcm, sr) { // loudness 60 times a second, 0..1 (the lip sync reads this)
    var hop = Math.round(sr / 60), n = Math.ceil(pcm.length / hop), e = new Float32Array(n), mx = 1e-6, i, j;
    for (i = 0; i < n; i++) { var s = 0, a = i * hop, b = Math.min(pcm.length, a + hop); for (j = a; j < b; j++) s += pcm[j] * pcm[j]; e[i] = Math.sqrt(s / Math.max(1, b - a)); if (e[i] > mx) mx = e[i]; }
    for (i = 0; i < n; i++) e[i] = Math.min(1, e[i] / (mx * 0.7));
    return e;
  }
  function voiceLine(it, sid, onp) {
    var key = sid + "|" + (it.mood || "") + "|" + it.text;
    if (VCACHE[key]) return Promise.resolve(VCACHE[key]);
    if (!window.MMTTS) return Promise.reject(new Error("voice engine not loaded"));
    var cc = voiceOf(sid).k === "c";
    return MMTTS.say(it.text, { lang: "en", voice: { path: MODEL, sid: sid }, speed: SPEED[it.mood || ""] || 1, rate: cc ? 1.06 : 1, noBlob: true, progress: onp }).then(function (r) {
      var pk = 1e-6, pcm = r.pcm, i; for (i = 0; i < pcm.length; i++) { var a = Math.abs(pcm[i]); if (a > pk) pk = a; }
      var g = 0.85 / pk, out = new Float32Array(pcm.length); for (i = 0; i < pcm.length; i++) out[i] = pcm[i] * g;
      var v = { pcm: out, sr: r.sr, dur: out.length / r.sr, env: envOf(out, r.sr) };
      VCACHE[key] = v; return v;
    });
  }

  /* ---------------- timeline ---------------- */
  var TITLE = 1.7, GAP = 0.35, ACT = 1.5, TAIL = 1.2;
  function timeline(plan) {
    var t = 0, ev = [];
    plan.scenes.forEach(function (s, si) {
      s.t0 = t; ev.push({ kind: "title", s: si, t0: t, t1: t + TITLE, text: s.title }); t += TITLE;
      s.items.forEach(function (it) {
        if (it.kind === "act") { ev.push({ kind: "act", s: si, t0: t, t1: t + ACT, text: it.text }); t += ACT; return; }
        var d = it.v ? it.v.dur : Math.max(1.2, it.text.split(/\s+/).length * 0.36);
        ev.push({ kind: "say", s: si, t0: t, t1: t + d, who: it.key, name: it.who, text: it.text, mood: it.mood, v: it.v, narr: it.narr }); t += d + GAP;
      });
      s.t1 = t;
    });
    plan.ev = ev; plan.dur = t + TAIL; if (plan.scenes.length) plan.scenes[plan.scenes.length - 1].t1 = plan.dur;
    return plan;
  }

  /* ---------------- music + mix (WebAudio, once per build) ---------------- */
  var NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(n, oct) { return 440 * Math.pow(2, (NOTE[n.charAt(0)] + (n.charAt(1) === "#" ? 1 : 0) - 9 + (oct - 4) * 12) / 12); }
  var MAJ = [["C", "E", "G"], ["G", "B", "D"], ["A", "C", "E"], ["F", "A", "C"]], MIN = [["A", "C", "E"], ["F", "A", "C"], ["C", "E", "G"], ["E", "G#", "B"]];
  function music(ac, out, plan) {
    var bar = 60 / 84 * 4, mg = ac.createGain(); mg.gain.value = 0; mg.connect(out);
    var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.connect(mg);
    // duck: 0.22 between lines, 0.06 under a voice
    var G = mg.gain, HI = 0.22, LO = 0.06; G.setValueAtTime(0, 0); G.linearRampToValueAtTime(HI, 1.0);
    plan.ev.forEach(function (e) { if (e.kind !== "say") return; G.setTargetAtTime(LO, Math.max(0, e.t0 - 0.15), 0.06); G.setTargetAtTime(HI, e.t1 + 0.1, 0.25); });
    G.setTargetAtTime(0, Math.max(0, plan.dur - 1.0), 0.3);
    var nb = Math.ceil(plan.dur / bar);
    for (var b = 0; b < nb; b++) {
      var t = b * bar, sc = plan.scenes.filter(function (s) { return t >= s.t0 - 0.01 && t < s.t1; })[0] || plan.scenes[0], P = sc && sc.minor ? MIN : MAJ, ch = P[b % 4];
      ch.forEach(function (n, k) { // soft pad
        var o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.value = hz(n, 4) * (k === 0 ? 1 : 1);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.6); g.gain.setValueAtTime(0.11, t + bar - 0.5); g.gain.linearRampToValueAtTime(0, t + bar + 0.05);
        o.connect(g); g.connect(lp); o.start(t); o.stop(t + bar + 0.1);
      });
      var bo = ac.createOscillator(), bg = ac.createGain(); bo.type = "sine"; bo.frequency.value = hz(ch[0], 2);
      bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.32, t + 0.05); bg.gain.exponentialRampToValueAtTime(0.02, t + bar * 0.9); bo.connect(bg); bg.connect(lp); bo.start(t); bo.stop(t + bar);
      for (var q = 0; q < 8; q++) { // little arpeggio, eighth notes
        var tt = t + q * bar / 8, ao = ac.createOscillator(), ag = ac.createGain(); ao.type = "sine"; ao.frequency.value = hz(ch[[0, 1, 2, 1, 0, 2, 1, 2][q]], 5);
        ag.gain.setValueAtTime(0, tt); ag.gain.linearRampToValueAtTime(0.07, tt + 0.01); ag.gain.exponentialRampToValueAtTime(0.001, tt + 0.32); ao.connect(ag); ag.connect(lp); ao.start(tt); ao.stop(tt + 0.35);
      }
    }
  }
  function mix(plan, rate) {
    rate = rate || 44100;
    var len = Math.ceil(plan.dur * rate), OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return Promise.resolve(null);
    var ac = new OAC(2, len, rate), comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(ac.destination);
    var vg = ac.createGain(); vg.gain.value = 0.9; vg.connect(comp);
    music(ac, comp, plan);
    plan.ev.forEach(function (e) {
      if (e.kind !== "say" || !e.v) return;
      var b = ac.createBuffer(1, e.v.pcm.length, e.v.sr); b.getChannelData(0).set(e.v.pcm);
      var s = ac.createBufferSource(); s.buffer = b; s.connect(vg); s.start(e.t0);
    });
    return ac.startRendering();
  }

  /* ---------------- 2D stage (drawn the same for preview and export) ---------------- */
  function place(title) {
    var s = (title || "").toLowerCase();
    if (/night|dark|moon|raatri|star/.test(s)) return "night";
    if (/palace|court|throne|kingdom|hastina|ayodhya|temple|fort|king/.test(s)) return "palace";
    if (/park|garden|forest|jungle|village|field|tree|river|outside|meadow/.test(s)) return "park";
    if (/home|house|room|kitchen|bedroom|hall|office|class|school|inside|intlo/.test(s)) return "home";
    if (/city|road|street|market|town|traffic/.test(s)) return "city";
    if (/battle|war|kurukshetra|desert|camp/.test(s)) return "battle";
    return "day";
  }
  var SKIN = ["#f1c7a1", "#e0a67a", "#c68a5d", "#a8714a", "#8a5a3b", "#f5d2b5"], SHIRT = ["#ff6b6b", "#4dabf7", "#51cf66", "#fcc419", "#cc5de8", "#ff922b", "#20c997", "#f06595", "#748ffc"], HAIR = ["#1b1b1b", "#3b2416", "#5a3a22", "#222034"];
  function look(c) { var h = hash(c.key || c.name); return { skin: SKIN[h % SKIN.length], shirt: SHIRT[(h >>> 4) % SHIRT.length], hair: HAIR[(h >>> 9) % HAIR.length], pants: ["#2f3e5c", "#3d3d3d", "#5c4033", "#22324a"][(h >>> 13) % 4], blink: 2.6 + (h % 17) / 10, ph: (h % 100) / 37 }; }
  function bg(g, W, H, kind, t) {
    var sky = { night: ["#0b1033", "#26315e"], palace: ["#7a4a12", "#e7b75f"], park: ["#6ec6ff", "#d8f3ff"], home: ["#f3dfc1", "#f8ecd9"], city: ["#8fa8c8", "#dfe7f1"], battle: ["#c96b2c", "#f2c27a"], day: ["#7cc6fe", "#e0f4ff"] }[kind];
    var gr = g.createLinearGradient(0, 0, 0, H * 0.72); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    var gy = H * 0.72, i;
    if (kind === "night") { g.fillStyle = "#fff"; for (i = 0; i < 40; i++) { var h = hash("st" + i); g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i)); g.fillRect((h % 1000) / 1000 * W, ((h >>> 10) % 1000) / 1000 * gy * 0.8, 2, 2); } g.globalAlpha = 1; g.fillStyle = "#f8f3d0"; g.beginPath(); g.arc(W * 0.82, H * 0.16, H * 0.07, 0, 7); g.fill(); }
    if (kind === "palace") { g.fillStyle = "rgba(120,60,10,.55)"; for (i = 0; i < 6; i++) { var x = W * (0.06 + i * 0.18); g.fillRect(x, H * 0.12, W * 0.05, gy - H * 0.12); g.fillRect(x - W * 0.012, H * 0.1, W * 0.074, H * 0.03); } g.fillStyle = "#b22e2e"; g.fillRect(W * 0.38, H * 0.2, W * 0.24, gy - H * 0.2); g.fillStyle = "#e5b84a"; g.fillRect(W * 0.38, H * 0.2, W * 0.24, H * 0.02); }
    if (kind === "park") { for (i = 0; i < 5; i++) { var tx = W * (0.08 + i * 0.22) + (i % 2) * 20; g.fillStyle = "#7a5230"; g.fillRect(tx - 6, gy - H * 0.2, 12, H * 0.2); g.fillStyle = i % 2 ? "#3fa34d" : "#2f8f3e"; g.beginPath(); g.arc(tx, gy - H * 0.24, H * 0.1, 0, 7); g.fill(); } g.fillStyle = "#fff6b0"; g.beginPath(); g.arc(W * 0.85, H * 0.13, H * 0.06, 0, 7); g.fill(); }
    if (kind === "home") { g.fillStyle = "#c9a27a"; g.fillRect(W * 0.1, H * 0.18, W * 0.2, H * 0.26); g.fillStyle = "#9fd4ff"; g.fillRect(W * 0.115, H * 0.2, W * 0.17, H * 0.22); g.fillStyle = "#8b5e3c"; g.fillRect(W * 0.62, gy - H * 0.16, W * 0.3, H * 0.16); g.fillStyle = "#a8744d"; g.fillRect(W * 0.62, gy - H * 0.22, W * 0.3, H * 0.07); }
    if (kind === "city" || kind === "day") { for (i = 0; i < 9; i++) { var bh = H * (0.18 + ((hash("b" + i) % 100) / 100) * 0.3); g.fillStyle = kind === "city" ? ["#6b7f99", "#7d8ea6", "#5f6f86"][i % 3] : "rgba(255,255,255,.0)"; g.fillRect(i * W / 9, gy - bh, W / 9 - 4, bh); } }
    if (kind === "battle") { g.fillStyle = "rgba(90,40,10,.35)"; for (i = 0; i < 7; i++) { g.beginPath(); g.moveTo(i * W / 6, gy); g.lineTo(i * W / 6 + W / 12, gy - H * 0.12); g.lineTo(i * W / 6 + W / 6, gy); g.fill(); } }
    var fl = { night: "#1d2a3a", palace: "#8c5a2b", park: "#5cb85c", home: "#c08a5a", city: "#55595f", battle: "#a8743f", day: "#79c26a" }[kind];
    g.fillStyle = fl; g.fillRect(0, gy, W, H - gy);
    if (kind === "city") { g.fillStyle = "#e9e9e9"; for (i = 0; i < 8; i++) g.fillRect(i * W / 8 + 10, gy + (H - gy) * 0.45, W / 16, 4); }
  }
  function person(g, c, x, gy, s, talk, open, t, gestur) {
    var L = c.look, kid = c.g === "c", sc = s * (kid ? 0.78 : 1), bob = talk ? Math.sin(t * 9) * 1.5 * sc : Math.sin(t * 1.6 + L.ph) * 0.8 * sc;
    var hip = gy - 52 * sc, sh = hip - 46 * sc + bob, hr = 17 * sc, hy = sh - hr - 4 * sc;
    g.lineCap = "round";
    // legs
    g.strokeStyle = L.pants; g.lineWidth = 9 * sc; g.beginPath(); g.moveTo(x - 7 * sc, hip); g.lineTo(x - 9 * sc, gy - 2); g.moveTo(x + 7 * sc, hip); g.lineTo(x + 9 * sc, gy - 2); g.stroke();
    // body
    g.fillStyle = L.shirt; g.beginPath(); var bw = (c.g === "f" ? 34 : 30) * sc; rr(g, x - bw / 2, sh, bw, hip - sh + 6 * sc, 9 * sc); g.fill();
    if (c.g === "f") { g.beginPath(); g.moveTo(x - bw / 2, hip - 6 * sc); g.lineTo(x - bw / 2 - 8 * sc, hip + 22 * sc); g.lineTo(x + bw / 2 + 8 * sc, hip + 22 * sc); g.lineTo(x + bw / 2, hip - 6 * sc); g.fill(); }
    // arms (they move a little while talking)
    var aw = talk ? Math.sin(t * 5 + L.ph) * 0.35 + 0.5 : 0.12, ag = gestur ? 1.1 : 0;
    g.strokeStyle = L.skin; g.lineWidth = 7 * sc; g.beginPath();
    g.moveTo(x - bw / 2 + 2, sh + 6 * sc); g.lineTo(x - bw / 2 - 12 * sc * (0.6 + aw * 0.4), sh + 34 * sc - aw * 14 * sc);
    g.moveTo(x + bw / 2 - 2, sh + 6 * sc); g.lineTo(x + bw / 2 + 12 * sc * (0.6 + aw + ag), sh + 34 * sc - aw * 22 * sc - ag * 34 * sc); g.stroke();
    // head
    if (c.g === "f") { g.fillStyle = L.hair; g.beginPath(); rr(g, x - hr - 2 * sc, hy - hr * 0.6, hr * 2 + 4 * sc, hr * 2.4, hr * 0.8); g.fill(); }
    g.fillStyle = L.skin; g.beginPath(); g.arc(x, hy, hr, 0, 7); g.fill();
    g.fillStyle = L.hair; g.beginPath(); g.arc(x, hy - 3 * sc, hr + 1, Math.PI * 1.03, Math.PI * 1.97); g.fill();
    // eyes (blink)
    var bl = ((t + L.ph) % L.blink) < 0.12;
    g.fillStyle = "#1a1a1a";
    if (bl) { g.fillRect(x - 8 * sc, hy - 1, 5 * sc, 1.6 * sc); g.fillRect(x + 3 * sc, hy - 1, 5 * sc, 1.6 * sc); }
    else { g.beginPath(); g.arc(x - 5.5 * sc, hy - 1, 2.3 * sc, 0, 7); g.arc(x + 5.5 * sc, hy - 1, 2.3 * sc, 0, 7); g.fill(); }
    // mouth: open with the voice (lip sync), a small smile when quiet
    var my = hy + 8 * sc;
    if (open > 0.06) { g.fillStyle = "#7a1f1f"; g.beginPath(); g.ellipse(x, my, 4.5 * sc, Math.max(1, 6.5 * sc * open), 0, 0, 7); g.fill(); }
    else { g.strokeStyle = "#7a1f1f"; g.lineWidth = 1.8 * sc; g.beginPath(); g.arc(x, my - 3 * sc, 4.5 * sc, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke(); }
    return hy - hr;
  }
  function rr(g, x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function wrap(g, text, maxW) { var w = text.split(/\s+/), out = [], l = ""; w.forEach(function (x) { var tl = l ? l + " " + x : x; if (g.measureText(tl).width > maxW && l) { out.push(l); l = x; } else l = tl; }); if (l) out.push(l); return out; }

  function evAt(plan, t) { for (var i = 0; i < plan.ev.length; i++) { var e = plan.ev[i]; if (t >= e.t0 && t < e.t1) return e; } return null; }
  function sceneAt(plan, t) { var s = 0; plan.scenes.forEach(function (x, i) { if (t >= x.t0 - 1e-6) s = i; }); return s; }
  // how open is this character's mouth at time t (0 = closed): only while their own line plays, from their voice's loudness
  function mouth(plan, key, t) {
    var e = evAt(plan, t); if (!e || e.kind !== "say" || e.who !== key || !e.v) return 0;
    var i = Math.floor((t - e.t0) * 60), env = e.v.env; if (i < 0 || i >= env.length) return 0;
    var a = (env[i] + (env[i + 1] || env[i])) / 2; return a < 0.12 ? 0 : Math.min(1, (a - 0.08) * 1.25);
  }
  function frame(g, W, H, plan, t) {
    var si = sceneAt(plan, t), S = plan.scenes[si]; if (!S) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); return; }
    var e = evAt(plan, t), kind = S.place || (S.place = place(S.title + " " + S.items.map(function (x) { return x.kind === "act" || x.narr ? x.text : ""; }).join(" ")));
    var who = S.who.length ? S.who : [], n = who.length, k = W / 640;
    var speaker = e && e.kind === "say" ? who.indexOf(e.who) : -1;
    // camera: a slow push in, leaning toward the one who talks
    var z = 1 + Math.min(0.08, (t - S.t0) * 0.006), cx = W / 2;
    if (speaker >= 0 && n > 1) { var sx = W * (speaker + 1) / (n + 1); cx = W / 2 + (sx - W / 2) * 0.18; z += 0.04; }
    var lim = W / 2 * (1 - 1 / z); cx = Math.max(W / 2 - lim, Math.min(W / 2 + lim, cx));
    g.save(); g.translate(W / 2, H * 0.6); g.scale(z, z); g.translate(-cx, -H * 0.6);
    bg(g, W, H, kind, t);
    var gy = H * 0.86, s = Math.min(1.25, 3.2 / Math.max(2.4, n)) * k * 1.5;
    who.forEach(function (key, i) {
      var c = plan.byKey[key]; if (!c) return;
      var x = W * (i + 1) / (n + 1), talk = i === speaker, op = mouth(plan, key, t);
      var gest = !!(e && e.kind === "act" && new RegExp("\\b" + key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(e.text));
      var top = person(g, c, x, gy, s, talk, op, t, gest || (talk && /point|wave/i.test(e.mood + " " + (e.act || ""))));
      g.font = "600 " + Math.round(11 * k) + "px system-ui,sans-serif"; g.textAlign = "center";
      var tw = g.measureText(c.name).width + 12 * k;
      g.fillStyle = talk ? "#ffd60a" : "rgba(0,0,0,.45)"; g.beginPath(); rr(g, x - tw / 2, top - 22 * k, tw, 16 * k, 8 * k); g.fill();
      g.fillStyle = talk ? "#000" : "#fff"; g.fillText(c.name, x, top - 10 * k);
    });
    g.restore();
    // subtitles = the voice
    if (e && e.kind === "say") {
      g.font = "600 " + Math.round(17 * k) + "px system-ui,sans-serif"; g.textAlign = "center";
      var lines = wrap(g, (e.narr ? "" : e.name + ": ") + e.text, W * 0.86).slice(0, 3), lh = 22 * k, by = H - 12 * k - lines.length * lh;
      g.fillStyle = "rgba(0,0,0,.62)"; g.beginPath(); rr(g, W * 0.05, by - 6 * k, W * 0.9, lines.length * lh + 10 * k, 10 * k); g.fill();
      g.fillStyle = e.narr ? "#e6e6e6" : "#fff"; lines.forEach(function (l, i) { g.fillText(l, W / 2, by + (i + 0.78) * lh); });
    }
    if (e && e.kind === "act") { g.font = "italic 600 " + Math.round(15 * k) + "px system-ui,sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(0,0,0,.5)"; var aw2 = Math.min(W * 0.9, g.measureText(e.text).width + 24 * k); g.beginPath(); rr(g, W / 2 - aw2 / 2, 10 * k, aw2, 28 * k, 14 * k); g.fill(); g.fillStyle = "#ffe8a3"; g.fillText(e.text, W / 2, 29 * k); }
    // scene title card
    if (e && e.kind === "title") {
      var a = Math.min(1, (t - e.t0) / 0.3, (e.t1 - t) / 0.35);
      g.fillStyle = "rgba(0,0,0," + (0.55 * a) + ")"; g.fillRect(0, 0, W, H);
      g.globalAlpha = a; g.textAlign = "center"; g.fillStyle = "#ffd60a"; g.font = "700 " + Math.round(14 * k) + "px system-ui,sans-serif"; g.fillText("SCENE " + S.n, W / 2, H * 0.42);
      g.fillStyle = "#fff"; g.font = "700 " + Math.round(26 * k) + "px system-ui,sans-serif"; wrap(g, S.title, W * 0.85).slice(0, 2).forEach(function (l, i) { g.fillText(l, W / 2, H * 0.53 + i * 32 * k); }); g.globalAlpha = 1;
    }
  }

  /* ---------------- state + build ---------------- */
  var st = { plan: null, mixBuf: null, ac: null, src: null, playing: false, t: 0, t0: 0, raf: 0, busy: false, open: false, exp: null, built: 0, sig: "" };
  function msg(s) { var m = $("mm130msg"); if (m) m.textContent = s; }
  function lite() { return !!window.MM_LITE; }
  function build(text) {
    if (st.busy) return Promise.resolve(false);
    var ta = $("mm130txt"); text = text != null ? text : ta ? ta.value : "";
    try { localStorage.setItem("mm-v130-script", text); } catch (e) {}
    var p = parse(text); if (!p.scenes.length) { msg("No lines found · write one line each like “Ravi: Hello!” and “Scene 2: The palace”."); return Promise.resolve(false); }
    // keep voices the user picked for the same names
    var old = st.plan ? st.plan.byKey : {}; p.cast.forEach(function (c) { if (old[c.key] && old[c.key].pick) { c.sid = old[c.key].sid; c.pick = 1; } });
    var used = {}; p.cast.forEach(function (c) { if (c.pick) used[c.sid] = 1; }); p.cast.forEach(function (c) { if (!c.pick && used[c.sid]) c.sid = null; }); assignVoices(p.cast);
    p.byKey = {}; p.cast.forEach(function (c) { c.look = look(c); p.byKey[c.key] = c; });
    pause(); st.busy = true; setBusy(true); st.plan = timeline(p); st.mixBuf = null; drawCast(); drawScenes(); drawNow();
    var says = []; p.scenes.forEach(function (s) { s.items.forEach(function (it) { if (it.kind === "say") says.push(it); }); });
    var i = 0, t0 = performance.now();
    function next() {
      if (i >= says.length) return Promise.resolve();
      var it = says[i], c = p.byKey[it.key];
      msg("🎙 Voice " + (i + 1) + " / " + says.length + " · " + it.who + "…");
      return voiceLine(it, c.sid, function (f) { msg("⬇ English voices " + Math.round(f * 100) + "% of ~" + MB + " MB (once, then offline)…"); }).then(function (v) { it.v = v; i++; return next(); });
    }
    return next().then(function () {
      timeline(p); msg("🎵 Music + mix…");
      return mix(p);
    }).then(function (buf) {
      st.mixBuf = buf; st.busy = false; setBusy(false); st.built++; st.t = 0;
      msg("✓ " + p.scenes.length + " scene" + (p.scenes.length > 1 ? "s" : "") + " · " + p.cast.length + " voice" + (p.cast.length > 1 ? "s" : "") + " · " + fmt(p.dur) + " · made in " + Math.round((performance.now() - t0) / 100) / 10 + " s · tap ▶");
      drawScenes(); drawNow(); return true;
    }, function (e) {
      st.busy = false; setBusy(false); timeline(p); drawNow();
      msg("Voices stopped: " + ((e && e.message) || e) + " · check the internet once (voices download ~" + MB + " MB) and tap 🎬 Make Film again");
      return false;
    });
  }
  function fmt(s) { s = Math.max(0, s); var m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ":" + (x < 10 ? "0" : "") + x; }

  /* ---------------- preview player ---------------- */
  function actx() { if (!st.ac) { var AC = window.AudioContext || window.webkitAudioContext; st.ac = AC ? new AC() : null; } return st.ac; }
  function now() { return st.playing && st.ac ? Math.min(st.plan.dur, st.ac.currentTime - st.t0) : st.t; }
  function play(from) {
    if (!st.plan || st.busy) return false;
    pause(); var ac = actx(); if (from != null) st.t = from; if (st.t >= st.plan.dur - 0.05) st.t = 0;
    if (ac) {
      if (ac.state === "suspended") ac.resume();
      if (st.mixBuf) { var s = ac.createBufferSource(); s.buffer = st.mixBuf; s.connect(ac.destination); s.start(0, st.t); st.src = s; }
      st.t0 = ac.currentTime - st.t;
    }
    st.playing = true; ppBtn(); loop(); return true;
  }
  function pause() { if (st.playing) { st.t = now(); } st.playing = false; if (st.src) { try { st.src.stop(); } catch (e) {} st.src = null; } cancelAnimationFrame(st.raf); ppBtn(); }
  function seek(t) { var p = st.playing; pause(); st.t = Math.max(0, Math.min(t, st.plan ? st.plan.dur : 0)); if (p) play(); else drawNow(); }
  function loop() { cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(function () { drawNow(); if (!st.playing) return; if (now() >= st.plan.dur - 0.01) { pause(); st.t = 0; drawNow(); return; } loop(); }); }
  function drawNow() {
    var c = $("mm130cv"); if (!c || !st.plan) return;
    var W = lite() ? 480 : 640, H = W * 9 / 16; if (c.width !== W) { c.width = W; c.height = H; }
    var t = now(); frame(c.getContext("2d"), W, H, st.plan, t);
    var tl = $("mm130time"); if (tl) tl.textContent = fmt(t) + " / " + fmt(st.plan.dur);
    var si = sceneAt(st.plan, t); [].forEach.call(document.querySelectorAll("#mm130scenes .mm130sc"), function (b, i) { b.classList.toggle("is-cur", i === si); });
  }

  /* ---------------- MP4 export: WebCodecs H.264 + AAC (Opus when AAC can't be made) → studio/lib/mp4.js ---------------- */
  function pick(list, test) { return list.reduce(function (p, c) { return p.then(function (r) { return r || test(c).then(function (ok) { return ok ? c : null; }, function () { return null; }); }); }, Promise.resolve(null)); }
  function exportMp4(opt) {
    opt = opt || {};
    if (!st.plan || !st.mixBuf) return Promise.reject(new Error("tap 🎬 Make Film first"));
    if (!window.VideoEncoder || !window.AudioEncoder) return Promise.reject(new Error("this browser can't make MP4 (no WebCodecs) · update Chrome"));
    var W = opt.w || (lite() ? 854 : 1280), H = Math.round(W * 9 / 16 / 2) * 2, fps = opt.fps || 24, plan = st.plan, N = Math.ceil(plan.dur * fps), buf = st.mixBuf, SR = buf.sampleRate;
    var vcs = ["avc1.640028", "avc1.4d0028", "avc1.42001f"].map(function (c) { return { codec: c, width: W, height: H, bitrate: W >= 1280 ? 4e6 : 2e6, framerate: fps, avc: { format: "avc" } }; });
    var acs = [{ codec: "mp4a.40.2", sampleRate: SR, numberOfChannels: 2, bitrate: 128000, m: "aac" }, { codec: "opus", sampleRate: 48000, numberOfChannels: 2, bitrate: 128000, m: "opus" }];
    pause(); st.exp = { f: 0, N: N, cancel: false }; setBusy(true);
    var vc, aC, muxer, venc, aenc, err = null, t0 = performance.now();
    return Promise.all([pick(vcs, function (c) { return VideoEncoder.isConfigSupported(c).then(function (r) { return r.supported; }); }), pick(acs, function (c) { return AudioEncoder.isConfigSupported({ codec: c.codec, sampleRate: c.sampleRate, numberOfChannels: 2, bitrate: c.bitrate }).then(function (r) { return r.supported; }); }), import(new URL("studio/lib/mp4.js", document.baseURI).href)]).then(function (r) {
      vc = r[0]; aC = r[1]; var M = r[2];
      if (!vc) throw new Error("no H.264 encoder on this phone");
      var abuf = buf;
      return (aC && aC.sampleRate !== SR ? resampleBuf(buf, aC.sampleRate) : Promise.resolve(buf)).then(function (b2) {
        abuf = b2;
        muxer = new M.Muxer({ target: new M.ArrayBufferTarget(), video: { codec: "avc", width: W, height: H, frameRate: fps }, audio: aC ? { codec: aC.m, numberOfChannels: 2, sampleRate: aC.sampleRate } : undefined, fastStart: "in-memory", firstTimestampBehavior: "offset" });
        venc = new VideoEncoder({ output: function (c, m) { muxer.addVideoChunk(c, m); }, error: function (e) { err = e; } }); venc.configure(vc);
        if (aC) {
          aenc = new AudioEncoder({ output: function (c, m) { muxer.addAudioChunk(c, m); }, error: function (e) { err = e; } });
          aenc.configure({ codec: aC.codec, sampleRate: aC.sampleRate, numberOfChannels: 2, bitrate: aC.bitrate });
          var L = abuf.getChannelData(0), R = abuf.numberOfChannels > 1 ? abuf.getChannelData(1) : L, CH = 4096;
          for (var o = 0; o < abuf.length; o += CH) {
            var n = Math.min(CH, abuf.length - o), d = new Float32Array(n * 2); d.set(L.subarray(o, o + n), 0); d.set(R.subarray(o, o + n), n);
            var ad = new AudioData({ format: "f32-planar", sampleRate: aC.sampleRate, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o * 1e6 / aC.sampleRate), data: d });
            aenc.encode(ad); ad.close();
          }
        }
        var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var g = cv.getContext("2d");
        var f = 0;
        function step() {
          if (err) return Promise.reject(err);
          if (st.exp.cancel) return Promise.reject(new Error("cancelled"));
          var end = Math.min(N, f + 6);
          for (; f < end; f++) {
            frame(g, W, H, plan, f / fps);
            var vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / fps), duration: Math.round(1e6 / fps) });
            venc.encode(vf, { keyFrame: f % (fps * 2) === 0 }); vf.close();
          }
          st.exp.f = f; var left = (performance.now() - t0) / f * (N - f) / 1000;
          msg("📤 Making MP4 " + W + "×" + H + " · frame " + f + " / " + N + " · ~" + Math.ceil(left) + " s left");
          if (f >= N) return Promise.resolve();
          return new Promise(function (r) { (function w() { if (venc.encodeQueueSize > 6) setTimeout(w, 4); else setTimeout(r, 0); })(); }).then(step);
        }
        return step();
      }).then(function () { return Promise.all([venc.flush(), aenc ? aenc.flush() : null]); }).then(function () {
        venc.close(); if (aenc) aenc.close(); muxer.finalize();
        var blob = new Blob([muxer.target.buffer], { type: "video/mp4" }), id = "F" + (hash(JSON.stringify(plan.ev.map(function (e) { return [e.kind, e.who, e.text]; }))) % 1e8).toString(36).toUpperCase();
        st.lastExport = { blob: blob, w: W, h: H, frames: N, fps: fps, dur: plan.dur, audio: aC ? aC.m : "", video: vc.codec, id: id, ms: Math.round(performance.now() - t0) };
        st.exp = null; setBusy(false);
        msg("✓ MP4 ready · " + W + "×" + H + " · " + fmt(plan.dur) + " · " + (blob.size / 1e6).toFixed(1) + " MB" + (aC ? "" : " · no sound (this phone can't encode audio)") + (opt.noSave ? "" : " · saving…"));
        if (!opt.noSave) save(blob, id);
        return st.lastExport;
      });
    }).catch(function (e) {
      try { venc && venc.state !== "closed" && venc.close(); aenc && aenc.state !== "closed" && aenc.close(); } catch (x) {}
      st.exp = null; setBusy(false); msg("Export stopped: " + ((e && e.message) || e)); throw e;
    });
  }
  function resampleBuf(buf, rate) {
    var OAC = window.OfflineAudioContext; var ac = new OAC(2, Math.ceil(buf.duration * rate), rate), s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination); s.start(0); return ac.startRendering();
  }
  function save(blob, id) {
    function dl() { var a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = "mini-maker-film-" + id + ".mp4"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); msg("✓ Saved mini-maker-film-" + id + ".mp4"); }
    var P = window.MMPay; if (P && P.needVideo && !(P.isPro && P.isPro())) P.needVideo(id, function (ok) { if (ok) dl(); }); else dl();
  }

  /* ---------------- screen ---------------- */
  function css() {
    if ($("mm130css")) return;
    var s = document.createElement("style"); s.id = "mm130css";
    s.textContent = [
      "#mm130{position:fixed;inset:0;z-index:9000;background:#0b0b0d;color:#fff;display:flex;flex-direction:column;font:14px/1.4 system-ui,sans-serif}#mm130[hidden]{display:none}",
      "#mm130 .mm130hd{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #2c2c2e;flex:none}#mm130 .mm130hd b{font-size:16px}",
      "#mm130x{margin-left:auto;width:36px;height:36px;border-radius:50%;border:0;background:#2c2c2e;color:#fff;font:700 17px system-ui;cursor:pointer}",
      "#mm130 .mm130bd{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:10px}",
      "#mm130 .mm130view{position:relative;width:100%;max-width:820px;align-self:center;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden;flex:none}",
      "#mm130cv{width:100%;height:100%;display:block}",
      "#mm130pp{position:absolute;left:8px;top:8px;width:40px;height:34px;border:0;border-radius:10px;background:rgba(255,255,255,.92);color:#000;font:700 15px system-ui;cursor:pointer}",
      "#mm130time{position:absolute;left:54px;top:17px;font:600 12px system-ui;color:#fff;text-shadow:0 1px 3px #000}",
      "#mm130 .mm130row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#mm130 .mm130row .x-btn{min-height:42px}",
      "#mm130go{flex:1 1 160px;font-size:16px !important}#mm130exp{flex:1 1 120px}",
      "#mm130txt{width:100%;box-sizing:border-box;min-height:130px;border-radius:12px;padding:10px;font:13.5px/1.45 ui-monospace,Menlo,monospace;resize:vertical;background:#1c1c1e;color:#fff;border:1px solid #3a3a3c}",
      "#mm130msg{min-height:18px;color:#ffd60a;font-size:13px}",
      "#mm130 h4{margin:4px 0 0;font-size:13px;color:#c7c7cc;font-weight:600}",
      "#mm130cast,#mm130scenes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}",
      "#mm130cast li{display:flex;align-items:center;gap:6px;background:#1c1c1e;border-radius:10px;padding:5px 8px}#mm130cast li i{width:14px;height:14px;border-radius:50%;flex:none}",
      "#mm130cast li span{flex:1;min-width:0;font-size:12px;color:#c7c7cc}#mm130cast li b{font-size:13px}#mm130cast button{min-height:32px;min-width:40px;border:0;border-radius:8px;background:#2c2c2e;color:#fff;cursor:pointer}",
      ".mm130sc{width:100%;text-align:left;border:0;border-radius:10px;padding:7px 10px;background:#1c1c1e;color:#fff;font:600 13px system-ui;cursor:pointer}.mm130sc span{display:block;font-weight:400;font-size:11.5px;color:#aeaeb2}",
      ".mm130sc.is-cur{background:#ffd60a;color:#000}.mm130sc.is-cur span{color:#333}",
      "#mm130 .is-busy{opacity:.5;pointer-events:none}",
      "@media (orientation:landscape) and (min-width:700px){#mm130 .mm130bd{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);align-items:start}#mm130 .mm130view{grid-column:1;grid-row:1 / span 6;max-width:none;align-self:start;position:sticky;top:0}#mm130 .mm130bd>*:not(.mm130view){grid-column:2}}",
      "#mm130open{white-space:nowrap}"].join("\n");
    document.head.appendChild(s);
  }
  function el() {
    var d = $("mm130"); if (d) return d;
    css(); d = document.createElement("div"); d.id = "mm130"; d.hidden = true; d.setAttribute("aria-label", "Make Film"); // no role=dialog: v125 would add a second ✕ (this screen has its own ✕ / Esc / Back)
    var saved = null; try { saved = localStorage.getItem("mm-v130-script"); } catch (e) {}
    d.innerHTML = '<div class="mm130hd"><b>🎬 Make Film</b><span class="x-note">script → voices → lip sync → music → MP4</span><button id="mm130x" type="button" aria-label="Close">✕</button></div>' +
      '<div class="mm130bd"><div class="mm130view"><canvas id="mm130cv" width="640" height="360" aria-label="Film preview"></canvas><button id="mm130pp" type="button" aria-label="Play" aria-pressed="false">▶</button><span id="mm130time">0:00 / 0:00</span></div>' +
      '<div class="mm130row"><button class="x-btn x-btn--go" type="button" id="mm130go">🎬 Make Film</button><button class="x-btn" type="button" id="mm130exp">📤 Export MP4</button></div>' +
      '<div id="mm130msg" role="status" aria-live="polite">Paste a script: one line each like “Ravi: Hello!”, “Scene 2: The palace”, plain lines = narrator, (stage directions).</div>' +
      '<textarea id="mm130txt" spellcheck="false" aria-label="Film script"></textarea>' +
      '<h4>Cast · voices</h4><ul id="mm130cast" aria-label="Cast"></ul><h4>Scenes</h4><ol id="mm130scenes" aria-label="Scenes"></ol></div>';
    document.body.appendChild(d);
    $("mm130txt").value = saved || SAMPLE;
    $("mm130x").addEventListener("click", close);
    $("mm130go").addEventListener("click", function () { actx(); build().then(function (ok) { if (ok) play(0); }); });
    $("mm130exp").addEventListener("click", function () { if (st.exp) { st.exp.cancel = true; return; } exportMp4().catch(function () {}); });
    $("mm130pp").addEventListener("click", function () { if (st.playing) pause(); else if (!st.plan) build().then(function (ok) { if (ok) play(0); }); else play(); });
    $("mm130txt").addEventListener("input", function () { var p = parse(this.value); msg(p.scenes.length + " scene" + (p.scenes.length === 1 ? "" : "s") + " · " + p.cast.length + " character" + (p.cast.length === 1 ? "" : "s") + (p.errs.length ? " · " + p.errs[0] : "") + " · tap 🎬 Make Film"); });
    $("mm130scenes").addEventListener("click", function (e) { var b = e.target.closest(".mm130sc"); if (b && st.plan) { var s = st.plan.scenes[+b.dataset.i]; if (s) { if (st.playing) seek(s.t0); else play(s.t0); } } });
    $("mm130cast").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b || !st.plan || st.busy) return; var c = st.plan.byKey[b.dataset.k]; if (!c) return;
      if (b.dataset.a === "next") { // next free voice of all voices
        var taken = {}; st.plan.cast.forEach(function (x) { if (x !== c) taken[x.sid] = 1; });
        var i0 = VOICES.indexOf(voiceOf(c.sid)); for (var j = 1; j <= VOICES.length; j++) { var v = VOICES[(i0 + j) % VOICES.length]; if (!taken[v.sid]) { c.sid = v.sid; break; } }
        c.pick = 1; drawCast(); msg(c.name + " → " + voiceOf(c.sid).t + " · tap 🎬 Make Film to use it");
      }
      if (b.dataset.a === "hear") { var it = { text: "Hello, I am " + c.name + ".", mood: "" }; voiceLine(it, c.sid).then(function (v) { var ac = actx(); if (!ac) return; var bb = ac.createBuffer(1, v.pcm.length, v.sr); bb.getChannelData(0).set(v.pcm); var s = ac.createBufferSource(); s.buffer = bb; s.connect(ac.destination); s.start(); }, function (er) { msg("Voice: " + (er.message || er)); }); }
    });
    document.addEventListener("keydown", function (e) { if (st.open && e.key === "Escape") close(); });
    window.addEventListener("popstate", function () { if (st.open) close(true); });
    return d;
  }
  function drawCast() {
    var u = $("mm130cast"); if (!u || !st.plan) return;
    u.innerHTML = st.plan.cast.map(function (c) { var v = voiceOf(c.sid); return '<li><i style="background:' + c.look.shirt + '"></i><b>' + esc(c.name) + '</b><span>' + esc(v.t) + ' · ' + c.n + ' line' + (c.n === 1 ? "" : "s") + '</span><button type="button" data-a="hear" data-k="' + esc(c.key) + '" aria-label="Hear ' + esc(c.name) + '">🔊</button><button type="button" data-a="next" data-k="' + esc(c.key) + '" aria-label="Change ' + esc(c.name) + ' voice">🔀</button></li>'; }).join("");
  }
  function drawScenes() {
    var u = $("mm130scenes"); if (!u || !st.plan) return;
    u.innerHTML = st.plan.scenes.map(function (s, i) { var who = s.who.map(function (k) { return st.plan.byKey[k] ? st.plan.byKey[k].name : k; }).join(", "); return '<li><button type="button" class="mm130sc" data-i="' + i + '">' + s.n + ". " + esc(s.title) + '<span>' + s.items.length + " line" + (s.items.length === 1 ? "" : "s") + (who ? " · " + esc(who) : "") + " · " + fmt(s.t0) + "</span></button></li>"; }).join("");
  }
  function setBusy(b) { ["mm130go", "mm130txt", "mm130cast"].forEach(function (id) { var x = $(id); if (x) x.classList.toggle("is-busy", !!b); }); var e = $("mm130exp"); if (e) { e.textContent = st.exp ? "■ Stop export" : "📤 Export MP4"; e.classList.toggle("is-busy", !!b && !st.exp); } }
  function ppBtn() { var b = $("mm130pp"); if (!b) return; b.textContent = st.playing ? "❚❚" : "▶"; b.setAttribute("aria-label", st.playing ? "Pause" : "Play"); b.setAttribute("aria-pressed", st.playing ? "true" : "false"); }
  function open() {
    var d = el(); d.hidden = false; st.open = true;
    try { history.pushState({ mm130: 1 }, ""); st.pushed = true; } catch (e) {}
    try { if (window.HS && HS.S && HS.S.play && $("play")) $("play").click(); } catch (e) {}
    if (!st.plan) { var p = parse($("mm130txt").value); p.byKey = {}; p.cast.forEach(function (c) { c.look = look(c); p.byKey[c.key] = c; }); st.plan = timeline(p); drawCast(); drawScenes(); }
    drawNow(); return d;
  }
  function close(fromPop) { pause(); var d = $("mm130"); if (d) d.hidden = true; if (st.open && st.pushed && fromPop !== true) { st.pushed = false; try { history.back(); } catch (e) {} } st.open = false; }

  /* ---------------- entry button: rail → Story ---------------- */
  function mountBtn() {
    if ($("mm130open")) return;
    var anchor = $("mm127open") || $("v3row"), b = document.createElement("button");
    b.type = "button"; b.id = "mm130open"; b.className = "x-btn"; b.textContent = "🎬 Make Film"; b.title = "Paste a script → voices, lip sync, music → MP4";
    b.setAttribute("data-g125", "story");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(b, anchor); else (document.querySelector(".x-right") || document.body).appendChild(b);
    b.addEventListener("click", open);
    try { var M = window.MM125; if (M && M.GROUPS) { M.GROUPS.forEach(function (g) { if (g.k === "story" && g.sel.indexOf("#mm130open") < 0) g.sel.push("#mm130open"); }); var c = M.rail && M.rail().cur; if (c) M.setGroup(c, false); } } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountBtn); else mountBtn();
  setTimeout(mountBtn, 900);

  window.MM130 = { VERSION: VERSION, parse: parse, guess: guess, VOICES: VOICES, SAMPLE: SAMPLE, open: open, close: close, isOpen: function () { return st.open; },
    api: function () { return { build: build, play: play, pause: pause, seek: seek, t: now, dur: function () { return st.plan ? st.plan.dur : 0; }, plan: function () { return st.plan; }, playing: function () { return st.playing; }, busy: function () { return st.busy; },
      mouth: function (k, t) { return st.plan ? mouth(st.plan, k, t) : 0; }, mix: function () { return st.mixBuf; }, frame: frame, exportMp4: exportMp4, last: function () { return st.lastExport; },
      snapshot: function () { var c = $("mm130cv"); return c ? c.toDataURL("image/jpeg", 0.85) : ""; } }; } };
})();
