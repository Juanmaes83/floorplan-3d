'use strict';
/* NAV-3D Waypoint en el editor REAL (Chromium): destino en el único minimapa, ruta desde la posición actual, la persona
   camina (la prueba mueve la cámara del paseo como lo haría ella, K.standAt), desvío y recálculo con límite, llegada,
   cancelación, ruta imposible sin salto silencioso, «Ir directamente» como salto declarado, «Volver a la entrada» real,
   invalidación por puertas y por planta, multiplanta sin escaleras inventadas, lista accesible (Escape y foco) y teléfono.
   Datos SINTÉTICOS (piso de ejemplo y edificio de dos plantas). Al final: proyecto, historial y biblioteca intactos, sin
   errores ni peticiones externas. */
const test=require('node:test'),assert=require('node:assert/strict');
const K=require('./nav3d/kit.cjs');
let env;test.before(async()=>{env=await K.start();});test.after(async()=>{await env?.stop();});
const wp=page=>page.evaluate(()=>RubikNav3D.waypoint);
const pose=page=>page.evaluate(()=>View3D.walkPose());
const CJK=/[㐀-鿿豈-﫿]/;
const visibleMaps=page=>page.evaluate(()=>[...document.querySelectorAll('#nav3dMap,#deliveryMap,#presentationMinimap,.presentation-minimap')].filter(e=>e.offsetWidth||e.offsetHeight).map(e=>e.id));
async function walk(page){await page.locator('#nav3dMode-walk').click();await page.waitForFunction(()=>View3D.walking()&&!View3D.navState.busy&&!document.querySelector('#nav3dMap').hidden);}
const waitState=(page,s,ms=20000)=>page.waitForFunction(s=>[].concat(s).includes(RubikNav3D.waypoint.state),s,{timeout:ms});
// Destinos de la planta activa clasificados con el MISMO núcleo que usa la interfaz, desde la posición actual.
const classify=page=>page.evaluate(()=>{const W=RubikNav3DWaypoint,g=View3D.renderedGeometry,p=View3D.walkPose(),out={ready:[],unreachable:[],arrived:[]};
  for(const grp of RubikNav3D.groups)for(const r of grp.rooms){const x=W.planFrom({project:FloorPlanApp.project,geometry:g,pose:p,target:{roomId:r.roomId,levelId:r.levelId},activeLevelId:r.levelId,planner:FloorPlanPresentationRoute});out[x.state]?.push({...r,code:x.code,lengthMm:x.route?.lengthMm,path:x.route?.path});}return out;});

