const PP=require('./helpers/presentation-panel.cjs'); // abre el menú (lista de vistas o «Más») que contiene el control
// Corte 2 · Render por estancia en Firefox, WebKit y Chromium (RENDER_ENGINE), con lo que cada navegador ofrece de verdad.
// Meta: desde una vista de la Presentación o desde un capítulo de un vídeo real, «Preparar entrega de esta estancia» abre
// Render con su planta, encuadre y revisión; PNG, ZIP de Blender e imagen con IA SIMULADA salen de esa misma vista; al
// cerrar se vuelve al mismo punto (parada y pose, o segundo del vídeo) y al mismo control.
//   X0 · sin 3D (Firefox sin ventana de forma natural; forzado en los demás): Render lo dice, la Presentación no arranca y
//        la salida disponible (archivo para el cliente) se descarga.
//   X1 · Presentación → estancia → PNG, ZIP, IA → vuelta.        X2 · vídeo real con capítulos (si hay H.264) → vuelta.
//   X3 · sin H.264 (Firefox con ventana de forma natural; forzado en los demás): «Por paradas» si el navegador graba
//        por paradas, si no el botón lo explica; Render sigue disponible desde la Presentación.
//   X4 · móvil 390 EN táctil desde Entregar.                      X5 · vigencia de la IA al enviar y al usar.
// Ejecutar: RENDER_ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH=<navegadores de Playwright> node --test tests/c2-render-cruzado.browser.test.cjs
//           Firefox con 3D: RENDER_HEADED=1 xvfb-run -a node --test …   ·   Chromium: CHROME=<ruta> RENDER_ENGINE=chromium …
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const K=require('./helpers/c2-render-kit.cjs'),TV=require('./helpers/tour-video-record.cjs');
const SHOTS=process.env.QA_SHOTS||'',OUT=process.env.QA_FILES||'',E=K.ENGINE;let srv,browser,caps;
const shot=async(page,name)=>{if(!SHOTS)return;await require('node:fs/promises').mkdir(SHOTS,{recursive:true});await page.screenshot({path:require('node:path').join(SHOTS,`c2x-${E}-${name}.png`)});};
before(async()=>{srv=await K.serve();browser=await K.launch();const c=await browser.newContext(),p=await c.newPage();await p.goto(srv.url+'index.html');caps=await K.capabilities(p);await c.close();
 console.log(`# ${E} ${browser.version()} · ${JSON.stringify(caps)}`);});
after(async()=>{await browser?.close();await srv?.close();});
const need=(t,what)=>{const miss=what.filter(k=>!caps[k]);if(miss.length){t.skip(`${E}: este navegador no ofrece ${miss.join(', ')}; la salida sin 3D la comprueba X0 y la salida sin H.264, X3 en un navegador con 3D`);return true;}return false;};
async function open(t,opts={}){const ctx=await K.context(browser,{viewport:{width:1440,height:900},...opts});t.after(()=>ctx.close());const page=await ctx.newPage(),g=await K.guard(page,srv.url);page.setDefaultTimeout(240000);
 await page.goto(srv.url);await (opts.mobile?page.locator('#welcomeExample').tap():page.locator('#welcomeExample').click());await page.waitForFunction(()=>window.RubikRenderFlow&&window.FloorPlanApp?.project);return {ctx,page,g};}
