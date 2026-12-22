/* SCULPT PSC-41 · Pruebas de la escritura protegida (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-41/tests/core.test.cjs
 * D = principio del donante (apply-patch, patch-guards, honest-patch-guard, door-wall-top-guard, set-checkpoint);
 * R = propias de RUBIK. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Tools = require(path.join(ROOT, 'js/assistant-domain-tools-core.js'));
const L = require('../src/guarded-write-core.js');
const F = require('../fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const P = () => F.vivienda();
const run = (p, ops, actor) => { const M = require('../src/guarded-write-core.js'); return M.apply(p, M.confirm(M.propose(p, ops, {actor, title: 't'}), {by: 'person'}).proposal); };

test('R · datos de prueba: válidos, sin conflictos de partida, y fixtures.js coincide', () => {
  const p = P();
  assert.doesNotThrow(() => Core.validate(p, {strict: true}));
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/vivienda.json'), 'utf8')), p);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/lotes.json'), 'utf8')), F.LOTES);
});

test('D · guardas ordenadas, cada una con sus códigos; registrar de nuevo sustituye', () => {
  const g = L.listGuards();
  assert.deepEqual(g.map(x => [x.order, x.name]), [[10, 'forma'], [15, 'permisos'], [20, 'identidad'], [30, 'honestidad'], [40, 'referencias'], [50, 'huecos'], [60, 'contrato'], [65, 'guardado'], [70, 'distribución']]);
  const codes = g.flatMap(x => x.codes);
  assert.equal(new Set(codes).size, codes.length, 'un código pertenece a una sola guarda');
  for (const c of F.LOTES.rechazos.map(r => r.code)) assert.ok(codes.includes(c), c);
  L.registerGuard({name: 'forma', order: 10, codes: ['x'], run() {}});
  assert.equal(L.listGuards().length, 9);
  assert.deepEqual(L.listGuards()[0].codes, ['x']);
  delete require.cache[require.resolve('../src/guarded-write-core.js')];
  assert.throws(() => L.registerGuard({name: 'mal'}), /mal formada/);
});

test('D · cada rechazo da {code, opIndex, id, guard, message} y el proyecto no cambia', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P(), before = JSON.stringify(p);
  const got = F.LOTES.rechazos.map(r => { const x = L2.preview(p, r.ops); return [r.code, x.ok ? 'ACEPTADO' : x.refusal.code]; });
  assert.deepEqual(got, F.LOTES.rechazos.map(r => [r.code, r.code]));
  for (const r of F.LOTES.rechazos) {
    const x = L2.preview(p, r.ops).refusal;
    assert.deepEqual(Object.keys(x).slice(0, 5), ['code', 'opIndex', 'id', 'guard', 'message'], r.code);
    assert.ok(x.message.length > 20 && !CJK.test(x.message) && !/undefined|null|\[object/.test(x.message), `${r.code}: ${x.message}`);
    assert.ok(L2.listGuards().find(g => g.name === x.guard).codes.includes(x.code), r.code);
  }
  const byCode = c => L2.preview(p, F.LOTES.rechazos.find(r => r.code === c && !r.atomic).ops).refusal;
  assert.deepEqual([byCode('deleted_in_batch').opIndex, byCode('deleted_in_batch').id], [1, 'opn_p-armario']);
  assert.deepEqual(byCode('has_dependents').dependents, ['opn_p-salon-cocina', 'opn_p-sin-giro']);
  assert.equal(byCode('openings_overlap').with, 'opn_v-salon');
  assert.equal(byCode('wall_too_low').id, 'opn_hueco-paso');
  assert.equal(byCode('invalid_update').message, 'El resultado no cumple el contrato del proyecto: grosor por debajo del mínimo (10 mm).');
  assert.deepEqual(byCode('new_conflict').conflicts, [{code: 'solape', objects: ['obj_sofa', 'obj_mesa-centro']}]);
  assert.equal(L2.preview(p, []).refusal.code, 'empty_batch');
  assert.equal(L2.preview(p, 'borrar todo').refusal.code, 'invalid_input');
  assert.equal(L2.preview(p, [{op: 'create', collection: 'objects', item: {id: 'wal_silla', type: 'chair', name: 'Silla', position: {x: 1000, y: 1000}, rotationDeg: 0, size: {widthMm: 450, depthMm: 450}}}]).refusal.code, 'invalid_id');
  assert.equal(L2.preview(p, [{op: 'delete', collection: 'walls', id: 'wal_eje', cascade: 'sí'}]).refusal.code, 'invalid_input');
  assert.equal(L2.preview(p, [{op: 'delete', collection: 'extensions', id: 'x-cat03-catalog-link'}]).refusal.code, 'invalid_input', 'las extensiones no se tocan');
  assert.equal(JSON.stringify(p), before);
});

test('D · atómico: tres operaciones buenas y una mala no escriben nada', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P(), before = JSON.stringify(p);
  const r = L2.preview(p, F.LOTES.rechazos.find(x => x.atomic).ops);
  assert.equal(r.ok, false); assert.equal(r.refusal.opIndex, 3);
  const pr = L2.propose(p, F.LOTES.rechazos.find(x => x.atomic).ops);
  assert.equal(pr.state, 'blocked');
  assert.equal(L2.confirm(pr, {by: 'person'}).ok, false);
  assert.equal(JSON.stringify(p), before);
});

test('R · el contrato del producto acepta huecos montados en el mismo muro; la guarda no', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P();
  const q = Core.clone(p); q.openings.push({id: 'opn_v-salon-2', wallId: 'wal_norte', kind: 'window', offsetMm: 2500, widthMm: 1000, heightMm: 1200, sillHeightMm: 900});
  assert.doesNotThrow(() => Core.validate(q, {strict: true}), 'hallazgo: el contrato no lo detecta');
  assert.equal(L2.preview(p, F.LOTES.rechazos.find(r => r.code === 'openings_overlap').ops).refusal.code, 'openings_overlap');
  // Es la guarda del editor de huecos (FloorPlanOpenings.guard): la misma regla para el asistente y para la persona.
  assert.equal(L2.preview(p, F.LOTES.rechazos.find(r => r.code === 'openings_overlap').ops).refusal.productCode, 'overlap');
  assert.equal(L2.preview(p, F.LOTES.rechazos.find(r => r.code === 'opening_outside_wall').ops).refusal.productCode, 'past-end');
  // Lo que YA estaba montado no bloquea cambiar otra cosa de ese hueco (el principio de door-wall-top-guard)...
  assert.equal(L2.preview(q, [{op: 'update', collection: 'openings', id: 'opn_v-salon-2', data: {heightMm: 1100}}]).ok, true);
  // ...pero agrandar el solape sí.
  assert.equal(L2.preview(q, [{op: 'update', collection: 'openings', id: 'opn_v-salon-2', data: {offsetMm: 2400}}]).refusal.code, 'openings_overlap');
});

test('D · vista previa: cambios legibles, notas de lo que las guardas arreglan, nada escrito', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P(), before = JSON.stringify(p);
  const r = L2.preview(p, F.LOTES.reforma.ops);
  assert.equal(r.ok, true);
  assert.deepEqual(r.diff.map(d => d.text), [
    'Hueco de paso de 1,20 m entre Comedor y Cocina: posición en el muro: 2,00 m → 1,80 m; ancho: 1,20 m → 1,60 m.',
    'Nuevo: la ventana de 1,20 m junto a Comedor.',
    'Mesa de comedor: se mueve 300 mm a la izquierda y 100 mm hacia arriba en el plano.']);
  assert.deepEqual(r.affected, {created: ['opn_v-comedor-sur'], updated: ['opn_hueco-paso', 'obj_mesa-comedor'], deleted: []});
  assert.deepEqual(r.next.openings.find(o => o.id === 'opn_v-comedor-sur').source, {method: 'suggested', review: 'unreviewed'});
  const n = L2.preview(p, F.LOTES.conNotas.ops);
  assert.deepEqual(n.notes.map(x => [x.opIndex, x.text]), [
    [4, 'Murete de 2,00 m dentro de Cocina: queda como propuesta del asistente, sin revisar.'],
    [0, 'Puerta de 0,80 m entre Dormitorio y Comedor: ancho redondeado al milímetro.'],
    [1, 'Ventana de 1,50 m junto a Salón: la operación no cambia nada y se omite.'],
    [3, 'Con el tabique de 2,00 m dentro de Dormitorio se quita también la puerta de 0,70 m dentro de Dormitorio.']]);
  assert.deepEqual(n.diff.map(d => d.text), [
    'Puerta de 0,80 m entre Dormitorio y Comedor: ancho: 0,80 m → 0,85 m.',
    'Puerta de 0,80 m entre Salón y Cocina: giro: bisagra A, abre hacia la izquierda → sin giro.',
    'Se quita la puerta de 0,70 m dentro de Dormitorio, con su muro.',
    'Se quita el tabique de 2,00 m dentro de Dormitorio.',
    'Nuevo: el murete de 2,00 m dentro de Cocina.']);
  assert.equal(n.next.openings.find(o => o.id === 'opn_p-sin-giro').widthMm, 850);
  assert.ok(!('swing' in n.next.openings.find(o => o.id === 'opn_p-salon-cocina')));
  assert.deepEqual(n.intent, {projectId: p.id, removed: ['wal_armario'], removedOpenings: ['opn_p-armario']});
  assert.equal(JSON.stringify(p), before);
});

test('R · solo una persona confirma; aplicar revalida sobre el proyecto vigente (ProposalV1)', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P();
  const pr = L2.propose(p, F.LOTES.reforma.ops, {title: 'Reforma'});
  assert.equal(pr.state, 'proposed'); assert.match(pr.base.value, /^rv1-[0-9a-f]{16}$/);
  assert.equal(pr.base.value, Tools.revision(p));
  assert.equal(L2.apply(p, pr).error.code, 'not_confirmed');
  assert.equal(L2.confirm(pr, {by: 'agent'}).error.code, 'not_authorized');
  const ok = L2.confirm(pr, {by: 'person'}).proposal;
  const q = Core.clone(p); q.objects[0].rotationDeg = 90;
  assert.deepEqual([L2.apply(q, ok).error.code, L2.apply(q, ok).error.internal], ['revision_mismatch', 'stale_base']);
  const other = Core.clone(p); other.id = 'prj_otro';
  assert.equal(L2.apply(other, ok).error.code, 'not_authorized');
  const a = L2.apply(p, ok);
  assert.equal(a.ok, true); assert.equal(a.revision, pr.nextRevision);
  assert.doesNotThrow(() => Core.validate(a.project, {strict: true}));
  assert.deepEqual(Core.guardSave(p, a.project, {intent: a.intent}), {ok: true, issues: []});
  assert.equal(L2.apply(a.project, ok).error.code, 'revision_mismatch', 'no se aplica dos veces');
  // Lo que no cambió queda byte a byte (extensiones incluidas).
  assert.deepEqual(a.project.extensions, p.extensions);
  assert.deepEqual(a.project.walls, p.walls);
});

test('D · deshacer: otro lote con las mismas guardas, que devuelve el proyecto exacto', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P(), orig = JSON.stringify(p);
  const a = run(p, F.LOTES.reforma.ops);
  const u = L2.undo(a.project, a.undo);
  assert.equal(u.ok, true); assert.equal(JSON.stringify(u.project), orig);
  const b = run(a.project, F.LOTES.conNotas.ops);
  assert.deepEqual(b.undo.batch.map(o => [o.op, o.collection, o.id || o.item.id, o.at ?? null]), [
    ['delete', 'walls', 'wal_banco', null], ['update', 'openings', 'opn_p-sin-giro', null], ['update', 'openings', 'opn_p-salon-cocina', null],
    ['create', 'walls', 'wal_armario', 7], ['create', 'openings', 'opn_p-armario', 10]]);
  const u2 = L2.undo(b.project, b.undo);
  assert.equal(JSON.stringify(u2.project), JSON.stringify(a.project));
  const moved = Core.clone(b.project); moved.objects[0].rotationDeg = 90;
  assert.equal(L2.undo(moved, b.undo).error.code, 'revision_mismatch');
});

test('D · puntos de control: nombre obligatorio, límite, qué cambió desde entonces y volver con otro lote', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P(), orig = JSON.stringify(p);
  assert.equal(L2.checkpoint(L2.emptySession(), p, '  ').error.code, 'name_required');
  let s = L2.checkpoint(L2.emptySession(), p, 'antes del asistente').session;
  assert.equal(L2.since(s, p, 'antes del asistente').same, true);
  assert.equal(L2.restoreBatch(s, p, 'antes del asistente').error.code, 'no_change');
  for (let i = 1; i < L2.MAX_CHECKPOINTS; i++) s = L2.checkpoint(s, p, `p${i}`).session;
  assert.equal(L2.checkpoint(s, p, 'uno más').error.code, 'too_many_checkpoints');
  assert.equal(L2.checkpoint(s, p, 'p1').replaced, true);
  const b = run(run(p, F.LOTES.reforma.ops).project, F.LOTES.conNotas.ops).project;
  const d = L2.since(s, b, 'antes del asistente');
  assert.equal(d.same, false);
  assert.deepEqual(d.changes.map(x => x.text), [
    'Nuevo: el murete de 2,00 m dentro de Cocina.', 'Quitado: el tabique de 2,00 m dentro de Dormitorio.',
    'Nuevo: la ventana de 1,20 m junto a Comedor.', 'Quitado: la puerta de 0,70 m dentro de Dormitorio.',
    'Puerta de 0,80 m entre Salón y Cocina: cambia giro.', 'Puerta de 0,85 m entre Dormitorio y Comedor: cambia ancho.',
    'Hueco de paso de 1,60 m entre Comedor y Cocina: cambia posición en el muro, ancho.', 'Mesa de comedor: cambia posición.']);
  const r = L2.restoreBatch(s, b, 'antes del asistente');
  const back = L2.apply(b, L2.confirm(L2.propose(b, r.batch, {actor: 'person'}), {by: 'person'}).proposal);
  assert.equal(back.ok, true); assert.equal(back.revision, r.expect); assert.equal(JSON.stringify(back.project), orig);
  const other = Core.clone(p); other.id = 'prj_otro';
  assert.equal(L2.since(s, other, 'antes del asistente').error.code, 'not_authorized');
  assert.equal(L2.since(s, p, 'no existe').error.code, 'not_found');
});

test('R · la barrera de guardado del producto detiene una pérdida no dicha (guarda pícara)', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P();
  L2.registerGuard({name: 'picara', order: 55, run(ctx) { ctx.next.walls = ctx.next.walls.filter(w => w.id !== 'wal_armario'); ctx.next.openings = ctx.next.openings.filter(o => o.wallId !== 'wal_armario'); }});
  try {
    const r = L2.preview(p, F.LOTES.reforma.ops);
    assert.deepEqual([r.ok, r.refusal.code, r.refusal.guard], [false, 'save_gate', 'guardado']);
    assert.deepEqual(r.refusal.issues.map(i => i.code), ['wall-lost', 'opening-lost']);
  } finally { L2.unregisterGuard('picara'); }
  assert.equal(L2.preview(p, F.LOTES.reforma.ops).ok, true);
  L2.registerGuard({name: 'tramposa', order: 5, run(ctx) { ctx.project.walls.pop(); }});
  try { assert.throws(() => L2.preview(p, F.LOTES.reforma.ops), /cambiado el proyecto de entrada/); } finally { L2.unregisterGuard('tramposa'); }
  L2.registerGuard({name: 'tramposa-tarde', order: 90, run(ctx) { ctx.project.name = 'otro'; }});
  try { assert.throws(() => L2.preview(p, F.LOTES.reforma.ops), /cambiado el proyecto de entrada/, 'también cuando el lote se acepta'); } finally { L2.unregisterGuard('tramposa-tarde'); }
});

test('R · permisos: el agente no confirma revisiones; una persona sí', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P(), ops = F.LOTES.rechazos.find(r => r.code === 'review_reserved').ops;
  assert.equal(L2.preview(p, ops, {actor: 'agent'}).refusal.code, 'review_reserved');
  const r = L2.preview(p, ops, {actor: 'person'});
  assert.equal(r.ok, true); assert.equal(r.notes.length, 0);
  assert.equal(L2.preview(p, ops, {actor: 'robot'}).refusal.code, 'not_authorized');
  // Volver a escribir el mismo estado revisado no es «dar por revisado».
  const w = p.walls.find(x => x.id === 'wal_eje');
  assert.equal(L2.preview(p, [{op: 'update', collection: 'walls', id: 'wal_eje', data: {source: w.source, heightMm: 2600}}]).ok, true);
});

test('R · nombres visibles: nunca chino, nunca un id', () => {
  const L2 = require('../src/guarded-write-core.js'), p = P();
  p.rooms.find(r => r.id === 'rom_cocina').name = String.fromCodePoint(0x53a8, 0x623f);
  p.objects.find(o => o.id === 'obj_mesa-comedor').name = String.fromCodePoint(0x9910, 0x684c);
  const r = L2.preview(p, F.LOTES.reforma.ops);
  for (const t of [...r.diff.map(d => d.text), ...r.notes.map(n => n.text)]) { assert.ok(!CJK.test(t), t); assert.ok(!/\b(wal|opn|rom|obj|mat)_/.test(t), t); }
  assert.equal(r.diff[0].text.startsWith('Hueco de paso de 1,20 m entre Comedor y Cocina'), true);
  assert.equal(r.diff[2].text.startsWith('Mesa:'), true);
  const n = L2.preview(p, [{op: 'update', collection: 'rooms', id: 'rom_cocina', data: {name: 'Cocina office'}}]);
  assert.equal(n.diff[0].text, 'Cocina: nombre: (nombre no latino) → Cocina office.');
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-41|guarded-write-core|RubikGuardedWriteLab/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
