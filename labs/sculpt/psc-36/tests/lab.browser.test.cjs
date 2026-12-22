/* SCULPT PSC-36 · Recorrido de la página del laboratorio en Chromium real.
 *   node --test labs/sculpt/psc-36/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas)
 * Comprueba: cero errores de consola, plano y cuadro coherentes, modos, inserción, CSV, sin desbordes en móvil y
 * ningún carácter chino visible. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path'), http = require('http'), fs = require('fs');
const {chromium} = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css'};

function serve() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'});
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(server));
  });
}

test('laboratorio PSC-36 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-36/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const page = await browser.newPage({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1});
      const errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url);
      await page.waitForSelector('#plan g[data-opening]');
      if (vp.name === 'movil') {
        assert.equal(await page.locator('#opts').getAttribute('open'), null, 'opciones plegadas en móvil: el plano primero');
        await page.click('#opts > summary');
      }

      // A cell is clipped when it, or its content, runs past the table container (which hides its overflow).
      await page.evaluate(() => { window.clippedCells = () => { const box = document.querySelector('.tablewrap').getBoundingClientRect(); return [...document.querySelectorAll('#table td')].filter(td => td.getBoundingClientRect().right > box.right + 0.5 || td.scrollWidth > td.clientWidth + 1).length; }; });
      // Plan and table come from the same result: every tag mark is a row mark (type mode).
      const typeView = await page.evaluate(() => ({
        tags: [...document.querySelectorAll('#plan g[data-opening] text')].map(t => t.textContent),
        rows: [...document.querySelectorAll('#table tbody tr td.mk')].map(t => t.textContent),
        units: [...document.querySelectorAll('#table tbody tr')].reduce((s, tr) => s + Number(tr.children[5].textContent), 0),
        clipped: clippedCells()
      }));
      assert.equal(typeView.tags.length, 11);
      assert.equal(typeView.units, 11);
      assert.equal(typeView.clipped, 0, 'ninguna celda del cuadro queda fuera de la pantalla');
      for (const m of typeView.tags) assert.ok(typeView.rows.includes(m), `marca ${m} del plano en el cuadro`);
      if (shots) await page.screenshot({path: path.join(shots, `psc36-${vp.name}-tipos.png`), fullPage: true});

      await page.click('button[data-mode="instance"]');
      const inst = await page.evaluate(() => ({
        tags: [...document.querySelectorAll('#plan g[data-opening] text')].map(t => t.textContent).sort(),
        rows: [...document.querySelectorAll('#table tbody tr td.mk')].map(t => t.textContent).sort()
      }));
      assert.deepEqual(inst.tags, inst.rows);
      assert.equal(await page.evaluate(() => window.clippedCells()), 0, 'modo unidad: ninguna celda recortada');

      // Insertion: with marks kept nothing moves; without, four existing marks change.
      await page.click('button[data-fixture="insercion"]');
      assert.match(await page.textContent('#diff'), /cambiarían 4 marcas existentes; conservándolas cambian 0\. Nueva marca: V06/);
      if (shots) await page.screenshot({path: path.join(shots, `psc36-${vp.name}-insercion.png`), fullPage: true});
      await page.uncheck('#keep');
      assert.equal(await page.locator('#plan g[data-opening]').count(), 12);

      // Selecting a row highlights its tag.
      await page.click('#table tbody tr:first-child');
      assert.equal(await page.locator('#plan circle[r="330"]').count(), 1);

      // CSV download.
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#csv')]);
      const csv = fs.readFileSync(await download.path(), 'utf8');
      assert.match(csv, /^\ufeffMarca;Clase;Ancho \(mm\)/);

      // Save both ways: the project copy carries the plan marks in `mark`; the map carries them by opening and type.
      const planMarks = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#plan g[data-opening]')].map(g => [g.dataset.opening, g.querySelector('text').textContent])));
      const [fieldDl] = await Promise.all([page.waitForEvent('download'), page.click('#saveField')]);
      const proj = JSON.parse(fs.readFileSync(await fieldDl.path(), 'utf8'));
      assert.equal(proj.schemaVersion, '1.13.0');
      for (const [id, m] of Object.entries(planMarks)) assert.equal(proj.openings.find(o => o.id === id).mark, m);
      const [mapDl] = await Promise.all([page.waitForEvent('download'), page.click('#saveMap')]);
      const map = JSON.parse(fs.readFileSync(await mapDl.path(), 'utf8'));
      assert.equal(map.format, 'rubik-sota.carpentry-marks');
      assert.deepEqual(map.openings, planMarks);

      // Layout and visible language.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0, 'botones de al menos 44 px');
      assert.deepEqual(errors, []);
      await page.close();
    }
    // Print layout (the browser's own PDF): the sheet keeps plan, table and title block.
    const page = await browser.newPage();
    await page.goto(url); await page.waitForSelector('#plan g[data-opening]');
    await page.emulateMedia({media: 'print'});
    assert.equal(await page.locator('.controls').first().isVisible(), false);
    assert.equal(await page.locator('.controls').nth(1).isVisible(), false);
    assert.equal(await page.locator('#titleblock').isVisible(), true);
    if (shots) await page.pdf({path: path.join(shots, 'psc36-hoja.pdf'), format: 'A4', landscape: true, printBackground: true});
    await page.close();
  } finally { await browser.close(); server.close(); }
});
