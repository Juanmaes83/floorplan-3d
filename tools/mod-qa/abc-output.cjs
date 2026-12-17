const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{for(const [width,height] of require('./viewports.cjs')){
 const dir='output/abc/'+width,size={width,height};
 fs.mkdirSync(dir,{recursive:true});
 const ctx=await browser.newContext({viewport:size,isMobile:width<1000,hasTouch:width<1000,locale:'es-ES',recordVideo:{dir,size}});
 const p=await ctx.newPage();p.setDefaultTimeout(18000);
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 try{
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8155/');await p.click('#welcomeExample');
 await p.waitForFunction(()=>window.FloorPlanMoodboardUI);
 await p.evaluate(()=>Promise.all([FloorPlanMoodboardUI.open(),FloorPlanMoodboardUI.open()]));
 assert.equal(await p.locator('#moodboardPreview').count(),1);
 const panel=p.locator('.mb-alternatives'),cmp=p.locator('.mb-compare');
 const button=name=>panel.getByRole('button',{name,exact:true});
 await panel.locator('summary').first().click();
 await button('Crear opciones A, B y C').click();

 const outputs=new Set();
 for(const slot of ['A','B','C','A']){
  const name='Opción '+slot;
  await button(name).click();
  await panel.locator('[aria-current=true][aria-label="'+name+'"]').waitFor();
  const url=await p.locator('#moodboardPreview').getAttribute('src');
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#moodboardDownload')]);
  const path=dir+'/'+slot+'.png';
  await file.saveAs(path);
  assert.ok(fs.readFileSync(path).equals(Buffer.from(url.split(',')[1],'base64')));
  if(outputs.size===3)assert.ok(outputs.has(url));
  outputs.add(url);
 }
 assert.equal(outputs.size,3);
 assert.deepEqual(errors,[]);
 console.log(width,'PASS');
 }finally{await ctx.close()}
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
