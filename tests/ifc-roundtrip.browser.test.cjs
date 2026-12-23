// CIERRE-16 · Ida y vuelta IFC desde la interfaz y avisos de pérdida con IFC ajenos a RUBIK (generados con IfcOpenShell).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const FX=path.join(__dirname,'fixtures/intake');let kit;
before(async()=>{kit=await require('./ux07/kit.cjs').start();});
after(async()=>{await kit?.stop();});
async function open(t,viewport={width:1440,height:900}){
 const context=await kit.browser.newContext({viewport,hasTouch:viewport.width<1000,acceptDownloads:true,locale:'es-ES'});t.after(()=>context.close());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(kit.base);await page.click('#welcomeExample');await page.waitForFunction(()=>window.FloorPlanIntake&&FloorPlanApp.project.walls.length>5);
 return {page,errors};
}
// Todo por posición desde un origen común (helpers/ifc-compare.cjs), no por tamaño: una pared desplazada es una diferencia.
const shape=page=>page.evaluate(()=>structuredClone(FloorPlanBuildingUI.snapshot()?.levels||[{project:FloorPlanApp.project,elevationMm:0}]).map(({project,elevationMm,offsetMm})=>{for(const r of project.rooms)r.name=window.FloorPlanDisplayName(r.name,'room');return {project,elevationMm,offsetMm};}));
const {compare}=require('./helpers/ifc-compare.cjs'),identical=(a,b)=>assert.deepEqual(compare(a,b),[]);
async function exportIfc(page,file){
 await page.evaluate(()=>RubikAssistantUI.open());const [d]=await Promise.all([page.waitForEvent('download'),page.click('#modIfcExport')]);await d.saveAs(file);await page.evaluate(()=>RubikAssistantUI.close());return fs.readFileSync(file,'utf8');}
async function upload(page,file){const id=await page.evaluate(()=>FloorPlanApp.project.id);await page.setInputFiles('#uploadIn',file);return ()=>page.waitForFunction(id=>FloorPlanApp.project.id!==id&&!document.body.classList.contains('uploading'),id,{timeout:30000});}
for(const [width,height] of [[1440,900],[390,844]])test(`la vivienda de ejemplo vuelve idéntica tras exportar, importar, guardar y reabrir · ${width}×${height}`,{timeout:120000},async t=>{
 const {page,errors}=await open(t,{width,height}),file=t.name.replace(/\W+/g,'-')+'.ifc',out=path.join(require('node:os').tmpdir(),file);t.after(()=>fs.rmSync(out,{force:true}));
 const before=await shape(page),text=await exportIfc(page,out);
 assert.equal((text.match(/=IFCSPACE\(/g)||[]).length,before[0].project.rooms.length);
 assert.match(text,/\.SLIDING_TO_LEFT\./);
 // Regla de idioma: ningún nombre CJK, tampoco codificado como \X2\.
 for(const [,hex] of text.matchAll(/\\X2\\([0-9A-F]{4})\\X0\\/g))assert.ok(!(parseInt(hex,16)>=0x3040&&parseInt(hex,16)<=0x9fff),'texto CJK en el IFC');
 await (await upload(page,out))();
 assert.equal(await page.locator('#ifcElevation').count(),0,'una planta no debe pedir cota');
 identical(before,await shape(page));
 await page.waitForTimeout(800);await page.reload();await page.waitForFunction(()=>window.FloorPlanApp?.project?.walls.length>5);
 identical(before,await shape(page));assert.deepEqual(errors,[]);
});
test('dos plantas: conserva cotas, muros, huecos y estancias',{timeout:120000},async t=>{
 const {page,errors}=await open(t),out=path.join(require('node:os').tmpdir(),'rubik-dos-plantas-test.ifc');t.after(()=>fs.rmSync(out,{force:true}));
 const [ground]=await shape(page);
 fs.writeFileSync(out,await page.evaluate(()=>{const p=FloorPlanApp.project;return RubikIfcExport([{name:'Baja',project:p,elevationMm:0,offsetMm:{x:0,y:0}},{name:'Alta',project:p,elevationMm:3000,offsetMm:{x:500,y:300}}]);}));
 const done=await upload(page,out);await page.waitForSelector('#ifcElevation');
 assert.equal(await page.locator('#ifcElevation option').count(),2);
 await page.getByText('Importar todas las cotas',{exact:true}).click();await done();
 await page.waitForFunction(()=>FloorPlanBuildingUI.snapshot()?.levels.length===2);
 // La identidad del archivo se conserva también en un edificio, sin repetirse entre plantas (PSC-37).
 const guids=await page.evaluate(()=>[...RubikIfcExport(FloorPlanBuildingUI.snapshot().levels).matchAll(/=IFC(?:WALL|DOOR|SPACE|BUILDINGSTOREY)\('([^']+)'/g)].map(m=>m[1]).sort());
 assert.deepEqual(guids,[...fs.readFileSync(out,'utf8').matchAll(/=IFC(?:WALL|DOOR|SPACE|BUILDINGSTOREY)\('([^']+)'/g)].map(m=>m[1]).sort());assert.equal(new Set(guids).size,guids.length);
 identical([{...ground,offsetMm:{x:0,y:0}},{...ground,elevationMm:3000,offsetMm:{x:500,y:300}}],await shape(page));assert.deepEqual(errors,[]);
});
for(const [file,message] of [['arco',/aproximados como muros rectos\. Conserva el IFC original/],['ele',/1 muro omitido por su forma\. Conserva el IFC original/],['hastial',/aproximados como muros rectos/]])
 test(`IFC externo ${file}: la pérdida se explica`,{timeout:60000},async t=>{
  const {page,errors}=await open(t,{width:390,height:844});await (await upload(page,path.join(FX,`ifc-externo-${file}.ifc`)))();
  assert.match(await page.locator('#toast').textContent(),message);
  // Legible también en móvil vertical, con el panel de herramientas abierto encima del plano.
  assert.ok(await page.waitForFunction(()=>{const t=document.querySelector('#toast'),r=t.getBoundingClientRect(),old=t.style.pointerEvents;t.style.pointerEvents='auto';const top=document.elementFromPoint(r.right-20,r.top+r.height/2);t.style.pointerEvents=old;return top===t;}));assert.equal(await page.evaluate(()=>FloorPlanApp.project.schemaVersion[0]),'1');assert.deepEqual(errors,[]);
 });
