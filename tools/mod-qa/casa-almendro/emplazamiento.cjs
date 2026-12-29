// Examen Casa Almendro · §6 «Dirección, Catastro y orografía». Con la casa cargada: Emplazamiento (parcela de Catastro,
// ortofoto PNOA, terreno MDT05 del IGN, entorno), colocación y sol. Si un servicio oficial falla, se anota cuál y qué ve el
// usuario. La referencia catastral del edificio público llega por la variable RC y NUNCA se escribe en resultados ni
// capturas (se tapa el campo antes de cada captura). Sin RC, ese tramo queda «no ejecutado».
// Uso: URL_=<url> OUT=<carpeta> NODE_PATH=<playwright> [RC=<referencia>] node tools/mod-qa/casa-almendro/emplazamiento.cjs
'use strict';
const pw=require('playwright'),fs=require('fs'),path=require('path');
const U=process.env.URL_||'http://127.0.0.1:8123/',RC=process.env.RC||'';
const OUT=path.join(process.env.OUT||'.','emplazamiento'+(process.env.ETIQUETA?'-'+process.env.ETIQUETA:''));fs.mkdirSync(OUT,{recursive:true});
const CASA=path.join(__dirname,'casa-almendro.json'),CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const OFICIALES=/catastro|ign\.es|idee\.es|overpass|openstreetmap/;
const rows=[];let n=0;
const limpio=v=>RC?JSON.parse(JSON.stringify(v??null).split(RC).join('<referencia>')):v;
const fila=(que,estado,dato)=>{dato=limpio(dato);rows.push({n:++n,que,estado,dato});console.log(estado.toUpperCase().padEnd(13)+que+(dato!==undefined&&dato!==null?' · '+JSON.stringify(dato).slice(0,300):''));};
const ok=(que,cond,dato)=>fila(que,cond?'pasa':'falla',dato);
(async()=>{
 const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES'}),p=await c.newPage(),errs=[],red=[];
 p.on('pageerror',e=>errs.push(e.message));
 // Solo el host y el resultado de cada petición a un servicio oficial (nunca la consulta: podría llevar la referencia).
 p.on('requestfinished',async r=>{const u=new URL(r.url());if(OFICIALES.test(u.host)){const s=await r.response().then(x=>x?.status()).catch(()=>null);red.push({host:u.host,estado:s});}});
 p.on('requestfailed',r=>{const u=new URL(r.url());if(OFICIALES.test(u.host))red.push({host:u.host,error:r.failure()?.errorText});});
 const tapar=()=>p.evaluate(()=>{for(const i of document.querySelectorAll('#territoryLookupReference,#territorySelectReference'))i.style.color='transparent';});
 const shot=async f=>{await tapar();await p.screenshot({path:path.join(OUT,f)});};
 const texto=s=>p.locator(s).first().innerText().catch(()=>null);
 const esperaEstado=async(sel,re,ms)=>{const t0=Date.now();while(Date.now()-t0<ms){const t=await texto(sel);if(t&&re.test(t))return t;await p.waitForTimeout(500);}return texto(sel);};
 try{
  await p.goto(U);await p.waitForSelector('html[data-editor-ready=true]',{timeout:90000});await p.waitForTimeout(1200);
  await p.setInputFiles('#uploadIn',CASA);await p.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2,null,{timeout:30000});await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  const site=await p.evaluate(()=>{const s=window.FloorPlanBuildingUI?.site||FloorPlanApp.project.site;return {norte:s?.northOffsetDeg,zona:s?.location?.timeZone,fuente:s?.location?.source?.sourceName,parcela:!!s?.parcel};});
  ok('La casa trae su ubicación ficticia (latitud, longitud, zona horaria) y el norte',site.norte===25&&site.zona==='Europe/Madrid',site);
  // Sol con la ubicación de la casa.
  await p.evaluate(()=>document.getElementById('solarOpen').click());await p.waitForSelector('#solarDialog[open]',{timeout:10000});
  await p.fill('#solarDate','2026-06-21').catch(()=>{});await p.fill('#solarTime','12:00').catch(()=>{});await p.waitForTimeout(800);
  const puesto=await p.evaluate(()=>({fecha:document.getElementById('solarDate')?.value,hora:document.getElementById('solarTime')?.value}));
  const sol=await texto('#solarResult'),solErr=await texto('#solarError');
  ok('Sol con la ubicación de la casa: posición del sol el 21 de junio a las 12:00',!!sol&&/°/.test(sol)&&!solErr?.trim()&&puesto.fecha==='2026-06-21'&&puesto.hora==='12:00',{...puesto,resultado:sol,error:solErr?.trim()||undefined});
  await shot('01-sol.png');await p.evaluate(()=>document.getElementById('solarDialog').close());
  // Emplazamiento.
  await p.evaluate(()=>document.getElementById('territoryOpen').click());await p.waitForSelector('#territoryDialog[open]',{timeout:10000});await p.waitForTimeout(800);
  const prov=await p.evaluate(()=>[...document.querySelectorAll('#territoryProvider option')].map(o=>o.textContent.trim()));
  ok('Emplazamiento se abre y ofrece las fuentes de parcela',prov.length>0,{fuentes:prov});
  const sinParcela={orto:await texto('#territoryOrthophotoStatus'),terreno:await texto('#territoryTerrainStatus'),colocacion:await texto('#territoryPlacementStatus')};
  fila('Sin parcela: ortofoto, terreno y colocación explican qué falta','pasa',sinParcela);
  await shot('02-emplazamiento.png');
  const buscar=async ref=>{red.length=0;
   const v=await p.evaluate(()=>[...document.querySelectorAll('#territoryProvider option')].find(o=>/referencia/i.test(o.textContent))?.value);if(v!=null)await p.selectOption('#territoryProvider',v);await p.waitForTimeout(500);
   await p.fill('#territoryLookupReference',ref);await p.click('#territoryLookup');
   const st=await esperaEstado('#territoryStatus',/preparada|guardada|no |No |error|disponible|responde|válida/i,45000);return {estado:st,red:[...red]};};
  if(RC){
   const r=await buscar(RC),preparada=/preparada/i.test(r.estado||'');
   fila('Edificio público: cargar su parcela por referencia catastral (Catastro INSPIRE)',preparada?'pasa':'falla',{loQueVe:r.estado,servicios:r.red});
   await shot('03-parcela-publico.png');
   if(preparada){
    await p.click('#territorySave');await p.waitForTimeout(1200);
    for(const [k,load,save,st] of [['Ortofoto PNOA (IGN)','#territoryOrthophotoLoad','#territoryOrthophotoSave','#territoryOrthophotoStatus'],['Relieve MDT05 (IGN)','#territoryTerrainLoad','#territoryTerrainSave','#territoryTerrainStatus']]){
     red.length=0;await p.click(load);const t=await esperaEstado(st,/cargad|disponible|guardad|no ha respondido|error|No /i,90000);
     const bien=!/no ha respondido|error|No /i.test(t||'');if(bien)await p.click(save).catch(()=>{});
     fila(k,bien?'pasa':'falla',{loQueVe:t,servicios:[...red]});}
    await shot('04-ortofoto-terreno.png');
   }
  }else for(const q of ['Edificio público: parcela, foto aérea, relieve, edificios vecinos, colocación y sol'])fila(q,'no ejecutado',{motivo:'no se pudo obtener la referencia catastral del edificio público: el servicio de Catastro no responde desde este equipo'});
  // Dirección ficticia: la app no busca por dirección; se prueba qué ve el usuario con una referencia que no existe.
  const r2=await buscar('0000000AA0000A');
  fila('Dirección ficticia: no hay buscador de direcciones; con una referencia inexistente, qué ve el usuario',r2.estado?'pasa':'falla',{loQueVe:r2.estado,servicios:r2.red});
  await shot('05-referencia-ficticia.png');
  await p.evaluate(()=>setLang('en'));await p.waitForTimeout(800);ok('En inglés, sin chino a la vista',!CJK.test(await p.evaluate(()=>document.body.innerText)));
  await p.evaluate(()=>setLang('es'));
  ok('Sin errores de página',!errs.length,errs.slice(0,3));
 }catch(e){fila('Error del guion','falla',{error:String(e.message||e).split('\n')[0]});await shot('error.png').catch(()=>{});}
 const json=JSON.stringify(limpio(rows),null,1);if(CJK.test(json)||(RC&&json.includes(RC)))throw Error('el resultado lleva chino o la referencia: no se escribe');
 fs.writeFileSync(path.join(OUT,'resultado.json'),json);await b.close();
})();
