/* SCULPT PSC-58 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-58/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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

test('laboratorio PSC-58 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-58/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES, base = F.piso();
  const strip = p => { const x = typeof p === 'string' ? JSON.parse(p) : JSON.parse(JSON.stringify(p)); delete x.updatedAt; return x; };
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil'});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#plan polygon');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc58-${vp.name}-${n}.png`), fullPage: true}); };
      const project = async () => strip(await page.evaluate(() => JSON.stringify(window.__psc58.project)));
      const state = () => page.getAttribute('#status', 'data-state'), code = () => page.getAttribute('#status', 'data-code'), msg = () => page.textContent('#message');
      const changes = () => page.$$eval('#changes li', xs => xs.map(x => x.textContent));
      const checks = async () => {
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sin desborde horizontal');
        assert.equal(CJK.test(await page.evaluate(() => document.body.innerText + [...document.querySelectorAll('svg text')].map(t => t.textContent).join(' '))), false, 'ningún carácter chino visible');
        const small = await page.$$eval('button, .seg label, select, input[type=text]', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent || b.id));
        assert.deepEqual(small, [], 'controles de al menos 44 px');
        const font = await page.$$eval('#plan text', ts => Math.min(...ts.map(t => t.getBoundingClientRect().height)));
        assert.ok(font >= 11, `rótulos del plano de ${font} px`);
      };
      // Toca un punto del plano dado en milímetros (como lo haría una persona sobre la estancia).
      const tap = async (x, y) => { await page.locator('#plan').scrollIntoViewIfNeeded(); const p = await page.evaluate(([x, y]) => { const s = document.getElementById('plan'), q = s.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(s.getScreenCTM()); return {x: r.x, y: r.y}; }, [x, y]);
        await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.up(); };
      const undoAll = async () => { while (!(await page.isDisabled('#undo'))) await page.click('#undo'); };
      assert.deepEqual(await project(), strip(base));
      await checks(); await shot('inicio');

      // Separar el comedor del salón sin muro: elegir el Salón y trazar la línea de borde a borde.
      await tap(3000, 7000);
      assert.equal(await page.textContent('#title'), 'Salón');
      await tap(4750, 5100); await tap(4750, 8800);
      assert.equal(await state(), 'ok', await msg());
      assert.deepEqual(await changes(), ['Salón: 17,48 m².', 'Comedor: 10,26 m², zona nueva.', 'Pasan a Comedor: Mesa de comedor.',
        'Sin muro: el separador mide 3,80 m; el rodapié de Salón pasa a 12,10 m porque ese lado no lleva.']);
      assert.deepEqual(await project(), strip(base), 'nada cambia antes de aplicar');
      await checks(); await shot('separador-propuesta');
      await page.click('#apply');
      assert.equal(await code(), 'applied');
      let p = await project();
      assert.deepEqual(p.extensions['x-rubik-separadores'].items.map(s => [s.start, s.end, s.rooms]), [[{x: 4750, y: 5050}, {x: 4750, y: 8850}, ['rom_salon', 'rom_salon-1']]]);
      assert.equal(await page.locator('[data-separator]').count(), 1);
      assert.equal(await page.getAttribute('#audit', 'data-state'), 'ok');
      await checks(); await shot('separador-aplicado');
      await page.click('#undo');
      assert.deepEqual(await project(), strip(base), 'deshacer devuelve el plano exacto');
      await page.click('#undo').catch(() => {});

      // El editor mueve el tabique del pasillo sin saber del separador; la revisión lo dice y se recoloca.
      await page.click('[data-case="comedor"]'); await page.click('#apply');
      await page.click('#simulate');
      assert.equal(await page.getAttribute('#audit', 'data-code'), 'not_on_shared_edge');
      assert.equal(await page.textContent('#auditMsg'), 'El separador ya no está en el lado común de Salón y Comedor.');
      await checks(); await shot('revision-separador');
      await page.click('#reconcile'); assert.equal(await state(), 'ok'); await page.click('#apply');
      assert.equal(await page.getAttribute('#audit', 'data-state'), 'ok');
      p = await project(); assert.deepEqual(p.extensions['x-rubik-separadores'].items[0].start, {x: 4750, y: 5350});

      // Unir de nuevo, y convertir en tabique.
      await page.click('[data-act="toWall"]'); assert.equal(await state(), 'ok', await msg());
      assert.deepEqual(await changes(), ['Tabique nuevo en el lugar del separador; Salón 15,93 m² y Comedor 9,28 m².', 'Comedor no tiene puerta: el tabique la deja cerrada.']);
      await page.click('#discard');
      await page.click('[data-act="join"]'); assert.equal(await state(), 'ok'); await page.click('#apply');
      p = await project(); assert.equal(p.rooms.length, base.rooms.length); assert.equal((p.extensions || {})['x-rubik-separadores'], undefined);
      await undoAll(); assert.deepEqual(await project(), strip(base), 'todo deshecho');

      // Tabique: el segundo punto sigue la recta; un vestidor en el Dormitorio 2.
      await page.check('input[name=mode][value=wall]'); await page.fill('#name', 'Vestidor'); await page.selectOption('#family', 'storage');
      await tap(9000, 2000); await tap(10000, 200); await tap(10300, 3700);
      assert.equal(await state(), 'ok', await msg());
      assert.deepEqual(await changes(), ['Dormitorio 2: 12,24 m².', 'Vestidor: 6,48 m², zona nueva.', 'Pasan a Vestidor: Cama individual.', 'Tabique nuevo de 3,80 m y 100 mm de grueso.', 'Vestidor no tiene puerta: el tabique la deja cerrada.']);
      await checks(); await shot('tabique-propuesta');
      await page.click('#apply'); p = await project();
      assert.deepEqual(p.walls.at(-1).start, {x: 10000, y: 0}); assert.equal((p.extensions || {})['x-rubik-separadores'], undefined);
      await undoAll();

      // Teclado: recorrer el borde con las flechas y poner los puntos con Intro; una línea por el borde no divide.
      await page.check('input[name=mode][value=separator]');
      await tap(3000, 7000); await page.focus('#plan');
      for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      assert.equal(await state(), 'refused'); assert.equal(await code(), 'cut_outside');
      await page.keyboard.press('Escape'); assert.equal(await state(), 'idle');

      // Cada caso de la lista da su resultado y no escribe nada.
      for (const c of F.DIVISIONES) {
        await page.click(`[data-case="${c.id}"]`);
        assert.equal(await code(), c.expect, `${c.id}: ${await msg()}`);
        assert.deepEqual(await project(), strip(base), c.id);
        if (c.id === 'tabique-puerta') { assert.equal(await page.locator('[data-ghost="refused"]').count(), 1); await checks(); await shot('caso-tabique-en-puerta'); }
        if (c.id === 'sofa-a-caballo') assert.ok((await changes()).includes('Sofá queda a caballo entre las dos zonas; cuenta en Salón.'));
      }
      assert.deepEqual(errors, [], vp.name);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
