const {chromium}=require('playwright');const U=process.argv[2],m=process.argv[3]==='m',S=process.argv[4];
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
const c=await b.newContext({ignoreHTTPSErrors:false,...(m?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}})});
const p=await c.newPage(),E=[],bad=[];p.on('pageerror',e=>E.push(e.message));p.on('console',x=>x.type()==='error'&&E.push('C '+x.text().slice(0,160)));p.on('response',r=>r.status()>=400&&bad.push(r.status()+' '+r.url().replace(U,'')));
const t0=Date.now(),T=n=>console.log(m?'movil':'escritorio',((Date.now()-t0)/1000).toFixed(0)+'s',n);p.on('requestfailed',r=>bad.push('RF '+r.url().replace(U,'').slice(0,90)+' '+r.failure().errorText));
await p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await p.click('#welcomeExample',{timeout:60000});await p.waitForFunction(()=>window.RubikCarpentryUI&&FloorPlanApp.project.walls.length>5);T('ejemplo '+await p.evaluate(()=>project.walls.length+' muros'));
await p.evaluate(()=>FloorPlanQuantityUI.open());await p.click('#quantityCarpentry');await p.waitForSelector('#carpentryDialog[open]');T('carpinteria '+await p.locator('#carpentryTable tbody tr').count()+' tipos');await p.screenshot({path:S+(m?'/m':'/d')+'-carp.png'});await p.click('#carpentryClose');
await p.evaluate(()=>RubikRoomsFromWallsUI.open());await p.waitForSelector('#roomsFromWallsDialog[open]');T('estancias OK');await p.keyboard.press('Escape');
const cjk=await p.evaluate(()=>/[\u3400-\u9fff]/.test(document.body.innerText));T('chino visible '+cjk);
await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
const v=await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&/3D/.test(b.textContent)).map(b=>(b.id||'-')+':'+b.textContent.trim()).slice(0,8));T(JSON.stringify(v));
const k=p.locator('button:visible',{hasText:/3D/}).first();await k.click();await p.waitForTimeout(12000);T('3D '+await p.evaluate(()=>[...document.querySelectorAll('canvas')].filter(c=>c.offsetParent&&c.width>200).length+' lienzos'));await p.screenshot({path:S+(m?'/m':'/d')+'-3d.png'});
T('errores '+JSON.stringify(E)+' http '+JSON.stringify(bad));await b.close();})().catch(e=>{console.log('FALLO',e.message.slice(0,400));process.exit(1)})
