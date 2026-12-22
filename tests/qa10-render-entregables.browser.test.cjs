'use strict';
/* QA-06 / QA-10 / QA-11 · lo que se ve es lo que se entrega: escaleras con su trazo, corte en la captura 3D, vacíos
   que avisan en claro y una Inicio que no acumula memoria. */
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const kit=require('./ux07/kit.cjs'),{build}=require('./fixtures/building-fixture.cjs');let env;
before(async()=>{env=await kit.start();});after(()=>env.stop());
async function open(t){const context=await env.browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});t.after(()=>context.close());
 const page=await context.newPage();page.setDefaultTimeout(60000);const w=kit.watch(page,env.base);await page.goto(env.base+'index.html');
 await page.click('#welcomeExample');await page.waitForFunction(()=>window.FloorPlanApp?.project&&window.FloorPlanSheet&&window.FloorPlanBudgetUI);await page.evaluate(()=>setLang('es'));return {page,w};}
const building=page=>{const b=build().building;for(const l of b.levels){l.project.sourceImages=[];l.project.scale={confidence:'estimated',method:'declared-ratio',declaredRatio:'1:100',note:'QA'};}
 return page.evaluate(b=>FloorPlanBuildingUI.importBuilding(b,'X',FloorPlanApp.beginFileImport()),b);};
const empty=page=>page.evaluate(()=>switchProject(library.importProject(project,FloorPlanRoomLayout.blank('Proyecto vacío'),'Proyecto vacío')));
// Proporción de píxeles casi negros de una imagen.
const black=(page,src)=>page.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=800;c.height=Math.round(800*i.naturalHeight/i.naturalWidth);const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);
 const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k]<8&&d[k+1]<8&&d[k+2]<8)n++;return n/(d.length/4);},src);

test('PNG 2D y lámina de un edificio con escalera: ninguna mancha negra',async t=>{const {page,w}=await open(t);await building(page);await page.waitForFunction(()=>document.querySelector('#gStairs').children.length);
 for(const i of [0,1]){await page.evaluate(i=>document.querySelectorAll('#levelBar [data-level]')[i].click(),i);await page.waitForTimeout(400);
  const [d]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>exportPNG())]);
  assert.ok(await black(page,'data:image/png;base64,'+fs.readFileSync(await d.path()).toString('base64'))<.002,'PNG de la planta '+i);
  const svg=await page.evaluate(()=>new XMLSerializer().serializeToString(FloorPlanSheet.preview()));
  assert.ok(await black(page,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))<.002,'lámina de la planta '+i);}
 assert.deepEqual(w.errors,[]);});

test('la escalera es un sistema propio en Blueprint y Despiece: ninguna malla queda sin clasificar',()=>{
 const M=require('../bpdp/runtime/model.js'),mesh=(role,id)=>({entity:{role,id},bounds:{min:[0,0,0],max:[1,1,1]},material:{}});
 const m=M.build({scenario:'project',project:{id:'p',walls:[],openings:[],rooms:[],objects:[]},meshes:[mesh('stair','str_1'),mesh('stair','str_1')]});
 assert.equal(m.unclassifiedMeshes,0);assert.deepEqual(m.systems.map(s=>[s.id,s.label,s.count,s.auxiliary,s.meshes]),[['stairs','Escaleras',1,0,2]]);});

test('proyecto vacío: DXF y BC3 avisan en claro y la lámina no inventa cotas',async t=>{const {page,w}=await open(t);await empty(page);let downloads=0;page.on('download',()=>downloads++);
 await page.evaluate(()=>document.querySelector('#exportDxf').click());await page.waitForFunction(()=>/No se pudo exportar la planta/.test(document.querySelector('#toast').textContent));
 const sheet=await page.evaluate(()=>{const s=FloorPlanSheet.preview();return {dims:s.querySelector('#gDims').childElementCount,text:s.textContent};});
 assert.equal(sheet.dims,0);assert.match(sheet.text,/No disponible/);assert.doesNotMatch(sheet.text,/0[.,]00 m²/);
 await page.evaluate(()=>FloorPlanBudgetUI.open());await page.evaluate(()=>document.querySelector('#budgetBc3Export').click());
 assert.match(await page.locator('#budgetStatus').innerText(),/No hay partidas que exportar/);assert.equal(downloads,0);assert.deepEqual(w.errors,[]);});

test('la lámina en español escribe los metros con coma',async t=>{const {page}=await open(t);const s=await page.evaluate(()=>FloorPlanSheet.preview().textContent);assert.match(s,/87,18 m²/);assert.doesNotMatch(s,/\d\.\d\d m²/);});

