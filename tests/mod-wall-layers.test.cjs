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
