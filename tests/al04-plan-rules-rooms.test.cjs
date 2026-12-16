'use strict';
// SCULPT AL-04 · Estancias y cerramiento: reglas adaptadas de ArchLang (ChanMeng666/archlang@9cf98d7a, MIT, © 2026 Chan Meng).
// Un caso que dispara y otro que no, por regla; cobertura de las 20 comprobaciones de la familia; sin ids ni chino en los
// textos visibles; los ejemplos del contrato y las importaciones DXF, PDF vectorial e IFC sin avisos de cerramiento.
// Corre en CI dentro del paso de tests/al02-plan-rules-openings.test.cjs (la guarda de impacto certifica un fichero por PR).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const Rules = require('../js/plan-rules-core.js');
const Rooms = require('../js/plan-rules-rooms.js');
const { inspectPlan } = require('../js/plan-validation-core.js');
const Intake = require('../js/plan-intake.js');
const DxfParser = require('../vendor/dxf-parser/dxf-parser.js');

const P = (x, y) => ({ x, y });
const W = (id, a, b, t = 200, structure = 'exterior') => ({ id, start: P(...a), end: P(...b), thicknessMm: t, heightMm: 2600, structure, status: 'existing' });
const O = (id, wallId, kind, offsetMm, widthMm, extra = {}) =>
  ({ id, wallId, kind, offsetMm, widthMm, heightMm: 2100, sillHeightMm: kind === 'window' ? 900 : 0, ...extra });
const Room = (id, family, x0, y0, x1, y1, extra = {}) =>
  ({ id, name: id, family, polygon: [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], ...extra });
const Obj = (id, type, x, y, w = 600, d = 600) => ({ id, type, name: id, position: P(x, y), size: { widthMm: w, depthMm: d, heightMm: 800 }, rotationDeg: 0 });
// Envolvente de 8000 × 6000 con muros exteriores de 200 mm sobre el contorno (cara interior a 100 mm) y un tabique en x 4000.
const SHELL = [W('n', [0, 0], [8000, 0]), W('e', [8000, 0], [8000, 6000]), W('s', [8000, 6000], [0, 6000]), W('w', [0, 6000], [0, 0])];
const MID = W('mid', [4000, 0], [4000, 6000], 100, 'partition');
const WALLS = [...SHELL, MID];
// Dos estancias a caras interiores; una ventana en cada mitad del muro norte.
const LEFT = (family, extra) => Room('left', family, 100, 100, 3950, 5900, extra);
const RIGHT = (family, extra) => Room('right', family, 4050, 100, 7900, 5900, extra);
const WINDOWS = [O('wl', 'n', 'window', 1000, 1200), O('wr', 'n', 'window', 5000, 1200)];
const run = (p = {}) => Rooms.check({ walls: WALLS, openings: WINDOWS, rooms: [LEFT('living'), RIGHT('bedroom')], objects: [], ...p });
const only = (r, code) => r.findings.filter(f => f.code === code);
const fires = (p, code) => only(run(p), code);
const CJK = /[㐀-鿿豈-﫿]/;
const MEASURED = ['W_BALCONY_NO_DOOR', 'W_BEDROOM_NO_WINDOW', 'W_BOUNDARY_NO_WALL', 'W_EXTERIOR_RING_OPEN', 'W_FLOOR_UNASSIGNED', 'W_GARAGE_TOO_NARROW',
  'W_HABITABLE_NO_WINDOW', 'W_LABEL_PIECE_MISSING', 'W_OUTDOOR_OVERLAPS_ROOM', 'W_ROOM_MISSING_DEFINING', 'W_ROOM_NOT_ENCLOSED', 'W_ROOM_NO_FIXTURE',
  'W_ROOM_OUTSIDE_SHELL', 'W_ROOM_OVERLAP', 'W_ROOM_TOO_NARROW', 'W_ROOM_TOO_SMALL', 'W_WALL_END_SHORT', 'W_WALL_OUTSIDE_SHELL'];
const ANNEX = [...MEASURED, 'W_ALIAS_MATCH', 'W_GARAGE_OPENING_UNDERSIZED'];

