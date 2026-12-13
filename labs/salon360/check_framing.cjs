'use strict';
// Local WebGL check using the reviewed synthetic panoramas only.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const template=fs.readFileSync(path.join(__dirname,'../../salon360/index.html'),'utf8');
const shots=process.env.P12_FRAMING_SHOTS;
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
  // Compare pixels in the unobstructed band of the client viewer, not the UI.
  const metrics=await page.evaluate(steps=>{
    const canvas=document.querySelector('canvas'),ctx=document.createElement('canvas').getContext('2d');
    ctx.canvas.width=canvas.width;ctx.canvas.height=canvas.height;
    const buttons=document.querySelectorAll('button[aria-pressed]');
    function read(i){
      buttons[i].click();
      ctx.drawImage(canvas,0,0);
      return ctx.getImageData(0,0,canvas.width,canvas.height).data;
    }
    function measure(){
      const a=read(0),b=read(2);
      document.querySelector('input[type=range]').value=50;
      buttons[1].click();
      const top=Math.ceil(document.querySelector('header').getBoundingClientRect().bottom);
      const bottom=Math.floor(document.querySelector('footer').getBoundingClientRect().top);
      const count=[0,0],total=[0,0];
      for(let y=top;y<bottom;y++)for(let x=0;x<canvas.width;x++){
        if(Math.abs(x-canvas.width/2)<2)continue;
        const i=(y*canvas.width+x)*4,side=Number(x>=canvas.width/2);
        total[side]++;
        // Proxy for visible change, not a segmentation mask.
        if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>=60)count[side]++;
      }
      return count.map((n,i)=>Number((100*n/total[i]).toFixed(2)));
    }
    function down(n){
      for(let i=0;i<n;i++)canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));
      return measure();
    }
    const start=measure(),tilt=down(5);
    window.frame360(133);
    const seam=measure(),seamTilt=down(steps);
    window.frame360(297);
    // Approximate the embedded project's yaw -1.42 and pitch -0.67 within 0.01 rad.
    const embedded=down(3);
    const proposed=down(steps-3);
    return {start,tilt,seam,seamTilt,embedded,proposed};
  },require('./floor_profile.cjs')(project));
  console.log(project,width,JSON.stringify(metrics));
  for (const pair of Object.values(metrics)) assert(pair.every(Number.isFinite));
  // Fixture-only guard. Each half must show a meaningful change above controls.
  assert(Math.min(...metrics.proposed)>20);
  assert(Math.min(...metrics.seamTilt)>20);
  if(shots)await page.screenshot({path:path.join(shots,project+'-'+width+'.png')});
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
