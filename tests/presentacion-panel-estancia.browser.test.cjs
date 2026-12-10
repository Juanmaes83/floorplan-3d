'use strict';
/* Panel de Presentación 3D · regresiones de los dos fallos que Codex reprodujo sobre 97954cea:
   1) «Capas» abierta desde una estancia tapaba la maqueta (9,93 % en 390×844, también al volver de Render con «Preparar esta
      vista»). Criterio: con el panel abierto y la transición terminada, «Capas», «Más» y la lista de vistas tapan como
      mucho el 4 % del rectángulo proyectado de la maqueta, en la vista general, en «Dormitorio principal» y al volver de
      Render; la maqueta conserva un tamaño útil y recupera su encuadre (sin lente) al cerrar el panel. «Capas» se oculta
      con su propio botón «Ocultar capas» y el foco vuelve a «Capas».
   2) El selector de vistas abierto durante la transición inicial se cerraba al terminarla (el foco saltaba a «Volver a
      editar»). Criterio: sigue abierto, con el foco dentro; se elige una estancia con el teclado o con el toque; y se
      cierra a propósito (Escape o el propio selector), con el foco de vuelta en el selector.
   Escritorio (teclado), móvil vertical y horizontal (toque) y un móvil pequeño (375×667), en ES y EN.
   PANEL_BASE=<url> repite el recorrido en una Preview publicada (p. ej. la de Vercel del SHA candidato). */
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('./ux07/kit.cjs'),three=require('./helpers/three-module.cjs');
const L={es:{start:'Iniciar presentación',prep:'Preparar presentación',hide:'Ocultar capas',overview:'Vista general'},
 en:{start:'Start presentation',prep:'Prepare presentation',hide:'Hide layers',overview:'Overview'}};
const DEVICES={escritorio:{viewport:{width:1440,height:900}},vertical:{viewport:{width:390,height:844},touch:true},
 horizontal:{viewport:{width:844,height:390},touch:true},pequeno:{viewport:{width:375,height:667},touch:true}};
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
async function abrir(dev,lang){
  const ctx=await env.browser.newContext({viewport:dev.viewport,isMobile:!!dev.touch,hasTouch:!!dev.touch});const p=await ctx.newPage();p.setDefaultTimeout(90000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('sin three local')))});}catch{await r.abort();}});
  await p.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
  await p.goto(process.env.PANEL_BASE||env.base);await p.locator('#welcomeExample').click();
  await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&window.RubikRenderFlow);
  await p.locator('#workArea-deliver').click();
  await p.locator('#professionalWorkspace').getByRole('button',{name:L[lang].prep}).first().click();
  return {ctx,p,errors};
}
const quieto=p=>p.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false');
const sinLente=p=>p.waitForFunction(()=>View3D.presentationLens===null);
async function pulsar(p,sel,{touch,keyboard}={}){const l=p.locator(sel).first();if(touch)await l.tap();else if(keyboard){await l.focus();await p.keyboard.press('Enter');}else await l.click();}
// Fracción del rectángulo proyectado de la maqueta (con la lente) que tapa el panel, tras la transición (220 ms) y la del panel.
const libre=(p,sel)=>p.evaluate(async sel=>{await new Promise(r=>setTimeout(r,500));await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})));
  // Y la imagen quieta: la lente, el rectángulo de la maqueta y el panel iguales durante tres fotogramas seguidos. La
  // transición de la lente (220 ms, a fotogramas) dura varios fotogramas en un runner lento: se mide con ella terminada.
  {const frame=()=>new Promise(r=>requestAnimationFrame(()=>r())),sample=()=>JSON.stringify([View3D.presentationLens,View3D.presentationModelRect,document.querySelector(sel).getBoundingClientRect()]);
   for(let last=sample(),same=0,t0=performance.now();same<3&&performance.now()-t0<15000;){await frame();const s=sample();same=s===last?same+1:0;last=s;}}
  const st=document.getElementById('stage').getBoundingClientRect(),m=View3D.presentationModelRect,pn=document.querySelector(sel).getBoundingClientRect();if(!m)return {error:'sin maqueta'};
  const x0=st.left+m[0]*st.width,x1=st.left+m[2]*st.width,y0=st.top+m[1]*st.height,y1=st.top+m[3]*st.height;
  const ow=Math.max(0,Math.min(x1,pn.right)-Math.max(x0,pn.left)),oh=Math.max(0,Math.min(y1,pn.bottom)-Math.max(y0,pn.top));
  return {cover:+(ow*oh/((x1-x0)*(y1-y0))).toFixed(4),size:+Math.max((x1-x0)/st.width,(y1-y0)/st.height).toFixed(3),rect:[pn.left,pn.top,pn.right,pn.bottom].map(Math.round)};},sel);

