/* Mini Maker Studio - final render (v72): frame-by-frame OFFLINE render at the full chosen size (1080p / 1440p / 4K),
   not real time. Each frame: set the timeline time (keys, paths, actions, VFX, physics bake), render the cinematic post
   chain (tone mapping, GTAO, depth of field, bloom, grade, LUT, grain, letterbox) at full size - in tiles when the GPU
   cannot draw the whole frame at once - and average sub-frames for motion blur. Video: WebCodecs H.264 + mp4-muxer
   (MIT) when the browser has it (4K encoder check with a 1440p/1080p fallback), else a WebM through MediaRecorder paced
   frame by frame. Progress + Cancel. Then Download, or Send to the Mini Maker video timeline.
   Also: Send to scene - the model (GLB) goes to the editor and stands in the 3D story sets (rendered in the MP4 export). */
import ST from './app.js';
import { GLTFExporter } from './lib/addons.js';
const THREE = ST.THREE, el = ST.el;
const R = ST.renderer;

const RES = { 1080: [1920, 1080], 1440: [2560, 1440], 2160: [3840, 2160] };
const RS = ST.rset = { res: 1080, fps: 30, mb: 0, shutter: 0.5, from: null, to: null, ao: true, cam: '', fmt: 'mp4', tiles: 'auto' };
ST.on('save', P => { P.rset = Object.assign({}, RS); P.renders = RENDERS.slice(-50); });
/* v111: 3D Studio is free to use and render; DOWNLOADING a rendered video needs Pro or a ₹99 unlock for that one video
   (MMPay.needVideo). Each render gets a stable video id = hash of the scene + render settings, kept with the render and
   in the project (P.renders), so the same video downloads again without paying again (also after re-rendering it). */
const RENDERS = [];
ST.on('load', P => { RENDERS.length = 0; (P.renders || []).forEach(r => RENDERS.push(r)); });
const PAY = () => { try { if (window.parent && window.parent !== window && window.parent.MMPay) return window.parent.MMPay; } catch (e) {} return window.MMPay || null; };
async function videoId(opt, W, H, fps, a, b) {
  const P = JSON.parse(JSON.stringify(ST.serialize()));
  ['time', 'sel', 'rset', 'renders', 'name'].forEach(k => { delete P[k]; });
  const cams = ST.objects().some(o => o.isPerspectiveCamera); if (cams) delete P.view; // the view only matters with no scene camera
  const key = JSON.stringify({ P, W, H, fps, a: Math.round(a * 1000), b: Math.round(b * 1000), mb: +opt.mb || 0, sh: +opt.shutter || 0, ao: !!opt.ao, cam: opt.cam || '', fmt: opt.fmt });
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
  for (let i = 0; i < 10; i++) s += A[h[i] % 32];
  return s;
}
// ⬇ Download of a rendered video: free for Pro / owner / a video already unlocked, else the ₹99 pay sheet first
ST.downloadRender = function (r) {
  if (!r || !r.blob) return;
  const pay = PAY(), go = () => ST.download(r.blob, r.name);
  if (!r.vid || !/^video\//.test(r.blob.type || '') || !pay) return go();
  pay.needVideo(r.vid, ok => { if (ok) go(); });
};
ST.on('load', P => { Object.assign(RS, { res: 1080, fps: 30, mb: 0, shutter: 0.5, from: null, to: null, ao: true, cam: '', fmt: 'mp4', tiles: 'auto' }, P.rset || {}); });

// v77: High profile first, then Main and Baseline (many phone encoders only take Baseline / Main)
const CODEC = {};
function H264(w, h) { return CODEC[w + 'x' + h] || (w * h > 2560 * 1440 ? 'avc1.640034' : w * h > 1920 * 1080 ? 'avc1.640033' : 'avc1.640028'); }
async function encOK(w, h, fps) {
  if (!window.VideoEncoder || !VideoEncoder.isConfigSupported) return false;
  const lv = w * h > 2560 * 1440 ? '34' : w * h > 1920 * 1080 ? '33' : '28';
  for (const c of ['avc1.6400' + lv, 'avc1.4D40' + lv, 'avc1.42E0' + lv, 'avc1.42001f']) {
    try { const r = await VideoEncoder.isConfigSupported({ codec: c, width: w, height: h, bitrate: bitrate(w, h), framerate: fps }); if (r && r.supported) { CODEC[w + 'x' + h] = c; return true; } } catch (e) {}
  }
  return false;
}
function bitrate(w, h) { return w * h >= 3840 * 2160 ? 40e6 : w * h >= 2560 * 1440 ? 20e6 : 12e6; }
// the largest frame this GPU draws in one go (bigger frames are drawn in tiles)
function maxTile() { const gl = R.getContext(); const m = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0]); return Math.min(m, ST.isTouch ? 2048 : 4096); }

