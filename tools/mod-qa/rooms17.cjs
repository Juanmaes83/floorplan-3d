// CIERRE-17 · Comparación legible: la misma estancia vacía y sin paneles, a distancia de estancia y de detalle.
// Intercepta el renderizador solo dentro de Playwright, como rooms13.cjs. No cambia el producto.
const assert=require('node:assert/strict'),fs=require('node:fs'),out='output/rooms17';fs.mkdirSync(out,{recursive:true});
const FAMILIES={slate:'surface-slate-floor',granite:'surface-granite-tile-02',terrazzo:'surface-terrazzo-tiles',marble:'surface-marble-tiles'},result={};
(async()=>{
 const kit=await require('../../tests/ux07/kit.cjs').start();
 async function shot(family,id,noise){
  const page=await kit.browser.newPage({viewport:{width:1200,height:760}}),errors=[];page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*.webp',async r=>r.fulfill({response:await r.fetch(),contentType:'image/webp'}));
  await page.route('**/surface-renderer.mjs*',async r=>{
   const response=await r.fetch(),source=await response.text(),swap=[['if(!enhanced)return;',`if(record.entry.id==='${id}'&&window.testNoise)return this.procedural(record,base,repeat);\nif(!enhanced)return;`],
    ['const family=proceduralFamily(record.entry.id),bake=bakeSurface(',`const family='${family}',bake=(await import('/labs/ruido-procedural/recetas-ruido.mjs')).bakeNoise(`]];
   let body=source;for(const [a,b] of swap){assert.ok(body.includes(a),'el renderizador ha cambiado');body=body.replace(a,b);}
   await r.fulfill({response,body});});
  await page.goto(kit.base);await page.click('#welcomeExample');
  await page.waitForFunction(id=>window.FloorPlanSurfaces?.get(id)&&FloorPlanApp.project.rooms.length,id);
  await page.evaluate(({id,noise})=>{
   window.testNoise=noise;let p=structuredClone(FloorPlanApp.project);p.objects=[];
   const area=q=>Math.abs(q.reduce((s,a,i)=>{const b=q[(i+1)%q.length];return s+a.x*b.y-b.x*a.y;},0));
   window.labRoom=p.rooms.slice().sort((a,b)=>area(b.polygon)-area(a.polygon))[0].id;
   FloorPlanApp.importProject(FloorPlanSurfaces.apply(p,FloorPlanSurfaces.get(id),{kind:'floor',id:window.labRoom}));},{id,noise});
  await page.click('[data-view="3d"]');
  await page.waitForFunction(({id,noise,family})=>View3D.surfaceMetrics.some(m=>JSON.stringify(m).includes(id)&&m.state==='ready'&&(!noise||m.recipe===family+'-physical-v1')),{id,noise,family});
  await page.waitForTimeout(3400);await page.waitForFunction(()=>{const m=View3D.lifecycleMetrics;return !m.pendingAssets&&!m.animating&&!m.flying;});
  assert.ok(await page.evaluate(()=>View3D.focusRoom(window.labRoom).ok));await page.waitForTimeout(900);await page.waitForFunction(()=>!View3D.lifecycleMetrics.flying);
  await page.addStyleTag({content:'body *{visibility:hidden!important}#view3d canvas{visibility:visible!important}'});
  for(const [name,d,h] of [['estancia',2.2,5.2],['detalle',.9,.9]]){
   await page.evaluate(([d,h])=>{const o=View3D.rememberOrbit();View3D.resumeOrbit({fov:o.fov,t:{x:o.t.x,y:0,z:o.t.z},p:{x:o.t.x+d*.6,y:h,z:o.t.z+d*.8}});},[d,h]);
   await page.waitForTimeout(900);await page.locator('#view3d canvas').first().screenshot({path:`${out}/${family}-${name}-${noise?'propuesta':'actual'}.png`});
  }
  const metric=await page.evaluate(id=>View3D.surfaceMetrics.find(m=>JSON.stringify(m).includes(id)),id);
  result[`${family}-${noise?'propuesta':'actual'}`]=metric;assert.deepEqual(errors,[]);await page.close();
 }
 try{const jobs=process.argv.includes('--publicado')?[['terrazzo-publicado','surface-terrazzo-tiles',false],['granito-pulido','surface-granite-polished',false],['granito-baldosa','surface-granite-tile-02',false]]:Object.entries(FAMILIES).flatMap(([f,id])=>[[f,id,false],[f,id,true]]);
  await Promise.all([0,1,2].map(async()=>{for(let j;j=jobs.shift();){await shot(...j);console.log('PASS',j[0],j[2]?'propuesta':'actual');}}));
  fs.writeFileSync(out+'/metricas.json',JSON.stringify(result,null,1));
 }finally{await kit.stop();}
})().catch(e=>{console.error(e);process.exitCode=1;});
