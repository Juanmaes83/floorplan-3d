const assert=require('node:assert/strict'),fs=require('fs');
global.window={FloorPlanCore:require('../../js/project-core'),FloorPlanWallGeometry:require('../../js/wall-geometry-core')};
require('../../js/ifc-export');
const a={id:'a',name:'Slope',start:{x:0,y:0},end:{x:4000,y:0},heightMm:3000,heightEndMm:2000,thicknessMm:200};
const b={...a,id:'b',name:'Curve',heightEndMm:3000,start:{x:0,y:5000},end:{x:4000,y:5000},curve:{control:{x:2000,y:6000}}};
const data=()=>window.RubikIfcExport([{name:'Ground',project:{walls:[a,b],openings:[]},elevationMm:0,offsetMm:{x:0,y:0}}]);
fs.writeFileSync('output/shapes.ifc',data());
const line=window.FloorPlanWallGeometry.centreline(b,window.FloorPlanCore.WALL_PATH);
fs.writeFileSync('output/curve.json',JSON.stringify(line));
b.heightEndMm=2400;
const door={id:'d',wallId:'b',kind:'door',offsetMm:1500,widthMm:1000,sillHeightMm:0,heightMm:2000};
for(const openings of [[],[door]]){
 const project={walls:[b],openings};
 fs.writeFileSync('output/sloped'+openings.length+'.ifc',window.RubikIfcExport([{name:'Ground',project,elevationMm:0,offsetMm:{x:0,y:0}}]));
}

b.heightEndMm=3000;
const win={...door,kind:'window',heightMm:1200,sillHeightMm:900};
const send=()=>window.RubikIfcExport([{name:'Ground',project:{walls:[b],openings:[win]},elevationMm:0,offsetMm:{x:0,y:0}}]);
fs.writeFileSync('output/window.ifc',send());
win.heightMm=4500;
assert.throws(send,/inválida/);
