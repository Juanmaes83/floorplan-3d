// «Generar y entregar la película desde RUBIK» · P12 → generar → seguir trabajando → recargar → ver → descargar → P7.
// PROVEEDOR SIMULADO (js/pelicula-proveedor-simulado.js): no hay servicio de rodaje ni gasto. Devuelve un MP4 de prueba real
// (2560 × 1440, H.264 High, 25 s, 24 fps) marcado «PROVEEDOR SIMULADO». Todo lo demás es el código del producto: estados,
// procedencia, recuperación, lectura de la cabecera del MP4, descarga del original y publicación P7 con las funciones reales
// api/share.js y api/view.js sobre un almacén Blob ficticio (como tests/share-link.browser.test.cjs).
// El emplazamiento de «Desde el paisaje» se da por preparado sustituyendo FloorPlanSceneSite.missing (fijación de prueba):
// el corte no cambia esos requisitos, que ya cubre tests/pelicula-efectos.browser.test.cjs.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs/promises'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { createServer } = require('node:http'), { Readable } = require('node:stream'), { chromium } = require('playwright');
const { accion, abrirFicha } = require('./helpers-perla-entregar.cjs');
const G = require('../js/pelicula-generar-core.js'), Share = require('../api/share.js'), View = require('../api/view.js');
const root = path.resolve(__dirname, '..'), SHOTS = process.env.QA_SHOTS || '';
const SIM = 'assets/pelicula/simulado/desde-el-paisaje-simulado-2560x1440.mp4';
const SHARE = 'share-fixture-code-0123456789abcdef', RENDER = 'render-fixture-code-0123456789abcdef';
const env = { BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_Store42_secret', RUBIK_SHARE_TOKEN: SHARE, RUBIK_RENDER_TOKEN: RENDER }, HOST = 'store42.public.blob.vercel-storage.com';
const CJK = /[㐀-鿿豈-﫿]/;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary' };
let server, browser, url, simBytes, bigBytes;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
before(async () => {
  simBytes = await fs.readFile(path.join(root, SIM));
  // > 4 MiB: el mismo MP4 con una caja «free» de relleno al final (sigue siendo un MP4 válido; no hace falta ffmpeg en CI).
  const pad = 3 * 1024 * 1024, free = Buffer.alloc(pad); free.writeUInt32BE(pad, 0); free.write('free', 4, 'latin1');
  bigBytes = Buffer.concat([simBytes, free]);
  server = createServer(async (req, res) => {
    try {
      const p = decodeURIComponent(new URL(req.url, 'http://l').pathname);
      if (p === '/__qa/pelicula-grande.mp4') { res.setHeader('Content-Type', 'video/mp4'); return res.end(bigBytes); }
      const f = path.resolve(root, '.' + (p === '/' ? '/index.html' : p)); if (!f.startsWith(root + path.sep)) throw 0;
      res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); res.end(await fs.readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
});
after(async () => { await browser?.close(); await new Promise(r => server.close(r)); });
const shot = async (page, name) => { if (!SHOTS) return; await fs.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
function fakeRes() { return { statusCode: 0, headers: {}, body: '', setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b; } }; }

async function contexto(t, { viewport = { width: 1440, height: 900 }, lang = 'es', provider = {} } = {}) {
  const mobile = viewport.width < 1100;
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, acceptDownloads: true }); t.after(() => context.close());
  const store = new Map(), uploads = [], external = []; let n = 0;
  const blobFetch = async (u, init) => { if (init?.method === 'PUT') { const p = new URL(u).pathname.replace(/\.(\w+)$/, `-r${++n}.$1`); store.set(p, { type: init.headers['x-content-type'], bytes: Buffer.from(init.body) }); return { ok: true, status: 200, json: async () => ({ url: `https://${HOST}${p}` }) }; }
    const hit = store.get(new URL(u).pathname); return hit ? { ok: true, status: 200, text: async () => hit.bytes.toString() } : { ok: false, status: 404 }; };
  await context.route('**/*', async r => {
    const req = r.request(), u = req.url();
    if (u.startsWith(url + 'api/share')) { const body = req.postDataBuffer() || Buffer.alloc(0), stream = Readable.from([body]); stream.method = req.method(); stream.headers = await req.allHeaders(); stream.headers.host ??= new URL(url).host;
      uploads.push({ kind: stream.headers['x-rubik-share-kind'], bytes: body.length, sha: sha(body) });
      const out = fakeRes(); await Share.handler(stream, out, { env, fetchImpl: blobFetch }); return r.fulfill({ status: out.statusCode, headers: out.headers, body: out.body }); }
    if (u.startsWith(url + 'api/view')) { const out = fakeRes(); await View.handler({ method: 'GET', url: u.slice(url.length - 1) }, out, { env, fetchImpl: blobFetch }); return r.fulfill({ status: out.statusCode, headers: out.headers, body: out.body }); }
    if (u.startsWith(`https://${HOST}/`)) { const hit = store.get(new URL(u).pathname); return hit ? r.fulfill({ status: 200, contentType: hit.type, body: hit.bytes }) : r.fulfill({ status: 404, body: '' }); }
    if (u.startsWith(url) || u.startsWith('blob:') || u.startsWith('data:')) return r.continue(); external.push(u); return r.abort();
  });
  await context.addInitScript(([l, p]) => { try { localStorage.setItem('rubik-sota-floorplan-lang', l); } catch { } if (p) globalThis.RUBIK_PELICULA_PROVEEDOR = p; }, [lang, provider]);
  const page = await context.newPage(), errors = []; page.setDefaultTimeout(30000); page.on('pageerror', e => errors.push(e.message));
  return { context, page, errors, uploads, store, external };
}
async function abrirEjemplo(page, lang) {
  await page.goto(url); if (lang === 'en') await page.evaluate(() => window.setLang?.('en'));
  await page.locator('#welcomeExample').click(); await page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true' && window.RubikPeliculaEfectos);
}
// Fijación de prueba: emplazamiento preparado (terreno, ortofoto y colocación), sin tocar el proyecto.
const sitioPreparado = page => page.evaluate(() => { const S = window.FloorPlanSceneSite; window.FloorPlanSceneSite = { ...S, missing: () => [] }; });
async function elegirPaisaje(page) {
  if (!(await page.locator('#professionalWorkspace').isVisible())) await page.locator('#workArea-deliver').click();
  await (await accion(page, '#peliculaEfectosOpen')).click(); await page.waitForSelector('#peliculaEfectosDialog[open]');
  await page.locator('#peliculaDlgTab-desde-el-paisaje').click();
}
const jobState = page => page.evaluate(() => { const j = window.RubikPeliculaGenerar.jobs().at(-1); return j && { id: j.id, state: j.state, phase: j.phase, progress: j.progress, reason: j.reason, project: j.provenance.projectId, entry: j.provenance.entryId, fp: j.provenance.fingerprint, bytes: j.output?.bytes ?? null, delivery: j.delivery }; });
const sinDesborde = page => page.evaluate(() => { const d = document.querySelector('#peliculaEfectosDialog').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });

test('sin proveedor de rodaje, P12 queda como antes (Blender es la acción principal)', { timeout: 120000 }, async t => {
  const { page, errors } = await contexto(t, { provider: null });
  await abrirEjemplo(page, 'es'); await sitioPreparado(page); await elegirPaisaje(page);
  assert.equal(await page.evaluate(() => !!window.RubikPeliculaProveedor), false);
  assert.equal(await page.locator('#peliculaGenerar').count(), 0);
  assert.equal(await page.locator('#peliculaProveedorAviso').count(), 0);
  assert.match(await page.locator('#peliculaConfirm').getAttribute('class'), /\bprimary\b/);
  assert.equal(await page.locator('#peliculaGenerarCard').count(), 0);
  assert.deepEqual(errors, []);
});

test('recorrido completo · escritorio · ES: generar, seguir trabajando, recargar, ver, descargar a plena resolución y publicar en P7', { timeout: 300000 }, async t => {
  const { page, errors, uploads, external } = await contexto(t, { provider: { durationMs: 6000 } });
  await abrirEjemplo(page, 'es'); await sitioPreparado(page);
  const origen = await page.evaluate(() => ({ project: FloorPlanApp.project.id, entry: FloorPlanApp.entryId }));
  await elegirPaisaje(page);
  // Acción principal: Generar película; Blender pasa a acción técnica; el proveedor simulado se anuncia.
  const gen = page.locator('#peliculaGenerar');
  assert.equal(await gen.isDisabled(), false); assert.match(await gen.getAttribute('class'), /\bprimary\b/);
  assert.doesNotMatch(await page.locator('#peliculaConfirm').getAttribute('class'), /\bprimary\b/);
  assert.match(await page.locator('#peliculaProveedorAviso').innerText(), /Proveedor simulado: RUBIK devuelve una película de prueba marcada, no el render/);
  await shot(page, '01-efecto-generar-escritorio-es');
  await gen.click();
  await page.waitForFunction(() => document.querySelector('#peliculaEfectosDialog')?.dataset.state === 'pelicula');
  let j = await jobState(page);
  assert.equal(j.state, 'se-prepara'); assert.equal(j.project, origen.project); assert.equal(j.entry, origen.entry); assert.match(j.fp, /^[0-9a-f]{16}-/);
  assert.match(await page.locator('#peliculaProcedencia').innerText(), /Pedida desde: Proyecto de ejemplo · 1 planta\(s\) · .* · 2560 × 1440 · entorno de la parcela/);
  await page.waitForFunction(() => document.querySelector('#peliculaJobEstado')?.dataset.phase === 'rodando');
  assert.match(await page.locator('#peliculaJobEstado').innerText(), /^Se prepara · rodando · \d+ %$/);
  assert.match(await page.locator('#peliculaSegundoPlano').innerText(), /seguir trabajando o cerrar esta ventana/);
  await shot(page, '02-se-prepara-escritorio-es');
  // Seguir trabajando: la ficha de Entregar muestra el estado.
  await page.locator('#peliculaSeguir').click(); await page.waitForFunction(() => !document.querySelector('#peliculaEfectosDialog').open);
  await page.waitForFunction(() => document.querySelector('#peliculaGenerarCard')?.dataset.state === 'se-prepara');
  assert.match(await page.locator('#peliculaGenerarCard').innerText(), /Película · Desde el paisaje · Se prepara/);
  // Recargar a mitad del rodaje: el trabajo sigue (el servicio rueda en segundo plano) y termina en su proyecto.
  j = await jobState(page); assert.ok(j.progress < 1, 'se recarga antes de terminar');
  await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true' && window.RubikPeliculaGenerar);
  assert.equal((await jobState(page)).state, 'se-prepara', 'tras recargar no se pierde ni se interrumpe');
  if (!(await page.locator('#professionalWorkspace').isVisible())) await page.locator('#workArea-deliver').click();
  await page.waitForFunction(() => document.querySelector('#peliculaGenerarCard')?.dataset.state === 'listo', null, { timeout: 60000 });
  j = await jobState(page); assert.equal(j.state, 'listo'); assert.equal(j.bytes, simBytes.length); assert.equal(j.project, origen.project);
  // Entregar (PERLA): la ficha P12 muestra en su panel el estado y «Ver película».
  await abrirFicha(page, 'P12');
  await page.waitForFunction(() => /Película · Desde el paisaje · Listo · película comprobada/.test(document.querySelector('#professionalWorkspace .perla-panel-open')?.textContent || ''));
  await shot(page, '03a-ficha-p12-listo-escritorio-es');
  // Ver película.
  await (await accion(page, '#peliculaGenerarCardVer')).click();
  await page.waitForFunction(() => document.querySelector('#peliculaEfectosDialog')?.dataset.jobState === 'listo');
  assert.equal(await page.locator('#peliculaJobEstado').innerText(), 'Listo · película comprobada');
  assert.equal(await page.locator('#peliculaFicha').innerText(), 'MP4 · H.264 High · 2560 × 1440 · 25 s · 24 fps · 1,8 MB');
  const video = page.locator('#peliculaVideo');
  if (await video.evaluate(v => !!v.canPlayType('video/mp4; codecs="avc1.640033"'))) {
    await page.waitForFunction(() => { const v = document.querySelector('#peliculaVideo'); return v && v.videoWidth === 2560 && v.videoHeight === 1440 && v.duration === 25; }, null, { timeout: 30000 });
  } else t.diagnostic('Este Chromium no reproduce H.264: la cabecera se comprueba con FloorPlanPeliculaGenerar.inspectMp4 y la descarga.');
  await shot(page, '03-listo-escritorio-es');
  // Descargar MP4: el original, a plena resolución.
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#peliculaDescargar').click()]);
  assert.equal(dl.suggestedFilename(), 'rubik-proyecto-de-ejemplo-desde-el-paisaje-2560x1440-simulado.mp4');
  const file = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'peli-')), dl.suggestedFilename()); await dl.saveAs(file);
  const got = await fs.readFile(file); assert.equal(sha(got), sha(simBytes), 'se descarga el archivo íntegro');
  assert.deepEqual(G.validateOutput(G.inspectMp4(got)), []);
  await page.waitForFunction(() => document.querySelector('#peliculaDescargar')?.dataset.done === 'true');
  // Añadir a la entrega del cliente → P7 la publica por el enlace (≤ 4 MiB).
  await page.locator('#peliculaAEntrega').click();
  assert.equal(await page.locator('#peliculaAEntrega').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#peliculaEntregaEstado').getAttribute('data-check'), 'enlace');
  assert.match(await page.locator('#peliculaEntregaEstado').innerText(), /Se publicará con el enlace de P7 cuando lo confirmes/);
  await shot(page, '04-en-la-entrega-escritorio-es');
  assert.equal(await sinDesborde(page), true);
  await page.locator('#peliculaEfectosClose').click();
  const dialog = page.locator('#shareLinkDialog');
  await abrirFicha(page, 'P7'); await page.locator('#professionalWorkspace .perla-panel-open .panel-f').getByRole('button', { name: 'Publicar enlace para el cliente' }).click(); await dialog.waitFor();
  assert.equal(await dialog.locator('#shareLinkVideo').isChecked(), true);
  assert.match(await dialog.innerText(), /Incluir la película «Desde el paisaje» \(MP4, 1,8 MB\) · proveedor simulado/);
  await dialog.locator('#shareLinkAgree').check(); await dialog.locator('#shareLinkToken').fill(SHARE); await dialog.locator('#shareLinkGo').click();
  await dialog.locator('#shareLinkUrl').waitFor({ timeout: 120000 });
  assert.deepEqual(uploads.map(u => u.kind), ['mp4', 'html'], 'primero la película, después la página');
  assert.equal(uploads[0].sha, sha(simBytes), 'se publica la película entera, sin recomprimir');
  // El cliente abre el enlace sin cuenta ni instalación: la página publicada enlaza la película.
  const link = await dialog.locator('#shareLinkUrl').inputValue();
  const client = await page.context().newPage(); await client.goto(link);
  const src = await client.evaluate(() => document.querySelector('video')?.getAttribute('src') || document.querySelector('video source')?.getAttribute('src'));
  assert.match(src || '', new RegExp('^https://' + HOST.replace(/\./g, '\\.') + '/rubik-share/.*\\.mp4$'));
  await client.close();
  assert.doesNotMatch(await page.evaluate(() => document.body.innerText), CJK);
  assert.deepEqual(external, []); assert.deepEqual(errors, []);
});

