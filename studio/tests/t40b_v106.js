(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v106 · part B · 📷 Photo → Character (real MediaPipe face + pose on studio/tests/assets/person.jpg, a generated full-body photo):
// + Add Video with a photo asks → Make character from photo → face cut-out, colours, body → Save to Cast + add to the scene →
// ✨ Animate (Wave); the face shows in 2D and 3D (close shot, compared with the same character without the face); expressions
// move the photo mouth; Cast library (📷, ＋ add); usable by name in the Script tab and the Auto Director; the video →
// animation "Character" dropdown puts the moves on the photo face; project snapshot keeps it.
//   MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t40b_v106.js shot.png 412 915
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id); window.__shots={};
await HSdrafts.fresh(); await sleep(400);
const pb=await (await fetch('studio/tests/assets/person.jpg')).blob(), pf=new File([pb],'person.jpg',{type:'image/jpeg'});
const dt=new DataTransfer(); dt.items.add(pf); $('file').files=dt.files; $('file').dispatchEvent(new Event('change',{bubbles:true})); await sleep(400);
ok('askPhoto', !!$('mmaskchar') && !!$('mmaskclip') && H.clips().length===0);
$('mmaskchar').click(); await sleep(200); ok('photoSheet', !!$('mmface') && /Photo → Character/.test($('mmface').textContent));
for(let i=0;i<120 && !$('mmfsave') && !/x-mmf__err/.test(($('mmfst')||{}).className||'');i++) await sleep(250);
o.status=($('mmfst')||{}).textContent; ok('faceAndBody', /full body/.test(o.status) && !!$('mmfsave'));
ok('faceCrop', /^data:image\/(webp|png)/.test($('mmfimg').src) && /real video face swap/.test($('mmface').textContent));
$('mmfname').value='Ravi'; document.querySelector('#mmftype [data-ty="man"]').click(); $('mmfsave').click(); await sleep(500);
const c=chars.find(x=>x.name==='Ravi'); const L=c&&c.o;
o.look=L&&{skin:L.skin,hairCol:L.hairCol,topCol:L.topCol,botCol:L.botCol,shape:L.shape,face:L.face&&L.face.img.length};
const hx=h=>parseInt(h.slice(1),16), ch=(h,k)=>(hx(h)>>(16-8*k))&255;
ok('photoColours', !!L && ch(L.topCol,2)>ch(L.topCol,0)+40 && Math.abs(ch(L.botCol,0)-ch(L.botCol,2))<30 && ch(L.botCol,0)<110 && ch(L.skin,0)>ch(L.skin,2));
ok('onScene', !!c && !!L.face && H.clips().length===1 && c.b>c.a);
const cast=MMTEAM.cast().find(x=>x.name==='Ravi'); ok('inCast', !!cast && !!cast.look && cast.look.face.id===L.face.id);
ok('animateSheet', !!$('mmfacts')); document.querySelector('#mmfacts [data-act="Wave"]').click(); await sleep(200);
ok('presetAction', c.acts.length===1 && c.acts[0].act==='Wave'); $('mmfdone').click();
await MMFACE.whenAll(); await sleep(300);
// the face in 2D and 3D: close shot, with and without the photo face
const R=(tt,w,h)=>{ const q=document.createElement('canvas'); q.width=w; q.height=h; const x=q.getContext('2d',{willReadFrequently:true}); H.render(x,w,h,tt); return q; };
const cnt=(A,B)=>{ const a=A.getContext('2d').getImageData(0,0,A.width,A.height).data, b=B.getContext('2d').getImageData(0,0,B.width,B.height).data; let n=0; for(let k=0;k<a.length;k+=4) if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>60) n++; return n; };
const dif=(A,B)=>{ const a=A.getContext('2d').getImageData(0,0,A.width,A.height).data, b=B.getContext('2d').getImageData(0,0,B.width,B.height).data; let d=0; for(let k=0;k<a.length;k+=4) d+=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]); return d/(a.length/4); };
c.shot='close'; c.emo=null; const tt=c.a+0.4;
H.S.v3.on=false; const a2=R(tt,480,270); const fsave=c.o.face; delete c.o.face; const b2=R(tt,480,270); c.o.face=fsave; const a2b=R(tt,480,270);
o.diff2d=+dif(a2,b2).toFixed(2); o.px2d=cnt(a2,b2); ok('face2d', o.px2d>1500 && cnt(a2,a2b)<20); window.__shots.face2d=a2.toDataURL();
// expressions move the photo mouth (Laughing = jaw open, eyes half closed)
c.emo='Laughing'; const l2=R(tt,480,270); c.emo=null; o.laugh2d=+dif(l2,a2).toFixed(2); ok('expr2d', o.laugh2d>0.5); window.__shots.laugh2d=l2.toDataURL();
H.S.v3.on=true; await HS3D.load(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++){ R(tt,160,90); await sleep(250); } ok('ready3d', HS3D.ready());
R(tt,480,270); await sleep(100); const a3=R(tt,480,270); delete c.o.face; R(tt,480,270); await sleep(100); const b3=R(tt,480,270); c.o.face=fsave; R(tt,480,270); await sleep(100); const a3b=R(tt,480,270);
o.diff3d=+dif(a3,b3).toFixed(2); o.px3d=cnt(a3,b3); ok('face3d', o.px3d>1000 && cnt(a3,a3b)<50); window.__shots.face3d=a3.toDataURL();
c.emo='Laughing'; R(tt,480,270); await sleep(100); const l3=R(tt,480,270); c.emo=null; o.laugh3d=+dif(l3,a3).toFixed(2); ok('expr3d', o.laugh3d>0.3); window.__shots.laugh3d=l3.toDataURL();
c.shot='wide';
// project snapshot (drafts / .hsp.json) carries the face
const snap=HSproj.snapshot(); ok('snapshotKeepsFace', snap.chars.some(x=>x.name==='Ravi'&&x.o&&x.o.face&&x.o.face.img===fsave.img));
// Cast library: 📷 + ＋ add
$('tab-director').click(); await sleep(400); MMDIR.view(); await sleep(200);
const addB=document.querySelector('[data-dk="castadd"]'); ok('castLibraryUI', !!addB && /📷 Ravi/.test(document.body.innerText) && !!document.querySelector('[data-dk="castphoto"]'));
const n0=chars.length; addB.click(); await sleep(300); ok('castAdd', chars.length===n0+1 && chars[chars.length-1].o.face && chars[chars.length-1].o.face.id===fsave.id);
// Script tab by name
await HSdrafts.fresh(); await sleep(400);
const M=MMScript, S=M.state(); S.voice=false; S.mode3d=true; S.scenes=[M.empty()]; S.scenes[0].src='EXT. PARK - DAY\n\nRavi waves.\n\nRAVI\nHello friends!'; M.reparse(0); try{M.view();}catch(e){} document.querySelectorAll('textarea[data-src="0"]').forEach(t=>t.value=S.scenes[0].src);
await M.buildAll(); for(let i=0;i<120 && (M.busy()||!H.clips().length);i++) await sleep(250);
o.scriptAll=chars.map(x=>x.name); const sc=chars.find(x=>x.name.toLowerCase()==='ravi'); o.scriptChar=sc&&{name:sc.name,face:!!(sc.o&&sc.o.face),top:sc.o.topCol};
ok('scriptByName', !!sc && !!sc.o.face && sc.o.face.id===fsave.id && sc.o.topCol===L.topCol);
// Auto Director by name (the plan only names him)
await HSdrafts.fresh(); await sleep(400);
const pl=MMDIR.validate({title:'Test',cast:[{name:'Ravi'},{name:'Sita'}],scenes:[{place:'park',time:'day',shots:[{who:'Ravi',say:'Hi Sita',action:'Wave'},{who:'Sita',say:'Hello',action:'Idle'}]}]}).plan;
ok('directorPlan', !!(pl.cast[0].look&&pl.cast[0].look.face) && !pl.cast[1].look);
await MMDIR.build(pl,'replace'); for(let i=0;i<160 && (MMScript.busy()||!chars.length);i++) await sleep(250); await sleep(500);
const dc=chars.find(x=>x.name==='Ravi'), ds=chars.find(x=>x.name==='Sita'); o.dirChars=chars.map(x=>x.name+(x.o&&x.o.face?'📷':''));
ok('directorByName', !!dc && !!dc.o.face && dc.o.face.id===fsave.id && !!ds && !ds.o.face);
// video → animation: the Character dropdown puts the moves on the photo face (mock analysis)
await HSdrafts.fresh(); await sleep(400);
const P=(x,y,z)=>({x,y,z:z||0}), img=(cx)=>{ const a=new Array(33).fill(0).map(()=>P(cx,0.6)); a[0]=P(cx,0.45); a[11]=P(cx+0.03,0.5); a[12]=P(cx-0.03,0.5); a[23]=P(cx+0.02,0.65); a[24]=P(cx-0.02,0.65); a[27]=P(cx+0.02,0.88); a[28]=P(cx-0.02,0.88); a[31]=P(cx+0.025,0.9); a[32]=P(cx-0.025,0.9); return a; };
const wld=()=>new Array(33).fill(0).map((_,i)=>P(i%2?0.1:-0.1,(i-16)/40,0)); const fr=[]; for(let f=0;f<45;f++) fr.push([{img:img(0.3+f*0.005),world:wld(),face:{jaw:f>20?0.8:0,blL:0,blR:0,sm:0,bu:0,pk:0,bd:0}}]);
const an=MMV2A.fromFrames(fr,30,{aspect:16/9}); const made=MMV2A.apply(an,0); const pc=made[0];
const ci=MMFACE.castList().findIndex(x=>x.name==='Ravi'); MMV2A.pickChar(pc,'cast:'+ci); await sleep(300);
ok('dropdownPhotoFace', pc.name==='Ravi' && !!pc.o.face && pc.o.face.id===fsave.id && !!pc.mocap && !!pc.fcap);
MMV2A.pickChar(pc,'auto'); ok('dropdownBack', !pc.o.face && !!pc.mocap);
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
