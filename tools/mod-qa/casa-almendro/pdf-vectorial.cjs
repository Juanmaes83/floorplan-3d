// Examen Casa Almendro · entrada 6 (PDF vectorial con escala). Sube la planta baja como proyecto nuevo y la planta alta
// como planta del mismo edificio («Plantas…» › «Añadir planta desde imagen o PDF…»), elige «Importar muros con medidas»
// y compara lo que sale con casa-almendro.json. Después, el PDF dañado debe rechazarse con un aviso claro sin tocar nada.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> [ETIQUETA=…] [DISPOSITIVO=ordenador|android|iphone WK=<WebKit>] node tools/mod-qa/casa-almendro/pdf-vectorial.cjs
// Solo apunta pasa o falla; no rebaja nada. No escribe nombres en chino (los nombres se leen con FloorPlanDisplayName).
const pw=require('playwright'),fs=require('fs'),path=require('path');
const U=process.env.URL_||'http://127.0.0.1:8123/',DEV=process.env.DISPOSITIVO||'ordenador',mobile=DEV!=='ordenador',ios=DEV==='iphone';   // iphone: WebKit de Playwright (WK=<ejecutable>)
const OUT=path.join(process.env.OUT,'pdf-vectorial',DEV+(process.env.ETIQUETA?'-'+process.env.ETIQUETA:''));fs.mkdirSync(OUT,{recursive:true});
const DIR=__dirname,PL=path.join(DIR,'planos'),REF=JSON.parse(fs.readFileSync(path.join(DIR,'casa-almendro.json'),'utf8'));
const CJK=/[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const cuenta=q=>({muros:q.walls.length,puertas:q.openings.filter(o=>o.kind==='door').length,correderas:q.openings.filter(o=>o.kind==='sliding-door').length,
 ventanas:q.openings.filter(o=>o.kind==='window').length,pasos:q.openings.filter(o=>o.kind==='opening').length,estancias:q.rooms.length});
const ref=REF.levels.map(l=>cuenta(l.project));
const rows=[],E=[];const ok=(que,cond,detalle)=>{rows.push({que,estado:cond?'pasa':'falla',...(detalle===undefined?{}:{detalle})});console.log(cond?'PASA ':'FALLA',que,detalle===undefined?'':JSON.stringify(detalle));};
(async()=>{
 const b=await (ios?pw.webkit.launch({executablePath:process.env.WK}):pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}));
 const c=await b.newContext({...(mobile?pw.devices[ios?'iPhone 15':'Pixel 7']:{viewport:{width:1440,height:900}}),locale:'es-ES'});const p=await c.newPage();
 p.on('pageerror',e=>E.push(e.message.slice(0,200)));
 const toast=()=>p.evaluate(()=>document.getElementById('toast')?.textContent||'');
 const foto=async n=>{await p.waitForTimeout(600);await p.screenshot({path:path.join(OUT,n+'.png')});};
 const leer=()=>p.evaluate(()=>{const q=FloorPlanApp.project,k=o=>o.kind;return {muros:q.walls.length,puertas:q.openings.filter(o=>k(o)==='door').length,correderas:q.openings.filter(o=>k(o)==='sliding-door').length,
  ventanas:q.openings.filter(o=>k(o)==='window').length,pasos:q.openings.filter(o=>k(o)==='opening').length,estancias:q.rooms.length,nombres:q.rooms.map(r=>window.FloorPlanDisplayName(r.name,r.type))};});
 const vectorial=async(input,archivo,nombre)=>{await p.evaluate(()=>{document.getElementById('toast').textContent='';});await p.setInputFiles(input,path.join(PL,archivo));
  await p.waitForSelector('#uploadPdfVector',{state:'visible',timeout:30000});const dialogo=(await p.locator('#uploadPdfMode').innerText()).replace(/\s+/g,' ').trim();await foto(nombre+'-dialogo');
  await p.locator('#uploadPdfVector').click();await p.waitForFunction(()=>/PDF vectorial/.test(document.getElementById('toast')?.textContent||''),null,{timeout:60000});
  const aviso=(await toast()).trim();await p.keyboard.press('Escape');await foto(nombre+'-resultado');return {dialogo,aviso,...(await leer())};};
 const comparar=(planta,r,e)=>{
  ok(`${planta}: muros`,r.muros===e.muros,`${r.muros} (original ${e.muros})`);
  ok(`${planta}: ventanas y correderas`,r.ventanas+r.correderas===e.ventanas+e.correderas,`${r.ventanas+r.correderas} (original ${e.ventanas+e.correderas})`);
  ok(`${planta}: puertas`,r.puertas===e.puertas,`${r.puertas} (original ${e.puertas})`);
  ok(`${planta}: pasos sin puerta`,r.pasos===e.pasos,`${r.pasos} (original ${e.pasos})`);
  ok(`${planta}: estancias`,r.estancias===e.estancias,`${r.estancias} (original ${e.estancias}): ${r.nombres.join(', ')}`);};
 try{
  await p.goto(U,{waitUntil:'domcontentloaded'});await p.waitForSelector('html[data-editor-ready=true]',{timeout:90000});await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  const baja=await vectorial('#uploadIn','planta-baja.pdf','01-planta-baja');
  ok('Planta baja: el PDF se reconoce como vectorial con su escala',/vectorial/i.test(baja.dialogo)&&/1:100/.test(baja.dialogo),baja.dialogo.slice(0,160));
  ok('Planta baja: el aviso resume lo importado',/PDF vectorial/.test(baja.aviso),baja.aviso);
  comparar('Planta baja',baja,ref[0]);
  // Planta alta como segunda planta del mismo edificio.
  // El camino visible: «Construir» › «Plantas y escalera» › «Plantas…» (el botón de la cabecera está oculto en esta disposición).
  if(mobile&&!(await p.locator('#paletteLevels').isVisible().catch(()=>false)))await p.locator('#tgLib').tap().catch(()=>{});
  await p.locator('#paletteLevels').scrollIntoViewIfNeeded();await p.locator('#paletteLevels').click();await p.waitForSelector('#levelsDialog[open]');await p.waitForTimeout(500);
  const crear=p.locator('#levelCreateImage'),anadir=p.locator('#levelAddImage');
  const boton=await crear.isVisible().catch(()=>false)?crear:anadir;await foto('02-plantas');
  const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:15000}),boton.click()]);
  await fc.setFiles(path.join(PL,'planta-alta.pdf'));
  await p.waitForSelector('#uploadPdfVector',{state:'visible',timeout:30000});const dAlta=(await p.locator('#uploadPdfMode').innerText()).replace(/\s+/g,' ').trim();await foto('03-planta-alta-dialogo');
  await p.locator('#uploadPdfVector').click();await p.waitForFunction(()=>/PDF vectorial/.test(document.getElementById('toast')?.textContent||''),null,{timeout:60000});
  const avisoAlta=(await toast()).trim();await p.keyboard.press('Escape');await foto('04-planta-alta-resultado');
  const alta=await leer(),plantas=await p.evaluate(()=>window.FloorPlanBuildingUI?.snapshot?.()?.levels?.length||0);
  ok('Planta alta: entra como segunda planta del edificio',plantas===2,`${plantas} plantas; aviso: ${avisoAlta}`);
  comparar('Planta alta',alta,ref[1]);
  // PDF dañado: aviso claro y nada cambia.
  const antes=await p.evaluate(()=>JSON.stringify({id:FloorPlanApp.project.id,w:FloorPlanApp.project.walls.length}));
  await p.evaluate(()=>{document.getElementById('toast').textContent='';});await p.setInputFiles('#uploadIn',path.join(PL,'no-valido-danado.pdf'));
  await p.waitForFunction(()=>(document.getElementById('toast')?.textContent||'').length>10&&!/Procesando/.test(document.getElementById('toast').textContent),null,{timeout:30000}).catch(()=>{});
  const avisoMal=(await toast()).trim(),despues=await p.evaluate(()=>JSON.stringify({id:FloorPlanApp.project.id,w:FloorPlanApp.project.walls.length}));
  const abierto=await p.locator('#uploadPdfMode').isVisible().catch(()=>false);await foto('05-pdf-danado');
  ok('PDF dañado: se rechaza con un aviso',avisoMal.length>10&&!abierto,avisoMal);ok('PDF dañado: el proyecto no cambia',antes===despues);
  ok('Sin chino visible',!CJK.test(await p.evaluate(()=>document.body.innerText)));
 }catch(e){rows.push({que:'el recorrido se interrumpió',estado:'falla',error:e.message.split('\n')[0].slice(0,300)});console.log('ERROR',e.message.split('\n')[0]);}
 ok('Sin errores de página',!E.length,E.slice(0,3));
 const json=JSON.stringify({url:/127\.0\.0\.1|localhost/.test(U)?'local':'Preview',dispositivo:DEV,referencia:ref,filas:rows},null,1);
 if(CJK.test(json))throw Error('el resultado lleva caracteres chinos: no se escribe');
 fs.writeFileSync(path.join(OUT,'resultado.json'),json);await b.close();
 console.log(rows.filter(r=>r.estado==='pasa').length+'/'+rows.length);
})();
