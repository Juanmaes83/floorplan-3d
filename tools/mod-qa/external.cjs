const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const data=require('../../docs/contracts/examples/floorplan-project-v1.example.json');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({locale:'es-ES'});p.setDefaultTimeout(12000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeExample');
 await p.waitForFunction(()=>window.FloorPlanAssetUI?.entries?.length);
 data.objects=[data.objects[1]];delete data.objects[0].assetRef;
 data.objects[0].roomId=data.rooms[0].id;delete data.sourceImages;data.scale={confidence:'estimated',method:'template'};
 await p.evaluate(x=>FloorPlanApp.importProject(x),data);
 await p.locator('#gFurn [data-fid]').dispatchEvent('pointerdown',{button:0,pointerId:1,clientX:200,clientY:200});
 const asset=await p.evaluate(()=>FloorPlanAssetUI.entries.find(e=>e.catalog==='immersphere-asset-lab'&&e.dimensionsKind==='model-geometry').id);
 const response=p.waitForResponse(r=>r.url().endsWith('.glb')&&r.ok());
 await p.selectOption('#fAsset',asset);
 await p.click('button[data-view="3d"]');await response;
 await p.waitForTimeout(2800);
 const snapshot=()=>p.evaluate(()=>JSON.stringify(project)),before=await snapshot();
 assert.equal(JSON.parse(before).objects[0].assetRef.assetId,asset);
 await p.click('#modelCut summary');fs.mkdirSync('output/external',{recursive:true});
 for(const axis of ['X','Y','Z']){
 await p.selectOption('#modelCut select',axis);
 const shots=[];
 for(const suffix of ['a','b']){
 await p.waitForTimeout(450);
 shots.push(await p.locator('#view3d canvas').first().screenshot({path:'output/external/'+axis+suffix+'.png'}));
 await p.click('#flipCut');
 }
 assert.ok(!shots[0].equals(shots[1]));console.log('PASS',asset,axis);
 }
 await p.click('#stopCut');assert.equal(before===await snapshot(),true);assert.deepEqual(errors,[]);
 }finally{await b.close();}
})();
