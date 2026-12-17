const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({locale:'es-ES'});p.setDefaultTimeout(6000);p.on('pageerror',console.error);
  await p.goto('http://127.0.0.1:8147/');await p.click('#welcomeExample');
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
  await p.uncheck('#onlyWalls');assert.equal(await rows.count(),8);
  assert.equal(await p.innerText('#quantitySummary'),total);
  await p.selectOption('#wallItem','paint');
  assert.match(await p.innerText('#wallBreakdown output'),/197,34/);
  await p.selectOption('#wallItem','partition-new');
  assert.match(await p.innerText('#wallBreakdown output'),/98,67/);
  await p.selectOption('#wallItem','');
  await p.getByRole('button',{name:'Limpiar',exact:true}).click();
  await rows.nth(4).locator('input').check();
  p.on('dialog',d=>d.accept());
  await p.click('#modCatalog');
  await p.waitForSelector('#catalogDialog[open]');
  await p.evaluate(()=>document.querySelector('#catalogDialog').close());
  await p.click('[data-route="quantities"]');
  await p.selectOption('#wallItem','partition-new');
  await p.click('#modBudget');
  await p.waitForSelector('#budgetDialog[open]');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.item),'partition-new');
  await p.evaluate(()=>document.querySelector('#budgetDialog').close());
  await p.click('[data-route="quantities"]');
  assert.deepEqual(await p.evaluate(()=>[...RubikViews.wallSelection()]),['wal_mod_4']);
  await p.click('#modFinish');
  assert.equal(await p.inputValue('#surfaceWallTarget'),'wal_mod_4');
  console.log('PASS 8 → 5 → 8 · 98,67 m²');
 }finally{await b.close();}
})();
