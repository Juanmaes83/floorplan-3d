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

// Cortes 7.3 y 7.4: el parte propone; el profesional decide; cada cifra con su fuente.
const conEstancia={...parte,roomId:'r-bano',fields:{...parte.fields,solucion:'Sanear y pintar con antihumedad',origen:'Bajante del piso de arriba'}};
const rooms=[{id:'r-bano',name:'Baño',areaM2:4.567},{id:'r-otra',name:'Cocina',areaM2:9}];

test('Corte 7.3 · el parte propone la estancia vinculada y una partida por oficio, con su origen',()=>{
 const e=E.fromParte(conEstancia,{rooms});
 assert.deepEqual(e.proposals.map(x=>x.id),['estancia-r-bano','partida-fontanero','partida-albanil','partida-pintor']);
 assert.ok(e.proposals.every(x=>x.decision==='pending'));
 const [est,fon,alb]=e.proposals;
 assert.equal(E.proposalLabel(est,'es',n=>n==='Baño'?'Baño':''),'Baño');
 assert.equal(E.proposalLabel(est,'en'),'Room linked on the plan','sin traductor, un genérico (nunca el nombre en bruto)');
 assert.equal(E.proposalLabel(fon,'es'),'Localizar y reparar la fuga');assert.equal(E.proposalLabel(fon,'en'),'Find and repair the leak');
 assert.equal(E.originText(fon,'es'),'Origen: parte de Ana · campo «oficios necesarios»');
 assert.equal(alb.origin.quote,'Sanear y pintar con antihumedad','la solución propuesta va al siguiente oficio');
 // Sin estancia vinculada: la estancia sale del «dónde» con medida pendiente. Otros perfiles: una partida desde «qué pasa».
 const sin=E.fromParte(parte);assert.equal(sin.proposals[0].id,'estancia-parte');assert.equal(sin.proposals[0].measure.status,'pending');
 const deco=E.fromParte({id:'d',profile:'interior',where:'Salón',what:'Cambiar el estilo del salón',author:'Eva',fields:{}});
 assert.deepEqual(deco.proposals.map(x=>[x.id,E.proposalLabel(x,'en')]),[['estancia-parte','Salón'],['partida-parte','Cambiar el estilo del salón']]);
});

test('Corte 7.3 · aceptar o descartar exige quién; la propuesta pasa a «en curso»; las decisiones viajan en el archivo',()=>{
 let e=E.fromParte(conEstancia,{rooms});
 assert.throws(()=>E.decide(e,'partida-pintor','accepted',{by:''}),/quién decide/);
 assert.throws(()=>E.decide(e,'nada','accepted',{by:'Ana'}),/no encontrada/);
 assert.throws(()=>E.decide(e,'partida-pintor','quizá',{by:'Ana'}),/no válida/);
 e=E.decide(e,'partida-fontanero','accepted',{by:'Ana',at:'2027-01-12T10:00:00.000Z'});
 e=E.decide(e,'partida-albanil','discarded',{by:'Ana'});
 e=E.decide(e,'partida-pintor','accepted',{by:'Ana'});
 assert.deepEqual(E.proposalCounts(e),{pending:1,accepted:2,discarded:1,measured:1,unmeasured:1});
 assert.equal(e.steps.find(s=>s.kind==='propuesta').state,'doing');
 const back=E.fromFile(E.toFile(e,conEstancia)).expediente;
 assert.deepEqual(back.proposals.map(x=>x.decision),['pending','accepted','discarded','accepted']);
 assert.equal(back.proposals[1].decidedBy,'Ana');
 // Volver a sugerir (p. ej. tras vincular otra estancia) no pisa lo decidido.
 const again=E.withSuggestions(back,{...conEstancia,roomId:'r-otra'},{rooms});
 assert.equal(again.proposals.find(x=>x.id==='partida-fontanero').decision,'accepted');
 assert.ok(again.proposals.some(x=>x.id==='estancia-r-otra'));
});

test('Corte 7.4 · cada cifra con su fuente: plano, medida en obra o pendiente; el borrador no inventa importes',()=>{
 let e=E.fromParte(conEstancia,{rooms});
 const pin=e.proposals.find(x=>x.id==='partida-pintor');
 assert.deepEqual([pin.measure.status,pin.measure.value,pin.measure.source],['measured',4.57,'plan']);
 assert.equal(E.measureText(pin,'es'),'4,57 m² · medida real · fuente: plano (superficie de la estancia)');
 assert.equal(E.measureText(pin,'en'),'4.57 m² · real measurement · source: plan (room floor area)');
 const fon=e.proposals.find(x=>x.id==='partida-fontanero');assert.equal(E.measureText(fon,'es'),'Medida pendiente (ud)');assert.equal(E.measureText(fon,'en'),'Measurement pending (unit)');
 assert.throws(()=>E.setMeasure(e,'partida-albanil',{value:'0',by:'Pepe'}),/mayor que cero/);
 assert.throws(()=>E.setMeasure(e,'partida-albanil',{value:'1,5'}),/quién ha medido/);
 e=E.setMeasure(e,'partida-albanil',{value:'1,5',by:'Pepe'});
 assert.equal(E.measureText(e.proposals.find(x=>x.id==='partida-albanil'),'es'),'1,5 m² · medida real · fuente: en obra, Pepe');
 assert.equal(e.steps.find(s=>s.kind==='presupuesto').state,'doing');
 e=E.decide(e,'partida-albanil','accepted',{by:'Ana'});e=E.decide(e,'partida-pintor','accepted',{by:'Ana'});e=E.decide(e,'partida-fontanero','accepted',{by:'Ana'});
 e=E.decide(e,'estancia-r-bano','accepted',{by:'Ana'});
 const draft=E.budgetDraft(e,'es');
 assert.deepEqual(draft.map(l=>[l.text,l.value,l.status]),[['Localizar y reparar la fuga',null,'pending'],['Reparar el soporte dañado',1.5,'measured'],['Sanear y pintar con pintura antihumedad',4.57,'measured']]);
 assert.ok(draft.every(l=>!('price' in l)&&!('amount' in l)),'sin importes inventados');
 e=E.setMeasure(e,'partida-albanil',{status:'pending'});assert.equal(e.proposals.find(x=>x.id==='partida-albanil').measure.value,null);
 // La medida del plano no se puede falsear desde un archivo: fuente desconocida → pendiente.
 const forged=E.normalize({...e,proposals:[{...e.proposals[1],measure:{status:'measured',value:9,unit:'ud',source:'magia'}}]});
 assert.equal(forged.proposals[0].measure.status,'pending');
});
