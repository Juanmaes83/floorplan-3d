// Corte 2 · Render y estilos · «Preparar una entrega desde una vista» (encargo ENTREGABLES-POR-ESTANCIA, 5bda9361).
// UNA galería: tarjetas con miniatura real, nombre, alcance y planta → ajustar (salida; estilos sólo con Imagen con IA)
// → revisar y entregar (PNG real, ZIP de Blender con la cámara y la identidad de la vista, IA simulada con antes/después).
// Accesos: Visor 3D (antes de grabar), Entregar, la Presentación editable y el capítulo activo del reproductor, que vuelve
// al mismo punto del vídeo. Edificio de dos plantas con el mismo nombre de estancia; cambio de revisión durante la
// preparación; sin 3D. Escritorio 1440 ES y móvil 390 EN táctil, sin chino visible y sin peticiones externas.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{execFile}=require('node:child_process'),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex'),{chromium}=require('playwright');
const B=require('../js/building-core.js'),P=require('../js/project-package.js'),T=require('../js/tracing-core.js'),F=require('./fixtures/building-fixture.cjs');
const budget=require('./helpers/render-budget.cjs');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'',OUT=process.env.QA_FILES||'';let server,browser,url;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.py':'text/plain','.woff2':'font/woff2'};
before(async()=>{server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;
  const data=await fs.readFile(f);res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');
  const range=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'');if(range){const a=+range[1],b=range[2]?+range[2]:data.length-1;res.statusCode=206;res.setHeader('Content-Range',`bytes ${a}-${b}/${data.length}`);res.setHeader('Accept-Ranges','bytes');return res.end(data.subarray(a,b+1));}
  res.end(data);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r));});
const CJK=/[㐀-鿿豈-﫿]/;
const PNG1='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const shot=async(page,name)=>{if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});};
async function context(viewport,lang,mobile,init){const c=await browser.newContext({viewport,isMobile:!!mobile,hasTouch:!!mobile,acceptDownloads:true,locale:lang==='en'?'en-GB':'es-ES'});
 await c.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);if(init)await c.addInitScript(init);return c;}
// Peticiones: todo local; /api/render simulado (nunca un proveedor real) y contado.
async function guard(page){const g={external:[],errors:[],ai:[]};page.on('pageerror',e=>g.errors.push(e.message));
 await page.route('**/*',r=>{const u=r.request().url();
  if(u.startsWith(url+'api/render')){g.ai.push(JSON.parse(r.request().postData()||'{}'));return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({image:PNG1,model:'simulado',style:'warm',generatedAt:'2026-12-03T12:00:00Z'})});}
  if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();g.external.push(u);return r.abort();});return g;}
const press=async(page,sel,mobile)=>{const l=typeof sel==='string'?page.locator(sel):sel;await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();};
const state=page=>page.evaluate(()=>RubikRenderFlow.state);
const idle=page=>page.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:600000});
const visibleText=page=>page.evaluate(()=>document.body.innerText);
const pngSize=b=>({width:b.readUInt32BE(16),height:b.readUInt32BE(20)});
async function download(page,sel,mobile){const d=page.waitForEvent('download');await press(page,sel,mobile);const f=await d,p=await f.path(),bytes=await fs.readFile(p);
 if(OUT){await fs.mkdir(OUT,{recursive:true});await fs.writeFile(path.join(OUT,f.suggestedFilename()),bytes);}return {name:f.suggestedFilename(),bytes,file:p};}
const unzip=(file,entry)=>new Promise((res,rej)=>execFile('unzip',['-p',file,entry],{encoding:'buffer',maxBuffer:60e6},(e,out)=>e?rej(e):res(out)));
const listZip=file=>new Promise((res,rej)=>execFile('unzip',['-Z1',file],(e,out)=>e?rej(e):res(out.trim().split('\n'))));
const near=(a,b,eps=1e-3)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<eps);
// Lo que Render no debe tocar: el proyecto guardado, el historial y el modo de vista.
const model=page=>page.evaluate(()=>({project:JSON.stringify(FloorPlanApp.project),undo:undoStack.length,redo:redoStack.length,entry:FloorPlanApp.entryId}));
// El acceso al Asistente dentro de Render va en flujo (sin sticky) y no se superpone a ningún botón visible del diálogo.
const noOverlap=page=>page.evaluate(()=>{const a=document.getElementById('assistantAccess');if(!a||!document.getElementById('renderFlowDialog').contains(a))return true;
 const r=a.getBoundingClientRect();return a.hasAttribute('data-inline')&&[...document.querySelectorAll('#renderFlowDialog button')].filter(b=>b.offsetParent&&!a.contains(b)).every(b=>{const q=b.getBoundingClientRect();return q.right<=r.left||q.left>=r.right||q.bottom<=r.top||q.top>=r.bottom;});});
const cardIndex=async(page,re)=>(await state(page)).cards.findIndex(c=>re.test(c.label));
// Diagnóstico de CI (C2-C y C2-F fallaron por tiempo en los intentos 1 y 2 de #342 sobre eb1807eb). No cambia el producto
// ni ninguna espera. Cada paso de la prueba, una muestra periódica del grabador, de Render y de la IA simulada, y los avisos y
// errores de la página quedan en el TAP (stderr y diagnósticos) y en qa-results/historical/c2-diagnostico-<prueba>.json,
// que CI sube como artefacto. Al fallar o agotar el plazo, t.after deja el último paso y el estado final.
const DIAG_MS=+process.env.C2_DIAG_MS||30000,DIAG_DIR=process.env.C2_DIAG_DIR||path.join(root,'qa-results','historical');
const foto=page=>Promise.race([page.evaluate(()=>{const q=s=>document.querySelector(s),v=q('#tourVideoDialog'),r=window.RubikRenderFlow?.state,a=q('#aiRenderDialog'),res=window.FloorPlanTourVideo?.result;
  return {visible:document.visibilityState,
   video:{abierto:!!v?.open,estado:q('#tourVideoStatus')?.textContent||'',grabando:!!v?.querySelector('#tourVideoCancel'),inicio:!!v?.querySelector('#tourVideoGo'),reproductor:!!v?.querySelector('#tourVideoPreview'),
    filmOcupado:!!window.FloorPlanPresentationFilm?.busy,resultado:res?{frames:res.frames,fps:res.fps,durationMs:res.durationMs,bytes:res.blob?.size,elapsedMs:res.elapsedMs}:null},
   render:r?{open:r.open,busy:r.busy,restoring:r.restoring,mode:r.mode,origin:r.origin,selected:r.selected?.label??null,stale:!!document.getElementById('renderFlowStale')?.offsetParent}:null,
   ia:{abierto:!!a?.open,estado:q('#aiRenderStatus')?.textContent||'',resultados:window.FloorPlanAIRender?.results?.length??null},
   dialogos:[...document.querySelectorAll('dialog[open]')].map(d=>d.id)};}),
  new Promise(r=>setTimeout(()=>r({sinRespuesta:'la página no respondió en 5 s'}),5000))]).catch(e=>({error:e.message}));
