(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
HS3DSTUDIO.open(); const f=document.querySelector('#studio3dov iframe');
for(let i=0;i<120;i++){ if(f.contentWindow.ST&&f.contentWindow.ST.ready) break; await sleep(500); }
const W=f.contentWindow, ST=W.ST; o.ready=!!(ST&&ST.ready);
ST.rset.res=1080; ST.rset.fps=24;
const r=await ST.renderVideo({from:0,to:0.25}); o.render=r?r.name+' '+r.encoder+' '+r.blob.size:'null';
if(r) ST.download(r.blob,r.name); await sleep(800);
o.panel=!document.getElementById('rdy').hidden; o.panelName=document.getElementById('rdyn').textContent; o.studioHidden=document.getElementById('studio3dov').style.display;
document.getElementById('rdy').hidden=true; HS3DSTUDIO.open(); await sleep(300);
let saved=''; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ saved+=this.download+';'; };
const s=await ST.renderStill(); await sleep(600); o.still=s?s.name:'null';
await ST.exportFile(); await sleep(600);
HTMLAnchorElement.prototype.click=oc; o.topSaves=saved; o.studioStill=document.getElementById('studio3dov').style.display;
HS3DSTUDIO.close();
return o;})()
