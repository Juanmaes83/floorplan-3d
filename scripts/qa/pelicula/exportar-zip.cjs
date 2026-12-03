// Exporta desde RUBIK (interfaz real) el ZIP de «Pieza a pieza» y guarda lo que la app tenía abierto en ese momento.
const path=require('path'),fs=require('fs/promises'),{createServer}=require('http'),{chromium}=require('playwright');
const [root,out]=process.argv.slice(2);const EFECTO=process.env.EFECTO||'pieza-a-pieza';   // pieza-a-pieza · maqueta-abierta · desde-el-paisaje
(async()=>{await fs.mkdir(out,{recursive:true});const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.py':'text/plain','.sh':'text/plain','.bat':'text/plain','.txt':'text/plain'};
const s=createServer(async(q,r)=>{try{const p=decodeURIComponent(new URL(q.url,'http://l').pathname),f=path.resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));r.setHeader('Content-Type',T[path.extname(f)]||'application/octet-stream');r.end(await fs.readFile(f));}catch{r.writeHead(404);r.end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${s.address().port}/`;
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true});const page=await ctx.newPage();page.setDefaultTimeout(60000);const errs=[];page.on('pageerror',e=>errs.push(e.message));
await page.route('**/*',r=>{const u=r.request().url();return u.startsWith(base)||u.startsWith('blob:')||u.startsWith('data:')?r.continue():r.abort();});
await page.goto(base);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&window.RubikPeliculaEfectos);
await page.evaluate(e=>window.RubikPeliculaEfectos.openDeliver(e),EFECTO);await page.waitForSelector('#peliculaEfectosDialog[open]');
await page.locator('#peliculaDlgTab-'+EFECTO).click();await page.locator('#peliculaProfile').selectOption('revision');await page.locator('#peliculaConfirm').click();
await page.screenshot({path:out+'/01-confirmar.png'});
await page.locator('#peliculaGo').click();await page.waitForFunction(()=>document.querySelector('#sceneExportDialog[open]'));
if(await page.locator('#sceneExportDialog').getAttribute('data-state')==='no3d'){await page.locator('#sePrimary').click();await page.waitForFunction(()=>document.querySelector('#sceneExportDialog').dataset.state==='idle',null,{timeout:120000});}
await page.locator('#sePrimary').click();await page.waitForFunction(()=>window.RubikSceneExport.state==='ready',null,{timeout:300000});
await page.screenshot({path:out+'/02-escena-lista.png'});
const app=await page.evaluate(async()=>{const p=FloorPlanApp.project,canon=RubikSceneDelivery.canonical(p),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canon)))).map(x=>x.toString(16).padStart(2,'0')).join('');
 return {projectId:p.id,entryId:FloorPlanApp.entryId,updatedAt:p.updatedAt||null,canonicalSha256:h,film:document.querySelector('#sceneExportFilm')?.textContent||null,
  ids:{walls:p.walls.map(w=>w.id).sort(),openings:p.openings.map(o=>o.id).sort(),objects:p.objects.map(o=>o.id).sort(),rooms:p.rooms.map(r=>r.id).sort()},openingKinds:Object.fromEntries(p.openings.map(o=>[o.id,o.kind]))};});
const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#sePrimary').click()]);const zip=path.join(out,await d.suggestedFilename());await d.saveAs(zip);
await fs.writeFile(path.join(out,'app-al-exportar.json'),JSON.stringify({...app,zip:path.basename(zip),errors:errs},null,1));
console.log(JSON.stringify({zip,projectId:app.projectId,entryId:app.entryId,counts:Object.fromEntries(Object.entries(app.ids).map(([k,v])=>[k,v.length])),film:app.film,errs}));await b.close();s.close();})().catch(e=>{console.error(e);process.exit(1);});
