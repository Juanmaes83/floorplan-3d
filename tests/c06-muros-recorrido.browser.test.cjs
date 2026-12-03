'use strict';
/* C-06 · Cierre de Muros y geometría sobre master con A0 (#335). Recorrido de un profesional con interacciones reales:
   Diseñar → seleccionar un muro CON HUECO del plano de ejemplo (puntero) → «Forma del muro» → Curvo (asa, aviso, vista
   previa sin escribir) → un arrastre cancelado con Escape conserva el muro → arrastrar el asa → cotas en mm enteros,
   cantidades del muro y 3D coherentes, el hueco sigue en su muro → Enderezar → deshacer / rehacer → guardar y reabrir.
   A 1440×900 y 390×844. Además:
   - una pestaña obsoleta no sobrescribe la última revisión válida (origen normal con A0 y origen F0.2b);
   - un proyecto 1.x se abre y se guarda sin elevar su versión (solo una curva la eleva, de forma explícita);
   - sin activación (estado integrado) no hay punto de entrada a la edición de curvas.
   Capturas opcionales: C06_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./photo-project/kit.cjs'),{withState}=require('./op07/browser-state.cjs');
const shots=process.env.C06_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[㐀-鿿]/;
let env;test.before(async()=>{env=withState(await K.start(),'active');});test.after(async()=>{await env?.stop();});
const at=(e,host)=>({...e,base:e.base.replace('127.0.0.1',host)});
const wallOf=(page,id)=>page.evaluate(id=>structuredClone(FloorPlanApp.project.walls.find(w=>w.id===id)),id);
const undoLen=page=>page.evaluate(()=>undoStack.length);
const checked=page=>page.evaluate(()=>document.querySelector('#wallShape .wall-shape-opt[aria-checked="true"]')?.dataset.shape);
const flush=page=>page.evaluate(async()=>{const s=window.FloorPlanPersistenceEditor?.session;if(!s)return {status:'saved'};const r=await s.flush();
 return {status:r.status,code:r.error?.code||null,message:r.error?.message||'',revision:r.revision?.n??r.revision??null};});
// Proyecto activo guardado (origen normal: localStorage; F0.2b: última revisión confirmada).
const stored=page=>page.evaluate(async()=>{let raw;
 if(window.FloorPlanPersistenceEditor?.session){const r=await FloorPlanPersistence.readConfirmed();raw=r.docs.get(FloorPlanLibrary.KEY);}else raw=localStorage.getItem(FloorPlanLibrary.KEY);
 if(!raw)return null;const lib=JSON.parse(raw),e=lib?.entries?.find(x=>x.id===lib.activeId);return e?e.project:null;});
const frames=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const handle=async page=>{await frames(page);const b=await page.locator('#gSel circle[data-handle="curve"]').last().boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};};
const screen=(page,pt)=>page.evaluate(({x,y})=>{const s=document.querySelector('#plan'),m=s.getScreenCTM(),q=s.createSVGPoint();q.x=x;q.y=y;const r=q.matrixTransform(m);return {x:r.x,y:r.y};},pt);
// El muro más largo que bordea una estancia, sin huecos: ahí la persona añade una ventana y luego lo curva.
const pickWall=page=>page.evaluate(()=>{const p=FloorPlanApp.project,len=w=>Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
 const c=p.rooms.flatMap(r=>FloorPlanOpenings.roomWalls(p,r.id).map(w=>({room:r.id,w}))).filter(x=>!x.w.curve&&x.w.status!=='demolished'&&!p.openings.some(o=>o.wallId===x.w.id)).sort((a,b)=>len(b.w)-len(a.w))[0];
 const w=c.w,P=t=>({x:w.start.x+(w.end.x-w.start.x)*t,y:w.start.y+(w.end.y-w.start.y)*t});
 return {id:w.id,room:c.room,lengthMm:Math.round(len(w)),addAt:P(.25),selectAt:P(.75)};});
// «Añadir ventana» de la estancia (el mismo FloorPlanOpeningUI.startAdd que su botón), un toque en el muro y «Aplicar».
async function addWindow(page,w){
 await page.evaluate(w=>FloorPlanOpeningUI.startAdd(w.room,'window'),w);await page.waitForFunction(()=>FloorPlanOpeningUI.picking());await page.waitForTimeout(400);
 const s=await screen(page,w.addAt);await page.mouse.click(s.x,s.y);
 await page.locator('#openingApply:not([disabled])').waitFor({timeout:10000});await page.locator('#openingApply').click();
 await page.waitForFunction(id=>FloorPlanApp.project.openings.some(o=>o.wallId===id),w.id);
 return page.evaluate(id=>FloorPlanApp.project.openings.filter(o=>o.wallId===id).map(o=>o.id),w.id);}
const qty=(page,id)=>page.evaluate(id=>{const p=FloorPlanApp.project,w=p.walls.find(x=>x.id===id),q=FloorPlanQuantities.wall(p,w);return {lengthM:q.quantities.lengthM,netM2:q.quantities.faceNetAreaM2,openings:q.openings.total};},id);
const dimsInteger=page=>page.evaluate(()=>[...document.querySelectorAll('#plan text[data-dim-mm]')].filter(t=>t.getClientRects().length).every(t=>/^\d+$/.test(t.textContent)));

for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`C-06 · ${viewport.width}×${viewport.height}: Diseñar → muro con hueco → Forma del muro → Curvo → cancelar → curvar → cotas, cantidades y 3D → Enderezar → deshacer/rehacer → guardar y reabrir`,{timeout:300000},async()=>{
 const phone=viewport.width<900,tag=`${viewport.width}x${viewport.height}`;
 const {context,page,watch}=await K.editor(env,phone?{viewport,isMobile:true,hasTouch:true}:{viewport});
 try{
  await page.evaluate(()=>{FloorPlanProfessionalUI?.open?.('design');select(null);setView('2d');fitView();});
  const w=await pickWall(page);
  // Un muro con hueco: la persona le añade una ventana desde su estancia.
  w.openings=await addWindow(page,w);assert.equal(w.openings.length,1,'el muro tiene un hueco');
  await page.evaluate(()=>{select(null);drawer('panel',false);fitView();});await page.waitForTimeout(400);
  const original=await wallOf(page,w.id),u0=await undoLen(page),q0=await qty(page,w.id);
  // Seleccionar el muro tocándolo en el tramo sin hueco.
  const s=await screen(page,w.selectAt);await page.mouse.click(s.x,s.y);
  await page.waitForFunction(id=>ui.sel?.kind==='wall'&&ui.sel.id===id,w.id,{timeout:10000});
  if(phone){await page.evaluate(()=>drawer('panel',true));}
  await page.locator('#wallShape').waitFor({state:'visible'});
  assert.deepEqual(await page.locator('#wallShape .wall-shape-opt').allInnerTexts(),['Recto','Curvo'],'Forma del muro: Recto / Curvo');
  assert.equal(await checked(page),'straight');
  // Curvo: asa, aviso y vista previa; nada se escribe.
  const before=await page.evaluate(()=>JSON.stringify(FloorPlanApp.project));
  await page.locator('#wallShape .wall-shape-opt[data-shape="curve"]').click();
  assert.match(await page.locator('#wallShapeHint').innerText(),/^Arrastra para curvar · /);
  assert.equal(await page.locator('#gSel [data-preview="curve"]').count(),1,'vista previa');
  assert.equal(await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before,'elegir Curvo no escribe');assert.equal(await undoLen(page),u0);
  if(phone){await page.evaluate(()=>drawer('panel',false));await page.waitForFunction(()=>!document.querySelector('aside.right.open'));await page.waitForTimeout(500);}
  const c=await handle(page);
  assert.ok(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest?.('[data-handle="curve"]'),[c.x,c.y]),'el asa queda accesible (nada la tapa)');
  if(shots)await page.screenshot({path:path.join(shots,`c06-${tag}-1-curvo-vista-previa.png`)});
  const L=Math.hypot(original.end.x-original.start.x,original.end.y-original.start.y),n={x:-(original.end.y-original.start.y)/L,y:(original.end.x-original.start.x)/L};
  // Un arrastre cancelado con Escape conserva el muro original y no deja paso de historial.
  await page.mouse.move(c.x,c.y);await page.mouse.down();for(let i=1;i<=6;i++)await page.mouse.move(c.x+n.x*6*i,c.y+n.y*6*i);
  await page.keyboard.press('Escape');await page.mouse.up();
  assert.deepEqual(await wallOf(page,w.id),original,'cancelar conserva el muro original');assert.equal(await undoLen(page),u0,'cancelar no deja paso');
  // Curvar con el asa: un paso; el hueco sigue en su muro y el proyecto es válido.
  const c2=await handle(page);
  await page.mouse.move(c2.x,c2.y);await page.mouse.down();for(let i=1;i<=12;i++)await page.mouse.move(c2.x+n.x*6*i,c2.y+n.y*6*i);await page.mouse.up();
  const curved=await wallOf(page,w.id);assert.ok(curved.curve,'curvo');assert.equal(await undoLen(page),u0+1,'un paso de historial');
  // La barra de selección deja libre el asa y no queda debajo de la fila de herramientas del plano.
  await frames(page);const bars=await page.evaluate(()=>{const R=e=>e?.getClientRects().length?e.getBoundingClientRect():null,f=R(document.getElementById('fab'));
   const over=[...document.querySelectorAll('#stage > .perla-canvas-top, #stage > #solarNorth')].map(R).filter(t=>f&&t&&f.left<t.right&&t.left<f.right&&f.top<t.bottom&&t.top<f.bottom);
   const ok=[...document.querySelectorAll('#fab button')].filter(b=>b.getClientRects().length).every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return b.contains(e);});
   return {overlap:over.length,buttonsReachable:ok,fabTop:f&&Math.round(f.top)};});
  assert.deepEqual({overlap:bars.overlap,buttonsReachable:bars.buttonsReachable},{overlap:0,buttonsReachable:true},'la barra de selección no queda bajo los controles del plano: '+JSON.stringify(bars));
  assert.deepEqual(await page.evaluate(id=>FloorPlanApp.project.openings.filter(o=>o.wallId===id).map(o=>o.id),w.id),w.openings,'el hueco sigue en su muro');
  assert.equal(await page.evaluate(()=>{try{FloorPlanCore.validate(FloorPlanApp.project);return 'válido';}catch(e){return e.message;}}),'válido');
  assert.ok(await dimsInteger(page),'cotas visibles en mm enteros');
  const q1=await qty(page,w.id);assert.ok(q1.lengthM>q0.lengthM,`la longitud del muro crece al curvarlo: ${q0.lengthM} → ${q1.lengthM}`);
  assert.ok(q1.netM2>q0.netM2,`la superficie neta crece con la longitud: ${q0.netM2} → ${q1.netM2}`);assert.equal(q1.openings,1,'cantidades: el hueco se sigue contando');
  if(shots)await page.screenshot({path:path.join(shots,`c06-${tag}-2-curvado.png`)});
  // 3D: el muro se dibuja curvo (varias facetas con el mismo id) y con su hueco.
  await page.evaluate(()=>setView('3d'));await page.waitForFunction(()=>FloorPlanApp.viewMode==='3d'&&!View3D.lifecycleMetrics.animating,null,{timeout:60000});
  const facets=await page.evaluate(id=>(View3D.wallMeshes||[]).filter(m=>m.id===id).length,w.id);assert.ok(facets>1,`3D: muro curvo en ${facets} piezas`);
  if(shots){await page.waitForTimeout(1200);await page.screenshot({path:path.join(shots,`c06-${tag}-3-curvo-3d.png`)});}
  await page.evaluate(()=>setView('2d'));await page.waitForFunction(()=>FloorPlanApp.viewMode==='2d');
  if(!await page.evaluate(id=>ui.sel?.kind==='wall'&&ui.sel.id===id,w.id))await page.evaluate(id=>select({kind:'wall',id}),w.id);
  if(phone)await page.evaluate(()=>drawer('panel',true));
  // Enderezar: recto, con la longitud y la superficie de antes.
  await page.locator('#wallStraighten').click();
  assert.equal((await wallOf(page,w.id)).curve,undefined,'enderezado');assert.equal(await checked(page),'straight');
  assert.deepEqual(await qty(page,w.id),q0,'cantidades de vuelta a las del muro recto');
  // Deshacer → curvo; rehacer → recto; deshacer → curvo (forma final).
  await page.evaluate(()=>undo());assert.deepEqual(await wallOf(page,w.id),curved,'deshacer: curvo');
  await page.evaluate(()=>redo());assert.equal((await wallOf(page,w.id)).curve,undefined,'rehacer: recto');
  await page.evaluate(()=>undo());assert.deepEqual(await wallOf(page,w.id),curved);
  // Guardar y reabrir: la misma forma, guardada y en el editor.
  assert.equal((await flush(page)).status,'saved');assert.deepEqual((await stored(page)).walls.find(x=>x.id===w.id),curved,'lo guardado lleva la curva');
  await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&!!window.FloorPlanApp);
  assert.deepEqual(await wallOf(page,w.id),curved,'reabrir: la forma final');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1),true,'sin desplazamiento horizontal');
  assert.doesNotMatch(await page.evaluate(()=>document.body.innerText),CJK);
  if(shots)await page.screenshot({path:path.join(shots,`c06-${tag}-4-reabierto.png`)});
  assert.deepEqual(watch.errors,[]);
 }finally{await context.close();}
});

// Curva por el camino único de edición (como S9), con su intención.
const curveVia=(page,id)=>page.evaluate(id=>FloorPlanApp.applyExtension(q=>FloorPlanCore.setWallCurve(q,id,(()=>{const x=q.walls.find(v=>v.id===id);return {x:(x.start.x+x.end.x)/2+200,y:(x.start.y+x.end.y)/2+600};})())),id);
const longWall=page=>page.evaluate(()=>{const p=FloorPlanApp.project;return [...p.walls].filter(w=>!w.curve&&!p.openings.some(o=>o.wallId===w.id)).sort((a,b)=>Math.hypot(b.end.x-b.start.x,b.end.y-b.start.y)-Math.hypot(a.end.x-a.start.x,a.end.y-a.start.y))[0].id;});
for(const [label,host] of [['normal (localStorage + A0)','127.0.0.1'],['F0.2b (IndexedDB)','f0-2b.localhost']])
test(`C-06 · ${label}: una pestaña obsoleta no sobrescribe la última revisión válida`,{timeout:240000},async()=>{
 const {context,page:a,watch}=await K.editor(at(env,host));
 try{
  const b=await context.newPage();await b.goto(at(env,host).base);await b.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&!!window.FloorPlanApp);
  const id=await longWall(a);assert.equal(await b.evaluate(id=>!FloorPlanApp.project.walls.find(w=>w.id===id).curve,id),true,'B abre con el muro recto');
  // A curva y guarda: es la última revisión válida.
  assert.equal((await curveVia(a,id)).ok,true);assert.equal((await flush(a)).status,'saved');
  const valid=await stored(a);assert.ok(valid.walls.find(w=>w.id===id).curve,'la revisión de A lleva la curva');
  // B, que no ha visto ese guardado, cambia otra cosa e intenta guardar su proyecto (con el muro recto).
  const r=await b.evaluate(async()=>{let thrown=null;try{FloorPlanApp.applyExtension(q=>{const p=structuredClone(q);p.name=(p.name||'')+' · B';return {ok:true,project:p};});}catch(e){thrown=e.message;}
   const s=window.FloorPlanPersistenceEditor?.session;const f=s?await s.flush():null;return {thrown,status:f?.status??null,code:f?.error?.code??null};});
  const after=await stored(a);
  assert.deepEqual(after.walls.find(w=>w.id===id),valid.walls.find(w=>w.id===id),'la curva de la última revisión válida sigue guardada: '+JSON.stringify(r));
  assert.notEqual(r.status,'saved','B no confirma su escritura: '+JSON.stringify(r));
  // Al reabrir, B ve la última revisión válida.
  await b.reload();await b.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&!!window.FloorPlanApp);
  assert.ok(await b.evaluate(id=>!!FloorPlanApp.project.walls.find(w=>w.id===id).curve,id),'B reabierta ve la curva');
  assert.deepEqual(watch.errors.filter(e=>!/No se ha guardado|conflict|conflicto/i.test(e)),[]);
 }finally{await context.close();}
});

test('C-06 · proyecto 1.x: abrir y guardar no eleva la versión; solo curvar un muro la eleva a 2.0',{timeout:180000},async()=>{
 const {context,page}=await K.editor(env);
 try{
  const v0=await page.evaluate(()=>FloorPlanApp.project.schemaVersion);assert.match(v0,/^1\./,'el ejemplo es 1.x');
  assert.equal((await flush(page)).status,'saved');assert.equal((await stored(page))?.schemaVersion??v0,v0,'abrir y guardar: misma versión');
  await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&!!window.FloorPlanApp);
  assert.equal(await page.evaluate(()=>FloorPlanApp.project.schemaVersion),v0,'reabrir: misma versión');
  // Un cambio que no usa muros curvos tampoco la eleva.
  await page.evaluate(()=>FloorPlanApp.applyExtension(q=>{const p=structuredClone(q);p.name=(p.name||'')+' 1x';return {ok:true,project:p};}));
  assert.equal((await flush(page)).status,'saved');assert.equal((await stored(page)).schemaVersion,v0,'editar sin curvas: sigue en '+v0);
  // Curvar un muro sí la eleva, explícitamente.
  const id=await longWall(page);assert.equal((await curveVia(page,id)).ok,true);assert.equal((await flush(page)).status,'saved');
  assert.equal((await stored(page)).schemaVersion,'2.0.0','curvar un muro eleva a 2.0.0');
 }finally{await context.close();}
});

test('C-06 · integrado sin activación: el muro se selecciona como siempre, sin «Forma del muro» ni asa',{timeout:180000},async()=>{
 const integ=withState(await K.start(),'integrated');
 const {context,page}=await K.editor(integ);
 try{
  await page.evaluate(()=>{select(null);setView('2d');fitView();});
  const w=await pickWall(page);await page.evaluate(id=>select({kind:'wall',id}),w.id);await page.waitForFunction(id=>ui.sel?.id===id,w.id);
  assert.equal(await page.evaluate(()=>FloorPlanCore.wallFeaturesActive()),false);
  assert.equal(await page.locator('#wallShape').count(),0,'sin «Forma del muro»');assert.equal(await page.locator('#gSel [data-handle="curve"]').count(),0,'sin asa');
 }finally{await context.close();await integ.stop();}
});
