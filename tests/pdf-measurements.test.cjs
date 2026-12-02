'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/pdf-measurements-core.js');
const B = require('../js/budget-core.js');
const D = require('../js/budget-draft-core.js');
const P = require('../js/budget-presentation.js');
const X = require('../js/bc3-budget-core.js');
const Bridge = require('../js/budget-cost-bridge.js');
const project = require('../js/reference-project.js');
const fixture = require('./fixtures/bc3/rubik-qa-sintetico.cjs');

const labels = {
  title:'Presupuesto', floor:'Pavimento', skirting:'Rodapié', paint:'Pintura', newWalls:'Tabique nuevo',
  demolition:'Demolición', door:'Puerta de paso', slidingDoor:'Corredera', window:'Ventana',
  tariff:'Tarifa', pdfChapter:'Mediciones PDF',
  chapters:{floors:'Pavimentos', walls:'Muros', partitions:'Tabiques', carpentry:'Carpintería'},
};
const hash = 'a'.repeat(64), another = 'b'.repeat(64);
const references = {primary:{points:[[10,10],[110,10]],metres:4},check:{points:[[10,10],[10,85]],metres:3}};
const square = [[10,10],[110,10],[110,85],[10,85]];
const hole = [[35,35],[60,35],[60,60],[35,60]];
const raw = {hash,page:1,rotation:0,size:[200,150],...references,kind:'area',points:square,holes:[hole]};
const makeLedger = () => {
  const ledger = M.read(project);
  M.addRevision(ledger,{hash,pages:3,name:'expediente-r1.pdf'});
  M.addRevision(ledger,{hash:another,pages:3,name:'expediente-r2.pdf'});
  return ledger;
};
const code = name => ({code:name});

test('scale by sheet and deduct openings from area', () => {
  const c=M.calibration(raw.primary,raw.check,raw.size);
  assert.equal(M.measure(raw,c.scale,raw.size).value,11);
  assert.throws(()=>M.calibration(raw.primary,{...raw.check,metres:4},raw.size),code('incompatible-scale'));
  assert.throws(()=>M.calibration(raw.primary,raw.primary,raw.size),code('orthogonal'));
  assert.throws(()=>M.measure({...raw,holes:[hole,hole]},c.scale,raw.size),code('deduction'));
  assert.throws(()=>M.measure({...raw,points:[square[0],square[2],square[1],square[3]]},c.scale,raw.size),code('polygon'));
});

test('count and length, with duplicate marks and overlapping segments rejected', () => {
  const base={...raw,holes:[]}, scale=0.04;
  assert.equal(M.measure({...base,kind:'line',points:[[10,10],[110,10],[110,85]]},scale,raw.size).value,7);
  assert.throws(()=>M.measure({...base,kind:'line',points:[[10,10],[110,10],[70,10]]},scale,raw.size),code('line-overlap'));
  assert.equal(M.measure({...base,kind:'count',points:square},scale,raw.size).value,4);
  assert.throws(()=>M.measure({...base,kind:'count',points:[square[0],square[0]]},scale,raw.size),code('duplicate-points'));
});

test('identity by contents, page, rotation and project survives JSON', () => {
  const ledger=makeLedger(), first=M.record(ledger,raw,'pdf-first');
  assert.equal(M.record(ledger,{...raw,points:[...square].reverse(),holes:[[...hole].reverse()]},'pdf-dup').id,first.id);
  M.addRevision(ledger,{hash,pages:3,name:'duplicate.pdf'});
  assert.equal(ledger.revisions.length,2);
  assert.equal(ledger.revisions[0].assetKey,M.assetKey(hash));
  assert.throws(()=>M.record(ledger,{...raw,page:4},'pdf-invalid'),code('origin'));
  const second=M.record(ledger,{...raw,hash:another,page:2,rotation:90},'pdf-second');
  M.bind(ledger,'floor:mat_wood',first.id,'m2','Roble');
  assert.throws(()=>M.bind(ledger,'another-floor',first.id,'m2','Otro'),code('already-bound'));
  assert.throws(()=>M.bind(ledger,'floor:mat_wood',second.id,'m','Roble'),code('binding'));
  M.bind(ledger,'floor:mat_wood',second.id,'m2','Roble');
  const saved=JSON.parse(JSON.stringify({...project,extensions:{[M.KEY]:ledger}}));
  assert.equal(M.origin(saved,'floor:mat_wood').measurement.id,second.id);
  assert.equal(M.origin(saved,'floor:mat_wood').measurement.page,2);
  assert.equal(M.origin(saved,'floor:mat_wood').measurement.rotation,90);
  assert.equal(M.origin({...saved,id:'prj_copy'},'floor:mat_wood'),null);
});

