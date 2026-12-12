// SCULPT «Material board → Render» en la app real (Chromium). Salón del proyecto de ejemplo, roble (mat_wood) frente a nogal
// (mat_walnut) con la acción real del panel de la estancia; misma cámara, luz, escala y revisión. Cada variante se captura con
// OP-10 (View3D.captureScene, textures:true), se escribe en GLB con UV y PNG incrustado, se REABRE con GLTFLoader y se renderiza
// con la cámara y la luz declaradas. Después se deshace: el proyecto conserva su huella. Capturas: QA_SHOTS=<carpeta>.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { createServer } = require('node:http'), { chromium } = require('playwright');
const { execFile } = require('node:child_process'), { promisify } = require('node:util'), run = promisify(execFile);
const ROOT = path.resolve(__dirname, '..'), SHOTS = process.env.QA_SHOTS || null, cache = new Map();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
let server, browser, url;
before(async () => {
  server = createServer((req, res) => {
    try { const p = new URL(req.url, 'http://local').pathname, file = path.resolve(ROOT, '.' + (p === '/' ? '/index.html' : decodeURIComponent(p)));
      if (!file.startsWith(ROOT + path.sep)) throw Error('path'); const body = fs.readFileSync(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
});
after(async () => { await browser?.close(); await new Promise(r => server?.close(r)); });
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const close = (a, b, tol, where) => { if (typeof a === 'number') return assert.ok(Math.abs(a - b) <= tol, `${where}: ${a} ≠ ${b}`); if (Array.isArray(a)) return a.forEach((x, i) => close(x, b[i], tol, `${where}[${i}]`));
  if (a && typeof a === 'object') { assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), where); for (const k of Object.keys(a)) close(a[k], b[k], tol, `${where}.${k}`); return; } assert.deepEqual(a, b, where); };

// En la página: captura OP-10 con mapas, GLB, y la versión por defecto (sin opción) para comprobar que no cambia.
async function captureVariant(page) {
  return page.evaluate(async () => {
    const C = window.RubikSceneCapture, { doc } = await View3D.captureScene({ textures: true, stableFrames: 20 });
    const images = new Map();
    for (const t of doc.texturesTransport.textures) {
      const src = t.source.image, cv = document.createElement('canvas'); cv.width = t.width; cv.height = t.height;
      cv.getContext('2d').drawImage(src, 0, 0); // CanvasTexture del visor: la misma imagen que ve la persona
      images.set(t.id, new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer()));
    }
    const glb = C.toGLB(doc, { textures: true, images }), plain = C.toGLB((await View3D.captureScene({ stableFrames: 5 })).doc);
    const living = doc.meshes.find(m => m.entity.id === 'rom_living' && m.material.map), d = C.describeTextures(glb), dp = C.describeTextures(plain);
    const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    window.__variants = (window.__variants || []).concat([{ glb, view: doc.view }]);
    return { glb: b64(glb), view: doc.view, stats: doc.stats, living: { name: living.name, map: living.material.map, vertices: living.vertices, uvs: living.uvs },
      texture: doc.texturesTransport.textures.find(t => t.id === living.material.map.texture),
      described: { transport: d.transport, living: d.meshes.find(m => m.name === living.name), image: b64(d.images[d.meshes.find(m => m.name === living.name).map.image].bytes) },
      plain: { transport: dp.transport, uv: dp.meshes.some(m => m.uv), images: dp.images.length }, plainLiving: dp.meshes.find(m => m.name === living.name)?.color ?? null };
  });
}
// En la página: reabre el GLB i con GLTFLoader y lo renderiza con la cámara y la luz declaradas en la captura.
async function reopenAndRender(page, i) {
  return page.evaluate(async i => {
    const THREE = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { glb, view } = window.__variants[i], gltf = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
    let floor = null; gltf.scene.traverse(o => { if (o.isMesh && /rom_living/.test(o.name) && o.material.map) floor = o; });
    const W = 800, H = Math.round(800 / view.camera.aspect), canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = view.light.exposure;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(view.light.background || '#ffffff'); scene.add(gltf.scene);
    const L = view.light; scene.add(new THREE.HemisphereLight(L.hemi.sky, L.hemi.ground, L.hemi.intensity));
    const sun = new THREE.DirectionalLight(L.sun.color, L.sun.intensity); sun.position.fromArray(L.sun.direction).multiplyScalar(30); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(view.camera.fovDeg, view.camera.aspect, 0.05, 500); cam.position.fromArray(view.camera.position); cam.quaternion.fromArray(view.camera.quaternion); cam.updateMatrixWorld(true);
    const read = () => { r.render(scene, cam); const g = r.getContext(), px = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
    const shot = read(), dataURL = canvas.toDataURL('image/png');
    // Máscara del suelo del salón: blanco solo en esa malla, negro el resto (misma cámara).
    const saved = new Map(); gltf.scene.traverse(o => { if (o.isMesh) { saved.set(o, o.material); o.material = new THREE.MeshBasicMaterial({ color: o === floor ? 0xffffff : 0x000000 }); } });
    const bg = scene.background; scene.background = new THREE.Color(0); r.toneMapping = THREE.NoToneMapping; const mask = read();
    for (const [o, m] of saved) o.material = m; scene.background = bg; r.toneMapping = THREE.ACESFilmicToneMapping;
    const stats = px => { let n = 0, s = 0, s2 = 0, rgb = [0, 0, 0]; for (let p = 0; p < W * H; p++) if (mask[p * 4] > 128) { const y = 0.2126 * px[p * 4] + 0.7152 * px[p * 4 + 1] + 0.0722 * px[p * 4 + 2]; n++; s += y; s2 += y * y; rgb[0] += px[p * 4]; rgb[1] += px[p * 4 + 1]; rgb[2] += px[p * 4 + 2]; }
      return { pixels: n, lum: n ? s / n : 0, std: n ? Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) : 0, rgb: rgb.map(v => n ? Math.round(v / n) : 0) }; };
    const mapSize = [floor.material.map.image.width, floor.material.map.image.height], withMap = stats(shot); floor.material.map = null; floor.material.needsUpdate = true; const withoutMap = stats(read());
    r.dispose(); r.forceContextLoss();
    return { found: !!floor, uv: floor.geometry.attributes.uv?.count || 0, position: floor.geometry.attributes.position.count, mapSize, withMap, withoutMap, dataURL, extras: floor.material.userData };
  }, i);
}
const state = page => page.evaluate(() => ({ project: JSON.stringify(FloorPlanApp.project), undo: undoStack.length,
  storage: JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k => k !== 'rubik-sota-guide-v1').sort().map(k => [k, localStorage.getItem(k)]))) }));

