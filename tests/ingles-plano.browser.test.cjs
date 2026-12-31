'use strict';
// Bloques 3 y 5 · panel «Plano propio» (imagen, calibrar, calcar, sugerencias, revisar, archivo), comparación de variantes y
// textos de la unión de escaneos en inglés. En español no cambia nada.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),K=require('./ingles-kit.cjs'),{mostrar}=require('./helpers-perla-editor.cjs');
let kit;test.before(async()=>{kit=await K.start();});test.after(()=>kit?.stop());
const PNG=path.join(__dirname,'fixtures/manual-plan.png'),PANEL='#tracePanel';
const said=p=>p.locator('#traceStatus').textContent();
async function helpers(t,opts){
 const k=await K.open(t,kit,opts),{p,english}=k,touch=(opts.size?.width||1440)<1000;await require('./editor-fixture.cjs')(p);
 const panel=async()=>{await (await mostrar(p,'#traceBtn')).click();await p.waitForSelector(PANEL+' #traceNew');};
 const tool=async id=>{await panel();await p.locator('#'+id).click();await p.waitForTimeout(350);};
 const tap=async q=>{const s=await p.evaluate(q=>{const im=FloorPlanApp.project.sourceImages[0],w=FloorPlanTracing.imageToWorld(im,q),s=new DOMPoint(w.x,w.y).matrixTransform(document.querySelector('#plan').getScreenCTM());return {x:s.x,y:s.y};},q);await (touch?p.touchscreen.tap(s.x,s.y):p.mouse.click(s.x,s.y));};
 const dimension=async(id,a,b,mm)=>{await tool(id);await tap(a);await tap(b);await p.waitForSelector('#traceDistance[open]');await p.fill('#traceKnown',String(mm));await p.locator('#traceDistanceSave').click();};
 const status=async where=>english([await said(p)],where);
 return {...k,panel,tool,tap,dimension,status};
}

