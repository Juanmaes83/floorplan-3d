/* QA-06: texturas reales, capturas, noche, sección, vista de planta y maqueta blanca. */
const {boot,run,OUT,to3D}=require('./lib.cjs');const fs=require('fs');
run(async()=>{const {page,w,stop}=await boot();
 const apply=async(kind,id,surface)=>page.evaluate(([k,i,s])=>{const S=FloorPlanSurfaces;const b=snap();project=S.apply(project,S.get(s),{kind:k,id:i});commit(b);renderAll();},[kind,id,surface]);
 await page.waitForFunction(()=>FloorPlanSurfaces.entries.length);
 console.log(await page.evaluate(()=>FloorPlanSurfaces.entries.filter(e=>e.applications.includes('wall')).map(e=>e.id+':'+e.color).join()));
 await apply('floor','rom_master','surface-marble-01');
 const all=await page.evaluate(()=>FloorPlanApp.project.walls.map(w=>w.id));
 const wallMat=await page.evaluate(()=>FloorPlanSurfaces.entries.find(e=>/brick|ladrillo/i.test(e.id+e.name)&&e.applications.includes('wall'))?.id||FloorPlanSurfaces.entries.filter(e=>e.applications.includes('wall')).at(-1).id);
 console.log('acabado',wallMat);
 for(const id of await page.evaluate(()=>{const c=FloorPlanApp.project;const O=FloorPlanOpenings;return c.walls.filter(w=>{const L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),s=O.spanSides(c,w,0,L);return s.left.roomId==='rom_master'||s.right.roomId==='rom_master'}).map(w=>w.id)}))await apply('wall',id,wallMat);
 // cambio de color de mueble en el inspector
 await page.evaluate(()=>{const b=snap();project.objects.find(o=>o.type==='bed').color='#ff0000';commit(b);renderAll();});
 await to3D(page);await page.waitForTimeout(1500);
 const shot=async n=>{await page.waitForTimeout(700);await page.screenshot({path:`${OUT}/m6b-${n}.png`});};
 await page.evaluate(()=>View3D.focusRoom?.('rom_master'));await page.waitForTimeout(2500);await shot('room');
 console.log(await page.evaluate(()=>JSON.stringify(View3D.surfaceMetrics)));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('#stage button,#stage select,#stage input')].filter(b=>b.checkVisibility()).map(b=>b.id||b.dataset.cut||b.textContent.trim()).join('|')));
 const s=await page.evaluate(async()=>{const r=View3D.shot({size:'1920'});return typeof r==='string'?r:(r?.url||JSON.stringify(Object.keys(await r||{})))});
 if(s.startsWith('data:'))fs.writeFileSync(OUT+'/m6b-shot.png',Buffer.from(s.split(',')[1],'base64'));else console.log('shot',s);
 await page.click('#modelCut summary');await shot('cut');console.log('corte',await page.evaluate(()=>modelCut.querySelector('output').textContent));
 await page.click('#stopCut');
 await page.evaluate(()=>View3D.setWhiteModel(true));await shot('white');await page.evaluate(()=>View3D.setWhiteModel(false));await shot('white-off');
 console.log(w);await stop();});
