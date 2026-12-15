'use strict';
// SCULPT AL-01 + AL-02 · Contrato de hallazgos y reglas de puertas y huecos adaptadas de ArchLang
// (ChanMeng666/archlang@9cf98d7a, MIT, © 2026 Chan Meng). Un caso que dispara y otro que no, por regla.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { test } = require('node:test');
const Rules = require('../js/plan-rules-core.js');
const Openings = require('../js/plan-rules-openings.js');
const { inspectPlan } = require('../js/plan-validation-core.js');

const P = (x, y) => ({ x, y });
const W = (id, a, b, t = 100) => ({ id, start: P(...a), end: P(...b), thicknessMm: t, heightMm: 2600 });
const O = (id, wallId, kind, offsetMm, widthMm, extra = {}) =>
  ({ id, wallId, kind, offsetMm, widthMm, heightMm: 2100, sillHeightMm: kind === 'window' ? 900 : 0, ...extra });
const Room = (id, family, x0, y0, x1, y1, extra = {}) =>
  ({ id, name: id, family, polygon: [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], ...extra });
const Box = (id, type, x, y, w, d) => ({ id, type, position: P(x, y), size: { widthMm: w, depthMm: d, heightMm: 800 }, rotationDeg: 0 });
const run = p => Openings.check({ walls: [], openings: [], rooms: [], objects: [], ...p });
const codes = r => r.findings.map(f => f.code);
const only = (r, code) => r.findings.filter(f => f.code === code);
const CJK = /[㐀-鿿豈-﫿]/;
const SWING_R = { hinge: 'start', side: 'right' }, SWING_L = { hinge: 'start', side: 'left' };
const NEW_CODES = ['W_SWING_OBSTRUCTED', 'W_DOORWAY_BLOCKED', 'W_DOOR_NEAR_CORNER', 'W_LEAF_ACROSS_DOORWAY', 'W_LEAF_TOO_WIDE',
  'W_POCKET_RUN', 'W_EXIT_APPROACH_BLOCKED', 'W_CONNECTOR_AMBIGUOUS', 'W_OPENING_AT_JUNCTION', 'W_OPENING_LONGER_THAN_WALL',
  'W_OPENING_OVERLAP', 'W_OPENING_PAST_WALL_END', 'W_WET_ROOM_DOOR'];

test('AL-01: el catálogo cubre los 14 códigos de AL-02 con título, causa y corrección en tres idiomas', () => {
  // Desde AL-03 el catálogo común tiene también la familia «furniture» (tests/al03-…), desde AL-04 «rooms» (tests/al04-…) y
  // desde AL-05 «circulation» (tests/al05-…): aquí solo los de puertas y huecos.
  const openings = Object.entries(Rules.CATALOG).filter(([, e]) => e.family === 'openings');
  assert.deepEqual(openings.map(([code]) => code).sort(), ['W_DOOR_CLEARANCE', ...NEW_CODES].sort());
  assert.ok(Object.values(Rules.CATALOG).every(e => e.family === 'openings' || e.family === 'furniture' || e.family === 'rooms' || e.family === 'circulation'));
  for (const [code, entry] of openings) {
    assert.equal(entry.family, 'openings', code);
    assert.match(entry.file, /^src\/lint\/rules\/[a-z]+\.ts$/, code);
    for (const field of ['title', 'cause', 'fix']) for (const lang of ['es', 'en', 'zh']) {
      assert.ok(entry[field][lang] && entry[field][lang].trim(), `${code}.${field}.${lang}`);
    }
    for (const lang of ['es', 'en']) for (const field of ['title', 'cause', 'fix']) assert.doesNotMatch(entry[field][lang], CJK, `${code}.${field}.${lang}`);
  }
});

