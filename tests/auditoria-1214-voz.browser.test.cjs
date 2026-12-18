'use strict';
// Auditoría UI-UX 14/12/2026 · corte 6 (punto 8): nota de voz de la visita de obra.
// Flujo Grabar → Parar → Escuchar → Repetir, Guardar o Compartir, con estado y tiempo a la vista y confirmación al guardar.
// Diagnóstico por tipo de error (permiso, dispositivo, formato, grabación) sin perder el texto, las fotos ni el formulario.
// Micrófono sintético (oscilador de Web Audio): ninguna voz real ni dato personal. ES y EN, escritorio y móvil, ratón, toque y teclado.
// Pendiente fuera de esta prueba: iPhone/Safari y Android/Chrome físicos (permiso real del sistema y formato mp4/aac).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--autoplay-policy=no-user-gesture-required']});
 if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[㐀-鿿豈-﫿]/;
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const L={
 es:{record:'Grabar voz',stop:'Parar',recording:/^Grabando voz… 0:0\d$/,ready:/^Grabación lista · 0:0\d · escúchala antes de guardar$/,listen:'Escuchar',pause:'Pausar',again:'Repetir',save:'Guardar',share:'Compartir',remove:'Quitar audio',
  prefix:'No se pudo grabar.',kept:'El texto, las fotos y el resto del formulario se conservan.',
  kinds:{permission:['Error de permiso',/permiso para usar el micrófono/],device:['Error del micrófono',/No se encuentra el micrófono/],format:['Error de formato',/no graba o no reproduce el audio/],recording:['Error de grabación',/se interrumpió o quedó vacía/]},
  saved:'Nota guardada en este navegador · con nota de voz',shared:/se ha descargado el audio para enviarlo/,file:/^RUBIK-nota-de-voz\.(webm|ogg|m4a)$/,unavailable:'Grabación no disponible.',attach:'Adjuntar audio',itemSaved:/^Visita guardada en este navegador/},
 en:{record:'Record voice',stop:'Stop',recording:/^Recording voice… 0:0\d$/,ready:/^Recording ready · 0:0\d · listen before saving$/,listen:'Listen',pause:'Pause',again:'Record again',save:'Save',share:'Share',remove:'Remove audio',
  prefix:'Could not record.',kept:'Your text, photos and the rest of the form are kept.',
  kinds:{permission:['Permission error',/no permission to use the microphone/],device:['Microphone error',/microphone is missing/],format:['Format error',/cannot record or play audio/],recording:['Recording error',/stopped or came out empty/]},
  saved:'Note saved in this browser · with voice note',shared:/the audio was downloaded so you can send it/,file:/^RUBIK-voice-note\.(webm|ogg|m4a)$/,unavailable:'Recording unavailable.',attach:'Attach audio',itemSaved:/^Visit saved in this browser/}};

// Micrófono sintético con modos: ok, errores de getUserMedia por nombre, formato (MediaRecorder rechaza), vacío (sin datos) y desconexión.
function fakeMic(noRecorder){
 window.__micMode='ok';window.__streams=[];
 if(noRecorder){delete window.MediaRecorder;return;}
 const R=window.MediaRecorder;
 window.MediaRecorder=class extends R{constructor(s,o){if(window.__micMode==='format')throw new DOMException('Unsupported','NotSupportedError');super(s,o);
  if(window.__micMode==='empty')this.addEventListener('dataavailable',e=>e.stopImmediatePropagation());}};
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{async getUserMedia(){
  const mode=window.__micMode;
  if(/Error$/.test(mode))throw new DOMException('QA','NotAllowedError'===mode?mode:mode);
  const ac=window.__ac=new AudioContext(),source=ac.createOscillator(),dest=ac.createMediaStreamDestination();
  source.frequency.value=220;source.connect(dest);source.start();await ac.resume();
  const stream=dest.stream;window.__streams.push(stream);
  if(mode==='end')setTimeout(()=>{for(const tr of stream.getAudioTracks())tr.dispatchEvent(new Event('ended'));},700);
  return stream;}}});
}
async function boot(t,{view='escritorio',lang='es',noRecorder=false}={}){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-GB':'es-ES',acceptDownloads:true});t.after(()=>context.close());
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.addInitScript(fakeMic,noRecorder);
 await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();
 await page.locator('#welcomeAudience-renovation').click();await page.locator('#welcomeVisit').scrollIntoViewIfNeeded();await page.locator('#welcomeVisit').click();
 await page.locator('#svUseCurrent').waitFor();
 t.after(()=>assert.deepEqual(errors,[]));
 return {page,errors,touch};}