for(const size of [{width:1440,height:900},{width:390,height:844}])test(`plano propio en inglés · ${size.width}`,{timeout:240000},async t=>{
 const {p,errors,asked,screen,english,panel,tool,tap,dimension,status}=await helpers(t,{size});
 await panel();await screen(PANEL,'panel con la casa de ejemplo');
 // Revisión de distribución: con y sin holgura, resaltado, límites.
 await p.fill('#layoutReviewClearance','900');await p.locator('#layoutReviewClearance').press('Tab');await p.waitForFunction(()=>document.querySelector('#layoutReviewFindings button[data-code="holgura"]'));
 await p.evaluate(()=>{document.querySelector('#layoutReviewLimits').open=true;});await screen(PANEL,'revisión con holgura');
 for(const code of ['holgura','puerta','solape']){const b=p.locator(`#layoutReviewFindings button[data-code="${code}"]`).first();if(!await b.count())continue;await b.click();await p.waitForSelector('#layoutReviewActive');await panel();await screen(PANEL,'resaltado '+code);await screen('#gReview','resaltado en el plano '+code);assert.doesNotMatch(await p.locator('#layoutReviewActive').textContent(),/obj_|opn_/,'sin identificadores internos');}
 // Editar cada elemento desde el panel.
 for(const [kind,list]of [['wall','walls'],['opening','openings'],['room','rooms']]){await tool('traceEdit');const q=await p.evaluate(([k,l])=>{const e=FloorPlanApp.project[l][0],mid=w=>({x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2});
   let w;if(k==='wall')w=mid(e);else if(k==='room')w={x:e.polygon.reduce((n,v)=>n+v.x,0)/e.polygon.length,y:e.polygon.reduce((n,v)=>n+v.y,0)/e.polygon.length};else{const m=FloorPlanApp.project.walls.find(x=>x.id===e.wallId),L=Math.hypot(m.end.x-m.start.x,m.end.y-m.start.y),f=(e.offsetMm+e.widthMm/2)/L;w={x:m.start.x+(m.end.x-m.start.x)*f,y:m.start.y+(m.end.y-m.start.y)*f};}
   const s=new DOMPoint(w.x,w.y).matrixTransform(document.querySelector('#plan').getScreenCTM());return {x:s.x,y:s.y};},[kind,list]);await (size.width<1000?p.touchscreen.tap(q.x,q.y):p.mouse.click(q.x,q.y));await p.waitForTimeout(300);await screen('#panel','editar '+kind);}
 // Proyecto nuevo desde una imagen: primero un archivo que no vale.
 await panel();const input=p.locator('#traceImageFile');
 await p.locator('#traceNew').click();await input.setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not an image')});await p.waitForFunction(()=>avisos.some(x=>/PNG/.test(x)));
 await input.setInputFiles(PNG);await p.waitForFunction(()=>FloorPlanApp.project.sourceImages?.length===1&&document.querySelector('#gSource image'));
 english(await p.evaluate(()=>[FloorPlanApp.project.name]),'nombre del proyecto nuevo');await panel();await screen(PANEL,'imagen sin calibrar');
 await p.locator('#traceConfirm').click();await status('confirmar sin calibrar');
 // Calibrar: diálogo, valor que no vale, segunda cota que no concuerda y que sí.
 await tool('traceCalibrate');await status('calibrar');await tap({x:50,y:50});await tap({x:450,y:58});await p.waitForSelector('#traceDistance[open]');await screen('#traceDistance','diálogo de distancia');
 await p.fill('#traceKnown','0');await p.locator('#traceDistanceSave').click();await p.waitForFunction(()=>document.querySelector('#traceDistanceError').textContent);await screen('#traceDistance','distancia 0');
 await p.fill('#traceKnown','4000');await p.locator('#traceDistanceSave').click();await status('calibrada');await panel();await p.waitForSelector('#traceTilt');await screen(PANEL,'calibrada y torcida');
 if(process.env.CAPTURAS)await p.screenshot({path:path.join(process.env.CAPTURAS,`plano-calibrado-${size.width}.png`)});
 await p.locator('#traceStraighten').click();await status('enderezada');
 await dimension('traceVerify',{x:50,y:250},{x:450,y:250},3000);await status('segunda cota');await panel();await screen(PANEL,'segunda cota que no concuerda');
 await p.locator('#traceConfirm').click();await status('confirmar sin concordar');assert.match(await said(p),/does not agree/);
 await dimension('traceVerify',{x:50,y:250},{x:450,y:250},4000);await panel();await p.locator('#traceConfirm').click();assert.equal(await p.evaluate(()=>FloorPlanApp.project.scale.confidence),'real');await status('confirmada');
 // Sugerencias experimentales y corrección de una.
 await panel();await screen(PANEL,'confirmada');
 await p.locator('#detectPlan').click();await p.waitForFunction(()=>FloorPlanApp.project.walls.length>0);await status('plano detectado');await panel();await screen(PANEL,'plano detectado');
 await p.locator('#undo').click();assert.equal(await p.evaluate(()=>FloorPlanApp.project.walls.length),0);
 await panel();await p.locator('#assistAnalyze').click();await p.waitForSelector('#assistCandidates button');await status('sugerencias');await panel();await screen(PANEL,'con sugerencias');
 await p.locator('#assistRawExport').click();await p.waitForSelector('#rawExportDialog[open]');await screen('#rawExportDialog','exportar sugerencias');await p.locator('#rawExportCancel').click();
 await p.locator('[id^=assistCorrect-]').first().click();await p.waitForSelector('#assistCorrection[open]');await screen('#assistCorrection','corregir sugerencia');await p.locator('#assistCorrectionCancel').click();
 await p.locator('[id^=assistReject-]').first().click();await status('rechazada');await panel();await screen(PANEL,'tras rechazar una');await p.locator('#assistCancel').click();await status('descartadas');
 // Calcar: muros, hueco, estancia y deshacer.
 const corners=[{x:40,y:40},{x:440,y:40},{x:440,y:280},{x:40,y:280}];
 for(let i=0;i<4;i++){await tool('traceWall');await status('muro');await tap(corners[i]);await tap(corners[(i+1)%4]);}assert.equal(await p.evaluate(()=>FloorPlanApp.project.walls.length),4);
 await tool('traceDoor');await status('puerta');await tap({x:240,y:40});await tool('traceWindow');await status('ventana');await tap({x:440,y:160});assert.equal(await p.evaluate(()=>FloorPlanApp.project.openings.length),2);
 await tool('traceDoor');await tap({x:240,y:40});await status('puerta encima de otra');
 await tool('traceRoom');await status('estancia');for(const q of corners)await tap(q);await panel();await p.locator('#traceCloseRoom').click();assert.equal(await p.evaluate(()=>FloorPlanApp.project.rooms.length),1);english(await p.evaluate(()=>[FloorPlanApp.project.rooms[0].name]),'nombre de la estancia nueva');
 await panel();await screen(PANEL,'calcado con avisos');assert.match(await p.locator('#traceWarnings').textContent(),/W1/);
 if(process.env.CAPTURAS)await p.screenshot({path:path.join(process.env.CAPTURAS,`plano-calcado-${size.width}.png`)});
 // Paquete ZIP: descargar, y dos que no valen.
 const [zip]=await Promise.all([p.waitForEvent('download'),p.locator('#traceExport').click()]);assert.ok(fs.statSync(await zip.path()).size>1000);await status('ZIP descargado');
 const seen=await p.evaluate(()=>avisos.length);await p.locator('#traceZipFile').setInputFiles({name:'a.zip',mimeType:'application/zip',buffer:Buffer.from('no')});await p.waitForFunction(n=>avisos.length>n,seen);
 await p.locator('#traceZipFile').setInputFiles(await zip.path());await p.waitForFunction(()=>FloorPlanApp.project.rooms.length===1);await status('ZIP importado');
 await panel();await p.locator('#traceRemoveImage').click();await p.waitForFunction(()=>!FloorPlanApp.project.sourceImages?.length);
 assert.ok(asked.length,'pide confirmación');english(asked,'preguntas');english(await p.evaluate(()=>avisos),'avisos');
 if(size.width<1000){await panel();assert.ok(await p.evaluate(()=>{const e=document.querySelector('#tracePanel');return e.scrollWidth-e.clientWidth;})<=1,'no se desborda');}
 assert.deepEqual(errors,[]);
});

