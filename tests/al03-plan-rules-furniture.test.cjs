'use strict';
// SCULPT AL-03 · Mobiliario y holguras: reglas adaptadas de ArchLang (ChanMeng666/archlang@9cf98d7a, MIT, © 2026 Chan Meng).
// Un caso que dispara y otro que no, por regla; cobertura de las 22 comprobaciones de la familia; sin ids ni chino en los
// textos visibles; el ejemplo del contrato y el proyecto de ejemplo del contrato sin falsos positivos.
// Corre en CI dentro del paso de tests/al02-plan-rules-openings.test.cjs (la guarda de impacto certifica un fichero por PR).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const Rules = require('../js/plan-rules-core.js');
const Furniture = require('../js/plan-rules-furniture.js');
const { inspectPlan } = require('../js/plan-validation-core.js');

const P = (x, y) => ({ x, y });
const W = (id, a, b, t = 100) => ({ id, start: P(...a), end: P(...b), thicknessMm: t, heightMm: 2600 });
const O = (id, wallId, kind, offsetMm, widthMm, extra = {}) =>
  ({ id, wallId, kind, offsetMm, widthMm, heightMm: 2100, sillHeightMm: kind === 'window' ? 900 : 0, ...extra });
const Room = (id, family, x0, y0, x1, y1, extra = {}) =>
  ({ id, name: id, family, polygon: [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], ...extra });
const Obj = (id, type, x, y, w, d, rotationDeg = 0, extra = {}) => ({ id, type, name: id, position: P(x, y), size: { widthMm: w, depthMm: d, heightMm: 800 }, rotationDeg, ...extra });
// Caja de 4000 × 3000 con muros de 100 mm sobre el contorno (cara interior a 50 mm).
const BOX = [W('n', [0, 0], [4000, 0]), W('e', [4000, 0], [4000, 3000]), W('s', [4000, 3000], [0, 3000]), W('w', [0, 3000], [0, 0])];
const run = (p = {}) => Furniture.check({ walls: BOX, openings: [], rooms: [], objects: [], ...p });
const only = (r, code) => r.findings.filter(f => f.code === code);
const fires = (p, code) => only(run(p), code);
const CJK = /[㐀-鿿豈-﫿]/;
const MEASURED = ['W_ACCESSIBLE_WC_SIDE_WALL', 'W_BED_UNDERSIZED', 'W_FIXTURE_BACK_TO_ROOM', 'W_FIXTURE_FLOATING', 'W_FIXTURE_WRONG_ROOM',
  'W_FOOTPRINT_TRANSPOSED', 'W_FURNITURE_OVER_WINDOW', 'W_FURN_CLEARANCE', 'W_HOB_FRIDGE_GAP', 'W_HOB_NO_LANDING', 'W_HOB_UNDER_WINDOW',
  'W_SEAT_FACING_AWAY', 'W_SEAT_FACING_WALL', 'W_TABLE_NO_SEAT', 'W_WC_SIDE_CLEARANCE'];

test('AL-03: catálogo de 15 códigos «furniture» con causa y corrección en tres idiomas y su fichero del donante', () => {
  const entries = Object.entries(Rules.CATALOG).filter(([, e]) => e.family === 'furniture');
  assert.deepEqual(entries.map(([c]) => c).sort(), MEASURED.slice().sort());
  for (const [code, e] of entries) {
    assert.match(e.file, /^src\/lint\/rules\/[a-z-]+\.ts$/, code);
    for (const field of ['title', 'cause', 'fix']) {
      for (const lang of ['es', 'en', 'zh']) assert.ok(e[field][lang]?.trim(), `${code}.${field}.${lang}`);
      for (const lang of ['es', 'en']) assert.doesNotMatch(e[field][lang], CJK, `${code}.${field}.${lang}`);
    }
  }
});

