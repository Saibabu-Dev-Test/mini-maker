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
          var sd = i % 2 ? 1 : -1, k = Math.ceil(i / 2), rr = r * (0.95 - k * 0.05), x = cx + sd * k * r * 1.7, y = (hb.min.y + hb.max.y) / 2 + k * r * 0.04, z = cz - k * r * 0.18;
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
      part("e_belt", "pelvis", function (o) { var y = tb.min.y + 0.01, t = mesh(o, new T.TorusGeometry(1, 0.035, 8, 32), X.gold, x0, y, zc); t.scale.set(tw * 0.44, td * 0.52, 0.35); t.rotation.x = Math.PI / 2; });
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

  /* ---------------------------------------------------------------- 3. PROPS + 2D BACKDROPS (Objects panel, window.HSobjDefs, drawObj) */
  var PNM = { ebow: "Bow (dhanush)", equiver: "Arrows + quiver", egada: "Gada (mace)", echakra: "Sudarshana chakra", econch: "Conch (shankham)", eflute: "Flute (murali)", ecrown: "Crown (kireetam)",
    eratham: "Chariot (ratham)", evimana: "Pushpaka vimana", esetu: "Setu stones (Rama)", edeer: "Golden deer", eshivbow: "Shiva's bow", edeepam: "Deepam (lamp)", epillar: "Palace pillar",
    eashram: "Ashram hut", elotus: "Lotus" };
  var BNM = { bayodhya: "Ayodhya palace", bpanchavati: "Panchavati ashram", blanka: "Lanka", bkishkindha: "Kishkindha", bkuru: "Kurukshetra", bhastina: "Hastinapura court" };
  var PDF = { ebow: [30, 92, 100], equiver: [35, 92, 100], egada: [40, 93, 100], echakra: [50, 60, 100], econch: [45, 92, 100], eflute: [50, 90, 100], ecrown: [50, 90, 100], eratham: [62, 93, 100],
    evimana: [55, 35, 100], esetu: [50, 95, 100], edeer: [70, 93, 100], eshivbow: [50, 92, 100], edeepam: [20, 95, 100], epillar: [12, 96, 100], eashram: [75, 90, 100], elotus: [40, 96, 100],
    bayodhya: [50, 70, 100], bpanchavati: [50, 70, 100], blanka: [50, 66, 100], bkishkindha: [50, 68, 100], bkuru: [50, 62, 100], bhastina: [50, 78, 100] };
  var c2; // drawing context of the current object
  function Pp(p, col) { P(c2, p, col); } function Ll(a, b, x, y, w, col) { L(c2, a, b, x, y, w, col); } function Cc(x, y, r, col) { C(c2, x, y, r, col); } function Ee(x, y, rx, ry, rot, col) { E(c2, x, y, rx, ry, rot, col); }
  function Bx(x0, y0, x1, y1, col) { c2.fillStyle = col; c2.fillRect(x0, y0, x1 - x0, y1 - y0); }
  function LGr(y0, y1, a, b) { var g = c2.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function rnd(a, b) { var v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }
  function horse(x, y, s, t, col) { // a simple horse facing right, legs trotting with t
    var k = Math.sin(t * 9) * 0.25; col = col || "#fafafa"; var dk = shade(col, 0.8);
    [[-0.9, k], [-0.6, -k], [0.6, -k], [0.9, k]].forEach(function (q) { Ll(x + q[0] * s, y - 1.5 * s, x + q[0] * s + q[1] * s, y, 0.18 * s, dk); });
    Ee(x, y - 1.7 * s, 1.25 * s, 0.55 * s, 0, col); Pp([x + 0.9 * s, y - 2.0 * s, x + 1.5 * s, y - 3.0 * s, x + 1.8 * s, y - 2.9 * s, x + 1.3 * s, y - 1.8 * s], col);
    Ee(x + 1.85 * s, y - 2.85 * s, 0.45 * s, 0.22 * s, 0.5, col); Pp([x + 1.3 * s, y - 3.0 * s, x + 1.0 * s, y - 2.2 * s, x + 1.15 * s, y - 2.1 * s], "#5d4037");
    Ll(x - 1.2 * s, y - 1.9 * s, x - 1.7 * s, y - 1.2 * s, 0.2 * s, "#5d4037"); Ll(x + 0.2 * s, y - 2.2 * s, x + 0.6 * s, y - 2.25 * s, 0.12 * s, "#c62828");
  }
  function piece(T, ob, t) {
    var k;
    if (T === "ebow" || T === "eshivbow") {
      var big = T === "eshivbow", Hb = big ? 3.2 : 4, Wb = big ? 7 : 1.2;
      if (big) { Bx(-3, -1.2, 3, 0, "#795548"); Bx(-3.2, -1.4, 3.2, -1.2, "#5d4037"); Bx(-2.4, -1.9, -2.0, -1.4, "#5d4037"); Bx(2.0, -1.9, 2.4, -1.4, "#5d4037"); c2.save(); c2.translate(0, -2.2); c2.rotate(-Math.PI / 2); }
      c2.beginPath(); c2.moveTo(-Wb * 0.08, -Hb); c2.quadraticCurveTo(Wb * 0.9, -Hb / 2, -Wb * 0.08, 0); c2.lineWidth = big ? 0.35 : 0.22; c2.strokeStyle = big ? "#455a64" : "#8d5524"; c2.stroke();
      Ll(-Wb * 0.08, -Hb, -Wb * 0.08, 0, 0.05, "#eeeeee"); Cc(-Wb * 0.08, -Hb, big ? 0.25 : 0.14, GOLD); Cc(-Wb * 0.08, 0, big ? 0.25 : 0.14, GOLD); Cc(Wb * 0.33, -Hb / 2, big ? 0.3 : 0.14, GOLD);
      if (big) { for (k = 0; k < 3; k++) Cc(Wb * 0.2 + k * 0.15, -Hb * (0.3 + k * 0.2), 0.12, "#4fc3f7"); c2.restore(); }
    } else if (T === "equiver") {
      c2.save(); c2.rotate(0.12); Bx(-0.45, -3.2, 0.45, 0, "#6d4c41"); Bx(-0.5, -3.3, 0.5, -3.0, GOLD); Bx(-0.5, -1.0, 0.5, -0.8, GOLD);
      for (k = -2; k <= 2; k++) { Ll(k * 0.16, -3.2, k * 0.2, -4.4, 0.06, "#8d6e63"); Pp([k * 0.2 - 0.15, -4.2, k * 0.2, -4.7, k * 0.2 + 0.15, -4.2], "#e53935"); }
      c2.restore();
    } else if (T === "egada") {
      c2.save(); c2.rotate(-0.25); Ll(0, 0, 0, -3, 0.28, "#8d6e63"); Ee(0, -3.6, 0.85, 1.0, 0, GOLD); Ll(-0.85, -3.6, 0.85, -3.6, 0.14, GOLD2); Ll(-0.6, -3.1, 0.6, -3.1, 0.1, GOLD2); Cc(0, -4.7, 0.2, GOLD); Cc(0, 0, 0.2, GOLD); c2.restore();
    } else if (T === "echakra") chakra(c2, 0, 0, 1.0, t);
    else if (T === "econch") {
      Ee(0, -0.7, 1.2, 0.7, -0.2, "#fafafa"); Pp([0.9, -1.0, 1.7, -1.5, 1.6, -0.6], "#f5f5f5"); for (k = 0; k < 3; k++) { c2.beginPath(); c2.arc(-0.6 + k * 0.1, -0.7, 0.5 - k * 0.14, 0, Math.PI * 2); c2.lineWidth = 0.06; c2.strokeStyle = "#e0c9a6"; c2.stroke(); } Ee(1.1, -0.95, 0.25, 0.18, -0.4, "#f8bbd0");
    } else if (T === "eflute") { Ll(-2, -0.5, 2, -0.5, 0.28, "#c8a45a"); for (k = 0; k < 6; k++) Cc(-0.6 + k * 0.4, -0.5, 0.07, "#4e342e"); Ll(-2, -0.5, -1.6, -0.5, 0.32, "#c62828"); Ll(1.7, -0.5, 2, -0.5, 0.32, GOLD); feather(c2, -1.8, -0.9, 1.2, -0.8); }
    else if (T === "ecrown") { crownShape(c2, "tall", 0, 0.45, 1.0); }
    else if (T === "eratham") {
      horse(2.6, 0, 0.9, t, "#fafafa"); horse(3.6, 0, 0.9, t + 0.3, "#f5f5f5"); Ll(-0.6, -1.9, 2.6, -2.2, 0.15, "#5d4037");
      Pp([-3.4, -1.0, 0.4, -1.0, 0.8, -2.6, -3.0, -2.6], "#c9a227"); Pp([-3.4, -2.6, 0.8, -2.6, 0.6, -3.0, -3.2, -3.0], "#8d6e63");
      Ll(-2.9, -3.0, -2.9, -6.6, 0.12, "#5d4037"); Pp([-2.9, -6.6, -1.2, -6.2, -2.9, -5.7], "#ff8f00"); Cc(-2.2, -6.15, 0.18, "#c62828"); // flag (Hanuman's banner colour)
      Ee(-1.4, -3.6, 1.6, 0.6, 0, "#b71c1c");
      for (k = 0; k < 2; k++) { var wx = -2.6 + k * 2.4; Cc(wx, -1.0, 1.0, "#5d4037"); Cc(wx, -1.0, 0.75, "#8d6e63"); for (var sp = 0; sp < 8; sp++) { var an = sp / 8 * Math.PI * 2 + t * 4; Ll(wx, -1.0, wx + Math.cos(an) * 0.8, -1.0 + Math.sin(an) * 0.8, 0.08, "#4e342e"); } Cc(wx, -1.0, 0.2, GOLD); }
    } else if (T === "evimana") {
      var bob = Math.sin(t * 1.6) * 0.25; c2.save(); c2.translate(0, bob);
      var g1 = c2.createRadialGradient(0, -1, 0.5, 0, -1, 6); g1.addColorStop(0, "rgba(255,236,179,0.5)"); g1.addColorStop(1, "rgba(255,236,179,0)"); c2.fillStyle = g1; c2.beginPath(); c2.arc(0, -1, 6, 0, Math.PI * 2); c2.fill();
      Pp([-4.5, 0, 4.5, 0, 3.6, 1.0, -3.6, 1.0], "#c9a227"); Pp([-3.6, 0, 3.6, 0, 3.0, -1.6, -3.0, -1.6], "#ffd54f"); for (k = -2; k <= 2; k++) Bx(k * 1.2 - 0.25, -1.4, k * 1.2 + 0.25, -0.2, "#8d6e63");
      Pp([-2.4, -1.6, 2.4, -1.6, 1.4, -3.6, -1.4, -3.6], "#ffca28"); Pp([-1.4, -3.6, 1.4, -3.6, 0, -5.4], GOLD); Cc(0, -5.5, 0.25, "#c62828");
      Ee(-5, -0.4, 1.4, 0.35, -0.2, "rgba(255,255,255,0.9)"); Ee(5, -0.4, 1.4, 0.35, 0.2, "rgba(255,255,255,0.9)"); for (k = 0; k < 4; k++) Ee(-3 + k * 2, 1.4, 0.9, 0.35, 0, "rgba(255,255,255,0.75)");
      c2.restore();
    } else if (T === "esetu") {
      for (k = 0; k < 5; k++) { var bx = -4 + k * 2, by = Math.sin(t * 1.4 + k) * 0.12; Ee(bx, -0.5 + by, 0.95, 0.6, 0, "#90a4ae"); Ee(bx - 0.2, -0.7 + by, 0.5, 0.25, 0, "#b0bec5"); c2.fillStyle = "#c62828"; c2.font = "bold 0.55px 'Noto Sans Telugu', system-ui"; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText("శ్రీరామ", bx, -0.45 + by); }
      Bx(-5.2, -0.15, 5.2, 0.15, "rgba(41,121,255,0.35)");
    } else if (T === "edeer") {
      var gk = Math.sin(t * 8) * 0.2, gd = "#e6b422", gs = "#fff3c4";
      [[-0.8, gk], [-0.5, -gk], [0.6, -gk], [0.9, gk]].forEach(function (q) { Ll(q[0], -1.4, q[0] + q[1], 0, 0.14, shade(gd, 0.8)); });
      Ee(0, -1.6, 1.15, 0.5, 0, gd); Pp([0.8, -1.8, 1.3, -2.8, 1.6, -2.7, 1.2, -1.6], gd); Ee(1.6, -2.75, 0.38, 0.22, 0.3, gd);
      Ll(1.45, -2.9, 1.2, -3.6, 0.07, "#8d6e63"); Ll(1.6, -2.95, 1.75, -3.65, 0.07, "#8d6e63"); Ll(1.3, -3.3, 1.1, -3.5, 0.05, "#8d6e63");
      for (k = 0; k < 7; k++) Cc(-0.8 + k * 0.28, -1.6 + Math.sin(k * 2) * 0.22, 0.09, gs); Cc(1.75, -2.8, 0.05, "#222");
      for (k = 0; k < 6; k++) { var sx = Math.sin(t * 3 + k * 1.3) * 1.6, sy = -2.2 + Math.cos(t * 2 + k) * 1.0, sa = 0.5 + 0.5 * Math.sin(t * 6 + k); c2.globalAlpha = sa; Cc(sx, sy, 0.07, "#fff59d"); } c2.globalAlpha = 1; // sparkle (a magic deer)
    } else if (T === "edeepam") {
      Ee(0, -0.25, 0.7, 0.25, 0, "#a1662f"); Pp([-0.7, -0.3, 0.7, -0.3, 0.45, -0.55, -0.45, -0.55], "#c47a3a"); var fl = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.05;
      var g2 = c2.createRadialGradient(0.35, -0.9, 0.05, 0.35, -0.9, 1.4); g2.addColorStop(0, "rgba(255,213,79,0.6)"); g2.addColorStop(1, "rgba(255,213,79,0)"); c2.fillStyle = g2; c2.beginPath(); c2.arc(0.35, -0.9, 1.4, 0, Math.PI * 2); c2.fill();
      Ee(0.35, -0.85 * fl, 0.16, 0.36 * fl, 0, "#ff9800"); Ee(0.35, -0.78 * fl, 0.08, 0.2 * fl, 0, "#fff59d");
    } else if (T === "epillar") {
      Bx(-0.9, -0.6, 0.9, 0, "#d7ccc8"); Bx(-0.7, -11.4, 0.7, -0.6, LGr(-11, 0, "#fff8e1", "#e6d3a3")); for (k = -1; k <= 1; k++) Ll(k * 0.35, -11.2, k * 0.35, -0.8, 0.06, "rgba(0,0,0,0.12)");
      Bx(-1.0, -12.2, 1.0, -11.4, "#d7ccc8"); Bx(-1.2, -12.5, 1.2, -12.2, GOLD); for (k = 0; k < 3; k++) Ll(-0.7, -3 - k * 3, 0.7, -3 - k * 3, 0.12, GOLD); Cc(0, -6, 0.25, "#c62828");
    } else if (T === "eashram") {
      Bx(-2.6, -2.6, 2.6, 0, "#b9824f"); Pp([-3.4, -2.4, 0, -5.2, 3.4, -2.4], "#c9a34a"); for (k = 1; k < 7; k++) Ll(0, -5.1, -3.4 + k * 0.97, -2.5, 0.08, "#a8842f");
      Bx(-0.6, -1.9, 0.6, 0, "#5a3a1e"); Bx(1.2, -1.8, 2.1, -1.0, "#5a3a1e"); Ll(-2.6, -2.6, 2.6, -2.6, 0.12, "#8d6e63");
      for (k = 0; k < 9; k++) Ll(-4 + k * 1.0, 0, -4 + k * 1.0, -1.1, 0.1, "#8d6e63"); Ll(-4.2, -0.8, 4.2, -0.8, 0.08, "#8d6e63"); // fence
      Ee(3.6, -0.15, 0.5, 0.15, 0, "#cfd8dc"); Cc(-3.3, -0.3, 0.25, "#e53935"); // tulasi pot / kalash
    } else if (T === "elotus") {
      Ee(0, -0.08, 1.2, 0.18, 0, "#2e7d32"); for (k = 0; k < 7; k++) { var la = Math.PI * (1.1 + k * 0.13); Ee(Math.cos(la) * 0.45, -0.45 + Math.sin(la) * 0.25 + 0.3, 0.22, 0.55, la + Math.PI / 2, k % 2 ? "#f48fb1" : "#f06292"); } Ee(0, -0.5, 0.25, 0.4, 0, "#f8bbd0"); Cc(0, -0.35, 0.12, "#fdd835");
    }
  }
  function backdrop(T, W, Hh, ob, t) {
    var fy = Hh * Math.max(15, Math.min(95, +ob.y || PDF[T][1])) / 100, u = Hh / 100, k, x;
    if (T === "bhastina") { // the Kuru royal court: tall pillars, red carpet, the throne on steps
      Bx(0, 0, W, fy, LGr(0, fy, "#6d3b1f", "#a0522d")); for (k = 0; k < 9; k++) { x = W * (k + 0.5) / 9; Bx(x - u * 1.6, u * 6, x + u * 1.6, fy, LGr(0, fy, "#fff3e0", "#e6cc99")); Bx(x - u * 2.2, u * 4, x + u * 2.2, u * 6, GOLD); Bx(x - u * 2.2, fy - u * 1.5, x + u * 2.2, fy, "#d7ccc8"); }
      for (k = 0; k < 12; k++) { c2.beginPath(); c2.arc(W * (k + 0.5) / 12, u * 4, W / 24, Math.PI, 0); c2.fillStyle = k % 2 ? "#8e24aa" : "#c62828"; c2.fill(); }
      Bx(0, fy, W, Hh, LGr(fy, Hh, "#bcaaa4", "#8d6e63")); Pp([W * 0.42, fy, W * 0.58, fy, W * 0.75, Hh, W * 0.25, Hh], "#b71c1c"); Ll(W * 0.42, fy, W * 0.25, Hh, u * 0.5, GOLD); Ll(W * 0.58, fy, W * 0.75, Hh, u * 0.5, GOLD);
      Bx(W * 0.4, fy - u * 2.5, W * 0.6, fy, "#d7ccc8"); Bx(W * 0.44, fy - u * 13, W * 0.56, fy - u * 2.5, "#c9a227"); Bx(W * 0.455, fy - u * 9, W * 0.545, fy - u * 4, "#b71c1c"); Cc(W * 0.5, fy - u * 13.5, u * 2.5, GOLD);
      return;
    }
    var SKY = { bayodhya: ["#7ec8f5", "#fff2d6"], bpanchavati: ["#8fd0f5", "#e6f4fb"], blanka: ["#f7a65d", "#ffe0a8"], bkishkindha: ["#8fd0f5", "#e8f5e9"], bkuru: ["#f2c27a", "#fbe7c0"] }[T];
    Bx(0, 0, W, fy, LGr(0, fy, SKY[0], SKY[1]));
    if (T === "bayodhya") { // the golden palace of Ayodhya on the Sarayu: domes, towers, flags
      Bx(0, fy - u * 22, W, fy, "#f3e0b5"); for (k = 0; k < 7; k++) { x = W * (k + 0.5) / 7; var hh = u * (k === 3 ? 34 : 24 + (k % 2) * 4); Bx(x - u * 4, fy - hh, x + u * 4, fy, k === 3 ? "#ffe082" : "#f6d27a"); c2.beginPath(); c2.arc(x, fy - hh, u * 4, Math.PI, 0); c2.fillStyle = GOLD; c2.fill(); Ll(x, fy - hh - u * 4, x, fy - hh - u * 9, u * 0.4, "#5d4037"); Pp([x, fy - hh - u * 9, x + u * 4, fy - hh - u * 8, x, fy - hh - u * 7], "#ff6f00"); for (var j = 0; j < 3; j++) { c2.beginPath(); c2.arc(x, fy - hh * (0.25 + j * 0.22), u * 1.2, Math.PI, 0); c2.lineTo(x + u * 1.2, fy - hh * (0.25 + j * 0.22) + u * 2); c2.lineTo(x - u * 1.2, fy - hh * (0.25 + j * 0.22) + u * 2); c2.fillStyle = "#8d6e63"; c2.fill(); } }
      Bx(0, fy - u * 2.5, W, fy, "#e6cc99"); Bx(0, fy, W, Hh, LGr(fy, Hh, "#e8d9b5", "#cdb98a")); for (k = 0; k < 6; k++) Ll(0, fy + (Hh - fy) * k / 6, W, fy + (Hh - fy) * k / 6, 1, "rgba(0,0,0,0.08)");
      Bx(W * 0.38, fy, W * 0.62, Hh, "rgba(183,28,28,0.75)");
    } else if (T === "bpanchavati") { // the forest ashram by the Godavari: trees, hut, river
      for (k = 0; k < 16; k++) { x = (k + rnd(k, 1)) * W / 15; Ee(x, fy - u * (9 + rnd(k, 2) * 8), u * (7 + rnd(k, 3) * 4), u * (8 + rnd(k, 4) * 5), 0, k % 2 ? "#2e7d32" : "#388e3c"); Bx(x - u * 0.8, fy - u * 6, x + u * 0.8, fy, "#5d4037"); }
      Bx(0, fy, W, Hh, LGr(fy, Hh, "#8bc34a", "#689f38")); Pp([0, fy + (Hh - fy) * 0.15, W, fy + (Hh - fy) * 0.05, W, fy + (Hh - fy) * 0.3, 0, fy + (Hh - fy) * 0.4], "#4fc3f7");
      c2.save(); c2.translate(W * 0.82, fy + u * 2); c2.scale(u * 1.6, u * 1.6); piece("eashram", ob, t); c2.restore();
    } else if (T === "blanka") { // golden Lanka on its island: the sea, the fort wall, golden towers
      Bx(0, fy - u * 2, W, fy + u * 6, LGr(fy - u * 2, fy + u * 6, "#1e88e5", "#64b5f6"));
      for (k = 0; k < 9; k++) { x = W * (k + 0.5) / 9; var th = u * (14 + rnd(k, 5) * 18); Bx(x - u * 2.6, fy - th, x + u * 2.6, fy - u * 2, "#e0a800"); Pp([x - u * 3, fy - th, x, fy - th - u * 7, x + u * 3, fy - th], GOLD); Cc(x, fy - th - u * 7.5, u * 0.8, "#c62828"); for (var j2 = 1; j2 < 4; j2++) Bx(x - u * 0.8, fy - th * j2 / 4 - u, x + u * 0.8, fy - th * j2 / 4 + u * 0.5, "#6d4c41"); }
      Bx(0, fy - u * 8, W, fy - u * 2, "#b8860b"); for (k = 0; k < 40; k++) Bx(k * W / 40, fy - u * 9.5, k * W / 40 + W / 80, fy - u * 8, "#b8860b");
      Bx(0, fy + u * 6, W, Hh, LGr(fy, Hh, "#e6c27a", "#c9a05a")); for (k = 0; k < 8; k++) { x = (k + 0.3) * W / 8; Ee(x, fy + u * 9, u * 3, u * 1.2, 0, "#2e7d32"); } // Ashoka trees in front
    } else if (T === "bkishkindha") { // rocky hills of the vanaras, caves and trees
      for (k = 0; k < 6; k++) { x = W * (k + 0.2) / 5.5; Pp([x - u * 20, fy, x, fy - u * (22 + rnd(k, 6) * 14), x + u * 20, fy], k % 2 ? "#8d7b68" : "#a1887f"); }
      Ee(W * 0.3, fy - u * 4, u * 5, u * 4, 0, "#3e2723"); Bx(0, fy, W, Hh, LGr(fy, Hh, "#9e9d24", "#827717"));
      for (k = 0; k < 10; k++) { x = (k + rnd(k, 7)) * W / 10; Ee(x, fy + u * (2 + rnd(k, 8) * 8), u * 3, u * 1.8, 0, "#8d8d86"); }
      for (k = 0; k < 5; k++) { x = (k + 0.5) * W / 5; Bx(x - u * 0.6, fy - u * 8, x + u * 0.6, fy, "#5d4037"); Ee(x, fy - u * 10, u * 5, u * 4, 0, "#33691e"); }
    } else if (T === "bkuru") { // the field of Kurukshetra: two armies' flags far away, dust
      Bx(0, fy, W, Hh, LGr(fy, Hh, "#d7b77a", "#b58e4c"));
      for (k = 0; k < 30; k++) { x = (k + rnd(k, 9)) * W / 30; var side = x < W / 2, fh = u * (5 + rnd(k, 10) * 3); Ll(x, fy + u * 1, x, fy - fh, u * 0.3, "#5d4037"); Pp([x, fy - fh, x + u * 2.4, fy - fh + u * 0.8, x, fy - fh + u * 1.6], side ? "#ff8f00" : "#7b1fa2"); }
      for (k = 0; k < 14; k++) { x = (k + 0.5) * W / 14; Pp([x - u * 2.5, fy + u * 1.5, x, fy - u * 2.2, x + u * 2.5, fy + u * 1.5], k % 2 ? "#f5f5f5" : "#ffe0b2"); }
      c2.globalAlpha = 0.35; for (k = 0; k < 8; k++) Ee((k + 0.5) * W / 8 + Math.sin(t * 0.5 + k) * u * 3, fy + u * 3, u * 9, u * 2.5, 0, "#efd9a8"); c2.globalAlpha = 1;
    }
  }
  function installProps() {
    var defs = window.HSobjDefs || (window.HSobjDefs = {}); Object.keys(PDF).forEach(function (k) { defs[k] = PDF[k]; });
    var NMall = {}; Object.keys(PNM).forEach(function (k) { NMall[k] = PNM[k]; }); Object.keys(BNM).forEach(function (k) { NMall[k] = BNM[k]; });
    if (window.HSobjects) { Object.assign(window.HSobjects.names, NMall); var fw = {}; Object.keys(BNM).forEach(function (k) { fw[k] = 1; }); Object.assign(window.HSobjects.fullw, fw); }
    var D1 = window.drawObj;
    window.drawObj = function (ctx, W, Hh, ob, t) {
      if (!ob || !(PNM[ob.type] || BNM[ob.type])) return D1 ? D1(ctx, W, Hh, ob, t) : undefined;
      c2 = ctx; ctx.save();
      try {
        if (BNM[ob.type]) backdrop(ob.type, W, Hh, ob, t || 0);
        else { var hu = Hh * 0.062 * ((+ob.s || 100) / 100); ctx.translate(W * ob.x / 100, Hh * ob.y / 100); if (ob.flip) ctx.scale(-1, 1); ctx.scale(hu, hu); ctx.lineCap = "round"; piece(ob.type, ob, t || 0); }
        stat2.obj = (stat2.obj || 0) + 1;
      } catch (e) { stat2.err = String(e && e.message || e); }
      ctx.restore();
    };
    var $ = function (id) { return document.getElementById(id); }, at = $("obani") || $("obnat") || $("obveh") || $("obhome");
    if (at && !$("obepic")) at.insertAdjacentHTML("afterend", '<div class="x-chips" id="obepic">' + Object.keys(BNM).concat(Object.keys(PNM)).map(function (k) { return '<button class="x-btn x-btn--small" type="button" data-ob="' + k + '" aria-pressed="false">' + (BNM[k] ? "🏛 " : "") + NMall[k] + "</button>"; }).join("") + '<button class="x-btn x-btn--small" type="button" data-cow="1">Cow (Animals)</button></div>');
    var cw = $("obepic"); if (cw) cw.addEventListener("click", function (e) { if (e.target.closest("[data-cow]")) { var b = document.querySelector('#obani [data-ob="cow"]'); if (b) b.click(); } });
    // the full-frame backdrops: the weather / sky layer treats them like the other Places backgrounds (index.html FULL)
    if (window.HSweatherFull) Object.keys(BNM).forEach(function (k) { window.HSweatherFull[k] = 1; });
  }
  installProps();

  /* ---------------------------------------------------------------- 3b. 3D SETS (window.MM3D123.env) */
  function trees(K, n, zMin, zSpan, xSpan, cols) { var T = K.THREE, trunk = K.M("#6b4a2b"); for (var i = 0; i < n; i++) { var x = (K.rnd(i, 1) - 0.5) * xSpan, z = zMin - K.rnd(i, 2) * zSpan, s = 0.8 + K.rnd(i, 3) * 0.7; K.box(0.25 * s, 1.6 * s, 0.25 * s, trunk, x, 0, z); var cn = new T.Mesh(new T.IcosahedronGeometry(1.1 * s, 0), K.M(cols[i % cols.length])); cn.position.set(x, 2.2 * s, z); K.env.add(cn); } }
  function meshAt(K, geo, mat, x, y, z) { var m = new K.THREE.Mesh(geo, mat); m.position.set(x, y, z); K.env.add(m); return m; }
  function chariot3(K, x, z, ry) { var T = K.THREE, g = K.M("#c9a227", 0.5), w = K.M("#5d4037"), grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; K.env.add(grp);
    var b = new T.Mesh(new T.BoxGeometry(1.6, 0.7, 1.2), g); b.position.set(0, 0.9, 0); grp.add(b);
    [-0.7, 0.7].forEach(function (zz) { var wh = new T.Mesh(new T.TorusGeometry(0.55, 0.08, 8, 20), w); wh.position.set(0, 0.55, zz); grp.add(wh); });
    var pole = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 3, 6), w); pole.position.set(-0.6, 2.2, 0); grp.add(pole);
    var fl = new T.Mesh(new T.BoxGeometry(0.02, 0.5, 0.8), K.M("#ff8f00")); fl.position.set(-0.6, 3.4, 0.4); grp.add(fl);
    [-0.35, 0.35].forEach(function (zz) { var hb = new T.Mesh(new T.BoxGeometry(1.3, 0.55, 0.4), K.M("#fafafa")); hb.position.set(1.9, 1.1, zz); grp.add(hb); var hn = new T.Mesh(new T.BoxGeometry(0.35, 0.7, 0.3), K.M("#fafafa")); hn.position.set(2.5, 1.55, zz); hn.rotation.z = -0.4; grp.add(hn);
      [[1.4, -0.12], [1.4, 0.12], [2.4, -0.12], [2.4, 0.12]].forEach(function (q) { var lg = new T.Mesh(new T.BoxGeometry(0.1, 0.85, 0.1), K.M("#eeeeee")); lg.position.set(q[0], 0.42, zz + q[1]); grp.add(lg); }); });
  }
  function pillars3(K, n, x0, dx, z, h, col) { var T = K.THREE, m = K.M(col || "#f3e5c0", 0.6), gold = K.M(GOLD, 0.35); for (var i = 0; i < n; i++) { var x = x0 + i * dx, c = new T.Mesh(new T.CylinderGeometry(0.3, 0.34, h, 16), m); c.position.set(x, h / 2, z); K.env.add(c); K.box(0.9, 0.25, 0.9, gold, x, h, z); K.box(0.9, 0.2, 0.9, m, x, 0, z); } }
  ENV3.palace = function (K) { var T = K.THREE, night = K.night;
    K.plane(300, 300, K.M(night ? "#3e3a30" : "#e8d9b5", 0.8)); K.plane(3, 40, K.M("#b71c1c"), 0.006).position.z = -14;
    K.box(30, 7, 6, K.M(night ? "#6d5f3b" : "#f6d27a", 0.7), 0, 0, -22); K.box(34, 1.2, 8, K.M("#e6cc99"), 0, 0, -19);
    for (var i = -2; i <= 2; i++) { var hh = i === 0 ? 12 : 9; K.box(4, hh, 4, K.M(i === 0 ? "#ffe082" : "#f6d27a", 0.6), i * 6.5, 0, -21); meshAt(K, new T.SphereGeometry(2.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), K.M(GOLD, 0.35), i * 6.5, hh, -21); var fl = meshAt(K, new T.ConeGeometry(0.3, 1.6, 8), K.M("#ff6f00"), i * 6.5, hh + 2.9, -21); }
    pillars3(K, 8, -10.5, 3, -9, 5); pillars3(K, 8, -10.5, 3, -15, 5);
    trees(K, 10, -26, 14, 60, ["#3f8a3a", "#5aa548"]); };
  ENV3.court = function (K) { var T = K.THREE, night = K.night;
    K.plane(16, 14, K.M("#bcaaa4", 0.6)); K.plane(3, 14, K.M("#b71c1c"), 0.006);
    K.box(16, 7, 0.3, K.M(night ? "#4e2a14" : "#8d4a26"), 0, 0, -6.5); K.box(0.3, 7, 14, K.M("#7a3e1e"), -8, 0, 0); K.box(0.3, 7, 14, K.M("#7a3e1e"), 8, 0, 0);
    pillars3(K, 6, -6.5, 2.6, -3.5, 6.5, "#fff3e0");
    K.box(3.2, 0.5, 2, K.M("#d7ccc8"), 0, 0, -5.4); K.box(1.6, 2.4, 0.3, K.M(GOLD, 0.35), 0, 0.5, -6.1); K.box(1.4, 0.6, 1.0, K.M("#b71c1c"), 0, 0.5, -5.6); meshAt(K, new T.SphereGeometry(0.5, 16, 10), K.M(GOLD, 0.3), 0, 3.2, -6.1);
    for (var i = -1; i <= 1; i += 2) { K.box(1.0, 1.0, 0.8, K.M("#8d6e63"), i * 4.2, 0, -4.5); K.box(1.0, 0.15, 0.8, K.M(GOLD, 0.35), i * 4.2, 1.0, -4.5); }
    var lampM = new T.MeshStandardMaterial({ color: 0xffcc66, emissive: 0xff9900, emissiveIntensity: 0.8 }); for (i = 0; i < 6; i++) meshAt(K, new T.SphereGeometry(0.12, 8, 6), lampM, -6.5 + i * 2.6, 1.6, -3.1); };
  ENV3.ashram = function (K) { var T = K.THREE, night = K.night;
    K.plane(300, 300, K.M(night ? "#1f3a22" : "#6aa84f")); K.plane(300, 5, K.M(night ? "#163a5c" : "#4fc3f7", 0.3), 0.01).position.z = -11;
    K.box(3.4, 2, 2.6, K.M("#b9824f"), 3.2, 0, -5.5); var roof = meshAt(K, new T.ConeGeometry(2.8, 1.8, 4), K.M("#c9a34a"), 3.2, 2.9, -5.5); roof.rotation.y = Math.PI / 4; K.box(0.8, 1.4, 0.05, K.M("#5a3a1e"), 3.2, 0, -4.18);
    for (var i = 0; i < 9; i++) K.box(0.08, 0.9, 0.08, K.M("#8d6e63"), -4 + i * 1.0, 0, -3.2); K.box(8.4, 0.06, 0.06, K.M("#8d6e63"), 0, 0.7, -3.2);
    K.box(0.6, 0.6, 0.6, K.M("#a1887f"), -2.5, 0, -4.5); meshAt(K, new T.IcosahedronGeometry(0.35, 0), K.M("#2e7d32"), -2.5, 0.9, -4.5); // tulasi
    trees(K, 22, -7, 26, 46, ["#2e7d32", "#388e3c", "#43a047"]); };
  ENV3.lanka = function (K) { var T = K.THREE, night = K.night;
    K.plane(300, 300, K.M(night ? "#5c4a2a" : "#e6c27a")); K.plane(300, 60, K.M(night ? "#0d2b4a" : "#1e88e5", 0.25), 0.01).position.z = -55;
    K.box(40, 3, 1.2, K.M("#b8860b", 0.5), 0, 0, -16); for (var i = 0; i < 20; i++) K.box(0.9, 0.7, 1.3, K.M("#b8860b", 0.5), -19 + i * 2, 3, -16);
    for (i = 0; i < 9; i++) { var x = -16 + i * 4, h = 6 + K.rnd(i, 4) * 8; var tw = meshAt(K, new T.CylinderGeometry(1.1, 1.4, h, 10), K.M(night ? "#8a6d1f" : "#e0a800", 0.4), x, h / 2, -20 - K.rnd(i, 5) * 4); meshAt(K, new T.ConeGeometry(1.5, 3, 10), K.M(GOLD, 0.3), x, h + 1.5, tw.position.z); }
    trees(K, 8, -6, 6, 30, ["#2e7d32", "#c62828"]); };
  ENV3.kishkindha = function (K) { var T = K.THREE, night = K.night;
    K.plane(300, 300, K.M(night ? "#3a3a1a" : "#9e9d24"));
    for (var i = 0; i < 7; i++) { var m = meshAt(K, new T.ConeGeometry(6 + K.rnd(i, 1) * 4, 9 + K.rnd(i, 2) * 8, 6), K.M(i % 2 ? "#8d7b68" : "#a1887f"), -24 + i * 8, 4.5, -26 - K.rnd(i, 3) * 6); m.position.y = m.geometry.parameters.height / 2; }
    for (i = 0; i < 14; i++) { var r = meshAt(K, new T.IcosahedronGeometry(0.5 + K.rnd(i, 4) * 1.2, 0), K.M("#8d8d86"), (K.rnd(i, 5) - 0.5) * 30, 0.3, -5 - K.rnd(i, 6) * 12); r.scale.y = 0.7; }
    meshAt(K, new T.SphereGeometry(2.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), K.M("#3e2723"), -6, 0, -12.5).scale.set(1, 1.2, 0.3);
    trees(K, 14, -9, 16, 44, ["#33691e", "#558b2f"]); };
  ENV3.kurukshetra = function (K) { var T = K.THREE, night = K.night;
    K.plane(300, 300, K.M(night ? "#4a3d24" : "#d7b77a"));
    for (var i = 0; i < 24; i++) { var left = i < 12, x = (left ? -1 : 1) * (6 + (i % 12) * 2.6), z = -14 - K.rnd(i, 1) * 10; K.box(0.08, 3.5, 0.08, K.M("#5d4037"), x, 0, z); K.box(0.04, 0.7, 1.0, K.M(left ? "#ff8f00" : "#7b1fa2"), x, 3.0, z + 0.5); }
    for (i = 0; i < 10; i++) meshAt(K, new T.ConeGeometry(1.6, 2.4, 6), K.M(i % 2 ? "#f5f5f5" : "#ffe0b2"), -24 + i * 5.3, 1.2, -30 - K.rnd(i, 7) * 4);
    chariot3(K, -5, -6, 0.3); chariot3(K, 6, -9, Math.PI - 0.3); };
  // (the 3D sets above reuse simple shapes; 2D backdrops have the same names in BACK2D)

  var MM123 = window.MM123 = { v: 123, CAST: CAST, find: find, castIn: castIn, entry: entry, look: look, back2d: back2d, torso2d: torso2d, hand2d: hand2d, head2d: head2d, heads2d: heads2d, chakra: chakra, crown2d: crownShape, feather2d: feather,
    stat: function () { return { d2: stat2, d3: stat3 }; }, ENV3: ENV3, shade: shade, GOLD: GOLD, PROPS: PNM, BACKS: BNM, PDF: PDF };
})();