function traza(t,page,id,g){const t0=Date.now(),s=()=>Math.round((Date.now()-t0)/1000),log={prueba:id,muestraCadaMs:DIAG_MS,pasos:[],muestras:[],consola:[],errores:g.errors};let paso='inicio';
 const linea=(k,v)=>process.stderr.write(`[diag ${id} +${s()}s] ${k}: ${typeof v==='string'?v:JSON.stringify(v)}\n`);
 page.on('console',m=>{if(!['error','warning'].includes(m.type()))return;const e={s:s(),paso,tipo:m.type(),texto:m.text().slice(0,500)};if(log.consola.length<200)log.consola.push(e);
  if(m.type()==='error'||/presentation-film|VideoEncoder|tour-video|encoder/i.test(e.texto))linea('consola',e);});
 page.on('pageerror',e=>linea('error de página',{paso,mensaje:e.message}));page.on('crash',()=>linea('página','se cerró de forma inesperada (crash)'));
 let ocupado=false;const iv=setInterval(async()=>{if(ocupado)return;ocupado=true;const m={s:s(),paso,...await foto(page)};log.muestras.push(m);linea('muestra',m);ocupado=false;},DIAG_MS);
 t.after(async()=>{clearInterval(iv);const fin={s:s(),paso,...await foto(page)};log.final=fin;log.duracionS=s();
  const errs=log.consola.filter(c=>c.tipo==='error');
  t.diagnostic(`diag ${id} · último paso: ${paso} · ${s()} s`);t.diagnostic(`diag ${id} · estado final: ${JSON.stringify(fin)}`);
  t.diagnostic(`diag ${id} · errores de página ${g.errors.length} · errores de consola ${errs.length}${g.errors.length?' · '+g.errors.slice(-3).join(' | '):''}${errs.length?' · '+errs.slice(-3).map(e=>e.texto).join(' | '):''}`);
  try{await fs.mkdir(DIAG_DIR,{recursive:true});await fs.writeFile(path.join(DIAG_DIR,`c2-diagnostico-${id}.json`),JSON.stringify(log,null,1));}catch(e){t.diagnostic('diag: no se pudo escribir el JSON · '+e.message);}});
 return {paso(n){paso=n;log.pasos.push({s:s(),paso:n});linea('paso',n);}};}

