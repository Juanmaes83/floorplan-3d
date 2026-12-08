// OP-10 · «Entregar → Escena para Blender» en la app real (Chromium; Firefox/WebKit con SCENE_BROWSERS=chromium,firefox,webkit).
// C5 de principio a fin por la interfaz, robustez (GLB retrasado, recurso ausente, cancelación, escena vacía), determinismo de
// exportaciones sucesivas, C2 (0 mallas sin ID), C3 (0 caras coincidentes visibles), invariantes de no mutación y OP-02.
// UX-312 PERLA · Entregar (maqueta c96888ac): cada ficha muestra una acción; las demás están en su panel de detalle.
// Esta prueba abre antes el panel de la ficha (tests/helpers-perla-entregar.cjs). La acción y su efecto no cambian.
const {abrirFicha,accion}=require('./helpers-perla-entregar.cjs');
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http');
const Capture = require('../scripts/interop/scene-capture.cjs'), Fixtures = require('./fixtures/scene-blender/build.cjs'), Scene = require('../js/scene-capture-core.js');
const browsers = (process.env.SCENE_BROWSERS || 'chromium').split(',');
let tmp, fx;
before(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-export-')); fx = path.join(tmp, 'fx'); Fixtures.build(fx); });
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));

function reportDeterminismDifference(context, runs) {
  const [control] = runs;
  const outputs = ['scene.glb', 'manifest.json'];
  if (runs.every(run => outputs.every(file => run.report.outputs[file].sha256 === control.report.outputs[file].sha256))) return;
  const reference = J(path.join(tmp, control.name, 'scene.json'));
  const entries = runs.map(({ name, report }) => {
    const directory = path.join(tmp, name);
    const scene = J(path.join(directory, 'scene.json'));
    const glb = fs.readFileSync(path.join(directory, 'scene.glb'));
    const binary = glb.subarray(28 + glb.readUInt32LE(12));
    const difference = scene.meshes.findIndex((mesh, index) => JSON.stringify(mesh) !== JSON.stringify(reference.meshes[index]));
    return {
      name, browserVersion: report.browserVersion, viewport: report.viewport, input: report.input.sha256,
      glb: report.outputs['scene.glb'], binarySha256: require('node:crypto').createHash('sha256').update(binary).digest('hex'),
      camera: scene.view.camera, light: scene.view.light, frame: scene.frame, stats: scene.stats,
      firstMeshDifference: difference < 0 ? null : {
        index: difference, actual: scene.meshes[difference].name, reference: reference.meshes[difference]?.name
      },
      fallbacks: report.fallbacks, stability: report.stability, metrics: report.metrics
    };
  });
  context.diagnostic(JSON.stringify(entries));
}

for (const browser of browsers) {
  test(`C5 · interfaz real de principio a fin (${browser}): ZIP con GLB + manifiesto + LEEME, sin mutación ni red`, { timeout: 240000 }, async () => {
    const out = path.join(tmp, 'ui-' + browser), r = await Capture.capture(path.join(fx, 'f3-openings.json'), out, { via: 'ui', browser });
    assert.deepEqual(r.invariants, { projectUnchanged: true, storageUnchanged: true, externalRequests: 0, pageErrors: 0, blockedAssetRequests: 0 });
    for (const f of ['scene.glb', 'manifest.json', 'LEEME.txt', 'package.zip', 'ui-ready.png']) assert.ok(fs.existsSync(path.join(out, f)), f);
    assert.match(fs.readFileSync(path.join(out, 'package-name.txt'), 'utf8'), /^rubik-escena-blender-prj_op10-f3-openings\.zip$/);
    const m = J(path.join(out, 'manifest.json')), scene = J(path.join(out, 'scene.json'));
    assert.equal(m.format, 'rubik-sota.scene-delivery');
    assert.match(m.captureId, /^[0-9a-f-]{36}$/, 'each render kit identifies its capture');
    for (const f of ['rodar.sh', 'RODAR-windows.bat', 'rubik_blender_rodaje.py', 'rubik-materiales.json']) assert.ok(m.files[f]?.sha256, 'rodaje kit and Material Tokens in the ZIP from the real UI: ' + f); assert.equal(m.scene.stats.unlinked, 0, 'C2: every mesh identified');
    assert.ok(m.scene.view.camera && m.scene.view.light, 'C7: camera and light declared');
    assert.equal(Scene.coincidentFaces(scene).defects.length, 0, 'C3: no visible coincident faces');
    assert.equal(J(path.join(out, 'record.json')).identity.status, 'observed-only', 'C6: no confirmed F0 revision claimed');
  });
}

