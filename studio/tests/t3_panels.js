(async()=>{const o={};
const c=ST.objects().find(x=>x.userData.st.name==='Cube'); ST.select(c);
for(const t of ['outliner','object','mesh','material','look']){ST.showTab(t); await ST.frame(); o[t]=document.querySelectorAll('#pane .row, #pane button').length;}
const L=ST.addObject('light',{kind:'spot'}); ST.select(L); ST.showTab('object'); o.spotRows=document.querySelectorAll('#pane .row').length;
const A=ST.addObject('light',{kind:'area'}); ST.select(A); ST.showTab('object'); o.areaRows=document.querySelectorAll('#pane .row').length;
ST.select(ST.renderCam()); ST.showTab('object'); o.camRows=document.querySelectorAll('#pane .row').length;
ST.world.mode='hdri'; ST.applyWorld(); ST.showTab('look'); o.lookRows=document.querySelectorAll('#pane .row').length;
ST.setShading('Rendered'); await ST.frame(); await ST.frame(); await ST.undo(); await ST.redo();
return o;})()
