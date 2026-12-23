/* SCULPT PSC-57 · Datos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-57/fixtures/build.cjs   → escribe piso.json, movimientos.json y fixtures.js
 *  · piso: 12 × 9 m con fachadas de carga, un pasillo de lado a lado y estancias entre tabiques:
 *    al norte Dormitorio principal · Baño · Dormitorio 2; al sur Salón-comedor · Cocina.
 *  · movimientos: lo que pediría una persona al arrastrar, con el resultado que debe dar. */
'use strict';
const fs = require('fs'), path = require('path');
const Base = require('../../psc-03/fixtures/build.cjs');
const src = {method: 'manual', review: 'confirmed'};
const wall = (id, a, b, structure, thicknessMm) => ({id, start: {x: a[0], y: a[1]}, end: {x: b[0], y: b[1]}, thicknessMm, heightMm: 2700, structure, status: 'existing', source: src, surfaceMaterialId: 'mat_pintura'});
const rect = (x0, y0, x1, y1) => [{x: x0, y: y0}, {x: x1, y: y0}, {x: x1, y: y1}, {x: x0, y: y1}];
const room = (id, name, family, poly, floor) => ({id, name, family, polygon: poly, floorMaterialId: floor, countsTowardArea: true, source: src});
const door = (id, wallId, offsetMm, widthMm, hinge, side) => ({id, wallId, kind: 'door', offsetMm, widthMm, heightMm: 2100, sillHeightMm: 0, source: src, swing: {hinge, side}});
const win = (id, wallId, offsetMm, widthMm) => ({id, wallId, kind: 'window', offsetMm, widthMm, heightMm: 1200, sillHeightMm: 900, source: src});
const obj = (id, type, name, x, y, widthMm, depthMm, roomId, rotationDeg = 0) => ({id, type, name, position: {x, y}, rotationDeg, size: {widthMm, depthMm}, roomId});

