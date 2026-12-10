(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
document.getElementById('tab-director').click(); await sleep(300);
const box=document.getElementById('dirbox'); const D=MMDIR.state();
const team=MMTEAM.TEAM.map(c=>c.name); o.startHas=team.every(n=>D.cast.some(c=>c.name===n));
o.locks=box.querySelectorAll('[aria-label="Ready-made, locked"]').length; o.teamBins=team.filter(n=>box.querySelector('[aria-label="Delete '+n+'"]')).length;
const vi=D.cast.findIndex(c=>c.name==='Vajra'); const b=document.createElement('b'); b.dataset.dk='castdel'; b.dataset.i=vi; box.appendChild(b); b.click(); await sleep(200);
o.vajraAfterDel=D.cast.some(c=>c.name==='Vajra');
document.getElementById('mkname').value='Agni'; box.querySelector('[data-dk="mkhero"]').click(); await sleep(200); o.agniCount=D.cast.filter(c=>c.name==='Agni').length; o.agniIsTeam=JSON.stringify(D.cast.find(c=>c.name==='Agni').hero)===JSON.stringify(MMTEAM.byName('Agni').hero);
document.getElementById('mkname').value='Surya'; box.querySelector('[data-dk="mkhero"]').click(); await sleep(200);
const si=D.cast.findIndex(c=>c.name==='Surya'); o.userBin=!!box.querySelector('[data-dk="castdel"][data-i="'+si+'"]'); box.querySelector('[data-dk="castdel"][data-i="'+si+'"]').click(); await sleep(200); o.suryaGone=!D.cast.some(c=>c.name==='Surya');
const cc=box.querySelector('[data-dk="castclear"]'); if(cc){cc.click(); await sleep(200);} o.afterClear=team.every(n=>D.cast.some(c=>c.name===n));
return o;})()
