// Examen Casa Almendro · §6, pruebas de una sola vez: sin conexión, dos pestañas abiertas y el botón atrás del móvil.
// Como lo haría una persona: quitar un mueble del plano (un cambio visible y deshacible) y mirar qué ve y qué se guarda.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> NODE_PATH=<playwright> node tools/mod-qa/casa-almendro/una-vez.cjs [conexion|pestanas|atras|todas]
// Escribe OUT/una-vez/<parte>.json y capturas. Sale con código 1 si algo falla.
'use strict';
const pw=require('playwright'),fs=require('fs'),path=require('path');
const DIR=__dirname,U=process.env.URL_||'http://127.0.0.1:8123/',OUT=path.join(process.env.OUT||'.','una-vez');fs.mkdirSync(OUT,{recursive:true});
const QUE=process.argv[2]||'todas',CJK=/[\u3400-\u9fff\uf900-\ufaff]/,ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const rows=[];let n=0,parte='';
const fila=(que,estado,dato)=>{rows.push({parte,n:++n,que,estado,dato});console.log(estado.toUpperCase().padEnd(6)+' '+parte+' · '+que+(dato!==undefined?' · '+JSON.stringify(dato).slice(0,220):''));};
const ok=(que,c,dato)=>fila(que,c?'pasa':'falla',dato);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function abrir(p,{cargar=true}={}){
 await p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
 if(cargar){await p.setInputFiles('#uploadIn',path.join(DIR,'casa-almendro.json'));await p.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2,null,{timeout:30000});}
 await p.waitForTimeout(1200);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
}
const muebles=p=>p.evaluate(()=>FloorPlanApp.project.objects.length);
const estado=p=>p.evaluate(()=>({nombre:FloorPlanApp.project.name,muebles:FloorPlanApp.project.objects.length,guardado:document.querySelector('#perlaSaved')?.innerText?.trim()||null}));
// Quitar un mueble como una persona: pulsarlo en el plano y pulsar «Eliminar».
async function quitarMueble(p,id){
 await p.evaluate(()=>setView('2d'));await p.waitForTimeout(500);
 const m=p.locator(`#gFurn [data-fid="${id}"]`).first();await m.scrollIntoViewIfNeeded().catch(()=>{});await m.click({force:true});await p.waitForTimeout(400);
 const del=p.locator('[data-a="del"]:visible, #aDel:visible').first();await del.click();await p.waitForTimeout(600);
}
const primerMueble=p=>p.evaluate(()=>{const o=FloorPlanApp.project.objects.find(o=>document.querySelector(`#gFurn [data-fid="${o.id}"]`));return o?.id;});

async function conexion(b){
 parte='Sin conexión';const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES'}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await abrir(p);const n0=await muebles(p),id=await primerMueble(p);
 await c.setOffline(true);await wait(500);
 await quitarMueble(p,id);const n1=await muebles(p);ok('Sin conexión, el editor abierto sigue funcionando (quitar un mueble)',n1===n0-1,{antes:n0,despues:n1});
 await p.keyboard.press('Control+z');await wait(500);ok('Deshacer sin conexión',await muebles(p)===n0);
 await p.keyboard.press('Control+Shift+z');await wait(500);
 await p.waitForTimeout(1500);const e1=await estado(p);ok('Sin conexión, el cambio se guarda en el navegador',/Guardado/.test(e1.guardado||''),e1);
 await p.screenshot({path:path.join(OUT,'conexion-01-trabajando.png')});
 // Una función que necesita la red: la búsqueda de dirección del emplazamiento. Se anota lo que ve el usuario.
 const vis=await p.evaluate(()=>document.body.innerText);ok('Sin chino a la vista sin conexión',!CJK.test(vis));
 // Recargar sin conexión: no hay service worker, así que el navegador no puede volver a cargar la app.
 let recarga='carga';try{await p.reload({waitUntil:'domcontentloaded',timeout:20000});await p.waitForSelector('html[data-editor-ready=true]',{timeout:15000});}catch(e){recarga=e.message.split('\n')[0];}
 fila('Recargar la página sin conexión',recarga==='carga'?'pasa':'observación',{resultado:recarga,serviceWorker:await p.evaluate(()=>!!navigator.serviceWorker?.controller).catch(()=>null)});
 await p.screenshot({path:path.join(OUT,'conexion-02-recarga-sin-red.png')}).catch(()=>{});
 await c.setOffline(false);await wait(500);
 await p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await p.waitForTimeout(2500);
 await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 const e2=await estado(p);ok('Al volver la conexión y recargar, el cambio hecho sin red sigue ahí',e2.muebles===n0-1&&/Almendro/.test(e2.nombre),e2);
 ok('Sin errores de página',errs.length===0,errs.slice(0,3));await c.close();
}

