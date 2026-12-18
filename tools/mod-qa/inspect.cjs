const DxfParser=require('../../vendor/dxf-parser/dxf-parser.js'),{dxfFromText}=require('../../js/plan-intake.js');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch();
 try{
 for(const [width,height] of require('./viewports.cjs')){
 const size={width,height},dir='output/roundtrip/'+width;
 fs.mkdirSync(dir,{recursive:true});
 const ctx=await b.newContext({viewport:size,hasTouch:width<1000,isMobile:width<1000,locale:'es-ES',recordVideo:{dir,size}});
 try{
 const p=await ctx.newPage();p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8168/');await p.click('#welcomeExample');
 const thickness=await p.evaluate(()=>{const w=project.walls.find(w=>w.id===project.openings.find(o=>o.kind==='window').wallId);select({kind:'wall',id:w.id});RubikAssistantUI.open();return w.thicknessMm;});
 const dialog=p.locator('.mod-inspector');
 if(width===844)assert.ok(await p.locator('#modWallContext').evaluate(n=>{
  const r=n.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===n;
 }));
 await p.screenshot({path:dir+'/assistant.png'});
 await p.click('#modWallContext');
 await dialog.getByText('Añadir capa').click();
 const save=dialog.getByText('Guardar en proyecto');assert.ok(await save.isDisabled());
 await dialog.locator('input').nth(1).fill(String(thickness-10));
 await dialog.locator('input').nth(3).fill('Acabado');
 await dialog.locator('input').nth(4).fill('10');
 await dialog.locator('input').nth(2).fill('125');
 assert.equal(await dialog.locator('.mod-takeoff div').count(),2);
 const cells=dialog.locator('canvas[aria-label="Despiece 3D con huecos"]');
 await cells.screenshot({path:dir+'/cells.png'});
 const front=await cells.evaluate(c=>c.toDataURL());
 await dialog.getByText('Ver cara opuesta').click();
 assert.notEqual(await cells.evaluate(c=>c.toDataURL()),front);
 if(process.argv.includes('--solid')){
  const [obj]=await Promise.all([p.waitForEvent('download',{timeout:15000}),dialog.getByText(/Unir muros/).click()]);
  await obj.saveAs(dir+'/walls.obj');
  const volume=await p.evaluate(()=>project.walls.filter(w=>w.status!=='demolished').reduce((total,w)=>{
   const parts=[{name:'core',mm:w.thicknessMm}],M=RubikModInspector;
   return total+M.jointTakeoff(project,w,parts,M.cells(project,w,parts)).layers[0].volumeM3;
  },0));
  fs.writeFileSync(dir+'/volume.txt',String(volume));
 }
 await p.screenshot({path:dir+'/layers.png'});await save.click();
 await p.waitForFunction(()=>window.FloorPlanApp.project.extensions?.['x-rubik-wall-layers']?.records.length);
 await p.reload();await p.waitForFunction(()=>window.FloorPlanApp?.project?.extensions?.['x-rubik-wall-layers']?.records.length);
 if(process.argv.includes('--solid')){
  const lines=await p.evaluate(()=>{
   FloorPlanBudgetUI.open();
   return FloorPlanBudgetUI.savedSnapshot().items.filter(i=>i.id.startsWith('layer:'));
  });
  assert.equal(lines.length,2);
  assert.equal(lines[0].unitPrice,125);
  assert.equal(lines[1].unitPrice,null);
  assert.equal(lines[0].quantity.unit,'m3');
  assert.deepEqual(errors,[]);console.log('PASS',width,lines[0].quantity.value);continue;
 }
 await p.evaluate(()=>{select({kind:'wall',id:project.walls.find(w=>w.id===project.openings.find(o=>o.kind==='window').wallId).id});RubikAssistantUI.open();});
 await p.click('#modWallContext');assert.equal(await dialog.locator('input').count(),6);assert.equal(await dialog.locator('input').nth(2).inputValue(),'125');
 await dialog.getByText('Cerrar').click();
 const marked=await p.evaluate(()=>{
  const ids=RubikViews.wallSelection();ids.clear();
  for(const w of project.walls.slice(1,3))ids.add(w.id);
  RubikViews.markWalls();return [...ids];
 });
 await p.getByText('Medir este muro',{exact:true}).click();
 await p.waitForSelector('#modFaces tbody tr');
 assert.equal(await p.locator('#modFaces tbody tr').count(),1);
 await p.evaluate(()=>document.querySelector('dialog[open]').close());
 assert.deepEqual(await p.evaluate(()=>[...RubikViews.wallSelection()]),marked);
 await p.evaluate(()=>RubikAssistantUI.open());
 await p.click('#modMeasureGroup');
 assert.equal(await p.locator('#modFaces tbody tr').count(),2);
 await p.click('#quantityClose');
 await p.evaluate(()=>RubikAssistantUI.open());await p.click('#modWallFinish');
 assert.equal(await p.inputValue('#surfaceWallTarget'),await p.evaluate(()=>project.walls.find(w=>w.id===project.openings.find(o=>o.kind==='window').wallId).id));
 await p.keyboard.press('Escape');
 const roomId=await p.evaluate(()=>{const id=project.rooms[0].id;select({kind:'room',id});RubikAssistantUI.open();return id;});
 await p.click('#modRoomFinish');await p.waitForSelector('#surfaceDialog[open]');
 assert.equal(await p.locator('#surfaceWallTarget').count(),0);
 await p.keyboard.press('Escape');await p.evaluate(()=>RubikAssistantUI.open());
 await p.click('#modRoomMeasure');
 assert.equal(await p.inputValue('#wallScope'),roomId);
 assert.ok(await p.locator('#modFaces tbody tr').count()>0);
 await p.screenshot({path:dir+'/room.png'});
 await p.evaluate(()=>document.querySelector('dialog[open]').close());
 for(const file of ['vivienda-mm.dxf','vivienda.ifc']){
 await p.setInputFiles('#uploadIn','tests/fixtures/intake/'+file);
 await p.waitForFunction(ext=>{RubikAssistantUI.open();return document.querySelector('#modImportReport')?.textContent.endsWith(ext);},file.slice(-3).toUpperCase(),{polling:400});
 await p.click('#modImportReport');
 const [dl]=await Promise.all([p.waitForEvent('download'),dialog.getByText('Descargar JSON').click()]);
 const data=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
 assert.ok(data.report.walls>0);console.log(width,file,data.report.walls);
 const [cad]=await Promise.all([p.waitForEvent('download'),dialog.getByText('Exportar planta actual en DXF').click()]);
 const text=fs.readFileSync(await cad.path(),'utf8');
 if(process.argv.includes('--real-ifc'))fs.writeFileSync('output/bim/'+width+'-'+file+'.dxf',text);
 const imported=await dxfFromText(text,{parse:v=>new DxfParser().parseSync(v)});
 const signature=x=>[x.walls.map(w=>[w.start,w.end,w.thicknessMm,w.heightMm]),x.openings.map(o=>[x.walls.findIndex(w=>w.id===o.wallId),o.offsetMm,o.widthMm,o.kind]),x.rooms.map(r=>r.polygon)];
 assert.deepEqual(signature(imported.project),signature(await p.evaluate(()=>FloorPlanApp.project)));
 console.log('Roundtrip',file,imported.project.rooms.length,imported.project.openings.length);
 assert.match(text,/ENTITIES/);assert.match(text,/EOF\s*$/);
 await p.screenshot({path:dir+'/'+data.format+'.png'});
 await dialog.getByText('Cerrar').click();await dialog.waitFor({state:'detached'});await p.evaluate(()=>RubikAssistantUI.close());
 }
 // Duplicate the parsed fixture at a second elevation; keep real file import and adoption.
 const real=process.argv.includes('--real-ifc');
 const before=await p.evaluate(real=>{
  if(real)return JSON.stringify(FloorPlanApp.project);
  const extract=FloorPlanIntake.ifcExtract;
  FloorPlanIntake.ifcExtract=(...args)=>{
   const m=extract(...args);
   for(const k of ['walls','spaces','openings'])m[k].push(...m[k].map(e=>({...e,minH:e.minH+3000,maxH:e.maxH+3000})));
   return m;
  };
  return JSON.stringify(FloorPlanApp.project);
 },real);
 const upload=()=>p.setInputFiles('#uploadIn',real?'output/bim/two.ifc':'tests/fixtures/intake/vivienda.ifc');
 await upload();await p.waitForSelector('#ifcElevation');
 const chooser=p.locator('dialog:has(#ifcElevation)');
 await chooser.getByText('Cancelar',{exact:true}).click();
 await p.waitForSelector('#ifcElevation',{state:'detached'});
 assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before);
 await upload();await p.selectOption('#ifcElevation',{index:1});
 await p.screenshot({path:dir+'/elevation.png'});
 await chooser.getByText('Importar cota',{exact:true}).click();
 await chooser.waitFor({state:'detached'});
 await p.waitForFunction(prior=>JSON.stringify(FloorPlanApp.project)!==prior,before);
 await p.evaluate(()=>RubikAssistantUI.open());
 await p.click('#modImportReport');

 await dialog.getByText(/Cota estimada importada · 3 m/).waitFor();
 assert.equal(await p.evaluate(()=>FloorPlanApp.project.walls.length),5);
 if(real){
  assert.equal(await p.evaluate(()=>FloorPlanApp.project.openings.length),0);
  await dialog.getByText('Cerrar').click();await dialog.waitFor({state:'detached'});await p.evaluate(()=>RubikAssistantUI.close());
  await upload();await chooser.getByText('Importar todas las cotas').click();
  await p.waitForFunction(()=>FloorPlanBuildingUI.snapshot()?.levels.length===2);
  assert.deepEqual(await p.evaluate(()=>FloorPlanBuildingUI.snapshot().levels.map(l=>[l.elevationMm,l.project.extensions['x-rubik-ifc'].source.length,l.project.openings.length])),[[0,5,3],[3000,5,0]]);
  await p.evaluate(()=>RubikAssistantUI.open());
  const upper=await p.evaluate(()=>FloorPlanBuildingUI.snapshot().levels[1]);
  assert.deepEqual(upper.offsetMm,{x:420,y:-230});
  assert.ok(upper.project.extensions['x-rubik-ifc'].source.some(w=>w.properties.some(v=>v.name==='Rating'&&v.value==='EI60')));
  const [fileIfc]=await Promise.all([p.waitForEvent('download'),p.click('#modIfcExport')]);
  await fileIfc.saveAs('output/bim/'+width+'.ifc');
 }
 assert.deepEqual(errors,[]);console.log('PASS',width);
 }finally{await ctx.close();}
 }
 }finally{await b.close();}
})();