function renderCam() {
  const c = (RS.cam && ST.byId(RS.cam)) || (ST.renderCam && ST.renderCam());
  if (c) return c;
  const v = ST.vcam.clone(); return v; // no scene camera: use the current view
}
/* one full-size frame drawn into the 2D canvas `out` (W x H) */
let pipe = null, pipeKey = '';
function drawFrame(cam, W, H, out, tile) {
  const tw = Math.min(W, tile), th = Math.min(H, tile), nx = Math.ceil(W / tw), ny = Math.ceil(H / th);
  const g = out.getContext('2d');
  const key = tw + 'x' + th;
  if (!pipe || pipeKey !== key) { if (pipe) pipe.dispose(); pipe = ST.createPipeline(R, tw, th); pipeKey = key; }
  R.setPixelRatio(1); R.setSize(tw, th, false);
  cam.aspect = W / H; cam.updateProjectionMatrix();
  const L = ST.look, aoKeep = L.ao.on; if (!RS.ao) L.ao.on = false;
  for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
    const x = ix * tw, y = iy * th, w = Math.min(tw, W - x), h = Math.min(th, H - y);
    if (nx * ny > 1) cam.setViewOffset(W, H, x, y, tw, th); else cam.clearViewOffset();
    pipe.render(cam, nx * ny > 1 ? { offset: [x / W, 1 - (y + th) / H, tw / W, th / H], fullW: W, fullH: H, fullAspect: W / H, seed: Math.floor(ST.time * 997) } : { seed: Math.floor(ST.time * 997) });
    g.drawImage(R.domElement, 0, 0, w, h, x, y, w, h);
  }
  cam.clearViewOffset(); L.ao.on = aoKeep;
}
let cancel = false, lastBlob = null, lastName = '', lastVid = '';
const RETRY = {};
// v77: when the phone's MP4 encoder fails part way, render again as WebM (MediaRecorder) instead of failing
ST.renderVideo = async function (opt) {
  let r = await renderOnce(opt);
  if (r === RETRY) { ST.toast('MP4 encoder failed on this phone · making WebM instead', 5000); r = await renderOnce(Object.assign({}, opt || {}, { fmt: 'webm' })); }
  return r === RETRY ? null : r;
};
async function renderOnce(opt) {
  opt = Object.assign({}, RS, opt || {});
  if (ST.rendering) return null;
  let [W, H] = RES[opt.res] || RES[1080];
  const fps = +opt.fps || 30;
  const a = opt.from != null ? +opt.from : ST.frameStart / ST.fps, b = opt.to != null ? +opt.to : ST.frameEnd / ST.fps;
  const N = Math.max(1, Math.round((b - a) * fps));
  let useWC = opt.fmt === 'mp4' && await encOK(W, H, fps);
  if (opt.fmt === 'mp4' && !useWC && window.VideoEncoder) { // 4K / 1440p encoder check with fallback
    for (const r of [1440, 1080]) { if (RES[r][1] < H && await encOK(RES[r][0], RES[r][1], fps)) { ST.toast('This phone cannot encode ' + opt.res + 'p MP4 · rendering ' + r + 'p', 5000); [W, H] = RES[r]; useWC = true; break; } }
  }
  let vid = '';
  if (opt.fmt !== 'png') { try { vid = await videoId(opt, W, H, fps, a, b); } catch (e) { vid = ''; } }
  cancel = false; ST.rendering = true; ST.playing = false;
  const keepT = ST.time, keepPR = R.getPixelRatio(), keepSel = ST.sel, keepMode = ST.mode;
  if (ST.mode !== 'object') ST.setMode('object');
  ST.select(null); ST.setHelpersVisible(false); ST.grid.visible = false;
  const cam = renderCam(), tile = opt.tiles === 'auto' ? maxTile() : +opt.tiles;
  const frame = document.createElement('canvas'); frame.width = W; frame.height = H;
  const acc = document.createElement('canvas'); acc.width = W; acc.height = H; const ag = acc.getContext('2d');
  let muxer = null, enc = null, rec = null, track = null, chunks = [], fallbackMime = '';
  const t0 = performance.now();
  try {
    if (ST.physStale && ST.physStale() && ST.bakePhysics) { ST.busy(true, 'Baking physics…', 0, () => { cancel = true; }); await ST.bakePhysics(true); }
    if (opt.fmt === 'mp4' && useWC) {
      const { Muxer, ArrayBufferTarget } = await import('./lib/mp4.js');
      muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: fps }, fastStart: 'in-memory' });
      let encErr = null;
      enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { encErr = e; } });
      enc.configure({ codec: H264(W, H), width: W, height: H, bitrate: bitrate(W, H), framerate: fps, latencyMode: 'quality' });
      enc._err = () => encErr;
    } else if (opt.fmt !== 'png') {
      fallbackMime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
      if (!window.MediaRecorder) throw new Error('This browser cannot make videos');
      const st = acc.captureStream(0); track = st.getVideoTracks()[0];
      rec = new MediaRecorder(st, { mimeType: fallbackMime || undefined, videoBitsPerSecond: bitrate(W, H) }); rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; rec.start();
    }
    const pngs = [];
    for (let f = 0; f < N; f++) {
      if (cancel) break;
      const t = a + f / fps, S = opt.mb > 1 ? +opt.mb : 1;
      for (let s = 0; s < S; s++) {
        const ts = t + (S > 1 ? (s / S - 0.5) * opt.shutter / fps : 0);
        ST.setTime(Math.max(a, ts)); drawFrame(cam, W, H, frame, tile);
        if (s === 0) { ag.globalAlpha = 1; ag.drawImage(frame, 0, 0); } else { ag.globalAlpha = 1 / (s + 1); ag.drawImage(frame, 0, 0); }
      }
      ag.globalAlpha = 1;
      if (enc) {
        if (enc._err()) throw enc._err();
        const vf = new VideoFrame(acc, { timestamp: Math.round(f * 1e6 / fps), duration: Math.round(1e6 / fps) });
        enc.encode(vf, { keyFrame: f % (fps * 2) === 0 }); vf.close();
        while (enc.encodeQueueSize > 4) await ST.sleep(5);
      } else if (rec) { track.requestFrame && track.requestFrame(); await ST.sleep(1000 / fps); }
      else if (opt.fmt === 'png') pngs.push(await new Promise(r => acc.toBlob(r, 'image/png')));
      const el2 = (performance.now() - t0) / 1000, left = el2 / (f + 1) * (N - f - 1);
      ST.busy(true, 'Rendering ' + W + '×' + H + ' · frame ' + (f + 1) + ' / ' + N + ' · ~' + Math.ceil(left) + ' s left', (f + 1) / N, () => { cancel = true; ST.busy(true, 'Stopping…', (f + 1) / N); });
      if (f % 2 === 0) await ST.sleep(0);
    }
    let blob = null, name = (ST.$('pname').value || 'studio').replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-') + '-' + H + 'p';
    if (cancel) { if (enc) try { enc.close(); } catch (e) {} if (rec && rec.state !== 'inactive') rec.stop(); ST.toast('Render cancelled'); return null; }
    if (enc) { await enc.flush(); enc.close(); muxer.finalize(); blob = new Blob([muxer.target.buffer], { type: 'video/mp4' }); name += '.mp4'; }
    else if (rec) { await new Promise(r => { rec.onstop = r; rec.stop(); }); blob = new Blob(chunks, { type: fallbackMime || 'video/webm' }); name += /mp4/.test(fallbackMime) ? '.mp4' : '.webm'; }
    else if (opt.fmt === 'png') { blob = pngs[0]; name += '.png'; }
    if (!blob) vid = '';
    if (vid && !RENDERS.some(x => x.vid === vid)) { RENDERS.push({ vid, name, w: W, h: H, frames: N, at: Date.now() }); try { ST.saveDraft && ST.saveDraft(); } catch (e) {} }
    lastBlob = blob; lastName = name; lastVid = vid;
    ST.toast('Rendered ' + N + ' frame' + (N > 1 ? 's' : '') + ' in ' + Math.round((performance.now() - t0) / 1000) + ' s', 4000);
    return { blob, name, w: W, h: H, frames: N, vid, encoder: enc ? 'webcodecs-h264' : rec ? 'mediarecorder' : 'png' };
  } catch (e) {
    if (enc && !cancel && window.MediaRecorder) { console.warn('mp4 encoder', e); try { enc.close(); } catch (e2) {} return RETRY; }
    console.warn(e); ST.toast('Render failed: ' + (e.message || e), 6000); return null;
  }
  finally {
    ST.rendering = false; ST.busy(false);
    if (pipe) { pipe.dispose(); pipe = null; pipeKey = ''; }
    ST.grid.visible = true; ST.setHelpersVisible(true);
    R.setPixelRatio(keepPR); const { w, h } = ST.size(); R.setSize(w, h, false); ST.vcam.aspect = w / h; ST.vcam.updateProjectionMatrix();
    ST.setTime(keepT); if (keepSel && keepSel.parent) ST.select(keepSel); if (keepMode !== 'object') try { ST.setMode(keepMode); } catch (e) {}
    ST.dirty();
  }
}
ST.renderStill = async function (keep) {
  const r = await ST.renderVideo({ fmt: 'png', from: ST.time, to: ST.time + 1 / (+RS.fps || 30), mb: 0 });
  if (r && !keep) ST.download(r.blob, r.name); // v77: the shelf / menu Still used to render and then save nothing
  return r;
};
function sendClip(blob, name) {
  if (!blob) return;
  const file = new File([blob], name, { type: blob.type });
  if (window.parent && window.parent !== window) { window.parent.postMessage({ mmstudio: 'clip', file }, '*'); ST.toast('Sent to the video timeline'); }
  else ST.download(blob, name);
}

