const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
 const p=await b.newPage({locale:'es-ES'});p.setDefaultTimeout(9000);
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
 const fixture=await p.evaluate(()=>{
 const x=structuredClone(project),opening=x.openings.find(o=>o.widthMm<1500);
 x.objects=[];x.rooms=[];x.openings=[opening];opening.offsetMm=1000;
 const w=x.walls.find(v=>v.id===opening.wallId);
 Object.assign(w,{start:{x:0,y:0},end:{x:4000,y:3000},thicknessMm:120,heightMm:3000});
 x.walls=[w,{...w,id:'wal_mod_T',start:{x:3200,y:2400},end:{x:1700,y:4400}}];
 const metrics=()=>FloorPlanQuantities.wall(x,w).quantities;
 Core.validate(x);const before=metrics();w.thicknessMm=240;Core.validate(x);
 const after=metrics();
 if(before.faceNetAreaM2!==after.faceNetAreaM2||!(after.faceOpeningAreaM2>0)||after.faceGrossAreaM2!==15)throw Error(JSON.stringify({before,after}));
 return x;
 });
 await p.setInputFiles('#fileIn',{name:'geometry.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
 await p.waitForFunction(()=>project.walls.length===2);
 const state=()=>p.evaluate(()=>[project.id,project.openings,project.walls,FloorPlanQuantities.wall(project,project.walls[0]).quantities,FloorPlanBudgetUI.savedSnapshot()]);
 await p.evaluate(()=>{FloorPlanBudgetUI.commit(FloorPlanBudgetUI.current().budget);});
 const before=await state();assert.ok(before[4]);await p.reload();
 await p.waitForFunction(()=>window.FloorPlanApp?.project?.walls.length===2);
 assert.deepEqual(await state(),before);
 console.log('PASS',before[3]);
 }finally{await b.close();}
})();
