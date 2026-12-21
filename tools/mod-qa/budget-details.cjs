require('fs').mkdirSync('output/budgetAudit',{recursive:true});const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const env=await require('../../tests/ux07/kit.cjs').start(),b=env.browser;
try{for(const [width,height] of [[390,844],[844,390],[1440,900]]){
const t=width<1000,p=await b.newPage({viewport:{width,height},isMobile:t,hasTouch:t,locale:'es-ES'});p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERROR',e.message));
const go=async l=>{await (t?l.tap():l.click());await p.waitForTimeout(500)};
await p.goto(process.env.MOD_URL||env.base,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForSelector('html[data-editor-ready=true] #welcomeExample',{timeout:30000});
await go(p.locator('#welcomeExample'));const open=()=>go(p.getByText('Presupuestar',{exact:true}).filter({visible:true}).first());await open();
const w=p.locator('#professionalWorkspace');await w.waitFor();
await go(w.locator('[data-route=budget-edit]').first());const d=p.locator('#budgetDialog');
const sections=d.locator('details > summary:visible');const names=await sections.allInnerTexts();console.log(width,JSON.stringify(names.slice(0,12)));
for(const label of new Set(names)){
 const l=d.locator('summary').filter({hasText:label}).first();
 if(!await l.isVisible())continue;
 if(!await l.evaluate(e=>e.parentNode.open))await go(l);
 await l.evaluate(e=>e.scrollIntoView({block:'start'}));const panel=l.locator('..');
 console.log(width,label,JSON.stringify(await panel.locator('button:visible').allInnerTexts()).slice(0,180),await d.evaluate(e=>e.scrollWidth-e.clientWidth));
 await p.screenshot({path:'output/budgetAudit/'+width+'-detail'+names.indexOf(label)+'.png'});
 if(await l.evaluate(e=>e.parentNode.open))await go(l);
}
await p.close()}}finally{await env.stop()}})()
