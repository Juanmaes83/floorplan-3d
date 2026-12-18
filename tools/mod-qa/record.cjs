const assert=require('node:assert/strict');
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
for(const [width,height] of require('./viewports.cjs')){
const dir='output/mod/'+process.argv[2]+width;fs.mkdirSync(dir,{recursive:true});
const size={width,height},c=await b.newContext({viewport:size,hasTouch:width<1000,isMobile:width<1000,recordVideo:{dir,size},locale:'es-ES'}),p=await c.newPage();p.setDefaultTimeout(25000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
const log=[];for(const e of ['pageerror','requestfailed','console'])p.on(e,a=>log.push(a.text?.()||a.url?.()||String(a)));
await c.tracing.start({screenshots:true,snapshots:true});
if(process.argv[2]==='labCurve'){
 assert.equal(new URL(process.env.MOD_URL).hostname,'127.0.0.1');
 await c.addInitScript(()=>{globalThis.RUBIK_OP07_STATE='active';});
}
try{await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
if(process.argv[2]==='labCurve'){
 assert.equal(await p.evaluate(()=>FloorPlanCore.op07State()),'active');
 const F=require('../../tests/op07/fixtures.cjs');
 const {project,wall}=F.curved(F.base(),{heightEndMm:2400});
 await p.setInputFiles('#fileIn',{name:'curved.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
 await p.waitForFunction(id=>window.FloorPlanApp?.project?.walls.some(w=>w.id===id&&w.curve&&w.heightEndMm===2400),wall.id);
}
await p.waitForTimeout(1400);
const shot=async n=>p.screenshot({path:dir+'/'+n+'.png'});await shot('plan');
await p.click('button[data-view="3d"]');await p.waitForTimeout(3200);await shot('scene');
if(process.argv[2]==='base')continue;
await p.waitForFunction(()=>FloorPlanApp.viewMode==='3d');
const snapshot=()=>p.evaluate(()=>JSON.stringify(project)),before=await snapshot();
await p.click('#modelCut summary');await p.waitForTimeout(500);
for(const axis of ['X','Y','Z']){
 await p.selectOption('#modelCut select',axis);await p.waitForTimeout(450);await shot(axis);
 const pixels=()=>p.locator('#view3d canvas').first().evaluate(c=>c.toDataURL());
 assert.equal(await p.locator('#rubikLabelLeaders:visible').count(),0);
 const first=await pixels();
 await p.click('#flipCut');await p.waitForTimeout(450);await shot(axis+'flip');assert.notEqual(first===await pixels(),true,'unchanged '+axis);}
assert.equal(before===await snapshot(),true,'cut mutated project');
await p.click('#stopCut');await p.click('button[data-view="2d"]');await p.waitForFunction(()=>!document.body.classList.contains('busy'));
await p.click('#workArea-budget');await p.click('[data-route="quantities"]');await shot('quantities');
await p.click('#modFaces input >> nth=0');await p.check('#onlyWalls');assert.equal(await p.locator('#modFaces tbody tr').count(),1);
const [download]=await Promise.all([p.waitForEvent('download'),p.click('#quantityDownload')]);
assert.equal(fs.readFileSync(await download.path(),'utf8').trim().split(/\r?\n/).length,2);
await p.uncheck('#onlyWalls');for(const opt of (await p.locator('#wallScope option').allTextContents()).slice(1))await p.selectOption('#wallScope',{label:opt});
console.log('rooms',await p.locator('#wallScope option').count());
assert.deepEqual(errors,[]);console.log('PASS',width);
}catch(e){console.log(width,e.message.slice(0,350));process.exitCode=1;}finally{await c.tracing.stop({path:dir+'/trace.zip'});await c.close();fs.writeFileSync(dir+'/log.json',JSON.stringify(log))}}
await b.close()})()
