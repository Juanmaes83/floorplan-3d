'use strict';
// ENT-13 · Fachada o acceso → entrega al cliente, de punta a punta en el producto real. Un local comercial en planta baja
// (escaparate y puerta en la fachada principal) y unas oficinas (huecos en banda y acceso). Entregar → Render: la
// tarjeta de la fachada (cámara exterior a la altura de los ojos) → captura real del modelo → «Imagen con IA» con el
// PROVEEDOR SIMULADO (/api/render interceptado, modelo «simulado-prueba»; nunca un proveedor real) → comparar «Vista del
// modelo» y «Render orientativo» de la misma cámara, planta y revisión → las 7 comprobaciones → elegir qué ve el cliente
// → «Aprobar y añadir a la entrega». Reabrir el proyecto → D3 · Cliente · Revisar el dossier: «Fachada y acceso» primera
// en la galería → archivo del cliente SIN red → «Comentar esta fachada» con ancla piece:<id> → el profesional la importa.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const K=require('./ux07/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
const SHOTS=process.env.ENT_SHOTS||'';let env;
test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
const CJK=/[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const PNG=(()=>{const z=require('node:zlib'),w=64,h=36,raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++){raw[y*(w*3+1)]=0;for(let x=0;x<w;x++){const o=y*(w*3+1)+1+x*3;raw[o]=150+x;raw[o+1]=120+y;raw[o+2]=90;}}
 const crc=b=>{let c=~0;for(const v of b){c^=v;for(let k=0;k<8;k++)c=(c>>>1)^(0xedb88320&-(c&1));}return ~c>>>0;},chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;
 return 'data:image/png;base64,'+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',z.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64');})();
// Proyectos sintéticos de una planta: la fachada principal es la que más huecos reales tiene.
function building(base,kind){const p=structuredClone(base),office=kind==='office',W=office?16000:10000,D=office?9000:12000,src={method:'template',review:'unreviewed'};
 p.id='prj_ent13-'+kind;p.name=office?'Oficinas en planta baja':'Local comercial en planta baja';
 const pts=[[0,0],[W,0],[W,D],[0,D]];p.walls=pts.map((a,i)=>{const b=pts[(i+1)%4];return {id:`wal_${kind}-${i}`,start:{x:a[0],y:a[1]},end:{x:b[0],y:b[1]},thicknessMm:300,heightMm:office?3200:4000,structure:'load-bearing',status:'existing',source:src};});
 const front=`wal_${kind}-2`;
 p.openings=office?[0,1,2,3].map(i=>({id:'opn_office-w'+i,wallId:front,kind:'window',offsetMm:1200+i*3700,widthMm:2400,heightMm:1800,sillHeightMm:900,source:src})).concat([{id:'opn_office-door',wallId:front,kind:'door',offsetMm:7000,widthMm:1600,heightMm:2400,sillHeightMm:0,source:src}])
  :[{id:'opn_shop-window',wallId:front,kind:'window',offsetMm:1200,widthMm:5000,heightMm:2800,sillHeightMm:400,source:src},{id:'opn_shop-door',wallId:front,kind:'door',offsetMm:7000,widthMm:1600,heightMm:2700,sillHeightMm:0,source:src}];
 p.rooms=[{id:'rom_'+kind+'-main',name:office?'Oficina':'Tienda',polygon:pts.map(([x,y])=>({x,y})),floorMaterialId:base.rooms[0]?.floorMaterialId,countsTowardArea:true,source:src}];
 p.objects=[];p.measurements=[];return p;}
const cases=[
 {width:1440,height:900,lang:'es',tag:'local-escritorio-es',kind:'shop',framing:'shopfront',show:'both',ai:true},
 {width:390,height:844,lang:'en',tag:'local-movil-en',kind:'shop',framing:'access',show:'model',ai:false,mobile:true},
 {width:1440,height:900,lang:'en',tag:'oficina-escritorio-en',kind:'office',framing:'office',show:'render',ai:true}];