test('AL-01: perfil por defecto con fuente y grado; los umbrales de RUBIK que ya existían no cambian', () => {
  assert.equal(Rules.DEFAULT_PROFILE, 'rubik-predeterminado');
  const th = k => Rules.threshold(Rules.DEFAULT_PROFILE, k);
  assert.equal(th('minDoorWidthMm').value, 700);
  assert.equal(th('entranceDoorWidthMm').value, 900);
  assert.deepEqual([th('maxHingedLeafMm').value, th('maxHingedLeafMm').grade], [1219, 'S']);
  assert.deepEqual([th('exitApproachMm').value, th('exitApproachMm').grade], [914, 'S']);
  for (const [key, r] of Object.entries(Rules.PROFILES[Rules.DEFAULT_PROFILE].thresholds)) {
    // AL-04: el lado mínimo por uso es una tabla (uso → mm), vacía en este perfil como en ArchLang; el resto, números.
    assert.ok((Number.isFinite(r.value) || (key === 'roomShortSideByUseMm' && Object.isFrozen(r.value) && Object.values(r.value).every(Number.isFinite))) && r.unit && r.source, key);
    // AL-03 añade el grado 'M' (fuente divulgativa, no norma), solo para las medidas mínimas de cama que cita ArchLang.
    assert.ok(r.grade === null || r.grade === 'S' || r.grade === 'V' || (r.grade === 'M' && /^bedMin(Length|Width)Mm$/.test(key)), key);
  }
  assert.throws(() => Rules.profileOf('perfil-inexistente'), /desconocido/);
  assert.throws(() => Rules.threshold(Rules.DEFAULT_PROFILE, 'inventado'), /desconocido/);
});

test('AL-01: un hallazgo exige mensaje en tres idiomas y lleva el origen y la referencia citados', () => {
  assert.throws(() => Rules.finding({ code: 'W_LEAF_TOO_WIDE', ids: ['x'], message: { es: 'a', en: 'b' } }));
  assert.throws(() => Rules.finding({ code: 'W_NO_EXISTE', ids: ['x'], message: { es: 'a', en: 'b', zh: 'c' } }));
  const f = Rules.finding({ code: 'W_LEAF_TOO_WIDE', ids: ['x'], measured: 1300, thresholdKey: 'maxHingedLeafMm', message: { es: 'a', en: 'b', zh: 'c' } });
  assert.equal(f.status, 'review');
  assert.deepEqual(f.reference, { key: 'maxHingedLeafMm', value: 1219, unit: 'mm', source: Rules.threshold(Rules.DEFAULT_PROFILE, 'maxHingedLeafMm').source, grade: 'S' });
  assert.deepEqual(f.origin, { donor: 'ArchLang', author: 'Chan Meng', license: 'MIT', repo: 'ChanMeng666/archlang',
    commit: '9cf98d7a9e67a88f0b4782599f721c44981533e3', code: 'W_LEAF_TOO_WIDE', file: 'src/lint/rules/doors.ts' });
  assert.equal(Rules.pick(f.message, 'en'), 'b');
  for (const lang of ['es', 'en']) {
    assert.match(Rules.attribution(lang), /ArchLang/);
    assert.match(Rules.attribution(lang), /Chan Meng/);
    assert.match(Rules.attribution(lang), /MIT/);
    assert.doesNotMatch(Rules.attribution(lang), CJK);
  }
});

test('AL-00: la licencia del donante se conserva íntegra', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'docs', 'licenses', 'archlang-MIT.txt'));
  assert.match(String(text), /MIT License/);
  assert.match(String(text), /Copyright \(c\) 2026 Chan Meng/);
  assert.equal(crypto.createHash('sha256').update(text).digest('hex').slice(0, 8), '92feb88c');
});

test('W_OPENING_LONGER_THAN_WALL: dispara si el hueco es más largo que su muro', () => {
  const r = run({ walls: [W('a', [0, 0], [800, 0])], openings: [O('o', 'a', 'window', 0, 1000)] });
  assert.deepEqual(codes(r), ['W_OPENING_LONGER_THAN_WALL']);
  assert.equal(r.findings[0].measured, 1000);
  assert.deepEqual(r.findings[0].params, { wallLengthMm: 800 });
  assert.deepEqual(codes(run({ walls: [W('a', [0, 0], [800, 0])], openings: [O('o', 'a', 'window', 50, 700)] })), []);
});

