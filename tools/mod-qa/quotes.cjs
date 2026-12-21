const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [width,height] of require('./viewports.cjs')){
  const p=await b.newPage({recordVideo:{dir:'output/bids'},locale:'es-ES',viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});p.setDefaultTimeout(15000);p.on('pageerror',console.error);
  await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
  const open=async()=>{
   await p.evaluate(()=>FloorPlanBudgetUI.open());
   await p.click('.budget-quotes summary');
  };
  await open();
  const root=p.locator('.budget-quotes'),cards=root.locator('.rfq-card');
  const check=root.locator('fieldset input');
  await check.first().check();await check.nth(1).check();
  const snapshot=()=>p.evaluate(()=>FloorPlanBudgetUI.savedSnapshot());
  const before=await snapshot();
  for(const id of ['A','B']){
   await root.locator('[name=supplierId]').fill(id);
   await root.locator('[name=company]').fill('Proveedor '+id);
   await root.locator('[name=email]').fill(id+'@example.org');
   await root.getByText('Crear solicitud agrupada').click();
   await root.getByText('Crear solicitud agrupada').click();
   assert.equal(await cards.count(),id==='A'?1:2,await root.locator('[role=status]').innerText());
   const card=cards.filter({hasText:'Proveedor '+id});
   const fields=card.locator('input');
   await fields.first().fill(id==='A'?'10':'5');
   await fields.nth(1).fill('12');
   await card.locator('summary').click();
   await card.locator('[name=tax]').fill(id==='A'?'10':'21');
   await card.locator('[name=days]').fill(id==='A'?'5':'20');
   await card.locator('[name=none]').check();
   await card.getByText('Guardar oferta').click();
  }
  assert.match(await cards.first().innerText(),/Proveedor B/);
  const values=await root.locator('output').allInnerTexts();
  assert.match(values[0],/Δ 0,00/);
  const amounts=values.map(v=>parseFloat(v.replace(',','.')));
  assert.ok(amounts[1]>amounts[0]);
  assert.equal(+(amounts[1]-amounts[0]).toFixed(2),parseFloat(values[1].split('Δ ')[1].replace(',','.')));
  assert.match(await cards.first().locator('.rfq-total').innerText(),/527,37 EUR.*Δ 0,00 EUR/);
  assert.match(await cards.first().locator('.rfq-total').innerText(),/20 días · Δ 15/);
  assert.match(await cards.last().locator('.rfq-total').innerText(),/529,03 EUR.*Δ 1,66 EUR/);
  const [file]=await Promise.all([p.waitForEvent('download'),cards.first().getByText('Descargar solicitud').click()]);
  const text=require('fs').readFileSync(await file.path(),'utf8');
  assert.match(text,/Proveedor B/);assert.doesNotMatch(text,/Proveedor A/);
  assert.ok(!text.includes('999999999'));
  await check.nth(1).uncheck();
  await root.getByText('Crear solicitud agrupada').click();
  assert.equal(await root.locator('section').count(),2);
  assert.equal(await root.locator('section').last().locator('output').count(),0);
  assert.deepEqual(await snapshot(),before);
  await p.reload();await p.waitForFunction(()=>window.FloorPlanBudgetUI&&project.rooms.length);
  await open();assert.deepEqual(await root.locator('output').allInnerTexts(),values);
  await cards.first().scrollIntoViewIfNeeded();
  await p.screenshot({path:'output/bids/'+width+'.png'});
  assert.ok(await p.locator('#budgetDialog').evaluate(n=>n.scrollWidth<=n.clientWidth+2));
  // A higher net can win when tax is lower. The earlier capture deliberately keeps the original comparison.
  const reverse=cards.filter({hasText:'Proveedor A'});
  await reverse.locator('summary').click();
  await reverse.locator('[name=tax]').fill('0');
  await reverse.getByText('Guardar oferta').click();
  assert.match(await cards.first().innerText(),/Proveedor A/);
  assert.match(await cards.first().locator('.rfq-total').innerText(),/480,94 EUR.*Δ 0,00 EUR/);
  const different=cards.filter({hasText:'Proveedor A'});
  await different.locator('summary').click();
  await different.locator('[name=none]').uncheck();
  await different.locator('[name=exclusions]').fill('Transporte');
  await different.getByText('Guardar oferta').click();
  await root.getByText(/exclusiones distintas/).waitFor();
  assert.doesNotMatch(await root.innerText(),/Δ/);
  const broken=await p.evaluate(()=>{
   document.getElementById('budgetDialog').close();
   const key=Object.keys(localStorage).find(k=>k.startsWith('rubik-rfq-v1:'));
   const records=JSON.parse(localStorage.getItem(key));
   records[0].prices={bad:true};
   localStorage.setItem(key,JSON.stringify(records));
   return {key,raw:localStorage.getItem(key)};
  });
  await open();
  await root.getByText('No se puede leer el archivo de ofertas.').waitFor();
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),broken.key),broken.raw);
  assert.deepEqual(await snapshot(),before);
  await p.context().close();console.log(width,values,'PASS');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
