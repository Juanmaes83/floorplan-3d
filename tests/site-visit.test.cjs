'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../js/site-visit-core.js'),guide=require('../js/guide-core.js');
const key=C.scope('entry','floor');
const sample=()=>({id:'f',room:'Cocina',date:'2026-01-19',author:'QA',files:{},notes:'',reason:'',noOpening:false,
  values:Object.fromEntries(C.fields.map(name=>[name,{raw:'13,5',checked:true,source:'manual'}]))});
const store=(form,record=C.read(undefined,key),rev='a')=>C.save(record,form,rev,'2026-01-19T13:00:00Z');
test('SC · search keeps the physical survey distinct from virtual visits',()=>{
  for(const s of ['visita de obra','radiador','site visit report','radiators'])assert.equal(guide.resolve(s)[0].id,'siteVisit');
  assert.ok(!guide.resolve('visita 3D').some(i=>i.id==='siteVisit'));
});
test('SC · records, drafts and project identities are independent',()=>{
  assert.notEqual(C.scope('a|b','c'),C.scope('a','b|c'));
  const r=store(sample()),copy=structuredClone(r),next=store({...sample(),id:'g'},r);
  assert.deepEqual(copy,r);assert.equal(next.items.length,2);
  assert.throws(()=>C.read(next,'another'));assert.throws(()=>C.read({...next,version:99},key));
  assert.equal(C.read(next,key).current,'g');
  assert.equal(C.state(next.items[0],'a'),'verified');assert.equal(C.state(next.items[0],'b'),'stale');
});
test('SC · decimal comma, unit and missing values',()=>{
  assert.deepEqual(C.parseCm('13,5'),{raw:'13,5',unit:'cm',mm:135});
  assert.equal(C.parseCm('0.01').mm,0.1);
  assert.equal(C.parseCm(''),null);
  for(const x of ['0','00,00','-2','1e3','1.2.3','2 cm','0.001','—'])assert.throws(()=>C.parseCm(x));
  const f=sample();f.values.depth.raw='';
  const item=store(f).items[0];assert.equal(C.state(item,'a'),'draft');
  assert.deepEqual(item.values.depth,{raw:'',status:'pending'});
  f.noOpening=true;assert.equal(store(f).items[0].values.reveal.status,'na');
});
test('SC · revalidation requires a reason and keeps the previous source',()=>{
  const f=sample(),r=store(f);
  f.values.width.raw='14';f.values.width.checked=false;
  assert.throws(()=>store(f,r),/reason/);
  f.reason='Rectificación';const after=store(f,r).items[0];
  assert.equal(after.history[0].values.width.raw,'13,5');assert.equal(after.history[0].reason,f.reason);
  assert.equal(after.values.width.status,'entered');
  f.values.width.source='sketch';assert.throws(()=>store(f,r),/source/);
  f.files.sketch={id:'a'};
  const evidence=store(f,r);
  assert.equal(C.read(evidence,key).items[0].values.width.source,'sketch');
  assert.equal(evidence.items[0].values.width.evidenceId,'a');
  evidence.items[0].files.sketch={id:'b'};
  assert.throws(()=>C.read(evidence,key),/invalid/);
});
test('SC · rejects invalid dates, ambiguous records and unverified replacements',()=>{
  assert.throws(()=>store({...sample(),date:'2026-02-31'}),/date/);
  assert.throws(()=>store({...sample(),author:' '}),/required/);
  const r=store(sample());assert.throws(()=>store(sample(),r,'b'),/reason/);
  const bad=structuredClone(r);bad.items[0].values.width.mm=0;
  assert.throws(()=>C.read(bad,key),/invalid/);
});
test('SC · private observations are optional, scoped, validated and independent of measurements',()=>{
  const base=C.read(undefined,key);
  const note={id:'n',zone:'outside',room:'Patio',roomId:null,author:'QA',at:'2026-01-19T13:00:00Z',revision:'a',text:'Note',highlight:true,files:{}};
  const next=C.addNote(base,note);
  assert.equal(next.sequence,1);
  assert.deepEqual(next.items,[]);
  assert.equal(base.notes,undefined);
  assert.deepEqual(store(sample(),next).notes,[note]);
  for(const change of [{zone:''},{text:' '},{author:' '},{roomId:7},{at:'bad'},{files:{photo:{}}},{files:{audio:{}}}])
    assert.throws(()=>C.addNote(base,{...note,...change}),/invalid/);
  assert.throws(()=>C.addNote(next,note),/invalid/);
  assert.throws(()=>C.addNote(store(sample()),{...note,id:'f'}),/invalid/);
  assert.throws(()=>C.read(next,C.scope('other','floor')),/invalid/);
});
const surfaces=require('../js/site-visit-surfaces.js');
test('SC · a wall is identified by its room, host and side. Unknowns never borrow the floor area',()=>{
  const project={rooms:[{id:'room',floorMaterialId:'wood'}],walls:[{id:'wall',status:'existing'}]};
  const segment={status:'measured',wallId:'wall',face:-1,materialId:'tile',netAreaM2:4.7,complete:true};
  const faces={complete:true,associationComplete:true,openingsComplete:true,segments:[segment]};
  const q={room:()=>({wallFaces:faces,floor:{areaM2:8,status:'estimated'}})};
  const options=surfaces.targets(project,'room',q);
  assert.equal(options[0].area,null);
  assert.equal(options[1].area,4.7);assert.equal(options[1].materialId,'tile');
  assert.equal(surfaces.resolve(options,{kind:'wall',wallId:'wall',face:1}),undefined);
  assert.equal(surfaces.resolve(options,{kind:'detail',description:'Bath'}),undefined);
  assert.deepEqual(surfaces.targets(project,null,q),[]);
  assert.equal(surfaces.valid(options[1].ref,null),false);
  assert.equal(surfaces.valid({...options[1].ref,price:15},'room'),false);
  assert.equal(surfaces.valid({kind:'detail',description:' '},'room'),false);
  faces.openingsComplete=false;
  assert.equal(surfaces.targets(project,'room',q)[1].area,null);
  faces.segments.push(segment);
  assert.equal(surfaces.targets(project,'room',q).length,1);
  faces.segments.pop();project.walls[0].status='demolished';
  assert.equal(surfaces.targets(project,'room',q).length,1);
});
test('Inventory · legacy radiator, other description, exterior and source revisions',()=>{
  const legacy=store(sample());delete legacy.items[0].kind;
  assert.equal(C.profile(C.read(legacy,key).items[0]).kind,'radiator');
  assert.throws(()=>store({...sample(),kind:'other'}),/profile/);
  assert.throws(()=>store({...sample(),kind:'door',zone:'invalid'}),/profile/);
  const updated={...sample(),kind:'window',zone:'outside'};
  assert.throws(()=>store(updated,legacy),/reason/);
  const item=store({...updated,reason:'Rectificación'},legacy).items[0];
  assert.equal(item.history[0].kind,'radiator');
  assert.equal(item.kind,'window');assert.equal(item.zone,'outside');
  for(const s of ['inventario del estado actual','solicitud de oferta','site inventory'])assert.equal(guide.resolve(s)[0].id,'siteVisit');
});
