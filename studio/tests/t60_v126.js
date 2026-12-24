(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={},ck={};const ok=(k,v)=>{ck[k]=!!v;};window.confirm=()=>true;
try{ try{MMScript.state().voice=false;}catch(e){}
await HSdrafts.fresh(); await sleep(300);
ok('version',/Mini Maker v12[6-9]/.test(document.getElementById('appver').textContent) && !!window.MM126);
window.chars.length=0; MM123.addPerson('Sita',0.5); const c=window.chars[window.chars.length-1];
const S=MM126.sareeOf(c.o||c.look||c); o.S=S; ok('sitaSaree',S&&S.blouse&&S.pallu&&S.pleats&&S.zari);
ok('plainNoBlouse', MM126.sareeOf({top:'saree',topCol:'#d81b60'}).blouse===null);
ok('pleatsOff', MM126.sareeOf({top:'saree',pleats:'off'}).pleats===false);
ok('notSaree', MM126.sareeOf({top:'tshirt'})===null);
ok('editor', /id="psaree"/.test(document.documentElement.innerHTML) || !!document.getElementById('psaree') || /psaree/.test(document.querySelector('script:not([src])')?document.documentElement.outerHTML:''));
const sf=await fetch('storyfile.js').then(r=>r.text()); ok('seetaMap', /nameOf/.test(sf));
}catch(e){o.err=String(e&&e.stack||e);} o.ck=ck; o.pass=!o.err&&Object.values(ck).every(Boolean); return o;})()
