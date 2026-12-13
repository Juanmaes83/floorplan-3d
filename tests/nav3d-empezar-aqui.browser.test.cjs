'use strict';
/* NAV-3D · «Empezar aquí» en la Vista aérea de la Visita 3D del cliente (Entregar → Revisar como cliente → Explorar la
   vivienda → Vista aérea → Empezar aquí). Chromium real, datos sintéticos (piso de ejemplo y edificio de dos plantas):
   - Dos puntos distintos de una misma estancia llevan a dos posiciones distintas del paseo (la pose efectiva = el punto).
   - Elegir no mueve la cámara; Cancelar (botón y Escape) quita el marcador y deja el encuadre; foco de vuelta al botón.
   - Muro, sin sitio para la cámara y fuera de las estancias: motivo visible y sin «Entrar aquí».
   - Arrastrar (ratón, un dedo) y pellizcar (dos dedos) mueven la vista aérea y no eligen.
   - Atrás cierra primero la selección; después vuelve a la portada y «Explorar la vivienda» retoma la pose (C-05).
   - Teléfono vertical y horizontal: botón y aviso dentro de la pantalla, joystick tras entrar; giro con la selección abierta.
   - Dos plantas (visor compartido, 3D del editor: la visita del cliente es de una planta, V07): el punto es de la planta
     visible y cambiar de planta invalida el anterior. El paseo ordinario del editor no cambia.
   ES y EN sin chino visible; sin errores ni peticiones externas. Capturas opcionales: NAV3D_START_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const K=require('./ux07/kit.cjs'),N=require('./nav3d/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
const shots=process.env.NAV3D_START_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const shot=async(p,name)=>{if(shots)await p.screenshot({path:path.join(shots,name+'.png')});};
const CJK=/[㐀-鿿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});

async function editor(opts){const ctx=await env.browser.newContext(opts);const page=await ctx.newPage();
 await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');
 return {ctx,page};}
async function visit(opts){const {ctx,page}=await editor(opts);
 await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));
 const b=await accion(page,'#delivery3dPreview');const [pop]=await Promise.all([ctx.waitForEvent('page'),b.click()]);const w=K.watch(pop,env.base);
 await pop.waitForSelector('#deliveryWalk',{timeout:60000});
 return {ctx,page,pop,w};}
const touch=opts=>!!opts.hasTouch;
const act=(loc,t)=>t?loc.tap():loc.click();
const aerial=p=>p.waitForFunction(()=>document.body.dataset.mode3d==='orbit'&&!View3D.navState.busy&&!View3D.lifecycleMetrics.animating,null,{timeout:30000});
const cam=p=>p.evaluate(()=>JSON.stringify(View3D.cameraState));
const lastUp=p=>p.evaluate(()=>View3D.startPickLog.filter(r=>r.phase==='up').at(-1));
const lastDown=p=>p.evaluate(()=>View3D.startPickLog.filter(r=>r.phase==='down').at(-1));
// Diagnóstico G7 (toque tras pellizco): cámara y primer impacto al tocar y al levantar; se guarda con NAV3D_START_SHOTS.
const diag=[];test.after(()=>{if(shots)fs.writeFileSync(path.join(shots,'g7-toque-tras-pellizco.json'),JSON.stringify(diag,null,1)+'\n');});
const st=p=>p.evaluate(()=>({state:RubikNav3DStart.state,spot:RubikNav3DStart.spot,marker:View3D.startMarker,msg:document.querySelector('#nav3dStartMsg')?.innerText||null,
 confirm:!!document.querySelector('#nav3dStartConfirm'),focus:document.activeElement?.id||null}));
// Puntos de pantalla clasificados por el propio visor (startSpotAt solo consulta: no mueve nada).
const grid=(p,step=24)=>p.evaluate(step=>{const r=document.querySelector('#view3d canvas').getBoundingClientRect(),o={};
 for(let x=r.left+12;x<r.right-12;x+=step)for(let y=r.top+12;y<r.bottom-12;y+=step){
  const e=document.elementFromPoint(x,y);if(e?.tagName!=='CANVAS')continue;   // solo donde el dedo llega al lienzo
  const s=View3D.startSpotAt(x,y),k=s.ok?'ok:'+s.roomId:s.reason;(o[k]=o[k]||[]).push([Math.round(x),Math.round(y)]);}return o;},step);
const far=pts=>{let best=[pts[0],pts[0]],d=0;for(const a of pts)for(const b of pts){const q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(q>d){d=q;best=[a,b];}}return best;};
async function toAerial(p,t){
 await act(p.locator('#deliveryWalk'),t);await p.locator('#walkStart').waitFor({state:'visible',timeout:60000});
 if(!t){await p.click('#walkStart');await p.waitForFunction(()=>!!document.pointerLockElement||document.getElementById('walkOverlay').style.display==='none',null,{timeout:10000}).catch(()=>{});
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.pointerLockElement);}
 await act(p.getByRole('button',{name:'Vista aérea',exact:true}).first(),t);await aerial(p);await p.locator('#nav3dStartHere').waitFor({state:'visible'});}
async function pickAt(p,[x,y],t){if(t)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);await p.waitForFunction(()=>RubikNav3DStart.state!=='picking',null,{timeout:5000}).catch(()=>{});return st(p);}
async function cdpTouch(p,frames,{hold=0,gap=0}={}){
 const c=await p.context().newCDPSession(p);
 try{
  for(const f of frames){
   if(f==='hold'){await p.waitForTimeout(hold);continue;}
   if(f==='gap'){await p.waitForTimeout(gap);continue;}
   const [type,pts]=f;
   const touchPoints=pts.map(([x,y,id],i)=>({x,y,id:id??i+1}));
   if(type==='tap'){
    // El reloj del dedo empieza al enviar touchStart. La confirmación de CDP puede llegar tarde con el render por CPU.
    await Promise.all([
     c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints}),
     delay(hold).then(()=>c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}))
    ]);
    continue;
   }
   await c.send('Input.dispatchTouchEvent',{type,touchPoints});
  }
 }finally{await c.detach();}
}
// Ningún control visible queda tapado por el aviso de «Empezar aquí» (ni la salida ni las barras del visor).
const coversNothing=p=>p.evaluate(()=>{const box=document.getElementById('nav3dStart').getBoundingClientRect();
 return [...document.querySelectorAll('button, select, input')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.closest('#nav3dStart')).filter(b=>{const r=b.getBoundingClientRect();
  return r.left<box.right&&box.left<r.right&&r.top<box.bottom&&box.top<r.bottom;}).map(b=>b.id||b.textContent.trim().slice(0,30));});
async function onScreen(p,sel){return p.locator(sel).evaluate(n=>{const r=n.getBoundingClientRect(),c=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
 return r.width>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&(c===n||n.contains(c));});}

test('Empezar aquí · escritorio: dos puntos de una estancia, marcador, cancelar, motivos, arrastre, Atrás y retorno C-05, ES/EN',{timeout:420000},async()=>{
 const opts={viewport:{width:1440,height:900}};const {ctx,pop,w}=await visit(opts);
 try{
  await toAerial(pop,false);await shot(pop,'escritorio-01-vista-aerea');
  assert.equal(await pop.locator('#nav3dStartHere').innerText(),'Empezar aquí');assert.ok(await onScreen(pop,'#nav3dStartHere'),'«Empezar aquí» visible y sin tapar');assert.deepEqual(await coversNothing(pop),[],'no tapa ningún control');
  assert.equal(await pop.locator('[data-mode="walk"]').filter({visible:true}).count()>0,true,'«Recorrer» sigue a mano');
  const g=await grid(pop);const living=g['ok:rom_living'];assert.ok(living?.length>=4,'hay suelo del salón visible: '+JSON.stringify(Object.keys(g)));
  const [A,B]=far(living);
  // Cancelar con el botón: el encuadre no cambia y el marcador desaparece.
  const c0=await cam(pop);await pop.click('#nav3dStartHere');await pop.waitForFunction(()=>document.activeElement?.id==='nav3dStartCancel');let s=await st(pop);assert.equal(s.state,'picking');
  s=await pickAt(pop,A,false);assert.equal(s.state,'candidate');assert.equal(s.marker?.ok,true);assert.equal(s.marker.visible,true);assert.equal(s.marker.pickable,false);
  assert.match(s.msg,/^Empezar en Salón$/);assert.equal(await cam(pop),c0,'elegir no mueve la cámara');await shot(pop,'escritorio-02-candidato-A');
  await pop.click('#nav3dStartCancel');await pop.waitForFunction(()=>document.activeElement?.id==='nav3dStartHere');s=await st(pop);assert.equal(s.state,'idle');assert.equal(s.marker,null);assert.equal(await cam(pop),c0,'cancelar deja el encuadre');
  // Escape también cancela.
  await pop.click('#nav3dStartHere');await pickAt(pop,B,false);await pop.keyboard.press('Escape');s=await st(pop);assert.equal(s.state,'idle');assert.equal(s.marker,null);assert.equal(await cam(pop),c0);
  // Motivos: muro, sin sitio para la cámara, fuera de las estancias. Ninguno ofrece «Entrar aquí».
  await pop.click('#nav3dStartHere');
  for(const [reason,re] of [['wall',/muro/],['no-space',/No hay sitio/],['outside',/fuera de las estancias/]]){
   if(!g[reason])continue;s=await pickAt(pop,g[reason][Math.floor(g[reason].length/2)],false);
   assert.equal(s.state,'invalid',reason);assert.equal(s.spot.reason,reason);assert.match(s.msg,re);assert.equal(s.confirm,false,'sin «Entrar aquí» en '+reason);
   if(reason==='wall')await shot(pop,'escritorio-03-muro');}
  assert.ok(g.wall&&g['no-space'],'la vista tiene muro y puntos sin sitio para probar: '+Object.keys(g));
  // Arrastre con el ratón: mueve la vista aérea y no elige.
  await pop.click('#nav3dStartCancel');await pop.click('#nav3dStartHere');
  await pop.mouse.move(A[0],A[1]);await pop.mouse.down();await pop.mouse.move(A[0]+60,A[1]+10,{steps:6});await pop.mouse.up();await pop.waitForTimeout(300);
  s=await st(pop);assert.equal(s.state,'picking','arrastrar no elige');assert.equal(s.marker,null);assert.notEqual(await cam(pop),c0,'el arrastre sí gira la vista aérea');
  // G7 · botón no principal: clic derecho y central sobre suelo válido no eligen (el derecho desplaza la vista aérea).
  const L=(await grid(pop))['ok:rom_living'],Lc=L[Math.floor(L.length/2)];
  for(const button of ['right','middle']){await pop.mouse.click(Lc[0],Lc[1],{button});await pop.waitForTimeout(250);
   s=await st(pop);assert.equal(s.state,'picking',button+' no elige');assert.equal(s.marker,null);
   assert.equal((await lastUp(pop)).decision,'button','registro: '+button+' descartado por botón');}
  // G7 · arrastre que vuelve al origen: supera el umbral y regresa; sigue siendo arrastre.
  await pop.mouse.move(Lc[0],Lc[1]);await pop.mouse.down();await pop.mouse.move(Lc[0]+40,Lc[1],{steps:5});await pop.mouse.move(Lc[0],Lc[1],{steps:5});await pop.mouse.up();await pop.waitForTimeout(250);
  s=await st(pop);assert.equal(s.state,'picking','un arrastre que vuelve al origen no elige');assert.equal(s.marker,null);
  let up=await lastUp(pop);assert.equal(up.decision,'drag');assert.ok(up.moved>=35,'registra el recorrido máximo '+up.moved);
  // Clic principal quieto: sí elige, y el punto es el primer impacto con la cámara del toque.
  const floorNow=(await grid(pop))['ok:rom_living'];
  assert.ok(floorNow?.length,'el Salón tiene suelo seleccionable tras el giro');
  const currentPoint=floorNow[Math.floor(floorNow.length/2)];
  s=await pickAt(pop,currentPoint,false);assert.equal(s.state,'candidate');up=await lastUp(pop);assert.equal(up.decision,'pick');
  const down=await lastDown(pop);assert.equal(down.hit.kind,'room');assert.ok(Math.abs(down.hit.x-s.spot.x)<=1&&Math.abs(down.hit.y-s.spot.y)<=1,'punto = primer impacto al tocar '+JSON.stringify([down.hit,s.spot]));
  await pop.click('#nav3dStartCancel');await pop.click('#nav3dStartHere');
  // Atrás con la selección abierta: la cierra y la visita sigue en Vista aérea.
  await pickAt(pop,(await grid(pop))['ok:rom_living'][0],false);await pop.evaluate(()=>history.back());await pop.waitForFunction(()=>RubikNav3DStart.state==='idle');
  assert.equal(await pop.evaluate(()=>FloorPlanDeliveryClient.mode),'walk');assert.equal(await pop.evaluate(()=>document.body.dataset.mode3d),'orbit');assert.equal((await st(pop)).marker,null);
  // Dos puntos de la misma estancia → dos posiciones distintas; la pose efectiva del paseo es el punto elegido.
  const poses=[];
  for(const which of [0,1]){
   if(which===1){await pop.keyboard.press('Escape');await pop.waitForFunction(()=>!document.pointerLockElement);await pop.getByRole('button',{name:'Vista aérea',exact:true}).first().click();await aerial(pop);}
   const pts=(await grid(pop))['ok:rom_living'],[P,Q]=far(pts),pt=which?Q:P;
   await pop.click('#nav3dStartHere');s=await pickAt(pop,pt,false);assert.equal(s.state,'candidate');const spot=s.spot;
   await pop.click('#nav3dStartConfirm');await pop.waitForFunction(()=>document.body.dataset.mode3d==='walk'&&View3D.walkPose());
   const q=await pop.evaluate(()=>View3D.walkPose());assert.ok(Math.abs(q.x-spot.x)<=1&&Math.abs(q.y-spot.y)<=1,'pose = punto elegido '+JSON.stringify([q,spot]));
   assert.equal(await pop.evaluate(()=>View3D.startMarker),null,'el marcador es temporal');poses.push(q);await shot(pop,`escritorio-04-dentro-${which?'B':'A'}`);}
  assert.ok(Math.hypot(poses[0].x-poses[1].x,poses[0].y-poses[1].y)>500,'dos puntos distintos → dos posiciones distintas '+JSON.stringify(poses));
  // Tras entrar: el paseo responde al teclado (mismo control que Empezar).
  const before=await pop.evaluate(()=>View3D.walkPose());await pop.keyboard.down('KeyW');await pop.waitForTimeout(500);await pop.keyboard.up('KeyW');
  const after=await pop.evaluate(()=>View3D.walkPose());assert.ok(Math.hypot(after.x-before.x,after.y-before.y)>50||!(await pop.evaluate(()=>!!document.pointerLockElement)),'camina tras entrar');
  // Una cámara, un minimapa, una salida.
  assert.equal(await pop.locator('#nav3dMap').count(),1);assert.equal(await pop.locator('canvas[data-engine]').count(),1);assert.equal(await pop.locator('#deliveryExit').filter({visible:true}).count(),1);
  // Atrás → portada; «Explorar la vivienda» retoma la misma pose (C-05).
  if(await pop.evaluate(()=>!!document.pointerLockElement)){await pop.keyboard.press('Escape');await pop.waitForFunction(()=>!document.pointerLockElement);}
  const leaving=await pop.evaluate(()=>View3D.walkPose());await pop.evaluate(()=>history.back());await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');
  assert.equal(await pop.evaluate(()=>RubikNav3DStart.state),'idle');
  await pop.click('#deliveryWalk');await pop.waitForFunction(()=>document.body.dataset.mode3d==='walk'&&View3D.walkPose());
  const back=await pop.evaluate(()=>View3D.walkPose());assert.ok(Math.hypot(back.x-leaving.x,back.y-leaving.y)<=2,'retoma la pose '+JSON.stringify([back,leaving]));
  // EN.
  await pop.evaluate(()=>{FloorPlanDeliveryClient.leave();});await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');
  await pop.evaluate(()=>setLang('en'));await pop.click('#deliveryWalk');await pop.locator('#walkStart').waitFor({state:'visible'});
  await pop.locator('[data-mode="orbit"]').filter({visible:true}).first().click();await aerial(pop);
  assert.equal(await pop.locator('#nav3dStartHere').innerText(),'Start here');await pop.click('#nav3dStartHere');
  assert.match(await pop.locator('#nav3dStartMsg').innerText(),/^Click the floor of the room/);
  const g2=await grid(pop);s=await pickAt(pop,g2.wall[0],false);assert.match(s.msg,/There is a wall there/);
  s=await pickAt(pop,g2['ok:rom_living'][0],false);assert.match(s.msg,/^Start in /);assert.equal(await pop.locator('#nav3dStartConfirm').innerText(),'Enter here');
  await shot(pop,'escritorio-05-en');
  assert.doesNotMatch(await pop.evaluate(()=>document.body.innerText),CJK);await pop.click('#nav3dStartCancel');
  assert.deepEqual(w.errors,[]);assert.deepEqual(w.external,[]);
 }finally{await ctx.close();}
});

for(const vp of [{width:390,height:844},{width:844,height:390}])
test(`Empezar aquí · móvil ${vp.width}×${vp.height}: toque elige, arrastre y pellizco no, giro de pantalla, entrar y joystick`,{timeout:360000},async()=>{
 const opts={viewport:vp,isMobile:true,hasTouch:true};const {ctx,pop,w}=await visit(opts);const tag=`movil-${vp.width}x${vp.height}`;
 try{
  await toAerial(pop,true);assert.ok(await onScreen(pop,'#nav3dStartHere'),'«Empezar aquí» entero en pantalla y sin tapar');assert.deepEqual(await coversNothing(pop),[],'no tapa ningún control');await shot(pop,tag+'-01-vista-aerea');
  const g=await grid(pop,20);const living=g['ok:rom_living'];assert.ok(living?.length>=2,'suelo del salón visible '+Object.keys(g));
  const c0=await cam(pop);await pop.locator('#nav3dStartHere').tap();assert.equal((await st(pop)).state,'picking');
  // Un dedo que arrastra: gira la vista, no elige.
  const [A,B]=far(living);
  await cdpTouch(pop,[['touchStart',[A]],['touchMove',[[A[0]+20,A[1]]]],['touchMove',[[A[0]+50,A[1]+5]]],['touchEnd',[]]]);await pop.waitForTimeout(300);
  let s=await st(pop);assert.equal(s.state,'picking','arrastrar no elige');assert.equal(s.marker,null);assert.notEqual(await cam(pop),c0,'el arrastre gira');
  // Dos dedos (pellizco) sin moverse apenas: tampoco elige.
  await cdpTouch(pop,[['touchStart',[[A[0],A[1],1]]],['touchStart',[[A[0],A[1],1],[B[0],B[1],2]]],['touchMove',[[A[0]-2,A[1],1],[B[0]+2,B[1],2]]],['touchEnd',[[B[0]+2,B[1],2]]],['touchEnd',[]]]);await pop.waitForTimeout(300);
  s=await st(pop);assert.equal(s.state,'picking','un gesto de dos dedos no elige');
  // G7 · un dedo que supera el umbral y vuelve al origen: arrastre, no toque.
  await cdpTouch(pop,[['touchStart',[A]],['touchMove',[[A[0]+30,A[1]]]],['touchMove',[[A[0]+30,A[1]+4]]],['touchMove',[A]],['touchEnd',[]]]);await pop.waitForTimeout(250);
  s=await st(pop);assert.equal(s.state,'picking','un arrastre del dedo que vuelve no elige');assert.equal((await lastUp(pop)).decision,'drag');
  // G7 · toque horizontal justo tras un pellizco, como un dedo real: el pellizco abre la vista; a los ~30 ms otro dedo toca y
  // se queda 150 ms. La inercia de la vista aérea (enableDamping) sigue moviendo la cámara entre tocar y levantar. El punto
  // elegido tiene que ser el primer impacto con la cámara DEL TOQUE (lo que había bajo el dedo), no el del levantar.
  const P=(await grid(pop,20))['ok:rom_living'],T=P[Math.floor(P.length/2)];
  // The browser can deliver both events of a real long press together after a slow frame.
  const finger=await pop.context().newCDPSession(pop);
  try{
   const end=Date.now()/1000;
   await finger.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:T[0],y:T[1],id:5}],timestamp:end-.85});
   await finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:end});
  }finally{await finger.detach()}
  assert.equal((await lastUp(pop)).decision,'long','850 ms de contacto aunque el navegador entregue ambos eventos juntos');
  assert.equal((await st(pop)).state,'picking');
  // Simulate the release of a short tap reaching the handler after a stalled frame.
  const delayed=await pop.context().newCDPSession(pop);
  try{
   const start=Date.now()/1000;
   await delayed.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:T[0],y:T[1],id:6}],timestamp:start});
   await delay(800);
   await delayed.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:start+.15});
  }finally{await delayed.detach()}
  assert.equal((await lastUp(pop)).decision,'pick','150 ms de contacto aunque la entrega se retrase 800 ms');
  await pop.locator('#nav3dStartCancel').tap();
  await pop.locator('#nav3dStartHere').tap();
  await cdpTouch(pop,[['touchStart',[[A[0],A[1],1]]],['touchStart',[[A[0],A[1],1],[B[0],B[1],2]]],['touchMove',[[A[0]-30,A[1]-8,1],[B[0]+30,B[1]+8,2]]],['touchMove',[[A[0]-70,A[1]-18,1],[B[0]+70,B[1]+18,2]]],
   ['touchEnd',[[B[0]+70,B[1]+18,2]]],['touchEnd',[]],'gap',['tap',[[T[0],T[1],3]]]],{gap:30,hold:150});
  await pop.waitForFunction(()=>RubikNav3DStart.state!=='picking',null,{timeout:5000}).catch(()=>{});
  s=await st(pop);const dn=await lastDown(pop),upT=await lastUp(pop),moved=Math.hypot(...dn.camera.position.map((v,i)=>v-upT.camera.position[i]));
  diag.push({vp:tag,cameraMovedMm:Math.round(moved*1000),down:dn,up:upT,spot:s.spot});
  assert.equal(upT.decision,'pick','el toque tras el pellizco cuenta como toque (sin arrastre, un dedo)');
  if(dn.hit?.kind==='room'){assert.equal(s.state,'candidate');assert.ok(Math.abs(dn.hit.x-s.spot.x)<=1&&Math.abs(dn.hit.y-s.spot.y)<=1,'punto = primer impacto con la cámara del toque '+JSON.stringify([dn.hit,upT.hit,s.spot]));}
  else assert.notEqual(s.state,'candidate','si al tocar no había suelo, no se ofrece entrar');
  await pop.locator('#nav3dStartCancel').tap();await pop.locator('#nav3dStartHere').tap();
  // Toque deliberado sobre suelo válido.
  const pts=(await grid(pop,20))['ok:rom_living'];s=await pickAt(pop,pts[Math.floor(pts.length/2)],true);assert.equal(s.state,'candidate');assert.equal(s.marker.visible,true);
  assert.ok(await onScreen(pop,'#nav3dStartConfirm'),'«Entrar aquí» dentro de la pantalla');assert.deepEqual(await coversNothing(pop),[],'el aviso no tapa ningún control');assert.ok(await onScreen(pop,'#nav3dStartCancel'));await shot(pop,tag+'-02-candidato');
  assert.equal(await pop.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'sin desplazamiento horizontal');
  // Giro de pantalla con la selección abierta: el punto y sus acciones siguen ahí.
  const spot=s.spot;await pop.setViewportSize({width:vp.height,height:vp.width});await pop.waitForTimeout(600);
  s=await st(pop);assert.equal(s.state,'candidate');assert.deepEqual(s.spot,spot);assert.ok(await onScreen(pop,'#nav3dStartConfirm'),'tras girar, «Entrar aquí» en pantalla');await shot(pop,tag+'-03-girado');
  await pop.setViewportSize(vp);await pop.waitForTimeout(600);
  await pop.locator('#nav3dStartConfirm').tap();await pop.waitForFunction(()=>View3D.walkPose()&&document.getElementById('joy')?.style.display==='block',null,{timeout:20000});
  const q=await pop.evaluate(()=>View3D.walkPose());assert.ok(Math.abs(q.x-spot.x)<=1&&Math.abs(q.y-spot.y)<=1,'pose = punto elegido');await shot(pop,tag+'-04-dentro');
  // Joystick tras entrar (C-05).
  const j=await pop.locator('#joy').boundingBox(),cx=j.x+j.width/2,cy=j.y+j.height/2;
  await cdpTouch(pop,[['touchStart',[[cx,cy]]],['touchMove',[[cx,cy-j.height*.2]]],['touchMove',[[cx,cy-j.height*.4]]],'hold',['touchEnd',[]]],{hold:900});
  const q2=await pop.evaluate(()=>View3D.walkPose());assert.ok(Math.hypot(q2.x-q.x,q2.y-q.y)>40,'el joystick mueve tras entrar '+JSON.stringify([q,q2]));
  assert.equal(await pop.locator('#nav3dStart').isVisible(),false,'en el paseo el botón no estorba');
  assert.doesNotMatch(await pop.evaluate(()=>document.body.innerText),CJK);assert.deepEqual(w.errors,[]);assert.deepEqual(w.external,[]);
 }finally{await ctx.close();}
});

test('Empezar aquí · dos plantas (visor compartido, editor): el punto es de la planta visible y cambiar de planta lo invalida; paseo del editor intacto',{timeout:300000},async()=>{
 const {ctx,page}=await editor({viewport:{width:1440,height:900}});const w=K.watch(page,env.base);
 try{
  await N.importBuilding(page);await N.open3D(page);await page.waitForFunction(()=>View3D.navState.mode==='orbit'&&!View3D.navState.busy);await page.waitForTimeout(500);
  assert.equal(await page.locator('#nav3dStart').count(),0,'la acción es de la visita del cliente: el editor no la muestra');
  const L0=await page.evaluate(()=>FloorPlanBuildingUI.context.levelId);
  // La planta se mira desde arriba, como haría la persona para ver su suelo (con muros completos de lado no se ve).
  await page.locator('#vTop').click();await page.waitForFunction(()=>!View3D.navState.busy&&!View3D.lifecycleMetrics.animating,null,{timeout:30000});await page.waitForTimeout(600);
  const ids=async()=>page.evaluate(()=>FloorPlanApp.project.rooms.map(r=>r.id));
  const g0=await grid(page,30),rooms0=await ids();const ok0=Object.keys(g0).filter(k=>k.startsWith('ok:'));
  assert.ok(ok0.length,'suelo válido en la planta visible '+Object.keys(g0));
  for(const k of ok0)assert.ok(rooms0.includes(k.slice(3)),'cada punto válido es de una estancia de la planta visible '+k);
  const p0=g0[ok0[0]][0],spot0=await page.evaluate(([x,y])=>View3D.startSpotAt(x,y),p0);assert.equal(spot0.ok,true);
  await shot(page,'edificio-01-planta-'+L0);
  const other=(await page.evaluate(()=>RubikNav3D.groups)).find(g=>!g.active).levelId;
  await page.evaluate(id=>FloorPlanBuildingUI.selectLevel(id),other);await page.waitForFunction(id=>FloorPlanBuildingUI.context.levelId===id&&!View3D.navState.busy,other,{timeout:30000});await page.waitForTimeout(800);await page.locator('#vTop').click();await page.waitForFunction(()=>!View3D.navState.busy&&!View3D.lifecycleMetrics.animating,null,{timeout:30000});await page.waitForTimeout(600);
  // El punto elegido en la otra planta ya no vale para entrar aquí.
  const stale=await page.evaluate(s=>View3D.walkFrom(s),spot0);assert.equal(stale.ok,false,'un punto de la planta anterior no entra '+JSON.stringify(stale));
  assert.equal(await page.evaluate(()=>View3D.navState.mode),'orbit','y no cambia de modo');
  const g1=await grid(page,30),rooms1=await ids();const ok1=Object.keys(g1).filter(k=>k.startsWith('ok:'));await shot(page,'edificio-02-planta-'+other);assert.ok(ok1.length,'suelo válido en la nueva planta '+JSON.stringify(Object.fromEntries(Object.entries(g1).map(([k,v])=>[k,v.length]))));
  for(const k of ok1)assert.ok(rooms1.includes(k.slice(3))&&!rooms0.includes(k.slice(3)),'los puntos válidos son de la planta visible ahora '+k);
  const spot1=await page.evaluate(([x,y])=>View3D.startSpotAt(x,y),g1[ok1[0]][0]);
  const r=await page.evaluate(s=>View3D.walkFrom(s),spot1);assert.equal(r.ok,true);const q=await page.evaluate(()=>View3D.walkPose());
  assert.ok(Math.abs(q.x-spot1.x)<=1&&Math.abs(q.y-spot1.y)<=1,'entra en el punto de la planta visible');
  // Paseo ordinario del editor: «Recorrer» sigue colocando la cámara en la entrada habitual.
  await page.evaluate(()=>document.querySelector('[data-mode="orbit"]').click());await page.waitForFunction(()=>View3D.navState.mode==='orbit'&&!View3D.navState.busy);
  await page.evaluate(()=>document.querySelector('[data-mode="walk"]').click());await page.waitForFunction(()=>View3D.walking());
  const ordinary=await page.evaluate(()=>View3D.walkPose());assert.ok(ordinary&&Math.hypot(ordinary.x-q.x,ordinary.y-q.y)>1,'«Recorrer» no hereda el punto elegido');
  assert.deepEqual(w.errors,[]);assert.deepEqual(w.external,[]);
 }finally{await ctx.close();}
});
