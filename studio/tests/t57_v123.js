(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v123 · owner 2026-12-23: Ramayana + Mahabharata characters, objects, places; "pending di kuda languages etc complete chey".
//  python3 studio/tests/run.py index.html studio/tests/t57_v123.js shot.png 412 915
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); }; const $=id=>document.getElementById(id); window.__shots={};
try{
try{MMScript.state().voice=false;}catch(e){} const M=window.MM123, sw=await (await fetch('sw.js')).text();
ok('version', /Mini Maker v12[3-9]/.test($('appver').textContent) && /mm-v12[3-9]/.test(sw) && /v123\.js/.test(sw));
ok('cast25', !!M && M.CAST.length===25 && M.CAST.filter(c=>c.epic==='ramayana').length===12);
ok('findEnTeTgHi', ['Rama','రాముడు','ramudu','राम','श्रीकृष्ण','Hanuman','हनुमान','అర్జునుడు','arjun','द्रौपदी'].every(n=>!!M.find(n)) && M.find('हनुमान').name==='Hanuman' && M.find('कृष्ण').name==='Krishna');
ok('props16', Object.keys(M.props.NM).length===16 && Object.keys(M.props.NM).every(k=>window.HSobjDefs && HSobjDefs[k]));
ok('backdrops6', Object.keys(M.props.BK).length===6);
ok('sets3d', !!window.MM3D123 && ['palace','ashram','lanka','kishkindha','kurukshetra','court'].every(k=>typeof M.ENV3[k]==='function'));
// Director export (the v123 comment had swallowed aiStatus / view)
ok('dirExports', typeof MMDIR.view==='function' && typeof MMDIR.aiStatus==='function' && !!MMDIR.VOCAB);
MMDIR.view(); const db=$('dirbox'); ok('dirEpicUi', !!db && /Episode language/.test(db.innerHTML) && !!db.querySelector('[data-dk="epicram"]') && $('epiclang').value==='en');
// Characters panel: the epic chips near the top (right under Done / Random)
const pe=$('pepic'), hd=$('pepichd'); ok('picker', !!pe && !!hd && pe.querySelectorAll('[data-epic]').length===25 && hd.compareDocumentPosition($('pstart'))&Node.DOCUMENT_POSITION_FOLLOWING ? true : !!pe && pe.querySelectorAll('[data-epic]').length===25);
o.pickerTop = !!(hd && hd.compareDocumentPosition($('pstart')) & Node.DOCUMENT_POSITION_FOLLOWING);
const n0=window.chars.length; ['Rama','Hanuman','Ravana','Krishna','Arjuna'].forEach((n,i)=>M.addPerson(n,0.12+i*0.19));
ok('addPerson', window.chars.length===n0+5 && window.chars.slice(-5).every(c=>c.o && c.o.epic));
HS.drawNow(); await sleep(400); const cv=$('stage').querySelector('canvas'); if(cv) try{__shots.people2d=cv.toDataURL('image/png');}catch(e){}
// keywords: English / Telugu / Tenglish / Hindi for places and props
const PK=MMScript.VOCAB.PLACE_KW, place=t=>{for(const e of PK) if(e[1].test(t)) return e[0]; return null;};
const PR=MMScript.VOCAB.PROP_KW, prop=t=>PR.filter(e=>e[1].test(t)).map(e=>e[0]);
o.places={lanka:[place('Hanuman reaches Lanka'),place('హనుమంతుడు లంకకు'),place('Lankaku vellaadu'),place('हनुमान लंका पहुँचे')],kuru:[place('battle at Kurukshetra'),place('కురుక్షేత్రంలో'),place('कुरुक्षेत्र में युद्ध')],court:[place('हस्तिनापुर की सभा')],ashram:[place('पंचवटी आश्रम')]};
ok('placesHi', o.places.lanka.every(x=>x==='lanka') && o.places.kuru.every(x=>x==='kurukshetra') && o.places.court[0]==='hastinapura' && o.places.ashram[0]==='ashram');
o.props=[prop('अर्जुन ने धनुष उठाया'),prop('కృష్ణుడి మురళి'),prop('Krishna plays the flute'),prop('भीम की गदा'),prop('शंख बजा')];
ok('propsHi', o.props[0].includes('ebow') && o.props[1].includes('eflute') && o.props[2].includes('eflute') && o.props[3].includes('egada') && o.props[4].includes('econch'));
ok('dirPlacesHi', MMDIR.VOCAB.PLACE_KW.some(e=>e[0]==='lanka' && e[1].test('लंका')));
ok('castInHi', MM123.castIn('हनुमान लंका गए और रावण से मिले',[]).map(c=>c.name).join()==='Hanuman,Ravana');
// episodes in every language: title, dialogue and story text
o.eps={};
for(const lg of ['en','te','tg','hi']){ $('epiclang').value=lg; $('epiclang').dispatchEvent(new Event('change',{bubbles:true}));
  for(const k of ['epicram','epicmb']){ M.dirClick(k); const S=MMDIR.state(), p=S.plan; const says=[]; p.scenes.forEach(s=>s.shots.forEach(b=>b.say&&says.push(b.say)));
    o.eps[lg+'-'+k]={title:p.title, say0:says[0], story:S.story.slice(0,30), scenes:p.scenes.length, cast:p.cast.length};
  } }
const sc=t=>/[\u0C00-\u0C7F]/.test(t), dv=t=>/[\u0900-\u097F]/.test(t), lat=t=>/^[\x00-\x7F…·’'!?.,:; -]+$/.test(t);
ok('epEnglishDefault', /^Ramayana/.test(o.eps['en-epicram'].title) && lat(o.eps['en-epicram'].say0) && /^In Panchavati/.test(o.eps['en-epicram'].story));
ok('epTelugu', ['epicram','epicmb'].every(k=>sc(o.eps['te-'+k].title)&&sc(o.eps['te-'+k].say0)&&sc(o.eps['te-'+k].story)));
ok('epTenglish', ['epicram','epicmb'].every(k=>lat(o.eps['tg-'+k].title)&&lat(o.eps['tg-'+k].say0)&&!/^In /.test(o.eps['tg-'+k].story)));
ok('epHindi', ['epicram','epicmb'].every(k=>dv(o.eps['hi-'+k].title)&&dv(o.eps['hi-'+k].say0)&&dv(o.eps['hi-'+k].story)));
ok('allLinesTranslated', ['te','tg','hi'].every(lg=>['ramayana','mahabharata'].every(e=>{const p=M.episodes[e](lg); let all=true; p.scenes.forEach(s=>s.shots.forEach(b=>{ const tr=b.say&&M.episodes.T[b.say]; if(tr && tr[{te:0,tg:1,hi:2}[lg]]!==b.say) all=false; })); return all;})));
$('epiclang').value='en'; $('epiclang').dispatchEvent(new Event('change',{bubbles:true}));
// Add all to Cast library (used MMDIR.view, broken before the fix)
const S=MMDIR.state(); M.dirClick('epiccast'); ok('castLib', M.CAST.every(c=>(S.cast||[]).some(x=>x.name===c.name)));
// build the Ramayana episode in 3D and render a frame
M.dirClick('epicram'); try{ await MMDIR.build(MMDIR.state().plan,'replace'); }catch(e){o.buildErr=String(e);}
await sleep(4000); HS.drawNow(); await sleep(1500); const cv2=$('stage').querySelector('canvas'); if(cv2) try{__shots.ep3d=cv2.toDataURL('image/png');}catch(e){}
o.scenes=MMScript.state().scenes.length; o.chars=window.chars.length; ok('built', !o.buildErr && o.scenes>=5 && window.chars.some(c=>c.o&&c.o.epic));
o.st2=M.props && M.props.stat ? M.props.stat() : null; o.hi=M.hiStat();
}catch(e){ o.err=String(e&&e.stack||e); fails.push('exception'); }
o.fails=fails; o.pass=fails.length===0; return o; })()
