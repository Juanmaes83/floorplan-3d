/* SCULPT PSC-36 · Guardado de marcas de las dos formas (campo `mark` y mapa del expediente).
 *   node --test labs/sculpt/psc-36/tests/marks-store.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Openings = require(path.join(ROOT, 'js/opening-edit.js'));
const Expediente = require(path.join(ROOT, 'js/expediente-core.js'));
const S = require('../src/carpentry-schedule-core.js');
const M = require('../src/carpentry-marks-store.js');
const F = require('../fixtures/build.cjs');

const run = (p, o = {}) => S.buildSchedule(p, Object.assign({geometry: Core.geometry(p)}, o));
const AT = '2026-12-22T12:00:00Z';
const renumbered = (before, after, key = 'openings') => Object.entries(before.marks[key]).filter(([k, m]) => after.marks[key][k] !== m).length;

test('campo: escribir, guardar como JSON, leer y reconstruir las mismas marcas', () => {
  for (const mode of ['instance', 'type']) {
    const p = F.base(), s = run(p, {mode});
    const saved = JSON.parse(JSON.stringify(M.writeField(p, s).project));
    assert.equal(saved.schemaVersion, M.FIELD_VERSION);
    assert.equal(saved.openings.find(o => o.id === 'opn_v-salon').mark, 'V01');
    if (mode === 'type') assert.equal(saved.openings.find(o => o.id === 'opn_v-cocina').mark, 'V01', 'en modo tipo el campo lleva la marca del tipo');
    assert.ok(!('mark' in saved.openings.find(o => o.id === 'opn_p-demolida')), 'el hueco fuera del cuadro no lleva marca');
    const prev = M.reconcile(saved, {geometry: Core.geometry(saved), mode});
    const again = run(saved, {mode, previousMarks: prev.previousMarks});
    assert.equal(renumbered(s, again, mode === 'type' ? 'types' : 'openings'), 0);
    assert.deepEqual(again.assignments, {});
  }
});

test('campo: al insertar una ventana no se renumera nada y la nueva toma el siguiente número', () => {
  const s = run(F.base(), {mode: 'instance'}), saved = M.writeField(F.base(), s).project;
  const q = F.insertion(); q.schemaVersion = saved.schemaVersion;
  for (const o of q.openings) { const old = saved.openings.find(x => x.id === o.id); if (old && old.mark) o.mark = old.mark; }
  const r = run(q, {mode: 'instance', previousMarks: M.reconcile(q, {geometry: Core.geometry(q), mode: 'instance'}).previousMarks});
  assert.equal(renumbered(s, r), 0);
  assert.deepEqual(r.assignments, {'opn_v-nueva': 'V06'});
});

test('campo: el validador ESTRICTO vigente lo rechaza (por eso hace falta el contrato 1.13.0)', () => {
  const saved = M.writeField(F.base(), run(F.base())).project;
  assert.throws(() => Core.validate(saved, {strict: true}), /openings\/[^/]+\/mark: unknown field/);
  assert.doesNotThrow(() => Core.validate(M.stripField(saved), {strict: true}), 'sin el campo vuelve al contrato vigente');
  assert.doesNotThrow(() => M.validateProposed(saved, Core, {strict: true}), 'el contrato propuesto lo acepta');
});

test('campo: el contrato propuesto exige la versión 1.13.0 y una marca bien formada', () => {
  const p = F.base(); p.openings[0].mark = 'V01';
  assert.throws(() => M.validateProposed(p, Core), e => e.code === 'mark-requires-version');
  const q = M.writeField(F.base(), run(F.base())).project; q.openings[0].mark = 'V 01';
  assert.throws(() => M.validateProposed(q, Core), e => e.code === 'mark-invalid');
});

test('campo: sobrevive a la edición contextual de un hueco y a invertir el muro (la mano física no cambia)', () => {
  const saved = M.writeField(F.base(), run(F.base(), {mode: 'instance'})).project;
  const edited = Openings.edit(saved, 'opn_v-salon', {widthMm: 1400}).project;
  assert.equal(edited.openings.find(o => o.id === 'opn_v-salon').mark, 'V01');
  const before = saved, after = JSON.parse(JSON.stringify(saved));
  const w = after.walls.find(x => x.id === 'wal_eje'); [w.start, w.end] = [w.end, w.start];
  Openings.wallEdited(before, after, 'wal_eje');
  const o = after.openings.find(x => x.id === 'opn_p-salon-cocina');
  assert.equal(o.mark, 'P02');
  const r0 = run(saved, {mode: 'instance'}).rows.find(x => x.openingId === o.id), r1 = run(after, {mode: 'instance'}).rows.find(x => x.openingId === o.id);
  assert.equal(r1.hand, r0.hand);
  assert.equal(r1.opensTo, r0.opensTo);
});

test('mapa: documento del expediente, lectura y identidad del proyecto', () => {
  const p = F.base(), s = run(p), doc = M.mapDocument(p, s, {updatedAt: AT});
  assert.deepEqual(Object.keys(doc), ['format', 'version', 'projectId', 'mode', 'handConvention', 'updatedAt', 'openings', 'types']);
  assert.equal(doc.types['window|1500|1200|900|'], 'V01');
  const read = M.readMap(JSON.parse(JSON.stringify(doc)), p);
  assert.deepEqual(read.unknownOpenings, []);
  const restored = JSON.parse(JSON.stringify(p)); restored.id = 'prj_restaurado-otro-id';
  assert.throws(() => M.readMap(doc, restored), e => e.code === 'map-project');
  assert.doesNotThrow(() => M.readMap(doc, restored, {acceptedIds: [p.id]}), 'sigue al proyecto cuando el expediente cambia su id');
  assert.throws(() => M.readMap(Object.assign({}, doc, {format: 'otro'}), p), e => e.code === 'map-format');
  assert.throws(() => M.readMap(Object.assign({}, doc, {types: {x: 'V 1'}}), p), e => e.code === 'mark-invalid');
});

test('mapa: reconstruye por tipo sin tocar el proyecto (funciona con el contrato vigente)', () => {
  const p = F.base(), s = run(p), map = M.readMap(M.mapDocument(p, s, {updatedAt: AT}), p);
  const q = F.insertion(); q.id = p.id;
  assert.doesNotThrow(() => Core.validate(q, {strict: true}));
  const r = run(q, {previousMarks: M.reconcile(q, {geometry: Core.geometry(q), map, mode: 'type'}).previousMarks});
  assert.equal(renumbered(s, r, 'types'), 0);
  assert.deepEqual(r.assignments, {'window|600|600|1500|': 'V04'});
});

test('ambos: coinciden → origen «ambos», sin conflictos', () => {
  const p = F.base(), s = run(p, {mode: 'instance'}), both = M.saveBoth(p, s, {updatedAt: AT});
  const map = M.readMap(both.map, both.project);
  const rec = M.reconcile(both.project, {geometry: Core.geometry(both.project), map, mode: 'instance'});
  assert.deepEqual(rec.conflicts, []);
  assert.ok(Object.values(rec.source).every(v => v === 'ambos'));
  assert.equal(both.written, s.rows.length);
});

test('ambos: discrepan → manda el campo y la discrepancia se declara', () => {
  const p = F.base(), s = run(p, {mode: 'instance'}), both = M.saveBoth(p, s, {updatedAt: AT});
  both.map.openings['opn_v-salon'] = 'V09';
  const rec = M.reconcile(both.project, {geometry: Core.geometry(both.project), map: M.readMap(both.map, both.project), mode: 'instance'});
  assert.deepEqual(rec.conflicts, [{openingId: 'opn_v-salon', field: 'V01', map: 'V09'}]);
  assert.equal(rec.previousMarks.openings['opn_v-salon'], 'V01');
});

test('ambos: el mapa completa los huecos sin campo y reserva las marcas de huecos borrados', () => {
  const p = F.base(), s = run(p, {mode: 'instance'}), both = M.saveBoth(p, s, {updatedAt: AT});
  const proj = JSON.parse(JSON.stringify(both.project));
  delete proj.openings.find(o => o.id === 'opn_v-cocina').mark;
  proj.openings = proj.openings.filter(o => o.id !== 'opn_v-comedor');
  const map = M.readMap(both.map, proj);
  assert.deepEqual(map.unknownOpenings, ['opn_v-comedor']);
  const rec = M.reconcile(proj, {geometry: Core.geometry(proj), map, mode: 'instance'});
  assert.equal(rec.source['opn_v-cocina'], 'mapa');
  const r = run(proj, {mode: 'instance', previousMarks: rec.previousMarks});
  assert.equal(r.marks.openings['opn_v-cocina'], 'V02');
  assert.deepEqual(r.released, [{key: 'opn_v-comedor', mark: 'V03'}]);
});

test('tipo: un hueco que cambia de medida deja su tipo y no roba la marca del tipo anterior', () => {
  const p = F.base(), s = run(p), both = M.saveBoth(p, s, {updatedAt: AT});
  const proj = JSON.parse(JSON.stringify(both.project));
  proj.openings.find(o => o.id === 'opn_v-cocina').widthMm = 1000;   // was V01 (1500 × 1200) together with the salón window
  const rec = M.reconcile(proj, {geometry: Core.geometry(proj), map: M.readMap(both.map, proj), mode: 'type'});
  const r = run(proj, {previousMarks: rec.previousMarks});
  assert.equal(r.marks.openings['opn_v-salon'], 'V01');
  assert.equal(r.marks.openings['opn_v-cocina'], 'V04', 'tipo nuevo con el siguiente número libre');
  assert.deepEqual(rec.conflicts, [{typeKey: 'window|1000|1200|900|', mark: 'V01', reason: 'marca ya usada por el tipo window|1500|1200|900|'}]);
});

test('expediente vigente: todavía NO admite el documento del mapa (cambio propuesto, no aplicado)', () => {
  assert.throws(() => Expediente.check('documents/carpentry-marks-001.json'), e => e.code === 'path-not-allowed');
  assert.ok(M.MAP_DOCUMENT.test('documents/carpentry-marks-001.json'));
  assert.doesNotThrow(() => Expediente.check('documents/budget-001.json'));
});

test('no modifica las entradas', () => {
  const p = F.base(), s = run(p), copy = JSON.stringify(p), sc = JSON.stringify(s);
  M.saveBoth(p, s, {updatedAt: AT}); M.reconcile(p, {geometry: Core.geometry(p), mode: 'type'});
  assert.equal(JSON.stringify(p), copy); assert.equal(JSON.stringify(s), sc);
});
