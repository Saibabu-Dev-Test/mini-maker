(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true; window.__shots={};
try{
try{MMScript.state().voice=false;}catch(e){}
await HSdrafts.fresh(); await sleep(300); HS.setFrame('16:9'); await sleep(200);
const M3=await HS3D.load(); for(let i=0;i<200&&!(HS3D.ready());i++) await sleep(250);
window.chars.length=0; window.objs.length=0; HS.clips().length=0; document.getElementById('blank').click(); await sleep(300); HS.clips().forEach(c=>{c.bg=window.__bg||'sky';}); o.clips=HS.clips().map(c=>c.kind+':'+c.bg);
const base=(type,o)=>Object.assign({type, skin:"#e0ac7e", hair:/woman|girl/.test(type)?"long":"short", hairCol:"#1b1b1b", top:"tshirt", bottom:"pants", shoes:"sneakers", topCol:"#3f7fd0", botCol:"#2b3a55", shapePreset:"normal", shape:{}, outfit:"", beard:false, mustache:false, glasses:false, bindi:false, cap:false, watch:false, bag:false},o);
const add=(name,look,x)=>{ const p={type:"person",name,o:look,act:"Idle",dir:"lr",shot:"full",face:"front",facePk:false,head:{turn:0,tilt:0},acts:[],a:0,b:10,x,y:0.95,sz:100,flip:false}; window.chars.push(p); return p; };
const W=+(window.__W||3840), H=+(window.__H||2160);
const scenes={
 group:()=>{ add('Ravi',base('man',{top:'tshirt',topCol:'#e8833a',bottom:'pants',botCol:'#33415c'}),0.08);
  add('Priya',base('woman',{top:'kurta',topCol:'#2e9e8f',bottom:'pants',botCol:'#f2e6d0',bindi:true}),0.19);
  add('Chinnu',base('girl',{topCol:'#f06292',bottom:'skirt',botCol:'#7e57c2'}),0.29);
  ['Rama','Sita','Hanuman','Krishna'].forEach((n,i)=>MM123.addPerson(n,0.41+i*0.115));
  add('Tata',base('oldman',{top:'shirt',topCol:'#f5f5f5',bottom:'dhoti',botCol:'#fff8e1',mustache:true,glasses:true}),0.88);
  window.objs.push({type:'dog',x:50,y:99,s:55,a:0,b:10,act:'',mv:'',layer:'front'}); },
 sita:()=>{ MM123.addPerson('Sita',0.5); },
 ref:()=>{ add('Priya',base('woman',{top:'tshirt',topCol:'#f6efe2',bottom:'skirt',botCol:'#2e9e8f',bindi:false,hair:'long',hairCol:'#5a3418',skin:'#e8b48a'}),0.5); },
 priya:()=>{ add('Priya',base('woman',{top:'kurta',topCol:'#2e9e8f',bottom:'pants',botCol:'#f2e6d0',bindi:true,hairCol:'#4a2a18'}),0.5); },
 hanuman:()=>{ MM123.addPerson('Hanuman',0.5); },
 krishna:()=>{ MM123.addPerson('Krishna',0.5); }
};
const which=window.__scene||'group'; scenes[which]();
window.chars.forEach(c=>{c.a=0;c.b=10;});
window.chars.forEach(c=>{c.sz=which==='group'?(+window.__gsz||72):100; c.shot=which==='group'?'wide':(window.__shot||'close');});
HS.S.v3.on=true; if(window.__hq!==0) HS.S.hq=true; HS.S.v3.env=window.__env||'park'; HS.S.v3.cam=window.__cam||(which==='group'?{angle:'front',zoom:0.8,height:0}:{angle:'front',zoom:1,height:0}); HS.recompute(); await sleep(500);
const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d');
for(const st of (window.__styles||['normal','cartoon'])){ HS.S.v3.style=st; HS.render(g,W,H,1.0); await sleep(300); HS.render(g,W,H,1.0); await sleep(300); HS.render(g,W,H,1.0);
  __shots[which+'_'+st]=cv.toDataURL('image/png'); }
o.n=window.chars.length; o.objs=window.objs.length;
}catch(e){o.err=String(e&&e.stack||e);} return o;})()
