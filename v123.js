/* Mini Maker v123 (window.MM123 + window.MM3D123) · owner 2026-12-23: "Ramayana and Mahabharata characters, objects, things,
   places add cheyy" ("continue cheyy").
   1 CAST: 12 Ramayana + 14 Mahabharata characters, each a full look (c.o) with traditional clothes (dhoti / saree / kurta, bare
     chest = a T-shirt in the skin colour) and o.epic pieces, plus powers and an FX colour (hero { suit: false, fxCol }).
     MM123.find(name) knows English, Telugu-script and Tenglish names (Rama / రాముడు / ramudu); director.js lookFor / heroFor /
     validate and the Script tab (via MMTEAM) use it, so a typed story or script that names them gets their look.
   2 PIECES (o.epic): crown (tall kireetam / band / Krishna's feather crown / sage's jata), jewellery (necklace, belt, armlets,
     earrings), angavastram sash, Karna's armour + big earrings, tilak, monkey muzzle + tail (Hanuman, Sugriva), Jatayu's wings +
     beak, held weapons (bow, gada, flute, chakra, sword, spear, dice), quiver on the back, Ravana's ten heads. 2D: drawPerson
     calls back2d / torso2d / hand2d / heads2d / head2d. 3D: mm3d.js accessories() calls MM3D123.parts (bone-carried meshes),
     dress() calls MM3D123.dress (on / off, colours).
   3 PROPS (window.HSobjDefs + drawObj): bow, quiver, gada, chakra, conch, flute, crown, chariot with horses, Pushpaka vimana,
     setu stones, golden deer, Shiva's bow, deepam, palace pillars, ashram hut, lotus (cow: the Animals cow). 2D BACKDROPS:
     Ayodhya palace, Panchavati ashram, Lanka, Kishkindha, Kurukshetra, Hastinapura court. 3D SETS: MM3D123.env kinds palace,
     ashram, lanka, kishkindha, kurukshetra, court.
   4 KEYWORDS (English / Telugu / Tenglish) for places, props and names; yuddham → Kurukshetra + epic music.
   5 EPISODES: Ramayana (Hanuman to Lanka) and Mahabharata (Krishna and Arjuna at Kurukshetra); a picker in the People panel
     and the Objects panel, and the Director's episode buttons.
   Pure data at drawing time (preview == export). */
