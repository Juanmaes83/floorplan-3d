'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {layout}=require('../js/roll-plan-core.js');
const pieces=[[1050,3100],[650,2500],[950,2300],[700,1700]].map(([width,length])=>({width,length}));
const model={width:2000,limit:20000,step:100,repeat:200,trim:25,pieces};

test('fixed direction, allowance, pattern repeat and purchasing increment',()=>{
  const plan=layout(model);
  assert.deepEqual(plan.bands.map(b=>[b.start,b.length,b.used,b.alignment]),[[0,3150,1800,0],[3200,2350,1750,50]]);
  assert.deepEqual(plan.bands.flatMap(b=>b.parts.map(p=>[p.id,p.x])),[[1,0],[2,1100],[3,0],[4,1000]]);
  assert.deepEqual([plan.cut,plan.purchase,plan.netArea,plan.purchaseArea,plan.difference],[5550,5600,8.255,11.2,2.945]);
});

test('plain material, a 33 m nominal roll and full roll constraint',()=>{
  assert.equal(layout({...model,limit:33000,repeat:0}).purchase,5500);
  assert.equal(layout({...model,limit:20000,step:20000}).purchase,20000);
  assert.throws(()=>layout({...model,limit:19999,step:20000}),/stock/);
});

test('stock check uses rounded purchase length, including at the boundary',()=>{
  assert.equal(layout({...model,limit:5600}).purchase,5600);
  assert.throws(()=>layout({...model,limit:5599}),/stock/);
  assert.throws(()=>layout({...model,width:1099}),/wide/);
  assert.equal(layout({...model,width:1100,pieces:pieces.slice(0,1)}).bands[0].used,1100);
  assert.throws(()=>layout({...model,pieces:[{width:2050,length:950}]}),/wide/);
  assert.throws(()=>layout({...model,step:0}),/dimensions/);
  assert.throws(()=>layout({...model,pieces:[{width:NaN,length:-1}]}),/dimensions/);
});