test('AL-04: catálogo de 18 códigos «rooms» con causa y corrección en tres idiomas y su fichero del donante', () => {
  const entries = Object.entries(Rules.CATALOG).filter(([, e]) => e.family === 'rooms');
  assert.deepEqual(entries.map(([c]) => c).sort(), MEASURED.slice().sort());
  for (const [code, e] of entries) {
    assert.match(e.file, /^src\/(lint\/rules\/[a-z-]+|ir\/checks)\.ts$/, code);
    for (const field of ['title', 'cause', 'fix']) {
      for (const lang of ['es', 'en', 'zh']) assert.ok(e[field][lang]?.trim(), `${code}.${field}.${lang}`);
      for (const lang of ['es', 'en']) assert.doesNotMatch(e[field][lang], CJK, `${code}.${field}.${lang}`);
    }
  }
});

test('AL-04: cobertura de las 20 comprobaciones del anexo, cada una con su estado y nota en tres idiomas', () => {
  assert.deepEqual(Rooms.COVERAGE.map(c => c.code).sort(), ANNEX.slice().sort());
  const by = Object.fromEntries(Rooms.COVERAGE.map(c => [c.code, c.status]));
  assert.equal(by.W_ALIAS_MATCH, 'covered-by-rubik');
  assert.equal(by.W_GARAGE_OPENING_UNDERSIZED, 'no-data');
  assert.equal(Rooms.COVERAGE.filter(c => c.status === 'measured').length, 18);
  for (const c of Rooms.COVERAGE) for (const lang of ['es', 'en', 'zh']) assert.ok(c.note[lang]?.trim(), `${c.code}.${lang}`);
  const annex = fs.readFileSync(path.join(__dirname, '../docs/product/sculpt-archlang-2026-12-15.md'), 'utf8');
  for (const code of ANNEX) assert.ok(annex.includes(code.replace(/^W_/, '')), `${code} en el anexo`);
});

test('AL-04: umbrales del perfil con su fuente; ninguno se presenta como norma sin citarla', () => {
  for (const key of ['minRoomAreaM2', 'minWcAreaM2', 'minBathAreaM2', 'roomShortSideByUseMm', 'roomEdgeTolMm', 'maxUnenclosedMm', 'maxBoundaryGapMm',
    'minFaceCoverRatio', 'minUnassignedM2', 'minStandableMm', 'minOutsideShellM2', 'wallGapMm', 'carBayWidthMm']) {
    const r = Rules.threshold(Rules.DEFAULT_PROFILE, key);
    assert.match(r.source, /ArchLang|sin norma citada/, key);
    assert.equal(r.grade, null, key);
  }
  assert.deepEqual(Rules.threshold(Rules.DEFAULT_PROFILE, 'roomShortSideByUseMm').value, {}, 'tabla vacía, como en ArchLang');
});

test('AL-04: el plano limpio no da ningún aviso', () => {
  const r = run();
  assert.deepEqual(r.findings, []);
  assert.deepEqual(r.skipped, [{ id: null, reason: 'unfurnished' }]);
});

test('W_ROOM_TOO_SMALL: suelo por uso; dormitorio, paso y estancia sin uso fuera de esta regla', () => {
  const small = { rooms: [Room('k', 'kitchen', 100, 100, 1600, 2100), RIGHT('bedroom')], openings: [...WINDOWS, O('wk', 'n', 'window', 300, 900)] };
  const f = fires(small, 'W_ROOM_TOO_SMALL');
  assert.equal(f.length, 1);
  assert.deepEqual([f[0].ids, f[0].measured, f[0].reference.key, f[0].reference.value], [['k'], 3, 'minRoomAreaM2', 4]);
  assert.match(f[0].message.es, /3 m²; para su uso se esperan al menos 4 m²/);
  assert.equal(fires({ rooms: [Room('k', 'kitchen', 100, 100, 2100, 2600), RIGHT('bedroom')] }, 'W_ROOM_TOO_SMALL').length, 0);
  const wc = fires({ rooms: [Room('t', 'toilet', 100, 100, 1100, 1100), RIGHT('bedroom')] }, 'W_ROOM_TOO_SMALL');
  assert.deepEqual([wc[0].measured, wc[0].reference.key], [1, 'minWcAreaM2']);
  assert.equal(fires({ rooms: [Room('t', 'toilet', 100, 100, 1100, 1300), RIGHT('bedroom')] }, 'W_ROOM_TOO_SMALL').length, 0);
  for (const family of ['bedroom', 'hallway', 'storage']) assert.equal(fires({ rooms: [Room('x', family, 100, 100, 1100, 1100)] }, 'W_ROOM_TOO_SMALL').length, 0, family);
  const unnamed = run({ rooms: [Room('x', 'unspecified', 100, 100, 1100, 1100)] });
  assert.equal(only(unnamed, 'W_ROOM_TOO_SMALL').length, 0);
  assert.ok(unnamed.skipped.some(s => s.id === 'x' && s.reason === 'no-uses'));
});