test('AL-03: cobertura de las 22 comprobaciones de la familia = 15 medidas + 4 que ya hace RUBIK + 3 sin datos', () => {
  const by = s => Furniture.COVERAGE.filter(c => c.status === s).map(c => c.code).sort();
  assert.equal(Furniture.COVERAGE.length, 22);
  assert.equal(new Set(Furniture.COVERAGE.map(c => c.code)).size, 22);
  assert.deepEqual(by('measured'), MEASURED.slice().sort());
  assert.deepEqual(by('covered-by-rubik'), ['W_FURNITURE_ON_STAIR', 'W_FURNITURE_ON_VOID', 'W_FURNITURE_OVERLAP', 'W_FURNITURE_WALL_COLLISION']);
  assert.deepEqual(by('no-data'), ['W_FURN_CLEAR_FRONT', 'W_FURN_CLEAR_SIDES', 'W_SEAT_DRAWN_TWICE']);
  for (const c of Furniture.COVERAGE) for (const lang of ['es', 'en']) assert.doesNotMatch(c.note[lang], CJK);
  // Los umbrales nuevos llevan fuente; los que citan norma, su grado.
  const th = k => Rules.threshold(Rules.DEFAULT_PROFILE, k);
  assert.deepEqual(['wcSideClearanceMm', 'wcAccessibleSideWallMaxMm', 'hobLandingMm', 'hobLandingLongMm', 'bedMinLengthMm', 'bedMinWidthMm', 'fixtureWallTolMm', 'seatTableReachMm', 'roomContainmentSlackMm']
    .map(k => [th(k).value, th(k).grade]), [[400, 'V'], [500, 'V'], [305, 'V'], [381, 'V'], [1900, 'M'], [750, 'M'], [300, null], [600, null], [100, null]]);
});

test('W_FIXTURE_FLOATING: un inodoro en medio de la estancia; contra un muro, no', () => {
  const f = fires({ objects: [Obj('wc', 'toilet', 2000, 1500, 400, 700)] }, 'W_FIXTURE_FLOATING');
  assert.equal(f.length, 1);
  assert.equal(f[0].reference.value, 300);
  assert.deepEqual(fires({ objects: [Obj('wc', 'toilet', 2000, 400, 400, 700)] }, 'W_FIXTURE_FLOATING'), []);
  // Un sofá no es pieza de pared: no flota.
  assert.deepEqual(fires({ objects: [Obj('so', 'sofa', 2000, 1500, 2000, 900)] }, 'W_FIXTURE_FLOATING'), []);
  // La placa sobre una encimera es parte de la encimera.
  assert.deepEqual(run({ objects: [Obj('c', 'counter', 2000, 350, 1800, 600), Obj('h', 'stove', 2000, 350, 750, 450)] }).findings.filter(x => x.ids[0] === 'h' && /FLOATING|BACK_TO_ROOM|CLEARANCE/.test(x.code)), []);
});

test('W_FIXTURE_BACK_TO_ROOM: inodoro con el frente contra el muro; con la espalda, no', () => {
  const f = fires({ objects: [Obj('wc', 'toilet', 2000, 400, 400, 700, 180)] }, 'W_FIXTURE_BACK_TO_ROOM');
  assert.equal(f.length, 1);
  assert.deepEqual([f[0].params.suggestedRotationDeg, f[0].params.swapSize, f[0].ids], [0, false, ['wc', 'n']]);
  assert.match(f[0].message.es, /frente contra el muro\. Girada a 0°/);
  assert.deepEqual(fires({ objects: [Obj('wc', 'toilet', 2000, 400, 400, 700, 0)] }, 'W_FIXTURE_BACK_TO_ROOM'), []);
  // Giro libre: a 270° el dorso (−y local) mira al oeste y apoya en ese muro; a 90° es la taza la que da al muro.
  assert.deepEqual(fires({ objects: [Obj('wc', 'toilet', 400, 1500, 400, 700, 270)] }, 'W_FIXTURE_BACK_TO_ROOM'), []);
  assert.deepEqual(fires({ objects: [Obj('wc', 'toilet', 400, 1500, 400, 700, 90)] }, 'W_FIXTURE_BACK_TO_ROOM').map(f => f.params.suggestedRotationDeg), [270]);
  // Inodoro de costado al muro: pieza de servicio, avisa; una cama de costado es distribución y no avisa.
  const side = fires({ objects: [Obj('wc', 'toilet', 250, 1500, 400, 700, 0)] }, 'W_FIXTURE_BACK_TO_ROOM');
  assert.equal(side.length, 1);
  assert.equal(side[0].params.suggestedRotationDeg, null);
  assert.deepEqual(fires({ objects: [Obj('b', 'bed', 800, 1500, 1500, 2000, 0)] }, 'W_FIXTURE_BACK_TO_ROOM'), []);
  // Una cama con los pies contra el muro sí da la espalda a la estancia.
  assert.equal(fires({ objects: [Obj('b', 'bed', 2000, 1050, 1500, 2000, 180)] }, 'W_FIXTURE_BACK_TO_ROOM').length, 1);
});

