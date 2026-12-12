const fs=require('node:fs'),{chromium}=require('playwright'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
(async()=>{
let html=fs.readFileSync('visor.html','utf8');
for(const w of ['roble','nogal'])html=html.replace(w+'.jpg','data:image/jpeg;base64,'+fs.readFileSync(w+'.jpg').toString('base64'));
fs.writeFileSync('Salon360.html',html);
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
try{
for(const [width,height] of [[390,844],[2560,1440]]){
const page=await browser.newPage({viewport:{width,height}});
page.on('pageerror',console.error);
await page.goto(require('url').pathToFileURL(process.cwd()+'/Salon360.html').href);
await page.waitForSelector('body[data-ready=ok]');
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.screenshot({path:'visor-'+width+'.png'});
const snap=async()=>page.locator('canvas').screenshot();
const a=await snap();await page.getByText('Nogal',{exact:true}).click();assert(!(await snap()).equals(a));
await page.getByText('Comparar',{exact:true}).click();assert((await snap()).equals(a));
await page.locator('canvas').press('ArrowRight');assert(!(await snap()).equals(a));
console.log('OK',width);
if(width<1000)continue;
const proc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','salon.mp4'],{stdio:['pipe','inherit','inherit']});
const end=once(proc,'close');
for(let i=0;i<600;i++){
const jpg=await page.evaluate(i=>window.frame360(i),i);
if(!proc.stdin.write(Buffer.from(jpg.split(',')[1],'base64')))await once(proc.stdin,'drain');
if(i%100===0)console.log(i);
}
proc.stdin.end();assert.equal((await end)[0],0);
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
