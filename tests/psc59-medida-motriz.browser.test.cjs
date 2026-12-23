'use strict';
// PSC-59 · Cota motriz en «Desplazar muro»: se escribe la medida libre de la estancia y el tabique se mueve.
const { test } = require('node:test'), assert = require('node:assert/strict');
const { start, editor } = require('./r02a/editor-kit.cjs');
const C = require('../js/project-core.js'), M = require('../js/wall-move-core.js');
const WALL = 'wal_ref-w38', SHOTS = process.env.PSC59_SHOTS;

test('PSC-59 · núcleo · entrada, postcondición, rechazos y proyecto intacto', () => {
  assert.deepEqual(['4800', '480 cm', '4,8 m', '4.8m', '+20 cm', '-5cm', '−5 cm', '', 'abc', '1,5', '-9 m', '0'].map(t => M.parseMeasure(t, 1000)), [4800, 4800, 4800, 4800, 1200, 950, 950, null, null, null, null, null]);
  const p = C.initial(), before = JSON.stringify(p), list = M.clearances(p, WALL);
  assert.deepEqual(list.map(c => [c.roomId, c.mm]).sort(), [['rom_gbath', 2160], ['rom_kid', 2760], ['rom_mbath', 1540]]);
  let driven = 0;
  for (const w of p.walls) for (const c of M.clearances(p, w.id)) for (const t of [c.mm + 40, c.mm - 40]) {
    const r = M.drive(p, w.id, c.roomId, String(t)); if (!r.ok) continue;
    driven++; C.validate(r.next); assert.equal(M.clearances(r.next, w.id).find(x => x.roomId === c.roomId).mm, t, w.id);
  }
  assert.ok(driven >= 20, String(driven));
  assert.equal(M.drive(p, WALL, 'rom_kid', 'x').code, 'bad-measure');
  assert.equal(M.drive(p, WALL, 'rom_kid', '2760').code, 'same-measure');
  assert.equal(M.drive(p, WALL, 'rom_kitchen', '3000').code, 'not-drivable');
  assert.equal(M.drive(p, WALL, 'rom_kid', '100').ok, false);
  assert.deepEqual(M.clearances(p, p.walls.find(w => w.structure === 'exterior').id), [], 'fachada: no se ofrece lo que siempre se rechaza');
  assert.equal(JSON.stringify(p), before);
  for (const code of ['not-drivable', 'bad-measure', 'same-measure', 'measure-not-met']) for (const l of ['es', 'en']) assert.doesNotMatch(M.explain(code, l), /[\u3400-\u9fff]/u);
});

for (const [name, opt] of [['escritorio', {}], ['móvil', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) test(`PSC-59 · ${name} · medida escrita → tabique movido, un paso de deshacer`, { timeout: 90000 }, async () => {
  const local = await start(); let context;
  try {
    const s = await editor(local, opt), { page, watch } = s; context = s.context;
    await page.evaluate(id => select({ kind: 'wall', id }), WALL);
    if (opt.isMobile && !await page.locator('aside.right').evaluate(n => n.classList.contains('open'))) await page.locator('#tgPanel').tap();
    const panel = page.locator('#wallMove'); await panel.locator('summary').click();
    const kid = panel.locator('[data-wm-room="rom_kid"]');
    assert.equal(await kid.inputValue(), '2760 mm');
    const before = await page.evaluate(() => ({ p: snap(), h: undoStack.length }));
    await kid.fill('2,60 m'); await kid.press('Enter');
    assert.match(await panel.locator('#wallMoveResult').innerText(), /2760 → 2600 mm de medida libre/);
    assert.equal(await page.evaluate(() => snap()), before.p, 'la vista previa no toca el proyecto');
    const box = await panel.evaluate(e => ({ over: e.scrollWidth - e.clientWidth, small: [...e.querySelectorAll('input,button')].filter(x => x.getBoundingClientRect().height < 40).length }));
    assert.ok(box.over <= 1, 'sin desbordamiento'); assert.equal(box.small, 0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/psc59-${opt.isMobile ? 390 : 1440}.png` });
    // Cambiar a milímetros descarta la medida escrita: nunca dos órdenes a la vez.
    await panel.locator('#wallMoveMm').fill('50'); assert.equal(await kid.inputValue(), '2760 mm'); assert.equal(await panel.locator('#wallMoveApply').isEnabled(), false);
    await kid.fill('2600'); await panel.locator('#wallMovePreview').click(); await panel.locator('#wallMoveApply').click();
    const after = await page.evaluate(id => ({ h: undoStack.length, mm: RubikWallMove.clearances(project, id).find(c => c.roomId === 'rom_kid').mm }), WALL);
    assert.deepEqual(after, { h: before.h + 1, mm: 2600 });
    await page.evaluate(() => undo()); assert.equal(await page.evaluate(() => snap()), before.p);
    await page.evaluate(() => setLang('en'));
    assert.doesNotMatch(await page.locator('#wallMove').evaluate(e => e.textContent), /[\u3400-\u9fff]/u);
    assert.deepEqual(watch.errors, []);
  } finally { await context?.close(); await local.stop(); }
});
