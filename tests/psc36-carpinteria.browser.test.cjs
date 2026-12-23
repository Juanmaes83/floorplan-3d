'use strict';
// PSC-36 · Cuadro de carpintería: núcleo + recorrido real (Cantidades → cuadro → fijar → insertar → deshacer).
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs');
const { start, editor } = require('./r02a/editor-kit.cjs');
const C = require('../js/project-core.js'), K = require('../js/carpentry-schedule-core.js'), B = require('../js/building-core.js');
const SHOTS = process.env.PSC36_SHOTS, CJK = /[\u3400-\u9fff]/u, one = p => [{ id: '', project: p }];
const marks = r => Object.fromEntries(r.rows.map(x => [x.openingId, x.mark]));
// Ventana nueva en la fachada norte, la primera del recorrido: sin fijar renumeraría.
const addWindow = p => { const w = p.walls.find(x => x.id === 'wal_ref-w2'); p.openings.push({ id: 'opn_nueva', wallId: w.id, kind: 'window', offsetMm: 200, widthMm: 600, heightMm: 600, sillHeightMm: 1500 }); return p; };

test('PSC-36 · núcleo · plano y cuadro coinciden, marcas fijadas no se renumeran ni se reutilizan', () => {
  const p = C.initial(), raw = JSON.stringify(p);
  for (const mode of ['type', 'unit']) {
    const r = K.build(one(p), { mode }); assert.equal(r.rows.length, p.openings.length); assert.equal(r.types.reduce((s, t) => s + t.count, 0), r.rows.length);
    if (mode === 'type') for (const x of r.rows) assert.ok(r.types.find(t => t.mark === x.mark).openingIds.includes(x.openingId)); else assert.equal(new Set(r.rows.map(x => x.mark)).size, r.rows.length);
  }
  assert.equal(JSON.stringify(p), raw);
  const first = K.build(one(p), { mode: 'unit' }), loose = marks(K.build(one(addWindow(C.initial())), { mode: 'unit' }));
  assert.ok(Object.entries(marks(first)).some(([id, m]) => loose[id] !== m), 'sin fijar, insertar renumera');
  const f = C.initial(); f.extensions = { ...f.extensions, [K.FIELD]: first.store('2026-01-01T00:00:00.000Z') }; C.validate(f, { strict: true });
  const next = K.build(one(addWindow(f)), { mode: 'unit' }); for (const [id, m] of Object.entries(marks(first))) assert.equal(marks(next)[id], m); assert.deepEqual(next.pending, ['V13']);
  const gone = C.clone(f), out = gone.openings.shift(), old = marks(first)[out.id]; const after = K.build(one(gone), { mode: 'unit' });
  assert.ok(!Object.values(marks(after)).includes(old), 'la marca del hueco borrado queda reservada'); assert.ok(after.store('2026-01-02T00:00:00.000Z').units.some(e => e[1] === old));
  const dem = C.initial(); dem.walls.find(w => w.id === dem.openings[0].wallId).status = 'demolished'; assert.ok(K.build(one(dem)).skipped.demolished >= 1);
  assert.deepEqual([K.handOf('start', 'left'), K.handOf('end', 'left'), K.handOf('end', 'right'), K.handOf('start', 'right')], ['right', 'left', 'right', 'left']);
  const bad = C.initial(); bad.extensions = { [K.FIELD]: { v: 1, at: 'x', types: [['a', '<img>'], null, 5], units: [] } }; assert.equal(K.build(one(bad)).rows.length, bad.openings.length);
});

test('PSC-36 · edificio · una serie única entre plantas y la planta admite las marcas guardadas', () => {
  const b = B.addLevel(B.create(C.initial(), { name: 'Edificio' }), C.initial()), list = b.levels.map(l => ({ id: l.id, project: l.project })), r = K.build(list, { mode: 'unit' });
  assert.equal(new Set(r.rows.map(x => x.mark)).size, r.rows.length); assert.equal(r.rows.length, 2 * C.initial().openings.length);
  const t = K.build(list); assert.equal(new Set(t.types.map(x => x.key)).size, t.types.length);
  const p = C.clone(b.levels[1].project); p.extensions = { ...p.extensions, [K.FIELD]: r.store('2026-01-01T00:00:00.000Z') }; assert.doesNotThrow(() => B.validate(B.setProject(b, b.levels[1].id, p)));
  assert.equal(K.build([list[0], { ...list[1], project: p }], { mode: 'unit' }).pending.length, 0, 'se leen aunque estén en otra planta');
});

