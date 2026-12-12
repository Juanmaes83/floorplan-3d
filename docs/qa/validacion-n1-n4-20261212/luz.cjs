const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');
(async()=>{
const root=process.cwd(),server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep))throw Error();const data=fs.readFileSync(f);res.setHeader('content-type',f.endsWith('html')?'text/html':'text/javascript');res.end(data)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/labs/render-alta-calidad/index.html');await page.waitForFunction(()=>window.RubikRenderLab);
const file=path.resolve('inputs/salon-roble.glb');
await page.locator('#glb').setInputFiles(file);
await page.waitForFunction(()=>!document.querySelector('#captura').disabled);
await page.locator('#captura').click();
await page.waitForFunction(()=>RubikRenderLab.bench?.renderer.info.render.calls>0);
const result=await page.evaluate(async()=>{
const {Lab,bench}=RubikRenderLab,bytes=await document.querySelector('#glb').files[0].arrayBuffer();
const manual=bench.capture(),manualLight=bench.renderer.domElement.width;
const scene=await Lab.openScene(bytes),view=JSON.parse(scene.extras.rubik_view);
const shots=[];
for(const v of [{},view]){
 const b=Lab.createBench({width:640,height:360,view:v});await b.load(bytes);const px=b.capture().pixels;
 let n=0;for(let i=0;i<px.length;i+=4) if(px[i]!==manual.pixels[i]||px[i+1]!==manual.pixels[i+1]||px[i+2]!==manual.pixels[i+2])n++;
 shots.push(n);b.dispose()
}return {width:manualLight,pixels:manual.pixels.length/4,diffNeutral:shots[0],diffDeclared:shots[1]}
}); console.log(result); if(result.diffDeclared!==0 || result.diffNeutral===0) throw Error('Manual GLB did not retain the declared lighting');
}finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
