/* SCULPT PSC-37 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-37/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path'), http = require('http'), fs = require('fs');
const {chromium} = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm'};
const serve = () => new Promise(resolve => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}); fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1', () => resolve(server));
});

test('laboratorio PSC-37 en Chromium (escritorio y móvil), con web-ifc real', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-37/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil', acceptDownloads: true});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#summary strong');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc37-${vp.name}-${n}.png`), fullPage: true}); };
      const summary = () => page.textContent('#summary strong');
      const trip = async () => { await page.click('#roundtrip'); await page.waitForSelector('#recovered', {timeout: 30000}); };
      const losses = col => page.$$eval(`#trip .cmp > div:nth-child(${col}) [data-loss]`, xs => xs.map(x => x.dataset.loss));

      // Exportar: determinista, con parcela y estancias; lo demolido se omite y se dice.
      assert.equal(await summary(), 'IFC4 de 8 muros, 11 huecos y 4 estancias · idéntico al exportar de nuevo.');
      assert.match(await page.textContent('#export'), /8 muros, 11 huecos, 5 puertas, 5 ventanas, 4 estancias, 1 parcela/);
      assert.match(await page.textContent('#export'), /105, todos distintos[\s\S]*Igual al exportar de nuevo/);
      assert.match(await page.textContent('#export'), /Tabique demolido: no está en la fase final\.[\s\S]*Puerta en el muro demolido/);
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
      const file = fs.readFileSync(await dl.path(), 'utf8');
      assert.equal(file, await page.evaluate(() => window.__psc37.exp.text));
      assert.match(file, /^ISO-10303-21;\nHEADER;[\s\S]*FILE_SCHEMA\(\('IFC4'\)\);/);
      await shot('exportar');

      // Ida y vuelta con web-ifc y el importador del producto.
      await trip();
      assert.equal(await summary(), 'Ida y vuelta: 33 de 33 GUID se conservan · 8 de 8 muros · 11 de 11 huecos · 4 de 4 estancias iguales.');
      assert.deepEqual(await losses(1), ['structure', 'wall-material', 'status', 'swing', 'entrance', 'swing-invented', 'kind:sliding-door>door', 'family', 'floor', 'objects']);
      assert.deepEqual(await losses(2), ['wall-material', 'entrance', 'floor', 'objects']);
      assert.equal(await page.textContent('#recovered'), 'Recuperado del propio IFC: 8 usos de muro, 1 estado de obra, 3 giros de puerta, 1 corredera, 4 usos de estancia; 1 giro inventado retirado.');
      assert.equal(await page.locator('#plan [data-bad]').count(), 4, 'dos giros cambiados y dos inventados, en rojo');
      assert.equal(await page.locator('#ids tbody tr').count(), 23);
      assert.equal(await page.$$eval('#ids .chip', xs => xs.filter(x => x.textContent === 'Igual').length), 23);
      assert.match(await page.textContent('#ids'), /Ventana de 1,50\sm en el muro exterior de Salón y Cocina/);
      await shot('ida-y-vuelta');

      // Todo, con su estado: lo demolido viaja como DEMOLISH y vuelve demolido.
      await page.click('[data-phase="todo"]');
      assert.equal(await summary(), 'IFC4 de 9 muros, 12 huecos y 4 estancias · idéntico al exportar de nuevo.');
      await trip();
      assert.equal(await summary(), 'Ida y vuelta: 36 de 36 GUID se conservan · 9 de 9 muros · 12 de 12 huecos · 4 de 4 estancias iguales.');
      assert.equal(await page.evaluate(() => window.__psc37.trip.ad.project.walls.filter(w => w.status === 'demolished').length), 1);
      await page.click('[data-phase="final"]');

      // Curvo e inclinado: se omiten con su motivo; el resto vuelve.
      await page.click('[data-scenario="curvo"]');
      assert.match(await page.textContent('#export'), /Tabique curvo: este laboratorio solo exporta muros rectos\.[\s\S]*Murete inclinado \(de 1000 a 600 mm\)[\s\S]*Puerta en el muro curvo/);
      await trip();
      assert.match(await summary(), /7 de 7 muros · 10 de 10 huecos · 4 de 4 estancias iguales/);
      await shot('curvo');

      // Nombres: tildes y apóstrofo de ida y vuelta; el nombre en chino se muestra y se exporta por su uso.
      await page.click('[data-scenario="nombres"]');
      await trip();
      assert.deepEqual(await page.evaluate(() => window.__psc37.trip.imported.rooms.map(r => r.name)), ["Habitación d'Àlex", 'Cocina', 'Comedor', 'Dormitorio']);
      assert.ok(!(await losses(2)).includes('room-name'));
      await shot('nombres');

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('.btn')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0, 'controles de al menos 44 px');
      const tiny = await page.evaluate(() => { const s = document.getElementById('plan'), k = s.getBoundingClientRect().width / s.viewBox.baseVal.width;
        return [...s.querySelectorAll('text')].filter(t => parseFloat(t.getAttribute('font-size')) * k < 10.9).length; });
      assert.equal(tiny, 0, 'rótulos del plano de al menos 11 px');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
