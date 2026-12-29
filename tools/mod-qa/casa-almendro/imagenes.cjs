// Examen Casa Almendro · entradas de imagen (8 PDF como imagen, 10–18 PNG, JPG, WebP, SVG, TIFF, BMP, GIF, AVIF, HEIC):
// calibrar con las dos cotas del dibujo y trazar encima la planta baja entera con las herramientas de «Plano propio».
//  1. Sube planta-baja.<ext> por «Subir un plano» (el PDF, con «Usar como imagen»).
//  2. «Calibrar»: toca los dos extremos de la cota de 14600 mm y escribe 14600. «Segunda cota»: la de 12000 mm. «Confirmar escala».
//  3. «Muro»: cada muro de casa-almendro.json, de extremo a extremo, con su grosor (campo «Espesor»).
//  4. «Puerta» y «Ventana»: un toque en el centro de cada hueco (las correderas, con «Puerta»: la herramienta no tiene corredera).
//  5. «Estancia»: los vértices de cada estancia y «Cerrar estancia» (sin ajuste, para no saltar al eje del muro).
// Los toques se calculan desde las medidas del original: casa (mm) → píxel del dibujo → plano → pantalla. Es lo que haría una
// persona muy precisa; no se corrige nada después. Solo apunta pasa o falla.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> [ETIQUETA=…] [DISPOSITIVO=ordenador|android|iphone WK=<WebKit>] node tools/mod-qa/casa-almendro/imagenes.cjs <8|10…19>
// En el teléfono las herramientas de calcar están en el cajón «Inspector» (o en la paleta): se abre, se toca la herramienta y se
// cierra para tocar el plano, como haría una persona. Los toques son toques de pantalla táctil.
const pw=require('playwright'),fs=require('fs'),path=require('path');
const ENT=process.argv[2],U=process.env.URL_||'http://127.0.0.1:8123/',DEV=process.env.DISPOSITIVO||'ordenador',mobile=DEV!=='ordenador',ios=DEV==='iphone';
const DIR=__dirname,PL=path.join(DIR,'planos'),REF=JSON.parse(fs.readFileSync(path.join(DIR,'casa-almendro.json'),'utf8')).levels[0].project;
const CJK=/[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const ENTRADAS={8:['PDF como imagen','pdf'],10:['PNG','png'],11:['JPG','jpg'],12:['WebP','webp'],13:['SVG','svg'],14:['TIFF','tif'],15:['BMP','bmp'],16:['GIF','gif'],17:['AVIF','avif'],18:['HEIC','heic']};
ENTRADAS[19]=['Foto de móvil girada y torcida','jpg','foto-movil-girada.jpg'];
if(!ENTRADAS[ENT]){console.log('entrada no prevista: '+ENT);process.exit(2);}
// Entrada 19: la foto está girada unos 2° y en perspectiva, y lleva la orientación EXIF 6 (los píxeles guardados están girados
// 90°; se ve derecha porque se aplica la orientación). No hay una escala única: una persona miraría la foto. Se han medido a mano,
// en la foto derecha (2124 × 1978 px), los cuatro extremos de las cotas de 14600 y 12000 mm (cruce del trazo con la línea de cota,
// en recortes ampliados ×4) y de ellos sale una homografía casa (mm) → foto. Comprobada en diez puntos que no entran en el cálculo
// (los siete extremos de las cotas parciales y tres esquinas exteriores de muro, la más lejana en la esquina opuesta): todos a
// ≈ 1 px, unos 10 mm del plano. La app guarda los píxeles sin girar y aplica el giro en la colocación, así que el punto de la
// foto derecha (xd, yd) se pasa a los píxeles guardados: (yd, 2124 − xd).
const FOTO19={casa:[[0,-1100],[14600,-1100],[-1100,0],[-1100,12000]],foto:[[347.0,278.5],[1806,237],[240,391.7],[273,1592.8]],altoGuardado:2124};
const homografia=(src,dst)=>{const A=[],v=[];src.forEach(([x,y],i)=>{const [u,w]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);v.push(u);A.push([0,0,0,x,y,1,-w*x,-w*y]);v.push(w);});
 for(let c=0;c<8;c++){let m=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[m][c]))m=r;[A[c],A[m]]=[A[m],A[c]];[v[c],v[m]]=[v[m],v[c]];
  for(let r=0;r<8;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<8;k++)A[r][k]-=f*A[c][k];v[r]-=f*v[c];}}
 const h=v.map((s,i)=>s/A[i][i]);return (X,Y)=>{const d=h[6]*X+h[7]*Y+1;return {x:(h[0]*X+h[1]*Y+h[2])/d,y:(h[3]*X+h[4]*Y+h[5])/d};};};
