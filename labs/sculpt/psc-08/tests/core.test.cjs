/* SCULPT PSC-08 · Pruebas de los tipos de muro por capas (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-08/tests/core.test.cjs
 * D = principio del donante (wall-assembly.ts, wall-type.ts); R = propias. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Q = require(path.join(ROOT, 'js/quantity-core.js'));
const T = require('../src/wall-types-core.js');
const F = require('../fixtures/build.cjs');
const Base = require('../../psc-03/fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const HAN = (...cp) => String.fromCodePoint(...cp);
const NAMES = Object.keys(F.ALL);
const line = (m, key) => (m.lines.find(l => l.key === key) || {}).value;
const net = (p, ids) => Math.round(ids.reduce((s, id) => s + Q.wall(p, id).quantities.faceNetAreaM2, 0) * 100) / 100;
const FACADES = ['wal_norte', 'wal_este', 'wal_sur', 'wal_oeste'];

test('R · proyectos de prueba: válidos, fixtures.js coincide y sin chino', () => {
  for (const k of NAMES) assert.doesNotThrow(() => Core.validate(F.ALL[k](), {strict: true}), k);
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
  for (const k of NAMES) assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname, `../fixtures/${k}.json`), 'utf8')), F.ALL[k](), k);
  const base = Base.tal(), sin = F.sinTipos();
  assert.deepEqual({...sin, id: base.id, name: base.name}, base, '«sin-tipos» es la vivienda de PSC-03');
  for (const k of NAMES.slice(1)) assert.deepEqual(T.read(F.ALL[k]()).problems, [], k);
  assert.ok(!CJK.test(JSON.stringify(NAMES.map(k => F.ALL[k]()))));
});

test('D · tipos de partida: capas con grosor, total = suma, todos «sin verificar» y válidos', () => {
  assert.deepEqual(T.PRESETS.map(t => [t.id, T.total(t)]), [['fachada-ladrillo-camara', 295], ['fachada-ladrillo-trasdosado', 201],
    ['fachada-bloque', 230], ['tabique-lhd', 100], ['tabique-pyl-100', 100], ['tabique-pyl-doble', 98]]);
  for (const t of T.PRESETS) {
    assert.deepEqual(T.validateType(t), [], t.id);
    assert.equal(t.verified, false); assert.match(t.note, /sin verificar/);
    assert.ok(Object.isFrozen(t));
  }
});

test('R · la extensión no cambia nada del producto: mediciones y presupuesto iguales con y sin ella', () => {
  const sin = F.sinTipos(), con = F.conTipos();
  assert.ok(con.extensions[T.KEY]); assert.ok(!sin.extensions[T.KEY]);
  assert.deepEqual(Q.home(con), Q.home(sin));
  assert.deepEqual(T.today(con), T.today(sin));
});

test('R · sin tipos se mide exactamente como hoy', () => {
  const p = F.sinTipos(), m = T.measure(p), hoy = Object.fromEntries(T.today(p).map(l => [l.key, l.value]));
  assert.equal(line(m, 'pintura:interior'), hoy.paint);
  assert.equal(line(m, 'sin-tipo:nuevo'), hoy['partition-new']);
  assert.equal(line(m, 'sin-tipo:demolicion'), hoy.demolition);
  assert.deepEqual(m.findings.map(f => f.code), ['untyped']);
});

test('R · hallazgo: hoy la pintura interior cuenta la cara exterior de las fachadas', () => {
  const p = F.conTipos(), m = T.measure(p), hoy = T.today(p).find(l => l.key === 'paint').value;
  assert.equal(hoy, 260.46);
  assert.equal(line(m, 'pintura:interior'), 173.52);
  assert.equal(Math.round((hoy - line(m, 'pintura:interior')) * 100) / 100, net(p, FACADES), 'la diferencia es justo una cara de cada fachada');
  assert.equal(m.lines.some(l => l.key === 'pintura:exterior'), false, 'la fachada con monocapa no se pinta');
});

test('R · obra nueva: cada capa se mide en su partida; hoy todo va a «Tabiquería nueva», fachadas incluidas', () => {
  const p = F.obraNueva(), m = T.measure(p), hoy = T.today(p).find(l => l.key === 'partition-new').value;
  const LHD = ['wal_eje', 'wal_oeste-medio', 'wal_este-medio'];
  assert.equal(hoy, net(p, [...FACADES, ...LHD, 'wal_armario']));
  assert.equal(line(m, 'capa:leaf:Ladrillo perforado:115'), net(p, FACADES));
  assert.equal(line(m, 'capa:insulation:Lana mineral:50'), net(p, FACADES));
  assert.equal(line(m, 'capa:leaf:Ladrillo hueco doble:70'), Math.round((net(p, FACADES) + net(p, LHD)) * 100) / 100, 'hoja interior de fachada + tabiques');
  assert.equal(line(m, 'capa:interior-finish:Enlucido de yeso:15'), Math.round((net(p, FACADES) + 2 * net(p, LHD)) * 100) / 100, 'una cara en fachada, dos en tabique');
  assert.equal(line(m, 'capa:interior-finish:Placa de yeso laminado:15'), Math.round(2 * net(p, ['wal_armario']) * 100) / 100);
  assert.ok(m.lines.find(l => l.key === 'capa:cavity:Cámara de aire:30').description === 'Cámara de aire 30 mm');
});

test('D · lado exterior: el que no tiene estancia; capas de fuera a dentro; tabiques con acabado en las dos caras', () => {
  const r = T.resolve(F.conTipos()), W = id => r.walls.find(x => x.wallId === id);
  // wal_norte va de oeste a este con y hacia abajo: su izquierda es la casa, su derecha la calle.
  assert.equal(W('wal_norte').exteriorSide, -1);
  assert.deepEqual(W('wal_norte').layers.map(l => l.material), ['Enlucido de yeso', 'Ladrillo hueco doble', 'Cámara de aire', 'Lana mineral', 'Ladrillo perforado', 'Mortero monocapa']);
  assert.deepEqual(W('wal_norte').layers.at(-1).fromLeftMm, [282.5, 297.5], '295 mm centrados en 300');
  assert.match(W('wal_norte').notes[0], /dentro de la tolerancia de 10 mm/);
  assert.equal(W('wal_eje').exteriorSide, null);
  assert.deepEqual(W('wal_eje').layers.filter(l => l.face).map(l => l.face), ['left', 'right']);
  assert.equal(W('wal_eje').label, 'Tabique entre Salón, Dormitorio, Cocina y Comedor');
});

test('R · reforma: la demolición va por tipo y lo nuevo por capas', () => {
  const p = F.reforma(), m = T.measure(p);
  assert.equal(line(m, 'demolicion:tabique-lhd'), Math.round((Q.wall(p, 'wal_este-medio').quantities.faceGrossAreaM2 + Q.wall(p, 'wal_tabique-viejo').quantities.faceGrossAreaM2) * 100) / 100);
  assert.equal(line(m, 'capa:leaf:Perfilería con lana mineral:70'), net(p, ['wal_armario', 'wal_armario-frente']));
  assert.match(m.lines.find(l => l.key === 'demolicion:tabique-lhd').description, /^Demolición de tabique de ladrillo hueco doble$/);
});

test('R · errores puestos a propósito: grosor, uso y declaración se dicen', () => {
  const r = T.resolve(F.errores());
  assert.deepEqual(r.findings.map(f => [f.code, f.wallId || null]), [
    ['thickness', 'wal_norte'], ['thickness', 'wal_este'], ['interior-outside', 'wal_este'],
    ['thickness', 'wal_eje'], ['facade-inside', 'wal_eje'], ['untyped', null]]);
  assert.match(r.findings[0].text, /dibujado a 300 mm y su tipo suma 230 mm \(sobran 70 mm\).*cada cara se mueve 35 mm/);
  assert.equal(T.resolve(F.errores(), {toleranceMm: 80}).findings.filter(f => f.code === 'thickness').length, 2, 'la tolerancia se puede dar');
  // Sin geometría que lo explique, la declaración y el lado sin resolver sí se dicen.
  const suelto = F.sinTipos(); suelto.rooms = [];
  const s = T.resolve(T.assign(T.assign(suelto, ['wal_eje'], 'fachada-bloque'), ['wal_norte'], 'tabique-lhd'));
  assert.deepEqual(s.findings.filter(f => f.wallId).map(f => [f.code, f.wallId]), [['thickness', 'wal_norte'], ['structure', 'wal_norte'],
    ['thickness', 'wal_eje'], ['side-unresolved', 'wal_eje'], ['structure', 'wal_eje']]);
  assert.match(s.findings.find(f => f.code === 'side-unresolved').text, /las capas se dibujan con el exterior a la derecha del muro/);
});

test('R · qué cambia frente a hoy: frases con las cifras que cuadran', () => {
  assert.deepEqual(T.compare(F.sinTipos()).changes.map(c => c.text), ['Sin tipos de muro: las partidas son las de hoy.']);
  const con = T.compare(F.conTipos()).changes;
  assert.equal(con[0].text, 'La pintura interior pasa de 260,46 m² a 173,52 m²: hoy cuenta también la cara exterior de 4 fachadas (86,94 m²), que lleva revestimiento y no se pinta.');
  assert.equal(con[1].text, 'Hoy, «Tabiquería nueva» junta 3,93 m² de muro nuevo; con tipo, el muro se reparte en 2 partidas por capa.');
  assert.equal(con[2].text, 'La demolición mide lo mismo (4,86 m²) y ahora dice qué se derriba: tabique de ladrillo hueco doble.');
  assert.match(T.compare(F.obraNueva()).changes[1].text, /junta 130,23 m² de muro nuevo \(incluidas 4 fachadas\); con tipo, los 8 muros se reparten en 8 partidas/);
  const e = T.compare(F.errores());
  assert.match(e.changes[0].text, /4 muros con tipo de fachada \(85,02 m²\); de ella, 23,40 m² va a «Pintura de fachada» y 61,62 m² lleva revestimiento/);
  assert.equal(Math.round((e.outer.painted + e.outer.notPainted + e.lines.find(l => l.key === 'pintura:interior').value) * 100) / 100, 260.46, 'nada se pierde');
});

test('R · un tipo propio sin «paint»: la cara exterior de una fachada no se pinta y el resto sí', () => {
  assert.deepEqual(T.paintOf({use: 'facade'}), {exterior: false, interior: true});
  assert.deepEqual(T.paintOf({use: 'interior'}), {exterior: true, interior: true});
  assert.deepEqual(T.paintOf({use: 'facade', paint: {exterior: true}}), {exterior: true, interior: true});
});

test('D · asignar: copia validada; un muro o tipo desconocido no cambia nada; quitar limpia la extensión', () => {
  const p = F.sinTipos(), before = JSON.stringify(p);
  const a = T.assign(p, ['wal_norte', 'wal_norte'], 'fachada-bloque');
  assert.equal(JSON.stringify(p), before, 'el original no cambia');
  assert.deepEqual(a.extensions[T.KEY].assign, {wal_norte: {type: 'fachada-bloque'}});
  assert.deepEqual(a.extensions[T.KEY].types.map(t => t.id), ['fachada-bloque'], 'se guarda una copia del tipo usado');
  assert.throws(() => T.assign(p, ['wal_nada'], 'fachada-bloque'), /no se ha cambiado nada/);
  assert.throws(() => T.assign(p, ['wal_norte'], 'tipo-inventado'), /desconocido/);
  const b = T.assign(a, ['wal_norte'], 'tabique-lhd');
  assert.deepEqual(b.extensions[T.KEY].types.map(t => t.id), ['tabique-lhd'], 'el tipo que nadie usa se va');
  const c = T.assign(b, ['wal_norte'], null);
  assert.equal(c.extensions[T.KEY], undefined); assert.deepEqual(c.extensions, p.extensions);
});

test('R · tipos propios: se validan; uno asimétrico se puede dar la vuelta', () => {
  const tras = {id: 'tabique-trasdosado', name: 'Tabique con trasdosado a un lado', use: 'interior',
    paint: {exterior: true, interior: true}, layers: [{role: 'interior-finish', material: 'Enlucido de yeso', thicknessMm: 15},
      {role: 'leaf', material: 'Ladrillo hueco doble', thicknessMm: 70}, {role: 'lining', material: 'Trasdosado de placa', thicknessMm: 15}]};
  let p = T.defineType(F.sinTipos(), tras);
  p = T.assign(p, ['wal_eje'], 'tabique-trasdosado');
  const order = q => T.resolve(q).walls.find(x => x.wallId === 'wal_eje').layers.map(l => l.material);
  assert.deepEqual(order(p), ['Enlucido de yeso', 'Ladrillo hueco doble', 'Trasdosado de placa']);
  assert.deepEqual(order(T.assign(p, ['wal_eje'], 'tabique-trasdosado', {flip: true})), ['Trasdosado de placa', 'Ladrillo hueco doble', 'Enlucido de yeso']);
  const bad = (patch, re) => assert.throws(() => T.defineType(F.sinTipos(), {...tras, ...patch}), re);
  bad({layers: [{role: 'interior-finish', material: 'Yeso', thicknessMm: 15}]}, /al menos una hoja/);
  bad({layers: [...tras.layers, {role: 'exterior-finish', material: 'Monocapa', thicknessMm: 15}]}, /no lleva revestimiento exterior/);
  bad({name: HAN(0x5899)}, /nombre visible/);
  bad({layers: [{role: 'leaf', material: 'Ladrillo', thicknessMm: 0}]}, /grosor/);
  bad({id: 'tabique-lhd'}, /tipo de partida/);
});

test('R · leer nunca lanza: versión, tipos rotos y asignaciones huérfanas se dicen y se ignoran', () => {
  const p = F.conTipos(), ext = p.extensions[T.KEY];
  ext.types.push({id: 'roto', name: 'Roto', use: 'facade', layers: []});
  ext.assign.wal_fantasma = {type: 'tabique-lhd'}; ext.assign.wal_eje = {type: 'roto'};
  const r = T.read(p);
  assert.deepEqual(r.problems.map(x => x.code), ['bad-type', 'orphan-type', 'orphan-wall']);
  assert.equal(r.assign.wal_eje, undefined);
  assert.deepEqual(T.resolve(p).findings.slice(0, 3).map(f => f.code), ['bad-type', 'orphan-type', 'orphan-wall']);
  const v = F.conTipos(); v.extensions[T.KEY].version = 2;
  assert.deepEqual(T.read(v).problems.map(x => x.code), ['version']);
});

test('R · propuesta inicial: por el uso declarado y los lados; nunca pisa un tipo puesto', () => {
  const s = T.suggest(F.sinTipos());
  assert.deepEqual(s.map(x => [x.wallId, x.typeId]), [['wal_norte', 'fachada-ladrillo-camara'], ['wal_este', 'fachada-ladrillo-camara'],
    ['wal_sur', 'fachada-ladrillo-camara'], ['wal_oeste', 'fachada-ladrillo-camara'], ['wal_eje', 'tabique-lhd'], ['wal_oeste-medio', 'tabique-lhd'],
    ['wal_este-medio', 'tabique-lhd'], ['wal_armario', 'tabique-lhd']]);
  assert.deepEqual(T.suggest(F.errores()).map(x => x.wallId), ['wal_oeste-medio']);
});

test('R · nombres visibles: nunca chino ni ids', () => {
  const p = F.errores(); p.rooms[0].name = HAN(0x5ba2, 0x5385);
  const m = T.measure(p), text = JSON.stringify([m.findings.map(f => f.text), m.lines.map(l => l.description), m.walls.map(w => w.label)]);
  assert.ok(!CJK.test(text)); assert.ok(!/wal_|rom_|mat_/.test(text));
  assert.match(m.walls[0].label, /^Muro exterior de Estancia y Cocina$/);
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-08|wall-types-core|RubikWallTypesLab|x-psc08/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
