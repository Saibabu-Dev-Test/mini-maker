/* Mini Maker v125 (window.MM125) · owner 2026-12-24:
   1 STORY → ANIMATION IN ONE TAP. The Script tab opens with one paste box and ONE "🎬 Build Animation" button. The text
     (English, Telugu, Tenglish or Hindi) goes through MM125.norm (Hindi names → Latin, the danda "।" → ".", Telugu / Hindi /
     Tenglish action, place and time words get small English hints the offline Director reads), then the Director's own offline
     planner (director.js MMDIR.offline: characters, places, props, actions, dialogue) and MM125.stage (movie / series staging:
     every scene opens on an establishing wide shot, dialogue alternates over-the-shoulder / close-up (shot – reverse shot),
     fights get low-angle / dutch / orbit shots, runs get tracking shots, jumps and flights crane up, the last shot pulls out).
     MMDIR.build builds it (Script tab scenes + the video), then every scene gets a dip-to-black in / out (clip.sfi / sfo) and a
     title card ("Scene 2 · Lanka · Night", a S.fx text title, so it is in the export too), and playback starts at scene 1.
     A scene player sits under the box: ⏮ Prev scene · ▶ / ❚❚ · Next scene ⏭ and the scene list (tap a scene to jump to it).
     Works offline: nothing is fetched at run time.
   2 ONE OPTION EACH: duplicate buttons from older versions are hidden (CSS, so saved projects and every old feature still
     work); the surviving button is listed in MM125.REMOVED. The 🤖 Director is reached from the Script tab ("🤖 Advanced:
     edit the plan") and has a "← Back to Script" button, instead of a second tab.
   3 EVERY POPUP CLOSES: each popup / panel / sheet / dialog / overlay gets a visible ✕ (MM125.OVERLAYS), Esc closes the
     top-most one, and the Android Back button (WebView goBack → popstate) closes the top-most one too. */
