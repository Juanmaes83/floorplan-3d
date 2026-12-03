// Corte 1 · Home → Reformas → Piso → vídeo con capítulos → visita → entrega del mismo vídeo; Presentación: Cinematográfico
// propuesto, Por paradas como alternativa, cancelar y volver, y vídeo que deja de ofrecerse al cambiar la revisión.
// Escritorio y móvil emulado, teclado y toque, ES y EN sin chino visible, cero peticiones externas.
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.mp4':'video/mp4','.woff2':'font/woff2'};
before(async()=>{server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;
  const data=await fs.readFile(f);res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');
  // Rangos para que <video> pueda saltar (como un servidor estático real).
  const range=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'');if(range){const a=+range[1],b=range[2]?+range[2]:data.length-1;res.statusCode=206;res.setHeader('Content-Range',`bytes ${a}-${b}/${data.length}`);res.setHeader('Accept-Ranges','bytes');return res.end(data.subarray(a,b+1));}
  res.setHeader('Accept-Ranges','bytes');res.end(data);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r));});
const CJK=/[㐀-鿿豈-﫿]/;
const shot=async(page,name)=>{if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});};
async function context(viewport,lang,mobile){const c=await browser.newContext({viewport,isMobile:!!mobile,hasTouch:!!mobile,locale:lang==='en'?'en-GB':'es-ES'});
 await c.addInitScript(l=>{try{localStorage.setItem('rubik-lang',l);localStorage.setItem('floorplan-lang',l);}catch{}},lang);return c;}
async function guard(page){const external=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();external.push(u);return r.abort();});return {external,errors};}
const manifest=async()=>JSON.parse(await fs.readFile(path.join(root,'assets/welcome/en-accion/pelicula-ejemplo.json'),'utf8'));

