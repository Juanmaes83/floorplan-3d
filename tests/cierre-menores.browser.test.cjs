'use strict';
// Fallos menores que quedaban anotados en QA-01 y QA-08, cerrados el 23/12/2026.
const test=require('node:test'),assert=require('node:assert/strict'),{start}=require('./ux07/kit.cjs');
let kit;test.before(async()=>{kit=await start();});test.after(()=>kit.stop());
async function boot(){const c=await kit.browser.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));p.setDefaultTimeout(20000);await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');return {c,p};}
const rename=(p,name)=>p.evaluate(n=>{document.querySelector('#projectsBtn').click();document.querySelector('#projectName').value=n;document.querySelector('#projectRename').click();document.querySelector('#projectClose').click();return document.querySelector('#projectError').textContent;},name);
const state=p=>p.evaluate(()=>({name:project.name,x:project.objects[0].position.x,undo:undoStack.length,redo:redoStack.length,saved:library.list().find(e=>e.id===library.activeId()).name}));
test('renombrar el proyecto abierto conserva deshacer y rehacer, y no resucita el nombre viejo',async()=>{const {c,p}=await boot();
 await p.evaluate(()=>switchProject(library.create('Antes')));await p.evaluate(()=>{for(const d of [10,20,30])mutate(()=>{project.objects[0].position.x+=d;});undo();});
 const a=await state(p);assert.deepEqual([a.undo,a.redo],[2,1]);assert.equal(await rename(p,'Después'),'');
 let b=await state(p);assert.deepEqual([b.name,b.saved,b.x,b.undo,b.redo],['Después','Después',a.x,2,1]);
 await p.evaluate(()=>{undo();undo();});b=await state(p);assert.deepEqual([b.name,b.x,b.undo],['Después',a.x-30,0]);
 await p.evaluate(()=>{redo();redo();redo();});b=await state(p);assert.deepEqual([b.name,b.x,b.redo],['Después',a.x+30,0]);
 await p.reload();await p.waitForSelector('html[data-editor-ready=true]');b=await state(p);assert.deepEqual([b.name,b.saved,b.x],['Después','Después',a.x+30]);assert.deepEqual(p.errors,[]);await c.close();});
test('un nombre vacío se rechaza sin tocar el historial',async()=>{const {c,p}=await boot();await p.evaluate(()=>{switchProject(library.create('Uno'));mutate(()=>{project.objects[0].position.x+=10;});});
 assert.match(await rename(p,'  '),/entre 1 y 120/);const s=await state(p);assert.deepEqual([s.name,s.undo],['Uno',1]);await c.close();});
test('el selector de marca no acumula escuchas en cada visita',async()=>{const {c,p}=await boot();
 const calls=await p.evaluate(()=>{const real=FloorPlanBrand.readProfiles;FloorPlanBrandUI.open();document.querySelector('#brand-name').value='Taller Almendro';
  // Guardar una marca avisa a todos los selectores que siguen escuchando: cada uno vuelve a leer las marcas.
  const count=()=>{let n=0;FloorPlanBrand.readProfiles=(...a)=>{n++;return real(...a);};document.querySelector('#brandSave').click();FloorPlanBrand.readProfiles=real;return n;};
  const visit=()=>{document.querySelector('.probe')?.remove();const d=document.createElement('div');d.className='probe';d.append(FloorPlanBrandUI.profileSelect().element);document.body.append(d);};
  visit();count();const one=count();for(let i=0;i<12;i++)visit();return [one,count()];});
 assert.ok(calls[0]>0);assert.equal(calls[1],calls[0]);await c.close();});
