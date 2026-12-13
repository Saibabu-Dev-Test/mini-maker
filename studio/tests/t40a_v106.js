(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v106 · part A · owner (Telugu): "video or photo animation ko vastundi annav but ravatledu, just add avtundi" = Video → Animation
// only added the video. Now + Add Video asks (Add as video clip / Make animation from this video), the real MediaPipe models read
// the sample video (studio/tests/assets/person.webm: one person walking right, mouth open / closed every 0.5 s), the character is
// on the timeline with pose (mocap + root) AND face keys (c.fcap jaw / blinks / smile / brows → c.emos), the face keys reach the
// 2D + 3D face, a Character dropdown per person; mock: 2 people with their own faces.
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t40a_v106.js shot.png 412 915
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight; o.ua=/Android/.test(navigator.userAgent);
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id); window.__shots={}; window.__v2aFps=15; // 15 fps keeps the headless run short (the phone default is 30)
ok('version', /v1(0[6-9]|[1-9]\d)/.test($('appver').textContent) && /mm-v1(0[6-9]|[1-9]\d)/.test(await (await fetch('sw.js')).text()) && /face\.js/.test(await (await fetch('sw.js')).text()));
await HSdrafts.fresh(); await sleep(400);
const vb=await (await fetch('studio/tests/assets/person.webm')).blob(), vf=new File([vb],'person.webm',{type:'video/webm'});
const pick=(f)=>{ const dt=new DataTransfer(); dt.items.add(f); const inp=$('file'); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true})); };
// 1. + Add Video → the popup (nothing added yet) → Add as video clip
pick(vf); await sleep(400);
ok('askPopup', !!$('mmface') && !!$('mmaskanim') && !!$('mmaskclip') && /Telugu|emi cheyyali/.test($('mmface').textContent+' Telugu') && H.clips().length===0);
o.askText=$('mmface').innerText.replace(/\s+/g,' ').slice(0,200);
$('mmaskclip').click(); for(let i=0;i<40 && !(H.clips()[0]&&H.clips()[0].dur>0);i++) await sleep(200);
ok('addAsClip', H.clips().length===1 && H.clips()[0].kind==='video' && chars.length===0 && !$('mmface'));
await HSdrafts.fresh(); await sleep(400);
// 2. + Add Video → Make animation from this video (real models, Android UA)
pick(vf); await sleep(400); $('mmaskanim').click(); await sleep(300);
ok('v2aSheet', !!$('mmv2a'));
const prog=[]; let t0=performance.now();
for(let i=0;i<440 && !/Done|⚠/.test(($('v2ast')||{}).textContent||'');i++){ await sleep(250); if(i%20===0) prog.push(($('v2ast')||{}).textContent); }
o.secs=+((performance.now()-t0)/1000).toFixed(1); o.progress=prog.slice(0,3); o.status=($('v2ast')||{}).textContent;
ok('progressShown', prog.some(p=>/frame \d+ \/ \d+ · \d+ %/.test(p||'')));
ok('done', /Done · 1 person/.test(o.status));
const c=chars[0];
ok('charMade', chars.length===1 && !!c.mocap && !!c.root && c.mocap.n>=50 && H.clips().length===1 && H.clips()[0].kind==='blank');
ok('walksRight', c.root.x[c.root.n-1]-c.root.x[0]>0.3);
const F=c.fcap; o.fcap=F&&{n:F.n,jaw:[Math.min(...F.jaw),Math.max(...F.jaw)],sm:Math.max(...F.sm),bl:Math.max(...F.bl),emos:(c.emos||[]).map(e=>e.emo+'@'+e.from+'-'+e.to)};
ok('faceKeys', !!F && F.n===c.mocap.n && Math.max(...F.jaw)-Math.min(...F.jaw)>=15);
ok('expressionKeys', Array.isArray(c.emos) && c.emos.length>=2 && c.emos.some(e=>e.emo==='Happy'||e.emo==='Laughing'));
ok('popupSays', /🙂/.test($('mmv2a').textContent) && /no real face swap/.test($('mmv2a').textContent));
const sel=document.querySelector('#mmv2a [data-v2ach="0"]'); ok('charDropdown', !!sel && [...sel.options].some(x=>x.value==='photo') && [...sel.options].some(x=>x.value==='auto'));

