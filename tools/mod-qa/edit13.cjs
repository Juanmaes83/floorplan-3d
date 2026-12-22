const kit=require('../../tests/ux07/kit.cjs');
(async()=>{const {base,browser,stop}=await kit.start();try{
 for(const width of [1440,390,844]){
 const page=await browser.newPage({viewport:{width,height:width===844?390:900},hasTouch:width<1000});await page.addInitScript(()=>window.RUBIK_OP07_STATE='active');await page.goto(base);await page.waitForFunction(()=>window.FloorPlanIntake);
 console.log(width,await page.evaluate(async()=>{
 const W=await import('/vendor/web-ifc/web-ifc-api.js'),api=new W.IfcAPI();api.SetWasmPath(location.origin+'/vendor/web-ifc/',true);await api.Init();
 const result=[];
 for(const file of ['shapes','sloped1','window']){
 const bytes=new Uint8Array(await(await fetch('/output/'+file+'.ifc')).arrayBuffer());
 const model=FloorPlanIntake.ifcExtract(api,W,bytes);
 const {project:p}=FloorPlanIntake.ifcToProject(model);
 const expect=(value,key)=>{if(!value)throw Error(file+' '+key)};
 const wall=p.walls.find(w=>w.curve);
 expect(wall&&wall.curve.control.y-wall.start.y===1000,'control');
 if(file==='shapes')expect(p.walls.some(w=>w.heightEndMm===2000),'slope');
 else{
  const o=p.openings[0];
  expect(o.wallId===wall.id&&o.offsetMm===1500&&o.widthMm===1000,'opening');
  expect(file==='window'?o.sillHeightMm===900&&o.kind==='window':o.kind==='door'&&wall.heightEndMm===2400,'profile');
 }
 wall.curve.control.y+=100;
 FloorPlanCore.validate(p);
 const out=RubikIfcExport([{name:'Edited',project:p,elevationMm:0,offsetMm:{x:0,y:0}}]);
 const copy=FloorPlanIntake.ifcToProject(FloorPlanIntake.ifcExtract(api,W,new TextEncoder().encode(out))).project;
 const edited=copy.walls.find(w=>w.curve);
 expect(edited&&edited.curve.control.y-edited.start.y===1100,'edited curve');
 expect(copy.openings.length===p.openings.length&&copy.openings.every(o=>o.wallId===edited.id&&o.offsetMm===1500&&o.widthMm===1000),'second import');
 window.RUBIK_OP07_STATE='integrated';
 const fallback=FloorPlanIntake.ifcToProject(model);
 expect(fallback.report.approximateShapes&&!fallback.project.walls.some(w=>w.curve),'release fallback');
 window.RUBIK_OP07_STATE='active';
 result.push(file+' PASS');
 }
 return JSON.stringify(result);
 }));await page.close();}}finally{await stop()}})()
