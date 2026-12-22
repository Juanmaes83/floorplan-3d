/* SCULPT PSC-08 · Proyectos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-08/fixtures/build.cjs   → escribe los JSON y fixtures.js
 * La vivienda de PSC-03 («tal»: cuatro estancias; tabique del armario nuevo y un tabique viejo demolido):
 *  · sin-tipos: tal cual, sin tipos de muro (lo que el producto mide hoy).
 *  · con-tipos: fachada de ladrillo con cámara en los cuatro muros exteriores, tabique de ladrillo en los interiores
 *    (también el demolido) y tabique de placa en el del armario (nuevo).
 *  · obra-nueva: con tipos y todos los muros nuevos (sin el demolido ni su puerta): la obra entera se mide por capas.
 *  · reforma: con tipos; la obra derriba el tabique cocina–comedor y cierra el armario con un frente nuevo de placa.
 *  · errores: tipos mal puestos a propósito: bloque de 230 mm en un muro dibujado a 300, un tipo de fachada en el
 *    tabique central, un tipo interior en una fachada y un muro sin tipo. */
'use strict';
const fs = require('fs'), path = require('path');
const Base = require('../../psc-03/fixtures/build.cjs');
const T = require('../src/wall-types-core.js');
const EXT = ['wal_norte', 'wal_este', 'wal_sur', 'wal_oeste'], INT = ['wal_eje', 'wal_oeste-medio', 'wal_este-medio', 'wal_tabique-viejo'];
function sinTipos() { const p = Base.tal(); p.id = 'prj_psc08-vivienda'; p.name = 'Vivienda de prueba · tipos de muro'; return p; }
function conTipos() {
  let p = sinTipos();
  p = T.assign(p, EXT, 'fachada-ladrillo-camara');
  p = T.assign(p, INT, 'tabique-lhd');
  return T.assign(p, ['wal_armario'], 'tabique-pyl-100');
}
function obraNueva() {
  const p = T.assign(conTipos(), ['wal_tabique-viejo'], null);
  p.walls = p.walls.filter(w => w.status !== 'demolished');
  p.openings = p.openings.filter(o => p.walls.some(w => w.id === o.wallId));
  for (const w of p.walls) w.status = 'new';
  return p;
}
function reforma() {
  let p = conTipos();
  p.walls.find(w => w.id === 'wal_este-medio').status = 'demolished';
  p.walls.push({id: 'wal_armario-frente', start: {x: 3600, y: 6000}, end: {x: 5000, y: 6000}, thicknessMm: 100, heightMm: 2700,
    structure: 'partition', status: 'new', source: {method: 'manual', review: 'confirmed'}});
  return T.assign(p, ['wal_armario-frente'], 'tabique-pyl-100');
}
function errores() {
  let p = conTipos();
  p = T.assign(p, ['wal_norte'], 'fachada-bloque');
  p = T.assign(p, ['wal_eje'], 'fachada-ladrillo-camara');
  p = T.assign(p, ['wal_este'], 'tabique-pyl-100');
  return T.assign(p, ['wal_oeste-medio'], null);
}
const ALL = {'sin-tipos': sinTipos, 'con-tipos': conTipos, 'obra-nueva': obraNueva, reforma, errores};
function browserModule() {
  return `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc08Fixtures = ${JSON.stringify(Object.fromEntries(Object.entries(ALL).map(([k, f]) => [k, f()])), null, 1)};\n`;
}
if (require.main === module) {
  for (const [k, f] of Object.entries(ALL)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(f(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {sinTipos, conTipos, obraNueva, reforma, errores, ALL, browserModule};