const H19=ENT==='19'?homografia(FOTO19.casa,FOTO19.foto):null;
const pxFoto=(X,Y)=>{const d=H19(X,Y);return {x:d.y,y:FOTO19.altoGuardado-d.x};};
const [NOMBRE,EXT,ARCHIVO]=ENTRADAS[ENT];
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
 const pantalla=(X,Y)=>p.evaluate(([X,Y,VB,dado])=>{const im=FloorPlanApp.project.sourceImages[0];
  const px=dado||{x:(X-VB.x)*im.widthPx/VB.w,y:(Y-VB.y)*im.heightPx/VB.h},w=FloorPlanTracing.imageToWorld(im,px),svg=document.getElementById('plan'),pt=svg.createSVGPoint();
  pt.x=w.x;pt.y=w.y;const s=pt.matrixTransform(svg.getScreenCTM());return {x:s.x,y:s.y};},[X,Y,VB,H19?pxFoto(X,Y):null]);
 const toque=async(X,Y)=>{const s=await pantalla(X,Y);if(process.env.REDONDEAR){s.x=Math.round(s.x);s.y=Math.round(s.y);}if(process.env.DIAG&&mobile){const e=await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);if(!e||e.closest('#plan'))return null;const m=e.closest('.menu-pop,.perla-pop')||e,cs=getComputedStyle(m),r=m.getBoundingClientRect();return (e.id||e.className||e.tagName)+' | '+JSON.stringify({padre:m.parentElement?.id||m.parentElement?.className,html:m.outerHTML.slice(0,160),op:cs.opacity,vis:cs.visibility,disp:cs.display,pe:cs.pointerEvents,rect:[r.x,r.y,r.width,r.height].map(Math.round)});},[s.x,s.y]);if(e)console.log('DIAG toque fuera del plano',X,Y,Math.round(s.x),Math.round(s.y),e);}if(mobile)await p.touchscreen.tap(s.x,s.y);else await p.mouse.click(s.x,s.y);await p.waitForTimeout(60);};
 // DIAG=1 (diagnóstico): tras «Giro» guarda una captura y anota los menús abiertos, y anota cada toque que no cae en el plano.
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
  await p.setInputFiles('#uploadIn',path.join(PL,ARCHIVO||'planta-baja.'+EXT));
  if(EXT==='pdf'){await p.waitForSelector('#uploadPdfRaster',{state:'visible',timeout:30000});await p.click('#uploadPdfRaster');}
  await p.waitForFunction(()=>/Calibra/.test(document.getElementById('toast')?.textContent||''),null,{timeout:60000});
  const aviso=await toast(),info=await p.evaluate(()=>{const im=FloorPlanApp.project.sourceImages[0];return {w:im.widthPx,h:im.heightPx,n:FloorPlanApp.project.sourceImages.length};});
  ok('Entra como imagen para calibrar',info.n===1,`${aviso} · ${info.w}×${info.h} px`);
  // ENDEREZAR=1 (entrada 19): antes de calibrar, la persona endereza la foto con «Giro»: suma al giro actual el ángulo que mide
  // la cota de 14600 mm en la foto (−1,63°), redondeado a décimas, como lo escribiría a mano.
  if(H19&&process.env.ENDEREZAR&&process.env.ENDEREZAR!=='boton'){const [a,b]=[FOTO19.foto[0],FOTO19.foto[1]],deg=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
   if(mobile)await abrirCajon('traceImageRotation');const campo=p.locator('#traceImageRotation');await campo.scrollIntoViewIfNeeded();
   const antes=Number(await campo.inputValue()),nuevo=Math.round((antes-deg)*10)/10;await campo.fill(String(nuevo));await campo.press('Enter');await campo.dispatchEvent('change');await p.waitForTimeout(500);if(mobile)await cerrarCajones();
   if(process.env.DIAG){await foto('diag-tras-giro');console.log('DIAG details abiertos',await p.evaluate(()=>[...document.querySelectorAll('details[open]')].map(d=>d.className).join(',')));console.log('DIAG menús abiertos',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.perla-pop,.menu-pop,[popover],dialog[open]')].filter(e=>e.offsetParent||e.open).map(e=>(e.id||'')+'.'+e.className))));}
   if(process.env.DIAG)console.log('DIAG tras Giro',JSON.stringify(await p.evaluate(()=>({scrollY:scrollY,vvTop:visualViewport?.offsetTop,vvH:visualViewport?.height,innerH:innerHeight,activo:document.activeElement?.id||document.activeElement?.tagName,lang:document.documentElement.lang}))));
   const giro=await p.evaluate(()=>FloorPlanApp.project.sourceImages[0].placement?.rotationDeg);ok('Foto enderezada con «Giro»',Math.abs(giro-nuevo)<0.01,`${antes}° → ${giro}° (la cota de 14600 mm mide ${deg.toFixed(2)}° en la foto)`);}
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
  // ENDEREZAR=boton (entrada 19, con H-22): tras calibrar, la app propone enderezar la imagen y la persona pulsa el botón.
  if(H19&&process.env.ENDEREZAR==='boton'){if(mobile)await abrirCajon('traceStraighten');const n=await p.locator('#traceStraighten').count(),texto=n?(await p.locator('#traceTilt').textContent()).trim():'';
   if(n){const l=p.locator('#traceStraighten');await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();await p.waitForTimeout(500);}if(mobile)await cerrarCajones();
   // Se comprueba que la cota que la persona marcó queda horizontal (el ángulo exacto depende de dónde cayeron sus toques).
   const r=await p.evaluate(()=>({giro:FloorPlanApp.project.sourceImages[0].placement?.rotationDeg,resto:FloorPlanTracing.tilt?.(FloorPlanApp.project)?.deg}));
   ok('La app propone enderezar la foto y la endereza',n===1&&Number.isFinite(r.resto)&&Math.abs(r.resto)<0.01,n?`«${texto.replace(/(Enderezar la imagen|Straighten the image)$/,'')}» → giro ${r.giro}°; la cota marcada queda a ${Number(r.resto).toFixed(4)}° del eje`:'no hay propuesta');}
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
   const despues=await p.evaluate(()=>FloorPlanApp.project.walls.length);if(despues!==antes+1)errores.push(`muro ${w.id}: ${await estado()}`);
   if(process.env.DIAG)console.log('DIAG muro',w.id,despues-antes,await p.evaluate(()=>document.getElementById('plan').getAttribute('viewBox')+' abiertos:'+[...document.querySelectorAll('details[open]')].map(d=>d.className).join(',')));}
  await foto('03-muros');
  // 4 · Puertas y ventanas: un toque en el centro de cada hueco.
  const centro=o=>{const w=REF.walls.find(x=>x.id===o.wallId),L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),t=(o.offsetMm+o.widthMm/2)/L;return {x:w.start.x+(w.end.x-w.start.x)*t,y:w.start.y+(w.end.y-w.start.y)*t};};
  for(const kind of ['door','window']){const lista=REF.openings.filter(o=>kind==='door'?['door','sliding-door'].includes(o.kind):o.kind==='window');
   for(const o of lista){await boton(kind==='door'?'traceDoor':'traceWindow');const q=centro(o),antes=await p.evaluate(()=>FloorPlanApp.project.openings.length);await toque(q.x,q.y);
    if(await p.evaluate(()=>FloorPlanApp.project.openings.length)!==antes+1)errores.push(`hueco ${o.id}: ${await estado()}`);}}
  // 5 · Estancias, sin ajuste.
  await p.evaluate(()=>{const sn=document.getElementById('traceSnap');if(sn&&sn.checked)sn.click();});
  for(const r of REF.rooms){await boton('traceRoom');for(const v of r.polygon)await toque(v.x,v.y);const antes=await p.evaluate(()=>FloorPlanApp.project.rooms.length);await boton('traceCloseRoom');
   if(await p.evaluate(()=>FloorPlanApp.project.rooms.length)!==antes+1)errores.push(`estancia ${r.id}: ${await estado()}`);
   if(process.env.DIAG)console.log('DIAG estancia',r.id,antes,await p.evaluate(()=>FloorPlanApp.project.rooms.length),JSON.stringify(await estado()).slice(0,160),await p.evaluate(()=>document.getElementById('plan').getAttribute('viewBox')+' abiertos:'+[...document.querySelectorAll('details.perla-dd[open]')].map(d=>d.className).join(',')));}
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
    areas:q.rooms.map(r=>a(r.polygon)),largo:w.reduce((s,x)=>s+x.L,0),Ls:w.map(x=>x.L),xs:q.walls.flatMap(w=>[w.start.x,w.end.x]),pts:q.walls.flatMap(w=>[w.start,w.end]),fachada:q.walls[0]&&[q.walls[0].start,q.walls[0].end],computan:q.rooms.filter(r=>r.countsTowardArea!==false).length};});
  const largoRef=REF.walls.reduce((s,w)=>s+Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),0),ancho=Math.max(...q.xs)-Math.min(...q.xs);
  ok('Muros trazados',q.muros===REF.walls.length,`${q.muros} (original ${REF.walls.length})`);
  ok('Longitud total de muros (±0,5 %)',Math.abs(q.largo-largoRef)/largoRef<=0.005,`${Math.round(q.largo)} mm (original ${Math.round(largoRef)} mm)`+(q.Ls.length===REF.walls.length?'; más distintos: '+REF.walls.map((w,i)=>[w.id.replace(/^wal_almendro-/,''),Math.round(q.Ls[i]-Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y))]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4).map(([n,d])=>`${n} ${d>0?'+':''}${d} mm`).join(', '):''));
  // El ancho se mide a lo largo de la fachada (el primer muro del original va de (0,0) a (5200,0)): con una foto girada, la casa
  // calcada queda girada (la calibración solo escala) y el ancho en x del mundo crece aunque las medidas estén bien.
  const [fa,fb]=q.fachada,ang=Math.atan2(fb.y-fa.y,fb.x-fa.x),us=q.pts.map(v=>v.x*Math.cos(ang)+v.y*Math.sin(ang)),anchoFachada=Math.max(...us)-Math.min(...us);
  ok('Ancho total de la casa (±50 mm)',Math.abs(anchoFachada-14600)<=50,`${Math.round(anchoFachada)} mm entre ejes a lo largo de la fachada (original 14600 mm); casa girada ${(ang*180/Math.PI).toFixed(2)}°, ${Math.round(ancho)} mm en el eje x del plano`);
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
