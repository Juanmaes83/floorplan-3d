'use strict';
// Auditoría UI-UX 14/12/2026 · corte 5 (punto 12): espacio visual de edición por estancia («Productos por zona · 3D»).
// El lienzo va arriba con su barra (planta/3D, general/detalle, girar), la leyenda dice qué se puede seleccionar (suelo, paredes,
// franjas, muebles, huecos) y qué falta si la geometría es parcial, y el inspector empieza por la selección: acabado y procedencia,
// propuesta de color, ficha y partida. «Estado actual · A · B · C» cambia de opción con la misma cámara y guarda la revisión.
// ES y EN, escritorio y móvil, ratón, toque y teclado; baño, salón, dormitorio, pasillo, terraza, las 13 estancias y una planta
// incompleta. Material board conserva paleta, 360°, ejemplo 360°, alternativas y Render IA de la revisión guardada.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const three=require('./helpers/three-module.cjs'),root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']});
 if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[㐀-鿿豈-﫿]/;
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const L={es:{kinds:{floor:'Suelo',wall:'Pared',furniture:'Mueble',opening:'Hueco'},chips:/^(Suelo|Paredes|Franjas|Zonas de suelo|Muebles|Huecos) · \d+$/,zoom:'Acercar a la selección',overview:'Vista general',plan:'Ver en planta',view3d:'Ver en 3D',
  current:'Estado actual',create:'Crear opciones A, B y C',optA:'Opción A',save:'Guardar revisión de esta opción',saved:/^Revisión guardada en este navegador · 1 guardada en esta opción$/,finish:'Acabado actual',source:/Procedencia: material del proyecto/,
  partial:/Solo los tramos vinculados al plano/,noWalls:/no tiene paredes vinculadas/,noFloor:/El suelo no se puede dibujar/,noCanvas:/No hay geometría suficiente para el lienzo/,listOnly:'No se puede dibujar en el lienzo: se edita desde la lista.'},
 en:{kinds:{floor:'Floor',wall:'Wall',furniture:'Furniture',opening:'Opening'},chips:/^(Floor|Walls|Bands|Floor zones|Furniture|Openings) · \d+$/,zoom:'Zoom to selection',overview:'Overview',plan:'Plan view',view3d:'3D view',
  current:'Current state',create:'Create options A, B and C',optA:'Option A',save:'Save revision of this option',saved:/^Revision saved in this browser · 1 saved for this option$/,finish:'Current finish',source:/Source: project material/,
  partial:/Only wall segments linked to the plan/,noWalls:/no walls linked to the plan/,noFloor:/The floor cannot be drawn/,noCanvas:/Not enough geometry for the canvas/,listOnly:'Cannot be drawn on the canvas: edit it from the list.'}};

async function boot(t,{view='escritorio',lang='es',room='rom_mbath',prepare=null}={}){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-GB':'es-ES'});t.after(()=>context.close());
 const external=[];await context.route('**/*',async r=>{const u=r.request().url();if(u.startsWith(url))return r.continue();
  // three por CDN (instantánea 3D de la estancia): con THREE_LOCAL_DIR se sirve la copia vendorizada; sin red, se aborta.
  if(u.startsWith('https://cdn.jsdelivr.net/')&&process.env.THREE_LOCAL_DIR){try{return await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(u,()=>Promise.reject(Error('no cdn')))});}catch{}}
  external.push(u);return r.abort();});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanApp?.project?.rooms?.length>0);
 if(prepare)await page.evaluate(prepare);
 // Camino real: Material board de la estancia → «Productos por zona · 3D».
 await page.evaluate(id=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanMoodboardUI.open({visitRoomId:id});},room);
 await press(page,page.locator('#mbZoneProducts'));await zones(page).locator('.sv-inspector select').first().waitFor();await settle(page);
 return {page,errors,external};}
