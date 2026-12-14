// Auditoría UI-UX 14/12/2026 · corte 1 · puntos 2, 3, 4 y 10: verificación de rutas antes del rediseño.
// Cada acceso se pulsa de verdad y se comprueba su RESULTADO: el diálogo que abre, el área a la que lleva o el requisito
// que anuncia. Proyecto vacío y ejemplo de 13 estancias, escritorio 1440×900 y móvil 390×844. Nunca chino visible.
// AUDITORIA_BASE=<url> repite todo contra una Preview publicada.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const three=require('./helpers/three-module.cjs'),root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.setHeader('Content-Type',TYPES[path.extname(file)]||'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[㐀-鿿豈-﫿]/;
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
async function boot(t,view,proj){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:'es-ES'});t.after(()=>context.close());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 // three por CDN: con THREE_LOCAL_DIR (CI) se sirve la copia vendorizada; sin ella se deja pasar, como en bpdp-estancia.
 await page.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('no cdn')))});}catch{await r.abort();}});
 await page.addInitScript(()=>{try{localStorage.setItem('rubik-sota-floorplan-lang','es');}catch{}});
 await page.goto(process.env.AUDITORIA_BASE||url);await page.waitForSelector('#welcomeDialog[open]');
 if(proj==='ejemplo'){await page.locator('#welcomeExample').click();await page.waitForFunction(()=>(window.FloorPlanApp?.project?.rooms?.length||document.querySelectorAll('#plan [data-room-id], svg [data-room]').length)>=0);}
 else await page.evaluate(()=>document.getElementById('welcomeBlank').click());
 await page.waitForTimeout(900);return {page,errors};}
const closeAll=page=>page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
const openArea=async(page,a)=>{await closeAll(page);await page.evaluate(x=>FloorPlanProfessionalUI.open(x),a);await page.waitForSelector('#professionalWorkspace:not([hidden]) [data-route]');};
const currentArea=page=>page.evaluate(()=>document.querySelector('[id^="workArea-"][aria-current="page"]')?.id.replace('workArea-','')||'');
const openDialogs=page=>page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id));
const noCJK=async(page,where)=>{const txt=await page.evaluate(()=>document.body.innerText);assert.ok(!CJK.test(txt),`texto en chino visible en ${where}`);};
async function press(page,sel){const b=page.locator(sel).first();await b.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await b.tap();else await b.click();}

// Rutas del núcleo C-03 de Analizar y de Presupuestar, más las incorporadas después (visita, PDF, solicitud de oferta,
// partidas y fichas por zona). Destino esperado: un diálogo concreto o el área de diseño (propiedades, calibración, 3D).
const ANALYZE={'site-report':'siteReportDialog',areas:'surfaceSheetDialog',floors:'@design',calibration:'@design','pdf-measurement':'pdfMeasurementDialog',
 'site-visit':'siteVisitDialog','plan-check':'planAnalysisDialog',orientation:'solarDialog',sun:'solarDialog','room-sun':'planAnalysisDialog',territory:'territoryDialog',parapets:'@design'};
const BUDGET={quantities:'quantityDialog','budget-edit':'budgetDialog','budget-surfaces':'surfaceSheetDialog','budget-zone-products':'siteVisitDialog',
 'budget-site-visit':'siteVisitDialog','construction-plan':'planDialog','reference-prices':'pricesDialog'};

for(const proj of ['vacio','ejemplo'])for(const view of ['escritorio','movil'])
test(`Corte 1 · Analizar y Presupuestar: cada acceso llega a su destino (${proj}, ${view})`,{timeout:300000},async t=>{
 const {page,errors}=await boot(t,view,proj);
 for(const [area,table] of [['analyze',ANALYZE],['budget',BUDGET]]){
  await openArea(page,area);
  const shown=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace [data-route]')].filter(b=>b.checkVisibility()).map(b=>b.dataset.route));
  for(const id of Object.keys(table))assert.ok(shown.includes(id),`${area}: falta el acceso «${id}» (${proj}, ${view})`);
  for(const [id,want] of Object.entries(table)){
   await openArea(page,area);await press(page,`#professionalWorkspace [data-route="${id}"]:visible`);await page.waitForTimeout(700);
   if(want.startsWith('@'))assert.equal(await currentArea(page),want.slice(1),`${area}/${id} debe llevar a ${want.slice(1)}`);
   else assert.ok((await openDialogs(page)).includes(want),`${area}/${id} debe abrir ${want}; abiertos: ${await openDialogs(page)}`);
  }}
 // La solicitud de oferta existe desde el inicio; con el inventario vacío guía a crearlo.
 await openArea(page,'budget');await press(page,'#professionalWorkspace [data-route="budget-site-visit"]');
 await page.locator('#siteVisitDialog').getByText('Inventario vacío',{exact:true}).waitFor();
 await noCJK(page,`Presupuestar (${proj}, ${view})`);
 assert.deepEqual(errors,[]);
});

