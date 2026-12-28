// Examen Casa Almendro · entradas de imagen (8 PDF como imagen, 10–18 PNG, JPG, WebP, SVG, TIFF, BMP, GIF, AVIF, HEIC):
// calibrar con las dos cotas del dibujo y trazar encima la planta baja entera con las herramientas de «Plano propio».
//  1. Sube planta-baja.<ext> por «Subir un plano» (el PDF, con «Usar como imagen»).
//  2. «Calibrar»: toca los dos extremos de la cota de 14600 mm y escribe 14600. «Segunda cota»: la de 12000 mm. «Confirmar escala».
//  3. «Muro»: cada muro de casa-almendro.json, de extremo a extremo, con su grosor (campo «Espesor»).
//  4. «Puerta» y «Ventana»: un toque en el centro de cada hueco (las correderas, con «Puerta»: la herramienta no tiene corredera).
//  5. «Estancia»: los vértices de cada estancia y «Cerrar estancia» (sin ajuste, para no saltar al eje del muro).
// Los toques se calculan desde las medidas del original: casa (mm) → píxel del dibujo → plano → pantalla. Es lo que haría una
// persona muy precisa; no se corrige nada después. Solo apunta pasa o falla.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> [ETIQUETA=…] [DISPOSITIVO=ordenador|android|iphone WK=<WebKit>] node tools/mod-qa/casa-almendro/imagenes.cjs <8|10…18>
// En el teléfono las herramientas de calcar están en el cajón «Inspector» (o en la paleta): se abre, se toca la herramienta y se
// cierra para tocar el plano, como haría una persona. Los toques son toques de pantalla táctil.
const pw=require('playwright'),fs=require('fs'),path=require('path');
const ENT=process.argv[2],U=process.env.URL_||'http://127.0.0.1:8123/',DEV=process.env.DISPOSITIVO||'ordenador',mobile=DEV!=='ordenador',ios=DEV==='iphone';
const DIR=__dirname,PL=path.join(DIR,'planos'),REF=JSON.parse(fs.readFileSync(path.join(DIR,'casa-almendro.json'),'utf8')).levels[0].project;
const CJK=/[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const ENTRADAS={8:['PDF como imagen','pdf'],10:['PNG','png'],11:['JPG','jpg'],12:['WebP','webp'],13:['SVG','svg'],14:['TIFF','tif'],15:['BMP','bmp'],16:['GIF','gif'],17:['AVIF','avif'],18:['HEIC','heic']};
if(!ENTRADAS[ENT]){console.log('entrada no prevista: '+ENT);process.exit(2);}
const [NOMBRE,EXT]=ENTRADAS[ENT];
const OUT=path.join(process.env.OUT,'e'+ENT+(mobile?'-'+DEV:'')+(process.env.ETIQUETA?'-'+process.env.ETIQUETA:''));fs.mkdirSync(OUT,{recursive:true});
// El dibujo (planos.cjs): viewBox -1900 -1900 17700 16200, en mm de la casa.
const VB={x:-1900,y:-1900,w:17700,h:16200};
const rows=[],E=[];const ok=(que,cond,detalle)=>{rows.push({que,estado:cond?'pasa':'falla',...(detalle===undefined?{}:{detalle})});console.log(cond?'PASA ':'FALLA',que,detalle===undefined?'':JSON.stringify(detalle));};
const areaM2=pol=>Math.abs(pol.reduce((s,a,i)=>{const b=pol[(i+1)%pol.length];return s+a.x*b.y-b.x*a.y;},0))/2e6;
const utilRef=REF.rooms.filter(r=>r.countsTowardArea!==false).reduce((s,r)=>s+areaM2(r.polygon),0);
(async()=>{
 const b=await (ios?pw.webkit.launch({executablePath:process.env.WK}):pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}));
 const c=await b.newContext({...(mobile?pw.devices[ios?'iPhone 15':'Pixel 7']:{viewport:{width:1440,height:900}}),locale:'es-ES'});const p=await c.newPage();
 p.on('pageerror',e=>E.push(e.message.slice(0,200)));p.on('dialog',d=>d.accept());
 const foto=async n=>{await p.waitForTimeout(500);await p.screenshot({path:path.join(OUT,n+'.png')});};
 const toast=()=>p.evaluate(()=>(document.getElementById('toast')?.textContent||'').trim());
 // casa (mm) → pantalla, pasando por el píxel del dibujo y la colocación actual de la imagen.
 const pantalla=(X,Y)=>p.evaluate(([X,Y,VB])=>{const im=FloorPlanApp.project.sourceImages[0];
  const px={x:(X-VB.x)*im.widthPx/VB.w,y:(Y-VB.y)*im.heightPx/VB.h},w=FloorPlanTracing.imageToWorld(im,px),svg=document.getElementById('plan'),pt=svg.createSVGPoint();
  pt.x=w.x;pt.y=w.y;const s=pt.matrixTransform(svg.getScreenCTM());return {x:s.x,y:s.y};},[X,Y,VB]);
 const toque=async(X,Y)=>{const s=await pantalla(X,Y);if(process.env.REDONDEAR){s.x=Math.round(s.x);s.y=Math.round(s.y);}if(mobile)await p.touchscreen.tap(s.x,s.y);else await p.mouse.click(s.x,s.y);await p.waitForTimeout(60);};
 // REDONDEAR=1 (diagnóstico): toques en px enteros, como los entrega WebKit (Playwright) en el iPhone emulado.
 // Móvil: el cajón donde está el control (inspector o paleta), si está cerrado, se abre con su botón; después se cierra.
 const cajon=id=>p.evaluate(id=>{const a=document.getElementById(id)?.closest('aside.right,aside.lib');return a?{t:a.matches('aside.right')?'#tgPanel':'#tgLib',abierto:a.classList.contains('open')}:null;},id);
 const abrirCajon=async id=>{const c=await cajon(id);if(c&&!c.abierto){await p.locator(c.t).tap();await p.waitForTimeout(600);}};
 const cerrarCajones=async()=>{for(const [s,t] of [['aside.right','#tgPanel'],['aside.lib','#tgLib']])if(await p.evaluate(s=>document.querySelector(s)?.classList.contains('open'),s)){await p.locator(t).tap();await p.waitForTimeout(500);}};
 const boton=async id=>{if(mobile)await abrirCajon(id);const l=p.locator('#'+id);await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();await p.waitForTimeout(250);
  if(mobile&&!(await p.locator('dialog[open]').count()))await cerrarCajones();};
 let menos=0;   // veces «−» tras «Ajustar» en el teléfono (véase la calibración)
 const ajustar=async()=>{if(mobile){await cerrarCajones();await p.locator('#fit').tap();for(let i=0;i<menos;i++){await p.locator('#zoomOut').tap();await p.waitForTimeout(250);}}else await p.locator('#fit').click();await p.waitForTimeout(400);};   // «Ajustar» (tecla F)
 const errores=[];const estado=async()=>{const t=(await p.evaluate(()=>document.getElementById('traceStatus')?.textContent||'')).trim();return t;};
 try{
  await p.goto(U,{waitUntil:'domcontentloaded'});await p.waitForSelector('html[data-editor-ready=true]',{timeout:90000});await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('toast').textContent='';});
  await p.setInputFiles('#uploadIn',path.join(PL,'planta-baja.'+EXT));
  if(EXT==='pdf'){await p.waitForSelector('#uploadPdfRaster',{state:'visible',timeout:30000});await p.click('#uploadPdfRaster');}
  await p.waitForFunction(()=>/Calibra/.test(document.getElementById('toast')?.textContent||''),null,{timeout:60000});
  const aviso=await toast(),info=await p.evaluate(()=>{const im=FloorPlanApp.project.sourceImages[0];return {w:im.widthPx,h:im.heightPx,n:FloorPlanApp.project.sourceImages.length};});
  ok('Entra como imagen para calibrar',info.n===1,`${aviso} · ${info.w}×${info.h} px`);
  await ajustar();await foto('01-imagen');
  // 2 · Calibrar y comprobar con la segunda cota.
  // En el teléfono, si algo de la interfaz tapa un extremo de las cotas (p. ej. «Norte sin configurar» en el iPhone), se aleja
  // el plano con «−» hasta que se vean, como haría una persona. Se apunta cuántas veces.
  const tapado=async(X,Y)=>{const s=await pantalla(X,Y);return p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return !(e&&e.closest('#plan'));},[s.x,s.y]);};
  let alejar=0;if(mobile)for(;alejar<4;alejar++){let algo=false;for(const [X,Y] of [[0,-1100],[14600,-1100],[-1100,0],[-1100,12000]])if(await tapado(X,Y)){algo=true;break;}
   if(!algo)break;await p.locator('#zoomOut').tap();await p.waitForTimeout(400);}
  menos=alejar;if(alejar)ok('Cotas a la vista tras alejar el plano',true,`${alejar} vez/veces «−»: un control tapaba un extremo de las cotas`);
  await boton('traceCalibrate');await toque(0,-1100);await toque(14600,-1100);
  await p.waitForSelector('#traceDistance[open]',{timeout:10000});await p.fill('#traceKnown','14600');await p.click('#traceDistanceSave');await p.waitForTimeout(500);
  const cal=await estado();
  await boton('traceVerify');await toque(-1100,0);await toque(-1100,12000);
  await p.waitForSelector('#traceDistance[open]',{timeout:10000});await p.fill('#traceKnown','12000');await p.click('#traceDistanceSave');await p.waitForTimeout(500);
  const ver=await estado(),esc=await p.evaluate(()=>FloorPlanApp.project.scale);
  ok('Calibración con la cota de 14600 mm',!!esc.calibration,cal);
  ok('La segunda cota (12000 mm) la confirma',!!esc.verification&&Math.abs((esc.verification.measuredMm??esc.verification.measuredLengthMm??12000)-12000)<=120,ver);
  await boton('traceConfirm');const conf=await estado();ok('Escala confirmada',/confirmada/i.test(conf),conf);
  await ajustar();await foto('02-calibrada');
  // 3 · Muros, uno a uno, con su grosor.
  await boton('traceWall');
  await p.evaluate(a=>{const ch=document.getElementById('modChain');if(ch&&ch.checked)ch.click();const sn=document.getElementById('traceSnap');if(sn&&sn.checked!==a)sn.click();},!process.env.SIN_AJUSTE);   // SIN_AJUSTE=1: muros sin ajuste (diagnóstico)
  for(const w of REF.walls){await p.evaluate(t=>{const i=document.getElementById('modWidth');if(i){i.value=String(t);i.dispatchEvent(new Event('input',{bubbles:true}));}},w.thicknessMm);
   const antes=await p.evaluate(()=>FloorPlanApp.project.walls.length);await toque(w.start.x,w.start.y);await toque(w.end.x,w.end.y);
   const despues=await p.evaluate(()=>FloorPlanApp.project.walls.length);if(despues!==antes+1)errores.push(`muro ${w.id}: ${await estado()}`);}
  await foto('03-muros');
  // 4 · Puertas y ventanas: un toque en el centro de cada hueco.
  const centro=o=>{const w=REF.walls.find(x=>x.id===o.wallId),L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),t=(o.offsetMm+o.widthMm/2)/L;return {x:w.start.x+(w.end.x-w.start.x)*t,y:w.start.y+(w.end.y-w.start.y)*t};};
  for(const kind of ['door','window']){const lista=REF.openings.filter(o=>kind==='door'?['door','sliding-door'].includes(o.kind):o.kind==='window');
   for(const o of lista){await boton(kind==='door'?'traceDoor':'traceWindow');const q=centro(o),antes=await p.evaluate(()=>FloorPlanApp.project.openings.length);await toque(q.x,q.y);
    if(await p.evaluate(()=>FloorPlanApp.project.openings.length)!==antes+1)errores.push(`hueco ${o.id}: ${await estado()}`);}}
  // 5 · Estancias, sin ajuste.
  await p.evaluate(()=>{const sn=document.getElementById('traceSnap');if(sn&&sn.checked)sn.click();});
  for(const r of REF.rooms){await boton('traceRoom');for(const v of r.polygon)await toque(v.x,v.y);const antes=await p.evaluate(()=>FloorPlanApp.project.rooms.length);await boton('traceCloseRoom');
   if(await p.evaluate(()=>FloorPlanApp.project.rooms.length)!==antes+1)errores.push(`estancia ${r.id}: ${await estado()}`);}
  await boton('traceNavigate').catch(()=>{});
  // 6 · Porche y patio fuera de la superficie útil, desde la ficha de la estancia, si la app ofrece cómo (H-18).
  let control=true;for(const [i,r] of REF.rooms.entries()){if(r.countsTowardArea!==false)continue;
   await p.evaluate(i=>select({kind:'room',id:FloorPlanApp.project.rooms[i].id}),i);await p.waitForTimeout(500);
   if(await p.locator('#rCounts').count()){if(mobile)await abrirCajon('rCounts');await p.locator('#rCounts').uncheck();await p.waitForTimeout(300);}else control=false;}
  if(mobile)await cerrarCajones();await p.keyboard.press('Escape');await ajustar();await foto('04-trazada');
  // Comparación con el original.
  const q=await p.evaluate(()=>{const q=FloorPlanApp.project,a=pol=>Math.abs(pol.reduce((s,a,i)=>{const b=pol[(i+1)%pol.length];return s+a.x*b.y-b.x*a.y;},0))/2e6;
   const w=q.walls.map(w=>({L:Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),t:w.thicknessMm}));
   return {muros:q.walls.length,puertas:q.openings.filter(o=>o.kind==='door').length,ventanas:q.openings.filter(o=>o.kind==='window').length,estancias:q.rooms.length,
    areas:q.rooms.map(r=>a(r.polygon)),largo:w.reduce((s,x)=>s+x.L,0),Ls:w.map(x=>x.L),xs:q.walls.flatMap(w=>[w.start.x,w.end.x]),computan:q.rooms.filter(r=>r.countsTowardArea!==false).length};});
  const largoRef=REF.walls.reduce((s,w)=>s+Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),0),ancho=Math.max(...q.xs)-Math.min(...q.xs);
  ok('Muros trazados',q.muros===REF.walls.length,`${q.muros} (original ${REF.walls.length})`);
  ok('Longitud total de muros (±0,5 %)',Math.abs(q.largo-largoRef)/largoRef<=0.005,`${Math.round(q.largo)} mm (original ${Math.round(largoRef)} mm)`+(q.Ls.length===REF.walls.length?'; más distintos: '+REF.walls.map((w,i)=>[w.id.replace(/^wal_almendro-/,''),Math.round(q.Ls[i]-Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y))]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4).map(([n,d])=>`${n} ${d>0?'+':''}${d} mm`).join(', '):''));
  ok('Ancho total de la casa (±50 mm)',Math.abs(ancho-14600)<=50,`${Math.round(ancho)} mm entre ejes (original 14600 mm)`);
  const pRef=REF.openings.filter(o=>['door','sliding-door'].includes(o.kind)).length,vRef=REF.openings.filter(o=>o.kind==='window').length;
  ok('Puertas (las correderas, como puertas)',q.puertas===pRef,`${q.puertas} (original ${pRef})`);ok('Ventanas',q.ventanas===vRef,`${q.ventanas} (original ${vRef})`);
  ok('Estancias',q.estancias===REF.rooms.length,`${q.estancias} (original ${REF.rooms.length})`);
  const dif=q.areas.map((a,i)=>Math.abs(a-areaM2(REF.rooms[i].polygon))/areaM2(REF.rooms[i].polygon)),peor=Math.max(...dif);
  ok('Superficie de cada estancia (±1 %)',peor<=0.01,`peor diferencia ${(peor*100).toFixed(2)} %`);
  const util=q.areas.reduce((s,a)=>s+a,0),utilComp=q.areas.filter((a,i)=>REF.rooms[i].countsTowardArea!==false).reduce((s,a)=>s+a,0);
  ok('Superficie útil sin porche ni patio (±1 %)',Math.abs(utilComp-utilRef)/utilRef<=0.01,`${utilComp.toFixed(2)} m² (original ${utilRef.toFixed(2)} m²)`);
  ok('La ficha de la estancia deja fuera de la útil el porche y el patio',control&&q.computan===REF.rooms.length-2,`${control?'':'la ficha no tiene cómo hacerlo; '}${q.computan} de ${q.estancias} estancias computan; útil total ${util.toFixed(2)} m²`);
  ok('Ningún toque se perdió',!errores.length,errores.slice(0,6));
  ok('Sin chino visible',!CJK.test(await p.evaluate(()=>document.body.innerText)));
 }catch(e){rows.push({que:'el recorrido se interrumpió',estado:'falla',error:e.message.split('\n')[0].slice(0,300)});console.log('ERROR',e.message.split('\n')[0]);await foto('99-interrumpido').catch(()=>{});}
 ok('Sin errores de página',!E.length,E.slice(0,3));
 const json=JSON.stringify({entrada:ENT,nombre:NOMBRE,dispositivo:DEV,url:/127\.0\.0\.1|localhost/.test(U)?'local':'Preview',filas:rows},null,1);
 if(CJK.test(json))throw Error('el resultado lleva caracteres chinos: no se escribe');
 fs.writeFileSync(path.join(OUT,'resultado.json'),json);await b.close();
 console.log(rows.filter(r=>r.estado==='pasa').length+'/'+rows.length);
})();
