(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v111 · Free vs Pro paywall (owner decision 2026-12-14). Run as a FREE user (MM_FREE=1):
//   MM_FREE=1 MM_MOBILE=1 MM_UA=android python3 studio/tests/run.py index.html studio/tests/t45_v111.js shot.png 915 412   (and 412 915)
// A free: 🔒 on Pro options, basic options free, 720p only, tap on a lock (real touch) = pay sheet + nothing runs, slider / picker
//   reverted, scene 4 locked, the free export mark. B 3D Studio: render free, Download asks ₹99 ONCE per video id (owner price change 2026-12-14), re-download and
//   a re-render of the same scene download free, a changed scene asks again. C test-mode unlock: the tap goes through, no locks,
//   "Pro until", 1080p; expiry (clock + 31 d) locks again, the clock set back keeps it ended. D owner (test key pair): bypass,
//   Owner panel: request paste fills the boxes, bank reminder, tick needed, signed code, duplicate UTR rejected, 4th device
//   rejected, amount must be ₹99 (Pro and a video), made-up UTRs rejected, CSV; video unlock tied to the Gmail; Pro downloads free; buyer: code for the signed-in Gmail + this device works ("Pro until"), another Gmail / expiry does not.
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false; const H=HS, $=id=>document.getElementById(id), P=MMPay, T=MMPay._t;
const toasts=[]; const t0=H.toast; H.toast=m=>{ toasts.push(String(m)); try{ t0(m); }catch(e){} }; const lastToast=()=>toasts[toasts.length-1]||'';
const sw=await (await fetch('sw.js')).text();
ok('version', /v1(1[1-9]|[2-9]\d)/.test($('appver').textContent) && /mm-v1(1[1-9]|[2-9]\d)/.test(sw) && /paywall\.js/.test(sw) && !!window.MMLock);
await P.ready; await HSdrafts.fresh(); await sleep(600); $('blank').click(); await sleep(900); MMLock.refresh(); // a scene, so the top bar shows Pro
const stOpen=()=>!!(window.MMSTUDIO&&MMSTUDIO.isOpen()), stClose=async()=>{ if(stOpen()){ MMSTUDIO.cancel(); await sleep(400); } };
const sheetOpen=()=>P.isOpen(), closeSheet=()=>{ if(P.isOpen()) $('mmclose')?$('mmclose').click():P.close(false); };
// v125.1: since v125 a control shows only while its tool-rail group is on (#mmrail, .mm125off): like a user, tap the group on the rail first
const railTo=async el=>{ const g=el&&el.closest&&el.closest('[data-g125]'); const off=g&&(g.classList.contains('mm125off')||!el.getClientRects().length); if(!off) return; const b=document.querySelector('#mmrail [data-rail="'+g.getAttribute('data-g125')+'"]'); if(!b) return; const r=b.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2; await __touch('touchStart',[{x,y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(400); };
const tapAt=async el=>{ await railTo(el); const r=el.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2; await __touch('touchStart',[{x,y}]); await sleep(40); await __touch('touchEnd',[]); await sleep(350); };
// ---------- A: free user ----------
ok('freeState', P.isTest() && !P.isPro() && !P.isOwner() && P.proUntil()===0);
const lk=s=>{ const e=document.querySelector(s); return !!e && e.classList.contains('mm-lk'); };
o.nlocks=document.querySelectorAll('.mm-lk').length;
ok('locksShown', lk('#mmprobtn') && lk('#tlkey') && lk('[data-hxa="blast"]') && lk('[data-pem="Happy"]') && lk('#mmtkopen') && lk('#scup') && lk('#scpaste') && o.nlocks>=40);
ok('freeNotLocked', !lk('[data-pa="Walk"]') && !lk('[data-pem="Normal"]') && !lk('#render') && !lk('#renderdraft') && !lk('#addchar') && !lk('#blank') && !lk('#st3top') && !lk('[data-qa="Walk"]'));
const res=$('res'); o.resOpts=[...res.options].map(x=>x.textContent);
ok('res720', res.value==='720' && /^720p$/.test(res.options[0].textContent) && res.options.length===4 && [...res.options].slice(1).every(x=>/🔒 Pro/.test(x.textContent)));
ok('exportNote', /Free: 720p/.test($('exprice').textContent) && /Mini Maker" mark in the middle/.test($('exprice').textContent)); // v119: centre mark
// real finger tap on the locked Pro button: the pay sheet opens, Pro mode does NOT start
const pb=$('mmprobtn'); await tapAt(pb);
o.sheetTxt=sheetOpen()?$('mmpay').innerText.slice(0,160):'';
ok('tapOpensSheet', sheetOpen() && /Mini Maker Pro/.test($('mmpay').innerText) && /₹99/.test($('mmpay').innerText) && !stOpen());
ok('sheetOnScreen', (()=>{ const r=$('mmpay').firstElementChild.getBoundingClientRect(); return r.width>200 && r.height>150 && r.right<=innerWidth+2 && r.bottom<=innerHeight+2 && r.left>=-2 && r.top>=-2; })());
ok('signInNotSetUp', /Sign-in not set up yet/.test($('mmpay').innerText));
// UTR format check (12 digits)
$('mmutr').value='12345'; $('mmsend').click(); await sleep(50); ok('utrFormat', /12-digit/.test(lastToast()));
ok('pricesShown', P.CFG.ITEMS.pro.price===99 && P.CFG.ITEMS.video.price===99 && P.priceOf('pro')===99 && P.priceOf('vid:ABCDEFGH23')===99);
{ const fakes=['111111111111','123456789012','987654321098','121212121212','123123123123','000000000123'], fk=fakes.map(u=>P.utrWhy(u));
  o.fakeUtr=fk.map(x=>!!x); $('mmutr').value='123456789012'; $('mmsend').click(); await sleep(50);
  ok('fakeUtrRejected', fk.every(x=>/look real/.test(x)) && /look real/.test(lastToast()) && P.utrWhy('412345678901')==='' && P.utrWhy('634812907715')===''); }
window.__shots={}; closeSheet(); await sleep(200);
ok('sheetCloses', !sheetOpen());
// Hero VFX button: element click is stopped (no effect added), sheet opens
const nfx0=(H.S.fx||[]).length+(window.objs||[]).length; document.querySelector('[data-hxa="blast"]').click(); await sleep(250);
ok('vfxLocked', sheetOpen() && (H.S.fx||[]).length+(window.objs||[]).length===nfx0); closeSheet(); await sleep(100);
// picker with Pro values: 1080p is put back to 720p and the sheet opens
res.dataset.mmPrev='720'; res.value='1080'; res.dispatchEvent(new Event('change',{bubbles:true})); await sleep(250);
ok('resPickReverted', res.value==='720' && sheetOpen()); closeSheet(); await sleep(100);
// camera shot picker in the Script tab: a movie shot is Pro, Static stays free
{ const s=document.createElement('select'); s.dataset.icam='0'; s.innerHTML='<option value="">Static</option><option value="dolly_in">Dolly in</option>'; $('panel-script').appendChild(s); MMLock.refresh();
  s.dataset.mmPrev=''; s.value='dolly_in'; s.dispatchEvent(new Event('change',{bubbles:true})); await sleep(200);
  ok('cameraShotLocked', s.value==='' && sheetOpen() && /🔒 Pro/.test(s.options[1].textContent) && !/🔒/.test(s.options[0].textContent)); closeSheet(); s.remove(); }
// full-movie script: scenes 1-3 free, the 4th scene (＋ Next scene) is Pro
{ const sc=MMScript.state().scenes, n0=sc.length, b=document.createElement('button'); b.dataset.pk='next'; document.body.appendChild(b);
  const at=n=>{ while(sc.length<n) sc.push(MMScript.empty()); while(sc.length>n) sc.pop(); return MMLock.isLocked(b); };
  const l1=at(1), l2=at(2), l3=at(3); at(Math.max(1,n0)); while(sc.length>n0) sc.pop(); b.remove();
  ok('scene4Locked', l1===false && l2===false && l3===true); }
// free export mark: drawn for a free user, v119: "Mini Maker" in the MIDDLE (see-through), corners untouched
{ const c=document.createElement('canvas'); c.width=1280; c.height=720; const g=c.getContext('2d',{willReadFrequently:true}); g.fillStyle='#00f'; g.fillRect(0,0,1280,720);
  const drew=P.mark(g,1280,720); const px=g.getImageData(440,300,400,120).data; let ch=0; for(let i=0;i<px.length;i+=4) if(px[i]>40||px[i+2]<200) ch++;
  const tl=g.getImageData(10,10,100,40).data; let ch2=0; for(let i=0;i<tl.length;i+=4) if(tl[i+2]<250) ch2++;
  window.__shots.mark=c.toDataURL('image/png'); ok('freeMark', drew===true && ch>200 && ch2===0); }
// free Render = 720p HQ export, no pay sheet, the exported frames carry the mark (v119: in the middle), the rest = the preview
{ $('tab-export').click(); await sleep(300); o.exW=[$('exprice').offsetWidth,$('panel-export').clientWidth]; ok('exportNoteFits', $('exprice').offsetWidth>0 && $('exprice').offsetWidth<=$('panel-export').clientWidth+1 && $('panel-export').scrollWidth<=$('panel-export').clientWidth+1); H.S.trimB=Math.min(H.S.trimB, H.S.trimA+0.5); window.HSlastHQ=null; $('render').click(); await sleep(300);
  ok('freeRenderNoSheet', !sheetOpen());
  for(let i=0;i<600 && !window.HSlastHQ;i++) await sleep(200);
  const R=window.HSlastHQ||{}; o.freeExport={w:R.w,h:R.h,frames:R.frames,failed:R.failed||null};
  let markOK=false;
  if(R.blob){ const ve=document.createElement('video'); ve.muted=true; ve.src=URL.createObjectURL(R.blob); await new Promise(r=>{ ve.onloadedmetadata=r; ve.onerror=r; setTimeout(r,5000); });
    ve.currentTime=0.2; await new Promise(r=>{ ve.onseeked=r; setTimeout(r,4000); });
    const W=1280,Hh=720, a1=document.createElement('canvas'); a1.width=W; a1.height=Hh; const g1=a1.getContext('2d',{willReadFrequently:true}); g1.drawImage(ve,0,0,W,Hh);
    const a2=document.createElement('canvas'); a2.width=W; a2.height=Hh; const g2=a2.getContext('2d',{willReadFrequently:true}); H.S.hq=true; H.render(g2,W,Hh,H.S.trimA+0.2); H.S.hq=false;
    const d=(x,y,w,h)=>{ const p1=g1.getImageData(x,y,w,h).data, p2=g2.getImageData(x,y,w,h).data; let s2=0; for(let i=0;i<p1.length;i+=4) s2+=Math.abs(p1[i]-p2[i])+Math.abs(p1[i+1]-p2[i+1])+Math.abs(p1[i+2]-p2[i+2]); return s2/(p1.length/4); };
    o.markDiff=+d(W/2-200,Hh/2-30,400,60).toFixed(1); o.otherDiff=+d(40,40,300,40).toFixed(1); window.__shots.freeExport=a1.toDataURL('image/png');
    markOK=o.markDiff>25 && o.otherDiff<12; }
  ok('freeExport720Mark', R.w===1280 && R.h===720 && !R.failed && markOK);
  $('rdyx')&&!$('rdy').hidden&&$('rdyx').click(); await sleep(200); }
// ---------- B: 3D Studio: render free, download ₹99 once per video ----------
HS3DSTUDIO.open(); let SW=null; for(let i=0;i<240;i++){ try{ SW=$('studio3dov').firstChild.contentWindow; if(SW.ST&&SW.ST.ready) break; }catch(e){} await sleep(250); }
const ST=SW&&SW.ST; ok('studioReady', !!(ST&&ST.ready));
if(ST){
  const rdyOpen=()=>!$('rdy').hidden;
  const r1=await ST.renderVideo({res:1080,from:0,to:0.1,fmt:'mp4',mb:0}); o.r1=r1&&{vid:r1.vid,w:r1.w,frames:r1.frames,size:r1.blob.size};
  ok('renderFree', !!r1 && !!r1.blob && r1.blob.size>0 && /^[A-Z2-9]{10}$/.test(r1.vid||'') && !sheetOpen());
  ok('vidInProject', (ST.serialize().renders||[]).some(x=>x.vid===r1.vid));
  ST.downloadRender(r1); await sleep(400);
  ok('downloadAsks', sheetOpen() && /3D Studio video/.test($('mmpay').innerText) && /₹99/.test($('mmpay').innerText) && !/₹29/.test($('mmpay').innerText) && !rdyOpen());
  ST.showTab('render'); await sleep(300); o.studioTxt=(SW.document.body.textContent.match(/(Download 🔒 ₹\d+|downloading this video is ₹\d+)/g)||[]).slice(0,4);
  ok('studioPrice99', o.studioTxt.length>0 && o.studioTxt.every(x=>/₹99/.test(x)) && !o.studioTxt.some(x=>/₹29/.test(x)));
  $('mmtest').click(); await sleep(700);
  ok('downloadAfterUnlock', !sheetOpen() && rdyOpen() && P.hasVideo(r1.vid) && !P.isPro());
  $('rdyx').click(); await sleep(300);
  ST.downloadRender(r1); await sleep(500);
  ok('redownloadFree', !sheetOpen() && rdyOpen()); $('rdyx').click(); await sleep(300);
  HS3DSTUDIO.open(); await sleep(600);
  const r2=await ST.renderVideo({res:1080,from:0,to:0.1,fmt:'mp4',mb:0}); o.r2vid=r2&&r2.vid;
  ST.downloadRender(r2); await sleep(500);
  ok('sameSceneSameId', !!r2 && r2.vid===r1.vid && !sheetOpen() && rdyOpen()); $('rdyx').click(); await sleep(300);
  HS3DSTUDIO.open(); await sleep(600);
  const ob=ST.objects().find(x=>x.isMesh)||ST.objects()[0]; ob.position.x+=0.7; ST.dirty&&ST.dirty();
  const r3=await ST.renderVideo({res:1080,from:0,to:0.1,fmt:'mp4',mb:0}); o.r3vid=r3&&r3.vid;
  ST.downloadRender(r3); await sleep(400);
  ok('changedSceneAsks', !!r3 && r3.vid!==r1.vid && sheetOpen() && new RegExp(r3.vid).test($('mmpay').innerText)); closeSheet(); await sleep(200);
  ob.position.x-=0.7; HS3DSTUDIO.close(); await sleep(300);
}
// ---------- C: test-mode Pro unlock, then expiry ----------
await tapAt($('mmprobtn')); ok('sheetAgain', sheetOpen());
$('mmtest').click(); await sleep(900);
o.proUntil=P.proUntil(); o.afterUnlockToast=toasts.slice(-3);
ok('unlocked', P.isPro() && P.proUntil()>Date.now()+29*864e5 && P.proUntil()<Date.now()+31*864e5 && !sheetOpen());
ok('tapWentThrough', stOpen()); // the Pro tap that opened the sheet ran after unlocking: the Pro studio is open
await stClose();
MMLock.refresh(); await sleep(50);
ok('noLocksWhenPro', document.querySelectorAll('.mm-lk').length===0 && ![...res.options].some(x=>/🔒/.test(x.textContent)));
ok('proUntilShown', /^Pro until \d{1,2} \w{3} \d{4}/.test($('exprice').textContent));
res.value='1080'; res.dispatchEvent(new Event('change',{bubbles:true})); await sleep(150); ok('res1080', res.value==='1080' && !sheetOpen());
ok('downloadFreeForPro', P.hasVideo('ZZZZZZZZZZ'));
if(ST){ HS3DSTUDIO.open(); await sleep(600); const ob2=ST.objects().find(x=>x.isMesh)||ST.objects()[0]; ob2.position.x+=1.3; ST.dirty&&ST.dirty();
  const r4=await ST.renderVideo({res:1080,from:0,to:0.1,fmt:'mp4',mb:0}); o.r4vid=r4&&r4.vid; ST.downloadRender(r4); await sleep(500);
  ok('proStudioDownloadFree', !!r4 && r4.vid!==o.r2vid && !sheetOpen() && !$('rdy').hidden); $('rdyx').click(); await sleep(300); ob2.position.x-=1.3; HS3DSTUDIO.close(); await sleep(300); }
await T.clock(31*864e5); await sleep(200); MMLock.refresh(); await sleep(50);
ok('expiredRelocks', !P.isPro() && document.querySelectorAll('.mm-lk').length>=40 && res.value==='720' && toasts.some(t=>/Pro ended on \d/.test(t)));
await T.clock(-0.0001); await sleep(100); // clock set back (any value): the phone has already seen the later time
ok('clockBackStaysEnded', !P.isPro());
await T.clock(0); // test reset: forget the newest time
// ---------- D: owner + signed codes (test key pair; the real owner key never leaves the owner's phone) ----------
const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const pubJ=await crypto.subtle.exportKey('jwk',kp.publicKey), privJ=await crypto.subtle.exportKey('jwk',kp.privateKey);
const b64u=s=>btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
ok('testPub', T.setPub({kty:'EC',crv:'P-256',x:pubJ.x,y:pubJ.y})===true);
localStorage.setItem('mm-owner-key',JSON.stringify('MMOWNER1.'+b64u(JSON.stringify(privJ)))); await T.reown(); MMLock.refresh();
ok('ownerBypass', P.isOwner() && P.isPro() && P.hasVideo('ANYVIDEOID') && document.querySelectorAll('.mm-lk').length===0);
$('mmprobtn').click(); await sleep(400); ok('ownerNoSheet', !sheetOpen() && stOpen()); await stClose();
P.ownerPanel(); await sleep(300);
ok('ownerPanel', sheetOpen() && !!$('mmgen') && /Check this UTR in your bank app first\. Never unlock from a screenshot\./.test($('mmrem').textContent));
const DEV=P.device(), BUY='Buyer.One@Gmail.com', UTR='412345678901';
const req='Mini Maker payment request\nGmail: '+BUY+'\nItem: pro · Mini Maker Pro · 1 month\nAmount: ₹99\nUPI transaction ID (UTR): '+UTR+'\nDevice: '+DEV+'\nDevices on this Gmail: '+DEV+'\nDate: 2026-12-14';
$('mmreq').value=req; $('mmreq').dispatchEvent(new Event('input')); await sleep(50);
ok('requestFills', $('mmgm').value==='buyer.one@gmail.com' && $('mmitem').value==='pro' && $('mmutr2').value===UTR && $('mmdev').value===DEV);
ok('amountNotPrefilled', $('mmamt').value==='' && $('mmamtw').textContent==='');
$('mmgen').click(); await sleep(400); ok('needsTick', !$('mmout').value && /bank app/.test(lastToast()));
$('mmchk').checked=true; $('mmgen').click(); await sleep(400); ok('needsAmount', !$('mmout').value && /Enter the amount/.test(lastToast()) && P.log().length===0);
$('mmamt').value='29'; $('mmgen').click(); await sleep(400); ok('wrongAmountRejected', !$('mmout').value && /Wrong amount: ₹29 received, Pro is ₹99/.test(lastToast()) && P.log().length===0);
{ const v=$('mmreq').value; $('mmreq').value=v.replace('Amount: ₹99','Amount: ₹29'); $('mmreq').dispatchEvent(new Event('input')); await sleep(50);
  o.amtWarn=$('mmamtw').textContent; ok('requestAmountWarns', /request says ₹29 but Pro is ₹99/.test(o.amtWarn));
  $('mmreq').value=v; $('mmreq').dispatchEvent(new Event('input')); await sleep(50); ok('requestAmountOk', $('mmamtw').textContent===''); }
$('mmamt').value='99'; $('mmchk').checked=false;
$('mmchk').checked=true; $('mmgen').click(); for(let i=0;i<20&&!$('mmout').value;i++) await sleep(100);
const code=$('mmout').value; o.codeLen=code.length;
const pc=T.parse(code);
ok('codeMade', /^MM2\./.test(code) && !!pc && pc.email==='buyer.one@gmail.com' && pc.item==='pro' && pc.devs.join()===DEV && Math.abs(pc.exp-(Date.now()+30*864e5))<120000);
ok('logged', P.log().length===1 && P.log()[0].utr===UTR && P.log()[0].gmail==='buyer.one@gmail.com' && /buyer\.one@gmail\.com/.test($('mmlog').textContent));
$('mmout').value=''; $('mmgen').click(); await sleep(400);
ok('duplicateUtrRejected', !$('mmout').value && /Duplicate UTR/.test(lastToast()) && P.log().length===1);
let e4=''; const r4=await P.issue({gmail:BUY,item:'pro',amount:99,utr:'512345678901',devs:'AAAAAAAA, BBBBBBBB',checked:true}).catch(e=>{ e4=e.message; });
ok('threeDevicesOk', !e4 && P.log().length===2 && !!r4 && r4.devs.length===3 && r4.devs.indexOf(DEV)>=0);
let e5=''; await P.issue({gmail:BUY,item:'pro',amount:99,utr:'612345678901',devs:'CCCCCCCC',checked:true}).catch(e=>{ e5=e.message; }); o.e5=e5;
ok('fourthDeviceRejected', /already has 3 devices/.test(e5) && P.log().length===2);
const r5=await P.issue({gmail:BUY,item:'pro',amount:99,utr:'612345678901',devs:'CCCCCCCC',checked:true,replace:true}).catch(e=>null);
ok('replaceOldest', !!r5 && r5.devs.length===3 && r5.devs.indexOf('CCCCCCCC')>=0 && r5.devs.indexOf(DEV)<0 && P.log().length===3);
let e6=''; await P.issue({gmail:BUY,item:'pro',amount:99,utr:'61234567890',devs:DEV,checked:true}).catch(e=>{ e6=e.message; }); ok('utrFormatOwner', /12 digits/.test(e6));
const csv=P.csv(); o.csv=csv.split('\n').slice(0,2);
ok('csv', /^Gmail,Item,Amount,UTR,Issued,Expiry,Devices\n/.test(csv) && csv.indexOf(UTR)>0 && csv.split('\n').length===4 && /,pro,99,/.test(csv));
let e7=''; await P.issue({gmail:BUY,item:'vid:ABCDEFGH23',amount:29,utr:'712345678901',devs:DEV,checked:true,replace:true}).catch(e=>{ e7=e.message; }); o.e7=e7;
ok('videoOld29Rejected', /Wrong amount: ₹29 received, a video download is ₹99/.test(e7) && P.log().length===3);
let e8=''; await P.issue({gmail:BUY,item:'pro',amount:100,utr:'712345678901',devs:DEV,checked:true,replace:true}).catch(e=>{ e8=e.message; }); ok('overAmountRejected', /Wrong amount: ₹100/.test(e8));
let e9=''; await P.issue({gmail:BUY,item:'pro',amount:99,utr:'111111111111',devs:DEV,checked:true,replace:true}).catch(e=>{ e9=e.message; }); ok('fakeUtrOwnerRejected', /doesn't look real/.test(e9) && P.log().length===3);
const vcode=(await P.issue({gmail:BUY,item:'vid:ABCDEFGH23',amount:'₹99',utr:'712345678901',devs:DEV,checked:true,replace:true})).code;
ok('loggedAmounts', P.log().length===4 && P.log().every(r=>r.amount===99) && /,99,/.test(P.csv()));
P.close(false); await sleep(100);
// the buyer's phone (not the owner): signed in with the Gmail of the code
localStorage.removeItem('mm-owner-key'); await T.reown(); await T.buyer('buyer.one@gmail.com'); localStorage.removeItem('mm-unlock2-test'); await T.reverify(); await T.clock(0);
ok('buyerFree', !P.isOwner() && !P.isPro());
P.need('pro',()=>{}); await sleep(300); ok('signedInShown', /Signed in as/.test($('mmpay').innerText) && /buyer\.one@gmail\.com/.test($('mmpay').innerText));
$('mmcode').value='MM2.'+pc.m.length; $('mmok').click(); await sleep(300); ok('badCodeRejected', !P.isPro() && /isn't a Mini Maker unlock code/.test(lastToast()));
$('mmcode').value=code; $('mmok').click(); for(let i=0;i<20&&!P.isPro();i++) await sleep(100); await sleep(200);
ok('codeUnlocks', P.isPro() && !sheetOpen() && /Pro unlocked until/.test(lastToast()) && /^Pro until/.test($('exprice').textContent));
await T.buyer('someone.else@gmail.com'); ok('otherGmailNoPro', !P.isPro() && /is off on this phone/.test(lastToast()));
const why=await P.check(code,'pro'); ok('otherGmailWhy', /for buyer\.one@gmail\.com/.test(why.why));
await T.buyer('buyer.one@gmail.com'); ok('backToBuyer', P.isPro());
{ const s=JSON.parse(localStorage.getItem('mm-unlock2-test')); s.vids.ABCDEFGH23=vcode; localStorage.setItem('mm-unlock2-test',JSON.stringify(s)); await T.reverify(); }
await T.clock(31*864e5); ok('codeExpires', !P.isPro() && P.hasVideo('ABCDEFGH23') && /ended on/.test((await P.check(code,'pro')).why));
// Pro has ended: the one unlocked video still downloads free, only for its Gmail; another video asks again
ok('videoCodeForGmail', P.hasVideo('ABCDEFGH23') && !P.hasVideo('ABCDEFGH24')); await T.buyer('someone.else@gmail.com'); ok('videoOtherGmailOff', !P.hasVideo('ABCDEFGH23')); await T.buyer('buyer.one@gmail.com'); ok('videoBackOn', P.hasVideo('ABCDEFGH23'));
await T.clock(0); await T.buyer(''); localStorage.removeItem('mm-unlock2-test'); await T.reverify(); closeSheet();
// tampered stored code (edited expiry) is not accepted
{ const parts=code.split('.'); const m=atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')).replace(/\|(\d+)\|/,'|9999999999999|'); const bad='MM2.'+b64u(m)+'.'+parts[2]; await T.buyer('buyer.one@gmail.com'); const r=await P.check(bad,'pro'); ok('tamperedRejected', r.ok===false && /isn't signed/.test(r.why)); await T.buyer(''); }
o.toasts=toasts.slice(-6);
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=!fails.length; return o; })()
