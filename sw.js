// v97: app shell CACHE-FIRST, so Mini Maker opens at once like an app (also offline). Bump C on every release: the new
// worker precaches the new shell in the background and the new version applies on the next launch (no reload by itself).
const C='mm-v111';const F=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./pay.js','./paywall.js','./script.js','./tts.js','./powers.js','./floorsit.js','./pro.js','./hero.js','./studio.js','./clipopts.js','./tlrow.js','./tlsync.js','./tlpack.js','./tlsub.js','./tlpan.js','./storyfile.js','./director.js','./takes.js','./tlkeys.js','./pose.js','./face.js','./vid2anim.js','./v107.js','./v108.js','./v109.js','./v110.js',
  // v98: the whole 3D Studio page (it opens in a frame from the editor); v97 listed only 4 of its 15 files, so offline it could not start.
  // Big on-demand files are NOT precached: 3d/* models (index.html precaches them after the first 3D load), lib/mediapipe, lib/pdfjs.
  './studio/index.html','./studio/main.js','./studio/app.js','./studio/anim.js','./studio/edrow.js','./studio/layout.js','./studio/look.js','./studio/model.js','./studio/physics.js','./studio/polymesh.js','./studio/render.js','./studio/setbuild.js','./studio/vfx.js','./studio/lib/addons.js','./studio/lib/phys.js','./studio/lib/mp4.js',
  './lang.js','./fonts/NotoSansTelugu.woff2','./fonts/NotoSansDevanagari.woff2','./fonts/NotoSansTamil.woff2','./fonts/NotoSansKannada.woff2','./fonts/NotoSansMalayalam.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const q=e.request;if(q.method!=='GET')return;
  const u=new URL(q.url);if(u.origin!==self.location.origin)return; // other sites (sign-in etc.) go straight to the network
  if(q.headers.has('range'))return; // media range requests: network
  const base=new URL('./',self.location).pathname;
  const nav=q.mode==='navigate'&&(u.pathname===base||u.pathname===base+'index.html'); // only the app's own start page (not studio/index.html in its frame)
  e.respondWith(caches.open(C).then(c=>(nav?c.match('./index.html'):c.match(q)).then(hit=>{
    if(hit)return hit; // cache-first: no network wait
    return fetch(q).then(r=>{if(r&&r.ok&&r.type==='basic'&&r.status===200)c.put(q,r.clone());return r;}).catch(()=>nav?c.match('./'):Promise.reject(new Error('offline')));
  })));
});