const CASES1=[['vertical','es'],['vertical','en'],['horizontal','es'],['horizontal','en'],['escritorio','es'],['escritorio','en'],['pequeno','es']];
for(const [devId,lang] of CASES1)
test(`Fallo 1 · los paneles no tapan la maqueta desde una estancia · ${devId} · ${lang}`,{timeout:420000},async t=>{
  const dev=DEVICES[devId],T=L[lang],touch=!!dev.touch,keyboard=!touch,how={touch,keyboard};
  const {ctx,p,errors}=await abrir(dev,lang);t.after(()=>ctx.close());
  await p.locator('#presentationConfig').getByRole('button',{name:T.start,exact:true}).click();await quieto(p);await sinLente(p);
  const medidas=[];
  const medir=async donde=>{
    // «Capas»: se abre con «Capas» y se oculta con «Ocultar capas»; el foco vuelve a «Capas».
    await pulsar(p,'#presentationLayersBtn',how);
    const capas=await libre(p,'#territoryLayers');
    const ocultar=await p.locator('#presentationLayersClose:visible').count()?(await p.locator('#presentationLayersClose').innerText()).trim():null;
    await pulsar(p,ocultar?'#presentationLayersClose':'#presentationLayersBtn',how);
    const cerrada=await p.evaluate(()=>document.getElementById('territoryLayers').getBoundingClientRect().height===0),foco=await p.evaluate(()=>document.activeElement?.id);
    medidas.push({donde,panel:'Capas',...capas,ocultar,cerrada,foco});
    await sinLente(p);
    await pulsar(p,'#presentationMoreBtn',how);await p.locator('#presentationCardBody').waitFor();
    medidas.push({donde,panel:'Más',...await libre(p,'#presentationCardBody')});
    if(keyboard)await p.keyboard.press('Escape');else await pulsar(p,'#presentationMoreBtn',how);
    await p.waitForFunction(()=>document.getElementById('presentationCardBody').hidden);await sinLente(p);
    await pulsar(p,'#presentationStopPicker',how);await p.locator('#presentationStopMenu').waitFor();
    medidas.push({donde,panel:'Vistas',...await libre(p,'#presentationStopMenu')});
    if(keyboard)await p.keyboard.press('Escape');else await pulsar(p,'#presentationStopPicker',how);
    await p.waitForFunction(()=>document.getElementById('presentationStopMenu').hidden);await sinLente(p);
  };
  await medir('vista general');
  await pulsar(p,'#presentationStopPicker',how);await p.locator('#presentationStopMenu').waitFor();
  await pulsar(p,'#presentationStopMenu .presentation-stops button:last-child',how);
  await p.waitForFunction(()=>FloorPlanPresentation.current?.roomId==='rom_master');await quieto(p);await sinLente(p);
  await medir('dormitorio');
  // «Preparar esta vista» abre Render en la estancia; al volver, la misma estancia y el foco en la acción.
  await pulsar(p,'#presentationPrepareDelivery',how);await p.locator('#renderFlowDialog[open]').waitFor();
  const sel=await p.evaluate(()=>({stop:RubikRenderFlow.state.selected?.stopId,cur:FloorPlanPresentation.current.id}));
  assert.equal(sel.stop,'room:rom_master','Render abre el dormitorio');assert.equal(sel.cur,'room:rom_master');
  if(keyboard)await p.keyboard.press('Escape');else await pulsar(p,'#renderFlowClose',how);
  await p.waitForFunction(()=>!document.querySelector('#renderFlowDialog[open]'));await quieto(p);
  await p.waitForFunction(()=>FloorPlanPresentation.current?.roomId==='rom_master'&&document.activeElement?.id==='presentationPrepareDelivery');
  await sinLente(p);
  await medir('tras Render');
  t.diagnostic(JSON.stringify(medidas.map(m=>`${m.donde}/${m.panel}: ${(m.cover*100).toFixed(2)} % · ${m.size}`)));
  for(const m of medidas){assert.ok(!m.error,`${m.donde}/${m.panel}: ${m.error}`);
    assert.ok(m.cover<=.04,`${m.donde} · «${m.panel}» tapa el ${(m.cover*100).toFixed(2)} % de la maqueta (máx. 4 %) ${JSON.stringify(m)}`);
    assert.ok(m.size>=.2,`${m.donde} · «${m.panel}»: la maqueta conserva un tamaño útil (${m.size})`);}
  // «Ocultar capas», dentro del panel: lo cierra de un toque o con el teclado, y el foco vuelve a «Capas».
  for(const m of medidas.filter(m=>m.panel==='Capas')){assert.equal(m.ocultar,T.hide,`${m.donde}: «${T.hide}» visible en el panel`);assert.ok(m.cerrada,`${m.donde}: «${T.hide}» cierra las capas`);
    if(keyboard)assert.equal(m.foco,'presentationLayersBtn',`${m.donde}: el foco vuelve a «Capas»`);}
  assert.deepEqual(errors,[]);
});

