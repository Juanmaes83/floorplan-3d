/* PSC-36 · Cuadro de carpintería de una vivienda o de todas las plantas de un edificio, con una serie única de marcas
 * (núcleo puro: sin DOM, sin red, no escribe). Los datos de cada hueco y el reparto de marcas salen de
 * js/carpentry-schedule-core.js; de dónde viene cada marca guardada, de js/carpentry-marks-core.js. Aquí no se repite
 * ningún cálculo: solo se juntan las plantas.
 *
 * Dónde se guardan las marcas al fijarlas (unión de las dos integraciones de la piedra, 23/12/2026):
 *   · `openings[].mark` (contrato 1.13.0): la que enseña el plano. Manda si discrepa, y la discrepancia se dice.
 *   · `extensions['x-rubik-carpentry']`: las dos series (por tipo y por unidad), todas las plantas y las marcas de huecos
 *     borrados, que quedan reservadas. Viaja con el proyecto y se deshace con él.
 *   · el mapa del expediente. Solo se lee si el proyecto no trae la extensión.
 * Salida en códigos: los textos los pone la interfaz en su idioma. window.RubikCarpentry / module.exports. */
(function (root) {
  'use strict';
  const node = typeof module === 'object' && module.exports;
  const Core = node ? require('./project-core.js') : root.FloorPlanCore;
  const One = node ? require('./carpentry-schedule-core.js') : root.FloorPlanCarpentry;
  const Marks = node ? require('./carpentry-marks-core.js') : root.FloorPlanCarpentryMarks;
  const FIELD = 'x-rubik-carpentry', HAND = {derecha: 'right', izquierda: 'left'};
  const handOf = (hinge, side) => HAND[One.handOf(hinge, side, 'opening-side')];
  const unitId = (levelId, id) => levelId ? `${levelId}/${id}` : id;
  // Las primeras marcas fijadas escribían la entrada como «e»; el resto de RUBIK, como «acceso».
  const currentKey = k => k.replace(/\|e$/, '|acceso');

  // Marcas fijadas: la extensión más reciente entre las plantas. Un dato ajeno o mal formado se ignora.
  function read(levels) {
    let best = null;
    for (const l of levels) { const x = l.project.extensions?.[FIELD]; if (x && x.v === 1 && Array.isArray(x.types) && Array.isArray(x.units) && typeof x.at === 'string' && (!best || x.at > best.at)) best = x; }
    const map = (list, key = k => k) => new Map(list.filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string' && Marks.MARK.test(e[1])).map(e => [key(e[0]), e[1]]));
    return best ? {at: best.at, mode: best.mode === 'unit' ? 'unit' : 'type', types: map(best.types, currentKey), units: map(best.units)} : null;
  }
  // Un proyecto con marcas en los huecos y nada más: por unidad solo si dos huecos iguales llevan marcas distintas.
  function fieldMode(perLevel) {
    const seen = new Map(); let any = false;
    for (const {rows, field} of perLevel) for (const r of rows) { const m = field[r.openingId]; if (!m) continue; any = true; const k = One.typeKey(r); if (seen.has(k) && seen.get(k) !== m) return 'unit'; seen.set(k, m); }
    return any ? 'type' : null;
  }
  const unmarked = p => ({...p, openings: p.openings.map(({mark, ...o}) => o)});

  // levels: [{id, project}] en orden de planta (una vivienda: [{id: '', project}]). maps: mapas del expediente por id de proyecto.
  function build(levels, {mode, maps = {}} = {}) {
    const fixed = read(levels), issues = [], rows = [], skipped = {demolished: 0, unplaced: 0};
    const perLevel = levels.map(({id, project}) => {
      const geometry = Core.geometry(project), f = One.facts(project, geometry);
      for (const x of f.excluded) if (x.reason === 'muro a demoler') skipped.demolished++; else skipped.unplaced++;
      let map = null; if (!fixed && maps[project.id]) try { map = Marks.readMap(maps[project.id], project); } catch { issues.push({code: 'map-unreadable'}); }
      return {id, project, geometry, rows: f.rows, field: Marks.readField(project).openings, map};
    });
    const mapMode = perLevel.map(l => l.map?.mode).find(Boolean), inField = fieldMode(perLevel);
    const stored = fixed?.mode || (mapMode ? (mapMode === 'instance' ? 'unit' : 'type') : inField), shown = mode || stored || 'type';
    for (const l of perLevel) for (const f of l.rows) {
      const flags = [f.entrance && 'entrance', f.wallStatus === 'new' && 'new-wall', f.wallCurved && 'curved-wall', f.kind === 'window' && f.sillHeightMm === 0 && 'zero-sill'].filter(Boolean);
      rows.push({levelId: l.id, unit: unitId(l.id, f.openingId), openingId: f.openingId, kind: f.kind, widthMm: f.widthMm, heightMm: f.heightMm, sillHeightMm: f.sillHeightMm, entrance: f.entrance, flags,
        rooms: f.roomIds, outside: f.facesOutside, sameRoom: f.sameRoomBothSides, exteriorWall: f.wallDeclaredExterior, hand: f.kind === 'door' ? HAND[f.hand] || 'undeclared' : null, anchor: f.anchor, tag: f.tag});
    }
    const types = [], byKey = new Map();
    for (const f of rows) {
      const key = One.typeKey(f); let t = byKey.get(key);
      if (!t) { t = {key, kind: f.kind, widthMm: f.widthMm, heightMm: f.heightMm, sillHeightMm: f.sillHeightMm, entrance: f.entrance, count: 0, outside: 0, hands: {right: 0, left: 0, undeclared: 0}, openingIds: []}; byKey.set(key, t); types.push(t); }
      t.count++; t.openingIds.push(f.unit); if (f.outside) t.outside++; if (f.hand) t.hands[f.hand]++;
    }
    // Marcas previas de cada serie. El campo del hueco solo cuenta para la serie que enseña el plano.
    const conflicts = {type: [], unit: []};
    function previous(series) {
      const out = {}, their = series === 'unit' ? 'instance' : 'type';
      if (fixed) for (const [k, m] of series === 'unit' ? fixed.units : fixed.types) out[k] = m;
      for (const l of perLevel) {
        const p = stored === series ? l.project : unmarked(l.project), live = new Set(p.openings.map(o => o.id));
        const own = series === 'unit' && fixed ? Object.fromEntries([...fixed.units].filter(([k]) => l.id ? k.startsWith(l.id + '/') : true).map(([k, m]) => [l.id ? k.slice(l.id.length + 1) : k, m])) : {};
        const map = fixed ? {mode: their, openings: own, types: series === 'type' ? Object.fromEntries(fixed.types) : {}, unknownOpenings: Object.keys(own).filter(id => !live.has(id))} : l.map && l.map.mode === their ? l.map : null;
        const r = Marks.reconcile(p, {geometry: l.geometry, map, mode: their});
        for (const c of r.conflicts) conflicts[series].push({code: 'mark-conflict', mark: c.field || c.kept || c.mark, levelId: l.id});
        if (series === 'unit') for (const [id, m] of Object.entries(r.previousMarks.openings)) out[unitId(l.id, id)] = m;
        else for (const [k, m] of Object.entries(r.previousMarks.types)) { if (!fixed && out[k] && out[k] !== m) conflicts.type.push({code: 'mark-conflict', mark: out[k], levelId: l.id}); else out[k] = m; }
      }
      return out;
    }
    const pT = previous('type'), pU = previous('unit'), iT = [], iU = [];
    const T = One.assign(types, t => t.key, t => t.kind, pT, 2, iT, 'type', false), U = One.assign(rows, r => r.unit, r => r.kind, pU, 2, iU, 'opening', false);
    for (const t of types) t.mark = T.marks.get(t.key);
    for (const r of rows) { r.typeMark = T.marks.get(One.typeKey(r)); r.unitMark = U.marks.get(r.unit); r.mark = shown === 'unit' ? r.unitMark : r.typeMark; }
    issues.push(...conflicts[shown], ...(shown === 'unit' ? iU : iT).filter(i => i.code === 'duplicate-mark').map(i => ({code: i.code, mark: i.mark})));
    for (const r of rows) {
      const at = {mark: r.mark, openingId: r.openingId, levelId: r.levelId, rooms: r.rooms};
      if (r.hand === 'undeclared') issues.push({code: 'swing-undeclared', ...at});
      if (r.sameRoom) issues.push({code: 'same-room', ...at});
      if (r.kind === 'window' && !r.outside) issues.push({code: r.rooms[0] ? 'inner-window' : 'no-room', ...at});
      if (r.outside && !r.exteriorWall) issues.push({code: 'exterior-undeclared', ...at});
    }
    const kept = !!(fixed || inField), added = [...(shown === 'unit' ? U : T).invented.values()];
    const result = {mode: shown, stored: kept ? stored : null, rows, types, issues, skipped, fixedAt: fixed?.at || (inField ? 'field' : null), pending: kept ? added : []};
    result.store = at => ({v: 1, at, mode: shown, types: merged(pT, types.map(t => [t.key, t.mark])), units: merged(pU, rows.map(r => [r.unit, r.unitMark]))});
    // Lo que falta por escribir en los huecos de una planta: {huecoId: marca | null}. Vacío: el plano ya las lleva.
    result.field = levelId => { const l = perLevel.find(x => x.id === levelId), now = new Map(rows.filter(r => r.levelId === levelId).map(r => [r.openingId, r.mark])), out = {};
      for (const o of l.project.openings || []) { const m = now.get(o.id) ?? null; if ((o.mark ?? null) !== m) out[o.id] = m; } return out; };
    // Mapa del expediente para una planta, con la forma de js/carpentry-marks-core.js.
    result.map = (levelId, updatedAt) => { const l = perLevel.find(x => x.id === levelId);
      return Marks.mapDocument(l.project, {mode: shown === 'unit' ? 'instance' : 'type', handConvention: 'opening-side', marks: {openings: Object.fromEntries(rows.filter(r => r.levelId === levelId).map(r => [r.openingId, r.mark])), types: shown === 'type' ? Object.fromEntries(result.store('').types) : {}}}, {updatedAt}); };
    return result;
  }
  const merged = (old, now) => [...new Map([...Object.entries(old), ...now])];

  const api = Object.freeze({FIELD, build, read, handOf});
  if (node) module.exports = api; else root.RubikCarpentry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
