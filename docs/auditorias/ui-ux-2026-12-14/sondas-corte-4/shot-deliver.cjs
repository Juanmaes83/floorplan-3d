const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const [root,out,mode,w,h]=process.argv.slice(2);
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm','.glb':'model/gltf-binary'};
(async()=>{const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));const b=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROME});const ctx=await browser.newContext({viewport:{width:+w||1440,height:+h||900}});
await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());const page=await ctx.newPage();
await page.addInitScript(()=>{try{localStorage.setItem('rubik-sota-floorplan-lang','es');}catch{}});
await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');
if(mode==='ejemplo'){await page.click('#welcomeExample');await page.waitForTimeout(2500);}
await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open('deliver');});await page.waitForTimeout(1500);
const txt=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .professional-index>.professional-delivery-group')].map(g=>'## '+g.dataset.group+' | '+g.querySelector('h2').textContent+' | '+(g.querySelector('.perla-group-sub')?.textContent||'')+'\n'+[...g.querySelectorAll('.professional-card')].map(c=>'  '+c.dataset.entregaCode+' '+c.querySelector('h3')?.textContent+' | '+(c.querySelector('.professional-state')?.textContent||'').slice(0,70)+' | '+[...c.querySelectorAll('button[data-route]')].map(b=>b.textContent.trim()).join(' / ')).join('\n')).join('\n'));
console.log(txt);
await page.screenshot({path:out+'-top.png'});
await page.evaluate(()=>document.querySelector('#professionalWorkspace .professional-index').scrollIntoView());await page.waitForTimeout(300);await page.screenshot({path:out+'-index.png'});
await browser.close();server.close();})();
