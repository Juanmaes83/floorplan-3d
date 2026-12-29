/* Arranque común: servidor local con tipos MIME completos (webp, glb, wasm…) y Chromium. */
const fs=require('fs'),fsp=require('fs/promises'),path=require('path'),{createServer}=require('http'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..','..');
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.woff2':'font/woff2','.woff':'font/woff','.mp4':'video/mp4','.hdr':'application/octet-stream','.bin':'application/octet-stream'};
const kit=require('../../tests/ux07/kit.cjs');
exports.boot=async(opt={})=>{const req=[];
 const server=createServer(async(q,res)=>{try{let p=new URL(q.url,'http://l').pathname;if(p.endsWith('/'))p+='index.html';const f=path.resolve(ROOT,'.'+decodeURIComponent(p));if(!f.startsWith(ROOT+path.sep))throw 0;const b=await fsp.readFile(f);req.push([p,b.length]);res.setHeader('Content-Type',T[path.extname(f)]||'application/octet-stream');res.end(b);}catch{req.push([q.url,-1]);res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--js-flags=--expose-gc','--enable-precise-memory-info']});
 const ctx=await browser.newContext({viewport:opt.viewport||{width:1440,height:900},acceptDownloads:true});
 const page=await ctx.newPage();page.setDefaultTimeout(60000);const w=kit.watch(page,base);
 await page.goto(base+'index.html');if(!opt.noExample)await page.click('#welcomeExample');
 await page.waitForFunction(()=>window.FloorPlanApp?.project&&window.View3D);await page.evaluate(l=>setLang(l),opt.lang||'es');
 return {base,browser,ctx,page,w,req,stop:async()=>{await browser.close();server.close();}};};
exports.run=f=>f().catch(e=>{console.error('FALLO',e.stack);process.exitCode=1;}).finally(()=>setTimeout(()=>process.exit(),300));
exports.OUT=path.join(__dirname,'out');fs.mkdirSync(exports.OUT,{recursive:true});
exports.to3D=async p=>{await p.evaluate(()=>setView('3d'));await p.waitForFunction(()=>viewMode==='3d',null,{timeout:90000});await p.waitForTimeout(800);};
exports.to2D=async p=>{await p.evaluate(()=>setView('2d'));await p.waitForFunction(()=>viewMode==='2d',null,{timeout:90000});};
exports.building=async(page)=>{ // edificio de 2 plantas a partir del proyecto abierto
};
