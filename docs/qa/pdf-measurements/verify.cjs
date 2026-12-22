'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const K = require('../../../tests/ux07/kit.cjs');

const fixtures = process.env.PDF_MEASURE_FIXTURES;
const output = process.env.PDF_MEASURE_OUTPUT;
const authority = process.env.PDF_MEASURE_AUTHORITY === '1';
const mobile = process.env.PDF_MEASURE_MOBILE === '1';
const engine = process.env.PDF_MEASURE_BROWSER || 'chromium';
const projectReady = page => page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true');
const status = (page, message) => page.waitForFunction(s => document.querySelector('#pdfMeasurementStatus').textContent.includes(s), message);
const digest = data => createHash('sha256').update(data).digest('hex');
const names = {first:'expediente-r1.pdf', second:'expediente-r2.pdf'};

async function openMeasurements(page) {
  await page.locator('#workArea-analyze').click();
  await page.locator('[data-route="pdf-measurement"]').click();
  await page.locator('#pdfMeasurementDialog[open]').waitFor();
}

async function trace(page, points, metres) {
  const overlay = page.locator('#pdfMeasurementSheet');
  await overlay.scrollIntoViewIfNeeded();
  const screen = await overlay.evaluate((svg, coords) => coords.map(point => {
    const p = new DOMPoint(...point).matrixTransform(svg.getScreenCTM());
    return [p.x,p.y];
  }), points);
  for (const [x,y] of screen) {
    if(mobile) await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
  }
  if(metres) await page.locator('#pdfMeasurementMetres').fill(String(metres));
  await page.locator('#pdfMeasurementFinish').click();
}

async function area(page, width) {
  const right=110+width*60;
  await trace(page,[[110,112],[right,112]],width);
  await trace(page,[[80,142],[80,322]],3);
  await trace(page,[[110,142],[right,142],[right,322],[110,322]]);
  await page.locator('#pdfMeasurementTool').selectOption('hole');
  await trace(page,[[170,202],[230,202],[230,262],[170,262]]);
  await page.locator('#pdfMeasurementFinish').click();
  await status(page,'Medición guardada');
}

async function attach(page, name) {
  await page.locator('#pdfMeasurementAttach:enabled').waitFor();
  await page.locator('#pdfMeasurementFile').setInputFiles(path.join(fixtures,name));
  await status(page,'PDF guardado');
}

async function selectRevision(page, hash, number) {
  await page.locator('#pdfMeasurementRevision').selectOption(hash);
  await status(page,'R'+number+' · Hoja 1');
}

async function snapshot(page,id) {
  return page.evaluate(id => {
    const {budget} = FloorPlanBudgetUI.current();
    const item = budget.items.find(i => i.id === id);
    return {entry:FloorPlanApp.entryId, project:FloorPlanApp.project.id, item,
      net:item && FloorPlanBudget.calculateItem(item,budget.taxRatePercent).subtotalNet,
      ledger:FloorPlanPdfMeasurements.read(FloorPlanApp.project)};
  },id);
}

async function confirm(page, key) {
  await page.locator('#pdfMeasurementItem').selectOption(key);
  if(key === 'new') await page.locator('#pdfMeasurementItemName').fill('Pavimento medido sobre plano');
  await page.locator('#pdfMeasurementApply').click();
  await status(page,'Cantidad vinculada');
}

