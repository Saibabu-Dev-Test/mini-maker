// v97: app shell CACHE-FIRST, so Mini Maker opens at once like an app (also offline). Bump C on every release: the new
// worker precaches the new shell in the background and the new version applies on the next launch (no reload by itself).
const C='mm-v132f';const F=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./pay.js','./paywall.js','./script.js','./tts.js','./ttsvoices.js','./powers.js','./floorsit.js','./pro.js','./hero.js','./studio.js','./clipopts.js','./tlrow.js','./tlsync.js','./tlpack.js','./tlsub.js','./tlpan.js','./storyfile.js','./director.js','./takes.js','./tlkeys.js','./mpload.js','./pose.js','./face.js','./vid2anim.js','./v107.js','./v108.js','./v109.js','./v110.js','./v113.js','./v114.js','./v115.js','./v116.js','./v117.js','./v118.js','./v119.js','./v120.js','./v121.js','./v122.js','./v123.js','./v125.js','./v127.js','./v129.js','./guide.js','./car3d.js','./makefilm.js','./stories/film/plan.json',
  // v127.3: + Art Rig (Meera rig editor page, its script, rig and 13 layer pictures)
  './art/rigedit.html','./art/artrig.js','./art/meera/rig.json','./art/meera/armLL.png','./art/meera/armLR.png','./art/meera/armUL.png','./art/meera/armUR.png','./art/meera/body.png','./art/meera/braid.png','./art/meera/footL.png','./art/meera/footR.png','./art/meera/handL.png','./art/meera/handR.png','./art/meera/head.png','./art/meera/shinL.png','./art/meera/shinR.png',
  // Art Rig 2: 33-character screen, engine, cast, Meera joint-disc layers
  './art/rig2/index.html','./art/rig2/artrig2.js','./art/rig2/cast.js','./art/rig2/meera/armLL.png','./art/rig2/meera/armLR.png','./art/rig2/meera/armUL.png','./art/rig2/meera/armUR.png','./art/rig2/meera/body.png','./art/rig2/meera/braid.png','./art/rig2/meera/footL.png','./art/rig2/meera/footR.png','./art/rig2/meera/handL.png','./art/rig2/meera/handR.png','./art/rig2/meera/head.png','./art/rig2/meera/shinL.png','./art/rig2/meera/shinR.png',
  './3d/scene3d.js',
  // v98: the whole 3D Studio page (it opens in a frame from the editor); v97 listed only 4 of its 15 files, so offline it could not start.
  // Big on-demand files are NOT precached: 3d/* models (index.html precaches them after the first 3D load), lib/mediapipe, lib/pdfjs.
  './studio/index.html','./studio/main.js','./studio/app.js','./studio/anim.js','./studio/edrow.js','./studio/layout.js','./studio/look.js','./studio/model.js','./studio/physics.js','./studio/polymesh.js','./studio/render.js','./studio/setbuild.js','./studio/vfx.js','./studio/lib/addons.js','./studio/lib/phys.js','./studio/lib/mp4.js',
  './lang.js','./fonts/NotoSansTelugu.woff2','./fonts/NotoSansDevanagari.woff2','./fonts/NotoSansTamil.woff2','./fonts/NotoSansKannada.woff2','./fonts/NotoSansMalayalam.woff2'];
// v112: GitHub Pages served some files of the v111 deploy as EMPTY 200 responses (Content-Length 0) and this worker kept
// them (an empty vision_bundle.mjs = "Cannot read properties of undefined (reading 'forVisionTasks')"). Now an empty or
// non-OK or HTML-instead-of-file answer is never cached, an empty cached copy is dropped and fetched again, and the
// MediaPipe files (lib/mediapipe: big, versioned) live in their own cache MP keyed by the MediaPipe version (kept across
// app releases, only real files of the right type; a request with ?mmfresh skips it and goes to the network).
const MP='mm-mp-0.10.21';
const empty=r=>r&&r.headers.get('content-length')==='0';
const sizeOk=r=>r.clone().blob().then(b=>b.size>0,()=>false);
function typeOk(p,r){const t=(r.headers.get('content-type')||'').toLowerCase();
  if(/\.(m?js)$/.test(p))return /javascript|ecmascript/.test(t);
  if(/\.wasm$/.test(p))return !/text\/html/.test(t);
  return !/text\/html/.test(t)||/\.html?$|\/$/.test(p);}
const real=(p,r)=>!!r&&r.ok&&r.status===200&&r.type==='basic'&&!empty(r)&&typeOk(p,r);
function keep(c,key,p,r){if(!real(p,r))return Promise.resolve(false);const a=r.clone();return a.clone().blob().then(b=>b.size>0?c.put(key,a).then(()=>true,()=>false):false,()=>false);} // clone now: the page reads r
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>keep(c,u,new URL(u,self.location).pathname,r),()=>false)))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==MP&&!/^mm-tts/.test(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const q=e.request;if(q.method!=='GET')return;
  const u=new URL(q.url);if(u.origin!==self.location.origin)return; // other sites (sign-in etc.) go straight to the network
  if(q.headers.has('range'))return; // media range requests: network
  const base=new URL('./',self.location).pathname;
  if(u.pathname.startsWith(base+'lib/mediapipe/')){
    const key=u.origin+u.pathname, fresh=u.searchParams.has('mmfresh');
    e.respondWith(caches.open(MP).then(c=>(fresh?Promise.resolve(null):c.match(key)).then(hit=>{
      if(hit&&!empty(hit))return sizeOk(hit).then(ok=>{if(ok)return hit;return c.delete(key).then(()=>net());});
      return net();
      function net(){return fetch(q,fresh?{cache:'no-store'}:undefined).then(r=>{e.waitUntil(keep(c,key,u.pathname,r));return r;});}
    })));
    return;
  }
  const nav=q.mode==='navigate'&&(u.pathname===base||u.pathname===base+'index.html'); // only the app's own start page (not studio/index.html in its frame)
  e.respondWith(caches.open(C).then(c=>(nav?c.match('./index.html'):c.match(q)).then(hit=>{
    if(hit&&!empty(hit))return hit; // cache-first: no network wait
    if(hit)c.delete(nav?'./index.html':q);
    return fetch(q).then(r=>{e.waitUntil(keep(c,q,u.pathname,r));return r;}).catch(()=>nav?c.match('./'):Promise.reject(new Error('offline')));
  })));
});
