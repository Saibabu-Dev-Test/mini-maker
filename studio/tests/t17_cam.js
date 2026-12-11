(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v84 test · movie-style camera shots (director.js CAM_KW / CAMV / camShot, pro.js r/x/y channels, 3d/mm3d.js setCam track/aim/roll, Script tab Camera per line)
//   python3 studio/tests/run.py index.html studio/tests/t17_cam.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, D=MMDIR, M=MMScript;
const SH=['dolly_in','orbit','crane','over_shoulder','close_up','wide','dutch_tilt','tracking'];
ok('shots8', SH.every(k=>D.CAMS.indexOf(k)>=0 && Array.isArray(D.CAMV[k]) && D.CAMV[k].length>=1));
// story words pick the shot
const pick=t=>{ const p=D.offline(t,[{name:'Ravi',type:'man',clothes:'casual'}]); const cams=[]; p.scenes.forEach(s=>s.shots.forEach(b=>cams.push(b.camera))); return cams; };
const w={ close_up:'Close-up on Ravi. Ravi punches the robot.', dutch_tilt:'Dutch angle. Ravi kicks the robot.', orbit:'The camera circles around them. Ravi punches the robot.', crane:'From above, Ravi jumps over the robot.', tracking:'Ravi runs after the robot.', wide:'Wide shot of the city. Ravi punches the robot.' };
const got={}; Object.keys(w).forEach(k=>{ got[k]=pick(w[k]).join(','); }); o.picked=got;
ok('storyWords', Object.keys(w).every(k=>got[k].split(',').indexOf(k)>=0));
// camShot writes keys on several channels, eases back to base at the end
H.S.v3=H.S.v3||{on:true,env:'park',cam:{angle:'front',zoom:1,height:0}}; H.S.v3.ck={};
D.camShot(1,4,'dutch_tilt',{x:0.5}); D.camShot(5,8,'tracking',{x:0.3}); D.camShot(9,12,'over_shoulder',{x:0.8});
const CK=H.S.v3.ck; o.ckChans=Object.keys(CK).sort().join('');
ok('keysWritten', !!(CK.r&&CK.r.length>=3 && CK.x&&CK.x.length>=6 && CK.y&&CK.y.length>=3 && CK.z&&CK.z.length>=9));
ok('easeBack', CK.r.some(k=>Math.abs(k[0]-4)<0.01&&k[1]===0) && CK.x.some(k=>Math.abs(k[0]-8)<0.01&&k[1]===0));
ok('sideFlip', CK.x.some(k=>Math.abs(k[0]-9)<0.01&&k[1]<0)); // character on the right: track from the other side
// pro.js gives mm3d the new channels at the playhead
if(H.S.duration<13){ H.S.duration=13; }
const gx=document.createElement('canvas').getContext('2d'); gx.canvas.width=360; gx.canvas.height=640;
const at=async t=>{ H.seek(t); H.render(gx,360,640,t); await sleep(120); return window.HSproCam&&window.HSproCam(); };
let c=await at(3.4); o.camAt3=c&&JSON.stringify({roll:c.roll,track:c.track,aim:c.aim});
ok('rollMid', !!c && c.roll>5);
c=await at(6.5); ok('trackMid', !!c && Math.abs(c.track)>0.05);
c=await at(4.5); o.camAt45=c&&JSON.stringify({roll:c.roll,track:c.track}); ok('baseBetween', !!c && Math.abs(c.roll)<0.01 && Math.abs(c.track)<0.01);
c=await at(0.5); ok('baseBeforeFirstShot', !!c && Math.abs(c.track)<0.01 && Math.abs(c.aim)<0.01);
// Script tab: a Camera choice per line, built as camera keys in 3D
H.S.v3.ck={}; M.state().mode3d=true;
const S=M.state(); S.scenes=[M.empty()]; S.scenes[0].src='EXT. PARK - DAY\n\nRAVI\nHello friends!\n\nSITA\nHi Ravi!'; M.reparse(0);
const it=(S.scenes[0].items||[]).filter(x=>x.kind==='line')[0]; if(it) it.cam='dutch_tilt';
try{ M.view(); }catch(e){}
document.getElementById('tab-script')&&document.getElementById('tab-script').click(); await sleep(400);
const det=document.querySelector('details[data-det="0"]'); if(det&&!det.open){ det.querySelector('summary').click(); await sleep(500); }
ok('scriptCamSelect', !!document.querySelector('select[data-icam]'));
document.querySelectorAll('textarea[data-src="0"]').forEach(t=>t.value=S.scenes[0].src);
await M.buildAll(); for(let i=0;i<120 && (M.busy()||!H.clips().length);i++) await sleep(250);
const ck2=(H.S.v3&&H.S.v3.ck)||{}; o.scriptCk=Object.keys(ck2).join('');
ok('scriptCamKeys', !!(ck2.r&&ck2.r.length>=3));
// 3D render with a tilt: no errors, canvas drawn
document.getElementById('tab-edit').click(); await sleep(300);
const rk=(ck2.r||[]).filter(k=>k[1]>5)[0]; if(rk){ H.seek(rk[0]); await sleep(800); }
const cv=[...document.querySelectorAll('canvas')].filter(x=>x.width>50&&x.offsetParent!==null); ok('canvas', cv.length>0);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
