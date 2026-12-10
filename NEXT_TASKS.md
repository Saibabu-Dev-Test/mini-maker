# Mini Maker – next tasks (written 2026-12-09, after v48)

Read this first before continuing work on this repo. It holds what the owner asked for and the agreed design.
Status: **v49 built (2026-12-09)** – advanced models (body shapes + pro outfits incl. Military), 3D accessories, paid export, UPI/unlock-code system in `pay.js`, owner unlock. Still open: see "Still to do" at the bottom.

## Done in v49
- `pay.js` – all paid logic + config (UPI_ID, OWNER_EMAIL, GOOGLE_CLIENT_ID, prices, public key). **Test mode** while `UPI_ID` is empty: pay sheet shows "Test mode: unlock free".
- Advanced models in the character editor (Characters → bottom): **Body shape** presets Normal/Slim/Fat/Muscular/Bodybuilder/Curvy/Tall/Short + sliders Height, Weight, Belly, Muscle, Shoulders, Hips, Head size (₹150), **Pro outfits** Military (camouflage + helmet + boots), Police (khaki + peaked cap), Doctor (white coat), Chef (chef hat), Suit (tie) (₹300). Normal shape and no outfit stay free.
- 3D: shapes = per-region inflate in the body shader (uInfA/uInfB/uShp, metres → geometry via bindInfo) + bone offsets (upperarm = shoulders, thigh = hips) + holder Y scale (height) + Head scale. Camo = procedural noise on clothes (uCamo). Accessories glasses/cap/watch/bag now show in 3D; hats/tie carried by bones (`accessories()`, `placeAcc()` in mm3d.js).
- Export: price on the Export tab, Render asks for payment first (₹1,000/hour, min ₹50, max 3 h); advanced models used in the project must be unlocked before export.
- Owner: "Owner" button on Export tab → Owner panel. Owner = Google sign-in with saibabu8870@gmail.com (needs GOOGLE_CLIENT_ID) **or** the owner key imported once on the owner's phone (key file given privately to the owner, never in this repo). Owner panel makes unlock codes: device (8 chars) + item (`shapes`, `outfits`, `all`, `exp:<minutes>:<order>`).

## Where the code is
- `index.html` – the whole 2D editor (timeline, layers, music lane, drafts, MP4 export). Single file.
- `3d/mm3d.js` – 3D mode (three.js r170, rigged CC0 Quaternius humans, offscreen WebGL canvas composited into the 2D preview/export). Everything is a pure function of timeline time `t`.
- `3d/*.glb` – body_m / body_f / anims (CC0). Rebuild steps: `3d/tools/README.md`. Licences: `3d/LICENSES.txt`.
- `sw.js` – service worker, cache name `mm-v63` (as of v63). **Bump the cache name on every release**.
- `MiniMaker.apk` – Android wrapper of the Pages site. README links the release APK.
- Commit style: one commit per version, message `vNN: what changed`.

## Part 1 – 3D tasks to continue (open limits from v48)
1. **Real face expressions + lip-sync** – today expressions are only head pose + face colour. Add eyes/eyebrows/mouth (procedural meshes or decals on the head bone, or morph targets if a CC0 model with blendshapes is used). Expressions: happy, sad, angry, scared, surprised, laugh, cry. Lip-sync: mouth open/close driven by the clip's audio amplitude (Web Audio analyser for preview; pre-computed envelope for export so export = preview).
2. **Accessories in 3D** – glasses, cap, bag, watch currently don't show in 3D. Attach simple meshes to bones (head → glasses/cap, spine/shoulder → bag, hand_l → watch), colours from the existing 2D character settings.
3. **Clothes** – clothes are painted on the body; optional separate shirt/pant meshes later.
4. **Better gestures** – Wave, Clap, Point, Think, Shake hands, Kick, Celebrate, Cry, Laugh, Scared are only hand/head moves; Dodge is a roll, Fly is swimming in air, Pick up reaches table height. Use proper clips (more CC0 UAL clips via tools/retarget.mjs) where possible.
5. **Sharper export** – 1080p and close-ups are soft because WebGL renders at CAP_H (540 mobile / 720 desktop) and is upscaled. During export render 3D at the export resolution.
6. **Real phone test** – not tested on a real phone yet; check speed, lower SHADOW / CAP_H on slow devices.
7. Keep: first 3D use downloads ~3.1 MB, then works offline.

