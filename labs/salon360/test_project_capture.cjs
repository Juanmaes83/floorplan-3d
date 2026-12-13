'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {prepare}=require('./project_capture.cjs');
const core=require('../../js/project-core.js');
const raw=v=>Buffer.from(JSON.stringify(v));
const example=()=>structuredClone(require('../../docs/contracts/examples/floorplan-project-v1.example.json'));

test('native studio keeps geometry but strips plan, measurements and app metadata',()=>{
  const studio=example();
  for(const item of studio.objects)delete item.assetRef;
  const input=raw(studio);
  const scene=prepare(input,'rom_living');
  assert.deepEqual(scene.walls,studio.walls);
  assert.deepEqual(scene.objects,studio.objects);
  assert.deepEqual(scene.rooms,studio.rooms);
  assert.deepEqual(scene.sourceImages,[]);
  assert.deepEqual(scene.measurements,[]);
  assert.equal(scene.app,undefined);
  assert.deepEqual(input,raw(studio));
});
test('select a real room identifier rather than a fixed living room',()=>{
  const input=raw(core.initial());
  assert(prepare(input,'rom_kitchen').rooms.some(r=>r.id==='rom_kitchen'));
  assert.throws(()=>prepare(input,'rom_missing'),/existing room/);
});
test('reject referenced assets and external scene inputs',()=>{
  assert.throws(()=>prepare(raw(example()),'rom_living'),/asset/);
  for(const input of [Buffer.alloc(0),Buffer.alloc(4194305),Buffer.from('glTF'),Buffer.from('PK'),raw({asset:{version:'2.0'}})])
    assert.throws(()=>prepare(input,'rom_living'));
});
test('reject scene outside pilot budget before opening the editor',()=>{
  const p=core.initial();
  p.rooms=Array(81).fill(p.rooms[0]);
  assert.throws(()=>prepare(raw(p),'rom_living'),/limits/);
});

const {extract}=require('./project_level.cjs');
const villa=require('../../assets/delivery/examples/villa-linde.json');
test('level extraction strips location and retains native floor geometry',()=>{
  const bytes=raw(villa);
  for(const [i,room] of [[0,'rom_linde-b-10'],[1,'rom_linde-p-8']]){
    const level=villa.levels[i];
    const project=extract(bytes,level.id,room);
    assert.deepEqual(project.walls,level.project.walls);
    assert.deepEqual(project.rooms,level.project.rooms);
    assert.equal(project.site,undefined);
    assert.equal(project.levels,undefined);
    assert.equal(project.stairs,undefined);
  }
  assert.deepEqual(bytes,raw(villa));
});
test('reject other floor, missing level, outdoor room and invalid building',()=>{
  const input=raw(villa);
  assert.throws(()=>extract(input,villa.levels[1].id,'rom_linde-b-10'),/interior/);
  assert.throws(()=>extract(input,'missing','rom_linde-b-10'),/Missing/);
  const a=villa.levels[0];
  assert.throws(()=>extract(input,a.id,a.project.rooms.find(r=>r.family==='terrace').id),/interior/);
  assert.throws(()=>extract(raw(a.project),a.id,'rom_linde-b-10'));
});
