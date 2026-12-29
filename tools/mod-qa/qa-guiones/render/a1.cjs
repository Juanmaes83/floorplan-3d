const {boot,run,OUT}=require('./lib.cjs');
run(async()=>{const {page,w,stop}=await boot();
 console.log(await page.evaluate(()=>{const p=FloorPlanApp.project,d=document.querySelector('#modelCut');return JSON.stringify({app:Object.keys(FloorPlanApp),v3:Object.keys(View3D).join(),mats:p.materials.map(m=>[m.id,m.category,m.appearance]),walls:p.walls.length,room0:p.rooms[0],wall0:p.walls[0],obj0:p.objects[0],op:p.openings[0],lib:FloorPlanSurfaces.list?.().map?.(e=>[e.id,e.applications,e.repeatMm]),cut:d.getBoundingClientRect().toJSON(),vis:getComputedStyle(d).display,cutHidden:d.checkVisibility()})}));
 await page.screenshot({path:OUT+'/a1-2d.png'});
 console.log(w);await stop();});
