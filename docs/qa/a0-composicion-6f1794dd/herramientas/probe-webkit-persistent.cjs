'use strict';
// ¿Carga el editor en WebKit con un perfil persistente propio (como en la batería de Codex en Windows)? Uso: node probe-webkit-persistent.cjs <root>
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{webkit}=require('playwright'),{createServer}=require('node:http'),fsp=require('node:fs/promises');
const ROOT=process.argv[2];
(async()=>{const server=createServer(async(req,res)=>{try{let p=new URL(req.url,'http://x').pathname;if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,decodeURIComponent(p));
  res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}[path.extname(f)]||'application/octet-stream');res.end(await fsp.readFile(f));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wk-'));const ctx=await webkit.launchPersistentContext(dir,{viewport:{width:1440,height:900}});const p=ctx.pages()[0]||await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('crash',()=>errs.push('CRASH'));
 try{await p.goto(base,{timeout:60000});await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true',null,{timeout:60000});console.log('editor OK (persistente)',errs.slice(0,3).join(' | '));}
 catch(e){console.log('editor FAIL (persistente)',e.message.split('\n')[0],errs.slice(0,3).join(' | '));}
 await ctx.close();fs.rmSync(dir,{recursive:true,force:true});server.close();})();
