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
    await selectRevision(page,hashes.first,1);
    assert.equal(await page.locator('#pdfMeasurementTool').inputValue(),'area');
    await selectRevision(page,hashes.second,2);
    await area(page,5);
    await confirm(page,id);
    const r2 = await snapshot(page,id);
    assert.equal(r2.item.quantity.value,14);
    assert.equal(r2.item.quantity.source.pdf.hash,hashes.second);
    assert.equal(r2.item.unitPrice,25);
    assert.equal(r2.item.review.status,'unreviewed');
    assert.deepEqual(r2.item.priceSource,r1Priced.item.priceSource);
    assert.equal(r2.net,350);
    await page.reload(); await projectReady(page);
    if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');
    assert.deepEqual(await snapshot(page,id),r2);
    await page.locator('#workArea-deliver').click();
    await page.locator('.economic-card [data-route="economic-dossier"]').click();
    const dossier = page.locator('#economicDossierDialog[open]');
    await dossier.locator('#econVariantClient').click();
    const annex = dossier.getByRole('heading',{name:'Mediciones sobre plano PDF'});
    await annex.scrollIntoViewIfNeeded();
    assert.match(await dossier.locator('.econ-trace').last().innerText(),/R2 · Hoja 1 · 14 m²/);
    await page.screenshot({path:path.join(output,'02-dossier-cliente.png')});
    const [download] = await Promise.all([page.waitForEvent('download'),dossier.getByRole('button',{name:'Descargar plano marcado'}).click()]);
    assert.equal(download.suggestedFilename(),'rubik-medicion-R2-hoja-1.pdf');
    const pdf = path.join(output,download.suggestedFilename());
    await download.saveAs(pdf);
    assert.equal((await fs.readFile(pdf)).subarray(0,8).toString(),'%PDF-1.4');
    const [json] = await Promise.all([page.waitForEvent('download'),dossier.locator('#econJson').click()]);
    const report = JSON.parse(await fs.readFile(await json.path(),'utf8'));
    assert.deepEqual(report.lines.find(line=>line.id===id).quantity.source.pdf,r2.item.quantity.source.pdf);
    const [csv] = await Promise.all([page.waitForEvent('download'),dossier.locator('#econCsv').click()]);
    assert.match(await fs.readFile(await csv.path(),'utf8'),new RegExp(hashes.second+';'+r2.item.quantity.source.pdf.measurementId));
    await dossier.getByRole('button',{name:'Ver medición de origen'}).click();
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
    await other.bringToFront();
    await other.locator('#pdfMeasurementItem').selectOption('new');
    await other.locator('#pdfMeasurementItemName').fill('Intento desde pestaña obsoleta');
    await other.locator('#pdfMeasurementApply').click();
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
      rotatedRaster:true,staleTabBlocked:true,identicalReattachmentRestoresSource:true,pageErrors:errors,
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
