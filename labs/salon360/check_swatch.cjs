'use strict';
const kit=require('../../tests/ux07/kit.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function run(env,width,height){
  const mobile=width<1000;
  const page=await env.browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(env.base)?r.continue():r.abort());
  await page.goto(new URL('/salon360/',env.base).href);
  await page.waitForSelector('body[data-ready=ok]');
  const click=id=>page.locator('#'+id)[mobile?'tap':'click']();
  await click('own');
  for(const [id,value] of [['title','Estudio'],['first','Arcilla'],['second','Jade']])
    await page.locator('#'+id).fill(value);
  for(const [id,key] of [['a','wood'],['b','walnut']])
    await page.locator('#'+id).setInputFiles(path.join(__dirname,'furnished-qa','prj_swatch-mat_'+key+'.png'));
  await click('load');
  await page.locator('#custom').waitFor({state:'hidden'});
  await click('deliver');
  const pending=page.waitForEvent('download');
  await click('offline');
  const download=await pending;
  assert.match(download.suggestedFilename(),/\.html$/i);
  const file=(await download.path())+'.html';
  await download.saveAs(file);
  await page.context().setOffline(true);
  await page.unroute('**/*');
  try{await page.goto(pathToFileURL(file).href)}finally{await require('node:fs/promises').unlink(file)}
  await page.waitForSelector('body[data-ready=ok]');
  assert.equal(await page.locator('header small').innerText(),'Estudio');
  const choose=async name=>{
    await page.getByRole('button',{name,exact:true})[mobile?'tap':'click']();
    return page.locator('canvas').evaluate(c=>{window.onresize();return c.toDataURL()});
  };
  const clay=await choose('Arcilla');
  assert.equal(await choose('Jade')===clay,false);
  assert.equal(await choose('Arcilla')===clay,true);
  await choose('Comparar');
  await page.locator('canvas').press('ArrowDown');
  for(let i=0;i<8;i++)await page.locator('canvas').press('ArrowDown');
  if(process.env.P12_SWATCH_SHOTS)await page.screenshot({path:path.join(process.env.P12_SWATCH_SHOTS,'swatch-'+width+'.png')});
  assert.deepEqual(errors,[]);
  console.log('PASS offline',width);
  await page.close();
}
(async()=>{
  const env=await kit.start();
  try{for(const dims of [[1280,720],[390,844],[844,390]])await run(env,...dims)}
  finally{await env.stop()}
})().catch(e=>{console.error(e);process.exitCode=1});
