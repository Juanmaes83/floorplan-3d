'use strict';
/* Ferrow · Opciones de la propuesta, recorrido REAL: Entregar → Historia del cambio → Guardar revisión → Previsualizar como
   cliente → Descargar para el cliente. Caso de control Baldosa → Moqueta con presupuestos SINTÉTICOS (precios ficticios
   rotulados del laboratorio UX-07):
   - Ventana incluida al abrir (sin vista), Pintura excluida con la vista del salón y que requiere Rodapié (opcional, sin
     vista), y Puerta corredera SIN PRECIO (indisponible con su motivo).
   - El cliente ve imagen, importe base, partidas que cambian y total con IVA; suma, resta una sola vez, dependencias,
     pulsaciones repetidas y teclado. Los importes son los de Presupuestar (budget-core) sobre el presupuesto guardado.
   - Vista previa aislada = archivo del ZIP (mismos bytes); el ZIP se abre sin red; proyecto, presupuesto y propuesta
     guardada no cambian; un presupuesto cambiado obliga a revalidar antes de exportar.
   Evidencia opcional: SL_SHOTS=<dir>, SL_EXPORT=<dir>. Chromium con SwiftShader (vistas 3D sin GPU). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process'), crypto = require('node:crypto'), { pathToFileURL } = require('node:url');
const K = require('./ux07/kit.cjs'), F = require('../labs/ux07-ent04/fixtures.js'), L = require('../js/project-library.js'), B = require('../js/budget-core.js'), PO = require('../js/proposal-options-core.js'), { accion } = require('./helpers-perla-entregar.cjs'), { chromium } = require('playwright');
const shots = process.env.SL_SHOTS || null, exp = process.env.SL_EXPORT || null; for (const d of [shots, exp]) if (d) fs.mkdirSync(d, { recursive: true });
const CJK = /[㐀-鿿]/, sha = b => crypto.createHash('sha256').update(b).digest('hex'), D = '#storyLayersDialog ', BUDGET_KEY = 'rubik-budget-v1';
let env, browser;
test.before(async () => { env = await K.start({ authority: true }); browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }); });
test.after(async () => { await browser?.close(); await env?.stop(); });
const PROFILE = { id: 'brd_estudionorte', name: 'Estudio Norte Interiorismo', person: 'Ana Ruiz', phone: '+34 600 123 456', email: 'ana@estudionorte.es', web: 'https://estudionorte.es', tagline: 'Reformas de vivienda', cta: '', logo: null, updatedAt: '2026-11-26T10:00:00.000Z' };
function seed() {
  const m = new Map(), st = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const base = F.before(); base.rooms.find(r => r.id === 'rom_living').floorMaterialId = 'mat_tile800';
  const lib = L.load(st, base); lib.variant(base, 'Propuesta moqueta'); const v = lib.group(lib.activeId()).find(g => g.id === lib.activeId()); const e = JSON.parse(JSON.stringify(base)); e.id = v.project.id; e.name = v.project.name;
  e.rooms.find(r => r.id === 'rom_living').floorMaterialId = 'mat_carpet'; lib.save(e); const group = lib.group(lib.activeId());
  m.set('rubik-sota-brand-profiles-v1', JSON.stringify({ version: 1, profiles: [PROFILE] })); m.set('rubik-sota-brand-delivery-v1', JSON.stringify({ version: 1, entries: Object.fromEntries(group.map(g => [g.id, { profileId: PROFILE.id }])) }));
  // Presupuestos guardados de las dos revisiones; en la propuesta, la puerta corredera queda SIN PRECIO.
  const budgets = Object.fromEntries(group.map(g => [g.project.id, F.budget('complete', g.project)])), after = group.find(g => g.name === 'Propuesta moqueta').project;
  const ab = budgets[after.id], i = ab.items.findIndex(x => x.id === 'opening:sliding-door'); ab.items[i] = B.clearPrice(ab.items[i]);
  m.set(BUDGET_KEY, JSON.stringify(budgets));
  return { storage: Object.fromEntries(m), budgets, after };
}
// Lo que debe mostrar el cliente: Presupuestar sobre el presupuesto guardado sin las partidas no elegidas.
const expected = (budget, keep) => { const drop = ['opening:window', 'paint', 'skirting', 'opening:sliding-door'].filter(id => !keep.includes(id));
  const t = B.calculateBudget({ ...budget, items: budget.items.filter(i => !drop.includes(i.id)) }).totals; return { net: PO.eur(t.net.amount, 'es'), tax: PO.eur(t.tax.amount, 'es'), gross: PO.eur(t.gross.amount, 'es') }; };
async function totals(f) { return { net: await f.locator('[data-total="net"]').innerText(), tax: await f.locator('[data-total="tax"]').innerText(), gross: await f.locator('[data-total="gross"]').innerText() }; }
async function story(page) {
  await page.evaluate(() => FloorPlanProfessionalUI.open('deliver')); const b = await accion(page, '#professionalWorkspace [data-route="story-layers"]'); await b.click();
  await page.waitForSelector(D + '[data-sl="state"]');
}
const row = id => `${D}[data-sl="opt-row"][data-item="${id}"] `;
async function client(f, budget, label) {
  // Al abrir: ventana incluida; pintura y rodapié no; corredera indisponible con su motivo.
  await f.locator('html[data-ready="true"]').waitFor();
  assert.deepEqual(await totals(f), expected(budget, ['opening:window']), label + ' · importe al abrir');
  assert.equal(await f.locator('#opciones-imagen').getAttribute('data-kind'), 'base');
  const sd = f.locator('[data-item="opening:sliding-door"]');
  assert.equal(await sd.getAttribute('data-available'), 'false'); assert.ok(await sd.locator('input').isDisabled()); assert.match(await sd.innerText(), /Sin precio en el presupuesto guardado/);
  assert.match(await f.locator('[data-item="paint"]').innerText(), /Requiere «Rodapié.*»/);
  // Elegir Pintura añade Rodapié (dependencia) y muestra la vista preparada para Pintura.
  await f.locator('[data-item="paint"] input').click();
  assert.ok(await f.locator('[data-item="skirting"] input').isChecked(), 'la dependencia se añade sola');
  assert.deepEqual(await totals(f), expected(budget, ['opening:window', 'paint', 'skirting']), label + ' · suma con dependencia');
  assert.equal(await f.locator('#opciones-imagen').getAttribute('data-kind'), 'option');
  assert.match(await f.locator('#opciones-imagen figcaption').innerText(), /Imagen preparada para «Pintura de paredes»/);
  const changes = await f.locator('#opciones-cambios li').allInnerTexts();
  assert.equal(changes.length, 2); assert.ok(changes.some(t => /Añades · Rodapié/.test(t) && /Necesaria para «Pintura de paredes»/.test(t)), changes.join(' | '));
  // Quitar la ventana (incluida al abrir) resta su importe UNA vez, aunque se pulse dos veces seguidas con el teclado.
  await f.locator('[data-item="opening:window"] input').focus(); await f.locator('[data-item="opening:window"] input').press('Space');
  assert.deepEqual(await totals(f), expected(budget, ['paint', 'skirting']), label + ' · resta');
  assert.equal(await f.locator('#opciones-imagen').getAttribute('data-kind'), 'other', 'sin vista para esa combinación: imagen base explicada');
  assert.match(await f.locator('#opciones-imagen figcaption').innerText(), /no tiene una vista preparada; el importe sí está recalculado/);
  assert.ok((await f.locator('#opciones-cambios').innerText()).includes('Quitas · Ventana (incluida al abrir)'));
  await f.locator('[data-item="opening:window"] input').press('Space'); await f.locator('[data-item="opening:window"] input').press('Space');
  assert.deepEqual(await totals(f), expected(budget, ['paint', 'skirting']), label + ' · pulsar dos veces más deja el mismo estado');
  // Quitar Rodapié quita también Pintura (depende de él): volver a la base devuelve los importes iniciales exactos.
  await f.locator('[data-item="skirting"] input').click();
  assert.ok(!(await f.locator('[data-item="paint"] input').isChecked()));
  await f.locator('[data-item="opening:window"] input').click();
  assert.deepEqual(await totals(f), expected(budget, ['opening:window']), label + ' · de vuelta a la base');
  assert.match(await f.locator('#opciones-cambios').innerText(), /Sin cambios/);
  assert.doesNotMatch(await f.locator('body').innerText(), CJK);
}

test('Ferrow · opciones: profesional elige, cliente simula con imagen, partidas y total; vista previa = ZIP sin red; revalidación', { timeout: 900000 }, async () => {
  const { storage, budgets, after } = seed(), ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([s]) => { if (window.top !== window || sessionStorage.getItem('s')) return; localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.setItem('rubik-lang', 'es'); sessionStorage.setItem('s', '1'); }, [storage]);
  const page = await ctx.newPage(), w = K.watch(page, env.base); try {
    await page.goto(env.base); await page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true');
    if (await page.locator('#welcomeDialog').evaluate(d => d.open).catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#welcomeDialog[open]')); }
    assert.ok((await page.evaluate(() => FloorPlanApp.entryInfo())).variantOf, 'la variante está abierta');
    const project0 = await page.evaluate(() => JSON.stringify(FloorPlanApp.project)), budget0 = await page.evaluate(k => localStorage.getItem(k), BUDGET_KEY);
    await story(page);
    assert.match(await page.locator(D + '[data-sl="opt-summary"]').innerText(), /Ninguna partida marcada como opcional/);
    // Vistas vigentes de la propuesta (para acreditar una opción).
    await page.locator(D + '[data-sl="prepare-views"]').click(); await page.waitForSelector(D + '[data-sl="view"]', { timeout: 240000 });
    const salon = await page.evaluate(() => [...document.querySelectorAll('#storyLayersDialog [data-sl="view"]')].map(x => x.value).find(v => v.startsWith('room')));
    assert.ok(salon, 'hay una vista de estancia');
    // Configuración del profesional.
    for (const id of ['opening:window', 'paint', 'skirting', 'opening:sliding-door']) await page.locator(row(id) + '[data-sl="opt-on"]').check();
    await page.locator(row('opening:window') + '[data-sl="opt-initial"]').selectOption('included');
    assert.ok(await page.locator(row('opening:window') + '[data-sl="opt-view"]').isDisabled(), 'una opción incluida al abrir la representa la imagen base');
    await page.locator(row('paint') + '[data-sl="opt-view"]').selectOption(salon);
    await page.locator(row('paint') + '[data-sl="opt-requires"]').selectOption('skirting');
    assert.match(await page.locator(row('opening:sliding-door') + '[data-sl="opt-state"]').innerText(), /Sin precio en el presupuesto guardado/);
    assert.match(await page.locator(D + '[data-sl="opt-summary"]').innerText(), /^Al abrir: .+ sin IVA · .+ con IVA \(Presupuestar\) · 3 de 4 opción\(es\) disponibles/);
    assert.ok(await page.locator(row('paint') + '[data-sl="opt-requires"]').evaluate(e => e === document.activeElement), 'el foco sigue en el control cambiado');
    if (shots) { await page.locator(D + '[data-sl="options"]').scrollIntoViewIfNeeded(); await page.locator(D + '[data-sl="options"]').screenshot({ path: path.join(shots, 'opciones-profesional.png') }); }
    // Guardar y previsualizar: la portada dice el importe al abrir; el HTML aislado es el del archivo.
    await page.locator(D + '[data-sl="save"]').click(); await page.locator(D + '[data-sl="images"]').click(); await page.waitForSelector(D + '[data-sl="options-preview"]');
    const exp0 = expected(budgets[after.id], ['opening:window']);
    const f = page.frameLocator(D + '[data-sl="options-preview"]');
    await client(f, budgets[after.id], 'vista previa');
    if (shots) { await page.locator(D + '[data-sl="options-preview"]').scrollIntoViewIfNeeded(); await page.locator(D + '[data-sl="options-preview"]').screenshot({ path: path.join(shots, 'opciones-vista-previa.png') }); }
    // La simulación no cambia el proyecto, el presupuesto guardado ni la propuesta guardada.
    assert.equal(await page.evaluate(() => JSON.stringify(FloorPlanApp.project)), project0); assert.equal(await page.evaluate(k => localStorage.getItem(k), BUDGET_KEY), budget0);
    const prop0 = await page.evaluate(() => localStorage.getItem('rubik-story-proposal-v1'));
    assert.ok(await page.locator(D + '[data-sl="download"]').isEnabled());
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator(D + '[data-sl="download"]').click()]);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'opc-')), zip = path.join(dir, 'p.zip'); await dl.saveAs(zip);
    execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-c', 'import zipfile,sys;zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', zip, dir]);
    const man = JSON.parse(fs.readFileSync(path.join(dir, 'propuesta/manifiesto.json'), 'utf8')), html = fs.readFileSync(path.join(dir, 'propuesta/opciones.html'));
    const att = man.attachments.find(a => a.file === 'propuesta/opciones.html'); assert.ok(att, 'el índice lista opciones.html'); assert.equal(att.sha256, sha(html));
    const srcdoc = await page.locator(D + '[data-sl="options-preview"]').evaluate(x => x.srcdoc); assert.equal(sha(Buffer.from(srcdoc, 'utf8')), sha(html), 'vista previa = archivo (mismos bytes)');
    assert.equal(man.options.items.length, 4); assert.equal(man.options.items.find(i => i.label === 'Ventana').initial, 'included');
    assert.equal(PO.eur(man.options.initial.gross, 'es'), exp0.gross);
    const portada = man.sections.find(s => /Cuánto cuesta/.test(s.title)); assert.ok(portada.lines.some(l => l.startsWith('Opciones: puedes activar o quitar 3 extra(s)') && l.includes('sin los 2 extra(s) no incluidos al abrir') && l.includes(exp0.net) && l.includes(exp0.gross)), portada.lines.join(' | '));
    assert.doesNotMatch(fs.readFileSync(path.join(dir, 'propuesta/manifiesto.json'), 'utf8'), /INTERNA|Infinity|NaN/);
    if (exp) { fs.copyFileSync(zip, path.join(exp, 'propuesta-opciones-sintetica.zip')); fs.copyFileSync(path.join(dir, 'propuesta/opciones.html'), path.join(exp, 'opciones.html')); fs.writeFileSync(path.join(exp, 'manifiesto-cliente.json'), JSON.stringify(man, null, 1) + '\n'); }
    // El ZIP descomprimido, sin red, en escritorio y en móvil: el mismo comportamiento.
    for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const oc = await browser.newContext({ viewport: vp, offline: true }), op = await oc.newPage(), reqs = [], errs = [];
      op.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) reqs.push(r.url()); }); op.on('pageerror', e => errs.push(e.message)); op.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await op.goto(pathToFileURL(path.join(dir, 'propuesta/opciones.html')).href);
      await client(op, budgets[after.id], `zip ${vp.width}`);
      const over = await op.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 1, "sin desbordamiento horizontal " + over);
      if (vp.width < 600) assert.equal(await op.locator('[data-total="bar"]').innerText(), (await totals(op)).gross, "la barra fija del móvil muestra el total con IVA");
      // La elección se mantiene en la sesión de consulta (recarga de la misma pestaña).
      await op.locator('[data-item="paint"] input').click(); await op.reload(); await op.locator('html[data-ready="true"]').waitFor();
      assert.ok(await op.locator('[data-item="paint"] input').isChecked(), 'la selección sigue tras recargar');
      if (shots) await op.screenshot({ path: path.join(shots, `opciones-zip-${vp.width}.png`), fullPage: vp.width < 600 });
      assert.deepEqual(reqs, [], 'sin peticiones de red'); assert.deepEqual(errs, []); await oc.close();
    }
    // La propuesta guardada sigue igual tras descargar.
    assert.equal(await page.evaluate(() => localStorage.getItem('rubik-story-proposal-v1')), prop0);
    // Revalidación: un presupuesto cambiado en Presupuestar (otra pestaña) invalida la vista previa antes de exportar.
    const changed = JSON.parse(budget0); changed[after.id].items.find(i => i.id === 'paint').unitPrice += 1;
    await page.evaluate(async ([key, next]) => { const fr = document.createElement('iframe'); fr.srcdoc = '<!doctype html>'; fr.hidden = true; await new Promise(r => { fr.onload = r; document.body.append(fr); }); fr.contentWindow.eval(`localStorage.setItem(${JSON.stringify(key)},${JSON.stringify(next)})`); fr.remove(); }, [BUDGET_KEY, JSON.stringify(changed)]);
    await page.waitForFunction(() => document.querySelector('#storyLayersDialog [data-sl="download"]').disabled);
    assert.match(await page.locator(D + '[data-sl="why"]').innerText(), /Previsualiza como cliente/);
    assert.notEqual(await page.locator(D + '[data-sl="opt-summary"]').innerText(), '', 'las opciones se recalculan con el presupuesto nuevo');
    assert.doesNotMatch(await page.evaluate(() => document.getElementById('storyLayersDialog').innerText), CJK);
    assert.deepEqual(w.errors, []); assert.deepEqual(w.external, []);
  } finally { await ctx.close(); }
});
