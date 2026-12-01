'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {chromium} = require('playwright');

const url = process.env.RUBIK_SCULPT_URL || 'http://127.0.0.1:8765';
const out = process.env.RUBIK_SCULPT_EVIDENCE || path.join(os.tmpdir(), 'rubik-sculpt-evidence-' + process.pid);
const fixtures = [
  {plan: 'vector', sheet: 'V-01', width: 4, scale: 60, count: 3, total: 352},
  {plan: 'scan', sheet: 'R-01', width: 5, scale: 50, count: 2, total: 420},
];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function trace(page, kind, coords, metres, expected = 'Trazado guardado.') {
  await page.locator('#tool').selectOption(kind);
  if (metres !== undefined) await page.locator('#metres').fill(String(metres));
  for (const [x, y] of coords) {
    const point = await page.locator('#sheet').evaluate((sheet, [x, y]) => {
      const screen = new DOMPoint(x, y).matrixTransform(sheet.getScreenCTM());
      return {x: screen.x, y: screen.y};
    }, [x, y]);
    await page.mouse.click(Math.round(point.x), Math.round(point.y));
    await pause(125);
  }
  await page.locator('#finish').click();
  await page.waitForFunction(text => document.querySelector('#status').textContent.includes(text), expected);
}

async function download(page, control, filename) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(control).click()]);
  await file.saveAs(path.join(out, filename));
}

async function verify(page, fixture) {
  const {plan, sheet, width, scale, count, total} = fixture;
  const right = 110 + width * scale;
  const bottom = 142 + 3 * scale;
  const rect = (x, y, x2, y2) => [[x, y], [x2, y], [x2, y2], [x, y2]];
  const area = rect(110, 142, right, bottom);
  const hole = rect(110 + scale, 142 + scale, 110 + 2 * scale, 142 + 2 * scale);
  const check = [[80, 142], [80, bottom]];
  await page.locator('#plan').selectOption(plan);
  await trace(page, 'area', area, undefined, 'Verifica las dos cotas');
  assert.equal(await page.locator('#apply').isDisabled(), true);
  assert.equal(await page.locator('#pdf').isDisabled(), true);
  await pause(700);
  await trace(page, 'primary', [[110, 112], [right, 112]], width, 'Primera cota guardada');
  await trace(page, 'check', check, 4, 'Escala incompatible');
  assert.equal(await page.locator('#approve').isDisabled(), true);
  await pause(700);
  // Keep the draft and correct the value on the same pair of endpoints.
  await page.locator('#metres').fill('3');
  await page.locator('#finish').click();
  await page.waitForFunction(() => document.querySelector('#calibrationState').textContent.includes('Escala verificada'));
  await trace(page, 'area', area);
  await trace(page, 'hole', hole);
  await trace(page, 'line', [[110, 142], [right, 142]]);
  await trace(page, 'count', Array.from({length: count}, (_, i) => [right - 29 - 32 * i, bottom - 23]));
  await trace(page, 'area', rect(130, 165, right - 18, bottom - 10), undefined, 'superficies solapadas');
  assert.equal(await page.locator('#apply').isDisabled(), true);
  await page.screenshot({path: path.join(out, sheet + '-solape.png')});
  await pause(1100);
  await page.locator('#discard').click();
  await page.locator('#approve').click();
  await page.waitForFunction(() => document.querySelector('#total').textContent.includes('pendiente de aplicar'));
  await page.locator('#apply').click();
  await page.waitForFunction(value => document.querySelector('#total').textContent.includes(value), String(total));
  await page.locator('#apply').click();
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('ya están aplicadas'));
  assert.match(await page.locator('#total').textContent(), new RegExp(String(total)));
  await page.getByRole('button', {name: 'Pavimento', exact: true}).click();
  assert.match(await page.locator('#status').textContent(), new RegExp(sheet + '-01'));
  assert.equal(await page.locator('#drawing polygon[stroke-width="4"]').count(), 2);
  await page.screenshot({path: path.join(out, sheet + '-presupuesto.png')});
  await pause(1400);
  await download(page, '#pdf', sheet + '-marcado.pdf');
  await download(page, '#report', sheet + '-mediciones.json');
  const artifact = JSON.parse(await fs.readFile(path.join(out, sheet + '-mediciones.json'), 'utf8'));
  assert.deepEqual(artifact.measurements.traces.map(t => [t.unit, t.value]), [['m2', width * 3 - 1], ['m', width], ['unit', count]]);
  assert.deepEqual(artifact.calculated.lines.map(x => x.subtotalNet), [(width * 3 - 1) * 25, width * 8, count * 15]);
  assert.equal(artifact.calculated.totals.net.amount, total);
  assert.equal(artifact.budget.items.length, 3);
  assert.ok(artifact.budget.items.every(x => x.review.status === 'unreviewed'));
  const source = await fs.readFile(path.join(__dirname, 'fixtures', plan + '.pdf'));
  assert.equal(artifact.measurements.sourceSha256, crypto.createHash('sha256').update(source).digest('hex'));
  await page.reload();
  if (plan === 'scan') await page.locator('#plan').selectOption('scan');
  await page.waitForFunction(value => document.querySelector('#total').textContent.includes(value), String(total));
  await pause(900);
  return {sheet, sourceSha256: artifact.measurements.sourceSha256, total, checks: [
    'sin calibrar bloqueado', 'segunda cota incompatible rechazada', 'superficie con deducción',
    'longitud y recuento', 'solape rechazado', 'aprobación explícita', 'aplicación repetida idempotente',
    'estado recuperado tras recarga', 'PDF e informe descargados',
  ]};
}

(async () => {
  await fs.mkdir(out, {recursive: true});
  console.log('Evidencia del recorrido en ' + out);
  const browser = await chromium.launch({channel: 'chrome'});
  const context = await browser.newContext({viewport: {width: 1330, height: 900}, recordVideo: {dir: out, size: {width: 1280, height: 864}}});
  const page = await context.newPage();
  const video = page.video();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !message.text().includes('422')) errors.push(message.text()); });
  try {
    await page.goto(url);
    const results = [];
    for (const fixture of fixtures) results.push(await verify(page, fixture));
    assert.deepEqual(errors, []);
    await fs.writeFile(path.join(out, 'comprobaciones.json'), JSON.stringify({browser: browser.version(), results, errors}, null, 2) + '\n');
    await context.close();
    const from = await video.path();
    await fs.rename(from, path.join(out, 'recorrido.webm'));
  } catch (error) {
    console.error(await page.locator('#rows').innerText(), await page.locator('#status').innerText());
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