test('W_ROOM_TOO_NARROW: inactiva con el perfil predeterminado; con una tabla en el perfil, mide el lado corto', () => {
  const corridorish = { rooms: [Room('o', 'office', 100, 100, 1600, 5900), RIGHT('bedroom')] };
  assert.equal(fires(corridorish, 'W_ROOM_TOO_NARROW').length, 0);
  const real = Rules.threshold;
  Rules.threshold = (profile, key) => key === 'roomShortSideByUseMm' ? { ...real(profile, key), value: { office: 2000 } } : real(profile, key);
  try {
    const f = fires(corridorish, 'W_ROOM_TOO_NARROW');
    assert.deepEqual([f.length, f[0].measured, f[0].reference.value, f[0].reference.key], [1, 1500, 2000, 'roomShortSideByUseMm']);
    assert.equal(fires({ rooms: [Room('o', 'office', 100, 100, 2600, 5900), RIGHT('bedroom')] }, 'W_ROOM_TOO_NARROW').length, 0);
  } finally { Rules.threshold = real; }
});

test('W_GARAGE_TOO_NARROW: ancho de plaza por coche; el nombre dice si son dos', () => {
  const g = (name, x1) => ({ rooms: [Room('g', 'garage', 100, 100, x1, 5900, { name }), RIGHT('bedroom')] });
  const f = fires(g('Garaje', 2500), 'W_GARAGE_TOO_NARROW');
  assert.deepEqual([f.length, f[0].measured, f[0].params.cars, f[0].reference.value], [1, 2400, 1, 2700]);
  assert.equal(fires(g('Garaje', 3900), 'W_GARAGE_TOO_NARROW').length, 0);
  const two = fires({ rooms: [Room('g', 'garage', 100, 100, 5300, 5900, { name: 'Garaje · 2 plazas' })], walls: SHELL }, 'W_GARAGE_TOO_NARROW');
  assert.deepEqual([two.length, two[0].measured, two[0].params.cars], [1, 5200, 2]);
  assert.match(two[0].message.es, /dos coches necesitan 5400 mm/);
});

test('W_BEDROOM_NO_WINDOW y W_HABITABLE_NO_WINDOW: un código por estancia; corredera al exterior y mirador cuentan', () => {
  const none = run({ openings: [] });
  assert.deepEqual(only(none, 'W_BEDROOM_NO_WINDOW').map(f => f.ids[0]), ['right']);
  assert.deepEqual(only(none, 'W_HABITABLE_NO_WINDOW').map(f => f.ids[0]), ['left'], 'el dormitorio no se repite aquí');
  // Corredera en el muro sur del salón: da al exterior (puerta balconera).
  const sliding = run({ openings: [O('sd', 's', 'sliding-door', 5000, 2000), WINDOWS[1]] });
  assert.equal(only(sliding, 'W_HABITABLE_NO_WINDOW').length, 0);
  // Una corredera entre dos estancias interiores no da luz.
  const inner = run({ openings: [O('sd', 'mid', 'sliding-door', 2000, 1200), WINDOWS[1]] });
  assert.equal(only(inner, 'W_HABITABLE_NO_WINDOW').length, 1);
  // Mirador anexo (no computa superficie) con su ventana, pegado al dormitorio.
  const bay = run({ walls: [...WALLS, W('b1', [8000, 2000], [9000, 2000], 100), W('b2', [9000, 2000], [9000, 4000], 100), W('b3', [9000, 4000], [8000, 4000], 100)],
    openings: [WINDOWS[0], O('bw', 'b2', 'window', 400, 1200)], rooms: [LEFT('living'), RIGHT('bedroom'), Room('bay', 'unspecified', 7900, 2050, 8950, 3950, { countsTowardArea: false })] });
  assert.equal(only(bay, 'W_BEDROOM_NO_WINDOW').length, 0);
});

