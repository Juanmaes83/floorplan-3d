// Ferrow · encuadre de salida del vídeo cinematográfico (relevo Codex 3, punto 4). La escena se dibuja y se encuadra al
// tamaño del archivo (View3D.presentationOutput), no al lienzo en pantalla: en un móvil en vertical el vídeo ya no es un
// recorte 16:9 de la imagen vertical. Paradas, narrativas, traslados, láminas y marcas usan el aspecto del vídeo, así que
// móvil y escritorio producen el MISMO guion. Al terminar vuelven la pose, el lienzo y el aspecto de la Presentación, y el
// vídeo sigue ligado a su proyecto y revisión. Proyecto de ejemplo de RUBIK; sin red ni datos reales.
// Por defecto: guion, fotograma y exportación corta (640 × 360, 4 fps) habitual y con apertura, en escritorio y móvil.
// Con SCULPT_FULL_FILM=1: los cuatro MP4 completos (1280 × 720, 30 fps) desde la interfaz; con QA_SHOTS se guardan.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),{createServer}=require('node:http'),{chromium}=require('playwright');
const budget=require('./helpers/render-budget.cjs'),V=require('./helpers/tour-video-record.cjs');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'',FULL=process.env.SCULPT_FULL_FILM==='1';let server,browser,url;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.mp4':'video/mp4','.woff2':'font/woff2'};
before(async()=>{server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;
  const data=await fs.readFile(f);res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(data);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=budget.launched(await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}));});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r));});
const CJK=/[㐀-鿿豈-﫿]/,LIMIT=4*1024*1024;
const DEVICES=[{id:'escritorio',viewport:{width:1440,height:900}},{id:'movil',viewport:{width:390,height:844},isMobile:true,hasTouch:true}];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const sinH264=(t,que)=>t.diagnostic(`OMITIDO sin H.264 (WebCodecs): ${que}`);

async function abrir(dev){
 const ctx=await browser.newContext({viewport:dev.viewport,isMobile:!!dev.isMobile,hasTouch:!!dev.hasTouch,acceptDownloads:true,locale:'es-ES'});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.locator('#welcomeExample').click();
 await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 for(const row of await page.locator('#presentationConfig .presentation-room-row').all()){
  const name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:budget(90000)});
 return {ctx,page,errors};
}
// La luz de la Presentación (preset, entorno, intensidades, exposición y fondo) no cambia al exportar.
const LUZ=()=>{const l=View3D.presentationLight;return {preset:l.preset,status:l.status,environment:l.environment,hemiColor:l.hemiColor,hemiGround:l.hemiGround,hemiIntensity:l.hemiIntensity,sunColor:l.sunColor,sunIntensity:l.sunIntensity,background:l.background,exposure:l.exposure};};
const igualPose=(a,b,m)=>{assert.equal(a.aspect,b.aspect,m+' · aspecto');assert.equal(a.fov,b.fov,m+' · fov');
 for(const k of ['position','quaternion','target'])a[k].forEach((v,i)=>assert.ok(Math.abs(v-b[k][i])<1e-8,`${m} · ${k}`));};

