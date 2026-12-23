/* PSC-36 · Marcas de carpintería guardadas de dos formas (D-PSC36-1): campo `mark` del contrato 1.13.0 y mapa en el
 * almacén local y en el expediente. Tanda 1; portado de labs/sculpt/psc-36/tests/marks-store.test.cjs (rama
 * claude/sculpt-datos-prueba) y adaptado al contrato ya aplicado.
 *   node --test tests/psc36-carpentry-marks.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Openings = require(path.join(ROOT, 'js/opening-edit.js'));
const Library = require(path.join(ROOT, 'js/project-library.js'));
const X = require(path.join(ROOT, 'js/expediente-core.js'));
const S = require(path.join(ROOT, 'js/carpentry-schedule-core.js'));
const M = require(path.join(ROOT, 'js/carpentry-marks-core.js'));
const F = require('./fixtures/tanda1/index.cjs');
const run = (p, o = {}) => S.buildSchedule(p, Object.assign({geometry: Core.geometry(p)}, o));
const AT = '2026-12-23T12:00:00Z';
const renumbered = (before, after, key = 'openings') => Object.entries(before.marks[key]).filter(([k, m]) => after.marks[key][k] !== m).length;
const memory = () => { const map = new Map(); return {map, getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), key: i => [...map.keys()][i] ?? null, get length() { return map.size; }}; };

test('campo: escribir, guardar como JSON, leer y reconstruir las mismas marcas', () => {
  for (const mode of ['instance', 'type']) {
    const p = F.base(), s = run(p, {mode});
    const saved = JSON.parse(JSON.stringify(M.writeField(p, s).project));
    assert.equal(saved.schemaVersion, '1.13.0', 'la versión sube a la que define el campo');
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

test('campo: el validador estricto lo acepta desde 1.13.0 (plantas de edificio, entrega, construcción)', () => {
  const saved = M.writeField(F.base(), run(F.base())).project;
  assert.doesNotThrow(() => Core.validate(saved, {strict: true}));
  const old = F.base(); old.openings[0].mark = 'V01';
  assert.throws(() => Core.validate(old), /mark: requires project 1\.13\.0/, 'un proyecto 1.6.0 no puede llevarlo');
  const bad = JSON.parse(JSON.stringify(saved)); bad.openings[0].mark = 'V 01';
  assert.throws(() => Core.validate(bad), /mark/);
});

test('campo: en la línea 2.x se sube a 2.1.0, nunca a una 1.x', () => {
  const p = F.base(); p.schemaVersion = '2.0.0';
  assert.doesNotThrow(() => Core.validate(p));
  const saved = M.writeField(p, run(p)).project;
  assert.equal(saved.schemaVersion, '2.1.0');
  assert.doesNotThrow(() => Core.validate(saved, {strict: true}));
});

test('campo: sin cambios no se toca la versión ni se crea otra copia distinta', () => {
  const p = F.base(), s = run(p), first = M.writeField(p, s);
  const second = M.writeField(first.project, run(first.project, {previousMarks: M.reconcile(first.project, {geometry: Core.geometry(first.project)}).previousMarks}));
  assert.equal(second.written, 0); assert.equal(second.cleared, 0);
  assert.deepEqual(second.project, first.project);
});

test('campo: un hueco que pasa a un muro a demoler pierde la marca vieja', () => {
  const s = run(F.base(), {mode: 'instance'}), saved = M.writeField(F.base(), s).project;
  const q = JSON.parse(JSON.stringify(saved)), o = q.openings.find(x => x.id === 'opn_v-salon');
  q.walls.find(w => w.id === o.wallId).status = 'demolished';
  const r = M.writeField(q, run(q, {mode: 'instance', previousMarks: M.reconcile(q, {geometry: Core.geometry(q), mode: 'instance'}).previousMarks}));
  assert.ok(r.cleared >= 1);
  assert.equal(r.project.openings.find(x => x.id === 'opn_v-salon').mark, undefined);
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

test('mapa: documento, lectura e identidad del proyecto', () => {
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
  assert.throws(() => M.checkMap(Object.assign({}, doc, {mode: 'otro'})), e => e.code === 'map-shape');
});

test('mapa: reconstruye por tipo sin tocar el proyecto', () => {
  const p = F.base(), s = run(p), map = M.readMap(M.mapDocument(p, s, {updatedAt: AT}), p);
  const q = F.insertion(); q.id = p.id;
  const r = run(q, {previousMarks: M.reconcile(q, {geometry: Core.geometry(q), map, mode: 'type'}).previousMarks});
  assert.equal(renumbered(s, r, 'types'), 0);
  assert.deepEqual(r.assignments, {'window|600|600|1500|': 'V04'});
});

test('almacén local: guarda por proyecto, lee y nunca sobrescribe un almacén corrupto', () => {
  const st = memory(), p = F.base(), doc = M.mapDocument(p, run(p), {updatedAt: AT});
  assert.equal(M.loadMap(st, p.id), null);
  M.saveMap(st, doc);
  assert.deepEqual(M.loadMap(st, p.id), doc);
  assert.deepEqual(Object.keys(JSON.parse(st.getItem(M.STORE))), [p.id]);
  st.setItem(M.STORE, '[1,2]');
  assert.throws(() => M.saveMap(st, doc), e => e.code === 'store-invalid');
  assert.equal(st.getItem(M.STORE), '[1,2]', 'el almacén corrupto queda como estaba');
  assert.throws(() => M.saveMap(memory(), Object.assign({}, doc, {version: 2})), e => e.code === 'map-version');
});

test('scheduleFor: el cuadro guardado se reconstruye igual desde el campo y el mapa, en el modo del mapa', () => {
  const p = F.base(), s = run(p, {mode: 'instance'}), both = M.saveBoth(p, s, {updatedAt: AT});
  const again = M.scheduleFor(both.project, {geometry: Core.geometry(both.project), map: M.readMap(both.map, both.project)});
  assert.equal(again.schedule.mode, 'instance');
  assert.deepEqual(again.schedule.marks.openings, s.marks.openings);
  assert.deepEqual(again.conflicts, []);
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
  proj.openings.find(o => o.id === 'opn_v-cocina').widthMm = 1000;
  const rec = M.reconcile(proj, {geometry: Core.geometry(proj), map: M.readMap(both.map, proj), mode: 'type'});
  const r = run(proj, {previousMarks: rec.previousMarks});
  assert.equal(r.marks.openings['opn_v-salon'], 'V01');
  assert.equal(r.marks.openings['opn_v-cocina'], 'V04', 'tipo nuevo con el siguiente número libre');
  assert.deepEqual(rec.conflicts, [{typeKey: 'window|1000|1200|900|', mark: 'V01', reason: 'marca ya usada por el tipo window|1500|1200|900|'}]);
});

test('no modifica las entradas', () => {
  const p = F.base(), s = run(p), copy = JSON.stringify(p), sc = JSON.stringify(s);
  M.saveBoth(p, s, {updatedAt: AT}); M.reconcile(p, {geometry: Core.geometry(p), mode: 'type'}); M.scheduleFor(p, {geometry: Core.geometry(p)});
  assert.equal(JSON.stringify(p), copy); assert.equal(JSON.stringify(s), sc);
});

// ── Expediente: el mapa viaja como documents/carpentry-marks-NNN.json ─────────────────────────────────────────────────
function profile({marks = true} = {}) {
  const storage = memory(), images = new Map();
  const io = {putImages: async e => { for (const [k, b] of e) images.set(k, b); }, removeImages: async ks => { for (const k of ks) images.delete(k); }, getImage: async k => images.get(k)};
  const lib = Library.load(storage, Core.initial());
  let p = F.base();
  const s = run(p, {mode: 'instance'});
  if (marks) { const both = M.saveBoth(p, s, {updatedAt: AT}); p = both.project; M.saveMap(storage, both.map); }
  lib.importProject(lib.project(), p, 'Vivienda con carpintería');
  return {storage, io, lib, project: p};
}
const exportOf = async ({storage, io, lib}) => { const {archive, manifest} = await X.pack(X.collect({library: lib, storage}), {getImage: io.getImage, now: () => AT}); return {bytes: await archive.arrayBuffer(), manifest}; };

test('expediente: el mapa se exporta, se verifica y se restaura junto al proyecto con su campo', async () => {
  const a = profile(), {bytes, manifest} = await exportOf(a);
  assert.deepEqual(manifest.documents.carpentryMarks.map(d => d.path), ['documents/carpentry-marks-001.json']);
  assert.ok(manifest.files.some(f => f.path === 'documents/carpentry-marks-001.json'));
  const parsed = await X.read(bytes);
  assert.deepEqual(Object.keys(parsed.documents.carpentryMarks), [a.project.id]);
  // Un navegador limpio: su propio almacén e imágenes.
  const clean = profile({marks: false}), st = memory(), lib = Library.load(st, Core.initial());
  const r = await X.restore(parsed, {library: lib, storage: st, ...clean.io, visible: lib.project()});
  assert.equal(r.status, 'restored'); assert.equal(r.carpentryMarks, 1);
  assert.deepEqual(M.loadMap(st, a.project.id), M.loadMap(a.storage, a.project.id));
  const restored = Library.load(st, Core.initial()); restored.open(r.entryId);
  assert.equal(restored.project().openings.find(o => o.id === 'opn_v-salon').mark, 'V01');
  // Reimportar el mismo expediente: es el mismo trabajo, no se acumulan copias.
  const again = await X.restore(await X.read(bytes), {library: Library.load(st, Core.initial()), storage: st, ...clean.io, visible: restored.project()});
  assert.equal(again.status, 'already-present');
});

test('expediente: si el id ya está en uso, el mapa sigue al id nuevo del proyecto', async () => {
  const a = profile(), {bytes} = await exportOf(a);
  const r = await X.restore(await X.read(bytes), {library: a.lib, storage: a.storage, ...a.io, visible: a.lib.project(), copy: true});
  assert.equal(r.status, 'restored');
  const to = r.projectIds[a.project.id];
  assert.notEqual(to, a.project.id);
  assert.equal(M.loadMap(a.storage, to).projectId, to);
  assert.equal(M.loadMap(a.storage, a.project.id).projectId, a.project.id, 'el mapa original no se toca');
});

test('expediente: sin marcas el manifiesto y los documentos tienen exactamente la forma de antes', async () => {
  const a = profile({marks: false}), {bytes, manifest} = await exportOf(a);
  assert.deepEqual(Object.keys(manifest.documents), ['budgets', 'reviews']);
  const parsed = await X.read(bytes);
  assert.deepEqual(parsed.documents, {budgets: {}, reviews: {}});
  assert.ok(!('carpentryMarks' in X.collect({library: a.lib, storage: a.storage}).documents));
});

test('expediente: un mapa guardado inválido impide exportar y uno alterado dentro del archivo se rechaza', async () => {
  const a = profile();
  const all = JSON.parse(a.storage.getItem(M.STORE)); all[a.project.id].openings['opn_v-salon'] = 'V 01'; a.storage.setItem(M.STORE, JSON.stringify(all));
  assert.throws(() => X.collect({library: a.lib, storage: a.storage}), e => e.code === 'carpentry-marks-invalid');
  const b = profile(), other = JSON.parse(b.storage.getItem(M.STORE)); other[b.project.id].projectId = 'prj_otro-proyecto'; b.storage.setItem(M.STORE, JSON.stringify(other));
  assert.throws(() => X.collect({library: b.lib, storage: b.storage}), e => e.code === 'carpentry-marks-invalid' && /otro proyecto/.test(e.message));
  assert.ok(X.check('documents/carpentry-marks-001.json'));
  assert.throws(() => X.check('documents/carpentry-001.json'), e => e.code === 'path-not-allowed');
});
