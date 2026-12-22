'use strict';
// QA-07 · Integridad económica: cada caso falló antes de la corrección (tools/mod-qa/QA-07.md).
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../js/project-core.js'),B=require('../js/budget-core.js'),D=require('../js/budget-draft-core.js'),P=require('../js/budget-presentation.js'),X=require('../js/bc3-budget-core.js'),R=require('../js/revision-budget-core.js');
const labels={title:'P',floor:'S',skirting:'R',netSkirting:'RN',joints:'J',paint:'P',newWalls:'N',demolition:'D',door:'Puerta',slidingDoor:'C',window:'Ventana',tariff:'T',chapters:{floors:'S',walls:'P',partitions:'T',carpentry:'C'}};
const line=(id,value,unitPrice,extra={})=>B.createItem({id,chapterId:'c',description:id,quantity:{value,unit:'m2',status:'measured',complete:true,source:{type:'manual',label:'x'}},wastePercent:0,unitPrice,priceSource:{type:'manual',label:'x',asOf:null},...extra});
const budget=(items,tax=21)=>{const b=B.createBudget({id:'b',subject:{type:'project',id:'p'},taxRatePercent:tax});b.chapters.push(B.createChapter({id:'c',title:'C',order:0}));b.items.push(...items);return B.validateBudget(b);};
const price=(b,id,v)=>{const i=b.items.find(x=>x.id===id);i.unitPrice=v;i.priceSource={type:'manual',label:'x',asOf:null};i.review={status:'reviewed',reviewedAt:'2026-12-22T00:00:00.000Z'};};
const count=(p,k)=>D.draft(p,{labels}).budget.items.find(i=>i.id==='opening:'+k)?.quantity.value||0;
test('los huecos de un muro demolido no se presupuestan',()=>{
 const p=C.initial(),door=p.openings.find(o=>o.kind==='door'),host=p.walls.find(w=>w.id===door.wallId),inWall=p.openings.filter(o=>o.kind==='door'&&o.wallId===host.id).length,before=count(p,'door');
 host.status='demolished';assert.equal(count(p,'door'),before-inWall);
});
test('el céntimo exacto: medio céntimo sube siempre',()=>{
 for(const [q,u,net] of [[2.5,3.33,8.33],[1.005,1,1.01],[1,21.35,21.35]])assert.equal(B.calculateBudget(budget([line('a',q,u)])).lines[0].subtotalNet,net);
 assert.equal(B.calculateBudget(budget([line('a',1,21.35)],10)).lines[0].taxAmount,2.14);
});
test('CSV con coma decimal solo en los números',()=>{
 const b=budget([line('1.5',125.376,47.15)]);b.items[0].description='Tubo 1.5';const es=P.toCsv(b,{delimiter:';',decimal:','});
 assert.match(es,/;125,376;/);assert.match(es,/;47,15;/);assert.match(es,/Tubo 1\.5/);assert.doesNotMatch(es,/125\.376/);assert.match(P.toCsv(b),/125\.376/);assert.throws(()=>P.toCsv(b,{decimal:','}));
});
test('el BC3 exportado suma lo mismo que la pantalla y admite más de 100 partidas',()=>{
 const items=[line('min',.0004,50000),...Array.from({length:130},(_,i)=>line('i'+i,1.234567+i/7,3.33))],b=budget(items),{check}=X.exportBudget(b);
 const prices=new Map(check.concepts.map(c=>[c.code,c.prices?.[0]?.value])),d=check.decompositions?.find(x=>/^C001/.test(x.parent));assert.ok(d,'capítulo');
 const lines=d.children,cents=lines.reduce((s,l)=>s+Math.round(Number((prices.get(l.child)*l.yield*100).toPrecision(13))),0);
 assert.equal(lines.length,131);assert.equal(cents/100,B.calculateBudget(b).totals.net.amount);
});
const bc3=(currency,date='150698')=>new Uint8Array(Buffer.from(`~V||FIEBDC-3/2016\\01012024|p||ANSI||2|\r\n~K|\\2\\2\\3\\2\\2\\2\\2\\${currency}\\|0|\r\n~C|PUE01|ud|Puerta|32000|${date}||\r\n\x1a`,'latin1'));
test('un BC3 en otra moneda no se lee como euros; las fechas son reales',()=>{
 for(const c of ['PTS','USD'])assert.throws(()=>X.load(bc3(c)),/no en euros/);
 assert.equal(X.load(bc3('EUR')).items[0].prices[0].date,'1998-06-15');assert.equal(X.load(bc3('EUR','31022024')).items[0].prices[0].date,null);
});
test('un precio revisado vuelve cuando el elemento reaparece',()=>{
 const p=C.initial(),first=D.draft(p,{labels}).budget;price(first,'opening:window',400);
 const without=structuredClone(p);without.openings=without.openings.filter(o=>o.kind!=='window');
 const gone=D.draft(without,{previous:first,labels});assert.equal(gone.budget.items.some(i=>i.id==='opening:window'),false);assert.deepEqual(gone.retired.map(i=>i.id),['opening:window']);
 const back=D.draft(p,{previous:gone.budget,retired:gone.retired,labels}),it=back.budget.items.find(i=>i.id==='opening:window');
 assert.equal(it.unitPrice,400);assert.equal(it.review.status,'reviewed');assert.deepEqual(back.retired,[]);
});
test('una partida de catálogo no impide comparar dos revisiones',()=>{
 const a=C.initial(),b=structuredClone(a);b.id='prj_variante';const bud=D.draft(a,{labels}).budget;bud.items.push({...line('cat:sofa',1,900),chapterId:bud.chapters[0].id});
 assert.equal(R.revisionMatch(bud,{before:a,after:b}).before.match,true);
});
