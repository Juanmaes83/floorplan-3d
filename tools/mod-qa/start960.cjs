const {chromium}=require('playwright');
(async()=>{
 const server=process.env.MOD_URL?null:require('node:child_process').spawn(process.execPath,['docs/qa/ux312-perla/scripts/serve.cjs','.','8233'],{windowsHide:true});
 let b;
 try{
 if(server)await Promise.race([require('node:events').once(server.stdout,'data'),require('node:events').once(server,'exit').then(()=>{throw Error('Servidor no disponible')})]);
 b=await chromium.launch();
 await Promise.all([0,1].map(async worker=>{
  for(let i=0;i<20;i++){
   const p=await b.newPage({locale:'es-ES',viewport:{width:960,height:600},isMobile:true,hasTouch:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('requestfailed',r=>errors.push([r.url(),r.failure()?.errorText]));
   p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()]);});
   try{
    await p.goto(process.env.MOD_URL||'http://127.0.0.1:8233/');
    await p.locator('#welcomeExample').click({timeout:15000});
    await p.waitForFunction(()=>window.FloorPlanApp?.project.rooms.length>0,null,{timeout:10000});
    if(errors.length)throw Error('Error al cargar recursos');
    console.log(worker,i,'OK');
   }catch(e){
    console.log(worker,i,e.message,errors,await p.locator('body').innerText().then(s=>s.slice(0,200)));
    await p.screenshot({path:'output/start960-'+worker+'-'+i+'.png'});
    process.exitCode=1;
   }finally{await p.close();}
  }
 }));
 }finally{await b?.close();server?.kill();}
})();
