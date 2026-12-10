(async()=>{const o={};const T=ST.THREE;
const s=ST.addObject('mesh',{geo:{prim:'sphere',p:{}},mat:{color:'#ff0000'}}); s.position.set(1,1,0); ST.select(s); ST.commit('Add sphere');
s.position.x=3; ST.commit('Move'); o.afterMove=s.position.x;
await ST.undo(); o.undoX=ST.byId(s.userData.st.id).position.x; await ST.redo(); o.redoX=ST.byId(s.userData.st.id).position.x;
await ST.undo(); await ST.undo(); o.afterUndoAdd=!!ST.byId(s.userData.st.id); await ST.redo();
// duplicate
ST.select(ST.byId(s.userData.st.id)); ST.duplicate(); o.count=ST.objects().length; o.dupName=ST.sel.userData.st.name;
// parent
const e=ST.addObject('empty',{}); ST.byId(s.userData.st.id) && e.attach(ST.byId(s.userData.st.id)); ST.commit('parent');
const P=ST.serialize(); o.ser=P.objects.map(x=>x.name+'<'+(x.parent?P.objects.find(y=>y.id===x.parent).name:'')).join(',');
await ST.saveDraft(); const name=ST.$('pname').value;
await ST.newProject(true); o.emptyCount=ST.objects().length;
const ds=await ST.idb.all('drafts'); o.drafts=ds.length;
await ST.openDraft(ds.find(d=>d.json.includes('Sphere')).id); o.reopened=ST.objects().length;
// file roundtrip
const blob=new Blob([JSON.stringify({mmstudio:1,project:ST.serialize(),assets:{}})]); blob.text=blob.text.bind(blob);
await ST.importFile(blob); o.imported=ST.objects().length;
// lights types and panels
for(const k of ['point','spot','sun','hemi']){const L=ST.addObject('light',{kind:k}); L.position.set(0,3,0); ST.select(L); ST.showTab('object');}
ST.select(ST.objects().find(x=>x.isMesh)); ST.showTab('object'); o.panelRows=document.querySelectorAll('#pane .row').length;
ST.showTab('outliner'); o.olItems=document.querySelectorAll('.ol li').length;
ST.select(ST.objects().find(x=>x.userData.st.name==='Sphere')); ST.setTool('rotate'); ST.focus(); await ST.frame();await ST.frame();
return o;})()
