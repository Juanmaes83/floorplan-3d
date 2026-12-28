// Examen Casa Almendro · arreglos de los hallazgos H-02, H-03, H-04, H-05, H-09, H-13, H-14, H-15, H-06, H-07, H-08, H-10, H-16, H-17, H-18, H-19, H-20, H-22 y H-23 (tools/mod-qa/casa-almendro/, resultados de
// la ventana 2 en la rama claude/examen-casa-almendro). Casa ficticia de dos plantas: tools/mod-qa/casa-almendro/casa-almendro.json.
// H-02 «Ver como cliente» en un edificio de varias plantas da el motivo real (una sola planta, usa P1), no «abre el 3D».
// H-03 El CSV del presupuesto no arrastra ruido de coma flotante en las cantidades, y los importes siguen cuadrando.
// H-04 Los archivos del presupuesto de una planta se llaman …-casa-almendro-planta-baja, sin la planta repetida.
// H-05 Al ir a una estancia en el paseo, la vista de llegada no queda pegada a una pared o a un mueble alto.
// H-09 Al volver a importar el DXF de RUBIK, el porche y el patio siguen sin computar: la superficie útil no cambia.
// H-13 Con dos pestañas, la que se queda atrás deja de decir «✓ Guardado» y avisa de que hay una versión más reciente.
// H-14 Sin activar los muros curvos, subir un proyecto que los tiene dice que no se puede abrir (no «puedes abrir y consultar»).
// H-18 Una estancia trazada a mano (porche, patio) se puede dejar fuera de la superficie útil desde su ficha.
// H-22 Una foto girada: tras calibrar, la app propone enderezar la imagen antes de trazar (observación nueva de la entrada 19).
// H-15 El PDF vectorial de la casa da los muros exactos, sus ventanas y casi todas sus puertas (antes: 0 puertas y 0 ventanas),
//      y sus estancias cerradas con el nombre entero (antes: 3 de 6 abajo y 6 de 8 arriba, con «Cocina» por «Cocina y comedor»).
// H-16 En el móvil, un plano importado sin imagen no queda tapado por el cajón de calcar; «← Cerrar herramientas» vuelve al inspector.
// H-19 Si el navegador no guarda un Blob en IndexedDB (iPhone emulado), la imagen del plano entra igual y sigue al recargar.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const B=require('../js/budget-core.js'),P=require('../js/budget-presentation.js');
const root=process.env.QA_ROOT||path.resolve(__dirname,'..'),CASA=path.join(root,'tools/mod-qa/casa-almendro/casa-almendro.json');let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end();}
  res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);}catch{res.writeHead(400);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;

async function casa(t,{downloads=false}={}){
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES',acceptDownloads:downloads});t.after(()=>context.close());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
 await page.setInputFiles('#uploadIn',CASA);await page.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2&&FloorPlanApp.project.rooms.length===8,null,{timeout:30000});
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});return {page,errors};}

test('H-03 · el CSV escribe las cantidades sin ruido de coma flotante y los importes no cambian',()=>{
 const q=B.quantityFrom7A({value:15.886949999999999,unit:'m2',status:'measured',complete:true,ref:{scope:'room',id:'room_a',metric:'test.metric'}});
 const item=B.createItem({id:'itm_a',description:'Pavimento',quantity:q,chapterId:null,wastePercent:5,...B.manualPrice({unitPrice:54.9,label:'Propio',asOf:'2026-12-23'})});
 const b={...B.createBudget({id:'bud_a',subject:{type:'project',id:'prj_a'},title:'Presupuesto',taxRatePercent:10}),items:[item]};
 const rows=P.toCsv(b,{delimiter:';',decimal:',',newline:'\n'}).trimEnd().split('\n').map(l=>l.split(';')),h=rows[0],r=rows[1],col=n=>r[h.indexOf(n)];
 assert.equal(col('quantity_value'),'15,88695','sin 15,886949999999999');
 assert.equal(col('budget_quantity'),'16,6812975','la cantidad con merma conserva sus cifras reales');
 const line=P.buildReport(b).lines[0];
 assert.equal(col('subtotal_net_eur'),String(line.subtotalNet).replace('.',','),'el importe es el mismo que calcula el motor');
 assert.ok(rows.slice(1).every(row=>row.every(c=>!/^\d+,\d{12,}$/.test(c))),'ninguna celda con 12 o más decimales');
});

test('H-02 · «Ver como cliente» en una casa de dos plantas da el motivo real y no pide abrir el 3D',{timeout:240000},async t=>{
 const {page,errors}=await casa(t);
 await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));
 const route=page.locator('#professionalWorkspace [data-route="client-view"]').filter({visible:true}).first();await route.waitFor();await route.click();
 await page.waitForFunction(()=>document.getElementById('toast')?.classList.contains('show'),null,{timeout:15000});
 const aviso=(await page.locator('#toast').textContent()).trim();
 assert.match(aviso,/una sola planta/,'dice que la prueba privada recorre una sola planta');
 assert.match(aviso,/P1 Presentación 3D/,'ofrece lo que sí sirve para el edificio');
 assert.doesNotMatch(aviso,/abre la vista 3D/,'no manda abrir el 3D, que no lo resuelve');
 assert.ok(!CJK.test(aviso));assert.deepEqual(errors,[]);
});

