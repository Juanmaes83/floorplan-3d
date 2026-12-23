'use strict';
// PSC-03 · Estancias desde los muros: núcleo. Se prueba con el proyecto real de ejemplo y con redes de muros mínimas.
const { test } = require('node:test'), assert = require('node:assert/strict');
const C = require('../js/project-core.js'), R = require('../js/room-from-walls-core.js');
const P = (...v) => v.reduce((o, n, i) => (i % 2 ? o[o.length - 1].y = n : o.push({ x: n }), o), []);
const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);
function plan(list) {
  const p = C.clone(C.initial()); Object.assign(p, { rooms: [], openings: [], objects: [], measurements: [] }); delete p.extensions;
  p.walls = list.map(([id, a, b, c, d, t = 100, structure = 'partition', status = 'existing']) => ({ id: 'wal_muro-' + id, start: { x: a, y: b }, end: { x: c, y: d }, thicknessMm: t, heightMm: 2700, structure, status, source: { method: 'manual', review: 'confirmed' } }));
  return p;
}
const BOX = [['a', 0, 0, 4000, 0], ['b', 4000, 0, 4000, 3000], ['c', 4000, 3000, 0, 3000], ['d', 0, 3000, 0, 0]];
const all = (p, r, ch) => R.apply(p, r, r.changes.map(c => c.id), ch).project;
const room = (p, id, name, polygon, extra = {}) => ({ id, name, polygon, floorMaterialId: p.materials.find(m => m.category === 'floor').id, source: { method: 'manual', review: 'confirmed' }, countsTowardArea: true, ...extra });

test('PSC-03 · plano real (muros que se tocan por la cara): reconoce los espacios a caras interiores y no inventa huecos', () => {
  const p = C.initial(), before = JSON.stringify(p), r = R.detect(p), st = Object.fromEntries(r.rooms.map(x => [x.roomId, x.status]));
  for (const id of ['rom_master', 'rom_mbath', 'rom_kid', 'rom_gbath', 'rom_child', 'rom_balcony']) assert.equal(st[id], 'matched', id);
  assert.deepEqual(r.open, []); assert.deepEqual(r.gaps, []);
  // Salón, comedor, cocina y pasillo son un espacio abierto repartido a propósito: se informa, nunca viene marcado.
  const m = r.changes.find(c => c.kind === 'merge'); assert.equal(m.cause, 'open'); assert.equal(m.preselected, false); near(m.after.areaM2, m.before.areaM2);
  assert.ok(r.changes.every(c => !c.preselected), 'en un plano sin tocar nada viene marcado');
  for (const s of r.spaces) for (const v of s.polygon) assert.ok(Number.isInteger(v.x) && Number.isInteger(v.y));
  assert.equal(JSON.stringify(p), before);
});

test('PSC-03 · muros sin estancias: se proponen todas; aplicar y volver a buscar no propone nada', () => {
  const p = C.initial(); p.rooms = [];
  const r = R.detect(p, { familyName: f => ({ bedroom: 'Dormitorio', bathroom: 'Baño' })[f] || 'Estancia' });
  assert.ok(r.changes.length >= 9 && r.changes.every(c => c.kind === 'create'));
  assert.equal(new Set(r.changes.map(c => c.room.name)).size, r.changes.length, 'nombres sin repetir');
  assert.ok(r.changes.some(c => /^Dormitorio/.test(c.room.name) && c.room.fromContents), 'uso por lo que contiene');
  const q = all(p, r); C.validate(q, { strict: true }); assert.equal(R.detect(q).changes.length, 0);
  assert.ok(q.rooms.every(x => x.source.review === 'unreviewed'));
});

test('PSC-03 · partir con un tabique nuevo y volver a unir al retirarlo', () => {
  const p = C.initial(), o = C.clone(p);
  // Tabique nuevo en el dormitorio principal (3670 × 3370 interiores).
  p.walls.push({ id: 'wal_nuevo', start: { x: 8000, y: 0 }, end: { x: 8000, y: 3370 }, thicknessMm: 100, heightMm: 2700, structure: 'partition', status: 'new', source: { method: 'manual', review: 'confirmed' } });
  const bed = p.objects.find(x => x.position.x > 8100 && x.position.x < 10270 && x.position.y < 3370), side = p.objects.find(x => x.position.x > 6600 && x.position.x < 7900 && x.position.y > 0 && x.position.y < 3370);
  if (side) side.roomId = 'rom_master'; if (bed) bed.roomId = 'rom_master';
  const r = R.detect(p), c = r.changes.find(x => x.kind === 'split');
  assert.equal(c.roomId, 'rom_master'); assert.equal(c.preselected, true); near(c.after.areaM2, 2.22 * 3.37); near(c.born[0].areaM2, 1.35 * 3.37);
  const a = R.apply(p, r, [c.id]).project, keep = a.rooms.find(x => x.id === 'rom_master'), kid = a.rooms.find(x => x.id === c.born[0].id);
  assert.equal(keep.name, o.rooms.find(x => x.id === 'rom_master').name, 'ningún nombre cambia'); assert.equal(kid.floorMaterialId, keep.floorMaterialId);
  if (side) assert.equal(a.objects.find(x => x.id === side.id).roomId, kid.id); if (bed) assert.equal(a.objects.find(x => x.id === bed.id).roomId, 'rom_master');
  assert.equal(a.rooms.length, o.rooms.length + 1);
  a.walls.find(w => w.id === 'wal_nuevo').status = 'demolished';
  const back = R.detect(a), m = back.changes.find(x => x.kind === 'merge' && x.removed.concat(x.roomId).includes('rom_master'));
  assert.equal(m.cause, 'removed-wall'); assert.equal(m.preselected, true); assert.equal(m.roomId, 'rom_master');
  const z = R.apply(a, back, [m.id]).project; assert.equal(z.rooms.length, o.rooms.length); near(Math.abs(m.after.areaM2), 3.67 * 3.37);
  assert.ok(!z.objects.some(x => x.roomId === kid.id), 'ningún mueble queda ligado a una estancia que ya no existe');
});

