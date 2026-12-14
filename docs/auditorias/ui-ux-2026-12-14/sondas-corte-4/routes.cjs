const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=process.argv[2];
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm','.glb':'model/gltf-binary'};
(async()=>{const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));const b=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROME});const ctx=await browser.newContext({viewport:{width:1440,height:900}});
await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());const page=await ctx.newPage();
await page.addInitScript(()=>{try{localStorage.setItem('rubik-sota-floorplan-lang','es');}catch{}});
await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');
if(process.argv[3]==='ejemplo'){await page.click('#welcomeExample');await page.waitForTimeout(2500);}
await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
for(const a of ['analyze','budget','deliver']){await page.evaluate(a=>FloorPlanProfessionalUI.open(a),a);await page.waitForTimeout(800);
 const r=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace [data-route]')].filter(b=>!b.closest('[data-module="studio-vision"]')).map(b=>{const c=b.closest('.professional-card');return `${b.dataset.route}|${c?.dataset.entregaCode||''}|${(c?.querySelector('h3')?.textContent||'').trim().slice(0,50)}|${b.textContent.trim().slice(0,45)}|${b.disabled?'DIS':''}`;}));
 const g=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .professional-delivery-group h2, #professionalWorkspace [data-group] > h2')].map(h=>h.textContent.trim()));
 console.log('### '+a+' groups: '+g.join(' / '));console.log(r.join('\n'));}
await browser.close();server.close();})();
