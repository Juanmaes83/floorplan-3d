'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {createHash}=require('node:crypto');
const {launch}=require('./verify_browser.cjs');
const {align}=require('./stitch-core.js');
const out=process.env.RUBIK_SCULPT_EVIDENCE||path.join(os.tmpdir(),'rubik-sculpt-stitch-'+process.pid);
const url=process.env.RUBIK_SCULPT_URL||'http://127.0.0.1:8765';
const left=[[350*4/3,142*4/3],[350*4/3,322*4/3],[230*4/3,262*4/3]];
const right=left.map(([x,y])=>[.8*y,.8*(960-x)]);
const wrong=right.map(([x,y],i)=>i===2?[x+20,y]:[x,y]);
const exact=align(left,right);
assert.ok(exact.valid&&exact.residualPx<1e-8);
assert.ok(Math.abs(exact.scale-1.25)<1e-8);
assert.ok(Math.abs(exact.rotationDegrees-90)<1e-8);
assert.equal(align(left,wrong).valid,false);
assert.throws(()=>align(left,[[10,10],[12,12],[25,25]]),/Separa/);
assert.throws(()=>align(left,[right[0],right[1],right[1]]),/tercer punto/);

(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await launch();
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  async function pick(selector,point){
    const pane=page.locator(selector);await pane.scrollIntoViewIfNeeded();
    const [x,y]=await pane.evaluate((svg,point)=>{
      const p=new DOMPoint(...point).matrixTransform(svg.getScreenCTM());return [p.x,p.y];
    },point);
    await page.mouse.click(x,y);
  }
  async function pairs(second){
    for(let i=0;i<3;i++){await pick('#stitchLeft',left[i]);await pick('#stitchRight',second[i]);}
  }
  try{
    await page.goto(url);await page.locator('#stitchOpen').click();
    await page.locator('#stitchLeft image').waitFor();
    await pairs(wrong);
    assert.match(await page.locator('#stitchStatus').innerText(),/discrepa/);
    assert.equal(await page.locator('#stitchAccept').isDisabled(),true);
    assert.equal(await page.locator('#stitchSave').isDisabled(),true);
    assert.equal(await page.locator('#stitchImage').isDisabled(),true);
    await page.locator('#stitchReset').click();
    await pairs(right);
    assert.match(await page.locator('#stitchStatus').innerText(),/Error de control/);
    assert.equal(await page.locator('#stitchSave').isDisabled(),true);
    await page.locator('#stitchAccept').click();
    await page.locator('#stitchResult').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(out,'recortes-registrados.png')});
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#stitchSave').click()]);
    const file=path.join(out,'registro.json');await download.saveAs(file);
    const report=JSON.parse(await fs.readFile(file,'utf8'));
    assert.ok(report.residualPx<=3);
    assert.ok(Math.abs(report.scale-1.25)<.02);
    assert.ok(Math.abs(report.rotationDegrees-90)<1);
    assert.equal(report.source.sheet,'A-01');
    assert.equal(report.overlap,'reference-first');
    for(const source of [report.left,report.right]){
      const data=await (await page.request.get(new URL(source.url,url).href)).body();
      assert.equal(source.sha256,createHash('sha256').update(data).digest('hex'));
    }
    const [image]=await Promise.all([page.waitForEvent('download'),page.locator('#stitchImage').click()]);
    const imagePath=path.join(out,'vista-unida.png');await image.saveAs(imagePath);
    const png=await fs.readFile(imagePath);
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.ok(Math.abs(png.readUInt32BE(16)-960)<8&&Math.abs(png.readUInt32BE(20)-640)<8);
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(out,'resultado.json'),JSON.stringify({
      residualPx:report.residualPx,scale:report.scale,rotationDegrees:report.rotationDegrees,
      wrongControlRejected:true,exportNeedsConfirmation:true,sourceHashesVerified:true,imageExport:true,errors,
    },null,2));
    console.log('PASS registro visual, tercera referencia de control y huellas de recorte');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
