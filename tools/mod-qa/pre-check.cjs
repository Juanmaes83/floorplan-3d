const assert=require('node:assert/strict'),out=process.env.PRE_DIR||'output/preCheck';
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const env=await require('../../tests/ux07/kit.cjs').start(),b=env.browser;
fs.mkdirSync(out,{recursive:true});try{for(const [width,height] of [[390,844],[844,390],[1440,900]]){
const t=width<1000,p=await b.newPage({viewport:{width,height},isMobile:t,hasTouch:t,locale:'es-ES'});p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERROR',e.message));
const go=async l=>{await (t?l.tap():l.click());await p.waitForTimeout(500)};
try{await p.goto(process.env.MOD_URL||env.base,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForSelector('html[data-editor-ready=true] #welcomeExample',{timeout:30000});
await go(p.locator('#welcomeExample'));const open=()=>go(p.getByText('Presupuestar',{exact:true}).filter({visible:true}).first());await open();
const w=p.locator('#professionalWorkspace');await w.waitFor();
const shot=async n=>{await p.screenshot({path:out+'/'+width+'-'+n+'.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))};
const click=s=>go(p.locator(s).first());
await shot('start');assert(await p.locator('.pre-actions').evaluate(n=>n.getBoundingClientRect().top<innerHeight));await click('.pre-actions button:has-text("Ofertas")');await p.waitForSelector('.budget-quotes[open] [name=supplierId]');await shot('quote');
await click('#budgetClose');await click('[data-route=quantities]');await click('#quantityDialog button:has-text("Ver partida")');
assert.match(await p.evaluate(()=>document.activeElement?.dataset.item||''),/^floor:/);await shot('origin');
await click('.pre-quick button:has-text("Cantidades")');await p.waitForSelector('#quantityDialog[open]');for(const table of ['quantityFloors','quantityOpenings','quantityWalls']){
 await click('#'+table+' tbody button');await click('.pre-quick button:has-text("Cantidades")');await p.waitForSelector('#quantityDialog[open]');
}
await p.keyboard.press('Escape');await p.waitForTimeout(600);
await click('.pre-actions button:has-text("Editar partidas")');await p.selectOption('#preFilter','missing');
assert(await p.locator('#budgetDialog tr[data-item]:visible').count()>0);await shot('missing');
await click('.pre-quick button:has-text("BC3")');await p.waitForSelector('#budgetBc3[open]');assert.equal(await p.inputValue('#preFilter'),'missing');
await click('.pre-quick button:has-text("Revisar entrega")');await shot('review');assert(await p.locator('.pre-review').evaluate(e=>e.getBoundingClientRect().top<innerHeight));
await click('#budgetClose');await click('.pre-actions button:has-text("Plan de obra")');await p.waitForSelector('#planDialog[open]');console.log(width,'PASS');
}catch(e){console.log(width,e.message.slice(0,240));await p.screenshot({path:out+'/'+width+'-error.png'});process.exitCode=1}finally{await p.close()}
}}finally{await env.stop()}})()
