/* «Generar y entregar la película desde RUBIK» · núcleo puro (sin DOM ni red).
 *
 * Contrato del trabajo de rodaje que pide un profesional desde P12 («Elegir efecto → Generar película»):
 *  - createJob(): el trabajo nace con la PROCEDENCIA de quien lo pide (proyecto, entrada de la biblioteca, revisión con su
 *    huella canónica, efecto, perfil y entorno) y con el objetivo fijado (TARGET: MP4 H.264 de 2560 × 1440 a 24 fps, > 20 s).
 *  - advance(job, status): aplica lo que dice el proveedor de rodaje a los estados de Entregar
 *    (se-prepara · listo · interrumpido · requiere). Las transiciones no válidas se ignoran y quedan registradas.
 *  - recover(jobs, now): tras recargar o cerrar la pestaña, los trabajos en curso se vuelven a consultar; los que el proveedor ya
 *    no reconoce pasan a «interrumpido» con el motivo y la acción para continuar.
 *  - inspectMp4(bytes): lee la cabecera ISO-BMFF (ftyp/moov) del archivo REAL y devuelve códec, tamaño, duración, fps y si
 *    el índice va delante (reproducción progresiva desde un enlace). validateOutput() compara eso con el objetivo.
 *  - deliveryCheck(bytes): qué pasa al añadirla a P7. El enlace actual admite hasta 4 MiB por archivo (límite de la función de
 *    Vercel); por encima hace falta la subida directa al almacén, que requiere autorización del propietario.
 * El proveedor de rodaje es intercambiable ({id, simulated, submit, status, cancel}); este núcleo no conoce ninguno.
 * UMD: window.FloorPlanPeliculaGenerar / module.exports. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.FloorPlanPeliculaGenerar = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = '1.0.0', STORE_KEY = 'rubik-sota-peliculas-v1', MAX_JOBS = 24;
  const TARGET = Object.freeze({ container: 'mp4', codec: 'avc1', codecName: 'H.264', width: 2560, height: 1440, fps: 24, minSeconds: 20 });
  const P7_LIMIT = 4 * 1024 * 1024;
  const STATES = Object.freeze(['se-prepara', 'listo', 'interrumpido', 'requiere']);
  const PHASES = Object.freeze(['en-cola', 'rodando', 'comprobando']);
  const REASONS = Object.freeze({
    'proveedor-perdido': { es: 'El servicio de rodaje ya no reconoce este trabajo.', en: 'The rendering service no longer recognises this job.' },
    'proveedor-error': { es: 'El rodaje se detuvo con un error del servicio.', en: 'The render stopped with a service error.' },
    'cancelado': { es: 'Cancelaste el rodaje.', en: 'You cancelled the render.' },
    'salida-no-valida': { es: 'El archivo recibido no cumple el formato previsto.', en: 'The file received does not meet the expected format.' },
    'salida-ilegible': { es: 'No se pudo leer el archivo recibido.', en: 'The file received could not be read.' },
    'sin-proveedor': { es: 'No hay servicio de rodaje disponible en este navegador.', en: 'No rendering service is available in this browser.' },
  });
  const str = (v, n = 120) => (typeof v === 'string' ? v.slice(0, n) : v == null ? null : String(v).slice(0, n));
  const fail = m => { throw Error('pelicula-generar: ' + m); };

  /** Trabajo nuevo con su procedencia. `revision` = { fingerprint, updatedAt, name, levels } de la revisión activa. */
  function createJob({ id, effect, profile = 'final', urban = false, projectId, entryId = null, revision = {}, provider, simulated = false, now = Date.now() } = {}) {
    if (!effect) fail('effect');
    if (!projectId) fail('projectId');
    if (!provider) fail('provider');
    return {
      v: 1, id: str(id || ('pel-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 8)), 40), effect: str(effect, 40), profile: str(profile, 20), urban: !!urban,
      target: { ...TARGET },
      provenance: { projectId: str(projectId, 80), entryId: str(entryId, 80), fingerprint: str(revision.fingerprint, 128), updatedAt: str(revision.updatedAt, 40), name: str(revision.name, 120), levels: Number.isInteger(revision.levels) ? revision.levels : null },
      provider: { id: str(provider, 40), simulated: !!simulated, remoteId: null },
      state: 'se-prepara', phase: 'en-cola', progress: 0, reason: null, output: null, delivery: false,
      createdAt: new Date(now).toISOString(), updatedAt: new Date(now).toISOString(), finishedAt: null, log: [],
    };
  }
  const note = (job, msg, now) => { job.log = [...(job.log || []).slice(-19), { at: new Date(now).toISOString(), msg: str(msg, 160) }]; };

  /** Aplica el estado del proveedor: {state:'queued'|'running'|'done'|'failed'|'lost'|'cancelled', progress, output, error}. */
  function advance(job, status, now = Date.now()) {
    const j = { ...job, provider: { ...job.provider } };
    if (j.state !== 'se-prepara') { note(j, 'ignorado: ' + (status && status.state) + ' en ' + j.state, now); return j; }
    const s = status || {};
    if (s.remoteId) j.provider.remoteId = str(s.remoteId, 80);
    if (s.state === 'queued') { j.phase = 'en-cola'; }
    else if (s.state === 'running') { j.phase = 'rodando'; j.progress = clampProgress(s.progress, j.progress); }
    else if (s.state === 'done') {
      if (!s.output || typeof s.output.url !== 'string') return interrupt(j, 'salida-ilegible', now);
      j.phase = 'comprobando'; j.progress = 1; j.output = { url: str(s.output.url, 2048), simulated: !!s.output.simulated, info: null, bytes: null };
    }
    else if (s.state === 'failed') return interrupt(j, 'proveedor-error', now, s.error);
    else if (s.state === 'lost') return interrupt(j, 'proveedor-perdido', now);
    else if (s.state === 'cancelled') return interrupt(j, 'cancelado', now);
    else { note(j, 'estado desconocido: ' + s.state, now); return j; }
    j.updatedAt = new Date(now).toISOString(); return j;
  }
  function clampProgress(p, prev = 0) { const n = Number(p); return Number.isFinite(n) ? Math.max(prev || 0, Math.min(0.99, Math.max(0, n))) : prev || 0; }
  function interrupt(job, reason, now = Date.now(), detail) {
    const j = { ...job, state: 'interrumpido', phase: null, reason: REASONS[reason] ? reason : 'proveedor-error', updatedAt: new Date(now).toISOString(), finishedAt: new Date(now).toISOString() };
    note(j, reason + (detail ? ': ' + detail : ''), now); return j;
  }
  /** Cierre tras comprobar el archivo: listo si cumple el objetivo; requiere si no (con los problemas). */
  function settle(job, info, bytes, now = Date.now()) {
    if (job.state !== 'se-prepara' || job.phase !== 'comprobando') return job;
    if (!info) return interrupt(job, 'salida-ilegible', now);
    const problems = validateOutput(info, job.target);
    const j = { ...job, output: { ...job.output, info, bytes: Number.isFinite(bytes) ? bytes : null }, phase: null, updatedAt: new Date(now).toISOString(), finishedAt: new Date(now).toISOString() };
    if (problems.length) { j.state = 'requiere'; j.reason = 'salida-no-valida'; j.problems = problems; note(j, 'salida: ' + problems.join(', '), now); }
    else { j.state = 'listo'; j.reason = null; j.problems = []; note(j, 'listo', now); }
    return j;
  }

  /** Recuperación al volver: los trabajos en curso se vuelven a consultar (status) y, si el proveedor no está, se interrumpen. */
  function recover(jobs, { providerId = null, now = Date.now() } = {}) {
    return (jobs || []).map(j => {
      if (j.state !== 'se-prepara') return j;
      if (!providerId || j.provider.id !== providerId) return interrupt(j, 'sin-proveedor', now);
      if (j.phase === 'comprobando') return { ...j }; // se vuelve a comprobar el archivo
      return j;
    });
  }

  // ---- MP4 (ISO-BMFF) ----
  const u32 = (b, o) => ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
  const u16 = (b, o) => (b[o] << 8) | b[o + 1];
  const u64 = (b, o) => u32(b, o) * 4294967296 + u32(b, o + 4);
  const fourcc = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  function boxes(b, start, end) {
    const out = []; let o = start;
    while (o + 8 <= end) {
      let size = u32(b, o), head = 8; const type = fourcc(b, o + 4);
      if (size === 1) { if (o + 16 > end) break; size = u64(b, o + 8); head = 16; } else if (size === 0) size = end - o;
      if (size < head || o + size > end) { out.push({ type, start: o, head, end: Math.min(end, o + size), truncated: true }); break; }
      out.push({ type, start: o, head, end: o + size }); o += size;
    }
    return out;
  }
  const child = (b, box, type) => boxes(b, box.start + box.head, box.end).find(x => x.type === type) || null;
  /** Lee la cabecera del MP4. Devuelve null si no es un MP4 legible o el índice (moov) no está completo. */
  function inspectMp4(input) {
    const b = input instanceof Uint8Array ? input : new Uint8Array(input);
    const top = boxes(b, 0, b.length); const ftyp = top.find(x => x.type === 'ftyp'), moov = top.find(x => x.type === 'moov' && !x.truncated);
    if (!ftyp || !moov) return null;
    const mdat = top.find(x => x.type === 'mdat');
    let video = null;
    for (const trak of boxes(b, moov.start + moov.head, moov.end).filter(x => x.type === 'trak')) {
      const mdia = child(b, trak, 'mdia'); if (!mdia) continue;
      const hdlr = child(b, mdia, 'hdlr'); if (!hdlr || fourcc(b, hdlr.start + hdlr.head + 8) !== 'vide') continue;
      const mdhd = child(b, mdia, 'mdhd'), minf = child(b, mdia, 'minf'), stbl = minf && child(b, minf, 'stbl'), stsd = stbl && child(b, stbl, 'stsd'), stsz = stbl && child(b, stbl, 'stsz');
      if (!mdhd || !stsd) continue;
      const m = mdhd.start + mdhd.head, v1 = b[m] === 1, timescale = v1 ? u32(b, m + 20) : u32(b, m + 12), duration = v1 ? u64(b, m + 24) : u32(b, m + 16);
      const e = stsd.start + stsd.head + 8, codec = fourcc(b, e + 4), width = u16(b, e + 32), height = u16(b, e + 34);
      const frames = stsz ? u32(b, stsz.start + stsz.head + 8) : null, seconds = timescale ? duration / timescale : null;
      let profile = null; const avcC = codec === 'avc1' || codec === 'avc3' ? boxes(b, e + 86, boxes(b, stsd.start + stsd.head + 8, stsd.end)[0]?.end || stsd.end).find(x => x.type === 'avcC') : null;
      if (avcC) profile = { 66: 'Baseline', 77: 'Main', 88: 'Extended', 100: 'High', 110: 'High 10', 122: 'High 4:2:2', 244: 'High 4:4:4' }[b[avcC.start + avcC.head + 1]] || String(b[avcC.start + avcC.head + 1]);
      video = { codec, profile, width, height, seconds: seconds == null ? null : Math.round(seconds * 1000) / 1000, frames, fps: frames && seconds ? Math.round(frames / seconds * 100) / 100 : null };
      break;
    }
    if (!video) return null;
    return { brand: fourcc(b, ftyp.start + 8), faststart: !!mdat && moov.start < mdat.start, ...video };
  }
  /** Diferencias entre el archivo y el objetivo. Vacío = cumple. */
  function validateOutput(info, target = TARGET) {
    const p = [];
    if (!info) return ['ilegible'];
    if (!(info.codec === 'avc1' || info.codec === 'avc3')) p.push('codec:' + info.codec);
    if (info.width !== target.width || info.height !== target.height) p.push('resolucion:' + info.width + 'x' + info.height);
    if (!(info.seconds > target.minSeconds)) p.push('duracion:' + info.seconds);
    if (info.fps != null && Math.abs(info.fps - target.fps) > 0.5) p.push('fps:' + info.fps);
    return p;
  }

  /** Huella corta y estable (FNV-1a de 64 bits, en hexadecimal) de la revisión canónica: se guarda esto, no el proyecto. */
  function fingerprint(text) {
    if (text == null) return null; const t = String(text); let h1 = 0x811c9dc5, h2 = 0xcbf29ce4;
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ c, 0x01000193 ^ 0x5bd1e995) >>> 0; }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') + '-' + t.length.toString(36);
  }
  /** Qué pasa al añadir la película a la entrega del cliente (P7). */
  function deliveryCheck(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return { ok: false, reason: 'sin-tamano', limit: P7_LIMIT };
    if (bytes <= P7_LIMIT) return { ok: true, route: 'enlace', limit: P7_LIMIT };
    return { ok: false, reason: 'requiere-subida-directa', limit: P7_LIMIT };
  }
  /** La película pertenece a la entrada y revisión abiertas (si el proyecto cambió, deja de ofrecerse como salida actual). */
  function isCurrent(job, { projectId, entryId, fingerprint }) {
    const p = job && job.provenance; if (!p) return false;
    return p.projectId === projectId && (p.entryId || null) === (entryId || null) && (!p.fingerprint || !fingerprint || p.fingerprint === fingerprint);
  }
  function forProject(jobs, projectId) { return (jobs || []).filter(j => j.provenance && j.provenance.projectId === projectId); }
  const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 50) || 'proyecto';
  function filename(job, projectName) { return 'rubik-' + slug(projectName) + '-' + job.effect + '-' + job.target.width + 'x' + job.target.height + (job.provider.simulated ? '-simulado' : '') + '.mp4'; }

  // ---- persistencia local (la lista de trabajos del navegador; el vídeo vive donde lo deje el proveedor) ----
  function readJobs(storage) {
    try { const raw = storage && storage.getItem(STORE_KEY); const v = raw ? JSON.parse(raw) : null; return Array.isArray(v) ? v.filter(valid) : []; } catch { return []; }
  }
  function writeJobs(storage, jobs) {
    const list = (jobs || []).filter(valid).slice(-MAX_JOBS);
    try { storage && storage.setItem(STORE_KEY, JSON.stringify(list)); return true; } catch { return false; }
  }
  function upsert(jobs, job) { const out = (jobs || []).filter(j => j.id !== job.id); out.push(job); return out.slice(-MAX_JOBS); }
  function valid(j) { return !!j && j.v === 1 && typeof j.id === 'string' && STATES.includes(j.state) && j.provenance && typeof j.provenance.projectId === 'string' && j.provider && typeof j.provider.id === 'string'; }

  return Object.freeze({ VERSION, STORE_KEY, MAX_JOBS, TARGET, P7_LIMIT, STATES, PHASES, REASONS, createJob, fingerprint, advance, interrupt, settle, recover, inspectMp4, validateOutput, deliveryCheck, isCurrent, forProject, filename, readJobs, writeJobs, upsert, valid });
});