test('C3: acwall has no visible coincident faces between louver and grille', { timeout: 240000 }, async () => {
  const project = Fixtures.f1Rectangular(), id = 'obj_op10-acwall';
  const [room] = project.rooms;
  project.objects = [{ id, type: 'acwall', name: 'Wall AC', position: { x: 0, y: 0 }, rotationDeg: 0,
    size: { widthMm: 900, depthMm: 250, heightMm: 300 }, color: '#f6f7f8', roomId: room.id }];
  const file = path.join(tmp, 'acwall.json'), out = path.join(tmp, 'acwall-scene');
  fs.writeFileSync(file, JSON.stringify(project));
  await Capture.capture(file, out, { via: 'api' });
  const scene = J(path.join(out, 'scene.json')), meshFilter = mesh => mesh.entity.id === id;
  assert.ok(scene.meshes.some(meshFilter), 'the real viewer renders and identifies the wall AC');
  assert.deepEqual(Scene.coincidentFaces(scene, { meshFilter }).defects, []);
});

test('Robustez · GLB retrasado 6 s: espera y produce los MISMOS bytes; exportaciones sucesivas deterministas', { timeout: 240000 }, async t => {
  const a = await Capture.capture(path.join(fx, 'f3-openings.json'), path.join(tmp, 'det-a'), { via: 'api' });
  const b = await Capture.capture(path.join(fx, 'f3-openings.json'), path.join(tmp, 'det-b'), { via: 'api' });
  const d = await Capture.capture(path.join(fx, 'f3-openings.json'), path.join(tmp, 'delayed'), { via: 'api', delayAssetsMs: 6000 });
  reportDeterminismDifference(t, [{ name: 'det-a', report: a }, { name: 'det-b', report: b }, { name: 'delayed', report: d }]);
  assert.equal(a.outputs['scene.glb'].sha256, b.outputs['scene.glb'].sha256, 'successive exports');
  assert.equal(a.outputs['manifest.json'].sha256, b.outputs['manifest.json'].sha256, 'manifest is deterministic too');
  assert.equal(a.outputs['scene.glb'].sha256, d.outputs['scene.glb'].sha256, 'late GLB awaited, not captured half-loaded');
  assert.ok(d.metrics.prepareMs >= 1000 || d.metrics.loadMs >= 6000, 'the delay was actually exercised');
});

test('El encuadre observado conserva el centro del plano al entrar en 3D con un resize pendiente', { timeout: 240000 }, async () => {
  const input = path.join(fx, 'f3-openings.json'), out = path.join(tmp, 'pending-resize');
  let expected;
  await Capture.capture(input, out, { via: 'api', enter3D: async page => {
    const height = await page.evaluate(() => {
      const stage = document.querySelector('#stage'), height = stage.clientHeight;
      stage.style.height = (height - 24) + 'px';
      return height;
    });
    await page.waitForFunction(height => {
      const svg = document.querySelector('#plan');
      return svg.clientHeight === height - 24 && Math.abs(svg.viewBox.baseVal.height * view.s - svg.clientHeight) < 0.01;
    }, height);
    expected = await page.evaluate(async () => {
      const svg = document.querySelector('#plan'), box = svg.viewBox.baseVal;
      const center = FloorPlanApp.geometry.center;
      const target = [(box.x + box.width / 2 - center.x) / 1000, 0, (box.y + box.height / 2 - center.y) / 1000];
      document.querySelector('#stage').style.removeProperty('height');
      await setView('3d');
      return target.map(value => Number(value.toFixed(6)) || 0);
    });
  } });
  const { view: { camera } } = J(path.join(out, 'scene.json'));
  assert.deepEqual(camera.target, expected, 'la captura conserva el centro del plano visible antes del resize');
});

