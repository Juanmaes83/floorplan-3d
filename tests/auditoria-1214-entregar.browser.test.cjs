// Auditoría UI-UX 14/12/2026 · corte 4 · puntos 10 y 11: Entregar ordenado por TAREAS del profesional.
// 1 Documentar el estado actual · 2 Presentar la propuesta · 3 Comparar y pedir una decisión · 4 Preparar la entrega final,
// y las herramientas aparte. Cada tarea dice qué recibe el cliente («Recibe: …») y ofrece «Siguiente», que lleva el foco
// a la ficha pendiente SIN ejecutarla. Nueva ficha B6 «Alternativas de reforma A/B/C» (vacía, con opciones y con una
// revisión guardada). P7 distingue el HTML descargado, la vista del cliente y el enlace publicado. ES y EN, escritorio y
// móvil, teclado y toque; proyecto vacío, borrador (ejemplo) y revisión lista; nunca chino visible; el modelo no cambia.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const three=require('./helpers/three-module.cjs'),root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const ORDER=['documentation','experience','coordination','final','tools'];
const L={es:{titles:['Documentar el estado actual','Presentar la propuesta','Comparar y pedir una decisión','Preparar la entrega final','Herramientas de trabajo y ejemplos (no son para el cliente)'],
  recibe:/^Recibe: /,next:/^Siguiente: .+ · [A-Z]\d+$/,ready:'Todo listo en esta tarea',filters:['Todo','Estado actual','Propuesta','Decisión','Entrega final','Herramientas'],
  b6:'Alternativas de reforma A/B/C',b6need:'Necesita opciones A/B/C',b6ready:/^3 opciones listas · A, B, C$/,prep:'Preparar alternativas A/B/C',openAlt:'Abrir alternativas A/B/C',compare:'Comparar revisiones'},
 en:{titles:['Document the current state','Present the proposal','Compare and ask for a decision','Prepare the final delivery','Working tools and examples (not for the client)'],
  recibe:/^They receive: /,next:/^Next: .+ · [A-Z]\d+$/,ready:'Everything ready in this task',filters:['All','Current state','Proposal','Decision','Final delivery','Tools'],
  b6:'Renovation alternatives A/B/C',b6need:'Needs options A/B/C',b6ready:/^3 options ready · A, B, C$/,prep:'Prepare alternatives A/B/C',openAlt:'Open alternatives A/B/C',compare:'Compare revisions'}};

async function boot(t,{view='escritorio',lang='es',mode='ejemplo',downloads=false,with3d=false}={}){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,acceptDownloads:downloads,locale:lang==='en'?'en-US':'es-ES'});t.after(()=>context.close());
 const external=[];await context.route('**/*',r=>{if(r.request().url().startsWith(url))return r.continue();external.push(r.request().url());return r.abort();});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
 // three por CDN (vista del cliente): con THREE_LOCAL_DIR se sirve la copia vendorizada, como en auditoria-1214-rutas.
 if(with3d)await page.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('no cdn')))});}catch{await r.abort();}});
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');
 if(mode==='ejemplo'){await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanApp?.project?.rooms?.length>0);}
 else await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanRoomUI.createBlankProject();});
 await deliver(page);return {page,errors,external};}
async function deliver(page){await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open('deliver');});
 await page.waitForFunction(()=>document.querySelector('#professionalWorkspace [data-entrega-code="B6"][data-perla-estado]')&&document.querySelector('#professionalWorkspace [data-group="final"]>.perla-group-next'));}
const groups=page=>page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .professional-index [data-group]')].filter(g=>g.querySelector(':scope>h2')).map(g=>{const n=g.querySelector(':scope>.perla-group-next');
 return {key:g.dataset.group,title:g.querySelector(':scope>h2').textContent.trim(),sub:g.querySelector(':scope>.perla-group-sub')?.textContent||'',visible:g.checkVisibility(),
  next:n?{text:n.textContent,code:n.dataset.code,disabled:n.disabled,tone:n.dataset.tone}:null,codes:[...g.querySelectorAll('[data-entrega-code]')].map(c=>c.dataset.entregaCode)};}));
const card=(page,code)=>page.evaluate(code=>{const c=document.querySelector(`#professionalWorkspace .professional-index [data-entrega-code="${code}"]`);
 return {title:c.querySelector('h3')?.textContent.trim(),pill:c.dataset.perlaPill,estado:c.dataset.perlaEstado,state:c.querySelector('.perla-pill')?.textContent.trim(),
  go:[...c.querySelectorAll('.perla-go')].filter(b=>b.checkVisibility()).map(b=>({t:b.textContent.trim(),r:b.dataset.route||''}))};},code);
