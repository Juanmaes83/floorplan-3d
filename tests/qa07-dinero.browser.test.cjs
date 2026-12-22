'use strict';
// QA-07 · En la interfaz real: un presupuesto ilegible no se sobrescribe, el precio vuelve, CSV español y dossier sin «undefined».
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{start}=require('./ux07/kit.cjs');
const KEY='rubik-budget-v1';let kit;test.before(async()=>{kit=await start();});test.after(()=>kit.stop());
async function open(viewport={width:1440,height:900}){const c=await kit.browser.newContext({viewport,acceptDownloads:true}),p=await c.newPage();p.setDefaultTimeout(20000);await p.goto(kit.base);await p.click('html[data-editor-ready=true] #welcomeExample');await p.waitForTimeout(500);return {c,p};}
const raw=p=>p.evaluate(k=>FloorPlanApp.storage.getItem(k),KEY),put=(p,v)=>p.evaluate(([k,v])=>FloorPlanApp.storage.setItem(k,v),[KEY,v]);
for(const [name,make] of [['dañado',()=>'{"otro":{"items":['],['de una versión posterior',id=>JSON.stringify({otro:{a:1},[id]:{schemaVersion:'9.0.0',items:[]}})]])
 test('un presupuesto '+name+' se conserva byte a byte y se puede descargar',async()=>{const {c,p}=await open({width:390,height:844});
  const v=make(await p.evaluate(()=>FloorPlanApp.project.id));await put(p,v);await p.evaluate(()=>FloorPlanBudgetUI.open());
  assert.equal(await raw(p),v);assert.match(await p.locator('#budgetIdentityBlocked').innerText(),/No se puede leer/);
  assert.equal(await p.locator('#budgetDialog [data-field="price"]').first().isDisabled(),true);
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#budgetRawDownload')]);assert.equal(fs.readFileSync(await d.path(),'utf8'),v);await c.close();});
test('quitar y recuperar las ventanas conserva el precio; el CSV usa coma y el dossier no muestra «undefined»',async()=>{const {c,p}=await open();
 await p.evaluate(()=>FloorPlanBudgetUI.open());const field=()=>p.locator('#budgetDialog tr[data-item="opening:window"] [data-field="price"]');await field().fill('400.5');await field().press('Tab');await p.click('#budgetClose');
 await p.evaluate(()=>{window.__w=FloorPlanApp.project.openings.filter(o=>o.kind==='window');FloorPlanApp.project.openings=FloorPlanApp.project.openings.filter(o=>o.kind!=='window');FloorPlanBudgetUI.open();});
 assert.equal(await field().count(),0);assert.match(await p.locator('[data-kind=retired]').innerText(),/^1 precio guardado/);await p.click('#budgetClose');
 await p.evaluate(()=>{FloorPlanApp.project.openings.push(...window.__w);FloorPlanBudgetUI.open();});assert.equal(await field().inputValue(),'400.5');assert.equal(await p.locator('[data-kind=retired]').count(),0);
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#budgetCsv')]);assert.match(fs.readFileSync(await d.path(),'utf8'),/;400,5;/);await p.click('#budgetClose');
 await p.evaluate(()=>{const P=FloorPlanApp.project;P.extensions={...P.extensions,'x-rubik-wall-layers':{version:1,records:[{wallId:P.walls[0].id,thicknessMm:P.walls[0].thicknessMm,layers:[{name:'Ladrillo',mm:P.walls[0].thicknessMm,eurM3:200}]}]}};FloorPlanBudgetUI.open();});await p.click('#budgetClose');
 await p.evaluate(()=>FloorPlanEconomicDossierUI.open('client'));const t=await p.locator('#economicDossierPaper').innerText();assert.match(t,/m³/);assert.doesNotMatch(t,/undefined/);await c.close();});
