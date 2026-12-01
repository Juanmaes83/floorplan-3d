'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {chromium} = require('playwright');

const URL = process.env.RUBIK_SCULPT_URL || 'http://127.0.0.1:8765';
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const area = (points, holes = []) => ({kind: 'area', points, holes});
const line = points => ({kind: 'line', points});
const count = points => ({kind: 'count', points});
const lShape = area([[110, 142], [350, 142], [350, 202], [230, 202], [230, 322], [110, 322]], [
  rect(130, 170, 30, 30), rect(175, 240, 30, 30),
]);
const adjacent = area(rect(230, 202, 120, 120));
const bent = line([[110, 142], [350, 142], [350, 322]]);
const diagonal = line([[350, 322], [110, 142]]);
const symbols = count([[260, 299], [292, 299], [321, 299]]);
const normal = {
  plan: 'vector',
  primary: {points: [[110, 112], [350, 112]], metres: 4},
  check: {points: [[80, 142], [80, 322]], metres: 3},
};
const defaultOutput = path.join(os.tmpdir(), 'rubik-sculpt-complex-' + process.pid);
const output = process.env.RUBIK_SCULPT_EVIDENCE || defaultOutput;

async function open(page, reload = false) {
  if (reload) await page.reload();
  else await page.goto(URL);
  await page.waitForFunction(() => !document.getElementById('plan').disabled);
}

async function post(page, payload, endpoint = '/api/evaluate') {
  return page.evaluate(async ({payload, endpoint}) => {
    const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)});
    const mime = response.headers.get('content-type');
    return {status: response.status, body: mime.includes('json') ? await response.json() : mime};
  }, {payload, endpoint});
}

async function drawTrace(page, tool, points, metres) {
  await page.locator('#tool').selectOption(tool);
  if (metres !== undefined) await page.locator('#metres').fill(String(metres));
  for (const point of points) {
    const mapped = await page.locator('#sheet').evaluate((sheet, [x, y]) => {
      const position = new DOMPoint(x, y).matrixTransform(sheet.getScreenCTM());
      return [Math.round(position.x), Math.round(position.y)];
    }, point);
    await page.mouse.click(...mapped);
  }
}

async function submitTrace(page, tool, points, metres) {
  await drawTrace(page, tool, points, metres);
  await page.locator('#finish').click();
  await page.waitForFunction(() => !document.getElementById('tool').disabled);
  assert.notEqual(await page.locator('#status').getAttribute('data-error'), 'true');
}

async function calibrate(page) {
  await submitTrace(page, 'primary', normal.primary.points, normal.primary.metres);
  await submitTrace(page, 'check', normal.check.points, normal.check.metres);
}

async function save(page, control, filename) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(control).click()]);
  await file.saveAs(path.join(output, filename));
}

