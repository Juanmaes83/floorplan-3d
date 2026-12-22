// CIERRE-18 · Recorrido grabado en vídeo: Home, 2D, 3D, Analizar, Presupuestar y Entregar, pulsando cada acción visible.
// Comprueba en cada paso: sin errores de página, sin desbordamiento, sin texto en chino y proyecto intacto. Red externa cortada.
const fs=require('node:fs'),out=process.env.OUT||'output/recorrido18';fs.mkdirSync(out,{recursive:true});
const VIEWS={escritorio:[1440,900],movil:[390,844],horizontal:[844,390],tableta:[820,1180]},CJK=/[\u3400-\u9fff\uf900-\ufaff]/,only=process.argv[2];
(async()=>{
 const kit=await require('../../tests/ux07/kit.cjs').start(),report={};
 async function journey(view){
  const [width,height]=VIEWS[view],touch=width!==1440,dir=out+'/'+view;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  const ctx=await kit.browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'es-ES',acceptDownloads:true,recordVideo:{dir,size:{width,height}}});
  await ctx.route('**/*',r=>r.request().url().startsWith(kit.base)||/^(blob|data):/.test(r.request().url())?r.continue():r.abort());
  const p=await ctx.newPage(),steps=[];let errors=[],downloads=[];p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));p.on('download',d=>downloads.push(d.suggestedFilename()));p.on('filechooser',()=>downloads.push('selector de archivo'));p.on('dialog',d=>{downloads.push('aviso: '+d.message().slice(0,80));d.dismiss().catch(()=>{});});
  const press=l=>touch?l.tap():l.click(),model=()=>p.evaluate(()=>JSON.stringify(FloorPlanApp.project));
  let base=null;
  async function step(name,action){
   errors=[];downloads=[];const s={paso:name};
   try{await action();await p.waitForTimeout(700);Object.assign(s,await p.evaluate(()=>({desborda:document.documentElement.scrollWidth>innerWidth+1,texto:document.body.innerText,dialogo:[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className).join(),area:document.querySelector('#professionalWorkspace')?.hidden?'diseñar':document.querySelector('#professionalWorkspace')?.dataset.area})));
    s.chino=(s.texto.match(new RegExp('.{0,15}'+CJK.source+'.{0,15}'))||[''])[0];delete s.texto;
    if(base&&await model()!==base)s.modelo='cambiado';
   }catch(e){s.fallo=e.message.split('\n')[0].slice(0,200);}
   s.errores=errors;s.descargas=downloads;s.captura=String(steps.length).padStart(2,'0')+'-'+name.replace(/[^\w]+/g,'-')+'.jpg';
   await p.screenshot({path:dir+'/'+s.captura,type:'jpeg',quality:70}).catch(()=>{});steps.push(s);return s;
  }
  await step('home',async()=>{await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true] #welcomeExample');});
  await step('ejemplo 2D',()=>press(p.locator('#welcomeExample')));base=await model();
  await step('escena 3D',async()=>{await press(p.locator('[data-view="3d"]').filter({visible:true}).first());await p.waitForTimeout(2500);});
  await step('vuelta a 2D',()=>press(p.locator('[data-view="2d"]').filter({visible:true}).first()));
  for(const area of ['analyze','budget','deliver']){
   await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});base=await model();
   await step(area,()=>press(p.locator('#workArea-'+area)));
   const routes=await p.evaluate(()=>[...new Set([...document.querySelectorAll('#professionalWorkspace [data-route]')].filter(b=>b.checkVisibility()&&!b.disabled).map(b=>b.dataset.route))]);
   for(const route of routes){
    await p.evaluate(area=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open(area);},area).catch(()=>{});
    const ready=await p.evaluate(()=>document.querySelector('#professionalWorkspace')?.checkVisibility()).catch(()=>false);
    if(!ready){await p.goto(kit.base).catch(()=>{});await p.waitForSelector('html[data-editor-ready=true]').catch(()=>{});await p.evaluate(area=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();FloorPlanProfessionalUI.open(area);},area).catch(()=>{});}
    await p.waitForTimeout(150);base=await model().catch(()=>base);
    await step(area+' '+route,()=>press(p.locator(`#professionalWorkspace [data-route="${route}"]`).filter({visible:true}).first()));
   }
  }
  report[view]=steps;await ctx.close();
  const bad=steps.filter(s=>s.fallo||s.errores.length||s.desborda||s.chino||s.modelo);
  console.log(view,steps.length,'pasos ·',bad.length,'a revisar');for(const s of bad)console.log('  ',JSON.stringify(s));
  fs.writeFileSync(`${dir}/pasos.json`,JSON.stringify(steps,null,1));
 }
 try{await Promise.all(Object.keys(VIEWS).filter(v=>!only||v===only).map(journey));}finally{await kit.stop();}
})().catch(e=>{console.error(e);process.exitCode=1;});
