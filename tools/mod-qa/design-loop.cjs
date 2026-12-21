const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.env.DIS_DIR||'output/design7/result',url=process.env.MOD_URL||'http://127.0.0.1:5194/';
fs.mkdirSync(out,{recursive:true});
(async()=>{let b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{for(const [width,height] of [[390,844],[844,390],[1440,900],[960,600],[768,1024]]){
 const t=width<=960,p=await b.newPage({viewport:{width,height},isMobile:t,hasTouch:t,locale:'es-ES'}),errors=[];
 p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
 const go=async s=>{await(t?p.tap(s):p.click(s));await p.waitForTimeout(320)};
 const shot=async n=>{await p.screenshot({path:out+'/'+width+'-'+n+'.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),n)};
 const lib=async()=>{if(!await p.locator('#paletteTabBuild').evaluate(e=>{let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))await go('#tgLib')};
 try{
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  await p.waitForSelector('html[data-editor-ready=true] body.perla #welcomeExample',{timeout:30000});
  await go('#welcomeExample');await p.waitForSelector('#plan');await lib();await shot('build');
  assert(await p.locator('.palette-examples button').evaluateAll(bs=>bs.every(e=>!e.offsetWidth||e.scrollWidth<=e.clientWidth+1)),'clipped labels');
  await go('#paletteTabFurnish');await shot('catalog');await go('#paletteTabBuild');
  for(const name of ['measure','demolish']){
   await lib();await go('#paletteTool-'+name);await shot(name);
   assert(!await p.isVisible('.perla-canvas-top [data-layer=dims]'),'covered mode');
   if(name==='measure'){
    const r=await p.locator('#gRooms').boundingBox();
    for(const f of [.3,.7]){
     const x=r.x+r.width*f,y=r.y+r.height*.5;
     if(t)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
    }
    await go('#measureLabels');await p.locator('#measureList input').last().fill('Control QA');
    await go('#measureList button[type=submit]');await shot('label');
    assert.match(await p.locator('#gMeasure').textContent(),/Control QA/);
   }
   await go('#designExit');
   if(name==='measure'){
    await p.reload({waitUntil:'domcontentloaded',timeout:30000});
    await p.waitForSelector('html[data-editor-ready=true] #plan',{timeout:30000});
    assert.match(await p.locator('#gMeasure').textContent(),/Control QA/);
   }
  }
  await lib();await go('#paletteWall');await shot('wall');
  assert(!await p.isVisible('.perla-canvas-top [data-layer=dims]'),'covered wall');await go('#paletteWallDone');
  if(t){await go('#tgPanel');await go('#designPanelSize');await shot('inspector');await go('#tgPanel')}
  await go('#viewSeg [data-view="3d"]');await p.waitForSelector('#view3d canvas',{timeout:20000});await p.waitForTimeout(2000);await shot('3d');
  if(t){
   assert((await p.locator('#design3dJump').boundingBox()).x<width,'3D menu outside viewport');
   await p.selectOption('#design3dJump','#vIso');
  }
  await go('#vTop');await p.waitForTimeout(1000);await shot('top');await go('#modelCut summary');
  for(const a of ['X','Y','Z']){await p.selectOption('#modelCut select',a);await p.waitForTimeout(350);assert((await p.innerText('#modelCut output')).startsWith(a));await shot(a);
   if(width===390||width===844){
    const c=await p.locator('#view3d canvas').first().boundingBox(),d=await p.locator('#modelCut').boundingBox();
    assert(c.y>=d.y+d.height||c.x+c.width<=d.x,'section panel overlaps canvas')
   }await go('#flipCut');await go('#resetCut')}
  await go('#stopCut');assert.deepEqual(errors,[]);console.log(width,'PASS');
 }catch(e){console.error(width,e.message.slice(0,320),errors);process.exitCode=1;await shot('error').catch(()=>{})}finally{await p.close()}
}}finally{await b.close()}})()