async function main() {
  assert(fixtures && output, 'Set PDF_MEASURE_FIXTURES and PDF_MEASURE_OUTPUT');
  const hashes = {};
  for (const [key,name] of Object.entries(names)) hashes[key] = digest(await fs.readFile(path.join(fixtures,name)));
  await fs.mkdir(output,{recursive:true});
  const env = await K.start({authority});
  let browser = env.browser;
  if(engine !== 'chromium') {
    try { browser = await require('playwright')[engine].launch({executablePath:process.env.PDF_MEASURE_BROWSER_EXE}); }
    catch(error) { await env.stop(); throw error; }
  }
  const viewport = mobile ? {width:390,height:844} : {width:1440,height:900};
  let ctx, page, watch;
  try {
    ctx = await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,acceptDownloads:true,
      ...(process.env.PDF_MEASURE_RECORD === '1' ? {recordVideo:{dir:output,size:viewport}} : {})});
    // La ventana impresa llama sola a print(); el PDF lo genera esta prueba y dos impresiones a la vez no caben.
    await ctx.addInitScript(()=>{window.print=()=>{window.__prints=(window.__prints||0)+1;};});
    page = await ctx.newPage(); watch = K.watch(page,env.base);
    page.setDefaultTimeout(15000);
    await page.goto(env.base); await projectReady(page);
    if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');
    await openMeasurements(page);
    await attach(page,names.first);
    await page.locator('#pdfMeasurementPage').selectOption('2');
    await status(page,'Hoja 2');
    assert.equal(await page.locator('#pdfMeasurementTool').inputValue(),'primary');
    await page.locator('#pdfMeasurementPage').selectOption('1');
    await status(page,'Hoja 1');
    await area(page,4);
    await confirm(page,'new');
    const id = (await snapshot(page)).ledger.bindings[0].itemId;
    await page.screenshot({path:path.join(output,'01-hoja-r1.png')});
    const r1 = await snapshot(page,id);
    assert.equal(r1.item.quantity.value,11);
    assert.equal(r1.item.quantity.source.pdf.hash,hashes.first);
    await page.locator('#pdfMeasurementBudget').click();
    const budget = page.locator('#budgetDialog[open]');
    const row = budget.locator('tr[data-item="'+id+'"]');
    await row.locator('[data-field="price"]').fill('25');
    await row.locator('[data-field="price"]').press('Tab');
    await row.locator('[data-field="review"]').check();
    const r1Priced=await snapshot(page,id);
    assert.equal(r1Priced.item.review.status,'reviewed');
    assert.equal(r1Priced.net,275);
    await row.getByRole('button',{name:'Ver medición de origen'}).click();
    await status(page,'R1 · Hoja 1');
    await attach(page,names.second);
    assert.equal((await snapshot(page,id)).item.quantity.source.pdf.hash,hashes.first);
    await page.locator('#pdfComparisonOpen').click();
    const compare = page.locator('#pdfComparisonDialog[open]');
    const confirmAlignment = compare.locator('#pdfComparisonAligned');
    const runCompare = compare.locator('#pdfComparisonRun');
    assert.equal(await runCompare.isDisabled(),true);
    await confirmAlignment.check();
    await runCompare.click();
    assert.match(await compare.locator('#pdfComparisonResults').innerText(),/11 m².*Revisar medición/);
    const beforeSave=await snapshot(page,id);
    assert.deepEqual(beforeSave.item,r1Priced.item);
    assert.equal(beforeSave.ledger.comparisons,undefined,'confirmation alone does not persist');
    assert.equal(await compare.evaluate(d => d.scrollWidth <= d.clientWidth + 1),true);
    const zoomSheets = compare.locator('#pdfComparisonZoom');
    await zoomSheets.click();
    assert.equal(await compare.locator('.pdfm-comparison-frame').first().evaluate(f => f.scrollWidth > f.clientWidth),true);
    await zoomSheets.click();
    await compare.locator('#pdfComparisonTitle').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,'03-comparacion-r1-r2.png')});
    await compare.locator('#pdfComparisonSave').click();
    await status(page,'Comparación guardada');
    assert.equal((await snapshot(page,id)).net,275);
    await page.reload(); await projectReady(page);
    if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');
    await openMeasurements(page);
    await status(page,'R2 · Hoja 1');
    await page.locator('#pdfMeasurementBudget').click();
    assert.match(await row.locator('[data-pdf-comparison-notice]').innerText(),/Revisar medición · R2 · Hoja 1/);
    await page.screenshot({path:path.join(output,'04-aviso-en-presupuesto.png')});
    const oldAfterReload=await snapshot(page,id);
    assert.deepEqual(oldAfterReload.item,r1Priced.item,'the notice preserves the active quantity, price, price review and source');
    assert.equal(oldAfterReload.ledger.comparisons.length,1);
    assert.deepEqual(oldAfterReload.ledger.comparisons[0],{before:{hash:hashes.first,page:1},after:{hash:hashes.second,page:1},
      method:'visible-ink-v1',affected:[r1Priced.item.quantity.source.pdf.measurementId]});
    await row.getByRole('button',{name:'Ver medición de origen'}).click();
    await status(page,'R1 · Hoja 1');
    await page.locator('#pdfComparisonOpen').click();
    await compare.locator('#pdfComparisonBeforeRevision').selectOption(hashes.second);
    assert.equal(await runCompare.isDisabled(),true);
    assert.match(await compare.locator('#pdfComparisonStatus').innerText(),/Elige dos revisiones en orden/);
    await page.keyboard.press('Escape');
    assert.deepEqual((await snapshot(page,id)).ledger.comparisons,oldAfterReload.ledger.comparisons);
    await selectRevision(page,hashes.first,1);
    assert.equal(await page.locator('#pdfMeasurementTool').inputValue(),'area');
    const privateText = 'BORRADOR PRIVADO – comprobación interna';
    const questionText = 'Confirmar el límite de pavimento.';
    const answerText = 'Límite confirmado en visita de obra.';
    async function addMark(kind, content, coords) {
      await page.locator('#pdfMeasurementTool').selectOption(kind);
      await page.locator('#pdfReviewText').fill(content);
      if (kind === 'clarification')
        await page.locator('#pdfReviewTarget').selectOption(r1Priced.item.quantity.source.pdf.measurementId);
      await trace(page,coords);
      await status(page,'Marca guardada');
    }
    await addMark('note',privateText,[[220,360]]);
    await addMark('dimension','Ancho comprobado del pavimento.',[[110,142],[350,142]]);
    await addMark('clarification',questionText,[[350,250]]);
    const reviewList = page.locator('#pdfReviewMarks');
    assert.match(await reviewList.innerText(),/Cota de comprobación · 4 m/);
    await selectRevision(page,hashes.second,2);
    assert.equal(await reviewList.locator('li').count(),0);
    await area(page,5);
    await page.locator('#pdfMeasurementItem').selectOption(id);
    assert.equal(await page.locator('#pdfMeasurementApply').isDisabled(),true);
    assert.match(await page.locator('.pdfm-binding').innerText(),/aclaración pendiente/);
    const pendingApply = page.locator('#pdfMeasurementApply');
    await pendingApply.scrollIntoViewIfNeeded();
    assert.equal(await pendingApply.evaluate(button => {
      const r = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(r.right - 12, r.top + r.height / 2));
    }),true,'assistant does not cover the apply button');
    await page.screenshot({path:path.join(output,'05-cantidad-bloqueada.png')});
    assert.deepEqual((await snapshot(page,id)).item,r1Priced.item);
    await page.reload(); await projectReady(page);
    if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');
    await openMeasurements(page);
    await status(page,'R2 · Hoja 1');
    await page.locator('.pdfm-traces button').click();
    await page.locator('#pdfMeasurementItem').selectOption(id);
    assert.equal(await page.locator('#pdfMeasurementApply').isDisabled(),true);
    await page.locator('#pdfMeasurementBudget').click();
    assert.match(await row.locator('[data-pdf-review-pending]').innerText(),/Aclaración pendiente/);
    await page.locator('#budgetClose').click();
    await page.locator('#workArea-deliver').click();
    await page.locator('.economic-card [data-route="economic-dossier"]').click();
    const d4 = page.locator('#economicDossierDialog[open]');
    await d4.locator('#econVariantClient').click();
    assert.doesNotMatch(await d4.locator('#economicDossierPaper').innerText(),/BORRADOR PRIVADO|Confirmar el límite/);
    const oldItem = d4.locator('.econ-trace li').filter({hasText:'Pavimento medido sobre plano'});
    const openAnnex = oldItem.getByRole('button',{name:'Plano con anexo de revisión'});
    await openAnnex.click();
    const reviewAnnex = page.locator('#pdfReviewAnnexDialog[open]');
    assert.equal(await reviewAnnex.getByRole('checkbox').count(),2,'unresolved issue is not selectable');
    assert.equal(await reviewAnnex.locator(':checked').count(),0);
    assert.equal(await reviewAnnex.locator('#pdfReviewAnnexDownload').isDisabled(),true);
    await reviewAnnex.getByRole('button',{name:'Cancelar'}).click();
    await oldItem.getByRole('button',{name:'Ver medición de origen'}).click();
    await status(page,'R1 · Hoja 1');
    assert.match(await reviewList.innerText(),/Pendiente de aclaración/);
    await reviewList.getByText('Resolver aclaración',{exact:true}).click();
    await reviewList.getByLabel('Respuesta').fill(answerText);
    await reviewList.getByRole('button',{name:'Guardar resolución'}).click();
    await status(page,'Aclaración resuelta');
    assert.deepEqual((await snapshot(page,id)).item,r1Priced.item);
    await page.locator('#pdfMeasurementClose').click();
    await openAnnex.click();
    assert.equal(await reviewAnnex.locator(':checked').count(),0);
    await reviewAnnex.getByRole('checkbox',{name:/Cota de comprobación/}).check();
    await reviewAnnex.getByRole('checkbox',{name:/Aclaración/}).check();
    assert.equal(await reviewAnnex.getByRole('checkbox',{name:/BORRADOR PRIVADO/}).isChecked(),false);
    await page.screenshot({path:path.join(output,'06-seleccion-anexo.png')});
    const [reviewDownload] = await Promise.all([page.waitForEvent('download'),reviewAnnex.locator('#pdfReviewAnnexDownload').click()]);
    assert.equal(reviewDownload.suggestedFilename(),'rubik-medicion-R1-hoja-1-anexo.pdf');
    const reviewPath = path.join(output,reviewDownload.suggestedFilename());
    await reviewDownload.saveAs(reviewPath);
    const reviewBytes = await fs.readFile(reviewPath);
    assert.match(reviewBytes.toString('latin1'),/\/Type \/Pages \/Kids \[3 0 R 6 0 R\] \/Count 2/);
    const [standardOld] = await Promise.all([page.waitForEvent('download'),oldItem.getByRole('button',{name:'Descargar plano marcado'}).click()]);
    await standardOld.saveAs(path.join(output,'r1-sin-anexo.pdf'));
    assert.match((await fs.readFile(await standardOld.path())).toString('latin1'),/\/Type \/Pages \/Kids \[3 0 R\] \/Count 1/);
    const [beforeJson] = await Promise.all([page.waitForEvent('download'),d4.locator('#econJson').click()]);
    assert.doesNotMatch(await fs.readFile(await beforeJson.path(),'utf8'),/BORRADOR PRIVADO|Confirmar el límite|Límite confirmado/);
    await oldItem.getByRole('button',{name:'Ver medición de origen'}).click();
    await status(page,'R1 · Hoja 1');
    await selectRevision(page,hashes.second,2);
    await page.locator('.pdfm-traces button').click();
    await confirm(page,id);
    await selectRevision(page,hashes.first,1);
    await page.locator('#pdfMeasurementPage').selectOption('2');
    await status(page,'R1 · Hoja 2');
    await trace(page,[[110,112],[410,112]],5);
    await trace(page,[[80,142],[80,322]],3);
    await page.locator('#pdfMeasurementTool').selectOption('line');
    await trace(page,[[110,180],[350,180]]);
    await status(page,'Medición guardada');
    await page.locator('#pdfMeasurementItem').selectOption('new');
    await page.locator('#pdfMeasurementItemName').fill('Remate de la planta alta');
    await page.locator('#pdfMeasurementApply').click();
    await status(page,'Cantidad vinculada');
    await page.locator('#pdfComparisonOpen').click();
    await confirmAlignment.check();
    await runCompare.click();
    assert.match(await compare.locator('#pdfComparisonResults').innerText(),/Remate de la planta alta.*Sin cambio detectado en el trazado/);
    await compare.locator('#pdfComparisonSave').click();
    await status(page,'Comparación guardada');
    let r2 = await snapshot(page,id);
    assert.deepEqual(r2.ledger.comparisons[1].affected,[]);
    assert.equal(r2.item.quantity.value,14);
    assert.equal(r2.item.quantity.source.pdf.hash,hashes.second);
    assert.equal(r2.item.unitPrice,25);
    assert.equal(r2.item.review.status,'unreviewed');
    assert.deepEqual(r2.item.priceSource,r1Priced.item.priceSource);
    assert.equal(r2.net,350);
    await page.locator('#pdfMeasurementBudget').click();
    assert.equal(await row.locator('[data-pdf-comparison-notice]').count(),0);
    const budgetBreakdown = budget.locator('.pdfm-breakdown');
    await budgetBreakdown.locator('summary').click();
    assert.match(await budgetBreakdown.innerText(),/R2 · Hoja 1 · Sin estancia asignada/);
    await row.getByRole('button',{name:'Ver medición de origen'}).click();
    await status(page,'R2 · Hoja 1');
    const room = page.locator('#pdfMeasurementRoom');
    const roomId = await room.locator('option').nth(1).getAttribute('value');
    const assignedName = await room.locator('option').nth(1).textContent();
    assert.doesNotMatch(assignedName,/[\u3400-\u9fff]/u);
    await room.selectOption(roomId);
    await page.locator('#pdfMeasurementRoomSave').click();
    await status(page,'Estancia de la medición actualizada');
    const assigned = await snapshot(page,id);
    assert.deepEqual(assigned.item,r2.item);
    assert.equal(assigned.net,r2.net);
    assert.equal(assigned.ledger.measurements.find(m=>m.id===r2.item.quantity.source.pdf.measurementId).roomId,roomId);
    r2 = assigned;
    await page.locator('#pdfMeasurementBudget').click();
    const remateRow = budget.locator('tr[data-item]').filter({hasText:'Remate de la planta alta'});
    await remateRow.locator('[data-field="waste"]').fill('10');
    await remateRow.locator('[data-field="waste"]').press('Tab');
    await page.evaluate(() => FloorPlanApp.persistence.requireSaved());
    await budgetBreakdown.locator('summary').click();
    const budgetTable = await budgetBreakdown.locator('table').innerText();
    assert.ok(budgetTable.includes('R2 · Hoja 1 · '+assignedName));
    assert.match(budgetTable,/R1 · Hoja 2 · Sin estancia asignada/);
    const total = await budgetBreakdown.locator('tfoot').innerText();
    assert.match(total,/14 m²/);
    const remateQuantities = await page.evaluate(() => {
      const {budget} = FloorPlanBudgetUI.current();
      const item = FloorPlanBudget.calculateBudget(budget).lines.find(line => line.description === 'Remate de la planta alta');
      const fmt = n => new Intl.NumberFormat('es-ES',{maximumFractionDigits:3}).format(n) + ' m';
      return {id:item.id,applied:fmt(item.quantity.value),withWaste:fmt(item.budgetQuantity),waste:item.wastePercent};
    });
    assert.equal(remateQuantities.waste,10);
    const entries = budgetBreakdown.locator('[data-pdf-breakdown-item="'+remateQuantities.id+'"] .pdfm-breakdown-num');
    assert.deepEqual(await entries.allTextContents(),[remateQuantities.applied,remateQuantities.withWaste]);
    assert.ok(total.includes(remateQuantities.applied) && total.includes(remateQuantities.withWaste));
    await budgetBreakdown.scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,'07-desglose-presupuesto.png')});
    await page.reload(); await projectReady(page);
    if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');
    assert.deepEqual(await snapshot(page,id),r2);
    await page.locator('#workArea-deliver').click();
    await page.locator('.economic-card [data-route="economic-dossier"]').click();
    const dossier = page.locator('#economicDossierDialog[open]');
    await dossier.locator('#econVariantClient').click();
    const annex = dossier.getByRole('heading',{name:'Mediciones sobre plano PDF'});
    await annex.scrollIntoViewIfNeeded();
    const dossierItem = dossier.locator('.econ-trace li').filter({hasText:'Pavimento medido sobre plano'});
    assert.match(await dossierItem.innerText(),/R2 · Hoja 1 · 14 m²/);
    const dossierBreakdown = dossier.locator('.pdfm-breakdown');
    assert.equal(await dossierBreakdown.locator('table').innerText(),budgetTable);
    await dossierBreakdown.scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(output,'08-desglose-d4.png')});
    if(engine==='chromium' && !mobile) {
      const printed = page.waitForEvent('popup');
      await dossier.locator('#econPrint').click();
      const win = await printed;
      const printedTable = win.locator('.pdfm-breakdown table');
      await printedTable.waitFor();
      assert.equal(await printedTable.innerText(),budgetTable);
      assert.equal(await win.locator('.pdfm-breakdown [data-pdf-breakdown-item]').count(),2);
      await win.waitForFunction(()=>window.__prints===1);
      await win.pdf({path:path.join(output,'d4-desglose-impreso.pdf'),preferCSSPageSize:true,printBackground:true});
      await win.close();
    }
    await page.screenshot({path:path.join(output,'02-dossier-cliente.png')});
    const [download] = await Promise.all([page.waitForEvent('download'),dossierItem.getByRole('button',{name:'Descargar plano marcado'}).click()]);
    assert.equal(download.suggestedFilename(),'rubik-medicion-R2-hoja-1.pdf');
    const pdf = path.join(output,download.suggestedFilename());
    await download.saveAs(pdf);
    assert.equal((await fs.readFile(pdf)).subarray(0,8).toString(),'%PDF-1.4');
    const [json] = await Promise.all([page.waitForEvent('download'),dossier.locator('#econJson').click()]);
    const report = JSON.parse(await fs.readFile(await json.path(),'utf8'));
    assert.deepEqual(report.lines.find(line=>line.id===id).quantity.source.pdf,r2.item.quantity.source.pdf);
    const [csv] = await Promise.all([page.waitForEvent('download'),dossier.locator('#econCsv').click()]);
    assert.match(await fs.readFile(await csv.path(),'utf8'),new RegExp(hashes.second+';'+r2.item.quantity.source.pdf.measurementId));
    await dossierItem.getByRole('button',{name:'Ver medición de origen'}).click();
    await status(page,'R2 · Hoja 1');
    await page.locator('#pdfMeasurementClose').click();
    await dossier.waitFor();
    await dossier.locator('#econClose').click();
    const other = await ctx.newPage();
    await other.goto(env.base); await projectReady(other);
    if(await other.locator('#welcomeDialog[open]').count())await other.keyboard.press('Escape');
    await openMeasurements(other);
    await status(other,'R2 · Hoja 1');
    await other.locator('.pdfm-traces button').click();
    await openMeasurements(page);
    await status(page,'R2 · Hoja 1');
    await page.bringToFront();
    await attach(page,'scan-rotado.pdf');
    const afterScan=await snapshot(page,id);
    assert.equal(afterScan.ledger.revisions[2].pages,1);
    assert.equal(await page.locator('#pdfMeasurementSheet').getAttribute('viewBox'),'0 0 480 720');
    assert.equal(await page.locator('#pdfMeasurementSnap').isVisible(),false);
    await page.locator('#pdfComparisonOpen').click();
    await compare.locator('#pdfComparisonStatus').filter({hasText:'distinto encuadre'}).waitFor();
    assert.equal(await compare.locator('#pdfComparisonAligned').isDisabled(),true);
    await page.keyboard.press('Escape');
    await other.bringToFront();
    await other.locator('#pdfMeasurementItem').selectOption('new');
    await other.locator('#pdfMeasurementItemName').fill('Intento desde pestaña obsoleta');
    await other.locator('#pdfMeasurementApply').click();
    await status(other,'Recarga RUBIK antes de continuar');
    assert.deepEqual(await snapshot(page,id),afterScan);
    await other.locator('#pdfMeasurementTool').selectOption('note');
    await other.locator('#pdfReviewText').fill('Marca desde una pestaña obsoleta');
    await trace(other,[[230,360]]);
    await status(other,'Recarga RUBIK antes de continuar');
    assert.deepEqual(await snapshot(page,id),afterScan);
    await other.close();
    await page.bringToFront();
    await page.evaluate(hash => FloorPlanImages.remove([FloorPlanPdfMeasurements.assetKey(hash)]),hashes.second);
    await page.locator('#pdfMeasurementRevision').selectOption(hashes.second);
    await status(page,'El PDF original no está en este navegador');
    assert.deepEqual(await snapshot(page,id),afterScan);
    await attach(page,names.second);
    assert.deepEqual(await snapshot(page,id),afterScan);
    const priced = r2.item;
    const errors = watch.errors.filter(e=>!/Failed to load resource/.test(e));
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(output,'resultado.json'),JSON.stringify({
      engine,browser:browser.version(),authority,viewport,project:r2.project, entry:r2.entry,item:id,originalHashes:hashes,
      quantities:[r1.item.quantity.value,priced.quantity.value],price:priced.unitPrice,net:r2.net,review:priced.review.status,
      revision:priced.quantity.source.pdf,markedPdfHash:digest(await fs.readFile(pdf)),
      rotatedRaster:true,staleTabBlocked:true,comparisonNoticeAfterReload:true,comparisonRejectsDifferentFrame:true,titleOnlyChangeLeavesMeasurementUnflagged:true,identicalReattachmentRestoresSource:true,pageErrors:errors,roomAssignmentAfterReload:true,identicalBudgetAndDossierBreakdown:true,breakdownNetUnchanged:r2.net,breakdownWasteCheck:remateQuantities,reviewAnnexHash:digest(reviewBytes),pendingBlocksAcrossRevisions:true,staleTabCannotAddMark:true,defaultAnnexSelectionEmpty:true,standardPdfPages:1,explicitAnnexPages:2,
    },null,2));
    console.log('PASS Analizar → Presupuestar → recarga → Dossier y PDF marcado', r2.net);
  } catch(error) {
    if(page) {
      console.error(await page.locator('#pdfMeasurementStatus').textContent().catch(()=>''), watch.errors,
        await page.evaluate(()=>({project:window.FloorPlanApp?.project?.id, prefs:typeof LANG==='string'?LANG:null})).catch(()=>null));
      await page.screenshot({path:path.join(output,'fallo.png')}).catch(()=>{});
    }
    throw error;
  } finally {await ctx?.close();if(browser !== env.browser)await browser.close();await env.stop();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
