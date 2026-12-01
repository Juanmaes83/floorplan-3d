'use strict';
/* C-03 · composición de §5.3 (Presupuestar y Analizar) con BC3 (C-02). Recorrido de persona en el proyecto de ejemplo:
   1. aplica ROBLE (Zona B) desde un BC3;
   2. plan vacío: «Falta Plan de obra»;
   3. crea el plan y lo guarda sin tareas: «Borrador · 0 tareas» → «Añadir primera tarea»;
   4. añade una tarea: «1 tarea … borrador»;
   5. lo marca como revisado: «revisado (declarado)» y «Listo»;
   6. abre y cierra «Ver cantidades»;
   7. pasa a Analizar y vuelve a Presupuestar;
   8. recarga normal, sin guardar a mano.
   El precio BC3 guardado (42,75 €/m², 1.461,66 € sin IVA, Zona B, «sin revisar», su entrada de historial) se conserva en
   cada paso y tras recargar, igual que el estado del plan. Modo Preview/Production (sin sesión) y modo de sesión. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs'),BC3=require('./fixtures/bc3/rubik-qa-sintetico.cjs');
const shots=process.env.C03_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const D='#pricesDialog ',CJK=/[㐀-鿿]/;
const ready=page=>page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
async function closeWelcome(page){if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');}
const area=async(page,k)=>{await page.evaluate(k=>FloorPlanProfessionalUI.open(k),k);await page.waitForTimeout(900);};
const heroRows=page=>page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .pres-listo li')].map(li=>li.innerText.replace(/\s+/g,' ').trim()));
const planState=page=>page.evaluate(()=>document.querySelector('#constructionPlanCard .professional-state')?.textContent||'');
const closeDialogs=async page=>{for(let i=0;i<3&&await page.evaluate(()=>!!document.querySelector('dialog[open]'));i++){await page.keyboard.press('Escape');await page.waitForTimeout(150);}};
// El precio BC3 tal como queda guardado: partida, importe, fuente, estado e historial del proyecto abierto.
const price=page=>page.evaluate(async()=>{
  const b=FloorPlanBudgetUI.current().budget,it=b.items.find(i=>/Parqué de roble/.test(i.description));
  const snap=await FloorPlanConstructionContext.snapshot(),hist=(snap.record?.priceHistory?.[FloorPlanApp.project.id]||[]).map(h=>`${h.label} · ${h.description} · ${h.after?.unitPrice}`);
  return {unitPrice:it.unitPrice,subtotalNet:FloorPlanBudget.calculateItem(it,b.taxRatePercent).subtotalNet,region:it.priceReference?.source?.region||null,review:it.review.status,history:hist};});
const EXPECTED={unitPrice:42.75,subtotalNet:1461.66,region:'Zona B',review:'unreviewed',history:['Precio aplicado · Pavimento Parqué de roble · 42.75']};

for(const authority of [false,true])
test(`C-03 · §5.3 con BC3 (${authority?'con sesión':'sin sesión: Preview/Production'}): plan vacío → borrador → revisado, cantidades y navegación conservan el precio BC3 guardado`,{timeout:300000},async()=>{
  const env=await K.start({authority}),tag=authority?'sesion':'produccion';
  const ctx=await env.browser.newContext({viewport:{width:1440,height:900}});const page=await ctx.newPage();const w=K.watch(page,env.base);
  try{
    await page.goto(env.base);await ready(page);await closeWelcome(page);
    // 1 · BC3: ROBLE de Zona B como precio de «Pavimento Parqué de roble».
    await page.evaluate(()=>FloorPlanProfessionalUI.open('budget'));await (await accion(page,'[data-route="reference-prices"]')).click();await page.waitForSelector('#pricesDialog[open]');
    await page.locator(D+'#pricesItems [data-item]').filter({hasText:/Parqué de roble/}).first().click();
    await page.setInputFiles('#pricesBc3',{name:'rubik-qa-sintetico.bc3',mimeType:'application/octet-stream',buffer:Buffer.from(BC3.text,'latin1')});
    await page.waitForFunction(()=>/Catálogo leído/.test(document.getElementById('pricesStatus').textContent));
    await page.locator(D+'#pricesSources [data-col]').selectOption({label:'Zona B'});
    await page.fill('#pricesQuery','ROBLE');await page.locator('#pricesSearch button[type=submit]').click();await page.waitForSelector(D+'[data-quote="ROBLE"]');
    await page.locator(D+'[data-quote="ROBLE"]').click();await page.waitForSelector(D+'#pricesOptions [data-detail]');
    const iR=await page.evaluate(()=>FloorPlanReferencePricesUI.state.quotes.findIndex(q=>q.code==='ROBLE'));
    await page.locator(D+`[data-detail="${iR}"]`).click();await page.locator('#pricesAsPrice').click();await page.waitForSelector('#pricesConfirm');
    await page.locator('#pricesConfirm').click();await page.waitForSelector('#pricesSaved');await closeDialogs(page);
    assert.deepEqual(await price(page),EXPECTED,'precio BC3 aplicado');
    // 2 · Plan vacío.
    await area(page,'budget');
    assert.ok((await heroRows(page)).includes('Falta Plan de obra'),'plan vacío: «Falta»');
    // 3 · Plan creado y guardado sin tareas: borrador · 0 tareas, nunca «Listo».
    await (await accion(page,'#professionalWorkspace [data-route="construction-plan"]')).click();await page.locator('#planCreate').click();
    await page.locator('#planSave').click();await page.waitForFunction(()=>document.getElementById('planSave')?.disabled===true);
    await page.locator('#planClose').click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
    await page.waitForFunction(()=>/Borrador · 0 tareas/.test(document.querySelector('#constructionPlanCard .professional-state')?.textContent||''),null,{timeout:8000});
    assert.equal(await page.locator('#constructionPlanCard [data-route="construction-plan"]').innerText(),'Añadir primera tarea');
    assert.ok((await heroRows(page)).includes('Falta Plan de obra (borrador · 0 tareas)'));
    assert.deepEqual(await price(page),EXPECTED,'precio intacto tras crear el plan');
    // 4 · Una tarea: borrador.
    await page.locator('#constructionPlanCard [data-route="construction-plan"]').click();await page.waitForSelector('#planAddTask');
    await page.locator('#planAddTask').click();await page.fill('#taskTitle','Colocación de parqué');await page.fill('#taskStart','2026-12-01');await page.fill('#taskEnd','2026-12-03');await page.locator('#taskSave').click();await page.waitForSelector('#taskForm',{state:'detached'});
    if(await page.locator('#planSave').isEnabled())await page.locator('#planSave').click();await page.waitForFunction(()=>document.getElementById('planSave')?.disabled===true);
    await page.locator('#planClose').click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
    await page.waitForFunction(()=>/1 tarea/.test(document.querySelector('#constructionPlanCard .professional-state')?.textContent||''),null,{timeout:8000});
    assert.match(await planState(page),/^1 tarea( · .*)? · borrador$/);assert.ok((await heroRows(page)).some(r=>/^Borrador Plan de obra/.test(r)));
    // 5 · Revisado: completado.
    await page.locator('#constructionPlanCard [data-route="construction-plan"]').click();await page.waitForSelector('#planReview');
    await page.locator('#planReview').click();await page.fill('#planReviewer','Persona de prueba');await page.locator('#planReviewConfirm').click();
    if(await page.locator('#planSave').isEnabled())await page.locator('#planSave').click();await page.waitForFunction(()=>document.getElementById('planSave')?.disabled===true);
    await page.locator('#planClose').click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
    await page.waitForFunction(()=>/revisado \(declarado\)/.test(document.querySelector('#constructionPlanCard .professional-state')?.textContent||''),null,{timeout:8000});
    assert.ok((await heroRows(page)).some(r=>/^Listo Plan de obra/.test(r)),'revisado: «Listo»');
    assert.deepEqual(await price(page),EXPECTED,'precio intacto tras revisar el plan');
    if(shots)await page.screenshot({path:path.join(shots,`c03-${tag}-1-presupuestar-revisado.png`)});
    // 6 · Cantidades: se abren con su plano y se cierran sin cambiar nada.
    assert.equal(await page.locator('#professionalWorkspace .professional-card[data-module="quantities"] .pres-thumb[data-thumb="plan"]').count(),1,'plano en «Cantidades del proyecto»');
    await (await accion(page,'#professionalWorkspace [data-route="quantities"]')).click();await page.waitForFunction(()=>!!document.querySelector('dialog[open]'));
    if(shots)await page.screenshot({path:path.join(shots,`c03-${tag}-2-cantidades.png`)});
    await closeDialogs(page);assert.deepEqual(await price(page),EXPECTED,'precio intacto tras ver cantidades');
    // 7 · Navegación: Analizar y vuelta a Presupuestar.
    await area(page,'analyze');assert.equal(await page.locator('#professionalWorkspace .pres-thumb[data-thumb="axo"]').count(),1,'Analizar con su esquema exterior');
    if(shots)await page.screenshot({path:path.join(shots,`c03-${tag}-3-analizar.png`)});
    await area(page,'budget');assert.match(await planState(page),/revisado \(declarado\)/,'el plan sigue revisado al volver');
    assert.deepEqual(await price(page),EXPECTED,'precio intacto tras navegar');
    // 8 · Recarga normal: precio BC3, historial y estado del plan se conservan.
    await page.waitForTimeout(1000);await page.reload();await ready(page);await closeWelcome(page);
    assert.deepEqual(await price(page),EXPECTED,'precio BC3 guardado tras recargar');
    await area(page,'budget');assert.match(await planState(page),/revisado \(declarado\)/,'plan revisado tras recargar');assert.ok((await heroRows(page)).some(r=>/^Listo Plan de obra/.test(r)));
    if(shots)await page.screenshot({path:path.join(shots,`c03-${tag}-4-tras-recargar.png`)});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1),'sin desplazamiento horizontal');
    assert.doesNotMatch(await page.evaluate(()=>document.getElementById('professionalWorkspace').innerText),CJK);
    assert.deepEqual(w.errors.filter(e=>!/module script.*MIME type/.test(e)),[]);
  }finally{await ctx.close();await env.stop();}
});
