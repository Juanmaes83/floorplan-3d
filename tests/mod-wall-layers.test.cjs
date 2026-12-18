const {test}=require('node:test'),assert=require('node:assert/strict');
const F=require('./op07/fixtures.cjs'),Core=require('../js/project-core.js'),Q=require('../js/quantity-core.js');
const vm=require('node:vm'),fs=require('node:fs');
const sandbox={window:{FloorPlanCore:Core,FloorPlanWallGeometry:require('../js/wall-geometry-core.js')}};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/mod-inspector.js'),'utf8'),sandbox);
const {revised}=sandbox.window.RubikModInspector;
const key='x-rubik-wall-layers';
test('MOD-07 · curved sloped wall, opening, JSON roundtrip and unchanged measurements',()=>{
 const {project,wall}=F.curved(F.base(),{heightEndMm:2400});
 project.extensions={...project.extensions,'x-other':{keep:true}};
 const before=JSON.stringify(project),parts=[{name:'A',mm:10},{name:'B',mm:wall.thicknessMm-10}];
 const profiles=sandbox.window.RubikModInspector.profile(wall,parts);
 assert.ok(profiles[0].length>4);assert.deepEqual(profiles[0].at(-1),profiles[1][0]);
 const next=JSON.parse(JSON.stringify(revised(project,wall.id,parts)));
 Core.validate(next);assert.equal(JSON.stringify(project),before);
 assert.deepEqual(next.extensions[key].records[0].layers,parts);assert.ok(next.extensions['x-other'].keep);
 assert.deepEqual(Q.wall(next,wall.id),Q.wall(project,wall.id));
 assert.ok(Q.wall(next,wall.id).quantities.faceOpeningAreaM2>0);
 assert.ok(Core.geometry(next).walls.filter(r=>r.id===wall.id).length>1);
});
test('MOD-07 · invalid layers and unknown extension versions cannot replace a specification',()=>{
 const {project,wall}=F.curved(F.base());
 for(const mm of [NaN,Infinity,-5,0,wall.thicknessMm+1])assert.equal(revised(project,wall.id,[{name:'A',mm}]),null);
 project.extensions={[key]:{version:2,records:[]}};
 assert.equal(revised(project,wall.id,[{name:'A',mm:wall.thicknessMm}]),null);
});

test('MOD-08 · optional height metadata requires an intact DXF',async()=>{
 const p=Core.initial(),DxfParser=require('../vendor/dxf-parser/dxf-parser.js');
 const read=text=>require('../js/plan-intake.js').dxfFromText(text,{parse:s=>new DxfParser().parseSync(s)});
 const w=p.walls.find(w=>w.status!=='demolished');w.heightMm=2711;
 const text=await require('../js/dxf-export.js').exportLevel(p,{preserveHeights:true});
 assert.ok((await read(text)).project.walls.some(w=>w.heightMm===2711));
 const changed=await read(text.replace('RUBIK-HEIGHT-MM 2711','RUBIK-HEIGHT-MM 9999'));
 assert.ok(changed.report.editedRubik);assert.ok(!changed.project.walls.some(w=>w.heightMm===9999));
});

test('MOD-07 · net takeoff excludes invalid thickness and unknown quantities',()=>{
 const {takeoff}=sandbox.window.RubikModInspector;
 const layers=[{name:'A',mm:100},{name:'B',mm:20}];
 assert.equal(takeoff(layers,120,8).reduce((v,l)=>v+l.estimatedM3,0).toFixed(3),'0.960');
 assert.equal(takeoff(layers,120,0)[0].estimatedM3,0);
 assert.equal(takeoff(layers,119,8),null);
 for(const q of [null,NaN,-1,Infinity])assert.equal(takeoff(layers,120,q),null);
});

test('MOD-07 · curved layer volumes follow radii and conserve net volume with a sloped opening',()=>{
 const {project,wall}=F.curved(F.base(),{heightEndMm:2400});
 const parts=['A','B'].map(name=>({name,mm:wall.thicknessMm/2}));
 const net=Q.wall(project,wall.id).quantities.faceNetAreaM2;
 const [a,b]=sandbox.window.RubikModInspector.layerVolumes(project,wall,parts,net);
 assert.ok(Math.abs(a.netM2-b.netM2)>0.001);
 assert.ok(Math.abs(a.estimatedM3+b.estimatedM3-net*wall.thicknessMm/1000)<1e-6);
});

test('MOD-07 · volumes match independent polygon areas for a constant height curved wall',()=>{
 const {project,wall}=F.curved(F.base());
 project.openings=[];
 delete wall.heightEndMm;
 const parts=[{name:'A',mm:20},{name:'B',mm:wall.thicknessMm-20}];
 const I=sandbox.window.RubikModInspector;
 const volumes=I.layerVolumes(project,wall,parts,Q.wall(project,wall.id).quantities.faceNetAreaM2);
 I.profile(wall,parts).forEach((poly,i)=>{
  const area=Math.abs(poly.reduce((v,p,j)=>{
   const q=poly[(j+1)%poly.length];
   return v+p.x*q.y-q.x*p.y;
  },0))/2;
  assert.ok(Math.abs(volumes[i].estimatedM3-area*wall.heightMm/1e9)<1e-7);
 });
});

test('MOD-07 · straight door and two layers leave a clear opening and exact solid volume',()=>{
 const w={id:'w',start:{x:0,y:0},end:{x:4000,y:0},heightMm:3000,thicknessMm:120};
 const p={openings:[{wallId:'w',offsetMm:1000,widthMm:900,sillHeightMm:0,heightMm:2000,kind:'door'}]};
 const layers=[{name:'A',mm:100},{name:'B',mm:20}];
 const cells=sandbox.window.RubikModInspector.cells(p,w,layers);
 assert.equal(cells.length,6);
 let volume=0;
 for(const {vertices:v} of cells){
  if(v[0][0]===1000)assert.equal(v[0][2],2000);
  volume+=(v[2][0]-v[0][0])*(v[0][1]-v[1][1])*(v[4][2]-v[0][2]);
 }
 assert.equal(volume,(4000*3000-900*2000)*120);
 p.openings[0].widthMm=5000;
 assert.equal(sandbox.window.RubikModInspector.cells(p,w,layers).length,0);
});

test('MOD-07 · cross joint counted once, layer rates and door clearances',()=>{
 const {cells,jointTakeoff}=sandbox.window.RubikModInspector;
 const a={id:'a',start:{x:0,y:0},end:{x:4000,y:0},thicknessMm:200,heightMm:3000};
 const b={...a,id:'b',start:{x:2000,y:-2000},end:{x:2000,y:2000}};
 const p={walls:[a,b],openings:[]},parts=[{name:'A',mm:100,eurM3:100},{name:'B',mm:100}];
 const take=w=>jointTakeoff(p,w,parts,cells(p,w,parts)).layers;
 assert.equal(take(a)[0].netEUR,120);
 assert.equal(take(b)[0].netEUR,114);
 assert.equal(take(b)[1].netEUR,null);
 p.openings.push({wallId:'a',kind:'door',offsetMm:1500,widthMm:1000,sillHeightMm:0,heightMm:2000});
 assert.equal(take(b)[0].netEUR,118);
});
