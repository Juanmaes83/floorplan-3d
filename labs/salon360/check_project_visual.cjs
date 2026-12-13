const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await require('playwright').chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
 try{
 for(const [w,h] of [[390,844],[844,390],[1280,720]]){
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000});
 await p.context().setOffline(true);
 await p.goto(require('node:url').pathToFileURL(process.argv[2]).href);
 await p.waitForSelector('body[data-ready=ok]',{timeout:8000});
 await p.screenshot({path:process.argv[3]+'-'+w+'.png'});
 const v=await p.evaluate(()=>{
 const c=document.querySelector('canvas'),ctx=document.createElement('canvas').getContext('2d');ctx.canvas.width=c.width;ctx.canvas.height=c.height;
 const buttons=document.querySelectorAll('button[aria-pressed]');
 function read(i){buttons[i].click();ctx.drawImage(c,0,0);return ctx.getImageData(0,0,c.width,c.height).data}
 const a=read(0),b=read(2);buttons[1].click();
 const low=Math.ceil(document.querySelector('header').getBoundingClientRect().bottom),high=Math.floor(document.querySelector('footer').getBoundingClientRect().top);
 const count=[0,0];for(let x=0;x<c.width;x++)for(let y=low;y<high;y++){
 let i=(y*c.width+x)*4;
 if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>=60)count[Number(x>=c.width/2)]++;}
 return count.map(n=>+(200*n/(c.width*(high-low))).toFixed(2))});
 if(!v.every(n=>n>10))throw Error('Insufficient material contrast at '+w);
 console.log(w,v);await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});