/* ---------- Send to scene: model -> Mini Maker 3D story sets ---------- */
ST.glbBlob = async function (onlySel) {
  const target = onlySel && ST.sel ? ST.sel : ST.root, hidden = [];
  ST.setHelpersVisible(false);
  if (!onlySel) ST.objects().forEach(o => { const ty = o.userData.st.type; if ((ty === 'light' || ty === 'camera' || ty === 'vfx' || ty === 'path') && o.visible) { o.visible = false; hidden.push(o); } });
  try { const res = await ST.gltfParse(GLTFExporter, target, { binary: true, onlyVisible: true, maxTextureSize: 2048 }); return new Blob([res], { type: 'model/gltf-binary' }); }
  finally { hidden.forEach(o => { o.visible = true; }); ST.setHelpersVisible(true); }
};
ST.sendToScene = async function (onlySel) {
  ST.busy(true, 'Preparing the model…', 0.4);
  try {
    const blob = await ST.glbBlob(onlySel), nm = (onlySel && ST.sel ? ST.sel.userData.st.name : ST.$('pname').value || 'Studio set').slice(0, 40);
    if (blob.size > 25e6) { ST.toast('Model is too big for the story scenes (' + Math.round(blob.size / 1e6) + ' MB, max 25 MB)', 5000); return; }
    if (window.parent && window.parent !== window) { window.parent.postMessage({ mmstudio: 'model', file: new File([blob], nm + '.glb', { type: 'model/gltf-binary' }), name: nm }, '*'); ST.toast('Sent to the 3D story scenes'); }
    else ST.download(blob, nm + '.glb');
  } catch (e) { ST.toast('Send failed: ' + e.message, 5000); } finally { ST.busy(false); }
};
ST.menuItems.push(['🎬 Send model to story scenes', () => ST.sendToScene(false)]);

