'use strict';
/* Diagnóstico de C2-C (no es una prueba ni cambia el producto). Repite el camino de
 * tests/c2-render-estancia.browser.test.cjs:160-183 hasta «Grabar recorrido» en modo cinematográfico y, hasta
 * que aparece #tourVideoPreview o vence el plazo, registra cada INTERVALO ms:
 *   - el texto de #tourVideoStatus (fase y avance de la exportación, o el error si vuelve al inicio);
 *   - si el diálogo sigue grabando (#tourVideoCancel), volvió al inicio (#tourVideoGo) o muestra el reproductor;
 *   - FloorPlanPresentationFilm.busy y el estado de #presentationVideo;
 *   - errores de página y mensajes de consola de error o aviso (incluido «[presentation-film] ajuste de tamaño»).
 * Al terminar escribe la línea de tiempo, la configuración del codificador y, si hay vídeo, sus datos (fotogramas,
 * bitrate, tamaño, duración de la exportación, si hubo segunda codificación por tamaño).
 *
 *   CHROME=/opt/pw-browsers/chromium node docs/qa/c2-render/diagnostico/c2c-grabacion.cjs <salida.json>
 *   C2C_PLAZO_MS=1500000 (por defecto, el mismo plazo que la prueba) · C2C_INTERVALO_MS=10000
 *   C2C_CON_RENDER=1 repite antes de grabar los pasos de Render de la prueba (abrir desde la Presentación, cerrar con
 *   Escape y recorrer dos paradas), para comparar la exportación con y sin ellos. Antes de grabar se cuentan las
 *   llamadas a requestAnimationFrame por segundo y los contextos WebGL creados. */
