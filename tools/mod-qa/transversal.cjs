const assert=require('node:assert/strict'),fs=require('fs');
const out=process.env.TR_DIR||'output/trNav';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const env=await require('../../tests/ux07/kit.cjs').start();
 try{
 for(const [width,height] of [[390,844],[844,390],[1440,900],[320,568],[667,375]]){
 const touch=width<1000;
 const p=await env.browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'es-ES'});
 p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
 try{
 await p.goto(process.env.MOD_URL||env.base,{waitUntil:'domcontentloaded'});
 const click=async s=>{const b=p.locator(s);await(touch?b.tap():b.click());await p.waitForTimeout(450)};
 await click('html[data-editor-ready=true] #welcomeExample');
 const project=()=>p.evaluate(()=>JSON.stringify([FloorPlanApp.entryId,FloorPlanApp.project]));
 const start=await project();
 for(const area of ['analyze','budget','deliver','budget','analyze','design']){
 await click('#workArea-'+area);
 const state=await p.evaluate(()=>{
 const w=document.querySelector('#professionalWorkspace');
 return [w.hidden?'design':w.dataset.area,document.documentElement.scrollWidth>innerWidth+1,document.querySelectorAll('dialog[open]').length];
 });
 assert.deepEqual(state,[area,false,0]);
 assert.equal(await project()===start,true,'modelo cambiado');
 await p.screenshot({path:out+'/'+width+'-'+area+'.png'});
 console.log(width,area,'PASS');
 }
 }catch(e){console.error(width,e.message.slice(0,200));process.exitCode=1}finally{await p.close()}
 }
 }finally{await env.stop()}
})();