for(const view of ['escritorio','movil'])
test(`Corte 1 · Home → banda → Blueprint/Despiece → ficha P8/P9 → vista 3D → visor (${view})`,{timeout:300000},async t=>{
 const {page,errors}=await boot(t,view,'ejemplo');
 for(const [route,code,open] of [['studio-presentar-blueprint','P8','Abrir Blueprint'],['studio-presentar-despiece','P9','Abrir Despiece']]){
  await closeAll(page);await page.evaluate(()=>FloorPlanGuide?.openWelcome?.()||document.getElementById('welcomeBtn')?.click());await page.waitForSelector('#welcomeDialog[open]');
  const tog=page.locator('#welcomeDialog [data-route="studio-presentar"]');await tog.scrollIntoViewIfNeeded();
  if(await tog.getAttribute('aria-expanded')!=='true')await press(page,'#welcomeDialog [data-route="studio-presentar"]');
  const item=page.locator(`#welcomeDialog [data-route="${route}"]`);await item.waitFor();
  const hint=(await item.textContent()).trim();assert.ok(!/laboratorio|aún no integrado/i.test(hint),`la banda no debe anunciar ${code} como laboratorio: «${hint}»`);
  await press(page,`#welcomeDialog [data-route="${route}"]`);
  await page.waitForFunction(()=>!document.getElementById('welcomeDialog').open);assert.equal(await currentArea(page),'deliver');
  const m=code==='P8'?'blueprint':'despiece';await page.locator(`#professionalWorkspace [data-entrega-code="${code}"]`).waitFor();
  const go=page.locator(`#bpdpOpen-${m}`),need=page.locator(`#bpdpOpen3d-${m}`);
  await Promise.race([go.waitFor(),need.waitFor()]);
  if(!await go.count()){assert.match(await page.locator(`#bpdpState-${m}`).textContent(),/Requiere la vista 3D/,`${code} en 2D anuncia su requisito`);
   await need.scrollIntoViewIfNeeded();await need.click();await go.waitFor({timeout:90000});}
  assert.equal((await go.textContent()).trim(),open);
  await go.scrollIntoViewIfNeeded();await go.click();
  await page.waitForSelector('dialog.bpdp-host[open]',{state:'attached',timeout:90000}).catch(async e=>{throw Error(`${code}: el visor no se abrió · estado «${await page.locator(`#bpdpState-${m}`).textContent().catch(()=>'')}» · diálogos ${await openDialogs(page)} · errores ${errors}`);});await page.waitForTimeout(1500);
  if(SHOTS)await page.screenshot({path:path.join(SHOTS,`banda-${code}-${view}.png`)});
  await noCJK(page,`${code} (${view})`);
  // El visor se cierra por su propia salida (como «Volver»), no forzando el diálogo: así libera la escena y el retorno.
  await page.evaluate(()=>window.BPDP.close());await page.waitForFunction(()=>!document.querySelector('dialog.bpdp-host[open]'));
 }
 assert.deepEqual(errors,[]);
});

for(const view of ['escritorio','movil'])
test(`Corte 1 · Reformas: «Alternativas de reforma A/B/C» abre A/B/C y «Comparar distribuciones» conserva T2 (${view})`,{timeout:240000},async t=>{
 const {page,errors}=await boot(t,view,'ejemplo');
 const home=async()=>{await closeAll(page);await page.evaluate(()=>FloorPlanGuide?.openWelcome?.()||document.getElementById('welcomeBtn')?.click());await page.waitForSelector('#welcomeDialog[open]');
  const r=page.locator('#welcomeAudience-renovation');await r.scrollIntoViewIfNeeded();if(await r.getAttribute('aria-pressed')!=='true')await press(page,'#welcomeAudience-renovation');};
 await home();
 const steps=await page.locator('#welcomeDialog .welcome-work-step strong').allTextContents();
 assert.ok(steps.includes('Alternativas de reforma A/B/C'),`el recorrido de Reformas debe ofrecer A/B/C: ${steps}`);
 assert.ok(steps.includes('Comparar distribuciones'),`la comparación de distribuciones conserva su entrada: ${steps}`);
 await press(page,'#welcomeDialog [aria-label="Abrir: Alternativas de reforma A/B/C"]');
 await page.waitForSelector('#moodboardDialog[open]');
 assert.equal(await page.locator('#moodboardDialog details.mb-alternatives').evaluate(d=>d.open),true,'Material board se abre con A/B/C desplegado');
 if(SHOTS)await page.screenshot({path:path.join(SHOTS,`reformas-abc-${view}.png`)});
 await home();await press(page,'#welcomeDialog [aria-label="Abrir: Comparar distribuciones"]');
 await page.waitForFunction(()=>!document.getElementById('welcomeDialog').open);assert.equal(await currentArea(page),'deliver');
 await page.locator('#professionalWorkspace [data-entrega-code="T2"]').waitFor();
 await noCJK(page,`Reformas (${view})`);assert.deepEqual(errors,[]);
});

for(const view of ['escritorio','movil'])
test(`Corte 1 · P7 sin revisiones: la entrega de reforma explica qué falta y abre A/B/C (${view})`,{timeout:240000},async t=>{
 const {page,errors}=await boot(t,view,'ejemplo');
 await openArea(page,'deliver');
 const b=page.locator('#professionalWorkspace [data-entrega-code="P7"] [data-route="client-renovation"]');await b.scrollIntoViewIfNeeded();
 assert.equal(await b.isVisible(),true,'P7 muestra la entrega de reforma desde el inicio');
 await press(page,'#professionalWorkspace [data-entrega-code="P7"] [data-route="client-renovation"]');
 const dlg=page.locator('#renovationDelivery[open]');await dlg.waitFor();
 await dlg.getByText('Guarda una revisión de una opción en Material board.').waitFor();
 assert.equal(await dlg.locator('select').first().isDisabled(),true,'sin revisiones no se elige revisión');
 assert.equal(await dlg.locator('input[type=file]').first().isDisabled(),true,'sin revisiones no se importa respuesta');
 if(SHOTS)await page.screenshot({path:path.join(SHOTS,`p7-sin-revisiones-${view}.png`)});
 await dlg.getByRole('button',{name:'Preparar alternativas A/B/C'}).click();
 await page.waitForSelector('#moodboardDialog[open]');
 await noCJK(page,`P7 (${view})`);assert.deepEqual(errors,[]);
});
