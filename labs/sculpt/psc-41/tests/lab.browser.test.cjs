/* SCULPT PSC-41 · Recorrido de la página del laboratorio en Chromium real (escritorio y móvil).
 *   node --test labs/sculpt/psc-41/tests/lab.browser.test.cjs          (CAPTURES=carpeta para guardar capturas) */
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

test('laboratorio PSC-41 en Chromium (escritorio y móvil)', async () => {
  const server = await serve(), url = `http://127.0.0.1:${server.address().port}/labs/sculpt/psc-41/index.html`;
  const browser = await chromium.launch(), shots = process.env.CAPTURES, base = JSON.stringify(F.vivienda());
  try {
    for (const vp of [{name: 'escritorio', width: 1440, height: 1000}, {name: 'movil', width: 390, height: 844}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, deviceScaleFactor: shots ? 2 : 1, hasTouch: vp.name === 'movil'});
      const page = await ctx.newPage(), errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto(url); await page.waitForSelector('#summary strong');
      const shot = async n => { if (shots) await page.screenshot({path: path.join(shots, `psc41-${vp.name}-${n}.png`), fullPage: true}); };
      const summary = () => page.textContent('#summary strong');
      const project = () => page.evaluate(() => JSON.stringify(window.__psc41.project));
      const states = () => page.$$eval('#plan [data-state]', xs => xs.map(x => `${x.dataset.state}:${x.dataset.id}`).sort());
      const checks = async () => {
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sin desborde horizontal');
        assert.equal(CJK.test(await page.evaluate(() => document.body.innerText)), false, 'ningún carácter chino visible');
        const small = await page.$$eval('button', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent));
        assert.deepEqual(small, [], 'botones de al menos 44 px');
        const font = await page.$$eval('#plan text', ts => Math.min(...ts.map(t => t.getBoundingClientRect().height)));
        assert.ok(font >= 11, `rótulos del plano de ${font} px`);
      };

      // Reforma: vista previa sin escribir nada.
      assert.equal(await summary(), 'Vista previa: 3 cambios y 1 nota · pendiente de que una persona confirme.');
      assert.deepEqual(await states(), ['created:opn_v-comedor-sur', 'updated:obj_mesa-comedor', 'updated:opn_hueco-paso']);
      assert.deepEqual(await page.$$eval('#diff li', xs => xs.map(x => x.textContent)), [
        'Hueco de paso de 1,20 m entre Comedor y Cocina: posición en el muro: 2,00 m → 1,80 m; ancho: 1,20 m → 1,60 m.',
        'Nuevo: la ventana de 1,20 m junto a Comedor.', 'Mesa de comedor: se mueve 300 mm a la izquierda y 100 mm hacia arriba en el plano.']);
      assert.equal(await project(), base);
      assert.equal(await page.isDisabled('#apply'), true, 'no se aplica sin confirmar');
      await checks(); await shot('vista-previa');

      // Punto de control, confirmar, aplicar.
      await page.click('#cpsave');
      await page.click('#confirm'); await page.click('#apply');
      assert.equal(await summary(), 'Aplicado en un solo paso: 3 cambios · se puede deshacer.');
      assert.notEqual(await project(), base);
      // Deshacer: exacto.
      await page.click('#undo');
      assert.equal(await project(), base);
      assert.match(await page.textContent('#message'), /^Deshecho: el proyecto vuelve a la revisión rv1-[0-9a-f]{16}\.$/);

      // Otro cambio entre confirmar y aplicar: no se aplica nada.
      await page.click('#confirm'); await page.click('#interfere');
      assert.match(await page.textContent('#message'), /^No se aplica \(revision_mismatch\): El proyecto ha cambiado desde la propuesta/);
      await page.click('#reset'); assert.equal(await project(), base);

      // Dos lotes aplicados y vuelta al punto de control.
      await page.click('#cpsave');
      await page.click('#confirm'); await page.click('#apply');
      await page.click('[data-lote="conNotas"]');
      assert.equal(await summary(), 'Vista previa: 5 cambios y 4 notas · pendiente de que una persona confirme.');
      assert.deepEqual(await states(), ['created:wal_banco', 'deleted:opn_p-armario', 'deleted:wal_armario', 'updated:opn_p-salon-cocina', 'updated:opn_p-sin-giro']);
      assert.match(await page.textContent('#notes'), /la operación no cambia nada y se omite[\s\S]*se quita también la puerta de 0,70 m/);
      assert.equal(await page.textContent('[data-op="1"] .chip'), 'Se omite');
      await shot('con-notas');
      await page.click('#confirm'); await page.click('#apply');
      assert.equal(await page.locator('#cplist tbody tr[data-cp="antes del asistente"] li').count(), 8);
      await shot('puntos-de-control');
      await page.click('[data-restore="antes del asistente"]');
      assert.equal(await project(), base);
      assert.equal(await page.textContent('#message'), 'De vuelta en «antes del asistente»: 8 cambios, revisados por las mismas guardas.');

      // Rechazos: cada lote da su código y no escribe nada.
      await page.click('[data-lote="rechazos"]');
      assert.equal(await page.locator('#caselist li').count(), F.LOTES.rechazos.length);
      for (const [i, c] of F.LOTES.rechazos.entries()) {
        await page.click(`[data-case="${i}"]`);
        assert.equal(await page.getAttribute('#refusal', 'data-code'), c.code, c.title);
        assert.equal(await project(), base, c.title);
        assert.equal(await page.isDisabled('#confirm'), true, c.title);
        if (c.code === 'openings_overlap') { assert.deepEqual(await states(), ['refused:opn_v-salon-2']); await checks(); await shot('rechazo-huecos'); }
        if (c.atomic) { assert.equal(await summary(), 'Rechazado (has_dependents) en la operación 4: no se escribe nada.'); assert.deepEqual(await page.$$eval('#batch .chip', xs => xs.map(x => x.textContent)).then(x => x.slice(0, 4)), ['No se escribe', 'No se escribe', 'No se escribe', 'Rechazada']); await shot('rechazo-atomico'); }
        if (c.code === 'new_conflict') assert.deepEqual(await states(), ['refused:obj_mesa-centro']);
      }
      await checks();
      assert.equal(await page.locator('#guardlist li').count(), 9);
      assert.deepEqual(errors, [], vp.name);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