test('W_BALCONY_NO_DOOR: sin puerta; ventana con antepecho da la medida; una puerta o un hueco bastan', () => {
  const balcony = Room('bal', 'balcony', 8100, 1000, 9500, 5000);
  const f = fires({ rooms: [LEFT('living'), RIGHT('bedroom'), balcony] }, 'W_BALCONY_NO_DOOR');
  assert.deepEqual([f.length, f[0].measured], [1, null]);
  const sill = fires({ rooms: [LEFT('living'), RIGHT('bedroom'), balcony], openings: [...WINDOWS, O('ew', 'e', 'window', 2000, 1200)] }, 'W_BALCONY_NO_DOOR');
  assert.deepEqual([sill.length, sill[0].measured], [1, 900]);
  assert.match(sill[0].message.es, /antepecho a 900 mm/);
  for (const kind of ['door', 'sliding-door', 'opening'])
    assert.equal(fires({ rooms: [LEFT('living'), RIGHT('bedroom'), balcony], openings: [...WINDOWS, O('ed', 'e', kind, 2000, 900)] }, 'W_BALCONY_NO_DOOR').length, 0, kind);
  assert.equal(fires({ rooms: [LEFT('living'), RIGHT('bedroom'), balcony], openings: [...WINDOWS, O('ew', 'e', 'window', 2000, 1200, { sillHeightMm: 0 })] }, 'W_BALCONY_NO_DOOR').length, 0, 'ventana a ras de suelo');
});

test('W_ROOM_OVERLAP y W_OUTDOOR_OVERLAPS_ROOM: área exacta del solape; tocarse no es solaparse', () => {
  const over = run({ rooms: [LEFT('living'), Room('right', 'bedroom', 3450, 100, 7900, 5900)] });
  const f = only(over, 'W_ROOM_OVERLAP');
  assert.deepEqual([f.length, f[0].measured], [1, 2.9]);
  assert.equal(only(run({ rooms: [LEFT('living'), Room('right', 'bedroom', 3950, 100, 7900, 5900)] }), 'W_ROOM_OVERLAP').length, 0);
  const terrace = Room('ter', 'terrace', 7000, 1000, 9500, 3000);
  const o = only(run({ rooms: [LEFT('living'), RIGHT('bedroom'), terrace] }), 'W_OUTDOOR_OVERLAPS_ROOM');
  assert.deepEqual([o.length, o[0].ids, o[0].measured], [1, ['ter', 'right'], 1.8]);
  assert.equal(only(run({ rooms: [LEFT('living'), RIGHT('bedroom'), Room('ter', 'terrace', 8100, 1000, 9500, 3000)] }), 'W_OUTDOOR_OVERLAPS_ROOM').length, 0);
  assert.equal(only(run({ rooms: [LEFT('living'), RIGHT('bedroom'), terrace] }), 'W_ROOM_OVERLAP').length, 0, 'un solo código por solape');
  assert.deepEqual(Math.round(Rooms.overlap([P(0, 0), P(4, 0), P(0, 4)], [P(0, 0), P(2, 0), P(2, 2), P(0, 2)]).area), 4);
});

test('W_ROOM_NO_FIXTURE, W_ROOM_MISSING_DEFINING: solo en un plano amueblado; un código por estancia', () => {
  const bath = (objects, family = 'bathroom') => run({ rooms: [Room('b', family, 100, 100, 3950, 5900), RIGHT('bedroom')], openings: WINDOWS,
    objects: [Obj('bed', 'bed', 6000, 3000, 1500, 2000), ...objects] });
  const empty = bath([]);
  assert.deepEqual(only(empty, 'W_ROOM_NO_FIXTURE').map(f => f.ids[0]), ['b']);
  assert.equal(only(empty, 'W_ROOM_MISSING_DEFINING').length, 0, 'no se repite en la misma estancia');
  const noBasin = only(bath([Obj('t', 'toilet', 1000, 1000, 400, 700), Obj('s', 'shower', 2500, 1000, 900, 900)]), 'W_ROOM_MISSING_DEFINING');
  assert.deepEqual([noBasin.length, noBasin[0].params.missing], [1, [['vanity']]]);
  assert.match(noBasin[0].message.es, /lavabo/);
  assert.equal(only(bath([Obj('t', 'toilet', 1000, 1000, 400, 700), Obj('s', 'shower', 2500, 1000, 900, 900), Obj('v', 'vanity', 1000, 3000)]), 'W_ROOM_MISSING_DEFINING').length, 0);
  const bedroom = run({ rooms: [LEFT('living'), RIGHT('bedroom')], objects: [Obj('wd', 'wardrobe', 6000, 1000, 1800, 600)] });
  const d = only(bedroom, 'W_ROOM_MISSING_DEFINING');
  assert.deepEqual([d.length, d[0].ids, d[0].params.missing], [1, ['right'], [['bed', 'crib']]]);
  assert.match(d[0].message.es, /cama o cuna/);
  const kitchen = only(run({ rooms: [LEFT('kitchen'), RIGHT('bedroom')], objects: [Obj('bed', 'bed', 6000, 3000, 1500, 2000), Obj('f', 'fridge', 1000, 1000)] }), 'W_ROOM_MISSING_DEFINING');
  assert.deepEqual(kitchen[0].params.missing, [['ksink'], ['stove'], ['counter', 'island']]);
  const unfurnished = run({ rooms: [Room('b', 'bathroom', 100, 100, 3950, 5900), RIGHT('bedroom')] });
  assert.equal(only(unfurnished, 'W_ROOM_NO_FIXTURE').length, 0);
  assert.ok(unfurnished.skipped.some(s => s.reason === 'unfurnished'));
});

