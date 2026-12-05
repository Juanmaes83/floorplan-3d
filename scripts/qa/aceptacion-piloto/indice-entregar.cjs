'use strict';
/* Ensayo de aceptación del piloto · Entregar → Índice de la entrega, como lo recorre el profesional.
   node scripts/qa/aceptacion-piloto/indice-entregar.cjs <carpeta-de-salida> [escritorio|movil]
   Variables: CHROME (ejecutable de Chromium). Servidor local de este árbol, sin red externa (se registran los intentos).
   P11 · abre Gesture Labs desde la URL normal (sin parámetros) y sin pedir la cámara; «Volver a Entregar» devuelve el foco a P11.
   P12 · «Ver del mapa al 3D» carga y reproduce el MP4 de ejemplo si el navegador decodifica H.264 (si no, se registra NOT_RUN);
         «Preparar con mi proyecto» explica lo que falta; con un efecto aplicable se descarga el ZIP del proyecto y se abre.
   T1 · «Preparar escena…» → descargar el ZIP → abrirlo → «Cerrar» devuelve el foco a la ficha T1.
   P13 · «Abrir copia del chalet» abre Villa Linde (dos plantas) y conserva el proyecto anterior en la biblioteca.
   Escribe <salida>/indice-entregar-<perfil>.json (esperado/real/estado por comprobación), capturas y la lista de cada ZIP. */
const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),{createServer}=require('node:http'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..','..','..');const {accion,abrirFicha}=require(path.join(ROOT,'tests/helpers-perla-entregar.cjs'));
const OUT=path.resolve(process.argv[2]||'aceptacion-indice'),PERFIL=process.argv[3]||'escritorio';fs.mkdirSync(OUT,{recursive:true});
const VP=PERFIL==='movil'?{width:390,height:844,isMobile:true,hasTouch:true}:{width:1440,height:900};
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm','.py':'text/plain','.sh':'text/plain','.bat':'text/plain','.txt':'text/plain'};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function unzip(buf){const end=buf.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06])),count=buf.readUInt16LE(end+10),items=new Map();let at=buf.readUInt32LE(end+16);
 for(let i=0;i<count;i++){const method=buf.readUInt16LE(at+10),size=buf.readUInt32LE(at+20),n=buf.readUInt16LE(at+28),extra=buf.readUInt16LE(at+30),comment=buf.readUInt16LE(at+32),local=buf.readUInt32LE(at+42),name=buf.subarray(at+46,at+46+n).toString();
  const start=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28),raw=buf.subarray(start,start+size);items.set(name,method===8?zlib.inflateRawSync(raw):raw);at+=46+n+extra+comment;}
 return items;}
