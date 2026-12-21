// Auditoría UI-UX 14/12/2026 · corte 2 · puntos 1, 6 y 7: jerarquía Perla (#783B4B) y Hero.
// Comprueba el COLOR CALCULADO de cada acción principal (no la clase), su foco por teclado, el pulsado y, en escritorio,
// el paso del cursor; que el Hero nombra su acción igual que la entrada que ejecuta; la visita por estado (iniciar o
// continuar); P7 sin revisiones (selector de archivo en el idioma de RUBIK, acción principal vino, Asistente sin tapar el
// pie) y «Crear opciones A, B y C» en Material board. ES y EN, escritorio 1440×900 y móvil 390×844. Nunca chino visible.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const WINE='rgb(120, 59, 75)',HOVER='rgb(106, 51, 66)',PRESSED='rgb(90, 43, 56)';
const CJK=/[㐀-鿿豈-﫿]/;
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const T={
 es:{example:'Probar el ejemplo',start:'Iniciar visita de obra',resume:'Continuar visita',prepare:'Preparar alternativas A/B/C',choose:'Elegir archivo JSON',none:'Ningún archivo elegido',empty:'Guarda una revisión de una opción en Material board.',create:'Crear opciones A, B y C'},
 en:{example:'Try the example',start:'Start site visit',resume:'Resume visit',prepare:'Prepare alternatives A/B/C',choose:'Choose JSON file',none:'No file chosen',empty:'Save an option revision in Material board.',create:'Create options A, B and C'}};
async function boot(t,view,lang){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-US':'es-ES'});t.after(()=>context.close());
 // Sin red externa: la jerarquía y los textos no dependen del CDN (los visores 3D se prueban en el corte 1).
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');return {page,errors};}
const bg=(page,sel)=>page.locator(sel).first().evaluate(b=>getComputedStyle(b).backgroundColor);
const noCJK=async(page,where)=>{assert.ok(!CJK.test(await page.evaluate(()=>document.body.innerText)),`texto en chino visible en ${where}`);};
async function press(page,sel){const b=page.locator(sel).first();await b.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await b.tap();else await b.click();}
// Foco por teclado: Tab activa la modalidad de teclado; el foco se lleva después al botón y se lee su anillo.
async function focusRing(page,sel){await page.keyboard.press('Tab');await page.locator(sel).first().focus();
 return page.locator(sel).first().evaluate(b=>{const s=getComputedStyle(b);return {visible:b.matches(':focus-visible'),color:s.outlineColor,width:s.outlineWidth};});}
// Pulsado sin completar el clic: el botón se suelta fuera, así la acción no se ejecuta y el recorrido sigue igual.
async function pressed(page,sel){const b=page.locator(sel).first();await b.evaluate(e=>e.scrollIntoView({block:'center'}));const box=await b.boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();const c=await bg(page,sel);
 await page.mouse.move(2,2);await page.mouse.up();await page.evaluate(()=>getSelection()?.removeAllRanges());return c;}
async function checkPrimary(page,sel,view,where){
 assert.equal(await bg(page,sel),WINE,`${where}: la acción principal es vino`);
 assert.equal(await page.locator(sel).first().evaluate(b=>getComputedStyle(b).color),'rgb(255, 255, 255)',`${where}: texto blanco`);
 const ring=await focusRing(page,sel);assert.ok(ring.visible&&ring.color===WINE&&ring.width==='3px',`${where}: anillo de foco vino de 3 px (${JSON.stringify(ring)})`);
 if(view==='escritorio'){await page.locator(sel).first().evaluate(e=>e.scrollIntoView({block:'center'}));await page.locator(sel).first().hover({force:true});assert.equal(await bg(page,sel),HOVER,`${where}: cursor encima`);
  assert.equal(await pressed(page,sel),PRESSED,`${where}: pulsado`);}}

for(const lang of ['es','en'])for(const view of ['escritorio','movil'])
test(`Corte 2 · Hero y visita: una acción principal vino, con el mismo nombre que su entrada (${lang}, ${view})`,{timeout:180000},async t=>{
 const {page,errors}=await boot(t,view,lang),L=T[lang];
 // Punto 6: el Hero dice lo mismo que la entrada que ejecuta; la acción secundaria no compite en color.
 assert.equal((await page.locator('#welcomeHeroPrimary').textContent()).trim(),L.example);
 assert.equal((await page.locator('#welcomeExample strong').textContent()).trim(),L.example);
 assert.notEqual(await bg(page,'#welcomeHeroSecondary'),WINE,'«Ver qué puedes entregar» queda secundaria');
 // Punto 1: vino calculado, no solo la clase; design-system.css forzaba antes el petróleo.
 await checkPrimary(page,'#welcomeHeroPrimary',view,'Hero');
 if(SHOTS)await page.screenshot({path:path.join(SHOTS,`hero-${lang}-${view}.png`)});
 // Punto 7: Reformas lleva la visita de obra como acción principal; sin visita guardada, «Iniciar».
 await press(page,'#welcomeAudience-renovation');
 const visit=page.locator('#welcomeVisit');await visit.scrollIntoViewIfNeeded();
 await page.waitForFunction(t=>document.getElementById('welcomeVisit')?.textContent.trim()===t,L.start);
 await checkPrimary(page,'#welcomeVisit',view,'Visita');
 // Las tres entradas: el vino solo aparece al pasar el cursor, al recibir foco o al pulsar.
 for(const id of ['welcomeUpload','welcomeBlank','welcomeExample'])assert.notEqual(await bg(page,'#'+id),WINE,`#${id} en reposo no es vino`);
 const entry=await focusRing(page,'#welcomeUpload');assert.ok(entry.visible&&entry.color===WINE,'la entrada con foco de teclado se marca en vino');
 if(SHOTS){await visit.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOTS,`visita-${lang}-${view}.png`)});}
 await noCJK(page,`Home (${lang}, ${view})`);assert.deepEqual(errors,[]);
});