test('cambio de proyecto durante el rodaje, película de más de 4 MiB, interrupción y cancelación', { timeout: 300000 }, async t => {
  const { page, errors } = await contexto(t, { provider: { durationMs: 5000, output: '__qa/pelicula-grande.mp4' } });
  await abrirEjemplo(page, 'es'); await sitioPreparado(page);
  const origen = await page.evaluate(() => ({ project: FloorPlanApp.project.id, entry: FloorPlanApp.entryId }));
  await elegirPaisaje(page); await page.locator('#peliculaGenerar').click();
  await page.waitForFunction(() => document.querySelector('#peliculaJobEstado')?.dataset.state === 'se-prepara');
  await page.locator('#peliculaSeguir').click();
  // Abre otro proyecto mientras se rueda: la película no aparece en él…
  await (await accion(page, '[data-route="villa-linde"]')).click();
  await page.waitForFunction(() => FloorPlanApp.levelContext?.levels === 2 && FloorPlanProfessionalUI.area === 'deliver');
  assert.notEqual(await page.evaluate(() => FloorPlanApp.entryId), origen.entry);
  await page.waitForFunction(() => window.RubikPeliculaGenerar.jobs().at(-1)?.state === 'listo', null, { timeout: 60000 });
  assert.equal(await page.locator('#peliculaGenerarCard').isVisible().catch(() => false), false, 'en otro proyecto no se ofrece');
  let j = await jobState(page); assert.equal(j.project, origen.project, '…y termina en el proyecto que la pidió'); assert.equal(j.bytes, bigBytes.length);
  // …y abrirla desde aquí dice que es de otro proyecto: no se puede añadir a esta entrega.
  await page.evaluate(id => window.RubikPeliculaGenerar.open(id), j.id);
  await page.waitForFunction(() => document.querySelector('#peliculaEfectosDialog')?.dataset.jobState === 'listo');
  assert.match(await page.locator('#peliculaOtraRevision').innerText(), /otro proyecto o de otra revisión/);
  assert.equal(await page.locator('#peliculaAEntrega').count(), 0);
  await page.locator('#peliculaEfectosClose').click();
  // Vuelve al proyecto de origen por Proyectos: la película está ahí, lista.
  await page.locator('#projectsBtn').click(); await page.locator('#projectsDialog[open]').waitFor();
  await page.selectOption('#projectList', origen.entry); await page.click('#projectOpen');
  await page.waitForFunction(e => FloorPlanApp.entryId === e, origen.entry);
  if (!(await page.locator('#professionalWorkspace').isVisible())) await page.locator('#workArea-deliver').click();
  await page.waitForFunction(() => document.querySelector('#peliculaGenerarCard')?.dataset.state === 'listo');
  await (await accion(page, '#peliculaGenerarCardVer')).click();
  await page.waitForFunction(() => document.querySelector('#peliculaEfectosDialog')?.dataset.jobState === 'listo');
  assert.equal(await page.locator('#peliculaOtraRevision').count(), 0);
  assert.match(await page.locator('#peliculaFicha').innerText(), /2560 × 1440 · 25 s · 24 fps · 4,8 MB$/);
  await page.locator('#peliculaAEntrega').click();
  assert.equal(await page.locator('#peliculaEntregaEstado').getAttribute('data-check'), 'requiere-subida-directa');
  assert.match(await page.locator('#peliculaEntregaEstado').innerText(), /pesa 4,8 MB: el enlace actual admite hasta 4 MB por archivo\. Requiere la subida directa al almacén \(pendiente de autorización\)/);
  await shot(page, '05-mas-de-4-mib-escritorio-es');
  await page.locator('#peliculaEfectosClose').click();
  const dialog = page.locator('#shareLinkDialog');
  await abrirFicha(page, 'P7'); await page.locator('#professionalWorkspace .perla-panel-open .panel-f').getByRole('button', { name: 'Publicar enlace para el cliente' }).click(); await dialog.waitFor();
  assert.equal(await dialog.locator('#shareLinkVideo').isDisabled(), true);
  assert.match(await dialog.locator('#shareLinkFilmLimit').innerText(), /pesa 4,8 MB: este enlace admite hasta 4 MB por archivo y requiere la subida directa al almacén \(pendiente de autorización\)\. Se publica sin película/);
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#shareLinkDialog').open);
  // Interrupción: el servicio pierde el trabajo → Interrumpido con motivo y «Volver a generar».
  await sitioPreparado(page); await elegirPaisaje(page); await page.locator('#peliculaGenerar').click();
  await page.waitForFunction(() => document.querySelector('#peliculaJobEstado')?.dataset.phase === 'rodando');
  await page.evaluate(() => localStorage.removeItem('rubik-sota-pelicula-sim-v1'));
  await page.waitForFunction(() => document.querySelector('#peliculaJobEstado')?.dataset.state === 'interrumpido');
  assert.equal(await page.locator('#peliculaJobEstado').innerText(), 'Interrumpido · El servicio de rodaje ya no reconoce este trabajo.');
  assert.match(await page.locator('#peliculaComoSeguir').innerText(), /Nada se ha entregado/);
  await shot(page, '06-interrumpido-escritorio-es');
  // Volver a generar y cancelar: Interrumpido · Cancelaste el rodaje.
  await page.locator('#peliculaReintentar').click();
  await page.waitForFunction(() => document.querySelector('#peliculaJobEstado')?.dataset.state === 'se-prepara');
  await page.locator('#peliculaCancelar').click();
  await page.waitForFunction(() => document.querySelector('#peliculaJobEstado')?.dataset.state === 'interrumpido');
  assert.equal(await page.locator('#peliculaJobEstado').innerText(), 'Interrumpido · Cancelaste el rodaje.');
  // La primera película sigue lista y añadida: lo interrumpido no la toca.
  assert.equal(await page.evaluate(() => window.RubikPeliculaGenerar.jobs().filter(x => x.state === 'listo' && x.delivery).length), 1);
  assert.doesNotMatch(await page.evaluate(() => document.body.innerText), CJK); assert.deepEqual(errors, []);
});