test('C2-A · Visor 3D antes de grabar (1440 ES): tarjetas reales → Dormitorio → encuadre → PNG, ZIP, IA simulada; cambio de revisión',{timeout:1500000},async t=>{
 const ctx=await context({width:1440,height:900},'es');t.after(()=>ctx.close());const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(120000);
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.RubikRenderFlow&&window.View3D&&FloorPlanApp.project);
 await page.evaluate(()=>setView('3d'));await page.locator('#renderFlowOpen3d').waitFor({state:'visible'});
 const m0=await model(page),env0=await page.evaluate(()=>View3D.environment3D);
 await page.locator('#renderFlowOpen3d').click();await page.locator('#renderFlowCamera').waitFor();
 let s=await state(page);assert.deepEqual(s.cards.map(c=>c.label),['Vista general','Salón','Dormitorio principal','Dormitorio juvenil','Dormitorio infantil','Vista 3D actual']);
 assert.deepEqual(s.cards.map(c=>c.scope),['project','room','room','room','room','free']);assert.equal(s.selected.label,'Vista general');
 await idle(page);s=await state(page);assert.ok(s.cards.every(c=>c.state==='ok'),'todas las tarjetas tienen miniatura real');
 assert.equal(await page.locator('.render-flow-card img:not([src])').count(),0);assert.equal(g.ai.length,0,'abrir Render no pide nada a la IA');
 assert.equal(await page.locator('#renderFlow-style-natural').count(),0,'los estilos sólo aparecen con Imagen con IA');
 // Teclado: flechas en el grupo de tarjetas; luego elegir Dormitorio principal.
 await page.locator('#renderFlowCard-0').focus();await page.keyboard.press('ArrowRight');assert.equal((await state(page)).selected.label,'Salón');
 await page.locator('#renderFlowCard-'+await cardIndex(page,/^Dormitorio principal$/)).click();s=await state(page);assert.equal(s.selected.label,'Dormitorio principal');assert.equal(s.selected.scope,'room');
 await shot(page,'c2-a-1-tarjetas');
 // Ajustar encuadre: el visor queda libre, la pose vuelve a la MISMA tarjeta y la miniatura se rehace.
 const di=await cardIndex(page,/^Dormitorio principal$/);await page.locator('#renderFlowAdjust-'+di).click();await page.locator('#renderFlowAdjustBar').waitFor();
 assert.equal(await page.locator('#renderFlowDialog').evaluate(d=>d.open),false);await shot(page,'c2-a-2-ajustar');
 const before=await page.evaluate(()=>View3D.presentationPose().position);
 await page.mouse.move(720,450);await page.mouse.down();await page.mouse.move(640,430,{steps:12});await page.mouse.up();await page.waitForTimeout(400);
 // La pose se mide en el MISMO instante del clic de confirmación (auditoría del 03/12/2026): es la que el profesional aprueba.
 const moved=await page.evaluate(()=>{const p=View3D.presentationPose().position;document.getElementById('renderFlowAdjustDone').click();return p;});assert.ok(!near(before,moved),'el arrastre mueve la cámara');await page.locator('#renderFlowDialog[open]').waitFor();await idle(page);
 s=await state(page);assert.equal(s.selected.label,'Dormitorio principal');assert.ok(s.selected.pose&&near(s.selected.pose.position,moved),'la pose ajustada queda en la tarjeta');
 assert.equal(s.cards[di].adjusted,true);assert.match(await page.locator(`#renderFlowCard-${di}`).innerText(),/Encuadre ajustado/);
 // Captura: PNG real con el compositor de entrega + vista limpia nativa, de la vista y revisión elegidas.
 await page.locator('#renderFlowCapture').click();await idle(page);s=await state(page);
 assert.equal(s.capture.width,1600);assert.equal(s.capture.height,900);assert.equal(s.capture.identity.stopId,s.selected.stopId);assert.equal(s.capture.identity.revision,s.selected.revision);assert.ok(near(s.capture.pose.position,moved));
 const dpng=await download(page,'#renderFlowDownloadDelivery');assert.deepEqual(pngSize(dpng.bytes),{width:1600,height:1000});assert.match(dpng.name,new RegExp(`dormitorio-principal-r${s.selected.revision}-entrega-1600x1000\\.png$`));
 const cpng=await download(page,'#renderFlowDownloadClean');assert.deepEqual(pngSize(cpng.bytes),{width:1600,height:900});
 // Decisión del propietario (03/12/2026): encuadre centrado de entrega y la previa de Render como referencia de la salida.
 // La previa son EXACTAMENTE los bytes de la vista limpia descargada (y, más abajo, la fuente de la IA).
 const dataBytes=src=>Buffer.from(String(src).split(',')[1]||'','base64');
 assert.equal(sha(dataBytes(await page.locator('.render-flow-preview img').first().getAttribute('src'))),sha(cpng.bytes),'previa de Render = vista limpia descargada');
 await shot(page,'c2-a-3-captura');
 // Escena para Blender: alcance explícito, ZIP real con la cámara de la vista y su identidad (parada, estancia, revisión).
 await page.locator('#renderFlow-output-blender').click();assert.match(await page.locator('#renderFlowSceneScope').innerText(),/Estancia · Dormitorio principal\. La cámara RUBIK_camera encuadra esta estancia; el ZIP contiene la planta completa/);
 assert.match(await page.locator('#renderFlowLightScope').innerText(),/^Luz: la elegida viaja al kit de Blender \(sol y cielo\)\. Entorno: sólo en la imagen de referencia\. «Neutra» y «Cálida» son las luces de la Presentación\./,'alcance de la luz en la escena');
 assert.ok(await noOverlap(page),'el Asistente no tapa controles del diálogo');
 await page.locator('#renderFlowScenePrepare').click();await idle(page);s=await state(page);assert.equal(s.scene.identity.stopId,s.selected.stopId);
 const zip=await download(page,'#renderFlowSceneDownload');assert.match(zip.name,new RegExp(`dormitorio-principal-r${s.selected.revision}\\.zip$`));
 const files=await listZip(zip.file);for(const f of ['scene.glb','manifest.json','referencia-rubik.png'])assert.ok(files.includes(f),f);
 const man=JSON.parse(await unzip(zip.file,'manifest.json'));
 assert.equal(man.selection.stopId,s.selected.stopId);assert.equal(man.selection.roomId,'rom_master');assert.equal(man.selection.scope,'room');assert.equal(man.selection.revision,s.selected.revision);
 assert.ok(near(man.scene.view.camera.position,s.selected.pose.position,1e-4),'cámara del manifiesto = pose elegida');
 assert.ok(near(man.scene.view.camera.position,s.capture.pose.position,1e-4),'PNG y ZIP: la misma cámara');assert.equal(s.capture.identity.revision,s.scene.identity.revision,'PNG y ZIP: la misma revisión');
 const ref=pngSize(await unzip(zip.file,'referencia-rubik.png'));assert.ok(ref.width>0&&ref.height>0);
 await shot(page,'c2-a-4-blender');
 // Imagen con IA: cambiar de estilo no mueve la cámara ni la vista; abrir no pide nada; IA simulada; antes/después.
 await page.locator('#renderFlow-output-ai').click();const pose1=await page.evaluate(()=>View3D.presentationPose().position);
 await page.locator('#renderFlow-style-warm').click();s=await state(page);assert.equal(s.style,'warm');assert.equal(s.selected.label,'Dormitorio principal');
 assert.ok(near(await page.evaluate(()=>View3D.presentationPose().position),pose1),'el estilo no mueve la cámara');
 assert.equal(await page.locator('[id^=renderFlow-style-]').count(),6);assert.match(await page.locator('#renderFlowAIAvailability').innerText(),/sin comprobar en esta sesión/);assert.equal(g.ai.length,0);
 await page.locator('#renderFlowAIOpen').click();const ai=page.locator('#aiRenderDialog');await ai.waitFor();assert.equal(await page.evaluate(()=>document.querySelectorAll('dialog[open]').length),1,'un solo diálogo activo');
 assert.equal(sha(dataBytes(await ai.locator('figure.is-real img').getAttribute('src'))),sha(cpng.bytes),'la IA parte de la misma captura ajustada que el PNG');
 assert.equal(await ai.locator('#aiRenderStyle').inputValue(),'warm');
 await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');await ai.locator('#aiRenderGo').click();
 await page.waitForFunction(()=>FloorPlanAIRender.results.length===1);assert.equal(g.ai.length,1);assert.deepEqual(Object.keys(g.ai[0]).sort(),['image','style']);assert.equal(g.ai[0].style,'warm');
 await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();
 assert.equal(await page.locator('#renderFlowCompare figure.is-real').count(),1);assert.equal(await page.locator('#renderFlowCompare figure.is-ai').count(),1);
 assert.match(await page.locator('#renderFlowCompare').innerText(),/Antes · captura del modelo[\s\S]*Después · Imagen con IA · orientativa · Cálido · origen: captura de Dormitorio principal/);
 assert.equal((await state(page)).selected.label,'Dormitorio principal','volver de la IA conserva la vista');await shot(page,'c2-a-5-antes-despues');
 // Reencuadrar y volver a capturar con la MISMA luz y estilo: la captura nueva es otra fuente y abre SU antes/después;
 // el resultado de la captura anterior se retira de la comparación (auditoría, bloqueo 1).
 const capA=await state(page),aiA=await page.evaluate(()=>FloorPlanAIRender.results[0].image);
 await page.locator('#renderFlowAdjust-'+di).click();await page.locator('#renderFlowAdjustBar').waitFor();
 await page.mouse.move(720,450);await page.mouse.down();await page.mouse.move(790,470,{steps:12});await page.mouse.up();await page.waitForTimeout(400);
 const moved2=await page.evaluate(()=>{const p=View3D.presentationPose().position;document.getElementById('renderFlowAdjustDone').click();return p;});assert.ok(!near(moved,moved2),'otro encuadre');
 await page.locator('#renderFlowDialog[open]').waitFor();await idle(page);await page.locator('#renderFlow-output-capture').click();await page.locator('#renderFlowCapture').click();await idle(page);
 let capB=await state(page);assert.ok(near(capB.capture.pose.position,moved2),'la captura nueva usa el encuadre nuevo');assert.notEqual(capB.capture.aiKey,capA.capture.aiKey,'otra captura, otra clave');
 assert.equal(capB.style,'warm');assert.equal(capB.light,capA.light);
 await page.locator('#renderFlow-output-ai').click();assert.equal(await page.locator('#renderFlowCompare figure.is-ai').count(),0,'el resultado anterior no se muestra como «Después» de la captura nueva');
 await page.locator('#renderFlowAIEmpty').waitFor();
 await page.locator('#renderFlowAIOpen').click();await ai.waitFor();assert.equal(g.ai.length,1,'abrir el diálogo no pide nada');await ai.locator('#aiRenderGo').click();
 await page.waitForFunction(()=>FloorPlanAIRender.results.length===2);assert.equal(g.ai.length,2);
 await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();
 const after=await page.evaluate(()=>{const rs=FloorPlanAIRender.results;return {keys:rs.map(r=>r.viewId),shown:[...document.querySelectorAll('#renderFlowCompare figure.is-ai img')].map(i=>i.src),before:document.querySelector('#renderFlowCompare figure.is-real img').src};});
 assert.deepEqual(after.keys,[capA.capture.aiKey,capB.capture.aiKey],'cada generación ligada a su captura');assert.equal(after.shown.length,1,'un solo «Después»: el de la captura nueva');
 assert.equal(after.before,await page.evaluate(()=>document.querySelector('#renderFlowPreview img').src),'«Antes» = la captura nueva');await shot(page,'c2-a-6-antes-despues-recaptura');
 assert.ok(aiA.startsWith('data:image/'));
 assert.ok(!CJK.test(await visibleText(page)),'sin chino visible');
 const m1=await model(page);assert.deepEqual(m1,m0,'Render no cambia el proyecto ni el historial');
 // Cambio de revisión durante la preparación: nada se etiqueta ni se guarda; se ofrece una vista actual.
 await page.locator('#renderFlow-output-capture').click();
 await page.evaluate(()=>{document.getElementById('renderFlowCapture').click();FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=10;return {ok:true,project:q};});});
 await idle(page);assert.match(await page.locator('#renderFlowStatus').innerText(),/El proyecto cambió durante la preparación \(revisión .* → .*\): no se ha etiquetado ni guardado ningún resultado/);
 s=await state(page);assert.equal(s.capture.current,false,'la captura anterior ya no es actual');assert.equal(await page.locator('#renderFlowDownloadDelivery').isDisabled(),true);
 await page.locator('#renderFlowStale').waitFor();await page.locator('#renderFlowRefresh').click();await idle(page);
 s=await state(page);assert.equal(s.selected.stopId,'room:rom_master','la galería actual mantiene la vista elegida');assert.ok(s.cards.every(c=>c.state==='ok'));assert.equal(s.capture,null);
 // Volver: Escape restaura ambiente, modo y foco.
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);await page.waitForTimeout(500);
 assert.deepEqual(await page.evaluate(()=>({mode:FloorPlanApp.viewMode,env:View3D.environment3D,focus:document.activeElement?.id,open:document.querySelectorAll('dialog[open]').length})),{mode:'3d',env:env0,focus:'renderFlowOpen3d',open:0});
 assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});

