/* SCULPT PSC-78 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-78/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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
const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/obra.json'), 'utf8'));
const materials = page => page.evaluate(() => window.__psc78.project.materials.map(m => m.id));

test('laboratorio PSC-78 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-78/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil', acceptDownloads: true});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#list h3');

      // Lista por estancia: cuatro estancias y el exterior, con suelo, paredes, rodapié, carpintería y mobiliario.
      const heads = await page.$$eval('#list h3 > span:first-child', xs => xs.map(x => x.textContent));
      assert.deepEqual(heads, ['Salón', 'Cocina', 'Comedor', 'Dormitorio', 'Exterior']);
      const list = await page.textContent('#list');
      for (const s of ['Tarima de roble', '18,24 m²', 'Pintura plástica blanca mate', '18,18 m²', 'el mismo material va en la otra cara (exterior)',
        'Acabado predeterminado (sin material asignado)', 'Rodapié', '14,80 m', 'Aparador Lumen 160 nogal', 'QA-LUMEN-160-NG', 'Peto de cubierta', 'sin medición'])
        assert.ok(list.includes(s), s);
      assert.equal(await page.locator('#plan polygon[data-room]').count(), 4);
      assert.equal(await page.getAttribute('#plan polygon[data-room="rom_cocina"]', 'fill'), '#d9d4c7', 'la cocina se pinta con el color de su suelo');
      const checks = await page.textContent('#checks');
      for (const s of ['Material repetido', 'Declarado y sin uso', 'Mármol blanco', 'QA-ORBE-40-AM', 'concuerda con las mediciones']) assert.ok(checks.includes(s), s);
      if (shots) await page.screenshot({path: path.join(shots, `psc78-${vp.name}-lista.png`), fullPage: true});

      // CSV: se descarga y es la misma lista.
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#csv')]);
      assert.equal(dl.suggestedFilename(), 'lista-materiales-prj_psc78-vivienda.csv');
      const csv = fs.readFileSync(await dl.path(), 'utf8');
      assert.ok(csv.startsWith('\uFEFF"Estancia";"Partida"'));
      assert.ok(csv.includes('"Comedor";"Mobiliario";"Aparador Lumen 160 nogal";"QA-LUMEN-160-NG";"1";"ud"'));

      // Por material → mapa de usos: la pintura ilumina sus muros y apaga el resto; el peto se explica.
      await page.click('[data-view="materials"]');
      await page.click('[data-focus="mat_pintura"]');
      assert.equal(await page.locator('#plan polygon.hit').count(), 4, 'los cuatro tabiques pintados');
      assert.equal(await page.locator('#plan polygon[data-room].dimmed').count(), 4);
      assert.match(await page.textContent('#legend'), /Salón, Cocina, Comedor, Dormitorio, Peto.*el peto no se dibuja/);
      if (shots) await page.screenshot({path: path.join(shots, `psc78-${vp.name}-usos.png`), fullPage: vp.name === 'movil'});
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#plan polygon.dimmed').count(), 0);

      // Unificar el duplicado: primero se ve qué cambia, luego se aplica; el comedor pasa al porcelánico claro.
      await page.click('[data-merge="mat_tile-importado"]');
      assert.match(await page.textContent('.preview'), /Comedor · suelo pasa a «Porcelánico gris claro»/);
      assert.equal((await materials(page)).length, 6, 'ver lo que cambia no cambia nada');
      if (shots) await page.screenshot({path: path.join(shots, `psc78-${vp.name}-unificar.png`), fullPage: vp.name === 'movil'});
      await page.click('#apply');
      assert.deepEqual(await materials(page), ['mat_wood', 'mat_tile', 'mat_marmol', 'mat_pintura', 'mat_mortero']);
      assert.ok(!(await page.textContent('#checks')).includes('Material repetido'));
      assert.match(await page.textContent('[data-focus="mat_tile"]'), /36,48 m² de suelo/);

      // Retirar el material sin uso, deshacer dos veces (vuelve al proyecto exacto) y rehacer.
      await page.click('#prune');
      assert.deepEqual(await materials(page), ['mat_wood', 'mat_tile', 'mat_pintura', 'mat_mortero']);
      assert.match(await page.textContent('#hist'), /Unificado «Porcelánico gris \(importado\)» en «Porcelánico gris claro»[\s\S]*Retirado sin uso: «Mármol blanco»/);
      await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z');
      assert.deepEqual(await page.evaluate(() => window.__psc78.project), FIXTURE);
      await page.keyboard.press('Control+Shift+z');
      assert.equal((await materials(page)).length, 5);

      await page.click('[data-view="products"]');
      assert.match(await page.textContent('#list'), /Mesa \(genérico\)[\s\S]*2 ud/);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('.btn,.matbtn')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0, 'botones de al menos 44 px');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
