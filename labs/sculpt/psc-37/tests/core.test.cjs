/* SCULPT PSC-37 · Pruebas del IFC de ida y vuelta (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-37/tests/core.test.cjs
 * La ida y vuelta usa el importador del producto (FloorPlanIntake.ifcToProject) con la geometría del propio fichero;
 * el recorrido con web-ifc real está en lab.browser.test.cjs. D = principio del donante; R = propias. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Intake = require(path.join(ROOT, 'js/plan-intake.js'));
const T = require('../src/ifc-core.js');
const F = require('../fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const NAMES = Object.keys(F.ALL);
const guids = text => T.footprints(text).map(e => e.guid);
const reimport = (p, opts) => { const a = T.exportIfc(p, opts); return {a, r: Intake.ifcToProject(T.extractLike(a.text), {name: 'BIM'}).project}; };
const ents = (text, type) => [...T.parse(text).values()].filter(e => e.type === type);

test('R · proyectos de prueba: válidos y fixtures.js coincide', () => {
  for (const k of NAMES) assert.doesNotThrow(() => Core.validate(F.ALL[k](), {strict: true}), k);
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
  for (const k of NAMES) assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname, `../fixtures/${k}.json`), 'utf8')), F.ALL[k](), k);
});

test('R · los IFC de evidencia (validados con IfcOpenShell) son los que exporta hoy el núcleo', () => {
  const E = n => fs.readFileSync(path.join(__dirname, '../evidence', n), 'utf8');
  for (const k of NAMES) assert.equal(E(`${k}.ifc`), T.exportIfc(F.ALL[k]()).text, k);
  assert.equal(E('vivienda-todo.ifc'), T.exportIfc(F.vivienda(), {phase: 'todo'}).text);
  const v = JSON.parse(E('ifcopenshell-validacion.json'));
  assert.deepEqual(v.map(r => [r.file, r.errors, r.shape_failures.length, r.guids_unique]), [['vivienda.ifc', 0, 0, true], ['vivienda-todo.ifc', 0, 0, true], ['curvo.ifc', 0, 0, true], ['nombres.ifc', 0, 0, true]]);
});

test('D · GUID: SHA-256 correcto, 22 caracteres IFC, UUID v5, reversible y estable', () => {
  assert.equal(T.hex(T.sha256('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(T.hex(T.sha256('')), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  const g = T.guidFromSeed('prj:wall:wal_norte');
  assert.match(g, T.GUID_RE);
  assert.equal(g, T.guidFromSeed('prj:wall:wal_norte'));
  const b = T.expand(g);
  assert.equal(b[6] >> 4, 5, 'versión 5'); assert.equal(b[8] >> 6, 2, 'variante RFC 4122');
  assert.equal(T.compress(b), g);
  assert.notEqual(T.guidFromSeed('prjA:wall:wal_norte'), T.guidFromSeed('prjB:wall:wal_norte'), 'mismo id en otro proyecto, otro GUID');
});

test('D · registro: reutiliza el GUID importado, nunca repite y descarta uno mal formado', () => {
  const pre = T.guidFromSeed('otro');
  const r = T.registry({wal_a: pre, wal_b: pre, wal_c: 'no-es-un-guid'});
  const a = r.claim('s:a', 'wal_a'), b = r.claim('s:b', 'wal_b'), c = r.claim('s:c', 'wal_c');
  assert.equal(a, pre); assert.notEqual(b, pre); assert.match(b, T.GUID_RE); assert.equal(c, T.guidFromSeed('s:c'));
  assert.deepEqual([r.reused, r.derived], [['wal_a'], ['wal_b', 'wal_c']]);
  assert.equal(r.claim('s:a', 'wal_a'), a, 'la misma semilla, el mismo GUID');
});

test('R · exportar dos veces da el mismo fichero; cambiar un muro no cambia los GUID de los demás', () => {
  const p = F.vivienda(), a = T.exportIfc(p), b = T.exportIfc(F.vivienda());
  assert.equal(a.text, b.text); assert.equal(a.report.sha256, b.report.sha256);
  assert.match(a.text, /FILE_NAME\('prj_psc37-vivienda\.ifc','[0-9T:-]{19}'/);
  assert.ok(a.text.includes(`'${String(p.updatedAt).slice(0, 19)}'`), 'la fecha es la del proyecto, no la de exportar');
  const q = F.vivienda(); q.walls.find(w => w.id === 'wal_armario').end.y += 100;
  q.walls.push({id: 'wal_nuevo', start: {x: 7000, y: 4000}, end: {x: 7000, y: 5000}, thicknessMm: 100, heightMm: 2700, structure: 'partition', status: 'new', source: {method: 'manual', review: 'confirmed'}});
  const c = T.exportIfc(q), before = T.footprints(a.text), after = T.footprints(c.text);
  for (const e of before) assert.ok(after.some(x => x.guid === e.guid && x.tag === e.tag), `${e.type} ${e.tag || e.name} conserva su GUID`);
  assert.equal(after.length, before.length + 1);
  const other = F.vivienda(); other.id = 'prj_otra-vivienda';
  const ga = new Set(guids(a.text)), gb = guids(T.exportIfc(other).text);
  assert.equal(gb.filter(g => ga.has(g)).length, 0, 'otro proyecto con los mismos id no comparte ningún GUID');
});

test('R · el fichero: referencias resueltas, GUID únicos y la estructura esperada', () => {
  const {text, report} = T.exportIfc(F.vivienda()), ck = T.check(text);
  assert.ok(ck.ok, ck.problems.join(' '));
  assert.deepEqual(ck.counts, {IFCSITE: 1, IFCBUILDINGSTOREY: 1, IFCWALL: 8, IFCOPENINGELEMENT: 11, IFCDOOR: 5, IFCWINDOW: 5, IFCSPACE: 4, IFCSLAB: 0});
  assert.equal(ck.guids, report.guids);
  assert.deepEqual(report.skipped.map(s => s.reason), ['demolished', 'host']);
  const site = ents(text, 'IFCSITE')[0];
  assert.deepEqual(site.args.slice(9, 14), [null, null, null, null, null], 'sin latitud, longitud, cota, catastro ni dirección');
  for (const d of [...ents(text, 'IFCDOOR'), ...ents(text, 'IFCWINDOW')]) assert.ok(d.args[6], 'puertas y ventanas con geometría');
  const solid = T.footprints(text).find(e => e.tag === 'wal_norte');
  assert.deepEqual(solid.points.map(q => [Math.round(q.x), Math.round(q.y)]), [[0, -150], [10000, -150], [10000, 150], [0, 150]]);
  assert.deepEqual([solid.minH, solid.maxH], [0, 2700]);
});

test('D · forma de abrir: el giro de RUBIK pasa a IfcDoorTypeOperationEnum', () => {
  const op = Object.fromEntries(T.footprints(T.exportIfc(F.vivienda()).text).filter(e => e.type === 'IFCDOOR').map(e => [e.tag, e.operation]));
  assert.deepEqual(op, {'opn_acceso': 'SINGLE_SWING_RIGHT', 'opn_p-salon-cocina': 'SINGLE_SWING_LEFT', 'opn_p-sin-giro': 'NOTDEFINED',
    'opn_corredera': 'USERDEFINED', 'opn_p-armario': 'SINGLE_SWING_LEFT'});
  const sem = T.semantics(T.exportIfc(F.vivienda()).text), cor = [...sem.values()].find(s => s.tag === 'opn_corredera' && s.type === 'IFCDOOR');
  assert.equal(cor.userDefined, 'SLIDING');
});

test('R · hallazgo: el importador del producto pierde el uso, el estado, el giro y la corredera', () => {
  const p = F.vivienda(), {r} = reimport(p), c = T.compare(p, r);
  assert.deepEqual(c.summary, {walls: [8, 8, 8], openings: [7, 11, 11], spaces: [4, 4, 4]});
  assert.deepEqual(c.losses.map(l => [l.key, l.ids.length]), [['structure', 8], ['wall-material', 5], ['status', 1], ['swing', 2], ['entrance', 1],
    ['swing-invented', 2], ['kind:sliding-door>door', 1], ['family', 4], ['floor', 2], ['objects', 1]]);
  assert.ok(r.openings.filter(o => o.kind === 'door').every(o => o.swing.hinge === 'start' && o.swing.side === 'left' && o.source.review === 'unreviewed'),
    'todas las puertas vuelven con el mismo giro por defecto, sin revisar');
});

test('D · ida y vuelta con la recuperación del laboratorio: todo vuelve salvo materiales, entrada y muebles; los GUID se conservan', () => {
  const p = F.vivienda(), {a, r} = reimport(p), ad = T.adopt(r, T.footprints(a.text), T.semantics(a.text));
  assert.deepEqual([ad.adopted, ad.unmatched], [33, 0]);
  assert.deepEqual(ad.recovered, {status: 1, structure: 8, swing: 3, sliding: 1, unknownSwing: 1, family: 4});
  const c = T.compare(p, ad.project);
  assert.deepEqual(c.summary, {walls: [8, 8, 8], openings: [11, 11, 11], spaces: [4, 4, 4]});
  assert.deepEqual(c.losses.map(l => l.key), ['wall-material', 'entrance', 'floor', 'objects']);
  assert.doesNotThrow(() => Core.validate(ad.project, {strict: true}));
  const again = T.exportIfc(ad.project);
  assert.deepEqual(new Set(guids(again.text)), new Set(guids(a.text)), 'los 33 GUID de elementos vuelven iguales');
  assert.equal(again.report.reused.length, 33); assert.deepEqual(again.report.derived, []);
  assert.ok(!r.extensions || !r.extensions[T.KEY], 'el importador por sí solo no guarda nada');
});

test('R · fase «todo»: lo demolido sale con su estado y vuelve como demolido', () => {
  const p = F.vivienda(), {a, r} = reimport(p, {phase: 'todo'});
  assert.equal(T.check(a.text).counts.IFCWALL, 9);
  const sem = [...T.semantics(a.text).values()].find(s => s.tag === 'wal_tabique-viejo');
  assert.equal(sem.psets.Pset_WallCommon.Status, 'DEMOLISH');
  assert.ok(r.walls.every(w => w.status === 'existing'), 'el importador lo trae como existente');
  const ad = T.adopt(r, T.footprints(a.text), T.semantics(a.text));
  const back = ad.project.walls.filter(w => w.status === 'demolished');
  assert.equal(back.length, 1);
  assert.deepEqual(T.compare(p, ad.project, {phase: 'todo'}).summary, {walls: [9, 9, 9], openings: [12, 12, 12], spaces: [4, 4, 4]});
});

test('R · muros curvos e inclinados: se omiten y se dice; el resto se exporta y vuelve', () => {
  const p = F.curvo(), {a, r} = reimport(p);
  assert.deepEqual(a.report.skipped.map(s => [s.id, s.reason]), [['wal_tabique-viejo', 'demolished'], ['wal_armario', 'curved'], ['wal_murete', 'sloped'],
    ['opn_p-armario', 'host'], ['opn_p-demolida', 'host']]);
  assert.match(a.report.skipped[2].text, /de 1000 a 600 mm/);
  assert.equal(r.walls.length, 7);
  assert.ok(T.check(a.text).ok);
});

test('R · nombres: tildes y apóstrofos de ida y vuelta; un nombre en chino sale por su uso', () => {
  const p = F.nombres(), {a, r} = reimport(p);
  assert.ok(/^[\x09\x0a\x20-\x7e]*$/.test(a.text), 'el fichero es ASCII (ISO 10303-21)');
  assert.match(a.text, /'Habitaci\\X2\\00F3\\X0\\n d''\\X2\\00C0\\X0\\lex'/);
  assert.deepEqual(r.rooms.map(x => x.name), ["Habitación d'Àlex", 'Cocina', 'Comedor', 'Dormitorio']);
  assert.ok(!CJK.test(JSON.stringify(r.rooms.map(x => x.name))));
  assert.equal(T.roomName({name: String.fromCodePoint(0x53a8), family: 'kitchen'}), 'Cocina');
  assert.equal(T.roomName({name: String.fromCodePoint(0x53a8)}), 'Estancia');
});

test('R · comprobación de integridad: detecta referencias rotas y GUID repetidos', () => {
  const {text} = T.exportIfc(F.vivienda()), g = guids(text)[0];
  const broken = text.replace(/IFCRELVOIDSELEMENT\(([^,]+),\$,\$,\$,#(\d+),/, (m, gid) => `IFCRELVOIDSELEMENT(${gid},$,$,$,#99999,`);
  assert.match(T.check(broken).problems.join(' '), /#99999, que no existe/);
  const dup = text.replace(new RegExp(guids(text)[1].replace(/\$/g, '\\$'), 'g'), g);
  assert.match(T.check(dup).problems.join(' '), /GUID repetido/);
});

test('R · emparejar no inventa: lo que no está a menos de 200 mm se queda sin GUID', () => {
  const p = F.vivienda(), {a, r} = reimport(p);
  const far = T.footprints(a.text).map(e => ({...e, points: e.points.map(q => ({x: q.x + 5000, y: q.y + 5000}))}));
  const moved = T.footprints(a.text).filter(e => e.type !== 'IFCWALL').map(e => ({...e, points: e.points.map(q => ({x: q.x + 900, y: q.y}))}));
  const walls = T.footprints(a.text).filter(e => e.type === 'IFCWALL');
  assert.equal(T.adopt(r, far).adopted, 33, 'un desplazamiento global se compensa');
  const ad = T.adopt(r, [...walls, ...moved], T.semantics(a.text));
  assert.equal(ad.adopted, 8, 'solo los muros');
  assert.equal(T.adopt(r, []).adopted, 0);
});

test('R · exportar exige un proyecto válido y algún muro', () => {
  const p = F.vivienda(); p.walls[0].thicknessMm = -1;
  assert.throws(() => T.exportIfc(p));
  const q = F.vivienda(); q.walls = q.walls.filter(w => w.status === 'demolished'); q.openings = q.openings.filter(o => q.walls.some(w => w.id === o.wallId)); q.rooms = []; q.objects = [];
  assert.throws(() => T.exportIfc(q), /No hay muros que exportar/);
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-37|ifc-core\.js|RubikIfcLab|x-psc37/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
