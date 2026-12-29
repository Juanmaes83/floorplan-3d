'use strict';
// Entregar no recoloca sus tarjetas si no ha cambiado nada: al medirlas encogía un instante las últimas de cada fila y Firefox lo
// compensaba desplazando la página bajo el puntero, con lo que un clic podía caer fuera de su botón.
// ENTREGAR_NAVEGADOR=firefox pasa el archivo en Firefox (necesita una pantalla, aunque sea virtual: DISPLAY).
const test=require('node:test'),assert=require('node:assert/strict'),{start}=require('./ux07/kit.cjs');
const OTRO=process.env.ENTREGAR_NAVEGADOR||'';let kit,browser;
test.before(async()=>{kit=await start();browser=OTRO?await require('playwright')[OTRO].launch():kit.browser;});test.after(async()=>{if(OTRO)await browser?.close();await kit?.stop();});
async function deliver(t){
 const c=await browser.newContext({viewport:{width:1280,height:800},locale:'es-ES'});t.after(()=>c.close());const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');await p.waitForTimeout(800);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 await p.locator('#workArea-deliver').click();await p.waitForSelector('#sceneExportOpen');await p.waitForTimeout(1500);return {p,errors};
}
// Última fila de cada cuadrícula: columnas que ocupan sus tarjetas frente a las que hay.
const rows=p=>p.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .cards')].filter(g=>g.getClientRects().length).map(g=>{
 const cols=getComputedStyle(g).gridTemplateColumns.split(' ').length,items=[...g.children].filter(c=>c.getClientRects().length),span=items.map(c=>+(/span (\d+)/.exec(c.style.gridColumn)?.[1]||1));
 return {cols,n:items.length,total:span.reduce((a,b)=>a+b,0)};}).filter(r=>r.n));
const complete=(list,where)=>{assert.ok(list.length>3,where);for(const r of list)if(r.cols>1)assert.equal(r.total%r.cols,0,`${where}: fila incompleta ${JSON.stringify(r)}`);};

test('un cambio de estado no mueve las tarjetas ni la página',{timeout:120000},async t=>{
 const {p,errors}=await deliver(t);complete(await rows(p),'1280');
 const r=await p.evaluate(async()=>{const w=document.getElementById('professionalWorkspace'),b=document.getElementById('sceneExportOpen'),espera=ms=>new Promise(r=>setTimeout(r,ms));
  w.scrollTop=0;await espera(500);let cambios=0;const mo=new MutationObserver(l=>{cambios+=l.filter(m=>m.target.closest('.cards')).length;});mo.observe(w,{subtree:true,attributes:true,attributeFilter:['style','data-perla-fill']});
  b.scrollIntoView({block:'center'});const tops=new Set();const fin=performance.now()+900;while(performance.now()<fin){tops.add(Math.round(b.getBoundingClientRect().top));await new Promise(requestAnimationFrame);}
  document.body.classList.add('prueba-estado');await espera(200);document.body.classList.remove('prueba-estado');await espera(200);mo.disconnect();return {cambios,tops:[...tops]};});
 assert.equal(r.cambios,0,'ninguna tarjeta se vuelve a medir');assert.equal(r.tops.length,1,`el botón no se mueve: ${r.tops}`);
 await p.evaluate(()=>{document.getElementById('professionalWorkspace').scrollTop=0;});await p.waitForTimeout(400);
 await p.locator('#sceneExportOpen').click();await p.locator('#sceneExportDialog[open]').waitFor({timeout:5000});assert.deepEqual(errors,[]);
});

test('al cambiar el ancho o las tarjetas visibles, las filas se completan de nuevo',{timeout:120000},async t=>{
 const {p,errors}=await deliver(t);const antes=await rows(p);
 for(const width of [1000,820,1440]){await p.setViewportSize({width,height:800});await p.waitForTimeout(500);complete(await rows(p),String(width));}
 await p.setViewportSize({width:1280,height:800});await p.waitForTimeout(500);assert.deepEqual(await rows(p),antes,'mismo reparto al volver al ancho inicial');
 await p.evaluate(()=>{window.oculta=document.querySelector('#sceneExportCard');oculta.hidden=true;oculta.style.display='none';});await p.waitForTimeout(400);complete(await rows(p),'con una tarjeta menos');
 await p.evaluate(()=>{oculta.style.display='';oculta.hidden=false;});await p.waitForTimeout(400);assert.deepEqual(await rows(p),antes,'y con ella de nuevo');assert.deepEqual(errors,[]);
});
