(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={}; window.confirm=()=>true;
// v82 test · story file upload in 🤖 Auto Director: .txt .md .docx .pdf → text; English / Telugu / Tenglish → plan; one tap → script → 3D build
//   python3 studio/tests/run.py index.html studio/tests/t15_story.js shot.png 412 915     (and 915 412)
const fails=[]; const ok=(k,v)=>{ o[k]=v; if(v!==true) fails.push(k); };
o.viewport=innerWidth+'x'+innerHeight;
try{
MMScript.state().voice=false;
document.getElementById('tab-director').click(); await sleep(400);
const pn=document.getElementById('panel-director');
ok('buttons', !!pn.querySelector('[data-dk="file"]') && !!pn.querySelector('[data-dk="filego"]') && /\.docx/.test(pn.textContent));
const R=MMStory;
const EN='Ravi is a shy office boy who secretly has powers. At night a robot attacks the city road. Sita shouts "Help!". Ravi puts on his mask, flies up and punches the robot. Boom! Sita cheers.';
// .txt (UTF-8 and UTF-16 with BOM)
let r=await R.read(new File([EN],'story.txt',{type:'text/plain'})); ok('txt', r.kind==='txt' && r.text===EN);
const u16=new Uint8Array(2+EN.length*2); u16[0]=0xff; u16[1]=0xfe; for(let i=0;i<EN.length;i++){ u16[2+i*2]=EN.charCodeAt(i)&255; u16[3+i*2]=EN.charCodeAt(i)>>8; }
r=await R.read(new File([u16],'story16.txt')); ok('txtUtf16', r.text===EN);
// .md
r=await R.read(new File(['# The robot night\n\n**Ravi** is a shy office boy.\n\n- At night a robot attacks the [city](http://x) road.\n'],'story.md')); o.mdText=r.text; ok('md', r.kind==='md' && /^The robot night\n\nRavi is a shy office boy\.\n\nAt night a robot attacks the city road\.$/.test(r.text));
// .docx: a real zip (deflate) with word/document.xml
const crcT=(()=>{const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xedb88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t;})();
const crc=u=>{ let c=0xffffffff; for(const b of u) c=crcT[(c^b)&255]^(c>>>8); return (c^0xffffffff)>>>0; };
const deflate=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
const zip=async files=>{ const parts=[], cd=[]; let off=0; for(const [name,str] of files){ const nm=new TextEncoder().encode(name), raw=new TextEncoder().encode(str), comp=await deflate(raw), c=crc(raw);
  const lh=new DataView(new ArrayBuffer(30)); lh.setUint32(0,0x04034b50,true); lh.setUint16(4,20,true); lh.setUint16(8,8,true); lh.setUint32(14,c,true); lh.setUint32(18,comp.length,true); lh.setUint32(22,raw.length,true); lh.setUint16(26,nm.length,true);
  parts.push(new Uint8Array(lh.buffer),nm,comp);
  const ch=new DataView(new ArrayBuffer(46)); ch.setUint32(0,0x02014b50,true); ch.setUint16(4,20,true); ch.setUint16(6,20,true); ch.setUint16(10,8,true); ch.setUint32(16,c,true); ch.setUint32(20,comp.length,true); ch.setUint32(24,raw.length,true); ch.setUint16(28,nm.length,true); ch.setUint32(42,off,true);
  cd.push(new Uint8Array(ch.buffer),nm); off+=30+nm.length+comp.length; }
  const cdl=cd.reduce((a,b)=>a+b.length,0), e=new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cdl,true); e.setUint32(16,off,true);
  return new Blob([...parts,...cd,new Uint8Array(e.buffer)]); };
const para=t=>'<w:p><w:r><w:t xml:space="preserve">'+t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')+'</w:t></w:r></w:p>';
const sent=EN.split(/(?<=[.!?"])\s+(?=[A-Z])/);
const docXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+para(sent.slice(0,2).join(' '))+'<w:p/>'+para(sent.slice(2).join(' '))+'</w:body></w:document>';
const docx=await zip([['[Content_Types].xml','<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'],['word/document.xml',docXml]]);
r=await R.read(new File([docx],'story.docx')); o.docxText=JSON.stringify(r.text); ok('docx', r.kind==='docx' && r.text.replace(/\s+/g,' ')===EN && /\n\n/.test(r.text));
// .pdf: a small hand-written PDF (Helvetica text), read with the vendored pdf.js
const pdfOf=lines=>{ const esc=t=>t.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)'); let st='BT /F1 12 Tf 40 780 Td 14 TL\n'; lines.forEach(l=>{ st+='('+esc(l)+') Tj T*\n'; }); st+='ET';
  const obj=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>','<< /Length '+st.length+' >>\nstream\n'+st+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let out='%PDF-1.4\n', offs=[]; obj.forEach((b,i)=>{ offs.push(out.length); out+=(i+1)+' 0 obj\n'+b+'\nendobj\n'; }); const x=out.length;
  out+='xref\n0 '+(obj.length+1)+'\n0000000000 65535 f \n'+offs.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(obj.length+1)+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF'; return out; };
r=await R.read(new File([pdfOf(sent)],'story.pdf',{type:'application/pdf'})); o.pdfText=r.text.slice(0,90); ok('pdf', r.kind==='pdf' && r.text.replace(/\s+/g,' ').trim()===EN);
// old .doc is refused with a clear message
let er=''; try{ await R.read(new File(['x'],'old.doc')); }catch(e){ er=e.message; } ok('docRefused', /\.docx/.test(er));
// languages: Telugu script and small-letter Tenglish give the same cast as English
const TE='రవి ఒక సిగ్గుపడే ఆఫీసు అబ్బాయి. రాత్రి ఒక రోబో నగరం మీద దాడి చేస్తుంది. సీత "సహాయం!" అని అరుస్తుంది. రవి ముసుగు వేసుకుని ఎగురుతాడు. రవి రోబోని గుద్దుతాడు. సీత నవ్వుతుంది.';
const TG='ravi oka shy office boy. rathri robot city meeda attack chestundi. sita "help!" ani arustundi. ravi mask vesukoni egurutadu. ravi robot ni gudduthadu. sita navvutundi.';
o.teNames=R.names(TE).join(','); o.tgNames=R.names(TG).join(',');
ok('teluguNames', /Ravi/.test(o.teNames) && /S(ee|i)ta/.test(o.teNames));
ok('tenglishNames', o.tgNames==='Ravi,Sita');
const pTE=MMDIR.offline(TE,[]), pTG=MMDIR.offline(TG,[]), pEN=MMDIR.offline(EN,[]);
const castN=p=>p.cast.map(c=>c.name).sort().join(',');
o.plans=castN(pEN)+' | '+castN(pTE)+' | '+castN(pTG)+' · shots '+[pEN,pTE,pTG].map(p=>p.scenes.reduce((a,s)=>a+s.shots.length,0)).join('/');
o.acts=[pEN,pTE,pTG].map(p=>p.scenes.map(s=>s.shots.map(b=>b.who+':'+b.action).join(',')).join(' / ')).join(' || ');
ok('planTelugu', /Ravi/.test(castN(pTE)) && pTE.scenes.length>0 && pTE.scenes.some(s=>s.shots.some(b=>/[\u0C00-\u0C7F]/.test(b.say||''))));
ok('planTenglish', castN(pTG)==='Ravi,Sita' && pTG.scenes.some(s=>s.shots.some(b=>b.action==='Punch')));
ok('planEnglish', castN(pEN)==='Ravi,Sita' && pEN.scenes.some(s=>s.shots.some(b=>b.who==='Ravi'&&/Fly|Punch/.test(b.action||''))));
// ONE TAP: .docx → text → plan → Script tab scenes → 3D video
const okGo=await MMDIR.storyFile(new File([docx],'story.docx'),true);
for(let i=0;i<200 && !(window.HS3D&&HS3D.ready());i++) await sleep(250);
const H=HS, sc=MMScript.state().scenes.filter(s=>(s.src||'').trim());
o.built=okGo+' scenes '+sc.length+' clips '+H.clips().length+' chars '+window.chars.map(c=>c.name).join(',')+' 3d '+!!(H.S.v3&&H.S.v3.on)+' dur '+H.S.duration.toFixed(1);
ok('oneTapBuild', okGo===true && sc.length>0 && H.clips().length===sc.length && window.chars.some(c=>c.name==='Ravi') && window.chars.some(c=>c.name==='Sita') && !!(H.S.v3&&H.S.v3.on) && H.S.duration>3);
ok('storyInBox', MMDIR.state().story===r.text||MMDIR.state().story.replace(/\s+/g,' ')===EN);
ok('editTab', document.getElementById('tab-edit').getAttribute('aria-selected')==='true');
// ONE TAP from a Telugu .txt
document.getElementById('tab-director').click(); await sleep(300);
const okTe=await MMDIR.storyFile(new File([TE],'katha.txt'),true);
const cn=window.chars.map(c=>c.name);
o.builtTe=okTe+' chars '+cn.join(',')+' lines '+(window.lines||[]).filter(l=>/[\u0C00-\u0C7F]/.test(l.text||'')).length;
ok('oneTapTelugu', okTe===true && cn.includes('Ravi') && (window.lines||[]).some(l=>/[\u0C00-\u0C7F]/.test(l.text||'')) && !!(H.S.v3&&H.S.v3.on));
// preview frame draws
const cv=document.createElement('canvas'); cv.width=320; cv.height=180; const gx=cv.getContext('2d'); H.seek(1); H.render(gx,320,180,1); await sleep(80); H.render(gx,320,180,1);
const d=gx.getImageData(0,0,320,180).data; let nz=0; for(let k=0;k<d.length;k+=16) if(d[k]+d[k+1]+d[k+2]>30) nz++; ok('frameDraws', nz>200);
}catch(e){ fails.push('exception: '+(e&&e.stack||e)); }
o.fails=fails; o.pass=fails.length===0;
window.scrollTo(0,0); return o;})()
