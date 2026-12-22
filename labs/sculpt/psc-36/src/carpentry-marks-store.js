/* SCULPT PSC-36 · Guardado de las marcas de carpintería de DOS formas (LABORATORIO, decisión del propietario D-PSC36-1,
 * 22/12/2026: «guárdalo de ambas formas, como campo mark opcional y con mapa en expediente»).
 *
 *   1. Campo `mark` opcional en cada hueco de FloorPlanProjectV1. Es lo que lee cualquier consumidor del proyecto.
 *      PROPUESTA de contrato 1.13.0 (contract/PROPUESTA-1.13.0-opening-mark.md); NO está aplicada. Con el contrato
 *      vigente el validador estricto (plantas de edificio, entrega al cliente, construcción) RECHAZA el campo, así
 *      que aquí solo se escribe en proyectos marcados 1.13.0 y existe `stripField` para volver al contrato vigente.
 *   2. Mapa de marcas como documento del expediente (`documents/carpentry-marks-NNN.json`, formato
 *      `rubik-sota.carpentry-marks` v1). No toca el contrato del proyecto; guarda además las marcas por TIPO y el modo,
 *      que el campo por hueco no puede expresar. PROPUESTA de ampliación del expediente; NO aplicada.
 *
 * Reconciliación al leer: el campo del hueco manda (va con la geometría y la ven todos los consumidores); el mapa
 * completa lo que falta (tipos, huecos sin campo) y toda discrepancia se declara, nunca se resuelve en silencio.
 * Puro: sin DOM, sin red, sin escribir en almacenamiento. Nada del producto carga este módulo.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const Schedule = node ? require('./carpentry-schedule-core.js') : root.RubikCarpentryScheduleLab;

  const FIELD_VERSION = '1.13.0';                      // proposed contract minor that defines opening.mark
  const MARK = /^[A-Za-z0-9][A-Za-z0-9._-]{0,15}$/;    // proposed pattern: short, printable, no spaces
  const MAP_FORMAT = 'rubik-sota.carpentry-marks', MAP_VERSION = 1;
  const MAP_DOCUMENT = /^documents\/carpentry-marks-[0-9]{3}\.json$/;   // proposed expediente document name

  const clone = v => JSON.parse(JSON.stringify(v));
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const parse = v => String(v).split('.').map(Number);
  const atLeast = (v, min) => { const a = parse(v), b = parse(min); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
  class MarksError extends Error { constructor(code, message) { super(message); this.name = 'MarksError'; this.code = code; } }
  const fail = (code, message) => { throw new MarksError(code, message); };

  // ── 1. Field `mark` on each opening ──────────────────────────────────────────────────────────────────────────────
  // Writes the mark shown on the plan (the type mark in type mode) on every scheduled opening of a COPY; openings out
  // of the schedule (walls to demolish) lose a stale mark. Raises the copy to the proposed contract version.
  function writeField(project, schedule) {
    const next = clone(project), byId = new Map(schedule.rows.map(r => [r.openingId, r.mark]));
    let written = 0, cleared = 0;
    for (const o of next.openings) {
      if (byId.has(o.id)) { if (o.mark !== byId.get(o.id)) written++; o.mark = byId.get(o.id); }
      else if ('mark' in o) { delete o.mark; cleared++; }
    }
    if (!atLeast(next.schemaVersion, FIELD_VERSION)) next.schemaVersion = FIELD_VERSION;
    return {project: next, written, cleared};
  }
  function readField(project) {
    const openings = {};
    for (const o of project.openings || []) if (typeof o.mark === 'string' && o.mark.trim()) openings[o.id] = o.mark.trim();
    return {openings};
  }
  // Back to the CURRENT contract (for strict consumers until 1.13.0 is accepted). The version is left as it was
  // written: the caller decides; validateProposed() explains what the current strict validator would say.
  function stripField(project) { const next = clone(project); for (const o of next.openings) delete o.mark; return next; }

  // What the proposed contract 1.13.0 would accept: `mark` only from 1.13.0, matching MARK, unique per kind is NOT
  // required (type mode shares a mark). The rest goes through the real validator on a copy without marks.
  function validateProposed(project, Core, options = {}) {
    const marked = (project.openings || []).filter(o => 'mark' in o);
    for (const o of marked) {
      if (!atLeast(project.schemaVersion, FIELD_VERSION)) fail('mark-requires-version', `/openings/${o.id}/mark: requiere el contrato ${FIELD_VERSION}`);
      if (typeof o.mark !== 'string' || !MARK.test(o.mark)) fail('mark-invalid', `/openings/${o.id}/mark: marca no válida`);
    }
    return Core.validate(stripField(project), options);
  }

  // ── 2. Expediente map document ────────────────────────────────────────────────────────────────────────────────────
  function mapDocument(project, schedule, {updatedAt} = {}) {
    return {
      format: MAP_FORMAT, version: MAP_VERSION, projectId: project.id,
      mode: schedule.mode, handConvention: schedule.handConvention,
      updatedAt: updatedAt || new Date().toISOString(),
      openings: Object.assign({}, schedule.marks.openings),
      types: Object.assign({}, schedule.marks.types)
    };
  }
  // `expectedProjectId`: the expediente may restore a project under a new id when its id is taken (budgets follow the
  // id they end up with); the map follows it the same way. A map of ANOTHER project is refused.
  function readMap(doc, project, {expectedProjectId, acceptedIds = []} = {}) {
    if (!isObj(doc) || doc.format !== MAP_FORMAT) fail('map-format', 'No es un mapa de marcas de carpintería.');
    if (doc.version !== MAP_VERSION) fail('map-version', `Versión de mapa no admitida: ${doc.version}`);
    const owner = expectedProjectId || project.id;
    if (doc.projectId !== owner && !acceptedIds.includes(doc.projectId)) fail('map-project', 'El mapa de marcas pertenece a otro proyecto.');
    for (const part of ['openings', 'types']) {
      if (!isObj(doc[part])) fail('map-shape', `Falta «${part}» en el mapa.`);
      for (const [k, m] of Object.entries(doc[part])) if (typeof m !== 'string' || !MARK.test(m)) fail('mark-invalid', `Marca no válida en el mapa: ${k}`);
    }
    const live = new Set(project.openings.map(o => o.id));
    return {
      mode: doc.mode === 'instance' ? 'instance' : 'type',
      openings: Object.assign({}, doc.openings), types: Object.assign({}, doc.types),
      unknownOpenings: Object.keys(doc.openings).filter(id => !live.has(id))
    };
  }

  // ── Reconciliation: field first, map completes, conflicts declared ───────────────────────────────────────────────
  // Returns the `previousMarks` for buildSchedule in the requested mode, plus where each mark came from.
  function reconcile(project, {geometry, map = null, mode = 'type'} = {}) {
    const field = readField(project).openings, conflicts = [], source = {};
    const openings = {};
    for (const o of project.openings) {
      const f = field[o.id], m = map && map.openings[o.id];
      if (f && m && f !== m && (mode === 'instance' || map.mode === 'instance')) conflicts.push({openingId: o.id, field: f, map: m});
      if (f) { openings[o.id] = f; source[o.id] = m === f ? 'ambos' : 'campo'; }
      else if (m) { openings[o.id] = m; source[o.id] = 'mapa'; }
    }
    if (map) for (const id of map.unknownOpenings) openings[id] = map.openings[id];   // released marks stay reserved
    if (mode === 'instance') return {previousMarks: {openings, types: {}}, source, conflicts};

    // Type mode: today's types decide; each type takes the mark its openings carry (field, then map types).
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
    // A mark claimed by two types (an opening changed size and kept its old mark) stays with the first; the other
    // type gets a new mark from buildSchedule, which reports it.
    const seen = new Map();
    for (const [k, m] of Object.entries(types)) { if (seen.has(m)) { conflicts.push({typeKey: k, mark: m, reason: `marca ya usada por el tipo ${seen.get(m)}`}); delete types[k]; } else seen.set(m, k); }
    if (map) for (const [k, m] of Object.entries(map.types)) if (!(k in types) && !fresh.types.some(t => t.key === k)) types[k] = m;   // released type marks stay reserved
    return {previousMarks: {openings: {}, types}, source, conflicts};
  }

  // Save both ways in one step: the project copy with fields and the expediente map, from the SAME schedule.
  function saveBoth(project, schedule, options = {}) {
    const {project: withField, written, cleared} = writeField(project, schedule);
    return {project: withField, map: mapDocument(project, schedule, options), written, cleared, documentName: options.documentName || 'documents/carpentry-marks-001.json'};
  }

  const api = Object.freeze({FIELD_VERSION, MARK, MAP_FORMAT, MAP_VERSION, MAP_DOCUMENT, MarksError,
    writeField, readField, stripField, validateProposed, mapDocument, readMap, reconcile, saveBoth});
  if (node) module.exports = api; else root.RubikCarpentryMarksLab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