async function pestanas(b){
 parte='Dos pestañas';const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES'}),errs=[];
 const a=await c.newPage();a.on('pageerror',e=>errs.push('A: '+e.message));await abrir(a);const n0=await muebles(a);
 const bb=await c.newPage();bb.on('pageerror',e=>errs.push('B: '+e.message));await abrir(bb,{cargar:false});
 const eB0=await estado(bb);ok('La segunda pestaña abre el mismo proyecto guardado',eB0.muebles===n0&&/Almendro/.test(eB0.nombre),eB0);
 await a.bringToFront();const id=await primerMueble(a);await quitarMueble(a,id);await wait(2000);
 const eA=await estado(a);ok('Pestaña A: quitar un mueble y guardarlo',eA.muebles===n0-1&&/Guardado/.test(eA.guardado||''),eA);
 await bb.bringToFront();await wait(2500);
 const eB1=await estado(bb);const avisoB=await bb.evaluate(()=>[...document.querySelectorAll('[role=status],[role=alert],.toast,#toast,.perla-toast,.persist-banner,[data-persist]')].map(e=>e.innerText.trim()).filter(Boolean).slice(0,6));
 await bb.screenshot({path:path.join(OUT,'pestanas-01-b-tras-cambio-en-a.png')});
 fila('Pestaña B, tras el cambio en A: ¿se entera?',eB1.muebles===n0-1?'pasa':(avisoB.some(t=>/pestaña|recarga|revisión/i.test(t))?'pasa':'observación'),{muebles:eB1.muebles,guardado:eB1.guardado,avisos:avisoB});
 // B intenta cambiar con su copia: no debe pisar el cambio de A sin avisar.
 const id2=await primerMueble(bb);await quitarMueble(bb,id2);await wait(2500);
 const eB2=await estado(bb);const avisoB2=await bb.evaluate(()=>document.body.innerText.match(/[^\n]*(otra pestaña|más reciente|Recarga|conflicto|Conflicto)[^\n]*/g)?.slice(0,4)||[]);
 await bb.screenshot({path:path.join(OUT,'pestanas-02-b-cambia.png')});
 await a.bringToFront();await a.reload({waitUntil:'domcontentloaded'});await a.waitForSelector('html[data-editor-ready=true]',{timeout:60000});await a.waitForTimeout(2500);
 await a.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});const eA2=await estado(a);
 const perdido=eA2.muebles!==n0-2&&eA2.muebles!==n0-1;
 ok('Tras cambiar en las dos, al recargar A no se pierde nada sin aviso',!perdido&&(eA2.muebles===n0-2||avisoB2.length>0),{B:eB2,avisosB:avisoB2,A_recargada:eA2});
 ok('Sin errores de página',errs.length===0,errs.slice(0,3));await c.close();
}

async function atras(b){
 parte='Botón atrás (Android)';const c=await b.newContext({...pw.devices['Pixel 7'],locale:'es-ES'}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await abrir(p);const area=()=>p.evaluate(()=>{const b=[...document.querySelectorAll('[id^="workArea-"]')].find(b=>b.getAttribute('aria-current')==='page'||b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-selected')==='true'||b.classList.contains('active'));return b?b.id.replace('workArea-',''):null;});
 const ir=async a=>{await p.locator(`#workArea-${a}`).first().tap().catch(async()=>p.evaluate(x=>document.querySelector('#workArea-'+x)?.click(),a));await p.waitForTimeout(900);};
 const a0=await area();await ir('analyze');const a1=await area();await ir('deliver');const a2=await area();
 await p.screenshot({path:path.join(OUT,'atras-01-entregar.png')});
 await p.goBack({timeout:5000}).catch(()=>{});await p.waitForTimeout(900);const b1=await area();const url1=p.url();
 ok('Atrás desde Entregar vuelve a Analizar, sin salir de la app',b1===a1&&url1.startsWith(U),{secuencia:[a0,a1,a2],trasAtras:b1});
 await p.goBack({timeout:5000}).catch(()=>{});await p.waitForTimeout(900);const b2=await area();
 ok('Atrás otra vez vuelve a Diseñar',b2===a0,{trasAtras:b2});
 // Con un diálogo abierto («Legal y uso», al pie), atrás lo cierra y no cambia de área.
 await ir('deliver');const ar=await area();
 const legal=p.getByText('Legal y uso',{exact:true}).filter({visible:true}).first();
 let como='pie';if(await legal.count())await legal.tap();else{como='FloorPlanLegal.open()';await p.evaluate(()=>FloorPlanLegal.open());}
 await p.waitForTimeout(900);const dlg=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className).slice(0,3));
 await p.screenshot({path:path.join(OUT,'atras-02-dialogo.png')});
 await p.goBack({timeout:5000}).catch(()=>{});await p.waitForTimeout(900);
 const dlg2=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className).slice(0,3));const ar2=await area(),url2=p.url();
 await p.screenshot({path:path.join(OUT,'atras-03-tras-atras.png')});
 if(dlg.length)ok('Con un diálogo abierto, atrás lo cierra y se queda en el área',dlg2.length<dlg.length&&ar2===ar&&url2.startsWith(U),{abierto:dlg,como,trasAtras:dlg2,area:[ar,ar2]});
 else fila('Con un diálogo abierto, atrás lo cierra','no ejecutado (no se abrió el diálogo)',{como});
 const e=await estado(p);ok('El proyecto sigue intacto tras usar atrás',/Almendro/.test(e.nombre)&&e.muebles>0,e);
 ok('Sin errores de página',errs.length===0,errs.slice(0,3));await c.close();
}

(async()=>{
 const b=await pw.chromium.launch({args:ARGS});
 try{for(const [k,f] of [['conexion',conexion],['pestanas',pestanas],['atras',atras]])if(QUE==='todas'||QUE===k){try{await f(b);}catch(e){fila('error',  'falla',e.message.split('\n')[0]);}
  fs.writeFileSync(path.join(OUT,k+'.json'),JSON.stringify(rows.filter(r=>r.parte===parte),null,1));}}
 finally{await b.close();}
 process.exit(rows.some(r=>r.estado==='falla')?1:0);
})();