test('W_FIXTURE_WRONG_ROOM: la huella sale de su estancia; dentro (o pisando la franja del muro), no', () => {
  const rooms = [Room('a', 'bedroom', 0, 0, 2000, 3000), Room('b', 'living', 2000, 0, 4000, 3000)];
  const f = fires({ rooms, objects: [Obj('d', 'desk', 1900, 1500, 1200, 600, 0, { roomId: 'a' })] }, 'W_FIXTURE_WRONG_ROOM');
  assert.equal(f.length, 1);
  assert.deepEqual(f[0].ids, ['d', 'a']);
  assert.deepEqual(fires({ rooms, objects: [Obj('d', 'desk', 1000, 1500, 1200, 600, 0, { roomId: 'a' })] }, 'W_FIXTURE_WRONG_ROOM'), []);
  assert.deepEqual(fires({ rooms, objects: [Obj('d', 'desk', 1350, 1500, 1200, 600, 0, { roomId: 'a' })] }, 'W_FIXTURE_WRONG_ROOM'), []);
  // Una estancia que no existe no se mide: se declara.
  const r = run({ rooms, objects: [Obj('d', 'desk', 1000, 1500, 1200, 600, 0, { roomId: 'zz' })] });
  assert.deepEqual(r.skipped, [{ id: 'd', reason: 'unknown-room' }]);
});

test('W_FOOTPRINT_TRANSPOSED y W_BED_UNDERSIZED: forma cambiada y cama pequeña', () => {
  const t = fires({ objects: [Obj('b', 'bathtub', 2000, 1500, 750, 1600)] }, 'W_FOOTPRINT_TRANSPOSED');
  assert.equal(t.length, 1);
  assert.match(t[0].message.es, /Mide 750 × 1600 mm/);
  assert.deepEqual(fires({ objects: [Obj('b', 'bathtub', 2000, 1500, 1600, 750)] }, 'W_FOOTPRINT_TRANSPOSED'), []);
  // Una cama de matrimonio casi cuadrada nunca se juzga transpuesta; una individual tumbada sí.
  assert.deepEqual(fires({ objects: [Obj('b', 'bed', 2000, 1500, 2000, 1800)] }, 'W_FOOTPRINT_TRANSPOSED'), []);
  assert.equal(fires({ objects: [Obj('b', 'bed', 2000, 1500, 2000, 1200)] }, 'W_FOOTPRINT_TRANSPOSED').length, 1);
  const short = fires({ objects: [Obj('b', 'bed', 2000, 1500, 900, 1800)] }, 'W_BED_UNDERSIZED');
  assert.deepEqual([short.length, short[0].measured, short[0].reference.key], [1, 1800, 'bedMinLengthMm']);
  const narrow = fires({ objects: [Obj('b', 'bed', 2000, 1500, 700, 2000)] }, 'W_BED_UNDERSIZED');
  assert.deepEqual([narrow.length, narrow[0].reference.key, narrow[0].reference.grade], [1, 'bedMinWidthMm', 'M']);
  assert.deepEqual(fires({ objects: [Obj('b', 'bed', 2000, 1500, 900, 1900)] }, 'W_BED_UNDERSIZED'), []);
  assert.deepEqual(fires({ objects: [Obj('c', 'crib', 2000, 1500, 1250, 700)] }, 'W_BED_UNDERSIZED'), []);
});

