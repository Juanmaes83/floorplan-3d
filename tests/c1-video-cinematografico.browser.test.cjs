// Corte 1 · MP4 cinematográfico real de la Presentación (auditoría del 03/12/2026: aislado de `contract`).
// El profesional graba el MP4 con capítulos y rótulos, navega por los capítulos, descarga EL MISMO archivo que revisó
// y B4 lo ofrece para publicar mientras es de esta entrada y revisión y cabe en el límite; un cambio de revisión lo
// retira. Graba un archivo real: en un runner sin GPU son unos 830 fotogramas dibujados por SwiftShader, por eso corre
// en su propio shard de tests/regression-partitions.json (un proceso, RENDER_TIME_SCALE) y deja traza de la fase.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const budget=require('./helpers/render-budget.cjs'),V=require('./helpers/tour-video-record.cjs'),{abrirFicha}=require('./helpers-perla-entregar.cjs');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'',FULL_MAQUETA=process.env.SCULPT_FULL_FILM==='1';let server,browser,url;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.mp4':'video/mp4','.woff2':'font/woff2'};
before(async()=>{server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;
  const data=await fs.readFile(f);res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(data);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=budget.launched(await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}));});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r));});
const CJK=/[㐀-鿿豈-﫿]/,LIMIT=4*1024*1024;
const shot=async(page,name)=>{if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});};

test('Apertura Maqueta · se ofrece en Cinematográfico y reutiliza las lecturas de la presentación',{timeout:budget(FULL_MAQUETA?900000:180000)},async t=>{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>ctx.close());
 const page=await ctx.newPage();await page.goto(url);await page.locator('#welcomeExample').click();
 await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 const rows=page.locator('#presentationConfig .presentation-room-row');
 for(const row of await rows.all()){
  const name=await row.innerText(),box=row.locator('input');
  if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();
 }
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:budget(90000)});
 const film=await page.evaluate(()=>FloorPlanPresentationFilm.disponible());
 if(film){
  await page.locator('#presentationVideo').click();
  const option=page.locator('#tourVideoMaqueta');
  assert.equal(await option.isEnabled(),true);
  assert.equal(await option.isChecked(),false,'la apertura actual sigue por defecto');
  await option.check();
  if(FULL_MAQUETA){
   await V.record(page,{mode:'cine',budgetMs:budget(840000)});
   const actual=await page.evaluate(()=>{
    const r=FloorPlanTourVideo.result;
    return {shape:[r.width,r.height,r.fps],marks:r.marks,bytes:r.blob.size};
   });
   assert.deepEqual(actual.shape,[1280,720,30]);
   assert.deepEqual(actual.marks[0],{stop:'apertura',label:'De los dibujos a la maqueta',atMs:0});
   assert.ok(actual.marks.some(m=>m.label==='Dormitorio principal')&&actual.marks.some(m=>m.label==='Salón'));
   assert.ok(actual.bytes<=LIMIT);
   if(SHOTS){
    await fs.mkdir(SHOTS,{recursive:true});
    const file=page.waitForEvent('download');
    await page.locator('#tourVideoDownload').click();
    await (await file).saveAs(path.join(SHOTS,'apertura-dibujos-maqueta.mp4'));
   }
  }
  await page.locator('#tourVideoClose').click();
 }
 const r=await page.evaluate(async({film})=>{
  const F=FloorPlanPresentationFilm,V=View3D,before=V.presentationViewState().pose;
  const start=await F.fotograma(0,{maqueta:true,reducedMotion:false});
  const scripted=F.planificar({maqueta:true,reducedMotion:false}).plan;
  const mid=await F.fotograma(scripted.shots[0].t1*.53,{maqueta:true,reducedMotion:false});
  const usual=await F.fotograma(0,{reducedMotion:false});
  const afterFrames=V.presentationViewState().pose;
  let encoded=null;
  if(film){
   const enc=await F.exportar({maqueta:true,width:640,height:360,fps:4});
   const file=FloorPlanConstructionMp4.inspect(new Uint8Array(await enc.blob.arrayBuffer()));
   encoded={mark:enc.marks[0],frames:enc.frames,duration:file.movieDurationSec,size:enc.blob.size};
  }
  return {start,mid,usual:usual.shot,before,afterFrames,after:V.presentationViewState().pose,encoded};
 },{film:film&&!FULL_MAQUETA});
 assert.equal(r.start.shot,'De los dibujos a la maqueta');
 assert.equal(r.usual,'Del plano a la vivienda');
 assert.deepEqual([r.start.width,r.start.height],[1280,720]);
 assert.notEqual(r.start.dataUrl,r.mid.dataUrl,'la apertura cambia con el guion');
 for(const pose of [r.afterFrames,r.after]){
  assert.equal(pose.aspect,r.before.aspect);
  assert.equal(pose.fov,r.before.fov);
  for(const key of ['position','quaternion','target'])pose[key].forEach((value,i)=>assert.ok(Math.abs(value-r.before[key][i])<1e-8,key));
 }
 if(film&&!FULL_MAQUETA){
  assert.deepEqual(r.encoded.mark,{stop:'apertura',label:r.start.shot,atMs:0});
  assert.ok(r.encoded.frames>0&&r.encoded.duration>0&&r.encoded.size>0);
 }
 if(SHOTS)for(const [name,frame] of Object.entries({inicio:r.start,revelado:r.mid})){
  await fs.mkdir(SHOTS,{recursive:true});await fs.writeFile(path.join(SHOTS,'maqueta-'+name+'.png'),Buffer.from(frame.dataUrl.split(',')[1],'base64'));
 }
});