/* ---------- Render tab ---------- */
ST.addTab('render', 'Render', function (p) {
  const b = ST.ui.sec(p, 'Final render (frame by frame, full quality)');
  const cams = ST.objects().filter(o => o.isPerspectiveCamera);
  ST.ui.select(b, 'Camera', [['', cams.length ? '(render camera)' : '(current view)']].concat(cams.map(c => [c.userData.st.id, c.userData.st.name])), () => RS.cam, v => { RS.cam = v; });
  ST.ui.select(b, 'Resolution', [['1080', '1080p · 1920×1080'], ['1440', '1440p · 2560×1440'], ['2160', '4K · 3840×2160']], () => String(RS.res), v => { RS.res = +v; });
  ST.ui.select(b, 'Frame rate', [['24', '24 fps (film)'], ['25', '25 fps'], ['30', '30 fps'], ['60', '60 fps']], () => String(RS.fps), v => { RS.fps = +v; });
  ST.ui.num(b, 'From (s)', () => RS.from != null ? RS.from : ST.frameStart / ST.fps, v => { RS.from = Math.max(0, v); }, { step: 0.1 });
  ST.ui.num(b, 'To (s)', () => RS.to != null ? RS.to : ST.frameEnd / ST.fps, v => { RS.to = Math.max(0.05, v); }, { step: 0.1 });
  ST.ui.select(b, 'Motion blur', [['0', 'Off'], ['4', '4 samples'], ['8', '8 samples (slow)']], () => String(RS.mb), v => { RS.mb = +v; });
  ST.ui.range(b, 'Shutter', () => RS.shutter, v => { RS.shutter = v; }, { min: 0.1, max: 1, step: 0.05 });
  ST.ui.check(b, 'Ambient occlusion', () => RS.ao, v => { RS.ao = v; });
  ST.ui.select(b, 'File', [['mp4', 'MP4 video (H.264)'], ['webm', 'WebM video']], () => RS.fmt, v => { RS.fmt = v; });
  b.append(el('p', { class: 'muted', text: 'Uses the Look tab: tone mapping, bloom, depth of field, AO, grade, LUT, grain, letterbox. Big frames are drawn in tiles on phones. It is not real time: 4K takes a while – keep the screen on.' }));
  ST.ui.btns(b, [['🎬 Render video', async () => { const r = await ST.renderVideo(); if (r) { ST.refresh(); showDone(r); } }], ['🖼 Render still (PNG)', () => ST.renderStill()]]);
  if (lastBlob) ST.ui.btns(b, [[dlLabel(lastVid) + ' ' + lastName, () => ST.downloadRender({ blob: lastBlob, name: lastName, vid: lastVid })], ['➡ Send to video timeline', () => sendClip(lastBlob, lastName)]]);
  if (lastVid) b.append(el('p', { class: 'muted', text: 'Video id ' + lastVid + ' · ' + dlNote(lastVid) }));
  const s = ST.ui.sec(p, 'Use in Mini Maker');
  s.append(el('p', { class: 'muted', text: 'Send to story scenes: the model (GLB) stands in the 3D sets of your story video (all scenes, or only one kind of set) and is in the MP4 export. Lights, cameras and effects stay here.' }));
  ST.ui.btns(s, [['🎬 Send whole scene', () => ST.sendToScene(false)], ['🎬 Send selected', () => { if (!ST.sel) return ST.toast('Select an object first'); ST.sendToScene(true); }]]);
}, 70);
function dlFree(vid) { const p = PAY(); return !p || !vid || p.hasVideo(vid); }
function dlLabel(vid) { return dlFree(vid) ? '⬇ Download' : '⬇ Download 🔒 ₹' + ((PAY().CFG.ITEMS.video || {}).price || 99); }
function dlNote(vid) { return dlFree(vid) ? 'download is free' : 'rendering is free; downloading this video is ₹' + ((PAY().CFG.ITEMS.video || {}).price || 99) + ' once (Pro members free)'; }
function showDone(r) {
  ST.modal('Render ready', (box, close) => {
    box.append(el('p', { text: r.w + '×' + r.h + ' · ' + r.frames + ' frames · ' + (r.blob.size / 1e6).toFixed(1) + ' MB' + (r.encoder === 'mediarecorder' ? ' · WebM (this browser has no MP4 encoder)' : '') }));
    if (r.vid) box.append(el('p', { class: 'muted', text: 'Video id ' + r.vid + ' · ' + dlNote(r.vid) }));
    ST.ui.btns(box, [[dlLabel(r.vid), () => ST.downloadRender(r)], ['➡ Send to video timeline', () => { close(); sendClip(r.blob, r.name); }]]);
  });
}
