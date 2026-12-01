'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {chromium} = require('playwright');

const out = process.env.RUBIK_SCULPT_EVIDENCE || path.join(os.tmpdir(), 'rubik-sculpt-sheets-' + process.pid);
const url = process.env.RUBIK_SCULPT_URL || 'http://127.0.0.1:8765';
const hi = ms => new Promise(resolve => setTimeout(resolve, ms));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

async function trace(page, kind, points, {metres, offset = 0} = {}) {
  await page.locator('#tool').selectOption(kind);
  if (metres !== undefined) await page.locator('#metres').fill(String(metres));
  for (const point of points) {
    const [x, y] = await page.locator('#sheet').evaluate((sheet, [px, py]) => {
      const screen = new DOMPoint(px, py).matrixTransform(sheet.getScreenCTM());
      return [Math.round(screen.x), Math.round(screen.y)];
    }, point);
    await page.mouse.move(x + offset, y + offset);
    if (offset) assert.equal(await page.locator('#snapDot').getAttribute('cx'), String(point[0]));
    await page.mouse.click(x + offset, y + offset);
    await hi(125);
  }
  await page.locator('#finish').click();
  await page.waitForFunction(() => !document.getElementById('tool').disabled);
  assert.notEqual(await page.locator('#status').getAttribute('data-error'), 'true');
}

async function measure(page, width, scale, transform = point => point, snapped = true) {
  const right = 110 + width * scale;
  const bottom = 142 + 3 * scale;
  const map = points => points.map(transform);
  const offset = snapped ? 2 : 0;
  await trace(page, 'primary', map([[110, 112], [right, 112]]), {metres: width, offset});
  await trace(page, 'check', map([[80, 142], [80, bottom]]), {metres: 3, offset});
  await trace(page, 'area', map([[110, 142], [right, 142], [right, bottom], [110, bottom]]), {offset});
  await trace(page, 'hole', map([[110 + scale, 142 + scale], [110 + scale * 2, 142 + scale],
    [110 + scale * 2, 142 + scale * 2], [110 + scale, 142 + scale * 2]]), {offset});
  await page.locator('#approve').click();
  await page.locator('#apply').click();
  await page.waitForFunction(() => !document.getElementById('pdf').disabled);
}

async function download(page, control, name) {
  const [delivery] = await Promise.all([page.waitForEvent('download'), page.locator(control).click()]);
  const target = path.join(out, name);
  await delivery.saveAs(target);
  return fs.readFile(target);
}

async function checkReport(page, name, expected) {
  const data = JSON.parse(await download(page, '#report', name + '.json'));
  const r = data.measurements;
  assert.deepEqual([r.sheet, r.revision, r.page, r.traces[0].value, data.calculated.totals.net.amount], expected);
  const source = await page.locator('#source').getAttribute('href');
  const response = await page.request.get(new URL(source.replace(/#.*$/, ''), url).toString());
  assert.equal(hash(await response.body()), r.sourceSha256);
  assert.match(data.budget.items[0].quantity.source.label, new RegExp(r.sheet + ' · ' + r.revision));
  await page.getByRole('button', {name: 'Pavimento', exact: true}).click();
  assert.match(await page.locator('#status').innerText(), new RegExp(r.sheet + '.*' + r.revision));
  await page.screenshot({path: path.join(out, name + '.png')});
  await hi(1400);
  await download(page, '#pdf', name + '.pdf');
  return data;
}

(async () => {
  await fs.mkdir(out, {recursive: true});
  const browser = await chromium.launch({channel: 'chrome'});
  const context = await browser.newContext({viewport: {width: 1330, height: 1100},
    recordVideo: {dir: out, size: {width: 1280, height: 1058}}});
  const page = await context.newPage();
  const recording = page.video();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(url);
    await page.locator('#plan').selectOption('expediente');
    await page.locator('#revisionSelect').selectOption('R1');
    assert.match(await page.locator('#sheetInfo').innerText(), /A-01.*1 de 3/);
    await measure(page, 4, 60);
    const original = await checkReport(page, 'A-01-R1', ['A-01', 'R1', 1, 11, 275]);
    assert.deepEqual(original.measurements.references.primary.points, [[110, 112], [350, 112]]);

    await page.locator('#sheetSelect').selectOption('A-02');
    assert.match(await page.locator('#calibrationState').innerText(), /sin calibrar/);
    await page.setViewportSize({width:1150, height:1100});
    await measure(page, 5, 50);
    await checkReport(page, 'A-02-R1', ['A-02', 'R1', 2, 14, 350]);
    await page.setViewportSize({width:1330, height:1100});

    await page.locator('#sheetSelect').selectOption('D-01');
    assert.match(await page.locator('#status').innerText(), /Excluida/);
    assert.ok(await page.locator('#tool').isDisabled());
    const rejected = await page.evaluate(async () => (await fetch('/api/evaluate', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({plan:'exp-detalle-r1'}),
    })).status);
    assert.equal(rejected, 422);

    await page.locator('#sheetSelect').selectOption('A-01');
    await page.locator('#revisionSelect').selectOption('R2');
    assert.match(await page.locator('#status').innerText(), /pendiente de medir/);
    assert.ok(await page.locator('#pdf').isDisabled());
    await hi(1000);
    await measure(page, 5, 60);
    const revised = await checkReport(page, 'A-01-R2', ['A-01', 'R2', 1, 14, 350]);
    assert.notEqual(revised.measurements.sourceSha256, original.measurements.sourceSha256);
    const mismatched = await page.evaluate(async originalHash => (await fetch('/api/export', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({plan:'exp-planta-r2', sourceSha256: originalHash, approved:true}),
    })).status, original.measurements.sourceSha256);
    assert.equal(mismatched, 422);
    await page.reload();
    await page.locator('#plan').selectOption('expediente');
    assert.match(await page.locator('#total').innerText(), /350,00/);
    await page.locator('#revisionSelect').selectOption('R1');
    const reopened = JSON.parse(await download(page, '#report', 'A-01-R1-reabierta.json'));
    assert.deepEqual(reopened, original);
    await download(page, '#pdf', 'A-01-R1-reabierta.pdf');

    await page.locator('#plan').selectOption('rotado');
    assert.match(await page.locator('#sheetInfo').innerText(), /Rotación PDF de 90°/);
    assert.ok(await page.locator('#snapRow').isHidden());
    assert.equal(await page.locator('#sheet').getAttribute('viewBox'), '0 0 480 720');
    await measure(page, 5, 50, ([x, y]) => [480 - y, x], false);
    await checkReport(page, 'R-90-R1', ['R-90', 'R1', 1, 14, 350]);
    assert.deepEqual(errors, []);
    await fs.writeFile(path.join(out, 'comprobaciones-hojas.json'), JSON.stringify({browser: browser.version(),
      measuredAreasM2: [11, 14, 14, 14], pageAndRevisionBound: true, detailBlocked: true,
      wrongHashBlocked: true, originalAfterNewRevisionAndReload: 'identical JSON', vectorSnapAtOffsetPx: 2,
      scannedPageRotation: 90, errors}, null, 2) + '\n');
    await context.close();
    await fs.rename(await recording.path(), path.join(out, 'expediente.webm'));
    console.log('Expediente, revisiones y escaneado girado: PASS. Evidencia en ' + out);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