test('H-04 · los archivos del presupuesto de una planta nombran edificio y planta una sola vez',{timeout:240000},async t=>{
 const {page,errors}=await casa(t,{downloads:true});
 await page.evaluate(()=>FloorPlanProfessionalUI.open('budget'));
 await page.locator('#professionalWorkspace [data-route="budget-edit"]').filter({visible:true}).first().click();await page.locator('#budgetDialog[open]').waitFor();
 const names=[];for(const id of ['budgetCsv','budgetJson','budgetBc3Export']){const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#'+id).click()]);names.push(d.suggestedFilename());}
 assert.deepEqual(names,['rubik-sota-presupuesto-casa-almendro-planta-baja.csv','rubik-sota-presupuesto-casa-almendro-planta-baja.json','rubik-sota-presupuesto-casa-almendro-planta-baja.bc3']);
 assert.equal(await page.evaluate(()=>window.FloorPlanBudgetFileBase()),'casa-almendro-planta-baja','el dossier económico usa el mismo nombre');
 assert.deepEqual(errors,[]);
});

// Distancia libre al frente en planta, independiente de la app, a la altura de los ojos (1,6 m): muros y muebles de más de
// 1,6 m de alto (rectángulos girados con su grosor) a lo largo de la dirección de la cámara del paseo. Una baranda baja no
// tapa la vista, y la mampara de la ducha es de vidrio: se ve a través (la app tampoco la cuenta).
function libre(project,pose){const o=[pose.x,pose.y],d=[pose.dx,pose.dy],n=Math.hypot(...d);d[0]/=n;d[1]/=n;let best=Infinity;
 const seg=(a,b)=>{const e=[b[0]-a[0],b[1]-a[1]],den=d[0]*e[1]-d[1]*e[0];if(Math.abs(den)<1e-9)return;const w=[a[0]-o[0],a[1]-o[1]],tt=(w[0]*e[1]-w[1]*e[0])/den,u=(w[0]*d[1]-w[1]*d[0])/den;if(tt>1&&u>=0&&u<=1)best=Math.min(best,tt);};
 const rect=(c,w,h,deg)=>{const r=deg*Math.PI/180,cs=Math.cos(r),sn=Math.sin(r),P=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>[c[0]+x*cs-y*sn,c[1]+x*sn+y*cs]);for(let i=0;i<4;i++)seg(P[i],P[(i+1)%4]);};
 for(const w of project.walls){if((w.heightMm??2700)<=1600)continue;const a=[w.start.x,w.start.y],b=[w.end.x,w.end.y],L=Math.hypot(b[0]-a[0],b[1]-a[1]);rect([(a[0]+b[0])/2,(a[1]+b[1])/2],L,w.thicknessMm||100,Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI);}
 for(const f of project.objects)if((f.size?.heightMm||0)>1600&&f.type!=='shower')rect([f.position.x,f.position.y],f.size.widthMm,f.size.depthMm,f.rotationDeg||0);
 return best;}

test('H-05 · al ir a cada estancia de las dos plantas, la vista de llegada tiene al menos 1,5 m libres por delante',{timeout:900000},async t=>{
 const {page,errors}=await casa(t);
 await page.evaluate(()=>{Element.prototype.requestPointerLock=undefined;}); // paseo por el camino del joystick (sin bloqueo del puntero, H-01)
 await page.locator('[data-view="3d"]').click();await page.waitForFunction(()=>window.View3D?.renderedFrames>0,null,{timeout:120000});
 await page.locator('#nav3dMode-walk').click();const ws=page.locator('#walkStart');if(await ws.isVisible().catch(()=>false))await ws.click();
 await page.waitForFunction(()=>View3D.walking?.(),null,{timeout:60000});const res=[];
 for(const lv of ['lvl_almendro-baja','lvl_almendro-alta']){
  if(lv.endsWith('alta')){await page.locator(`button[data-level="${lv}"]`).filter({visible:true}).first().click();await page.waitForFunction(()=>FloorPlanApp.project.id==='prj_almendro-alta',null,{timeout:30000});}
  for(const s of await page.evaluate(()=>FloorPlanApp.project.rooms.map(r=>r.name))){
   const r=await page.evaluate(s=>{const room=FloorPlanApp.project.rooms.find(r=>r.name===s);const ok=View3D.walkToRoom(room.id);return {ok,pose:View3D.walkPose(),project:FloorPlanApp.project};},s);
   assert.ok(r.ok,'llega a '+s);res.push([s,Math.round(libre(r.project,r.pose))]);}}
 assert.equal(res.length,16,'las 16 estancias');
 const cortas=res.filter(([,mm])=>mm<1500).map(([s,mm])=>`${s}: ${mm} mm`);assert.deepEqual(cortas,[],'vistas de llegada con menos de 1,5 m libres');
 assert.deepEqual(errors,[]);
});

test('H-09 · el DXF exportado vuelve a entrar con el porche y el patio fuera de la superficie útil (es, en y zh)',{timeout:300000},async t=>{
 const {page,errors}=await casa(t,{downloads:true});
 await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));
 const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#professionalWorkspace [data-route="export-dxf"]').filter({visible:true}).first().click()]);
 const file=await d.path();assert.ok(file);
 // Los otros dos idiomas, con el mismo exportador y el mismo lector que usa la app.
 const otros=await page.evaluate(async()=>{const s=document.createElement('script');s.src='vendor/dxf-parser/dxf-parser.js';document.head.append(s);await new Promise(r=>s.onload=r);
  const out={};for(const language of ['en','zh']){const text=await FloorPlanDxfExport.exportLevel(FloorPlanApp.project,{language,levelName:'Planta baja'});
   const {project}=await FloorPlanIntake.dxfFromText(text,{name:'casa',parse:x=>new window.DxfParser().parseSync(x)});out[language]=project.rooms.filter(r=>r.countsTowardArea===false).map(r=>r.name).sort();}return out;});
 for(const language of ['en','zh'])assert.equal(otros[language].length,2,language+': dos estancias sin computar');
 // Español, como lo haría una persona: un editor nuevo y el archivo descargado.
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());
 const p2=await context.newPage();p2.on('pageerror',e=>errors.push(e.message));await p2.goto(url);await p2.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
 const copia=path.join(require('node:os').tmpdir(),'h09-'+process.pid+'.dxf');fs.copyFileSync(file,copia);t.after(()=>fs.rmSync(copia,{force:true}));
 await p2.setInputFiles('#uploadIn',copia);await p2.waitForFunction(()=>(FloorPlanApp.project.walls?.length||0)>0&&FloorPlanApp.project.rooms.length===8,null,{timeout:60000});
 const r=await p2.evaluate(()=>({fuera:FloorPlanApp.project.rooms.filter(x=>x.countsTowardArea===false).map(x=>x.name).sort(),util:(document.querySelector('aside.right')?.innerText.match(/Superficie útil\s*([\d.,]+)/)||[])[1]}));
 assert.deepEqual(r.fuera,['Patio del almendro','Porche']);
 assert.equal(r.util,'120.51','la misma superficie útil que la casa original');
 assert.deepEqual(errors,[]);
});

