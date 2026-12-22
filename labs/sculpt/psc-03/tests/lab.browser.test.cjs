/* SCULPT PSC-03 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-03/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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

test('laboratorio PSC-03 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-03/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil', acceptDownloads: true});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#summary strong');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc03-${vp.name}-${n}.png`), fullPage: true}); };
      const summary = () => page.textContent('#summary strong');

      // Tal cual: las cuatro estancias coinciden; el tabique del armario está suelto.
      assert.equal(await summary(), '4 de 4 estancias coinciden con lo que encierran los muros.');
      assert.equal(await page.locator('[data-change]').count(), 0);
      assert.equal(await page.locator('#plan [data-space]').count(), 4);
      assert.match(await page.textContent('#limits'), /Muro suelto\. El tabique dentro de Dormitorio: no cierra ninguna estancia/);
      assert.equal(await page.$$eval('#rooms .chip', xs => xs.filter(x => x.textContent === 'Coincide').length), 4);

      // Cerrar el armario: se propone partir el dormitorio, marcado; aplicar da 5 estancias y nada pendiente.
      await page.click('[data-scenario="armario"]');
      assert.equal(await summary(), '3 de 4 estancias coinciden con lo que encierran los muros · 1 cambio propuesto.');
      assert.ok(await page.isChecked('[data-tick="cam-1"]'), 'viene marcado');
      assert.match(await page.textContent('[data-change="cam-1"]'), /Un muro parte «Dormitorio»[\s\S]*«Cajonera» pasa a «Estancia»/);
      await page.click('[data-see="cam-1"]');
      assert.equal(await page.locator('#plan [data-object="obj_cajonera"][stroke="#a8261b"]').count(), 1, 'el mueble que se mueve, en rojo');
      await shot('armario');
      await page.click('#apply');
      assert.equal(await summary(), '1 cambio aplicado en una copia; el proyecto pasa el validador estricto.');
      assert.match(await page.textContent('#summary .note'), /5 de 5 estancias coinciden/);
      assert.match(await page.textContent('#changes'), /Muebles que cambian de estancia[\s\S]*Cajonera → Estancia/);
      assert.equal(await page.evaluate(() => window.__psc03.result.project.rooms.length), 5);
      assert.equal(await page.evaluate(() => window.RubikPsc03Fixtures.armario.rooms.length), 4, 'los datos originales no cambian');
      await page.click('#undo');
      // Antes de la obra no hay frente de armario: nada que proponer.
      await page.click('[data-phase="actual"]');
      assert.equal(await summary(), '4 de 4 estancias coinciden con lo que encierran los muros.');
      await page.click('[data-phase="final"]');

      // Cocina abierta: unir exige elegir el suelo; sin elegir, se niega y lo dice.
      await page.click('[data-scenario="cocina-abierta"]');
      assert.ok(!(await page.isChecked('[data-tick="cam-1"]')), 'con suelos distintos no viene marcado');
      await page.check('[data-tick="cam-1"]'); await page.click('#apply');
      assert.match(await page.textContent('#changes [role=alert]'), /elige qué suelo queda/);
      await page.selectOption('[data-floor="cam-1"]', 'mat_tile'); await page.click('#apply');
      assert.match(await page.textContent('#summary .note'), /3 de 3 estancias coinciden/);
      await page.click('#undo');
      await shot('cocina-abierta');

      // Muro que no cierra: se dice el hueco de 250 mm y la unión que provoca no viene marcada; el ajuste del salón, sí.
      await page.click('[data-scenario="hueco"]');
      assert.equal(await page.locator('#plan circle[data-gap]').count(), 1);
      assert.match(await page.textContent('#limits'), /Muro que casi cierra\. El tabique entre Comedor y Cocina se queda a 250 mm del tabique entre Salón, Dormitorio, Cocina y Comedor/);
      assert.ok(!(await page.isChecked('[data-tick="cam-1"]'))); assert.ok(await page.isChecked('[data-tick="cam-2"]'));
      assert.match(await page.textContent('[data-change="cam-1"]'), /Revisa: un muro casi cierra[\s\S]*le faltan 250\smm/);
      assert.match(await page.textContent('[data-change="cam-2"]'), /de 20,00 a 18,24\sm²/);
      await shot('hueco');

      // Plano importado: cuatro estancias nuevas, con su uso por lo que contienen.
      await page.click('[data-scenario="importado"]');
      assert.equal(await page.locator('[data-change]').count(), 4);
      assert.deepEqual(await page.$$eval('#plan text[data-label]', xs => xs.map(x => x.firstChild.textContent)), ['Salón', 'Estancia', 'Dormitorio', 'Estancia 2']);
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#json')]);
      const out = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
      assert.deepEqual([out.format, out.changes.length, out.accepted.length], ['rubik-estancias-propuesta-laboratorio', 4, 4]);
      await shot('importado');

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('.btn,.see,label.tick,select')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0, 'controles de al menos 44 px');
      const tiny = await page.evaluate(() => { const s = document.getElementById('plan'), k = s.getBoundingClientRect().width / s.viewBox.baseVal.width;
        return [...s.querySelectorAll('text,tspan')].filter(t => parseFloat(t.getAttribute('font-size')) * k < 10.9).length; });
      assert.equal(tiny, 0, 'rótulos del plano de al menos 11 px');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