test('la captura 3D respeta la «Sección» abierta y al cerrarla vuelve la vivienda entera',async t=>{const {page,w}=await open(t);await page.evaluate(()=>setView('3d'));
 await page.waitForFunction(()=>{const m=window.View3D?.lifecycleMetrics;return viewMode==='3d'&&m&&!m.animating&&!m.flying&&!m.pendingAssets;});
 const shot=()=>page.evaluate(()=>View3D.shot({size:'1280',aspect:'4:3',download:false}).dataUrl);
 const differ=(a,b)=>page.evaluate(async([a,b])=>{const px=async s=>{const i=new Image();i.src=s;await i.decode();const c=document.createElement('canvas');c.width=320;c.height=240;const x=c.getContext('2d');x.drawImage(i,0,0,320,240);return x.getImageData(0,0,320,240).data;};const p=await px(a),q=await px(b);let n=0;for(let k=0;k<p.length;k+=4)if(Math.abs(p[k]-q[k])+Math.abs(p[k+1]-q[k+1])+Math.abs(p[k+2]-q[k+2])>40)n++;return n/(p.length/4);},[a,b]);
 const whole=await shot();await page.click('#modelCut summary');await page.waitForTimeout(500);const cut=await shot();assert.ok(await differ(whole,cut)>.02,'el corte se ve en la captura');
 await page.click('#modelCut summary');await page.waitForTimeout(500);assert.ok(await differ(whole,await shot())<.01,'sin sección, la vivienda entera');assert.deepEqual(w.errors,[]);});

test('«Preparar vistas» espera a los acabados que aún se cargan',async t=>{const {page}=await open(t);let release;const gate=new Promise(r=>release=r);let asked=0;
 await page.route('**/assets/materials/*.webp',async r=>{asked++;await gate;await r.continue().catch(()=>{});});
 await page.waitForFunction(()=>FloorPlanSurfaces.entries.length);
 await page.evaluate(()=>{const S=FloorPlanSurfaces,b=snap();for(const r of project.rooms)project=S.apply(project,S.get('surface-square-tiles'),{kind:'floor',id:r.id});commit(b);renderAll();window.__done=false;window.__run=FloorPlanProjectViews.prepare().then(()=>{__done=true;});});
 await page.waitForFunction(()=>View3D.surfaceMetrics.some(m=>m.state==='loading'));await page.waitForTimeout(6000);
 assert.ok(asked>0);assert.equal(await page.evaluate(()=>__done),false,'no termina con las texturas pendientes');
 release();await page.evaluate(()=>__run);assert.equal(await page.evaluate(()=>FloorPlanProjectViews.status()),'ready');});

test('abrir Inicio muchas veces no deja escuchas de marca acumuladas',async t=>{const context=await env.browser.newContext();t.after(()=>context.close());const page=await context.newPage();page.setDefaultTimeout(60000);
 await page.addInitScript(()=>{window.__n=0;const a=window.addEventListener,r=window.removeEventListener;window.addEventListener=function(k,...x){if(k==='floorplan-brand-changed')__n++;return a.call(this,k,...x);};window.removeEventListener=function(k,...x){if(k==='floorplan-brand-changed')__n--;return r.call(this,k,...x);};});
 await page.goto(env.base+'index.html');await page.click('#welcomeExample');await page.waitForFunction(()=>window.FloorPlanGuideUI);const start=await page.evaluate(()=>__n);
 for(let i=0;i<6;i++){await page.evaluate(()=>FloorPlanGuideUI.openWelcome());await page.keyboard.press('Escape');}
 assert.ok(await page.evaluate(()=>__n)<=start,'las escuchas no crecen');});

test('el dossier impreso no lleva la página de instrucciones «Prepáralas en Entregar»',async t=>{const {page}=await open(t);await page.evaluate(()=>FloorPlanDossier.open());await page.locator('#dossierStyle').selectOption('studio');
 await page.context().addInitScript(()=>{window.print=()=>{};});
 const [pop]=await Promise.all([page.waitForEvent('popup'),page.locator('#dossierDialog button',{hasText:/Imprimir/}).first().click()]);await pop.waitForSelector('.dossier-page');await pop.waitForTimeout(500);
 assert.equal(await pop.locator('.dossier-views').isVisible(),true,'en pantalla sigue explicándolo');await pop.emulateMedia({media:'print'});assert.equal(await pop.locator('.dossier-views').isVisible(),false);});
