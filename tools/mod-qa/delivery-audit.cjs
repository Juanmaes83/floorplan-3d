const out=process.env.ENT_DIR||'output/entReview';
const ids='surface-sheet sheet budget economic-dossier dossier presentation prepare-views render-flow render-facade moodboard moodboard-palette delivery3dPreview bpdpOpen3d-blueprint bpdpOpen3d-despiece pelicula-efectos pelicula-example gesture-presentation construction-plan-from-deliver studio-hero renovation-alternatives renovation-compare story-layers review client-view client-file client-renovation e3-entregas sceneExportOpen compare-projects villa-linde studio export-project export-dxf'.split(' ');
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
await go(button);await p.waitForTimeout(900);
const data=await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open],[role=dialog]')].filter(e=>e.offsetWidth).at(-1);return [d?.id||'',(d||document.body).innerText.slice(0,84),document.documentElement.scrollWidth>innerWidth+1,d?d.scrollWidth>d.clientWidth+2:false,document.querySelector('#professionalWorkspace')?.hidden]});
console.log(JSON.stringify({width,id,data,events}));await p.screenshot({path:out+'/'+width+'-'+id+'.png',timeout:6500})
}catch(e){console.log('FAIL',width,id,e.message.slice(0,110));process.exitCode=1}finally{await p.context().close()}
}}))}finally{await env.stop()}})()