async function browserRun(page) {
  await open(page);
  await calibrate(page);
  await submitTrace(page, 'area', lShape.points);
  for (const hole of lShape.holes) await submitTrace(page, 'hole', hole);
  await submitTrace(page, 'area', adjacent.points);
  await submitTrace(page, 'line', bent.points);
  await drawTrace(page, 'line', [[170, 142], [410, 142]]);
  await page.locator('#finish').click();
  await page.locator('#drawing polyline[data-shared]').waitFor({state: 'attached'});
  assert.match(await page.locator('#status').innerText(), /3 m de longitud compartida/);
  await page.screenshot({path: path.join(output, 'solape-lineal.png')});
  await page.locator('#discard').click();
  await submitTrace(page, 'line', diagonal.points);
  await submitTrace(page, 'count', symbols.points);
  const approve = page.locator('#approve');
  await approve.click();
  await page.locator('#apply').click();
  await page.waitForFunction(() => document.getElementById('total').textContent.includes('428,50'));
  await page.getByRole('button', {name: 'Pavimento', exact: true}).click();
  await page.screenshot({path: path.join(output, 'presupuesto-complejo.png')});
  await save(page, '#pdf', 'plano-complejo-marcado.pdf');
  await save(page, '#report', 'mediciones-complejas.json');
  const doc = JSON.parse(await fs.readFile(path.join(output, 'mediciones-complejas.json'), 'utf8'));
  assert.deepEqual(doc.measurements.traces.map(t => [t.unit, t.value]), [['m2', 7.5], ['m2', 4], ['m', 7], ['m', 5], ['unit', 3]]);
  assert.deepEqual(doc.calculated.lines.map(t => t.subtotalNet), [287.5, 96, 45]);
  assert.equal(doc.calculated.totals.net.amount, 428.5);
  await open(page, true);
  assert.match(await page.locator('#total').innerText(), /428,50/);
  // The earlier laboratory saved applied flags and the report without a revision or a separate snapshot.
  await page.evaluate(() => {
    const key = 'sculpt-opentakeoff-v1-vector';
    const saved = JSON.parse(localStorage.getItem(key));
    delete saved.revision;
    delete saved.appliedReport;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await open(page, true);
  assert.match(await page.locator('#total').innerText(), /428,50/);
  assert.ok(await page.locator('#pdf').isEnabled());
  return {quantities: [7.5, 4, 7, 5, 3], net: 428.5};
}

async function concurrentRun(context, reverse = false) {
  const a = await context.newPage();
  const b = await context.newPage();
  const [writer, stale] = reverse ? [b, a] : [a, b];
  try {
    await open(writer);
    await calibrate(writer);
    await open(stale);
    await drawTrace(stale, 'line', bent.points);
    await submitTrace(writer, 'area', lShape.points);
    await writer.locator('#approve').click();
    await writer.locator('#apply').click();
    await writer.waitForFunction(() => document.getElementById('total').textContent.includes('200,00'));
    await stale.locator('#conflict').waitFor();
    assert.ok(await stale.locator('#finish').isDisabled());
    const draftSelector = '#drawing polyline[stroke="#96522c"]';
    const before = await stale.locator(draftSelector).getAttribute('points');
    if (!reverse) await stale.screenshot({path: path.join(output, 'pestana-en-conflicto.png')});
    await stale.locator('#loadSaved').click();
    await stale.locator('#conflict').waitFor({state: 'hidden'});
    assert.equal(await stale.locator(draftSelector).getAttribute('points'), before);
    assert.match(await stale.locator('#total').innerText(), /200,00/);
    await stale.locator('#finish').click();
    await stale.waitForFunction(() => !document.getElementById('tool').disabled);
    assert.match(await stale.locator('#budgetState').innerText(), /Se conserva el presupuesto/);
    assert.match(await stale.locator('#total').innerText(), /200,00/);
    assert.match(await stale.locator('#rows').innerText(), /7 m/);
    if (!reverse) {
      await stale.screenshot({path: path.join(output, 'borrador-y-presupuesto-conservado.png')});
      await save(stale, '#report', 'presupuesto-conservado.json');
      const saved = JSON.parse(await fs.readFile(path.join(output, 'presupuesto-conservado.json'), 'utf8'));
      assert.deepEqual(saved.measurements.traces.map(t => [t.kind, t.value]), [['area', 8]]);
      assert.equal(saved.calculated.totals.net.amount, 200);
      await save(stale, '#pdf', 'presupuesto-conservado.pdf');
    }
    await stale.locator('#approve').click();
    await stale.locator('#apply').click();
    await stale.waitForFunction(() => document.getElementById('total').textContent.includes('256,00'));
    await open(writer, true);
    assert.match(await writer.locator('#total').innerText(), /256,00/);
    return {preserved: 200, reapplied: 256, draftPreserved: true};
  } finally { await context.close(); }
}

async function simultaneousRun(context) {
  const a = await context.newPage();
  const b = await context.newPage();
  try {
    await open(a);
    await calibrate(a);
    await open(b);
    await drawTrace(a, 'area', adjacent.points);
    await drawTrace(b, 'line', bent.points);
    // Both saves queue against the same snapshot before either can write it.
    const key = 'sculpt-opentakeoff-v1-vector';
    await a.evaluate(name => new Promise(ready => {
      navigator.locks.request(name, () => new Promise(release => { window.releaseTestLock = release; ready(); }));
    }), key);
    await Promise.all([a.locator('#finish').click(), b.locator('#finish').click()]);
    await a.waitForFunction(async name => (await navigator.locks.query()).pending.filter(lock => lock.name === name).length === 2, key);
    await a.evaluate(() => window.releaseTestLock());
    await Promise.all([a, b].map(page => page.waitForFunction(() => !document.getElementById('tool').disabled)));
    const staleTabs = await Promise.all([a, b].map(page => page.locator('#conflict').isVisible()));
    assert.equal(staleTabs.filter(Boolean).length, 1);
    const loser = staleTabs[0] ? a : b;
    assert.match(await loser.locator('#status').innerText(), /guardado se ha detenido/);
    assert.equal(await loser.locator('#drawing polyline[stroke="#96522c"]').count(), 1);
    const saved = await a.evaluate(name => JSON.parse(localStorage.getItem(name)), key);
    return {winnerCount: saved.traces.length, losingDraftPreserved: true};
  } finally { await context.close(); }
}

(async () => {
  await fs.mkdir(output, {recursive: true});
  const browser = await chromium.launch({channel: 'chrome'});
  const desktop = {viewport: {width: 1330, height: 900}};
  const context = await browser.newContext(desktop);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const results = [];
  async function check(name, run, expected) {
    let actual;
    try {
      actual = await run();
      assert.deepEqual(actual, expected);
      results.push({name, status: 'PASS', actual});
    } catch (error) {
      results.push({name, status: 'FAIL', expected, actual, detail: error.message});
    }
  }
  try {
    await open(page);
    const send = async (traces, override = {}) => post(page, {...normal, traces, ...override});
    const status = async (traces, override) => (await send(traces, override)).status;
    await check('L cóncava, dos deducciones, zona adyacente, polilínea y diagonal 3-4-5', async () => {
      const response = await send([lShape, adjacent, bent, diagonal, symbols]);
      return response.body.traces.map(trace => trace.value);
    }, [7.5, 4, 7, 5, 3]);
    await check('Dos áreas con borde común se admiten', () => status([area(rect(100, 100, 120, 60)), area(rect(220, 100, 60, 60))]), 200);
    await check('Un punto de contacto entre áreas se admite', () => status([area(rect(100, 100, 60, 60)), area(rect(160, 160, 60, 60))]), 200);
    await check('Solape positivo de un punto de PDF de anchura', () => status([area(rect(100, 100, 60, 60)), area(rect(159, 100, 60, 60))]), 422);
    await check('Duplicado con vértices en orden inverso', () => status([adjacent, area([...adjacent.points].reverse())]), 422);
    await check('Polígono cruzado', () => status([area([[120, 150], [240, 250], [240, 150], [120, 250]])]), 422);
    await check('Deducciones que se solapan', () => status([area(rect(100, 100, 250, 250), [rect(120, 120, 80, 80), rect(160, 160, 80, 80)])]), 422);
    await check('Deducción que sale del contorno', () => status([area(rect(100, 100, 120, 120), [rect(200, 200, 40, 40)])]), 422);
    await check('Deducción tangente al contorno', () => status([area(rect(100, 100, 120, 120), [rect(100, 110, 40, 40)])]), 422);
    await check('Duplicado en recuento parcial', () => status([symbols, count([[260, 299], [115, 150]])]), 422);
    await check('Solape parcial de longitudes', async () => {
      const {status: responseStatus, body} = await send([line([[110, 142], [350, 142]]), line([[170, 142], [410, 142]])]);
      return {
        status: responseStatus,
        acceptedMetres: body.traces?.reduce((sum, trace) => sum + trace.value, 0) ?? null,
        shared: body.sharedSegments?.flat().map(([x, y]) => [x, y]).sort((a, b) => a[0] - b[0]),
      };
    }, {status: 422, acceptedMetres: null, shared: [[170, 142], [350, 142]]});
    await check('Tramos lineales consecutivos con extremo común', () => status([line([[110, 142], [230, 142]]), line([[230, 142], [350, 142]])]), 200);
    await check('Cruce de dos tramos lineales en un punto', () => status([line([[110, 142], [350, 142]]), line([[220, 100], [220, 250]])]), 200);
    await check('Retroceso parcial dentro de la misma polilínea', () => status([line([[110, 142], [350, 142], [170, 142]])]), 422);
    await check('Autocruce de una polilínea en un punto', () => status([line([[110, 142], [350, 322], [350, 142], [110, 322]])]), 200);
    await check('Escala dentro del umbral, desviación 1,67 %', () => status([], {check: {points: [[80, 142], [80, 319]], metres: 3}}), 200);
    await check('Escala fuera del umbral, desviación 2,22 %', () => status([], {check: {points: [[80, 142], [80, 318]], metres: 3}}), 422);
    await check('Escala exactamente en el 2 %', () => status([], {check: {points: [[80, 142], [80, 295]], metres: 2.5}}), 200);
    await check('Escala inmediatamente por debajo del 2 %', () => status([], {check: {points: [[80, 142], [80, 294.999999]], metres: 2.5}}), 200);
    await check('Escala inmediatamente por encima del 2 %', () => status([], {check: {points: [[80, 142], [80, 295.000001]], metres: 2.5}}), 422);
    await check('Verificar con cotas paralelas', () => status([], {check: {points: [[100, 150], [280, 150]], metres: 3}}), 422);
    await check('Coordenadas fuera de página', () => status([count([[-1, 150]])]), 422);
    const strips = Array.from({length: 24}, (_, index) => area(rect(110 + index * 6, 142, 6, 60)));
    await check('24 zonas contiguas de 0,1 m² suman 2,4 m²', async () => {
      const response = await send(strips);
      return Number(response.body.traces.reduce((sum, trace) => sum + trace.value, 0).toFixed(3));
    }, 2.4);
    await check('Se conserva el límite declarado de 24 trazados', () => status([...strips, area(rect(254, 142, 6, 60))]), 422);
    await check('Exportación de trazados pendientes de revisión', async () => (await post(page, {...normal, traces: [adjacent]}, '/api/export')).status, 422);
    await check('UI real: mediciones complejas, presupuesto, PDF, JSON y reapertura', () => browserRun(page), {quantities: [7.5, 4, 7, 5, 3], net: 428.5});
    await check('Guardar en A y después en B con borrador anterior',
      async () => concurrentRun(await browser.newContext(desktop)), {preserved: 200, reapplied: 256, draftPreserved: true});
    await check('Guardar en B y después en A con borrador anterior',
      async () => concurrentRun(await browser.newContext(desktop), true), {preserved: 200, reapplied: 256, draftPreserved: true});
    await check('Dos guardados simultáneos contra la misma revisión',
      async () => simultaneousRun(await browser.newContext(desktop)), {winnerCount: 1, losingDraftPreserved: true});
    await check('Errores de JavaScript en la sesión principal', async () => errors, []);
    const report = {browser: browser.version(), results};
    await fs.writeFile(path.join(output, 'resultado-complejo.json'), JSON.stringify(report, null, 2) + '\n');
    for (const result of results) console.log(result.status + ' ' + result.name + (result.detail ? ' · ' + result.detail.replaceAll('\n', ' ') : ''));
    console.log('Evidencia en ' + output);
    if (results.some(result => result.status === 'FAIL')) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
