'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../js/finish-takeoff-core.js');
const D=require('../js/budget-draft-core.js');
const B=require('../js/budget-core.js');
const {project}=require('./fixtures/finish-takeoff.cjs');
const labels={title:'Presupuesto',floor:'Pavimento',skirting:'Rodapié bruto',netSkirting:'Rodapié neto',joints:'Juntas',
  paint:'Pintura',door:'Puerta',slidingDoor:'Corredera',window:'Ventana',tariff:'Tarifa',newWalls:'Muros',demolition:'Demolición',
  chapters:{floors:'Pavimentos',walls:'Paredes',partitions:'Tabiques',carpentry:'Carpintería'}};
const adhesive={id:'recipe-adhesive',name:'Adhesivo',unit:'kg',rate:4.5,waste:10,pack:25};

test('net skirting uses floor openings by room and counts a threshold once',()=>{
  const p=project();
  p.openings.push({...p.openings[0],id:'opn_duplicate',offsetMm:800,widthMm:300});
  const result=F.calculate(p);
  assert.deepEqual(result.skirting,{grossM:26.4,deductedM:3.3,netM:23.1,unresolvedM:0,unknownRooms:[],complete:true,status:'estimated'});
  assert.equal(result.joints.totalM,1.2);
  assert.equal(result.joints.complete,true);
  assert.ok(result.joints.rows.every(row=>row.wallId==='wal_middle' && row.roomIds.length===2));
  assert.equal(result.floorMaterials.find(m=>m.materialId==='mat_antislip').areaM2,10.64);
  p.rooms[1].floorMaterialId='mat_wood';
  assert.equal(F.calculate(p).joints.totalM,0);
});

test('open seam requires a shared edge with opposite interiors and no standing wall',()=>{
  const p=project();
  const partition=p.walls.pop();
  p.openings=p.openings.filter(o=>o.wallId!=='wal_middle');
  assert.equal(F.calculate({...p,walls:[...p.walls,partition]}).joints.totalM,0);
  p.rooms[0].polygon.forEach(q=>{if(q.x===3900)q.x=4000;});
  p.rooms[1].polygon.forEach(q=>{if(q.x===4100)q.x=4000;});
  assert.equal(F.calculate(p).joints.totalM,2.8);
  assert.equal(F.calculate(p).skirting.netM,20.3);
  assert.equal(F.calculate(p).skirting.complete,true);
  assert.equal(F.calculate({...p,walls:[...p.walls,partition]}).joints.totalM,0);
  p.rooms[1].polygon.forEach(q=>{if(q.x===4000)q.x=3900;});
  const crossed=F.calculate(p);
  assert.equal(crossed.skirting.complete,false);
  assert.equal(crossed.joints.totalM,0);
  assert.ok(crossed.floorMaterials.every(x=>!x.complete));
});

test('partial and invalid geometry are identified before a budget replacement',()=>{
  const p=project();
  assert.equal(F.calculate(p).skirting.complete,true);
  p.walls=p.walls.filter(w=>w.id!=='wal_bottom');
  assert.equal(F.calculate(p).skirting.complete,false);
  assert.equal(F.calculate(p).skirting.unresolvedM,7.6);
  p.openings[0].widthMm=4000;
  assert.equal(F.calculate(p).joints.complete,false);
});

test('recipes round by pack with dimensions and do not round an exact pack up',()=>{
  assert.deepEqual(F.purchase(adhesive,24),{base:108,required:118.8,packages:5,purchased:125});
  assert.deepEqual(F.purchase({id:'recipe-floor',name:'Tarima',unit:'m2',rate:1,waste:7,pack:2.2},36),
    {base:36,required:38.52,packages:18,purchased:39.6});
  assert.equal(F.purchase({...adhesive,rate:2.5,waste:0,pack:20},24).packages,3);
  assert.equal(F.purchase({...adhesive,rate:1,waste:0,pack:0.1},0.3).packages,3);
  assert.throws(()=>F.purchase({...adhesive,pack:0},24));
});

test('opt-in keeps skirting prices and anchors purchase prices to the pack',()=>{
  const p=project(), prev=D.draft(p,{labels}).budget;
  const before=prev.items.find(i=>i.id==='skirting');
  assert.equal(before.quantity.value,26.4);
  const own=B.markReviewed({...before,unitPrice:10,priceSource:{type:'manual',label:'Tarifa'}},{reviewedAt:'2026-12-02T00:00:00Z'});
  prev.items=prev.items.map(i=>i.id===own.id?own:i);
  p.extensions={[F.KEY]:{version:1,projectId:p.id,net:true,joints:true,purchases:[{materialId:'mat_antislip',recipe:adhesive}]}};
  const replaced=D.draft(p,{previous:prev,labels});
  const skirting=replaced.budget.items.find(i=>i.id==='skirting');
  assert.equal(skirting.quantity.value,23.1);
  assert.equal(skirting.unitPrice,10);
  assert.equal(skirting.wastePercent,5);
  assert.equal(skirting.review.status,'unreviewed');
  assert.equal(replaced.budget.items.find(i=>i.id==='finish:joints').quantity.value,1.2);
  const packKey=F.itemKey('mat_antislip',adhesive);
  const packs=replaced.budget.items.find(i=>i.id===packKey);
  assert.equal(packs.quantity.value,3);
  assert.equal(packs.quantity.unit,'unit');
  assert.equal(packs.wastePercent,0);
  assert.equal(packs.quantity.source.ref.purchase.purchased,75);
  packs.unitPrice=16; packs.priceSource={type:'manual',label:'Saco de 25 kg'};
  p.extensions[F.KEY].purchases[0].recipe={...adhesive,rate:2};
  const revisedPack=D.draft(p,{previous:replaced.budget,labels}).budget.items.find(i=>i.id===packKey);
  assert.equal(revisedPack.quantity.value,1);
  assert.equal(revisedPack.unitPrice,16);
  assert.equal(revisedPack.review.status,'unreviewed');
  p.extensions[F.KEY].purchases[0].recipe={...adhesive,pack:20};
  assert.equal(D.draft(p,{previous:replaced.budget,labels}).budget.items.find(i=>i.id.startsWith('finish:recipe:')).unitPrice,null);
  p.walls=p.walls.filter(w=>w.id!=='wal_bottom');
  const pending=D.draft(p,{previous:replaced.budget,labels}).budget.items.find(i=>i.id==='skirting');
  assert.equal(pending.quantity.status,'unavailable');
  assert.equal(pending.quantity.value,null);
  assert.equal(pending.unitPrice,10);
});
