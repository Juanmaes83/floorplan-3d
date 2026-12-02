'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const K=require('./ux07/kit.cjs');

const output=process.env.ROLL_EVIDENCE;
const engine=process.env.ROLL_BROWSER||'chromium';
const mobile=process.env.ROLL_MOBILE==='1';
const fields={rollWidth:2000,rollLimit:20000,rollStep:100,rollRepeat:200,rollTrim:25};
const pieces=[[1050,3100],[650,2500],[950,2300],[700,1700]];

test('calculate, reject impossible plans, save and export the same roll plan after reload',{timeout:120000},async()=>{
  const env=await K.start({authority:true});
  const browser=engine==='chromium'?env.browser:await require('playwright')[engine].launch();
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
  let context;
  try{
    context=await browser.newContext({viewport,acceptDownloads:true,isMobile:mobile,hasTouch:mobile});
    const page=await context.newPage(), watch=K.watch(page,env.base);
    page.setDefaultTimeout(12000);
    const get=id=>page.locator('#'+id);
    const ready=async()=>{
      await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
      if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');
    };
    const open=async()=>{
      await get('workArea-budget').click();
      await page.locator('#professionalWorkspace [data-route="budget-edit"]').click();
      await get('budgetFinishTakeoff').click();
      await get('finishOpenRoll').click();
    };
    if(output)await fs.mkdir(output,{recursive:true});
    await page.goto(env.base);await ready();await open();
    assert.equal(await get('rollLimit').inputValue(),'');
    assert.ok(await get('rollSave').isDisabled());
    for(const [id,value] of Object.entries(fields))await get(id).fill(String(value));
    for(const [i,[width,length]] of pieces.entries()){
      if(i)await get('rollAdd').click();
      await get('rollPartWidth'+i).fill(String(width));
      await get('rollPartLength'+i).fill(String(length));
    }
    await get('rollCalculate').click();
    assert.equal(await get('rollPurchase').innerText(),'5,6 m');
    assert.equal(await get('rollNetArea').innerText(),'8,255 m²');
    assert.equal(await get('rollPurchasedArea').innerText(),'11,2 m²');
    await get('rollLimit').fill('5599');await get('rollCalculate').click();
    assert.match(await get('rollResult').innerText(),/supera la longitud/);
    assert.ok(await get('rollSave').isDisabled());
    await get('rollLimit').fill('20000');await get('rollPartWidth0').fill('1951');
    await get('rollCalculate').click();
    assert.match(await get('rollResult').innerText(),/supera el ancho/);
    assert.ok(await get('rollDownload').isDisabled());
    await get('rollPartWidth0').fill('1050');await get('rollCalculate').click();
    await get('rollSave').click();
    await get('finishStatus').getByText(/Plan guardado en el proyecto/).waitFor();
    await page.reload();await ready();await open();
    assert.equal(await get('rollPurchase').innerText(),'5,6 m');
    if(output){
      await get('rollPurchase').scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(output,'plan-reabierto.png')});
    }
    const [download]=await Promise.all([page.waitForEvent('download'),get('rollDownload').click()]);
    const data=await fs.readFile(await download.path(),'utf8');
    const report=JSON.parse(data);
    assert.equal(report.projectId,await page.evaluate(()=>FloorPlanApp.project.id));
    assert.deepEqual(report.input.pieces.map(p=>[p.width,p.length]),pieces);
    assert.equal(report.result.purchase,5600);
    assert.equal(report.result.bands[1].start,3200);
    assert.deepEqual(watch.errors,[]);
    if(output){
      await fs.writeFile(path.join(output,'plan.json'),data);
      await fs.writeFile(path.join(output,'resultado.json'),JSON.stringify({
        engine,version:browser.version(),viewport,widthLimit:true,stockLimit:true,reopened:true,exportMatch:true,
      },null,2));
    }
  }finally{
    await context?.close();
    if(browser!==env.browser)await browser.close();
    await env.stop();
  }
});