(function () {
  "use strict";
  var GOLD = "#d4af37", GOLD2 = "#a8862a";
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------------------------------------------------------------- 1. CAST */
  function look(type, o) {
    var fem = /woman|girl/.test(type), b = { type: type, skin: "#e0ac7e", hair: fem ? "long" : "short", hairCol: "#1b1b1b", top: "tshirt", bottom: "dhoti", shoes: "sandals",
      topCol: "#e0ac7e", botCol: "#fbc02d", shapePreset: "normal", shape: {}, outfit: "", beard: false, mustache: false, glasses: false, bindi: fem, cap: false, watch: false, bag: false, epic: {} };
    Object.keys(o).forEach(function (k) { b[k] = o[k]; });
    if (b.top === "saree") b.botCol = b.topCol; // v124: the saree covers the legs (no bottom colour peeking through)
    if (o.bare) { b.top = "tshirt"; b.topCol = b.skin; delete b.bare; b.epic.bare = 1; } // bare chest: a T-shirt in the skin colour (2D and 3D)
    return b;
  }
  function ch(name, te, epic, type, lk, powers, fx, al, villain) {
    var e = { name: name, te: te, epic: epic, type: type, clothes: "casual", look: look(type, lk), hero: { suit: false, cape: false, mask: false, fxCol: fx }, alias: al };
    if (powers && powers.length) e.powers = powers; if (villain) e.villain = 1; return e;
  }
  var R = "ramayana", MB = "mahabharata";
  var CAST = [
    ch("Rama", "రాముడు", R, "man", { skin: "#4a76b5", bare: 1, botCol: "#f2b705", shapePreset: "muscular", epic: { crown: "tall", jewel: 1, sash: "#e65100", tilak: "#d50000", weapon: "bow", quiver: 1 } }, ["energy"], "#ffd54f",
      ["ram", "sri rama", "sriram", "srirama", "ramudu", "raamudu", "ramudi", "ramachandra", "రామ", "రాముడి", "శ్రీరాముడు", "శ్రీరామ", "శ్రీ రాముడు", "రామచంద్ర"]),
    ch("Sita", "సీత", R, "woman", { skin: "#f1c79e", top: "saree", topCol: "#d81b60", hairCol: "#1b1b1b", epic: { pallu: "#ff8f00", blouse: "#7b1020", crown: "band", jewel: 1 } }, ["shield"], "#f8bbd0",
      ["seeta", "seetha", "sitha", "janaki", "sitamma", "seethamma", "sita devi", "సీతమ్మ", "జానకి", "సీతాదేవి", "సీతను", "సీతకు"]),
    ch("Lakshmana", "లక్ష్మణుడు", R, "man", { skin: "#efc08c", bare: 1, botCol: "#ef6c00", shapePreset: "muscular", epic: { crown: "tall", jewel: 1, sash: "#fdd835", tilak: "#d50000", weapon: "bow", quiver: 1 } }, ["energy"], "#ff8a65",
      ["lakshman", "laxman", "laxmana", "lakshmanudu", "lakshmanudi", "లక్ష్మణ", "లక్ష్మణుడి"]),
    ch("Hanuman", "హనుమంతుడు", R, "man", { skin: "#d9822b", bare: 1, botCol: "#c62828", shapePreset: "bodybuilder", epic: { crown: "band", jewel: 1, muzzle: "#f5d6a8", tail: 1, weapon: "gada", tilak: "#d50000" } }, ["flying", "strength"], "#ff9800",
      ["hanumanthudu", "hanumantudu", "hanumanta", "hanumantha", "anjaneya", "anjaneyudu", "anjaneyulu", "bajrangbali", "maruti", "pavanputra", "హనుమాన్", "ఆంజనేయుడు", "ఆంజనేయ", "హనుమ", "హనుమంతుడి", "మారుతి"]),
    ch("Ravana", "రావణుడు", R, "man", { skin: "#8d5a3b", bare: 1, botCol: "#6a1b1a", mustache: true, shapePreset: "muscular", epic: { crown: "tall", jewel: 1, sash: "#212121", heads: 10, weapon: "sword" } }, ["dark", "fire"], "#d50000",
      ["ravan", "raavana", "ravanudu", "ravanasura", "dashanana", "dasakanta", "lankesh", "రావణ", "రావణాసురుడు", "రావణుడి", "లంకేశ్వరుడు"], true),
    ch("Bharata", "భరతుడు", R, "man", { skin: "#c8956a", top: "kurta", topCol: "#ffb300", botCol: "#fff8e1", epic: { crown: "band", jewel: 1, tilak: "#d50000" } }, ["shield"], "#fff59d",
      ["bharat", "bharathudu", "bharatudu", "భరత", "భరతుడి"]),
    ch("Dasharatha", "దశరథుడు", R, "oldman", { skin: "#e0ac7e", hairCol: "#eeeeee", beard: true, mustache: true, beardCol: "#eeeeee", top: "kurta", topCol: "#6a1b9a", botCol: "#fff3e0", epic: { crown: "tall", jewel: 1, sash: "#fdd835" } }, [], "#e1bee7",
      ["dasaratha", "dasharath", "dasarath", "dasarathudu", "dasaradhudu", "దశరథ", "దశరథ మహారాజు"]),
    ch("Kaikeyi", "కైకేయి", R, "woman", { skin: "#efc59a", top: "saree", topCol: "#00897b", epic: { pallu: "#6a1b9a", blouse: "#4a148c", crown: "band", jewel: 1 } }, [], "#80cbc4",
      ["kaikei", "kaika", "kaikeyi devi", "కైక"]),
    ch("Vibhishana", "విభీషణుడు", R, "man", { skin: "#7b5a44", top: "kurta", topCol: "#1565c0", botCol: "#fafafa", mustache: true, epic: { crown: "tall", jewel: 1, tilak: "#fafafa" } }, ["shield"], "#90caf9",
      ["vibheeshana", "vibhishan", "vibhishanudu", "vibheeshanudu", "విభీషణ"]),
    ch("Sugriva", "సుగ్రీవుడు", R, "man", { skin: "#a8743f", bare: 1, botCol: "#2e7d32", shapePreset: "muscular", epic: { crown: "band", jewel: 1, muzzle: "#e8c9a0", tail: 1, weapon: "gada" } }, ["strength"], "#aed581",
      ["sugreeva", "sugreevudu", "sugrivudu", "సుగ్రీవ"]),
    ch("Jatayu", "జటాయువు", R, "oldman", { skin: "#8d6e63", hairCol: "#eeeeee", bare: 1, botCol: "#5d4037", epic: { crown: "band", jewel: 1, wings: "#6d4c41", beak: 1 } }, ["flying"], "#ffcc80",
      ["jataayu", "jatayuvu", "జటాయు"]),
    ch("Kumbhakarna", "కుంభకర్ణుడు", R, "man", { skin: "#6d4c41", bare: 1, botCol: "#33691e", mustache: true, shapePreset: "fat", shape: { height: 1, weight: 1, belly: 1 }, epic: { crown: "tall", jewel: 1, weapon: "gada" } }, ["strength"], "#bcaaa4",
      ["kumbakarna", "kumbhakarnudu", "kumbakarnudu", "కుంభకర్ణ"], true),
    ch("Krishna", "కృష్ణుడు", MB, "man", { skin: "#3d6db5", hair: "curly", bare: 1, botCol: "#fbc02d", epic: { crown: "feather", jewel: 1, sash: "#f57f17", tilak: "#fafafa", weapon: "flute" } }, ["energy", "portals"], "#ffd600",
      ["krishnudu", "krsna", "kanna", "kanhaiya", "gopala", "govinda", "sri krishna", "srikrishna", "kannayya", "కృష్ణ", "శ్రీకృష్ణుడు", "శ్రీకృష్ణ", "కన్నయ్య", "కృష్ణుడి"]),
    ch("Arjuna", "అర్జునుడు", MB, "man", { skin: "#d7a477", bare: 1, botCol: "#fafafa", shapePreset: "muscular", epic: { crown: "tall", jewel: 1, sash: "#c62828", weapon: "bow", quiver: 1 } }, ["energy"], "#4fc3f7",
      ["arjun", "arjunudu", "partha", "kireeti", "అర్జున", "పార్థుడు", "అర్జునుడి"]),
    ch("Bhima", "భీముడు", MB, "man", { skin: "#a86f45", bare: 1, botCol: "#e65100", mustache: true, shapePreset: "bodybuilder", epic: { crown: "band", jewel: 1, weapon: "gada" } }, ["strength"], "#ffb74d",
      ["bheema", "bhimudu", "bheemudu", "bhimasena", "bheemasena", "భీమ", "భీమసేనుడు", "భీముడి"]),
    ch("Yudhishthira", "ధర్మరాజు", MB, "man", { skin: "#d8a878", top: "kurta", topCol: "#fafafa", botCol: "#fff8e1", beard: true, epic: { crown: "tall", jewel: 1, sash: "#fdd835", weapon: "spear" } }, ["shield"], "#e3f2fd",
      ["yudhishtira", "yudhisthira", "yudhisthir", "dharmaraja", "dharmaraju", "యుధిష్ఠిరుడు", "ధర్మరాజ"]),
    ch("Nakula", "నకులుడు", MB, "man", { skin: "#e2b386", bare: 1, botCol: "#00838f", epic: { crown: "band", jewel: 1, weapon: "sword" } }, ["speed"], "#80deea",
      ["nakul", "nakuludu", "నకుల"]),
    ch("Sahadeva", "సహదేవుడు", MB, "man", { skin: "#dcae80", bare: 1, botCol: "#5e35b1", epic: { crown: "band", jewel: 1, weapon: "sword" } }, ["speed"], "#b39ddb",
      ["sahadev", "sahadevudu", "సహదేవ"]),
    ch("Draupadi", "ద్రౌపది", MB, "woman", { skin: "#8d5a3b", top: "saree", topCol: "#b71c1c", epic: { pallu: "#ffb300", blouse: "#1b5e20", crown: "band", jewel: 1 } }, ["fire"], "#ff6d00",
      ["droupadi", "draupathi", "panchali", "krishnaa", "పాంచాలి", "ద్రౌపదిని"]),
    ch("Karna", "కర్ణుడు", MB, "man", { skin: "#e2b07a", bare: 1, botCol: "#ff8f00", shapePreset: "muscular", epic: { crown: "tall", jewel: 1, armour: 1, earrings: 1, weapon: "bow", quiver: 1 } }, ["shield", "energy"], "#ffca28",
      ["karn", "karnudu", "radheya", "angaraja", "కర్ణ", "కర్ణుడి"]),
    ch("Duryodhana", "దుర్యోధనుడు", MB, "man", { skin: "#c58b5c", bare: 1, botCol: "#4a148c", mustache: true, shapePreset: "muscular", epic: { crown: "tall", jewel: 1, sash: "#ffd600", weapon: "gada" } }, ["strength"], "#ce93d8",
      ["duryodhan", "duryodhanudu", "suyodhana", "suyodhanudu", "దుర్యోధన", "సుయోధనుడు"], true),
    ch("Bhishma", "భీష్ముడు", MB, "oldman", { skin: "#e6b98e", hairCol: "#fafafa", beard: true, mustache: true, beardCol: "#fafafa", top: "kurta", topCol: "#fafafa", botCol: "#fafafa", epic: { crown: "band", jewel: 1, weapon: "bow" } }, ["shield"], "#ffffff",
      ["bheeshma", "bhishmudu", "bheeshmudu", "bhishmacharya", "devavrata", "భీష్మ", "భీష్మాచార్యుడు"]),
    ch("Drona", "ద్రోణుడు", MB, "oldman", { skin: "#d9a877", hairCol: "#9e9e9e", beard: true, mustache: true, beardCol: "#bdbdbd", top: "kurta", topCol: "#ef6c00", botCol: "#fff3e0", epic: { crown: "jata", tilak: "#fafafa", weapon: "bow" } }, ["energy"], "#ffab40",
      ["dronacharya", "dronudu", "dronacharyudu", "ద్రోణ", "ద్రోణాచార్యుడు"]),
    ch("Shakuni", "శకుని", MB, "man", { skin: "#caa077", top: "kurta", topCol: "#1b5e20", botCol: "#33691e", mustache: true, beard: true, epic: { crown: "band", jewel: 1, weapon: "dice" } }, ["portals"], "#7cb342",
      ["sakuni", "shakuni mama", "sakuni mama", "శకుని మామ"], true),
    ch("Kunti", "కుంతి", MB, "oldwoman", { skin: "#e8bd92", top: "saree", topCol: "#f5f5f5", epic: { pallu: "#f5f5f5", blouse: "#8e1b3a", jewel: 1 } }, [], "#fff9c4",
      ["kunthi", "kunti devi", "kunthi devi", "కుంతీదేవి", "కుంతీ"])
  ];
  function norm(n) { return String(n || "").toLowerCase().replace(/[^a-z\u0C00-\u0C7F\u0900-\u097F ]+/g, " ").replace(/\s+/g, " ").trim(); }
  var IDX = {}; CAST.forEach(function (c) { [c.name, c.te].concat(c.alias).forEach(function (a) { IDX[norm(a)] = c; }); });
  function find(n) { var k = norm(n); if (!k) return null; var c = IDX[k] || IDX[k.replace(/^(sri|shri|lord|king|queen|raja|rani) /, "")]; return c || null; }
  // epic characters named in a story (after MMStory.prep the names are Latin), not already in the cast
  function castIn(story, cast) {
    var t = String(story || ""), have = {}, out = []; (cast || []).forEach(function (c) { if (c && c.name) have[c.name.toLowerCase()] = 1; });
    CAST.forEach(function (c) { if (have[c.name.toLowerCase()]) return; if (new RegExp("(^|[^A-Za-z])" + c.name + "(?![A-Za-z])", "i").test(t) || [c.te].concat(c.alias || []).some(function (a) { return /[\u0900-\u097F\u0C00-\u0C7F]/.test(a) && t.indexOf(a) >= 0; })) { have[c.name.toLowerCase()] = 1; out.push(entry(c)); } });
    return out;
  }
  function entry(c) { var e = { name: c.name, type: c.type, clothes: "casual", look: clone(c.look), hero: clone(c.hero) }; if (c.powers) e.powers = c.powers.slice(); if (c.villain) e.villain = 1; return e; }

  /* ---------------------------------------------------------------- 2. 2D PIECES (drawPerson hooks) */
  function P(c, p, col) { c.beginPath(); c.moveTo(p[0], p[1]); for (var k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); c.fillStyle = col; c.fill(); }
  function L(c, a, b, x, y, w, col) { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  function C(c, x, y, r, col) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
  function E(c, x, y, rx, ry, rot, col) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
  function shade(hex, k) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); if (!m) return hex; var v = parseInt(m[1], 16), r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255; r = Math.max(0, Math.min(255, Math.round(r * k))); g = Math.max(0, Math.min(255, Math.round(g * k))); b = Math.max(0, Math.min(255, Math.round(b * k))); return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  var stat2 = { back: 0, torso: 0, hand: 0, head: 0, heads: 0, err: null };
  function wings2d(c, e, G) {
    var col = e.wings || "#6d4c41", dk = shade(col, 0.7), x = G.x, sy = G.sy, sw = G.sw, h = G.h;
    (G.side ? [-1] : [-1, 1]).forEach(function (s) {
      var sx = x + s * sw * 0.25, k = G.side ? 0.8 : 1;
      c.beginPath(); c.moveTo(sx, sy + h * 0.02); c.quadraticCurveTo(x + s * sw * 1.4 * k, sy - h * 0.2, x + s * sw * 2.3 * k, sy - h * 0.16);
      c.quadraticCurveTo(x + s * sw * 2.0 * k, sy + h * 0.05, x + s * sw * 1.9 * k, G.hip - h * 0.02); c.quadraticCurveTo(x + s * sw * 1.0 * k, G.hip - h * 0.05, sx, G.hip - h * 0.08); c.closePath(); c.fillStyle = col; c.fill();
      for (var i = 1; i <= 4; i++) L(c, x + s * sw * (0.5 + i * 0.36) * k, sy - h * (0.01 + i * 0.032), x + s * sw * (0.45 + i * 0.3) * k, G.hip - h * (0.02 + i * 0.012), h * 0.006, dk);
    });
  }
  function tail2d(c, e, G) {
    var x = G.x, h = G.h, sw = G.sw, col = shade(G.skin, 0.82), s = 1;
    c.beginPath(); c.moveTo(x + (G.side ? -sw * 0.4 : sw * 0.15), G.hip + h * 0.01);
    c.bezierCurveTo(x + s * sw * 1.2, G.hip + h * 0.16, x + s * sw * 1.6, G.hip - h * 0.02, x + s * sw * 1.35, G.sy - h * 0.02);
    c.lineWidth = h * 0.016; c.strokeStyle = col; c.lineCap = "round"; c.stroke();
    c.beginPath(); c.arc(x + s * sw * 1.2, G.sy - h * 0.03, h * 0.025, 0, Math.PI * 1.4); c.lineWidth = h * 0.014; c.stroke();
  }
  function quiver2d(c, e, G, full) {
    var x = G.x, h = G.h, sw = G.sw, a = [x - sw * 0.3, G.hip - h * 0.06], b = [x + sw * 0.42, G.sy - h * 0.09], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, w = h * 0.03;
    if (full) P(c, [a[0] - uy * w, a[1] + ux * w, b[0] - uy * w, b[1] + ux * w, b[0] + uy * w, b[1] - ux * w, a[0] + uy * w, a[1] - ux * w], "#6d4c41");
    for (var i = -1; i <= 1; i++) { var bx = b[0] - uy * w * 0.6 * i, by = b[1] + ux * w * 0.6 * i; L(c, bx, by, bx + ux * h * 0.06, by + uy * h * 0.06, h * 0.004, "#5d4037"); P(c, [bx + ux * h * 0.05, by + uy * h * 0.05, bx + ux * h * 0.085 - uy * h * 0.012, by + uy * h * 0.085 + ux * h * 0.012, bx + ux * h * 0.085 + uy * h * 0.012, by + uy * h * 0.085 - ux * h * 0.012], "#e53935"); }
    if (!full) P(c, [b[0] - uy * w, b[1] + ux * w, b[0] + uy * w, b[1] - ux * w, b[0] + uy * w - ux * h * 0.03, b[1] - ux * w - uy * h * 0.03, b[0] - uy * w - ux * h * 0.03, b[1] + ux * w - uy * h * 0.03], "#6d4c41");
  }
  function back2d(c, o, G) {
    try { var e = o.epic || {}; stat2.back++; c.save();
      if (e.wings && !G.back) wings2d(c, e, G);
      if (e.tail && !G.back) tail2d(c, e, G);
      if (e.quiver && !G.back) quiver2d(c, e, G, false);
      c.restore(); } catch (er) { stat2.err = String(er && er.message || er); try { c.restore(); } catch (x) {} }
  }
  function torso2d(c, o, G) {
    try { var e = o.epic || {}, x = G.x, h = G.h, sw = G.sw, hw = G.hw, sy = G.sy, hip = G.hip, full = o.top === "saree" || o.top === "dress"; stat2.torso++; c.save(); c.lineCap = "round";
      if (G.back) { if (e.wings) wings2d(c, e, G); if (e.tail) tail2d(c, e, G); if (e.quiver) quiver2d(c, e, G, true); }
      if (e.armour && !G.back) { // Karna's kavacha: a gold breastplate with scale rows
        P(c, [x - sw * 0.46, sy + h * 0.005, x + sw * 0.46, sy + h * 0.005, x + hw * 0.98, hip - h * 0.01, x - hw * 0.98, hip - h * 0.01], GOLD);
        for (var i = 1; i < 5; i++) { var yy = sy + (hip - sy) * i / 5; L(c, x - sw * 0.4 + (sw * 0.4 - hw * 0.9) * i / 5, yy, x + sw * 0.4 - (sw * 0.4 - hw * 0.9) * i / 5, yy, h * 0.004, GOLD2); }
        C(c, x, sy + (hip - sy) * 0.3, h * 0.016, "#ff8f00");
      }
      if (e.sash) { // angavastram over the left shoulder to the right hip
        var a0 = G.back ? x + sw * 0.42 : x - sw * 0.42, b0 = G.back ? x - hw * 0.95 : x + hw * 0.95;
        L(c, a0, sy + h * 0.004, b0, hip + h * 0.005, h * (G.side ? 0.016 : 0.024), e.sash);
        if (!G.back) L(c, b0, hip + h * 0.005, b0 + (b0 > x ? 1 : -1) * hw * 0.15, hip + h * 0.08, h * 0.016, e.sash);
      }
      if (e.jewel && !G.back) {
        c.beginPath(); c.arc(x, sy - h * 0.004, sw * 0.2, 0.18 * Math.PI, 0.82 * Math.PI); c.lineWidth = h * 0.006; c.strokeStyle = GOLD; c.stroke();
        c.beginPath(); c.arc(x, sy + h * 0.004, sw * 0.27, 0.22 * Math.PI, 0.78 * Math.PI); c.lineWidth = h * 0.004; c.stroke();
        C(c, x, sy + sw * 0.28, h * 0.008, "#c62828");
      }
      if ((e.jewel || e.armour) && !full) L(c, x - hw * 1.02, hip - h * 0.005, x + hw * 1.02, hip - h * 0.005, h * 0.012, GOLD); // waist belt (kamarbandh)
      c.restore(); } catch (er) { stat2.err = String(er && er.message || er); try { c.restore(); } catch (x2) {} }
  }
  function rv(x, y, a) { var c0 = Math.cos(a), s0 = Math.sin(a); return [x * c0 - y * s0, x * s0 + y * c0]; }
  function hand2d(c, o, s, hx, hy, ux, uy, aw, h, side, dark, ex, ey) {
    try { var e = o.epic || {}, w = e.weapon; stat2.hand++; c.save(); c.lineCap = "round";
      if (e.jewel) { var mx = ex + (hx - ex) * 0.86, my = ey + (hy - ey) * 0.86; L(c, mx - uy * aw * 0.6, my + ux * aw * 0.6, mx + uy * aw * 0.6, my - ux * aw * 0.6, aw * 0.3, GOLD); } // bangle
      var px = -uy, py = ux, out = side ? 1 : -s; // perpendicular; out = away from the body (front view)
      if (w === "bow" && s < 0) {
        var Lb = h * 0.24, ax = hx + ux * Lb, ay = hy + uy * Lb, bx = hx - ux * Lb, by = hy - uy * Lb, kx = hx + px * out * h * 0.11, ky = hy + py * out * h * 0.11;
        L(c, ax, ay, bx, by, h * 0.0025, "#f5f5f5");
        c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(kx, ky, bx, by); c.lineWidth = h * 0.009; c.strokeStyle = "#8d5524"; c.stroke();
        C(c, ax, ay, h * 0.006, GOLD); C(c, bx, by, h * 0.006, GOLD); C(c, hx, hy, aw * 0.45, dark ? shade(GOLD, 0.7) : GOLD);
      } else if (s > 0 && w) {
        var up = rv(-ux, -uy, s * 0.4 * (side ? 0 : 1));
        if (w === "gada") { var gx = hx + up[0] * h * 0.17, gy = hy + up[1] * h * 0.17; L(c, hx - up[0] * aw * 0.8, hy - up[1] * aw * 0.8, gx, gy, h * 0.012, "#8d6e63"); E(c, gx + up[0] * h * 0.03, gy + up[1] * h * 0.03, h * 0.04, h * 0.05, Math.atan2(up[1], up[0]) + Math.PI / 2, GOLD); L(c, gx + up[0] * h * 0.012 - up[1] * h * 0.04, gy + up[1] * h * 0.012 + up[0] * h * 0.04, gx + up[0] * h * 0.012 + up[1] * h * 0.04, gy + up[1] * h * 0.012 - up[0] * h * 0.04, h * 0.007, GOLD2); C(c, gx + up[0] * h * 0.085, gy + up[1] * h * 0.085, h * 0.01, GOLD); }
        else if (w === "sword") { var dn = rv(ux, uy, s * 0.25 * (side ? 0 : 1)); L(c, hx, hy, hx + dn[0] * h * 0.2, hy + dn[1] * h * 0.2, h * 0.011, "#cfd8dc"); L(c, hx + dn[0] * aw * 0.4 - dn[1] * h * 0.02, hy + dn[1] * aw * 0.4 + dn[0] * h * 0.02, hx + dn[0] * aw * 0.4 + dn[1] * h * 0.02, hy + dn[1] * aw * 0.4 - dn[0] * h * 0.02, h * 0.008, GOLD); }
        else if (w === "spear") { var sp = rv(-ux, -uy, s * 0.08 * (side ? 0 : 1)); L(c, hx - sp[0] * h * 0.15, hy - sp[1] * h * 0.15, hx + sp[0] * h * 0.4, hy + sp[1] * h * 0.4, h * 0.008, "#8d6e63"); var tx = hx + sp[0] * h * 0.4, ty = hy + sp[1] * h * 0.4; P(c, [tx - sp[1] * h * 0.014, ty + sp[0] * h * 0.014, tx + sp[0] * h * 0.06, ty + sp[1] * h * 0.06, tx + sp[1] * h * 0.014, ty - sp[0] * h * 0.014], "#cfd8dc"); }
        else if (w === "flute") { var fl = rv(ux, uy, -s * 1.35), fa = [hx - fl[0] * h * 0.06, hy - fl[1] * h * 0.06], fb = [hx + fl[0] * h * 0.12, hy + fl[1] * h * 0.12]; L(c, fa[0], fa[1], fb[0], fb[1], h * 0.009, "#c8a45a"); for (var k = 1; k <= 3; k++) C(c, fa[0] + (fb[0] - fa[0]) * (0.45 + k * 0.12), fa[1] + (fb[1] - fa[1]) * (0.45 + k * 0.12), h * 0.0025, "#4e342e"); L(c, fa[0], fa[1], fa[0] + (fb[0] - fa[0]) * 0.08, fa[1] + (fb[1] - fa[1]) * 0.08, h * 0.011, "#c62828"); }
        else if (w === "chakra") chakra(c, hx + (side ? 1 : s) * aw * 1.3, hy - aw * 1.1, h * 0.035);
        else if (w === "dice") { [[-0.6, 0], [0.5, 0.3]].forEach(function (q) { var dx = hx + q[0] * aw, dy = hy + q[1] * aw; c.fillStyle = "#fafafa"; c.fillRect(dx - aw * 0.4, dy - aw * 0.4, aw * 0.8, aw * 0.8); C(c, dx, dy, aw * 0.1, "#222"); }); }
      }
      c.restore(); } catch (er) { stat2.err = String(er && er.message || er); try { c.restore(); } catch (x2) {} }
  }
  function chakra(c, x, y, r, t) {
    c.save(); c.translate(x, y); c.rotate((t || 0) * 6);
    var g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.6); g.addColorStop(0, "rgba(255,214,0,0.55)"); g.addColorStop(1, "rgba(255,214,0,0)"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.6, 0, Math.PI * 2); c.fill();
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; P(c, [Math.cos(a - 0.12) * r, Math.sin(a - 0.12) * r, Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3, Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r], GOLD); }
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.lineWidth = r * 0.25; c.strokeStyle = GOLD; c.stroke();
    for (i = 0; i < 6; i++) { var b = i / 6 * Math.PI; L(c, Math.cos(b) * r * 0.9, Math.sin(b) * r * 0.9, -Math.cos(b) * r * 0.9, -Math.sin(b) * r * 0.9, r * 0.1, GOLD2); }
    C(c, 0, 0, r * 0.25, "#ff8f00"); c.restore();
  }
  function crownShape(c, kind, hx, hy, R, col) {
    var g = col || GOLD, dk = shade(g, 0.75);
    if (kind === "tall") {
      P(c, [hx - R * 0.88, hy - R * 0.5, hx - R * 0.66, hy - R * 1.45, hx - R * 0.18, hy - R * 1.82, hx, hy - R * 2.25, hx + R * 0.18, hy - R * 1.82, hx + R * 0.66, hy - R * 1.45, hx + R * 0.88, hy - R * 0.5], g);
      P(c, [hx - R * 0.92, hy - R * 0.42, hx + R * 0.92, hy - R * 0.42, hx + R * 0.86, hy - R * 0.72, hx - R * 0.86, hy - R * 0.72], dk);
      L(c, hx - R * 0.6, hy - R * 1.2, hx + R * 0.6, hy - R * 1.2, R * 0.08, dk);
      C(c, hx, hy - R * 0.98, R * 0.15, "#c62828"); C(c, hx - R * 0.45, hy - R * 0.6, R * 0.08, "#2e7d32"); C(c, hx + R * 0.45, hy - R * 0.6, R * 0.08, "#2e7d32"); C(c, hx, hy - R * 2.25, R * 0.1, "#fff59d");
    } else {
      P(c, [hx - R * 0.95, hy - R * 0.38, hx + R * 0.95, hy - R * 0.38, hx + R * 0.9, hy - R * 0.62, hx + R * 0.25, hy - R * 0.72, hx, hy - R * 1.05, hx - R * 0.25, hy - R * 0.72, hx - R * 0.9, hy - R * 0.62], g);
      C(c, hx, hy - R * 0.62, R * 0.11, "#c62828");
    }
  }
  function feather(c, x, y, R, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    L(c, 0, R * 0.6, 0, -R * 0.2, R * 0.05, "#558b2f"); E(c, 0, -R * 0.35, R * 0.26, R * 0.58, 0, "#2e7d32"); E(c, 0, -R * 0.45, R * 0.17, R * 0.27, 0, GOLD); E(c, 0, -R * 0.45, R * 0.13, R * 0.2, 0, "#1565c0"); E(c, 0, -R * 0.45, R * 0.06, R * 0.09, 0, "#0d1b4a");
    c.restore();
  }
  function head2d(c, o, G) {
    try { var e = o.epic || {}, hx = G.hx, hy = G.hy, R = G.R, ey = G.ey, d = G.d || 0, es = G.es || 1; stat2.head++; c.save(); c.lineCap = "round";
      var fx = G.prof ? hx + R * 0.72 : hx + d; // the face centre
      if (e.muzzle && !G.back) {
        c.globalAlpha = 0.82; if (G.prof) E(c, hx + R * 0.72, ey + R * 0.45, R * 0.4, R * 0.3, 0, e.muzzle); else E(c, fx, ey + R * 0.5, R * 0.48 * es, R * 0.34, 0, e.muzzle); c.globalAlpha = 1;
        E(c, G.prof ? hx + R * 1.0 : fx, ey + R * 0.3, R * 0.1, R * 0.06, 0, "#3e2723");
      }
      if (e.beak && !G.back) { if (G.prof) P(c, [hx + R * 0.82, ey + R * 0.05, hx + R * 1.45, ey + R * 0.35, hx + R * 0.82, ey + R * 0.5], "#ffa000"); else P(c, [fx - R * 0.2, ey + R * 0.15, fx + R * 0.2, ey + R * 0.15, fx, ey + R * 0.8], "#ffa000"); }
      if (e.tilak && !G.back && !G.prof) { L(c, fx - R * 0.1, hy - R * 0.62, fx - R * 0.07, hy - R * 0.32, R * 0.05, "#fafafa"); L(c, fx + R * 0.1, hy - R * 0.62, fx + R * 0.07, hy - R * 0.32, R * 0.05, "#fafafa"); L(c, fx, hy - R * 0.64, fx, hy - R * 0.3, R * 0.06, e.tilak === "#fafafa" ? "#d50000" : e.tilak); }
      if (e.jewel || e.earrings) { var er = e.earrings ? R * 0.2 : R * 0.09; if (G.prof) { C(c, hx - R * 0.05, hy + R * 0.45, er, GOLD); } else { if (d > -R * 0.3) C(c, hx - R * 0.97, hy + R * 0.42, er, GOLD); if (d < R * 0.3) C(c, hx + R * 0.97, hy + R * 0.42, er, GOLD); if (e.earrings) { C(c, hx - R * 0.97, hy + R * 0.42, er * 0.45, "#ff8f00"); C(c, hx + R * 0.97, hy + R * 0.42, er * 0.45, "#ff8f00"); } } }
      var cx = G.prof ? hx - R * 0.08 : hx + d * 0.25;
      if (e.crown === "jata") { C(c, cx, hy - R * 1.02, R * 0.42, G.hair || "#1b1b1b"); L(c, cx - R * 0.35, hy - R * 0.85, cx + R * 0.35, hy - R * 0.85, R * 0.1, shade(G.hair || "#1b1b1b", 0.6)); }
      else if (e.crown === "feather") { crownShape(c, "band", cx, hy, R, e.crownCol); feather(c, cx + R * 0.35, hy - R * 1.0, R, 0.35); }
      else if (e.crown) crownShape(c, e.crown, cx, hy, R, e.crownCol);
      c.restore(); } catch (er2) { stat2.err = String(er2 && er2.message || er2); try { c.restore(); } catch (x2) {} }
  }
  // Ravana: nine more heads beside his own (four on one side, five on the other), each with a small crown; drawn before (behind) the main head
  function heads2d(c, o, hx, hy, R, skin, prof, back) {
    try { stat2.heads++; c.save(); var n = Math.max(0, Math.min(9, (o.epic.heads | 0) - 1)), L1 = [], i;
      for (i = 1; i <= n; i++) { var sd = i % 2 ? 1 : -1, k = Math.ceil(i / 2); L1.push([sd, k]); }
      L1.sort(function (a, b) { return b[1] - a[1]; });
      L1.forEach(function (q) {
        var k = q[1], r = R * (0.84 - k * 0.04), x = prof || back ? hx - q[0] * k * R * 0.32 : hx + q[0] * k * R * 1.5, y = hy + k * R * 0.07 + (prof || back ? -k * R * 0.05 : 0);
        C(c, x, y, r, shade(skin, 0.95 - k * 0.03)); crownShape(c, "tall", x, y, r * 0.9);
        if (!back) { C(c, x - r * 0.33, y + r * 0.1, r * 0.09, "#222"); C(c, x + r * 0.33, y + r * 0.1, r * 0.09, "#222"); E(c, x, y + r * 0.42, r * 0.3, r * 0.07, 0, "#1b1b1b"); }
      });
      c.restore(); } catch (er) { stat2.err = String(er && er.message || er); try { c.restore(); } catch (x2) {} }
  }

  /* ---------------------------------------------------------------- 2b. 3D PIECES (window.MM3D123, called from 3d/mm3d.js) */
  var stat3 = { parts: 0, dress: 0, err: null, env: {} };
  window.MM3D123 = {
    parts: function (K) {
      var T = K.THREE, part = K.part, mesh = K.mesh, M2 = K.M2, tb = K.tb, hb = K.hb, eb = K.eb, r = K.r, cx = K.cx, cz = K.cz, top = K.top, hw = K.hw, hd = K.hd, A = K.A, it = K.it, g = K.g;
      var X = A.e123 = { gold: M2(GOLD, 0.32, 0.75), gem: M2("#c62828", 0.3, 0.2), wood: M2("#8d5524", 0.7), steel: M2("#cfd8dc", 0.25, 0.85), sash: M2("#e65100", 0.8), tail: M2("#b06a2a", 0.8), muzzle: M2("#f5d6a8", 0.8), wing: M2("#6d4c41", 0.85), jata: M2("#1b1b1b", 0.85), skin: M2("#8d5a3b", 0.75), dark: M2("#1b1b1b", 0.6), beak: M2("#ffa000", 0.5), feather: M2("#2e7d32", 0.5), blue: M2("#1565c0", 0.4) };
      X.wing.side = T.DoubleSide; X.sash.side = T.DoubleSide;
      var V = function (x, y, z) { return new T.Vector3(x, y, z); }, Y = V(0, 1, 0);
      function rod(o, a, b, rad, mat) { var d = b.clone().sub(a), l = d.length(), m = new T.Mesh(new T.CylinderGeometry(rad, rad, l, 10), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); o.add(m); return m; }
      function sph(o, p, rad, mat, sx, sy, sz) { var m = new T.Mesh(new T.SphereGeometry(rad, 16, 12), mat); m.position.copy(p); if (sx) m.scale.set(sx, sy, sz); o.add(m); return m; }
      var ey = (eb.min.y + eb.max.y) / 2, my = ey - (top - ey) * 0.62, zf = hb.max.z, x0 = (tb.min.x + tb.max.x) / 2, tw = tb.max.x - tb.min.x, td = tb.max.z - tb.min.z, zc = (tb.min.z + tb.max.z) / 2;
      function front(y) { var z = K.profZ(g, y, false); return isNaN(z) ? tb.max.z : z; }
      function backZ(y) { var z = K.profZ(g, y, true); return isNaN(z) ? tb.min.z : z; }
      part("e_crown_tall", "Head", function (o) {
        mesh(o, new T.CylinderGeometry(r * 1.0, r * 1.02, r * 0.38, 28), X.gold, cx, top - r * 0.42, cz).scale.set(1, 1, 1.12);
        mesh(o, new T.CylinderGeometry(r * 0.16, r * 0.92, r * 1.25, 24), X.gold, cx, top + r * 0.38, cz).scale.set(1, 1, 1.1);
        mesh(o, new T.SphereGeometry(r * 0.16, 12, 8), X.gold, cx, top + r * 1.08, cz);
        mesh(o, new T.SphereGeometry(r * 0.13, 12, 8), X.gem, cx, top - r * 0.35, cz + r * 1.1);
      });
      part("e_crown_band", "Head", function (o) {
        var b = mesh(o, new T.CylinderGeometry(r * 1.03, r * 1.03, r * 0.22, 32, 1, true), X.gold, cx, top - r * 0.5, cz); b.scale.set(1, 1, 1.12); b.material = X.gold;
        var pk = mesh(o, new T.ConeGeometry(r * 0.2, r * 0.45, 12), X.gold, cx, top - r * 0.22, cz + r * 1.08); pk.scale.set(1, 1, 0.3);
        mesh(o, new T.SphereGeometry(r * 0.1, 10, 8), X.gem, cx, top - r * 0.48, cz + r * 1.17);
      });
      part("e_feather", "Head", function (o) {
        var f = new T.Group(); f.position.set(cx + r * 0.35, top + r * 0.2, cz - r * 0.25); f.rotation.z = -0.4; o.add(f);
        mesh(f, new T.SphereGeometry(1, 16, 12), X.feather, 0, r * 0.35, 0).scale.set(r * 0.26, r * 0.55, r * 0.05);
        mesh(f, new T.SphereGeometry(1, 12, 10), X.gold, 0, r * 0.45, r * 0.03).scale.set(r * 0.15, r * 0.25, r * 0.03);
        mesh(f, new T.SphereGeometry(1, 12, 10), X.blue, 0, r * 0.45, r * 0.05).scale.set(r * 0.1, r * 0.17, r * 0.03);
      });
      part("e_jata", "Head", function (o) { mesh(o, new T.SphereGeometry(r * 0.45, 16, 12), X.jata, cx, top + r * 0.02, cz - r * 0.1); mesh(o, new T.TorusGeometry(r * 0.38, r * 0.06, 8, 20), X.dark, cx, top - r * 0.15, cz - r * 0.1).rotation.x = Math.PI / 2; });
      ["e_ear", "e_ear_big"].forEach(function (nm, bi) {
        part(nm, "Head", function (o) { [-1, 1].forEach(function (sd) { var t = mesh(o, new T.TorusGeometry(r * (bi ? 0.2 : 0.11), r * (bi ? 0.05 : 0.03), 8, 20), X.gold, cx + sd * (hw * 0.5 + r * 0.02), ey - r * (bi ? 0.75 : 0.6), cz); t.rotation.y = Math.PI / 2; }); });
      });
      part("e_muzzle", "Head", function (o) { sph(o, V(cx, my + r * 0.08, zf - r * 0.22), 1, X.muzzle, r * 0.46, r * 0.33, r * 0.32); sph(o, V(cx, my + r * 0.3, zf + r * 0.08), r * 0.08, X.dark, 1.3, 0.8, 0.8); });
      part("e_beak", "Head", function (o) { var b = mesh(o, new T.ConeGeometry(r * 0.2, r * 0.6, 12), X.beak, cx, ey - r * 0.32, zf + r * 0.15); b.rotation.x = Math.PI / 2 + 0.35; });
      part("e_heads", "Head", function (o) { // Ravana: nine more heads beside his own, each with a small crown and eyes
        for (var i = 1; i <= 9; i++) {
          var sd = i % 2 ? 1 : -1, k = Math.ceil(i / 2), rr = r * (0.82 - k * 0.04), x = cx + sd * k * r * 1.55, y = (hb.min.y + hb.max.y) / 2 + k * r * 0.04, z = cz - k * r * 0.18;
          sph(o, V(x, y, z), rr, X.skin, 1, 1.12, 1);
          mesh(o, new T.CylinderGeometry(rr * 0.12, rr * 0.8, rr * 0.95, 14), X.gold, x, y + rr * 1.25, z);
          [-1, 1].forEach(function (s2) { sph(o, V(x + s2 * rr * 0.35, y + rr * 0.15, z + rr * 0.92), rr * 0.1, X.dark); });
          mesh(o, new T.BoxGeometry(rr * 0.6, rr * 0.08, rr * 0.08), X.dark, x, y - rr * 0.35, z + rr * 0.9);
        }
      });
      part("e_neck", "spine_03", function (o) {
        var y = tb.max.y + 0.005, t = mesh(o, new T.TorusGeometry(1, 0.06, 8, 32), X.gold, x0, y - 0.01, zc + 0.012); t.scale.set(tw * 0.2, (front(y - 0.03) - backZ(y - 0.03)) * 0.55 + 0.01, tw * 0.2); t.rotation.x = Math.PI / 2 + 0.45;
        mesh(o, new T.SphereGeometry(0.014, 10, 8), X.gem, x0, y - 0.075, front(y - 0.075) + 0.012);
      });
      part("e_sash", "spine_03", function (o) {
        var yT = tb.max.y - 0.01, yB = tb.min.y + 0.05, yM = (yT + yB) / 2, pts = [V(x0 - tw * 0.36, yT, front(yT) + 0.005), V(x0 - tw * 0.12, yT - (yT - yB) * 0.3, front(yT - (yT - yB) * 0.3) + 0.02), V(x0 + tw * 0.18, yM - 0.03, front(yM) + 0.025), V(x0 + tw * 0.4, yB, front(yB) + 0.02), V(x0 + tw * 0.48, yB + 0.02, zc), V(x0 + tw * 0.2, yM, backZ(yM) - 0.025), V(x0 - tw * 0.36, yT, backZ(yT) - 0.01), V(x0 - tw * 0.45, yT + 0.02, zc)];
        var tube = mesh(o, new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 48, 0.022, 6, true), X.sash, 0, 0, 0); tube.scale.set(1, 1, 1);
      });
      // v124 (owner 2026-12-23 "Sita ki saree undali … andariki all ladies"): the saree pallu: from the right hip across the chest,
      // over the left shoulder and down the back, gold zari borders on both edges (only for the saree look)
      X.pallu = M2("#d81b60", 0.75); X.pallu.side = T.DoubleSide; X.zari = M2(GOLD, 0.35, 0.7);
      part("e_pallu", "spine_03", function (o) {
        var yT = tb.max.y, yB = tb.min.y, hT = yT - yB, ys = yT + 0.02;
        var pts = [V(x0 - tw * 0.5, yB - 0.02, front(yB) + 0.06), V(x0 - tw * 0.22, yB + hT * 0.35, front(yB + hT * 0.35) + 0.05), V(x0 + tw * 0.12, yB + hT * 0.72, front(yB + hT * 0.72) + 0.045),
          V(x0 + tw * 0.3, yT - 0.01, front(yT - 0.01) + 0.02), V(x0 + tw * 0.34, ys, zc), V(x0 + tw * 0.3, yT - 0.02, backZ(yT - 0.02) - 0.025),
          V(x0 + tw * 0.2, yB + hT * 0.4, backZ(yB + hT * 0.4) - 0.035), V(x0 + tw * 0.12, yB - hT * 0.25, backZ(yB) - 0.07), V(x0 + tw * 0.08, yB - hT * 0.75, backZ(yB) - 0.12)];
        var cv = new T.CatmullRomCurve3(pts), N = 70, W = Math.max(0.15, tw * 0.56), pos = [], idx = [], eA = [], eB = [];
        for (var i = 0; i <= N; i++) {
          var u = i / N, p = cv.getPointAt(u), tg = cv.getTangentAt(u), out = p.y > yT - 0.005 ? V(0, 1, 0) : V(0, 0, p.z - zc >= 0 ? 1 : -1);
          var sd = new T.Vector3().crossVectors(tg, out).normalize(), w = W * (u < 0.12 ? 0.55 + u * 3.75 : u > 0.4 && u < 0.6 ? 0.8 : 1);
          var a = p.clone().add(sd.clone().multiplyScalar(w / 2)), b = p.clone().sub(sd.clone().multiplyScalar(w / 2)); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); eA.push(a); eB.push(b);
          if (i < N) { var k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
        }
        var gm = new T.BufferGeometry(); gm.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gm.setIndex(idx); gm.computeVertexNormals();
        o.add(new T.Mesh(gm, X.pallu));
        [eA, eB].forEach(function (E) { o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(E), 70, 0.009, 5, false), X.zari)); });
        var tip = cv.getPointAt(1); o.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(eA[N], eB[N]), 2, 0.016, 5, false), X.zari)); // the wide zari at the end
      });
      part("e_belt", "pelvis", function (o) { var y = tb.min.y + 0.01, t = mesh(o, new T.TorusGeometry(1, 0.035, 8, 32), X.gold, x0, y, zc); t.scale.set(tw * 0.5, td * 0.62, 0.35); t.rotation.x = Math.PI / 2; });
      part("e_armour", "spine_03", function (o) {
        var y0 = tb.min.y + 0.02, y1 = tb.max.y - 0.01, ym = (y0 + y1) / 2, s = mesh(o, new T.SphereGeometry(1, 28, 18, 0, Math.PI, Math.PI * 0.2, Math.PI * 0.62), X.gold, x0, ym, zc + 0.005);
        s.scale.set(tw * 0.55, (y1 - y0) * 0.62, Math.max(0.05, front(ym) - zc) + 0.02); s.material = X.gold;
        mesh(o, new T.SphereGeometry(0.022, 12, 8), M2("#ff8f00", 0.3, 0.3), x0, ym + (y1 - y0) * 0.15, front(ym + (y1 - y0) * 0.15) + 0.03);
      });
      part("e_tail", "pelvis", function (o) {
        var y = tb.min.y - 0.02, z0 = backZ(tb.min.y + 0.02), pts = [V(x0, y, z0 + 0.01), V(x0 + 0.06, y - 0.22, z0 - 0.2), V(x0 + 0.14, y - 0.12, z0 - 0.42), V(x0 + 0.18, y + 0.25, z0 - 0.5), V(x0 + 0.15, y + 0.55, z0 - 0.42), V(x0 + 0.06, y + 0.62, z0 - 0.3), V(x0 + 0.02, y + 0.52, z0 - 0.28)];
        mesh(o, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.024, 8, false), X.tail, 0, 0, 0);
      });
      part("e_wings", "spine_03", function (o) {
        var y = tb.max.y - 0.08, z = backZ(y) - 0.05;
        [-1, 1].forEach(function (sd) {
          var sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.35, 0.32, 0.78, 0.3); sh.quadraticCurveTo(0.62, 0.0, 0.66, -0.42); sh.quadraticCurveTo(0.35, -0.38, 0.05, -0.3); sh.lineTo(0, 0);
          var w = new T.Mesh(new T.ShapeGeometry(sh, 10), X.wing); w.position.set(x0 + sd * tw * 0.15, y, z); w.scale.set(sd, 1, 1); w.rotation.y = -sd * 0.55; o.add(w);
          for (var k = 1; k <= 4; k++) { var f = new T.Mesh(new T.BoxGeometry(0.02, 0.36 - k * 0.03, 0.01), M2("#4e342e", 0.9)); f.position.set(0.12 + k * 0.13, -0.08 - k * 0.02, 0.006); w.add(f); }
        });
      });
      part("e_quiver", "spine_03", function (o) {
        var q = new T.Group(), ym = (tb.min.y + tb.max.y) / 2 + 0.06; q.position.set(x0 + 0.03, ym, backZ(ym) - 0.065); q.rotation.z = -0.5; o.add(q);
        mesh(q, new T.CylinderGeometry(0.05, 0.042, 0.5, 14), M2("#6d4c41", 0.85), 0, 0, 0);
        mesh(q, new T.TorusGeometry(0.05, 0.008, 6, 16), X.gold, 0, 0.24, 0).rotation.x = Math.PI / 2;
        for (var k = 0; k < 5; k++) { var ax = (k - 2) * 0.016, az = (k % 2 ? 1 : -1) * 0.012; mesh(q, new T.CylinderGeometry(0.004, 0.004, 0.22, 6), X.wood, ax, 0.33, az); mesh(q, new T.BoxGeometry(0.004, 0.06, 0.026), M2("#e53935", 0.8), ax, 0.42, az); }
      });
      // weapons in the hands: built round the hand in the bind pose and carried by the hand bone
      function handFrame(sd) {
        var hbn = it.bones["hand_" + sd], la = it.bones["lowerarm_" + sd]; if (!hbn || !la) return null;
        var H = hbn.getWorldPosition(new T.Vector3()), El = la.getWorldPosition(new T.Vector3()), d = H.clone().sub(El).normalize();
        return { H: H, d: d, G: H.clone().add(d.clone().multiplyScalar(0.06)), f: V(0, 0, 1) };
      }
      var FR = handFrame("r"), FL = handFrame("l");
      if (FR) {
        part("e_w_gada", "hand_r", function (o) { var a = FR.f.clone().multiplyScalar(0.55).sub(FR.d.clone().multiplyScalar(0.85)).normalize(), p0 = FR.G.clone().sub(a.clone().multiplyScalar(0.08)), p1 = FR.G.clone().add(a.clone().multiplyScalar(0.5)); rod(o, p0, p1, 0.016, X.wood); sph(o, p1.clone().add(a.clone().multiplyScalar(0.08)), 0.1, X.gold, 1, 1.2, 1); var tr = mesh(o, new T.TorusGeometry(0.1, 0.012, 8, 20), M2(GOLD2, 0.4, 0.6), 0, 0, 0); tr.position.copy(p1.clone().add(a.clone().multiplyScalar(0.08))); tr.quaternion.setFromUnitVectors(V(0, 0, 1), a); sph(o, p1.clone().add(a.clone().multiplyScalar(0.21)), 0.025, X.gold); });
        part("e_w_sword", "hand_r", function (o) { var a = FR.d.clone().multiplyScalar(0.9).add(FR.f.clone().multiplyScalar(0.35)).normalize(), b = mesh(o, new T.BoxGeometry(0.035, 0.6, 0.006), X.steel, 0, 0, 0); b.position.copy(FR.G.clone().add(a.clone().multiplyScalar(0.33))); b.quaternion.setFromUnitVectors(Y, a); var gd = mesh(o, new T.BoxGeometry(0.11, 0.02, 0.02), X.gold, 0, 0, 0); gd.position.copy(FR.G.clone().add(a.clone().multiplyScalar(0.03))); gd.quaternion.setFromUnitVectors(Y, a); });
        part("e_w_spear", "hand_r", function (o) { var a = FR.d.clone().negate(), p0 = FR.G.clone().sub(a.clone().multiplyScalar(0.5)), p1 = FR.G.clone().add(a.clone().multiplyScalar(1.1)); rod(o, p0, p1, 0.013, X.wood); var tp = mesh(o, new T.ConeGeometry(0.03, 0.16, 10), X.steel, 0, 0, 0); tp.position.copy(p1.clone().add(a.clone().multiplyScalar(0.08))); tp.quaternion.setFromUnitVectors(Y, a); });
        part("e_w_flute", "hand_r", function (o) { var a = FR.f.clone().multiplyScalar(0.7).add(V(FR.d.x > 0 ? -0.7 : 0.7, 0, 0)).normalize(), p0 = FR.G.clone().sub(a.clone().multiplyScalar(0.15)), p1 = FR.G.clone().add(a.clone().multiplyScalar(0.3)); rod(o, p0, p1, 0.012, M2("#c8a45a", 0.5)); rod(o, p0, p0.clone().add(a.clone().multiplyScalar(0.04)), 0.014, X.gem); });
        part("e_w_chakra", "hand_r", function (o) { var c0 = FR.G.clone().add(FR.f.clone().multiplyScalar(0.06)).sub(FR.d.clone().multiplyScalar(0.12)), q = new T.Group(); q.position.copy(c0); q.quaternion.setFromUnitVectors(V(0, 0, 1), FR.f); o.add(q); mesh(q, new T.TorusGeometry(0.075, 0.012, 8, 28), X.gold, 0, 0, 0); for (var k = 0; k < 12; k++) { var an = k / 12 * Math.PI * 2, sp = mesh(q, new T.ConeGeometry(0.012, 0.035, 6), X.gold, Math.cos(an) * 0.095, Math.sin(an) * 0.095, 0); sp.rotation.z = an - Math.PI / 2; } for (k = 0; k < 3; k++) { var bb = mesh(q, new T.BoxGeometry(0.14, 0.008, 0.006), M2(GOLD2, 0.4, 0.6), 0, 0, 0); bb.rotation.z = k * Math.PI / 3; } A.e123.chakra = q; });
        part("e_w_dice", "hand_r", function (o) { [[0, 0], [0.03, 0.02]].forEach(function (q) { mesh(o, new T.BoxGeometry(0.028, 0.028, 0.028), M2("#fafafa", 0.5), FR.G.x + q[0], FR.G.y + q[1], FR.G.z + 0.03).rotation.set(0.4, 0.5, 0.2); }); });
      }
      if (FL) {
        part("e_w_bow", "hand_l", function (o) { var a = FL.d, A0 = FL.G.clone().add(a.clone().multiplyScalar(0.62)), B0 = FL.G.clone().sub(a.clone().multiplyScalar(0.62)), K0 = FL.G.clone().add(FL.f.clone().multiplyScalar(0.32)); mesh(o, new T.TubeGeometry(new T.QuadraticBezierCurve3(A0, K0, B0), 24, 0.012, 6, false), X.wood, 0, 0, 0); rod(o, A0, B0, 0.0025, M2("#f5f5f5", 0.6)); sph(o, A0, 0.018, X.gold); sph(o, B0, 0.018, X.gold); });
      }
      stat3.parts++;
    },
    dress: function (P, o, it, hexC, skin) {
      var e = o.epic || null, X = it.acc && it.acc.e123; if (!X) return; stat3.dress++;
      var on = function (n, v) { if (P[n]) P[n].visible = !!v; };
      var FM = o.mask === "full", HS0 = !!o.suit;
      on("e_crown_tall", e && e.crown === "tall" && !FM); on("e_crown_band", e && (e.crown === "band" || e.crown === "feather") && !FM); on("e_feather", e && e.crown === "feather" && !FM); on("e_jata", e && e.crown === "jata" && !FM);
      on("e_ear", e && e.jewel && !e.earrings && !FM); on("e_ear_big", e && e.earrings && !FM); on("e_muzzle", e && e.muzzle && !FM); on("e_beak", e && e.beak && !FM); on("e_heads", e && e.heads > 1 && !FM);
      on("e_neck", e && e.jewel && !HS0); on("e_sash", e && e.sash && !HS0); on("e_belt", e && (e.jewel || e.armour) && !HS0 && o.top !== "saree" && o.top !== "dress"); on("e_armour", e && e.armour && !HS0);
      var SR = window.MM126 ? window.MM126.sareeOf(o) : null; // v126: one place says what the saree wears (pallu on / off, colours)
      on("e_pallu", o.top === "saree" && !HS0 && !FM && (SR ? SR.pallu : !!(e || o.pallu))); // v124: saree pallu (epic women; o.pallu = any saree)
      if (SR && X.pallu) { X.pallu.color.copy(hexC(SR.palluCol, "#ffb300")); X.zari.color.copy(hexC(SR.zari, GOLD)); }
      on("e_tail", e && e.tail); on("e_wings", e && e.wings); on("e_quiver", e && e.quiver);
      ["gada", "sword", "spear", "flute", "chakra", "dice", "bow"].forEach(function (w) { on("e_w_" + w, e && e.weapon === w); });
      if (!e) return;
      if (e.crownCol) X.gold.color.copy(hexC(e.crownCol, GOLD)); else X.gold.color.copy(hexC(GOLD, GOLD));
      if (e.sash) X.sash.color.copy(hexC(e.sash, "#e65100"));
      if (X.pallu && !SR) { if (e.pallu) X.pallu.color.copy(hexC(e.pallu, "#ffb300")); else X.pallu.color.copy(hexC(o.topCol, "#d81b60")).multiplyScalar(0.7); X.zari.color.copy(hexC(e.zari || GOLD, GOLD)); }
      X.tail.color.copy(skin).multiplyScalar(0.82); X.skin.color.copy(skin).multiplyScalar(0.95);
      if (e.muzzle) X.muzzle.color.copy(hexC(e.muzzle, "#f5d6a8"));
      if (e.wings) X.wing.color.copy(hexC(e.wings, "#6d4c41"));
      X.jata.color.copy(hexC(o.type === "oldman" || o.type === "oldwoman" ? "#c8c8c8" : o.hairCol, "#1b1b1b"));
    },
    env: function (kind, K) { var f = ENV3[kind]; if (!f) return false; try { f(K); stat3.env[kind] = (stat3.env[kind] || 0) + 1; } catch (er) { stat3.err = String(er && er.message || er); } return true; },
    stat: function () { return stat3; }
  };
  var ENV3 = {}; // filled in step 3 (3D sets)

  var MM123 = window.MM123 = { v: 123, CAST: CAST, find: find, castIn: castIn, entry: entry, look: look, back2d: back2d, torso2d: torso2d, hand2d: hand2d, head2d: head2d, heads2d: heads2d, chakra: chakra, crown2d: crownShape, feather2d: feather,
    stat: function () { return { d2: stat2, d3: stat3 }; }, ENV3: ENV3, shade: shade, GOLD: GOLD };
})();