const zones=page=>page.locator('#siteVisitDialog .sv-zones');
async function press(page,locator){await locator.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await locator.tap();else await locator.click();}
const settle=page=>page.waitForFunction(()=>!/Preparando vista|Preparing room view/.test(document.querySelector('.sv-zones .sv-note-tools small')?.textContent||''),null,{timeout:30000}).catch(()=>{});
const state=page=>page.evaluate(()=>{const z=document.querySelector('#siteVisitDialog .sv-zones'),ax=z.querySelector('.sv-axon'),svg=ax.querySelector('svg');
 return {room:z.querySelector('select').value,kind:ax.dataset.kind,zone:ax.dataset.zone,view:ax.dataset.view||null,viewBox:svg?.getAttribute('viewBox')||null,pick:z.querySelector('.sv-inspector select').value,
  head:z.querySelector('.sv-selected')?.innerText||'',finish:z.querySelector('.sv-finish')?.innerText||'',chips:[...z.querySelectorAll('.sv-chip')].map(c=>({kind:c.dataset.kind,text:c.textContent,pressed:c.getAttribute('aria-pressed'),partial:c.dataset.partial||null})),
  note:z.querySelector('.sv-selectable-note')?.textContent||'',partial:z.querySelector('.sv-selectable')?.dataset.partial,tools:[...ax.querySelectorAll('.sv-note-tools .sv-tool')].filter(b=>b.checkVisibility()).map(b=>b.textContent),
  options:[...z.querySelectorAll('.sv-options button')].filter(b=>!b.hidden).map(b=>b.textContent+(b.getAttribute('aria-current')==='true'?'*':'')),status:z.querySelector('.sv-options-status')?.textContent||''};});
const noCJK=async(page,where)=>assert.ok(!CJK.test(await page.evaluate(()=>document.body.innerText)),'texto en chino visible en '+where);
const noOverflow=page=>page.evaluate(()=>{const d=document.querySelector('#siteVisitDialog'),b=d.querySelector('.sv-body');return d.scrollWidth<=d.clientWidth+1&&b.scrollWidth<=b.clientWidth+1;});
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,name+'.png')});};

for(const lang of ['es','en'])for(const view of ['escritorio','movil'])
test(`Corte 5 · lienzo arriba, selección visible, detalle y planta en el baño (${lang}, ${view})`,{timeout:240000},async t=>{
 const {page,errors,external}=await boot(t,{view,lang});const T=L[lang],before=await page.evaluate(()=>JSON.stringify(FloorPlanApp.project));
 // El lienzo y su barra quedan a la vista al abrir: la barra va dentro del lienzo, que no queda por debajo del pliegue.
 const box=await page.evaluate(()=>{const ax=document.querySelector('.sv-zones .sv-axon'),svg=ax.querySelector('svg').getBoundingClientRect(),foot=document.querySelector('#siteVisitDialog .sv-foot').getBoundingClientRect();
  return {top:svg.top,bottom:svg.bottom,foot:foot.top,toolbarInside:!!ax.querySelector(':scope>.sv-note-tools'),label:getComputedStyle(ax,'::after').content};});
 assert.ok(box.toolbarInside,'la barra de herramientas está dentro del lienzo');
 assert.ok(box.top<(view==='movil'?380:300),'el lienzo empieza arriba: '+box.top);
 assert.ok(box.top+(view==='movil'?220:300)<box.foot,'el lienzo se ve sin desplazarse');
 let s=await state(page);
 assert.equal(s.kind,T.kinds.floor);assert.match(s.head,new RegExp('^'+T.kinds.floor,'i'));
 assert.ok(s.tools.includes(T.zoom)&&s.tools.includes(T.plan),'barra: '+s.tools);
 // Leyenda: todo lo seleccionable del baño, con cuántos hay; el baño del ejemplo no tiene geometría parcial.
 assert.deepEqual(s.chips.map(c=>c.kind),['floor','wall','furniture','opening']);for(const c of s.chips)assert.match(c.text,T.chips);
 assert.equal(s.partial,'false');assert.equal(s.chips.find(c=>c.kind==='floor').pressed,'true');
 // Acabado actual y procedencia del suelo (nombre visible traducido, nunca en chino).
 assert.match(s.finish,new RegExp(T.finish));assert.match(s.finish,T.source);
 const overview=s.viewBox;
 for(const kind of ['wall','furniture','opening']){
  await press(page,zones(page).locator(`.sv-chip[data-kind="${kind}"]`));s=await state(page);
  assert.equal(s.kind,T.kinds[kind],'selección visible: '+kind);assert.equal(s.chips.find(c=>c.kind===kind).pressed,'true');
  assert.equal(s.chips.filter(c=>c.pressed==='true').length,1);assert.match(s.head,new RegExp('^'+T.kinds[kind],'i'));
  assert.equal(await page.locator(kind==='wall'?'.sv-axon polygon.selected':'.sv-axon circle[data-element-index].selected').count()>0,true,'marcada en el lienzo: '+kind);
 }
 // Detalle: el encuadre se acerca a la selección (un hueco) y «Vista general» devuelve el encuadre completo.
 await press(page,zones(page).locator('.sv-tool',{hasText:T.zoom}));s=await state(page);
 assert.equal(s.view,'detail');assert.notEqual(s.viewBox,overview);
 const area=vb=>{const [,,w,h]=vb.split(' ').map(Number);return w*h;};assert.ok(area(s.viewBox)<area(overview),'el detalle encuadra menos que la vista general');
 await press(page,zones(page).locator('.sv-tool',{hasText:T.overview}));s=await state(page);assert.equal(s.view,'overview');assert.equal(s.viewBox,overview);
 // Planta: la selección se conserva al cambiar de 3D a planta y volver.
 const pick=s.pick;await press(page,zones(page).getByRole('button',{name:T.plan,exact:true}));await settle(page);s=await state(page);
 assert.equal(s.pick,pick);assert.ok(s.tools.includes(T.view3d));
 await shot(page,`estancias-bano-planta-${lang}-${view}`);
 await press(page,zones(page).getByRole('button',{name:T.view3d,exact:true}));await settle(page);
 await press(page,zones(page).locator('.sv-chip[data-kind="wall"]'));await shot(page,`estancias-bano-pared-${lang}-${view}`);
 if(view==='movil'){
  // En móvil el lienzo queda fijo arriba al recorrer el inspector, con la selección escrita en su pie.
  const zone=(await state(page)).zone;await page.locator('#siteVisitDialog .sv-body').evaluate(b=>b.scrollTop=b.scrollHeight);await page.waitForTimeout(200);
  const r=await page.evaluate(()=>{const ax=document.querySelector('.sv-zones .sv-axon').getBoundingClientRect(),body=document.querySelector('#siteVisitDialog .sv-body').getBoundingClientRect();return {top:ax.top,bottom:ax.bottom,bodyTop:body.top};});
  assert.ok(r.top>=r.bodyTop-20&&r.bottom>r.bodyTop+150,'el lienzo sigue a la vista al desplazar: '+JSON.stringify(r));
  assert.equal((await state(page)).zone,zone,'el inspector no pierde la selección');await shot(page,`estancias-bano-inspector-${lang}-${view}`);
 }
 assert.ok(await noOverflow(page),'sin desbordamiento horizontal');await noCJK(page,'estancias '+lang+' '+view);
 assert.equal(await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before,'mirar y seleccionar no cambia el proyecto');
 assert.deepEqual(errors,[]);assert.deepEqual(external.filter(u=>!u.startsWith('https://cdn.jsdelivr.net/')),[]);
});

