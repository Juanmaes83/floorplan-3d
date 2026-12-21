'use strict';
// SCULPT AL-05 · Circulación, accesos y privacidad: reglas adaptadas de ArchLang (ChanMeng666/archlang@9cf98d7a, MIT,
// © 2026 Chan Meng). Un caso que dispara y otro que no, por regla; cobertura de las 11 comprobaciones de la familia; sin
// ids ni chino en los textos visibles; edificio de dos plantas (llegada por escalera, puerta sobre el tejado); los ejemplos
// del contrato, Villa Linde y las importaciones DXF, PDF vectorial e IFC con sus avisos reales fijados.
// Corre en CI dentro del paso de tests/al02-plan-rules-openings.test.cjs (la guarda de impacto certifica un fichero por PR).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const Rules = require('../js/plan-rules-core.js');
const Circ = require('../js/plan-rules-circulation.js');
const { inspectPlan } = require('../js/plan-validation-core.js');
const Intake = require('../js/plan-intake.js');
const DxfParser = require('../vendor/dxf-parser/dxf-parser.js');

const P = (x, y) => ({ x, y });
const W = (id, a, b, t = 200, structure = 'exterior') => ({ id, start: P(...a), end: P(...b), thicknessMm: t, heightMm: 2600, structure, status: 'existing' });
const O = (id, wallId, kind, offsetMm, widthMm, extra = {}) =>
  ({ id, wallId, kind, offsetMm, widthMm, heightMm: 2100, sillHeightMm: kind === 'window' ? 900 : 0, ...extra });
const Room = (id, family, x0, y0, x1, y1, extra = {}) =>
  ({ id, name: id, family, polygon: [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], ...extra });
const Obj = (id, type, x0, y0, x1, y1) => ({ id, type, name: id, position: P((x0 + x1) / 2, (y0 + y1) / 2), size: { widthMm: x1 - x0, depthMm: y1 - y0, heightMm: 2000 }, rotationDeg: 0 });
// Envolvente de 8000 × 6000 (caras interiores a 100 mm), tabique vertical en x 4000 y tabique horizontal a la derecha en y 3000.
const SHELL = [W('n', [0, 0], [8000, 0]), W('e', [8000, 0], [8000, 6000]), W('s', [8000, 6000], [0, 6000]), W('w', [0, 6000], [0, 0])];
const WALLS = [...SHELL, W('mid', [4000, 0], [4000, 6000], 100, 'partition'), W('h', [4000, 3000], [8000, 3000], 100, 'partition')];
const LEFT = (family = 'living') => Room('left', family, 100, 100, 3950, 5900);
const TOP = (family = 'bedroom') => Room('top', family, 4050, 100, 7900, 2950);
const BOTTOM = (family = 'bathroom') => Room('bottom', family, 4050, 3050, 7900, 5900);
// Entrada en el muro oeste (de y 6000 a 0: desplazamiento 2000 → y 3100..4000), puertas del salón a las dos estancias.
const ENTRY = O('entry', 'w', 'door', 2000, 900, { isEntrance: true });
const TO_TOP = O('d-top', 'mid', 'door', 1000, 800);
const TO_BOTTOM = O('d-bottom', 'mid', 'door', 4000, 800);
const TOP_BOTTOM = O('d-tb', 'h', 'door', 1500, 800);
const HOUSE = { walls: WALLS, openings: [ENTRY, TO_TOP, TO_BOTTOM], rooms: [LEFT(), TOP(), BOTTOM()], objects: [] };
const run = (p = {}) => Circ.check({ ...HOUSE, ...p });
const only = (r, code) => r.findings.filter(f => f.code === code);
const codes = r => r.findings.map(f => f.code).sort();
const CJK = /[㐀-鿿豈-﫿]/;
const CODES = ['W_BATH_VIA_BEDROOM', 'W_CIRCUITOUS_PATH', 'W_CORRIDOR_DRAWN_INSIDE', 'W_ENTRANCE_INTO_PRIVATE', 'W_EXTERIOR_DOOR_ONTO_ROOF', 'W_NO_ENTRANCE',
  'W_PATH_TOO_NARROW', 'W_ROOM_DISCONNECTED', 'W_ROOM_NO_CLEAR_PATH', 'W_ROOM_UNREACHABLE', 'W_ROOM_VIA_PRIVATE'];