for(const size of [{width:1440,height:900},{width:390,height:844}])test(`comparar distribuciones y unir escaneos en inglés · ${size.width}`,{timeout:120000},async t=>{
 const {p,errors,screen,english}=await K.open(t,kit,{size});
 await p.evaluate(()=>document.querySelector('#projectCompare').click());await p.waitForSelector('#variantsDialog[open]');await screen('#variantsDialog','sin variantes');await p.locator('#variantsClose').click();
 await p.evaluate(()=>document.querySelector('#projectVariant').click());await p.waitForFunction(()=>avisos.some(x=>/Variant created/.test(x)));
 english(await p.evaluate(()=>[FloorPlanApp.project.name]),'nombre de la variante');
 await p.evaluate(()=>document.querySelector('#projectCompare').click());await p.waitForSelector('#variantsCards svg');await screen('#variantsDialog','con una variante');
 await p.fill('#variantsClearance','600');await p.locator('#variantsClearance').press('Tab');await screen('#variantsDialog','con holgura');
 if(process.env.CAPTURAS)await p.screenshot({path:path.join(process.env.CAPTURAS,`variantes-${size.width}.png`)});
 assert.equal(await p.locator('#variantsDialog #assistantAccess[data-inline]').count(),1,'el botón del asistente no tapa las fichas');
 await p.locator('#variantsClose').click();await screen('#roomPlanJoinDialog','unir escaneo');english(await p.evaluate(()=>avisos),'avisos');assert.deepEqual(errors,[]);
});

test('plano propio y variantes: en español no cambian y el idioma se cambia sin recargar',{timeout:120000},async t=>{
 const {p,errors,read,screen,panel}=await helpers(t,{lang:'es'});await panel();
 const es=(await read(PANEL)).join('\n');for(const s of ['Plano propio · trazado manual','Nuevo desde imagen','Segunda cota','Confirmar escala','Cerrar estancia','Revisión de distribución · solo lectura','Holgura mínima entre muebles (mm, opcional)','← Cerrar herramientas'])assert.ok(es.includes(s),s);
 const vs=(await read('#variantsDialog')).join('\n');assert.ok(vs.includes('Comparar distribuciones')&&vs.includes('Holgura mínima entre muebles (mm, opcional)'));
 const ds=(await read('#traceDistance')).join('\n');for(const s of ['Distancia conocida','Distancia real en milímetros','Medidas orientativas. La segunda cota usa un aviso provisional del 2 %.','Guardar cota','Cancelar'])assert.ok(ds.includes(s),s);
 assert.ok((await read('#roomPlanJoinDialog')).includes('Vista previa de la planta y del escaneo alineado'));
 await p.evaluate(()=>setLang('en'));await panel();for(const s of [PANEL,'#traceDistance','#variantsDialog','#roomPlanJoinDialog','#rawExportDialog','#assistCorrection'])if(await p.locator(s).count())await screen(s,s+' tras cambiar de idioma');
 await p.evaluate(()=>setLang('es'));await panel();assert.equal((await read(PANEL)).join('\n'),es);assert.deepEqual(errors,[]);
});