for(const [viewport,mobile,lang] of [[{width:1440,height:900},false,'es'],[{width:390,height:844},true,'en']])
test(`C1-A · Home → Reformas → Piso: vídeo con capítulos, visita y entrega de la misma revisión ${viewport.width} ${lang}`,{timeout:300000},async t=>{
 const ctx=await context(viewport,lang,mobile);t.after(()=>ctx.close());const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(60000);const m=await manifest();
 await page.goto(url);await page.waitForFunction(()=>window.FloorPlanGuideUI&&window.RubikHomeFicha);
 if(lang==='en')await page.evaluate(()=>{if(typeof setLang==='function')setLang('en');else if(typeof LANG==='string')LANG='en';window.FloorPlanGuideUI?.openWelcome?.();});
 await page.locator('#welcomeDialog[open]').waitFor();
 const reformas=page.locator('#welcomeAudience-renovation');await reformas.scrollIntoViewIfNeeded();if(await reformas.getAttribute('aria-pressed')!=='true')mobile?await reformas.tap():await reformas.click();
 const ficha=page.locator('#homeFicha');await ficha.waitFor();await page.waitForFunction(()=>{const b=document.getElementById('homeFichaVideo');return b&&!b.disabled;});
 // Dos elecciones independientes: el tipo cambia y la profesión sigue elegida.
 assert.equal(await page.locator('#homeFichaType-piso').getAttribute('aria-checked'),'true');
 await page.locator('#homeFichaType-oficina').click();assert.equal(await page.locator('#welcomeAudience-renovation').getAttribute('aria-pressed'),'true','la profesión no cambia');
 assert.ok(await page.locator('#homeFichaMissing').isVisible(),'sin ejemplo de oficina: lo dice');
 await page.locator('#homeFichaType-piso').click();assert.equal(await page.locator('#homeFichaMissing').count(),0);
 await page.waitForFunction(()=>!document.getElementById('homeFichaVideo').disabled);
 const id=await page.locator('#homeFichaId').innerText();assert.ok(id.includes(m.project.versionCode),'la ficha identifica la revisión');
 for(const b of ['homeFichaVideo','homeFichaVisit','homeFichaDelivery'])assert.ok((await page.locator('#'+b+'What').innerText()).length>15,b+' dice qué se va a ver');
 await shot(page,`c1-home-ficha-${viewport.width}-${lang}`);
 // Ver el vídeo: MP4 real con sus capítulos; saltar adelante y atrás (ratón/toque y teclado).
 const ver=page.locator('#homeFichaVideo');mobile?await ver.tap():await ver.click();const dlg=page.locator('#homeFichaPlayer');await dlg.waitFor();
 const v=await page.evaluate(async()=>{const v=document.getElementById('homeFichaVideo')?.tagName==='VIDEO'?document.getElementById('homeFichaVideo'):document.querySelector('#homeFichaPlayer video');
  if(v.readyState<1)await new Promise((ok,ko)=>{v.onloadedmetadata=ok;v.onerror=()=>ko(Error('video'));});return {w:v.videoWidth,h:v.videoHeight,d:v.duration,src:v.currentSrc};});
 assert.deepEqual([v.w,v.h],[m.video.width,m.video.height]);assert.ok(Math.abs(v.d*1000-m.video.durationMs)<200,'duración del archivo');assert.match(v.src,/pelicula-ejemplo\.mp4$/);
 const chs=page.locator('#homeFichaPlayer .home-ficha-chapter');const n=await chs.count();assert.equal(n,m.chapters.length);assert.ok(n>=3,'apertura y al menos dos estancias');
 const labels=await chs.allInnerTexts();assert.ok(labels.every(l=>!CJK.test(l)),'capítulos sin chino');
 if(lang==='en')assert.ok(labels.some(l=>/Living|Kitchen|Bedroom|Overview/i.test(l)),'nombres en EN: '+labels.join(' | '));
 const at=async()=>page.evaluate(()=>document.querySelector('#homeFichaPlayer video').currentTime*1000);
 const go=async i=>{const b=chs.nth(i);mobile?await b.tap():await b.click();await page.waitForFunction(ms=>Math.abs(document.querySelector('#homeFichaPlayer video').currentTime*1000-ms)<50,m.chapters[i].atMs);};
 await go(n-1);assert.ok(Math.abs(await at()-m.chapters[n-1].atMs)<50,'salto adelante');assert.equal(await chs.nth(n-1).getAttribute('aria-current'),'true');
 await go(1);assert.ok(Math.abs(await at()-m.chapters[1].atMs)<50,'salto ATRÁS');assert.equal(await chs.nth(1).getAttribute('aria-current'),'true');
 await chs.nth(1).focus();await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>document.activeElement.id),'homeFichaChapter-2','← → mueven el foco');
 await page.keyboard.press('Enter');await page.waitForFunction(ms=>Math.abs(document.querySelector('#homeFichaPlayer video').currentTime*1000-ms)<50,m.chapters[2].atMs);
 await shot(page,`c1-home-video-${viewport.width}-${lang}`);
 await page.keyboard.press('Escape');await dlg.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>document.activeElement.id),'homeFichaVideo','el foco vuelve');
 assert.ok(!CJK.test(await page.locator('#welcomeDialog').innerText()),'Home sin chino visible');
 // Ver la entrega: la página del cliente con EL MISMO vídeo y sus capítulos.
 await page.locator('#homeFichaDelivery').click();await page.waitForURL(/entrega-ejemplo\.html$/);await page.locator('#shareTourVideo').waitFor();
 const d=await page.evaluate(async()=>{const v=document.getElementById('shareTourVideo');if(v.readyState<1)await new Promise(ok=>{v.onloadedmetadata=ok;});return {src:v.currentSrc,w:v.videoWidth,chapters:[...document.querySelectorAll('.share-chapter')].map(b=>+b.dataset.atMs),rev:document.getElementById('shareTour').dataset.revision};});
 assert.match(d.src,/pelicula-ejemplo\.mp4$/);assert.equal(d.w,m.video.width);assert.deepEqual(d.chapters,m.chapters.map(c=>c.atMs));assert.equal(d.rev,m.project.versionCode,'la entrega es de la misma revisión');
 await page.locator('.share-chapter').nth(n-1).click();await page.waitForFunction(ms=>Math.abs(document.getElementById('shareTourVideo').currentTime*1000-ms)<50,m.chapters[n-1].atMs);
 await page.locator('.share-chapter').nth(0).click();await page.waitForFunction(()=>document.getElementById('shareTourVideo').currentTime<0.05);
 await shot(page,`c1-entrega-${viewport.width}-${lang}`);
 // Explorar la vivienda: el recorrido del MISMO proyecto y revisión.
 await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();
 // Home recuerda la profesión elegida: se pulsa solo si no lo está (pulsarla otra vez la deselecciona).
 if(await page.locator('#welcomeAudience-renovation').getAttribute('aria-pressed')!=='true')await page.locator('#welcomeAudience-renovation').click();
 await page.waitForFunction(()=>{const b=document.getElementById('homeFichaVisit');return b&&!b.disabled;});await page.locator('#homeFichaVisit').click();
 await page.waitForURL(/\?demo=recorrido/);await page.waitForFunction(()=>window.RubikHomeEnAccion?.demo?.ready||window.RubikHomeEnAccion?.demo?.error,null,{timeout:180000});
 const live=await page.evaluate(()=>({rev:FloorPlanReviewNotes.versionCode(FloorPlanGuide.revision(FloorPlanApp.project)),id:FloorPlanApp.project.id,err:RubikHomeEnAccion.demo.error}));
 assert.equal(live.err,null);assert.equal(live.rev,m.project.versionCode,'la visita enseña la misma revisión');assert.equal(live.id,m.project.id);
 await shot(page,`c1-visita-${viewport.width}-${lang}`);
 assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});

