'use strict';
// ENT-09 · Paleta desde una referencia → entrega al cliente, de punta a punta en el producto real (salón del piso de
// ejemplo). P5 · Material board: abrir una referencia, tomar una muestra tocando la imagen, nombrar, uso y nota, elegir,
// asociar una superficie de la biblioteca, ver el tablero (Paleta propuesta ≠ Acabados del proyecto) y «Añadir a la
// entrega». Cerrar y reabrir el proyecto → D3 · Cliente · Revisar el dossier la muestra en «Materiales y acabados» (y la
// copia que se imprime). El archivo HTML del cliente (P7) se abre SIN red, enseña el mismo tablero y devuelve una
// observación anclada a esa pieza, que el profesional importa. La referencia solo viaja si se marca; otro proyecto no
// ve la pieza. Escritorio ES y móvil EN (y al revés con QA_ALL=1).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const K=require('./ux07/kit.cjs'),{accion}=require('./helpers-perla-entregar.cjs');
const SHOTS=process.env.ENT_SHOTS||'';let env;
test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
const CJK=/[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const cases=[{width:1440,height:900,lang:'es',tag:'escritorio-es',ref:false},{width:390,height:844,lang:'en',tag:'movil-en',ref:true,mobile:true}];
if(process.env.QA_ALL)cases.push({width:1440,height:900,lang:'en',tag:'escritorio-en',ref:true},{width:390,height:844,lang:'es',tag:'movil-es',ref:false,mobile:true});
const T=(lang,es,en)=>lang==='es'?es:en;
async function ready(page){await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');}
async function shot(page,name){if(!SHOTS)return;await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,name+'.png')});}
async function openMoodboard(page){await page.locator('#workArea-deliver').click();const b=await accion(page,'#professionalWorkspace [data-route="moodboard"]');await b.scrollIntoViewIfNeeded();await b.click();await page.locator('#moodboardDialog #moodboardPreview').waitFor();}
async function openReview(page){await page.locator('#workArea-deliver').click();const b=await accion(page,'#professionalWorkspace [data-route="dossier"]');await b.scrollIntoViewIfNeeded();await b.click();
 await page.waitForSelector('#dossierDialog[open]');await page.selectOption('#dossierStyle','client');await page.locator('#dossierDialog [data-dc-step="review"]').click();await page.waitForSelector('#dossierDocument',{state:'visible'});}
