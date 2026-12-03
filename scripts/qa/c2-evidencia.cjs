// Corte 2 · Evidencia de Render por estancia para la revisión (Codex G7), con el flujo real del producto:
//  1. Visor 3D (1440 ES): Dormitorio principal → encuadre ajustado → PNG de entrega + vista limpia + ZIP de Blender de la
//     MISMA vista y revisión (se comprueba la cámara del manifiesto contra la pose de la captura) → IA SIMULADA antes/después
//     → reencuadre y nueva captura: su propio antes/después.
//  2. Entregar en móvil (390 EN táctil): Living Room → PNG de entrega con la banda en inglés.
//  3. Recorrido grabado (1280 × 800): Presentación → MP4 cinematográfico real → capítulo Dormitorio principal → «Preparar
//     entrega de esta estancia» → Render con su tarjeta elegida → Salón → vuelta al mismo segundo y al mismo botón.
//     La espera de la grabación del MP4 (minutos con SwiftShader) se recorta del vídeo de pantalla.
// La IA simulada devuelve la imagen que recibe: así el «Después» muestra exactamente la captura que se envió. Nunca se llama
// a un proveedor real; toda petición que no sea local se bloquea y se cuenta.
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),OUT=path.join(root,'docs/qa/c2-render'),SHOTS=path.join(OUT,'capturas'),FILES=path.join(OUT,'archivos'),TMP=path.join(OUT,'.grabacion');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.mp4':'video/mp4','.py':'text/plain','.woff2':'font/woff2'};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const CJK=/[㐀-鿿豈-﫿]/;
const only=process.argv.slice(2);const want=k=>!only.length||only.includes(k);
(async()=>{
 const server=createServer(async(q,r)=>{try{const p=new URL(q.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;const d=await fs.readFile(f);r.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');
  const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');if(m){const a=+m[1],b=m[2]?+m[2]:d.length-1;r.statusCode=206;r.setHeader('Content-Range',`bytes ${a}-${b}/${d.length}`);r.setHeader('Accept-Ranges','bytes');return r.end(d.subarray(a,b+1));}r.end(d);}catch{r.statusCode=404;r.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 await fs.mkdir(SHOTS,{recursive:true});await fs.mkdir(FILES,{recursive:true});
 const summary={generatedAt:new Date().toISOString(),ai:'simulada (devuelve la imagen recibida); ningún proveedor real',external:[],errors:[]};
 async function open(ctxOpts,lang){const ctx=await browser.newContext({acceptDownloads:true,...ctxOpts});await ctx.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
  const page=await ctx.newPage();page.setDefaultTimeout(240000);page.on('pageerror',e=>summary.errors.push(e.message));const ai=[];
  await page.route('**/*',r=>{const u=r.request().url();
   if(u.startsWith(url+'api/render')){const b=JSON.parse(r.request().postData()||'{}');ai.push({style:b.style,bytes:(b.image||'').length});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({image:b.image,model:'simulado',style:b.style,generatedAt:new Date().toISOString()})});}
   if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();summary.external.push(u);return r.abort();});
  return {ctx,page,ai};}
 const idle=page=>page.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:600000});
 const state=page=>page.evaluate(()=>RubikRenderFlow.state);
 const cardIndex=async(page,re)=>(await state(page)).cards.findIndex(c=>re.test(c.label));
 const save=async(page,sel,tap)=>{const d=page.waitForEvent('download');if(tap)await page.locator(sel).tap();else await page.locator(sel).click();const f=await d,name=f.suggestedFilename();await f.saveAs(path.join(FILES,name));return name;};
 const shot=async(page,name,sel)=>{if(sel)await page.locator(sel).scrollIntoViewIfNeeded();await pause(300);
  if(CJK.test(await page.evaluate(()=>document.body.innerText)))throw Error(`texto chino visible en ${name}`);await page.screenshot({path:path.join(SHOTS,name+'.png')});};
 try{
  // ---------- 1 · Visor 3D, escritorio ES ----------
  if(want('archivos')){
   const {ctx,page,ai}=await open({viewport:{width:1440,height:900},locale:'es-ES'},'es');
   await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.RubikRenderFlow&&window.View3D&&FloorPlanApp.project);
   await page.evaluate(()=>setView('3d'));await page.locator('#renderFlowOpen3d').click();await page.locator('#renderFlowCamera').waitFor();await idle(page);
   const di=await cardIndex(page,/^Dormitorio principal$/);await page.locator('#renderFlowCard-'+di).click();
   await page.locator('#renderFlowAdjust-'+di).click();await page.locator('#renderFlowAdjustBar').waitFor();
   await page.mouse.move(720,450);await page.mouse.down();await page.mouse.move(650,436,{steps:12});await page.mouse.up();await pause(400);
   await page.evaluate(()=>document.getElementById('renderFlowAdjustDone').click());await page.locator('#renderFlowDialog[open]').waitFor();await idle(page);
   await page.locator('#renderFlowCapture').click();await idle(page);let s=await state(page);
   const delivery=await save(page,'#renderFlowDownloadDelivery'),clean=await save(page,'#renderFlowDownloadClean');await shot(page,'c2-ev-1-captura','#renderFlowPreview');
   await page.locator('#renderFlow-output-blender').click();await page.locator('#renderFlowScenePrepare').click();await idle(page);const sc=await state(page);
   const zip=await save(page,'#renderFlowSceneDownload');await shot(page,'c2-ev-2-blender','#renderFlowSceneScope');
   const man=JSON.parse(execFileSync('unzip',['-p',path.join(FILES,zip),'manifest.json'],{maxBuffer:60e6}).toString());
   const ref=execFileSync('unzip',['-p',path.join(FILES,zip),'referencia-rubik.png'],{maxBuffer:60e6,encoding:'buffer'});await fs.writeFile(path.join(FILES,'referencia-rubik-del-zip.png'),ref);
   const d=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
   summary.mismaVista={vista:s.selected.label,parada:s.selected.stopId,revisionTarjeta:s.selected.revision,revisionPNG:s.capture.identity.revision,revisionZIP:sc.scene.identity.revision,revisionManifiesto:man.selection.revision,
    poseConfirmada:s.selected.pose.position,posePNG:s.capture.pose.position,camaraManifiesto:man.scene.view.camera.position,
    maxDiferenciaPNGvsManifiesto_m:d(s.capture.pose.position,man.scene.view.camera.position),maxDiferenciaConfirmadaVsPNG_m:d(s.selected.pose.position,s.capture.pose.position),
    archivos:{entrega:delivery,limpia:clean,zip,referencia:'referencia-rubik-del-zip.png'}};
   // IA simulada: antes / después de la captura 1
   await page.locator('#renderFlow-output-ai').click();await page.locator('#renderFlow-style-warm').click();const n0=ai.length;
   await page.locator('#renderFlowAIOpen').click();const dlg=page.locator('#aiRenderDialog');await dlg.waitFor();summary.peticionesAlAbrir=ai.length-n0;
   await dlg.locator('#aiRenderAgree').check();await dlg.locator('#aiRenderToken').fill('simulado');await dlg.locator('#aiRenderGo').click();await page.waitForFunction(()=>FloorPlanAIRender.results.length===1);
   await dlg.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();const k1=(await state(page)).capture.aiKey;await shot(page,'c2-ev-3-ia-antes-despues','#renderFlowCompare');
   // Reencuadre + nueva captura: la comparación anterior se retira y la nueva tiene su propio antes/después
   await page.locator('#renderFlowAdjust-'+di).click();await page.locator('#renderFlowAdjustBar').waitFor();
   await page.mouse.move(720,450);await page.mouse.down();await page.mouse.move(800,470,{steps:12});await page.mouse.up();await pause(400);
   await page.evaluate(()=>document.getElementById('renderFlowAdjustDone').click());await page.locator('#renderFlowDialog[open]').waitFor();await idle(page);
   await page.locator('#renderFlow-output-capture').click();await page.locator('#renderFlowCapture').click();await idle(page);await page.locator('#renderFlow-output-ai').click();
   const emptyAfterRecapture=await page.locator('#renderFlowAIEmpty').count();await shot(page,'c2-ev-4-ia-captura-nueva-sin-resultado','#renderFlowCompare');
   await page.locator('#renderFlowAIOpen').click();await dlg.waitFor();await dlg.locator('#aiRenderGo').click();await page.waitForFunction(()=>FloorPlanAIRender.results.length===2);
   await dlg.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();const k2=(await state(page)).capture.aiKey;await shot(page,'c2-ev-5-ia-antes-despues-captura-nueva','#renderFlowCompare');
   summary.ia={peticiones:ai.length,clavePrimeraCaptura:k1,claveCapturaNueva:k2,
    resultados:await page.evaluate(()=>FloorPlanAIRender.results.map(r=>r.viewId)),comparacionTrasRecapturarVacia:emptyAfterRecapture===1,
    despuesMostrados:await page.locator('#renderFlowCompare figure.is-ai').count()};
   await ctx.close();}
  // ---------- 2 · Móvil EN: banda del PNG en inglés ----------
  if(want('en')){
   const {ctx,page}=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'en-GB'},'en');
   await page.goto(url);await page.locator('#welcomeExample').tap();await page.waitForFunction(()=>window.RubikRenderFlow&&FloorPlanApp.project);
   await page.locator('#workArea-deliver').tap();await page.locator('[data-route="render-flow"]').tap();await page.locator('#renderFlowCamera').waitFor();await idle(page);
   const li=await cardIndex(page,/^Living Room$/);const card=page.locator('#renderFlowCard-'+li);await card.scrollIntoViewIfNeeded();await card.tap();
   const cap=page.locator('#renderFlowCapture');await cap.scrollIntoViewIfNeeded();await cap.tap();await idle(page);
   const dl=page.locator('#renderFlowDownloadDelivery');await dl.scrollIntoViewIfNeeded();summary.pngIngles=await save(page,'#renderFlowDownloadDelivery',true);await shot(page,'c2-ev-6-movil-en');
   await ctx.close();}
  // ---------- 3 · Recorrido grabado: capítulo → Render → Salón → vuelta ----------
  if(want('video')){
   await fs.rm(TMP,{recursive:true,force:true});await fs.mkdir(TMP,{recursive:true});
   const {ctx,page}=await open({viewport:{width:1280,height:800},locale:'es-ES',recordVideo:{dir:TMP,size:{width:1280,height:800}}},'es');const t0=Date.now(),at=()=>(Date.now()-t0)/1000;
   await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanTourVideo&&window.View3D&&window.RubikRenderFlow);
   await page.locator('#workArea-deliver').click();await pause(800);await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
   const rows=page.locator('#presentationConfig .presentation-room-row');const rn=await rows.count();
   for(let i=0;i<rn;i++){const row=rows.nth(i),name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
   await pause(800);await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
   await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:240000});await pause(1500);
   await page.locator('#presentationVideo').click();const v=page.locator('#tourVideoDialog');await v.waitFor();await v.locator('input[name=tourVideoMode][value=cine]').check();await pause(1200);
   await v.locator('#tourVideoGo').click();await pause(4000);const cut0=at();
   await v.locator('#tourVideoPreview').waitFor({timeout:1800000});const cut1=at()-1;await pause(1500);
   const ch=await page.evaluate(()=>FloorPlanTourVideo.chapters());const di=ch.findIndex(c=>c.label==='Dormitorio principal');
   await v.locator('#tourVideoChapter-'+di).scrollIntoViewIfNeeded();await pause(800);await v.locator('#tourVideoChapter-'+di).click();
   await page.waitForFunction(()=>document.getElementById('tourVideoPrepare')?.textContent==='Preparar entrega de esta estancia');await pause(1500);
   const second=await page.evaluate(()=>document.getElementById('tourVideoPreview').currentTime);
   await v.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();await idle(page);await pause(2000);
   const sel=(await state(page)).selected.label;
   await page.locator('#renderFlowCard-'+await cardIndex(page,/^Salón$/)).click();await idle(page);await pause(1500);
   await page.locator('#renderFlowCapture').click();await idle(page);await page.locator('#renderFlowPreview').scrollIntoViewIfNeeded();await pause(2500);
   await page.locator('#renderFlowClose').click();await v.locator('#tourVideoPreview').waitFor();await page.waitForFunction(()=>!RubikRenderFlow.state.restoring);await pause(2500);
   summary.recorrido={capituloElegido:'Dormitorio principal',tarjetaAlAbrir:sel,segundoAntes:second,segundoAlVolver:await page.evaluate(()=>document.getElementById('tourVideoPreview').currentTime),
    focoAlVolver:await page.evaluate(()=>document.activeElement?.id),esperaRecortada_s:Math.round(cut1-cut0)};
   await ctx.close();
   const webm=(await fs.readdir(TMP)).find(f=>f.endsWith('.webm'));
   // Dos tramos por búsqueda (sin cargar la espera en memoria) y concatenación: inicio de la grabación y todo lo posterior al MP4.
   const src=path.join(TMP,webm),enc=['-an','-c:v','libx264','-preset','slow','-crf','28','-pix_fmt','yuv420p','-r','25'];
   execFileSync('ffmpeg',['-y','-loglevel','error','-i',src,'-t',cut0.toFixed(2),...enc,path.join(TMP,'a.mp4')]);
   execFileSync('ffmpeg',['-y','-loglevel','error','-ss',cut1.toFixed(2),'-i',src,...enc,path.join(TMP,'b.mp4')]);
   await fs.writeFile(path.join(TMP,'lista.txt'),"file 'a.mp4'\nfile 'b.mp4'\n");
   execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',path.join(TMP,'lista.txt'),'-c','copy','-movflags','+faststart',path.join(OUT,'recorrido-c2.mp4')]);
   await fs.rm(TMP,{recursive:true,force:true});}
 }finally{await browser.close();server.close();}
 const prev=JSON.parse(await fs.readFile(path.join(OUT,'evidencia.json'),'utf8').catch(()=>'{}'));
 await fs.writeFile(path.join(OUT,'evidencia.json'),JSON.stringify({...prev,...summary,external:summary.external,errors:summary.errors},null,1)+'\n');
 if(summary.external.length||summary.errors.length)throw Error('peticiones externas o errores: '+JSON.stringify({external:summary.external,errors:summary.errors}));
 console.log(JSON.stringify(summary,null,1));
})().catch(e=>{console.error(e);process.exit(1);});
