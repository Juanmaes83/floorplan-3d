'use strict';
// Local WebGL check using the four reviewed synthetic panoramas only.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const template=fs.readFileSync(path.join(__dirname,'../../salon360/index.html'),'utf8');
const shots=process.env.P12_SEAM_SHOTS;
if(shots)fs.mkdirSync(shots);

async function check(browser,project,width,height){
  const mobile=width<1000;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>r.abort());
  const img=id=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'furnished-qa',project+'-mat_'+id+'.png')).toString('base64');
  const url='http://127.0.0.1/salon360/?cliente';
  await page.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',
    body:template.replace('roble.jpg',img('wood')).replace('nogal.jpg',img('walnut'))}));
  await page.goto(url);
  await page.waitForSelector('body[data-ready=ok]',{timeout:8000});
  const canvas=page.locator('canvas');
  const select=label=>page.getByText(label,{exact:true})[mobile?'tap':'click']();
  // Frame 133 puts the longitude seam within one degree of the centre.
  await page.evaluate(()=>{window.frame360(133)});
  await select('Roble');
  // Compare the framebuffer without the overlaid controls or focus state.
  const snapshot=()=>canvas.evaluate(c=>{
    window.onresize();
    return c.toDataURL();
  });
  const oak=await snapshot();
  if(shots)fs.writeFileSync(path.join(shots,project+'-'+width+'.png'),await canvas.screenshot());
  await select('Nogal');
  assert.notEqual(await snapshot()===oak,true);
  await select('Roble');
  assert(await snapshot()===oak);
  const metrics=await page.evaluate(()=>{
    const c=document.querySelector('canvas'),ctx=document.createElement('canvas').getContext('2d');
    ctx.canvas.width=c.width;ctx.canvas.height=c.height;
    const buttons=document.querySelectorAll('button[aria-pressed]');
    function read(i,mode){
      window.frame360(i);
      const slider=document.querySelector('input[type=range]');
      slider.value=50;
      buttons[mode].click();ctx.drawImage(c,0,0);
      return ctx.getImageData(0,0,c.width,c.height).data;
    }
    const a=read(133,0),b=read(133,2),split=read(133,1),loop=read(733,0);
    let error=0,different=0;
    for(let i=0;i<a.length;i+=4){
      const offset=(i/4)%c.width-c.width/2;
      if(Math.abs(offset)<2)continue;
      for(let j=i;j<i+3;j++){
        if(split[j] !== (offset<0?a[j]:b[j]))different++;
        error+=Math.abs(a[j]-loop[j]);
      }
    }
    return {different,mean:error/(a.length*.75),overflow:document.documentElement.scrollWidth>innerWidth};
  });
  assert.equal(metrics.different,0);
  assert(metrics.mean<.1);
  assert(!metrics.overflow);
  if(mobile){
    const session=await page.context().newCDPSession(page);
    for(const [type,x] of [['touchStart',90],['touchMove',210],['touchEnd',0]])
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:height/2}]:[]});
  }else await canvas.press('ArrowRight');
  const moved=await snapshot();
  assert(moved!==oak);
  await select('Nogal');await select('Roble');
  assert(moved===await snapshot());
  assert.deepEqual(errors,[]);
  console.log('PASS',project,width,metrics);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
  try{
    for(const project of process.env.P12_NARROW==='1'?['prj_narrow']:['prj_compact','prj_wide'])
      for(const [w,h] of [[1280,720],[390,844],[844,390]])await check(browser,project,w,h);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
