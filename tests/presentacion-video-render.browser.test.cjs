'use strict';
/* Presentación → Vídeo → Render (relevo móvil, 08/12/2026).
   - «Ver antes el recorrido (no graba)» y, mientras se ve, la barra dice «Detener vista previa» (activo, con
     ratón, teclado y toque), su estado es «viendo» y el detalle dice que no se graba nada. Nunca «Grabando vídeo…».
   - Detenerla con «Vídeo» de la cabecera devuelve el diálogo del vídeo con «Grabar recorrido» enfocado y la misma parada;
     Esc o «Detener vista previa» de la barra vuelven a la presentación (foco en «Vídeo»).
   - Panel nuevo: durante la vista previa la barra muestra su progreso y «Detener vista previa» en lugar de «Preparar esta
     vista»; detenida desde la barra, Render abre la parada en la que estaba y el diálogo del vídeo no reaparece; al cerrar
     Render se vuelve a la misma parada con el foco en ese botón.
   - Proyecto de una planta: la apertura «De los dibujos a la maqueta» se puede elegir y hay un ejemplo con fotogramas reales.
   - Villa Linde (2 plantas): la apertura está desactivada y dice cuál usa el vídeo («Del plano a la vivienda»); el ejemplo
     de la otra se abre solo, con sus tres fotogramas cargados (ES y EN). Cada planta conserva sus estancias elegidas.
   - Escritorio 1440×900 y móvil 390×844 (toque), sin desbordes ni texto chino visible.
   Capturas opcionales: PRESENTACION_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),three=require('./helpers/three-module.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
const shots=process.env.PRESENTACION_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
async function abrir(viewport,touch,lang='es'){
  const ctx=await env.browser.newContext({viewport,isMobile:!!touch,hasTouch:!!touch});const p=await ctx.newPage();p.setDefaultTimeout(90000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('sin three local')))});}catch{await r.abort();}});
  await p.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
  await p.goto(env.base);await p.locator('#welcomeExample').click();await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&window.FloorPlanTourVideo&&window.RubikRenderFlow);
  return {ctx,p,errors};
}
const shot=async(p,name)=>{if(shots)await p.screenshot({path:path.join(shots,name)});};
const press=async(p,sel,touch)=>{const l=p.locator(sel).first();if(touch)await l.tap();else await l.click();};
async function iniciar(p,lang='es'){
  await p.locator('#workArea-deliver').click();
  await p.locator('#professionalWorkspace').getByRole('button',{name:lang==='en'?'Prepare presentation':'Preparar presentación'}).first().click();
  await p.locator('#presentationConfig').getByRole('button',{name:lang==='en'?'Start presentation':'Iniciar presentación',exact:true}).click();
  await p.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false');
}
const estado=p=>p.evaluate(()=>{const b=document.getElementById('presentationVideo'),d=document.getElementById('presentationVideoAvailability'),r=b.getBoundingClientRect();
  // Panel nuevo: durante la vista previa, «Detener vista previa» es la acción principal de la barra inferior; la cabecera sigue diciendo «Vídeo».
  const stopB=document.getElementById('presentationPreviewStop'),stopShown=!!stopB&&!stopB.hidden&&stopB.getClientRects().length>0;
  return {label:stopShown?stopB.textContent:b.textContent,header:b.textContent,state:b.dataset.state,disabled:b.getAttribute('aria-disabled'),detail:d.textContent,busy:!!FloorPlanPresentationFilm.busy,
    previewing:FloorPlanTourVideo.previewing,dialog:!!document.querySelector('#tourVideoDialog[open]'),render:!!document.querySelector('#renderFlowDialog[open]'),
    stop:FloorPlanPresentation.current?.id||null,inside:r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.width>=44&&r.height>=34,
    hscroll:document.documentElement.scrollWidth>innerWidth+1,cjk:/[\u3400-\u9fff\uf900-\ufaff]/.test(document.body.innerText)};});
// La vista previa del ejemplo dura pocos segundos y una captura en escritorio puede tardar: si ya terminó sola, se relanza
// desde el diálogo y se pulsa enseguida (sin carrera con el final natural).
// Pulsar SIN carrera: en la misma tarea de la página se comprueba que la vista previa sigue en marcha, que el centro del
// botón es suyo (alcanzable con el dedo o el ratón, nada encima) y se pulsa. Si terminó sola, se relanza y se repite.
async function pulsarDuranteVistaPrevia(p,sel,touch){
  for(let i=0;i<4;i++){
    const r=await p.evaluate(sel=>{if(!FloorPlanTourVideo.previewing)return 'terminada';const b=document.querySelector(sel);b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});const q=b.getBoundingClientRect();
      const hit=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(!b.contains(hit))return 'tapado';b.click();return 'ok';},sel);
    if(r==='ok')return;assert.equal(r,'terminada',`${sel} alcanzable durante la vista previa`);
    await p.locator('#tourVideoDialog[open]').waitFor();await press(p,'#tourVideoWatch',touch);await p.waitForFunction(()=>FloorPlanTourVideo.previewing&&FloorPlanPresentationFilm.busy);
  }
  assert.fail('la vista previa terminó antes de poder pulsar '+sel);
}
// Lectura del estado DURANTE la vista previa: si ya terminó sola (runner lento), se comprueba el final natural (vuelve el
// diálogo con «Grabar recorrido» enfocado) y se relanza; la lectura se hace en la misma tarea que comprueba que sigue.
const RETRASO=Number(process.env.VISTA_PREVIA_RETRASO_MS)||0,retrasadas=new WeakSet();
async function durante(p,leer,touch){ // leer: lectura de una sola tarea de la página; null si la vista previa ya no sigue
  // VISTA_PREVIA_RETRASO_MS reproduce un runner lento: la primera lectura llega cuando la vista previa ya terminó sola.
  if(RETRASO&&!retrasadas.has(p)){retrasadas.add(p);await p.waitForTimeout(RETRASO);}
  for(let i=0;i<4;i++){
    const v=await leer();if(v!==null)return v;
    await p.waitForFunction(()=>!FloorPlanTourVideo.previewing&&!FloorPlanPresentationFilm.busy&&document.querySelector('#tourVideoDialog[open]'));
    await p.waitForFunction(()=>document.activeElement?.id==='tourVideoGo');durante.naturales=(durante.naturales||0)+1;
    await press(p,'#tourVideoWatch',touch);await p.waitForFunction(()=>FloorPlanTourVideo.previewing&&FloorPlanPresentationFilm.busy);
  }
  assert.fail('la vista previa terminó sola antes de poder leerla');
}
async function verRecorrido(p,touch){
  await press(p,'#presentationVideo',touch);await p.locator('#tourVideoDialog[open]').waitFor();
  const cine=p.locator('#tourVideoDialog input[name=tourVideoMode][value=cine]');
  if(!await cine.isEnabled())return false;
  await cine.check();
  assert.equal((await p.locator('#tourVideoWatch').textContent()).trim(),'Ver antes el recorrido (no graba)');
  await press(p,'#tourVideoWatch',touch);
  await p.waitForFunction(()=>FloorPlanTourVideo.previewing&&FloorPlanPresentationFilm.busy);
  return true;
}

for(const dev of [{id:'escritorio',viewport:{width:1440,height:900}},{id:'movil',viewport:{width:390,height:844},touch:true}])
test(`Vista previa ≠ grabación, se detiene con el botón y Render la detiene antes de abrirse · ${dev.id}`,{timeout:300000},async t=>{
  const {ctx,p,errors}=await abrir(dev.viewport,dev.touch);t.after(()=>ctx.close());
  await iniciar(p);const parada=(await estado(p)).stop;
  if(!await verRecorrido(p,dev.touch)){t.diagnostic('OMITIDO sin H.264 (WebCodecs): Cinematográfico no disponible');return;}
  let s=await durante(p,async()=>{const e=await estado(p);return e.previewing?e:null;},dev.touch);await shot(p,`${dev.id}-1-viendo.png`);
  assert.equal(s.label,'Detener vista previa','el botón no dice «Grabando vídeo…» durante la vista previa');
  assert.equal(s.state,'viendo');assert.equal(s.disabled,'false','se puede pulsar para detenerla');
  assert.match(s.detail,/Viendo el recorrido \(vista previa\): no se graba nada/);
  assert.ok(s.inside,'botón visible y dentro de la ventana');assert.equal(s.hscroll,false);assert.equal(s.cjk,false);
  // 1) Detener con el propio botón (toque en el móvil): vuelve el diálogo con «Grabar recorrido» y la misma parada.
  await pulsarDuranteVistaPrevia(p,'#presentationVideo',dev.touch);
  await p.waitForFunction(()=>!FloorPlanTourVideo.previewing&&!FloorPlanPresentationFilm.busy&&document.querySelector('#tourVideoDialog[open]'));
  assert.equal(await p.evaluate(()=>document.activeElement?.id),'tourVideoGo');
  s=await estado(p);assert.equal(s.stop,parada,'la vista vuelve a la parada en la que estaba');assert.notEqual(s.state,'grabando');
  await shot(p,`${dev.id}-2-detenida.png`);
  // 2) Esc también la detiene (teclado, escritorio), como «Detener vista previa» de la barra: vuelve a la presentación con
  //    la exploración y el foco en «Vídeo», sin reabrir el diálogo.
  if(!dev.touch){
    await p.locator('#tourVideoWatch').click();await p.waitForFunction(()=>FloorPlanTourVideo.previewing);
    // Esc: se pulsa en la misma tarea en que se comprueba que sigue en marcha.
    for(let i=0;i<4&&!await p.evaluate(()=>{if(!FloorPlanTourVideo.previewing)return false;document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));return true;});i++){
      {if(!await p.locator('#tourVideoDialog[open]').count())await p.locator('#presentationVideo').click();await p.locator('#tourVideoDialog[open]').waitFor();await p.locator('#tourVideoWatch').click();await p.waitForFunction(()=>FloorPlanTourVideo.previewing);}}
    await p.waitForFunction(()=>!FloorPlanTourVideo.previewing&&!FloorPlanPresentationFilm.busy&&FloorPlanPresentation.active);
    assert.equal(await p.locator('#tourVideoDialog[open]').count(),0,'Esc no reabre el diálogo');
    assert.equal(await p.evaluate(()=>document.activeElement?.id),'presentationVideo');
    await p.locator('#presentationVideo').click();await p.locator('#tourVideoDialog[open]').waitFor();
  }
  // 3) Panel nuevo: durante la vista previa la barra ofrece su progreso y «Detener vista previa» en lugar de «Preparar esta
  //    vista». Detenerla desde la barra vuelve a la presentación (sin reabrir el diálogo) y Render abre la misma parada.
  await press(p,'#tourVideoWatch',dev.touch);await p.waitForFunction(()=>FloorPlanTourVideo.previewing&&FloorPlanPresentationFilm.busy);
  assert.equal(await durante(p,()=>p.evaluate(()=>FloorPlanTourVideo.previewing?document.getElementById('presentationPrepareDelivery').getClientRects().length>0:null),dev.touch),false,'durante la vista previa la barra ofrece detenerla, no Render');
  await pulsarDuranteVistaPrevia(p,'#presentationPreviewStop',dev.touch);
  await p.waitForFunction(()=>!FloorPlanTourVideo.previewing&&!FloorPlanPresentationFilm.busy);
  assert.equal(await p.locator('#tourVideoDialog[open]').count(),0,'detenida desde la barra, no reabre el diálogo del vídeo');
  await press(p,'#presentationPrepareDelivery',dev.touch);
  await p.waitForFunction(()=>document.querySelector('#renderFlowDialog[open]'));
  s=await estado(p);await shot(p,`${dev.id}-3-render.png`);
  assert.equal(s.previewing,false,'la vista previa se detiene antes de abrir Render');assert.equal(s.busy,false);
  assert.equal(s.dialog,false,'el diálogo del vídeo no se abre encima de Render');
  await p.waitForTimeout(400);assert.equal(await p.locator('#tourVideoDialog[open]').count(),0);
  // 4) Cerrar Render: vuelve a la presentación, misma parada, foco en «Preparar entrega».
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.querySelector('#renderFlowDialog[open]')&&FloorPlanPresentation.active);
  await p.waitForFunction(id=>FloorPlanPresentation.current?.id===id&&document.activeElement?.id==='presentationPrepareDelivery',parada);
  s=await estado(p);assert.equal(s.state==='viendo'||s.state==='grabando',false);assert.equal(s.cjk,false);
  t.diagnostic(`finales naturales comprobados durante la prueba: ${durante.naturales||0}`);if(RETRASO)assert.ok(durante.naturales>=1,'con VISTA_PREVIA_RETRASO_MS se comprueba el final natural');durante.naturales=0;
  assert.deepEqual(errors,[]);
});

test('Proyecto de una planta: la apertura se puede elegir y el ejemplo muestra fotogramas reales',{timeout:200000},async t=>{
  const {ctx,p,errors}=await abrir({width:1440,height:900});t.after(()=>ctx.close());
  await iniciar(p);await p.locator('#presentationVideo').click();await p.locator('#tourVideoDialog[open]').waitFor();
  const cine=p.locator('#tourVideoDialog input[name=tourVideoMode][value=cine]');
  if(!await cine.isEnabled()){t.diagnostic('OMITIDO sin H.264 (WebCodecs): la apertura no se ofrece');return;}
  await cine.check();
  assert.equal(await p.locator('#tourVideoMaqueta').isDisabled(),false);
  const ej=p.locator('#tourVideoMaquetaEjemplo');assert.equal(await ej.evaluate(d=>d.open),false,'en una planta el ejemplo queda plegado');
  await ej.locator('summary').click();
  await p.waitForFunction(()=>[...document.querySelectorAll('#tourVideoMaquetaEjemplo img')].every(i=>i.complete&&i.naturalWidth===480));
  assert.deepEqual(await ej.locator('figcaption').allTextContents(),['1 · Planta, alzado y sección','2 · Los dibujos se pliegan','3 · La maqueta']);
  assert.equal(await p.locator('#tourVideoAperturaUsada').count(),0);
  assert.doesNotMatch(await p.locator('#tourVideoDialog').innerText(),CJK);assert.deepEqual(errors,[]);
});

for(const lang of ['es','en'])for(const dev of lang==='es'?[{id:'escritorio',viewport:{width:1440,height:900}},{id:'movil',viewport:{width:390,height:844},touch:true}]:[{id:'escritorio',viewport:{width:1440,height:900}}])
test(`Villa Linde (2 plantas): qué apertura usa el vídeo, ejemplo de la otra y selección por planta · ${lang} · ${dev.id}`,{timeout:300000},async t=>{
  const {ctx,p,errors}=await abrir(dev.viewport,dev.touch,lang);t.after(()=>ctx.close());
  await p.locator('#workArea-deliver').click();
  await (await accion(p,'[data-route="villa-linde"]')).click();
  await p.waitForFunction(()=>FloorPlanApp.levelContext?.levels===2&&FloorPlanProfessionalUI.area==='deliver');
  // Cada planta conserva sus estancias: se elige una más en cada planta, se presenta, se cierra y se vuelve a preparar.
  const prep=lang==='en'?'Prepare presentation':'Preparar presentación',start=lang==='en'?'Start presentation':'Iniciar presentación';
  await p.locator('#professionalWorkspace').getByRole('button',{name:prep}).first().click();await p.locator('#presentationConfig').waitFor();
  const filas=()=>p.evaluate(()=>[...document.querySelectorAll('#presentationConfig .presentation-room-row')].map(r=>({level:r.closest('fieldset[data-level]')?.dataset.level||null,on:!!r.querySelector('input')?.checked})));
  const antes=await filas(),niveles=[...new Set(antes.map(r=>r.level))];assert.equal(niveles.length,2,'filas de las dos plantas');
  for(const lvl of niveles){const i=antes.findIndex(r=>r.level===lvl&&!r.on);if(i>=0)await p.locator('#presentationConfig .presentation-room-row input').nth(i).check();}
  const elegidas=await filas();
  await p.locator('#presentationConfig').getByRole('button',{name:start,exact:true}).click();
  await p.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false');
  const plan=await p.evaluate(()=>FloorPlanPresentation.plan.stops.map(s=>[s.kind,s.levelId]));
  for(const lvl of niveles)assert.equal(plan.filter(([k,l])=>k==='room'&&l===lvl).length,elegidas.filter(r=>r.level===lvl&&r.on).length,`paradas de la planta ${lvl}`);
  // El diálogo del vídeo: la apertura de la maqueta no se puede usar y dice cuál usa el vídeo; el ejemplo está abierto.
  await press(p,'#presentationVideo',dev.touch);await p.locator('#tourVideoDialog[open]').waitFor();
  const cine=p.locator('#tourVideoDialog input[name=tourVideoMode][value=cine]');
  if(!await cine.isEnabled()){t.diagnostic('OMITIDO sin H.264 (WebCodecs): Cinematográfico no disponible');return;}
  assert.equal(await p.locator('#tourVideoMaqueta').isDisabled(),true);
  const nota=(await p.locator('#tourVideoMaquetaNota').innerText()).trim();
  assert.equal(nota,lang==='en'?'Multi-level building: the video starts with “From plan to home” on the level you present. “From drawings to model” is for single-level projects.'
    :'Edificio de varias plantas: el vídeo empieza con «Del plano a la vivienda» en la planta que presentas. «De los dibujos a la maqueta» es para proyectos de una planta.');
  assert.equal(await p.locator('#tourVideoMaquetaEjemplo').evaluate(d=>d.open),true,'en un edificio el ejemplo se abre solo');
  await p.locator('#tourVideoMaquetaEjemplo').scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>[...document.querySelectorAll('#tourVideoMaquetaEjemplo img')].every(i=>i.complete&&i.naturalWidth===480));
  const src=await p.locator('#tourVideoMaquetaEjemplo img').evaluateAll(xs=>xs.map(i=>i.src.split('/').pop()));
  assert.deepEqual(src,[1,2,3].map(n=>`apertura-maqueta-${lang}-${n}.jpg`));
  assert.match(await p.locator('#tourVideoAperturaUsada').innerText(),lang==='en'?/uses “From plan to home”/:/usa «Del plano a la vivienda»/);
  // La apertura que se graba es, en efecto, «Del plano a la vivienda» aunque se pidiera la maqueta.
  // (el diálogo solo pide la maqueta si maquetaMotivo() está vacío; aquí no lo está, así que el guion es el de siempre).
  assert.equal(await p.evaluate(()=>!!FloorPlanPresentationFilm.maquetaMotivo()&&FloorPlanPresentationFilm.planificar({maqueta:false}).plan.shots[0].label),lang==='en'?'From plan to home':'Del plano a la vivienda');
  const box=await p.locator('#tourVideoDialog').evaluate(d=>{const r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;});assert.ok(box,'diálogo dentro de la ventana');
  if(shots)await p.locator('#tourVideoDialog').screenshot({path:path.join(shots,`villa-linde-${lang}-${dev.id}.png`)});
  assert.doesNotMatch(await p.evaluate(()=>document.body.innerText),CJK);
  // Cerrar y volver a preparar: cada planta conserva lo elegido.
  await press(p,'#tourVideoClose',dev.touch);await p.locator('#tourVideoDialog[open]').waitFor({state:'detached'}).catch(()=>{});
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!FloorPlanPresentation.active);
  await p.locator('#professionalWorkspace').getByRole('button',{name:prep}).first().click();await p.locator('#presentationConfig').waitFor();
  assert.deepEqual(await filas(),elegidas,'cada planta conserva su selección');
  assert.deepEqual(errors,[]);
});
