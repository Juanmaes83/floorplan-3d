'use strict';
// Banco de pruebas SINTÉTICO para la calidad de «Desde el paisaje» (sin datos de ningún lugar real).
// Mismo recorrido que tests/paisaje-urbano.browser.test.cjs (emplazamiento y .osm sintéticos, colocación, P12 con entorno),
// con una ortofoto sintética pintada con césped, grava y pavimento. Guarda los ZIP con y sin entorno urbano.
// Uso (desde la raíz del repositorio): node docs/qa/pelicula-efectos/desde-el-paisaje/05-calidad-suelo/banco/banco-sintetico.cjs <carpeta-salida>
const fs = require('node:fs/promises'), path = require('node:path'), {createServer} = require('node:http'), {chromium} = require('playwright');
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, '../../../../../..')), OUT = path.resolve(process.argv[2] || 'synth-out');
const F = require(path.join(ROOT, 'tests/fixtures/urban-context.cjs'));
const TYPES = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.jpg': 'image/jpeg'};
(async () => {
  await fs.mkdir(OUT, {recursive: true});
  const server = createServer(async (req, res) => {
    try {
      const p = decodeURIComponent(new URL(req.url, 'http://l').pathname); if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
      const f = path.resolve(ROOT, '.' + (p === '/' ? '/index.html' : p)); if (!f.startsWith(ROOT + path.sep)) throw Error('path');
      res.setHeader('Content-Type', TYPES[path.extname(f)] || 'text/html'); res.end(await fs.readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const page = await (await browser.newContext({viewport: {width: 1440, height: 900}})).newPage(); page.setDefaultTimeout(30000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(url) || u.startsWith('blob:') || u.startsWith('data:')) ? r.continue() : r.abort(); });
  await page.goto(url); await page.waitForFunction(() => window.FloorPlanApp?.project && window.FloorPlanUrbanContextUI && window.FloorPlanTerritoryUI && window.RubikSceneExport && window.View3D);
  await page.evaluate(() => document.querySelector('#welcomeDialog')?.close?.());
  // Ortofoto sintética: césped con ruido, una franja de pavimento y parches de grava. Semilla fija (reproducible).
  await page.evaluate(() => {
    window.__paint = (c) => {
      const x = c.getContext('2d'), W = c.width, H = c.height; let s = 1729; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.fillStyle = '#5f7d48'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 6; i++) { const g = 70 + rnd() * 50; x.fillStyle = `rgb(${g * .8 | 0},${g * 1.15 | 0},${g * .6 | 0})`; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2); }
      x.fillStyle = '#b9b2a3'; x.fillRect(0, H * .3, W, H * .05);
      for (let i = 0; i < 6; i++) { x.fillStyle = '#a89f8e'; x.beginPath(); x.ellipse(rnd() * W, rnd() * H, W * (.03 + rnd() * .05), H * (.03 + rnd() * .05), rnd() * 3, 0, 7); x.fill(); }
    };
  });
  await page.evaluate(() => {
    const reg = FloorPlanTerritoryUI.registry, Geo = FloorPlanGeoProvider, T = FloorPlanTerrainCore;
    const caps = o => Object.freeze({search: false, parcel: false, geometry: false, coordinates: false, sourceMetadata: false, orthophoto: !!o.orthophoto, elevation: false, terrain: !!o.terrain});
    const prov = (id, label) => ({providerId: id, type: 'derived', sourceName: label, sourceId: 'synthetic', retrievedAt: '2026-12-08T10:00:00Z', attribution: label + ' fixture credit', license: {status: 'verified', name: 'Synthetic permission'}});
    for (const id of ['fixture-orthophoto', 'fixture-terrain']) reg.unregister(id);
    reg.register({id: 'fixture-orthophoto', contractVersion: Geo.CONTRACT_VERSION, getCapabilities: () => caps({orthophoto: true}), getProviderMetadata: () => ({providerId: 'fixture-orthophoto', label: 'Fixture orthophoto', kind: 'other', network: 'none', license: {status: 'verified', name: 'Synthetic permission'}}),
      async getOrthophoto(q) { const c = document.createElement('canvas'); c.width = q.widthPx; c.height = q.heightPx; window.__paint(c); const imageBlob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
        return {status: 'available', providerId: 'fixture-orthophoto', orthophoto: {sourceCrs: q.sourceCrs, extent: {...q.extent}, widthPx: q.widthPx, heightPx: q.heightPx, requestedResolutionM: q.targetResolutionM, resolutionXMPerPx: q.resolutionXMPerPx, resolutionYMPerPx: q.resolutionYMPerPx, mediaType: 'image/jpeg', sourcePolicy: 'latest-available', imageBlob}, provenance: prov('fixture-orthophoto', 'Synthetic orthophoto')}; }});
    reg.register({id: 'fixture-terrain', contractVersion: Geo.CONTRACT_VERSION, getCapabilities: () => caps({terrain: true}), getProviderMetadata: () => ({providerId: 'fixture-terrain', label: 'Fixture terrain', kind: 'other', network: 'none', license: {status: 'verified', name: 'Synthetic permission'}}),
      async getTerrain(q) { const e = q.extent, f = v => Math.floor(v / 5) * 5, g = v => Math.ceil(v / 5) * 5, c = {minX: f(e.minX), minY: f(e.minY), maxX: g(e.maxX), maxY: g(e.maxY)}, cols = (c.maxX - c.minX) / 5, rows = (c.maxY - c.minY) / 5;
        const terrain = {sourceCrs: q.sourceCrs, requestedExtent: {...e}, coverageExtent: c, sampleDomain: {minX: c.minX + 2.5, minY: c.minY + 2.5, maxX: c.maxX - 2.5, maxY: c.maxY - 2.5}, cols, rows, cellSizeX: 5, cellSizeY: 5, noData: null, values: Array.from({length: cols * rows}, (_, i) => 98 + (i % cols) / cols), verticalReference: 'orthometric', sampleModel: 'cell-center'};
        T.normalizeGrid(terrain, q); return {status: 'available', providerId: 'fixture-terrain', terrain, provenance: prov('fixture-terrain', 'Synthetic terrain')}; }});
  });
  const fx = F.site();
  await page.evaluate(async ({site, grid}) => { FloorPlanApp.setSite(site); const s = FloorPlanApp.project.site, session = FloorPlanTerritorySession, c = document.createElement('canvas'); c.width = 240; c.height = 160; window.__paint(c);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); session.sync(FloorPlanApp.entryId, s); session.set('terrain', s.terrain, {grid}); session.set('orthophoto', s.orthophoto, {blob}); }, {site: fx.site, grid: fx.grid});
  // Colocación (toque en el centro de la vista previa) y cota cero 100 m, como en la prueba.
  const openT = async () => { await page.evaluate(() => { const b = document.getElementById('territoryOpen'); b.closest('details') && (b.closest('details').open = true); b.click(); }); await page.waitForSelector('#territoryDialog[open]'); };
  await openT(); await page.evaluate(() => FloorPlanTerritoryPlacementUI.render());
  const pt = await page.evaluate(() => { const svg = document.querySelector('#territoryPlacementPreview svg'); svg.scrollIntoView({block: 'center'}); const q = svg.createSVGPoint(); q.x = 0; q.y = 0; const s = q.matrixTransform(svg.getScreenCTM()); return {x: s.x, y: s.y}; });
  await page.mouse.click(pt.x, pt.y); await page.fill('#territoryPlacementElevation', '100'); await page.evaluate(() => document.getElementById('territoryPlacementSave').click());
  await page.waitForFunction(() => FloorPlanApp.project.site?.buildingPlacement?.vertical?.modelZeroElevationM === 100);
  await page.setInputFiles('#territoryUrbanFile', {name: 'entorno.osm', mimeType: 'application/xml', buffer: Buffer.from(F.osm())});
  await page.waitForFunction(() => document.getElementById('territoryUrbanStatus').dataset.state === 'ready');
  await page.evaluate(() => document.getElementById('territoryDialog').close());
  async function zip(withUrban, name) {
    await page.evaluate(() => window.RubikPeliculaEfectos.openDeliver('desde-el-paisaje')); await page.waitForSelector('#peliculaConfirm');
    const tog = page.locator('#peliculaUrbanToggle'); if (await tog.isChecked() !== withUrban) await tog.click();
    await page.evaluate(() => document.getElementById('peliculaConfirm').click()); await page.waitForSelector('#peliculaGo');
    await page.evaluate(() => document.getElementById('peliculaGo').click()); await page.waitForSelector('#sceneExportDialog[open]');
    if (await page.evaluate(() => window.RubikSceneExport.state) === 'no3d') { await page.evaluate(() => document.getElementById('sePrimary').click()); await page.waitForFunction(() => window.RubikSceneExport.state === 'idle', null, {timeout: 120000}); }
    await page.evaluate(() => document.getElementById('sePrimary').click()); await page.waitForFunction(() => ['ready', 'error'].includes(window.RubikSceneExport.state), null, {timeout: 240000});
    if (await page.evaluate(() => window.RubikSceneExport.state) !== 'ready') throw Error('export ' + name);
    const b64 = await page.evaluate(async () => { const u = await window.RubikSceneExport.bytes(); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); });
    await fs.writeFile(path.join(OUT, name), Buffer.from(b64, 'base64'));
    await page.evaluate(() => document.getElementById('sceneExportDialog').close());
    return (await fs.stat(path.join(OUT, name))).size;
  }
  const B = await zip(true, 'sintetico-urbano.zip'), A = await zip(false, 'sintetico-actual.zip');
  console.log(JSON.stringify({urbano: B, actual: A, errors}));
  await browser.close(); server.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
