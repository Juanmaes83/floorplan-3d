/* QA-10: entrar/salir de Entregar y de sus diálogos (por tarjeta), x5; recuentos tras GC. */
const {boot,run}=require('./lib.cjs');
run(async()=>{const {page,ctx,w,stop}=await boot();const c=await ctx.newCDPSession(page);await c.send('Performance.enable');await c.send('HeapProfiler.enable');
 const m=async()=>{await page.waitForTimeout(200);for(let i=0;i<3;i++)await c.send('HeapProfiler.collectGarbage');const p=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));return [p.Nodes,p.JSEventListeners,+(p.JSHeapUsedSize/1e6).toFixed(1)];};
 const area=a=>page.evaluate(a=>{const b=document.getElementById('workArea-'+a);b?.click();return !!b;},a);
 console.log('botones de área',await page.evaluate(()=>[...document.querySelectorAll('button[data-area],button[data-professional-area]')].map(b=>(b.dataset.area||b.dataset.professionalArea)+'#'+b.id).join()));
 for(let k=0;k<4;k++){for(let i=0;i<5;i++){await area('deliver');await page.waitForTimeout(150);await area('design');await page.waitForTimeout(100);}console.log('visitas',(k+1)*5,(await m()).join(' '));}
 await area('deliver');await page.waitForTimeout(600);
 const ids=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace button')].map((b,i)=>[i,b.id,b.textContent.trim().slice(0,40)]).filter(b=>!/import|descargar|export|imprimir|preparar v|vídeo/i.test(b[2]+b[1])));
 const t0=Date.now();
 for(const [i,id,tx] of ids){if(Date.now()-t0>150000){console.log('corte por tiempo en',tx);break;}
  const once=()=>page.evaluate(async([id,tx])=>{const b=id?document.getElementById(id):[...document.querySelectorAll('#professionalWorkspace button')].find(b=>b.textContent.trim().slice(0,40)===tx);if(!b||b.disabled)return null;b.click();await new Promise(r=>setTimeout(r,250));const d=[...document.querySelectorAll('dialog[open]')];d.forEach(x=>x.close());await new Promise(r=>setTimeout(r,40));return d.map(x=>x.id||x.className).join();},[id,tx]).catch(e=>'ERR '+e.message.slice(0,60));
  const n=await once();if(!n){await area('deliver');continue;}await once();const a=await m();for(let j=0;j<5;j++)await once();const b=await m();console.log(id||tx,'->',n,'nodos',b[0]-a[0],'escuchas',b[1]-a[1],'MB',(b[2]-a[2]).toFixed(1));}
 console.log(w);await stop();});