test('escritorio 1440×900: un minimapa, destino, caminar, desvío, llegada, cancelar, imposible, directo, entrada, puertas',{timeout:400000},async t=>{
  const {context,page,watch}=await K.editor(env,{viewport:{width:1440,height:900}});
  try{
    const before=await K.snapshot(page);await K.open3D(page);await walk(page);
    // UX-01/NAV-01: un solo plano en la visita, con «Ocultar plano» y las acciones del destino.
    assert.deepEqual(await visibleMaps(page),['nav3dMap']);
    assert.equal(await page.locator('#nav3dMapToggle').innerText(),'Ocultar plano');
    assert.equal(await page.locator('#nav3dWayPick').innerText(),'Elegir destino');assert.equal(await page.locator('#nav3dWayCancel').isVisible(),false,'sin destino no hay «Cancelar destino»');
    assert.equal((await wp(page)).state,'none');
    // NAV-12: lista accesible por planta, nombres traducidos, Escape cierra y devuelve el foco.
    await page.locator('#nav3dWayPick').click();assert.equal(await page.locator('#nav3dDest').isVisible(),true);assert.equal(await page.locator('#nav3dWayPick').getAttribute('aria-expanded'),'true');
    const names=await page.locator('#nav3dDest .nav3d-dest-name').allInnerTexts();assert.ok(names.length>=4,names.join('|'));for(const n of names)assert.doesNotMatch(n,CJK);
    assert.equal(await page.locator('#nav3dDest li').first().locator('[data-act=mark]').innerText(),'Marcar destino');
    assert.equal(await page.locator('#nav3dDest li').first().locator('[data-act=direct]').innerText(),'Ir directamente');
    assert.equal(await page.evaluate(()=>document.activeElement.closest('#nav3dDest')!==null),true,'el foco entra en la lista');
    await page.keyboard.press('Escape');assert.equal(await page.locator('#nav3dDest').isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'nav3dWayPick','Escape devuelve el foco');
    const canvases0=await page.evaluate(()=>document.querySelectorAll('canvas').length);
    const start=await pose(page),rooms=await classify(page);
    assert.ok(rooms.ready.length>=1,'hay destinos con camino a pie: '+JSON.stringify(Object.fromEntries(Object.entries(rooms).map(([k,v])=>[k,v.map(r=>r.label)]))));
    // NAV-02/03: marcar destino desde la lista → ruta desde donde estás; la cámara NO se mueve.
    const dest=rooms.ready.sort((a,b)=>b.lengthMm-a.lengthMm)[0];
    await page.locator('#nav3dWayPick').click();await page.locator(`#nav3dDest li[data-key="${dest.key}"] [data-act=mark]`).click();
    await waitState(page,'ready');let w=await wp(page);
    assert.equal(w.label,dest.label);assert.ok(w.route.points.length>=2&&w.route.lengthMm>500,JSON.stringify(w.route));
    assert.deepEqual(await pose(page),start,'marcar destino no teletransporta');
    assert.ok(Math.hypot(w.route.points[0].x-start.x,w.route.points[0].y-start.y)<=1200,'la ruta empieza junto a la persona');
    assert.match(w.text,new RegExp(`^${dest.label} · [\\d,]+ m · (sigue de frente|gira a la izquierda|gira a la derecha|date la vuelta)`));
    assert.ok(await page.locator('#nav3dRoute').getAttribute('points').then(p=>p.split(' ').length>=2),'ruta dibujada en el plano');
    assert.ok(+(await page.locator('#nav3dDestPin').getAttribute('r'))>0,'marcador de destino');
    // P1 auditoría: el mismo destino DENTRO del 3D (aro, columna y ruta en el suelo), sin renderizador nuevo ni selección.
    const mk=await page.evaluate(()=>View3D.waypointMarker),pinAt=await page.evaluate(()=>[+document.querySelector('#nav3dDestPin').getAttribute('cx'),+document.querySelector('#nav3dDestPin').getAttribute('cy')]);
    assert.equal(mk?.visible,true,'marcador 3D visible en el paseo');assert.ok(mk.pathPoints>1,'ruta en el suelo');assert.equal(mk.pickable,false);
    assert.ok(Math.abs(mk.x-pinAt[0])<2&&Math.abs(mk.y-pinAt[1])<2,'el 3D y el plano señalan el mismo punto (una sola autoridad)');
    assert.equal(await page.evaluate(()=>document.querySelectorAll('canvas').length),canvases0,'sin renderizador nuevo');
    assert.equal(await page.locator('#nav3dWayCancel').isVisible(),true);assert.equal(await page.locator('#nav3dWayPick').innerText(),'Cambiar destino');assert.equal(await page.locator('#nav3dEntrance').textContent(),'Ir a la entrada (salto de cámara)');assert.equal(await page.locator('#nav3dEntranceWalk').textContent(),'Caminar hasta la entrada');
    // PERF-01: quieto no se recalcula (nada por fotograma).
    const plans0=w.plans;await page.waitForTimeout(2500);assert.equal((await wp(page)).plans,plans0,'sin recálculo mientras no hay desvío');
    // NAV-05: la persona camina por la ruta → «navegando», el restante baja.
    const path=dest.path,mid=path[Math.floor(path.length*.5)],ahead=path[Math.min(path.length-1,Math.floor(path.length*.5)+5)];
    await K.standAt(page,[mid.x,mid.y],[ahead.x,ahead.y]);await waitState(page,'navigating');
    await page.waitForFunction(l=>RubikNav3D.waypoint.progress?.remainingMm<l,w.route.lengthMm,{timeout:20000});
    w=await wp(page);assert.equal(w.progress.deviated,false);assert.match(w.text,/sigue de frente|gira a la/);
    // NAV-06: se desvía (otra estancia) → recálculo con límite de frecuencia, desde la nueva posición.
    const other=rooms.ready.find(r=>r.key!==dest.key)||rooms.unreachable.find(r=>r.key!==dest.key);
    if(other){const plansBefore=(await wp(page)).plans;
      const spot=await page.evaluate(id=>{const r=View3D.renderedGeometry.rooms.find(r=>r.id===id),c=r.poly.reduce((a,p)=>[a[0]+p[0]/r.poly.length,a[1]+p[1]/r.poly.length],[0,0]);return c;},other.roomId);
      const route=(await wp(page)).route,far=route.points.every(p=>Math.hypot(p.x-spot[0],p.y-spot[1])>1000);
      if(far){await K.standAt(page,spot,[spot[0]+1000,spot[1]]);await page.waitForFunction(n=>RubikNav3D.waypoint.plans>n,plansBefore,{timeout:20000});
        w=await wp(page);assert.ok(['ready','navigating','unreachable','arrived'].includes(w.state),w.state);
        await page.waitForTimeout(1600);assert.ok((await wp(page)).plans-plansBefore<=3,'recálculo limitado: '+((await wp(page)).plans-plansBefore));t.diagnostic('desvío cubierto: '+other.label);}}
    // NAV-07: llega a la estancia → «Has llegado».
    const inside=await page.evaluate(id=>{const r=View3D.renderedGeometry.rooms.find(r=>r.id===id);return r.poly.reduce((a,p)=>[a[0]+p[0]/r.poly.length,a[1]+p[1]/r.poly.length],[0,0]);},dest.roomId);
    if(!['unreachable'].includes((await wp(page)).state)){await K.standAt(page,inside,[inside[0]+500,inside[1]]);await waitState(page,'arrived');
      assert.equal((await wp(page)).text,`Has llegado a ${dest.label}.`);}
    // NAV-04: cancelar.
    await page.locator('#nav3dWayCancel').click();await waitState(page,'cancelled');
    assert.equal(await page.locator('#nav3dWayStatus').innerText(),'Destino cancelado.');assert.equal(await page.locator('#nav3dWayCancel').isVisible(),false);
    assert.equal(await page.locator('#nav3dRoute').getAttribute('points'),'','sin ruta tras cancelar');
    assert.equal(await page.evaluate(()=>View3D.waypointMarker),null,'el marcador 3D se retira al cancelar');
    // NAV-13: «Volver a la entrada» (el piso de ejemplo tiene una puerta de entrada marcada).
    assert.equal(await page.evaluate(()=>View3D.hasEntrance),true);
    await page.locator('#nav3dWayPick').click();await page.locator('#nav3dEntrance').click();assert.match(await page.locator('#nav3dWayStatus').innerText(),/Has vuelto a la entrada \(salto de cámara\)/);assert.equal(await page.locator('#nav3dDest').isVisible(),false);
    const atEntrance=await pose(page);assert.equal((await page.evaluate(([x,y])=>View3D.walkBlockedAt(x,y),[atEntrance.x,atEntrance.y])).by,null,'punto libre');
    assert.ok(await page.evaluate(p=>View3D.renderedGeometry.doors.filter(d=>d.entry).some(d=>Math.hypot(d.rect.center[0]-p.x,d.rect.center[1]-p.y)<1500),atEntrance),'junto a la entrada real');
    // NAV-08: ruta imposible → mensaje, alternativas, la cámara no se mueve; «Ir directamente» sí, y lo dice.
    const fromEntrance=await classify(page);
    if(fromEntrance.unreachable.length){const bad=fromEntrance.unreachable[0],p0=await pose(page);
      await page.evaluate(k=>RubikNav3D.mark(k),bad.key);await waitState(page,'unreachable');
      assert.match(await page.locator('#nav3dWayStatus').innerText(),new RegExp(`No hay camino a pie hasta ${bad.label}.*No te hemos movido`));
      assert.deepEqual(await pose(page),p0,'sin teletransporte silencioso');
      assert.ok(await page.locator('#nav3dWayAlt [data-alt=direct]').isVisible());assert.equal(await page.locator('#nav3dWayAlt [data-alt=direct]').innerText(),'Ir directamente (salto de cámara)');
      await page.locator('#nav3dWayAlt [data-alt=direct]').click();await waitState(page,'arrived',30000);assert.notDeepEqual(await pose(page),p0,'salto declarado');t.diagnostic('ruta imposible cubierta: '+bad.label+' ('+bad.code+')');}
    else t.diagnostic('El piso de ejemplo no tiene destinos sin camino desde la entrada: la ruta imposible se cubre con el núcleo y el multiplanta.');
    // NAV-10: puertas → la firma cambia y la ruta se recalcula (no se reutiliza una ruta vieja).
    await page.locator('#nav3dWayPick').click();await page.locator('#nav3dEntrance').click();const again=(await classify(page)).ready[0];
    await page.evaluate(k=>RubikNav3D.mark(k),again.key);await waitState(page,['ready','arrived']);
    if((await wp(page)).state==='ready'){const n=(await wp(page)).plans;await page.evaluate(()=>View3D.setAllDoors(false));await page.waitForFunction(n=>RubikNav3D.waypoint.plans>n,n,{timeout:20000});
      w=await wp(page);if(w.route?.doorIds?.length)assert.match(w.text,/puerta cerrada en el camino/);await page.evaluate(()=>View3D.setAllDoors(true));}
    // Salir del paseo: el destino termina con la visita; nada queda abierto.
    await page.locator('#nav3dToggle').click();await page.locator('#nav3dMode-interior').click();await page.waitForFunction(()=>!View3D.walking()&&!View3D.navState.busy);
    await waitState(page,'none');assert.equal(await page.locator('#nav3dMap').isVisible(),false);assert.equal(await page.evaluate(()=>View3D.waypointMarker),null,'sin marcador fuera del paseo');assert.equal(await page.locator('#nav3dDest').isVisible(),false);
    assert.deepEqual(await K.snapshot(page),before,'la visita no cambia el proyecto, el historial ni la biblioteca');
    assert.deepEqual(watch.errors,[]);assert.deepEqual(watch.external,[]);
  }finally{await context.close();}
});

