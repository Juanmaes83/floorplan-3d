const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{const p=await b.newPage({locale:"es-ES",viewport:{width:1440,height:900}});p.setDefaultTimeout(20000);
await p.goto(process.env.MOD_URL||'http://127.0.0.1:8147/');await p.click('#welcomeHeroPrimary');
await p.click('[data-view="3d"]');await p.waitForFunction(()=>FloorPlanApp.viewMode==='3d');
const canvas=p.locator('#view3d canvas').first(),box=await canvas.boundingBox(),sel=()=>p.evaluate(()=>ui.sel),pose=()=>p.evaluate(()=>JSON.stringify(View3D.rememberOrbit()));
const orig=await pose();let pos,id;
for(let x of [.43,.52,.62,.35]){for(let y of [.42,.55,.65,.36]){pos={x:box.x+x*box.width,y:box.y+y*box.height};await p.mouse.click(pos.x,pos.y);id=await sel();if(id)break;}if(id)break;}
assert.ok(id);console.log('selected',id);
const out=process.env.CUT_DIR||'output/xyz';require('fs').mkdirSync(out,{recursive:true});
for(const axis of ['Y','X','Z']){
 await p.click('#modelCut summary');await p.selectOption('#modelCut select',axis);
 for(const flip of [false,true]){
  if(flip)await p.click('#flipCut');
  const hits=[];
  for(const key of ['Home','End']){
   await p.press('#modelCut input',key);await p.waitForTimeout(450);
   await p.mouse.click(pos.x,pos.y);hits.push((await sel())?.id===id.id);
   await p.screenshot({path:out+'/'+axis+'-'+flip+'-'+key+'.png'});
  }
  console.log(axis,flip,hits);assert.notEqual(hits[0],hits[1]);
 }
 await p.click('#flipCut');await p.click('#stopCut');await p.waitForTimeout(450);await p.mouse.click(pos.x,pos.y);
 assert.deepEqual(await sel(),id);assert.equal(await pose(),orig);
}
}finally{await b.close()}})()