/* ---------------------------------------------------------------- v123 step 3: PROPS + 2D BACKDROPS + 3D SETS */
(function () {
  "use strict";
  var MM = window.MM123; if (!MM) return;
  var GOLD = MM.GOLD, GOLD2 = "#a8862a", shade = MM.shade, c, S = Math.sin, PI = Math.PI;
  var st = { props: {}, backs: {}, err: null };
  function R(a, b) { var v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }
  function P(p, col) { c.beginPath(); c.moveTo(p[0], p[1]); for (var k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); c.fillStyle = col; c.fill(); }
  function L(x0, y0, x1, y1, w, col) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  function Q(x0, y0, cx, cy, x1, y1, w, col) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  function O(x, y, rx, ry, col, r) { c.beginPath(); c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), r || 0, 0, 6.2832); c.fillStyle = col; c.fill(); }
  function F(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function LG(y0, y1, a, b, m) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); if (m) g.addColorStop(0.55, m); g.addColorStop(1, b); return g; }
  function glow(x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(" + rgb + "," + a + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
  function lt(ob, t) { if (ob.rev && window.HSrevSeek && ob.b > ob.a) t = Math.max(ob.a, ob.a + ob.b - t); return Math.max(0, t - (ob.a || 0)); }

  /* ---------- props (units: 1 = Hh * 0.062 at size 100; origin = the ground point) ---------- */
  var NM = { ebow: "Bow (dhanussu)", equiver: "Arrows + quiver", egada: "Gada", echakra: "Sudarshana chakra", econch: "Conch (shankham)", eflute: "Flute (murali)", ecrown: "Crown (kireetam)",
    eratham: "Chariot (ratham)", epushpaka: "Pushpaka vimanam", esetu: "Rama setu stones", edeer: "Golden deer", eshiva: "Shiva dhanussu", edeepam: "Deepam", epillar: "Palace pillar", ehut: "Ashram hut (kuteeram)", elotus: "Lotus" };
  var BK = { eayodhya: "Ayodhya palace", eashram: "Panchavati ashram", elanka: "Lanka", ekishkindha: "Kishkindha", ekuru: "Kurukshetra", ecourt: "Hastinapura court" };
  var MOVE = { eratham: 0.14, epushpaka: 0.16, edeer: 0.1 }; // ob.mv lr / rl moves these across the frame (like the vehicles)
  var HALFW = { eratham: 9, epushpaka: 7, edeer: 2.5 };
  var DF = { ebow: [30, 92, 100], equiver: [36, 92, 100], egada: [70, 92, 100], echakra: [50, 60, 100], econch: [44, 92, 100], eflute: [56, 92, 100], ecrown: [50, 92, 100], eratham: [50, 92, 80], epushpaka: [50, 30, 90],
    esetu: [50, 95, 100], edeer: [70, 93, 100], eshiva: [50, 92, 100], edeepam: [20, 94, 100], epillar: [12, 95, 100], ehut: [78, 92, 100], elotus: [40, 96, 100] };
  Object.keys(BK).forEach(function (k) { DF[k] = [50, 62, 100]; });

  function bowShape(x, y0, y1, bend, w, col) { Q(x, y0, x + bend, (y0 + y1) / 2, x, y1, w, col); L(x, y0, x, y1, w * 0.18, "#f5f5f5"); O(x, y0, w * 0.8, w * 0.8, GOLD); O(x, y1, w * 0.8, w * 0.8, GOLD); }
  function arrow(x, y, a, l) { var dx = Math.cos(a), dy = Math.sin(a); L(x, y, x + dx * l, y + dy * l, 0.06, "#6d4c41"); P([x + dx * (l + 0.35), y + dy * (l + 0.35), x + dx * l - dy * 0.14, y + dy * l + dx * 0.14, x + dx * l + dy * 0.14, y + dy * l - dx * 0.14], "#cfd8dc"); P([x, y, x - dx * 0.45 - dy * 0.18, y - dy * 0.45 + dx * 0.18, x - dx * 0.25, y - dy * 0.25, x - dx * 0.45 + dy * 0.18, y - dy * 0.45 - dx * 0.18], "#e53935"); }
  function horse(x, ph, mv, col) {
    var B = col || "#fafafa", D = shade(B, 0.78), g = mv ? 0.45 : 0, by = -3.3 - (mv ? Math.abs(S(ph)) * 0.2 : 0);
    [[1.1, 0, D], [-1.2, PI, D], [1.1, PI, B], [-1.2, 0, B]].forEach(function (q) { var a = g * S(ph + q[1]); L(x + q[0], by + 0.4, x + q[0] + S(a) * 1.9, by + 0.4 + Math.cos(a) * 1.9 + 0.6, 0.34, q[2]); L(x + q[0] + S(a) * 1.9, by + 2.6, x + q[0] + S(a) * 1.9, by + 2.95, 0.36, "#3e2723"); });
    O(x, by, 1.9, 0.95, B); P([x + 1.3, by - 0.3, x + 2.3, by - 2.0, x + 2.9, by - 1.7, x + 2.0, by + 0.1], B); O(x + 2.95, by - 1.85, 0.75, 0.38, B, 0.5);
    P([x + 1.3, by - 0.6, x + 2.2, by - 2.25, x + 1.8, by - 2.3, x + 1.0, by - 0.7], "#5d4037"); Q(x - 1.8, by - 0.3, x - 2.9, by + 0.2 + (mv ? S(ph) * 0.3 : 0), x - 2.6, by + 1.4, 0.35, "#5d4037");
    O(x + 3.05, by - 1.95, 0.09, 0.09, "#222"); L(x + 2.4, by - 1.6, x + 0.6, by - 0.6, 0.12, "#c62828"); O(x, by - 0.2, 1.0, 0.5, "#c62828"); L(x - 0.9, by - 0.2, x + 0.9, by - 0.2, 0.12, GOLD);
  }
  function wheel(x, y, r, sp) { c.save(); c.translate(x, y); c.rotate(sp); c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.lineWidth = r * 0.16; c.strokeStyle = "#6d4c41"; c.stroke(); for (var i = 0; i < 8; i++) { var a = i / 8 * PI * 2; L(0, 0, Math.cos(a) * r, Math.sin(a) * r, r * 0.07, "#8d6e63"); } O(0, 0, r * 0.18, r * 0.18, GOLD); c.beginPath(); c.arc(0, 0, r * 1.02, 0, 6.2832); c.lineWidth = r * 0.05; c.strokeStyle = GOLD; c.stroke(); c.restore(); }
  function deer(ph, mv, l) {
    var by = -2.6 - (mv ? Math.abs(S(ph)) * 0.5 : 0.04 * S(l * 2)), g = mv ? 0.55 : 0;
    [[0.8, 0], [-0.9, PI], [0.8, PI], [-0.9, 0]].forEach(function (q, i) { var a = g * S(ph + q[1]); L(q[0], by + 0.3, q[0] + S(a) * 2.2, by + 0.3 + Math.cos(a) * 2.2, 0.2, i < 2 ? "#c9a227" : "#e0b83a"); });
    O(0, by, 1.35, 0.65, "#e5bb35"); O(0, by + 0.2, 1.0, 0.35, "#f6e7a6"); P([0.9, by - 0.2, 1.6, by - 1.6, 2.0, by - 1.4, 1.3, by + 0.1], "#e5bb35"); O(2.05, by - 1.65, 0.48, 0.26, "#e5bb35", 0.4);
    [[-0.5, -0.1], [0.1, -0.25], [0.6, 0], [-0.1, 0.15], [-0.8, 0.12]].forEach(function (q) { O(q[0], by + q[1], 0.11, 0.08, "#fafafa"); });
    L(1.85, by - 1.85, 1.6, by - 2.8, 0.08, "#8d6e63"); L(1.75, by - 2.3, 1.35, by - 2.6, 0.06, "#8d6e63"); L(2.05, by - 1.9, 2.25, by - 2.75, 0.08, "#8d6e63"); O(2.3, by - 1.7, 0.07, 0.07, "#222"); O(-1.3, by - 0.3, 0.25, 0.14, "#fafafa", -0.6);
    for (var k = 0; k < 4; k++) { var s = (l * 1.3 + k * 0.25) % 1; glow(-1.5 + R(k, Math.floor(l * 1.3 + k * 0.25)) * 3.5, by - 0.8 + R(k + 3, Math.floor(l * 1.3)) * 1.6, 0.35 * (1 - s), "255,240,150", 0.9 * (1 - s)); }
  }
  function piece(T, ob, l) {
    var mv = MOVE[T] && (ob.mv === "lr" || ob.mv === "rl"), ph = l * (+ob.spd || 1) * 7;
    c.lineCap = "round"; c.lineJoin = "round";
    if (T === "ebow") { bowShape(0, -6, -0.6, 1.9, 0.26, "#8d5524"); L(-0.05, -3.6, -0.05, -3.0, 0.32, "#c62828"); O(0, -0.3, 0.9, 0.25, "#6d4c41"); }
    else if (T === "equiver") { c.save(); c.rotate(-0.12); P([-0.55, -0.1, 0.55, -0.1, 0.65, -3.6, -0.65, -3.6], "#6d4c41"); L(-0.6, -3.1, 0.6, -3.1, 0.18, GOLD); L(-0.55, -1.0, 0.55, -1.0, 0.14, GOLD); for (var i = -2; i <= 2; i++) arrow(i * 0.2, -3.6, -PI / 2 + i * 0.06, 1.4); c.restore(); }
    else if (T === "egada") { L(0, -0.2, 0, -3.3, 0.32, "#8d6e63"); L(-0.3, -0.5, 0.3, -0.5, 0.25, GOLD); O(0, -4.3, 1.15, 1.35, GOLD); O(-0.35, -4.6, 0.35, 0.45, "#f3dc8a"); L(-1.1, -4.3, 1.1, -4.3, 0.18, GOLD2); L(0, -5.6, 0, -6.2, 0.22, GOLD); O(0, -6.3, 0.22, 0.22, GOLD); }
    else if (T === "echakra") { MM.chakra(c, 0, 0, 1.4, l); }
    else if (T === "econch") { c.save(); c.translate(0, -0.9); c.rotate(-0.25); O(0, 0, 1.6, 0.85, "#fdf6ec"); P([1.3, -0.5, 2.6, 0, 1.3, 0.5], "#f5ead6"); for (i = 0; i < 4; i++) { c.beginPath(); c.arc(-0.9 + i * 0.12, -0.1, 0.55 - i * 0.12, 0, PI * 1.5); c.lineWidth = 0.07; c.strokeStyle = "#d7c4a3"; c.stroke(); } O(0.4, 0.3, 0.8, 0.22, "#f8bbd0"); L(-1.4, 0.1, 1.3, -0.1, 0.12, GOLD); c.restore(); }
    else if (T === "eflute") { c.save(); c.translate(0, -0.45); L(-2.6, 0, 2.6, 0, 0.32, "#c8a45a"); L(-2.6, 0, -2.2, 0, 0.36, "#c62828"); L(2.2, 0, 2.6, 0, 0.36, "#c62828"); for (i = 0; i < 6; i++) O(-1.2 + i * 0.5, -0.02, 0.08, 0.08, "#4e342e"); MM.feather2d(c, 2.4, -0.2, 1.4, 1.0); c.restore(); }
    else if (T === "ecrown") { O(0, -0.35, 2.0, 0.5, "#b71c1c"); L(-1.8, -0.4, 1.8, -0.4, 0.12, GOLD); MM.crown2d(c, "tall", 0, 0.1, 1.6); glow(0, -2.2, 2.6, "255,215,64", 0.25 + 0.1 * S(l * 3)); }
    else if (T === "eratham") {
      horse(5.0, ph, mv, "#fafafa"); horse(6.6, ph + 0.6, mv, "#eceff1"); L(1.8, -3.6, 5.4, -3.6, 0.25, "#6d4c41");
      P([-4.2, -2.4, 2.4, -2.4, 3.0, -4.6, -4.4, -4.6], "#8d1c1c"); P([-4.2, -2.4, 2.4, -2.4, 2.2, -2.9, -4.0, -2.9], GOLD); for (i = 0; i < 5; i++) O(-3.4 + i * 1.3, -3.7, 0.25, 0.25, GOLD);
      L(-3.6, -4.6, -3.6, -9.5, 0.2, "#6d4c41"); L(1.8, -4.6, 1.8, -8.0, 0.2, "#6d4c41"); P([-4.4, -8.4, 2.6, -8.4, 1.4, -9.6, -3.4, -9.6], "#fbc02d"); P([-3.6, -9.5, -3.6, -11.4, -1.4, -10.8 + S(l * 5) * 0.2, -3.6, -10.2], "#ff6f00");
      O(-2.8, -10.8, 0.28, 0.32, "#d9822b"); wheel(-1.2, -2.0, 2.0, mv ? (ob.mv === "rl" ? -1 : 1) * l * (+ob.spd || 1) * 3 : 0);
    }
    else if (T === "epushpaka") {
      var bob = S(l * 1.6) * 0.35; c.translate(0, bob - 0.5);
      glow(0, -1.5, 7, "255,215,64", 0.25); P([-6.5, -1.5, 6.5, -1.5, 5, 0.6, -5, 0.6], GOLD); P([-6.5, -1.5, 6.5, -1.5, 6.1, -0.9, -6.1, -0.9], "#c62828");
      O(7.1, -2.6, 0.6, 0.5, "#fafafa"); Q(6.4, -1.4, 7.6, -1.6, 7.0, -2.4, 0.5, "#fafafa"); P([7.5, -2.7, 8.3, -2.5, 7.5, -2.35], "#ffa000"); P([-6.5, -1.5, -8, -3.2, -6.6, -2.4, -7.4, -3.6, -5.8, -2.0], "#fafafa");
      for (i = -2; i <= 2; i++) { var hx = i * 2.2, hh = 3.4 - Math.abs(i) * 0.7; P([hx - 0.8, -1.5, hx + 0.8, -1.5, hx + 0.5, -1.5 - hh, hx, -2.1 - hh, hx - 0.5, -1.5 - hh], i % 2 ? "#f3dc8a" : GOLD); O(hx, -2.3 - hh, 0.18, 0.22, "#ff8f00"); }
      P([-1.6, -1.5, 1.6, -1.5, 0.9, -6.2, 0, -7.6, -0.9, -6.2], GOLD); for (i = 1; i < 6; i++) L(-1.5 + i * 0.12, -1.5 - i * 0.9, 1.5 - i * 0.12, -1.5 - i * 0.9, 0.08, GOLD2); O(0, -7.9, 0.3, 0.35, "#ff6f00"); P([0, -7.9, 0, -9.0, 1.2, -8.6 + S(l * 6) * 0.15, 0, -8.3], "#ff6f00");
      for (i = 0; i < 5; i++) { var cl = R(i, 9); O(-5 + i * 2.5, 1.0 + cl * 0.4, 1.4, 0.45, "rgba(255,255,255,0.75)"); }
    }
    else if (T === "esetu") {
      P([-9, -0.3, 9, -0.3, 9, 0.4, -9, 0.4], "rgba(41,121,255,0.55)"); for (i = 0; i < 7; i++) {
        var sx = -7.2 + i * 2.4, sy = -0.55 + S(l * 1.4 + i) * 0.12; O(sx, sy, 1.1, 0.55, i % 2 ? "#9e9e9e" : "#8d8d8d"); O(sx - 0.3, sy - 0.2, 0.45, 0.18, "#bdbdbd");
        c.save(); c.fillStyle = "#e65100"; c.font = "bold 0.48px 'Noto Sans Telugu', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("శ్రీరామ", sx, sy + 0.04); c.restore();
      }
      for (i = 0; i < 6; i++) L(-8 + i * 3.1 + S(l + i) * 0.4, 0.15, -7.2 + i * 3.1 + S(l + i) * 0.4, 0.15, 0.06, "rgba(255,255,255,0.7)");
    }
    else if (T === "edeer") deer(ph, mv, l);
    else if (T === "eshiva") { L(-2.2, 0, -1.6, -2.6, 0.3, "#6d4c41"); L(2.2, 0, 1.6, -2.6, 0.3, "#6d4c41"); L(-2.4, -2.6, 2.4, -2.6, 0.4, "#8d6e63"); c.save(); c.translate(0, -3.4); c.rotate(PI / 2); bowShape(0, -6.5, 6.5, -1.6, 0.42, "#263238"); c.restore(); O(0, -3.4, 0.5, 0.35, GOLD); glow(0, -3.6, 7, "120,170,255", 0.12 + 0.06 * S(l * 2)); O(-4.5, -3.7, 0.18, 0.18, "#90caf9"); O(4.5, -3.7, 0.18, 0.18, "#90caf9"); }
    else if (T === "edeepam") { O(0, -0.35, 0.9, 0.38, "#a1452a"); P([-0.9, -0.4, 0.9, -0.4, 0.55, 0, -0.55, 0], "#8d3a22"); var fl = 1 + 0.12 * S(l * 13) + 0.06 * S(l * 29); glow(0, -1.2, 2.2 * fl, "255,190,80", 0.45); O(0, -1.0 * fl, 0.24, 0.55 * fl, "#ffb300"); O(0, -0.85 * fl, 0.12, 0.3 * fl, "#fff59d"); }
    else if (T === "epillar") { F(-0.9, -0.6, 1.8, 0.6, "#e0d6c2"); F(-1.1, -1.0, 2.2, 0.4, GOLD); F(-0.65, -12, 1.3, 11, "#f3ede0"); for (i = 0; i < 3; i++) L(-0.3 + i * 0.3, -11.6, -0.3 + i * 0.3, -1.2, 0.07, "#d8ccb4"); F(-1.1, -12.6, 2.2, 0.6, GOLD); F(-1.4, -13.2, 2.8, 0.6, "#e0d6c2"); for (i = 0; i < 3; i++) { O(0, -3.2 - i * 3.3, 0.75, 0.22, GOLD); } O(0, -7.2, 0.2, 0.2, "#c62828"); }
    else if (T === "ehut") { F(-3, -3.2, 6, 3.2, "#b7895a"); F(-3, -0.4, 6, 0.4, "#8d6e4f"); P([-4.0, -3.0, 4.0, -3.0, 0, -6.8], "#c9a85f"); for (i = 0; i < 9; i++) L(-3.6 + i * 0.9, -3.0, -0.3 + i * 0.08, -6.4, 0.08, "#a68a45"); F(-0.8, -2.4, 1.6, 2.4, "#4e342e"); O(-2.1, -1.9, 0.45, 0.45, "#e65100"); L(1.6, -2.3, 2.6, -2.3, 0.1, "#fafafa"); O(2.1, -0.15, 0.5, 0.15, "#a1452a"); }
    else if (T === "elotus") { O(-1.3, -0.05, 1.4, 0.3, "#2e7d32"); O(1.4, 0, 1.2, 0.26, "#388e3c"); L(0, -0.1, 0.1, -1.1, 0.1, "#2e7d32"); var sw2 = S(l * 1.2) * 0.04; c.save(); c.translate(0.1, -1.3); c.rotate(sw2); for (i = -3; i <= 3; i++) { c.save(); c.rotate(i * 0.32); O(0, -0.7, 0.32, 0.8, i % 2 ? "#f48fb1" : "#ec407a"); c.restore(); } O(0, -0.3, 0.3, 0.2, "#fdd835"); c.restore(); }
  }

  /* ---------- full-frame backdrops (pixels; ob.y sets the horizon) ---------- */
  function sky(W, fy, a, b, m) { F(0, 0, W, fy + 2, LG(0, fy, a, b, m)); }
  function clouds(W, fy, u, n, col, t) { for (var k = 0; k < n; k++) { var x = ((R(k, 1) * W + (t || 0) * u * 0.6 * (0.5 + R(k, 2))) % (W + u * 12)) - u * 6, y = fy * (0.12 + R(k, 3) * 0.35); O(x, y, u * (3 + R(k, 4) * 3), u * (1 + R(k, 5)), col); O(x + u * 2.5, y + u * 0.3, u * 2.4, u * 0.9, col); } }
  function dome(x, y, w, col) { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w, y - w * 1.5, x, y - w * 1.9); c.quadraticCurveTo(x + w, y - w * 1.5, x + w, y); c.closePath(); c.fillStyle = col; c.fill(); L(x, y - w * 1.9, x, y - w * 2.4, w * 0.12, GOLD); O(x, y - w * 2.45, w * 0.14, w * 0.18, GOLD); }
  function flag(x, y, h, col, t) { L(x, y, x, y - h, h * 0.03, "#5d4037"); P([x, y - h, x + h * 0.45, y - h * 0.9 + S(t * 4 + x) * h * 0.04, x, y - h * 0.78], col); }
  function tree(x, y, u, col) { F(x - u * 0.25, y - u * 2.5, u * 0.5, u * 2.5, "#6b4a2b"); O(x, y - u * 3.4, u * 1.7, u * 1.4, col); O(x - u * 1.0, y - u * 2.8, u * 1.1, u * 0.9, shade(col, 0.88)); O(x + u * 1.0, y - u * 2.9, u * 1.1, u * 0.9, shade(col, 1.1)); }
  function palm(x, y, u, t) { Q(x, y, x + u * 0.6, y - u * 3, x + u * 0.3, y - u * 6, u * 0.35, "#7a5a3a"); for (var k = 0; k < 6; k++) { var a = -PI / 2 + (k - 2.5) * 0.55 + S(t * 1.3 + k) * 0.05; Q(x + u * 0.3, y - u * 6, x + u * 0.3 + Math.cos(a) * u * 1.6, y - u * 6 + Math.sin(a) * u * 1.6 - u * 0.6, x + u * 0.3 + Math.cos(a) * u * 2.8, y - u * 6 + Math.sin(a) * u * 2.8 + u * 0.9, u * 0.22, "#3f8a3a"); } }
  function hut(x, y, u) { F(x - u * 2, y - u * 2, u * 4, u * 2, "#b7895a"); P([x - u * 2.7, y - u * 1.9, x + u * 2.7, y - u * 1.9, x, y - u * 4.4], "#c9a85f"); F(x - u * 0.5, y - u * 1.5, u * 1, u * 1.5, "#4e342e"); }
  function bg(T, W, Hh, ob, t) {
    var fy = Hh * (ob.y == null ? 62 : +ob.y) / 100, u = Hh / 60, i, x;
    if (T === "eayodhya") {
      sky(W, fy, "#7ec8f2", "#fde7c4"); clouds(W, fy, u, 6, "rgba(255,255,255,0.8)", t);
      F(0, fy, W, Hh - fy, LG(fy, Hh, "#e7d8b8", "#cdb78c"));
      for (i = 0; i < 6; i++) { x = (i + 0.5) * W / 6; var h0 = u * (10 + R(i, 1) * 6); F(x - u * 4.5, fy - h0, u * 9, h0, i % 2 ? "#f6efe2" : "#efe4cf"); for (var k = 0; k < 3; k++) F(x - u * 3.5 + k * u * 2.6, fy - h0 + u * 2, u * 1.2, u * 2, "#8d6e63"); dome(x, fy - h0, u * 2.4, i % 2 ? "#fff3e0" : "#ffe0b2"); flag(x + u * 3.5, fy - h0, u * 5, "#ff6f00", t); }
      var mx = W / 2, mh = u * 22; F(mx - u * 9, fy - mh, u * 18, mh, "#fff8ec"); F(mx - u * 9.5, fy - mh, u * 19, u * 1.2, GOLD); dome(mx, fy - mh, u * 5, "#ffecb3"); dome(mx - u * 6.5, fy - mh, u * 2.4, "#ffe0b2"); dome(mx + u * 6.5, fy - mh, u * 2.4, "#ffe0b2");
      for (i = 0; i < 6; i++) F(mx - u * 8 + i * u * 3, fy - mh + u * 4, u * 1.1, mh - u * 4, "#efe4cf"); P([mx - u * 2.5, fy, mx + u * 2.5, fy, mx + u * 2.5, fy - u * 6, mx, fy - u * 8.5, mx - u * 2.5, fy - u * 6], "#6d4c41"); flag(mx, fy - mh - u * 9.5, u * 6, "#ff6f00", t);
      for (i = 0; i < 4; i++) F(mx - u * (6 + i * 2), fy + i * u * 1.1, u * (12 + i * 4), u * 1.1, i % 2 ? "#eadcc0" : "#f4ead6");
      for (i = 0; i < 12; i++) { x = W * (i + 0.5) / 12; O(x, fy + u * 0.6, u * 0.7, u * 0.25, "#a1452a"); glow(x, fy - u * 0.2, u * 1.2, "255,190,80", 0.5); }
    } else if (T === "eashram") {
      sky(W, fy, "#8fd0f5", "#e8f5e9"); clouds(W, fy, u, 4, "rgba(255,255,255,0.85)", t);
      for (i = 0; i < 5; i++) O(W * (i + 0.3) / 4.5, fy, W * 0.16, u * (10 + R(i, 7) * 6), i % 2 ? "#5f8f53" : "#4c7d43");
      F(0, fy, W, Hh - fy, LG(fy, Hh, "#7cb85a", "#5d9b45")); var ry = fy + (Hh - fy) * 0.3; F(0, ry, W, u * 3, LG(ry, ry + u * 3, "#64b5f6", "#1e88e5")); for (i = 0; i < 10; i++) L(R(i, 2) * W + ((t || 0) * u * 3) % (W * 0.2), ry + u * (0.6 + R(i, 3) * 2), R(i, 2) * W + u * 2 + ((t || 0) * u * 3) % (W * 0.2), ry + u * (0.6 + R(i, 3) * 2), u * 0.15, "rgba(255,255,255,0.6)");
      for (i = 0; i < 9; i++) tree(W * (i + 0.5) / 9 + R(i, 4) * u * 3, fy + u * 0.5, u * (1.6 + R(i, 5) * 0.8), i % 2 ? "#3f8a3a" : "#2e7d32");
      hut(W * 0.3, fy + u * 2, u * 1.6); hut(W * 0.72, fy + u * 1.5, u * 1.3);
      var fx = W * 0.5, fyy = fy + u * 4; O(fx, fyy, u * 1.6, u * 0.5, "#6d4c41"); var fl = 1 + 0.15 * S((t || 0) * 11); glow(fx, fyy - u * 1.2, u * 4 * fl, "255,170,60", 0.45); P([fx - u * 1, fyy - u * 0.2, fx, fyy - u * 2.8 * fl, fx + u * 1, fyy - u * 0.2], "#ff9800"); P([fx - u * 0.5, fyy - u * 0.2, fx, fyy - u * 1.6 * fl, fx + u * 0.5, fyy - u * 0.2], "#ffeb3b");
      for (i = 0; i < 3; i++) { var sm = ((t || 0) * 0.4 + i / 3) % 1; O(fx + S((t || 0) + i) * u, fyy - u * (3 + sm * 10), u * (0.8 + sm * 2), u * (0.6 + sm * 1.5), "rgba(220,220,220," + (0.45 * (1 - sm)).toFixed(3) + ")"); }
    } else if (T === "elanka") {
      sky(W, fy, "#3b1d4a", "#ff8f00", "#c2185b"); glow(W * 0.8, fy * 0.5, u * 14, "255,200,80", 0.35);
      P([0, fy, W * 0.25, fy - u * 16, W * 0.55, fy - u * 9, W * 0.8, fy - u * 18, W, fy - u * 8, W, fy], "#4e342e");
      for (i = 0; i < 9; i++) { x = W * (0.08 + i * 0.105), h0 = u * (10 + R(i, 8) * 14); var by = fy - u * 4 - R(i, 9) * u * 4; F(x - u * 2.2, by - h0, u * 4.4, h0 + u * 4, i % 2 ? "#e6b422" : "#d4a017"); for (k = 0; k < 4; k++) F(x - u * 1.4, by - h0 + u * (2 + k * 3), u * 2.8, u * 0.6, GOLD2); dome(x, by - h0, u * 2.2, "#ffd54f"); glow(x, by - h0 - u * 2, u * 4, "255,215,64", 0.3); }
      var sy = fy + (Hh - fy) * 0.25; F(0, fy, W, sy - fy, "#5d4037"); F(0, sy, W, Hh - sy, LG(sy, Hh, "#1565c0", "#0d47a1"));
      for (i = 0; i < 16; i++) { var wy = sy + u * (1 + R(i, 4) * (Hh - sy) / u * 0.8), wx = (R(i, 5) * W + (t || 0) * u * 4 * (i % 2 ? 1 : -1)) % W; Q(wx, wy, wx + u * 1.5, wy - u * 0.8, wx + u * 3, wy, u * 0.25, "rgba(255,255,255,0.55)"); }
      for (i = 0; i < 4; i++) { var ax = W * (0.15 + i * 0.22); F(ax - u * 0.4, fy - u * 4, u * 0.8, u * 4, "#6d4c41"); O(ax, fy - u * 5, u * 2.2, u * 1.6, "#2e7d32"); O(ax + u * 0.8, fy - u * 5, u * 0.3, u * 0.3, "#e53935"); }
    } else if (T === "ekishkindha") {
      sky(W, fy, "#9ad0ec", "#f1e3c6"); clouds(W, fy, u, 5, "rgba(255,255,255,0.8)", t);
      P([0, fy, W * 0.12, fy - u * 26, W * 0.3, fy - u * 12, W * 0.45, fy - u * 30, W * 0.62, fy - u * 14, W * 0.82, fy - u * 28, W, fy - u * 15, W, fy], "#8d7b68"); P([W * 0.12, fy - u * 26, W * 0.17, fy - u * 18, W * 0.07, fy - u * 16], "#a4917c"); P([W * 0.45, fy - u * 30, W * 0.52, fy - u * 20, W * 0.39, fy - u * 21], "#a4917c");
      O(W * 0.45, fy - u * 4, u * 5, u * 4.5, "#3e2f24"); O(W * 0.45, fy - u * 3.2, u * 3.6, u * 3.4, "#1f1712");
      F(0, fy, W, Hh - fy, LG(fy, Hh, "#a89270", "#7d6a4e"));
      for (i = 0; i < 10; i++) { x = R(i, 6) * W; var rr = u * (1.5 + R(i, 7) * 3); O(x, fy + u * (1 + R(i, 8) * 8), rr * 1.3, rr, i % 2 ? "#8d8078" : "#7a6e66"); O(x - rr * 0.3, fy + u * (1 + R(i, 8) * 8) - rr * 0.4, rr * 0.5, rr * 0.3, "#a59a92"); }
      for (i = 0; i < 6; i++) tree(W * (0.05 + i * 0.19), fy + u * 0.3, u * 1.5, "#4c7d43");
    } else if (T === "ekuru") {
      sky(W, fy, "#c75b2a", "#f6c27a", "#e88a3c"); var sx = W * 0.72, sy2 = fy * 0.55; glow(sx, sy2, u * 16, "255,220,150", 0.5); O(sx, sy2, u * 4, u * 4, "#fff3c4");
      F(0, fy, W, Hh - fy, LG(fy, Hh, "#b8875a", "#8a5f3a"));
      [[0.02, 0.42, "#ff6f00", fy - u * 0.5], [0.58, 0.98, "#4a148c", fy - u * 0.5]].forEach(function (A, ai) {
        for (var j = 0; j < 26; j++) { var ax = W * (A[0] + (A[1] - A[0]) * j / 25), ay = A[3] + R(j, ai + 3) * u * 1.4; F(ax - u * 0.35, ay - u * 2.2, u * 0.7, u * 2.2, "#3e2723"); O(ax, ay - u * 2.5, u * 0.35, u * 0.35, "#3e2723"); L(ax + u * 0.4, ay, ax + u * 0.6, ay - u * 4.2, u * 0.12, "#5d4037"); if (j % 4 === 0) flag(ax + u * 0.6, ay - u * 2, u * 4, A[2], t); }
      });
      for (i = 0; i < 2; i++) { var cxx = W * (0.25 + i * 0.5), cy = fy + u * 3; P([cxx - u * 4, cy - u * 2, cxx + u * 3, cy - u * 2, cxx + u * 3.5, cy - u * 4, cxx - u * 4.5, cy - u * 4], i ? "#4a148c" : "#8d1c1c"); wheel2(cxx - u * 1, cy, u * 2.2); flag(cxx - u * 3.5, cy - u * 4, u * 7, i ? "#7b1fa2" : "#ff6f00", t); }
      wheel2(W * 0.52, fy + (Hh - fy) * 0.7, u * 3.2, 0.5); for (i = 0; i < 8; i++) { var ar = R(i, 11) * W, ay2 = fy + u * (4 + R(i, 12) * 12); L(ar, ay2, ar + u * 2, ay2 - u * 1.2, u * 0.12, "#4e342e"); }
      for (i = 0; i < 6; i++) { var dz = ((t || 0) * 0.15 + i / 6) % 1; O(W * R(i, 13) + dz * u * 20, fy - u * 2 + R(i, 14) * u * 6, u * (6 + dz * 8), u * (2 + dz * 2), "rgba(210,160,110," + (0.35 * (1 - dz)).toFixed(3) + ")"); }
    } else if (T === "ecourt") {
      F(0, 0, W, fy, LG(0, fy, "#4a1414", "#7b2a1a")); for (i = 0; i < 7; i++) { x = W * (i + 0.5) / 7; c.beginPath(); c.moveTo(x - W / 16, fy * 0.95); c.lineTo(x - W / 16, fy * 0.35); c.quadraticCurveTo(x, fy * 0.08, x + W / 16, fy * 0.35); c.lineTo(x + W / 16, fy * 0.95); c.closePath(); c.fillStyle = "#2b0d0d"; c.fill(); }
      F(0, 0, W, u * 2.5, GOLD); for (i = 0; i < 14; i++) { x = W * (i + 0.5) / 14; Q(x - W / 28, u * 2.5, x, u * 6, x + W / 28, u * 2.5, u * 0.8, "#c62828"); }
      F(0, fy, W, Hh - fy, LG(fy, Hh, "#d8c3a0", "#b89a6e")); P([W * 0.42, fy, W * 0.58, fy, W * 0.75, Hh, W * 0.25, Hh], "#b71c1c"); L(W * 0.42, fy, W * 0.25, Hh, u * 0.4, GOLD); L(W * 0.58, fy, W * 0.75, Hh, u * 0.4, GOLD);
      var tx = W / 2, ty = fy - u * 1; F(tx - u * 4, ty - u * 4, u * 8, u * 4, GOLD); O(tx, ty - u * 9, u * 4, u * 5.5, GOLD); O(tx, ty - u * 8.6, u * 3, u * 4.4, "#b71c1c"); F(tx - u * 4.4, ty - u * 4.5, u * 8.8, u * 1, GOLD2); O(tx, ty - u * 14.5, u * 1.2, u * 1.2, "#c62828"); O(tx - u * 4.4, ty - u * 6, u * 0.8, u * 0.8, GOLD); O(tx + u * 4.4, ty - u * 6, u * 0.8, u * 0.8, GOLD);
      for (i = 0; i < 4; i++) { var px = i < 2 ? W * (0.06 + i * 0.13) : W * (0.81 + (i - 2) * 0.13); F(px - u * 1.3, fy - fy * 0.92, u * 2.6, fy * 0.92 + u * 2, "#f3ede0"); F(px - u * 1.7, fy - fy * 0.92, u * 3.4, u * 1.2, GOLD); F(px - u * 1.7, fy, u * 3.4, u * 1.4, GOLD); }
      for (i = 0; i < 2; i++) { var sx3 = i ? W * 0.68 : W * 0.32; F(sx3 - u * 2, fy - u * 2.5, u * 4, u * 2.5, "#8d6e63"); F(sx3 - u * 2, fy - u * 5, u * 4, u * 2.5, "#c62828"); }
      for (i = 0; i < 2; i++) { var lx = i ? W * 0.9 : W * 0.1, fl2 = 1 + 0.1 * S((t || 0) * 9 + i); glow(lx, fy - u * 8, u * 5 * fl2, "255,190,80", 0.4); O(lx, fy - u * 7.6, u * 0.4, u * 1 * fl2, "#ffb300"); }
    }
  }
  function wheel2(x, y, r, sp) { c.save(); c.translate(x, y); c.scale(r, r); wheel(0, 0, 1, sp || 0); c.restore(); }

  var defs = window.HSobjDefs || (window.HSobjDefs = {}); Object.keys(DF).forEach(function (k) { defs[k] = DF[k]; });
  var NAMES = {}; Object.keys(NM).forEach(function (k) { NAMES[k] = NM[k]; }); Object.keys(BK).forEach(function (k) { NAMES[k] = BK[k]; });
  if (window.HSobjects) { Object.assign(window.HSobjects.names, NAMES); Object.keys(BK).forEach(function (k) { window.HSobjects.fullw[k] = 1; }); }
  var D1 = window.drawObj;
  window.drawObj = function (ctx, W, Hh, ob, t) {
    if (!ob || !NAMES[ob.type]) return D1 ? D1(ctx, W, Hh, ob, t) : undefined;
    c = ctx; ctx.save();
    try {
      if (BK[ob.type]) { bg(ob.type, W, Hh, ob, t || 0); st.backs[ob.type] = (st.backs[ob.type] || 0) + 1; }
      else {
        var hu = Hh * 0.062 * ((+ob.s || 100) / 100), l = lt(ob, t || 0), x = W * ob.x / 100, mv = MOVE[ob.type] && (ob.mv === "lr" || ob.mv === "rl") ? ob.mv : "", dir = mv === "rl" ? -1 : 1;
        if (mv) { var m = HALFW[ob.type] * hu, span = W + 2 * m; x = ((x + dir * (+ob.spd || 1) * MOVE[ob.type] * l * W + m) % span + span) % span - m; }
        ctx.translate(x, Hh * ob.y / 100); ctx.scale(hu * (mv ? dir : ob.flip ? -1 : 1), hu); piece(ob.type, ob, l); st.props[ob.type] = (st.props[ob.type] || 0) + 1;
      }
    } catch (e) { st.err = String(e && e.message || e); }
    ctx.restore();
  };

  /* ---------- Objects panel: the Ramayana & Mahabharata chips (+ a backdrop goes to the back for the whole video) ---------- */
  function chips() {
    var at = document.getElementById("obani") || document.getElementById("obnat"); if (!at || document.getElementById("obepic")) return !!at;
    var b = function (k, n) { return '<button class="x-btn x-btn--small" type="button" data-ob="' + k + '" aria-pressed="false">' + n + "</button>"; };
    at.insertAdjacentHTML("afterend", '<div class="x-chips" id="obepic">' + Object.keys(BK).map(function (k) { return b(k, "🏯 " + BK[k]); }).join("") + Object.keys(NM).map(function (k) { return b(k, NM[k]); }).join("") + "</div>");
    var pn = document.getElementById("panel-objects");
    if (pn) pn.addEventListener("click", function (e) {
      var bt = e.target.closest("[data-ob]"); if (!bt || !BK[bt.getAttribute("data-ob")]) return; var dn = document.getElementById("obdone"); if (dn && !dn.disabled) return;
      var back = document.querySelector('#oblayer [data-ol="back"]'); if (back && back.getAttribute("aria-pressed") !== "true") back.click();
      var d = window.HS && window.HS.S ? +window.HS.S.duration : 0, s0 = document.getElementById("obstart"), du = document.getElementById("obdur"); if (s0) s0.value = 0; if (du) du.value = +Math.min(600, d > 0 ? d : 10).toFixed(2);
    });
    return true;
  }
  if (!chips()) document.addEventListener("DOMContentLoaded", chips);

  /* ---------- 3D sets (MM3D123.env kinds) ---------- */
  var E = MM.ENV3;
  function kit(K) {
    var T = K.THREE, env = K.env, night = K.night;
    function std(col, r, m) { return new T.MeshStandardMaterial({ color: col, roughness: r == null ? 0.9 : r, metalness: m || 0 }); }
    var G = { gold: std("#d4af37", 0.35, 0.7), marble: std(night ? "#9da3b4" : "#f3ede0", 0.5), sand: std(night ? "#5a4c3a" : "#d9c39a"), red: std("#b71c1c", 0.7), wood: std("#6d4c41", 0.8), leaf: std(night ? "#1d4a26" : "#3f8a3a"), leaf2: std(night ? "#24502a" : "#5aa548"), thatch: std("#c9a85f"), mud: std("#b7895a"), rock: std(night ? "#4a443f" : "#8d8078"), rock2: std(night ? "#3d3833" : "#7a6e66"), water: std(night ? "#0d2a5c" : "#1e88e5", 0.2, 0.1), saffron: std("#ff6f00", 0.7), purple: std("#6a1b9a", 0.7) };
    G.flag = G.saffron;
    function add(geo, m, x, y, z) { var o = new T.Mesh(geo, m); o.position.set(x, y, z); env.add(o); return o; }
    function cyl(r0, r1, h, m, x, y, z, n) { return add(new T.CylinderGeometry(r0, r1, h, n || 16), m, x, y + h / 2, z); }
    function sph(r, m, x, y, z) { return add(new T.SphereGeometry(r, 18, 12), m, x, y, z); }
    function domeAt(x, y, z, r, m) { var d = add(new T.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, x, y, z); d.scale.y = 1.35; cyl(0.03, 0.03, r * 0.7, G.gold, x, y + r * 1.3, z); sph(r * 0.12, G.gold, x, y + r * 2.05, z); return d; }
    function pillar(x, z, h, m) { cyl(0.32, 0.36, 0.3, G.gold, x, 0, z); cyl(0.22, 0.24, h, m || G.marble, x, 0.3, z); cyl(0.36, 0.3, 0.3, G.gold, x, h + 0.3, z); }
    function flagAt(x, z, h, m) { cyl(0.04, 0.04, h, G.wood, x, 0, z, 6); var f = add(new T.PlaneGeometry(0.9, 0.55), m || G.flag, x + 0.45, h - 0.35, z); f.material.side = T.DoubleSide; }
    function tree(x, z, s, i) { K.box(0.25 * s, 1.6 * s, 0.25 * s, G.wood, x, 0, z); var cn = new T.Mesh(new T.IcosahedronGeometry(1.1 * s, 0), i % 2 ? G.leaf : G.leaf2); cn.position.set(x, 2.2 * s, z); env.add(cn); }
    function hut(x, z, s) { K.box(2.2 * s, 1.5 * s, 1.8 * s, G.mud, x, 0, z); var r = add(new T.ConeGeometry(1.75 * s, 1.4 * s, 4), G.thatch, x, 1.5 * s + 0.7 * s, z); r.rotation.y = Math.PI / 4; K.box(0.5 * s, 1.0 * s, 0.05, G.wood, x, 0, z + 0.91 * s); }
    function wheelAt(x, y, z, r, ry) { var w = add(new T.TorusGeometry(r, r * 0.1, 8, 24), G.wood, x, y, z); w.rotation.y = ry || 0; for (var k = 0; k < 4; k++) { var sp = add(new T.BoxGeometry(r * 1.9, r * 0.07, r * 0.07), G.wood, x, y, z); sp.rotation.set(0, ry || 0, 0); sp.rotateZ(k * Math.PI / 4); } return w; }
    return { T: T, G: G, add: add, cyl: cyl, sph: sph, dome: domeAt, pillar: pillar, flag: flagAt, tree: tree, hut: hut, wheel: wheelAt, rnd: K.rnd, box: K.box, plane: K.plane, std: std };
  }
  E.palace = function (K) { var k = kit(K), G = k.G, i;
    k.plane(300, 300, G.sand); k.plane(16, 10, G.marble, 0.004).position.z = -3;
    for (i = 0; i < 4; i++) k.box(12 - i * 1.4, 0.18, 1.2, G.marble, 0, i * 0.18, -8.5 - i * 0.6);
    k.box(14, 6, 3, G.marble, 0, 0.72, -12); k.box(14.4, 0.3, 3.2, G.gold, 0, 6.72, -12); k.dome(0, 7.0, -12, 2.4, k.std("#ffecb3", 0.5)); k.dome(-5, 7.0, -12, 1.2, k.std("#ffe0b2", 0.5)); k.dome(5, 7.0, -12, 1.2, k.std("#ffe0b2", 0.5));
    k.box(2.2, 3.4, 0.1, G.wood, 0, 0.72, -10.45);
    for (i = -3; i <= 3; i++) { k.pillar(i * 2, -6.5, 3.6); } for (i = 0; i < 4; i++) { k.pillar(-7, -1 - i * 1.8, 3.2); k.pillar(7, -1 - i * 1.8, 3.2); }
    for (i = 0; i < 6; i++) k.flag(-12 + i * 4.8 + (i > 2 ? 0.6 : 0), -15, 9);
    for (i = 0; i < 8; i++) { var x = (k.rnd(i, 3) - 0.5) * 50; if (Math.abs(x) < 9) x += x < 0 ? -9 : 9; k.tree(x, -9 - k.rnd(i, 4) * 12, 0.9 + k.rnd(i, 5) * 0.6, i); }
    for (i = 0; i < 8; i++) { var d = k.cyl(0.16, 0.12, 0.12, k.std("#a1452a"), -5.6 + i * 1.6, 0, -0.4); k.sph(0.07, k.std("#ffb300", 0.3), -5.6 + i * 1.6, 0.22, -0.4).material.emissive = new k.T.Color("#ff9800"); }
  };
  E.ashram = function (K) { var k = kit(K), G = k.G, i;
    k.plane(300, 300, k.std(K.night ? "#1f3a22" : "#5d9b45")); k.plane(300, 5, G.water, 0.01).position.z = -9;
    k.hut(-3.6, -4.5, 1); k.hut(3.8, -5.2, 0.85);
    k.cyl(0.6, 0.7, 0.2, k.std("#6d4c41"), 0, 0, -2.6); var fl = k.add(new k.T.ConeGeometry(0.35, 0.9, 10), k.std("#ff9800", 0.4), 0, 0.65, -2.6); fl.material.emissive = new k.T.Color("#ff6f00");
    for (i = 0; i < 22; i++) { var x = (k.rnd(i, 1) - 0.5) * 46, z = -12 - k.rnd(i, 2) * 26; k.tree(x, z, 0.8 + k.rnd(i, 3) * 0.7, i); }
    for (i = 0; i < 6; i++) { var b = new k.T.Mesh(new k.T.IcosahedronGeometry(0.45 + k.rnd(i, 5) * 0.3, 0), G.leaf2); b.position.set((k.rnd(i, 6) - 0.5) * 18, 0.3, -6.5 - k.rnd(i, 7) * 1.5); K.env.add(b); }
    for (i = 0; i < 5; i++) k.box(0.08, 0.9, 0.08, G.wood, -7 + i * 1.2, 0, -3); k.box(5, 0.06, 0.06, G.wood, -4.6, 0.75, -3);
  };
  E.lanka = function (K) { var k = kit(K), G = k.G, i;
    k.plane(300, 300, k.std(K.night ? "#3d2c22" : "#8d6e4f")); k.plane(300, 60, G.water, 0.01).position.z = 30;
    var hill = k.add(new k.T.ConeGeometry(18, 7, 8), k.std(K.night ? "#2e2016" : "#5d4037"), 0, 3.5, -26); hill.scale.z = 0.5;
    var gold2 = k.std("#e6b422", 0.35, 0.75);
    for (i = 0; i < 11; i++) { var x = -15 + i * 3, z = -13 - k.rnd(i, 2) * 6, h = 3 + k.rnd(i, 3) * 6; k.cyl(1.0, 1.1, h, i % 2 ? G.gold : gold2, x, 0, z, 10); k.dome(x, h, z, 1.0, G.gold); }
    k.cyl(1.8, 2, 11, G.gold, 0, 0, -19, 12); k.dome(0, 11, -19, 1.8, G.gold);
    for (i = 0; i < 7; i++) { var ax = -9 + i * 3; k.box(0.3, 1.6, 0.3, G.wood, ax, 0, -5); var cn = k.sph(1.1, G.leaf, ax, 2.2, -5); cn.scale.y = 0.8; k.sph(0.14, k.std("#e53935"), ax + 0.6, 2.0, -4.2); }
    for (i = 0; i < 6; i++) k.flag(-12 + i * 5, -10, 7, k.std("#212121", 0.8));
  };
  E.kishkindha = function (K) { var k = kit(K), G = k.G, i;
    k.plane(300, 300, k.std(K.night ? "#3a3226" : "#a89270"));
    for (i = 0; i < 7; i++) { var m = k.add(new k.T.ConeGeometry(6 + k.rnd(i, 1) * 5, 9 + k.rnd(i, 2) * 8, 6), i % 2 ? G.rock : G.rock2, -30 + i * 10, 0, -26 - k.rnd(i, 3) * 8); m.position.y = m.geometry.parameters.height / 2; }
    var cave = k.add(new k.T.SphereGeometry(2.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), k.std("#1f1712"), 0, 0, -14); cave.scale.set(1.2, 1, 0.4);
    for (i = 0; i < 18; i++) { var b = new k.T.Mesh(new k.T.DodecahedronGeometry(0.4 + k.rnd(i, 4) * 1.2, 0), i % 2 ? G.rock : G.rock2); b.position.set((k.rnd(i, 5) - 0.5) * 30, 0.3, -5 - k.rnd(i, 6) * 14); b.rotation.set(k.rnd(i, 7) * 3, k.rnd(i, 8) * 3, 0); K.env.add(b); }
    for (i = 0; i < 10; i++) k.tree((k.rnd(i, 9) - 0.5) * 40, -8 - k.rnd(i, 10) * 14, 0.9 + k.rnd(i, 11) * 0.5, i);
  };
  E.kurukshetra = function (K) { var k = kit(K), G = k.G, i, j;
    k.plane(300, 300, k.std(K.night ? "#3a2a1c" : "#b8875a"));
    [[-1, G.saffron], [1, G.purple]].forEach(function (A) { for (i = 0; i < 3; i++) for (j = 0; j < 12; j++) { var x = A[0] * (6 + j * 1.6), z = -10 - i * 2.2 - k.rnd(i, j) * 0.6; k.box(0.35, 1.1, 0.3, k.std("#3e2723"), x, 0, z); k.sph(0.18, k.std("#3e2723"), x, 1.3, z); k.cyl(0.02, 0.02, 2.2, G.wood, x + 0.2, 0, z, 5); if (j % 3 === 0 && i === 0) k.flag(x + 0.2, z - 0.2, 3.2, A[1]); } });
    [[-4.5, G.red], [4.5, G.purple]].forEach(function (A, ai) { var x = A[0], z = -6; k.box(2.6, 0.9, 1.6, A[1], x, 0.8, z); k.wheel(x - 0.2, 0.75, z + 0.85, 0.75, 0); k.wheel(x - 0.2, 0.75, z - 0.85, 0.75, 0); k.flag(x - 1.1, z, 4.2, ai ? G.purple : G.saffron); });
    var bw = k.wheel(1.5, 0.25, -2.5, 0.9, 0); bw.rotation.x = Math.PI / 2 - 0.2;
    for (i = 0; i < 12; i++) { var a = k.add(new k.T.CylinderGeometry(0.015, 0.015, 1.2, 5), G.wood, (k.rnd(i, 3) - 0.5) * 14, 0.4, -1 - k.rnd(i, 4) * 6); a.rotation.set(0.6, 0, (k.rnd(i, 5) - 0.5) * 1.2); }
    for (i = 0; i < 8; i++) { var d = k.sph(2 + k.rnd(i, 6) * 2, k.std("#d2a06e", 1), (k.rnd(i, 7) - 0.5) * 50, 0.5, -16 - k.rnd(i, 8) * 10); d.scale.y = 0.35; d.material.transparent = true; d.material.opacity = 0.35; }
  };
  E.court = function (K) { var k = kit(K), G = k.G, i;
    k.plane(20, 16, k.std(K.night ? "#8a7a62" : "#d8c3a0", 0.5));
    var wall = k.std(K.night ? "#3a1010" : "#7b2a1a"); k.box(20, 7, 0.3, wall, 0, 0, -7); k.box(0.3, 7, 16, wall, -10, 0, 0); k.box(0.3, 7, 16, wall, 10, 0, 0); k.box(20, 0.4, 0.4, G.gold, 0, 6.6, -6.8);
    var cp = k.plane(2.6, 12, k.std("#b71c1c", 0.8), 0.006); cp.position.z = -1;
    k.box(3.6, 0.5, 2, G.gold, 0, 0, -5.4); k.box(2.2, 1.0, 1.2, G.red, 0, 0.5, -5.4); k.box(2.4, 2.4, 0.3, G.gold, 0, 0.5, -6.0); k.sph(0.25, k.std("#c62828"), 0, 3.2, -6.0);
    for (i = 0; i < 4; i++) { k.pillar(-6 + i * 4 + (i > 1 ? 0 : 0), -4, 5.6); } for (i = 0; i < 3; i++) { k.pillar(-8.5, 1 - i * 2.4, 5.6); k.pillar(8.5, 1 - i * 2.4, 5.6); }
    for (i = 0; i < 4; i++) { var sx = i < 2 ? -6 + i * 1.6 : 4.4 + (i - 2) * 1.6; k.box(1.2, 0.5, 1, G.wood, sx, 0, -2.6); k.box(1.2, 0.9, 0.15, G.red, sx, 0.5, -3.05); }
    for (i = 0; i < 2; i++) { var lx = i ? 8 : -8; k.cyl(0.05, 0.05, 2.2, G.gold, lx, 0, -6); var lf = k.sph(0.2, k.std("#ffb300", 0.3), lx, 2.35, -6); lf.material.emissive = new k.T.Color("#ff9800"); }
  };

  MM.props = { NM: NM, BK: BK, DF: DF, piece: piece, bg: bg, stat: function () { return st; } };
})();

