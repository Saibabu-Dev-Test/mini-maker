/* Mini Maker v65 · Script → Storyboard → Animation (scene-wise screenplay since v65)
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
  var SKY_KW = [["night", /night|raa?th?i?ri\b|ratri|rathri|రాత్రి|midnight/i], ["sunset", /evening|sunset|saayantram|sayantram|sandhya|సాయంత్రం|dusk/i], ["sky", /morning|day|udayam|podduna|పొద్దున|ఉదయం|afternoon|madhyahnam/i]];
  var PROP_KW = [["car", /\bcar\b|కారు/i], ["bike", /bike|scooter|బైక్/i], ["bus", /\bbus\b|బస్/i], ["auto", /\bauto\b|ఆటో/i], ["train", /train|రైలు/i], ["plane", /plane|flight|విమాన/i], ["boat", /boat|పడవ/i],
    ["tv", /\btv\b|television|టీవీ/i], ["fridge", /fridge|ఫ్రిజ్/i], ["door", /door|thalupu|తలుపు/i], ["clock", /clock|time|gadiyaram|గడియారం/i], ["ntree", /tree|chettu|చెట్టు/i], ["nflow", /flower|puvvu|పువ్వు/i],
    ["crow", /crow|kaaki|కాకి/i], ["peacock", /peacock|nemali|నెమలి/i], ["duck", /duck|బాతు/i], ["bed", /\bbed\b|mancham|మంచం/i], ["table", /table|బల్ల/i], ["chair", /chair|kurchi|కుర్చీ/i]];
  var ACTS = [["", "Talk"], ["Hi", "Hi"], ["Wave", "Wave"], ["Point", "Point"], ["Think", "Think"], ["Nod", "Nod (yes)"], ["Shake head", "Shake head (no)"], ["Laugh", "Laugh"], ["Cry", "Cry"], ["Angry stomp", "Angry"],
    ["Surprised", "Surprised"], ["Scared", "Scared"], ["Shy", "Shy"], ["Clap", "Clap"], ["Celebrate", "Celebrate"], ["Phone call", "Phone call"], ["Walk", "Walk"], ["Dance", "Dance"], ["Sit", "Sit"],
    // v103: sitting on the floor / ground / any surface without a chair (floorsit.js)
    ["Sit on floor", "Sit on floor (cross-legged)"], ["Hug knees", "Sit hugging knees"], ["Kneel", "Kneel"], ["Side sit", "Side sit (legs to one side)"],
    // v80: fight / move actions (real 3D clips in mm3d.js, 2D rig poses in index.html)
    ["Run", "🏃 Run"], ["Punch", "👊 Punch"], ["Punch R", "👊 Blast punch"], ["Kick", "🦵 Kick"], ["Fight", "🥊 Fight"], ["Block", "🛡 Block"], ["Dodge", "Dodge"], ["Hit", "Hit (gets hit)"], ["Fall down", "Fall down"]];
  if (window.MMPOW) window.MMPOW.GROUPS.forEach(function (g) { var ic = g[0] === "Jumps" ? "🦘 " : g[0] === "Sky powers" ? "🦸 " : "⚡ "; g[1].forEach(function (a) { ACTS.push([a, ic + a]); }); });
  /* v63: body actions are read ONLY from written stage directions (action lines, "(…)" / "[…]" / "*…*" inside a line, or
     "Name (doing): …"), never from what a character says. Verb forms / whole words only (no "are", "call" in "recall", "there"). */
  var TB = "(?:^|[\\s.,!?;:()\\[\\]\"'-])";
  function TE(src) { return new RegExp(TB + src); }
  var ACT_KW = [
    // v80: fight / move words (English, Tenglish, Telugu) -> real 3D actions
    ["Hit", /\b(is|gets|got|was) (hit|punched|kicked|struck)\b|\bdebba ?(tini|tinnadu|tagil)/i],
    ["Kick", /\bkick(s|ed|ing)?\b|\bthann(adu|indi|utadu|utundi|u|i)\b/i, TE("తన్న")],
    ["Punch R", /\bblast(s|ed|ing)?\b(?! off)|\bshoot(s|ing)?\b|\bzap(s|ped)?\b|\bfires? (at|a|an)\b/i],
    ["Punch", /\bpunch(es|ed|ing)?\b|\bhits?\b|\bstrikes?\b|\bsmash(es|ed)?\b|\bslaps?\b|\bgudd(u|adu|indi|utadu|uthadu|utundi|uthundi|esadu|esindi|aadu|ataadu)\b|\bkott(u|adu|indi|utadu|uthadu|utundi|uthundi|esadu|esindi|aadu)\b/i, TE("(గుద్ద|కొట్ట)")],
    ["Fight", /\bfight(s|ing)?\b|\bfought\b|\battack(s|ed|ing)?\b|\bbattles?\b|\bpotla(du|ta|adu|duthunnaru)|\bkotlata/i, TE("(పోట్లా|యుద్ధ)")],
    ["Dodge", /\bdodg(e|es|ed|ing)\b/i], ["Block", /\bblocks? (the|his|her|a)\b/i],
    ["Fall down", /\bfalls? (down|over)\b|\bfell\b|\bcollaps|\bknocked (down|out)\b|\bpad(ipoyadu|ipoyindi|ipotadu)\b/i, TE("పడిపో")],
    ["Run", /\bru(n|ns|nning)\b|\bran\b|\bsprint|\bdash(es|ed)\b|\bparige(tt|t)(u|adu|indi|utadu|utundi|uthu)/i, TE("(పరిగెత్త|పరుగు)")],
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
    // v103: floor sitting words first (cross-legged, on the floor / ground / grass, nela meeda, kneels…)
  ].concat(window.MMFLOOR ? window.MMFLOOR.KW : []).concat([
    ["Sit", /\bsit(s|ting)?( down)?\b|\bsat( down)?\b|\bk(oo|u)rchun/i, TE("కూర్చు")],
    ["Walk", /\bwalk(s|ed|ing)?\b|\bnadu(stu|stadu|stundi|stunnadu)\b|\bnadich/i, TE("(నడుస్త|నడిచ)")]
  ]);
  function kwHit(k, t) { return k[1].test(t) || (k[2] ? k[2].test(t) : false); }
  // pull the written stage directions out of a dialogue line: "(jumps)", "[jumps]", "*jumps*"; the rest is what is said
  function splitDir(text) {
    var dir = [];
    var said = String(text || "").replace(/\(([^()]*)\)|\[([^\[\]]*)\]|\*([^*]+)\*/g, function (m, a, b, c) { var x = (a || b || c || "").trim(); if (x) dir.push(x); return " "; }).replace(/\s+/g, " ").trim();
    return { said: said, dir: dir.join("; ") };
  }
  var SHOTS = [["wide", "Wide"], ["full", "Full"], ["mid", "Mid"], ["close", "Close-up"], ["xclose", "Extreme close"]];
  // v84: a movie camera move for the line (3D): the Auto Director's camera shots, written as camera keys when the scene is built
  var CAMSH = [["", "Static"], ["dolly_in", "Dolly in"], ["orbit", "Orbit around"], ["crane", "Crane shot"], ["over_shoulder", "Over the shoulder"], ["close_up", "Close-up"], ["wide", "Wide shot"], ["dutch_tilt", "Dutch tilt"], ["tracking", "Tracking"], ["push_in", "Push in"], ["pull_out", "Pull out"], ["low_angle", "Low angle (hero)"], ["high_angle", "High angle"]];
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
    var F = /^(karen|mary|sarah|emma|lisa|anna|kate|jane|susan|linda|rachel|laura|amy|alice|julia|emily|olivia|sophia|grace|lucy|ella|chloe|hannah|jessica|jennifer|nancy|helen|ruth|maria|monica|sophie|zoe|sita|seetha|gita|geetha|priya|lakshmi|radha|anjali|kavya|divya|sneha|pooja|swathi|swati|anu|meena|rani|latha|padma|sravani|keerthi|deepika|bhavya|harika|mounika|navya|ramya|sindhu|uma|vani|jyothi|rekha|sowmya|lalitha|parvathi|durga|ganga|savitri|janaki|nisha|riya|tara|maya|asha)/;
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
  function guessAct(text) { text = String(text || ""); if (!text.trim()) return ""; var pw = window.MMPOW && window.MMPOW.guess(text); if (pw) return pw; for (var i = 0; i < ACT_KW.length; i++) if (kwHit(ACT_KW[i], text)) return window.MMFLOOR ? window.MMFLOOR.refine(ACT_KW[i][0], text) : ACT_KW[i][0]; return ""; }
  function guessShot(text, i, n) {
    if (/cry|angry|kopam|scared|bhayam|ఏడు|కోపం|భయం|love|prema|ప్రేమ|shock/i.test(text)) return "close";
    if (i === 0) return "full";
    if (/!/.test(text)) return "mid";
    if (/\?|ela|enti|endi|ఏంటి|ఎలా/.test(text)) return "mid";
    return i % 2 ? "mid" : "full";
  }
  function first(kws, txt, def) { for (var i = 0; i < kws.length; i++) if (kws[i][1].test(txt)) return kws[i][0]; return def; }

  /* ---------- state ---------- */
  // v65: ST.scenes is the list of scene boxes. Each scene keeps its own screenplay text (src) and what was read from it.
  var ST = { text: "", cast: [], scenes: [], mode3d: true, style: "box", voice: true, lang: "en", av: 63 };
  var EMOS = ["Normal", "Happy", "Sad", "Angry", "Surprised", "Crying", "Laughing", "Scared", "Shy"];
  var IAUD = new Map(); // script line -> recorded / uploaded voice (this session)
  try { var sv = JSON.parse(localStorage.getItem("mm-script") || "null"); if (sv && typeof sv === "object") ST = Object.assign(ST, sv); } catch (e) {}
  var svT = 0;
  function save() { if (svT) { clearTimeout(svT); svT = 0; } try { localStorage.setItem("mm-script", JSON.stringify(ST)); } catch (e) {} }
  function saveSoon() { if (svT) clearTimeout(svT); svT = setTimeout(save, 500); }
  // v63: storyboards saved by older versions guessed actions from dialogue words; read them again from stage directions only
  if (ST.av !== 63 && ST.av !== 65) { (ST.scenes || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (it.actU) return; if (it.kind === "line") it.act = guessAct(it.dir || ""); else if (it.kind === "action") it.act = guessAct(it.text); }); }); ST.av = 63; save(); }
  // v61: the content language is saved per project (HSlang); the Script tab's selector is the same setting
  function lg0() { return (window.HSlang && window.HSlang.get()) || ST.lang || "en"; }
  function castOf(name) { var k = String(name || "").toLowerCase(); for (var i = 0; i < ST.cast.length; i++) if (ST.cast[i].name.toLowerCase() === k) return ST.cast[i]; return null; }

  var SAMPLE = "FADE IN:\n\nINT. AN OFFICE - DAY\n\nWe're inside the Boords office. JAMES, KAREN, LUKE, MARCO and TOM are seated around the conference table.\n\nTOM (V.O.)\nBeing summoned to the conference room never ends well. What's el jefe got to say this time?\n\nJAMES\nThanks for joining me here, team. ... Like I always say...\n\nKAREN/LUKE/MARCO/TOM\n(enthusiastically)\nTeamwork makes the dream work!\n\nJAMES\nYes, quite. So I wanted to demonstrate my gratitude with a small gift...\n\nMARCO\nThere's really no need for gifts, James.\n\nKaren, Luke and Marco become aware of a rustling in the corner. The noise is coming from a large cardboard box. They look at each other, confused. Tom looks stoic.\n\nINT. AN OFFICE - DAY\n\nA long beat, then Marco walks towards the cardboard box with a look of fear and resignation on his face. He lifts open a flap and peeks inside.\n\nJAMES\nCareful, Marco! They might be a little peckish.\n\nKAREN\nPeckish? What on earth is in there?\n\nJAMES\nBaby alligators! I got you all a baby alligator!\n\nFADE OUT.";
  var SAMPLE_TE = "INT. ILLU - NIGHT\n\nRAVI is sitting on the sofa. SITA walks in.\n\nRAVI\n(happy)\nEla unnav ra?\n\nSITA\n(worried)\nNenu baane unna... kani office lo chala pani undi.\n\nRAVI\nParledu, repu chuddam.";

  /* ---------- screenplay reading (v65) ----------
     Standard screenplay: FADE IN: / INT. PLACE - DAY / action paragraphs / CHARACTER (centred caps, (V.O.) (O.S.) KAREN/LUKE)
     / (parenthetical) / dialogue / CUT TO: / FADE OUT. Old "SCENE 1: Park, morning", "Ravi: line" and "(Ravi jumps)" still work. */
  var HEAD_RE = /^(?:INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E\.?|INT\.|EXT\.|EST\.)\s*(.*)$/i, HEAD_RE2 = /^(?:INT|EXT)\s+(.+)$/, HEAD_OLD = /^(?:scene|సీన్|దృశ్యం)(?![a-z])\s*\d*\s*[:.\-–)]?\s*(.*)$/i, HEAD_OLD2 = /^(?:seen|sc)\s*(?:\d+\s*[:.\-–)]?|[:.\-–)])\s*(.*)$/i;
  var TRANS_RE = /^(?:>\s*)?(FADE IN|FADE OUT|FADE TO BLACK|FADE TO WHITE|FADE OUT TO BLACK|CUT TO BLACK|CUT TO|SMASH CUT TO|MATCH CUT TO|JUMP CUT TO|HARD CUT TO|DISSOLVE TO|DISSOLVE|BACK TO)\s*[:.]?\s*$/i;
  function headOf(L) {
    var m;
    if (/^\.[A-Za-z\u0C00-\u0C7F]/.test(L)) return { kind: "sp", body: L.slice(1).trim(), io: "" }; // fountain forced heading
    if ((m = L.match(HEAD_RE)) || (m = L.match(HEAD_RE2))) return { kind: "sp", body: m[1].trim(), io: /^EXT/i.test(L) && !/^EXT\.?\s*\/\s*INT/i.test(L) ? "ext" : /^(INT|I\/E)/i.test(L) ? "int" : "" };
    if ((m = L.match(HEAD_OLD)) || (m = L.match(HEAD_OLD2))) return { kind: "old", body: m[1].trim(), io: "" };
    return null;
  }
  function transOf(L) { var m = L.match(TRANS_RE); if (m) return m[1].toUpperCase(); if (/^[A-Z ]{3,}TO:$/.test(L)) return "CUT TO"; if (/^>.*[^<]$/.test(L)) return "CUT TO"; return null; }
  var EXT_RE = /^(V\.?\s?O\.?|O\.?\s?S\.?|O\.?\s?C\.?|CONT'?D|CONT\.?|off|off screen|on phone|on the phone|filtered|voice over)$/i;
  var CAPSTOP = /^(INT|EXT|DAY|NIGHT|CUT|FADE|IN|OUT|TO|VO|OS|OC|OK|TV|CEO|POV|SFX|VFX|THE|A|AN|AND|OR|I|CONTD|CONT'D|BOOM|BAM|WOW|HQ|ID|USA|UK|AM|PM|CCTV|SMS|DJ|MRI|CPU|PC|LATER|CONTINUOUS|MORNING|EVENING|END|ON|OF|AT|BACK|UP|NO|YES|HEY|OH|ALL)$/;
  function isCapsName(n) { var l = n.replace(/[^A-Za-z]/g, ""); return l.length >= 2 && n === n.toUpperCase() && /[A-Z]/.test(n); }
  function normName(n) {
    n = String(n || "").replace(/\s+/g, " ").trim(); if (!n) return n;
    if (isCapsName(n)) n = n.toLowerCase().replace(/(^|[\s.\-'])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
    return n.charAt(0).toUpperCase() + n.slice(1);
  }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function nameRe(n) { try { return new RegExp("(^|[^\\p{L}])" + escRe(n) + "(?![\\p{L}])", "iu"); } catch (e) { return new RegExp("(^|[^A-Za-z])" + escRe(n) + "(?![A-Za-z])", "i"); } }
  // a CHARACTER cue: caps name(s) on its own line, optional (V.O.)/(O.S.)/(delivery), followed directly by dialogue
  function cueOf(L, next, known) {
    var forced = L.charAt(0) === "@"; if (forced) L = L.slice(1).trim();
    var m = L.match(/^([^()\[\]:：!?,;"]+?)\s*((?:\([^)]*\)\s*)*)\^?$/); if (!m) return null;
    var nm = m[1].trim(), parts = nm.split(/\s*(?:\/|&)\s*/).filter(Boolean);
    if (!parts.length || nm.length > 40) return null;
    var okCaps = parts.every(function (p) { return isCapsName(p) && p.split(/\s+/).length <= 4 && !CAPSTOP.test(p.replace(/[^A-Za-z']/g, "")) && !/\d/.test(p); });
    var okKnown = parts.every(function (p) { return known && known(p); });
    if (!forced && !okCaps && !okKnown) return null;
    if (!next || headOf(next) || transOf(next)) return null;
    var ext = "", dlv = [];
    (m[2].match(/\(([^)]*)\)/g) || []).forEach(function (g) { var x = g.slice(1, -1).trim(); if (EXT_RE.test(x)) { if (!/^cont/i.test(x)) ext = /^o\.?\s?s|^off|^o\.?\s?c/i.test(x) ? "O.S." : "V.O."; } else if (x) dlv.push(x); });
    return { names: parts.map(normName), ext: ext, dlv: dlv.join("; ") };
  }
  // tokens: head, trans, cue, par, dia, sdir (old "(Ravi waves)"), old ("Ravi: line"), act, blank
  function lex(src, known) {
    var lines = String(src || "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n"), out = [], dlg = false;
    function nextOf(i) { var n = lines[i + 1]; return n == null ? "" : n.trim(); }
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i].trim();
      if (!L) { out.push({ k: "blank" }); dlg = false; continue; }
      if (L.charAt(0) === "!") { out.push({ k: "act", text: L.slice(1).trim() }); dlg = false; continue; }
      var tr = transOf(L); if (tr && !dlg) { out.push({ k: "trans", text: tr, raw: L }); continue; }
      var hd = headOf(L); if (hd && !dlg) { out.push({ k: "head", text: hd.body, io: hd.io, kind: hd.kind, raw: L }); continue; }
      if (dlg) { if (/^\(.*\)$/.test(L)) out.push({ k: "par", text: L.slice(1, -1).trim() }); else out.push({ k: "dia", text: L }); continue; }
      var cu = cueOf(L, nextOf(i), known); if (cu) { cu.k = "cue"; cu.raw = L; out.push(cu); dlg = true; continue; }
      if (/^[(\[](.*)[)\]]$/.test(L)) { out.push({ k: "sdir", text: L.slice(1, -1).trim() }); continue; }
      var d = L.match(/^([^:：]{1,28}?)\s*[:：]\s*(.+)$/);
      if (d && !/^https?$/i.test(d[1]) && !/\d/.test(d[1]) && splitDir(d[1]).said.split(/\s+/).length <= 4) { out.push({ k: "old", name: d[1], text: d[2], raw: L }); continue; }
      out.push({ k: "act", text: L });
    }
    return out;
  }
  // split a full script into scene texts at each heading (FADE IN before a heading goes with that scene)
  function splitScenes(text) {
    var lines = String(text || "").replace(/\r\n?/g, "\n").split("\n"), chunks = [], cur = [];
    lines.forEach(function (raw) {
      var L = raw.trim();
      if (L && headOf(L)) {
        var carryL = [];
        while (cur.length && (!cur[cur.length - 1].trim() || /^FADE IN/i.test(cur[cur.length - 1].trim()))) carryL.unshift(cur.pop());
        if (cur.some(function (x) { return x.trim() && !transOf(x.trim()); })) chunks.push(cur.join("\n").trim());
        else carryL = cur.concat(carryL);
        cur = carryL.filter(function (x, i) { return x.trim() || i > 0; });
      }
      cur.push(raw);
    });
    if (cur.some(function (x) { return x.trim(); })) {
      if (!cur.some(function (x) { return x.trim() && !transOf(x.trim()); }) && chunks.length) chunks[chunks.length - 1] += "\n\n" + cur.join("\n").trim();
      else chunks.push(cur.join("\n").trim());
    }
    return chunks;
  }
  // delivery in a parenthetical -> face expression (Tenglish words too)
  var DLV = [["Laughing", /laugh|giggl|chuckl|navv/i], ["Crying", /\bcr(y|ies|ying)|tear|sob|weep|edu(stu|pu)|edch/i], ["Happy", /enthusias|excit|happ|cheer|joy|smil|glad|delight|santhosh|khush|haayi/i],
    ["Sad", /\bsad|sorrow|upset|disappoint|gloom|badha|dukh/i], ["Angry", /angr|furious|shout|yell|scream|annoy|irritat|rage|kopa|kop/i], ["Scared", /worr|nervous|anxious|scared|afraid|fear|panic|terrif|bhay|tens/i],
    ["Surprised", /surpris|shock|amaz|stunn|confus|astonish|ashcharya/i], ["Shy", /\bshy|blush|sigg/i], ["Normal", /calm|flat|deadpan|stoic|plain/i]];
  function dlvEmo(t) { t = String(t || ""); if (!t) return ""; for (var i = 0; i < DLV.length; i++) if (DLV[i][1].test(t)) return DLV[i][0]; return ""; }
  function emptyScene(id) { return { sid: id || sidNew(), src: "", head: "", items: [], who: [], wear: {}, props: [], on: {}, looks: [], place: "park", sky: "sky", open: true }; }
  function sidNew() { return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function addCast(n) {
    var c = castOf(n); if (c) return c;
    var ty = guessType(n), i = ST.cast.length;
    c = { name: n, type: ty, clothes: guessClothes(n, ty), skin: SKIN[i % SKIN.length], col: TOPS[i % TOPS.length], bot: BOTS[i % BOTS.length] };
    // v75: a Cast library hero or a Team Shakti hero keeps their own body type, costume and powers
    var hf = window.MMTEAM && window.MMTEAM.heroFor(n);
    if (hf) { c.type = hf.type || c.type; c.hero = JSON.parse(JSON.stringify(hf.hero)); if (hf.powers) c.powers = hf.powers.slice(); }
    var pl = window.MMTEAM && window.MMTEAM.lookFor && window.MMTEAM.lookFor(n); if (pl) { c.type = pl.type || c.type; c.clothes = "casual"; c.skin = pl.skin; c.col = pl.topCol; c.bot = pl.botCol; } // v106: photo character by name
    ST.cast.push(c); return c;
  }
  // read one scene box. prev = the scene before it (place / sky carry forward when there is no heading)
  function parseScene(src, prev) {
    var names = [], known = function (p) { var k = normName(p).toLowerCase(); return ST.cast.some(function (c) { return c.name.toLowerCase() === k; }) || names.some(function (x) { return x.toLowerCase() === k; }); };
    function addN(n) { n = normName(n); if (!n) return n; var k = n.toLowerCase(); for (var i = 0; i < names.length; i++) if (names[i].toLowerCase() === k) return names[i]; var c = castOf(n); n = c ? c.name : n; names.push(n); return n; }
    var toks = lex(src, known), s = { src: src, head: "", items: [], note: "", pres: [], fin: 0, fout: 0, io: "" };
    // pass 1: every name (speakers, CAPS introductions in action) so action lines can find them
    toks.forEach(function (t) {
      if (t.k === "cue") t.names = t.names.map(addN);
      else if (t.k === "old") { var ns = splitDir(t.name).said; t.nm = addN(ns || t.name.trim()); }
      else if (t.k === "act") { var re = /(^|[^A-Za-z'])([A-Z][A-Z'\-]+)(?![A-Za-z])/g, m; t.intro = []; while ((m = re.exec(t.text))) { var w = m[2].replace(/'S$/, ""); if (w.length >= 2 && !CAPSTOP.test(w.replace(/'/g, ""))) t.intro.push(addN(w)); } }
    });
    var all = names.concat(ST.cast.map(function (c) { return c.name; })).filter(function (n, i, a) { return a.indexOf(n) === i; });
    var res = all.map(function (n) { return [n, nameRe(n)]; });
    function pres(n) { if (n && s.pres.indexOf(n) < 0) s.pres.push(n); }
    var cur = null, seg = null, lastSubj = [], para = [];
    function endSeg() {
      if (!seg || !cur) { seg = null; return; }
      var sp = splitDir(seg.text.trim()); if (!sp.said && !sp.dir) { seg = null; return; }
      var it = { kind: "line", who: cur.names[0], text: sp.said || seg.text.trim() }, dirs = [seg.dlv, sp.dir].filter(Boolean).join("; ");
      if (cur.names.length > 1) it.whos = cur.names.slice();
      if (dirs) it.dir = dirs; if (seg.dlv) it.dlv = seg.dlv; if (cur.ext) it.ext = cur.ext;
      s.items.push(it); s.note += " " + it.text; seg = null;
    }
    function endPara() {
      if (!para.length) return;
      var text = para.join(" "), sents = text.split(/(?<=[.!?])\s+/); para = [];
      s.note += " " + text;
      sents.forEach(function (st) {
        if (!st.trim()) return;
        var hits = []; res.forEach(function (r) { var m = st.match(r[1]); if (m) hits.push([r[0], m.index + m[1].length]); });
        hits.sort(function (a, b) { return a[1] - b[1]; });
        hits.forEach(function (h) { pres(h[0]); });
        var act = guessAct(st), subj = [];
        if (act) {
          var ki = Infinity; ACT_KW.forEach(function (k) { if (k[0] !== act) return; [k[1], k[2]].forEach(function (r) { if (!r) return; var m = st.match(r); if (m && m.index < ki) ki = m.index; }); });
          subj = hits.filter(function (h) { return h[1] < ki; }).map(function (h) { return h[0]; });
          if (!subj.length && hits.length) subj = [hits[0][0]];
          if (!subj.length && /^(he|she|they|it|both|all)\b/i.test(st)) subj = lastSubj.slice();
        }
        if (hits.length) lastSubj = act ? subj : [hits[0][0]];
        var it = { kind: "action", text: st.trim(), act: act || "" };
        if (subj.length) { it.who = subj[0]; if (subj.length > 1) it.whos = subj; } else if (hits.length) it.who = hits[0][0];
        s.items.push(it);
      });
    }
    toks.forEach(function (t) {
      if (t.k !== "act") endPara();
      if (t.k === "blank") { endSeg(); cur = null; return; }
      if (t.k === "head") { endSeg(); cur = null; if (!s.head) { s.head = t.raw; s.hbody = t.text; s.io = t.io; } return; }
      if (t.k === "trans") {
        endSeg(); cur = null;
        if (/^FADE IN/.test(t.text)) { if (!s.items.length) s.fin = 1; }
        else if (/^FADE (OUT|TO)|TO BLACK/.test(t.text)) s.fout = 1.2;
        else if (/^DISSOLVE/.test(t.text)) { s.fout = 0.5; s.xd = 1; }
        return;
      }
      if (t.k === "cue") { endSeg(); cur = { names: t.names, ext: t.ext }; seg = { text: "", dlv: t.dlv }; return; }
      if (t.k === "par") { if (!cur) return; var pdl = seg ? seg.dlv : ""; if (seg && seg.text.trim()) { endSeg(); pdl = ""; } seg = { text: "", dlv: [pdl, t.text].filter(Boolean).join("; ") }; return; }
      if (t.k === "dia") { if (!cur) return; if (!seg) seg = { text: "", dlv: "" }; seg.text += " " + t.text; return; }
      endSeg(); cur = null;
      if (t.k === "sdir") {
        var it2 = { kind: "action", text: t.text, act: guessAct(t.text) };
        res.forEach(function (r) { if (!it2.who && r[1].test(t.text)) it2.who = r[0]; });
        s.items.push(it2); s.note += " " + t.text; if (it2.who) pres(it2.who); return;
      }
      if (t.k === "old") {
        var nmS = splitDir(t.name), sp = splitDir(t.text), dirs = [nmS.dir, sp.dir].filter(Boolean).join("; ");
        var ln0 = { kind: "line", who: t.nm, text: sp.said || t.text.trim() }; if (dirs) { ln0.dir = dirs; ln0.dlv = dirs; }
        s.items.push(ln0); s.note += " " + t.text; return;
      }
      if (t.k === "act") { (t.intro || []).forEach(pres); para.push(t.text); }
    });
    endSeg(); endPara();
    if (prev && prev.xd && !s.fin) s.fin = 0.5;
    // same place as the scene before (or no heading at all) = the same people are still there, in the same spots
    var locK = function (h) { return String(h || "").split(/\s[-–—]\s|,/)[0].trim().toLowerCase(); };
    if (prev && prev.who && (!s.head || locK(s.hbody) === locK(prev.hbody))) { var stay = prev.who.filter(function (n) { return (prev.off || []).indexOf(n) < 0; }); s.pres = stay.concat(s.pres.filter(function (n) { return stay.indexOf(n) < 0; })); }
    // place + time of day: heading first, then the scene before (carry forward), then the words of the scene
    var hb = s.hbody != null ? s.hbody : s.head, hp = first(PLACE_KW, hb, null), hsk = first(SKY_KW, hb.replace(/^.*?[-–—,]\s*(?=[^-–—,]*$)/, ""), null) || first(SKY_KW, hb, null);
    if (/CONTINUOUS|LATER|SAME|MOMENTS/i.test(hb) && prev) hsk = hsk || prev.skyT;
    var place = hp || (s.io === "int" ? "home" : s.io === "ext" ? (prev && !ENV_IN[prev.place] ? prev.place : "park") : null) || (prev && !s.head ? prev.place : null) || first(PLACE_KW, s.note, "park");
    var skyT = hsk || (prev && (!s.head || /CONTINUOUS|LATER|SAME/i.test(hb)) ? prev.skyT : null) || first(SKY_KW, s.note, "sky");
    var sky = skyT;
    if (ENV_IN[place] && sky === "sky") sky = "white";
    s.place = place; s.sky = sky; s.skyT = skyT;
    var nxt = { sky: "sunset", sunset: "night", night: "sky", white: "night", black: "sky", green: "sky" };
    s.looks = [{ place: place, sky: sky }, { place: place, sky: nxt[sky] }, { place: ALT[place] || "home", sky: sky }];
    s.pick = 0;
    if (!s.head) s.head = s.items.length ? "Scene" : "";
    // who is in the scene: introduced / mentioned in action, then speakers. Voice-only speakers are not on screen.
    var who = s.pres.slice(), spk = {}, vo = {};
    s.items.forEach(function (it) { if (it.kind !== "line") return; (it.whos || [it.who]).forEach(function (n) { if (who.indexOf(n) < 0) who.push(n); spk[n] = 1; if (!it.ext) vo[n] = 0; else if (vo[n] == null) vo[n] = 1; }); });
    s.items.forEach(function (it) { if (it.kind === "action") (it.whos || (it.who ? [it.who] : [])).forEach(function (n) { if (who.indexOf(n) < 0) who.push(n); }); });
    s.who = who; s.off = who.filter(function (n) { return vo[n] === 1 && s.pres.indexOf(n) < 0; });
    s.wear = {}; who.forEach(function (n) { var c = addCast(n); s.wear[n] = c.clothes; });
    // v75 costume words: "Vajra suits up" / "in her hero suit" = hero costume on; "in plain clothes" / "takes off his mask" = off
    s.hon = {}; s.items.forEach(function (it) {
      var tx = it.kind === "action" ? it.text : it.dir || "", ws = it.whos || (it.who ? [it.who] : []); if (!tx || !ws.length) return;
      var on = /suits? up|suit-up|puts? on (his|her|their) (mask|suit|costume|cape)|in (his|her|their)? ?(hero |super ?hero )?(suit|costume)|transforms? into|hero mode/i.test(tx);
      var off = /plain clothes|civilian|normal clothes|takes? off (his|her|their) (mask|suit|costume)|out of (his|her|their)? ?(suit|costume)|secret identity/i.test(tx);
      if (on || off) ws.forEach(function (n) { s.hon[n] = off ? false : true; });
    });
    if (!Object.keys(s.hon).length) delete s.hon;
    var li = 0; s.items.forEach(function (it) { if (it.kind === "line") { it.act = guessAct(it.dir || ""); it.emo = dlvEmo(it.dlv) || guessEmo(it.text); it.shot = guessShot(it.text, li, s.items.length); if (/whisper|softly|quietly|under (his|her) breath|nemmadiga|gusagusa/i.test(it.dlv || "")) it.vol = 0.55; else if (/shout|yell|scream|gattiga/i.test(it.dlv || "")) it.vol = 1.4; li++; } });
    var keys = (window.HSobjDefs || {}), sug = [];
    PROP_KW.forEach(function (p) { if (p[1].test(s.note) && keys[p[0]] && sug.indexOf(p[0]) < 0) sug.push(p[0]); });
    var kw = sug.length;
    (PROPS[place] || []).forEach(function (p) { if (keys[p] && sug.indexOf(p) < 0) sug.push(p); });
    s.props = sug.slice(0, 6); s.on = {}; s.props.forEach(function (p, i) { s.on[p] = i < kw + 2; });
    return s;
  }
  var ENV_IN = { home: 1, office: 1, kitchen: 1, bedroom: 1 };
  // whole text -> scenes (also the public API, used by tests)
  function parse(text) {
    var scenes = [], prev = null;
    splitScenes(text).forEach(function (ch) { var s = parseScene(ch, prev); if (s.items.length || s.head) { scenes.push(s); prev = s; } });
    return { scenes: scenes, cast: ST.cast };
  }
  // remove cast members no scene uses any more
  function pruneCast() { var used = {}; ST.scenes.forEach(function (s) { (s.who || []).forEach(function (n) { used[n.toLowerCase()] = 1; }); }); ST.cast = ST.cast.filter(function (c) { return used[c.name.toLowerCase()]; }); }
  // read box k again from its text; keeps the scene id, picked look, clothes, props and per-line settings
  function reparse(k) {
    var o = ST.scenes[k]; if (!o) return null;
    var prev = k > 0 ? ST.scenes[k - 1] : null, s = parseScene(o.src || "", prev && prev.items && prev.items.length ? prev : null);
    s.sid = o.sid || sidNew(); s.open = o.open;
    if (o.items && o.items.length) carry([o], [s]);
    if (o.pickU && o.head === s.head) { s.place = o.place; s.sky = o.sky; s.pickU = 1; s.looks[0] = { place: s.place, sky: s.sky }; }
    if (o.wear) Object.keys(s.wear).forEach(function (n) { if (o.wear[n] != null) s.wear[n] = o.wear[n]; });
    if (o.place === s.place && o.on) s.props.forEach(function (p) { if (o.on[p] != null) s.on[p] = o.on[p]; });
    ST.scenes[k] = s; pruneCast(); return s;
  }
  // v65: storyboards from before v65 (one big text) become scene boxes
  (function migrate() {
    ST.scenes = Array.isArray(ST.scenes) ? ST.scenes : [];
    if (ST.scenes.some(function (s) { return s && s.src != null; })) { ST.scenes.forEach(function (s) { if (!s.sid) s.sid = sidNew(); if (s.src == null) s.src = ""; }); ST.av = 65; return; }
    var ch = splitScenes(ST.text || "");
    if (ST.scenes.length && ch.length === ST.scenes.length) ST.scenes.forEach(function (s, i) { s.src = ch[i]; s.open = false; if (!s.sid) s.sid = sidNew(); });
    else if (ch.length) { ST.scenes = ch.map(function (c) { var e = emptyScene(); e.src = c; e.open = false; return e; }); ST.scenes.forEach(function (s, i) { reparse(i); }); }
    if (!ST.scenes.length) ST.scenes = [emptyScene()];
    ST.av = 65;
  })();

  /* ---------- character look ---------- */
  function outfitO(c, clothes, hon) {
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
    var chero = hon === false ? null : c.hero && typeof c.hero === "object" ? c.hero : hon ? ((window.MMTEAM && window.MMTEAM.heroFor(c.name)) || {}).hero || { suit: "hero", suitCol: "#1565c0", suitAcc: "#ffd600", emblem: "star", embCol: "#ffd600", cape: "on", capeCol: "#c62828", mask: "eye", maskCol: "#1565c0" } : null;
    // v106: a photo character (Cast library, face.js) keeps its own look and face; written clothes other than casual still change the top
    var lk = c.look || (window.MMTEAM && window.MMTEAM.lookFor && window.MMTEAM.lookFor(c.name));
    if (lk) { var keep = o; o = JSON.parse(JSON.stringify(lk)); if (k !== "casual") { o.top = keep.top; o.bottom = keep.bottom; o.shoes = keep.shoes; o.outfit = keep.outfit; o.topCol = keep.topCol; o.botCol = keep.botCol; } if (ty && ty !== lk.type && c.typePk) o.type = ty; }
    if (chero) Object.keys(chero).forEach(function (q) { if (/^(suit|suitCol|suitAcc|emblem|embTxt|embCol|cape|capeCol|mask|maskCol|hair|hairCol|beard|mustache|glasses)$/.test(q)) o[q] = chero[q]; }); // v71 cast costume (Auto Director)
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
        window.chars = s.who.map(function (n, i) { var c = castOf(n) || { name: n, type: "man", skin: SKIN[0], col: TOPS[0], bot: BOTS[0] }; return { name: n, o: outfitO(c, s.wear[n], s.hon && s.hon[n]), a: tt - 0.5, b: tt + 0.5, x: pos[i], y: 0.95, sz: 100, act: "Idle", acts: [], face: faceAt(pos[i]), shot: "wide", op: 1 }; });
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

  /* ---------- UI (v65: one writing box per scene) ---------- */
  var root = $("scriptbox");
  var DET = {}; // scene ids whose "Scene details" are open
  // the formatted (screenplay-looking) view of a scene's text
  function fmt(src) {
    var known = function (p) { return !!castOf(normName(p)); };
    return lex(src, known).map(function (t) {
      if (t.k === "blank") return "";
      if (t.k === "head") return '<p class="sp-h">' + esc(t.raw.toUpperCase()) + "</p>";
      if (t.k === "trans") return '<p class="sp-t">' + esc(t.raw.toUpperCase()) + "</p>";
      if (t.k === "cue") return '<p class="sp-c">' + esc(t.raw.replace(/^@/, "")) + "</p>";
      if (t.k === "par") return '<p class="sp-p">(' + esc(t.text) + ")</p>";
      if (t.k === "dia") return '<p class="sp-d">' + esc(t.text) + "</p>";
      if (t.k === "old") return '<p class="sp-o"><b>' + esc(t.name) + ":</b> " + esc(t.text) + "</p>";
      if (t.k === "sdir") return '<p class="sp-a"><i>(' + esc(t.text) + ")</i></p>";
      return '<p class="sp-a">' + esc(t.text) + "</p>";
    }).join("");
  }
  function sceneSpan(s) { var h = H(); if (!h || !s.sid) return null; var cl = h.clips(), st = h.starts(); for (var i = 0; i < cl.length; i++) if (cl[i].ssc === s.sid) return [st[i], st[i] + h.cdur(cl[i])]; return null; }
  function mmss(t) { t = Math.max(0, Math.round(t || 0)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  var PH = "INT. PLACE - DAY\n\nAction: who is here and what they do.\n\nRAVI\n(happy)\nYour line here.";
  function boxHTML(s, si) {
    var sp = sceneSpan(s), st = sp ? (s.dirty ? "✎ edited · rebuild to update" : "✓ in video · " + mmss(sp[0]) + "–" + mmss(sp[1])) : (s.src || "").trim() ? "not built yet" : "empty";
    var h = '<div class="x-scbox' + (sp ? " is-built" : "") + '" id="scb' + si + '"><div class="x-scbh"><b>Scene ' + (si + 1) + '</b><span class="x-scst">' + esc(st) + "</span></div>";
    if (s.head && s.head !== "Scene") h += '<p class="x-schd">' + esc(s.head) + (s.who && s.who.length ? " · " + esc(s.who.join(", ")) : "") + "</p>";
    if (s.open || !(s.src || "").trim()) {
      h += '<textarea class="x-scta" data-src="' + si + '" spellcheck="false" rows="9" placeholder="' + esc(si ? PH.replace("INT. PLACE - DAY", "INT. PLACE - NIGHT") : PH) + '">' + esc(s.src || "") + "</textarea>";
      var pcast = (window.MMTEAM && window.MMTEAM.cast ? window.MMTEAM.cast() : []).filter(function (c) { return c.look && !castOf(c.name); }); // v106: photo characters from the Cast library
      if (ST.cast.length || pcast.length) h += '<div class="x-scchips"><span>Insert</span>' + ST.cast.slice(0, 12).concat(pcast.slice(0, 8)).map(function (c) { return '<button type="button" class="x-scchip" data-ins="' + si + "|" + esc(c.name.toUpperCase()) + '">' + esc(c.name.toUpperCase()) + "</button>"; }).join("") +
        '<button type="button" class="x-scchip" data-ins="' + si + '|INT. ">INT.</button><button type="button" class="x-scchip" data-ins="' + si + '|EXT. ">EXT.</button><button type="button" class="x-scchip" data-ins="' + si + '|()">( )</button></div>';
    } else h += '<div class="x-scpv" data-open="' + si + '" role="button" tabindex="0" aria-label="Edit scene ' + (si + 1) + '">' + fmt(s.src) + "</div>";
    h += '<div class="x-row x-scbtns"><button class="x-btn x-btn--go x-btn--small" type="button" data-bld="' + si + '">' + (sp ? "🔄 Rebuild scene" : "🎬 Build scene") + "</button>" +
      '<button class="x-btn x-btn--small" type="button" data-tog="' + si + '">' + (s.open || !(s.src || "").trim() ? "Aa Preview" : "✎ Write") + "</button>" +
      '<button class="x-btn x-btn--small" type="button" data-del="' + si + '" aria-label="Delete scene ' + (si + 1) + '">🗑</button></div>';
    if (s.items && s.items.length) h += '<details class="x-scdet x-scmore" data-det="' + si + '"' + (DET[s.sid] ? " open" : "") + "><summary>Scene details · look, clothes, props, voices</summary>" + (DET[s.sid] ? detailsHTML(s, si) : "") + "</details>";
    return h + "</div>";
  }
  function detailsHTML(s, si) {
    var h = '<p class="x-pill">Suggested looks · tap to pick</p><div class="x-sclooks">' + s.looks.map(function (l, li) { return '<button type="button" class="x-sclook" data-look="' + si + "," + li + '" aria-pressed="' + (s.place === l.place && s.sky === l.sky) + '"><canvas width="240" height="135" data-th="' + si + "," + li + '"></canvas></button>'; }).join("") +
      '<button class="x-btn x-btn--small" type="button" data-more="' + si + '">More looks</button></div>';
    h += '<div class="x-row" style="flex-wrap:wrap"><label class="x-lab">Place <select data-spl="' + si + '">' + opts(PLACES, s.place) + '</select></label><label class="x-lab">Sky / colour <select data-ssk="' + si + '">' + opts(SKIES, s.sky) + "</select></label></div>";
    if (s.who.length) h += '<p class="x-pill">Clothes in this scene</p><div class="x-row" style="flex-wrap:wrap">' + s.who.map(function (n) { return '<label class="x-lab">' + esc(n) + ' <select data-swr="' + si + "|" + esc(n) + '">' + opts(CLOTHES, s.wear[n]) + "</select></label>"; }).join("") + "</div>";
    if (s.props.length) h += '<p class="x-pill">Props suggested</p><div class="x-row" style="flex-wrap:wrap">' + s.props.map(function (p) { return '<button class="x-btn x-btn--small" type="button" data-prop="' + si + "|" + p + '" aria-pressed="' + !!s.on[p] + '">' + esc(propName(p)) + "</button>"; }).join("") + "</div>";
    h += '<p class="x-pill">Storyboard · every line</p><ol class="x-sclines">' + s.items.map(function (it, ii) {
      var who = it.who ? '<b style="color:' + NAMECOL[Math.max(0, ST.cast.indexOf(castOf(it.who))) % NAMECOL.length] + '">' + esc((it.whos || [it.who]).join(" / ")) + "</b> " : "";
      var k = si + "," + ii;
      if (it.kind === "line") {
        var au = IAUD.get(it), rec = recK === k;
        return '<li class="x-sccardl"><div class="x-scgrid">' +
          '<label class="x-lab x-sccell">Character<select data-iwho="' + k + '">' + ST.cast.map(function (c) { return '<option' + (c.name === it.who ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select></label>" +
          '<label class="x-lab x-sccell">Expression<select data-iem="' + k + '">' + EMOS.map(function (e) { return "<option" + (e === (it.emo || "Normal") ? " selected" : "") + ">" + e + "</option>"; }).join("") + "</select></label>" +
          (it.whos ? '<p class="x-pill x-scwide" style="margin:0">Said together: ' + esc(it.whos.join(", ")) + "</p>" : "") + (it.ext ? '<p class="x-pill x-scwide" style="margin:0">' + (it.ext === "V.O." ? "Voice-over (V.O.) · no lip movement" : "Off screen (O.S.) · voice only") + "</p>" : "") +
          '<label class="x-lab x-sccell x-scwide">Dialogue<textarea data-itx="' + k + '" rows="2">' + esc(it.text) + "</textarea></label>" + (it.dir ? '<p class="x-pill x-scwide" style="margin:0">Stage direction: (' + esc(it.dir) + ")</p>" : "") +
          '<label class="x-lab x-sccell">Shot<select data-ish="' + k + '">' + opts(SHOTS, it.shot) + "</select></label>" +
          '<label class="x-lab x-sccell">Camera<select data-icam="' + k + '">' + opts(CAMSH, it.cam || "") + "</select></label>" +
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
    }).join("") + '</ol><button class="x-btn x-btn--small" type="button" data-iadd="' + si + '">＋ Add line</button>';
    return h;
  }
  function settingsHTML() {
    var h = '<details class="x-scdet x-scset"' + (DET.set ? " open" : "") + ' data-set="1"><summary>⚙ Build settings · characters · voices</summary><div class="x-scbar"><p class="x-pill">Build in</p><div class="x-row"><button class="x-btn x-btn--small" type="button" data-scm="3d" aria-pressed="' + !!ST.mode3d + '">Build 3D</button><button class="x-btn x-btn--small" type="button" data-scm="2d" aria-pressed="' + !ST.mode3d + '">Build 2D</button>' +
      '<span style="width:12px"></span><p class="x-pill">Dialogue</p><button class="x-btn x-btn--small" type="button" data-scs="box" aria-pressed="' + (ST.style === "box") + '">Name title box</button><button class="x-btn x-btn--small" type="button" data-scs="bub" aria-pressed="' + (ST.style === "bub") + '">Bubbles</button></div>' +
      '<div class="x-row" style="margin-top:8px;flex-wrap:wrap"><p class="x-pill">AI voice</p><button class="x-btn x-btn--small" type="button" data-scv="1" aria-pressed="' + (ST.voice !== false) + '">🔊 On</button><button class="x-btn x-btn--small" type="button" data-scv="0" aria-pressed="' + (ST.voice === false) + '">Off</button>' +
      '<label class="x-lab">Content language <select id="sclang">' + (window.MMTTS ? window.MMTTS.langs() : [["en", "English"]]).map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === (lg0()) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label></div>" +
      '<p class="x-pill" style="margin-top:6px">Lines you record 🎤 or upload 📁 use your own voice; the rest get the AI voice</p>' +
      '<div class="x-row x-vrow" style="margin-top:6px;flex-wrap:wrap"><button class="x-btn x-btn--small" type="button" id="scvall">🔊 Voice all dialogue</button><button class="x-btn x-btn--small" type="button" data-gvm="1">🔇 Mute all voices</button><label class="x-slider"><span>Voice volume</span><input type="range" data-gvv="1" min="0" max="2" step="0.05" value="1" /><output>100%</output></label></div></div>';
    if (ST.cast.length) h += '<p class="x-pill" style="margin-top:12px">Characters</p><div class="x-sccast">' + ST.cast.map(function (c, i) {
      var cv = c.vvol == null ? 1 : +c.vvol;
      return '<div class="x-sccard"><b style="color:' + NAMECOL[i % NAMECOL.length] + '">' + esc(c.name) + '</b><label class="x-lab">Type <select data-cty="' + i + '">' + opts(TYPES, c.type) + '</select></label><label class="x-lab">Clothes <select data-ccl="' + i + '">' + opts(CLOTHES, c.clothes) + "</select></label>" +
        '<button class="x-btn x-btn--small" type="button" data-cvm="' + i + '" aria-pressed="' + !!c.vmute + '">' + (c.vmute ? "🔇 Voice muted" : "🔊 Mute voice") + "</button>" +
        '<label class="x-slider"><span>Voice volume</span><input type="range" data-cvv="' + i + '" min="0" max="2" step="0.05" value="' + cv + '" /><output>' + Math.round(cv * 100) + "%</output></label>" + (window.MMbody ? window.MMbody.castCtl(c, i) : "") + "</div>";
    }).join("") + "</div>";
    return h + "</details>";
  }
  function filled() { return ST.scenes.filter(function (s) { return (s.src || "").trim(); }).length; }
  function view() {
    if (!root) return;
    if (!ST.scenes.length) ST.scenes = [emptyScene()];
    var n = filled();
    var h = '<p class="x-pill">Write scene by scene · screenplay format</p>' +
      '<div class="x-row" style="flex-wrap:wrap;gap:6px"><button class="x-btn x-btn--small" type="button" id="scup">📄 Upload script</button><button class="x-btn x-btn--small" type="button" id="scpaste">📋 Paste full script</button><button class="x-btn x-btn--small" type="button" id="scsample">Sample</button><button class="x-btn x-btn--small" type="button" id="scsamplete">Sample (Tenglish)</button></div>' +
      '<details class="x-scdet x-schelp"><summary>How to write a scene</summary><div class="x-scpv" style="cursor:default">' + fmt("INT. AN OFFICE - DAY\n\nRAVI and SITA sit at a table. Ravi waves.\n\nSITA\n(worried)\nEla unnav?\n\nRAVI (V.O.)\nI was fine… until today.\n\nCUT TO:") + '</div><p class="x-note">Heading INT./EXT. PLACE - DAY/NIGHT sets the place and sky. Names in CAPS on their own line speak the lines under them; (happy), (worried), (whispers) under the name set the face and voice. KAREN/LUKE = said together, (V.O.) = voice only. Only actions you write in action lines or ( ) are played. Old style "Ravi: line" also works.</p></div></details>';
    if (n >= 2) h += '<div class="x-row"><button class="x-btn x-btn--go" type="button" id="scall">🎬 Build full movie · ' + n + " scenes</button></div>";
    h += ST.scenes.map(boxHTML).join("");
    h += '<div class="x-scplusrow"><button class="x-scplus" type="button" id="scplus" aria-label="Next scene, continue or new project">＋</button></div>';
    h += settingsHTML();
    root.innerHTML = h;
    drawThumbs();
  }
  var thQ = [], thRun = false;
  function drawThumbs() {
    thQ = Array.prototype.slice.call(root.querySelectorAll("details[open] canvas[data-th]"));
    if (!thQ.length || thRun) return;
    var need3 = ST.mode3d && window.HS3D;
    function run() {
      var cv = thQ.shift(); if (!cv) { thRun = false; try { var m = window.HS3D && window.HS3D.mod && window.HS3D.mod(); if (m) m.invalidate(); H().drawNow(); } catch (e) {} return; }
      var p = cv.getAttribute("data-th").split(","), s = ST.scenes[+p[0]]; if (s && cv.isConnected) thumb(cv, s, s.looks[+p[1]]);
      setTimeout(run, 30);
    }
    thRun = true;
    if (need3 && !window.HS3D.ready()) {
      var v = H() && H().S; if (v && v.v3) { v.v3.on = true; window.HS3D.sync(); } else { var b = $("v3_3d"); if (b) b.click(); }
      window.HS3D.load().then(function () { setTimeout(run, 50); }, run);
    } else setTimeout(run, 30);
  }
  function sc(i) { return ST.scenes[+i]; }
  function item(k) { var p = k.split(","); var s = sc(p[0]); return s && s.items[+p[1]]; }
  function focusBox(k, atEnd) {
    var t = root.querySelector('textarea[data-src="' + k + '"]'), b = $("scb" + k);
    if (b) try { b.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
    if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } if (atEnd) { var L = t.value.length; t.setSelectionRange(L, L); t.scrollTop = t.scrollHeight; } }
  }
  function goScript() { var t = $("tab-script"); if (t && t.getAttribute("aria-selected") !== "true") t.click(); }
  root && root.addEventListener("toggle", function (e) {
    var d = e.target; if (!d || d.tagName !== "DETAILS") return;
    if (d.dataset.set) { DET.set = d.open; return; }
    if (d.dataset.det == null) return;
    var s = sc(d.dataset.det); if (!s) return;
    DET[s.sid] = d.open;
    if (d.open && !d.querySelector(".x-sclooks")) { d.insertAdjacentHTML("beforeend", detailsHTML(s, +d.dataset.det)); }
    if (d.open) drawThumbs();
  }, true);
  root && root.addEventListener("click", function (e) {
    var pv = e.target.closest("[data-open]"); if (pv && !e.target.closest("button")) { var so = sc(pv.dataset.open); so.open = true; save(); view(); focusBox(+pv.dataset.open, true); return; }
    var b = e.target.closest("button"); if (!b) return;
    if (b.id === "scsample" || b.id === "scsamplete") { loadFull(b.id === "scsample" ? SAMPLE : SAMPLE_TE, "Sample"); return; }
    if (b.id === "scup") { scFile.click(); return; }
    if (b.id === "scpaste") { pasteDlg(); return; }
    if (b.id === "scall") { buildAll(); return; }
    if (b.id === "scplus") { plusSheet(lastBuilt()); return; }
    if (b.dataset.bld != null) { buildOne(+b.dataset.bld).then(function (ok) { if (ok) plusSheet(+b.dataset.bld, true); }); return; }
    if (b.dataset.tog != null) { var st = sc(b.dataset.tog); st.open = !(st.open || !(st.src || "").trim()); if (!(st.src || "").trim()) st.open = true; save(); view(); if (st.open) focusBox(+b.dataset.tog, true); return; }
    if (b.dataset.del != null) { delScene(+b.dataset.del); return; }
    if (b.dataset.ins != null) { var q = b.dataset.ins.split("|"), ta = root.querySelector('textarea[data-src="' + q[0] + '"]'); if (!ta) return; insertAt(ta, q[1]); return; }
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
    if (b.dataset.iadd) { var s4 = sc(b.dataset.iadd), last = s4.items.filter(function (x) { return x.kind === "line"; }).pop(); var nm = (last && last.who) || (ST.cast[0] && ST.cast[0].name) || "Ravi"; addCast(nm); s4.items.push({ kind: "line", who: nm, text: "", act: "", emo: "Normal", shot: "mid" }); whoSync(s4); save(); view(); return; }
    if (b.dataset.look) { var p = b.dataset.look.split(","), s = sc(p[0]), l = s.looks[+p[1]]; s.place = l.place; s.sky = l.sky; s.pick = +p[1]; s.pickU = 1; save(); view(); return; }
    if (b.dataset.more) {
      var s2 = sc(b.dataset.more), pl = PLACES.map(function (x) { return x[0]; }), sk = ["sky", "sunset", "night", "white"];
      s2.looks = [0, 1, 2].map(function () { return { place: pl[Math.floor(Math.random() * pl.length)], sky: sk[Math.floor(Math.random() * sk.length)] }; });
      save(); view(); return;
    }
    if (b.dataset.prop) { var q2 = b.dataset.prop.split("|"), s3 = sc(q2[0]); s3.on[q2[1]] = !s3.on[q2[1]]; save(); b.setAttribute("aria-pressed", String(!!s3.on[q2[1]])); return; }
  });
  root && root.addEventListener("keydown", function (e) { var pv = e.target.closest && e.target.closest("[data-open]"); if (pv && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pv.click(); } });
  function insertAt(ta, what) {
    var v = ta.value, a = ta.selectionStart == null ? v.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd, ins, caret;
    if (what === "()") { ins = "()"; caret = a + 1; }
    else if (/^(INT|EXT)\. $/.test(what)) { var pre = a && v.charAt(a - 1) !== "\n" ? "\n\n" : ""; ins = pre + what; caret = a + ins.length; }
    else { var pre2 = !a ? "" : v.slice(Math.max(0, a - 2), a) === "\n\n" ? "" : v.charAt(a - 1) === "\n" ? "\n" : "\n\n"; ins = pre2 + what + "\n"; caret = a + ins.length; }
    ta.value = v.slice(0, a) + ins + v.slice(b); ta.setSelectionRange(caret, caret); ta.focus();
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }
  root && root.addEventListener("change", function (e) {
    var t = e.target, d = t.dataset;
    if (d.src != null) { var sx = sc(d.src); sx.src = t.value; save(); return; }
    if (d.cty != null) { var c = ST.cast[+d.cty]; c.type = t.value; save(); view(); return; }
    if (d.ccl != null) { var c2 = ST.cast[+d.ccl]; c2.clothes = t.value; ST.scenes.forEach(function (s) { if (s.wear && s.wear[c2.name] != null) s.wear[c2.name] = t.value; }); save(); view(); return; }
    if (d.spl != null) { var s = sc(d.spl); s.place = t.value; s.pickU = 1; s.looks[0] = { place: s.place, sky: s.sky }; save(); view(); return; }
    if (d.ssk != null) { var s1 = sc(d.ssk); s1.sky = t.value; s1.pickU = 1; s1.looks[0] = { place: s1.place, sky: s1.sky }; save(); view(); return; }
    if (d.swr != null) { var q = d.swr.split("|"); sc(q[0]).wear[q[1]] = t.value; save(); view(); return; }
    if (d.ish != null) { item(d.ish).shot = t.value; save(); return; }
    if (d.icam != null) { var ic = item(d.icam); if (t.value) ic.cam = t.value; else delete ic.cam; save(); return; }
    if (d.iac != null) { var ia = item(d.iac); ia.act = t.value; ia.actU = 1; save(); return; }
    if (d.iem != null) { item(d.iem).emo = t.value; save(); return; }
    if (d.iwho != null) { var q2 = d.iwho.split(","); item(d.iwho).who = t.value; whoSync(sc(q2[0])); save(); view(); return; }
    if (d.itx != null) { item(d.itx).text = t.value; save(); return; }
    if (t.id === "sclang") { ST.lang = t.value; if (window.HSlang) window.HSlang.set(t.value); save(); return; }
  });
  root && root.addEventListener("input", function (e) {
    var d = e.target.dataset || {};
    if (d.src != null) { var s = sc(d.src); if (s) { s.src = e.target.value; if (!s.dirty && sceneSpan(s)) { s.dirty = 1; var st = e.target.closest(".x-scbox"); st = st && st.querySelector(".x-scst"); if (st) st.textContent = "✎ edited · rebuild to update"; } saveSoon(); } return; }
    if (d.itx != null) { var it = item(d.itx); if (it) { it.text = e.target.value; saveSoon(); } return; }
    if (d.cvv != null) { var cc = ST.cast[+d.cvv]; cc.vvol = +e.target.value; if (cc.vvol === 1) delete cc.vvol; e.target.nextElementSibling.textContent = Math.round(+e.target.value * 100) + "%"; liveCast(cc); save(); return; }
    if (d.ivol != null) { var im = item(d.ivol); im.vol = +e.target.value; if (im.vol === 1) delete im.vol; e.target.nextElementSibling.textContent = Math.round(+e.target.value * 100) + "%"; liveLine(im); save(); return; }
  });
  function lastBuilt() { for (var i = ST.scenes.length - 1; i >= 0; i--) if (sceneSpan(ST.scenes[i])) return i; return Math.max(0, ST.scenes.length - 1); }
  function delScene(k) {
    var s = sc(k); if (!s) return;
    var built = !!sceneSpan(s), has = (s.src || "").trim();
    if ((has || built) && !confirm("Delete Scene " + (k + 1) + (built ? " and take it out of the video?" : "?"))) return;
    if (built) { try { H().editStart(); } catch (e) {} removeScene(s.sid); refreshAll(null); }
    ST.scenes.splice(k, 1); if (!ST.scenes.length) ST.scenes = [emptyScene()];
    pruneCast(); save(); view(); toast("Scene " + (k + 1) + " deleted");
  }
  /* ---------- full script: upload or paste, split into scene boxes ---------- */
  var scFile = document.createElement("input"); scFile.type = "file"; scFile.accept = ".txt,.fountain,.spmd,.fdx,.md,text/plain"; scFile.hidden = true; document.body.appendChild(scFile);
  scFile.addEventListener("change", function () {
    var f = scFile.files && scFile.files[0]; scFile.value = ""; if (!f) return;
    var nm = f.name || "", ext = (nm.match(/\.([a-z0-9]+)$/i) || [0, ""])[1].toLowerCase();
    if (ext === "pdf" || /pdf/.test(f.type)) { toast("PDF can't be read here yet · save it as .txt, .fountain or .fdx (Final Draft) and upload that"); return; }
    if (ext === "docx" || ext === "doc") { toast("Word files can't be read here · save as .txt and upload that"); return; }
    var r = new FileReader();
    r.onload = function () { var t = String(r.result || ""); if (ext === "fdx" || /<FinalDraft/i.test(t.slice(0, 400))) t = fdxText(t); else if (ext === "fountain" || ext === "spmd") t = fountainText(t); loadFull(t, nm); };
    r.onerror = function () { toast("Couldn't read " + nm); };
    r.readAsText(f);
  });
  // Final Draft (.fdx) is XML: paragraphs with a Type (Scene Heading, Action, Character, Parenthetical, Dialogue, Transition)
  function fdxText(xml) {
    try {
      var d = new DOMParser().parseFromString(xml, "application/xml"), out = [];
      Array.prototype.forEach.call(d.querySelectorAll("Content > Paragraph"), function (p) {
        var ty = p.getAttribute("Type") || "Action", tx = Array.prototype.map.call(p.querySelectorAll("Text"), function (x) { return x.textContent; }).join("").trim();
        if (!tx) return;
        if (ty === "Scene Heading") out.push("", tx.toUpperCase(), "");
        else if (ty === "Character") out.push("", tx.toUpperCase());
        else if (ty === "Parenthetical") out.push(/^\(.*\)$/.test(tx) ? tx : "(" + tx + ")");
        else if (ty === "Dialogue") out.push(tx);
        else if (ty === "Transition") out.push("", tx.toUpperCase(), "");
        else out.push("", tx, "");
      });
      return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    } catch (e) { return xml; }
  }
  // Fountain: drop the title page, notes, boneyard, sections, synopses and emphasis marks
  function fountainText(t) {
    t = String(t).replace(/\r\n?/g, "\n").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\[\[[\s\S]*?\]\]/g, "");
    var L = t.split("\n");
    if (/^(title|credit|author|authors|source|draft date|date|contact|copyright|notes|revision)\s*:/i.test((L[0] || "").trim())) { while (L.length && L[0].trim()) L.shift(); }
    return L.filter(function (x) { return !/^\s*(#|=(?!=))/.test(x); }).map(function (x) { return x.replace(/^\s*~/, "").replace(/^\s*>\s*(.*?)\s*<\s*$/, "$1").replace(/(\*{1,3}|_)([^*_\n]+)\1/g, "$2"); }).join("\n");
  }
  function loadFull(text, from) {
    text = String(text || "").replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "");
    var ch = splitScenes(text);
    if (!ch.length) { toast("No script found in " + (from || "that text")); return false; }
    var had = filled();
    if (had && !confirm("Replace your " + had + " scene" + (had > 1 ? "s" : "") + " with this script (" + ch.length + " scene" + (ch.length > 1 ? "s" : "") + ")? Scenes already in the video are replaced when you build.")) return false;
    var old = ST.scenes.map(function (s) { return s.sid; }).filter(Boolean);
    ST.drop = (ST.drop || []).concat(old.slice(ch.length));
    ST.scenes = ch.map(function (c, i) { var e = emptyScene(old[i]); e.src = c; e.open = false; return e; });
    ST.cast = ST.cast.filter(function () { return true; });
    ST.scenes.forEach(function (s, i) { reparse(i); ST.scenes[i].open = false; });
    ST.text = text; save(); goScript(); view();
    toast(ch.length + " scene" + (ch.length > 1 ? "s" : "") + " · " + ST.cast.length + " characters" + (ch.length > 1 ? " · tap Build full movie" : ""));
    return true;
  }
  var pdlg = null;
  function pasteDlg() {
    closePaste();
    pdlg = document.createElement("div"); pdlg.className = "x-scdlg"; pdlg.setAttribute("role", "dialog"); pdlg.setAttribute("aria-modal", "true"); pdlg.setAttribute("aria-label", "Paste full script");
    pdlg.innerHTML = '<div class="x-scdlg__box"><p class="x-scth">Paste your full script</p><p class="x-note">It is split into scenes at every INT. / EXT. / SCENE heading. One scene if there are none.</p><textarea id="scpastet" rows="12" spellcheck="false" placeholder="' + esc(PH) + '"></textarea><div class="x-row"><button class="x-btn x-btn--go" type="button" data-pd="ok">Split into scenes</button><button class="x-btn x-btn--small" type="button" data-pd="cancel">Cancel</button></div></div>';
    document.body.appendChild(pdlg);
    pdlg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pd]"); if (!b) { if (e.target === pdlg) closePaste(); return; }
      if (b.getAttribute("data-pd") === "ok") { var t = $("scpastet").value; if (!t.trim()) { toast("Paste the script first"); return; } if (loadFull(t, "pasted text") !== false) closePaste(); } else closePaste();
    });
    setTimeout(function () { var t = $("scpastet"); if (t) t.focus(); }, 30);
  }
  function closePaste() { if (pdlg) { pdlg.remove(); pdlg = null; } }
  /* ---------- the + sheet: next scene / continue this scene / new project ---------- */
  var psh = null;
  function closePlus() { if (psh) { psh.remove(); psh = null; } }
  function plusSheet(k, justBuilt, note) {
    closePlus(); var s = sc(k); if (!s) return;
    var sp = sceneSpan(s);
    psh = document.createElement("div"); psh.className = "x-scsheet"; psh.setAttribute("role", "dialog"); psh.setAttribute("aria-label", "What next");
    psh.innerHTML = '<div class="x-scsheet__box"><p class="x-scth">' + esc(note || (justBuilt && sp ? "Scene " + (k + 1) + " is built · " + mmss(sp[0]) + "–" + mmss(sp[1]) : "Scene " + (k + 1))) + "</p>" +
      '<button class="x-btn x-btn--go" type="button" data-pk="next">＋ Next scene</button>' +
      (justBuilt ? '<button class="x-btn" type="button" data-mmtk="1">🎬 Takes · pick a take per shot &amp; render</button>' : "") +
      '<button class="x-btn" type="button" data-pk="cont">✎ Continue this scene</button>' +
      '<button class="x-btn" type="button" data-pk="new">🆕 New project</button>' +
      '<div class="x-row" style="justify-content:space-between">' + (sp ? '<button class="x-btn x-btn--small" type="button" data-pk="play">▶ Play scene ' + (k + 1) + "</button>" : "<span></span>") + '<button class="x-btn x-btn--small" type="button" data-pk="close">Close</button></div></div>';
    document.body.appendChild(psh);
    psh.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pk]"); if (!b) { if (e.target === psh) closePlus(); return; }
      var m = b.getAttribute("data-pk"); closePlus();
      if (m === "next") nextScene(k);
      else if (m === "cont") { goScript(); var s2 = sc(k); s2.open = true; if (s2.src && !/\n\s*\n\s*$/.test(s2.src)) s2.src = s2.src.replace(/\s*$/, "") + "\n\n"; save(); view(); focusBox(k, true); }
      else if (m === "new") newProject();
      else if (m === "play") { var sp2 = sceneSpan(sc(k)); if (sp2) try { H().seek(sp2[0] + 0.01); H().drawNow(); var pb = $("play"); if (pb && pb.textContent.indexOf("▶") >= 0) pb.click(); } catch (x) {} }
    });
    var f = psh.querySelector("[data-pk=next]"); if (f) f.focus();
  }
  function nextScene(k) {
    goScript();
    var nx = ST.scenes[k + 1], at = k + 1;
    if (!nx || (nx.src || "").trim()) { ST.scenes.splice(at, 0, emptyScene()); }
    ST.scenes[at].open = true; save(); view(); focusBox(at, true);
  }
  function newProject() {
    if (!confirm("Start a new project? Your current video is saved in Drafts.")) return;
    var done = function () { resetScript(); goScript(); view(); toast("New project · write Scene 1"); };
    if (window.HSdrafts && window.HSdrafts.fresh) window.HSdrafts.fresh().then(done, done); else done();
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && (psh || pdlg)) { closePlus(); closePaste(); } });
  function resetScript() { ST.scenes = [emptyScene()]; ST.cast = []; ST.text = ""; ST.drop = []; DET = {}; IAUD = new Map(); save(); }

  function carry(old, neu) {
    neu.forEach(function (s, i) {
      var o = old[i]; if (!o) return; if (o.sid) s.sid = o.sid;
      var used = [];
      var usedA = [];
      s.items.forEach(function (it) { // v71: a picked action on an action line (Auto Director / Action picker) survives a re-read
        if (it.kind !== "action") return;
        var ma = null; o.items.forEach(function (x) { if (!ma && x.kind === "action" && usedA.indexOf(x) < 0 && x.text === it.text) ma = x; });
        if (ma) { usedA.push(ma); if (ma.actU) { it.act = ma.act; it.actU = 1; if (ma.who) it.who = ma.who; } }
      });
      s.items.forEach(function (it, j) {
        if (it.kind !== "line") return;
        var m = null; o.items.forEach(function (x) { if (!m && x.kind === "line" && used.indexOf(x) < 0 && x.who === it.who && x.text === it.text) m = x; });
        if (!m && o.items[j] && o.items[j].kind === "line" && used.indexOf(o.items[j]) < 0 && o.items[j].who === it.who) m = o.items[j];
        if (!m) return; used.push(m);
        ["lid", "vol", "mute", "mod", "body"].forEach(function (k) { if (m[k] != null) it[k] = m[k]; });
        if (m.text === it.text && m.actU) { it.act = m.act; it.actU = 1; }
        if (m.text === it.text) ["emo", "shot", "cam"].forEach(function (k) { if (m[k] != null) it[k] = m[k]; });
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
    // v65: characters introduced in action lines stay in the scene, plus every speaker (all names of a shared line)
    var who = (s.pres || []).slice(); s.items.forEach(function (it) { (it.whos || (it.who ? [it.who] : [])).forEach(function (n) { if (who.indexOf(n) < 0) who.push(n); }); });
    s.who = who; s.wear = s.wear || {}; if (s.off) s.off = s.off.filter(function (n) { return who.indexOf(n) >= 0; }); who.forEach(function (n) { if (s.wear[n] == null) { var c = castOf(n); s.wear[n] = c ? c.clothes : "casual"; } });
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
    if (window.MMTTS.pick && it.who) v.voice = window.MMTTS.pick(v.lang, (castOf(it.who) || {}).type || "man", it.who);
    okDownload([(castOf(it.who) || {}).type || "man"], [it.who]).then(function (y) { if (!y) return; toast("Making voice…"); return window.MMTTS.say(it.text, v).then(function (r) { go(r.blob); }); }).catch(function (e) { toast("Voice failed"); });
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
  var curK = -1;
  function prog(msg) {
    if (pbar && $("scprogm")) { $("scprogm").textContent = "Scene " + (+pbar.dataset.i + 1) + " of " + pbar.dataset.n + " · " + msg; return; }
    var b = root && root.querySelector('[data-bld="' + curK + '"]'); if (b) b.textContent = msg;
  }
  function okDownload(types, names) {
    if (!window.MMTTS) return Promise.resolve(false);
    var lg = lg0(), gs = []; types.forEach(function (t, i) { var g = names && names[i] && window.MMTTS.pick ? window.MMTTS.pick(lg, t, names[i]) : window.MMTTS.forType(t).g; if (gs.indexOf(g) < 0) gs.push(g); });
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
      if (i >= list.length || CANCEL) return Promise.resolve(out);
      var it = list[i], v = window.MMTTS.forType(it.type); v.lang = lg0();
      if (it.name && window.MMTTS.pick) v.voice = window.MMTTS.pick(v.lang, it.type, it.name); // v130: own voice per character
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
  /* ---------- build, scene by scene (v65) ---------- */
  // Every built part carries its scene id (ssc): characters, props, the scene's blank clip; lines carry their script line id (sl).
  // Building a scene that is already in the video replaces it in place; a new scene goes right after the scene before it.
  function sid() { return sidNew(); }
  function lid() { return "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function ids() { ST.scenes.forEach(function (s) { if (!s.sid) s.sid = sid(); (s.items || []).forEach(function (it) { if (it.kind === "line" && !it.lid) it.lid = lid(); }); }); }
  function hasVideo() { var h = H(); return !!(h && (h.clips().length || (window.chars || []).length)); }
  function sceneBuilt(s) { return !!s.sid && ((window.chars || []).some(function (c) { return c.ssc === s.sid; }) || H().clips().some(function (c) { return c.ssc === s.sid; })); }
  function spk(it) { return it.whos || [it.who]; }
  function vk(it, n) { return (it.lid || "") + "|" + n; }
  var CANCEL = false;
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  // voices for one scene: own recordings + AI voice per speaker (V keyed by line id | speaker)
  function voicesFor(s, ask) {
    var V = new Map(), own = [], todo = [];
    whoSync(s);
    s.items.forEach(function (it) {
      if (it.kind !== "line" || !it.text) return;
      spk(it).forEach(function (n, j) { if (s.who.indexOf(n) < 0) return; if (j === 0 && IAUD.has(it)) own.push([it, n]); else todo.push([it, n]); });
    });
    if (ST.voice === false || !window.MMTTS) todo = [];
    var typeOf = function (n) { var c = castOf(n); return c ? c.type : "man"; };
    return Promise.all(own.map(function (p) { var b = IAUD.get(p[0]); return blobDur(b).then(function (d) { V.set(vk(p[0], p[1]), { blob: b, dur: d, own: true }); }); })).then(function () {
      if (!todo.length) return false;
      return ask === true || ask === false ? ask : okDownload(todo.map(function (p) { return typeOf(p[1]); }), todo.map(function (p) { return p[1]; }));
    }).then(function (y) {
      if (!y || CANCEL) return V;
      return voiceLines(todo.map(function (p) { return { text: p[0].text, type: typeOf(p[1]), name: p[1] }; })).then(function (r) { todo.forEach(function (p, i) { if (r[i]) V.set(vk(p[0], p[1]), r[i]); }); return V; });
    }).catch(function (e) { if (window.console) console.error(e); toast("Voice failed · built without voice"); return V; });
  }
  // build scene k (reads its box first). opt.quiet: no UI refresh (full movie build), opt.ask: voice download already answered
  function runScene(k, opt) {
    opt = opt || {};
    var s = reparse(k); if (!s || !s.items.length) return Promise.resolve(false);
    ids(); s.dirty = 0;
    return voicesFor(s, opt.ask).then(function (V) {
      if (CANCEL && opt.all) return false;
      applyScene(s, k, V, opt); return true;
    });
  }
  function buildOne(k) {
    if (busy) { toast("Still building…"); return Promise.resolve(false); }
    var s = sc(k); if (s) { var ta = root.querySelector('textarea[data-src="' + k + '"]'); if (ta) s.src = ta.value; }
    if (!s || !(s.src || "").trim()) { toast("Write the scene first"); focusBox(k); return Promise.resolve(false); }
    busy = true; CANCEL = false; curK = k; prog("⏳ Building…");
    return runScene(k, {}).then(function (ok) {
      busy = false; curK = -1;
      if (!ok) { toast("Nothing to build in Scene " + (k + 1) + " · write a heading, action or dialogue"); view(); return false; }
      sc(k).open = false; save(); view();
      return true;
    }, function (e) { busy = false; curK = -1; if (window.console) console.error(e); toast("Build failed"); view(); return false; });
  }
  // the whole script, scene after scene, with progress; the UI stays usable between scenes and it can be stopped
  function buildAll() {
    if (busy) return;
    ST.scenes.forEach(function (s, i) { var ta = root.querySelector('textarea[data-src="' + i + '"]'); if (ta) s.src = ta.value; });
    var ks = []; ST.scenes.forEach(function (s, i) { if ((s.src || "").trim()) ks.push(i); });
    if (!ks.length) { toast("Write or upload a script first"); return; }
    var types = [];
    ks.forEach(function (k) { var s = reparse(k); if (!s) return; s.items.forEach(function (it) { if (it.kind === "line" && it.text) spk(it).forEach(function (n) { var c = castOf(n); types.push(c ? c.type : "man"); }); }); });
    busy = true; CANCEL = false;
    var ask = ST.voice !== false && window.MMTTS && types.length ? okDownload(types) : Promise.resolve(false), done = 0, lastK = ks[0];
    showProg(0, ks.length);
    return ask.then(function (y) {
      y = !!y;
      if (ST.drop && ST.drop.length) { try { H().editStart(); } catch (e) {} ST.drop.forEach(function (id) { removeScene(id); }); ST.drop = []; }
      var i = 0;
      return (function next() {
        if (i >= ks.length || CANCEL) return Promise.resolve();
        var k = ks[i]; curK = k; showProg(i, ks.length);
        return runScene(k, { quiet: true, ask: y, all: true }).then(function (ok) { if (ok) { done++; lastK = k; } i++; return sleep(40); }).then(next);
      })();
    }).then(function () {
      busy = false; curK = -1; hideProg();
      ST.scenes.forEach(function (s) { if (sceneSpan(s)) s.open = false; });
      save(); refreshAll(0); view();
      var msg = CANCEL ? "Stopped · " + done + " of " + ks.length + " scenes built" : "Full movie built · " + done + " scene" + (done > 1 ? "s" : "");
      toast(msg + " · press ▶ to watch"); CANCEL = false;
      plusSheet(lastK, true, msg);
    }, function (e) { busy = false; curK = -1; hideProg(); if (window.console) console.error(e); toast("Build stopped: " + ((e && e.message) || "error")); view(); });
  }
  var pbar = null;
  function showProg(i, n) {
    if (!pbar) {
      pbar = document.createElement("div"); pbar.className = "x-scprog"; pbar.setAttribute("role", "status");
      pbar.innerHTML = '<div class="x-scprog__t"><span id="scprogm"></span><button class="x-btn x-btn--small" type="button" id="scprogx">Stop</button></div><div class="x-scprog__b"><i id="scprogf"></i></div>';
      document.body.appendChild(pbar);
      $("scprogx").addEventListener("click", function () { CANCEL = true; $("scprogm").textContent = "Stopping after this scene…"; });
    }
    $("scprogm").textContent = "🎬 Building scene " + (i + 1) + " of " + n + "…"; $("scprogf").style.width = Math.round(i / n * 100) + "%";
    pbar.dataset.n = n; pbar.dataset.i = i;
  }
  function hideProg() { if (pbar) { pbar.remove(); pbar = null; } }
  // insert position for scene k: right after the nearest built scene before it, else before the next built one, else at the end
  function insertPos(k) {
    var h = H(), cl = h.clips(), st = h.starts(), j, i;
    function idx(id) { for (var q = 0; q < cl.length; q++) if (cl[q].ssc === id) return q; return -1; }
    // v81: clips can have empty time before them (c.gap): a new scene goes right after the end of the clip before it
    function endOf(q) { return q < 0 ? 0 : st[q] + h.cdur(cl[q]); }
    for (j = k - 1; j >= 0; j--) { i = idx(ST.scenes[j].sid); if (i >= 0) return { i: i + 1, t: endOf(i) }; }
    for (j = k + 1; j < ST.scenes.length; j++) { i = idx(ST.scenes[j].sid); if (i >= 0) return { i: i, t: endOf(i - 1) }; }
    return { i: cl.length, t: endOf(cl.length - 1) };
  }
  // one scene's parts, starting at timeline time t0
  function partsOf(s, t0, V) {
    var cur = 0.8, off = s.off || [], vis = s.who.filter(function (n) { return off.indexOf(n) < 0; }), pos = spots(vis.length), map = {}, out = { chars: [], lines: [], objs: [], voices: [], cams: [], len: 0 }, defs = window.HSobjDefs || {};
    s.who.forEach(function (n) {
      var c = castOf(n) || addCast(n), vi = vis.indexOf(n), x = vi >= 0 ? pos[vi] : 0.5; // v75: a pruned cast member comes back with their own look
      map[n] = { type: "person", name: n, uid: uid(), ssc: s.sid, o: outfitO(c, s.wear[n], s.hon && s.hon[n]), act: "Idle", dir: "lr", shot: "wide", face: faceAt(x), facePk: false, head: { turn: 0, tilt: 0 }, acts: [], shots: [], a: t0, b: t0, x: x, y: 0.95, sz: 100, op: vi >= 0 ? 1 : 0, flip: false };
      if (vi < 0) map[n].offs = 1;
      if (c.vmute) map[n].vmute = true; if (c.vvol != null && +c.vvol !== 1) map[n].vvol = +c.vvol;
      var cmod = window.MMbody.charMod(c); if (cmod) map[n].mod = cmod;
    });
    // v75 hero FX words ("Vajra summons lightning", "(Bheem ground slam)") -> effect layers that follow that character
    function heroFx(it, at) {
      var HX = window.MMHERO, T = window.MMTEAM; if (!HX || !T || it.kind !== "action" || !it.text) return 0;
      if (/^[^:]{1,30}:\s*[A-Z][\w &]*$/.test(it.text.trim())) return 0; // Auto Director's own "Name: Action" lines (it adds its FX itself)
      var ws = (it.whos || (it.who ? [it.who] : [])).filter(function (n) { return map[n]; }); if (!ws.length) return 0;
      var n0 = 0;
      ws.slice(0, 3).forEach(function (n, wi) {
        var cc = castOf(n) || {}, ids = T.fxWords(it.text, cc), col = cc.hero && cc.hero.fxCol;
        if (/\b(punch\w*|hits?|kick\w*|smash\w*|slam\w*|explod\w*|boom|pow|bam|strikes?|gudd\w*|kott\w*|thann\w*)\b|గుద్ద|కొట్ట|తన్న/i.test(it.text) && ids.length && ids.length < 3) ids.push("impact");
        ids.forEach(function (id, k) {
          var pre = HX.PRE.filter(function (p) { return p[0] === id; })[0]; if (!pre) return;
          var a = +(t0 + at + 0.15 + k * 0.2 + wi * 0.1).toFixed(2), ob = { type: "pro_hx_" + id, a: a, b: +(a + pre[4]).toFixed(2), x: Math.round(map[n].x * 100), y: 95, s: 100, layer: pre[5], ssc: s.sid,
            pa: { col: col && !/impact|crack|smoke|dizzy|confetti|sweat|anger|heart/.test(id) ? col : pre[2], size: 1, spd: 1, int: 1, amt: 50, dir: "auto", fol: map[n].uid } };
          if (id === "impact") ob.pa.txt = /explo|boom|slam/i.test(it.text) ? "BOOM!" : /zap|lightning/i.test(it.text) ? "ZAP!" : "POW!";
          out.objs.push(ob); n0++;
        });
      });
      return n0;
    }
    s.items.forEach(function (it) {
      if (it.kind === "line") {
        var sp = spk(it).filter(function (n) { return map[n]; }); if (!sp.length || !it.text) return;
        var w = it.text.split(/\s+/).length, d = clamp(1.0 + w * 0.42, 1.6, 7), vd = 0;
        sp.forEach(function (n) { var vo = V && V.get(vk(it, n)); if (vo) vd = Math.max(vd, vo.dur); });
        if (vd) d = Math.max(1.2, vd + 0.25);
        sp.forEach(function (n, j) {
          var c = map[n], vo = V && V.get(vk(it, n));
          var ln = { cid: c.uid, sl: it.lid, text: it.text, a: +(t0 + cur).toFixed(2), b: +(t0 + cur + d).toFixed(2), nb: ST.style === "box" && j === 0 ? 1 : undefined };
          if (sp.length > 1) ln.nm = sp.join(" / "); else if (it.ext) ln.nm = n + " (" + it.ext + ")";
          if (it.ext) ln.vo = 1;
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
          if (j === 0 && it.shot && it.shot !== "wide" && !c.offs) c.shots.push({ from: +cur.toFixed(2), to: +(cur + d).toFixed(2), k: it.shot });
          if (j === 0 && it.cam) out.cams.push([+(t0 + cur).toFixed(2), +(t0 + cur + Math.max(d, 1.2)).toFixed(2), it.cam, c]);
        });
        cur += Math.max(d, it.act ? actDur(it.act, 0) : 0) + 0.35;
      } else if (it.act) {
        heroFx(it, cur);
        // v63: a stage direction plays only the action it actually writes (no default wave)
        var ws = (it.whos || (it.who ? [it.who] : [])).filter(function (n) { return map[n]; }); if (!ws.length) return;
        var ad = actDur(it.act, 2);
        ws.forEach(function (n) { map[n].acts.push({ act: it.act, dir: "lr", from: +cur.toFixed(2), to: +(cur + ad).toFixed(2) }); });
        if (it.cam) out.cams.push([+(t0 + cur).toFixed(2), +(t0 + cur + ad).toFixed(2), it.cam, map[ws[0]]]); cur += ad;
      } else if (it.kind === "action" && it.text) { if (heroFx(it, cur)) cur += 1.4; else cur += 0.6; } // an action line without a body action is a short beat
    });
    var len = Math.max(3, cur + 0.8 + (s.fout || 0)), T = t0 + len; out.len = len;
    s.who.forEach(function (n) { var c = map[n]; c.b = +T.toFixed(2); if (!c.shots.length) delete c.shots; out.chars.push(c); });
    out.blank = { name: (s.head && s.head !== "Scene" ? s.head : "Scene").slice(0, 40), bg: s.sky, env: ST.mode3d ? ENV[s.place] : "", len: len, ssc: s.sid, fin: s.fin || 0, fout: s.fout || 0 };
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
    // v81: camera keys, move segments and slow-mo follow too (later scenes kept their old camera moves after a rebuild)
    var ck = S.v3 && S.v3.ck; if (ck) Object.keys(ck).forEach(function (k) { (ck[k] || []).forEach(function (q) { if (+q[0] >= at - e) q[0] = +(+q[0] + dt).toFixed(3); }); });
    (window.chars || []).concat(window.objs || []).forEach(function (o) { if (o.segs && +o.a >= at - e) o.segs.forEach(function (g) { g.a = +(+g.a + dt).toFixed(2); g.b = +(+g.b + dt).toFixed(2); }); });
    if (S.slo && +S.slo.a >= at - e) { S.slo.a = +(+S.slo.a + dt).toFixed(2); S.slo.b = +(+S.slo.b + dt).toFixed(2); }
  }
  // take a built scene out of the timeline; returns where it was ({ i: clip index, t: start time }) or null
  function removeScene(id) {
    var h = H(), cl = h.clips(), st = h.starts(), ci = -1, i;
    for (i = 0; i < cl.length; i++) if (cl[i].ssc === id) { ci = i; break; }
    var cs = (window.chars || []).filter(function (c) { return c.ssc === id; });
    if (ci < 0 && !cs.length) return null;
    var t0, t1, lost = false;
    if (ci >= 0) { t0 = st[ci]; t1 = st[ci] + h.cdur(cl[ci]); }
    else {
      t0 = Math.min.apply(null, cs.map(function (c) { return +c.a; })); t1 = Math.max.apply(null, cs.map(function (c) { return +c.b; }));
      for (i = 0; i < cl.length; i++) if (Math.abs(st[i] - t0) < 0.06 && cl[i].kind === "blank") { ci = i; t1 = st[i] + h.cdur(cl[i]); break; }
      lost = ci < 0; // v81: characters with no scene clip under them (an old out-of-sync project): rebuild at the clip-track position
    }
    var uids = cs.map(function (c) { return c.uid; });
    for (i = window.lines.length - 1; i >= 0; i--) if (uids.indexOf(window.lines[i].cid) >= 0) window.lines.splice(i, 1);
    for (i = window.chars.length - 1; i >= 0; i--) if (window.chars[i].ssc === id) window.chars.splice(i, 1);
    for (i = window.objs.length - 1; i >= 0; i--) if (window.objs[i].ssc === id) window.objs.splice(i, 1);
    var g = 0, moved = false;
    if (ci >= 0) {
      var c = cl[ci]; if (c.el && c.el.parentNode) c.el.parentNode.removeChild(c.el);
      g = +c.gap > 0 ? +c.gap : 0;
      // v81: the empty time before the scene stays where it is (the next clip holds it until the new scene takes it back)
      if (g && cl[ci + 1]) { cl[ci + 1].gap = (+cl[ci + 1].gap || 0) + g; moved = true; }
      cl.splice(ci, 1);
    }
    shiftFrom(t1, -(t1 - t0));
    if (lost) return null;
    return { i: ci >= 0 ? ci : cl.length, t: t0, gap: g, moved: moved };
  }
  function insertScenes(list, at, V) {
    var h = H(), S = h.S, cl = h.clips(), parts = [], T = at.t, VL = [];
    list.forEach(function (s) { var p = partsOf(s, T, V); parts.push(p); T += p.len; });
    if (at.gap && at.moved && cl[at.i]) cl[at.i].gap = Math.max(0, (+cl[at.i].gap || 0) - at.gap);
    shiftFrom(at.t, T - at.t);
    parts.forEach(function (p, j) {
      p.chars.forEach(function (c) { window.chars.push(c); });
      p.lines.forEach(function (l) { window.lines.push(l); });
      p.objs.forEach(function (o) { window.objs.push(o); });
      VL = VL.concat(p.voices);
      if (ST.mode3d && p.cams.length && window.MMDIR && window.MMDIR.camShot) p.cams.forEach(function (q) { try { window.MMDIR.camShot(q[0], q[1], q[2], q[3]); } catch (e) {} });
      var b = p.blank, c = { id: S.seq++, name: b.name, kind: "blank", url: "", el: null, bg: b.bg, a: 0, b: +b.len.toFixed(2), dur: 600, w: 1920, h: 1080, thumb: null };
      for (var q in h.TDEF) c[q] = h.TDEF[q];
      c.env = b.env; c.a = 0; c.b = +b.len.toFixed(2); c.ssc = b.ssc;
      if (b.fin) c.sfi = b.fin; if (b.fout) c.sfo = b.fout; // v65: FADE IN / FADE OUT = whole-frame fade on this scene
      if (j === 0 && at.gap) c.gap = at.gap;
      h.makeThumb(c); cl.splice(Math.min(at.i + j, cl.length), 0, c);
    });
    return { t0: at.t, t1: T, voices: VL };
  }
  function refreshAll(t0) {
    var h = H(), S = h.S;
    try { h.setSel(-1); } catch (e) {}
    try { h.recompute(); h.drawTimeline(); h.showClip(); } catch (e) {}
    if (window.HS3D) try { window.HS3D.sync(); } catch (e) {}
    if (window.HSpeople) try { window.HSpeople.list(); window.HSpeople.refresh(); } catch (e) {}
    if (window.HSobjects) try { window.HSobjects.list(); } catch (e) {}
    if (window.HSdList) try { window.HSdList(); } catch (e) {}
    try { if (t0 != null) h.seek(Math.min(S.duration, t0)); h.drawNow(); h.layoutTL(); } catch (e) {}
  }
  // replace scene s in the video (or add it after the scene before it)
  function applyScene(s, k, V, opt) {
    var h = H(), S = h.S;
    try { h.editStart(); } catch (e) {}
    try { if (window.HSvoice && window.HSvoice.stop) window.HSvoice.stop(); } catch (e) {}
    window.lines = window.lines || []; window.objs = window.objs || []; window.chars = window.chars || [];
    if (!S.v3) S.v3 = { on: false, env: "park", cam: { angle: "front", zoom: 1, height: 0 } };
    S.v3.on = !!ST.mode3d;
    var at = removeScene(s.sid) || insertPos(k), res = insertScenes([s], at, V);
    save();
    if (window.HSvoice) res.voices.forEach(function (p) { try { window.HSvoice.set(p[0], p[1]); if (!p[2]) p[0].vsrc = "ai"; } catch (e) {} });
    if (opt && opt.quiet) { try { h.recompute(); } catch (e) {} } else {  refreshAll(res.t0 + (s.fin ? s.fin + 0.2 : 0)); toast("Scene " + (k + 1) + " built" + (res.voices.length ? " · " + res.voices.length + " voices" : "")); }
    return res;
  }

  /* ---------- v58: per-line body controls + voice change ---------- */
  var BODYL = {
    hands: [["", "—"], ["wave", "Wave"], ["point", "Point"], ["fold", "Fold arms"], ["hips", "Hands on hips"], ["clap", "Clap"], ["raise", "Raise hands"]],
    head: [["", "—"], ["nod", "Nod"], ["shake", "Shake"], ["tilt", "Tilt"], ["left", "Look left"], ["right", "Look right"], ["up", "Look up"], ["down", "Look down"]],
    legs: [["", "—"], ["Walk", "Walk"], ["Run", "Run"], ["Sit", "Sit"], ["Sit on floor", "Sit on floor"], ["Kneel", "Kneel"], ["Stand", "Stand up"], ["Kick", "Kick"]].concat(window.MMPOW ? window.MMPOW.GROUPS[1][1].map(function (a) { return [a, a]; }) : [["Jump", "Jump"]]),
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
    var lab = act.nm || c.name, nw = ctx.measureText(lab).width + fs * 1.2, nh = fs * 1.35, nx = bx + fs * 0.6, ny = by - nh * 0.6;
    ctx.fillStyle = col; rr(ctx, nx, ny, nw, nh, nh / 2); ctx.fill();
    ctx.fillStyle = "#111"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillText(lab, nx + nw / 2, ny + nh / 2);
    ctx.font = "600 " + fs + "px " + (window.MMFONT || "system-ui, Roboto, sans-serif"); ctx.fillStyle = "#fff"; ctx.textAlign = "left";
    rows.forEach(function (r, k) { ctx.fillText(r, bx + pad, by + pad * 0.9 + fs * 0.75 + k * fs * 1.3); });
    ctx.restore();
  }
  var prev = window.HSdlg;
  window.HSdlg = function (ctx, W, Hh, t) { var r = prev ? prev(ctx, W, Hh, t) : undefined; try { nameBox(ctx, W, Hh, t); } catch (e) {} return r; };
  // v65: the script travels with the project (drafts, .hsp.json): snap() into the snapshot, load() on restore
  function snapState() { try { return JSON.parse(JSON.stringify(ST)); } catch (e) { return null; } }
  function loadState(d) {
    if (d === undefined) return; // older project without a script: keep what the Script tab has
    closePlus(); hideProg();
    if (!d || typeof d !== "object") resetScript();
    else { var keep = { mode3d: ST.mode3d, style: ST.style, voice: ST.voice }; ST = Object.assign({ text: "", cast: [], scenes: [], mode3d: true, style: "box", voice: true, lang: "en", av: 65 }, keep, d); if (!Array.isArray(ST.scenes) || !ST.scenes.length) ST.scenes = [emptyScene()]; ST.scenes.forEach(function (s) { if (!s.sid) s.sid = sidNew(); if (s.src == null) s.src = ""; }); IAUD = new Map(); save(); }
    view();
  }
  window.MMScript = { VOCAB: { PLACES: PLACES, ENV: ENV, BACK2D: BACK2D, ALT: ALT, PROPS: PROPS, PLACE_KW: PLACE_KW, PROP_KW: PROP_KW, ENV_IN: ENV_IN }, /* v123: epic places / props / keywords are added here */ reparse: reparse, empty: emptyScene, save: save, castOf: castOf, span: sceneSpan, LISTS: { ACTS: ACTS, PLACES: PLACES, SKIES: SKIES, EMOS: EMOS, SHOTS: SHOTS, CLOTHES: CLOTHES, TYPES: TYPES }, parse: parse, splitScenes: splitScenes, lex: lex, state: function () { return ST; }, build: buildOne, buildAll: buildAll, cancel: function () { CANCEL = true; }, loadFull: loadFull, plus: plusSheet, view: view, snap: snapState, load: loadState, busy: function () { return busy; } };

  var css = document.createElement("style");
  css.textContent = ".x-scdlg{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px}" +
    ".x-scdlg__box{background:#1b1d26;color:#fff;border-radius:16px;padding:16px;max-width:520px;width:100%;max-height:92vh;overflow:auto;display:flex;flex-direction:column;gap:10px}" +
    ".x-scdet{margin-top:6px}.x-scdet summary{cursor:pointer;font-weight:700;padding:4px 0}" + ".x-scdlg__opt{display:flex;flex-direction:column;gap:6px;border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:10px}.x-scdlg__opt select{font-size:15px;padding:6px;border-radius:8px}" +
    // v65 scene boxes, screenplay preview, + sheet, full-movie progress
    ".x-scbox{border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:10px;margin-top:10px;display:flex;flex-direction:column;gap:8px;background:#17181d}.x-scbox.is-built{border-color:rgba(129,199,132,.55)}" +
    ".x-scbh{display:flex;justify-content:space-between;align-items:center;gap:8px;color:#fff}.x-scst{font-size:12px;color:#c7c7cc}.x-scbox.is-built .x-scst{color:#a5d6a7}.x-schd{margin:0;font-size:12px;color:#c7c7cc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".x-scta{width:100%;box-sizing:border-box;min-height:190px;font:14px/1.45 ui-monospace,'Courier New',monospace;border-radius:10px;padding:10px;resize:vertical}" +
    ".x-scchips{display:flex;gap:6px;overflow-x:auto;align-items:center;padding-bottom:2px;-webkit-overflow-scrolling:touch}.x-scchips span{font-size:12px;color:#c7c7cc;flex:none}.x-scchip{flex:none;border:0;border-radius:999px;padding:6px 10px;font:600 12px ui-monospace,'Courier New',monospace;background:#2c2c2e;color:#fff;cursor:pointer}" +
    ".x-scpv{background:#fbfaf6;color:#111;border-radius:10px;padding:12px 14px;font:13px/1.4 'Courier New',ui-monospace,monospace;max-height:260px;overflow:hidden;position:relative;cursor:pointer}.x-scpv p{margin:0 0 6px}" +
    ".x-scpv .sp-h{font-weight:700;text-transform:uppercase;margin-top:4px}.x-scpv .sp-c{text-align:center;font-weight:700;margin:8px 0 0}.x-scpv .sp-p{text-align:center;font-style:italic;margin:0}.x-scpv .sp-d{margin:0 12% 2px;text-align:left}.x-scpv .sp-t{text-align:right;font-weight:700}.x-schelp .x-scpv{max-height:none}" +
    ".x-scbtns{flex-wrap:wrap;gap:6px}.x-scplusrow{display:flex;justify-content:center;margin:12px 0 4px}.x-scplus{width:56px;height:56px;border-radius:50%;border:0;background:#fff;color:#000;font-size:30px;line-height:56px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}" +
    ".x-scsheet{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}.x-scsheet__box{background:#1b1d26;color:#fff;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));width:100%;max-width:560px;display:flex;flex-direction:column;gap:10px}" +
    ".x-scprog{position:fixed;left:8px;right:8px;bottom:8px;z-index:9997;background:#1b1d26;color:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 6px 20px rgba(0,0,0,.5);max-width:544px;margin:0 auto}.x-scprog__t{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14px;font-weight:600}.x-scprog__b{height:6px;border-radius:3px;background:#333;margin-top:8px;overflow:hidden}.x-scprog__b i{display:block;height:100%;width:0;background:#81c784;transition:width .3s}" +
    "#scpastet{width:100%;box-sizing:border-box;font:13px/1.4 ui-monospace,'Courier New',monospace;border-radius:10px;padding:8px}";
  document.head.appendChild(css);
  if (root) view();
})();
