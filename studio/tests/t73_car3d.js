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
  o.status = $('mmf-st').textContent; o.car3d = !!(window.MMCAR3D && MMCAR3D.ready);
  const F = MMFILM.film ? MMFILM.film() : null; o.dur = F ? F.dur : null;
  // frames: one per scene + shots, drawn straight from the film
  const cv = $('mmf-cv'), shots = {}, times = F ? F.segs.filter(s => s.k === 'shot').map(s => (s.t0 + s.t1) / 2) : [];
  for (const k of [1, 4, 8, 12, 17, 20].filter(i => i < times.length)) { MMFILM.seek(times[k]); await sleep(150); shots['f' + k] = cv.toDataURL('image/jpeg', .85); }
  if (!o.car3d) { o.ok = false; o.why.push('3D car not ready'); }
  if (!window.__noExport) { const e0 = performance.now(); await MMFILM.exportMp4(); o.export_s = (performance.now() - e0) / 1000; const L = MMFILM.last; o.mp4 = { mb: L.size / 1048576, frames: L.frames, dur: L.dur, v: L.video, a: L.audio };
    const u = new Uint8Array(await L.blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); shots.mp4 = btoa(s); }
  window.__dump = JSON.stringify(shots); return o;
})()
