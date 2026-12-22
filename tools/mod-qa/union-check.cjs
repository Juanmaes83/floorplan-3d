const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
global.window={FloorPlanCore:require('../../js/project-core.js'),FloorPlanWallGeometry:require('../../js/wall-geometry-core.js')};
vm.runInNewContext(fs.readFileSync(require.resolve('../../js/mod-inspector.js'),'utf8'),{window});
// Materialize VM arrays in the WASM binding's realm.
const cells=window.RubikModInspector.cells;
window.RubikModInspector.cells=(...args)=>structuredClone(cells(...args));
(async()=>{
 const {wallUnion}=await import('../../js/wall-union.mjs');
 const a={id:'a',start:{x:0,y:0},end:{x:4000,y:0},thicknessMm:200,heightMm:3000};
 const b={...a,id:'b',start:{x:2000,y:-2000},end:{x:2000,y:2000}};
 const door={wallId:'a',kind:'door',offsetMm:1500,widthMm:1000,sillHeightMm:0,heightMm:2000};
 const arc={...a,curve:{control:{x:2000,y:1000}},heightEndMm:2400};
 for(const [walls,openings,expected] of [
  [[{...a,heightEndMm:2000},b],[],4.3],
  [[b,{...a,heightEndMm:2000}],[],4.3],
  [[{...a,heightEndMm:2000},b],[door],3.98],
  [[{...a,heightEndMm:2000},{...a,id:'reverse',heightMm:2000,heightEndMm:3000}],[],2.2],
  [[arc],[]],[[arc,b],[door]],[[b,arc],[door]],[[{...arc,heightEndMm:3600},b],[]],
  [[a,b],[],4.68],[[b,a],[],4.68],[[a,b],[door],4.36],
  [[a,{...b,status:'demolished'}],[door],2],
  [[{...a,heightEndMm:2000}],[],2],
  [[a,{...a,id:'c'}],[],2.4]
 ]){
  const result=await wallUnion({walls,openings});
  const target=expected??result.volumeM3;
  assert.ok(Math.abs(result.volumeM3-target)<1e-7,String(result.volumeM3));
  let total=0;
  for(const w of walls.filter(w=>w.status!=='demolished')){
   const p={walls,openings},layers=[{name:'A',mm:100,eurM3:100},{name:'B',mm:100,eurM3:100}];
   const inspector=window.RubikModInspector;
   const take=inspector.jointTakeoff(p,w,layers,inspector.cells(p,w,layers));
   for(const l of take.layers){
    total+=l.volumeM3;assert.equal(l.netEUR,Math.round(l.volumeM3*10000)/100);
   }
  }
  assert.ok(Math.abs(total-target)<1e-7,String(total));
  console.log('PASS',target);
 }
 await assert.rejects(wallUnion({walls:[],openings:[]}));
})();
