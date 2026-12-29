'use strict';
// waitForFunction no espera a una función asíncrona: la promesa que devuelve ya cuenta como cierta y sigue en el acto.
// hasta() sí espera el resultado, y falla si no llega a tiempo.
async function hasta(page,fn,arg,{timeout=30000}={}){
 const end=Date.now()+timeout;
 while(!(await page.evaluate(fn,arg))){if(Date.now()>end)throw new Error(`No se cumplió en ${timeout} ms: ${fn}`);await new Promise(r=>setTimeout(r,15));}
}
module.exports={hasta};
