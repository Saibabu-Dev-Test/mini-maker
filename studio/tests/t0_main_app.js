(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};
for(const t of ['edit','colour','prompt','script','draw','music','people','objects','export']){document.getElementById('tab-'+t).click(); await sleep(150);}
document.getElementById('tab-studio3d').click(); await sleep(500);
const f=document.querySelector('#studio3dov iframe'); o.iframe=!!f;
for(let i=0;i<80;i++){ if(f.contentWindow.ST&&f.contentWindow.ST.ready) break; await sleep(250);} o.ready=!!(f.contentWindow.ST&&f.contentWindow.ST.ready);
o.objs=f.contentWindow.ST.objects().length;
f.contentWindow.document.getElementById('bclose').click(); await sleep(800);
o.hidden=document.getElementById('studio3dov').style.display;
document.querySelector('[data-go="tab-studio3d"]').click(); await sleep(300); o.reopen=document.getElementById('studio3dov').style.display;
return o;})()
