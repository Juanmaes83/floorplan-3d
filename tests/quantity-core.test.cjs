const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const S=require('../js/surface-core.js'),Q=require('../js/quantity-core.js');
const close=(a,b,e=1e-9)=>assert.ok(a===b||Math.abs(a-b)<e,`${a} ≈ ${b}`);
function wall(id,start,end,{heightMm=2800,thicknessMm=200,status='existing',surfaceMaterialId}={}){return {id,start,end,thicknessMm,heightMm,structure:'partition',status,...(surfaceMaterialId?{surfaceMaterialId}:{})};}
function room(id,polygon,{counted=true,material='mat_floor'}={}){return {id,name:id,polygon,floorMaterialId:material,countsTowardArea:counted};}
function project(confidence='real'){
 const p={schema:'rubik-sota.floorplan-project',schemaVersion:'1.7.0',scale:{confidence},rooms:[],walls:[],openings:[]};
 p.walls=[
  wall('wal_top',{x:0,y:0},{x:4000,y:0},{surfaceMaterialId:'mat_wall'}),
  wall('wal_right',{x:4000,y:0},{x:4000,y:3000},{surfaceMaterialId:'mat_wall'}),
  wall('wal_bottom',{x:4000,y:3000},{x:0,y:3000},{surfaceMaterialId:'mat_wall'}),
  wall('wal_left',{x:0,y:3000},{x:0,y:0},{surfaceMaterialId:'mat_wall'})
 ];
 p.rooms=[room('rom_main',[{x:100,y:100},{x:3900,y:100},{x:3900,y:2900},{x:100,y:2900}])];
 p.openings=[
  {id:'opn_window',wallId:'wal_top',kind:'window',offsetMm:1400,widthMm:1200,heightMm:1200,sillHeightMm:900},
  {id:'opn_door',wallId:'wal_bottom',kind:'door',offsetMm:1000,widthMm:900,heightMm:2100,sillHeightMm:0}
 ];return p;
}

test('browser export uses its own global and requires the surface metrics global',()=>{
 const context={FloorPlanSurfaceMetrics:S};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/quantity-core.js'),'utf8'),context);
 assert.equal(typeof context.FloorPlanQuantities.room,'function');assert.equal(context.FloorPlanQuantities.STATUS.join(','),'measured,estimated,unavailable');
});

test('floor area is exactly the existing SurfaceMetrics result',()=>{
 const p=project(),q=Q.level(p),s=S.level(p);close(q.quantities.floor.areaM2,s.areaM2);close(q.rooms[0].floor.areaM2,s.rooms[0].areaM2);assert.equal(q.rooms[0].floor.source,'FloorPlanSurfaceMetrics');
});

test('measured, estimated and pending follow the existing scale semantics',()=>{
 for(const [confidence,status]of [['real','measured'],['estimated','estimated'],['pending','estimated']]){const q=Q.level(project(confidence));assert.equal(q.rooms[0].floor.status,status);assert.equal(q.rooms[0].perimeter.status,status);assert.equal(q.walls[0].status,status);}
});

test('room interior perimeter is derived from polygon and does not deduct openings',()=>{
 const r=Q.room(project(),'rom_main');close(r.perimeter.lengthM,13.2);assert.equal(r.perimeter.openingDeduction,'none');assert.equal(r.perimeter.complete,true);
});

test('wall physical quantities preserve one face and both faces explicitly',()=>{
 const w=Q.wall(project(),'wal_top');close(w.quantities.lengthM,4);close(w.quantities.heightM,2.8);close(w.quantities.faceGrossAreaM2,11.2);close(w.quantities.faceOpeningAreaM2,1.44);close(w.quantities.faceNetAreaM2,9.76);close(w.quantities.wallSurfaceGrossAreaM2,22.4);close(w.quantities.wallSurfaceOpeningAreaM2,2.88);close(w.quantities.wallSurfaceNetAreaM2,19.52);assert.equal(w.complete,true);
});

