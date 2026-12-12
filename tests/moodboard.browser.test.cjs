// Phase B7: «Material board» in Entregar. The preview and the download are the same 1600×1100 PNG, built from the
// project; opening it never changes the project and makes no network request.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary'};
before(async()=>{server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r));});
for(const viewport of [{width:1440,height:900},{width:390,height:844}])
test(`Phase B7: material board from the project ${viewport.width}x${viewport.height}`,{timeout:180000},async t=>{
 const context=await browser.newContext({viewport,acceptDownloads:true});t.after(()=>context.close());
 const page=await context.newPage(),errors=[],external=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();external.push(u);return r.abort();});
 await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanMoodboardUI);
 const before=await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),workspace=page.locator('#professionalWorkspace');
 await page.locator('#workArea-deliver').click();const cardText=await workspace.locator('[data-route="moodboard"]').locator('xpath=ancestor::*[contains(@class,"professional-card")][1]').innerText();
 assert.match(cardText,/Material board[\s\S]*6 suelos · 0 paredes · 8 colores/);
 await workspace.locator('[data-route="moodboard"]').click();const dialog=page.locator('#moodboardDialog');await dialog.locator('#moodboardPreview').waitFor();
 assert.equal(await dialog.locator('[data-compare360]').getAttribute('href'),'salon360/index.html');
 assert.match(await dialog.locator('#moodboardStatus').innerText(),/^6 suelos · 0 acabados de pared · 8 colores de mobiliario$/);
 assert.match(await dialog.locator('#moodboardNote').innerText(),/nada se inventa/);
 const preview=await dialog.locator('#moodboardPreview').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight];});assert.deepEqual(preview,[1600,1100]);
 if(SHOTS){await fs.mkdir(SHOTS,{recursive:true});await page.screenshot({path:path.join(SHOTS,`b7-${viewport.width}.png`)});}
 const download=page.waitForEvent('download');await dialog.locator('#moodboardDownload').click();const d=await download;
 assert.equal(d.suggestedFilename(),'rubik-sota-material-board-proyecto-de-ejemplo.png');const bytes=await fs.readFile(await d.path());
 assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),1100);
 if(SHOTS&&viewport.width===1440)await fs.writeFile(path.join(SHOTS,'b7-board.png'),bytes);
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#moodboardDialog').open);
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset.route),'moodboard');
 assert.equal(await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
});
test('360 · salón de ejemplo, elección móvil y entrega del original',{timeout:240000},async t=>{
 const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,hasTouch:true});
 t.after(()=>context.close());
 const p=await context.newPage();
 p.on('pageerror',e=>console.error(e.message));
 await p.goto(url+'salon360/index.html');
 await p.waitForSelector('body[data-ready=ok]');
 await p.getByText('Nogal',{exact:true}).tap();
 await p.evaluate(()=>Object.defineProperty(navigator,'share',{value:async data=>window.choice=data.text}));
 await p.locator('#reply').tap();
 assert.match(await p.evaluate(()=>window.choice),/Prefiero Nogal/);
 await p.locator('#deliver').tap();
 await p.locator('#make').click();
 await p.locator('#cancel').click();
 await p.waitForFunction(()=>!document.querySelector('#make').disabled);
 assert.equal(await p.locator('#result').isVisible(),false);
 if(process.env.RUBIK_QA_VIDEO){
  await p.locator('#make').click();
  await p.waitForFunction(()=>!document.querySelector('#make').disabled,null,{timeout:170000});
  assert.ok(await p.locator('#result').isVisible(),await p.innerText('#status'));
  const pend=p.waitForEvent('download');await p.locator('#result').click();
  const file=await pend;const bytes=await fs.readFile(await file.path());
  const core=require('../js/pelicula-generar-core.js');
  assert.deepEqual(core.validateOutput(core.inspectMp4(bytes)),[]);
  await file.saveAs(process.env.RUBIK_QA_VIDEO);
 }
});
test('360 · panorámicas propias, entrega autónoma y respuesta vinculada',{timeout:90000},async t=>{
 const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 t.after(()=>context.close());
 const p=await context.newPage();
 await p.goto(url+'salon360/index.html');
 await p.waitForSelector('body[data-ready=ok]');
 await p.click('#own');
 const title='Salón </script> v3';
 await p.fill('#title',title);
 await p.fill('#first','Natural');
 await p.fill('#second','Oscuro');
 for(const [id,file] of [['a','roble'],['b','nogal']])await p.setInputFiles('#'+id,path.join(root,'salon360',file+'.jpg'));
 await p.click('#load');
 await p.getByText('Oscuro',{exact:true}).click();
 await p.click('#deliver');
 assert.equal(await p.locator('#links').isVisible(),false);
 await p.route('**/salon360/index.html',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:await response.text()+'<script src="https://example.invalid/feedback.js"></script>'});
 });
 const pend=p.waitForEvent('download');await p.click('#offline');
 const offline=await pend;
 const q=await context.newPage();await context.setOffline(true);
 const filename=(await offline.path())+'.html';
 await offline.saveAs(filename);
 assert.doesNotMatch(await fs.readFile(filename,'utf8'),/example\.invalid/);
 t.after(()=>fs.rm(filename,{force:true}));
 await q.goto(require('node:url').pathToFileURL(filename).href);
 await q.waitForSelector('body[data-ready=ok]');
 await q.getByText('Oscuro',{exact:true}).click();
 await q.evaluate(()=>Object.defineProperty(navigator,'share',{value:async data=>window.choice=data.text}));
 await q.click('#reply');
 const reply=await q.evaluate(()=>window.choice);
 assert.ok(reply.includes(title)&&reply.includes('Prefiero Oscuro'));
});