/* ---------------------------------------------------------------- v123 steps 4 + 5: KEYWORDS (English / Telugu / Tenglish) + EPISODES + PICKERS */
(function () {
  "use strict";
  var MM = window.MM123; if (!MM) return;
  // the place keys used by the Script tab and the Director (English labels by default; Telugu / Tenglish words are only understood)
  var PL = [
    ["ayodhya", "Ayodhya palace", "AYODHYA PALACE", /ayodhya|ayodya|ayodhyа|అయోధ్య|palace|raja ?bhavan|rajabhavanam|kota\b|రాజభవన|కోట/i, "palace", "eayodhya", ["epillar", "edeepam", "ecrown", "elotus"], 0],
    ["ashram", "Panchavati ashram", "PANCHAVATI ASHRAM", /panchavati|panchavati|ashram|aashram|asramam|ashramam|dandakaranya|dandaka|parnashala|kuteeram|ఆశ్రమ|పంచవటి|దండకారణ్య|పర్ణశాల|కుటీర/i, "ashram", "eashram", ["ehut", "edeer", "elotus", "edeepam"], 0],
    ["lanka", "Lanka", "LANKA", /lanka|ashoka ?vana|ashokavanam|lankapuri|లంక|అశోక ?వన/i, "lanka", "elanka", ["esetu", "epushpaka", "egada", "edeepam"], 0],
    ["kishkindha", "Kishkindha", "KISHKINDHA", /kishkindha|kishkinda|kishkinta|rishyamuka|vanara|కిష్కింధ|ఋష్యమూక|వానర/i, "kishkindha", "ekishkindha", ["egada", "elotus"], 0],
    ["kurukshetra", "Kurukshetra", "KURUKSHETRA", /kurukshetra|kurukshethra|kurukshetram|yuddha ?bhoomi|yuddhabhumi|battle ?field|yuddham|yudham|యుద్ధ|కురుక్షేత్ర/i, "kurukshetra", "ekuru", ["eratham", "econch", "ebow", "equiver"], 0],
    ["hastinapura", "Hastinapura court", "HASTINAPURA COURT", /hastinapur|hastina|sabha|darbar|durbar|throne ?room|royal court|simhasanam|హస్తిన|సభ|దర్బార్|సింహాసన/i, "court", "ecourt", ["epillar", "edeepam", "ecrown"], 1]
  ];
  var PROPKW = [["ebow", /\bbow\b|dhanus|dhanassu|villu|ధనుస్సు|విల్లు/i], ["equiver", /arrow|baanam|banam|quiver|బాణ/i], ["egada", /\bgada\b|\bmace\b|గద/i], ["echakra", /chakra|chakram|sudarshan|సుదర్శన|చక్రం/i],
    ["econch", /conch|shankh|sankh|panchajanya|శంఖ/i], ["eflute", /flute|murali|venu|pillana ?grovi|మురళి|వేణువు|పిల్లనగ్రోవి/i], ["ecrown", /crown|kireet|kiritam|కిరీట/i], ["eratham", /chariot|ratham|\bratha\b|రథ/i],
    ["epushpaka", /pushpak|పుష్పక/i], ["esetu", /\bsetu\b|sethu|rama ?setu|vaaradhi|varadhi|వారధి|సేతు/i], ["edeer", /golden deer|maya ?jinka|bangaru ?jinka|maareecha|maricha|బంగారు జింక|మాయ లేడి|మారీచ/i],
    ["eshiva", /shiva ?dhanus|siva ?dhanus|pinaka|శివ ?ధనుస్సు/i], ["edeepam", /deepam|diya|\blamp\b|దీపం/i], ["epillar", /pillar|stambh|స్తంభ/i], ["ehut", /\bhut\b|kuteeram|parnashala|కుటీర|పర్ణశాల/i], ["elotus", /lotus|kamalam|thamara|తామర|కమల/i]];
  var st = { script: 0, dir: 0 };
  function hookScript() {
    var V = window.MMScript && window.MMScript.VOCAB; if (!V || V.__v123) return !!V; V.__v123 = 1;
    PL.slice().reverse().forEach(function (p) {
      if (!V.PLACES.some(function (x) { return x[0] === p[0]; })) V.PLACES.push([p[0], p[1]]);
      V.ENV[p[0]] = p[4]; V.BACK2D[p[0]] = p[5]; V.PROPS[p[0]] = p[6].slice(); V.ALT[p[0]] = p[0] === "kurukshetra" ? "hastinapura" : p[0] === "hastinapura" ? "ayodhya" : p[0] === "lanka" ? "ashram" : "ayodhya";
      if (p[7]) V.ENV_IN[p[0]] = 1;
      V.PLACE_KW.unshift([p[0], p[3]]); // epic places first: "Lanka palace" is Lanka, "sabha hall" is the court
    });
    PROPKW.forEach(function (k) { V.PROP_KW.push(k); });
    st.script = 1; return true;
  }
  function hookDir() {
    var V = window.MMDIR && window.MMDIR.VOCAB; if (!V || V.__v123) return !!V; V.__v123 = 1;
    PL.slice().reverse().forEach(function (p) { if (V.PLACES.indexOf(p[0]) < 0) V.PLACES.push(p[0]); V.HEADW[p[0]] = p[2]; if (p[7]) V.INSIDE[p[0]] = 1; V.PLACE_KW.unshift([p[0], p[3]]); });
    st.dir = 1; return true;
  }

  /* ---------- EPISODES (English by default) ---------- */
  var RAMA_STORY = "In Panchavati ashram Rama, Sita and Lakshmana live in the forest. A golden deer appears and Sita wants it. Ravana takes Sita to Lanka in the Pushpaka vimana. Jatayu fights Ravana. In Kishkindha Hanuman meets Rama and promises to find Sita. Hanuman flies over the sea to Lanka, finds Sita in Ashoka vana and gives her Rama's ring. Ravana is angry; Hanuman sets Lanka on fire with his tail and flies back. The vanaras build the Rama setu and Rama wins.";
  var MB_STORY = "In the Hastinapura court Shakuni plays dice and Duryodhana insults Draupadi; Krishna protects her. Years later the Pandavas and Kauravas meet at Kurukshetra. Arjuna sees his family on the other side and drops his bow. Krishna, his charioteer, teaches him the Gita: do your duty without fear. Krishna shows his Vishwaroopa. Arjuna lifts his bow, Krishna blows the Panchajanya conch and the great battle begins. Bhima fights Duryodhana and dharma wins.";
  function cast(names) { return names.map(function (n) { var c = MM.find(n); return c ? MM.entry(c) : { name: n, type: "man", clothes: "casual" }; }); }
  function ramaEp() {
    return { title: "Ramayana · Hanuman's leap to Lanka", mode: "3d", music: "epic", cast: cast(["Rama", "Sita", "Lakshmana", "Ravana", "Jatayu", "Hanuman", "Sugriva", "Vibhishana"]), scenes: [
      { place: "ashram", time: "day", music: "happy", positions: { Rama: 0.3, Sita: 0.5, Lakshmana: 0.72 }, shots: [
        { who: "Sita", say: "Look, a golden deer! It is so beautiful.", action: "Point", expression: "Happy", shot: "mid", camera: "push_in" },
        { who: "Rama", say: "Lakshmana, stay with Sita. I will bring the deer.", expression: "Normal", shot: "mid", camera: "static" },
        { who: "Lakshmana", say: "Yes, brother. I will protect her.", action: "Nod", expression: "Normal", shot: "mid", camera: "static" }] },
      { place: "ashram", time: "evening", music: "suspense", positions: { Sita: 0.35, Ravana: 0.65, Jatayu: 0.88 }, shots: [
        { who: "Ravana", action: "Land", vfx: ["aura"], expression: "Angry", shot: "full", camera: "low_angle" },
        { who: "Ravana", say: "Come with me to Lanka, Sita!", action: "Laugh", expression: "Angry", shot: "mid", camera: "push_in" },
        { who: "Sita", say: "Rama! Save me!", action: "Scared", expression: "Scared", shot: "mid", camera: "high_angle" },
        { who: "Jatayu", say: "Stop, Ravana! Let her go!", action: "Fly", vfx: ["trail"], expression: "Angry", shot: "full", camera: "crane_up" }] },
      { place: "kishkindha", time: "day", music: "happy", positions: { Rama: 0.25, Lakshmana: 0.42, Hanuman: 0.62, Sugriva: 0.82 }, shots: [
        { who: "Hanuman", say: "Lord Rama, I am Hanuman. Sugriva and all the vanaras are with you.", expression: "Happy", shot: "mid", camera: "push_in" },
        { who: "Rama", say: "Hanuman, take my ring. Find Sita.", expression: "Normal", shot: "mid", camera: "static" },
        { who: "Hanuman", say: "Jai Sri Ram!", action: "Super jump", vfx: ["shock", "impact"], impact: "JAI!", expression: "Happy", shot: "full", camera: "low_angle" }] },
      { place: "lanka", time: "night", music: "epic", positions: { Sita: 0.3, Hanuman: 0.55, Ravana: 0.82 }, shots: [
        { who: "Hanuman", action: "Fly", vfx: ["trail"], expression: "Happy", shot: "wide", camera: "crane_up" },
        { who: "Hanuman", say: "Mother Sita, Rama sent me. Here is his ring.", expression: "Normal", shot: "mid", camera: "push_in" },
        { who: "Sita", say: "Rama's ring! Now I have hope again.", action: "Cry", expression: "Crying", shot: "mid", camera: "static" },
        { who: "Ravana", say: "Who dares enter my Lanka?", vfx: ["aura"], expression: "Angry", shot: "mid", camera: "low_angle" },
        { who: "Hanuman", action: "Stretch punch", vfx: ["fireball", "impact"], impact: "BOOM!", expression: "Angry", shot: "full", camera: "orbit_left" }] },
      { place: "lanka", time: "day", music: "happy", positions: { Rama: 0.3, Sita: 0.45, Lakshmana: 0.6, Hanuman: 0.78 }, shots: [
        { who: "Rama", say: "Dharma always wins. Thank you, Hanuman.", expression: "Happy", shot: "mid", camera: "push_in" },
        { who: "Hanuman", action: "Celebrate", vfx: ["confetti"], expression: "Laughing", shot: "wide", camera: "pull_out" }] }] };
  }
  function mbEp() {
    return { title: "Mahabharata · Krishna and Arjuna at Kurukshetra", mode: "3d", music: "epic", cast: cast(["Krishna", "Arjuna", "Draupadi", "Duryodhana", "Shakuni", "Bhima", "Yudhishthira", "Karna"]), scenes: [
      { place: "hastinapura", time: "day", music: "suspense", positions: { Yudhishthira: 0.2, Draupadi: 0.4, Shakuni: 0.62, Duryodhana: 0.82 }, shots: [
        { who: "Shakuni", say: "One more throw of the dice, Yudhishthira!", action: "Laugh", expression: "Happy", shot: "mid", camera: "push_in" },
        { who: "Duryodhana", say: "Now everything is mine!", action: "Laugh", expression: "Angry", shot: "mid", camera: "low_angle" },
        { who: "Draupadi", say: "Krishna, protect me!", action: "Cry", expression: "Crying", shot: "mid", camera: "high_angle" },
        { who: "Draupadi", action: "Hover", vfx: ["shield", "magic"], expression: "Normal", shot: "full", camera: "orbit_left" }] },
      { place: "kurukshetra", time: "day", music: "sad", positions: { Krishna: 0.35, Arjuna: 0.6 }, shots: [
        { who: "Arjuna", say: "Krishna, they are my family. I cannot fight them.", action: "Sit", expression: "Sad", shot: "mid", camera: "push_in" },
        { who: "Krishna", say: "Arjuna, do your duty without fear. The soul never dies.", expression: "Normal", shot: "mid", camera: "static" },
        { who: "Krishna", action: "Hover", vfx: ["aura", "magic"], expression: "Happy", shot: "wide", camera: "crane_up" },
        { who: "Arjuna", say: "My doubt is gone. I will fight for dharma.", action: "Stand", expression: "Normal", shot: "mid", camera: "low_angle" }] },
      { place: "kurukshetra", time: "day", music: "epic", positions: { Bhima: 0.18, Arjuna: 0.36, Krishna: 0.5, Karna: 0.68, Duryodhana: 0.86 }, shots: [
        { who: "Krishna", say: "Let the battle begin!", vfx: ["shock"], expression: "Angry", shot: "full", camera: "low_angle" },
        { who: "Arjuna", action: "Stretch punch", vfx: ["blast", "impact"], impact: "ZING!", expression: "Angry", shot: "full", camera: "orbit_right" },
        { who: "Karna", say: "Arjuna, face me!", vfx: ["shield"], expression: "Angry", shot: "mid", camera: "static" },
        { who: "Bhima", action: "Super jump", vfx: ["shock", "crack", "impact"], impact: "BOOM!", expression: "Angry", shot: "full", camera: "low_angle" },
        { who: "Duryodhana", say: "No… this cannot be!", action: "Scared", vfx: ["dizzy"], expression: "Scared", shot: "mid", camera: "high_angle" }] },
      { place: "hastinapura", time: "day", music: "happy", positions: { Yudhishthira: 0.3, Krishna: 0.5, Arjuna: 0.7 }, shots: [
        { who: "Yudhishthira", say: "Dharma has won. Thank you, Krishna.", expression: "Happy", shot: "mid", camera: "push_in" },
        { who: "Krishna", action: "Celebrate", vfx: ["confetti"], expression: "Happy", shot: "wide", camera: "pull_out" }] }] };
  }
  MM.episodes = { ramayana: ramaEp, mahabharata: mbEp, RAMA_STORY: RAMA_STORY, MB_STORY: MB_STORY };
  MM.dirHtml = function () {
    var dot = function (c) { return '<span style="display:inline-flex;align-items:center;gap:3px;margin-right:8px"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + c.look.botCol + ';border:2px solid ' + (c.hero.fxCol || "#d4af37") + '"></i>' + c.name + "</span>"; };
    return '<p class="x-pill" style="margin-top:14px">🏹 Ramayana &amp; Mahabharata</p><p class="x-note"><b>Ramayana:</b> ' + MM.CAST.filter(function (c) { return c.epic === "ramayana"; }).map(dot).join("") + "</p>" +
      '<p class="x-note"><b>Mahabharata:</b> ' + MM.CAST.filter(function (c) { return c.epic === "mahabharata"; }).map(dot).join("") + "</p>" +
      '<div class="x-row" style="flex-wrap:wrap;gap:6px"><button class="x-btn x-btn--go" type="button" data-dk="epicram">🏹 Ramayana episode</button><button class="x-btn x-btn--go" type="button" data-dk="epicmb">🪷 Mahabharata episode</button><button class="x-btn x-btn--small" type="button" data-dk="epiccast">＋ Add all ' + MM.CAST.length + ' to Cast library</button></div>';
  };
  MM.dirClick = function (k) {
    var D = window.MMDIR; if (!D) return; hookDir(); hookScript();
    var S = D.state(), toast = function (m) { try { window.HS && window.HS.toast ? window.HS.toast(m) : 0; } catch (e) {} };
    if (k === "epiccast") { MM.CAST.forEach(function (c) { S.cast = (S.cast || []).filter(function (x) { return x.name.toLowerCase() !== c.name.toLowerCase(); }); S.cast.push(MM.entry(c)); }); D.view(); toast(MM.CAST.length + " Ramayana & Mahabharata characters added to the Cast library"); return; }
    var mb = k === "epicmb", ep = mb ? MM.episodes.mahabharata() : MM.episodes.ramayana();
    S.story = MM.storyText ? MM.storyText(mb) : mb ? MB_STORY : RAMA_STORY; S.mode = "3d"; // v123 step 7: story in the episode language
    D.setPlan(ep, (mb ? "🪷 Mahabharata" : "🏹 Ramayana") + " episode ready · tap Build video");
    MM.lastEp = mb ? "mahabharata" : "ramayana";
  };

  /* ---------- PEOPLE picker: tap a name = that character in the video ---------- */
  function peoplePicker() {
    var po = document.getElementById("popts"); if (!po) return false; if (document.getElementById("pepic")) return true;
    var b = function (c) { return '<button class="x-btn x-btn--small" type="button" data-epic="' + c.name + '">' + c.name + (c.villain ? " ⚔" : "") + "</button>"; };
    var row = document.getElementById("padd"), at = row && row.parentNode && row.parentNode.parentNode === po.parentNode ? row.parentNode : null; // v123 step 7: right under Done / Random, near the top of Characters
    (at || po).insertAdjacentHTML(at ? "afterend" : "beforebegin", '<p class="x-pill" id="pepichd" style="margin-top:10px">🏹 Ramayana &amp; Mahabharata characters</p><div class="x-chips" id="pepic"><p class="x-note" style="width:100%;margin:4px 0">Ramayana</p>' + MM.CAST.filter(function (c) { return c.epic === "ramayana"; }).map(b).join("") +
      '<p class="x-note" style="width:100%;margin:6px 0 4px">Mahabharata</p>' + MM.CAST.filter(function (c) { return c.epic === "mahabharata"; }).map(b).join("") + "</div>");
    document.getElementById("pepic").addEventListener("click", function (e) {
      var bt = e.target.closest("[data-epic]"); if (!bt) return; MM.addPerson(bt.getAttribute("data-epic")); var t0 = bt.textContent; bt.textContent = "Added ✓"; setTimeout(function () { bt.textContent = t0; }, 1000);
    });
    return true;
  }
  MM.addPerson = function (name, at) {
    var c = MM.find(name), ch = window.chars; if (!c || !ch) return null;
    var d = window.HS && window.HS.S ? +window.HS.S.duration : 0, t = Math.max(0, +((document.getElementById("pstart") || {}).value) || 0), du = +((document.getElementById("pdur") || {}).value) || 5;
    var n = ch.filter(function (q) { return q && q.name && q.name.indexOf(c.name) === 0; }).length, x = at != null ? at : [0.25, 0.5, 0.75, 0.15, 0.85, 0.38, 0.62][ch.length % 7];
    var p = { type: "person", name: c.name + (n ? " " + (n + 1) : ""), o: JSON.parse(JSON.stringify(c.look)), act: "Idle", dir: "lr", shot: "full", face: "front", facePk: false, head: { turn: 0, tilt: 0 }, acts: [], a: t, b: Math.max(t + 0.5, d > t ? Math.min(d, t + du) : t + du), x: x, y: 0.95, sz: c.type === "oldman" || c.type === "oldwoman" ? 95 : 100, op: 1, flip: false, epic: c.name };
    if (window.HSpeople) window.HSpeople.insert(p, ch.length); else ch.push(p);
    try { window.HS && window.HS.drawNow && window.HS.drawNow(); } catch (e) {}
    return p;
  };
  function init() { hookScript(); hookDir(); peoplePicker(); }
  MM.hookScript = hookScript; MM.hookDir = hookDir;
  init(); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); setTimeout(init, 1500);
  MM.kw = { PL: PL, PROPKW: PROPKW, stat: function () { return st; } };
})();

