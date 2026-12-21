'use strict';
// Auditoría UI-UX 14/12/2026 · corte 7.1: parte móvil de la primera visita (CORTE-7-EXPEDIENTE-PARTE-BRIEF.md).
// Cinco pasos fijos; captura dentro de RUBIK (foto y vídeo con vista previa en vivo, audio con el grabador del corte 6);
// vídeo de 30 a 60 s con contador y parada automática; control de luz que rechaza fotos y vídeos oscuros con el motivo;
// carrete como alternativa; formulario por perfil; vista previa; lista de comprobación verde/rojo ANTES de enviar;
// borrador que sobrevive a recargar; envío como página autónoma. Cámara y micrófono sintéticos (lienzo y oscilador): sin
// personas, voces ni datos reales. ES y EN, escritorio y móvil, toque y teclado, sin chino visible.
// Pendiente fuera de esta prueba: calibrar el umbral de luz y probar cámara real en iPhone/Safari y Android/Chrome.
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
// Cámara sintética: un lienzo animado claro u oscuro (window.__light) y, si se pide, un tono de audio. Modo de error opcional.
function fakeDevices(){
 window.__light='bright';window.__deny='';window.__streams=[];
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{async getUserMedia(c){
  if(window.__deny)throw new DOMException('QA',window.__deny);
  const tracks=[];
  if(c.video){const cv=document.createElement('canvas');cv.width=640;cv.height=360;const g=cv.getContext('2d');let f=0;
   const draw=()=>{const dark=window.__light==='dark';g.fillStyle=dark?'#0b0b0c':'#d9d2c4';g.fillRect(0,0,640,360);g.fillStyle=dark?'#141414':'#8a6d4b';g.fillRect(40+(f++%200),120,160,120);};
   draw();setInterval(draw,66);tracks.push(...cv.captureStream(15).getVideoTracks());}
  if(c.audio){const ac=new AudioContext(),o=ac.createOscillator(),d=ac.createMediaStreamDestination();o.connect(d);o.start();await ac.resume();tracks.push(...d.stream.getAudioTracks());}
  const s=new MediaStream(tracks);window.__streams.push(s);return s;}}});
}
async function boot(t,{view='movil',lang='es',audience='renovation'}={}){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-GB':'es-ES',acceptDownloads:true});t.after(()=>context.close());
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.addInitScript(fakeDevices);
 await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();
 t.after(()=>assert.deepEqual(errors,[]));
 if(audience){await press(page,page.locator('#welcomeAudience-'+audience));await press(page,page.locator('#welcomeParte'));await page.locator('#parteDialog[open]').waitFor();}
 return {page,context};}
