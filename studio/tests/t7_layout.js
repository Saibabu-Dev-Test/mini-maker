(async()=>{const o={};const T=ST.THREE;const $=id=>document.getElementById(id);const wait=ms=>new Promise(r=>setTimeout(r,ms));
// v74 pro layout: menus, shelves, tool bar, 4 views, channel box, layers, timeline
o.menus=[...document.querySelectorAll('#menus .mn')].map(b=>b.textContent);
o.menuItems={}; for(const n of o.menus){ ST.openMenu(n); o.menuItems[n]=$('mdrop').querySelectorAll('.mi').length; } document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); ST.openMenu('File'); ST.openMenu('File');
o.shelves={}; for(const n of ST.shelves){ ST.showShelf(n); o.shelves[n]=$('shelfTools').querySelectorAll('.tl').length; }
// shelf tool: add a sphere from Modeling
ST.showShelf('Modeling'); const before=ST.objects().length; [...$('shelfTools').querySelectorAll('.tl')].find(b=>b.title==='UV Sphere').click(); await wait(100); o.shelfAdded=ST.objects().length-before;
const sph=ST.sel; o.selName=sph&&sph.userData.st.name;
// repeat last tool
$('blast').click(); await wait(100); o.repeatAdded=ST.objects().length-before;
// channel box: type a value
const ins=[...document.querySelectorAll('#chbox input.ch')]; o.chInputs=ins.length; ins[0].value='2.5'; ins[0].dispatchEvent(new Event('change')); o.chX=+ST.sel.position.x.toFixed(3);
ins[4].value='45'; ins[4].dispatchEvent(new Event('change')); o.chRotY=+(ST.sel.rotation.y*180/Math.PI).toFixed(2);
ST.sel.position.y=1.25; ST.sync(); o.chSyncY=ins[1].value;
// layers
const L=ST.sel; ST.showTab('layers'); [...document.querySelectorAll('#pane button')].find(b=>/New layer/.test(b.textContent)).click(); await wait(50);
o.layers=ST.layers.length; ST.layers[0].vis=false; ST.applyLayers(); o.hiddenByLayer=!L.visible; ST.layers[0].vis=true; ST.applyLayers(); o.shownAgain=L.visible;
const P=ST.serialize(); o.savedLayers=(P.layers||[]).length;
// four views
ST.setQuad(true); await ST.frame(); ST.dirty(); await ST.frame(); await ST.frame();
const cv=[...document.querySelectorAll('#quad .vc canvas')]; o.cells=cv.length; o.cellPix=cv.map(c=>{ if(!c.width) return 0; const g=c.getContext('2d'); const d=g.getImageData(0,0,c.width,c.height).data; let s=0; for(let i=0;i<d.length;i+=4*97) s+=d[i]+d[i+1]+d[i+2]; return s;});
const vp=$('vp').getBoundingClientRect(), vw=$('vpw').getBoundingClientRect(); o.vpQuarter=+(vp.width*vp.height/(vw.width*vw.height)).toFixed(2);
ST.activateView(0); await ST.frame(); o.activeTop=ST.quadState.active===0; const d=new T.Vector3().subVectors(ST.vcam.position,ST.controls.target).normalize(); o.topDirY=+d.y.toFixed(2);
// timeline
o.tl=!!$('tl').querySelector('#tbar') && !!$('rng'); const fpsSel=$('tl').querySelector('select'); fpsSel.value='24'; fpsSel.dispatchEvent(new Event('change')); o.fps=ST.fps;
o.frameStart=ST.frameStart; o.frameEnd=ST.frameEnd;
// mesh menu op through edit mode on a cube
const cube=ST.objects().find(x=>x.userData.st.name==='Cube'); ST.select(cube); ST.openMenu('Mesh'); [...$('mdrop').querySelectorAll('.mi')].find(b=>/^Edit mode/.test(b.textContent)).click(); o.mode=ST.mode; ST.setMode('object');
// sculpt brush from shelf
ST.select(sph); ST.showShelf('Sculpting'); [...$('shelfTools').querySelectorAll('.tl')].find(b=>b.title==='Inflate').click(); o.sculptMode=ST.mode; o.brush=ST.sculpt.brush; ST.setMode('object');
// hero fx from shelf on a character
ST.showShelf('Hero FX'); o.heroTools=$('shelfTools').querySelectorAll('.tl').length;
// final state for the screenshot
const st=window.__state||'';
if(st==='single'){ ST.setQuad(false); ST.showShelf('Modeling'); ST.select(sph); ST.showTab('object'); }
if(st==='quad'){ ST.setQuad(true); ST.activateView(3); ST.showShelf('Hero FX'); ST.select(sph); ST.showTab('fx'); }
if(st==='menu'){ ST.setQuad(false); ST.showShelf('Rendering'); ST.openMenu('Create'); }
ST.dirty(); await ST.frame(); await ST.frame();
return o;})()
