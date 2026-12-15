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
test('Private handoff · revision, identity, tampering, original bytes and notes-only floor',async()=>{
  const window={RubikSiteVisitCore:C};
  const source=require('node:fs').readFileSync(require.resolve('../js/site-visit-store.js'),'utf8');
  require('node:vm').runInNewContext(source,{window,crypto:require('node:crypto').webcrypto,Blob,TextDecoder,TextEncoder,atob,btoa});
  const {backup,restore}=window.RubikSiteVisitStore;
  const empty=C.read(undefined,key),note={id:'voice',zone:'inside',room:'QA',roomId:null,author:'QA',at:'2026-01-19T13:00:00Z',revision:'a',text:'',highlight:false,files:{audio:{id:'audio',blob:new Blob(['test'],{type:'audio/webm'})}}};
  const record=C.addNote(empty,note),{blob,code}=await backup(record,'a');
  const moved=await restore(blob,code,C.read(undefined,C.scope('new','floor')),'a');
  assert.equal(await moved.notes[0].files.audio.blob.text(),'test');
  await assert.rejects(restore(blob,code,empty,'b'),/packet/);
  await assert.rejects(restore(blob,code,C.read(undefined,C.scope('new','other')),'a'),/packet/);
  await assert.rejects(restore(blob,code,record,'a'),/packet/);
  const bytes=new Uint8Array(await blob.arrayBuffer());bytes[14]^=1;
  await assert.rejects(restore(new Blob([bytes]),code,empty,'a'),/packet/);
});
test('Inventory · missing, transcribed and stale dimensions are excluded and cells are escaped',()=>{
  const draft=sample();draft.values.width.checked=false;
  const item=store(draft).items[0];
  assert.equal(C.confirmed(item,'width','a'),'');
  assert.equal(C.confirmed(item,'height','a'),'13,5');
  assert.equal(C.confirmed(item,'height','b'),'');
  assert.match(C.csv([['=QA','x;"y']]),/"'=QA";"x;""y"/);
  assert.throws(()=>store({...sample(),wall:{kind:'wall',wallId:'w',face:1}}),/profile/);
  const linked=store({...sample(),roomId:'room',wall:{kind:'wall',wallId:'w',face:1},connections:'QA'});
  assert.throws(()=>store(sample(),linked),/reason/);
  assert.equal(store({...sample(),reason:'unlink'},linked).items[0].history[0].connections,'QA');
});

test('Partial wall selection keeps both limits or neither and never accepts a price',()=>{
 const ref={kind:'band',wallId:'wall',face:1,lowCm:'0',highCm:'120'};
 assert.equal(surfaces.valid(ref,'room'),true);
 for(const fields of [{startCm:'2'},{endCm:'12'},{startCm:'12',endCm:'2'},{startCm:'2',endCm:'12',price:5}]){
   assert.equal(surfaces.valid({...ref,...fields},'room'),false);
 }
 assert.equal(surfaces.valid({...ref,startCm:'2,5',endCm:'12'},'room'),true);
});

test('Wall groups retain separate slots across private transfer and reject mixed revisions',async()=>{
 const empty=C.read(undefined,key);
 let r=empty;
 for(const [i,id] of ['a','b','c','old','other'].entries()){
  r=C.addNote(r,{id,zone:'outside',room:'QA',roomId:'room',author:'QA',at:'2026-01-19T13:00:00Z',
    revision:id==='old'?'v0':'v1',text:'QA',highlight:false,files:{},
    surface:{kind:'band',wallId:'wall',face:id==='other'?-1:1,lowCm:String(i*10),highCm:String(i*10+10)}});
 }
 const a=C.saveBands(r,'A',['a','b']);
 const b=C.saveBands(a,'B',['b','c']);
 const replaced=C.saveBands(b,'A',['a','c']);
 assert.deepEqual(replaced.bandGroups,[{slot:'B',ids:['b','c']},{slot:'A',ids:['a','c']}]);
 assert.equal(a.bandGroups.length,1);
 for(const id of ['a','old','other','missing'])assert.throws(()=>C.saveBands(r,'A',['a',id]),/invalid/);
 assert.throws(()=>C.saveBands(r,'D',['a','b']),/invalid/);
 assert.throws(()=>C.read({...a,bandGroups:a.bandGroups.concat(a.bandGroups)},key),/invalid/);
 const window={RubikSiteVisitCore:C};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../js/site-visit-store.js'),'utf8'),
  {window,crypto:require('node:crypto').webcrypto,Blob,TextDecoder,TextEncoder,atob,btoa});
 const {backup,restore}=window.RubikSiteVisitStore;
 const {blob,code}=await backup(replaced,'v1');
 const moved=await restore(blob,code,empty,'v1');
 assert.deepEqual(JSON.parse(JSON.stringify(moved.bandGroups)),replaced.bandGroups);
});