test('H-13 · con dos pestañas, la que queda atrás avisa en la cabecera de que hay una versión más reciente',{timeout:300000},async t=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());const errors=[];
 const abrir=async(page,cargar)=>{page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
  if(cargar){await page.setInputFiles('#uploadIn',CASA);await page.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2,null,{timeout:30000});}
  await page.waitForTimeout(1200);await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});};
 const a=await context.newPage();await abrir(a,true);const b=await context.newPage();await abrir(b,false);
 const chip=p=>p.evaluate(()=>{const c=document.querySelector('#perlaSaved');return {text:c?.innerText.trim(),state:c?.dataset.state};});
 assert.equal((await chip(b)).text,'✓ Guardado','la segunda pestaña abre la copia guardada');
 // Pestaña A: quitar un mueble como una persona (pulsarlo en el plano y «Eliminar»).
 await a.bringToFront();const id=await a.evaluate(()=>FloorPlanApp.project.objects.find(o=>document.querySelector(`#gFurn [data-fid="${o.id}"]`)).id);
 await a.locator(`#gFurn [data-fid="${id}"]`).first().click({force:true});await a.locator('[data-a="del"]:visible, #aDel:visible').first().click();
 await a.waitForFunction(()=>document.querySelector('#perlaSaved')?.innerText.includes('Guardado'));
 await b.bringToFront();await b.waitForFunction(()=>document.querySelector('#perlaSaved')?.dataset.state==='outdated',null,{timeout:15000});
 assert.deepEqual(await chip(b),{text:'Hay una versión más reciente en otra pestaña',state:'outdated'});
 assert.equal((await chip(a)).text,'✓ Guardado','la pestaña que guardó sigue diciendo «Guardado»');
 await b.evaluate(()=>setLang('en'));await b.waitForTimeout(400);
 assert.equal((await chip(b)).text,'A newer version is open in another tab');assert.doesNotMatch(await b.evaluate(()=>document.body.innerText),CJK);
 // Si B intenta guardar, el guardado se niega (como antes) y el aviso dice lo más grave: que hay cambios sin guardar.
 await b.evaluate(()=>setLang('es'));const id2=await b.evaluate(()=>FloorPlanApp.project.objects.find(o=>document.querySelector(`#gFurn [data-fid="${o.id}"]`)).id);
 await b.locator(`#gFurn [data-fid="${id2}"]`).first().click({force:true});await b.locator('[data-a="del"]:visible, #aDel:visible').first().click();
 await b.waitForFunction(()=>document.querySelector('#perlaSaved')?.dataset.state==='error',null,{timeout:15000});
 assert.match(await b.locator('#toast').textContent(),/otra pestaña de RUBIK ha cambiado este proyecto/);
 assert.deepEqual(errors,[]);
});

test('H-14 · sin activar los muros curvos, subir un proyecto que los tiene (JSON o ZIP) dice la verdad: no se puede abrir',{timeout:300000},async t=>{
 const JSZip=require('jszip'),CURVA=path.join(root,'tools/mod-qa/casa-almendro/casa-almendro-curva.json');
 const casa=JSON.parse(fs.readFileSync(CURVA,'utf8'));   // el paquete de edificio de RUBIK: building.json + manifest.json
 const zip=await new JSZip().file('building.json',JSON.stringify(casa)).file('manifest.json',JSON.stringify({format:'rubik-sota.floorplan-building-package',version:1,buildingId:casa.id,images:[]})).generateAsync({type:'nodebuffer'});
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await page.waitForTimeout(1000);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 assert.equal(await page.evaluate(()=>FloorPlanCore.op07State()),'integrated');
 const before=await page.evaluate(()=>({id:FloorPlanApp.project.id,walls:FloorPlanApp.project.walls.length}));
 const ES='Este proyecto usa muros curvos o inclinados, que todavía no están activados en RUBIK: por ahora no se puede abrir aquí. No ha cambiado nada de lo que tenías.';
 // Se anotan TODOS los textos que pasan por el aviso (también los de un instante): el de «puedes abrir y consultar» no debe llegar a verse.
 await page.evaluate(()=>{window.__avisos=[];const el=document.getElementById('toast');new MutationObserver(()=>window.__avisos.push(el.textContent)).observe(el,{childList:true,characterData:true,subtree:true});});
 const subir=async(file)=>{await page.evaluate(()=>{document.getElementById('toast').textContent='';window.__avisos.length=0;});await page.setInputFiles('#uploadIn',file);
  await page.waitForFunction(()=>/no se puede abrir|cannot be opened/.test(document.getElementById('toast')?.textContent||''),null,{timeout:20000});await page.waitForTimeout(500);
  assert.deepEqual(await page.evaluate(()=>window.__avisos.filter(x=>/consultar|view a project/.test(x))),[],'ningún aviso intermedio contradictorio');return page.locator('#toast').textContent();};
 for(const [tipo,file] of [['JSON',CURVA],['ZIP',{name:'casa-almendro-curva.zip',mimeType:'application/zip',buffer:zip}]]){
  const msg=(await subir(file)).trim();
  assert.equal(msg,ES,tipo);assert.doesNotMatch(msg,/puedes abrir y consultar/,tipo);
  assert.deepEqual(await page.evaluate(()=>({id:FloorPlanApp.project.id,walls:FloorPlanApp.project.walls.length})),before,tipo+': nada cambia');
 }
 await page.evaluate(()=>setLang('en'));await page.waitForTimeout(300);
 assert.equal((await subir(CURVA)).trim(),'This project uses curved or sloped walls, which are not enabled in RUBIK yet: it cannot be opened here for now. Nothing you had has changed.');
 assert.doesNotMatch(await page.evaluate(()=>document.body.innerText),CJK);
 assert.deepEqual(errors,[]);
});

