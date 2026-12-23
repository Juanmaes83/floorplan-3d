/* SCULPT PSC-63 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-63/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path'), http = require('http'), fs = require('fs');
const {chromium} = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..');
const F = require('../fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json'};
const serve = () => new Promise(resolve => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}); fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1', () => resolve(server));
});

test('laboratorio PSC-63 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-63/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES, base = F.piso();
  const strip = p => { const x = typeof p === 'string' ? JSON.parse(p) : JSON.parse(JSON.stringify(p)); delete x.updatedAt; return x; };
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil'});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#plan polygon');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc63-${vp.name}-${n}.png`), fullPage: true}); };
      const project = async () => strip(await page.evaluate(() => JSON.stringify(window.__psc63.project)));
      const state = () => page.getAttribute('#status', 'data-state'), code = () => page.getAttribute('#status', 'data-code'), msg = () => page.textContent('#message');
      const changes = () => page.$$eval('#changes li', xs => xs.map(x => x.textContent));
      const checks = async () => {
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sin desborde horizontal');
        assert.equal(CJK.test(await page.evaluate(() => document.body.innerText + [...document.querySelectorAll('svg text')].map(t => t.textContent).join(' '))), false, 'ningún carácter chino visible');
        const small = await page.$$eval('button, .seg label, select, input[type=text], input[type=number]', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent || b.id));
        assert.deepEqual(small, [], 'controles de al menos 44 px');
        const font = await page.$$eval('#plan text, #elev text', ts => Math.min(...ts.filter(t => t.getBoundingClientRect().height).map(t => t.getBoundingClientRect().height)));
        assert.ok(font >= 11, `rótulos de ${font} px`);
      };
      const tap = async (x, y) => { await page.locator('#plan').scrollIntoViewIfNeeded(); const p = await page.evaluate(([x, y]) => { const s = document.getElementById('plan'), q = s.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(s.getScreenCTM()); return {x: r.x, y: r.y}; }, [x, y]);
        await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.up(); };
      assert.deepEqual(await project(), strip(base));
      assert.match(await page.textContent('#review'), /Lámpara de pie está a 1,50 m del suelo y no se apoya en ninguna pared, techo ni mueble\./);
      await checks(); await shot('inicio');

      // Espejo: elegirlo, pared, tocar junto al muro este del baño y fijar la altura.
      await page.click('[data-pick="obj_espejo"]');
      assert.equal(await page.textContent('#title'), 'Espejo');
      await page.fill('#mount', '1200');
      await tap(6400, 2400);
      assert.equal(await state(), 'ok', await msg());
      assert.equal(await msg(), 'Espejo: en la pared, de 1,20 m a 2,00 m de altura. Revisa y pulsa «Aplicar».');
      assert.equal(await page.inputValue('#wall'), 'wal_bano-dorm2'); assert.equal(await page.inputValue('#along'), '2400');
      assert.equal(await page.locator('#elev [data-elev-object="obj_espejo"]').count(), 1);
      assert.deepEqual(await project(), strip(base), 'nada cambia antes de aplicar');
      await checks(); await shot('espejo-propuesta');
      await page.click('#apply'); assert.equal(await code(), 'applied');
      let p = await project(); assert.deepEqual([p.objects.find(o => o.id === 'obj_espejo').position, p.objects.find(o => o.id === 'obj_espejo').elevationMm], [{x: 6435, y: 2400}, 1200]);
      await page.click('#undo'); assert.deepEqual(await project(), strip(base), 'deshacer exacto');

      // Televisor sobre su mueble: PSC-41 lo rechaza por un solape que en altura no existe; se dice y se ofrece seguir.
      await page.click('[data-case="tele"]');
      assert.equal(await state(), 'ok');
      assert.deepEqual(await changes(), ['Altura guardada en el objeto (elevationMm): 1000 mm.', 'Mueble de televisión y Televisor se pisan en planta, pero uno va encima del otro.']);
      await page.click('#apply');
      assert.equal(await code(), 'height_blind');
      assert.equal(await msg(), 'La revisión de la distribución encuentra un conflicto nuevo: Mueble de televisión y Televisor quedarían uno encima del otro. La revisión del producto no mira la altura: en altura no chocan.');
      assert.equal(await page.isVisible('#force'), true);
      await checks(); await shot('tele-falso-solape');
      await page.click('#force'); assert.equal(await code(), 'applied_without_guard');
      p = await project(); assert.equal(p.objects.find(o => o.id === 'obj_tele').elevationMm, 1000);
      await page.click('#undo'); assert.deepEqual(await project(), strip(base));

      // Lámpara: techo, tocar sobre la mesa; el alzado muestra la mesa debajo.
      await page.click('[data-pick="obj_lampara"]'); await page.check('input[name=host][value=ceiling]'); await page.fill('#drop', '700');
      await tap(5600, 6600);
      assert.equal(await state(), 'ok', await msg());
      assert.equal(await msg(), 'Lámpara colgante: del techo (a 2,70 m, según los muros de la estancia), con 0,70 m de descuelgue; el borde inferior queda a 1,70 m. Revisa y pulsa «Aplicar».');
      assert.equal(await page.locator('#elev [data-elev-object="obj_mesa"]').count(), 1);
      await checks(); await shot('lampara-propuesta');
      await page.keyboard.press('Escape'); assert.equal(await state(), 'idle');

      // Jarrón: mueble de apoyo, tocar la mesa.
      await page.click('[data-pick="obj_jarron"]'); await page.check('input[name=host][value=top]');
      await page.locator('#plan').scrollIntoViewIfNeeded();
      await page.locator('[data-object="obj_mesa"]').click();
      assert.equal(await state(), 'ok', await msg());
      assert.equal(await msg(), 'Jarrón: sobre Mesa de comedor, a 0,75 m. Revisa y pulsa «Aplicar».');

      // Cada caso de la lista da su resultado y no escribe nada.
      for (const c of F.COLOCACIONES) {
        await page.click(`[data-case="${c.id}"]`);
        assert.equal(await code(), c.expect, `${c.id}: ${await msg()}`);
        assert.deepEqual(await project(), strip(base), c.id);
        if (c.id === 'cuadro-puerta') { assert.equal(await page.locator('#elev [data-elev-ghost="refused"]').count(), 1); await checks(); await shot('caso-cuadro-en-puerta'); }
      }
      assert.deepEqual(errors, [], vp.name);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