## Part 2 – Paid features (monetisation)
### Free vs advanced models
- **Free models**: the current CC0 characters and features stay free for everyone.
- **Advanced models**: users pay **₹150 to ₹300 per model/pack** (e.g. characters with real face expressions + lip-sync, accessories pack, HD export quality). Owner decides exact price per item; keep prices in one config object in code.
- **Advanced models must have multiple shape changes** (owner asked 2026-12-09): body shape options such as slim / normal / fat / muscular, tall / short, belly, shoulder and hip width, head and face shape, arm/leg thickness. Do it with sliders + presets per character, saved per project, same result in preview and export. Approach: per-bone scale on the Quaternius UE rig (spine/pelvis/thigh/upper-arm/head scale, with child scale compensation) and/or morph targets added in tools/build_body.mjs. Free models keep only the current fixed shapes.
- Status: **advanced models are NOT built yet** (only planned).

### Export pricing (by video duration)
- **₹1,000 per hour of video**, rounded up per minute (≈ ₹16.67/min), **minimum ₹50**, **3 hours = ₹3,000** (max length 3 h).
- Formula: `price = max(50, ceil(minutes * 1000 / 60))`.
- Show the price on the export screen before export starts.

### Owner gets everything free
- Owner Gmail: **saibabu8870@gmail.com** (same Gmail as this GitHub account).
- Built into the code, no secret code to type: app has "Sign in with Google" (Google Identity Services, works on a static site). Verify the Google ID token signature (RS256) in the browser with WebCrypto against Google's public keys (https://www.googleapis.com/oauth2/v3/certs), check `aud` = our client ID, `iss`, `exp`, `email_verified`, and `email === "saibabu8870@gmail.com"` → unlock all models + free export.
- Needs a Google OAuth **Client ID** (Google Cloud console → APIs & Services → Credentials → OAuth client, Web app, authorised JS origin `https://saibabu-dev-test.github.io`). Not created yet.

### Payment = UPI, must be safe from hacking
- **UPI ID: not given yet – owner will give it after all testing is final.** Keep it in one config constant `UPI_ID` (placeholder until then).
- No server, so payment can't be auto-verified. Safe flow:
  1. User taps Buy → app opens `upi://pay?pa=UPI_ID&pn=Mini%20Maker&am=AMOUNT&cu=INR&tn=ORDER_ID` (order id = device id + item + amount).
  2. User pays, enters the UPI transaction ID (UTR) in the app, app shares the request to the owner (share sheet / WhatsApp).
  3. Owner checks the UTR in his bank/UPI app, then in the app's **Owner panel** (only after owner Google sign-in) generates an **unlock code**.
  4. Unlock code = ECDSA P-256 signature over `deviceId|item|expiry` made with the owner's **private key**, which is kept only on the owner's phone (never committed to GitHub). The app has only the **public key** embedded, so nobody can make fake codes, and a code works only on that one device for that one item/export.
- Note: any client-only app can be patched by someone editing the APK/JS; this design stops fake codes and code sharing, which is the realistic risk.

## Order of work (suggested)
1. v49: pricing config + export price screen + UPI placeholder + unlock-code verify (public key) + owner panel + Google sign-in owner unlock.
2. v50: accessories in 3D + sharper export.
3. v51: face expressions + lip-sync (advanced/paid).
4. After owner testing: put real `UPI_ID`, Google Client ID, rebuild APK, bump `sw.js` cache.

## Still to do (after v49)
- Owner gives **UPI ID** after testing → set `UPI_ID` in pay.js (test mode turns off automatically). Optional `OWNER_WHATSAPP`.
- Create Google OAuth Client ID → set `GOOGLE_CLIENT_ID` (Google sign-in does not work inside the Android WebView APK; the owner key works everywhere).
- Face expressions + lip-sync, sharper 1080p export, better gestures, real-phone speed test (Part 1 items 1, 4, 5, 6).
- 2D mode: outfits only change 2D colours; shapes are 3D only.

## v50 (2026-12-09)
- 3D chosen = 3D only: no 2D people on top (main preview, People preview); People preview shows the person being made as a real 3D model.
- Music: big 🔊/🔇 button per track in the Music tab, "Mute all music" button, and a 🔊 button on each music bar in the timeline.
- Asked by owner: **auto-approve after payment** – needs a payment gateway (e.g. Razorpay/Cashfree UPI) + a tiny server (e.g. Cloudflare Worker) that checks the gateway's signature and returns the signed unlock code. Waiting for owner's decision/account.