for (const [name, opt] of [['escritorio', {}], ['móvil', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) test(`PSC-36 · ${name}`, { timeout: 120000 }, async () => {
  const local = await start(); let context;
  try {
    const s = await editor(local, opt), { page, watch } = s; context = s.context;
    await page.evaluate(() => (window.FloorPlanQuantityUI || window.FloorPlanQuantityScheduleUI).open());
    await page.locator('#quantityCarpentry').click(); const d = page.locator('#carpentryDialog'); await d.waitFor();
    const drawn = await d.evaluate(e => ({ plan: [...e.querySelectorAll('[data-mark]')].map(x => x.dataset.mark), rows: [...e.querySelectorAll('#carpentryTable tbody tr')].map(r => r.cells[0].textContent), over: e.scrollWidth - e.clientWidth, small: [...e.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 40).map(b => b.id), overlap: (() => { const c = [...e.querySelectorAll('[data-mark] circle')].map(x => [+x.getAttribute('cx'), +x.getAttribute('cy')]); return c.some((a, i) => c.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 500)); })() }));
    assert.deepEqual([...new Set(drawn.plan)].sort(), [...drawn.rows].sort()); assert.ok(drawn.over <= 1, String(drawn.over)); assert.deepEqual(drawn.small, []); assert.equal(drawn.overlap, false, 'ninguna marca tapa a otra');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/psc36-${opt.isMobile ? 390 : 1440}.png` });
    const [file] = await Promise.all([page.waitForEvent('download'), d.locator('#carpentryCsv').click()]); const text = fs.readFileSync(await file.path(), 'utf8');
    assert.match(text, /^\ufeffMarca;Clase;/); assert.equal(text.trim().split('\r\n').length, drawn.rows.length + 1); assert.doesNotMatch(text, CJK);
    await d.locator('#carpentryMode-unit').click(); const before = await page.evaluate(() => snap());
    assert.match(await d.locator('#carpentryState').innerText(), /provisionales/); await d.locator('#carpentryFix').click(); assert.match(await d.locator('#carpentryState').innerText(), /Marcas fijadas/); assert.equal(await d.locator('#carpentryFix').count(), 0);
    if (SHOTS) await d.locator('#carpentryTable').scrollIntoViewIfNeeded(), await page.screenshot({ path: `${SHOTS}/psc36-unidad-${opt.isMobile ? 390 : 1440}.png` });
    await page.evaluate(() => { undo(); }); assert.equal(await page.evaluate(() => snap()), before);
    // Impresión: documento propio con plano y cuadro.
    await page.evaluate(() => { const make = document.createElement; document.createElement = function (t) { const e = make.apply(this, arguments); if (t === 'iframe') e.addEventListener('load', () => { e.contentWindow.print = () => { window.__printed = e.contentDocument.body.innerText; }; }, { capture: true }); return e; }; });
    await d.locator('#carpentryPrintBtn').click(); await page.waitForFunction(() => window.__printed); assert.match(await page.evaluate(() => window.__printed), /Cuadro de carpintería/); assert.doesNotMatch(await page.evaluate(() => window.__printed), CJK);
    for (const l of ['es', 'en']) { const all = await page.evaluate(l => { document.getElementById('carpentryDialog').close(); setLang(l); RubikCarpentryUI.open(); return document.getElementById('carpentryDialog').textContent; }, l); assert.doesNotMatch(all, CJK); assert.doesNotMatch(all, /undefined|NaN|rom_|opn_/); }
    assert.deepEqual(watch.errors, []);
  } finally { await context?.close(); await local.stop(); }
});