test('W_OPENING_PAST_WALL_END: dispara al sobresalir de un extremo libre', () => {
  const r = run({ walls: [W('a', [0, 0], [3000, 0])], openings: [O('o', 'a', 'window', 2500, 600)] });
  assert.deepEqual(codes(r), ['W_OPENING_PAST_WALL_END']);
  assert.equal(r.findings[0].measured, 100);
  assert.deepEqual(codes(run({ walls: [W('a', [0, 0], [3000, 0])], openings: [O('o', 'a', 'window', 2300, 600)] })), []);
});

test('W_DOOR_NEAR_CORNER: machón hasta el punto de esquina menor que el espesor; la cara de la esquina no se avisa dos veces', () => {
  const walls = [W('a', [0, 0], [4000, 0]), W('b', [4000, 0], [4000, 3000])];
  const r = run({ walls, openings: [O('o', 'a', 'door', 3050, 900)] });
  assert.deepEqual(codes(r), ['W_DOOR_NEAR_CORNER']);
  assert.equal(r.findings[0].measured, 50);
  assert.deepEqual(r.findings[0].ids, ['o', 'a', 'b']);
  assert.deepEqual(r.findings[0].params, { requiredMm: 100 });
  // A 100 mm del punto de esquina cumple esta regla, pero a la cara del muro quedan 50 mm: lo avisa el encuentro.
  assert.deepEqual(run({ walls, openings: [O('o', 'a', 'door', 3000, 900)] }).findings.map(f => [f.code, f.measured]), [['W_OPENING_AT_JUNCTION', 50]]);
  assert.deepEqual(codes(run({ walls, openings: [O('o', 'a', 'door', 2800, 900)] })), []);
  // En el muro pasante de una T el punto no es esquina (sigue recto): la puerta pegada a la acometida es un encuentro.
  const tee = [W('stem', [0, 0], [4000, 0]), W('b', [4000, -2000], [4000, 0]), W('c', [4000, 0], [4000, 2000])];
  const r2 = run({ walls: tee, openings: [O('o', 'c', 'door', 60, 900)] });
  assert.deepEqual(r2.findings.map(f => [f.code, f.measured, f.ids[2]]), [['W_OPENING_AT_JUNCTION', 10, 'stem']]);
});

test('tramo recto: un hueco que ocupa su propio tramo se mide contra el muro que sigue en línea (planos calcados)', () => {
  // Tres tramos colineales del mismo grosor: el del centro es el hueco entero, como en los planos calcados de RUBIK.
  const walls = [W('w1', [0, 0], [1000, 0]), W('hueco', [1000, 0], [1900, 0]), W('w2', [3000, 0], [1900, 0])];
  const runs = Openings.runsOf(walls.map(Openings.frame));
  assert.equal(runs.length, 1);
  assert.equal(runs[0].f.L, 3000);
  assert.deepEqual(codes(run({ walls, openings: [O('p', 'hueco', 'door', 0, 900)] })), []);
  // Con otro grosor el muro ya no continúa el tramo (ArchLang): el hueco termina en un extremo libre que no sobrepasa.
  const thin = [W('w1', [0, 0], [1000, 0], 50), W('hueco', [1000, 0], [1900, 0]), W('w2', [1900, 0], [3000, 0], 50)];
  assert.equal(Openings.runsOf(thin.map(Openings.frame)).length, 3);
  // El tramo inverso (w2 dibujado al revés) sitúa bien los huecos: dos ventanas a 50 mm se avisan en cualquier tramo.
  const twin = run({ walls, openings: [O('v1', 'w1', 'window', 200, 750), O('v2', 'w2', 'window', 1050, 800)] });
  assert.deepEqual(twin.findings.map(f => [f.code, f.measured]), []);
  const tight = run({ walls, openings: [O('v1', 'w1', 'window', 200, 800), O('v2', 'hueco', 'window', 50, 600)] });
  assert.deepEqual(tight.findings.map(f => [f.code, f.measured]), [['W_OPENING_OVERLAP', 50]]);
});