(function () {
  "use strict";
  var VERSION = "v125";
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ====================================================================================================================
     1a. Language layer: English / Telugu / Tenglish / Hindi → text the offline Director reads
     ==================================================================================================================== */
  var DEV = /[\u0900-\u097F]/, TEL = /[\u0C00-\u0C7F]/;
  function langOf(t) {
    t = String(t || "");
    var d = (t.match(/[\u0900-\u097F]/g) || []).length, te = (t.match(/[\u0C00-\u0C7F]/g) || []).length, la = (t.match(/[A-Za-z]/g) || []).length;
    if (d > te && d > la * 0.3) return "hi";
    if (te > d && te > la * 0.3) return "te";
    if (/\b(vell|vachh?|vach|chesa|chesi|chesthu|annadu|andi|cheppa|matlad|intiki|intlo|ledu|undi|unnadu|kottadu|parige|navv|kurchun|nadus)\w*/i.test(t)) return "tg";
    return "en";
  }
  // Devanagari → Latin (names): inherent "a" dropped at the word end, long vowels written short (राम Ram, सीता Sita, अर्जुन Arjun)
  var DC = { "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh", "ष": "sh",
    "स": "s", "ह": "h", "ळ": "l", "क़": "q", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "r", "ढ़": "rh", "फ़": "f" };
  var DV = { "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऋ": "ri", "ऑ": "o" };
  var DM = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ृ": "ri", "ॉ": "o", "ॅ": "e" };
  function devTranslit(w) {
    var s = String(w || "").normalize("NFC"), out = "", ch = Array.from(s);
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i], n = ch[i + 1];
      if (n === "\u093C" && DC[c + n]) { c = c + n; i++; n = ch[i + 1]; }
      if (DC[c]) {
        out += DC[c];
        if (n === "\u094D") { i++; continue; } // virama: no vowel
        if (n && DM[n]) { out += DM[n]; i++; continue; }
        var last = i === ch.length - 1 || !(DC[n] || DV[n] || DM[n] || n === "\u0902" || n === "\u0901");
        if (!last) out += "a";
        continue;
      }
      if (DV[c]) { out += DV[c]; continue; }
      if (c === "\u0902" || c === "\u0901") { out += "n"; continue; }
      if (c === "\u0903") { out += "h"; continue; }
    }
    return out ? out.charAt(0).toUpperCase() + out.slice(1) : w;
  }
  var HI_STOP = ("वह वो उसने उस उन्होंने वे मैं मैंने तुम आप हम एक फिर तब अचानक रात सुबह शाम दिन आज कल सब सभी और लेकिन पर यह ये इस अब तभी जब बाद कहा बोला बोली " +
    "रोबोट राक्षस चोर पुलिस सिपाही उसके उसकी उसे उन्हें उनके हमें मुझे तुम्हें आपको कोई कुछ बहुत वहाँ वहां यहाँ यहां जंगल शहर गाँव गांव घर पार्क सड़क राजा रानी लड़का लड़की बच्चा बच्चे लोग दोस्त अंत आखिर").split(/\s+/);
  var HI_POST = /^(ने|को|से|का|की|के|में|पर|जी|भी|ही|तक)$/;
  function hindiNames(t) {
    var cnt = {}, strong = {};
    t.split(/[.!?।\n]+/).forEach(function (sn) {
      var w = sn.replace(/[“”"'‘’,:;()\-–—]/g, " ").trim().split(/\s+/).filter(Boolean);
      w.forEach(function (x, i) {
        if (!DEV.test(x) || HI_STOP.indexOf(x) >= 0 || HI_POST.test(x) || Array.from(x).length < 2) return;
        cnt[x] = (cnt[x] || 0) + 1;
        if (i === 0) strong[x] = (strong[x] || 0) + 1;
        if (w[i + 1] === "ने" || w[i + 1] === "जी") strong[x] = (strong[x] || 0) + 3;
        if (w[i + 1] === "और" && w[i + 2] && DEV.test(w[i + 2])) strong[x] = (strong[x] || 0) + 1;
      });
    });
    return Object.keys(strong).filter(function (k) { return strong[k] >= 3 || (strong[k] >= 1 && cnt[k] >= 2); })
      .sort(function (a, b) { return (strong[b] + cnt[b]) - (strong[a] + cnt[a]); }).slice(0, 6);
  }
  // small English hints the Director's keyword lists already read (actions, places, times)
  var HINT_ACT = [
    ["waves", /हाथ हिला|చేయి ఊప|cheyyi oop/i],
    ["claps", /ताली|చప్పట్ల|chappatl/i],
    ["greets", /नमस्ते|नमस्कार|నమస్కార|నమస్తే/i],
    ["walks", /चल(ता|ती|ते|ा|ी|े|कर)|टहल|నడ(చ|వ|ుస్త|ిచ|ుచ)|nadich|nadusth|nadavadam/i],
    ["arrives", /\sआ(या|ई|ए|ता|ती)(\s|$)|पहुँच|पहुंच|వచ్చ|చేరుకు|vachh?(adu|indi|aru)|cherukun/i],
    ["runs", /दौड़|दौड|भाग(ा|ी|े|ता|ती|कर)|పరిగెత్త|పరుగు|parige/i],
    ["sits", /बैठ|కూర్చు|kurchun|koorchun/i],
    ["fights", /लड़|लड|लड़ाई|युद्ध|हमला|పోరా|పోట్లా|యుద్ధ|దాడి|godava|potladu|yuddham/i],
    ["punches", /मुक्का|घूँसा|घूंसा|\sमार(ा|ी|ता|ती|कर|\s)|గుద్ద|కొట్ట|guddadu|kottadu/i],
    ["kicks", /\sलात|తన్న|thannadu/i],
    ["jumps", /कूद|దూక|dookadu|dhookadu/i],
    ["dances", /नाच|नृत्य|డాన్స్|నృత్య|నాట్య|ఆడ(ి|ు)పా|dance|aadi paad/i],
    ["laughs", /हँस|हंस|నవ్వ|navv/i],
    ["cries", /\sरो(या|ई|ने|ता|ती|कर)|ఏడ్చ|ఏడుస్త|edch|edust/i],
    ["flies", /उड़|उड(ा|ी|ता|ती)|ఎగుర|ఎగిర|egur|egir/i],
    ["falls down", /गिर|పడిపో|padipo/i],
    ["is scared", /\sडर(ा|ी|ता|ती|कर|\s)|భయ/i],
    ["thinks", /सोच|ఆలోచ|alochi/i],
    ["phone", /फ़ोन|फोन|ఫోన్/i],
    ["celebrates", /जश्न|खुशी से|సంబర|సంతోషంగా ఎగ/i],
    ["nods", /बात कर|बोल(ा|ी|े|ता|ती)|कह(ा|ी|ता|ती)|మాట్లాడ|చెప్ప|అన్నాడు|అంది|matlad|chepp(adu|indi)/i]];
  var HINT_PLACE = [
    ["in the kitchen", /रसोई|వంటగది|vantagadi/i], ["in the bedroom", /शयनकक्ष|बेडरूम|పడక గది|బెడ్రూమ్/i], ["in the office", /ऑफिस|ऑफ़िस|दफ्तर|दफ़्तर|ఆఫీస్|ఆఫీసు/i],
    ["in the forest", /जंगल|वन में|అడవి|adavi/i], ["in the village", /गाँव|गांव|గ్రామ|పల్లె|ఊరు|ఊరిలో/i], ["on the road", /सड़क|सडक|शहर|बाज़ार|बाजार|రోడ్|రోడ్డు|నగర|సిటీ|బజార్/i],
    ["in the park", /पार्क|बगीचा|बगीचे|मैदान|పార్క|తోట|మైదాన/i], ["at home", /घर|कमरे|कमरा|स्कूल|ఇల్లు|ఇంట|ఇంటి|బడి|స్కూల్|school/i]];
  var HINT_TIME = [["at night", /रात|రాత్రి/i], ["in the evening", /शाम|సాయంత్రం/i], ["in the morning", /सुबह|दिन में|ఉదయం|పొద్దున/i]];
  var PRON = /^(\s*)(वह|वो|उसने|वे|उन्होंने|అతను|అతడు|ఆయన|వాడు|ఆమె|వాళ్ళు|వారు|atanu|athanu|aame|vaadu)(?=\s)/i;
  function hintsFor(s) {
    var h = [], a = 0; s = " " + s;
    HINT_PLACE.some(function (k) { if (k[1].test(s)) { h.push(k[0]); return true; } return false; });
    HINT_TIME.some(function (k) { if (k[1].test(s)) { h.push(k[0]); return true; } return false; });
    // every action word found (max 3): the Director picks the strongest (punch over run, jump over kick…) like it does in English
    HINT_ACT.forEach(function (k) { if (a < 3 && k[1].test(s)) { h.push(k[0]); a++; } });
    return h;
  }
  var HEAD = /^[ \t]*(?:scene|sean|seen|దృశ్యం|సన్నివేశం|సీన్|दृश्य|सीन)[ \t]*(\d+|[०-९]+|[౦-౯]+)?[ \t]*[:.\-–—)]*[ \t]*/gim;
  function norm(text) {
    var t = String(text || "").replace(/\r\n?/g, "\n").trim(), lang = langOf(t), names = [];
    if (!t) return { text: "", lang: lang, names: names };
    t = t.replace(/।/g, ".").replace(/॥/g, ".");
    // prose with "Scene 2" / "దృశ్యం 2" / "दृश्य 2" headings: a new paragraph + a cut (screenplays with INT./EXT. or NAME: lines are left alone)
    var nameLines = (t.match(/^[^\n:：]{1,24}[:：]\s*\S/gm) || []).filter(function (l) { HEAD.lastIndex = 0; return !HEAD.test(l); }).length;
    HEAD.lastIndex = 0;
    var screenplay = /^\s*(INT\.|EXT\.)/im.test(t) || nameLines >= 2;
    if (!screenplay) t = t.replace(HEAD, "\n\nCut to. ");
    if (lang === "hi") {
      var hn = hindiNames(t), map = {};
      hn.forEach(function (n) { var e = window.MM123 && window.MM123.find && window.MM123.find(n); map[n] = e && e.name ? e.name : devTranslit(n); names.push(map[n]); });
      if (hn.length) t = t.replace(/[\u0900-\u097F]+/g, function (w) { return map[w] || w; });
    }
    if (lang === "te" || lang === "hi" || lang === "tg") {
      // a speech tag AFTER the line ("…" ani Sita andi / "…" అని సీత అంది / "…" Sita ने कहा) → "…" says Sita. (+ the verb's own action: navvadu → laughs)
      t = t.replace(/([“"][^”"]+[”"])\s*,?\s*(?:అని|ani)\s+([^\s"“”.,!?()]+)\s+([^\s.!?"“”]+)[.!?]?/g, function (m, q, who, verb) {
        var h = hintsFor(verb).filter(function (x) { return x !== "nods"; }); return q + " says " + who + "." + (h.length ? " " + who + " " + h[h.length - 1] + "." : "");
      });
      // Hindi tag BEFORE the line (Sita ने कहा, "…") first, so "…" Ravi ने कहा, "…" never gives the first line to Ravi (v125 fix)
      t = t.replace(/(^|[\s.!?])([A-Z][a-z]{1,14})\s+ने\s+(?:कहा|बोली|बोला|पूछा|चिल्लाया|चिल्लाई)\s*[,:：]?\s*([“"][^”"]+[”"])[.!?]?/g, function (m, pre, who, q) { return pre + q + " says " + who + "."; });
      t = t.replace(/([“"][^”"]+[”"])\s*,?\s*([A-Z][a-z]{1,14})\s+(?:ने\s+)?(?:कहा|बोली|बोला|पूछा|चिल्लाया|चिल्लाई)(?!\s*[,:：]?\s*[“"])[.!?]?/g, function (m, q, who) { return q + " says " + who + "."; });
      // hints go on the narration only (never inside the quoted dialogue)
      var out = "", re = /[“"][^”"]*[”"]/g, m, last = 0, segs = [];
      while ((m = re.exec(t))) { segs.push([0, t.slice(last, m.index)]); segs.push([1, m[0]]); last = re.lastIndex; }
      segs.push([0, t.slice(last)]);
      segs.forEach(function (sg, gi) {
        if (sg[0]) { out += sg[1]; return; }
        var pieces = sg[1].match(/[^.!?\n]+[.!?]?|\n+/g) || [], qAfter = !!segs[gi + 1], qBefore = gi > 0;
        out += pieces.map(function (sn, pi) {
          if (!/[\u0900-\u097F\u0C00-\u0C7Fa-z]/.test(sn) || sn.trim().length < 3) return sn;
          var core = sn.replace(/[.!?]\s*$/, ""), end = sn.slice(core.length), h = hintsFor(core);
          // the words right around a quoted line ("Sita ne kaha, …" / "… అంది.") are its speech tag: no extra "nods" shot
          var tag = (qAfter && pi === pieces.length - 1 && !end) || (qBefore && pi === 0);
          if (tag) h = h.filter(function (x) { return x !== "nods"; });
          var pm = core.match(PRON); if (pm) core = core.replace(PRON, "$1" + (/ఆమె|aame/i.test(pm[2]) ? "She " : /वे|उन्होंने|వాళ్ళు|వారు/.test(pm[2]) ? "They " : "He ") + "$2");
          return h.length ? core.replace(/\s+$/, "") + " (" + h.join("; ") + ")" + (end || (tag && qAfter && pi === pieces.length - 1 ? " " : ".")) : core + end;
        }).join("");
      });
      t = out;
    }
    return { text: t, lang: lang, names: names };
  }

  /* ====================================================================================================================
     1b. Cinematic staging (movie / series conventions) on a Director plan
     ==================================================================================================================== */
  // stage / screenplay words the Director can read as names ("Cut to." scene breaks, "Ready!" lines) never join the cast (v125 fix)
  var STAGEW = /^(cut|cuts|ready|fade|fades|scene|sean|seen|int|ext|action|boom|bam|pow|the|then|end|title|camera|close|wide|later|meanwhile|morning|night|evening|yes|no|hi|hello|ok|okay|hey|wow|go|lets|let's|come|stop|sir|madam)$/i;
  function cleanCast(c) { return (c || []).filter(function (x) { return x && x.name && !STAGEW.test(String(x.name).trim()); }); }
  var FIGHT = /Punch|Kick|Fight|Hit|Block|Dodge|Stretch punch|Fly punch|Knockback/;
  function stage(plan) {
    var n = plan.scenes.length, fi = 0;
    plan.scenes.forEach(function (sc, si) {
      var shots = sc.shots || [], lastSpk = null, ds = 0;
      shots.forEach(function (b, bi) {
        var free = !b.camera || b.camera === "static";
        if (bi === 0) { // establishing shot: wide on the place, the first scene of the film comes down from above
          b.shot = "wide"; if (free) b.camera = si === 0 ? "crane_down" : "wide"; return;
        }
        if (!free) return;
        var a = b.action || "";
        if (b.say) {
          if (b.expression && b.expression !== "Normal") { b.camera = "close_up"; b.shot = "close"; }
          else { b.camera = (ds++ % 2 === 0 && lastSpk && lastSpk !== b.who) ? "over_shoulder" : "close_up"; b.shot = b.camera === "close_up" ? "close" : "mid"; }
          lastSpk = b.who; return;
        }
        if (FIGHT.test(a)) { b.camera = ["low_angle", "dutch_tilt", "orbit"][fi++ % 3]; b.shot = "full"; return; }
        if (/^Run|Chase/.test(a)) { b.camera = "tracking"; b.shot = "full"; return; }
        if (/Walk|arrive/i.test(a)) { b.camera = "tracking"; b.shot = "full"; return; }
        if (/jump|Fly|Take off|Hover/i.test(a)) { b.camera = "crane_up"; b.shot = "full"; return; }
        if (/Fall/.test(a)) { b.camera = "high_angle"; return; }
        if (/Dance|Celebrate/.test(a)) { b.camera = "orbit"; b.shot = "full"; return; }
        if (/Cry|Laugh|Scared|Surprised|Shy|Think/.test(a)) { b.camera = "push_in"; b.shot = "close"; return; }
        if (/Sit/.test(a)) { b.camera = "dolly_in"; return; }
      });
      if (si === n - 1 && shots.length > 1) { var lb = shots[shots.length - 1]; if (!lb.camera || lb.camera === "static" || lb.camera === "close_up" || lb.camera === "over_shoulder") lb.camera = "pull_out"; }
    });
    var used = {}; plan.scenes.forEach(function (sc) { (sc.shots || []).forEach(function (b) { used[b.who] = 1; }); });
    plan.cast = cleanCast(plan.cast).filter(function (c) { return used[c.name]; });
    return plan;
  }

  /* ====================================================================================================================
     1c. Build + play, scene by scene
     ==================================================================================================================== */
  var PN = { park: "Park", road: "City road", home: "Home", office: "Office", kitchen: "Kitchen", bedroom: "Bedroom", village: "Village", forest: "Forest", studio: "Studio",
    eayodhya: "Ayodhya palace", eashram: "Ashram", elanka: "Lanka", ekishkindha: "Kishkindha", ekuru: "Kurukshetra", ecourt: "Royal court",
    ayodhya: "Ayodhya palace", ashram: "Ashram", lanka: "Lanka", kishkindha: "Kishkindha", kurukshetra: "Kurukshetra", court: "Royal court", palace: "Palace" };
  var TN = { day: "Day", night: "Night", evening: "Evening", morning: "Morning" };
  function placeName(p) { p = String(p || ""); return PN[p] || p.charAt(0).toUpperCase() + p.slice(1); }
  var st = { scenes: [], busy: false, lang: "en", built: 0 };
  function msg(t) { var e = $("mm125msg"); if (e) e.textContent = t || ""; }
  function S() { return H() && H().S; }
  function scenesNow() {
    var D = window.MMDIR && window.MMDIR.state(), M = window.MMScript; if (!D || !D.plan || !M) return [];
    var out = [];
    D.plan.scenes.forEach(function (sc, i) {
      var s = M.state().scenes.filter(function (x) { return x.sid === sc._sid; })[0], sp = s && M.span(s); if (!sp) return;
      var who = []; (sc.shots || []).forEach(function (b) { if (b.who && who.indexOf(b.who) < 0) who.push(b.who); });
      out.push({ i: out.length, sid: sc._sid, a: sp[0], b: sp[1], place: sc.place, time: sc.time, who: who, shots: (sc.shots || []).length,
        title: "Scene " + (out.length + 1) + " · " + placeName(sc.place) + (sc.time ? " · " + (TN[sc.time] || sc.time) : "") });
    });
    return out;
  }
  // dip to black between scenes + a title card at the start of each scene (S.fx "text": drawn by render(), so it is exported too)
  function dress(list) {
    var h = H(); if (!h) return;
    var s = h.S; s.fx = (s.fx || []).filter(function (f) { return !f.m125; });
    h.clips().forEach(function (c) { list.forEach(function (sc) { if (c.ssc === sc.sid) { c.sfi = 0.5; c.sfo = 0.45; } }); });
    list.forEach(function (sc) { s.fx.push({ id: s.seq++, type: "text", text: sc.title, a: +(sc.a + 0.15).toFixed(2), b: +Math.min(sc.b - 0.2, sc.a + 2.4).toFixed(2), m125: 1 }); });
    try { h.listFx(); h.drawTimeline(); h.drawNow(); } catch (e) {}
  }
  function playing() { var s = S(); return !!(s && s.playing); }
  function setPlay(on) { var b = $("play"); if (!b) return; if (playing() !== !!on) b.click(); }
  function goScene(k, play) {
    var L = st.scenes; if (!L.length) return;
    k = Math.max(0, Math.min(L.length - 1, k));
    try { H().seek(L[k].a + 0.01); H().drawNow(); } catch (e) {}
    if (play) setPlay(true);
    drawList();
  }
  function curScene() {
    var s = S(), L = st.scenes; if (!s || !L.length) return -1;
    for (var i = L.length - 1; i >= 0; i--) if (s.time >= L[i].a - 0.02) return i;
    return 0;
  }
  function drawList() {
    var ul = $("mm125list"), pl = $("mm125player"); if (!ul || !pl) return;
    pl.hidden = !st.scenes.length;
    var c = curScene();
    ul.innerHTML = st.scenes.map(function (sc, i) {
      return '<li><button type="button" class="mm125sc' + (i === c ? " is-cur" : "") + '" data-m125sc="' + i + '" aria-current="' + (i === c) + '"><b>' + esc(sc.title) + "</b><span>" +
        esc(sc.who.slice(0, 4).join(", ")) + " · " + sc.shots + " shot" + (sc.shots === 1 ? "" : "s") + " · " + (sc.b - sc.a).toFixed(1) + " s</span></button></li>";
    }).join("");
    var pb = $("mm125play"); if (pb) { pb.textContent = playing() ? "❚❚ Pause" : "▶ Play"; pb.setAttribute("aria-pressed", String(playing())); }
    var cs = $("mm125cur"); if (cs) cs.textContent = c >= 0 && st.scenes[c] ? st.scenes[c].title : "";
  }
  var lastCur = -2, lastPlay = null;
  function watch() {
    if ($("mm125player") && st.scenes.length) { var c = curScene(), p = playing(); if (c !== lastCur || p !== lastPlay) { lastCur = c; lastPlay = p; drawList(); } }
    requestAnimationFrame(watch);
  }
  function showScript() { var t = $("tab-script"); if (t) t.click(); }
  function build(text) {
    text = String(text == null ? ($("mm125story") || {}).value || "" : text);
    if (!text.trim()) { toast("Paste a story or script first"); msg("Paste a story or script first, then tap 🎬 Build Animation."); return Promise.resolve(false); }
    if (st.busy) { toast("Still building…"); return Promise.resolve(false); }
    var DIR = window.MMDIR; if (!DIR || !DIR.offline || !DIR.build) { toast("Director not ready"); return Promise.resolve(false); }
    st.busy = true; setPlay(false);
    var bb = $("mm125build"); if (bb) bb.disabled = true;
    var D = DIR.state(); D.story = text; D.mode = "3d";
    var nm = norm(text); st.lang = nm.lang;
    var plan;
    try {
      plan = DIR.offline(nm.text, (D.cast || []).slice()); // offline() runs MMStory.prep itself (Telugu-script / Tenglish names)
      plan.mode = "3d";
      plan.cast = cleanCast(plan.cast);
      plan.title = String(text.split(/[.!?।\n]/)[0] || plan.title).trim().slice(0, 50) || "My animation";
      plan = stage(DIR.validate(plan).plan);
    } catch (e) { st.busy = false; if (bb) bb.disabled = false; msg("Couldn't read the story: " + ((e && e.message) || e)); return Promise.resolve(false); }
    if (!plan.scenes.length) { st.busy = false; if (bb) bb.disabled = false; msg("No scenes found · write who does what (e.g. “Ravi walks to the park. Sita says “Hi!””)."); return Promise.resolve(false); }
    DIR.setPlan(plan, "🎬 Story ready");
    var shots = plan.scenes.reduce(function (a, s) { return a + s.shots.length; }, 0);
    msg("🎬 Building " + plan.scenes.length + " scene" + (plan.scenes.length > 1 ? "s" : "") + " · " + plan.cast.length + " character" + (plan.cast.length > 1 ? "s" : "") + " · " + shots + " shots…");
    return Promise.resolve(DIR.build(DIR.state().plan, "replace")).then(function (ok) {
      st.busy = false; if (bb) bb.disabled = false;
      showScript();
      if (!ok) { msg("Build stopped · tap 🎬 Build Animation to try again"); return false; }
      st.scenes = scenesNow(); dress(st.scenes); st.built++;
      msg("✓ " + st.scenes.length + " scene" + (st.scenes.length > 1 ? "s" : "") + " built · playing from scene 1. Everything stays editable on the timeline.");
      drawList();
      goScene(0, true);
      return true;
    }, function (e) { st.busy = false; if (bb) bb.disabled = false; showScript(); msg("Build stopped: " + ((e && e.message) || e)); return false; });
  }
  var SAMPLES = {
    en: "Ravi walks into the park in the morning. Sita waves at him.\n\"Hi Ravi! Are you ready?\" says Sita.\nRavi laughs and says, \"Yes, let's go!\"\n\nScene 2: At night a robot attacks the city road. Ravi runs to the robot and punches it. Sita jumps and kicks the robot. Boom! The robot falls down.\n\nScene 3: Back at home, Ravi sits on the sofa. Sita dances and everyone celebrates.",
    te: "ఉదయం రవి పార్కులో నడుస్తున్నాడు. సీత రవికి చేయి ఊపింది.\nసీత \"హాయ్ రవి! రెడీనా?\" అంది.\nరవి \"రెడీ!\" అని నవ్వాడు.\n\nసీన్ 2: రాత్రి రోడ్డు మీద ఒక రోబో దాడి చేసింది. రవి పరిగెత్తి రోబోను గుద్దాడు. సీత దూకి రోబోను తన్నింది. రోబో పడిపోయింది.\n\nసీన్ 3: ఇంట్లో రవి కూర్చున్నాడు. సీత డాన్స్ చేసింది.",
    tg: "Udayam Ravi park lo nadusthunnadu. Sita Ravi ki cheyyi oopindi.\n\"Hi Ravi! Ready na?\" ani Sita andi.\n\"Ready!\" ani Ravi navvadu.\n\nScene 2: Raatri road meeda oka robot attack chesindi. Ravi parigetti robot ni guddadu. Sita dookindi, robot ni thannindi. Robot padipoyindi.\n\nScene 3: Intlo Ravi kurchunnadu. Sita dance chesindi.",
    hi: "सुबह रवि पार्क में चलता है। सीता रवि को हाथ हिलाती है।\nसीता ने कहा, \"हाय रवि! तैयार हो?\"\nरवि ने कहा, \"हाँ, चलो!\" रवि हँसता है।\n\nदृश्य 2: रात को सड़क पर एक रोबोट हमला करता है। रवि दौड़कर रोबोट को मुक्का मारता है। सीता कूदकर रोबोट को लात मारती है। रोबोट गिर जाता है।\n\nदृश्य 3: घर में रवि बैठता है। सीता नाचती है।" };
  function boxHTML() {
    return '<div id="mm125box" class="mm125box">' +
      '<p class="x-pill">🎬 Story → Animation</p>' +
      '<p class="x-note">Paste a story or a script (English, తెలుగు, Tenglish or हिन्दी) and tap one button: characters, places, props, actions, dialogue and camera shots are made for you and it plays scene by scene.</p>' +
      '<textarea id="mm125story" spellcheck="false" rows="7" aria-label="Story or script" placeholder="Ravi walks into the park. Sita waves. &quot;Hi Ravi!&quot; says Sita. At night a robot attacks the city road. Ravi runs and punches it…"></textarea>' +
      '<div class="x-row mm125row"><button class="x-btn x-btn--go mm125big" type="button" id="mm125build">🎬 Build Animation</button></div>' +
      '<div class="x-row mm125row"><button class="x-btn x-btn--small" type="button" id="mm125file">📄 Open story file</button>' +
      '<label class="x-lab mm125lab">Sample <select id="mm125sample" aria-label="Sample story"><option value="">—</option><option value="en">English</option><option value="te">తెలుగు</option><option value="tg">Tenglish</option><option value="hi">हिन्दी</option></select></label>' +
      '<button class="x-btn x-btn--small" type="button" id="mm125adv">🤖 Advanced: edit the plan</button></div>' +
      '<div class="mm125msg" id="mm125msg" role="status" aria-live="polite"></div>' +
      '<div id="mm125player" class="mm125player" hidden><p class="x-pill" id="mm125cur"></p>' +
      '<div class="x-row mm125row"><button class="x-btn x-btn--small" type="button" id="mm125prev" aria-label="Previous scene">⏮ Prev scene</button>' +
      '<button class="x-btn x-btn--go" type="button" id="mm125play" aria-pressed="false">▶ Play</button>' +
      '<button class="x-btn x-btn--small" type="button" id="mm125next" aria-label="Next scene">Next scene ⏭</button></div>' +
      '<ol class="mm125list" id="mm125list" aria-label="Scenes"></ol></div></div>';
  }
  function css125() {
    if ($("mm125css")) return;
    var s = document.createElement("style"); s.id = "mm125css";
    s.textContent = [
      ".mm125box{display:flex;flex-direction:column;gap:8px;border:1px solid rgba(255,214,10,.45);border-radius:16px;padding:10px;margin:0 0 12px;background:#17181d}",
      "#mm125story{width:100%;box-sizing:border-box;min-height:120px;font:14px/1.45 system-ui,sans-serif;border-radius:12px;padding:10px;resize:vertical}",
      ".mm125row{flex-wrap:wrap;gap:6px;align-items:center}.mm125big{flex:1 1 100%;font-size:17px !important;min-height:46px !important}",
      ".mm125lab select{min-height:30px}.mm125msg{min-height:18px;font-size:13px;color:#ffd60a}",
      ".mm125player{display:flex;flex-direction:column;gap:6px;border-top:1px dashed rgba(255,255,255,.18);padding-top:8px}.mm125player[hidden]{display:none}",
      ".mm125list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto}",
      ".mm125sc{width:100%;text-align:left;display:flex;flex-direction:column;gap:2px;border:0;border-radius:10px;padding:7px 10px;background:#2c2c2e;color:#fff;cursor:pointer;font:600 13px system-ui,sans-serif}",
      ".mm125sc span{font-weight:400;font-size:11.5px;color:#c7c7cc}.mm125sc.is-cur{background:#ffd60a;color:#000}.mm125sc.is-cur span{color:#333}",
      "#mm125back{margin-bottom:8px}",
      // ---- 2. one option each: older duplicates hidden (still in the page, so saved projects and old code keep working)
      "#pjnew,#drfsnew,.x-scsheet [data-pk=\"new\"],#drwrap,#tab-director,#home [data-go=\"tab-director\"],#dirbox [data-dk=\"offline\"],#dirbox [data-dk=\"file\"],#dirbox [data-dk=\"filego\"]," +
      "#scup,#scpaste,#scriptbox [data-gvm],#dirtakes,.x-scsheet [data-mmtk],#v2ace,#csplit,#cdup,#cdel,#crev,#cerev,#oerev,#cebox [data-ce=\"del\"],#oebox [data-oe=\"del\"],#rdydl2,#rdyop{display:none !important}",
      // ---- 3. the ✕ every popup gets
      ".mm125x{position:absolute;top:6px;right:6px;z-index:5;width:34px;height:34px;min-width:34px;min-height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#000;font:700 17px/34px system-ui,sans-serif;padding:0;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.45)}",
      ".mm125x:focus-visible{outline:3px solid #0a84ff}.mm125x--in{position:static;flex:none;margin-left:auto}",
      ".mm125rel{position:relative !important}.mm125pad{padding-right:46px !important}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function mountBox() {
    var ps = $("panel-script"); if (!ps || $("mm125box")) return !!ps;
    css125();
    ps.insertAdjacentHTML("afterbegin", boxHTML());
    var ta = $("mm125story"), D = window.MMDIR && window.MMDIR.state();
    try { ta.value = localStorage.getItem("mm-v125-story") || ""; } catch (e) {}
    ta.addEventListener("input", function () { try { localStorage.setItem("mm-v125-story", ta.value); } catch (e) {} });
    $("mm125build").addEventListener("click", function () { build(); });
    $("mm125sample").addEventListener("change", function (e) { var v = e.target.value; if (!v) return; ta.value = SAMPLES[v]; try { localStorage.setItem("mm-v125-story", ta.value); } catch (x) {} e.target.value = ""; msg("Sample story loaded · tap 🎬 Build Animation"); });
    $("mm125file").addEventListener("click", function () {
      var i = document.createElement("input"); i.type = "file"; i.accept = ".txt,.md,.markdown,.text,.docx,.pdf,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      i.onchange = function () {
        var f = i.files && i.files[0]; if (!f) return;
        if (!window.MMStory) { toast("Story reader not loaded"); return; }
        msg("📄 Reading " + f.name + "…");
        window.MMStory.read(f).then(function (r) { ta.value = r.text; try { localStorage.setItem("mm-v125-story", r.text); } catch (e) {} msg("📄 " + f.name + " · " + r.text.length + " characters · tap 🎬 Build Animation"); }, function (e) { msg("Couldn't read that file: " + ((e && e.message) || e)); });
      };
      i.click();
    });
    $("mm125adv").addEventListener("click", function () { var t = $("tab-director"); if (t) { t.click(); var p = $("panel-director"); if (p) try { p.scrollIntoView({ block: "start" }); } catch (e) {} } });
    $("mm125prev").addEventListener("click", function () { var c = curScene(), s = S(), L = st.scenes; if (c > 0 && s && L[c] && s.time - L[c].a < 1.2) c--; goScene(c, playing()); });
    $("mm125next").addEventListener("click", function () { goScene(curScene() + 1, playing()); });
    $("mm125play").addEventListener("click", function () { if (!st.scenes.length) return; setPlay(!playing()); drawList(); });
    $("mm125list").addEventListener("click", function (e) { var b = e.target.closest("[data-m125sc]"); if (b) goScene(+b.dataset.m125sc, true); });
    // the Script tab says what it is for
    var tb = $("tab-script"); if (tb && !/🎬/.test(tb.textContent)) tb.textContent = "🎬 Script";
    // a project opened later with a Director build: its scenes come back in the player
    setTimeout(function () { try { st.scenes = scenesNow(); drawList(); } catch (e) {} }, 1500);
    return true;
  }
  function mountBack() {
    var pd = $("panel-director"); if (!pd || $("mm125back")) return;
    var b = document.createElement("button"); b.className = "x-btn x-btn--small"; b.type = "button"; b.id = "mm125back"; b.textContent = "← Back to Script";
    b.addEventListener("click", showScript); pd.insertBefore(b, pd.firstChild);
  }

  /* ====================================================================================================================
     3. Every popup / panel / sheet / dialog / overlay: a visible ✕, Esc and Android Back close the top-most one
     ==================================================================================================================== */
  function vis(el) {
    if (!el || !el.isConnected || el.hidden) return false;
    var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return false;
    return el.getClientRects().length > 0;
  }
  function clickIt(el) { if (el) { el.click(); return true; } return false; }
  function backdrop(el) { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); }
  function findBtn(el, re) { var bs = el.querySelectorAll("button"); for (var i = 0; i < bs.length; i++) if (!bs[i].classList.contains("mm125x") && re.test(bs[i].textContent.trim()) && vis(bs[i])) return bs[i]; return null; }
  // v127.2 fix (owner 2026-12-26 "Edit lo stage poorthiga daagipothondi"): the app's own core boxes (video stage, timeline,
  // app frame) are never closed / hidden / removed as a "popup", whatever matched them
  var CORE = "#stage,#preview,#tlbox,#top,.x-sticky,.x-left,.x-right,#mmrail";
  function isCore(el) { try { return !!(el && el.matches && (el.matches(CORE) || el.querySelector("#stage,#preview,#tlbox"))); } catch (e) { return false; } }
  function genericClose(el) {
    if (isCore(el)) return;
    var b = findBtn(el, /^(✕\s*Close|Close|Cancel|Done|←|✕)$/i);
    if (b) { b.click(); return; }
    backdrop(el);
    if (vis(el)) { if (/^(mm|x-)/.test(el.id || el.className)) el.hidden = true; else el.remove(); }
  }
  function frameDoc() { var ov = $("studio3dov"), f = ov && ov.querySelector("iframe"); try { return f && f.contentWindow && f.contentWindow.document; } catch (e) { return null; } }
  // sel: the popup; box: where its ✕ goes (inside it); x: false = it already has a clear ✕; hist: it handles Back itself
  var OVERLAYS = [
    { name: "Your video is ready", sel: "#rdy", box: ".x-rdy__box,div", close: function () { clickIt($("rdyx")); }, hist: 1 },
    { name: "Drafts", sel: "#drfs", box: ".x-drfs__hd", inline: 1, close: function () { clickIt($("drfsx")); }, hist: 1 },
    { name: "New project", sel: "#npdlg", box: ".x-npd__box", close: function () { clickIt($("npno")); } },
    { name: "Mini Maker Pro (pay)", sel: "#mmpay", box: ":scope > div", close: function (el) { backdrop(el); } },
    { name: "Pro studio", sel: "#mmstudio", box: ".mm-st-top", inline: 1, close: function () { clickIt($("mmstback")); }, hist: 1 },
    { name: "Takes", sel: "#mmtakes", x: false, close: function (el) { if (!clickIt(el.querySelector('[data-tk="close"]'))) el.remove(); } },
    { name: "Video → Animation", sel: "#mmv2a", box: ".x-v2a__box", close: function () { clickIt($("v2ax")); } },
    { name: "Photo / video: what to do", sel: "#mmface", box: ".x-v2a__box", close: function (el) { if (!clickIt($("mmaskx"))) genericClose(el); } },
    { name: "Export: what to show", sel: "#v117ask", box: ".b", close: function (el) { clickIt(el.querySelector('[data-v117="cancel"]')); } },
    { name: "Layers on this row", sel: "#mmsub", x: false, close: function () { clickIt($("mmsubx")); } },
    { name: "Keyframe", sel: "#mmkpop", x: false, close: function (el) { clickIt(el.querySelector('[data-mk="close"]')); } },
    { name: "Move part", sel: "#mm7seg", x: false, close: function (el) { clickIt(el.querySelector('[data-s7="x"]')); } },
    { name: "Empty gap", sel: "#mmrgpop", small: 1, close: function () { try { window.MMR.clearRowGap(); } catch (e) {} var g = $("mmrgpop"); if (g) g.hidden = true; } },
    { name: "Low storage", sel: "#mmlow", x: false, close: function () { clickIt($("mmlowx")); } },
    { name: "Edit tools sheet", sel: "#tlsheet", box: ".x-sheethd", inline: 1, close: function () { clickIt($("tlshclose")); } },
    { name: "My Projects", sel: "#proj", close: function () { var b = document.querySelector('#home [data-go="projects"]'); if (b && !$("proj").hidden) b.click(); else $("proj").hidden = true; } },
    { name: "Pro tools", sel: "#mmpro", close: function () { var b = $("mmprobtn"); if (b && b.getAttribute("aria-pressed") === "true") b.click(); } },
    { name: "Full screen video", sel: "body.mm-vfull #stage", x: false, close: function () { try { window.HSvfull.exit(); } catch (e) {} }, hist: 1 },
    { name: "3D Studio", sel: "#studio3dov", x: false, close: function () {
      var d = frameDoc();
      if (d) {
        var m = d.querySelectorAll(".modal"); if (m.length) { var mb = m[m.length - 1].querySelector("button"); if (mb) { mb.click(); return; } m[m.length - 1].remove(); return; }
        var md = d.getElementById("mdrop"); if (md && md.classList.contains("on")) { md.classList.remove("on"); return; }
        if (clickIt(d.getElementById("bclose"))) return;
      }
      var ov = $("studio3dov"); if (ov) ov.style.display = "none"; document.documentElement.style.overflow = "";
    } },
    { name: "Script: paste / plan / models dialog", sel: ".x-scdlg", box: ".x-scdlg__box", close: function (el) { backdrop(el); if (el.isConnected && vis(el)) el.remove(); } },
    { name: "Script: what next sheet", sel: ".x-scsheet", box: ".x-scsheet__box", close: function (el) { if (!clickIt(el.querySelector('[data-pk="close"]'))) genericClose(el); } },
    { name: "Advanced director", sel: "#panel-director.is-on", box: null, inlineSel: "#mm125back", close: function () { showScript(); } }
  ];
  // any other popup the list does not know (role=dialog / a fixed full-screen layer): the same ✕ + Esc + Back
  var GENERIC = '[role="dialog"],[aria-modal="true"]';
  var seen = new Map(), seq = 0, ignorePop = 0;
  function entryFor(el) { for (var i = 0; i < OVERLAYS.length; i++) if (el.matches(OVERLAYS[i].sel)) return OVERLAYS[i]; return null; }
  function addX(el, ov) {
    if (ov && ov.x === false) return;
    if (el.querySelector(":scope .mm125x")) return;
    if (ov && ov.inlineSel) { var hb = document.querySelector(ov.inlineSel); if (hb && !hb.parentNode.querySelector(".mm125x")) { var xb0 = mk(el, ov); xb0.classList.add("mm125x--in"); xb0.style.display = "inline-block"; xb0.style.marginLeft = "8px"; xb0.style.verticalAlign = "middle"; hb.after(xb0); } return; }
    var box = null;
    if (ov && ov.box) { try { box = el.querySelector(ov.box); } catch (e) { box = null; } }
    if (!box) box = el.firstElementChild && getComputedStyle(el).position === "fixed" && el.children.length === 1 ? el.firstElementChild : el;
    var b = mk(el, ov);
    if (ov && ov.inline) { b.classList.add("mm125x--in"); box.appendChild(b); return; }
    if (ov && ov.small) { b.style.position = "static"; b.style.width = b.style.height = b.style.minWidth = b.style.minHeight = "24px"; b.style.lineHeight = "24px"; b.style.fontSize = "13px"; box.appendChild(b); return; }
    if (getComputedStyle(box).position === "static") box.classList.add("mm125rel");
    box.classList.add("mm125pad");
    box.insertBefore(b, box.firstChild);
  }
  function mk(el, ov) {
    var b = document.createElement("button"); b.type = "button"; b.className = "mm125x"; b.textContent = "✕";
    b.setAttribute("aria-label", "Close" + (ov ? " " + ov.name : "")); b.title = "Close";
    b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); closeOne(el); });
    return b;
  }
  function closeOne(el) {
    var ov = entryFor(el) || null;
    // v127.2: a record left from a popup that already closed another way (its selector no longer matches, e.g. the
    // full-screen video "body.mm-vfull #stage" after its own ✕) is dropped, never "closed" again: that removed #stage
    if (!ov && !el.matches(GENERIC)) { seen.delete(el); return; }
    try { if (ov) ov.close(el); else genericClose(el); } catch (e) { try { genericClose(el); } catch (e2) {} }
    setTimeout(scan, 0);
  }
  function candidates() {
    var L = [];
    OVERLAYS.forEach(function (ov) { Array.prototype.forEach.call(document.querySelectorAll(ov.sel), function (el) { if (L.indexOf(el) < 0) L.push(el); }); });
    Array.prototype.forEach.call(document.querySelectorAll(GENERIC), function (el) {
      if (L.indexOf(el) >= 0 || el.closest(".mm125ign")) return;
      var cs = getComputedStyle(el); if (cs.position !== "fixed" && cs.position !== "absolute") return;
      if (el.parentElement && el.parentElement.closest(GENERIC)) return; // a dialog inside a known one
      L.push(el);
    });
    return L;
  }
  var scanQ = false;
  function scan() {
    scanQ = false;
    var L = candidates(), open = [];
    L.forEach(function (el) {
      var ov = entryFor(el), on = vis(el);
      var rec = seen.get(el);
      if (on) {
        if (!rec) { rec = { t: ++seq, pushed: 0 }; seen.set(el, rec); if (!(ov && ov.hist)) { try { history.pushState({ mm125: rec.t }, ""); rec.pushed = rec.t; } catch (e) {} } }
        addX(el, ov); open.push(el);
      } else if (rec) {
        seen.delete(el);
        // closed some other way: take back the history step it added, so the next Back is not swallowed
        if (rec.pushed && history.state && history.state.mm125 === rec.pushed) { ignorePop++; try { history.back(); } catch (e) { ignorePop--; } }
      }
    });
    // v127.2: an element that no longer matches any popup selector (closed by its own code, e.g. full-screen video off)
    // is closed: forget it (it used to stay "open" for ever, so the next Back / Esc removed the video stage)
    seen.forEach(function (rec, el) { if (el.isConnected && L.indexOf(el) < 0) { seen.delete(el); if (rec.pushed && history.state && history.state.mm125 === rec.pushed) { ignorePop++; try { history.back(); } catch (e) { ignorePop--; } } } });
    seen.forEach(function (rec, el) { if (!el.isConnected) { seen.delete(el); if (rec.pushed && history.state && history.state.mm125 === rec.pushed) { ignorePop++; try { history.back(); } catch (e) { ignorePop--; } } } });
    return open;
  }
  function queue() { if (!scanQ) { scanQ = true; requestAnimationFrame(scan); } }
  function top() {
    var best = null, bt = -1;
    seen.forEach(function (rec, el) { if (vis(el) && rec.t > bt) { bt = rec.t; best = el; } });
    return best;
  }
  function openList() { var a = []; seen.forEach(function (rec, el) { if (vis(el)) a.push({ el: el, t: rec.t, name: (entryFor(el) || { name: el.id || el.className }).name }); }); a.sort(function (x, y) { return y.t - x.t; }); return a; }
  // Esc: only the top-most closes (the older per-popup Esc handlers closed every open one at once)
  window.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    scan(); var el = top(); if (!el) return;
    e.preventDefault(); e.stopImmediatePropagation(); closeOne(el);
  }, true);
  // Android Back (MainActivity: web.canGoBack → goBack) and the browser Back: the top-most one closes
  window.addEventListener("popstate", function (e) {
    if (ignorePop > 0) { ignorePop--; e.stopImmediatePropagation(); return; }
    scan();
    var el = top(); if (!el) return;
    var ov = entryFor(el);
    if (ov && ov.hist) return; // the Drafts / video ready / Pro studio / full screen code closes itself on Back
    var rec = seen.get(el); if (rec) rec.pushed = 0;
    e.stopImmediatePropagation(); closeOne(el);
    // still open (the 3D Studio closed only its own popup): one more Back closes the next layer
    setTimeout(function () { if (vis(el) && rec) { try { history.pushState({ mm125: ++seq }, ""); rec.pushed = seq; } catch (x) {} } }, 50);
  }, true);

  /* ====================================================================================================================
     4. ONE tool rail on the right (owner 2026-12-24: "kudi vaipu okate tool rail, 7 groups (Project, Add, Animate, Edit,
        Scene, Story, Export). Play, Undo, Redo eppudu kanipistayi. Options anni unnayi, okkokkati okka chotlo matrame.")
        The rail lives inside #top (so it turns with the app at 412x915). Play / Undo / Redo are the app's own buttons,
        moved into the rail. Every other control stays where it was in the page and is shown only while its group is on:
        one control, one group, no copies.
     ==================================================================================================================== */
  var GROUPS = [
    { k: "project", ic: "📁", t: "Project", sel: ["#home", "#proj"] },
    { k: "add", ic: "＋", t: "Add", sel: [".x-right > .x-row:not(#v3row):not(#tlsheet)", "#tab-people", "#tab-objects"] },
    { k: "animate", ic: "◆", t: "Animate", sel: ["#tlkey", "#tab-prompt", "#tab-draw", "#mmprobtn", "#mmpro"] },
    { k: "edit", ic: "✂", t: "Edit", sel: ["#zout", "#zoomv", "#zin", "#xsmany", "#tldel", "#tldup", "#tlsplit", "#tlrev", "#mmrbar", "#tab-edit", "#tab-colour"] },
    { k: "scene", ic: "🎥", t: "Scene", sel: ["#v3row", "#st3top", "#tab-studio3d", "#tab-music"] },
    { k: "story", ic: "🎬", t: "Story", sel: ["#tab-script", "#tab-director"] },
    { k: "export", ic: "📤", t: "Export", sel: ["#tab-export", "#appshare"] }];
  var rail = { cur: null };
  function grpOf(el) { var g = el && el.getAttribute && el.getAttribute("data-g125"); return g || null; }
  function tagAll() {
    GROUPS.forEach(function (g) { g.sel.forEach(function (s) { document.querySelectorAll(s).forEach(function (el) { if (el.getAttribute("data-g125") !== g.k) el.setAttribute("data-g125", g.k); }); }); });
  }
  function railCss() {
    if ($("mm125railcss")) return;
    var s = document.createElement("style"); s.id = "mm125railcss";
    s.textContent = [
      "#mmrail{display:none}",
      "body.x-land #mmrail{position:absolute;top:0;right:0;bottom:0;width:60px;z-index:30;display:flex;flex-direction:column;gap:3px;padding:6px 4px;box-sizing:border-box;background:#0b0b0d;border-left:1px solid #2c2c2e;overflow-y:auto;overflow-x:hidden;scrollbar-width:none}",
      "body.x-land #mmrail::-webkit-scrollbar{display:none}",
      "html body.x-land .x-app#top{padding-right:68px !important}",
      "#mmrail .mmr-g{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;width:52px;min-height:36px;height:36px;padding:0;border:0;border-radius:10px;background:#1c1c1e;color:#fff;font:600 9.5px/1.1 system-ui,sans-serif;cursor:pointer}",
      "#mmrail .mmr-g b{font-size:15px;line-height:17px;font-weight:400}",
      "#mmrail .mmr-g[aria-pressed=\"true\"]{background:#ffd60a;color:#000}",
      "#mmrail .mmr-g:focus-visible,#mmrail .mmr-a>*:focus-visible{outline:3px solid #0a84ff}",
      "#mmrail .mmr-a{flex:none;display:flex;flex-direction:column;gap:3px;padding-bottom:4px;margin-bottom:2px;border-bottom:1px solid #2c2c2e}",
      "html body #mmrail .mmr-a > #play,html body #mmrail .mmr-a > #tlundo,html body #mmrail .mmr-a > #tlredo{display:flex !important;visibility:visible !important;align-items:center;justify-content:center;width:52px !important;min-width:52px !important;height:32px !important;min-height:32px !important;margin:0 !important;padding:0 !important;border-radius:10px !important;font:700 11px/1 system-ui,sans-serif !important;position:static !important;opacity:1}",
      "html body #mmrail .mmr-a > #play{background:#30d158 !important;color:#000 !important;font-size:15px !important}",
      "html body #mmrail .mmr-a > #tlundo:disabled,html body #mmrail .mmr-a > #tlredo:disabled{opacity:.45}",
      "html body #top#top#top .mm125off,html body #top#top#top.x-app .mm125off.mm125off{display:none !important}",
      "html body.mm125nopanel #top#top#top .x-panels{display:none !important}",
      "#mm125rhint{display:none;margin:4px 0;font-size:13px;color:#c7c7cc}body.x-land #mm125rhint.is-on{display:block}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function mountRail() {
    var top = $("top"); if (!top) return false;
    railCss(); tagAll();
    var r = $("mmrail");
    if (!r) {
      r = document.createElement("nav"); r.id = "mmrail"; r.setAttribute("aria-label", "Tools");
      r.innerHTML = '<div class="mmr-a" id="mmrail-a"></div>' + GROUPS.map(function (g) {
        return '<button class="mmr-g" type="button" data-rail="' + g.k + '" aria-pressed="false" aria-label="' + g.t + '" title="' + g.t + '"><b>' + g.ic + '</b>' + g.t + '</button>';
      }).join("");
      top.appendChild(r);
      r.addEventListener("click", function (e) { var b = e.target.closest("[data-rail]"); if (b) setGroup(b.dataset.rail, true); });
      var tabs = document.querySelector(".x-tabs");
      if (tabs) new MutationObserver(function (ms) {
        ms.forEach(function (m) { if (m.attributeName === "aria-selected" && m.target.getAttribute("aria-selected") === "true") { var g = grpOf(m.target); if (g && g !== rail.cur) setGroup(g, false); } });
      }).observe(tabs, { attributes: true, subtree: true, attributeFilter: ["aria-selected"] });
      var hint = document.createElement("p"); hint.id = "mm125rhint"; hint.className = "x-note";
      var xr = document.querySelector(".x-right"); if (xr) xr.insertBefore(hint, xr.firstChild);
    } else if (r.parentNode !== top) top.appendChild(r);
    // Play / Undo / Redo: the app's own buttons, always on the rail (also on an empty project)
    var a = $("mmrail-a");
    ["play", "tlundo", "tlredo"].forEach(function (id) { var b = $(id); if (b && b.parentNode !== a) a.appendChild(b); });
    if (!rail.cur) { var g0 = null; try { g0 = localStorage.getItem("mm-v125-rail"); } catch (e) {} setGroup(GROUPS.some(function (g) { return g.k === g0; }) ? g0 : "add", false); }
    else apply();
    return true;
  }
  function apply() {
    tagAll();
    var cur = rail.cur;
    document.querySelectorAll("[data-g125]").forEach(function (el) { el.classList.toggle("mm125off", el.getAttribute("data-g125") !== cur); });
    document.querySelectorAll("#mmrail [data-rail]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.rail === cur ? "true" : "false"); });
    var tabIn = [].slice.call(document.querySelectorAll('.x-tabs [role="tab"][data-g125="' + cur + '"]')).filter(function (t) { return vis(t); });
    document.body.classList.toggle("mm125nopanel", !tabIn.length);
    var n = [].slice.call(document.querySelectorAll('[data-g125="' + cur + '"]')).filter(vis).length;
    var h = $("mm125rhint");
    if (h) { h.classList.toggle("is-on", !n); h.textContent = n ? "" : "Nothing here yet · add a scene, a character or a video first (＋ Add)."; }
    return tabIn;
  }
  function setGroup(k, user) {
    rail.cur = k; try { localStorage.setItem("mm-v125-rail", k); } catch (e) {}
    var tabIn = apply();
    if (user && tabIn.length) {
      var sel = document.querySelector('.x-tabs [role="tab"][aria-selected="true"]');
      if (!sel || grpOf(sel) !== k) tabIn[0].click();
    }
    if (user) { var xr = document.querySelector(".x-right"); if (xr) try { xr.scrollTop = 0; } catch (e) {} }
  }
  // v127.2 safety net: the video stage is always in the editor, above the timeline, in every rail group and orientation.
  // If anything takes it out of the page (or a rail group hides it), it is put back at the top of the left column.
  var stageRef = null;
  function keepStage() {
    var st = $("stage") || stageRef; if (!st) return false; stageRef = st;
    var sticky = document.querySelector(".x-sticky"); if (!sticky) return false;
    var parked = document.body.classList.contains("mm-studio"); // the Pro studio shows the stage in its own view
    var fixed = false;
    if (!st.isConnected || (!parked && st.parentNode !== sticky && !st.closest(".mm-st"))) { sticky.insertBefore(st, sticky.firstChild); fixed = true; }
    st.classList.remove("mm125off"); st.removeAttribute("data-g125"); if (st.hidden) { st.hidden = false; fixed = true; }
    if (fixed) { try { window.dispatchEvent(new Event("resize")); window.HS && window.HS.drawNow && window.HS.drawNow(); } catch (e) {} }
    return fixed;
  }
  function railInfo() {
    var groups = {};
    GROUPS.forEach(function (g) { groups[g.k] = [].slice.call(document.querySelectorAll('[data-g125="' + g.k + '"]')).map(function (el) { return el.id || (el.className || el.tagName); }); });
    return { cur: rail.cur, groups: groups, rail: [].slice.call(document.querySelectorAll("#mmrail [data-rail]")).map(function (b) { return b.dataset.rail; }) };
  }

  /* ====================================================================================================================
     boot
     ==================================================================================================================== */
  function boot() {
    css125(); mountBox(); mountBack(); mountRail();
    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style", "aria-pressed"] });
    setInterval(function () { mountBox(); mountBack(); mountRail(); queue(); keepStage(); }, 1500);
    window.addEventListener("popstate", function () { setTimeout(keepStage, 60); });
    // the 3D Studio frame: its popups get "✕ Close" and Esc there closes the top one
    setInterval(function () {
      var d = frameDoc(); if (!d || d.__mm125) return; d.__mm125 = 1;
      d.addEventListener("keydown", function (e) { if (e.key === "Escape") { var ov = $("studio3dov"); var m = d.querySelectorAll(".modal"); if (m.length || (d.getElementById("mdrop") || {}).className === "on") { e.preventDefault(); OVERLAYS.filter(function (o) { return o.sel === "#studio3dov"; })[0].close(); } } }, true);
    }, 2000);
    requestAnimationFrame(watch);
    scan();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  var REMOVED = [
    ["New project (My Projects panel, #pjnew)", "＋ New project at the top (#pjnew1)"],
    ["+ New project (Drafts screen, #drfsnew)", "＋ New project at the top (#pjnew1)"],
    ["🆕 New project (Script “What next” sheet)", "＋ New project at the top (#pjnew1)"],
    ["Drafts list inside My Projects (#drwrap)", "Drafts button → the Drafts screen"],
    ["🤖 Director tab (#tab-director) + Auto Director home chip", "Script tab → 🤖 Advanced: edit the plan (with ← Back to Script)"],
    ["Director: Offline plan", "Director: ✨ Make plan (uses the offline reader when no on-device AI)"],
    ["Director: 📄 Open story file + 🎬 Story file → 3D video", "Script tab: 📄 Open story file → 🎬 Build Animation"],
    ["Script: 📄 Upload script + 📋 Paste full script", "Script tab: the Story → Animation paste box / 📄 Open story file"],
    ["Script: 🔇 Mute all voices", "Music tab: 🔇 Mute all voices (#vmuteall)"],
    ["🎬 Takes in the Director plan (#dirtakes) and in the Script “What next” sheet", "Script tab: 🎬 Takes · pick & render (#mmtkopen)"],
    ["🎞 Video → Animation (all people) in the character tools (#v2ace)", "🎞 Video → Animation at the top (#v2aadd)"],
    ["Clip tools Split / Duplicate / Delete / Reverse (#csplit #cdup #cdel #crev)", "Timeline toolbar Split / Duplicate / Delete / Reverse"],
    ["Character / object tools Delete + Reverse (data-ce=del, data-oe=del, #cerev, #oerev)", "Timeline toolbar Delete / Reverse"],
    ["Video ready: Download (alt) + Open in new tab", "Video ready: Download (the Android app saves it to Downloads/MiniMaker), Share / Save to gallery, Save in app"]];
  window.MM125 = { VERSION: VERSION, keepStage: keepStage, norm: norm, langOf: langOf, devTranslit: devTranslit, hindiNames: hindiNames, stage: stage, cleanCast: cleanCast, GROUPS: GROUPS, setGroup: setGroup, rail: railInfo, mountRail: mountRail, build: build, scenes: function () { return st.scenes.slice(); },
    goScene: goScene, curScene: curScene, refresh: function () { st.scenes = scenesNow(); drawList(); return st.scenes.length; }, SAMPLES: SAMPLES, REMOVED: REMOVED,
    OVERLAYS: OVERLAYS.map(function (o) { return o.name + " (" + o.sel + ")"; }), scan: scan, top: top, open: openList, closeTop: function () { var el = top(); if (el) closeOne(el); return !!el; }, state: function () { return st; } };
})();