test('W_LABEL_PIECE_MISSING: pieza tras «con» o entre paréntesis, sin negación; el uso no es una pieza', () => {
  assert.deepEqual(Rooms.labelPieces('Baño con bañera').map(p => p.types), [['bathtub']]);
  assert.deepEqual(Rooms.labelPieces('Cocina (isla)').map(p => p.types), [['island']]);
  assert.deepEqual(Rooms.labelPieces('Bath with shower and WC').map(p => p.types), [['shower'], ['toilet']]);
  for (const name of ['Baño sin bañera', 'Dormitorio', 'Cama', 'Kitchen (no island)', 'Room with future bath tub', null, 'Estudio 2']) assert.deepEqual(Rooms.labelPieces(name), [], String(name));
  const named = (objects) => run({ rooms: [LEFT('bathroom', { name: 'Baño con bañera' }), RIGHT('bedroom')], objects: [Obj('bed', 'bed', 6000, 3000, 1500, 2000), Obj('t', 'toilet', 1000, 1000, 400, 700), Obj('v', 'vanity', 2000, 1000), ...objects] });
  const f = only(named([Obj('s', 'shower', 3000, 1000, 900, 900)]), 'W_LABEL_PIECE_MISSING');
  assert.deepEqual([f.length, f[0].params.word], [1, 'bañera']);
  assert.match(f[0].message.es, /^Su nombre dice «bañera», pero no hay ninguna dentro\.$/);
  assert.equal(only(named([Obj('b', 'bathtub', 2500, 3000, 1700, 700)]), 'W_LABEL_PIECE_MISSING').length, 0);
});

test('W_ROOM_NOT_ENCLOSED: baño con un tramo sin muro; una puerta en el muro no lo abre', () => {
  const half = W('mid', [4000, 0], [4000, 3000], 100, 'partition');
  const f = fires({ walls: [...SHELL, half], rooms: [LEFT('bathroom'), RIGHT('bedroom')] }, 'W_ROOM_NOT_ENCLOSED');
  // El tabique acaba en y 3000; a 200 mm (tolerancia de borde) de un muro el borde cuenta como cerrado: 3200 → 5700.
  assert.deepEqual([f.length, f[0].ids, f[0].measured], [1, ['left'], 2500]);
  assert.equal(fires({ rooms: [LEFT('bathroom'), RIGHT('bedroom')], openings: [...WINDOWS, O('d', 'mid', 'door', 2000, 800)] }, 'W_ROOM_NOT_ENCLOSED').length, 0);
});