test('W_FURN_CLEARANCE: un mueble dentro del fondo libre; fuera, o una alfombra, no', () => {
  const wc = Obj('wc', 'toilet', 2000, 400, 400, 700);   // frente en y = 750; necesita 450 mm
  const f = fires({ objects: [wc, Obj('ch', 'chair', 2000, 1100, 450, 480)] }, 'W_FURN_CLEARANCE');
  assert.equal(f.length, 1);
  assert.deepEqual([f[0].ids, f[0].measured, f[0].reference.value, f[0].params.shortMm], [['wc', 'ch'], 110, 450, 340]);
  assert.match(f[0].message.es, /Necesita 450 mm libres delante y otro mueble los deja en 110 mm \(faltan 340 mm\)/);
  assert.deepEqual(fires({ objects: [wc, Obj('ch', 'chair', 2000, 1450, 450, 480)] }, 'W_FURN_CLEARANCE'), []);
  assert.deepEqual(fires({ objects: [wc, Obj('r', 'rug', 2000, 1100, 1200, 800)] }, 'W_FURN_CLEARANCE'), []);
  // Otra pieza de servicio (un lavabo al lado) no bloquea.
  assert.deepEqual(fires({ objects: [wc, Obj('v', 'vanity', 2000, 1000, 800, 500, 0)] }, 'W_FURN_CLEARANCE'), []);
});

test('W_WC_SIDE_CLEARANCE: obstáculo a menos de 400 mm del eje; a 400 o más, no', () => {
  const near = fires({ objects: [Obj('wc', 'toilet', 300, 400, 400, 700)] }, 'W_WC_SIDE_CLEARANCE');   // muro oeste: eje a 250 mm de la cara
  assert.deepEqual([near.length, near[0].measured, near[0].ids, near[0].params.obstacle], [1, 250, ['wc', 'w'], 'wall']);
  assert.deepEqual(fires({ objects: [Obj('wc', 'toilet', 450, 400, 400, 700)] }, 'W_WC_SIDE_CLEARANCE'), []);
  const piece = fires({ objects: [Obj('wc', 'toilet', 2000, 400, 400, 700), Obj('sh', 'shower', 2650, 500, 900, 900)] }, 'W_WC_SIDE_CLEARANCE');
  assert.deepEqual([piece.length, piece[0].measured, piece[0].params.obstacle], [1, 0 + 200 + 0, 'piece']);
  // El barrido de una puerta cuenta como obstáculo.
  const swing = fires({ walls: BOX, openings: [O('d', 'n', 'door', 2300, 800, { swing: { hinge: 'start', side: 'right' } })], objects: [Obj('wc', 'toilet', 2000, 400, 400, 700)] }, 'W_WC_SIDE_CLEARANCE');
  assert.equal(swing.length, 1);
});

test('W_ACCESSIBLE_WC_SIDE_WALL: aseo accesible con el muro lateral lejos; cerca, o aseo sin la palabra, no', () => {
  const rooms = n => [Room('r', 'bathroom', 0, 0, 4000, 3000, { name: n })];
  const far = fires({ rooms: rooms('Aseo accesible'), objects: [Obj('wc', 'toilet', 2000, 400, 400, 700)] }, 'W_ACCESSIBLE_WC_SIDE_WALL');
  assert.deepEqual([far.length, far[0].measured], [1, 1950]);
  assert.match(far[0].message.es, /a 1950 mm del muro lateral más cercano; .* 500 mm o menos \(sobran 1450 mm\)/);
  assert.deepEqual(fires({ rooms: rooms('Aseo accesible'), objects: [Obj('wc', 'toilet', 500, 400, 400, 700)] }, 'W_ACCESSIBLE_WC_SIDE_WALL'), []);
  assert.deepEqual(fires({ rooms: rooms('Aseo no accesible'), objects: [Obj('wc', 'toilet', 2000, 400, 400, 700)] }, 'W_ACCESSIBLE_WC_SIDE_WALL'), []);
  assert.deepEqual(fires({ rooms: rooms('Aseo'), objects: [Obj('wc', 'toilet', 2000, 400, 400, 700)] }, 'W_ACCESSIBLE_WC_SIDE_WALL'), []);
  assert.ok(Furniture.labelSaysAccessible('Wheelchair WC') && !Furniture.labelSaysAccessible('Non-accessible store') && !Furniture.labelSaysAccessible('Inaccessible'));
});

