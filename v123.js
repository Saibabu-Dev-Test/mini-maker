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
    ch("Sita", "సీత", R, "woman", { skin: "#f1c79e", top: "saree", topCol: "#d81b60", hairCol: "#1b1b1b", epic: { crown: "band", jewel: 1 } }, ["shield"], "#f8bbd0",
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
    ch("Kaikeyi", "కైకేయి", R, "woman", { skin: "#efc59a", top: "saree", topCol: "#00897b", epic: { crown: "band", jewel: 1 } }, [], "#80cbc4",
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
    ch("Draupadi", "ద్రౌపది", MB, "woman", { skin: "#8d5a3b", top: "saree", topCol: "#b71c1c", epic: { crown: "band", jewel: 1 } }, ["fire"], "#ff6d00",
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
    ch("Kunti", "కుంతి", MB, "oldwoman", { skin: "#e8bd92", top: "saree", topCol: "#f5f5f5", epic: { jewel: 1 } }, [], "#fff9c4",
      ["kunthi", "kunti devi", "kunthi devi", "కుంతీదేవి", "కుంతీ"])
  ];
  function norm(n) { return String(n || "").toLowerCase().replace(/[^a-z\u0C00-\u0C7F ]+/g, " ").replace(/\s+/g, " ").trim(); }
  var IDX = {}; CAST.forEach(function (c) { [c.name, c.te].concat(c.alias).forEach(function (a) { IDX[norm(a)] = c; }); });
  function find(n) { var k = norm(n); if (!k) return null; var c = IDX[k] || IDX[k.replace(/^(sri|shri|lord|king|queen|raja|rani) /, "")]; return c || null; }
  // epic characters named in a story (after MMStory.prep the names are Latin), not already in the cast
  function castIn(story, cast) {
    var t = String(story || ""), have = {}, out = []; (cast || []).forEach(function (c) { if (c && c.name) have[c.name.toLowerCase()] = 1; });
    CAST.forEach(function (c) { if (have[c.name.toLowerCase()]) return; if (new RegExp("(^|[^A-Za-z])" + c.name + "(?![A-Za-z])", "i").test(t)) { have[c.name.toLowerCase()] = 1; out.push(entry(c)); } });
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
      on("e_tail", e && e.tail); on("e_wings", e && e.wings); on("e_quiver", e && e.quiver);
      ["gada", "sword", "spear", "flute", "chakra", "dice", "bow"].forEach(function (w) { on("e_w_" + w, e && e.weapon === w); });
      if (!e) return;
      if (e.crownCol) X.gold.color.copy(hexC(e.crownCol, GOLD)); else X.gold.color.copy(hexC(GOLD, GOLD));
      if (e.sash) X.sash.color.copy(hexC(e.sash, "#e65100"));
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
