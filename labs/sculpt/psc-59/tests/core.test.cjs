/* SCULPT PSC-59 · Pruebas de las cotas motrices (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-59/tests/core.test.cjs
 * D = principio del donante (dimension-drive.ts y su prueba); R = propias de RUBIK. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Tracing = require(path.join(ROOT, 'js/tracing-core.js'));
const Layout = require(path.join(ROOT, 'js/room-layout.js'));
const Reference = require(path.join(ROOT, 'js/reference-project.js'));
const D = require('../src/dimension-drive-core.js');
const F = require('../fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const SALON_ANCHO = 'room:rom_salon:wal_eje|wal_oeste', SALON_FONDO = 'room:rom_salon:wal_norte|wal_oeste-medio';
const dim = (p, id) => D.dimensions(p).find(d => d.id === id);
const wall = (p, id) => p.walls.find(w => w.id === id);
const area = r => Math.abs(r.polygon.reduce((s, a, i) => { const b = r.polygon[(i + 1) % r.polygon.length]; return s + a.x * b.y - b.x * a.y; }, 0) / 2) / 1e6;

test('R · el proyecto de prueba es válido en estricto y fixtures.js coincide con el generador', () => {
  assert.doesNotThrow(() => Core.validate(F.vivienda(), {strict: true}));
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
});

test('D · entrada: mm por defecto, cm y m con coma decimal, relativa con signo, precisión de 1 mm', () => {
  const ok = (s, mm, cur) => assert.equal(D.parseValue(s, {currentMm: cur}).mm, mm, s);
  ok('4800', 4800); ok('4800 mm', 4800); ok('480 cm', 4800); ok('480,5 cm', 4805); ok('4,8 m', 4800); ok('4.8m', 4800);
  ok('+20 cm', 5000, 4800); ok('-200', 4600, 4800); ok('− 0,1 m', 4700, 4800);
  for (const bad of ['', 'abc', '4,8255 m', '0', '-5000 mm'])
    assert.equal(D.parseValue(bad, {currentMm: 4800}).ok, false, bad);
  assert.match(D.parseValue('4,8255 m').reason, /1 mm/);
});

test('R · cotas disponibles: luces de estancia, huecos y extremos libres; nada demolido', () => {
  const p = F.vivienda(), ds = D.dimensions(p);
  const count = k => ds.filter(d => d.kind === k).length;
  assert.deepEqual({room: count('room-clear'), gap: count('opening-gap'), width: count('opening-width'), length: count('wall-length')}, {room: 8, gap: 22, width: 11, length: 1});
  assert.equal(dim(p, SALON_ANCHO).valueMm, 4800); assert.equal(dim(p, SALON_ANCHO).label, 'Salón: ancho libre');
  assert.equal(dim(p, SALON_FONDO).valueMm, 3800); assert.equal(dim(p, SALON_FONDO).label, 'Salón: fondo libre');
  assert.deepEqual([dim(p, 'gap:opn_v-salon:before').valueMm, dim(p, 'gap:opn_v-salon:after').valueMm], [1650, 1650], 'la ventana está centrada entre caras interiores');
  assert.equal(dim(p, 'width:opn_v-salon').label, 'Ventana · Salón: anchura');
  assert.ok(!ds.some(d => /tabique-viejo|p-demolida/.test(d.id)));
  assert.equal(dim(p, 'length:wal_armario:end').valueMm, 2000);
});

test('D · la cota se aplica como delta y, medida de nuevo, da exactamente lo escrito (todas las clases)', () => {
  const p = F.vivienda();
  for (const [id, value, opts] of [[SALON_ANCHO, '5000', {moving: 'wal_eje'}], [SALON_FONDO, '+20 cm', {moving: 'wal_oeste-medio'}],
    ['gap:opn_v-salon:before', '1,2 m'], ['gap:opn_v-salon:after', '1000'], ['width:opn_v-salon', '1600'], ['width:opn_v-salon', '1601'], ['length:wal_armario:end', '2200']]) {
    const r = D.drive(p, id, value, opts);
    assert.equal(r.ok, true, `${id} ${value}: ${r.reason}`);
    assert.equal(dim(r.project, id).valueMm, D.parseValue(value, {currentMm: dim(p, id).valueMm}).mm, id);
    assert.doesNotThrow(() => Core.validate(r.project, {strict: true}));
  }
});

test('R · mover un tabique compartido actualiza las estancias de los dos lados; el área total se conserva', () => {
  const p = F.vivienda(), r = D.drive(p, SALON_ANCHO, '5000', {moving: 'wal_eje'});
  assert.equal(r.ok, true);
  assert.deepEqual(wall(r.project, 'wal_eje').start, {x: 5200, y: 0});
  assert.deepEqual(wall(r.project, 'wal_oeste-medio').end, {x: 5200, y: 4000}, 'el tabique en T se estira');
  assert.deepEqual(wall(r.project, 'wal_este-medio').start, {x: 5200, y: 4000}, 'y el del otro lado se acorta');
  const A = id => area(r.project.rooms.find(x => x.id === id)), A0 = id => area(p.rooms.find(x => x.id === id));
  assert.deepEqual([A('rom_salon'), A('rom_cocina')].map(v => +v.toFixed(2)), [19.00, 17.48]);
  assert.ok(Math.abs(A('rom_salon') + A('rom_cocina') - A0('rom_salon') - A0('rom_cocina')) < 1e-9);
  assert.equal(r.project.openings.find(o => o.id === 'opn_hueco-paso').offsetMm, 1800, 'el hueco de paso conserva su sitio físico');
  assert.deepEqual(r.project.openings.find(o => o.id === 'opn_p-salon-cocina'), p.openings.find(o => o.id === 'opn_p-salon-cocina'), 'la puerta del tabique movido va con él');
  assert.equal(Tracing.warnings(r.project).filter(w => w.code === 'W2').length, Tracing.warnings(p).filter(w => w.code === 'W2').length, 'sin avisos W2 nuevos');
  assert.match(Layout.resize.toString(), /estancia vecina/, 'hoy room-layout rechaza este caso');
  assert.throws(() => Layout.resize(p, {roomId: 'rom_salon', axis: 'width', value: 5000, fixed: 'left'}));
});

test('R · con una estancia rectangular aislada, el resultado coincide con FloorPlanRoomLayout.resize', () => {
  const p = F.estudio(), room = p.rooms[0];
  const width = D.dimensions(p).find(d => d.kind === 'room-clear' && d.valueMm === 4000);
  const right = width.walls.map(id => wall(p, id)).sort((a, b) => b.start.x - a.start.x)[0];
  const mine = D.drive(p, width.id, '4500', {moving: right.id}), theirs = Layout.resize(p, {roomId: room.id, axis: 'width', value: 4500, fixed: 'left'});
  assert.equal(mine.ok, true, mine.reason);
  assert.deepEqual(mine.project.walls, theirs.project.walls);
  assert.deepEqual(mine.project.rooms[0].polygon, theirs.project.rooms[0].polygon);
});

test('D · deshacer por la misma cota devuelve el proyecto idéntico (huecos incluidos)', () => {
  const p = F.vivienda();
  for (const [id, there, opts] of [[SALON_ANCHO, '5300', {moving: 'wal_eje'}], [SALON_FONDO, '3500', {moving: 'wal_oeste-medio'}], ['width:opn_v-salon', '1700'], ['length:wal_armario:end', '1500']]) {
    const a = D.drive(p, id, there, opts), back = D.drive(a.project, id, String(dim(p, id).valueMm), opts);
    assert.equal(back.ok, true, back.reason);
    assert.deepEqual(back.project, p, id);
  }
});

test('R · uniones en T: el tabique del armario se estira y su puerta conserva su sitio', () => {
  const p = F.vivienda(), r = D.drive(p, SALON_FONDO, '+20 cm', {moving: 'wal_oeste-medio'});
  assert.equal(r.ok, true);
  assert.deepEqual([wall(r.project, 'wal_armario').start, wall(r.project, 'wal_armario').end], [{x: 3600, y: 4200}, {x: 3600, y: 6000}]);
  assert.equal(r.project.openings.find(o => o.id === 'opn_p-armario').offsetMm, 300);
  assert.ok(r.changes.some(c => c.label === 'Puerta: conserva su sitio; distancia al inicio del muro 500 mm → 300 mm'));
  assert.deepEqual(wall(r.project, 'wal_este-medio'), wall(p, 'wal_este-medio'), 'el tabique en prolongación se queda: la unión la sostiene el eje');
});

test('R · un muro existente exterior o de carga no se mueve sin confirmación expresa', () => {
  const p = F.vivienda(), no = D.drive(p, SALON_ANCHO, '5000', {moving: 'wal_oeste'});
  assert.equal(no.code, 'structural'); assert.match(no.reason, /Confírmalo expresamente/);
  const yes = D.drive(p, SALON_ANCHO, '5000', {moving: 'wal_oeste', allowStructural: true});
  assert.equal(yes.ok, true, yes.reason);
  assert.equal(wall(yes.project, 'wal_oeste').start.x, -200);
  assert.equal(area(yes.project.rooms.find(r => r.id === 'rom_dormitorio')), 19.00, 'el dormitorio, al mismo lado, también crece');
});

test('D · resolución conservadora: cada caso que no encaja se rechaza con su motivo y sin tocar nada', () => {
  const p = F.vivienda(), snapshot = JSON.stringify(p);
  const code = (proj, id, v, o) => D.drive(proj, id, v, o).code;
  assert.equal(code(p, 'room:nada', '1000'), 'not-drivable');
  assert.equal(code(p, SALON_ANCHO, 'cinco metros'), 'bad-input');
  assert.equal(code(p, SALON_ANCHO, '5000', {moving: 'wal_norte'}), 'bad-moving');
  assert.equal(code(p, 'length:wal_armario:end', '4000'), 'covers-opening', 'el armario taparía la balconera');
  assert.equal(code(p, SALON_ANCHO, '2400', {moving: 'wal_eje'}), 'covers-opening', 'el tabique quedaría delante de la ventana del salón');
  assert.equal(code(p, SALON_FONDO, '3100', {moving: 'wal_oeste-medio'}), 'hits-object', 'el tabique chocaría con el sofá');
  assert.equal(code(p, SALON_FONDO, '2200', {moving: 'wal_oeste-medio'}), 'object-outside', 'el sofá quedaría en el dormitorio');
  assert.equal(code(p, 'room:rom_cocina:wal_eje|wal_este', '400', {moving: 'wal_eje'}), 'room-too-small');
  assert.equal(code(p, 'room:rom_cocina:wal_eje|wal_este', '600', {moving: 'wal_eje'}), 'opening-outside', 'el hueco de paso se saldría del tabique acortado');
  assert.equal(code(p, 'width:opn_v-salon', '200'), 'opening-too-small');
  assert.equal(D.drive(p, 'width:opn_p-salon-cocina', '+1500 mm').ok, true, 'centrada, una puerta de 2300 mm aún cabe entre caras (150–3950)');
  assert.equal(code(p, 'width:opn_p-salon-cocina', '+3000 mm', {anchor: 'start'}), 'covers-opening', 'de 1500 a 5300 mm cruzaría la cara del tabique en 3950');
  assert.equal(code(p, 'width:opn_v-salon', '+5100 mm', {anchor: 'start'}), 'opening-overlap', 'la ventana del salón llegaría a la de la cocina');
  assert.equal(JSON.stringify(p), snapshot, 'ningún rechazo cambia el proyecto de entrada');
});

test('R · uniones que no pueden seguir: en ángulo, en prolongación sin apoyo, y la vecina que se queda sin luz', () => {
  const oblique = F.vivienda(); wall(oblique, 'wal_armario').end = {x: 4600, y: 6000};
  assert.equal(D.drive(oblique, SALON_FONDO, '+20 cm', {moving: 'wal_oeste-medio'}).code, 'oblique-joint');
  const loose = F.vivienda();
  loose.walls = loose.walls.filter(w => w.id !== 'wal_eje'); loose.openings = loose.openings.filter(o => o.wallId !== 'wal_eje');
  assert.equal(D.drive(loose, SALON_FONDO, '+20 cm', {moving: 'wal_oeste-medio'}).code, 'collinear-joint');
  const empty = F.vivienda(); empty.objects = []; empty.openings = empty.openings.filter(o => !['wal_este-medio', 'wal_norte', 'wal_sur'].includes(o.wallId));
  const r = D.drive(empty, SALON_ANCHO, '9300', {moving: 'wal_eje'});
  assert.equal(r.code, 'room-too-small'); assert.match(r.reason, /Cocina|Comedor/);
});

test('R · una cota dibujada por la persona sobre la cara del muro movido bloquea el cambio', () => {
  const p = F.vivienda(); p.measurements = [{id: 'msr_salon', a: {x: 150, y: 2000}, b: {x: 4950, y: 2000}}];
  assert.doesNotThrow(() => Core.validate(p, {strict: true}));
  assert.equal(D.drive(p, SALON_ANCHO, '5000', {moving: 'wal_eje'}).code, 'measurement');
});

test('R · misma medida: no se cambia nada y se dice', () => {
  const p = F.vivienda(), r = D.drive(p, SALON_ANCHO, '4800', {moving: 'wal_eje'});
  assert.equal(r.ok, true); assert.equal(r.unchanged, true); assert.equal(r.project, p);
});

test('R · proyecto de ejemplo con nombres en chino: cotas y cambios sin CJK cuando hay nombre visible', () => {
  const p = JSON.parse(JSON.stringify(Reference)), names = (r, i) => `Estancia ${i + 1}`;
  const ds = D.dimensions(p, {displayName: names});
  assert.ok(ds.length > 0);
  assert.ok(!CJK.test(JSON.stringify(ds.map(d => d.label))));
  const room = ds.find(d => d.kind === 'room-clear'), tries = room.walls.map(id => D.drive(p, room.id, `+10`, {moving: id, allowStructural: true, displayName: names}));
  assert.ok(!CJK.test(JSON.stringify(tries.map(t => [t.reason, t.changes && t.changes.map(c => c.label)]))));
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-59|dimension-drive-core|RubikDimensionDriveLab/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
