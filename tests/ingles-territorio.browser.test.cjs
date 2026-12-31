'use strict';
// Bloque 4 · Territorio en inglés: parcela, ortofoto, terreno, colocación del edificio y capas de contexto. En español no cambia nada.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),K=require('./ingles-kit.cjs'),F=require('./fixtures/territorial-integration.cjs');
let kit;test.before(async()=>{kit=await K.start();});test.after(()=>kit?.stop());
// Nombres oficiales: no se traducen.
const OFICIAL=['© Instituto Geográfico Nacional','PNOA Máxima Actualidad','Sistema Cartográfico Nacional','Dirección General del Catastro'];
const D='#territoryDialog',said=p=>p.locator('#territoryPlacementStatus').textContent();
async function enter(t,opts,{north=true,parcel=true,placed=false}={}){
 const k=await K.open(t,kit,opts),{p}=k,f=F.build();
 await p.evaluate(({building,north,parcel,placed})=>{const l=FloorPlanBuilding.exportLevel(building,building.levels[0].id).project;l.name='Test plot';l.rooms.forEach((r,i)=>r.name='Room '+(i+1));l.objects.forEach((o,i)=>o.name='Item '+(i+1));(l.materials||[]).forEach((m,i)=>m.name='Finish '+(i+1));l.schemaVersion='1.12.0';
  if(placed)l.site.buildingPlacement={horizontal:{modelAnchorMm:{x:2000,y:1200},parcelLocalAnchorMm:{x:4200,y:9100},source:{type:'user-entered'}},vertical:{modelZeroElevationM:100,verticalReference:'orthometric',source:{type:'user-entered'}}};if(!north)delete l.site.northOffsetDeg;if(!parcel)delete l.site;FloorPlanApp.importProject(l);},{building:f.building,north,parcel,placed});
 const load=()=>p.evaluate(grid=>{const s=FloorPlanBuildingUI.site||FloorPlanApp.project.site;FloorPlanTerritorySession.sync(FloorPlanApp.entryId,s);FloorPlanTerritorySession.set('terrain',s.terrain,{grid});},f.grid);
 const open=()=>p.evaluate(()=>document.querySelector('#territoryOpen').click()).then(()=>p.waitForSelector(D+'[open]')),close=()=>p.locator('#territoryClose').click();
 return {...k,screen:(sel,where)=>k.screen(sel,where,OFICIAL),load,open,close};
}

for(const size of [{width:1440,height:900},{width:390,height:844}])test(`territorio en inglés · ${size.width}`,{timeout:180000},async t=>{
 for(const st of [{parcel:false},{north:false}]){const {screen,open,errors,c}=await enter(t,{size},st);await open();await screen(D,JSON.stringify(st));assert.deepEqual(errors,[]);await c.close();}
 const {p,screen,english,open,close,load,errors}=await enter(t,{size});
 await open();await screen(D,'sin colocar');assert.match(await said(p),/Not placed/);
 await p.locator('#territoryPlacementPreview svg').scrollIntoViewIfNeeded();const box=await p.locator('#territoryPlacementPreview svg').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;await (size.width<1000?p.touchscreen.tap(x,y):p.mouse.click(x,y));
 assert.match(await said(p),/Preview not saved/);await screen(D,'ancla sin guardar');
 await load();await close();await open();await p.locator('#territoryPlacementPreview svg').scrollIntoViewIfNeeded();await (size.width<1000?p.touchscreen.tap(x,y):p.mouse.click(x,y));
 if(await p.locator('#territoryPlacementAlign').isEnabled()){await p.locator('#territoryPlacementAlign').click();await screen(D,'cota desde el terreno');}
 await p.fill('#territoryPlacementElevation','100');await p.locator('#territoryPlacementSave').click();assert.match(await said(p),/Contextual placement saved/);await screen(D,'guardada');
 await p.locator('#territoryPlacementSave').scrollIntoViewIfNeeded();if(process.env.CAPTURAS)await p.screenshot({path:path.join(process.env.CAPTURAS,`territorio-${size.width}.png`)});
 assert.ok(await p.evaluate(()=>{const b=document.querySelector('#territoryDialog .territory-body');return b.scrollWidth-b.clientWidth;})<=1,'no se desborda');
 await screen('#territoryLayers','capas');
 await p.locator('#territoryPlacementRemove').click();assert.match(await said(p),/Placement deleted/);await screen(D,'eliminada');english(await p.evaluate(()=>avisos.length?avisos:['ok']),'avisos');assert.deepEqual(errors,[]);
});

test('territorio: los enlaces del entorno salen la primera vez que se abre un proyecto guardado',{timeout:60000},async t=>{
 const {p,open,errors}=await enter(t,{lang:'es'});await p.waitForTimeout(1500);await open();await p.waitForSelector('#territorySurroundings a[data-context-link=map]');assert.equal(await p.locator('#territorySurroundings a[data-context-link]').count(),3);assert.deepEqual(errors,[]);
});

test('territorio: en español no cambia y el idioma se cambia sin recargar',{timeout:120000},async t=>{
 const {p,read,screen,open,close,errors}=await enter(t,{lang:'es'},{placed:true});await open();const whole=()=>p.waitForFunction(()=>/Comprobar Street View/.test(document.querySelector('#territorySurroundings').textContent));await whole();const es=(await read(D)).join('\n');
 for(const s of ['Colocación del edificio','Cota ortométrica del modelo 0 (m)','Alinear cota 0 al terreno en el anclaje','Guardar colocación','Eliminar colocación','Colocación horizontal y cota configuradas.','Parcela y huella del edificio; norte arriba'])assert.ok(es.includes(s),s);
 await close();await p.evaluate(()=>setLang('en'));await open();await screen(D,'tras cambiar de idioma');await close();await p.evaluate(()=>setLang('es'));await open();await whole();assert.equal((await read(D)).join('\n'),es);assert.deepEqual(errors,[]);
});