/* v123: episode language (English by default; the Director's "Episode language" picks Telugu / Tenglish / Hindi) */
(function () {
  "use strict";
  var MM = window.MM123; if (!MM || !MM.episodes) return;
  var T = {
    "Look, a golden deer! It is so beautiful.": ["చూడండి, బంగారు జింక! ఎంత అందంగా ఉందో.", "Choodandi, bangaru jinka! Entha andanga undo.", "देखो, सोने का हिरण! कितना सुंदर है।"],
    "Lakshmana, stay with Sita. I will bring the deer.": ["లక్ష్మణా, సీతతో ఉండు. నేను జింకను తెస్తాను.", "Lakshmana, Sitatho undu. Nenu jinkanu thestanu.", "लक्ष्मण, सीता के साथ रहो। मैं हिरण लाता हूँ।"],
    "Yes, brother. I will protect her.": ["అలాగే అన్నయ్యా. నేను వదినను కాపాడతాను.", "Alage annayya. Nenu vadinanu kapadatanu.", "जी भैया। मैं उनकी रक्षा करूँगा।"],
    "Come with me to Lanka, Sita!": ["సీతా, నాతో లంకకు రా!", "Sita, natho Lankaku raa!", "सीता, मेरे साथ लंका चलो!"],
    "Rama! Save me!": ["రామా! నన్ను కాపాడు!", "Rama! Nannu kapadu!", "राम! मुझे बचाओ!"],
    "Stop, Ravana! Let her go!": ["ఆగు రావణా! ఆమెను వదిలిపెట్టు!", "Aagu Ravana! Aamenu vadilipettu!", "रुको रावण! उन्हें छोड़ दो!"],
    "Lord Rama, I am Hanuman. Sugriva and all the vanaras are with you.": ["శ్రీరామా, నేను హనుమంతుడిని. సుగ్రీవుడు, వానరులందరూ మీతో ఉన్నారు.", "Sri Rama, nenu Hanumanthudini. Sugrivudu, vanarulandaru meetho unnaru.", "प्रभु राम, मैं हनुमान हूँ। सुग्रीव और सारी वानर सेना आपके साथ है।"],
    "Hanuman, take my ring. Find Sita.": ["హనుమా, నా ఉంగరం తీసుకో. సీతను వెతుకు.", "Hanuma, naa ungaram theesuko. Sitanu vethuku.", "हनुमान, मेरी अंगूठी लो। सीता को ढूँढो।"],
    "Jai Sri Ram!": ["జై శ్రీరామ్!", "Jai Sri Ram!", "जय श्री राम!"],
    "Mother Sita, Rama sent me. Here is his ring.": ["సీతమ్మా, రాముడు నన్ను పంపారు. ఇదిగో ఆయన ఉంగరం.", "Sitamma, Ramudu nannu pamparu. Idigo aayana ungaram.", "माता सीता, श्रीराम ने मुझे भेजा है। यह उनकी अंगूठी है।"],
    "Rama's ring! Now I have hope again.": ["రాముని ఉంగరం! మళ్ళీ నాకు ఆశ వచ్చింది.", "Ramuni ungaram! Malli naaku aasha vachindi.", "राम की अंगूठी! अब फिर से आशा जागी।"],
    "Who dares enter my Lanka?": ["నా లంకలోకి ఎవడు వచ్చాడు?", "Naa Lankaloki evadu vachadu?", "मेरी लंका में घुसने की हिम्मत किसकी है?"],
    "Dharma always wins. Thank you, Hanuman.": ["ధర్మమే ఎప్పుడూ గెలుస్తుంది. ధన్యవాదాలు హనుమా.", "Dharmame eppudu gelusthundi. Dhanyavadalu Hanuma.", "धर्म की हमेशा जीत होती है। धन्यवाद, हनुमान।"],
    "One more throw of the dice, Yudhishthira!": ["ధర్మరాజా, ఇంకొక్క పాచిక వేయి!", "Dharmaraja, inkokka paachika veyi!", "युधिष्ठिर, एक बार और पासा फेंको!"],
    "Now everything is mine!": ["ఇప్పుడు అంతా నాదే!", "Ippudu antha naade!", "अब सब कुछ मेरा है!"],
    "Krishna, protect me!": ["కృష్ణా, నన్ను కాపాడు!", "Krishna, nannu kapadu!", "कृष्ण, मेरी रक्षा करो!"],
    "Krishna, they are my family. I cannot fight them.": ["కృష్ణా, వాళ్ళు నా బంధువులు. నేను వారితో యుద్ధం చేయలేను.", "Krishna, vallu naa bandhuvulu. Nenu vaaritho yuddham cheyalenu.", "कृष्ण, ये मेरे अपने हैं। मैं इनसे युद्ध नहीं कर सकता।"],
    "Arjuna, do your duty without fear. The soul never dies.": ["అర్జునా, భయం లేకుండా నీ ధర్మం చెయ్యి. ఆత్మకు మరణం లేదు.", "Arjuna, bhayam lekunda nee dharmam cheyyi. Aathmaku maranam ledu.", "अर्जुन, बिना डर के अपना कर्तव्य करो। आत्मा कभी नहीं मरती।"],
    "My doubt is gone. I will fight for dharma.": ["నా సందేహం తీరింది. ధర్మం కోసం యుద్ధం చేస్తాను.", "Naa sandeham theerindi. Dharmam kosam yuddham chestanu.", "मेरा संदेह मिट गया। मैं धर्म के लिए लड़ूँगा।"],
    "Let the battle begin!": ["యుద్ధం మొదలవ్వనీ!", "Yuddham modalavvani!", "युद्ध आरंभ हो!"],
    "Arjuna, face me!": ["అర్జునా, నన్ను ఎదుర్కో!", "Arjuna, nannu edurko!", "अर्जुन, मेरा सामना करो!"],
    "No… this cannot be!": ["లేదు… ఇది జరగదు!", "Ledu… idi jaragadu!", "नहीं… यह नहीं हो सकता!"],
    "Dharma has won. Thank you, Krishna.": ["ధర్మం గెలిచింది. ధన్యవాదాలు కృష్ణా.", "Dharmam gelichindi. Dhanyavadalu Krishna.", "धर्म की जीत हुई। धन्यवाद, कृष्ण।"]
  };
  var TI = { "Ramayana · Hanuman's leap to Lanka": ["రామాయణం · హనుమంతుని లంక ప్రయాణం", "Ramayanam · Hanumanthuni Lanka prayanam", "रामायण · हनुमान की लंका यात्रा"],
    "Mahabharata · Krishna and Arjuna at Kurukshetra": ["మహాభారతం · కురుక్షేత్రంలో కృష్ణార్జునులు", "Mahabharatam · Kurukshetramlo Krishnarjunulu", "महाभारत · कुरुक्षेत्र में कृष्ण और अर्जुन"] };
  var LANGS = [["en", "English"], ["te", "తెలుగు (Telugu)"], ["tg", "Tenglish"], ["hi", "हिन्दी (Hindi)"]], IX = { te: 0, tg: 1, hi: 2 };
  var cur = "en"; try { cur = localStorage.getItem("mm-v123-eplang") || "en"; } catch (e) {}
  function tr(plan, lg) {
    var i = IX[lg]; if (i == null) return plan; if (TI[plan.title]) plan.title = TI[plan.title][i];
    plan.scenes.forEach(function (s) { s.shots.forEach(function (b) { if (b.say && T[b.say]) b.say = T[b.say][i]; }); }); return plan;
  }
  var R0 = MM.episodes.ramayana, M0 = MM.episodes.mahabharata;
  MM.episodes.ramayana = function (lg) { return tr(R0(), lg || cur); };
  MM.episodes.mahabharata = function (lg) { return tr(M0(), lg || cur); };
  MM.episodes.lang = function (v) { if (v != null && LANGS.some(function (x) { return x[0] === v; })) { cur = v; try { localStorage.setItem("mm-v123-eplang", v); } catch (e) {} } return cur; };
  MM.episodes.LANGS = LANGS; MM.episodes.T = T;
  var H0 = MM.dirHtml;
  MM.dirHtml = function () {
    return H0().replace('<div class="x-row" style="flex-wrap:wrap;gap:6px"><button class="x-btn x-btn--go" type="button" data-dk="epicram">',
      '<div class="x-row" style="flex-wrap:wrap;gap:6px;align-items:center"><label class="x-lab">Episode language <select id="epiclang">' + LANGS.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === cur ? " selected" : "") + ">" + l[1] + "</option>"; }).join("") + "</select></label></div>" +
      '<div class="x-row" style="flex-wrap:wrap;gap:6px"><button class="x-btn x-btn--go" type="button" data-dk="epicram">');
  };
  document.addEventListener("change", function (e) { if (e.target && e.target.id === "epiclang") MM.episodes.lang(e.target.value); });
  var C0 = MM.dirClick;
  MM.dirClick = function (k) {
    if (k === "epicram" || k === "epicmb") {
      var sel = document.getElementById("epiclang"); if (sel) MM.episodes.lang(sel.value);
      var hl = cur === "te" || cur === "hi" ? cur : "en"; try { if (window.HSlang && window.HSlang.get() !== hl) window.HSlang.set(hl); } catch (e) {} // the voice / fonts follow the episode language
    }
    return C0(k);
  };
})();

