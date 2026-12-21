'use strict';
/* SCULPT AL-03 · «Comprobar el plano» muestra los conflictos de muebles y holguras adaptados de ArchLang (MIT, Chan Meng)
   en su propia sección, tras «Puertas y huecos»: nombre del mueble por el embudo de nombres (nunca el id ni el nombre
   guardado en chino), título, mensaje con medidas, causa y corrección, referencia con su fuente, «Ver en el plano» que
   selecciona el mueble, y la línea de atribución. Sin chino visible en ES ni EN. */
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('./ux07/kit.cjs');
const CJK=/[㐀-鿿豈-﫿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});

async function boot(viewport){const ctx=await env.browser.newContext({viewport});const page=await ctx.newPage();const w=K.watch(page,env.base);
 await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');return {ctx,page,w};}
const openCheck=async page=>{await page.evaluate(()=>{document.querySelector('#planAnalysisDialog')?.close();FloorPlanPlanAnalysisUI.open('check');});await page.waitForSelector('#planAnalysisDialog[open]');return page.locator('#planAnalysisResults');};
const furniture=page=>page.evaluate(()=>FloorPlanValidation.inspectPlan(FloorPlanApp.project,{}).rules.filter(r=>r.family==='furniture').map(r=>({code:r.code,id:r.ids[0]})));

for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`AL-03 · muebles y holguras en «Comprobar el plano» (${viewport.width})`,{timeout:180000},async()=>{
 const {ctx,page,w}=await boot(viewport);
 try{
  let out=await openCheck(page);
  const groups=await out.locator('[data-group]').evaluateAll(n=>n.map(x=>x.dataset.group));
  assert.deepEqual(groups.slice(0,6),['doors','openings-rules','furniture-rules','rooms-rules','circulation-rules','heights']);
  // La casa de ejemplo trae dos avisos reales: una silla del comedor delante del frigorífico y la ducha junto al inodoro.
  const rules=await furniture(page);
  assert.deepEqual(rules.map(r=>r.code).sort(),['W_FURN_CLEARANCE','W_WC_SIDE_CLEARANCE']);
  const sec=out.locator('[data-group="furniture-rules"]');
  assert.equal(await sec.locator('li[data-rule]').count(),rules.length);
  assert.equal(await out.locator('[data-group="openings-rules"] li[data-rule^="W_FURN"], [data-group="openings-rules"] li[data-rule^="W_WC"]').count(),0,'cada familia en su sección');
  assert.match(await sec.innerText(),/Muebles y holguras en el plano[\s\S]*Comprobaciones orientativas de geometría, no de cumplimiento normativo\. Criterio adaptado de ArchLang \(MIT, Chan Meng\)/);
  // Fondo libre del frigorífico: grupo, causa, corrección, referencia del catálogo y caso con medidas.
  const group=sec.locator('details[data-rule="W_FURN_CLEARANCE"]');
  assert.equal(await group.count(),1);
  assert.match(await group.locator('summary').innerText(),/^Poco espacio libre delante · 1$/);
  await group.locator('summary').click();
  const gtxt=await group.innerText();
  assert.match(gtxt,/Apartar el otro mueble[\s\S]*Referencia: 550 mm · Fondo libre que el catálogo de ArchLang da a cada tipo de pieza/);
  const fridge=rules.find(r=>r.code==='W_FURN_CLEARANCE').id;
  const name=await page.evaluate(id=>{const o=FloorPlanApp.project.objects.find(x=>x.id===id);return window.FloorPlanDisplayName(o.name,o.type);},fridge);
  const item=group.locator(`li[data-rule="W_FURN_CLEARANCE"]:has([data-locate="${fridge}"])`);
  assert.equal(await item.count(),1);
  assert.match(await item.innerText(),new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')} · Necesita 550 mm libres delante y otro mueble los deja en \\d+ mm \\(faltan \\d+ mm\\)`));
  // Holgura del inodoro: referencia con su norma citada.
  const wc=sec.locator('details[data-rule="W_WC_SIDE_CLEARANCE"]');await wc.locator('summary').click();
  assert.match(await wc.innerText(),/Inodoro sin holgura lateral · 1[\s\S]*Referencia: 400 mm · Approved Document M[\s\S]*Del eje del inodoro a un mueble hay \d+ mm; hacen falta 400 mm\./);
  const all=await sec.innerText();
  assert.ok(!/obj_|wal_|rom_|opn_/.test(all),'sin ids internos');
  assert.doesNotMatch(await out.innerText(),CJK);
  // «Ver en el plano» selecciona el mueble y cierra el análisis.
  await item.locator('[data-locate]').click();
  await page.waitForFunction(id=>ui.sel?.kind==='furn'&&ui.sel.id===id&&!document.querySelector('#planAnalysisDialog').open,fridge);
  // Un inodoro en medio del plano (solo en memoria) aparece como pieza de pared que flota.
  await page.evaluate(()=>{const p=FloorPlanApp.project,o=p.objects.find(x=>x.type==='bed');p.objects.push({id:'al03-prueba',type:'toilet',name:'WC',position:{x:o.position.x,y:o.position.y},size:{widthMm:400,depthMm:700},rotationDeg:45});});
  out=await openCheck(page);
  const floating=out.locator('[data-group="furniture-rules"] details[data-rule="W_FIXTURE_FLOATING"]');
  assert.equal(await floating.count(),1);
  await floating.locator('summary').click();
  assert.match(await floating.innerText(),/Pieza de pared en medio de la estancia · 1[\s\S]*Referencia: 300 mm[\s\S]*Ningún lado se apoya en un muro/);
  assert.ok(!/al03-prueba/.test(await floating.innerText()));
  await page.evaluate(()=>{const p=FloorPlanApp.project;p.objects=p.objects.filter(o=>o.id!=='al03-prueba');});
  // Inglés: mismo contenido traducido, sin chino.
  await page.evaluate(()=>setLang('en'));await page.waitForTimeout(300);out=await openCheck(page);
  const en=out.locator('[data-group="furniture-rules"]');
  await en.locator('details[data-rule="W_FURN_CLEARANCE"] summary').click();
  assert.match(await en.innerText(),/Furniture and clearances on the plan[\s\S]*Not enough clear space in front · 1[\s\S]*It needs 550 mm clear in front[\s\S]*Criterion adapted from ArchLang \(MIT, Chan Meng\)/);
  assert.doesNotMatch(await out.innerText(),CJK);
  await page.evaluate(()=>setLang('es'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});
