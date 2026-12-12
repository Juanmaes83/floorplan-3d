/* «Generar y entregar la película desde RUBIK» · PROVEEDOR SIMULADO de rodaje (no renderiza nada).
 *
 * Sirve para comprobar el recorrido completo (generar → seguir trabajando → recargar → ver → descargar → añadir a P7) sin
 * servicio de rodaje ni gasto. Devuelve SIEMPRE el mismo MP4 de prueba (2560 × 1440, H.264, 25 s), hecho a partir del ejemplo
 * sintético «Ver del mapa al 3D» con la franja «PROVEEDOR SIMULADO · no es el render» grabada en la imagen.
 * Solo se activa:
 *  - con `?pelicula-proveedor=simulado` en la URL (cualquier despliegue; la interfaz lo anuncia en todo momento), o
 *  - en los orígenes de prueba (127.0.0.1, localhost) si la prueba define globalThis.RUBIK_PELICULA_PROVEEDOR
 *    ({ durationMs, output, failAt }).
 * Sin activar, no existe window.RubikPeliculaProveedor y P12 queda exactamente como antes.
 * El «servicio» guarda sus trabajos en localStorage (rubik-sota-pelicula-sim-v1) para imitar un rodaje que sigue en segundo
 * plano aunque se recargue o se cierre la pestaña. Borrar esa clave imita un servicio que pierde el trabajo. */
(function () {
  'use strict';
  const KEY = 'rubik-sota-pelicula-sim-v1';
  const test = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? globalThis.RUBIK_PELICULA_PROVEEDOR : null;
  let param = null; try { param = new URLSearchParams(location.search).get('pelicula-proveedor'); } catch { }
  if (param !== 'simulado' && !test) return;
  const cfg = {
    durationMs: Number.isFinite(test?.durationMs) ? test.durationMs : 15000,
    output: typeof test?.output === 'string' ? test.output : 'assets/pelicula/simulado/desde-el-paisaje-simulado-2560x1440.mp4',
    failAt: Number.isFinite(test?.failAt) ? test.failAt : null,
  };
  const store = () => { try { return window.localStorage; } catch { return null; } };
  const read = () => { try { return JSON.parse(store()?.getItem(KEY) || '{}') || {}; } catch { return {}; } };
  const write = m => { try { store()?.setItem(KEY, JSON.stringify(m)); } catch { } };
  function submit(job) {
    const id = 'sim-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), m = read();
    m[id] = { startedAt: Date.now(), effect: job.effect, cancelled: false };
    for (const k of Object.keys(m).slice(0, -20)) delete m[k];
    write(m); return { state: 'queued', remoteId: id };
  }
  function status(remoteId) {
    const r = read()[remoteId]; if (!r) return { state: 'lost' };
    if (r.cancelled) return { state: 'cancelled' };
    const t = Date.now() - r.startedAt; if (t < 400) return { state: 'queued' };
    const p = Math.min(1, t / Math.max(1, cfg.durationMs));
    if (cfg.failAt != null && p >= cfg.failAt) return { state: 'failed', error: 'simulado' };
    if (p < 1) return { state: 'running', progress: p };
    return { state: 'done', output: { url: new URL(cfg.output, location.href).href, simulated: true } };
  }
  function cancel(remoteId) { const m = read(); if (m[remoteId]) { m[remoteId].cancelled = true; write(m); } }
  window.RubikPeliculaProveedor = Object.freeze({ id: 'simulado', simulated: true, submit, status, cancel, durationMs: cfg.durationMs });
})();
