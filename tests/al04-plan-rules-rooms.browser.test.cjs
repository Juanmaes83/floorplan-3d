'use strict';
/* SCULPT AL-04 · «Comprobar el plano» muestra los conflictos de estancias y cerramiento adaptados de ArchLang (MIT, Chan Meng)
   en su propia sección, tras «Muebles y holguras»: nombre de la estancia por el embudo de nombres (nunca el id ni el nombre
   guardado en chino), muros por su tipo y largo, título, mensaje con medidas, causa y corrección, referencia con su fuente,
   «Ver en el plano» que selecciona la estancia o el muro, y la línea de atribución. Sin chino visible en ES ni EN. */
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('./ux07/kit.cjs');
const CJK=/[㐀-鿿豈-﫿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});

async function boot(viewport){const ctx=await env.browser.newContext({viewport});const page=await ctx.newPage();const w=K.watch(page,env.base);
 await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');return {ctx,page,w};}
const openCheck=async page=>{await page.evaluate(()=>{document.querySelector('#planAnalysisDialog')?.close();FloorPlanPlanAnalysisUI.open('check');});await page.waitForSelector('#planAnalysisDialog[open]');return page.locator('#planAnalysisResults');};
const roomRules=page=>page.evaluate(()=>FloorPlanValidation.inspectPlan(FloorPlanApp.project,{}).rules.filter(r=>r.family==='rooms').map(r=>({code:r.code,ids:r.ids})));
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`AL-04 · estancias y cerramiento en «Comprobar el plano» (${viewport.width})`,{timeout:180000},async()=>{
 const {ctx,page,w}=await boot(viewport);
 try{
  let out=await openCheck(page);
  const groups=await out.locator('[data-group]').evaluateAll(n=>n.map(x=>x.dataset.group));
  assert.deepEqual(groups.slice(0,6),['doors','openings-rules','furniture-rules','rooms-rules','circulation-rules','heights']);
  // La casa de ejemplo trae dos avisos reales: la cocina y el comedor no tienen ninguna ventana en sus muros.
  const rules=await roomRules(page);
  assert.deepEqual(rules.map(r=>r.code),['W_HABITABLE_NO_WINDOW','W_HABITABLE_NO_WINDOW']);
  const sec=out.locator('[data-group="rooms-rules"]');
  assert.equal(await sec.locator('li[data-rule]').count(),rules.length);
  assert.equal(await out.locator('[data-group="furniture-rules"] li[data-rule="W_HABITABLE_NO_WINDOW"]').count(),0,'cada familia en su sección');
  assert.match(await sec.innerText(),/Estancias y cerramiento en el plano[\s\S]*Comprobaciones orientativas de geometría, no de cumplimiento normativo\. Criterio adaptado de ArchLang \(MIT, Chan Meng\)/);
  const group=sec.locator('details[data-rule="W_HABITABLE_NO_WINDOW"]');
  assert.match(await group.locator('summary').innerText(),/^Estancia vividera sin ventana · 2$/);
  await group.locator('summary').click();
  assert.match(await group.innerText(),/Un salón, comedor o cocina no tiene ninguna ventana en sus muros\. Abrir una ventana en un muro exterior/);
  const kitchen=rules[0].ids[0];
  const name=await page.evaluate(id=>{const r=FloorPlanApp.project.rooms.find(x=>x.id===id);return window.FloorPlanDisplayName(r.name,r.family);},kitchen);
  assert.doesNotMatch(name,CJK);
  const item=group.locator(`li[data-rule="W_HABITABLE_NO_WINDOW"]:has([data-locate="${kitchen}"])`);
  assert.equal(await item.count(),1);
  assert.match(await item.innerText(),new RegExp(`^${esc(name)} · Estancia de \\d+,\\d+ m² donde se vive y sin ninguna ventana en sus muros\\.`));
  assert.ok(!/obj_|wal_|rom_|opn_/.test(await sec.innerText()),'sin ids internos');
  assert.doesNotMatch(await out.innerText(),CJK);
  // «Ver en el plano» selecciona la estancia y cierra el análisis.
  await item.locator('[data-locate]').click();
  await page.waitForFunction(id=>ui.sel?.kind==='room'&&ui.sel.id===id&&!document.querySelector('#planAnalysisDialog').open,kitchen);
  // Un tabique que sale por la fachada (solo en memoria) aparece por su tipo y largo, y «Ver en el plano» lo selecciona.
  await page.evaluate(()=>FloorPlanApp.project.walls.push({id:'al04-prueba',start:{x:3000,y:8080},end:{x:3000,y:9500},thicknessMm:100,heightMm:2800,structure:'partition',status:'existing'}));
  out=await openCheck(page);
  const shell=out.locator('[data-group="rooms-rules"] details[data-rule="W_WALL_OUTSIDE_SHELL"]');
  assert.equal(await shell.count(),1);
  await shell.locator('summary').click();
  const stxt=await shell.innerText();
  assert.match(stxt,/Tabique fuera de la envolvente · 1[\s\S]*Tabique de 1,42 m · El tabique sale 1300 mm fuera de la cara exterior de la envolvente\./);
  assert.ok(!/al04-prueba/.test(stxt));
  await shell.locator('[data-locate]').click();
  await page.waitForFunction(()=>ui.sel?.kind==='wall'&&ui.sel.id==='al04-prueba'&&!document.querySelector('#planAnalysisDialog').open);
  await page.evaluate(()=>{const p=FloorPlanApp.project;p.walls=p.walls.filter(x=>x.id!=='al04-prueba');ui.sel=null;});
  // Inglés: mismo contenido traducido, sin chino.
  await page.evaluate(()=>setLang('en'));await page.waitForTimeout(300);out=await openCheck(page);
  const en=out.locator('[data-group="rooms-rules"]');
  await en.locator('details[data-rule="W_HABITABLE_NO_WINDOW"] summary').click();
  assert.match(await en.innerText(),/Rooms and enclosure on the plan[\s\S]*Living space with no window · 2[\s\S]*room people live in with no window on any of its walls[\s\S]*Criterion adapted from ArchLang \(MIT, Chan Meng\)/);
  assert.doesNotMatch(await out.innerText(),CJK);
  await page.evaluate(()=>setLang('es'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});
