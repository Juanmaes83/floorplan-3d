// Laboratorio AISLADO · acabados procedurales con FastNoise Lite (labs/ruido-procedural). Chromium; en CI el 3D lo dibuja
// SwiftShader (CPU): los tiempos se informan, no se exigen salvo un techo amplio.
// 1. Las cuatro recetas frente al catálogo de hoy, misma cámara y luz: relieve que responde a la luz, sin costura, memoria liberada.
// 2. Mismos bytes en Chromium que en Node (determinismo entre motores).
// 3. Móvil 390 × 844 sin desbordes ni texto en chino. Capturas e informe: QA_SHOTS=<carpeta>.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { createServer } = require('node:http'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), SHOTS = process.env.QA_SHOTS || null, LAB = '/labs/ruido-procedural/index.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
let server, browser, url; const report = {};
before(async () => {
  server = createServer((req, res) => {
    try { const p = new URL(req.url, 'http://local').pathname, file = path.resolve(ROOT, '.' + decodeURIComponent(p));
      if (!file.startsWith(ROOT + path.sep)) throw Error('path'); const body = fs.readFileSync(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
});
after(async () => { await browser?.close(); await new Promise(r => server?.close(r)); });
async function open(t, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport, locale: 'es-ES' }); t.after(() => context.close());
  const page = await context.newPage(), errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { const u = new URL(r.url()); if (u.origin !== url && u.protocol.startsWith('http')) external.push(u.href); });
  await page.goto(url + LAB); await page.waitForFunction(() => document.documentElement.dataset.labReady === 'true', null, { timeout: 60000 });
  return { page, errors, external };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name), fullPage: true }); } };

test('1 · cuatro recetas frente al catálogo: relieve que responde a la luz, sin costura y memoria liberada', { timeout: 300000 }, async t => {
  const { page, errors, external } = await open(t);
  report.familias = {};
  for (const family of ['terrazzo', 'granite', 'marble', 'slate']) {
    await page.selectOption('#familia', family); await page.locator('#comparar').click();
    await page.waitForFunction(f => RuidoLab.state.last?.family === f && !RuidoLab.state.busy, family, { timeout: 120000 });
    const r = await page.evaluate(() => { const { images, ...rest } = RuidoLab.state.last; return { ...rest, memory: RuidoLab.state.memory }; });
    // Con relieve (terrazo, pizarra): un suelo con solo color cambia casi uniforme al mover la luz; con relieve, punto a punto.
    // Pulidos (granito, mármol): no tienen relieve y la receta no lo inventa; lo que ganan es brillo que varía por grano o veta.
    // Relieve medido sin el mapa de color: solo normal y rugosidad. El catálogo de hoy no trae normal para estas familias.
    assert.ok(r.relief.noise > 0.3, `${family}: la receta apenas responde a la luz (${r.relief.noise.toFixed(2)})`);
    if (['terrazzo', 'slate'].includes(family)) assert.ok(r.relief.noise > 2 * r.relief.today, `${family}: respuesta al relieve ${r.relief.noise.toFixed(2)} frente a ${r.relief.today.toFixed(2)} hoy`);
    else assert.ok(r.roughness.max - r.roughness.min > 0.06, `${family}: la rugosidad debería variar (de ${r.roughness.min.toFixed(2)} a ${r.roughness.max.toFixed(2)}; hoy es un valor único)`);
    assert.ok(r.seam.color.rank < 0.98 && r.seam.height.rank < 0.98, `${family}: costura`);
    assert.ok(r.bakeMs < 6000, `${family}: generación ${r.bakeMs} ms`); assert.ok(r.gpuBytes <= 4 * 1048576 * 1.01, 'como mucho lo que ocupa hoy el roble (4 MB)');
    assert.equal(r.memory.geometries, 0); assert.equal(r.memory.textures, 0, `${family}: texturas tras liberar`);
    assert.match(await page.locator('#estado').textContent(), /^Listo\./);
    report.familias[family] = { catalogo: r.catalogId, colorMedio: r.mean, generacionMs: r.bakeMs, px: r.size, memoriaGPU_MB: +(r.gpuBytes / 1048576).toFixed(2),
      respuestaRelieve: { hoy: +r.relief.today.toFixed(2), receta: +r.relief.noise.toFixed(2) }, rugosidad: { hoyValorUnico: r.roughness.today, recetaMedia: +r.roughness.mean.toFixed(3), recetaDesviacion: +r.roughness.std.toFixed(3), recetaMin: +r.roughness.min.toFixed(3), recetaMax: +r.roughness.max.toFixed(3) },
      costura: { color: { salto: +r.seam.color.ratio.toFixed(2), rank: +r.seam.color.rank.toFixed(3) }, relieve: { salto: +r.seam.height.ratio.toFixed(2), rank: +r.seam.height.rank.toFixed(3) } } };
    await shot(page, `comparacion-${family}.png`);
  }
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
});

test('2 · mismos bytes en Chromium que en Node', { timeout: 120000 }, async t => {
  const { page } = await open(t);
  const inPage = await page.evaluate(async () => {
    const { bakeNoise } = await import('./recetas-ruido.mjs'), out = {};
    for (const f of ['terrazzo', 'granite', 'marble', 'slate']) { const b = bakeNoise(f, [170, 160, 150], undefined, { size: 128 }); out[f] = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b.color)), v => v.toString(16).padStart(2, '0')).join(''); }
    return out;
  });
  const { bakeNoise } = await import(require('node:url').pathToFileURL(path.join(ROOT, 'labs/ruido-procedural/recetas-ruido.mjs')).href);
  for (const f of Object.keys(inPage)) assert.equal(inPage[f], crypto.createHash('sha256').update(bakeNoise(f, [170, 160, 150], undefined, { size: 128 }).color).digest('hex'), f);
  report.determinismo = 'sha256 idéntico en Chromium y Node (4 recetas, 128 px)';
});

test('3 · móvil 390 × 844: la página se lee sin desbordes', { timeout: 180000 }, async t => {
  const { page, errors } = await open(t, { width: 390, height: 844 });
  await page.selectOption('#familia', 'slate'); await page.locator('#comparar').click();
  await page.waitForFunction(() => RuidoLab.state.last?.family === 'slate' && !RuidoLab.state.busy, null, { timeout: 120000 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desplazamiento horizontal');
  assert.doesNotMatch(await page.locator('body').innerText(), /[㐀-鿿]/, 'sin texto en chino');
  assert.deepEqual(errors, []); await shot(page, 'movil-390x844.png');
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, 'informe.json'), JSON.stringify(report, null, 2));
});
