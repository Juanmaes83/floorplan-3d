'use strict';
/* C2.3 · Validación reproducible de Blueprint 3D y Despiece 3D sobre la base integrada (decisión A-05).
 * Matriz: encuadre móvil, paneles, capas, componente real/sintético, retorno, y PNG + MP4 de la misma revisión.
 * Complementa (no sustituye) tests/bpdp-candidate.browser.test.cjs y tests/bpdp-routes.browser.test.cjs: aquellas
 * acreditan la ruta de escritorio, la firma, la vigencia y los recursos; esta mide lo que A-05 deja abierto.
 *
 *   CHROME=/opt/pw-browsers/chromium node --test --test-concurrency=1 scripts/qa/bpdp-validacion/validar.cjs
 *   BPDP_VAL_OUT=dir        evidencias (por defecto docs/qa/bpdp-validacion/ensayo/<sha8>)
 *   BPDP_VAL_SOLO=encuadre  subconjunto por nombre de prueba (encuadre|sintetica|revision)
 *
 * Chromium con SwiftShader (CPU). GPU física, Firefox, WebKit, teléfonos físicos e impresión A3: NOT_RUN aquí.
 * Las funciones overlaps, frames, sha256, ffprobe, entregar, projectHash, mismoOrigen, origin y deliveryAction son
 * copia literal de tests/bpdp-candidate.browser.test.cjs (mismo criterio de solapes, misma ruta de Entregar). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const fs = require('node:fs'), fsp = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync, execSync } = require('node:child_process');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../../..');
const SHA = (() => { try { return execSync('git rev-parse HEAD', { cwd: root }).toString().trim(); } catch { return 'desconocido'; } })();
const OUT = process.env.BPDP_VAL_OUT || path.join(root, 'docs/qa/bpdp-validacion/ensayo', SHA.slice(0, 8)); fs.mkdirSync(OUT, { recursive: true });
const SOLO = process.env.BPDP_VAL_SOLO || '';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };
let server, browser, url;
const CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/;
// Matriz de resultados: una fila por comprobación.
const MATRIZ = [], PRUEBA = { actual: null, hechas: new Set() };
const fila = (dimension, modulo, entorno, comprobacion, esperado, real, ok, nota) => { MATRIZ.push({ dimension, modulo, entorno, comprobacion, esperado, real: String(real), estado: ok === 'info' ? 'INFO' : ok === null ? 'NOT_RUN' : ok ? 'PASS' : 'FAIL', prueba: PRUEBA.actual, ...(nota ? { nota } : {}) }); return ok; };

before(async () => {
  server = createServer(async (req, res) => { try {
    let p = new URL(req.url, 'http://local').pathname; if (p.endsWith('/')) p += 'index.html';
    const file = path.resolve(root, '.' + p); if (!file.startsWith(root + path.sep)) throw Error('path');
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream'); res.end(await fsp.readFile(file));
  } catch { res.statusCode = 404; res.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
});
after(async () => {
  // Una ejecución parcial (BPDP_VAL_SOLO) sustituye solo las filas de sus pruebas y conserva las demás del mismo SHA.
  // «ejecucion» describe SOLO las filas de esta ejecución (la que decide el código de salida); «totales», la matriz combinada.
  const cuenta = filas => filas.reduce((n, f) => (n[f.estado] = (n[f.estado] || 0) + 1, n), {});
  const ejecucion = { solo: SOLO || null, pruebas: [...PRUEBA.hechas], filas: MATRIZ.length, totales: cuenta(MATRIZ), fail: MATRIZ.filter(f => f.estado === 'FAIL').map(f => `${f.modulo} · ${f.entorno} · ${f.comprobacion}: ${f.real}`) };
  let prev = null; try { prev = JSON.parse(fs.readFileSync(path.join(OUT, 'matriz.json'), 'utf8')); } catch { }
  if (prev && prev.sha === SHA) MATRIZ.unshift(...prev.matriz.filter(f => f.prueba && !PRUEBA.hechas.has(f.prueba)));
  const resumen = { sha: SHA, fecha: new Date().toISOString(), etiqueta: 'ENSAYO sobre este SHA · no es la aceptación visual', navegador: `Chromium ${browser?.version?.() || ''}`, gpu: 'SwiftShader (CPU)',
    noEjecutado: ['GPU física', 'Firefox', 'WebKit / Safari', 'teléfonos y tabletas físicos', 'impresión A3 física'],
    ejecucion, totales: cuenta(MATRIZ), matriz: MATRIZ };
  fs.writeFileSync(path.join(OUT, 'matriz.json'), JSON.stringify(resumen, null, 1) + '\n');
  await browser?.close(); await new Promise(r => server?.close(r));
});

// ── Copia literal de tests/bpdp-candidate.browser.test.cjs ──
const overlaps = page => page.evaluate(() => {
  const vis = el => el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true, out = [];
  const host = document.querySelector('dialog.bpdp-host[open]') || document.getElementById('app') || document.body, modal = host.querySelector('.modal'), rootEl = modal || host;
  const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? 1 : 2 });
  for (let n; (n = w.nextNode());) { const el = n.parentElement; if (!el || !vis(el) || el.closest('option,select,script,style,[aria-hidden="true"]')) continue;
    let clip = { l: 0, t: 0, r: innerWidth, b: innerHeight }; for (let p = el; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(cs.overflowX + cs.overflowY)) { const q = p.getBoundingClientRect(); clip = { l: Math.max(clip.l, q.left), t: Math.max(clip.t, q.top), r: Math.min(clip.r, q.right), b: Math.min(clip.b, q.bottom) }; } }
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r0 of range.getClientRects()) { const l = Math.max(r0.left, clip.l), t = Math.max(r0.top, clip.t), wd = Math.min(r0.right, clip.r) - l, ht = Math.min(r0.bottom, clip.b) - t; if (wd > 1 && ht > 1) out.push({ text: n.nodeValue.trim().slice(0, 30), x: l, y: t, w: wd, h: ht, el }); } }
  for (const b of (window.BPDP?.app?.heroBoxes || [])) out.push({ ...b, text: 'HERO:' + b.text, el: null });
  const hits = []; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const a = out[i], b = out[j]; if (a.el && a.el === b.el) continue;
    const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ix > 2 && iy > 2 && ix * iy > 12) hits.push(`${a.text} × ${b.text}`); }
  return hits; });
const frames = (page, n = 3) => page.evaluate(k => new Promise(r => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function ffprobe(file) {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames:format=duration,format_name', '-of', 'json', file]).toString());
  let decodeOk = true; try { execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] }); } catch { decodeOk = false; }
  return { ...j.streams[0], duration: +j.format.duration, container: j.format.format_name, decodeOk };
}
async function entregar(page, flag = 'blueprint,despiece') {
  await page.goto(url + '?bpdp=' + flag); await page.waitForFunction(() => window.FloorPlanApp && document.getElementById('welcomeExample') && window.BpdpEntregar);
  await page.evaluate(() => document.getElementById('welcomeExample').click()); await page.waitForFunction(() => !document.querySelector('#welcomeDialog[open]'));
  await page.evaluate(() => document.querySelector('button[data-view="3d"]').click());
  await page.waitForFunction(() => { const m = View3D.lifecycleMetrics; return document.getElementById('stage')?.classList.contains('is3d') && m && !m.animating && !m.flying && !m.pendingAssets; }, null, { timeout: 240000 });
  await page.evaluate(() => FloorPlanProfessionalUI.open('deliver')); await page.waitForSelector('#professionalWorkspace [data-group="experience"]');
}
const projectHash = page => page.evaluate(async () => { const s = v => Array.isArray(v) ? v.map(s) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, s(v[k])])) : v;
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(s(FloorPlanApp.project)))))].map(b => b.toString(16).padStart(2, '0')).join(''); });
// Mismo origen: área, foco, desplazamiento y diálogo idénticos; posición en pantalla del control con ±1 px (redondeo subpíxel).
const mismoOrigen = (a, b, msg) => { const { top: ta, ...ra } = a, { top: tb, ...rb } = b; assert.deepEqual(ra, rb, msg); assert.ok(Math.abs(ta - tb) <= 1, `${msg}: posición ${tb} → ${ta}`); };
const origin = page => page.evaluate(() => { const ws = document.getElementById('professionalWorkspace'); const sc = [...ws.querySelectorAll('*')].filter(n => n.scrollHeight > n.clientHeight + 1).map(n => n.scrollTop);
  return { area: FloorPlanProfessionalUI.area, focus: (document.activeElement?.dataset.perlaMirror || document.activeElement?.id), top: Math.round(document.activeElement?.getBoundingClientRect().top ?? -1), scroll: [document.scrollingElement.scrollTop, ws.scrollTop, ...sc], open: !!document.querySelector('dialog.bpdp-host') }; });
async function deliveryAction(page, id) {
  const original = page.locator('#' + id);
  if (await original.isVisible()) return original;
  const panel = page.locator('.perla-panel-open');
  const action = panel.locator('[data-perla-mirror="' + id + '"]');
  if (!(await action.isVisible())) await original.locator('xpath=ancestor::article[1]').locator('.perla-card-selector').click();
  return action;
}

// ── Medidas del visor abierto ──
// Encuadre: barra superior, dock y escena dentro de la ventana; sin desplazamiento horizontal; el modelo proyectado
// (8 esquinas de su caja) dentro del lienzo y del área libre entre la barra y el dock; tamaño mínimo de los botones.
const medir = page => page.evaluate(() => {
  const host = document.querySelector('dialog.bpdp-host[open]'), r = el => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const top = host.querySelector('.top'), dock = host.querySelector('.dock'), stage = host.querySelector('.stage'), S = BPDP.studio, cv = r(S.canvas);
  const cs = getComputedStyle(host), topH = parseFloat(cs.getPropertyValue('--top-h')) || 0, dockH = parseFloat(cs.getPropertyValue('--dock-h')) || 0;
  const bb = S.bbox, pts = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) pts.push(S.project([x, y, z]));
  const xs = pts.map(p => p.x + cv.l), ys = pts.map(p => p.y + cv.t), modelo = { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
  const dockT = dock && dock.childElementCount ? Math.min(...[...dock.children].filter(e => e.getBoundingClientRect().height > 0).map(e => e.getBoundingClientRect().top), r(dock).b) : cv.b;
  const libre = { l: cv.l, t: Math.max(cv.t, r(top).b), r: cv.r, b: Math.min(cv.b, dockT) };
  const ix = Math.max(0, Math.min(modelo.r, libre.r) - Math.max(modelo.l, libre.l)), iy = Math.max(0, Math.min(modelo.b, libre.b) - Math.max(modelo.t, libre.t));
  const area = (modelo.r - modelo.l) * (modelo.b - modelo.t), dentro = area > 0 ? ix * iy / area : 0, ocupa = ix * iy / ((libre.r - libre.l) * (libre.b - libre.t));
  // Además de la caja global (que en perspectiva sobrestima la silueta), el centro de cada malla: ninguna debe quedar fuera.
  const ins = (p, q) => p.x >= q.l && p.x <= q.r && p.y >= q.t && p.y <= q.b, cen = S.pkg.meshes.map(mm => { const c = mm.bounds.min.map((v, i) => (v + mm.bounds.max[i]) / 2), p = S.project(c); return { x: p.x + cv.l, y: p.y + cv.t }; });
  // BD-03/04: además, centros que no quedan debajo de NINGÚN panel visible (barra, paneles del dock, cajón, leyenda).
  const vis = el => !!el && !el.hidden && el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) !== false && el.getBoundingClientRect().width > 0;
  const tapas = [top, ...(dock ? [...dock.children] : []), host.querySelector('.drawer'), host.querySelector('.legend')].filter(vis).map(r);
  const sinTapar = cen.filter(p => ins(p, { l: cv.l, t: cv.t, r: cv.r, b: cv.b }) && !tapas.some(q => ins(p, q))).length;
  const mallas = { total: cen.length, sinTapar, enLibre: cen.filter(p => ins(p, libre)).length, enLienzo: cen.filter(p => ins(p, { l: cv.l, t: cv.t, r: cv.r, b: cv.b })).length, enVentana: cen.filter(p => ins(p, { l: 0, t: 0, r: innerWidth, b: innerHeight })).length };
  const botones = [...host.querySelectorAll('.top button, .top a, .dock button, .dock a, .dock input, .dock select')].filter(b => b.checkVisibility?.() !== false && b.getBoundingClientRect().width > 0)
    .map(b => { const q = r(b); return { t: (b.innerText || b.getAttribute('aria-label') || b.dataset.a || '').trim().slice(0, 24), w: Math.round(q.w), h: Math.round(q.h), fuera: q.l < -1 || q.r > innerWidth + 1 || q.t < -1 || q.b > innerHeight + 1 }; });
  return { vw: innerWidth, vh: innerHeight, top: r(top), dock: dock ? r(dock) : null, stage: r(stage), canvas: cv, topH, dockH, modelo, libre, dentro: +dentro.toFixed(3), mallas, ocupa: +ocupa.toFixed(3),
    scrollX: Math.max(document.documentElement.scrollWidth, host.scrollWidth) - innerWidth, botones, badge: host.querySelector('.top .badge')?.innerText || '', marca: host.querySelector('.top .mark')?.innerText || '',
    texto: host.innerText };
});

const VIEWPORTS = [
  { tag: 'movil-vertical-390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { tag: 'movil-horizontal-844x390', width: 844, height: 390, isMobile: true, hasTouch: true },
  { tag: 'tableta-820x1180', width: 820, height: 1180, isMobile: true, hasTouch: true },
  { tag: 'escritorio-1440x900', width: 1440, height: 900 },
];
const pulsa = (page, vp, sel) => vp.hasTouch ? page.locator(sel).first().tap() : page.locator(sel).first().click();
// Toque (o clic) en el centro del elemento, por coordenadas de pantalla, sin el desplazamiento previo de locator.tap().
const tocaEn = async (page, vp, loc) => { const b = await loc.boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; vp.hasTouch ? await page.touchscreen.tap(x, y) : await page.mouse.click(x, y); };
// Un ciclo abrir → volver desde la acción de origen. modo: 'toque' (Volver por coordenadas) o 'escape'. repintar: la tarjeta se
// repinta justo después de pulsar abrir (la carrera que dejaba el origen desconectado y subía el botón al borde superior).
async function cicloRetorno(page, vp, mod, { modo = 'toque', repintar = false } = {}) {
  const open = await deliveryAction(page, `bpdpOpen-${mod}`); await open.scrollIntoViewIfNeeded(); await open.focus(); await page.waitForTimeout(150); const o0 = await origin(page);
  if (repintar) await page.evaluate(id => { const f = e => { if (e.target.id !== id) return; document.removeEventListener('click', f, true); queueMicrotask(() => window.dispatchEvent(new Event('floorplan-view-ready'))); }; document.addEventListener('click', f, true); }, `bpdpOpen-${mod}`);
  await tocaEn(page, vp, open); await page.waitForFunction(() => !!window.BPDP?.studio, null, { timeout: 120000 }); await page.waitForTimeout(400);
  for (let i = 0; i < 6 && await page.evaluate(() => !!window.BPDP); i++) { if (modo === 'escape') await page.keyboard.press('Escape'); else await tocaEn(page, vp, page.locator('dialog.bpdp-host .top [data-a="back"]').first()); await page.waitForTimeout(300); }
  await page.waitForFunction(() => window.BPDP === null, null, { timeout: 20000 }); await page.waitForTimeout(500);
  const o1 = await origin(page); return { o0, o1, ok: o1.area === o0.area && o1.focus === o0.focus && Math.abs(o1.top - o0.top) <= 1 && JSON.stringify(o1.scroll) === JSON.stringify(o0.scroll) };
}
const trazaRetorno = c => `${c.o0.focus}@${c.o0.top}px/${c.o0.scroll[1]} → ${c.o1.focus}@${c.o1.top}px/${c.o1.scroll[1]}`;

for (const vp of VIEWPORTS) for (const mod of ['blueprint', 'despiece']) {
  const nombre = `encuadre, paneles, capas, real y retorno · ${mod} · ${vp.tag}`;
  test(nombre, { timeout: 900000, skip: SOLO && !nombre.includes(SOLO) ? 'BPDP_VAL_SOLO' : false }, async t => {
    PRUEBA.actual = nombre; PRUEBA.hechas.add(nombre);
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, acceptDownloads: true, reducedMotion: 'reduce' }); t.after(() => ctx.close());
    const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(600000);
    const dir = path.join(OUT, vp.tag); fs.mkdirSync(dir, { recursive: true }); const shot = n => page.screenshot({ path: path.join(dir, `${mod}-${n}.png`) });
    const F = (dim, c, e, r, ok, n) => fila(dim, mod, vp.tag, c, e, r, ok, n);
    await entregar(page); const h0 = await projectHash(page);
    const proyecto = await page.evaluate(() => ({ name: FloorPlanApp.project.name, walls: FloorPlanApp.project.walls.filter(w => w.status !== 'demolished').length, openings: (FloorPlanApp.project.openings || []).length, carp: (FloorPlanApp.project.openings || []).filter(o => o.kind !== 'opening').length, rooms: FloorPlanApp.project.rooms.length }));
    // Abrir desde la tarjeta de Entregar (en móvil la acción puede estar en el panel de la tarjeta).
    const open = await deliveryAction(page, `bpdpOpen-${mod}`); await open.scrollIntoViewIfNeeded(); await open.focus(); const o0 = await origin(page);
    await (vp.hasTouch ? open.tap() : open.click()); await page.waitForFunction(() => !!window.BPDP?.studio); await frames(page, 6); await page.waitForTimeout(400);
    await shot('01-abierto');
    // 1 · Encuadre.
    const m = await medir(page);
    F('encuadre', 'barra superior dentro de la ventana', 'visible completa', `${Math.round(m.top.t)}–${Math.round(m.top.b)} px de ${m.vh}`, m.top.t >= -1 && m.top.b <= m.vh + 1);
    if (m.dock) F('encuadre', 'dock dentro de la ventana y sin pisar la barra', 'visible, debajo de la barra', `${Math.round(m.dock.t)}–${Math.round(m.dock.b)} px`, m.dock.b <= m.vh + 1 && (m.dock.h === 0 || m.dock.t >= m.top.b - 1));
    F('encuadre', 'sin desplazamiento horizontal', '0 px', `${m.scrollX} px`, m.scrollX <= 1);
    F('encuadre', 'botones dentro de la ventana', 'todos', m.botones.filter(b => b.fuera).map(b => b.t).join(', ') || 'todos', m.botones.every(b => !b.fuera));
    const peq = m.botones.filter(b => Math.min(b.w, b.h) < 24);
    F('encuadre', 'tamaño mínimo de los controles (WCAG 2.2 · 24 px)', '≥ 24 × 24 px', peq.length ? peq.map(b => `${b.t} ${b.w}×${b.h}`).join(', ') : `mín. ${Math.min(...m.botones.map(b => Math.min(b.w, b.h)))} px`, peq.length === 0);
    if (vp.hasTouch) { const t44 = m.botones.filter(b => Math.min(b.w, b.h) < 44); F('encuadre', 'objetivo táctil recomendado (44 px)', '≥ 44 px', t44.length ? `${t44.length} de ${m.botones.length} por debajo` : 'todos', null, 'Informativo: 44 px es recomendación de plataforma, no requisito de A-05'); }
    F('encuadre', 'modelo completo dentro del área libre (entre barra y dock)', '≥ 98 % de la caja envolvente proyectada', `${(m.dentro * 100).toFixed(1)} %`, 'info', 'Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla');
    F('encuadre', 'centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock)', `${m.mallas.total} de ${m.mallas.total}`, `${m.mallas.enLibre} de ${m.mallas.total} (en la ventana ${m.mallas.enVentana})`, m.mallas.enLibre === m.mallas.total);
    F('encuadre', 'centros de malla sin tapar por barra, dock ni leyenda', `${m.mallas.total} de ${m.mallas.total}`, `${m.mallas.sinTapar} de ${m.mallas.total}`, m.mallas.sinTapar === m.mallas.total);
    F('encuadre', 'modelo legible (ocupa parte útil del área libre)', '≥ 15 %', `${(m.ocupa * 100).toFixed(1)} %`, m.ocupa >= 0.15);
    const sol0 = await overlaps(page); F('encuadre', 'sin solapes de texto', 'ninguno', sol0.join(' | ') || 'ninguno', sol0.length === 0);
    F('idioma', 'sin texto chino visible', 'ninguno', CJK.test(m.texto) ? 'hay CJK' : 'ninguno', !CJK.test(m.texto));
    // 2 · Componente real frente a sintético: el visor dice de dónde salen los datos y no los inventa.
    F('real/sintético', 'distintivo de datos reales', 'PROYECTO RUBIK · DATOS REALES', m.badge, /DATOS REALES/.test(m.badge) && !/SINT/.test(m.badge));
    F('real/sintético', 'nombre del proyecto activo en la marca', proyecto.name, m.marca, m.marca.includes(proyecto.name) || null, m.marca.includes(proyecto.name) ? undefined : 'La marca muestra un rótulo propio del módulo');
    const sis = await page.evaluate(() => BPDP.studio.model.systems.map(s => ({ id: s.id, label: s.label, count: s.count, available: s.available, fixed: !!s.fixed })));
    const n = id => sis.find(s => s.id === id)?.count || 0, muros = n('walls') + n('envelope') + n('partitions');
    F('real/sintético', 'muros del visor = muros no derribados del proyecto', proyecto.walls, `${muros} (muros ${n('walls')} + cerramientos ${n('envelope')} + particiones ${n('partitions')})`, muros === proyecto.walls);
    F('real/sintético', 'carpinterías del visor = huecos con carpintería del proyecto', `${proyecto.carp} (${proyecto.openings} huecos, ${proyecto.openings - proyecto.carp} sin carpintería)`, n('openings'), n('openings') === proyecto.carp, 'Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza');
    F('real/sintético', 'sistemas sin datos no se inventan (estructura, cubierta)', 'no disponibles o 0', ['structure', 'roof', 'roof-structure'].map(i => `${i}:${n(i)}`).join(' '), ['structure', 'roof', 'roof-structure'].every(i => n(i) === 0), 'El proyecto de ejemplo no modela pilares ni cubierta');
    // 3 · Paneles: Capas abre un cajón dentro de la ventana que no tapa su propio botón ni la salida.
    await pulsa(page, vp, 'dialog.bpdp-host .top [data-a="layers"]'); await page.waitForSelector('dialog.bpdp-host .drawer:not([hidden]) .layer'); await frames(page, 3);
    const pnl = await page.evaluate(() => { const host = document.querySelector('dialog.bpdp-host[open]'), d = host.querySelector('.drawer').getBoundingClientRect(), hit = el => { const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)); };
      return { d: { l: d.left, t: d.top, r: d.right, b: d.bottom }, vw: innerWidth, vh: innerHeight, pressed: host.querySelector('.top [data-a="layers"]').getAttribute('aria-pressed'), capasLibre: hit(host.querySelector('.top [data-a="layers"]')), volverLibre: hit(host.querySelector('.top [data-a="back"]')), cerrar: hit(host.querySelector('.drawer [data-a="close-panel"]')), scrollable: host.querySelector('.drawer .body')?.scrollHeight > host.querySelector('.drawer .body')?.clientHeight,
        filas: (() => { const rows = [...host.querySelectorAll('.drawer .layer')], clip = host.querySelector('.drawer .body') || host.querySelector('.drawer'), c = clip.getBoundingClientRect(); return { total: rows.length, aLaVista: rows.filter(r => { const q = r.getBoundingClientRect(); return q.height > 0 && q.top >= c.top - 1 && q.bottom <= c.bottom + 1 && q.top >= 0 && q.bottom <= innerHeight; }).length, alto: Math.round(c.height) }; })() }; });
    await shot('02-capas');
    // BD-03/04: con Capas abierto el modelo sigue a la vista (ningún centro de malla bajo un panel) y ocupa una parte útil.
    const mc = await medir(page);
    F('paneles', 'modelo a la vista con el cajón abierto (centros de malla sin tapar)', `${mc.mallas.total} de ${mc.mallas.total}`, `${mc.mallas.sinTapar} de ${mc.mallas.total}`, mc.mallas.sinTapar === mc.mallas.total);
    F('paneles', 'cajón de capas dentro de la ventana', 'dentro', `${Math.round(pnl.d.l)},${Math.round(pnl.d.t)} → ${Math.round(pnl.d.r)},${Math.round(pnl.d.b)}`, pnl.d.l >= -1 && pnl.d.r <= pnl.vw + 1 && pnl.d.t >= -1 && pnl.d.b <= pnl.vh + 1);
    F('paneles', 'capas a la vista en el cajón sin desplazar', `≥ ${Math.min(3, pnl.filas.total)} de ${pnl.filas.total}`, `${pnl.filas.aLaVista} de ${pnl.filas.total} (alto útil ${pnl.filas.alto} px${pnl.scrollable ? ', desplazable' : ''})`, pnl.filas.aLaVista >= Math.min(3, pnl.filas.total));
    F('paneles', 'estado del botón Capas', 'aria-pressed=true', `aria-pressed=${pnl.pressed}`, pnl.pressed === 'true');
    F('paneles', 'Capas, Volver y Cerrar siguen pulsables con el cajón abierto', 'los tres', `Capas ${pnl.capasLibre} · Volver ${pnl.volverLibre} · ✕ ${pnl.cerrar}`, pnl.capasLibre && pnl.volverLibre && pnl.cerrar);
    const sol1 = await overlaps(page); F('paneles', 'sin solapes de texto con el cajón abierto', 'ninguno', sol1.join(' | ') || 'ninguno', sol1.length === 0);
    // 4 · Capas: ocultar y aislar cambian lo que se ve y vuelven exactamente al estado inicial.
    // Se guarda cada imagen del lienzo y se mide la fracción de píxeles distintos (algún canal > 24/255) frente a la inicial.
    // «Cambia» si difiere más de un 0,5 %; «igual» si difiere menos de un 0,5 % (el antialiasing por CPU no es idéntico).
    // BD-A1: la imagen del lienzo se toma con los paneles ocultos (barra, dock, cajón, leyenda, rótulo): antes la captura incluía
    // lo que había encima y un cajón desplazado entre dos capturas daba un falso «distinto». Las anotaciones del dibujo sí cuentan.
    // La oclusión (BD-03) se mide aparte, con la pantalla tal como la ve el usuario (vista-*.png): el cambio tiene que notarse.
    const ESC = '[data-val-escena] :is(.top,.dock,.drawer,.legend,.caption,.demo-bar){visibility:hidden!important}';
    const capt = async k => { const f = path.join(dir, `${mod}-lienzo-${k}.png`);
      await page.evaluate(css => { const st = document.createElement('style'); st.id = 'valEscena'; st.textContent = css; document.head.appendChild(st); document.querySelector('dialog.bpdp-host[open]').setAttribute('data-val-escena', ''); }, ESC);
      try { await page.locator('dialog.bpdp-host .stage canvas').first().screenshot({ path: f }); }
      finally { await page.evaluate(() => { document.getElementById('valEscena')?.remove(); document.querySelector('dialog.bpdp-host[open]')?.removeAttribute('data-val-escena'); }); }
      return f; };
    const vista = async k => { const f = path.join(dir, `${mod}-vista-${k}.png`); await page.screenshot({ path: f }); return f; };
    const dif = (a, b) => +execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image, ImageChops\na=Image.open(sys.argv[1]).convert("RGB");b=Image.open(sys.argv[2]).convert("RGB")\nif a.size!=b.size: print(1.0)\nelse:\n d=ImageChops.difference(a,b).convert("L").point(lambda v:255 if v>24 else 0);print(sum(1 for v in d.getdata() if v)/(a.size[0]*a.size[1]))', a, b]).toString().trim();
    const pct = x => `${(x * 100).toFixed(2)} %`;
    const capa = sis.find(s => s.id === 'walls' && s.available) || sis.find(s => s.available && !s.fixed);
    const v0 = await page.evaluate(() => JSON.stringify(BPDP.studio.state.visible)), p0 = await capt('0-inicial'); const w0 = await vista('0-inicial');
    await pulsa(page, vp, `dialog.bpdp-host .drawer [data-layer="${capa.id}"]`); await frames(page, 6);
    const v1 = await page.evaluate(id => BPDP.studio.state.visible[id], capa.id), d1 = dif(p0, await capt('1-oculta')); await shot('03-capa-oculta');
    F('capas', `ocultar «${capa.label}»`, 'estado oculto y la imagen cambia (> 0,5 %)', `visible=${v1} · ${pct(d1)} distinto`, v1 === false && d1 > 0.005);
    const e1 = dif(w0, await vista('1-oculta'));
    F('capas', `ocultar «${capa.label}» se nota en pantalla con el cajón abierto`, 'la pantalla cambia (> 0,5 %)', `${pct(e1)} distinto`, e1 > 0.005);
    await pulsa(page, vp, `dialog.bpdp-host .drawer [data-layer="${capa.id}"]`); await frames(page, 6);
    const vs2 = await page.evaluate(() => JSON.stringify(BPDP.studio.state.visible)), d2 = dif(p0, await capt('2-mostrada'));
    F('capas', `volver a mostrar «${capa.label}»`, 'mismo estado e imagen que al abrir (< 0,5 %)', `estado ${vs2 === v0 ? 'igual' : 'distinto'} · ${pct(d2)} distinto`, vs2 === v0 && d2 < 0.005);
    await pulsa(page, vp, `dialog.bpdp-host .drawer [data-solo="${capa.id}"]`); await frames(page, 6);
    const iso = await page.evaluate(() => BPDP.studio.state.isolate), d3 = dif(p0, await capt('3-aislada')); await shot('04-capa-aislada');
    F('capas', `aislar «${capa.label}»`, `aislado ${capa.id} y la imagen cambia (> 0,5 %)`, `${iso ? iso.id : 'ninguno'} · ${pct(d3)} distinto`, iso?.id === capa.id && d3 > 0.005);
    const e3 = dif(w0, await vista('3-aislada'));
    F('capas', `aislar «${capa.label}» se nota en pantalla con el cajón abierto`, 'la pantalla cambia (> 0,5 %)', `${pct(e3)} distinto`, e3 > 0.005);
    await pulsa(page, vp, `dialog.bpdp-host .drawer [data-solo="${capa.id}"]`); await frames(page, 6);
    const iso2 = await page.evaluate(() => BPDP.studio.state.isolate), d4 = dif(p0, await capt('4-sin-aislar'));
    F('capas', 'quitar el aislamiento', 'ninguno aislado e imagen inicial (< 0,5 %)', `${iso2 ? iso2.id : 'ninguno'} · ${pct(d4)} distinto`, !iso2 && d4 < 0.005);
    // BD-03/04: el modelo sigue siendo manipulable con el cajón abierto: el punto del modelo más próximo al centro de la zona
    // libre recibe el gesto (no hay un panel encima) y arrastrar desde él gira la cámara.
    const man = await page.evaluate(() => { const host = document.querySelector('dialog.bpdp-host[open]'), S = BPDP.studio, cv = S.canvas.getBoundingClientRect(), p = S.getPadding();
      const fx = cv.left + p.left + (cv.width - p.left - p.right) / 2, fy = cv.top + p.top + (cv.height - p.top - p.bottom) / 2;
      const pts = S.pkg.meshes.map(mm => { const c = mm.bounds.min.map((v, i) => (v + mm.bounds.max[i]) / 2), q = S.project(c); return { x: q.x + cv.left, y: q.y + cv.top }; });
      const pt = pts.sort((a, b) => Math.hypot(a.x - fx, a.y - fy) - Math.hypot(b.x - fx, b.y - fy))[0], e = document.elementFromPoint(pt.x, pt.y);
      return { x: pt.x, y: pt.y, lienzo: e === S.canvas, abierto: !host.querySelector('.drawer').hidden, dir0: S.currentPose().dir.toArray() }; });
    if (man.lienzo) { await page.mouse.move(man.x, man.y); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(man.x + i * 6, man.y + i * 2); await page.mouse.up(); await frames(page, 3); }
    const dir1 = await page.evaluate(() => BPDP.studio.currentPose().dir.toArray()), giro = Math.acos(Math.min(1, man.dir0.reduce((a, v, i) => a + v * dir1[i], 0))) * 180 / Math.PI;
    F('paneles', 'modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara)', 'el gesto llega al lienzo y gira', `${man.lienzo ? 'llega al lienzo' : 'lo tapa un panel'} · giro ${giro.toFixed(1)}° · cajón ${man.abierto ? 'abierto' : 'cerrado'}`, man.lienzo && man.abierto && giro > 1);
    await pulsa(page, vp, 'dialog.bpdp-host .drawer [data-a="close-panel"]'); await page.waitForFunction(() => document.querySelector('dialog.bpdp-host .drawer').hidden);
    F('paneles', 'cerrar el cajón con ✕', 'cajón oculto, Capas sin pulsar', await page.evaluate(() => `oculto=${document.querySelector('dialog.bpdp-host .drawer').hidden} · aria-pressed=${document.querySelector('dialog.bpdp-host .top [data-a="layers"]').getAttribute('aria-pressed')}`), await page.evaluate(() => document.querySelector('dialog.bpdp-host .drawer').hidden && document.querySelector('dialog.bpdp-host .top [data-a="layers"]').getAttribute('aria-pressed') === 'false'));
    // 5 · Panel de firma en pantalla pequeña: cabe, no se solapa y Escape lo descarta.
    await pulsa(page, vp, 'dialog.bpdp-host .top [data-a="firma"]'); await page.waitForSelector('dialog.bpdp-host .modal .firma-prev');
    const fm = await page.evaluate(() => { const q = document.querySelector('dialog.bpdp-host .modal').getBoundingClientRect(), acc = document.querySelector('dialog.bpdp-host .modal [data-a="apply"]'), b = acc?.getBoundingClientRect(); return { t: q.top, b: q.bottom, l: q.left, r: q.right, vw: innerWidth, vh: innerHeight, apply: b ? { t: b.top, b: b.bottom } : null, scroll: document.querySelector('dialog.bpdp-host .modal').scrollHeight > document.querySelector('dialog.bpdp-host .modal').clientHeight }; });
    await shot('05-firma');
    F('paneles', 'panel de firma dentro de la ventana', 'dentro (o con desplazamiento propio)', `${Math.round(fm.l)},${Math.round(fm.t)} → ${Math.round(fm.r)},${Math.round(fm.b)}${fm.scroll ? ' · desplazable' : ''}`, fm.l >= -1 && fm.r <= fm.vw + 1 && fm.t >= -1 && fm.b <= fm.vh + 1);
    const sol2 = await overlaps(page); F('paneles', 'panel de firma sin solapes de texto', 'ninguno', sol2.join(' | ') || 'ninguno', sol2.length === 0);
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog.bpdp-host .modal .firma-prev'));
    F('paneles', 'Escape cierra la firma y devuelve el foco a «Firma»', 'foco en Firma', await page.evaluate(() => document.activeElement?.dataset?.a || document.activeElement?.tagName), await page.evaluate(() => document.activeElement?.dataset?.a === 'firma'));
    // 6 · Lámina PNG desde el visor en esta pantalla: descarga real, A3 a 200 ppp, revisión vigente = proyecto abierto.
    await pulsa(page, vp, 'dialog.bpdp-host .top [data-a="sheet"]'); await page.waitForSelector('dialog.bpdp-host .modal img'); await page.waitForFunction(() => document.querySelector('dialog.bpdp-host .modal')?.dataset.vigente === 'true');
    await shot('06-lamina'); const sol3 = await overlaps(page); F('salidas', 'vista previa de la lámina sin solapes', 'ninguno', sol3.join(' | ') || 'ninguno', sol3.length === 0);
    const [dl] = await Promise.all([page.waitForEvent('download'), pulsa(page, vp, 'dialog.bpdp-host .modal [data-a="dl"]')]); const fpng = path.join(dir, `${mod}-lamina-${dl.suggestedFilename()}`); await dl.saveAs(fpng);
    const buf = fs.readFileSync(fpng); let phys = null; for (let i = 8; i < buf.length;) { const len = buf.readUInt32BE(i), ty = buf.toString('ascii', i + 4, i + 8); if (ty === 'pHYs') phys = buf.readUInt32BE(i + 8); if (ty === 'IDAT') break; i += 12 + len; }
    const revL = await page.evaluate(() => window.__bpdpLastSheet?.revision);
    F('salidas', 'lámina PNG descargada en esta pantalla', 'PNG 3307 × 2339 a 200 ppp', `${buf.readUInt32BE(16)} × ${buf.readUInt32BE(20)} · ${phys} px/m · ${(buf.length / 1e6).toFixed(2)} MB`, buf.readUInt32BE(16) === 3307 && buf.readUInt32BE(20) === 2339 && phys === 7874);
    F('salidas', 'revisión de la lámina = proyecto abierto', h0.slice(0, 12), (revL || '—').slice(0, 12), revL === h0);
    await pulsa(page, vp, 'dialog.bpdp-host .modal [data-a="close"]'); await page.waitForFunction(() => !document.querySelector('dialog.bpdp-host .modal img'));
    // 7 · Retorno: «Volver» paso a paso hasta la tarjeta de origen; proyecto intacto.
    for (let i = 0; i < 6 && await page.evaluate(() => !!window.BPDP); i++) { await pulsa(page, vp, 'dialog.bpdp-host .top [data-a="back"]'); await page.waitForTimeout(300); }
    await page.waitForFunction(() => window.BPDP === null, null, { timeout: 20000 }); await page.waitForTimeout(300);
    const o1 = await origin(page); await shot('07-retorno');
    F('retorno', '«Volver» regresa a Entregar con el foco en la acción de origen', `${o0.area} · ${o0.focus}`, `${o1.area} · ${o1.focus}`, o1.area === o0.area && o1.focus === o0.focus);
    F('retorno', 'misma posición en pantalla de la acción de origen', `${o0.top} px ±1`, `${o1.top} px`, Math.abs(o1.top - o0.top) <= 1);
    F('retorno', 'mismo desplazamiento de Entregar', JSON.stringify(o0.scroll), JSON.stringify(o1.scroll), JSON.stringify(o1.scroll) === JSON.stringify(o0.scroll));
    F('retorno', 'proyecto intacto', h0.slice(0, 12), (await projectHash(page)).slice(0, 12), (await projectHash(page)) === h0);
    // 8 · Retorno repetido: foco, posición (±1 px) y desplazamiento iguales en cada vuelta (origen@top/desplazamiento de Entregar).
    const toques = []; for (let i = 0; i < 3; i++) toques.push(await cicloRetorno(page, vp, mod));
    F('retorno', `«Volver» ${vp.hasTouch ? 'tocado' : 'pulsado'} en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento`, '3/3', `${toques.filter(c => c.ok).length}/3 · ${toques.map(trazaRetorno).join(' ; ')}`, toques.every(c => c.ok));
    const rep = await cicloRetorno(page, vp, mod, { repintar: true });
    F('retorno', 'con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento', 'igual', trazaRetorno(rep), rep.ok);
    const esc = await cicloRetorno(page, vp, mod, { modo: 'escape' });
    F('retorno', 'con Escape: mismo foco, posición y desplazamiento', 'igual', trazaRetorno(esc), esc.ok);
    F('retorno', 'proyecto intacto tras los ciclos de retorno', h0.slice(0, 12), (await projectHash(page)).slice(0, 12), (await projectHash(page)) === h0);
    F('errores', 'sin errores de página', '0', errors.length ? errors.join(' | ') : '0', errors.length === 0);
  });
}

// ── Escena sintética: identificada como tal, en móvil, en los dos módulos ──
for (const [mod, hash] of [['blueprint', 'blueprint-synthetic'], ['despiece', 'despiece-synthetic']]) {
  const nombre = `sintetica identificada · ${mod} · movil-vertical-390x844`;
  test(nombre, { timeout: 300000, skip: SOLO && !nombre.includes(SOLO) ? 'BPDP_VAL_SOLO' : false }, async t => {
    PRUEBA.actual = nombre; PRUEBA.hechas.add(nombre);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); t.after(() => ctx.close());
    const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(240000);
    await page.goto(url + 'bpdp/#' + hash); await page.waitForFunction(() => !!window.BPDP?.studio); await frames(page, 6);
    const dir = path.join(OUT, 'movil-vertical-390x844'); fs.mkdirSync(dir, { recursive: true }); await page.screenshot({ path: path.join(dir, `${mod}-sintetica.png`) });
    const s = await page.evaluate(() => ({ scenario: BPDP.scenario, badge: document.querySelector('.top .badge')?.innerText || '', text: document.body.innerText }));
    fila('real/sintético', mod, 'movil-vertical-390x844', 'escena sintética rotulada como tal', 'ESCENA SINTÉTICA', s.badge, s.scenario === 'synthetic' && /SINT/.test(s.badge));
    const sol = await overlaps(page); fila('encuadre', mod, 'movil-vertical-390x844', 'sintética sin solapes de texto', 'ninguno', sol.join(' | ') || 'ninguno', sol.length === 0);
    fila('idioma', mod, 'movil-vertical-390x844', 'sintética sin texto chino visible', 'ninguno', CJK.test(s.text) ? 'hay CJK' : 'ninguno', !CJK.test(s.text));
    fila('errores', mod, 'movil-vertical-390x844', 'sintética sin errores de página', '0', errors.join(' | ') || '0', errors.length === 0);
  });
}

// ── PNG y MP4 de la misma revisión (catálogo de Entregar, sin abrir el visor) ──
for (const mod of ['despiece', 'blueprint']) {
  const nombre = `revision comun PNG y MP4 · ${mod}`;
  test(nombre, { timeout: 2400000, skip: SOLO && !nombre.includes(SOLO) ? 'BPDP_VAL_SOLO' : false }, async t => {
    PRUEBA.actual = nombre; PRUEBA.hechas.add(nombre);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); t.after(() => ctx.close());
    const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(2300000);
    const dir = path.join(OUT, 'misma-revision'); fs.mkdirSync(dir, { recursive: true }); const F = (c, e, r, ok, n) => fila('misma revisión', mod, 'escritorio-1440x900', c, e, r, ok, n);
    await entregar(page); const h0 = await projectHash(page);
    const prep = tipo => page.evaluate(async ([m, ti]) => { const s = await BpdpEntregar.preparar(m, ti); window['__' + ti] = s; const u = new Uint8Array(await s.blob.arrayBuffer()); let b = ''; for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode(...u.subarray(i, i + 32768));
      return { b64: btoa(b), revision: s.revision, vigente: s.vigente, sha256: s.sha256, nombre: s.nombre, formato: s.formato, firma: s.firma }; }, [mod, tipo]);
    const L = await prep('lamina'), V = await prep('video');
    const fl = path.join(dir, L.nombre), fv = path.join(dir, V.nombre); fs.writeFileSync(fl, Buffer.from(L.b64, 'base64')); fs.writeFileSync(fv, Buffer.from(V.b64, 'base64'));
    F('PNG y MP4 con la misma revisión', 'idéntica', `${L.revision.slice(0, 12)} · ${V.revision.slice(0, 12)}`, L.revision === V.revision);
    F('esa revisión es la del proyecto abierto', h0.slice(0, 12), L.revision.slice(0, 12), L.revision === h0);
    F('los nombres de archivo llevan la misma revisión', `…-${h0.slice(0, 8)}.png / .mp4`, `${L.nombre} · ${V.nombre}`, L.nombre.endsWith(`-${h0.slice(0, 8)}.png`) && V.nombre.endsWith(`-${h0.slice(0, 8)}.mp4`));
    F('las dos salidas vigentes al prepararlas', 'vigente · vigente', `${L.vigente} · ${V.vigente}`, L.vigente === true && V.vigente === true);
    F('huellas de los archivos guardados', 'coinciden con las del catálogo', `${sha256(fl).slice(0, 12)} · ${sha256(fv).slice(0, 12)}`, sha256(fl) === L.sha256 && sha256(fv) === V.sha256);
    const p = ffprobe(fv);
    F('MP4 legible fuera del navegador', 'H.264 1920 × 1080, decodifica entero', `${p.codec_name} ${p.width} × ${p.height} · ${p.r_frame_rate} · ${p.duration.toFixed(2)} s · ${p.decodeOk ? 'decodifica' : 'ERROR'}`, p.codec_name === 'h264' && p.width === 1920 && p.height === 1080 && p.decodeOk);
    const buf = fs.readFileSync(fl); F('PNG A3 apaisado a 200 ppp', '3307 × 2339', `${buf.readUInt32BE(16)} × ${buf.readUInt32BE(20)}`, buf.readUInt32BE(16) === 3307 && buf.readUInt32BE(20) === 2339);
    // Fotogramas de revisión: inicio, mitad y final (firma).
    for (const [k, ss] of [['inicio', '0.5'], ['mitad', String(p.duration / 2)], ['final', String(Math.max(0, p.duration - 0.3))]]) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', ss, '-i', fv, '-frames:v', '1', '-vf', 'scale=960:-2', '-q:v', '3', path.join(dir, `${mod}-video-${k}.jpg`)]);
    // Descarga real de las dos por el contrato (solo si siguen vigentes).
    for (const ti of ['lamina', 'video']) { const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(x => BpdpEntregar.descargar(window['__' + x]), ti)]); const f = path.join(dir, 'descarga-' + dl.suggestedFilename()); await dl.saveAs(f);
      F(`descarga real de ${ti === 'lamina' ? 'la lámina' : 'el vídeo'}`, 'mismo archivo que el preparado', sha256(f) === (ti === 'lamina' ? L.sha256 : V.sha256) ? 'mismo' : 'distinto', sha256(f) === (ti === 'lamina' ? L.sha256 : V.sha256)); fs.rmSync(f); }
    // Cambio de revisión: las dos pasan a obsoletas y no se descargan; al volver, vigentes otra vez.
    const st = await page.evaluate(async m => { FloorPlanApp.project.name += ' · cambio'; const a = await BpdpEntregar.estado(m, 'lamina'), b = await BpdpEntregar.estado(m, 'video'); const codes = [];
      for (const x of ['lamina', 'video']) { try { await BpdpEntregar.descargar(window['__' + x]); codes.push('descargada'); } catch (e) { codes.push(e.code); } }
      FloorPlanApp.project.name = FloorPlanApp.project.name.replace(' · cambio', ''); const c = await BpdpEntregar.estado(m, 'lamina'), d = await BpdpEntregar.estado(m, 'video');
      return { cambio: [a?.vigente, b?.vigente], codes, vuelta: [c?.vigente, d?.vigente] }; }, mod);
    F('al cambiar el proyecto, PNG y MP4 obsoletos a la vez', 'false · false', st.cambio.join(' · '), st.cambio[0] === false && st.cambio[1] === false);
    F('y ninguno se descarga', 'STALE · STALE', st.codes.join(' · '), st.codes.every(c => c === 'STALE'));
    F('al volver a la misma revisión, vigentes otra vez', 'true · true', st.vuelta.join(' · '), st.vuelta[0] === true && st.vuelta[1] === true);
    F('proyecto intacto', h0.slice(0, 12), (await projectHash(page)).slice(0, 12), (await projectHash(page)) === h0);
    fila('errores', mod, 'escritorio-1440x900', 'sin errores de página', '0', errors.join(' | ') || '0', errors.length === 0);
    // Se conservan el MP4 real, su huella y tres fotogramas (evidencia de apertura). El PNG de Blueprint es la hoja A3 de impresión.
    fs.writeFileSync(path.join(dir, `${mod}-huellas.json`), JSON.stringify({ revision: h0, lamina: { nombre: L.nombre, sha256: L.sha256, bytes: buf.length, formato: L.formato }, video: { nombre: V.nombre, sha256: V.sha256, bytes: fs.statSync(fv).size, ...p }, firma: V.firma }, null, 1) + '\n');
  });
}

// Una fila FAIL no detiene el recorrido: la matriz se completa y esta última prueba falla si alguna fila quedó en FAIL.
// También con BPDP_VAL_SOLO: se juzgan las filas de ESTA ejecución (la combinación con filas previas ocurre después, en after)
// y el proceso sale con código distinto de cero. matriz.json se escribe en ambos casos.
test('matriz sin filas en FAIL', () => { const f = MATRIZ.filter(x => x.estado === 'FAIL'); assert.deepEqual(f.map(x => `${x.modulo} · ${x.entorno} · ${x.comprobacion}: ${x.real}`), []); });
