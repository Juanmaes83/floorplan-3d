const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{for(const side of ['1','-1']){
const p=await b.newPage({viewport:{width:1440,height:900},locale:'es-ES'});p.setDefaultTimeout(18000);p.on('pageerror',console.error);p.on('dialog',d=>d.accept());
await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');await p.click('#paletteWall');await p.check('#modChain');await p.selectOption('#modSide',side);await p.fill('#modWidth','120');
await p.click('#plan',{position:{x:140,y:410}});await p.click('button[data-view="3d"]');
await p.waitForFunction(()=>FloorPlanApp.viewMode==='3d');
await p.click('button[data-view="2d"]');
await p.waitForFunction(()=>FloorPlanApp.viewMode==='2d');
await p.waitForSelector('#modLength');
assert.equal(await p.inputValue('#modSide'),side);
const n=await p.evaluate(()=>project.walls.length);
for(const [l,a] of [[4,0],[3,side==='1'?270:90],[4,180],[3,side==='1'?90:270]]){
await p.fill('#modLength',String(l));await p.fill('#modAngle',String(a));await p.press('#modAngle','Enter');}
const r=await p.evaluate(()=>[project.walls.length,project.rooms.at(-1).polygon]);assert.equal(r[0],n+4);assert.equal(Math.round(Math.abs(r[1].reduce((s,a,i)=>{const b=r[1][(i+1)%4];return s+a.x*b.y-a.y*b.x},0))/2),12000000);
await p.click('#paletteWallDone');await p.click('#undo');assert.equal(await p.evaluate(()=>project.walls.length),n+3);await p.click('#redo');assert.equal(await p.evaluate(()=>project.walls.length),n+4);
}}finally{await b.close()}})()
