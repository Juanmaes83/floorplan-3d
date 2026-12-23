// Tanda 1 · «Archivo → Verificar proyecto, Lista de materiales, Cuadro de carpintería» en la aplicación real (PSC-05,
// PSC-78, PSC-36). Leen el proyecto sin cambiarlo; «Fijar marcas» escribe el campo `mark` en un paso de deshacer y la
// lámina dibuja esas marcas. Nada en chino visible en ES ni en EN (regla del propietario).
//   CHROME=/opt/pw-browsers/chromium node --test --test-concurrency=1 tests/tanda1-documents.browser.test.cjs
const {test, before, after} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), {createServer} = require('node:http'), {chromium} = require('playwright');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3100-\u31FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const ART = process.env.TANDA1_ARTIFACTS || 'qa-results/tanda1-documentos';
let server, url;
before(async () => {
  const root = path.resolve(__dirname, '..');
  server = createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + (req.url === '/' ? '/index.html' : new URL(req.url, 'http://local').pathname));
      if (!file.startsWith(root + path.sep)) throw Error('path');
      res.setHeader('Content-Type', /\.m?js$/.test(file) ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.json') ? 'application/json' : 'text/html');
      res.end(await fs.readFile(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}/`;
});
after(async () => new Promise(r => server.close(r)));
async function setup(t, viewport) {
  const browser = await chromium.launch({executablePath: process.env.CHROME, args: ['--no-sandbox', '--enable-unsafe-swiftshader']}); t.after(() => browser.close());
  const page = await browser.newPage({viewport, isMobile: viewport.width < 1000, hasTouch: viewport.width < 1000, acceptDownloads: true}), errors = [], consoleErrors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', async route => { if (!process.env.THREE_LOCAL_DIR) return route.continue(); await route.fulfill({contentType: 'text/javascript', headers: {'access-control-allow-origin': '*'}, body: await require('./helpers/three-module.cjs')(route.request().url(), () => null)}); });
  await page.goto(url); await page.waitForFunction(() => window.FloorPlanSheet && window.FloorPlanApp && window.FloorPlanProjectDocuments);
  await page.locator('#welcomeExample').click();
  await page.evaluate(() => window.FloorPlanPerla?.setGuide?.(true, {focus: false})).then(() => page.locator('#guideClose').click());
  return {page, errors, consoleErrors};
}
const state = page => page.evaluate(() => ({project: JSON.stringify(FloorPlanApp.project), undo: undoStack.length, redo: redoStack.length}));
const openMenu = async (page, id) => { await page.locator('details.menu summary').click(); await page.locator(id).click(); };
const shot = async (page, name) => { await fs.mkdir(ART, {recursive: true}); await page.screenshot({path: path.join(ART, name + '.png')}); };
const visibleText = (page, sel) => page.locator(sel).evaluate(el => el.innerText);
async function language(page, code) {
  for (let i = 0; i < 3 && (await page.evaluate(() => LANG)) !== code; i++) await page.locator('#langBtn').click();
  assert.equal(await page.evaluate(() => LANG), code);
}

test('Verificar proyecto: informe único con lo no comprobado, sin cambiar el proyecto, sin chino en ES/EN', {timeout: 120000}, async t => {
  const {page, errors, consoleErrors} = await setup(t, {width: 1440, height: 900});
  const before = await state(page);
  await openMenu(page, '#verifyBtn');
  assert.equal(await page.locator('#verifyDialog').evaluate(d => d.open), true);
  const text = await visibleText(page, '#verifyDialog');
  assert.match(text, /Verificar proyecto/); assert.match(text, /No comprobado/); assert.match(text, /No es una comprobación normativa ni estructural/);
  assert.doesNotMatch(text, /\bcumple\b|\bcorrecto\b/i, 'nunca dice «cumple» ni «correcto»');
  assert.ok(!CJK.test(text), 'nada en chino en ES');
  assert.ok(['blocked', 'findings', 'partial', 'clear'].includes(await page.locator('.pd-verdict').getAttribute('data-state')));
  await shot(page, 'verificar-es-1440');
  // Dar la holgura mínima ejecuta la revisión de holguras y deja el proyecto igual.
  await page.locator('#verifyClearance').fill('600'); await page.locator('#verifyClearance').dispatchEvent('change');
  await page.locator('#verifyAgain').click();
  assert.match(await visibleText(page, '#verifyDialog'), /Desde la verificación anterior/);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#verifyDialog').evaluate(d => d.open), false);
  assert.deepEqual(await state(page), before, 'verificar no cambia el proyecto ni el historial');
  await language(page, 'en');
  await openMenu(page, '#verifyBtn');
  const en = await visibleText(page, '#verifyDialog');
  assert.match(en, /Check project/); assert.match(en, /Not checked/); assert.ok(!CJK.test(en), 'nada en chino en EN');
  await shot(page, 'verificar-en-1440');
  await page.locator('#verifyDialog .pd-close').click();
  await language(page, 'zh');
  assert.equal(await page.locator('#verifyBtn').textContent(), 'Check project', 'en chino la interfaz usa el inglés (sin chino literal en el código)');
  assert.deepEqual(errors, []); assert.deepEqual(consoleErrors, []);
});

test('Lista de materiales: por estancia, totales, comprobaciones y CSV; nombres sin chino aunque el dato lo tenga', {timeout: 120000}, async t => {
  const {page, errors, consoleErrors} = await setup(t, {width: 1440, height: 900});
  const before = await state(page);
  assert.ok(await page.evaluate(() => FloorPlanApp.project.rooms.some(r => /[\u4E00-\u9FFF]/.test(r.name || ''))), 'el proyecto de ejemplo guarda nombres en chino');
  await openMenu(page, '#materialListBtn');
  const rooms = await page.evaluate(() => FloorPlanApp.project.rooms.length);
  assert.equal(await page.locator('#materialListDialog section[data-room]').count(), rooms);
  const text = await visibleText(page, '#materialListDialog');
  assert.ok(!CJK.test(text), 'nada en chino en ES'); assert.match(text, /Totales por material/);
  assert.equal(await page.locator('#materialListDialog [data-agree]').getAttribute('data-agree'), 'true', 'la lista concuerda con las cantidades del proyecto');
  await shot(page, 'lista-materiales-es-1440');
  const pending = page.waitForEvent('download'); await page.locator('#materialListCsv').click();
  const file = await pending, csv = (await fs.readFile(await file.path())).toString('utf8');
  assert.match(file.suggestedFilename(), /^lista-materiales-.+\.csv$/);
  assert.ok(csv.startsWith('\uFEFF"Estancia";"Partida"'), 'BOM y cabecera');
  assert.ok(!CJK.test(csv), 'el CSV tampoco lleva chino en ES');
  await page.locator('#materialListDialog .pd-close').click();
  assert.deepEqual(await state(page), before, 'leer la lista no cambia el proyecto');
  await language(page, 'en');
  await openMenu(page, '#materialListBtn');
  assert.ok(!CJK.test(await visibleText(page, '#materialListDialog')), 'nada en chino en EN');
  assert.deepEqual(errors, []); assert.deepEqual(consoleErrors, []);
});

test('Cuadro de carpintería: guardar marcas (campo 1.13.0 + mapa), la lámina las dibuja, deshacer las quita', {timeout: 150000}, async t => {
  const {page, errors, consoleErrors} = await setup(t, {width: 1440, height: 900});
  const before = await state(page);
  await openMenu(page, '#carpentryBtn');
  assert.match(await page.locator('#carpentryState').textContent(), /Marcas provisionales/);
  assert.equal(await page.locator('#carpentryMode-type').getAttribute('aria-pressed'), 'true', 'por tipo por defecto (D-PSC36-3)');
  const rows = await page.locator('#carpentryTable tbody tr').count();
  assert.ok(rows > 0);
  assert.ok(!CJK.test(await visibleText(page, '#carpentryDialog')));
  await shot(page, 'carpinteria-es-1440');
  assert.deepEqual(await state(page), before, 'abrir el cuadro no cambia nada');
  // Fijar: un paso de deshacer, versión 1.13.0 (o superior), campo en cada hueco del cuadro y mapa en el almacén.
  await page.locator('#carpentryFix').click();
  const saved = await page.evaluate(() => ({version: FloorPlanApp.project.schemaVersion, marks: FloorPlanApp.project.openings.filter(o => o.mark).length, undo: undoStack.length,
    map: JSON.parse(localStorage.getItem('rubik-carpentry-marks-v1') || '{}')[FloorPlanApp.project.id] || null}));
  assert.ok(/^(1\.1[3-9]|2\.[1-9])/.test(saved.version), saved.version);
  assert.ok(saved.marks > 0); assert.equal(saved.undo, before.undo + 1);
  assert.equal(saved.map?.format, 'rubik-sota.carpentry-marks'); assert.equal(saved.map?.mode, 'type');
  assert.match(await page.locator('#carpentryState').textContent(), /Marcas fijadas.*salen en la lámina/);
  assert.equal(await page.locator('#carpentryFix').count(), 0, 'sin cambios pendientes no se vuelve a guardar');
  // La otra numeración no se cambia sola en la lámina: se ofrece fijarla.
  await page.locator('#carpentryMode-unit').click(); assert.match(await page.locator('#carpentryState').textContent(), /la lámina no lleva estas/);
  assert.equal(await page.locator('#carpentryFix').count(), 1); await page.locator('#carpentryMode-type').click(); assert.equal(await page.locator('#carpentryFix').count(), 0);
  const csvWait = page.waitForEvent('download'); await page.locator('#carpentryCsv').click();
  const csv = (await fs.readFile(await (await csvWait).path())).toString('utf8');
  assert.ok(csv.startsWith('\uFEFFMarca;Clase;'), 'CSV por tipo con BOM');
  await page.locator('#carpentryClose').click();
  // La lámina dibuja las marcas guardadas, en la misma cantidad que los huecos marcados.
  await openMenu(page, '#openSheet');
  const sheet = await page.locator('#sheetPreview').evaluate(async img => { if (!img.complete) await new Promise(r => { img.onload = r; }); return (await fetch(img.src)).text(); });
  const tags = (sheet.match(/data-opening-id="/g) || []).length;
  assert.match(sheet, /data-carpentry-marks="true"/); assert.equal(tags, saved.marks); assert.match(sheet, /del cuadro de carpintería/);
  // Ninguna marca pisa el nombre de una estancia, una cota ni otra marca.
  const over = await page.evaluate(svg => { const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:1600px;z-index:-1'; host.innerHTML = svg.slice(svg.indexOf('<svg')); document.body.append(host);
    const g = host.querySelector('[data-carpentry-marks]'), box = e => e.getBoundingClientRect(), marks = [...g.querySelectorAll('text')], names = [...[...g.parentNode.children].filter(e => e.tagName === 'text' && e.querySelector('title')), ...g.closest('svg').querySelectorAll('text[data-dim-mm]')];
    const hit = (a, b) => { const p = box(a), q = box(b), m = 1; return p.left + m < q.right - m && q.left + m < p.right - m && p.top + m < q.bottom - m && q.top + m < p.bottom - m; };
    const out = []; marks.forEach((m, i) => { for (const o of [...names, ...marks.slice(i + 1)]) if (hit(m, o)) out.push(m.textContent + '/' + o.textContent); }); const n = names.length; host.remove(); return {out, n}; }, sheet);
  assert.ok(over.n > 20, 'nombres y cotas'); assert.deepEqual(over.out, []);
  await shot(page, 'lamina-con-marcas-es-1440');
  await page.locator('#sheetClose').click();
  // Deshacer quita el campo; la lámina vuelve a salir sin marcas.
  await page.keyboard.press('Control+z');
  assert.equal(await page.evaluate(() => FloorPlanApp.project.openings.filter(o => o.mark).length), 0);
  await openMenu(page, '#openSheet');
  const plain = await page.locator('#sheetPreview').evaluate(async img => { if (!img.complete) await new Promise(r => { img.onload = r; }); return (await fetch(img.src)).text(); });
  assert.doesNotMatch(plain, /data-carpentry-marks/);
  await page.locator('#sheetClose').click();
  // Con el campo deshecho, el mapa sigue proponiendo la misma numeración y se puede volver a guardar.
  await openMenu(page, '#carpentryBtn');
  assert.equal(await page.locator('#carpentryFix').count(), 1); assert.match(await page.locator('#carpentryState').textContent(), /Marcas provisionales/);
  await page.evaluate(() => setLang('en'));   // con el diálogo modal abierto, el cambio de idioma lo rehace
  await page.waitForFunction(() => /Door and window schedule/.test(document.querySelector('#carpentryTitle').textContent));
  assert.ok(!CJK.test(await visibleText(page, '#carpentryDialog')), 'nada en chino en EN (el diálogo abierto se rehace)');
  assert.match(await visibleText(page, '#carpentryDialog'), /Door and window schedule/);
  assert.deepEqual(errors, []); assert.deepEqual(consoleErrors, []);
});

test('Móvil 390 × 844: los tres diálogos caben y se cierran con el teclado', {timeout: 120000}, async t => {
  const {page, errors} = await setup(t, {width: 390, height: 844});
  for (const [btn, dlg, name] of [['#verifyBtn', '#verifyDialog', 'verificar'], ['#materialListBtn', '#materialListDialog', 'lista-materiales'], ['#carpentryBtn', '#carpentryDialog', 'carpinteria']]) {
    await openMenu(page, btn);
    const box = await page.locator(dlg).boundingBox();
    assert.ok(box.width <= 390 && box.x >= 0, `${dlg} cabe a lo ancho`);
    await shot(page, `${name}-es-390`);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(dlg).evaluate(d => d.open), false);
  }
  assert.deepEqual(errors, []);
});
