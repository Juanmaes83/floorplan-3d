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
 await page.locator(`#dcPieces [data-piece-id="${id}"][data-status="stale"]`).waitFor();await shot(page,'g7-2-d3-pieza-pendiente');
 await page.locator(`#dcPieces [data-piece-keep="${id}"]`).click();
 await page.waitForSelector(`#dcPieces [data-piece-id="${id}"][data-status="ok"]`);
 p=await page.evaluate(([e,i])=>JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1'))[e].pieces.find(x=>x.id===i),[entry,id]);
 assert.deepEqual([p.versionCode,p.verifiedVersion],[v1,v3],'«Mantener» después de añadir conserva la versión de origen');
 assert.deepEqual(w.errors,[]);await ctx.close();
});