test('H-15 · PDF vectorial: muros exactos, ventanas y puertas de las dos plantas (rellenos blancos, discontinuas y arcos en cadena)',{timeout:300000},async t=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await page.waitForTimeout(1000);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 const casa=JSON.parse(fs.readFileSync(CASA,'utf8')),cuenta=p=>({muros:p.walls.length,puertas:p.openings.filter(o=>o.kind==='door').length,ventanas:p.openings.filter(o=>o.kind==='window'||o.kind==='sliding-door').length,pasos:p.openings.filter(o=>o.kind==='opening').length});
 const subir=async f=>{await page.evaluate(()=>{document.getElementById('toast').textContent='';});await page.setInputFiles('#uploadIn',path.join(root,'tools/mod-qa/casa-almendro/planos',f));
  await page.waitForSelector('#uploadPdfVector',{state:'visible',timeout:30000});await page.click('#uploadPdfVector');
  await page.waitForFunction(()=>/PDF vectorial/.test(document.getElementById('toast')?.textContent||''),null,{timeout:30000});
  return page.evaluate(()=>{const p=FloorPlanApp.project;return {muros:p.walls.length,puertas:p.openings.filter(o=>o.kind==='door').length,ventanas:p.openings.filter(o=>o.kind==='window'||o.kind==='sliding-door').length,pasos:p.openings.filter(o=>o.kind==='opening').length};});};
 const [baja,alta]=casa.levels.map(l=>cuenta(l.project));
 const b=await subir('planta-baja.pdf');
 assert.equal(b.muros,baja.muros,'planta baja: los mismos muros que el original');assert.equal(b.ventanas,baja.ventanas,'planta baja: ventanas y correderas');assert.equal(b.pasos,baja.pasos,'planta baja: pasos');
 assert.ok(b.puertas>=baja.puertas-1,`planta baja: puertas ${b.puertas} de ${baja.puertas}`);
 const a=await subir('planta-alta.pdf');
 assert.ok(Math.abs(a.muros-alta.muros)<=1,`planta alta: muros ${a.muros} de ${alta.muros}`);assert.equal(a.ventanas,alta.ventanas,'planta alta: ventanas y correderas');
 assert.ok(a.puertas>=alta.puertas-1,`planta alta: puertas ${a.puertas} de ${alta.puertas}`);
 assert.deepEqual(errors,[]);
});

test('H-15 · PDF vectorial: estancias con su nombre completo y superficie útil de las dos plantas',{timeout:300000},async t=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await page.waitForTimeout(1000);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 const area=poly=>{let s=0;for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length];s+=a.x*c.y-c.x*a.y;}return Math.abs(s/2)/1e6;};
 const casa=JSON.parse(fs.readFileSync(CASA,'utf8'));
 const subir=async f=>{await page.evaluate(()=>{document.getElementById('toast').textContent='';});await page.setInputFiles('#uploadIn',path.join(root,'tools/mod-qa/casa-almendro/planos',f));
  await page.waitForSelector('#uploadPdfVector',{state:'visible',timeout:30000});await page.click('#uploadPdfVector');
  await page.waitForFunction(()=>/PDF vectorial/.test(document.getElementById('toast')?.textContent||''),null,{timeout:30000});
  return page.evaluate(()=>{const p=FloorPlanApp.project;return {rooms:p.rooms.map(r=>({name:r.name,polygon:r.polygon,counts:r.countsTowardArea!==false})),puertas:p.openings.filter(o=>o.kind==='door').length};});};
 for(const [i,f] of [[0,'planta-baja.pdf'],[1,'planta-alta.pdf']]){
  const original=casa.levels[i].project,got=await subir(f);
  // Las estancias que cierran muros en el original (el porche y el patio no: los limitan el murete curvo y lados abiertos).
  const cerradas=original.rooms.filter(r=>!/^(Porche|Patio)/.test(r.name));
  assert.deepEqual(got.rooms.map(r=>r.name).sort(),cerradas.map(r=>r.name).sort(),`${f}: las estancias cerradas, con el nombre impreso en varias líneas entero`);
  for(const r of cerradas){const g=got.rooms.find(x=>x.name===r.name),a=area(g.polygon),b=area(r.polygon);assert.ok(Math.abs(a-b)/b<=0.02,`${f} · ${r.name}: ${a.toFixed(2)} m² frente a ${b.toFixed(2)} m²`);}
  assert.ok(got.puertas>=original.openings.filter(o=>o.kind==='door').length,`${f}: puertas ${got.puertas}`);
 }
 // Planta baja: la superficie útil sale como la del original (porche y patio no cuentan en él).
 const baja=await subir('planta-baja.pdf'),util=baja.rooms.filter(r=>r.counts).reduce((s,r)=>s+area(r.polygon),0),utilOriginal=casa.levels[0].project.rooms.filter(r=>r.countsTowardArea!==false).reduce((s,r)=>s+area(r.polygon),0);
 assert.ok(Math.abs(util-utilOriginal)/utilOriginal<=0.01,`planta baja: útil ${util.toFixed(2)} m² frente a ${utilOriginal.toFixed(2)} m²`);
 assert.deepEqual(errors,[]);
});

test('H-15 · estancia en L: nombre en dos líneas entero y etiqueta donde el plano lo imprime (no en la esquina de la vecina)',()=>{
 const I=require(path.join(root,'js/plan-intake.js')),w=(ax,ay,bx,by)=>({a:{x:ax,y:ay},b:{x:bx,y:by},thickness:200,openings:[]});
 const walls=[w(0,0,8000,0),w(8000,0,8000,6000),w(8000,6000,0,6000),w(0,6000,0,0),w(5000,0,5000,3000),w(5000,3000,8000,3000)];
 // Espacio del PDF: la y crece hacia arriba, la primera línea es la de mayor y.
 const labels=[{text:'y escalera',point:{x:1400,y:4320}},{text:'Zaguán',point:{x:1500,y:4600}},{text:'Aseo',point:{x:6500,y:1500}}];
 const rooms=I.findRooms(walls,labels,{joinLines:true}),L=rooms.find(r=>r.name&&r.name.startsWith('Zagu'));
 assert.equal(L?.name,'Zaguán y escalera');
 const built=I.buildProject({name:'L',walls,rooms,map:q=>({x:q.x+1000,y:q.y+1000}),scale:{confidence:'estimated',method:'declared-ratio',declaredRatio:'1:100',note:'prueba'}}).project;
 const room=built.rooms.find(r=>r.name==='Zaguán y escalera');assert.ok(room,'la estancia en L se crea');
 assert.ok(Math.hypot(room.labelAt.x-2450,room.labelAt.y-5460)<=50,`etiqueta en ${JSON.stringify(room.labelAt)}, donde se imprime el nombre`);
});

