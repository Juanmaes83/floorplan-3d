// Ferrow · composición de la apertura «De los dibujos a la maqueta» con el Corte 2 (Render por estancia). Graba un MP4
// cinematográfico real con la apertura y comprueba sus capítulos: 0:00 (+1,2 s) abre Render en «Vista general»; Dormitorio
// principal y Salón (+0,4 s desde su marca) abren SU estancia, y al cerrar Render el reproductor vuelve al mismo segundo
// (±0,05 s) con el foco en «Preparar entrega». Archivo y partición propios (tests/regression-partitions.json ·
// ferrow-render-capitulos): la grabación no comparte el límite por archivo con C2-C, que sigue intacto en
// tests/c2-render-estancia.browser.test.cjs. Sin H.264 en WebCodecs la prueba queda OMITIDA (skip en el TAP), nunca en verde.
// IA simulada y sin peticiones externas (tests/helpers/c2-render-kit.cjs).
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const K=require('./helpers/c2-render-kit.cjs'),budget=require('./helpers/render-budget.cjs');
// FERROW_SIN_H264=1 retira WebCodecs (K.NO_H264) para comprobar que el camino sin H.264 queda omitido y no en verde.
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'',SIN_H264=process.env.FERROW_SIN_H264==='1';let srv,browser,url;
before(async()=>{srv=await K.serve();url=srv.url;browser=budget.launched(await K.launch());});
after(async()=>{await browser?.close();await srv?.close();});
const shot=async(page,name)=>{if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});};
// Diagnóstico de CI: la misma traza que C2 (tests/c2-render-estancia.browser.test.cjs): pasos, muestra periódica del
// grabador y de Render, avisos y errores; JSON en qa-results/historical/c2-diagnostico-ferrow-capitulos.json.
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


test('Ferrow · capítulos con la apertura «De los dibujos a la maqueta»: 0:00 → vista general; Dormitorio principal y Salón → su estancia y vuelta al mismo punto',{timeout:budget(1000000)},async t=>{
 const ctx=await K.context(browser,{viewport:{width:1440,height:900},lang:'es',init:SIN_H264?K.NO_H264:undefined});t.after(()=>ctx.close());const page=await ctx.newPage(),g=await K.guard(page,url);page.setDefaultTimeout(180000);
 await page.goto(url);const cap=await K.capabilities(page);
 if(!cap.h264){t.skip('OMITIDO: este navegador no ofrece H.264 en WebCodecs; la prueba necesita un MP4 cinematográfico real');return;}
 const d=traza(t,page,'ferrow-capitulos',g);d.paso('abrir el proyecto de ejemplo');
 await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanTourVideo&&window.View3D&&window.RubikRenderFlow);const m0=await K.model(page);
 await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 const rows=page.locator('#presentationConfig .presentation-room-row');const rn=await rows.count();
 for(let i=0;i<rn;i++){const row=rows.nth(i),name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:180000});
 // El vídeo cinematográfico necesita H.264: lo dice el navegador, y la aplicación debe decir lo mismo.
 assert.equal(await page.evaluate(()=>FloorPlanPresentationFilm.disponible()),true,'con H.264, Cinematográfico disponible');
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
 await dlg.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();let s=await K.state(page);
 assert.equal(s.origin,'video');assert.equal(s.selected.label,'Vista general');await K.idle(page);await shot(page,'ferrow-capitulos-1-apertura-render');await volver(at);
 // Cada estancia, desde SU capítulo.
 for(const name of ['Dormitorio principal','Salón']){
  const i=ch.findIndex(c=>c.label===name);assert.ok(i>0,name);d.paso(name+' → Render');at=await ir(i,.4);
  await page.waitForFunction(()=>document.getElementById('tourVideoPrepare')?.textContent==='Preparar entrega de esta estancia');
  await dlg.locator('#tourVideoPrepare').click();await page.locator('#renderFlowCamera').waitFor();s=await K.state(page);
  assert.equal(s.origin,'video');assert.equal(s.selected.label,name);assert.equal(s.selected.stopId,ch[i].stop);
  assert.equal(await page.evaluate(()=>document.querySelectorAll('dialog[open]').length),1,'un solo diálogo activo');
  await K.idle(page);await shot(page,'ferrow-capitulos-'+(i+1)+'-'+(name==='Salón'?'salon':'dormitorio')+'-render');await volver(at);
 }
 assert.deepEqual(await page.evaluate(()=>({active:FloorPlanPresentation.active,cur:FloorPlanPresentation.current?.id})),{active:true,cur:'overview'});
 assert.ok(!K.CJK.test(await K.visibleText(page)));await shot(page,'ferrow-capitulos-vuelta-reproductor');
 assert.deepEqual(await K.model(page),m0);assert.deepEqual(g.ai,[]);assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});