async function press(page,locator){await locator.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await locator.tap();else await locator.click();}
const D='#parteDialog';
const nav=page=>page.evaluate(()=>[...document.querySelectorAll('#parteDialog .parte-step')].map(b=>b.dataset.state+(b.getAttribute('aria-current')?'*':'')));
const noCJK=async(page,where)=>assert.ok(!CJK.test(await page.evaluate(()=>document.body.innerText)),'texto en chino visible en '+where);
const noOverflow=page=>page.evaluate(()=>{const d=document.querySelector('#parteDialog');return d.scrollWidth<=d.clientWidth+1&&document.querySelector('#parteDialog .parte-body').scrollWidth<=document.querySelector('#parteDialog .parte-body').clientWidth+1;});
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,name+'.png')});};
const primary=async page=>page.evaluate(()=>[...document.querySelectorAll('#parteDialog button.sv-main')].filter(b=>b.checkVisibility()).map(b=>b.id||b.textContent));
const T={
 es:{next2:'Siguiente: evidencias',photo:'Foto',shoot:'Tomar foto',use:'Usar foto',useVideo:'Usar vídeo',again:'Repetir',audio:'Grabar audio',save:'Guardar',dark:/No se acepta: la imagen está demasiado oscura/,short:/No se acepta: el vídeo dura 0:0\d y debe durar al menos 30 s/,
  missing:/faltan \d+ s para poder usarlo/,usable:/ya se puede usar/,denied:/no tiene permiso\. Permítelo en los ajustes del sitio/,lightBad:'Poca luz: enciende una luz o usa la linterna.',lightOk:'Luz correcta.',
  ready:'Todo listo para enviar',missingTitle:/^Faltan \d+ cosas antes de enviar$/,restored:'Borrador recuperado de este navegador.',sent:/Parte guardado y descargado \(RUBIK-parte-\d{4}-\d\d-\d\d\.html\)/,file:/^RUBIK-parte-\d{4}-\d\d-\d\d\.html$/,trades:'Fontanero → Albañil → Pintor'},
 en:{next2:'Next: evidence',photo:'Photo',shoot:'Take photo',use:'Use photo',useVideo:'Use video',again:'Try again',audio:'Record audio',save:'Save',dark:/Not accepted: the image is too dark/,short:/Not accepted: the video lasts 0:0\d and must last at least 30 s/,
  missing:/\d+ s left before it can be used/,usable:/can be used now/,denied:/no permission\. Allow it in the site settings/,lightBad:'Too dark: switch on a light or use the torch.',lightOk:'Light OK.',
  ready:'Everything ready to send',missingTitle:/^\d+ things missing before sending$/,restored:'Draft restored from this browser.',sent:/Report saved and downloaded \(RUBIK-visit-report-\d{4}-\d\d-\d\d\.html\)/,file:/^RUBIK-visit-report-\d{4}-\d\d-\d\d\.html$/,trades:'Plumber → Bricklayer → Painter'}};

async function photo(page,light,L){
 await page.evaluate(l=>{window.__light=l;},light);
 await press(page,page.locator('#parteCapture-photo'));await page.locator(D+' .parte-live').waitFor();
 await page.waitForFunction(l=>document.querySelector('#parteDialog .parte-light')?.dataset.light===(l==='dark'?'dark':'ok'),light);
 assert.equal(await page.locator(D+' .parte-light').textContent(),light==='dark'?L.lightBad:L.lightOk);
 await press(page,page.locator('#parteShoot'));await page.locator(D+' .parte-verdict').waitFor();
}

// El pie y sus botones se ven enteros dentro del diálogo, sin quedar debajo del aviso de guardado ni del Asistente
// (en móvil, la regla global footer{height:24px} lo recortaba a 25 px).
async function footWhole(page){const r=await page.evaluate(()=>{const d=document.querySelector('#parteDialog').getBoundingClientRect(),f=document.querySelector('#parteDialog .parte-foot'),fr=f.getBoundingClientRect(),
 saved=document.querySelector('#parteDialog .parte-saved').getBoundingClientRect(),as=document.querySelector('#parteDialog>rubik-assistant-access')?.getBoundingClientRect();
 return {foot:[fr.top,fr.bottom,d.top,d.bottom],buttons:[...f.querySelectorAll('button')].filter(b=>!b.hidden).map(b=>{const q=b.getBoundingClientRect();return {t:b.textContent,inside:q.top>=fr.top-0.5&&q.bottom<=fr.bottom+0.5&&q.bottom<=d.bottom+0.5&&q.height>=44,
  covered:[saved.height?saved:null,as].filter(Boolean).some(o=>o.top<q.bottom-0.5&&o.bottom>q.top+0.5&&o.left<q.right&&o.right>q.left)};})};});
 assert.ok(r.foot[0]>=r.foot[2]-0.5&&r.foot[1]<=r.foot[3]+0.5,'el pie cabe en el diálogo');assert.ok(r.buttons.length>0);
 for(const b of r.buttons){assert.ok(b.inside,'botón entero en el pie: '+b.t);assert.equal(b.covered,false,'nada tapa el botón: '+b.t);}
 // Tampoco se montan los bloques del cuerpo (campos del formulario) ni se corta la cabecera de la vista previa.
 const body=await page.evaluate(()=>{const kids=[...document.querySelectorAll('#parteDialog .parte-body>*')].filter(n=>n.getClientRects().length).map(n=>{const q=n.getBoundingClientRect();return [n.className||n.tagName,q.top,q.bottom];}),over=[];
  for(let i=1;i<kids.length;i++)if(kids[i][1]<kids[i-1][2]-0.5)over.push(kids[i-1][0]+' / '+kids[i][0]);
  const short=[...document.querySelectorAll('#parteDialog .parte-field')].filter(f=>{const c=f.lastElementChild;return c&&c.getBoundingClientRect().bottom>f.getBoundingClientRect().bottom+0.5;}).map(f=>f.textContent.slice(0,30));
  const h=document.querySelector('#parteDialog .parte-doc-head');return {over,short,head:h?h.scrollWidth<=h.clientWidth+1:true};});
 assert.deepEqual(body.over,[],'los bloques del cuerpo no se solapan');assert.deepEqual(body.short,[],'cada campo cabe en su etiqueta');assert.ok(body.head,'la cabecera de la vista previa no se corta');}

