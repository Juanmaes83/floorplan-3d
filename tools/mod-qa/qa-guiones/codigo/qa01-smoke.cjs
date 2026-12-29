const kit=require('../../tests/ux07/kit.cjs');(async()=>{const env=await kit.start();const c=await env.browser.newContext({acceptDownloads:true,viewport:{width:1440,height:900}});const p=await c.newPage();
p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('C',m.text().slice(0,200))});p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});p.on('request',r=>{if(!r.url().startsWith(env.base)&&!/^(data|blob)/.test(r.url()))console.log('EXT',r.url())});
await p.goto(env.base);await p.click('#welcomeExample');await p.waitForTimeout(4000);
console.log(await p.evaluate(()=>[...document.querySelectorAll('button,summary,[role=tab]')].filter(b=>b.checkVisibility()).map(b=>(b.id||b.className)+' | '+(b.innerText||b.getAttribute('aria-label')||'').trim().slice(0,40)).join('\n')));
console.log(JSON.stringify(await p.evaluate(()=>({n:FloorPlanApp.project.name,r:FloorPlanApp.project.rooms.map(r=>r.name),m:FloorPlanApp.project.materials.map(m=>[m.id,m.category,m.name]),keys:Object.keys(FloorPlanApp)}))));
await env.stop()})().catch(e=>{console.error(e);process.exit(1)});