test('H-18 · desde la ficha de la estancia se marca si cuenta en la superficie útil (porche y patio fuera), con deshacer y en inglés',{timeout:300000},async t=>{
 const {page,errors}=await casa(t);
 const util=()=>page.evaluate(()=>{const m=(document.querySelector('aside.right')?.innerText||'').match(/Superficie útil\s*([\d.,]+)|Net floor area\s*([\d.,]+)/);return m?Number((m[1]||m[2]).replace(',','.')):null;});
 const ficha=async name=>{await page.evaluate(n=>{const r=FloorPlanApp.project.rooms.find(r=>r.name===n);select({kind:'room',id:r.id});},name);await page.waitForSelector('#rCounts');};
 const vista=async()=>{await page.keyboard.press('Escape');await page.waitForTimeout(400);};
 await vista();assert.equal(await util(),120.51,'la casa trae el porche y el patio fuera');
 await ficha('Porche');assert.equal(await page.isChecked('#rCounts'),false,'el porche aparece sin marcar');
 await ficha('Salón');assert.equal(await page.isChecked('#rCounts'),true);
 await page.uncheck('#rCounts');await vista();
 const salon=await page.evaluate(()=>{const r=FloorPlanApp.project.rooms.find(r=>r.name==='Salón');return r.countsTowardArea;});
 assert.equal(salon,false,'se guarda en el modelo');assert.ok(Math.abs(await util()-(120.51-34.39))<0.02,'la útil baja lo que mide el salón');
 await page.keyboard.press('Control+z');await page.waitForTimeout(400);await vista();assert.equal(await util(),120.51,'deshacer lo devuelve');
 await ficha('Porche');await page.check('#rCounts');await vista();assert.ok(Math.abs(await util()-(120.51+17.45))<0.02,'el porche, si se marca, suma');
 await page.evaluate(()=>setLang('en'));await page.waitForTimeout(300);await ficha('Porche');
 assert.match(await page.locator('label:has(#rCounts)').innerText(),/Counts toward net floor area/);
 assert.doesNotMatch(await page.evaluate(()=>document.body.innerText),CJK);
 assert.deepEqual(errors,[]);
});

// H-19 · En el WebKit del examen (contexto efímero, como la navegación privada de Safari) IndexedDB no guarda un Blob y la
// transacción falla sin decir por qué. Aquí se reproduce en Chromium haciendo que el almacén de imágenes rechace los Blob
// (de golpe, DataCloneError; o después, abortando la transacción). La imagen debe entrar igual, leerse como Blob con sus
// bytes, seguir ahí al recargar, y el aviso de un fallo de verdad no debe culpar al espacio si no es la cuota.
async function sinBlobs(t,modo){
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());
 await context.addInitScript(modo=>{const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='images'&&(modo==='todo'||value instanceof Blob)){
   // «todo»: la transacción falla con un error que no es la cuota (como en WebKit, por onerror): add sobre una clave que ya está.
   if(modo==='todo'){put.call(this,new Uint8Array([0]).buffer,key);return this.add(new Uint8Array([0]).buffer,key);}
   if(modo==='abortar'){const r=put.call(this,new Uint8Array([0]).buffer,key);const tx=this.transaction;queueMicrotask(()=>{try{tx.abort();}catch{}});return r;}
   throw new DOMException('Blob en IndexedDB no admitido','DataCloneError');}
  return put.call(this,value,key);};},modo);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('toast').textContent='';});
 await page.setInputFiles('#uploadIn',path.join(root,'tools/mod-qa/casa-almendro/planos/planta-baja.png'));
 await page.waitForFunction(()=>{const t=document.getElementById('toast')?.textContent||'';return t&&!/^Procesando/.test(t.trim());},null,{timeout:30000});
 return {page,errors,aviso:(await page.evaluate(()=>document.getElementById('toast').textContent)).trim()};}
const bytesPng=fs.statSync(path.join(root,'tools/mod-qa/casa-almendro/planos/planta-baja.png')).size;
for(const modo of ['rechazar','abortar'])test(`H-19 · si el navegador no guarda Blob en IndexedDB (${modo}), la imagen del plano entra, se lee y sigue al recargar`,{timeout:240000},async t=>{
 const {page,errors,aviso}=await sinBlobs(t,modo);
 assert.match(aviso,/Calibra/,'entra como imagen para calibrar: '+aviso);
 const leer=()=>page.evaluate(async()=>{const im=FloorPlanApp.project.sourceImages?.[0];const b=im&&await FloorPlanImages.get(im.storage.ref);return {n:FloorPlanApp.project.sourceImages?.length||0,blob:b instanceof Blob,size:b?.size,type:b?.type};});
 assert.deepEqual(await leer(),{n:1,blob:true,size:bytesPng,type:'image/png'});
 await page.waitForTimeout(1500);await page.reload();await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
 await page.waitForFunction(()=>FloorPlanApp.project.sourceImages?.length===1,null,{timeout:30000});
 assert.deepEqual(await leer(),{n:1,blob:true,size:bytesPng,type:'image/png'},'tras recargar');
 assert.deepEqual(errors,[]);
});
test('H-19 · si no se puede guardar la imagen y no es por espacio, el aviso no culpa al espacio',{timeout:240000},async t=>{
 const {aviso}=await sinBlobs(t,'todo');
 assert.match(aviso,/No se pudo guardar o leer la imagen en este navegador/);assert.doesNotMatch(aviso,/espacio/);
});