test('multiplanta: destino en otra planta sin escaleras inventadas; cambio de planta invalida el destino',{timeout:300000},async()=>{
  const {context,page,watch}=await K.editor(env,{viewport:{width:1280,height:720}});
  try{
    await K.importBuilding(page);await K.open3D(page);await walk(page);
    const groups=await page.evaluate(()=>RubikNav3D.groups),here=groups.find(g=>g.active),there=groups.find(g=>!g.active);
    await page.locator('#nav3dWayPick').click();assert.deepEqual(await page.locator('#nav3dDest h3').allTextContents(),groups.map(g=>g.name+(g.active?' · planta actual':'')));
    const p0=await pose(page);
    await page.locator(`#nav3dDest li[data-key="${there.rooms[0].key}"] [data-act=mark]`).click();await waitState(page,'unreachable');
    let w=await wp(page);assert.equal(w.code,'other_level');assert.deepEqual(w.alternatives,['direct','change_level']);
    assert.match(w.text,/otra planta y la visita no tiene escaleras ni conexiones verticales/);assert.deepEqual(await pose(page),p0,'sin salto');
    assert.deepEqual(await page.locator('#nav3dWayAlt .btn').allInnerTexts(),['Ir directamente (salto de cámara)','Cambiar de planta']);
    // Destino en esta planta y cambio de planta → invalidado.
    const ok=(await classify(page)).ready.find(r=>r.levelId===here.levelId)||here.rooms[0];
    await page.evaluate(k=>RubikNav3D.mark(k),ok.key);await waitState(page,['ready','arrived','unreachable']);
    if((await wp(page)).state!=='unreachable'){await page.locator('#nav3dToggle').click();await page.locator(`#nav3dLevel-${there.levelId}`).click();
      await waitState(page,'invalidated',30000);assert.match(await page.locator('#nav3dWayStatus').innerText(),/ya no es válido/);}
    assert.deepEqual(watch.errors,[]);assert.deepEqual(watch.external,[]);
  }finally{await context.close();}
});

