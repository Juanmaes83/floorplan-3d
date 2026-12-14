'use strict';
// Auditoría UI-UX 14/12/2026 · corte 7.2 (base de 7.5 y 7.6): núcleo del expediente.
const {test}=require('node:test'),assert=require('node:assert/strict');
const E=require('../js/parte-expediente-core.js');
const parte={id:'p1',profile:'renovation',where:'Piso de arriba',what:'Humedad en el techo del baño',author:'Ana',
 fields:{falla:'humedad',oficios:['fontanero','albanil','pintor'],urgencia:'media'},evidences:[{kind:'photo',name:'a.jpg',seconds:0,dataUrl:'data:x'}],sentAt:'2027-01-10T09:00:00.000Z'};

test('Corte 7.2 · el expediente nace del parte: parte hecho, un paso por oficio en orden y los pasos fijos',()=>{
 const e=E.fromParte(parte,{now:'2027-01-10T09:00:00.000Z'});
 assert.deepEqual(e.steps.map(s=>s.id),['parte','oficio-fontanero','oficio-albanil','oficio-pintor','propuesta','presupuesto','validacion','entrega']);
 assert.equal(e.steps[0].state,'done');assert.equal(e.steps[0].by,'Ana');
 assert.deepEqual(E.counts(e),{ok:1,pend:0,req:7});
 assert.equal(E.turn(e,'es').text,'Le toca al fontanero (trabajo del fontanero): Ana terminó el 10/01.');
 const sinEnviar=E.fromParte({...parte,sentAt:null});assert.equal(sinEnviar.steps[0].state,'doing');
});

test('Corte 7.2 · semáforo y «le toca a»: el pintor sabe qué terminó el albañil y cuándo; «hecho» exige quién',()=>{
 let e=E.fromParte(parte);
 assert.throws(()=>E.mark(e,'oficio-fontanero','done',{by:''}),/quién/);
 e=E.mark(e,'oficio-fontanero','done',{by:'Luis (fontanero)',at:'2027-01-11T10:00:00.000Z'});
 e=E.mark(e,'oficio-albanil','doing',{by:'Pepe'});
 assert.deepEqual(E.counts(e),{ok:2,pend:1,req:5});
 assert.match(E.turn(e,'es').text,/^Le toca al albañil/);
 e=E.mark(e,'oficio-albanil','done',{by:'Pepe (albañil)',at:'2027-01-12T16:00:00.000Z'});
 assert.equal(E.turn(e,'es').text,'Le toca al pintor (trabajo del pintor): Pepe (albañil) terminó el 12/01.');
 assert.equal(E.turn(e,'en').text,"It's the painter's turn (Painter work): Pepe (albañil) finished on 12/01.");
 assert.throws(()=>E.mark(e,'nada','done',{by:'x'}),/no encontrado/);
 const back=E.mark(e,'oficio-albanil','todo');assert.equal(back.steps[2].by,'');assert.equal(back.steps[2].at,null);
});

test('Corte 7.2 · traspaso por archivo: ida y vuelta sin binarios; rechaza archivos ajenos',()=>{
 const e=E.mark(E.fromParte(parte),'oficio-fontanero','done',{by:'Luis',at:'2027-01-11T10:00:00.000Z'});
 const file=E.toFile(e,parte);assert.ok(!file.includes('data:x'),'sin binarios por defecto');
 const back=E.fromFile(file);assert.deepEqual(back.expediente,E.normalize(e));assert.equal(back.parte.evidences[0].kind,'photo');
 assert.throws(()=>E.fromFile('{"format":"otro"}'),/no es un expediente/);assert.throws(()=>E.fromFile('no json'),/no es un expediente/);
 assert.throws(()=>E.fromFile(JSON.stringify({format:E.FORMAT,version:99})),/más nueva/);
});

test('Corte 7.5 · «Conforme» con nombre y fecha sobre la versión exacta; si el parte cambia, la validación caduca',()=>{
 const e=E.fromParte(parte);
 assert.throws(()=>E.validate(e,parte,{name:' '}),/nombre/);
 const ok=E.validate(e,parte,{name:'Marta Cliente',at:'2027-01-13T12:00:00.000Z'});
 assert.equal(ok.validation.verdict,'conforme');assert.equal(ok.validation.version,E.parteVersion(parte));
 assert.equal(ok.steps.find(s=>s.kind==='validacion').state,'done');assert.equal(E.validationState(ok,parte),'conforme');
 const changed={...parte,what:'Humedad en el techo y la pared'};assert.equal(E.validationState(ok,changed),'stale');
 assert.throws(()=>E.validate(e,changed,{name:'Marta'}),/ha cambiado/);
 const cambios=E.validate(e,parte,{name:'Marta',verdict:'changes',note:'Pintar también el pasillo'});
 assert.equal(cambios.steps.find(s=>s.kind==='validacion').state,'doing');assert.equal(cambios.validation.note,'Pintar también el pasillo');
 assert.equal(E.parteVersion({...parte,updatedAt:'otra'}),E.parteVersion(parte),'las fechas de guardado no cambian la versión');
});

test('Corte 7.6 · fechas por paso, .ics válido (CRLF, día completo, texto escapado) y línea de tiempo ordenada',()=>{
 let e=E.fromParte({...parte,what:'Humedad; techo, baño'});
 assert.throws(()=>E.setDate(e,'propuesta','2027-13-40'),/Fecha/);
 e=E.setDate(e,'oficio-pintor','2027-01-20');e=E.setDate(e,'oficio-fontanero','2027-01-11');e=E.setDate(e,'validacion','2027-01-15');
 const cal=E.ics(e,{now:'2027-01-10T09:00:00.000Z'});
 assert.ok(cal.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));assert.ok(cal.endsWith('END:VCALENDAR\r\n'));
 assert.equal((cal.match(/BEGIN:VEVENT/g)||[]).length,3);
 assert.match(cal,/DTSTART;VALUE=DATE:20270120\r\nDTEND;VALUE=DATE:20270121/);
 assert.match(cal,/SUMMARY:Humedad\\; techo\\, baño · Trabajo del pintor/);assert.match(cal,/DTSTAMP:20270110T090000Z/);
 assert.ok(!/\n(?<!\r\n)/.test(cal.replace(/\r\n/g,'')),'solo CRLF');
 const tl=E.timeline(e,'es');assert.deepEqual(tl.slice(0,3).map(x=>x.id),['oficio-fontanero','validacion','oficio-pintor']);
 assert.equal(tl[0].sem,'req');
});
