// Corte 5: recorrido de interacción (leyenda, detalle, planta, elemento, desplazamiento del inspector). node inter5.cjs <root> <out> <lang> <view> [room]
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const [root,out,lang,view,roomId='rom_mbath']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const three=require(path.join(root,'tests/helpers/three-module.cjs'));
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
(async()=>{const server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
const touch=view==='movil',ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1440,height:900},isMobile:touch,hasTouch:touch});
await ctx.route('**/*',async r=>{const u=r.request().url();if(u.startsWith(url))return r.continue();if(u.startsWith('https://cdn.jsdelivr.net/')){try{return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(u,()=>Promise.reject(Error('no')))});}catch{}}return r.abort();});
const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
await page.goto(url);await page.waitForSelector('#welcomeDialog[open]');await page.click('#welcomeExample');await page.waitForTimeout(2500);
await page.evaluate(id=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanMoodboardUI.open({visitRoomId:id});},roomId);
await page.locator('#mbZoneProducts').click();const z=page.locator('.sv-zones');await z.locator('.sv-inspector select').first().waitFor();await page.waitForTimeout(3000);
const st=async tag=>{const r=await page.evaluate(()=>{const z=document.querySelector('.sv-zones'),ax=z.querySelector('.sv-axon');return {zone:ax.dataset.kind+' · '+ax.dataset.zone,view:ax.dataset.view,vb:ax.querySelector('svg')?.getAttribute('viewBox'),legend:z.querySelector('.sv-selectable').innerText.replace(/\n/g,' | '),pressed:[...z.querySelectorAll('.sv-chip[aria-pressed=true]')].map(c=>c.textContent),head:z.querySelector('.sv-selected')?.innerText.replace(/\n/g,' | '),axTop:ax.getBoundingClientRect().top|0};});console.log(tag,JSON.stringify(r));await page.screenshot({path:path.join(out,`${roomId}-${lang}-${view}-${tag}.png`)});};
await st('0-inicio');
const chips=z.locator('.sv-chip');const n=await chips.count();
for(let i=0;i<n;i++){const c=chips.nth(i);await c.scrollIntoViewIfNeeded();touch?await c.tap():await c.click();await page.waitForTimeout(300);await st('1-chip'+i);}
await chips.nth(1).click();await z.locator('.sv-tool',{hasText:lang==='es'?'Acercar a la selección':'Zoom to selection'}).click();await page.waitForTimeout(400);await st('2-detalle');
await z.locator('.sv-tool',{hasText:lang==='es'?'Ver en planta':'Plan view'}).click();await page.waitForTimeout(2500);await st('3-planta-detalle');
await z.locator('.sv-tool',{hasText:lang==='es'?'Vista general':'Overview'}).click();await page.waitForTimeout(400);await st('4-planta-general');
await page.locator('.sv-body').evaluate(b=>b.scrollTop=b.scrollHeight*0.6);await page.waitForTimeout(400);await st('5-scroll');
console.log('errors',errs);await browser.close();server.close();})();
