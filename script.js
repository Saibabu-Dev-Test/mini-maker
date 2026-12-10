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
  if (window.MMPOW) window.MMPOW.GROUPS.forEach(function (g) { var ic = g[0] === "Jumps" ? "🦘 " : g[0] === "Sky powers" ? "🦸 " : "⚡ "; g[1].forEach(function (a) { ACTS.push([a, ic + a]); }); });
  /* v63: body actions are read ONLY from written stage directions (action lines, "(…)" / "[…]" / "*…*" inside a line, or
     "Name (doing): …"), never from what a character says. Verb forms / whole words only (no "are", "call" in "recall", "there"). */
  var TB = "(?:^|[\\s.,!?;:()\\[\\]\"'-])";
  function TE(src) { return new RegExp(TB + src); }
  var ACT_KW = [
    ["Phone call", /\b(on the phone|phones?|calls?|calling|called|dials?|dialing)\b|\bphone ?(chest|chesta|chestunnadu|matlad)/i, TE("ఫోన్")],
    ["Laugh", /\blaugh(s|ed|ing)?\b|\bgiggl|\bchuckl|\bnavv(u|utu|utadu|utundi|utunnadu|indi|adu)\b/i, TE("నవ్వ")],
    ["Cry", /\bcr(y|ies|ied|ying)\b|\bsob(s|bing)?\b|\bweep|\bedu(stu|stadu|stundi|stunnadu|pu|chadu|chindi)\b|\bedch/i, TE("(ఏడుస్త|ఏడ్చ|ఏడుపు)")],
    ["Angry stomp", /\bangr(y|ily)\b|\bstomp(s|ed|ing)?\b|\bfurious\b|\bkopa?(m|anga|ngaa?)\b/i, TE("కోప")],
    ["Scared", /\bscared\b|\bfrighten|\bafraid\b|\bterrified\b|\btrembl|\bbhay(am|apad|apadu|apaduthu)/i, TE("భయ")],
    ["Surprised", /\bsurprised?\b|\bshock(ed)?\b|\bgasp(s|ed)?\b|\bstartled\b|\bashcharya/i, TE("ఆశ్చర్య")],
    ["Shy", /\bshy(ly)?\b|\bblush(es|ed|ing)?\b|\bsigg(u|uga|upadu)/i, TE("సిగ్గ")],
    ["Celebrate", /\bcelebrat(e|es|ed|ing)\b|\bcheer(s|ed|ing)?\b|\bpump(s|ed)? (his |her )?fist/i],
    ["Dance", /\bdanc(e|es|ed|ing)\b|\bdans\b|\bstep(s)? vest|\bnaatyam/i, TE("(డాన్స్|నాట్య)")],
    ["Clap", /\bclap(s|ped|ping)?\b|\bchappatl/i, TE("చప్పట్ల")],
    ["Hi", /\b(says hi|say hi|greets?|greeted|greeting|namaskar(am|istadu|inchadu)?|namaste)\b/i, TE("నమస్క")],
    ["Wave", /\bwav(e|es|ed|ing)\b|\bwaves? (bye|goodbye)\b|\btata cheppu|\bchey(yi)? ?oop/i, TE("చేయి ఊప")],
    ["Shake head", /\bshak(e|es|ing) (his |her |their )?head\b|\bshook (his |her |their )?head\b|\btala ?add?am/i],
    ["Nod", /\bnod(s|ded|ding)?\b|\btala ?oop/i, TE("తల ఊప")],
    ["Think", /\bthink(s|ing)?\b|\bthought(fully)?\b|\bponder|\balochi(s|st|nch)/i, TE("ఆలోచి")],
    ["Point", /\bpoint(s|ed|ing)?\b|\bvelu ?chup/i, TE("వేలు చూప")],
    ["Sit", /\bsit(s|ting)?( down)?\b|\bsat( down)?\b|\bk(oo|u)rchun/i, TE("కూర్చు")],
    ["Walk", /\bwalk(s|ed|ing)?\b|\bnadu(stu|stadu|stundi|stunnadu)\b|\bnadich/i, TE("(నడుస్త|నడిచ)")]
  ];
  function kwHit(k, t) { return k[1].test(t) || (k[2] ? k[2].test(t) : false); }
  // pull the written stage directions out of a dialogue line: "(jumps)", "[jumps]", "*jumps*"; the rest is what is said
  function splitDir(text) {
    var dir = [];
    var said = String(text || "").replace(/\(([^()]*)\)|\[([^\[\]]*)\]|\*([^*]+)\*/g, function (m, a, b, c) { var x = (a || b || c || "").trim(); if (x) dir.push(x); return " "; }).replace(/\s+/g, " ").trim();
    return { said: said, dir: dir.join("; ") };
  }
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
  // only ever called with stage-direction text (never with dialogue)
  function guessAct(text) { text = String(text || ""); if (!text.trim()) return ""; var pw = window.MMPOW && window.MMPOW.guess(text); if (pw) return pw; for (var i = 0; i < ACT_KW.length; i++) if (kwHit(ACT_KW[i], text)) return ACT_KW[i][0]; return ""; }
  function guessShot(text, i, n) {
    if (/cry|angry|kopam|scared|bhayam|ఏడు|కోపం|భయం|love|prema|ప్రేమ|shock/i.test(text)) return "close";
    if (i === 0) return "full";
    if (/!/.test(text)) return "mid";
    if (/\?|ela|enti|endi|ఏంటి|ఎలా/.test(text)) return "mid";
    return i % 2 ? "mid" : "full";
  }
  function first(kws, txt, def) { for (var i = 0; i < kws.length; i++) if (kws[i][1].test(txt)) return kws[i][0]; return def; }

  /* ---------- state ---------- */
  var ST = { text: "", cast: [], scenes: [], mode3d: true, style: "box", voice: true, lang: "en", av: 63 };
  var EMOS = ["Normal", "Happy", "Sad", "Angry", "Surprised", "Crying", "Laughing", "Scared", "Shy"];
  var IAUD = new Map(); // script line -> recorded / uploaded voice (this session)
  try { var sv = JSON.parse(localStorage.getItem("mm-script") || "null"); if (sv && typeof sv === "object") ST = Object.assign(ST, sv); } catch (e) {}
  function save() { try { localStorage.setItem("mm-script", JSON.stringify(ST)); } catch (e) {} }
  // v63: storyboards saved by older versions guessed actions from dialogue words; read them again from stage directions only
  if (ST.av !== 63) { (ST.scenes || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (it.actU) return; if (it.kind === "line") it.act = guessAct(it.dir || ""); else if (it.kind === "action") it.act = guessAct(it.text); }); }); ST.av = 63; save(); }
  // v61: the content language is saved per project (HSlang); the Script tab's selector is the same setting
  function lg0() { return (window.HSlang && window.HSlang.get()) || ST.lang || "en"; }
  function castOf(name) { var k = name.toLowerCase(); for (var i = 0; i < ST.cast.length; i++) if (ST.cast[i].name.toLowerCase() === k) return ST.cast[i]; return null; }

  var SAMPLE = "SCENE 1: Park, morning\nRavi: Hi Sita! How are you?\nSita: I am good, Ravi. How are you?\nRavi: Super! Come to my birthday party tomorrow.\nSita: Wow! I will surely come!\n(Ravi waves)\nRavi: (jumps) Yay! Enduku late cheyyakandi!\n\nSCENE 2: Office, night\nBoss: Ravi! Why so late?\nRavi: Sorry sir, there was heavy traffic.\nBoss: Hmm... come on time tomorrow.\n\nSCENE 3: Road, evening\nSoldier: Everyone, stay alert!\nRavi: Ok sir, thank you!";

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
        var nmS = splitDir(d[1]), sp = splitDir(d[2]), dirs = [nmS.dir, sp.dir].filter(Boolean).join("; ");
        var nm = nmS.said.replace(/\s+/g, " "); if (!nm) nm = d[1].trim(); nm = nm.charAt(0).toUpperCase() + nm.slice(1);
        var ln0 = { kind: "line", who: nm, text: sp.said || d[2].trim() }; if (dirs) ln0.dir = dirs;
        addCast(nm); sc.items.push(ln0); sc.note += " " + d[2]; return;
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
      s.items.forEach(function (it) { if (it.kind === "action") { cast.forEach(function (c) { if (it.text.toLowerCase().indexOf(c.name.toLowerCase()) >= 0) { it.who = c.name; if (who.indexOf(c.name) < 0) who.push(c.name); } }); it.act = guessAct(it.text); } });
      s.who = who; s.wear = {}; who.forEach(function (n) { var c = addCast(n); s.wear[n] = c.clothes; });
      var li = 0; s.items.forEach(function (it) { if (it.kind === "line") { it.act = guessAct(it.dir || ""); it.emo = guessEmo(it.text); it.shot = guessShot(it.text, li, s.items.length); li++; } });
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
      '<textarea id="sctext" spellcheck="false" style="min-height:170px" placeholder="SCENE 1: Park, morning\nRavi: Hi Sita! How are you?\nSita: I am good!\n(Ravi waves)">' + esc(ST.text) + "</textarea>" +
      '<div class="x-row" style="flex-wrap:wrap"><button class="x-btn x-btn--go" type="button" id="scmake">🎬 Make storyboard</button><button class="x-btn x-btn--small" type="button" id="scsample">Sample script</button><button class="x-btn x-btn--small" type="button" id="scvall">🔊 Voice all dialogue</button></div>';
    if (ST.scenes.length) {
      h += '<div class="x-scbar"><p class="x-pill">Build in</p><div class="x-row"><button class="x-btn x-btn--small" type="button" data-scm="3d" aria-pressed="' + !!ST.mode3d + '">3D</button><button class="x-btn x-btn--small" type="button" data-scm="2d" aria-pressed="' + !ST.mode3d + '">2D</button>' +
        '<span style="width:12px"></span><p class="x-pill">Dialogue</p><button class="x-btn x-btn--small" type="button" data-scs="box" aria-pressed="' + (ST.style === "box") + '">Name title box</button><button class="x-btn x-btn--small" type="button" data-scs="bub" aria-pressed="' + (ST.style === "bub") + '">Bubbles</button></div>' +
        '<div class="x-row" style="margin-top:8px;flex-wrap:wrap"><p class="x-pill">AI voice</p><button class="x-btn x-btn--small" type="button" data-scv="1" aria-pressed="' + (ST.voice !== false) + '">🔊 On</button><button class="x-btn x-btn--small" type="button" data-scv="0" aria-pressed="' + (ST.voice === false) + '">Off</button>' +
        '<label class="x-lab">Content language <select id="sclang">' + (window.MMTTS ? window.MMTTS.langs() : [["en", "English"]]).map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === (lg0()) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label></div>" +
        '<p class="x-pill" style="margin-top:6px">Lines you record 🎤 or upload 📁 use your own voice; the rest get the AI voice</p>' +
        '<div class="x-row x-vrow" style="margin-top:6px"><button class="x-btn x-btn--small" type="button" data-gvm="1">🔇 Mute all voices</button><label class="x-slider"><span>Voice volume</span><input type="range" data-gvv="1" min="0" max="2" step="0.05" value="1" /><output>100%</output></label></div></div>';
      h += '<p class="x-pill" style="margin-top:12px">Characters</p><div class="x-sccast">' + ST.cast.map(function (c, i) {
        var cv = c.vvol == null ? 1 : +c.vvol;
        return '<div class="x-sccard"><b style="color:' + NAMECOL[i % NAMECOL.length] + '">' + esc(c.name) + '</b><label class="x-lab">Type <select data-cty="' + i + '">' + opts(TYPES, c.type) + '</select></label><label class="x-lab">Clothes <select data-ccl="' + i + '">' + opts(CLOTHES, c.clothes) + "</select></label>" +
          '<button class="x-btn x-btn--small" type="button" data-cvm="' + i + '" aria-pressed="' + !!c.vmute + '">' + (c.vmute ? "🔇 Voice muted" : "🔊 Mute voice") + "</button>" +
          '<label class="x-slider"><span>Voice volume</span><input type="range" data-cvv="' + i + '" min="0" max="2" step="0.05" value="' + cv + '" /><output>' + Math.round(cv * 100) + "%</output></label>" + (window.MMbody ? window.MMbody.castCtl(c, i) : "") + "</div>";
      }).join("") + "</div>";
      ST.scenes.forEach(function (s, si) {
        h += '<div class="x-scscene"><div class="x-row" style="justify-content:space-between;flex-wrap:wrap"><p class="x-scth">Scene ' + (si + 1) + " · " + esc(s.head) + '</p><button class="x-btn x-btn--small" type="button" data-supd="' + si + '">🔄 Update this scene</button></div>';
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
              '<label class="x-lab x-sccell x-scwide">Dialogue<textarea data-itx="' + k + '" rows="2">' + esc(it.text) + "</textarea></label>" + (it.dir ? '<p class="x-pill x-scwide" style="margin:0">Stage direction: (' + esc(it.dir) + ")</p>" : "") +
              '<label class="x-lab x-sccell">Shot<select data-ish="' + k + '">' + opts(SHOTS, it.shot) + "</select></label>" +
              '<label class="x-lab x-sccell">Action<select data-iac="' + k + '">' + opts(ACTS, it.act) + "</select></label></div>" +
              '<div class="x-row" style="flex-wrap:wrap;margin-top:6px;gap:6px"><p class="x-pill">Voice: ' + (au ? "your voice ✓" : ST.voice !== false ? "AI" : "none") + "</p>" +
              '<button class="x-btn x-btn--small" type="button" data-irec="' + k + '" aria-pressed="' + rec + '">' + (rec ? "■ Stop" : "🎤 Record") + "</button>" +
              '<button class="x-btn x-btn--small" type="button" data-iup="' + k + '">📁 Upload</button>' +
              '<button class="x-btn x-btn--small" type="button" data-iplay="' + k + '" aria-label="Play voice">▶</button>' +
              (au ? '<button class="x-btn x-btn--small" type="button" data-ixa="' + k + '">Remove my voice</button>' : "") +
              '<button class="x-btn x-btn--small" type="button" data-imute="' + k + '" aria-pressed="' + !!it.mute + '">' + (it.mute ? "🔇 Muted" : "🔊 Mute") + "</button>" +
              '<label class="x-slider"><span>Volume</span><input type="range" data-ivol="' + k + '" min="0" max="2" step="0.05" value="' + (it.vol == null ? 1 : +it.vol) + '" /><output>' + Math.round((it.vol == null ? 1 : +it.vol) * 100) + "%</output></label>" +
              '<button class="x-btn x-btn--small" type="button" data-idel="' + k + '" aria-label="Delete line">🗑</button></div>' + (window.MMbody ? window.MMbody.lineCtl(it, k) : "") + "</li>";
          }
          return '<li><div class="x-scline x-scact">' + who + "(" + esc(it.text) + ")</div>" + (it.who ? '<div class="x-row" style="margin-top:4px"><label class="x-lab">Action <select data-iac="' + si + "," + ii + '">' + opts([["", "No action"]].concat(ACTS.slice(1)), it.act || "") + "</select></label></div>" : "") + "</li>";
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
      carry(ST.scenes, r.scenes); ST.scenes = r.scenes; ST.cast = r.cast; save(); view(); toast(r.scenes.length + " scene" + (r.scenes.length > 1 ? "s" : "") + " · " + r.cast.length + " characters"); return;
    }
    if (b.id === "scbuild") { if (busy) return; build(); return; }
    if (b.dataset.supd != null) { if (busy) return; build(hasVideo() ? "scene" : "all", +b.dataset.supd); return; }
    if (b.dataset.cvm != null) { var cc = ST.cast[+b.dataset.cvm]; if (cc.vmute) delete cc.vmute; else cc.vmute = true; liveCast(cc); save(); view(); toast(cc.vmute ? cc.name + "'s voice muted" : cc.name + "'s voice on"); return; }
    if (b.dataset.imute != null) { var im = item(b.dataset.imute); if (im.mute) delete im.mute; else im.mute = true; liveLine(im); save(); view(); return; }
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
    if (d.iac != null) { var ia = item(d.iac); ia.act = t.value; ia.actU = 1; save(); return; }
    if (d.iem != null) { item(d.iem).emo = t.value; save(); return; }
    if (d.iwho != null) { var q2 = d.iwho.split(","); item(d.iwho).who = t.value; whoSync(sc(q2[0])); save(); view(); return; }
    if (d.itx != null) { item(d.itx).text = t.value; save(); return; }
    if (t.id === "sclang") { ST.lang = t.value; if (window.HSlang) window.HSlang.set(t.value); save(); return; }
  });
  root.addEventListener("input", function (e) {
    var d = e.target.dataset || {};
    if (d.cvv != null) { var cc = ST.cast[+d.cvv]; cc.vvol = +e.target.value; if (cc.vvol === 1) delete cc.vvol; e.target.nextElementSibling.textContent = Math.round(+e.target.value * 100) + "%"; liveCast(cc); save(); return; }
    if (d.ivol != null) { var im = item(d.ivol); im.vol = +e.target.value; if (im.vol === 1) delete im.vol; e.target.nextElementSibling.textContent = Math.round(+e.target.value * 100) + "%"; liveLine(im); save(); return; }
  });
  root.addEventListener("input", function (e) { if (e.target.id === "sctext") { ST.text = e.target.value; save(); } else if (e.target.dataset.itx != null) { var it = item(e.target.dataset.itx); if (it) { it.text = e.target.value; save(); } } });
  // keep scene ids, line ids and per-line settings when the storyboard is made again from edited text
  function carry(old, neu) {
    neu.forEach(function (s, i) {
      var o = old[i]; if (!o) return; if (o.sid) s.sid = o.sid;
      var used = [];
      s.items.forEach(function (it, j) {
        if (it.kind !== "line") return;
        var m = null; o.items.forEach(function (x) { if (!m && x.kind === "line" && used.indexOf(x) < 0 && x.who === it.who && x.text === it.text) m = x; });
        if (!m && o.items[j] && o.items[j].kind === "line" && used.indexOf(o.items[j]) < 0 && o.items[j].who === it.who) m = o.items[j];
        if (!m) return; used.push(m);
        ["lid", "vol", "mute", "mod", "body"].forEach(function (k) { if (m[k] != null) it[k] = m[k]; });
        if (m.text === it.text && m.actU) { it.act = m.act; it.actU = 1; }
        if (m.text === it.text) ["emo", "shot"].forEach(function (k) { if (m[k] != null) it[k] = m[k]; });
        var au = IAUD.get(m); if (au && m.text === it.text) IAUD.set(it, au);
      });
    });
  }
  // a change in the Script tab reaches the video already built from it
  function liveCast(cc) {
    (window.chars || []).forEach(function (c) { if (c.ssc && c.name === cc.name) { if (cc.vmute) c.vmute = true; else delete c.vmute; if (cc.vvol != null && +cc.vvol !== 1) c.vvol = +cc.vvol; else delete c.vvol; var cm = window.MMbody.charMod(cc); if (cm) c.mod = cm; else if (c.mod && c.mod.fs) delete c.mod; } });
    try { H().layoutTL(); } catch (e) {}
  }
  function liveLine(it) {
    (window.lines || []).forEach(function (l) { if (it.lid && l.sl === it.lid) { if (it.mute) l.mute = true; else delete l.mute; if (it.vol != null && +it.vol !== 1) l.vol = +it.vol; else delete l.vol; if (it.mod) l.mod = JSON.parse(JSON.stringify(it.mod)); else delete l.mod; } });
    try { H().layoutTL(); if (window.HSdList) window.HSdList(); } catch (e) {}
  }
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
    var cc = castOf(it.who) || {}, own = !!IAUD.get(it), fake = { mod: it.mod, emo: it.emo, vsrc: own ? undefined : "ai", vfx: own ? undefined : false }, cl = { o: { type: cc.type || "man" }, mod: window.MMbody.charMod(cc) };
    var go = function (blob) { if (window.HSvoice && window.HSvoice.audition && (it.mod || cc.vm)) { window.HSvoice.audition(blob, fake, cl); return; } var a = new Audio(URL.createObjectURL(blob)); playing = a; a.play().catch(function () {}); };
    if (b) return go(b);
    if (!it.text) return toast("Write the dialogue first");
    if (ST.voice === false || !window.MMTTS) return toast("AI voice is Off");
    var v = window.MMTTS.forType((castOf(it.who) || {}).type || "man"); v.lang = lg0();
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
    var lg = lg0(), gs = []; types.forEach(function (t) { var g = window.MMTTS.forType(t).g; if (gs.indexOf(g) < 0) gs.push(g); });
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
      var it = list[i], v = window.MMTTS.forType(it.type); v.lang = lg0();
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
  /* ---------- build: ask what to do, then rebuild only what was asked ---------- */
  // Every built part carries its script scene id (ssc): characters, props, the scene's blank clip; lines carry their script line id (sl).
  // So one scene can be rebuilt in place (the rest of the timeline is kept and moved to fit), the whole story replaced,
  // the script added after the current video, or a new project started (the current one stays in Drafts).
  function sid() { return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function lid() { return "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function ids() { ST.scenes.forEach(function (s) { if (!s.sid) s.sid = sid(); s.items.forEach(function (it) { if (it.kind === "line" && !it.lid) it.lid = lid(); }); }); }
  function hasVideo() { var h = H(); return !!(h && (h.clips().length || (window.chars || []).length)); }
  function sceneBuilt(s) { return !!s.sid && ((window.chars || []).some(function (c) { return c.ssc === s.sid; }) || H().clips().some(function (c) { return c.ssc === s.sid; })); }
  var dlg = null;
  function closeDlg() { if (dlg) { dlg.remove(); dlg = null; } }
  function chooser(pre) {
    closeDlg(); ids();
    var opt = ST.scenes.map(function (s, i) { return '<option value="' + i + '"' + (i === (pre || 0) ? " selected" : "") + ">Scene " + (i + 1) + " · " + esc(s.head.slice(0, 40)) + (sceneBuilt(s) ? "" : " (not in video yet)") + "</option>"; }).join("");
    dlg = document.createElement("div"); dlg.className = "x-scdlg"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-label", "Build animation");
    dlg.innerHTML = '<div class="x-scdlg__box"><p class="x-scth">Build animation · what should change?</p>' +
      '<div class="x-scdlg__opt"><button class="x-btn x-btn--go" type="button" data-bm="scene">🎬 Update only this scene</button><select id="scdlgsc" aria-label="Which scene">' + opt + '</select><p class="x-pill">Rebuilds that scene\'s clip, characters, dialogue and voices. The rest of the video stays.</p></div>' +
      '<div class="x-scdlg__opt"><button class="x-btn" type="button" data-bm="all">📖 Update all scenes (whole story)</button><p class="x-pill">Replaces the story\'s scenes. Music, sounds and your other clips stay.</p></div>' +
      '<div class="x-scdlg__opt"><button class="x-btn" type="button" data-bm="add">➕ Add as new scenes to the current video</button><p class="x-pill">Adds this script after the end of the current video.</p></div>' +
      '<div class="x-scdlg__opt"><button class="x-btn" type="button" data-bm="new">🆕 Start a new project</button><p class="x-pill">Your current video is saved in Drafts first.</p></div>' +
      '<div class="x-row"><button class="x-btn x-btn--small" type="button" data-bm="cancel">Cancel</button></div></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-bm]"); if (!b) { if (e.target === dlg) closeDlg(); return; }
      var m = b.getAttribute("data-bm"), k = +$("scdlgsc").value; closeDlg();
      if (m !== "cancel") build(m, k);
    });
    var f = dlg.querySelector("[data-bm=scene]"); if (f) f.focus();
  }
  function build(mode, k) {
    var h = H(); if (!h || busy) return;
    ids();
    if (!mode) mode = hasVideo() ? null : "all";
    if (!mode) { chooser(0); return; }
    var list = mode === "scene" ? [ST.scenes[k]].filter(Boolean) : ST.scenes.slice();
    if (!list.length) return;
    var todo = [], own = [], V = new Map();
    list.forEach(function (s) { whoSync(s); s.items.forEach(function (it) { if (it.kind === "line" && it.text && s.who.indexOf(it.who) >= 0) (IAUD.has(it) ? own : todo).push(it); }); });
    if (ST.voice === false || !window.MMTTS) todo = [];
    var typeOf = function (n) { var c = castOf(n); return c ? c.type : "man"; };
    busy = true;
    var go = function () { return apply(mode, list, k, V); };
    Promise.resolve(mode === "new" && window.HSdrafts && window.HSdrafts.fresh ? (prog("💾 Saving the current video in Drafts…"), window.HSdrafts.fresh()) : null).then(function () {
      return Promise.all(own.map(function (it) { var b = IAUD.get(it); return blobDur(b).then(function (d) { V.set(it, { blob: b, dur: d, own: true }); }); }));
    }).then(function () {
      return todo.length ? okDownload(todo.map(function (it) { return typeOf(it.who); })) : false;
    }).then(function (y) {
      if (!y) { go(); return; }
      return voiceLines(todo.map(function (it) { return { text: it.text, type: typeOf(it.who), it: it }; })).then(function (r) {
        todo.forEach(function (it, i) { if (r[i]) V.set(it, r[i]); });
        go();
      });
    }).then(function () { busy = false; prog("▶ Build animation"); }, function (e) { if (window.console) console.error(e); busy = false; prog("▶ Build animation"); toast("Voice failed · built without voice"); try { apply(mode, list, k, null); } catch (x) {} });
  }
  // one scene's parts, starting at timeline time t0
  function partsOf(s, t0, V) {
    var cur = 0.8, pos = spots(s.who.length), map = {}, out = { chars: [], lines: [], objs: [], voices: [], len: 0 }, defs = window.HSobjDefs || {};
    s.who.forEach(function (n, i) {
      var c = castOf(n) || { name: n, type: "man", skin: SKIN[0], col: TOPS[0], bot: BOTS[0] };
      map[n] = { type: "person", name: n, uid: uid(), ssc: s.sid, o: outfitO(c, s.wear[n]), act: "Idle", dir: "lr", shot: "wide", face: faceAt(pos[i]), facePk: false, head: { turn: 0, tilt: 0 }, acts: [], shots: [], a: t0, b: t0, x: pos[i], y: 0.95, sz: 100, op: 1, flip: false };
      if (c.vmute) map[n].vmute = true; if (c.vvol != null && +c.vvol !== 1) map[n].vvol = +c.vvol;
      var cmod = window.MMbody.charMod(c); if (cmod) map[n].mod = cmod;
    });
    s.items.forEach(function (it) {
      if (it.kind === "line") {
        var w = it.text.split(/\s+/).length, d = clamp(1.0 + w * 0.42, 1.6, 7), c = map[it.who], vo = V && V.get(it);
        if (vo) d = Math.max(1.2, vo.dur + 0.25);
        if (c) {
          var ln = { cid: c.uid, sl: it.lid, text: it.text, a: +(t0 + cur).toFixed(2), b: +(t0 + cur + d).toFixed(2), nb: ST.style === "box" ? 1 : undefined };
          if (it.emo && it.emo !== "Normal") ln.emo = it.emo;
          if (it.mute) ln.mute = true; if (it.vol != null && +it.vol !== 1) ln.vol = +it.vol;
          if (it.mod) ln.mod = JSON.parse(JSON.stringify(it.mod));
          if (vo) { if (!vo.own) ln.vfx = false; out.voices.push([ln, vo.blob, vo.own]); }
          out.lines.push(ln);
          // Legs (if picked) drive the body; Hands / Head / Body are layered on top for the whole line (c.bp)
          var B = it.body || {}, main = B.legs || it.act, HA = { Wave: "wave", Hi: "wave", Point: "point", Clap: "clap" };
          if (main) c.acts.push({ act: main, dir: "lr", from: +cur.toFixed(2), to: +(cur + Math.max(Math.min(d, 2.6), actDur(main, 0))).toFixed(2) });
          var hands = B.hands || (B.legs && HA[it.act]) || "";
          if (hands || B.head || B.body) (c.bp = c.bp || []).push({ from: +cur.toFixed(2), to: +(cur + Math.max(d, 1.2)).toFixed(2), hands: hands, head: B.head || "", body: B.body || "" });
          if (it.shot && it.shot !== "wide") c.shots.push({ from: +cur.toFixed(2), to: +(cur + d).toFixed(2), k: it.shot });
        }
        cur += Math.max(d, it.act ? actDur(it.act, 0) : 0) + 0.35;
      } else if (it.who && map[it.who] && it.act) {
        // v63: a stage direction plays only the action it actually writes (no default wave)
        var ad = actDur(it.act, 2);
        map[it.who].acts.push({ act: it.act, dir: "lr", from: +cur.toFixed(2), to: +(cur + ad).toFixed(2) }); cur += ad;
      }
    });
    var len = Math.max(3, cur + 0.8), T = t0 + len; out.len = len;
    s.who.forEach(function (n) { var c = map[n]; c.b = +T.toFixed(2); if (!c.shots.length) delete c.shots; out.chars.push(c); });
    out.blank = { name: s.head.slice(0, 40) || "Scene", bg: s.sky, env: ST.mode3d ? ENV[s.place] : "", len: len, ssc: s.sid };
    var used = {};
    if (!ST.mode3d && BACK2D[s.place] && defs[BACK2D[s.place]]) { var bd = defs[BACK2D[s.place]]; out.objs.push({ type: BACK2D[s.place], x: bd[0], y: bd[1], s: bd[2], layer: "back", a: +t0.toFixed(2), b: +T.toFixed(2), ssc: s.sid }); }
    s.props.forEach(function (p) {
      if (!s.on[p] || !defs[p]) return; var df = defs[p], x = df[0];
      while (used[Math.round(x / 8)]) x = (x + 23) % 96; used[Math.round(x / 8)] = 1;
      out.objs.push({ type: p, x: x, y: df[1], s: df[2], layer: "back", a: +t0.toFixed(2), b: +T.toFixed(2), ssc: s.sid });
    });
    return out;
  }
  // powers need time to play out: super/sky jumps and flying ~4 s, other jumps and powers ~2.5 s
  function actDur(a, def) { var M = window.MMPOW, k = M && M.kind(a); if (!k) return def; if (/Super jump|Sky jump|Fly|Take off|Land/.test(a)) return 4; return 2.5; }
  // move everything that starts at or after time `at` by dt seconds (scene removed or grown)
  function shiftFrom(at, dt) {
    if (!dt) return; var S = H().S, e = 1e-3, mv = function (o) { if (+o.a >= at - e) { o.a = +(+o.a + dt).toFixed(2); o.b = +(+o.b + dt).toFixed(2); } };
    (window.chars || []).forEach(mv); (window.lines || []).forEach(mv); (window.objs || []).forEach(mv);
    (S.fx || []).forEach(mv); (S.anims || []).forEach(mv);
    if (S.sfx && Array.isArray(S.sfx.items)) S.sfx.items.forEach(function (x) { if (+x.t >= at - e) x.t = +(+x.t + dt).toFixed(2); });
    (S.music || []).forEach(function (m) { if (+m.start >= at - e) { m.start = +(+m.start + dt).toFixed(2); if (m.end != null) m.end = +(+m.end + dt).toFixed(2); } });
  }
  // take a built scene out of the timeline; returns where it was ({ i: clip index, t: start time }) or null
  function removeScene(id) {
    var h = H(), cl = h.clips(), st = h.starts(), ci = -1, i;
    for (i = 0; i < cl.length; i++) if (cl[i].ssc === id) { ci = i; break; }
    var cs = (window.chars || []).filter(function (c) { return c.ssc === id; });
    if (ci < 0 && !cs.length) return null;
    var t0, t1;
    if (ci >= 0) { t0 = st[ci]; t1 = st[ci + 1]; }
    else { t0 = Math.min.apply(null, cs.map(function (c) { return +c.a; })); t1 = Math.max.apply(null, cs.map(function (c) { return +c.b; })); for (i = 0; i < cl.length; i++) if (Math.abs(st[i] - t0) < 0.06 && cl[i].kind === "blank") { ci = i; t1 = st[i + 1]; break; } }
    var uids = cs.map(function (c) { return c.uid; });
    for (i = window.lines.length - 1; i >= 0; i--) if (uids.indexOf(window.lines[i].cid) >= 0) window.lines.splice(i, 1);
    for (i = window.chars.length - 1; i >= 0; i--) if (window.chars[i].ssc === id) window.chars.splice(i, 1);
    for (i = window.objs.length - 1; i >= 0; i--) if (window.objs[i].ssc === id) window.objs.splice(i, 1);
    if (ci >= 0) { var c = cl[ci]; if (c.el && c.el.parentNode) c.el.parentNode.removeChild(c.el); cl.splice(ci, 1); }
    shiftFrom(t1, -(t1 - t0));
    return { i: ci >= 0 ? ci : cl.length, t: t0 };
  }
  function insertScenes(list, at, V) {
    var h = H(), S = h.S, cl = h.clips(), parts = [], T = at.t, VL = [];
    list.forEach(function (s) { var p = partsOf(s, T, V); parts.push(p); T += p.len; });
    shiftFrom(at.t, T - at.t);
    parts.forEach(function (p, j) {
      p.chars.forEach(function (c) { window.chars.push(c); });
      p.lines.forEach(function (l) { window.lines.push(l); });
      p.objs.forEach(function (o) { window.objs.push(o); });
      VL = VL.concat(p.voices);
      var b = p.blank, c = { id: S.seq++, name: b.name, kind: "blank", url: "", el: null, bg: b.bg, a: 0, b: +b.len.toFixed(2), dur: 600, w: 1920, h: 1080, thumb: null };
      for (var q in h.TDEF) c[q] = h.TDEF[q];
      c.env = b.env; c.a = 0; c.b = +b.len.toFixed(2); c.ssc = b.ssc;
      h.makeThumb(c); cl.splice(Math.min(at.i + j, cl.length), 0, c);
    });
    return { t0: at.t, t1: T, voices: VL };
  }
  function apply(mode, list, k, V) {
    var h = H(), S = h.S, cl = h.clips(), res, msg;
    try { h.editStart(); } catch (e) {}
    try { if (window.HSvoice && window.HSvoice.stop) window.HSvoice.stop(); } catch (e) {}
    window.lines = window.lines || []; window.objs = window.objs || []; window.chars = window.chars || [];
    if (!S.v3) S.v3 = { on: false, env: "park", cam: { angle: "front", zoom: 1, height: 0 } };
    S.v3.on = !!ST.mode3d;
    if (mode === "scene") {
      var s = list[0], at = removeScene(s.sid);
      if (!at) at = { i: cl.length, t: h.starts()[cl.length] };
      res = insertScenes([s], at, V); msg = "Scene " + (k + 1) + " updated · rest of the video kept";
    } else if (mode === "all") {
      // the story's own scenes (ids from this script); scenes added from another script stay
      var mine = list.map(function (s) { return s.sid; }), built = [], first = null, anyTag = false, had = !!(cl.length || window.chars.length);
      cl.forEach(function (c) { if (c.ssc) anyTag = true; if (c.ssc && mine.indexOf(c.ssc) >= 0 && built.indexOf(c.ssc) < 0) built.push(c.ssc); });
      (window.chars || []).forEach(function (c) { if (c.ssc) anyTag = true; if (c.ssc && mine.indexOf(c.ssc) >= 0 && built.indexOf(c.ssc) < 0) built.push(c.ssc); });
      if (!anyTag && (cl.length || window.chars.length)) {
        // a video made before scenes were tagged (or by hand): the story replaces it, music and sounds stay
        cl.forEach(function (c) { if (c.el && c.el.parentNode) c.el.parentNode.removeChild(c.el); });
        cl.length = 0; window.chars.length = 0; window.lines.length = 0; window.objs.length = 0; first = { i: 0, t: 0 };
      }
      while (built.length) {
        // take them out in timeline order so the first one's place stays right
        var st = h.starts(), best = null;
        built.forEach(function (id) { var i = -1; cl.forEach(function (c, j) { if (i < 0 && c.ssc === id) i = j; }); var t = i >= 0 ? st[i] : Math.min.apply(null, window.chars.filter(function (c) { return c.ssc === id; }).map(function (c) { return +c.a; }).concat([1e9])); if (!best || t < best.t) best = { id: id, t: t }; });
        built.splice(built.indexOf(best.id), 1);
        var r = removeScene(best.id); if (r && !first) first = r;
      }
      if (!first) first = { i: cl.length, t: h.starts()[cl.length] };
      res = insertScenes(list, first, V); msg = (had ? "Story updated · " : "Animation built · ") + list.length + " scenes";
    } else {
      // add / new: after the end of the current video (empty after "new")
      list.forEach(function (s) { if (sceneBuilt(s)) s.sid = sid(); });
      res = insertScenes(list, { i: cl.length, t: h.starts()[cl.length] }, V);
      msg = mode === "new" ? "New project · " + list.length + " scenes" : list.length + " scenes added at " + Math.round(res.t0) + "s";
    }
    save();
    try { h.setSel(-1); } catch (e) {}
    if (window.HSvoice) res.voices.forEach(function (p) { try { window.HSvoice.set(p[0], p[1]); if (!p[2]) p[0].vsrc = "ai"; } catch (e) {} });
    try { h.recompute(); h.drawTimeline(); h.showClip(); } catch (e) {}
    if (window.HS3D) try { window.HS3D.sync(); } catch (e) {}
    if (window.HSpeople) try { window.HSpeople.list(); window.HSpeople.refresh(); } catch (e) {}
    if (window.HSobjects) try { window.HSobjects.list(); } catch (e) {}
    if (window.HSdList) try { window.HSdList(); } catch (e) {}
    try { h.seek(Math.min(S.duration, res.t0)); h.drawNow(); h.layoutTL(); } catch (e) {}
    try { $("tab-edit").click(); window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {}
    toast(msg + (res.voices.length ? " · " + res.voices.length + " voices" : "") + " · press ▶ to watch");
    return res;
  }

  /* ---------- v58: per-line body controls + voice change ---------- */
  var BODYL = {
    hands: [["", "—"], ["wave", "Wave"], ["point", "Point"], ["fold", "Fold arms"], ["hips", "Hands on hips"], ["clap", "Clap"], ["raise", "Raise hands"]],
    head: [["", "—"], ["nod", "Nod"], ["shake", "Shake"], ["tilt", "Tilt"], ["left", "Look left"], ["right", "Look right"], ["up", "Look up"], ["down", "Look down"]],
    legs: [["", "—"], ["Walk", "Walk"], ["Run", "Run"], ["Sit", "Sit"], ["Stand", "Stand up"], ["Kick", "Kick"]].concat(window.MMPOW ? window.MMPOW.GROUPS[1][1].map(function (a) { return [a, a]; }) : [["Jump", "Jump"]]),
    body: [["", "—"], ["lean", "Lean"], ["turn", "Turn"], ["bow", "Bow"], ["dance", "Dance"]]
  };
  var BODYN = { hands: "Hands", head: "Head", legs: "Legs", body: "Body" };
  var TONES = [["", "None"], ["auto", "Auto (from expression)"], ["happy", "Happy"], ["sad", "Sad"], ["angry", "Angry"], ["scared", "Scared"], ["surprised", "Surprised"]];
  var VFX = [["inherit", "Character's"], ["none", "None"], ["echo", "Echo"], ["robot", "Robot"], ["radio", "Radio"], ["deep", "Deep"], ["chipmunk", "Chipmunk"]];
  var CFX = VFX.slice(1);
  var SEMI = { baby: 7, girl: 5, boy: 3, woman: 2, man: 0, oldwoman: -1, oldman: -4 };
  function rng(attr, lab, min, max, step, v, fmt) { return '<label class="x-slider"><span>' + lab + '</span><input type="range" ' + attr + ' min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '" /><output>' + fmt(v) + "</output></label>"; }
  function fSt(v) { return (v > 0 ? "+" : "") + v + " st"; }
  function fX(v) { return (+v).toFixed(2) + "×"; }
  window.MMbody = {
    lineCtl: function (it, k) {
      var B = it.body || {}, m = it.mod || {}, nb = ["hands", "head", "legs", "body"].filter(function (x) { return B[x]; }).length;
      return '<details class="x-scdet"' + (nb ? " open" : "") + '><summary>🕺 Body' + (nb ? " · " + nb : "") + '</summary><div class="x-scgrid">' + ["hands", "head", "legs", "body"].map(function (x) {
        return '<label class="x-lab x-sccell">' + BODYN[x] + '<select data-ibd="' + k + "|" + x + '">' + opts(BODYL[x], B[x] || "") + "</select></label>";
      }).join("") + "</div></details>" +
        '<details class="x-scdet"' + (it.mod ? " open" : "") + '><summary>🎚 Voice change' + (it.mod ? " · on" : "") + '</summary><div class="x-row" style="flex-wrap:wrap;gap:6px">' +
        rng('data-imp="' + k + '|pitch"', "Pitch", -12, 12, 1, +m.pitch || 0, fSt) + rng('data-imp="' + k + '|rate"', "Speed", 0.5, 2, 0.05, +m.rate || 1, fX) +
        '<label class="x-lab">Emotion tone <select data-imp="' + k + '|tone">' + opts(TONES, m.tone || "") + '</select></label><label class="x-lab">Effect <select data-imp="' + k + '|fx">' + opts(VFX, m.fx || "inherit") + "</select></label>" +
        (it.mod ? '<button class="x-btn x-btn--small" type="button" data-imr="' + k + '">Reset voice change</button>' : "") + "</div></details>";
    },
    castCtl: function (c, i) {
      var m = c.vm || {};
      return '<details class="x-scdet"' + (c.vm ? " open" : "") + '><summary>🎚 Voice change</summary>' + rng('data-cmp="' + i + '|pitch"', "Pitch", -12, 12, 1, +m.pitch || 0, fSt) + rng('data-cmp="' + i + '|rate"', "Speed", 0.5, 2, 0.05, +m.rate || 1, fX) +
        '<label class="x-lab">Effect <select data-cmp="' + i + '|fx">' + opts(CFX, m.fx || "none") + "</select></label></details>";
    },
    // the character's voice change in the editor's own format (pitch is absolute semitones there)
    charMod: function (c) { var m = c.vm; if (!m) return null; return { pitch: (SEMI[c.type] || 0) + (+m.pitch || 0), rate: +m.rate || 1, fx: m.fx || "none", locked: false, fs: 1 }; }
  };
  function modClean(m) { if (!m) return null; var o = {}; if (+m.pitch) o.pitch = +m.pitch; if (m.rate != null && +m.rate !== 1) o.rate = +m.rate; if (m.tone) o.tone = m.tone; if (m.fx && m.fx !== "inherit") o.fx = m.fx; return Object.keys(o).length ? o : null; }
  root.addEventListener("change", function (e) {
    var d = e.target.dataset || {};
    if (d.ibd != null) { var q = d.ibd.split("|"), it = item(q[0]); it.body = it.body || {}; if (e.target.value) it.body[q[1]] = e.target.value; else delete it.body[q[1]]; if (!Object.keys(it.body).length) delete it.body; save(); return; }
    if (d.imp != null && e.target.tagName === "SELECT") { var q2 = d.imp.split("|"), i2 = item(q2[0]), m = i2.mod || {}; m[q2[1]] = e.target.value; i2.mod = modClean(m); liveLine(i2); save(); return; }
    if (d.cmp != null && e.target.tagName === "SELECT") { var q3 = d.cmp.split("|"), c3 = ST.cast[+q3[0]], m3 = c3.vm || {}; m3[q3[1]] = e.target.value; c3.vm = m3.fx === "none" && !+m3.pitch && (m3.rate == null || +m3.rate === 1) ? null : m3; if (!c3.vm) delete c3.vm; liveCast(c3); save(); return; }
  });
  root.addEventListener("input", function (e) {
    var d = e.target.dataset || {}, v = +e.target.value;
    if (d.imp != null && e.target.type === "range") { var q = d.imp.split("|"), it = item(q[0]), m = it.mod || {}; m[q[1]] = v; it.mod = modClean(m); e.target.nextElementSibling.textContent = q[1] === "pitch" ? fSt(v) : fX(v); liveLine(it); save(); return; }
    if (d.cmp != null && e.target.type === "range") { var q2 = d.cmp.split("|"), c = ST.cast[+q2[0]], m2 = c.vm || {}; m2[q2[1]] = v; c.vm = m2; e.target.nextElementSibling.textContent = q2[1] === "pitch" ? fSt(v) : fX(v); liveCast(c); save(); }
  });
  root.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-imr]"); if (b) { var it = item(b.dataset.imr); delete it.mod; liveLine(it); save(); view(); } });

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
    ctx.font = "600 " + fs + "px " + (window.MMFONT || "system-ui, Roboto, sans-serif");
    var bw = W * 0.86, rows = wrap(ctx, act.text, bw - pad * 2), bh = rows.length * fs * 1.3 + pad * 1.6, bx = (W - bw) / 2, by = Hh - bh - Hh * 0.04;
    ctx.fillStyle = "rgba(12,14,24,0.82)"; rr(ctx, bx, by, bw, bh, fs * 0.5); ctx.fill();
    ctx.lineWidth = Math.max(2, fs * 0.1); ctx.strokeStyle = col; ctx.stroke();
    ctx.font = "800 " + Math.round(fs * 0.9) + "px " + (window.MMFONT || "system-ui, Roboto, sans-serif");
    var nw = ctx.measureText(c.name).width + fs * 1.2, nh = fs * 1.35, nx = bx + fs * 0.6, ny = by - nh * 0.6;
    ctx.fillStyle = col; rr(ctx, nx, ny, nw, nh, nh / 2); ctx.fill();
    ctx.fillStyle = "#111"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillText(c.name, nx + nw / 2, ny + nh / 2);
    ctx.font = "600 " + fs + "px " + (window.MMFONT || "system-ui, Roboto, sans-serif"); ctx.fillStyle = "#fff"; ctx.textAlign = "left";
    rows.forEach(function (r, k) { ctx.fillText(r, bx + pad, by + pad * 0.9 + fs * 0.75 + k * fs * 1.3); });
    ctx.restore();
  }
  var prev = window.HSdlg;
  window.HSdlg = function (ctx, W, Hh, t) { var r = prev ? prev(ctx, W, Hh, t) : undefined; try { nameBox(ctx, W, Hh, t); } catch (e) {} return r; };
  window.MMScript = { parse: parse, state: function () { return ST; }, build: build, view: view };

  var css = document.createElement("style");
  css.textContent = ".x-scdlg{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px}" +
    ".x-scdlg__box{background:#1b1d26;color:#fff;border-radius:16px;padding:16px;max-width:520px;width:100%;max-height:92vh;overflow:auto;display:flex;flex-direction:column;gap:10px}" +
    ".x-scdet{margin-top:6px}.x-scdet summary{cursor:pointer;font-weight:700;padding:4px 0}" + ".x-scdlg__opt{display:flex;flex-direction:column;gap:6px;border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:10px}.x-scdlg__opt select{font-size:15px;padding:6px;border-radius:8px}";
  document.head.appendChild(css);
  if (root) view();
})();