## v51 (2026-12-09) Script tab
- New **Script** tab (+ 🎬 Script on Home): write SCENE: lines, `Name: dialogue`, `(actions)`. Telugu/Tenglish/English keywords understood.
- Make storyboard: per scene 3 suggested looks (place + sky) drawn as pictures with the characters, "More looks", place & sky pickers, clothes per character (and per scene), props suggested per scene, and every line with suggested shot + action.
- Build animation: scenes (3D env per scene, or 2D backdrops), characters placed and facing each other, dialogue in a **name title box**, per-line shots (`c.shots`), actions, props.
- Next ideas: 3D props (now props are 2D pictures), camera angle per line, music mood per scene, voice per character.

## v54 (asked 2026-12-09 13:18)
- Per-line body controls in Script cards: Hands (wave, point, fold, on hips, clap, raise), Head (nod, shake, tilt, look left/right/up/down), Legs (walk, run, sit, stand, kick, jump), Body (lean, turn, bow, dance). Combine with existing acts/proc in 3d/mm3d.js.
- Voice modulation per line/character: pitch, speed, emotion tone (happy faster/higher, sad slower/lower, angry louder), echo/robot/radio effects; apply to AI + recorded voices (resample + WebAudio).

## v55 (2026-12-09) Script build choices + voice mute/volume everywhere
- **Build animation asks what to do** (when the video already has something): Update only this scene (pick the scene), Update all scenes (whole story), Add as new scenes after the current video, Start a new project (current one is saved in Drafts first via `HSdrafts.fresh()`). Empty video → builds straight away.
- Each scene card in the Script tab has **🔄 Update this scene**.
- How: every built part is tagged with its script scene id `ssc` (characters, props, the scene's blank clip – `ssc` is saved in project/draft clips) and every built line with its script line id `sl`. Updating a scene removes only that scene's clip/characters/dialogue/voices, rebuilds it (AI voice only for that scene's lines) and shifts everything after it (chars, lines, objects, fx, drawings, SFX, music starts) by the length change. "Update all" replaces only this script's scenes (music, SFX, other clips kept); an old untagged video is replaced like before. Re-making the storyboard keeps scene/line ids, per-line volume/mute and recorded voices when the line text is the same.
- **Voice mute / volume** (preview = export, saved in drafts/projects):
  - per line: 🔊 Mute + volume slider in the Script line card, in the Dialogue list (People tab), and on the new **voice bars in the timeline audio lane** (🔊 button on the bar; tap the bar → Line volume, character mute + volume).
  - per character: "Mute this character's voice" + "Character voice volume" (People tab → Voice), and Mute voice + Voice volume on the Script character cards (also updates the built video).
  - global: **Mute all voices** + **Voice volume** in the Music tab (next to Mute all music) and in the Script tab bar; stored in `S.vox`.
  - Implementation: every voice source goes through its own GainNode (`HSvgain(l)` = global × character × line, 0 when any mute) into the master, which is what the export records; browser speech (preview only) uses the same volume.
- Tested headless (Chromium): sample script → build, update scene 2 only (scenes 1 & 3 kept, scene 3 moved later), add, update all, new project; master-bus loudness check: line muted = 0, 50% = half. Not tested on a real phone.

## v56 (2026-12-09) Real facial expressions
- 3D (`3d/mm3d.js`, `accessories()` part `face` + `faceAnim()`, table `FX`): the model's painted Eyes/Eyebrows meshes are hidden and replaced by procedural meshes carried by the Head bone: eye whites, iris + pupil + highlight that look around (slow wander + saccades; scared darts, sad/shy look down), upper and lower eyelids (skin coloured) that blink every ~3–4.6 s per character and narrow/close per expression, brows that lift and tilt, mouth = dark opening (lip-sync from voice + expression opening, teeth for laugh/happy/angry) + lip line that curves (smile/frown), tears running down for Crying, blush for Shy (light for Happy/Laughing).
- Expressions: Normal, Happy, Sad, Angry, Surprised, Crying, Laughing, Scared, Shy. Lip-sync still opens the mouth on top of the expression. All a pure function of timeline time → export = preview.
- 2D faces (`HSface`): eyes now have whites + pupils that look around and blink (per-character seed `pp.seed`), lid lines for Angry/Sad/Crying; existing brows/mouths/tears/blush kept.
- Tested headless (screenshots of all 9 expressions in 2D and 3D, extreme close-up). Not tested on a real phone; at mobile 3D resolution (540p cap) eyes are small – close-ups look best.
- Still open from Part 1: separate clothes meshes, better gesture clips, real-phone speed test.

## v57 (2026-12-09) Cartoon superpowers, real jumps, superhero flying
- New shared file `powers.js` (`window.MMPOW`): action groups, timing plans (`jplan` jumps, `fplan` flying, `pplan` stretch powers with overshoot + spring-back), script keywords, 2D fallbacks. All pure functions of the step's local time → export = preview. Cached by `sw.js`.
- **Powers**: Stretch punch, Stretch arms grab, Stretch legs tall, Stretch body, Squash & stretch face, Big head, Neck stretch, Eyes pop out (and spring back), Jaw drop, Bounce, Rubber snap, Inflate body. 3D: bone scale along the bone axis (+Y on this rig) with child compensation (hand/foot/head keep their size), feet kept on the ground when legs grow, whole-body squash/stretch through the holder (volume kept), inflate through the body-shape shader, eyes/jaw through the v56 face.
- **Jumps**: Jump (now a real arc with crouch, take-off squash, stretch in air, landing squash), Super jump (Incredibles style: leaves the top of the frame, comes back down, hard landing), Long jump (across the frame), Jump onto (lands 45 cm up, e.g. a box/table), Double jump (second jump with a flip), Bouncy jumps, Sky jump (into the sky, does not come back in that step). Landing dust puffs, vertical speed lines.
- **Sky powers**: Take off, Fly (real superhero pose: arm forward, other arm back, legs straight; tilts about the hips, crosses the frame; replaces the old swim-in-air Fly), Hover, Land, Fly punch (stretching arm), Fly stretch. While flying: clouds scroll past behind the characters and speed lines trail; drawn on the frame so they are in the export.
- Where: People tab → new groups Powers / Jumps / Sky powers (and the timeline "Add at playhead" quick actions); Script line Action pickers (⚡/🦘/🦸); Script keywords English + Telugu/Tenglish (jump, egiri, duku, dookudu, fly, egaru, aakasam, sky, saagu, pedda tala, kallu bayataki, noru teri, ubbu/balloon, take off, land …). Power lines get enough time (super jump / fly ≈ 4 s, others ≈ 2.5 s).
- 2D mode: no bones, so stretch powers keep a standing pose; jumps and flying lift the 2D figure along the same arc.
- Tested headless with screenshots of every power/jump/fly at several times; no console errors. Not tested on a real phone (heavier: extra effects per frame are cheap 2D shapes).
- Ideas left: camera following a flyer, cape mesh, shadows of objects for "Jump onto" at real object height, 2D stretch drawing.

## v58 (2026-12-09) Per-line body controls + voice modulation (the planned v54 items)
- **Script line cards → 🕺 Body**: Hands (wave, point, fold arms, hands on hips, clap, raise), Head (nod, shake, tilt, look left/right/up/down), Legs (walk, run, sit, stand up, kick + all jumps from v57), Body (lean, turn, bow, dance). Legs become the line's main step; Hands/Head/Body are layered on top for the whole line (stored on the built character as `c.bp`, drawn by `bodyLayer()` in 3D; 2D gets head nod/tilt/shake, lean/bow and dance sway). An Action plus Legs: hand actions (Wave/Hi/Point/Clap) still play as the Hands layer.
- **Voice change per line** (Script card → 🎚 Voice change; also Pitch/Tone/Effect selects in the People tab Dialogue list): pitch (±12 st), speed (0.5–2×), emotion tone (None / Auto from the line's expression / Happy higher+faster / Sad lower+slower / Angry louder / Scared higher+faster with tremble / Surprised), effect (character's, none, echo, robot, radio, deep, chipmunk).
- **Voice change per character**: People tab (existing pitch/speed/effect) and Script character cards (🎚 Voice change → built characters).
- Applied to AI (Piper) voices and recorded/uploaded voices through one plan (`HSvplan(l)`: pitch shift by granular resampling, speed + effect in the Web Audio chain, tone gain in the voice gain) → same in preview and export (export records the master). AI voices keep only the user's offsets, not the voice-type default pitch (Piper already speaks that type). Script ▶ preview plays with the change.
- Tested headless: plan maths and a 300 Hz test tone came out at 355 Hz for +3 st line, happy tone, char −2 st ×1.1 (expected ≈347 Hz, within FFT bin); Body layer raises hands/tilts head in 3D; no console errors. Not tested on a real phone or by ear.

## Still open (after v58)
- Owner: real `UPI_ID`, Google OAuth Client ID, rebuild the APK (`MiniMaker.apk` is older than v55).
- Real-phone test of v55–v58 (speed with 3D faces + powers, audio mute/volume during MP4 export on Android WebView).
- Separate clothes meshes, more CC0 gesture clips, camera following a flyer, cape, 2D stretch drawing.

## v59–v61 (2026-12-09)
- v59: mute icon on each video clip in the timeline (music bars had one since v50); music mute is undoable.
- v60: **Pro mode** (`pro.js`, Pro button in the top bar). Landscape: preview left, tool column right, timeline at the bottom. Keyframes (`chars[i].kf` / `objs[i].kf`: x/y offset %, scale, rotate °, opacity; times relative to the layer start; ease lin/in/out/io/hold), camera keys (`S.v3.ck`: zoom/height/orbit; 3D camera, 2D pan/zoom), graph editor, Pro layers = objects with `type: "pro_*"` and settings in `ob.pa` (particles, VFX, lights, vignette, colour grade). Hooks: `HSpro.pre/post` in `render()`, `HSproCam`/`HSproLights` read by `3d/mm3d.js`. Out of scope: modelling, sculpting, rigging, real particle physics.
- v61: bug fixes (sharp 3D export at export size, WebM Infinity duration, lip-sync vs voice speed, edge teleport, last-frame expression, voice seek/latency, leaks, 4K check), bundled Noto Indic fonts (`fonts/`, OFL), **Content language** per project (`lang.js`, `S.lang`; UI stays English).

## v62 (2026-12-09) Hero costumes, 21 hero/cartoon VFX presets, Quick draft export
- **Hero costume** (free, not in pay.js): People tab → character editor → "Hero costume (free)": Hero suit (suit colour + gloves/boots/belt colour), chest emblem (star, bolt, diamond, shield, circle, letter with 1–2 chars) + emblem colour, cape + cape colour, mask (eye mask / full mask) + mask colour. Stored on the look (`c.o.suit`, `suitCol`, `suitAcc`, `emblem`, `embTxt`, `embCol`, `cape`, `capeCol`, `mask`, `maskCol`), so projects (.hsp.json), drafts, undo and export carry it.
  - 3D (`3d/mm3d.js`): suit paints body regions (gloves = hand, knee boots = calf + foot); emblem = canvas-texture plane on `spine_03` at the chest (front profile from `bindInfo().prof`); cape = 9×17 cloth sheet re-shaped every frame by `capeAnim()`; it is pinned at the shoulders (follows `spine_03` position) but hangs in the body/root frame (`pinMat()`, follows yaw and flying pitch), angle and ripple from the step (`capeOf()`: idle hang, walk, run, jump, fly trails along the body), never goes inside the back (`capeProf()`: bind-pose back profile carried by `spine_03` / `pelvis`). Eye mask = open cylinder band on the Head bone with a canvas alpha texture (eye holes at the v56 eye positions). Full mask = head region painted mask colour, hair/brows hidden, v56 eyes/mouth stay.
  - 2D (`hero.js` → `drawPerson` hooks in index.html): `MMHERO.look2d` (suit = long sleeves, pants, boots; full mask = head in mask colour, no hair), `cape2d` (behind the figure; trails behind in side view, sheet in front/back view; flow from the 2D pose: idle / walk / run / jump / fly), `emblem`, `mask2d`. Capes sway with timeline time (`MMHERO.t`, set in `render()`).
- **21 VFX presets** (`hero.js`, drawn through the v60 Pro layer system in `pro.js`): Energy blast, Laser eyes, Power aura, Shield bubble, Lightning, Fireball, Ice blast, Shockwave, Speed trail, Teleport poof, Smoke puff, Dizzy stars, Impact text (one-tap POW!/BAM!/BOOM!, also ZAP!/WHAM!/KAPOW! in Layer), Sweat drops, Anger vein, Heart pop, Sparkle, Ground crack, Portal, Magic swirl, Confetti burst. Each is an object `type: "pro_hx_<id>"` with `ob.pa` (col, size, spd, int, dir auto/r/l, fol = character uid, txt). With `pa.fol` it follows the character (hand / eyes / head / chest / feet anchors from `charAt`, facing decides beam direction); without, it sits at the object's X/Y. Pure functions of timeline time → preview = export. Timeline bars, trim, split, duplicate, undo, keyframes (Pro Keys) work like other Pro layers.
  - Where: Pro mode → new **Hero FX** tab (follows the selected character), People tab → "Hero VFX · at playhead" (follows the character being edited), timeline character box (Add at playhead) → "Hero VFX on this character". Pro → Layer tab shows Size / Speed / Strength / Colour / Direction / Text / Follow for these layers.
- **Quick draft export** (Export tab → "Quick draft (480p)"): 854×480 (16:9), captured at 15 fps, 1.2 Mbps, frames drawn at most 15/s, 3D rendered at preview resolution (`S.draft` makes `capFor()` use `CAP_H`), yellow **DRAFT** mark top-left, file `MiniMaker-DRAFT-….mp4/webm`, dialog title "Your DRAFT is ready". Free: it does not go through the export price / advanced-model unlock (the Render button still does). Still real-time like the normal export (MediaRecorder), it is just lighter.
- `sw.js` cache `mm-v62`, `hero.js` added to the cache list.
- Tested headless (Playwright + Chromium, SwiftShader WebGL): two hero characters (blue suit + star + cape + eye mask walking; red suit + bolt + black cape + full mask flying) in 3D and 2D, front / side / back / three-quarter and close-ups; all 21 presets rendered in 3D and 2D on a followed character plus a fixed-spot one (contact sheets checked); Pro Hero FX tab, People tab and timeline buttons add layers; Layer tab shows Follow; same frame rendered twice = identical pixels for every preset (2D and 3D); project snapshot → restore keeps costume fields and effect layers; Quick draft exported a 854×480 MP4 with costume, cape, VFX and DRAFT mark; plain (no costume) characters unchanged; no console errors.
- Open / not done: not tested on a real phone or by eye in motion (only stills); cape is a single sheet without real cloth physics (no collision with arms/legs, legs can poke through on big kicks/runs); 2D cape does not follow the upper-body bend; effect anchors use the 2D figure's points, so in 3D with camera orbit/zoom keys a follow effect can drift off the 3D body; Script tab keywords for costumes/VFX not added; draft export still runs in real time (a faster-than-real-time encoder would need WebCodecs).

## v63 (2026-12-10) Script does only what it writes, contextual Pro studio, clip tap = that clip's options
Owner's rule for this release: "unnadanni perfect ga pettu" – no new tools, polish the existing ones, show options only for the item the user tapped.
- **Script actions = only written actions** (`script.js`, `powers.js`). Body actions/powers come only from stage directions: action lines `(Ravi jumps)`, `(…)` / `[…]` / `*…*` inside a dialogue line (`Ravi: (jumps) Yay!`, stored as `it.dir` and shown as "Stage direction" on the card, removed from the spoken text), `Name (jumping): …`, or the card's Action / Body pickers. Dialogue words never trigger actions any more ("Wow", "Enduku", "saagu", "akasam", "grabs", "jump ante istam" …). Keywords are now whole words / verb forms (Tenglish `\b`, Telugu verb stems at a word start): "enduku" ≠ "duku", "grab" is not Stretch arms, "sky/akasam" alone is not Fly, "saagu" alone is not Stretch. An action line with no known action plays nothing (no default Wave). Old saved storyboards are re-read once (`ST.av = 63`); Action picks the user made (`actU`) are kept. Expressions (face) are still suggested from the line's words; they are not body actions.
- **Pro studio** (`studio.js`, API `window.MMSTUDIO`, uses `window.MMPRO` exported by `pro.js`): the Pro button opens a full-screen studio (portrait and landscape) with the editor's own preview canvas moved in (no second renderer → same smoothness, export unchanged), its own ▶ and scrubber (◆ marks of the current item's keys on it), a **Work on** picker (characters, objects, effect layers, 🎥 Camera, or "＋ Add a light, particles or effect"), **Done** (keeps the session as one undo step) and **←** (restores the project exactly as it was when the studio opened; Escape = ←). Only the tabs of the picked item are shown, each with a one-line help: character = Keys, Graph, Hero FX; effect layer = Layer (colour/size/speed/strength/direction), Keys, Graph; ready-made object = Keys, Graph; camera = Keys, Graph (zoom/height/orbit shots); nothing picked = Lights, Particles, VFX (add a layer). The old landscape "Pro mode" layout is no longer switched on (the stale `mm-pro` setting is cleared).
- **Contextual entry**: tapping a character bar → its box has "✦ Keys & Hero FX"; an effect layer bar → "✦ Colour · size · speed"; a ready-made object → "✦ Animate (keys)". Each opens the studio on that item only (`clipopts.js`).
- **Clip tap** (`clipopts.js`): the clip sheet shows the basics (split, duplicate, move, delete, replace, trim) plus only the option groups that fit that clip – Blank Scene: Background, Colour, Transition; photo: Position & size, Crop, Colour, Transition; video: Position & size, Speed & sound, Crop, Colour, Transition. One group opens at a time. Mute / Freeze frame show only for videos. The sheet went from ~1600 px to ~280 px tall.
- `index.html`: `window.HSundo` (snapshot / flush / commit / cancel) for the studio session; app version label v63; `studio.js` + `clipopts.js` loaded after `pro.js` and cached by `sw.js` (`mm-v63`).
- Tested headless (Playwright Chromium, 412×915 phone viewport, 2D and 3D): dialogue words gave no actions, written "(jumps)", "(Ravi dookadu)", "(రవి దూకాడు)", "[waves]", "(flying)" gave Jump / Wave / Fly; sample script built with Ravi = Wave + Jump only; clip tap groups per kind; studio: keys at two times interpolate (character x 86→230→374 px), ← discarded keys and an added Snow layer, Done kept keys as one undo step (undo/redo checked), camera keys, play + scrubber, contextual buttons and tab filtering; no console errors. Screenshots in the build workspace only (not committed). Not tested on a real phone.

## v64 (2026-12-10) Undo / Redo inside the Pro studio
Owner: "Pro lo kuda undo redo button undali".
- `studio.js`: ↶ Undo and ↷ Redo icon buttons in the studio header (next to Done), disabled when there is nothing to undo/redo in this studio session. They undo/redo every change made in the studio: keys (sliders, graph drags, ease, delete/clear keys), layer settings, added/removed layers, Hero FX, camera keys. Ctrl+Z / Ctrl+Shift+Z (and Ctrl+Y) work inside the studio too. After an undo/redo the same "Work on" item is picked again (or "＋ Add …" when it no longer exists) and the open tab is kept. On phone portrait (≤520 px) the "Pro studio" title is hidden so Work on + ↶ ↷ + Done fit.
- `index.html` undo engine (`window.HSundo`): the studio session uses the editor's own undo/redo stacks with a floor at the state the studio opened with (`begin(n)` / `end()`, `undo()` / `redo()`, `rsize()`, hooks `onSync` / `onStep`). The redo stack is cleared when the studio opens, so redo only replays session steps. Done still folds the whole session into ONE main undo step (`commit`), ← / phone back / Escape still discard everything (`cancel`). Empty key sets (`kf: {}` / camera `ck: {}` created just by picking an item) no longer count as a change, so no invisible undo steps.
- `sw.js` cache `mm-v64`; app version label v64.
- Tested headless (Playwright Chromium, 412×915): 3 changes (key, key, Snow layer) → undo 2 → redo 1 gave the right state and button states; undo stops at the session start (button disabled, Ctrl+Z there does nothing); Ctrl+Z / Ctrl+Shift+Z; a new change after undo disables redo; Done = one main undo step (main undo/redo checked); ← and phone back discard; main undo works normally after the studio closes; camera key, Hero FX add and Layer setting (size) undo/redo; no console errors. Not tested on a real phone.

## Still open (after v64)
- Real-phone test (Realme RMX5116) of the studio, preview speed with 3D + effects, Android back button inside the APK WebView (back key is wired through `history.pushState` + `popstate` = ←, verified only in desktop Chromium).
- Particles (rain, snow …) have no Direction setting (only Hero FX layers do); wind/direction for particles would be a new control, so not added.
- There is no camera bar on the timeline; camera shots are animated in the studio (Work on → Camera).
- Owner items from before: real `UPI_ID`, Google OAuth Client ID, rebuild `MiniMaker.apk` (older than v55); cape cloth physics; follow effects can drift with 3D camera keys; Script keywords for costumes/VFX.
