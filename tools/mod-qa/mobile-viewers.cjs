const out=process.env.ENT_DIR||'output/trans';
const ids=['bpdpOpen3d-blueprint','bpdpOpen3d-despiece'];
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const env=await require('../../tests/ux07/kit.cjs').start(),b=env.browser;
fs.mkdirSync(out,{recursive:true});try{await Promise.all([[390,844],[844,390],[1440,900],[320,568],[667,375]].map(async([width,height])=>{for(const id of ids){
const t=width<1000,p=await b.newPage({viewport:{width,height},isMobile:t,hasTouch:t,locale:'es-ES'});p.setDefaultTimeout(5000);p.on('pageerror',e=>{console.log('ERROR',width,id,e.message);process.exitCode=1});
const go=async l=>{await (t?l.tap():l.click());await p.waitForTimeout(500)};
try{const events=[];p.on('download',d=>events.push(d.suggestedFilename()));p.on('popup',()=>events.push('popup'));await p.goto(process.env.MOD_URL||env.base,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForSelector('html[data-editor-ready=true] #welcomeExample',{timeout:30000});
await go(p.locator('#welcomeExample'));const open=()=>go(p.getByText('Entregar',{exact:true}).filter({visible:true}).first());await open();
const w=p.locator('#professionalWorkspace');await w.waitFor();
await p.waitForTimeout(300);
if(id===ids[0])await p.screenshot({path:out+'/'+width+'-start.png'});
const button=w.locator('[data-route="'+id+'"]:visible,#'+id+':visible').first();
const assert=require('node:assert/strict');

await go(button);
const wait=sel=>p.waitForSelector(sel,{timeout:45000});const opener='#'+id.replace('Open3d','Open');
await wait(opener);await go(p.locator(opener));
await p.waitForFunction(()=>!!window.BPDP?.studio,null,{timeout:45000});
const h=p.locator('dialog.bpdp-host'),btn=h.locator('.bp-controls');
const measure=async tag=>{
 await p.waitForTimeout(700);
 const space=await h.evaluate(n=>{
 const top=n.querySelector('.top').getBoundingClientRect().bottom;
 const bottom=n.querySelector('.dock').getBoundingClientRect().top;
 return {free:Math.round(bottom-top),wide:n.scrollWidth>n.clientWidth+2};
 });
 console.log(width,id,tag,JSON.stringify(space));await p.screenshot({path:out+'/'+width+'-'+id+'-'+tag+'.png'});
 assert(!space.wide);return space.free;
};
const free=await measure('start');
if(!process.env.BEFORE&&t){
 assert.equal(await btn.getAttribute('aria-expanded'),'false');
 await h.locator('select[data-scope]').selectOption({label:'Cocina'});
 await go(btn);const changed=await measure('toggle');
 assert(free>changed && changed>30);
 await go(btn);await p.setViewportSize({width:height,height:width});
 await measure('rotate');
 assert.equal(await h.locator('select[data-scope] option:checked').innerText(),'Cocina');
 assert.equal(await btn.getAttribute('aria-expanded'),'false');
}
await go(h.locator('[data-a=back]'));
await wait(opener);
}catch(e){await p.screenshot({path:out+'/'+width+'-'+id+'-fail.png'}).catch(()=>{});console.log('FAIL',width,id,e.message.slice(0,110));process.exitCode=1}finally{await p.context().close()}
}}))}finally{await env.stop()}})()