const guiones={};
for(const dev of DEVICES)
test(`Encuadre de salida · ${dev.id}: guion 16:9, fotograma entero y exportación corta habitual y con apertura; la vista vuelve`,{timeout:budget(600000)},async t=>{
 const {ctx,page,errors}=await abrir(dev);t.after(()=>ctx.close());
 const film=await page.evaluate(()=>FloorPlanPresentationFilm.disponible());if(!film)sinH264(t,'exportación corta');
 const luz0=await page.evaluate(LUZ);
 const r=await page.evaluate(async film=>{
  const F=FloorPlanPresentationFilm,Vw=View3D,before=Vw.presentationViewState().pose,canvas0=Vw.canvasState;
  // El guion se calcula con el aspecto del archivo: dentro de la salida, la cámara tiene 16:9 aunque la pantalla sea vertical.
  const end=Vw.presentationOutput(1280,720);let durante,planes;
  try{durante={aspect:Vw.cameraState.aspect,buffer:[Vw.canvasState.width,Vw.canvasState.height],salida:Vw.presentationOutputSize};
   planes=Object.fromEntries([false,true].map(maqueta=>{const P=F.planificar({maqueta,reducedMotion:false}).plan;
    return [maqueta?'apertura':'habitual',{duration:P.duration,shots:P.shots.map(s=>({kind:s.kind,label:s.label,t0:s.t0,t1:s.t1}))}];}));}
  finally{end();}
  // Una sola salida a la vez; fuera de ella, la vista vuelve a su escenario.
  const cerrada=Vw.presentationOutputSize;
  const hold=planes.habitual.shots.find(s=>s.kind==='hold'&&s.label==='Dormitorio principal');
  const f=await F.fotograma(hold.t0+.4,{reducedMotion:false});
  const exportes={};
  if(film)for(const maqueta of [false,true]){const enc=await F.exportar({maqueta,width:640,height:360,fps:4});
   const file=FloorPlanConstructionMp4.inspect(new Uint8Array(await enc.blob.arrayBuffer()));
   exportes[maqueta?'apertura':'habitual']={marks:enc.marks,frames:enc.frames,scriptMs:enc.scriptMs,width:enc.width,height:enc.height,duration:file.movieDurationSec};}
  return {before,after:Vw.presentationViewState().pose,canvas0,canvas1:Vw.canvasState,durante,cerrada,planes,
   fotograma:{w:f.width,h:f.height,shot:f.shot,dataUrl:f.dataUrl},exportes,salidaFinal:Vw.presentationOutputSize,busy:F.busy};},film);
 assert.deepEqual(await page.evaluate(LUZ),luz0,'la luz de la Presentación vuelve');
 assert.ok(Math.abs(r.durante.aspect-16/9)<1e-12,'la cámara toma el aspecto del vídeo');
 assert.deepEqual(r.durante.buffer,[1280,720],'el lienzo se dibuja al tamaño del vídeo');
 assert.deepEqual(r.durante.salida,{w:1280,h:720});assert.equal(r.cerrada,null);assert.equal(r.salidaFinal,null);assert.equal(r.busy,false);
 assert.deepEqual([r.fotograma.w,r.fotograma.h],[1280,720]);assert.equal(r.fotograma.shot,'Dormitorio principal');
 igualPose(r.after,r.before,'pose de la Presentación tras el guion, el fotograma y las exportaciones');
 assert.deepEqual(r.canvas1,r.canvas0,'el lienzo vuelve a su tamaño, estilo y pixelRatio');
 assert.equal(r.planes.apertura.shots[0].label,'De los dibujos a la maqueta');assert.equal(r.planes.habitual.shots[0].label,'Del plano a la vivienda');
 if(film)for(const [modo,e] of Object.entries(r.exportes)){
  assert.deepEqual([e.width,e.height],[640,360],modo);assert.ok(e.frames>0&&e.duration>0,modo);
  assert.deepEqual(e.marks[0],{stop:'apertura',label:r.planes[modo].shots[0].label,atMs:0},modo+' · capítulo en 0:00');
  assert.ok(e.marks.some(m=>m.label==='Dormitorio principal')&&e.marks.some(m=>m.label==='Salón'),modo+' · capítulos de las estancias');
  // El vídeo de 640 × 360 tiene el mismo aspecto 16:9: su guion es el de 1280 × 720.
  assert.ok(Math.abs(e.scriptMs-r.planes[modo].duration*1000)<=1,modo+' · guion de la exportación = guion 16:9');}
 assert.deepEqual(errors,[]);
 guiones[dev.id]={planes:r.planes,png:sha(Buffer.from(r.fotograma.dataUrl.split(',')[1],'base64'))};
 if(SHOTS){await fs.mkdir(SHOTS,{recursive:true});await fs.writeFile(path.join(SHOTS,`encuadre-fotograma-dormitorio-${dev.id}.png`),Buffer.from(r.fotograma.dataUrl.split(',')[1],'base64'));}
});

test('Encuadre de salida · móvil y escritorio producen el mismo guion (planos, tiempos y capítulos)',()=>{
 assert.ok(guiones.escritorio&&guiones.movil,'las dos pruebas anteriores han corrido');
 for(const modo of ['habitual','apertura']){
  const a=guiones.escritorio.planes[modo],b=guiones.movil.planes[modo];
  assert.ok(Math.abs(a.duration-b.duration)<1e-6,`${modo}: ${a.duration} s ≈ ${b.duration} s`);
  assert.deepEqual(b.shots.map(s=>[s.kind,s.label]),a.shots.map(s=>[s.kind,s.label]),modo);
  b.shots.forEach((s,i)=>assert.ok(Math.abs(s.t0-a.shots[i].t0)<1e-6&&Math.abs(s.t1-a.shots[i].t1)<1e-6,`${modo} · plano ${i}`));}
});

