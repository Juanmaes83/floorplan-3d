const assert=require('node:assert/strict'),fs=require('fs');
const out=process.env.QA_DIR||'output/anaFlow';fs.mkdirSync(out,{recursive:true});
(async()=>{const env=await require('../../tests/ux07/kit.cjs').start();
try{for(const [width,height] of [[390,844],[844,390],[1440,900]]){
const t=width<=960,p=await env.browser.newPage({viewport:{width,height},isMobile:t,hasTouch:t,locale:'es-ES'}),errors=[];
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7500);
const click=async selector=>{let l=p.locator(selector).first();await(t?l.tap():l.click());await p.waitForTimeout(500)};
const shot=n=>p.screenshot({path:out+'/'+width+'-'+n+'.png'});
try{
await p.goto(process.env.MOD_URL||env.base,{waitUntil:'domcontentloaded',timeout:30000});await click('html[data-editor-ready=true] #welcomeExample');
await click('#workArea-analyze');const route=id=>click('#professionalWorkspace [data-route="'+id+'"]');
await click('.ana-rooms summary');await click('.ana-rooms button');await shot('room');await click('#workArea-analyze');
await route('room-sun');await p.fill('#planAnalysisInput','2026-03-20');await click('#planAnalysisDialog button:has-text("Configurar y volver")');
for(const [id,value] of Object.entries({NorthInput:'20',Latitude:'40.4',Longitude:'-3.7',TimeZone:'Europe/Madrid'}))await p.fill('#solar'+id,value);
await click('#solarSave');await p.waitForSelector('#planAnalysisDialog[open] li');assert.equal(await p.inputValue('#planAnalysisInput'),'2026-03-20');await shot('sun');
await click('#planAnalysisDialog button:has-text("Cerrar")');await route('sun');await p.waitForFunction(()=>window.FloorPlanSolarUI.mode==='solar');await p.waitForSelector('#professionalWorkspace',{state:'hidden'});await p.waitForSelector('#view3d canvas');await p.waitForTimeout(1200);await shot('solar3d');
await click('#workArea-analyze');await route('exterior');await click('.ana-back button:nth-child(2)');await p.waitForTimeout(600);assert.equal(await p.innerText('[data-mode=orbit]'),'Vista lateral');await shot('facade');await click('#workArea-analyze');await route('exterior-review');assert.match(await p.innerText('#professionalWorkspace'),/Con vista 3D/);await route('parapets');await p.waitForSelector('#roofParapetHeight');await p.check('#roofParapetEnabled');await p.fill('#roofParapetHeight','950');assert.match(await p.innerText('#anaParapetPreview'),/950/);await shot('parapet');
 if(t){await p.waitForSelector('.ana-back button:nth-child(2)',{state:'hidden'});await click('#tgPanel');await p.waitForSelector('.ana-back button:nth-child(2)')}
 assert.deepEqual(errors,[]);console.log(width,'PASS');
}catch(e){console.log(width,e.message.slice(0,200),errors);await shot('error');process.exitCode=1}finally{await p.close()}
}}finally{await env.stop()}})()
