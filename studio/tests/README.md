# 3D Studio tests (headless Chromium, run from the repo root)
Setup once: `pip install playwright && python3 -m playwright install chromium` (on ARM Linux extra libs may be needed via LD_LIBRARY_PATH).
- Node maths test: `node studio/tests/polymesh_node.mjs` (every "bad" must be 0).
- Browser: `python3 studio/tests/run.py <page> <test.js> <screenshot.png|-> [w h]`
  - `python3 studio/tests/run.py index.html studio/tests/t0_main_app.js -` – main tabs + 3D Studio opens/closes
  - `python3 studio/tests/run.py studio/index.html studio/tests/t1_shell.js shot.png` – undo/redo, duplicate, parent, drafts, file round trip
  - `... t2_sculpt.js` sculpt brushes + undo in sculpt mode; `... t3_look_scene.js shot.png 1280 760` cinematic scene; `... t3_panels.js` every tab; `... t4_anim.js` keys/easing/path/character/rig/export; `... t5_vfx.js shot.png 1280 760` all effects (same time = same pixels); `... t5_phys.js` fall/bounce/shatter bake.
Pass = RESULT values make sense and "ERRORS/WARN: 0". Look at the screenshot.
- Main editor HQ export (v79): `python3 studio/tests/run.py index.html studio/tests/t12_hqexport.js shot.png` – 3D scene + dialogue + music, frame-by-frame MP4 at 1080p: frames = duration×30, audio track starts where the music does, export panel, Stop, Baseline-only H.264 fallback, no-WebCodecs → old recorder.
- v97 always-landscape / splash / cache-first sw / no auto reload: `MM_MOBILE=1 python3 studio/tests/run.py index.html studio/tests/t30_v97.js shot.png 915 412` (and `412 915`, `1280 720`); uses `window.__offline(on)` from run.py.
- v111 Free vs Pro paywall: `MM_FREE=1 MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t45_v111.js shot.png 915 412` (and `412 915`). Note: since v111 run.py / run2.py start every test as a test-mode Pro user; `MM_FREE=1` starts as a free user.
- v112 MediaPipe loader (empty files from the server, poisoned caches, upgrade, Retry, update-first): `MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t46_v112.js shot.png 915 412` (and `412 915`, ~1.5 min). Since v112 run.py serves with `studio/tests/srv.py` (same files + `/__ctl` test controls, `Cache-Control: no-cache`).