test('C2-B · Entregar → Render en móvil 390 EN táctil: Salón, captura y vuelta a Entregar',{timeout:900000},async t=>{
 const ctx=await context({width:390,height:844},'en',true);t.after(()=>ctx.close());const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(120000);
 await page.goto(url);await page.locator('#welcomeExample').tap();await page.waitForFunction(()=>window.RubikRenderFlow&&window.View3D&&FloorPlanApp.project);
 const m0=await model(page);await press(page,'#workArea-deliver',true);await press(page,'[data-route="render-flow"]',true);await page.locator('#renderFlowCamera').waitFor();await idle(page);
 let s=await state(page);assert.equal(s.origin,'deliver');assert.deepEqual(s.cards.slice(0,3).map(c=>c.label),['Overview','Living Room','Master Bedroom']);
 assert.ok(await page.locator('#renderFlowDialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1),'sin desbordamiento horizontal');
 await press(page,'#renderFlowCard-'+await cardIndex(page,/^Living Room$/),true);s=await state(page);assert.equal(s.selected.label,'Living Room');
 await shot(page,'c2-b-1-movil-salon');
 await press(page,'#renderFlowCapture',true);await idle(page);s=await state(page);assert.equal(s.capture.identity.stopId,s.selected.stopId);
 const png=await download(page,'#renderFlowDownloadClean',true);assert.deepEqual(pngSize(png.bytes),{width:1600,height:900});assert.match(png.name,/living-room/);
 await press(page,'#renderFlow-output-blender',true);assert.match(await page.locator('#renderFlowSceneScope').innerText(),/Room · Living Room\. The RUBIK_camera frames this room; the ZIP contains the whole level/);
 assert.match(await page.locator('#renderFlowLightScope').innerText(),/^Light: the chosen one goes to the Blender kit \(sun and sky\)\. Setting: only in the reference image\./);
 await page.locator('#renderFlowDialog').evaluate(d=>d.scrollTop=d.scrollHeight);assert.ok(await noOverlap(page),'móvil: el Asistente no tapa controles del diálogo');
 await press(page,'#renderFlow-output-ai',true);assert.equal(await page.locator('[id^=renderFlow-style-]').count(),6);await shot(page,'c2-b-2-movil-ia');
 assert.ok(!CJK.test(await visibleText(page)),'sin chino visible en EN');
 await press(page,'#renderFlowClose',true);await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);await page.waitForTimeout(500);
 assert.deepEqual(await page.evaluate(()=>({area:FloorPlanProfessionalUI.area,suspended:View3D.suspended,route:document.activeElement?.dataset?.route||null})),{area:'deliver',suspended:true,route:'render-flow'});
 assert.deepEqual(await model(page),m0);assert.deepEqual(g.ai,[]);assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});

test('C2-C · Presentación y capítulo activo: Dormitorio elegido y visible → Salón → vuelta al mismo punto del vídeo',{timeout:budget(1000000)},async t=>{
 const ctx=await context({width:1440,height:900},'es');const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(180000);const d=traza(t,page,'C2-C',g);t.after(()=>ctx.close());
 d.paso('abrir el proyecto de ejemplo');
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanTourVideo&&window.View3D&&window.RubikRenderFlow);const m0=await model(page);
 d.paso('Entregar → Preparar presentación');await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 const rows=page.locator('#presentationConfig .presentation-room-row');const rn=await rows.count();
 for(let i=0;i<rn;i++){const row=rows.nth(i),name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
 d.paso('iniciar la presentación');await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 const settled=()=>page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:180000});await settled();
 // Presentación editable: una acción junto a las existentes, con la parada actual ya elegida.
 const prep=page.locator('#presentationTools #presentationPrepareDelivery');assert.equal(await prep.innerText(),'Preparar entrega de esta vista');
 const pose0=await page.evaluate(()=>View3D.presentationPose().position);
 d.paso('Render desde la presentación');await prep.click();await page.locator('#renderFlowCamera').waitFor();let s=await state(page);
 assert.equal(s.mode,'presentation');assert.equal(s.selected.label,'Vista general');assert.deepEqual(s.cards.map(c=>c.label),['Vista general','Dormitorio principal','Salón','Vista 3D actual'],'las paradas de la Presentación');
 await idle(page);await shot(page,'c2-c-1-desde-presentacion');
 d.paso('cerrar Render y volver a la pose');await page.keyboard.press('Escape');await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);await page.waitForTimeout(500);
 assert.deepEqual(await page.evaluate(()=>({active:FloorPlanPresentation.active,cur:FloorPlanPresentation.current?.id,focus:document.activeElement?.id})),{active:true,cur:'overview',focus:'presentationPrepareDelivery'});
 assert.ok(near(await page.evaluate(()=>View3D.presentationPose().position),pose0),'vuelve a la misma pose de la Presentación');
 // En una estancia, la acción lo dice.
 d.paso('paradas de la presentación');await page.locator('.presentation-stops button').nth(1).click();await settled();assert.equal(await prep.innerText(),'Preparar entrega de esta estancia');
 await page.locator('.presentation-stops button').nth(0).click();await settled();
 // Vídeo cinematográfico real; el capítulo activo abre Render con su tarjeta elegida y visible.
 if(!await page.evaluate(()=>FloorPlanPresentationFilm.disponible())){t.diagnostic('sin H.264: no hay capítulos que probar');return;}
 d.paso('abrir el diálogo de vídeo');await page.locator('#presentationVideo').click();const dlg=page.locator('#tourVideoDialog');await dlg.waitFor();await dlg.locator('input[name=tourVideoMode][value=cine]').check();
 d.paso('grabar el vídeo cinematográfico (espera del reproductor)');await dlg.locator('#tourVideoGo').click();
 // Exportación fotograma a fotograma, el mismo vídeo y el mismo presupuesto que C1-C (c1-video-cinematografico): en CI
 // (SwiftShader, RENDER_TIME_SCALE=3) tarda unos 1300-1800 s y la espera fija de 1500 s se agotaba al 76 % con la
 // exportación avanzando, sin errores ni segunda codificación (diagnóstico de e5cac6d4). Sin escala: 840 s.
 await dlg.locator('#tourVideoPreview').waitFor({timeout:budget(840000)});
 d.paso('reproductor visible');
 const ch=await page.evaluate(()=>FloorPlanTourVideo.chapters());const di=ch.findIndex(c=>c.label==='Dormitorio principal');assert.ok(di>0);
 assert.equal(await dlg.locator('#tourVideoPrepare').innerText(),'Preparar entrega de esta vista','apertura = vista general');
 d.paso('capítulo Dormitorio principal');await dlg.locator('#tourVideoChapter-'+di).click();await page.waitForFunction(ms=>Math.abs(document.getElementById('tourVideoPreview').currentTime*1000-ms)<50,ch[di].atMs);
 // La etiqueta sigue al capítulo activo cuando el reproductor llega a él (auditoría: se espera su actualización, no se lee en el mismo instante).
 await page.waitForFunction(()=>document.getElementById('tourVideoPrepare')?.textContent==='Preparar entrega de esta estancia');
 await page.evaluate(ms=>{document.getElementById('tourVideoPreview').currentTime=ms/1000+0.4;},ch[di].atMs);await page.waitForTimeout(200);
 const at=await page.evaluate(()=>document.getElementById('tourVideoPreview').currentTime);await shot(page,'c2-c-2-reproductor');
 d.paso('Render desde el capítulo');await dlg.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();s=await state(page);
 assert.equal(s.origin,'video');assert.equal(s.selected.label,'Dormitorio principal');assert.equal(s.selected.stopId,ch[di].stop);
 assert.equal(await page.evaluate(()=>document.querySelectorAll('dialog[open]').length),1,'un solo diálogo activo');
 assert.ok(await page.evaluate(()=>{const c=document.querySelector('.render-flow-card[aria-checked="true"]'),r=c.getBoundingClientRect(),p=c.parentElement.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1;}),'la tarjeta elegida está a la vista');
 await idle(page);await shot(page,'c2-c-3-render-dormitorio');
 // Cambiar a Salón: la previa y las salidas siguen la selección.
 d.paso('Salón: previa, captura y Blender');await page.locator('#renderFlowCard-'+await cardIndex(page,/^Salón$/)).click();s=await state(page);assert.equal(s.selected.label,'Salón');
 assert.match(await page.locator('#renderFlowPreviewInfo').innerText(),/Salón · revisión/);
 await page.locator('#renderFlowCapture').click();await idle(page);s=await state(page);assert.equal(s.capture.identity.view,'Salón');assert.match(s.capture.cleanName,/-salon-/);
 await page.locator('#renderFlow-output-blender').click();assert.match(await page.locator('#renderFlowSceneScope').innerText(),/Estancia · Salón/);await shot(page,'c2-c-4-render-salon');
 // Volver: el reproductor en el mismo punto del vídeo y con el foco en la acción; la Presentación sigue donde estaba.
 d.paso('volver al reproductor');await page.locator('#renderFlowClose').click();await dlg.locator('#tourVideoPreview').waitFor();
 await page.waitForFunction(t=>Math.abs(document.getElementById('tourVideoPreview').currentTime-t)<0.05,at);
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'tourVideoPrepare');
 assert.deepEqual(await page.evaluate(()=>({active:FloorPlanPresentation.active,cur:FloorPlanPresentation.current?.id})),{active:true,cur:'overview'});
 assert.ok(FloorPlanTourVideoOK(await page.evaluate(()=>!!FloorPlanTourVideo.current)),'el vídeo sigue siendo la salida actual');
 assert.ok(!CJK.test(await visibleText(page)));await shot(page,'c2-c-5-vuelta-reproductor');
 d.paso('comprobaciones finales');assert.deepEqual(await model(page),m0);assert.deepEqual(g.ai,[]);assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});
