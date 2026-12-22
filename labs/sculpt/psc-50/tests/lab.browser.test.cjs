/* SCULPT PSC-50 · Página del laboratorio en Chromium real (escritorio y móvil), con el cargador de modelos REAL.
 *   node --test labs/sculpt/psc-50/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas)
 * El servidor de prueba sirve el repositorio y una redirección dentro de assets/f3/ para comprobar que no se sigue. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const path = require('path'), http = require('http'), fs = require('fs');
const {chromium} = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..');
const API = require('../fixtures/api-results.json');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json'};
const serve = () => new Promise(resolve => {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    server.seen.push(pathname);
    if (pathname === '/assets/f3/psc50-redireccion.glb') { res.writeHead(302, {location: '/assets/f3/synthetic-bench.glb'}); return res.end(); }
    const file = path.join(ROOT, pathname);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}); fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1', () => resolve(server));
  server.seen = [];
});

test('laboratorio PSC-50 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), origin = `http://127.0.0.1:${server.address().port}`, url = `${origin}/labs/sculpt/psc-50/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES;
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil'});
      const page = await ctx.newPage(), errors = [], outside = [];
      page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|redirect/i.test(m.text())) errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      // Toda petición que salga del servidor de prueba se anota y se corta: ninguna debe existir.
      await ctx.route(u => !String(u).startsWith(origin), r => { outside.push(r.request().url()); return r.abort(); });
      server.seen.length = 0;
      await page.goto(url); await page.waitForSelector('body[data-ready="1"]', {timeout: 30000});
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc50-${vp.name}-${n}.png`), fullPage: true}); };
      const live = await page.evaluate(() => window.__psc50.live);
      assert.equal(live.length, 6);
      for (const c of live) assert.equal(c.holds, true, `${c.id}: ${c.observed}`);
      assert.deepEqual(live.map(c => c.id), ['glb-valido', 'glb-anidadas', 'activo-aprobado', 'activo-fuera', 'activo-huella', 'activo-redireccion']);
      assert.deepEqual(outside, [], 'ninguna petición sale del sitio');
      // El servidor nunca recibió los caminos rechazados: se rechazan antes de pedirlos.
      assert.equal(server.seen.some(p => /materials\/catalog\.json|\?|evil/.test(p)), false, server.seen.join(' '));
      // El banco se pide 3 veces (carga buena, «modelo cambiado» y «tamaño distinto»); una 4.ª sería la redirección seguida.
      assert.equal(server.seen.filter(p => p === '/assets/f3/psc50-redireccion.glb').length, 1, 'la redirección se ha pedido');
      assert.equal(server.seen.filter(p => p === '/assets/f3/synthetic-bench.glb').length, 3, 'la redirección no se sigue');

      const all = API.length + live.length;
      assert.match(await page.textContent('#summary strong'), new RegExp(`^${all} casos comprobados: \\d+ protegidos, 6 hallazgos y 1 que depende de la plataforma\\.$`));
      assert.equal(await page.getAttribute('#summary', 'class'), 'summary ok');
      assert.deepEqual(await page.$$eval('#findings li', xs => xs.map(x => x.dataset.finding)), ['render-por-instancia', 'render-bloqueo-comun', 'origen-esquema', 'origen-copias', 'url-ubicacion', 'ver-usuario']);
      assert.equal(await page.locator('#lessons [data-lesson]').count(), 6);
      assert.equal(await page.locator('#lessons li[data-case]').count(), all);
      assert.equal(await page.locator('#lessons li[data-holds="false"]').count(), 0);
      const checks = async () => {
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sin desborde horizontal');
        assert.equal(CJK.test(await page.evaluate(() => document.body.innerText)), false, 'ningún carácter chino visible');
        const small = await page.$$eval('button, summary', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent));
        assert.deepEqual(small, [], 'controles de al menos 44 px');
      };
      await checks(); await shot('todo');
      await page.click('[data-f="hallazgo"]');
      assert.equal(await page.locator('#lessons li[data-case]:visible').count(), 6);
      assert.equal(await page.isVisible('#findings'), true);
      await page.click('[data-case="render-bloqueo-comun"] summary');
      await checks(); await shot('hallazgos');
      await page.click('[data-f="plataforma"]');
      assert.equal(await page.locator('#lessons li[data-case]:visible').count(), 1);
      assert.equal(await page.isVisible('#findings'), false);
      await page.click('[data-f="protegido"]');
      await page.click('[data-case="glb-anidadas"] summary'); await page.click('[data-case="activo-fuera"] summary');
      await checks(); await shot('protegido');
      assert.deepEqual(errors, [], vp.name);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