// H-16 · En el teléfono, importar un plano sin imagen (DXF, PDF vectorial, RoomPlan) no abre encima el cajón de calcar, y
// «← Cerrar herramientas» vuelve al inspector como los demás botones «←» del panel, sin cerrar el cajón entero.
test('H-16 · móvil: el DXF importado se ve sin cajón encima, y «← Cerrar herramientas» vuelve al inspector',{timeout:240000},async t=>{
 const {devices}=require('playwright');const context=await browser.newContext({...devices['Pixel 7'],locale:'es-ES'});t.after(()=>context.close());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('toast').textContent='';});
 await page.setInputFiles('#uploadIn',path.join(root,'tools/mod-qa/casa-almendro/planos/planta-baja.dxf'));
 await page.waitForFunction(()=>FloorPlanApp.project.walls.length>0,null,{timeout:30000});await page.waitForTimeout(800);
 const abierto=()=>page.evaluate(()=>document.querySelector('aside.right').classList.contains('open'));
 assert.equal(await abierto(),false,'el cajón no tapa el plano recién importado');
 await page.locator('#tgPanel').tap();await page.waitForTimeout(600);assert.equal(await abierto(),true);
 const cerrar=page.locator('#traceHidePanel');assert.equal(await cerrar.isVisible(),true,'las herramientas de calcar siguen a mano en el inspector');
 await cerrar.tap();await page.waitForTimeout(600);
 assert.equal(await abierto(),true,'«← Cerrar herramientas» no cierra el cajón');
 assert.match(await page.locator('aside.right').innerText(),/Superficie útil/,'vuelve a la vista general del inspector');
 assert.deepEqual(errors,[]);
});

// H-20 · Al calcar, el ángulo se ajusta a 45°/90° solo cerca (5°). Un tramo de la curva de la casa (a 7°–19° de un múltiplo
// de 45°) se calca como se dibuja; un tramo casi recto (2,3°) sigue enderezándose.
test('H-20 · calcar: el ajuste de ángulo es un imán de 5°, no fuerza la curva a 45°',()=>{
 const T=require(path.join(root,'js/tracing-core.js')),casa=JSON.parse(require('node:fs').readFileSync(CASA,'utf8')).levels[0].project;
 for(const w of casa.walls.filter(w=>/arco/.test(w.id))){
  const a=w.start,b=w.end,q=T.snap(b,a,[],true,1),grados=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,resto=Math.min(...[...Array(17)].map((_,k)=>Math.abs(grados-(k-8)*45)));
  if(resto>5)assert.ok(Math.hypot(q.x-b.x,q.y-b.y)<=1,`${w.id} a ${resto.toFixed(1)}° de 45°: se calca donde se pone (movido ${Math.hypot(q.x-b.x,q.y-b.y).toFixed(0)} mm)`);
  else assert.ok(Math.abs(q.y-a.y)<=1||Math.abs(q.x-a.x)<=1||Math.abs(Math.abs(q.x-a.x)-Math.abs(q.y-a.y))<=1,`${w.id} casi recto: se endereza`);
 }
 const q=T.snap({x:1000,y:50},{x:0,y:0},[],true,1);assert.equal(q.y,0,'2,9° se sigue enderezando');
});

test('H-20 · calcar: con una tolerancia grande (teléfono), el punto se engancha al vértice más cercano, no al primero',()=>{
 const T=require(path.join(root,'js/tracing-core.js')),casa=JSON.parse(require('node:fs').readFileSync(CASA,'utf8')).levels[0].project;
 const uno=casa.walls.find(w=>w.id==='wal_almendro-baja-arco-1'),dos=casa.walls.find(w=>w.id==='wal_almendro-baja-arco-2');
 assert.deepEqual(T.snap(dos.start,null,[uno],true,500),{x:uno.end.x,y:uno.end.y},'arco-2 empieza donde acaba arco-1, no donde empieza (457 mm antes)');
 const fin=T.snap(dos.end,dos.start,[uno],true,600);assert.ok(Math.hypot(fin.x-dos.start.x,fin.y-dos.start.y)>500,'el final no se engancha a su propio inicio (muro de longitud cero)');
});

// H-08 · Con una red lenta (un script de los primeros tarda 8 s), la interfaz en español no enseña chino en ningún momento:
// el respaldo de 3 s muestra la página, pero los textos por traducir siguen ocultos hasta que se traducen.
test('H-08 · red lenta: mientras carga no se ve ningún carácter chino, y al terminar se ve la interfaz en español',{timeout:120000},async t=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());const page=await context.newPage();
 await page.route('**/js/project-schema.js',async r=>{await new Promise(f=>setTimeout(f,8000));await r.continue();});
 page.goto(url,{waitUntil:'commit'}).catch(()=>{});const vistos=[];let listo=false;
 for(let k=0;k<60&&!listo;k++){await page.waitForTimeout(250);
  const r=await page.evaluate(()=>({n:((document.body?.innerText||'').match(/[\u3400-\u9fff\uf900-\ufaff]/g)||[]).length,listo:document.documentElement.dataset.editorReady==='true'})).catch(()=>({n:0,listo:false}));
  vistos.push(r.n);listo=r.listo;}
 assert.ok(listo,'la página termina de cargar');assert.ok(vistos.length>20,'se ha mirado durante la espera, también después del respaldo de 3 s');
 assert.equal(Math.max(...vistos),0,`caracteres chinos visibles cada 0,25 s: ${vistos.join(',')}`);
 assert.match(await page.evaluate(()=>document.body.innerText),/Diseñar[\s\S]*Construir/,'traducido y a la vista al terminar');
});

// H-07 · En el teléfono, Diseñar confirma que se ha guardado: el ✓ de la cabecera solo se oculta si la barra inferior muestra
// el estado (eso pasa con el almacén v2, hoy inactivo), sin pisar el nombre del proyecto ni la lupa.
test('H-07 · móvil: Diseñar muestra el ✓ de guardado, con su nombre accesible y sin pisar nada',{timeout:240000},async t=>{
 const {devices}=require('playwright');const context=await browser.newContext({...devices['Pixel 7'],locale:'es-ES'});t.after(()=>context.close());
 const page=await context.newPage();page.setDefaultTimeout(30000);await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 await page.setInputFiles('#fileIn',CASA);await page.waitForFunction(()=>FloorPlanApp.project.walls.length>0);await page.waitForTimeout(1500);
 const r=await page.evaluate(()=>{const s=document.getElementById('perlaSaved'),sb=s?.getBoundingClientRect();
  return {visible:!!s?.checkVisibility(),estado:s?.dataset.state,barra:!document.getElementById('persistenceOpen').hidden,
   pisa:s?[...document.querySelectorAll('.perla-left *')].filter(e=>e!==s&&!s.contains(e)&&!e.contains(s)&&e.checkVisibility()).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left<sb.right-1&&r.right>sb.left+1&&r.top<sb.bottom-1&&r.bottom>sb.top+1;}).map(e=>e.id||e.className):null,
   nombre:s?.getAttribute('aria-label')||s?.title||''};});
 assert.equal(r.barra,false,'la barra inferior no muestra el estado (almacén v2 inactivo)');
 assert.equal(r.visible,true,'el ✓ de guardado está a la vista');assert.equal(r.estado,'saved');
 assert.deepEqual(r.pisa,[],'no pisa a sus vecinos');assert.match(r.nombre,/guarda/i,'dice qué significa');
});

