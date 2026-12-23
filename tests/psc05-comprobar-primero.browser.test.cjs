'use strict';
// PSC-05 · «Comprobar el plano» dice primero lo que impide usar la vivienda y qué ha cambiado desde la comprobación anterior.
const test=require('node:test'),assert=require('node:assert/strict'),K=require('./ux07/kit.cjs');
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
for(const viewport of [{width:1440,height:900},{width:390,height:844}])test(`lo primero y lo que cambió (${viewport.width})`,{timeout:90000},async()=>{
 const ctx=await env.browser.newContext({viewport}),page=await ctx.newPage(),w=K.watch(page,env.base);
 try{
  await page.goto(env.base);await page.click('html[data-editor-ready=true] #welcomeExample');await page.waitForFunction(()=>FloorPlanApp.project.walls.length>5);
  const check=async()=>{await page.evaluate(()=>{document.querySelector('#planAnalysisDialog').close();FloorPlanPlanAnalysisUI.open('check');});return page.locator('#planCheckFirst');};
  const before=await page.evaluate(()=>JSON.stringify(FloorPlanApp.project));
  let first=await check();const base=await first.innerText();assert.equal(await page.locator('#planCheckSince').count(),0,'la primera vez no hay con qué comparar');
  assert.equal(before,await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),'comprobar no cambia el proyecto');
  await check();assert.match(await page.locator('#planCheckSince').innerText(),/^Desde la comprobación anterior: sin cambios\.$/);
  // Un mueble pegado a la hoja de una puerta: no llega a abrir. «Recalcular» en el mismo diálogo no pierde la comparación.
  const door=await page.evaluate(()=>{const p=FloorPlanApp.project,d=FloorPlanCore.geometry(p).doors[0],o=structuredClone(p.objects.find(x=>x.type==='sofa')||p.objects[0]);
   o.id='obj_psc05000';o.size={...o.size,widthMm:400,depthMm:400};o.rotationDeg=0;o.position={...o.position,x:Math.round(d.h[0]+d.c[0]*d.len*.6+d.o[0]*230),y:Math.round(d.h[1]+d.c[1]*d.len*.6+d.o[1]*230)};p.objects.push(o);return d.id;});
  first=await check();let li=first.locator('li[data-first=LEAF_STUCK]').first();
  assert.match(await li.innerText(),/Puerta.* · solo abre \d+°: choca con «[^»]+»/);assert.match(await page.locator('#planCheckSince').innerText(),/\d+ avisos? nuevos? · 0 resueltos/);
  await page.locator('#planAnalysisDialog form button[type=submit]').click();assert.match(await page.locator('#planCheckSince').innerText(),/\d+ avisos? nuevos? · 0 resueltos/);
  assert.ok(await page.locator('#planAnalysisDialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1),'sin desborde');
  if(process.env.CAPTURES)await page.locator('#planAnalysisDialog').screenshot({path:`${process.env.CAPTURES}/psc05-${viewport.width}.png`});
  await li.getByRole('button').click();await page.waitForFunction(id=>ui.sel?.id===id,door);
  // Quitarlo lo resuelve; quitar el giro de la puerta en su lugar no contaría como resuelto.
  await page.evaluate(()=>{const o=FloorPlanApp.project.openings;window.__swing=o.map(x=>x.swing);for(const x of o)delete x.swing;});
  await check();assert.match(await page.locator('#planCheckSince').innerText(),/ya no se pueden? medir/);
  await page.evaluate(()=>{const p=FloorPlanApp.project;p.openings.forEach((x,i)=>{if(__swing[i])x.swing=__swing[i];});});await check();
  await page.evaluate(()=>{const p=FloorPlanApp.project;p.objects=p.objects.filter(o=>o.id!=='obj_psc05000');});
  first=await check();assert.match(await page.locator('#planCheckSince').innerText(),/: 0 avisos nuevos · \d+ resueltos?\./);assert.equal((await first.innerText()).split('Desde')[0].trim(),base.trim());
  // Sin entrada: se dice una vez y lo primero.
  await page.evaluate(()=>{const p=FloorPlanApp.project;p.openings=p.openings.filter(x=>!x.isEntrance);});
  first=await check();assert.equal(await first.locator('li[data-first=W_NO_ENTRANCE]').count(),1);assert.equal(await first.locator('li[data-first=W_ROOM_UNREACHABLE]').count(),0);
  assert.doesNotMatch(await page.locator('#planAnalysisDialog').innerText(),/[㐀-鿿]|obj_|opn_|rom_|undefined/);
  await page.evaluate(()=>{LANG='en';});first=await check();assert.match(await first.innerText(),/First of all[\s\S]*prevents using/);assert.doesNotMatch(await first.innerText(),/[㐀-鿿]/);
  assert.deepEqual(w.errors||[],[]);
 }finally{await ctx.close();}
});
