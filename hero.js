/* Mini Maker v62 · Hero costumes (2D drawing helpers) and 21 hero / cartoon VFX presets.
   Costumes live on the character look (c.o.suit, suitCol, suitAcc, emblem, embTxt, embCol, cape, capeCol, mask, maskCol),
   so projects, drafts, undo and .hsp.json carry them with no extra plumbing. 3D draws the same costume in 3d/mm3d.js.
   VFX presets are Pro layers (objects with type "pro_hx_<id>", settings in ob.pa) drawn by pro.js through MMHERO.draw.
   Everything is a pure function of timeline time, so preview, seek and the MP4 export match. Free (not tied to pay.js). */
(function () {
  "use strict";
  var PI = Math.PI, TAU = PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(i, k) { var v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }
  function rgba(hex, a) {
    var h = String(hex || "#fff").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); if (!isFinite(n)) n = 0xffffff;
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + clamp(a, 0, 1).toFixed(3) + ")";
  }
  function shade(hex, f) {
    var h = String(hex || "#888").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); if (!isFinite(n)) n = 0x888888;
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.round(clamp(f < 1 ? v * f : v + (255 - v) * (f - 1), 0, 255)); }
    return "rgb(" + c(r) + "," + c(g) + "," + c(b) + ")";
  }
  function easeOutBack(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }

  /* ================= costumes (2D) ================= */
  var DEFS = { suitCol: "#1565c0", suitAcc: "#c62828", emblem: "star", embCol: "#ffd600", capeCol: "#c62828", maskCol: "#1565c0" };
  var EMBLEMS = [["", "None"], ["star", "Star"], ["bolt", "Bolt"], ["diamond", "Diamond"], ["shield", "Shield"], ["circle", "Circle"], ["letter", "Letter"]];
  // the look used for drawing: a suit forces a one-piece outfit (long sleeves, pants, boots), a full mask hides the hair
  function look2d(o) {
    if (!o || (!o.suit && o.mask !== "full")) return o;
    var n = Object.assign({}, o);
    if (o.suit) { n.top = "suit"; n.bottom = "pants"; n.shoes = "boots"; n.topCol = o.suitCol || DEFS.suitCol; n.botCol = o.suitCol || DEFS.suitCol; }
    if (o.mask === "full") { n.hair = "bald"; n.beard = false; n.mustache = false; n.cap = false; n.bindi = false; }
    return n;
  }
  // emblem drawn into a circle of radius r at (x, y): used on the 2D chest and as the 3D chest texture
  function emblem(ctx, kind, x, y, r, col, bg, txt) {
    if (!kind) return;
    col = col || DEFS.embCol;
    ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round";
    var i, a;
    ctx.fillStyle = col; ctx.strokeStyle = shade(bg || "#000", 0.55); ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    if (kind === "star") {
      for (i = 0; i < 10; i++) { a = -PI / 2 + i * PI / 5; var rr = i % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.stroke(); ctx.fill();
    } else if (kind === "bolt") {
      var P = [[0.25, -1], [-0.45, 0.12], [-0.02, 0.12], [-0.3, 1], [0.5, -0.22], [0.06, -0.22], [0.35, -1]];
      P.forEach(function (p, k) { ctx[k ? "lineTo" : "moveTo"](x + p[0] * r, y + p[1] * r); });
      ctx.closePath(); ctx.stroke(); ctx.fill();
    } else if (kind === "diamond") {
      ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.95, y - r * 0.2); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.95, y - r * 0.2); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = shade(col, 0.75); ctx.moveTo(x, y - r * 0.55); ctx.lineTo(x + r * 0.45, y - r * 0.15); ctx.lineTo(x, y + r * 0.5); ctx.lineTo(x - r * 0.45, y - r * 0.15); ctx.closePath(); ctx.fill();
    } else if (kind === "shield") {
      ctx.moveTo(x - r * 0.85, y - r * 0.8); ctx.lineTo(x + r * 0.85, y - r * 0.8); ctx.quadraticCurveTo(x + r * 0.9, y + r * 0.35, x, y + r); ctx.quadraticCurveTo(x - r * 0.9, y + r * 0.35, x - r * 0.85, y - r * 0.8);
      ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = bg || "#c62828"; for (i = 0; i < 10; i++) { a = -PI / 2 + i * PI / 5; var r2 = i % 2 ? r * 0.17 : r * 0.42; ctx.lineTo(x + Math.cos(a) * r2, y - r * 0.05 + Math.sin(a) * r2); } ctx.closePath(); ctx.fill();
    } else if (kind === "circle") {
      ctx.arc(x, y, r * 0.92, 0, TAU); ctx.stroke(); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = bg || "#c62828"; ctx.arc(x, y, r * 0.55, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = col; ctx.arc(x, y, r * 0.25, 0, TAU); ctx.fill();
    } else if (kind === "letter") {
      ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.stroke(); ctx.fill();
      var tx = String(txt || "H").slice(0, 2).toUpperCase();
      ctx.fillStyle = bg || "#c62828"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "900 " + Math.round(r * (tx.length > 1 ? 0.8 : 1.05)) + "px system-ui, Roboto, sans-serif";
      ctx.fillText(tx, x, y + r * 0.06);
    }
    ctx.restore();
  }
  // cape flow from the 2D pose: 0 standing … 1 flying
  function flow2d(P) {
    P = P || {};
    if ((P.by || 0) < -0.2) return 1;
    if (P.travel) return (P.leanF || 0) > 0.1 ? 0.75 : 0.35;
    if ((P.by || 0) < -0.03) return 0.5; // jumping
    return 0.06;
  }
  // g: { x, sy, sw, hip, ankle, h, view: "front" | "side" | "back" | "tq" }; drawn in the figure's own (posed, mirrored) frame
  function cape2d(ctx, o, g, P) {
    if (!o || !o.cape) return;
    var t = +api.t || 0, f = flow2d(P), col = o.capeCol || DEFS.capeCol, dk = shade(col, 0.68), len = (g.ankle - g.sy) * 0.86, sw = g.sw, x = g.x, top = g.sy + g.h * 0.004;
    var ph = t * (2.2 + 7 * f), N = 9, i;
    ctx.save(); ctx.lineJoin = "round";
    if (g.view === "side") {
      // a ribbon hanging from the back of the neck, trailing behind (-x) as the figure moves
      var a0 = 0.08 + f * 1.22, px = x - sw * 0.2, py = top, seg = len / N, L = [[px, py]], a;
      for (i = 0; i < N; i++) {
        a = a0 + f * 0.12 * i / N + Math.sin(ph - i * 0.85) * (0.03 + 0.17 * f) * (i + 1) / N;
        px -= Math.sin(a) * seg; py += Math.cos(a) * seg; L.push([px, py]);
      }
      var up = [], dn = [];
      L.forEach(function (p, k) {
        var q0 = L[Math.max(0, k - 1)], q1 = L[Math.min(N, k + 1)], dx = q1[0] - q0[0], dy = q1[1] - q0[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
        var v = k / N, w = sw * (0.25 + 0.55 * v) * (0.75 + 0.25 * Math.sin(ph * 0.7 + v * 4));
        up.push([p[0] + nx * w * 0.5, p[1] + ny * w * 0.5]); dn.push([p[0] - nx * w * 0.5, p[1] - ny * w * 0.5]);
      });
      ctx.beginPath(); ctx.moveTo(x + sw * 0.08, top);
      up.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
      for (i = dn.length - 1; i >= 0; i--) ctx.lineTo(dn[i][0], dn[i][1]);
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = Math.max(1, sw * 0.05); ctx.strokeStyle = dk; ctx.stroke();
      ctx.restore(); return;
    }
    // front / back / three-quarter: a sheet from both shoulders, flaring out; the hem waves
    var lift = g.view === "back" ? 0 : f * 0.45, ln = len * (1 - lift), half0 = sw * 0.5, half1 = sw * (0.82 + 0.22 * f), sway = Math.sin(t * 1.6) * sw * 0.05 * (1 + 2 * f), off = g.view === "tq" ? -sw * 0.12 : 0;
    ctx.beginPath(); ctx.moveTo(x - half0 + off, top);
    for (i = 0; i <= N; i++) { var v = i / N; ctx.lineTo(x - half0 - (half1 - half0) * v + off + sway * v + Math.sin(ph + v * 4) * sw * 0.025 * v, top + ln * v); }
    for (i = 0; i <= 12; i++) { var u = i / 12, hx = x - half1 + off + sway + 2 * half1 * u, hy = top + ln + Math.sin(ph * 1.3 + u * 9) * sw * (0.04 + 0.06 * f); ctx.lineTo(hx, hy); }
    for (i = N; i >= 0; i--) { var v2 = i / N; ctx.lineTo(x + half0 + (half1 - half0) * v2 + off + sway * v2 + Math.sin(ph + 1 + v2 * 4) * sw * 0.025 * v2, top + ln * v2); }
    ctx.closePath(); ctx.fillStyle = g.view === "back" ? col : dk; ctx.fill();
    if (g.view === "back") {
      ctx.strokeStyle = dk; ctx.lineWidth = Math.max(1, sw * 0.035);
      for (i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * half0 * 0.35, top + ln * 0.12); ctx.quadraticCurveTo(x + i * half1 * 0.3 + sway * 0.5, top + ln * 0.6, x + i * half1 * 0.36 + sway, top + ln * 0.97); ctx.stroke(); }
      ctx.fillStyle = shade(col, 0.6); ctx.fillRect(x - half0 * 1.05, top - g.h * 0.008, half0 * 2.1, g.h * 0.016);
    }
    ctx.restore();
  }
  // masks: view 1 = front (ex, ey = eye centre, es = eye spread), 2 = profile (looking right), 3 = back
  function mask2d(ctx, o, view, hx, hy, ex, ey, R, es) {
    if (!o || !o.mask) return;
    var col = o.maskCol || (o.mask === "full" ? DEFS.maskCol : "#111111");
    ctx.save();
    if (o.mask === "eye") {
      ctx.fillStyle = col;
      if (view === 3) { ctx.fillRect(hx - R * 1.02, ey - R * 0.13, R * 2.04, R * 0.26); ctx.beginPath(); ctx.ellipse(hx, ey, R * 0.16, R * 0.12, 0, 0, TAU); ctx.fill(); ctx.restore(); return; }
      ctx.beginPath();
      if (view === 2) {
        ctx.moveTo(hx - R * 0.95, ey - R * 0.12); ctx.lineTo(hx + R * 0.35, ey - R * 0.26); ctx.quadraticCurveTo(hx + R * 0.98, ey - R * 0.3, hx + R * 1.02, ey + R * 0.02);
        ctx.quadraticCurveTo(hx + R * 0.7, ey + R * 0.32, hx + R * 0.3, ey + R * 0.2); ctx.lineTo(hx - R * 0.95, ey + R * 0.12);
      } else {
        var w = R * 0.95 * es, d = ex - hx;
        ctx.moveTo(ex - w - R * 0.15, ey - R * 0.28); ctx.quadraticCurveTo(ex - w * 0.5, ey - R * 0.42, ex - R * 0.05, ey - R * 0.2);
        ctx.quadraticCurveTo(ex, ey - R * 0.15, ex + R * 0.05, ey - R * 0.2); ctx.quadraticCurveTo(ex + w * 0.5, ey - R * 0.42, ex + w + R * 0.15, ey - R * 0.28);
        ctx.quadraticCurveTo(ex + w * 0.9, ey + R * 0.3, ex + w * 0.35, ey + R * 0.3); ctx.quadraticCurveTo(ex + R * 0.08, ey + R * 0.3, ex, ey + R * 0.1);
        ctx.quadraticCurveTo(ex - R * 0.08, ey + R * 0.3, ex - w * 0.35, ey + R * 0.3); ctx.quadraticCurveTo(ex - w * 0.9, ey + R * 0.3, ex - w - R * 0.15, ey - R * 0.28);
      }
      ctx.closePath(); ctx.fill();
    } else if (o.mask === "full" && view !== 3) {
      // the head is already painted in the mask colour: add eye lenses with a dark rim (the eyes are drawn on top)
      ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.strokeStyle = "#111"; ctx.lineWidth = Math.max(1, R * 0.07);
      var L = view === 2 ? [[hx + R * 0.55, 0.85]] : [[ex - R * 0.35 * es, -1], [ex + R * 0.35 * es, 1]];
      L.forEach(function (e) { ctx.beginPath(); ctx.ellipse(e[0], ey - R * 0.02, R * 0.27 * (view === 2 ? 0.8 : es), R * 0.2, (e[1] < 0 ? 0.35 : -0.35) * (view === 2 ? 0 : 1), 0, TAU); ctx.fill(); ctx.stroke(); });
      if (view === 1) { ctx.strokeStyle = rgba("#000000", 0.25); ctx.lineWidth = Math.max(1, R * 0.03); ctx.beginPath(); ctx.moveTo(ex, hy - R); ctx.lineTo(ex, hy + R); ctx.moveTo(hx - R, ey); ctx.lineTo(hx + R, ey); ctx.stroke(); }
    }
    ctx.restore();
  }

  /* ================= VFX presets ================= */
  // [id, name, default colour, anchor, seconds, layer]
  var PRE = [
    ["blast", "Energy blast", "#4fc3ff", "hand", 2, "front"], ["laser", "Laser eyes", "#ff1744", "eyes", 2, "front"],
    ["aura", "Power aura", "#ffd54f", "body", 3, "back"], ["shield", "Shield bubble", "#64b5f6", "body", 3, "front"],
    ["lightning", "Lightning", "#b388ff", "head", 1.5, "front"], ["fireball", "Fireball", "#ff6d00", "hand", 1.6, "front"],
    ["ice", "Ice blast", "#80deea", "hand", 2, "front"], ["shock", "Shockwave", "#ffffff", "feet", 1.2, "front"],
    ["trail", "Speed trail", "#ffffff", "body", 2, "back"], ["poof", "Teleport poof", "#e1bee7", "body", 0.9, "front"],
    ["smoke", "Smoke puff", "#eeeeee", "feet", 1.5, "front"], ["dizzy", "Dizzy stars", "#ffeb3b", "head", 3, "front"],
    ["impact", "Impact text", "#ffeb3b", "chest", 0.9, "front"], ["sweat", "Sweat drops", "#81d4fa", "head", 2, "front"],
    ["anger", "Anger vein", "#e53935", "head", 2, "front"], ["heart", "Heart pop", "#ff4081", "head", 2, "front"],
    ["sparkle", "Sparkle", "#fff59d", "body", 2.5, "front"], ["crack", "Ground crack", "#4e342e", "feet", 2, "back"],
    ["portal", "Portal", "#7c4dff", "body", 3, "back"], ["magic", "Magic swirl", "#ea80fc", "body", 3, "front"],
    ["confetti", "Confetti burst", "multi", "chest", 2.5, "front"]
  ];
  var BY = {}, NAMES = {}, TXT = ["POW!", "BAM!", "BOOM!", "ZAP!", "WHAM!", "KAPOW!"];
  PRE.forEach(function (p) { BY[p[0]] = p; NAMES["pro_hx_" + p[0]] = p[1]; });
  var CONF = ["#ff4d6d", "#ffd23f", "#3ec1d3", "#7bd389", "#a06cd5", "#ff8c42"];
  function idOf(type) { return typeof type === "string" && type.indexOf("pro_hx_") === 0 ? type.slice(7) : null; }
  function isHx(type) { return !!BY[idOf(type)]; }
  var OFF = { feet: 0, body: 0.5, chest: 0.68, hand: 0.6, head: 0.93, eyes: 0.92 };

  function findChar(uid) { var cs = window.chars || []; for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i].uid === uid) return cs[i]; return null; }
  // the figure an effect is attached to: a followed character, or a virtual one standing at the layer's X / Y
  function figure(ob, t, W, H, k, p) {
    var pre = BY[idOf(ob.type)], anc = pre ? pre[3] : "body", sc = (ob.s || 100) / 100 * (k ? k.s : 1);
    var kx = k ? k.x / 100 * W : 0, ky = k ? k.y / 100 * H : 0, d = 1, cx, fy, U, c = p.fol ? findChar(p.fol) : null, cs = null;
    if (c && t >= c.a && t <= c.b && typeof window.charAt === "function") { try { cs = window.charAt(c, t, W, H); } catch (e) { cs = null; } }
    // v84: in 3D the effect follows the person as the 3D camera shows them (orbit, zoom, track, tilt), not the 2D spot
    var A3 = cs && cs.pz && window.HS3D && window.HS3D.anchor ? window.HS3D.anchor(c, t) : null;
    if (A3) {
      // v99: size from the person's standing height on screen (stays right while flying / crouching), head = middle of the
      // head, eyes = the 3D face's eyes, hand = the power hand (mm3d.js anchors)
      cx = A3.feet[0] * W; fy = A3.feet[1] * H; U = Math.max(4, A3.u ? A3.u * H : (A3.feet[1] - A3.head[1]) * H / 0.93); d = A3.d || 1;
      if (p.dir === "l") d = -1; else if (p.dir === "r") d = 1;
      var R3 = U * 0.07, hc = A3.hc || A3.head, ey3 = A3.eyes || hc, hx = hc[0] * W, hy = hc[1] * H;
      var F3 = { cx: cx + kx, fy: fy + ky, U: U, d: d, R: R3, hx: hx + kx, hy: hy + ky, ex: ey3[0] * W + kx, ey: ey3[1] * H + ky, chx: A3.chest[0] * W + kx, chy: A3.chest[1] * H + ky, bx: A3.pel[0] * W + kx, by: A3.pel[1] * H + ky, hdx: A3.hand[0] * W + kx, hdy: A3.hand[1] * H + ky, a3: 1, c: c };
      // v104: an effect pinned to one hand / foot (Video → Animation punch / kick hits): hand, chest and body points go there
      var BP = p.bone && A3[p.bone];
      if (BP) { var bx2 = BP[0] * W + kx, by2 = BP[1] * H + ky; F3.hdx = F3.chx = F3.bx = bx2; F3.hdy = F3.chy = F3.by = by2; F3.pin = p.bone; }
      return F3;
    }
    if (cs && cs.pz) {
      U = cs.pz.U; cx = cs.pz.cx; fy = cs.pz.fy + ((cs.pp && cs.pp.by) || 0) * U;
      var fc = (cs.pp && cs.pp.face) || c.face || "front"; d = fc === "left" || fc === "tql" ? -1 : 1; if (c.flip) d = -d;
    } else {
      U = H * 0.6 * sc; d = 1;
      fy = H * (+ob.y || 50) / 100 + U * OFF[anc]; cx = W * (+ob.x || 50) / 100;
    }
    if (p.dir === "l") d = -1; else if (p.dir === "r") d = 1;
    if (!(cs && cs.pz)) cx -= anc === "hand" ? d * U * 0.24 : 0;
    cx += kx; fy += ky;
    var R = U * 0.07;
    return { cx: cx, fy: fy, U: U, d: d, R: R, hx: cx, hy: fy - U * 0.93, ex: cx + d * R * 0.15, ey: fy - U * 0.925, chx: cx, chy: fy - U * 0.68, bx: cx, by: fy - U * 0.5, hdx: cx + d * U * 0.24, hdy: fy - U * 0.6, c: c };
  }
  /* v99: who a power is aimed at: the layer's own target (p.tgt = a character uid), else the nearest other person on screen
     in front of the hero (facing side), else nobody (the beam goes to the frame edge as before). Returns the target's chest
     (blast / fireball / ice) and head (laser) on screen, from the same 3D / 2D anchors the hero uses. */
  function aimAt(ob, t, W, H, F, p) {
    var cs = window.chars || [], best = null, bd = 1e9, me = F.c, vis = function (c) { return c && c !== me && !c.hid && t >= c.a && t <= c.b; };
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i]; if (!vis(c)) continue; if (p.tgt && c.uid !== p.tgt) continue;
      var P = null, A = window.HS3D && window.HS3D.anchor ? window.HS3D.anchor(c, t) : null;
      if (A) { var hc = A.hc || A.head; P = { x: A.chest[0] * W, y: A.chest[1] * H, hx: hc[0] * W, hy: hc[1] * H, U: (A.u || 0.4) * H }; }
      else if (typeof window.charAt === "function") { try { var z = window.charAt(c, t, W, H); if (z && z.pz) P = { x: z.pz.cx, y: z.pz.fy - z.pz.U * 0.68, hx: z.pz.cx, hy: z.pz.fy - z.pz.U * 0.93, U: z.pz.U }; } catch (e) {} }
      if (!P || P.x < -W * 0.05 || P.x > W * 1.05) continue;
      var dx = P.x - F.hdx; if (!p.tgt && dx * F.d < F.U * 0.15) continue; // only people in front of the hero
      var dd = Math.abs(dx) + Math.abs(P.y - F.hdy) * 0.5; if (dd < bd) { bd = dd; best = P; }
    }
    return best;
  }

  function star(ctx, x, y, r, n, inner, rot) { ctx.beginPath(); for (var i = 0; i < n * 2; i++) { var a = (rot || 0) - PI / 2 + i * PI / n, rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
  function heart(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + s * 0.35); ctx.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.45, y - s * 1.05, x, y - s * 0.45); ctx.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 1.1, y - s * 0.35, x, y + s * 0.35); ctx.closePath(); }
  function glowDot(ctx, x, y, r, col, a) { var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,255,255," + clamp(a, 0, 1) + ")"); g.addColorStop(0.3, rgba(col, a * 0.9)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function beam(ctx, x0, y0, x1, y1, th, col, a, wob) {
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba(col, 0.35 * a); ctx.lineWidth = th * 3.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = rgba(col, 0.85 * a); ctx.lineWidth = th * 1.5 * (1 + 0.12 * (wob || 0)); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255," + clamp(a, 0, 1) + ")"; ctx.lineWidth = th * 0.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  function puff(ctx, x, y, r, fill, line, a) {
    ctx.globalAlpha = clamp(a, 0, 1);
    var B = [[0, 0, 1], [0.75, 0.2, 0.72], [-0.75, 0.22, 0.7], [0.3, -0.45, 0.68], [-0.35, -0.38, 0.62]];
    if (line) { ctx.fillStyle = line; B.forEach(function (b) { ctx.beginPath(); ctx.arc(x + b[0] * r, y + b[1] * r, r * b[2] + Math.max(1, r * 0.08), 0, TAU); ctx.fill(); }); }
    ctx.fillStyle = fill; B.forEach(function (b) { ctx.beginPath(); ctx.arc(x + b[0] * r, y + b[1] * r, r * b[2], 0, TAU); ctx.fill(); });
    ctx.globalAlpha = 1;
  }

  function draw(ctx, W, H, ob, t, k, p) {
    var id = idOf(ob.type), pre = BY[id]; if (!pre) return;
    k = k || { x: 0, y: 0, s: 1, r: 0, o: 1 };
    var a0 = +ob.a || 0, b0 = ob.b > 1e8 ? a0 + pre[4] : +ob.b, dur = Math.max(0.1, b0 - a0), lt = ob.b > 1e8 ? (t % pre[4]) : Math.max(0, t - a0);
    var spd = Math.max(0.05, +p.spd || 1), I = clamp(p.int == null ? 1 : +p.int, 0, 3), col = p.col || pre[2];
    var env = clamp(Math.min(lt / 0.12, (dur - lt) / 0.25), 0, 1) * clamp(k.o, 0, 1), al = env * Math.min(1, I);
    if (al <= 0.002) return;
    var F = figure(ob, t, W, H, k, p), U = F.U * clamp(+p.size || 1, 0.1, 5), d = F.d, i, x, y, r, q, s = lt * spd, m = Math.min(W, H);
    var T = (id === "blast" || id === "laser" || id === "fireball" || id === "ice") && p.aim !== false ? aimAt(ob, t, W, H, F, p) : null; // v99
    function hitGlow(x0, y0, a) { glowDot(ctx, x0, y0, U * 0.16 * (1 + 0.15 * Math.sin(lt * 40)), col, a); for (var hi = 0; hi < 10; hi++) { var ha = rnd(hi, Math.floor(lt * 24)) * TAU, hr = U * (0.06 + 0.12 * rnd(hi, 3)); ctx.strokeStyle = rgba(hi % 2 ? "#ffffff" : col, a); ctx.lineWidth = Math.max(1, U * 0.006); ctx.beginPath(); ctx.moveTo(x0 + Math.cos(ha) * hr * 0.4, y0 + Math.sin(ha) * hr * 0.4); ctx.lineTo(x0 + Math.cos(ha) * hr, y0 + Math.sin(ha) * hr); ctx.stroke(); } }
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    switch (id) {
      case "blast": {
        var ch = 0.35 / spd, cp = clamp(lt / ch, 0, 1), hx = F.hdx, hy = F.hdy;
        ctx.globalCompositeOperation = "lighter";
        glowDot(ctx, hx, hy, U * (0.04 + 0.08 * cp) * (1 + 0.1 * Math.sin(lt * 50)), col, al);
        if (lt > ch) {
          // v99: straight at the target's chest when someone is in front of the hero (else on to the frame edge)
          var bL = T ? Math.max(U * 0.2, Math.hypot(T.x - hx, T.y - hy)) : W * 1.3, bux = T ? (T.x - hx) / bL : d, buy = T ? (T.y - hy) / bL : 0;
          var bp = clamp((lt - ch) / 0.22, 0, 1), th = U * 0.045 * (1 + 0.15 * Math.sin(lt * 45)) * (dur - lt < 0.3 ? (dur - lt) / 0.3 : 1);
          beam(ctx, hx, hy, hx + bux * bp * bL, hy + buy * bp * bL, th, col, al, Math.sin(lt * 37));
          for (i = 0; i < 18; i++) { q = ((s * 1.6 + rnd(i, 1)) % 1); var bo = (rnd(i, 2) - 0.5) * th * 3 * (1 + q); x = hx + bux * q * bp * bL * 0.92 - buy * bo; y = hy + buy * q * bp * bL * 0.92 + bux * bo; ctx.fillStyle = rgba(i % 3 ? col : "#ffffff", al * (1 - q)); ctx.beginPath(); ctx.arc(x, y, th * 0.35 * (1 - q * 0.5), 0, TAU); ctx.fill(); }
          glowDot(ctx, hx, hy, th * 4, col, al);
          if (T && bp >= 1) hitGlow(T.x, T.y, al);
        }
        break;
      }
      case "laser": {
        ctx.globalCompositeOperation = "lighter";
        var on = clamp(lt / 0.15, 0, 1), fl = 0.8 + 0.2 * Math.sin(lt * 60), ang = 0.07;
        [-1, 1].forEach(function (e) {
          var sx = F.ex + e * F.R * 0.33, sy = F.ey + e * F.R * 0.06;
          if (T) { var tl2 = Math.hypot(T.hx - sx, T.hy - sy) || 1, L2 = tl2 * on; beam(ctx, sx, sy, sx + (T.hx - sx) / tl2 * L2, sy + (T.hy - sy) / tl2 * L2, U * 0.012 * fl, col, al, 0); } // v99: at the target's head
          else { var L = W * 1.4 * on; beam(ctx, sx, sy, sx + d * Math.cos(ang) * L, sy + Math.sin(ang) * L, U * 0.012 * fl, col, al, 0); }
          glowDot(ctx, sx, sy, U * 0.035 * fl, col, al);
        });
        if (T && on >= 1) hitGlow(T.hx, T.hy, al * 0.8);
        break;
      }
      case "aura": {
        var cx = F.bx, cy = F.by + U * 0.04, rx = U * 0.3, ry = U * 0.58, pu = 1 + 0.06 * Math.sin(s * 9);
        ctx.globalCompositeOperation = "lighter";
        var g = ctx.createRadialGradient(cx, cy, U * 0.05, cx, cy, ry * pu);
        g.addColorStop(0, rgba(col, 0.05 * al)); g.addColorStop(0.55, rgba(col, 0.3 * al)); g.addColorStop(1, rgba(col, 0));
        ctx.save(); ctx.translate(cx, cy); ctx.scale(rx / ry, 1); ctx.translate(-cx, -cy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, ry * pu, 0, TAU); ctx.fill(); ctx.restore();
        for (i = 0; i < 30; i++) {
          var an = i / 30 * TAU, ph = (s * 2.2 + rnd(i, 3)) % 1, bx2 = cx + Math.cos(an) * rx * 0.95, by2 = cy + Math.sin(an) * ry * 0.92, fh = U * (0.08 + 0.12 * rnd(i, 4)) * (1 - ph) * (Math.sin(an) > 0.6 ? 0.4 : 1);
          ctx.fillStyle = rgba(i % 4 ? col : "#ffffff", al * 0.55 * (1 - ph));
          ctx.beginPath(); ctx.moveTo(bx2 - U * 0.025, by2 - ph * U * 0.1); ctx.quadraticCurveTo(bx2 + Math.sin(s * 7 + i) * U * 0.02, by2 - fh - ph * U * 0.15, bx2 + U * 0.004, by2 - fh * 1.4 - ph * U * 0.2); ctx.lineTo(bx2 + U * 0.025, by2 - ph * U * 0.1); ctx.closePath(); ctx.fill();
        }
        break;
      }
      case "shield": {
        var sp2 = lt < 0.3 ? easeOutBack(clamp(lt / 0.3, 0, 1)) : 1, cx2 = F.bx, cy2 = F.by, R2 = U * 0.62 * sp2;
        if (R2 <= 1) break;
        var gs = ctx.createRadialGradient(cx2, cy2, R2 * 0.55, cx2, cy2, R2);
        gs.addColorStop(0, rgba(col, 0.04 * al)); gs.addColorStop(0.85, rgba(col, 0.28 * al)); gs.addColorStop(1, rgba("#ffffff", 0.55 * al));
        ctx.fillStyle = gs; ctx.beginPath(); ctx.ellipse(cx2, cy2, R2 * 0.78, R2, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba("#ffffff", 0.7 * al); ctx.lineWidth = Math.max(1, U * 0.008); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.ellipse(cx2, cy2, R2 * 0.78, R2, 0, 0, TAU); ctx.clip();
        var hs = U * 0.07; ctx.lineWidth = Math.max(1, U * 0.004);
        for (var gy = -8; gy <= 8; gy++) for (var gx = -6; gx <= 6; gx++) {
          var px = cx2 + gx * hs * 1.5, py = cy2 + gy * hs * 1.73 + (gx % 2 ? hs * 0.866 : 0), wv = Math.sin(s * 3 - (px - cx2) / U * 4 - (py - cy2) / U * 3);
          if (wv < 0.55) continue;
          ctx.strokeStyle = rgba(col, al * (wv - 0.55) * 1.6); ctx.beginPath();
          for (var hk = 0; hk < 6; hk++) { var ha = hk * PI / 3; ctx.lineTo(px + Math.cos(ha) * hs * 0.95, py + Math.sin(ha) * hs * 0.95); } ctx.closePath(); ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = rgba("#ffffff", 0.35 * al); ctx.beginPath(); ctx.ellipse(cx2 - R2 * 0.32, cy2 - R2 * 0.55, R2 * 0.18, R2 * 0.08, -0.6, 0, TAU); ctx.fill();
        break;
      }
      case "lightning": {
        var st = Math.floor(s * 14), tx = F.hx, ty = F.hy - F.R;
        ctx.globalCompositeOperation = "lighter";
        if (rnd(st, 9) < 0.45) { ctx.fillStyle = rgba(col, 0.16 * al); ctx.fillRect(0, 0, W, H); }
        for (var bi = 0; bi < 2; bi++) {
          var x0 = tx + (rnd(st, bi + 1) - 0.5) * U * 0.9, n = 10, pts = [[x0, -H * 0.02]];
          for (i = 1; i <= n; i++) { q = i / n; pts.push([x0 + (tx - x0) * q + (i < n ? (rnd(st * 7 + i, bi + 3) - 0.5) * U * 0.22 : 0), -H * 0.02 + (ty + H * 0.02) * q]); }
          [[U * 0.05, 0.25], [U * 0.02, 0.8], [U * 0.007, 1]].forEach(function (L, li) {
            ctx.strokeStyle = li === 2 ? "rgba(255,255,255," + al + ")" : rgba(col, L[1] * al); ctx.lineWidth = Math.max(1, L[0]);
            ctx.beginPath(); pts.forEach(function (pp, j) { ctx[j ? "lineTo" : "moveTo"](pp[0], pp[1]); }); ctx.stroke();
          });
          var bpt = pts[4 + bi * 2]; ctx.strokeStyle = rgba(col, 0.7 * al); ctx.lineWidth = Math.max(1, U * 0.008);
          ctx.beginPath(); ctx.moveTo(bpt[0], bpt[1]); ctx.lineTo(bpt[0] + (rnd(st, bi + 11) - 0.5) * U * 0.5, bpt[1] + U * 0.2 * rnd(st, bi + 12)); ctx.stroke();
        }
        glowDot(ctx, tx, ty, U * 0.18, col, al * 0.9);
        for (i = 0; i < 10; i++) { var sa = rnd(st, i + 20) * TAU, sr = U * (0.05 + 0.15 * rnd(st, i + 30)); ctx.strokeStyle = rgba("#ffffff", al); ctx.lineWidth = Math.max(1, U * 0.004); ctx.beginPath(); ctx.moveTo(tx + Math.cos(sa) * sr * 0.5, ty + Math.sin(sa) * sr * 0.5); ctx.lineTo(tx + Math.cos(sa) * sr, ty + Math.sin(sa) * sr); ctx.stroke(); }
        break;
      }
      case "fireball": {
        // v99: the ball flies from the hand to the target's chest and bursts there (no target: on across the frame)
        var fL = T ? Math.max(U * 0.2, Math.hypot(T.x - F.hdx, T.y - F.hdy)) : 1e9, fux = T ? (T.x - F.hdx) / fL : d, fuy = T ? (T.y - F.hdy) / fL : 0, ftr = s * W * 0.42;
        if (T && ftr >= fL) {
          var fa = clamp((ftr - fL) / (W * 0.42) / 0.5, 0, 1), fbr = U * (0.1 + 0.35 * fa);
          ctx.globalCompositeOperation = "lighter"; glowDot(ctx, T.x, T.y, fbr * 1.4, col, al * (1 - fa * 0.8));
          for (i = 0; i < 14; i++) { var fq = rnd(i, 4) * TAU, fd = fbr * (0.6 + 0.6 * rnd(i, 5)); ctx.fillStyle = rgba(i % 2 ? "#ffd54f" : col, al * (1 - fa)); ctx.beginPath(); ctx.arc(T.x + Math.cos(fq) * fd, T.y + Math.sin(fq) * fd, U * 0.012 * (1 - fa * 0.5), 0, TAU); ctx.fill(); }
          break;
        }
        var fx = F.hdx + fux * ftr, fy = F.hdy + fuy * ftr + Math.sin(s * 3) * U * 0.02, fr = U * 0.07;
        for (i = 16; i >= 1; i--) {
          var tq = i / 16, tx2 = fx - fux * tq * U * 0.75 * Math.min(1, s * 3), ty2 = fy - fuy * tq * U * 0.75 * Math.min(1, s * 3) + Math.sin(s * 20 + i) * U * 0.02 * tq, tr = fr * (1 - tq * 0.8) * (0.9 + 0.2 * rnd(i, Math.floor(s * 20)));
          var gf = ctx.createRadialGradient(tx2, ty2, 0, tx2, ty2, tr * 1.6); gf.addColorStop(0, rgba(tq < 0.3 ? "#fff3c4" : col, 0.6 * al * (1 - tq))); gf.addColorStop(1, rgba("#ff1a00", 0));
          ctx.fillStyle = gf; ctx.beginPath(); ctx.arc(tx2, ty2, tr * 1.6, 0, TAU); ctx.fill();
        }
        ctx.globalCompositeOperation = "lighter"; glowDot(ctx, fx, fy, fr * 2.2, col, al);
        for (i = 0; i < 12; i++) { q = (s * 2 + rnd(i, 1)) % 1; ctx.fillStyle = rgba(i % 2 ? "#ffd54f" : col, al * (1 - q)); ctx.beginPath(); ctx.arc(fx - fux * q * U * 0.6, fy - fuy * q * U * 0.6 + (rnd(i, 2) - 0.5) * U * 0.2 * q - q * U * 0.05, U * 0.008, 0, TAU); ctx.fill(); }
        break;
      }
      case "ice": {
        var ic = clamp(lt / 0.2, 0, 1), ix = F.hdx, iy = F.hdy, iL = W * 1.2 * clamp((lt - 0.1) / 0.3, 0, 1);
        if (T) { // v99: frozen ray straight at the target: same drawing, turned about the hand and ending at the target
          var iT = Math.max(U * 0.2, Math.hypot(T.x - ix, T.y - iy)); iL = Math.min(iL, iT);
          ctx.translate(ix, iy); ctx.rotate(Math.atan2(T.y - iy, T.x - ix)); ix = 0; iy = 0; d = 1;
          if (iL >= iT) { ctx.globalCompositeOperation = "lighter"; glowDot(ctx, iT, 0, U * 0.14, col, al); ctx.globalCompositeOperation = "source-over"; }
        }
        ctx.globalCompositeOperation = "lighter";
        glowDot(ctx, ix, iy, U * 0.1 * ic, col, al);
        if (iL > 0) {
          ctx.strokeStyle = rgba(col, 0.35 * al); ctx.lineWidth = U * 0.07; ctx.beginPath();
          for (i = 0; i <= 40; i++) { q = i / 40; ctx.lineTo(ix + d * q * iL, iy + Math.sin(q * 30 - s * 18) * U * 0.012); } ctx.stroke();
          ctx.strokeStyle = rgba("#ffffff", 0.9 * al); ctx.lineWidth = U * 0.015; ctx.beginPath(); ctx.moveTo(ix, iy); ctx.lineTo(ix + d * iL, iy); ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
        for (i = 0; i < 9; i++) {
          var cpos = (0.12 + i * 0.1) * W * 1.1, grow = clamp((lt - 0.2 - i * 0.06) / 0.25, 0, 1); if (cpos > iL || grow <= 0) continue;
          var csz = U * (0.05 + 0.05 * rnd(i, 5)) * grow, cx3 = ix + d * cpos, cy3 = iy + (rnd(i, 6) - 0.5) * U * 0.06;
          for (var cs2 = 0; cs2 < 3; cs2++) {
            var ca = -PI / 2 + (cs2 - 1) * 0.6 + (rnd(i, 7) - 0.5) * 0.4, cl = csz * (cs2 === 1 ? 1.4 : 0.9);
            ctx.fillStyle = rgba(cs2 === 1 ? "#e0f7fa" : col, 0.85 * al); ctx.strokeStyle = rgba("#ffffff", al); ctx.lineWidth = Math.max(1, U * 0.003);
            ctx.beginPath(); ctx.moveTo(cx3, cy3); ctx.lineTo(cx3 + Math.cos(ca - 0.25) * cl * 0.45, cy3 + Math.sin(ca - 0.25) * cl * 0.45); ctx.lineTo(cx3 + Math.cos(ca) * cl, cy3 + Math.sin(ca) * cl); ctx.lineTo(cx3 + Math.cos(ca + 0.25) * cl * 0.45, cy3 + Math.sin(ca + 0.25) * cl * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
          }
        }
        for (i = 0; i < 20; i++) { q = (s * 0.8 + rnd(i, 1)) % 1; x = ix + d * rnd(i, 2) * iL; y = iy - U * 0.15 + q * U * 0.35; ctx.fillStyle = rgba("#ffffff", 0.8 * al * Math.sin(q * PI)); ctx.beginPath(); ctx.arc(x, y, U * 0.006, 0, TAU); ctx.fill(); }
        break;
      }
      case "shock": {
        var sx2 = F.cx, sy2 = F.fy;
        for (i = 0; i < 3; i++) {
          q = (s - i * 0.18) / 0.8; if (q <= 0 || q >= 1) continue;
          var rr = U * (0.15 + 1.4 * Math.sqrt(q));
          ctx.strokeStyle = rgba(col, al * (1 - q) * 0.95); ctx.lineWidth = Math.max(1, U * 0.035 * (1 - q));
          ctx.beginPath(); ctx.ellipse(sx2, sy2, rr, rr * 0.22, 0, 0, TAU); ctx.stroke();
          ctx.strokeStyle = rgba("#ffffff", al * (1 - q) * 0.5); ctx.lineWidth = Math.max(1, U * 0.01 * (1 - q)); ctx.beginPath(); ctx.ellipse(sx2, sy2 - U * 0.01, rr * 0.97, rr * 0.2, 0, 0, TAU); ctx.stroke();
        }
        var dq = clamp(s / 0.9, 0, 1);
        for (i = -4; i <= 4; i++) puff(ctx, sx2 + i * U * 0.12 * (0.5 + dq), sy2 - U * 0.02 - dq * U * 0.03 * Math.abs(i), U * 0.05 * (0.6 + dq), "#e8e2d6", null, al * 0.7 * (1 - dq));
        if (s < 0.12) { ctx.fillStyle = rgba(col, 0.3 * al * (1 - s / 0.12)); ctx.fillRect(0, 0, W, H); }
        break;
      }
      case "trail": {
        var tcx = F.bx, tcy = F.by;
        for (i = 0; i < 3; i++) { ctx.fillStyle = rgba(col, al * (0.22 - i * 0.06)); ctx.beginPath(); ctx.ellipse(tcx - d * U * (0.18 + i * 0.16), tcy, U * 0.13, U * 0.45, -d * 0.06, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = rgba(col, 0.8 * al);
        for (i = 0; i < 14; i++) {
          q = (s * 3 + rnd(i, 1)) % 1; var ly = tcy + (rnd(i, 2) - 0.5) * U * 0.9, lx = tcx - d * U * (0.2 + q * 0.6), ll = U * (0.25 + 0.35 * rnd(i, 3)) * (1 - q * 0.5);
          ctx.lineWidth = Math.max(1, U * 0.008 * (1 - q)); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - d * ll, ly); ctx.stroke();
        }
        break;
      }
      case "poof": {
        var pq = clamp(s / 0.9, 0, 1), pcx = F.bx, pcy = F.by;
        if (pq >= 1) break;
        if (pq < 0.2) { ctx.globalCompositeOperation = "lighter"; glowDot(ctx, pcx, pcy, U * 0.6 * (0.4 + pq * 3), col, al * (1 - pq / 0.2)); ctx.globalCompositeOperation = "source-over"; }
        ctx.strokeStyle = rgba("#ffffff", al * (1 - pq)); ctx.lineWidth = Math.max(1, U * 0.02 * (1 - pq)); ctx.beginPath(); ctx.ellipse(pcx, pcy, U * 0.7 * pq, U * 0.7 * pq, 0, 0, TAU); ctx.stroke();
        for (i = 0; i < 12; i++) { var pa2 = i / 12 * TAU + rnd(i, 1) * 0.4, pr = U * (0.1 + 0.45 * Math.sqrt(pq)) * (0.7 + 0.5 * rnd(i, 2)); puff(ctx, pcx + Math.cos(pa2) * pr, pcy + Math.sin(pa2) * pr * 0.9, U * 0.07 * (0.5 + pq), shade(col, 1.25), rgba("#8e7f99", 0.6), al * (1 - pq)); }
        for (i = 0; i < 10; i++) { var sa2 = rnd(i, 5) * TAU, sd = U * (0.2 + 0.6 * pq) * (0.6 + 0.6 * rnd(i, 6)); ctx.fillStyle = rgba(i % 2 ? "#ffffff" : col, al * (1 - pq)); star(ctx, pcx + Math.cos(sa2) * sd, pcy + Math.sin(sa2) * sd, U * 0.03 * (1 - pq * 0.5), 4, 0.35, pq * 3); ctx.fill(); }
        break;
      }
      case "smoke": {
        var sq = clamp(lt / dur, 0, 1);
        for (i = 0; i < 9; i++) {
          var dl = i * 0.06, qq = clamp((sq - dl) / (1 - dl), 0, 1); if (qq <= 0) continue;
          var sxs = F.cx + (rnd(i, 1) - 0.5) * U * 0.6 * (0.4 + qq), sys = F.fy - U * 0.08 - qq * U * (0.2 + 0.5 * rnd(i, 2));
          puff(ctx, sxs, sys, U * (0.06 + 0.1 * qq) * (0.7 + 0.5 * rnd(i, 3)), col, rgba("#9e9e9e", 0.7), al * (1 - qq * qq) * 0.95);
        }
        break;
      }
      case "dizzy": {
        var dcx = F.hx, dcy = F.hy - F.R * 1.45, drx = F.R * 1.7, dry = F.R * 0.45, list = [];
        for (i = 0; i < 5; i++) { var da = s * 4 + i * TAU / 5; list.push([Math.sin(da), dcx + Math.cos(da) * drx, dcy + Math.sin(da) * dry]); }
        ctx.strokeStyle = rgba("#ffffff", 0.35 * al); ctx.lineWidth = Math.max(1, U * 0.004); ctx.beginPath(); ctx.ellipse(dcx, dcy, drx, dry, 0, 0, TAU); ctx.stroke();
        list.sort(function (p1, p2) { return p1[0] - p2[0]; }).forEach(function (e) {
          var sz = F.R * (0.45 + 0.18 * e[0]); ctx.globalAlpha = al * (0.65 + 0.35 * e[0]);
          ctx.fillStyle = col; ctx.strokeStyle = "#8d6e00"; ctx.lineWidth = Math.max(1, sz * 0.16); star(ctx, e[1], e[2], sz, 5, 0.45, s * 3); ctx.fill(); ctx.stroke();
        });
        ctx.globalAlpha = 1;
        break;
      }
      case "impact": {
        var txt = p.txt || "POW!", iq = clamp(lt / 0.16, 0, 1), sc2 = easeOutBack(iq) * (1 + 0.03 * Math.sin(lt * 40)), icx = F.chx + d * U * 0.32, icy = F.chy - U * 0.12, IR = U * 0.3 * sc2;
        if (IR <= 1) break;
        ctx.translate(icx, icy); ctx.rotate(-0.12 * d);
        ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#111"; ctx.lineWidth = Math.max(1, U * 0.012);
        ctx.beginPath(); for (i = 0; i < 28; i++) { var aa = i / 28 * TAU, ir = i % 2 ? IR * (0.72 + 0.08 * rnd(i, 1)) : IR * (1.05 + 0.25 * rnd(i, 2)); ctx.lineTo(Math.cos(aa) * ir * 1.25, Math.sin(aa) * ir); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); for (i = 0; i < 24; i++) { var ab = i / 24 * TAU, ir2 = i % 2 ? IR * 0.6 : IR * (0.85 + 0.12 * rnd(i, 3)); ctx.lineTo(Math.cos(ab) * ir2 * 1.2, Math.sin(ab) * ir2 * 0.95); } ctx.closePath(); ctx.fill();
        var fz = IR * 0.62; ctx.font = "italic 900 " + Math.round(fz) + "px Impact, 'Arial Black', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        while (ctx.measureText(txt).width > IR * 2.1 && fz > 6) { fz -= 2; ctx.font = "italic 900 " + Math.round(fz) + "px Impact, 'Arial Black', system-ui, sans-serif"; }
        ctx.lineWidth = Math.max(2, fz * 0.16); ctx.strokeStyle = "#111"; ctx.strokeText(txt, 0, fz * 0.04); ctx.fillStyle = "#e53935"; ctx.fillText(txt, 0, fz * 0.04);
        break;
      }
      case "sweat": {
        var sxh = F.hx + d * F.R * 0.9, syh = F.hy - F.R * 0.4;
        ctx.fillStyle = rgba(col, al); ctx.strokeStyle = rgba("#ffffff", 0.9 * al); ctx.lineWidth = Math.max(1, F.R * 0.06);
        var big = F.R * 0.6 * (1 + 0.05 * Math.sin(s * 6));
        ctx.beginPath(); ctx.moveTo(sxh, syh - big * 1.6); ctx.quadraticCurveTo(sxh + big, syh, sxh, syh + big); ctx.quadraticCurveTo(sxh - big, syh, sxh, syh - big * 1.6); ctx.fill(); ctx.stroke();
        for (i = 0; i < 4; i++) {
          q = (s * 1.4 + i * 0.25) % 1; var side = i % 2 ? 1 : -1, dx = side * F.R * (0.9 + q * 1.8), dy = -F.R * (0.8 + 1.4 * q) + q * q * F.R * 3.2, dr = F.R * 0.3 * (1 - q * 0.4);
          var px2 = F.hx + dx, py2 = F.hy + dy; ctx.fillStyle = rgba(col, al * (1 - q));
          ctx.beginPath(); ctx.moveTo(px2 - side * dr * 1.4, py2 - dr * 1.4); ctx.quadraticCurveTo(px2 + dr, py2 - dr * 0.2, px2, py2 + dr); ctx.quadraticCurveTo(px2 - dr * 1.1, py2, px2 - side * dr * 1.4, py2 - dr * 1.4); ctx.fill();
        }
        break;
      }
      case "anger": {
        var acx = F.hx + d * F.R * 0.75, acy = F.hy - F.R * 0.85, ap = 1 + 0.18 * Math.abs(Math.sin(s * 7)), aS = F.R * 0.75 * ap;
        ctx.strokeStyle = rgba(col, al); ctx.lineWidth = Math.max(1.5, F.R * 0.2);
        for (i = 0; i < 4; i++) {
          var rot = i * PI / 2 + PI / 4; ctx.save(); ctx.translate(acx, acy); ctx.rotate(rot);
          ctx.beginPath(); ctx.moveTo(aS * 0.25, -aS * 0.55); ctx.quadraticCurveTo(aS * 0.3, -aS * 0.25, aS * 0.7, -aS * 0.2); ctx.stroke(); ctx.restore();
        }
        break;
      }
      case "heart": {
        for (i = 0; i < 6; i++) {
          q = ((s * 0.7 + i / 6) % 1); var hx3 = F.hx + (rnd(i, 1) - 0.5) * F.R * 3 + Math.sin(s * 3 + i) * F.R * 0.4, hy3 = F.hy - F.R * 1.1 - q * U * 0.35, hs2 = F.R * (0.45 + 0.25 * rnd(i, 2)) * (q < 0.15 ? easeOutBack(q / 0.15) : 1);
          ctx.globalAlpha = al * (1 - q * q); ctx.fillStyle = i % 3 === 2 ? shade(col, 1.35) : col; ctx.strokeStyle = shade(col, 0.6); ctx.lineWidth = Math.max(1, hs2 * 0.12);
          if (hs2 > 0.5) { heart(ctx, hx3, hy3, hs2); ctx.fill(); ctx.stroke(); }
        }
        ctx.globalAlpha = 1;
        break;
      }
      case "sparkle": {
        ctx.globalCompositeOperation = "lighter";
        for (i = 0; i < 22; i++) {
          var tw = Math.sin(s * (3 + rnd(i, 1) * 4) + i * 2); if (tw <= 0) continue;
          var sa3 = rnd(i, 2) * TAU, srr = 0.5 + 0.5 * rnd(i, 3), spx = F.bx + Math.cos(sa3) * U * 0.32 * srr, spy = F.by + Math.sin(sa3) * U * 0.55 * srr, ss = U * 0.045 * tw * (0.6 + rnd(i, 4));
          glowDot(ctx, spx, spy, ss * 2.2, col, al * tw * 0.6);
          ctx.fillStyle = rgba("#ffffff", al * tw); star(ctx, spx, spy, ss, 4, 0.22, 0); ctx.fill();
        }
        break;
      }
      case "crack": {
        var gq = clamp(s / 0.35, 0, 1), ccx = F.cx, ccy = F.fy;
        ctx.strokeStyle = rgba(col, al); ctx.lineWidth = Math.max(1.5, U * 0.012);
        for (i = 0; i < 8; i++) {
          var ca2 = (i / 8) * TAU + rnd(i, 1) * 0.5, segs = 6, Lc = U * (0.35 + 0.35 * rnd(i, 2)) * gq, cpx = ccx, cpy = ccy;
          ctx.beginPath(); ctx.moveTo(cpx, cpy);
          for (var j = 1; j <= segs; j++) { var qa = j / segs, jit = (rnd(i * 9 + j, 3) - 0.5) * 0.7; cpx = ccx + Math.cos(ca2 + jit) * Lc * qa; cpy = ccy + Math.sin(ca2 + jit) * Lc * qa * 0.25; ctx.lineTo(cpx, cpy); }
          ctx.stroke();
          ctx.strokeStyle = rgba("#ffffff", 0.25 * al); ctx.lineWidth = Math.max(1, U * 0.004); ctx.stroke(); ctx.strokeStyle = rgba(col, al); ctx.lineWidth = Math.max(1.5, U * 0.012);
        }
        for (i = 0; i < 10; i++) {
          var rt = s - 0.05; if (rt < 0) break; var rv = U * (0.9 + 0.8 * rnd(i, 4)), ra = -PI / 2 + (rnd(i, 5) - 0.5) * 1.8, rx2 = ccx + Math.cos(ra) * rv * rt * 0.6, ry2 = ccy + Math.sin(ra) * rv * rt + U * 3 * rt * rt;
          if (ry2 > ccy + U * 0.02) continue;
          ctx.fillStyle = rgba(i % 2 ? "#795548" : "#8d6e63", al); ctx.save(); ctx.translate(rx2, ry2); ctx.rotate(rt * 8 + i); ctx.fillRect(-U * 0.015, -U * 0.012, U * 0.03, U * 0.024); ctx.restore();
        }
        if (s < 0.6) for (i = -3; i <= 3; i++) puff(ctx, ccx + i * U * 0.1 * (1 + s), ccy - U * 0.03, U * 0.05 * (1 + s), "#d7ccc8", null, al * 0.6 * (1 - s / 0.6));
        break;
      }
      case "portal": {
        var op2 = clamp(Math.min(lt / 0.45, (dur - lt) / 0.45), 0, 1), oe = op2 * op2 * (3 - 2 * op2), pcx2 = F.bx - d * U * 0.42, pcy2 = F.by, prx = U * 0.24 * oe, pry = U * 0.52 * Math.min(1, oe * 1.4);
        if (prx < 1) break;
        var gp = ctx.createRadialGradient(pcx2, pcy2, 0, pcx2, pcy2, pry);
        gp.addColorStop(0, "rgba(10,0,30," + (0.9 * env) + ")"); gp.addColorStop(0.7, rgba(shade(col, 0.4), 0.85 * env)); gp.addColorStop(1, rgba(col, 0.9 * env));
        ctx.save(); ctx.translate(pcx2, pcy2); ctx.scale(prx / pry, 1);
        ctx.fillStyle = gp; ctx.beginPath(); ctx.arc(0, 0, pry, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = "lighter";
        for (i = 0; i < 6; i++) { ctx.strokeStyle = rgba(i % 2 ? "#ffffff" : col, 0.5 * env); ctx.lineWidth = Math.max(1, U * 0.01); ctx.beginPath(); for (var sp3 = 0; sp3 <= 30; sp3++) { var su = sp3 / 30, sa4 = s * 4 + i * TAU / 6 + su * 3.5, sr2 = pry * (0.15 + 0.85 * su); ctx.lineTo(Math.cos(sa4) * sr2, Math.sin(sa4) * sr2); } ctx.stroke(); }
        ctx.lineWidth = Math.max(2, U * 0.03); ctx.strokeStyle = rgba(col, env); ctx.beginPath(); ctx.arc(0, 0, pry, 0, TAU); ctx.stroke();
        ctx.lineWidth = Math.max(1, U * 0.01); ctx.strokeStyle = rgba("#ffffff", 0.8 * env); ctx.stroke();
        ctx.restore();
        for (i = 0; i < 16; i++) { q = (s * 0.9 + rnd(i, 1)) % 1; var pa3 = rnd(i, 2) * TAU, pd = (1.6 - q * 1.4); ctx.fillStyle = rgba(col, env * q); ctx.beginPath(); ctx.arc(pcx2 + Math.cos(pa3) * prx * pd, pcy2 + Math.sin(pa3) * pry * pd, U * 0.008, 0, TAU); ctx.fill(); }
        break;
      }
      case "magic": {
        ctx.globalCompositeOperation = "lighter";
        var N = 36;
        for (i = 0; i < N; i++) {
          var mq = ((s * 0.45 + i / N) % 1), ma = s * 4 + i / N * TAU * 3, mx = F.bx + Math.cos(ma) * U * 0.32 * (1 - mq * 0.3), my = F.fy - mq * U * 1.1, front = Math.sin(ma);
          var ms = U * 0.016 * (0.7 + 0.6 * rnd(i, 1)) * (0.6 + 0.4 * front);
          glowDot(ctx, mx, my, ms * 3, col, al * (0.35 + 0.35 * front) * Math.sin(mq * PI));
          ctx.fillStyle = rgba("#ffffff", al * Math.sin(mq * PI) * (0.5 + 0.5 * front)); star(ctx, mx, my, ms * 1.6, 4, 0.3, ma); ctx.fill();
        }
        break;
      }
      case "confetti": {
        var ccx2 = F.hx, ccy2 = F.hy - F.R * 0.6, kd = 1.6, gG = U * 0.9;
        for (i = 0; i < 60; i++) {
          var va = -PI / 2 + (rnd(i, 1) - 0.5) * 2.2, vv = U * (1.2 + 1.6 * rnd(i, 2)), vx = Math.cos(va) * vv, vy = Math.sin(va) * vv, e1 = (1 - Math.exp(-kd * s)) / kd;
          var cxp = ccx2 + vx * e1 + Math.sin(s * 5 + i) * U * 0.03, cyp = ccy2 + (vy - gG / kd) * e1 + gG * s / kd;
          ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(s * (3 + rnd(i, 3) * 5) + i); ctx.scale(1, Math.abs(Math.cos(s * 6 + i)) + 0.15);
          ctx.fillStyle = col === "multi" ? CONF[i % CONF.length] : (i % 3 ? col : shade(col, 1.4)); ctx.globalAlpha = al;
          ctx.fillRect(-U * 0.012, -U * 0.007, U * 0.024, U * 0.014); ctx.restore();
        }
        if (s < 0.15) { ctx.globalCompositeOperation = "lighter"; glowDot(ctx, ccx2, ccy2, U * 0.2, "#ffffff", al * (1 - s / 0.15)); }
        break;
      }
    }
    ctx.restore();
  }
  // the impact text fades by the envelope: draw it again into a faded layer is costly, so scale alpha up front
  var baseDraw = draw;
  draw = function (ctx, W, H, ob, t, k, p) {
    ctx.save();
    try {
      var id = idOf(ob.type);
      if (id === "impact") { var a0 = +ob.a || 0, dur = Math.max(0.1, (ob.b > 1e8 ? a0 + 0.9 : +ob.b) - a0), lt = ob.b > 1e8 ? t % 0.9 : t - a0; ctx.globalAlpha *= clamp((dur - lt) / 0.2, 0, 1) * clamp(k ? k.o : 1, 0, 1) * Math.min(1, p.int == null ? 1 : +p.int); }
      baseDraw(ctx, W, H, ob, t, k, p);
    } finally { ctx.restore(); }
  };

  /* ================= adding presets ================= */
  function H() { return window.HS; }
  function toast(m) { try { H().toast(m); } catch (e) {} }
  function uidOf(c) { if (!c.uid) c.uid = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return c.uid; }
  function selChar() { var L = window.HSlayers && window.HSlayers.sel && window.HSlayers.sel(); return L && L.kind === "char" ? L.ref : null; }
  function peopleChar() { try { var st = window.HSpeople && window.HSpeople.st(); if (st && st[2] >= 0) return (window.chars || [])[st[2]] || null; } catch (e) {} return null; }
  function add(id, opt) {
    opt = opt || {}; var h = H(), pre = BY[id]; if (!h || !pre) return null;
    if (!h.S.kind) { toast("Add a video or a blank scene first"); return null; }
    try { h.editStart(); } catch (e) {}
    var t = +(+h.S.time).toFixed(2), c = opt.ch || null;
    var ob = { type: "pro_hx_" + id, a: t, b: +(t + pre[4]).toFixed(2), x: 50, y: pre[3] === "feet" ? 92 : pre[3] === "head" || pre[3] === "eyes" ? 35 : 55, s: 100, layer: pre[5], pa: { col: pre[2], size: 1, spd: 1, int: 1, amt: 50, dir: "auto" } };
    if (id === "impact") ob.pa.txt = opt.txt || "POW!";
    if (c) { ob.pa.fol = uidOf(c); ob.x = Math.round((+c.x || 0.5) * 100); ob.y = Math.round((c.y != null ? +c.y : 0.95) * 100); if (t < c.a || t > c.b) toast("Tip: the character isn't on screen at the playhead"); }
    if (window.HSobjects && window.HSobjects.insert) window.HSobjects.insert(ob, window.objs.length); else window.objs.push(ob);
    try { if (window.HSlayers) { window.HSlayers.draw(); if (opt.select !== false) window.HSlayers.select("obj", ob, true); } } catch (e) {}
    try { if (window.HS3D && window.HS3D.mod && window.HS3D.mod()) window.HS3D.mod().invalidate(); } catch (e) {}
    try { h.drawNow(); } catch (e) {}
    try { document.dispatchEvent(new Event("change")); } catch (e) {}
    toast((id === "impact" ? ob.pa.txt : pre[1]) + " added at " + t.toFixed(1) + "s" + (c ? " on " + (c.name || "character") : ""));
    if (api.onAdd) try { api.onAdd(ob); } catch (e) {}
    return ob;
  }
  function buttons() {
    return PRE.map(function (p) {
      if (p[0] === "impact") return ["POW!", "BAM!", "BOOM!"].map(function (tx) { return '<button class="x-btn x-btn--small" type="button" data-hxa="impact" data-hxt="' + tx + '">💥 ' + tx + "</button>"; }).join("");
      return '<button class="x-btn x-btn--small" type="button" data-hxa="' + p[0] + '">' + p[1] + "</button>";
    }).join("");
  }
  // click on any preset button: the People tab adds to the character being edited, the timeline box to the selected one
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-hxa]"); if (!b) return;
    var c = null;
    if (b.closest("#pact")) c = peopleChar() || selChar();
    else c = selChar();
    add(b.dataset.hxa, { txt: b.dataset.hxt, ch: c });
  });
  function mountUI() {
    var pact = document.getElementById("pact");
    if (pact && !document.getElementById("phxfx")) pact.insertAdjacentHTML("beforeend", '<div id="phxfx"><p class="x-pill">Hero VFX · at playhead</p><p class="x-note" style="margin:4px 0">Added to the character you are editing (follows them), in front of the video. Change colour, size and timing in Pro → Layer.</p><div class="x-row" style="flex-wrap:wrap;margin-top:6px">' + buttons() + "</div></div>");
    var qa = document.getElementById("ceqa");
    if (qa && !document.getElementById("cehxfx")) qa.insertAdjacentHTML("beforeend", '<div id="cehxfx"><p class="x-note">Hero VFX on this character</p><div class="x-chips">' + buttons() + "</div></div>");
  }
  mountUI();
  setTimeout(mountUI, 1500);

  var api = {
    t: 0, PRE: PRE, NAMES: NAMES, TXT: TXT, EMBLEMS: EMBLEMS, DEFS: DEFS,
    look2d: look2d, emblem: emblem, cape2d: cape2d, mask2d: mask2d, flow2d: flow2d,
    isHx: isHx, idOf: idOf, aim: aimAt, col: function (type) { var p = BY[idOf(type)]; return p ? p[2] : null; }, draw: function () { return draw.apply(null, arguments); },
    add: add, buttons: buttons, onAdd: null, rgba: rgba, shade: shade, figure: figure
  };
  window.MMHERO = api;
})();
