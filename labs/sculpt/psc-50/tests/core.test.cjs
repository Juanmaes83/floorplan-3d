/* SCULPT PSC-50 · Casos de seguridad contra el código REAL de api/ (Node) y aislamiento del laboratorio.
 *   node --test labs/sculpt/psc-50/tests/core.test.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../../..'), LAB = path.resolve(__dirname, '..');
const F = require('../fixtures/build.cjs'), LESSONS = require('../src/lessons.js');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
let memo; const results = async () => {
  if (memo) return memo;
  // Ningún caso puede salir a la red: los manejadores reciben un fetch espía; el global queda prohibido.
  const real = globalThis.fetch; let leaked = 0; globalThis.fetch = async () => { leaked++; throw Error('red prohibida en las pruebas'); };
  try { memo = await F.results(); } finally { globalThis.fetch = real; }
  assert.equal(leaked, 0, 'ningún manejador usó el fetch global'); return memo;
};
const byId = async id => (await results()).find(c => c.id === id);

test('todos los casos contra api/ se cumplen', async () => {
  const r = await results(), failed = r.filter(c => !c.holds);
  assert.deepEqual(failed.map(c => `${c.id}: ${c.observed}`), []);
  assert.equal(r.length, 22);
  assert.equal(new Set(r.map(c => c.id)).size, r.length, 'identificadores únicos');
});

test('veredictos: 6 hallazgos (2 media, 3 baja, 1 informativa), 1 de plataforma, el resto protegido', async () => {
  const r = await results(), of = v => r.filter(c => c.verdict === v).map(c => c.id);
  assert.deepEqual(of('hallazgo'), ['origen-esquema', 'origen-copias', 'ver-usuario', 'render-por-instancia', 'render-bloqueo-comun', 'url-ubicacion']);
  assert.deepEqual(of('plataforma'), ['origen-forwarded']);
  assert.deepEqual(r.filter(c => c.verdict === 'hallazgo').map(c => c.severity), ['baja', 'baja', 'informativa', 'media', 'media', 'baja']);
  for (const c of r) {
    if (c.verdict === 'hallazgo') assert.ok(c.fix && c.fix.length > 20, `${c.id} propone qué hacer`);
    else { assert.equal(c.severity, null, c.id); assert.equal(c.fix, undefined, c.id); }
  }
});

test('lo observado es concreto: códigos HTTP, lecturas del almacén y reglas de cada función', async () => {
  assert.match((await byId('publicar-codigo')).observed, /llamadas al almacén: 0$/);
  assert.match((await byId('ver-solo-lo-publicado')).observed, /lecturas: 0$/);
  assert.match((await byId('ver-caducado')).observed, /^caducado 410 · POST 405 · sin configurar 503 · lecturas: 0$/);
  assert.equal((await byId('origen-copias')).observed, '_share-auth: admite · photo-reform: rechaza · render: admite · assistant: admite');
  assert.match((await byId('render-bloqueo-comun')).observed, /antes 400 · tras 20 intentos falsos 429/);
  assert.match((await byId('render-por-instancia')).observed, /tope 10\/h; dos instancias han reservado 20/);
  assert.equal((await byId('url-vigilancia')).observed, 'js/surface-ui.js:licenseUrl · js/territory-ui.js:license.url');
});

test('lecciones: seis, cada caso pertenece a una y cada una cita donante y RUBIK que existen', async () => {
  assert.deepEqual(LESSONS.map(l => l.id), ['L1', 'L2', 'L3', 'L4', 'L5', 'L6']);
  const ids = new Set(LESSONS.map(l => l.id));
  for (const c of await results()) assert.ok(ids.has(c.lesson), c.id);
  const donor = path.resolve(ROOT, '../donors/pascal-baseline');
  for (const l of LESSONS) for (const f of l.rubik.split(' · ')) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  if (fs.existsSync(donor)) for (const l of LESSONS) for (const f of l.donor.split(' · ')) {
    const full = f.startsWith('lib/') ? 'apps/editor/' + f : f;
    assert.ok(fs.existsSync(path.join(donor, full)), full);
  }
});

test('evidencia publicada = resultado de hoy (JSON y módulo de la página)', async () => {
  const r = await results();
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(LAB, 'fixtures/api-results.json'), 'utf8')), r);
  assert.equal(fs.readFileSync(path.join(LAB, 'fixtures/api-results.js'), 'utf8'), F.browserModule(r));
});

test('aislamiento: el producto no carga el laboratorio y api/, js/ e index.html no cambian', () => {
  for (const f of ['index.html', ...fs.readdirSync(path.join(ROOT, 'js')).map(f => 'js/' + f), ...fs.readdirSync(path.join(ROOT, 'api')).map(f => 'api/' + f)]) {
    const full = path.join(ROOT, f); if (fs.statSync(full).isDirectory()) continue;
    assert.equal(/psc-50|RubikPsc50/.test(fs.readFileSync(full, 'utf8')), false, f);
  }
  let base = null; try { base = execFileSync('git', ['merge-base', 'HEAD', 'e8cb070c05412720971e89dd96323de4a6d4d9fa'], {cwd: ROOT, encoding: 'utf8'}).trim(); } catch {}
  if (base) assert.equal(execFileSync('git', ['diff', '--name-only', base, '--', 'api', 'js', 'index.html', 'tests', '.github', 'docs/contracts'], {cwd: ROOT, encoding: 'utf8'}).trim(), '', 'sin cambios fuera del laboratorio');
});

test('ningún texto en chino en el laboratorio (los datos privados se revisan antes de publicar, fuera del repositorio)', () => {
  const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  // Los casos tampoco nombran rutas locales.
  for (const f of walk(LAB).filter(f => /\.(js|mjs|cjs|html|json|md)$/.test(f))) {
    const t = fs.readFileSync(f, 'utf8');
    assert.equal(CJK.test(t), false, f);
    assert.equal(/\/(home|tmp)\/[a-z]/.test(t), false, `ruta local en ${f}`);
  }
});
