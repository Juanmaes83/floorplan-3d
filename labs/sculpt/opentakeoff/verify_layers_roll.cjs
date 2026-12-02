'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {launch}=require('./verify_browser.cjs');
const out=process.env.RUBIK_SCULPT_EVIDENCE||path.join(os.tmpdir(),'rubik-sculpt-specific-'+process.pid);
const url=process.env.RUBIK_SCULPT_URL||'http://127.0.0.1:8765';
(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await launch();
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);await page.locator('#plan').selectOption('capas');
    await page.locator('#layersOpen').click();
    const canvas=page.locator('#layersCanvas');
    await canvas.waitFor();
    const pixel=(x,y)=>canvas.evaluate((c,[x,y])=>Array.from(c.getContext('2d').getImageData(x*1.5,y*1.5,1,1).data),[x,y]);
    const wall=await pixel(112,200),furniture=await pixel(170,200);
    assert.deepEqual(wall,[48,79,88,255]);assert.deepEqual(furniture,[175,100,54,255]);
    const switchGroup=async(name,checked)=>{
      const stamp=await canvas.getAttribute('data-rendered');
      await page.getByLabel(name,{exact:true}).setChecked(checked);
      await page.waitForFunction(old=>document.querySelector('#layersCanvas').dataset.rendered!==old,stamp);
    };
    await switchGroup('Mobiliario',false);
    assert.deepEqual(await pixel(112,200),wall);
    assert.deepEqual(await pixel(170,200),[255,255,255,255]);
    await page.screenshot({path:path.join(out,'solo-muros.png')});
    await switchGroup('Muros',false);await switchGroup('Mobiliario',true);
    assert.deepEqual(await pixel(112,200),[255,255,255,255]);
    assert.deepEqual(await pixel(170,200),furniture);
    await page.screenshot({path:path.join(out,'solo-mobiliario.png')});
    await page.locator('#layersDialog').getByRole('button',{name:'Cerrar'}).click();
    await page.locator('#plan').selectOption('rotado');await page.locator('#layersOpen').click();
    await page.locator('#layersStatus').getByText(/no contiene capas/).waitFor();
    await page.locator('#layersDialog').getByRole('button',{name:'Cerrar'}).click();
    await page.locator('#rollOpen').click();
    await page.locator('#rollTotal').getByText(/5,6 m lineales · 11,2 m²/).waitFor();
    await page.screenshot({path:path.join(out,'plan-rollo.png')});
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#rollDownload').click()]);
    const file=path.join(out,'plan-rollo.json');await download.saveAs(file);
    const data=JSON.parse(await fs.readFile(file,'utf8'));
    assert.equal(data.netAreaM2,8.255);assert.equal(data.purchaseAreaM2,11.2);assert.equal(data.differenceAreaM2,2.945);
    assert.deepEqual(data.bandLayout.map(b=>b.yMm),[0,3200]);
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(out,'resultado.json'),JSON.stringify({
      layers:['Muros','Mobiliario'],nativePdfGroups:true,independentPixels:true,noLayerFallback:true,
      rollPurchaseMetres:5.6,rollNetAreaM2:8.255,patternAligned:true,
      errors,
    },null,2));
    console.log('PASS visibilidad independiente por píxel, sin capas y plan de rollo verificable');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