// H-06 · En el teléfono, con «Navegación» abierta la barra de la escena se oculta (DIS-07). La hoja dice, a la vista al
// abrirla y en el idioma de la interfaz, dónde quedan esas herramientas y cómo volver a ellas.
test('H-06 · móvil: con «Navegación» abierta, la hoja dice dónde están las herramientas de la escena',{timeout:240000},async t=>{
 const {devices}=require('playwright');
 for(const lang of ['es','en']){const context=await browser.newContext({...devices['Pixel 7'],locale:'es-ES'});t.after(()=>context.close());
  await context.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
  const page=await context.newPage();page.setDefaultTimeout(30000);await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
  await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  await page.setInputFiles('#fileIn',CASA);await page.waitForFunction(()=>FloorPlanApp.project.walls.length>0);await page.waitForTimeout(1500);
  await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  await page.locator('#viewSeg button[data-view="3d"]').tap();await page.waitForSelector('#nav3d:not([hidden])');
  if(!await page.evaluate(()=>document.getElementById('nav3d').classList.contains('open')))await page.locator('#nav3dToggle').tap();
  await page.waitForFunction(()=>document.getElementById('nav3d').classList.contains('open'));await page.waitForTimeout(500);
  const r=await page.evaluate(()=>{const n=document.getElementById('nav3dToolsNote'),h=document.getElementById('nav3d').getBoundingClientRect(),b=n?.getBoundingClientRect();
   return {barraOculta:getComputedStyle(document.querySelector('#stage .perla-canvas-top')).visibility==='hidden',vis:!!n?.checkVisibility(),dentro:!!b&&b.top>=h.top&&b.bottom<=h.bottom,txt:n?.textContent||''};});
  assert.equal(r.barraOculta,true,'la barra sigue oculta con la hoja abierta (DIS-07)');
  assert.equal(r.vis,true,`${lang}: la nota está a la vista`);assert.equal(r.dentro,true,`${lang}: sin desplazar la hoja`);
  assert.match(r.txt,lang==='es'?/Herramientas 3D.*cierra este panel/:/3D tools.*close this panel/,lang);assert.doesNotMatch(r.txt,CJK);}
});

// H-10 · El IFC de RUBIK, exportado y vuelto a importar entero, conserva el nombre de cada planta. Un nombre de planta con
// caracteres CJK no se toma (los nombres de planta se muestran sin embudo en varios módulos): esa planta va por su cota.
test('H-10 · IFC ida y vuelta: las plantas vuelven con su nombre; un nombre en chino no se toma',{timeout:300000},async t=>{
 const nueva=async()=>{const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES',acceptDownloads:true});t.after(()=>context.close());
  const page=await context.newPage();page.setDefaultTimeout(30000);await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
  await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});return page;};
 let page=await nueva();await page.setInputFiles('#uploadIn',CASA);
 await page.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2,null,{timeout:30000});await page.waitForTimeout(1500);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 if(!await page.locator('#modIfcExport').count()){await page.getByRole('button',{name:/Abrir el asistente RUBIK/}).filter({visible:true}).first().click();await page.locator('#modIfcExport').waitFor({timeout:15000});}
 const [d]=await Promise.all([page.waitForEvent('download',{timeout:60000}),page.locator('#modIfcExport').click()]);const ifc=await d.path();
 page=await nueva();await page.setInputFiles('#uploadIn',{name:'RUBIK-muros.ifc',mimeType:'application/octet-stream',buffer:fs.readFileSync(ifc)});
 const all=page.getByRole('button',{name:'Importar todas las cotas'});await all.waitFor({timeout:60000});await all.click();
 await page.waitForFunction(()=>(window.FloorPlanBuildingUI?.snapshot?.()?.levels?.length||0)===2,null,{timeout:60000});await page.waitForTimeout(1000);
 const r=await page.evaluate(()=>({nombres:FloorPlanBuildingUI.snapshot().levels.map(l=>l.name),barra:[...document.querySelectorAll('#levelBar button[data-level]')].map(b=>b.textContent)}));
 assert.deepEqual(r.nombres,['Planta baja','Planta alta'],'las plantas conservan su nombre');assert.deepEqual(r.barra,['Planta baja','Planta alta']);
 const cjk=await page.evaluate(()=>{const I=FloorPlanIntake,w=(n,b)=>({minH:b,storey:b+1,storeyBase:b,storeyName:n});
  return I.ifcLevels({own:true,walls:[w('\u4e00\u697c',0),w('Planta alta',3000)]}).map(l=>l.name??null);});
 assert.deepEqual(cjk,[null,'Planta alta'],'el nombre con chino no se toma; el latino sí');
});

