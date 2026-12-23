'use strict';
// Unión de las dos integraciones de PSC-05 y PSC-36: un solo cálculo de marcas y de accesos, y ninguna marca ya fijada se pierde.
const {test} = require('node:test'), assert = require('node:assert/strict');
const C = require('../js/project-core.js'), B = require('../js/building-core.js'), K = require('../js/carpentry-levels-core.js'), One = require('../js/carpentry-schedule-core.js'), M = require('../js/carpentry-marks-core.js');
const Verify = require('../js/project-verify-core.js'), Circulation = require('../js/plan-rules-circulation.js'), F = require('./fixtures/tanda1/index.cjs');
const one = p => [{id: '', project: p}], shown = r => Object.fromEntries(r.rows.map(x => [x.openingId, x.mark])), AT = '2026-12-23T00:00:00.000Z';
const fix = (p, mode) => { const r = K.build(one(p), {mode}), q = C.setOpeningMarks(p, r.field('')); q.extensions = {...q.extensions, [K.FIELD]: r.store(AT)}; C.validate(q, {strict: true}); return q; };
const extra = p => { const q = C.clone(p); q.openings.push({id: 'opn_nueva', wallId: 'wal_ref-w2', kind: 'window', offsetMm: 200, widthMm: 600, heightMm: 600, sillHeightMm: 1500}); return q; };

