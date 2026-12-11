(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v83 test · video → pose → moves on a 3D character (pose.js + 3d/mm3d.js mocapLayer)
//   python3 studio/tests/run.py index.html studio/tests/t16_pose.js shot.png 412 915     (and 915 412)
// headless has no real person on camera: a synthetic canvas video is recorded, the vendored MediaPipe model is loaded and run on it,
// and a mock detector (same video, same seeking) gives known landmarks: right arm down for 1.5 s, then straight up.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS;
ok('loaded', !!window.MMPose && !!document.getElementById('mcapbox') && document.getElementById('cebox').contains(document.getElementById('mcapbox')));
// a 3 s synthetic video (stick figure lifting its arm)
const cv=document.createElement('canvas'); cv.width=320; cv.height=240; const g=cv.getContext('2d');
const rec=new MediaRecorder(cv.captureStream(30),{mimeType:MediaRecorder.isTypeSupported('video/webm;codecs=vp8')?'video/webm;codecs=vp8':'video/webm'}); const chunks=[]; rec.ondataavailable=e=>chunks.push(e.data);
rec.start(200); const t0=performance.now();
while(performance.now()-t0<3000){ const s=(performance.now()-t0)/1000; g.fillStyle='#ddd'; g.fillRect(0,0,320,240); g.strokeStyle='#222'; g.lineWidth=6; g.beginPath(); g.arc(160,50,14,0,7); g.moveTo(160,64); g.lineTo(160,140); g.lineTo(140,210); g.moveTo(160,140); g.lineTo(180,210); g.moveTo(160,80); g.lineTo(190,130); const up=s>1.5; g.moveTo(160,80); g.lineTo(up?135:130,up?20:130); g.stroke(); await sleep(33); }
rec.stop(); await new Promise(r=>rec.onstop=r); const vid=new File(chunks,'moves.webm',{type:'video/webm'}); o.videoKB=Math.round(vid.size/1024);
// the real on-device model loads from lib/mediapipe and runs over the video (a stick figure may give no person: that is fine)
let real='';
try{ const L=await Promise.race([MMPose.landmarker(), sleep(100000).then(()=>{ throw new Error('model load timeout'); })]); real='loaded';
  try{ const m=await MMPose.detect(vid,{fps:5,maxSec:3}); real+=' · person in '+m.found+'/'+m.n; }catch(e){ real+=' · '+e.message; } }
catch(e){ real='ERR '+e.message; }
o.realModel=real; ok('realModelRuns', /^loaded · /.test(real) && !/did not answer|can't be opened/.test(real));
// mock landmarks (world, metres, y down, x = the person's left, −z = towards the camera)
const P=(x,y,z)=>({x,y,z:z||0});
const body=up=>{ const a=new Array(33).fill(0).map(()=>P(0,0,0));
  a[0]=P(0,-0.62,-0.08); a[7]=P(0.07,-0.62); a[8]=P(-0.07,-0.62); a[11]=P(0.18,-0.45); a[12]=P(-0.18,-0.45);
  a[13]=P(0.22,-0.18); a[15]=P(0.24,0.06); a[14]=up?P(-0.2,-0.75):P(-0.22,-0.18); a[16]=up?P(-0.21,-1.02):P(-0.24,0.06);
  a[23]=P(0.1,0); a[24]=P(-0.1,0); a[25]=P(0.11,0.42); a[26]=P(-0.11,0.42); a[27]=P(0.11,0.83); a[28]=P(-0.11,0.83); a[31]=P(0.12,0.88,-0.12); a[32]=P(-0.12,0.88,-0.12); return a; };
const m=await MMPose.detect(vid,{fps:10,maxSec:3,detector:(v,ms)=>body(ms>=1500)});
o.mock=m.n+' frames @'+m.fps+' found '+m.found+' dur '+m.dur; ok('mockDetect', m.n>=28 && m.n<=30 && m.found===m.n && m.d.length===m.n*17*3);
let er=''; try{ MMPose.fromFrames([null,null],10); }catch(e){ er=e.message; } ok('noPersonMessage', /No person/.test(er));
// a 3D character from the Auto Director
document.getElementById('tab-director').click(); await sleep(200);
MMDIR.state().mode='3d'; MMDIR.setPlan(MMDIR.offline('Ravi waves at the park. Ravi smiles.',[]),'test'); ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
document.getElementById('tab-edit').click(); await sleep(300);
const c=window.chars.find(x=>x.name==='Ravi'); const b0=c.b;
const cw=document.createElement('canvas'); cw.width=360; cw.height=640; const gx=cw.getContext('2d');
window.__mm3dProbe=1; const pr=async t=>{ H.seek(t); H.render(gx,360,640,t); await sleep(30); H.render(gx,360,640,t+1e-4); await sleep(30); return HS3D.mod().probe(c); };
const before=await pr(c.a+2.2);
HSundo.flush&&HSundo.flush(); const nU=HSundo.size();
MMPose.apply(c,m,c.a+0.5); HSundo.later&&HSundo.later(); await sleep(500); HSundo.flush&&HSundo.flush();
ok('applied', !!c.mocap && c.mocap.a===0.5 && c.b>=c.a+0.5+m.n/m.fps-0.01 && HSundo.size()===nU+1);
const down=await pr(c.a+0.5+0.8), up=await pr(c.a+0.5+2.2);
const hy=p=>p&&p.hand_r?p.hand_r[1]:NaN, hd=p=>p&&p.head?p.head[1]:NaN, pv=p=>p&&p.pelvis?p.pelvis[1]:NaN;
o.probe='no-mocap hand_r '+hy(before).toFixed(2)+' · down '+hy(down).toFixed(2)+' (pelvis '+pv(down).toFixed(2)+') · up '+hy(up).toFixed(2)+' (head '+hd(up).toFixed(2)+')';
ok('armDown', hy(down)<hd(down)-0.25);
ok('armUp', hy(up)>hd(up)+0.05 && hy(up)>hy(down)+0.6);
// it is a pure function of time: the same time gives the same pose (preview = export)
const up2=await pr(c.a+0.5+2.2); ok('sameTimeSamePose', JSON.stringify(up2.hand_r)===JSON.stringify(up.hand_r));
H.seek(c.a+2.7); const fr=async()=>{ const q=document.createElement('canvas'); q.width=320; q.height=180; const x=q.getContext('2d',{willReadFrequently:true}); const t=c.a+2.7; H.render(x,320,180,t); await sleep(40); H.render(x,320,180,t); return x.getImageData(0,0,320,180).data; };
const A=await fr(); H.S.hq=true; const B=await fr(); H.S.hq=false; let de=0; for(let k=0;k<A.length;k+=4) de+=Math.abs(A[k]-B[k]); o.exportVsPreview=+(de/(A.length/4)).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
// undo / redo (before a project restore, which is its own step), then saved in projects
HSundo.flush&&HSundo.flush();
document.getElementById('tlundo').click(); await sleep(500); const c3=window.chars.find(x=>x.name==='Ravi'); ok('undoRemovesMoves', !!c3 && !c3.mocap && Math.abs(c3.b-b0)<0.01);
document.getElementById('tlredo').click(); await sleep(500); const c5=window.chars.find(x=>x.name==='Ravi'); ok('redoMoves', !!(c5&&c5.mocap));
const snap=HSproj.snapshot(); HSproj.restore(JSON.parse(JSON.stringify(snap))); await sleep(600);
const c4=window.chars.find(x=>x.name==='Ravi'); ok('projectKeepsMoves', !!(c4&&c4.mocap&&c4.mocap.n===m.n&&c4.mocap.d.length===m.d.length));
// the character box shows the video-moves controls
window.HSlayers.select('char',c4); await sleep(700);
const mb=document.getElementById('mcapbox'); ok('boxShown', !document.getElementById('cebox').hidden && !document.getElementById('mcapoff').disabled && /Copy moves from a video/.test(mb.textContent));
document.getElementById('mcapw').value='0.5'; document.getElementById('mcapw').dispatchEvent(new Event('input',{bubbles:true})); ok('strength', c4.mocap.w===0.5);
document.getElementById('mcapoff').click(); await sleep(200); ok('remove', !c4.mocap);
window.__mm3dProbe=0;
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