for(const vp of cases)
test('ENT-09 paleta → entrega → cliente · '+vp.tag,{timeout:300000},async()=>{
 const ctx=await env.browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:!!vp.mobile,hasTouch:!!vp.mobile,acceptDownloads:true});
 const page=await ctx.newPage(),w=K.watch?K.watch(page,env.base):{errors:[],external:[]};page.setDefaultTimeout(30000);
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ent09-'));
 await page.goto(env.base);await ready(page);if(vp.lang!=='es')await page.evaluate(l=>setLang(l),vp.lang);
 const entry=await page.evaluate(()=>FloorPlanApp.entryId),before=await page.evaluate(()=>JSON.stringify(FloorPlanApp.project));
 // A reference photo of a living room (generated here: four materials and a gradient), sent through the real file input.
 const b64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=420;const x=c.getContext('2d');
  x.fillStyle='#ece6dc';x.fillRect(0,0,640,260);x.fillStyle='#b98f62';x.fillRect(0,260,640,160);x.fillStyle='#7f8f74';x.fillRect(60,120,250,150);x.fillStyle='#2f3337';x.fillRect(420,40,120,200);
  const g=x.createLinearGradient(0,0,640,0);g.addColorStop(0,'rgba(255,255,255,.0)');g.addColorStop(1,'rgba(255,255,255,.12)');x.fillStyle=g;x.fillRect(0,0,640,420);return c.toDataURL('image/jpeg',.92).split(',')[1];});
 await openMoodboard(page);const d=page.locator('#moodboardDialog');
 assert.match(await d.locator('#paletteRefTitle').innerText(),T(vp.lang,/Paleta propuesta desde una referencia/,/Proposed palette from a reference/));
 const opened=page.waitForEvent('filechooser');
 await d.locator('#paletteOpen').click();
 await (await opened).setFiles({name:'referencia-salon.jpg',mimeType:'image/jpeg',buffer:Buffer.from(b64,'base64')});
 await d.locator('#paletteCanvas').waitFor();
 const suggested=await d.locator('.palette-sample').count();assert.ok(suggested>=3&&suggested<=6,'sugeridas: '+suggested);
 assert.equal(await d.locator('[data-sample-include]:checked').count(),0,'las sugerencias empiezan sin incluir: elige el profesional');
 assert.match(await d.locator('#paletteRoom').inputValue(),/Salón|Living/i,'la paleta es del salón');
 // Sample the sofa by touching the image (real click on the canvas).
 const box=await d.locator('#paletteCanvas').boundingBox();const at={x:box.width*(185/640),y:box.height*(195/420)};
 if(vp.mobile)await d.locator('#paletteCanvas').tap({position:at});else await d.locator('#paletteCanvas').click({position:at});
 const n=suggested;await d.locator(`[data-sample-name="${n}"]`).waitFor();
 {const got=(await d.locator(`.palette-sample[data-sample="${n}"] .palette-chip`).evaluate(e=>getComputedStyle(e).backgroundColor)).match(/\d+/g).map(Number);assert.ok([127,143,116].every((v,i)=>Math.abs(got[i]-v)<=12),'la muestra es el color tocado (con el velo del degradado): '+got);}
 assert.equal(await d.locator(`[data-sample-include="${n}"]`).isChecked(),true,'una muestra tomada a mano se incluye');
 await d.locator(`[data-sample-name="${n}"]`).fill(T(vp.lang,'Verde salvia','Sage green'));await d.locator(`[data-sample-use="${n}"]`).selectOption('textile');await d.locator(`[data-sample-note="${n}"]`).fill(T(vp.lang,'Tapicería del sofá, tejido mate','Sofa upholstery, matt fabric'));
 // Two suggestions: the floor (oak) and the wall, found by colour; the floor linked to a surface of the library.
 const colors=await d.locator('.palette-sample .palette-chip').evaluateAll(cs=>cs.map(c=>getComputedStyle(c).backgroundColor.match(/\d+/g).map(Number)));
 const near=(rgb)=>colors.map((c,i)=>({i,d:Math.hypot(c[0]-rgb[0],c[1]-rgb[1],c[2]-rgb[2])})).slice(0,n).sort((a,b)=>a.d-b.d)[0].i;
 const oak=near([185,143,98]),wall=near([236,230,220]);assert.notEqual(oak,wall);
 assert.match(await d.locator('#paletteStatus').innerText(),/1 de|1 of/);
 await d.locator(`[data-sample-include="${oak}"]`).check();await d.locator(`[data-sample-name="${oak}"]`).fill(T(vp.lang,'Roble natural','Natural oak'));await d.locator(`[data-sample-use="${oak}"]`).selectOption('floor');
 const surface=await d.locator(`[data-sample-product="${oak}"] option`).evaluateAll(os=>os.find(o=>o.value.startsWith('surface:'))?.value);assert.ok(surface,'la biblioteca de superficies está disponible');
 await d.locator(`[data-sample-product="${oak}"]`).selectOption(surface);
 await d.locator(`[data-sample-include="${wall}"]`).check();
 assert.match(await d.locator('#paletteStatus').innerText(),T(vp.lang,/Pon nombre/,/Name every/),'sin nombre no se puede entregar');
 assert.equal(await d.locator('#paletteAdd').isDisabled(),true);
 await d.locator(`[data-sample-name="${wall}"]`).fill(T(vp.lang,'Blanco roto','Off-white'));await d.locator(`[data-sample-use="${wall}"]`).selectOption('wall');
 if(vp.ref)await d.locator('#paletteIncludeRef').check();
 await d.locator('#palettePreviewBtn').click();await d.locator('#palettePreview').waitFor();
 assert.deepEqual(await d.locator('#palettePreview').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight];}),[1600,1100]);
 await shot(page,`ent09-p5-paleta-${vp.tag}`);
 await d.locator('#paletteAdd').click();await page.waitForFunction(()=>document.querySelector('#paletteRef')?.dataset.lastPiece);
 const pieceId=await d.locator('#paletteRef').getAttribute('data-last-piece');
 assert.match(await d.locator('#paletteStatus').innerText(),T(vp.lang,/Añadida a la entrega/,/Added to the delivery/));
 // Stored: the board (and the reference only when ticked); the project itself is untouched.
 const stored=await page.evaluate(e=>JSON.parse(localStorage.getItem('rubik-delivery-pieces-v1'))[e],entry);
 const piece=stored.pieces.find(p=>p.id===pieceId);assert.deepEqual(piece.images.map(i=>i.role),vp.ref?['board','reference']:['board']);
 assert.deepEqual(piece.swatches.map(s=>s.use).sort(),['floor','textile','wall']);assert.equal(piece.swatches.find(s=>s.use==='floor').product.source,'surface');
 assert.equal(await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before,'preparar la paleta no cambia el proyecto');
 await page.keyboard.press('Escape');
 // Close and reopen the project (new page load; same project from the local store).
 await page.reload();await ready(page);if(vp.lang!=='es')await page.evaluate(l=>setLang(l),vp.lang);assert.equal(await page.evaluate(()=>FloorPlanApp.entryId),entry);
 await openReview(page);
 await page.locator(`#dcPieces [data-piece-id="${pieceId}"]`).waitFor();assert.equal(await page.locator(`#dcPieces [data-piece-id="${pieceId}"]`).getAttribute('data-status'),'ok');
 const mat=page.locator('#dossierDocument .dossier-materials');await mat.locator('img').first().waitFor();
 assert.match(await mat.locator('h2').textContent(),T(vp.lang,/Materiales y acabados/,/Materials and finishes/));
 const matText=await mat.innerText();for(const s of T(vp.lang,['Verde salvia','Roble natural','Blanco roto'],['Sage green','Natural oak','Off-white']))assert.ok(matText.includes(s),s);
 assert.equal(await mat.locator('figure').count(),vp.ref?2:1);assert.ok(await mat.locator('img').first().evaluate(async i=>{await i.decode();return i.naturalWidth===1600;}));
 assert.ok(!CJK.test(await page.locator('#dossierDocument').innerText()),'sin chino visible en el dossier');
 await mat.scrollIntoViewIfNeeded();await shot(page,`ent09-d3-materiales-${vp.tag}`);
 // The printed copy (PDF): the same section in the print window.
 const popup=ctx.waitForEvent('page');await page.evaluate(()=>{const o=window.open;window.open=(...a)=>{const w=o(...a);if(w)w.print=()=>{w.document.body.dataset.printed='1';};return w;};});
 await page.locator('#dossierPrint').click();const pw=await popup;await pw.waitForFunction(()=>document.body?.dataset.printed==='1');
 assert.equal(await pw.locator('.dossier-materials [data-piece-id]').count(),1,'la copia impresa lleva la paleta');assert.ok(await pw.locator('.dossier-materials img').first().evaluate(i=>i.complete&&i.naturalWidth===1600));await pw.close();
 // P7 · the client's file, opened without any network.
 const out=await page.evaluate(async()=>{const o=await FloorPlanClientShare.build();return {html:o.html,bytes:o.bytes,pieces:o.pieces};});
 assert.deepEqual(out.pieces,[pieceId]);assert.ok(out.bytes<4*1024*1024,'cabe en el límite del enlace: '+out.bytes);
 const file=path.join(dir,'cliente.html');await fs.writeFile(file,out.html);
 const client=await env.browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:!!vp.mobile,hasTouch:!!vp.mobile,acceptDownloads:true,offline:true});
 const c=await client.newPage(),cerr=[];c.on('pageerror',e=>cerr.push(e.message));await c.goto('file://'+file);
 const cm=c.locator('.dossier-materials');assert.match(await cm.locator('h2').textContent(),T(vp.lang,/Materiales y acabados/,/Materials and finishes/));
 assert.ok(await cm.locator('img').first().evaluate(async i=>{await i.decode();return i.naturalWidth===1600&&i.src.startsWith('data:image/jpeg');}),'el mismo tablero, dentro del archivo');
 assert.ok(!CJK.test(await c.locator('body').innerText()),'sin chino visible en el archivo del cliente');
 const comment=cm.locator('.share-comment-view');assert.match(await comment.innerText(),T(vp.lang,/Comentar esta paleta/,/Comment on this palette/));
 await cm.scrollIntoViewIfNeeded();if(SHOTS)await c.screenshot({path:path.join(SHOTS,`ent09-cliente-materiales-${vp.tag}.png`)});
 await comment.click();const sel=c.locator('#shareAnchor');assert.equal(JSON.parse(await sel.inputValue()).viewId,'piece:'+pieceId);
 await c.locator('#shareText').fill(T(vp.lang,'Nos gusta el roble; ¿el verde puede ser algo más claro?','We like the oak; could the green be a little lighter?'));await c.locator('#shareAdd').click();
 if(SHOTS)await c.locator('#shareReview').screenshot({path:path.join(SHOTS,`ent09-cliente-observacion-${vp.tag}.png`)});
 const saved=c.waitForEvent('download');await c.locator('#shareSave').click();const jf=path.join(dir,'obs.json');await (await saved).saveAs(jf);
 const doc=JSON.parse(await fs.readFile(jf,'utf8'));assert.equal(doc.notes.length,1);assert.deepEqual(doc.notes[0].anchor,{kind:'view',viewId:'piece:'+pieceId,label:T(vp.lang,'Imagen: ','Image: ')+piece.title});
 assert.deepEqual(cerr,[]);await client.close();
 // The professional imports it: the observation names the palette.
 await page.locator('#dossierClose').click();await page.evaluate(()=>FloorPlanReviewUI.open());await page.locator('#reviewImportFile').setInputFiles(jf);
 const recv=page.locator('#reviewDialog .review-received').first();await recv.waitFor();assert.ok((await recv.innerText()).includes(piece.title),'la observación llega ligada a la paleta');
 await shot(page,`ent09-profesional-observacion-${vp.tag}`);await page.evaluate(()=>document.querySelector('#reviewDialog').close());
 // Another project never sees this piece.
 await page.locator('#projectsBtn').click();await page.locator('#projectsDialog[open]').waitFor();await page.fill('#projectName','Otro proyecto ENT09');await page.click('#projectCreate');await page.waitForFunction(e=>FloorPlanApp.entryId!==e,entry);
 assert.deepEqual(await page.evaluate(()=>FloorPlanDeliveryPiecesUI.list().map(p=>p.id)),[]);
 assert.deepEqual(w.errors,[]);assert.deepEqual(w.external,[]);await ctx.close();
});