test('Corte 5 · teclado: estancia, barra, leyenda y zona sin ratón',{timeout:180000},async t=>{
 const {page,errors}=await boot(t,{lang:'es'});const T=L.es;
 // Orden de tabulación: estancia → opciones → barra del lienzo → leyenda → inspector.
 await zones(page).locator('select').first().focus();const order=[];
 for(let i=0;i<14;i++){await page.keyboard.press('Tab');order.push(await page.evaluate(()=>{const a=document.activeElement;return a.classList.contains('sv-tool')?'tool':a.classList.contains('sv-chip')?'chip':a.closest('.sv-options')?'option':a.closest('.sv-inspector')?'inspector':a.tagName;}));}
 const first=k=>order.indexOf(k);assert.ok(first('option')<first('tool')&&first('tool')<first('chip')&&first('chip')<first('inspector'),order.join(','));
 // Intro sobre una ficha de la leyenda selecciona ese tipo y deja el foco en la lista de zonas.
 await zones(page).locator('.sv-chip[data-kind="wall"]').focus();await page.keyboard.press('Enter');
 assert.equal((await state(page)).kind,T.kinds.wall);assert.ok(await page.evaluate(()=>document.activeElement===document.querySelector('.sv-zones .sv-inspector select')));
 // Flecha abajo en la lista cambia de zona y la cabecera lo dice; Espacio sobre «Acercar» pasa a detalle.
 const before=(await state(page)).zone;await page.keyboard.press('ArrowDown');await page.waitForFunction(z=>document.querySelector('.sv-zones .sv-axon').dataset.zone!==z,before);
 const s=await state(page);assert.notEqual(s.zone,before);assert.ok(s.head.includes(s.zone));
 await zones(page).locator('.sv-tool',{hasText:T.zoom}).focus();await page.keyboard.press('Space');assert.equal((await state(page)).view,'detail');
 assert.equal(await zones(page).locator('.sv-tool',{hasText:T.overview}).getAttribute('aria-pressed'),'true');
 assert.deepEqual(errors,[]);
});