for(const viewport of [{width:390,height:844},{width:360,height:800},{width:844,height:390}])
test(`teléfono ${viewport.width}x${viewport.height}: lista como hoja inferior, toques de 44 px, sin desbordes; guía visible con el plano oculto`,{timeout:300000},async()=>{
  const {context,page,watch}=await K.editor(env,{viewport,isMobile:true,hasTouch:true});
  try{
    await K.open3D(page);await page.locator('#nav3dToggle').tap();await page.locator('#nav3dMode-walk').tap();
    await page.waitForFunction(()=>View3D.walking()&&!View3D.navState.busy&&!document.querySelector('#nav3dMap').hidden);
    assert.deepEqual(await visibleMaps(page),['nav3dMap']);
    if(await page.locator('#nav3dMapPanel').isHidden())assert.ok(viewport.height<520,'solo en horizontal empieza plegado');
    // INTRODUCCIÓN: solo «Empezar el recorrido»; las acciones del destino llegan al empezar.
    if(await page.locator('#walkStart').isVisible()){await page.waitForFunction(()=>document.querySelector('#nav3dWay').hidden);
      await page.locator('#walkStart').tap();await page.locator('#joy').waitFor({state:'visible'});}
    await page.waitForFunction(()=>!document.querySelector('#nav3dWay').hidden);
    await page.locator('#nav3dWayPick').tap();const vp=page.viewportSize(),sheet=await K.box(page,'#nav3dDest');
    assert.ok(sheet.left>=0&&sheet.right<=vp.width&&sheet.top>=0&&sheet.bottom<=vp.height,'hoja dentro de la pantalla '+JSON.stringify(sheet));
    for(const b of await page.locator('#nav3dDest li .btn').all())if(await b.isVisible())assert.ok((await b.boundingBox()).height>=43,'toque de 44 px');
    assert.equal(await K.hScroll(page),false);
    const target=(await classify(page)).ready[0];if(!target)return;
    await page.locator(`#nav3dDest li[data-key="${target.key}"] [data-act=mark]`).tap();await waitState(page,['ready','arrived']);
    assert.equal(await page.locator('#nav3dDest').isVisible(),false,'la hoja se cierra al marcar');
    // Con el plano oculto la guía sigue a la vista.
    if(await page.locator('#nav3dMapPanel').isVisible())await page.locator('#nav3dMapToggle').tap();
    assert.equal(await page.locator('#nav3dMapToggle').innerText(),'Mostrar plano');assert.equal(await page.locator('#nav3dWayStatus').isVisible(),true);
    const mapBox=await K.box(page,'#nav3dMap');assert.ok(mapBox.right<=vp.width&&mapBox.bottom<=vp.height,'el plano cabe');
    // El joystick no queda tapado por el plano ni por la guía.
    if(await page.locator('#joy').isVisible())assert.equal(K.overlaps(await K.box(page,'#joy'),mapBox),false,'el plano no tapa el joystick');
    await page.screenshot({path:require('node:path').join(require('node:os').tmpdir(),`nav3d-waypoint-${viewport.width}x${viewport.height}.png`)});
    assert.deepEqual(watch.errors,[]);assert.deepEqual(watch.external,[]);
  }finally{await context.close();}
});

