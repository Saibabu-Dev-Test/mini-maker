(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; MMScript.state().voice=false;
document.getElementById('tab-director').click(); await sleep(300);
const box=document.getElementById('dirbox');
box.querySelector('[data-dk="teamstart"]').click(); await sleep(300);
const D=MMDIR.state(); o.cast=D.plan.cast.map(c=>c.name+(c.hero?'*':'')+':'+(c.powers||[]).join('+')).join(' ');
o.scenes=D.plan.scenes.length; o.shots=D.plan.scenes.reduce((a,s)=>a+s.shots.length,0);
o.series=D.series.map(s=>s.name+'/'+s.episodes.length).join(','); o.lib=D.cast.length;
// create your hero
document.getElementById('mkname').value='Surya Kiran'; document.getElementById('mksuit').value='#ff8f00';
document.querySelectorAll('.mkpw').forEach(x=>{ if(x.value==='fire'||x.value==='flying') x.checked=true; });
document.getElementById('mkemb').value='letter'; document.getElementById('mklet').value='SK';
box.querySelector('[data-dk="mkhero"]').click(); await sleep(200);
const sk=D.cast.filter(c=>c.name==='Surya Kiran')[0]; o.made=sk?JSON.stringify({p:sk.powers,e:sk.hero.emblem,t:sk.hero.embTxt,fx:sk.hero.fxCol,cape:sk.hero.cape}):'none';
// delete it again
const idx=D.cast.indexOf(sk); box.querySelector('[data-dk="castdel"][data-i="'+idx+'"]').click(); await sleep(200);
o.afterDel=D.cast.some(c=>c.name==='Surya Kiran');
// offline plan with team names
D.story='At night Vajra summons lightning on the city road. Bheem jumps and does a ground slam. Kavach raises his shield.'; 
const pl=MMDIR.offline(D.story,[].concat(MMTEAM.TEAM)); o.offline=pl.scenes.map(s=>s.shots.map(b=>b.who+':'+(b.action||'')+':'+(b.vfx||[]).join('+')).join(' | ')).join(' || ');
// build the team episode in 2D (fast)
const ep=MMTEAM.episode(); ep.mode='2d'; MMDIR.setPlan(ep,'test'); D.mode='2d';
const ok=await MMDIR.build(MMDIR.state().plan,'replace'); o.build=ok;
await sleep(500);
const hx=(window.objs||[]).filter(x=>String(x.type).indexOf('pro_hx_')===0); o.fx=hx.length;
o.fxCol=hx.filter(x=>x.type==='pro_hx_lightning').map(x=>x.pa.col).join(',');
o.chars=(window.chars||[]).length; o.noSuit=(window.chars||[]).filter(c=>!(c.o&&c.o.suit==='hero')).map(c=>c.name).join(','); o.heroSuits=(window.chars||[]).filter(c=>c.o&&c.o.suit==='hero').length;
// Script keywords: costume + hero FX
const M=MMScript, S=M.state(); S.mode3d=false;
S.scenes=[M.empty()]; S.scenes[0].src='EXT. CITY ROAD - NIGHT\n\nVajra suits up. Vajra summons lightning at the robot.\n\nAgni throws a fireball.\n\nRavi stays in plain clothes.\n\nVAJRA\nTeam, go!';
const s=M.reparse(0); o.hon=JSON.stringify(s.hon||{}); o.who=s.who.join(',');
await M.buildAll(); await sleep(800);
const sx=(window.objs||[]).filter(x=>x.ssc===S.scenes[0].sid&&String(x.type).indexOf('pro_hx_')===0);
o.scriptFx=sx.map(x=>x.type.slice(7)+'@'+x.pa.col).join(' ');
const vj=(window.chars||[]).filter(c=>c.name==='Vajra'&&c.ssc===S.scenes[0].sid)[0]; o.vajraSuit=vj&&vj.o&&vj.o.suit; o.vajraFol=sx.some(x=>vj&&x.pa.fol===vj.uid);
// series delete
document.getElementById('tab-director').click(); await sleep(200); MMDIR.view(); await sleep(100);
const ns=D.series.length; const db=box.querySelector('[data-dk="serdel"]'); if(db){db.click(); await sleep(200);} o.serDel=ns+'->'+D.series.length;
document.getElementById('tab-director').click(); MMDIR.view(); document.getElementById('dirmk').scrollIntoView(); await sleep(200);
return o;})()
