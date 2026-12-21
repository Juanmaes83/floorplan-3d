const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 const kind=process.env.RATE_KIND||'floor';
 try{
  for(const [width,height] of require('./viewports.cjs')){
  const p=await b.newPage({recordVideo:{dir:'output/floor-rates-'+kind+''},locale:'es-ES',viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});p.setDefaultTimeout(15000);p.on('pageerror',console.error);
  await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
  let accept=true;p.on('dialog',d=>accept?d.accept():d.dismiss());
  await p.evaluate(({products,kind})=>{
   const C=RubikCatalogProduct,at='2026-11-14T14:00:00.000Z';
   products.push({...products[3],productId:'suelo-qa',sku:'QA-FLOOR',family:kind==='door'?'carpinterias':'pavimentos',displayName:'Suelo QA',description:'Tarifa de prueba',commercial:{...products[3].commercial,netUnitPrice:32,unit:kind==='door'?'ud':kind==='skirting'?'ml':'m2'}});
   const result=C.importCollection(C.createCatalog({catalogId:'piloto-sintetico-qa',studioId:RubikCatalogUI.studioId,name:'Piloto',at}),products,{today:'2026-11-14',at});
   C.saveCatalog(localStorage,result.catalog);
  },{kind,products:require('../../assets/cat-ia/fixtures/pilot-collection.json').products.filter(x=>x.family!=='carpinterias')});
  await p.evaluate(()=>FloorPlanBudgetUI.open());
  const row=kind!=='floor'?p.locator('#budgetDialog tr[data-item="'+(kind==='door'?'opening:door':'skirting')+'"]'):p.locator('#budgetDialog tr[data-item^="floor:"]').first();
  const id=await row.getAttribute('data-item');
  const rate=row.locator('.mod-rate');
  await rate.locator('summary').click();
  await rate.locator('button').waitFor();
  assert.equal(await rate.locator('option').count(),1);
  const old=await p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot());
  accept=false;await rate.locator('button').click();accept=true;
  assert.deepEqual(await p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot()),old);
  await rate.locator('button').click();
  await p.screenshot({path:'output/floor-rates-'+kind+'/rate-'+width+'.png'});
  const saved=()=>p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot().items);
  const items=await saved(),line=items.find(i=>i.id===id);
  assert.equal(line.unitPrice,32);
  assert.match(line.priceSource.label,/QA-FLOOR/);
  assert.equal(items.filter(i=>i.priceSource?.label?.includes('QA-FLOOR')).length,1);
  await p.reload();
  await p.waitForFunction(()=>window.FloorPlanBudgetUI && project.rooms.length);
  await p.evaluate(()=>FloorPlanBudgetUI.open());
  assert.deepEqual((await saved()).find(i=>i.id===id),line);
  await rate.locator('summary').click();
  await rate.locator('select').waitFor();
  assert.equal(await rate.locator('.mod-enquiry').count(),0);
  await row.locator('[data-field=review]').check();
  await rate.locator('summary').click();
  const draft=rate.locator('.mod-enquiry');
  await draft.waitFor();
  assert.ok(await draft.isDisabled());
  await rate.locator('input').fill('Proveedor QA');
  await draft.scrollIntoViewIfNeeded();
  await p.screenshot({path:'output/floor-rates-'+kind+'/draft-'+width+'.png'});
  assert.ok(await p.locator('#budgetDialog').evaluate(n=>n.scrollWidth<=n.clientWidth+2));
  assert.ok(await rate.evaluate(n=>{
   const other=n.closest('td').nextElementSibling.getBoundingClientRect();
   return [...n.querySelectorAll('input,button,select')].every(el=>{
    const r=el.getBoundingClientRect();
    return r.right<=other.left||r.bottom<=other.top||r.left>=other.right||r.top>=other.bottom;
   });
  }));
  const [file]=await Promise.all([p.waitForEvent('download'),draft.click()]);
  const body=require('fs').readFileSync(await file.path(),'utf8');
  assert.ok(body.includes('Proveedor QA')&&body.includes('QA-FLOOR')&&body.includes(line.quantity.value+' '+({door:'ud',skirting:'m',floor:'m²'})[kind]));
  assert.ok(!body.includes('Tarifa sintética')&&!body.includes('€'));
  if(kind==='floor')assert.match(body,/estimado/);
  await p.click('.budget-quotes summary');
  const group=p.locator('.budget-quotes');
  const product=group.locator('fieldset label').filter({hasText:'QA-FLOOR'});
  await product.locator('input').check();
  await group.locator('[name=supplierId]').fill('P1');
  await group.locator('[name=company]').fill('Empresa QA');
  await group.locator('[name=email]').fill('qa@example.org');
  await group.getByText('Crear solicitud agrupada').click();
  const [rfq]=await Promise.all([p.waitForEvent('download'),group.getByText('Descargar solicitud').click()]);
  const request=require('fs').readFileSync(await rfq.path(),'utf8');
  assert.match(request,/QA-FLOOR/);assert.doesNotMatch(request,/Tarifa sintética/);
  const before=await saved();
  await p.evaluate(()=>{
   const original=RubikCatalogUI.activeCatalogs;
   RubikCatalogUI.activeCatalogs=()=>original().map(c=>({...c,revision:'changed'}));
  });
  const downloads=[];
  p.on('download',d=>downloads.push(d));
  await draft.click();
  await p.locator('#budgetStatus').filter({hasText:'Reabre la partida'}).waitFor({state:'attached'});
  assert.deepEqual(await saved(),before);
  assert.equal(downloads.length,0);
  await p.context().close();
  console.log(width,'PASS');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
