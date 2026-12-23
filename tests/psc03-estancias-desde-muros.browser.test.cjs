'use strict';
// PSC-03 · Recorrido real: un tabique nuevo → aviso en «Comprobar el plano» → propuesta → aplicar → deshacer.
const { test } = require('node:test'), assert = require('node:assert/strict');
const { start, editor } = require('./r02a/editor-kit.cjs');
const SHOTS = process.env.PSC03_SHOTS, CJK = /[\u3400-\u9fff]/u;
const NEW = { id: 'wal_nuevo', start: { x: 8000, y: 0 }, end: { x: 8000, y: 3370 }, thicknessMm: 100, heightMm: 2700, structure: 'partition', status: 'new', source: { method: 'manual', review: 'confirmed' } };

for (const [name, opt] of [['escritorio', {}], ['móvil', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) test(`PSC-03 · ${name}`, { timeout: 120000 }, async () => {
  const local = await start(); let context;
  try {
    const s = await editor(local, opt), { page, watch } = s; context = s.context;
    assert.equal(await page.evaluate(() => RubikRoomsFromWallsUI.pending().length), 0, 'el proyecto de ejemplo no avisa');
    await page.evaluate(w => mutate(() => { project.walls.push(w); Core.raiseVersion(project, '1.2.0'); }), NEW);
    assert.equal(await page.evaluate(() => project.walls.at(-1).id), NEW.id);
    await page.evaluate(() => FloorPlanPlanAnalysisUI.open('plan'));
    if (!await page.locator('#planCheckRooms').count()) await page.locator('dialog[open] button', { hasText: 'Calcular' }).click();
    assert.match(await page.locator('#planCheckRooms').innerText(), /Las estancias no siguen a los muros: Partir · «Dormitorio principal»/);
    await page.locator('#planCheckRooms button').click();
    const d = page.locator('#roomsFromWallsDialog'); await d.waitFor();
    const before = await page.evaluate(() => ({ p: snap(), n: project.rooms.length, h: undoStack.length }));
    const split = d.locator('[data-change="split"]'), merge = d.locator('[data-change="merge"]');
    assert.equal(await split.locator('input').isChecked(), true); assert.equal(await merge.locator('input').isChecked(), false);
    assert.match(await merge.innerText(), /Ningún muro las separa/);
    assert.equal(await d.locator('#roomsFromWallsApply').innerText(), 'Aplicar lo marcado (1)');
    const box = await d.evaluate(e => ({ over: e.scrollWidth - e.clientWidth, low: [...e.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 40).length, off: e.getBoundingClientRect().bottom - innerHeight }));
    assert.ok(box.over <= 1 && box.off <= 1, JSON.stringify(box)); assert.equal(box.low, 0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/psc03-${opt.isMobile ? 390 : 1440}.png` });
    // Unir con suelos distintos obliga a elegir: hasta entonces no se puede aplicar.
    if (await merge.locator('select').count()) { await merge.locator('input').check(); assert.equal(await d.locator('#roomsFromWallsApply').isEnabled(), false); await merge.locator('input').uncheck(); }
    await d.locator('#roomsFromWallsApply').click(); await d.waitFor({ state: 'hidden' });
    const after = await page.evaluate(() => ({ n: project.rooms.length, h: undoStack.length, pend: RubikRoomsFromWallsUI.pending().length, names: project.rooms.map(roomDisplay) }));
    assert.equal(after.n, before.n + 1); assert.equal(after.h, before.h + 1); assert.equal(after.pend, 0); assert.equal(new Set(after.names).size, after.n);
    await page.evaluate(() => undo()); assert.equal(await page.evaluate(() => snap()), before.p);
    // Si el plano cambia con la propuesta abierta, no se aplica la caducada.
    await page.evaluate(() => { RubikRoomsFromWallsUI.open(); mutate(() => { project.walls.at(-1).start.x = project.walls.at(-1).end.x = 8200; }); });
    const h = await page.evaluate(() => undoStack.length); await d.locator('#roomsFromWallsApply').click();
    assert.match(await d.locator('#roomsFromWallsError').innerText(), /El plano ha cambiado/); assert.equal(await page.evaluate(() => undoStack.length), h);
    await d.locator('#roomsFromWallsClose').click();
    // Español e inglés sin chino, también con el ejemplo sin estancias.
    for (const l of ['es', 'en']) { const text = await page.evaluate(l => { setLang(l); RubikRoomsFromWallsUI.open(); const e = document.getElementById('roomsFromWallsDialog'), t = e.textContent; e.close(); return t; }, l); assert.doesNotMatch(text, CJK, l); assert.doesNotMatch(text, /rom_|wal_|undefined|NaN/); }
    assert.deepEqual(watch.errors, []);
  } finally { await context?.close(); await local.stop(); }
});

test('PSC-03 · plano propio con muros y sin estancias: el botón de «Dibujar» crea todas', { timeout: 90000 }, async () => {
  const local = await start(); let context;
  try {
    const s = await editor(local), { page, watch } = s; context = s.context;
    await page.evaluate(() => { mutate(() => { project.rooms = []; }); });
    await page.evaluate(() => document.getElementById('traceBtn').click());
    await page.evaluate(() => document.getElementById('traceRoomsFromWalls').click());
    const d = page.locator('#roomsFromWallsDialog'); assert.ok(await d.locator('[data-change="create"]').count() >= 9);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/psc03-crear.png` });
    await d.locator('#roomsFromWallsApply').click(); await d.waitFor({ state: 'hidden' });
    assert.ok(await page.evaluate(() => project.rooms.length) >= 9);
    await page.evaluate(() => RubikRoomsFromWallsUI.open()); assert.match(await d.locator('#roomsFromWallsLead').innerText(), /No falta ninguna estancia/); assert.equal(await d.locator('#roomsFromWallsApply').count(), 0);
    assert.deepEqual(watch.errors, []);
  } finally { await context?.close(); await local.stop(); }
});
