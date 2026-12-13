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
  const divider=()=>page.getByRole('slider',{name:'Porcentaje de Arcilla',exact:true}).count();
  assert.equal(await divider(),1,'divider after import');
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
  assert.equal(await divider(),1,'offline divider');
  await page.evaluate(()=>{
    window.mock={calls:[],kind:'copy'};
    Object.defineProperties(navigator,{
      share:{get:()=>mock.kind==='cancel'?async data=>{
        mock.calls.push(['cancel',data.text]);
        throw new DOMException('Cancel','AbortError');
      }:undefined},
      clipboard:{value:{writeText:async text=>{
        mock.calls.push([mock.kind,text]);
        if(mock.kind==='denied')throw new Error('Denied');
        if(mock.kind==='pending')await new Promise(resolve=>mock.release=resolve);
      }}}
    });
  });
  const help=()=>page.locator('#help').innerText();
  const expected=name=>'RUBIK · Estudio · 360°. Prefiero '+name+'. Por favor, confirma el acabado antes de aplicarlo.';
  const clay=await choose('Arcilla');
  await click('reply');
  assert.match(await help(),/copiada/);
  assert.equal(await choose('Jade')===clay,false);
  assert.doesNotMatch(await help(),/copiada/);
  assert(await page.locator('#answer').isHidden());
  await page.evaluate(()=>mock.kind='cancel');
  await click('reply');
  assert.match(await help(),/cancelado/i);
  assert(await page.locator('#help').evaluate(el=>{
    const r=el.getBoundingClientRect(),f=el.parentElement.getBoundingClientRect();
    return r.height>0&&r.top>=f.top&&r.bottom<=f.bottom&&r.bottom<=innerHeight;
  }),'status clipped');
  if(process.env.P12_SWATCH_SHOTS)await page.screenshot({path:path.join(process.env.P12_SWATCH_SHOTS,'cancel-'+width+'.png')});
  assert.equal(await page.locator('#answer').inputValue(),expected('Jade'));
  assert.equal(await choose('Arcilla')===clay,true);
  await page.evaluate(()=>mock.kind='denied');
  await click('reply');
  assert.match(await help(),/manual/i);
  assert.equal(await page.locator('#answer').inputValue(),expected('Arcilla'));
  await page.evaluate(()=>mock.kind='pending');
  await click('reply');
  await choose('Jade');
  await page.evaluate(()=>mock.release());
  assert.doesNotMatch(await help(),/copiada/);
  assert.deepEqual(await page.evaluate(()=>mock.calls),[
    ['copy',expected('Arcilla')],['cancel',expected('Jade')],
    ['denied',expected('Arcilla')],['pending',expected('Arcilla')]
  ]);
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
