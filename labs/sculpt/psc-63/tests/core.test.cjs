/* SCULPT PSC-63 · Colocar objetos sobre superficies: núcleo contra las autoridades REALES del producto.
 *   node --test labs/sculpt/psc-63/tests/core.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../../..'), LAB = path.resolve(__dirname, '..');
const F = require('../fixtures/build.cjs'), H = require('../src/surface-host-core.js');
const Core = require(path.join(ROOT, 'js/project-core.js')), Schema = require(path.join(ROOT, 'js/project-schema.js'));
const Review = require(path.join(ROOT, 'js/layout-review.js')), Moves = require(path.join(ROOT, 'js/wall-move-core.js'));
const Guarded = require(path.join(ROOT, 'labs/sculpt/psc-41/src/guarded-write-core.js'));
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const C = id => F.COLOCACIONES.find(c => c.id === id);
const run = (id, p = F.piso()) => { const c = C(id); return H.place(p, c.objectId, c.host); };
const obj = (p, id) => p.objects.find(o => o.id === id);
const strip = p => { const x = JSON.parse(JSON.stringify(p)); delete x.updatedAt; return x; };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('cada colocación da el resultado previsto, es determinista y no toca el proyecto de entrada', () => {
  for (const c of F.COLOCACIONES) {
    const p = F.piso(), before = JSON.stringify(p), r = H.place(p, c.objectId, c.host);
    assert.equal(JSON.stringify(p), before, `${c.id}: entrada intacta`);
    assert.equal(r.ok ? 'ok' : r.code, c.expect, `${c.id}: ${r.message || ''}`);
    if (r.ok) { Core.validate(r.next, {strict: true}); assert.equal(r.report.host.kind, c.host.kind, c.id); }
    else { assert.equal(r.next, undefined); assert.ok(r.message.length > 20, c.id); }
    assert.equal(JSON.stringify(H.place(F.piso(), c.objectId, c.host)), JSON.stringify(r), `${c.id}: determinista`);
  }
  Core.validate(F.piso(), {strict: true});
});

test('pared: el fondo del objeto contra la cara del muro, girado hacia la estancia y a la altura pedida', () => {
  const t = run('tele'), o = obj(t.next, 'obj_tele');
  assert.deepEqual([o.position, o.rotationDeg, o.elevationMm], [{x: 4500, y: 5080}, 0, 1000]);
  assert.deepEqual(t.report.host, {kind: 'wall', wallId: 'wal_pasillo-s', mountMm: 1000});
  assert.equal(t.report.topMm, 1800);
  const e = obj(run('espejo').next, 'obj_espejo');
  assert.deepEqual([e.position, e.rotationDeg, e.elevationMm], [{x: 6435, y: 2400}, 90, 1200], 'la pared este del baño: mira al oeste');
  const s = obj(run('cuadro-sobre-puerta').next, 'obj_cuadro');
  assert.deepEqual([s.position, s.elevationMm], [{x: 2450, y: 5065}, 2150], 'por encima de la puerta (2,10 m) y por debajo del techo');
  // Lo que choca en planta pero no en altura: la revisión del producto lo da por solape; aquí, libre.
  assert.deepEqual(Review.review(t.next).findings.filter(f => f.code === 'solape').map(f => f.objects), [['obj_mueble-tv', 'obj_tele']]);
  assert.deepEqual(t.report.planOverlaps, [{code: 'solape', with: 'obj_mueble-tv', verdict: 'libre-en-altura', message: 'Mueble de televisión y Televisor se pisan en planta, pero uno va encima del otro.'}]);
});

test('techo y mueble: la altura sale del soporte y se dice de dónde', () => {
  const l = run('lampara');
  assert.deepEqual([obj(l.next, 'obj_lampara').position, obj(l.next, 'obj_lampara').elevationMm], [{x: 5600, y: 6600}, 1700]);
  assert.deepEqual([l.report.ceilingMm, l.report.ceilingSource, l.report.bottomMm, l.report.over], [2700, 'muros de la estancia', 1700, ['obj_mesa']]);
  const p = run('lampara-pasillo');
  assert.equal(obj(p.next, 'obj_lampara-pasillo').elevationMm, 2100);
  assert.deepEqual(Review.review(p.next).findings.filter(f => f.code === 'puerta').map(f => f.openingId), ['opn_p-dorm2', 'opn_p-cocina'], 'el producto ve la lámpara en el barrido de dos puertas');
  assert.deepEqual(p.report.planOverlaps.map(f => [f.with, f.verdict]), [['opn_p-dorm2', 'libre-en-altura'], ['opn_p-cocina', 'libre-en-altura']]);
  assert.equal(p.report.planOverlaps[0].message, 'Lámpara del pasillo está en el barrido de la puerta entre Dormitorio 2 y Pasillo en planta, pero cuelga por encima de ella.');
  const j = run('jarron'), v = obj(j.next, 'obj_jarron');
  assert.deepEqual([v.position, v.elevationMm, v.roomId], [{x: 5600, y: 6600}, 750, 'rom_salon']);
  assert.deepEqual(j.report.host, {kind: 'top', supportId: 'obj_mesa'});
  // Al suelo: sin elevationMm (el valor por defecto del contrato). El jarrón, bajado donde está, chocaría con la mesa.
  assert.equal(H.place(j.next, 'obj_jarron', {kind: 'floor'}).code, 'vertical_clash');
  const back = H.place(run('cuadro-sobre-puerta').next, 'obj_cuadro', {kind: 'floor'});
  assert.equal(back.ok, true); assert.equal('elevationMm' in obj(back.next, 'obj_cuadro'), false); assert.deepEqual(back.report.host, {kind: 'floor'});
});

test('rechazos con mensaje para personas', () => {
  const msg = id => run(id).message;
  assert.equal(msg('tele-baja'), 'Televisor chocaría con Mueble de televisión: Televisor va de 0,30 m a 1,10 m y Mueble de televisión de 0,00 m a 0,50 m.');
  assert.equal(msg('espejo-alto'), 'Espejo llegaría a 3,00 m y el muro mide 2,70 m.');
  assert.equal(msg('cuadro-puerta'), 'Cuadro taparía la puerta entre Pasillo y Salón: el hueco llega a 2,10 m.');
  assert.equal(msg('cuadro-fuera'), 'Cuadro no cabe ahí: ese tramo de pared va de 0,15 m a 7,45 m y el objeto ocuparía de 6,85 m a 7,75 m.');
  assert.equal(msg('cuadro-muro-ajeno'), 'Ese muro no cierra Salón.');
  assert.equal(msg('lamina'), 'Para colgar Lámina hace falta su altura.');
  assert.equal(msg('lampara-baja'), 'Lámpara colgante quedaría a 0,25 m de Mesa de comedor; deja al menos 0,60 m.');
  assert.equal(msg('lampara-paso'), 'Lámpara del pasillo quedaría a 1,50 m del suelo en una zona de paso; deja al menos 2,10 m.');
  assert.equal(msg('jarron-borde'), 'Jarrón no queda entero sobre Mesa de comedor.');
  assert.equal(msg('jarron-sofa'), 'Sofá no sirve de apoyo en este laboratorio.');
  const p = F.piso();
  assert.equal(H.place(p, 'obj_nadie', {kind: 'floor'}).code, 'not_found');
  assert.equal(H.place(p, 'obj_tele', {kind: 'colgado'}).code, 'invalid_input');
  assert.equal(H.place(p, 'obj_tele', {kind: 'wall', wallId: 'wal_pasillo-s', alongMm: 4500}).code, 'invalid_input');
  assert.equal(H.place(p, 'obj_lampara', {kind: 'ceiling', dropMm: -1}).code, 'invalid_input');
  assert.equal(H.place(p, 'obj_lampara', {kind: 'ceiling', dropMm: 700, at: {x: 9000, y: 7000}}).message, 'Ese punto no está dentro de Salón.');
  assert.equal(H.place(p, 'obj_lampara', {kind: 'ceiling', dropMm: 2500}).message, 'Lámpara colgante llegaría al suelo.');
  assert.equal(H.place(p, 'obj_jarron', {kind: 'top', supportId: 'obj_jarron'}).code, 'not_found');
  const noH = F.piso(); delete obj(noH, 'obj_mesa').size.heightMm;
  assert.equal(H.place(noH, 'obj_jarron', {kind: 'top', supportId: 'obj_mesa', at: {x: 5600, y: 6600}}).message, 'Falta la altura de Mesa de comedor para saber dónde queda su tapa.');
  assert.equal(H.place(p, 'obj_tele', {kind: 'wall', wallId: 'wal_pasillo-s', alongMm: 4500, mountMm: 1000}, {Core: {...Core, validate() { throw new Error('contrato'); }}}).code, 'invalid_result');
});

test('sobre qué se apoya cada objeto se deduce de la geometría; lo que queda en el aire se dice', () => {
  const p = F.piso();
  assert.deepEqual(H.audit(p), [{id: 'obj_flotante', host: {kind: 'unsupported', message: 'Lámpara de pie está a 1,50 m del suelo y no se apoya en ninguna pared, techo ni mueble.'}}]);
  assert.deepEqual(H.hostOf(p, 'obj_sofa'), {kind: 'floor'});
  assert.equal(H.hostOf(p, 'obj_nadie'), null);
  assert.deepEqual(H.hostOf(run('lampara').next, 'obj_lampara'), {kind: 'ceiling', dropMm: 700});
  assert.deepEqual(H.verticalReview(p).map(f => [f.code, f.verdict]), [['puerta', 'real'], ['puerta', 'real']], 'la lámpara del pasillo, aún en el suelo, sí estorba');
  const noH = F.piso(); delete obj(noH, 'obj_mueble-tv').size.heightMm; obj(noH, 'obj_tele').position = {x: 4500, y: 5080};
  assert.deepEqual(H.verticalReview(noH).filter(f => f.code === 'solape').map(f => f.verdict), ['sin-datos']);
  assert.deepEqual(H.ceiling(p, p.rooms.find(r => r.id === 'rom_salon')), {heightMm: 2700, source: 'muros de la estancia'});
});

test('hallazgos del producto: el contrato ya tiene la altura, el 3D la suma a la suya propia y la revisión no la mira', () => {
  // Contrato: elevationMm existe, opcional, entero de 0 a 10 000 mm, y el documento lo lista. No hay que cambiarlo.
  assert.deepEqual(Schema.$defs.object.properties.elevationMm, {type: 'integer', minimum: 0, maximum: 10000, default: 0});
  assert.equal(Schema.$defs.object.required.includes('elevationMm'), false);
  assert.match(read('docs/contracts/FloorPlanProjectV1.md'), /`heightMm` y `elevationMm` opcionales/);
  // Consumidores: R03 y R02-A ya leen la altura como «borde inferior» (arriba = elevationMm + heightMm).
  assert.match(read('js/r03-cabinet-geometry.js'), /const topMm = elevation \+ cabinet\.height;/);
  assert.match(read('js/r02a-ceiling-core.js'), /\(o\.elevationMm \|\| 0\) \+ o\.size\.heightMm/);
  // 3D del editor: coloca el grupo a elevationMm, pero el televisor y el aire acondicionado ya llevan su altura dentro
  // del modelo (1,2 m y 2,2 m). Un televisor con elevationMm = 1000 se vería con el centro a unos 2,2 m.
  const html = read('index.html');
  assert.match(html, /g\.position\.set\(wx\(f\.cx\), M\(f\.elevationMm\|\|0\), wz\(f\.cy\)\);/);
  assert.match(html, /const th = w\*\.5625, yb = 1\.2 - th\/2/);
  assert.match(html, /geo\.translate\(\(w - \.02\)\/2, 2\.2, bz\)/);
  // Revisión de distribución: declara que no mira la altura, y excluye el aire acondicionado por tipo, no por altura.
  assert.match(read('js/layout-review.js'), /\['altura','No se evalúa altura ni elevación: solo huellas en planta\.'\]/);
  assert.match(read('js/layout-review.js'), /HIGH_WALL=new Set\(\['acwall'\]\)/);
  // Ningún control del editor escribe elevationMm hoy (solo lo leen el 3D y los cálculos).
  assert.equal(/elevationMm\s*=/.test(html.replace(/\.elevationMm\s*===/g, '')), false);
});

test('«Desplazar muro» (M08) ya lleva lo colgado con su muro y conserva la altura', () => {
  const t = run('tele'), m = Moves.plan(t.next, 'wal_pasillo-s', 100);
  assert.equal(m.ok, true, m.message);
  assert.deepEqual([obj(m.next, 'obj_tele').position, obj(m.next, 'obj_tele').elevationMm], [{x: 4500, y: 5180}, 1000]);
  assert.deepEqual(H.hostOf(m.next, 'obj_tele'), {kind: 'wall', wallId: 'wal_pasillo-s', mountMm: 1000});
  const e = run('espejo'), m2 = Moves.plan(e.next, 'wal_bano-dorm2', -200);
  assert.equal(m2.ok, true); assert.deepEqual(H.hostOf(m2.next, 'obj_espejo'), {kind: 'wall', wallId: 'wal_bano-dorm2', mountMm: 1200});
});

test('escritura protegida (PSC-41): aplica lo que no se pisa en planta; lo colgado sobre un mueble lo rechaza por un falso solape', () => {
  for (const id of ['espejo', 'cuadro-sobre-puerta', 'lampara-pasillo']) {
    const p = F.piso(), r = run(id), b = H.toBatch(p, r.next, C(id).objectId);
    const pv = Guarded.preview(p, b.ops, {actor: 'person'});
    assert.equal(pv.ok, true, `${id}: ${JSON.stringify(pv.refusal || '')}`);
    assert.deepEqual(strip(pv.next), strip(r.next), id);
    const prop = Guarded.propose(p, b.ops, {actor: 'person', title: 'Colocar'}), ok = Guarded.confirm(prop, {by: 'person'}), res = Guarded.apply(p, ok.proposal);
    assert.equal(res.ok, true); assert.deepEqual(strip(Guarded.undo(res.project, res.undo).project), strip(p), `${id}: deshacer`);
  }
  // Hallazgo: su guarda de distribución usa la revisión del producto, que no mira la altura.
  for (const id of ['tele', 'lampara', 'jarron']) {
    const p = F.piso(), r = run(id), pv = Guarded.preview(p, H.toBatch(p, r.next, C(id).objectId).ops, {actor: 'person'});
    assert.equal(pv.ok, false, id); assert.equal(pv.refusal.code, 'new_conflict', id); assert.equal(pv.refusal.guard, 'distribución', id);
    for (const c of pv.refusal.conflicts) assert.equal(H.verticalReview(r.next).find(f => f.code === c.code && [...f.objects].sort().join() === [...c.objects].sort().join()).verdict, 'libre-en-altura', `${id}: el conflicto es libre en altura`);
  }
  assert.match(Guarded.preview(F.piso(), H.toBatch(F.piso(), run('tele').next, 'obj_tele').ops, {actor: 'person'}).refusal.message, /Mueble de televisión y Televisor quedarían uno encima del otro\./);
});

test('datos de prueba al día y sin texto en chino', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(LAB, 'fixtures/piso.json'), 'utf8')), F.piso());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(LAB, 'fixtures/colocaciones.json'), 'utf8')), F.COLOCACIONES);
  assert.equal(fs.readFileSync(path.join(LAB, 'fixtures/fixtures.js'), 'utf8'), F.browserModule());
  assert.equal(F.piso().extensions, undefined, 'sin enlaces de catálogo huérfanos');
  const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(LAB).filter(f => /\.(js|cjs|html|json|md)$/.test(f))) { const t = fs.readFileSync(f, 'utf8'); assert.equal(CJK.test(t), false, f); assert.equal(/\/(home|tmp)\/[a-z]/.test(t), false, f); }
});

test('aislamiento: el producto no carga el laboratorio y nada fuera de él cambia', () => {
  for (const f of ['index.html', ...fs.readdirSync(path.join(ROOT, 'js')).map(f => 'js/' + f)]) {
    const full = path.join(ROOT, f); if (fs.statSync(full).isDirectory()) continue;
    assert.equal(/psc-63|RubikSurfaceHostLab/.test(fs.readFileSync(full, 'utf8')), false, f);
  }
  let base = null; try { base = execFileSync('git', ['merge-base', 'HEAD', '8312370c9a4c9734c13a5a8957b8379faec2e9d9'], {cwd: ROOT, encoding: 'utf8'}).trim(); } catch {}
  if (base) assert.equal(execFileSync('git', ['diff', '--name-only', base, '--', 'api', 'js', 'index.html', 'tests', '.github', 'docs/contracts', 'labs/sculpt/psc-41', 'labs/sculpt/psc-57/src', 'labs/sculpt/psc-58/src'], {cwd: ROOT, encoding: 'utf8'}).trim(), '');
});
