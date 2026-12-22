/* SCULPT PSC-05 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-05/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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

test('laboratorio PSC-05 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-05/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil', acceptDownloads: true});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('[data-group]');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc05-${vp.name}-${n}.png`), fullPage: true}); };

      // Vivienda tal cual: la puerta de entrada que no llega a abrir va primero; el resto son notas.
      assert.equal(await page.textContent('#verdict strong'), 'Con avisos: 1 aviso (impide usar la vivienda) y 4 notas.');
      assert.deepEqual(await page.$$eval('[data-group]', b => b.map(x => x.dataset.group)), ['door-blocked', 'W4', 'material-unused', 'material-duplicate', 'catalog-orphan']);
      assert.match(await page.textContent('[data-group="door-blocked"]'), /Puerta que no llega a abrir[\s\S]*Impide usar la vivienda/);
      assert.match(await page.textContent('#verdict .note'), /^4 completas · 2 parciales · 1 sin ejecutar de 7 comprobaciones/);
      const cov = await page.textContent('#coverage');
      for (const s of ['Diagnóstico del servidor MCP', 'Sin ejecutar', 'Solo se ejecuta en Node', 'Holgura entre muebles', 'Altura libre de las estancias', 'Normativa']) assert.ok(cov.includes(s), s);
      await page.click('[data-group="door-blocked"]');
      assert.equal(await page.locator('#plan polygon.hit').count(), 2, 'la puerta y el aparador');
      assert.equal(await page.locator('#plan path').count(), 1, 'el barrido de la puerta');
      assert.match(await page.textContent('[data-group="door-blocked"] .detail'), /alcanza «Aparador Lumen 160 nogal · volumen genérico» al abrir unos 2°/);
      await shot('tal');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#plan polygon.dimmed').count(), 0);

      // Dar la holgura mínima: la holgura pasa de «sin comprobar» a comprobada, con su hallazgo.
      await page.fill('#clear', '600'); await page.press('#clear', 'Enter');
      assert.ok(await page.locator('[data-group="clearance"]').count() === 1);
      assert.ok(!(await page.textContent('#coverage')).includes('Holgura entre muebles.'));

      // Corregida: el aviso grave se resuelve; la revisión dice qué cambió.
      await page.fill('#clear', ''); await page.click('[data-scenario="corregida"]');
      await shot('corregida');
      assert.equal(await page.textContent('#verdict strong'), 'Sin avisos en lo comprobado, pero hay comprobaciones incompletas o sin ejecutar.');
      const since = await page.textContent('#since');
      assert.match(since, /Objetos: 1 cambiado(?!s)/);
      assert.match(since, /Resueltos \(1\)[\s\S]*Puerta que no llega a abrir[\s\S]*Ya no se comprueban \(1\)[\s\S]*No están resueltos[\s\S]*Muebles demasiado juntos/);

      // Tras el asistente: tres hallazgos nuevos, la cocina sin acceso primero.
      await page.click('[data-scenario="asistente"]');
      assert.equal(await page.textContent('#verdict strong'), 'Con avisos: 3 avisos (1 impide usar la vivienda) y 4 notas.');
      assert.match(await page.textContent('#since'), /Huecos: 1 cambiado, 2 borrados[\s\S]*Nuevos \(3\)[\s\S]*Estancia sin acceso/);
      await page.click('[data-group="room-unreachable"]');
      assert.deepEqual(await page.$$eval('#plan polygon.hit', xs => xs.map(x => x.dataset.id)), ['rom_cocina']);
      await shot('asistente');

      // Proyecto inválido: bloqueado, sin ejecutar el resto; el informe descargado lo dice.
      await page.click('[data-scenario="invalida"]');
      assert.match(await page.textContent('#verdict strong'), /^Bloqueado/);
      assert.equal(await page.locator('#coverage .chip.not_run').count(), 6);
      assert.match(await page.textContent('#verdict .note'), /^6 sin ejecutar · 1 fallida de 7 comprobaciones/);
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#json')]);
      const report = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
      assert.deepEqual([report.verdict.state, report.checks.filter(c => c.status === 'not_run').length, report.groups[0].code], ['blocked', 6, 'invalid']);
      await shot('invalido');

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('.btn,.grp')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0, 'botones de al menos 44 px');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
