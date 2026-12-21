const {chromium}=require('playwright'),fs=require('fs'),dir=process.env.MOBILE_EVIDENCE||'output/mobile7/',url=process.env.MOD_URL;
if(!url)throw Error('MOD_URL required');
fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{for(const [width,height] of [[844,390],[390,844],[1440,900],[960,600],[768,1024]]){
 const touch=width<1000,c=await b.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'es-ES',recordVideo:{dir,size:{width,height}}}),p=await c.newPage(),out=[];
 p.setDefaultTimeout(18000);
 p.on('pageerror',e=>out.push('ERROR '+e.message));p.on('response',r=>{if(r.status()>=400)out.push(r.status()+' '+r.url().split('?')[0])});
 p.on('dialog',d=>d.accept());
 const click=sel=>touch?p.locator(sel).first().tap():p.locator(sel).first().click();
 const shot=async label=>{await p.screenshot({path:dir+width+'-'+label+'.png'});out.push([label,await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)])};
 try{
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForSelector('#welcomeExample');await shot('home');await click('#welcomeExample');await p.waitForFunction(()=>window.FloorPlanApp?.project.rooms.length>0);
 await p.setInputFiles('#fileIn',process.env.QA_PROJECT||process.env.USERPROFILE+'/Downloads/RUBIK-QA-Vivienda-Reformas.json');
 await p.waitForFunction(()=>FloorPlanApp.project.name.includes('RUBIK QA'));await p.waitForTimeout(600);out.push(await p.evaluate(()=>[FloorPlanApp.project.rooms.length,FloorPlanApp.project.objects.length]));await shot('plan');
 await click('#assistantOpen');await shot('prompts');await click('#assistantSuggestions [data-suggestion]');await p.waitForFunction(()=>RubikAssistantUI.state.log.length>=2&&!RubikAssistantUI.state.pending);await shot('assistant');await p.evaluate(()=>RubikAssistantUI.close());
 await click('#viewSeg [data-view="3d"]');await p.waitForSelector('#view3d canvas');await p.waitForTimeout(3200);await shot('scene');
 const overlap=await p.evaluate(()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect(),h=rect('#hint3d');
  return ['#modelCut','#nav3d'].filter(s=>{const r=rect(s);return r.left<h.right&&h.left<r.right&&r.top<h.bottom&&h.top<r.bottom});
 });
 out.push({overlap});if(overlap.length||out.some(v=>Array.isArray(v)&&typeof v[0]==='string'&&v[1]>1))process.exitCode=1;
 if(width===390){
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(900);await shot('turned');
  await p.setViewportSize({width,height});await p.waitForTimeout(900);await shot('returned');
 }
 await click('#viewSeg [data-view="2d"]');await p.waitForFunction(()=>FloorPlanApp.viewMode==='2d');
 await click('#workArea-budget');await p.waitForTimeout(500);await shot('budget');
 await click('#workArea-deliver');await p.waitForTimeout(500);await shot('deliver');
 out.push('DONE')
 }catch(e){process.exitCode=1;out.push(e.message.slice(0,320));await shot('error').catch(()=>{})}finally{await c.close();fs.writeFileSync(dir+width+'.json',JSON.stringify(out));console.log(width,JSON.stringify(out))}}
}finally{await b.close()}})()
