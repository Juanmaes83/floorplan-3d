/* SCULPT PSC-78 · Pruebas de la lista de materiales (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-78/tests/core.test.cjs
 * D = principio del donante (scene-material-refs.ts, scene-materials.ts); R = propias de RUBIK. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Q = require(path.join(ROOT, 'js/quantity-core.js'));
const FT = require(path.join(ROOT, 'js/finish-takeoff-core.js'));
const Tokens = require(path.join(ROOT, 'js/material-tokens-core.js'));
const Moodboard = require(path.join(ROOT, 'js/moodboard-core.js'));
const M = require('../src/material-list-core.js');
const F = require('../fixtures/build.cjs');
const Base = require('../../psc-59/fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const HAN = (...cp) => String.fromCodePoint(...cp);          // sin caracteres chinos literales en el código
const copy = v => JSON.parse(JSON.stringify(v));
const row = (b, room, slot, materialId) => b.rooms.find(r => r.roomId === room).finishes.filter(f => f.slot === slot && (materialId === undefined || f.materialId === materialId));

test('R · el proyecto de prueba es válido en estricto, fixtures.js coincide y la geometría es la de PSC-59', () => {
  const p = F.obra();
  assert.doesNotThrow(() => Core.validate(p, {strict: true}));
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/obra.json'), 'utf8')), p);
  // Corregido el 23/12/2026: el aparador estaba en x = 7000, dentro del barrido de la puerta de entrada (lo vio PSC-05).
  const LR = require(path.join(ROOT, 'js/layout-review.js'));
  assert.deepEqual(LR.review(p).findings.filter(f => ['solape', 'puerta', 'escalera'].includes(f.code)), [], 'sin choques de distribución');
  const base = Base.vivienda();
  for (const k of ['openings', 'measurements']) assert.deepEqual(p[k], base[k], k);
  assert.deepEqual(p.walls.map(w => [w.id, w.start, w.end, w.status]), base.walls.map(w => [w.id, w.start, w.end, w.status]));
  assert.deepEqual(p.rooms.map(r => r.polygon), base.rooms.map(r => r.polygon));
  assert.ok(!CJK.test(JSON.stringify(p)));
});

test('D · un único recorrido encuentra cada referencia, esté donde esté; las declaraciones no son usos', () => {
  const p = F.obra();
  assert.deepEqual(M.refs(p).map(r => `${r.at}=${r.materialId}@${r.owner}`).sort(), [
    'roofParapet.materialId=mat_pintura@null',
    'rooms[0].floorMaterialId=mat_wood@rom_salon', 'rooms[1].floorMaterialId=mat_tile@rom_cocina',
    'rooms[2].floorMaterialId=mat_tile-importado@rom_comedor', 'rooms[3].floorMaterialId=mat_wood@rom_dormitorio',
    'walls[0].surfaceMaterialId=mat_mortero@wal_norte', 'walls[4].surfaceMaterialId=mat_pintura@wal_eje',
    'walls[5].surfaceMaterialId=mat_pintura@wal_oeste-medio', 'walls[6].surfaceMaterialId=mat_pintura@wal_este-medio',
    'walls[7].surfaceMaterialId=mat_pintura@wal_armario'].sort());
  // Un campo nuevo, en cualquier profundidad, cuenta sin tocar el recorrido; un texto que solo se parece, no.
  const q = copy(p);
  q.extensions['x-lab-futuro'] = {capas: [{id: 'cap_1', acabadoMaterialId: 'mat_marmol'}]};
  q.rooms[0].name = 'mat_marmol';
  assert.ok(M.refs(q).some(r => r.at === 'extensions.x-lab-futuro.capas[0].acabadoMaterialId' && r.owner === 'cap_1'));
  assert.equal(M.refs(q).filter(r => r.materialId === 'mat_marmol').length, 1);
  assert.equal(M.isMaterialKey('materialId') && M.isMaterialKey('floorMaterialId') && !M.isMaterialKey('MaterialId') && !M.isMaterialKey('materials'), true);
});

test('R · hallazgo: rubik-materiales.json y el moodboard no ven el material del peto; el recorrido único sí', () => {
  const p = F.obra();
  const doc = Tokens.materialsDoc({project: p});
  assert.equal(doc.assignments.filter(a => a.requested.projectMaterialId === 'mat_pintura').length, 4, 'solo los cuatro tabiques');
  assert.ok(!doc.assignments.some(a => /parapet/i.test(a.target.kind)));
  const mood = Moodboard.derive(p);
  assert.equal(mood.walls.find(w => w.materialId === 'mat_pintura').count, 4);
  assert.equal(M.usage(p).counts.mat_pintura, 5, 'cuatro tabiques y el peto');
  assert.ok(M.book(p).totals.find(t => t.materialId === 'mat_pintura').where.includes('Peto'));
});

test('D · usos, materiales sin uso y referencias rotas salen del mismo recorrido', () => {
  const p = F.obra();
  assert.deepEqual(M.usage(p), {counts: {mat_wood: 2, mat_tile: 1, 'mat_tile-importado': 1, mat_marmol: 0, mat_pintura: 5, mat_mortero: 1}, unused: ['mat_marmol'], broken: []});
  // Un proyecto que el validador rechazaría (referencia a un material que no existe) no rompe la lectura: lo señala.
  const q = copy(p); q.rooms[1].floorMaterialId = 'mat_borrado';
  assert.throws(() => Core.validate(q, {strict: true}));
  assert.deepEqual(M.usage(q).broken, [{materialId: 'mat_borrado', at: 'rooms[1].floorMaterialId', owner: 'rom_cocina'}]);
  assert.equal(M.usage(q).counts.mat_tile, 0);
});

test('D · duplicados: misma categoría y mismo aspecto, sin importar el orden de las claves, las mayúsculas del color ni el nombre', () => {
  const p = F.obra();
  assert.deepEqual(M.duplicates(p), [{keep: 'mat_tile', drop: ['mat_tile-importado'], category: 'floor'}]);
  assert.ok(M.equal({a: 1, b: {c: [1, 2]}}, {b: {c: [1, 2]}, a: 1}) && !M.equal({a: [1, 2]}, {a: [2, 1]}) && !M.equal({a: 1}, {a: 1, b: undefined}));
  const q = copy(p);
  q.materials.push({id: 'mat_pared-gris', name: 'Gris', category: 'wall', appearance: {color: '#d9d4c7', repeatMm: {x: 600, y: 600}}});
  assert.equal(M.duplicates(q).length, 1, 'el mismo aspecto en otra categoría no es un duplicado');
  q.materials.find(m => m.id === 'mat_tile-importado').appearance.repeatMm.x = 300;
  assert.deepEqual(M.duplicates(q), [], 'otra repetición es otro material');
  // Se conserva el más usado.
  const r = copy(p); r.rooms[0].floorMaterialId = 'mat_tile-importado';
  assert.deepEqual(M.duplicates(r)[0].keep, 'mat_tile-importado');
});

test('D · remap reescribe solo campos de material y conserva la identidad de lo que no cambia', () => {
  const p = F.obra(); p.rooms[3].name = 'mat_tile-importado';
  const next = M.remap(p, new Map([['mat_tile-importado', 'mat_tile']]));
  assert.notEqual(next, p);
  assert.equal(next.rooms[2].floorMaterialId, 'mat_tile');
  assert.equal(next.rooms[3].name, 'mat_tile-importado', 'un nombre no es una referencia');
  for (const k of ['walls', 'openings', 'objects', 'materials', 'extensions', 'roofParapet']) assert.equal(next[k], p[k], k);
  assert.equal(next.rooms[0], p.rooms[0]);
  assert.equal(M.remap(p, new Map([['mat_inexistente', 'mat_tile']])), p);
});

test('R · unificar duplicados: reescribe, retira la declaración, valida en estricto y no toca la entrada', () => {
  const p = F.obra(), before = JSON.stringify(p);
  const r = M.merge(p, 'mat_tile-importado', 'mat_tile');
  assert.equal(r.ok, true);
  assert.deepEqual(r.rewritten, ['rooms[2].floorMaterialId']);
  assert.equal(r.project.rooms[2].floorMaterialId, 'mat_tile');
  assert.deepEqual(r.project.materials.map(m => m.id), ['mat_wood', 'mat_tile', 'mat_marmol', 'mat_pintura', 'mat_mortero']);
  assert.doesNotThrow(() => Core.validate(r.project, {strict: true}));
  assert.equal(JSON.stringify(p), before);
  const b = M.book(r.project);
  assert.deepEqual(b.checks.duplicates, []);
  assert.equal(b.totals.find(t => t.materialId === 'mat_tile').floorM2, 36.48);
  assert.deepEqual(b.totals.find(t => t.materialId === 'mat_tile').where, ['Cocina', 'Comedor']);
  // Rechazos con motivo.
  assert.equal(M.merge(p, 'mat_wood', 'mat_pintura').code, 'category-mismatch');
  assert.match(M.merge(p, 'mat_wood', 'mat_pintura').reason, /Suelo.*Pared/);
  assert.equal(M.merge(p, 'mat_wood', 'mat_wood').code, 'same-material');
  assert.equal(M.merge(p, 'mat_nada', 'mat_wood').code, 'unknown-material');
  assert.equal(JSON.stringify(p), before);
});

test('R · retirar materiales sin uso', () => {
  const p = F.obra();
  const r = M.prune(p);
  assert.deepEqual(r.removed, ['mat_marmol']);
  assert.doesNotThrow(() => Core.validate(r.project, {strict: true}));
  assert.equal(M.prune(r.project).code, 'nothing-to-prune');
  assert.equal(p.materials.length, 6);
  // Tras unificar, el duplicado ya no está declarado: no hay nada más que retirar que el mármol.
  assert.deepEqual(M.prune(M.merge(p, 'mat_tile-importado', 'mat_tile').project).removed, ['mat_marmol']);
});

test('R · lista por estancia: suelo, paredes por material, rodapié, huecos y mobiliario con las cantidades del producto', () => {
  const p = F.obra(), b = M.book(p), level = Q.level(p), take = FT.calculate(p, level.quantities);
  assert.deepEqual(b.rooms.map(r => [r.name, r.areaM2]), [['Salón', 18.24], ['Cocina', 18.24], ['Comedor', 18.24], ['Dormitorio', 18.24]]);
  // Salón: pintura = cara del tabique eje (3,8 m × 2,7 − puerta 0,8×2,1) + cara del tabique medio (4,8 × 2,7 − corredera 1,6×2,1).
  const [pint] = row(b, 'rom_salon', 'wall', 'mat_pintura');
  assert.equal(pint.qty, Math.round((3.8 * 2.7 - 0.8 * 2.1 + 4.8 * 2.7 - 1.6 * 2.1) * 100) / 100);
  assert.deepEqual(pint.notes, ['el mismo material va en la otra cara (Cocina, Dormitorio)']);
  const [mort] = row(b, 'rom_salon', 'wall', 'mat_mortero');
  assert.deepEqual([mort.qty, mort.notes], [11.16, ['el mismo material va en la otra cara (exterior)']]);
  assert.equal(row(b, 'rom_salon', 'wall', null)[0].fallback, 'Acabado predeterminado (sin material asignado)');
  // El tabique nuevo del armario no está en el contorno del dormitorio: sus dos caras enteras cuentan dentro.
  const arm = row(b, 'rom_dormitorio', 'wall', 'mat_pintura').find(f => f.walls.includes('wal_armario'));
  assert.deepEqual([arm.qty, arm.notes], [7.86, ['obra nueva', 'muro dentro de la estancia: cuenta sus caras enteras']]);
  // Ninguna fila sale del tabique demolido.
  assert.ok(!JSON.stringify(b.rooms.concat(b.outside)).includes('wal_tabique-viejo'));
  // Rodapié: el de FloorPlanFinishTakeoff.
  for (const r of take.rooms) assert.equal(row(b, r.roomId, 'skirting')[0].qty, Math.round(r.netM * 100) / 100);
  // Huecos y a qué dan.
  assert.deepEqual(b.rooms.find(r => r.roomId === 'rom_dormitorio').openings.map(o => `${o.label}→${o.to}`).sort(),
    ['Corredera→Salón', 'Puerta→Comedor', 'Puerta→la misma estancia', 'Ventana→exterior', 'Ventana→exterior']);
  // Mobiliario: el aparador lleva su producto de catálogo; el resto, genérico.
  const items = b.rooms.find(r => r.roomId === 'rom_comedor').items;
  assert.deepEqual(items.map(i => [i.objectId, i.product && i.product.sku]), [['obj_mesa-comedor', null], ['obj_aparador', 'QA-LUMEN-160-NG']]);
  assert.equal(items[1].product.representation, 'Volumen genérico con sus medidas');
  assert.deepEqual(b.products.map(l => [l.label, l.count, l.sku]), [['Sofá (genérico)', 1, null], ['Mesa (genérico)', 2, null], ['Aparador Lumen 160 nogal', 1, 'QA-LUMEN-160-NG'], ['Cama (genérico)', 1, null]]);
});

test('R · exterior, peto, totales y comprobaciones; la lista concuerda con FloorPlanQuantities', () => {
  const p = F.obra(), b = M.book(p);
  assert.deepEqual(b.outside.finishes.map(f => [f.materialId, f.qty, f.walls]), [['mat_mortero', 23.4, ['wal_norte']], [null, 63.54, ['wal_este', 'wal_sur', 'wal_oeste']]]);
  assert.deepEqual([b.outside.parapet.materialName, b.outside.parapet.qty, b.outside.parapet.status], ['Pintura plástica blanca mate', null, 'unavailable']);
  assert.deepEqual(b.totals.map(t => [t.materialId, t.uses, t.floorM2, t.wallM2]), [
    ['mat_wood', 2, 36.48, 0], ['mat_tile', 1, 18.24, 0], ['mat_tile-importado', 1, 18.24, 0], ['mat_marmol', 0, 0, 0],
    ['mat_pintura', 5, 0, 82.26], ['mat_mortero', 1, 0, 45.72]]);
  for (const f of Q.level(p).quantities.floorMaterials) assert.equal(b.totals.find(t => t.materialId === f.materialId).floorM2, f.areaM2);
  assert.deepEqual(b.checks.agree, {floor: true, uses: true});
  assert.deepEqual(b.checks.unused, [{materialId: 'mat_marmol', name: 'Mármol blanco'}]);
  assert.deepEqual(b.checks.orphanLinks, [{objectId: 'obj_lampara-retirada', sku: 'QA-ORBE-40-AM'}]);
  assert.deepEqual(b.others, []);
});

test('D · una referencia en un sitio que la lista no sabe medir se enseña como «otra referencia», no se calla', () => {
  const p = F.obra();
  p.extensions['x-lab-futuro'] = {materialId: 'mat_marmol'};
  p.walls.find(w => w.id === 'wal_tabique-viejo').surfaceMaterialId = 'mat_mortero';
  assert.doesNotThrow(() => Core.validate(p, {strict: true}));
  const b = M.book(p);
  assert.deepEqual(b.others.map(o => [o.at, o.materialId, o.owner]), [['walls[8].surfaceMaterialId', 'mat_mortero', 'wal_tabique-viejo'], ['extensions.x-lab-futuro.materialId', 'mat_marmol', null]]);
  assert.deepEqual(b.checks.unused, []);
  assert.ok(b.totals.find(t => t.materialId === 'mat_marmol').where.includes('Otras referencias'));
  assert.deepEqual(b.checks.agree, {floor: true, uses: true});
  assert.equal(Tokens.materialsDoc({project: p}).assignments.filter(a => a.requested.projectMaterialId === 'mat_marmol').length, 0);
});

test('R · nombres visibles: nada en chino aunque el dato lo tenga; los nombres latinos pasan intactos', () => {
  const p = F.obra();
  p.rooms[0].name = HAN(0x5ba2, 0x5385);
  p.materials[0].name = HAN(0x6728, 0x5730, 0x677f);
  p.objects[0].name = HAN(0x6c99, 0x53d1);
  const b = M.book(p), csv = M.toCsv(b);
  assert.equal(b.rooms[0].name, 'Estancia 1');
  assert.equal(b.totals[0].name, 'Material 1');
  assert.equal(b.rooms[0].items[0].name, 'Sofá');
  assert.ok(!CJK.test(JSON.stringify(b)) && !CJK.test(csv));
  assert.equal(M.book(F.obra()).rooms[1].name, 'Cocina');
});

test('R · CSV: separador «;», coma decimal, BOM, comillas dobladas y sin fórmulas', () => {
  const p = F.obra();
  p.objects[0].name = '=HIPERVINCULO("x")';
  const csv = M.toCsv(M.book(p)), lines = csv.slice(1).trim().split('\r\n');
  assert.equal(csv[0], '\uFEFF');
  assert.equal(lines[0], '"Estancia";"Partida";"Material o producto";"Referencia";"Cantidad";"Unidad";"Estado";"Notas"');
  assert.ok(lines.includes('"Salón";"Suelo";"Tarima de roble";"mat_wood";"18,24";"m²";"Estimada";""'));
  assert.ok(lines.some(l => l.startsWith('"Salón";"Mobiliario";"\'=HIPERVINCULO(""x"") (genérico)"')));
  assert.ok(lines.includes('"Exterior";"Peto de cubierta";"Pintura plástica blanca mate";"mat_pintura";"";"m²";"No disponible";"medición no disponible: la longitud del peto depende de la cubierta, que este laboratorio no calcula"'));
  const b = M.book(F.obra());
  const expected = 1 + b.rooms.reduce((s, r) => s + r.finishes.length + r.openings.length + r.items.length, 0) + b.outside.finishes.length + 1 + b.outside.items.length;
  assert.equal(lines.length, expected);
});

test('R · leer no cambia el proyecto', () => {
  const p = F.obra(), before = JSON.stringify(p);
  M.book(p); M.usage(p); M.duplicates(p); M.toCsv(M.book(p));
  assert.equal(JSON.stringify(p), before);
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-78|material-list-core|RubikMaterialListLab/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