test('C1-C · MP4 cinematográfico real: capítulos, descarga del archivo revisado, B4 vigente y retirada al cambiar la revisión',{timeout:budget(1000000)},async t=>{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,locale:'es-ES'});t.after(()=>ctx.close());
 const page=await ctx.newPage(),external=[],errors=[];page.setDefaultTimeout(budget(60000));page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();external.push(u);return r.abort();});
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanTourVideo&&window.View3D&&window.FloorPlanShareLink);
 if(!await page.evaluate(()=>window.FloorPlanPresentationFilm?.disponible())){t.skip('este navegador no confirma WebCodecs H.264: sólo existe «Por paradas» (cubierto por B3/B4)');return;}
 await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 const rows=page.locator('#presentationConfig .presentation-room-row');const rn=await rows.count();
 for(let i=0;i<rn;i++){const row=rows.nth(i),name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:budget(180000)});
 await page.locator('#presentationVideo').click();const dlg=page.locator('#tourVideoDialog');await dlg.waitFor();
 assert.equal(await dlg.locator('input[name=tourVideoMode][value=cine]').isChecked(),true,'Cinematográfico propuesto');
 const rec=await V.record(page,{mode:'cine',budgetMs:budget(840000),log:m=>{t.diagnostic(m);console.log(m);}});
 const r=await page.evaluate(()=>{const r=FloorPlanTourVideo.result;return {w:r.width,h:r.height,fps:r.fps,ms:r.durationMs,frames:r.frames,size:r.blob.size,type:r.type,captions:r.captions,chapters:FloorPlanTourVideo.chapters(),entry:r.entryId,rev:r.revision};});
 assert.equal(r.type,'video/mp4');assert.deepEqual([r.w,r.h,r.fps],[1280,720,30]);assert.ok(r.chapters.length>=3,'apertura + 2 estancias');assert.ok(r.captions.length>=2,'rótulos de estancia en la imagen');
 assert.deepEqual(r.chapters.slice(0,1).map(c=>[c.stop,c.atMs]),[['apertura',0]]);assert.ok(r.chapters.some(c=>c.label==='Dormitorio principal')&&r.chapters.some(c=>c.label==='Salón'));
 assert.ok(r.chapters.every(c=>!CJK.test(c.label)),'sin chino');assert.ok(r.size<=LIMIT,`cabe en el límite de B4 (${r.size} B)`);
 // Capítulos: saltan adelante y atrás en el archivo revisado.
 const chs=dlg.locator('.tour-video-chapter');assert.equal(await chs.count(),r.chapters.length);
 await chs.last().click();await page.waitForFunction(ms=>Math.abs(document.getElementById('tourVideoPreview').currentTime*1000-ms)<50,r.chapters.at(-1).atMs);
 await chs.first().click();await page.waitForFunction(ms=>Math.abs(document.getElementById('tourVideoPreview').currentTime*1000-ms)<50,r.chapters[0].atMs);
 await shot(page,'c1-cine-capitulos');
 // La descarga es exactamente el archivo de la vista previa.
 const previewBytes=await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.getElementById('tourVideoPreview').src)).arrayBuffer())));
 const dl=page.waitForEvent('download');await dlg.locator('#tourVideoDownload').click();const d=await dl,bytes=await fs.readFile(await d.path());
 assert.match(d.suggestedFilename(),/\.mp4$/);assert.equal(bytes.length,r.size);assert.ok(Buffer.from(previewBytes).equals(bytes),'descarga = archivo revisado');
 console.log('C1 cine',JSON.stringify({...r,rev:undefined,captions:r.captions.length,elapsedMs:rec.elapsedMs,phases:rec.phases.length}));
 // B4: con el vídeo vigente y dentro del límite, el enlace lo incluye.
 await page.locator('#tourVideoClose').click();await page.locator('#presentationClose').click();await page.waitForFunction(()=>!FloorPlanPresentation.active);
 const share=async()=>{if(!(await page.locator('#professionalWorkspace').isVisible()))await page.locator('#workArea-deliver').click();await abrirFicha(page,'P7');
  await page.locator('#professionalWorkspace .perla-panel-open .panel-f').getByRole('button',{name:'Publicar enlace para el cliente'}).click();const s=page.locator('#shareLinkDialog');await s.waitFor();return s;};
 let s=await share();assert.equal(await s.locator('#shareLinkVideo').isDisabled(),false);assert.equal(await s.locator('#shareLinkVideo').isChecked(),true);
 assert.match(await s.innerText(),/Incluir el vídeo del recorrido \(MP4, [\d,]+ MB\)/);await shot(page,'c1-cine-b4-vigente');await s.locator('#shareLinkClose').click();
 // Otra revisión: el vídeo anterior deja de ser salida actual y B4 no lo publica.
 const edit=await page.evaluate(()=>FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=10;return {ok:true,project:q};}));assert.equal(edit.ok,true);
 assert.equal(await page.evaluate(()=>FloorPlanTourVideo.current),null,'otra revisión: no es salida actual');
 s=await share();assert.equal(await s.locator('#shareLinkVideo').isDisabled(),true);assert.equal(await s.locator('#shareLinkVideo').isChecked(),false);
 assert.match(await s.innerText(),/El vídeo grabado es de otra revisión o de otro proyecto: grábalo de nuevo para incluirlo/);await shot(page,'c1-cine-b4-otra-revision');
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
});