const fs = require('node:fs/promises'), path = require('node:path'), { createServer } = require('node:http'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '../../../..');
const OUT = process.argv[2] || 'c2c-grabacion.json';
const PLAZO = +process.env.C2C_PLAZO_MS || 1500000, INTERVALO = +process.env.C2C_INTERVALO_MS || 10000, CON_RENDER = process.env.C2C_CON_RENDER === '1';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.woff2': 'font/woff2' };
(async () => {
  // Mismo servidor estático y mismos argumentos de Chromium que la prueba.
  const server = createServer(async (req, res) => { try { const p = new URL(req.url, 'http://l').pathname, f = path.resolve(root, '.' + (p === '/' ? '/index.html' : p)); if (!f.startsWith(root + path.sep)) throw 0;
    const data = await fs.readFile(f); res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
    const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''); if (range) { const a = +range[1], b = range[2] ? +range[2] : data.length - 1; res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${b}/${data.length}`); res.setHeader('Accept-Ranges', 'bytes'); return res.end(data.subarray(a, b + 1)); }
    res.end(data); } catch { res.statusCode = 404; res.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, locale: 'es-ES' });
  await ctx.addInitScript(() => { try { localStorage.setItem('rubik-sota-floorplan-lang', 'es'); } catch {} });
  // Contadores: llamadas a requestAnimationFrame y contextos WebGL creados (no cambian el comportamiento).
  await ctx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__diagRaf = 0; window.requestAnimationFrame = cb => { window.__diagRaf++; return raf(cb); };
    const gc = HTMLCanvasElement.prototype.getContext; window.__diagGl = []; HTMLCanvasElement.prototype.getContext = function (type, ...a) { const c = gc.call(this, type, ...a); if (c && /webgl/.test(type) && !window.__diagGl.includes(this)) window.__diagGl.push(this); return c; }; });
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  const t0 = Date.now(), ms = () => Date.now() - t0, log = { navegador: browser.version(), plazoMs: PLAZO, intervaloMs: INTERVALO, errores: [], consola: [], linea: [] };
  page.on('pageerror', e => log.errores.push({ ms: ms(), mensaje: e.message }));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) log.consola.push({ ms: ms(), tipo: m.type(), texto: m.text().slice(0, 500) }); });
  await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith(url + 'api/render')) return r.abort(); if (u.startsWith(url) || u.startsWith('blob:') || u.startsWith('data:')) return r.continue(); return r.abort(); });
  let fin = 'desconocido';
  try {
    await page.goto(url); await page.locator('#welcomeExample').click(); await page.waitForFunction(() => window.FloorPlanTourVideo && window.View3D && window.RubikRenderFlow);
    await page.locator('#workArea-deliver').click(); await page.locator('#professionalWorkspace').getByRole('button', { name: 'Preparar presentación' }).click();
    const rows = page.locator('#presentationConfig .presentation-room-row'); const rn = await rows.count();
    for (let i = 0; i < rn; i++) { const row = rows.nth(i), name = await row.innerText(), box = row.locator('input'); if (/Dormitorio principal|Salón/.test(name) && !/Mirador/.test(name)) await box.check(); else await box.uncheck(); }
    await page.locator('#presentationConfig').getByRole('button', { name: 'Iniciar presentación', exact: true }).click();
    await page.waitForFunction(() => FloorPlanPresentation.active && document.querySelector('#presentationOverlay').dataset.moving === 'false', null, { timeout: 180000 });
    log.disponible = await page.evaluate(() => FloorPlanPresentationFilm.disponible({ reportErrors: true }));
    log.codificador = await page.evaluate(async () => { const out = {}; for (const codec of ['avc1.42001f', 'avc1.4d001f', 'avc1.64001f']) { try { const s = await VideoEncoder.isConfigSupported({ codec, width: 1280, height: 720, framerate: 30, bitrate: 2e6 }); out[codec] = s.supported; } catch (e) { out[codec] = 'error: ' + e.message; } } return out; });
    log.limiteEnlaceBytes = await page.evaluate(() => window.FloorPlanShareLink?.videoLimitBytes ?? null);
    if (!log.disponible) { fin = 'sin H.264: la prueba no graba'; throw 0; }
    log.conRender = CON_RENDER;
    if (CON_RENDER) { // tests/c2-render-estancia.browser.test.cjs, C2-C: Render desde la Presentación, Escape, dos paradas.
      const settled = () => page.waitForFunction(() => FloorPlanPresentation.active && document.querySelector('#presentationOverlay').dataset.moving === 'false', null, { timeout: 180000 });
      await page.locator('#presentationTools #presentationPrepareDelivery').click(); await page.locator('#renderFlowCamera').waitFor();
      await page.waitForFunction(() => RubikRenderFlow.state.open && !RubikRenderFlow.state.busy, null, { timeout: 600000 });
      await page.keyboard.press('Escape'); await page.waitForFunction(() => !RubikRenderFlow.state.open && !RubikRenderFlow.state.restoring); await page.waitForTimeout(500);
      await page.locator('.presentation-stops button').nth(1).click(); await settled(); await page.locator('.presentation-stops button').nth(0).click(); await settled();
    }
    log.antesDeGrabar = await page.evaluate(async () => { const a = window.__diagRaf; await new Promise(r => setTimeout(r, 5000)); const live = window.__diagGl.filter(c => c.isConnected);
      return { rafPorSegundo: (window.__diagRaf - a) / 5, contextosWebGL: window.__diagGl.length, contextosEnDocumento: live.length, lienzos: window.__diagGl.map(c => ({ id: c.id || null, clase: c.className || null, w: c.width, h: c.height, enDocumento: c.isConnected })) }; });
    console.log('antes de grabar', JSON.stringify(log.antesDeGrabar));
    await page.locator('#presentationVideo').click(); const dlg = page.locator('#tourVideoDialog'); await dlg.waitFor(); await dlg.locator('input[name=tourVideoMode][value=cine]').check();
    log.pulsarGrabarMs = ms(); await dlg.locator('#tourVideoGo').click();
    const limite = Date.now() + PLAZO; let ultimo = '';
    for (;;) {
      const s = await page.evaluate(() => { const d = document.getElementById('tourVideoDialog'); return { estado: document.getElementById('tourVideoStatus')?.textContent || '', grabando: !!d?.querySelector('#tourVideoCancel'), inicio: !!d?.querySelector('#tourVideoGo') && !d?.querySelector('#tourVideoPreview'), reproductor: !!d?.querySelector('#tourVideoPreview'), filmOcupado: !!window.FloorPlanPresentationFilm?.busy, boton: document.getElementById('presentationVideo')?.dataset.state || '' }; });
      const clave = JSON.stringify(s); log.linea.push({ ms: ms(), ...s }); if (clave !== ultimo) { console.log(Math.round(ms() / 1000) + ' s', clave); ultimo = clave; }
      if (s.reproductor) { fin = 'reproductor visible'; break; }
      if (s.inicio && !s.grabando) { fin = 'volvió al inicio sin reproductor: ' + s.estado; break; }
      if (Date.now() > limite) { fin = 'plazo agotado'; break; }
      await page.waitForTimeout(INTERVALO);
    }
    log.grabacionMs = ms() - log.pulsarGrabarMs;
    log.video = await page.evaluate(() => { const v = window.FloorPlanTourVideo?.result; return v ? { frames: v.frames, fps: v.fps, durationMs: v.durationMs, bytes: v.blob?.size, bitrate: v.bitrate, elapsedMs: v.elapsedMs, capitulos: (window.FloorPlanTourVideo.chapters?.() || []).length } : null; }).catch(e => ({ error: e.message }));
    log.segundaCodificacion = log.linea.some(x => /Ajustando el tamaño|Adjusting the size/.test(x.estado)) || log.consola.some(x => /ajuste de tamaño/.test(x.texto));
  } catch (e) { if (e) log.excepcion = String(e?.message || e); }
  finally { log.fin = fin; log.totalMs = ms(); await fs.writeFile(OUT, JSON.stringify(log, null, 1) + '\n'); console.log('fin:', fin, '·', Math.round(log.totalMs / 1000), 's →', OUT); await browser.close(); server.close(); }
})();