test('known zero opening area is zero, never confused with unknown',()=>{
 const p=project();p.openings=[];const w=Q.wall(p,'wal_top');assert.equal(w.quantities.faceOpeningAreaM2,0);close(w.quantities.faceNetAreaM2,w.quantities.faceGrossAreaM2);
});

test('invalid wall height makes wall area unavailable instead of zero',()=>{
 const p=project();delete p.walls[0].heightMm;const w=Q.wall(p,'wal_top');assert.equal(w.status,'unavailable');assert.equal(w.quantities.faceGrossAreaM2,null);assert.equal(w.reason,'invalid-wall-geometry');
});

test('incomplete opening geometry keeps gross area but makes opening/net unavailable',()=>{
 const p=project();delete p.openings[0].heightMm;const w=Q.wall(p,'wal_top');close(w.quantities.faceGrossAreaM2,11.2);assert.equal(w.quantities.faceOpeningAreaM2,null);assert.equal(w.quantities.faceNetAreaM2,null);assert.equal(w.complete,false);assert.deepEqual(w.openings.invalid,['opn_window']);
});

test('overlapping persisted openings use union area rather than double subtraction',()=>{
 const p=project();p.openings=[{id:'a',wallId:'wal_top',kind:'window',offsetMm:1000,widthMm:1000,heightMm:1000,sillHeightMm:500},{id:'b',wallId:'wal_top',kind:'window',offsetMm:1500,widthMm:1000,heightMm:1000,sillHeightMm:500}];
 const w=Q.wall(p,'wal_top');close(w.quantities.faceOpeningAreaM2,1.5);close(w.quantities.faceNetAreaM2,9.7);
});

test('room wall faces are calculated only for geometrically demonstrated wall-face overlaps',()=>{
 const r=Q.room(project(),'rom_main');assert.equal(r.wallFaces.status,'measured');assert.equal(r.wallFaces.associationComplete,true);assert.equal(r.wallFaces.openingsComplete,true);close(r.wallFaces.matchedBoundaryM,13.2);close(r.wallFaces.missingBoundaryM,0);close(r.wallFaces.grossAreaM2,36.96);close(r.wallFaces.openingAreaM2,3.33);close(r.wallFaces.netAreaM2,33.63);assert.equal(r.wallFaces.segments.length,4);
});

test('partial room-wall association returns a subtotal and marks the missing boundary',()=>{
 const p=project();p.walls=p.walls.slice(0,1);p.openings=p.openings.filter(o=>o.wallId==='wal_top');const r=Q.room(p,'rom_main');assert.equal(r.wallFaces.status,'measured');assert.equal(r.wallFaces.complete,false);assert.equal(r.wallFaces.associationComplete,false);close(r.wallFaces.matchedBoundaryM,3.8);close(r.wallFaces.missingBoundaryM,9.4);assert.equal(r.wallFaces.reason,'partial-room-wall-association');
});

test('room with no demonstrable wall relation reports wall-face area unavailable',()=>{
 const p=project();p.walls=p.walls.map(w=>({...w,start:{x:w.start.x+50000,y:w.start.y},end:{x:w.end.x+50000,y:w.end.y}}));p.openings=[];const r=Q.room(p,'rom_main');assert.equal(r.wallFaces.status,'unavailable');assert.equal(r.wallFaces.grossAreaM2,null);assert.equal(r.wallFaces.reason,'room-wall-association-not-demonstrable');
});

test('shared physical wall becomes one face for each adjacent room without duplicating the wall entity',()=>{
 const p={schemaVersion:'1.7.0',scale:{confidence:'real'},walls:[wall('wal_shared',{x:4000,y:0},{x:4000,y:3000})],openings:[],rooms:[room('rom_a',[{x:100,y:100},{x:3900,y:100},{x:3900,y:2900},{x:100,y:2900}]),room('rom_b',[{x:4100,y:100},{x:7900,y:100},{x:7900,y:2900},{x:4100,y:2900}])]};
 const q=Q.level(p);assert.equal(q.walls.length,1);for(const r of q.rooms){assert.equal(r.wallFaces.segments.length,1);close(r.wallFaces.segments[0].lengthM,2.8);close(r.wallFaces.grossAreaM2,7.84);assert.equal(r.wallFaces.complete,false);}assert.notEqual(q.rooms[0].wallFaces.segments[0].face,q.rooms[1].wallFaces.segments[0].face);
});

