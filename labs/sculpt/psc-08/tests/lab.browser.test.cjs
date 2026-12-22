/* SCULPT PSC-08 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-08/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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

test('laboratorio PSC-08 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-08/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil', acceptDownloads: true});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#summary strong');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc08-${vp.name}-${n}.png`), fullPage: true}); };
      const summary = () => page.textContent('#summary strong');
      const changes = () => page.$$eval('#changes li', xs => xs.map(x => x.textContent));

      // Sin tipos: todo como hoy; se pueden proponer 8 (el demolido no).
      assert.equal(await summary(), '0 de 9 muros con tipo · 0 avisos.');
      assert.deepEqual(await changes(), ['Sin tipos de muro: las partidas son las de hoy.']);
      assert.equal(await page.textContent('#suggest'), 'Proponer tipos por el uso (8)');
      await shot('sin-tipos');
      await page.click('#suggest');
      assert.equal(await summary(), '8 de 9 muros con tipo · 0 avisos.');
      assert.ok(await page.isDisabled('#suggest'));
      assert.match((await changes())[0], /^La pintura interior pasa de 260,46 m² a 173,52 m²: hoy cuenta también la cara exterior de 4 fachadas \(86,94 m²\)/);

      // Con tipos: pulsar la fachada norte en el plano muestra sus capas de dentro afuera y la estancia a cada lado.
      await page.click('[data-scenario="con-tipos"]');
      assert.equal(await summary(), '9 de 9 muros con tipo · 0 avisos.');
      await page.click('#plan .hit[data-wall="wal_norte"]');
      assert.equal(await page.textContent('#wall h2'), 'Muro exterior de Salón y Cocina');
      assert.deepEqual(await page.$$eval('#wall tbody tr td:nth-child(2)', xs => xs.map(x => x.textContent)),
        ['Enlucido de yeso', 'Ladrillo hueco doble', 'Cámara de aire', 'Lana mineral', 'Ladrillo perforado', 'Mortero monocapa', '295\u00a0mm']);
      assert.deepEqual(await page.$$eval('#wall .ends span', xs => xs.map(x => x.textContent)), ['Salón · Cocina', 'Exterior']);
      assert.match(await page.textContent('#wall'), /dentro de la tolerancia de 10 mm/);
      assert.equal(await page.locator('#wall svg.section rect').count(), 7, '6 capas y el grosor dibujado');
      await shot('con-tipos');

      // Cambiar el tipo desde la página: bloque de 230 mm en un muro de 300 → aviso de grosor; volver a dejarlo como estaba.
      await page.selectOption('#type', 'fachada-bloque'); await page.click('#assign');
      assert.equal(await summary(), '9 de 9 muros con tipo · 1 aviso.');
      assert.match(await page.textContent('#checks'), /dibujado a 300 mm y su tipo suma 230 mm \(sobran 70 mm\)/);
      assert.equal(await page.evaluate(() => window.RubikPsc08Fixtures['con-tipos'].extensions['x-psc08-wall-types'].assign.wal_norte.type), 'fachada-ladrillo-camara', 'los datos de prueba no cambian');
      await page.selectOption('#type', ''); await page.click('#assign');
      assert.equal(await summary(), '8 de 9 muros con tipo · 0 avisos.');
      assert.match(await page.textContent('#wall'), /Sin tipo: se mide como hoy/);
      await page.keyboard.press('Escape');
      assert.match(await page.textContent('#wall'), /Elige un muro/);

      // Obra nueva: cada capa en su partida; hoy, todo en «Tabiquería nueva».
      await page.click('[data-scenario="obra-nueva"]');
      const rows = await page.$$eval('#lines .cmp > div:last-child tr', xs => xs.map(x => [...x.cells].map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim()));
      assert.ok(rows.includes('Hoja · Ladrillo perforado 115 mm 86,94 m²'), rows.join(' | '));
      assert.ok(rows.includes('Aislamiento · Lana mineral 50 mm 86,94 m²'));
      assert.ok(rows.includes('Cámara de aire 30 mm 86,94 m²'));
      assert.match((await changes())[1], /junta 130,23 m² de muro nuevo \(incluidas 4 fachadas\)/);
      await shot('obra-nueva');

      // Reforma: la demolición dice qué se derriba.
      await page.click('[data-scenario="reforma"]');
      assert.match((await changes())[2], /mide lo mismo \(18,36 m²\) y ahora dice qué se derriba: tabique de ladrillo hueco doble/);
      await shot('reforma');

      // Tipos mal puestos: cinco avisos, un aviso por causa.
      await page.click('[data-scenario="errores"]');
      assert.equal(await summary(), '8 de 9 muros con tipo · 5 avisos.');
      assert.equal(await page.locator('#checks li').count(), 6);
      assert.match(await page.textContent('#checks'), /Tabique entre Salón, Dormitorio, Cocina y Comedor: tiene estancias a los dos lados y lleva un tipo de fachada/);
      await page.click('[data-pick="wal_eje"]');
      assert.deepEqual(await page.$$eval('#wall .ends span', xs => xs.map(x => x.textContent)), ['Salón · Dormitorio', 'Cocina · Comedor']);
      await shot('errores');

      // Descargar: el proyecto lleva la extensión y nada más cambia.
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#json')]);
      const out = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
      assert.equal(out.extensions['x-psc08-wall-types'].version, 1);
      assert.equal(out.walls.length, 9);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('.btn,label.tick,select')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0, 'controles de al menos 44 px');
      const tiny = await page.evaluate(() => { const s = document.getElementById('plan'), k = s.getBoundingClientRect().width / s.viewBox.baseVal.width;
        return [...s.querySelectorAll('text')].filter(t => parseFloat(t.getAttribute('font-size')) * k < 10.9).length; });
      assert.equal(tiny, 0, 'rótulos del plano de al menos 11 px');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
