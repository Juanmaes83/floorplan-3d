// Corte 1 · Genera las salidas REALES de la ficha «Reformas → Piso» de Home con el flujo del producto:
// Probar el ejemplo → Entregar → Preparar presentación (3 estancias) → Grabar vídeo → Cinematográfico (WebCodecs H.264).
// Escribe en assets/welcome/en-accion/: pelicula-ejemplo.mp4 (el MISMO archivo que la vista previa), pelicula-ejemplo.json
// (proyecto, revisión, versionCode, resolución, fps, duración, capítulos y rótulos) y entrega-ejemplo.html (la página
// del cliente B4 con ese vídeo y sus capítulos; aquí del mismo origen). Uso: CHROME=… node scripts/qa/c1-ficha-ejemplo.cjs
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),OUT=path.join(root,'assets/welcome/en-accion');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.mp4':'video/mp4','.woff2':'font/woff2'};
(async()=>{
 const server=createServer(async(q,r)=>{try{const p=new URL(q.url,'http://l').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;r.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');r.end(await fs.readFile(f));}catch{r.statusCode=404;r.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await (await browser.newContext({viewport:{width:1440,height:900}})).newPage();page.setDefaultTimeout(60000);
  page.on('pageerror',e=>console.error('pageerror',e.message));
  await page.goto(url);await page.locator('#welcomeExample').click();await page.waitForFunction(()=>window.FloorPlanTourVideo&&window.View3D,null,{timeout:240000}).catch(async e=>{console.error('estado',await page.evaluate(()=>({tv:!!window.FloorPlanTourVideo,v3:!!window.View3D,app:!!window.FloorPlanApp,welcome:!!document.querySelector('#welcomeDialog[open]')})));throw e;});
  await page.locator('#workArea-deliver').click();await page.locator('#professionalWorkspace').getByRole('button',{name:'Preparar presentación'}).click();
  // Dos estancias reconocibles: Dormitorio principal (preseleccionada) y Salón; las demás, fuera.
 const roomRows=page.locator('#presentationConfig .presentation-room-row');const rn=await roomRows.count();
 for(let i=0;i<rn;i++){const row=roomRows.nth(i),name=await row.innerText(),box=row.locator('input');if(/Dormitorio principal|Salón/.test(name)&&!/Mirador/.test(name))await box.check();else await box.uncheck();}
  await page.locator('#presentationConfig').getByRole('button',{name:'Iniciar presentación',exact:true}).click();
  await page.waitForFunction(()=>FloorPlanPresentation.active&&document.querySelector('#presentationOverlay').dataset.moving==='false',null,{timeout:180000});
  await page.locator('#presentationVideo').click({timeout:120000});const dialog=page.locator('#tourVideoDialog');await dialog.waitFor();
  const cine=dialog.locator('input[name=tourVideoMode][value=cine]');if(!(await cine.isChecked()))throw Error('Cinematográfico no está propuesto/disponible en este navegador');
  await dialog.locator('#tourVideoGo').click();await dialog.locator('#tourVideoPreview').waitFor({timeout:3600000});
  const info=await page.evaluate(async()=>{const r=FloorPlanTourVideo.result,b=new Uint8Array(await r.blob.arrayBuffer());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));
   const p=FloorPlanApp.project,rev=FloorPlanGuide.revision(p);const nameEn=(()=>{const prev=LANG;try{LANG='en';return typeof nm==='function'?nm(p.name):p.name;}finally{LANG=prev;}})();
   return {b64:btoa(s),meta:{format:'rubik-sota.ficha-ejemplo',version:'1.0.0',project:{id:p.id,name:typeof nm==='function'?nm(p.name):p.name,nameEn,revisionSha256:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(rev)))).map(b=>b.toString(16).padStart(2,'0')).join(''),versionCode:FloorPlanReviewNotes.versionCode(rev)},
    video:{file:'pelicula-ejemplo.mp4',mode:'cinematografico',width:r.width,height:r.height,fps:r.fps,frames:r.frames,durationMs:r.durationMs,stops:r.stops,bytes:r.blob.size},
    chapters:FloorPlanTourVideo.chapters(),captions:r.captions||[],language:'es'}};});
  // Nombres de los capítulos en EN con el mismo embudo de nombres visibles de RUBIK (roomDisplay), sin chino.
  info.meta.chapters=await page.evaluate(chs=>{const prev=LANG;try{LANG='en';const P=FloorPlanPresentation.plan;
   return chs.map(c=>{if(c.stop==='apertura')return {...c,labelEn:'From plan to home'};const st=P.stops.find(x=>x.id===c.stop),room=st?.roomId&&FloorPlanApp.project.rooms.find(r=>r.id===st.roomId);
    return {...c,labelEn:room?roomDisplay(room):'Overview'};});}finally{LANG=prev;}},info.meta.chapters);
  const mp4=Buffer.from(info.b64,'base64');info.meta.video.sha256=createHash('sha256').update(mp4).digest('hex');
  await fs.writeFile(path.join(OUT,'pelicula-ejemplo.mp4'),mp4);
  // La entrega del cliente con ESE vídeo y sus capítulos (B4; vídeo del mismo origen para la muestra servida por la app).
  const page2=await page.evaluate(async m=>{const out=await FloorPlanClientShare.build({video:{url:'pelicula-ejemplo.mp4',host:location.host,type:'video/mp4',sameOrigin:true,chapters:m.chapters,revision:m.project.versionCode}});return {html:out.html,versionCode:out.versionCode};},info.meta);
  info.meta.delivery={file:'entrega-ejemplo.html',kind:'B4 enlace con vídeo (muestra del mismo origen)',versionCode:page2.versionCode,sha256:createHash('sha256').update(page2.html).digest('hex')};
  await fs.writeFile(path.join(OUT,'entrega-ejemplo.html'),page2.html);
  await fs.writeFile(path.join(OUT,'pelicula-ejemplo.json'),JSON.stringify(info.meta,null,1)+'\n');
  console.log(JSON.stringify({...info.meta,chapters:info.meta.chapters.length}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
