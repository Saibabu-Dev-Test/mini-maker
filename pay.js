/* Mini Maker - Free vs Pro (v111; first paid version v49)
   ONE plan: Mini Maker Pro, ₹99 for 30 days. Basic features stay free; Pro options stay visible with a 🔒 and open
   this pay sheet (paywall.js holds the one list of locked options and calls MMPay.need("pro", cb)).
   3D Studio is free to use and render; DOWNLOADING a rendered 3D Studio video costs ₹99 per video for non-Pro users
   (MMPay.needVideo(videoId, cb)). The same video id downloads again for free (the unlock is a code signed for the
   buyer's Gmail + that video id, kept on the phone); Pro members download every video free.
   v111 prices (owner, 2026-12-14): Pro ₹99 / 30 days, one 3D Studio video download ₹99.
   v114 (owner-approved, 2026-12-16): a vertical 9:16 Reels / Shorts video download: the first 5 are free per user (counted
   per Gmail AND per device on this phone; the same video id again never uses a count), then ₹10 per video id (item
   reel:<VIDEO ID>, same codes / pay flow); Pro downloads free. The ₹99 prices above are unchanged.
   No server: the buyer signs in with Google, pays the exact amount by UPI and sends the UPI transaction ID (UTR) to the
   owner. The owner checks the UTR in his bank app and makes an unlock code in the Owner panel. A code is an ECDSA
   P-256 signature (owner's private key, kept only on the owner's phone, never in this repo) over
     MM2|<buyer gmail, lower case>|<item: pro | vid:<VIDEO ID> | reel:<VIDEO ID>>|<expiry ms, 0 = never>|<up to 3 device ids>
   so nobody can make a fake code, and a code only works for that Gmail (signed in), on those devices, until the expiry.
   Owner gets everything free: Google sign-in with OWNER_EMAIL, or the owner key imported on his phone.
   TEST MODE: while UPI_ID is empty, the pay sheet shows "Test mode: unlock free" so everything can be tested. */