const CASES2=[['escritorio','es'],['escritorio','en'],['vertical','es'],['vertical','en'],['horizontal','en']];
for(const [devId,lang] of CASES2)
test(`Fallo 2 · el selector abierto durante la transición inicial sigue abierto · ${devId} · ${lang}`,{timeout:300000},async t=>{
  const dev=DEVICES[devId],T=L[lang],touch=!!dev.touch,keyboard=!touch,how={touch,keyboard};
  const {ctx,p,errors}=await abrir(dev,lang);t.after(()=>ctx.close());
  // Se abre el selector en cuanto se puede, con la cámara aún en movimiento (como lo haría quien no espera).
  await p.evaluate(()=>{window.__abierto=new Promise(res=>{const tick=()=>{const b=document.getElementById('presentationStopPicker'),o=document.getElementById('presentationOverlay');
    if(window.FloorPlanPresentation?.active&&o?.dataset.moving==='true'&&b?.getClientRects().length&&!b.disabled){b.focus();b.click();
      res({moving:o.dataset.moving,open:!document.getElementById('presentationStopMenu').hidden,focusIn:document.getElementById('presentationStopMenu').contains(document.activeElement)});}
    else requestAnimationFrame(tick);};requestAnimationFrame(tick);});});
  await p.locator('#presentationConfig').getByRole('button',{name:T.start,exact:true}).click();
  const al=await p.evaluate(()=>window.__abierto);
  assert.equal(al.moving,'true','se abre durante la transición inicial');assert.ok(al.open,'la lista se abre (sus vistas pueden no estar dibujadas aún)');
  await quieto(p);await p.waitForTimeout(1200);
  const tras=await p.evaluate(()=>({open:!document.getElementById('presentationStopMenu').hidden,expanded:document.getElementById('presentationStopPicker').getAttribute('aria-expanded'),
    focus:document.activeElement?.id||document.activeElement?.getAttribute('aria-current')||document.activeElement?.tagName,
    focusIn:document.getElementById('presentationStopMenu').contains(document.activeElement)}));
  assert.ok(tras.open,`el selector sigue abierto al terminar la transición (${JSON.stringify(tras)})`);
  assert.equal(tras.expanded,'true');assert.ok(tras.focusIn,`el foco está en la lista, en la vista activa (${JSON.stringify(tras)})`);
  // Elegir una estancia: teclado (↓ y Enter) o toque.
  if(keyboard){await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');}
  else await p.locator('#presentationStopMenu .presentation-stops button:last-child').tap();
  await p.waitForFunction(()=>document.getElementById('presentationStopMenu').hidden&&FloorPlanPresentation.current?.roomId==='rom_master');await quieto(p);
  if(keyboard)assert.equal(await p.evaluate(()=>document.activeElement?.id),'presentationStopPicker','al elegir, el foco vuelve al selector');
  // Cierre intencionado: se abre de nuevo y se cierra con Escape (teclado) o con el propio selector (toque).
  await pulsar(p,'#presentationStopPicker',how);await p.locator('#presentationStopMenu').waitFor();
  if(keyboard){assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('aria-current')),'step','el foco entra en la vista activa');await p.keyboard.press('Escape');}
  else await pulsar(p,'#presentationStopPicker',how);
  await p.waitForFunction(()=>document.getElementById('presentationStopMenu').hidden);
  assert.equal(await p.evaluate(()=>document.getElementById('presentationStopPicker').getAttribute('aria-expanded')),'false');
  if(keyboard)assert.equal(await p.evaluate(()=>document.activeElement?.id),'presentationStopPicker','al cerrar, el foco vuelve al selector');
  assert.equal(await p.evaluate(()=>FloorPlanPresentation.current?.roomId),'rom_master','la estancia elegida se mantiene');
  assert.deepEqual(errors,[]);
});
