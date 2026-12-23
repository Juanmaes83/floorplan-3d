/* PSC-36 · Marcas de carpintería guardadas de DOS formas (decisión del propietario D-PSC36-1, 22/12/2026: «guárdalo de
 * ambas formas, como campo mark opcional y con mapa en expediente»). Tanda 1, 23/12/2026.
 *
 *   1. Campo `mark` opcional de cada hueco (FloorPlanProjectV1 1.13.0). Es lo que lee cualquier consumidor del proyecto
 *      (la lámina, una exportación). Se escribe SOLO con FloorPlanCore.setOpeningMarks, que eleva la versión (1.13.0, o
 *      2.1.0 en la línea 2.x) solo si queda alguna marca y valida el resultado.
 *   2. Mapa de marcas `rubik-sota.carpentry-marks` v1, guardado por proyecto en el almacén local
 *      `rubik-carpentry-marks-v1` y llevado por el expediente como `documents/carpentry-marks-NNN.json`
 *      (js/expediente-core.js). No toca el contrato; guarda además el modo y las marcas por TIPO, que el campo por hueco
 *      no puede expresar, y las marcas de huecos que ya no existen, para no reutilizarlas.
 *
 * Al leer, el campo del hueco manda (va con la geometría y lo ven todos los consumidores); el mapa completa lo que falta
 * y toda discrepancia se declara, nunca se resuelve en silencio. Sin DOM ni red; el almacén se recibe como parámetro.
 * UMD: window.FloorPlanCarpentryMarks / module.exports. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const Schedule = node ? require('./carpentry-schedule-core.js') : root.FloorPlanCarpentry;
  const Core = node ? require('./project-core.js') : root.FloorPlanCore;

  const MARK = /^[A-Za-z0-9][A-Za-z0-9._-]{0,15}$/;    // el mismo patrón que el esquema 1.13.0
  const MAP_FORMAT = 'rubik-sota.carpentry-marks', MAP_VERSION = 1, STORE = 'rubik-carpentry-marks-v1';
  const MODES = ['type', 'instance'], HANDS = ['opening-side', 'push-side'];
  const clone = v => JSON.parse(JSON.stringify(v));
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  class MarksError extends Error { constructor(code, message) { super(message); this.name = 'MarksError'; this.code = code; } }
  const fail = (code, message) => { throw new MarksError(code, message); };

  // ── 1. Campo `mark` ────────────────────────────────────────────────────────────────────────────────────────────────
  /** Escribe en una COPIA la marca que enseña el plano (la del tipo, en modo por tipo) en cada hueco del cuadro; un hueco
   *  que salió del cuadro (muro a demoler) pierde la marca vieja. Devuelve {project, written, cleared}. */
  function writeField(project, schedule) {
    const byId = new Map(schedule.rows.map(r => [r.openingId, r.mark])), marks = {};
    let written = 0, cleared = 0;
    for (const o of project.openings || []) {
      if (byId.has(o.id)) { if (o.mark !== byId.get(o.id)) { marks[o.id] = byId.get(o.id); written++; } }
      else if (o.mark !== undefined) { marks[o.id] = null; cleared++; }
    }
    return {project: written + cleared ? Core.setOpeningMarks(project, marks) : clone(project), written, cleared, marks};
  }
  function readField(project) {
    const openings = {};
    for (const o of project.openings || []) if (typeof o.mark === 'string' && o.mark) openings[o.id] = o.mark;
    return {openings};
  }

  // ── 2. Mapa ────────────────────────────────────────────────────────────────────────────────────────────────────────
  function mapDocument(project, schedule, {updatedAt} = {}) {
    return {
      format: MAP_FORMAT, version: MAP_VERSION, projectId: project.id,
      mode: schedule.mode, handConvention: schedule.handConvention,
      updatedAt: updatedAt || new Date().toISOString(),
      openings: Object.assign({}, schedule.marks.openings),
      types: Object.assign({}, schedule.marks.types)
    };
  }
  /** Forma del documento, sin mirar el proyecto. La usa también el expediente al leer un archivo. */
  function checkMap(doc) {
    if (!isObj(doc) || doc.format !== MAP_FORMAT) fail('map-format', 'No es un mapa de marcas de carpintería.');
    if (doc.version !== MAP_VERSION) fail('map-version', `Versión de mapa de marcas no admitida: ${doc.version}`);
    if (typeof doc.projectId !== 'string' || !doc.projectId) fail('map-shape', 'El mapa de marcas no dice a qué proyecto pertenece.');
    if (!MODES.includes(doc.mode)) fail('map-shape', 'El mapa de marcas no dice su modo (por tipo o por unidad).');
    if (doc.handConvention !== undefined && !HANDS.includes(doc.handConvention)) fail('map-shape', 'Convención de mano desconocida en el mapa de marcas.');
    for (const part of ['openings', 'types']) {
      if (!isObj(doc[part])) fail('map-shape', `Falta «${part}» en el mapa de marcas.`);
      for (const [k, m] of Object.entries(doc[part])) if (typeof m !== 'string' || !MARK.test(m)) fail('mark-invalid', `Marca no válida en el mapa: ${k}`);
    }
    return doc;
  }
  /** `acceptedIds`: el expediente puede restaurar un proyecto con otro id; el mapa lo sigue. El de otro proyecto se rechaza. */
  function readMap(doc, project, {acceptedIds = []} = {}) {
    checkMap(doc);
    if (doc.projectId !== project.id && !acceptedIds.includes(doc.projectId)) fail('map-project', 'El mapa de marcas pertenece a otro proyecto.');
    const live = new Set(project.openings.map(o => o.id));
    return {mode: doc.mode, openings: Object.assign({}, doc.openings), types: Object.assign({}, doc.types),
      unknownOpenings: Object.keys(doc.openings).filter(id => !live.has(id))};
  }

  // ── Almacén local {projectId: mapa} ────────────────────────────────────────────────────────────────────────────────
  // Ausente → {}. Corrupto → se rechaza y NUNCA se sobrescribe (como los presupuestos y las observaciones del expediente).
  function readStore(storage) {
    const raw = storage.getItem(STORE); if (raw === null) return {};
    let value; try { value = JSON.parse(raw); } catch { value = null; }
    if (!isObj(value)) fail('store-invalid', `Los datos guardados en «${STORE}» no son válidos; no se ha cambiado nada.`);
    return value;
  }
  function loadMap(storage, projectId) { const all = readStore(storage); return Object.prototype.hasOwnProperty.call(all, projectId) ? all[projectId] : null; }
  function saveMap(storage, doc) { checkMap(doc); const all = readStore(storage); all[doc.projectId] = clone(doc); storage.setItem(STORE, JSON.stringify(all)); return doc; }

  // ── Reconciliación: el campo manda, el mapa completa, los conflictos se declaran ────────────────────────────────────
  // Devuelve las `previousMarks` de buildSchedule en el modo pedido y de dónde salió cada marca.
  function reconcile(project, {geometry, map = null, mode = 'type'} = {}) {
    const field = readField(project).openings, conflicts = [], source = {};
    const openings = {};
    for (const o of project.openings) {
      const f = field[o.id], m = map && map.openings[o.id];
      if (f && m && f !== m && (mode === 'instance' || map.mode === 'instance')) conflicts.push({openingId: o.id, field: f, map: m});
      if (f) { openings[o.id] = f; source[o.id] = m === f ? 'ambos' : 'campo'; }
      else if (m) { openings[o.id] = m; source[o.id] = 'mapa'; }
    }
    if (map) for (const id of map.unknownOpenings) openings[id] = map.openings[id];   // las marcas liberadas siguen reservadas
    if (mode === 'instance') return {previousMarks: {openings, types: {}}, source, conflicts};

    // Por tipo: mandan los tipos de hoy; cada tipo toma la marca que llevan sus huecos (campo y, si no, el mapa).
    const fresh = Schedule.buildSchedule(project, {geometry, mode: 'type'});
    const types = {};
    for (const t of fresh.types) {
      const counts = new Map();
      for (const id of t.openingIds) if (openings[id]) counts.set(openings[id], (counts.get(openings[id]) || 0) + 1);
      const fromMap = map && map.types[t.key];
      if (counts.size === 0) { if (fromMap) types[t.key] = fromMap; continue; }
      const ranked = [...counts].sort((a, b) => b[1] - a[1] || (a[0] === fromMap ? -1 : b[0] === fromMap ? 1 : a[0] < b[0] ? -1 : 1));
      types[t.key] = ranked[0][0];
      if (counts.size > 1) conflicts.push({typeKey: t.key, marks: [...counts.keys()], kept: ranked[0][0], reason: 'huecos del mismo tipo con marcas distintas'});
      if (fromMap && fromMap !== ranked[0][0]) conflicts.push({typeKey: t.key, field: ranked[0][0], map: fromMap, reason: 'el campo y el mapa no coinciden'});
    }
    // Una marca reclamada por dos tipos (un hueco cambió de medida y conservó su marca) se queda con el primero; el otro
    // tipo recibe una marca nueva de buildSchedule, que lo declara.
    // Si el mapa dice de qué tipo es la marca, ese tipo va primero: cambiar de medida un hueco no renumera a los demás.
    const seen = new Map(), own = k => map && map.types[k] === types[k] ? 0 : 1;
    for (const [k, m] of Object.entries(types).sort((a, b) => own(a[0]) - own(b[0]))) { if (seen.has(m)) { conflicts.push({typeKey: k, mark: m, reason: `marca ya usada por el tipo ${seen.get(m)}`}); delete types[k]; } else seen.set(m, k); }
    if (map) for (const [k, m] of Object.entries(map.types)) if (!(k in types) && !fresh.types.some(t => t.key === k)) types[k] = m;
    return {previousMarks: {openings: {}, types}, source, conflicts};
  }

  /** El cuadro del proyecto tal como está guardado: marcas previas del campo y del mapa (si hay), conflictos declarados. */
  function scheduleFor(project, {geometry, map = null, mode, handConvention, displayName} = {}) {
    const m = mode || (map && map.mode) || 'type';
    const r = reconcile(project, {geometry, map, mode: m});
    const schedule = Schedule.buildSchedule(project, {geometry, mode: m, handConvention: handConvention || (map && map.handConvention) || 'opening-side',
      previousMarks: r.previousMarks, displayName});
    return {schedule, source: r.source, conflicts: r.conflicts};
  }

  /** Las dos formas en un paso, del MISMO cuadro: la copia del proyecto con los campos y el mapa. */
  function saveBoth(project, schedule, options = {}) {
    const {project: withField, written, cleared, marks} = writeField(project, schedule);
    return {project: withField, map: mapDocument(project, schedule, options), written, cleared, marks};
  }

  const api = Object.freeze({MARK, MAP_FORMAT, MAP_VERSION, STORE, MarksError,
    writeField, readField, mapDocument, checkMap, readMap, readStore, loadMap, saveMap, reconcile, scheduleFor, saveBoth});
  if (node) module.exports = api; else root.FloorPlanCarpentryMarks = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
