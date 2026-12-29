// Examen Casa Almendro · §5 «Archivos técnicos»: exportar DXF e IFC desde la app y volver a importarlos, comparando con
// casa-almendro.json (JSON y ZIP ya se prueban en el paso 10 de examen.cjs).
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> NODE_PATH=<playwright> node tools/mod-qa/casa-almendro/ida-vuelta.cjs
// Escribe OUT/ida-vuelta/resultado.json, los archivos exportados y una captura tras cada importación.
'use strict';
const pw=require('playwright'),fs=require('fs'),path=require('path');
const DIR=__dirname,U=process.env.URL_||'http://127.0.0.1:8123/',OUT=path.join(process.env.OUT||'.','ida-vuelta');fs.mkdirSync(OUT,{recursive:true});
const REF=JSON.parse(fs.readFileSync(path.join(DIR,'casa-almendro.json'),'utf8'));
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const cuenta=q=>{const k=o=>o.kind;return {estancias:q.rooms.length,puertas:q.openings.filter(o=>k(o)==='door'||k(o)==='sliding-door').length,ventanas:q.openings.filter(o=>k(o)==='window').length,pasos:q.openings.filter(o=>k(o)==='opening').length,muros:q.walls.length,muebles:q.objects.length};};
const refNivel=REF.levels.map(l=>({nombre:l.name,...cuenta(l.project)}));
const rows=[];const fila=(que,estado,extra={})=>{rows.push({que,estado,...extra});console.log((estado==='pasa'?'PASA ':'FALLA')+' '+que+' '+JSON.stringify(extra).slice(0,300));};