test('ambiguous overlapping physical walls do not produce a confident room-face total',()=>{
 const p=project();p.walls.push({...p.walls[0],id:'wal_top_duplicate'});const r=Q.room(p,'rom_main');assert.equal(r.wallFaces.status,'unavailable');assert.equal(r.wallFaces.reason,'ambiguous-wall-face-association');assert.equal(r.wallFaces.netAreaM2,null);
});

test('excluded room keeps its floor quantity but only SurfaceMetrics floor total excludes it',()=>{
 const p=project();p.rooms.push(room('rom_ex',[{x:5000,y:0},{x:6000,y:0},{x:6000,y:1000},{x:5000,y:1000}],{counted:false,material:'mat_tile'}));const q=Q.level(p);close(q.rooms.find(r=>r.id==='rom_ex').floor.areaM2,1);close(q.quantities.floor.areaM2,10.64);assert.deepEqual(q.quantities.floor.excluded,['rom_ex']);assert.equal(q.quantities.floorMaterials.find(x=>x.materialId==='mat_tile').areaM2,1);
});

test('unusable floor polygon is unavailable rather than 0 and makes floor subtotal incomplete',()=>{
 const p=project();p.rooms.push(room('rom_bad',[{x:0,y:0},{x:1000,y:0},{x:2000,y:0}]));const q=Q.level(p);const bad=q.rooms.find(r=>r.id==='rom_bad');assert.equal(bad.floor.areaM2,null);assert.equal(bad.floor.status,'unavailable');assert.equal(q.quantities.floor.complete,false);assert.ok(q.quantities.floor.missing.includes('rom_bad'));
});

test('opening counts are direct document quantities by kind',()=>{
 const counts=Q.level(project()).quantities.openings;assert.equal(counts.total,2);assert.equal(counts.byKind.window,1);assert.equal(counts.byKind.door,1);assert.equal(counts.byKind['sliding-door'],0);assert.equal(counts.unit,'unit');
});

test('wall lifecycle totals stay separate for existing, new and demolished walls',()=>{
 const p=project();p.walls[1].status='new';p.walls[2].status='demolished';const q=Q.level(p).quantities.wallsByStatus;assert.equal(q.existing.count,2);assert.equal(q.new.count,1);assert.equal(q.demolished.count,1);close(q.demolished.wallLength.value,4);
});

test('floor material areas are derived without hiding excluded rooms',()=>{
 const p=project();p.rooms.push(room('rom_second',[{x:5000,y:0},{x:7000,y:0},{x:7000,y:2000},{x:5000,y:2000}],{counted:false,material:'mat_floor'}));const m=Q.level(p).quantities.floorMaterials.find(x=>x.materialId==='mat_floor');close(m.areaM2,14.64);assert.equal(m.complete,true);assert.deepEqual(m.roomIds.sort(),['rom_main','rom_second']);
});

test('N-level home keeps order and aggregates mixed measured/estimated quantities',()=>{
 const a=project('real'),b=project('estimated');b.rooms[0].polygon=[{x:100,y:100},{x:2100,y:100},{x:2100,y:2100},{x:100,y:2100}];const building={levels:[{id:'lvl_b',name:'B',order:2,project:b},{id:'lvl_a',name:'A',order:1,project:a}]};const q=Q.home(building);assert.deepEqual(q.levels.map(l=>l.levelId),['lvl_a','lvl_b']);assert.equal(q.status,'estimated');close(q.quantities.floor.areaM2,14.64);assert.equal(q.quantities.openings.total,4);assert.equal(q.quantities.walls.count,8);
});

test('single project home is one level',()=>{const q=Q.home(project());assert.equal(q.levels.length,1);close(q.quantities.floor.areaM2,10.64);});

