'use strict';
// «Verificar proyecto» y «Lista de materiales» en inglés: ninguna frase de los núcleos queda en español.
const test=require('node:test'),assert=require('node:assert/strict');
const EN=require('../js/project-documents-en.js'),V=require('../js/project-verify-core.js'),L=require('../js/material-list-core.js');
const almendro=()=>structuredClone(require('../tools/mod-qa/casa-almendro/casa-almendro.json'));
// Nombres neutros: lo que quede en español sale de los núcleos, no del usuario.
function neutral(p){p.name='Home';p.rooms.forEach((r,i)=>r.name='Area'+i);p.objects.forEach((o,i)=>o.name='Thing'+i);p.materials.forEach((m,i)=>m.name='Mat'+i);return p;}
const SPANISH=/[áéíóúñ¿¡]|(?<![a-z])(el|la|los|las|de|del|en|con|sin|no se|una?|por|muro|puerta|hueco|estancia|suelo|pared|paredes|genérico|avisos?|notas?|hallazgos|ud)(?![a-z])/i;
const texts=(p,options={})=>{const r=V.verify(p,options);return [r.verdict.text,r.disclaimer,...r.groups.flatMap(g=>[g.title,g.message,...g.elements.map(e=>e.name)]),...r.findings.map(f=>f.message),...r.notChecked.flatMap(n=>[n.what,n.why]),...r.checks.flatMap(c=>[c.label,c.reason||''])];};
const clean=(list,where)=>{const left=[...new Set(list.map(EN.text).filter(t=>typeof t==='string'&&SPANISH.test(t)))];assert.deepEqual(left,[],where);};
test('Verificar: casa completa, con y sin holgura',()=>{const b=almendro();for(const [i,l] of b.levels.entries())for(const clearanceMm of [null,600]){const p=neutral(l.project);clean(texts(p,{clearanceMm}),`planta ${i} · ${clearanceMm}`);clean(texts(p,{clearanceMm,building:b,levelId:l.id}),`edificio ${i}`);}});
test('Verificar: casos rotos (sin entrada, puerta sin giro, muebles encima, materiales sobrantes, geometría sin revisar)',()=>{
 const p=neutral(almendro().levels[0].project);
 p.openings.forEach((o,i)=>{if(o.kind==='door'){if(i%2)delete o.swing;o.widthMm=600;}});p.openings=p.openings.filter(o=>!o.isEntrance);
 const [a,b]=p.objects;b.position={...a.position};p.objects[2].position={x:-9000,y:-9000};
 p.materials.push({...structuredClone(p.materials[0]),id:'mat_copia',name:'Copy'},{...structuredClone(p.materials[0]),id:'mat_copia2',name:'Copy2'});
 p.walls[0].source={...p.walls[0].source,review:'unreviewed'};p.scale={...p.scale,confidence:'estimated'};
 clean(texts(p,{clearanceMm:900}),'rotos');
 const bad=structuredClone(p);bad.walls[0].thicknessMm=-1;const t=texts(bad).map(EN.text);assert.match(t.join('\n'),/The strict validator rejects the project/);assert.match(t[0],/^Blocked: /);
});
test('Verificar: frases sueltas y nombres del usuario intactos',()=>{
 for(const [es,en] of [
  ['Con avisos: 1 aviso (impide usar la vivienda) y 4 notas.','With warnings: 1 warning (it prevents using the home) and 4 notes.'],
  ['Con avisos: 5 avisos (2 impiden usar la vivienda) y 1 nota.','With warnings: 5 warnings (2 prevent using the home) and 1 note.'],
  ['Con avisos: 3 avisos y 0 notas.','With warnings: 3 warnings and 0 notes.'],
  ['Puerta 600 mm · Dormitorio: 600 mm, por debajo de la referencia orientativa de 700 mm.','Door 600 mm · Dormitorio: 600 mm, below the indicative reference of 700 mm.'],
  ['«Mi mesa» está declarado y nada lo usa.','«Mi mesa» is declared and nothing uses it.'],
  ['«A», «B» es igual que «C».','«A», «B» are the same as «C».'],
  ['Tabique · Salón / exterior','Partition wall · Salón / outside'],
  ['Revisión incompleta. 2 objeto(s) sin geometría válida no se han podido revisar.','Incomplete review. 2 object(s) without valid geometry could not be reviewed.'],
  ['Salón de Ana','Salón de Ana']])assert.equal(EN.text(es),en);
 assert.equal(EN.text('constructor'),'constructor');assert.equal(EN.text(null),null);
});
test('Lista de materiales y su CSV; en español no cambia nada',()=>{
 for(const l of almendro().levels){const p=neutral(l.project),b=L.book(p);
  clean([...b.rooms.flatMap(r=>r.finishes),...b.outside.finishes,b.outside.parapet].filter(Boolean).flatMap(f=>[f.label,f.materialName||f.fallback||'',...f.notes]),'filas');
  clean([...b.totals.flatMap(t=>[t.categoryLabel,...t.where]),...b.products.flatMap(x=>[x.label,...x.rooms])],'totales');
  const csv=L.toCsv(b,{text:EN.text,decimal:'.'});assert.match(csv,/^\uFEFF"Room";"Item";"Material or product";"Reference";"Quantity"/);
  clean([...csv.matchAll(/"([^"]*)"/g)].flatMap(m=>m[1].split('; ')),'CSV');assert.match(csv,/"\d+\.\d+"/);
  assert.match(L.toCsv(b),/^\uFEFF"Estancia";"Partida"/);assert.match(L.toCsv(b),/"\d+,\d+"/);}
});
