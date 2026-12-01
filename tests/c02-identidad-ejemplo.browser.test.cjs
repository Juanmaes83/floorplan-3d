'use strict';
/* C-02 · G7 de Codex: desde el proyecto de ejemplo recién abierto (nunca guardado en la biblioteca), un cambio de precio
   anotado en el historial sigue visible tras recargar, en el mismo proyecto. El usuario NO guarda a mano: recarga sin más.
   Causa: sin sesión de persistencia (Preview y Production; solo f0-2b.localhost la tiene), la colección del ejemplo no se
   escribe y su entrada recibía una identidad nueva en cada carga: lo guardado por entrada (historial, plan, entregas, marca…)
   quedaba huérfano. Se prueba en ese modo (127.0.0.1) y en el de sesión (f0-2b.localhost, recargando tras el autoguardado). */
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('./ux07/kit.cjs');
const ready=page=>page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
const state=page=>page.evaluate(async()=>{const s=await FloorPlanConstructionContext.snapshot();return {entryId:FloorPlanApp.entryId,projectId:FloorPlanApp.project.id,history:(s.record?.priceHistory?.[FloorPlanApp.project.id]||[]).map(h=>h.label)};});
for(const authority of [false,true])
test(`C-02 · ejemplo recién abierto (${authority?'con sesión de persistencia':'sin sesión: Preview/Production'}): el historial de precios sobrevive a la recarga en el mismo proyecto`,{timeout:120000},async()=>{
  const env=await K.start({authority});
  const ctx=await env.browser.newContext({viewport:{width:1440,height:900}});const page=await ctx.newPage();const w=K.watch(page,env.base);
  try{
    await page.goto(env.base);await ready(page);const s0=await state(page);
    await page.evaluate(async()=>{const C=FloorPlanConstructionContext,snap=await C.snapshot();C.store().addPriceChange(snap.entry.id,snap.subject,FloorPlanApp.project.id,{label:'Precio aplicado · prueba identidad',before:null,after:42.75});});
    assert.deepEqual((await state(page)).history,['Precio aplicado · prueba identidad']);
    await page.waitForTimeout(1000);/* como un usuario: sin guardar a mano; el autoguardado de la sesión espera 250 ms */
    await page.reload();await ready(page);const s1=await state(page);
    assert.equal(s1.projectId,s0.projectId,'mismo proyecto');assert.equal(s1.entryId,s0.entryId,'misma entrada de biblioteca tras recargar');
    assert.deepEqual(s1.history,['Precio aplicado · prueba identidad'],'el historial sigue visible');
    await page.reload();await ready(page);assert.deepEqual((await state(page)).history,['Precio aplicado · prueba identidad'],'y tras una segunda recarga');
    assert.deepEqual(w.errors.filter(e=>!/module script.*MIME type/.test(e)),[]);
  }finally{await ctx.close();await env.stop();}
});
