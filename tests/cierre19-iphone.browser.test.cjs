'use strict';
// CIERRE-19 · Fallos encontrados con el motor de Safari (WebKit) y las medidas de iPhone, reproducidos también en Chromium:
// - Safari de iPhone no tiene Pointer Lock: «Salir del recorrido» lanzaba un error y no se podía salir del paseo.
// - A 734×343 y 667×331 (iPhone en horizontal) las reglas del teléfono vertical se mezclaban con las de horizontal.
// - En vertical, la barra de la selección en 3D quedaba detrás de la barra de escena.
// Con CIERRE19_WEBKIT=<ejecutable de WebKit> se ejecuta en ese motor.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
let kit, browser, own;
before(async () => {
  kit = await require('./ux07/kit.cjs').start(); browser = kit.browser;
  if (process.env.CIERRE19_WEBKIT) browser = own = await require('playwright').webkit.launch({ executablePath: process.env.CIERRE19_WEBKIT });
});
after(async () => { await own?.close(); await kit?.stop(); });

async function open3d(t, viewport) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, locale: 'es-ES' }); t.after(() => context.close());
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { delete Document.prototype.exitPointerLock; delete Element.prototype.requestPointerLock; });
  await page.goto(kit.base); await page.locator('html[data-editor-ready=true] #welcomeExample').tap();
  await page.locator('[data-view="3d"]').filter({ visible: true }).first().tap();
  await page.waitForFunction(() => window.View3D && document.querySelector('#view3d canvas') && !document.body.classList.contains('busy'), null, { timeout: 60000 });
  return { page, errors };
}

test('sin Pointer Lock (Safari de iPhone) se entra y se sale del paseo', { timeout: 120000 }, async t => {
  const { page, errors } = await open3d(t, { width: 393, height: 659 });
  await page.getByText('Recorrer', { exact: true }).filter({ visible: true }).first().tap();
  await page.locator('#walkStart').tap();
  await page.waitForFunction(() => View3D.walkPose?.() && document.getElementById('joy').style.display === 'block');
  await page.locator('#walkExit').tap();
  await page.waitForFunction(() => document.getElementById('joy').style.display !== 'block' && !document.body.classList.contains('perla-walking'), null, { timeout: 10000 });
  await page.locator('[data-view="2d"]').filter({ visible: true }).first().tap();
  await page.waitForFunction(() => !document.body.classList.contains('m3d'));
  assert.deepEqual(errors, []);
});

for (const viewport of [{ width: 734, height: 343 }, { width: 667, height: 331 }, { width: 863, height: 360 }])
  test(`teléfono en horizontal ${viewport.width}×${viewport.height}: nada cortado ni tapado en 3D`, { timeout: 120000 }, async t => {
    const { page, errors } = await open3d(t, viewport);
    await page.evaluate(() => select({ kind: 'room', id: project.rooms[4].id })); await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const box = s => { const e = typeof s === 'string' ? document.querySelector(s) : s, b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, h: b.height }; };
      const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
      const inside = (sel, host) => { const h = box(host); return [...document.querySelectorAll(sel)].filter(e => e.checkVisibility()).filter(e => { const b = box(e); return b.l < h.l - 1 || b.r > h.r + 1; }).map(e => e.id || e.textContent.trim()); };
      const dock = box('#mobileDock'), stage = box('#stage'), fab = box('#fab'), layers = document.querySelector('#territoryLayers'), jump = document.querySelector('#design3dJump');
      return {
        areas: inside('.perla-areas>button', '.perla-areas'), vista: inside('#viewSeg [data-view]', '#viewSeg'),
        barras: hit(dock, box('.perla-canvas-top')), hueco: Math.round(stage.b - dock.b), fabTapada: !!layers?.checkVisibility({ visibilityProperty: true }) && hit(fab, box(layers)),
        fabFuera: fab.r > innerWidth + 1 || document.querySelector('#fab').scrollWidth > document.querySelector('#fab').clientWidth + 1,
        lienzo: Math.round(innerHeight - stage.b), select: getComputedStyle(jump).appearance, bajos: [...document.querySelectorAll('#mobileDock button')].filter(e => e.checkVisibility() && box(e).h < 40).length, ancho: document.documentElement.scrollWidth - innerWidth };
    });
    assert.deepEqual({ ...r, lienzo: r.lienzo <= 30 }, { areas: [], vista: [], barras: false, hueco: 8, fabTapada: false, fabFuera: false, lienzo: true, select: 'none', bajos: 0, ancho: 0 }, JSON.stringify(r));
    assert.deepEqual(errors, []);
  });

for (const viewport of [{ width: 734, height: 343 }, { width: 667, height: 331 }, { width: 863, height: 360 }])
  test(`paseo en horizontal ${viewport.width}×${viewport.height}: joystick, salida, ayuda y plano a la vista, sin taparse`, { timeout: 120000 }, async t => {
    const { page, errors } = await open3d(t, viewport);
    await page.getByText('Recorrer', { exact: true }).filter({ visible: true }).first().click(); await page.click('#walkStart');
    await page.waitForFunction(() => document.getElementById('joy')?.style.display === 'block'); await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const seen = ['#joy', '#walkExit', '#mobileDock', '#hint3d', '#nav3dMap', '#territoryLayers'].filter(s => document.querySelector(s)?.checkVisibility({ visibilityProperty: true })), hits = [];
      const box = s => document.querySelector(s).getBoundingClientRect();
      seen.forEach((a, i) => seen.slice(i + 1).forEach(b => { const p = box(a), q = box(b); if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) hits.push(a + b); }));
      return { seen, hits, fuera: seen.filter(s => box(s).left < -1 || box(s).right > innerWidth + 1) };
    });
    assert.deepEqual(r, { seen: ['#joy', '#walkExit', '#mobileDock', '#hint3d', '#nav3dMap'], hits: [], fuera: [] }); assert.deepEqual(errors, []);
  });

for (const viewport of [{ width: 393, height: 659 }, { width: 320, height: 568 }])
  test(`teléfono en vertical ${viewport.width}×${viewport.height}: la barra de la selección en 3D se ve y se puede pulsar`, { timeout: 120000 }, async t => {
    const { page, errors } = await open3d(t, viewport);
    await page.evaluate(() => select({ kind: 'room', id: project.rooms[4].id })); await page.waitForTimeout(500);
    const tapados = await page.evaluate(() => [...document.querySelectorAll('#fab .btn')].filter(b => b.checkVisibility()).filter(b => { const r = b.getBoundingClientRect(); return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 6)); }).map(b => b.textContent.trim()));
    assert.deepEqual(tapados, []); assert.deepEqual(errors, []);
  });
