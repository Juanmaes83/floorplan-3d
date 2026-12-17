const DxfParser=require('../../vendor/dxf-parser/dxf-parser.js'),{dxfFromText}=require('../../js/plan-intake.js');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch();
 try{
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
 const size={width,height},dir='output/roundtrip/'+width;
 fs.mkdirSync(dir,{recursive:true});
 const ctx=await b.newContext({viewport:size,hasTouch:width<1000,isMobile:width<1000,locale:'es-ES',recordVideo:{dir,size}});
 try{
 const p=await ctx.newPage();p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8168/');await p.click('#welcomeExample');
 const thickness=await p.evaluate(()=>{const w=project.walls[0];select({kind:'wall',id:w.id});RubikAssistantUI.open();return w.thicknessMm;});
 const dialog=p.locator('.mod-inspector');
 if(width===844)assert.ok(await p.locator('#modWallContext').evaluate(n=>{
  const r=n.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===n;
 }));
 await p.screenshot({path:dir+'/assistant.png'});
 await p.click('#modWallContext');
 await dialog.getByText('Añadir capa').click();
 const save=dialog.getByText('Guardar en proyecto');assert.ok(await save.isDisabled());
 await dialog.locator('input').nth(1).fill(String(thickness-10));
 await dialog.locator('input').nth(2).fill('Acabado');
 await dialog.locator('input').nth(3).fill('10');
 await p.screenshot({path:dir+'/layers.png'});await save.click();
 await p.waitForFunction(()=>window.FloorPlanApp.project.extensions?.['x-rubik-wall-layers']?.records.length);
 await p.reload();await p.waitForFunction(()=>window.FloorPlanApp?.project?.extensions?.['x-rubik-wall-layers']?.records.length);
 await p.evaluate(()=>{select({kind:'wall',id:project.walls[0].id});RubikAssistantUI.open();});
 await p.click('#modWallContext');assert.equal(await dialog.locator('input').count(),4);
 await dialog.getByText('Cerrar').click();
 await p.getByText('Medir este muro',{exact:true}).click();
 await p.waitForSelector('#modFaces tbody tr');
 assert.equal(await p.locator('#modFaces tbody tr').count(),1);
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
 const imported=await dxfFromText(text,{parse:v=>new DxfParser().parseSync(v)});
 const signature=x=>[x.walls.map(w=>[w.start,w.end,w.thicknessMm,w.heightMm]),x.openings.map(o=>[x.walls.findIndex(w=>w.id===o.wallId),o.offsetMm,o.widthMm,o.kind]),x.rooms.map(r=>r.polygon)];
 assert.deepEqual(signature(imported.project),signature(await p.evaluate(()=>FloorPlanApp.project)));
 console.log('Roundtrip',file,imported.project.rooms.length,imported.project.openings.length);
 assert.match(text,/ENTITIES/);assert.match(text,/EOF\s*$/);
 await p.screenshot({path:dir+'/'+data.format+'.png'});
 await dialog.getByText('Cerrar').click();await p.evaluate(()=>RubikAssistantUI.close());
 }
 assert.deepEqual(errors,[]);console.log('PASS',width);
 }finally{await ctx.close();}
 }
 }finally{await b.close();}
})();
