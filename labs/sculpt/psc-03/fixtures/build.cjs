/* SCULPT PSC-03 · Proyectos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-03/fixtures/build.cjs   → escribe los JSON y fixtures.js
 * La vivienda de PSC-05 («corregida»: el aparador ya fuera del barrido de la puerta) en cinco momentos:
 *  · tal: tal cual. Las cuatro estancias coinciden con los muros; el tabique del armario (nuevo) está suelto.
 *  · armario: se cierra el armario del dormitorio con un frente nuevo (3600,6000 → 5000,6000). La cama y una cajonera
 *    están ligadas al dormitorio; la cajonera queda dentro del armario.
 *  · cocina-abierta: la obra derriba el tabique cocina–comedor (queda como «demolido»). La mesa del comedor está
 *    ligada al comedor.
 *    Cocina y comedor tienen suelos distintos.
 *  · hueco: el tabique cocina–comedor se queda a 250 mm del muro central (no cierra) y el salón está trazado a ejes
 *    de muro, sin confirmar, como sale de un plano importado.
 *  · importado: solo muros, huecos y muebles; ninguna estancia (como llega un plano trazado). */
'use strict';
const fs = require('fs'), path = require('path');
const Base = require('../../psc-05/fixtures/build.cjs');
const copy = x => JSON.parse(JSON.stringify(x));

function tal() { const p = Base.corregida(); p.id = 'prj_psc03-vivienda'; p.name = 'Vivienda de prueba · espacios'; return p; }
function armario() {
  const p = tal();
  p.walls.push({id: 'wal_armario-frente', start: {x: 3600, y: 6000}, end: {x: 5000, y: 6000}, thicknessMm: 100, heightMm: 2700,
    structure: 'partition', status: 'new', source: {method: 'manual', review: 'confirmed'}});
  p.objects.find(o => o.id === 'obj_cama').roomId = 'rom_dormitorio';
  p.objects.push({id: 'obj_cajonera', type: 'dresser', name: 'Cajonera', position: {x: 4300, y: 5000}, rotationDeg: 0,
    size: {widthMm: 800, depthMm: 450, heightMm: 900}, roomId: 'rom_dormitorio'});
  return p;
}
function cocinaAbierta() {
  const p = tal();
  p.walls.find(w => w.id === 'wal_este-medio').status = 'demolished';
  p.objects.find(o => o.id === 'obj_mesa-comedor').roomId = 'rom_comedor';
  return p;
}
function hueco() {
  const p = tal();
  p.walls.find(w => w.id === 'wal_este-medio').start.x = 5250;
  const salon = p.rooms.find(r => r.id === 'rom_salon');
  salon.polygon = [{x: 0, y: 0}, {x: 5000, y: 0}, {x: 5000, y: 4000}, {x: 0, y: 4000}];
  salon.source = {method: 'imported', review: 'unreviewed'};
  return p;
}
function importado() {
  const p = tal();
  p.rooms = [];
  for (const o of p.objects) delete o.roomId;
  return p;
}
const ALL = {tal, armario, 'cocina-abierta': cocinaAbierta, hueco, importado};
function browserModule() {
  return `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc03Fixtures = ${JSON.stringify(Object.fromEntries(Object.entries(ALL).map(([k, f]) => [k, f()])), null, 1)};\n`;
}
if (require.main === module) {
  for (const [k, f] of Object.entries(ALL)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(f(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {tal, armario, cocinaAbierta, hueco, importado, ALL, copy, browserModule};
