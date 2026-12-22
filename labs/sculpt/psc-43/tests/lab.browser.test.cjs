/* SCULPT PSC-43 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-43/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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

// Screen point of a plan point (mm).
const screenOf = (page, x, y) => page.evaluate(([x, y]) => { const svg = document.getElementById('plan'), m = svg.getScreenCTM(); return {x: m.a * x + m.e, y: m.d * y + m.f}; }, [x, y]);

test('laboratorio PSC-43 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-43/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000, touch: false}, {name: 'movil', width: 390, height: 844, touch: true}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.touch});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#plan polygon');

      // Not pointing: a click does nothing.
      let s = await screenOf(page, 2300, 2900);
      await page.mouse.click(s.x, s.y);
      assert.equal(await page.locator('.bubble').count(), 0);

      // Enter the mode with the key C, point at the sofa, ask a suggestion → proposal → apply.
      await page.keyboard.press('c');
      assert.equal(await page.getAttribute('#mode', 'aria-pressed'), 'true');
      await page.mouse.click(s.x, s.y);
      await page.waitForSelector('.bubble');
      assert.match(await page.textContent('.bubble .chips'), /Sofá · Salón/);
      if (shots) await page.screenshot({path: path.join(shots, `psc43-${vp.name}-globo.png`)});
      await page.click('.bubble [data-sug="object-right"]');
      await page.waitForSelector('.pincard .state.proposed');
      assert.match(await page.textContent('.pincard'), /Sofá: 300 mm a la derecha en el plano/);
      const ctxText = JSON.parse(await page.textContent('#ctx'));
      assert.equal(ctxText.targets[0].id, 'obj_sofa'); assert.ok(!('image' in ctxText));
      assert.equal(await page.evaluate(() => window.__psc43.state.project.objects.find(o => o.id === 'obj_sofa').position.x), 2300, 'proponer no cambia nada');
      if (shots) await page.screenshot({path: path.join(shots, `psc43-${vp.name}-propuesta.png`)});
      await page.click('.pincard [data-act="apply"]');
      await page.waitForSelector('.pincard .state.applied');
      assert.equal(await page.evaluate(() => window.__psc43.state.project.objects.find(o => o.id === 'obj_sofa').position.x), 2600);
      await page.click('.pincard [data-act="closecard"]');

      // Region: drag over the living room → a view of the elements, answered.
      const a = await screenOf(page, 800, 1400), b = await screenOf(page, 4200, 3600);
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, {steps: 4}); await page.mouse.move(b.x, b.y, {steps: 4}); await page.mouse.up();
      await page.waitForSelector('.bubble');
      assert.match(await page.textContent('.bubble .chips'), /Zona de \d+ elementos/);
      await page.click('.bubble [data-sug="region"]');
      await page.waitForSelector('.pincard .state.answered');
      await page.click('.pincard [data-act="closecard"]');

      // Free text: the lab says it has no model and asks; a window kept as a client observation.
      s = await screenOf(page, 2550, 30);
      await page.mouse.click(s.x, s.y); await page.waitForSelector('.bubble');
      assert.match(await page.textContent('.bubble .chips'), /Ventana · Salón/);
      await page.fill('#askText', '¿Se puede agrandar?');
      await page.click('.bubble [data-act="note"]');
      assert.match(await page.textContent('#obs'), /Ventana · Salón: ¿Se puede agrandar\?/);
      await page.mouse.click(s.x, s.y); await page.waitForSelector('.bubble');
      await page.fill('#askText', 'Hazla preciosa'); await page.click('.bubble [data-act="send"]');
      await page.waitForSelector('.pincard .state.needs-input');
      assert.match(await page.textContent('.pincard'), /no usa ningún modelo/);

      // Esc unwinds one layer at a time: card, then the mode.
      await page.keyboard.press('Escape'); assert.equal(await page.locator('.pincard').count(), 0);
      await page.keyboard.press('Escape'); assert.equal(await page.getAttribute('#mode', 'aria-pressed'), 'false');

      // The pin follows the moved sofa.
      const pinAt = await page.evaluate(() => document.querySelector('[data-pin]').dataset.at.split(',').map(Number));  // the pin's tip
      assert.deepEqual(pinAt, [2600, 2900]);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `sin desborde horizontal (${overflow}px)`);
      assert.ok(!CJK.test(await page.evaluate(() => document.body.innerText)), 'ningún carácter chino visible');
      const small = await page.evaluate(() => [...document.querySelectorAll('.top button,.bar button,.bubble .btn,.pincard .btn')].filter(b => b.getBoundingClientRect().height < 36).length);
      assert.equal(small, 0);
      if (shots) await page.screenshot({path: path.join(shots, `psc43-${vp.name}-final.png`), fullPage: true});
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
