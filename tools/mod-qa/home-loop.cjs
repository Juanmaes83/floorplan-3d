// Run with MOD_URL, QA_PROJECT and optionally HOME_EVIDENCE.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.env.HOME_EVIDENCE||'output/home-loop';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height] of [[390,844],[844,390],[1440,900]]){
  const touch=width<1000;
  const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'es-ES'});
  const errors=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  const go=async s=>{await (touch?p.tap(s):p.click(s));await p.waitForTimeout(300)};
  const shot=async label=>{
   await p.screenshot({path:out+'/'+width+'-'+label+'.png'});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
  };
  try{
   await p.goto(process.env.MOD_URL,{waitUntil:'domcontentloaded'});
   await p.waitForSelector('#welcomeExample');
   await shot('home');
   for(const id of ['welcomeUpload','welcomeBlank','welcomeExample']){
    const r=await p.locator('#'+id).boundingBox();
    assert(r.y>=0&&r.y+r.height<=height,id+JSON.stringify(r));
   }
   if(touch){
    await p.setViewportSize({width:height,height:width});await p.waitForTimeout(300);
    await shot('rotate');await p.setViewportSize({width,height});
   }else{
    await p.focus('#welcomeUpload');await p.keyboard.press('Tab');
    assert(await p.locator('#welcomeBlank:focus').count());
   }
   const fc=p.waitForEvent('filechooser');await go('#welcomeUpload');
   await (await fc).setFiles(process.env.QA_PROJECT);
   await p.waitForFunction(()=>window.FloorPlanApp?.project.name.includes('RUBIK QA'));
   await p.waitForTimeout(500);await shot('import');
   assert(!await p.isVisible('#tracePanel'));
   const zip=await p.evaluate(async()=>Array.from(new Uint8Array(await (await FloorPlanPackage.encode(FloorPlanApp.project,k=>FloorPlanImages.get(k))).arrayBuffer())));
   await go('#welcomeBtn');
   const chooser=p.waitForEvent('filechooser');await go('#welcomeUpload');
   await (await chooser).setFiles({name:'qa.zip',mimeType:'application/zip',buffer:Buffer.from(zip)});
   await p.waitForSelector('#welcomeExample',{state:'hidden'});
   assert(!await p.isVisible('#tracePanel'));
   assert.equal(await p.evaluate(()=>FloorPlanApp.project.rooms.length),13);
   await go('#welcomeBtn');await go('#welcomeBlank');
   await p.fill('#roomDesignWidth','3400');
   await p.waitForSelector('#roomDesignConfirm:enabled');
   await shot('form');
   for(const id of ['roomDesignCancel','roomDesignManual'])await p.locator('#'+id).click({trial:true});
   await go('#roomDesignConfirm');
   await p.waitForFunction(()=>FloorPlanApp.project.rooms.length===1);
   await go('#welcomeBtn');await shot('return');
   await go('#welcomeReturn');
   assert.equal(await p.evaluate(()=>FloorPlanApp.project.rooms.length),1);
   await go('#welcomeBtn');await go('#welcomeExample');
   await p.waitForFunction(()=>FloorPlanApp.project.rooms.length>1);
   for(const area of ['analyze','budget','deliver','design']){
    await go('#workArea-'+area);
    await p.waitForSelector('#workArea-'+area+'[aria-current=page]');
   }
   await go('#welcomeBtn');await p.waitForSelector('#welcomeExample');
   assert.deepEqual(errors,[]);console.log(width,'PASS');
  }catch(e){console.error(width,e.message.slice(0,420),errors);process.exitCode=1;await p.screenshot({path:out+'/'+width+'-error.png'})}
  finally{await p.close()}
 }
 }finally{await b.close()}
})();
