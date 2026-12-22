// Isolated comparison on a real RUBIK example. No changes to the production renderer.
const assert=require('node:assert/strict'),fs=require('node:fs');
const out='output/rooms13';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const kit=await require('../../tests/ux07/kit.cjs').start();
 try{
 for(const [family,id] of Object.entries({slate:'surface-slate-floor',terrazzo:'surface-terrazzo-tiles',granite:'surface-granite-tile-02',marble:'surface-marble-tiles'}))
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
  let before;
  for(const noise of [false,true]){
  const page=await kit.browser.newPage({viewport:{width,height},hasTouch:width<1000});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*.webp',async route=>route.fulfill({response:await route.fetch(),contentType:'image/webp'}));
  await page.route('**/surface-renderer.mjs*',async route=>{
   const response=await route.fetch();
   const body=(await response.text())
    .replace('if(!enhanced)return;',`if(record.entry.id==='${id}'&&window.testNoise)return this.procedural(record,base,repeat);
    if(!enhanced)return;`)
    .replace('const family=proceduralFamily(record.entry.id),bake=bakeSurface(',`const family='${family}',bake=(await import('/labs/ruido-procedural/recetas-ruido.mjs')).bakeNoise(`);
   await route.fulfill({response,body:body.replace('for(const t of record.textures)t.dispose();for(const b of record.bitmaps)b.close();','textures[0].dispose();textures[0]=base.texture;').replace('record.bitmaps=[];','record.bitmaps=[base.bitmap];')});
  });
   await page.addInitScript(({family,id})=>{window.labFamily=family;window.labId=id},{family,id});
   await page.goto(kit.base);
   await page.click('#welcomeExample');
   await page.waitForFunction(()=>window.FloorPlanSurfaces?.get(window.labId)&&FloorPlanApp.project.rooms.length);
   const snapshot=await page.evaluate(flag=>{
    window.testNoise=flag;
    let p=FloorPlanApp.project;
    const room=p.rooms.find(r=>r.name==='Salón')||p.rooms[0];window.labRoom=room.id;
    p=FloorPlanSurfaces.apply(p,FloorPlanSurfaces.get(window.labId),{kind:'floor',id:room.id});
    FloorPlanApp.importProject(p);
    return JSON.stringify([p.walls,p.rooms]);
   },noise);
   await page.click('[data-view="3d"]');
   await page.waitForFunction(flag=>View3D.surfaceMetrics.some(m=>JSON.stringify(m).includes(window.labId)&&m.state==='ready'&&(!flag||m.recipe===window.labFamily+'-physical-v1'))&&!View3D.lifecycleMetrics.animating,noise,{timeout:10000}).catch(async e=>{console.log(errors,await page.evaluate(()=>[View3D.surfaceMetrics,FloorPlanApp.viewMode]));throw e});
   await page.waitForTimeout(3400);
   await page.waitForFunction(()=>{const m=View3D.lifecycleMetrics;return !m.pendingAssets&&!m.animating&&!m.flying});
   assert.ok(await page.evaluate(()=>View3D.focusRoom(window.labRoom).ok));
   await page.waitForTimeout(1400);
   await page.waitForFunction(()=>!View3D.lifecycleMetrics.flying);
   const pose=await page.evaluate(()=>JSON.stringify(View3D.rememberOrbit()));
   if(before)assert.deepEqual([snapshot,pose],before);
   before=[snapshot,pose];
   await page.locator('#view3d canvas').first().screenshot({path:out+'/'+family+'-'+width+'-'+(noise?'noise':'catalog')+'.png'});
   assert.deepEqual(errors,[]);
   await page.close();
  }
  assert.ok(!fs.readFileSync(out+'/'+family+'-'+width+'-noise.png').equals(fs.readFileSync(out+'/'+family+'-'+width+'-catalog.png')));
  console.log("PASS",family,width);
 }
 }finally{await kit.stop()}
})()
