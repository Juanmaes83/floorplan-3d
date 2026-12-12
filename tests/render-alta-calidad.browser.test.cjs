// Laboratorio AISLADO · Render de alta calidad (labs/render-alta-calidad). Chromium; en CI el 3D lo dibuja SwiftShader (CPU),
// así que los tiempos son de CPU, no de una GPU real: se informan, no se exigen.
// 1. Sin WebGPU: trazador frente a captura con el mismo encuadre; tiempo hasta imagen útil; convergencia; liberación.
// 2. Cancelación: se detiene, no entrega imagen y libera el contexto.
// 3. Sin WebGL2: no hay trazador y el laboratorio entrega la captura rápida, diciéndolo.
// 4. Veinte bancos seguidos sin fugas de contextos WebGL.
// 5. Móvil 390 × 844 sin desbordes ni texto en chino. Capturas e informe: QA_SHOTS=<carpeta>.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), { createServer } = require('node:http'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), SHOTS = process.env.QA_SHOTS || null, LAB = '/labs/render-alta-calidad/index.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.glb': 'model/gltf-binary' };
let server, browser, url;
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
async function open(t, { viewport = { width: 1280, height: 900 }, init = null } = {}) {
  const context = await browser.newContext({ viewport, locale: 'es-ES' }); t.after(() => context.close());
  if (init) await context.addInitScript(init);
  const page = await context.newPage(), errors = [], warnings = [], external = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/too many active webgl contexts/i.test(m.text())) warnings.push(m.text()); });
  page.on('request', r => { const u = new URL(r.url()); if (u.origin !== url && u.protocol.startsWith('http')) external.push(u.href); });
  await page.goto(url + LAB); await page.waitForFunction(() => document.documentElement.dataset.labReady === 'true', null, { timeout: 60000 });
  return { page, errors, warnings, external };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name), fullPage: true }); } };
const noWebGPU = () => { try { Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true }); } catch { } };
const noWebGL2 = () => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...a) { return type === 'webgl2' ? null : orig.call(this, type, ...a); }; };
const report = {};

test('1 · sin WebGPU: trazador y captura con el mismo encuadre; imagen útil, convergencia y liberación', { timeout: 420000 }, async t => {
  const { page, errors, external } = await open(t, { init: noWebGPU });
  const caps = await page.evaluate(() => RubikRenderLab.caps);
  assert.equal(caps.webgpu, false, 'WebGPU retirado en esta prueba'); assert.equal(caps.webgl2, true); assert.equal(caps.tracer, true, 'el trazador solo necesita WebGL2 con coma flotante');
  const r = await page.evaluate(async () => {
    const { Lab, Prueba } = RubikRenderLab, g = Prueba.glb(), W = 320, H = 180;
    const b = Lab.createBench({ width: W, height: H, view: g.view }), loaded = await b.load(g.bytes), cap = b.capture();
    const progress = [], tr = await b.trace({ samples: 16, usefulSamples: 8, onProgress: p => progress.push([p.samples, Math.round(p.ms)]) });
    // Encuadre: misma escena y cámara con fondo magenta (ningún material se le parece), captura frente a 2 muestras trazadas.
    const mem1 = b.memory(); b.setBackground('#ff00ff'); const capM = b.capture(), trM = await b.trace({ samples: 2, usefulSamples: 1 }), mem2 = b.memory();
    const fr = Lab.framing(capM.pixels, trM.pixels, W, H), noiseUseful = Lab.noise(tr.usefulPixels, W, H), noiseFinal = Lab.noise(tr.pixels, W, H);
    let diff = 0; for (let i = 0; i < cap.pixels.length; i += 4) diff += Math.abs(cap.pixels[i] - tr.pixels[i]) + Math.abs(cap.pixels[i + 1] - tr.pixels[i + 1]) + Math.abs(cap.pixels[i + 2] - tr.pixels[i + 2]);
    const before = b.memory(), after = b.dispose(), lost = b.renderer.getContext().isContextLost();
    return { meshes: loaded.meshes, captureMs: cap.ms, setupMs: tr.setupMs, usefulMs: tr.usefulMs, totalMs: tr.totalMs, samples: tr.samples, progress, framing: fr,
      noiseUseful, noiseFinal, meanDiff: diff / (W * H * 3), before, after, lost, mem1, mem2, capture: cap.dataURL, traced: tr.dataURL, captureM: capM.dataURL, tracedM: trM.dataURL };
  });
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true });
    for (const [k, v] of [['captura-320x180.png', r.capture], ['trazado-16-muestras-320x180.png', r.traced], ['encuadre-captura.png', r.captureM], ['encuadre-trazado.png', r.tracedM]]) fs.writeFileSync(path.join(SHOTS, k), Buffer.from(v.split(',')[1], 'base64')); }
  assert.equal(r.samples, 16); assert.ok(r.meshes >= 10, `escena de prueba cargada (${r.meshes} mallas)`);
  // Mismo encuadre: la silueta de la escena coincide (IoU) y su centro no se desplaza.
  assert.ok(r.framing.iou > 0.9, `encuadre: IoU ${r.framing.iou.toFixed(3)}`); assert.ok(r.framing.shiftPx < 3, `encuadre: desplazamiento ${r.framing.shiftPx.toFixed(2)} px`);
  assert.ok(r.meanDiff > 2, 'el trazado no es una copia de la captura (sombras e iluminación indirecta)');
  assert.ok(r.noiseFinal < r.noiseUseful, `converge: ruido ${r.noiseUseful.toFixed(2)} con 8 muestras → ${r.noiseFinal.toFixed(2)} con 16`);
  assert.ok(r.usefulMs > 0 && r.usefulMs <= r.totalMs);
  // Liberación: three no conserva geometrías; el contexto se pierde a propósito y con él toda la memoria de GPU.
  // Un segundo trazado en el mismo banco no deja huérfano al anterior (0.0.23 perdía la textura de luces y la del fondo de color).
  assert.deepEqual(r.mem2, r.mem1, 'la memoria no crece de un trazado al siguiente');
  assert.equal(r.after.geometries, 0); assert.ok(r.after.textures <= 2, `texturas contabilizadas tras liberar: ${r.after.textures}`); assert.equal(r.lost, true);
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
  Object.assign(report, { sinWebGPU: { captureMs: Math.round(r.captureMs), setupMs: Math.round(r.setupMs), primeraMuestraMs: r.progress[0]?.[1], imagenUtil8Ms: Math.round(r.usefulMs), total16Ms: Math.round(r.totalMs),
    msPorMuestraTrasCompilar: Math.round((r.totalMs - r.progress[0][1]) / 15), encuadre: r.framing, ruido8: +r.noiseUseful.toFixed(3), ruido16: +r.noiseFinal.toFixed(3), memoriaAntes: r.before, memoriaDespues: r.after, resolucion: '320x180' } });
  t.diagnostic(JSON.stringify(report.sinWebGPU));

});

