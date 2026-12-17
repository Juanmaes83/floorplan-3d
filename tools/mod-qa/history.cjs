const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 for(const [width,height] of require('./viewports.cjs')){
 const shared=process.argv.includes('--shared');
 const dir=(shared?'output/shared/':'output/mod5/')+width,size={width,height};
 fs.mkdirSync(dir,{recursive:true});
 const ctx=await browser.newContext({viewport:size,isMobile:width<1000,hasTouch:width<1000,locale:'es-ES',recordVideo:{dir,size}});
 const curved=process.argv.includes('--curve');
 if(curved){
  assert.equal(new URL(process.env.MOD_URL).hostname,'127.0.0.1');
  await ctx.addInitScript(()=>{globalThis.RUBIK_OP07_STATE='active'});
 }
 const p=await ctx.newPage();p.setDefaultTimeout(18000);
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 try{
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8155/');await p.click('#welcomeExample');
 await p.waitForFunction(()=>window.FloorPlanMoodboardUI);
 if(curved){
  const F=require('../../tests/op07/fixtures.cjs');
  const {project,wall}=F.curved(F.base(),{heightEndMm:2400});
  await p.setInputFiles('#fileIn',{name:'curve-map.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await p.waitForFunction(id=>FloorPlanApp.project.walls.some(w=>w.id===id&&w.curve),wall.id);
 }
 await p.evaluate(()=>FloorPlanMoodboardUI.open());
 const panel=p.locator('.mb-alternatives'),cmp=p.locator('.mb-compare');
 const button=name=>panel.getByRole('button',{name,exact:true});
 await panel.locator('summary').first().click();
 await button('Crear opciones A, B y C').click();
 await button('Opción A').click();
 await p.locator('.mb-alternatives[open]').waitFor();
 const save=()=>button('Guardar revisión de esta opción').click();
 await p.waitForFunction(()=>window.FloorPlanAssetUI?.entries?.length);
 await p.evaluate(()=>{
  const entry=FloorPlanAssetUI.entries.find(e=>e.id==='ikea-brimnes-estructura-de-cama-con-almacenaje-blancoluroy-demo');
  if(!entry)throw Error('Missing BRIMNES');
  FloorPlanApp.applyOwnFurniture(project=>{project.objects[0]=FloorPlanAssets.associate(project.objects[0],entry);return {ok:true,project};});
 });
 if(process.argv.includes('--surfaces'))await p.evaluate(()=>{
  FloorPlanApp.applyOwnFurniture(project=>{
   const lib=FloorPlanSurfaces;
   project=lib.apply(project,lib.entries.find(e=>e.family==='wood'),{kind:'floor',id:project.rooms.at(-1).id});
   project=lib.apply(project,lib.entries.find(e=>e.family==='wall'),{kind:'wall',id:(project.walls.find(w=>w.curve)||project.walls[0]).id});
   return {ok:true,project};
  });
 });
 const firstMaterial=await p.evaluate(()=>FloorPlanApp.project.rooms[0].floorMaterialId);
 const price=()=>p.evaluate(firstMaterial=>{
  const {budget}=FloorPlanBudgetUI.current(),B=FloorPlanBudget;
  budget.items=budget.items.map(i=>i.id.startsWith('floor:')?B.markReviewed(B.setManualPrice(i,{unitPrice:i.id==='floor:'+firstMaterial?25:45}),{reviewedAt:new Date().toISOString()}):i);
  FloorPlanBudgetUI.commit(budget);
 },firstMaterial);
 await price();await save();
 await panel.locator('.mb-revisions details').first().waitFor();
 await p.evaluate(shared=>{FloorPlanApp.applyOwnFurniture(project=>{const room=project.rooms[0];
 const sibling=project.rooms.find(r=>r!==room&&r.floorMaterialId===room.floorMaterialId);
 room.floorMaterialId=project.rooms.find(r=>r.floorMaterialId&&r.floorMaterialId!==room.floorMaterialId).floorMaterialId;
 if(shared)sibling.floorMaterialId=room.floorMaterialId;
 const windowOpening=project.openings.find(o=>o.kind==='window');
 windowOpening.widthMm-=50;project.objects.pop();project.objects[0].position.x+=125;return {ok:true,project};});},shared);
 await price();await save();
 await panel.locator('.mb-revisions details').nth(1).waitFor();
 await cmp.locator('summary').first().click();
 await cmp.locator('[data-side="0"]').last().click();await cmp.locator('[data-side="1"]').first().click();
 await p.waitForTimeout(300);
 const shot=name=>p.screenshot({path:dir+'/'+name+'.png'});
 await shot('timeline');await button('Comparar').click();
 await cmp.locator('[data-type=removed]').first().click();
 assert.ok(await cmp.locator('.rev-hit').count());await shot('locate');
 assert.ok(await cmp.locator('.rev-list').evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 const changes=await cmp.locator('.rev-list').innerText();console.log(changes);
 await cmp.locator('[data-type=modified]').filter({hasText:'Hueco'}).click();
 assert.equal(await cmp.locator('.rev-hit').count(),2);await shot('window');
 if(shared){
  assert.doesNotMatch(changes,/€/);
  const grouped=cmp.locator('.rev-shared button');
  await grouped.first().waitFor();assert.equal(await grouped.count(),2);
  assert.match(await grouped.first().innerText(),/€/);
  await grouped.first().scrollIntoViewIfNeeded();await shot('price');
  await grouped.first().click();assert.equal(await cmp.locator('.rev-hit').count(),4);await shot('shared');
 }else{
 await cmp.locator('[data-type=modified]').filter({hasText:'Estancia'}).click();
 assert.match(changes,/Estancia .*\+259,73\s*€/);
 }
 await cmp.locator('[data-side="0"]').first().click();await cmp.locator('[data-side="1"]').last().click();
 await button('Comparar').click();await cmp.locator('[data-type=added]').first().click();
 await button('3D · Misma cámara').click();
 await cmp.locator('.rev-pair canvas').nth(1).waitFor();
 assert.ok(await cmp.locator('.rev-pair canvas').evaluateAll(nodes=>nodes.length===2&&nodes.every(c=>Number(c.dataset.textured)>0&&Number(c.dataset.built)>0)));
 if(curved)assert.deepEqual(await cmp.locator('.rev-pair canvas').evaluateAll(nodes=>nodes.map(c=>Number(c.dataset.curvedMaps)>1)),[true,true]);
 if(process.argv.includes('--surfaces'))assert.deepEqual(await cmp.locator('.rev-pair canvas').evaluateAll(nodes=>nodes.map(c=>c.dataset.verified)),['2','2']);
 assert.deepEqual(await cmp.locator('.rev-pair canvas').evaluateAll(nodes=>nodes.map(c=>c.dataset.models)),['1','1']);
 await cmp.locator('.rev-pair').scrollIntoViewIfNeeded();await shot('pair');
 await cmp.locator('.rev-pair').screenshot({path:dir+'/furniture.png'});
 console.log('built',await cmp.locator('.rev-pair canvas').evaluateAll(nodes=>nodes.map(c=>c.dataset.built)));
 assert.ok(await p.evaluate(()=>{const d=document.querySelector('#moodboardDialog');return d.scrollWidth<=d.clientWidth+2;}));
 p.once('dialog',d=>d.accept());await button('Restaurar copia').last().click();
 await cmp.locator('.rev-strip>div').nth(2).waitFor();
 assert.ok(await p.evaluate(async()=>{
 const s=RubikSculptRevisionStore,rows=await s.list(FloorPlanApp.entryId),copy=await s.get(rows[0].id);
 return copy.restoredFrom===rows[2].id&&copy.project===(await s.get(rows[2].id)).project&&JSON.parse(copy.project).objects.length===FloorPlanApp.project.objects.length+1;
 }));
 assert.deepEqual(errors,[]);console.log('PASS',width);
 }catch(e){console.log(errors,width,e.stack.slice(0,320),await p.locator('.mb-compare').first().textContent({timeout:300}).catch(()=>''));process.exitCode=1;await p.screenshot({path:dir+'/err.png'});break;}
 finally{await ctx.close();}
 }
 await browser.close();
})();
