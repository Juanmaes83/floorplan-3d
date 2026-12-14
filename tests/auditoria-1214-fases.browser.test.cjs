// Auditoría UI-UX 14/12/2026 · corte 3 · puntos 2 y 5: «Las herramientas de cada fase» con un único destino.
// Las 37 herramientas de la banda (Home, Mi estudio y Entregar comparten el generador) tienen identificador estable y
// dicen en qué área viven. Las que tienen una ficha canónica (Localización, Catastro, Exterior, Presupuesto,
// Planificación, Variantes de distribución) llevan a esa ficha y pulsan su control: el resultado es el mismo diálogo, y
// al cerrarlo la persona sigue en el área, con su semáforo. ES y EN, escritorio y móvil, foco de teclado, sin chino.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[㐀-鿿豈-﫿]/;
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const WHERE={es:/^En (Diseñar|Analizar|Presupuestar|Entregar|Mi estudio)( · [A-Z]\d+)?$/,en:/^In (Design|Analyze|Budget|Deliver|My studio)( · [A-Z]\d+)?$/};
const FASES=['imaginar','disenar','construir','presentar','recorrer'];
async function boot(t,view,lang){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-US':'es-ES'});t.after(()=>context.close());
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');return {page,errors};}
const noCJK=async(page,where)=>{assert.ok(!CJK.test(await page.evaluate(()=>document.body.innerText)),`texto en chino visible en ${where}`);};
async function press(page,sel){const b=page.locator(sel).first();await b.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await b.tap();else await b.click();}
const home=async page=>{await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 await page.evaluate(()=>FloorPlanGuide?.openWelcome?.()||document.getElementById('welcomeBtn')?.click());await page.waitForSelector('#welcomeDialog[open]');};
async function openPhase(page,scope,fase){const tog=`${scope} [data-route="studio-${fase}"]`;await page.locator(tog).first().scrollIntoViewIfNeeded();
 if(await page.locator(tog).first().getAttribute('aria-expanded')!=='true')await press(page,tog);}
const currentArea=page=>page.evaluate(()=>window.FloorPlanProfessionalUI?.area||'');
const openDialogs=page=>page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id));

for(const lang of ['es','en'])for(const view of ['escritorio','movil'])
test(`Corte 3 · las 37 herramientas tienen identificador único y dicen dónde se abren (${lang}, ${view})`,{timeout:180000},async t=>{
 const {page,errors}=await boot(t,view,lang);
 const scope='#welcomeDialog [data-module="studio-vision"]';
 const tools=await page.locator(`${scope} .studio-opcion`).evaluateAll(n=>n.map(b=>({id:b.dataset.route||'',where:b.querySelector('.studio-opcion-donde')?.textContent.trim()||''})));
 assert.equal(tools.length,37,'no se pierde ninguna herramienta');
 assert.ok(tools.every(x=>/^studio-(imaginar|disenar|construir|presentar|recorrer)-[a-z0-9-]+$/.test(x.id)),'identificador estable por fase');
 assert.equal(new Set(tools.map(x=>x.id)).size,37,'sin identificadores repetidos');
 for(const x of tools)assert.match(x.where,WHERE[lang],`${x.id}: «${x.where}»`);
 // Variantes de distribución: el nombre ya no se confunde con las alternativas A/B/C de reforma.
 await openPhase(page,scope,'disenar');
 assert.match(await page.locator(`${scope} [data-route="studio-disenar-variantes"] b`).textContent(),lang==='es'?/^Variantes de distribución$/:/^Layout variants$/);
 // Teclado: la herramienta enfocada muestra un anillo visible (antes «all:unset» lo quitaba).
 await page.keyboard.press('Tab');await page.locator(`${scope} [data-route="studio-disenar-redistribuir"]`).focus();
 const ring=await page.locator(`${scope} [data-route="studio-disenar-redistribuir"]`).evaluate(b=>({v:b.matches(':focus-visible'),s:getComputedStyle(b).outlineStyle,w:getComputedStyle(b).outlineWidth}));
 assert.ok(ring.v&&ring.s==='solid'&&ring.w==='3px',`anillo de foco visible: ${JSON.stringify(ring)}`);
 if(SHOTS){await page.locator(`${scope} [data-route="studio-disenar-variantes"]`).scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOTS,`banda-disenar-${lang}-${view}.png`)});}
 await noCJK(page,`banda (${lang}, ${view})`);assert.deepEqual(errors,[]);
});

// Destino canónico: área y diálogo esperados.
const CANON=[['construir','studio-construir-localizacion','analyze','siteReportDialog'],['construir','studio-construir-catastro','analyze','territoryDialog'],
 ['disenar','studio-disenar-exterior','analyze','territoryDialog'],['construir','studio-construir-presupuesto','budget','budgetDialog'],
 ['construir','studio-construir-planificacion','budget','planDialog']];
for(const view of ['escritorio','movil'])
test(`Corte 3 · Home → banda → ficha canónica → mismo diálogo y, al cerrarlo, el área (${view})`,{timeout:300000},async t=>{
 const {page,errors}=await boot(t,view,'es');
 await page.locator('#welcomeExample').click();await page.waitForTimeout(900);
 for(const [fase,id,area,dialog] of CANON){
  await home(page);const scope='#welcomeDialog [data-module="studio-vision"]';await openPhase(page,scope,fase);
  await press(page,`${scope} [data-route="${id}"]`);
  await page.waitForFunction(d=>document.getElementById(d)?.open,dialog,{timeout:15000}).catch(async()=>{throw Error(`${id}: esperaba ${dialog}; abiertos ${await openDialogs(page)}`);});
  assert.equal(await currentArea(page),area,`${id} vive en ${area}`);
  if(SHOTS&&id==='studio-construir-presupuesto')await page.screenshot({path:path.join(SHOTS,`banda-presupuesto-${view}.png`)});
  await page.evaluate(d=>document.getElementById(d).close(),dialog);await page.waitForTimeout(300);
  assert.equal(await page.locator('#professionalWorkspace').isVisible(),true,`${id}: al cerrar, la persona sigue en ${area}`);
  assert.equal(await currentArea(page),area);
 }
 // Variantes de distribución: lleva a T2 en Entregar (o, si la ficha no ofrece la ruta, a la biblioteca de siempre).
 await home(page);const scope='#welcomeDialog [data-module="studio-vision"]';await openPhase(page,scope,'disenar');
 await press(page,`${scope} [data-route="studio-disenar-variantes"]`);
 await page.waitForFunction(()=>!document.getElementById('welcomeDialog').open);
 await noCJK(page,`banda → fichas (${view})`);assert.deepEqual(errors,[]);
});

// La banda de Entregar usa el mismo generador: mismas etiquetas de destino.
for(const lang of ['es','en'])
test(`Corte 3 · Entregar muestra la misma banda con sus destinos (${lang})`,{timeout:180000},async t=>{
 const {page,errors}=await boot(t,'escritorio',lang);
 await page.locator('#welcomeExample').click();await page.waitForTimeout(900);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open('deliver');});
 const scope='#professionalWorkspace [data-module="studio-vision"]';await page.locator(scope).first().waitFor({state:'attached'});
 const tools=await page.locator(`${scope} .studio-opcion`).evaluateAll(n=>n.map(b=>({id:b.dataset.route||'',where:b.querySelector('.studio-opcion-donde')?.textContent.trim()||''})));
 assert.equal(tools.length,37);for(const x of tools)assert.match(x.where,WHERE[lang],`${x.id}: «${x.where}»`);
 await noCJK(page,`Entregar (${lang})`);assert.deepEqual(errors,[]);
});
