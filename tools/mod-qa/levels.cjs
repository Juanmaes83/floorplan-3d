const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {building}=require('../../tests/fixtures/building-fixture.cjs').build();
(async()=>{
 const b=await chromium.launch();
 try{
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
 const p=await b.newPage({viewport:{width,height},locale:'es-ES',hasTouch:width<1000});
 p.setDefaultTimeout(7500);p.on('pageerror',e=>console.log(e.message));
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
 await p.setInputFiles('#fileIn',{name:'edificio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(building))});
 await p.waitForFunction(()=>library.activeLevelId()?.includes('fixture'));
 const state=await p.evaluate(()=>{
 const initial=library.activeLevelId(),other=library.building().levels.find(l=>l.id!==initial).id;
 const go=id=>FloorPlanBuildingUI.selectLevel(id);
 const ids=()=>Array.from(RubikViews.wallSelection());
 const walls=project.walls.slice(0,3).map(w=>w.id);
 for(const id of walls)RubikViews.wallSelection().add(id);
 RubikViews.markWalls();
 select({kind:'wall',id:walls[0]});
 const start=project.id,write=storage.setItem;
 let blocked;
 try{storage.setItem=()=>{throw Error('QA quota')};go(other);blocked=library.activeLevelId()===initial&&start===project.id&&ids().length===3;}
 finally{storage.setItem=write;}
 go(other);const isolated=library.activeLevelId()===other&&!ids().length;
 RubikViews.wallSelection().add(project.walls[0].id);
 go(initial);const restored=JSON.stringify(ids())===JSON.stringify(walls)&&ui.sel?.id===walls[0];
 return {blocked,isolated,restored};
 });
 console.log(width,state);assert.ok(Object.values(state).every(Boolean));
 await p.close();
 }
 }finally{await b.close();}
})();