test('AL-05: catálogo de 11 códigos «circulation» con causa y corrección en tres idiomas y su fichero del donante', () => {
  const entries = Object.entries(Rules.CATALOG).filter(([, e]) => e.family === 'circulation');
  assert.deepEqual(entries.map(([c]) => c).sort(), CODES);
  for (const [code, e] of entries) {
    assert.match(e.file, /^src\/lint\/rules\/(reachability|circulation|circulation-facts|entrance|privacy|per-room)\.ts$/, code);
    for (const field of ['title', 'cause', 'fix']) {
      for (const lang of ['es', 'en', 'zh']) assert.ok(e[field][lang]?.trim(), `${code}.${field}.${lang}`);
      for (const lang of ['es', 'en']) assert.doesNotMatch(e[field][lang], CJK, `${code}.${field}.${lang}`);
    }
  }
});

test('AL-05: cobertura de las 11 comprobaciones del anexo, todas medidas, con nota en tres idiomas', () => {
  assert.deepEqual(Circ.COVERAGE.map(c => c.code).sort(), CODES);
  assert.ok(Circ.COVERAGE.every(c => c.status === 'measured'));
  for (const c of Circ.COVERAGE) for (const lang of ['es', 'en', 'zh']) assert.ok(c.note[lang]?.trim(), `${c.code}.${lang}`);
  const annex = fs.readFileSync(path.join(__dirname, '../docs/product/sculpt-archlang-2026-12-15.md'), 'utf8');
  for (const code of CODES) assert.ok(annex.includes(code.replace(/^W_/, '')), `${code} en el anexo`);
});

