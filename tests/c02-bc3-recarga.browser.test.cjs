'use strict';
/* C-02 · aceptación (decisión del propietario, 01/12/2026). El recorrido BC3 desde el proyecto de ejemplo recién abierto y
   desde una copia conserva, tras una recarga NORMAL (sin guardar a mano):
   - 42,75 €/m² y 1.461,66 € sin IVA;
   - la fuente Zona B;
   - el estado «sin revisar»;
   - la entrada del historial, en el mismo proyecto.
   Se prueba en el modo de la Preview y Production (127.0.0.1, sin sesión de persistencia) y en el de sesión
   (f0-2b.localhost). Evidencia opcional: C02_SHOTS=<carpeta> guarda capturas y un vídeo por recorrido. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs'),BC3=require('./fixtures/bc3/rubik-qa-sintetico.cjs');
const shots=process.env.C02_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const D='#pricesDialog ';
const ready=page=>page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
async function closeWelcome(page){if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');}
async function prices(page){await page.evaluate(()=>FloorPlanProfessionalUI.open('budget'));await (await accion(page,'[data-route="reference-prices"]')).click();await page.waitForSelector('#pricesDialog[open]');}
// Lo que el usuario ve y lo que queda guardado: partida, fuente, estado, importe e historial del proyecto abierto.
const state=page=>page.evaluate(async()=>{
  const b=FloorPlanBudgetUI.current().budget,it=b.items.find(i=>/Parqué de roble/.test(i.description));
  const snap=await FloorPlanConstructionContext.snapshot(),hist=(snap.record?.priceHistory?.[FloorPlanApp.project.id]||[]).map(h=>`${h.label} · ${h.description} · ${h.after?.unitPrice}`);
  return {entryId:FloorPlanApp.entryId,projectId:FloorPlanApp.project.id,unitPrice:it.unitPrice,subtotalNet:FloorPlanBudget.calculateItem(it,b.taxRatePercent).subtotalNet,
    region:it.priceReference?.source?.region||null,code:it.priceReference?.code||null,review:it.review.status,history:hist};});

for(const authority of [false,true])for(const origin of ['ejemplo','copia'])
test(`C-02 · BC3 desde ${origin==='ejemplo'?'el ejemplo recién abierto':'una copia'} (${authority?'con sesión':'sin sesión: Preview/Production'}): todo se conserva tras una recarga normal`,{timeout:180000},async()=>{
  const env=await K.start({authority}),tag=`${origin}-${authority?'sesion':'produccion'}`;
  const ctx=await env.browser.newContext({viewport:{width:1440,height:900},...(shots?{recordVideo:{dir:shots,size:{width:1440,height:900}}}:{})});
  const page=await ctx.newPage();const w=K.watch(page,env.base);
  try{
    await page.goto(env.base);await ready(page);await closeWelcome(page);
    const project0=await page.evaluate(()=>FloorPlanApp.project.id);
    if(origin==='copia'){await page.evaluate(()=>FloorPlanApp.duplicateActive());await ready(page);
      assert.notEqual(await page.evaluate(()=>FloorPlanApp.project.id),project0,'la copia es otro proyecto');}
    // Recorrido BC3: partida → BC3 sintético → Zona B → ROBLE → Ver precio → Revisar procedencia → usar como precio → Confirmar.
    await prices(page);
    await page.locator(D+'#pricesItems [data-item]').filter({hasText:/Parqué de roble/}).first().click();
    await page.setInputFiles('#pricesBc3',{name:'rubik-qa-sintetico.bc3',mimeType:'application/octet-stream',buffer:Buffer.from(BC3.text,'latin1')});
    await page.waitForFunction(()=>/Catálogo leído/.test(document.getElementById('pricesStatus').textContent));
    await page.locator(D+'#pricesSources [data-col]').selectOption({label:'Zona B'});
    await page.fill('#pricesQuery','ROBLE');await page.locator('#pricesSearch button[type=submit]').click();await page.waitForSelector(D+'[data-quote="ROBLE"]');
    await page.locator(D+'[data-quote="ROBLE"]').click();await page.waitForSelector(D+'#pricesOptions [data-detail]');
    const iR=await page.evaluate(()=>FloorPlanReferencePricesUI.state.quotes.findIndex(q=>q.code==='ROBLE'));
    await page.locator(D+`[data-detail="${iR}"]`).click();await page.locator('#pricesAsPrice').click();await page.waitForSelector('#pricesConfirm');
    await page.locator('#pricesConfirm').click();await page.waitForSelector('#pricesSaved');
    await page.keyboard.press('Escape');
    const before=await state(page);
    const expected={unitPrice:42.75,subtotalNet:1461.66,region:'Zona B',code:'ROBLE',review:'unreviewed'};
    for(const [k,v] of Object.entries(expected))assert.equal(before[k],v,`${k} recién aplicado`);
    assert.equal(before.history.length,1,'una entrada de historial');assert.match(before.history[0],/^Precio aplicado · Pavimento Parqué de roble · 42.75$/);
    // Recarga normal: el usuario no guarda a mano. Se deja pasar el autoguardado de la sesión (250 ms) cuando existe.
    await page.waitForTimeout(1000);await page.reload();await ready(page);await closeWelcome(page);
    const after=await state(page);
    assert.equal(after.projectId,before.projectId,'el mismo proyecto');assert.equal(after.entryId,before.entryId,'la misma entrada de biblioteca');
    for(const [k,v] of Object.entries(expected))assert.equal(after[k],v,`${k} tras recargar`);
    assert.deepEqual(after.history,before.history,'la misma entrada de historial, en el proyecto correcto');
    // Lo visible: la partida en el presupuesto y la entrada en «Historial de cambios de precio».
    await page.evaluate(()=>FloorPlanBudgetUI.open());await page.waitForSelector('#budgetDialog[open]');
    if(shots){await page.evaluate(()=>[...document.querySelectorAll('#budgetDialog td,#budgetDialog th')].find(e=>/Parqué de roble/.test(e.textContent))?.scrollIntoView({block:'center'}));await page.screenshot({path:path.join(shots,`${tag}-1-presupuesto-tras-recargar.png`)});}
    await page.keyboard.press('Escape');await prices(page);
    await page.waitForSelector(D+'#pricesHistory li',{state:'attached'});if(!await page.locator(D+'#pricesHistory').evaluate(d=>d.open))await page.locator(D+'#pricesHistory summary').click();
    const visible=await page.locator(D+'#pricesHistory').innerText();
    assert.match(visible,/Historial de cambios de precio \(1\)/);assert.match(visible,/Precio aplicado · Pavimento Parqué de roble · desconocido → 42,75\s€/);
    if(shots){await page.locator(D+'#pricesHistory').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(shots,`${tag}-2-historial-tras-recargar.png`)});}
    assert.deepEqual(w.errors.filter(e=>!/module script.*MIME type/.test(e)),[]);
  }finally{const v=page.video();await ctx.close();if(shots&&v){try{fs.renameSync(await v.path(),path.join(shots,`${tag}-recorrido.webm`));}catch{}}await env.stop();}
});