test('PDF replaces model quantity without duplicating it or changing BC3 price, and invalidates a reviewed price on revision change', () => {
  const id='floor:mat_wood';
  const before=D.draft(project,{labels}).budget;
  const catalogue=X.load(fixture.bytes(),'tarifa-de-ensayo.bc3');
  const withQuote=Bridge.setPriceFromQuote(before,id,X.quote(catalogue,'ROBLE',1));
  const source=(measurementId,revision=1) => {
    const quantity=B.manualQuantity({value:11,unit:'m2',status:'measured',label:'PDF · Hoja 1'});
    quantity.source.pdf={projectId:project.id,hash:revision===1?hash:another,measurementId,page:1,revision};
    return {key:id,chapter:M.CHAPTER,description:'Pavimento PDF',quantity,waste:0};
  };
  const bound=D.draft(project,{labels,previous:withQuote,pdfQuantities:[source('pdf-first')]});
  const item=bound.budget.items.find(i=>i.id===id);
  assert.equal(bound.budget.items.length,before.items.length);
  assert.equal(item.unitPrice,42.75);
  assert.equal(item.priceReference.code,'ROBLE');
  assert.equal(item.quantity.value,11);
  const previous={...bound.budget,items:bound.budget.items.map(i=>i.id===id?B.markReviewed(i,{reviewedAt:'2026-11-30T00:00:00.000Z'}):i)};
  const same=D.draft(project,{labels,previous,pdfQuantities:[source('pdf-first')]});
  assert.equal(same.budget.items.find(i=>i.id===id).review.status,'reviewed');
  const next=D.draft(project,{labels,previous,pdfQuantities:[source('pdf-second',2)]});
  assert.deepEqual(next.reviewInvalidated,[id]);
  const revised=next.budget.items.find(i=>i.id===id);
  assert.deepEqual(revised.priceReference,item.priceReference);
  assert.equal(revised.review.status,'unreviewed');
  assert.equal(JSON.parse(P.serializeReport(next.budget)).lines.find(l=>l.id===id).quantity.source.pdf.hash,another);
  const csv=P.toCsv(next.budget);
  assert.match(csv,/pdf_revision,pdf_sheet,pdf_sha256,pdf_measurement_id/);
  assert.match(csv,new RegExp(another+',pdf-second'));
  const manual=D.draft(project,{labels,pdfQuantities:[{...source('pdf-manual'),key:'pdf-manual',standalone:true,description:'=1+1'}]}).budget;
  assert.match(P.toCsv(manual),/,'=1\+1,/);
  const missing={...source('pdf-first'),key:'absent'};
  assert.equal(D.draft(project,{labels,pdfQuantities:[missing]}).budget.items.length,before.items.length);
});

test('ink comparison distinguishes added and removed marks, and ignores isolated pixels', () => {
  const C = require('../js/pdf-revision-compare.js');
  const before = new Uint8ClampedArray(12 * 4 * 4).fill(255);
  const after = before.slice();
  const paint = (image,x,y) => image.fill(0,(y*12+x)*4,(y*12+x)*4+3);
  for (const x of [0,1,2]) paint(after,x,0);
  for (const x of [4,5,6]) paint(before,x,0);
  paint(after,9,3);
  const result = C.differences(before,after,12,4);
  assert.deepEqual([...result.added],[1,0,0]);
  assert.deepEqual([...result.removed],[0,1,0]);
  assert.deepEqual(result.changed,[0,1]);
  assert.deepEqual(C.differences(before,before,12,4).changed,[]);
  const frame = {view:[0,0,612,792],rotate:0,userUnit:1};
  assert.ok(C.sameFrame(frame,{...frame,view:[0,0,612,792]}));
  assert.equal(C.sameFrame(frame,{...frame,view:[1,0,613,792]}),false);
  assert.equal(C.sameFrame(frame,{...frame,rotate:90}),false);
  assert.equal(C.sameFrame(frame,{...frame,userUnit:2}),false);
});

test('comparison stays attached to the original applied measurement and does not change the binding', () => {
  const ledger = makeLedger();
  const source = M.record(ledger,raw,'pdf-first');
  const replacement = M.record(ledger,{...raw,hash:another,page:2},'pdf-second');
  M.record(ledger,{...raw,page:2},'pdf-other-sheet');
  M.bind(ledger,'floor:mat_wood',source.id,'m2','Roble');
  const p = {...project,extensions:{[M.KEY]:ledger}};
  const before = {hash,page:1};
  const after = {hash:another,page:2};
  const request = {before,after,method:'visible-ink-v1'};
  const pdf = {projectId:p.id,measurementId:source.id,...before};
  assert.throws(()=>M.saveComparison(ledger,{...request,after:before,affected:[]}),code('comparison'));
  assert.throws(()=>M.saveComparison(ledger,{...request,affected:['pdf-other-sheet']}),code('comparison'));
  assert.equal(M.comparisonNotice(p,pdf),null);
  const applied = structuredClone(ledger.bindings);
  M.saveComparison(ledger,{...request,affected:[source.id]});
  assert.deepEqual(M.comparisonNotice(JSON.parse(JSON.stringify(p)),pdf),{revision:2,page:2});
  assert.equal(M.comparisonNotice(p,{...pdf,page:2}),null);
  assert.deepEqual(ledger.bindings,applied);
  M.saveComparison(ledger,{...request,affected:[source.id,source.id]});
  assert.equal(ledger.comparisons.length,1);
  assert.deepEqual(ledger.comparisons[0].affected,[source.id]);
  M.bind(ledger,'floor:mat_wood',replacement.id,'m2','Roble');
  assert.equal(M.comparisonNotice(p,{projectId:p.id,measurementId:replacement.id,...after}),null);
});

test('annotations are scoped to a sheet and check dimensions use verified scale', () => {
  const d=makeLedger(), current=M.record(d,raw,'pdf-current');
  const scope={hash,page:1,rotation:0,size:raw.size};
  const annotation=M.addReviewMark(d,{...scope,...references,kind:'dimension',points:[[10,10],[110,10]],text:''},'pdf-mark-1');
  assert.equal(annotation.metres,4);
  assert.throws(()=>M.addReviewMark(d,{...scope,kind:'dimension',points:[[10,10],[110,10]]},'pdf-bad'),code('calibration'));
  assert.throws(()=>M.addReviewMark(d,{...scope,page:2,kind:'clarification',text:'¿Confirma?',points:[[20,20]],
    measurementId:current.id},'pdf-bad'),code('review-target'));
  assert.deepEqual(M.reviewMarks(d,hash,2),[]);
  assert.deepEqual(M.reviewMarks(d,another,1),[]);
});

test('open clarification guards an applied line and the proposed measurement until resolved', () => {
  const d=makeLedger(), old=M.record(d,raw,'pdf-current'), next=M.record(d,{...raw,hash:another},'pdf-new');
  const scope={hash,page:1,rotation:0,size:raw.size};
  const binding=M.bind(d,'existing',old.id,'m2','Pavimento');
  M.addReviewMark(d,{...scope,kind:'clarification',text:'¿Está confirmado?',points:[[20,20]],
    measurementId:old.id},'pdf-pending');
  assert.throws(()=>M.bind(d,'existing',next.id,'m2','Pavimento'),code('review-pending'));
  assert.throws(()=>M.bind(d,'existing',old.id,'m2','Pavimento'),code('review-pending'));
  assert.deepEqual(d.bindings,[binding]);
  assert.deepEqual(M.annexMarks(d,old),[]);
  assert.throws(()=>M.resolveReviewMark(d,{...scope,page:2},'pdf-pending','Confirmado'),code('review-mark'));
  assert.throws(()=>M.resolveReviewMark(d,scope,'pdf-pending','  '),code('review-text'));
  M.resolveReviewMark(d,scope,'pdf-pending','Confirmado');
  assert.equal(M.annexMarks(d,old)[0].answer,'Confirmado');
  assert.deepEqual(M.annexMarks(d,next),[]);
  assert.equal(M.bind(d,'existing',next.id,'m2','Pavimento').measurementId,next.id);
  M.addReviewMark(d,{...scope,kind:'clarification',text:'¿Cambió el hueco?',points:[[55,50]],
    measurementId:old.id},'pdf-pending-2');
  assert.throws(()=>M.bind(d,'new-budget-item',old.id,'m2','Otra partida',true),code('review-pending'));
});

test('PDF breakdown uses only currently linked lines, grouping revisions, rooms and units', () => {
  const d=makeLedger();
  const first=M.record(d,raw,'pdf-pavimento-r1');
  const second=M.record(d,{...raw,hash:another,page:1},'pdf-pavimento-r2');
  const finish=M.record(d,{...raw,page:2,kind:'line',points:[[10,10],[110,10]],holes:[]},'pdf-remate');
  const p={...project,extensions:{[M.KEY]:d}}, room=p.rooms[0];
  const line=(id,m,revision,budgetQuantity=m.value) => ({id,description:id,budgetQuantity,quantity:{value:m.value,unit:m.unit,
    source:{pdf:{projectId:p.id,measurementId:m.id,hash:m.hash,page:m.page,revision}}}});
  M.bind(d,'pavimento',first.id,'m2','Pavimento');
  M.bind(d,'remate',finish.id,'m','Remate');
  assert.throws(()=>M.assignRoom(p,d,first.id,'room-from-another-plan'),code('room-assignment'));
  M.assignRoom(p,d,second.id,room.id);
  M.bind(d,'pavimento',second.id,'m2','Pavimento');
  const input=[line('pavimento',second,2),line('remate',finish,1,4.4),line('pavimento',first,1),
    {id:'wall',quantity:{unit:'m2',value:100,source:{scope:'model'}}}];
  const result=M.breakdown(p,input);
  assert.deepEqual(result.groups.map(g=>[g.revision.number,g.page,g.room?.id ?? null]),[[1,2,null],[2,1,room.id]]);
  assert.deepEqual(result.totals,[{unit:'m2',value:11,budgetValue:11},{unit:'m',value:4,budgetValue:4.4}]);
  assert.equal(M.breakdown({...p,rooms:[]},input).groups[1].room,null);
  M.assignRoom(p,d,second.id,'');
  assert.equal(M.breakdown(p,input).groups[1].room,null);
});
