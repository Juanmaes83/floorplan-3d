'use strict';
// Con la interfaz en inglés, las plantas, la escalera, los conflictos y la importación no dejan ninguna frase en español.
// La casa lleva todos sus nombres en inglés: cualquier palabra española que aparezca la ha escrito RUBIK.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{start}=require('./ux07/kit.cjs');
const HOUSE=JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/mod-qa/casa-almendro/casa-almendro.json'),'utf8'));
const ESP=/[áéíóúñ¿¡]|(?<![a-z])(el|la|los|las|del?|en|con|sin|una?|por|para|que|muros?|puertas?|ventanas?|huecos?|estancias?|plantas?|escaleras?|cotas?|cancelar|cerrar|aplicar|guardar|eliminar|nombre|escala|revisar|activa|edificio|proyecto)(?![a-z])/i,Y=/(?<![a-zA-Z])y(?![a-zA-Z])/,CJK=/[\u2E80-\u9FFF\uF900-\uFAFF]/;
HOUSE.name='Almond House';HOUSE.levels.forEach((l,i)=>{l.name=['Ground','Upper'][i];l.project.name='Level '+i;
 l.project.rooms.forEach((r,k)=>r.name='Room '+k);l.project.objects.forEach((o,k)=>o.name='Item '+k);(l.project.materials||[]).forEach((m,k)=>m.name='Finish '+k);});
{const s=HOUSE.stairs[0],o=HOUSE.levels[0].project.objects[1];o.position={x:s.startMm.x,y:s.startMm.y+1500};} // Un mueble sobre la escalera: distribución pendiente.
const json={name:'house.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(HOUSE))};
let kit;test.before(async()=>{kit=await start();});test.after(()=>kit?.stop());

async function open(t,{width,height},lang){
 const mobile=width<1000,c=await kit.browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:lang==='es'?'es-ES':'en-GB'});t.after(()=>c.close());
 const p=await c.newPage();p.setDefaultTimeout(15000);const errors=[],asked=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{asked.push(d.message());d.accept();});
 await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');await p.evaluate(l=>{setLang(l);window.avisos=[];const w=$('#toast');new MutationObserver(()=>w.textContent&&avisos.push(w.textContent)).observe(w,{childList:true,characterData:true,subtree:true});},lang);
 // Texto, etiquetas accesibles, títulos y ayudas de los elementos pedidos.
 const read=sel=>p.evaluate(s=>[...document.querySelectorAll(s)].flatMap(r=>[r,...r.querySelectorAll('*')].flatMap(e=>[...[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data),...['aria-label','title','placeholder'].map(a=>e.getAttribute(a))])).map(x=>x?.trim()).filter(Boolean),sel);
 const english=(list,where)=>{assert.ok(list.length,where+': sin texto');assert.deepEqual([...new Set(list.filter(x=>ESP.test(x)||Y.test(x)||CJK.test(x)))],[],where);};
 return {p,errors,asked,read,english};
}
for(const size of [{width:1440,height:900},{width:390,height:844}])test(`en inglés no queda español en plantas, escalera, conflictos ni IFC · ${size.width}`,{timeout:300000},async t=>{
 const {p,errors,asked,read,english}=await open(t,size,'en');
 await p.setInputFiles('#uploadIn',json);await p.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2&&document.querySelector('#levelConflicts'),null,{timeout:60000});
 english(await read('#levelBar'),'barra de plantas');english(await read('#levelConflicts'),'aviso de conflictos');english(await read('#gStairs'),'rótulos de la escalera');english(await read('#gWalls,#gOpen'),'ayudas de muros y huecos');
 assert.match((await read('#levelConflicts')).join(' '),/1 conflict on 1 level: layout pending/);
 assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#presentationBtn'),'::after').content),'" · pending"');
 // Diálogo de plantas con su formulario de escalera, y cambio de planta.
 await p.evaluate(()=>FloorPlanBuildingUI.open());await p.locator('#levelsDialog[open]').waitFor();
 const levels=await read('#levelsDialog');english(levels,'diálogo de plantas');assert.ok(levels.includes('Building levels')&&levels.includes('Save stairs')&&levels.some(x=>/^Rise \d/.test(x)),'faltan textos del diálogo');
 assert.equal(await p.evaluate(()=>{const d=document.querySelector('#levelsDialog');return d.scrollWidth-d.clientWidth;}),0,'el diálogo no se desborda');
 await p.locator('#levelApply-1').click();await p.evaluate(()=>{document.querySelector('#levelsDialog').close();FloorPlanBuildingUI.selectLevel?.(FloorPlanBuildingUI.snapshot().levels[1].id);});
 await p.locator('#levelBar [data-level]').nth(1).click();await p.waitForFunction(()=>FloorPlanBuildingUI.context.order===1);await p.locator('#levelBar [data-level]').nth(0).click();await p.waitForFunction(()=>FloorPlanBuildingUI.context.order===0);
 // Conflictos, propuesta de sitio libre y salidas bloqueadas.
 assert.equal(await p.evaluate(()=>FloorPlanBuildingUI.gate(FloorPlanText('Lámina','Sheet'))),false);
 await p.waitForTimeout(100);await p.evaluate(()=>FloorPlanBuildingUI.openConflicts());await p.locator('#conflictsDialog[open] li').first().waitFor();english(await read('#conflictsDialog'),'diálogo de conflictos');
 await p.locator('#conflictsDialog button',{hasText:'Find free space'}).first().click();await p.locator('[role=region]',{hasText:'preview, not applied'}).waitFor();
 english(await p.locator('[role=region]',{hasText:'preview, not applied'}).evaluate(e=>[e.getAttribute('aria-label'),...e.innerText.split('\n')].filter(Boolean)),'propuesta');english(await read('#gStairs'),'propuesta en el plano');
 await p.locator('[role=region] button',{hasText:/^Apply$/}).click();await p.waitForFunction(()=>FloorPlanBuildingUI.status().state==='clear');
 // Un IFC con dos cotas: elección, pérdidas y resultado.
 const ifc=await p.evaluate(()=>{const b=FloorPlanBuildingUI.snapshot();return RubikIfcExport(b.levels,b.stairs);});
 await p.setInputFiles('#uploadIn',{name:'house.ifc',mimeType:'application/octet-stream',buffer:Buffer.from(ifc)});
 const pick=p.locator('dialog[open][aria-label="Choose IFC elevation"]');await pick.waitFor({timeout:60000});
 english((await pick.innerText()).split('\n').filter(Boolean),'elección de cota');
 await pick.getByRole('button',{name:'Import all elevations'}).click();await p.waitForFunction(()=>avisos.some(x=>/^IFC imported: 2 levels/.test(x)),null,{timeout:60000});
 assert.match(await p.evaluate(()=>avisos.find(x=>/^IFC imported/.test(x))),/Not imported: 1 slab, 1 stair\. Keep the original IFC\. Review the result\.$/);assert.deepEqual(asked.filter(x=>ESP.test(x)),[]);
 // Un archivo que no se puede abrir también lo explica en inglés.
 await p.setInputFiles('#uploadIn',{name:'plan.dwg',mimeType:'application/octet-stream',buffer:Buffer.from('AC1032'+'\0'.repeat(200))});await p.waitForFunction(()=>avisos.some(x=>/DWG \(AutoCAD.*closed format/.test(x)),null,{timeout:20000});
 english(await p.evaluate(()=>avisos),'avisos');assert.deepEqual(errors,[]);
});
test('en inglés no queda español al unir un escaneo RoomPlan',{timeout:120000},async t=>{
 const {p,errors,read,english}=await open(t,{width:1440,height:900},'en'),scan=path.join(__dirname,'fixtures/intake/roomplan-capturedroom.json');
 await p.setInputFiles('#uploadIn',scan);await p.waitForFunction(()=>avisos.some(x=>/^RoomPlan scan imported: 4 walls/.test(x)),null,{timeout:60000});
 const chooser=p.waitForEvent('filechooser');await p.evaluate(()=>document.querySelector('#joinRoomPlan').click());await (await chooser).setFiles(scan);
 await p.locator('#roomPlanJoinDialog[open]').waitFor();await p.waitForFunction(()=>!/Reading/.test(document.querySelector('#roomPlanJoinState').textContent));await p.waitForTimeout(800);
 // «Estancia N» es el nombre guardado en el proyecto al importar: dato, no rótulo.
 english((await read('#roomPlanJoinDialog')).filter(x=>!x.includes('.json')).map(x=>x.replace(/Estancia \d+/g,'·')),'unir escaneo');english(await p.evaluate(()=>avisos),'avisos');assert.deepEqual(errors,[]);
});
test('en español las mismas pantallas no cambian',{timeout:120000},async t=>{
 const {p,errors,read}=await open(t,{width:1440,height:900},'es');
 await p.setInputFiles('#uploadIn',json);await p.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2&&document.querySelector('#levelConflicts'),null,{timeout:60000});
 assert.match((await read('#levelConflicts')).join(' '),/1 conflicto en 1 planta: distribución pendiente/);await p.evaluate(()=>FloorPlanBuildingUI.open());
 const levels=await read('#levelsDialog');for(const x of ['Plantas del edificio','Elevación del suelo (mm)','Guardar escalera','Cerrar'])assert.ok(levels.includes(x),x);
 assert.ok(await p.evaluate(()=>avisos.some(x=>/^Edificio «Almond House» importado con 2 planta\(s\)/.test(x))));assert.deepEqual(errors,[]);
});