for(const [lang,view] of [['es','movil'],['en','escritorio']])
test(`Corte 7.1 · parte completo: dónde y qué, foto, luz, audio, formulario, vista previa, lista y envío; recupera el borrador (${lang}, ${view})`,{timeout:240000},async t=>{
 const {page}=await boot(t,{view,lang});const L=T[lang];
 assert.deepEqual(await nav(page),['current*','todo','todo','todo','todo'],'paso en curso marcado; lo que falta, en rojo');
 assert.equal(await page.locator(D+' [name=profile]').inputValue(),'renovation','el perfil viene de la profesión elegida en la Home');
 await page.locator(D+' [name=where]').fill(lang==='es'?'Piso de arriba':'Upstairs flat');
 await page.locator(D+' [name=what]').fill(lang==='es'?'Humedad en el techo del baño':'Damp on the bathroom ceiling');
 await page.locator(D+' [name=author]').fill('QA');
 await page.waitForFunction(()=>document.querySelector('#parteDialog .parte-step').dataset.state==='done');
 assert.deepEqual(await primary(page),['partePrimary']);await footWhole(page);
 await shot(page,`parte-1-donde-${lang}-${view}`);
 await press(page,page.locator('#partePrimary'));
 // Foto con buena luz: se usa. Foto oscura: no se acepta, se dice por qué y solo se puede repetir.
 await photo(page,'bright',L);assert.equal(await page.locator(D+' .parte-verdict').getAttribute('data-ok'),'true');
 await footWhole(page);await shot(page,`parte-2-foto-${lang}-${view}`);
 await press(page,page.locator('#parteUse'));await page.locator(D+' .parte-evidence[data-kind=photo]').waitFor();
 await photo(page,'dark',L);
 assert.equal(await page.locator(D+' .parte-verdict').getAttribute('data-ok'),'false');assert.match(await page.locator(D+' .parte-verdict').textContent(),L.dark);
 assert.equal(await page.locator('#parteUse').count(),0);assert.deepEqual(await primary(page),['parteAgain']);
 await shot(page,`parte-2-foto-oscura-${lang}-${view}`);
 await press(page,page.locator(D+' .parte-capture button',{hasText:lang==='es'?'Cancelar':'Cancel'}));
 assert.equal(await page.evaluate(()=>window.__streams.filter(s=>s.active).length),0,'la cámara se libera');
 // Audio con el grabador del corte 6: «Guardar» lo añade al parte.
 await press(page,page.locator('#parteCapture-audio'));await press(page,page.locator('#parteRecordAudio'));
 await page.waitForFunction(()=>/0:01$/.test(document.querySelector('#parteDialog .sv-voice-state').textContent),null,{timeout:8000});
 await press(page,page.locator('#parteRecordAudio'));await page.locator(D+' .sv-voice-save').waitFor();
 await press(page,page.locator(D+' .sv-voice-save'));await page.locator(D+' .parte-evidence[data-kind=audio]').waitFor();
 assert.equal(await page.locator(D+' .parte-evidence').count(),2);
 // Recargar: el borrador sigue ahí (se guarda a cada cambio).
 await page.waitForFunction(()=>document.querySelector('#parteSaved').dataset.pending==='0');
 assert.match(await page.locator('#parteSaved').textContent(),lang==='es'?/^Guardado en este navegador · \d\d:\d\d$/:/^Saved in this browser · \d\d:\d\d$/);
 await page.reload();await page.locator('#welcomeDialog[open]').waitFor();
 await press(page,page.locator('#welcomeAudience-renovation'));
 if(await page.locator('#welcomeAudience-renovation').getAttribute('aria-pressed')!=='true')await press(page,page.locator('#welcomeAudience-renovation'));
 await press(page,page.locator('#welcomeParte'));await page.locator('#parteDialog[open]').waitFor();
 assert.equal(await page.locator('#parteSaved').textContent(),L.restored);
 assert.equal(await page.locator(D+' [name=what]').inputValue(),lang==='es'?'Humedad en el techo del baño':'Damp on the bathroom ceiling');
 await press(page,page.locator(D+' .parte-step[data-step="2"]'));assert.equal(await page.locator(D+' .parte-evidence').count(),2);
 // Lista ANTES de enviar: lo que falta en rojo, con un toque para completarlo.
 await press(page,page.locator(D+' .parte-step[data-step="5"]'));
 assert.match(await page.locator(D+' .parte-check-title').textContent(),L.missingTitle);
 assert.ok(await page.locator('#parteSend').isDisabled());assert.deepEqual(await primary(page),['parteSaveDraft']);
 const red=await page.evaluate(()=>[...document.querySelectorAll('#parteDialog .parte-check[data-done=false]')].map(li=>li.querySelector('.parte-check-icon').textContent+li.querySelector('.parte-check-text').textContent));
 assert.ok(red.length>=3&&red.every(r=>r.startsWith('!')),'rojo con icono y texto: '+red);
 await footWhole(page);await shot(page,`parte-5-falta-${lang}-${view}`);
 await press(page,page.locator(D+' .parte-check[data-done=false] .parte-fix').first());
 assert.deepEqual((await nav(page)).map(s=>s.endsWith('*')),[false,false,true,false,false],'«Completar» lleva al formulario');
 await page.locator(D+' [name=falla]').selectOption('humedad');
 for(const id of ['fontanero','albanil','pintor'])await press(page,page.locator(D+` input[name=oficios][value=${id}]`));
 await page.locator(D+' [name=urgencia]').selectOption('media');
 await page.locator(D+' [name=solucion]').fill(lang==='es'?'Sanear y pintar con antihumedad.':'Treat and paint with anti-damp paint.');
 await footWhole(page);await shot(page,`parte-3-formulario-${lang}-${view}`);
 await press(page,page.locator('#partePrimary'));
 // Vista previa: lo mismo que recibirá el siguiente.
 const pv=await page.locator(D+' .parte-preview').innerText();
 assert.match(pv,lang==='es'?/Humedad en el techo del baño/:/Damp on the bathroom ceiling/);assert.ok(pv.includes(L.trades),pv);
 assert.equal(await page.locator(D+' .parte-preview figure').count(),2);
 await footWhole(page);await shot(page,`parte-4-vista-previa-${lang}-${view}`);
 await press(page,page.locator('#partePrimary'));
 assert.equal(await page.locator(D+' .parte-check-title').textContent(),L.ready);assert.equal(await page.locator(D+' .parte-check[data-done=false]').count(),0);
 assert.deepEqual(await primary(page),['parteSend']);assert.deepEqual(await nav(page),['done','done','done','done','current*']);
 await noCJK(page,'parte '+lang);assert.ok(await noOverflow(page),'sin desbordamiento');
 // This case verifies the offline download, even on Chromium hosts offering native sharing.
 await page.evaluate(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
 const [file]=await Promise.all([page.waitForEvent('download'),press(page,page.locator('#parteSend'))]);
 assert.match(file.suggestedFilename(),L.file);const html=await fs.promises.readFile(await file.path(),'utf8');
 assert.match(html,/Content-Security-Policy/);assert.match(html,/data:image\/jpeg;base64,/);assert.match(html,/data:audio\//);assert.ok(html.includes(L.trades));assert.ok(!CJK.test(html),'el archivo enviado no lleva chino');
 await page.locator('#parteResult').filter({hasText:L.sent}).waitFor();
 assert.deepEqual(await nav(page),['done','done','done','done','done*']);
 await footWhole(page);await shot(page,`parte-5-enviado-${lang}-${view}`);
 // Exercise Web Share independently, without invoking the system share sheet.
 await page.evaluate(()=>{
  Object.defineProperty(navigator,'canShare',{configurable:true,value:({files})=>files.length===1});
  Object.defineProperty(navigator,'share',{configurable:true,value:async({files})=>{
   window.__sharedReport={name:files[0].name,html:await files[0].text()};
  }});
 });
 await press(page,page.locator('#parteSend'));
 await page.locator('#parteResult').filter({hasText:lang==='es'?'Parte enviado y guardado':'Report sent and saved'}).waitFor();
 const shared=await page.evaluate(()=>window.__sharedReport);
 assert.match(shared.name,L.file);assert.ok(shared.html.includes(L.trades));
 assert.match(shared.html,/data:image\/jpeg;base64,/);assert.match(shared.html,/data:audio\//);
 // Abrir el archivo recibido: se ve sin conexión, con su foto.
 const viewer=await page.context().newPage();await viewer.setContent(html);assert.ok(await viewer.locator('img').evaluate(i=>i.complete&&i.naturalWidth>0));await viewer.close();
});

test('Corte 7.1 · vídeo de 30 a 60 s: contador, corto rechazado, parada automática a los 60 s y vídeo oscuro rechazado (es, escritorio)',{timeout:300000},async t=>{
 const {page}=await boot(t,{view:'escritorio',lang:'es'});const L=T.es;
 await press(page,page.locator('#partePrimary'));
 await press(page,page.locator('#parteCapture-video'));await page.locator(D+' .parte-live').waitFor();
 await press(page,page.locator('#parteRecordVideo'));
 await page.waitForFunction(()=>/^0:0[3-9]/.test(document.querySelector('#parteCounter').textContent));
 assert.match(await page.locator('#parteCounter').textContent(),L.missing);assert.equal(await page.locator('#parteCounter').getAttribute('data-usable'),'false');
 await shot(page,'parte-video-contador-es-escritorio');
 await press(page,page.locator('#parteRecordVideo'));await page.locator(D+' .parte-verdict').waitFor();
 assert.match(await page.locator(D+' .parte-verdict').textContent(),L.short);assert.equal(await page.locator('#parteUse').count(),0);
 // Repetir y dejar que se pare solo a los 60 s.
 await press(page,page.locator('#parteAgain'));await page.locator('#parteRecordVideo').waitFor();await press(page,page.locator('#parteRecordVideo'));
 await page.waitForFunction(()=>document.querySelector('#parteCounter')?.dataset.usable==='true',null,{timeout:40000});
 assert.match(await page.locator('#parteCounter').textContent(),L.usable);
 await page.locator(D+' .parte-verdict').waitFor({timeout:45000});
 assert.equal(await page.locator(D+' .parte-verdict').getAttribute('data-ok'),'true');assert.match(await page.locator(D+' .parte-verdict').textContent(),/^Vídeo listo · 1:0[01]/);
 await shot(page,'parte-video-listo-es-escritorio');
 await press(page,page.locator('#parteUse'));await page.locator(D+' .parte-evidence[data-kind=video]').waitFor();
 assert.match(await page.locator(D+' .parte-evidence[data-kind=video] .parte-evidence-meta').textContent(),/^Vídeo · 1:0[01]/);
 // Vídeo oscuro de 30 s o más: no se acepta y se dice por qué.
 await page.evaluate(()=>{window.__light='dark';});
 await press(page,page.locator('#parteCapture-video'));await press(page,page.locator('#parteRecordVideo'));
 await page.waitForFunction(()=>document.querySelector('#parteCounter')?.dataset.usable==='true',null,{timeout:40000});
 assert.equal(await page.locator(D+' .parte-light').getAttribute('data-light'),'dark');
 await press(page,page.locator('#parteRecordVideo'));await page.locator(D+' .parte-verdict').waitFor();
 assert.match(await page.locator(D+' .parte-verdict').textContent(),L.dark);assert.equal(await page.locator('#parteUse').count(),0);
 await shot(page,'parte-video-oscuro-es-escritorio');
});

test('Corte 7.1 · sin permiso de cámara se explica cómo darlo; el carrete pasa el control de luz (en, móvil y es, escritorio)',{timeout:180000},async t=>{
 for(const [lang,view] of [['en','movil'],['es','escritorio']]){
  const {page}=await boot(t,{view,lang});const L=T[lang];
  await press(page,page.locator('#partePrimary'));
  await page.evaluate(()=>{window.__deny='NotAllowedError';});
  await press(page,page.locator('#parteCapture-photo'));
  await page.locator(D+' .parte-capture-state[data-error]').waitFor();assert.match(await page.locator(D+' .parte-capture-state').textContent(),L.denied);
  assert.ok(await page.locator('#parteCapture-video').isEnabled(),'se puede volver a intentar');
  if(lang==='en')await shot(page,'parte-camara-sin-permiso-en-movil');
  const img=async light=>Buffer.from(await page.evaluate(l=>{const c=document.createElement('canvas');c.width=320;c.height=200;const g=c.getContext('2d');g.fillStyle=l==='dark'?'#060606':'#e7e1d6';g.fillRect(0,0,320,200);return c.toDataURL('image/png').split(',')[1];},light),'base64');
  await page.locator(D+' input[name=roll]').setInputFiles({name:'oscura.png',mimeType:'image/png',buffer:await img('dark')});
  await page.locator(D+' .parte-status[data-error="1"]').waitFor();assert.match(await page.locator(D+' .parte-status').textContent(),L.dark);
  assert.equal(await page.locator(D+' .parte-evidence').count(),0);
  await page.locator(D+' input[name=roll]').setInputFiles({name:'clara.png',mimeType:'image/png',buffer:await img('bright')});
  await page.locator(D+' .parte-evidence[data-kind=photo]').waitFor();
  await noCJK(page,'carrete '+lang);
 }
});

test('Corte 7.1 · teclado: pasos, cámara y envío bloqueado hasta completar (es, escritorio)',{timeout:120000},async t=>{
 const {page}=await boot(t,{view:'escritorio',lang:'es',audience:'interior'});
 assert.equal(await page.locator(D+' [name=profile]').inputValue(),'interior');
 await page.locator(D+' .parte-step[data-step="3"]').focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator(D+' .parte-form-title').textContent(),'Brief de necesidades y gustos');
 await page.locator(D+' .parte-step[data-step="5"]').focus();await page.keyboard.press('Enter');
 assert.ok(await page.locator('#parteSend').isDisabled());assert.equal(await page.locator('#parteSend').getAttribute('aria-describedby'),'parteSendWhy');
 const fix=page.locator(D+' .parte-fix').first();await fix.focus();await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'parteTitle','el foco vuelve al título del paso');
 await page.keyboard.press('Escape');await page.locator('#parteDialog').waitFor({state:'detached'});
 await noCJK(page,'teclado');
});
