/* QA-10: abrir/cerrar cada diálogo alcanzable desde Entregar y Mi estudio; recuentos por botón tras GC. */
const {boot,run}=require('./lib.cjs');
run(async()=>{const {page,ctx,w,req,stop}=await boot();
 console.log('ARRANQUE peticiones',req.length,'bytes',req.reduce((n,r)=>n+Math.max(0,r[1]),0),'404',req.filter(r=>r[1]<0).map(r=>r[0]).join(),'dup',req.length-new Set(req.map(r=>r[0])).size);
 const ext={};req.forEach(([p,b])=>{const e=p.split('.').pop();(ext[e]??=[0,0])[0]++;ext[e][1]+=b;});console.log(JSON.stringify(ext));console.log('mayores',[...req].sort((a,b)=>b[1]-a[1]).slice(0,8).map(r=>r.join(' ')).join(' | '));
 const c=await ctx.newCDPSession(page);await c.send('Performance.enable');await c.send('HeapProfiler.enable');
 const m=async()=>{await page.waitForTimeout(150);for(let i=0;i<2;i++)await c.send('HeapProfiler.collectGarbage');const p=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));return [p.Nodes,p.JSEventListeners,+(p.JSHeapUsedSize/1e6).toFixed(1)];};
 await page.evaluate(()=>{window.confirm=()=>false;window.alert=()=>{};HTMLInputElement.prototype.showPicker=()=>{};HTMLInputElement.prototype.click=function(){if(this.type!=='file')HTMLElement.prototype.click.call(this);};});
 const btns=await page.evaluate(()=>[...document.querySelectorAll('button[id]')].filter(b=>!b.closest('dialog')&&!/^(langBtn|undo|redo)/.test(b.id)).map(b=>b.id));
 const R=[];let abiertos=0;const t0=Date.now();
 for(const id of btns){if(Date.now()-t0>200000){console.log('corte por tiempo en',id);break;}
  const once=()=>page.evaluate(async id=>{const b=document.getElementById(id);if(!b||b.disabled)return null;b.click();await new Promise(r=>setTimeout(r,120));const d=[...document.querySelectorAll('dialog[open]')];d.forEach(x=>x.close());await new Promise(r=>setTimeout(r,30));return d.map(x=>x.id||x.className||x.getAttribute('aria-label')).join();},id).catch(e=>'ERR '+e.message.slice(0,80));
  const n=await once();if(!n)continue;abiertos++;if(/^ERR/.test(n)){R.push([id,n]);continue;}
  await once();const a=await m();for(let i=0;i<5;i++)await once();const b=await m();R.push([id,n,'nodos',b[0]-a[0],'escuchas',b[1]-a[1],'MB',(b[2]-a[2]).toFixed(1)]);}
 console.log('diálogos',abiertos);R.forEach(r=>console.log(r.join(' ')));console.log(w);await stop();});