test('W_OPENING_AT_JUNCTION: jamba pegada a un encuentro en T', () => {
  const walls = [W('a', [0, 0], [6000, 0]), W('c', [3000, 0], [3000, 3000])];
  const r = run({ walls, openings: [O('o', 'a', 'window', 3060, 800)] });
  assert.deepEqual(codes(r), ['W_OPENING_AT_JUNCTION']);
  assert.equal(r.findings[0].measured, 10);
  assert.deepEqual(codes(run({ walls, openings: [O('o', 'a', 'window', 3200, 800)] })), []);
  // Un paso sin hoja enrasado con la cara del muro usa esa cara de jamba; una ventana enrasada sí se avisa.
  assert.deepEqual(codes(run({ walls, openings: [O('o', 'a', 'opening', 3050, 800)] })), []);
  assert.deepEqual(run({ walls, openings: [O('o', 'a', 'window', 3050, 800)] }).findings.map(f => [f.code, f.measured]), [['W_OPENING_AT_JUNCTION', 0]]);
  assert.deepEqual(run({ walls, openings: [O('o', 'a', 'window', 2500, 800)] }).findings.map(f => [f.code, f.params.crosses]), [['W_OPENING_AT_JUNCTION', true]]);
});

test('W_LEAF_TOO_WIDE: hoja batiente de más de 1219 mm', () => {
  const r = run({ walls: [W('a', [0, 0], [6000, 0])], openings: [O('o', 'a', 'door', 1000, 1300)] });
  assert.deepEqual(codes(r), ['W_LEAF_TOO_WIDE']);
  assert.equal(r.findings[0].reference.grade, 'S');
  assert.deepEqual(codes(run({ walls: [W('a', [0, 0], [6000, 0])], openings: [O('o', 'a', 'door', 1000, 900)] })), []);
  assert.deepEqual(codes(run({ walls: [W('a', [0, 0], [6000, 0])], openings: [O('o', 'a', 'sliding-door', 1000, 1300)] })), []);
});

test('W_POCKET_RUN: la corredera de bolsillo necesita muro libre a un lado; sin ese dato no se aplica', () => {
  const pocket = { pocket: true };
  const r = run({ walls: [W('a', [0, 0], [2000, 0])], openings: [O('o', 'a', 'sliding-door', 500, 1000, pocket)] });
  assert.deepEqual(codes(r), ['W_POCKET_RUN']);
  assert.equal(r.findings[0].measured, 500);
  assert.deepEqual(r.findings[0].params, { requiredMm: 1050 });
  assert.deepEqual(codes(run({ walls: [W('a', [0, 0], [4000, 0])], openings: [O('o', 'a', 'sliding-door', 500, 1000, pocket)] })), []);
  // FloorPlanProjectV1 no declara hoy el tipo de corredera: una corredera sin ese dato no se juzga como de bolsillo.
  assert.deepEqual(codes(run({ walls: [W('a', [0, 0], [2000, 0])], openings: [O('o', 'a', 'sliding-door', 500, 1000)] })), []);
});