const settled=page=>page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:300000});
async function presentation(page,rooms=/Dormitorio principal|Salón/){
 await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 const rows=page.locator('#presentationConfig .presentation-room-row');const n=await rows.count();
 for(let i=0;i<n;i++){const row=rows.nth(i),name=await row.innerText(),box=row.locator('input');if(rooms.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();}
const clean=(g,label)=>{assert.deepEqual(g.external,[],`${label}: sin peticiones externas`);assert.deepEqual(g.errors,[],`${label}: sin errores de página`);};

test(`X0 · ${E} · sin 3D: Render lo explica, la Presentación no arranca y el archivo para el cliente se descarga`,{timeout:600000},async t=>{
 const {page,g}=await open(t,{init:caps.gl?K.NO_WEBGL:undefined});const m0=await K.model(page);
 await page.locator('#workArea-deliver').click();await page.locator('[data-route="render-flow"]').click();await page.locator('#renderFlowDialog[open]').waitFor();
 await page.waitForFunction(()=>/La vista 3D no está disponible en este dispositivo: Render necesita el 3D real del proyecto\. Puedes seguir revisando el vídeo o el plano\./.test(document.getElementById('renderFlowStatus')?.textContent||''));
 assert.equal(await page.locator('.render-flow-card').count(),0,'sin 3D no hay tarjetas ni salidas inventadas');await shot(page,'x0-1-render-sin-3d');
 await page.locator('#renderFlowClose').click();await page.waitForFunction(()=>!document.querySelector('#renderFlowDialog').open);
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.route||null),'render-flow','el foco vuelve a la acción');
 // El aviso es breve: se anota todo texto «3D no disponible…» que aparezca desde antes de pulsar.
 await page.evaluate(()=>{window.__notice=[];new MutationObserver(()=>{for(const m of document.body.innerText.match(/3D no disponible[^\n]*/g)||[])if(!__notice.includes(m))__notice.push(m);}).observe(document.body,{subtree:true,childList:true,characterData:true});});
 await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 await page.waitForFunction(()=>__notice.includes('3D no disponible. Puedes seguir editando en 2D.'));await page.waitForTimeout(1500);assert.equal(await page.evaluate(()=>FloorPlanPresentation.active),false);await shot(page,'x0-2-presentacion-sin-3d');
 // La salida disponible sin 3D: el archivo para el cliente (HTML sin conexión) desde Entregar.
 await page.locator('#workArea-deliver').click();const card=page.locator('#professionalWorkspace .professional-card[data-module="client-file"]');
 await card.getByRole('button',{name:/Ver detalles/}).click();const panel=page.locator('#professionalWorkspace .perla-panel-open');
 const f=await K.download(page,panel.getByRole('button',{name:'Descargar archivo para el cliente',exact:true}),{out:OUT});
 assert.equal(f.name,'rubik-sota-proyecto-de-ejemplo-para-el-cliente.html');const html=f.bytes.toString('utf8');assert.match(html,/Proyecto de ejemplo/);
 assert.match(html,/<meta http-equiv="Content-Security-Policy" content="default-src 'none';/);await shot(page,'x0-3-archivo-cliente');
 assert.deepEqual(await K.model(page),m0,'nada cambia el proyecto');assert.deepEqual(g.ai,[]);assert.ok(!K.CJK.test(await K.visibleText(page)));
 assert.deepEqual(g.external,[]);
});

test(`X1 · ${E} · Presentación → estancia → PNG, ZIP e IA de la misma vista → vuelta a la misma parada, pose y control`,{timeout:1500000},async t=>{
 if(need(t,['gl']))return;const {page,g}=await open(t);const m0=await K.model(page);await presentation(page);await settled(page);
 await PP.click(page,page.locator('.presentation-stops button').nth(1));await settled(page);
 const prep=page.locator('#presentationDockPrimary #presentationPrepareDelivery');assert.equal(await prep.innerText(),'Preparar entrega de esta estancia');
 const at=await page.evaluate(()=>({stop:FloorPlanPresentation.current?.id,pose:View3D.presentationPose().position}));
 await prep.click();await page.locator('#renderFlowCamera').waitFor();await K.idle(page);let s=await K.state(page);
 assert.equal(s.mode,'presentation');assert.equal(s.selected.label,'Dormitorio principal');assert.equal(s.selected.stopId,at.stop,'la tarjeta es la parada de la Presentación');
 assert.ok(await page.evaluate(()=>{const c=document.querySelector('.render-flow-card[aria-checked="true"]'),r=c.getBoundingClientRect(),p=c.parentElement.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1;}),'la tarjeta elegida está a la vista');
 await shot(page,'x1-1-render-estancia');
 // PNG de entrega y vista limpia.
 await page.locator('#renderFlowCapture').click();await K.idle(page);s=await K.state(page);
 assert.equal(s.capture.identity.stopId,at.stop);assert.equal(s.capture.identity.revision,s.selected.revision);
 const dpng=await K.download(page,'#renderFlowDownloadDelivery',{out:OUT});assert.deepEqual(K.pngSize(dpng.bytes),{width:1600,height:1000});
 assert.match(dpng.name,new RegExp(`dormitorio-principal-r${s.selected.revision}-entrega-1600x1000\\.png$`));
 const cpng=await K.download(page,'#renderFlowDownloadClean',{out:OUT});assert.deepEqual(K.pngSize(cpng.bytes),{width:1600,height:900});
 // ZIP de Blender: la misma cámara y la misma revisión que el PNG.
 await page.locator('#renderFlow-output-blender').click();await page.locator('#renderFlowScenePrepare').click();await K.idle(page);s=await K.state(page);
 const zip=await K.download(page,'#renderFlowSceneDownload',{out:OUT});const files=await K.listZip(zip.file);for(const f of ['scene.glb','manifest.json','referencia-rubik.png'])assert.ok(files.includes(f),f);
 const man=JSON.parse(await K.unzip(zip.file,'manifest.json'));
 assert.deepEqual([man.selection.stopId,man.selection.roomId,man.selection.scope,man.selection.revision],[at.stop,'rom_master','room',s.capture.identity.revision]);
 assert.ok(K.near(man.scene.view.camera.position,s.capture.pose.position,1e-4),'PNG y ZIP: la misma cámara');await shot(page,'x1-2-blender');
 // Imagen con IA simulada: abrir no pide nada; el «Después» es de esta captura.
 await page.locator('#renderFlow-output-ai').click();await page.locator('#renderFlowAIOpen').click();const ai=page.locator('#aiRenderDialog');await ai.waitFor();assert.equal(g.ai.length,0,'abrir no pide nada');
 await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');await ai.locator('#aiRenderGo').click();
 await page.waitForFunction(()=>FloorPlanAIRender.results.length===1);assert.equal(g.ai.length,1);assert.deepEqual(Object.keys(g.ai[0]).sort(),['image','style']);
 await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();
 assert.equal(await page.locator('#renderFlowCompare figure.is-ai').count(),1);assert.equal(await page.evaluate(()=>FloorPlanAIRender.results[0].viewId),(await K.state(page)).capture.aiKey);
 await shot(page,'x1-3-ia');
 // Volver: la misma parada, la misma pose y el foco en la acción.
 await page.keyboard.press('Escape');await K.closed(page);await page.waitForTimeout(500);
 const back=await page.evaluate(()=>({active:FloorPlanPresentation.active,stop:FloorPlanPresentation.current?.id,pose:View3D.presentationPose().position,focus:document.activeElement?.id}));
 assert.deepEqual([back.active,back.stop,back.focus],[true,at.stop,'presentationPrepareDelivery']);assert.ok(K.near(back.pose,at.pose,1e-3),'vuelve a la misma pose');
 // El encuadre de la entrega es el de las imágenes de la Presentación («Capturando i de n»): la parada encuadrada para la
 // imagen COMPLETA. El visor de la Presentación la encuadra en la zona libre junto a su tarjeta; por eso la vuelta
 // restaura la pose vista (arriba) y la captura usa la de la imagen completa de la MISMA parada (aquí).
 const full=await page.evaluate(async id=>{const st=FloorPlanPresentation.plan.stops.find(x=>x.id===id);await View3D.presentationGo(st,true);return View3D.presentationPose().position;},at.stop);
 assert.ok(K.near(s.capture.pose.position,full,1e-4),'PNG = la parada encuadrada para la imagen completa, como las imágenes de la Presentación');
 t.diagnostic(`encuadre de la parada: visor (zona libre) ${at.pose.map(v=>v.toFixed(3))} · imagen completa ${full.map(v=>v.toFixed(3))}`);
 assert.deepEqual(await K.model(page),m0,'Render no cambia el proyecto');assert.ok(!K.CJK.test(await K.visibleText(page)));clean(g,'X1');
});

test(`X2 · ${E} · vídeo real con capítulos: capítulo Dormitorio → Render con su tarjeta → PNG → vuelta al mismo segundo y botón`,{timeout:3600000},async t=>{
 if(need(t,['gl','h264']))return;const {page,g}=await open(t);const m0=await K.model(page);await presentation(page);await settled(page);
 await page.locator('#presentationVideo').click();const dlg=page.locator('#tourVideoDialog');await dlg.waitFor();
 await TV.record(page,{mode:'cine',budgetMs:3000000,log:m=>t.diagnostic(m),every:120000});
 const ch=await page.evaluate(()=>FloorPlanTourVideo.chapters());const di=ch.findIndex(c=>c.label==='Dormitorio principal');assert.ok(di>0,'hay capítulo de Dormitorio principal');
 await dlg.locator('#tourVideoChapter-'+di).click();await page.waitForFunction(ms=>Math.abs(document.getElementById('tourVideoPreview').currentTime*1000-ms)<80,ch[di].atMs);
 await page.waitForFunction(()=>document.getElementById('tourVideoPrepare')?.textContent==='Preparar entrega de esta estancia');
 await page.evaluate(ms=>{document.getElementById('tourVideoPreview').currentTime=ms/1000+0.4;},ch[di].atMs);await page.waitForTimeout(300);
 const at=await page.evaluate(()=>document.getElementById('tourVideoPreview').currentTime);await shot(page,'x2-1-capitulo');
 await dlg.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();let s=await K.state(page);
 assert.equal(s.origin,'video');assert.equal(s.selected.label,'Dormitorio principal');assert.equal(s.selected.stopId,ch[di].stop);
 assert.equal(await page.evaluate(()=>document.querySelectorAll('dialog[open]').length),1,'un solo diálogo activo');
 await K.idle(page);await page.locator('#renderFlowCapture').click();await K.idle(page);s=await K.state(page);assert.equal(s.capture.identity.stopId,ch[di].stop);
 const png=await K.download(page,'#renderFlowDownloadDelivery',{out:OUT});assert.deepEqual(K.pngSize(png.bytes),{width:1600,height:1000});await shot(page,'x2-2-render-desde-capitulo');
 await page.locator('#renderFlowClose').click();await dlg.locator('#tourVideoPreview').waitFor();
 await page.waitForFunction(t=>Math.abs(document.getElementById('tourVideoPreview').currentTime-t)<0.05,at);
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'tourVideoPrepare');assert.equal(await page.evaluate(()=>!!FloorPlanTourVideo.current),true,'el vídeo sigue siendo la salida actual');
 await shot(page,'x2-3-vuelta');assert.deepEqual(await K.model(page),m0);assert.deepEqual(g.ai,[]);assert.ok(!K.CJK.test(await K.visibleText(page)));clean(g,'X2');
});