// ── Auditoría NAV-3D (P0): «Ir directamente» solo anuncia un salto CONFIRMADO ─────────────────────────────────────────
test('P0 «Ir directamente»: estancia inválida, cámara ocupada y posición no confirmada no se anuncian como éxito',{timeout:300000},async()=>{
  const {context,page,watch}=await K.editor(env,{viewport:{width:1440,height:900}});
  try{
    await K.open3D(page);await walk(page);const p0=await pose(page);
    const direct=key=>page.evaluate(k=>RubikNav3D.direct(k),key);
    const failed=async(reason,re)=>{const w=await wp(page);assert.deepEqual({ok:w.lastDirect.ok,reason:w.lastDirect.reason},{ok:false,reason},reason);
      const text=await page.locator('#nav3dWayStatus').innerText();assert.match(text,re,reason);assert.doesNotMatch(text,/Salto de cámara a/,'sin éxito anunciado');assert.deepEqual(await pose(page),p0,'la cámara no se movió');};
    await direct('::no-existe');await failed('no-room',/no te hemos movido/);
    const target=await page.evaluate(()=>{const p=View3D.walkPose();return RubikNav3D.groups[0].rooms.find(r=>{const g=View3D.renderedGeometry.rooms.find(x=>x.id===r.roomId);return g&&!RubikNav3DWaypoint.inside(g.poly,p.x,p.y)&&View3D.focusRoom&&true;});});
    await page.evaluate(()=>{window.__focus=View3D.focusRoom;View3D.focusRoom=()=>({ok:false,reason:'busy'});});
    await direct(target.key);await failed('busy',/La cámara está en movimiento: no te hemos movido/);
    // El 3D dice «hecho» pero la cámara no está en la estancia: no se da por hecho.
    await page.evaluate(()=>{View3D.focusRoom=()=>({ok:true,how:'walk'});});
    await direct(target.key);await failed('not-positioned',/no damos el salto por hecho/);
    await page.evaluate(()=>{View3D.focusRoom=window.__focus;});
    await direct(target.key);const w=await wp(page);assert.equal(w.lastDirect.ok,true);
    assert.equal(await page.locator('#nav3dWayStatus').innerText(),`Salto de cámara a ${target.label}: no es un recorrido.`);assert.notDeepEqual(await pose(page),p0);
    assert.deepEqual(watch.errors,[]);assert.deepEqual(watch.external,[]);
  }finally{await context.close();}
});

test('P0 «Ir directamente» a otra planta que no termina de cargar: se dice, no se anuncia',{timeout:300000},async()=>{
  const {context,page,watch}=await K.editor(env,{viewport:{width:1280,height:720}});
  try{
    await K.importBuilding(page);await K.open3D(page);await walk(page);const p0=await pose(page),level0=await page.evaluate(()=>FloorPlanBuildingUI.context.levelId);
    const there=(await page.evaluate(()=>RubikNav3D.groups)).find(g=>!g.active);
    await page.evaluate(()=>{FloorPlanBuildingUI.__select=FloorPlanBuildingUI.selectLevel;FloorPlanBuildingUI.selectLevel=()=>{};});
    await page.evaluate(k=>RubikNav3D.direct(k),there.rooms[0].key);
    const w=await wp(page);assert.deepEqual({ok:w.lastDirect.ok,reason:w.lastDirect.reason},{ok:false,reason:'level-not-ready'});
    assert.match(await page.locator('#nav3dWayStatus').innerText(),/La planta no terminó de cargarse: no te hemos movido/);
    assert.deepEqual(await pose(page),p0);assert.equal(await page.evaluate(()=>FloorPlanBuildingUI.context.levelId),level0);
    await page.evaluate(()=>{FloorPlanBuildingUI.selectLevel=FloorPlanBuildingUI.__select;});
    assert.deepEqual(watch.errors,[]);assert.deepEqual(watch.external,[]);
  }finally{await context.close();}
});

