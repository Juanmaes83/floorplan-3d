'use strict';
/* C-05 · Visita 3D del cliente en el teléfono (Entregar → «Revisar como cliente» → Explorar la vivienda), con dedo real
   (eventos táctiles del navegador por CDP):
   - Superficie: una sola salida visible («Salir de la visita»), ni «Salir del recorrido», ni Asistente, ni controles del
     editor, un solo plano que no tapa el joystick ni la salida; vertical y horizontal sin desplazamiento horizontal.
   - Joystick: poco recorrido = paso corto y lento sin girar; a un lado = gira sin desplazarse; soltar, cancelar y pausar
     (pérdida de foco con el dedo puesto) paran. La ayuda del joystick se ve entera.
   - Cruzar una puerta solo con el joystick (alineado delante de ella).
   - Atrás: cierra primero la capa abierta; después vuelve a la portada sin perder la revisión, y «Explorar la vivienda»
     retoma la visita en el mismo punto.
   Capturas opcionales: C05_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
const shots=process.env.C05_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[㐀-鿿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
async function visit(viewport,{enterNow=true}={}){
 const ctx=await env.browser.newContext({viewport,isMobile:true,hasTouch:true});const page=await ctx.newPage();
 await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');
 await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));
 const b=await accion(page,'#delivery3dPreview');const [pop]=await Promise.all([ctx.waitForEvent('page'),b.click()]);const w=K.watch(pop,env.base);
 await pop.waitForSelector('#deliveryWalk',{timeout:60000});
 if(enterNow)await enter(pop);
 return {ctx,page,pop,w};}
// «Explorar la vivienda» → tarjeta de entrada → «Empezar» (toque) → joystick.
async function enter(pop){
 await pop.locator('#deliveryWalk').tap();await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});
 // La tarjeta de entrada nombra la única salida de la visita, no la del recorrido del editor.
 const card=await pop.locator('#walkOverlay').innerText();assert.doesNotMatch(card,/Salir del recorrido/);assert.match(card,/Salir de la visita/);
 await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>window.View3D?.walkPose?.()&&document.getElementById('joy')?.style.display==='block',null,{timeout:60000});}
const pose=p=>p.evaluate(()=>View3D.walkPose());
const yaw=q=>Math.atan2(q.dy,q.dx);
const dYaw=(a,b)=>{let d=yaw(b)-yaw(a);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
// Mantiene el dedo en el joystick desplazado (fx,fy) × radio útil durante ms; termina con touchEnd o touchCancel.
// end=null deja el dedo puesto y devuelve la sesión CDP: endTouch(sesión) lo levanta después (el toque vive en esa sesión).
async function endTouch(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
async function stick(p,fx,fy,ms,end='touchEnd'){
 const cdp=await p.context().newCDPSession(p),j=await p.locator('#joy').boundingBox(),k=await p.locator('#joy i').boundingBox();
 const R=Math.max(1,(j.width-k.width)/2),cx=j.x+j.width/2,cy=j.y+j.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:7}]});
 for(let i=1;i<=4;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+fx*R*i/4,y:cy+fy*R*i/4,id:7}]});
 await p.waitForTimeout(ms);
 if(!end)return cdp;await cdp.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]});await cdp.detach();}
async function surface(p){return p.evaluate(()=>{const vis=s=>[...document.querySelectorAll(s)].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
 const box=s=>{const n=vis(s)[0];if(!n)return null;const r=n.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom};};
 const ov=(a,b)=>!!a&&!!b&&a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b;const map=box('#deliveryMap, #nav3dMap'),joy=box('#joy'),exit=box('#deliveryExit'),hint=box('#hint3d');
 return {exits:vis('#deliveryExit').length,walkExit:vis('#walkExit').length,assistant:vis('#assistantFab, #assistantOpen, rubik-assistant-access').length,
  editor:vis('#mobileDock, #modes3d, #nav3d, #tgLib, #tgPanel, .perla-r1, .perla-r2').length,maps:vis('#deliveryMap, #nav3dMap').length,
  mapOverJoy:ov(map,joy),mapOverExit:ov(map,exit),hint:!!hint,hintCovered:ov(hint,map)||ov(hint,joy)||ov(hint,exit),hintInside:!!hint&&hint.l>=0&&hint.r<=innerWidth&&hint.b<=innerHeight,exitOnScreen:!!exit&&exit.t>=0&&exit.r<=innerWidth+1,hscroll:document.documentElement.scrollWidth-innerWidth>1,
  cjk:/[㐀-鿿]/.test(document.body.innerText)};});}

for(const vp of [{width:390,height:844},{width:844,height:390}])
test(`C-05 · móvil ${vp.width}×${vp.height}: superficie inmersiva, joystick preciso (avance corto, giro, parar al soltar y al cancelar)`,{timeout:300000},async()=>{
 const {ctx,pop,w}=await visit(vp);const tag=`${vp.width}x${vp.height}`;
 try{
  const start=await pose(pop);
  const target=await pop.evaluate(()=>{
   const geometry=View3D.renderedGeometry,pose=View3D.walkPose();
   return RubikNav3D.groups.flatMap(g=>g.rooms).find(({roomId,levelId})=>
    RubikNav3DWaypoint.planFrom({project:FloorPlanApp.project,geometry,pose,target:{roomId,levelId},
     activeLevelId:levelId,planner:FloorPlanPresentationRoute}).state==='ready')?.key;
  });
  assert.ok(target,'hay una estancia alcanzable a pie en la vivienda');
  await pop.locator('#nav3dWayPick').tap();
  const chooser=pop.locator('#nav3dDest');
  assert.doesNotMatch(await chooser.innerText(),CJK,'el selector no muestra texto en chino');
  assert.ok(await chooser.evaluate(d=>[...d.querySelectorAll('.nav3d-dest-entry button')].every(b=>{
   const card=d.getBoundingClientRect(),r=b.getBoundingClientRect();
   return r.height>=44&&r.left>=card.left&&r.right<=card.right&&b.scrollWidth<=b.clientWidth+1;
  })),'las dos acciones de entrada caben y se pueden pulsar');
  assert.ok(await chooser.locator('#nav3dDestClose').evaluate(b=>{
   const r=b.getBoundingClientRect();
   return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }),'la barra de la visita no tapa Cerrar');
  if(shots)await pop.screenshot({path:path.join(shots,`nav3d-${tag}-destinos.png`)});
  await chooser.locator(`[data-key="${target}"] [data-act="mark"]`).tap();
  await pop.waitForFunction(()=>RubikNav3D.waypoint.state==='ready'&&View3D.waypointMarker?.visible);
  assert.deepEqual(await pose(pop),start,'marcar un destino conserva el encuadre');
  assert.ok((await pop.locator('#nav3dWayStatus').innerText()).includes(' m '),'la guía muestra distancia');
  if(await pop.locator('#nav3dMapPanel').isHidden())await pop.locator('#nav3dMapToggle').tap();
  assert.ok((await pop.locator('#nav3dRoute').getAttribute('points')).trim().split(' ').length>=2,'la ruta se dibuja en el único plano');
  const s=await surface(pop);
  assert.deepEqual({exits:s.exits,walkExit:s.walkExit,assistant:s.assistant,editor:s.editor,maps:s.maps},{exits:1,walkExit:0,assistant:0,editor:0,maps:1},'una salida, un plano, nada del editor ni el Asistente');
  assert.equal(s.mapOverJoy,false,'el plano no tapa el joystick');assert.equal(s.mapOverExit,false,'ni la salida');assert.ok(s.exitOnScreen,'la salida se ve entera');
  assert.ok(s.hint&&!s.hintCovered&&s.hintInside,'la ayuda del joystick se ve entera, sin quedar bajo el plano, el joystick ni la salida');
  assert.equal(s.hscroll,false,'sin desplazamiento horizontal');assert.equal(s.cjk,false,'sin texto en chino');
  if(shots)await pop.screenshot({path:path.join(shots,`c05-${tag}-1-visita.png`)});
  // Avance corto: 40 % del recorrido durante 1,2 s → paso lento y corto, sin girar.
  let a=await pose(pop);await stick(pop,0,-.4,1200);await pop.waitForTimeout(150);let b=await pose(pop);
  const short=Math.hypot(b.x-a.x,b.y-a.y);
  assert.ok(short>15&&short<400,`avance corto y lento: ${Math.round(short)} mm en 1,2 s`);assert.ok(Math.abs(dYaw(a,b))<.02,'sin girar al avanzar');
  // Giro: a la derecha al tope durante 1 s → gira sin desplazarse.
  a=await pose(pop);await stick(pop,1,0,1000);await pop.waitForTimeout(150);b=await pose(pop);
  assert.ok(Math.hypot(b.x-a.x,b.y-a.y)<10,`gira sin desplazarse: ${Math.round(Math.hypot(b.x-a.x,b.y-a.y))} mm`);
  assert.ok(Math.abs(dYaw(a,b))>.6,`gira de forma apreciable: ${(dYaw(a,b)*180/Math.PI).toFixed(0)}°`);
  // Soltar para: tras touchEnd la pose no cambia.
  await stick(pop,0,-1,500);a=await pose(pop);await pop.waitForTimeout(700);b=await pose(pop);
  assert.deepEqual(b,a,'soltar el dedo detiene el movimiento');
  // Cancelar el gesto para.
  await stick(pop,0,-1,500,'touchCancel');a=await pose(pop);await pop.waitForTimeout(700);b=await pose(pop);
  assert.deepEqual(b,a,'cancelar el gesto detiene el movimiento');
  // Pausar (la ventana pierde el foco o pasa a segundo plano) con el dedo aún en el joystick también para.
  const held=await stick(pop,0,-1,400,null);await pop.evaluate(()=>dispatchEvent(new Event('blur')));a=await pose(pop);await pop.waitForTimeout(700);b=await pose(pop);
  await endTouch(held);assert.deepEqual(b,a,'pausar detiene el movimiento aunque el dedo siga en el joystick');
  if(shots)await pop.screenshot({path:path.join(shots,`c05-${tag}-2-tras-moverse.png`)});
  await pop.locator('#deliveryExit').tap();
  await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate'&&RubikNav3D.waypoint.state==='none');
  assert.equal(await pop.evaluate(()=>View3D.waypointMarker),null,'salir limpia el marcador');
  await enter(pop);
  assert.equal(await pop.evaluate(()=>RubikNav3D.waypoint.state),'none','no reaparece el destino al volver');
  assert.deepEqual(w.errors.filter(e=>!/module script.*MIME type/.test(e)),[]);
 }finally{await ctx.close();}
});

test('C-05 · móvil 390×844: cruzar una puerta solo con el joystick',{timeout:300000},async()=>{
 const {ctx,pop}=await visit({width:390,height:844});
 try{
  // Una puerta abatible entre dos estancias: se coloca a la persona a 0,6 m delante, mirando a la puerta.
  const plan=await pop.evaluate(()=>{const inside=(q,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
   const roomAt=q=>geometry.rooms.find(r=>inside(q,r.poly))?.id||null;
   for(const d of geometry.doors){const m=[d.h[0]+d.c[0]*d.len/2,d.h[1]+d.c[1]*d.len/2],o=d.o;
    for(const s of [1,-1]){const a=[m[0]+o[0]*600*s,m[1]+o[1]*600*s],b=[m[0]-o[0]*900*s,m[1]-o[1]*900*s],from=roomAt(a),to=roomAt(b);
     if(from&&to&&from!==to&&View3D.setWalkPose({x:a[0],y:a[1],dx:-o[0]*s,dy:-o[1]*s}))return {from,to};}}
   return null;});
  assert.ok(plan,'hay una puerta entre dos estancias para cruzar');
  const roomNow=()=>pop.evaluate(()=>{const p=View3D.walkPose(),inside=(q,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};return geometry.rooms.find(r=>inside([p.x,p.y],r.poly))?.id||null;});
  assert.equal(await roomNow(),plan.from);
  if(shots)await pop.screenshot({path:path.join(shots,'c05-390x844-3-ante-la-puerta.png')});
  let crossed=false;for(let i=0;i<8&&!crossed;i++){await stick(pop,0,-.75,900);crossed=(await roomNow())===plan.to;}
  assert.ok(crossed,`cruza la puerta de ${plan.from} a ${plan.to}`);
  if(shots)await pop.screenshot({path:path.join(shots,'c05-390x844-4-puerta-cruzada.png')});
 }finally{await ctx.close();}
});

test('C-05 · móvil 390×844: Atrás cierra primero la capa abierta, luego vuelve a la portada y la visita se retoma en el mismo punto',{timeout:300000},async()=>{
 const {ctx,pop}=await visit({width:390,height:844});
 try{
  // La revisión de la entrega está en snapshot.source.revision (no hay snapshot.revision): un valor real, no vacío.
  const rev0=await pop.evaluate(()=>FloorPlanDeliveryClient.snapshot.source.revision);assert.ok(typeof rev0==='string'&&rev0.length>0,`revisión real: ${rev0}`);
  await stick(pop,0,-1,700);await stick(pop,.8,0,500);const here=await pose(pop);
  // Una capa abierta (diálogo modal) se cierra con la petición de cierre del navegador (Atrás en Android ≡ Escape) sin
  // salir de la visita ni perder la posición.
  await pop.evaluate(()=>{const d=document.createElement('dialog');d.id='c05Layer';d.textContent='capa';document.body.append(d);d.showModal();});
  await pop.keyboard.press('Escape');await pop.waitForFunction(()=>!document.getElementById('c05Layer').open);
  assert.equal(await pop.evaluate(()=>FloorPlanDeliveryClient.mode),'walk','sigue en la visita');assert.deepEqual(await pose(pop),here,'sin moverse');
  // El selector de destino también consume el primer Atrás, conserva la cámara y devuelve el foco.
  await pop.locator('#nav3dWayPick').tap();
  await pop.locator('#nav3dDest').waitFor({state:'visible'});
  await pop.goBack();
  await pop.waitForFunction(()=>document.querySelector('#nav3dDest').hidden&&FloorPlanDeliveryClient.mode==='walk');
  assert.equal(await pop.evaluate(()=>document.activeElement.id),'nav3dWayPick');
  assert.deepEqual(await pose(pop),here,'cerrar los destinos no mueve la cámara');
  // Sin capas, Atrás vuelve a la portada; la revisión no cambia.
  await pop.goBack();await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate'&&!document.getElementById('deliveryGate').hidden);
  assert.equal(await pop.evaluate(()=>FloorPlanDeliveryClient.snapshot.source.revision),rev0,'misma revisión');
  assert.equal(await pop.evaluate(()=>!!(document.fullscreenElement||document.webkitFullscreenElement)),false,'fuera de pantalla completa en la portada');
  if(shots)await pop.screenshot({path:path.join(shots,'c05-390x844-5-atras-portada.png')});
  // «Explorar la vivienda» retoma la visita en el mismo punto y con la misma orientación.
  await enter(pop);
  const back=await pose(pop);assert.ok(Math.hypot(back.x-here.x,back.y-here.y)<5&&Math.abs(dYaw(here,back))<.01,`retoma donde se dejó: ${JSON.stringify(here)} → ${JSON.stringify(back)}`);
  // «Salir de la visita» también vuelve a la portada.
  await pop.locator('#deliveryExit').tap();await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');
  assert.doesNotMatch(await pop.evaluate(()=>document.body.innerText),CJK);
 }finally{await ctx.close();}
});

// ── G7 de C-05: transiciones, encuadre completo e identidad de la entrega ─────────────────────────────────────────────
// Dedo real (CDP) en un punto: sin esperar a que el botón esté «quieto», como un usuario que toca en cuanto lo ve.
async function tapAt(p,{x,y}){const cdp=await p.context().newCDPSession(p);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:5}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
const center=async(p,sel)=>{const b=await p.locator(sel).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};};
// Mirar hacia arriba o abajo deslizando el dedo sobre la escena (un punto libre del lienzo, fuera del plano y el joystick).
async function swipeLook(p,dy){
 const at=await p.evaluate(()=>{for(const fy of [.3,.4,.5,.25])for(const fx of [.5,.35,.65]){const x=innerWidth*fx,y=innerHeight*fy,e=document.elementFromPoint(x,y);if(e?.tagName==='CANVAS'&&e.closest('#stage'))return {x,y};}return null;});
 assert.ok(at,'hay un punto libre del lienzo para mirar');
 const cdp=await p.context().newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:at.x,y:at.y,id:6}]});
 for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:at.x,y:at.y+dy*i/6,id:6}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
// Encuadre real de la cámara: posición, cuaternión e inclinación de la mirada (del cuaternión, no de lo que diga walkPose).
const camera=p=>p.evaluate(()=>{const c=View3D.cameraState,[x,y,z,w]=c.quaternion,fy=-2*(y*z-w*x);return {position:c.position,quaternion:c.quaternion,pitch:Math.asin(Math.max(-1,Math.min(1,fy))),posePitch:View3D.walkPose()?.pitch};});
// Una sola vista activa según el estado: en la portada nada de la visita; dentro, una cámara en paseo, una barra, una salida
// y un plano, sin la portada.
async function view(p){return p.evaluate(()=>{const vis=s=>[...document.querySelectorAll(s)].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden').length;
 return {mode:FloorPlanDeliveryClient.mode,gate:vis('#deliveryGate'),bar:vis('#deliveryBar'),exit:vis('#deliveryExit'),maps:vis('#deliveryMap, #nav3dMap'),
  start:vis('#walkStart'),joy:vis('#joy'),walking:View3D.walking()};});}
const GATE={mode:'gate',gate:1,bar:0,exit:0,maps:0,start:0,joy:0,walking:false};
async function inWalk(p,msg){const v=await view(p);
 assert.deepEqual({mode:v.mode,gate:v.gate,bar:v.bar,exit:v.exit,maps:v.maps,walking:v.walking},{mode:'walk',gate:0,bar:1,exit:1,maps:1,walking:true},msg);return v;}

// Carga lenta controlada: la vista 3D empieza a prepararse (el editor queda «cambiando de vista») pero no termina hasta que
// la prueba la suelta. Es la ventana real en la que el cliente puede pulsar Atrás o volver a entrar.
async function holdEnter(pop){
 await pop.evaluate(()=>{const V=window.View3D,orig=V.enter;window.__held=[];
  V.enter=function(...a){return new Promise((res,rej)=>{__held.push(()=>orig.apply(V,a).then(res,rej));});};});
 return {release:()=>pop.evaluate(()=>{while(__held.length)__held.shift()();}),
  settle:async()=>{await pop.waitForFunction(()=>__held.length===0&&!View3D.lifecycleMetrics.animating&&!document.body.classList.contains('busy'),null,{timeout:60000});await pop.waitForTimeout(1500);}};}

test('C-05 · G7 · móvil 390×844: Atrás durante la apertura deja la portada limpia aunque la apertura termine después',{timeout:300000},async()=>{
 const {ctx,pop}=await visit({width:390,height:844},{enterNow:false});
 try{
  const {release,settle}=await holdEnter(pop);
  await pop.locator('#deliveryWalk').tap();await pop.waitForFunction(()=>__held.length===1);
  await pop.goBack();await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');
  await release();await settle();
  assert.deepEqual(await view(pop),GATE,'la apertura cancelada no superpone visor, barra, salida ni plano a la portada');
 }finally{await ctx.close();}
});

test('C-05 · G7 · móvil 390×844: Atrás y nueva entrada mientras la anterior se resuelve: manda la última decisión',{timeout:300000},async()=>{
 const {ctx,pop}=await visit({width:390,height:844},{enterNow:false});
 try{
  const {release,settle}=await holdEnter(pop);
  await pop.locator('#deliveryWalk').tap();await pop.waitForFunction(()=>__held.length===1);
  await pop.goBack();await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');
  await pop.locator('#deliveryWalk').tap();
  await release();await settle();
  const v=await inWalk(pop,'la última decisión (entrar) gobierna: una cámara en paseo, una barra, una salida y un plano; sin portada');
  assert.equal(v.start,1,'«Empezar» a la vista');
  await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');
  await inWalk(pop,'tras «Empezar» sigue siendo una sola vista');
 }finally{await ctx.close();}
});

test('C-05 · G7 · móvil 390×844: reentrada inmediata con el dedo, tras Atrás en plena apertura y tras mirar hacia abajo',{timeout:300000},async()=>{
 const {ctx,pop}=await visit({width:390,height:844},{enterNow:false});
 try{
  const walkBtn=await center(pop,'#deliveryWalk');
  // Primera entrada (la vista 3D tarda en prepararse): toque → Atrás → toque inmediato. Sin pausas: el segundo toque
  // llega mientras la primera apertura aún se resuelve.
  await tapAt(pop,walkBtn);await pop.goBack();await tapAt(pop,walkBtn);
  await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});
  await inWalk(pop,'el primer toque tras Atrás abre la visita');
  await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');
  // Ya dentro: mirar hacia abajo, Atrás y tocar en cuanto vuelve la portada (la salida anterior aún está terminando).
  await swipeLook(pop,-110);await pop.waitForTimeout(200);
  const before=await camera(pop);assert.ok(Math.abs(before.pitch)>.3,`mira deliberadamente fuera del horizonte: ${before.pitch}`);
  await pop.goBack();await tapAt(pop,walkBtn);
  await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});
  await inWalk(pop,'la reentrada inmediata abre la visita al primer toque');
  await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');
  const after=await camera(pop);
  assert.ok(Math.hypot(...after.position.map((v,i)=>v-before.position[i]))<.005,'misma posición');
  const dot=Math.abs(after.quaternion.reduce((s,v,i)=>s+v*before.quaternion[i],0));
  assert.ok(dot>.99999,`misma orientación completa (rumbo e inclinación): |q·q0|=${dot}`);
  assert.ok(Math.abs(after.pitch-before.pitch)<1e-3,`misma inclinación: ${before.pitch} → ${after.pitch}`);
  assert.ok(Math.abs(after.posePitch-after.pitch)<1e-6,'walkPose informa la inclinación real');
 }finally{await ctx.close();}
});

test('C-05 · G7 · móvil 390×844: la pose se guarda con la identidad real de la entrega y no pasa a otra entrega',{timeout:300000},async()=>{
 const {ctx,page,pop}=await visit({width:390,height:844});
 try{
  const snapA=await pop.evaluate(()=>({identity:FloorPlanDeliveryClient.identity,deliveryId:FloorPlanDeliveryClient.snapshot.deliveryId,source:FloorPlanDeliveryClient.snapshot.source}));
  // La revisión entregada es la del proyecto del profesional: source.revision guarda su comienzo (80 caracteres como
  // mucho) y source.versionCode el código de la revisión completa.
  const editor=await page.evaluate(()=>{const r=FloorPlanGuide.revision(FloorPlanApp.project);return {rev:r,code:FloorPlanReviewNotes.versionCode(r)};});
  assert.ok(editor.rev&&snapA.source.revision.length>0&&editor.rev.startsWith(snapA.source.revision),'revisión real, la del proyecto del profesional');
  assert.equal(snapA.source.versionCode,editor.code,'código de la revisión completa');
  assert.equal(snapA.identity,`${snapA.deliveryId}|${snapA.source.kind}:${snapA.source.id}@${snapA.source.revision}#${editor.code}`);
  await stick(pop,0,-1,700);await swipeLook(pop,90);
  await pop.goBack();await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');
  const kept=await pop.evaluate(()=>FloorPlanDeliveryClient.resume);
  assert.equal(kept.identity,snapA.identity,'la pose queda ligada a esta entrega');assert.ok(Math.abs(kept.pose.pitch)>.2,'con su inclinación');
  // Otra entrega del mismo proyecto (otra instantánea, otro deliveryId): su visita empieza en la entrada de la vivienda,
  // no en la pose de la entrega anterior.
  const b=await accion(page,'#delivery3dPreview');const [popB]=await Promise.all([ctx.waitForEvent('page'),b.click()]);
  await popB.waitForSelector('#deliveryWalk',{timeout:60000});
  const idB=await popB.evaluate(()=>FloorPlanDeliveryClient.identity);assert.ok(idB&&idB!==snapA.identity,`otra identidad: ${idB}`);
  assert.equal(await popB.evaluate(()=>FloorPlanDeliveryClient.resume),null,'ninguna pose heredada');
  await enter(popB);
  const startB=await pose(popB);
  assert.ok(Math.hypot(startB.x-kept.pose.x,startB.y-kept.pose.y)>50,'no retoma la posición de otra entrega');
  assert.ok(Math.abs(startB.pitch)<1e-6,'empieza mirando al horizonte, como toda visita nueva');
  await popB.close();
 }finally{await ctx.close();}
});

// G7 (2.ª revisión de Codex): en Chromium sobre Windows el toque inmediato tras Atrás llegaba a #deliveryWalk como
// touchstart + touchend pero sin click, y la portada se quedaba. Aquí se fija esa condición de forma determinista: la prueba
// cancela el touchend (lo que impide al navegador sintetizar el click del toque) y el toque sigue siendo uno solo, real e
// inmediato. La visita tiene que abrirse igual, una sola vez, y retomar el mismo encuadre.
test('C-05 · G7 · móvil 390×844: un toque sin click sintetizado (como Chromium en Windows) abre la visita una vez y retoma el encuadre',{timeout:300000},async()=>{
 const {ctx,pop}=await visit({width:390,height:844},{enterNow:false});
 try{
  const walkBtn=await center(pop,'#deliveryWalk');
  await pop.evaluate(()=>{window.__clicks=0;window.__touchends=0;
   addEventListener('touchend',e=>{if(e.target.closest?.('#deliveryWalk')){__touchends++;e.preventDefault();}},{capture:true,passive:false});
   addEventListener('click',e=>{if(e.target.closest?.('#deliveryWalk'))__clicks++;},true);});
  const e0=await pop.evaluate(()=>FloorPlanDeliveryClient.entries);
  await tapAt(pop,walkBtn);
  await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});
  assert.equal(await pop.evaluate(()=>__clicks),0,'el navegador no sintetizó click: la condición observada en Windows');
  assert.equal(await pop.evaluate(()=>FloorPlanDeliveryClient.entries)-e0,1,'un toque, una entrada');
  await inWalk(pop,'el primer toque abre la visita');
  await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');
  // Mirar hacia abajo, Atrás y un único toque inmediato en cuanto vuelve la portada (sin pausas ni segundos toques).
  await swipeLook(pop,-110);await pop.waitForTimeout(200);const before=await camera(pop);
  assert.ok(Math.abs(before.pitch)>.3,`mira hacia abajo: ${before.pitch}`);
  const e1=await pop.evaluate(()=>FloorPlanDeliveryClient.entries),t1=await pop.evaluate(()=>__touchends);
  await pop.goBack();await tapAt(pop,walkBtn);
  await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});
  assert.equal(await pop.evaluate(()=>__touchends)-t1,1,'el toque llegó al botón');
  assert.equal(await pop.evaluate(()=>FloorPlanDeliveryClient.entries)-e1,1,'un toque, una entrada');
  await inWalk(pop,'la reentrada inmediata abre la visita al primer toque, con una salida y un plano');
  await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');
  const after=await camera(pop);
  assert.ok(Math.hypot(...after.position.map((v,i)=>v-before.position[i]))<.005,'misma posición');
  assert.ok(Math.abs(after.quaternion.reduce((s,v,i)=>s+v*before.quaternion[i],0))>.99999,'mismo rumbo e inclinación');
 }finally{await ctx.close();}
});

test('C-05 · G7 · móvil 390×844: «Explorar la vivienda» sigue funcionando con el teclado, una sola vez',{timeout:300000},async()=>{
 const {ctx,pop}=await visit({width:390,height:844},{enterNow:false});
 try{
  const e0=await pop.evaluate(()=>FloorPlanDeliveryClient.entries);
  await pop.locator('#deliveryWalk').focus();await pop.keyboard.press('Enter');
  await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});
  assert.equal(await pop.evaluate(()=>FloorPlanDeliveryClient.entries)-e0,1,'Enter, una entrada');
  await inWalk(pop,'Enter abre la visita');
 }finally{await ctx.close();}
});