test('Robustez · modelo ausente: la escena se entrega con su representación genérica y lo declara', { timeout: 240000 }, async () => {
  const r = await Capture.capture(path.join(fx, 'f3-openings.json'), path.join(tmp, 'blocked'), { via: 'api', blockAssets: true });
  assert.ok(r.invariants.blockedAssetRequests >= 1);
  const m = J(path.join(tmp, 'blocked', 'manifest.json'));
  assert.ok(m.fallbacks.assetErrors.length >= 1 && !m.fallbacks.assets.loading, JSON.stringify(m.fallbacks));
});

test('Robustez · cancelación: nada se genera y nada cambia', { timeout: 240000 }, async () => {
  const r = await Capture.capture(path.join(fx, 'f1-rect.json'), path.join(tmp, 'cancel'), { cancel: true });
  assert.deepEqual(r, { cancelled: 'CANCELLED', projectUnchanged: true, storageUnchanged: true, externalRequests: 0, pageErrors: [] });
});

test('UX · sin 3D explica y ofrece abrirla; escena vacía explica la causa y la salida; Escape cancela; móvil sin desbordes; OP-02 vuelve a reposo', { timeout: 240000 }, async () => {
  const { chromium } = require('playwright'), root = path.resolve(__dirname, '..');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream' };
  const server = http.createServer((req, res) => { try { const p = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://l').pathname.replace(/^\/$/, '/index.html'))); if (!p.startsWith(root + path.sep)) throw 0; res.setHeader('Content-Type', types[path.extname(p)] || 'application/octet-stream'); res.end(fs.readFileSync(p)); } catch { res.writeHead(404); res.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.FloorPlanApp && window.RubikSceneExport && window.View3D);
    await page.evaluate(() => document.querySelector('#welcomeDialog')?.close?.());
    // 1 · Desde Entregar en 2D, la acción principal abre la escena y devuelve el visor al reposo del área.
    await page.locator('#workArea-deliver').press('Enter');
    // UX-312 F3 (V2.6 aprobada): la escena vive en «Herramientas de trabajo (no son para el cliente)» del índice de Entregar.
    await page.locator('#professionalWorkspace [data-group="tools"] #sceneExportOpen').press('Enter');
    assert.equal(await page.locator('#sceneExportDialog').getAttribute('data-state'), 'no3d');
    assert.match(await page.locator('#seStatus').textContent(), /vista 3D abierta/);
    assert.equal(await page.locator('#sePrimary').textContent(), 'Abrir la vista 3D');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'sePrimary', 'focus on the main action');
    const overflow = await page.evaluate(() => { const d = document.querySelector('#sceneExportDialog').getBoundingClientRect(); return d.left < 0 || d.right > innerWidth + 1; });
    assert.equal(overflow, false, 'no horizontal overflow at 390 px');
    await page.locator('#sePrimary').click();
    await page.waitForFunction(() => window.FloorPlanApp.viewMode === '3d' && document.querySelector('#sceneExportDialog').dataset.state === 'idle');
    assert.equal(await page.evaluate(() => View3D.suspended), true, 'Entregar keeps the background viewer suspended after entering 3D');
    // 2 · Proyecto vacío (sin geometría): error con causa y salida, sin generar nada
    await page.evaluate(() => document.querySelector('#sceneExportDialog').close());
    await page.locator('#workArea-design').click();
    const blank = require('../js/room-layout.js').blank('Vacío (prueba OP-10)'), file = path.join(tmp, 'blank.json'); fs.writeFileSync(file, JSON.stringify(blank));
    await page.locator('#fileIn').setInputFiles(file); await page.waitForFunction(id => window.FloorPlanApp.project?.id === id, blank.id);
    await page.evaluate(() => setView('3d')); await page.waitForFunction(() => window.FloorPlanApp.viewMode === '3d');
    assert.equal(await page.evaluate(async () => { try { await window.View3D.captureScene({ stableFrames: 3 }); return 'captured'; } catch (e) { return e.code; } }), 'EMPTY');
    await page.evaluate(() => window.RubikSceneExport.open()); await page.locator('#sePrimary').click(); await page.waitForFunction(() => window.RubikSceneExport.state === 'error');
    assert.match(await page.locator('#seStatus').textContent(), /No hay nada visible/); assert.match(await page.locator('.se-note').textContent(), /capas/);
    assert.equal(await page.locator('#sePrimary').textContent(), 'Reintentar');
    await page.evaluate(() => document.querySelector('#sceneExportDialog').close());
    await page.locator('#fileIn').setInputFiles(path.join(fx, 'f3-openings.json')); // de vuelta a una vivienda con geometría
    await page.waitForFunction(() => window.FloorPlanApp.project?.id === 'prj_op10-f3-openings');
    await page.evaluate(() => setView('3d')); await page.waitForFunction(() => window.FloorPlanApp.viewMode === '3d');
    await page.evaluate(() => window.RubikSceneExport.open());
    // 3 · Escape durante la preparación cancela (no cierra a ciegas)
    await page.evaluate(() => { window.__p = window.RubikSceneExport.prepare(); });
    await page.keyboard.press('Escape'); await page.evaluate(() => window.__p);
    assert.equal(await page.evaluate(() => window.RubikSceneExport.state), 'cancelled', 'Escape while preparing cancels');
    assert.match(await page.locator('#seStatus').textContent(), /cancelada\. No se ha generado nada/);
    assert.equal(await page.locator('#sceneExportDialog').evaluate(d => d.open), true, 'the dialog stays open to retry');
    // 4 · OP-02: tras preparar, el visor vuelve a reposo (sin bucle de render persistente)
    const frames = async () => page.evaluate(async () => { const a = window.View3D.renderedFrames; await new Promise(r => setTimeout(r, 1500)); return window.View3D.renderedFrames - a; });
    assert.ok(await frames() <= 2, 'render on demand: idle after capture');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});

test('Residuales · ZIP con los dos caminos y script idéntico; diálogo en ZH/EN; el asistente no tapa ni roba las acciones', { timeout: 300000 }, async () => {
  const out = path.join(tmp, 'residual-ui'), r = await Capture.capture(path.join(fx, 'f3-openings.json'), out, { via: 'ui' });
  assert.deepEqual(r.invariants, { projectUnchanged: true, storageUnchanged: true, externalRequests: 0, pageErrors: 0, blockedAssetRequests: 0 });
  const shipped = fs.readFileSync(path.join(out, 'rubik_blender_prepare.py')), repo = fs.readFileSync(path.resolve(__dirname, '../scripts/interop/blender-scene-import.py'));
  assert.equal(Buffer.compare(shipped, repo), 0, 'the ZIP carries the exact preparation script');
  const m = J(path.join(out, 'manifest.json')), leeme = fs.readFileSync(path.join(out, 'LEEME.txt'), 'utf8');
  assert.equal(m.files['rubik_blender_prepare.py'].sha256, require('node:crypto').createHash('sha256').update(repo).digest('hex'));
  assert.match(leeme, /NO producen el mismo render/); assert.match(leeme, /A · Importación directa/); assert.match(leeme, /B · Preparación completa/);

  const { chromium } = require('playwright'), root = path.resolve(__dirname, '..');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.py': 'text/plain', '.hdr': 'application/octet-stream' };
  const server = http.createServer((req, res) => { try { const p = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://l').pathname.replace(/^\/$/, '/index.html'))); if (!p.startsWith(root + path.sep)) throw 0; res.setHeader('Content-Type', types[path.extname(p)] || 'application/octet-stream'); res.end(fs.readFileSync(p)); } catch { res.writeHead(404); res.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
      const page = await (await browser.newContext({ viewport, isMobile: viewport.width < 1000, hasTouch: viewport.width < 1000 })).newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.waitForFunction(() => window.FloorPlanApp && window.RubikSceneExport && window.View3D);
      await page.evaluate(() => document.querySelector('#welcomeDialog')?.close?.());
      await page.locator('#fileIn').setInputFiles(path.join(fx, 'f3-openings.json'));
      await page.waitForFunction(() => window.FloorPlanApp.project?.id === 'prj_op10-f3-openings');
      await page.evaluate(() => setView('3d')); await page.waitForFunction(() => window.FloorPlanApp.viewMode === '3d');
      await page.locator('#workArea-deliver').click();
      await abrirFicha(page, 'T1');
      const panel = page.locator('#professionalWorkspace .mesa .panel.perla-panel-open');
      const prepare = panel.getByRole('button', { name: 'Preparar escena…', exact: true });
      await prepare.click();
      await page.locator('#sePrimary').click();
      await page.waitForFunction(() => window.RubikSceneExport.state === 'ready');
      assert.match(await page.locator('#sePaths').innerText(), /no dan el mismo render/);
      const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#sePrimary').click()]);
      assert.match(download.suggestedFilename(), /\.zip$/);
      assert.match(await page.locator('#seStatus').innerText(), /Descarga iniciada/);
      const exportDialog = page.locator('#sceneExportDialog');
      const close = exportDialog.getByRole('button', { name: 'Cerrar', exact: true });
      assert.ok(await close.isVisible(), 'the downloaded state offers a visible way back');
      assert.ok(await exportDialog.getByRole('button', { name: 'Preparar de nuevo', exact: true }).isVisible());
      // El asistente (convención de assistant-ui: botón dentro del modal abierto) no tapa ninguna acción del diálogo.
      for (const id of ['#sePrimary', '#seSecondary']) {
        const free = await page.locator(id).evaluate(b => { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), pts = [[.5, .5], [.1, .5], [.9, .5]];
          return pts.every(([fx, fy]) => { const e = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy); return e === b || b.contains(e); }); });
        assert.equal(free, true, `${id} not covered at ${viewport.width}x${viewport.height}`);
      }
      const access = await page.evaluate(() => { const d = document.querySelector('#sceneExportDialog'), host = d.lastElementChild; return host && host.shadowRoot === null && !host.closest('.scene-export') ? { tag: host.tagName, inside: d.contains(host) } : null; });
      assert.ok(access && access.inside, 'assistant entry is the dialog-level convention, outside our content');
      if (viewport.width < 1000) await close.tap();
      else await close.click();
      await exportDialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(narrow => {
        const origin = narrow
          ? '#professionalWorkspace [data-entrega-code="T1"] .perla-card-selector'
          : '#professionalWorkspace .perla-panel-open [data-perla-mirror="sceneExportOpen"]';
        return document.activeElement === document.querySelector(origin);
      }, viewport.width < 1000);
      await abrirFicha(page, 'T1');
      assert.ok(await panel.getByRole('button', { name: 'Revisar render…', exact: true }).isVisible());
      // Escape cierra NUESTRO diálogo (no lo captura el asistente) y el foco no queda atrapado.
      await prepare.click();
      await page.locator('#sePrimary').focus(); await page.keyboard.press('Escape');
      assert.equal(await page.locator('#sceneExportDialog').evaluate(d => d.open), false);
      // ZH y EN: todos los textos visibles del diálogo en el idioma, sin restos en español.
      for (const [lang, re, notEs] of [['zh', /Blender 场景[\s\S]*在此浏览器中准备/, true], ['en', /Scene for Blender[\s\S]*Prepared in this browser/, true]]) {
        await page.evaluate(l => { LANG = l; window.RubikSceneExport.open(); }, lang);
        const txt = await page.locator('#sceneExportDialog .scene-export').innerText();
        assert.match(txt, re, lang); if (notEs) assert.doesNotMatch(txt, /Escena para Blender|Descarga la vivienda|Dos formas/, lang + ' without Spanish leftovers');
        await page.evaluate(() => document.querySelector('#sceneExportDialog').close());
      }
      // M03: exercise the real review entry point and verify that changing project invalidates an accepted delivery.
      await page.evaluate(() => { LANG = 'es'; });
      await (await accion(page,'#blenderReviewOpen')).click();
      const dlg = page.locator('#blenderReviewDialog'), primary = dlg.locator('#brPrimary');
      assert.match(await primary.innerText(), /manifiesto original/);
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'brPrimary');
      const before = await page.evaluate(() => JSON.stringify(FloorPlanApp.project));
      const scene = await page.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = 32; c.height = 24;
        c.getContext('2d').fillRect(0, 0, 32, 24);
        const b = new TextEncoder().encode(RubikSceneDelivery.canonical(FloorPlanApp.project));
        const sha = await crypto.subtle.digest('SHA-256', b);
        return { png: c.toDataURL().split(',')[1], projectId: FloorPlanApp.project.id,
          observedProjectSha256: Array.from(new Uint8Array(sha), n => n.toString(16).padStart(2, '0')).join('') };
      });
      const sha = b => require('node:crypto').createHash('sha256').update(b).digest('hex');
      const json = (name, value) => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) });
      const png = Buffer.from(scene.png, 'base64'), glbSha256 = 'a'.repeat(64);
      const source = { projectId: scene.projectId, observedProjectSha256: scene.observedProjectSha256 };
      const manifest = { format: 'rubik-sota.scene-delivery', captureId: 'original-qa', source, files: { 'scene.glb': { sha256: glbSha256 } } };
      const original = json('manifest.json', manifest);
      const input = { ...source, glbSha256, manifestSha256: sha(original.buffer), preparedBlendSha256: 'b'.repeat(64) };
      const report = json('render-report.json', { format: 'rubik-sota.blender-render', status: 'complete',
        requestedViews: ['viewer'], input, views: [{ view: 'viewer', png: { bytes: png.length, sha256: sha(png) } }] });
      const resultFiles = [original, report, json('verificacion-reapertura.json', { status: 'PASS', input }),
        { name: 'viewer.png', mimeType: 'image/png', buffer: png }];
      const originalInput = dlg.locator('#brOriginal'), resultsInput = dlg.locator('#brFiles');
      await originalInput.setInputFiles(json('manifest.json', { ...manifest, captureId: 'different-qa' }));
      await dlg.getByRole('button', { name: 'Elegir carpeta de resultados…' }).waitFor();
      await resultsInput.setInputFiles(resultFiles);
      await dlg.locator('[data-code="OTHER_CAPTURE"]').waitFor();
      assert.equal(await dlg.locator('#brGallery img').count(), 0, 'unverified images are not shown');
      await originalInput.setInputFiles(original);
      await dlg.getByRole('button', { name: 'Elegir carpeta de resultados…' }).waitFor();
      await resultsInput.setInputFiles(resultFiles);
      await dlg.getByRole('button', { name: 'Preparar entrega' }).click();
      await dlg.getByRole('button', { name: 'Descargar entrega (ZIP)' }).waitFor();
      assert.equal(await page.evaluate(() => JSON.stringify(FloorPlanApp.project)), before);
      const delivery = await page.evaluate(() => RubikBlenderReview.delivery.manifest);
      assert.equal(delivery.views[0].original.sha256, sha(png));
      await page.keyboard.press('Escape');
      assert.equal(await dlg.evaluate(d => d.open), false);
      await page.locator('#workArea-design').click();
      await page.locator('#fileIn').setInputFiles(path.join(fx, 'f1-rect.json'));
      await page.waitForFunction(id => FloorPlanApp.project.id !== id, scene.projectId);
      await page.locator('#workArea-deliver').click();
      await (await accion(page,'#blenderReviewOpen')).click();
      await dlg.getByRole('button', { name: 'Elegir manifiesto original…' }).waitFor();
      assert.match(await dlg.getByRole('status').innerText(), /proyecto ha cambiado/);
      assert.equal(await page.evaluate(() => Boolean(RubikBlenderReview.delivery)), false);
      assert.deepEqual(errors, []);
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
});