// ── Auditoría NAV-3D (P1): recorrido CONTINUO con los controles reales (W y ratón con el puntero capturado) ────────────
// Sin K.standAt: la persona gira con el ratón y camina con W siguiendo la ruta que le da la interfaz. Llega, se desvía,
// la ruta se recalcula, vuelve a llegar, camina hasta la entrada y sale; el proyecto queda intacto.
test('P1 recorrido continuo con teclado y ratón: llegada, desvío y recálculo, caminar hasta la entrada y salida',{timeout:600000},async t=>{
  const {context,page,watch}=await K.editor(env,{viewport:{width:1440,height:900}});
  try{
    const before=await K.snapshot(page);await K.open3D(page);await walk(page);
    await page.evaluate(()=>View3D.setAllDoors(true));
    const hold=async ms=>{await page.keyboard.down('KeyW');await page.waitForTimeout(ms);await page.keyboard.up('KeyW');await page.waitForTimeout(100);};
    const turn=async e=>{await page.evaluate(px=>{for(let k=0;k<4;k++)document.dispatchEvent(new MouseEvent('mousemove',{movementX:px/4,movementY:0}));},e/0.002);await page.waitForTimeout(150);};
    const heading=p=>Math.atan2(p.dy,p.dx),norm=e=>{while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI;return e;};
    const lock=async()=>{await page.locator('#walkStart').click();await page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:10000});};
    // Sigue la ruta VIGENTE del destino (la interfaz la recalcula si hace falta) hasta llegar.
    const follow=async(maxSteps=160)=>{let steps=0;for(;steps<maxSteps;steps++){const w=await wp(page);if(w.state==='arrived')return steps;
      const p=await pose(page),path=await page.evaluate(()=>{const r=RubikNav3D.waypoint.route;return r?r.points:null;});if(!path){await page.waitForTimeout(200);continue;}
      let best=0,bd=Infinity;path.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;best=i;}});
      let k=best;while(k<path.length-1&&Math.hypot(path[k].x-p.x,path[k].y-p.y)<500)k++;const aim=path[k];
      const e=norm(Math.atan2(aim.y-p.y,aim.x-p.x)-heading(p));if(Math.abs(e)>.12){await turn(e);continue;}
      await hold(Math.min(700,Math.hypot(aim.x-p.x,aim.y-p.y)*1.1));}
      return steps;};
    // Destino: el más largo con camino a pie desde aquí, elegido en la interfaz (pausado: en escritorio la tarjeta del paseo es la pausa).
    const dest=(await classify(page)).ready.sort((a,b)=>b.lengthMm-a.lengthMm)[0];
    await page.locator('#nav3dWayPick').click();await page.locator(`#nav3dDest li[data-key="${dest.key}"] [data-act=mark]`).click();await waitState(page,'ready');
    await lock();const p0=await pose(page);
    // Medio camino a pie, con controles reales.
    const half=(await wp(page)).route.lengthMm/2;for(let n=0;n<80&&(await wp(page)).progress?.remainingMm>half;n++){
      const p=await pose(page),path=(await wp(page)).route.points;let k=0,bd=Infinity;path.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;k=i;}});while(k<path.length-1&&Math.hypot(path[k].x-p.x,path[k].y-p.y)<500)k++;
      const e=norm(Math.atan2(path[k].y-p.y,path[k].x-p.x)-heading(p));if(Math.abs(e)>.12)await turn(e);else await hold(500);}
    assert.equal((await wp(page)).state,'navigating','caminando con W, el destino pasa a «navegando»');
    assert.ok(Math.hypot((await pose(page)).x-p0.x,(await pose(page)).y-p0.y)>800,'la persona se ha desplazado de verdad');
    // Desvío: se gira 100° y camina; la ruta se recalcula (con límite) desde la nueva posición.
    const plans0=(await wp(page)).plans,route0=JSON.stringify((await wp(page)).route.points);
    await turn(1.75);let deviated=false;for(let n=0;n<8&&!deviated;n++){await hold(600);const w=await wp(page);deviated=w.plans>plans0||w.progress?.deviated;}
    await page.waitForFunction(n=>RubikNav3D.waypoint.plans>n,plans0,{timeout:15000}).catch(()=>{});
    const w1=await wp(page);t.diagnostic(`desvío: ${w1.plans-plans0} recálculo(s), estado ${w1.state}`);
    if(w1.state!=='arrived'){assert.ok(w1.plans>plans0,'el desvío provoca un recálculo');assert.notEqual(JSON.stringify(w1.route?.points),route0,'ruta nueva desde la nueva posición');}
    // Vuelve a la ruta y llega.
    const steps=await follow();t.diagnostic(`llegada en ${steps} pasos de control`);
    await waitState(page,'arrived',20000);assert.equal((await wp(page)).text,`Has llegado a ${dest.label}.`);
    // Caminar hasta la entrada: pausa (Esc), se elige en la lista, se reanuda y se camina.
    await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.pointerLockElement);
    await page.locator('#nav3dWayPick').click();await page.locator('#nav3dEntranceWalk').click();await waitState(page,['ready','arrived']);
    const we=await wp(page);assert.ok(we.point,'destino: la entrada real');
    t.diagnostic(`entrada: ${we.state}${we.route?`, ${we.route.lengthMm} mm a pie`:''}`);
    if(we.state==='ready'){assert.equal((await page.evaluate(()=>View3D.waypointMarker))?.visible,true);await lock();await follow();await waitState(page,'arrived',20000);
      assert.equal((await wp(page)).text,'Has llegado a la entrada.');
      const pe=await pose(page);assert.ok(Math.hypot(pe.x-we.point[0],pe.y-we.point[1])<600,'junto a la entrada real');}
    // Salida: Esc y vista interior; nada queda del destino y el proyecto no ha cambiado.
    await page.keyboard.press('Escape');await page.locator('#nav3dToggle').click();await page.locator('#nav3dMode-interior').click();
    await page.waitForFunction(()=>!View3D.walking()&&!View3D.navState.busy);await waitState(page,'none');
    assert.equal(await page.evaluate(()=>View3D.waypointMarker),null);
    assert.deepEqual(await K.snapshot(page),before,'proyecto, historial y biblioteca intactos');
    assert.deepEqual(watch.errors,[]);assert.deepEqual(watch.external,[]);
  }finally{await context.close();}
});