test('W_OPENING_OVERLAP: huecos solapados o sin parteluz; la puerta doble queda exenta', () => {
  const wall = [W('a', [0, 0], [6000, 0])];
  const near = run({ walls: wall, openings: [O('w1', 'a', 'window', 1000, 1000), O('w2', 'a', 'window', 2050, 800)] });
  assert.deepEqual(near.findings.map(f => [f.code, f.measured]), [['W_OPENING_OVERLAP', 50]]);
  const over = run({ walls: wall, openings: [O('w1', 'a', 'window', 1000, 1000), O('w2', 'a', 'window', 1900, 800)] });
  assert.deepEqual(over.findings.map(f => [f.code, f.measured]), [['W_OPENING_OVERLAP', -100]]);
  assert.match(over.findings[0].message.es, /solapan 100 mm/);
  const pair = run({ walls: wall, openings: [O('d1', 'a', 'door', 1000, 800, { swing: { hinge: 'start', side: 'left' } }),
    O('d2', 'a', 'door', 1800, 800, { swing: { hinge: 'end', side: 'left' } })] });
  assert.deepEqual(codes(pair), []);
  assert.deepEqual(codes(run({ walls: wall, openings: [O('w1', 'a', 'window', 1000, 1000), O('w2', 'a', 'window', 2200, 800)] })), []);
});

test('W_SWING_OBSTRUCTED: dos hojas que se cruzan al abrir en un pasillo estrecho', () => {
  const corridor = width => ({ walls: [W('a', [0, 0], [6000, 0]), W('b', [0, width], [6000, width])],
    openings: [O('d1', 'a', 'door', 1000, 800, { swing: SWING_R }), O('d2', 'b', 'door', 1000, 800, { swing: SWING_L })] });
  const r = run(corridor(1000));
  const swing = only(r, 'W_SWING_OBSTRUCTED');
  assert.equal(swing.length, 1);
  assert.deepEqual(swing[0].ids, ['d1', 'd2']);
  assert.equal(swing[0].measured, 0.32);
  assert.equal(swing[0].evidence.kind, 'swings');
  assert.deepEqual(codes(run(corridor(2000))), []);
});

test('W_LEAF_ACROSS_DOORWAY: la hoja abierta queda en el rellano de otro paso', () => {
  const plan = width => ({ walls: [W('a', [0, 0], [6000, 0]), W('b', [0, width], [6000, width])],
    openings: [O('d1', 'a', 'door', 1000, 800, { swing: SWING_R }), O('p', 'b', 'opening', 600, 800)] });
  const r = run(plan(1000));
  assert.deepEqual(r.findings.map(f => [f.code, f.ids, f.measured]), [['W_LEAF_ACROSS_DOORWAY', ['d1', 'p'], 200]]);
  assert.deepEqual(codes(run(plan(2000))), []);
});

test('W_DOORWAY_BLOCKED: mueble en el rellano; un paso ancho solo necesita 1200 mm libres', () => {
  const wall = [W('a', [0, 0], [4000, 0])], door = [O('d', 'a', 'door', 1000, 800)];
  const r = run({ walls: wall, openings: door, objects: [Box('s', 'sofa', 1400, 300, 600, 400)] });
  assert.deepEqual(r.findings.map(f => [f.code, f.ids]), [['W_DOORWAY_BLOCKED', ['d', 's']]]);
  assert.deepEqual(codes(run({ walls: wall, openings: door, objects: [Box('s', 'sofa', 1400, 800, 600, 400), Box('r', 'rug', 1400, 0, 600, 400)] })), []);
  const wide = [W('a', [0, 0], [6000, 0])], gap = [O('p', 'a', 'opening', 500, 3000)];
  const w = run({ walls: wide, openings: gap, objects: [Box('s', 'sofa', 2000, 200, 800, 300)] });
  assert.deepEqual(w.findings.map(f => [f.code, f.measured, f.params.wide]), [['W_DOORWAY_BLOCKED', 1100, true]]);
  assert.deepEqual(codes(run({ walls: wide, openings: gap, objects: [Box('s', 'sofa', 1800, 200, 600, 300), Box('k', 'counter', 3000, 200, 800, 300)] })), []);
});