const checks=[];const rec=(ruta,check,esperado,real,ok,nota)=>{checks.push({ruta,check,esperado,real,estado:ok===null?'NOT_RUN':ok?'PASS':'FAIL',...(nota?{nota}:{})});console.log(`${ok===null?'NOT_RUN':ok?'PASS':'FAIL'} · ${ruta} · ${check} · ${typeof real==='string'?real:JSON.stringify(real)}`);};
(async()=>{
 const server=createServer(async(req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://l').pathname),f=path.resolve(ROOT,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(ROOT+path.sep))throw 0;
  const data=await fsp.readFile(f);res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');
  const range=req.headers.range&&/bytes=(\d*)-(\d*)/.exec(req.headers.range);// el <video> pide rangos
  if(range){const s=range[1]?+range[1]:0,e=range[2]?+range[2]:data.length-1;res.writeHead(206,{'Content-Range':`bytes ${s}-${e}/${data.length}`,'Accept-Ranges':'bytes','Content-Length':e-s+1});res.end(data.subarray(s,e+1));}
  else{res.setHeader('Accept-Ranges','bytes');res.end(data);}}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:VP.width,height:VP.height},isMobile:!!VP.isMobile,hasTouch:!!VP.hasTouch,acceptDownloads:true,recordVideo:{dir:OUT,size:{width:VP.width,height:VP.height}}});
 const page=await ctx.newPage();page.setDefaultTimeout(60000);const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();external.push(u);return r.abort();});
 await page.addInitScript(()=>{window.__gum=0;const md=navigator.mediaDevices;if(md&&md.getUserMedia){const o=md.getUserMedia.bind(md);md.getUserMedia=(...a)=>{window.__gum++;return o(...a);};}});
 const shot=n=>page.screenshot({path:path.join(OUT,`${PERFIL}-${n}.png`)});
 const tap=async loc=>{if(VP.hasTouch)await loc.tap();else await loc.click();};
 const focusInfo=()=>page.evaluate(()=>{const a=document.activeElement;return {route:a?.dataset?.route||null,id:a?.id||null,mirror:a?.dataset?.perlaMirror||null,code:a?.closest?.('[data-entrega-code]')?.dataset.entregaCode||null,text:(a?.textContent||'').trim().slice(0,60)};});
 const zipReport=async(name,buf)=>{const z=unzip(buf),list=[...z.keys()].map(k=>`${String(z.get(k).length).padStart(10)}  ${k}`);fs.writeFileSync(path.join(OUT,`${PERFIL}-${name}-contenido.txt`),`${name}.zip · ${buf.length} bytes · sha256 ${sha(buf)}\n`+list.join('\n')+'\n');return z;};
 try{
  // 0 · URL normal → ejemplo de RUBIK → Entregar
  await page.goto(url);await page.waitForFunction(()=>document.readyState==='complete');
  // La URL normal es la raíz, sin parámetros de activación (?…). RUBIK añade por sí mismo el ancla de su portada (#inicio).
  {const u=new URL(page.url());rec('Índice','URL normal sin parámetros de activación',`${url} (sin ?…; el ancla la pone RUBIK)`,`${url}${u.search}${u.hash}`,u.search===''&&u.pathname==='/');}
  await tap(page.locator('#welcomeExample'));await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
  const original=await page.evaluate(()=>({entry:FloorPlanApp.entryId,name:FloorPlanApp.project?.name,id:FloorPlanApp.project?.id}));
  await tap(page.locator('#workArea-deliver'));await page.waitForSelector('#professionalWorkspace [data-entrega-code="P11"]',{state:'attached'});await page.waitForTimeout(600);await shot('00-indice');
  const order=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace [data-entrega-code]')].map(n=>n.dataset.entregaCode));
  rec('Índice','fichas del piloto en el índice','P12, P11 y P13 tras P1; T1 en herramientas',order.join(' '),['P1','P12','P11','P13'].every(c=>order.includes(c))&&order.indexOf('P12')===order.indexOf('P1')+1&&order.includes('T1'));
  rec('Índice','sin texto chino visible','ninguno',CJK.test(await page.locator('body').innerText())?'hay CJK':'ninguno',!CJK.test(await page.locator('body').innerText()));

  // P11 · Gesture Labs desde la URL normal
  {const lazy=await page.evaluate(()=>!!window.RubikGestureLab);
   const card=page.locator('#professionalWorkspace [data-entrega-code="P11"]');await card.scrollIntoViewIfNeeded();
   await tap(await accion(page,'#professionalWorkspace [data-route="gesture-presentation"]'));
   const opened=await page.locator('#gestureLab[open]').waitFor({timeout:60000}).then(()=>true,()=>false);
   await page.waitForFunction(()=>window.RubikGestureLab?.prepared,null,{timeout:60000}).catch(()=>{});await page.waitForTimeout(800);await shot('p11-gesture-labs');
   const st=await page.evaluate(()=>({origin:RubikGestureLab.origin,tracks:RubikGestureLab.camera?.tracks||[],gum:window.__gum,search:location.search,rev:RubikGestureLab.revState?.state,text:document.getElementById('gestureLab').innerText}));
   rec('P11','carga bajo demanda','Gesture Labs no cargado antes de pulsar',lazy?'cargado al abrir Entregar':'sin cargar',!lazy);
   rec('P11','abre Gesture Labs desde la URL normal','diálogo abierto, origen P11, URL sin parámetros',`${opened?'abierto':'no abre'} · origen ${st.origin} · URL «${st.search}»`,opened&&st.origin==='P11'&&st.search==='');
   rec('P11','no activa la cámara','0 llamadas a getUserMedia, 0 pistas',`${st.gum} llamadas · ${st.tracks.length} pistas`,st.gum===0&&st.tracks.length===0);
   rec('P11','revisión guardada confirmada','ok',String(st.rev),st.rev==='ok');
   rec('P11','sin texto chino visible','ninguno',CJK.test(st.text)?'hay CJK':'ninguno',!CJK.test(st.text));
   await tap(page.locator('#glBack'));await page.locator('#gestureLab[open]').waitFor({state:'hidden'});
   await page.waitForFunction(()=>!window.RubikGestureLab?.restoring,null,{timeout:30000}).catch(()=>{});await page.waitForTimeout(500);
   const f=await focusInfo();const area=await page.evaluate(()=>FloorPlanProfessionalUI.area);
   rec('P11','«Volver a Entregar» devuelve a P11','área deliver, foco en la acción de P11',`área ${area} · foco ${JSON.stringify(f)}`,area==='deliver'&&(f.route==='gesture-presentation'||f.code==='P11'));
  }

  // P12 · «Ver del mapa al 3D» y ZIP del proyecto
  {await tap(await accion(page,'#peliculaEfectosExample'));const demo=page.locator('#peliculaEfectosDialog[data-state="example"]');await demo.waitFor();
   const v=demo.locator('video');const src=await v.getAttribute('src');
   const can=await v.evaluate(x=>x.canPlayType('video/mp4; codecs="avc1.64001f"'));
   const file=path.join(ROOT,src);const fileOk=fs.existsSync(file);
   rec('P12','«Ver del mapa al 3D» enlaza el MP4 de ejemplo publicado','assets/…/desde-el-paisaje.mp4 presente',`${src} · ${fileOk?fs.statSync(file).size+' bytes · sha256 '+sha(fs.readFileSync(file)).slice(0,16)+'…':'ausente'}`,/desde-el-paisaje\.mp4$/.test(src)&&fileOk);
   if(can){const played=await v.evaluate(async x=>{x.muted=true;try{await x.play();}catch(e){return {err:String(e)};}await new Promise(r=>setTimeout(r,2500));return {t:x.currentTime,d:x.duration,paused:x.paused,w:x.videoWidth,h:x.videoHeight};});
    rec('P12','reproduce «Del mapa al 3D» en el navegador','avanza el tiempo; 25 s',JSON.stringify(played),played.t>0.5&&Math.round(played.d)===25);}
   else rec('P12','reproduce «Del mapa al 3D» en el navegador','avanza el tiempo; 25 s',`canPlayType(H.264) = «${can}» en este Chromium`,null,'Chromium de Playwright sin H.264: la reproducción en el navegador queda NOT_RUN aquí; el archivo se decodifica aparte con ffprobe');
   await page.waitForTimeout(500);await shot('p12-ejemplo');
   await tap(demo.locator('#peliculaExamplePrepare'));
   const paisaje=await page.evaluate(()=>({checked:document.querySelector('#peliculaDlgTab-desde-el-paisaje')?.getAttribute('aria-checked'),disabled:document.querySelector('#peliculaConfirm')?.disabled,why:document.querySelector('#peliculaWhy')?.textContent||'',req:[...document.querySelectorAll('#peliculaReq li')].map(l=>l.className+': '+l.textContent.trim())}));
   await shot('p12-preparar-paisaje');
   rec('P12','«Preparar con mi proyecto» lleva a Desde el paisaje con el proyecto activo','efecto elegido; si falta el emplazamiento, se dice y no se prepara',JSON.stringify(paisaje),paisaje.checked==='true'&&(paisaje.disabled?/Completa lo que falta/.test(paisaje.why)&&paisaje.req.some(r=>r.startsWith('missing')):true));
   // ZIP del proyecto con un efecto aplicable sin emplazamiento (Maqueta abierta · revisión)
   await tap(page.locator('#peliculaDlgTab-maqueta-abierta'));await page.locator('#peliculaProfile').selectOption('revision');
   await tap(page.locator('#peliculaConfirm'));await tap(page.locator('#peliculaGo'));await page.waitForSelector('#sceneExportDialog[open]');
   if(await page.locator('#sceneExportDialog').getAttribute('data-state')==='no3d'){await tap(page.locator('#sePrimary'));await page.waitForFunction(()=>document.querySelector('#sceneExportDialog').dataset.state==='idle',null,{timeout:120000});}
   await tap(page.locator('#sePrimary'));await page.waitForFunction(()=>window.RubikSceneExport.state==='ready',null,{timeout:300000});
   const [d]=await Promise.all([page.waitForEvent('download'),tap(page.locator('#sePrimary'))]);const buf=await fsp.readFile(await d.path());await shot('p12-zip-descargado');
   const z=await zipReport('p12-zip',buf);const man=JSON.parse(z.get('manifest.json'));const guion=z.has('rubik-pelicula-guion.json')?JSON.parse(z.get('rubik-pelicula-guion.json')):null;
   const proj=await page.evaluate(()=>({id:FloorPlanApp.project.id,name:FloorPlanApp.project.name}));
   rec('P12','ZIP del proyecto descargado y legible',`*.zip con manifest.json, GLB y guion`,`${d.suggestedFilename()} · ${buf.length} bytes · ${z.size} archivos`,/\.zip$/.test(d.suggestedFilename())&&z.has('manifest.json')&&[...z.keys()].some(k=>/\.glb$/.test(k)));
   rec('P12','el ZIP lleva el efecto y perfil elegidos','maqueta-abierta · revision',guion?`${guion.effect} · ${guion.profile?.id||guion.profile}`:'sin guion',!!guion&&guion.effect==='maqueta-abierta'&&JSON.stringify(guion.profile||'').includes('revision'));
   rec('P12','el ZIP es del proyecto activo',`proyecto ${proj.id}`,JSON.stringify({project:man.source?.projectId||man.project?.id||null,name:man.source?.projectName||man.project?.name||null}),JSON.stringify(man).includes(proj.id));
   await tap(page.locator('#sceneExportDialog').getByRole('button',{name:'Cerrar',exact:true}));await page.locator('#sceneExportDialog').waitFor({state:'hidden'});await page.waitForTimeout(400);
  }

  // T1 · Escena para Blender: descargar y «Cerrar» vuelve a la ficha
  {if(!(await page.evaluate(()=>FloorPlanProfessionalUI.area==='deliver'&&!document.getElementById('professionalWorkspace').hidden)))await tap(page.locator('#workArea-deliver'));
   await abrirFicha(page,'T1');const panel=page.locator('#professionalWorkspace .mesa .panel.perla-panel-open');
   await tap(panel.getByRole('button',{name:'Preparar escena…',exact:true}));await page.waitForSelector('#sceneExportDialog[open]');
   if(await page.locator('#sceneExportDialog').getAttribute('data-state')==='no3d'){await tap(page.locator('#sePrimary'));await page.waitForFunction(()=>document.querySelector('#sceneExportDialog').dataset.state==='idle',null,{timeout:120000});}
   await tap(page.locator('#sePrimary'));await page.waitForFunction(()=>window.RubikSceneExport.state==='ready',null,{timeout:300000});
   const [d]=await Promise.all([page.waitForEvent('download'),tap(page.locator('#sePrimary'))]);const buf=await fsp.readFile(await d.path());
   const status=await page.locator('#seStatus').innerText();await shot('t1-descargado');
   const z=await zipReport('t1-zip',buf);const man=JSON.parse(z.get('manifest.json'));
   rec('T1','ZIP de la escena descargado y legible','*.zip con manifest.json, GLB, script de Blender y LEEME',`${d.suggestedFilename()} · ${buf.length} bytes · ${[...z.keys()].join(', ').slice(0,200)}`,/\.zip$/.test(d.suggestedFilename())&&z.has('manifest.json')&&[...z.keys()].some(k=>/\.glb$/.test(k))&&[...z.keys()].some(k=>/\.py$/.test(k)));
   rec('T1','T1 no hereda la película de P12','sin guion de película (se consumió en P12)',z.has('rubik-pelicula-guion.json')?'con guion':'sin guion',!z.has('rubik-pelicula-guion.json'));
   rec('T1','estado tras descargar','«Descarga iniciada»',status,/Descarga iniciada/.test(status));
   const close=page.locator('#sceneExportDialog').getByRole('button',{name:'Cerrar',exact:true});await tap(close);await page.locator('#sceneExportDialog').waitFor({state:'hidden'});
   await page.waitForTimeout(600);const f=await focusInfo();await shot('t1-tras-cerrar');
   const ok=VP.width<1000?f.code==='T1':(f.mirror==='sceneExportOpen'||f.code==='T1');
   rec('T1','«Cerrar» tras descargar vuelve a su ficha','foco en la ficha T1 (móvil: selector; escritorio: «Preparar escena…» del panel)',JSON.stringify(f),ok);
   const after=await page.evaluate(()=>({state:RubikSceneExport.state,area:FloorPlanProfessionalUI.area}));
   rec('T1','el cierre no deja una preparación cancelada pendiente','estado ready/idle; área deliver',JSON.stringify(after),after.area==='deliver'&&after.state!=='working');
  }

  // P13 · Villa Linde: copia de ejemplo, proyecto anterior conservado
  {await tap(await accion(page,'[data-route="villa-linde"]'));
   const ok=await page.waitForFunction(()=>FloorPlanApp.levelContext?.levels===2&&FloorPlanProfessionalUI.area==='deliver',null,{timeout:120000}).then(()=>true,()=>false);
   await page.waitForTimeout(800);await shot('p13-villa-linde');
   const st=await page.evaluate(o=>({levels:FloorPlanApp.levelContext?.levels,entry:FloorPlanApp.entryId,kept:library.list().some(e=>e.id===o),n:library.list().length,txt:document.getElementById('professionalWorkspace').innerText.match(/Villa Linde[^\n]*/)?.[0]||''}),original.entry);
   rec('P13','abre una copia de Villa Linde','dos plantas, Entregar, nombre Villa Linde',JSON.stringify({levels:st.levels,txt:st.txt}),ok&&st.levels===2&&/Villa Linde/.test(st.txt));
   rec('P13','es una copia: el proyecto anterior sigue en la biblioteca',`entrada ${original.entry} conservada; activa otra`,`conservada=${st.kept} · activa ${st.entry}`,st.kept&&st.entry!==original.entry);
   rec('P13','sin texto chino visible','ninguno',CJK.test(await page.locator('body').innerText())?'hay CJK':'ninguno',!CJK.test(await page.locator('body').innerText()));
  }
 }catch(e){rec('recorrido','sin excepción','—',e.message.split('\n')[0],false);await shot('error').catch(()=>{});}
 finally{
  rec('recorrido','consola sin errores y sin red externa','0 y 0',`${errors.length} errores, ${external.length} externas`,errors.length===0&&external.length===0,[...errors.slice(0,3),...external.slice(0,3)].join(' · ')||undefined);
  const video=page.video();await ctx.close();if(video){const p=await video.path().catch(()=>null);if(p&&fs.existsSync(p))fs.renameSync(p,path.join(OUT,`${PERFIL}-indice-entregar.webm`));}
  await browser.close();server.close();
  const res={perfil:PERFIL,viewport:VP,navegador:'Chromium (Playwright)',fecha:new Date().toISOString(),comprobaciones:checks,resumen:{PASS:checks.filter(c=>c.estado==='PASS').length,FAIL:checks.filter(c=>c.estado==='FAIL').length,NOT_RUN:checks.filter(c=>c.estado==='NOT_RUN').length}};
  fs.writeFileSync(path.join(OUT,`indice-entregar-${PERFIL}.json`),JSON.stringify(res,null,1)+'\n');console.log(JSON.stringify(res.resumen));process.exitCode=res.resumen.FAIL?1:0;}
})();
