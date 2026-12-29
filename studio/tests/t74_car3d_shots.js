// v132 · quick frame check of every 3D car shot (no export): Driver & Billionaire (Telugu) -> build -> each of MMCAR3D.SHOTS drawn
// with a driver-line segment (both people), plus face / hand / roof checks from MMCAR3D.draw's return.
// run: MM_TIPS=0 MM_TTS_LOCAL=1 MM_MOBILE=1 MM_UA=android MM_DUMP=out.json python3 studio/tests/run.py index.html studio/tests/t74_car3d_shots.js shot.png 1280 720 900000
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), o = { ok: true, why: [], shots: {} };
  const story = await (await fetch('stories/film/own/driver_billionaire_te.txt')).text();
  await sleep(1200); MMFILM.open(); await sleep(1500);
  const set = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
  set('mmf-src', 'own'); await sleep(500); const t = $('mmf-own'); t.value = story; t.dispatchEvent(new Event('input', { bubbles: true })); await sleep(300);
  set('mmf-lang', 'te'); await sleep(800);
  const t0 = performance.now(); await MMFILM.build(); o.build_s = (performance.now() - t0) / 1000;
  o.car3d = !!(window.MMCAR3D && MMCAR3D.ready); const F = MMFILM.film(); o.dur = F.dur;
  const seg = F.segs.find(s => s.k === 'shot' && s.s.place === 'car' && !s.s.stop && Object.keys(s.actors).length >= 2);
  if (!seg) { o.ok = false; o.why.push('no car seg'); return o; }
  o.drv = seg.drv; o.names = Object.keys(seg.actors);
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const g = cv.getContext('2d'), out = {};
  const tt = (seg.t0 + seg.t1) / 2, lt = tt - seg.T0;
  for (const sh of MMCAR3D.SHOTS) { const r = MMCAR3D.draw(g, tt, { W: 1280, H: 720, shot: sh, drv: seg.drv, actors: seg.actors, lt, f: .5, ink: true });
    o.shots[sh] = r.info || null; out[sh] = cv.toDataURL('image/jpeg', .85); }
  // the film's own frames at each car shot
  const fc = $('mmf-cv'), cs = F.segs.filter(x => x.k === 'shot' && x.s.place === 'car'); o.film = [];
  for (const [i, x] of cs.entries()) { if (i % 3) continue; MMFILM.seek((x.t0 + x.t1) / 2); await sleep(150); const sh = MMCAR3D.shotFor(x.si, x.sh.who || '', x.sh.who && x.sh.who === x.drv); o.film.push(sh); out['film' + i + '_' + sh] = fc.toDataURL('image/jpeg', .85); }
  window.__shots = out; return o;
})()
