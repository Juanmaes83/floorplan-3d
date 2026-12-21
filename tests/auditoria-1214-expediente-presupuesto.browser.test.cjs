'use strict';
// Auditoría UI-UX 14/12/2026 · corte 7.4b: llevar a Presupuestar las partidas aceptadas del expediente, CON REVISIÓN.
// - Estado vacío: sin expedientes del proyecto, la revisión lo explica y no cambia nada.
// - Revisión: qué se añade, qué cambia y qué se quita; nada se guarda hasta «Añadir al presupuesto»; «Cancelar» no cambia nada.
// - En el presupuesto: capítulo «Expediente del parte», sin precio, cantidad con su fuente o pendiente (sin importe).
// - Volver a llevar: la cantidad cambiada conserva tu precio; lo que ya no está aceptado se quita.
// ES/EN, escritorio (teclado) y móvil (toque), sin chino visible.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined});if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[㐀-鿿豈-﫿]/,P='#parteDialog',D='#expedienteDialog',BD='#budgetDialog';
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const T={es:{what:'Humedad en el techo del baño',empty:/^No hay expedientes de este proyecto/,sum3:'Se añaden 3 · cambian 0 · se quitan 0.',sum2:'Se añaden 2 · cambian 0 · se quitan 0.',
  sumB:'Se añaden 1 · cambian 1 · se quitan 1.',chapter:'Expediente del parte',pin:'Sanear y pintar con pintura antihumedad',qPin:/^2,89 m² · medido$/,qFon:/^— ud · no disponible ⚠$/,qPin6:/^6,00 m² · medido$/,
  src:/Expediente · medida real · fuente: plano \(superficie de la estancia\) · parte de QA/,none:'Sin cambios: el presupuesto sigue igual.',newT:'Nueva',outT:/^Ya no está aceptada en el expediente/,updT:/^Cambia la cantidad/,notIn:'No entra'},
 en:{what:'Damp on the bathroom ceiling',empty:/^There are no case files for this project/,sum3:'3 added · 0 changed · 0 removed.',sum2:'2 added · 0 changed · 0 removed.',
  sumB:'1 added · 1 changed · 1 removed.',chapter:'Report case file',pin:'Treat and paint with anti-damp paint',qPin:/^2\.89 m² · measured$/,qFon:/^— pcs · unavailable ⚠$/,qPin6:/^6\.00 m² · measured$/,
  src:/Case file · real measurement · source: plan \(room floor area\) · report by QA/,none:'No changes: the budget is unchanged.',newT:'New',outT:/^No longer accepted in the case file/,updT:/^Quantity changes/,notIn:'Not added'}};

async function boot(t,{view,lang}){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-GB':'es-ES'});t.after(()=>context.close());
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();t.after(()=>assert.deepEqual(errors,[]));return page;}
async function press(page,locator){await locator.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await locator.tap();else await locator.click();}
const shot=async(page,name)=>{if(!SHOTS)return;await page.mouse.move(0,0).catch(()=>{});await page.screenshot({path:path.join(SHOTS,name+'.png')});};
const row=(page,id)=>page.locator(`${BD} tr[data-item^="exp:"][data-item$=":${id}"]`);
const line=(page,id)=>page.locator(`#budgetExpList .budget-exp-line[data-key$=":${id}"]`);
async function whole(page){const r=await page.evaluate(()=>{const d=document.querySelector('#budgetDialog'),b=d.getBoundingClientRect();
  return {x:d.scrollWidth<=d.clientWidth+1,bad:[...d.querySelectorAll('#budgetExpReview button,#budgetExpReview input,#budgetExpReview select')].filter(n=>n.getClientRects().length).map(n=>{const q=(n.type==='checkbox'?n.closest('label'):n).getBoundingClientRect();return {ok:q.height>=44&&q.left>=b.left-0.5&&q.right<=b.right+0.5,t:n.id||n.textContent};}).filter(x=>!x.ok)};});
  // Filas del capítulo del expediente: nada se sale ni se recorta (texto largo de la fuente, precio, enlaces del plan).
 const clip=await page.evaluate(()=>{const d=document.querySelector('#budgetDialog'),b=d.getBoundingClientRect();
  return [...d.querySelectorAll('table[data-chapter=expediente] tr[data-item] *')].filter(n=>n.getClientRects().length).map(n=>{const q=n.getBoundingClientRect();
   const cut=q.right>b.right+0.5||q.left<b.left-0.5||(n.children.length===0&&n.scrollWidth>n.clientWidth+1&&getComputedStyle(n).overflowX!=='visible');
   return cut?`${n.tagName}.${n.className}:${Math.round(q.left)}-${Math.round(q.right)}/${Math.round(b.right)} ${(n.textContent||'').slice(0,40)}`:null;}).filter(Boolean);});
 assert.deepEqual(clip,[],'filas del expediente sin recortes');
 assert.ok(r.x,'sin desplazamiento horizontal en Presupuestar');assert.deepEqual(r.bad,[],'controles de la revisión de 44 px y dentro del diálogo');
 assert.ok(!CJK.test(await page.locator(BD).innerText()),'sin chino visible');}
