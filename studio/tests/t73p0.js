// v132 · Make Film own story in the 3D car (comic ink): Driver & Billionaire (Telugu) -> build -> frames -> Export MP4.
// run: MM_TIPS=0 MM_TTS_LOCAL=1 MM_MOBILE=1 MM_UA=android MM_DUMP=out.json python3 studio/tests/run.py index.html studio/tests/t73_car3d.js shot.png 1280 720 3600000
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), o = { ok: true, why: [] };
  const story = await (await fetch('stories/film/own/driver_billionaire_te.txt')).text();
  await sleep(1200); MMFILM.open(); await sleep(1500);
  const set = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
  set('mmf-src', 'own'); await sleep(500); const t = $('mmf-own'); t.value = story; t.dispatchEvent(new Event('input', { bubbles: true })); await sleep(300);
  set('mmf-lang', 'te'); await sleep(800);
  const t0 = performance.now(); await MMFILM.build(); o.build_s = (performance.now() - t0) / 1000;
  const F = MMFILM.film(), N = Math.round(F.dur * MMFILM.fps()), per = Math.ceil(N / 4), a = 0 * per, b = Math.min(N, a + per); o.N = N; o.range = [a, b];
  const e0 = performance.now(); await MMFILM.exportMp4({ from: a, to: b, noAudio: true, noDownload: true }); o.export_s = (performance.now() - e0) / 1000;
  const dump = {}, b64 = async bl => { const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  dump.mp4 = await b64(MMFILM.last.blob);
  if (0 === 0) { const M = MMFILM.mix(), n = M.L.length, sr = MMFILM.sr(), buf = new DataView(new ArrayBuffer(44 + n * 4)), w = (o2, s) => { for (let i = 0; i < s.length; i++) buf.setUint8(o2 + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); buf.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); buf.setUint32(16, 16, true); buf.setUint16(20, 1, true); buf.setUint16(22, 2, true); buf.setUint32(24, sr, true); buf.setUint32(28, sr * 4, true); buf.setUint16(32, 4, true); buf.setUint16(34, 16, true); w(36, 'data'); buf.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { buf.setInt16(44 + i * 4, Math.max(-1, Math.min(1, M.L[i])) * 32767, true); buf.setInt16(46 + i * 4, Math.max(-1, Math.min(1, M.R[i])) * 32767, true); }
    dump.wav = await b64(new Blob([buf.buffer])); }
  window.__dump = JSON.stringify(dump); return o;
})();