test('W_CONNECTOR_AMBIGUOUS: el paso da a la misma estancia por ambos lados', () => {
  const base = { walls: [W('a', [0, 0], [4000, 0])], openings: [O('d', 'a', 'door', 1000, 800, { swing: SWING_R })] };
  const r = run({ ...base, rooms: [Room('liv', 'living', -100, -2000, 4100, 2000)] });
  assert.deepEqual(r.findings.map(f => [f.code, f.params.reason]), [['W_CONNECTOR_AMBIGUOUS', 'same-room']]);
  assert.deepEqual(codes(run({ ...base, rooms: [Room('liv', 'living', 0, -3000, 4000, 0), Room('bed', 'bedroom', 0, 0, 4000, 3000)] })), []);
});

test('W_EXIT_APPROACH_BLOCKED: muebles en los 914 mm interiores de la entrada', () => {
  const base = { walls: [W('a', [0, 0], [4000, 0])], openings: [O('d', 'a', 'door', 1000, 900, { isEntrance: true })],
    rooms: [Room('hall', 'hallway', 0, 0, 4000, 3000)] };
  const r = run({ ...base, objects: [Box('s', 'sideboard', 1450, 700, 600, 300)] });
  assert.deepEqual(r.findings.map(f => [f.code, f.ids]), [['W_EXIT_APPROACH_BLOCKED', ['d', 's']]]);
  assert.deepEqual(codes(run({ ...base, objects: [Box('s', 'sideboard', 1450, 1500, 600, 300)] })), []);
  const unknown = run({ ...base, rooms: [...base.rooms, Room('liv', 'living', 0, -3000, 4000, 0)], objects: [Box('s', 'sideboard', 1450, 700, 600, 300)] });
  assert.deepEqual(codes(unknown), []);
  assert.ok(unknown.skipped.some(s => s.id === 'd' && s.reason === 'exterior-side-unknown'));
});

test('W_WET_ROOM_DOOR: baño abierto a la cocina, sin hoja o haciendo de paso', () => {
  const one = (kind, other) => run({ walls: [W('a', [0, 0], [4000, 0])], openings: [O('d', 'a', kind, 1000, 800)],
    rooms: [Room('bath', 'bathroom', 0, -3000, 4000, 0), Room('x', other, 0, 0, 4000, 3000)] });
  assert.deepEqual(one('door', 'kitchen').findings.map(f => [f.code, f.params.case]), [['W_WET_ROOM_DOOR', 'food']]);
  assert.deepEqual(codes(one('door', 'bedroom')), []);
  assert.deepEqual(one('opening', 'bedroom').findings.map(f => [f.code, f.params.case]), [['W_WET_ROOM_DOOR', 'no-leaf']]);
  const passage = first => run({ walls: [W('a', [0, 0], [3000, 0]), W('b', [0, 3000], [3000, 3000])],
    openings: [O('d1', 'a', 'door', 1000, 800), O('d2', 'b', 'door', 1000, 800)],
    rooms: [Room('one', first, 0, -3000, 3000, 0), Room('bath', 'unspecified', 0, 0, 3000, 3000, { name: 'Baño' }), Room('hal', 'hallway', 0, 3000, 3000, 6000)] });
  const p = passage('living');
  assert.deepEqual(p.findings.map(f => [f.code, f.params.case, f.params.familySource]), [['W_WET_ROOM_DOOR', 'passage', 'name']]);
  assert.deepEqual(codes(passage('bedroom')), []);
});

test('lo que no se puede medir se declara omitido y no rompe la revisión', () => {
  const curved = run({ walls: [{ ...W('a', [0, 0], [4000, 0]), curve: { sagittaMm: 500 } }], openings: [O('d', 'a', 'door', 1000, 800)] });
  assert.deepEqual(codes(curved), []);
  assert.deepEqual(curved.skipped, [{ id: 'a', reason: 'curved-wall' }, { id: 'd', reason: 'curved-wall' }]);
  const broken = run({ walls: [W('a', [0, 0], [4000, 0]), { id: 'z' }], openings: [O('d', 'a', 'window', NaN, 800)], rooms: [{ id: 'r', polygon: [] }] });
  assert.deepEqual(broken.skipped, [{ id: 'z', reason: 'incomplete' }, { id: 'd', reason: 'incomplete' }]);
  assert.ok(run({ walls: [W('a', [0, 0], [4000, 0])], openings: [O('d', 'a', 'door', 1000, 800)] }).skipped.some(s => s.reason === 'no-swing'));
});

