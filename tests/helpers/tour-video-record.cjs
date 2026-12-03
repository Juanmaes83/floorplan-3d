/* Grabación del vídeo del recorrido con un MODO EXPLÍCITO y con traza (auditoría C1/C2 del 03/12/2026).
   Desde el corte 1, «Cinematográfico» se propone cuando el navegador confirma WebCodecs H.264, así que una prueba que
   no elige modo graba el MP4 cinematográfico: en un runner sin GPU son cientos de fotogramas dibujados por SwiftShader.
   Cada prueba elige aquí el modo de SU contrato («paradas» para descargar o publicar, «cine» para el MP4 con capítulos)
   y, si no hay archivo, el fallo dice el modo, la fase alcanzada («Exportando 42 % · Salón»…) y el error real del
   grabador en lugar de un tiempo agotado sin contexto. No cambia el producto, el formato ni la calidad del archivo. */
'use strict';
const dialogOf=page=>page.locator('#tourVideoDialog');
// Elige el modo. «paradas» existe siempre (sin WebCodecs es el único y no hay radio); los demás deben estar ofrecidos.
async function pick(page,mode){
 const radio=dialogOf(page).locator(`input[name=tourVideoMode][value=${mode}]`);
 if(await radio.count()){await radio.check();return mode;}
 if(mode==='paradas')return mode;
 throw Error(`modo de vídeo «${mode}» no ofrecido por este navegador`);
}
// Pulsa Grabar y espera el archivo; traza cada cambio de fase y corta con un diagnóstico útil.
async function record(page,{mode,budgetMs,log,every}){
 const chosen=await pick(page,mode),t0=Date.now();await dialogOf(page).locator('#tourVideoGo').click();
 return finish(page,{mode:chosen,budgetMs,log,every,t0});}
// Espera el archivo de una grabación ya iniciada (con el modo ya elegido).
async function finish(page,{mode,budgetMs,log=()=>{},every=30000,t0=Date.now()}){
 const chosen=mode;const phases=[];let last=null,lastLog=0,seen=false;
 for(;;){
  const s=await page.evaluate(()=>({done:!!document.querySelector('#tourVideoDialog #tourVideoPreview'),recording:!!document.querySelector('#tourVideoDialog #tourVideoCancel'),
   status:(document.querySelector('#tourVideoDialog #tourVideoStatus')?.textContent||'').trim()}));
  const at=Date.now()-t0;if(s.recording)seen=true;
  if(s.status!==last){last=s.status;phases.push({at,status:s.status});}
  if(s.done&&seen){ // sólo el archivo de ESTA grabación (no la vista previa de una anterior)
   log(`vídeo «${chosen}»: archivo en ${(at/1000).toFixed(1)} s`);return {mode:chosen,elapsedMs:at,phases};}
  if(!s.recording&&(seen||at>5000))throw Error(`vídeo «${chosen}»: la grabación se detuvo sin archivo a los ${(at/1000).toFixed(1)} s · error del grabador: «${s.status||'sin mensaje'}» · fases: ${phases.map(p=>p.status).filter(Boolean).slice(-4).join(' → ')}`);
  if(at>budgetMs)throw Error(`vídeo «${chosen}»: sin archivo tras ${(budgetMs/1000).toFixed(0)} s · última fase: «${last||'sin estado'}»`);
  if(at-lastLog>=every){lastLog=at;log(`vídeo «${chosen}»: ${(at/1000).toFixed(0)} s · ${last||'grabando'}`);}
  await page.waitForTimeout(500);
 }
}
module.exports={pick,record,finish};
