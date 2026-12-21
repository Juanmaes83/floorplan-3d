const out=process.env.ANA_DIR||'output/ana';require('fs').mkdirSync(out,{recursive:true});
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const env=await require('../../tests/ux07/kit.cjs').start(),b=env.browser;
try{await Promise.all([[390,844],[844,390],[1440,900]].map(async([width,height])=>{for(let i=0;i<15;i++){
const t=width<1000,p=await b.newPage({viewport:{width,height},isMobile:t,hasTouch:t,locale:'es-ES'});p.setDefaultTimeout(5000);p.on('pageerror',e=>(process.exitCode=1,console.log('ERROR',width,i,e.message)));
try{const go=async l=>{await (t?l.tap():l.click());await p.waitForTimeout(500)};
await p.goto(process.env.MOD_URL||env.base,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForSelector('html[data-editor-ready=true] #welcomeExample',{timeout:30000});
await go(p.locator('#welcomeExample'));const open=()=>go(p.getByText('Analizar',{exact:true}).filter({visible:true}).first());await open();
const w=p.locator('#professionalWorkspace');await w.waitFor();
const route=['','site-report','areas','floors','calibration','pdf-measurement','site-visit','plan-check','orientation','sun','room-sun','territory','exterior','parapets','exterior-review'][i];
const a=i?w.locator('[data-route="'+route+'"]:visible').first():w.locator('button:visible').first(),name=await a.innerText();
await a.scrollIntoViewIfNeeded();await p.waitForTimeout(300);
const info=await a.evaluate(e=>{let r=e.getBoundingClientRect();return [r.height,e.scrollWidth>e.clientWidth+1,document.documentElement.scrollWidth>innerWidth]});
if(i===0)await p.screenshot({path:out+'/'+width+'-start.png'});
await go(a);await p.waitForTimeout([12,13].includes(i)?3500:450);
const dest=await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open],[role=dialog]')].filter(e=>e.offsetWidth).at(-1)||document.querySelector('#professionalWorkspace');return [d?.id,d?.offsetWidth?d.innerText.slice(0,95):document.body.innerText.slice(0,85),document.documentElement.scrollWidth>innerWidth,d?.scrollWidth>d?.clientWidth+2]});
if(i===14)await w.getByText('Desmarcar revisión',{exact:false}).first().scrollIntoViewIfNeeded({timeout:400}).catch(()=>{});
await p.screenshot({path:out+'/'+width+'-'+i+'.png'});const after=await p.evaluate(()=>[document.querySelector('#professionalWorkspace')?.offsetWidth,document.querySelector('.perla-sem-base')?.innerText,document.querySelector('#stage')?.className,document.querySelector('dialog[open]')?.innerText.slice(-130)]);console.log(JSON.stringify({width,i,name,info,dest,after}));
const expected=[null,'siteReportDialog','surfaceSheetDialog',null,null,'pdfMeasurementDialog','siteVisitDialog','planAnalysisDialog','solarDialog','solarDialog','planAnalysisDialog','territoryDialog',null,null,null][i];
if(info[1]||info[2]||dest[2]||dest[3]||(expected?dest[0]!==expected:i===14?!after[1]?.startsWith('1 de 4'):after[0]!==0)||(i===12&&!after[2].includes('is3d')))throw Error('Unexpected destination, progress or overflow');
}catch(e){process.exitCode=1;console.log(width,i,'FAIL',e.message.slice(0,140))}finally{await p.close()}
}}))}finally{await env.stop()}})()