test('C1-B/C · Presentación: Cinematográfico propuesto, Por paradas como alternativa, cancelar y volver, capítulos del archivo y revisión',{timeout:900000},async t=>{
 const ctx=await context({width:1440,height:900},'es');t.after(()=>ctx.close());const page=await ctx.newPage(),g=await guard(page);page.setDefaultTimeout(60000);
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanTourVideo&&window.View3D);
 await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
 // Dos estancias reconocibles: Dormitorio principal (preseleccionada) y Salón; las demás, fuera.
 const roomRows=page.locator('#presentationConfig .presentation-room-row');const rn=await roomRows.count();
 for(let i=0;i<rn;i++){const row=roomRows.nth(i),name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
 await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
 await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:180000});
 const cineOK=await page.evaluate(()=>FloorPlanPresentationFilm.disponible());
 await page.locator('#presentationVideo').click({timeout:120000});const dlg=page.locator('#tourVideoDialog');await dlg.waitFor();
 const mode=v=>dlg.locator(`input[name=tourVideoMode][value=${v}]`);
 if(!cineOK){assert.equal(await mode('paradas').isChecked(),true,'sin H.264: Por paradas');return;}
 assert.equal(await mode('cine').isChecked(),true,'Cinematográfico propuesto');
 // La elección explícita se conserva al cerrar y volver a abrir.
 await mode('paradas').check();await page.locator('#tourVideoClose').click();await page.locator('#presentationVideo').click();await dlg.waitFor();
 assert.equal(await mode('paradas').isChecked(),true,'Por paradas sigue elegido');await mode('cine').check();
 // Cancelar y volver: nada se guarda.
 await dlg.locator('#tourVideoGo').click();await page.evaluate(()=>document.querySelector('#tourVideoCancel').click());
 await page.waitForFunction(()=>/Grabación cancelada\. No se ha guardado nada/.test(document.querySelector('#tourVideoStatus').textContent),null,{timeout:120000});
 assert.equal(await page.evaluate(()=>FloorPlanTourVideo.result),null);
 // Grabación real: MP4 con rótulos y capítulos bajo la vista previa del archivo; saltar adelante y atrás.
 const t0=Date.now();await dlg.locator('#tourVideoGo').click();await dlg.locator('#tourVideoPreview').waitFor({timeout:900000});
 const r=await page.evaluate(()=>{const r=FloorPlanTourVideo.result;return {w:r.width,h:r.height,fps:r.fps,ms:r.durationMs,frames:r.frames,size:r.blob.size,type:r.type,captions:r.captions,chapters:FloorPlanTourVideo.chapters(),entry:r.entryId,rev:r.revision};});
 assert.equal(r.type,'video/mp4');assert.deepEqual([r.w,r.h,r.fps],[1280,720,30]);assert.ok(r.chapters.length>=3,'apertura + 2 estancias');assert.ok(r.captions.length>=2,'rótulos de estancia en la imagen');
 assert.ok(r.chapters.every(c=>!CJK.test(c.label)),'sin chino');
 const chs=dlg.locator('.tour-video-chapter');assert.equal(await chs.count(),r.chapters.length);
 await chs.last().click();await page.waitForFunction(ms=>Math.abs(document.getElementById('tourVideoPreview').currentTime*1000-ms)<50,r.chapters.at(-1).atMs);
 await chs.first().click();await page.waitForFunction(ms=>Math.abs(document.getElementById('tourVideoPreview').currentTime*1000-ms)<50,r.chapters[0].atMs);
 await shot(page,'c1-presentacion-capitulos');
 const meta={...r,elapsedMs:Date.now()-t0};delete meta.captions;console.log('C1 cine',JSON.stringify(meta));
 // Cambio de revisión: el vídeo sigue visible en su diálogo pero deja de ofrecerse como salida actual.
 await page.locator('#tourVideoClose').click();assert.ok(await page.evaluate(()=>!!FloorPlanTourVideo.current));
 // La revisión sale de la geometría (FloorPlanGuide.revision): un cambio real, no el nombre.
 await page.locator('#presentationClose').click({timeout:30000});await page.waitForFunction(()=>!FloorPlanPresentation.active);
 assert.ok(await page.evaluate(()=>!!FloorPlanTourVideo.current),'al salir de la presentación el vídeo sigue siendo el de esta revisión');
 const edit=await page.evaluate(()=>FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=10;return {ok:true,project:q};}));assert.equal(edit.ok,true,'cambio aplicado');
 assert.equal(await page.evaluate(()=>FloorPlanTourVideo.current),null,'otra revisión: no es salida actual');
 assert.deepEqual(g.external,[]);assert.deepEqual(g.errors,[]);
});
