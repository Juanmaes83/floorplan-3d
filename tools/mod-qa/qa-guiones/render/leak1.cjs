/* QA-10: ciclos 2D<->3D, proyecto<->proyecto, deshacer/rehacer x150. Recuentos tras GC. uso: node leak1.cjs <vista|proyecto|undo> */
const {boot,run,to3D,to2D}=require('./lib.cjs');const modo=process.argv[2]||'vista';
run(async()=>{const {page,ctx,w,stop}=await boot();const c=await ctx.newCDPSession(page);await c.send('Performance.enable');await c.send('HeapProfiler.enable');
 const m=async t=>{await page.waitForTimeout(400);for(let i=0;i<3;i++)await c.send('HeapProfiler.collectGarbage');const p=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  const r=await page.evaluate(()=>window.View3D?JSON.stringify(View3D.rendererMemory??null):null);
  console.log(t,'nodos',p.Nodes,'escuchas',p.JSEventListeners,'docs',p.Documents,'heapMB',(p.JSHeapUsedSize/1e6).toFixed(1),'dom',await page.evaluate(()=>document.querySelectorAll('*').length),'gpu',r);};
 await to3D(page);await page.waitForTimeout(1500);
 if(modo==='vista'){await m('base');for(let k=1;k<=3;k++){for(let i=0;i<4;i++){await to2D(page);await to3D(page);}await m('ciclos '+k*4);}}
 if(modo==='proyecto'){
  await page.evaluate(()=>{window.__a=structuredClone(FloorPlanApp.project);window.__b=structuredClone(FloorPlanApp.project);__b.rooms=__b.rooms.slice(0,4);});
  await m('base');for(let k=1;k<=4;k++){await page.evaluate(async()=>{for(let i=0;i<5;i++){switchProject(library.importProject(project,structuredClone(__b),'B'));await new Promise(r=>setTimeout(r,120));const l=(library.list?.()||[]);const o=l.find(e=>e.id!==FloorPlanApp.entryId);if(o)switchProject(library.open?library.open(o.id):o);await new Promise(r=>setTimeout(r,120));}}).catch(e=>console.log('E',e.message.slice(0,300)));await m('cambios '+k*10);}
  console.log(await page.evaluate(()=>Object.keys(library)));}
 if(modo==='undo'){
  await page.evaluate(async()=>{for(let i=0;i<150;i++){const b=snap();const o=project.objects[i%project.objects.length];o.position.x+=50;commit(b);renderAll();if(i%25===0)await new Promise(r=>setTimeout(r));}window.__h=()=>JSON.stringify(project);window.__fin=__h();});
  await m('150 ediciones');
  for(let k=1;k<=2;k++){const ok=await page.evaluate(async()=>{for(let i=0;i<150;i++){undo();if(i%25===0)await new Promise(r=>setTimeout(r));}const a=__h();window.__ini??=a;for(let i=0;i<150;i++){redo();if(i%25===0)await new Promise(r=>setTimeout(r));}return {iniEstable:a===__ini,finIgual:__h()===__fin,distintos:__ini!==__fin};});await m('ida y vuelta '+k+' '+JSON.stringify(ok));}}
 console.log(w);await stop();});