const FloorPlanTourVideoOK=v=>v===true;

// Composición Ferrow A + Corte 2: con la apertura «De los dibujos a la maqueta», el capítulo de 0:00 es la vista general
// y cada capítulo de estancia (Dormitorio principal, Salón) abre SU estancia en Render y vuelve al mismo segundo y foco.
test('C2-C · Apertura «De los dibujos a la maqueta»: 0:00 → vista general; Dormitorio principal y Salón → su estancia y vuelta al mismo punto',{timeout:budget(1000000)},async t=>{
 const ctx=await context({width:1440,height:900},'es');const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(180000);const d=traza(t,page,'C2-C maqueta',g);t.after(()=>ctx.close());
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanTourVideo&&window.View3D&&window.RubikRenderFlow);const m0=await model(page);
 await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 const rows=page.locator('#presentationConfig .presentation-room-row');const rn=await rows.count();
 for(let i=0;i<rn;i++){const row=rows.nth(i),name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:180000});
 if(!await page.evaluate(()=>FloorPlanPresentationFilm.disponible())){t.diagnostic('sin H.264: no hay capítulos que probar');return;}
 d.paso('grabar con la apertura');await page.locator('#presentationVideo').click();const dlg=page.locator('#tourVideoDialog');await dlg.waitFor();
 await dlg.locator('input[name=tourVideoMode][value=cine]').check();await dlg.locator('#tourVideoMaqueta').check();await dlg.locator('#tourVideoGo').click();
 await dlg.locator('#tourVideoPreview').waitFor({timeout:budget(840000)});
 const ch=await page.evaluate(()=>FloorPlanTourVideo.chapters());
 assert.deepEqual({stop:ch[0].stop,label:ch[0].label,atMs:ch[0].atMs},{stop:'apertura',label:'De los dibujos a la maqueta',atMs:0},'capítulo de la apertura en 0:00');
 const video=()=>page.evaluate(()=>document.getElementById('tourVideoPreview').currentTime);
 const ir=async(i,dt)=>{await dlg.locator('#tourVideoChapter-'+i).click();await page.waitForFunction(ms=>Math.abs(document.getElementById('tourVideoPreview').currentTime*1000-ms)<50,ch[i].atMs);
  if(dt)await page.evaluate(ms=>{document.getElementById('tourVideoPreview').currentTime=ms;},ch[i].atMs/1000+dt);await page.waitForTimeout(200);return video();};
 const volver=async at=>{await page.locator('#renderFlowClose').click();await dlg.locator('#tourVideoPreview').waitFor();
  await page.waitForFunction(t=>Math.abs(document.getElementById('tourVideoPreview').currentTime-t)<0.05,at);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'tourVideoPrepare','foco en la acción al volver');};
 // 0:00 · la apertura es la vista general.
 d.paso('0:00 → Render');let at=await ir(0,1.2);
 await page.waitForFunction(()=>document.getElementById('tourVideoPrepare')?.textContent==='Preparar entrega de esta vista');
 await dlg.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();let s=await state(page);
 assert.equal(s.origin,'video');assert.equal(s.selected.label,'Vista general');await idle(page);await shot(page,'c2-c-maqueta-1-apertura-render');await volver(at);
 // Cada estancia, desde SU capítulo.
 for(const name of ['Dormitorio principal','Salón']){
  const i=ch.findIndex(c=>c.label===name);assert.ok(i>0,name);d.paso(name+' → Render');at=await ir(i,.4);
  await page.waitForFunction(()=>document.getElementById('tourVideoPrepare')?.textContent==='Preparar entrega de esta estancia');
  await dlg.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();s=await state(page);
  assert.equal(s.origin,'video');assert.equal(s.selected.label,name);assert.equal(s.selected.stopId,ch[i].stop);
  assert.equal(await page.evaluate(()=>document.querySelectorAll('dialog[open]').length),1,'un solo diálogo activo');
  await idle(page);await shot(page,'c2-c-maqueta-'+(i+1)+'-'+(name==='Salón'?'salon':'dormitorio')+'-render');await volver(at);
 }
 assert.deepEqual(await page.evaluate(()=>({active:FloorPlanPresentation.active,cur:FloorPlanPresentation.current?.id})),{active:true,cur:'overview'});
 assert.ok(!CJK.test(await visibleText(page)));await shot(page,'c2-c-maqueta-vuelta-reproductor');
 assert.deepEqual(await model(page),m0);assert.deepEqual(g.ai,[]);assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});

