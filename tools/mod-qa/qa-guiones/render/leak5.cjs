/* QA-10: contraste. arg "sin": anula en caliente la escucha de guide-ui.js:203 y repite. */
const {boot,run}=require('./lib.cjs');
run(async()=>{const {page,ctx,w,stop}=await boot();const c=await ctx.newCDPSession(page);await c.send('HeapProfiler.enable');await c.send('Performance.enable');
 const m=async()=>{for(let i=0;i<3;i++)await c.send('HeapProfiler.collectGarbage');const p=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));return [p.Nodes,p.JSEventListeners,(p.JSHeapUsedSize/1e6).toFixed(1)].join('/');};
 if(process.argv[2]==='sin')await page.evaluate(()=>{const o=window.addEventListener;window.addEventListener=function(t,...a){if(t==='floorplan-brand-changed'&&/buildWelcome/.test(new Error().stack))return;return o.call(this,t,...a);};});
 for(let k=0;k<4;k++){for(let i=0;i<(k?5:1);i++){await page.evaluate(async()=>{document.getElementById('welcomeBtn').click();await new Promise(r=>setTimeout(r,500));});await page.keyboard.press('Escape');await page.waitForTimeout(150);}console.log('aperturas',1+k*5,await m());}
 console.log(w);await stop();});