test('W_FURNITURE_OVER_WINDOW y W_HOB_UNDER_WINDOW: mueble alto o placa ante una ventana; un sofá bajo, no', () => {
  const win = [O('v', 'n', 'window', 1000, 1200)];
  assert.equal(fires({ openings: win, objects: [Obj('a', 'wardrobe', 1600, 350, 1200, 600)] }, 'W_FURNITURE_OVER_WINDOW').length, 1);
  assert.deepEqual(fires({ openings: win, objects: [Obj('a', 'wardrobe', 3200, 350, 1200, 600)] }, 'W_FURNITURE_OVER_WINDOW'), []);
  assert.deepEqual(fires({ openings: win, objects: [Obj('s', 'sofa', 1600, 500, 2000, 900)] }, 'W_FURNITURE_OVER_WINDOW'), []);
  // Ventanal hasta el suelo: un mueble bajo pegado al muro lo tapa; separado del muro, no.
  const floor = [O('v', 'n', 'window', 1000, 1200, { sillHeightMm: 0 })];
  assert.equal(fires({ openings: floor, objects: [Obj('s', 'sofa', 1600, 500, 2000, 900)] }, 'W_FURNITURE_OVER_WINDOW').length, 1);
  assert.deepEqual(fires({ openings: floor, objects: [Obj('s', 'sofa', 1600, 800, 2000, 900)] }, 'W_FURNITURE_OVER_WINDOW'), []);
  // Una ventana alta (antepecho de 2100 mm o más) no queda tapada.
  assert.deepEqual(fires({ openings: [O('v', 'n', 'window', 1000, 1200, { sillHeightMm: 2100 })], objects: [Obj('a', 'wardrobe', 1600, 350, 1200, 600)] }, 'W_FURNITURE_OVER_WINDOW'), []);
  const kitchen = [Obj('c', 'counter', 1600, 350, 2400, 600), Obj('h', 'stove', 1600, 350, 750, 450)];
  const hob = fires({ openings: win, objects: kitchen }, 'W_HOB_UNDER_WINDOW');
  assert.deepEqual([hob.length, hob[0].ids], [1, ['h', 'v']]);
  assert.deepEqual(fires({ openings: [O('v', 'n', 'window', 2900, 900)], objects: kitchen }, 'W_HOB_UNDER_WINDOW'), []);
  // La encimera bajo una ventana no la tapa: solo la placa avisa.
  assert.deepEqual(fires({ openings: win, objects: kitchen }, 'W_FURNITURE_OVER_WINDOW'), []);
});

test('W_HOB_FRIDGE_GAP y W_HOB_NO_LANDING: frigorífico pegado a la placa; encimera corta; encimera suficiente, no', () => {
  const hob = x => Obj('h', 'stove', x, 350, 750, 450);
  const gap = fires({ objects: [Obj('c', 'counter', 2000, 350, 2400, 600), hob(1400), Obj('f', 'fridge', 650, 400, 700, 700)] }, 'W_HOB_FRIDGE_GAP');
  assert.deepEqual([gap.length, gap[0].ids, gap[0].measured], [1, ['h', 'f'], 25]);
  // Con el aviso del frigorífico no se repite el de encimera.
  assert.deepEqual(fires({ objects: [Obj('c', 'counter', 2000, 350, 2400, 600), hob(1400), Obj('f', 'fridge', 650, 400, 700, 700)] }, 'W_HOB_NO_LANDING'), []);
  // Encimera de 1400 mm con la placa a un extremo: 0 mm a un lado.
  const land = fires({ objects: [Obj('c', 'counter', 2000, 350, 1400, 600), hob(1625)] }, 'W_HOB_NO_LANDING');
  assert.deepEqual([land.length, land[0].params.landingsMm, land[0].reference.key], [1, [0, 700], 'hobLandingMm']);
  // Un fregadero corta la encimera: 225 mm a un lado.
  const sink = fires({ objects: [Obj('c', 'counter', 2000, 350, 2400, 600), hob(2000), Obj('k', 'ksink', 1000, 350, 800, 450)] }, 'W_HOB_NO_LANDING');
  assert.deepEqual(sink[0].params.landingsMm, [225, 825]);
  assert.deepEqual(fires({ objects: [Obj('c', 'counter', 2000, 350, 2400, 600), hob(2000)] }, 'W_HOB_NO_LANDING'), []);
  // Fin de tramo: los muros no dejan sitio, no se pide encimera imposible.
  // Encimera contra el muro oeste (giro 270°) y la placa en su extremo norte, a 50 mm de la cara del muro.
  const end = run({ objects: [Obj('c', 'counter', 350, 1000, 1800, 600, 270), Obj('h', 'stove', 350, 475, 750, 450, 270)] });
  assert.deepEqual(only(end, 'W_HOB_NO_LANDING'), []);
  assert.deepEqual(only(end, 'W_FIXTURE_BACK_TO_ROOM'), []);
});

