/* SCULPT PSC-57 · Mover estancias: núcleo contra las autoridades REALES del producto.
 *   node --test labs/sculpt/psc-57/tests/core.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../../..'), LAB = path.resolve(__dirname, '..');
const F = require('../fixtures/build.cjs'), L = require('../src/room-move-core.js');
const Core = require(path.join(ROOT, 'js/project-core.js')), Moves = require(path.join(ROOT, 'js/wall-move-core.js'));
const Tracing = require(path.join(ROOT, 'js/tracing-core.js')), Openings = require(path.join(ROOT, 'js/opening-edit.js'));
const Guarded = require(path.join(ROOT, 'labs/sculpt/psc-41/src/guarded-write-core.js'));
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const M = id => F.MOVIMIENTOS.find(m => m.id === id);
const run = id => { const m = M(id); return L.plan(F.piso(), m.roomId, m); };
const roomOf = (p, id) => p.rooms.find(r => r.id === id);
const width = r => Math.max(...r.polygon.map(q => q.x)) - Math.min(...r.polygon.map(q => q.x));
const depth = r => Math.max(...r.polygon.map(q => q.y)) - Math.min(...r.polygon.map(q => q.y));

test('cada movimiento da el resultado previsto y no toca el proyecto de entrada', () => {
  for (const m of F.MOVIMIENTOS) {
    const p = F.piso(), before = JSON.stringify(p), r = L.plan(p, m.roomId, m);
    assert.equal(JSON.stringify(p), before, `${m.id}: entrada intacta`);
    assert.equal(r.ok, !!m.ok, `${m.id}: ${r.message || ''}`);
    if (!m.ok) { assert.equal(r.code, m.code, m.id); assert.equal(r.next, undefined); assert.ok(r.message.length > 20, m.id); }
    assert.equal(JSON.stringify(L.plan(F.piso(), m.roomId, m)), JSON.stringify(r), `${m.id}: determinista`);
  }
});

test('Baño 600 mm a la derecha: se traslada entero, sus muebles le acompañan y los dormitorios cambian de ancho', () => {
  const p = F.piso(), r = run('bano-600'), n = r.next;
  assert.deepEqual(roomOf(n, 'rom_bano').polygon, roomOf(p, 'rom_bano').polygon.map(q => ({x: q.x + 600, y: q.y})));
  assert.equal(width(roomOf(n, 'rom_dorm1')), width(roomOf(p, 'rom_dorm1')) + 600);
  assert.equal(width(roomOf(n, 'rom_dorm2')), width(roomOf(p, 'rom_dorm2')) - 600);
  for (const id of ['obj_banera', 'obj_lavabo']) assert.deepEqual(n.objects.find(o => o.id === id).position, {x: p.objects.find(o => o.id === id).position.x + 600, y: p.objects.find(o => o.id === id).position.y});
  // El armario del dormitorio está apoyado en el tabique que se mueve: lo acompaña (regla del producto, M08).
  assert.equal(n.objects.find(o => o.id === 'obj_armario').position.x, 3650 + 600);
  assert.deepEqual(n.objects.find(o => o.id === 'obj_cama').position, p.objects.find(o => o.id === 'obj_cama').position);
  assert.deepEqual(r.report.walls.sort(), ['wal_bano-dorm2', 'wal_dorm-bano']);
  assert.deepEqual(r.report.rooms.map(x => [x.name, x.widthBeforeMm, x.widthAfterMm]), [['Dormitorio principal', 3800, 4400], ['Baño', 2400, 2400], ['Dormitorio 2', 5300, 4700]]);
  // Las puertas y ventanas siguen abriendo a las mismas estancias.
  for (const o of p.openings) { const s = (q, x) => { const w = q.walls.find(y => y.id === x.wallId), t = Openings.spanSides(q, w, x.offsetMm, x.offsetMm + x.widthMm); return [t.left.roomId, t.right.roomId].sort().join(); };
    assert.equal(s(n, n.openings.find(x => x.id === o.id)), s(p, o), o.id); }
});

test('Pasillo 100 mm hacia abajo: crecen los de arriba, encogen los de abajo y el pasillo conserva su tamaño', () => {
  const p = F.piso(), r = run('pasillo-100'), n = r.next;
  for (const id of ['rom_dorm1', 'rom_bano', 'rom_dorm2']) assert.equal(depth(roomOf(n, id)), depth(roomOf(p, id)) + 100, id);
  for (const id of ['rom_salon', 'rom_cocina']) assert.equal(depth(roomOf(n, id)), depth(roomOf(p, id)) - 100, id);
  assert.equal(depth(roomOf(n, 'rom_pasillo')), depth(roomOf(p, 'rom_pasillo')));
  assert.equal(width(roomOf(n, 'rom_pasillo')), width(roomOf(p, 'rom_pasillo')));
  assert.deepEqual(r.report.objects, [], 'ningún mueble cambia: ninguno está apoyado en los tabiques del pasillo');
});

test('llevar la puerta con la estancia: solo con permiso, solo las suyas y nunca las de fachada', () => {
  const sin = run('bano-1200'), con = run('bano-1200-puerta');
  assert.equal(sin.message, 'La puerta entre Baño y Pasillo quedaría a caballo entre dos estancias. Puedes llevarla con la estancia.');
  assert.deepEqual(con.report.carried, [{id: 'opn_p-bano', alongMm: 1200}]);
  assert.equal(con.next.openings.find(o => o.id === 'opn_p-bano').offsetMm, 4900 + 1200);
  assert.equal(con.next.openings.find(o => o.id === 'opn_v-bano').offsetMm, 5300, 'la ventana cabe y no se mueve');
  const f = run('bano-1800-puerta');
  assert.equal(f.message, 'Habría que deslizar la ventana de fachada que da a Baño: eso cambia la fachada y no se hace al mover una estancia.');
});

test('rechazos con mensaje para personas', () => {
  assert.equal(run('pasillo-300').message, 'El tabique que cierra Pasillo por arriba acabaría en medio de la puerta de fachada que da a Pasillo.');
  assert.equal(run('bano-arriba').message, 'Para mover Baño 300 mm hacia arriba habría que mover el muro de fachada que cierra Baño por arriba. En ese sentido solo se mueven estancias entre tabiques.');
  assert.equal(run('dorm1-derecha').detail.walls[0], 'wal_oeste');
  assert.equal(run('bano-izquierda').message, 'Al mover Baño 400 mm a la izquierda, Cama de matrimonio y Armario quedarían uno encima del otro.');
  assert.match(run('bano-lejos').message, /^Al mover Baño 3700 mm a la izquierda: una estancia quedaría por debajo de 0.5 m²/);
  const p = F.piso();
  for (const [args, code] of [[{dx: 0}, 'invalid_input'], [{dx: 10.5}, 'invalid_input'], [{dx: 6000}, 'invalid_input']]) assert.equal(L.plan(p, 'rom_bano', args).code, code);
  assert.equal(L.plan(p, 'rom_nada', {dx: 100}).code, 'not_found');
  const isla = F.piso(); isla.rooms.push({id: 'rom_isla', name: 'Isla', family: 'other', polygon: [{x: 2000, y: 6000}, {x: 3000, y: 6000}, {x: 3000, y: 7000}, {x: 2000, y: 7000}], floorMaterialId: 'mat_wood', countsTowardArea: false, source: {method: 'manual', review: 'confirmed'}});
  assert.equal(L.plan(isla, 'rom_isla', {dx: 100}).code, 'room_not_bounded');
  const planta = F.piso(); planta.objects.push({id: 'obj_planta', type: 'plant', name: 'Planta', position: {x: 1000, y: 5500}, rotationDeg: 45, size: {widthMm: 500, depthMm: 500}, roomId: 'rom_salon'});
  const w = L.plan(planta, 'rom_pasillo', {dy: 100});
  assert.equal(w.code, 'new_warning'); assert.equal(w.message, 'Planta quedaría fuera de su estancia o contra un muro.');
});

test('guardas que dependen de otras autoridades: forma, contrato y huecos ajenos', () => {
  const real = {Core, Moves, Openings, Quantities: require(path.join(ROOT, 'js/quantity-core.js')), Tracing, Review: require(path.join(ROOT, 'js/layout-review.js'))};
  // Si «Desplazar muro» deformase la estancia, no se acepta.
  let calls = 0; const deforming = {...real, Moves: {run: Moves.run, plan: (p, id, off) => { const r = Moves.plan(p, id, off); if (r.ok && ++calls === 2) r.next.rooms.find(x => x.id === 'rom_bano').polygon[0].x += 50; return r; }}};
  assert.equal(L.plan(F.piso(), 'rom_bano', {dx: 600}, deforming).code, 'room_deformed');
  // Si el contrato lo rechaza, no se acepta (el veredicto es del producto).
  const strict = {...real, Core: {...Core, validate() { throw new Error('contrato'); }}};
  assert.equal(L.plan(F.piso(), 'rom_bano', {dx: 600}, strict).code, 'invalid_result');
  // «Llevar sus puertas» solo lleva las de la estancia: la del Dormitorio 2 no se desliza con el Baño.
  const p = F.piso(); p.openings.find(o => o.id === 'opn_p-dorm2').offsetMm = 7000;
  const r = L.plan(p, 'rom_bano', {dx: 1200, carryOpenings: true});
  assert.equal(r.code, 'opening_changes_room');
  assert.equal(r.message, 'La puerta entre Dormitorio 2 y Pasillo pasaría a abrir a Baño y Pasillo.');
  // Y la suya, si al llevarla chocase con otra, tampoco.
  const q = F.piso(); q.openings.find(o => o.id === 'opn_p-dorm2').offsetMm = 6600;
  assert.equal(L.plan(q, 'rom_bano', {dx: 1200, carryOpenings: true}).message, 'La puerta entre Baño y Pasillo no cabe en su nuevo sitio: se solaparía con otro hueco.');
});

test('hasta dónde llega cada arrastre y qué lo para', () => {
  const p = F.piso(), r = (id, ax, s) => { const x = L.reach(p, id, ax, s); return [x.mm, x.stoppedBy?.code]; };
  assert.deepEqual(r('rom_bano', 'x', 1), [800, 'wall_meets_opening']);
  assert.deepEqual(r('rom_bano', 'x', -1), [300, 'new_conflict']);
  assert.deepEqual(r('rom_pasillo', 'y', 1), [100, 'wall_meets_opening']);
  assert.deepEqual(r('rom_bano', 'y', -1), [0, 'structural']);
});

test('el resultado pasa las autoridades del producto y la escritura protegida (PSC-41) lo acepta igual', () => {
  const strip = q => { const c = JSON.parse(JSON.stringify(q)); delete c.updatedAt; return JSON.stringify(c); };
  for (const m of F.MOVIMIENTOS.filter(x => x.ok)) {
    const p = F.piso(), r = L.plan(p, m.roomId, m);
    assert.doesNotThrow(() => Core.validate(r.next, {strict: true}), m.id);
    const was = new Set(Tracing.warnings(p).map(x => x.code + x.id));
    assert.deepEqual(Tracing.warnings(r.next).filter(x => ['W2', 'W3'].includes(x.code) && !was.has(x.code + x.id)), [], m.id);
    const v = Guarded.preview(p, r.batch.ops, {actor: 'person'});
    assert.equal(v.ok, true, `${m.id}: ${v.refusal?.message}`);
    assert.equal(strip(v.next), strip(r.next), `${m.id}: mismo resultado por la escritura protegida`);
    assert.ok(r.batch.ops.every(o => o.op === 'update' && o.replace === true));
  }
});

test('hallazgo: «Desplazar muro» (M08) y el contrato aceptan un tabique que acaba en medio de la puerta de entrada', () => {
  const p = F.piso(), run0 = Moves.run(p, 'wal_pasillo-n'), r = Moves.plan(p, 'wal_pasillo-n', 300 * Math.sign(run0.n.y));
  assert.equal(r.ok, true, 'M08 lo acepta');
  assert.doesNotThrow(() => Core.validate(r.next, {strict: true}), 'el contrato también');
  const door = r.next.openings.find(o => o.id === 'opn_acceso'), end = r.next.walls.find(w => w.id === 'wal_pasillo-n').start;
  assert.deepEqual(end, {x: 0, y: 4100});
  assert.ok(9000 - door.offsetMm - door.widthMm < end.y && end.y < 9000 - door.offsetMm, 'el extremo del tabique cae dentro del hueco de la puerta');
  assert.equal(L.plan(p, 'rom_pasillo', {dy: 300}).code, 'wall_meets_opening', 'este laboratorio lo rechaza');
});

test('datos de prueba al día y sin texto en chino', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(LAB, 'fixtures/piso.json'), 'utf8')), F.piso());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(LAB, 'fixtures/movimientos.json'), 'utf8')), F.MOVIMIENTOS);
  assert.equal(fs.readFileSync(path.join(LAB, 'fixtures/fixtures.js'), 'utf8'), F.browserModule());
  const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(LAB).filter(f => /\.(js|cjs|html|json|md)$/.test(f))) { const t = fs.readFileSync(f, 'utf8'); assert.equal(CJK.test(t), false, f); assert.equal(/\/(home|tmp)\/[a-z]/.test(t), false, f); }
});

test('aislamiento: el producto no carga el laboratorio y nada fuera de él cambia', () => {
  for (const f of ['index.html', ...fs.readdirSync(path.join(ROOT, 'js')).map(f => 'js/' + f)]) {
    const full = path.join(ROOT, f); if (fs.statSync(full).isDirectory()) continue;
    assert.equal(/psc-57|RubikRoomMoveLab/.test(fs.readFileSync(full, 'utf8')), false, f);
  }
  let base = null; try { base = execFileSync('git', ['merge-base', 'HEAD', '8ef2df9f1731e943577d96766fb8302948dbf4e2'], {cwd: ROOT, encoding: 'utf8'}).trim(); } catch {}
  if (base) assert.equal(execFileSync('git', ['diff', '--name-only', base, '--', 'api', 'js', 'index.html', 'tests', '.github', 'docs/contracts', 'labs/sculpt/psc-41'], {cwd: ROOT, encoding: 'utf8'}).trim(), '');
});
