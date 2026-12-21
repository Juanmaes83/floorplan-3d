// Capturas del espacio «Productos por zona · 3D» para el corte 5. Uso: node zonas.cjs <root> <outdir> <prefix> [rooms]
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const [root,out,prefix,roomsArg]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const three=require(path.join(root,'tests/helpers/three-module.cjs'));
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
(async()=>{const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
for(const lang of (process.env.LANGS||'es').split(','))for(const [view,vp] of [['escritorio',{width:1440,height:900}],['movil',{width:390,height:844}]]){
 const touch=view==='movil',ctx=await browser.newContext({viewport:vp,isMobile:touch,hasTouch:touch});
 await ctx.route('**/*',async r=>{const u=r.request().url();if(u.startsWith(url))return r.continue();if(u.startsWith('https://cdn.jsdelivr.net/')){try{return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(u,()=>Promise.reject(Error('no')))});}catch{}}return r.abort();});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');await page.click('#welcomeExample');await page.waitForTimeout(2500);
 const rooms=(roomsArg||'rom_mbath').split(',');
 for(const id of rooms){await page.evaluate(id=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanMoodboardUI.open({visitRoomId:id});},id);
  await page.locator('#mbZoneProducts').click();await page.locator('.sv-zones .sv-inspector select').first().waitFor();await page.waitForTimeout(3500);
  await page.screenshot({path:path.join(out,`${prefix}-${id}-${lang}-${view}.png`)});
  console.log(id,view,JSON.stringify(await page.evaluate(()=>{const z=document.querySelector('.sv-zones');const ax=z.querySelector('.sv-axon').getBoundingClientRect(),ins=z.querySelector('.sv-inspector').getBoundingClientRect();return {axon:[ax.x|0,ax.y|0,ax.width|0,ax.height|0],insp:[ins.x|0,ins.y|0,ins.width|0,ins.height|0],polys:z.querySelectorAll('.sv-axon polygon[data-index]').length,opts:z.querySelectorAll('.sv-inspector select option').length,dlg:document.querySelector('dialog[open]')?.id};})));}
 console.log('errors',errs);await ctx.close();}
await browser.close();server.close();})();
