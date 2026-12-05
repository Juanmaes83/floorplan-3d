'use strict';
/* Examen de cinco proyectos · ENSAYO reproducible sobre un SHA (no es la aceptación final).
   node --test --test-concurrency=1 scripts/qa/examen-cinco/ensayo.cjs
   Variables: CHROME (ejecutable de Chromium), EXAMEN_OUT (carpeta de resultados; por defecto
   docs/qa/examen-cinco/ensayo/<sha8>), EXAMEN_CASOS=E1,E3 (subconjunto).

   Por caso, con el perfil profesional de la matriz y el editor real (servidor local, sin red):
   importar la entrada → superficies visibles en 2D frente a la ficha → Analizar (total, escala, orientación y sol)
   → 3D → guardar y reabrir (recarga) → descargar el proyecto JSON y compararlo con lo que había en pantalla y con
   la entrada → archivo HTML para el cliente abierto sin red en otro perfil → BC3 del presupuesto leído con el códec
   FIEBDC-3. Graba un vídeo por caso y escribe resultados.json con esperado/real/estado por comprobación.
   Las comprobaciones no se detienen en el primer fallo: cada caso falla al final si alguna quedó en FAIL. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..','..','..');
const K=require(path.join(ROOT,'tests/nav3d/kit.cjs')),enterFullEditor=require(path.join(ROOT,'tests/editor-fixture.cjs'));
const F=require(path.join(ROOT,'js/fiebdc3-codec.js'));
const DIR=path.join(ROOT,'docs/qa/examen-cinco'),REF=JSON.parse(fs.readFileSync(path.join(DIR,'referencia.json'),'utf8'));
const SHA=(()=>{try{return execSync('git rev-parse HEAD',{cwd:ROOT}).toString().trim();}catch{return 'sin-git';}})();
const OUT=process.env.EXAMEN_OUT||path.join(DIR,'ensayo',SHA.slice(0,8));
const ONLY=(process.env.EXAMEN_CASOS||'').split(',').filter(Boolean);
const LIB='rubik-sota-project-library-v1',AUDIENCE='rubik-professional-audience-v1';
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const es=n=>Number(n).toFixed(2).replace('.',',');
// Perfil profesional principal con el que se recorre cada caso (la matriz completa está en MATRIZ.md).
const CASES=[
 {id:'E1',profile:'real-estate',tol:0.01},
 {id:'E2',profile:'architecture',tol:0.05},
 {id:'E3',profile:'renovation',tol:0.01},
 {id:'E4',profile:'developer',tol:0.01},
 {id:'E5',profile:'construction',tol:0.01},
 // Sexto perfil: el mismo piso regular recorrido como estudio de decoración e interiorismo.
 {id:'E1',key:'E1-interior',profile:'interior',tol:0.01},
].map(c=>({...c,key:c.key||c.id})).filter(c=>!ONLY.length||ONLY.includes(c.key));

let env;test.before(async()=>{env=await K.start();fs.mkdirSync(OUT,{recursive:true});});test.after(async()=>{await env?.stop();});
const summary={sha:SHA,fecha:new Date().toISOString(),navegador:null,etiqueta:'ENSAYO sobre este SHA · no es la aceptación final',casos:{}};
// Una ejecución parcial (EXAMEN_CASOS) actualiza sus casos y conserva los demás del mismo SHA.
test.after(()=>{const f=path.join(OUT,'resultados.json');let prev=null;try{prev=JSON.parse(fs.readFileSync(f,'utf8'));}catch{}
 const casos=prev&&prev.sha===SHA?{...prev.casos,...summary.casos}:summary.casos;fs.writeFileSync(f,JSON.stringify({...summary,casos:Object.fromEntries(Object.keys(casos).sort().map(k=>[k,casos[k]]))},null,1)+'\n');});

for(const c of CASES)test(`${c.key} · ensayo del examen (${c.profile})`,{timeout:900000},async t=>{
 const ref=REF.casos[c.id],out=path.join(OUT,c.key);fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 const checks=[];const rec=(check,esperado,real,ok,nota)=>{checks.push({check,esperado,real,estado:ok===null?'NOT_RUN':ok?'PASS':'FAIL',...(nota?{nota}:{})});};
 summary.casos[c.key]={perfil:c.profile,entrada:ref.archivo,sha256Entrada:ref.sha256,comprobaciones:checks};
 const context=await env.browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,recordVideo:{dir:out,size:{width:1440,height:900}}});
 const page=await context.newPage(),w=K.watch(page,env.base);
 await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,v);}catch{}},[AUDIENCE,c.profile]);
 await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
 summary.navegador=`Chromium ${env.browser.version()}`;
 const shot=async name=>page.screenshot({path:path.join(out,name+'.png')});
 const save=async(download,name)=>{const f=path.join(out,name||download.suggestedFilename());await download.saveAs(f);return f;};
 try{
  await page.goto(env.base);await enterFullEditor(page);
  // 1 · Importar la entrada tal cual (el mismo archivo que recibe la persona).
  const inputPath=path.join(DIR,'entradas',ref.archivo),bytes=fs.readFileSync(inputPath);
  rec('entrada íntegra (SHA-256)',ref.sha256,sha(bytes),sha(bytes)===ref.sha256);
  const inBuilding=ref.tipo==='edificio'?JSON.parse(execSync(`unzip -p ${JSON.stringify(inputPath)} building.json`).toString()):null;
  const levelIds=inBuilding?[...inBuilding.levels].sort((a,b)=>a.order-b.order).map(l=>l.id):[];
  const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k))?.activeId||null,LIB);
  await page.locator('#uploadIn').setInputFiles({name:ref.archivo,mimeType:ref.tipo==='edificio'?'application/zip':'application/json',buffer:bytes});
  await page.waitForFunction(([k,id,b])=>{const lib=JSON.parse(localStorage.getItem(k));return lib&&lib.activeId!==id&&(!b||FloorPlanBuildingUI.context?.levels===2);},[LIB,before,ref.tipo==='edificio'],{timeout:60000});
  await page.waitForTimeout(800);await shot('01-importado-2d');
  const levels=ref.tipo==='edificio'?ref.plantas:[ref];
  for(const [li,level] of levels.entries()){
   if(ref.tipo==='edificio'){const id=levelIds[li];await page.evaluate(i=>FloorPlanBuildingUI.selectLevel(i),id);
    await page.waitForFunction(i=>FloorPlanBuildingUI.context?.levelId===i,id,{timeout:20000});await page.waitForTimeout(600);await shot(`01-planta-${li}`);}
   // 2 · Superficies visibles en el plano 2D (lo que lee la persona) frente a la ficha independiente.
   const labels=await page.evaluate(()=>[...document.querySelectorAll('#gLabels [data-room-label] text')].map(t=>t.textContent.trim()).filter(Boolean));
   const seen=new Map();let last=null;for(const s of labels){const a=/^([\d]+[.,]\d+)\s*m²$/.exec(s);if(a){if(last!==null&&!seen.has(last))seen.set(last,Number(a[1].replace(',','.')));}else if(!/×|mm$/.test(s))last=s;}
   for(const r of level.rooms){const real=seen.get(r.nombre);
    rec(`${ref.tipo==='edificio'?level.planta+' · ':''}superficie «${r.nombre}» en 2D`,`${es(r.superficieM2)} m² ±${c.tol}`,real===undefined?'no rotulada':`${es(real)} m²`,real===undefined?!r.computa:Math.abs(real-r.superficieM2)<=c.tol+1e-9,real===undefined&&!r.computa?'no computa: sin rótulo en 2D, se acepta':undefined);}
   const shown=[...seen.keys()];rec(`${ref.tipo==='edificio'?level.planta+' · ':''}sin estancias inventadas en 2D`,level.rooms.map(r=>r.nombre).join(', '),shown.join(', '),shown.every(n=>level.rooms.some(r=>r.nombre===n)));
  }
  rec('2D sin texto chino visible (ES)','ninguno',CJK.test(await page.locator('body').innerText())?'hay CJK':'ninguno',!CJK.test(await page.locator('body').innerText()));
  // 3 · Analizar: total, escala, orientación y sol, sin inventar lo ausente.
  await page.locator('#workArea-analyze').click();await page.waitForTimeout(1200);
  const ana=await page.locator('#professionalWorkspace').innerText();await shot('02-analizar');
  if(ref.tipo!=='edificio'){
   rec('Analizar · superficie útil total',`${es(ref.superficieUtilM2)} m²`,(ana.match(/(\d+,\d+)\s*m²/)||[])[1]?`${ana.match(/(\d+,\d+)\s*m²/)[1]} m²`:'no aparece',ana.includes(`${es(ref.superficieUtilM2)} m²`));
   const want=ref.escala.confianza==='real'?/Confirmad|Medido/i:/orientativ/i;rec('Analizar · escala rotulada según su confianza',`${ref.escala.confianza}: ${want}`,(ana.match(/Medidas orientativas|Escala[^\n]*/)||['—'])[0],want.test(ana));
  }else{const tot=Math.round(ref.plantas.reduce((n,l)=>n+l.superficieUtilM2,0)*100)/100;
   rec('Analizar · superficie útil del edificio (todas las plantas)',`${es(tot)} m²`,ana.includes(`${es(tot)} m²`)?`${es(tot)} m²`:((ana.match(/(\d+,\d+)\s*m²/)||[])[1]||'no aparece')+(ana.includes(`${es(tot)} m²`)?'':' m²'),ana.includes(`${es(tot)} m²`),'Analizar muestra la planta activa y el edificio; se busca el total del edificio');}
  const norte=ref.tipo==='edificio'?ref.norte:ref.norte,ubic=ref.tipo==='edificio'?ref.ubicacion:ref.ubicacion;
  const northShown=(ana.match(/Norte (\d+)°/)||[])[1];
  rec('Analizar · norte',norte===null?'ausente':`Norte ${norte}°`,northShown===undefined?'ausente':`Norte ${northShown}°`,norte===null?northShown===undefined:Number(northShown)===norte);
  const sun=/Horas de sol/.test(ana);rec('Analizar · horas de sol',ubic&&norte!==null?'tabla con horas de sol':'sin horas de sol (falta ubicación u orientación)',sun?'tabla con horas de sol':'sin horas de sol',Boolean(ubic&&norte!==null)===sun);
  rec('Analizar · sin texto chino visible','ninguno',CJK.test(ana)?'hay CJK':'ninguno',!CJK.test(ana));
  // 4 · 3D del mismo proyecto.
  await page.locator('#workArea-design').click().catch(()=>{});await page.locator('#professionalWorkspace').waitFor({state:'hidden'}).catch(()=>{});
  await page.locator('#viewSeg .btn[data-view="3d"]').click();
  const ok3d=await page.waitForFunction(()=>FloorPlanApp.viewMode==='3d'&&window.View3D&&!View3D.lifecycleMetrics?.animating,null,{timeout:60000}).then(()=>true,()=>false);
  await page.waitForTimeout(1500);await shot('03-3d');
  const navRooms=await page.evaluate(()=>[...(document.querySelector('#nav3dRoom')?.options||[])].map(o=>o.textContent.trim()));
  rec('3D abierto con el proyecto','vista 3D',ok3d?'vista 3D':'no abre',ok3d);
  const expectNav=(ref.tipo==='edificio'?ref.plantas.flatMap(l=>l.rooms):ref.rooms).filter(r=>r.computa).map(r=>r.nombre);
  rec('3D · estancias en «Ir a»',expectNav.join(', '),navRooms.join(', ')||'—',expectNav.every(n=>navRooms.some(o=>o.includes(n))),'«Ir a» puede añadir accesos propios (entrada, vista general)');
  await page.locator('#viewSeg .btn[data-view="2d"]').click().catch(()=>{});
  // 5 · Guardar y reabrir: lo que hay en pantalla vuelve idéntico tras recargar.
  const snap=await page.evaluate(()=>({project:JSON.stringify(FloorPlanApp.project),entry:FloorPlanApp.entryId,level:window.FloorPlanBuildingUI?.context?.index??null}));
  await page.reload();await enterFullEditor(page);await page.waitForFunction(e=>FloorPlanApp.entryId===e,snap.entry,{timeout:30000}).catch(()=>{});
  const again=await page.evaluate(()=>({project:JSON.stringify(FloorPlanApp.project),entry:FloorPlanApp.entryId,level:window.FloorPlanBuildingUI?.context?.index??null}));
  rec('reabrir · mismo proyecto activo',snap.entry,again.entry,again.entry===snap.entry);
  rec('reabrir · datos idénticos','idéntico',again.project===snap.project?'idéntico':'distinto',again.project===snap.project);
  if(ref.tipo==='edificio')rec('reabrir · misma planta activa',String(snap.level),String(again.level),again.level===snap.level);
  await shot('04-reabierto');
  // 6 · Descargar el proyecto (Proyecto ▾ → JSON editable) y compararlo con la pantalla y con la entrada.
  try{
   await page.locator('#perlaProjectMenu > summary').click();const dl=page.waitForEvent('download',{timeout:20000});await page.locator('#pmDownloadJson').click();const file=await save(await dl);
   const buf=fs.readFileSync(file),isZip=buf[0]===0x50&&buf[1]===0x4b;rec('proyecto descargado · nombre de archivo','*.json con el nombre del proyecto',path.basename(file),/\.json$/i.test(file));
   const noStore=o=>JSON.stringify(o,(k,v)=>k==='storage'||k==='updatedAt'?undefined:v);
   if(isZip)rec('proyecto descargado (paquete)','ZIP legible',`${path.basename(file)} · ${buf.length} bytes`,buf.length>100);
   else if(inBuilding){const j=JSON.parse(buf.toString()),cur=JSON.parse(again.project),act=j.levels.find(l=>l.project&&l.project.id===cur.id)||j.levels[again.level??0];
    rec('edificio descargado · planta activa = pantalla','idéntica salvo dónde guarda las imágenes',noStore(act.project)===noStore(cur)?'idéntica':'distinta',noStore(act.project)===noStore(cur));
    rec('trazabilidad · edificio descargado = entrada','igual salvo dónde guarda las imágenes (navegador)',noStore(j)===noStore(inBuilding)?'igual':'distinto',noStore(j)===noStore(inBuilding));}
   else{const j=JSON.parse(buf.toString()),cur=JSON.parse(again.project);
    rec('proyecto descargado = pantalla','idéntico',JSON.stringify(j)===JSON.stringify(cur)?'idéntico':'distinto',JSON.stringify(j)===JSON.stringify(cur));
    const input=JSON.parse(bytes.toString()),geo=p=>JSON.stringify({rooms:p.rooms.map(r=>[r.name,r.polygon]),walls:p.walls.map(w=>[w.start,w.end,w.thicknessMm,w.heightMm,w.status]),openings:(p.openings||[]).map(o=>[o.kind,o.widthMm,o.offsetMm]),site:p.site??null,scale:p.scale.confidence});
    rec('trazabilidad · geometría, escala y emplazamiento de la entrada conservados','iguales a la entrada',geo(j)===geo(input)?'iguales':'cambiados',geo(j)===geo(input));}
   await page.keyboard.press('Escape').catch(()=>{});
  }catch(e){rec('proyecto descargado','descarga',`error: ${e.message.split('\n')[0]}`,false);}
  // 7 · Archivo HTML para el cliente: se descarga y se abre sin red en otro perfil.
  try{
   await page.locator('#workArea-deliver').click();const ws=page.locator('#professionalWorkspace');
   const card=ws.locator('.professional-card[data-module="client-file"]');await card.getByRole('button',{name:/Ver detalles/}).click();
   const panel=ws.locator('.perla-panel-open');const [d]=await Promise.all([page.waitForEvent('download',{timeout:60000}),panel.getByRole('button',{name:'Descargar archivo para el cliente',exact:true}).click()]);
   const file=await save(d);const html=fs.readFileSync(file,'utf8');await shot('05-entregar');
   const client=await env.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const net=[];client.on('request',r=>{if(!/^(data|file|blob):/.test(r.url()))net.push(r.url());});
   const cp=await client.newPage();const cerr=[];cp.on('pageerror',e=>cerr.push(e.message));await cp.goto('file://'+file);await cp.waitForTimeout(800);
   const text=await cp.locator('body').innerText();await cp.screenshot({path:path.join(out,'06-cliente-movil.png'),fullPage:false});await client.close();
   const name=inBuilding?inBuilding.name:JSON.parse(again.project).name;
   rec('cliente · abre sin red y sin errores','0 peticiones, 0 errores',`${net.length} peticiones, ${cerr.length} errores`,net.length===0&&cerr.length===0);
   rec('cliente · nombre del proyecto',name,text.includes(name)?name:'no aparece',text.includes(name));
   {const tot=ref.tipo==='edificio'?Math.round(ref.plantas.reduce((n,l)=>n+l.superficieUtilM2,0)*100)/100:ref.superficieUtilM2;rec('cliente · superficie útil',`${es(tot)} m²`,text.includes(`${es(tot)} m²`)?`${es(tot)} m²`:((text.match(/Superficie útil\s*([\d,]+)\s*m²/)||[])[1]||'no aparece')+(text.includes(`${es(tot)} m²`)?'':' m²'),text.includes(`${es(tot)} m²`));}
   rec('cliente · sin proyecto editable dentro','sin "walls"',/"walls"\s*:/.test(html)?'contiene walls':'sin walls',!/"walls"\s*:/.test(html));
   rec('cliente · sin texto chino visible','ninguno',CJK.test(text)?'hay CJK':'ninguno',!CJK.test(text));
   if(ref.ubicacion===null||ref.tipo==='edificio')rec('cliente · no inventa ubicación','sin coordenadas',/-?\d{1,2}\.\d{3,},\s*-?\d{1,3}\.\d{3,}/.test(text)?'coordenadas':'sin coordenadas',!/-?\d{1,2}\.\d{3,},\s*-?\d{1,3}\.\d{3,}/.test(text));
  }catch(e){rec('archivo para el cliente','descarga y apertura',`error: ${e.message.split('\n')[0]}`,false);}
  // 8 · Presupuesto BC3 (FIEBDC-3) leído con el códec de RUBIK desde el archivo descargado.
  try{
   await page.locator('#workArea-budget').click();const b=page.locator('[data-route="budget-edit"]');await b.waitFor({timeout:20000});await b.scrollIntoViewIfNeeded();await b.click();
   const dlg=page.locator('#budgetDialog[open]');await dlg.waitFor();await page.waitForTimeout(600);await shot('07-presupuesto');
   const dl=page.waitForEvent('download',{timeout:30000});await dlg.locator('#budgetBc3Export').click();const file=await save(await dl);
   const model=F.parse(new Uint8Array(fs.readFileSync(file)));const n=model.concepts.length;
   rec('BC3 · se lee con el códec FIEBDC-3',`conceptos > 0`,`${n} conceptos`,n>0);
   if(c.id==='E3'){const sums=model.concepts.map(x=>x.summary||'').join(' | ');
    rec('BC3 · reforma: demolición presente','partida de demolición',/demol|derrib/i.test(sums)?'presente':'ausente',/demol|derrib/i.test(sums),'según el catálogo de partidas de RUBIK; si no la modela, se registra como límite');}
   await page.evaluate(()=>document.querySelector('#budgetDialog')?.close());
  }catch(e){rec('presupuesto BC3','descarga y lectura',`error: ${e.message.split('\n')[0]}`,false);}
  rec('consola sin errores y sin red externa','0 y 0',`${w.errors.length} errores, ${w.external.length} externas`,w.errors.length===0&&w.external.length===0,w.errors.slice(0,3).join(' · ')||undefined);
 }finally{
  const video=page.video();await context.close();
  if(video){const v=await video.path().catch(()=>null);if(v&&fs.existsSync(v))fs.renameSync(v,path.join(out,`${c.key}-recorrido.webm`));}
  fs.writeFileSync(path.join(out,'comprobaciones.json'),JSON.stringify(checks,null,1)+'\n');
 }
 const failed=checks.filter(x=>x.estado==='FAIL');
 assert.equal(failed.length,0,`${c.key}: ${failed.length} comprobaciones en FAIL\n`+failed.map(f=>`- ${f.check}: esperado ${f.esperado} · real ${f.real}`).join('\n'));
});