test('W_SEAT_FACING_AWAY: silla junto a la mesa y de espaldas; mirándola, no', () => {
  const table = Obj('t', 'table', 2000, 1500, 1400, 800);   // de y = 1100 a 1900
  const away = fires({ objects: [table, Obj('ch', 'chair', 2000, 2150, 450, 480, 0)] }, 'W_SEAT_FACING_AWAY');
  assert.deepEqual([away.length, away[0].ids], [1, ['ch', 't']]);
  assert.deepEqual(fires({ objects: [table, Obj('ch', 'chair', 2000, 2150, 450, 480, 180)] }, 'W_SEAT_FACING_AWAY'), []);
  assert.deepEqual(fires({ objects: [table, Obj('ch', 'chair', 2000, 2850, 450, 480, 0)] }, 'W_SEAT_FACING_AWAY'), []);   // lejos de la mesa
  // En otra estancia no cuenta.
  const rooms = [Room('a', 'dining', 0, 0, 4000, 2000), Room('b', 'living', 0, 2000, 4000, 3000)];
  assert.deepEqual(fires({ rooms, objects: [table, Obj('ch', 'chair', 2000, 2400, 450, 480, 0)] }, 'W_SEAT_FACING_AWAY'), []);
});

test('W_SEAT_FACING_WALL: sofá con el frente contra el muro; con la espalda, o ante un hueco de paso, no', () => {
  const sofa = r => Obj('s', 'sofa', 2000, 500, 2000, 900, r);
  assert.deepEqual(fires({ objects: [sofa(180)] }, 'W_SEAT_FACING_WALL').map(f => f.ids), [['s', 'n']]);
  assert.deepEqual(fires({ objects: [sofa(0)] }, 'W_SEAT_FACING_WALL'), []);
  assert.deepEqual(fires({ openings: [O('p', 'n', 'opening', 900, 2200)], objects: [sofa(180)] }, 'W_SEAT_FACING_WALL'), []);
  // Sofá rinconero: sus frentes son los interiores de la L.
  assert.equal(fires({ objects: [Obj('l', 'cornersofa', 1450, 900, 2800, 1700, 180)] }, 'W_SEAT_FACING_WALL').length, 0);
});

test('W_TABLE_NO_SEAT: mesa de comedor sin sillas en una estancia de día; con una silla, o en un dormitorio, no', () => {
  const table = Obj('t', 'table', 2000, 1500, 1400, 800);
  const f = fires({ rooms: [Room('r', 'dining', 0, 0, 4000, 3000)], objects: [table] }, 'W_TABLE_NO_SEAT');
  assert.deepEqual(f.map(x => x.ids), [['t', 'r']]);
  assert.deepEqual(fires({ rooms: [Room('r', 'dining', 0, 0, 4000, 3000)], objects: [table, Obj('ch', 'chair', 2000, 2150, 450, 480, 180)] }, 'W_TABLE_NO_SEAT'), []);
  assert.deepEqual(fires({ rooms: [Room('r', 'bedroom', 0, 0, 4000, 3000)], objects: [table] }, 'W_TABLE_NO_SEAT'), []);
  // Un sofá no es asiento de mesa.
  assert.equal(fires({ rooms: [Room('r', 'living', 0, 0, 4000, 3000)], objects: [table, Obj('s', 'sofa', 2000, 2500, 2000, 900)] }, 'W_TABLE_NO_SEAT').length, 1);
  // Uso sin declarar ni deducible del nombre: no se juzga y se dice.
  const unknown = run({ rooms: [Room('r', 'unspecified', 0, 0, 4000, 3000, { name: 'Zona A' })], objects: [table] });
  assert.deepEqual([only(unknown, 'W_TABLE_NO_SEAT').length, unknown.skipped], [0, [{ id: 't', reason: 'no-uses' }]]);
});