test('legacy and future V1-like inputs are read without mutation or version changes',()=>{
 for(const version of ['1.0.0','1.99.0']){const p=project();p.schemaVersion=version;p.futureField={kept:true};const before=JSON.stringify(p);Q.home(p);assert.equal(JSON.stringify(p),before);assert.equal(p.schemaVersion,version);}
});

test('quantity engine never mutates its source object',()=>{const p=project(),before=JSON.stringify(p);Q.level(p);Q.room(p,'rom_main');Q.wall(p,'wal_top');assert.equal(JSON.stringify(p),before);});

test('invalid inputs and unknown IDs fail explicitly instead of fabricating quantities',()=>{
 assert.throws(()=>Q.level(null),TypeError);assert.throws(()=>Q.home({}),TypeError);const p=project();assert.throws(()=>Q.room(p,'rom_missing'),RangeError);assert.throws(()=>Q.wall(p,'wal_missing'),RangeError);
});

test('quantity API keeps professional units numeric and unformatted',()=>{const q=Q.level(project());assert.equal(typeof q.quantities.floor.areaM2,'number');assert.equal(q.quantities.walls.wallLength.unit,'m');assert.equal(q.quantities.walls.faceNetArea.unit,'m2');assert.equal(q.quantities.openings.unit,'unit');});

test('room face with missing wall height is unavailable rather than fabricated',()=>{
 const p=project();delete p.walls[0].heightMm;const r=Q.room(p,'rom_main');const seg=r.wallFaces.segments.find(s=>s.wallId==='wal_top');assert.equal(seg.status,'unavailable');assert.equal(seg.grossAreaM2,null);assert.equal(r.wallFaces.complete,false);assert.equal(r.wallFaces.netAreaM2,null);assert.equal(r.wallFaces.reason,'invalid-wall-geometry');
});
test('Visit band · room intervals, overlapping openings and missing or unsupported data',()=>{
 const p=project(),id='rom_main',host='wal_top';
 const face=Q.room(p,id).wallFaces.segments.find(s=>s.wallId===host).face;
 const band=(a,b)=>Q.roomBand(p,id,host,face,a,b);
 const original=JSON.stringify(p);
 close(band(0,1200).grossAreaM2,4.56);
 close(band(0,1200).openingAreaM2,0.36);
 close(band(0,1200).netAreaM2,4.2);
 close(band(0,900).openingAreaM2,0);
 assert.equal(JSON.stringify(p),original);
 p.openings.push({...p.openings[0],id:'overlap',offsetMm:1500});
 close(band(0,1200).openingAreaM2,.39);
 assert.equal(Q.roomBand(p,id,host,-face,0,1200),null);
 for(const args of [[-1,2],[0,2801],[0,0],[2,1],[0,NaN]])assert.equal(band(...args),null);
 p.scale.confidence='estimated';assert.equal(band(0,1200),null);
 p.scale.confidence='real';p.walls[0].heightEndMm=2500;assert.equal(band(0,1200),null);
 delete p.walls[0].heightEndMm;p.openings[0].widthMm=9999;assert.equal(band(0,1200),null);
});
test('Band and both remainders conserve net and opening areas, including an exterior room',()=>{
 const p=project(),id='rom_main',host='wal_top';
 p.rooms[0].family='terrace';p.rooms[0].countsTowardArea=false;
 const s=Q.room(p,id).wallFaces.segments.find(v=>v.wallId===host);
 for(const [low,high] of [[0,2800],[0,900],[900,2100],[950.1,1300.7],[2100,2800]]){
   const b=Q.roomBand(p,id,host,s.face,low,high);
   close(b.faceNetM2,s.netAreaM2);
   const patches=Q.facePatches(p,id,host,s.face,null,[low,high]);
   assert.ok(patches.flat().every(([x,y])=>y===100&&x>=100&&x<=3900));
   close(patches.reduce((area,[a,b,c])=>area+Math.hypot(a[0]-b[0],a[1]-b[1])*(c[2]-b[2])/1e6,0),b.netAreaM2);
   close(b.netAreaM2+b.remainingNetM2,s.netAreaM2);
   close(b.below.netAreaM2+b.above.netAreaM2,b.remainingNetM2);
   close(b.openingAreaM2+b.below.openingAreaM2+b.above.openingAreaM2,s.openingAreaM2);
 }
 const b=Q.roomBand(p,id,host,s.face,950,1300);
 close(b.below.openingAreaM2,.06);close(b.openingAreaM2,.42);close(b.above.openingAreaM2,.96);
 close(Q.roomBand(p,id,host,s.face,0,2800).remainingNetM2,0);
});