async function press(page,locator){await locator.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await locator.tap();else await locator.click();}
const mode=(page,m)=>page.evaluate(m=>{window.__micMode=m;},m);
const voice=(page,scope)=>page.evaluate(sel=>{const v=document.querySelector(sel+' .sv-voice');
 return {state:v.dataset.state,status:v.querySelector('.sv-voice-state').textContent,error:v.querySelector('.sv-voice-error').hidden?null:{kind:v.querySelector('.sv-voice-error').dataset.kind,text:v.querySelector('.sv-voice-error').textContent},
  buttons:[...v.querySelectorAll('button')].filter(b=>!b.hidden&&b.checkVisibility()).map(b=>b.textContent),audio:!!v.querySelector('audio')};},scope);
const live=page=>page.evaluate(()=>window.__streams.filter(s=>s.active).length);
const noCJK=async(page,where)=>assert.ok(!CJK.test(await page.evaluate(()=>document.body.innerText)),'texto en chino visible en '+where);
const noOverflow=page=>page.evaluate(()=>{const d=document.querySelector('#siteVisitDialog');return d.scrollWidth<=d.clientWidth+1;});
// Encuadre: el grabador a la vista (centrado en el cuerpo del diálogo) antes de cada captura.
const shot=async(page,name)=>{if(!SHOTS)return;await page.evaluate(()=>{const v=[...document.querySelectorAll('#siteVisitDialog .sv-voice')].pop();v?.scrollIntoView({block:'center'});});await page.screenshot({path:path.join(SHOTS,name+'.png')});};
// Los Blob no cruzan a Node: se resume en la página (texto y tamaños de los adjuntos).
const stored=page=>page.evaluate(async()=>{const r=await RubikSiteVisitStore.read(RubikSiteVisitCore.scope(FloorPlanApp.entryId,FloorPlanApp.project.id));
 const size=f=>({...Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,v?.blob?.size||0]))});
 return {notes:(r.notes||[]).map(n=>({text:n.text,files:size(n.files)})),items:(r.items||[]).map(i=>({notes:i.notes,files:size(i.files)}))};});
async function openNote(page){
 await page.locator('#svNote').click();
 await page.locator('#svNoteForm [name=room]').fill('Zona de prueba');await page.locator('#svNoteForm [name=author]').fill('QA');
 await page.locator('#svNoteForm textarea').fill('Texto que se conserva');}

