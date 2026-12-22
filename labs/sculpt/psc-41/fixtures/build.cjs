/* SCULPT PSC-41 · Datos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-41/fixtures/build.cjs   → escribe los JSON y fixtures.js
 *  · vivienda: la de PSC-03 (puertas con y sin giro, corredera, hueco de paso, tabique nuevo y otro demolido).
 *  · lotes: lo que pediría el asistente.
 *     - reforma: ensanchar el paso entre Cocina y Comedor, abrir una ventana en el Comedor y mover la mesa (se acepta);
 *     - con-notas: lo que las guardas arreglan y dicen (redondeo, nada que cambiar, quitar un giro, quitar un muro con su puerta);
 *     - rechazos: un lote por cada motivo de rechazo, con el código que debe dar. */
'use strict';
const fs = require('fs'), path = require('path');
const Base = require('../../psc-03/fixtures/build.cjs');
function vivienda() { const p = Base.tal(); p.id = 'prj_psc41-vivienda'; p.name = 'Vivienda de prueba · escritura protegida'; return p; }
const win = (id, wallId, offsetMm, widthMm) => ({id, wallId, kind: 'window', offsetMm, widthMm, heightMm: 1200, sillHeightMm: 900});
const reforma = {title: 'Ensanchar el paso a la cocina, abrir una ventana en el comedor y centrar la mesa', ops: [
  {op: 'update', collection: 'openings', id: 'opn_hueco-paso', data: {offsetMm: 1800, widthMm: 1600}},
  {op: 'create', collection: 'openings', item: win('opn_v-comedor-sur', 'wal_sur', 3000, 1200)},
  {op: 'update', collection: 'objects', id: 'obj_mesa-comedor', data: {position: {x: 7200, y: 5900}}}]};
const conNotas = {title: 'Quitar el armario y retocar puertas', ops: [
  {op: 'update', collection: 'openings', id: 'opn_p-sin-giro', data: {widthMm: 849.6, kind: 'door'}},
  {op: 'update', collection: 'openings', id: 'opn_v-salon', data: {widthMm: 1500}},
  {op: 'update', collection: 'openings', id: 'opn_p-salon-cocina', data: {swing: null}},
  {op: 'delete', collection: 'walls', id: 'wal_armario', cascade: true},
  {op: 'create', collection: 'walls', item: {id: 'wal_banco', start: {x: 5600, y: 600}, end: {x: 7600, y: 600}, thicknessMm: 100, heightMm: 900, structure: 'low', status: 'new'}}]};
const many = Array.from({length: 41}, (_, i) => ({op: 'update', collection: 'objects', id: 'obj_sofa', data: {rotationDeg: i % 2 ? 0 : 90}}));
const rechazos = [
  {title: 'Crear una puerta con un id que ya existe', code: 'node_exists', ops: [{op: 'create', collection: 'openings', item: {...win('opn_acceso', 'wal_norte', 4000, 900)}}]},
  {title: 'Mover un mueble que no existe', code: 'not_found', ops: [{op: 'update', collection: 'objects', id: 'obj_lampara', data: {position: {x: 100, y: 100}}}]},
  {title: 'Cambiar el id de la puerta de entrada', code: 'identity_change', ops: [{op: 'update', collection: 'openings', id: 'opn_acceso', data: {id: 'opn_puerta'}}]},
  {title: 'Pintar un tabique con un campo que no existe', code: 'unknown_field', ops: [{op: 'update', collection: 'walls', id: 'wal_eje', data: {color: '#ffffff'}}]},
  {title: 'Dejar un tabique sin altura', code: 'field_required', ops: [{op: 'update', collection: 'walls', id: 'wal_eje', data: {heightMm: null}}]},
  {title: 'El asistente abre una ventana y la da por revisada', code: 'review_reserved', ops: [{op: 'create', collection: 'openings', item: {...win('opn_v-cocina-2', 'wal_este', 1500, 1000), source: {method: 'manual', review: 'confirmed'}}}]},
  {title: 'Inclinar el tabique del armario', code: 'activation_pending', ops: [{op: 'update', collection: 'walls', id: 'wal_armario', data: {heightEndMm: 2400}}]},
  {title: 'Quitar el tabique entre Salón y Cocina sin sus puertas', code: 'has_dependents', ops: [{op: 'delete', collection: 'walls', id: 'wal_eje'}]},
  {title: 'Quitar la tarima, que es el suelo del Salón', code: 'in_use', ops: [{op: 'delete', collection: 'materials', id: 'mat_wood'}]},
  {title: 'Abrir una ventana en un muro que no existe', code: 'dangling_reference', ops: [{op: 'create', collection: 'openings', item: win('opn_v-patio', 'wal_patio', 500, 900)}]},
  {title: 'Abrir una puerta en el tabique que se va a demoler', code: 'host_demolished', ops: [{op: 'create', collection: 'openings', item: {id: 'opn_p-nueva', wallId: 'wal_tabique-viejo', kind: 'door', offsetMm: 1400, widthMm: 300, heightMm: 2100, sillHeightMm: 0}}]},
  {title: 'Llevar la ventana del Salón más allá del muro', code: 'opening_outside_wall', ops: [{op: 'update', collection: 'openings', id: 'opn_v-salon', data: {offsetMm: 9000}}]},
  {title: 'Abrir una ventana encima de la del Salón', code: 'openings_overlap', ops: [{op: 'create', collection: 'openings', item: win('opn_v-salon-2', 'wal_norte', 2500, 1000)}]},
  {title: 'Bajar el tabique del hueco de paso a 2 m', code: 'wall_too_low', ops: [{op: 'update', collection: 'walls', id: 'wal_este-medio', data: {heightMm: 2000}}]},
  {title: 'Dar a un tabique un grosor negativo', code: 'invalid_update', ops: [{op: 'update', collection: 'walls', id: 'wal_eje', data: {thicknessMm: -50}}]},
  {title: 'Poner la mesa de centro sobre el sofá', code: 'new_conflict', ops: [{op: 'update', collection: 'objects', id: 'obj_mesa-centro', data: {position: {x: 2300, y: 2700}}}]},
  {title: 'Quitar la puerta del armario y luego ensancharla', code: 'deleted_in_batch', ops: [{op: 'delete', collection: 'openings', id: 'opn_p-armario'}, {op: 'update', collection: 'openings', id: 'opn_p-armario', data: {widthMm: 800}}]},
  {title: 'Una reforma de tres pasos buenos y un cuarto que no vale', code: 'has_dependents', atomic: true, ops: [...reforma.ops, {op: 'delete', collection: 'walls', id: 'wal_eje'}]},
  {title: 'Una operación que no existe', code: 'invalid_input', ops: [{op: 'move', collection: 'objects', id: 'obj_sofa'}]},
  {title: 'Un lote de 41 operaciones', code: 'batch_too_large', ops: many},
  {title: 'Un lote que no cambia nada', code: 'no_change', ops: [{op: 'update', collection: 'objects', id: 'obj_sofa', data: {rotationDeg: 0}}]}];
const LOTES = {reforma, conNotas, rechazos};
const ALL = {vivienda};
const ascii = s => s.replace(/[\u2E80-\uFFEF]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
function browserModule() {
  return `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc41Fixtures = ${ascii(JSON.stringify({vivienda: vivienda(), lotes: LOTES}, null, 1))};\n`;
}
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'vivienda.json'), ascii(JSON.stringify(vivienda(), null, 2)) + '\n');
  fs.writeFileSync(path.join(__dirname, 'lotes.json'), ascii(JSON.stringify(LOTES, null, 2)) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {vivienda, LOTES, ALL, browserModule};
