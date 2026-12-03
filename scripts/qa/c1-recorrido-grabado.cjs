// Corte 1 · Recorrido grabado para la revisión (Codex G7): Home → ¿En qué trabajas? → Reformas → Piso → Ver el vídeo →
// saltar capítulos (adelante y atrás) → Ver la entrega (mismo vídeo y capítulos) → Explorar la vivienda (misma revisión).
// Graba la pantalla con Playwright (recordVideo) y la convierte a MP4 con FFmpeg en docs/qa/c1-home-video/recorrido-c1.mp4.
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),OUT=path.join(root,'docs/qa/c1-home-video'),TMP=path.join(OUT,'.grabacion');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.mp4':'video/mp4','.woff2':'font/woff2'};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const server=createServer(async(q,r)=>{try{const p=new URL(q.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;const d=await fs.readFile(f);r.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');
  const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');if(m){const a=+m[1],b=m[2]?+m[2]:d.length-1;r.statusCode=206;r.setHeader('Content-Range',`bytes ${a}-${b}/${d.length}`);r.setHeader('Accept-Ranges','bytes');return r.end(d.subarray(a,b+1));}r.setHeader('Accept-Ranges','bytes');r.end(d);}catch{r.statusCode=404;r.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 await fs.mkdir(TMP,{recursive:true});
 const ctx=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:TMP,size:{width:1280,height:800}}});
 const page=await ctx.newPage();page.setDefaultTimeout(120000);
 try{
  await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();await pause(800);
  const r=page.locator('#welcomeAudience-renovation');await r.scrollIntoViewIfNeeded();await pause(600);if(await r.getAttribute('aria-pressed')!=='true')await r.click();
  await page.locator('#homeFicha').scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const b=document.getElementById('homeFichaVideo');return b&&!b.disabled;});await pause(1800);
  await page.locator('#homeFichaVideo').click();await page.locator('#homeFichaPlayer').waitFor();
  await page.evaluate(()=>document.querySelector('#homeFichaPlayer video').play());await pause(4000);
  for(const i of [3,1,4,0]){await page.locator('#homeFichaChapter-'+i).click();await page.evaluate(()=>document.querySelector('#homeFichaPlayer video').play());await pause(2500);}
  await page.keyboard.press('Escape');await pause(600);
  await page.locator('#homeFichaDelivery').click();await page.waitForURL(/entrega-ejemplo/);await page.locator('#shareTourVideo').scrollIntoViewIfNeeded();await pause(1200);
  for(const i of [3,0]){await page.locator('.share-chapter').nth(i).click();await page.evaluate(()=>document.getElementById('shareTourVideo').play());await pause(2500);}
  await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();await page.locator('#homeFicha').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{const b=document.getElementById('homeFichaVisit');return b&&!b.disabled;});await pause(800);await page.locator('#homeFichaVisit').click();
  await page.waitForFunction(()=>window.RubikHomeEnAccion?.demo?.ready||window.RubikHomeEnAccion?.demo?.error,null,{timeout:240000});await pause(4000);
 }finally{await ctx.close();await browser.close();server.close();}
 const webm=(await fs.readdir(TMP)).find(f=>f.endsWith('.webm'));
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',path.join(TMP,webm),'-c:v','libx264','-preset','slow','-crf','28','-pix_fmt','yuv420p','-movflags','+faststart',path.join(OUT,'recorrido-c1.mp4')]);
 await fs.rm(TMP,{recursive:true,force:true});console.log('ok',path.join(OUT,'recorrido-c1.mp4'));
})().catch(e=>{console.error(e);process.exit(1);});
