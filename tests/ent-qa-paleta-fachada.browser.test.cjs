'use strict';
// ENT-09 + ENT-13 · validación conjunta en UNA entrega (piso de ejemplo): paleta del salón (P5) y fachada del modelo
// (Render, proveedor SIMULADO) → D3 con «Fachada y acceso» primera y «Materiales y acabados» → archivo del cliente (copia
// enviada) y enlace P7 publicado por las funciones reales api/share.js y api/view.js sobre un almacén en memoria (sin red,
// con su límite de 4 MB) → cambio de revisión: las dos piezas quedan «pendientes de revisar» y salen de la entrega hasta
// «Mantener» → quitar una pieza → la copia enviada y el enlace ya publicado conservan su contenido → otro proyecto no las ve.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{Readable}=require('node:stream');
const K=require('./ux07/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
const Share=require('../api/share.js'),View=require('../api/view.js');
const SHOTS=process.env.ENT_SHOTS||'';let env;
test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
const CJK=/[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const SHARE='share-fixture-code-0123456789abcdef',ENV={BLOB_READ_WRITE_TOKEN:'vercel_blob_rw_Store42_secret',RUBIK_SHARE_TOKEN:SHARE,RUBIK_RENDER_TOKEN:'render-fixture-code-0123456789abcdef'},HOST='store42.public.blob.vercel-storage.com';
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const cases=[{width:1440,height:900,lang:'es',tag:'escritorio-es'},{width:390,height:844,lang:'en',tag:'movil-en',mobile:true}];
if(process.env.QA_ALL)cases.push({width:1440,height:900,lang:'en',tag:'escritorio-en'},{width:390,height:844,lang:'es',tag:'movil-es',mobile:true});
const T=(lang,es,en)=>lang==='es'?es:en;
function fakeRes(){return {statusCode:0,headers:{},body:'',setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(b){this.body=b;}};}
async function ready(page){await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');}
async function shot(page,name){if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});}
const press=async(l,mobile)=>{await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();};
const idle=page=>page.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:180000});
async function route(page,id){await page.locator('#workArea-deliver').click();const b=await accion(page,`#professionalWorkspace [data-route="${id}"]`);await b.scrollIntoViewIfNeeded();await b.click();}
async function openReview(page){await route(page,'dossier');await page.waitForSelector('#dossierDialog[open]');await page.selectOption('#dossierStyle','client');await page.locator('#dossierDialog [data-dc-step="review"]').click();await page.waitForSelector('#dossierDocument',{state:'visible'});}
const inDelivery=page=>page.evaluate(()=>FloorPlanDeliveryPiecesUI.client().pieces.map(x=>x.piece.id));
for(const vp of cases)
test('ENT-QA paleta + fachada en una entrega · '+vp.tag,{timeout:600000},async t=>{
 const ctx=await env.browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:!!vp.mobile,hasTouch:!!vp.mobile,acceptDownloads:true});
 // P7 real: api/share.js y api/view.js sobre un almacén Blob en memoria; /api/render simulado.
 const store=new Map(),uploads=[],ai=[];let n=0;
 const blobFetch=async(u,init)=>{if(init?.method==='PUT'){const p=new URL(u).pathname.replace(/\.(\w+)$/,`-r${++n}.$1`);store.set(p,{type:init.headers['x-content-type'],bytes:Buffer.from(init.body)});return {ok:true,status:200,json:async()=>({url:`https://${HOST}${p}`})};}
  const hit=store.get(new URL(u).pathname);return hit?{ok:true,status:200,text:async()=>hit.bytes.toString()}:{ok:false,status:404};};
 const base=env.base.endsWith('/')?env.base:env.base+'/';
 await ctx.route('**/*',async r=>{const req=r.request(),u=req.url();
  if(u.startsWith(base+'api/render')){ai.push(JSON.parse(req.postData()||'{}'));return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({image:PNG,model:'simulado-prueba',style:'warm',scene:'facade',generatedAt:'2026-12-04T10:00:00Z'})});}
  if(u.startsWith(base+'api/share')){const body=req.postDataBuffer()||Buffer.alloc(0),stream=Readable.from([body]);stream.method=req.method();stream.headers=await req.allHeaders();stream.headers.host??=new URL(base).host;uploads.push({kind:stream.headers['x-rubik-share-kind'],bytes:body.length});
   const out=fakeRes();await Share.handler(stream,out,{env:ENV,fetchImpl:blobFetch});return r.fulfill({status:out.statusCode,headers:out.headers,body:out.body});}
  if(u.startsWith(base+'api/view')){const out=fakeRes();await View.handler({method:'GET',url:u.slice(base.length-1)},out,{env:ENV,fetchImpl:blobFetch});return r.fulfill({status:out.statusCode,headers:out.headers,body:out.body});}
  if(u.startsWith(`https://${HOST}/`)){const hit=store.get(new URL(u).pathname);return hit?r.fulfill({status:200,contentType:hit.type,body:hit.bytes}):r.fulfill({status:404,body:''});}
  return r.fallback();});
 const page=await ctx.newPage(),w=K.watch?K.watch(page,env.base):{errors:[],external:[]};page.setDefaultTimeout(60000);
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'entqa-'));
 await page.goto(env.base);await ready(page);if(vp.lang!=='es')await page.evaluate(l=>setLang(l),vp.lang);
 const entry=await page.evaluate(()=>FloorPlanApp.entryId);
 // 1 · P5: una paleta del salón (dos muestras de la referencia, con nombre y uso).
 const b64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=420;const x=c.getContext('2d');x.fillStyle='#ece6dc';x.fillRect(0,0,640,260);x.fillStyle='#b98f62';x.fillRect(0,260,640,160);x.fillStyle='#7f8f74';x.fillRect(60,120,250,150);return c.toDataURL('image/jpeg',.92).split(',')[1];});
 await route(page,'moodboard');const d=page.locator('#moodboardDialog');await d.locator('#moodboardPreview').waitFor();
 await d.locator('#paletteFile').setInputFiles({name:'referencia.jpg',mimeType:'image/jpeg',buffer:Buffer.from(b64,'base64')});await d.locator('#paletteCanvas').waitFor();
 for(const [i,name,use] of [[0,T(vp.lang,'Muestra uno','Sample one'),'wall'],[1,T(vp.lang,'Muestra dos','Sample two'),'floor']]){await d.locator(`[data-sample-include="${i}"]`).check();await d.locator(`[data-sample-name="${i}"]`).fill(name);await d.locator(`[data-sample-use="${i}"]`).selectOption(use);}
 await press(d.locator('#palettePreviewBtn'),vp.mobile);await d.locator('#palettePreview').waitFor();await press(d.locator('#paletteAdd'),vp.mobile);
 await page.waitForFunction(()=>document.querySelector('#paletteRef')?.dataset.lastPiece);const palette=await d.locator('#paletteRef').getAttribute('data-last-piece');await page.keyboard.press('Escape');
 // 2 · Render: la fachada principal del piso, captura real + render simulado, comprobada y aprobada.
 await route(page,'render-flow');await page.locator('#renderFlowCamera').waitFor();await idle(page);
 const fi=await page.evaluate(()=>RubikRenderFlow.state.cards.findIndex(c=>c.scope==='facade'));assert.ok(fi>0,'el piso de ejemplo tiene fachadas');
 await press(page.locator('#renderFlowCapture-'+fi),vp.mobile);await idle(page);
 await press(page.locator('#renderFlow-output-ai'),vp.mobile);await idle(page);await press(page.locator('#renderFlowAIOpen'),vp.mobile);const aid=page.locator('#aiRenderDialog');await aid.waitFor();
 await aid.locator('#aiRenderAgree').check();await aid.locator('#aiRenderToken').fill('simulado-123');await press(aid.locator('#aiRenderGo'),vp.mobile);await page.waitForFunction(()=>FloorPlanAIRender.results.length===1);
 assert.equal(ai.length,1);assert.equal(ai[0].scene,'facade');await aid.locator('#aiRenderClose').click();await page.locator('#renderFlowDialog[open]').waitFor();await idle(page);
 await page.locator('#renderFlowFacadeCompare figure').nth(1).waitFor();
 const checks=page.locator('[data-facade-check]');for(let i=0;i<7;i++)await press(checks.nth(i),vp.mobile);
 await press(page.locator('#renderFlowFacadeAdd'),vp.mobile);await page.waitForFunction(()=>document.querySelector('#renderFlowFacade')?.dataset.lastPiece);
 const facade=await page.locator('#renderFlowFacade').getAttribute('data-last-piece');await page.keyboard.press('Escape');
 // 3 · Una sola entrega con las dos piezas: la fachada primero en la galería y la paleta en «Materiales y acabados».
 await page.reload();await ready(page);if(vp.lang!=='es')await page.evaluate(l=>setLang(l),vp.lang);assert.equal(await page.evaluate(()=>FloorPlanApp.entryId),entry);
 await openReview(page);await page.locator(`#dcPieces [data-piece-id="${facade}"]`).waitFor();
 assert.deepEqual(await page.locator('#dcPieces [data-piece-id]').evaluateAll(l=>l.map(x=>x.dataset.status)),['ok','ok']);
 const doc=page.locator('#dossierDocument');await doc.locator('.dossier-facade img').first().waitFor();
 assert.equal(await doc.locator('.dossier-views figure, .dossier-views .dossier-facade').first().evaluate(n=>n.dataset.pieceId),facade,'«Fachada y acceso» primera en la galería');
 assert.equal(await doc.locator(`.dossier-materials [data-piece-id="${palette}"]`).count(),1);assert.ok(!CJK.test(await doc.innerText()));
 await doc.locator(".dossier-facade").first().evaluate(async n=>{for(const i of n.querySelectorAll("img"))await i.decode().catch(()=>{});n.scrollIntoView({block:"start"});});await shot(page,`entqa-d3-dos-piezas-${vp.tag}`);
 await doc.locator(`.dossier-materials [data-piece-id="${palette}"]`).evaluate(n=>n.scrollIntoView({block:"start"}));await shot(page,`entqa-d3-paleta-${vp.tag}`);
 const sent=await page.evaluate(async()=>{const o=await FloorPlanClientShare.build();return {html:o.html,bytes:o.bytes,pieces:o.pieces};});
 assert.deepEqual([...sent.pieces].sort(),[facade,palette].sort());assert.ok(sent.bytes<4*1024*1024,'cabe en el enlace: '+sent.bytes);
 const sentFile=path.join(dir,'enviado.html');await fs.writeFile(sentFile,sent.html);
 if(process.env.ENT_FILES){await fs.mkdir(process.env.ENT_FILES,{recursive:true});await fs.writeFile(path.join(process.env.ENT_FILES,`entrega-ejemplo-paleta-fachada-${vp.tag}.html`),sent.html);}
 // 4 · P7: publicar el enlace (funciones reales) y abrirlo: las dos piezas, con sus botones de comentario.
 await page.locator('#dossierClose').click();await page.evaluate(()=>FloorPlanShareLink.open());const sl=page.locator('#shareLinkDialog');await sl.waitFor();
 await sl.locator('#shareLinkAgree').check();await sl.locator('#shareLinkToken').fill(SHARE);await press(sl.locator('#shareLinkGo'),vp.mobile);await sl.locator('#shareLinkUrl').waitFor({timeout:120000});
 const link=await sl.locator('#shareLinkUrl').inputValue();assert.deepEqual(uploads.map(u=>u.kind),['html']);assert.ok(uploads[0].bytes<=4*1024*1024);
 const viewer=await ctx.newPage();await viewer.goto(link);
 assert.equal(await viewer.locator(`.dossier-facade[data-piece-id="${facade}"]`).count(),1);assert.equal(await viewer.locator(`.dossier-materials [data-piece-id="${palette}"]`).count(),1);
 assert.match(await viewer.locator(`.dossier-facade[data-piece-id="${facade}"] .share-comment-view`).innerText(),T(vp.lang,/Comentar esta fachada/,/Comment on this façade/));
 assert.match(await viewer.locator(`.dossier-materials .share-comment-view`).innerText(),T(vp.lang,/Comentar esta paleta/,/Comment on this palette/));
 assert.ok(!CJK.test(await viewer.locator('body').innerText()));if(SHOTS)await viewer.screenshot({path:path.join(SHOTS,`entqa-enlace-p7-${vp.tag}.png`)});await viewer.close();
 // 4b · Límite del enlace: una entrega de más de 4 MB no se sube y se dice por qué.
 await sl.locator('#shareLinkClose').click().catch(()=>page.keyboard.press('Escape'));
 await page.evaluate(()=>{const b=FloorPlanClientShare.build;window.__entqaBuild=b;FloorPlanClientShare.build=async o=>{const r=await b(o);r.html+='<!--'+'x'.repeat(4*1024*1024)+'-->';r.bytes=new Blob([r.html]).size;return r;};});
 const nUp=uploads.length;await page.evaluate(()=>FloorPlanShareLink.open());await sl.waitFor();await sl.locator('#shareLinkAgree').check();await sl.locator('#shareLinkToken').fill(SHARE);await press(sl.locator('#shareLinkGo'),vp.mobile);
 await page.waitForFunction(()=>/4 MB|MB/.test(document.querySelector('#shareLinkStatus')?.textContent||''));assert.equal(uploads.length,nUp,'nada se sube por encima del límite');
 const limitMsg=await sl.locator('#shareLinkStatus').innerText();
 await page.evaluate(()=>{FloorPlanClientShare.build=window.__entqaBuild;});await sl.locator('#shareLinkClose').click().catch(()=>page.keyboard.press('Escape'));
 // 5 · Cambio de revisión: las piezas quedan pendientes y salen de la entrega; «Mantener» devuelve la paleta.
 await page.evaluate(()=>FloorPlanApp.applyExtension(p=>{const q=structuredClone(p);q.walls[0].thicknessMm+=10;return {ok:true,project:q};}));
 assert.deepEqual(await inDelivery(page),[],'una revisión nueva saca de la entrega lo preparado sobre la anterior');
 await openReview(page);await page.locator(`#dcPieces [data-piece-id="${palette}"]`).waitFor();
 assert.deepEqual(await page.locator('#dcPieces [data-piece-id]').evaluateAll(l=>l.map(x=>x.dataset.status)),['stale','stale']);
 assert.equal(await page.locator('#dossierDocument .dossier-facade, #dossierDocument .dossier-materials').count(),0);
 await page.locator('#dcPieces').scrollIntoViewIfNeeded();await shot(page,`entqa-d3-revision-${vp.tag}`);
 await press(page.locator(`#dcPieces [data-piece-id="${palette}"] [data-piece-keep]`),vp.mobile);
 await page.waitForFunction(p=>document.querySelector(`#dcPieces [data-piece-id="${p}"]`)?.dataset.status==='ok',palette);
 assert.deepEqual(await inDelivery(page),[palette]);await page.locator(`#dossierDocument .dossier-materials [data-piece-id="${palette}"]`).waitFor();
 // 6 · Quitar la paleta: desaparece de la entrega; la copia ya enviada y el enlace publicado no cambian.
 await press(page.locator(`#dcPieces [data-piece-id="${palette}"] [data-piece-remove]`),vp.mobile);
 await page.waitForFunction(p=>!document.querySelector(`#dcPieces [data-piece-id="${p}"]`),palette);assert.deepEqual(await inDelivery(page),[]);
 assert.equal(await page.locator('#dossierDocument .dossier-materials').count(),0);
 const sentAgain=await fs.readFile(sentFile,'utf8');assert.equal(sentAgain,sent.html);
 const client=await env.browser.newContext({viewport:{width:vp.width,height:vp.height},offline:true});const c=await client.newPage();await c.goto('file://'+sentFile);
 assert.equal(await c.locator(`.dossier-materials [data-piece-id="${palette}"]`).count(),1,'la copia enviada conserva la paleta');assert.equal(await c.locator(`.dossier-facade[data-piece-id="${facade}"]`).count(),1);await client.close();
 const v2=await ctx.newPage();await v2.goto(link);assert.equal(await v2.locator(`.dossier-materials [data-piece-id="${palette}"]`).count(),1,'el enlace ya publicado conserva su contenido');await v2.close();
 // 7 · Otro proyecto no ve estas piezas.
 await page.locator('#dossierClose').click();await page.locator('#projectsBtn').click();await page.locator('#projectsDialog[open]').waitFor();await page.fill('#projectName','Otro proyecto ENTQA');await page.click('#projectCreate');
 await page.waitForFunction(e=>FloorPlanApp.entryId!==e,entry);assert.deepEqual(await page.evaluate(()=>FloorPlanDeliveryPiecesUI.list().map(p=>p.id)),[]);
 t.diagnostic(`${vp.tag}: entrega con dos piezas ${sent.bytes} bytes (límite 4194304); mensaje de límite: ${limitMsg.replace(/\s+/g,' ').slice(0,160)}`);
 assert.deepEqual(w.errors,[]);assert.deepEqual(w.external,[]);await ctx.close();
});
