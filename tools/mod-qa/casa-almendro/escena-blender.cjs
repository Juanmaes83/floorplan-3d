// Examen Casa Almendro · §5 Blender: descargar la «Escena para Blender» (ficha T1 de Entregar) de la casa, como lo haría
// una persona, para importarla y renderizarla después con scripts/interop/blender-scene-import.py y -render.py.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> NODE_PATH=<playwright> node tools/mod-qa/casa-almendro/escena-blender.cjs [planta]
//   planta: «Planta baja» (por defecto) o «Planta alta». Escribe OUT/blender/<zip> y OUT/blender/escena.json.
//   EXTERIOR=1: antes de preparar la escena se pone el 3D en «Exterior», para que la vista del visor sea la exterior
//   (escribe en OUT/blender-exterior/).
'use strict';
const pw=require('playwright'),fs=require('fs'),path=require('path');
const {abrirFicha}=require('../../../tests/helpers-perla-entregar.cjs');
const DIR=__dirname,U=process.env.URL_||'http://127.0.0.1:8123/',EXT=!!process.env.EXTERIOR,OUT=path.join(process.env.OUT||'.',EXT?'blender-exterior':'blender');fs.mkdirSync(OUT,{recursive:true});
const PLANTA=process.argv[2]||'Planta baja';
(async()=>{
 const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES',acceptDownloads:true}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 const out={planta:PLANTA,pasos:[]};const paso=(que,dato)=>{out.pasos.push({que,dato});console.log(que,dato??'');};
 try{
  await p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
  await p.setInputFiles('#uploadIn',path.join(DIR,'casa-almendro.json'));
  await p.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2,null,{timeout:30000});await p.waitForTimeout(1200);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  await p.locator(`button[data-level="${PLANTA==='Planta alta'?'lvl_almendro-alta':'lvl_almendro-baja'}"]`).first().click();await p.waitForTimeout(900);
  await p.evaluate(()=>setView('3d'));await p.waitForFunction(()=>window.FloorPlanApp.viewMode==='3d');
  if(EXT){const b=p.locator('#nav3dMode-exterior');if(!await b.isVisible())await p.locator('#nav3dToggle').click();await b.click();await p.waitForTimeout(2500);
   paso('Vista Exterior',await b.getAttribute('aria-pressed'));await p.screenshot({path:path.join(OUT,'exterior-en-rubik.png')});}
  await p.locator('#workArea-deliver').click();await abrirFicha(p,'T1');
  const panel=p.locator('#professionalWorkspace .mesa .panel.perla-panel-open');
  await panel.getByRole('button',{name:'Preparar escena…',exact:true}).click();
  await p.locator('#sePrimary').click();await p.waitForFunction(()=>['ready','error'].includes(window.RubikSceneExport.state),null,{timeout:120000});
  const estado=await p.evaluate(()=>window.RubikSceneExport.state);paso('Preparar escena',estado);
  out.rutas=await p.locator('#sePaths').innerText().catch(()=>null);out.estado=await p.locator('#seStatus').innerText().catch(()=>null);
  await p.screenshot({path:path.join(OUT,'preparada.png')});
  if(estado==='ready'){const [d]=await Promise.all([p.waitForEvent('download',{timeout:120000}),p.locator('#sePrimary').click()]);
   const f=path.join(OUT,d.suggestedFilename());await d.saveAs(f);out.zip=path.basename(f);out.bytes=fs.statSync(f).size;paso('Descargar ZIP',out.zip+' · '+out.bytes+' B');
   out.estadoTrasDescarga=await p.locator('#seStatus').innerText().catch(()=>null);}
 }catch(e){paso('error',e.message.split('\n')[0]);await p.screenshot({path:path.join(OUT,'error.png')}).catch(()=>{});}
 out.errores=errs;fs.writeFileSync(path.join(OUT,'escena.json'),JSON.stringify(out,null,1));await b.close();
})();