// ── Auditoría 2 de NAV-3D ─────────────────────────────────────────────────────────────────────────────────────────────
// 1) Plano y 3D muestran SIEMPRE la ruta vigente, aunque una ruta nueva conserve longitud redondeada y número de puntos.
// 2) «Caminar hasta la entrada» sigue a la entrada real si su geometría cambia, y se invalida si deja de haber entrada.
// 3) El marcador de cada estancia cae en un punto accesible (dentro, con holgura, libre de colisión), también si es cóncava.
test('Auditoría 2 · sincronía 2D/3D con la misma longitud, entrada que cambia o desaparece y marcador accesible',{timeout:400000},async t=>{
  const {context,page,watch}=await K.editor(env,{viewport:{width:1440,height:900}});
  try{
    await K.open3D(page);await walk(page);
    // (1) Destino con ruta y, después, un planificador que devuelve la MISMA ruta desplazada 6 cm (misma longitud y puntos).
    const dest=(await classify(page)).ready.sort((a,b)=>b.lengthMm-a.lengthMm)[0];
    await page.evaluate(k=>RubikNav3D.mark(k),dest.key);await waitState(page,'ready');
    const before=await wp(page);
    await page.evaluate(()=>{const orig=FloorPlanPresentationRoute.plan;window.__plan=orig;FloorPlanPresentationRoute.plan=(...a)=>{const r=orig(...a);if(r.kind!=='interior')return r;
      const sh=p=>({...p,y:p.y+60});return {...r,points:r.points.map(sh),path:(r.path||[]).map(sh)};};});
    await page.evaluate(()=>View3D.setAllDoors(false));      // cambia la firma → se recalcula
    await page.waitForFunction(n=>RubikNav3D.waypoint.plans>n,before.plans,{timeout:20000});await page.waitForTimeout(400);
    const after=await wp(page);
    assert.equal(after.route.lengthMm,before.route.lengthMm,'misma longitud redondeada');assert.equal(after.route.points.length,before.route.points.length,'mismos puntos');
    assert.notDeepEqual(after.route.points,before.route.points,'pero otro trazado');
    const drawn=await page.locator('#nav3dRoute').getAttribute('points'),first=drawn.split(' ')[0].split(',').map(Number);
    const path0=await page.evaluate(()=>{const r=RubikNav3D.waypoint.route;return r&&r.points[0];});
    assert.ok(Math.abs(first[1]-path0.y)<2,`el plano dibuja la ruta vigente (y ${first[1]} frente a ${path0.y})`);
    const mk=await page.evaluate(()=>View3D.waypointMarker);assert.ok(Math.abs(mk.first.y-path0.y)<2,`el 3D dibuja la ruta vigente (y ${mk.first.y} frente a ${path0.y})`);
    await page.evaluate(()=>{FloorPlanPresentationRoute.plan=window.__plan;View3D.setAllDoors(true);});
    // (3) Marcador accesible: para cada destino con ruta, el punto del marcador está dentro, libre y coincide en plano y 3D.
    for(const r of (await classify(page)).ready.slice(0,4)){await page.evaluate(k=>RubikNav3D.mark(k),r.key);await waitState(page,['ready','arrived']);if((await wp(page)).state!=='ready')continue;
      const a=await page.evaluate(id=>{const m=View3D.waypointMarker,g=View3D.renderedGeometry.rooms.find(x=>x.id===id);return {m,inside:RubikNav3DWaypoint.inside(g.poly,m.x,m.y),edge:RubikNav3DWaypoint.edgeDistance(g.poly,m.x,m.y),blocked:View3D.walkBlockedAt(m.x,m.y).by,pin:[+document.querySelector('#nav3dDestPin').getAttribute('cx'),+document.querySelector('#nav3dDestPin').getAttribute('cy')]};},r.roomId);
      assert.ok(a.inside,`${r.label}: dentro`);assert.equal(a.blocked,null,`${r.label}: sin colisión`);assert.ok(a.edge>=200,`${r.label}: holgura ${a.edge}`);
      assert.ok(Math.abs(a.pin[0]-a.m.x)<2&&Math.abs(a.pin[1]-a.m.y)<2,`${r.label}: mismo punto en plano y 3D`);}
    // (2) Caminar hasta la entrada y desplazar la puerta de entrada REAL del proyecto.
    await page.evaluate(()=>RubikNav3D.cancel());
    await page.evaluate(k=>RubikNav3D.mark(k),await page.evaluate(()=>RubikNav3D.ENTRANCE));await waitState(page,['ready','arrived']);
    const e0=await wp(page),spot0=await page.evaluate(()=>View3D.entranceSpot().at);assert.deepEqual(e0.point,spot0);
    const moved=await page.evaluate(()=>{const id=View3D.renderedGeometry.doors.find(d=>d.entry).id,o=project.openings.find(x=>x.id===id),w=project.walls.find(x=>x.id===o.wallId),len=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
      const room=len-o.widthMm-o.offsetMm;let d;if(Math.max(room,o.offsetMm)>=150){d=o.offsetMm>=room?-Math.min(400,o.offsetMm):Math.min(400,room);mutate(()=>{o.offsetMm+=d;});}else{d=-300;mutate(()=>{o.widthMm-=300;});}return d;});
    t.diagnostic(`puerta de entrada: cambio de ${moved} mm (desplazamiento o anchura)`);assert.ok(Math.abs(moved)>=100,'hay sitio para desplazar la puerta');
    await page.waitForFunction(p=>{const s=View3D.entranceSpot();return s.ok&&Math.hypot(s.at[0]-p[0],s.at[1]-p[1])>50;},spot0,{timeout:20000});
    const spot1=await page.evaluate(()=>View3D.entranceSpot().at);
    await page.waitForFunction(s=>{const w=RubikNav3D.waypoint;return w.point&&Math.hypot(w.point[0]-s[0],w.point[1]-s[1])<1;},spot1,{timeout:20000});
    const e1=await wp(page);assert.ok(['ready','arrived','computing'].includes(e1.state),e1.state);assert.notDeepEqual(e1.point,e0.point,'el destino sigue a la entrada desplazada');
    // Ya no hay entrada: el destino no se conserva con un punto viejo.
    await page.evaluate(()=>{const id=View3D.renderedGeometry.doors.find(d=>d.entry).id;mutate(()=>{project.openings.find(x=>x.id===id).isEntrance=false;});});
    await waitState(page,'invalidated',20000);assert.match(await page.locator('#nav3dWayStatus').innerText(),/ya no es válido/);
    assert.equal(await page.evaluate(()=>View3D.waypointMarker),null,'sin marcador 3D de un destino inválido');
    assert.equal(await page.locator('#nav3dEntranceWalk').isDisabled(),true,'sin entrada, «Caminar hasta la entrada» no se ofrece');
    assert.deepEqual(watch.errors,[]);assert.deepEqual(watch.external,[]);
  }finally{await context.close();}
});