test(`X3 · ${E} · sin H.264: la grabación disponible o su explicación, y Render sigue disponible desde la Presentación`,{timeout:1500000},async t=>{
 if(need(t,['gl']))return;const forced=caps.h264;const {page,g}=await open(t,{init:forced?K.NO_H264:undefined});const m0=await K.model(page);
 await presentation(page);await settled(page);
 await page.waitForFunction(()=>!/Comprobando formatos/.test(document.getElementById('presentationVideoAvailability')?.textContent||''));
 assert.equal(await page.evaluate(()=>FloorPlanPresentationFilm.disponible()),false,'sin H.264 no hay MP4 cinematográfico');
 const byStops=caps.mediaRecorder&&caps.captureStream;t.diagnostic(`${E}: H.264 ${forced?'retirado':'ausente'} · grabación por paradas ${byStops?'sí':'no'}`);
 // Desde el teclado: el botón bloqueado (aria-disabled) sigue siendo un control que se puede pulsar y explica por qué.
 await page.locator('#presentationVideo').focus();await page.keyboard.press('Enter');
 if(byStops){
  const dlg=page.locator('#tourVideoDialog');await dlg.waitFor();const cine=dlg.locator('input[name=tourVideoMode][value=cine]');if(await cine.count())assert.equal(await cine.isDisabled(),true,'sin H.264, Cinematográfico aparece desactivado con su motivo');
  assert.equal(await dlg.locator('input[name=tourVideoMode][value=paradas]').isChecked().catch(()=>true),true,'se propone «Por paradas»');
  await TV.record(page,{mode:'paradas',budgetMs:900000,log:m=>t.diagnostic(m)});const v=await K.download(page,'#tourVideoDownload',{out:OUT});
  assert.match(v.name,/\.(webm|mp4)$/);assert.ok(v.bytes.length>1000);await shot(page,'x3-1-por-paradas');
  // Sin capítulos (la grabación por paradas no los trae): la acción prepara la vista que se ve y vuelve al mismo segundo.
  await page.evaluate(()=>{const v=document.getElementById('tourVideoPreview');v.currentTime=Math.min(1,v.duration/2);});await page.waitForTimeout(300);
  const sec=await page.evaluate(()=>document.getElementById('tourVideoPreview').currentTime);assert.equal(await dlg.locator('#tourVideoPrepare').innerText(),'Preparar entrega de esta vista');
  await dlg.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();await K.idle(page);assert.equal((await K.state(page)).origin,'video');
  await page.locator('#renderFlowClose').click();await dlg.locator('#tourVideoPreview').waitFor();
  await page.waitForFunction(t=>Math.abs(document.getElementById('tourVideoPreview').currentTime-t)<0.05,sec);assert.equal(await page.evaluate(()=>document.activeElement?.id),'tourVideoPrepare');
  await dlg.locator('#tourVideoClose').click();
 }else{
  assert.equal(await page.locator('#tourVideoDialog').evaluate(d=>d.open),false,'sin forma de grabar no se abre un diálogo vacío');
  assert.equal(await page.locator('#presentationVideoAvailability').innerText(),'Este navegador no puede grabar el recorrido. Prueba en otro navegador.');await shot(page,'x3-1-sin-grabacion');
 }
 // La salida disponible: Render desde la Presentación con la vista actual.
 const prep=page.locator('#presentationDockPrimary #presentationPrepareDelivery');await prep.click();await page.locator('#renderFlowCamera').waitFor();await K.idle(page);
 await page.locator('#renderFlowCapture').click();await K.idle(page);const png=await K.download(page,'#renderFlowDownloadDelivery',{out:OUT});
 assert.deepEqual(K.pngSize(png.bytes),{width:1600,height:1000});await shot(page,'x3-2-render');
 await page.keyboard.press('Escape');await K.closed(page);await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>document.activeElement?.id),'presentationPrepareDelivery');
 assert.deepEqual(await K.model(page),m0);assert.deepEqual(g.ai,[]);assert.ok(!K.CJK.test(await K.visibleText(page)));clean(g,'X3');
});

