'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function trial(browser,width,height,steps,hold){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  await page.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0}canvas{touch-action:none;width:100vw;height:100dvh}
    button{position:fixed;top:10px;right:10px;width:110px;height:48px;touch-action:manipulation}</style>
    <canvas></canvas><button>Ver suelo</button>`);
  await page.evaluate(()=>{
    window.trace=[];
    for(const t of ['pointerdown','pointerup','pointercancel','click'])
      document.addEventListener(t,e=>trace.push([e.target.tagName,t,e.pointerId]),true);
  });
  const session=await page.context().newCDPSession(page);
  const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
  await touch('touchStart',180,200);
  for(let i=1;i<=steps;i++)await touch('touchMove',180-70*i/steps,200);
  if(hold)await page.waitForTimeout(hold);
  await touch('touchEnd');
  await touch('touchStart',width-65,34);
  await touch('touchEnd');
  const trace=await page.evaluate(()=>window.trace);
  const events=trace.filter(t=>t[0]==='BUTTON').map(t=>t[1]);
  assert.deepEqual(events.slice(0,2),['pointerdown','pointerup']);
  assert(events.length===2 || (events.length===3 && events[2]==='click'));
  await page.addScriptTag({content:`window.count=0;(${require('./floor_touch.cjs')})(document.querySelector('button'),()=>window.count++)`});
  const count=()=>page.evaluate(()=>window.count);
  const tap=async()=>{
    await touch('touchStart',width-65,34);
    await touch('touchEnd');
  };
  await touch('touchStart',180,200);
  await touch('touchMove',110,200);
  await touch('touchEnd');
  await tap();
  assert.equal(await count(),1);
  await tap();
  assert.equal(await count(),2);
  await touch('touchStart',width-65,34);
  await touch('touchCancel');
  await touch('touchStart',width-65,34);
  await touch('touchMove',width-150,80);
  await touch('touchEnd');
  assert.equal(await count(),2);
  await page.locator('button').press('Enter');
  assert.equal(await count(),3);
  console.log('PASS',width,steps,hold,events.join('/'));
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    console.log(browser.version());
    for(const [w,h] of [[390,844],[844,390]])
      for(const [n,t] of [[1,0],[1,170],[5,0],[5,170]])await trial(browser,w,h,n,t);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
