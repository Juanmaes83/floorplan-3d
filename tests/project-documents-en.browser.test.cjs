'use strict';
// «Verificar proyecto» y «Lista de materiales» con la interfaz en inglés: sin frases en español, sin chino y sin tocar el modelo.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),K=require('./ux07/kit.cjs');
const SPANISH=/[áéíóúñ¿¡]|(?<![a-z])(el|la|los|las|de|del|en|con|sin|una?|por|muro|puerta|hueco|estancia|suelo|paredes|genérico|avisos?|notas?|hallazgos)(?![a-z])/i,CJK=/[\u3400-\u9fff]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
for(const viewport of [{width:1440,height:900},{width:390,height:844}])test(`documentos en inglés y en español (${viewport.width})`,{timeout:90000},async()=>{
 const ctx=await env.browser.newContext({viewport,acceptDownloads:true}),page=await ctx.newPage(),w=K.watch(page,env.base);
 try{
  await page.goto(env.base);await page.click('html[data-editor-ready=true] #welcomeExample');await page.waitForFunction(()=>FloorPlanApp.project.walls.length>5);
  const model=()=>page.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before=await model();
  const lang=l=>page.evaluate(l=>{LANG=l;document.dispatchEvent(new CustomEvent('rubik:languagechange'));},l);
  const read=async kind=>{await page.evaluate(k=>FloorPlanProjectDocuments[k](),kind);
   const t=await page.evaluate(()=>document.querySelector('dialog.pd-dialog[open]').innerText);
   assert.ok(await page.evaluate(()=>{const e=document.querySelector('dialog.pd-dialog[open]');return e.scrollWidth<=e.clientWidth+1;}),'sin desborde');return t;};
  const csv=async()=>{const [f]=await Promise.all([page.waitForEvent('download'),page.click('#materialListCsv')]);return [f.suggestedFilename(),fs.readFileSync(await f.path(),'utf8')];};
  const close=()=>page.evaluate(()=>document.querySelector('dialog.pd-dialog[open]').close());
  await lang('en');
  for(const kind of ['verify','materials']){const t=await read(kind);assert.doesNotMatch(t,SPANISH,kind);assert.doesNotMatch(t,CJK,kind);
   if(kind==='materials'){const [name,text]=await csv();assert.match(name,/^material-list-/);assert.match(text,/^\uFEFF"Room";"Item"/);assert.doesNotMatch(text,SPANISH);assert.doesNotMatch(text,CJK);}await close();}
  await lang('es');
  let t=await read('verify');assert.match(t,/Comprobaciones/);assert.match(t,/No es una comprobación normativa/);await close();
  t=await read('materials');assert.match(t,/Rodapié/);assert.doesNotMatch(t,CJK);const [name,text]=await csv();assert.match(name,/^lista-materiales-/);assert.match(text,/^\uFEFF"Estancia";"Partida"/);await close();
  assert.equal(await model(),before,'leer los documentos no cambia el proyecto');assert.deepEqual(w.errors||[],[]);
 }finally{await ctx.close();}
});