test('W_BOUNDARY_NO_WALL: estancias que se tocan sin muro; la planta abierta y las estancias sin uso no avisan', () => {
  const touching = { walls: SHELL, rooms: [Room('left', 'office', 100, 100, 4000, 5900), Room('right', 'bedroom', 4000, 100, 7900, 5900)] };
  const f = fires(touching, 'W_BOUNDARY_NO_WALL');
  // 5800 mm de borde común, menos los 200 mm de tolerancia junto a los muros norte y sur.
  assert.deepEqual([f.length, f[0].ids, f[0].measured], [1, ['left', 'right'], 5400]);
  assert.equal(fires({ ...touching, walls: WALLS }, 'W_BOUNDARY_NO_WALL').length, 0, 'con tabique');
  assert.equal(fires({ walls: SHELL, rooms: [Room('left', 'kitchen', 100, 100, 4000, 5900), Room('right', 'dining', 4000, 100, 7900, 5900)] }, 'W_BOUNDARY_NO_WALL').length, 0, 'planta abierta');
  assert.equal(fires({ walls: SHELL, rooms: [Room('left', 'unspecified', 100, 100, 4000, 5900), Room('right', 'bedroom', 4000, 100, 7900, 5900)] }, 'W_BOUNDARY_NO_WALL').length, 0, 'sin uso');
  // Una isla a caballo entre las dos cierra los 2000 mm que ocupa: quedan dos tramos de 1700 mm.
  const island = fires({ ...touching, objects: [Obj('i', 'island', 4000, 3000, 600, 2000)] }, 'W_BOUNDARY_NO_WALL');
  assert.deepEqual([island.length, island[0].measured], [1, 1700]);
  assert.equal(fires({ ...touching, objects: [Obj('i', 'island', 4000, 3000, 600, 4800)] }, 'W_BOUNDARY_NO_WALL').length, 0, 'quedan 300 mm');
});

test('W_FLOOR_UNASSIGNED: suelo cerrado sin estancia; la escalera cuenta como asignada', () => {
  const f = fires({ rooms: [LEFT('living')], openings: [WINDOWS[0]] }, 'W_FLOOR_UNASSIGNED');
  assert.equal(f.length, 1);
  assert.ok(Math.abs(f[0].measured - 22.33) < 0.2, String(f[0].measured));
  assert.equal(f[0].params.standable, true);
  // Un rincón estrecho de 30 cm por 1 m no llega a 0,5 m² ni a un círculo de 600 mm.
  assert.equal(fires({ rooms: [LEFT('living'), Room('right', 'bedroom', 4050, 100, 7900, 5600)] }, 'W_FLOOR_UNASSIGNED').length, 1, '3850 × 300 son 1,16 m²');
  assert.equal(fires({ rooms: [LEFT('living'), Room('right', 'bedroom', 4050, 100, 7900, 5800)] }, 'W_FLOOR_UNASSIGNED').length, 0, '0,39 m² y estrecho');
  const stair = [P(4050, 100), P(7900, 100), P(7900, 5900), P(4050, 5900)];
  const r = Rooms.check({ walls: WALLS, openings: WINDOWS, rooms: [LEFT('living')], objects: [] }, { stairZones: [stair] });
  assert.equal(only(r, 'W_FLOOR_UNASSIGNED').length, 0);
  assert.equal(only(Rooms.check({ walls: WALLS, openings: [], rooms: [], objects: [] }), 'W_FLOOR_UNASSIGNED').length, 0, 'sin estancias no se juzga');
});

test('W_ROOM_OUTSIDE_SHELL: estancia que sale de los muros; terraza y anexos fuera de la regla', () => {
  const f = fires({ rooms: [LEFT('living'), Room('right', 'bedroom', 4050, 100, 8600, 5900)] }, 'W_ROOM_OUTSIDE_SHELL');
  assert.equal(f.length, 1);
  assert.ok(Math.abs(f[0].measured - 2.9) < 0.1, String(f[0].measured));
  assert.equal(fires({ rooms: [LEFT('living'), Room('right', 'bedroom', 4000, 0, 8000, 6000)] }, 'W_ROOM_OUTSIDE_SHELL').length, 0, 'dibujada a ejes');
  assert.equal(fires({ rooms: [LEFT('living'), RIGHT('bedroom'), Room('t', 'terrace', 7000, 100, 9000, 3000)] }, 'W_ROOM_OUTSIDE_SHELL').length, 0);
  assert.equal(fires({ rooms: [LEFT('living'), RIGHT('bedroom'), Room('x', 'office', 9000, 0, 12000, 3000)] }, 'W_ROOM_OUTSIDE_SHELL').length, 0, 'sin cara cerrada no se juzga');
});