async function toggle(page,locator,view){if(view==='escritorio'){await locator.focus();await page.keyboard.press('Space');}else await press(page,locator);}

for(const [lang,view] of [['es','escritorio'],['en','movil']])
test(`Corte 7.4b · partidas aceptadas del expediente a Presupuestar, con revisión (${lang}, ${view})`,{timeout:300000},async t=>{
 const page=await boot(t,{view,lang}),L=T[lang];
 // Vacío: sin expedientes de este proyecto, la revisión lo dice y no cambia nada.
 await page.evaluate(()=>FloorPlanBudgetUI.open());await page.locator(BD+'[open]').waitFor();
 const before=await page.evaluate(()=>localStorage.getItem('rubik-budget-v1'));
 await press(page,page.locator('#budgetExpImport'));assert.match(await page.locator('#budgetExpEmpty').innerText(),L.empty);
 await whole(page);await page.locator('#budgetExpReview').scrollIntoViewIfNeeded();await shot(page,`presupuesto-expediente-1-vacio-${lang}-${view}`);
 await press(page,page.locator('#budgetExpCancel'));assert.equal(await page.locator('#budgetExpReview').count(),0);
 assert.equal(await page.locator(BD+' table[data-chapter=expediente]').count(),0);
 await press(page,page.locator('#budgetClose'));await page.waitForFunction(()=>!document.querySelector('#budgetDialog').open);
 // Parte con estancia y tres oficios → expediente → aceptar las tres partidas (albañil medido en obra).
 await press(page,page.locator('#welcomeAudience-renovation'));await press(page,page.locator('#welcomeParte'));await page.locator(P+'[open]').waitFor();
 await page.locator(P+' [name=where]').fill(lang==='es'?'Piso de arriba':'Upstairs flat');await page.locator(P+' [name=what]').fill(L.what);await page.locator(P+' [name=author]').fill('QA');
 await page.locator(P+' select[name=roomId]').selectOption('rom_gbath');
 await press(page,page.locator(P+' .parte-step[data-step="3"]'));await page.locator(P+' select[name=falla]').selectOption('humedad');
 for(const id of ['fontanero','albanil','pintor'])await press(page,page.locator(P+` input[name=oficios][value=${id}]`));
 await press(page,page.locator(P+' .parte-step[data-step="5"]'));await press(page,page.locator('#parteExpediente'));await page.locator(D+'[open]').waitFor();
 const prop=id=>page.locator(`${D} .exp-prop[data-id="${id}"]`);
 for(const id of ['partida-fontanero','partida-albanil','partida-pintor'])await press(page,prop(id).locator('.exp-accept'));
 await prop('partida-albanil').locator('.exp-mval input').fill('1,5');await press(page,prop('partida-albanil').locator('.exp-mset'));
 const parteId=await page.evaluate(()=>Object.keys(localStorage).find(k=>k.startsWith('rubik-parte-expediente-v1:')).split(':')[1]);
 // Revisión: tres nuevas; nada guardado todavía.
 await press(page,page.locator('#expToBudget'));await page.locator(BD+'[open]').waitFor();await page.locator('#budgetExpReview').waitFor();
 assert.equal(await page.locator(D).count(),0,'el expediente se cierra');
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'budgetExpReviewTitle','el foco va a la revisión');
 assert.deepEqual(await page.locator('#budgetExpList .budget-exp-line').evaluateAll(l=>l.map(x=>x.dataset.key.split(':').pop()+':'+x.dataset.state)),['partida-fontanero:new','partida-albanil:new','partida-pintor:new']);
 assert.equal((await page.locator('#budgetExpSummary').innerText()).trim(),L.sum3);assert.equal((await line(page,'partida-pintor').locator('.budget-exp-tag').innerText()).trim(),L.newT);
 assert.equal(await page.locator(BD+' table[data-chapter=expediente]').count(),0,'la revisión no guarda nada');
 assert.equal(await page.evaluate(()=>localStorage.getItem('rubik-budget-expediente-v1')),null);
 await whole(page);await page.locator('#budgetExpReview').scrollIntoViewIfNeeded();await shot(page,`presupuesto-expediente-2-revision-${lang}-${view}`);
 // Quitar una de la selección (teclado en escritorio): no entra.
 await toggle(page,line(page,'partida-albanil').locator('input[type=checkbox]'),view);
 assert.equal((await page.locator('#budgetExpSummary').innerText()).trim(),L.sum2);assert.equal((await line(page,'partida-albanil').locator('.budget-exp-tag').innerText()).trim(),L.notIn);
 if(view==='escritorio')assert.equal(await page.evaluate(()=>document.activeElement?.closest('.budget-exp-line')?.dataset.key.split(':').pop()),'partida-albanil','el foco se queda en la casilla');
 await press(page,page.locator('#budgetExpConfirm'));await page.waitForFunction(()=>!document.querySelector('#budgetExpReview'));
 // En el presupuesto: capítulo propio, sin precio, cantidad con fuente o pendiente.
 const table=page.locator(BD+' table[data-chapter=expediente]');assert.equal((await table.locator('caption').innerText()).trim(),L.chapter);
 assert.deepEqual(await table.locator('tbody tr[data-item]').evaluateAll(r=>r.map(x=>x.dataset.item.split(':').pop())),['partida-fontanero','partida-pintor']);
 assert.equal((await row(page,'partida-pintor').locator('th').innerText()).split('\n')[0].trim(),L.pin);
 assert.match((await row(page,'partida-pintor').locator('td.is-num').first().innerText()).split('\n')[0].trim(),L.qPin);
 assert.match((await row(page,'partida-fontanero').locator('td.is-num').first().innerText()).split('\n')[0].trim(),L.qFon);
 assert.equal(await row(page,'partida-pintor').locator('td[data-unit] input').inputValue(),'','sin importes inventados');
 assert.match(await row(page,'partida-pintor').locator('[data-exp-source]').innerText(),L.src,'la cantidad dice su fuente en la tabla');
 const saved=await page.evaluate(()=>{const b=JSON.parse(localStorage.getItem('rubik-budget-v1'))[FloorPlanApp.project.id];return b.items.filter(i=>i.id.startsWith('exp:'));});
 assert.equal(saved.length,2);assert.ok(saved.every(i=>i.unitPrice===null&&i.review.status==='unreviewed'));assert.match(saved.find(i=>i.id.endsWith('pintor')).quantity.source.label,L.src);
 await whole(page);await table.scrollIntoViewIfNeeded();await shot(page,`presupuesto-expediente-3-en-presupuesto-${lang}-${view}`);
 // Tu precio en la partida del pintor.
 const price=row(page,'partida-pintor').locator('td[data-unit] input');await price.fill('12');await price.dispatchEvent('change');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rubik-budget-v1'))[FloorPlanApp.project.id].items.find(i=>i.id.endsWith(':partida-pintor'))?.unitPrice===12);
 // Cancelar no cambia nada.
 const snap=await page.evaluate(()=>[localStorage.getItem('rubik-budget-v1'),localStorage.getItem('rubik-budget-expediente-v1')]);
 await press(page,page.locator('#budgetExpImport'));
 assert.deepEqual(await page.locator('#budgetExpList .budget-exp-line').evaluateAll(l=>l.map(x=>x.dataset.key.split(':').pop()+':'+x.dataset.state)),['partida-fontanero:kept','partida-albanil:new','partida-pintor:kept']);
 await press(page,page.locator('#budgetExpCancel'));assert.equal((await page.locator('#budgetStatus').innerText()).trim(),L.none);
 assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('rubik-budget-v1'),localStorage.getItem('rubik-budget-expediente-v1')]),snap);
 // El expediente cambia: el fontanero se descarta y el pintor se mide en obra.
 await press(page,page.locator('#budgetClose'));await page.waitForFunction(()=>!document.querySelector('#budgetDialog').open);
 await page.evaluate(id=>RubikParte.open({parteId:id}),parteId);await page.locator(P+'[open]').waitFor();
 await press(page,page.locator(P+' .parte-step[data-step="5"]'));await press(page,page.locator('#parteExpediente'));await page.locator(D+'[open]').waitFor();
 await press(page,prop('partida-fontanero').locator('.exp-discard'));
 // La partida del pintor venía con la superficie del plano: se corrige con la medida tomada en obra (6 m²).
 assert.equal((await prop('partida-pintor').locator('.exp-mset').innerText()).trim(),lang==='es'?'Usar medida en obra':'Use on-site measurement');
 await prop('partida-pintor').locator('.exp-mval input').fill('6');await press(page,prop('partida-pintor').locator('.exp-mset'));
 assert.equal(await prop('partida-pintor').locator('.exp-measure').getAttribute('data-source'),'site');
 await press(page,page.locator('#expToBudget'));await page.locator('#budgetExpReview').waitFor();
 assert.deepEqual(await page.locator('#budgetExpList .budget-exp-line').evaluateAll(l=>l.map(x=>x.dataset.key.split(':').pop()+':'+x.dataset.state)),['partida-albanil:new','partida-pintor:updated','partida-fontanero:out']);
 assert.equal((await page.locator('#budgetExpSummary').innerText()).trim(),L.sumB);
 assert.match((await line(page,'partida-pintor').locator('.budget-exp-tag').innerText()).trim(),L.updT);assert.match((await line(page,'partida-fontanero').locator('.budget-exp-tag').innerText()).trim(),L.outT);
 await whole(page);await page.locator('#budgetExpReview').scrollIntoViewIfNeeded();await shot(page,`presupuesto-expediente-4-cambios-${lang}-${view}`);
 await press(page,page.locator('#budgetExpConfirm'));await page.waitForFunction(()=>!document.querySelector('#budgetExpReview'));
 assert.deepEqual(await table.locator('tbody tr[data-item]').evaluateAll(r=>r.map(x=>x.dataset.item.split(':').pop())),['partida-albanil','partida-pintor']);
 assert.match((await row(page,'partida-pintor').locator('td.is-num').first().innerText()).split('\n')[0].trim(),L.qPin6);
 assert.equal(await row(page,'partida-pintor').locator('td[data-unit] input').inputValue(),'12','tu precio se conserva');
 assert.equal(await row(page,'partida-pintor').locator('input[type=checkbox]').isChecked(),false,'sin revisión hasta que la marques');
 await whole(page);await table.scrollIntoViewIfNeeded();await shot(page,`presupuesto-expediente-5-actualizado-${lang}-${view}`);
});
