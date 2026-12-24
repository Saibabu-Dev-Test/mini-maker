/* Mini Maker v82 · story files for the 🤖 Auto Director
   MMStory.read(file)  -> Promise<{ text, kind, name }>   .txt .md .docx .pdf (also .text .markdown .rtf-free plain text)
   MMStory.prep(text)  -> text ready for the offline planner: Telugu-script / lowercase Tenglish names become Latin "Ravi" so the
                          planner's name, action and dialogue readers work the same as for English.
   Everything runs on the phone. PDF text uses pdf.js (Apache-2.0, lib/pdfjs/, loaded only when a PDF is opened). */
(function () {
  "use strict";

  /* ---------- plain text ---------- */
  function decodeText(buf) {
    var u = new Uint8Array(buf), enc = "utf-8";
    if (u[0] === 0xff && u[1] === 0xfe) enc = "utf-16le";
    else if (u[0] === 0xfe && u[1] === 0xff) enc = "utf-16be";
    var t;
    try { t = new TextDecoder(enc, { fatal: enc === "utf-8" }).decode(u); }
    catch (e) { t = new TextDecoder("windows-1252").decode(u); } // old Windows text files
    return t.replace(/^\uFEFF/, "");
  }
  function stripMarkdown(t) {
    return t
      .replace(/```[\s\S]*?```/g, function (m) { return m.replace(/```\w*/g, ""); })
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/^[ \t]{0,3}#{1,6}[ \t]*/gm, "")
      .replace(/^[ \t]{0,3}>[ \t]?/gm, "")
      .replace(/^[ \t]*[-*+][ \t]+/gm, "")
      .replace(/^[ \t]*\d+[.)][ \t]+/gm, "")
      .replace(/^[ \t]*([-*_][ \t]*){3,}$/gm, "")
      .replace(/(\*\*|__)(.+?)\1/g, "$2")
      .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, "$1$2")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/<[^>]+>/g, "");
  }

  /* ---------- .docx = a zip with word/document.xml ---------- */
  function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("This phone can't open .docx files here · save the story as .txt"));
    var ds = new DecompressionStream("deflate-raw");
    var out = new Blob([bytes]).stream().pipeThrough(ds);
    return new Response(out).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function unzipEntry(buf, want) {
    var u = new Uint8Array(buf), v = new DataView(buf), n = u.length, eocd = -1;
    for (var i = n - 22; i >= Math.max(0, n - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error("Not a .docx file"));
    var cnt = v.getUint16(eocd + 10, true), p = v.getUint32(eocd + 16, true);
    for (var k = 0; k < cnt && p + 46 <= n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      var meth = v.getUint16(p + 10, true), csz = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      if (name === want) {
        var dl = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), data = u.subarray(dl, dl + csz);
        if (meth === 0) return Promise.resolve(data.slice());
        if (meth === 8) return inflateRaw(data);
        return Promise.reject(new Error("Unsupported .docx compression"));
      }
      p += 46 + nl + xl + cl;
    }
    return Promise.reject(new Error("No text found in this .docx"));
  }
  function docxText(buf) {
    return unzipEntry(buf, "word/document.xml").then(function (x) {
      var xml = new TextDecoder().decode(x).replace(/<w:p(\s[^>]*)?\/>/g, "<w:p></w:p>");
      var paras = xml.split(/<\/w:p>/), out = [];
      paras.forEach(function (p) {
        var s = "", re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g, m;
        while ((m = re.exec(p))) s += m[1] != null ? m[1] : /tab/.test(m[0]) ? "\t" : "\n";
        out.push(s);
      });
      var t = out.join("\n").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (a, d) { return String.fromCodePoint(+d); }).replace(/&#x([0-9a-f]+);/gi, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); }).replace(/&amp;/g, "&");
      // Word keeps one paragraph per line: a blank paragraph is a scene break, keep single breaks otherwise
      return t.replace(/\n{3,}/g, "\n\n");
    });
  }

  /* ---------- .pdf (pdf.js, Apache-2.0) ---------- */
  var pdfP = null;
  function base() { var s = document.querySelector('script[src*="storyfile.js"]'); return s ? s.src.replace(/storyfile\.js.*$/, "") : "./"; }
  function pdfjs() {
    if (!pdfP) pdfP = import(base() + "lib/pdfjs/pdf.min.mjs").then(function (m) { m.GlobalWorkerOptions.workerSrc = base() + "lib/pdfjs/pdf.worker.min.mjs"; return m; });
    pdfP.catch(function () { pdfP = null; });
    return pdfP;
  }
  function pdfText(buf) {
    return pdfjs().then(function (L) {
      return L.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, useSystemFonts: true }).promise.then(function (doc) {
        var pages = [], P = Promise.resolve();
        for (var i = 1; i <= Math.min(doc.numPages, 60); i++) (function (i) {
          P = P.then(function () { return doc.getPage(i); }).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
            var s = "", lastY = null;
            tc.items.forEach(function (it) {
              if (it.str == null) return;
              var y = it.transform ? it.transform[5] : null, h = Math.abs((it.transform && it.transform[3]) || 10);
              if (lastY != null && y != null && Math.abs(y - lastY) > h * 1.8 && !/\n$/.test(s)) s += "\n"; // a big jump down = new paragraph
              s += it.str; if (it.hasEOL) s += "\n";
              if (y != null) lastY = y;
            });
            pages.push(s);
          });
        })(i);
        return P.then(function () { try { doc.destroy(); } catch (e) {} return pages.join("\n\n"); });
      });
    }, function () { throw new Error("Couldn't load the PDF reader · save the story as .txt"); });
  }

  function kindOf(f) {
    var n = (f.name || "").toLowerCase(), t = f.type || "";
    if (/\.docx$/.test(n) || /wordprocessingml/.test(t)) return "docx";
    if (/\.pdf$/.test(n) || t === "application/pdf") return "pdf";
    if (/\.(md|markdown)$/.test(n) || t === "text/markdown") return "md";
    if (/\.doc$/.test(n)) return "doc";
    return "txt";
  }
  function tidy(t) {
    return String(t || "").replace(/\r\n?/g, "\n").replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function read(file) {
    var k = kindOf(file);
    if (k === "doc") return Promise.reject(new Error("Old .doc files can't be read · save it as .docx, .txt or .pdf"));
    if (file.size > 15 * 1024 * 1024) return Promise.reject(new Error("That file is too big for a story (max 15 MB)"));
    return file.arrayBuffer().then(function (buf) {
      if (k === "docx") return docxText(buf);
      if (k === "pdf") return pdfText(buf);
      var t = decodeText(buf); return k === "md" ? stripMarkdown(t) : t;
    }).then(function (t) {
      t = tidy(t);
      if (!t) throw new Error(k === "pdf" ? "No text in this PDF (a scanned page?) · type or paste the story" : "The file is empty");
      return { text: t.slice(0, 60000), kind: k, name: file.name || "story" };
    });
  }

  /* ---------- Telugu / Tenglish names -> Latin, so the planner can find who does what ---------- */
  var TE = /[\u0C00-\u0C7F]/;
  var CONS = { "క": "k", "ఖ": "kh", "గ": "g", "ఘ": "gh", "ఙ": "n", "చ": "ch", "ఛ": "chh", "జ": "j", "ఝ": "jh", "ఞ": "n", "ట": "t", "ఠ": "th", "డ": "d", "ఢ": "dh", "ణ": "n", "త": "t", "థ": "th", "ద": "d", "ధ": "dh", "న": "n", "ప": "p", "ఫ": "ph", "బ": "b", "భ": "bh", "మ": "m", "య": "y", "ర": "r", "ఱ": "r", "ల": "l", "ళ": "l", "వ": "v", "శ": "sh", "ష": "sh", "స": "s", "హ": "h" };
  var VOW = { "అ": "a", "ఆ": "aa", "ఇ": "i", "ఈ": "ee", "ఉ": "u", "ఊ": "oo", "ఋ": "ru", "ఎ": "e", "ఏ": "e", "ఐ": "ai", "ఒ": "o", "ఓ": "o", "ఔ": "au" };
  var SIGN = { "ా": "aa", "ి": "i", "ీ": "ee", "ు": "u", "ూ": "oo", "ృ": "ru", "ె": "e", "ే": "e", "ై": "ai", "ొ": "o", "ో": "o", "ౌ": "au" };
  function translit(w) {
    var s = "", ch = Array.from(w);
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i], nx = ch[i + 1];
      if (CONS[c]) { s += CONS[c]; if (nx === "్") { i++; } else if (SIGN[nx]) { s += SIGN[nx]; i++; } else s += "a"; }
      else if (VOW[c]) s += VOW[c];
      else if (c === "ం") s += /^[pbm]/.test(CONS[nx] || "") ? "m" : "n";
      else if (c === "ః") s += "h";
    }
    s = s.replace(/aa$/, "a");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // v126: a Telugu name of a known character maps to that character's own name (సీత → Sita, not "Seeta"), so the cast is the
  // same in every language; other names keep the plain transliteration
  function nameOf(w) { var M = window.MM123, e = M && M.find && (M.find(w) || M.find(translit(w))); return e && e.name ? e.name : translit(w); }
  // pronouns, time words, fillers: never a name
  var TE_STOP = ("అతను అతడు ఆమె ఆయన వాడు ఆమెకు అతనికి వాళ్ళు వారు అందరూ మేము మనం నేను నువ్వు మీరు ఒక ఒకరోజు ఒకసారి ఒక్కసారిగా అప్పుడు ఇప్పుడు ఆ ఈ ఆ రోజు కానీ మరియు వెంటనే తర్వాత తరువాత " +
    "చివరికి చివరకు రాత్రి ఉదయం సాయంత్రం మధ్యాహ్నం అక్కడ ఇక్కడ అది ఇది అలా ఇలా ఎందుకంటే కాబట్టి అయితే కూడా మళ్ళీ ఎవరో ఏమి ఏం సడన్గా అకస్మాత్తుగా నగరం ఊరు రోడ్డు పార్క్ ఇల్లు స్కూల్ ఆఫీసు " +
    "రోబో రోబోట్ రాక్షసుడు దొంగ పోలీసు అబ్బాయి అమ్మాయి").split(/\s+/);
  var SUF = ["గారికి", "గారు", "తోనే", "కోసం", "లోని", "యొక్క", "కి", "కు", "ని", "ను", "తో", "లో", "పై", "దే", "ది", "డు", "కీ", "నీ"];
  function teStem(w) {
    w = w.replace(/[^\u0C00-\u0C7F]/g, "");
    for (var i = 0; i < SUF.length; i++) { var s = SUF[i]; if (w.length > s.length + 1 && w.slice(-s.length) === s) return [w.slice(0, -s.length), s]; }
    return [w, ""];
  }
  var TG_STOP = /^(oka|okaroju|okasari|appudu|ippudu|tarvata|taruvata|kani|mariyu|ventane|atanu|athanu|atadu|aame|ame|aayana|vadu|vaadu|valla|vallu|andaru|andaroo|memu|nenu|nuvvu|meeru|adi|idi|aa|ee|chivariki|rathri|raatri|ratri|udayam|saayantram|akkada|ikkada|kuda|malli|the|a|an|and|then|but|so|when|he|she|they|it|we|i|you|suddenly|sadenga|one|night|morning|evening|everyone|robot|robo|villain|city|road|park|school|office)$/i;
  function prep(text) {
    var t = String(text || ""), names = [];
    if (TE.test(t)) {
      var cnt = {}, strong = {};
      t.split(/[.!?।\n]+/).forEach(function (sn) {
        var w = sn.replace(/[“”"'‘’,:;()\-–—]/g, " ").trim().split(/\s+/);
        if (w[0] && TE.test(w[0])) { var st = teStem(w[0])[0]; if (st && TE_STOP.indexOf(st) < 0 && TE_STOP.indexOf(w[0]) < 0) strong[st] = (strong[st] || 0) + 1; }
        w.forEach(function (x, i) {
          if (!TE.test(x)) return; var st2 = teStem(x)[0]; if (!st2 || TE_STOP.indexOf(st2) >= 0) return; cnt[st2] = (cnt[st2] || 0) + 1;
          if ((w[i + 1] === "అనే" || w[i + 1] === "అని") && i + 2 < w.length) strong[st2] = (strong[st2] || 0) + 3;
        });
      });
      names = Object.keys(strong).filter(function (k) { return Array.from(k).length >= 2 && (strong[k] >= 2 || (strong[k] >= 1 && cnt[k] >= 2) || strong[k] >= 3); })
        .sort(function (a, b) { return (strong[b] + cnt[b]) - (strong[a] + cnt[a]); }).slice(0, 6);
      if (names.length) {
        var map = {}; names.forEach(function (n) { map[n] = nameOf(n); });
        t = t.replace(/[\u0C00-\u0C7F]+/g, function (w) { var s = teStem(w); return map[s[0]] ? map[s[0]] + (s[1] ? " " + s[1] : "") : w; });
      }
    }
    // Tenglish written all in small letters ("ravi office ki velladu"): words that start sentences again and again are the people
    var caps = (t.match(/(^|[^A-Za-z'])[A-Z][a-z]{1,14}(?![A-Za-z])/g) || []).length, lat = (t.match(/[a-z]+/g) || []).length;
    if (!names.length && lat > 8 && caps < 2) {
      var c2 = {};
      t.split(/[.!?\n]+/).forEach(function (sn) { var w = (sn.trim().match(/^[a-z]{2,14}\b/) || [])[0]; if (w && !TG_STOP.test(w)) c2[w] = (c2[w] || 0) + 1; });
      var nl = Object.keys(c2).filter(function (k) { return c2[k] >= 2; }).slice(0, 6);
      nl.forEach(function (n) { var N = n.charAt(0).toUpperCase() + n.slice(1); t = t.replace(new RegExp("\\b" + n + "\\b", "g"), N); names.push(N); });
      // sentence starts get a capital so the planner splits shots the same way
      t = t.replace(/(^|[.!?]\s+|\n)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
      return { text: t, names: nl.map(function (n) { return n.charAt(0).toUpperCase() + n.slice(1); }) };
    }
    return { text: t, names: names.map(nameOf) };
  }

  window.MMStory = { read: read, prep: function (t) { return prep(t).text; }, names: function (t) { return prep(t).names; }, translit: translit, kindOf: kindOf };
})();