test('cada hallazgo cita a ArchLang, su referencia y un mensaje con medidas y sin nombres ni chino en ES/EN', () => {
  const plans = [
    { walls: [W('muro-a', [0, 0], [800, 0])], openings: [O('hueco-v', 'muro-a', 'window', 0, 1000)] },
    { walls: [W('muro-a', [0, 0], [6000, 0]), W('muro-b', [0, 1000], [6000, 1000])],
      openings: [O('puerta-1', 'muro-a', 'door', 1000, 800, { swing: SWING_R }), O('puerta-2', 'muro-b', 'door', 1000, 800, { swing: SWING_L })] },
    { walls: [W('muro-a', [0, 0], [2000, 0])], openings: [O('corredera', 'muro-a', 'sliding-door', 500, 1000, { pocket: true })] }
  ];
  const all = plans.flatMap(p => run(p).findings);
  assert.ok(all.length >= 4);
  for (const f of all) {
    assert.ok(NEW_CODES.includes(f.code), f.code);
    assert.equal(f.origin.donor, 'ArchLang');
    assert.equal(f.origin.license, 'MIT');
    assert.equal(f.origin.code, f.code);
    assert.equal(f.family, 'openings');
    for (const lang of ['es', 'en']) {
      assert.doesNotMatch(f.message[lang], CJK);
      for (const id of f.ids) assert.ok(!f.message[lang].includes(id), `${f.code} ${lang} menciona ${id}`);
      assert.match(f.message[lang], /\d/);
    }
  }
});

test('inspectPlan: añade rules y profile, atribuye la anchura de puerta y no cambia los hallazgos de siempre', () => {
  const project = { walls: [W('a', [0, 0], [2000, 0])], rooms: [], objects: [],
    openings: [O('d', 'a', 'door', 100, 650, { swing: SWING_R }), O('s', 'a', 'sliding-door', 800, 1000)] };
  const before = structuredClone(project);
  const result = inspectPlan(project);
  assert.deepEqual(project, before);
  assert.equal(result.profile, 'rubik-predeterminado');
  const door = result.findings.find(f => f.kind === 'door-opening-width' && f.id === 'd');
  assert.deepEqual([door.measured, door.reference, door.status], [650, 700, 'review']);
  assert.equal(door.origin.code, 'W_DOOR_CLEARANCE');
  assert.equal(door.origin.donor, 'ArchLang');
  assert.ok(result.findings.filter(f => f.kind !== 'door-opening-width').every(f => !('origin' in f)));
  assert.deepEqual(result.rules.map(f => f.code), ['W_OPENING_OVERLAP']);
  assert.equal(result.rules[0].levelId, result.findings[0].levelId);
  assert.ok(result.rulesSkipped.every(s => 'levelId' in s));
});

test('el proyecto de ejemplo del contrato no produce hallazgos de huecos', () => {
  const sample = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'contracts', 'examples', 'floorplan-project-v1.example.json'), 'utf8'));
  const result = inspectPlan(sample);
  assert.deepEqual(result.rules.filter(f => f.family === 'openings'), []);
});

// AL-03 · Mobiliario y holguras: sus pruebas viven en su propio fichero y corren en este mismo paso de CI, porque la guarda
// de impacto (scripts/ci/prove-workflows.py) solo certifica dar de alta un fichero de test nuevo por PR frente a su base.
require('./al03-plan-rules-furniture.test.cjs');
// AL-04 · Estancias y cerramiento: mismo motivo, mismo paso de CI.
require('./al04-plan-rules-rooms.test.cjs');
// AL-05 · Circulación, accesos y privacidad: mismo motivo, mismo paso de CI.
require('./al05-plan-rules-circulation.test.cjs');