// Dos estancias con el MISMO nombre en plantas distintas (con la misma ID, el caso más difícil, y con IDs distintas): cada
// tarjeta produce PNG, ZIP de Blender e imagen con IA de SU planta, y los archivos de una planta no son los de la otra.
for(const [variant,sameId] of [['misma ID',true],['IDs distintas',false]])
test(`C2-D · Edificio de dos plantas con una estancia homónima (${variant}): PNG, ZIP e IA de la planta correcta y vuelta a la planta de origen`,{timeout:1200000},async t=>{
 const ctx=await context({width:1440,height:900},'es');t.after(()=>ctx.close());const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(180000);
 await page.goto(url);await page.waitForFunction(()=>window.RubikRenderFlow&&window.View3D&&window.FloorPlanAIRender);await require('./editor-fixture.cjs')(page);
 const fx=F.build(),ground=fx.building.levels[0].project,upper=fx.building.levels[1].project,rid=ground.rooms[0].id;
 if(sameId){for(const o of upper.objects)if(o.roomId===upper.rooms[0].id)o.roomId=rid;upper.rooms[0].id=rid;}
 upper.rooms[0].name=ground.rooms[0].name;B.validate(fx.building);
 const ids={[fx.building.levels[0].id]:{project:ground.id,room:rid,name:'Planta baja',slug:'planta-baja'},[fx.building.levels[1].id]:{project:upper.id,room:upper.rooms[0].id,name:'Planta primera',slug:'planta-primera'}};
 const {entries}=await B.packageEntries(fx.building,im=>fx.bytesFor(im.id),T.imageInfo),zip=Buffer.from(await P.zip(entries,{check:B.packagePath}).arrayBuffer());
 await page.locator('#uploadIn').setInputFiles({name:'edificio.zip',mimeType:'application/zip',buffer:zip});
 await page.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2,null,{timeout:120000});
 const KEY='rubik-sota-project-library-v1',snap=()=>page.evaluate(k=>{const lib=JSON.parse(localStorage.getItem(k)),e=lib.entries.find(x=>x.id===lib.activeId);return {building:JSON.stringify(e.building),level:FloorPlanBuildingUI.context.levelId,undo:undoStack.length,redo:redoStack.length};},KEY);
 const b0=await snap();await page.evaluate(()=>setView('3d'));await page.locator('#renderFlowOpen3d').click();await page.locator('#renderFlowCamera').waitFor();await idle(page);
 let s=await state(page);
 // Por planta e ID, no por un orden fijo: la planta baja tiene más estancias (auditoría del 03/12/2026).
 assert.deepEqual(s.cards.filter(c=>c.scope==='level').map(c=>[c.label,c.levelName]),[['Vista general','Planta baja'],['Vista general','Planta primera']]);
 const kitchens=s.cards.filter(c=>c.scope==='room'&&c.label==='Cocina');
 assert.deepEqual(kitchens.map(c=>[c.label,c.levelName,c.roomId]),[['Cocina','Planta baja',rid],['Cocina','Planta primera',ids[fx.building.levels[1].id].room]]);
 assert.equal(new Set(kitchens.map(c=>c.key)).size,2,'misma estancia en dos plantas: dos tarjetas distintas');
 const other=kitchens.find(c=>c.levelId!==b0.level);assert.ok(other);
 assert.match(await page.locator('.render-flow-card').nth(s.cards.findIndex(c=>c.key===other.key)).innerText(),/Cocina[\s\S]*Estancia · Planta primera/);
 const out={};
 // La planta de origen al final: así la última vista dibujada no es la de origen y la vuelta se comprueba de verdad.
 for(const k of [...kitchens].sort((a,b)=>(a.levelId===b0.level)-(b.levelId===b0.level))){
  const want=ids[k.levelId];await page.evaluate(x=>RubikRenderFlow.choose(x),k.key);
  await page.locator('#renderFlow-output-capture').click();await page.locator('#renderFlowCapture').click();await idle(page);s=await state(page);
  assert.equal(s.selected.key,k.key);assert.equal(s.capture.identity.levelId,k.levelId);assert.equal(s.capture.identity.levelName,want.name);
  assert.equal(await page.evaluate(()=>FloorPlanBuildingUI.context.levelId),k.levelId,'la vista se dibuja en su planta');
  assert.match(await page.locator('#renderFlowIdentity').innerText(),new RegExp(`${want.name} · revisión`));
  const dpng=await download(page,'#renderFlowDownloadDelivery'),cpng=await download(page,'#renderFlowDownloadClean');
  assert.match(dpng.name,new RegExp(`-${want.slug}-cocina-r${s.capture.identity.revision}-entrega-1600x1000\\.png$`));assert.match(cpng.name,new RegExp(`-${want.slug}-cocina-`));
  await page.locator('#renderFlow-output-blender').click();assert.match(await page.locator('#renderFlowSceneScope').innerText(),new RegExp(`Estancia · Cocina`));
  await page.locator('#renderFlowScenePrepare').click();await idle(page);s=await state(page);assert.equal(s.scene.identity.levelId,k.levelId);
  const z=await download(page,'#renderFlowSceneDownload');assert.match(z.name,new RegExp(`-${want.slug}-cocina-r${s.capture.identity.revision}\\.zip$`));
  const man=JSON.parse(await unzip(z.file,'manifest.json'));
  assert.deepEqual([man.selection.levelId,man.selection.levelName,man.selection.projectId,man.selection.roomId,man.selection.scope,man.selection.revision,man.scene.frame.activeLevelId],
   [k.levelId,want.name,want.project,want.room,'room',s.capture.identity.revision,k.levelId],'el manifiesto es de la planta de la tarjeta');
  assert.ok(near(man.scene.view.camera.position,s.capture.pose.position,1e-4),'PNG y ZIP: la misma cámara');
  // IA simulada desde la misma captura: el resultado lleva la planta en su etiqueta y en su clave.
  await page.locator('#renderFlow-output-ai').click();await page.locator('#renderFlowAIOpen').click();const ai=page.locator('#aiRenderDialog');await ai.waitFor();
  assert.equal(await ai.locator('#aiRenderTitle').innerText(),`Render IA · Cocina · ${want.name}`);
  await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');const n=g.ai.length;await ai.locator('#aiRenderGo').click();
  // FloorPlanAIRender.results sólo expone los resultados del proyecto (planta) abierto: se busca el de ESTA vista por su planta.
  await page.waitForFunction(l=>FloorPlanAIRender.results.some(r=>r.viewId.includes(`|${l}|`)),k.levelId);assert.equal(g.ai.length,n+1,'una petición por planta');
  const r=await page.evaluate(l=>FloorPlanAIRender.results.find(r=>r.viewId.includes(`|${l}|`)),k.levelId);
  assert.ok(r.viewId.includes(`|${k.levelId}|`),'la clave de la IA lleva la planta');assert.equal(r.label,`Cocina · ${want.name}`);
  const aiPng=await download(page,ai.locator('#aiRenderDownload'));assert.equal(aiPng.name,`rubik-sota-render-ia-cocina-${want.slug}.png`);
  await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();
  out[k.levelId]={delivery:sha(dpng.bytes),clean:sha(cpng.bytes),glb:sha(await unzip(z.file,'scene.glb')),ref:sha(await unzip(z.file,'referencia-rubik.png')),bounds:JSON.stringify(man.scene.stats.bounds)};
  await shot(page,`c2-d-${sameId?'misma':'distinta'}-${want.slug}`);
 }
 const [a,b]=Object.values(out);for(const f of ['delivery','clean','glb','ref','bounds'])assert.notEqual(a[f],b[f],`${f}: cada planta tiene su propio archivo`);
 await page.locator('#renderFlowClose').click();await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);await page.waitForTimeout(800);
 assert.deepEqual(await snap(),b0,'vuelve a la planta de origen; el edificio y el historial no cambian');
 assert.ok(!CJK.test(await visibleText(page)));assert.equal(g.ai.length,2);assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});

test('C2-E · Sin 3D: Render lo dice y no prepara nada',{timeout:300000},async t=>{
 const ctx=await context({width:1440,height:900},'es',false,()=>{const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:o.call(this,k,...a);};});
 t.after(()=>ctx.close());const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(120000);
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.RubikRenderFlow&&FloorPlanApp.project);const m0=await model(page);
 await page.locator('#workArea-deliver').click();await page.locator('[data-route="render-flow"]').click();await page.locator('#renderFlowDialog[open]').waitFor();
 await page.waitForFunction(()=>/La vista 3D no está disponible/.test(document.getElementById('renderFlowStatus')?.textContent||''));
 assert.equal(await page.locator('.render-flow-card').count(),0);await shot(page,'c2-e-sin-3d');
 await page.locator('#renderFlowClose').click();await page.waitForFunction(()=>!document.querySelector('#renderFlowDialog').open);
 assert.deepEqual(await model(page),m0);assert.deepEqual(g.ai,[]);assert.deepEqual(g.external,[]);
});