if(process.env.QA_ALL)cases.push({width:390,height:844,lang:'es',tag:'local-movil-es',kind:'shop',framing:'shopfront',show:'both',ai:true,mobile:true},{width:1440,height:900,lang:'es',tag:'oficina-escritorio-es',kind:'office',framing:'office',show:'both',ai:true});
const T=(lang,es,en)=>lang==='es'?es:en;
async function ready(page){await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');}
async function shot(page,name){if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});}
const press=async(l,mobile)=>{await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();};
const idle=page=>page.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:180000});
async function openRender(page){await page.locator('#workArea-deliver').click();const b=await accion(page,'#professionalWorkspace [data-route="render-flow"]');await b.scrollIntoViewIfNeeded();await b.click();await page.locator('#renderFlowCamera').waitFor();await idle(page);}
async function openReview(page){await page.locator('#workArea-deliver').click();const b=await accion(page,'#professionalWorkspace [data-route="dossier"]');await b.scrollIntoViewIfNeeded();await b.click();
 await page.waitForSelector('#dossierDialog[open]');await page.selectOption('#dossierStyle','client');await page.locator('#dossierDialog [data-dc-step="review"]').click();await page.waitForSelector('#dossierDocument',{state:'visible'});}
for(const vp of cases)
test('ENT-13 fachada → entrega → cliente · '+vp.tag,{timeout:420000},async()=>{
 const ctx=await env.browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:!!vp.mobile,hasTouch:!!vp.mobile,acceptDownloads:true});
 const page=await ctx.newPage(),w=K.watch?K.watch(page,env.base):{errors:[],external:[]};page.setDefaultTimeout(60000);
 // Proveedor simulado: nunca sale una petición real; se cuenta y se guarda lo que se le pide.
 const calls=[];await page.route('**/api/render',r=>{calls.push(JSON.parse(r.request().postData()||'{}'));return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({image:PNG,model:'simulado-prueba',style:'warm',scene:'facade',generatedAt:'2026-12-04T10:00:00Z'})});});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ent13-'));
 await page.goto(env.base);await ready(page);if(vp.lang!=='es')await page.evaluate(l=>setLang(l),vp.lang);
 await page.evaluate(([f,k])=>FloorPlanApp.importProject(eval(f)(FloorPlanApp.project,k)),[`(${building.toString()})`,vp.kind]);
 assert.equal(await page.evaluate(()=>FloorPlanApp.project.id),'prj_ent13-'+vp.kind);
 const entry=await page.evaluate(()=>FloorPlanApp.entryId),before=await page.evaluate(()=>JSON.stringify(FloorPlanApp.project));
 await openRender(page);
 // Las fachadas del modelo, con la principal (escaparate/acceso) primero.
 const cards=await page.evaluate(()=>RubikRenderFlow.state.cards.map(c=>({label:c.label,scope:c.scope,stopId:c.stopId})));
 const fi=cards.findIndex(c=>c.scope==='facade');assert.ok(fi>0,'hay tarjetas de fachada: '+JSON.stringify(cards));
 assert.equal(cards.filter(c=>c.scope==='facade').length,4);assert.match(cards[fi].label,T(vp.lang,/^Fachada [A-D]/,/^Façade [A-D]/));
 await press(page.locator('#renderFlowCapture-'+fi),vp.mobile);await idle(page);
 const st=await page.evaluate(()=>RubikRenderFlow.state);assert.equal(st.selected.scope,'facade');
 const box=page.locator('#renderFlowFacade');await box.waitFor();
 assert.match(await box.locator('#renderFlowFacadeTitle').innerText(),T(vp.lang,/Fachada y acceso para el cliente/,/Façade and access for the client/));
 await page.locator('#renderFlowFacadeNoRender').waitFor();
 // La captura es exterior: el muro con huecos ocupa la imagen (no un primer plano liso de pared).
 const variety=await page.evaluate(async()=>{const im=document.querySelector('#renderFlowFacadeCompare img');await im.decode();const c=document.createElement('canvas');c.width=64;c.height=36;const x=c.getContext('2d');x.drawImage(im,0,0,64,36);
  const d=x.getImageData(0,0,64,36).data,set=new Set();for(let i=0;i<d.length;i+=4)set.add((d[i]>>4)+'-'+(d[i+1]>>4)+'-'+(d[i+2]>>4));return set.size;});
 assert.ok(variety>12,'la captura de la fachada muestra el edificio, no un plano liso: '+variety);
 if(vp.ai){
  await press(page.locator('#renderFlow-output-ai'),vp.mobile);await idle(page);await press(page.locator('#renderFlowAIOpen'),vp.mobile);const ai=page.locator('#aiRenderDialog');await ai.waitFor();
  assert.equal(calls.length,0,'abrir el diálogo no pide nada al proveedor');
  await ai.locator('#aiRenderFacadeNote').waitFor();assert.equal(await ai.locator('#aiRenderFloor').isVisible(),false,'en fachada no se elige suelo');
  await ai.locator('#aiRenderAgree').check();await ai.locator('#aiRenderToken').fill('simulado-123');await press(ai.locator('#aiRenderGo'),vp.mobile);
  await page.waitForFunction(()=>FloorPlanAIRender.results.length===1);assert.equal(calls.length,1);
  assert.equal(calls[0].scene,'facade');assert.equal(calls[0].floor,undefined);assert.equal(calls[0].walls,undefined);
  await ai.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();await idle(page);
  await page.locator('#renderFlowFacadeCompare figure').nth(1).waitFor();
  const caps=await page.locator('#renderFlowFacadeCompare figcaption').allInnerTexts();
  assert.match(caps[0],T(vp.lang,/Vista del modelo/,/Model view/));assert.match(caps[1],T(vp.lang,/Render orientativo/,/Indicative render/));}
 else{assert.equal(await page.locator('#renderFlowFacadeShow-render').isDisabled(),true,'sin render no se puede elegir el render');assert.equal(calls.length,0);}
 await page.locator('#renderFlowFacadeFraming').selectOption(vp.framing);
 const caption=T(vp.lang,'Rótulo existente conservado; la acera y el escalón de acceso, como hoy.','Existing sign kept; the pavement and the entrance step as they are today.');
 await page.locator('#renderFlowFacadeCaption').fill(caption);
 const add=page.locator('#renderFlowFacadeAdd');assert.equal(await add.isDisabled(),true,'sin las comprobaciones no se aprueba');
 const checks=page.locator('[data-facade-check]');assert.equal(await checks.count(),7);
 for(let i=0;i<7;i++){if(i===6)assert.equal(await add.isDisabled(),true);await press(checks.nth(i),vp.mobile);}
 assert.equal(await add.isDisabled(),false);
 await press(page.locator('#renderFlowFacadeShow-'+vp.show),vp.mobile);assert.equal(await page.locator('#renderFlowFacadePriority').isChecked(),true);
 await box.scrollIntoViewIfNeeded();await shot(page,`ent13-render-fachada-${vp.tag}`);
 await press(add,vp.mobile);await page.waitForFunction(()=>document.querySelector('#renderFlowFacade')?.dataset.lastPiece);
 const pieceId=await box.getAttribute('data-last-piece');
 const stored=await page.evaluate(e=>JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1'))[e],entry),piece=stored.pieces.find(p=>p.id===pieceId);
 assert.equal(piece.kind,'facade');assert.equal(piece.framing,vp.framing);assert.equal(piece.priority,true);assert.equal(piece.show,vp.show);
 assert.ok(Object.values(piece.checks).every(Boolean));assert.deepEqual(piece.images.map(i=>i.role),vp.ai?['model-capture','render-provider']:['model-capture']);
 if(vp.ai){const r=piece.images.find(i=>i.role==='render-provider');assert.equal(r.model,'simulado-prueba');assert.equal(r.scene,'facade');}
 assert.ok(piece.images.every(i=>/^entrega\/[0-9a-f]{64}$/.test(i.ref)),'imágenes por hash en el almacén local');
 assert.equal(await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before,'preparar la fachada no cambia el proyecto');
 await page.keyboard.press('Escape');
 // Cerrar y reabrir el proyecto.
 await page.reload();await ready(page);if(vp.lang!=='es')await page.evaluate(l=>setLang(l),vp.lang);assert.equal(await page.evaluate(()=>FloorPlanApp.entryId),entry);
 await openReview(page);
 await page.locator(`#dcPieces [data-piece-id="${pieceId}"]`).waitFor();assert.equal(await page.locator(`#dcPieces [data-piece-id="${pieceId}"]`).getAttribute('data-status'),'ok');
 const views=page.locator('#dossierDocument .dossier-views');const fac=views.locator('.dossier-facade').first();await fac.locator('img').first().waitFor();
 assert.equal(await views.locator('figure, .dossier-facade').first().evaluate(n=>n.classList.contains('dossier-facade')),true,'«Fachada y acceso» va primero en la galería');
 assert.match(await fac.locator('h3').textContent(),T(vp.lang,/^Fachada y acceso/,/^Façade and access/));
 const roles=await fac.locator('figure').evaluateAll(fs=>fs.map(f=>f.dataset.role));
 assert.deepEqual(roles,{both:['model-capture','render-provider'],model:['model-capture'],render:['render-provider']}[vp.show]);
 const figText=await fac.innerText();if(roles.includes('model-capture'))assert.match(figText,T(vp.lang,/Vista del modelo/,/Model view/));if(roles.includes('render-provider'))assert.match(figText,T(vp.lang,/Render orientativo/,/Indicative render/));
 assert.ok(figText.includes(caption));assert.ok(!CJK.test(await page.locator('#dossierDocument').innerText()),'sin chino visible en el dossier');
 await fac.scrollIntoViewIfNeeded();await shot(page,`ent13-d3-fachada-${vp.tag}`);
 // P7 · el archivo del cliente, sin red.
 const out=await page.evaluate(async()=>{const o=await FloorPlanClientShare.build();return {html:o.html,bytes:o.bytes,pieces:o.pieces};});
 assert.deepEqual(out.pieces,[pieceId]);assert.ok(out.bytes<4*1024*1024,'cabe en el límite del enlace: '+out.bytes);
 const file=path.join(dir,'cliente.html');await fs.writeFile(file,out.html);
 const client=await env.browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:!!vp.mobile,hasTouch:!!vp.mobile,acceptDownloads:true,offline:true});
 const c=await client.newPage(),cerr=[];c.on('pageerror',e=>cerr.push(e.message));await c.goto('file://'+file);
 const cf=c.locator('.dossier-facade').first();assert.match(await cf.locator('h3').textContent(),T(vp.lang,/^Fachada y acceso/,/^Façade and access/));
 assert.equal(await c.locator('.dossier-views figure, .dossier-views .dossier-facade').first().evaluate(n=>n.classList.contains('dossier-facade')),true,'primera también en el archivo');
 assert.ok(await cf.locator('img').first().evaluate(async i=>{await i.decode();return i.naturalWidth>0&&i.src.startsWith('data:image/');}),'la imagen viaja dentro del archivo');
 assert.ok(!CJK.test(await c.locator('body').innerText()),'sin chino visible en el archivo del cliente');
 const comment=cf.locator('.share-comment-view');assert.match(await comment.innerText(),T(vp.lang,/Comentar esta fachada/,/Comment on this façade/));
 await cf.scrollIntoViewIfNeeded();if(SHOTS)await c.screenshot({path:path.join(SHOTS,`ent13-cliente-fachada-${vp.tag}.png`)});
 await press(comment,vp.mobile);const sel=c.locator('#shareAnchor');assert.equal(JSON.parse(await sel.inputValue()).viewId,'piece:'+pieceId);
 await c.locator('#shareText').fill(T(vp.lang,'El escaparate nos encaja; ¿podemos ver el rótulo en blanco?','The shop window works for us; can we see the sign in white?'));await press(c.locator('#shareAdd'),vp.mobile);
 const saved=c.waitForEvent('download');await press(c.locator('#shareSave'),vp.mobile);const jf=path.join(dir,'obs.json');await (await saved).saveAs(jf);
 const doc=JSON.parse(await fs.readFile(jf,'utf8'));assert.equal(doc.notes.length,1);assert.equal(doc.notes[0].anchor.viewId,'piece:'+pieceId);
 assert.deepEqual(cerr,[]);await client.close();
 await page.locator('#dossierClose').click();await page.evaluate(()=>FloorPlanReviewUI.open());await page.locator('#reviewImportFile').setInputFiles(jf);
 const recv=page.locator('#reviewDialog .review-received').first();await recv.waitFor();assert.ok((await recv.innerText()).includes(piece.title),'la observación llega ligada a la fachada');
 await shot(page,`ent13-profesional-observacion-${vp.tag}`);
 assert.deepEqual(w.errors,[]);assert.deepEqual(w.external,[]);await ctx.close();
});
