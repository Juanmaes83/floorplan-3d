/* «Preparar vistas» con texturas de acabado lentas (red real): ¿se capturan antes de cargar? Compara salón con textura lista vs no lista. */
const {boot,run,OUT}=require('./lib.cjs');const fs=require('fs');
run(async()=>{const {page,w,stop}=await boot();
 await page.waitForFunction(()=>FloorPlanSurfaces.entries.length);
 let n=0;await page.route('**/assets/materials/*.webp',async r=>{n++;await new Promise(s=>setTimeout(s,+process.argv[2]||0));await r.continue().catch(()=>{});});
 await page.evaluate(()=>{const S=FloorPlanSurfaces;const b=snap();for(const r of project.rooms)project=S.apply(project,S.get('surface-square-tiles'),{kind:'floor',id:r.id});commit(b);renderAll();});
 await page.evaluate(()=>{const o=View3D.deliveryShot;window.__st=[];});
 await page.evaluate(()=>{const base=window.FloorPlanDeliveryImage.imageArea;});
 const t=setInterval(()=>page.evaluate(()=>window.__st.push(FloorPlanProjectViews.status()+':'+(View3D.surfaceMetrics.map(m=>m.state).join()||'-'))).catch(()=>{}),500);
 await page.evaluate(()=>FloorPlanProjectViews.prepare());clearInterval(t);
 console.log('peticiones textura',n,'historial',await page.evaluate(()=>[...new Set(__st)].join(' | ')),await page.evaluate(()=>FloorPlanProjectViews.status()));
 const v=await page.evaluate(()=>FloorPlanProjectViews.current().map(v=>[v.label,v.dataUrl]));
 v.slice(0,2).forEach(([l,u],i)=>fs.writeFileSync(`${OUT}/m6e-${process.argv[2]||0}-${i}.png`,Buffer.from(u.split(',')[1],'base64')));
 console.log(w);await stop();});
