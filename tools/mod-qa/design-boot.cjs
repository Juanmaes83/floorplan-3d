const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const mode of ['delay','absent','network','normal']){
   const p=await b.newPage({viewport:mode==="network"?{width:960,height:600}:{width:390,height:844},isMobile:true,hasTouch:true,locale:'es-ES'});
   if(mode==='network')await p.route('**/js/pdf-measurements-ui.js',route=>route.abort());else if(mode!=='normal')await p.route('**/js/perla-editor-ui.js',async route=>{
    if(mode==='absent')return route.fulfill({contentType:'text/javascript',body:'/* intentionally empty for recovery test */'});
    await new Promise(resolve=>setTimeout(resolve,1300));return route.continue()
   });
   await p.goto(process.env.MOD_URL||'http://127.0.0.1:5194/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>['true','failed'].includes(document.documentElement.dataset.editorReady));
   const state=await p.evaluate(()=>[document.documentElement.dataset.editorReady,document.body.classList.contains('perla'),document.querySelector('#welcomeDialog')?.open]);
   console.log(mode,state);
   if(mode==='network'){assert.match(await p.locator('dialog[open]').last().innerText(),/pdf-measurements-ui\.js/);assert.equal(state[0],'failed');assert(!state[2]);await p.unroute('**/js/pdf-measurements-ui.js');await p.getByText('Recargar RUBIK',{exact:true}).tap();await p.waitForSelector('html[data-editor-ready=true] #welcomeExample')} else if(mode==='absent'){assert.equal(state[0],'failed');assert(!state[2])}
   else{assert.deepEqual(state,['true',true,true]);await p.tap('#welcomeExample');await p.waitForSelector('#plan')}
   await p.close()
  }
 }finally{await b.close()}
})();
