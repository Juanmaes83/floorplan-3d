'use strict';
// QA-02/03/04/12 · Accesos, foco y tamaños (tools/mod-qa/QA-02-03-04-12.md).
const test=require('node:test'),assert=require('node:assert/strict'),{start}=require('./ux07/kit.cjs');let kit;test.before(async()=>{kit=await start();});test.after(()=>kit.stop());
async function boot(width,height,touch=false){const c=await kit.browser.newContext({viewport:{width,height},hasTouch:touch}),p=await c.newPage();p.setDefaultTimeout(25000);p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');await p.click('#welcomeExample');await p.waitForTimeout(400);return {c,p};}
// Alcanzable: su centro está dentro de la ventana y es él (o algo suyo) lo que recibe el toque.
const reach=(p,sel)=>p.evaluate(sel=>{const e=[...document.querySelectorAll(sel)].find(x=>x.getClientRects().length);if(!e)return 'no visible';const r=e.getBoundingClientRect();if(r.left<-1||r.right>innerWidth+1)return `fuera: ${Math.round(r.left)}–${Math.round(r.right)} de ${innerWidth}`;const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e===h||e.contains(h)?'ok':'tapado por '+(h?.id||h?.className);},sel);
for(const [w,h] of [[320,640],[390,844],[768,1024],[820,1180]])test(`a ${w} px las cuatro áreas y «Más opciones» caben y se pueden pulsar`,async()=>{const {c,p}=await boot(w,h,true);
 for(const a of ['analyze','budget','deliver']){await p.evaluate(a=>document.getElementById('workArea-'+a).click(),a);await p.waitForTimeout(300);
  for(const s of ['#workArea-analyze','#workArea-budget','#workArea-deliver','.perla-more>summary'])assert.equal(await reach(p,s),'ok',`${a}: ${s}`);}
 assert.deepEqual(p.errors,[]);await c.close();});
for(const [w,h] of [[390,844],[1024,768]])test(`a ${w} px el teclado no entra en los paneles cerrados y los botones de icono tienen nombre`,async()=>{const {c,p}=await boot(w,h);const lost=[];
 for(let i=0;i<60;i++){await p.keyboard.press('Tab');const x=await p.evaluate(()=>{const e=document.activeElement;return e?.closest('aside.lib:not(.open),aside.right:not(.open)')?e.id||e.className||e.tagName:null;});if(x)lost.push(x);}
 assert.deepEqual(lost,[]);for(const s of ['#perlaTasks','#perlaFile>summary'])assert.ok((await p.locator(s).getAttribute('aria-label'))?.length>3,s);
 // Abrir el panel lo devuelve al teclado.
 await p.evaluate(()=>document.querySelector('#tgPanel').click());await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('aside.right')).visibility),'visible');await c.close();});
test('el cambio rápido entre 2D y 3D termina en la última vista pedida y dice cuál está activa',async()=>{const {c,p}=await boot(1440,900);
 await p.evaluate(async()=>{const b=v=>document.querySelector(`.seg .btn[data-view="${v}"]`);for(const v of ['3d','2d','3d','2d']){b(v).click();await new Promise(r=>setTimeout(r,60));}});
 await p.waitForFunction(()=>FloorPlanApp.viewMode==='2d'&&!document.body.classList.contains('busy')&&!document.body.classList.contains('m3d'),null,{timeout:60000});await p.waitForTimeout(300);
 assert.deepEqual(await p.evaluate(()=>[FloorPlanApp.viewMode,...['2d','3d'].map(v=>document.querySelector(`.seg .btn[data-view="${v}"]`).getAttribute('aria-pressed'))]),['2d','true','false']);assert.deepEqual(p.errors,[]);await c.close();});
test('en el teléfono «Iniciar presentación» y «Cancelar» se pueden pulsar nada más abrir',async()=>{const {c,p}=await boot(390,844,true);await p.evaluate(()=>document.querySelector('#presentationBtn').click());await p.waitForTimeout(700);
 const bad=await p.evaluate(()=>[...document.querySelectorAll('#presentationConfig .presentation-config-actions button')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return b.contains(h)?null:b.id+' ← '+(h?.id||h?.className);}));
 assert.ok(bad.length>=2);assert.deepEqual(bad.filter(Boolean),[]);await c.close();});