const noCJK=async(page,where)=>assert.ok(!CJK.test(await page.evaluate(()=>document.body.innerText)),'texto en chino visible en '+where);
const model=page=>page.evaluate(()=>JSON.stringify(FloorPlanApp.project));
const openDialogs=page=>page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id));
async function press(page,locator){await locator.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await locator.tap();else await locator.click();}
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,name+'.png')});};

for(const lang of ['es','en'])for(const view of ['escritorio','movil'])
test(`Corte 4 · cuatro tareas en orden, «Recibe:», «Siguiente» y filtros (${lang}, ${view})`,{timeout:180000},async t=>{
 const {page,errors,external}=await boot(t,{view,lang});const T=L[lang],before=await model(page);
 const g=await groups(page);
 assert.deepEqual(g.map(x=>x.key),ORDER,'orden de las tareas');assert.deepEqual(g.map(x=>x.title),T.titles,'títulos de las tareas');
 for(const x of g.slice(0,4)){assert.match(x.sub,T.recibe,x.key+' dice qué recibe el cliente');assert.ok(x.next,x.key+' tiene «Siguiente»');
  if(x.next.disabled)assert.equal(x.next.text,T.ready);else{assert.match(x.next.text,T.next,x.key+': '+x.next.text);assert.ok(x.codes.includes(x.next.code),x.key+' apunta a una ficha propia');}}
 assert.equal(g[4].next,null,'las herramientas no son una tarea para el cliente');
 // Contenido de cada tarea (las claves internas no cambian; cambian el nombre, el orden y lo que contiene).
 const by=Object.fromEntries(g.map(x=>[x.key,x.codes]));
 for(const c of ['D1','D2','D3','S1','D4'])assert.ok(by.documentation.includes(c),'estado actual: '+c);
 for(const c of ['P1','P2','R1','P5','P8','P9'])assert.ok(by.experience.includes(c),'propuesta: '+c);
 assert.deepEqual(by.coordination,['B6','P10','S2'],'decisión: B6, P10 y S2');assert.deepEqual(by.final,['P7','D5'],'entrega final: P7 y D5');
 for(const c of ['T1','T2','P13'])assert.ok(by.tools.includes(c),'herramientas: '+c);
 // Borrador (ejemplo sin opciones): la decisión empieza por B6, que falta; P7 aún no tiene las vistas.
 assert.equal(g[2].next.code,'B6');assert.equal(g[2].next.tone,'req');assert.equal(g[3].next.code,'P7');
 // En inglés el botón no hereda el título en español del módulo BPDP.
 for(const x of g)if(x.next)assert.ok(!/planta, cotas|cómo se separa/.test(x.next.text),'«Siguiente» traducido: '+x.next.text);
 // Decisión 1 (14/12): P7 sin vistas no dice «Listo para enviar»: nombra lo que falta y sigue pudiéndose enviar.
 const p7=await card(page,'P7');assert.match(p7.state,lang==='es'?/^Faltan: .*vistas.* · se puede enviar sin ellas$/:/^Missing: .*views.* · it can be sent without them$/,p7.state);
 assert.equal(p7.pill,'pend','P7 incompleto no se pinta como listo');
 // Decisión 2 (14/12): las fichas BPDP siguen el idioma; en español el texto es el de siempre.
 const [p8,p9]=[await card(page,'P8'),await card(page,'P9')];
 if(lang==='es'){assert.equal(p8.title,'Blueprint 3D · planta, cotas, alzados y secciones');assert.equal(p9.title,'Despiece 3D · cómo se separa y se monta');}
 else{assert.equal(p8.title,'Blueprint 3D · plan, dimensions, elevations and sections');assert.equal(p9.title,'Exploded 3D · how it comes apart and goes together');
  for(const c of [p8,p9])assert.ok(!/[áéíóúñ]|Abrir|lámina|vídeo/i.test(c.state+' '+c.go.map(x=>x.t).join(' ')),'BPDP en inglés: '+c.state+' | '+c.go.map(x=>x.t));}
 if(SHOTS){for(const c of ['P8','P7']){await page.locator(`#professionalWorkspace .professional-index [data-entrega-code="${c}"]`).scrollIntoViewIfNeeded();await shot(page,`entregar-${c.toLowerCase()}-${lang}-${view}`);}}
 // Filtros por tarea: «Decisión» deja solo la tercera tarea; «Todo» las devuelve.
 const filters=page.locator('#professionalWorkspace .professional-delivery-filters button');
 assert.deepEqual(await filters.allTextContents(),T.filters);
 await press(page,filters.filter({hasText:T.filters[3]}));
 assert.deepEqual((await groups(page)).filter(x=>x.visible).map(x=>x.key),['coordination']);
 await shot(page,`entregar-decision-${lang}-${view}`);
 await press(page,filters.filter({hasText:T.filters[0]}));
 assert.deepEqual((await groups(page)).filter(x=>x.visible).map(x=>x.key),ORDER);
 await page.locator('#professionalWorkspace [data-group="documentation"]>h2').scrollIntoViewIfNeeded();await shot(page,`entregar-tareas-${lang}-${view}`);
 await noCJK(page,'Entregar '+lang+' '+view);
 assert.equal(await model(page),before,'ordenar y filtrar no cambia el proyecto');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'sin desbordamiento horizontal');
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
});