const ROOMS=[['rom_mbath','baño'],['rom_living','salón'],['rom_master','dormitorio'],['rom_hall','pasillo'],['rom_balcony','terraza']];
for(const lang of ['es','en'])
test(`Corte 5 · baño, salón, dormitorio, pasillo y terraza, y las 13 estancias del ejemplo (${lang})`,{timeout:300000},async t=>{
 const {page,errors}=await boot(t,{lang});const T=L[lang];const room=zones(page).locator('select').first();
 for(const [id,name] of ROOMS){
  await room.selectOption(id);await settle(page);let s=await state(page);
  assert.equal(s.room,id);assert.ok(s.chips.some(c=>c.kind==='floor')&&s.chips.some(c=>c.kind==='wall'),name+': suelo y paredes');
  assert.equal(s.kind,T.kinds.floor,name+': empieza por el suelo');assert.match(s.finish,new RegExp(T.finish),name);
  // Geometría parcial: el salón, el dormitorio y el pasillo del ejemplo solo tienen algunos tramos vinculados y lo dicen.
  if(s.partial==='true')assert.match(s.note,T.partial,name+': '+s.note);
  await press(page,zones(page).locator('.sv-chip[data-kind="wall"]'));s=await state(page);assert.equal(s.kind,T.kinds.wall,name);
  await press(page,zones(page).locator('.sv-tool',{hasText:T.zoom}));assert.equal((await state(page)).view,'detail',name+': detalle');
  await press(page,zones(page).locator('.sv-tool',{hasText:T.overview}));
  await shot(page,`estancias-${name}-${lang}`);
 }
 assert.match((await (async()=>{await room.selectOption('rom_living');return state(page);})()).note,T.partial,'el salón del ejemplo es parcial');
 const ids=await room.evaluate(s=>[...s.options].map(o=>o.value));assert.equal(ids.length,13);
 for(const id of ids){
  await room.selectOption(id);const s=await state(page);
  assert.ok(s.chips.length>=2,id+': leyenda');assert.ok(s.viewBox,id+': lienzo dibujado');assert.ok(s.head,id+': selección');
  assert.ok(!CJK.test(s.head+s.finish+s.chips.map(c=>c.text).join(' ')+s.zone),id+': sin chino');
 }
 await noCJK(page,'13 estancias '+lang);assert.deepEqual(errors,[]);
});

for(const [lang,view] of [['es','escritorio'],['en','movil']])
test(`Corte 5 · planta incompleta: dice qué se puede seleccionar y qué falta (${lang}, ${view})`,{timeout:180000},async t=>{
 // Terraza sin paredes ni huecos y con un hueco en el suelo: no hay lienzo, todo se elige en la lista.
 const {page,errors}=await boot(t,{lang,view,room:'rom_balcony',prepare:()=>{const m=FloorPlanApp.project,id='rom_balcony';
  const walls=new Set(RubikVisitSurfaces.targets(m,id,FloorPlanQuantities).filter(o=>o.wall).map(o=>o.wall.id));
  m.walls=m.walls.filter(w=>!walls.has(w.id));m.openings=m.openings.filter(o=>!walls.has(o.wallId));const r=m.rooms.find(r=>r.id===id);r.holes=[r.polygon.slice(0,3)];}});
 const T=L[lang],s=await state(page);
 assert.equal(s.partial,'true');for(const re of [T.noCanvas,T.noFloor,T.noWalls])assert.match(s.note,re,s.note);
 assert.deepEqual(s.chips.map(c=>c.kind),['floor','furniture']);assert.ok(s.chips.every(c=>c.partial==='list'),'todo marcado «solo en la lista»');
 assert.equal(s.viewBox,null,'sin lienzo');assert.match(s.head,new RegExp('^'+T.kinds.floor,'i'));
 assert.ok((await zones(page).locator('.sv-inspector').innerText()).includes(T.listOnly));
 await press(page,zones(page).locator('.sv-chip[data-kind="furniture"]'));assert.equal((await state(page)).kind,T.kinds.furniture,'se sigue pudiendo elegir desde la leyenda');
 await shot(page,`estancias-incompleta-${lang}-${view}`);await noCJK(page,'incompleta');assert.ok(await noOverflow(page));assert.deepEqual(errors,[]);
});

