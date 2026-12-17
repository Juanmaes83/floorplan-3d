const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [width,height] of require('./viewports.cjs')){
  const p=await b.newPage({recordVideo:{dir:'output/floor-rates'},locale:'es-ES',viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});p.setDefaultTimeout(6000);p.on('pageerror',console.error);
  await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
  let accept=true;p.on('dialog',d=>accept?d.accept():d.dismiss());
  await p.evaluate(products=>{
   const C=RubikCatalogProduct,at='2026-11-14T14:00:00.000Z';
   products.push({...products[3],productId:'suelo-qa',sku:'QA-FLOOR',family:'pavimentos',displayName:'Suelo QA',description:'Tarifa de prueba',commercial:{...products[3].commercial,netUnitPrice:32}});
   const result=C.importCollection(C.createCatalog({catalogId:'piloto-sintetico-qa',studioId:RubikCatalogUI.studioId,name:'Piloto',at}),products,{today:'2026-11-14',at});
   C.saveCatalog(localStorage,result.catalog);
  },require('../../assets/cat-ia/fixtures/pilot-collection.json').products);
  await p.evaluate(()=>FloorPlanBudgetUI.open());
  const row=p.locator('#budgetDialog tr[data-item^="floor:"]').first();
  const id=await row.getAttribute('data-item');
  const rate=row.locator('.mod-rate');
  await rate.locator('summary').click();
  await rate.locator('button').waitFor();
  assert.equal(await rate.locator('option').count(),1);
  const old=await p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot());
  accept=false;await rate.locator('button').click();accept=true;
  assert.deepEqual(await p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot()),old);
  await rate.locator('button').click();
  await p.screenshot({path:'output/floor-rates/rate-'+width+'.png'});
  const saved=()=>p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot().items);
  const items=await saved(),line=items.find(i=>i.id===id);
  assert.equal(line.unitPrice,32);
  assert.match(line.priceSource.label,/QA-FLOOR/);
  assert.equal(items.filter(i=>i.priceSource?.label?.includes('QA-FLOOR')).length,1);
  await p.reload();
  await p.waitForFunction(()=>window.FloorPlanBudgetUI && project.rooms.length);
  await p.evaluate(()=>FloorPlanBudgetUI.open());
  assert.deepEqual((await saved()).find(i=>i.id===id),line);
  await p.context().close();
  console.log(width,'PASS');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
