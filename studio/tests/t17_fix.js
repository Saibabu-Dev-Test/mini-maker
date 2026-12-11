(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v84 bug list test · expression at the playhead, powers inside the frame, 3D frame cache (no duplicate person),
// sharper still frames, hero FX that follow the person through 3D camera orbit / zoom
//   python3 studio/tests/run.py index.html studio/tests/t17_fix.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS;
document.getElementById('tab-director').click(); await sleep(200);
MMDIR.state().mode='3d'; MMDIR.setPlan(MMDIR.offline('Ravi waves at the park. Ravi smiles. Ravi walks.',[{name:'Ravi',type:'man',clothes:'casual'}]),'test'); ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250); ok('ready3d', !!(window.HS3D&&HS3D.ready()));
document.getElementById('tab-edit').click(); await sleep(300);
const c=window.chars.find(x=>x.name==='Ravi'); if(c.b-c.a<8) c.b=c.a+8; H.S.v3.ck={};
H.durSync&&H.durSync();
// 1 · expression at the playhead covers 2 s only, never the whole action step under it
c.acts=[{act:'Walk',dir:'lr',from:0,to:+(c.b-c.a).toFixed(2)}];
HSlayers.select('char',c); await sleep(500);
H.seek(c.a+1); await sleep(100);
const qe=document.querySelector('#ceqa [data-qe="Happy"]'); ok('qeButton', !!qe); qe&&qe.click(); await sleep(300);
const em=t=>window.charAt(c,t,360,640).pp.emo;
o.emos=JSON.stringify(c.emos); ok('emoRange', !!c.emos && c.emos.length===1 && Math.abs(c.emos[0].from-1)<0.05 && Math.abs(c.emos[0].to-3)<0.05 && !c.acts[0].emo);
ok('emoAtPlayhead', em(c.a+2)==='Happy'); ok('emoNotLater', em(c.a+4)!=='Happy' && em(c.a+0.5)!=='Happy');
await sleep(2700); if(H.S.playing) document.getElementById('play').click(); H.seek(c.a+1); await sleep(100); document.querySelector('#ceqa [data-qe="Sad"]').click(); await sleep(200); ok('emoReplace', c.emos.length===1 && c.emos[0].emo==='Sad');
// the People tab's own picked face never leaks onto the screen
const cw=document.createElement('canvas'); cw.width=360; cw.height=640; const gx=cw.getContext('2d');
const R=async(t,W,Hh)=>{ const q=document.createElement('canvas'); q.width=W||360; q.height=Hh||640; const x=q.getContext('2d',{willReadFrequently:true}); H.render(x,q.width,q.height,t); return x; };
// 2 · powers stay inside the frame (Super jump, Fly), Sky jump still leaves on purpose
const jumpIn=async(act)=>{ c.acts=[{act:act,dir:'lr',from:0,to:4}]; c.emos&&delete c.emos; let worst=1, side=0, kept=0;
  for(let k=1;k<20;k++){ const t=c.a+k*0.2; await R(t); const A=HS3D.anchor(c,t); if(!A){ continue; } kept++; worst=Math.min(worst,A.head[1]); side=Math.max(side,Math.abs(A.head[0]-0.5)); } return {top:+worst.toFixed(3), side:+side.toFixed(3), n:kept}; };
const sj=await jumpIn('Super jump'); o.superJump=JSON.stringify(sj); ok('superJumpInFrame', sj.n>10 && sj.top>0.0 && sj.side<0.5);
const fl=await jumpIn('Fly'); o.fly=JSON.stringify(fl); ok('flyInFrame', fl.n>10 && fl.top>0.0 && fl.side<0.5);
const sk=await jumpIn('Sky jump'); o.skyJump=JSON.stringify(sk); ok('skyJumpLeaves', sk.top<0);
c.acts=[{act:'Walk',dir:'lr',from:0,to:+(c.b-c.a).toFixed(2)}];
// 3 · 3D frame cache: the same time and size with a different people list is drawn again (no duplicate / missing person)
const t3=c.a+5, px=x=>x.getImageData(0,0,x.canvas.width,x.canvas.height).data, diff=(A,B)=>{ let d=0; for(let k=0;k<A.length;k+=4) d+=Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1]); return d/(A.length/4); };
H.seek(t3); const A1=px(await R(t3)); const keep=window.chars; const cp=JSON.parse(JSON.stringify(c)); cp.uid='copy1'; cp.acts=[]; cp.x=0.25; delete cp.emos;
window.chars=keep.concat([cp]); const A2=px(await R(t3)); window.chars=keep; const A3=px(await R(t3));
o.cache='with copy '+diff(A1,A2).toFixed(2)+' back '+diff(A1,A3).toFixed(2); ok('cacheSeesNewPerson', diff(A1,A2)>0.5); ok('cacheBackToOne', diff(A1,A3)<0.5);
// 4 · sharper still frames on a phone: a paused phone preview draws 3D at 720p (desktop is 720 already); export size unchanged
const inf=HS3D.mod().info(); o.caps='cap '+inf.cap+' still '+inf.still+' now '+inf.capNow(1080); ok('stillCap', inf.still===720 && inf.capNow(1080)>=Math.min(720,inf.cap>=720?720:inf.cap));
// 5 · hero FX follow the 3D person through camera orbit / zoom / track
const ob=MMHERO.add('lightning',{ch:c}); ok('fxAdded', !!ob); if(ob){ ob.a=c.a+4; ob.b=c.a+7; }
const tf=c.a+5.5; const fig=async ck=>{ H.S.v3.ck=ck; await R(tf); const A=HS3D.anchor(c,tf); const F=MMHERO.figure(ob,tf,360,640,null,ob.pa); return {A,F}; };
const f0=await fig({}), f1=await fig({o:[[0,40,'lin']],z:[[0,1.7,'lin']]}), f2=await fig({x:[[0,1.2,'lin']]});
const near=(F,A)=>!!(F&&A&&F.a3===1&&Math.abs(F.hx-A.head[0]*360)<1&&Math.abs(F.hy-A.head[1]*640)<1);
o.fxHead='base '+(f0.F&&f0.F.hx.toFixed(1))+' orbit+zoom '+(f1.F&&f1.F.hx.toFixed(1))+' track '+(f2.F&&f2.F.hx.toFixed(1));
ok('fxOnHead', near(f0.F,f0.A) && near(f1.F,f1.A) && near(f2.F,f2.A));
ok('fxMovesWithCamera', !!(f0.F&&f1.F&&f2.F) && (Math.abs(f1.F.hx-f0.F.hx)>5||Math.abs(f1.F.hy-f0.F.hy)>5) && Math.abs(f2.F.hx-f0.F.hx)>5);
ok('fxBiggerOnZoom', !!(f0.F&&f1.F) && f1.F.U>f0.F.U*1.2);
// back-layer effects get this frame's pose too (people are posed before effects behind them)
const ob2=MMHERO.add('aura',{ch:c}); if(ob2){ ob2.a=c.a+4; ob2.b=c.a+7; } H.S.v3.ck={o:[[0,-30,'lin']]}; await R(tf+0.3); const Ab=HS3D.anchor(c,tf+0.3); ok('backLayerAnchored', !!Ab);
H.S.v3.ck={};
// preview = export with the follow effect on
const a=px(await R(tf,320,180)); H.S.hq=true; const b=px(await R(tf,320,180)); H.S.hq=false; o.exportVsPreview=+diff(a,b).toFixed(2); ok('previewIsExport', o.exportVsPreview<12);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
