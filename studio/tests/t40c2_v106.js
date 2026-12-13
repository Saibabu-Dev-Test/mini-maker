(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v106 · part C step 2: after a reload the photo character still has its face (project + Cast library), and the EXPORTED MP4
// (Render, frame by frame, 2D) shows the face: a decoded frame is close to the preview with the face and further from the
// same frame without it.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
try{
const H=HS, $=id=>document.getElementById(id); window.__shots={};
for(let i=0;i<60 && !chars.length;i++) await sleep(250); await sleep(800);
const c=chars.find(x=>x.name==='Ravi'), fid=localStorage.getItem('__t40face');
ok('reloadKeepsFace', !!c && !!c.o.face && c.o.face.id===fid);
ok('castKeepsFace', MMTEAM.cast().some(x=>x.name==='Ravi'&&x.look&&x.look.face&&x.look.face.id===fid));
await MMFACE.whenAll(); MMFACE.img(c.o.face); await MMFACE.whenAll(); await sleep(300);
H.S.v3.on=false;
const R=(tt,w,h)=>{ const q=document.createElement('canvas'); q.width=w; q.height=h; const x=q.getContext('2d',{willReadFrequently:true}); H.render(x,w,h,tt); return q; };
const dif=(A,B)=>{ const a=A.getContext('2d',{willReadFrequently:true}).getImageData(0,0,A.width,A.height).data, b=B.getContext('2d',{willReadFrequently:true}).getImageData(0,0,B.width,B.height).data; let d=0; for(let k=0;k<a.length;k+=4) d+=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]); return d/(a.length/4); };
const T=0.8, withF=R(T,320,180); const fs=c.o.face; delete c.o.face; const noF=R(T,320,180); c.o.face=fs; R(T,320,180);
o.previewDiff=+dif(withF,noF).toFixed(2); ok('previewFace', o.previewDiff>3);
// export (Render): 1080p, frame by frame
$('tab-export').click(); await sleep(200);
const unlock=async()=>{ for(let i=0;i<40 && $('stop').disabled;i++){ const b=[...document.querySelectorAll('button')].find(x=>/unlock free|Test mode/i.test(x.textContent)&&x.offsetParent); if(b){ b.click(); } await sleep(250); } };
window.HSlastHQ=null; const t0=performance.now(); $('render').click(); await unlock();
for(let i=0;i<1400 && !window.HSlastHQ;i++) await sleep(250);
const X=window.HSlastHQ||{}; o.exportSecs=+((performance.now()-t0)/1000).toFixed(1); o.export={failed:X.failed||null,frames:X.frames,size:X.w+'x'+X.h,codec:X.codec};
ok('exported', !!X.blob && !X.failed);
const ve=document.createElement('video'); ve.muted=true; ve.src=URL.createObjectURL(X.blob); await new Promise(r=>{ ve.onloadedmetadata=r; ve.onerror=r; setTimeout(r,5000); });
o.playErr=ve.error&&ve.error.code; ve.currentTime=T; await new Promise(r=>{ ve.onseeked=r; setTimeout(r,5000); });
const fr=document.createElement('canvas'); fr.width=320; fr.height=180; fr.getContext('2d',{willReadFrequently:true}).drawImage(ve,0,0,320,180);
o.frameVsFace=+dif(fr,withF).toFixed(2); o.frameVsNoFace=+dif(fr,noF).toFixed(2);
ok('exportFrameHasFace', !o.playErr && o.frameVsFace<o.frameVsNoFace && o.frameVsNoFace-o.frameVsFace>1.5);
window.__shots.exportFrame=fr.toDataURL(); window.__shots.previewNoFace=noF.toDataURL();
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
