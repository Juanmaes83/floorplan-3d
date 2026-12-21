// Corte 5: Estado actual → crear A/B/C → abrir A con la misma cámara → guardar revisión. node abc5.cjs <root> <out> <lang> <view>
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const [root,out,lang='es',view='escritorio']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const three=require(path.join(root,'tests/helpers/three-module.cjs'));
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
(async()=>{const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
const touch=view==='movil',ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1440,height:900},isMobile:touch,hasTouch:touch});
await ctx.route('**/*',async r=>{const u=r.request().url();if(u.startsWith(url))return r.continue();if(u.startsWith('https://cdn.jsdelivr.net/')){try{return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(u,()=>Promise.reject(Error('no')))});}catch{}}return r.abort();});
const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',d=>{console.log('native dialog',d.message());d.accept();});await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');await page.click('#welcomeExample');await page.waitForTimeout(2500);
await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanMoodboardUI.open({visitRoomId:'rom_living'});});
await page.locator('#mbZoneProducts').click();const z=()=>page.locator('.sv-zones');await z().locator('.sv-inspector select').first().waitFor();await page.waitForTimeout(1500);
const st=async tag=>{const r=await page.evaluate(()=>{const z=document.querySelector('.sv-zones'),ax=z?.querySelector('.sv-axon');return {entry:FloorPlanApp.entryId,room:z?.querySelector('select').value,zone:ax?.dataset.zone,view:ax?.dataset.view,opts:[...(z?.querySelectorAll('.sv-options button')||[])].map(b=>b.textContent+(b.getAttribute('aria-current')?'*':'')),status:z?.querySelector('.sv-options-status')?.textContent,plan:document.querySelector('.sv-tool')?.textContent,notice:document.querySelector('.sv-notice')?.textContent};});console.log(tag,JSON.stringify(r));await page.screenshot({path:path.join(out,`abc-${lang}-${view}-${tag}.png`)});};
await st('0');
await z().getByRole('button',{name:lang==='es'?'Crear opciones A, B y C':'Create options A, B and C'}).click();await page.waitForTimeout(1500);await st('1-creadas');
// cámara: planta + pared seleccionada + detalle
await z().locator('.sv-chip').nth(1).click();await z().locator('.sv-tool').first().click();await z().locator('.sv-tool',{hasText:lang==='es'?'Acercar':'Zoom'}).click();await page.waitForTimeout(800);await st('2-camara');
const before=await page.evaluate(()=>document.querySelector('.sv-axon svg').getAttribute('viewBox'));
await z().getByRole('button',{name:lang==='es'?'Opción A':'Option A',exact:true}).click();
await page.waitForFunction(()=>document.querySelector('.sv-zones .sv-option[aria-current=true]')?.textContent==='A',null,{timeout:20000});await page.waitForTimeout(1500);await st('3-opcionA');
const after=await page.evaluate(()=>document.querySelector('.sv-axon svg').getAttribute('viewBox'));console.log('same camera',before===after,before,after);
await z().getByRole('button',{name:lang==='es'?'Guardar revisión de esta opción':'Save revision of this option'}).click();
await page.waitForFunction(()=>/Revisi|Revision|No se pudo|Could not/.test(document.querySelector('.sv-options-status')?.textContent||''),null,{timeout:30000});await st('4-guardada');
await z().getByRole('button',{name:lang==='es'?'Estado actual':'Current state',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.sv-zones .sv-option[aria-current=true]')?.textContent!=='A',null,{timeout:20000});await page.waitForTimeout(1000);await st('5-actual');
console.log('errors',errs);await browser.close();server.close();})();
