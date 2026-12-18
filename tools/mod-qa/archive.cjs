const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 for(const [width,height] of require('./viewports.cjs')){
 const dir=(process.argv.includes('--building')?'output/multilevel/':'output/archive/')+width,size={width,height};
 fs.mkdirSync(dir,{recursive:true});
 const ctx=await browser.newContext({viewport:size,isMobile:width<1000,hasTouch:width<1000,locale:'es-ES',recordVideo:{dir,size}});
 const p=await ctx.newPage();p.setDefaultTimeout(18000);
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 try{
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8155/');await p.click('#welcomeExample');
 await p.waitForFunction(()=>window.FloorPlanMoodboardUI);
 if(process.argv.includes('--building'))await p.evaluate(()=>{
  const upper=structuredClone(FloorPlanApp.project);upper.objects=[];
  FloorPlanBuildingUI.createBuilding(upper,{name:'Estudio superior'});
 });
 await p.evaluate(()=>FloorPlanMoodboardUI.open());
 const panel=p.locator('.mb-alternatives'),cmp=p.locator('.mb-compare');
 const button=name=>panel.getByRole('button',{name,exact:true});
 await panel.locator('summary').first().click();
 await button('Crear opciones A, B y C').click();
 await button('Opción A').click();
 await p.locator('.mb-alternatives[open]').waitFor();
 const save=()=>button('Guardar revisión de esta opción').click();

 await save();await panel.locator('.mb-revisions details').first().waitFor();
 await p.evaluate(()=>FloorPlanApp.applyOwnFurniture(project=>{
  for(const room of project.rooms)room.floorMaterialId=project.rooms[0].floorMaterialId;
  return {ok:true,project};
 }));
 await save();await panel.locator('.mb-revisions details').nth(1).waitFor();
 await p.click('#moodboardClose');
 await p.evaluate(()=>RubikRenovationClient.open());
 const d=p.locator('#renovationDelivery'),pick=d.locator('select').first(),other=d.locator('select').last();
 const ids=await pick.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value).filter(Boolean));
 assert.equal(ids.length,2);
 const get=async(name,file)=>{
  const [download]=await Promise.all([p.waitForEvent('download'),d.getByRole('button',{name}).click()]);
  await download.saveAs(dir+'/'+file);
 };
 for(const [i,id] of ids.entries()){
  await pick.selectOption(id);
  const expected=await p.evaluate(async id=>{
   const r=await RubikSculptRevisionStore.get(id);
   return {rev:r.revision,board:await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.readAsDataURL(new Blob([r.board],{type:'image/png'}))})};
  },id);
  await get('Descargar opción para el cliente',i+'.html');
  const html=fs.readFileSync(dir+'/'+i+'.html','utf8');
  assert.ok(html.includes(expected.board)&&html.includes(expected.rev));
  await get('Descargar tablero PDF',i+'.pdf');
 }
 await other.selectOption(ids[1]);
 assert.ok(await d.getByRole('button',{name:/Descargar vídeo/}).isDisabled());
 await other.selectOption(ids[0]);
 await get(/Descargar vídeo/,'pair.webm');
 if(process.argv.includes('--movie')){
  p.setDefaultTimeout(90000);
  const old=await p.evaluate(async ([ids,building])=>{
   const active=JSON.stringify(FloorPlanApp.project);
   for(const id of ids){
    const r=await RubikSculptRevisionStore.get(id);
    if(r.project!==active&&(!building||r.levels?.length===2))return {id,rev:r.revision,active};
   }
  },[ids,process.argv.includes('--building')]);
  assert.ok(old);
  await pick.selectOption(old.id);
  const [film]=await Promise.all([p.waitForEvent('download'),d.getByRole('button',{name:/Película 3D/}).click()]);
  assert.ok(film.suggestedFilename().includes(old.rev.slice(0,8)));
  await film.saveAs(dir+'/orbit.webm');
  assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanApp.project)),old.active);
 }
 assert.deepEqual(errors,[]);console.log('PASS',width);
 }catch(e){console.error(e,await p.locator('#renovationDelivery').textContent({timeout:300}).catch(()=>''));process.exitCode=1;break}
 finally{await ctx.close()}
 }
 await browser.close();
})();
