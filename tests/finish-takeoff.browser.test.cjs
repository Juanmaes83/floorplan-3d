'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const K=require('./ux07/kit.cjs');
const F=require('../js/finish-takeoff-core.js');
const {project}=require('./fixtures/finish-takeoff.cjs');

const waitReady=page=>page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
const dismiss=async page=>{if(await page.locator('#welcomeDialog[open]').count())await page.keyboard.press('Escape');};
const openBudget=async page=>{
  await page.locator('#workArea-budget').click();
  await page.locator('#professionalWorkspace [data-route="budget-edit"]').click();
};
const status=(page,text)=>page.locator('#finishStatus').filter({hasText:text}).waitFor();
const output=process.env.FINISH_EVIDENCE;
const engine=process.env.FINISH_BROWSER||'chromium';

for (const mobile of process.env.FINISH_MOBILE==='1'?[true]:[false]) test('finish geometry, reusable recipes and budget survive reopen',{timeout:150000},async()=>{
  const env=await K.start({authority:true});
  const browser=engine==='chromium'?env.browser:await require('playwright')[engine].launch();
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
  let context;
  try {
    context=await browser.newContext({viewport,acceptDownloads:true,isMobile:mobile,hasTouch:mobile});
    const page=await context.newPage(), watch=K.watch(page,env.base);
    page.setDefaultTimeout(15000);
    await page.goto(env.base);await waitReady(page);await dismiss(page);
    if(output)await fs.mkdir(output,{recursive:true});
    await page.locator('#workArea-studio').click();
    await page.locator('[data-route="studio-finish-recipes"]').click();
    await page.locator('#finishRecipeName').fill('Adhesivo de ensayo');
    await page.locator('#finishRecipeUnit').selectOption('kg');
    await page.locator('#finishRecipeRate').fill('4.5');
    await page.locator('#finishRecipeWaste').fill('10');
    await page.locator('#finishRecipePack').fill('25');
    await page.locator('#finishRecipeSave').click();
    await status(page,'Receta guardada en Mi estudio');
    const recipe=await page.evaluate(()=>JSON.parse(localStorage.getItem('rubik-finish-recipes-v1'))[0]);
    assert.equal(recipe.name,'Adhesivo de ensayo');
    await page.locator('#finishClose').click();

    // Real reference project has uncertain room-wall associations. Its budget must remain untouched by the estimate.
    await openBudget(page);
    await page.locator('#budgetFinishTakeoff').click();
    assert.equal(await page.locator('#finishApplyNet').isDisabled(),true);
    assert.equal(await page.locator('#finishApplyJoints').isDisabled(),true);
    assert.ok(await page.locator('#finishUnresolved').isVisible());
    if(output)await page.screenshot({path:path.join(output,'01-referencia-incompleta.png')});
    await page.locator('#finishClose').click();
    await page.locator('#budgetClose').click();

    const p=project();
    const imported=await page.evaluate(p=>FloorPlanApp.importProjectFile(new File([JSON.stringify(p)],'acabados.json',{type:'application/json'})),p);
    assert.ok(imported,await page.locator('#toast').textContent().catch(()=>''));
    await page.waitForFunction(()=>FloorPlanApp.project.name.includes('vivienda de ensayo'));
    await openBudget(page);
    const skirting=page.locator('#budgetDialog tr[data-item="skirting"]');
    await skirting.locator('[data-field="price"]').fill('10');
    await skirting.locator('[data-field="price"]').press('Tab');
    await skirting.locator('[data-field="review"]').check();
    await page.evaluate(()=>FloorPlanApp.persistence.requireSaved());
    await page.locator('#budgetFinishTakeoff').click();
    assert.equal(await page.locator('#finishGross').innerText(),'26,4 m');
    assert.equal(await page.locator('#finishNet').innerText(),'23,1 m');
    assert.equal(await page.locator('#finishJoints').innerText(),'1,2 m');
    await page.locator('#finishApplyNet').click();await status(page,'Selección guardada');
    await page.locator('#finishApplyJoints').click();await status(page,'Selección guardada');
    await page.locator('#finishPickMaterial').selectOption('mat_antislip');
    assert.equal(await page.locator('#finishRecipeArea').innerText(),'10,64 m²');
    assert.equal(await page.locator('#finishRecipeRequired').innerText(),'52,668 kg');
    assert.equal(await page.locator('#finishRecipePackages').innerText(),'3');
    assert.equal(await page.locator('#finishRecipePurchase').innerText(),'75 kg');
    if(output){
      if(mobile)await page.evaluate(()=>document.getElementById('finishRecipePurchase').scrollIntoView({block:'center'}));
      await page.screenshot({path:path.join(output,'02-acabados-y-receta.png')});
    }
    await page.locator('#finishApplyPurchase').click();await status(page,'compra se ha incorporado');
    await page.locator('#finishClose').click();
    const row=page.locator('#budgetDialog tr').filter({hasText:'Adhesivo de ensayo'});
    await row.waitFor();
    assert.equal(await row.count(),1);
    await row.locator('[data-field="price"]').fill('16');
    await row.locator('[data-field="price"]').press('Tab');
    await page.evaluate(()=>FloorPlanApp.persistence.requireSaved());
    assert.equal(await skirting.locator('[data-field="price"]').inputValue(),'10');
    assert.equal(await skirting.locator('[data-field="review"]').isChecked(),false);
    assert.match(await row.innerText(),/48,00/);
    if(output){await row.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'03-paquetes-en-presupuesto.png')});}
    await page.reload();await waitReady(page);await dismiss(page);
    await openBudget(page);
    const key=F.itemKey('mat_antislip',recipe);
    const values=await page.evaluate(key=>{
      const {budget}=FloorPlanBudgetUI.current();
      return FloorPlanBudget.calculateBudget(budget).lines.filter(i=>['skirting','finish:joints',key].includes(i.id));
    },key);
    assert.deepEqual(values.map(i=>[i.id,i.quantity.value,i.unitPrice]),[['skirting',23.1,10],['finish:joints',1.2,null],[key,3,16]]);
    assert.equal(values[2].subtotalNet,48);
    assert.equal(values[2].quantity.source.ref.purchase.purchased,75);
    await page.locator('#budgetClose').click();
    await page.locator('#workArea-deliver').click();
    await page.locator('.economic-card [data-route="economic-dossier"]').click();
    const d4=page.locator('#economicDossierDialog[open]');
    await d4.locator('#econVariantClient').click();
    assert.match(await d4.locator('#economicDossierPaper').innerText(),/Adhesivo de ensayo.*envase de 25 kg/);
    const [download]=await Promise.all([page.waitForEvent('download'),d4.locator('#econJson').click()]);
    const report=JSON.parse(await fs.readFile(await download.path(),'utf8'));
    assert.equal(report.lines.find(i=>i.id===key).quantity.source.ref.purchase.purchased,75);
    assert.equal(report.lines.find(i=>i.id===key).subtotalNet,48);
    assert.deepEqual(watch.errors,[]);
    if(output)await fs.writeFile(path.join(output,'resultado.json'),JSON.stringify({
      engine,version:browser.version(),viewport,referenceBlocked:true,net:23.1,joints:1.2,packQuantity:3,
      productQuantity:'75 kg',retainedSkirtingPrice:10,pricePerPack:16,packNet:48,guardedProjectSave:true,exportMatch:true,
    },null,2));
  } finally{
    await context?.close();
    if(browser!==env.browser)await browser.close();
    await env.stop();
  }
});