test('C2-F · Imagen con IA: abrir no pide nada; la vigencia se comprueba al confirmar el envío y al recibir la respuesta (revisión y proyecto)',{timeout:900000},async t=>{
 const ctx=await context({width:1440,height:900},'es');const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(180000);const d=traza(t,page,'C2-F',g);t.after(()=>ctx.close());
 // IA simulada con respuesta retenida: la prueba decide cuándo llega (la última ruta registrada es la que responde).
 let hold=false,release=null;
 await page.route('**/api/render',async r=>{g.ai.push(JSON.parse(r.request().postData()||'{}'));if(hold)await new Promise(res=>{release=res;});
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({image:PNG1,model:'simulado',style:'warm',generatedAt:'2026-12-03T12:00:00Z'})});});
 d.paso('abrir el proyecto de ejemplo');await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.RubikRenderFlow&&window.View3D&&window.FloorPlanAIRender&&FloorPlanApp.project);
 const entry0=await page.evaluate(()=>FloorPlanApp.entryId);
 d.paso('vista 3D y Render');await page.evaluate(()=>setView('3d'));await page.locator('#renderFlowOpen3d').click();await page.locator('#renderFlowCamera').waitFor();await idle(page);
 const ai=page.locator('#aiRenderDialog'),status=ai.locator('#aiRenderStatus'),edit=()=>page.evaluate(()=>FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=10;return {ok:true,project:q};}));
 const prepare=async n=>{d.paso(n+' · Dormitorio principal y captura');await page.locator('#renderFlowCard-'+await cardIndex(page,/^Dormitorio principal$/)).click();await page.locator('#renderFlow-output-capture').click();
  await page.locator('#renderFlowCapture').click();await idle(page);d.paso(n+' · abrir Imagen con IA');await page.locator('#renderFlow-output-ai').click();const k=g.ai.length;
  await page.locator('#renderFlowAIOpen').click();await ai.waitFor();assert.equal(g.ai.length,k,'abrir el diálogo de IA no pide nada');};
 const back=async()=>{await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();};
 const refresh=async()=>{d.paso('actualizar la vista a la revisión vigente');await page.locator('#renderFlowStale').waitFor();await page.locator('#renderFlowRefresh').click();await idle(page);};
 // 1 · Cambio de revisión con el diálogo abierto: al confirmar el envío no sale nada.
 await prepare('1');assert.equal(g.ai.length,0);
 d.paso('1 · cambiar la revisión y confirmar el envío');await edit();await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');await ai.locator('#aiRenderGo').click();
 await page.waitForFunction(()=>/La vista ya no corresponde al proyecto abierto/.test(document.getElementById('aiRenderStatus')?.textContent||''));
 assert.equal(g.ai.length,0,'otra revisión: ninguna petición');assert.equal(await page.evaluate(()=>FloorPlanAIRender.results.length),0);await shot(page,'c2-f-1-revision-al-enviar');
 await back();assert.equal((await state(page)).capture.current,false);await refresh();
 // 2 · Cambio de revisión mientras llega la respuesta: la respuesta no se guarda ni se compara.
 await prepare('2');d.paso('2 · envío con respuesta retenida');hold=true;await ai.locator('#aiRenderGo').click();await page.waitForFunction(()=>/Generando/.test(document.getElementById('aiRenderStatus')?.textContent||''));
 for(let i=0;i<200&&!release;i++)await page.waitForTimeout(50);assert.ok(release,'la petición salió con la vista vigente');assert.equal(g.ai.length,1);
 d.paso('2 · cambiar la revisión y soltar la respuesta');await edit();hold=false;release();
 await page.waitForFunction(()=>/El proyecto cambió mientras se generaba la imagen/.test(document.getElementById('aiRenderStatus')?.textContent||''));
 assert.equal(await page.evaluate(()=>FloorPlanAIRender.results.length),0,'la respuesta obsoleta no se guarda');assert.equal(await ai.locator('figure.is-ai').count(),0);await shot(page,'c2-f-2-revision-en-respuesta');
 await back();assert.equal(await page.locator('#renderFlowCompare figure.is-ai').count(),0);await refresh();
 // 3 · Cambio de proyecto con el diálogo abierto (copia: otra entrada, misma revisión): no sale nada.
 await prepare('3');d.paso('3 · copiar el proyecto y confirmar el envío');await page.evaluate(()=>FloorPlanApp.duplicateActive());await page.waitForFunction(e=>FloorPlanApp.entryId!==e,entry0);
 await ai.locator('#aiRenderGo').click();await page.waitForFunction(()=>/La vista ya no corresponde al proyecto abierto/.test(document.getElementById('aiRenderStatus')?.textContent||''));
 assert.equal(g.ai.length,1,'otro proyecto: ninguna petición nueva');assert.equal(await page.evaluate(()=>FloorPlanAIRender.results.length),0);await shot(page,'c2-f-3-proyecto-al-enviar');
 // Volver: se respeta la navegación nueva (no se devuelve el foco ni la vista del proyecto anterior).
 d.paso('3 · volver y cerrar Render');const entry1=await page.evaluate(()=>FloorPlanApp.entryId);await back();
 const restored=page.evaluate(()=>new Promise(r=>document.getElementById('renderFlowDialog').addEventListener('rubik:render-flow-restored',e=>r(e.detail),{once:true})));
 await page.keyboard.press('Escape');assert.deepEqual(await restored,{moved:true});await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);
 assert.equal(await page.evaluate(()=>FloorPlanApp.entryId),entry1,'sigue en el proyecto nuevo');
 d.paso('comprobaciones finales');assert.ok(!CJK.test(await visibleText(page)),'sin chino visible');assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});

