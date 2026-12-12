const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');
(async()=>{
const root=process.cwd(),server=http.createServer((req,res)=>{try{let f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep))throw Error();const data=fs.readFileSync(f);res.setHeader('content-type',f.endsWith('html')?'text/html':'text/javascript');res.end(data)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/labs/render-alta-calidad/index.html');await page.waitForFunction(()=>window.RubikRenderLab);
for(const wood of ['roble','nogal'])for(let width of [1280,1280,1920,2560,3840]){
let height=width*9/16, name='128s-'+wood+'-'+width+'x'+height, save=!fs.existsSync(name+'.png');
let result=await page.evaluate(async({width,height,save,wood})=>{
const {Lab,Prueba}=RubikRenderLab,g={view:await (await fetch('/inputs/informe.json')).json(),bytes:await (await fetch('/inputs/salon-'+wood+'.glb')).arrayBuffer()},b=Lab.createBench({width,height,view:g.view}),gl=b.renderer.getContext(),gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
if(!gpu.includes('5070 Ti'))throw Error(gpu);
let start=performance.now(),loaded=await b.load(g.bytes),cap=b.capture(),t=performance.now(),p=[];
const tr=await b.trace({samples:128,usefulSamples:16,sync:true,onProgress:v=>p.push(Math.round(v.ms))});
const end=performance.now(),noise=[Lab.noise(tr.usefulPixels,width,height),Lab.noise(tr.pixels,width,height)];
if(tr.samples!==128||gl.isContextLost()||!noise[1])throw Error('invalid render');
return {wood,width,height,gpu,meshes:loaded.meshes,capture:cap.ms,first:p[0],s16:tr.usefulMs,s128:tr.totalMs,withPNG:end-t,all:end-start,noise,progress:p,after:b.dispose(),png:save?tr.dataURL:null};
},{width,height,save,wood});
if(save){let buf=Buffer.from(result.png.split(',')[1],'base64');if(buf.readUInt32BE(16)!==width||buf.readUInt32BE(20)!==height)throw Error('dimensions');fs.writeFileSync(name+'.png',buf)}
delete result.png;result.chrome=browser.version();fs.appendFileSync('alta.jsonl',JSON.stringify(result)+'\n');console.log(name,result.s16,result.s128)
}
}finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
