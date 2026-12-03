/* Kit de las pruebas cruzadas de Render por estancia (corte 2): servidor local, navegador por motor, guarda de peticiones
   con la IA SIMULADA y utilidades de descarga. El motor sale de RENDER_ENGINE (chromium | firefox | webkit); Firefox y
   WebKit usan los navegadores de Playwright (PLAYWRIGHT_BROWSERS_PATH), Chromium el de CHROME. Nunca se llama a un
   proveedor real: /api/render devuelve una imagen fija y se cuenta; cualquier otra petición externa se aborta y se anota. */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{execFile}=require('node:child_process'),crypto=require('node:crypto');
const pw=require('playwright');
const root=path.resolve(__dirname,'..','..'),ENGINE=process.env.RENDER_ENGINE||'chromium';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.py':'text/plain','.woff2':'font/woff2','.mp4':'video/mp4'};
const PNG1='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const CJK=/[㐀-鿿豈-﫿]/;
async function serve(){
 const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;
  const data=await fs.readFile(f);res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');
  const range=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'');if(range){const a=+range[1],b=range[2]?+range[2]:data.length-1;res.statusCode=206;res.setHeader('Content-Range',`bytes ${a}-${b}/${data.length}`);res.setHeader('Accept-Ranges','bytes');return res.end(data.subarray(a,b+1));}
  res.end(data);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,url:`http://127.0.0.1:${server.address().port}/`,close:()=>new Promise(r=>server.close(r))};
}
function launch(){
 if(ENGINE==='chromium')return pw.chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 // Firefox sin ventana no crea contexto WebGL en Linux sin GPU (camino «sin 3D»); con RENDER_HEADED=1, bajo xvfb-run, usa
 // llvmpipe (3D real por software) y no ofrece H.264 en WebCodecs: es el camino «3D sin H.264».
 if(ENGINE==='firefox')return pw.firefox.launch({headless:process.env.RENDER_HEADED!=='1',env:{...process.env,LIBGL_ALWAYS_SOFTWARE:'1'},firefoxUserPrefs:{'media.autoplay.default':0}});
 return pw[ENGINE].launch();
}
// Firefox no admite isMobile: el móvil se emula con viewport y toque.
async function context(browser,{viewport,lang='es',mobile=false,init}={}){
 const c=await browser.newContext({viewport,...(mobile&&ENGINE!=='firefox'?{isMobile:true}:{}),hasTouch:!!mobile,acceptDownloads:true,locale:lang==='en'?'en-GB':'es-ES'});
 await c.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);for(const s of [].concat(init||[]))await c.addInitScript(s);return c;}
// Lo que el navegador ofrece de verdad, sin la aplicación: WebGL y H.264 (WebCodecs) y grabación por paradas (MediaRecorder).
async function capabilities(page){return page.evaluate(async()=>{const c=document.createElement('canvas'),gl=!!(c.getContext('webgl2')||c.getContext('webgl'));
 let h264=false;try{h264=typeof VideoEncoder!=='undefined'&&(await VideoEncoder.isConfigSupported({codec:'avc1.42001f',width:1280,height:720,bitrate:2e6,framerate:30})).supported;}catch{}
 return {gl,h264,mediaRecorder:typeof MediaRecorder!=='undefined',captureStream:typeof HTMLCanvasElement.prototype.captureStream==='function'};});}
async function guard(page,url){const g={external:[],errors:[],ai:[]};page.on('pageerror',e=>g.errors.push(e.message));
 await page.route('**/*',r=>{const u=r.request().url();
  if(u.startsWith(url+'api/render')){g.ai.push(JSON.parse(r.request().postData()||'{}'));return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({image:PNG1,model:'simulado',style:'warm',generatedAt:'2026-12-03T12:00:00Z'})});}
  if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();g.external.push(u);return r.abort();});return g;}
const press=async(page,sel,mobile)=>{const l=typeof sel==='string'?page.locator(sel):sel;await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();};
const state=page=>page.evaluate(()=>RubikRenderFlow.state);
const idle=page=>page.waitForFunction(()=>RubikRenderFlow.state.open&&!RubikRenderFlow.state.busy,null,{timeout:900000});
const closed=page=>page.waitForFunction(()=>!RubikRenderFlow.state.open&&!RubikRenderFlow.state.restoring,null,{timeout:120000});
const pngSize=b=>({width:b.readUInt32BE(16),height:b.readUInt32BE(20)});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function download(page,sel,{mobile=false,out=''}={}){const d=page.waitForEvent('download');await press(page,sel,mobile);const f=await d,p=await f.path(),bytes=await fs.readFile(p);
 if(out){await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,f.suggestedFilename()),bytes);}return {name:f.suggestedFilename(),bytes,file:p};}
const unzip=(file,entry)=>new Promise((res,rej)=>execFile('unzip',['-p',file,entry],{encoding:'buffer',maxBuffer:60e6},(e,o)=>e?rej(e):res(o)));
const listZip=file=>new Promise((res,rej)=>execFile('unzip',['-Z1',file],(e,o)=>e?rej(e):res(o.trim().split('\n'))));
const near=(a,b,eps=1e-3)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<eps);
const model=page=>page.evaluate(()=>({project:JSON.stringify(FloorPlanApp.project),undo:undoStack.length,redo:redoStack.length,entry:FloorPlanApp.entryId}));
const cardIndex=async(page,re)=>(await state(page)).cards.findIndex(c=>re.test(c.label));
const visibleText=page=>page.evaluate(()=>document.body.innerText);
// Sin WebGL, para forzar el camino «sin 3D» también en un navegador que sí lo tiene.
const NO_WEBGL=()=>{const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:o.call(this,k,...a);};};
// Sin H.264: el navegador no ofrece WebCodecs (como un navegador sin el códec); la grabación por paradas no se toca.
const NO_H264=()=>{try{delete window.VideoEncoder;delete window.VideoFrame;}catch{}window.VideoEncoder=undefined;window.VideoFrame=undefined;};
module.exports={ENGINE,PNG1,CJK,serve,launch,context,capabilities,guard,press,state,idle,closed,pngSize,sha,download,unzip,listZip,near,model,cardIndex,visibleText,NO_WEBGL,NO_H264};
