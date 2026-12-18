const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [width,height] of require('./viewports.cjs')){
  const p=await b.newPage({locale:'es-ES',viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});p.setDefaultTimeout(6000);p.on('pageerror',console.error);
  await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
  const fixture=await p.evaluate(()=>{
   const x=structuredClone(project);x.rooms=[];x.objects=[];x.openings=[];x.name='MOD ocho muros';
   x.walls=Array.from({length:8},(_,i)=>({id:'wal_mod_'+i,start:{x:0,y:i*1500},end:{x:i===7?4890:4000,y:i*1500},heightMm:3000,thicknessMm:120,status:'new',structure:'unknown',source:{method:'manual',review:'unreviewed'}}));
   Core.validate(x);return x;
  });
  await p.setInputFiles('#fileIn',{name:'ocho.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await p.waitForFunction(()=>project.walls.length===8);
  await p.click('#workArea-budget');await p.click('[data-route="quantities"]');
  const rows=p.locator('#modFaces tbody tr');
  assert.equal(await rows.count(),8);assert.match(await p.innerText('#wallBreakdown output'),/98,67/);
  const total=await p.innerText('#quantitySummary');
  for(let i=0;i<5;i++)await rows.nth(i).locator('input').check();
  await p.check('#onlyWalls');assert.equal(await rows.count(),5);
  const [exported]=await Promise.all([p.waitForEvent('download'),p.click('#quantityDownload')]);
  const lines=require('node:fs').readFileSync(await exported.path(),'utf8').trim().split(/\r?\n/);
  assert.equal(lines.length,6);
  assert.deepEqual(lines.slice(1).map(l=>l.split(';')[0].replaceAll('"','')).sort(),fixture.walls.slice(0,5).map(w=>w.id).sort());
  await p.uncheck('#onlyWalls');assert.equal(await rows.count(),8);
  assert.equal(await p.innerText('#quantitySummary'),total);
  await p.selectOption('#wallItem','paint');
  assert.match(await p.innerText('#wallBreakdown output'),/197,34/);
  await p.selectOption('#wallItem','partition-new');
  assert.match(await p.innerText('#wallBreakdown output'),/98,67/);
  await p.selectOption('#wallItem','');
  await p.getByRole('button',{name:'Limpiar',exact:true}).click();
  await rows.nth(4).locator('input').check();
  let accept=true;p.on('dialog',d=>accept?d.accept():d.dismiss());
  await p.evaluate(products=>{
   const C=RubikCatalogProduct,at='2026-11-14T14:00:00.000Z';
   products.push({...products[3],productId:'tabique-qa',sku:'QA-TAB',family:'revestimientos',displayName:'Tabique QA',description:'Tarifa de prueba',commercial:{...products[3].commercial,netUnitPrice:32}});
   const result=C.importCollection(C.createCatalog({catalogId:'piloto-sintetico-qa',studioId:RubikCatalogUI.studioId,name:'Piloto',at}),products,{today:'2026-11-14',at});
   C.saveCatalog(localStorage,result.catalog);
  },require('../../assets/cat-ia/fixtures/pilot-collection.json').products);
  await p.click('#modCatalog');
  await p.waitForSelector('#catalogDialog[open]');
  await p.evaluate(()=>document.querySelector('#catalogDialog').close());
  await p.click('[data-route="quantities"]');
  await p.selectOption('#wallItem','partition-new');
  await p.check('#onlyWalls');
  assert.match(await p.innerText('#modBudgetScope'),/toda la partida/);
  if(await rows.count()===0){
   assert.ok(await p.isDisabled('#modBudget'));
   await p.uncheck('#onlyWalls');
  }
  await p.click('#modBudget');
  await p.waitForSelector('#budgetDialog[open]');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.item),'partition-new');
  const rate=p.locator('#budgetDialog tr[data-item="partition-new"] .mod-rate');
  await rate.locator('summary').click();
  await rate.locator('button').waitFor();
  assert.equal(await rate.locator('option').count(),1);
  const old=await p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot());
  accept=false;await rate.locator('button').click();accept=true;
  assert.deepEqual(await p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot()),old);
  await rate.locator('button').click();
  await p.screenshot({path:'output/rate-'+width+'.png'});
  const saved=()=>p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot().items.find(i=>i.id==='partition-new'));
  const line=await saved();
  assert.equal(line.unitPrice,32);assert.match(line.priceSource.label,/piloto-sintetico-qa/);
  assert.equal(line.review.status,'unreviewed');assert.equal(line.quantity.value,98.67);
  await p.evaluate(()=>document.querySelector('#budgetDialog').close());
  await p.click('[data-route="quantities"]');
  assert.deepEqual(await p.evaluate(()=>[...RubikViews.wallSelection()]),['wal_mod_4']);
  await p.click('#modFinish');
  assert.equal(await p.inputValue('#surfaceWallTarget'),'wal_mod_4');
  await p.reload();await p.waitForFunction(()=>window.FloorPlanApp?.project?.walls.length===8);
  assert.deepEqual(await saved(),line);
  console.log('PASS 8 → 5 → 8 · 98,67 m²',width);await p.close();}
 }finally{await b.close();}
})();