(function () {
  var CFG = {
    FREE_ALL: true,                          // v127.6 (owner, 2027-01-02): Mini Maker is fully free. Every option, 4K, no mark, every download. No pay sheet. false = old Free vs Pro rules.
    UPI_ID: "",                              // <- owner gives this after testing is final (e.g. name@okaxis). Empty = test mode.
    UPI_NAME: "Mini Maker",
    OWNER_EMAIL: "saibabu8870@gmail.com",
    GOOGLE_CLIENT_ID: "",                    // <- Google Cloud OAuth Web client ID, JS origin https://saibabu-dev-test.github.io
    OWNER_WHATSAPP: "",                      // optional, e.g. 919876543210: payment requests open WhatsApp to this number
    SITE: "https://saibabu-dev-test.github.io/mini-maker/",
    PUB: { kty: "EC", crv: "P-256", x: "Fn1x1YPsr9tFn2UxbDUF-pAZILR1kEYmOIkCSb5SGCM", y: "qo6-vbuz1O05eEFN5k-WlH45nTAsHR5GIO7rB8ywtDY" },
    ITEMS: {
      pro: { name: "Mini Maker Pro · 1 month", price: 99, days: 30 },
      video: { name: "Download this 3D Studio video", price: 99 },
      reel: { name: "Download this Reels / Shorts video", price: 10, free: 5 } // v114 (owner, 2026-12-16): 9:16 vertical, 5 free per user, then ₹10 a video
    },
    MAX_DEVICES: 3
  };
  var DAY = 864e5, LS = window.localStorage, enc = new TextEncoder(), dec = new TextDecoder(), subtle = window.crypto && window.crypto.subtle;
  function get(k, d) { try { var v = LS.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function b64u(buf) { var s = "", b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var r = atob(s), b = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return b; }
  function rid(n) { var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint8Array(n), s = ""; crypto.getRandomValues(b); for (var i = 0; i < n; i++) s += a[b[i] % a.length]; return s; }
  function dev() { var d = get("mm-dev", ""); if (!/^[A-Z0-9]{8}$/.test(d)) { d = rid(8); put("mm-dev", d); } return d; }
  function test() { return !CFG.UPI_ID; }
  function KEY() { return test() ? "mm-unlock2-test" : "mm-unlock2"; }
  function lc(s) { return String(s || "").trim().toLowerCase(); }
  // UTR (UPI transaction ID / RRN): 12 digits, and not an obviously made-up number (all the same digit, 123456789012,
  // 987654321098, 121212121212, 123123123123 …). A real UTR is still checked by the owner in his bank app.
  function utrWhy(u) {
    u = String(u || "").trim();
    if (!/^\d{12}$/.test(u)) return "Enter the 12-digit UPI transaction ID (UTR)";
    var up = true, dn = true, i, k;
    for (i = 1; i < 12; i++) { if ((+u[i]) !== (+u[i - 1] + 1) % 10) up = false; if ((+u[i]) !== (+u[i - 1] + 9) % 10) dn = false; }
    var rep = false; for (k = 1; k <= 4 && !rep; k++) { rep = true; for (i = k; i < 12; i++) if (u[i] !== u[i - k]) { rep = false; break; } }
    if (up || dn || rep || /^0+/.test(u) && u.replace(/^0+/, "").length < 6) return "That UTR doesn't look real. Copy the 12-digit UTR / UPI transaction ID from your UPI app's payment details";
    return "";
  }
  function priceOf(item) { return item === "pro" ? CFG.ITEMS.pro.price : /^vid:/.test(item || "") ? CFG.ITEMS.video.price : /^reel:/.test(item || "") ? CFG.ITEMS.reel.price : 0; }
  function isMail(s) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s); }
  // a clock that does not go back: the newest time this phone has seen (setting the phone's date back keeps Pro ended)
  var tOff = 0;
  function now() { var t = Date.now() + tOff, hw = +get("mm-clock", 0) || 0; if (t > hw) { put("mm-clock", t); return t; } return hw; }
  function fmtDate(ms) { try { return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return new Date(ms).toISOString().slice(0, 10); } }
  function isoDay(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function inApp() { return /MiniMakerApp\/|; wv\)/.test(navigator.userAgent || "") || !!window.MMBgNative || !!window.__mmAndroid; }

  /* ---------- codes ---------- */
  function msg(email, item, exp, devs) { return "MM2|" + lc(email) + "|" + item + "|" + (+exp || 0) + "|" + devs.slice().sort().join(","); }
  function parse(code) {
    code = String(code || "").trim().replace(/\s+/g, "");
    var p = code.split("."); if (p.length !== 3 || p[0] !== "MM2") return null;
    try {
      var m = dec.decode(unb64u(p[1])), sig = unb64u(p[2]), f = m.split("|");
      if (f.length !== 5 || f[0] !== "MM2" || sig.length !== 64) return null;
      return { m: m, sig: sig, email: f[1], item: f[2], exp: +f[3] || 0, devs: f[4] ? f[4].split(",") : [], code: code };
    } catch (e) { return null; }
  }
  var pubKey = null;
  function pub() { return pubKey || (pubKey = subtle.importKey("jwk", CFG.PUB, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])); }
  // what a code says, or why it does not work here: { ok, why, exp, item, email, devs }
  function check(code, want) {
    var c = parse(code);
    if (!c) return Promise.resolve({ ok: false, why: "This isn't a Mini Maker unlock code" });
    if (!subtle) return Promise.resolve({ ok: false, why: "This browser can't check codes" });
    return pub().then(function (k) { return subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, c.sig, enc.encode(c.m)); }).catch(function () { return false; }).then(function (ok) {
      var r = { ok: false, item: c.item, exp: c.exp, email: c.email, devs: c.devs, code: c.code };
      if (!ok) { r.why = "This code isn't signed by the Mini Maker owner"; return r; }
      if (want && c.item !== want) { r.why = "This code is for something else (" + c.item + ")"; return r; }
      var me = buyer(); if (!me || lc(me.email) !== c.email) { r.why = "This code is for " + c.email + ". Sign in with that Google account first"; return r; }
      if (c.devs.indexOf(dev()) < 0) { r.why = "This code is not for this phone (device " + dev() + "). Send a new request from this phone"; return r; }
      if (c.exp && c.exp <= now()) { r.why = "This code ended on " + fmtDate(c.exp); return r; }
      r.ok = true; return r;
    });
  }
  function ownerPriv() {
    var t = get("mm-owner-key", ""); if (!t || t.indexOf("MMOWNER1.") !== 0) return Promise.resolve(null);
    var jwk; try { jwk = JSON.parse(dec.decode(unb64u(t.slice(9)))); } catch (e) { return Promise.resolve(null); }
    return subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]).catch(function () { return null; });
  }
  function sign(email, item, exp, devs) {
    return ownerPriv().then(function (k) {
      if (!k) throw new Error("Owner key not imported on this phone");
      var m = msg(email, item, exp, devs);
      return subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc.encode(m)).then(function (s) { return "MM2." + b64u(enc.encode(m)) + "." + b64u(s); });
    });
  }

  /* ---------- Google sign-in (buyer + owner) ---------- */
  function buyer() { var b = get("mm-buyer", null); return b && b.email ? b : null; }
  function jwtClaims(tok) {
    try {
      var p = String(tok || "").trim().split("."); if (p.length !== 3) return Promise.resolve(null);
      var h = JSON.parse(dec.decode(unb64u(p[0]))), c = JSON.parse(dec.decode(unb64u(p[1])));
      if (!CFG.GOOGLE_CLIENT_ID || c.aud !== CFG.GOOGLE_CLIENT_ID) return Promise.resolve(null);
      if (c.iss !== "accounts.google.com" && c.iss !== "https://accounts.google.com") return Promise.resolve(null);
      if (!c.email || !c.email_verified || c.exp * 1000 < Date.now()) return Promise.resolve(null);
      return fetch("https://www.googleapis.com/oauth2/v3/certs").then(function (r) { return r.json(); }).then(function (j) {
        var k = (j.keys || []).filter(function (x) { return x.kid === h.kid; })[0]; if (!k) return null;
        return subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]).then(function (key) {
          return subtle.verify("RSASSA-PKCS1-v1_5", key, unb64u(p[2]), enc.encode(p[0] + "." + p[1]));
        }).then(function (ok) { return ok ? c : null; });
      }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function signedIn(c, tok) {
    put("mm-buyer", { email: lc(c.email), name: c.name || "", at: Date.now() });
    if (lc(c.email) === lc(CFG.OWNER_EMAIL)) { put("mm-owner-jwt", tok); owner = true; ownerHow = CFG.OWNER_EMAIL; }
    return reverify().then(function () { fire(); note("Signed in as " + lc(c.email)); render(); });
  }
  function useToken(tok) {
    return jwtClaims(tok).then(function (c) { if (!c) { note("That sign-in didn't work. Sign in again (a sign-in code works for 1 hour)."); return false; } return signedIn(c, tok).then(function () { return true; }); });
  }
  function signOut() { LS.removeItem("mm-buyer"); LS.removeItem("mm-owner-jwt"); if (ownerHow === CFG.OWNER_EMAIL) { owner = false; ownerHow = ""; } return reverify().then(function () { fire(); render(); }); }
  var gisP = null;
  function gis() {
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve(google.accounts.id);
    return gisP || (gisP = new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
      s.onload = function () { ok(google.accounts.id); }; s.onerror = function () { gisP = null; no(new Error("Couldn't load Google sign-in")); }; document.head.appendChild(s);
    }));
  }
  // draws the Google button into el (web browser / PWA); in the Android app shows how to sign in through Chrome
  function signInUI(el, onTok) {
    if (!el) return;
    if (!CFG.GOOGLE_CLIENT_ID) { el.innerHTML = '<span style="font-size:13px;color:#8a5a00">Sign-in not set up yet' + (test() ? " (test mode: you can keep testing)" : "") + "</span>"; return; }
    if (inApp()) {
      el.innerHTML = '<div style="font-size:13px;color:#333">Google does not allow sign-in inside apps. Sign in once in Chrome, then paste the sign-in code here.</div>' +
        row(B("mmgext", "Sign in with Google in Chrome", true) + B("mmgcopy", "Copy link")) + row(inp("mmgtok", "Paste the sign-in code") + B("mmgtokok", "Use"));
      var link = CFG.SITE + "signin.html";
      el.querySelector("#mmgext").onclick = function () { location.href = "googlechrome://navigate?url=" + encodeURIComponent(link); };
      el.querySelector("#mmgcopy").onclick = function () { copy(link, "Link copied · open it in Chrome"); };
      el.querySelector("#mmgtokok").onclick = function () { useToken(el.querySelector("#mmgtok").value).then(function (ok) { if (ok && onTok) onTok(); }); };
      return;
    }
    el.innerHTML = '<span style="font-size:13px;color:#555">Loading Google sign-in…</span>';
    gis().then(function (id) {
      id.initialize({ client_id: CFG.GOOGLE_CLIENT_ID, ux_mode: "popup", auto_select: false, callback: function (r) { useToken(r.credential).then(function (ok) { if (ok && onTok) onTok(r.credential); }); } });
      el.innerHTML = ""; id.renderButton(el, { theme: "outline", size: "large", text: "signin_with", shape: "pill" });
    }).catch(function (e) { el.innerHTML = '<span style="font-size:13px;color:#b00020">' + esc(e.message) + " · check the internet</span>"; });
  }

  /* ---------- owner ---------- */
  var owner = false, ownerHow = "";
  function checkOwnerKey() {
    return ownerPriv().then(function (k) {
      if (!k) return false;
      var ch = enc.encode("owner-check|" + Date.now());
      return subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, ch).then(function (s) { return pub().then(function (p) { return subtle.verify({ name: "ECDSA", hash: "SHA-256" }, p, s, ch); }); });
    }).catch(function () { return false; });
  }

  /* ---------- unlocks ---------- */
  // stored: { pro: code | {test, exp}, vids: { VID: code | {test} } }; only codes that check out count (ver)
  var ver = { proExp: 0, vids: {}, reels: {} }, wasPro = null;
  function store() { var o = get(KEY(), {}); if (!o || typeof o !== "object") o = {}; if (!o.vids) o.vids = {}; if (!o.reels) o.reels = {}; return o; }
  function reverify() {
    var o = store(), v = { proExp: 0, vids: {}, reels: {} }, jobs = [];
    Object.keys(o.reels).forEach(function (id) { // v114: ₹10 Reels downloads
      var c = o.reels[id];
      if (test() && c && c.test) v.reels[id] = 1;
      else if (typeof c === "string") jobs.push(check(c, "reel:" + id).then(function (r) { if (r.ok) v.reels[id] = 1; }));
    });
    if (o.pro) {
      if (test() && o.pro.test) { v.proExp = +o.pro.exp || 0; if (v.proExp <= now()) v.ended = v.proExp; }
      else if (typeof o.pro === "string") jobs.push(check(o.pro, "pro").then(function (r) { if (r.ok) v.proExp = r.exp; else if (r.exp && r.exp <= now() && /ended/.test(r.why || "")) v.ended = r.exp; }));
    }
    Object.keys(o.vids).forEach(function (id) {
      var c = o.vids[id];
      if (test() && c && c.test) v.vids[id] = 1;
      else if (typeof c === "string") jobs.push(check(c, "vid:" + id).then(function (r) { if (r.ok) v.vids[id] = 1; }));
    });
    return Promise.all(jobs).then(function () { ver = v; });
  }
  function proUntil() { return CFG.FREE_ALL || owner ? Infinity : ver.proExp > now() ? ver.proExp : 0; }
  function isPro() { return CFG.FREE_ALL || owner || ver.proExp > now(); }
  function has(item) {
    if (CFG.FREE_ALL || owner) return true;
    if (!item || item === "pro" || item === "shapes" || item === "outfits" || item === "all") return isPro();
    if (/^vid:/.test(item)) return isPro() || !!ver.vids[item.slice(4)];
    if (/^reel:/.test(item)) return isPro() || !!(ver.reels && ver.reels[item.slice(5)]);
    return false;
  }
  function hasVideo(id) { return has("vid:" + id); }
  function grantCode(r) {
    var o = store();
    if (r.item === "pro") o.pro = r.code; else if (/^vid:/.test(r.item)) o.vids[r.item.slice(4)] = r.code; else if (/^reel:/.test(r.item)) o.reels[r.item.slice(5)] = r.code;
    put(KEY(), o); return reverify().then(fire);
  }
  function grantTest(item) {
    if (!test()) return Promise.resolve();
    var o = store();
    if (item === "pro") o.pro = { test: 1, exp: now() + CFG.ITEMS.pro.days * DAY }; else if (/^vid:/.test(item)) o.vids[item.slice(4)] = { test: 1 }; else if (/^reel:/.test(item)) o.reels[item.slice(5)] = { test: 1 };
    put(KEY(), o); return reverify().then(fire);
  }
  var subs = [];
  function fire() {
    var p = isPro();
    if (wasPro === true && !p && !owner) note(ver.ended ? "Mini Maker Pro ended on " + fmtDate(ver.ended) + " · Pro options are locked again" : "Mini Maker Pro is off on this phone (signed out or another Gmail) · Pro options are locked");
    wasPro = p;
    subs.forEach(function (f) { try { f(); } catch (e) {} });
  }
  // Pro runs out while the app is open: check every 30 s (and when the app comes back)
  setInterval(function () { if (wasPro !== isPro()) fire(); }, 30000);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && wasPro !== isPro()) fire(); });

  var ready = Promise.all([checkOwnerKey(), jwtClaims(get("mm-owner-jwt", ""))]).then(function (r) {
    owner = !!(r[0] || (r[1] && lc(r[1].email) === lc(CFG.OWNER_EMAIL)));
    ownerHow = r[0] ? "owner key" : owner ? CFG.OWNER_EMAIL : "";
    return reverify();
  }).then(function () { fire(); return owner; });

  /* ---------- free export mark ---------- */
  // v119 (owner 2026-12-18 21:59 IST): "Mini Maker" in the MIDDLE of every frame of a non-Pro user's export (720p max),
  // big enough to read on any frame shape (16:9 / 9:16 / 1:1, side by side too) but see-through: white letters ~45 %,
  // a thin dark outline ~35 % so it reads on a bright sky as well as on a dark room. Pro exports have no mark.
  function mark(ctx, W, H) {
    if (isPro()) return false;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    var t = "Mini Maker", fz = Math.max(14, Math.round(Math.min(W, H) * 0.12));
    ctx.font = "800 " + fz + "px system-ui, Roboto, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var tw = ctx.measureText(t).width; if (tw > W * 0.86) { fz = Math.max(12, Math.floor(fz * W * 0.86 / tw)); ctx.font = "800 " + fz + "px system-ui, Roboto, sans-serif"; }
    ctx.lineJoin = "round"; ctx.lineWidth = Math.max(2, fz * 0.08);
    ctx.globalAlpha = 0.35; ctx.strokeStyle = "#000"; ctx.strokeText(t, W / 2, H / 2);
    ctx.globalAlpha = 0.45; ctx.fillStyle = "#fff"; ctx.fillText(t, W / 2, H / 2); ctx.restore();
    return true;
  }

  /* ---------- sheet UI ---------- */
  var box = null, state = null;
  function el(h) { var d = document.createElement("div"); d.innerHTML = h; return d.firstElementChild; }
  function note(t) { var te = document.getElementById("toast"); if (te) te.style.zIndex = 10101; if (window.HS && window.HS.toast) window.HS.toast(t); else if (window.ST && window.ST.toast) window.ST.toast(t, 4000); else try { console.log(t); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function copy(t, done) {
    var ok = function () { note(done || "Copied"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { fallback(); }); else fallback();
    function fallback() { try { var ta = document.createElement("textarea"); ta.value = t; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); ok(); } catch (e) { note("Couldn't copy"); } }
  }
  function open(st) {
    state = st;
    if (!box) {
      box = el('<div id="mmpay" role="dialog" aria-modal="true" aria-label="Mini Maker Pro" style="position:fixed;inset:0;z-index:10100;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center"></div>');
      box.addEventListener("click", function (e) { if (e.target === box) close(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box && !box.hidden) close(false); });
    }
    document.body.appendChild(box); // last in the page: above the 3D Studio frame and the Pro studio
    box.hidden = false; box.style.display = "flex"; render();
  }
  function close(ok) { if (box) { box.hidden = true; box.style.display = "none"; } var s = state; state = null; if (s && s.done) s.done(!!ok); }
  function isOpen() { return !!(box && !box.hidden && state); }
  function card(inner) { return '<div style="background:#fff;color:#111;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 16px 22px;font:14px/1.4 system-ui,sans-serif">' + inner + "</div>"; }
  var row = function (h) { return '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">' + h + "</div>"; };
  var inp = function (id, ph, v, extra) { return '<input id="' + id + '" placeholder="' + ph + '"' + (v != null ? ' value="' + esc(v) + '"' : "") + (extra || "") + ' autocomplete="off" style="flex:1;min-width:0;padding:9px;border:1px solid #ccc;border-radius:10px;font:inherit;color:#111;background:#fff" />'; };
  var B = function (id, t, go, dis) { return '<button type="button" class="x-btn x-btn--small' + (go ? " x-btn--go" : "") + '" id="' + id + '"' + (dis ? " disabled" : "") + ">" + t + "</button>"; };
  var P = function (t, st) { return '<p style="margin:' + (st || "10px 0 0") + '">' + t + "</p>"; };
  var small = function (t, col) { return '<p style="margin:4px 0 0;font-size:12px;color:' + (col || "#555") + '">' + t + "</p>"; };
  function status() {
    if (owner) return "Owner (" + esc(ownerHow) + "): everything is free on this device.";
    var u = proUntil(); return u ? "Pro until " + fmtDate(u) : "";
  }
  function reqText(s, utr) {
    var me = buyer();
    return "Mini Maker payment request\nGmail: " + (me ? me.email : "(not signed in · test mode)") + "\nItem: " + s.item + " · " + s.title + "\nAmount: ₹" + s.amount + "\nUPI transaction ID (UTR): " + utr +
      "\nDevice: " + dev() + "\nDevices on this Gmail: " + devList().join(", ") + "\nDate: " + isoDay(Date.now());
  }
  // this phone + the phones a code on this phone already names (same Gmail), up to MAX_DEVICES
  function devList() {
    var o = store(), L = [dev()], add = function (c) { var p = typeof c === "string" && parse(c); if (p && buyer() && p.email === lc(buyer().email)) p.devs.forEach(function (d) { if (L.indexOf(d) < 0) L.push(d); }); };
    add(o.pro); Object.keys(o.vids).forEach(function (k) { add(o.vids[k]); });
    return L;
  }
  function render() {
    if (!box || !state) return;
    if (state.mode === "owner") return renderOwner();
    var s = state, upi = CFG.UPI_ID, me = buyer(), canPay = !!me || (test() && !CFG.GOOGLE_CLIENT_ID);
    var h = '<h3 style="margin:0 0 2px">' + esc(s.title) + '</h3><p style="margin:0;font-size:26px;font-weight:700">₹' + s.amount + (s.item === "pro" ? '<span style="font-size:14px;font-weight:500"> / 30 days</span>' : "") + "</p>";
    h += small(esc(s.sub || ""));
    if (status()) h += P('<b style="color:#2e7d32">' + status() + "</b>", "6px 0 0");
    h += P("<b>1.</b> Sign in with Google (your Gmail is your Pro account)");
    if (me) h += row('<span style="font-size:13px">Signed in as <b id="mmme">' + esc(me.email) + "</b></span>" + B("mmsignout", "Sign out"));
    else h += '<div id="mmgsi" style="margin-top:6px"></div>';
    if (upi) {
      h += P("<b>2.</b> Pay exactly <b>₹" + s.amount + "</b> to this UPI ID only: <b>" + esc(upi) + "</b>") + row(B("mmupi", "Pay ₹" + s.amount + " with a UPI app", true, !canPay));
      h += small("Pay only the exact amount, only to the UPI ID shown here. Never pay anyone who calls or messages you about Mini Maker.", "#8a5a00");
      h += P("<b>3.</b> Enter the UPI transaction ID (UTR, 12 digits) from your UPI app") + row(inp("mmutr", "12-digit UTR", "", ' inputmode="numeric" maxlength="12"' + (canPay ? "" : " disabled")) + B("mmsend", CFG.OWNER_WHATSAPP ? "Send on WhatsApp" : "Copy request", false, !canPay));
      h += small("The owner checks the UTR in his bank app and sends you an unlock code. A wrong or reused UTR is never unlocked.");
      h += P("<b>4.</b> Paste the unlock code you get back");
    } else {
      h += P('<span style="display:block;padding:8px 10px;background:#fff6d6;border-radius:10px;font-size:13px">Test mode: UPI ID not set yet, so payments are off.</span>', "8px 0 0");
      h += row(B("mmtest", "Test mode: unlock free", true));
      h += P("Request text for the owner (test the UTR check):", "8px 0 0") + row(inp("mmutr", "12-digit UTR", "", ' inputmode="numeric" maxlength="12"') + B("mmsend", "Copy request"));
      h += small("Or test an unlock code made in the Owner panel:");
    }
    h += row(inp("mmcode", "Unlock code (MM2.…)") + B("mmok", "Unlock"));
    h += small("Device " + dev() + " · a code works on up to " + CFG.MAX_DEVICES + " phones signed in with the same Gmail.", "#777");
    h += row(B("mmclose", "Cancel") + B("mmowner", owner ? "Owner panel" : "I'm the owner"));
    box.innerHTML = card(h);
    var $ = function (i) { return document.getElementById(i); };
    if ($("mmgsi")) signInUI($("mmgsi"));
    if ($("mmsignout")) $("mmsignout").onclick = function () { signOut(); };
    $("mmclose").onclick = function () { close(false); };
    $("mmowner").onclick = function () { state = { mode: "owner", back: s }; render(); };
    if ($("mmtest")) $("mmtest").onclick = function () { grantTest(s.item).then(function () { note("Test mode: unlocked" + (s.item === "pro" ? " · Pro until " + fmtDate(proUntil()) : "")); close(true); }); };
    if ($("mmupi")) $("mmupi").onclick = function () {
      location.href = "upi://pay?pa=" + encodeURIComponent(upi) + "&pn=" + encodeURIComponent(CFG.UPI_NAME) + "&am=" + s.amount + ".00&cu=INR&tn=" + encodeURIComponent("MiniMaker " + s.item + " " + dev());
    };
    if ($("mmutr")) $("mmutr").addEventListener("input", function () { var v = this.value.replace(/\D/g, "").slice(0, 12); if (v !== this.value) this.value = v; });
    if ($("mmsend")) $("mmsend").onclick = function () {
      var utr = $("mmutr").value.trim(), uw = utrWhy(utr); if (uw) { note(uw); return; }
      if (!canPay) { note("Sign in with Google first"); return; }
      var t = reqText(s, utr); s.lastReq = t;
      if (CFG.OWNER_WHATSAPP) location.href = "https://wa.me/" + CFG.OWNER_WHATSAPP + "?text=" + encodeURIComponent(t);
      else copy(t, "Request copied · send it to the Mini Maker owner");
    };
    $("mmok").onclick = function () {
      check($("mmcode").value, s.item).then(function (r) { if (!r.ok) { note(r.why); return; } grantCode(r).then(function () { note(r.item === "pro" ? "Pro unlocked until " + fmtDate(r.exp) : "Unlocked"); close(true); }); });
    };
  }
  function log() { var L = get("mm-owner-log", []); return Array.isArray(L) ? L : []; }
  function parseReq(t) {
    var g = function (re) { var m = re.exec(t); return m ? m[1].trim() : ""; };
    return { amount: +g(/Amount:\s*₹?\s*(\d+(?:\.\d+)?)/i) || 0, gmail: lc(g(/Gmail:\s*(\S+@\S+)/i)), item: g(/Item:\s*((?:pro|vid:[A-Z0-9]+|reel:[A-Z0-9]+))\b/i), utr: g(/UTR\)?:\s*(\d{12})/i) || g(/\b(\d{12})\b/), dev: g(/Device:\s*([A-Z0-9]{8})/), devs: g(/Devices on this Gmail:\s*([A-Z0-9, ]+)/) };
  }
  function csv() {
    var q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return ["Gmail,Item,Amount,UTR,Issued,Expiry,Devices"].concat(log().map(function (r) { return [r.gmail, r.item, r.amount, r.utr, r.date, r.exp ? isoDay(r.exp) : "never", (r.devs || []).join(" ")].map(q).join(","); })).join("\n");
  }
  function saveFile(text, name) {
    var file = new Blob([text], { type: "text/csv" });
    try { var u = URL.createObjectURL(file), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 30000); note("Saved " + name); }
    catch (e) { copy(text, "CSV copied"); }
  }
  // devices for one Gmail after this code: the ones already in the log + the request's, newest last
  function devsFor(gmail, want, replace) {
    var L = [];
    log().forEach(function (r) { if (r.gmail === gmail) (r.devs || []).forEach(function (d) { var i = L.indexOf(d); if (i >= 0) L.splice(i, 1); L.push(d); }); });
    want.forEach(function (d) { var i = L.indexOf(d); if (i >= 0) L.splice(i, 1); L.push(d); });
    if (L.length > CFG.MAX_DEVICES) { if (!replace) return { err: "This Gmail already has " + CFG.MAX_DEVICES + " devices: " + L.slice(0, L.length - want.length).join(", ") + ". Tick 'Replace the oldest device' to swap one." }; L = L.slice(L.length - CFG.MAX_DEVICES); }
    return { devs: L };
  }
  function issue(f) {
    var gmail = lc(f.gmail), item = f.item, utr = String(f.utr || "").trim(), want = String(f.devs || "").toUpperCase().split(/[\s,]+/).filter(Boolean);
    if (!owner) return Promise.reject(new Error("Owner only"));
    if (!isMail(gmail)) return Promise.reject(new Error("Enter the buyer's Gmail"));
    if (!/^(pro|vid:[A-Z0-9]{6,16}|reel:[A-Z0-9]{6,16})$/.test(item)) return Promise.reject(new Error("Item is 'pro', a video id or a Reels video id"));
    if (!/^\d{12}$/.test(utr)) return Promise.reject(new Error("UTR is 12 digits"));
    if (utrWhy(utr)) return Promise.reject(new Error("That UTR doesn't look real (made-up pattern). Not unlocked."));
    var dup = log().filter(function (r) { return r.utr === utr; })[0];
    if (dup) return Promise.reject(new Error("Duplicate UTR: already used on " + dup.date + " for " + dup.gmail + " (" + dup.item + "). Not unlocked."));
    if (!want.length || want.some(function (d) { return !/^[A-Z0-9]{8}$/.test(d); })) return Promise.reject(new Error("Device is 8 letters / numbers (from the request)"));
    if (!f.checked) return Promise.reject(new Error("Check the UTR and the exact amount in your bank app first, then tick the box"));
    var amt = +String(f.amount == null ? "" : f.amount).replace(/[₹,\s]/g, ""), need = priceOf(item);
    var what = item === "pro" ? "Pro" : /^reel:/.test(item) ? "a Reels video download" : "a video download";
    if (!(amt > 0)) return Promise.reject(new Error("Enter the amount you received in your bank app (₹" + need + " for " + (item === "pro" ? "Pro" : /^reel:/.test(item) ? "this Reels video" : "this video") + ")"));
    if (amt !== need) return Promise.reject(new Error("Wrong amount: ₹" + amt + " received, " + what + " is ₹" + need + ". Not unlocked."));
    var dv = devsFor(gmail, want, f.replace); if (dv.err) return Promise.reject(new Error(dv.err));
    var t = now(), exp = item === "pro" ? t + CFG.ITEMS.pro.days * DAY : 0;
    return sign(gmail, item, exp, dv.devs).then(function (code) {
      var L = log(); L.push({ gmail: gmail, item: item, amount: amt, utr: utr, date: isoDay(t), at: t, exp: exp, devs: dv.devs, code: code });
      put("mm-owner-log", L); return { code: code, exp: exp, devs: dv.devs };
    });
  }
  function renderOwner() {
    var back = state.back, h = '<h3 style="margin:0 0 6px">Owner panel</h3>';
    if (!owner) {
      h += P("Sign in as " + esc(CFG.OWNER_EMAIL) + ", or import the owner key on your phone (one time). Making codes needs the owner key.", "0");
      h += '<div id="mmgsi" style="margin-top:6px"></div>';
      h += row(inp("mmkey", "Owner key (MMOWNER1.…)") + B("mmimp", "Import"));
      h += row(B("mmback", "Back"));
    } else {
      var L = log();
      h += P('<span style="color:#2e7d32">Owner (' + esc(ownerHow) + "): all features and downloads are free on this device.</span>", "0");
      h += P("<b>Make an unlock code</b>") + '<textarea id="mmreq" placeholder="Paste the customer\'s request here (fills the boxes)" style="width:100%;box-sizing:border-box;margin-top:6px;min-height:58px;border-radius:10px;border:1px solid #ccc;font:12px system-ui;padding:8px;color:#111;background:#fff"></textarea>';
      h += row(inp("mmgm", "Buyer Gmail")) + row('<select id="mmitem" style="padding:8px;border-radius:10px;border:1px solid #ccc;font:inherit;color:#111;background:#fff"><option value="pro">Pro ₹' + CFG.ITEMS.pro.price + " · 30 days</option><option value=\"vid\">3D video download ₹" + CFG.ITEMS.video.price + "</option><option value=\"reel\">Reels / Shorts download ₹" + CFG.ITEMS.reel.price + "</option></select>" + inp("mmvid", "Video id (3D / Reels video)"));
      h += row(inp("mmutr2", "UTR (12 digits)", "", ' inputmode="numeric" maxlength="12"') + inp("mmdev", "Device(s), e.g. AB12CD34"));
      h += row(inp("mmamt", "Amount in your bank app (₹)", "", ' inputmode="decimal" maxlength="7"')) + '<p id="mmamtw" style="margin:4px 0 0;font-size:12px;color:#b00020"></p>';
      h += '<p id="mmrem" style="margin:8px 0 0;padding:8px 10px;background:#ffe9e9;border-radius:10px;font-size:13px;color:#8b0000"><b>Check this UTR in your bank app first. Never unlock from a screenshot.</b></p>';
      h += row('<label style="font-size:13px"><input type="checkbox" id="mmchk"> I saw this UTR and this exact amount in my bank app</label>');
      h += row('<label style="font-size:12px;color:#555"><input type="checkbox" id="mmrepl"> Replace the oldest device (max ' + CFG.MAX_DEVICES + " per Gmail)</label>");
      h += row(B("mmgen", "Make code", true)) + '<textarea id="mmout" readonly style="width:100%;box-sizing:border-box;margin-top:8px;min-height:60px;border-radius:10px;border:1px solid #ccc;font:11px monospace;padding:8px;color:#111;background:#fff"></textarea>';
      h += row(B("mmcopy", "Copy / Share code"));
      h += P("<b>Issued codes</b> (" + L.length + ", on this phone only)") + '<div id="mmlog" style="font-size:12px;color:#333;max-height:120px;overflow:auto">' + (L.slice(-8).reverse().map(function (r) { return esc(r.date + " · " + r.gmail + " · " + r.item + " · UTR " + r.utr + " · until " + (r.exp ? isoDay(r.exp) : "never") + " · " + (r.devs || []).join(" ")); }).join("<br>") || "none yet") + "</div>";
      h += row(B("mmcsv", "Export CSV") + B("mmcsvc", "Copy CSV"));
      h += row((back ? B("mmback", "Back") : B("mmclose2", "Close")) + (get("mm-owner-jwt", "") ? B("mmout2", "Sign out Google") : ""));
    }
    box.innerHTML = card(h);
    var $ = function (i) { return document.getElementById(i); };
    if ($("mmgsi")) signInUI($("mmgsi"));
    if ($("mmback")) $("mmback").onclick = function () { if (back) { state = back; render(); } else close(false); };
    if ($("mmclose2")) $("mmclose2").onclick = function () { close(false); };
    if ($("mmimp")) $("mmimp").onclick = function () {
      put("mm-owner-key", $("mmkey").value.trim());
      checkOwnerKey().then(function (ok) { if (ok) { owner = true; ownerHow = "owner key"; fire(); note("Owner key imported. Everything is free."); if (back && back.done) close(true); else render(); } else { LS.removeItem("mm-owner-key"); note("That isn't the owner key"); } });
    };
    if ($("mmout2")) $("mmout2").onclick = function () { signOut(); };
    if ($("mmreq")) $("mmreq").addEventListener("input", function () {
      var r = parseReq(this.value); if (r.gmail) $("mmgm").value = r.gmail;
      if (r.item) { if (/^vid:/i.test(r.item)) { $("mmitem").value = "vid"; $("mmvid").value = r.item.slice(4).toUpperCase(); } else if (/^reel:/i.test(r.item)) { $("mmitem").value = "reel"; $("mmvid").value = r.item.slice(5).toUpperCase(); } else $("mmitem").value = "pro"; }
      if (r.utr) $("mmutr2").value = r.utr; var dd = r.devs || r.dev; if (dd) $("mmdev").value = dd;
      // the amount box is NOT filled from the request: the owner types what his bank shows. A request that names another
      // amount than the price is flagged here.
      var it = r.item ? (/^vid:/i.test(r.item) ? "vid:x" : /^reel:/i.test(r.item) ? "reel:x" : "pro") : "", pr = priceOf(it), uw = r.utr ? utrWhy(r.utr) : "";
      $("mmamtw").textContent = (it && r.amount && r.amount !== pr ? "⚠ The request says ₹" + r.amount + " but " + (it === "pro" ? "Pro" : it === "reel:x" ? "a Reels video download" : "a video download") + " is ₹" + pr + ". " : "") + (uw && /look real/.test(uw) ? "⚠ This UTR looks made up." : "");
    });
    if (back && $("mmgm")) { var me = buyer(); if (me) $("mmgm").value = me.email; $("mmdev").value = devList().join(", "); if (/^vid:/.test(back.item || "")) { $("mmitem").value = "vid"; $("mmvid").value = back.item.slice(4); } else if (/^reel:/.test(back.item || "")) { $("mmitem").value = "reel"; $("mmvid").value = back.item.slice(5); } }
    if ($("mmgen")) $("mmgen").onclick = function () {
      var iv = $("mmitem").value, it = iv === "vid" || iv === "reel" ? iv + ":" + $("mmvid").value.trim().toUpperCase() : "pro";
      issue({ gmail: $("mmgm").value, item: it, utr: $("mmutr2").value, amount: $("mmamt").value, devs: $("mmdev").value, checked: $("mmchk").checked, replace: $("mmrepl").checked })
        .then(function (r) { $("mmout").value = r.code; note("Code made" + (r.exp ? " · Pro until " + fmtDate(r.exp) : "") + " · devices " + r.devs.join(", ")); var lg = $("mmlog"); if (lg) { var L2 = log(); lg.innerHTML = L2.slice(-8).reverse().map(function (x) { return esc(x.date + " · " + x.gmail + " · " + x.item + " · UTR " + x.utr + " · until " + (x.exp ? isoDay(x.exp) : "never") + " · " + (x.devs || []).join(" ")); }).join("<br>"); } })
        .catch(function (e) { note(e.message || "Couldn't make the code"); });
    };
    if ($("mmcopy")) $("mmcopy").onclick = function () { var c = $("mmout").value; if (!c) return; var t = "Mini Maker unlock code (paste it in the app, signed in with the same Gmail):\n" + c; if (navigator.share) navigator.share({ text: t }).catch(function () {}); else copy(t); };
    if ($("mmcsv")) $("mmcsv").onclick = function () { saveFile(csv(), "minimaker-codes-" + isoDay(Date.now()) + ".csv"); };
    if ($("mmcsvc")) $("mmcsvc").onclick = function () { copy(csv(), "CSV copied"); };
  }

  /* ---------- public ---------- */
  var PRO_SUB = "Pro studio, keyframes & Takes, Video → Animation, Photo → Character, VFX & hero powers, emotions & lip-sync, camera shots, body shapes, pro outfits, full-movie scripts, 1080p / 4K export without the mark.";
  function need(item, cb) {
    if (item === "shapes" || item === "outfits" || item === "all" || !item) item = "pro";
    if (/^vid:/.test(item)) return needVideo(item.slice(4), cb);
    if (/^reel:/.test(item)) return needReel(item.slice(5), cb);
    ready.then(function () {
      if (has(item)) return cb && cb(true);
      var I = CFG.ITEMS.pro;
      open({ item: "pro", title: I.name, amount: I.price, sub: PRO_SUB, done: function (ok) { if (ok && has("pro") && cb) cb(true); } });
    });
  }
  function needVideo(id, cb) {
    id = String(id || "").toUpperCase();
    ready.then(function () {
      if (!id) { note("This video has no id"); return; }
      if (has("vid:" + id)) return cb && cb(true);
      var I = CFG.ITEMS.video;
      open({ item: "vid:" + id, title: I.name, amount: I.price, sub: "Video " + id + " · rendering is free, this unlocks downloading this video (again any time). Pro members (₹" + CFG.ITEMS.pro.price + " / month) download every video free.", done: function (ok) { if (ok && cb) cb(true); } });
    });
  }
  /* v114: Reels / Shorts (9:16) downloads: 5 free per user, then ₹10 per video id. The free uses are kept on this phone per
     Gmail AND per device (signing in with another Gmail on the same phone does not start a new 5); a video id used once
     (free or paid) downloads again free. No server: like the other unlocks, this lives on the phone. */
  function reelWho() { var me = buyer(); return { g: me ? "g:" + lc(me.email) : "", d: "d:" + dev() }; }
  function reelLog() { var L = get(test() ? "mm-reels-free-test" : "mm-reels-free", {}); return L && typeof L === "object" ? L : {}; }
  function reelUsed(id) { var L = reelLog(), w = reelWho(); return (L[w.d] || []).indexOf(id) >= 0 || (!!w.g && (L[w.g] || []).indexOf(id) >= 0); }
  function reelFreeLeft() { var L = reelLog(), w = reelWho(), n = Math.max((L[w.d] || []).length, w.g ? (L[w.g] || []).length : 0); return Math.max(0, CFG.ITEMS.reel.free - n); }
  function reelUse(id) { var L = reelLog(), w = reelWho(); [w.d, w.g].forEach(function (k) { if (!k) return; var a = L[k] || (L[k] = []); if (a.indexOf(id) < 0) a.push(id); }); put(test() ? "mm-reels-free-test" : "mm-reels-free", L); }
  // can this Reels video be downloaded now? → "pro" | "paid" | "again" (used before) | "free" (uses one of the 5) | "" (needs ₹10)
  function reelState(id) { id = String(id || "").toUpperCase(); if (isPro() || owner) return "pro"; if (has("reel:" + id)) return "paid"; if (reelUsed(id)) return "again"; return reelFreeLeft() > 0 ? "free" : ""; }
  function needReel(id, cb) {
    id = String(id || "").toUpperCase();
    ready.then(function () {
      if (!id) { note("This video has no id"); return; }
      var st = reelState(id);
      if (st === "free") { reelUse(id); note("Free Reels download · " + reelFreeLeft() + " of " + CFG.ITEMS.reel.free + " free left"); return cb && cb(true); }
      if (st) return cb && cb(true);
      var I = CFG.ITEMS.reel;
      open({ item: "reel:" + id, title: I.name, amount: I.price, sub: "Reels / Shorts video " + id + " · your " + I.free + " free Reels downloads are used · this unlocks downloading this video (again any time). Pro members (₹" + CFG.ITEMS.pro.price + " / month) download every video free.", done: function (ok) { if (ok && cb) cb(true); } });
    });
  }
  function ownerPanel() { ready.then(function () { open({ mode: "owner" }); }); }
  // test hooks, only in test mode (UPI_ID empty): a test owner key pair, a moved clock
  var T = {
    setPub: function (jwk) { if (!test()) return false; CFG.PUB = jwk; pubKey = null; return true; },
    clock: function (ms) { if (!test()) return false; tOff = +ms || 0; if (!tOff) LS.removeItem("mm-clock"); return reverify().then(fire); },
    buyer: function (email) { if (!test()) return false; if (email) put("mm-buyer", { email: lc(email), at: Date.now(), test: 1 }); else LS.removeItem("mm-buyer"); return reverify().then(fire); },
    reown: function () { if (!test()) return false; return checkOwnerKey().then(function (k) { owner = !!k; ownerHow = k ? "owner key" : ""; return reverify(); }).then(fire); },
    reverify: reverify, parse: parse, msg: msg
  };
  window.MMPay = { CFG: CFG, ready: ready, has: has, hasVideo: hasVideo, isPro: isPro, proUntil: proUntil, need: need, needVideo: needVideo, needReel: needReel, reelState: reelState, reelFreeLeft: reelFreeLeft, mark: mark,
    isOwner: function () { return owner; }, isTest: test, device: dev, devices: devList, buyer: buyer, signOut: signOut, signInUI: signInUI, useToken: useToken, inApp: inApp,
    utrWhy: utrWhy, priceOf: priceOf, ownerPanel: ownerPanel, onChange: function (f) { subs.push(f); }, check: check, issue: issue, log: log, csv: csv, fmtDate: fmtDate, now: now, isOpen: isOpen, close: close, _t: T };
})();
