const fs=require('node:fs'),D='output/qa/man';fs.mkdirSync(D,{recursive:true});
exports.run=async(fn)=>{const kit=await require('../../tests/ux07/kit.cjs').start();
 const open=async(w,h,{touch=w<1200,example=true,scheme}={})=>{const ctx=await kit.browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,locale:'es-ES',acceptDownloads:true});
  await ctx.route('**/*',r=>r.request().url().startsWith(kit.base)||/^(blob|data):/.test(r.request().url())?r.continue():r.abort());
  const p=await ctx.newPage();p.errs=[];p.setDefaultTimeout(25000);p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',d=>{p.errs.push('nativo '+d.type()+': '+d.message());d.accept();});
  await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true] #welcomeExample');if(example){await p.locator('#welcomeExample').click({noWaitAfter:true});await p.waitForTimeout(900);}
  p.shot=n=>p.screenshot({path:`${D}/${n}.jpg`,type:'jpeg',quality:70});
  p.hit=sel=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).slice(0,3).map(e=>{const r=e.getBoundingClientRect(),pts=[[.5,.5],[.1,.5],[.9,.5]].map(([a,b])=>{const h=document.elementFromPoint(r.x+r.width*a,r.y+r.height*b);return h?(e.contains(h)?'ok':(h.id||h.tagName+'.'+h.className)):'fuera';});return {t:(e.innerText||e.id).trim().slice(0,30),x:[Math.round(r.left),Math.round(r.right)],y:[Math.round(r.top),Math.round(r.bottom)],pts};}),sel);
  return p;};
 try{await fn(open,kit);}catch(e){console.log('EXC',e.message.slice(0,400));}finally{setTimeout(()=>process.exit(0),4000).unref();await kit.stop();process.exit(0);}};
