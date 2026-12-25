(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v128 · owner 2026-12-25: "Cartoon 3D" style (Pixar-like: big head, big glossy eyes, rosy cheeks, soft light, painted sky) as an
// EXTRA style next to the normal look (3D → Style: Normal / Cartoon 3D), for library people, epic characters, video people, animals.
//  MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t62_v128.js shot.png 915 412   (and 412 915)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id); window.__shots={};
try{
try{MMScript.state().voice=false;}catch(e){}
const sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v128/.test($('appver').textContent) && /mm-v128/.test(sw) && /v128\.js/.test(sw) && !!window.MM128);
ok('styleSelect', !!$('v3style') && [...$('v3style').options].map(x=>x.value).join()==='normal,cartoon');
await HSdrafts.fresh(); await sleep(300); HS.setFrame('16:9'); await sleep(200);
const M=await HS3D.load(); for(let i=0;i<200&&!HS3D.ready();i++) await sleep(250);
window.chars.length=0; window.objs.length=0; HS.clips().length=0; $('blank').click(); await sleep(300); HS.clips().forEach(c=>c.bg='sky');
const look={type:'woman',skin:'#e0ac7e',hair:'long',hairCol:'#1b1b1b',top:'kurta',bottom:'pants',shoes:'sandals',topCol:'#2e9e8f',botCol:'#f2e6d0',shapePreset:'normal',shape:{},outfit:''};
window.chars.push({type:'person',name:'Priya',o:look,act:'Idle',dir:'lr',shot:'wide',face:'front',facePk:false,head:{turn:0,tilt:0},acts:[],a:0,b:10,x:0.3,y:0.95,sz:80});
const sita=MM123.addPerson('Sita',0.6); sita.a=0; sita.b=10; sita.sz=80;
window.objs.push({type:'dog',x:80,y:97,s:60,a:0,b:10,act:'',mv:''});
HS.S.v3.on=true; HS.S.v3.env='park'; HS.S.v3.cam={angle:'front',zoom:0.6,height:0}; HS.recompute(); window.__mm3dProbe=1;
const W=640,H=360, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d',{willReadFrequently:true});
const shot=async st=>{ HS.S.v3.style=st; $('v3style').value=st; for(let k=0;k<3;k++){ HS.render(g,W,H,1); await sleep(200); } return g.getImageData(0,0,W,H).data; };
const N=await shot('normal'); const pN=M.probe(window.chars[0]), sN=M.probe(sita);
__shots.normal=cv.toDataURL('image/png');
const C=await shot('cartoon'); const pC=M.probe(window.chars[0]), sC=M.probe(sita);
__shots.cartoon=cv.toDataURL('image/png');
// the sky: the top rows of the cartoon frame are the painted sky, not the project sky drawn over it (the v128 WIP bug)
const px=(D,x,y)=>{const i=(y*W+x)*4; return [D[i],D[i+1],D[i+2]];};
let diff=0,n=0; for(let y=2;y<20;y+=4) for(let x=8;x<W;x+=24){ const a=px(N,x,y),b=px(C,x,y); diff+=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]); n++; }
o.skyDiff=+(diff/n).toFixed(1); HS.S.v3.style='cartoon'; HS.render(g,W,H,1); const sk1=MM128.painted===1 && MM128.skipSky(1)===true; HS.S.v3.style='normal'; const sk0=MM128.skipSky(1)===false;
ok('paintedSkyShows', o.skyDiff>25); ok('skipSkyOnlyCartoon', sk1 && sk0);
o.v128={libr:pC&&pC.v128, sita:sC&&sC.v128};
ok('normalUntouched', !!pN && pN.v128===null && !!sN && sN.v128===null);
ok('bigHeadLibrary', !!(pC&&pC.v128) && pC.v128.head>1.3);
ok('bigHeadEpic', !!(sC&&sC.v128) && sC.v128.head>1.3);
ok('glossyEyes', !!(pC&&pC.v128&&pC.v128.hi2) && !!(sC&&sC.v128&&sC.v128.hi2) && pC.v128.eye>0);
ok('lashesWomen', !!(sC&&sC.v128&&sC.v128.lash));
ok('sareeKept', !!sita.o.epic && sita.o.top==='saree');
let nan=false; [pC,sC].forEach(p=>['head','pelvis','foot_l','foot_r'].forEach(k=>{ const v=p&&p[k]; if(!v||[].concat(v).some(x=>!isFinite(x))) nan=true; })); ok('noNaN', !nan);
// feet stay on the floor with the shorter cartoon legs
o.feet=[pN.foot_l,pC.foot_l]; ok('feetOnFloor', Math.abs(pC.foot_l[1]-pN.foot_l[1])<0.08);
// back to normal = same picture as before
const N2=await shot('normal'); let d2=0; for(let i=0;i<N.length;i+=4*97) d2+=Math.abs(N[i]-N2[i]); o.backDiff=d2; ok('backToNormal', M.probe(sita).v128===null && d2<N.length/4/97*3);
// UI: the Style select is on screen with the 3D options
const sel=$('v3style'); const r=sel.getBoundingClientRect(); o.selRect=[r.left,r.top,r.width,r.height].map(Math.round); o.viewport=innerWidth+'x'+innerHeight;
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