(async()=>{
 const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const nueva=async()=>{const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES',acceptDownloads:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await p.waitForTimeout(800);return {c,p,errs};};
 const cerrar=p=>p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 // Lectura de lo importado: cada planta del edificio (o el proyecto suelto) y la superficie útil que muestra el inspector.
 const leer=p=>p.evaluate(async()=>{const k=o=>o.kind,c=q=>({estancias:q.rooms.length,puertas:q.openings.filter(o=>k(o)==='door'||k(o)==='sliding-door').length,ventanas:q.openings.filter(o=>k(o)==='window').length,pasos:q.openings.filter(o=>k(o)==='opening').length,muros:q.walls.length,muebles:q.objects.length});
  const snap=window.FloorPlanBuildingUI?.snapshot?.();const lv=snap?.levels?.length?snap.levels:[{name:'(proyecto)',project:FloorPlanApp.project}];
  const t=document.querySelector('aside.right')?.innerText||'';const m=t.match(/Superficie útil\s*([\d.,]+)/);
  return {niveles:lv.map(l=>({nombre:l.name,...c(l.project)})),utilActiva:m?m[1]:null,proyecto:FloorPlanApp.project.name,
   estancias:FloorPlanApp.project.rooms.map(r=>({nombre:r.name,tipo:r.family||null,cuentaEnUtil:r.countsTowardArea??null}))};});
 const util=async p=>{const out=[];const botones=await p.locator('button[data-level]').filter({visible:true}).all();
  for(const bt of botones.length?botones:[null]){if(bt){await bt.click();await p.waitForTimeout(900);}out.push(await p.evaluate(()=>{const t=document.querySelector('aside.right')?.innerText||'';const m=t.match(/Superficie útil\s*([\d.,]+)/);return m?m[1]:null;}));}return out;};
 const diferencias=(a,r)=>Object.keys(r).filter(x=>x!=='nombre'&&a[x]!==r[x]).map(x=>`${x} ${a[x]} (original ${r[x]})`);

 // 1 · Exportar desde la casa cargada
 let ifc,dxf;
 {const {c,p,errs}=await nueva();await p.setInputFiles('#uploadIn',path.join(DIR,'casa-almendro.json'));
  await p.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2,null,{timeout:30000});await p.waitForTimeout(1500);await cerrar(p);
  // La exportación IFC está entre las acciones del panel «Asistente», como la encontraría una persona.
  try{if(!await p.locator('#modIfcExport').count()){await p.getByRole('button',{name:/Abrir el asistente RUBIK/}).filter({visible:true}).first().click();await p.locator('#modIfcExport').waitFor({timeout:15000});}
   const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.locator('#modIfcExport').click()]);ifc=path.join(OUT,d.suggestedFilename());await d.saveAs(ifc);
   const s=fs.readFileSync(ifc,'utf8');const n=t=>(s.match(new RegExp('='+t+'\\(','g'))||[]).length;
   fila('IFC: exportar',/ISO-10303-21/.test(s)&&!CJK.test(s)?'pasa':'falla',{archivo:path.basename(ifc),bytes:s.length,IfcBuildingStorey:n('IFCBUILDINGSTOREY'),IfcSpace:n('IFCSPACE'),IfcWall:n('IFCWALL')+n('IFCWALLSTANDARDCASE'),IfcDoor:n('IFCDOOR'),IfcWindow:n('IFCWINDOW')});}
  catch(e){fila('IFC: exportar','falla',{error:e.message.split('\n')[0]});}
  try{await p.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));const r=p.locator('#professionalWorkspace [data-route="export-dxf"]').filter({visible:true}).first();
   const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),r.click()]);dxf=path.join(OUT,d.suggestedFilename());await d.saveAs(dxf);
   const s=fs.readFileSync(dxf,'utf8');fila('DXF de la planta baja: exportar',/\.dxf$/i.test(dxf)&&/LWPOLYLINE|\nLINE/.test(s)&&!CJK.test(s)?'pasa':'falla',{archivo:path.basename(dxf),bytes:s.length});}
  catch(e){fila('DXF de la planta baja: exportar','falla',{error:e.message.split('\n')[0]});}
  if(errs.length)fila('Exportar: sin errores de página','falla',{errores:errs.slice(0,3)});await c.close();}

 // 2 · Reimportar el IFC en un editor limpio, con «Importar todas las cotas»
 if(ifc){const {c,p,errs}=await nueva();
  try{await p.setInputFiles('#uploadIn',ifc);const btn=p.getByRole('button',{name:'Importar todas las cotas'});await btn.waitFor({timeout:30000});await btn.click();
   await p.waitForFunction(()=>(window.FloorPlanApp?.project?.walls?.length||0)>0,null,{timeout:60000});await p.waitForTimeout(2500);await cerrar(p);
   const r=await leer(p);r.util=await util(p);await p.screenshot({path:path.join(OUT,'ifc-reimportado.png')});
   const dif=r.niveles.map((n,i)=>refNivel[i]?diferencias(n,refNivel[i]):['planta de más']);
   fila('IFC: volver a importar (todas las cotas)',r.niveles.length===2?'pasa':'falla',{plantas:r.niveles.length,niveles:r.niveles,util:r.util,diferencias:dif});
  }catch(e){fila('IFC: volver a importar (todas las cotas)','falla',{error:e.message.split('\n')[0]});await p.screenshot({path:path.join(OUT,'ifc-reimportado.png')}).catch(()=>{});}
  if(errs.length)fila('IFC: sin errores de página','falla',{errores:errs.slice(0,3)});await c.close();}

 // 3 · Reimportar el DXF de la planta baja en un editor limpio
 if(dxf){const {c,p,errs}=await nueva();
  try{await p.setInputFiles('#uploadIn',dxf);await p.waitForFunction(()=>(window.FloorPlanApp?.project?.walls?.length||0)>0&&/dxf|planta|almendro/i.test(FloorPlanApp.project.name||''),null,{timeout:60000});await p.waitForTimeout(2500);
   // Si la importación abre un diálogo de confirmación, se acepta con su botón principal.
   const conf=p.locator('dialog[open] button.mod-confirm, dialog[open] .btn.primary').first();if(await conf.count())await conf.click().catch(()=>{});await p.waitForTimeout(1500);await cerrar(p);
   const r=await leer(p);r.util=await util(p);await p.screenshot({path:path.join(OUT,'dxf-reimportado.png')});
   const n=r.niveles[0];const orig=REF.levels[0].project.rooms.map(x=>({nombre:x.name,tipo:x.family||null,cuentaEnUtil:x.countsTowardArea??null}));
   fila('DXF: volver a importar',n.muros>0?'pasa':'falla',{proyecto:r.proyecto,niveles:r.niveles,util:r.util,diferencias:diferencias(n,refNivel[0]),estancias:r.estancias,estanciasOriginal:orig});
  }catch(e){fila('DXF: volver a importar','falla',{error:e.message.split('\n')[0]});await p.screenshot({path:path.join(OUT,'dxf-reimportado.png')}).catch(()=>{});}
  if(errs.length)fila('DXF: sin errores de página','falla',{errores:errs.slice(0,3)});await c.close();}

 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({referencia:refNivel,filas:rows},null,1));
 await b.close();
})();
