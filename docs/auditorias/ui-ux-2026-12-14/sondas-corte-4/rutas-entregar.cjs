const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const [root,mode,only]=process.argv.slice(2);
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm','.glb':'model/gltf-binary'};
(async()=>{const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));const b=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROME});
async function boot(){const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await ctx.newPage(),ev={errors:[],downloads:[],popups:[]};page.on('pageerror',e=>ev.errors.push(e.message));page.on('download',d=>ev.downloads.push(d.suggestedFilename()));ctx.on('page',p=>ev.popups.push(p.url()));
 await page.addInitScript(()=>{try{localStorage.setItem('rubik-sota-floorplan-lang','es');}catch{}});
 await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');
 if(mode==='ejemplo'){await page.click('#welcomeExample');await page.waitForTimeout(2000);}
 else{await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanRoomUI.createBlankProject?.();});await page.waitForTimeout(800);}
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open('deliver');});await page.waitForTimeout(1200);return {ctx,page,ev};}
let {ctx,page}=await boot();
const routes=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace [data-route]')].filter(b=>!b.closest('[data-module="studio-vision"],.professional-more,.hero-ent,#perlaCatalog,.panel')).map(b=>({r:b.dataset.route,code:b.closest('[data-entrega-code]')?.dataset.entregaCode||'',label:b.textContent.trim().slice(0,40),dis:b.disabled})));
await ctx.close();
const seen=new Set();
for(const x of routes){if(seen.has(x.r))continue;seen.add(x.r);if(only&&!only.split(',').includes(x.r))continue;
 const b=await boot();const {page,ev}=b;
 const before=await page.evaluate(()=>({toast:document.querySelector('#toast,.toast')?.textContent||'',area:FloorPlanProfessionalUI.area,ws:!document.getElementById('professionalWorkspace').hidden}));
 let err='';try{await page.evaluate(r=>{const b=document.querySelector(`#professionalWorkspace [data-route="${r}"]`);b.scrollIntoView({block:'center'});b.click();},x.r);}catch(e){err=e.message.slice(0,80);}
 await page.waitForTimeout(2500);
 const after=await page.evaluate(r=>{const card=document.querySelector(`#professionalWorkspace [data-route="${r}"]`)?.closest('.professional-card');
  return {dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className).join(','),toast:[...document.querySelectorAll('#toast,.toast,[class*=toast]')].map(t=>t.textContent.trim()).filter(Boolean).join(' | ').slice(0,140),
  area:window.FloorPlanProfessionalUI?.area,ws:!document.getElementById('professionalWorkspace').hidden,status:[...(card?.querySelectorAll('[role=status]')||[])].map(s=>s.textContent.trim()).filter(Boolean).join(' | ').slice(0,140),
  view:document.body.dataset.view||'',hash:location.hash,path:location.pathname};},x.r);
 console.log(JSON.stringify({...x,err,dl:ev.downloads,pop:ev.popups,pe:ev.errors.slice(0,2),...after}));
 await b.ctx.close();}
await browser.close();server.close();})();
