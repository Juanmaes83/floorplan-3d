'use strict';
// ENT-09/13 · G7 · Regresiones dirigidas de la revisión de Codex (05/12/2026), en el producto real.
// G7-1 · Una pieza se guarda en el proyecto, planta y revisión donde se preparó. Si mientras se escribe la imagen se abre
//        otro proyecto, el alta se cancela con un aviso y la entrega del otro proyecto queda intacta. Dos altas cercanas
//        en el mismo proyecto conservan las dos piezas.
// G7-2 · El tablero de la paleta conserva la revisión en la que se compuso. Tras cambiar 10 mm un muro, P5 lo trata como
//        pendiente: hay que revisarlo o regenerarlo antes de añadirlo. «Mantener» registra la decisión y conserva el origen.
// G7-3 · Las siete comprobaciones de la fachada son de la captura y la variante vistas: recapturar o generar otra variante
//        las deja pendientes; volver a la misma salida las conserva. Otro proyecto empieza sin aprobación. La pieza guarda
//        la planta de un edificio y la identidad de captura y resultado. Oficina/comercio: «Imágenes del proyecto».
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const SHOTS=process.env.ENT_SHOTS||'';
async function shot(page,name){if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});}
const K=require('./ux07/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
let env;
test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
async function ready(page){await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');}
async function fresh(vp={width:1440,height:900}){const ctx=await env.browser.newContext({viewport:vp});const page=await ctx.newPage();const w=K.watch?K.watch(page,env.base):{errors:[],external:[]};
 page.setDefaultTimeout(30000);await page.goto(env.base);await ready(page);return {ctx,page,w};}
async function newProject(page,name){const e=await page.evaluate(()=>FloorPlanApp.entryId);await page.locator('#projectsBtn').click();await page.locator('#projectsDialog[open]').waitFor();
 await page.fill('#projectName',name);await page.click('#projectCreate');await page.waitForFunction(x=>FloorPlanApp.entryId!==x,e);
 if(await page.locator('#projectsDialog').evaluate(d=>d.open))await page.keyboard.press('Escape');return page.evaluate(()=>FloorPlanApp.entryId);}
const stored=(page,entry)=>page.evaluate(e=>{const a=JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1')||'{}');return (a[e]?.pieces||[]).map(p=>({id:p.id,title:p.title,projectId:p.projectId,versionCode:p.versionCode}));},entry);
// A palette spec with a small board image of the given colour (the real add() of the product, real image store).
const PALETTE=`(title,color)=>{const c=document.createElement('canvas');c.width=16;c.height=16;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,16,16);
 return {kind:'palette',title,room:'Salón',swatches:[{color,name:'Muestra '+title,use:'wall'}],images:[{dataUrl:c.toDataURL('image/png'),role:'board',width:16,height:16}]};}`;

test('G7-1 · alta interrumpida por otro proyecto → cancelada con aviso; dos altas cercanas → ambas piezas',{timeout:180000},async()=>{
 const {ctx,page,w}=await fresh();
 const A=await page.evaluate(()=>FloorPlanApp.entryId);
 const B=await newProject(page,'Proyecto B · G7');
 await page.evaluate(([f])=>FloorPlanDeliveryPiecesUI.add(eval(f)('Paleta de B','#1f6f8b')),[PALETTE]);
 const before=await stored(page,B);assert.equal(before.length,1,'B tiene su paleta');
 assert.ok(await page.evaluate(a=>FloorPlanApp.openEntry(a),A));
 // The image write of A's piece waits until B is open.
 await page.evaluate(()=>{const I=FloorPlanImages,put=I.put;window.__g7={put,go:null,paused:new Promise(r=>window.__g7paused=r)};
  I.put=async e=>{window.__g7paused();await new Promise(r=>window.__g7.go=r);return put.call(I,e);};});
 await page.evaluate(([f])=>{window.__g7add=FloorPlanDeliveryPiecesUI.add(eval(f)('Paleta de A','#b98f62')).then(p=>({ok:true,id:p.id}),e=>({ok:false,message:String(e?.message||e)}));},[PALETTE]);
 await page.evaluate(()=>window.__g7.paused);
 assert.ok(await page.evaluate(b=>FloorPlanApp.openEntry(b),B),'se abre B mientras se escribe la imagen de A');
 await page.evaluate(()=>{window.__g7.go();FloorPlanImages.put=window.__g7.put;});
 const r=await page.evaluate(()=>window.__g7add);
 assert.equal(r.ok,false,'el alta de A no se completa en B');
 assert.match(r.message,/otro proyecto|Another project/i,'aviso claro: '+r.message);
 assert.deepEqual(await stored(page,B),before,'la entrega de B queda intacta');
 assert.equal((await stored(page,A)).length,0,'A no recibe una pieza a medias');
 assert.equal(await page.evaluate(()=>FloorPlanDeliveryPiecesUI.list().length),1,'la lista visible de B sigue siendo la suya');
 // Two close adds in the same project: the first image write is the slow one.
 await page.evaluate(()=>{const I=FloorPlanImages,put=I.put;let n=0;window.__g7={put};I.put=async e=>{if(n++===0)await new Promise(r=>setTimeout(r,400));return put.call(I,e);};});
 const two=await page.evaluate(async([f])=>{const S=eval(f);const r=await Promise.allSettled([FloorPlanDeliveryPiecesUI.add(S('Paleta B1','#334455')),FloorPlanDeliveryPiecesUI.add(S('Paleta B2','#556677'))]);
  FloorPlanImages.put=window.__g7.put;return r.map(x=>x.status);},[PALETTE]);
 assert.deepEqual(two,['fulfilled','fulfilled']);
 const after=await stored(page,B);
 assert.deepEqual(after.map(p=>p.title).sort(),['Paleta B1','Paleta B2','Paleta de B'],'las dos altas cercanas se conservan');
 assert.ok(after.every(p=>p.projectId===after[0].projectId),'todas del proyecto B');
 assert.deepEqual(w.errors,[]);await ctx.close();
});

const vcode=page=>page.evaluate(()=>FloorPlanDeliveryPiecesUI.versionCode());
const thicker=page=>page.evaluate(()=>FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=10;return {ok:true,project:q};}));
async function openMoodboard(page){if(await page.locator('#moodboardDialog').evaluate(d=>d.open).catch(()=>false))return;await page.locator('#workArea-deliver').click();const b=await accion(page,'#professionalWorkspace [data-route="moodboard"]');await b.scrollIntoViewIfNeeded();await b.click();await page.locator('#moodboardDialog #paletteRef').waitFor();}
const REFERENCE=`(()=>{const c=document.createElement('canvas');c.width=480;c.height=320;const x=c.getContext('2d');x.fillStyle='#ece6dc';x.fillRect(0,0,480,200);x.fillStyle='#b98f62';x.fillRect(0,200,480,120);x.fillStyle='#7f8f74';x.fillRect(40,90,180,110);return c.toDataURL('image/png').split(',')[1];})()`;
test('G7-1b · P5 retiene el destino al convertir la paleta en imagen', {timeout:180000}, async()=>{
 const {ctx,page,w}=await fresh();
 try{
  const A=await page.evaluate(()=>FloorPlanApp.entryId);
  const B=await newProject(page,'Proyecto B · codificación de paleta');
  await page.evaluate(f=>FloorPlanDeliveryPiecesUI.add(eval(f)('Paleta de B','#1f6f8b')),PALETTE);
  const before=await stored(page,B);
  assert.ok(await page.evaluate(a=>FloorPlanApp.openEntry(a),A));
  await openMoodboard(page);
  const d=page.locator('#moodboardDialog');
  await d.locator('#paletteFile').setInputFiles({name:'referencia.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(REFERENCE),'base64')});
  await d.locator('#paletteCanvas').waitFor();
  await d.locator('[data-sample-include="0"]').check();
  await d.locator('[data-sample-name="0"]').fill('Muestra exclusiva de A');
  await d.locator('#palettePreviewBtn').click();
  await d.locator('#palettePreview').waitFor();
  await page.evaluate(()=>{
   const board=FloorPlanPaletteReferenceUI.state.board,original=board.toBlob;
   board.toBlob=function(callback,...args){window.__releaseP5=()=>original.call(this,callback,...args);};
   const b=document.querySelector('#paletteAdd'),handler=b.onclick;
   b.onclick=function(event){window.__p5Done=handler.call(this,event);};
  });
  await d.locator('#paletteAdd').click();
  await page.waitForFunction(()=>window.__releaseP5);
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(b=>FloorPlanApp.openEntry(b),B));
  await page.evaluate(()=>{window.__releaseP5();return window.__p5Done;});
  assert.deepEqual(await stored(page,B),before,'la paleta que se está convirtiendo no entra en B');
  assert.equal((await stored(page,A)).length,0,'A no recibe una paleta a medias');
  assert.match(await page.locator('#toast').innerText(),/otro proyecto/);
  assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});
test('G7-2 · tablero de otra revisión → pendiente; Regenerar o Mantener (registrado, con su revisión de origen)',{timeout:240000},async()=>{
 const {ctx,page,w}=await fresh();const entry=await page.evaluate(()=>FloorPlanApp.entryId);
 await openMoodboard(page);const d=page.locator('#moodboardDialog');
 await d.locator('#paletteFile').setInputFiles({name:'referencia.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(REFERENCE),'base64')});await d.locator('#paletteCanvas').waitFor();
 await d.locator('[data-sample-include="0"]').check();await d.locator('[data-sample-name="0"]').fill('Blanco roto');
 await d.locator('#palettePreviewBtn').click();await d.locator('#palettePreview').waitFor();
 const v0=await vcode(page),board0=await d.locator('#palettePreview').getAttribute('src');
 assert.equal(await d.locator('#paletteAdd').isDisabled(),false,'tablero de la revisión abierta: se puede añadir');
 assert.equal(await d.locator('#paletteStale').count(),0);
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#moodboardDialog')?.open);
 await thicker(page);const v1=await vcode(page);assert.notEqual(v1,v0,'10 mm en un muro cambian la revisión');
 await openMoodboard(page);
 // The preparation is still there, but pending: it was composed in v0.
 assert.equal(await d.locator('#palettePreview').getAttribute('src'),board0,'el tablero preparado se conserva tal cual');
 assert.equal(await d.locator('#paletteStale').getAttribute('data-board'),'stale');
 assert.match(await d.locator('#paletteStale').innerText(),new RegExp(`versión ${v0}[\\s\\S]*versión ${v1}`));
 assert.equal(await d.locator('#paletteAdd').isDisabled(),true,'no se añade sin revisarlo');
 await d.locator('#paletteStale').scrollIntoViewIfNeeded();await shot(page,'g7-2-p5-tablero-pendiente');
 // «Regenerar» composes it again in v1: current, no notice.
 await d.locator('#paletteRegenerate').click();await page.waitForFunction(()=>!document.querySelector('#paletteStale'));
 assert.equal(await d.locator('#paletteAdd').isDisabled(),false);
 assert.equal(await page.evaluate(()=>FloorPlanPaletteReferenceUI.state.origin.versionCode),v1,'el tablero regenerado es de la revisión actual');
 // Back to pending with another change; this time «Mantener» → recorded, origin kept.
 await thicker(page);const v2=await vcode(page);await page.keyboard.press('Escape');await openMoodboard(page);
 assert.equal(await d.locator('#paletteStale').getAttribute('data-board'),'stale');
 await d.locator('#paletteKeep').click();await page.waitForSelector('#paletteStale[data-board="kept"]');
 assert.match(await d.locator('#paletteStale').innerText(),/mantener este tablero|Decidiste mantener/i);
 assert.equal(await d.locator('#paletteAdd').isDisabled(),false);
 await d.locator('#paletteAdd').click();await page.waitForFunction(()=>document.querySelector('#paletteRef')?.dataset.lastPiece);
 const id=await d.locator('#paletteRef').getAttribute('data-last-piece');
 let p=await page.evaluate(([e,i])=>JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1'))[e].pieces.find(x=>x.id===i),[entry,id]);
 assert.equal(p.versionCode,v1,'la pieza conserva la revisión en que se compuso');
 assert.equal(p.verifiedVersion,v2,'y registra la revisión en que se decidió mantenerla');assert.ok(p.keptAt,'con la hora de la decisión');
 assert.equal(await page.evaluate(i=>FloorPlanDeliveryPiecesUI.list().find(x=>x.id===i).status,id),'ok');
 // After adding: another change → pending in D3; «Revisada: mantener» keeps the origin again.
 await page.keyboard.press('Escape');await thicker(page);const v3=await vcode(page);
 assert.equal(await page.evaluate(i=>FloorPlanDeliveryPiecesUI.list().find(x=>x.id===i).status,id),'stale');
 await page.locator('#workArea-deliver').click();{const b=await accion(page,'#professionalWorkspace [data-route="dossier"]');await b.scrollIntoViewIfNeeded();await b.click();}
 await page.waitForSelector('#dossierDialog[open]');await page.selectOption('#dossierStyle','client');await page.locator('#dossierDialog [data-dc-step="review"]').click();
 await page.locator(`#dcPieces [data-piece-id="${id}"][data-status="stale"]`).waitFor();
 await page.locator(`#dcPieces [data-piece-id="${id}"]`).evaluate(n=>n.scrollIntoView({block:'center'}));await shot(page,'g7-2-d3-pieza-pendiente');
 await page.locator(`#dcPieces [data-piece-keep="${id}"]`).click();
 await page.waitForSelector(`#dcPieces [data-piece-id="${id}"][data-status="ok"]`);
 p=await page.evaluate(([e,i])=>JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1'))[e].pieces.find(x=>x.id===i),[entry,id]);
 assert.deepEqual([p.versionCode,p.verifiedVersion],[v1,v3],'«Mantener» después de añadir conserva la versión de origen');
 assert.deepEqual(w.errors,[]);await ctx.close();
});

// A shop on the ground floor (same synthetic project as ENT-13).
function shop(base){const p=structuredClone(base),W=10000,D=12000,src={method:'template',review:'unreviewed'};p.id='prj_g7-shop';p.name='Local comercial en planta baja';
 const pts=[[0,0],[W,0],[W,D],[0,D]];p.walls=pts.map((a,i)=>{const b=pts[(i+1)%4];return {id:'wal_g7-'+i,start:{x:a[0],y:a[1]},end:{x:b[0],y:b[1]},thicknessMm:300,heightMm:4000,structure:'load-bearing',status:'existing',source:src};});
 p.openings=[{id:'opn_g7-window',wallId:'wal_g7-2',kind:'window',offsetMm:1200,widthMm:5000,heightMm:2800,sillHeightMm:400,source:src},{id:'opn_g7-door',wallId:'wal_g7-2',kind:'door',offsetMm:7000,widthMm:1600,heightMm:2700,sillHeightMm:0,source:src}];
 p.rooms=[{id:'rom_g7-main',name:'Tienda',polygon:pts.map(([x,y])=>({x,y})),floorMaterialId:base.rooms[0]?.floorMaterialId,countsTowardArea:true,source:src}];p.objects=[];p.measurements=[];return p;}
// The simulated provider answers with a valid PNG data URL (same generator as ENT-13).
const PNG=(()=>{const z=require('node:zlib'),w=64,h=36,raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++){raw[y*(w*3+1)]=0;for(let x=0;x<w;x++){const o=y*(w*3+1)+1+x*3;raw[o]=150+x;raw[o+1]=120+y;raw[o+2]=90;}}
 const crc=b=>{let c=~0;for(const v of b){c^=v;for(let k=0;k<8;k++)c=(c>>>1)^(0xedb88320&-(c&1));}return ~c>>>0;},chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;
 return 'data:image/png;base64,'+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',z.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64');})();
const idle=page=>page.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:180000});
async function openRender(page,watch){await page.locator('#workArea-deliver').click();const b=await accion(page,'#professionalWorkspace [data-route="render-flow"]');await b.scrollIntoViewIfNeeded();await b.click();
 try{await page.locator('#renderFlowCamera').waitFor();}catch(e){const state=await page.evaluate(()=>({open:RubikRenderFlow.state.open,status:document.querySelector('#renderFlowStatus')?.textContent,viewMode:FloorPlanApp.viewMode,switching,
  level:FloorPlanApp.levelContext,stage:document.querySelector('#stage')?.className,suspended:View3D?.suspended,lifecycle:View3D?.lifecycleMetrics,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id)}));throw new Error(JSON.stringify({state,errors:watch?.errors}),{cause:e});}
 await idle(page);}
const facadeOut=page=>page.locator('#renderFlowFacade').evaluate(b=>({output:b.dataset.output,approval:b.dataset.approval,checked:b.querySelectorAll('[data-facade-check]:checked').length}));
async function approveAll(page){const c=page.locator('[data-facade-check]');for(let i=0;i<7;i++)await c.nth(i).check();assert.equal(await page.locator('#renderFlowFacadeAdd').isDisabled(),false);}
async function facadeCard(page){const cards=await page.evaluate(()=>RubikRenderFlow.state.cards.map(c=>c.scope));const fi=cards.indexOf('facade');assert.ok(fi>0,'hay fachadas: '+cards);return fi;}
async function capture(page,i){await page.locator('#renderFlowCapture-'+i).scrollIntoViewIfNeeded();await page.locator('#renderFlowCapture-'+i).click();await idle(page);await page.locator('#renderFlowFacade').waitFor();}

test('G7-3b · Render espera la vuelta a 2D antes de volver a abrir', {timeout:180000}, async()=>{
 const {ctx,page,w}=await fresh();
 try{
  // Keep the 2 real open/restore cycles. Avoid two complete sets of furnished-demo thumbnails.
  await page.evaluate(p=>FloorPlanApp.importProject(p),shop(await page.evaluate(()=>FloorPlanApp.project)));
  await openRender(page,w);
  assert.ok(await page.evaluate(()=>RubikRenderFlow.state.cards.some(c=>c.scope==='room')));
  await page.evaluate(()=>{
   const original=View3D.exit;
   View3D.exit=async function(...args){
    View3D.exit=original;
    await new Promise(resolve=>{window.__releaseRenderExit=resolve;});
    return original.apply(this,args);
   };
  });
  await page.locator('#renderFlowClose').click();
  await page.waitForFunction(()=>typeof window.__releaseRenderExit==='function');
  await (await accion(page,'#professionalWorkspace [data-route="render-flow"]')).click();
  assert.equal(await page.locator('#renderFlowDialog').evaluate(d=>d.open),false,'la apertura espera al retorno anterior');
  await page.evaluate(()=>window.__releaseRenderExit());
  await page.locator('#renderFlowCamera').waitFor();
  await idle(page);
  assert.equal(await page.evaluate(()=>FloorPlanApp.viewMode),'3d');
  await page.locator('#renderFlowClose').click();
  await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);
  assert.equal(await page.evaluate(()=>FloorPlanApp.viewMode),'2d');
  assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});

test('G7-3 · aprobación de fachada por captura y variante; planta del edificio; otro proyecto; «Imágenes del proyecto»',{timeout:420000},async()=>{
 const {ctx,page,w}=await fresh();let n=0;
 await page.route('**/api/render',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({image:PNG,model:'simulado-prueba',style:'warm',scene:'facade',generatedAt:`2026-12-05T10:00:0${n++}Z`})}));
 await page.evaluate(([f])=>FloorPlanApp.importProject(eval(f)(FloorPlanApp.project)),[`(${shop.toString()})`]);
 const entry=await page.evaluate(()=>FloorPlanApp.entryId);
 await openRender(page);const fi=await facadeCard(page);
 await capture(page,fi);await approveAll(page);const o1=await facadeOut(page);assert.equal(o1.approval,'approved');
 // Navigating to another view and back to the same output keeps the review.
 await page.locator('#renderFlowCard-0').click();await idle(page);await page.locator(`#renderFlowCard-${fi}`).click();await idle(page);
 assert.deepEqual(await facadeOut(page),o1,'misma salida exacta: la revisión se conserva');
 // Capture again: a new image, the seven checks pending.
 await capture(page,fi);const o2=await facadeOut(page);
 assert.notEqual(o2.output,o1.output,'otra captura, otra salida');assert.equal(o2.approval,'pending');assert.equal(o2.checked,0,'recapturar deja las comprobaciones pendientes');
 assert.equal(await page.locator('#renderFlowFacadeAdd').isDisabled(),true);await page.locator('#renderFlowFacadeRecheck').waitFor();
 await page.locator('#renderFlowFacadeRecheck').evaluate(n=>n.scrollIntoView({block:'start'}));await shot(page,'g7-3-render-recaptura-pendiente');
 await approveAll(page);
 // A new variant (simulated provider) for that capture: pending again.
 await page.locator('#renderFlow-output-ai').click();await idle(page);await page.locator('#renderFlowAIOpen').click();const ai=page.locator('#aiRenderDialog');await ai.waitFor();
 await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');await ai.locator('#aiRenderGo').click();
 await page.waitForFunction(()=>FloorPlanAIRender.results.length===1);await ai.locator('#aiRenderClose').click();await idle(page);
 await page.locator('#renderFlowFacadeCompare figure').nth(1).waitFor();
 const o3=await facadeOut(page);assert.notEqual(o3.output,o2.output);assert.equal(o3.approval,'pending','variante nueva: comprobaciones pendientes');assert.equal(o3.checked,0);
 await approveAll(page);await page.locator('#renderFlowFacadeAdd').click();await page.waitForFunction(()=>document.querySelector('#renderFlowFacade')?.dataset.lastPiece);
 const id=await page.locator('#renderFlowFacade').getAttribute('data-last-piece'),st=await page.evaluate(()=>RubikRenderFlow.state);
 const p=await page.evaluate(([e,i])=>JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1'))[e].pieces.find(x=>x.id===i),[entry,id]);
 assert.equal(p.levelId,null,'local de una planta: sin planta de edificio');
 assert.equal(p.projectId,await page.evaluate(()=>FloorPlanApp.project.id));
 assert.equal(p.source.captureId,st.capture.aiKey.split('|').at(-1),'identidad de la captura aprobada');
 const r=await page.evaluate(()=>FloorPlanAIRender.results.at(-1));assert.equal(p.source.resultId,[r.generatedAt,r.style,r.model].join('|'),'identidad del resultado aprobado');
 assert.equal(p.images.find(i=>i.role==='render-provider').generatedAt,r.generatedAt);
 await page.keyboard.press('Escape');
 // The shop's dossier: «Imágenes del proyecto», not «de la vivienda».
 await page.locator('#workArea-deliver').click();{const b=await accion(page,'#professionalWorkspace [data-route="dossier"]');await b.scrollIntoViewIfNeeded();await b.click();}
 await page.waitForSelector('#dossierDialog[open]');await page.selectOption('#dossierStyle','client');await page.locator('#dossierDialog [data-dc-step="review"]').click();await page.waitForSelector('#dossierDocument',{state:'visible'});
 const views=await page.locator('#dossierDocument .dossier-views').first().innerText();assert.match(views,/Imágenes del proyecto/i);assert.doesNotMatch(await page.locator("#dossierDocument").innerText(),/de la vivienda/i);
 await page.locator('#dossierClose').click();
 // The shop becomes the ground floor of a building (a new entry). With several levels the façade is the current view
 // marked as exterior; the piece keeps the level it was prepared on, as the public level context names it.
 await page.locator('#workArea-design').click();await require('./editor-fixture.cjs')(page); // «Plantas» is an editor tool: open all tools as a person would
 await page.locator('#levelsBtn').click();await page.locator('#levelsDialog[open]').waitFor();await page.locator('#levelCreateEmpty').click();
 if(await page.locator('#levelsDialog').evaluate(d=>d.open))await page.locator('#levelsClose').click();
 const ground=await page.locator('#levelBar [data-level]').first().getAttribute('data-level');await page.locator(`#levelBar [data-level="${ground}"]`).click();
 await page.waitForFunction(g=>FloorPlanApp.levelContext?.levelId===g,ground);
 const lvl=await page.evaluate(()=>({...FloorPlanApp.levelContext})),bEntry=await page.evaluate(()=>FloorPlanApp.entryId);
 assert.equal(lvl.levels,2,'edificio de dos plantas');assert.notEqual(bEntry,entry);
 await openRender(page,w);const ci=await page.evaluate(()=>RubikRenderFlow.state.cards.findIndex(c=>c.scope==='free'));assert.ok(ci>=0);
 await page.locator('#renderFlowCapture-'+ci).scrollIntoViewIfNeeded();await page.locator('#renderFlowCapture-'+ci).click();await idle(page);
 await page.locator('#renderFlowExterior').check();await page.locator('#renderFlowFacadeCompare').waitFor();const o5=await facadeOut(page);assert.equal(o5.approval,'pending');assert.equal(o5.checked,0,'el edificio no hereda la aprobación del local');
 await approveAll(page);await page.locator('#renderFlowFacadeAdd').click();await page.waitForFunction(()=>document.querySelector('#renderFlowFacade')?.dataset.lastPiece);
 const bid=await page.locator('#renderFlowFacade').getAttribute('data-last-piece');
 const bp=await page.evaluate(([e,i])=>JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1'))[e].pieces.find(x=>x.id===i),[bEntry,bid]);
 assert.equal(bp.levelId,ground,'la pieza guarda la planta del edificio');assert.equal(bp.levelName,lvl.levelName);
 assert.equal(bp.source.captureId,(await page.evaluate(()=>RubikRenderFlow.state.capture.aiKey)).split('|').at(-1));assert.equal(bp.source.resultId,null,'sin variante: solo la vista del modelo');
 await page.keyboard.press('Escape');
 // Another project starts with its own review: nothing ticked for its façade.
 await newProject(page,'Otro proyecto · G7');await openRender(page);const fj=await facadeCard(page);await capture(page,fj);
 const o4=await facadeOut(page);assert.equal(o4.approval,'pending');assert.equal(o4.checked,0,'otro proyecto no hereda la aprobación');
 assert.ok(!o4.output.includes(entry),'la salida es de su propio proyecto');
 assert.deepEqual(w.errors,[]);await ctx.close();
});

// The three G7 routes of the final review on emulated mobile and in English (QA_ALL adds desktop EN and mobile ES, as in
// the joint delivery): P5 keeps its destination while the board becomes an image and another project opens; Render opened
// again while the previous close is still returning the viewer to 2D shows a working gallery; a new façade capture leaves
// the seven checks pending for the new image.
const VIEWS=[{width:390,height:844,lang:'en',tag:'movil-en',mobile:true}];
if(process.env.QA_ALL)VIEWS.push({width:1440,height:900,lang:'en',tag:'escritorio-en'},{width:390,height:844,lang:'es',tag:'movil-es',mobile:true});
const press=async(l,mobile)=>{await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();};
for(const vp of VIEWS)
test('G7 · '+vp.tag+' · destino de la paleta, reapertura de Render y comprobaciones de la fachada nueva',{timeout:420000},async()=>{
 const ctx=await env.browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:!!vp.mobile,hasTouch:!!vp.mobile});
 const page=await ctx.newPage();const w=K.watch?K.watch(page,env.base):{errors:[],external:[]};page.setDefaultTimeout(30000);
 try{
  await page.goto(env.base);await ready(page);if(vp.lang!=='es')await page.evaluate(l=>setLang(l),vp.lang);
  // 1 · Palette: the board is being encoded when the professional closes P5 and opens B.
  const A=await page.evaluate(()=>FloorPlanApp.entryId);
  await page.locator('#projectsBtn').click();await page.locator('#projectsDialog[open]').waitFor();await page.fill('#projectName','Proyecto B · '+vp.tag);await page.click('#projectCreate');
  await page.waitForFunction(a=>FloorPlanApp.entryId!==a,A);if(await page.locator('#projectsDialog').evaluate(d=>d.open))await page.keyboard.press('Escape');
  const B=await page.evaluate(()=>FloorPlanApp.entryId);
  await page.evaluate(f=>FloorPlanDeliveryPiecesUI.add(eval(f)('Paleta de B','#1f6f8b')),PALETTE);const before=await stored(page,B);assert.equal(before.length,1);
  assert.ok(await page.evaluate(a=>FloorPlanApp.openEntry(a),A));
  await openMoodboard(page);const d=page.locator('#moodboardDialog');
  await d.locator('#paletteFile').setInputFiles({name:'referencia.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(REFERENCE),'base64')});await d.locator('#paletteCanvas').waitFor();
  await d.locator('[data-sample-include="0"]').check();await d.locator('[data-sample-name="0"]').fill(vp.lang==='es'?'Muestra de A':'Sample of A');
  await press(d.locator('#palettePreviewBtn'),vp.mobile);await d.locator('#palettePreview').waitFor();
  await page.evaluate(()=>{const board=FloorPlanPaletteReferenceUI.state.board,original=board.toBlob;
   board.toBlob=function(cb,...a){window.__releaseP5=()=>original.call(this,cb,...a);};
   const b=document.querySelector('#paletteAdd'),h=b.onclick;b.onclick=function(e){window.__p5Done=h.call(this,e);};});
  await press(d.locator('#paletteAdd'),vp.mobile);await page.waitForFunction(()=>window.__releaseP5);
  await page.keyboard.press('Escape');assert.ok(await page.evaluate(b=>FloorPlanApp.openEntry(b),B));
  await page.evaluate(()=>{window.__releaseP5();return window.__p5Done;});
  assert.deepEqual(await stored(page,B),before,'la entrega de B queda intacta');
  assert.equal((await stored(page,A)).length,0,'A no recibe una paleta a medias');
  assert.match(await page.locator('#toast').innerText(),vp.lang==='es'?/otro proyecto/:/another project/i);
  // 2 · Render: close, and open again while the viewer is still returning to 2D.
  assert.ok(await page.evaluate(a=>FloorPlanApp.openEntry(a),A));
  await openRender(page,w);
  await page.evaluate(()=>{const original=View3D.exit;View3D.exit=async function(...a){View3D.exit=original;await new Promise(r=>{window.__releaseRenderExit=r;});return original.apply(this,a);};});
  await press(page.locator('#renderFlowClose'),vp.mobile);await page.waitForFunction(()=>window.__releaseRenderExit);
  await (await accion(page,'#professionalWorkspace [data-route="render-flow"]')).click();
  assert.equal(await page.locator('#renderFlowDialog').evaluate(x=>x.open),false,'la apertura espera al retorno anterior');
  await page.evaluate(()=>window.__releaseRenderExit());
  await page.locator('#renderFlowCamera').waitFor();await idle(page);
  const st=await page.evaluate(()=>({viewMode:FloorPlanApp.viewMode,cards:RubikRenderFlow.state.cards.length,loading:!!document.querySelector('#renderFlowDialog .render-flow-loading')}));
  assert.equal(st.viewMode,'3d');assert.ok(st.cards>1,'galería con tarjetas');assert.equal(st.loading,false,'no se queda en «Abriendo la vista 3D…»');
  // 3 · Façade: approve one capture, capture again → the checks belong to the new image.
  const fi=await facadeCard(page);
  await press(page.locator('#renderFlowCapture-'+fi),vp.mobile);await idle(page);await page.locator('#renderFlowFacade').waitFor();
  const checks=page.locator('[data-facade-check]');for(let i=0;i<7;i++)await press(checks.nth(i),vp.mobile);
  const o1=await facadeOut(page);assert.equal(o1.approval,'approved');assert.equal(await page.locator('#renderFlowFacadeAdd').isDisabled(),false);
  await press(page.locator('#renderFlowCapture-'+fi),vp.mobile);await idle(page);await page.locator('#renderFlowFacade').waitFor();
  const o2=await facadeOut(page);assert.notEqual(o2.output,o1.output,'captura nueva');assert.equal(o2.approval,'pending');assert.equal(o2.checked,0);
  assert.equal(await page.locator('#renderFlowFacadeAdd').isDisabled(),true,'«Aprobar y añadir» espera las comprobaciones de la imagen nueva');
  await page.locator('#renderFlowFacade').scrollIntoViewIfNeeded();await shot(page,'g7-matriz-'+vp.tag+'-fachada-recaptura');
  const text=await page.locator('#renderFlowDialog').innerText();assert.ok(!/[\u3400-\u9fff\uf900-\ufaff]/.test(text),'sin chino visible');
  await press(page.locator('#renderFlowClose'),vp.mobile);await page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring);
  assert.equal(await page.evaluate(()=>FloorPlanApp.viewMode),'2d');
  assert.deepEqual(w.errors,[]);
 }finally{await ctx.close();}
});
