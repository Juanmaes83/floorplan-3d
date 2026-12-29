// Examen Casa Almendro · formatos (EXAMEN.md, tras la tabla de entradas): rechazos (DWG y PDF dañado), extensiones iguales
// con otro nombre (.jpeg, .jfif, .tiff, .heif: solo que entren) y USDZ (qué hace con un archivo cualquiera y si lo dice claro).
// Cada archivo se sube con la casa abierta (casa-almendro.json) y se apunta el aviso, si el proyecto cambió y si sale el diálogo.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> [ETIQUETA=…] [DISPOSITIVO=ordenador|android|iphone WK=<WebKit>] node tools/mod-qa/casa-almendro/formatos.cjs
const pw=require('playwright'),fs=require('fs'),path=require('path'),os=require('os');
const U=process.env.URL_||'http://127.0.0.1:8123/',DIR=__dirname,PL=path.join(DIR,'planos'),DEV=process.env.DISPOSITIVO||'ordenador',mobile=DEV!=='ordenador',ios=DEV==='iphone';
const OUT=path.join(process.env.OUT,'formatos'+(mobile?'-'+DEV:'')+(process.env.ETIQUETA?'-'+process.env.ETIQUETA:''));fs.mkdirSync(OUT,{recursive:true});
const CJK=/[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
// Copias renombradas y un USDZ cualquiera (un ZIP sin modelo dentro), en una carpeta temporal propia.
const TMP=fs.mkdtempSync(path.join(os.tmpdir(),'formatos-'));
const copia=(src,nombre)=>{const d=path.join(TMP,nombre);fs.copyFileSync(path.join(PL,src),d);return d;};
const usdz=path.join(TMP,'cualquiera.usdz');fs.writeFileSync(usdz,Buffer.from('504b0304140000000000000000000000000000000000000000000a000000686f6c612e74787468','hex'));
const CASOS=[
 {que:'DWG de AutoCAD',archivo:path.join(PL,'no-valido-autocad.dwg'),espera:'rechazo'},
 {que:'PDF dañado',archivo:path.join(PL,'no-valido-danado.pdf'),espera:'rechazo'},
 {que:'.jpeg (copia de planta-baja.jpg)',archivo:copia('planta-baja.jpg','planta-baja.jpeg'),espera:'imagen'},
 {que:'.jfif (copia de planta-baja.jpg)',archivo:copia('planta-baja.jpg','planta-baja.jfif'),espera:'imagen'},
 {que:'.tiff (copia de planta-baja.tif)',archivo:copia('planta-baja.tif','planta-baja.tiff'),espera:'imagen'},
 {que:'.heif (copia de planta-baja.heic)',archivo:copia('planta-baja.heic','planta-baja.heif'),espera:'imagen'},
 {que:'USDZ cualquiera',archivo:usdz,espera:'aviso'}];
const rows=[],E=[];const ok=(que,cond,detalle)=>{rows.push({que,estado:cond?'pasa':'falla',...(detalle===undefined?{}:{detalle})});console.log(cond?'PASA ':'FALLA',que,detalle===undefined?'':JSON.stringify(detalle));};
(async()=>{
 const b=await (ios?pw.webkit.launch({executablePath:process.env.WK}):pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}));
 const c=await b.newContext({...(mobile?pw.devices[ios?'iPhone 15':'Pixel 7']:{viewport:{width:1440,height:900}}),locale:'es-ES'});const p=await c.newPage();p.on('pageerror',e=>E.push(e.message.slice(0,200)));
 const estado=()=>p.evaluate(()=>{const q=FloorPlanApp.project;return JSON.stringify({id:q.id,w:q.walls.length,o:q.objects.length,img:(q.sourceImages||[]).length});});
 try{
  await p.goto(U,{waitUntil:'domcontentloaded'});await p.waitForSelector('html[data-editor-ready=true]',{timeout:90000});await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  const acepta=await p.locator('#uploadIn').getAttribute('accept');ok('El selector de archivos ofrece USDZ',/usdz/i.test(acepta||''),acepta);
  let n=0;for(const k of CASOS){n++;
   // Cada caso parte de la casa abierta: así se ve si el archivo la toca.
   await p.evaluate(()=>{document.getElementById('toast').textContent='';});await p.setInputFiles('#uploadIn',path.join(DIR,'casa-almendro.json'));await p.waitForTimeout(2500);
   await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('toast').textContent='';});
   const antes=await estado();await p.setInputFiles('#uploadIn',k.archivo);
   let aviso='';for(let i=0;i<40;i++){await p.waitForTimeout(500);aviso=(await p.evaluate(()=>document.getElementById('toast')?.textContent||'')).trim();if(aviso&&!/^Procesando/.test(aviso))break;}
   const dialogo=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.innerText.replace(/\s+/g,' ').trim().slice(0,200)).join(' / '));
   await p.screenshot({path:path.join(OUT,String(n).padStart(2,'0')+'.png')});const despues=await estado();
   if(k.espera==='rechazo'){ok(`${k.que}: se rechaza con un aviso`,aviso.length>15&&!/importad|cargado/i.test(aviso),aviso);ok(`${k.que}: el proyecto abierto no cambia`,antes===despues&&!dialogo,dialogo||undefined);}
   else if(k.espera==='imagen'){ok(`${k.que}: entra como imagen para calibrar`,/Calibra/i.test(aviso)&&JSON.parse(despues).img>=1,aviso);}
   else{ok(`${k.que}: el aviso dice qué pasa`,aviso.length>15,aviso);ok(`${k.que}: el proyecto abierto no cambia`,antes===despues,dialogo||undefined);}
   await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});}
  ok('Sin chino visible',!CJK.test(await p.evaluate(()=>document.body.innerText)));
 }catch(e){rows.push({que:'el recorrido se interrumpió',estado:'falla',error:e.message.split('\n')[0].slice(0,300)});console.log('ERROR',e.message.split('\n')[0]);}
 ok('Sin errores de página',!E.length,E.slice(0,3));
 const json=JSON.stringify({dispositivo:DEV,url:/127\.0\.0\.1|localhost/.test(U)?'local':'Preview',filas:rows},null,1);
 if(CJK.test(json))throw Error('el resultado lleva caracteres chinos: no se escribe');
 fs.writeFileSync(path.join(OUT,'resultado.json'),json);await b.close();fs.rmSync(TMP,{recursive:true,force:true});
 console.log(rows.filter(r=>r.estado==='pasa').length+'/'+rows.length);
})();
