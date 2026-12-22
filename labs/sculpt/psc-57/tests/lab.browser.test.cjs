/* SCULPT PSC-57 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-57/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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

test('laboratorio PSC-57 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-57/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES, base = JSON.stringify(F.piso());
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil'});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#plan polygon');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc57-${vp.name}-${n}.png`), fullPage: true}); };
      const project = () => page.evaluate(() => JSON.stringify(window.__psc57.project));
      const state = () => page.getAttribute('#status', 'data-state'), code = () => page.getAttribute('#status', 'data-code'), msg = () => page.textContent('#message');
      const checks = async () => {
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sin desborde horizontal');
        assert.equal(CJK.test(await page.evaluate(() => document.body.innerText + [...document.querySelectorAll('svg text')].map(t => t.textContent).join(' '))), false, 'ningún carácter chino visible');
        const small = await page.$$eval('button, label.check', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent));
        assert.deepEqual(small, [], 'controles de al menos 44 px');
        const font = await page.$$eval('#plan text', ts => Math.min(...ts.map(t => t.getBoundingClientRect().height)));
        assert.ok(font >= 11, `rótulos del plano de ${font} px`);
      };
      assert.equal(await project(), base);
      await checks(); await shot('inicio');

      // Elegir el Baño: hasta dónde llega en cada sentido y qué lo para.
      await page.click('[data-room="rom_bano"]', {position: {x: 10, y: 10}});
      assert.equal(await page.textContent('#title'), 'Baño');
      assert.deepEqual(await page.$$eval('#reach li', xs => xs.map(x => x.dataset.dir + ' ' + x.querySelector('b').nextSibling.textContent)), ['x+ hasta 0,80 m', 'x- hasta 0,30 m', 'y- no se mueve', 'y+ no se mueve']);

      // Flechas: 6 × 100 mm a la derecha → se puede, con las cotas de los dormitorios.
      for (let i = 0; i < 6; i++) await page.click('[data-move="100,0"]');
      assert.equal(await state(), 'ok');
      assert.deepEqual(await page.$$eval('#changes li', xs => xs.map(x => x.textContent)), [
        'Dormitorio principal: ancho 3,80 m → 4,40 m, 13,68 m² → 15,84 m².', 'Baño: se mueve entera, 8,64 m².', 'Dormitorio 2: ancho 5,30 m → 4,70 m, 19,08 m² → 16,92 m².',
        'Van con la estancia: Bañera, Lavabo.', 'Acompañan a su tabique: Armario.']);
      assert.equal(await page.textContent('[data-dim="rom_dorm1"]'), '3,80 m → 4,40 m');
      assert.equal(await project(), base, 'nada cambia antes de aplicar');
      await checks(); await shot('propuesta');
      await page.click('#apply');
      assert.equal(await code(), 'applied');
      const after = JSON.parse(await project());
      assert.deepEqual(after.rooms.find(r => r.id === 'rom_bano').polygon[0], {x: 4650, y: 150});
      await page.click('#undo');
      assert.equal(await code(), 'undone');
      const back = JSON.parse(await project()), b0 = JSON.parse(base); delete back.updatedAt; delete b0.updatedAt;
      assert.deepEqual(back, b0, 'deshacer devuelve el plano exacto');

      // Arrastrar con el puntero: el Baño 1200 mm a la derecha deja su puerta atrás; con «Llevar sus puertas» se puede.
      const dragBy = async mm => { await page.locator('#plan').scrollIntoViewIfNeeded(); const box = await page.locator('[data-room="rom_bano"]').boundingBox(), scale = box.width / 2400, x = box.x + box.width / 2, y = box.y + box.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + mm * scale / 2, y, {steps: 4}); await page.mouse.move(x + mm * scale, y, {steps: 4}); await page.mouse.up(); };
      await dragBy(1200);
      assert.equal(await state(), 'refused'); assert.equal(await code(), 'opening_changes_room');
      assert.equal(await msg(), 'La puerta entre Baño y Pasillo quedaría a caballo entre dos estancias. Puedes llevarla con la estancia.');
      assert.equal(await page.locator('[data-ghost="refused"]').count(), 1);
      await checks(); await shot('rechazo');
      await page.check('#carry');
      await dragBy(1200);
      assert.equal(await state(), 'ok');
      assert.match(await page.textContent('#changes'), /Su puerta se desliza 1200 mm con ella\./);
      await shot('llevar-puerta');
      await page.click('#discard'); await page.uncheck('#carry');

      // Teclado: el Pasillo 100 mm hacia abajo con la flecha.
      await page.click('[data-room="rom_pasillo"]', {position: {x: 30, y: 10}});
      await page.keyboard.press('ArrowDown');
      assert.equal(await state(), 'ok');
      assert.equal(await page.locator('#changes li').count(), 6);
      await page.keyboard.press('Escape'); assert.equal(await state(), 'idle');

      // Cada caso de la lista da su resultado y no escribe nada.
      for (const c of F.MOVIMIENTOS) {
        await page.click(`[data-case="${c.id}"]`);
        assert.equal(await code(), c.ok ? 'ok' : c.code, c.id);
        assert.equal(await project(), base, c.id);
        if (c.id === 'pasillo-300') { await checks(); await shot('caso-tabique-en-puerta'); }
      }
      assert.deepEqual(errors, [], vp.name);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
