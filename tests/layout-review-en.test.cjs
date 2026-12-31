'use strict';
// Las frases de la revisión de distribución se guardan en español (también van a documentos y agentes) y se traducen al mostrarlas.
const test=require('node:test'),assert=require('node:assert/strict'),EN=require('../js/project-documents-en.js'),L=require('../js/layout-review.js'),B=require('../js/building-core.js');
const ES=/[áéíóúñ]|\b(el|la|los|las|de|del|en|con|sin|un|una|por|no se|muro|puerta|mueble)\b/i;
const {building}=require('./fixtures/building-fixture.cjs').build(),initial=require('../js/project-core.js').initial();
test('revisión de distribución: ningún motivo, método ni límite queda en español',()=>{
 const p=JSON.parse(JSON.stringify(initial));p.objects.forEach((o,i)=>o.name='Thing'+i);
 const sofa=p.objects.find(o=>o.type==='sofa');p.objects.push({...JSON.parse(JSON.stringify(sofa)),id:'obj_over',name:'Over'});delete p.openings.find(o=>o.kind==='door').swing;
 const stairs=B.stairConflicts(building);const all=[];
 for(const clearanceMm of [null,900])for(const [q,stairConflicts] of [[p,[]],[building.levels[0].project,stairs]]){const r=L.review(q,{clearanceMm,stairConflicts});
  all.push(...r.findings.flatMap(f=>[f.message,f.method,f.limitation]),...[...r.excluded,...r.skipped,...r.unsupported].map(e=>e.reason),...Object.values(r.checks).map(c=>c.reason));}
 const list=[...new Set(all.filter(Boolean))];assert.ok(list.length>12);
 assert.deepEqual(list.map(x=>EN.text(x)).filter(x=>ES.test(x.replace(/«[^»]*»/g,''))),[]);
});
