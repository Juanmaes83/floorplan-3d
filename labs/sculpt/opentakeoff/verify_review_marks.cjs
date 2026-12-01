'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {chromium} = require('playwright');

const output = process.env.RUBIK_SCULPT_EVIDENCE || path.join(os.tmpdir(), 'rubik-sculpt-marks-' + process.pid);
const url = process.env.RUBIK_SCULPT_URL || 'http://127.0.0.1:8765';

async function clickPlan(page, points) {
  const sheet = page.locator('#sheet'); await sheet.scrollIntoViewIfNeeded();
  const screen = await sheet.evaluate((svg, coords) => coords.map(point => {
    const p = new DOMPoint(...point).matrixTransform(svg.getScreenCTM()); return [p.x,p.y];
  }),points);
  for (const [x,y] of screen) await page.mouse.click(x,y);
}
async function trace(page, kind, points, metres) {
  await page.locator('#tool').selectOption(kind);
  if(metres) await page.locator('#metres').fill(String(metres));
  await clickPlan(page,points);
  await page.locator('#finish').click();
  await page.locator('#tool:enabled').waitFor();
  assert.notEqual(await page.locator('#status').getAttribute('data-error'),'true');
}
async function addMark(page, kind, text, coords, target) {
  await page.locator('#markType').selectOption(kind);
  await page.locator('#markText').fill(text);
  if(target)await page.locator('#markTarget').selectOption({label:target});
  await page.locator('#markStart').click();
  await clickPlan(page, coords);
  await page.locator('#markAdd').click();
  await page.locator('#markStart:enabled').waitFor();
  assert.notEqual(await page.locator('#status').getAttribute('data-error'),'true');
}
async function download(page, selector, name) {
  const [delivery] = await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
  const target=path.join(output,name); await delivery.saveAs(target); return fs.readFile(target);
}

(async () => {
  await fs.mkdir(output,{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},
    ...(process.env.RUBIK_SCULPT_RECORD==='1'?{recordVideo:{dir:output,size:{width:1280,height:888}}}:{})});
  const page=await ctx.newPage(), errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try {
    await page.goto(url);
    await page.locator('#plan').selectOption('expediente');
    await page.locator('#revisionSelect').selectOption('R1');
    await trace(page,'primary',[[110,112],[350,112]],4);
    await trace(page,'check',[[80,142],[80,322]],3);
    await trace(page,'area',[[110,142],[350,142],[350,322],[110,322]]);
    await trace(page,'hole',[[170,202],[230,202],[230,262],[170,262]]);
    await page.locator('#approve').click(); await page.locator('#apply').click();
    const first = await download(page,'#report','presupuesto-antes.json');
    await page.locator('#marksCard summary').click();
    await addMark(page,'note','Observación privada del estudio',[[190,180]]);
    await addMark(page,'dimension','Cota del borde superior',[[110,142],[350,142]]);
    await addMark(page,'clarification','Confirmar el hueco con la dirección de obra',[[190,220]],'A-01-01');
    assert.equal(await page.locator('#approve').isDisabled(),true);
    assert.equal(await page.locator('#apply').isDisabled(),true);
    assert.match(await page.locator('#markBlock').innerText(),/presupuesto aplicado se conserva/);
    assert.deepEqual(await download(page,'#report','presupuesto-tras-duda.json'),first);
    await page.screenshot({path:path.join(output,'aclaracion-pendiente.png')});
    await page.reload();
    await page.locator('#plan').selectOption('expediente'); await page.locator('#revisionSelect').selectOption('R1');
    await page.locator('#marksCard summary').click();
    assert.equal(await page.locator('#markList li').count(),3);
    assert.equal(await page.locator('#approve').isDisabled(),true);
    const clarification=page.locator('#markList li').filter({hasText:'Confirmar el hueco'});
    await clarification.getByRole('button',{name:'Resolver',exact:true}).click();
    await page.locator('#approve:enabled').waitFor();
    await page.locator('#approve').click(); await page.locator('#apply').click();
    await clarification.getByRole('button',{name:'Incluir en anexo'}).click();
    await page.locator('#markList li').filter({hasText:'Cota del borde'}).getByRole('button',{name:'Incluir en anexo'}).click();
    await download(page,'#pdf','solo-plano.pdf');
    await page.locator('#markAnnex').check();
    await download(page,'#pdf','plano-con-anexo.pdf');
    await page.locator('#revisionSelect').selectOption('R2');
    assert.equal(await page.locator('#markList li').count(),0);
    await page.locator('#revisionSelect').selectOption('R1');
    assert.equal(await page.locator('#markList li').count(),3);
    assert.equal(await page.locator('#markAnnex').isChecked(),false);
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(output,'resultado.json'),JSON.stringify({
      savedNotes:3,budgetPreserved:true,linkedClarificationBlocked:true,resolutionReleasedApproval:true,
      sameSheetAfterReload:true,revisionIsolation:true,explicitAnnexOptIn:true,errors,
    },null,2));
    console.log('PASS notas privadas, cota, duda vinculada, aprobación y anexo de selección');
  } catch(error) {
    await page.screenshot({path:path.join(output,'fallo.png')}).catch(()=>{});
    throw error;
  } finally {await ctx.close();await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
