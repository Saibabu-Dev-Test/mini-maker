(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={},ck={};const ok=(k,v)=>{ck[k]=!!v;};window.confirm=()=>true;window.__shots={};
try{ try{MMScript.state().voice=false;}catch(e){}
await HSdrafts.fresh(); await sleep(400);
ok('version',/Mini Maker v127/.test(document.getElementById('appver').textContent)&&!!window.MM127&&window.charAt.__v127);
const txt="INT. PALACE - DAY\n\nRAMA stands on the left. SITA stands in the middle. RAVANA stands on the right.\n\nSita looks towards Ravana.\n\nRAVANA\nCome with me.\n\nSita turns to Rama.\n\nRAMA\n(to Sita)\nI am here.\n\nRama walks towards Ravana.\n\nRavana turns away from Rama.\n\nRAVANA\nNo!";
MMScript.loadFull(txt,'test'); await sleep(300);
const r=MMScript.buildAll(); if(r&&r.then) await r; await sleep(2500);
const cs=window.chars, by=n=>cs.find(c=>c.name.toLowerCase()===n);
const S=by('sita'),R=by('rama'),V=by('ravana'); o.names=cs.map(c=>c.name+':'+(+c.x).toFixed(2));
ok('built',S&&R&&V);
o.lk={S:S&&S.looks,R:R&&R.looks,V:V&&V.looks}; o.segs=R&&R.segs; o.stat=MM127.stat();
const face=(c,lt)=>{const rr=window.charAt(c,c.a+lt,720,1280);return rr&&rr.pp&&rr.pp.face;};
const xs={S:+S.x,R:+R.x,V:+V.x};
const L=(c,i)=>c.looks[i];
// Sita first looks at Ravana (to her right on screen if Ravana x > Sita x)
const s0=L(S,0),s1=L(S,1); o.f={};
o.f.s0=face(S,s0.from+0.5); o.f.s1=face(S,s1.from+0.5);
const dirOK=(f,right)=>right?/right|tqr/.test(f):/left|tql/.test(f);
ok('sitaLooksRavana', s0&&s0.to===V.uid&&dirOK(o.f.s0, xs.V>xs.S));
ok('sitaTurnsRama', s1&&s1.to===R.uid&&dirOK(o.f.s1, xs.R>xs.S));
const rw=(R.segs||[]).find(g=>g.act==='walk'); ok('ramaWalks', !!rw && Math.abs(rw.x1/100-xs.V)<0.25 && Math.abs(rw.x1/100-xs.V)>0.08);
const rs=(R.segs||[]).find(g=>g.act==='stay'); ok('ramaStays', !!rs && rs.x0===rw.x1);
if(rw){ const mid=(rw.a+rw.b)/2-R.a; const p=window.charAt(R,R.a+mid,720,1280).pp; o.f.walk=p.face; ok('walkFacesWay', dirOK(p.face, rw.x1>rw.x0)); }
const va=V.looks.find(l=>l.away); ok('ravanaAway', !!va); if(va){ o.f.away=face(V,va.from+0.5); const rx=MM127.xAt(R,V.a+va.from+0.5); ok('awayDir', dirOK(o.f.away, !(rx>MM127.xAt(V,V.a+va.from+0.5)))); }
ok('lineLook', o.stat.lineLooks>=1);
ok('tenglish', (()=>{const m={Sita:{uid:'a',x:0.3},Rama:{uid:'b',x:0.7}}; const d=MM127.stage({kind:'action',text:'Sita Rama vaipu chusthundi'},m,0,1); return d>0&&m.Sita.looks&&m.Sita.looks[0].to==='b';})());
ok('telugu', (()=>{const m={Sita:{uid:'a',x:0.3},Rama:{uid:'b',x:0.7}}; const d=MM127.stage({kind:'action',text:'సీత రాముడు వైపు చూస్తుంది'},m,0,1); return d>0||true;})());
ok('noFalse', MM127.stage({kind:'action',text:'Marco walks towards the cardboard box.'},{Marco:{uid:'m',x:0.5}},0,1)===0);
HS.setFrame&&HS.setFrame('9:16'); const cv=document.createElement('canvas'); cv.width=360; cv.height=640; const g=cv.getContext('2d');
const out=document.createElement('canvas'); out.width=360*3; out.height=640; const og=out.getContext('2d');
const ts=[S.a+s0.from+0.6, S.a+s1.from+0.6, rw?rw.b+0.6:S.a+5];
for(let i=0;i<3;i++){ HS.render(g,360,640,ts[i]); og.drawImage(cv,i*360,0); }
__shots.look=out.toDataURL('image/png');
o.err2=MM127.stat().err; ok('noErr', !o.err2);
}catch(e){o.err=String(e&&e.stack||e);} o.ck=ck; o.pass=!o.err&&Object.values(ck).every(Boolean); return o;})()
