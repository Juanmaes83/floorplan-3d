'use strict';
/* SCULPT AL-05 · «Comprobar el plano» muestra la circulación, los accesos y la privacidad adaptados de ArchLang (MIT,
   Chan Meng) en su propia sección, tras «Estancias y cerramiento»: lo que estrecha el paso (puerta, mueble o muro) y las
   estancias afectadas por el embudo de nombres (nunca el id ni el nombre guardado en chino), título, mensaje con medidas,
   causa y corrección, referencia con su fuente, «Ver en el plano» que selecciona el mueble o la estancia, y la línea de
   atribución. Con Villa Linde (dos plantas), los avisos de la planta alta llegan por la escalera; antes, «Comprobar el plano»
   fallaba con un edificio abierto (recibía el número de plantas, no las plantas). Sin chino visible. */
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('./ux07/kit.cjs');
const CJK=/[㐀-鿿豈-﫿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});

async function boot(viewport){const ctx=await env.browser.newContext({viewport});const page=await ctx.newPage();const w=K.watch(page,env.base);
 await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');return {ctx,page,w};}
const openCheck=async page=>{await page.evaluate(()=>{document.querySelector('#planAnalysisDialog')?.close();FloorPlanPlanAnalysisUI.open('check');});await page.waitForSelector('#planAnalysisDialog[open]');return page.locator('#planAnalysisResults');};
const circulation=page=>page.evaluate(()=>FloorPlanValidation.inspectPlan(FloorPlanApp.project,{}).rules.filter(r=>r.family==='circulation').map(r=>({code:r.code,ids:r.ids,measured:r.measured,limiter:r.params.limiter})));
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`AL-05 · circulación y accesos en «Comprobar el plano» (${viewport.width})`,{timeout:240000},async()=>{
 const {ctx,page,w}=await boot(viewport);
 try{
  let out=await openCheck(page);
  const groups=await out.locator('[data-group]').evaluateAll(n=>n.map(x=>x.dataset.group));
  assert.deepEqual(groups.slice(0,6),['doors','openings-rules','furniture-rules','rooms-rules','circulation-rules','heights']);
  // La casa de ejemplo trae dos avisos reales de paso: una planta junto a la boca del pasillo deja 591 mm y el mueble
  // bajo del comedor, contra la mesa, 250 mm hacia la cocina y el lavadero.
  const rules=await circulation(page);
  assert.deepEqual(rules.map(r=>[r.code,r.measured,r.limiter,r.ids.length-1]),[['W_PATH_TOO_NARROW',591,'object',7],['W_PATH_TOO_NARROW',250,'object',2]]);
  const sec=out.locator('[data-group="circulation-rules"]');
  assert.equal(await sec.locator('li[data-rule]').count(),rules.length);
  assert.equal(await out.locator('[data-group="rooms-rules"] li[data-rule="W_PATH_TOO_NARROW"]').count(),0,'cada familia en su sección');
  assert.match(await sec.innerText(),/Circulación y accesos en el plano[\s\S]*Comprobaciones orientativas de geometría, no de cumplimiento normativo\. Criterio adaptado de ArchLang \(MIT, Chan Meng\)/);
  const group=sec.locator('details[data-rule="W_PATH_TOO_NARROW"]');
  assert.match(await group.locator('summary').innerText(),/^Paso estrecho · 2$/);
  await group.locator('summary').click();
  assert.match(await group.innerText(),/El camino más ancho desde la entrada se estrecha por debajo del paso libre mínimo[\s\S]*Referencia: 700 mm · ArchLang \(minPathClearWidthMm\)/);
  const plant=rules[0].ids[0];
  const names=await page.evaluate(([id,rooms])=>{const o=FloorPlanApp.project.objects.find(x=>x.id===id);return {piece:window.FloorPlanDisplayName(o.name,o.type),
    rooms:rooms.slice(0,3).map(r=>{const x=FloorPlanApp.project.rooms.find(y=>y.id===r);return window.FloorPlanDisplayName(x.name,x.family);})};},[plant,rules[0].ids.slice(1)]);
  assert.doesNotMatch(names.piece+names.rooms.join(''),CJK);
  const item=group.locator(`li[data-rule="W_PATH_TOO_NARROW"]:has([data-locate="${plant}"])`);
  assert.equal(await item.count(),1);
  assert.match(await item.innerText(),new RegExp(`^${esc(names.piece)} → ${esc(names.rooms.join(' / '))} y 4 más · El camino más ancho desde la entrada se estrecha a 591 mm en un mueble; afecta a 7 estancias\\.`));
  assert.ok(!/obj_|wal_|rom_|opn_|undefined/.test(await sec.innerText()),'sin ids internos');
  assert.doesNotMatch(await out.innerText(),CJK);
  // «Ver en el plano» selecciona el mueble y cierra el análisis.
  await item.locator('[data-locate]').click();
  await page.waitForFunction(id=>ui.sel?.kind==='furn'&&ui.sel.id===id&&!document.querySelector('#planAnalysisDialog').open,plant);
  // Sin la puerta de entrada (solo en memoria), el plano no tiene entrada: el aviso nombra la estancia y la selecciona.
  const saved=await page.evaluate(()=>{const p=FloorPlanApp.project,o=p.openings.find(x=>x.isEntrance);p.openings=p.openings.filter(x=>x!==o);ui.sel=null;return o;});
  out=await openCheck(page);
  const none=out.locator('[data-group="circulation-rules"] details[data-rule="W_NO_ENTRANCE"]');
  assert.equal(await none.count(),1);
  await none.locator('summary').click();
  assert.match(await none.innerText(),/Sin entrada · 1[\s\S]* · El plano no tiene ninguna puerta ni hueco al exterior: no se puede entrar\./);
  const room=(await circulation(page)).find(r=>r.code==='W_NO_ENTRANCE').ids[0];
  await none.locator('[data-locate]').click();
  await page.waitForFunction(id=>ui.sel?.kind==='room'&&ui.sel.id===id&&!document.querySelector('#planAnalysisDialog').open,room);
  await page.evaluate(o=>{FloorPlanApp.project.openings.push(o);ui.sel=null;},saved);
  // Inglés: mismo contenido traducido, sin chino.
  await page.evaluate(()=>setLang('en'));await page.waitForTimeout(300);out=await openCheck(page);
  const en=out.locator('[data-group="circulation-rules"]');
  await en.locator('details[data-rule="W_PATH_TOO_NARROW"] summary').click();
  assert.match(await en.innerText(),/Circulation and access on the plan[\s\S]*Narrow passage · 2[\s\S]*The widest route from the entrance narrows to 591 mm at a piece of furniture; it affects 7 rooms\.[\s\S]*Criterion adapted from ArchLang \(MIT, Chan Meng\)/);
  assert.doesNotMatch(await out.innerText(),CJK);
  await page.evaluate(()=>setLang('es'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});

test('AL-05 · Villa Linde: dos plantas, la planta alta se mide desde la escalera',{timeout:240000},async()=>{
 const {ctx,page,w}=await boot({width:1440,height:900});
 try{
  await page.evaluate(async()=>{const r=await fetch('assets/delivery/examples/villa-linde.json');const file=new File([await r.blob()],'villa-linde.json',{type:'application/json'});
   await FloorPlanApp.importProjectFile(file,{transaction:FloorPlanApp.beginFileImport()});});
  await page.waitForFunction(()=>FloorPlanApp.levelContext?.levels===2&&FloorPlanBuildingUI.building?.stairs?.length===1);
  const out=await openCheck(page);
  const sec=out.locator('[data-group="circulation-rules"]');
  // Planta baja sin avisos; planta alta: la galería declarada dormitorio (dato real) hace que tres baños y diez estancias
  // se alcancen «por un dormitorio», y tres muebles estrechan la entrada a tres estancias.
  const counts=await sec.locator('details[data-rule]').evaluateAll(n=>Object.fromEntries(n.map(d=>[d.dataset.rule,d.querySelectorAll('li[data-rule]').length])));
  assert.deepEqual(counts,{W_BATH_VIA_BEDROOM:3,W_ROOM_VIA_PRIVATE:1,W_PATH_TOO_NARROW:3});
  const via=sec.locator('details[data-rule="W_ROOM_VIA_PRIVATE"]');
  await via.locator('summary').click();
  assert.match(await via.innerText(),/Paso por una estancia privada · 1[\s\S]*Planta primera · Galería de dormitorios \/ Despacho \/ Dormitorio P01 · Doble y 8 más · Solo se llega a 10 estancias atravesando un dormitorio\./);
  assert.ok(!/obj_|wal_|rom_|opn_|lvl_|undefined/.test(await sec.innerText()),'sin ids internos');
  assert.doesNotMatch(await out.innerText(),CJK);
  assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});
