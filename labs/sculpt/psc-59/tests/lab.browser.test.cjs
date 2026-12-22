/* SCULPT PSC-59 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-59/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path'), http = require('http'), fs = require('fs');
const {chromium} = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json'};
const serve = () => new Promise(resolve => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}); fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1', () => resolve(server));
});
const ANCHO = 'room:rom_salon:wal_eje|wal_oeste';
const eje = page => page.evaluate(() => window.__psc59.project.walls.find(w => w.id === 'wal_eje').start.x);

test('laboratorio PSC-59 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-59/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil'});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('[data-dim]');
      assert.equal(await page.locator('[data-dim]').count(), 8, 'capa Estancias: 8 cotas');
      if (shots) await page.screenshot({path: path.join(shots, `psc59-${vp.name}-plano.png`), fullPage: vp.name === 'movil'});

      // Salón 4800 → 5000 moviendo el tabique: previsualizar no cambia nada; aplicar sí; la cota mide 5000.
      await page.click(`[data-dim="${ANCHO}"]`);
      await page.waitForSelector('#editor:not([hidden])');
      assert.equal(await page.inputValue('#val'), '4800');
      assert.equal(await page.isChecked('input[name="moving"][value="wal_eje"]'), true, 'por defecto se mueve el lado no estructural');
      await page.fill('#val', '5000'); await page.press('#val', 'Enter');
      await page.waitForSelector('.changes');
      assert.match(await page.textContent('.changes'), /Salón: 18,24 → 19,00 m²/);
      assert.match(await page.textContent('.changes'), /Cocina: 18,24 → 17,48 m²/);
      assert.equal(await eje(page), 5000, 'previsualizar no cambia el proyecto');
      assert.ok(await page.locator('#plan polygon[stroke="#c25e00"]').count() > 0, 'se dibuja cómo quedaría');
      assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#plan polygon[fill="#d6e6f5"]').length, document.querySelectorAll('#plan polygon[stroke="#9a8a72"]').length, /Salón/.test(document.getElementById('plan').textContent)]), [5, 4, true],
        'durante la previsualización el plano conserva ventanas, muebles y nombres');
      assert.ok(await page.evaluate(() => { const r = document.getElementById('plan').getBoundingClientRect(), e = document.getElementById('editor').getBoundingClientRect(); return r.bottom <= e.top + 1 || r.right <= e.left + 1; }), 'el editor no tapa el plano');
      if (shots) await page.screenshot({path: path.join(shots, `psc59-${vp.name}-previsualizacion.png`), fullPage: vp.name === 'movil'});
      await page.click('[data-act="apply"]');
      assert.equal(await eje(page), 5200);
      assert.equal(await page.textContent(`[data-dim="${ANCHO}"] text`), '5000', 'en español, 4 cifras sin punto de millar');
      assert.match(await page.textContent('#hist'), /Salón: ancho libre: 4800 → 5000 mm/);

      // Muro exterior: rechazo con motivo, casilla de confirmación y entonces sí.
      await page.click(`[data-dim="${ANCHO}"]`);
      await page.check('input[name="moving"][value="wal_oeste"]');
      await page.fill('#val', '+10 cm'); await page.click('[data-act="preview"]');
      await page.waitForSelector('.reason');
      assert.match(await page.textContent('.reason'), /Confírmalo expresamente/);
      assert.equal(await page.isDisabled('[data-act="apply"]'), true);
      if (shots) await page.screenshot({path: path.join(shots, `psc59-${vp.name}-estructural.png`), fullPage: vp.name === 'movil'});
      await page.check('#structural');
      await page.waitForSelector('.changes');
      assert.equal(await page.isDisabled('[data-act="apply"]'), false);
      await page.click('[data-act="cancel"]');

      // Rechazo que protege un hueco: el tabique no puede tapar la ventana del salón.
      await page.click(`[data-dim="${ANCHO}"]`);
      await page.fill('#val', '2400'); await page.press('#val', 'Enter');
      await page.waitForSelector('.reason');
      assert.match(await page.textContent('.reason'), /taparía ventana · Salón/);
      await page.keyboard.press('Escape');
      assert.equal(await page.isHidden('#editor'), true);

      // Huecos: anchura de la ventana del salón con el centro fijo; las distancias se ven en el editor.
      await page.click('[data-layer="opening"]');
      await page.click('[data-dim="width:opn_v-salon"]');
      assert.equal(await page.locator('#edBody [data-go]').count(), 3);
      await page.fill('#val', '1,7 m'); await page.press('#val', 'Enter');
      await page.waitForSelector('.changes'); await page.click('[data-act="apply"]');
      assert.deepEqual(await page.evaluate(() => { const o = window.__psc59.project.openings.find(x => x.id === 'opn_v-salon'); return [o.offsetMm, o.widthMm]; }), [1700, 1700]);

      // Deshacer dos veces con el teclado vuelve al proyecto inicial; rehacer recupera el último.
      await page.locator('body').click({position: {x: 5, y: 5}});
      await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z');
      assert.equal(await eje(page), 5000);
      assert.equal(await page.evaluate(() => JSON.stringify(window.__psc59.project) === JSON.stringify(window.RubikPsc59Fixtures.vivienda)), true);
      await page.click('#redo'); assert.equal(await eje(page), 5200);
      if (shots) await page.screenshot({path: path.join(shots, `psc59-${vp.name}-huecos.png`), fullPage: vp.name === 'movil'});

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('.btn')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0, 'botones de al menos 44 px');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
