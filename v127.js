/* Mini Maker v127 (window.MM127, loaded after v126.js) — owner 2026-12-24:
   "every scene lo like A looks towards B ani text chesi add cheste, dani prakatam thiragali. GTA 5 laga undali all actions"
   A stage direction in the script moves the people the way it says:
   - LOOK / TURN: "A looks at / towards B", "A turns to B", "A faces B", "A glances at B", "A stares at B",
     "they look at each other", Tenglish "A B vaipu chusthadu / thirugutundi", Telugu "A B వైపు చూస్తాడు"
     → A turns (3/4 view) to face B and keeps facing B, following B when B moves, until a new direction says otherwise.
   - TURN AWAY: "A turns away from B", "A looks away" → A faces away from B.
   - GO TO: "A walks / runs / goes / comes / rushes to(wards) B", "A B daggaraku nadustadu / parigettadu"
     → A walks (or runs) across to stand next to B, facing B, and stays there.
   - A dialogue direction "(to B)" / "(looking at B)" turns the speaker to B for that line.
   Stored on the person: c.looks = [{ from (s, part time), to: uid | null, away }] + c.segs (walk / run / stay), so 2D, 3D,
   preview and export read the same thing (charAt stays a pure function of t). */
(function () {
  "use strict";
  var st = { looks: 0, moves: 0, lineLooks: 0, err: null };
  var LOOKV = "(?:looks?|looked|looking|glances?|glanced|glancing|stares?|stared|staring|gazes?|gazed|turns?|turned|turning|faces?|faced|facing|smiles?|smiled|nods?|nodded|points?|pointed|shouts?|shouted|yells?|yelled)";
  var GOV = "(?:walks?|walked|walking|goes|went|moves?|moved|comes?|came|steps?|stepped|runs?|ran|running|rushes|rushed|rushing|dashes|dashed|charges?|charged|sprints?|sprinted|hurries|hurried|approaches|approached)";
  var RUNV = /\b(runs?|ran|running|rush\w*|dash\w*|charg\w*|sprint\w*|hurr\w*|parige?tt?\w*|pari?gett\w*|పరిగెత్త)/i;
  function low(s) { return String(s || "").toLowerCase(); }
  // the scene's people by any name form (Sita, SITA, sita, Telugu సీత via MM123.find)
  function who(map, w) {
    if (!w) return null; var k = low(w).replace(/['’]s$/, ""), n;
    for (n in map) if (low(n) === k) return n;
    var M = window.MM123, e = M && M.find && M.find(w); if (e && e.name) for (n in map) if (low(n) === low(e.name)) return n;
    for (n in map) if (low(n).split(/\s+/)[0] === k) return n;
    return null;
  }
  function looks(c) { return (c.looks = c.looks || []); }
  function addLook(c, from, to, away) { looks(c).push({ from: +from.toFixed(2), to: to || null, away: away ? 1 : 0 }); st.looks++; }
  // where a person is at time t (0..1 of the frame width): their walk / stay segment, else c.x
  function xAt(c, t) {
    var g = c.segs, s = null, i; if (g) for (i = 0; i < g.length; i++) if (t >= +g[i].a && t < +g[i].b) s = g[i];
    if (!s) return +c.x || 0.5;
    var p = s.act === "talk" || s.act === "stay" ? 0 : Math.max(0, Math.min(1, (t - s.a) / Math.max(0.01, s.b - s.a)));
    return (s.x0 + (s.x1 - s.x0) * p) / 100;
  }
  function segAt(c, t) { var g = c.segs, s = null, i; if (g) for (i = 0; i < g.length; i++) if (t >= +g[i].a && t < +g[i].b) s = g[i]; return s; }

  /* ---------------------------------------------------------------- script → stage (called from script.js partsOf) */
  // returns the seconds the direction takes (0 = not a look / go direction: the scene builder goes on as before)
  function stage(it, map, t0, cur) {
    try {
      var tx = String(it && it.text || "").trim(); if (!tx || it.kind !== "action") return 0;
      var m, A, B, dur = 0;
      // each other: "Karen and Luke look at each other"
      if (/\b(look|looks|looked|stare|stares|glance|glances|turn|turns|face|faces)\b[^.]*\beach other\b|\bokarini okaru\b|ఒకరినొకరు/i.test(tx)) {
        var ws = (it.whos || (it.who ? [it.who] : [])).map(function (n) { return who(map, n); }).filter(Boolean);
        if (ws.length < 2) ws = Object.keys(map).filter(function (n) { return new RegExp("\\b" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(tx); });
        if (ws.length >= 2) { ws.forEach(function (n, i) { addLook(map[n], cur, map[ws[(i + 1) % ws.length]].uid); }); return 0.9; }
      }
      // go to: "A walks towards B", "A runs to B"
      m = tx.match(new RegExp("([\\w\\u0C00-\\u0C7F]+)\\s+(?:slowly\\s+|quickly\\s+|then\\s+)?" + GOV + "\\s+(?:up\\s+|over\\s+|back\\s+|straight\\s+)?(?:towards?|toward|up to|near|to)\\s+(?:the\\s+)?([\\w\\u0C00-\\u0C7F]+)", "i")) ||
          tx.match(/([\w\u0C00-\u0C7F]+)\s+([\w\u0C00-\u0C7F]+)\s+(?:daggaraku|daggarki|daggariki|vaipuku|దగ్గరకు|దగ్గరికి|వైపుకు)\s+(?:nadu\w*|vel\w*|parige?t\w*|pari?get\w*|vach\w*|నడ\S*|వెళ్\S*|పరిగెత్\S*|వచ్\S*)/i);
      if (m && (A = who(map, m[1])) && (B = who(map, m[2])) && A !== B) {
        var ca = map[A], cb = map[B], run = RUNV.test(tx), a = t0 + cur, d = run ? 1.1 : 1.8;
        var x0 = xAt(ca, a), xb = xAt(cb, a), side = x0 <= xb ? -1 : 1, x1 = Math.max(0.08, Math.min(0.92, xb + side * 0.18));
        if (Math.abs(x1 - x0) < 0.03) x1 = x0;
        var y = (+ca.y || 0.95) * 100;
        ca.segs = (ca.segs || []).filter(function (s) { return +s.b <= a; }); // a newer move replaces what was planned after it
        ca.segs.push({ a: +a.toFixed(2), b: +(a + d).toFixed(2), act: run ? "run" : "walk", x0: +(x0 * 100).toFixed(1), y0: y, x1: +(x1 * 100).toFixed(1), y1: y });
        ca.segs.push({ a: +(a + d).toFixed(2), b: +(a + 3600).toFixed(2), act: "stay", x0: +(x1 * 100).toFixed(1), y0: y, x1: +(x1 * 100).toFixed(1), y1: y }); // stays where it got to
        addLook(ca, cur + d, cb.uid); st.moves++;
        // the one walked up to turns to the one coming (GTA: people react)
        if (!looks(cb).length || looks(cb)[looks(cb).length - 1].to !== ca.uid) addLook(cb, cur + d * 0.6, ca.uid);
        return d + 0.3;
      }
      // turn away: "A turns away from B", "A looks away"
      m = tx.match(new RegExp("([\\w\\u0C00-\\u0C7F]+)\\s+" + LOOKV + "\\s+away(?:\\s+from\\s+(?:the\\s+)?([\\w\\u0C00-\\u0C7F]+))?", "i"));
      if (m && (A = who(map, m[1]))) { B = who(map, m[2]); addLook(map[A], cur, B ? map[B].uid : null, 1); return 0.8; }
      // look / turn to: "A looks towards B", "A turns to B", "A faces B", Tenglish / Telugu "A B vaipu chustadu"
      m = tx.match(new RegExp("([\\w\\u0C00-\\u0C7F]+)\\s+(?:slowly\\s+|quickly\\s+|suddenly\\s+|then\\s+|angrily\\s+)?" + LOOKV + "\\s+(?:back\\s+|round\\s+|around\\s+|up\\s+)?(?:in the direction of|towards?|toward|at|to)?\\s*(?:the\\s+)?([\\w\\u0C00-\\u0C7F]+)", "i")) ||
          tx.match(/([\w\u0C00-\u0C7F]+)\s+([\w\u0C00-\u0C7F]+)\s+(?:vaipu|vaipuki|vepu|vaipe|ni|nu|వైపు|వైపే)\s+(?:chus\w*|chuu\w*|chuc\w*|thirig\w*|tirig\w*|thirug\w*|చూస\S*|చూశ\S*|చూచ\S*|తిరిగ\S*|తిరుగ\S*)/i);
      if (m && (A = who(map, m[1])) && (B = who(map, m[2])) && A !== B) { addLook(map[A], cur, map[B].uid); return it.act ? 0 : 0.8; }
      return dur;
    } catch (er) { st.err = String(er && er.message || er); return 0; }
  }
  // a dialogue line "(to Sita)", "(looking at Ravi)", "(turning to Arjuna)": the speaker turns to that person for the line
  function lineLook(it, sp, map, cur, d) {
    try {
      var dr = String(it && (it.dir || it.dlv) || ""); if (!dr || !sp || !sp.length) return;
      var m = dr.match(/\b(?:to|at|towards?|looking at|turning to|facing)\s+([\w\u0C00-\u0C7F]+)/i) || dr.match(/([\w\u0C00-\u0C7F]+)\s+(?:vaipu|tho|వైపు|తో)\b/i), B = m && who(map, m[1]);
      if (!B) return;
      sp.forEach(function (n) { if (n === B || !map[n]) return; addLook(map[n], cur, map[B].uid); st.lineLooks++; });
    } catch (er) { st.err = String(er && er.message || er); }
  }

  /* ---------------------------------------------------------------- playback: the face follows the look */
  function faceFor(c, t, lt) {
    var L = c.looks; if (!L || !L.length) return null;
    var cur = null, i; for (i = 0; i < L.length; i++) if (+L[i].from <= lt + 1e-6) cur = L[i];
    if (!cur) return null;
    var s = segAt(c, t); if (s && (s.act === "walk" || s.act === "run")) return null; // walking: faces where it walks
    var sx = xAt(c, t), tx = null;
    if (cur.to) { var cs = window.chars || [], tg = null; for (i = 0; i < cs.length; i++) if (cs[i].uid === cur.to) { tg = cs[i]; break; } if (tg) tx = xAt(tg, t); }
    var right;
    if (tx == null) { if (!cur.away) return null; right = sx < 0.5 ? false : true; } // "looks away" with no one: away from the middle
    else right = tx > sx;
    if (cur.away) right = !right;
    var near = tx != null && Math.abs(tx - sx) < 0.4, k = lt - cur.from;
    var f = right !== !!c.flip ? (near ? "right" : "tqr") : (near ? "left" : "tql");
    if (k < 0.18) f = right !== !!c.flip ? "tqr" : "tql"; // the turn starts at 3/4 (a quick turn, not a snap)
    return f;
  }
  function wrapCharAt() {
    if (typeof window.charAt !== "function" || window.charAt.__v127) return !!(window.charAt && window.charAt.__v127);
    var base = window.charAt;
    var w = function (c, t) {
      var r = base.apply(this, arguments);
      try { if (r && r.pp && c && c.looks && c.looks.length) { var f = faceFor(c, t, t - (+c.a || 0)); if (f) { r.pp.face = f; if (r.pp.turn != null && !c.head) r.pp.turn = 0; } } } catch (er) { st.err = String(er && er.message || er); }
      return r;
    };
    w.__v127 = 1; window.charAt = w; return true;
  }
  if (document.readyState === "complete") setTimeout(wrapCharAt, 0); else window.addEventListener("load", function () { setTimeout(wrapCharAt, 0); });

  window.MM127 = { v: 127, stage: stage, lineLook: lineLook, faceFor: faceFor, xAt: xAt, who: who, wrap: wrapCharAt,
    stat: function () { return JSON.parse(JSON.stringify(st)); } };
})();