test('W_WALL_OUTSIDE_SHELL: tabique que sale de la envolvente; con la envolvente abierta no se juzga', () => {
  const out = W('x', [6000, 6000], [6000, 7500], 100, 'partition');
  const f = fires({ walls: [...WALLS, out] }, 'W_WALL_OUTSIDE_SHELL');
  assert.deepEqual([f.length, f[0].ids, f[0].measured], [1, ['x'], 1400]);
  assert.equal(fires({ walls: [...WALLS, W('x', [6000, 3000], [6000, 6000], 100, 'partition')] }, 'W_WALL_OUTSIDE_SHELL').length, 0);
  const open = [W('n', [0, 0], [8000, 0]), W('e', [8000, 0], [8000, 6000]), W('s', [8000, 6000], [3000, 6000]), W('w', [0, 6000], [0, 0]), MID, out];
  assert.equal(fires({ walls: open }, 'W_WALL_OUTSIDE_SHELL').length, 0);
});

test('W_WALL_END_SHORT: rendija entre 1 y 100 mm; más lejos es un extremo libre, no una rendija', () => {
  const gap = g => fires({ walls: [...SHELL, W('mid', [4000, 0], [4000, 5900 - g], 100, 'partition')] }, 'W_WALL_END_SHORT');
  const f = gap(60);
  assert.deepEqual([f.length, f[0].ids.sort(), f[0].measured, f[0].reference.value], [1, ['mid', 's'], 60, 100]);
  assert.equal(gap(0).length, 0);
  assert.equal(gap(300).length, 0);
});

test('W_EXTERIOR_RING_OPEN: hueco en la envolvente medido entre extremos; cerrada o sin estancias, nada', () => {
  const open = [W('n', [0, 0], [8000, 0]), W('e', [8000, 0], [8000, 6000]), W('s', [8000, 6000], [3000, 6000]), W('w', [0, 6000], [0, 0]), MID];
  const f = fires({ walls: open }, 'W_EXTERIOR_RING_OPEN');
  assert.deepEqual([f.length, f[0].ids.sort(), f[0].measured], [1, ['s', 'w'], 3000]);
  assert.match(f[0].message.es, /quedan 3000 mm abiertos/);
  assert.equal(fires({}, 'W_EXTERIOR_RING_OPEN').length, 0);
  assert.equal(only(Rooms.check({ walls: open, openings: [], rooms: [], objects: [] }), 'W_EXTERIOR_RING_OPEN').length, 0);
  // Un murete exterior bajo no es envolvente.
  const low = open.map(w => w.id === 's' ? { ...w, heightMm: 1000 } : w);
  assert.ok(fires({ walls: low }, 'W_EXTERIOR_RING_OPEN').every(x => !x.ids.includes('s')));
});

test('AL-04: muros curvos dejan sin medir el cerramiento de esa planta y lo declaran; las reglas por estancia siguen', () => {
  const curved = [...SHELL.slice(0, 3), { ...SHELL[3], curve: { type: 'arc', sagittaMm: 400 } }, MID];
  const r = run({ walls: curved, openings: [] });
  assert.ok(r.skipped.some(s => s.id === 'w' && s.reason === 'curved-wall'));
  assert.ok(only(r, 'W_BEDROOM_NO_WINDOW').length === 1);
  for (const code of ['W_FLOOR_UNASSIGNED', 'W_EXTERIOR_RING_OPEN', 'W_WALL_END_SHORT', 'W_ROOM_OUTSIDE_SHELL']) assert.equal(only(r, code).length, 0, code);
});

test('AL-04: mensajes en tres idiomas, sin ids internos ni chino en ES/EN; origen y atribución del donante', () => {
  const all = [
    ...run({ openings: [] }).findings,
    ...run({ walls: [...SHELL, W('mid', [4000, 0], [4000, 5840], 100, 'partition'), W('x', [6000, 6000], [6000, 7500], 100, 'partition')], rooms: [LEFT('bathroom', { name: 'Baño con bañera' }), Room('right', 'bedroom', 3450, 100, 8600, 5900), Room('bal', 'balcony', 8700, 1000, 9500, 5000)], objects: [Obj('t', 'toilet', 1000, 1000, 400, 700)] }).findings
  ];
  assert.ok(new Set(all.map(f => f.code)).size >= 7);
  for (const f of all) {
    assert.equal(f.family, 'rooms');
    assert.deepEqual([f.origin.donor, f.origin.license, f.origin.commit], ['ArchLang', 'MIT', '9cf98d7a9e67a88f0b4782599f721c44981533e3']);
    assert.equal(f.origin.file, Rules.CATALOG[f.code].file);
    for (const lang of ['es', 'en']) {
      assert.doesNotMatch(f.message[lang], CJK, `${f.code} ${lang}`);
      assert.doesNotMatch(f.message[lang], /\b(?:left|right|mid|bal|rom_|wal_)\b/, `${f.code} ${lang} sin ids`);
    }
    assert.ok(f.message.zh.trim());
  }
});