for(const view of ['escritorio','movil'])
test(`Corte 2 · la visita guardada cambia la acción principal a «Continuar visita» (${view})`,{timeout:180000},async t=>{
 const {page,errors}=await boot(t,view,'es');
 await press(page,'#welcomeAudience-renovation');await press(page,'#welcomeVisit');
 await page.locator('#svUseCurrent').click();
 await page.locator('#svForm [name=room]').fill('Cocina');await page.locator('#svForm [name=author]').fill('QA · Datos de prueba');
 await page.locator('#svSave').click();await page.locator('#svReport').waitFor();
 const dlg=page.locator('#siteVisitDialog');await dlg.locator('.sv-head button').click();await dlg.waitFor({state:'detached'});
 // Al cerrar la visita se vuelve a la bienvenida con Reformas abierto: la misma acción ya dice «Continuar visita».
 await page.waitForSelector('#welcomeDialog[open]');
 await page.waitForFunction(()=>document.getElementById('welcomeVisit')?.textContent.trim()==='Continuar visita');
 assert.equal(await bg(page,'#welcomeVisit'),WINE,'continuar sigue siendo la acción principal');
 await noCJK(page,`visita guardada (${view})`);assert.deepEqual(errors,[]);
});

for(const lang of ['es','en'])for(const view of ['escritorio','movil'])
test(`Corte 2 · P7 sin revisiones y Material board: acción principal vino y selector en el idioma de RUBIK (${lang}, ${view})`,{timeout:240000},async t=>{
 const {page,errors}=await boot(t,view,lang),L=T[lang];
 await page.locator('#welcomeExample').click();await page.waitForTimeout(900);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open('deliver');});
 await press(page,'#professionalWorkspace [data-entrega-code="P7"] [data-route="client-renovation"]');
 const dlg=page.locator('#renovationDelivery[open]');await dlg.getByText(L.empty,{exact:true}).waitFor();
 const prepare=dlg.getByRole('button',{name:L.prepare,exact:true});await prepare.waitFor();
 const sel='#renovationDelivery .btn.perla-wine-primary';
 assert.equal(await dlg.locator('.btn.perla-wine-primary').count(),1,'una sola acción principal en P7');
 assert.equal((await page.locator(sel).textContent()).trim(),L.prepare);
 await checkPrimary(page,sel,view,'P7 · preparar');
 // «Descargar» sigue visible pero deshabilitada y sin vino; el selector de archivo habla el idioma de RUBIK.
 const save=dlg.locator('button.btn').filter({hasText:lang==='es'?'Descargar opción':'Download option'});
 assert.equal(await save.isDisabled(),true);assert.notEqual(await bg(page,'#renovationDelivery button.btn:disabled'),WINE);
 const choose=dlg.getByRole('button',{name:L.choose,exact:true});assert.equal(await choose.isDisabled(),true,'sin revisiones no se importa respuesta');
 await dlg.getByText(L.none,{exact:true}).waitFor();
 const input=await dlg.locator('input[type=file]').boundingBox();assert.ok(!input||input.width<=1,'el control nativo («Choose File») no se ve');
 // El acceso al Asistente va al final del contenido (no flota sobre el pie del diálogo).
 const overlap=await page.evaluate(()=>{const a=document.getElementById('assistantAccess'),d=document.getElementById('renovationDelivery');if(!a||!d.contains(a))return 'sin acceso';
  const r=a.getBoundingClientRect();return [...d.querySelectorAll('button,select')].filter(b=>!a.contains(b)).some(b=>{const q=b.getBoundingClientRect();return q.width&&!(q.right<=r.left||q.left>=r.right||q.bottom<=r.top||q.top>=r.bottom);});});
 assert.notEqual(overlap,true,'el Asistente no tapa ningún control de P7');
 if(SHOTS)await page.screenshot({path:path.join(SHOTS,`p7-${lang}-${view}.png`)});
 await noCJK(page,`P7 (${lang}, ${view})`);
 // Material board · Alternativas de reforma: «Crear opciones A, B y C» es la única acción del bloque y va en vino.
 if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await prepare.tap();else await prepare.click();
 await page.waitForSelector('#moodboardDialog[open] details.mb-alternatives[open]');
 const create='#moodboardDialog details.mb-alternatives .btn.perla-wine-primary';
 assert.equal((await page.locator(create).textContent()).trim(),L.create);
 await checkPrimary(page,create,view,'Material board · crear A/B/C');
 if(SHOTS){await page.locator(create).scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOTS,`material-board-${lang}-${view}.png`)});}
 await noCJK(page,`Material board (${lang}, ${view})`);assert.deepEqual(errors,[]);
});