test('Material board → Render · salón: roble frente a nogal, UV y mapas hasta el render reabierto, sin tocar el proyecto', { timeout: 300000 }, async t => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }); t.after(() => context.close());
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', async route => { const target = route.request().url(); let p = cache.get(target);
    if (!p) { p = require('./helpers/three-module.cjs')(target, () => run('curl', ['--fail', '--silent', '--show-error', '--max-time', '20', target], { encoding: 'buffer', maxBuffer: 8 << 20 }).then(r => r.stdout)); cache.set(target, p); }
    await route.fulfill({ status: 200, contentType: 'text/javascript', body: await p }); });
  const external = []; page.on('request', r => { const u = new URL(r.url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname) && u.protocol.startsWith('http') && !u.href.startsWith('https://cdn.jsdelivr.net/npm/three@0.160.0/')) external.push(u.href); });
  await page.goto(url); await require('./editor-fixture.cjs')(page); await page.waitForFunction(() => window.View3D && window.RubikSceneCapture);
  await page.locator('#panel tr[data-room="rom_living"]').click();
  await page.locator('[data-view="3d"]').click(); await page.waitForFunction(() => document.querySelector('#stage').classList.contains('is3d') && !document.body.classList.contains('busy'));
  const initial = await state(page), revision = sha(initial.project);
  assert.equal(await page.evaluate(() => FloorPlanApp.project.rooms.find(r => r.id === 'rom_living').floorMaterialId), 'mat_tile800', 'el salón del ejemplo parte de baldosa');

  const variants = {};
  for (const mat of ['mat_wood', 'mat_walnut']) {
    await page.locator(`#panel [data-mat="${mat}"]`).click(); // la acción real del panel de la estancia
    assert.equal(await page.evaluate(() => FloorPlanApp.project.rooms.find(r => r.id === 'rom_living').floorMaterialId), mat);
    variants[mat] = await captureVariant(page);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.locator('#stage canvas').first().screenshot({ path: path.join(SHOTS, `visor-${mat === 'mat_wood' ? 'roble' : 'nogal'}.png`) }); }
    await page.keyboard.press('Control+z'); // vuelve a la revisión de partida antes de la siguiente variante
    await page.waitForFunction(p => JSON.stringify(FloorPlanApp.project) === p, initial.project, { timeout: 10000 });
  }
  const A = variants.mat_wood, B = variants.mat_walnut;
  // Misma cámara, luz, escala, geometría y UV; misma revisión de partida. Solo cambia la imagen del mapa.
  close(A.view.camera, B.view.camera, 1e-6, 'cámara'); close(A.view.light, B.view.light, 1e-9, 'luz'); assert.deepEqual(A.stats, B.stats);
  assert.equal(A.living.name, B.living.name); close(A.living.vertices, B.living.vertices, 0, 'geometría del salón'); close(A.living.uvs, B.living.uvs, 0, 'UV del salón');
  close(A.living.map.tileMetres, [1.8, 0.36], 1e-3, 'tablón roble 1,8 × 0,36 m'); close(B.living.map.tileMetres, [1.8, 0.36], 1e-3, 'tablón nogal 1,8 × 0,36 m');
  for (const v of [A, B]) { assert.equal(v.texture.colorSpace, 'srgb'); assert.equal(v.texture.width, 1024); assert.equal(v.texture.height, 205); assert.deepEqual(v.texture.wrap, ['repeat', 'repeat']); }
  assert.notEqual(sha(Buffer.from(A.described.image, 'base64')), sha(Buffer.from(B.described.image, 'base64')), 'la variante se distingue por su mapa');
  for (const v of [A, B]) { assert.equal(v.described.transport.version, '1.1.0-lab'); assert.equal(v.described.living.uv, true); close(v.described.living.map.tileMetres, [1.8, 0.36], 1e-3, 'manifiesto'); }
  // Por defecto (sin la opción) la exportación de OP-10 sigue como en 1.0.0: sin UV ni imágenes.
  for (const v of [A, B]) assert.deepEqual(v.plain, { transport: null, uv: false, images: 0 });
  // Y por eso hacía falta este corte: en 1.0.0 el suelo con mapa se exporta solo con el color base del material, que es el
  // mismo en roble y en nogal (el tono está en la imagen). Al reabrir, las dos variantes eran indistinguibles.
  assert.ok(A.plainLiving && A.plainLiving === B.plainLiving, `1.0.0: mismo color en roble y nogal (${A.plainLiving} / ${B.plainLiving})`);

  // Reabrir cada GLB y renderizar con la cámara y la luz declaradas.
  const RA = await reopenAndRender(page, 0), RB = await reopenAndRender(page, 1);
  for (const [name, R] of [['roble', RA], ['nogal', RB]]) {
    assert.ok(R.found, `${name}: el suelo del salón reabierto tiene mapa`); assert.deepEqual(R.mapSize, [1024, 205], `${name}: la imagen del tablón llega entera`); assert.equal(R.uv, R.position, `${name}: una UV por vértice`);
    assert.deepEqual(R.extras.rubik_map_tile_m.map(v => Math.round(v * 100) / 100), [1.8, 0.36]);
    assert.ok(R.withMap.pixels > 2000, `${name}: el salón se ve en el encuadre (${R.withMap.pixels} px)`);
    assert.ok(R.withMap.std > R.withoutMap.std * 1.5 + 1, `${name}: el mapa llega al render (desviación ${R.withMap.std.toFixed(1)} con mapa, ${R.withoutMap.std.toFixed(1)} sin él)`);
  }
  assert.equal(RA.withMap.pixels, RB.withMap.pixels, 'mismo encuadre del salón');
  assert.ok(RA.withMap.lum > RB.withMap.lum + 15, `el roble es más claro que el nogal en el render (${RA.withMap.lum.toFixed(1)} frente a ${RB.withMap.lum.toFixed(1)})`);

  // El proyecto conserva su huella: mismo JSON, misma pila de deshacer y mismo almacenamiento que al empezar.
  const end = await state(page); assert.equal(sha(end.project), revision, 'huella del proyecto'); assert.equal(end.undo, initial.undo); const s0 = JSON.parse(initial.storage), s1 = JSON.parse(end.storage), lib = 'rubik-sota-project-library-v1';
  // La primera edición guarda el ejemplo en la biblioteca local (comportamiento previo del producto); tras deshacer, la copia
  // guardada es la revisión de partida. Ninguna otra clave cambia.
  assert.deepEqual(Object.keys(s1).filter(k => k !== lib), Object.keys(s0).filter(k => k !== lib)); for (const k of Object.keys(s0)) if (k !== lib) assert.equal(s1[k], s0[k], k);
  if (s1[lib]) { const L = JSON.parse(s1[lib]), entry = L.entries.find(e => e.id === L.activeId); assert.equal(sha(JSON.stringify(entry.project)), revision, 'la copia guardada conserva la huella'); }
  assert.deepEqual(errors, []); assert.deepEqual(external, []);

  const report = { revision, color100: A.plainLiving, camera: A.view.camera, light: A.view.light, living: A.living.name, tileMetres: A.living.map.tileMetres,
    roble: { glbSha256: sha(Buffer.from(A.glb, 'base64')), glbBytes: Buffer.from(A.glb, 'base64').length, mapSha256: sha(Buffer.from(A.described.image, 'base64')), render: { ...RA.withMap }, renderSinMapa: RA.withoutMap },
    nogal: { glbSha256: sha(Buffer.from(B.glb, 'base64')), glbBytes: Buffer.from(B.glb, 'base64').length, mapSha256: sha(Buffer.from(B.described.image, 'base64')), render: { ...RB.withMap }, renderSinMapa: RB.withoutMap } };
  t.diagnostic(JSON.stringify({ revision, tile: report.tileMetres, roble: report.roble.render, nogal: report.nogal.render }));
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    fs.writeFileSync(path.join(SHOTS, 'informe.json'), JSON.stringify(report, null, 2));
    fs.writeFileSync(path.join(SHOTS, 'salon-roble.glb'), Buffer.from(A.glb, 'base64')); fs.writeFileSync(path.join(SHOTS, 'salon-nogal.glb'), Buffer.from(B.glb, 'base64'));
    fs.writeFileSync(path.join(SHOTS, 'render-reabierto-roble.png'), Buffer.from(RA.dataURL.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(SHOTS, 'render-reabierto-nogal.png'), Buffer.from(RB.dataURL.split(',')[1], 'base64'));
    await page.screenshot({ path: path.join(SHOTS, 'visor-revision-de-partida.png') });
  }
});
