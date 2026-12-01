'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require('playwright');
const out=process.env.RUBIK_SCULPT_EVIDENCE||path.join(os.tmpdir(),'rubik-sculpt-symbols-'+process.pid);
const url=process.env.RUBIK_SCULPT_URL||'http://127.0.0.1:8765';
async function clickPlan(page,points) {
  const sheet=page.locator('#sheet');await sheet.scrollIntoViewIfNeeded();
  const screen=await sheet.evaluate((svg,coordinates)=>coordinates.map(point=>{
    const p=new DOMPoint(...point).matrixTransform(svg.getScreenCTM());return [p.x,p.y];
  }),points);
  for(const [x,y] of screen)await page.mouse.click(x,y);
}
async function calibrate(page,tool,points,metres) {
  await page.locator('#tool').selectOption(tool);
  await page.locator('#metres').fill(String(metres));
  await clickPlan(page,points);
  await page.locator('#finish').click();
  await page.locator('#tool:enabled').waitFor();
}
(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},
    ...(process.env.RUBIK_SCULPT_RECORD==='1'?{recordVideo:{dir:out,size:{width:1280,height:888}}}:{})});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);await page.locator('#plan').selectOption('simbolos');
    await page.locator('#snapOn').check();
    await calibrate(page,'primary',[[75,93],[375,93]],5);
    await calibrate(page,'check',[[50,130],[50,310]],3);
    await page.locator('#symbolStart').click();
    await clickPlan(page,[[115,300]]);
    await page.locator('#symbolStatus').getByText(/no corresponde/).waitFor();
    await page.locator('#symbolStart').click();
    await clickPlan(page,[[528,180]]);
    await page.locator('#symbolStatus').getByText(/dentro del área/).waitFor();
    await page.locator('#symbolStart').click();
    await clickPlan(page,[[140,170]]);
    await page.locator('#symbolStatus').getByText(/4 candidatos en planta · 1 fuera/).waitFor();
    const choices=page.locator('#symbolCandidates input');
    assert.equal(await choices.count(),4);
    assert.equal(await page.locator('#symbolUse').isDisabled(),true);
    assert.equal(await page.locator('#approve').isDisabled(),true);
    await choices.nth(1).check();await choices.nth(2).check();await choices.nth(3).check();
    await page.screenshot({path:path.join(out,'candidatos-seleccionados.png')});
    await page.locator('#symbolUse').click();
    assert.equal(await page.locator('#approve').isDisabled(),true);
    await page.locator('#finish').click();
    await page.locator('#approve').click();await page.locator('#apply').click();
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#report').click()]);
    const target=path.join(out,'recuento-confirmado.json');await download.saveAs(target);
    const result=JSON.parse(await fs.readFile(target,'utf8'));
    assert.equal(result.measurements.traces[0].value,3);
    assert.deepEqual(result.measurements.traces[0].points,[[220,210],[315,275],[415,320]]);
    assert.equal(result.calculated.totals.net.amount,45);
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(out,'resultado.json'),JSON.stringify({
      candidateCount:4,legendExcluded:1,rotatedCandidatesSelected:3,
      distractorRejected:true,legendSampleRejected:true,explicitChoiceRequired:true,budgetBeforeApproval:false,
      confirmedCount:3,netAfterApproval:45,errors,
    },null,2));
    console.log('PASS 4 candidatos, 1 símbolo de leyenda excluido y 3 confirmados');
  }finally{await ctx.close();await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