test('AL-05: umbrales del perfil con su fuente; ninguno se presenta como norma', () => {
  const want = { minClearAreaM2: [1, 'm²'], minPathClearWidthMm: [700, 'mm'], maxDetourRatio: [3, 'ratio'], doorClearAllowanceMm: [60, 'mm'] };
  for (const [key, [value, unit]] of Object.entries(want)) {
    const th = Rules.threshold(Rules.DEFAULT_PROFILE, key);
    assert.deepEqual([th.value, th.unit, th.grade], [value, unit, null], key);
    assert.match(th.source, /^ArchLang \(/, key);
    assert.match(th.source, /sin norma citada/, key);
  }
});

test('AL-05: la casa limpia no da ningún aviso; el grafo une huecos y tramos sin muro', () => {
  assert.deepEqual(run().findings, []);
  const g = Circ.graph(HOUSE);
  const key = e => [[e.a, e.b].sort().join('|'), e.via, e.id].join(' ');
  assert.deepEqual(g.map(key).sort(), ['EXT|left opening entry', 'bottom|left opening d-bottom', 'left|top opening d-top']);
  assert.equal(g.find(e => e.id === 'entry').width, 840, 'puerta batiente: ancho menos 60 mm');
  // Sin el tabique horizontal, dormitorio y baño se tocan sin muro: tramo abierto (menos los 200 mm junto a cada muro).
  const open = Circ.graph({ ...HOUSE, walls: WALLS.filter(w => w.id !== 'h') }).find(e => e.via === 'open');
  assert.deepEqual([open.a, open.b, open.width >= 3400], ['top', 'bottom', true]);
});

test('W_NO_ENTRANCE: plano sin puertas al exterior; con una corredera o un hueco al exterior ya hay entrada', () => {
  const r = run({ openings: [TO_TOP, TO_BOTTOM] });
  assert.deepEqual(codes(r), ['W_NO_ENTRANCE']);
  assert.deepEqual(only(r, 'W_NO_ENTRANCE')[0].ids, ['left']);
  assert.ok(r.skipped.some(s => s.reason === 'no-entrance'), 'sin entrada no se juzga lo que se alcanza');
  for (const kind of ['sliding-door', 'opening']) assert.deepEqual(run({ openings: [O('x', 'w', kind, 2000, 1200), TO_TOP, TO_BOTTOM] }).findings, [], kind);
});

test('W_ROOM_DISCONNECTED: estancia sin ningún paso; una terraza o una estancia anexa sin paso no avisan', () => {
  const r = run({ openings: [ENTRY, TO_BOTTOM] });
  assert.deepEqual(codes(r), ['W_ROOM_DISCONNECTED']);
  assert.deepEqual(only(r, 'W_ROOM_DISCONNECTED')[0].ids, ['top']);
  assert.deepEqual(run({ openings: [ENTRY, TO_BOTTOM], rooms: [LEFT(), TOP('terrace'), BOTTOM()] }).findings, []);
  assert.deepEqual(run({ openings: [ENTRY, TO_BOTTOM], rooms: [LEFT(), { ...TOP('office'), countsTowardArea: false }, BOTTOM()] }).findings, []);
});

test('W_ROOM_UNREACHABLE: estancias unidas entre sí pero no con la entrada; una a una, no por grupo', () => {
  const r = run({ openings: [ENTRY, TOP_BOTTOM], rooms: [LEFT(), TOP('office'), BOTTOM('kitchen')] });
  assert.deepEqual(codes(r), ['W_ROOM_UNREACHABLE', 'W_ROOM_UNREACHABLE']);
  assert.deepEqual(only(r, 'W_ROOM_UNREACHABLE').map(f => f.ids[0]).sort(), ['bottom', 'top']);
  assert.deepEqual(run({ openings: [ENTRY, TO_TOP, TOP_BOTTOM], rooms: [LEFT(), TOP('office'), BOTTOM('kitchen')] }).findings, []);
});

test('W_BATH_VIA_BEDROOM: el único baño se alcanza por el dormitorio; con otro baño accesible, no avisa', () => {
  const r = run({ openings: [ENTRY, TO_TOP, TOP_BOTTOM] });
  assert.deepEqual(codes(r), ['W_BATH_VIA_BEDROOM']);
  assert.deepEqual(only(r, 'W_BATH_VIA_BEDROOM')[0].ids, ['bottom', 'top']);
  // Un aseo junto al salón (franja de 1200 mm al sur, con su puerta) quita el aviso: las visitas tienen uno.
  const walls = [...WALLS, W('wc-wall', [0, 4800], [4000, 4800], 100, 'partition')];
  const rooms = [Room('left', 'living', 100, 100, 3950, 4750), TOP(), BOTTOM(), Room('wc', 'toilet', 100, 4850, 3950, 5900)];
  const ok = Circ.check({ walls, openings: [O('entry', 'w', 'door', 2000, 900, { isEntrance: true }), TO_TOP, TOP_BOTTOM, O('d-wc', 'wc-wall', 'door', 1000, 800)], rooms, objects: [] });
  assert.deepEqual(only(ok, 'W_BATH_VIA_BEDROOM'), []);
});

test('W_ROOM_VIA_PRIVATE: un despacho detrás de un dormitorio, un aviso por dormitorio; trastero y baño fuera de la regla', () => {
  const r = run({ openings: [ENTRY, TO_TOP, TOP_BOTTOM], rooms: [LEFT(), TOP(), BOTTOM('office')] });
  assert.deepEqual(codes(r), ['W_ROOM_VIA_PRIVATE']);
  const f = only(r, 'W_ROOM_VIA_PRIVATE')[0];
  assert.deepEqual([f.ids, f.measured, f.params.private], [['top', 'bottom'], 1, 'bedroom']);
  assert.deepEqual(run({ openings: [ENTRY, TO_TOP, TOP_BOTTOM], rooms: [LEFT(), TOP(), BOTTOM('storage')] }).findings, []);
  // Con su propia puerta al salón, el despacho ya no depende del dormitorio.
  assert.deepEqual(run({ openings: [ENTRY, TO_TOP, TO_BOTTOM, TOP_BOTTOM], rooms: [LEFT(), TOP(), BOTTOM('office')] }).findings, []);
  // Una estancia sin uso declarado ni deducible se omite como «sin uso», no se juzga.
  const blind = run({ openings: [ENTRY, TO_TOP, TOP_BOTTOM], rooms: [LEFT(), TOP(), { ...BOTTOM('unspecified'), name: 'Zona B' }] });
  assert.deepEqual(blind.findings, []);
  assert.ok(blind.skipped.some(s => s.id === 'bottom' && s.reason === 'no-uses'));
});

test('W_ENTRANCE_INTO_PRIVATE: la única entrada da al dormitorio; si da al salón, no', () => {
  const into = O('entry-e', 'e', 'door', 1000, 900);
  const r = run({ openings: [into, TO_TOP, TO_BOTTOM] });
  assert.deepEqual(codes(r), ['W_ENTRANCE_INTO_PRIVATE']);
  assert.deepEqual(only(r, 'W_ENTRANCE_INTO_PRIVATE')[0].ids, ['entry-e', 'top']);
  assert.deepEqual(run({ openings: [into, ENTRY, TO_TOP, TO_BOTTOM] }).findings, []);
});

test('W_CORRIDOR_DRAWN_INSIDE: recibidor dibujado dentro y las puertas exteriores solo dan al balcón', () => {
  // Recibidor de 1200 × 1200 dentro del salón, cerrado por tabiques, con una puerta batiente al salón; el balcón es la
  // mitad derecha y su corredera al este es la única salida.
  const hall = [W('hn', [1000, 1000], [2200, 1000], 100, 'partition'), W('he', [2200, 1000], [2200, 2200], 100, 'partition'),
    W('hs', [2200, 2200], [1000, 2200], 100, 'partition'), W('hw', [1000, 2200], [1000, 1000], 100, 'partition')];
  const walls = [...SHELL, W('mid', [4000, 0], [4000, 6000], 100, 'partition'), ...hall];
  const rooms = [LEFT(), Room('hall', 'hallway', 1050, 1050, 2150, 2150), Room('bal', 'balcony', 4050, 100, 7900, 5900)];
  const openings = [O('d-hall', 'hs', 'door', 200, 800), O('to-bal', 'mid', 'sliding-door', 2000, 1600), O('bal-out', 'e', 'sliding-door', 2000, 1600)];
  const r = Circ.check({ walls, openings, rooms, objects: [] });
  assert.deepEqual(codes(r), ['W_CORRIDOR_DRAWN_INSIDE']);
  assert.deepEqual(only(r, 'W_CORRIDOR_DRAWN_INSIDE')[0].ids, ['hall', 'left']);
  assert.deepEqual(Circ.check({ walls, openings: [...openings, ENTRY], rooms, objects: [] }).findings, []);
});

test('W_PATH_TOO_NARROW: entrada de 700 mm (640 libres) y un armario que tapa media puerta; agrupado por lo que limita', () => {
  const r = run({ openings: [{ ...ENTRY, widthMm: 700 }, TO_TOP, TO_BOTTOM] });
  assert.deepEqual(codes(r), ['W_PATH_TOO_NARROW']);
  const f = only(r, 'W_PATH_TOO_NARROW')[0];
  assert.deepEqual([f.ids[0], f.ids.slice(1).sort(), f.measured, f.params.limiter], ['entry', ['bottom', 'left', 'top'], 640, 'opening']);
  assert.equal(f.reference.value, 700);
  // Armario en el salón pegado al tabique que deja libres 300 mm de la puerta del dormitorio (y 1000..1800).
  const pinch = run({ objects: [Obj('ward', 'wardrobe', 3350, 600, 3950, 1500)] });
  const g = only(pinch, 'W_PATH_TOO_NARROW');
  assert.equal(g.length, 1);
  assert.deepEqual([g[0].ids, g[0].params.limiter], [['ward', 'top'], 'object']);
  assert.ok(g[0].measured >= 200 && g[0].measured <= 400, String(g[0].measured));
  // Una alfombra no estrecha: se pisa.
  assert.deepEqual(only(run({ objects: [Obj('rug', 'rug', 3350, 600, 3950, 1500)] }), 'W_PATH_TOO_NARROW'), []);
});

test('W_CIRCUITOUS_PATH: despacho junto a la entrada al que se llega rodeando un tabique; con una puerta directa, no', () => {
  const shell = [W('n', [0, 0], [6000, 0]), W('e', [6000, 0], [6000, 6000]), W('s', [6000, 6000], [0, 6000]), W('w', [0, 6000], [0, 0])];
  const walls = [...shell, W('v', [4000, 0], [4000, 4800], 100, 'partition')];
  const rooms = [Room('left', 'living', 100, 100, 3950, 5900), Room('study', 'office', 4050, 100, 5900, 1500), Room('pass', 'hallway', 4050, 1500, 5900, 5900)];
  const entry = O('entry', 'n', 'door', 3000, 900, { isEntrance: true });
  const r = Circ.check({ walls, openings: [entry], rooms, objects: [] });
  assert.deepEqual(codes(r), ['W_CIRCUITOUS_PATH']);
  const f = only(r, 'W_CIRCUITOUS_PATH')[0];
  assert.deepEqual(f.ids, ['study']);
  assert.ok(f.measured > 3 && f.params.walkMm > f.params.straightMm * 3, JSON.stringify(f.params));
  assert.equal(f.reference.value, 3);
  assert.deepEqual(Circ.check({ walls, openings: [entry, O('direct', 'v', 'door', 300, 900)], rooms, objects: [] }).findings, []);
});

test('W_ROOM_NO_CLEAR_PATH: un armario delante de la puerta del dormitorio; en otro sitio, no; solo con muebles', () => {
  const r = run({ objects: [Obj('ward', 'wardrobe', 4050, 800, 4650, 2000)] });
  const f = only(r, 'W_ROOM_NO_CLEAR_PATH');
  assert.equal(f.length, 1);
  assert.deepEqual(f[0].ids, ['top']);
  assert.ok(f[0].measured < 0.1, String(f[0].measured));
  assert.ok(f[0].params.freeM2 > 9);
  assert.deepEqual(only(run({ objects: [Obj('ward', 'wardrobe', 7300, 800, 7900, 2000)] }), 'W_ROOM_NO_CLEAR_PATH'), []);
});

// Edificio: planta baja = la casa; planta alta = estancia sobre el salón, con la escalera que sube desde el salón.
const UPPER = { walls: [W('un', [0, 0], [4000, 0]), W('ue', [4000, 0], [4000, 6000]), W('us', [4000, 6000], [0, 6000]), W('uw', [0, 6000], [0, 0])],
  openings: [], rooms: [Room('up', 'bedroom', 100, 100, 3900, 5900)], objects: [] };
const STAIR = { id: 'st', kind: 'straight', fromLevelId: 'b', toLevelId: 'p', startMm: P(2000, 5000), rotationDeg: 270, widthMm: 900, runLengthMm: 3000, risers: 17 };
const building = (ground, upper, stairs = [STAIR]) => ({ levels: [
  { id: 'b', name: 'Baja', order: 0, elevationMm: 0, offsetMm: P(0, 0), project: ground },
  { id: 'p', name: 'Alta', order: 1, elevationMm: 2900, offsetMm: P(0, 0), project: upper }], stairs });

test('Edificio: se llega a la planta alta por la escalera; sin entrada abajo, ninguna planta tiene entrada', () => {
  const ok = Circ.checkBuilding(building(HOUSE, UPPER));
  assert.deepEqual([...ok.keys()], ['b', 'p']);
  assert.deepEqual(ok.get('b').findings, []);
  assert.deepEqual(ok.get('p').findings, []);
  const shut = Circ.checkBuilding(building({ ...HOUSE, openings: [TO_TOP, TO_BOTTOM] }, UPPER));
  assert.deepEqual(codes(shut.get('b')), ['W_NO_ENTRANCE']);
  assert.deepEqual(codes(shut.get('p')), ['W_NO_ENTRANCE']);
  assert.deepEqual(only(shut.get('p'), 'W_NO_ENTRANCE')[0].ids, ['p']);
  // Sin escalera, la planta alta sin puertas al exterior no tiene entrada.
  assert.deepEqual(codes(Circ.checkBuilding(building(HOUSE, UPPER, [])).get('p')), ['W_NO_ENTRANCE', 'W_ROOM_DISCONNECTED']);
  // En ladera: sin escalera alcanzada, la planta alta se entra por su propia puerta.
  const hill = Circ.checkBuilding(building({ ...HOUSE, openings: [TO_TOP, TO_BOTTOM] }, { ...UPPER, openings: [O('up-in', 'uw', 'door', 1000, 900)] }));
  assert.deepEqual(hill.get('p').findings, []);
  // Escalera sin geometría (solo ancho, como en labs/plan-validator-poc): no se inventa su huella ni falla.
  const partial = Circ.checkBuilding(building(HOUSE, UPPER, [{ id: 'st', fromLevelId: 'b', toLevelId: 'p', widthMm: 899 }]));
  assert.deepEqual(codes(partial.get('p')), ['W_NO_ENTRANCE', 'W_ROOM_DISCONNECTED']);
  assert.doesNotThrow(() => Circ.checkBuilding({ levels: [{ id: 'g', project: HOUSE }] }));
});

test('W_EXTERIOR_DOOR_ONTO_ROOF: puerta de la planta alta que sale sobre el dormitorio de abajo; al oeste, sobre el vacío, no', () => {
  const roof = Circ.checkBuilding(building(HOUSE, { ...UPPER, openings: [O('roof', 'ue', 'door', 1000, 900)] }));
  assert.deepEqual(codes(roof.get('p')), ['W_EXTERIOR_DOOR_ONTO_ROOF']);
  assert.deepEqual(only(roof.get('p'), 'W_EXTERIOR_DOOR_ONTO_ROOF')[0].ids, ['roof']);
  assert.deepEqual(Circ.checkBuilding(building(HOUSE, { ...UPPER, openings: [O('juliet', 'uw', 'door', 1000, 900)] })).get('p').findings, []);
});

test('AL-05: muros curvos y rejilla fuera de presupuesto dejan sin medir anchos y rodeos, y lo declaran', () => {
  const curved = run({ walls: [...SHELL.slice(0, 3), { ...SHELL[3], curve: { type: 'arc', sagittaMm: 400 } }, ...WALLS.slice(4)],
    openings: [O('in', 'n', 'door', 1000, 900), TO_TOP, TO_BOTTOM] });
  assert.deepEqual(curved.findings, []);
  assert.ok(curved.skipped.some(s => s.reason === 'curved-wall'));
  const big = Circ.check({ walls: [W('n', [0, 0], [40000, 0]), W('e', [40000, 0], [40000, 40000]), W('s', [40000, 40000], [0, 40000]), W('w', [0, 40000], [0, 0])],
    openings: [O('in', 'n', 'door', 1000, 700)], rooms: [Room('hall', 'living', 100, 100, 39900, 39900)], objects: [] });
  assert.ok(big.skipped.some(s => s.reason === 'budget'));
  assert.deepEqual(only(big, 'W_PATH_TOO_NARROW'), [], 'sin rejilla no se mide el ancho');
});

test('AL-05: mensajes en tres idiomas, sin ids internos ni chino en ES/EN; origen y atribución del donante', () => {
  const all = [
    ...run({ openings: [TO_TOP, TO_BOTTOM] }).findings,
    ...run({ openings: [ENTRY, TO_BOTTOM] }).findings,
    ...run({ openings: [ENTRY, TOP_BOTTOM], rooms: [LEFT(), TOP('office'), BOTTOM('kitchen')] }).findings,
    ...run({ openings: [ENTRY, TO_TOP, TOP_BOTTOM] }).findings,
    ...run({ openings: [ENTRY, TO_TOP, TOP_BOTTOM], rooms: [LEFT(), TOP(), BOTTOM('office')] }).findings,
    ...run({ openings: [O('entry-e', 'e', 'door', 1000, 900), TO_TOP, TO_BOTTOM] }).findings,
    ...run({ openings: [{ ...ENTRY, widthMm: 700 }, TO_TOP, TO_BOTTOM] }).findings,
    ...run({ objects: [Obj('ward', 'wardrobe', 4050, 800, 4650, 2000)] }).findings,
    ...Circ.checkBuilding(building(HOUSE, { ...UPPER, openings: [O('xdoor', 'ue', 'door', 1000, 900)] })).get('p').findings
  ];
  assert.ok(new Set(all.map(f => f.code)).size >= 9);
  for (const f of all) {
    assert.equal(f.family, 'circulation');
    assert.deepEqual([f.origin.donor, f.origin.license, f.origin.commit], ['ArchLang', 'MIT', '9cf98d7a9e67a88f0b4782599f721c44981533e3']);
    assert.equal(f.origin.file, Rules.CATALOG[f.code].file);
    for (const lang of ['es', 'en']) {
      assert.doesNotMatch(f.message[lang], CJK, `${f.code} ${lang}`);
      assert.doesNotMatch(f.message[lang], /\b(?:left|right|top|bottom|entry|ward|xdoor|rom_|wal_|opn_|obj_)\b/, `${f.code} ${lang} sin ids`);
      assert.doesNotMatch(f.message[lang], /\[object Object\]|undefined|NaN/, `${f.code} ${lang}`);
    }
    assert.ok(f.message.zh.trim());
  }
});

test('AL-05: inspectPlan añade la familia «circulation»; Villa Linde con sus avisos reales de la planta alta', () => {
  const r = inspectPlan({ ...HOUSE, openings: [TO_TOP, TO_BOTTOM], defaults: {} });
  assert.deepEqual(r.rules.filter(x => x.family === 'circulation').map(x => x.code), ['W_NO_ENTRANCE']);
  assert.ok(r.rulesSkipped.some(s => s.family === 'circulation' && s.reason === 'no-entrance'));
  const linde = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/delivery/examples/villa-linde.json'), 'utf8'));
  const got = inspectPlan(linde).rules.filter(x => x.family === 'circulation');
  // Planta baja: entradas y recorridos sin aviso. Planta alta: la galería está declarada dormitorio (el mismo dato que
  // ya señala AL-04), así que los baños P1 y P2 y diez estancias se alcanzan «por un dormitorio»; el baño P3 cuelga del
  // dormitorio principal; un lavabo, un armario y una ducha estrechan por debajo de 700 mm la entrada a tres estancias.
  assert.deepEqual(got.filter(x => x.levelId === 'lvl_linde-aprobada-b'), []);
  const up = got.map(x => x.code + ':' + x.ids.join('+'));
  assert.deepEqual(up.filter(x => x.startsWith('W_BATH')).sort(), ['W_BATH_VIA_BEDROOM:rom_linde-p-12+rom_linde-p-16', 'W_BATH_VIA_BEDROOM:rom_linde-p-15+rom_linde-p-13', 'W_BATH_VIA_BEDROOM:rom_linde-p-7+rom_linde-p-16']);
  const via = got.filter(x => x.code === 'W_ROOM_VIA_PRIVATE');
  assert.deepEqual([via.length, via[0].ids[0], via[0].measured], [1, 'rom_linde-p-16', 10]);
  const narrow = got.filter(x => x.code === 'W_PATH_TOO_NARROW').map(x => [x.ids[0], x.ids[1], x.params.limiter]).sort();
  assert.deepEqual(narrow, [['obj_linde-p-1', 'rom_linde-p-14', 'object'], ['obj_linde-p-2', 'rom_linde-p-15', 'object'], ['obj_linde-p-7', 'rom_linde-p-7', 'object']]);
  assert.equal(got.length, 7);
});

test('AL-05: ejemplos del contrato e importaciones DXF, PDF vectorial e IFC con sus avisos reales', () => {
  const list = r => r.findings.map(f => f.code + ':' + f.ids.join('+') + (Number.isFinite(f.measured) ? ':' + f.measured : '')).sort();
  const dir = path.join(__dirname, '../docs/contracts/examples');
  const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  // La puerta del baño del ejemplo mide 700 mm: 640 libres, por debajo del paso de 700 (la regla de puertas la admite).
  for (const file of ['floorplan-project-v1.example.json', 'floorplan-project-v1.f3.example.json', 'floorplan-project-v1.surfaces.example.json']) {
    assert.deepEqual(list(Circ.check(read(file))), ['W_PATH_TOO_NARROW:opn_bath-door+rom_bath:640'], file);
  }
  assert.deepEqual(list(Circ.check(read('floorplan-project-v1.f1b.example.json'))), []);
  const b = Circ.checkBuilding(read('floorplan-building-v1.example.json'));
  for (const [id, r] of b) assert.deepEqual(r.findings.map(f => f.code), ['W_NO_ENTRANCE'], id);
  const fx = name => fs.readFileSync(path.join(__dirname, 'fixtures/intake', name));
  const json = name => JSON.parse(fx(name).toString('utf8'));
  const dxf = Intake.dxfToProject(new DxfParser().parseSync(fx('vivienda-mm.dxf').toString('utf8')), { name: 'DXF' }).project;
  // El DXF de vivienda no trae puertas: ninguna entrada y dos estancias aisladas, aviso real.
  assert.deepEqual(list(Circ.check(dxf)).map(x => x.split(':')[0]), ['W_NO_ENTRANCE', 'W_ROOM_DISCONNECTED', 'W_ROOM_DISCONNECTED']);
  const clean = {
    'vivienda-dos-estancias.dxf': Intake.dxfToProject(new DxfParser().parseSync(fx('vivienda-dos-estancias.dxf').toString('utf8')), { name: 'DXF' }).project,
    'plano-vectorial (PDF)': Intake.pdfToProject(json('plano-vectorial-extract.json').vec, { name: 'PDF', scale: 50, labels: json('plano-vectorial-extract.json').labels }).project,
    'vivienda (IFC)': Intake.ifcToProject(json('vivienda-ifc-extract.json'), { name: 'IFC' }).project
  };
  for (const [name, p] of Object.entries(clean)) assert.deepEqual(list(Circ.check(p)), [], name);
});
