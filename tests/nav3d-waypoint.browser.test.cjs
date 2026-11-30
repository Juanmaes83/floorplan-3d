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
    assert.equal(await page.locator('#nav3dWayCancel').isVisible(),true);assert.equal(await page.locator('#nav3dWayPick').innerText(),'Cambiar destino');assert.equal(await page.locator('#nav3dEntrance').innerText(),'Volver a la entrada (salto de cámara)');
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
    // NAV-13: «Volver a la entrada» (el piso de ejemplo tiene una puerta de entrada marcada).
    assert.equal(await page.evaluate(()=>View3D.hasEntrance),true);
    await page.locator('#nav3dWayPick').click();await page.locator('#nav3dEntrance').click();assert.match(await page.locator('#nav3dWayStatus').innerText(),/Has vuelto a la entrada \(salto de cámara\)/);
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
    await waitState(page,'none');assert.equal(await page.locator('#nav3dMap').isVisible(),false);assert.equal(await page.locator('#nav3dDest').isVisible(),false);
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
