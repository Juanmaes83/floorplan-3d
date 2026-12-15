const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+req.url);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
 res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.json':'application/json'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader']});
 const p=await browser.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('http://127.0.0.1:'+server.address().port+'/labs/ruido-procedural/index.html');
 await p.waitForSelector('html[data-lab-ready]',{timeout:8000});
 const failedBake=await p.evaluate(async()=>{
  const {createBench}=await import('./banco.mjs'),bench=createBench();
  const close=ImageBitmap.prototype.close;
  let closed=0,failed=false;
  ImageBitmap.prototype.close=function(){closed++;return close.call(this);};
  try{
   try{await bench.compare('terrazzo',{size:0});}catch{failed=true;}
   return {failed,closed,textures:bench.memory().textures};
  }finally{ImageBitmap.prototype.close=close;bench.dispose();}
 });
 assert.deepEqual(failedBake,{failed:true,closed:1,textures:0});
 for(const width of [1280,390]){
  await p.setViewportSize({width,height:860});
  for(const detail of [false,true])for(const family of ['terrazzo','granite','marble','slate']){
   await p.locator('#detalle').setChecked(detail);
   await p.selectOption('#familia',family);
   await p.click('#comparar');
   await p.waitForFunction(f=>!RuidoLab.state.busy&&RuidoLab.state.last?.family===f,family,{timeout:10000});
   const r=await p.evaluate(async()=>{
    await Promise.all([...document.images].map(i=>i.decode()));
    const {memory,last:{normalDelta,roughnessDelta,detail,images,bakeMs,relief,gpuBytes}}=RuidoLab.state;
    return {normalDelta,roughnessDelta,detail,memory,bakeMs,relief,gpuBytes,distinct:new Set(Object.values(images)).size,overflow:document.documentElement.scrollWidth>innerWidth};
   });
   console.log(width,family,JSON.stringify(r));
   assert.equal(r.detail,detail);assert.ok(r.normalDelta>=0&&r.roughnessDelta>0);
   assert.equal(r.distinct,4); assert.equal(r.overflow,false);assert.equal(r.memory.textures,0);assert.ok(r.relief.noise>r.relief.today);assert.ok(r.gpuBytes<=4194304);
   if(process.env.LAB_OUT)await p.screenshot({path:path.join(process.env.LAB_OUT,family+'-'+width+(detail?'-detail':'')+'.png'),fullPage:true});
  }
 }
 assert.deepEqual(errors,[]);
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