for(const [lang,view] of [['es','escritorio'],['en','movil']])
test(`Corte 5 · Estado actual / A / B / C con la misma cámara y revisión guardada (${lang}, ${view})`,{timeout:300000},async t=>{
 const {page,errors}=await boot(t,{lang,view,room:'rom_living'});const T=L[lang];
 let s=await state(page);assert.deepEqual(s.options,[T.current+'*',lang==='es'?'Crear A, B y C':'Create A, B and C']);
 await press(page,zones(page).getByRole('button',{name:T.create}));await page.waitForFunction(()=>document.querySelectorAll('.sv-zones .sv-option').length===4);
 s=await state(page);assert.deepEqual(s.options.slice(0,4),[T.current+'*','A','B','C']);
 // Cámara de comparación: planta, una pared y detalle.
 await press(page,zones(page).locator('.sv-chip[data-kind="wall"]'));await press(page,zones(page).getByRole('button',{name:T.plan,exact:true}));await settle(page);
 await press(page,zones(page).locator('.sv-tool',{hasText:T.zoom}));const cam=await state(page);
 const root=await page.evaluate(()=>FloorPlanApp.entryId);
 await press(page,zones(page).getByRole('button',{name:T.optA,exact:true}));
 await page.waitForFunction(r=>FloorPlanApp.entryId!==r&&document.querySelector('#siteVisitDialog .sv-option[aria-current=true]')?.textContent==='A',root,{timeout:30000});await settle(page);
 s=await state(page);
 for(const k of ['room','pick','zone','view','viewBox'])assert.equal(s[k],cam[k],'misma estancia, selección y cámara en la opción A: '+k);
 assert.ok(s.tools.includes(T.view3d),'sigue en planta');
 await press(page,zones(page).getByRole('button',{name:T.save}));
 await page.waitForFunction(()=>(document.querySelector('.sv-zones .sv-options-status')?.textContent||'').length>0,null,{timeout:60000});
 s=await state(page);assert.match(s.status,T.saved);
 const entryA=await page.evaluate(()=>FloorPlanApp.entryId);
 assert.equal((await page.evaluate(id=>RubikSculptRevisionStore.list(id),entryA)).length,1);
 await shot(page,`estancias-abc-${lang}-${view}`);
 await press(page,zones(page).getByRole('button',{name:T.current,exact:true}));await page.waitForFunction(r=>FloorPlanApp.entryId===r,root,{timeout:30000});
 await page.waitForFunction(()=>document.querySelector('#siteVisitDialog .sv-option[aria-current=true]')?.textContent?.length>1);
 assert.equal((await state(page)).viewBox,cam.viewBox,'vuelta al estado actual con la misma cámara');
 // Material board conserva sus entradas: paleta, 360°, ejemplo 360°, alternativas y Render IA de la revisión guardada.
 await press(page,page.getByRole('button',{name:lang==='es'?'Volver a Material board':'Back to Material board'}));await page.locator('#moodboardDialog[open] #mbZoneProducts').waitFor();
 const mb=page.locator('#moodboardDialog');
 for(const name of lang==='es'?['Comparar mis acabados en 360°','Paleta desde una imagen','Alternativas A/B/C']:['Compare my finishes in 360°','Palette from an image','Alternatives A/B/C'])assert.equal(await mb.getByRole('button',{name,exact:true}).count(),1,name);
 assert.equal(await mb.locator('a[data-compare360="sample"]').count(),1,'ejemplo 360°');
 await noCJK(page,'A/B/C '+lang);assert.deepEqual(errors,[]);
});

for(const [width,height] of [[1440,900],[390,844],[844,390],[768,1024],[960,600]]){
 test('Fase 2 · conserva zona, giro y detalle al volver al tablero '+width,{timeout:60000},async t=>{
  const {page,errors}=await boot(t,{view:width===1440?'escritorio':'movil'});
  await page.setViewportSize({width,height});
  const z=zones(page);
  await press(page,z.locator('.sv-chip[data-kind="wall"]'));
  await press(page,z.getByRole('button',{name:'Girar 3D',exact:true}));
  await press(page,z.locator('.sv-tool',{hasText:L.es.zoom}));
  const read=()=>page.evaluate(()=>{
   const root=document.querySelector('.sv-zones'),ax=root.querySelector('.sv-axon');
   return [root.querySelector('select').value,ax.dataset.kind,ax.dataset.zone,ax.dataset.view,root.querySelector('.sv-inspector select').value,ax.querySelector('polygon.selected')?.getAttribute('points')];
  });
  const a=await read();assert.ok(a[5]);assert.equal(a[3],'detail');
  await press(page,page.getByRole('button',{name:'Volver a Material board',exact:true}));
  await press(page,page.locator('#moodboardDialog[open] #mbZoneProducts'));
  await zones(page).locator('.sv-inspector select').first().waitFor();await settle(page);
  assert.deepEqual(await read(),a);
  await shot(page,'retorno-'+width);
  assert.deepEqual(errors,[]);
 });
}
