(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v79 HQ export: 3D scene with a character + a line of dialogue + music, Render = frame by frame (WebCodecs + mp4-muxer)
const M=MMScript, S=M.state(); S.voice=false; S.mode3d=true;
S.scenes=[M.empty()]; S.scenes[0].src='EXT. PARK - DAY\n\nRavi waves at the camera.\n\nRAVI\nHello friends!';
M.reparse(0); try{M.view();}catch(e){} document.querySelectorAll('textarea[data-src="0"]').forEach(t=>t.value=S.scenes[0].src); await M.buildAll(); for(let i=0;i<120 && (M.busy()||!HS.clips().length);i++) await sleep(250);
for(let i=0;i<120 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
o.ready3d=!!(window.HS3D&&HS3D.ready()); o.chars=(window.chars||[]).length; o.lines=(window.lines||[]).length;
// keep it short: first clip 2.5 s
const H=window.HS, cl=H.clips(); cl.forEach((c,i)=>{ if(i>0){ c.b=c.a; } }); cl[0].b=cl[0].a+2.5*(cl[0].spd||1); H.recompute();
o.duration=+H.S.duration.toFixed(3);
// music (Happy 1) from 1.0 s
const buf=await H.genTrack('happy',0); H.S.music.push({id:H.S.seq++,name:'Happy 1',buf:buf,start:1,end:null,vol:0.7,fade:false,loop:true}); H.listMusic();
H.S.sfx={auto:false,vol:0.6,items:[]}; // music starts at 1.0 s and nothing else sounds before it: the MP4's sound must start there too
document.getElementById('tab-export').click(); await sleep(200);
document.getElementById('res').value='1080';
const t0=performance.now();
document.getElementById('render').click();
// pay.js test mode may open its sheet: accept a test unlock if shown
const unlock=async()=>{ for(let i=0;i<40 && document.getElementById('stop').disabled;i++){ const b=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); if(b){ b.click(); } await sleep(250); } };
await unlock();
let prog=[]; 
for(let i=0;i<1200;i++){ await sleep(250); const p=document.getElementById('pct').textContent; if(i%8===0) prog.push(p); if(window.HSlastHQ) break; }
o.progress=prog.slice(0,6).concat(prog.slice(-3));
const R=window.HSlastHQ||{}; o.secs=((performance.now()-t0)/1000).toFixed(1); o.failed=R.failed||null;
o.codec=R.codec; o.audio=R.audio; o.frames=R.frames; o.size=R.w+'x'+R.h;
if(R.blob){
  const ab=new Uint8Array(await R.blob.arrayBuffer()); o.mb=(ab.length/1048576).toFixed(2); o.ftyp=String.fromCharCode(...ab.slice(4,8));
  // walk the MP4 boxes: tracks (hdlr) and sample counts (stsz)
  const dv=new DataView(ab.buffer); const tracks=[];
  function walk(a,b,depth){ let p=a; while(p+8<=b){ let sz=dv.getUint32(p), ty=String.fromCharCode(ab[p+4],ab[p+5],ab[p+6],ab[p+7]); let h=8; if(sz===1){ sz=Number(dv.getBigUint64(p+8)); h=16;} if(sz<8) break;
    if(['moov','trak','mdia','minf','stbl'].includes(ty)){ if(ty==='trak') tracks.push({}); walk(p+h,p+sz,depth+1); }
    else if(ty==='hdlr') tracks[tracks.length-1].type=String.fromCharCode(ab[p+16],ab[p+17],ab[p+18],ab[p+19]);
    else if(ty==='stsz') tracks[tracks.length-1].samples=dv.getUint32(p+16);
    else if(ty==='stsd') tracks[tracks.length-1].codec=String.fromCharCode(ab[p+20],ab[p+21],ab[p+22],ab[p+23]);
    p+=sz; } }
  walk(0,ab.length,0); o.tracks=tracks;
  const v=tracks.find(t=>t.type==='vide'); o.videoFrames=v&&v.samples; o.expected=Math.round(H.S.duration*30); o.framesOK=!!v&&Math.abs(v.samples-o.expected)<=1;
  o.hasAudioTrack=tracks.some(t=>t.type==='soun');
  // decode check: the browser can play it and reports the duration
  // sound: decode the MP4's audio and find where it starts (music was placed at 1.0 s)
  try{ const AC2=new OfflineAudioContext(1,48000,48000); const ad=await AC2.decodeAudioData(ab.buffer.slice(0)); const d=ad.getChannelData(0); let on=-1, pk=0; for(let k=0;k<d.length;k++){ const v=Math.abs(d[k]); if(v>pk) pk=v; if(on<0&&v>0.02) on=k; } o.audioDur=+ad.duration.toFixed(2); o.audioPeak=+pk.toFixed(3); o.audioOnset=on<0?null:+(on/ad.sampleRate).toFixed(3); o.onsetOK=on>=0&&Math.abs(on/ad.sampleRate-1.0)<0.1; }catch(e){ o.audioDecode='failed: '+e.message; }
  const url=URL.createObjectURL(R.blob), ve=document.createElement('video'); ve.muted=true; ve.src=url;
  await new Promise(r=>{ ve.onloadedmetadata=r; ve.onerror=r; setTimeout(r,5000); }); o.playDur=ve.duration; o.playErr=ve.error&&ve.error.code;
  // a decoded frame has a real picture (not black / empty)
  ve.currentTime=1.2; await new Promise(r=>{ ve.onseeked=r; setTimeout(r,5000); }); const cv=document.createElement('canvas'); cv.width=192; cv.height=108; const g=cv.getContext('2d'); g.drawImage(ve,0,0,192,108);
  const px=g.getImageData(0,0,192,108).data; let m=0,m2=0,n=px.length/4; for(let k=0;k<px.length;k+=4){ const y=(px[k]+px[k+1]+px[k+2])/3; m+=y; m2+=y*y; } m/=n; o.frameMean=+m.toFixed(1); o.frameStd=+Math.sqrt(m2/n-m*m).toFixed(1);
  window.__shot=cv.toDataURL();
}
o.panel=!document.getElementById('rdy').hidden; o.panelTitle=(document.getElementById('rdyh')||{}).textContent; o.panelName=(document.getElementById('rdyn')||{}).textContent;
o.dlrow=document.getElementById('dlrow').textContent; o.nameOK=/^MiniMaker-\d{8}-\d{4}\.mp4$/.test(R.name||'');
o.renderEnabled=!document.getElementById('render').disabled; o.stopDisabled=document.getElementById('stop').disabled; o.hq=!!H.S.hq; o.rec=!!H.S.recording;
// Stop: a second render, cancelled after a few frames
document.getElementById('rdy').hidden=true; window.HSlastHQ=null;
document.getElementById('render').click(); await unlock(); for(let i=0;i<80;i++){ await sleep(100); if(/Frame [3-9]/.test(document.getElementById('pct').textContent)) break; }
document.getElementById('stop').click(); for(let i=0;i<50;i++){ await sleep(200); if(!H.S.hq) break; }
o.stopped=document.getElementById('pct').textContent; o.afterStop={hq:!!H.S.hq, renderEnabled:!document.getElementById('render').disabled, panel:!document.getElementById('rdy').hidden, last:!!window.HSlastHQ};
// codec fallback: this "phone" only takes Baseline H.264 (High and Main refused)
cl[0].b=cl[0].a+0.5*(cl[0].spd||1); H.recompute(); document.getElementById('rdy').hidden=true;
const isc=VideoEncoder.isConfigSupported; VideoEncoder.isConfigSupported=c=>/^avc1\.(64|4D)/.test(c.codec)?Promise.resolve({supported:false,config:c}):isc.call(VideoEncoder,c);
window.HSlastHQ=null; document.getElementById('render').click(); await unlock(); for(let i=0;i<1000 && !window.HSlastHQ;i++) await sleep(250); // v81: the video now lasts as long as its content (character + line), so this export is ~6 s long
VideoEncoder.isConfigSupported=isc; o.baseline=window.HSlastHQ&&{codec:HSlastHQ.codec,frames:HSlastHQ.frames,audio:HSlastHQ.audio,panel:!document.getElementById('rdy').hidden};
// no WebCodecs at all: the old real-time recorder runs unchanged
document.getElementById('rdy').hidden=true; const VE=window.VideoEncoder; window.VideoEncoder=undefined; window.HSlastHQ=null;
document.getElementById('render').click(); await unlock(); for(let i=0;i<60 && !H.S.recording;i++) await sleep(100);
o.oldPath={recording:!!H.S.recording, hq:!!H.S.hq};
for(let i=0;i<480 && document.getElementById('rdy').hidden;i++) await sleep(250); // v81: ~6 s video in real time
window.VideoEncoder=VE; o.oldPath.panel=!document.getElementById('rdy').hidden; o.oldPath.name=document.getElementById('rdyn').textContent; o.oldPath.dl=document.getElementById('dlrow').textContent;
return o;})()
