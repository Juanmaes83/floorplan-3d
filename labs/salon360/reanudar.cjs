'use strict';
// Local fixture only. Run with a generated example MP4 larger than 5 MiB.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {startLab}=require('./original-http.cjs');
const {CHUNK,hash}=require('./original.cjs');
(async()=>{
 const file=process.argv[2],bytes=fs.readFileSync(file);
 assert.ok(bytes.length>5*CHUNK);
 const lab=await startLab();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME});
  const owner=lab.session(),buyer=lab.session();
  const {url}=lab.reserve(owner,buyer,{bytes:bytes.length,sha256:hash(bytes)});
  const client=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true,extraHTTPHeaders:{authorization:buyer}});
  const read=()=>client.request.get(url);
  assert.equal((await client.request.get(url+'/upload')).status(),404);
  assert.equal((await client.request.get(url+'/client')).status(),404);
  const puts=[];
  async function open(width){
   const page=await browser.newPage({viewport:{width,height:844},extraHTTPHeaders:{authorization:owner}});
   page.setDefaultTimeout(12000);
   page.on('request',req=>{if(req.method()==='PUT')puts.push(Number(req.url().split('/').pop()))});
   await page.goto(url+'/upload');
   await page.waitForFunction(()=>!document.querySelector('input').disabled);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   return page;
  }
  const first=await open(1440);
  // Drop the acknowledgement after the server has committed part five.
  await first.route(url+'/4',async route=>{
   assert.equal((await route.fetch()).status(),200);
   await route.abort('connectionreset');
  });
  await first.locator('input').setInputFiles(file);
  await first.locator('button').click();
  await first.getByText(/Subida interrumpida/).waitFor();
  await first.close();
  assert.equal((await read()).status(),404);
  const resumed=await open(390);
  await resumed.getByText(/^5 de /).waitFor();
  const wrong=Buffer.from(bytes);wrong[10]^=1;
  await resumed.locator('input').setInputFiles({name:'other.mp4',mimeType:'video/mp4',buffer:wrong});
  await resumed.locator('button').click();
  await resumed.getByText(/no coincide/).waitFor();
  assert.equal(puts.length,5);
  await resumed.locator('input').setInputFiles(file);
  await resumed.locator('button').click();
  await resumed.getByText(/Original verificado/).waitFor();
  assert.deepEqual(puts,Array.from({length:Math.ceil(bytes.length/CHUNK)},(_,i)=>i));
  const result=await read();
  assert.equal(result.status(),200);
  assert.ok((await result.body()).equals(bytes));
  const mobile=await client.newPage();
  mobile.setDefaultTimeout(10000);
  const downloads=[];
  mobile.on('download',d=>downloads.push(d));
  await mobile.goto(url+'/client');
  await mobile.getByText(/Disponible hasta/).waitFor();
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const visitor=await browser.newContext();
  for(const path of ['/client','/info',''])assert.equal((await visitor.request.get(url+path)).status(),404);
  await visitor.close();
  await mobile.route(url,route=>route.fulfill({contentType:'video/mp4',body:wrong}),{times:1});
  await mobile.locator('button').tap();
  await mobile.getByText(/No se ha guardado/).waitFor();
  assert.equal(downloads.length,0);
  const [download]=await Promise.all([mobile.waitForEvent('download'),mobile.locator('button').tap()]);
  assert.equal(download.suggestedFilename(),'RUBIK.mp4');
  assert.ok(fs.readFileSync(await download.path()).equals(bytes));
  await mobile.getByText(/Archivo verificado/).waitFor();
  assert.equal((await resumed.request.delete(url)).status(),204);
  await mobile.locator('button').tap();
  await mobile.getByText(/Solicita un nuevo enlace/).waitFor();
  assert.equal(await mobile.locator('button').isDisabled(),true);
  assert.equal(downloads.length,1);
  assert.equal((await client.request.get(url+'/info')).status(),404);
  assert.equal((await client.request.get(url+'/client')).status(),404);
  assert.equal((await read()).status(),404);
  console.log('OK',puts.length,bytes.length,hash(bytes));
 }finally{await browser?.close();await lab.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
