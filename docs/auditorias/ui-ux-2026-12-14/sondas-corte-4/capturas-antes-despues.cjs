// Capturas antes/después del corte 4: índice de Entregar por tareas. Uso: node shots.cjs <root> <outdir> <prefix>
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const [root,out,prefix]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
(async()=>{const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;const browser=await chromium.launch();
for(const lang of ['es','en'])for(const [view,vp] of [['escritorio',{width:1440,height:900}],['movil',{width:390,height:844}]]){
 const touch=view==='movil',ctx=await browser.newContext({viewport:vp,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1});await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await ctx.newPage();await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');await page.click('#welcomeExample');await page.waitForTimeout(2500);
 await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open('deliver');});await page.waitForTimeout(2000);
 for(const g of ['documentation','coordination','final']){const ok=await page.evaluate(g=>{const e=document.querySelector(`#professionalWorkspace .professional-index [data-group="${g}"]`);if(!e)return false;e.scrollIntoView({block:'start'});scrollBy(0,-8);return true;},g);if(!ok)continue;
  await page.waitForTimeout(400);if(CJK.test(await page.evaluate(()=>document.body.innerText)))console.log('CJK!',lang,view,g);
  await page.screenshot({path:path.join(out,`${prefix}-${g}-${lang}-${view}.png`)});}
 await ctx.close();}
await browser.close();server.close();})();