test('AL-03: mensajes en tres idiomas sin ids internos ni chino; datos incompletos declarados; el proyecto no se toca', () => {
  const project = {
    walls: BOX, openings: [O('v', 'n', 'window', 1000, 1200)], rooms: [Room('r', 'dining', 0, 0, 4000, 3000, { name: 'Aseo accesible' })],
    objects: [Obj('obj_a', 'toilet', 2000, 1500, 400, 700, 180), Obj('obj_b', 'wardrobe', 1600, 350, 1200, 600), Obj('obj_c', 'table', 3000, 2000, 1400, 800),
      Obj('obj_d', 'bed', 600, 2000, 700, 1800), { id: 'obj_x', type: 'sofa', position: P(1, 1), size: { widthMm: 0, depthMm: 900 }, rotationDeg: 0 }]
  };
  const before = structuredClone(project);
  const r = Furniture.check(project, { levelId: 'lvl_1' });
  assert.deepEqual(project, before);
  assert.ok(r.findings.length >= 4);
  for (const f of r.findings) {
    assert.equal(f.family, 'furniture');
    assert.equal(f.levelId, 'lvl_1');
    assert.equal(f.origin.donor, 'ArchLang');
    assert.equal(f.origin.commit, '9cf98d7a9e67a88f0b4782599f721c44981533e3');
    for (const lang of ['es', 'en']) { assert.doesNotMatch(f.message[lang], CJK); assert.doesNotMatch(f.message[lang], /obj_|wal_|rom_/); }
    assert.ok(f.message.zh.trim());
  }
  assert.deepEqual(r.skipped, [{ id: 'obj_x', reason: 'incomplete' }]);
  // Sin muebles: nada que medir.
  assert.deepEqual(Furniture.check({ walls: BOX }), { profile: Rules.DEFAULT_PROFILE, findings: [], skipped: [] });
});

test('AL-03 en inspectPlan: hallazgos de las dos familias, omitidos con su familia y planta', () => {
  const project = { walls: BOX, openings: [], rooms: [], objects: [Obj('wc', 'toilet', 2000, 1500, 400, 700)] };
  const result = inspectPlan(project);
  assert.deepEqual(result.rules.map(f => [f.family, f.code]), [['furniture', 'W_FIXTURE_FLOATING']]);
  assert.ok(result.rulesSkipped.every(s => 'levelId' in s && (s.family === 'openings' || s.family === 'furniture')));
  // Edificio: cada planta con su levelId.
  const building = { levels: [{ id: 'l0', project }, { id: 'l1', project: { ...project, objects: [] } }], stairs: [] };
  assert.deepEqual(inspectPlan(building).rules.map(f => f.levelId), ['l0']);
});

test('ejemplo del contrato: un único aviso real, el inodoro con la taza contra el muro (giro 270°)', () => {
  for (const file of ['floorplan-project-v1.example.json', 'floorplan-project-v1.surfaces.example.json']) {
    const sample = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'contracts', 'examples', file), 'utf8'));
    const furniture = inspectPlan(sample).rules.filter(f => f.family === 'furniture');
    assert.deepEqual(furniture.map(f => [f.code, f.ids[0], f.params.suggestedRotationDeg]), [['W_FIXTURE_BACK_TO_ROOM', 'obj_toilet-01', 90]], file);
  }
  for (const file of ['floorplan-project-v1.f1b.example.json', 'floorplan-project-v1.f3.example.json']) {
    const sample = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'contracts', 'examples', file), 'utf8'));
    assert.deepEqual(inspectPlan(sample).rules.filter(f => f.family === 'furniture'), [], file);
  }
});