// MP4 completos desde la interfaz (Cinematográfico), con y sin apertura, en escritorio y en móvil.
if(FULL)for(const dev of DEVICES)for(const modo of ['habitual','apertura'])
test(`Encuadre de salida · MP4 completo ${modo} · ${dev.id}: 1280 × 720, capítulos, pose y vínculo con el proyecto y la revisión`,{timeout:budget(1200000)},async t=>{
 const {ctx,page,errors}=await abrir(dev);t.after(()=>ctx.close());
 if(!await page.evaluate(()=>FloorPlanPresentationFilm.disponible())){t.skip('OMITIDO: sin H.264 en WebCodecs no hay MP4 cinematográfico');return;}
 const before=await page.evaluate(()=>View3D.presentationViewState().pose),canvas0=await page.evaluate(()=>View3D.canvasState),luz0=await page.evaluate(LUZ);
 await page.locator('#presentationVideo').click();await page.locator('#tourVideoDialog[open]').waitFor();
 await page.locator('input[name=tourVideoMode][value=cine]').check();
 const option=page.locator('#tourVideoMaqueta');if(modo==='apertura')await option.check();else await option.uncheck();
 await V.record(page,{mode:'cine',budgetMs:budget(1140000),log:m=>t.diagnostic(m)});
 const r=await page.evaluate(()=>{const res=FloorPlanTourVideo.result,id=FloorPlanTourVideo.identity();
  return {shape:[res.width,res.height,res.fps],marks:res.marks,bytes:res.blob.size,durationMs:res.durationMs,scriptMs:res.scriptMs,frames:res.frames,
   vinculo:{entryId:res.entryId,revision:res.revision,actual:id,vigente:!!FloorPlanTourVideo.current},chapters:FloorPlanTourVideo.chapters().map(c=>c.label)};});
 assert.deepEqual(r.shape,[1280,720,30]);
 assert.equal(r.marks[0].label,modo==='apertura'?'De los dibujos a la maqueta':'Del plano a la vivienda');assert.equal(r.marks[0].atMs,0);
 assert.ok(r.chapters.includes('Dormitorio principal')&&r.chapters.includes('Salón'));
 assert.ok(r.bytes<=LIMIT,`${r.bytes} B ≤ límite del enlace`);
 assert.deepEqual({entryId:r.vinculo.entryId,revision:r.vinculo.revision},r.vinculo.actual,'el vídeo es de este proyecto y esta revisión');assert.equal(r.vinculo.vigente,true);
 assert.doesNotMatch(await page.locator('#tourVideoDialog').innerText(),CJK);
 const mp4=page.waitForEvent('download');await page.locator('#tourVideoDownload').click();const file=await mp4,bytes=await fs.readFile(await file.path());
 assert.equal(bytes.length,r.bytes,'se descarga el mismo archivo que se revisó');
 t.diagnostic(`MP4 ${modo} ${dev.id}: ${r.frames} fotogramas · ${r.durationMs} ms (guion ${r.scriptMs} ms) · ${r.bytes} B · sha256 ${sha(bytes)}`);
 if(SHOTS){await fs.mkdir(SHOTS,{recursive:true});await fs.writeFile(path.join(SHOTS,`encuadre-${modo}-${dev.id}.mp4`),bytes);}
 await page.locator('#tourVideoClose').click();await page.waitForFunction(()=>!document.querySelector('#tourVideoDialog')?.open);
 // Foco: vuelve a la acción que abrió el vídeo, fuera del diálogo (no se pierde en <body>).
 const foco=await page.evaluate(()=>{const a=document.activeElement;return {id:a?.id||'',tag:a?.tagName,enDialogo:!!a?.closest?.('#tourVideoDialog'),texto:(a?.innerText||'').trim().slice(0,60)};});
 t.diagnostic('foco tras cerrar: '+JSON.stringify(foco));assert.notEqual(foco.tag,'BODY','el foco vuelve a un control');assert.equal(foco.enDialogo,false);
 assert.deepEqual(await page.evaluate(LUZ),luz0,'la luz de la Presentación vuelve');
 igualPose(await page.evaluate(()=>View3D.presentationViewState().pose),before,'pose tras grabar');
 assert.deepEqual(await page.evaluate(()=>View3D.canvasState),canvas0,'lienzo tras grabar');
 assert.deepEqual(errors,[]);
});