test('PSC-03 · uniones: a eje, a cara, casi tocando, muro suelto, hueco de 250 mm y suelos distintos', () => {
  assert.deepEqual(R.detect(plan(BOX)).changes.map(c => c.polygon), [P(50, 50, 3950, 50, 3950, 2950, 50, 2950)]);
  assert.deepEqual(R.detect(plan([['a', -50, 0, 4050, 0], ['b', 4000, 50, 4000, 2950], ['c', 4050, 3000, -50, 3000], ['d', 0, 2950, 0, 50]])).changes[0].polygon, P(50, 50, 3950, 50, 3950, 2950, 50, 2950));
  assert.equal(R.detect(plan([...BOX.slice(0, 3), ['d', 0, 3000, 0, 65]])).spaces.length, 1, 'a 15 mm se toca');
  const far = R.detect(plan([...BOX.slice(0, 3), ['d', 0, 3000, 0, 300]])); assert.equal(far.spaces.length, 0); assert.deepEqual(far.gaps.map(g => g.gapMm), [250]);
  const loose = R.detect(plan([...BOX, ['e', 2000, 0, 2000, 1200]])); assert.deepEqual(loose.loose, ['wal_muro-e']); assert.deepEqual(loose.changes[0].polygon, P(50, 50, 3950, 50, 3950, 2950, 50, 2950));
  const almost = plan([...BOX, ['e', 2000, 0, 2000, 2700]]); almost.rooms = [room(almost, 'rom_uno', 'A', P(50, 50, 1950, 50, 1950, 2950, 50, 2950)), room(almost, 'rom_dos', 'B', P(2050, 50, 3950, 50, 3950, 2950, 2050, 2950))];
  const g = R.detect(almost).changes[0]; assert.equal(g.kind, 'merge'); assert.equal(g.cause, 'gap'); assert.equal(g.preselected, false); assert.equal(g.suspect[0].gapMm, 250);
  const floors = almost.materials.filter(m => m.category === 'floor').map(m => m.id);
  if (floors[1]) { almost.rooms[1].floorMaterialId = floors[1]; const r = R.detect(almost); assert.throws(() => all(almost, r), e => e.code === 'floor'); assert.equal(all(almost, r, { [r.changes[0].id]: floors[1] }).rooms[0].floorMaterialId, floors[1]); }
});

test('PSC-03 · geometría: oblicuos, L, grosores distintos, recinto dentro de otro, patinillo, muro curvo', () => {
  const tri = R.detect(plan([['a', 0, 0, 4000, 0], ['b', 4000, 0, 0, 3000], ['c', 0, 3000, 0, 0]])); assert.equal(tri.changes.length, 1); near(tri.changes[0].after.areaM2, 5.41, 0.06);
  const l = R.detect(plan([['a', 0, 0, 6000, 0, 200], ['b', 6000, 0, 6000, 3000, 200], ['c', 6000, 3000, 3000, 3000, 200], ['d', 3000, 3000, 3000, 6000, 200], ['e', 3000, 6000, 0, 6000, 200], ['f', 0, 6000, 0, 0, 200]]));
  assert.deepEqual(l.changes[0].polygon, P(100, 100, 5900, 100, 5900, 2900, 2900, 2900, 2900, 5900, 100, 5900));
  const step = R.detect(plan([['a1', 0, 0, 2000, 0, 300], ['a2', 2000, 0, 4000, 0, 100], ...BOX.slice(1)])); near(step.changes[0].after.areaM2, 3.9 * 2.9 - 1.95 * 0.1);
  const island = R.detect(plan([...BOX, ['p', 1000, 1000, 2500, 1000], ['q', 2500, 1000, 2500, 2000], ['r', 2500, 2000, 1000, 2000], ['s', 1000, 2000, 1000, 1000]]));
  assert.equal(island.islands, 1); assert.deepEqual(island.changes.map(c => c.after.areaM2.toFixed(2)), ['1.26'], 'sólo el recinto interior: el contrato no admite estancias con agujero');
  assert.equal(R.detect(plan([...BOX, ['e', 3400, 0, 3400, 600], ['f', 3400, 600, 4000, 600]])).changes.length, 1, 'el patinillo no se propone');
  const cur = plan(BOX); cur.walls[1].curve = { control: { x: 4300, y: 1500 } }; assert.deepEqual(R.detect(cur).skipped.curved, ['wal_muro-b']); assert.equal(R.detect(cur).changes.length, 0);
  assert.deepEqual(R.detect(plan([])).changes, []);
});

test('PSC-03 · guardas: propuesta caducada, cambio desconocido, nada aceptado, y rendimiento', () => {
  const p = C.initial(); p.rooms = []; const r = R.detect(p);
  assert.deepEqual(R.apply(p, r, []).project, p); assert.throws(() => R.apply(p, r, ['cam-99']), e => e.code === 'unknown');
  const q = C.clone(p); q.walls[0].end.x += 10; assert.throws(() => R.apply(q, r, []), e => e.code === 'stale');
  const grid = []; for (let i = 0; i <= 12; i++) grid.push(['h' + i, 0, i * 3000, 36000, i * 3000], ['v' + i, i * 3000, 0, i * 3000, 36000]);
  const t = Date.now(), big = R.detect(plan(grid)); assert.equal(big.changes.length, 144); assert.ok(Date.now() - t < 4000, String(Date.now() - t));
});
