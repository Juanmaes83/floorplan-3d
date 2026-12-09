'use strict';
/* Render IA · salida clara cuando el servidor rechaza el código (relevo móvil, 08/12/2026).
   Codex reprodujo «401 token» antes del proveedor y el usuario no sabía qué código era ni qué hacer. Aquí, con
   /api/render SIMULADO (nunca el proveedor real, sin gasto):
   - el campo se llama «Código de Render IA» y dice que no es el código de publicación de enlaces;
   - un 401 deja el error JUNTO al campo (no al pie), con el código escrito seleccionado, aria-invalid y dos salidas:
     «Probar otro código» y «Conservar la captura sin Render IA»;
   - la captura (misma imagen), la vista, el estilo y los acabados elegidos se conservan; el código guardado se olvida;
   - con otro código (éxito simulado) llega la imagen IA con el mismo estilo; «Conservar la captura» vuelve a Render con
     la captura intacta y el foco en «Abrir Imagen con IA».
   - Escritorio 1440×900 (ratón y teclado) y móvil 390×844 (toque), sin desbordes ni texto chino.
   Capturas opcionales: RENDER_IA_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const K=require('./ux07/kit.cjs'),three=require('./helpers/three-module.cjs');
const shots=process.env.RENDER_IA_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const sha=s=>crypto.createHash('sha256').update(String(s)).digest('hex');
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
const press=async(p,sel,touch)=>{const l=p.locator(sel).first();if(touch)await l.tap();else await l.click();};

for(const dev of [{id:'escritorio',viewport:{width:1440,height:900}},{id:'movil',viewport:{width:390,height:844},touch:true}])
test(`Render IA rechaza el código: error junto al campo, otro código o conservar la captura · ${dev.id}`,{timeout:400000},async t=>{
  const ctx=await env.browser.newContext({viewport:dev.viewport,isMobile:!!dev.touch,hasTouch:!!dev.touch});t.after(()=>ctx.close());
  const p=await ctx.newPage();p.setDefaultTimeout(120000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const sent=[];let reply={status:401,body:{error:'token'}};
  await p.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('sin three local')))});}catch{await r.abort();}});
  await p.route('**/api/render',r=>{sent.push({code:r.request().headers()['x-rubik-render-token'],body:JSON.parse(r.request().postData()||'{}')});return r.fulfill({status:reply.status,contentType:'application/json',body:JSON.stringify(reply.body)});});
  await p.goto(env.base);await p.locator('#welcomeExample').click();await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&window.RubikRenderFlow&&window.FloorPlanAIRender);
  await p.evaluate(()=>localStorage.removeItem('rubik-render-token'));
  // Presentación → Preparar entrega (Render) → Imagen con IA, estilo Cálido.
  await p.locator('#workArea-deliver').click();await p.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).first().click();
  await p.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
  await p.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false');
  await press(p,'#presentationPrepareDelivery',dev.touch);
  await p.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:300000});
  await press(p,'#renderFlow-output-ai',dev.touch);await press(p,'#renderFlow-style-warm',dev.touch);
  // La IA parte de la captura limpia de la vista: «Capturar la vista primero» y luego «Abrir Imagen con IA».
  if(await p.locator('#renderFlowCapture').count()){await press(p,'#renderFlowCapture',dev.touch);await p.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:300000});}
  await p.locator('#renderFlowAIOpen').waitFor();await press(p,'#renderFlowAIOpen',dev.touch);const ai=p.locator('#aiRenderDialog');await ai.waitFor();
  const captura=sha(await ai.locator('figure.is-real img').getAttribute('src'));
  // Qué código es.
  assert.equal((await ai.locator('label:has(#aiRenderToken)>span').first().innerText()).trim(),'Código de Render IA');
  assert.match(await ai.locator('#aiRenderTokenHint').innerText(),/\(RUBIK_RENDER_TOKEN\)\. No es el código de publicación de enlaces\./);
  // Elección del profesional antes de enviar: Cálido + acabados.
  assert.equal(await ai.locator('#aiRenderStyle').inputValue(),'warm');
  await ai.locator('#aiRenderFloor').selectOption('microcement');await ai.locator('#aiRenderWalls').selectOption('sage');
  await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('codigo-de-publicacion');
  if(shots)await p.screenshot({path:path.join(shots,`${dev.id}-1-antes.png`)});
  await press(p,'#aiRenderGo',dev.touch);
  // 401: error junto al campo, con el código seleccionado y dos salidas.
  await ai.locator('#aiRenderTokenError').waitFor();
  assert.equal(sent.length,1);assert.equal(sent[0].code,'codigo-de-publicacion');assert.equal(sent[0].body.style,'warm');
  const e=await p.evaluate(()=>{const f=document.getElementById('aiRenderToken'),err=document.getElementById('aiRenderTokenError'),a=f.getBoundingClientRect(),b=err.getBoundingClientRect(),st=document.getElementById('aiRenderStatus');
    return {text:err.innerText,role:err.getAttribute('role'),invalid:f.getAttribute('aria-invalid'),desc:f.getAttribute('aria-describedby'),focus:document.activeElement===f,value:f.value,
      selected:f.selectionStart===0&&f.selectionEnd===f.value.length,gap:b.top-a.bottom,afterField:f.closest('label').nextElementSibling===err,status:st.textContent,
      style:document.getElementById('aiRenderStyle').value,floor:document.getElementById('aiRenderFloor').value,walls:document.getElementById('aiRenderWalls').value,
      stored:localStorage.getItem('rubik-render-token'),inside:b.left>=0&&b.right<=innerWidth+1,hscroll:document.documentElement.scrollWidth>innerWidth+1};});
  if(shots)await p.screenshot({path:path.join(shots,`${dev.id}-2-codigo-rechazado.png`)});
  assert.match(e.text,/Este código no abre Render IA\. Es el código de Render IA del servidor \(RUBIK_RENDER_TOKEN\), distinto del código de publicación de enlaces\./);
  assert.match(e.text,/Probar otro código[\s\S]*Conservar la captura sin Render IA/);
  assert.equal(e.role,'alert');assert.equal(e.invalid,'true');assert.match(e.desc,/aiRenderTokenError/);
  assert.ok(e.afterField&&e.gap>=-2&&e.gap<60,`el error va junto al campo (separación ${Math.round(e.gap)} px)`);
  assert.equal(e.focus,true,'el foco vuelve al campo');assert.equal(e.value,'codigo-de-publicacion');assert.equal(e.selected,true,'el código escrito queda seleccionado para sustituirlo');
  assert.equal(e.status,'','el error no se repite al pie');
  assert.deepEqual([e.style,e.floor,e.walls],['warm','microcement','sage'],'se conservan estilo y acabados');
  assert.equal(e.stored,null,'el código rechazado no se guarda');assert.ok(e.inside);assert.equal(e.hscroll,false);
  assert.equal(sha(await ai.locator('figure.is-real img').getAttribute('src')),captura,'la captura es la misma');
  assert.equal(await ai.locator('#aiRenderAgree').isChecked(),true);
  // «Probar otro código»: foco al campo; se escribe el bueno y llega la imagen IA (éxito simulado) con lo elegido.
  await press(p,'#aiRenderTokenRetry',dev.touch);assert.equal(await p.evaluate(()=>document.activeElement?.id),'aiRenderToken');
  reply={status:200,body:{image:PNG,model:'simulado',style:'warm',floor:'microcement',walls:'sage',generatedAt:'2026-12-08T12:00:00Z'}};
  await ai.locator('#aiRenderToken').fill('render-ia-123');await press(p,'#aiRenderGo',dev.touch);
  await ai.locator('figure.is-ai img').waitFor();
  assert.equal(sent.length,2);assert.equal(sent[1].code,'render-ia-123');assert.deepEqual([sent[1].body.style,sent[1].body.floor,sent[1].body.walls],['warm','microcement','sage']);
  assert.equal(await ai.locator('#aiRenderTokenError').count(),0);assert.equal(await ai.locator('#aiRenderToken').getAttribute('aria-invalid'),null);
  assert.equal(sha(await ai.locator('figure.is-real img').getAttribute('src')),captura);
  assert.match(await ai.locator('#aiRenderStatus').innerText(),/Render IA listo/);
  if(shots)await p.screenshot({path:path.join(shots,`${dev.id}-3-exito-simulado.png`)});
  // Otra vista sin código válido: «Conservar la captura sin Render IA» vuelve a Render con la captura y el foco.
  await p.evaluate(()=>localStorage.setItem('rubik-render-token','caducado'));reply={status:401,body:{error:'token'}};
  await ai.locator('#aiRenderStyle').selectOption('natural');await press(p,'#aiRenderGo',dev.touch);await ai.locator('#aiRenderTokenError').waitFor();
  assert.equal(await ai.locator('#aiRenderStyle').inputValue(),'natural');
  await press(p,'#aiRenderKeepCapture',dev.touch);
  await p.waitForFunction(()=>!document.querySelector('#aiRenderDialog').open&&document.querySelector('#renderFlowDialog[open]'));
  await p.waitForFunction(()=>document.activeElement?.id==='renderFlowAIOpen');
  assert.equal(await p.locator('#renderFlowCompare figure.is-real').count(),1,'la captura sigue en Render');
  assert.doesNotMatch(await p.evaluate(()=>document.body.innerText),CJK);assert.deepEqual(errors,[]);
});
