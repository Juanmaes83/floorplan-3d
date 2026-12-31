'use strict';
// Bloque 1 · Con la interfaz en inglés, el recorrido de obra, el plan de obra, la barra de Evolución y los precios de
// referencia no dejan ninguna frase en español; en español siguen diciendo lo mismo. Se usan de verdad: crear, equivocarse,
// revisar, exportar, aplicar un precio y borrar.
const test=require('node:test'),assert=require('node:assert/strict'),K=require('./ingles-kit.cjs');
let kit;test.before(async()=>{kit=await K.start();});test.after(()=>kit?.stop());
const TARIFF=require('./fixtures/bc3/synthetic-tariff.cjs').text;
// La misma tarifa con textos en inglés: lo que venga del archivo no puede confundirse con un rótulo de RUBIK.
const BC3={name:'studio.bc3',mimeType:'application/octet-stream',buffer:Buffer.from(TARIFF.replace('ESTUDIO DE PRUEBA','TEST STUDIO').replace('Generador de prueba','Test').replace('Precios\\Zona A\\Zona B','Prices\\Zone A\\Zone B').replace('Tarifa de prueba','Test list').replace('Acabados','Finishes').replace('Pavimento de tarima de roble','Oak flooring').replace('Pintura plástica lisa en paredes','Smooth wall paint').replace('Puerta de paso lisa lacada','Lacquered flush door').replace('Rodapié de madera lacado','Lacquered skirting').replace('Mortero de prueba','Test mortar'),'latin1')};
const over=p=>p.evaluate(()=>{const d=document.querySelector('dialog[open]');return d.scrollWidth-d.clientWidth;});

