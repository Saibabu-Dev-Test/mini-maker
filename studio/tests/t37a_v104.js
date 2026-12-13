(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v104 draft keyframes, step 1 of 2: build a project with keys everywhere, let autosave store it (run2.py reloads, then t37b)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id);
await HSdrafts.fresh(); await sleep(500);
$('tab-director').click(); await sleep(200); MMDIR.state().mode='3d';
MMDIR.setPlan(MMDIR.offline('Ravi waves. Sita runs to the park.',[{name:'Ravi',type:'man',clothes:'casual'},{name:'Sita',type:'woman',clothes:'casual'}]),'test');
ok('built', await MMDIR.build(MMDIR.state().plan,'replace')===true);
$('tab-edit').click(); await sleep(300);
const rv=chars.find(x=>x.name==='Ravi'); rv.kf={x:[[0.6,0,'io'],[1.6,20,'io']], s:[[1.6,1.2,'io']]};
H.S.v3.ck={z:[[1,1,'io'],[3,1.4,'io']]};
H.seek(0.5); const fx=MMHERO.add('shock',{ch:rv,select:false}); fx.kf={o:[[0.1,0.3,'lin'],[0.8,1,'out']]};
const cl=H.clips()[0]; cl.op=0.8; cl.cbr=1.2; cl.vol=0.5;
// a music track with a lane / offset / mute (generated mood track)
const md=Object.keys(H.MOODS)[0]; const buf=await H.genTrack(md,0); H.S.music.push(HSmusX({id:H.S.seq++,name:H.MOODS[md].name+' 1',buf,start:0.5,end:4,vol:0.4,fade:true,loop:false},{off:0.3,mute:true,lane:1})); H.listMusic(); H.musicSync();
HSlayers.draw(); await sleep(300); MMKeys.refresh(); await sleep(100);
o.keysBefore=MMKeys.list().length;
document.dispatchEvent(new Event('change')); await sleep(2500);
const all=await new Promise(r=>{const q=indexedDB.open('hark-studio',2);q.onsuccess=()=>{const tx=q.result.transaction(q.result.objectStoreNames[0],'readonly');const g=tx.objectStore(q.result.objectStoreNames[0]).get('snapshot');g.onsuccess=()=>r(g.result);};});
const d=JSON.parse(all); o.saved={pid:d.pid, chars:d.chars.length, rvkf:JSON.stringify(d.chars.find(c=>c.name==='Ravi').kf), ck:JSON.stringify(d.v3.ck), objkf:JSON.stringify((d.objs.find(x=>x.type==='pro_hx_shock')||{}).kf), clip:[d.clips[0].op,d.clips[0].cbr,d.clips[0].vol], music:JSON.stringify(d.music)};
localStorage.setItem('__t37pid', d.pid);
}catch(e){ fails.push('EXC '+e.message+' '+(e.stack||'').slice(0,300)); }
o.fails=fails; return o; })()
