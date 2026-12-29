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
// HORIZONTAL=1 (móvil): el teléfono girado; los pasos se guardan aparte en pNN-horizontal.
const HZ=mobile&&!!process.env.HORIZONTAL;
const dev=mobile?pw.devices[(ios?'iPhone 15':'Pixel 7')+(HZ?' landscape':'')]:{viewport:{width:1440,height:900},deviceScaleFactor:1};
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
  // SINBLOQUEO=1 (solo paso 5): recorrido sin bloqueo del puntero, por el camino del joystick de la app; se guarda aparte en pNN-sin-bloqueo.
  const dir=path.join(OUT,`e${ENT}-${DEV}`,'p'+String(n).padStart(2,'0')+(process.env.SINBLOQUEO&&n===5?'-sin-bloqueo':'')+(HZ?'-horizontal':''));fs.mkdirSync(dir,{recursive:true});const rf=path.join(dir,'resultado.json');
  if(!process.env.FORZAR&&fs.existsSync(rf)&&JSON.parse(fs.readFileSync(rf,'utf8')).every(r=>r.estado==='pasa')){console.log('YA   ',n);continue;}
  if(!S[n]){fs.writeFileSync(rf,JSON.stringify([{n,paso:PASOS[n],estado:'no ejecutado',motivo:'paso aún no programado en el guion'}],null,1));console.log('NOEJ ',n);continue;}
  const vdir=path.join(dir,'video-crudo');fs.rmSync(vdir,{recursive:true,force:true});
  const c=await b.newContext({...dev,locale:'es-ES',acceptDownloads:true,...(process.env.SINVIDEO?{}:{recordVideo:{dir:vdir,size:mobile?dev.viewport:{width:1152,height:720}}})});
  const p=await c.newPage();const X={b,c,p,dir,rows:[],E:[],k:0,n};watch(X,p);
  try{await S[n](X);}catch(e){X.rows.push({n,que:'el paso se interrumpió',estado:'falla',error:e.message.split('\n')[0].slice(0,300)});}
  fs.writeFileSync(rf,JSON.stringify(X.rows,null,1));const vp=p.video();await c.close();
  try{const raw=await vp.path();const mp4=path.join(dir,`e${ENT}-${DEV}-${path.basename(dir)}.mp4`); // por carpeta: las variantes (sin bloqueo, horizontal) no se pisan
   const label=`Entrada ${ENT} · ${E_.nombre} · ${DEV} · Paso ${n}: ${PASOS[n]}${process.env.SINBLOQUEO&&n===5?' (sin bloqueo del puntero)':''}${HZ?' (horizontal)':''}`.replace(/[:']/g,m=>'\\'+m);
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
// En el teléfono los controles viven en contenedores plegados: el inspector en el cajón «Inspector» (#tgPanel, aside.right),
// la paleta en «Construir» (#tgLib, aside.lib), la navegación 3D tras su botón (aria-controls) y algunos en <details>.
// Si el control no se ve, se abre su contenedor tocando el botón visible que lo abre, como haría una persona.
async function abrirContenedor(X,base){
 // Los controles del elemento seleccionado no existen hasta abrir sus propiedades: botón «Propiedades» de la barra de selección (#fab).
 if(!await base.count()){const pr=X.p.locator('#fab button',{hasText:/^Propiedades$/}).filter({visible:true}).first();if(await pr.count()){await pr.tap();await X.p.waitForTimeout(900);return '#fab Propiedades';}
  if(!(await X.p.evaluate(()=>document.querySelector('aside.right')?.classList.contains('open')))){await X.p.locator('#tgPanel').tap();await X.p.waitForTimeout(900);return '#tgPanel';}return '';}const que=await base.first().evaluate(e=>{
  // Primero el cajón (inspector o paleta): mientras está cerrado, lo que hay dentro no se ve aunque esté desplegado.
  const caj=e.closest('aside.right,aside.lib');if(caj&&!caj.classList.contains('open'))return caj.matches('aside.right')?'#tgPanel':'#tgLib';
  for(let a=e;a&&a!==document.body;a=a.parentElement){if(a.matches?.('aside.right')&&!a.classList.contains('open'))return '#tgPanel';if(a.matches?.('aside.lib')&&!a.classList.contains('open'))return '#tgLib';
   if(a.id&&!a.checkVisibility()){const b=[...document.querySelectorAll(`[aria-controls="${a.id}"]`)].find(b=>b.checkVisibility());if(b){b.dataset.qaAbrir='1';return '[data-qa-abrir="1"]';}}
   if(a.tagName==='DETAILS'&&!a.open){const s=a.querySelector(':scope>summary');if(s){s.dataset.qaAbrir='1';return '[data-qa-abrir="1"]';}}}return '';}).catch(()=>'');
 // En el móvil, la hoja «Navegación» tapa la barra de herramientas 3D: si no hay nada que abrir, se cierra la hoja, como haría una persona.
 if(!que){const nav=X.p.locator('#nav3dToggle[aria-expanded="true"]').filter({visible:true}).first();if(mobile&&await nav.count()&&!await base.first().evaluate(e=>!!e.closest('#nav3dBody')).catch(()=>true)){await nav.tap();await X.p.waitForTimeout(700);return 'cerrar Navegación';}return '';}
 const o=X.p.locator(que).filter({visible:true}).first();if(await o.count()){await o.scrollIntoViewIfNeeded();await o.tap();await X.p.waitForTimeout(700);}await X.p.evaluate(()=>document.querySelectorAll('[data-qa-abrir]').forEach(e=>delete e.dataset.qaAbrir));return que;}
// En el móvil, un cajón cerrado (inspector o paleta) queda desplazado fuera de la pantalla: Playwright lo cuenta como
// visible, pero una persona no lo ve ni lo puede tocar hasta abrirlo.
const enCajonCerrado=v=>v.evaluate(e=>{const a=e.closest('aside.right,aside.lib');return !!a&&!a.classList.contains('open');}).catch(()=>false);
async function tap(X,l){const base=typeof l==='string'?X.p.locator(l):l;let v=base.filter({visible:true}).first();
 const falta=async()=>!await v.count()||await enCajonCerrado(v);
 if(mobile&&await falta())for(let k=0;k<3&&await falta();k++){const q=await abrirContenedor(X,base);if(process.env.TRAZA)console.log('TRAZA abrir',String(l),'→',q||'(nada)');if(!q)break;v=base.filter({visible:true}).first();}
 if(process.env.TRAZA)console.log('TRAZA tap',String(l),'visibles',await v.count(),'cajón cerrado',await enCajonCerrado(v));
 await v.scrollIntoViewIfNeeded();if(mobile)await v.tap();else await v.click();}
async function abrir(X){await X.p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await X.p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await wait(X,800);}
const toasts=X=>X.p.evaluate(()=>[...document.querySelectorAll('#toast,[role=status],[role=alert]')].map(e=>e.innerText.trim()).filter(Boolean).join(' / '));
async function cargada(X){await X.p.waitForFunction(()=>/Almendro/.test(window.FloorPlanApp?.project?.name||''),null,{timeout:60000});await wait(X,2500);}
async function cargar(X){await abrir(X);await X.p.setInputFiles('#uploadIn',E_.archivo);await cargada(X);}
const nivel=(X,nombre)=>tap(X,X.p.locator(`button[data-level="${nombre==='Planta alta'?'lvl_almendro-alta':'lvl_almendro-baja'}"]`));
// Recuento de las dos plantas leyendo cada planta en el editor.
async function recuento(X){const out={estancias:0,puertas:0,ventanas:0,pasos:0,muebles:0,muros:0,util:[]};
 for(const lv of ['Planta baja','Planta alta']){await nivel(X,lv);await wait(X,900);
  // En el teléfono la superficie útil se lee abriendo el cajón «Inspector», como la vería el usuario, y se vuelve a cerrar.
  const cajon=mobile&&!(await X.p.evaluate(()=>document.querySelector('aside.right')?.classList.contains('open')));if(cajon){await X.p.locator('#tgPanel').tap();await wait(X,900);}
  const r=await X.p.evaluate(()=>{const q=FloorPlanApp.project,k=o=>o.kind;const t=document.querySelector('aside.right')?.innerText||'';const m=t.match(/Superficie útil\s*([\d.,]+)/);
   return {estancias:q.rooms.length,puertas:q.openings.filter(o=>k(o)==='door'||k(o)==='sliding-door').length,ventanas:q.openings.filter(o=>k(o)==='window').length,pasos:q.openings.filter(o=>k(o)==='opening').length,muebles:q.objects.length,muros:q.walls.length,util:m?m[1]:null}});
  if(cajon){await X.p.locator('#tgPanel').tap();await wait(X,500);}
  for(const x of ['estancias','puertas','ventanas','pasos','muebles','muros'])out[x]+=r[x];out.util.push(r.util);}
 await nivel(X,'Planta baja');return out;}
const igual=(a,b)=>['estancias','puertas','ventanas','pasos','muebles','muros'].filter(k=>a[k]!==b[k]).map(k=>`${k} ${a[k]} (esperado ${b[k]})`).concat(a.util.map(u=>String(u).replace(',','.')).join()!==b.util.join()?[`útil ${a.util} (esperado ${b.util})`]:[]);
// El modelo sin la marca de tiempo updatedAt (cambia al deshacer y no es contenido).
async function modelo(X){return X.p.evaluate(()=>JSON.stringify(FloorPlanApp.project,(k,v)=>k==='updatedAt'?undefined:v));}
async function pix(X,sel='#view3d canvas'){return X.p.evaluate(async s=>{const c=document.querySelector(s);if(!c)return {negro:true,h:0};const leer=()=>{const q=document.createElement('canvas');q.width=64;q.height=40;const x=q.getContext('2d');x.drawImage(c,0,0,64,40);const d=x.getImageData(0,0,64,40).data;let h=0,v=new Set();for(let i=0;i<d.length;i+=4){h=(h*31+d[i]+d[i+1]*3+d[i+2]*7)|0;v.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);}return {h,colores:v.size,negro:v.size<4}};
 let r;for(let i=0;i<20;i++){r=await new Promise(f=>requestAnimationFrame(()=>f(leer())));if(!r.negro)break;}return r;},sel);}
async function down(X,fn,ms=90000){const [d]=await Promise.all([X.p.waitForEvent('download',{timeout:ms}),fn()]);const f=path.join(X.dir,d.suggestedFilename());await d.saveAs(f);const n=fs.statSync(f).size;need(n>200,'archivo vacío');return {f,dato:path.basename(f)+' · '+n+' B'};}
// Cierra diálogos abiertos y sale de las vistas a pantalla completa (Evolución 4D, presentaciones) por su botón visible «Volver a RUBIK».
const cerrar=async X=>{await X.p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 for(let k=0;k<3;k++){const v=X.p.locator('button,a').filter({hasText:/^\s*←?\s*Volver a RUBIK\s*$/}).filter({visible:true}).first();if(!await v.count())break;await v.click().catch(()=>{});await X.p.waitForTimeout(800);}};
// Vistas a pantalla completa visibles (capas fijas que cubren más del 60 % de la ventana), para contarlas como «abre».
const pantallas=X=>X.p.evaluate(()=>[...document.body.querySelectorAll('body > *')].filter(e=>{if(!e.checkVisibility()||e.id==='professionalWorkspace'||e.tagName==='DIALOG')return false;const s=getComputedStyle(e),r=e.getBoundingClientRect();return (s.position==='fixed'||s.position==='absolute')&&r.width*r.height>0.6*innerWidth*innerHeight&&+s.zIndex>10;}).map(e=>e.id||e.className.toString().split(' ')[0]).join(','));
// Abre los menús (details) que contienen el botón y lo pulsa; si sigue oculto, abre «Más» dentro de su menú.
async function menuArchivo(X,id){await X.p.evaluate(id=>{let n=document.getElementById(id);while(n){if(n.tagName==='DETAILS'&&!n.open)n.querySelector(':scope>summary')?.click();n=n.parentElement;}},id);await wait(X,300);
 if(!await X.p.locator('#'+id).isVisible()){const more=X.p.locator(`details:has(#${id}) button`,{hasText:/^\s*Más/}).filter({visible:true}).first();if(await more.count()){await more.click();await wait(X,300);}}
 await tap(X,'#'+id);}

const FIC=JSON.parse(fs.readFileSync(path.join(DIR,'datos-ficticios.json'),'utf8'));
// Precio ficticio de una partida sin precio de la plataforma (datos-ficticios.json), por la descripción.
function precioFicticio(d){const P=n=>FIC.presupuesto.precios.find(x=>x.partida===n)?.eur;d=d.toLowerCase();
 if(/pavimento/.test(d))return /parqu|madera|tarima|tabl/.test(d)?P('Suelos de madera y parqué'):/m[aá]rmol|piedra/.test(d)&&!/mosaico de m[aá]rmol/.test(d)?P('Suelos de piedra y mármol'):/mosaico de m[aá]rmol/.test(d)?P('Suelos de piedra y mármol'):P('Suelos cerámicos y terrazo');
 if(/rodapi/.test(d))return P('Rodapié');if(/pintura|revestimiento/.test(d))return P('Pintura y revestimiento de paredes');if(/tabiquer/.test(d))return P('Pintura y revestimiento de paredes');
 if(/corredera/.test(d))return P('Puerta corredera exterior');if(/entrada/.test(d))return P('Puerta de entrada');if(/puerta/.test(d))return P('Puerta interior');if(/ventana/.test(d))return P('Ventana');
 if(/escalera/.test(d))return P('Escalera');if(/cocina/.test(d))return P('Cocina completa con isla');if(/ba[nñ]o/.test(d))return P('Baño completo');return null;}
const eur=s=>Number(String(s).replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.'));
async function area(X,a){await cerrar(X);await tap(X,'#workArea-'+a);await wait(X,1200);}
async function ruta(X,a,r){await area(X,a);await tap(X,X.p.locator(`#professionalWorkspace [data-route="${r}"]`));await wait(X,2000);}
const abierto=X=>X.p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className).join(','));
// Prepara el presupuesto de la planta activa como en el paso 8 (precios ficticios donde falten, IVA 10 %), para los pasos que lo necesitan.
async function presupuestar(X){await ruta(X,'budget','budget-edit');const sin=await X.p.evaluate(()=>FloorPlanBudgetUI.budget.items.filter(i=>i.unitPrice==null).map(i=>[i.id,i.description]));
 for(const [id,d] of sin){const v=precioFicticio(d);const f=X.p.locator(`#budgetDialog tr[data-item="${id}"] [data-field="price"]`);if(v==null||!await f.count())continue;await f.scrollIntoViewIfNeeded();await f.fill(String(v));await f.blur();await wait(X,120);}
 const o=await X.p.evaluate(()=>[...document.getElementById('budgetVat').options].find(o=>/10/.test(o.text))?.value);await X.p.selectOption('#budgetVat',o);await wait(X,800);
 const r=await X.p.evaluate(()=>({sin:FloorPlanBudgetUI.budget.items.filter(i=>i.unitPrice==null).length,iva:FloorPlanBudgetUI.budget.taxRatePercent}));await cerrar(X);return `presupuesto preparado · ${sin.length} precios ficticios · quedan ${r.sin} sin precio · IVA ${r.iva} %`;}
// Configura la marca ficticia Taller Almendro (datos-ficticios.json) desde Mi estudio.
async function marca(X){await ruta(X,'deliver','studio');const e=FIC.estudio;for(const [id,v] of [['brand-name',e.nombre],['brand-person',e.persona],['brand-phone',e.telefono],['brand-email',e.correo],['brand-web',e.web]])await X.p.fill('#'+id,v);
 await X.p.setInputFiles('#brand-logo',path.join(DIR,e.logo));const ev=X.p.locator('#brandEverywhere');if(!await ev.isChecked())await ev.check();await tap(X,'#brandSave');await wait(X,1200);await cerrar(X);}
// Rutas que trabajan un rato antes de mostrar resultado (en SwiftShader, hasta 60 s más).
const LENTAS=['prepare-views','render-flow','render-facade','presentation'];
// Recorre las rutas visibles de un área: abre cada una y apunta qué abre, qué descarga y si hay errores. No genera ni gasta.
async function recorrerRutas(X,a,saltar=[]){await area(X,a);const rs=await X.p.evaluate(()=>{const s=new Set();return [...document.querySelectorAll('#professionalWorkspace [data-route]')].filter(b=>b.checkVisibility()).map(b=>[b.dataset.route,(b.querySelector('strong,b,h3,h4')?.innerText||b.innerText).replace(/\s+/g,' ').trim().slice(0,50)]).filter(([r])=>!s.has(r)&&s.add(r));});
 for(const [r,txt] of rs){if(saltar.includes(r)||/^studio-/.test(r))continue;const dl=[];const on=d=>dl.push(d.suggestedFilename());X.p.on('download',on);const pops=[];const op=q=>pops.push(q);X.c.on('page',op);
  await step(X,`${a} · ${txt} (${r})`,async()=>{await area(X,a);const l=X.p.locator(`#professionalWorkspace [data-route="${r}"]`).filter({visible:true}).first();if(!await l.count())return 'no aplica: la ruta depende del estado y ya no se muestra tras las anteriores';
   const foto=()=>X.p.evaluate(r=>{const b=[...document.querySelectorAll(`#professionalWorkspace [data-route="${r}"]`)].find(e=>e.checkVisibility());const card=b?.closest('article,section,li,.card,[class*=card]');return {area:document.querySelector('[id^="workArea-"][aria-current="page"],[id^="workArea-"][aria-selected="true"],[id^="workArea-"].active')?.id||'',card:(card||b)?.innerText.replace(/\s+/g,' ').trim()||'',titulo:document.querySelector('#professionalWorkspace h1')?.innerText||''};},r);
   const antes=await foto(),panA=await pantallas(X);await tap(X,l);await wait(X,2500);let despues=await foto();const panD=await pantallas(X);const pan=panD&&panD!==panA?'abre la vista '+panD:'';
   if(LENTAS.includes(r))for(let k=0;k<12&&despues.card===antes.card&&!(await abierto(X));k++){await wait(X,5000);despues=await foto();}
   // Pasa solo si abre un diálogo, descarga, abre una ventana o cambia de verdad de vista (el área de trabajo deja de verse). Un aviso que pide hacer algo antes cuenta como falla.
   const o=await abierto(X);const st=await X.p.evaluate(()=>{const ws=document.querySelector('#professionalWorkspace');const t=document.getElementById('toast');return {vista:!ws?.checkVisibility(),tres:document.querySelector('[data-view="3d"]')?.getAttribute('aria-pressed')==='true',aviso:t?.classList.contains('show')?t.textContent.trim():''};});
   const ed=st.vista?'lleva al editor ('+(st.tres?'3D':'2D')+')':(despues.titulo!==antes.titulo||despues.area!==antes.area)?'lleva a «'+despues.titulo+'»':despues.card!==antes.card?'cambia el estado de la tarjeta':'';
   need(!/necesita|no se pudo|no hay|abre .* y vuelve|primero|antes de/i.test(st.aviso),'aviso: «'+st.aviso+'»');
   need(o||dl.length||pops.length||ed||pan,'no abre nada visible'+(st.aviso?' · aviso: «'+st.aviso+'»':''));return [o&&'abre '+o,pan,ed,dl.length&&'descarga '+dl.join(','),pops.length&&pops.length+' ventana(s)',st.aviso&&'aviso: «'+st.aviso+'»'].filter(Boolean).join(' · ');});
  X.p.off('download',on);X.c.off('page',op);for(const q of pops)await q.close().catch(()=>{});await cerrar(X);}
 return rs;}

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
  await t3('Sección (muros seccionados)',()=>tap(X,'[data-cut="1.2"]'));
  await t3('Luz solar (orientación y sol)',async()=>{await tap(X,'#sun');});
  await t3('Noche',()=>tap(X,'#toggles3d [data-t="night"]'));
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
  if(process.env.SINBLOQUEO)await step(X,'Variante sin bloqueo del puntero (camino del joystick de la app)',async()=>{await X.p.evaluate(()=>{Element.prototype.requestPointerLock=undefined;});return 'diagnóstico: el bloqueo del puntero en Chromium sin ventana dispara la memoria; ver HALLAZGOS';});
  await step(X,'Paseo: entrar por la puerta',async()=>{await tap(X,'#nav3dMode-walk');const ws=X.p.locator('#walkStart');if(await ws.isVisible().catch(()=>false))await tap(X,ws);await X.p.waitForFunction(()=>View3D.walking?.(),null,{timeout:30000});await wait(X,2500);const x=await pix(X);need(!x.negro,'negro');return JSON.stringify(await X.p.evaluate(()=>View3D.walkPose()));});
  for(const [lv,salas] of [['Planta baja',['Cocina y comedor','Salón','Baño de invitados','Dormitorio de invitados']],['Planta alta',['Dormitorio principal','Baño principal','Dormitorio sur']]]){
   // Durante el paseo el panel de navegación se pliega: se sube con la pestaña visible «Planta alta» de la barra superior y se comprueba que la planta activa cambia de verdad.
   if(lv==='Planta alta')await step(X,'Subir a la planta alta con la pestaña de la barra',async()=>{await tap(X,X.p.locator('button[data-level="lvl_almendro-alta"]').filter({visible:true}).first());await X.p.waitForFunction(()=>FloorPlanApp.project.id==='prj_almendro-alta',null,{timeout:30000});await wait(X,3000);
    return 'planta activa '+await X.p.evaluate(()=>FloorPlanApp.project.id)+' · paseo '+(await X.p.evaluate(()=>View3D.walking?.())?'sigue activo':'se cerró');});
   for(const s of salas)await step(X,`${lv}: ir a «${s}»`,async()=>{const id=await X.p.evaluate(s=>FloorPlanApp.project.rooms.find(r=>r.name===s)?.id,s);need(id,'no hay estancia '+s+' en '+(await X.p.evaluate(()=>FloorPlanApp.project.name)));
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

 // 7 · Analizar: cada herramienta del área, con comprobaciones de superficies y de «Comprobar el plano».
 async 7(X){
  await step(X,'Cargar la casa',()=>cargar(X));
  await step(X,'Superficies: la útil coincide con casa-almendro.json',async()=>{await ruta(X,'analyze','areas');const t=await X.p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.innerText).join('\n'));const m=t.match(/120[.,]51/);need(m,'no muestra 120,51 m² en la planta baja');return (t.match(/[Úú]til[^\n]{0,60}/)||[''])[0];});
  await recorrerRutas(X,'analyze');
 },
 // 8 · Presupuestar: precios de la plataforma y, donde falten, los ficticios; IVA 10 %; exportar e importar; plan de obra.
 async 8(X){
  await step(X,'Cargar la casa',()=>cargar(X));
  for(const lv of ['Planta baja','Planta alta']){let tot;
   await step(X,`${lv}: abrir el presupuesto`,async()=>{await area(X,'design');await nivel(X,lv);await wait(X,800);await ruta(X,'budget','budget-edit');const B=await X.p.evaluate(()=>FloorPlanBudgetUI.budget);return `${B.items.length} partidas · ${B.items.filter(i=>i.unitPrice==null).length} sin precio · ámbito ${B.subject?.type}:${B.subject?.id}`;});
   await step(X,`${lv}: poner precio ficticio donde la plataforma no tiene`,async()=>{const sin=await X.p.evaluate(()=>FloorPlanBudgetUI.budget.items.filter(i=>i.unitPrice==null).map(i=>[i.id,i.description]));const sinMapa=[];
    for(const [id,d] of sin){const v=precioFicticio(d);if(v==null){sinMapa.push(d);continue;}const f=X.p.locator(`#budgetDialog tr[data-item="${id}"] [data-field="price"]`);if(!await f.count()){sinMapa.push(d+' (sin campo)');continue;}await f.scrollIntoViewIfNeeded();await f.fill(String(v));await f.blur();await wait(X,120);}
    const quedan=await X.p.evaluate(()=>FloorPlanBudgetUI.budget.items.filter(i=>i.unitPrice==null).map(i=>i.description));need(!quedan.length,'quedan sin precio: '+quedan.slice(0,6).join('; '));return sin.length+' precios ficticios'+(sinMapa.length?' · sin equivalente: '+sinMapa.join('; '):'');});
   await step(X,`${lv}: IVA 10 % y total recalculado al céntimo`,async()=>{await X.p.selectOption('#budgetVat',{label:/10/}).catch(async()=>{const o=await X.p.evaluate(()=>[...document.getElementById('budgetVat').options].find(o=>/10/.test(o.text))?.value);await X.p.selectOption('#budgetVat',o);});await wait(X,800);
    const B=await X.p.evaluate(()=>FloorPlanBudgetUI.budget);need(B.taxRatePercent===10,'IVA '+B.taxRatePercent);
    const base=B.items.reduce((a,i)=>a+(i.quantity?.value||0)*(1+(i.wastePercent||0)/100)*(i.unitPrice||0),0); // recálculo propio: cantidad × (1 + merma) × precio
    const r2=x=>Math.round(x*100)/100;const lin=B.items.map(i=>({q:(i.quantity?.value||0)*(1+(i.wastePercent||0)/100),p:i.unitPrice||0,q2:r2((i.quantity?.value||0)*(1+(i.wastePercent||0)/100))}));
    const formas={exacto:base,'redondeo por partida':lin.reduce((a,l)=>a+r2(l.q*l.p),0),'cantidad a 2 decimales':lin.reduce((a,l)=>a+r2(l.q2*l.p),0)};
    // Regla de la plataforma (js/budget-core.js calculateItem): por partida neto, IVA y bruto redondeados al céntimo; el total suma las partidas.
    const brutoPartidas=r2(lin.reduce((a,l)=>{const n=r2(l.q*l.p),iva=r2(n*B.taxRatePercent/100);return a+r2(n+iva);},0));
    const txt=await X.p.locator('#budgetDialog').innerText();const nums=[...new Set(txt.split('\n').filter(l=>/Total/i.test(l)).concat(txt.split('\n').filter((l,i,a)=>/Total/i.test(a[i-1]||''))).flatMap(l=>[...l.matchAll(/([\d.]+,\d{2})[\s\u00a0\u202f]*€/g)].map(m=>eur(m[1]))))];
    const cuadra=Object.entries(formas).filter(([,b])=>nums.some(n=>Math.abs(n-r2(r2(b)*1.1))<0.005||Math.abs(n-r2(b*1.1))<0.005)).map(([k])=>k);
    if(nums.some(n=>Math.abs(n-brutoPartidas)<0.005))cuadra.unshift('regla de la plataforma (IVA por partida)');
    const desc=Object.entries(formas).map(([k,b])=>`${k}: ${r2(b).toFixed(2)} € + IVA = ${r2(b*1.1).toFixed(2)} €`).join(' · ')+` · regla de la plataforma (IVA por partida) ${brutoPartidas.toFixed(2)} € · pantalla ${nums.map(n=>n.toFixed(2)).join(' / ')}`;X.totalUI=nums[0];
    need(cuadra.length,'no cuadra con ningún recálculo: '+desc+` · regla de la plataforma ${brutoPartidas.toFixed(2)} €`);if(!cuadra.some(k=>/plataforma|exacto/.test(k)))X.rows.push({n:X.n,que:`${lv}: diferencia con el cálculo exacto`,estado:'falla',dato:desc+' · cuadra con: '+cuadra.join(', ')});return desc+' · cuadra con: '+cuadra.join(', ');});

   for(const [id,ext] of [['budgetCsv','csv'],['budgetJson','json'],['budgetBc3Export','bc3']])await step(X,`${lv}: descargar ${ext.toUpperCase()}`,async()=>{const f=await down(X,()=>tap(X,'#'+id));const s=fs.readFileSync(f.f,ext==='bc3'?'latin1':'utf8');need(!CJK.test(s),'chino en el archivo');if(ext==='json')X.budgetJson=f.f;if(ext==='csv'&&X.totalUI){const filas=s.replace(/^\ufeff/,'').trim().split(/\r?\n/).map(l=>l.split(';'));const k=filas[0].indexOf('subtotal_gross_eur');need(k>=0,'el CSV no tiene la columna subtotal_gross_eur');
     const suma=Math.round(filas.slice(1).reduce((a,r)=>a+Number((r[k]||'0').replace(',','.')),0)*100)/100;need(Math.abs(suma-X.totalUI)<0.005,`la suma de subtotal_gross_eur del CSV es ${suma} y la pantalla dice ${X.totalUI}`);
     const ruido=filas.slice(1).filter(r=>r.some(c=>/^\d+,\d{9,}$/.test(c))).length;return f.dato+` · suma de partidas con IVA ${suma.toFixed(2)} € = pantalla`+(ruido?` · observación: ${ruido} filas con cantidades de 9+ decimales`:'');}return f.dato;});
   await step(X,`${lv}: importar el JSON descargado y comparar`,async()=>{const a=await X.p.evaluate(()=>JSON.stringify(FloorPlanBudgetUI.budget.items.map(i=>[i.id,i.unitPrice])));const [fc]=await Promise.all([X.p.waitForEvent('filechooser'),tap(X,'#budgetImport')]);await fc.setFiles(X.budgetJson);await wait(X,1500);
    const z=await X.p.evaluate(()=>JSON.stringify(FloorPlanBudgetUI.budget.items.map(i=>[i.id,i.unitPrice])));need(a===z,'el presupuesto importado no coincide');});
   await cerrar(X);}
  // Plan de obra: crear, añadir una tarea con fechas puestas por el usuario (RUBIK no inventa fechas), guardar y exportar en JSON y Microsoft Project.
  await step(X,'Plan de obra: crear, añadir una tarea, guardar y exportar',async()=>{await ruta(X,'budget','construction-plan');await X.p.locator('#planDialog').waitFor();if(await X.p.locator('#planCreate').isVisible().catch(()=>false))await tap(X,'#planCreate');await wait(X,1500);
   await tap(X,'#planAddTask');await wait(X,1000);await X.p.fill('#taskTitle','Solado de la planta baja');await X.p.fill('#taskStart','2027-02-01');await X.p.fill('#taskEnd','2027-02-12');const m=X.p.locator('#taskMilestone');if(await m.isChecked())await m.uncheck();
   const g=X.p.locator('#planDialog button').filter({hasText:/^(Guardar tarea|Añadir|Aceptar|Guardar)$/}).filter({visible:true}).first();need(await g.count(),'no hay botón para guardar la tarea');await tap(X,g);await wait(X,1200);
   const n=await X.p.locator('#planTab-tasks').innerText();need(/\(1\)/.test(n),'la tarea no se añadió: '+n);await tap(X,'#planSave');await wait(X,1200);
   const j=await down(X,()=>tap(X,'#planExport'));const sj=fs.readFileSync(j.f,'utf8');need(sj.includes('Solado de la planta baja')&&sj.includes('2027-02-01'),'el JSON no trae la tarea y su fecha');
   const x=await down(X,()=>tap(X,'#planExportMspdi'));const sx=fs.readFileSync(x.f,'utf8');need(/<Project[\s>]/.test(sx)&&sx.includes('Solado de la planta baja'),'el XML de Project no trae la tarea');need(!CJK.test(sj+sx),'chino en el plan');
   return n.trim()+' · '+j.dato+' · '+x.dato;});
  await recorrerRutas(X,'budget',['budget-edit','construction-plan']);
 },
 // 9 · Entregar: marca ficticia, cada ruta del área y los archivos principales abiertos y comprobados.
 async 9(X){
  await step(X,'Cargar la casa',()=>cargar(X));
  await step(X,'Configurar la marca Taller Almendro',()=>marca(X));
  await step(X,'Preparar el presupuesto de la planta baja (como en el paso 8)',()=>presupuestar(X));
  await step(X,'Dossier económico: imprimir, CSV y BC3 con nombre y marca',async()=>{await ruta(X,'deliver','economic-dossier');const d=X.p.locator('#economicDossierDialog');await d.waitFor();const [w]=await Promise.all([X.p.waitForEvent('popup'),tap(X,'#econPrint')]);await w.waitForLoadState();await wait(X,1500);const t=await w.evaluate(()=>document.body.innerText);await w.close();
   need(/Casa Almendro/.test(t),'sin el nombre de la casa');need(/Taller Almendro/.test(t),'sin la marca Taller Almendro');need(!CJK.test(t),'chino');const c=await down(X,()=>tap(X,'#econCsv')),b=await down(X,()=>tap(X,'#econBc3'));return c.dato+' · '+b.dato;});
  await step(X,'Archivo HTML para el cliente: descargar y abrir sin conexión',async()=>{const f=await down(X,()=>ruta(X,'deliver','client-file'));const q=await X.c.newPage();await q.goto('file://'+f.f);await q.waitForTimeout(5000);const t=await q.evaluate(()=>document.body.innerText);await q.close();
   need(/Casa Almendro/.test(t),'sin el nombre de la casa');need(/Taller Almendro/.test(t),'sin la marca');need(!CJK.test(t),'chino');return f.dato;});
  await step(X,'DXF de la planta: exportar y comprobar nombre y contenido',async()=>{const f=await down(X,()=>ruta(X,'deliver','export-dxf'));need(/\.dxf$/i.test(f.f),'el archivo no termina en .dxf: '+path.basename(f.f));const s=fs.readFileSync(f.f,'utf8');need(/LWPOLYLINE|\nLINE/.test(s),'DXF sin geometría');need(!CJK.test(s),'chino en el DXF');
   const capas=[...new Set([...s.matchAll(/\n\s*8\r?\n([^\r\n]+)/g)].map(m=>m[1].trim()).filter(c=>!/^\d+$/.test(c)))];return f.dato+' · capas: '+capas.slice(0,12).join(', ');});
  await recorrerRutas(X,'deliver',['studio','economic-dossier','client-file','export-dxf','client-link','villa-linde']);
  await step(X,'Enlace para el cliente: hasta el código de publicación (pendiente de permiso)',async()=>{await ruta(X,'deliver','client-link');const t=await X.p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.innerText).join(' '));need(/c[oó]digo/i.test(t),'no pide el código de publicación');return 'se detiene en el código; no se publica';});
  // Va al final porque abre el chalet de ejemplo y sustituye la casa activa.
  await step(X,'Abrir copia del chalet de ejemplo (villa-linde), al final',async()=>{await ruta(X,'deliver','villa-linde');const n=await X.p.evaluate(()=>FloorPlanApp.project.name);need(/Villa Linde/.test(n),'no carga el ejemplo: '+n);return 'carga «'+n+'» y sustituye la casa activa (por diseño: es una copia de ejemplo)';});
 },
 // 10 · Guardar, recargar, cerrar y volver a abrir; JSON de ida y vuelta.
 async 10(X){
  await step(X,'Cargar la casa',()=>cargar(X));let m0;
  // El recuento de referencia se toma aparte: si la confirmación visible falla (H-07 en el móvil), la recarga se sigue comprobando.
  m0=await recuento(X);
  await step(X,'Guardado confirmado (a la vista)',async()=>{await X.p.waitForFunction(()=>/Guardado/.test(document.body.innerText),null,{timeout:20000});return m0;});
  await step(X,'Recargar la página: queda igual',async()=>{await X.p.reload({waitUntil:'domcontentloaded'});await X.p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await wait(X,2500);const v=await X.p.evaluate(()=>FloorPlanApp.project.name);need(/Almendro/.test(v),'abre otro proyecto: '+v);const d=igual(await recuento(X),{...m0,util:m0.util.map(u=>String(u).replace(',','.'))});need(!d.length,d.join('; '));});
  await step(X,'Cerrar la pestaña y volver a abrir',async()=>{const q=await X.c.newPage();watch(X,q);await X.p.close();X.p=q;await abrir(X);if(await q.locator('#welcomeReturn').isVisible().catch(()=>false))await tap(X,'#welcomeReturn');await wait(X,1500);const v=await X.p.evaluate(()=>FloorPlanApp.project.name);need(/Almendro/.test(v),'abre otro proyecto: '+v);const d=igual(await recuento(X),{...m0,util:m0.util.map(u=>String(u).replace(',','.'))});need(!d.length,d.join('; '));});
  await step(X,'JSON: exportar y volver a importar',async()=>{const f=await down(X,async()=>{await tap(X,'#perlaProjectMenu > summary');await wait(X,300);await tap(X,X.p.locator('#perlaProjectMenu button',{hasText:'Descargar proyecto JSON'}));});const j=JSON.parse(fs.readFileSync(f.f,'utf8'));need((j.levels||[]).length===2,'el JSON no lleva las 2 plantas: '+(j.levels||[]).length);
   await X.p.setInputFiles('#uploadIn',f.f);await cargada(X);const d=igual(await recuento(X),ref);need(!d.length,d.join('; '));return f.dato;});
  await step(X,'ZIP del edificio: exportar desde «Plantas…» y volver a subir',async()=>{await area(X,'design');await tap(X,'#paletteLevels');await X.p.locator('#levelsDialog').waitFor();const f=await down(X,()=>tap(X,'#buildingExportZip'));await cerrar(X);
   await X.p.setInputFiles('#uploadIn',f.f);await cargada(X);const d=igual(await recuento(X),ref);need(!d.length,d.join('; '));return f.dato;});
 },
 // 11 · Idioma: ES y EN sin chino visible en las cuatro áreas.
 async 11(X){
  await step(X,'Cargar la casa',()=>cargar(X));
  for(const l of ['en','es'])for(const a of ['design','analyze','budget','deliver'])await step(X,`${l.toUpperCase()} · ${a}`,async()=>{await X.p.evaluate(l=>setLang(l),l);await wait(X,600);await tap(X,'#workArea-'+a);await wait(X,1200);});
 },
};
