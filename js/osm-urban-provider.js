/* «Desde el paisaje» · proveedor del extracto OpenStreetMap para el entorno urbano.
 *
 * Dos caminos, el mismo resultado (texto OSM que lee FloorPlanUrbanContext.parseOsm):
 *  1. Consulta Overpass desde el navegador (CORS abierto, sin credenciales ni cookies): edificios, calles y muros/vallas en un
 *     radio alrededor de la parcela. Se prueban los servidores públicos en orden; ante error o tiempo agotado se pasa al siguiente.
 *  2. Archivo .osm/.json que aporta el profesional (p. ej. openstreetmap.org › Exportar): no sale del navegador.
 * Nunca lanza: devuelve {status:'available'|'unavailable'|'cancelled'|'invalid', reason}. Licencia ODbL (atribución obligatoria).
 * UMD: window.FloorPlanOsmUrbanProvider / module.exports. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.FloorPlanOsmUrbanProvider = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const ENDPOINTS = Object.freeze(['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']);
  const MAX_BYTES = 8_000_000, TIMEOUT_MS = 30_000;
  const SOURCE_NAME = 'OpenStreetMap · Overpass API', FILE_SOURCE_NAME = 'OpenStreetMap · extracto aportado por el profesional';
  function query({ lat, lon, radiusM }) {
    const r = Math.round(radiusM), rr = Math.round(radiusM * 1.25), c = `${lat.toFixed(6)},${lon.toFixed(6)}`;
    return `[out:json][timeout:25];(way["building"](around:${r},${c});way["highway"](around:${rr},${c});way["barrier"~"^(wall|fence|hedge|retaining_wall)$"](around:${r},${c}););out body;>;out skel qt;`;
  }
  const result = (status, reason, extra) => ({ status, reason, ...extra });
  async function fetchArea(area, { fetch: fetchImpl = root.fetch?.bind(root), signal, endpoints = ENDPOINTS, now = () => new Date(), timeoutMs = TIMEOUT_MS } = {}) {
    if (!area || !Number.isFinite(area.lat) || !Number.isFinite(area.lon) || !Number.isFinite(area.radiusM) || area.radiusM <= 0 || area.radiusM > 400) return result('invalid', 'urban-area-invalid');
    if (typeof fetchImpl !== 'function') return result('unavailable', 'network-unavailable');
    const body = 'data=' + encodeURIComponent(query(area)), tried = [];
    for (const url of endpoints) {
      if (signal?.aborted) return result('cancelled', 'cancelled');
      const ctrl = new AbortController(), onAbort = () => ctrl.abort(); signal?.addEventListener('abort', onAbort, { once: true });
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetchImpl(url, { method: 'POST', body, signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', Accept: 'application/json' } });
        const type = (res.headers?.get?.('content-type') || '').toLowerCase(), length = Number(res.headers?.get?.('content-length') || 0);
        if (!res.ok || !/json/.test(type) || length > MAX_BYTES) { tried.push({ host: new URL(url).host, status: res.status }); continue; }
        const text = await res.text();
        if (text.length > MAX_BYTES) { tried.push({ host: new URL(url).host, status: 'too-large' }); continue; }
        if (!/"elements"\s*:/.test(text) || /"remark"\s*:\s*"runtime error/i.test(text)) { tried.push({ host: new URL(url).host, status: 'service-error' }); continue; }
        return result('available', null, { text, providerId: 'osm-overpass', source: { providerId: 'osm-overpass', sourceName: SOURCE_NAME, retrievedAt: now().toISOString(), host: new URL(url).host }, tried });
      } catch {
        if (signal?.aborted) return result('cancelled', 'cancelled');
        tried.push({ host: new URL(url).host, status: 'network' });
      } finally { clearTimeout(timer); signal?.removeEventListener?.('abort', onAbort); }
    }
    return result('unavailable', 'network-unavailable', { tried });
  }
  async function fromFile(file, { now = () => new Date() } = {}) {
    if (!file || typeof file.text !== 'function') return result('invalid', 'urban-osm-invalid');
    if (file.size > MAX_BYTES) return result('invalid', 'urban-osm-too-large');
    try { const text = await file.text(); return result('available', null, { text, providerId: 'osm-file', source: { providerId: 'osm-file', sourceName: FILE_SOURCE_NAME, retrievedAt: now().toISOString() } }); }
    catch { return result('invalid', 'urban-osm-invalid'); }
  }
  return { ENDPOINTS, MAX_BYTES, query, fetchArea, fromFile };
});
