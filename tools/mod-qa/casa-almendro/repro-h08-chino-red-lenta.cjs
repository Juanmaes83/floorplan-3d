// Examen Casa Almendro · reproducción de H-08: con una red lenta, la interfaz en español enseña texto chino mientras carga.
// Uso: NODE_PATH=<playwright> node tools/mod-qa/casa-almendro/repro-h08-chino-red-lenta.cjs [URL] [retraso_ms]
//   URL por defecto http://127.0.0.1:8123/ (servidor local en la raíz del repositorio); retraso por defecto 8000 ms.
// Retrasa un script de los primeros (js/project-schema.js), como haría una conexión lenta, y cada 500 ms cuenta los
// caracteres chinos visibles y dónde están. No guarda capturas: contendrían chino (regla del propietario).
'use strict';
const pw=require('playwright');
const URL_=process.argv[2]||'http://127.0.0.1:8123/',RETRASO=+process.argv[3]||8000;
const LENTO='js/project-schema.js';
(async()=>{
 const b=await pw.chromium.launch();
 const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES'});const p=await c.newPage();
 await p.route('**/'+LENTO,async r=>{await new Promise(f=>setTimeout(f,RETRASO));await r.continue();});
 p.goto(URL_,{waitUntil:'commit'}).catch(()=>{});
 const muestras=[];let sitios=[];
 for(let k=0;k<Math.ceil((RETRASO+6000)/500);k++){
  await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{
   const RX=/[\u3400-\u9fff\uf900-\ufaff]/;const n=((document.body?.innerText||'').match(/[\u3400-\u9fff\uf900-\ufaff]/g)||[]).length;const s=[];
   if(document.body){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const t=w.currentNode,e=t.parentElement;if(RX.test(t.textContent)&&e.checkVisibility())s.push(e.id||e.dataset.en||e.tagName.toLowerCase());}}
   return {n,s:[...new Set(s)],listo:document.documentElement.dataset.editorReady==='true'};
  }).catch(()=>({n:-1,s:[],listo:false}));
  muestras.push(r.n);if(r.n>0&&!sitios.length)sitios=r.s;if(r.listo)break;
 }
 const max=Math.max(...muestras),con=muestras.filter(n=>n>0).length;
 console.log(`Script retrasado: ${LENTO} (${RETRASO} ms)`);
 console.log(`Caracteres chinos visibles cada 0,5 s: ${muestras.join(',')}`);
 console.log(`Máximo ${max}; visibles durante ${(con*0.5).toFixed(1)} s. Elementos: ${sitios.slice(0,12).join(', ')||'ninguno'}`);
 console.log(max>0?'RESULTADO: se reproduce H-08 (hay chino a la vista en español mientras carga).':'RESULTADO: no se reproduce.');
 await b.close();process.exit(max>0?1:0);
})();
