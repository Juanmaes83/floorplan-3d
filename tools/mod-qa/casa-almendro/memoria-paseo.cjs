// H-01 · memoria del paseo con el puntero capturado. Uso: CHROME=<chrome completo> HEADED=1 xvfb-run -a node tools/mod-qa/casa-almendro/memoria-paseo.cjs bloqueo
// Sirve la raíz del repositorio en 127.0.0.1:8123. Sin CHROME usa el Chromium reducido, que es el que hace crecer la memoria.
const {chromium}=require('playwright'),{execSync}=require('child_process');
const rss=pid=>{const o=execSync('ps -eo pid,ppid,rss,args --no-headers').toString().split('\n').map(l=>l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean);const ids=new Set([String(pid)]);for(let i=0;i<6;i++)for(const m of o)if(ids.has(m[2]))ids.add(m[1]);const r={};for(const m of o)if(ids.has(m[1])){const k=(m[4].match(/--type=([\w-]+)/)||[,'browser'])[1];r[k]=(r[k]||0)+Math.round(m[3]/1024);}return `nav ${r.browser} pag ${r.renderer} gpu ${r['gpu-process']}`;};
const mode=process.argv[2];
(async()=>{const sv=await chromium.launchServer({headless:!process.env.HEADED,executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),b=await chromium.connect(sv.wsEndpoint()),pid=sv.process().pid;
const p=await b.newPage({viewport:{width:1152,height:720}});p.setDefaultTimeout(60000);
await p.addInitScript(m=>{if(m==='tactil')Element.prototype.requestPointerLock=undefined;window.cnt={};const c=(k)=>cnt[k]=(cnt[k]||0)+1;const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{c('raf');f(t)});for(const e of ['mousemove','pointermove','pointerlockchange','pointerlockerror'])addEventListener(e,()=>c(e),true);},mode);
await p.goto('http://127.0.0.1:8123/index.html');await p.waitForFunction(()=>window.FloorPlanBuildingUI);await p.waitForTimeout(1500);
await p.setInputFiles('#fileIn',process.cwd()+'/tools/mod-qa/casa-almendro/casa-almendro.json');await p.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2);
await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/^Escena 3D/.test(b.textContent.trim())).click());await p.waitForFunction(()=>window.View3D?.walkPose&&document.querySelector('#nav3dMode-walk,[data-mode="walk"]'));await p.waitForTimeout(6000);
await p.evaluate(()=>(document.querySelector('#nav3dMode-walk')||document.querySelector('[data-mode="walk"]')).click());await p.waitForTimeout(1500);console.log(mode,'antes',rss(pid));
await p.click('#walkStart');await p.waitForTimeout(1000);console.log('bloqueo',await p.evaluate(()=>!!document.pointerLockElement));


const ids=await p.evaluate(()=>FloorPlanApp.project.rooms.map(r=>r.id));
if(process.env.COSTE){for(let v=0;v<2;v++)console.log(JSON.stringify(await p.evaluate(ids=>ids.map(i=>{const t=performance.now();View3D.walkToRoom(i);return Math.round(performance.now()-t);}),ids)));}
else{const t0=Date.now();let k=0;while(Date.now()-t0<150000){await p.evaluate(i=>View3D.walkToRoom(i),ids[k%6]);for(let i=0;i<20;i++){await p.mouse.move(400+((k*7+i*9)%300),360);await p.waitForTimeout(80);}if(k++%10==0)console.log(Math.round((Date.now()-t0)/1000)+'s',rss(pid),JSON.stringify(await p.evaluate(()=>cnt)));}}
await sv.close();process.exit(0)})().catch(e=>{console.error(String(e).slice(0,400));process.exit(1)});