test('Partial spans share a window exactly once and reject invalid bounds',()=>{
 const p=project(),id='rom_main',host='wal_top',face=Q.room(p,id).wallFaces.segments.find(v=>v.wallId===host).face;
 const span=x=>Q.roomBand(p,id,host,face,800,1500,x);
 for(const family of ['bedroom','terrace']){
  p.rooms[0].family=family;
  const left=span([0,1900]),right=span([1900,3800]);
  close(left.openingAreaM2,.36);close(right.openingAreaM2,.36);
  close(left.netAreaM2+right.netAreaM2,span().netAreaM2);
  close(left.netAreaM2+left.remainingNetM2,left.faceNetM2);
  close(left.after.netAreaM2,right.netAreaM2);
  for(const x of [null,[],[0],[1,1],[0,3801],[-1,500],[0,NaN]])assert.equal(span(x),null);
 }
});

test('Explicit bands reject overlap on solid wall but permit touching and shared voids',()=>{
 const p=project(),id='rom_main',host='wal_top',face=Q.room(p,id).wallFaces.segments.find(v=>v.wallId===host).face;
 const set=(...zones)=>Q.roomBandSet(p,id,host,face,zones);
 const a={low:900,high:2100,span:[0,2000]},b={...a,span:[1800,3800]};
 close(set(a,b).assignedM2,3.8*1.2-1.44);
 assert.equal(set({...a,low:800},{...b,low:800}).status,'overlap');
 assert.equal(set(a,a).assignedM2,null);
 assert.equal(set(a,{...a,span:null}),null);
 close(set({low:0,high:900},{low:900,high:2800}).remainingM2,0);
 p.scale.confidence='unknown';assert.equal(set(a,b),null);
});

test('B1 · interior and excluded terrace keep net area, adjoining zones and void boundaries',()=>{
 const p=project(),id='rom_main',r=p.rooms[0],z={x0:0,y0:0,x1:800,y1:800};
 const check=(...zones)=>Q.floorZones(p,id,zones);
 for(const family of ['bathroom','terrace']){
  r.family=family;r.countsTowardArea=family!=='terrace';
  const base=JSON.stringify(p);
  close(check(z).assignedM2,.64);close(check(z).remainingM2,10);
  close(check(z,{...z,x0:800,x1:3800}).assignedM2,3.04);
  close(check({x0:0,y0:0,x1:3800,y1:2800}).remainingM2,0);
  assert.equal(check(z,{...z,x0:799}).status,'overlap');
  for(const bad of [{x0:-1},{x1:0},{y1:2801},{x1:Infinity}])assert.equal(check({...z,...bad}),null);
  assert.equal(JSON.stringify(p),base);
 }
 p.scale.confidence='pending';assert.equal(check(z),null);p.scale.confidence='real';
 r.polygon=[[0,0],[1000,0],[1000,1000],[600,1000],[600,300],[400,300],[400,1000],[0,1000]].map(([x,y])=>({x,y}));
 assert.equal(check(z),null);
 assert.equal(check({...z,x1:400}).status,'ok');
 assert.equal(check({...z,x0:410,x1:590,y0:350}),null);
 r.polygon.reverse();assert.equal(check(z),null);
 r.polygon=[[0,0],[2000,1500],[1000,0],[0,1800]].map(([x,y])=>({x,y}));
 assert.equal(check(z),null);
});
