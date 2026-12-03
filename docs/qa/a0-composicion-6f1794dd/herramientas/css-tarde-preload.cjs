'use strict';
/* Solo prueba (node --require, después de browser-select-preload.cjs). CSS_TARDE_MS=<ms> retrasa la respuesta de cada hoja
   de estilo del servidor local (*.css) ese tiempo; CSS_TARDE_FILTRO=<regex> limita el retraso a las rutas que casen
   (por ejemplo «economic-dossier|project-dossier|site-report|construction|professional-workspace»). Sirve para provocar
   en Linux lo que en Windows ocurre con la caché fría de un origen: hojas que llegan cuando el editor ya está dibujado.
   No toca producto ni pruebas. */
const pw=require('playwright'),MS=+process.env.CSS_TARDE_MS||0,RX=process.env.CSS_TARDE_FILTRO?new RegExp(process.env.CSS_TARDE_FILTRO):null;
if(MS>0){
 const hook=async ctx=>{await ctx.route(u=>/\.css(\?|$)/.test(u.pathname)&&(!RX||RX.test(u.pathname)),async r=>{await new Promise(z=>setTimeout(z,MS));await r.continue().catch(()=>{});});return ctx;};
 for(const n of ['chromium','firefox','webkit']){const e=pw[n],launch=e.launch.bind(e),persistent=e.launchPersistentContext.bind(e);
  e.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=async(...c)=>hook(await nc(...c));return b;};
  e.launchPersistentContext=async(...a)=>hook(await persistent(...a));}
 process.stderr.write(`[css-tarde] ${MS} ms${RX?' · '+RX:''}\n`);}
