// Examen Casa Almendro (EXAMEN.md) · un guion con dos parámetros: entrada y dispositivo.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> node tools/mod-qa/casa-almendro/examen.cjs <entrada> <ordenador|android|iphone> <paso|todos> [WK=<WebKit>]
// Cada paso es una parte corta con su propio vídeo (OUT/e<entrada>-<dispositivo>/p<paso>/). Reanudable: un paso con
// resultado.json y todo en «pasa» no se repite (FORZAR=1 para repetirlo). Cada comprobación se apunta como pasa o falla;
// nada se rebaja para que salga en verde. La selección de elementos se hace por la API del editor (select) y la edición con
// los controles reales del inspector; donde se usa una API para mover la cámara se dice en la línea del resultado.
const pw=require('playwright'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const [,,ENT,DEV,PASO='todos']=process.argv,OUT=process.env.OUT,U=process.env.URL_||'http://127.0.0.1:8123/';
const DIR=path.join(__dirname),PL=path.join(DIR,'planos'),REF=JSON.parse(fs.readFileSync(path.join(DIR,'casa-almendro.json'),'utf8'));
const CJK=/[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const mobile=DEV!=='ordenador',ios=DEV==='iphone';
const dev=mobile?pw.devices[ios?'iPhone 15':'Pixel 7']:{viewport:{width:1440,height:900},deviceScaleFactor:1};
// Entradas: cómo se carga la casa para los pasos 2–11. El paso 1 prueba además el botón y el arrastre.
const ENTRADAS={1:{nombre:'Proyecto JSON',archivo:path.join(DIR,'casa-almendro.json')},2:{nombre:'Proyecto ZIP',archivo:path.join(PL,'casa-almendro.zip')}};
const E_=ENTRADAS[ENT];if(!E_){console.log('entrada no preparada todavía: '+ENT);process.exit(2);}
const ref=(()=>{const L=REF.levels.map(l=>l.project);const k=o=>o.kind;return {estancias:L.reduce((a,q)=>a+q.rooms.length,0),
 puertas:L.reduce((a,q)=>a+q.openings.filter(o=>k(o)==='door'||k(o)==='sliding-door').length,0),ventanas:L.reduce((a,q)=>a+q.openings.filter(o=>k(o)==='window').length,0),
 pasos:L.reduce((a,q)=>a+q.openings.filter(o=>k(o)==='opening').length,0),muebles:L.reduce((a,q)=>a+q.objects.length,0),muros:L.reduce((a,q)=>a+q.walls.length,0),util:['120.51','84.64']};})();

const PASOS={1:'Entrar',2:'Diseñar 2D',3:'Escalera y plantas',4:'3D',5:'Paseo',6:'Verificar, materiales y carpintería',7:'Analizar',8:'Presupuestar',9:'Entregar',10:'Guardar',11:'Idioma'};
(async()=>{
 const b=await (ios?pw.webkit.launch({executablePath:process.env.WK}):pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-device-for-media-stream']}));
 const lista=PASO==='todos'?Object.keys(PASOS).map(Number):String(PASO).split(',').map(Number);
 for(const n of lista){
  const dir=path.join(OUT,`e${ENT}-${DEV}`,'p'+String(n).padStart(2,'0'));fs.mkdirSync(dir,{recursive:true});const rf=path.join(dir,'resultado.json');
  if(!process.env.FORZAR&&fs.existsSync(rf)&&JSON.parse(fs.readFileSync(rf,'utf8')).every(r=>r.estado==='pasa')){console.log('YA   ',n);continue;}
  if(!S[n]){fs.writeFileSync(rf,JSON.stringify([{n,paso:PASOS[n],estado:'no ejecutado',motivo:'paso aún no programado en el guion'}],null,1));console.log('NOEJ ',n);continue;}
  const vdir=path.join(dir,'video-crudo');fs.rmSync(vdir,{recursive:true,force:true});
  const c=await b.newContext({...dev,locale:'es-ES',acceptDownloads:true,...(process.env.SINVIDEO?{}:{recordVideo:{dir:vdir,size:mobile?dev.viewport:{width:1152,height:720}}})});
  const p=await c.newPage();const X={b,c,p,dir,rows:[],E:[],k:0,n};watch(X,p);
  try{await S[n](X);}catch(e){X.rows.push({n,que:'el paso se interrumpió',estado:'falla',error:e.message.split('\n')[0].slice(0,300)});}
  fs.writeFileSync(rf,JSON.stringify(X.rows,null,1));const vp=p.video();await c.close();
  try{const raw=await vp.path();const mp4=path.join(dir,`e${ENT}-${DEV}-p${String(n).padStart(2,'0')}.mp4`);
   const label=`Entrada ${ENT} · ${E_.nombre} · ${DEV} · Paso ${n}: ${PASOS[n]}`.replace(/[:']/g,m=>'\\'+m);
   execFileSync('ffmpeg',['-y','-loglevel','error','-i',raw,'-vf',`scale=-2:720,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='${label}':x=16:y=h-38:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8`,'-c:v','libx264','-preset','veryfast','-crf','30','-pix_fmt','yuv420p','-an',mp4]);
   fs.rmSync(vdir,{recursive:true,force:true});}catch(e){console.log('VIDEO',n,e.message.slice(0,200));}
 }
 await b.close();
})().catch(e=>{console.log('ROTO',e.message.slice(0,300));process.exit(1)});

function watch(X,q){q.on('pageerror',e=>X.E.push('página: '+e.message.slice(0,200)));q.on('console',m=>m.type()==='error'&&!/ERR_FAILED|Blocked by|favicon/.test(m.text())&&X.E.push('consola: '+m.text().slice(0,200)));
 q.on('dialog',d=>{X.E.push('aviso del navegador: '+d.message().slice(0,120));d.dismiss().catch(()=>{});});}
// Una comprobación: ejecuta, mira desbordes, chino visible y errores, captura y apunta pasa o falla.
async function step(X,que,fn){X.E=[];const t=Date.now();const r={n:X.n,que,estado:'pasa'};
 try{const d=await fn();if(d!==undefined)r.dato=d;}catch(e){r.estado='falla';r.error=e.message.split('\n')[0].slice(0,300);}
 const g=await X.p.evaluate(()=>({ancho:document.documentElement.scrollWidth-innerWidth,txt:document.body.innerText})).catch(()=>null);
 if(g&&g.ancho>1){r.estado='falla';r.desborda=g.ancho;}if(g&&CJK.test(g.txt)){r.estado='falla';r.chino=(g.txt.match(CJK)||[])[0];}
 if(X.E.length){r.errores=[...new Set(X.E)].slice(0,5);if(r.errores.some(e=>e.startsWith('página')))r.estado='falla';}
 r.s=Math.round((Date.now()-t)/1000);const f=String(++X.k).padStart(2,'0')+'.png';await X.p.screenshot({path:path.join(X.dir,f)}).catch(()=>{});r.captura=f;
 X.rows.push(r);console.log(r.estado==='pasa'?'PASA ':'FALLA',`e${ENT} ${DEV} p${X.n}`,JSON.stringify(r).slice(0,600));return r;}
const need=(x,m)=>{if(!x)throw Error(m);};
const wait=(X,ms)=>X.p.waitForTimeout(ms);
async function tap(X,l){l=(typeof l==='string'?X.p.locator(l):l).filter({visible:true}).first();await l.scrollIntoViewIfNeeded();if(mobile)await l.tap();else await l.click();}
async function abrir(X){await X.p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await X.p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await wait(X,800);}
const toasts=X=>X.p.evaluate(()=>[...document.querySelectorAll('#toast,[role=status],[role=alert]')].map(e=>e.innerText.trim()).filter(Boolean).join(' / '));
async function cargada(X){await X.p.waitForFunction(()=>/Almendro/.test(window.FloorPlanApp?.project?.name||''),null,{timeout:60000});await wait(X,2500);}
async function cargar(X){await abrir(X);await X.p.setInputFiles('#uploadIn',E_.archivo);await cargada(X);}
const nivel=(X,nombre)=>tap(X,X.p.locator('button',{hasText:new RegExp('^'+nombre+'$')}));
// Recuento de las dos plantas leyendo cada planta en el editor.
async function recuento(X){const out={estancias:0,puertas:0,ventanas:0,pasos:0,muebles:0,muros:0,util:[]};
 for(const lv of ['Planta baja','Planta alta']){await nivel(X,lv);await wait(X,900);
  const r=await X.p.evaluate(()=>{const q=FloorPlanApp.project,k=o=>o.kind;const t=document.querySelector('aside.right')?.innerText||'';const m=t.match(/Superficie útil\s*([\d.,]+)/);
   return {estancias:q.rooms.length,puertas:q.openings.filter(o=>k(o)==='door'||k(o)==='sliding-door').length,ventanas:q.openings.filter(o=>k(o)==='window').length,pasos:q.openings.filter(o=>k(o)==='opening').length,muebles:q.objects.length,muros:q.walls.length,util:m?m[1]:null}});
  for(const x of ['estancias','puertas','ventanas','pasos','muebles','muros'])out[x]+=r[x];out.util.push(r.util);}
 await nivel(X,'Planta baja');return out;}
const igual=(a,b)=>['estancias','puertas','ventanas','pasos','muebles','muros'].filter(k=>a[k]!==b[k]).map(k=>`${k} ${a[k]} (esperado ${b[k]})`).concat(a.util.map(u=>String(u).replace(',','.')).join()!==b.util.join()?[`útil ${a.util} (esperado ${b.util})`]:[]);
// El modelo sin la marca de tiempo updatedAt (cambia al deshacer y no es contenido).
async function modelo(X){return X.p.evaluate(()=>JSON.stringify(FloorPlanApp.project,(k,v)=>k==='updatedAt'?undefined:v));}
async function pix(X,sel='#view3d canvas'){return X.p.evaluate(async s=>{const c=document.querySelector(s);if(!c)return {negro:true,h:0};const leer=()=>{const q=document.createElement('canvas');q.width=64;q.height=40;const x=q.getContext('2d');x.drawImage(c,0,0,64,40);const d=x.getImageData(0,0,64,40).data;let h=0,v=new Set();for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7)|0;v.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);}return {h,colores:v.size,negro:v.size<4}};
 let r;for(let i=0;i<20;i++){r=await new Promise(f=>requestAnimationFrame(()=>f(leer())));if(!r.negro)break;}return r;},sel);}
async function down(X,fn,ms=90000){const [d]=await Promise.all([X.p.waitForEvent('download',{timeout:ms}),fn()]);const f=path.join(X.dir,d.suggestedFilename());await d.saveAs(f);const n=fs.statSync(f).size;need(n>200,'archivo vacío');return {f,dato:path.basename(f)+' · '+n+' B'};}
const cerrar=X=>X.p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
// Abre los menús (details) que contienen el botón y lo pulsa; si sigue oculto, abre «Más» dentro de su menú.
async function menuArchivo(X,id){await X.p.evaluate(id=>{let n=document.getElementById(id);while(n){if(n.tagName==='DETAILS'&&!n.open)n.querySelector(':scope>summary')?.click();n=n.parentElement;}},id);await wait(X,300);
 if(!await X.p.locator('#'+id).isVisible()){const more=X.p.locator(`details:has(#${id}) button`,{hasText:/^\s*Más/}).filter({visible:true}).first();if(await more.count()){await more.click();await wait(X,300);}}
 await tap(X,'#'+id);}

const S={
 // 1 · Entrar: por el botón (selector de archivo) y, en ordenador, arrastrando el archivo a la ventana.
 async 1(X){
  await step(X,'Abrir el editor',()=>abrir(X));
  await step(X,'Subir por el botón «Subir un plano»',async()=>{const [fc]=await Promise.all([X.p.waitForEvent('filechooser'),tap(X,'#welcomeUpload')]);await fc.setFiles(E_.archivo);await cargada(X);const t=await toasts(X);need(/importad|abiert|cargad/i.test(t),'sin aviso de resultado: '+t.slice(0,200));return t.match(/[^/]*(importad|abiert|cargad)[^/]*/i)?.[0].trim();});
  await step(X,'Comparar con casa-almendro.json',async()=>{const r=await recuento(X),d=igual(r,ref);need(!d.length,d.join('; '));return r;});
  if(!mobile){const ctx=await X.b.newContext({...dev,locale:'es-ES'});const q=await ctx.newPage();watch(X,q);const p0=X.p;X.p=q;
   await step(X,'Arrastrar el archivo a la ventana (pestaña nueva)',async()=>{await abrir(X);const bytes=fs.readFileSync(E_.archivo).toString('base64'),name=path.basename(E_.archivo);
    await q.evaluate(({bytes,name})=>{const u=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),f=new File([u],name,{type:name.endsWith('.json')?'application/json':''}),dt=new DataTransfer();dt.items.add(f);
     for(const t of ['dragenter','dragover','drop'])window.dispatchEvent(new DragEvent(t,{dataTransfer:dt,bubbles:true,cancelable:true}));},{bytes,name});
    await cargada(X);const r=await recuento(X),d=igual(r,ref);need(!d.length,d.join('; '));return (await toasts(X)).slice(0,160);});
   X.p=p0;await ctx.close();}
 },
 // 2 · Diseñar 2D: cambios con los controles del inspector y deshacer/rehacer todo.
 async 2(X){
  await step(X,'Cargar la casa',()=>cargar(X));const m0=await modelo(X);
  await step(X,'Ver las dos plantas, cotas, estancias y muebles',async()=>{const r=[];for(const lv of ['Planta alta','Planta baja']){await nivel(X,lv);await wait(X,800);r.push(await X.p.evaluate(()=>({nivel:FloorPlanApp.project.name,cotas:document.querySelectorAll('#gDims *, [data-layer=dims] *').length,estancias:document.querySelectorAll('#gRooms > *').length})));}return r;});
  let pasos=0;const hecho=()=>pasos++;
  await step(X,'Mover un tabique 100 mm con «Desplazar muro» (Ver efecto → Aplicar)',async()=>{let id=null;for(const w of await X.p.evaluate(()=>FloorPlanApp.project.walls.map(w=>w.id))){await X.p.evaluate(id=>select({kind:'wall',id}),w);await wait(X,150);
    const s=await X.p.evaluate(()=>[...document.querySelectorAll('#wallMove [data-wm-side]')].filter(b=>/«/.test(b.textContent)).length);if(s===2){id=w;break;}}need(id,'ningún muro entre dos estancias');
   const sm=X.p.locator('#wallMove');if(!await sm.evaluate(d=>d.open))await tap(X,'#wallMove summary');const a=await modelo(X);await tap(X,'#wallMovePreview');await wait(X,600);await tap(X,'#wallMoveApply');await wait(X,900);need(await modelo(X)!==a,'el muro no se movió');hecho();return id;});
  await step(X,'Cambiar una puerta (ancho 900 y apertura al otro lado)',async()=>{const id=await X.p.evaluate(()=>FloorPlanApp.project.openings.find(o=>o.kind==='door'&&!o.isEntrance).id);await X.p.evaluate(id=>select({kind:'opening',id}),id);await wait(X,500);
   const w=X.p.locator('#opening-widthMm');if(!await w.isVisible())await tap(X,X.p.locator('aside.right summary',{hasText:'Posición y medidas'}));await w.fill('900');
   const s=X.p.locator('aside.right input[name=side]:not(:checked)').first();if(await s.count())await s.check({force:true});await tap(X,'#openingApply');await wait(X,800);
   const o=await X.p.evaluate(id=>FloorPlanApp.project.openings.find(o=>o.id===id),id);need(o.widthMm===900,'ancho '+o.widthMm);hecho();return {ancho:o.widthMm,swing:o.swing};});
  await step(X,'Cambiar una ventana (alto 1200)',async()=>{const id=await X.p.evaluate(()=>FloorPlanApp.project.openings.find(o=>o.kind==='window').id);await X.p.evaluate(id=>select({kind:'opening',id}),id);await wait(X,500);
   const h=X.p.locator('#opening-heightMm');if(!await h.isVisible())await tap(X,X.p.locator('aside.right summary',{hasText:'Posición y medidas'}));await h.fill('1200');await tap(X,'#openingApply');await wait(X,800);
   const o=await X.p.evaluate(id=>FloorPlanApp.project.openings.find(o=>o.id===id),id);need(o.heightMm===1200,'alto '+o.heightMm);hecho();});
  let nuevo;
  await step(X,'Añadir un mueble desde Amueblar (salón)',async()=>{await X.p.evaluate(()=>select({kind:'room',id:FloorPlanApp.project.rooms.find(r=>/Salón/.test(r.name)).id}));await tap(X,'#paletteTabFurnish');await wait(X,500);
   const a=await X.p.evaluate(()=>FloorPlanApp.project.objects.map(o=>o.id));await tap(X,X.p.locator('#paletteFurnish [data-key="1:3"]'));await wait(X,1200);
   nuevo=await X.p.evaluate(a=>FloorPlanApp.project.objects.find(o=>!a.includes(o.id))?.id,a);need(nuevo,'no se añadió ningún mueble');hecho();return nuevo;});
  await step(X,'Girar el mueble 90°',async()=>{need(nuevo,'sin mueble nuevo');await X.p.evaluate(id=>select({kind:'furn',id}),nuevo);await wait(X,400);const a=await X.p.evaluate(id=>FloorPlanApp.project.objects.find(o=>o.id===id).rotationDeg,nuevo);
   await tap(X,'#aRot');await wait(X,500);const z=await X.p.evaluate(id=>FloorPlanApp.project.objects.find(o=>o.id===id).rotationDeg,nuevo);need(z!==a,'no gira');hecho();return a+'→'+z;});
  await step(X,'Quitar un mueble existente',async()=>{const id=await X.p.evaluate(()=>FloorPlanApp.project.objects[2].id);await X.p.evaluate(id=>select({kind:'furn',id}),id);await wait(X,400);await tap(X,'#aDel');await wait(X,600);
   need(!await X.p.evaluate(id=>FloorPlanApp.project.objects.some(o=>o.id===id),id),'sigue');hecho();});
  await step(X,'Cambiar el suelo de la cocina',async()=>{await X.p.evaluate(()=>select({kind:'room',id:FloorPlanApp.project.rooms.find(r=>/Cocina/.test(r.name)).id}));await wait(X,500);await tap(X,'#surfaceFloor');
   const a=await modelo(X);await tap(X,X.p.locator('#surfaceDialog [data-surface="surface-marble-tiles"]'));await tap(X,'#surfaceApply');await wait(X,900);await cerrar(X);need(await modelo(X)!==a,'el suelo no cambió');hecho();});
  await step(X,'Cambiar el acabado de una pared',async()=>{await tap(X,'#surfaceWall');const a=await modelo(X);await tap(X,X.p.locator('#surfaceDialog [data-surface="surface-marble-01"]'));await tap(X,'#surfaceApply');await wait(X,900);await cerrar(X);need(await modelo(X)!==a,'la pared no cambió');hecho();});
  await step(X,`Deshacer todo (${pasos} cambios)`,async()=>{for(let i=0;i<pasos+6&&await modelo(X)!==m0;i++){if(await X.p.locator('#undo').isDisabled())break;await tap(X,'#undo');await wait(X,400);}const z=await modelo(X);if(z!==m0){const A=JSON.parse(m0),B=JSON.parse(z);const dif=[];for(const k of new Set([...Object.keys(A),...Object.keys(B)]))if(JSON.stringify(A[k])!==JSON.stringify(B[k])){if(Array.isArray(A[k])){const ia=new Map((A[k]||[]).map(o=>[o.id,JSON.stringify(o)]));const ib=(B[k]||[]).filter(o=>ia.get(o.id)!==JSON.stringify(o));dif.push(k+': '+ib.map(o=>o.id+(ia.has(o.id)?' cambiado':' nuevo')).slice(0,4).join(', ')+((A[k]||[]).length!==(B[k]||[]).length?` (${(A[k]||[]).length}→${(B[k]||[]).length})`:''));}else dif.push(k);}
    throw Error('no vuelve al original: '+dif.join(' · ')+(await X.p.locator('#undo').isDisabled()?' · deshacer ya desactivado':''));}});
  await step(X,'Rehacer todo',async()=>{let k=0;for(;k<pasos+6;k++){const a=await modelo(X);if(await X.p.locator('#redo').isDisabled())break;await tap(X,'#redo');await wait(X,400);if(await modelo(X)===a)break;}need(await modelo(X)!==m0,'no rehace');return k+' rehechos';});
 },
 // 3 · Cambiar de planta; escalera y hueco visibles en 2D y 3D.
 async 3(X){
  await step(X,'Cargar la casa',()=>cargar(X));
  for(const lv of ['Planta baja','Planta alta'])await step(X,`${lv}: escalera visible en 2D`,async()=>{await nivel(X,lv);await wait(X,900);const t=await X.p.evaluate(()=>document.querySelector('#plan,svg#svg,main svg')?.textContent||'');need(/Sube|Baja|Escalera|escal/i.test(t),'no se ve la escalera');return (t.match(/Sube|Baja|Escalera[^\n]{0,20}/i)||[''])[0];});
  await step(X,'3D: ver todas las plantas, escalera y hueco',async()=>{await tap(X,'[data-view="3d"]');await X.p.waitForFunction(()=>window.View3D&&document.querySelector('#view3d canvas'),null,{timeout:60000});await wait(X,5000);await tap(X,'#nav3dLevelAll');await wait(X,3000);
   const x=await pix(X);need(!x.negro,'negro');return X.p.evaluate(()=>JSON.stringify(View3D.levelInspect?.()||{}).slice(0,300));});
 },
 // 4 · 3D: exterior, interior, todas, sección, sol, noche, maqueta blanca, mobiliario, techos.
 async 4(X){
  await step(X,'Cargar la casa y entrar en 3D',async()=>{await cargar(X);await tap(X,'[data-view="3d"]');await X.p.waitForFunction(()=>window.View3D&&document.querySelector('#view3d canvas'),null,{timeout:60000});await wait(X,6000);const x=await pix(X);need(!x.negro,'negro');});
  const t3=(nombre,fn)=>step(X,'3D: '+nombre,async()=>{const a=await pix(X);await fn();await wait(X,3500);const z=await pix(X);need(!z.negro,'pantalla negra');need(z.h!==a.h,'la imagen no cambió');return z.colores+' colores';});
  await t3('Exterior',()=>tap(X,'#nav3dMode-exterior'));
  await t3('Interior',()=>tap(X,'#nav3dMode-interior'));
  await t3('Ver todas',()=>tap(X,'#nav3dLevelAll'));
  await t3('Sección (muros seccionados)',()=>tap(X,X.p.getByRole('button',{name:'Muros seccionados'})));
  await t3('Luz solar (orientación y sol)',async()=>{await tap(X,'#sun');});
  await t3('Noche',()=>tap(X,X.p.getByRole('button',{name:'Noche',exact:true})));
  await t3('Maqueta blanca',()=>tap(X,'#nav3dWhite'));
  await t3('Volver a acabados',()=>tap(X,'#nav3dFinishes'));
  await t3('Mobiliario (ocultar)',()=>tap(X,'#nav3dFurniture'));
  await t3('Mobiliario (mostrar)',()=>tap(X,'#nav3dFurniture'));
  // Techos: la escena 3D no tiene un control propio; los elementos de techo se prueban una vez en §6 (lámpara, riel y aire).
  X.rows.push({n:X.n,que:'3D: techos',estado:'no ejecutado',motivo:'la escena 3D no ofrece un control de techos; los elementos de techo se editan en el inspector de la estancia y se prueban una vez en §6'});
 },
 // 5 · Paseo: entrar por la puerta, recorrer estancias de las dos plantas y salir. La cámara se lleva con View3D.walkToRoom.
 async 5(X){
  await step(X,'Cargar la casa y entrar en 3D',async()=>{await cargar(X);await tap(X,'[data-view="3d"]');await X.p.waitForFunction(()=>window.View3D&&document.querySelector('#view3d canvas'),null,{timeout:60000});await wait(X,5000);});
  await step(X,'Paseo: entrar por la puerta',async()=>{await tap(X,'#nav3dMode-walk');const ws=X.p.locator('#walkStart');if(await ws.isVisible().catch(()=>false))await tap(X,ws);await X.p.waitForFunction(()=>View3D.walking?.(),null,{timeout:30000});await wait(X,2500);const x=await pix(X);need(!x.negro,'negro');return JSON.stringify(await X.p.evaluate(()=>View3D.walkPose()));});
  for(const [lv,salas] of [['Planta baja',['Cocina','Salón','Baño','Dormitorio']],['Planta alta',['Dormitorio','Baño','Dormitorio sur']]]){
   if(lv==='Planta alta')await step(X,'Subir a la planta alta',async()=>{await X.p.evaluate(()=>{});await tap(X,'#nav3dLevel-lvl_almendro-alta');await wait(X,3000);});
   for(const s of salas)await step(X,`${lv}: ir a «${s}»`,async()=>{const id=await X.p.evaluate(s=>FloorPlanApp.project.rooms.find(r=>r.name.includes(s))?.id,s);need(id,'no hay estancia '+s+' en '+(await X.p.evaluate(()=>FloorPlanApp.project.name)));
    const a=await X.p.evaluate(()=>View3D.walkPose());await X.p.evaluate(id=>View3D.walkToRoom(id),id);await wait(X,3000);const z=await X.p.evaluate(()=>View3D.walkPose());need(Math.hypot(z.x-a.x,z.y-a.y)>200||s===salas[0],'no se mueve');const x=await pix(X);need(!x.negro,'negro');return Math.round(z.x)+','+Math.round(z.y);});}
  await step(X,'Salir del paseo',async()=>{await tap(X,'#walkExit');await X.p.waitForFunction(()=>!View3D.walking?.(),null,{timeout:15000});});
 },
 // 6 · Verificar proyecto, lista de materiales y cuadro de carpintería (marcas fijadas y vistas en la lámina).
 async 6(X){
  await step(X,'Cargar la casa',()=>cargar(X));
  for(const lv of ['Planta baja','Planta alta'])await step(X,`${lv}: Verificar proyecto`,async()=>{await nivel(X,lv);await wait(X,800);await menuArchivo(X,'verifyBtn');const d=X.p.locator('#verifyDialog');await d.waitFor();await wait(X,1500);const t=await d.innerText();await cerrar(X);
   const malo=[];if(lv==='Planta alta'&&/Sin puerta de entrada/i.test(t))malo.push('dice «Sin puerta de entrada» (§11.2)');const bl=t.split(/\n+/),ix=bl.findIndex(l=>/^Contorno de estancia lejos de los muros/.test(l));const lejos=ix<0?'':(bl.slice(ix+1,ix+4).find(l=>!/hallazgos? en/.test(l))||'');
   const otras=lejos.split('·').map(s=>s.trim()).filter(s=>s&&!/Porche|Patio/.test(s));if(otras.length)malo.push('contorno lejos de los muros en '+otras.join(', ')+' (§11.3)');need(!malo.length,malo.join('; '));return t.split('\n').slice(0,2).join(' · ').slice(0,200)+(lejos?' · contorno lejos: '+lejos.slice(0,80):'');});
  await step(X,'Lista de materiales: abrir y CSV',async()=>{await nivel(X,'Planta baja');await menuArchivo(X,'materialListBtn');const d=X.p.locator('#materialListDialog');await d.waitFor();await wait(X,800);const n=await d.locator('[data-room]').count();
   const f=await down(X,()=>tap(X,'#materialListCsv'));const csv=fs.readFileSync(f.f,'utf8');need(!CJK.test(csv),'chino en el CSV');await cerrar(X);return n+' estancias · '+f.dato;});
  let marcas=0;
  await step(X,'Cuadro de carpintería: fijar marcas',async()=>{await menuArchivo(X,'carpentryBtn');await wait(X,1200);const d=X.p.locator('dialog[open]').first();const id=await d.getAttribute('id');
   const fix=d.locator('#carpentryFix, #carpentrySave').first();need(await fix.count(),'sin botón de fijar en '+id);await tap(X,fix);await wait(X,1200);const t=await d.innerText();
   marcas=await X.p.evaluate(()=>FloorPlanApp.project.openings.filter(o=>o.mark).length);need(marcas>0,'ninguna marca guardada en el proyecto');const csvb=d.locator('#carpentryCsv');let csv='';if(await csvb.count())csv=(await down(X,()=>tap(X,csvb))).dato;await cerrar(X);return id+' · '+marcas+' marcas · '+csv+' · '+t.split('\n').find(l=>/fijad|guardad/i.test(l))||'';});
  await step(X,'Lámina: las marcas se ven',async()=>{await menuArchivo(X,'openSheet');await wait(X,2500);const f=await down(X,()=>tap(X,X.p.locator('#sheetDialog button',{hasText:'Descargar SVG'})));const svg=fs.readFileSync(f.f,'utf8');const g=(svg.match(/<g[^>]*data-carpentry-marks[^>]*>([\s\S]*?)<\/g>/)||['',''])[1];const r={nota:(svg.match(/Carpintería: \d+ marcas[^<]*/)||[''])[0],etiquetas:(g.match(/<text/g)||[]).length,svg:f.dato};need(r.etiquetas>0,'la lámina no dibuja marcas');need(r.etiquetas===marcas,`la lámina dibuja ${r.etiquetas} marcas y el proyecto tiene ${marcas}`);await cerrar(X);return r.nota+' · '+r.etiquetas+' etiquetas en el dibujo';});
 },
 // 10 · Guardar, recargar, cerrar y volver a abrir; JSON de ida y vuelta.
 async 10(X){
  await step(X,'Cargar la casa',()=>cargar(X));let m0;
  await step(X,'Guardado confirmado',async()=>{await X.p.waitForFunction(()=>/Guardado/.test(document.body.innerText),null,{timeout:20000});m0=await recuento(X);return m0;});
  await step(X,'Recargar la página: queda igual',async()=>{await X.p.reload({waitUntil:'domcontentloaded'});await X.p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await wait(X,2500);const v=await X.p.evaluate(()=>FloorPlanApp.project.name);need(/Almendro/.test(v),'abre otro proyecto: '+v);const d=igual(await recuento(X),{...m0,util:m0.util.map(u=>String(u).replace(',','.'))});need(!d.length,d.join('; '));});
  await step(X,'Cerrar la pestaña y volver a abrir',async()=>{const q=await X.c.newPage();watch(X,q);await X.p.close();X.p=q;await abrir(X);if(await q.locator('#welcomeReturn').isVisible().catch(()=>false))await tap(X,'#welcomeReturn');await wait(X,1500);const v=await X.p.evaluate(()=>FloorPlanApp.project.name);need(/Almendro/.test(v),'abre otro proyecto: '+v);const d=igual(await recuento(X),{...m0,util:m0.util.map(u=>String(u).replace(',','.'))});need(!d.length,d.join('; '));});
  await step(X,'JSON: exportar y volver a importar',async()=>{const f=await down(X,async()=>{await tap(X,'#perlaProjectMenu > summary');await wait(X,300);await tap(X,X.p.locator('#perlaProjectMenu button',{hasText:'Descargar proyecto JSON'}));});const j=JSON.parse(fs.readFileSync(f.f,'utf8'));need((j.levels||[]).length===2,'el JSON no lleva las 2 plantas: '+(j.levels||[]).length);
   await X.p.setInputFiles('#uploadIn',f.f);await cargada(X);const d=igual(await recuento(X),ref);need(!d.length,d.join('; '));return f.dato;});
 },
 // 11 · Idioma: ES y EN sin chino visible en las cuatro áreas.
 async 11(X){
  await step(X,'Cargar la casa',()=>cargar(X));
  for(const l of ['en','es'])for(const a of ['design','analyze','budget','deliver'])await step(X,`${l.toUpperCase()} · ${a}`,async()=>{await X.p.evaluate(l=>setLang(l),l);await wait(X,600);await tap(X,'#workArea-'+a);await wait(X,1200);});
 },
};
