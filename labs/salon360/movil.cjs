const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROME});try{
const p=await b.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true});
await p.goto(require('url').pathToFileURL(process.cwd()+'/Salon360.html').href);
await p.waitForSelector('body[data-ready=ok]');
const data=await p.evaluate(async()=>{
const c=document.querySelector('canvas'),ctx=document.createElement('canvas').getContext('2d');ctx.canvas.width=c.width;ctx.canvas.height=c.height;
function pixels(i){window.frame360(i);document.querySelectorAll("button")[0].click();ctx.drawImage(c,0,0);return ctx.getImageData(0,0,c.width,c.height).data}
const a=pixels(0),d=pixels(600),e=pixels(599);
const diff=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
return [diff(a,d),document.documentElement.scrollWidth,innerWidth]});
console.log(data);assert(data[0]<0.1&&data[1]<=data[2]);
await p.getByText('Nogal',{exact:true}).tap();await p.getByText('Roble',{exact:true}).tap();
const cd=await p.context().newCDPSession(p);
const shot=()=>p.locator('canvas').screenshot();const a=await shot();
for(const [type,x] of [['touchStart',70],['touchMove',210],['touchEnd',0]])await cd.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:260}]:[]});
assert(!(await shot()).equals(a));console.log('touch OK');
}finally{await b.close()}})()