test('los dos cuadros dan las mismas marcas, por tipo y por unidad', () => {
  for (const p of [C.initial(), F.base(), F.insertion()]) for (const [mode, their] of [['type', 'type'], ['unit', 'instance']])
    assert.deepEqual(shown(K.build(one(p), {mode})), One.buildSchedule(p, {geometry: C.geometry(p), mode: their}).marks.openings);
});
test('al fijar, el hueco lleva la marca del cuadro y no queda nada pendiente, en las dos series', () => {
  for (const mode of ['type', 'unit']) {
    const q = fix(C.initial(), mode), r = K.build(one(q)); assert.equal(q.schemaVersion, '1.13.0');
    assert.equal(r.mode, mode, 'se abre en la serie fijada'); assert.deepEqual(r.field(''), {}); assert.deepEqual(r.pending, []);
    assert.deepEqual(M.readField(q).openings, shown(r)); assert.ok(!r.issues.some(i => /mark/.test(i.code)));
    const next = K.build(one(extra(q))); for (const [id, m] of Object.entries(shown(r))) assert.equal(shown(next)[id], m, 'insertar un hueco no renumera');
    assert.equal(next.pending.length, 1); assert.deepEqual(Object.keys(next.field('')), ['opn_nueva']);
  }
});
test('marcas fijadas con la versión anterior (solo extensión, entrada como «e»): se conservan y pasan al hueco', () => {
  const p = C.initial(), base = K.build(one(p)), moved = base.types.map(t => [t.key.replace(/\|acceso$/, '|e'), t.mark.replace(/\d+$/, n => String(Number(n) + 40))]);
  assert.ok(moved.some(([k]) => k.endsWith('|e')), 'el ejemplo tiene puerta de entrada');
  p.extensions = {...p.extensions, [K.FIELD]: {v: 1, at: AT, types: moved, units: []}};
  const r = K.build(one(p)); assert.deepEqual(r.types.map(t => t.mark), moved.map(([, m]) => m)); assert.deepEqual(r.pending, []);
  assert.equal(Object.keys(r.field('')).length, p.openings.length, 'falta llevarlas a los huecos'); assert.deepEqual(shown(K.build(one(fix(p, 'type')))), shown(r));
});
test('marcas guardadas con la otra versión (hueco y mapa, sin extensión): se conservan', () => {
  for (const [mode, their] of [['type', 'type'], ['unit', 'instance']]) {
    const p = C.initial(), s = One.buildSchedule(p, {geometry: C.geometry(p), mode: their}), both = M.saveBoth(p, s, {updatedAt: AT});
    for (const maps of [{}, {[p.id]: both.map}]) {
      const r = K.build(one(both.project), {maps}); assert.equal(r.mode, mode); assert.deepEqual(shown(r), s.marks.openings);
      const next = K.build(one(extra(both.project)), {maps}); for (const [id, m] of Object.entries(s.marks.openings)) assert.equal(shown(next)[id], m);
    }
    // Solo el mapa (se deshizo el campo): propone la misma numeración, sin darla por fijada.
    const only = K.build(one(extra(p)), {mode, maps: {[p.id]: both.map}}); for (const [id, m] of Object.entries(s.marks.openings)) assert.equal(shown(only)[id], m); assert.equal(only.fixedAt, null);
  }
});
test('si el hueco y el registro discrepan manda el hueco y se dice; cambiar de medida un hueco no renumera a los demás', () => {
  const q = fix(C.initial(), 'unit'), a = q.openings[0]; a.mark = 'V77'; const r = K.build(one(q)); assert.equal(shown(r)[a.id], 'V77'); assert.ok(r.issues.some(i => i.code === 'mark-conflict'));
  const t = fix(C.initial(), 'type'), before = shown(K.build(one(t))), type = K.build(one(t)).types.find(x => x.count > 1), id = type.openingIds[0];
  t.openings.find(o => o.id === id).widthMm -= 50; const after = shown(K.build(one(t)));
  for (const [k, m] of Object.entries(before)) if (k !== id) assert.equal(after[k], m, k); assert.notEqual(after[id], before[id]);
});
test('edificio: serie única, y al fijar en una planta la otra solo tiene pendiente llevarlas a su lámina', () => {
  const b = B.addLevel(B.create(C.initial(), {name: 'Edificio'}), C.initial()), list = b.levels.map(l => ({id: l.id, project: l.project}));
  for (const mode of ['type', 'unit']) {
    const r = K.build(list, {mode}), first = list[0], q = C.setOpeningMarks(first.project, r.field(first.id)); q.extensions = {...q.extensions, [K.FIELD]: r.store(AT)};
    assert.doesNotThrow(() => B.validate(B.setProject(b, first.id, q)));
    const n = K.build([{...first, project: q}, list[1]]); assert.deepEqual(n.rows.map(x => x.mark), r.rows.map(x => x.mark)); assert.deepEqual(n.pending, []);
    assert.deepEqual(n.field(first.id), {}); assert.equal(Object.keys(n.field(list[1].id)).length, list[1].project.openings.length);
  }
});
test('el mapa del expediente que se guarda al fijar es válido y propone las mismas marcas', () => {
  for (const mode of ['type', 'unit']) { const p = C.initial(), r = K.build(one(p), {mode}), map = M.checkMap(r.map('', AT)); assert.deepEqual(shown(K.build(one(p), {maps: {[p.id]: map}})), shown(r)); }
});
test('«Verificar proyecto» y «Comprobar el plano» no se contradicen en los accesos', () => {
  const cut = p => { p.openings = p.openings.filter(o => o.kind === 'window' || o.isEntrance); return p; }, shut = p => { p.openings = p.openings.filter(o => o.kind === 'window'); return p; };
  for (const make of [C.initial, F.base, F.insertion, F.asistente, F.corregida]) for (const change of [p => p, cut, shut]) {
    const p = change(make()), a = Circulation.check(p).findings, v = Verify.verify(p).findings, noWay = a.some(f => f.code === 'W_NO_ENTRANCE');
    assert.equal(v.some(f => f.code === 'no-entrance'), noWay);
    assert.deepEqual(v.filter(f => f.code === 'room-unreachable').map(f => f.elements[0]).sort(), noWay ? [] : a.filter(f => ['W_ROOM_UNREACHABLE', 'W_ROOM_DISCONNECTED'].includes(f.code)).map(f => f.ids[0]).sort());
  }
});