test('AL-04: inspectPlan añade la familia «rooms» y sus omisiones; en un edificio, la escalera es suelo asignado', () => {
  const r = inspectPlan({ walls: WALLS, openings: [], rooms: [LEFT('living'), RIGHT('bedroom')], objects: [], defaults: {} });
  assert.deepEqual(r.rules.filter(x => x.family === 'rooms').map(x => x.code).sort(), ['W_BEDROOM_NO_WINDOW', 'W_HABITABLE_NO_WINDOW']);
  assert.ok(r.rulesSkipped.some(s => s.family === 'rooms' && s.reason === 'unfurnished'));
  const linde = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/delivery/examples/villa-linde.json'), 'utf8'));
  const codes = inspectPlan(linde).rules.filter(x => x.family === 'rooms').map(x => x.code + '@' + x.levelId).sort();
  // Avisos reales de los datos: un garaje de dos plazas de 5,2 m, un «Paso de baños» declarado baño y una galería
  // declarada dormitorio. El hueco de la escalera de la planta alta no sale como suelo sin estancia.
  assert.deepEqual(codes, ['W_BEDROOM_NO_WINDOW@lvl_linde-aprobada-p', 'W_GARAGE_TOO_NARROW@lvl_linde-aprobada-b', 'W_ROOM_NO_FIXTURE@lvl_linde-aprobada-b']);
});

test('AL-04: ejemplos del contrato e importaciones DXF, PDF vectorial e IFC sin avisos de cerramiento', () => {
  const ENCLOSURE = new Set(['W_FLOOR_UNASSIGNED', 'W_ROOM_OUTSIDE_SHELL', 'W_WALL_OUTSIDE_SHELL', 'W_WALL_END_SHORT', 'W_EXTERIOR_RING_OPEN',
    'W_BOUNDARY_NO_WALL', 'W_ROOM_NOT_ENCLOSED', 'W_ROOM_OVERLAP', 'W_OUTDOOR_OVERLAPS_ROOM']);
  const enclosure = p => Rooms.check(p).findings.filter(f => ENCLOSURE.has(f.code)).map(f => f.code);
  const dir = path.join(__dirname, '../docs/contracts/examples');
  for (const file of ['floorplan-project-v1.example.json', 'floorplan-project-v1.f1b.example.json', 'floorplan-project-v1.f3.example.json', 'floorplan-project-v1.surfaces.example.json']) {
    assert.deepEqual(enclosure(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))), [], file);
  }
  const fx = name => fs.readFileSync(path.join(__dirname, 'fixtures/intake', name));
  const json = name => JSON.parse(fx(name).toString('utf8'));
  const imported = {
    'vivienda-mm.dxf': Intake.dxfToProject(new DxfParser().parseSync(fx('vivienda-mm.dxf').toString('utf8')), { name: 'DXF' }).project,
    'vivienda-dos-estancias.dxf': Intake.dxfToProject(new DxfParser().parseSync(fx('vivienda-dos-estancias.dxf').toString('utf8')), { name: 'DXF' }).project,
    'plano-vectorial (PDF)': Intake.pdfToProject(json('plano-vectorial-extract.json').vec, { name: 'PDF', scale: 50, labels: json('plano-vectorial-extract.json').labels }).project,
    'vivienda (IFC)': Intake.ifcToProject(json('vivienda-ifc-extract.json'), { name: 'IFC' }).project
  };
  for (const [name, p] of Object.entries(imported)) {
    assert.ok(p.rooms.length >= 2, name);
    assert.deepEqual(enclosure(p), [], name);
  }
  // El salón del DXF de dos estancias no tiene ventana en sus muros (la única ventana cae en el dormitorio): aviso real.
  const dxf = imported['vivienda-dos-estancias.dxf'];
  dxf.rooms.forEach(r => { r.family = /SAL/i.test(r.name) ? 'living' : 'bedroom'; });
  assert.deepEqual(Rooms.check(dxf).findings.map(f => f.code), ['W_HABITABLE_NO_WINDOW']);
});
