'use strict';
/* Panel de Presentación 3D (Documento Maestro v1.0.30, «Panel de Presentación 3D», 08/12/2026).
   Recorrido del criterio de aceptación desde la interfaz, en escritorio (ratón y teclado), móvil vertical y móvil
   horizontal (toque), en ES y EN, con el proyecto de ejemplo:
   - cabecera con «Volver a editar», «Capas», «Vídeo» y «Más»; barra inferior con ‹, la vista activa y UN contador, › y
     «Preparar esta vista»; todo visible, entero, sin tapar y pulsable; la maqueta conserva el espacio central;
   - «Vista general» → «Dormitorio principal» desde el selector (lista desplazable) y vuelta con las flechas;
   - «Preparar esta vista» abre Render con esa vista y, al cerrarlo, se vuelve a la misma vista con el foco en la acción;
   - «Más»: primero «Ajustar vista» (Luz, Sombras), después imagen, observación, ZIP de trabajo y el Asistente;
   - «Capas» abre las capas de contexto bajo la cabecera; «Plano» pliega y despliega el minimapa;
   - vista previa del vídeo: «Vista previa · n de 2» con su avance y «Detener vista previa» como acción principal; al
     detenerla (botón, toque o Esc) vuelve la barra de exploración; «Vídeo» abre la grabación, con la apertura «De los
     dibujos a la maqueta» elegible en este proyecto de una planta; la grabación real se lee «Grabando vídeo…».
   Proyecto de dos plantas (Villa Linde): la lista agrupa las vistas por planta y Render abre la vista y la planta elegidas.
   Capturas opcionales: PANEL_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),three=require('./helpers/three-module.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
const shots=process.env.PANEL_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[㐀-鿿豈-﫿]/;
const L={es:{back:'Volver a editar',layers:'Capas',video:'Vídeo',more:'Más',prepare:'Preparar esta vista',stop:'Detener vista previa',overview:'Vista general',of:'de',
  preview:/^Vista previa · [12] de 2$/,recording:/^Grabando vídeo…/,adjust:'Ajustar vista',light:/^Luz: /,shadows:/^Sombras: /,png:/^Guardar PNG /,share:'Compartir imagen',note:'Añadir observación',
  zip:'Descargar vistas y proyecto editable (ZIP)',watch:'Ver antes el recorrido (no graba)',present:'Presentar mi vivienda',start:'Iniciar presentación',prep:'Preparar presentación'},
 en:{back:'Return to editor',layers:'Layers',video:'Video',more:'More',prepare:'Prepare this view',stop:'Stop preview',overview:'Overview',of:'of',
  preview:/^Preview · [12] of 2$/,recording:/^Recording video…/,adjust:'Adjust view',light:/^Light: /,shadows:/^Shadows: /,png:/^Save PNG /,share:'Share image',note:'Add observation',
  zip:'Download views and editable project (ZIP)',watch:'Preview the tour first (does not record)',present:'Present my home',start:'Start presentation',prep:'Prepare presentation'}};
const DEVICES={escritorio:{viewport:{width:1440,height:900}},vertical:{viewport:{width:390,height:844},touch:true},horizontal:{viewport:{width:844,height:390},touch:true}};
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
async function abrir(dev,lang){
  const ctx=await env.browser.newContext({viewport:dev.viewport,isMobile:!!dev.touch,hasTouch:!!dev.touch,acceptDownloads:true});const p=await ctx.newPage();p.setDefaultTimeout(90000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // PRESENTACION_CPU_LENTA=<n> (opcional) reproduce en local el runner lento de la CI: la página va n veces más lenta.
  if(Number(process.env.PRESENTACION_CPU_LENTA)>1)await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.PRESENTACION_CPU_LENTA)});
  await p.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('sin three local')))});}catch{await r.abort();}});
  await p.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
  await p.goto(env.base);await p.locator('#welcomeExample').click();
  await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&window.FloorPlanTourVideo&&window.RubikRenderFlow);
  return {ctx,p,errors};
}
const quieto=p=>p.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false');
// Pulsar como lo haría la persona: toque en el móvil; ratón o teclado (Enter sobre el control enfocado) en el escritorio.
async function pulsar(p,sel,{touch,keyboard}={}){const l=p.locator(sel).first();if(touch)await l.tap();else if(keyboard){await l.focus();await p.keyboard.press('Enter');}else await l.click();}
// Control visible, entero en la ventana, de tamaño táctil y no tapado (su centro es suyo).
const visible=(p,sel,min=40)=>p.evaluate(([sel,min])=>{const b=document.querySelector(sel);if(!b)return `${sel}: no existe`;const r=b.getBoundingClientRect();
  if(!r.width||!r.height)return `${sel}: oculto`;if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)return `${sel}: fuera de la ventana`;
  if(r.height<min||r.width<min)return `${sel}: ${Math.round(r.width)}×${Math.round(r.height)} < ${min}`;
  const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return b.contains(hit)?'ok':`${sel}: tapado por ${hit?.id||hit?.className||hit?.tagName}`;},[sel,min]);
const disposicion=p=>p.evaluate(()=>{const q=s=>document.querySelector(s),r=s=>q(s)?.getBoundingClientRect(),st=r('#stage'),h=r('#presentationHeader'),d=r('#presentationDock');
  const counters=[...document.querySelectorAll('#presentationOverlay *')].filter(e=>e.children.length===0&&e.getBoundingClientRect().width>2&&!e.closest('.presentation-sr')&&/\b\d+ (de|of) \d+\b/.test(e.textContent)&&!e.closest('[hidden]')).map(e=>e.textContent.trim());
  return {free:(d.top-h.bottom)/st.height,headBottom:h.bottom-st.top,dockTop:d.top-st.top,stageH:st.height,counters,hscroll:document.documentElement.scrollWidth>innerWidth+1,
   order:[...q('#presentationHeader').querySelectorAll('button')].filter(b=>b.getClientRects().length).sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(b=>b.id),
   picker:q('.presentation-picker-name').textContent+' · '+q('.presentation-picker-count').textContent,title:q('#presentationOverlay .presentation-card h2').textContent,
   cjk:/[㐀-鿿豈-﫿]/.test(document.body.innerText)};});
const shot=async(p,name)=>{if(shots)await p.screenshot({path:path.join(shots,name)});};
// La vivienda nunca queda bajo un panel abierto: rectángulo en pantalla de la maqueta (con la lente) frente al panel.
// Se espera al final de la transición (220 ms) y a la del panel; «cover» = fracción de la maqueta tapada.
const libre=(p,sel)=>p.evaluate(async sel=>{await new Promise(r=>setTimeout(r,500));await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})));
  // Y la imagen quieta: la lente, el rectángulo de la maqueta y el panel iguales durante tres fotogramas seguidos. La
  // transición de la lente (220 ms, a fotogramas) dura varios fotogramas en un runner lento: se mide con ella terminada.
  {const frame=()=>new Promise(r=>requestAnimationFrame(()=>r())),sample=()=>JSON.stringify([View3D.presentationLens,View3D.presentationModelRect,document.querySelector(sel).getBoundingClientRect()]);
   for(let last=sample(),same=0,t0=performance.now();same<3&&performance.now()-t0<15000;){await frame();const s=sample();same=s===last?same+1:0;last=s;}}
  const st=document.getElementById('stage').getBoundingClientRect(),m=View3D.presentationModelRect,pn=document.querySelector(sel).getBoundingClientRect();if(!m)return {error:'sin maqueta'};
  const x0=st.left+m[0]*st.width,x1=st.left+m[2]*st.width,y0=st.top+m[1]*st.height,y1=st.top+m[3]*st.height;
  const ow=Math.max(0,Math.min(x1,pn.right)-Math.max(x0,pn.left)),oh=Math.max(0,Math.min(y1,pn.bottom)-Math.max(y0,pn.top));
  return {cover:+(ow*oh/((x1-x0)*(y1-y0))).toFixed(3),lens:View3D.presentationLens,size:+Math.max((x1-x0)/st.width,(y1-y0)/st.height).toFixed(3)};},sel);
const sinLente=p=>p.waitForFunction(()=>View3D.presentationLens===null);

// Vista previa del vídeo, transición a transición por su estado REAL (también con un runner lento). Un registro en la
// página sigue los eventos «floorplan-tour-video-state»: cada vista previa es una «pasada» con su avance máximo. Así se
// distingue la finalización natural (avance 1: el diálogo vuelve con «Grabar recorrido» enfocado) de la detención con el
// botón de la barra o con Esc (vuelve la exploración, sin diálogo, foco en «Vídeo»). Si la vista previa termina sola
// antes de poder detenerla, se comprueba ese final natural y se relanza desde el diálogo. La vista previa va al reloj
// real: en un runner con fotogramas muy lentos puede pasar de 0 % al final sin pasos intermedios, así que la barra se
// comprueba contra el avance del último evento (sea cual sea), no contra un avance mayor que cero.
// En un runner sin GPU cada fotograma de la vista previa tarda segundos y ocupa el hilo principal: una evaluación suelta
// (leer o pulsar) puede no entrar hasta que la vista previa ya terminó. Por eso la lectura se ARMA antes de lanzarla y se
// hace dentro de un fotograma (polling 'raf'); con ratón o teclado, la detención se hace en ese mismo fotograma.
const RETRASO=Number(process.env.VISTA_PREVIA_RETRASO_MS)||0;
const registrarVistaPrevia=p=>p.evaluate(()=>{if(window.__vp)return;window.__vp={runs:[],guarda:false};
  addEventListener('floorplan-tour-video-state',e=>{const d=e.detail||{},runs=window.__vp.runs;let r=runs.at(-1);
    if(d.state==='preview'){if(!r||r.done){r={max:0,done:false,avance:[]};runs.push(r);}const f=Number(d.fraction)||0;r.max=Math.max(r.max,f);r.avance.push(+f.toFixed(3));}
    else if(r&&!r.done)r.done=true;});
  // El toque es real (entrada táctil del navegador) y no puede salir en el mismo fotograma: si llega cuando la vista
  // previa ya terminó sola, caería sobre lo que ocupe ahora ese sitio (el diálogo del vídeo, que vuelve al terminar).
  // Con la guarda puesta, ese toque tardío no llega a la página y la pasada cuenta como final natural.
  for(const type of ['touchstart','touchend','pointerdown','pointerup','mousedown','mouseup','click'])
    addEventListener(type,e=>{if(window.__vp.guarda&&!FloorPlanTourVideo.previewing){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});});
async function finalNatural(p){
  await p.waitForFunction(()=>!FloorPlanTourVideo.previewing&&!document.getElementById('presentationOverlay').dataset.video&&document.querySelector('#tourVideoDialog[open]'));
  assert.equal(await p.evaluate(()=>window.__vp.runs.at(-1).max),1,'final natural: la vista previa llegó al final');
  await p.waitForFunction(()=>document.activeElement?.id==='tourVideoGo');
}
// Lectura de la barra durante la vista previa, dentro de un fotograma y en la misma tarea en que se comprueba que sigue
// en marcha. «accion»: 'click' (botón, ratón) o 'esc' (teclado) detienen en ese mismo fotograma; 'guarda' prepara el
// toque; null solo lee (para la captura opcional).
const leerVistaPrevia=(p,n,re,min,accion)=>p.waitForFunction(([n,re,min,accion])=>{const runs=window.__vp.runs;if(runs.length<=n)return false;const run=runs.at(-1);
  if(!FloorPlanTourVideo.previewing)return {terminada:true};if(run.max>=1)return false; // llegó al final: se espera a que termine
  const o=document.getElementById('presentationOverlay'),text=document.getElementById('presentationPreviewText').textContent;const fill=document.querySelector('#presentationPreviewInfo i')?.style.width||'',avance=run.avance.at(-1)??0;
  // la barra muestra el avance del último evento de la vista previa
  if(o.dataset.video!=='preview'||!new RegExp(re).test(text)||fill!==Math.round(Math.min(1,Math.max(0,avance))*100)+'%')return false;
  const b=document.getElementById('presentationPreviewStop'),r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  const vp={text,stop:b.textContent,video:document.getElementById('presentationVideo').textContent,fill,accion,
    nav:['presentationPrev','presentationStopPicker','presentationNext','presentationPrepareDelivery'].map(id=>document.getElementById(id).getClientRects().length),
    stopVisible:r.width>=min&&r.height>=min&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&b.contains(hit)};
  if(vp.stopVisible){if(accion==='click')b.click();else if(accion==='esc')document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));else if(accion==='guarda')window.__vp.guarda=true;}
  return vp;},[n,re,min,accion],{polling:'raf'});
async function vistaPreviaDetenida(p,T,{touch,keyboard,min,shot}){
  await registrarVistaPrevia(p);let naturales=0;
  for(let intento=0;intento<4;intento++){
    const n=await p.evaluate(()=>window.__vp.runs.length);
    // VISTA_PREVIA_RETRASO_MS reproduce un runner lento: el primer intento espera a que la vista previa termine sola.
    if(intento===0&&RETRASO){await pulsar(p,'#tourVideoWatch',{touch,keyboard});await p.waitForFunction(n=>window.__vp.runs.length>n,n);await p.waitForTimeout(RETRASO);
      await p.waitForFunction(()=>!FloorPlanTourVideo.previewing&&window.__vp.runs.at(-1).done);await finalNatural(p);naturales++;continue;}
    // Con capturas (PANEL_SHOTS), el primer intento solo lee: la barra se fotografía antes de detenerla.
    const accion=shots&&intento===0?null:touch?'guarda':keyboard?'esc':'click';
    const lectura=leerVistaPrevia(p,n,T.preview.source,min,accion);
    await pulsar(p,'#tourVideoWatch',{touch,keyboard});
    const vp=await (await lectura).jsonValue();
    if(vp.terminada){await finalNatural(p);naturales++;continue;}
    if(accion===null)await shot();
    assert.equal(vp.stop,T.stop);assert.equal(vp.video,T.video,'«Vídeo» no dice «Grabando» durante la vista previa');assert.deepEqual(vp.nav,[0,0,0,0],'la barra de exploración da paso a la vista previa');
    assert.ok(vp.stopVisible,'«Detener vista previa» visible, entero y pulsable');assert.match(vp.fill,/^\d+%$/,'la barra muestra el avance');
    // Detener: con ratón o teclado ya se hizo en el fotograma de la lectura. Con el dedo, toque real enseguida, sin la
    // espera de estabilidad de Playwright (dos fotogramas, segundos en un runner lento): su visibilidad y su posición ya
    // se han comprobado arriba.
    if(accion===null&&!touch)await p.evaluate(kb=>{if(!FloorPlanTourVideo.previewing)return;if(kb)document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));else document.getElementById('presentationPreviewStop').click();},keyboard);
    if(touch){if(accion===null)await p.evaluate(()=>{window.__vp.guarda=true;});await p.locator('#presentationPreviewStop').tap({force:true,timeout:5000}).catch(()=>{});}
    await p.waitForFunction(()=>!FloorPlanTourVideo.previewing&&!document.getElementById('presentationOverlay').dataset.video&&window.__vp.runs.at(-1).done);
    await p.evaluate(()=>{window.__vp.guarda=false;});
    // Si terminó sola antes de que llegara la orden, el diálogo vuelve: se comprueba ese final natural y se relanza.
    if(await p.evaluate(()=>!!document.querySelector('#tourVideoDialog[open]'))){await finalNatural(p);naturales++;continue;}
    // Detenida por la persona: vuelve la exploración, sin diálogo, y el foco va a «Vídeo».
    await quieto(p);await p.waitForFunction(()=>document.activeElement?.id==='presentationVideo');
    return naturales;
  }
  assert.fail(`la vista previa terminó sola cuatro veces antes de poder detenerla: ${JSON.stringify(await p.evaluate(()=>window.__vp.runs))}`);
}

const CASES=[['escritorio','es','raton'],['escritorio','en','teclado'],['vertical','es','toque'],['vertical','en','toque'],['horizontal','es','toque'],['horizontal','en','toque']];
for(const [devId,lang,modo] of CASES)
test(`Panel de Presentación 3D · ${devId} · ${lang} · ${modo}`,{timeout:420000},async t=>{
  const dev=DEVICES[devId],T=L[lang],touch=modo==='toque',keyboard=modo==='teclado',min=devId==='horizontal'&&!touch?40:44;
  const {ctx,p,errors}=await abrir(dev,lang);t.after(()=>ctx.close());const tag=`${devId}-${lang}`;
  // Entrada: «Presentar mi vivienda» → «Iniciar presentación».
  await p.locator('#workArea-deliver').click();
  await p.locator('#professionalWorkspace').getByRole('button',{name:T.prep}).first().click();
  await p.locator('#presentationConfig').getByRole('button',{name:T.start,exact:true}).click();await quieto(p);
  await p.waitForTimeout(300);
  // 1) Cabecera y barra: en su sitio, enteras, pulsables; un único contador; la maqueta conserva el centro.
  let d=await disposicion(p);await shot(p,`${tag}-1-vista-general.png`);
  assert.deepEqual(d.order.slice(0,1),['presentationClose'],'«Volver a editar» en el extremo izquierdo');
  assert.deepEqual(d.order.filter(id=>['presentationLayersBtn','presentationVideo','presentationMoreBtn'].includes(id)),['presentationLayersBtn','presentationVideo','presentationMoreBtn']);
  for(const s of ['#presentationClose','#presentationLayersBtn','#presentationVideo','#presentationMoreBtn','#presentationPrev','#presentationStopPicker','#presentationNext','#presentationPrepareDelivery'])assert.equal(await visible(p,s,min),'ok');
  for(const [s,name] of [['#presentationClose',T.back],['#presentationLayersBtn',T.layers],['#presentationVideo',T.video],['#presentationMoreBtn',T.more],['#presentationPrepareDelivery',T.prepare]])
    assert.equal((await p.locator(s).innerText()).trim(),name);
  assert.deepEqual(d.counters,[`1 ${T.of} 2`],'un único contador, en el selector');
  assert.equal(d.picker,`${T.overview} · 1 ${T.of} 2`);assert.equal(d.title,T.overview);
  assert.ok(d.free>=(devId==='horizontal'?.55:.7),`espacio útil del lienzo ${d.free.toFixed(2)}`);
  assert.equal(await p.locator('#presentationPrev').isDisabled(),true,'‹ refleja el extremo');
  if(devId==='vertical'){const r=await p.evaluate(()=>{const a=document.getElementById('presentationStopPicker').getBoundingClientRect(),b=document.getElementById('presentationPrepareDelivery').getBoundingClientRect(),n=document.getElementById('presentationDock').getBoundingClientRect();return {twoRows:b.top>=a.bottom-1,full:b.width>=n.width-30};});
    assert.ok(r.twoRows&&r.full,'en vertical, dos filas: navegación arriba y «Preparar esta vista» a todo el ancho');}
  else{const r=await p.evaluate(()=>{const a=document.getElementById('presentationStopPicker').getBoundingClientRect(),b=document.getElementById('presentationPrepareDelivery').getBoundingClientRect();return Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)<4;});assert.ok(r,'una sola fila');}
  assert.equal(d.hscroll,false);assert.equal(d.cjk,false,'sin texto chino visible');
  // 2) Selector: «Vista general» → «Dormitorio principal».
  await pulsar(p,'#presentationStopPicker',{touch,keyboard});await p.locator('#presentationStopMenu').waitFor();
  const lista=await p.locator('#presentationStopMenu .presentation-stops button').allInnerTexts();assert.equal(lista.length,2);assert.equal(lista[0].trim(),T.overview);
  const room=lista[1].trim();assert.equal(await visible(p,'#presentationStopMenu .presentation-stops button:last-child',min),'ok');
  const lv=await libre(p,'#presentationStopMenu');assert.ok(lv.cover<=.04,`la lista de vistas no tapa la vivienda (${JSON.stringify(lv)})`);assert.ok(lv.size>=.2,'la vivienda sigue a buen tamaño');
  await shot(p,`${tag}-2-selector.png`);
  if(keyboard){assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('aria-current')),'step','el foco entra en la vista activa');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');}
  else await pulsar(p,'#presentationStopMenu .presentation-stops button:last-child',{touch});
  await p.waitForFunction(()=>document.getElementById('presentationStopMenu').hidden);await quieto(p);
  await sinLente(p);
  d=await disposicion(p);assert.equal(d.title,room);assert.equal(d.picker,`${room} · 2 ${T.of} 2`);assert.deepEqual(d.counters,[`2 ${T.of} 2`]);
  assert.equal(await p.evaluate(()=>FloorPlanPresentation.current.roomId),'rom_master');
  if(keyboard)assert.equal(await p.evaluate(()=>document.activeElement?.id),'presentationStopPicker','al elegir, el foco vuelve al selector');
  assert.equal(await p.locator('#presentationNext').isDisabled(),true,'› refleja el extremo');await shot(p,`${tag}-3-dormitorio.png`);
  // 3) Preparar esta vista → Render con esa vista; al cerrar, la misma vista y el foco en la acción.
  await pulsar(p,'#presentationPrepareDelivery',{touch,keyboard});await p.locator('#renderFlowDialog[open]').waitFor();
  const sel=await p.evaluate(()=>({stop:RubikRenderFlow.state.selected?.stopId,cur:FloorPlanPresentation.current.id,origin:RubikRenderFlow.state.origin}));
  assert.equal(sel.stop,sel.cur,'Render abre la vista activa');assert.equal(sel.origin,'presentation');await shot(p,`${tag}-4-render.png`);
  if(keyboard)await p.keyboard.press('Escape');else await pulsar(p,'#renderFlowClose',{touch});
  await p.waitForFunction(()=>!document.querySelector('#renderFlowDialog[open]'));await quieto(p);
  await p.waitForFunction(id=>FloorPlanPresentation.current?.id===id&&document.activeElement?.id==='presentationPrepareDelivery',sel.cur);
  // 4) Volver con ‹ a la vista general.
  await pulsar(p,'#presentationPrev',{touch,keyboard});await quieto(p);assert.equal((await disposicion(p)).title,T.overview);
  // 5) Más: primero Ajustar vista (Luz y Sombras), después imagen, observación, ZIP y Asistente; todo dentro de la ventana.
  await pulsar(p,'#presentationMoreBtn',{touch,keyboard});await p.locator('#presentationCardBody').waitFor();
  const mas=await p.evaluate(()=>{const b=document.getElementById('presentationCardBody'),r=b.getBoundingClientRect();
    const items=[...b.querySelectorAll('h4,button,#assistantAccess')].filter(e=>e.getClientRects().length).map(e=>e.tagName==='H4'?'#'+e.textContent:e.id==='assistantAccess'?'@asistente':e.textContent.trim());
    return {items,inside:r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1,scroll:b.scrollHeight>b.clientHeight?'desplazable':'entero',focus:b.contains(document.activeElement)};});
  const lm=await libre(p,'#presentationCardBody');assert.ok(lm.lens,'«Más» desplaza la imagen');assert.ok(lm.cover<=.04,`«Más» no tapa la vivienda (${JSON.stringify(lm)})`);assert.ok(lm.size>=.2,'la vivienda sigue a buen tamaño');
  if(devId==='escritorio'&&lang==='es'){
    // Las capturas no llevan la lente: el PNG con «Más» abierto es idéntico al de la vista sin panel.
    const con=await p.evaluate(()=>View3D.shot({download:false}).dataUrl);
    const sin=await p.evaluate(()=>{const l=View3D.presentationLens;View3D.setPresentationLens(null);const u=View3D.shot({download:false}).dataUrl;View3D.setPresentationLens(l);return u;});
    assert.ok(con===sin,'la captura se hace sin la lente');assert.ok(await p.evaluate(()=>!!View3D.presentationLens),'la lente vuelve tras la captura');
  }
  await shot(p,`${tag}-5-mas.png`);
  assert.ok(mas.inside,'«Más» dentro de la ventana');assert.ok(mas.focus,'el foco entra en «Más»');
  assert.equal(mas.items[0],'#'+T.adjust);assert.match(mas.items[1],T.light);assert.match(mas.items[2],T.shadows);
  const after=mas.items.slice(mas.items.indexOf(mas.items.find(x=>T.png.test(x))));
  assert.match(after[0],T.png);assert.equal(after[1],T.share);assert.equal(after[2],T.note);assert.ok(after.includes(T.zip),'ZIP de trabajo');assert.equal(after.at(-1),'@asistente','el Asistente se abre desde «Más»');
  assert.equal(await p.locator('#assistantFab:visible,[id^="assistantFab"]:visible').count(),0,'sin Asistente flotante sobre las barras');
  if(keyboard)await p.keyboard.press('Escape');else await pulsar(p,'#presentationMoreBtn',{touch});
  await p.waitForFunction(()=>document.getElementById('presentationCardBody').hidden);
  await sinLente(p);
  if(keyboard)assert.equal(await p.evaluate(()=>document.activeElement?.id),'presentationMoreBtn');
  // 6) Capas, bajo la cabecera; Escape o el mismo botón la cierran. Plano: se pliega y se despliega.
  await pulsar(p,'#presentationLayersBtn',{touch,keyboard});
  const capas=await p.evaluate(()=>{const l=document.getElementById('territoryLayers').getBoundingClientRect(),h=document.getElementById('presentationHeader').getBoundingClientRect();return {shown:l.height>0,below:l.top>=h.bottom-1};});
  assert.ok(capas.shown&&capas.below,'«Capas» se abre bajo la cabecera');
  const lc=await libre(p,'#territoryLayers');assert.ok(lc.cover<=.04,`«Capas» no tapa la vivienda (${JSON.stringify(lc)})`);await shot(p,`${tag}-6-capas.png`);
  if(keyboard)await p.keyboard.press('Escape');else await pulsar(p,'#presentationLayersBtn',{touch});
  assert.equal(await p.evaluate(()=>document.getElementById('territoryLayers').getBoundingClientRect().height),0);
  await sinLente(p);
  const plano0=await p.evaluate(()=>!document.getElementById('presentationMinimapPanel').hidden);
  await pulsar(p,'#presentationMinimapToggle',{touch,keyboard});assert.equal(await p.evaluate(()=>!document.getElementById('presentationMinimapPanel').hidden),!plano0);
  await pulsar(p,'#presentationMinimapToggle',{touch,keyboard});assert.equal(await p.evaluate(()=>!document.getElementById('presentationMinimapPanel').hidden),plano0);
  // 7) Vídeo → vista previa: la barra lo dice y su acción principal la detiene; vuelve la barra de exploración.
  await pulsar(p,'#presentationVideo',{touch,keyboard});await p.locator('#tourVideoDialog[open]').waitFor();
  const cine=p.locator('#tourVideoDialog input[name=tourVideoMode][value=cine]');
  if(!await cine.isEnabled()){t.diagnostic('OMITIDO sin H.264 (WebCodecs): vista previa no disponible');assert.deepEqual(errors,[]);return;}
  await cine.check();assert.equal(await p.locator('#tourVideoMaqueta').isDisabled(),false,'«De los dibujos a la maqueta» se puede elegir en una planta');
  assert.equal((await p.locator('#tourVideoWatch').innerText()).trim(),T.watch);
  const naturales=await vistaPreviaDetenida(p,T,{touch,keyboard,min,shot:()=>shot(p,`${tag}-7-vista-previa.png`)});
  t.diagnostic(`vista previa detenida por ${keyboard?'Esc':touch?'toque':'botón'} tras ${naturales} final(es) natural(es) comprobado(s)`);
  if(RETRASO)assert.ok(naturales>=1,'con VISTA_PREVIA_RETRASO_MS el final natural se comprueba antes de detenerla');
  assert.equal(await p.locator('#tourVideoDialog[open]').count(),0,'detenerla devuelve la barra de exploración, sin diálogo encima');
  for(const s of ['#presentationPrev','#presentationStopPicker','#presentationNext','#presentationPrepareDelivery'])assert.equal(await visible(p,s,min),'ok');
  assert.deepEqual((await disposicion(p)).counters.length,1);
  // 8) Desde ahí, «Vídeo» abre la grabación.
  await pulsar(p,'#presentationVideo',{touch,keyboard});await p.locator('#tourVideoDialog[open]').waitFor();
  assert.ok(await p.locator('#tourVideoGo').isVisible(),'la acción de grabar está en el diálogo del vídeo');await shot(p,`${tag}-8-grabacion.png`);
  assert.doesNotMatch(await p.evaluate(()=>document.body.innerText),CJK);
  assert.deepEqual(errors,[]);
});

test('Grabación real: «Grabando vídeo…» con su avance en la barra y en «Vídeo»; cancelar devuelve la exploración',{timeout:300000},async t=>{
  const {ctx,p,errors}=await abrir(DEVICES.escritorio,'es');t.after(()=>ctx.close());
  await p.locator('#workArea-deliver').click();await p.locator('#professionalWorkspace').getByRole('button',{name:L.es.prep}).first().click();
  await p.locator('#presentationConfig').getByRole('button',{name:L.es.start,exact:true}).click();await quieto(p);
  await p.locator('#presentationVideo').click();await p.locator('#tourVideoDialog[open]').waitFor();
  const cine=p.locator('#tourVideoDialog input[name=tourVideoMode][value=cine]');
  if(!await cine.isEnabled()){t.diagnostic('OMITIDO sin H.264 (WebCodecs)');return;}
  await cine.check();await p.locator('#tourVideoGo').click();
  await p.waitForFunction(()=>document.getElementById('presentationOverlay').dataset.video==='recording'&&/Grabando vídeo… \d+ %/.test(document.getElementById('presentationPreviewText').textContent));
  const s=await p.evaluate(()=>({video:document.getElementById('presentationVideo').textContent,state:document.getElementById('presentationVideo').dataset.state,text:document.getElementById('presentationPreviewText').textContent}));
  if(shots)await p.screenshot({path:path.join(shots,'escritorio-es-9-grabando.png')});
  assert.equal(s.video,'Grabando vídeo…');assert.equal(s.state,'grabando');assert.match(s.text,/^Grabando vídeo… \d+ %$/);
  await p.locator('#tourVideoCancel').click();
  await p.waitForFunction(()=>!document.getElementById('presentationOverlay').dataset.video&&!FloorPlanPresentationFilm.busy);
  assert.equal((await p.locator('#presentationVideo').innerText()).trim(),'Vídeo');assert.deepEqual(errors,[]);
});

for(const [devId,lang] of [['escritorio','es'],['vertical','en']])
test(`Villa Linde (2 plantas): la lista agrupa por planta y Render abre la vista y la planta elegidas · ${devId} · ${lang}`,{timeout:300000},async t=>{
  const dev=DEVICES[devId],T=L[lang],touch=!!dev.touch;const {ctx,p,errors}=await abrir(dev,lang);t.after(()=>ctx.close());
  await p.locator('#workArea-deliver').click();await (await accion(p,'[data-route="villa-linde"]')).click();
  await p.waitForFunction(()=>FloorPlanApp.levelContext?.levels===2&&FloorPlanProfessionalUI.area==='deliver');
  await p.locator('#professionalWorkspace').getByRole('button',{name:T.prep}).first().click();
  await p.locator('#presentationConfig').getByRole('button',{name:T.start,exact:true}).click();await quieto(p);
  await pulsar(p,'#presentationStopPicker',{touch});await p.locator('#presentationStopMenu').waitFor();
  const g=await p.evaluate(()=>{const m=document.getElementById('presentationStopMenu');return {heads:[...m.querySelectorAll('.presentation-stops-level')].map(h=>h.textContent),
    rows:[...m.querySelectorAll('.presentation-stops button')].map(b=>({level:b.dataset.level,label:b.getAttribute('aria-label')})),scroll:m.scrollHeight>m.clientHeight,
    inside:(r=>r.top>=0&&r.bottom<=innerHeight+1)(m.getBoundingClientRect()),levels:FloorPlanPresentation.plan.levels.map(l=>l.levelId)};});
  if(shots)await p.screenshot({path:path.join(shots,`villa-linde-${devId}-${lang}-selector.png`)});
  assert.equal(g.heads.length,2,'un encabezado por planta');assert.ok(g.inside,'la lista cabe en la ventana (o se desplaza)');
  // La última vista de la planta superior: la lista se desplaza hasta ella; Render abre esa vista y esa planta.
  const upper=g.levels[1],i=g.rows.map(r=>r.level).lastIndexOf(upper);assert.ok(i>0);
  const b=p.locator('#presentationStopMenu .presentation-stops button').nth(i);await b.scrollIntoViewIfNeeded();if(touch)await b.tap();else await b.click();await quieto(p);
  assert.equal(await p.evaluate(()=>FloorPlanPresentation.current.levelId),upper);
  assert.match(await p.locator('#presentationLevel').innerText(),new RegExp(lang==='en'?'level 2 of 2':'planta 2 de 2'));
  if(devId==='vertical'){const pl=await p.evaluate(()=>{const e=document.querySelector('.presentation-picker-level');return {text:e.textContent,shown:e.getBoundingClientRect().height>0,name:FloorPlanPresentation.current.levelName};});
    assert.ok(pl.shown&&pl.text===pl.name,'en vertical, la planta se lee en el selector');}
  await pulsar(p,'#presentationPrepareDelivery',{touch});await p.locator('#renderFlowDialog[open]').waitFor();
  const r=await p.evaluate(()=>({sel:RubikRenderFlow.state.selected,cur:FloorPlanPresentation.current}));
  assert.equal(r.sel.stopId,r.cur.id);assert.equal(r.sel.levelId,upper,'Render abre la planta de la vista');
  if(shots)await p.screenshot({path:path.join(shots,`villa-linde-${devId}-${lang}-render.png`)});
  if(touch)await p.locator('#renderFlowClose').tap();else await p.keyboard.press('Escape');
  await p.waitForFunction(id=>!document.querySelector('#renderFlowDialog[open]')&&FloorPlanPresentation.current?.id===id,r.cur.id);
  assert.equal(await p.evaluate(()=>FloorPlanPresentation.current.levelId),upper,'al cerrar, la misma planta');
  assert.doesNotMatch(await p.evaluate(()=>document.body.innerText),CJK);assert.deepEqual(errors,[]);
});
