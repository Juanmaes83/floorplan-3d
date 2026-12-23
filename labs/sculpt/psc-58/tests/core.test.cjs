/* SCULPT PSC-58 · Dividir estancias y separadores sin muro: núcleo contra las autoridades REALES del producto.
 *   node --test labs/sculpt/psc-58/tests/core.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../../..'), LAB = path.resolve(__dirname, '..');
const F = require('../fixtures/build.cjs'), D = require('../src/room-divide-core.js');
const Core = require(path.join(ROOT, 'js/project-core.js')), Moves = require(path.join(ROOT, 'js/wall-move-core.js'));
const Q = require(path.join(ROOT, 'js/quantity-core.js')), Takeoff = require(path.join(ROOT, 'js/finish-takeoff-core.js'));
const Tracing = require(path.join(ROOT, 'js/tracing-core.js')), Review = require(path.join(ROOT, 'js/layout-review.js'));
const Openings = require(path.join(ROOT, 'js/opening-edit.js')), Building = require(path.join(ROOT, 'js/building-core.js'));
const Guarded = require(path.join(ROOT, 'labs/sculpt/psc-41/src/guarded-write-core.js'));
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const C = id => F.DIVISIONES.find(c => c.id === id);
const run = (id, p = F.piso()) => { const c = C(id); return D.divide(p, c.roomId, c); };
const room = (p, id) => p.rooms.find(r => r.id === id);
const strip = p => { const x = JSON.parse(JSON.stringify(p)); delete x.updatedAt; return x; };
const xs = r => r.polygon.map(q => q.x);

test('cada división da el resultado previsto, es determinista y no toca el proyecto de entrada', () => {
  for (const c of F.DIVISIONES) {
    const p = F.piso(), before = JSON.stringify(p), r = D.divide(p, c.roomId, c);
    assert.equal(JSON.stringify(p), before, `${c.id}: entrada intacta`);
    assert.equal(r.ok ? 'ok' : r.code, c.expect, `${c.id}: ${r.message || ''}`);
    if (!r.ok) { assert.equal(r.next, undefined); assert.ok(r.message.length > 30, c.id); }
    else { Core.validate(r.next, {strict: true}); assert.ok(Building.validate(Building.create(r.next)), `${c.id}: válido dentro de un edificio`); }
    assert.equal(JSON.stringify(D.divide(F.piso(), c.roomId, c)), JSON.stringify(r), `${c.id}: determinista`);
  }
});

test('separador: dos zonas sin muro; la grande conserva la estancia; el separador se guarda sin tocar el contrato', () => {
  const base = F.piso(), r = run('comedor'), n = r.next;
  assert.deepEqual(r.report.areasM2, [17.48, 10.26]);
  assert.deepEqual(xs(room(n, 'rom_salon')), [150, 4750, 4750, 150]);
  assert.deepEqual(xs(room(n, 'rom_salon-1')), [4750, 7450, 7450, 4750]);
  assert.equal(room(n, 'rom_salon').name, 'Salón');
  assert.deepEqual([room(n, 'rom_salon-1').name, room(n, 'rom_salon-1').family, room(n, 'rom_salon-1').floorMaterialId], ['Comedor', 'dining', room(base, 'rom_salon').floorMaterialId]);
  assert.deepEqual(r.report.objectsReassigned, ['obj_mesa']);
  assert.equal(n.objects.find(o => o.id === 'obj_sofa').roomId, 'rom_salon');
  assert.equal(n.walls.length, base.walls.length, 'sin muro nuevo');
  assert.deepEqual(n.extensions['x-rubik-separadores'], {version: 1, items: [{id: 'sep-1', start: {x: 4750, y: 5050}, end: {x: 4750, y: 8850}, rooms: ['rom_salon', 'rom_salon-1']}]});
  const otra = F.piso(); otra.extensions = {'x-prueba-otra': {version: 1, valor: 'se conserva'}};
  assert.deepEqual(run('comedor', otra).next.extensions['x-prueba-otra'], otra.extensions['x-prueba-otra'], 'las demás extensiones se conservan');
  // El producto ve dos estancias con un lado sin muro (W2) y nada más; el separador lo explica.
  const fresh = Tracing.warnings(n).filter(w => !Tracing.warnings(base).some(b => b.code === w.code && b.id === w.id));
  assert.deepEqual(fresh.map(w => w.code + ':' + w.id).sort(), ['W2:rom_salon', 'W2:rom_salon-1']);
  assert.deepEqual(D.audit(n), {ok: true, problems: []});
});

test('separador: medición del producto — el rodapié ya descuenta el lado sin muro y el separador explica el lado sin cara', () => {
  const n = run('comedor').next;
  assert.deepEqual(D.measure(F.piso(), 'rom_salon'), {roomId: 'rom_salon', floorM2: 27.74, perimeterM: 22.2, wallBoundM: 22.2, separatorM: 0, unexplainedM: 0, wallAssociation: 'completa', skirtingNetM: 21.3, skirtingGrossM: 22.2});
  assert.deepEqual(D.measure(n, 'rom_salon'), {roomId: 'rom_salon', floorM2: 17.48, perimeterM: 16.8, wallBoundM: 13, separatorM: 3.8, unexplainedM: 0, wallAssociation: 'incompleta', skirtingNetM: 12.1, skirtingGrossM: 16.8});
  assert.deepEqual(D.measure(n, 'rom_salon-1'), {roomId: 'rom_salon-1', floorM2: 10.26, perimeterM: 13, wallBoundM: 9.2, separatorM: 3.8, unexplainedM: 0, wallAssociation: 'incompleta', skirtingNetM: 9.2, skirtingGrossM: 13});
  // Suelo: la suma de las dos zonas es el salón entero; mismo material, sin junta nueva.
  assert.equal(+(17.48 + 10.26).toFixed(2), 27.74);
  assert.equal(Takeoff.calculate(n).joints.rows.length, Takeoff.calculate(F.piso()).joints.rows.length);
  assert.equal(Q.room(n, 'rom_salon').wallFaces.missingBoundaryM, 3.8);
});

test('separador: muebles a caballo se dicen (planta abierta) y los separadores existentes siguen a su zona', () => {
  const r = run('sofa-a-caballo');
  assert.deepEqual(r.report.straddling, ['obj_sofa']);
  assert.deepEqual(r.report.notes, ['Sofá queda a caballo entre las dos zonas; cuenta en Salón.']);
  assert.ok(r.report.explainedW2.includes('obj_sofa'));
  // Dos separadores seguidos: el primero pasa a la zona nueva que ahora lo toca; nombres sin repetir.
  const a = D.divide(F.piso(), 'rom_salon', {from: {x: 3000, y: 5050}, to: {x: 3000, y: 8850}});
  const b = D.divide(a.next, 'rom_salon', {from: {x: 5000, y: 5050}, to: {x: 5000, y: 8850}});
  assert.deepEqual(D.separators(b.next).map(s => [s.id, s.rooms]), [['sep-1', ['rom_salon-2', 'rom_salon-1']], ['sep-2', ['rom_salon', 'rom_salon-2']]]);
  assert.deepEqual(b.next.rooms.filter(x => /salon/.test(x.id)).map(x => x.name), ['Salón', 'Salón 3', 'Salón 2']);
  assert.deepEqual(D.audit(b.next), {ok: true, problems: []});
});

test('tabique: cada zona llega a su cara, el tabique acomete al eje de los muros y la medición queda completa', () => {
  const base = F.piso(), r = run('tabique-comedor'), n = r.next;
  assert.deepEqual(r.report.wall, {id: 'wal_salon-1', start: {x: 4750, y: 5000}, end: {x: 4750, y: 9000}, thicknessMm: 100, heightMm: 2700, structure: 'partition', status: 'new', source: {method: 'manual', review: 'confirmed'}, surfaceMaterialId: 'mat_pintura'});
  assert.deepEqual(xs(room(n, 'rom_salon')), [150, 4700, 4700, 150]);
  assert.deepEqual(xs(room(n, 'rom_salon-1')), [4800, 7450, 7450, 4800]);
  assert.deepEqual(r.report.areasM2, [17.29, 10.07]);
  assert.equal(n.extensions, undefined, 'sin bloque de extensiones si no hace falta');
  assert.deepEqual(r.report.notes, ['Comedor no tiene puerta: el tabique la deja cerrada.']);
  for (const id of ['rom_salon', 'rom_salon-1']) assert.equal(Q.room(n, id).wallFaces.associationComplete, true, id);
  assert.deepEqual(Tracing.warnings(n).map(w => w.code), Tracing.warnings(base).map(w => w.code), 'sin avisos nuevos');
  assert.equal(run('vestidor').report.notes[0], 'Vestidor no tiene puerta: el tabique la deja cerrada.');
});

test('rechazos con mensaje para personas', () => {
  const msg = id => run(id).message;
  assert.equal(msg('tabique-ventana'), 'El tabique nuevo acabaría en medio de la ventana de fachada de Salón.');
  assert.equal(msg('tabique-sofa'), 'El tabique nuevo atravesaría Sofá.');
  assert.equal(msg('tabique-puerta'), 'El tabique nuevo acabaría en medio de la puerta entre Dormitorio 2 y Pasillo.');
  assert.equal(msg('tabique-oblicuo'), 'Un tabique nuevo solo se traza en horizontal o en vertical en este laboratorio; un separador puede ir en cualquier dirección.');
  assert.equal(msg('zona-pequena'), 'La zona más pequeña tendría 0,45 m de ancho y 1,71 m²; cada parte necesita al menos 0,70 m de ancho y 1 m².');
  assert.equal(msg('fuera'), 'Los dos extremos de la línea deben estar sobre el contorno de la estancia.');
  const p = F.piso();
  assert.equal(D.divide(p, 'rom_salon', {from: {x: 4750, y: 5050}, to: {x: 4750, y: 8850}, mode: 'muro'}).code, 'invalid_input');
  assert.equal(D.divide(p, 'rom_salon', {from: {x: 4750, y: 5050}, to: {x: 4750, y: 5050}}).code, 'invalid_input');
  assert.equal(D.divide(p, 'rom_nadie', {from: {x: 4750, y: 5050}, to: {x: 4750, y: 8850}}).code, 'not_found');
  assert.equal(D.divide(p, 'rom_salon', {from: {x: 150, y: 5050}, to: {x: 7450, y: 5050}}).code, 'cut_outside', 'por el borde, no por dentro');
  // Estancia en L: la cuerda se sale por la esquina entrante.
  const l = F.piso(); room(l, 'rom_salon').polygon = [{x: 150, y: 5050}, {x: 7450, y: 5050}, {x: 7450, y: 6500}, {x: 3000, y: 6500}, {x: 3000, y: 8850}, {x: 150, y: 8850}];
  assert.equal(D.divide(l, 'rom_salon', {from: {x: 7450, y: 6000}, to: {x: 2000, y: 8850}}).code, 'cut_outside');
});

test('guardas que dependen de otras autoridades: contrato, avisos y revisión de la distribución', () => {
  const real = {Core, Quantities: Q, Takeoff, Tracing, Review, Openings}, c = C('comedor');
  assert.equal(D.divide(F.piso(), c.roomId, c, {...real, Core: {...Core, validate() { throw new Error('contrato'); }}}).code, 'invalid_result');
  const warn = {...real, Tracing: {warnings: p => p.rooms.length > 6 ? [{code: 'W3', id: 'obj_cama'}] : []}};
  assert.equal(D.divide(F.piso(), c.roomId, c, warn).code, 'furniture_in_the_way');
  const w2 = {...real, Tracing: {warnings: p => p.rooms.length > 6 ? [{code: 'W2', id: 'rom_cocina'}] : []}};
  assert.equal(D.divide(F.piso(), c.roomId, c, w2).code, 'unexplained_warning', 'un W2 de otra estancia no lo explica el separador');
  const rev = {...real, Review: {review: p => ({findings: p.rooms.length > 6 ? [{code: 'puerta', objects: ['opn_acceso', 'obj_sofa']}] : []})}};
  assert.equal(D.divide(F.piso(), c.roomId, c, rev).code, 'new_conflict');
  const save = {...real, Core: {...Core, guardSave: () => ({ok: false, message: 'Guardado rechazado.'})}};
  assert.equal(D.divide(F.piso(), c.roomId, c, save).message, 'Guardado rechazado.');
});

test('unir deshace exactamente; convertir en tabique conserva las dos zonas; un muro encima absorbe el separador', () => {
  for (const id of ['comedor', 'sofa-a-caballo', 'diagonal']) { const r = run(id), j = D.join(r.next, 'sep-1'); assert.equal(j.ok, true, id); assert.deepEqual(strip(j.next), strip(F.piso()), id); }
  const h = D.divide(F.piso(), 'rom_salon', {from: {x: 150, y: 6000}, to: {x: 7450, y: 6000}});
  assert.deepEqual(strip(D.join(h.next, 'sep-1').next), strip(F.piso()), 'corte horizontal');
  const n = run('comedor').next;
  assert.equal(D.join(n, 'sep-9').code, 'not_found');
  const gone = JSON.parse(JSON.stringify(n)); gone.rooms = gone.rooms.filter(r => r.id !== 'rom_salon-1');
  assert.equal(D.join(gone, 'sep-1').code, 'not_adjacent');
  // Cerrar el comedor: el tabique sustituye al separador; identidad, uso y muebles de cada zona se conservan.
  const w = D.toWall(n, 'sep-1');
  assert.equal(w.ok, true, w.message);
  assert.deepEqual(w.next.rooms.filter(r => /salon/.test(r.id)).map(r => [r.id, r.name, r.family, r.polygon[0].x, r.polygon[1].x]), [['rom_salon', 'Salón', 'living', 150, 4700], ['rom_salon-1', 'Comedor', 'dining', 4800, 7450]]);
  assert.equal((w.next.extensions || {})['x-rubik-separadores'], undefined);
  assert.deepEqual(w.next.objects.filter(o => ['obj_sofa', 'obj_mesa'].includes(o.id)).map(o => o.roomId), ['rom_salon', 'rom_salon-1']);
  assert.equal(D.toWall(run('sofa-a-caballo').next, 'sep-1').code, 'wall_meets_opening');
  // Absorción: un muro que cubre parte del separador lo recorta; si lo cubre entero, lo quita.
  const half = JSON.parse(JSON.stringify(n)); half.walls.push({...half.walls.find(x => x.id === 'wal_salon-cocina'), id: 'wal_x', start: {x: 4750, y: 5000}, end: {x: 4750, y: 6000}});
  assert.deepEqual(D.separators(D.absorb(half).next).map(s => [s.id, s.start, s.end]), [['sep-1', {x: 4750, y: 6000}, {x: 4750, y: 8850}]]);
  const mid = JSON.parse(JSON.stringify(n)); mid.walls.push({...mid.walls.find(x => x.id === 'wal_salon-cocina'), id: 'wal_x', start: {x: 4750, y: 6000}, end: {x: 4750, y: 7000}});
  assert.deepEqual(D.separators(D.absorb(mid).next).map(s => s.id), ['sep-1', 'sep-1-2']);
  const full = JSON.parse(JSON.stringify(n)); full.walls.push({...full.walls.find(x => x.id === 'wal_salon-cocina'), id: 'wal_x', start: {x: 4750, y: 5000}, end: {x: 4750, y: 9000}});
  assert.deepEqual(D.absorb(full).changed, ['sep-1']); assert.equal((D.absorb(full).next.extensions || {})['x-rubik-separadores'], undefined);
  const demolished = JSON.parse(JSON.stringify(full)); demolished.walls.find(x => x.id === 'wal_x').status = 'demolished';
  assert.deepEqual(D.absorb(demolished).changed, [], 'un muro derribado no absorbe');
});

test('hallazgo: «Desplazar muro» (M08) no conoce el separador y lo deja fuera de sitio; el laboratorio lo detecta y lo recoloca', () => {
  const n = run('comedor').next, m = Moves.plan(n, 'wal_pasillo-s', 300);
  assert.equal(m.ok, true);
  assert.deepEqual(D.separators(m.next)[0].start, {x: 4750, y: 5050}, 'M08 deja el separador donde estaba');
  assert.deepEqual(D.audit(m.next).problems.map(x => x.code), ['not_on_shared_edge']);
  const rc = D.reconcile(m.next);
  assert.deepEqual(rc.fixed, ['sep-1']);
  assert.deepEqual(D.separators(rc.next)[0], {id: 'sep-1', start: {x: 4750, y: 5350}, end: {x: 4750, y: 8850}, rooms: ['rom_salon', 'rom_salon-1']});
  assert.deepEqual(D.audit(rc.next), {ok: true, problems: []});
  assert.equal(D.reconcile(n).next, n, 'sin cambios, mismo objeto');
  const gone = JSON.parse(JSON.stringify(n)); gone.rooms = gone.rooms.filter(r => r.id !== 'rom_salon-1');
  assert.deepEqual(D.audit(gone).problems.map(x => x.code), ['room_missing']);
  assert.deepEqual(D.reconcile(gone).problems, [{code: 'room_missing', id: 'sep-1'}]);
  const bad = JSON.parse(JSON.stringify(n)); bad.extensions['x-rubik-separadores'].items[0].rooms = ['rom_salon'];
  assert.deepEqual(D.audit(bad).problems.map(x => x.code), ['bad_item']);
  // El documento de edificio rechaza cualquier clave de extensión que suene a planta: el formato del separador las evita.
  const floorKey = JSON.parse(JSON.stringify(n)); floorKey.extensions['x-rubik-separadores'].items[0].floorId = 'x';
  assert.throws(() => Building.validate(Building.create(floorKey)), /multi-level data is not allowed/);
});

test('la escritura protegida (PSC-41) aplica el mismo resultado; el separador va aparte porque PSC-41 no escribe extensiones', () => {
  for (const id of ['comedor', 'tabique-comedor', 'vestidor']) {
    const p = F.piso(), r = run(id), b = D.toBatch(p, r.next);
    assert.equal(!!b.extension, id === 'comedor', id);
    const pv = Guarded.preview(p, b.ops, {actor: 'person'});
    assert.equal(pv.ok, true, `${id}: ${pv.message || ''}`);
    assert.deepEqual(strip(D.withExtension(pv.next, b.extension)), strip(r.next), id);
  }
  const n = run('comedor').next, j = D.join(n, 'sep-1'), b = D.toBatch(n, j.next, 'Unir zonas');
  assert.deepEqual(b.ops.map(o => o.op + ':' + (o.id || o.item.id)), ['update:rom_salon', 'update:obj_mesa', 'delete:rom_salon-1']);
  assert.deepEqual(b.extension, {key: 'x-rubik-separadores', value: null});
  const pv = Guarded.preview(n, b.ops, {actor: 'person'});
  assert.equal(pv.ok, true, pv.message); assert.deepEqual(strip(D.withExtension(pv.next, b.extension)), strip(F.piso()));
});

test('datos de prueba al día y sin texto en chino', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(LAB, 'fixtures/piso.json'), 'utf8')), F.piso());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(LAB, 'fixtures/divisiones.json'), 'utf8')), F.DIVISIONES);
  assert.equal(fs.readFileSync(path.join(LAB, 'fixtures/fixtures.js'), 'utf8'), F.browserModule());
  const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(LAB).filter(f => /\.(js|cjs|html|json|md)$/.test(f))) { const t = fs.readFileSync(f, 'utf8'); assert.equal(CJK.test(t), false, f); assert.equal(/\/(home|tmp)\/[a-z]/.test(t), false, f); }
});

test('aislamiento: el producto no carga el laboratorio y nada fuera de él cambia', () => {
  for (const f of ['index.html', ...fs.readdirSync(path.join(ROOT, 'js')).map(f => 'js/' + f)]) {
    const full = path.join(ROOT, f); if (fs.statSync(full).isDirectory()) continue;
    assert.equal(/psc-58|RubikRoomDivideLab|x-rubik-separadores/.test(fs.readFileSync(full, 'utf8')), false, f);
  }
  let base = null; try { base = execFileSync('git', ['merge-base', 'HEAD', '79c4d5da88b1b623eb859c28b922b9df90da082d'], {cwd: ROOT, encoding: 'utf8'}).trim(); } catch {}
  if (base) assert.equal(execFileSync('git', ['diff', '--name-only', base, '--', 'api', 'js', 'index.html', 'tests', '.github', 'docs/contracts', 'labs/sculpt/psc-41', 'labs/sculpt/psc-57/src'], {cwd: ROOT, encoding: 'utf8'}).trim(), '');
});
