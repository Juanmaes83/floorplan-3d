#!/usr/bin/env node
/* SCULPT PSC-36 · Proyectos sintéticos deterministas del laboratorio (FloorPlanProjectV1 válidos, nombres en castellano).
 *
 *   node labs/sculpt/psc-36/fixtures/build.cjs [carpeta]   → escribe vivienda-base.json, vivienda-insercion.json y fixtures.js
 *
 * vivienda-base: 10 × 8 m, 4 estancias, 11 huecos de las 4 clases. Incluye a propósito una puerta sin giro declarado,
 * una ventana con antepecho 0, un muro nuevo, un muro a demoler con una puerta y dos ventanas iguales (mismo tipo).
 * vivienda-insercion: la misma vivienda con una ventana más insertada entre las dos iguales del muro norte; sirve para
 * comprobar que las marcas ya asignadas no se renumeran cuando se pasa el mapa de marcas previo.
 */
'use strict';
const fs = require('fs'), path = require('path');

const T = 'template';
const src = {method: 'manual', review: 'confirmed'};
const wall = (id, a, b, thick, structure, status = 'existing') => ({id, start: {x: a[0], y: a[1]}, end: {x: b[0], y: b[1]}, thicknessMm: thick, heightMm: 2700, structure, status, source: src});
const opn = (id, wallId, kind, offsetMm, widthMm, heightMm, sillHeightMm, extra = {}) => Object.assign({id, wallId, kind, offsetMm, widthMm, heightMm, sillHeightMm, source: src}, extra);
const room = (id, name, family, poly) => ({id, name, family, polygon: poly.map(([x, y]) => ({x, y})), floorMaterialId: 'mat_wood', countsTowardArea: true, source: src});

function base() {
  return {
    schema: 'rubik-sota.floorplan-project', schemaVersion: '1.6.0', id: 'prj_psc36-vivienda-base', name: 'Vivienda de laboratorio PSC-36',
    createdAt: '2026-12-22T00:00:00Z', updatedAt: '2026-12-22T00:00:00Z', units: 'mm',
    coordinateSystem: {origin: 'plan-top-left', xAxis: 'right', yAxis: 'down', rotation: 'degrees-clockwise'},
    scale: {confidence: 'estimated', method: T, declaredRatio: '1:50'},
    defaults: {wallHeightMm: 2700, wallThicknessMm: 300},
    walls: [
      wall('wal_norte', [0, 0], [10000, 0], 300, 'exterior'),
      wall('wal_este', [10000, 0], [10000, 8000], 300, 'exterior'),
      wall('wal_sur', [10000, 8000], [0, 8000], 300, 'exterior'),
      wall('wal_oeste', [0, 8000], [0, 0], 300, 'exterior'),
      wall('wal_eje', [5000, 0], [5000, 8000], 100, 'partition'),
      wall('wal_oeste-medio', [0, 4000], [5000, 4000], 100, 'partition'),
      wall('wal_este-medio', [5000, 4000], [10000, 4000], 100, 'partition'),
      wall('wal_armario', [3600, 4000], [3600, 6000], 100, 'partition', 'new'),
      wall('wal_tabique-viejo', [1500, 0], [1500, 1800], 100, 'partition', 'demolished')
    ],
    openings: [
      opn('opn_v-salon', 'wal_norte', 'window', 1800, 1500, 1200, 900),
      opn('opn_v-cocina', 'wal_norte', 'window', 6800, 1500, 1200, 900),
      opn('opn_v-comedor', 'wal_este', 'window', 5200, 1200, 1200, 900),
      opn('opn_acceso', 'wal_sur', 'door', 1500, 900, 2100, 0, {isEntrance: true, swing: {hinge: 'start', side: 'right'}}),
      opn('opn_balconera', 'wal_sur', 'window', 6000, 900, 2100, 0),
      opn('opn_v-dormitorio', 'wal_oeste', 'window', 1500, 1200, 1200, 900),
      opn('opn_p-salon-cocina', 'wal_eje', 'door', 1500, 800, 2100, 0, {swing: {hinge: 'start', side: 'left'}}),
      opn('opn_p-sin-giro', 'wal_eje', 'door', 5500, 800, 2100, 0),
      opn('opn_corredera', 'wal_oeste-medio', 'sliding-door', 3000, 1600, 2100, 0),
      opn('opn_hueco-paso', 'wal_este-medio', 'opening', 2000, 1200, 2100, 0),
      opn('opn_p-armario', 'wal_armario', 'door', 500, 700, 2100, 0, {swing: {hinge: 'end', side: 'right'}}),
      opn('opn_p-demolida', 'wal_tabique-viejo', 'door', 500, 800, 2100, 0, {swing: {hinge: 'start', side: 'left'}})
    ],
    rooms: [
      room('rom_salon', 'Salón', 'living', [[150, 150], [4950, 150], [4950, 3950], [150, 3950]]),
      room('rom_cocina', 'Cocina', 'kitchen', [[5050, 150], [9850, 150], [9850, 3950], [5050, 3950]]),
      room('rom_comedor', 'Comedor', 'dining', [[5050, 4050], [9850, 4050], [9850, 7850], [5050, 7850]]),
      room('rom_dormitorio', 'Dormitorio', 'bedroom', [[150, 4050], [4950, 4050], [4950, 7850], [150, 7850]])
    ],
    materials: [{id: 'mat_wood', name: 'Madera', category: 'floor', appearance: {color: '#b08a5a'}}],
    objects: [], measurements: []
  };
}

function insertion() {
  const p = base();
  p.id = 'prj_psc36-vivienda-insercion';
  // A new window between the two identical north windows; it reads before V-cocina in the clockwise order.
  p.openings.splice(1, 0, opn('opn_v-nueva', 'wal_norte', 'window', 4200, 600, 600, 1500));
  return p;
}

if (require.main === module) {
  const out = path.resolve(process.argv[2] || path.join(__dirname));
  fs.mkdirSync(out, {recursive: true});
  for (const [name, p] of [['vivienda-base', base()], ['vivienda-insercion', insertion()]]) fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(p, null, 1) + '\n');
  fs.writeFileSync(path.join(out, 'fixtures.js'), browserModule());
  console.log('fixtures →', out);
}
// The same two projects for the lab page (no fetch, so it also opens from file://).
function browserModule() {
  return '/* Generado por fixtures/build.cjs: no editar a mano. */\nwindow.RubikPsc36Fixtures = ' + JSON.stringify({base: base(), insercion: insertion()}) + ';\n';
}
module.exports = {base, insertion, browserModule};