test('2 · cancelar: se detiene, no entrega imagen y libera; la interfaz vuelve a estar disponible', { timeout: 300000 }, async t => {
  const { page, errors } = await open(t);
  await page.locator('#ejemplo').click(); await page.locator('#trazar').click();
  await page.waitForFunction(() => /Trazando · [2-9]/.test(document.querySelector('#estado').textContent), null, { timeout: 240000 });
  assert.equal(await page.locator('#cancelar').isEnabled(), true);
  await page.evaluate(() => { const w = window.__cancel = {}; document.querySelector('#cancelar').addEventListener('click', () => { w.click = performance.now(); }, { capture: true });
    new MutationObserver(() => { if (w.click && !w.done && /cancelado/i.test(document.querySelector('#estado').textContent)) w.done = performance.now(); }).observe(document.querySelector('#estado'), { childList: true, characterData: true, subtree: true }); });
  const t0 = Date.now(); await page.locator('#cancelar').click();
  await page.waitForFunction(() => /cancelado/i.test(document.querySelector('#estado').textContent), null, { timeout: 30000 }); const latency = Date.now() - t0;
  const s = await page.evaluate(() => ({ estado: document.querySelector('#estado').textContent, img: document.querySelector('#imgTrazado').getAttribute('src'), tracing: RubikRenderLab.bench?.tracing,
    trazar: !document.querySelector('#trazar').disabled, cancelar: !document.querySelector('#cancelar').disabled, memory: RubikRenderLab.bench?.memory() }));
  assert.match(s.estado, /Render cancelado\. No se ha entregado ninguna imagen\./); assert.equal(s.img, null, 'sin imagen trazada'); assert.equal(s.tracing, false, 'el trazador se ha liberado');
  assert.equal(s.trazar, true); assert.equal(s.cancelar, false);
  const m = await page.evaluate(() => RubikRenderLab.dispose()); assert.equal(m.geometries, 0);
  assert.deepEqual(errors, []);
  const inPage = await page.evaluate(() => window.__cancel.done - window.__cancel.click);
  assert.ok(inPage >= 0 && inPage < 15000, `cancelación en la página: ${Math.round(inPage)} ms`);
  report.cancelacion = { latenciaPaginaMs: Math.round(inPage), latenciaConArnesMs: latency, memoriaTrasCancelar: s.memory };
  await shot(page, 'cancelado-escritorio.png');
});