/* v123 step 7 (owner 2026-12-23 "pending di kuda languages etc complete chey"): Hindi (Devanagari) names, place and prop keywords,
   episode story text in Telugu / Tenglish / Hindi (the dialogue was already done above). */
(function () {
  "use strict";
  var MM = window.MM123; if (!MM || !MM.CAST) return;
  var HI = { Rama: ["राम", "श्रीराम", "श्री राम", "रामचंद्र"], Sita: ["सीता", "जानकी", "सीता माता"], Lakshmana: ["लक्ष्मण"], Hanuman: ["हनुमान", "हनुमानजी", "बजरंगबली", "मारुति", "आंजनेय"],
    Ravana: ["रावण", "लंकेश", "दशानन"], Bharata: ["भरत"], Dasharatha: ["दशरथ", "राजा दशरथ"], Kaikeyi: ["कैकेयी"], Vibhishana: ["विभीषण"], Sugriva: ["सुग्रीव"], Jatayu: ["जटायु"],
    Kumbhakarna: ["कुंभकर्ण", "कुम्भकर्ण"], Krishna: ["कृष्ण", "श्रीकृष्ण", "श्री कृष्ण", "कान्हा", "गोविंद", "गोपाल"], Arjuna: ["अर्जुन", "पार्थ"], Bhima: ["भीम", "भीमसेन"],
    Yudhishthira: ["युधिष्ठिर", "धर्मराज"], Nakula: ["नकुल"], Sahadeva: ["सहदेव"], Draupadi: ["द्रौपदी", "पांचाली"], Karna: ["कर्ण", "राधेय"], Duryodhana: ["दुर्योधन", "सुयोधन"],
    Bhishma: ["भीष्म", "भीष्म पितामह"], Drona: ["द्रोण", "द्रोणाचार्य"], Shakuni: ["शकुनि", "शकुनि मामा"], Kunti: ["कुंती", "कुन्ती"] };
  var IDXadd = 0;
  MM.CAST.forEach(function (c) { (HI[c.name] || []).forEach(function (a) { c.alias = c.alias || []; if (c.alias.indexOf(a) < 0) { c.alias.push(a); IDXadd++; } }); c.hi = (HI[c.name] || [])[0] || ""; });
  // MM.find uses an index built at load: rebuild it through a wrapper that also knows the Hindi names
  var F0 = MM.find, HIX = {};
  function nm(n) { return String(n || "").replace(/[^\u0900-\u097F ]+/g, " ").replace(/\s+/g, " ").trim(); }
  MM.CAST.forEach(function (c) { (HI[c.name] || []).forEach(function (a) { HIX[nm(a)] = c; }); });
  MM.find = function (n) { return F0(n) || HIX[nm(n)] || HIX[nm(n).replace(/^(श्री|राजा|रानी|प्रभु) /, "")] || null; };
  MM.HI = HI;
  // places + props: Hindi words added to the same keyword lists (the Script tab and the Director read them)
  var PHI = { ayodhya: "अयोध्या|महल|राजमहल", ashram: "पंचवटी|आश्रम|कुटिया|दंडकारण्य|पर्णकुटी", lanka: "लंका|अशोक ?वाटिका", kishkindha: "किष्किंधा|किष्किन्धा|ऋष्यमूक|वानर",
    kurukshetra: "कुरुक्षेत्र|युद्ध ?भूमि|युद्ध", hastinapura: "हस्तिनापुर|सभा|दरबार|सिंहासन" };
  var RHI = { ebow: "धनुष", equiver: "बाण|तीर|तरकश", egada: "गदा", echakra: "चक्र|सुदर्शन", econch: "शंख|पांचजन्य", eflute: "बांसुरी|बाँसुरी|मुरली", ecrown: "मुकुट", eratham: "रथ",
    epushpaka: "पुष्पक", esetu: "सेतु|राम ?सेतु", edeer: "सोने का हिरण|स्वर्ण ?मृग|मारीच", eshiva: "शिव ?धनुष|पिनाक", edeepam: "दीया|दीपक|दीप", epillar: "स्तंभ|खंभा", ehut: "कुटिया|पर्णकुटी", elotus: "कमल" };
  function addRe(re, w) { return new RegExp(re.source + "|" + w, re.flags); }
  var K = MM.kw; if (K) {
    K.PL.forEach(function (p) { if (PHI[p[0]]) p[3] = addRe(p[3], PHI[p[0]]); });
    K.PROPKW.forEach(function (p) { if (RHI[p[0]]) p[1] = addRe(p[1], RHI[p[0]]); });
    // lists already pushed into the Script tab / Director: swap in the new regexps
    [window.MMScript && window.MMScript.VOCAB, window.MMDIR && window.MMDIR.VOCAB].forEach(function (V) {
      if (!V) return;
      if (V.PLACE_KW) V.PLACE_KW.forEach(function (e, i) { K.PL.forEach(function (p) { if (e[0] === p[0] && e[1] !== p[3] && PHI[p[0]] && !/[\u0900-\u097F]/.test(e[1].source)) V.PLACE_KW[i] = [p[0], p[3]]; }); });
      if (V.PROP_KW) V.PROP_KW.forEach(function (e, i) { K.PROPKW.forEach(function (p) { if (e[0] === p[0] && RHI[p[0]] && !/[\u0900-\u097F]/.test(e[1].source)) V.PROP_KW[i] = [p[0], p[1]]; }); });
    });
  }
  // the episode story text (the Director's Story box) in the episode language
  var ST = {
    ram: ["పంచవటి ఆశ్రమంలో రాముడు, సీత, లక్ష్మణుడు అడవిలో ఉంటారు. ఒక బంగారు జింక కనిపిస్తుంది, సీత దాన్ని కోరుకుంటుంది. రావణుడు పుష్పక విమానంలో సీతను లంకకు తీసుకెళ్తాడు. జటాయువు రావణుడితో పోరాడుతుంది. కిష్కింధలో హనుమంతుడు రాముడిని కలిసి సీతను వెతుకుతానని మాట ఇస్తాడు. హనుమంతుడు సముద్రం దాటి లంకకు ఎగిరి, అశోక వనంలో సీతను చూసి రాముని ఉంగరం ఇస్తాడు. రావణుడు కోపపడతాడు; హనుమంతుడు తోకతో లంకకు నిప్పు పెట్టి తిరిగి ఎగురుతాడు. వానరులు రామ సేతు కడతారు, రాముడు గెలుస్తాడు.",
      "Panchavati ashramam lo Ramudu, Sita, Lakshmanudu adavilo untaru. Oka bangaru jinka kanipistundi, Sita danni korukuntundi. Ravanudu Pushpaka vimanam lo Sitanu Lankaku teesukeltadu. Jatayuvu Ravanuditho poradutundi. Kishkindha lo Hanumanthudu Ramudini kalisi Sitanu vetukutanani maata istadu. Hanumanthudu samudram daati Lankaku egiri, Ashoka vanam lo Sitanu chusi Ramuni ungaram istadu. Ravanudu kopapadatadu; Hanumanthudu tokatho Lankaku nippu petti tirigi egurutadu. Vanarulu Rama setu kadataru, Ramudu gelustadu.",
      "पंचवटी आश्रम में राम, सीता और लक्ष्मण वन में रहते हैं। एक सोने का हिरण दिखता है और सीता उसे चाहती हैं। रावण पुष्पक विमान में सीता को लंका ले जाता है। जटायु रावण से लड़ता है। किष्किंधा में हनुमान राम से मिलते हैं और सीता को खोजने का वचन देते हैं। हनुमान समुद्र पार करके लंका उड़ते हैं, अशोक वाटिका में सीता को राम की अंगूठी देते हैं। रावण क्रोधित होता है; हनुमान अपनी पूँछ से लंका में आग लगाकर वापस उड़ जाते हैं। वानर राम सेतु बनाते हैं और राम की जीत होती है।"],
    mb: ["హస్తినాపుర సభలో శకుని పాచికలు ఆడతాడు, దుర్యోధనుడు ద్రౌపదిని అవమానిస్తాడు; కృష్ణుడు ఆమెను కాపాడతాడు. ఏళ్ల తర్వాత పాండవులు, కౌరవులు కురుక్షేత్రంలో ఎదురుపడతారు. అర్జునుడు అవతల తన బంధువులను చూసి విల్లు కింద పడేస్తాడు. సారథి అయిన కృష్ణుడు గీత బోధిస్తాడు: భయం లేకుండా నీ ధర్మం చెయ్యి. కృష్ణుడు విశ్వరూపం చూపిస్తాడు. అర్జునుడు విల్లు ఎత్తుతాడు, కృష్ణుడు పాంచజన్య శంఖం ఊదుతాడు, మహా యుద్ధం మొదలవుతుంది. భీముడు దుర్యోధనుడితో పోరాడతాడు, ధర్మం గెలుస్తుంది.",
      "Hastinapura sabha lo Shakuni paachikalu aadatadu, Duryodhanudu Draupadini avamanistadu; Krishnudu aamenu kapadatadu. Ella tarvata Pandavulu, Kauravulu Kurukshetram lo edurupadataru. Arjunudu avatala tana bandhuvulanu chusi villu kinda padestadu. Saarathi aina Krishnudu Gita bodhistadu: bhayam lekunda nee dharmam cheyyi. Krishnudu Vishwaroopam chupistadu. Arjunudu villu ettutadu, Krishnudu Panchajanya shankham oodutadu, maha yuddham modalavutundi. Bheemudu Duryodhanudito poradatadu, dharmam gelustundi.",
      "हस्तिनापुर की सभा में शकुनि पासा खेलता है और दुर्योधन द्रौपदी का अपमान करता है; कृष्ण उसकी रक्षा करते हैं। वर्षों बाद पांडव और कौरव कुरुक्षेत्र में आमने-सामने आते हैं। अर्जुन दूसरी ओर अपने परिवार को देखकर धनुष गिरा देता है। सारथी कृष्ण उसे गीता का ज्ञान देते हैं: बिना डर के अपना कर्तव्य करो। कृष्ण विश्वरूप दिखाते हैं। अर्जुन धनुष उठाता है, कृष्ण पांचजन्य शंख बजाते हैं और महायुद्ध शुरू होता है। भीम दुर्योधन से लड़ता है और धर्म की जीत होती है।"] };
  var IX = { te: 0, tg: 1, hi: 2 };
  MM.storyText = function (mb) { var lg = MM.episodes && MM.episodes.lang ? MM.episodes.lang() : "en", i = IX[lg]; return i == null ? (mb ? MM.episodes.MB_STORY : MM.episodes.RAMA_STORY) : ST[mb ? "mb" : "ram"][i]; };
  MM.episodes.STORY = ST;
  MM.hiStat = function () { return { names: IDXadd, places: Object.keys(PHI).length, props: Object.keys(RHI).length }; };
})();