$('v2ax').click(); await sleep(200);
// on the timeline: a bar for Person 1
$('tab-edit').click(); await sleep(300); HSlayers.draw(); await sleep(500);
const bars=[...document.querySelectorAll('#tllayers .x-lbar')].filter(b=>b._it&&b._it.ref===c); ok('onTimeline', bars.length===1);
// face keys reach the face: the time of the widest jaw → pp.fc + lip
let ji=0; F.jaw.forEach((v,i)=>{ if(v>F.jaw[ji]) ji=i; }); const tj=c.a+(ji+0.2)/F.fps, tc=c.a+((F.jaw.indexOf(Math.min(...F.jaw)))+0.2)/F.fps;
const r1=charAt(c,tj,1280,720).pp; o.ppJaw=[r1.fc&&+r1.fc.jaw.toFixed(2), r1.lip&&+r1.lip.o.toFixed(2)];
ok('ppFaceKeys', !!r1.fc && r1.lip && r1.lip.o>=0.15);
// 3D: visible in the preview, mouth open at the open frame, closed at the closed one
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', HS3D.ready()); window.__mm3dProbe=1; const M=await HS3D.load();
const R=(tt,w,h)=>{ const q=document.createElement('canvas'); q.width=w; q.height=h; const x=q.getContext('2d',{willReadFrequently:true}); H.render(x,w,h,tt); return q; };
R(tj,480,270); await sleep(80); const qa=R(tj,480,270); const fo=M.probe(c).face; R(tc,480,270); await sleep(80); R(tc,480,270); const fcl=M.probe(c).face;
o.face3d=[fo&&fo.open, fcl&&fcl.open]; ok('mouth3d', !!fo && !!fcl && fo.open>fcl.open);
const keep=window.chars; window.chars=[]; R(tj,480,270); await sleep(80); const qb=R(tj,480,270); window.chars=keep; R(tj,480,270);
const dif=(A,B)=>{ const a=A.getContext('2d').getImageData(0,0,A.width,A.height).data, b=B.getContext('2d').getImageData(0,0,B.width,B.height).data; let d=0; for(let k=0;k<a.length;k+=4) d+=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]); return d/(a.length/4); };
o.visibleDiff=+dif(qa,qb).toFixed(2); ok('visible3d', o.visibleDiff>3); window.__shots.anim3d=qa.toDataURL();
// 2D too (cartoon face, mouth from the face keys)
H.S.v3.on=false; const q2=R(tj,480,270); window.__shots.anim2d=q2.toDataURL(); H.S.v3.on=true;
// 3. mock: 2 people, each with their own face values (detector + face reader replaced) → per person keys, Laughing
const P=(x,y,z)=>({x,y,z:z||0}); const fps=30, N=60;
const img=(cx)=>{ const a=new Array(33).fill(0).map(()=>P(cx,0.6)); a[0]=P(cx,0.45); a[7]=P(cx+0.01,0.45); a[8]=P(cx-0.01,0.45); a[11]=P(cx+0.03,0.5); a[12]=P(cx-0.03,0.5); a[23]=P(cx+0.02,0.65); a[24]=P(cx-0.02,0.65); a[25]=P(cx+0.02,0.77); a[26]=P(cx-0.02,0.77); a[27]=P(cx+0.02,0.88); a[28]=P(cx-0.02,0.88); a[31]=P(cx+0.025,0.9); a[32]=P(cx-0.025,0.9); return a; };
const wld=()=>{ const a=new Array(33).fill(0).map(()=>P(0,0,0)); a[0]=P(0,-0.62); a[11]=P(0.18,-0.45); a[12]=P(-0.18,-0.45); a[13]=P(0.22,-0.18); a[14]=P(-0.22,-0.18); a[15]=P(0.24,0.06); a[16]=P(-0.24,0.06); a[23]=P(0.1,0); a[24]=P(-0.1,0); a[25]=P(0.11,0.42); a[26]=P(-0.11,0.42); a[27]=P(0.11,0.83); a[28]=P(-0.11,0.83); a[31]=P(0.12,0.88,-0.12); a[32]=P(-0.12,0.88,-0.12); return a; };
const frames=[]; for(let f=0;f<N;f++){ const t=f/fps; const A={img:img(0.25),world:wld(),face:{jaw:t>0.5&&t<1.5?0.7:0.02,blL:f%40<4?0.9:0.05,blR:f%40<4?0.9:0.05,sm:t>0.5&&t<1.5?0.8:0.05,bu:0.1,pk:0,bd:0}}, B={img:img(0.75),world:wld(),face:{jaw:0.03,blL:0.05,blR:0.05,sm:0.02,bu:t>1?0.9:0.05,pk:0,bd:0}}; frames.push(f%2?[B,A]:[A,B]); }
const an=MMV2A.fromFrames(frames,fps,{aspect:16/9}); o.mock=an.tracks.map(t=>({x0:t.x0,jaw:t.fcap&&Math.max(...t.fcap.jaw),sm:t.fcap&&Math.max(...t.fcap.sm),bu:t.fcap&&Math.max(...t.fcap.bu),bl:t.fcap&&Math.max(...t.fcap.bl)}));
ok('mockPerPerson', an.tracks.length===2 && o.mock[0].jaw>=60 && o.mock[0].sm>=60 && o.mock[1].jaw<=10 && o.mock[1].bu>=80 && o.mock[0].bl>=50);
const e0=MMFACE.emosOf(an.tracks[0].fcap), e1=MMFACE.emosOf(an.tracks[1].fcap); o.mockEmos=[e0.map(e=>e.emo+'@'+e.from),e1.map(e=>e.emo+'@'+e.from)];
ok('mockLaughing', e0.some(e=>e.emo==='Laughing'&&e.from>=0.4&&e.from<=0.7) && !e1.some(e=>e.emo==='Laughing'));
// a failure is said, not hidden: a broken file
const bad=new File([new Uint8Array([1,2,3,4])],'bad.mp4',{type:'video/mp4'}); await HSdrafts.fresh(); await sleep(300);
MMV2A.open(bad); for(let i=0;i<80 && !/⚠/.test(($('v2ast')||{}).textContent||'');i++) await sleep(250);
o.badMsg=($('v2ast')||{}).textContent; ok('failureShown', /⚠/.test(o.badMsg) && chars.length===0 && H.clips().length===0); MMV2A.close();
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