test('B2 · a terrace finish reference only belongs to the selected note and excludes costs',()=>{
 let r=C.read(undefined,key);
 for(const [i,id] of ['panel','next','wc'].entries()){
  r=C.addNote(r,{id,zone:i===2?'inside':'outside',room:i===2?'WC':'Terraza',roomId:i===2?'wc':'terrace',author:'QA',at:'2026-01-19T13:00:00Z',
    revision:'v1',text:'QA',highlight:false,files:{},
    surface:{kind:'band',wallId:'wall',face:i===2?-1:1,lowCm:String(i*10),highCm:String(i*10+10)}});
 }
 r=C.saveBands(r,'A',['panel','next']);
 r=C.saveBands(r,'B',['next','panel']);
 const ref={studioId:'studio',catalogId:'catalog',revision:1,hash:'a'.repeat(64),productId:'panel',variantId:'a'};
 const linked=C.read(JSON.parse(JSON.stringify(C.linkProduct(r,'panel',ref,'v1'))),key);
 assert.deepEqual(linked.bandGroups,r.bandGroups);
 for(const n of linked.notes){
   if(n.id==='panel')assert.deepEqual(n.catalogRef,ref);
   else assert.deepEqual(n,r.notes.find(o=>o.id===n.id));
 }
 assert.throws(()=>C.linkProduct(r,'panel',ref,'v2'),/changed/);
 for(const fields of [{price:10},{variantId:''},{revision:0},{hash:'invalid'}])
  assert.throws(()=>C.linkProduct(r,'panel',{...ref,...fields},'v1'),/invalid/);
 assert.deepEqual(C.linkProduct(linked,'panel',null,'v1').notes,r.notes);
});

test('B4 quote CSV retains documented text and rejects ambiguous rows',()=>{
 assert.deepEqual(C.offerRows('\uFEFFcampo;valor\r\nissuer;\r\namount;"19,99"\r\nscope;"Retirada; sin transporte"'),[
  {id:'amount',value:'19,99'},{id:'scope',value:'Retirada; sin transporte'}
 ]);
 for(const body of ['issued;2026-02-31','amount;1\namount;2','unknown;importe','scope;"sin cierre','amount;']){
  assert.throws(()=>C.offerRows('campo;valor\n'+body),/invalid/);
 }
});

test('B4 quote PDF suggests only explicit fields with an unambiguous source page',()=>{
 assert.deepEqual(C.offerPdfRows([
  'Importe según oferta: 19,99\nEmisor de la oferta: Proveedor QA\nFecha de emisión: 2026-02-31',
  'Importe según oferta: 20,99\nDocumento de oferta: OF-QA-001'
 ]),[
  {id:'issuer',value:'Proveedor QA',page:1},
  {id:'offerRef',value:'OF-QA-001',page:2}
 ]);
});

test('B6 preserves separately measured and missing interventions against each archived revision',()=>{
 const S=require('../js/site-visit-surfaces.js'),Q=require('../js/quantity-core.js'),Core=require('../js/project-core.js');
 const project=Core.initial();project.scale.confidence='real';
 const ref={kind:'floorZone',use:'other',leftCm:'0',rightCm:'30',topCm:'0',bottomCm:'30'};
 const room=project.rooms.find(r=>Q.floorZones(project,r.id,[S.floorRect(ref)])?.status==='ok');
 assert.ok(room);
 const note={roomId:room.id,revision:'a',surface:ref};
 const [one]=S.compareInterventions({project,notes:[note,{...note}],revision:'a'},{project,notes:[note],revision:'b'},Q);
 assert.equal(one.before.area,0.09);
 assert.equal(one.after,null);
 const [both]=S.compareInterventions({project,notes:[note],revision:'a'},{project,notes:[{...note,revision:'b'}],revision:'b'},Q);
 assert.equal(both.after.area,0.09);
});
