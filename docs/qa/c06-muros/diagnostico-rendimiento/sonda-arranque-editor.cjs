const path=require('path');const root=process.argv[2];const K=require(path.join(root,'tests/r02a/editor-kit.cjs'));
(async()=>{const env=await K.start();const out=[];try{for(let i=0;i<4;i++){const ctx=await env.browser.newContext({viewport:{width:1440,height:900}});const page=await ctx.newPage();
 const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const t0=Date.now();await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true',null,{timeout:120000});out.push(Date.now()-t0);await ctx.close();}}
 finally{await env.stop();}console.log(path.basename(root),'arranque ms',out.join(' '),'mediana',out.sort((a,b)=>a-b)[2]);})();