for(const [lang,view] of [['es','escritorio'],['en','movil'],['es','movil'],['en','escritorio']])
test(`Corte 6 · nota de voz: errores por tipo, grabar, escuchar, repetir, compartir y guardar (${lang}, ${view})`,{timeout:180000},async t=>{
 const {page}=await boot(t,{view,lang});const T=L[lang],F='#svNoteForm';
 await openNote(page);
 const mic=page.locator('#svRecord');
 assert.equal(await mic.textContent(),T.record);
 // Cada tipo de error dice qué pasó y qué hacer; el texto escrito sigue ahí y el micrófono queda libre.
 for(const [m,kind] of [['NotAllowedError','permission'],['NotFoundError','device'],['NotReadableError','device'],['format','format'],['empty','recording'],['end','device']]){
  await mode(page,m);await press(page,mic);
  if(m==='empty'){await page.waitForFunction(()=>/Grabando|Recording/.test(document.querySelector('.sv-voice-state').textContent));await page.waitForTimeout(700);await press(page,mic);}
  await page.waitForFunction(()=>!document.querySelector('#svNoteForm .sv-voice-error').hidden);
  const s=await voice(page,F);
  assert.equal(s.error.kind,kind,m);assert.ok(s.error.text.startsWith(T.prefix),s.error.text);assert.match(s.error.text,T.kinds[kind][1]);assert.ok(s.error.text.endsWith(T.kept));
  assert.equal(s.status,T.kinds[kind][0]);assert.equal(await mic.textContent(),T.record);assert.ok(await mic.isEnabled());
  assert.equal(await page.locator(F+' textarea').inputValue(),'Texto que se conserva');assert.equal(await page.locator(F+' [name=room]').inputValue(),'Zona de prueba');
  assert.ok(await page.locator('#svSaveNote').isEnabled());assert.equal(await live(page),0,'micrófono liberado tras '+m);
  if(m==='NotAllowedError')await shot(page,`voz-error-permiso-${lang}-${view}`);
  if(m==='end')await shot(page,`voz-error-dispositivo-${lang}-${view}`);
 }
 // Grabar: estado y tiempo a la vista; Guardar nota bloqueado mientras graba.
 await mode(page,'ok');await press(page,mic);
 await page.waitForFunction(()=>/0:01$/.test(document.querySelector('#svNoteForm .sv-voice-state').textContent),null,{timeout:8000});
 let s=await voice(page,F);assert.equal(s.state,'recording');assert.match(s.status,T.recording);assert.equal(s.error,null);
 assert.equal(await mic.textContent(),T.stop);assert.ok(await page.locator('#svSaveNote').isDisabled());assert.ok(await page.getByText(T.attach,{exact:true}).isDisabled());
 await shot(page,`voz-grabando-${lang}-${view}`);
 await page.waitForFunction(()=>/0:0[4-9]$/.test(document.querySelector('#svNoteForm .sv-voice-state').textContent),null,{timeout:12000});
 await press(page,mic);await page.locator(F+' .sv-voice audio').waitFor();
 s=await voice(page,F);assert.equal(s.state,'ready');assert.match(s.status,T.ready);
 assert.deepEqual(s.buttons,[T.record,T.listen,T.again,T.save,T.share,T.remove]);assert.equal(await live(page),0);
 assert.ok(await page.locator('#svSaveNote').isEnabled());
 assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#siteVisitDialog button.sv-main')].filter(b=>b.checkVisibility()).length),1,'una sola acción principal vino');
 await shot(page,`voz-lista-${lang}-${view}`);
 // Escuchar / Pausar.
 const listen=page.locator(F+' .sv-voice-listen');
 // (paused cambia al instante; el rótulo, con el evento play/pause: se espera al rótulo).
 await press(page,listen);await page.waitForFunction(x=>document.querySelector('#svNoteForm .sv-voice-listen').textContent===x,T.pause);
 assert.equal(await page.evaluate(()=>document.querySelector('#svNoteForm .sv-voice audio').paused),false);
 await press(page,listen);await page.waitForFunction(x=>document.querySelector('#svNoteForm .sv-voice-listen').textContent===x,T.listen);
 assert.equal(await page.evaluate(()=>document.querySelector('#svNoteForm .sv-voice audio').paused),true);
 // Repetir: descarta la toma y vuelve a grabar.
 await press(page,page.locator(F+' .sv-voice-again'));
 await page.waitForFunction(()=>document.querySelector('#svNoteForm .sv-voice').dataset.state==='recording');
 assert.equal(await page.locator(F+' .sv-voice audio').count(),0);
 await page.waitForTimeout(1200);await press(page,mic);await page.locator(F+' .sv-voice audio').waitFor();
 const share=page.locator(F+' .sv-voice-share');
 // Comprueba las dos rutas sin abrir el menú del sistema en los navegadores que tienen Web Share.
 await page.evaluate(()=>{
  Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
  Object.defineProperty(navigator,'share',{configurable:true,value:async({files:[file]})=>{window.__sharedVoice={name:file.name,size:file.size};}});
 });
 await press(page,share);
 await page.waitForFunction(()=>!!window.__sharedVoice);
 const shared=await page.evaluate(()=>window.__sharedVoice);
 assert.match(shared.name,T.file);assert.ok(shared.size>0);
 await page.evaluate(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
 const [file]=await Promise.all([page.waitForEvent('download'),press(page,share)]);
 assert.match(file.suggestedFilename(),T.file);assert.ok((await fs.promises.stat(await file.path())).size>0);
 assert.match((await voice(page,F)).status,T.shared);
 await noCJK(page,'nota de voz '+lang);assert.ok(await noOverflow(page),'sin desbordamiento');
 // Guardar desde el propio grabador: confirma que la nota y el audio quedan guardados.
 await press(page,page.locator(F+' .sv-voice-save'));
 await page.locator('.sv-note audio').waitFor();
 assert.equal(await page.locator('#siteVisitDialog .sv-notice').textContent(),T.saved);
 const rec=await stored(page);assert.equal(rec.notes.length,1);assert.equal(rec.notes[0].text,'Texto que se conserva');assert.ok(rec.notes[0].files.audio>0);
 await shot(page,`voz-guardada-${lang}-${view}`);
});

test('Corte 6 · nota de voz con teclado: Grabar, Parar y Guardar sin ratón',{timeout:120000},async t=>{
 const {page}=await boot(t,{view:'escritorio',lang:'es'});const F='#svNoteForm';
 await openNote(page);
 // El permiso del micrófono tarda (como en un equipo lento): mientras espera, el foco sigue en el botón.
 await page.evaluate(()=>{const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>new Promise(r=>setTimeout(r,600)).then(()=>g(c));});
 await page.locator('#svRecord').focus();await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.querySelector('#svNoteForm .sv-voice').dataset.state==='asking');await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'svRecord','esperando permiso, el foco no se pierde');
 await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.querySelector('#svNoteForm .sv-voice').dataset.state),'asking','pulsar otra vez mientras espera no hace nada');
 await page.waitForFunction(()=>/0:01$/.test(document.querySelector('#svNoteForm .sv-voice-state').textContent),null,{timeout:8000});
 assert.equal(await page.evaluate(()=>document.activeElement.id),'svRecord');
 await page.keyboard.press('Space');await page.locator(F+' .sv-voice audio').waitFor();
 // El foco sigue en Grabar voz; Tab recorre Escuchar, Repetir y Guardar en ese orden.
 // (el reproductor nativo, con sus controles, va entre medias).
 const order=[];for(let i=0;i<12&&order.at(-1)!=='Guardar';i++){await page.keyboard.press('Tab');const x=await page.evaluate(()=>document.activeElement.tagName==='BUTTON'?document.activeElement.textContent:document.activeElement.tagName);if(x!==order.at(-1))order.push(x);}
 assert.deepEqual(order.filter(x=>x!=='AUDIO'),['Escuchar','Repetir','Guardar'],order.join(' | '));
 await page.keyboard.press('Enter');await page.locator('.sv-note audio').waitFor();
 assert.equal(await page.locator('#siteVisitDialog .sv-notice').textContent(),L.es.saved);
 const states=await page.evaluate(()=>[...document.querySelectorAll('.sv-voice-state')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')));
 assert.ok(states.every(s=>s==='status/polite'));
});