test('C2-G · Imagen con IA ya generada: con otra revisión u otro proyecto no se descarga, no se usa (2K/4K, alternativa) ni se compara, tampoco si cambia durante la espera o se cierra y reabre el diálogo',{timeout:1200000},async t=>{
 const ctx=await context({width:1440,height:900},'es');t.after(()=>ctx.close());const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(180000);
 let downloads=0;page.on('download',()=>downloads++);
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.RubikRenderFlow&&window.View3D&&window.FloorPlanAIRender&&FloorPlanApp.project);
 const entry0=await page.evaluate(()=>FloorPlanApp.entryId);
 await page.evaluate(()=>setView('3d'));await page.locator('#renderFlowOpen3d').click();await page.locator('#renderFlowCamera').waitFor();await idle(page);
 const ai=page.locator('#aiRenderDialog'),status=()=>ai.locator('#aiRenderStatus').innerText(),STALE=/esta imagen no se descarga ni se usa/;
 // El cambio y su reverso: la revisión se deriva del contenido, así que revertir devuelve la MISMA revisión (y la captura vuelve a ser vigente).
 const edit=d=>page.evaluate(d=>FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=d;return {ok:true,project:q};}),d);
 const nothing=async n=>{await page.waitForTimeout(1500);assert.equal(downloads,n,'no sale ningún archivo');};
 // Compuerta de la espera: pausa la composición (FloorPlanDeliveryImage.compose) y el reescalado (canvas.toBlob de
 // RubikRenderResolution.exportPng) DESPUÉS de generar el archivo y antes de devolverlo, para cambiar el proyecto o el
 // diálogo entre el clic y la entrega (la carrera que reprodujo la auditoría de Codex).
 await page.evaluate(()=>{const G=window.__gate={hold:false,q:[]};const wait=()=>new Promise(ok=>G.q.push(ok));
  const c=FloorPlanDeliveryImage.compose;FloorPlanDeliveryImage.compose=async(...a)=>{const r=await c.apply(FloorPlanDeliveryImage,a);if(G.hold)await wait();return r;};
  const tb=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(cb,...a){return tb.call(this,b=>{if(G.hold)wait().then(()=>cb(b));else cb(b);},...a);};});
 const hold=()=>page.evaluate(()=>{__gate.hold=true;}),held=()=>page.waitForFunction(()=>__gate.q.length>0),release=()=>page.evaluate(()=>{__gate.hold=false;const q=__gate.q.splice(0);q.forEach(f=>f());});
 await page.locator('#renderFlowCard-'+await cardIndex(page,/^Dormitorio principal$/)).click();await page.locator('#renderFlowCapture').click();await idle(page);
 // R · Render: el 4K reescalado se valida otra vez antes de guardar. Vigente → sale; otra revisión durante el reescalado → nada.
 let d4=page.waitForEvent('download');await page.locator('#renderFlowDownload4k').click();assert.match((await d4).suggestedFilename(),/-4k-3840x2160\.png$/);downloads=0;
 await hold();await page.locator('#renderFlowDownload4k').click();await held();await edit(10);await release();
 await page.waitForFunction(()=>/no se descarga/.test(document.getElementById('renderFlowStatus')?.textContent||''));await nothing(0);
 await edit(-10);
 await page.locator('#renderFlow-output-ai').click();await page.locator('#renderFlowAIOpen').click();await ai.waitFor();
 await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');
 // Dos resultados de la misma vista (dos estilos): hay alternativas, descargas 2K/4K y «Descargar render IA».
 await ai.locator('#aiRenderGo').click();await page.waitForFunction(()=>FloorPlanAIRender.results.length===1);
 await ai.locator('#aiRenderStyle').selectOption('scandinavian');await ai.locator('#aiRenderGo').click();await page.waitForFunction(()=>FloorPlanAIRender.results.length===2);
 assert.equal(g.ai.length,2);await ai.locator('#aiRenderDownload-2k').waitFor();assert.equal(await ai.locator('#aiRenderAlternatives button').count(),2);
 // Con la vista vigente, la descarga funciona (control).
 const ok=page.waitForEvent('download');await ai.locator('#aiRenderDownload').click();assert.match((await ok).suggestedFilename(),/^rubik-sota-render-ia-dormitorio-principal\.png$/);downloads=0;
 // W0 · Vigente durante la espera: la composición se pausa y, al seguir, el archivo sale (la validación no rompe la descarga).
 await hold();const w0=page.waitForEvent('download');await ai.locator('#aiRenderDownload').click();await held();await release();
 assert.match((await w0).suggestedFilename(),/^rubik-sota-render-ia-dormitorio-principal\.png$/);downloads=0;
 // W1 · Otra revisión DURANTE la composición: el archivo ya compuesto no se entrega y el resultado se retira.
 await hold();await ai.locator('#aiRenderDownload').click();await held();await edit(10);await release();
 await page.waitForFunction(()=>/no se descarga ni se usa/.test(document.getElementById('aiRenderStatus')?.textContent||''));await nothing(0);assert.equal(await ai.locator('figure.is-ai').count(),0);
 await shot(page,'c2-g-0-revision-durante-la-espera');
 // W2 · Otra revisión DURANTE el reescalado 2K: tampoco sale.
 await edit(-10);await ai.locator('#aiRenderGo').click();await ai.locator('#aiRenderDownload-2k').waitFor();assert.equal(g.ai.length,2,'el resultado vigente sale de la caché, sin petición');
 await hold();await ai.locator('#aiRenderDownload-2k').click();await held();await edit(10);await release();
 await page.waitForFunction(()=>/no se descarga ni se usa/.test(document.getElementById('aiRenderStatus')?.textContent||''));await nothing(0);
 // W3 · Cerrar y reabrir el diálogo DURANTE el reescalado 4K (misma vista y revisión): la operación del diálogo anterior
 // no entrega nada ni pinta en el nuevo; en el diálogo reabierto, la descarga vigente sí funciona.
 await edit(-10);await ai.locator('#aiRenderGo').click();await ai.locator('#aiRenderDownload-4k').waitFor();
 await hold();await ai.locator('#aiRenderDownload-4k').click();await held();
 await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();await page.locator('#renderFlowAIOpen').click();await ai.waitFor();
 const before=await ai.locator('#aiRenderStatus').innerText();await release();await nothing(0);
 assert.equal(await ai.locator('#aiRenderStatus').innerText(),before,'la operación anterior no escribe en el diálogo reabierto');assert.doesNotMatch(before,STALE);
 await ai.locator('#aiRenderGo').click();await ai.locator('#aiRenderDownload').waitFor();assert.equal(g.ai.length,2,'reabrir no pide nada: el resultado vigente sale de la caché');
 const w3=page.waitForEvent('download');await ai.locator('#aiRenderDownload').click();assert.match((await w3).suggestedFilename(),/^rubik-sota-render-ia-dormitorio-principal\.png$/);downloads=0;
 // 1 · Otra revisión con el resultado a la vista: «Descargar render IA» no descarga y el resultado se retira.
 await edit(10);await ai.locator('#aiRenderDownload').click();await page.waitForFunction(()=>/no se descarga ni se usa/.test(document.getElementById('aiRenderStatus')?.textContent||''));
 await nothing(0);assert.equal(await ai.locator('figure.is-ai').count(),0);assert.equal(await ai.locator('#aiRenderDownload').count(),0);await shot(page,'c2-g-1-revision-descarga');
 // 2 · 2K: vuelve la revisión (resultado en caché, sin petición nueva) → otra revisión → 2K rechazado.
 await edit(-10);await ai.locator('#aiRenderGo').click();await ai.locator('#aiRenderDownload-2k').waitFor();assert.equal(g.ai.length,2,'el resultado vigente sale de la caché, sin petición');
 await edit(10);await ai.locator('#aiRenderDownload-2k').click();await page.waitForFunction(()=>/no se descarga ni se usa/.test(document.getElementById('aiRenderStatus')?.textContent||''));await nothing(0);
 // 3 · Alternativa: volver a una imagen anterior con otra revisión tampoco la muestra.
 await edit(-10);await ai.locator('#aiRenderGo').click();await ai.locator('#aiRenderAlternatives button').first().waitFor();
 await edit(10);await ai.locator('#aiRenderAlternatives button').first().click();assert.match(await status(),STALE);assert.equal(await ai.locator('figure.is-ai').count(),0);assert.equal(g.ai.length,2);
 // 4 · Render: la captura es de otra revisión; su «Después» no se compara.
 await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();
 // (FloorPlanAIRender.results sólo expone los resultados de la entrada, proyecto y revisión abiertos.)
 assert.match(await page.locator('#renderFlowOutput .render-flow-stale').innerText(),/La captura es de otra revisión/);assert.equal(await page.locator('#renderFlowCompare figure.is-ai').count(),0);
 assert.equal(await page.locator('#renderFlowAIOpen').isDisabled(),true);assert.deepEqual(await page.evaluate(()=>FloorPlanAIRender.results.length),0);
 await shot(page,'c2-g-2-render-sin-despues');
 // 5 · Otro proyecto (copia, la MISMA revisión) con el resultado a la vista: no se descarga con el título del proyecto nuevo.
 await edit(-10);await page.keyboard.press('Escape');await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);
 await page.locator('#renderFlowOpen3d').click();await idle(page);await page.locator('#renderFlowCard-'+await cardIndex(page,/^Dormitorio principal$/)).click();
 await page.locator('#renderFlowCapture').click();await idle(page);await page.locator('#renderFlow-output-ai').click();await page.locator('#renderFlowAIOpen').click();await ai.waitFor();
 await ai.locator('#aiRenderGo').click();await page.waitForFunction(()=>FloorPlanAIRender.results.length===3);await ai.locator('#aiRenderDownload').waitFor();
 // (DURANTE la composición: el proyecto cambia entre el clic y la entrega.)
 await hold();await ai.locator('#aiRenderDownload').click();await held();
 await page.evaluate(()=>FloorPlanApp.duplicateActive());await page.waitForFunction(e=>FloorPlanApp.entryId!==e,entry0);await release();
 await page.waitForFunction(()=>/no se descarga ni se usa/.test(document.getElementById('aiRenderStatus')?.textContent||''));await nothing(0);
 assert.equal(await ai.locator('figure.is-ai').count(),0);await shot(page,'c2-g-3-proyecto-descarga');
 assert.equal(g.ai.length,3,'ningún cambio de vigencia provoca una petición');assert.ok(!CJK.test(await visibleText(page)));assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});
