'use strict';
// ¿WebKit (Playwright 1.62.1) carga el editor de este repositorio en este contenedor? Uso: node probe-webkit.cjs <root>
const path=require('node:path'),{webkit}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs/promises');
const ROOT=process.argv[2];
(async()=>{const server=createServer(async(req,res)=>{try{let p=new URL(req.url,'http://x').pathname;if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,decodeURIComponent(p));
  res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}[path.extname(f)]||'application/octet-stream');res.end(await fs.readFile(f));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
 const b=await webkit.launch();console.log('webkit',b.version());
 for(const [name,url] of [['mínima','about:blank'],['editor',base]]){const ctx=await b.newContext({viewport:{width:1440,height:900}}),p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('crash',()=>errs.push('CRASH'));
  try{await p.goto(url,{timeout:60000});if(name==='editor')await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true',null,{timeout:60000});console.log(name,'OK',errs.slice(0,3).join(' | '));}catch(e){console.log(name,'FAIL',e.message.split('\n')[0],errs.slice(0,3).join(' | '));}
  await ctx.close().catch(()=>{});}
 await b.close();server.close();})();