test('Corte 6 · cerrar mientras graba libera el micrófono y no guarda nada',{timeout:120000},async t=>{
 const {page}=await boot(t,{view:'escritorio',lang:'es'});
 await openNote(page);await page.locator('#svRecord').click();
 await page.waitForFunction(()=>document.querySelector('#svNoteForm .sv-voice').dataset.state==='recording');
 page.once('dialog',d=>d.accept());await page.locator('#siteVisitDialog .sv-head button').click();
 await page.locator('#siteVisitDialog').waitFor({state:'detached'});
 await page.waitForFunction(()=>window.__streams.every(s=>!s.active));
});

for(const [lang,view] of [['es','movil'],['en','escritorio']])
test(`Corte 6 · ficha con fotos: el fallo del micrófono conserva fotos y formulario; la voz se guarda con la ficha (${lang}, ${view})`,{timeout:180000},async t=>{
 const {page}=await boot(t,{view,lang});const T=L[lang],F='#svForm';
 await page.locator('[name=projectName]').fill('Ensayo de voz');await page.locator('#svCreate').click();await page.locator(F).waitFor();
 await page.locator(F+' [name=room]').fill('Cocina');await page.locator(F+' [name=author]').fill('QA');await page.locator(F+' [name=notes]').fill('Comentario que se conserva');
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=160;c.height=100;const g=c.getContext('2d');g.fillStyle='#124450';g.fillRect(0,0,160,100);return c.toDataURL().split(',')[1];});
 await page.locator(F+' [name=photo]').setInputFiles({name:'qa.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await page.locator(F+' img').waitFor();
 const mic=page.locator('#svItemRecord');
 for(const [m,kind] of [['NotAllowedError','permission'],['NotReadableError','device'],['format','format']]){
  await mode(page,m);await press(page,mic);
  await page.waitForFunction(()=>!document.querySelector('#svForm .sv-voice-error').hidden);
  const s=await voice(page,F);assert.equal(s.error.kind,kind);assert.ok(s.error.text.endsWith(T.kept));
  assert.equal(await page.locator(F+' img').count(),1,'la foto sigue');assert.equal(await page.locator(F+' [name=notes]').inputValue(),'Comentario que se conserva');
  assert.ok(await page.locator('#svSave').isEnabled());
  if(m==='NotAllowedError'){await page.locator(F+' .sv-voice').scrollIntoViewIfNeeded();await shot(page,`voz-ficha-error-${lang}-${view}`);}
 }
 await mode(page,'ok');await press(page,mic);
 await page.waitForFunction(()=>/0:01$/.test(document.querySelector('#svForm .sv-voice-state').textContent),null,{timeout:8000});
 assert.ok(await page.locator('#svSave').isDisabled());
 await press(page,mic);await page.locator(F+' .sv-voice audio').waitFor();
 assert.match((await voice(page,F)).status,T.ready);
 await page.locator(F+' .sv-voice').scrollIntoViewIfNeeded();await shot(page,`voz-ficha-lista-${lang}-${view}`);
 await noCJK(page,'ficha '+lang);assert.ok(await noOverflow(page));
 await press(page,page.locator(F+' .sv-voice-save'));await page.locator('#svReport').waitFor();
 assert.match(await page.locator('#siteVisitDialog .sv-notice').textContent(),T.itemSaved);
 const item=(await stored(page)).items[0];assert.ok(item.files.photo>0);assert.ok(item.files.audio>0);assert.equal(item.notes,'Comentario que se conserva');
 assert.equal(await live(page),0);
});

test('Corte 6 · navegador sin grabación: se explica y queda Adjuntar audio (es y en)',{timeout:120000},async t=>{
 for(const lang of ['es','en']){
  const {page}=await boot(t,{view:'movil',lang,noRecorder:true});const T=L[lang];
  await openNote(page);
  assert.ok(await page.locator('#svRecord').isHidden());
  await page.getByText(T.unavailable,{exact:false}).first().waitFor();assert.ok(await page.getByText(T.attach,{exact:true}).isEnabled());
  await noCJK(page,'sin grabación '+lang);
  if(lang==='es')await shot(page,'voz-sin-grabacion-es-movil');
 }
});
