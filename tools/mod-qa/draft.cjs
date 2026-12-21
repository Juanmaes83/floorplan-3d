const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {building}=require('../../tests/fixtures/building-fixture.cjs').build();
(async()=>{
 const browser=await chromium.launch();
 try{
 for(const [width,height] of [[844,390],[390,844],[768,1024],[960,600],[1440,900]]){
  const dir='output/phase1/'+width,viewport={width,height},touch=width<1000;
  fs.mkdirSync(dir,{recursive:true});
  const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,locale:'es-ES',recordVideo:{dir,size:viewport}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(5500);
  p.on('pageerror',e=>errors.push(e.message));
  const hit=async sel=>touch?p.tap(sel):p.click(sel);
  const draft=()=>p.evaluate(()=>FloorPlanTraceUI.wallDraft());
  const count=()=>p.evaluate(()=>project.walls.length);
  const shot=name=>p.screenshot({path:dir+'/'+name+'.png'});
  try{
   await p.goto(process.env.MOD_URL||'http://127.0.0.1:8197/');
   await hit('#welcomeExample');
   await p.setInputFiles('#fileIn',{name:'edificio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(building))});
   await p.waitForFunction(()=>library.activeLevelId()?.includes('fixture'));
   const [first,other]=await p.evaluate(()=>[library.activeLevelId(),library.building().levels.find(l=>l.id!==library.activeLevelId()).id]);
   const go=async id=>{
    await p.evaluate(id=>FloorPlanBuildingUI.selectLevel(id),id);
    await p.waitForFunction(id=>library.activeLevelId()===id,id);
   };
   const n=await count();
   if(touch)await hit('#tgLib');
   await hit('#paletteWall');
   const box=await p.locator('#plan').boundingBox();
   const point=async (u,v)=>{
    const x=box.x+box.width*u,y=box.y+box.height*v;
    await p.waitForFunction(([x,y])=>!!document.elementFromPoint(x,y)?.closest('#plan'),[x,y]);
    if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
   };
   await point(.18,.48);
   assert.ok(await draft(),'start');
   if(!await p.isVisible('#modChain'))await hit('#modPrecisionToggle');
   await hit('#modChain');await p.fill('#modWidth','150');
   await hit('#modPrecisionToggle');
   await point(.33,.64);
   assert.equal(await count(),n+1,'manual wall');
   await hit('#modPrecisionToggle');
   await p.fill('#modLength','2.3');await p.fill('#modAngle','37');
   await shot('before');
   const before=await draft();
   assert.equal(before.chain.length,1);
   await go(other);assert.equal(await draft(),null);
   const enter=async()=>{
    if(touch)await hit('#tgLib');
    await hit('#paletteWall');
   };
   await enter();
   if(await p.isVisible('#modChain'))await hit('#modPrecisionToggle');
   await point(.23,.5);
   const otherDraft=await draft();
   assert.ok(otherDraft);
   const otherValues=Object.fromEntries(otherDraft.values);
   assert.equal(otherValues.modLength,'');
   assert.equal(otherValues.modAngle,'0');
   await go(first);
   assert.deepEqual(await draft(),before);
   await shot('resumed');
   assert.ok(await p.isVisible('#modAngle'),'precision visibility');
   assert.equal(await p.locator('#modPreview').count(),1,'numeric preview restored');
   await hit('#wallPrecision button.primary');
   assert.equal(await count(),n+2);
   const w=await p.evaluate(()=>project.walls.at(-1));
   assert.equal(w.thicknessMm,150);
   assert.ok(Math.abs(Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)-2300)<2);
   await hit('#paletteWallDone');await shot('done');
   await go(other);assert.deepEqual(await draft(),otherDraft);
   assert.ok(!await p.isVisible('#modAngle'),'other floor stays collapsed');
   assert.deepEqual(errors,[]);
   console.log('PASS',width);
  }catch(e){await shot('failure');console.log('FAIL',width,e.stack.slice(0,380),errors);process.exitCode=1;}
  finally{await ctx.close();}
 }
 }finally{await browser.close();}
})();