for(const view of ['escritorio','movil'])
test(`Corte 4 · «Siguiente» enfoca la ficha pendiente sin abrir nada, con ratón, toque y teclado (${view})`,{timeout:180000},async t=>{
 const {page,errors}=await boot(t,{view});const before=await model(page);
 for(const key of ['documentation','experience','coordination','final']){
  const n=page.locator(`#professionalWorkspace [data-group="${key}"]>.perla-group-next`),code=await n.getAttribute('data-code');if(await n.isDisabled())continue;
  await press(page,n);
  await page.waitForFunction(code=>document.activeElement?.closest('[data-entrega-code]')?.dataset.entregaCode===code,code);
  assert.deepEqual(await openDialogs(page),[],key+': «Siguiente» no abre ningún diálogo');
  assert.equal(await page.evaluate(()=>FloorPlanProfessionalUI.area),'deliver',key+': sigue en Entregar');
  assert.ok(await page.evaluate(()=>{const r=document.activeElement.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;}),key+': la ficha queda a la vista');}
 if(view==='escritorio'){
  // Teclado: Intro sobre «Siguiente» de la entrega final lleva el foco a P7; Intro otra vez sí ejecuta su acción principal.
  const n=page.locator('#professionalWorkspace [data-group="final"]>.perla-group-next');await n.focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.activeElement?.closest('[data-entrega-code]')?.dataset.entregaCode==='P7');
  assert.deepEqual(await openDialogs(page),[]);
  assert.ok(await page.evaluate(()=>{const s=getComputedStyle(document.activeElement);return s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2;}),'foco visible');}
 assert.equal(await model(page),before,'«Siguiente» no cambia el proyecto');assert.deepEqual(errors,[]);
});

for(const lang of ['es','en'])
test(`Corte 4 · B6 vacía, con opciones A/B/C y con una revisión guardada (${lang})`,{timeout:240000},async t=>{
 const {page,errors}=await boot(t,{lang});const T=L[lang];
 let b6=await card(page,'B6');
 assert.equal(b6.title,T.b6);assert.equal(b6.state,T.b6need);assert.equal(b6.estado,'req');
 assert.deepEqual(b6.go.map(g=>g.r),['renovation-alternatives','renovation-compare']);assert.deepEqual(b6.go.map(g=>g.t),[T.prep,T.compare]);
 // Comparar sin revisiones: el Material board dice qué falta (no se inventa una comparación).
 await page.locator('#professionalWorkspace [data-entrega-code="B6"] [data-route="renovation-compare"]').click();await page.locator('#moodboardDialog[open] .mb-alternatives[open]').waitFor();
 if(lang==='es')assert.match(await page.locator('#moodboardDialog .mb-alternatives').innerText(),/Para comparar hacen falta dos revisiones guardadas/);
 await deliver(page);
 // Preparar → Material board con las alternativas abiertas → «Crear opciones A, B y C».
 await page.locator('#professionalWorkspace [data-entrega-code="B6"] [data-route="renovation-alternatives"]').click();
 const panel=page.locator('#moodboardDialog[open] .mb-alternatives[open]');await panel.waitFor();
 await panel.getByRole('button',{name:lang==='es'?'Crear opciones A, B y C':'Create options A, B and C'}).click();
 await panel.getByRole('button',{name:lang==='es'?'Opción B':'Option B',exact:true}).waitFor();
 await deliver(page);
 b6=await card(page,'B6');assert.match(b6.state,T.b6ready);assert.equal(b6.estado,'ok');assert.equal(b6.go[0].t,T.openAlt);
 let g=await groups(page);assert.notEqual(g.find(x=>x.key==='coordination').next.code,'B6','con opciones, la decisión avanza a la ficha siguiente');
 // Revisión lista: se abre la opción A, se guarda su revisión y B6 sigue lista; «Abrir alternativas» vuelve a la opción en edición.
 await page.locator('#professionalWorkspace [data-entrega-code="B6"] [data-route="renovation-alternatives"]').click();await panel.waitFor();
 const start=await page.evaluate(()=>FloorPlanApp.entryId);
 await panel.getByRole('button',{name:lang==='es'?'Opción A':'Option A',exact:true}).click();await page.waitForFunction(s=>FloorPlanApp.entryId!==s,start);
 const panel2=page.locator('#moodboardDialog[open] .mb-alternatives[open]');await panel2.waitFor();
 await panel2.getByRole('button',{name:lang==='es'?'Guardar revisión de esta opción':'Save revision of this option'}).click();
 await panel2.locator('.mb-revisions details').first().waitFor();
 await deliver(page);b6=await card(page,'B6');assert.match(b6.state,T.b6ready);assert.equal(b6.estado,'ok');
 await page.locator('#professionalWorkspace [data-group="coordination"]>h2').scrollIntoViewIfNeeded();await shot(page,`entregar-b6-lista-${lang}`);
 await noCJK(page,'B6 '+lang);assert.deepEqual(errors,[]);
});

