/* Mini Maker v51 · Script → Storyboard → Animation
   The user writes a script (scenes + "Name: line"). We read every scene and every line, suggest
   looks (place + sky, shown as small pictures with the characters), clothes, shots, actions and
   props. The user picks, then Build makes the whole animation: scenes, characters, dialogue in a
   title box with the character's name, shots per line and props. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function H() { return window.HS; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- vocab ---------- */
  var PLACES = [["park", "Park"], ["road", "City road"], ["home", "Home"], ["office", "Office"], ["kitchen", "Kitchen"], ["bedroom", "Bedroom"], ["village", "Village"], ["forest", "Forest"], ["studio", "Studio"]];
  var SKIES = [["sky", "Day"], ["sunset", "Evening"], ["night", "Night"], ["white", "White"], ["black", "Black"], ["green", "Green screen"]];
  var ENV = { park: "park", road: "road", home: "room", office: "room", kitchen: "room", bedroom: "room", village: "park", forest: "park", studio: "studio" };
  var BACK2D = { road: "pcity", home: "living", office: "living", kitchen: "kitchen", bedroom: "bedroom", village: "pvil", forest: "pjung" };
  var ALT = { park: "road", road: "park", home: "office", office: "home", kitchen: "home", bedroom: "home", village: "forest", forest: "park", studio: "home" };
  var PROPS = { park: ["bench", "ntree", "nflow", "sparrow", "nbush"], road: ["car", "auto", "bike", "bus"], home: ["plant", "clock", "tv", "sofa", "lamp"], office: ["table", "chair", "clock", "plant", "tube"],
    kitchen: ["stove", "fridge", "counter"], bedroom: ["bed", "lamp", "clock"], village: ["ncoco", "nbanyan", "ntree", "duck"], forest: ["npine", "ntree", "peacock", "nrock"], studio: [] };
  var PLACE_KW = [
    ["kitchen", /kitchen|vantagadi|vanta gadi|వంటగది|వంటింట/i], ["bedroom", /bed ?room|padaka|పడక/i], ["office", /office|aafice|company|cabin|ఆఫీస్|ఆఫీసు/i],
    ["home", /home|house|illu|intlo|inti|room|hall|ఇల్లు|ఇంట్లో|ఇంటి|school|class|hospital|station/i], ["park", /park|garden|thota|తోట|పార్క్/i],
    ["road", /road|street|city|town|market|bazaar|bus ?stop|rodd|రోడ్|వీధి|సిటీ/i], ["village", /village|palle|palleturu|ooru|గ్రామ|పల్లె|ఊరు/i],
    ["forest", /forest|jungle|adavi|అడవి/i], ["studio", /studio|stage|స్టూడియో/i]];
  var SKY_KW = [["night", /night|raatri|ratri|రాత్రి|midnight/i], ["sunset", /evening|sunset|saayantram|sayantram|సాయంత్రం|dusk/i], ["sky", /morning|day|udayam|podduna|పొద్దున|ఉదయం|afternoon|madhyahnam/i]];
  var PROP_KW = [["car", /\bcar\b|కారు/i], ["bike", /bike|scooter|బైక్/i], ["bus", /\bbus\b|బస్/i], ["auto", /\bauto\b|ఆటో/i], ["train", /train|రైలు/i], ["plane", /plane|flight|విమాన/i], ["boat", /boat|పడవ/i],
    ["tv", /\btv\b|television|టీవీ/i], ["fridge", /fridge|ఫ్రిజ్/i], ["door", /door|thalupu|తలుపు/i], ["clock", /clock|time|gadiyaram|గడియారం/i], ["ntree", /tree|chettu|చెట్టు/i], ["nflow", /flower|puvvu|పువ్వు/i],
    ["crow", /crow|kaaki|కాకి/i], ["peacock", /peacock|nemali|నెమలి/i], ["duck", /duck|బాతు/i], ["bed", /\bbed\b|mancham|మంచం/i], ["table", /table|బల్ల/i], ["chair", /chair|kurchi|కుర్చీ/i]];
  var ACTS = [["", "Talk"], ["Hi", "Hi"], ["Wave", "Wave"], ["Point", "Point"], ["Think", "Think"], ["Nod", "Nod (yes)"], ["Shake head", "Shake head (no)"], ["Laugh", "Laugh"], ["Cry", "Cry"], ["Angry stomp", "Angry"],
    ["Surprised", "Surprised"], ["Scared", "Scared"], ["Shy", "Shy"], ["Clap", "Clap"], ["Celebrate", "Celebrate"], ["Phone call", "Phone call"], ["Walk", "Walk"], ["Dance", "Dance"], ["Sit", "Sit"]];
  var ACT_KW = [["Phone call", /phone|call|హలో.*ఫోన్|ఫోన్/i], ["Laugh", /ha ?ha|haha|lol|navv|నవ్వు|హహ/i], ["Cry", /cry|sad|edupu|edust|ఏడు|బాధ|sorry/i], ["Angry stomp", /angry|kopam|కోపం|shut up|enduku late|stupid|idiot/i],
    ["Scared", /scared|bhayam|భయం|help|kapadandi|కాపాడ/i], ["Surprised", /wow|arey|are\b|oh my|what!|enti!|nijama|నిజమా|అరె/i], ["Celebrate", /yay|super|hurray|won|gelich|గెలి|congrats/i],
    ["Dance", /dance|dans|డాన్స్/i], ["Clap", /clap|chappatlu|చప్పట్లు/i], ["Hi", /^\s*(hi|hello|hey|namaste|namaskaram|నమస్తే|హాయ్|హలో)\b/i], ["Wave", /bye|vellosta|velta|వెళ్తా|టాటా|tata\b/i],
    ["Shake head", /^\s*(no|ledu|kaadu|vaddu|లేదు|కాదు|వద్దు)\b/i], ["Nod", /^\s*(yes|avunu|ok|sare|సరే|అవును)\b/i], ["Think", /hmm|alochana|ఆలోచ|maybe|emo/i], ["Point", /look|chudu|choodu|అక్కడ|అదిగో|there/i], ["Walk", /walk|nadu|నడు/i]];
  var SHOTS = [["wide", "Wide"], ["full", "Full"], ["mid", "Mid"], ["close", "Close-up"], ["xclose", "Extreme close"]];
  var CLOTHES = [["casual", "Casual"], ["shirt", "Formal shirt"], ["kurta", "Kurta"], ["saree", "Saree"], ["dress", "Dress"], ["military", "Military 🔒"], ["police", "Police 🔒"], ["doctor", "Doctor 🔒"], ["chef", "Chef 🔒"], ["suit", "Suit 🔒"]];
  var OF2D = { military: ["#5b6b35", "#5b6b35"], police: ["#c2a46e", "#c2a46e"], doctor: ["#f5f7f8", "#5c8fc7"], chef: ["#fafafa", "#222222"], suit: ["#1f2937", "#1f2937"] };
  var TYPES = [["man", "Man"], ["woman", "Woman"], ["boy", "Boy"], ["girl", "Girl"], ["oldman", "Old man"], ["oldwoman", "Old woman"], ["baby", "Baby"]];
  var SKIN = ["#e8b98f", "#c68a5e", "#8d5a3b", "#f6d7c3", "#5a3825"], TOPS = ["#1e88e5", "#e53935", "#43a047", "#8e24aa", "#fdd835", "#fb8c00", "#00897b"], BOTS = ["#263238", "#3e2723", "#1a237e", "#424242", "#5d4037"];
  var NAMECOL = ["#ffb300", "#4fc3f7", "#f06292", "#81c784", "#ba68c8", "#ff8a65", "#4db6ac"];

  function guessType(n) {
    var s = n.toLowerCase();
    if (/thatha|tata\b|taata|grandpa|grand ?father|old ?man|తాత/.test(s)) return "oldman";
    if (/ammamma|nanamma|bamma|avva|grandma|grand ?mother|old ?woman|అమ్మమ్మ|నానమ్మ|బామ్మ/.test(s)) return "oldwoman";
    if (/baby|బేబీ|paapa\b/.test(s)) return "baby";
    if (/\bgirl\b|chinni|paapa|అమ్మాయి|పాప/.test(s)) return "girl";
    if (/\bboy\b|bujji|kid|abbayi|అబ్బాయి|బాబు/.test(s)) return "boy";
    if (/amma|mother|\bmom\b|mummy|akka|chelli|wife|lady|madam|aunty|teacher|queen|అమ్మ|అక్క|చెల్లి|భార్య|మేడం|ఆంటీ/.test(s)) return "woman";
    if (/nanna|father|\bdad\b|daddy|anna|thammudu|husband|uncle|mama\b|sir|boss|king|police|doctor|soldier|నాన్న|అన్న|తమ్ముడు|మామ/.test(s)) return "man";
    var F = /^(sita|seetha|gita|geetha|priya|lakshmi|radha|anjali|kavya|divya|sneha|pooja|swathi|swati|anu|meena|rani|latha|padma|sravani|keerthi|deepika|bhavya|harika|mounika|navya|ramya|sindhu|uma|vani|jyothi|rekha|sowmya|lalitha|parvathi|durga|ganga|savitri|janaki|nisha|riya|tara|maya|asha)/;
    if (F.test(s)) return "woman";
    var M = /^(ravi|raju|ramu|ram|rama|krishna|shiva|siva|arjun|vikas|sai|babu|suresh|ramesh|mahesh|ganesh|kiran|venkat|surya|aditya|chaitanya|vishnu|raja|nani|chinna|pandu|satish|srinu|seenu|prasad|naresh|rajesh|rahul|rohit|ajay|vijay)/;
    if (M.test(s)) return "man";
    return /[ai]$/.test(s) && !/(sh|ai)$/.test(s) ? "woman" : "man";
  }
  function guessClothes(n, type) {
    var s = n.toLowerCase();
    if (/police|inspector|constable|\bsi\b|cop|పోలీస్/.test(s)) return "police";
    if (/doctor|\bdr\b|nurse|డాక్టర్/.test(s)) return "doctor";
    if (/chef|cook|vanta|వంట/.test(s)) return "chef";
    if (/soldier|army|jawan|military|captain|major|commander|sainik|సైనిక|జవాన్/.test(s)) return "military";
    if (/boss|manager|ceo|lawyer|sir|minister|బాస్/.test(s)) return "suit";
    if (type === "oldwoman" || /amma|mother|అమ్మ/.test(s)) return "saree";
    if (type === "oldman") return "kurta";
    if (type === "girl") return "dress";
    if (type === "woman") return "kurta";
    return "casual";
  }
  function guessEmo(t) {
    t = String(t).toLowerCase();
    if (/haha|hehe|lol|navvu/.test(t)) return "Laughing";
    if (/sorry|sad|badha|miss you|cry|edupu/.test(t)) return "Sad";
    if (/angry|kopam|shut up|get out|stop it/.test(t)) return "Angry";
    if (/wow|what\?!|really\?|nijama|ayyo|oh my/.test(t)) return "Surprised";
    if (/help|bhayam|scared|ghost|dayyam/.test(t)) return "Scared";
    if (/super|happy|great|yay|thank|congrat|bagundi|hi\b|hello/.test(t)) return "Happy";
    return "Normal";
  }
  function guessAct(text) { for (var i = 0; i < ACT_KW.length; i++) if (ACT_KW[i][1].test(text)) return ACT_KW[i][0]; return ""; }
  function guessShot(text, i, n) {
    if (/cry|angry|kopam|scared|bhayam|ఏడు|కోపం|భయం|love|prema|ప్రేమ|shock/i.test(text)) return "close";
    if (i === 0) return "full";
    if (/!/.test(text)) return "mid";
    if (/\?|ela|enti|endi|ఏంటి|ఎలా/.test(text)) return "mid";
    return i % 2 ? "mid" : "full";
  }
  function first(kws, txt, def) { for (var i = 0; i < kws.length; i++) if (kws[i][1].test(txt)) return kws[i][0]; return def; }

  /* ---------- state ---------- */
  var ST = { text: "", cast: [], scenes: [], mode3d: true, style: "box", voice: true, lang: "en" };
  var EMOS = ["Normal", "Happy", "Sad", "Angry", "Surprised", "Crying", "Laughing", "Scared", "Shy"];
  var IAUD = new Map(); // script line -> recorded / uploaded voice (this session)
  try { var sv = JSON.parse(localStorage.getItem("mm-script") || "null"); if (sv && typeof sv === "object") ST = Object.assign(ST, sv); } catch (e) {}
  function save() { try { localStorage.setItem("mm-script", JSON.stringify(ST)); } catch (e) {} }
  function castOf(name) { var k = name.toLowerCase(); for (var i = 0; i < ST.cast.length; i++) if (ST.cast[i].name.toLowerCase() === k) return ST.cast[i]; return null; }

  var SAMPLE = "SCENE 1: Park, morning\nRavi: Hi Sita! Ela unnav?\nSita: Bagunna Ravi. Nuvvu ela unnav?\nRavi: Super! Repu naa birthday party ki raa.\nSita: Wow! Tappakunda vasta!\n(Ravi waves)\n\nSCENE 2: Office, night\nBoss: Ravi! Enduku inta late?\nRavi: Sorry sir, traffic ekkuva undi.\nBoss: Hmm... repu time ki raa.\n\nSCENE 3: Road, evening\nSoldier: Andaru jagratta ga undandi!\nRavi: Ok sir, thank you!";

  /* ---------- parse ---------- */
  function parse(text) {
    var lines = String(text || "").split(/\r?\n/), scenes = [], sc = null, oldCast = ST.cast, cast = [];
    function newScene(head) {
      var t = head || "";
      sc = { head: t.trim() || "Scene " + (scenes.length + 1), items: [], note: t };
      scenes.push(sc);
    }
    function addCast(n) {
      var k = n.toLowerCase(); for (var i = 0; i < cast.length; i++) if (cast[i].name.toLowerCase() === k) return cast[i];
      var old = null; oldCast.forEach(function (c) { if (c.name.toLowerCase() === k) old = c; });
      var ty = old ? old.type : guessType(n), c = old || { name: n, type: ty, clothes: guessClothes(n, ty), skin: SKIN[cast.length % SKIN.length], col: TOPS[cast.length % TOPS.length], bot: BOTS[cast.length % BOTS.length] };
      cast.push(c); return c;
    }
    lines.forEach(function (raw) {
      var L = raw.trim(); if (!L) return;
      var m = L.match(/^(?:scene|seen|sc|సీన్|దృశ్యం)\s*\d*\s*[:.\-–)]?\s*(.*)$/i);
      if (m) { newScene(m[1]); return; }
      if (!sc) newScene("");
      var a = L.match(/^[(\[](.*)[)\]]$/);
      if (a) { sc.items.push({ kind: "action", text: a[1].trim() }); sc.note += " " + a[1]; return; }
      var d = L.match(/^([^:：]{1,28}?)\s*[:：]\s*(.+)$/);
      if (d && !/^https?$/i.test(d[1])) {
        var nm = d[1].trim().replace(/\s+/g, " "); nm = nm.charAt(0).toUpperCase() + nm.slice(1);
        addCast(nm); sc.items.push({ kind: "line", who: nm, text: d[2].trim() }); sc.note += " " + d[2]; return;
      }
      sc.items.push({ kind: "action", text: L }); sc.note += " " + L;
    });
    // suggestions per scene and per line
    scenes.forEach(function (s, si) {
      var place = first(PLACE_KW, s.head, null) || first(PLACE_KW, s.note, "park"), sky = first(SKY_KW, s.head, null) || first(SKY_KW, s.note, "sky");
      if ((place === "home" || place === "office" || place === "kitchen" || place === "bedroom") && sky === "sky") sky = "white";
      var nxt = { sky: "sunset", sunset: "night", night: "sky", white: "night", black: "sky", green: "sky" };
      s.looks = [{ place: place, sky: sky }, { place: place, sky: nxt[sky] }, { place: ALT[place] || "home", sky: sky }];
      s.pick = 0; s.place = place; s.sky = sky;
      var who = []; s.items.forEach(function (it) { if (it.kind === "line" && who.indexOf(it.who) < 0) who.push(it.who); });
      s.items.forEach(function (it) { if (it.kind === "action") { cast.forEach(function (c) { if (it.text.toLowerCase().indexOf(c.name.toLowerCase()) >= 0) { it.who = c.name; if (who.indexOf(c.name) < 0) who.push(c.name); } }); it.act = guessAct(it.text) || "Wave"; } });
      s.who = who; s.wear = {}; who.forEach(function (n) { var c = addCast(n); s.wear[n] = c.clothes; });
      var li = 0; s.items.forEach(function (it) { if (it.kind === "line") { it.act = guessAct(it.text); it.emo = guessEmo(it.text); it.shot = guessShot(it.text, li, s.items.length); li++; } });
      var keys = (window.HSobjDefs || {}), sug = [];
      PROP_KW.forEach(function (p) { if (p[1].test(s.note) && keys[p[0]] && sug.indexOf(p[0]) < 0) sug.push(p[0]); });
      var kw = sug.length;
      (PROPS[place] || []).forEach(function (p) { if (keys[p] && sug.indexOf(p) < 0) sug.push(p); });
      s.props = sug.slice(0, 6); s.on = {}; s.props.forEach(function (p, i) { s.on[p] = i < kw + 2; });
    });
    return { scenes: scenes, cast: cast };
  }

  /* ---------- character look ---------- */
  function outfitO(c, clothes) {
    var ty = c.type, o = { type: ty, skin: c.skin, hair: "short", hairCol: "#1b1b1b", top: "tshirt", bottom: "pants", shoes: "sneakers", topCol: c.col, botCol: c.bot, shapePreset: "normal", shape: {}, outfit: "",
      beard: false, mustache: false, glasses: false, bindi: false, cap: false, watch: false, bag: false };
    if (ty === "woman") { o.hair = "long"; o.bindi = true; }
    if (ty === "girl") o.hair = "ponytail";
    if (ty === "baby") o.hair = "bald";
    if (ty === "oldman") { o.hair = "short"; o.hairCol = "#9e9e9e"; o.mustache = true; }
    if (ty === "oldwoman") { o.hair = "long"; o.hairCol = "#9e9e9e"; o.bindi = true; }
    var k = clothes || c.clothes || "casual";
    if (k === "shirt") { o.top = "shirt"; o.shoes = "formal"; o.topCol = "#e3f2fd"; o.botCol = "#263238"; }
    else if (k === "kurta") { o.top = "kurta"; o.bottom = ty === "oldman" ? "dhoti" : "pants"; o.shoes = "sandals"; if (ty === "oldman") o.botCol = "#fafafa"; }
    else if (k === "saree") { o.top = ty === "man" || ty === "boy" || ty === "oldman" ? "kurta" : "saree"; o.shoes = "sandals"; }
    else if (k === "dress") { o.top = ty === "man" || ty === "boy" || ty === "oldman" ? "shirt" : "dress"; o.shoes = "sandals"; }
    else if (OF2D[k]) { o.outfit = k; o.top = "shirt"; o.bottom = "pants"; o.shoes = "formal"; o.topCol = OF2D[k][0]; o.botCol = OF2D[k][1]; }
    return o;
  }
  function spots(n) { return n <= 1 ? [0.5] : n === 2 ? [0.32, 0.68] : n === 3 ? [0.2, 0.5, 0.8] : Array.apply(null, Array(n)).map(function (_, i) { return 0.12 + i * 0.76 / (n - 1); }); }
  function faceAt(x) { return x < 0.42 ? "tqr" : x > 0.58 ? "tql" : "front"; }

  /* ---------- thumbnails: the scene's look with its characters ---------- */
  var TN = 0;
  function thumb(cv, s, look) {
    var x = cv.getContext("2d"), W = cv.width, Hh = cv.height, m = window.HS3D && window.HS3D.ready() && window.HS3D.mod && window.HS3D.mod();
    var SK = { sky: ["#6fb6ff", "#cfe9ff"], sunset: ["#ff7e5f", "#feb47b"], night: ["#0b1d3a", "#26406b"], white: ["#ffffff", "#e9e9e9"], black: ["#000", "#222"], green: ["#00b140", "#00b140"] }[look.sky] || ["#6fb6ff", "#cfe9ff"];
    var g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, SK[0]); g.addColorStop(1, SK[1]); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
    var clip = { kind: "blank", bg: look.sky, env: ENV[look.place], op: 1 }, pos = spots(s.who.length);
    if (m) {
      try {
        m.bg(x, W, Hh, 0, clip); m.set(x, W, Hh, 0, clip);
        var tt = 7000 + (++TN) * 0.731, keep = window.chars;
        window.chars = s.who.map(function (n, i) { var c = castOf(n) || { name: n, type: "man", skin: SKIN[0], col: TOPS[0], bot: BOTS[0] }; return { name: n, o: outfitO(c, s.wear[n]), a: tt - 0.5, b: tt + 0.5, x: pos[i], y: 0.95, sz: 100, act: "Idle", acts: [], face: faceAt(pos[i]), shot: "wide", op: 1 }; });
        try { m.chars(x, W, Hh, tt); } finally { window.chars = keep; }
      } catch (e) { if (window.console) console.error(e); }
    } else {
      x.fillStyle = "rgba(0,0,0,0.35)"; x.fillRect(0, Hh * 0.72, W, Hh * 0.28);
      pos.forEach(function (p) { x.fillStyle = "#333"; x.beginPath(); x.arc(W * p, Hh * 0.42, Hh * 0.08, 0, 7); x.fill(); x.fillRect(W * p - Hh * 0.06, Hh * 0.5, Hh * 0.12, Hh * 0.32); });
    }
    x.fillStyle = "rgba(0,0,0,0.55)"; x.fillRect(0, 0, W, 18); x.fillStyle = "#fff"; x.font = "600 12px system-ui"; x.textBaseline = "middle";
    x.fillText(lab(PLACES, look.place) + " · " + lab(SKIES, look.sky), 6, 9);
  }
  function lab(list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return v; }
  function opts(list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  function propName(k) { var b = document.querySelector('#panel-objects [data-ob="' + k + '"]'); return b ? b.textContent.trim() : k; }

  /* ---------- UI ---------- */
  var root = $("scriptbox");
  function view() {
    var h = '<p class="x-pill">Write your script · one scene per "SCENE:" line, dialogue as Name: line, actions in (brackets)</p>' +
      '<textarea id="sctext" spellcheck="false" style="min-height:170px" placeholder="SCENE 1: Park, morning\nRavi: Hi Sita! Ela unnav?\nSita: Bagunna!\n(Ravi waves)">' + esc(ST.text) + "</textarea>" +
      '<div class="x-row" style="flex-wrap:wrap"><button class="x-btn x-btn--go" type="button" id="scmake">🎬 Make storyboard</button><button class="x-btn x-btn--small" type="button" id="scsample">Sample script</button><button class="x-btn x-btn--small" type="button" id="scvall">🔊 Voice all dialogue</button></div>';
    if (ST.scenes.length) {
      h += '<div class="x-scbar"><p class="x-pill">Build in</p><div class="x-row"><button class="x-btn x-btn--small" type="button" data-scm="3d" aria-pressed="' + !!ST.mode3d + '">3D</button><button class="x-btn x-btn--small" type="button" data-scm="2d" aria-pressed="' + !ST.mode3d + '">2D</button>' +
        '<span style="width:12px"></span><p class="x-pill">Dialogue</p><button class="x-btn x-btn--small" type="button" data-scs="box" aria-pressed="' + (ST.style === "box") + '">Name title box</button><button class="x-btn x-btn--small" type="button" data-scs="bub" aria-pressed="' + (ST.style === "bub") + '">Bubbles</button></div>' +
        '<div class="x-row" style="margin-top:8px;flex-wrap:wrap"><p class="x-pill">AI voice</p><button class="x-btn x-btn--small" type="button" data-scv="1" aria-pressed="' + (ST.voice !== false) + '">🔊 On</button><button class="x-btn x-btn--small" type="button" data-scv="0" aria-pressed="' + (ST.voice === false) + '">Off</button>' +
        '<label class="x-lab">Language <select id="sclang">' + (window.MMTTS ? window.MMTTS.langs() : [["en", "English"]]).map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === (ST.lang || "en") ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label></div>" +
        '<p class="x-pill" style="margin-top:6px">Lines you record 🎤 or upload 📁 use your own voice; the rest get the AI voice</p></div>';
      h += '<p class="x-pill" style="margin-top:12px">Characters</p><div class="x-sccast">' + ST.cast.map(function (c, i) {
        return '<div class="x-sccard"><b style="color:' + NAMECOL[i % NAMECOL.length] + '">' + esc(c.name) + '</b><label class="x-lab">Type <select data-cty="' + i + '">' + opts(TYPES, c.type) + '</select></label><label class="x-lab">Clothes <select data-ccl="' + i + '">' + opts(CLOTHES, c.clothes) + "</select></label></div>";
      }).join("") + "</div>";
      ST.scenes.forEach(function (s, si) {
        h += '<div class="x-scscene"><p class="x-scth">Scene ' + (si + 1) + " · " + esc(s.head) + "</p>";
        h += '<p class="x-pill">Suggested looks · tap to pick</p><div class="x-sclooks">' + s.looks.map(function (l, li) { return '<button type="button" class="x-sclook" data-look="' + si + "," + li + '" aria-pressed="' + (s.place === l.place && s.sky === l.sky) + '"><canvas width="240" height="135" data-th="' + si + "," + li + '"></canvas></button>'; }).join("") +
          '<button class="x-btn x-btn--small" type="button" data-more="' + si + '">More looks</button></div>';
        h += '<div class="x-row" style="flex-wrap:wrap"><label class="x-lab">Place <select data-spl="' + si + '">' + opts(PLACES, s.place) + '</select></label><label class="x-lab">Sky / colour <select data-ssk="' + si + '">' + opts(SKIES, s.sky) + "</select></label></div>";
        if (s.who.length) h += '<p class="x-pill">Clothes in this scene</p><div class="x-row" style="flex-wrap:wrap">' + s.who.map(function (n) { return '<label class="x-lab">' + esc(n) + ' <select data-swr="' + si + "|" + esc(n) + '">' + opts(CLOTHES, s.wear[n]) + "</select></label>"; }).join("") + "</div>";
        if (s.props.length) h += '<p class="x-pill">Props suggested</p><div class="x-row" style="flex-wrap:wrap">' + s.props.map(function (p) { return '<button class="x-btn x-btn--small" type="button" data-prop="' + si + "|" + p + '" aria-pressed="' + !!s.on[p] + '">' + esc(propName(p)) + "</button>"; }).join("") + "</div>";
        h += '<p class="x-pill">Storyboard · every line</p><ol class="x-sclines">' + s.items.map(function (it, ii) {
          var who = it.who ? '<b style="color:' + NAMECOL[Math.max(0, ST.cast.indexOf(castOf(it.who))) % NAMECOL.length] + '">' + esc(it.who) + "</b> " : "";
          var k = si + "," + ii;
          if (it.kind === "line") {
            var au = IAUD.get(it), rec = recK === k;
            return '<li class="x-sccardl"><div class="x-scgrid">' +
              '<label class="x-lab x-sccell">Character<select data-iwho="' + k + '">' + ST.cast.map(function (c) { return '<option' + (c.name === it.who ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select></label>" +
              '<label class="x-lab x-sccell">Expression<select data-iem="' + k + '">' + EMOS.map(function (e) { return "<option" + (e === (it.emo || "Normal") ? " selected" : "") + ">" + e + "</option>"; }).join("") + "</select></label>" +
              '<label class="x-lab x-sccell x-scwide">Dialogue<textarea data-itx="' + k + '" rows="2">' + esc(it.text) + "</textarea></label>" +
              '<label class="x-lab x-sccell">Shot<select data-ish="' + k + '">' + opts(SHOTS, it.shot) + "</select></label>" +
              '<label class="x-lab x-sccell">Action<select data-iac="' + k + '">' + opts(ACTS, it.act) + "</select></label></div>" +
              '<div class="x-row" style="flex-wrap:wrap;margin-top:6px;gap:6px"><p class="x-pill">Voice: ' + (au ? "your voice ✓" : ST.voice !== false ? "AI" : "none") + "</p>" +
              '<button class="x-btn x-btn--small" type="button" data-irec="' + k + '" aria-pressed="' + rec + '">' + (rec ? "■ Stop" : "🎤 Record") + "</button>" +
              '<button class="x-btn x-btn--small" type="button" data-iup="' + k + '">📁 Upload</button>' +
              '<button class="x-btn x-btn--small" type="button" data-iplay="' + k + '" aria-label="Play voice">▶</button>' +
              (au ? '<button class="x-btn x-btn--small" type="button" data-ixa="' + k + '">Remove my voice</button>' : "") +
              '<button class="x-btn x-btn--small" type="button" data-idel="' + k + '" aria-label="Delete line">🗑</button></div></li>';
          }
          return '<li><div class="x-scline x-scact">' + who + "(" + esc(it.text) + ")</div>" + (it.who ? '<div class="x-row" style="margin-top:4px"><label class="x-lab">Action <select data-iac="' + si + "," + ii + '">' + opts(ACTS.slice(1), it.act) + "</select></label></div>" : "") + "</li>";
        }).join("") + '</ol><button class="x-btn x-btn--small" type="button" data-iadd="' + si + '">＋ Add line</button></div>';
      });
      h += '<div class="x-row"><button class="x-btn x-btn--go" type="button" id="scbuild">▶ Build animation</button></div>';
    }
    root.innerHTML = h;
    drawThumbs();
  }
  var thQ = [];
  function drawThumbs() {
    thQ = Array.prototype.slice.call(root.querySelectorAll("canvas[data-th]"));
    var need3 = ST.mode3d && window.HS3D;
    function run() {
      var cv = thQ.shift(); if (!cv) { try { var m = window.HS3D && window.HS3D.mod && window.HS3D.mod(); if (m) m.invalidate(); H().drawNow(); } catch (e) {} return; }
      var p = cv.getAttribute("data-th").split(","), s = ST.scenes[+p[0]]; if (s) thumb(cv, s, s.looks[+p[1]]);
      setTimeout(run, 30);
    }
    if (need3 && !window.HS3D.ready()) {
      var v = H() && H().S; if (v && v.v3) { v.v3.on = true; window.HS3D.sync(); } else { var b = $("v3_3d"); if (b) b.click(); }
      window.HS3D.load().then(function () { setTimeout(run, 50); }, run);
    } else setTimeout(run, 30);
  }
  function sc(i) { return ST.scenes[+i]; }
  function item(k) { var p = k.split(","); var s = sc(p[0]); return s && s.items[+p[1]]; }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.id === "scsample") { $("sctext").value = SAMPLE; ST.text = SAMPLE; save(); return; }
    if (b.id === "scmake") {
      ST.text = $("sctext").value; var r = parse(ST.text);
      if (!r.scenes.length || !r.scenes.some(function (s) { return s.items.length; })) { toast("Write a script first (or tap Sample script)"); return; }
      ST.scenes = r.scenes; ST.cast = r.cast; save(); view(); toast(r.scenes.length + " scene" + (r.scenes.length > 1 ? "s" : "") + " · " + r.cast.length + " characters"); return;
    }
    if (b.id === "scbuild") { if (busy) return; build(); return; }
    if (b.dataset.scm) { ST.mode3d = b.dataset.scm === "3d"; save(); view(); return; }
    if (b.dataset.scs) { ST.style = b.dataset.scs; save(); view(); return; }
    if (b.dataset.scv) { ST.voice = b.dataset.scv === "1"; save(); view(); return; }
    if (b.id === "scvall") { voiceExisting(); return; }
    if (b.dataset.irec) { recLine(b.dataset.irec); return; }
    if (b.dataset.iup) { upK = b.dataset.iup; upIn.click(); return; }
    if (b.dataset.ixa) { IAUD.delete(item(b.dataset.ixa)); view(); return; }
    if (b.dataset.iplay) { playLine(item(b.dataset.iplay)); return; }
    if (b.dataset.idel) { var q0 = b.dataset.idel.split(","), s0 = sc(q0[0]); s0.items.splice(+q0[1], 1); whoSync(s0); save(); view(); return; }
    if (b.dataset.iadd) { var s4 = sc(b.dataset.iadd), last = s4.items.filter(function (x) { return x.kind === "line"; }).pop(); var nm = (last && last.who) || (ST.cast[0] && ST.cast[0].name) || "Ravi"; if (!castOf(nm)) ST.cast.push({ name: nm, type: "man", clothes: "casual" }); s4.items.push({ kind: "line", who: nm, text: "", act: "", emo: "Normal", shot: "medium" }); whoSync(s4); save(); view(); return; }
    if (b.dataset.look) { var p = b.dataset.look.split(","), s = sc(p[0]), l = s.looks[+p[1]]; s.place = l.place; s.sky = l.sky; s.pick = +p[1]; save(); view(); return; }
    if (b.dataset.more) {
      var s2 = sc(b.dataset.more), pl = PLACES.map(function (x) { return x[0]; }), sk = ["sky", "sunset", "night", "white"];
      s2.looks = [0, 1, 2].map(function () { return { place: pl[Math.floor(Math.random() * pl.length)], sky: sk[Math.floor(Math.random() * sk.length)] }; });
      save(); view(); return;
    }
    if (b.dataset.prop) { var q = b.dataset.prop.split("|"), s3 = sc(q[0]); s3.on[q[1]] = !s3.on[q[1]]; save(); b.setAttribute("aria-pressed", String(!!s3.on[q[1]])); return; }
  });
  root.addEventListener("change", function (e) {
    var t = e.target, d = t.dataset;
    if (t.id === "sctext") { ST.text = t.value; save(); return; }
    if (d.cty != null) { var c = ST.cast[+d.cty]; c.type = t.value; c.clothes = guessClothes(c.name, c.type) === "casual" ? c.clothes : c.clothes; save(); view(); return; }
    if (d.ccl != null) { var c2 = ST.cast[+d.ccl]; c2.clothes = t.value; ST.scenes.forEach(function (s) { if (s.wear[c2.name] != null) s.wear[c2.name] = t.value; }); save(); view(); return; }
    if (d.spl != null) { var s = sc(d.spl); s.place = t.value; s.looks[0] = { place: s.place, sky: s.sky }; save(); view(); return; }
    if (d.ssk != null) { var s1 = sc(d.ssk); s1.sky = t.value; s1.looks[0] = { place: s1.place, sky: s1.sky }; save(); view(); return; }
    if (d.swr != null) { var q = d.swr.split("|"); sc(q[0]).wear[q[1]] = t.value; save(); view(); return; }
    if (d.ish != null) { item(d.ish).shot = t.value; save(); return; }
    if (d.iac != null) { item(d.iac).act = t.value; save(); return; }
    if (d.iem != null) { item(d.iem).emo = t.value; save(); return; }
    if (d.iwho != null) { var q2 = d.iwho.split(","); item(d.iwho).who = t.value; whoSync(sc(q2[0])); save(); view(); return; }
    if (d.itx != null) { item(d.itx).text = t.value; save(); return; }
    if (t.id === "sclang") { ST.lang = t.value; save(); return; }
  });
  root.addEventListener("input", function (e) { if (e.target.id === "sctext") { ST.text = e.target.value; save(); } else if (e.target.dataset.itx != null) { var it = item(e.target.dataset.itx); if (it) { it.text = e.target.value; save(); } } });
  function whoSync(s) {
    var who = []; s.items.forEach(function (it) { if (it.who && who.indexOf(it.who) < 0) who.push(it.who); });
    s.who = who; who.forEach(function (n) { if (s.wear[n] == null) { var c = castOf(n); s.wear[n] = c ? c.clothes : "casual"; } });
  }
  /* own voice per line: record or upload */
  var recK = null, recM = null, upK = null;
  var upIn = document.createElement("input"); upIn.type = "file"; upIn.accept = "audio/*"; upIn.hidden = true; document.body.appendChild(upIn);
  upIn.addEventListener("change", function () { var f = upIn.files && upIn.files[0], it = upK && item(upK); if (f && it) { IAUD.set(it, f); toast("Voice added"); view(); } upIn.value = ""; });
  function recLine(k) {
    if (recM) { var same = recK === k; recM.stop(); if (same) return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast("Recording isn't supported here"); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      var ch = [], r = new MediaRecorder(st), it = item(k);
      r.ondataavailable = function (e) { if (e.data && e.data.size) ch.push(e.data); };
      r.onstop = function () { st.getTracks().forEach(function (x) { x.stop(); }); recM = null; recK = null; if (ch.length && it) IAUD.set(it, new Blob(ch, { type: r.mimeType || "audio/webm" })); view(); };
      recM = r; recK = k; r.start(); toast("Recording… tap Stop when done"); view();
    }, function () { toast("Microphone not allowed"); });
  }
  var playing = null;
  function playLine(it) {
    if (!it) return; if (playing) { try { playing.pause(); } catch (e) {} playing = null; }
    var b = IAUD.get(it);
    var go = function (blob) { var a = new Audio(URL.createObjectURL(blob)); playing = a; a.play().catch(function () {}); };
    if (b) return go(b);
    if (!it.text) return toast("Write the dialogue first");
    if (ST.voice === false || !window.MMTTS) return toast("AI voice is Off");
    var v = window.MMTTS.forType((castOf(it.who) || {}).type || "man"); v.lang = ST.lang || "en";
    okDownload([(castOf(it.who) || {}).type || "man"]).then(function (y) { if (!y) return; toast("Making voice…"); return window.MMTTS.say(it.text, v).then(function (r) { go(r.blob); }); }).catch(function (e) { toast("Voice failed"); });
  }
  function blobDur(b) {
    return new Promise(function (ok) {
      var a = new Audio(), u = URL.createObjectURL(b), done = false;
      function fin(d) { if (done) return; done = true; URL.revokeObjectURL(u); ok(d); }
      a.preload = "metadata"; a.onloadedmetadata = function () { if (isFinite(a.duration) && a.duration > 0) fin(a.duration); else { a.currentTime = 1e6; a.ontimeupdate = function () { a.ontimeupdate = null; fin(isFinite(a.duration) ? a.duration : 2); }; } };
      a.onerror = function () { fin(2); }; setTimeout(function () { fin(2.5); }, 4000); a.src = u;
    });
  }

  /* ---------- build ---------- */
  function uid() { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var busy = false;
  function prog(msg) { var b = $("scbuild"); if (b) b.textContent = msg; }
  function okDownload(types) {
    if (!window.MMTTS) return Promise.resolve(false);
    var lg = ST.lang || "en", gs = []; types.forEach(function (t) { var g = window.MMTTS.forType(t).g; if (gs.indexOf(g) < 0) gs.push(g); });
    if (!gs.length) return Promise.resolve(true);
    return Promise.all(gs.map(function (g) { return window.MMTTS.isCached(lg, g); })).then(function (r) {
      var need = gs.filter(function (g, i) { return !r[i]; });
      if (!need.length) return true;
      var nm = ((window.MMTTS.langs().filter(function (x) { return x[0] === lg; })[0]) || [0, "English"])[1];
      return confirm(nm + " AI voice download (one time): about " + window.MMTTS.mb(lg, need) + " MB. Wi-Fi better. Continue?");
    });
  }
  // speak each line with its character's voice; returns [{blob, dur}] in the same order (null where it failed)
  function voiceLines(list) {
    var out = [], i = 0, fails = 0;
    return (function next() {
      if (i >= list.length) return Promise.resolve(out);
      var it = list[i], v = window.MMTTS.forType(it.type); v.lang = ST.lang || "en";
      prog("🔊 Voice " + (i + 1) + "/" + list.length + "…");
      v.progress = function (f) { prog("⬇ Voice download " + Math.round(f * 100) + "%"); };
      return window.MMTTS.say(it.text, v).then(function (r) { out[i] = r; }, function (e) { out[i] = null; fails++; if (window.console) console.error(e); if (fails === 1) toast("Voice: " + ((e && e.message) || "failed")); })
        .then(function () { i++; return next(); });
    })();
  }
  function voiceExisting() {
    var L = (window.lines || []).filter(function (l) { return l.text && !(window.HSvoice && window.HSvoice.has(l)); });
    if (!L.length) { toast("No dialogue without voice"); return; }
    if (busy) return;
    var cs = window.chars || [], typ = function (l) { for (var i = 0; i < cs.length; i++) if (cs[i].uid === l.cid) return (cs[i].o && cs[i].o.type) || "man"; return "man"; };
    okDownload(L.map(typ)).then(function (y) {
      if (!y) return; busy = true;
      return voiceLines(L.map(function (l) { return { text: l.text, type: typ(l) }; })).then(function (r) {
        var n = 0; L.forEach(function (l, i) { if (r[i] && window.HSvoice) { l.vfx = false; window.HSvoice.set(l, r[i].blob); l.vsrc = "ai"; n++; } });
        toast(n + " lines now have voice");
      });
    }).then(function () { busy = false; view(); }, function () { busy = false; view(); });
  }
  function build() {
    var h = H(); if (!h) return;
    var cl = h.clips();
    if ((cl.length || (window.chars || []).length) && !confirm("Replace the current video with this script's animation?")) return;
    var todo = [], own = [], V = new Map();
    ST.scenes.forEach(function (s) { whoSync(s); s.items.forEach(function (it) { if (it.kind === "line" && it.text && s.who.indexOf(it.who) >= 0) (IAUD.has(it) ? own : todo).push(it); }); });
    if (ST.voice === false || !window.MMTTS) todo = [];
    var typeOf = function (n) { var c = castOf(n); return c ? c.type : "man"; };
    busy = true;
    Promise.all(own.map(function (it) { var b = IAUD.get(it); return blobDur(b).then(function (d) { V.set(it, { blob: b, dur: d, own: true }); }); })).then(function () {
      return todo.length ? okDownload(todo.map(function (it) { return typeOf(it.who); })) : false;
    }).then(function (y) {
      if (!y) { buildNow(V); return; }
      return voiceLines(todo.map(function (it) { return { text: it.text, type: typeOf(it.who) }; })).then(function (r) {
        todo.forEach(function (it, i) { if (r[i]) V.set(it, r[i]); });
        buildNow(V);
      });
    }).then(function () { busy = false; prog("▶ Build animation"); }, function (e) { busy = false; prog("▶ Build animation"); toast("Voice failed · built without voice"); buildNow(null); });
  }
  function buildNow(V) {
    var h = H(), cl = h.clips(), VL = [];
    try { h.editStart(); } catch (e) {}
    var chars = [], lines = [], objs = [], blanks = [], T = 0, defs = window.HSobjDefs || {};
    ST.scenes.forEach(function (s) {
      var t0 = T, cur = 0.8, pos = spots(s.who.length), map = {};
      s.who.forEach(function (n, i) {
        var c = castOf(n) || { name: n, type: "man", skin: SKIN[0], col: TOPS[0], bot: BOTS[0] };
        map[n] = { type: "person", name: n, uid: uid(), o: outfitO(c, s.wear[n]), act: "Idle", dir: "lr", shot: "wide", face: faceAt(pos[i]), facePk: false, head: { turn: 0, tilt: 0 }, acts: [], shots: [], a: t0, b: t0, x: pos[i], y: 0.95, sz: 100, op: 1, flip: false };
      });
      s.items.forEach(function (it) {
        if (it.kind === "line") {
          var w = it.text.split(/\s+/).length, d = clamp(1.0 + w * 0.42, 1.6, 7), c = map[it.who], vo = V && V.get(it);
          if (vo) d = Math.max(1.2, vo.dur + 0.25);
          if (c) {
            var ln = { cid: c.uid, text: it.text, a: +(t0 + cur).toFixed(2), b: +(t0 + cur + d).toFixed(2), nb: ST.style === "box" ? 1 : undefined };
            if (it.emo && it.emo !== "Normal") ln.emo = it.emo;
            if (vo) { if (!vo.own) ln.vfx = false; VL.push([ln, vo.blob, vo.own]); }
            lines.push(ln);
            if (it.act) c.acts.push({ act: it.act, dir: "lr", from: +cur.toFixed(2), to: +(cur + Math.min(d, 2.6)).toFixed(2) });
            if (it.shot && it.shot !== "wide") c.shots.push({ from: +cur.toFixed(2), to: +(cur + d).toFixed(2), k: it.shot });
          }
          cur += d + 0.35;
        } else if (it.who && map[it.who]) {
          map[it.who].acts.push({ act: it.act || "Wave", dir: "lr", from: +cur.toFixed(2), to: +(cur + 2).toFixed(2) }); cur += 2;
        }
      });
      var len = Math.max(3, cur + 0.8); T = t0 + len;
      s.who.forEach(function (n) { var c = map[n]; c.b = +T.toFixed(2); if (!c.shots.length) delete c.shots; chars.push(c); });
      blanks.push({ name: s.head.slice(0, 40) || "Scene", bg: s.sky, env: ST.mode3d ? ENV[s.place] : "", len: len });
      var used = {};
      if (!ST.mode3d && BACK2D[s.place] && defs[BACK2D[s.place]]) { var bd = defs[BACK2D[s.place]]; objs.push({ type: BACK2D[s.place], x: bd[0], y: bd[1], s: bd[2], layer: "back", a: +t0.toFixed(2), b: +T.toFixed(2) }); }
      s.props.forEach(function (p, i) {
        if (!s.on[p] || !defs[p]) return; var df = defs[p], x = df[0];
        while (used[Math.round(x / 8)]) x = (x + 23) % 96; used[Math.round(x / 8)] = 1;
        objs.push({ type: p, x: x, y: df[1], s: df[2], layer: "back", a: +t0.toFixed(2), b: +T.toFixed(2) });
      });
    });
    var S = h.S, v3 = S.v3 ? JSON.parse(JSON.stringify(S.v3)) : { on: false, env: "park", cam: { angle: "front", zoom: 1, height: 0 } };
    v3.on = !!ST.mode3d;
    cl.forEach(function (c) { if (c.el && c.el.parentNode) c.el.parentNode.removeChild(c.el); });
    cl.length = 0; try { h.setSel(-1); } catch (e) {}
    var d = { app: "hark-studio", v: 1, name: "script-movie", chars: chars, lines: lines, objs: objs, clips: [], v3: v3, sky: S.sky, fx: [], anims: [], music: [] };
    var tst = h.toast; h.toast = function () {};
    try { window.HSproj.restore(d); } catch (e) { if (window.console) console.error(e); } finally { h.toast = tst; }
    blanks.forEach(function (b) {
      var c = { id: S.seq++, name: b.name, kind: "blank", url: "", el: null, bg: b.bg, a: 0, b: +b.len.toFixed(2), dur: 600, w: 1920, h: 1080, thumb: null };
      for (var k in h.TDEF) c[k] = h.TDEF[k];
      c.env = b.env; c.a = 0; c.b = +b.len.toFixed(2);
      h.makeThumb(c); cl.push(c);
    });
    if (window.HSvoice) VL.forEach(function (p) { var l = p[0]; if (window.lines.indexOf(l) < 0) { for (var i = 0; i < window.lines.length; i++) if (window.lines[i].cid === l.cid && window.lines[i].a === l.a) l = window.lines[i]; } try { window.HSvoice.set(l, p[1]); if (!p[2]) l.vsrc = "ai"; } catch (e) {} });
    try { h.recompute(); h.drawTimeline(); h.showClip(); h.seek(0); h.drawNow(); } catch (e) {}
    if (window.HS3D) try { window.HS3D.sync(); } catch (e) {}
    if (window.HSpeople) try { window.HSpeople.list(); window.HSpeople.refresh(); } catch (e) {}
    try { $("tab-edit").click(); window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {}
    toast("Animation built · " + ST.scenes.length + " scenes · " + Math.round(T) + "s" + (VL.length ? " · " + VL.length + " voices" : "") + " · press ▶ to watch");
  }

  /* ---------- dialogue title box with the character's name ---------- */
  function wrap(ctx, s, mw) { var out = [], cur = ""; String(s).split(/\s+/).forEach(function (w) { var n = cur ? cur + " " + w : w; if (cur && ctx.measureText(n).width > mw) { out.push(cur); cur = w; } else cur = n; }); if (cur) out.push(cur); return out.slice(0, 3); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function nameBox(ctx, W, Hh, t) {
    var L = window.lines || [], cs = window.chars || [], act = null;
    for (var i = 0; i < L.length; i++) if (L[i].nb && t >= L[i].a && t < L[i].b) act = L[i];
    if (!act) return;
    var c = null; for (var j = 0; j < cs.length; j++) if (cs[j].uid === act.cid) c = cs[j];
    if (!c || t < c.a || t > c.b) return;
    var names = []; cs.forEach(function (q) { if (names.indexOf(q.name) < 0) names.push(q.name); });
    var col = NAMECOL[Math.max(0, names.indexOf(c.name)) % NAMECOL.length], fs = Math.max(13, Math.round(Hh * 0.045)), pad = fs * 0.7;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    ctx.font = "600 " + fs + "px system-ui, Roboto, sans-serif";
    var bw = W * 0.86, rows = wrap(ctx, act.text, bw - pad * 2), bh = rows.length * fs * 1.3 + pad * 1.6, bx = (W - bw) / 2, by = Hh - bh - Hh * 0.04;
    ctx.fillStyle = "rgba(12,14,24,0.82)"; rr(ctx, bx, by, bw, bh, fs * 0.5); ctx.fill();
    ctx.lineWidth = Math.max(2, fs * 0.1); ctx.strokeStyle = col; ctx.stroke();
    ctx.font = "800 " + Math.round(fs * 0.9) + "px system-ui, Roboto, sans-serif";
    var nw = ctx.measureText(c.name).width + fs * 1.2, nh = fs * 1.35, nx = bx + fs * 0.6, ny = by - nh * 0.6;
    ctx.fillStyle = col; rr(ctx, nx, ny, nw, nh, nh / 2); ctx.fill();
    ctx.fillStyle = "#111"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillText(c.name, nx + nw / 2, ny + nh / 2);
    ctx.font = "600 " + fs + "px system-ui, Roboto, sans-serif"; ctx.fillStyle = "#fff"; ctx.textAlign = "left";
    rows.forEach(function (r, k) { ctx.fillText(r, bx + pad, by + pad * 0.9 + fs * 0.75 + k * fs * 1.3); });
    ctx.restore();
  }
  var prev = window.HSdlg;
  window.HSdlg = function (ctx, W, Hh, t) { var r = prev ? prev(ctx, W, Hh, t) : undefined; try { nameBox(ctx, W, Hh, t); } catch (e) {} return r; };
  window.MMScript = { parse: parse, state: function () { return ST; }, build: build, view: view };

  if (root) view();
})();