for(const size of [{width:1440,height:900},{width:390,height:844}])test(`plan de obra en inglés · ${size.width}`,{timeout:240000},async t=>{
 const {p,errors,asked,read,screen,area,english}=await K.open(t,kit,{size});
 await area('budget');await p.waitForSelector('#obraJourney');await screen('#professionalWorkspace','Presupuestar sin plan');
 assert.match(await p.locator('#constructionPlanCard').innerText(),/No construction plan/);
 await p.locator('[data-route="construction-plan"]').click();await p.waitForSelector('#planDialog[open]');await screen('#planDialog','plan vacío');
 await p.setInputFiles('#planImport',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{}')});await p.waitForFunction(()=>document.querySelector('#planError').textContent);await screen('#planDialog','archivo que no es un plan');
 await p.locator('#planCreate').click();await screen('#planDialog','plan creado');
 const keys=await p.evaluate(async()=>{const s=await FloorPlanConstructionContext.snapshot(),e=FloorPlanConstructionProject.inventory(s.doc).elements;return ['wall','floor','door'].map(k=>e.find(x=>x.type===k&&FloorPlanConstructionContext.rolesFor(x).length)?.key).filter(Boolean);});assert.ok(keys.length>=2);
 const add=async({title,start,end,dep,els=[],ill,alloc})=>{await p.locator('#planAddTask').click();await p.fill('#taskTitle',title);await p.fill('#taskStart',start);await p.fill('#taskEnd',end);
  if(dep){await p.locator('#taskAddDep').click();const r=p.locator('#taskForm [data-dep]').last();await r.locator('select').first().selectOption({index:1});await r.locator('input').fill(String(dep));}
  for(const k of els)await p.locator(`#taskElements input[data-element="${k}"]`).check();if(ill)await p.locator('#taskElements input[data-element^="illustrative/"]').first().check();
  if(alloc){await p.locator('#taskAddItem').click();const r=p.locator('#taskForm [data-alloc]').last();await r.locator('select').selectOption({index:1});await r.locator('input').fill(String(alloc));}};
 const save=async()=>{await p.locator('#taskSave').click();if(await p.locator('#taskForm').count())assert.fail(await p.locator('#taskError').textContent());};
 await add({title:'Setting out',start:'2026-03-02',end:'2026-03-04'});await screen('#planDialog','formulario de tarea');
 for(const [id,v,rx] of [['#taskEnd','2026-02-01',/earlier than the start/],['#taskTitle','',/title and the code/]]){const old=await p.inputValue(id);await p.fill(id,v);await p.locator('#taskSave').click();assert.match(await p.locator('#taskError').textContent(),rx);await p.fill(id,old);}
 await save();
 await add({title:'Walls',start:'2026-03-03',end:'2026-03-10',dep:2,els:keys,ill:true,alloc:60});await p.locator('#taskSave').click();
 const broken=await p.locator('#taskError').textContent();assert.match(broken,/^«Walls» does not meet its dependency on «Setting out» \(Finish → start, lag \+2 days\): it is 4 days short/);english([broken],'dependencia incumplida');
 await p.fill('#taskStart','2026-03-07');await save();
 await p.locator('#planAddMilestone').click();await p.fill('#taskTitle','Handover');await p.fill('#taskStart','2026-03-25');await save();await screen('#planDialog','tareas');
 assert.match(await p.locator('#planTasks').innerText(),/After: 1 \(Finish → start, \+2 d\)/);
 await p.locator('[data-remove]').first().click();assert.match(await p.locator('#planError').textContent(),/depends on this task/);
 for(const k of ['items','elements','checks']){await p.locator('#planTab-'+k).click();await screen('#planDialog','pestaña '+k);}
 await p.locator('#planTab-items').click();await p.locator('[data-assign]').first().click();await screen('#planDialog','asignar partida');
 await p.locator('#planClose').click();await screen('#planDialog','cerrar sin guardar');await p.locator('#planSaveClose').click();await p.waitForFunction(()=>!document.querySelector('#planDialog').open);
 await p.evaluate(()=>FloorPlanConstructionPlanUI.open());await p.locator('#planReview').click();await screen('#planDialog','declarar la revisión');await p.fill('#planReviewer','A. Smith');await p.locator('#planReviewConfirm').click();await p.waitForFunction(()=>/marked as reviewed/.test(document.querySelector('#planStatus').textContent));
 const [xml]=await Promise.all([p.waitForEvent('download'),p.locator('#planExportMspdi').click()]);assert.match(xml.suggestedFilename(),/^construction-plan-test-house\.mspdi\.xml$/);
 await p.waitForSelector('#planMspdiReport');await screen('#planDialog','informe de exportación');assert.ok(await p.locator('#planMspdiReport .cx-report-lost li').count()>0,'lo que no viaja sigue aparte');
 english(require('node:fs').readFileSync(await xml.path(),'utf8').match(/>[^<]{3,}</g).map(x=>x.slice(1,-1)).filter(x=>!/^Plan de obra · RUBIK$|Origin: Plan de obra · RUBIK/.test(x)),'archivo para MS Project');
 await p.locator('#planDuplicate').click();await p.waitForFunction(()=>/Copy saved/.test(document.querySelector('#planStatus').textContent));await p.locator('#planRemove').click();await screen('#planDialog','borrar un plan');if(size.width<1000)assert.equal(await over(p),0,'el diálogo no se desborda');
 await p.locator('#planRemoveConfirm').click();await p.waitForFunction(()=>/deleted/.test(document.querySelector('#planStatus').textContent));await p.locator('#planClose').click();
 // Vínculo roto: el plan guardado apunta a un muro que ya no está.
 await p.evaluate(k=>{const S='rubik-construction-v1',s=FloorPlanApp.storage;s.setItem(S,s.getItem(S).split('"'+k+'"').join('"'+k+'-gone"'));},keys[0]);
 await p.evaluate(()=>FloorPlanConstructionPlanUI.open({tab:'checks'}));await screen('#planDialog','vínculos rotos');assert.match(await p.locator('#planDialog').innerText(),/1 link points to elements that no longer exist/);
 await p.locator('#planFixLinks').click();await screen('#planDialog','vínculos corregidos');await p.locator('#planSave').click();await p.waitForFunction(()=>/Plan saved/.test(document.querySelector('#planStatus').textContent));await p.locator('#planClose').click();
 for(const k of ['budget','deliver']){await area(k);await p.waitForSelector('#obraJourney');await screen('#professionalWorkspace',k+' con plan');}
 // La barra que RUBIK pone sobre Evolución (la página de dentro es otra pantalla).
 await p.evaluate(()=>FloorPlanConstructionUI.openEvolution());const bar=(await read('.cx-evolution-bar')).filter((x,i,a)=>a.indexOf(x)===i);const pill=(await p.locator('#evolutionStatus').innerText()).trim();english(bar.filter(x=>x!==pill),'barra de Evolución');
 english(await p.evaluate(()=>avisos).then(a=>['-',...a]),'avisos');english(['-',...asked],'preguntas');assert.deepEqual(errors,[]);
});

for(const size of [{width:1440,height:900},{width:390,height:844}])test(`precios de referencia en inglés · ${size.width}`,{timeout:180000},async t=>{
 const {p,errors,screen,area}=await K.open(t,kit,{size});const data=['PUERTA-LISA','PAV-ROBLE'];
 await area('budget');await p.locator('[data-route="reference-prices"]').click();await p.waitForSelector('#pricesDialog[open]');await screen('#pricesDialog','sin fuentes',data);
 await p.locator('#pricesSearch button[type=submit]').click();await screen('#pricesDialog','buscar sin fuente',data);
 await p.setInputFiles('#pricesBcca',{name:'bad.bc3',mimeType:'application/octet-stream',buffer:Buffer.from('nothing')});await p.waitForFunction(()=>document.querySelector('#pricesError').textContent);await screen('#pricesDialog','archivo ilegible',data);
 await p.setInputFiles('#pricesTariff',BC3);await p.waitForSelector('#pricesSources [data-col]');await screen('#pricesDialog','falta la columna',data);await p.locator('#pricesSources [data-col]').selectOption('0');
 await p.fill('#pricesQuery','door');await p.locator('#pricesSearch button[type=submit]').click();await p.waitForSelector('#pricesHiddenUnits');await screen('#pricesDialog','otra unidad',data);
 await p.locator('#pricesShowUnits').click();await p.locator('[data-quote="PUERTA-LISA"]').click();await p.locator('[data-detail="0"]').click();await screen('#pricesDialog','unidad incompatible',data);await p.locator('#pricesAsPrice').click();await screen('#pricesDialog','no se puede aplicar',data);
 await p.fill('#pricesQuery','oak');await p.locator('#pricesSearch button[type=submit]').click();await p.locator('[data-quote="PAV-ROBLE"]').click();await p.locator('[data-option="1"] [data-detail]').click();await screen('#pricesDialog','procedencia',data);
 await p.locator('#pricesAsPrice').click();await p.waitForSelector('#pricesBreakdown');await screen('#pricesDialog','vista previa',data);await p.locator('#pricesCancel').click();await screen('#pricesDialog','cancelado',data);
 await p.locator('#pricesAsPrice').click();await p.locator('#pricesConfirm').click();await p.waitForSelector('#pricesSaved');await p.waitForFunction(()=>/\(1\)/.test(document.querySelector('#pricesHistory summary').textContent));await p.locator('#pricesHistory summary').click();
 await screen('#pricesDialog','aplicado',data);assert.match(await p.locator('#pricesHistory').innerText(),/Price applied/);
 // El historial guarda su etiqueta de siempre: solo cambia cómo se enseña.
 assert.match(await p.evaluate(()=>FloorPlanApp.storage.getItem('rubik-construction-v1')),/Precio aplicado/);if(size.width<1000)assert.equal(await over(p),0,'el diálogo no se desborda');assert.deepEqual(errors,[]);
});

test('edificio de dos plantas en inglés',{timeout:120000},async t=>{
 const lib=K.library();lib.activeId='ent_en-b';const {p,errors,screen,area}=await K.open(t,kit,{lib});
 await area('budget');await p.waitForSelector('#obraJourney');await screen('#professionalWorkspace','Presupuestar');await p.locator('[data-route="construction-plan"]').click();await p.locator('#planCreate').click();await p.locator('#planAddTask').click();await screen('#planDialog','tarea de edificio');
 await p.locator('#planTab-items').click();await screen('#planDialog','presupuestos por planta');assert.deepEqual(errors,[]);
});

test('en español las mismas pantallas no cambian y el idioma se cambia sin recargar',{timeout:120000},async t=>{
 const {p,errors,screen,read,area}=await K.open(t,kit,{lang:'es'});
 await area('budget');await p.waitForSelector('#obraJourney');const all=(await read('#professionalWorkspace')).join('\n');
 for(const x of ['Recorrido de obra','Pon precio a las partidas',' · siguiente paso','Crea el plan de obra','Sin plan de obra','Precios de referencia','Buscar precios de referencia'])assert.ok(all.includes(x),x);
 await p.locator('[data-route="construction-plan"]').click();await p.locator('#planCreate').click();await p.locator('#planAddTask').click();const f=(await read('#planDialog')).join('\n');
 for(const x of ['Plan de obra','Plan creado. Añade sus tareas y guárdalo.','Código (WBS)','Vallado de obra · se dibuja como ilustración mientras dura la tarea','Guardar tarea','Cambios sin guardar'])assert.ok(f.includes(x),x);
 await p.evaluate(()=>{FloorPlanConstructionPlanUI.close(true);setLang('en');});await area('budget');await p.evaluate(()=>FloorPlanConstructionPlanUI.open());await screen('#planDialog','tras cambiar de idioma');await screen('#obraJourney,#constructionPlanCard,#referencePricesCard','tarjetas tras cambiar de idioma');assert.deepEqual(errors,[]);
});