function piso() {
  const p = Base.tal();
  p.id = 'prj_psc57-piso'; p.name = 'Piso de prueba · mover estancias';
  p.walls = [
    wall('wal_norte', [0, 0], [12000, 0], 'exterior', 300), wall('wal_este', [12000, 0], [12000, 9000], 'exterior', 300),
    wall('wal_sur', [12000, 9000], [0, 9000], 'exterior', 300), wall('wal_oeste', [0, 9000], [0, 0], 'exterior', 300),
    wall('wal_pasillo-n', [0, 3800], [12000, 3800], 'partition', 100), wall('wal_pasillo-s', [0, 5000], [12000, 5000], 'partition', 100),
    wall('wal_dorm-bano', [4000, 0], [4000, 3800], 'partition', 100), wall('wal_bano-dorm2', [6500, 0], [6500, 3800], 'partition', 100),
    wall('wal_salon-cocina', [7500, 5000], [7500, 9000], 'partition', 100)];
  p.rooms = [
    room('rom_dorm1', 'Dormitorio principal', 'bedroom', rect(150, 150, 3950, 3750), 'mat_wood'),
    room('rom_bano', 'Baño', 'bathroom', rect(4050, 150, 6450, 3750), 'mat_tile'),
    room('rom_dorm2', 'Dormitorio 2', 'bedroom', rect(6550, 150, 11850, 3750), 'mat_wood'),
    room('rom_pasillo', 'Pasillo', 'hallway', rect(150, 3850, 11850, 4950), 'mat_wood'),
    room('rom_salon', 'Salón-comedor', 'living', rect(150, 5050, 7450, 8850), 'mat_wood'),
    room('rom_cocina', 'Cocina', 'kitchen', rect(7550, 5050, 11850, 8850), 'mat_tile')];
  p.openings = [
    door('opn_p-dorm1', 'wal_pasillo-n', 1000, 800, 'start', 'right'), door('opn_p-bano', 'wal_pasillo-n', 4900, 700, 'start', 'right'),
    door('opn_p-dorm2', 'wal_pasillo-n', 9000, 800, 'start', 'right'), door('opn_p-salon', 'wal_pasillo-s', 2000, 900, 'start', 'left'),
    door('opn_p-cocina', 'wal_pasillo-s', 8500, 800, 'start', 'left'), door('opn_acceso', 'wal_oeste', 4150, 900, 'start', 'right'),
    win('opn_v-dorm1', 'wal_norte', 1300, 1400), win('opn_v-bano', 'wal_norte', 5300, 600), win('opn_v-dorm2', 'wal_norte', 8300, 1400),
    win('opn_v-salon', 'wal_sur', 7500, 2000), win('opn_v-cocina', 'wal_sur', 1600, 1400)];
  p.objects = [
    obj('obj_cama', 'bed', 'Cama de matrimonio', 2250, 1150, 1600, 2000, 'rom_dorm1'),
    obj('obj_armario', 'wardrobe', 'Armario', 3650, 2400, 1200, 600, 'rom_dorm1', 90),
    obj('obj_banera', 'bathtub', 'Bañera', 4950, 525, 1700, 750, 'rom_bano'),
    obj('obj_lavabo', 'washbasin', 'Lavabo', 5950, 2400, 600, 450, 'rom_bano', 90),
    obj('obj_cama2', 'bed', 'Cama individual', 10650, 1150, 1000, 2000, 'rom_dorm2'),
    obj('obj_sofa', 'sofa', 'Sofá', 3600, 8350, 2200, 900, 'rom_salon'),
    obj('obj_mesa', 'table', 'Mesa de comedor', 5600, 6600, 1600, 900, 'rom_salon'),
    obj('obj_encimera', 'counter', 'Encimera', 10000, 8550, 3000, 600, 'rom_cocina')];
  p.measurements = [];
  // El piso base traía enlaces de catálogo de objetos que aquí no existen (el aparador y la lámpara retirada de
  // PSC-78): se quitan para no dejar enlaces huérfanos en un piso que no los necesita (corregido el 23/12/2026).
  delete p.extensions;
  return p;
}
// Lo que pide la persona (vector en mm, x a la derecha e y hacia abajo en el plano) y lo que debe pasar.
const MOVIMIENTOS = [
  {id: 'bano-600', title: 'Baño 600 mm a la derecha', roomId: 'rom_bano', dx: 600, dy: 0, ok: true},
  {id: 'pasillo-100', title: 'Pasillo 100 mm hacia abajo', roomId: 'rom_pasillo', dx: 0, dy: 100, ok: true},
  {id: 'bano-1200', title: 'Baño 1200 mm a la derecha: su puerta se quedaría atrás', roomId: 'rom_bano', dx: 1200, dy: 0, code: 'opening_changes_room'},
  {id: 'bano-1200-puerta', title: 'Baño 1200 mm a la derecha llevando su puerta', roomId: 'rom_bano', dx: 1200, dy: 0, carryOpenings: true, ok: true},
  {id: 'bano-1800-puerta', title: 'Baño 1800 mm a la derecha llevando sus huecos: la ventana está en la fachada', roomId: 'rom_bano', dx: 1800, dy: 0, carryOpenings: true, code: 'facade_opening'},
  {id: 'pasillo-300', title: 'Pasillo 300 mm hacia abajo: el tabique acabaría en medio de la puerta de entrada', roomId: 'rom_pasillo', dx: 0, dy: 300, code: 'wall_meets_opening'},
  {id: 'bano-arriba', title: 'Baño 300 mm hacia arriba: habría que mover la fachada', roomId: 'rom_bano', dx: 0, dy: -300, code: 'structural'},
  {id: 'dorm1-derecha', title: 'Dormitorio principal 300 mm a la derecha: su otro lado es fachada', roomId: 'rom_dorm1', dx: 300, dy: 0, code: 'structural'},
  {id: 'bano-izquierda', title: 'Baño 400 mm a la izquierda: el armario, que acompaña a su tabique, chocaría con la cama', roomId: 'rom_bano', dx: -400, dy: 0, code: 'new_conflict'},
  {id: 'bano-lejos', title: 'Baño 3700 mm a la izquierda: el Dormitorio principal desaparecería', roomId: 'rom_bano', dx: -3700, dy: 0, code: 'room-too-small'}];
const browserModule = () => `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc57Fixtures = ${JSON.stringify({piso: piso(), movimientos: MOVIMIENTOS})};\n`;
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'piso.json'), JSON.stringify(piso(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'movimientos.json'), JSON.stringify(MOVIMIENTOS, null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {piso, MOVIMIENTOS, browserModule};
