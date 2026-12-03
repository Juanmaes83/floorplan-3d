const path=require('path');const root=process.argv[2];const K=require(path.join(root,'tests/r02a/editor-kit.cjs'));
(async()=>{const env=await K.start();try{const {context,page}=await K.editor(env);
 const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const m=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
 const d=(a,b)=>({task:+(b.TaskDuration-a.TaskDuration).toFixed(2),script:+(b.ScriptDuration-a.ScriptDuration).toFixed(2),layout:b.LayoutCount-a.LayoutCount,style:b.RecalcStyleCount-a.RecalcStyleCount,layoutS:+(b.LayoutDuration-a.LayoutDuration).toFixed(2)});
 await page.waitForTimeout(2000);let a=await m();await page.waitForTimeout(5000);let b=await m();console.log('reposo 5s',JSON.stringify(d(a,b)));
 a=await m();const t0=Date.now();
 for(let i=0;i<6;i++){await page.evaluate(i=>{const p=FloorPlanApp.project;select({kind:'room',id:p.rooms[i%p.rooms.length].id});},i);await page.evaluate(()=>select(null));}
 await page.evaluate(()=>setView('3d'));await page.waitForFunction(()=>FloorPlanApp.viewMode==='3d'&&!View3D.lifecycleMetrics.animating,null,{timeout:120000});await page.evaluate(()=>setView('2d'));
 b=await m();console.log('uso',Date.now()-t0,'ms',JSON.stringify(d(a,b)));
 await context.close();}finally{await env.stop();}})();
