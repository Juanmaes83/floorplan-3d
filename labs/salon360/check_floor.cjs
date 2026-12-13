'use strict';
// Local WebGL check using the reviewed synthetic panoramas only.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const template=fs.readFileSync(path.join(__dirname,'../../salon360/index.html'),'utf8');
const shots=process.env.P12_FLOOR_SHOTS;
if(shots)fs.mkdirSync(shots);

// Inject only in this test, after the viewer has loaded both fixtures.
const marker="document.body.dataset.ready=gl.getError()";
assert(template.includes(marker));
const prototype=project=>template.replace(marker,`
  const view=document.createElement('button');
  view.id='floor-preview';
  view.style.cssText='touch-action:manipulation;position:fixed;top:12px;right:10px;background:#102829;color:white;font-size:13px';
  view.textContent='Ver suelo';
  let previous=null;
  (${require('./floor_touch.cjs')})(view,()=>{
    if(last||job||panel.open)return;
    if(previous){
      [yaw,pitch]=previous;
      previous=null;
      view.textContent='Ver suelo';
    }else{
      previous=[yaw,pitch];
      yaw=-1.42;pitch=${(-.36-require('./floor_profile.cjs')(project)/10).toFixed(2)}; // Reviewed fixtures only.
      view.textContent='Volver a la vista';
    }
    draw();
  });
  if(location.search==='?cliente')document.body.append(view);
  window.benchState=()=>[yaw,pitch];
  `+marker);

async function check(browser,project,width,height){
  const mobile=width<1000;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>r.abort());
  const img=id=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'furnished-qa',project+'-mat_'+id+'.png')).toString('base64');
  const url='http://127.0.0.1/salon360/?cliente';
  await page.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',
    body:prototype(project).replace('roble.jpg',img('wood')).replace('nogal.jpg',img('walnut'))}));
  await page.goto(url);
  await page.waitForSelector('body[data-ready=ok]',{timeout:8000});
  const floor=page.locator('#floor-preview'), canvas=page.locator('canvas');
  const activate=()=>mobile?floor.tap():floor.press('Enter');
  const state=()=>page.evaluate(()=>window.benchState());
  const before=await state();
  const buttonBox=await floor.boundingBox(),header=await page.locator('header').boundingBox();
  assert(buttonBox.x>=header.x+header.width && buttonBox.x+buttonBox.width<=width);
  assert(buttonBox.height>=44);
  await activate();
  const focused=await state();
  assert.notDeepEqual(focused,before);
  assert.equal(await floor.innerText(),'Volver a la vista');
  if(shots)await page.screenshot({path:path.join(shots,project+'-'+width+'.png')});
  for(const name of ['Nogal','Roble','Comparar']){
    const b=page.getByRole('button',{name,exact:true});
    if(mobile)await b.tap();else await b.click();
    assert.deepEqual(await state(),focused);
  }
  await activate();
  assert.deepEqual(await state(),before);
  await canvas.press('ArrowLeft');
  const moved=await state();
  assert.notDeepEqual(moved,before);
  await page.mouse.move(width/2,height/2);
  await page.mouse.down();
  await page.mouse.move(width/2+30,height/2);
  await floor.evaluate(b=>b.click());
  assert.equal(await floor.innerText(),'Ver suelo');
  await page.mouse.up();
  await canvas.press('ArrowUp');
  const rotated=await state();
  await activate();
  assert.deepEqual(await state(),focused);
  await activate();
  assert.deepEqual(await state(),rotated);
  if(mobile){
    const cdp=await page.context().newCDPSession(page);
    const finger=(type,x)=>cdp.send('Input.dispatchTouchEvent',{
      type,touchPoints:x?[{x,y:Math.round(height/2)}]:[]
    });
    await finger('touchStart',180);
    await finger('touchMove',110);
    await finger('touchEnd');
    const dragged=await state();
    assert.notDeepEqual(dragged,rotated);
    // Keep the entire swipe and subsequent taps on one input session.
    async function tapFloor(){
      const box=await floor.boundingBox();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      await finger('touchEnd');
    }
    await tapFloor();
    assert.deepEqual(await state(),focused);
    await tapFloor();
    assert.deepEqual(await state(),dragged);
  }
  const frame=()=>page.evaluate(()=>window.frame360(90));
  const reference=await frame();
  await activate();
  assert.equal(await frame()===reference,true,'film frame changed');
  console.log('PASS',project,width);
  assert.deepEqual(errors,[]);

  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
  try{
    for(const project of process.env.P12_NARROW==='1'?['prj_narrow']:['prj_compact','prj_wide'])
      for(const [w,h] of [[1280,720],[390,844],[844,390]])await check(browser,project,w,h);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
