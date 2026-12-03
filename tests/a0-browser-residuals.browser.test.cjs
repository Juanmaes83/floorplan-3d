'use strict';
/* A0 · residuales de navegador de #273 (comentario 7021022541 de Codex). Comprobación DIRIGIDA, sin filtrar errores:
   pensada para ejecutarse también en Firefox y WebKit con el mismo editor y el mismo kit que R1-T01–T04.
   1) Fixture de maquetación (tests/layout-fixture.cjs): espera las animaciones que se dibujan y solo esas. En Firefox
      el «fadeIn» de .menu-pop dentro de un <details> cerrado queda «running» en tiempo 0 y no termina nunca.
   2) ResizeObserver: ningún callback cambia en la misma entrega el tamaño de un elemento observado (lo que WebKit
      notifica como «ResizeObserver loop completed with undelivered notifications») y NINGÚN evento de error de
      ResizeObserver llega a la ventana, en los recorridos de R1-T02/T02b/T04 con F0.2b activo y sin él. Las
      variables que publican esos observadores convergen al valor real tras un fotograma. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const K=require('./photo-project/kit.cjs'),settle=require('./layout-fixture.cjs');
let env;test.before(async()=>{env=await K.start();});test.after(async()=>{await env?.stop();});
const at=host=>({...env,base:env.base.replace('127.0.0.1',host)});

// Registro sin filtros: todo error de ResizeObserver y toda escritura en el DOM hecha dentro de una entrega.
// Sin leer la maquetación dentro de la entrega: con una hoja de estilo aún pendiente (las del <body> en una carga en frío),
// WebKit maqueta de nuevo al leer un tamaño y es esa lectura la que deja observaciones sin entregar y provoca el aviso
// (G7 de #335, WebKit 26.6 Windows). Medir antes y después del callback, como hacía este registro, provocaba el aviso y
// además no veía el reflujo posterior; se registran las mutaciones del DOM, igual que la comprobación de escrituras de abajo.
function instrument(){window.__roErrors=[];window.__roSync=[];const RO=window.ResizeObserver;
 addEventListener('error',e=>{if(/ResizeObserver/i.test(e.message||''))window.__roErrors.push(e.message);});
 window.ResizeObserver=class extends RO{constructor(cb){const label=cb.toString().replace(/\s+/g,' ').slice(0,80);
  super((entries,o)=>{const mo=new MutationObserver(()=>{});mo.observe(document,{subtree:true,attributes:true,childList:true,characterData:true});
   try{return cb(entries,o);}finally{const recs=mo.takeRecords();mo.disconnect();
    if(recs.length)window.__roSync.push({label,writes:[...new Set(recs.map(r=>r.type+':'+(r.target.id||r.target.nodeName)+(r.attributeName?'@'+r.attributeName:'')))].slice(0,8)});}});}};}
const rename=(page,n)=>page.evaluate(n=>FloorPlanApp.applyExtension(p=>({ok:true,project:{...p,name:n}})),n);
const flush=page=>page.evaluate(async()=>{const s=window.FloorPlanPersistenceEditor?.session;if(s)await s.flush();});
const frames=(page,n=3)=>page.evaluate(n=>new Promise(r=>{const f=k=>k?requestAnimationFrame(()=>f(k-1)):r();f(n);}),n);

test('fixture: espera la animación que se dibuja e ignora la de un <details> cerrado (caso .menu-pop en Firefox)',{timeout:120000},async()=>{
 const {context,page,watch}=await K.editor(env);
 try{
  // Contenido de un <details> cerrado con una animación que nunca acaba: no se dibuja, no se espera.
  await page.evaluate(()=>{const d=document.createElement('details');d.id='fxClosed';d.innerHTML='<summary>Menú</summary><div class="menu-pop" id="fxPop">x</div>';document.querySelector('.app').append(d);
   document.getElementById('fxPop').animate([{opacity:0},{opacity:1}],{duration:200,iterations:Infinity});});
  await settle(page);
  // El <summary> sí se dibuja: su animación SÍ se espera (no se oculta el movimiento real).
  await page.evaluate(()=>{window.__sum=document.querySelector('#fxClosed>summary').animate([{opacity:.5},{opacity:1}],{duration:400});});
  const t0=Date.now();await settle(page);assert.ok(Date.now()-t0>=250,'esperó la animación visible del <summary>');
  // Una animación visible que no termina mantiene la espera: el fixture no da por estable lo que se mueve.
  await page.evaluate(()=>{const v=document.createElement('div');v.id='fxVisible';v.textContent='y';v.style.cssText='position:fixed;left:0;top:0;width:20px;height:20px';document.querySelector('.app').append(v);v.animate([{opacity:0},{opacity:1}],{duration:200,iterations:Infinity});});
  const r=await Promise.race([settle(page).then(()=>'estable'),new Promise(res=>setTimeout(()=>res('esperando'),1500))]);
  assert.equal(r,'esperando');
  await page.evaluate(()=>{document.getElementById('fxVisible').getAnimations().forEach(a=>a.cancel());document.getElementById('fxClosed').remove();document.getElementById('fxVisible').remove();});
  await settle(page);
  // El menú real de la cabecera: cerrado no bloquea; abierto se espera y luego se cierra.
  const menu=page.locator('details:has(> .menu-pop)').first();
  if(await menu.count()){await menu.evaluate(d=>{d.open=true;});await settle(page);await menu.evaluate(d=>{d.open=false;});await settle(page);}
  assert.deepEqual(watch.errors,[]);
 }finally{await context.close();}
});

const read=p=>p.evaluate(()=>{const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim(),nav=document.getElementById('professionalNav');
 return {errors:window.__roErrors,sync:window.__roSync,header:css('--shell-header-bottom'),headerReal:Math.round(document.querySelector('header').getBoundingClientRect().bottom)+'px',
  // Ancla real del área (UX-312 PERLA, js/professional-workspace-ui.js): la barra de áreas si se dibuja; si va integrada en
  // la cabecera y no tiene caja propia, la cabecera.
  nav:nav?css('--professional-nav-bottom'):null,navReal:nav?(nav.getClientRects().length?nav:document.querySelector('header')).getBoundingClientRect().bottom+'px':null};});
// Cada recorrido en un contexto nuevo, como R1-T02/T02b/T04: mismo editor, misma confirmación, mismo aviso A0.
const ROUTES={
 'R1-T04':async(page)=>{await rename(page,'RO igual');await flush(page);},
 'R1-T02b':async(page)=>{await rename(page,'RO base');await flush(page);
  await page.evaluate(()=>{localStorage.setItem('rubik-sota-schema-epoch-v1','{dañado');window.dispatchEvent(new StorageEvent('storage',{key:'rubik-sota-schema-epoch-v1'}));});
  await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='indeterminate');await rename(page,'RO indeterminado');await flush(page);},
 'R1-T02':async(page,context,e)=>{await rename(page,'RO antes');await flush(page);
  const other=await context.newPage();await other.goto(e.base+'tests/fixtures/manual-plan.png');
  await other.addScriptTag({path:path.join(K.ROOT,'js/schema-epoch.js')});await other.evaluate(()=>FloorPlanSchemaEpoch.announce(2));
  await page.waitForFunction(()=>document.getElementById('a0Banner')?.dataset.state==='outdated');await rename(page,'RO después');await flush(page);}};
for(const [label,host] of [['normal','127.0.0.1'],['F0.2b activo','f0-2b.localhost']])
for(const viewport of [{width:1440,height:900},{width:390,height:844}])
for(const [route,run] of Object.entries(ROUTES))
test(`ResizeObserver · ${route} · ${label} · ${viewport.width}x${viewport.height}: sin bucles ni errores, valores que convergen`,{timeout:120000},async()=>{
 const e=at(host),context=await e.browser.newContext({viewport}),page=await context.newPage(),errors=[];
 page.on('pageerror',x=>errors.push(x.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});
 try{
  await context.addInitScript(instrument);await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  await page.goto(e.base);await require('./editor-fixture.cjs')(page);
  await run(page,context,e);await frames(page);
  // También al cambiar el tamaño de la ventana: los observadores entregan y lo publicado sigue al tamaño real.
  await page.setViewportSize({width:viewport.width-41,height:viewport.height-27});await settle(page);await frames(page);
  const state=await read(page);
  assert.deepEqual(state.errors,[],'ningún error de ResizeObserver llega a la ventana');
  assert.deepEqual(state.sync,[],'ningún callback escribe en el DOM dentro de la entrega');
  assert.equal(state.header,state.headerReal,'--shell-header-bottom converge');
  if(state.nav!==null)assert.equal(state.nav,state.navReal,'--professional-nav-bottom converge');
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

// G7 de #335 (WebKit 26.6 Windows, F0.2b, 1440×900): en una carga en frío las hojas de estilo del <body> llegan cuando el
// editor ya está dibujado. Mientras alguna sigue pendiente, WebKit maqueta de una forma en el fotograma y de otra cuando un
// script lee un tamaño; si esa lectura ocurre DENTRO de una entrega de ResizeObserver, los elementos observados cambian de
// tamaño durante la entrega y WebKit avisa «ResizeObserver loop completed with undelivered notifications». Se provoca aquí
// de forma determinista: cada hoja del <body> de index.html se sirve con 1,5 s de retraso. En Chromium y Firefox no hay
// aviso con o sin lectura; en WebKit esta prueba falla si un callback del producto lee la maquetación en su entrega.
const BODY_SHEETS=(()=>{const html=require('node:fs').readFileSync(path.join(K.ROOT,'index.html'),'utf8'),body=html.indexOf('<body');
 return new Set([...html.slice(body).matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>'/'+m[1]));})();
for(const [label,host] of [['normal','127.0.0.1'],['F0.2b activo','f0-2b.localhost']])
test(`ResizeObserver · hojas del <body> en frío · ${label} · 1440x900: el arranque, una confirmación y un cambio de ventana sin aviso`,{timeout:120000},async()=>{
 assert.ok(BODY_SHEETS.size>=10,'index.html carga hojas de estilo en el <body>');
 const e=at(host),viewport={width:1440,height:900},context=await e.browser.newContext({viewport}),page=await context.newPage(),errors=[];
 page.on('pageerror',x=>errors.push(x.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});
 try{
  await context.addInitScript(instrument);await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  let delayed=0;await page.route(u=>BODY_SHEETS.has(u.pathname),async r=>{delayed++;await new Promise(z=>setTimeout(z,1500));await r.continue().catch(()=>{});});
  await page.goto(e.base);await require('./editor-fixture.cjs')(page);
  assert.ok(delayed>=BODY_SHEETS.size,`las hojas del <body> llegaron tarde (${delayed}/${BODY_SHEETS.size})`);
  await ROUTES['R1-T04'](page,context,e);await frames(page);
  await page.setViewportSize({width:viewport.width-41,height:viewport.height-27});await settle(page);await frames(page);
  const state=await read(page);
  assert.deepEqual(state.errors,[],'ningún error de ResizeObserver llega a la ventana');
  assert.deepEqual(state.sync,[],'ningún callback escribe en el DOM dentro de la entrega');
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
});


// Causa del aviso de WebKit (#310; WebKit 26.6 Windows en el caso «confirmación tras esperar el lock», 1440×900, F0.2b):
// un callback de ResizeObserver que ESCRIBE en el DOM dentro de su entrega puede cambiar, tras el reflujo, el tamaño de un
// elemento observado (el plano escribe viewBox, la escala del pie #ratio, #sbText y la barra de escala; la vista 3D
// redimensiona su lienzo), y WebKit lo notifica como «ResizeObserver loop completed with undelivered notifications». Medir
// el tamaño justo después del callback no lo ve, porque el reflujo llega después. Esta comprobación es determinista y no
// depende del motor: registra TODA mutación del DOM hecha dentro de cada entrega de los observadores del producto, en 2D y
// en 3D, al cargar y al cambiar el tamaño de la ventana (recuperada del parche histórico 7d0810aa).
function writesProbe(){window.__roWrites=[];const RO=window.ResizeObserver;
 window.ResizeObserver=class extends RO{constructor(cb){const label=cb.toString().replace(/\s+/g,' ').slice(0,90);
  super((entries,o)=>{const mo=new MutationObserver(()=>{});mo.observe(document,{subtree:true,attributes:true,childList:true,characterData:true});
   try{return cb(entries,o);}finally{const recs=mo.takeRecords();mo.disconnect();
    if(recs.length)window.__roWrites.push({label,writes:[...new Set(recs.map(r=>r.type+':'+(r.target.id||r.target.nodeName)+(r.attributeName?'@'+r.attributeName:'')))].slice(0,8)});}});}};}
for(const [label,host] of [['normal','127.0.0.1'],['F0.2b activo','f0-2b.localhost']])
for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`ResizeObserver · ${label} · ${viewport.width}x${viewport.height}: ningún callback del producto escribe en el DOM dentro de su entrega (2D y 3D)`,{timeout:180000},async t=>{
 const e=at(host),context=await e.browser.newContext({viewport}),page=await context.newPage(),errors=[];
 page.on('pageerror',x=>errors.push(x.message));
 try{
  await context.addInitScript(writesProbe);await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  await page.goto(e.base);await require('./editor-fixture.cjs')(page);await frames(page,6);
  await page.setViewportSize({width:viewport.width-41,height:viewport.height-27});await settle(page);await frames(page,6);
  // La vista 3D necesita WebGL: sin él (p. ej. Firefox sin interfaz en Linux) el producto no la abre y esa parte queda
  // registrada como NOT_RUN; la parte 2D se comprueba igual.
  const webgl=await page.evaluate(()=>{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));});
  if(webgl){
   await page.evaluate(()=>setView('3d'));await page.waitForFunction(()=>viewMode==='3d');await settle(page);await frames(page,6);
   await page.setViewportSize(viewport);await settle(page);await frames(page,6);
   await page.evaluate(()=>setView('2d'));await page.waitForFunction(()=>viewMode==='2d');await settle(page);await frames(page,6);
  }else{t.diagnostic('3D NOT_RUN: este navegador no ofrece WebGL; solo se comprueba la vista 2D');
   await page.setViewportSize(viewport);await settle(page);await frames(page,6);}
  const writes=await page.evaluate(()=>window.__roWrites);
  assert.deepEqual(writes,[],'escrituras dentro de la entrega: '+JSON.stringify(writes).slice(0,900));
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

// El ajuste del plano en el fotograma siguiente conserva el encuadre: al arrancar, el plano queda encajado (el mismo
// viewBox que da fitView); si la ventana encoge y la persona no ha movido el plano, PERLA vuelve a encajarlo
// (js/perla-editor-ui.js); si crece, se conservan el centro del encuadre y la escala (observador del plano, index.html).
for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`Plano · ${viewport.width}x${viewport.height}: encuadre al arrancar y al cambiar el tamaño de la ventana`,{timeout:120000},async()=>{
 const e=at('127.0.0.1'),context=await e.browser.newContext({viewport}),page=await context.newPage(),errors=[];
 page.on('pageerror',x=>errors.push(x.message));
 const box=()=>page.evaluate(()=>{const [x,y,w,h]=document.getElementById('plan').getAttribute('viewBox').split(/\s+/).map(Number);return {x,y,w,h,cx:x+w/2,cy:y+h/2,s:view.s};});
 try{
  await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  await page.goto(e.base);await require('./editor-fixture.cjs')(page);await settle(page);await frames(page,6);
  const start=await box(),fitted=await page.evaluate(()=>{fitView();const [x,y,w,h]=document.getElementById('plan').getAttribute('viewBox').split(/\s+/).map(Number);return {x,y,w,h};});
  for(const k of ['x','y','w','h'])assert.ok(Math.abs(start[k]-fitted[k])<1e-6,`arranque: el plano queda encajado (${k}: ${start[k]} → ${fitted[k]})`);
  const fit=()=>page.evaluate(()=>{const keep=[view.x0,view.y0,view.s];fitView();const v=document.getElementById('plan').getAttribute('viewBox');[view.x0,view.y0,view.s]=keep;applyView();return v.split(/\s+/).map(Number);});
  // Encoge: vuelve a quedar encajado.
  await page.setViewportSize({width:viewport.width-41,height:viewport.height-27});await settle(page);await page.waitForTimeout(300);await frames(page,6);
  const shrunk=await box(),refit=await fit();
  assert.ok([shrunk.x,shrunk.y,shrunk.w,shrunk.h].every((v,i)=>Math.abs(v-refit[i])<1e-6),`al encoger queda encajado: ${JSON.stringify(shrunk)} · ${JSON.stringify(refit)}`);
  // Crece: el centro del encuadre y la escala se conservan; el viewBox sigue al nuevo tamaño.
  await page.setViewportSize(viewport);await settle(page);await page.waitForTimeout(300);await frames(page,6);
  const grown=await box();
  assert.ok(Math.abs(grown.cx-shrunk.cx)<1e-6&&Math.abs(grown.cy-shrunk.cy)<1e-6,`al crecer se conserva el centro: ${JSON.stringify([shrunk.cx,shrunk.cy])} → ${JSON.stringify([grown.cx,grown.cy])}`);
  assert.equal(grown.s,shrunk.s,'y la escala');
  assert.ok(grown.w>shrunk.w+1e-6&&grown.h>shrunk.h+1e-6,'el viewBox sigue al nuevo tamaño del plano');
  assert.deepEqual(errors,[]);
 }finally{await context.close();}
});
