'use strict';
/* Solo prueba (node --require): CPU_THROTTLE=<n> ralentiza n veces el renderizador de cada página que abra Chromium
   (CDP Emulation.setCPUThrottlingRate), para reproducir sin tocar las pruebas lo que pasa en una máquina de CI cargada.
   Se aplica al crear la página, antes de cargar nada. Sin CPU_THROTTLE no cambia nada. */
const pw=require('playwright'),rate=+process.env.CPU_THROTTLE||1;
if(rate>1){const launch=pw.chromium.launch.bind(pw.chromium);
 pw.chromium.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);
  const slow=async page=>{const c=await page.context().newCDPSession(page);await c.send('Emulation.setCPUThrottlingRate',{rate});return page;};
  const wrap=ctx=>{const np=ctx.newPage.bind(ctx);ctx.newPage=async(...x)=>slow(await np(...x));return ctx;};
  b.newContext=async(...c)=>wrap(await nc(...c));const bp=b.newPage.bind(b);b.newPage=async(...x)=>slow(await bp(...x));return b;};
 process.stderr.write(`[cpu-throttle] renderizador ${rate}× más lento\n`);}
