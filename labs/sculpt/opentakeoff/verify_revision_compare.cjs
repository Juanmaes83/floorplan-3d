'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {launch}=require('./verify_browser.cjs');

const output = process.env.RUBIK_SCULPT_EVIDENCE || path.join(os.tmpdir(), 'rubik-sculpt-compare-' + process.pid);
const url = process.env.RUBIK_SCULPT_URL || 'http://127.0.0.1:8765';
const first = 'exp-planta-r1', second = 'exp-planta-r2';

async function trace(page, kind, points, metres) {
  await page.locator('#tool').selectOption(kind);
  if(metres) await page.locator('#metres').fill(String(metres));
  const screen = await page.locator('#sheet').evaluate((svg, coords) => coords.map(point => {
    const p = new DOMPoint(...point).matrixTransform(svg.getScreenCTM());
    return [p.x,p.y];
  }),points);
  for (const [x,y] of screen) await page.mouse.click(x,y);
  await page.locator('#finish').click();
  await page.locator('#finish:disabled').waitFor();
  await page.locator('#tool:enabled').waitFor();
  assert.notEqual(await page.locator('#status').getAttribute('data-error'),'true');
}

async function download(page, selector, name) {
  const [delivery] = await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
  const target = path.join(output,name);
  await delivery.saveAs(target);
  return fs.readFile(target);
}

(async () => {
  await fs.mkdir(output,{recursive:true});
  const browser = await launch();
  const ctx = await browser.newContext({viewport:{width:1440,height:1000},
    ...(process.env.RUBIK_SCULPT_RECORD==='1'?{recordVideo:{dir:output,size:{width:1280,height:888}}}:{})});
  const page = await ctx.newPage(), errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const api = data => page.evaluate(async data => {
    const response=await fetch('/api/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    return {status:response.status, result:await response.json()};
  },data);
  try {
    await page.goto(url);
    await page.locator('#plan').selectOption('expediente');
    await page.locator('#revisionSelect').selectOption('R1');
    await trace(page,'primary',[[110,112],[350,112]],4);
    await trace(page,'check',[[80,142],[80,322]],3);
    await trace(page,'area',[[110,142],[350,142],[350,322],[110,322]]);
    await trace(page,'hole',[[170,202],[230,202],[230,262],[170,262]]);
    await trace(page,'line',[[110,142],[110,322]]);
    await page.locator('#approve').click();
    await page.locator('#apply').click();
    const saved = await download(page,'#report','presupuesto-r1.json');
    const savedPdf = await download(page,'#pdf','origen-r1.pdf');
    const report=JSON.parse(saved);
    assert.equal(report.calculated.totals.net.amount,299);
    const request={before:first,after:second,confirmAlignment:true,applied:report.measurements};
    for (const [label,body] of Object.entries({
      'hoja distinta':{...request,after:'exp-alta-r2'},
      'misma revisión':{...request,after:first},
      'sin alineación':{...request,confirmAlignment:false},
      'huella equivocada':{...request,applied:{...request.applied,sourceSha256:'0'.repeat(64)}},
      'hoja excluida':{...request,before:'exp-detalle-r1',after:'exp-detalle-r2',applied:null},
    })) assert.equal((await api(body)).status,422,label);
    const samePlan = await api({before:'exp-alta-r1',after:'exp-alta-r2',confirmAlignment:true});
    assert.equal(samePlan.status,200);
    assert.ok([...samePlan.result.added,...samePlan.result.removed].every(box=>box[3]<100),'A-02 no cambia en la planta');
    await page.locator('#revisionSelect').selectOption('R2');
    await page.locator('#compareOpen').click();
    assert.equal(await page.locator('#compareRun').isDisabled(),true);
    await page.locator('#compareAligned').check();
    await page.locator('#compareRun').click();
    await page.locator('#compareStatus').getByText(/1 medición requiere revisión/).waitFor();
    const result = JSON.parse(await download(page,'#compareExport','comparacion-A-01.json'));
    assert.equal(result.before.sha256,report.measurements.sourceSha256);
    assert.notEqual(result.before.sha256,result.after.sha256);
    assert.deepEqual(result.measurements.map(row=>[row.kind,row.status,row.value]),
      [['area','review',11],['line','no-overlap',3]]);
    assert.ok(result.added.length>0&&result.removed.length>0);
    await page.screenshot({path:path.join(output,'comparar-A-01.png')});
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.locator('#compareDialog').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
    await page.screenshot({path:path.join(output,'comparar-movil.png')});
    await page.setViewportSize({width:1440,height:1000});
    await page.locator('#compareOrigin').click();
    assert.equal(await page.locator('#revisionSelect').inputValue(),'R1');
    assert.match(await page.locator('#comparisonBudget').innerText(),/1 medición de R1 por revisar frente a R2/);
    assert.deepEqual(await download(page,'#report','presupuesto-r1-conservado.json'),saved);
    assert.equal((await download(page,'#pdf','origen-r1-reabierto.pdf')).subarray(0,5).toString(),savedPdf.subarray(0,5).toString());
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(output,'resultado.json'),JSON.stringify({
      before:result.before,after:result.after,amount:299,measurements:result.measurements.map(({id,status,value})=>({id,status,value})),
      checks:{wrongSheet:'PASS',sameRevision:'PASS',noAlignment:'PASS',wrongFingerprint:'PASS',excludedSheet:'PASS',
        unchangedDrawing:'PASS',sourcePreserved:'PASS',budgetIdentical:'PASS',mobileLayout:'PASS'},errors,
    },null,2));
    console.log('PASS comparación, 11 m² a revisar, 3 m sin cambios detectados y presupuesto sin cambios (299 €)');
  } catch(error) {
    await page.screenshot({path:path.join(output,'fallo.png')}).catch(()=>{});
    throw error;
  } finally {await ctx.close();await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
