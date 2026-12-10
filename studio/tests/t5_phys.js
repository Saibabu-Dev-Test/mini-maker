(async()=>{const o={};const T=ST.THREE;
const c=ST.objects().find(x=>x.userData.st.name==='Cube'); c.position.set(0,4,0); c.rotation.set(0.4,0.3,0.2); c.userData.st.x={phys:{mode:'dynamic',mass:1,bounce:0.2,friction:0.5}};
const s=ST.addObject('mesh',{geo:{prim:'sphere',p:{r:0.4}},mat:{color:'#3a7'}}); s.position.set(1.5,3,0); s.userData.st.x={phys:{mode:'dynamic',mass:1,bounce:0.8,friction:0.3}};
const g=ST.addObject('mesh',{geo:{prim:'cube',p:{}},mat:{color:'#b33'}}); g.position.set(-1.8,5,0); g.userData.st.x={phys:{mode:'dynamic',mass:2,bounce:0.1,shatter:true,shatterSpeed:2,pieces:16,force:3}};
const ground=ST.objects().find(x=>x.userData.st.name==='Ground'); ground.userData.st.x={phys:{mode:'static'}};
ST.commit('phys'); await ST.bakePhysics(true);
ST.setTime(0); o.cubeY0=+c.position.y.toFixed(2); ST.setTime(3); o.cubeY3=+c.position.y.toFixed(2); o.sphereY3=+s.position.y.toFixed(2);
ST.setTime(0.7); const sy=s.position.y; o.glassVisible3=(ST.setTime(3), g.visible);
o.pieces=ST.scene.getObjectByName('ST-phys').children.length; o.piecesVisible=ST.scene.getObjectByName('ST-phys').children.filter(m=>m.visible).length;
ST.setTime(1.5); const p1=ST.scene.getObjectByName('ST-phys').children.map(m=>m.position.y); ST.setTime(0.2); ST.setTime(1.5); const p2=ST.scene.getObjectByName('ST-phys').children.map(m=>m.position.y); o.deterministic=p1.every((v,i)=>Math.abs(v-p2[i])<1e-9);
// rebake gives the same
await ST.bakePhysics(true); ST.setTime(1.5); const p3=ST.scene.getObjectByName('ST-phys').children.map(m=>m.position.y); o.rebakeSame=p3.length===p1.length && p3.every((v,i)=>Math.abs(v-p1[i])<1e-6);
ST.setTime(2.5); ST.select(null); ST.focus(); for(let i=0;i<20;i++) await ST.frame();
return o;})()