test('Corte 4 · P7 distingue el HTML descargado, la vista del cliente y el enlace publicado',{timeout:240000},async t=>{
 const {page,errors,external}=await boot(t,{downloads:true,with3d:true});
 const p7=await card(page,'P7');const routes=Object.fromEntries(p7.go.map(g=>[g.r,g.t]));
 assert.equal(routes['client-file'],'Descargar archivo para el cliente');assert.equal(routes['client-view'],'Ver como cliente');assert.equal(routes['client-link'],'Publicar enlace para el cliente');
 const scope=page.locator('#professionalWorkspace [data-entrega-code="P7"]');
 // 1 · HTML sin conexión: se descarga en este equipo y el estado dice cuánto ocupa y su versión.
 const dl=page.waitForEvent('download',{timeout:90000});await scope.locator('[data-route="client-file"]').click();
 assert.match((await dl).suggestedFilename(),/\.html$/);await page.waitForFunction(()=>/Archivo descargado \(/.test(document.querySelector('#professionalWorkspace [data-entrega-code="P7"] [role=status]')?.textContent||''),null,{timeout:90000});
 // 2 · Enlace publicado: abre su diálogo y no publica nada sin confirmación ni código.
 await scope.locator('[data-route="client-link"]').click();await page.locator('#shareLinkDialog[open]').waitFor();
 assert.equal(await page.locator('#shareLinkToken').inputValue(),'','el código no viene relleno');
 await page.locator('#shareLinkClose').click();
 // 3 · Vista del cliente: una vista previa privada, que dice expresamente que no se ha publicado nada.
 await scope.locator('[data-route="client-view"]').click();
 await page.waitForFunction(()=>/Vista previa abierta\. No se ha publicado nada\./.test(document.body.innerText),null,{timeout:60000});
 assert.deepEqual(await openDialogs(page),[],'la vista del cliente no es un diálogo de publicación');
 assert.deepEqual(external,[],'ningún medio publica ni contacta con un servicio externo');assert.deepEqual(errors,[]);
});

test('Corte 4 · proyecto vacío: cada tarea apunta a lo que falta y la entrega final no se da por lista',{timeout:180000},async t=>{
 const {page,errors}=await boot(t,{mode:'vacio'});const g=await groups(page);
 assert.deepEqual(g.map(x=>x.key),ORDER);
 const next=Object.fromEntries(g.filter(x=>x.next).map(x=>[x.key,x.next]));
 assert.equal(next.documentation.code,'D1','sin estancias, falta la medición');
 assert.equal(next.coordination.code,'B6');
 assert.equal(next.final.disabled,false,'P7 sin vistas ni superficies no está listo');assert.equal(next.final.code,'P7');assert.equal(next.final.tone,'pend');
 assert.ok(!['P8','P9'].includes(next.experience.code),'«Requiere la vista 3D abierta» no es una pieza que falte');
 assert.equal((await card(page,'B6')).state,L.es.b6need);
 await shot(page,'entregar-vacio-es');await noCJK(page,'Entregar vacío');assert.deepEqual(errors,[]);
});
