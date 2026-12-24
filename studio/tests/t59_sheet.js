(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true; window.__shots={};
// v126 contact sheet (not a pass/fail test): the 4 epic women, front + side, 2D + 3D → __shots.sheet
try{ try{MMScript.state().voice=false;}catch(e){} const H=HS; await HSdrafts.fresh(); await sleep(300);
H.setFrame('9:16'); await sleep(200);
const W=270,Hh=480, cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const g=cv.getContext('2d',{willReadFrequently:true});
const out=document.createElement('canvas'); out.width=W*4; out.height=Hh*4+0; const og=out.getContext('2d'); og.fillStyle='#fff'; og.fillRect(0,0,out.width,out.height);
const names=['Sita','Kaikeyi','Draupadi','Kunti'];
const Z=+(window.__zoom||1);
const draw=async(name,face,three,col,row)=>{ window.chars.length=0; MM123.addPerson(name,0.5); const c=window.chars[window.chars.length-1]; c.face=face; c.act='Idle'; c.x=0.5; c.sz=100*Z; c.y=0.95+(Z>1?(Z-1)*0.55:0);
  H.S.v3.on=three; H.recompute(); const t=c.a+0.5; H.render(g,W,Hh,t); await sleep(three?400:50); H.render(g,W,Hh,t+0.0001); await sleep(three?200:10); H.render(g,W,Hh,t+0.0002);
  og.drawImage(cv,col*W,row*Hh); og.fillStyle='#000'; og.font='14px sans-serif'; og.fillText(name+' '+face+' '+(three?'3D':'2D'),col*W+4,row*Hh+16); };
for(let i=0;i<4;i++){ await draw(names[i],'front',false,i,0); await draw(names[i],'right',false,i,1); }
const M=await HS3D.load(); for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
for(let i=0;i<4;i++){ await draw(names[i],'front',true,i,2); await draw(names[i],'right',true,i,3); }
__shots.sheet=out.toDataURL('image/png'); o.stat=MM126.stat();
}catch(e){o.err=String(e&&e.stack||e);} return o; })()