// H-17 · Un DXF externo trae las estancias con nombre pero sin decir qué computa: la terraza entra contando. La ficha lo
// propone (no lo decide): con «No contar en la útil» sale de la superficie útil, y deshacer la devuelve.
test('H-17 · DXF externo: la ficha de la terraza propone dejarla fuera de la útil; la persona decide y puede deshacer',{timeout:240000},async t=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 await page.setInputFiles('#uploadIn',path.join(root,'tools/mod-qa/casa-almendro/planos/planta-alta.dxf'));
 await page.waitForFunction(()=>FloorPlanApp.project.rooms.some(r=>/terraza/i.test(r.name)),null,{timeout:30000});await page.waitForTimeout(800);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 const util=()=>page.evaluate(()=>FloorPlanApp.project.rooms.filter(r=>r.countsTowardArea!==false).length);
 const antes=await util();
 await page.evaluate(()=>{const r=FloorPlanApp.project.rooms.find(r=>/terraza/i.test(r.name));select({kind:'room',id:r.id});});
 const b=page.locator('#rCountsSuggest');await b.waitFor({timeout:10000});
 assert.equal(await page.evaluate(()=>FloorPlanApp.project.rooms.find(r=>/terraza/i.test(r.name)).countsTowardArea!==false),true,'mostrar la propuesta no cambia nada');
 assert.match(await page.locator('.room-suggest',{has:b}).innerText(),/no suelen contar en la superficie útil/);
 await b.click();await page.waitForTimeout(500);
 assert.equal(await util(),antes-1,'la terraza deja de contar');assert.equal(await page.locator('#rCountsSuggest').count(),0,'la propuesta desaparece');
 assert.equal(await page.locator('#rCounts').isChecked(),false,'la casilla de H-18 lo refleja');
 await page.keyboard.press('Control+z');await page.waitForTimeout(500);assert.equal(await util(),antes,'deshacer la devuelve');
 await page.evaluate(()=>{const r=FloorPlanApp.project.rooms.find(r=>/dormitorio/i.test(r.name));select({kind:'room',id:r.id});});await page.waitForTimeout(400);
 assert.equal(await page.locator('#rCountsSuggest').count(),0,'un dormitorio no recibe la propuesta');
 assert.deepEqual(errors,[]);
});

test('H-22 · foto girada: tras calibrar se propone enderezar la imagen; la cota queda horizontal y la calibración sigue valiendo',{timeout:240000},async t=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await page.waitForTimeout(1000);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('toast').textContent='';});
 await page.setInputFiles('#uploadIn',path.join(root,'tools/mod-qa/casa-almendro/planos/foto-movil-girada.jpg'));
 await page.waitForFunction(()=>/Calibra/.test(document.getElementById('toast')?.textContent||''),null,{timeout:60000});await page.click('#fit');await page.waitForTimeout(500);
 // Extremos de la cota de 14600 mm, medidos en la foto y pasados a los píxeles guardados (orientación EXIF 6: (yd, 2124 − xd)).
 const A={x:278.5,y:1777},B={x:237,y:318};
 const screen=q=>page.evaluate(q=>{const im=FloorPlanApp.project.sourceImages[0],w=FloorPlanTracing.imageToWorld(im,q),svg=document.getElementById('plan'),pt=svg.createSVGPoint();pt.x=w.x;pt.y=w.y;const s=pt.matrixTransform(svg.getScreenCTM());return {x:s.x,y:s.y};},q);
 assert.equal(await page.locator('#traceStraighten').count(),0,'sin calibrar no hay propuesta');
 await page.click('#traceCalibrate');for(const q of [A,B]){const s=await screen(q);await page.mouse.click(s.x,s.y);await page.waitForTimeout(80);}
 await page.waitForSelector('#traceDistance[open]',{timeout:10000});await page.fill('#traceKnown','14600');await page.click('#traceDistanceSave');await page.waitForTimeout(500);
 const tilt=page.locator('#traceTilt');await tilt.waitFor({state:'visible',timeout:10000});assert.match(await tilt.textContent(),/girada 1,6°/);
 const before=await page.evaluate(()=>FloorPlanApp.project.scale.calibration);
 await page.click('#traceStraighten');await page.waitForTimeout(500);
 const after=await page.evaluate(([A,B])=>{const p=FloorPlanApp.project,im=p.sourceImages[0],a=FloorPlanTracing.imageToWorld(im,A),b=FloorPlanTracing.imageToWorld(im,B);return {rot:im.placement.rotationDeg,dy:b.y-a.y,dx:b.x-a.x,cal:p.scale.calibration,tilt:document.getElementById('traceTilt')?1:0};},[A,B]);
 assert.ok(Math.abs(after.rot-91.63)<0.05,`giro ${after.rot}°`);assert.ok(Math.abs(after.dy)<1,`la cota queda horizontal (dy ${after.dy.toFixed(2)} mm)`);assert.ok(Math.abs(Math.abs(after.dx)-14600)<2,`y mide 14600 mm (${after.dx.toFixed(1)})`);
 assert.deepEqual(after.cal.pointA,before.pointA);assert.equal(after.cal.mmPerPixel,before.mmPerPixel);assert.equal(after.tilt,0,'la propuesta desaparece');
 await page.keyboard.press('Control+z');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>FloorPlanApp.project.sourceImages[0].placement.rotationDeg),90,'deshacer lo devuelve');
 assert.deepEqual(errors,[]);
});

test('H-23 · un toque que empieza en el plano no abre el control de al lado (iPhone: menú de escalas sobre la cota inferior)',{timeout:180000},async t=>{
 const context=await browser.newContext({viewport:{width:393,height:659},isMobile:true,hasTouch:true,locale:'es-ES'});t.after(()=>context.close());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await page.waitForTimeout(1000);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 // WebKit, al ajustar el toque, entrega el clic al control cercano aunque el pointerdown haya caído en el plano: se reproduce así.
 const probar=tipo=>page.evaluate(tipo=>{const dd=document.querySelector('details.perla-scales');dd.open=false;
  // El pointerdown sale de un elemento provisional dentro del plano y no sigue subiendo: la guarda (en captura, en document) lo
  // ve, y el trazado de la app no recibe un puntero que no existe.
  if(tipo){const g=document.createElementNS('http://www.w3.org/2000/svg','g');document.getElementById('plan').append(g);g.addEventListener('pointerdown',e=>e.stopPropagation());
   g.dispatchEvent(new PointerEvent('pointerdown',{pointerType:tipo,bubbles:true,isPrimary:true}));g.remove();}
  dd.querySelector('summary').click();const abierto=dd.open;dd.open=false;return abierto;},tipo);
 assert.equal(await probar('touch'),false,'el toque empezó en el plano: el menú de escalas no se abre');
 assert.equal(await probar(null),true,'un toque en el propio control lo sigue abriendo');
 assert.equal(await probar('mouse'),true,'con ratón no cambia nada');
 assert.deepEqual(errors,[]);
});
