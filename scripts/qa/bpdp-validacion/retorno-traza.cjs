'use strict';
/* BD-R1 · Traza del retorno de Blueprint/Despiece: abre Entregar → módulo tocando el botón en sus coordenadas
 * (page.touchscreen.tap), vuelve con «Volver» (toque en sus coordenadas) o con Escape, y registra por intento el origen
 * antes/después (foco, posición en pantalla, desplazamientos) y una traza con pila: eventos de puntero/toque, focusin,
 * scroll, focus(), scrollIntoView(), escrituras de scrollTop, dialog.close() y repintados de las tarjetas.
 *
 *   CHROME=/opt/pw-browsers/chromium node scripts/qa/bpdp-validacion/retorno-traza.cjs <raíz> <salida.json> \
 *        [blueprint|despiece] [844x390] [n=8] [tap|escape]
 *   R_REPINTAR=1|2   repinta la tarjeta justo después (1, microtarea) o antes (2, fase de captura) de su manejador
 *   R_PREFOCUS=0     no enfoca el botón antes del toque          R_THR=4   ralentiza la CPU (CDP) ×4
 *   R_WAIT_OPEN / R_WAIT_CLOSE  esperas en ms (600/700)          R_KEEP=1  conserva también la traza de la apertura
 * En Windows: CHROME sin definir usa el Chromium de Playwright. Resumen: retorno-resumen.py <salida.json>. */
const { createServer } = require('node:http'); const fs = require('node:fs'), fsp = require('node:fs/promises'), path = require('node:path');
const { chromium } = require('playwright');
const [root, out, mod = 'blueprint', vpS = '844x390', nS = '8', modo = 'tap'] = process.argv.slice(2);
const [W, H] = vpS.split('x').map(Number), N = +nS;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const origin = page => page.evaluate(() => { const ws = document.getElementById('professionalWorkspace'); const sc = [...ws.querySelectorAll('*')].filter(n => n.scrollHeight > n.clientHeight + 1).map(n => n.scrollTop);
  return { area: FloorPlanProfessionalUI.area, focus: (document.activeElement?.dataset.perlaMirror || document.activeElement?.id), top: Math.round(document.activeElement?.getBoundingClientRect().top ?? -1), scroll: [document.scrollingElement.scrollTop, ws.scrollTop, ...sc], open: !!document.querySelector('dialog.bpdp-host') } });
async function deliveryAction(page, id) { const original = page.locator('#' + id); if (await original.isVisible()) return original;
  const panel = page.locator('.perla-panel-open'), action = panel.locator('[data-perla-mirror="' + id + '"]');
  if (!(await action.isVisible())) await original.locator('xpath=ancestor::article[1]').locator('.perla-card-selector').click(); return action; }
