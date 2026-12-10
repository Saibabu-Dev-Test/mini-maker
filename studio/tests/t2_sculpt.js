(async()=>{const o={};const T=ST.THREE;
Element.prototype.setPointerCapture=function(){};
const s=ST.addObject('mesh',{geo:{prim:'sphere',p:{r:0.8,seg:24}},mat:{color:'#d9a07a'}}); s.position.set(2,0.9,0); ST.select(s);
ST.focus(s); for(let i=0;i<30;i++) await ST.frame(); ST.setMode('sculpt');
s.updateMatrixWorld(); const v=s.getWorldPosition(new T.Vector3()).project(ST.activeCamera()); const r=ST.renderer.domElement.getBoundingClientRect();
const cx=(v.x+1)/2*r.width+r.left, cy=(1-v.y)/2*r.height+r.top; o.c=[cx,cy];
ST.ray.setFromCamera(ST.ndc(cx,cy),ST.activeCamera()); const h=ST.ray.intersectObject(s,false); o.hits=h.length; o.idx=!!s.geometry.index; o.cnt=s.geometry.attributes.position.count;
o.bs=s.geometry.boundingSphere&&s.geometry.boundingSphere.radius;
const c=ST.renderer.domElement; const ev=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:7,pointerType:'touch',isPrimary:true}));
const before=s.userData.pm.v.slice(); ST.sculpt.strength=1; for(const b of ['draw','inflate','grab','smooth','flatten','pinch']){ST.sculpt.brush=b; ev('pointerdown',cx-20,cy-10); for(let i=0;i<12;i++) ev('pointermove',cx-20+i*5,cy-10+i); ev('pointerup',cx+40,cy+2);}
await ST.undo(); o.modeAfterUndo=ST.mode; await ST.redo();
for(let i=0;i<3;i++) await ST.frame();
const s2=ST.edit&&ST.sculpt.obj||s; let moved=0; for(let i=0;i<before.length;i++) if(Math.abs(s2.userData.pm.v[i]-before[i])>1e-5) moved++; o.moved=moved;
return o;})()
