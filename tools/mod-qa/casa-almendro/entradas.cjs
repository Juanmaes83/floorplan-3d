// Examen Casa Almendro · entradas automáticas de dos plantas (3 IFC, 4 DXF de RUBIK, 5 DXF externo, 7 PDF de dos páginas,
// 9 RoomPlan). Carga la planta baja por «Subir un plano», la alta como segunda planta por «Construir › Plantas…» (el IFC trae
// las dos con «Importar todas las cotas») y compara cada planta con casa-almendro.json: muros, puertas, correderas, ventanas,
// pasos, estancias y superficie útil (leída en el inspector, como la ve el usuario). Solo apunta pasa o falla.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> [ETIQUETA=…] [DISPOSITIVO=ordenador|android|iphone WK=<WebKit>] node tools/mod-qa/casa-almendro/entradas.cjs <3|4|5|7|9>
// En el teléfono la paleta y el inspector son cajones: se abren con sus botones («Construir», «Inspector») como haría una persona.
// No escribe nombres en chino: los nombres se leen con FloorPlanDisplayName y el resultado se revisa antes de escribirlo.
const pw=require('playwright'),fs=require('fs'),path=require('path');
const ENT=process.argv[2],U=process.env.URL_||'http://127.0.0.1:8123/',DEV=process.env.DISPOSITIVO||'ordenador',mobile=DEV!=='ordenador',ios=DEV==='iphone';
const DIR=__dirname,PL=path.join(DIR,'planos'),REF=JSON.parse(fs.readFileSync(path.join(DIR,'casa-almendro.json'),'utf8'));
const CJK=/[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const ENTRADAS={
 3:{nombre:'IFC',baja:'casa-almendro.ifc',todas:true},
 4:{nombre:'DXF de RUBIK',baja:'planta-baja-rubik.dxf',alta:'planta-alta.dxf',correderas:['propias','ventanas']},
 5:{nombre:'DXF externo',baja:'planta-baja.dxf',alta:'planta-alta.dxf',correderas:['ventanas','ventanas']},
 7:{nombre:'PDF de dos páginas',baja:'dos-plantas.pdf',alta:'dos-plantas.pdf',paginas:[1,2],correderas:['ventanas','ventanas']},
 9:{nombre:'RoomPlan',baja:'planta-baja-roomplan.json',alta:'planta-alta-roomplan.json',correderas:['puertas','puertas']}};
// correderas: cómo las trae el archivo. «ventanas»: el dibujo (DXF y PDF externos, generados por planos.cjs) las pinta en la capa
// de ventanas, igual que una ventana; «puertas»: RoomPlan las da como puertas. Entonces se comparan juntas y se dice.
const E_=ENTRADAS[ENT];if(!E_){console.log('entrada no prevista: '+ENT);process.exit(2);}
const OUT=path.join(process.env.OUT,'e'+ENT+(mobile?'-'+DEV:'')+(process.env.ETIQUETA?'-'+process.env.ETIQUETA:''));fs.mkdirSync(OUT,{recursive:true});
const cuenta=q=>({muros:q.walls.length,puertas:q.openings.filter(o=>o.kind==='door').length,correderas:q.openings.filter(o=>o.kind==='sliding-door').length,
 ventanas:q.openings.filter(o=>o.kind==='window').length,pasos:q.openings.filter(o=>o.kind==='opening').length,estancias:q.rooms.length});
const ref=REF.levels.map(l=>cuenta(l.project)),UTIL=['120,51','84,64'];
const rows=[],E=[],avisos=[];const ok=(que,cond,detalle)=>{rows.push({que,estado:cond?'pasa':'falla',...(detalle===undefined?{}:{detalle})});console.log(cond?'PASA ':'FALLA',que,detalle===undefined?'':JSON.stringify(detalle));};
(async()=>{
 const b=await (ios?pw.webkit.launch({executablePath:process.env.WK}):pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}));
 const c=await b.newContext({...(mobile?pw.devices[ios?'iPhone 15':'Pixel 7']:{viewport:{width:1440,height:900}}),locale:'es-ES'});const p=await c.newPage();
 p.on('pageerror',e=>E.push(e.message.slice(0,200)));
 const foto=async n=>{await p.waitForTimeout(700);await p.screenshot({path:path.join(OUT,n+'.png')});};
 const toast=()=>p.evaluate(()=>document.getElementById('toast')?.textContent||'');
 // Lo que pida la importación: página del PDF, «Importar muros con medidas», cota del IFC, vista previa de RoomPlan.
 const dialogos=async pagina=>{
  for(let i=0;i<40;i++){await p.waitForTimeout(500);
   if(await p.locator('#uploadPdfPage[open]').count()){await p.fill('#uploadPdfNumber',String(pagina||1));await p.click('#uploadPdfOk');continue;}
   if(await p.locator('#uploadPdfVector').isVisible().catch(()=>false)){await p.click('#uploadPdfVector');continue;}
   const ifc=p.locator('dialog[open] button',{hasText:E_.todas?'Importar todas las cotas':'Importar cota'});if(await ifc.count()){await ifc.first().click();continue;}
   const abierto=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>({id:d.id,botones:[...d.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>x.textContent.trim())})));
   if(abierto.length){const rp=p.locator('dialog[open] button',{hasText:/^(Importar|Usar|Aceptar|Abrir como proyecto nuevo|Crear proyecto)/});
    if(await rp.count()){avisos.push('diálogo: '+abierto.map(d=>d.botones.join(' | ')).join(' / '));await rp.first().click();continue;}
    avisos.push('diálogo sin botón conocido: '+JSON.stringify(abierto).slice(0,300));return;}
   const t=await toast();if(t&&!/Procesando/.test(t))return t.trim();}
  return (await toast()).trim();};
 const subir=async(input,archivo,pagina)=>{await p.evaluate(()=>{document.getElementById('toast').textContent='';});await p.setInputFiles(input,path.join(PL,archivo));return dialogos(pagina);};
 const plantas=()=>p.evaluate(()=>{const b=window.FloorPlanBuildingUI?.snapshot?.();return b?b.levels.map(l=>({nombre:window.FloorPlanDisplayName(l.name,'level'),id:l.id})):[];});
 const leer=async i=>{
  if(mobile)for(const [s,t] of [['aside.right','#tgPanel'],['aside.lib','#tgLib']])if(await p.evaluate(s=>document.querySelector(s)?.classList.contains('open'),s))await p.locator(t).tap().catch(()=>{}),await p.waitForTimeout(500);
  const lv=p.locator('#levelBar button[data-level]');if(await lv.count()>i){await lv.nth(i).click();await p.waitForTimeout(900);}
  // Móvil: el inspector es el cajón «Inspector»; se abre con su botón para leer lo que lee la persona.
  if(mobile&&!(await p.evaluate(()=>document.querySelector('aside.right')?.classList.contains('open'))))await p.locator('#tgPanel').tap().catch(()=>{}),await p.waitForTimeout(700);
  const cerrar=p.locator('aside.right button',{hasText:'Cerrar herramientas'});if(await cerrar.isVisible().catch(()=>false)){await cerrar.click();await p.waitForTimeout(500);}
  // En el móvil «Cerrar herramientas» cierra el cajón entero: se vuelve a abrir «Inspector», como haría una persona.
  if(mobile&&!(await p.evaluate(()=>document.querySelector('aside.right')?.classList.contains('open')))){await p.locator('#tgPanel').tap();await p.waitForTimeout(700);}
  return p.evaluate(()=>{const q=FloorPlanApp.project,k=o=>o.kind,t=document.querySelector('aside.right')?.innerText||'',m=t.match(/Superficie útil\s*([\d.,]+)/);
   return {muros:q.walls.length,puertas:q.openings.filter(o=>k(o)==='door').length,correderas:q.openings.filter(o=>k(o)==='sliding-door').length,ventanas:q.openings.filter(o=>k(o)==='window').length,
    pasos:q.openings.filter(o=>k(o)==='opening').length,estancias:q.rooms.length,util:m?m[1]:null,nombres:q.rooms.map(r=>window.FloorPlanDisplayName(r.name,r.type))};});};
 const comparar=(planta,r,e,u,modo='propias')=>{
  const claves=modo==='ventanas'?['muros','puertas','ventanas+correderas','pasos','estancias']:modo==='puertas'?['muros','puertas+correderas','ventanas','pasos','estancias']:['muros','puertas','correderas','ventanas','pasos','estancias'];
  const v=(x,k)=>k.split('+').reduce((s,q)=>s+x[q],0);
  for(const k of claves)ok(`${planta}: ${k}`,v(r,k)===v(e,k),`${v(r,k)} (original ${v(e,k)})`+(k==='estancias'?': '+r.nombres.join(', '):'')+(k.includes('+')?' · el archivo no distingue las correderas':''));
  ok(`${planta}: superficie útil`,String(r.util).replace('.',',')===u,`${r.util} m² (original ${u} m²)`);};
 try{
  await p.goto(U,{waitUntil:'domcontentloaded'});await p.waitForSelector('html[data-editor-ready=true]',{timeout:90000});await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  const a1=await subir('#uploadIn',E_.baja,E_.paginas?.[0]);ok('Planta baja: se importa con un aviso',!!a1,a1);await foto('01-planta-baja');
  if(E_.alta){
   if(mobile&&!(await p.evaluate(()=>document.querySelector('aside.lib')?.classList.contains('open'))))await p.locator('#tgLib').tap().catch(()=>{}),await p.waitForTimeout(600);
   await p.locator('#paletteLevels').scrollIntoViewIfNeeded();await p.locator('#paletteLevels').click();await p.waitForSelector('#levelsDialog[open]');await p.waitForTimeout(500);
   const crear=p.locator('#levelCreateImage'),boton=await crear.isVisible().catch(()=>false)?crear:p.locator('#levelAddImage');
   const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:15000}),boton.click()]);await p.evaluate(()=>{document.getElementById('toast').textContent='';});await fc.setFiles(path.join(PL,E_.alta));
   const a2=await dialogos(E_.paginas?.[1]);ok('Planta alta: se añade con un aviso',!!a2,a2);await foto('02-planta-alta');}
  const L=await plantas();ok('El edificio tiene 2 plantas',L.length===2,L.map(l=>l.nombre).join(' · '));
  const r0=await leer(0);comparar('Planta baja',r0,ref[0],UTIL[0],E_.correderas?.[0]);await foto('03-planta-baja-inspector');
  const r1=await leer(1);comparar('Planta alta',r1,ref[1],UTIL[1],E_.correderas?.[1]);await foto('04-planta-alta-inspector');
  ok('Sin chino visible',!CJK.test(await p.evaluate(()=>document.body.innerText)));
 }catch(e){rows.push({que:'el recorrido se interrumpió',estado:'falla',error:e.message.split('\n')[0].slice(0,300)});console.log('ERROR',e.message.split('\n')[0]);await foto('99-interrumpido').catch(()=>{});}
 ok('Sin errores de página',!E.length,E.slice(0,3));
 const json=JSON.stringify({entrada:ENT,nombre:E_.nombre,dispositivo:DEV,url:/127\.0\.0\.1|localhost/.test(U)?'local':'Preview',referencia:{plantas:ref,util:UTIL},avisos,filas:rows},null,1);
 if(CJK.test(json))throw Error('el resultado lleva caracteres chinos: no se escribe');
 fs.writeFileSync(path.join(OUT,'resultado.json'),json);await b.close();
 console.log(rows.filter(r=>r.estado==='pasa').length+'/'+rows.length);
})();
