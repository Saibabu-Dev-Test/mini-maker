/* Mini Maker v71 · Auto Director
   Story -> validated JSON plan (scenes, shots, cast, positions, actions, expressions, dialogue, camera moves, VFX, music mood)
   -> timeline built through the Script tab engine (MMScript) + Hero VFX (MMHERO) + Pro camera keys (S.v3.ck) + mood music.
   The app has no server LLM, so the plan comes from (1) Chrome's on-device Prompt API (LanguageModel) when the browser has it,
   (2) any free chat AI: "Copy prompt" -> paste its JSON back, or (3) the offline rule-based reader below.
   The plan is editable (forms + raw JSON). Reusable Cast and Series/Episodes with JSON import/export. UI in English;
   dialogue stays in whatever language the user writes (the project's Content language). */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- vocab (kept in step with script.js / powers.js / hero.js) ---------- */
  var PLACES = ["park", "road", "home", "office", "kitchen", "bedroom", "village", "forest", "studio"];
  var TIMES = ["day", "evening", "night"];
  var SKYOF = { day: "sky", evening: "sunset", night: "night" };
  var HEADW = { park: "PARK", road: "CITY ROAD", home: "HOME", office: "OFFICE", kitchen: "KITCHEN", bedroom: "BEDROOM", village: "VILLAGE", forest: "FOREST", studio: "STUDIO" };
  var INSIDE = { home: 1, office: 1, kitchen: 1, bedroom: 1, studio: 1 };
  var TYPES = ["man", "woman", "boy", "girl", "oldman", "oldwoman", "baby"];
  var CLOTHES = ["casual", "shirt", "kurta", "saree", "dress", "military", "police", "doctor", "chef", "suit"];
  var EMOS = ["Normal", "Happy", "Sad", "Angry", "Surprised", "Crying", "Laughing", "Scared", "Shy"];
  var SHOTS = ["wide", "full", "mid", "close", "xclose"];
  var CAMS = ["static", "push_in", "pull_out", "orbit_left", "orbit_right", "crane_up", "crane_down", "low_angle", "high_angle", "dolly_in", "orbit", "crane", "over_shoulder", "close_up", "wide", "dutch_tilt", "tracking"];
  var CAMN = { static: "Static", push_in: "Push in", pull_out: "Pull out", orbit_left: "Orbit left", orbit_right: "Orbit right", crane_up: "Crane up", crane_down: "Crane down", low_angle: "Low angle (hero)", high_angle: "High angle",
    dolly_in: "🎬 Dolly in", orbit: "🎬 Orbit around", crane: "🎬 Crane shot", over_shoulder: "🎬 Over the shoulder", close_up: "🎬 Close-up", wide: "🎬 Wide shot", dutch_tilt: "🎬 Dutch tilt", tracking: "🎬 Tracking" };
  var MOODS = ["none", "happy", "comedy", "epic", "angry", "suspense", "sad", "love", "food"];
  var BASE_ACTS = ["Hi", "Wave", "Point", "Think", "Nod", "Shake head", "Laugh", "Cry", "Angry stomp", "Surprised", "Scared", "Shy", "Clap", "Celebrate", "Phone call", "Walk", "Dance", "Sit", "Sit on floor", "Hug knees", "Kneel", "Side sit",
    // v80: fight / move actions that the 3D people play with real clips (mm3d.js ACT) and the 2D rig draws
    "Run", "Punch", "Punch R", "Kick", "Fight", "Block", "Dodge", "Hit", "Fall down"];
  function ACTS() { var a = BASE_ACTS.slice(); if (window.MMPOW) window.MMPOW.ALL.forEach(function (x) { if (a.indexOf(x) < 0) a.push(x); }); return a; }
  function VFX() { return window.MMHERO ? window.MMHERO.PRE.map(function (p) { return p[0]; }) : []; }
  function vfxName(id) { var p = window.MMHERO && window.MMHERO.PRE.filter(function (x) { return x[0] === id; })[0]; return p ? p[1] : id; }
  var COLS = ["#1565c0", "#c62828", "#2e7d32", "#6a1b9a", "#ef6c00", "#00838f", "#37474f", "#ad1457"];
  var EMBLEMS = ["star", "bolt", "diamond", "shield", "circle", "letter"];

  /* ---------- v75 Team Shakti: our own heroes, powers, starter episode ---------- */
  // power id -> [name, hero FX ids (hero.js), body action, script words]
  var POWERS = {
    lightning: ["Lightning", ["lightning", "blast"], "", /lightning|thunder|vajra ?bolt|electric|zap/i],
    fire: ["Fire", ["fireball", "aura"], "", /fire ?ball|fire|flame|burn|agni ?astra/i],
    flying: ["Flying", ["trail"], "Fly", /\bfl(y|ies|ew|ying)\b|soar|swoop/i],
    shield: ["Shield", ["shield"], "", /shield|force ?field|kavach|protect|block(s|ed)?/i],
    portals: ["Portals", ["portal", "magic"], "", /portal|teleport|warp|maaya|illusion/i],
    strength: ["Strength", ["shock", "crack"], "Super jump", /ground ?slam|slam|smash|super ?punch|lifts? the|stomp|shake(s)? the ground/i],
    dark: ["Dark energy", ["aura", "blast"], "Hover", /dark ?energy|shadow|darkness|dark (blast|power)/i],
    ice: ["Ice", ["ice"], "", /\bice\b|freez|frost/i],
    laser: ["Laser eyes", ["laser"], "", /laser|eye ?beam/i],
    speed: ["Super speed", ["trail"], "", /speed|dash|zoom/i],
    energy: ["Energy blast", ["blast"], "", /energy|beam|blast|power ?ball/i]
  };
  function teamHero(nm, type, suit, acc, emb, cape, capeCol, mask, maskCol, powers, fx, villain) {
    return { name: nm, type: type, clothes: "casual", powers: powers, villain: villain ? 1 : undefined,
      hero: { suit: "hero", suitCol: suit, suitAcc: acc, emblem: emb, embCol: acc, cape: cape ? "on" : "", capeCol: capeCol, mask: mask, maskCol: maskCol, fxCol: fx } };
  }
  var TEAM = [
    teamHero("Vajra", "man", "#1565c0", "#cfd8dc", "bolt", true, "#b0bec5", "eye", "#0d47a1", ["lightning", "flying"], "#82b1ff"),
    teamHero("Agni", "woman", "#c62828", "#ff9800", "circle", false, "#ff9800", "eye", "#b71c1c", ["fire"], "#ff6d00"),
    teamHero("Garuda", "man", "#c9a227", "#ffffff", "diamond", true, "#ffffff", "", "#c9a227", ["flying", "speed"], "#fff59d"),
    teamHero("Kavach", "man", "#2e7d32", "#cfd8dc", "shield", false, "#cfd8dc", "full", "#1b5e20", ["shield"], "#69f0ae"),
    teamHero("Maaya", "woman", "#6a1b9a", "#00897b", "star", true, "#00897b", "eye", "#4a148c", ["portals"], "#b388ff"),
    teamHero("Bheem", "man", "#b87333", "#5d4037", "circle", false, "#5d4037", "", "#5d4037", ["strength"], "#ffcc80"),
    teamHero("Andhakar", "man", "#111111", "#b71c1c", "bolt", true, "#b71c1c", "full", "#000000", ["dark"], "#d50000", true)
  ];
  var TEAM_STORY = "Night falls on the city road. The villain Andhakar rises with dark energy and attacks the city. Vajra calls Team Shakti: Garuda flies in, Agni throws fire, Kavach raises his shield, Maaya opens a portal and Bheem lands with a ground slam. The battle is fierce, but together they defeat Andhakar. In the morning the team celebrates.";
  function teamEpisode() {
    var P7 = { Garuda: 0.1, Agni: 0.23, Vajra: 0.36, Kavach: 0.49, Maaya: 0.62, Bheem: 0.75, Andhakar: 0.9 };
    return { title: "Team Shakti · Ep 1: Andhakar's Night", mode: "3d", music: "epic", cast: TEAM.map(function (c) { return JSON.parse(JSON.stringify(c)); }), scenes: [
      { place: "road", time: "night", music: "suspense", shots: [
        { who: "Andhakar", action: "Hover", vfx: ["aura"], expression: "Angry", shot: "full", camera: "low_angle" },
        { who: "Andhakar", say: "Tonight this city belongs to the dark!", action: "Laugh", expression: "Angry", shot: "mid", camera: "push_in" },
        { who: "Andhakar", action: "Stretch punch", vfx: ["blast", "impact"], impact: "BOOM!", expression: "Angry", shot: "full", camera: "static" }] },
      { place: "road", time: "night", music: "epic", positions: P7, shots: [
        { who: "Vajra", action: "Land", vfx: ["lightning"], expression: "Angry", shot: "full", camera: "low_angle" },
        { who: "Vajra", say: "Team Shakti, assemble!", expression: "Angry", shot: "mid", camera: "push_in" },
        { who: "Garuda", action: "Fly", vfx: ["trail"], expression: "Happy", shot: "full", camera: "crane_up" },
        { who: "Agni", action: "Jump", vfx: ["fireball"], expression: "Angry", shot: "full", camera: "orbit_left" },
        { who: "Kavach", say: "Shield up!", vfx: ["shield"], expression: "Normal", shot: "mid", camera: "static" },
        { who: "Maaya", action: "Hover", vfx: ["portal"], expression: "Normal", shot: "full", camera: "orbit_right" },
        { who: "Bheem", action: "Super jump", vfx: ["shock", "crack", "impact"], impact: "BOOM!", expression: "Angry", shot: "full", camera: "low_angle" }] },
      { place: "road", time: "night", music: "angry", positions: P7, shots: [
        { who: "Andhakar", say: "You cannot stop the dark!", vfx: ["blast"], expression: "Angry", shot: "mid", camera: "push_in" },
        { who: "Kavach", say: "Not today!", vfx: ["shield"], expression: "Angry", shot: "mid", camera: "static" },
        { who: "Vajra", action: "Fly punch", vfx: ["lightning", "impact"], impact: "ZAP!", expression: "Angry", shot: "full", camera: "orbit_left" },
        { who: "Agni", action: "Stretch punch", vfx: ["fireball", "impact"], impact: "WHAM!", expression: "Angry", shot: "full", camera: "static" },
        { who: "Maaya", say: "Lost in my portal!", vfx: ["magic"], expression: "Happy", shot: "mid", camera: "static" },
        { who: "Bheem", action: "Land", vfx: ["shock", "crack", "impact"], impact: "BOOM!", expression: "Angry", shot: "full", camera: "low_angle" },
        { who: "Andhakar", say: "No… the light!", action: "Scared", vfx: ["dizzy"], expression: "Scared", shot: "mid", camera: "high_angle" }] },
      { place: "road", time: "day", music: "happy", positions: { Garuda: 0.12, Agni: 0.27, Vajra: 0.42, Kavach: 0.57, Maaya: 0.72, Bheem: 0.87 }, shots: [
        { who: "Vajra", say: "The city is safe. Together we are Shakti!", expression: "Happy", shot: "mid", camera: "push_in" },
        { who: "Bheem", action: "Celebrate", vfx: ["confetti"], expression: "Laughing", shot: "wide", camera: "pull_out" },
        { who: "Agni", action: "Celebrate", expression: "Happy", shot: "wide", camera: "static" },
        { who: "Garuda", action: "Celebrate", expression: "Happy", shot: "wide", camera: "static" },
        { who: "Kavach", action: "Celebrate", expression: "Happy", shot: "wide", camera: "static" },
        { who: "Maaya", action: "Celebrate", vfx: ["sparkle"], expression: "Happy", shot: "wide", camera: "crane_up" }] }
    ] };
  }
  function teamByName(n) { var k = String(n || "").toLowerCase(); for (var i = 0; i < TEAM.length; i++) if (TEAM[i].name.toLowerCase() === k) return TEAM[i]; return null; }
  // a hero costume for a name: the Cast library first, then Team Shakti
  function heroFor(n) { var k = String(n || "").toLowerCase(), c = (D.cast || []).filter(function (x) { return x.name.toLowerCase() === k && x.hero; })[0] || teamByName(n) || (window.MM123 && window.MM123.find(n)); return c || null; } // v123: + the Ramayana / Mahabharata cast
  // hero FX words in a script/story sentence; a hero's own powers win (their FX), then the general words
  // words that mean a power for anyone (plain "protects" or "runs fast" do not)
  var STRICT = [[["lightning"], /lightning|thunder ?bolt/i], [["fireball"], /fire ?ball|throws? fire|shoots? fire/i], [["shield"], /force ?field|shield bubble|raises? (his|her|their|a) shield|energy shield/i],
    [["portal"], /portal/i], [["shock", "crack"], /ground ?slam|superhero landing/i], [["aura", "blast"], /dark energy/i], [["ice"], /ice blast|freezes?\b/i], [["laser"], /laser|eye ?beams?/i], [["blast"], /energy (blast|beam|ball)|power ?ball/i]];
  function fxWords(text, c) {
    var t = String(text || ""), r = [];
    if (c && Array.isArray(c.powers)) {
      c.powers.forEach(function (p) { var P = POWERS[p]; if (P && P[3].test(t)) P[1].forEach(function (x) { if (r.indexOf(x) < 0) r.push(x); }); });
      if (!r.length && /uses? (his|her|their) powers?|powers? up|attacks?|strikes?/i.test(t)) { var P0 = POWERS[c.powers[0]]; if (P0) r = P0[1].slice(); }
    }
    if (!r.length) STRICT.forEach(function (q) { if (r.length < 2 && q[1].test(t)) q[0].forEach(function (x) { if (r.length < 2 && r.indexOf(x) < 0) r.push(x); }); });
    if (/suits? up|suit-up|transforms?|in (his|her) (hero )?(suit|costume)/i.test(t) && r.indexOf("aura") < 0) r.push("aura");
    if (/superhero landing|lands? hard|crash(es)? down/i.test(t)) ["shock", "crack"].forEach(function (x) { if (r.indexOf(x) < 0) r.push(x); });
    return r.slice(0, 3);
  }
  // v106: the Cast library for the other modules (photo characters made by face.js carry their whole look: c.look with look.face)
  function lookFor(n) { var k = String(n || "").toLowerCase(), c = (D.cast || []).filter(function (x) { return x && x.name && x.name.toLowerCase() === k && x.look; })[0] || (window.MM123 && window.MM123.find(n)); return c && c.look ? JSON.parse(JSON.stringify(c.look)) : null; } // v123: + the epic cast (Rama, Krishna…)
  function addCastEntry(e) {
    if (!e || !e.name) return null; var n = String(e.name).trim().slice(0, 30), k = n.toLowerCase(); if (!n || isTeam(n)) return null;
    var c = { name: n, type: e.type || "man", clothes: e.clothes || "casual" }; if (e.look) c.look = JSON.parse(JSON.stringify(e.look)); if (e.hero) c.hero = JSON.parse(JSON.stringify(e.hero));
    D.cast = (D.cast || []).filter(function (x) { return x.name.toLowerCase() !== k; }); D.cast.push(c); save(); try { if (document.getElementById("dirbox") || D) view(); } catch (er) {} return c;
  }
  window.MMTEAM = { POWERS: POWERS, TEAM: TEAM, byName: teamByName, heroFor: heroFor, fxWords: fxWords, episode: teamEpisode, lookFor: lookFor, addCast: addCastEntry, cast: function () { return (D.cast || []).slice(); } };

  /* ---------- state ---------- */
  var D = { story: "", title: "", mode: "3d", plan: null, cast: [], series: [], cur: -1, json: false };
  try { var sv = JSON.parse(localStorage.getItem("mm-director") || "null"); if (sv && typeof sv === "object") D = Object.assign(D, sv); } catch (e) {}
  var svT = 0;
  // ready-made heroes (Team Shakti) always stay in the Cast library; they can't be deleted or overwritten
  function isTeam(n) { return !!teamByName(n); }
  function keepTeam() { if (!Array.isArray(D.cast)) D.cast = []; TEAM.forEach(function (c) { if (!D.cast.some(function (x) { return x && x.name && x.name.toLowerCase() === c.name.toLowerCase(); })) D.cast.push(JSON.parse(JSON.stringify(c))); }); }
  keepTeam();
  function save() { clearTimeout(svT); svT = setTimeout(function () { try { localStorage.setItem("mm-director", JSON.stringify(D)); } catch (e) {} }, 300); }

  /* ---------- validation: anything in -> a clean plan out ---------- */
  function pick(v, list, def) { if (v == null) return def; var s = String(v).trim(), l = s.toLowerCase().replace(/[\s-]+/g, "_"); for (var i = 0; i < list.length; i++) if (String(list[i]).toLowerCase().replace(/[\s-]+/g, "_") === l) return list[i]; return def; }
  function pickAct(v) {
    if (!v) return ""; var A = ACTS(), r = pick(v, A, ""); if (r) return r;
    var s = String(v).toLowerCase(); for (var i = 0; i < A.length; i++) if (s.indexOf(A[i].toLowerCase()) >= 0) return A[i];
    var k = guessAct(s); return k || "";
  }
  function col(v, d) { return /^#[0-9a-f]{6}$/i.test(String(v || "")) ? String(v).toLowerCase() : d; }
  function cleanName(n) { return String(n || "").replace(/[()\[\]*:：\n\r]/g, " ").replace(/\s+/g, " ").trim().slice(0, 30); }
  function cleanSay(t) { return String(t || "").replace(/[()\[\]*]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300); }
  function heroOf(h, i) {
    if (!h || h === false) return null;
    if (h === true) h = {};
    var o = { suit: h.suit === false ? "" : "hero", suitCol: col(h.suitCol || h.color, COLS[i % COLS.length]), suitAcc: col(h.suitAcc || h.accent, COLS[(i + 1) % COLS.length]),
      emblem: pick(h.emblem, EMBLEMS, "star"), embCol: col(h.embCol, "#ffd600"), cape: h.cape === false ? "" : (h.cape ? "on" : ""), capeCol: col(h.capeCol, COLS[(i + 1) % COLS.length]),
      mask: h.mask === "none" || h.mask === false ? "" : pick(h.mask, ["eye", "full"], h.mask ? "eye" : ""), maskCol: col(h.maskCol, COLS[i % COLS.length]) };
    if (col(h.fxCol, "")) o.fxCol = col(h.fxCol, "");
    if (o.emblem === "letter") o.embTxt = String(h.embTxt || h.letter || "").slice(0, 2) || "H";
    return o;
  }
  function validate(p) {
    var warn = [];
    if (typeof p === "string") p = parseJSON(p);
    if (!p || typeof p !== "object") throw new Error("The plan is not a JSON object");
    var out = { title: String(p.title || D.title || "My episode").slice(0, 60), mode: p.mode === "2d" ? "2d" : "3d", music: pick(p.music, MOODS, "none"), cast: [], scenes: [] };
    var byName = {};
    function addCast(c, i) {
      var n = cleanName(typeof c === "string" ? c : c && c.name); if (!n) return null; var k = n.toLowerCase();
      if (byName[k]) return byName[k];
      c = typeof c === "object" ? c : {};
      var ep = window.MM123 && window.MM123.find(n); // v123: an epic character keeps its own body type, powers and FX colour
      if (ep) { c = Object.assign({}, c); if (!c.type) c.type = ep.type; if (c.hero == null && ep.hero) c.hero = ep.hero; if (!c.powers && ep.powers) c.powers = ep.powers; if (c.villain == null && ep.villain) c.villain = 1; }
      var e = { name: n, type: pick(c.type, TYPES, guessType(n)), clothes: pick(c.clothes, CLOTHES, "casual"), hero: heroOf(c.hero, out.cast.length) };
      if (!e.hero) delete e.hero;
      if (Array.isArray(c.powers)) { var pw = c.powers.map(function (q) { return String(q).toLowerCase(); }).filter(function (q, qi, a) { return POWERS[q] && a.indexOf(q) === qi; }).slice(0, 4); if (pw.length) e.powers = pw; }
      if (c.villain) e.villain = 1;
      var lk = c.look && typeof c.look === "object" ? c.look : lookFor(n); if (lk) e.look = JSON.parse(JSON.stringify(lk)); // v106: photo character
      out.cast.push(e); byName[k] = e; return e;
    }
    (Array.isArray(p.cast) ? p.cast : []).slice(0, 12).forEach(addCast);
    var sc = Array.isArray(p.scenes) ? p.scenes : [];
    if (!sc.length) throw new Error("The plan has no scenes");
    sc.slice(0, 30).forEach(function (s, si) {
      if (!s || typeof s !== "object") return;
      var place = pick(s.place, PLACES, null); if (!place) { place = guessPlace(String(s.place || s.heading || "")) || "park"; if (s.place) warn.push("Scene " + (si + 1) + ": place '" + s.place + "' → " + place); }
      var o = { place: place, time: pick(s.time, TIMES, guessTime(String(s.time || s.heading || "")) || "day"), music: pick(s.music, MOODS, ""), pos: {}, shots: [] };
      if (s.title) o.title = String(s.title).slice(0, 60);
      var beats = Array.isArray(s.shots) ? s.shots : Array.isArray(s.beats) ? s.beats : [];
      beats.slice(0, 40).forEach(function (b) {
        if (!b || typeof b !== "object") return;
        var c = addCast(b.who || b.character || b.name); if (!c) { warn.push("Scene " + (si + 1) + ": a shot without a character was skipped"); return; }
        var say = cleanSay(b.say || b.dialogue || b.line || ""), act = pickAct(b.action || b.act);
        if (!say && !act) { warn.push("Scene " + (si + 1) + ": a shot with no dialogue and no action was skipped"); return; }
        var x = { who: c.name };
        if (say) x.say = say;
        if (act) x.action = act;
        x.expression = pick(b.expression || b.emotion || b.emo, EMOS, "Normal");
        x.shot = pick(b.shot, SHOTS, say ? "mid" : "full");
        x.camera = pick(b.camera || b.cam, CAMS, "static");
        var v = b.vfx; if (typeof v === "string") v = v.split(/[,;]+/); if (!Array.isArray(v)) v = [];
        x.vfx = v.map(function (q) { var id = String(q && typeof q === "object" ? q.id : q || "").trim(), r = pick(id, VFX(), ""); if (!r && window.MMHERO) window.MMHERO.PRE.forEach(function (pp) { if (!r && pp[1].toLowerCase() === id.toLowerCase()) r = pp[0]; }); return r; }).filter(function (q, qi, a) { return q && a.indexOf(q) === qi; }).slice(0, 3);
        if (b.impact || x.vfx.indexOf("impact") >= 0) { x.impact = String(b.impact || "POW!").toUpperCase().slice(0, 8); if (x.vfx.indexOf("impact") < 0) x.vfx.push("impact"); }
        if (!x.vfx.length) delete x.vfx;
        o.shots.push(x);
      });
      var pos = s.positions || s.pos || {};
      if (Array.isArray(pos)) pos.forEach(function (q) { if (q && q.who != null) pos[q.who] = q.x; });
      Object.keys(pos).forEach(function (n) { var c = byName[cleanName(n).toLowerCase()], v = +pos[n]; if (c && isFinite(v)) o.pos[c.name] = clamp(v > 1 ? v / 100 : v, 0.05, 0.95); });
      if (!Object.keys(o.pos).length) delete o.pos;
      if (!o.music) delete o.music;
      if (o.shots.length) out.scenes.push(o); else warn.push("Scene " + (si + 1) + " was empty and was skipped");
    });
    if (!out.scenes.length) throw new Error("No usable scenes in the plan");
    return { plan: out, warn: warn };
  }
  function parseJSON(t) {
    t = String(t || "").replace(/^\uFEFF/, "").trim();
    var f = t.match(/```(?:json)?\s*([\s\S]*?)```/i); if (f) t = f[1];
    var a = t.indexOf("{"), b = t.lastIndexOf("}"); if (a < 0 || b <= a) throw new Error("No JSON object found");
    t = t.slice(a, b + 1);
    try { return JSON.parse(t); } catch (e) { return JSON.parse(t.replace(/,\s*([}\]])/g, "$1").replace(/[“”]/g, '"')); }
  }

  /* ---------- offline rule-based reader (English / Tenglish / some Telugu) ---------- */
  var PLACE_KW = [["kitchen", /kitchen|vantagadi|వంటగది/i], ["bedroom", /bed ?room|padaka/i], ["office", /office|company|cabin|lab\b|ఆఫీస్/i], ["forest", /forest|jungle|adavi|అడవి|woods/i],
    ["village", /village|palle|ooru|గ్రామ|పల్లె/i], ["road", /road|street|city|town|market|building|roof|tower|bridge|rodd|రోడ్|సిటీ/i], ["park", /park|garden|field|ground|తోట|పార్క్/i],
    ["studio", /studio|stage|arena/i], ["home", /home|house|illu|intlo|room|hall|school|ఇల్లు|ఇంట్లో/i]];
  function guessPlace(t) {
    t = String(t || ""); var best = null, bi = Infinity;
    // a place after "in / at / on / into / to the …" wins over a place word used as a description ("office boy")
    PLACE_KW.forEach(function (k) { var re = new RegExp("\\b(in|at|on|into|inside|near|to|across|over|outside)\\s+(the\\s+|a\\s+|an\\s+)?(\\w+\\s+)?(" + k[1].source + ")", "i"), m = t.match(re); if (m && m.index < bi) { bi = m.index; best = k[0]; } });
    if (best) return best;
    t = t.replace(/\b(office|school|village|city|street|farm)\s+(boy|girl|man|woman|worker|kid|people|folk)s?\b/gi, " ");
    PLACE_KW.forEach(function (k) { var m = t.match(k[1]); if (m && m.index < bi) { bi = m.index; best = k[0]; } });
    return best;
  }
  function guessTime(t) { return /night|midnight|raa?th?i?ri\b|ratri|rathri|రాత్రి|dark/i.test(t) ? "night" : /evening|sunset|dusk|saa?yantram|sandhya|సాయంత్రం/i.test(t) ? "evening" : /morning|day|noon|udayam|పొద్దున/i.test(t) ? "day" : null; }
  function guessType(n) {
    var s = String(n).toLowerCase();
    if (/thatha|grandpa|old ?man|తాత/.test(s)) return "oldman"; if (/ammamma|nanamma|grandma|old ?woman|బామ్మ/.test(s)) return "oldwoman";
    if (/baby|paapa\b/.test(s)) return "baby"; if (/\bgirl\b|chinni|అమ్మాయి/.test(s)) return "girl"; if (/\bboy\b|bujji|kid|abbayi/.test(s)) return "boy";
    if (/amma|mother|\bmom\b|akka|chelli|wife|lady|madam|queen|woman|sita|priya|lakshmi|radha|anjali|divya|kavya|sneha|meena|geeta|rani|maya|lily|anna\b|mary|sara|emma|girl/.test(s)) return "woman";
    return "man";
  }
  var ACT_KW = [["Super jump", /super ?jump|leaps? (high|into the sky)|jumps? over the building/i], ["Fly punch", /fly(ing)? punch|punch(es)? (him|her|them)? ?(while|in the air)/i], ["Take off", /takes? off|lifts? off|blasts? off/i],
    ["Land", /\blands?\b|landing/i], ["Fly", /\bfl(y|ies|ew|ying)\b|egur|egir|ఎగుర/i], ["Hover", /hover/i], ["Double jump", /double jump/i], ["Long jump", /long jump|leaps? across/i],
    ["Jump", /\bjump(s|ed|ing)?\b|\bleap(s|ed)?\b|dook|దూక/i], ["Stretch punch", /stretch(es|y)? (arm )?punch|long punch/i],
    // v80: action words become real 3D actions (were all read as the cartoon "Stretch punch", and run / blast were dropped)
    ["Hit", /\b(is|gets|got|was) (hit|punched|kicked|struck)\b/i],
    ["Kick", /\bkick(s|ed|ing)?\b|\bthann(adu|indi|utadu|utundi|u|i)\b|తన్న/i],
    ["Punch R", /\bblast(s|ed|ing)?\b(?! off)|\bshoot(s|ing)?\b|\bshot (at|a|an|the)\b|\bzap(s|ped)?\b|\bfires? (at|a|an)\b|\bthrows? (a |an |the )?(fire|energy|power|light)/i],
    ["Punch", /\bpunch(es|ed|ing)?\b|\bhits?\b|\bstrikes?\b|\bsmash(es|ed)?\b|\bslaps?\b|\bgudd(u|adu|indi|utadu|uthadu|utundi|uthundi|esadu|esindi|aadu|ataadu)\b|\bkott(u|adu|indi|utadu|uthadu|utundi|uthundi|esadu|esindi|aadu)\b|గుద్ద|కొట్ట/i],
    ["Fight", /\bfight(s|ing)?\b|\bfought\b|\battack(s|ed|ing)?\b|\bbattles?\b|\bpotla(du|ta|adu|duthunnaru)|\bkotlata|పోట్లా|యుద్ధ/i],
    ["Dodge", /\bdodg(e|es|ed|ing)\b|\bducks?\b/i], ["Block", /\bblocks? (the|his|her|a)\b/i],
    ["Fall down", /\bfalls? (down|over)\b|\bfell\b|\bcollaps|\bknocked (down|out)\b|\bpad(ipoyadu|ipoyindi|ipotadu)\b|పడిపో/i],
    ["Run", /\bru(n|ns|nning)\b|\bran\b|\brush(es|ed)? (to|at|toward|away|in)\b|\bsprint|\bdash(es|ed)\b|\bparige(tt|t)(u|adu|indi|utadu|utundi|uthu)|పరిగెత్త|పరుగు/i],
    ["Inflate body", /inflat|balloon|puffs? up/i], ["Eyes pop out", /eyes? pop/i], ["Jaw drop", /jaw drop/i], ["Big head", /big head/i], ["Bounce", /bounc/i],
    ["Dance", /danc/i], ["Celebrate", /celebrat|cheer/i], ["Laugh", /laugh|navv/i], ["Cry", /\bcr(y|ies|ied|ying)\b|sob|weep|edch|edust/i], ["Angry stomp", /stomp|furious/i],
    ["Scared", /scared|afraid|terrified|trembl|bhay/i], ["Surprised", /surpris|shock|gasp/i], ["Shy", /\bshy|blush/i], ["Clap", /clap/i], ["Wave", /\bwav(e|es|ed|ing)\b|tata/i],
    ["Hi", /greets?|namaste|namaskar/i], ["Point", /\bpoints?\b|pointing/i], ["Think", /thinks?|ponder|wonder/i], ["Nod", /\bnods?\b/i], ["Shake head", /shakes? (his |her )?head/i],
    ["Phone call", /phone|calls?\b|calling/i]].concat(window.MMFLOOR ? window.MMFLOOR.KW.map(function (k) { return [k[0], new RegExp(k[1].source + (k[2] ? "|" + k[2].source : ""), "i")]; }) : []).concat([["Sit", /\bsits?\b|\bsat\b|\bk(oo|u)rchun|కూర్చు/i], ["Walk", /\bwalk|enters?|arrives?|comes? in|nadus/i]]);
  // v84: camera words in the story pick a movie shot ("close-up on Ravi", "the camera circles around them", "dutch angle"…)
  var CAM_KW = [["over_shoulder", /over (the|his|her|their) shoulders?/i], ["close_up", /close[- ]?up|extreme close/i], ["wide", /wide (shot|angle|view)|from far away|long shot|establishing/i], ["dutch_tilt", /dutch|tilted (camera|angle|frame)|camera tilts/i],
    ["dolly_in", /dolly|camera (moves|pushes|creeps) (in|closer)|slowly closer/i], ["orbit", /orbit|circles? (a)?round|360|spins? around (him|her|them)/i], ["crane", /crane|from above|rises above|bird'?s[- ]eye/i], ["tracking", /tracking|camera follows|follows (him|her|them)|chases?|runs? after/i]];
  function camWord(t) { for (var i = 0; i < CAM_KW.length; i++) if (CAM_KW[i][1].test(t || "")) return CAM_KW[i][0]; return ""; }
  function guessAct(t) { for (var i = 0; i < ACT_KW.length; i++) if (ACT_KW[i][1].test(t)) return window.MMFLOOR ? window.MMFLOOR.refine(ACT_KW[i][0], t) : ACT_KW[i][0]; return ""; }
  var VFX_KW = [["blast", /energy|blast|beam|power ?ball/i], ["laser", /laser|eye ?beam/i], ["fireball", /fire ?ball|fire\b|flame|burn/i], ["lightning", /lightning|thunder|electric|zap/i],
    ["ice", /\bice\b|freez|frost/i], ["shield", /shield|force ?field|protect/i], ["portal", /portal|wormhole|dimension/i], ["poof", /teleport|vanish|disappear|appear/i],
    ["aura", /aura|powers? up|glow(s|ing)?|transform/i], ["trail", /speed|fast|dash|zoom(s|ed)? (off|away)|runs? fast/i], ["shock", /shock ?wave|ground ?pound|slam/i],
    ["crack", /crack|smash(es)? the ground|crater/i], ["shock", /explo(de|des|ded|sion)|\bboom\b|blows? up|pel(indi|ipoyindi|utundi)|పేలి/i], ["smoke", /smoke|dust|explo(de|des|ded|sion)/i], ["magic", /magic|spell|wand/i], ["dizzy", /dizzy|knocked out|faint/i], ["sweat", /sweat|nervous|tired/i],
    ["anger", /angry|furious|kopam/i], ["heart", /\blove|heart|crush/i], ["sparkle", /sparkl|shin(e|y)|wow/i], ["confetti", /confetti|party|win(s|ner)?\b|celebrat/i]];
  var IMPACT = /\b(punch\w*|hit|hits|kick\w*|smash\w*|crash\w*|explod\w*|explosion|boom|bam|pow|strikes?|blows? up|gudd\w*|kott\w*|thann\w*|pel(indi|ipoyindi))\b|గుద్ద|కొట్ట|తన్న|పేలి/i;
  function guessVfx(t) { var r = []; VFX_KW.forEach(function (k) { if (r.length < 2 && k[1].test(t)) r.push(k[0]); }); if (IMPACT.test(t)) r.push("impact"); return r; }
  function guessEmo(t) {
    t = String(t).toLowerCase();
    if (/haha|hehe|laugh|navv|lol/.test(t)) return "Laughing"; if (/\bcr(y|ies|ied)|tears|weep/.test(t)) return "Crying";
    if (/sorry|sad|miss you|lonely|badha/.test(t)) return "Sad"; if (/angry|furious|kopam|shut up|how dare|get out|stop it|villain/.test(t)) return "Angry";
    if (/wow|what\?!|really\?|nijama|ayyo|oh my|surpris|shock/.test(t)) return "Surprised"; if (/help|scared|afraid|ghost|bhayam|run!/.test(t)) return "Scared";
    if (/shy|blush/.test(t)) return "Shy"; if (/happy|great|yay|thank|super|bagundi|awesome|we did it|hello|hi\b/.test(t)) return "Happy";
    return "Normal";
  }
  function guessMood(t) {
    return /villain|attack|fight|battle|monster|yuddh|yudham|యుద్ధ|युद्ध|kurukshetra|కురుక్షేత్ర|कुरुक्षेत्र|ravana|రావణ|रावण|robot|destroy|rescue|save the|hero|power|explod/i.test(t) ? "epic" : /ghost|dark|haunt|scared|mystery|creep/i.test(t) ? "suspense" :
      /love|romant|date\b|crush/i.test(t) ? "love" : /sad|cry|lost|goodbye|died|alone/i.test(t) ? "sad" : /funny|joke|silly|prank|laugh|comedy/i.test(t) ? "comedy" : /food|eat|hungry|biryani|cook/i.test(t) ? "food" : "happy";
  }
  var STOP = /^(The|A|An|And|But|Then|Next|Later|Meanwhile|Suddenly|When|While|After|Before|One|Once|In|On|At|He|She|They|It|We|I|You|His|Her|Their|This|That|There|Here|So|Now|Finally|Day|Night|Morning|Evening|Mr|Mrs|Ms|Dr|What|Why|How|Who|Where|Yes|No|Oh|Hey|Hi|Hello|Wow|Okay|OK|Scene|Episode|Chapter|With|From|Into|Over|Under|Everyone|Nobody|Someone|God|Sir|Madam|Boss|City|Earth)$/;
  function findNames(text, known) {
    var cnt = {}, m, re = /(^|[^A-Za-z'])([A-Z][a-z]{1,14})(?![A-Za-z])/g;
    while ((m = re.exec(text))) { var w = m[2]; if (STOP.test(w)) continue; cnt[w] = (cnt[w] || 0) + 1; }
    var re2 = /\b([A-Z][a-z]{1,14})\s*:/g; while ((m = re2.exec(text))) cnt[m[1]] = (cnt[m[1]] || 0) + 3;
    var re3 = /\b(?:named|called)\s+([A-Z][a-z]{1,14})/g; while ((m = re3.exec(text))) cnt[m[1]] = (cnt[m[1]] || 0) + 3;
    (known || []).forEach(function (c) { if (new RegExp("\\b" + c.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(text)) cnt[c.name] = (cnt[c.name] || 0) + 10; });
    return Object.keys(cnt).filter(function (k) { return cnt[k] >= 2 || (known || []).some(function (c) { return c.name === k; }); }).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 8);
  }
  // who has the powers: the nearest name before a power word in the same sentence (quotes removed)
  function powerSubj(story, names) {
    var out = [], txt = story.replace(/[“"][^”"]*[”"]/g, " , ");
    txt.split(/(?<=[.!?])\s+|\n/).forEach(function (st) {
      var re = /\b(super ?hero|powers?|fl(y|ies|ew|ying)|cape|mask|blast\w*|laser|transforms?|super ?jump\w*)\b/gi, m;
      while ((m = re.exec(st))) { var bestN = null, bp = -1; names.forEach(function (n) { var r = new RegExp("\\b" + n + "\\b|\\b(he|she|his|her)\\b", "gi"), q; while ((q = r.exec(st)) && q.index < m.index) { if (q.index > bp) { bp = q.index; bestN = q[1] ? (out[out.length - 1] || null) : n; } } }); if (bestN && out.indexOf(bestN) < 0) out.push(bestN); }
    });
    return out;
  }
  function offlinePlan(story, cast) {
    story = String(story || "").replace(/\r\n?/g, "\n").trim();
    if (!story) throw new Error("Write a story first");
    if (window.MMStory) story = window.MMStory.prep(story); // v82: Telugu-script / small-letter Tenglish names → Latin names the reader can follow
    cast = cast || [];
    if (window.MM123) cast = cast.concat(window.MM123.castIn(story, cast)); // v123: Rama, Hanuman, Krishna… named in the story are known characters
    // already a screenplay ("INT./EXT." headings or "Name: line") -> read it with the Script tab's own reader
    if (window.MMScript && (/^\s*(INT\.|EXT\.|INT |EXT |SCENE\b)/im.test(story) || (story.match(/^[^\n:：]{1,24}[:：]\s*\S/gm) || []).length >= 2)) {
      try { var fromSp = fromScreenplay(story, cast); if (fromSp && fromSp.scenes.length) return fromSp; } catch (e) {}
    }
    var names = findNames(story, cast); if (!names.length) names = cast.length ? cast.map(function (c) { return c.name; }).slice(0, 3) : ["Hero"];
    var heroy = /super ?hero|\bhero\b|powers?|cape|mask|villain|fly|flies/i.test(story);
    var plan = { title: (story.split(/[.!?\n]/)[0] || "My episode").slice(0, 50), mode: D.mode || "3d", music: guessMood(story), cast: [], scenes: [] };
    names.forEach(function (n, i) {
      var k = cast.filter(function (c) { return c.name.toLowerCase() === n.toLowerCase(); })[0];
      if (k) { plan.cast.push(JSON.parse(JSON.stringify(k))); return; }
      var villain = new RegExp(n + "[^.]{0,40}\\b(villain|evil|monster|bad guy)|\\b(villain|evil|monster)[^.]{0,20}" + n, "i").test(story);
      var hero = heroy && (villain || powerSubj(story, names).indexOf(n) >= 0);
      plan.cast.push({ name: n, type: guessType(n), clothes: "casual", hero: hero ? { suitCol: villain ? "#37474f" : COLS[i % COLS.length], capeCol: villain ? "#b71c1c" : COLS[(i + 1) % COLS.length], cape: !villain || i % 2 === 0, mask: villain ? "full" : "eye", emblem: villain ? "bolt" : EMBLEMS[i % 4] } : false });
    });
    var paras = story.split(/\n\s*\n|\n(?=[A-Z][a-z]+ ?:)/).map(function (p) { return p.trim(); }).filter(Boolean);
    if (paras.length === 1) { var ss = story.split(/(?<=[.!?])\s+/); paras = []; for (var q = 0; q < ss.length; q += 4) paras.push(ss.slice(q, q + 4).join(" ")); }
    var cur = null, lastWho = names[0], spk = 0, pendCam = ""; // v84: "Close-up on Ravi." (no action) gives its camera to the next shot
    function takeCam(own) { var c = own || pendCam; pendCam = ""; return c; }
    function newScene(place, time, p) { cur = { place: place, time: time, music: guessMood(p), shots: [] }; plan.scenes.push(cur); }
    paras.forEach(function (p, pi) {
      var pl = guessPlace(p), tm = guessTime(p), brk = /\b(next day|later|meanwhile|the next morning|that night|suddenly,? at|back at|cut to)\b/i.test(p);
      if (!cur || (pl && pl !== cur.place) || (tm && tm !== cur.time) || brk || cur.shots.length >= 10) newScene(pl || (cur ? cur.place : "park"), tm || (cur ? cur.time : "day"), p);
      // quoted speech: "..." said Ravi  /  Ravi said, "..."  /  Ravi: ...
      var parts = [], re = /[“"]([^”"]{1,300})[”"]/g, m, last = 0;
      while ((m = re.exec(p))) { if (m.index > last) parts.push({ k: "a", t: p.slice(last, m.index) }); parts.push({ k: "q", t: m[1], i: m.index, e: re.lastIndex }); last = re.lastIndex; }
      if (last < p.length) parts.push({ k: "a", t: p.slice(last) });
      parts.forEach(function (x, xi) {
        if (x.k === "q") {
          var bef = parts[xi - 1] && parts[xi - 1].k === "a" ? parts[xi - 1].t.slice(-80) : "", aft = parts[xi + 1] && parts[xi + 1].k === "a" ? parts[xi + 1].t.slice(0, 60) : "", near = bef + " " + aft;
          var lastIn = function (t) { var r = null, rp = -1; names.forEach(function (n) { var re = new RegExp("\\b" + n + "\\b", "gi"), q; while ((q = re.exec(t))) if (q.index > rp) { rp = q.index; r = n; } }); return r; };
          var firstIn = function (t) { var r = null, rp = 1e9; names.forEach(function (n) { var q = t.search(new RegExp("\\b" + n + "\\b", "i")); if (q >= 0 && q < rp) { rp = q; r = n; } }); return r; };
          var SAYV = "(says|said|shouts?|shouted|asks?|asked|repl(y|ies|ied)|cries|cried|whispers?|whispered|yells?|yelled|screams?|screamed)";
          var aw = aft.match(new RegExp("^\\s*,?\\s*" + SAYV + "\\s+(\\w+)", "i")), bw = bef.match(new RegExp("(\\w+)\\s+" + SAYV + "\\s*,?\\s*$", "i"));
          var who = (aw && names.filter(function (n) { return n.toLowerCase() === aw[aw.length - 1].toLowerCase(); })[0]) || (bw && names.filter(function (n) { return n.toLowerCase() === bw[1].toLowerCase(); })[0]) || lastIn((bef.split(/(?<=[.!?])\s+/).filter(function (q) { return q.trim(); }).pop() || "")) || firstIn(aft.slice(0, 30)) || null;
          if (!who) who = names.length > 1 ? names[(spk + 1) % names.length] === lastWho ? names[spk % names.length] : lastWho === names[0] && spk ? names[1] : lastWho : names[0];
          spk++; lastWho = who;
          var emo = guessEmo(x.t + " " + bef.slice(-40)), v = guessVfx(x.t).filter(function (q) { return q !== "impact" || /^(pow|bam|boom|wham|zap)/i.test(x.t); });
          cur.shots.push({ who: who, say: x.t, expression: emo, shot: emo === "Normal" ? (cur.shots.length ? "mid" : "full") : "close", camera: takeCam(camWord(bef.slice(-80))) || (/Angry|Scared|Surprised/.test(emo) ? "push_in" : "static"), vfx: v });
          return;
        }
        x.t.split(/(?<=[.!?])\s+/).forEach(function (st) {
          st = st.trim(); if (st.length < 3) return;
          var dm = st.match(/^([A-Z][a-z]{1,14})\s*[:：]\s*(.+)$/);
          if (dm && names.indexOf(dm[1]) >= 0) { lastWho = dm[1]; var e2 = guessEmo(dm[2]); cur.shots.push({ who: dm[1], say: dm[2], expression: e2, shot: e2 === "Normal" ? "mid" : "close", camera: "static" }); return; }
          // v80: the doer is the name that comes FIRST in the sentence ("Sita runs to Ravi" is Sita), not the first name in the cast list
          var who2 = null, wp = 1e9; names.forEach(function (n) { var q = st.search(new RegExp("\\b" + n + "\\b", "i")); if (q >= 0 && q < wp) { wp = q; who2 = n; } });
          if (!who2 && /^(he|she|they)\b/i.test(st)) who2 = lastWho;
          var expo = /\b(is|was|are|were) (a|an|the|very|so)\b|\bwho\b/i.test(st) && !/\b(fl(y|ies|ew)|jumps?|blasts?|punch\w*|kicks?|runs?|dances?|waves?|laughs?|cries)\b/i.test(st);
          var act = expo ? "" : guessAct(st), vf = expo ? [] : guessVfx(st);
          var kc = who2 && plan.cast.filter(function (c) { return c.name === who2; })[0];
          if (!expo && kc && kc.powers) { var own = fxWords(st, kc); if (own.length) vf = own.concat(vf.filter(function (q) { return q === "impact"; })).slice(0, 3); if (!act && own.length && POWERS[kc.powers[0]][2] && /fl(y|ies)|slam|lands?/i.test(st)) act = POWERS[kc.powers[0]][2]; }
          // v80: "The robot explodes." (no cast name): its effects go on the shot before it
          if (!who2 && vf.length && cur.shots.length && !expo) { var ls = cur.shots[cur.shots.length - 1]; ls.vfx = (ls.vfx || []).concat(vf.filter(function (q) { return (ls.vfx || []).indexOf(q) < 0; })).slice(0, 3); if (IMPACT.test(st) && !ls.impact) ls.impact = /explo|boom|blows? up|pel/i.test(st) ? "BOOM!" : "POW!"; return; }
          if (!who2 || (!act && !vf.length)) { var cw = camWord(st); if (cw) pendCam = cw; return; }
          lastWho = who2;
          var big = window.MMPOW && window.MMPOW.kind(act);
          var cam = takeCam(camWord(st)) || (/jump/i.test(act) ? "crane_up" : /Fly|Take off/.test(act) ? "orbit_right" : /^Run|Chase/.test(act) ? "tracking" : vf.length ? "push_in" : big ? "low_angle" : "static");
          cur.shots.push({ who: who2, action: act || (vf.length ? "Point" : ""), expression: guessEmo(st), shot: big ? "full" : "mid", camera: cam, vfx: vf, impact: IMPACT.test(st) ? (/explo|boom/i.test(st) ? "BOOM!" : /kick|bam/i.test(st) ? "BAM!" : "POW!") : undefined });
        });
      });
    });
    plan.scenes = plan.scenes.filter(function (s) { return s.shots.length; });
    if (!plan.scenes.length) { // nothing recognisable: turn every sentence into narration by the first character
      var sc = { place: guessPlace(story) || "park", time: guessTime(story) || "day", shots: [] }; plan.scenes.push(sc);
      story.split(/(?<=[.!?])\s+/).slice(0, 12).forEach(function (st) { if (st.trim()) sc.shots.push({ who: names[0], say: st.trim(), expression: guessEmo(st), shot: "mid", camera: "static" }); });
    }
    plan.scenes.forEach(function (s) { var w = []; s.shots.forEach(function (b) { if (w.indexOf(b.who) < 0) w.push(b.who); }); if (w.length >= 2) { s.positions = {}; var sp = w.length === 2 ? [0.3, 0.7] : w.map(function (n, i) { return +(0.15 + i * 0.7 / (w.length - 1)).toFixed(2); }); w.forEach(function (n, i) { s.positions[n] = sp[i]; }); } });
    return plan;
  }
  function fromScreenplay(text, cast) {
    var S = window.MMScript, st = S.state(), keep = st.cast.slice();
    var scenes = S.parse(text) || []; st.cast = keep.concat(st.cast.filter(function (c) { return keep.indexOf(c) < 0; }));
    var plan = { title: D.title || "My episode", mode: D.mode || "3d", music: guessMood(text), cast: [], scenes: [] }, seen = {};
    scenes.forEach(function (s) {
      var o = { place: s.place, time: s.skyT === "night" || s.sky === "night" ? "night" : s.skyT === "sunset" ? "evening" : "day", music: guessMood(s.note || ""), shots: [] };
      (s.items || []).forEach(function (it) {
        if (!it.who) return;
        if (!seen[it.who]) { seen[it.who] = 1; var k = cast.filter(function (c) { return c.name.toLowerCase() === it.who.toLowerCase(); })[0]; plan.cast.push(k ? JSON.parse(JSON.stringify(k)) : { name: it.who, type: guessType(it.who), clothes: (S.castOf(it.who) || {}).clothes || "casual" }); }
        if (it.kind === "line") o.shots.push({ who: it.who, say: it.text, action: it.act || "", expression: it.emo || "Normal", shot: it.shot || "mid", camera: "static", vfx: guessVfx(it.dir || "") });
        else if (it.act) o.shots.push({ who: it.who, action: it.act, shot: "full", camera: window.MMPOW && window.MMPOW.kind(it.act) ? "low_angle" : "static", vfx: guessVfx(it.text || "") });
      });
      if (o.shots.length) plan.scenes.push(o);
    });
    return plan;
  }

  /* ---------- prompt for an AI (on-device or any free chat AI) ---------- */
  function schemaText() {
    return '{"title":"string","mode":"3d|2d","music":"' + MOODS.join("|") + '",\n "cast":[{"name":"Ravi","type":"' + TYPES.join("|") + '","clothes":"' + CLOTHES.join("|") + '",\n   "hero":false or {"suitCol":"#1565c0","emblem":"' + EMBLEMS.join("|") + '","cape":true,"capeCol":"#c62828","mask":"eye|full|none"}}],\n' +
      ' "scenes":[{"place":"' + PLACES.join("|") + '","time":"' + TIMES.join("|") + '","music":"' + MOODS.join("|") + '",\n   "positions":{"Ravi":0.3,"Sita":0.7},\n   "shots":[{"who":"Ravi","say":"dialogue (or empty for an action-only shot)","action":"one of ACTIONS or empty",\n     "expression":"' + EMOS.join("|") + '","shot":"' + SHOTS.join("|") + '","camera":"' + CAMS.join("|") + '","vfx":["one of VFX"],"impact":"POW!"}]}]}';
  }
  function promptText(story, cast) {
    var lang = (window.HSlang && window.HSlang.get && window.HSlang.get()) || "en";
    return "You are the director of a short animated video made in the Mini Maker app.\nTurn the STORY into a shot plan. Reply with ONLY one JSON object (no markdown, no comments) in exactly this shape:\n" + schemaText() +
      "\n\nRules:\n- Use only these values. ACTIONS: " + ACTS().join(", ") + ".\n- VFX: " + VFX().join(", ") + " (impact = comic text like POW!/BAM!/BOOM!).\n" +
      "- 1 to 8 scenes, 2 to 12 shots per scene. Every shot needs a character from cast. Dialogue short (max ~20 words) and written in the story's language" + (lang !== "en" ? " (content language: " + lang + ")" : "") + ".\n" +
      "- positions are 0..1 across the frame (left to right). Use hero costumes only for superhero characters. Original characters only, no famous brand heroes.\n" +
      (cast && cast.length ? "- Reuse this cast (same names, types, costumes): " + JSON.stringify(cast) + "\n" : "") + "\nSTORY:\n" + story;
  }
  function jsonSchema() {
    var shot = { type: "object", properties: { who: { type: "string" }, say: { type: "string" }, action: { type: "string" }, expression: { type: "string", enum: EMOS }, shot: { type: "string", enum: SHOTS }, camera: { type: "string", enum: CAMS }, vfx: { type: "array", items: { type: "string", enum: VFX().length ? VFX() : ["none"] } }, impact: { type: "string" } }, required: ["who"] };
    return { type: "object", properties: { title: { type: "string" }, music: { type: "string", enum: MOODS },
      cast: { type: "array", items: { type: "object", properties: { name: { type: "string" }, type: { type: "string", enum: TYPES }, clothes: { type: "string", enum: CLOTHES }, hero: {} }, required: ["name"] } },
      scenes: { type: "array", items: { type: "object", properties: { place: { type: "string", enum: PLACES }, time: { type: "string", enum: TIMES }, music: { type: "string", enum: MOODS }, positions: { type: "object" }, shots: { type: "array", items: shot } }, required: ["place", "shots"] } } }, required: ["cast", "scenes"] };
  }
  function LM() { return (typeof self !== "undefined" && self.LanguageModel) || (window.ai && window.ai.languageModel) || null; }
  function aiStatus() {
    var L = LM(); if (!L) return Promise.resolve("none");
    try { var p = L.availability ? L.availability() : L.capabilities ? L.capabilities().then(function (c) { return c.available === "readily" ? "available" : c.available === "after-download" ? "downloadable" : "unavailable"; }) : Promise.resolve("unavailable"); return Promise.resolve(p).then(function (a) { return a || "unavailable"; }, function () { return "unavailable"; }); } catch (e) { return Promise.resolve("unavailable"); }
  }
  function aiPlan(story, cast, onMsg) {
    var L = LM(); if (!L) return Promise.reject(new Error("no on-device AI"));
    var opts = { monitor: function (m) { try { m.addEventListener("downloadprogress", function (e) { onMsg && onMsg("Downloading Chrome's on-device AI model… " + Math.round((e.loaded || 0) * 100) + "%"); }); } catch (x) {} } };
    return Promise.resolve(L.create(opts)).then(function (s) {
      onMsg && onMsg("✨ On-device AI is writing the plan…");
      var p; try { p = s.prompt(promptText(story, cast), { responseConstraint: jsonSchema() }); } catch (e) { p = s.prompt(promptText(story, cast)); }
      return Promise.resolve(p).catch(function () { return s.prompt(promptText(story, cast)); }).then(function (t) { try { s.destroy && s.destroy(); } catch (e) {} return parseJSON(t); });
    });
  }

  /* ---------- plan -> Script tab scenes -> timeline ---------- */
  function sdirText(b) { return b.who + ": " + b.action; }
  function screenplay(sc) {
    var io = INSIDE[sc.place] ? "INT." : "EXT.", t = (sc.time || "day").toUpperCase();
    var L = [io + " " + HEADW[sc.place] + " - " + t, ""];
    var silent = []; Object.keys(sc.pos || {}).forEach(function (n) { if (!sc.shots.some(function (b) { return b.who === n; })) silent.push(n); });
    if (silent.length) { L.push(silent.map(function (n) { return n.toUpperCase(); }).join(" and ") + " " + (silent.length > 1 ? "are" : "is") + " here."); L.push(""); }
    sc.shots.forEach(function (b) {
      if (b.say) { L.push(b.who.toUpperCase()); L.push(b.say); L.push(""); }
      else if (b.action) { L.push("(" + sdirText(b) + ")"); L.push(""); }
    });
    return L.join("\n").trim();
  }
  function applyOverrides(s, sc) {
    var lines = s.items.filter(function (it) { return it.kind === "line"; }), acts = s.items.filter(function (it) { return it.kind === "action"; }), li = 0;
    sc.shots.forEach(function (b) {
      if (b.say) {
        var it = lines[li++]; if (!it) return;
        it.emo = b.expression || "Normal"; it.shot = b.shot || "mid";
        if (b.action) { it.act = b.action; it.actU = 1; } else { it.act = ""; it.actU = 1; }
      } else if (b.action) {
        var t = sdirText(b), a = acts.filter(function (x) { return x.text === t && !x._d; })[0]; if (!a) return;
        a._d = 1; a.act = b.action; a.actU = 1; a.who = b.who;
      }
    });
    acts.forEach(function (x) { delete x._d; });
    s.place = sc.place; s.sky = INSIDE[sc.place] && sc.time === "day" ? "white" : SKYOF[sc.time] || "sky"; s.pickU = 1; s.looks[0] = { place: s.place, sky: s.sky };
  }
  function loadPlanIntoScript(plan, mode) {
    var M = window.MMScript, ST = M.state();
    ST.mode3d = plan.mode !== "2d";
    plan.cast.forEach(function (c, i) {
      var e = M.castOf(c.name); if (!e) { e = { name: c.name, skin: ["#e8b98f", "#c68a5e", "#8d5a3b", "#f6d7c3", "#5a3825"][i % 5], col: ["#1e88e5", "#e53935", "#43a047", "#8e24aa", "#fdd835"][i % 5], bot: ["#263238", "#3e2723", "#1a237e"][i % 3] }; ST.cast.push(e); }
      e.type = c.type; e.clothes = c.clothes; if (c.hero) e.hero = JSON.parse(JSON.stringify(c.hero)); else delete e.hero;
      if (c.look) e.look = JSON.parse(JSON.stringify(c.look)); // v106
    });
    var first;
    if (mode === "replace") {
      var old = ST.scenes.map(function (s) { return s.sid; }).filter(Boolean);
      ST.drop = (ST.drop || []).concat(old.slice(plan.scenes.length));
      ST.scenes = plan.scenes.map(function (sc, i) { var e = M.empty(old[i]); e.src = screenplay(sc); e.open = false; return e; });
      first = 0;
    } else {
      ST.scenes = ST.scenes.filter(function (s) { return (s.src || "").trim(); });
      first = ST.scenes.length;
      plan.scenes.forEach(function (sc) { var e = M.empty(); e.src = screenplay(sc); e.open = false; ST.scenes.push(e); });
    }
    var ks = [];
    plan.scenes.forEach(function (sc, j) {
      var k = first + j, s = M.reparse(k); if (!s) return;
      plan.cast.forEach(function (c) { if (s.wear && s.wear[c.name] != null) s.wear[c.name] = c.clothes; });
      applyOverrides(s, sc); sc._sid = s.sid; ks.push(k);
    });
    // a second read keeps the picks (they are carried over by text), the same as what Build does
    ks.forEach(function (k, j) { var s = M.reparse(k); applyOverrides(s, plan.scenes[j]); plan.scenes[j]._sid = s.sid; });
    // v75: reading scene 1 alone can prune cast members who only appear later; put the plan's looks back
    plan.cast.forEach(function (c) { var e = M.castOf(c.name); if (!e) return; e.type = c.type; e.clothes = c.clothes; if (c.hero) e.hero = JSON.parse(JSON.stringify(c.hero)); if (c.powers) e.powers = c.powers.slice(); if (c.look) e.look = JSON.parse(JSON.stringify(c.look)); });
    M.save(); try { M.view(); } catch (e) {}
    return ks;
  }
  function charsOf(sid) { return (window.chars || []).filter(function (c) { return c.ssc === sid; }); }
  function moodTrack(md, a, b) {
    var h = H(); if (!h || !h.genTrack || !h.MOODS || !h.MOODS[md] || !h.audio || !h.audio()) return Promise.resolve();
    return h.genTrack(md, 0).then(function (buf) {
      h.S.music.push({ id: h.S.seq++, name: h.MOODS[md].name + " · Director", buf: buf, start: +(+a).toFixed(1), end: b == null ? null : +(+b).toFixed(1), vol: 0.45, fade: true, loop: true, dir: 1 });
      try { h.listMusic(); h.musicSync(); } catch (e) {}
    }, function () {});
  }
  var CAMV = { push_in: ["z", 1, 1.4], pull_out: ["z", 1.4, 1], orbit_left: ["o", 0, -35], orbit_right: ["o", 0, 35], crane_up: ["h", 0, 1.6], crane_down: ["h", 1.6, 0], low_angle: ["h", -0.5, -0.5], high_angle: ["h", 2.4, 2.4],
    // v84 movie shots: several camera channels at once [channel, at the shot start, at the shot end] (z zoom, h height, o orbit °, r dutch tilt °, x track m, y aim height m)
    dolly_in: [["z", 1, 1.65], ["h", 0, -0.15]], orbit: [["o", -35, 35]], crane: [["h", -0.3, 2.1], ["z", 1.05, 0.85]],
    over_shoulder: [["o", 30, 34], ["z", 1.5, 1.6], ["x", 0.45, 0.4], ["y", 0.3, 0.3]], close_up: [["z", 2.1, 2.25], ["y", 0.45, 0.45]], wide: [["z", 0.62, 0.58], ["h", 0.45, 0.55]],
    dutch_tilt: [["r", 0, 14], ["z", 1.15, 1.2]], tracking: [["x", -0.9, 0.9], ["z", 1.1, 1.1]] };
  CAMS.forEach(function (k) { var v = CAMV[k]; if (v && typeof v[0] === "string") CAMV[k] = [v]; });
  var CAMBASE = { z: 1 };
  function setKey(L, t, v, e) { t = +(+t).toFixed(3); for (var i = 0; i < L.length; i++) if (Math.abs(L[i][0] - t) < 0.002) { L[i][1] = v; L[i][2] = e; return; } L.push([t, +v, e]); L.sort(function (a, b) { return a[0] - b[0]; }); }
  // v84: one camera shot between a and e (timeline s): clears that time on the shot's channels, eases back to the base at the end
  function camShot(a, e, cam, ch) {
    var cv = CAMV[cam], S = H().S; if (!cv || !(e > a)) return false;
    if (!S.v3) S.v3 = { on: false, env: "park", cam: { angle: "front", zoom: 1, height: 0 } }; var CK = S.v3.ck || (S.v3.ck = {});
    cv.forEach(function (q) {
      var ch2 = q[0], L = CK[ch2] || (CK[ch2] = []), base = CAMBASE[ch2] || 0, sgn = 1;
      for (var i = L.length - 1; i >= 0; i--) if (L[i][0] >= a - 0.06 && L[i][0] <= e + 0.01) L.splice(i, 1);
      // a key list holds its first value before its first key: keep the base camera until the shot starts (a cut, like a film)
      if (a > 0.06 && !L.some(function (q) { return q[0] < a - 0.06; })) setKey(L, a - 0.05, base, "hold");
      if ((ch2 === "x" || (ch2 === "o" && cam === "over_shoulder")) && ch && +ch.x > 0.55) sgn = -1;
      var k = ch2 === "z" ? 1 : sgn;
      setKey(L, a, q[1] * k, "io"); setKey(L, Math.max(a + 0.1, e - 0.35), q[2] * k, "io"); setKey(L, e, base, "io");
    });
    return true;
  }
  function afterBuild(plan) {
    var h = H(), S = h.S, tasks = [], M = window.MMScript;
    if (!S.v3) S.v3 = { on: plan.mode !== "2d", env: "park", cam: { angle: "front", zoom: 1, height: 0 } };
    // drop camera keys and music an older Director build made, so a rebuild does not stack them
    S.music = (S.music || []).filter(function (m) { return !m.dir; });
    var CK = S.v3.ck = S.v3.ck || {};
    var spans = [];
    plan.scenes.forEach(function (sc) {
      var sid = sc._sid, s = M.state().scenes.filter(function (x) { return x.sid === sid; })[0], sp = s && M.span(s); if (!sp) return;
      spans.push(sp);
      ["z", "h", "o", "r", "x", "y"].forEach(function (k) { if (CK[k]) CK[k] = CK[k].filter(function (q) { return q[0] < sp[0] - 0.01 || q[0] > sp[1] + 0.01; }); });
      var cs = charsOf(sid);
      // positions
      Object.keys(sc.pos || {}).forEach(function (n) { cs.forEach(function (c) { if (c.name === n) { c.x = sc.pos[n]; c.face = c.x < 0.42 ? "tqr" : c.x > 0.58 ? "tql" : "front"; } }); });
      // timing of each shot: lines by their built line, action shots by the k-th action of that character
      var used = {}, lis = (s.items || []).filter(function (it) { return it.kind === "line"; }), li = 0;
      sc.shots.forEach(function (b) {
        var lit = b.say ? lis[li++] : null;
        var a = null, e = null, ch = cs.filter(function (c) { return c.name === b.who; })[0];
        if (lit && lit.lid) { var ln = (window.lines || []).filter(function (l) { return l.sl === lit.lid; })[0]; if (ln) { a = +ln.a; e = +ln.b; } }
        if (a == null && ch && ch.acts) {
          // v80: count per character AND action (one counter per character skipped every later shot with another action: no camera move, no VFX)
          var uk = b.who + "|" + b.action, k = (used[uk] = (used[uk] || 0)), list = ch.acts.filter(function (x) { return x.act === b.action; });
          var x = list[k]; if (x) { used[uk]++; a = +ch.a + +x.from; e = +ch.a + +x.to; }
        }
        if (a == null) return;
        b._t = [a, e];
        // camera move
        // camera move (v80: eases back to the base over the last 0.35 s; v84: movie shots use several channels; tracking / over-the-shoulder follow the side the character is on)
        if (CAMV[b.camera] && plan.mode !== "2d") camShot(a, e, b.camera, ch);
        // VFX on the character
        var pc = plan.cast.filter(function (c) { return c.name === b.who; })[0], fxc = pc && pc.hero && pc.hero.fxCol;
        (b.vfx || []).forEach(function (id, vi) { tasks.push({ t: a + 0.15 + vi * 0.2, id: id, ch: ch, txt: b.impact, col: fxc && TINT[id] ? fxc : null }); });
      });
      if (sc.music && sc.music !== "none") tasks.push({ music: sc.music, a: sp[0], b: sp[1] });
    });
    ["z", "h", "o", "r", "x", "y"].forEach(function (k) { if (CK[k] && !CK[k].length) delete CK[k]; });
    if (plan.music && plan.music !== "none" && spans.length && !plan.scenes.some(function (s) { return s.music && s.music !== "none"; })) tasks.push({ music: plan.music, a: spans[0][0], b: spans[spans.length - 1][1] });
    // remove effect layers an older Director build added in these scenes
    window.objs = (window.objs || []).filter(function (o) { return !o.dirv; });
    var keep = S.time, P = Promise.resolve();
    tasks.forEach(function (tk) {
      P = P.then(function () {
        if (tk.music) return moodTrack(tk.music, tk.a, tk.b);
        if (!window.MMHERO) return;
        try { h.seek(tk.t); } catch (e) {}
        var ob = window.MMHERO.add(tk.id, { ch: tk.ch || null, txt: tk.txt, select: false }); if (ob) { ob.dirv = 1; if (tk.col && ob.pa) ob.pa.col = tk.col; }
      });
    });
    return P.then(function () { try { h.seek(keep); h.drawTimeline(); h.drawNow(); if (window.HSlayers) window.HSlayers.draw(); } catch (e) {} });
  }
  var TINT = { blast: 1, lightning: 1, fireball: 1, aura: 1, shield: 1, portal: 1, magic: 1, trail: 1, shock: 1, laser: 1, ice: 1, sparkle: 1 };
  var building = false, aiTok = 0;
  function buildVideo(plan, mode) {
    var M = window.MMScript; if (!M || !M.reparse) { toast("Script engine not ready"); return Promise.resolve(false); }
    if (building || (M.busy && M.busy())) { toast("Still building…"); return Promise.resolve(false); }
    building = true; msg("🎬 Building " + plan.scenes.length + " scene" + (plan.scenes.length > 1 ? "s" : "") + "…");
    var ks = loadPlanIntoScript(plan, mode);
    var go = mode === "replace" ? Promise.resolve(M.buildAll()) : ks.reduce(function (p, k) { return p.then(function () { return M.build(k); }); }, Promise.resolve());
    return go.then(function () { return afterBuild(plan); }).then(function () {
      building = false; msg("✓ Built · press ▶ to watch, or 🎬 Takes to pick a take for each shot and render. Edit the plan and build again to change it.");
      try { $("tab-edit").click(); } catch (e) {}
      return true;
    }, function (e) { building = false; msg("Build stopped: " + ((e && e.message) || e)); return false; });
  }

  /* ---------- Cast library + Series / Episodes ---------- */
  function exportJSON(obj, name) {
    var b = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function pickJSON() { return new Promise(function (ok) { var i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = function () { var f = i.files[0]; if (!f) return ok(null); var r = new FileReader(); r.onload = function () { try { ok(JSON.parse(String(r.result))); } catch (e) { toast("That file is not valid JSON"); ok(null); } }; r.readAsText(f); }; i.click(); }); }
  function castClean(list) { var v = validate({ cast: list, scenes: [{ place: "park", shots: list.map(function (c) { return { who: c.name, action: "Wave" }; }) }] }); return v.plan.cast; }
  function series() { if (D.cur < 0 || !D.series[D.cur]) return null; return D.series[D.cur]; }

  /* ---------- UI ---------- */
  var ui = null, msgEl = null;
  function msg(t) { if (msgEl) msgEl.textContent = t || ""; }
  function opts(list, v, names) { return list.map(function (o) { return '<option value="' + esc(o) + '"' + (o === v ? " selected" : "") + ">" + esc(names ? names(o) : o) + "</option>"; }).join(""); }
  function css() {
    var s = document.createElement("style");
    s.textContent = "#dirbox textarea{width:100%;min-height:120px;box-sizing:border-box}#dirbox .mm-dsc{border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:8px;margin:8px 0}" +
      "#dirbox .mm-dsh{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:4px;border-top:1px dashed rgba(255,255,255,.15);padding-top:6px;margin-top:6px}" +
      "#dirbox .mm-dsh input,#dirbox .mm-dsh select,#dirbox .mm-dhd select{width:100%;min-width:0;box-sizing:border-box}#dirbox .mm-dsh .mm-dsay{grid-column:1/-1}" +
      "#dirbox .mm-dhd{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:4px;align-items:end}#dirbox .mm-dmsg{min-height:18px;font-size:13px;opacity:.85;margin:6px 0}" +
      "#dirbox .mm-dcast{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin:4px 0}#dirbox label{font-size:12px;display:flex;flex-direction:column;gap:2px}#dirbox .mm-dw{font-size:12px;color:#ffcc80}";
    document.head.appendChild(s);
  }
  function mount() {
    if (ui) return;
    var tabs = document.querySelector(".x-tabs"), panels = document.querySelector(".x-panels"); if (!tabs || !panels) return;
    if (!$("tab-director")) {
      var tb = document.createElement("button"); tb.className = "x-tab"; tb.setAttribute("role", "tab"); tb.id = "tab-director"; tb.setAttribute("aria-controls", "panel-director"); tb.setAttribute("aria-selected", "false"); tb.textContent = "🤖 Director";
      var sc = $("tab-script"); if (sc && sc.nextSibling) tabs.insertBefore(tb, sc.nextSibling); else tabs.appendChild(tb);
      var pn = document.createElement("section"); pn.className = "x-panel"; pn.id = "panel-director"; pn.setAttribute("role", "tabpanel"); pn.setAttribute("aria-labelledby", "tab-director"); pn.innerHTML = '<div id="dirbox"></div>';
      panels.appendChild(pn);
      tb.addEventListener("click", function () {
        Array.prototype.forEach.call(document.querySelectorAll(".x-tabs .x-tab"), function (t) { t.setAttribute("aria-selected", t === tb ? "true" : "false"); });
        Array.prototype.forEach.call(document.querySelectorAll(".x-panels .x-panel"), function (p) { p.classList.toggle("is-on", p === pn); });
        view();
      });
      // other tabs hide the Director panel (the editor's own tab code only knows its own panels)
      tabs.addEventListener("click", function (e) { var t = e.target.closest(".x-tab"); if (t && t !== tb) { pn.classList.remove("is-on"); tb.setAttribute("aria-selected", "false"); } }, true);
      var home = document.querySelector('[data-go="tab-script"]');
      if (home && !document.querySelector('[data-go="tab-director"]')) { var hb = document.createElement("button"); hb.className = "x-btn x-btn--small"; hb.type = "button"; hb.dataset.go = "tab-director"; hb.textContent = "🤖 Auto Director"; home.parentNode.insertBefore(hb, home.nextSibling); hb.addEventListener("click", function (e) { e.stopPropagation(); tb.click(); try { tb.scrollIntoView({ block: "nearest" }); } catch (x) {} }); }
    }
    css(); ui = $("dirbox"); view();
    ui.addEventListener("click", onClick); ui.addEventListener("change", onChange); ui.addEventListener("input", onInput);
  }
  function view() {
    if (!ui) return;
    var p = D.plan, se = series();
    var h = '<p class="x-pill">🤖 Auto Director</p><p class="x-note">Write a story (any language). The Director plans scenes, shots, actions, expressions, camera moves, VFX and music, then builds the video. Everything stays editable.</p>' +
      '<label>Story<textarea id="dirstory" spellcheck="false" placeholder="Ravi is a shy office boy who secretly has powers. At night a robot attacks the city road. Sita shouts &quot;Help!&quot;. Ravi puts on his mask, flies up and blasts the robot. Boom! Everyone cheers.">' + esc(D.story) + "</textarea></label>" +
      '<div class="x-row" style="flex-wrap:wrap;gap:6px;margin-top:6px"><button class="x-btn x-btn--go" type="button" data-dk="auto">✨ Make plan</button><button class="x-btn x-btn--small" type="button" data-dk="offline">Offline plan</button>' +
      '<button class="x-btn x-btn--small" type="button" data-dk="file">📄 Open story file</button><button class="x-btn x-btn--go" type="button" data-dk="filego">🎬 Story file → 3D video</button>' +
      '<button class="x-btn x-btn--small" type="button" data-dk="copy">📋 Copy prompt for a free chat AI</button><button class="x-btn x-btn--small" type="button" data-dk="paste">📥 Paste JSON</button>' +
      '<label style="flex-direction:row;align-items:center">Mode <select id="dirmode">' + opts(["3d", "2d"], D.mode, function (x) { return x.toUpperCase(); }) + "</select></label></div>" +
      '<p class="x-note">Story files: .txt, .md, .docx or .pdf · English, Telugu or Tenglish. 🎬 reads the file, writes the script and builds the 3D video in one tap.</p><p class="x-note" id="dirai"></p><div class="mm-dmsg" id="dirmsg" role="status"></div>';
    if (p) {
      var cast = p.cast.map(function (c) { return c.name; });
      h += '<p class="x-pill">Plan · ' + esc(p.title) + " · " + p.scenes.length + " scene" + (p.scenes.length > 1 ? "s" : "") + "</p>";
      h += '<div class="mm-dhd"><label>Title<input data-dp="title" value="' + esc(p.title) + '"></label><label>Music (whole video)<select data-dp="music">' + opts(MOODS, p.music) + "</select></label></div>";
      h += '<p class="x-pill" style="margin-top:8px">Cast</p>' + p.cast.map(function (c, i) {
        var hr = c.hero || null;
        return '<div class="mm-dcast"><label>Name<input data-dc="' + i + '" data-f="name" value="' + esc(c.name) + '"></label><label>Type<select data-dc="' + i + '" data-f="type">' + opts(TYPES, c.type) + '</select></label><label>Clothes<select data-dc="' + i + '" data-f="clothes">' + opts(CLOTHES, c.clothes) + "</select></label>" +
          '<label>Hero costume<select data-dc="' + i + '" data-f="hero">' + opts(["none", "suit", "suit+cape", "suit+cape+mask", "full mask"], !hr ? "none" : hr.mask === "full" ? "full mask" : hr.cape && hr.mask ? "suit+cape+mask" : hr.cape ? "suit+cape" : "suit") + "</select></label>" +
          (hr ? '<label>Suit<input type="color" data-dc="' + i + '" data-f="suitCol" value="' + esc(hr.suitCol) + '"></label><label>Emblem<select data-dc="' + i + '" data-f="emblem">' + opts(EMBLEMS, hr.emblem) + "</select></label>" : "") + "</div>";
      }).join("") + '<div class="x-row" style="flex-wrap:wrap;gap:6px"><button class="x-btn x-btn--small" type="button" data-dk="addcast">＋ Character</button><button class="x-btn x-btn--small" type="button" data-dk="savecast">💾 Save cast to library</button></div>';
      p.scenes.forEach(function (s, si) {
        h += '<div class="mm-dsc"><div class="mm-dhd"><b>Scene ' + (si + 1) + '</b><label>Place<select data-ds="' + si + '" data-f="place">' + opts(PLACES, s.place) + '</select></label><label>Time<select data-ds="' + si + '" data-f="time">' + opts(TIMES, s.time) + '</select></label><label>Music<select data-ds="' + si + '" data-f="music">' + opts([""].concat(MOODS), s.music || "", function (x) { return x || "(video music)"; }) + "</select></label>" +
          '<button class="x-btn x-btn--small" type="button" data-dk="delscene" data-i="' + si + '">✕ Scene</button></div>';
        s.shots.forEach(function (b, bi) {
          var k = si + "," + bi;
          h += '<div class="mm-dsh"><label>Who<select data-db="' + k + '" data-f="who">' + opts(cast, b.who) + '</select></label><label>Action<select data-db="' + k + '" data-f="action">' + opts([""].concat(ACTS()), b.action || "", function (x) { return x || "(talk)"; }) + "</select></label>" +
            '<label>Expression<select data-db="' + k + '" data-f="expression">' + opts(EMOS, b.expression) + '</select></label><label>Shot<select data-db="' + k + '" data-f="shot">' + opts(SHOTS, b.shot) + "</select></label>" +
            '<label>Camera<select data-db="' + k + '" data-f="camera">' + opts(CAMS, b.camera, function (x) { return CAMN[x]; }) + '</select></label><label>VFX<select data-db="' + k + '" data-f="vfx">' + opts([""].concat(VFX()), (b.vfx || [])[0] || "", function (x) { return x ? vfxName(x) : "(none)"; }) + "</select></label>" +
            '<label class="mm-dsay">Dialogue<input data-db="' + k + '" data-f="say" value="' + esc(b.say || "") + '" placeholder="(action only)"></label>' +
            '<div class="x-row" style="gap:4px"><button class="x-btn x-btn--small" type="button" data-dk="upshot" data-i="' + k + '" aria-label="Move up">↑</button><button class="x-btn x-btn--small" type="button" data-dk="delshot" data-i="' + k + '" aria-label="Delete shot">✕</button></div></div>';
        });
        h += '<button class="x-btn x-btn--small" type="button" data-dk="addshot" data-i="' + si + '">＋ Shot</button></div>';
      });
      h += '<button class="x-btn x-btn--small" type="button" data-dk="addscene">＋ Scene</button>';
      h += '<details id="dirjs"' + (D.json ? " open" : "") + '><summary>Edit plan as JSON</summary><textarea id="dirjson" spellcheck="false" style="min-height:200px;font-family:monospace;font-size:12px">' + esc(JSON.stringify(stripTmp(p), null, 2)) + '</textarea><button class="x-btn x-btn--small" type="button" data-dk="applyjson">Apply JSON</button> <button class="x-btn x-btn--small" type="button" data-dk="exportplan">⬇ Export plan</button></details>';
      h += '<div class="x-row" style="flex-wrap:wrap;gap:6px;margin-top:10px"><button class="x-btn x-btn--go" type="button" data-dk="build">🎬 Build video (replace script)</button><button class="x-btn" type="button" data-dk="append">＋ Add as new scenes</button><button class="x-btn" type="button" data-mmtk="1" id="dirtakes">🎬 Takes · pick &amp; render</button></div>';
    }
    h += '<p class="x-pill" style="margin-top:14px">🦸 Team Shakti (our own heroes)</p><p class="x-note">' + TEAM.map(function (c) { return '<span style="display:inline-flex;align-items:center;gap:3px;margin-right:8px"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + c.hero.suitCol + ';border:2px solid ' + c.hero.suitAcc + '"></i>' + esc(c.name) + (c.villain ? " (villain)" : "") + " · " + c.powers.map(function (p) { return POWERS[p][0]; }).join(", ") + "</span>"; }).join("") + "</p>" +
      '<div class="x-row" style="flex-wrap:wrap;gap:6px"><button class="x-btn x-btn--go" type="button" data-dk="teamstart">🦸 Start Team Shakti series</button><button class="x-btn x-btn--small" type="button" data-dk="teamcast">＋ Add team to Cast library</button></div>';
    if (window.MM123 && window.MM123.dirHtml) h += window.MM123.dirHtml(); // v123: Ramayana / Mahabharata episodes
    h += '<p class="x-pill" style="margin-top:14px">✨ Create your hero</p><div class="mm-dcast" id="dirmk">' +
      '<label>Name<input id="mkname" maxlength="30" placeholder="Shakti Girl"></label><label>Type<select id="mktype">' + opts(TYPES.slice(0, 4), "man") + "</select></label>" +
      '<label>Emblem<select id="mkemb">' + opts(EMBLEMS, "star") + '</select></label><label>Letter (for Letter emblem)<input id="mklet" maxlength="2" placeholder="S"></label>' +
      '<label>Suit colour<input type="color" id="mksuit" value="#1565c0"></label><label>Second colour<input type="color" id="mkacc" value="#ffd600"></label>' +
      '<label>Cape<select id="mkcape">' + opts(["yes", "no"], "yes") + '</select></label><label>Cape colour<input type="color" id="mkcapec" value="#c62828"></label>' +
      '<label>Mask<select id="mkmask">' + opts(["eye", "full", "none"], "eye") + '</select></label><label>Power colour<input type="color" id="mkfx" value="#4fc3ff"></label><label>Villain<select id="mkvil">' + opts(["no", "yes"], "no") + "</select></label></div>" +
      '<p class="x-note">Powers (up to 4):</p><div class="x-row" style="flex-wrap:wrap;gap:8px">' + Object.keys(POWERS).map(function (k) { return '<label style="flex-direction:row;align-items:center;gap:4px"><input type="checkbox" class="mkpw" value="' + k + '">' + esc(POWERS[k][0]) + "</label>"; }).join("") + "</div>" +
      '<div class="x-row" style="gap:6px;margin-top:6px"><button class="x-btn x-btn--go" type="button" data-dk="mkhero">💾 Save hero to Cast library</button></div>';
    h += '<p class="x-pill" style="margin-top:14px">Cast library</p>' + (D.cast.length ? '<div class="x-row" style="flex-wrap:wrap;gap:6px">' + D.cast.map(function (c, i) { return '<span class="x-btn x-btn--small" style="cursor:default">' + (c.look && c.look.face ? "📷 " : "") + esc(c.name) + (c.hero ? " 🦸" : "") + (c.look ? ' <b role="button" tabindex="0" aria-label="Add ' + esc(c.name) + ' to the scene" data-dk="castadd" data-i="' + i + '" style="cursor:pointer;margin-left:4px">＋</b>' : "") + (c.powers ? " · " + c.powers.map(function (p) { return POWERS[p] ? POWERS[p][0] : p; }).join(", ") : "") + (isTeam(c.name) ? ' <b title="Ready-made hero · can\'t be deleted" aria-label="Ready-made, locked" style="margin-left:4px;opacity:.7">🔒</b>' : ' <b role="button" tabindex="0" aria-label="Delete ' + esc(c.name) + '" data-dk="castdel" data-i="' + i + '" style="cursor:pointer;margin-left:4px">🗑</b>') + '</span>'; }).join("") + "</div>" : '<p class="x-note">Empty · save a plan\'s cast, make a hero above, or add Team Shakti.</p>') +
      '<div class="x-row" style="flex-wrap:wrap;gap:6px"><button class="x-btn x-btn--small" type="button" data-dk="castphoto">📷 Character from photo</button><button class="x-btn x-btn--small" type="button" data-dk="castexp">⬇ Export cast</button><button class="x-btn x-btn--small" type="button" data-dk="castimp">⬆ Import cast</button>' + (D.cast.length ? '<button class="x-btn x-btn--small" type="button" data-dk="castclear">Clear</button>' : "") + "</div>";
    h += '<p class="x-pill" style="margin-top:14px">Series &amp; episodes</p><div class="x-row" style="flex-wrap:wrap;gap:6px"><select id="dirser"><option value="-1">— no series —</option>' + D.series.map(function (s, i) { return '<option value="' + i + '"' + (i === D.cur ? " selected" : "") + ">" + esc(s.name) + " (" + s.episodes.length + ")</option>"; }).join("") + "</select>" +
      '<button class="x-btn x-btn--small" type="button" data-dk="sernew">＋ New series</button><button class="x-btn x-btn--small" type="button" data-dk="serimp">⬆ Import series</button>' + (se ? '<button class="x-btn x-btn--small" type="button" data-dk="serexp">⬇ Export series</button><button class="x-btn x-btn--small" type="button" data-dk="serdel">🗑 Delete series</button>' : "") + "</div>";
    if (se) {
      h += '<p class="x-note">Series cast: ' + (se.cast.length ? se.cast.map(function (c) { return esc(c.name); }).join(", ") : "none yet") + "</p>" +
        (p ? '<button class="x-btn x-btn--small" type="button" data-dk="epsave">💾 Save this plan as episode ' + (se.episodes.length + 1) + "</button>" : "") +
        '<ol style="padding-left:18px">' + se.episodes.map(function (e, i) { return "<li>" + esc(e.title) + ' <button class="x-btn x-btn--small" type="button" data-dk="epopen" data-i="' + i + '">Open</button> <button class="x-btn x-btn--small" type="button" data-dk="epdel" data-i="' + i + '">✕</button></li>'; }).join("") + "</ol>";
    }
    ui.innerHTML = h; msgEl = $("dirmsg");
    aiStatus().then(function (a) { var e = $("dirai"); if (!e) return; e.textContent = a === "available" ? "✨ On-device AI (Chrome) is ready: Make plan uses it, free and offline." : a === "downloadable" || a === "downloading" ? "✨ Chrome's on-device AI can be downloaded once (free) the first time you tap Make plan." : "No on-device AI in this browser: Make plan uses the offline reader. For a smarter plan, Copy prompt → paste it into any free chat AI → Paste JSON."; });
  }
  function stripTmp(p) { return JSON.parse(JSON.stringify(p, function (k, v) { return k.charAt(0) === "_" ? undefined : v; })); }
  function setPlan(p, note) {
    var v = validate(p); D.plan = v.plan; D.title = v.plan.title; save(); view();
    msg((note || "Plan ready") + " · " + v.plan.scenes.length + " scene(s), " + v.plan.scenes.reduce(function (a, s) { return a + s.shots.length; }, 0) + " shot(s)" + (v.warn.length ? " · " + v.warn.length + " fix(es) made" : ""));
    if (v.warn.length && ui) { var w = document.createElement("p"); w.className = "mm-dw"; w.textContent = v.warn.slice(0, 4).join(" · "); msgEl.after(w); }
    return v;
  }
  function castForPlan() { var se = series(), st0 = D.story || ""; var L = (se ? se.cast : []).concat(D.cast).concat(TEAM.filter(function (c) { return new RegExp("\\b" + c.name + "\\b", "i").test(st0); })); var seen = {}; return L.filter(function (c) { var k = c.name.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }); }
  function story() { var t = $("dirstory"); if (t) D.story = t.value; save(); return D.story; }
  // v82: story file → text → plan (→ script → 3D build in one tap)
  function pickStory() { return new Promise(function (ok) { var i = document.createElement("input"); i.type = "file"; i.accept = ".txt,.md,.markdown,.text,.docx,.pdf,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"; i.onchange = function () { ok(i.files && i.files[0] || null); }; i.click(); }); }
  function storyFile(f, go) {
    if (!window.MMStory) { toast("Story reader not loaded"); return Promise.resolve(false); }
    msg("📄 Reading " + f.name + "…");
    return window.MMStory.read(f).then(function (r) {
      D.story = r.text; save(); view();
      msg("📄 " + r.name + " · " + r.text.length + " characters read" + (go ? " · making the plan…" : " · tap ✨ Make plan or 🎬"));
      if (!go) return true;
      return storyGo(r.text);
    }, function (e) { msg("Couldn't read the story: " + ((e && e.message) || e)); toast((e && e.message) || "Couldn't read that file"); return false; });
  }
  // one tap: plan from the text (on-device AI when it is ready, else the offline reader), 3D mode, replace the script, build
  function storyGo(text) {
    var tok = ++aiTok, pre = window.MMStory ? window.MMStory.prep(text) : text;
    return aiStatus().then(function (a) {
      if (a !== "available") return null;
      return Promise.race([aiPlan(text, castForPlan(), function (t) { msg(t); }), sleep(90000).then(function () { return null; })]).catch(function () { return null; });
    }).then(function (j) {
      if (tok !== aiTok) return false;
      var plan = null;
      if (j) { try { plan = validate(j).plan; if (!plan.scenes.length) plan = null; } catch (e) { plan = null; } }
      if (!plan) plan = offlinePlan(pre, castForPlan());
      D.mode = "3d"; plan.mode = "3d";
      setPlan(plan, j ? "✨ On-device AI plan ready" : "Offline plan ready");
      if (!D.plan || !D.plan.scenes.length) { msg("No scenes found in that story"); return false; }
      return buildVideo(D.plan, "replace").then(function (ok) {
        if (ok) { msg("🎬 Built " + D.plan.scenes.length + " scene(s) in 3D from the story · edit anything on the timeline"); try { $("tab-edit").click(); } catch (e) {} }
        return ok;
      });
    });
  }
  function onClick(e) {
    var b = e.target.closest("[data-dk]"); if (!b) return;
    var k = b.dataset.dk, p = D.plan, i = b.dataset.i;
    try {
      if (k === "offline") { aiTok++; setPlan(offlinePlan(story(), castForPlan()), "Offline plan ready"); return; }
      if (k === "auto") {
        var st = story(); if (!st.trim()) { toast("Write a story first"); return; }
        var tok = ++aiTok;
        aiStatus().then(function (a) {
          if (a === "available" || a === "downloadable" || a === "downloading") return Promise.race([aiPlan(st, castForPlan(), function (t) { msg(t + " · tap Offline plan to skip"); }), sleep(a === "available" ? 90000 : 600000).then(function () { throw new Error("took too long"); })]).then(function (j) { if (tok === aiTok) setPlan(j, "✨ On-device AI plan ready"); }, function (er) { if (tok !== aiTok) return; msg("On-device AI failed (" + (er && er.message || er) + ") · used the offline reader"); setPlan(offlinePlan(st, castForPlan()), "Offline plan ready"); });
          setPlan(offlinePlan(st, castForPlan()), "Offline plan ready");
        }).catch(function (er) { msg("Couldn't make a plan: " + (er.message || er)); });
        return;
      }
      if (k === "copy") {
        var tx = promptText(story() || "(write your story here)", castForPlan());
        var done = function () { msg("📋 Prompt copied · paste it into any free chat AI, then copy its JSON reply and tap Paste JSON."); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx).then(done, function () { fallbackCopy(tx); done(); }); else { fallbackCopy(tx); done(); }
        return;
      }
      if (k === "paste") { pasteDlg(); return; }
      if (k === "file" || k === "filego") { pickStory().then(function (f) { if (f) storyFile(f, k === "filego"); }); return; }
      if (k === "build" || k === "append") { if (!p) return; var mode = k === "build" ? "replace" : "append"; if (mode === "replace" && window.MMScript.state().scenes.some(function (s) { return (s.src || "").trim(); }) && !confirm("Replace the Script tab scenes with this plan and rebuild them in the video?")) return; buildVideo(p, mode); return; }
      if (window.MM123 && /^epic/.test(k)) { window.MM123.dirClick(k); return; } // v123
      if (k === "teamcast" || k === "teamstart") {
        TEAM.forEach(function (c) { D.cast = D.cast.filter(function (x) { return x.name.toLowerCase() !== c.name.toLowerCase(); }); D.cast.push(JSON.parse(JSON.stringify(c))); });
        if (k === "teamstart") {
          var ep = teamEpisode(), si = -1; D.series.forEach(function (x, j) { if (x.name === "Team Shakti") si = j; });
          if (si < 0) { D.series.push({ name: "Team Shakti", cast: JSON.parse(JSON.stringify(TEAM)), episodes: [] }); si = D.series.length - 1; }
          var ser = D.series[si]; D.cur = si;
          if (!ser.episodes.some(function (x) { return x.title === ep.title; })) ser.episodes.push({ title: ep.title, story: TEAM_STORY, plan: validate(ep).plan });
          D.story = TEAM_STORY; D.mode = "3d"; setPlan(ep, "🦸 Team Shakti episode 1 ready · tap Build video");
          toast("Team Shakti series ready");
        } else toast("Team Shakti added to the Cast library");
        save(); view(); return;
      }
      if (k === "mkhero") {
        var nm2 = cleanName(($("mkname") || {}).value); if (!nm2) { toast("Give your hero a name"); return; }
        if (teamByName(nm2)) { toast(nm2 + " is a ready-made hero. Pick another name for your hero"); return; }
        var pws = Array.prototype.map.call(document.querySelectorAll(".mkpw:checked"), function (x) { return x.value; }).slice(0, 4);
        var mk = { name: nm2, type: $("mktype").value, clothes: "casual", powers: pws, villain: $("mkvil").value === "yes",
          hero: { suit: "hero", suitCol: $("mksuit").value, suitAcc: $("mkacc").value, emblem: $("mkemb").value, embCol: $("mkacc").value, embTxt: ($("mklet").value || nm2.charAt(0)).toUpperCase(), cape: $("mkcape").value === "yes", capeCol: $("mkcapec").value, mask: $("mkmask").value, maskCol: $("mksuit").value, fxCol: $("mkfx").value } };
        var cl = castClean([mk])[0]; D.cast = D.cast.filter(function (x) { return x.name.toLowerCase() !== cl.name.toLowerCase(); }); D.cast.push(cl);
        var se4 = series(); if (se4) { se4.cast = se4.cast.filter(function (x) { return x.name.toLowerCase() !== cl.name.toLowerCase(); }); se4.cast.push(JSON.parse(JSON.stringify(cl))); }
        toast(cl.name + " saved to the Cast library"); save(); view(); return;
      }
      if (k === "castdel") { var cd = D.cast[+i]; if (cd && isTeam(cd.name)) { toast(cd.name + " is a ready-made hero and can't be deleted"); return; } if (cd && confirm("Delete " + cd.name + " from the Cast library?")) { D.cast.splice(+i, 1); toast("Deleted"); } save(); view(); return; }
      if (k === "serdel") { var sd = series(); if (sd && confirm('Delete the series "' + sd.name + '" and its ' + sd.episodes.length + " episode(s)? This can't be undone.")) { D.series.splice(D.cur, 1); D.cur = -1; toast("Series deleted"); } save(); view(); return; }
      if (k === "castadd") { var ca = D.cast[+i]; if (ca && ca.look && window.MMFACE) { var nc = window.MMFACE.addToScene(ca.name, ca.look); toast((nc ? nc.name : ca.name) + " added at the playhead"); } return; }
      if (k === "castphoto") { var fi = document.createElement("input"); fi.type = "file"; fi.accept = "image/*"; fi.style.display = "none"; document.body.appendChild(fi); fi.addEventListener("change", function () { var f = fi.files && fi.files[0]; fi.remove(); if (f && window.MMFACE) window.MMFACE.photoSheet(f); }); fi.click(); return; }
      if (!p && /cast|scene|shot|json|plan|epsave/.test(k) && !/castexp|castimp|castclear|castadd|castphoto/.test(k)) return;
      if (k === "addcast") { p.cast.push({ name: "Hero " + (p.cast.length + 1), type: "man", clothes: "casual" }); }
      else if (k === "savecast") { p.cast.filter(function (c) { return !isTeam(c.name); }).forEach(function (c) { D.cast = D.cast.filter(function (x) { return x.name.toLowerCase() !== c.name.toLowerCase(); }); D.cast.push(JSON.parse(JSON.stringify(c))); }); var se = series(); if (se) p.cast.forEach(function (c) { se.cast = se.cast.filter(function (x) { return x.name.toLowerCase() !== c.name.toLowerCase(); }); se.cast.push(JSON.parse(JSON.stringify(c))); }); toast("Cast saved"); }
      else if (k === "delscene") { p.scenes.splice(+i, 1); if (!p.scenes.length) p.scenes.push({ place: "park", time: "day", shots: [{ who: p.cast[0].name, say: "Hello!", expression: "Happy", shot: "mid", camera: "static" }] }); }
      else if (k === "addscene") { p.scenes.push({ place: "park", time: "day", shots: [{ who: p.cast[0].name, say: "", action: "Wave", expression: "Normal", shot: "full", camera: "static" }] }); }
      else if (k === "addshot") { var s = p.scenes[+i]; var last = s.shots[s.shots.length - 1]; s.shots.push({ who: last ? last.who : p.cast[0].name, say: "", action: "Wave", expression: "Normal", shot: "mid", camera: "static" }); }
      else if (k === "delshot" || k === "upshot") { var q = i.split(","), sh = p.scenes[+q[0]].shots, j = +q[1]; if (k === "delshot") { sh.splice(j, 1); if (!sh.length) p.scenes.splice(+q[0], 1); } else if (j > 0) { var t = sh[j]; sh[j] = sh[j - 1]; sh[j - 1] = t; } if (!p.scenes.length) { D.plan = null; } }
      else if (k === "applyjson") { setPlan($("dirjson").value, "JSON applied"); return; }
      else if (k === "exportplan") { exportJSON(stripTmp(p), (p.title || "plan").replace(/[^\w\- ]+/g, "").replace(/\s+/g, "-") + ".mmplan.json"); return; }
      else if (k === "castexp") { exportJSON({ mmcast: 1, cast: D.cast }, "mini-maker-cast.json"); return; }
      else if (k === "castimp") { pickJSON().then(function (j) { if (!j) return; var L = Array.isArray(j) ? j : j.cast; if (!Array.isArray(L)) { toast("No cast in that file"); return; } try { castClean(L).filter(function (c) { return !isTeam(c.name); }).forEach(function (c) { var src = L.filter(function (x) { return x && x.name && String(x.name).trim().toLowerCase() === c.name.toLowerCase() && x.look; })[0]; if (src) c.look = JSON.parse(JSON.stringify(src.look)); D.cast = D.cast.filter(function (x) { return x.name.toLowerCase() !== c.name.toLowerCase(); }); D.cast.push(c); }); save(); view(); toast("Cast imported"); } catch (er) { toast(er.message); } }); return; }
      else if (k === "castclear") { if (confirm("Clear your own characters from the cast library? Ready-made heroes stay.")) { D.cast = D.cast.filter(function (x) { return isTeam(x.name); }); keepTeam(); } }
      else if (k === "sernew") { var nm = prompt("Series name", "My series"); if (!nm) return; D.series.push({ name: nm.slice(0, 40), cast: p ? JSON.parse(JSON.stringify(p.cast)) : [], episodes: [] }); D.cur = D.series.length - 1; }
      else if (k === "serexp") { var s2 = series(); exportJSON({ mmseries: 1, name: s2.name, cast: s2.cast, episodes: s2.episodes }, s2.name.replace(/[^\w\- ]+/g, "").replace(/\s+/g, "-") + ".mmseries.json"); return; }
      else if (k === "serimp") { pickJSON().then(function (j) { if (!j || !Array.isArray(j.episodes)) { toast("No series in that file"); return; } try { var eps = j.episodes.map(function (ep) { return { title: String(ep.title || "Episode").slice(0, 60), story: String(ep.story || ""), plan: validate(ep.plan).plan }; }); D.series.push({ name: String(j.name || "Series").slice(0, 40), cast: castClean(j.cast || []), episodes: eps }); D.cur = D.series.length - 1; save(); view(); toast("Series imported · " + eps.length + " episode(s)"); } catch (er) { toast("Series import failed: " + er.message); } }); return; }
      else if (k === "epsave") { var s3 = series(); s3.episodes.push({ title: p.title || "Episode " + (s3.episodes.length + 1), story: D.story, plan: stripTmp(p) }); p.cast.forEach(function (c) { if (!s3.cast.some(function (x) { return x.name.toLowerCase() === c.name.toLowerCase(); })) s3.cast.push(JSON.parse(JSON.stringify(c))); }); toast("Saved as episode " + s3.episodes.length); }
      else if (k === "epopen") { var ep = series().episodes[+i]; D.story = ep.story || ""; D.plan = validate(ep.plan).plan; }
      else if (k === "epdel") { if (confirm("Delete this episode?")) series().episodes.splice(+i, 1); }
      save(); view();
    } catch (er) { msg("⚠ " + (er && er.message || er)); }
  }
  function fallbackCopy(t) { var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (e) {} a.remove(); }
  function onChange(e) {
    var t = e.target, p = D.plan, d = t.dataset;
    if (t.id === "dirmode") { D.mode = t.value; if (p) p.mode = t.value; save(); return; }
    if (t.id === "dirser") { D.cur = +t.value; save(); view(); return; }
    if (!p) return;
    if (d.dp) { p[d.dp] = t.value; save(); return; }
    if (d.dc != null) {
      var c = p.cast[+d.dc], f = d.f;
      if (f === "name") { var nn = cleanName(t.value); if (!nn) { view(); return; } var old = c.name; c.name = nn; p.scenes.forEach(function (s) { s.shots.forEach(function (b) { if (b.who === old) b.who = nn; }); if (s.pos && s.pos[old] != null) { s.pos[nn] = s.pos[old]; delete s.pos[old]; } }); }
      else if (f === "hero") { if (t.value === "none") delete c.hero; else { var hr = heroOf(c.hero || {}, +d.dc); hr.cape = /cape/.test(t.value) ? "on" : ""; hr.mask = t.value === "full mask" ? "full" : /mask/.test(t.value) ? "eye" : ""; c.hero = hr; } }
      else if (f === "suitCol" || f === "emblem") { if (c.hero) c.hero[f] = t.value; }
      else c[f] = t.value;
      save(); view(); return;
    }
    if (d.ds != null) { var s = p.scenes[+d.ds]; if (d.f === "music" && !t.value) delete s.music; else s[d.f] = t.value; save(); return; }
    if (d.db != null) { var q = d.db.split(","), b = p.scenes[+q[0]].shots[+q[1]]; if (d.f === "vfx") { b.vfx = t.value ? [t.value] : []; if (t.value === "impact" && !b.impact) b.impact = "POW!"; } else b[d.f] = t.value; save(); return; }
  }
  function onInput(e) { var t = e.target; if (t.id === "dirstory") { D.story = t.value; save(); } else if (t.dataset && t.dataset.db != null && t.dataset.f === "say") { var q = t.dataset.db.split(","); D.plan.scenes[+q[0]].shots[+q[1]].say = cleanSay(t.value); save(); } else if (t.dataset && t.dataset.dp) { D.plan[t.dataset.dp] = t.value; save(); } }
  function pasteDlg() {
    var d = document.createElement("div"); d.className = "x-scdlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Paste plan JSON");
    d.innerHTML = '<div class="x-scdlg__box"><p class="x-scth">Paste the JSON plan</p><p class="x-note">The whole reply from the chat AI is fine – the JSON is found inside it and checked.</p><textarea id="dirpaste" rows="12" spellcheck="false" style="width:100%"></textarea><div class="x-row" style="justify-content:flex-end;gap:6px"><button class="x-btn x-btn--small" type="button" data-x="0">Cancel</button><button class="x-btn x-btn--go" type="button" data-x="1">Use plan</button></div></div>';
    document.body.appendChild(d);
    d.addEventListener("click", function (e) { var b = e.target.closest("[data-x]"); if (!b) { if (e.target === d) d.remove(); return; } if (b.dataset.x === "1") { try { setPlan($("dirpaste").value, "Pasted plan ready"); d.remove(); } catch (er) { toast("⚠ " + er.message); } } else d.remove(); });
    setTimeout(function () { var t = $("dirpaste"); if (t) t.focus(); }, 30);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  setTimeout(mount, 1200);
  window.MMDIR = { camShot: camShot, CAMS: CAMS, CAMV: CAMV, storyFile: storyFile, storyGo: storyGo, validate: validate, offline: offlinePlan, prompt: promptText, schema: jsonSchema, parseJSON: parseJSON, build: buildVideo, screenplay: screenplay, state: function () { return D; }, setPlan: setPlan, VOCAB: { PLACES: PLACES, HEADW: HEADW, INSIDE: INSIDE, PLACE_KW: PLACE_KW, TIMES: TIMES }, /* v123: places can be added (epic places) */ aiStatus: aiStatus, view: view,
    snap: function () { try { return JSON.parse(JSON.stringify({ story: D.story, title: D.title, mode: D.mode, plan: D.plan ? stripTmp(D.plan) : null })); } catch (e) { return null; } },
    load: function (d) { if (!d || typeof d !== "object") return; D.story = d.story || ""; D.title = d.title || ""; D.mode = d.mode || "3d"; try { D.plan = d.plan ? validate(d.plan).plan : null; } catch (e) { D.plan = null; } save(); view(); } };
})();