test('3 · sin WebGL2: no hay trazador y se entrega la captura rápida, con aviso', { timeout: 120000 }, async t => {
  const { page, errors } = await open(t, { init: noWebGL2 });
  const caps = await page.evaluate(() => RubikRenderLab.caps); assert.equal(caps.webgl2, false); assert.equal(caps.tracer, false);
  assert.match(await page.locator('#aviso').textContent(), /no puede ejecutar el trazador/);
  await page.locator('#ejemplo').click(); await page.locator('#trazar').click();
  await page.waitForFunction(() => document.querySelector('#imgTrazado').getAttribute('src'), null, { timeout: 60000 });
  assert.match(await page.locator('#capTrazado').textContent(), /Sin trazador en este navegador: se muestra la captura rápida\./);
  const direct = await page.evaluate(async () => { const { Lab, Prueba } = RubikRenderLab, b = Lab.createBench({ width: 160, height: 90 }); await b.load(Prueba.glb().bytes);
    try { await b.trace({ samples: 2 }); return 'trazó'; } catch (e) { return e.code; } finally { b.dispose(); } });
  assert.equal(direct, 'SIN-TRAZADOR'); assert.deepEqual(errors, []);
  await shot(page, 'sin-webgl2-escritorio.png');
});

test('4 · veinte bancos seguidos (cargar, capturar, liberar) sin fugas de contextos WebGL', { timeout: 180000 }, async t => {
  const { page, errors, warnings } = await open(t);
  const r = await page.evaluate(async () => { const { Lab, Prueba } = RubikRenderLab, g = Prueba.glb(), out = [];
    for (let i = 0; i < 20; i++) { const b = Lab.createBench({ width: 160, height: 90, view: g.view }); await b.load(g.bytes); b.capture(); const m = b.dispose(); out.push({ g: m.geometries, lost: b.renderer.getContext().isContextLost() }); }
    return out; });
  assert.ok(r.every(x => x.g === 0 && x.lost), JSON.stringify(r)); assert.deepEqual(warnings, [], 'Chromium no avisa de demasiados contextos'); assert.deepEqual(errors, []);
});

test('5 · móvil 390 × 844: la página se lee sin desbordes', { timeout: 120000 }, async t => {
  const { page, errors } = await open(t, { viewport: { width: 390, height: 844 } });
  await page.locator('#ejemplo').click(); await page.locator('#captura').click();
  await page.waitForFunction(() => document.querySelector('#imgCaptura').getAttribute('src'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desplazamiento horizontal');
  assert.doesNotMatch(await page.locator('body').innerText(), /[㐀-鿿]/, 'sin texto en chino');
  assert.deepEqual(errors, []); await shot(page, 'movil-390x844.png');
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, 'informe.json'), JSON.stringify(report, null, 2));
});

test('6 · abrir el GLB desde el selector conserva la iluminación OP-10 sin pasar view por separado', async t => {
  const { page, errors } = await open(t, {});
  const bytes = await page.evaluate(() => Array.from(new Uint8Array(RubikRenderLab.Prueba.glb().bytes)));
  await page.locator('#glb').setInputFiles({ name: 'op10.glb', mimeType: 'model/gltf-binary', buffer: Buffer.from(bytes) });
  await page.locator('#captura').click();
  await page.waitForFunction(() => document.querySelector('#imgCaptura').src.startsWith('data:image/'));
  const m = await page.evaluate(async () => {
    const { Lab, Prueba } = RubikRenderLab, g = Prueba.glb();
    const differences = (a,b) => a.reduce((n,x,i) => n + (x !== b[i] ? 1 : 0), 0);
    const manual = RubikRenderLab.bench.capture().pixels;
    const ref = async view => {
      const b = Lab.createBench({ width: 640, height: 360, view });
      try { await b.load(g.bytes); return b.capture().pixels; } finally { b.dispose(); }
    };
    try {
      return [differences(manual, await ref(g.view)), differences(manual, await ref({}))];
    } finally { RubikRenderLab.dispose(); }
  });
  assert.equal(m[0], 0, 'la luz del GLB debe coincidir con la vista explícita');
  assert.ok(m[1] > 0, 'el control con luz neutra debe distinguirse');
  assert.deepEqual(errors, []);
});