test(`X4 · ${E} · móvil 390 EN táctil: Entregar → Render → Living Room → PNG → vuelta a Entregar con el foco`,{timeout:900000},async t=>{
 if(need(t,['gl']))return;const {page,g}=await open(t,{viewport:{width:390,height:844},lang:'en',mobile:true});const m0=await K.model(page);
 await K.press(page,'#workArea-deliver',true);await K.press(page,'[data-route="render-flow"]',true);await page.locator('#renderFlowCamera').waitFor();await K.idle(page);
 let s=await K.state(page);assert.equal(s.origin,'deliver');assert.ok(await page.locator('#renderFlowDialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1),'sin desbordamiento horizontal');
 await K.press(page,'#renderFlowCard-'+await K.cardIndex(page,/^Living Room$/),true);await K.press(page,'#renderFlowCapture',true);await K.idle(page);s=await K.state(page);
 assert.equal(s.selected.label,'Living Room');assert.equal(s.capture.identity.stopId,s.selected.stopId);
 const png=await K.download(page,'#renderFlowDownloadClean',{mobile:true,out:OUT});assert.deepEqual(K.pngSize(png.bytes),{width:1600,height:900});assert.match(png.name,/living-room/);
 // La etiqueta 4K en inglés y dentro del panel (antes salía «Download 4K reescalado desde …» cortada a 390 px).
 const k4=page.locator('#renderFlowDownload4k');assert.equal((await k4.innerText()).replace(/\s+/g,' ').trim(),'Download 4K upscaled from 1600 × 900 · 3840 × 2160');
 const [kb,ob]=await Promise.all([k4.boundingBox(),page.locator('.render-flow-output').boundingBox()]);assert.ok(kb.x>=ob.x-1&&kb.x+kb.width<=ob.x+ob.width+1,`el botón 4K cabe en el panel: ${JSON.stringify({kb,ob})}`);
 assert.doesNotMatch(await page.locator('#renderFlowDialog').innerText(),/reescalado|nativo|Descargar/,'sin español en la interfaz EN de Render');
 await k4.scrollIntoViewIfNeeded();await shot(page,'x4-1-movil');assert.ok(!K.CJK.test(await K.visibleText(page)),'sin chino visible en EN');
 await K.press(page,'#renderFlowClose',true);await K.closed(page);await page.waitForTimeout(500);
 assert.deepEqual(await page.evaluate(()=>({area:FloorPlanProfessionalUI.area,route:document.activeElement?.dataset?.route||null})),{area:'deliver',route:'render-flow'});
 assert.deepEqual(await K.model(page),m0);assert.deepEqual(g.ai,[]);clean(g,'X4');
});

test(`X5 · ${E} · IA simulada: otra revisión impide enviar; otro proyecto impide descargar la imagen ya generada`,{timeout:900000},async t=>{
 if(need(t,['gl']))return;const {page,g}=await open(t);let downloads=0;page.on('download',()=>downloads++);
 const entry0=await page.evaluate(()=>FloorPlanApp.entryId),ai=page.locator('#aiRenderDialog');
 const edit=d=>page.evaluate(d=>FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=d;return {ok:true,project:q};}),d);
 await page.evaluate(()=>setView('3d'));await page.locator('#renderFlowOpen3d').click();await page.locator('#renderFlowCamera').waitFor();await K.idle(page);
 await page.locator('#renderFlowCard-'+await K.cardIndex(page,/^Dormitorio principal$/)).click();await page.locator('#renderFlowCapture').click();await K.idle(page);
 await page.locator('#renderFlow-output-ai').click();await page.locator('#renderFlowAIOpen').click();await ai.waitFor();assert.equal(g.ai.length,0);
 await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');
 await edit(10);await ai.locator('#aiRenderGo').click();await page.waitForFunction(()=>/La vista ya no corresponde al proyecto abierto/.test(document.getElementById('aiRenderStatus')?.textContent||''));
 assert.equal(g.ai.length,0,'otra revisión: ninguna petición');await shot(page,'x5-1-revision');
 await edit(-10);await ai.locator('#aiRenderGo').click();await ai.locator('#aiRenderDownload').waitFor();assert.equal(g.ai.length,1,'con la revisión vigente, una petición');
 await page.evaluate(()=>FloorPlanApp.duplicateActive());await page.waitForFunction(e=>FloorPlanApp.entryId!==e,entry0);
 await ai.locator('#aiRenderDownload').click();await page.waitForFunction(()=>/no se descarga ni se usa/.test(document.getElementById('aiRenderStatus')?.textContent||''));
 await page.waitForTimeout(1500);assert.equal(downloads,0,'otro proyecto: no sale ningún archivo');assert.equal(await ai.locator('figure.is-ai').count(),0);await shot(page,'x5-2-proyecto');
 assert.equal(g.ai.length,1);assert.ok(!K.CJK.test(await K.visibleText(page)));clean(g,'X5');
});