const INSTR = () => { const T = window.__traza = [], t0 = performance.now(), st = () => (new Error().stack || '').split('\n').slice(2, 7).map(s => s.trim()).join(' < ');
  const nom = n => n === document.scrollingElement ? 'document' : n?.id ? '#' + n.id : n?.className ? '.' + String(n.className).split(' ')[0] : n?.tagName;
  const log = (k, d) => T.push({ t: +(performance.now() - t0).toFixed(1), k, ...d });
  document.addEventListener('rubik:bpdp-card-rendered', e => log('card-rendered', { en: e.target.id, pila: st() }), true); window.addEventListener('floorplan-view-ready', () => log('view-ready', { pila: st() }));
  document.addEventListener('scroll', e => { const n = e.target === document ? document.scrollingElement : e.target; log('scroll', { en: nom(n), top: Math.round(n.scrollTop) }); }, true);
  document.addEventListener('focusin', e => log('focusin', { el: e.target.id || e.target.dataset?.perlaMirror || e.target.dataset?.a || e.target.tagName }), true);
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) document.addEventListener(ev, e => log(ev, { el: e.target.id || e.target.dataset?.a || e.target.dataset?.perlaMirror || e.target.tagName, x: Math.round(e.clientX ?? e.changedTouches?.[0]?.clientX ?? -1), y: Math.round(e.clientY ?? e.changedTouches?.[0]?.clientY ?? -1) }), true);
  const wrap = (proto, name) => { const f = proto[name]; proto[name] = function (...a) { log('call', { f: name, en: nom(this), args: JSON.stringify(a).slice(0, 80), pila: st() }); return f.apply(this, a); }; };
  wrap(Element.prototype, 'scrollIntoView'); wrap(HTMLElement.prototype, 'focus'); wrap(Element.prototype, 'scrollTo'); wrap(Element.prototype, 'scrollBy'); wrap(HTMLDialogElement.prototype, 'close'); wrap(window, 'scrollTo');
  const d = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'); Object.defineProperty(Element.prototype, 'scrollTop', { get: d.get, set(v) { log('set', { f: 'scrollTop', en: nom(this), v: Math.round(v), antes: Math.round(d.get.call(this)), pila: st() }); d.set.call(this, v); }, configurable: true });
};
(async () => {
  const server = createServer(async (req, res) => { try { let p = new URL(req.url, 'http://l').pathname; if (p.endsWith('/')) p += 'index.html'; const f = path.resolve(root, '.' + p);
    res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(await fsp.readFile(f)); } catch { res.statusCode = 404; res.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); const page = await ctx.newPage(); page.setDefaultTimeout(240000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(url + '?bpdp=blueprint,despiece'); await page.waitForFunction(() => window.FloorPlanApp && document.getElementById('welcomeExample') && window.BpdpEntregar);
  await page.evaluate(() => document.getElementById('welcomeExample').click()); await page.waitForFunction(() => !document.querySelector('#welcomeDialog[open]'));
  await page.evaluate(() => document.querySelector('button[data-view="3d"]').click());
  await page.waitForFunction(() => { const m = View3D.lifecycleMetrics; return document.getElementById('stage')?.classList.contains('is3d') && m && !m.animating && !m.flying && !m.pendingAssets; });
  await page.evaluate(() => FloorPlanProfessionalUI.open('deliver')); await page.waitForSelector('#professionalWorkspace [data-group="experience"]');
  await page.evaluate(INSTR);
  const res = [], E = process.env, THR = +(E.R_THR || 1), WO = +(E.R_WAIT_OPEN ?? 600), PF = E.R_PREFOCUS !== '0', WC = +(E.R_WAIT_CLOSE ?? 700);
  if (THR > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR }); }
  for (let i = 0; i < N; i++) {
    const open = await deliveryAction(page, `bpdpOpen-${mod}`); await open.scrollIntoViewIfNeeded(); if (PF) await open.focus(); await page.waitForTimeout(200); const o0 = await origin(page);
    if (E.R_REPINTAR) await page.evaluate(([id, modoRep]) => { const f = e => { if (e.target.id !== id) return; document.removeEventListener('click', f, true); const rep = () => window.dispatchEvent(new Event('floorplan-view-ready')); if (modoRep === '2') rep(); else queueMicrotask(rep); }; document.addEventListener('click', f, true); }, [`bpdpOpen-${mod}`, E.R_REPINTAR]);
    if (E.R_KEEP === '1') await page.evaluate(() => { window.__traza.length = 0; });
    const b = await open.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForFunction(() => !!window.BPDP?.studio);  await page.waitForTimeout(WO);
    // origen tal como lo capturó la apertura (el foco ya está en el diálogo): se lee la tarjeta y el scroll antes de volver
    if (E.R_KEEP !== '1') await page.evaluate(() => { window.__traza.length = 0; });
    if (modo === 'escape') { for (let k = 0; k < 6 && await page.evaluate(() => !!window.BPDP); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); } }
    else { const v = await page.locator('dialog.bpdp-host .top [data-a="back"]').boundingBox(); await page.touchscreen.tap(v.x + v.width / 2, v.y + v.height / 2); }
    await page.waitForFunction(() => window.BPDP === null, null, { timeout: 20000 }); await page.waitForTimeout(WC);
    const o1 = await origin(page), oTarde = (await page.waitForTimeout(1500), await origin(page)), tr = await page.evaluate(() => window.__traza.slice());
    res.push({ i, antes: o0, despues: o1, tarde: oTarde, traza: tr });
    console.log(i, JSON.stringify(o0), '→', JSON.stringify(o1), '→', JSON.stringify(oTarde));
  }
  fs.writeFileSync(out, JSON.stringify({ modulo: mod, viewport: vpS, modo, errores: errors, chromium: browser.version(), intentos: res }, null, 1));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
