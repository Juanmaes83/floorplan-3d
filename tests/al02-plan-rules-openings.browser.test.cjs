'use strict';
/* SCULPT AL-02 · «Comprobar el plano» muestra los conflictos de puertas y huecos adaptados de ArchLang (MIT, Chan Meng):
   nombre reconocible (nunca el id), título, mensaje con medidas, causa y corrección, referencia con su fuente, «Ver en el
   plano» y la línea de atribución. Sin chino visible en ES ni EN. Las secciones de siempre no cambian de orden. */
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('./ux07/kit.cjs');
const CJK=/[㐀-鿿豈-﫿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});

async function boot(viewport){const ctx=await env.browser.newContext({viewport});const page=await ctx.newPage();const w=K.watch(page,env.base);
 await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');return {ctx,page,w};}
const openCheck=async page=>{await page.evaluate(()=>{document.querySelector('#planAnalysisDialog')?.close();FloorPlanPlanAnalysisUI.open('check');});await page.waitForSelector('#planAnalysisDialog[open]');return page.locator('#planAnalysisResults');};

// Coloca un mueble de prueba en el rellano de la primera puerta con muro (solo en memoria, para la revisión).
const blockFirstDoor=page=>page.evaluate(()=>{const p=FloorPlanApp.project;
  const o=p.openings.find(x=>x.kind==='door'&&p.walls.some(w=>w.id===x.wallId&&w.status!=='demolished'&&!w.curve));const w=p.walls.find(x=>x.id===o.wallId);
  const L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),u={x:(w.end.x-w.start.x)/L,y:(w.end.y-w.start.y)/L},s=o.offsetMm+o.widthMm/2,d=w.thicknessMm/2+200;
  p.objects=p.objects||[];p.objects.push({id:'al02-prueba',type:'sofa',name:'Sofa',position:{x:w.start.x+u.x*s-u.y*d,y:w.start.y+u.y*s+u.x*d},size:{widthMm:400,depthMm:200,heightMm:800},rotationDeg:Math.atan2(u.y,u.x)*180/Math.PI});
  return o.id;});

for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`AL-02 · puertas y huecos en «Comprobar el plano» (${viewport.width})`,{timeout:180000},async()=>{
 const {ctx,page,w}=await boot(viewport);
 try{
  let out=await openCheck(page);
  const groups=await out.locator('[data-group]').evaluateAll(n=>n.map(x=>x.dataset.group));
  // Desde AL-03, «Muebles y holguras» va justo después de «Puertas y huecos»; el resto conserva su orden.
  assert.deepEqual(groups.slice(0,6),['doors','openings-rules','furniture-rules','rooms-rules','circulation-rules','heights'],'la sección nueva va tras Puertas y no altera el orden');
  const base=await page.evaluate(()=>FloorPlanValidation.inspectPlan(FloorPlanApp.project,{}).rules.filter(r=>r.family==='openings').length);
  assert.equal(await out.locator('[data-group="openings-rules"] li[data-rule]').count(),base);
  const sec=out.locator('[data-group="openings-rules"]');
  assert.match(await sec.innerText(),/Comprobaciones orientativas de geometría, no de cumplimiento normativo\. Criterio adaptado de ArchLang \(MIT, Chan Meng\)/);
  if(viewport.width===1440)assert.equal(await out.locator('[data-locate]').first().evaluate(b=>b.closest('[data-group]').dataset.group),'doors','el primer «Ver en el plano» sigue siendo de Puertas');
  // Un mueble en el rellano de una puerta aparece como paso ocupado, con nombre reconocible y medidas.
  const doorId=await blockFirstDoor(page);out=await openCheck(page);
  const group=out.locator('[data-group="openings-rules"] details[data-rule="W_DOORWAY_BLOCKED"]');
  assert.equal(await group.count(),1,'un grupo por tipo de aviso');
  const blocked=await page.evaluate(()=>FloorPlanValidation.inspectPlan(FloorPlanApp.project,{}).rules.filter(r=>r.code==='W_DOORWAY_BLOCKED').length);
  assert.match(await group.locator('summary').innerText(),new RegExp(`^Paso ocupado · ${blocked}$`));
  await group.locator('summary').click();
  const gtxt=await group.innerText();
  assert.match(gtxt,/Apartar el mueble del rellano o mover el hueco\.[\s\S]*Referencia: 300 mm · Valor por defecto de ArchLang; sin norma citada/);
  const item=group.locator(`li[data-rule="W_DOORWAY_BLOCKED"]:has([data-locate="${doorId}"])`);
  assert.equal(await item.count(),1);
  const txt=await item.innerText();
  assert.match(txt,/^(Puerta|Puerta corredera|Hueco de paso)( (entre|de) .+)? · Un mueble ocupa los 300 mm de rellano/);
  assert.ok(!/opn_|wal_|al02-prueba/.test(gtxt),'sin ids internos');
  assert.doesNotMatch(await out.innerText(),CJK);
  // «Ver en el plano» selecciona la puerta y cierra el análisis.
  assert.equal(await item.locator('[data-locate]').getAttribute('data-locate'),doorId);
  await item.locator('[data-locate]').click();
  await page.waitForFunction(id=>ui.sel?.kind==='opening'&&ui.sel.id===id&&!document.querySelector('#planAnalysisDialog').open,doorId);
  // Inglés: mismo contenido traducido, sin chino.
  await page.evaluate(()=>setLang('en'));await page.waitForTimeout(300);out=await openCheck(page);
  const en=out.locator('[data-group="openings-rules"]');
  await en.locator('details[data-rule="W_DOORWAY_BLOCKED"] summary').click();
  assert.match(await en.innerText(),/Doors and openings on the plan[\s\S]*Blocked doorway · \d+[\s\S]*A piece stands in the 300 mm landing[\s\S]*Criterion adapted from ArchLang \(MIT, Chan Meng\)/);
  assert.doesNotMatch(await out.innerText(),CJK);
  await page.evaluate(()=>setLang('es'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});
