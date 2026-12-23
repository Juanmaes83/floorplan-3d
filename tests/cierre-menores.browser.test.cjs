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
async function phone(width,height){const c=await kit.browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true}),p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));p.setDefaultTimeout(30000);
 await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');await p.locator('#welcomeExample').tap();await p.waitForTimeout(500);return {c,p};}
const box=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||!e.checkVisibility({visibilityProperty:true}))return null;const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom};},s);
for(const [w,h] of [[360,740],[412,839]])test(`H-07 · en Diseñar el teléfono dice «Guardado» sin echar «Legal y uso» del pie (${w}×${h})`,async()=>{const {c,p}=await phone(w,h);
 const read=async()=>({chip:await box(p,'#perlaSavedFoot'),legal:await box(p,'#legalLink'),scale:await box(p,'#scaleConfidence'),text:await p.locator('#perlaSavedFoot').textContent()});
 let v=await read();assert.match(v.text,/Guardado/);assert.ok(v.chip&&v.legal&&v.scale,JSON.stringify(v));assert.ok(v.chip.l>=v.scale.r&&v.chip.r<=v.legal.l&&v.legal.r<=w,JSON.stringify(v));
 assert.equal(await box(p,'.perla-left #perlaSaved'),null,'una sola vez');
 await p.evaluate(()=>FloorPlanPerlaSaved.outdated());v=await read();assert.match(v.text,/versión más reciente/);assert.ok(v.chip.r-v.chip.l>60&&v.chip.r<=v.legal.l&&v.legal.r<=w,JSON.stringify(v));
 await p.evaluate(()=>FloorPlanPerlaSaved.fail());v=await read();assert.match(v.text,/Cambios sin guardar/);assert.ok(v.chip.r<=v.legal.l&&v.legal.r<=w,JSON.stringify(v));assert.deepEqual(p.errors,[]);await c.close();});
test('H-06 · con «Navegación» abierta en el teléfono, las herramientas 3D siguen al alcance, también con la sección',async()=>{const {c,p}=await phone(360,740);
 await p.locator('#viewSeg button[data-view="3d"]').tap();await p.waitForFunction(()=>document.querySelector('#nav3dToggle')?.checkVisibility()&&document.querySelector('#view3d canvas'));await p.locator('#nav3dToggle').tap();await p.waitForFunction(()=>document.querySelector('#nav3d.open'));
 const hit=()=>p.evaluate(()=>{const e=document.querySelector('#design3dJump'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));});
 const clear=async()=>{const bar=await box(p,'.perla-canvas-top'),nav=await box(p,'#nav3d'),cut=await box(p,'#modelCut');assert.ok(bar&&nav&&bar.b<=nav.t,JSON.stringify({bar,nav}));assert.ok(!cut||cut.t>=bar.b||cut.b<=bar.t,JSON.stringify({bar,cut}));assert.equal(await hit(),true);};
 await clear();await p.locator('#modelCut summary').tap();await p.waitForTimeout(400);await clear();assert.deepEqual(p.errors,[]);await c.close();});
test('H-10 · el IFC de RUBIK vuelve con el nombre de sus plantas; en chino se queda la cota',async()=>{const c=await kit.browser.newContext(),p=await c.newPage();p.on('dialog',d=>d.accept());p.setDefaultTimeout(30000);await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');
 const house=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../tools/mod-qa/casa-almendro/casa-almendro.json'),'utf8'));
 const back=async chinese=>{let ifc=await p.evaluate(levels=>RubikIfcExport(levels),house.levels);
  if(chinese){let n=0;ifc=ifc.replace(/(IFCBUILDINGSTOREY\('[^']*',(?:#\d+|\$),)'[^']*'/g,(m,a)=>n++?m:a+"'\\X2\\4E00697C\\X0\\'");assert.equal(n,2);}
  const id=await p.evaluate(()=>FloorPlanApp.project.id);await p.setInputFiles('#uploadIn',{name:'vuelta.ifc',mimeType:'application/x-step',buffer:Buffer.from(ifc)});
  await p.getByText('Importar todas las cotas',{exact:true}).click();await p.waitForFunction(id=>FloorPlanApp.project.id!==id&&FloorPlanBuildingUI.snapshot()?.levels.length===2,id);return p.evaluate(()=>FloorPlanBuildingUI.snapshot().levels.map(l=>l.name));};
 assert.deepEqual(await back(false),['Planta baja','Planta alta']);assert.deepEqual(await back(true),['Cota 0 m','Planta alta']);await c.close();});
