const out=process.env.ENT_DIR||'output/entLoop';
const ids='moodboard-palette renovation-compare bpdpOpen3d-blueprint bpdpOpen3d-despiece render-flow render-facade'.split(' ');
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const env=await require('../../tests/ux07/kit.cjs').start(),b=env.browser;
fs.mkdirSync(out,{recursive:true});try{await Promise.all([[390,844],[844,390],[1440,900]].map(async([width,height])=>{for(const id of ids){
const t=width<1000,p=await b.newPage({viewport:{width,height},isMobile:t,hasTouch:t,locale:'es-ES'});p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERROR',width,id,e.message));
const go=async l=>{await (t?l.tap():l.click());await p.waitForTimeout(500)};
try{const events=[];p.on('download',d=>events.push(d.suggestedFilename()));p.on('popup',()=>events.push('popup'));await p.goto(process.env.MOD_URL||env.base,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForSelector('html[data-editor-ready=true] #welcomeExample',{timeout:30000});
await go(p.locator('#welcomeExample'));const open=()=>go(p.getByText('Entregar',{exact:true}).filter({visible:true}).first());await open();
const w=p.locator('#professionalWorkspace');await w.waitFor();
await p.waitForTimeout(300);
if(id===ids[0])await p.screenshot({path:out+'/'+width+'-start.png'});
const button=w.locator('[data-route="'+id+'"]:visible,#'+id+':visible').first();
const assert=require('node:assert/strict');
const start=Date.now();
if(width===844)assert.notEqual(await w.locator('.professional-dock').evaluate(n=>getComputedStyle(n).position),'sticky');
if(id.startsWith('render')){
 await button.click();await p.locator('#renderFlowCancelLoad').click({timeout:8000});
 await p.waitForFunction(()=>!document.querySelector('#renderFlowDialog').open&&!document.body.classList.contains('m3d')&&window.FloorPlanProfessionalUI.area==='deliver');
}
await go(button);
const wait=sel=>p.waitForSelector(sel,{timeout:60000});
if(id.startsWith('bpdp')){
 const opener='#'+id.replace('Open3d','Open');
 await wait(opener);await go(p.locator(opener));
 await p.waitForFunction(()=>!!window.BPDP?.studio,null,{timeout:45000});
}else if(id.startsWith('render')){
 await wait('#renderFlowCapture:enabled');
 await go(p.locator('#renderFlowCapture'));
 await wait('#renderFlowDownloadDelivery:enabled');
 const file=p.waitForEvent('download',{timeout:15000});
 await go(p.locator('#renderFlowDownloadDelivery'));
 const bytes=fs.readFileSync(await (await file).path());fs.writeFileSync(out+'/'+width+'-'+id+'-download.png',bytes);
 assert.equal(bytes.toString('ascii',1,4),'PNG');events.push(bytes.length);
}else{
 await wait('#moodboardClose');
 const rect=await p.locator('#moodboardClose').boundingBox();assert(rect.y>=0&&rect.y+rect.height<=height,'close outside');
 if(id==='moodboard-palette'){
 await go(p.locator('#moodboardDialog .ai-render-head button').first());
 await go(p.locator('.mb-quick [aria-pressed]').first());
 assert(await p.locator('.ent-board').evaluate(n=>n.scrollWidth>n.clientWidth||n.clientWidth>=1280),'zoom');
 }else{
 await go(p.locator('.mb-alternatives button').first());
 await wait('.mb-compare summary');await go(p.locator('.mb-compare summary'));
 await wait('.ent-jump');await go(p.locator('.ent-jump'));
 assert(await p.locator('.ent-save').evaluate(n=>n===document.activeElement));
 }
}
events.push(Date.now()-start);
const data=await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open],[role=dialog]')].filter(e=>e.offsetWidth).at(-1);return [d?.id||'',(d||document.body).innerText.slice(0,84),document.documentElement.scrollWidth>innerWidth+1,d?d.scrollWidth>d.clientWidth+2:false,document.querySelector('#professionalWorkspace')?.hidden]});
console.log(JSON.stringify({width,id,data,events}));await p.screenshot({path:out+'/'+width+'-'+id+'.png',timeout:6500});if(id.startsWith('render')){await go(p.locator('#renderFlowClose'));await wait('#professionalWorkspace[data-area=deliver]')}
}catch(e){await p.screenshot({path:out+'/'+width+'-'+id+'-fail.png'}).catch(()=>{});console.log('FAIL',width,id,e.message.slice(0,110));process.exitCode=1}finally{await p.context().close()}
}}))}finally{await env.stop()}})()
