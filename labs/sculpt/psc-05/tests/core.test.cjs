/* SCULPT PSC-05 · Pruebas de la verificación honesta (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-05/tests/core.test.cjs
 * D = principio del donante (verify-scene.ts, scene-issue-groups.ts, scene-check-policy.ts, scene-review.ts); R = propias. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Diagnostics = require(path.join(ROOT, 'tools/rubik-mcp/src/diagnostics.cjs'));
const V = require('../src/verify-core.js');
const F = require('../fixtures/build.cjs');
const Base = require('../../psc-78/fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const HAN = (...cp) => String.fromCodePoint(...cp);
const codes = r => r.groups.map(g => g.code);
const status = r => Object.fromEntries(r.checks.map(c => [c.id, c.status]));
const diagnose = p => Diagnostics.diagnose({inspect: async () => ({snapshot: {}, project: p})});
const NAMES = ['tal', 'corregida', 'asistente', 'invalida'];

test('R · proyectos de prueba: válidos (salvo «invalida»), fixtures.js coincide y solo difieren en lo declarado', () => {
  for (const k of ['tal', 'corregida', 'asistente']) assert.doesNotThrow(() => Core.validate(F[k](), {strict: true}), k);
  assert.throws(() => Core.validate(F.invalida(), {strict: true}), /mat_borrado/);
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
  for (const k of NAMES) assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname, `../fixtures/${k}.json`), 'utf8')), F[k](), k);
  const base = Base.obra(), tal = F.tal();
  // «tal» es la vivienda de PSC-78 con el aparador en su sitio original (PSC-78 ya está corregido); nada más cambia.
  const orig = Base.obra(); orig.objects.find(o => o.id === 'obj_aparador').position.x = 7000;
  assert.deepEqual({...tal, id: base.id, name: base.name}, orig, '«tal» es la vivienda de PSC-78 con el aparador original');
  assert.equal(base.objects.find(o => o.id === 'obj_aparador').position.x, 5900, 'PSC-78 ya está corregido');
  assert.equal(F.corregida().objects.find(o => o.id === 'obj_aparador').position.x, 5900);
  assert.ok(!CJK.test(JSON.stringify(NAMES.map(k => F[k]()))));
});

test('D · registro de comprobaciones con orden; registrar de nuevo sustituye; una que falla no tumba a las demás', () => {
  assert.deepEqual(V.checks().map(c => c.id), ['contract', 'tracing', 'access', 'plan', 'layout', 'materials', 'mcp']);
  V.register({id: 'probe', order: 25, label: 'Prueba', source: 'test', run: () => ({status: 'checked', findings: [{code: 'x', severity: 'warning', message: 'uno', elements: []}], notChecked: []})});
  V.register({id: 'probe', order: 25, label: 'Prueba', source: 'test', run: () => { throw new Error('rota'); }});
  try {
    assert.deepEqual(V.checks().map(c => c.id), ['contract', 'tracing', 'access', 'probe', 'plan', 'layout', 'materials', 'mcp']);
    const r = V.verify(F.corregida());
    assert.equal(r.checks.find(c => c.id === 'probe').status, 'failed');
    assert.match(r.checks.find(c => c.id === 'probe').reason, /rota/);
    assert.equal(status(r).layout, 'partial', 'las siguientes se ejecutan');
  } finally { V.unregister('probe'); }
  assert.equal(V.checks().length, 7);
});

test('R · hallazgo: en la vivienda de PSC-78 tal como se publicó, la puerta de entrada choca con el aparador; apartarlo lo resuelve', () => {
  const r = V.verify(F.tal());
  assert.equal(r.groups[0].code, 'door-blocked');
  assert.deepEqual(r.findings[0].elements, ['opn_acceso', 'obj_aparador']);
  assert.ok(r.findings[0].measured < V.DOOR_STOPPED_DEG);
  assert.equal(r.verdict.text, 'Con avisos: 1 aviso (impide usar la vivienda) y 4 notas.');
  const s = V.since(F.tal(), F.corregida());
  assert.deepEqual(s.groups, [{kind: 'objects', label: 'Objetos', created: 0, changed: 1, deleted: 0, ids: {created: [], changed: ['obj_aparador'], deleted: []}}]);
  assert.deepEqual(s.findings.resolved.map(f => f.code), ['door-blocked']);
  assert.deepEqual(s.findings.added, []);
  // La corrección ya publicada en PSC-78 queda igual que «corregida»: sin aviso de puerta.
  assert.ok(!V.verify(Base.obra()).findings.some(f => f.code === 'door-blocked'));
});

test('D · grupos: primero lo que impide usar la casa, las notas al final; las notas no cuentan como avisos', () => {
  const r = V.verify(F.asistente());
  assert.deepEqual(codes(r), ['room-unreachable', 'W3', 'door-opening-width', 'W4', 'material-unused', 'material-duplicate', 'catalog-orphan']);
  assert.deepEqual(r.groups.map(g => g.severity), ['warning', 'warning', 'warning', 'info', 'info', 'info', 'info']);
  const c = V.verify(F.corregida());
  assert.equal(c.hasIssues, false, 'solo notas');
  assert.ok(c.groups.every(g => g.severity === 'info'));
  // Varios hallazgos de la misma clase: un grupo con su recuento y los elementos que toca.
  const g = V.group([{code: 'W3', severity: 'warning', priority: 1, elements: ['a'], message: 'm1', title: 't'}, {code: 'W3', severity: 'warning', priority: 1, elements: ['a', 'b'], message: 'm2', title: 't'}], id => id.toUpperCase());
  assert.deepEqual([g[0].count, g[0].message, g[0].elements], [2, '2 hallazgos en 2 elementos.', [{id: 'a', name: 'A', count: 2}, {id: 'b', name: 'B', count: 1}]]);
});

test('R · veredicto honesto: «sin avisos en lo comprobado» solo si todo se comprobó; nunca «cumple» ni «correcto»', async () => {
  assert.equal(V.verify(F.corregida()).verdict.state, 'partial', 'hay comprobaciones parciales o sin ejecutar');
  const saved = ['plan', 'layout', 'mcp'].map(V.get);
  try {
    for (const c of saved) V.unregister(c.id);
    const r = V.verify(F.corregida());
    assert.deepEqual([r.verdict.state, r.verdict.text], ['clear', 'Sin avisos en lo comprobado.']);
  } finally { for (const c of saved) V.register(c); }
  assert.deepEqual(V.checks().map(c => c.id), ['contract', 'tracing', 'access', 'plan', 'layout', 'materials', 'mcp']);
  for (const k of NAMES) {
    const r = V.verify(F[k](), {diagnostics: k === 'invalida' ? null : await diagnose(F[k]())});
    const text = JSON.stringify([r.verdict, r.findings.map(f => f.message), r.groups.map(g => g.title), r.notChecked]);
    assert.ok(!/cumple|correct[oa]|apto|homolog|certific/i.test(text.replace(/no certifica|ni certificación/gi, '')), k);
    assert.match(r.disclaimer, /No es una comprobación normativa ni estructural/);
  }
});

test('R · proyecto inválido: se bloquea, se dice por qué y no se ejecuta nada más', () => {
  const r = V.verify(F.invalida());
  assert.equal(r.verdict.state, 'blocked');
  assert.deepEqual(codes(r), ['invalid']);
  assert.match(r.findings[0].message, /mat_borrado/);
  assert.deepEqual(Object.values(status(r)), ['failed', 'not_run', 'not_run', 'not_run', 'not_run', 'not_run', 'not_run']);
  assert.deepEqual(r.notChecked.map(n => n.what), ['Otros errores del contrato']);
});

test('R · acceso: estancia sin puerta ni paso; sin entrada se dice una vez (política); las ventanas no son acceso', () => {
  const r = V.verify(F.asistente());
  assert.deepEqual(r.findings.filter(f => f.code === 'room-unreachable').map(f => f.elements), [['rom_cocina']]);
  assert.match(r.findings[0].message, /No se llega a «Cocina»/);
  const q = F.corregida(); q.openings = q.openings.filter(o => o.id !== 'opn_acceso');
  const s = V.verify(q);
  assert.deepEqual(s.findings.filter(f => ['no-entrance', 'room-unreachable'].includes(f.code)).map(f => f.code), ['no-entrance']);
  assert.equal(s.policy.filter(x => x.rule === 'unreachable-without-entrance').length, 4, 'las cuatro estancias, declaradas como quitadas');
  // La balconera (ventana) da al exterior, pero no cuenta como entrada.
  assert.ok(q.openings.some(o => o.kind === 'window'));
});

test('R · referencias orientativas: un hallazgo con su medida; la falta de dato va a «sin comprobar», no a hallazgos', () => {
  const r = V.verify(F.asistente());
  const door = r.findings.find(f => f.code === 'door-opening-width');
  assert.deepEqual([door.elements, door.measured, door.reference, door.unit], [['opn_p-armario'], 600, 700, 'mm']);
  assert.equal(door.message, 'Puerta 600 mm · Dormitorio: 600 mm, por debajo de la referencia orientativa de 700 mm.');
  assert.ok(!r.findings.some(f => f.code === 'declared-room-height'));
  assert.ok(r.notChecked.some(n => n.what === 'Altura libre de las estancias' && /4 elementos: Salón, Cocina, Comedor, Dormitorio/.test(n.why)));
  assert.ok(r.notChecked.some(n => n.what === 'Normativa' && /orientativas/.test(n.why)));
  assert.equal(status(r).plan, 'partial');
});

test('R · dar la holgura mínima convierte «sin comprobar» en comprobado, con sus hallazgos', () => {
  const a = V.verify(F.corregida());
  assert.ok(a.notChecked.some(n => n.what === 'Holgura entre muebles'));
  const b = V.verify(F.corregida(), {clearanceMm: 600});
  assert.ok(!b.notChecked.some(n => n.what === 'Holgura entre muebles'));
  const f = b.findings.find(x => x.code === 'clearance');
  assert.deepEqual([f.elements, f.measured, f.reference], [['obj_sofa', 'obj_mesa-centro'], 250, 600]);
  assert.match(f.message, /«Sofá» y «Mesa de centro» quedan a 250 mm/);
});

test('D · política: lo que el diagnóstico MCP repite no se cuenta dos veces, y se declara', async () => {
  const p = F.asistente(), d = await diagnose(p);
  const r = V.verify(p, {diagnostics: d});
  assert.equal(status(r).mcp, 'checked');
  assert.deepEqual(r.policy.map(x => x.rule).sort(), ['mcp-repeats-tracing', 'mcp-repeats-w3', 'same-door-twice']);
  assert.equal(r.findings.filter(f => f.code === 'W4').length, 1);
  assert.ok(!r.findings.some(f => f.code === 'spatial-relation'), 'el sofá ya lo da W3');
  assert.equal(r.notChecked.filter(n => n.element === 'opn_p-sin-giro').length, 1);
  assert.deepEqual(codes(r), codes(V.verify(p)), 'con o sin MCP, los mismos grupos');
  const n = V.verify(p);
  assert.deepEqual([status(n).mcp, n.checks.find(c => c.id === 'mcp').reason], ['not_run', 'Solo se ejecuta en Node, con el servidor MCP; en esta página no está disponible.']);
});

test('D · desde la verificación anterior: qué cambió por clase y qué hallazgos son nuevos, se resolvieron o siguen', () => {
  const s = V.since(F.corregida(), F.asistente());
  assert.deepEqual(s.groups.map(g => [g.kind, g.created, g.changed, g.deleted]), [['openings', 0, 1, 2], ['objects', 0, 1, 0]]);
  assert.deepEqual(s.groups[0].ids.deleted, ['opn_hueco-paso', 'opn_p-salon-cocina']);
  assert.deepEqual(s.findings.added.map(f => f.code), ['room-unreachable', 'W3', 'door-opening-width']);
  assert.deepEqual([s.findings.resolved, s.findings.unverified], [[], []]);
  assert.equal(s.findings.kept.length, 4);
  assert.deepEqual(s.totals, {created: 0, changed: 2, deleted: 2});
  // Recuentos exactos, ids enumerados como mucho 12 por clase.
  const many = F.corregida();
  for (let i = 0; i < 20; i++) many.objects.push({...many.objects[0], id: `obj_extra-${String(i).padStart(2, '0')}`});
  const m = V.since(F.corregida(), many).groups.find(g => g.kind === 'objects');
  assert.deepEqual([m.created, m.ids.created.length], [20, V.IDS_PER_KIND]);
});

test('R · honestidad de la comparación: lo que deja de comprobarse no cuenta como resuelto', () => {
  const tal = F.tal(), cor = F.corregida();
  const before = V.verify(tal, {clearanceMm: 600}), after = V.verify(cor);
  const s = V.since(tal, cor, {before, after});
  assert.deepEqual(s.findings.resolved.map(f => f.code), ['door-blocked'], 'la puerta se arregló de verdad');
  assert.deepEqual(s.findings.unverified.map(f => f.code), ['clearance'], 'la holgura ya no se mide: no está resuelta');
  // Una puerta que pierde su bisagra registrada deja de poder comprobarse: tampoco es «resuelto».
  const noSwing = F.tal(); delete noSwing.openings.find(o => o.id === 'opn_acceso').swing;
  const t = V.since(tal, noSwing);
  assert.deepEqual([t.findings.resolved.length, t.findings.unverified.map(f => f.code)], [0, ['door-blocked']]);
  // Con un proyecto inválido después, nada de lo anterior está resuelto.
  const u = V.since(cor, F.invalida());
  assert.deepEqual(u.findings.resolved, []);
  assert.equal(u.findings.unverified.length, V.verify(cor).findings.length);
});

test('R · nombres visibles: nada en chino ni ids técnicos en los mensajes', async () => {
  for (const k of NAMES) {
    const p = F[k](), r = V.verify(p, {clearanceMm: 600, diagnostics: k === 'invalida' ? null : await diagnose(p)});
    const shown = [...r.findings.filter(f => f.code !== 'invalid').map(f => f.message), ...r.findings.flatMap(f => f.names), ...r.notChecked.map(n => n.why), ...r.groups.flatMap(g => g.elements.map(e => e.name))].join('\n');
    assert.ok(!/\b(opn|wal|rom|obj|mat|prj)_[a-z0-9-]/.test(shown), k + ': ' + (shown.match(/\b(opn|wal|rom|obj|mat|prj)_\S+/) || [''])[0]);
    assert.ok(!CJK.test(JSON.stringify(r)), k);
  }
  const p = F.asistente(); p.rooms[1].name = HAN(0x53a8, 0x623f); p.objects[0].name = HAN(0x6c99, 0x53d1);
  const r = V.verify(p);
  assert.ok(!CJK.test(JSON.stringify(r)));
  assert.match(r.findings[0].message, /«Estancia 2»/);
  assert.ok(r.findings.find(f => f.code === 'W3').names.includes('Sofá'));
});

test('R · verificar no cambia el proyecto', () => {
  for (const k of NAMES) { const p = F[k](), before = JSON.stringify(p); V.verify(p, {clearanceMm: 600}); V.since(p, F.corregida()); assert.equal(JSON.stringify(p), before, k); }
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-05|verify-core|RubikVerifyLab/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