for (const lang of ['es', 'en'])
  test(`móvil vertical 390 × 844 · ${lang}: generar y ver sin desbordes`, { timeout: 240000 }, async t => {
    const { page, errors } = await contexto(t, { viewport: { width: 390, height: 844 }, lang, provider: { durationMs: 2500 } });
    await abrirEjemplo(page, lang); await sitioPreparado(page); await elegirPaisaje(page);
    assert.equal((await page.locator('#peliculaGenerar').textContent()).trim(), lang === 'en' ? 'Generate film' : 'Generar película');
    assert.equal(await sinDesborde(page), true);
    await shot(page, `07-efecto-movil-${lang}`);
    await page.locator('#peliculaGenerar').click();
    await page.waitForFunction(() => document.querySelector('#peliculaEfectosDialog')?.dataset.jobState === 'listo', null, { timeout: 60000 });
    assert.equal(await page.locator('#peliculaJobEstado').innerText(), lang === 'en' ? 'Ready · film checked' : 'Listo · película comprobada');
    assert.equal(await page.locator('#peliculaFicha').innerText(), lang === 'en' ? 'MP4 · H.264 High · 2560 × 1440 · 25 s · 24 fps · 1.8 MB' : 'MP4 · H.264 High · 2560 × 1440 · 25 s · 24 fps · 1,8 MB');
    assert.equal(await sinDesborde(page), true);
    const box = await page.locator('#peliculaVideo').boundingBox(); assert.ok(box && box.width <= 390 && box.width > 300, 'el vídeo ocupa el ancho disponible');
    await shot(page, `08-listo-movil-${lang}`);
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), CJK); assert.deepEqual(errors, []);
  });
