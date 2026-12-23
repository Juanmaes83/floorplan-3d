/* PSC-36 · Cuadro de carpintería con marcas coherentes en el plano.
 *
 * Núcleo puro: recibe un FloorPlanProjectV1 y la geometría que RUBIK ya dibuja (FloorPlanCore.geometry) y devuelve
 * el cuadro de carpintería, las marcas que se dibujan en el plano y los avisos. No toca el DOM ni la red, no escribe
 * en el proyecto. Tanda 1 (23/12/2026): lo usan el cuadro (js/carpentry-levels-core.js, una vivienda o todas
 * las plantas) y la lámina (js/sheet-ui.js); las marcas se guardan con js/carpentry-marks-core.js. Es el único sitio
 * que ordena huecos, mide sus lados y reparte marcas.
 *
 * Principio del donante (pascalorg/editor@297a8800, MIT, reimplementado sin copia literal):
 *   packages/core/src/lib/floorplan/marks.ts         → marcas deterministas; recorrido horario desde el muro exterior
 *                                                       más al noroeste; las marcas ya asignadas nunca se reasignan.
 *   packages/editor/src/lib/floorplan/schedules.ts   → filas tipadas e independientes del dibujo; agrupación de
 *                                                       huecos idénticos con su número de unidades.
 * Lo que cambia en RUBIK (GENERALISE):
 *   - Marcas en castellano por clase: P (puerta abatible), PC (corredera), V (ventana), H (hueco de paso).
 *   - Dos modos: por TIPO (práctica habitual en España: la marca del plano es el tipo y el cuadro da las unidades)
 *     y por UNIDAD (una marca por hueco, como el donante).
 *   - Dentro de un muro se sigue el sentido horario real (el donante ordena solo por la posición en el muro).
 *   - Estancias que comunica cada hueco, medidas desde la geometría dibujada (sirve también en muros curvos).
 *   - Mano de la puerta deducida del giro declarado, con la convención declarada y configurable.
 *   - Huecos en muros a demoler: fuera del cuadro y declarados.
 *   - La estabilidad depende de las marcas previas que pasa quien llama: el campo `mark` de cada hueco (contrato
 *     1.13.0) y el mapa del expediente (D-PSC36-1: de las dos formas), reconciliados por js/carpentry-marks-core.js.
 */
(function (root) {
  'use strict';

  const SCHEMA = 'rubik-sota.carpentry-schedule/1';
  const CLASSES = Object.freeze({
    door: {prefix: 'P', label: 'Puerta abatible'},
    'sliding-door': {prefix: 'PC', label: 'Puerta corredera'},
    window: {prefix: 'V', label: 'Ventana'},
    opening: {prefix: 'H', label: 'Hueco de paso'}
  });
  const KIND_ORDER = ['door', 'sliding-door', 'window', 'opening'];
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3100-\u31FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const FAMILY_LABEL = Object.freeze({
    living: 'Salón', dining: 'Comedor', kitchen: 'Cocina', bedroom: 'Dormitorio', bathroom: 'Baño', toilet: 'Aseo',
    office: 'Despacho', hallway: 'Pasillo', storage: 'Almacén', laundry: 'Lavadero', terrace: 'Terraza',
    balcony: 'Balcón', garage: 'Garaje', utility: 'Cuarto técnico', other: 'Otra estancia'
  });
  // NW diagonal with y pointing DOWN the screen (contract: yAxis = down): atan2(-1, -1). Increasing atan2(y, x) is a
  // clockwise sweep on screen, so the sweep goes north → east → south → west starting at the north-west.
  const NORTH_WEST = -3 * Math.PI / 4;
  const SIDE_PROBE_MM = 150;
  // A side with no drawn room: outdoors, a courtyard or an area that was not modelled. Declared in the schedule.
  const OUTSIDE = 'Exterior';

  // ── 1. Eligible openings, in the deterministic clockwise order ───────────────────────────────────────────────────
  function eligible(project, geometry, excluded, issues) {
    const live = [], walls = new Map(project.walls.map(w => [w.id, w])), placed = placementIndex(geometry);
    for (const o of project.openings || []) {
      const w = walls.get(o.wallId);
      if (!w) { excluded.push({openingId: o.id, reason: 'muro inexistente'}); issues.push(issue('missing-wall', `El hueco ${o.id} apunta a un muro que no existe`, o.id)); continue; }
      if (w.status === 'demolished') { excluded.push({openingId: o.id, reason: 'muro a demoler'}); continue; }
      if (!CLASSES[o.kind]) { excluded.push({openingId: o.id, reason: `clase desconocida ${o.kind}`}); continue; }
      if (!placed.has(o.id)) { excluded.push({openingId: o.id, reason: 'sin posición en la geometría dibujada'}); issues.push(issue('not-drawn', `El hueco ${o.id} no aparece en el plano`, o.id)); continue; }
      live.push(o);
    }
    return {live, placed, walls};
  }
  const roomsOf = (project, geometry, displayName) => (geometry.rooms || []).map((r, i) => ({id: r.id, poly: r.poly, label: roomLabel(project.rooms.find(x => x.id === r.id) || r, i, displayName)}));
  /** Los huecos de una planta en el orden del cuadro, con sus datos y sin marcas. */
  function facts(project, geometry, {handConvention = 'opening-side', displayName = null} = {}) {
    const excluded = [], {live, placed, walls} = eligible(project, geometry, excluded, []), rooms = roomsOf(project, geometry, displayName);
    return {rows: orderOpenings(live, walls, placed).map(o => rowFacts(o, walls.get(o.wallId), placed.get(o.id), rooms, handConvention)), excluded};
  }

  function buildSchedule(project, options = {}) {
    if (!project || !Array.isArray(project.walls) || !Array.isArray(project.openings)) throw new TypeError('FloorPlanProjectV1 required');
    const geometry = options.geometry;
    if (!geometry) throw new TypeError('options.geometry (FloorPlanCore.geometry(project)) required');
    const mode = options.mode === 'instance' ? 'instance' : 'type';
    const handConvention = options.handConvention === 'push-side' ? 'push-side' : 'opening-side';
    const pad = Number.isInteger(options.pad) && options.pad >= 1 && options.pad <= 3 ? options.pad : 2;
    const displayName = typeof options.displayName === 'function' ? options.displayName : null;
    const previous = options.previousMarks || {};
    const prevOpening = previous.openings || {}, prevType = previous.types || {};

    const issues = [], excluded = [];

    const {live, placed, walls} = eligible(project, geometry, excluded, issues);
    const rooms = roomsOf(project, geometry, displayName);
    const ordered = orderOpenings(live, walls, placed);

    // ── 2. Row facts (independent from the marking) ────────────────────────────────────────────────────────────────
    const facts = ordered.map(o => rowFacts(o, walls.get(o.wallId), placed.get(o.id), rooms, handConvention));

    // ── 3. Types: identical class + width + height + sill (+ hardware intent) share a type ────────────────────────
    const typeOf = new Map(), typeList = [];
    for (const f of facts) {
      const key = typeKey(f);
      let t = typeOf.get(key);
      if (!t) { t = {key, kind: f.kind, kindLabel: f.kindLabel, widthMm: f.widthMm, heightMm: f.heightMm, sillHeightMm: f.sillHeightMm, units: 0, hands: {}, openingIds: [], exteriorUnits: 0, entranceUnits: 0}; typeOf.set(key, t); typeList.push(t); }
      t.units++; t.openingIds.push(f.openingId);
      if (f.kind === 'door') { const h = f.hand || 'sin declarar'; t.hands[h] = (t.hands[h] || 0) + 1; }
      if (f.facesOutside) t.exteriorUnits++;
      if (f.entrance) t.entranceUnits++;
    }

    // ── 4. Marks: explicit previous marks win, new ones take the next free number per class ───────────────────────
    const assignments = {}, released = [];
    const marksFor = mode === 'type'
      ? assign(typeList, t => t.key, t => t.kind, prevType, pad, issues, 'type', !!options.reuseReleased)
      : assign(facts, f => f.openingId, f => f.kind, prevOpening, pad, issues, 'opening', !!options.reuseReleased);
    for (const [id, m] of marksFor.invented) assignments[id] = m;
    const liveKeys = new Set(mode === 'type' ? typeList.map(t => t.key) : facts.map(f => f.openingId));
    for (const [id, m] of Object.entries(mode === 'type' ? prevType : prevOpening)) if (!liveKeys.has(id)) released.push({key: id, mark: m});

    const markOfOpening = new Map();
    for (const f of facts) markOfOpening.set(f.openingId, mode === 'type' ? marksFor.marks.get(typeKey(f)) : marksFor.marks.get(f.openingId));
    for (const t of typeList) t.mark = mode === 'type' ? marksFor.marks.get(t.key) : null;

    const rows = facts.map(f => Object.assign({mark: markOfOpening.get(f.openingId), typeMark: mode === 'type' ? markOfOpening.get(f.openingId) : null}, f));
    if (mode === 'instance') for (const t of typeList) t.instanceMarks = t.openingIds.map(id => markOfOpening.get(id));

    // ── 5. Plan tags: one per opening, same mark as its row ────────────────────────────────────────────────────────
    const tags = rows.map(r => ({openingId: r.openingId, mark: r.mark, kind: r.kind, x: r.tag.x, y: r.tag.y, anchor: r.anchor}));

    // ── 6. Professional checks (facts only, no technical verdict) ──────────────────────────────────────────────────
    for (const r of rows) {
      const who = `${r.mark} (${r.connects})`;
      if (r.kind === 'door' && !r.swingDeclared) issues.push(issue('swing-undeclared', `${who}: puerta sin giro declarado; el plano dibuja la mano ${r.handAsDrawn} por defecto`, r.openingId));
      if (r.sameRoomBothSides) issues.push(issue('same-room', `${who}: las dos caras dan a la misma estancia`, r.openingId));
      if (r.kind === 'window' && !r.facesOutside) issues.push(issue('inner-window', `${who}: ventana con estancias a ambos lados`, r.openingId));
      if (r.facesOutside && !r.wallDeclaredExterior) issues.push(issue('exterior-undeclared', `${who}: da a una zona sin estancia pero el muro no está declarado exterior`, r.openingId));
    }

    const summary = {};
    for (const k of KIND_ORDER) summary[k] = {units: rows.filter(r => r.kind === k).length, types: typeList.filter(t => t.kind === k).length};
    return {
      schema: SCHEMA, mode, handConvention, projectId: project.id,
      rows, types: typeList.map(publicType), tags, assignments, released, excluded, issues, summary,
      marks: {openings: Object.fromEntries(rows.map(r => [r.openingId, r.mark])), types: mode === 'type' ? Object.fromEntries(typeList.map(t => [t.key, t.mark])) : {}}
    };
  }

  // Next free number per class; an explicit previous mark is never reassigned and a duplicate is reported.
  // Marks of openings (or types) that no longer exist stay reserved, so a later revision never gives an old number to
  // a different element; `reuseReleased` lifts that reservation.
  function assign(items, keyOf, kindOf, previous, pad, issues, scope, reuseReleased) {
    const marks = new Map(), invented = new Map(), used = new Map();
    for (const k of KIND_ORDER) used.set(k, new Map());
    if (!reuseReleased) {
      const live = new Set(items.map(keyOf));
      for (const [key, m] of Object.entries(previous)) {
        if (live.has(key) || typeof m !== 'string' || !m.trim()) continue;
        const kind = KIND_ORDER.slice().sort((a, b) => CLASSES[b].prefix.length - CLASSES[a].prefix.length).find(k => new RegExp(`^${CLASSES[k].prefix}\\d+$`, 'i').test(m.trim()));
        if (kind) used.get(kind).set(m.trim().toUpperCase(), `${key} (liberada)`);
      }
    }
    for (const it of items) {
      const prior = typeof previous[keyOf(it)] === 'string' ? previous[keyOf(it)].trim() : '';
      if (!prior) continue;
      const kind = kindOf(it), owners = used.get(kind), norm = prior.toUpperCase();
      if (owners.has(norm)) { issues.push(issue('duplicate-mark', `Marca ${prior} repetida (${scope === 'type' ? 'tipos' : 'huecos'} ${owners.get(norm)} y ${keyOf(it)}); se asigna otra`, scope === 'opening' ? keyOf(it) : undefined)); issues[issues.length - 1].mark = prior; continue; }
      if (!new RegExp(`^${CLASSES[kind].prefix}\\d+$`, 'i').test(prior)) issues.push(issue('foreign-mark', `Marca ${prior} conservada aunque no sigue la serie ${CLASSES[kind].prefix}`, scope === 'opening' ? keyOf(it) : undefined));
      owners.set(norm, keyOf(it)); marks.set(keyOf(it), prior);
    }
    const next = new Map(KIND_ORDER.map(k => [k, 1]));
    for (const it of items) {
      const key = keyOf(it);
      if (marks.has(key)) continue;
      const kind = kindOf(it), owners = used.get(kind), prefix = CLASSES[kind].prefix;
      let n = next.get(kind), m = prefix + String(n).padStart(pad, '0');
      while (owners.has(m.toUpperCase()) || [...owners.keys()].some(x => sameNumber(x, prefix, n))) { n++; m = prefix + String(n).padStart(pad, '0'); }
      owners.set(m.toUpperCase(), key); marks.set(key, m); invented.set(key, m); next.set(kind, n + 1);
    }
    return {marks, invented};
  }
  const sameNumber = (mark, prefix, n) => { const r = new RegExp(`^${prefix}0*(\\d+)$`, 'i').exec(mark); return !!r && Number(r[1]) === n; };

  function orderOpenings(openings, walls, placed) {
    const hostIds = [...new Set(openings.map(o => o.wallId))], hosts = hostIds.map(id => walls.get(id));
    const c = hosts.length ? hosts.reduce((a, w) => ({x: a.x + (w.start.x + w.end.x) / 2 / hosts.length, y: a.y + (w.start.y + w.end.y) / 2 / hosts.length}), {x: 0, y: 0}) : {x: 0, y: 0};
    const sweep = w => { const mx = (w.start.x + w.end.x) / 2 - c.x, my = (w.start.y + w.end.y) / 2 - c.y; let a = Math.atan2(my, mx) - NORTH_WEST; while (a < 0) a += 2 * Math.PI; while (a >= 2 * Math.PI) a -= 2 * Math.PI; return a; };
    const exterior = w => w.structure === 'exterior' ? 0 : 1;
    hosts.sort((a, b) => exterior(a) - exterior(b) || sweep(a) - sweep(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const out = [];
    for (const w of hosts) {
      const mx = (w.start.x + w.end.x) / 2 - c.x, my = (w.start.y + w.end.y) / 2 - c.y;
      // Clockwise tangent at the wall midpoint (y down): (-my, mx). Read the wall in that sense.
      const forward = (w.end.x - w.start.x) * -my + (w.end.y - w.start.y) * mx >= 0;
      const list = openings.filter(o => o.wallId === w.id).sort((a, b) => (a.offsetMm - b.offsetMm) * (forward ? 1 : -1) || (a.id < b.id ? -1 : 1));
      out.push(...list);
    }
    return out;
  }

  function rowFacts(o, w, place, rooms, handConvention) {
    const u = [Math.cos(place.angle), Math.sin(place.angle)], left = [u[1], -u[0]], right = [-u[1], u[0]];
    const half = w.thicknessMm / 2 + SIDE_PROBE_MM;
    const at = n => ({x: place.center[0] + n[0] * half, y: place.center[1] + n[1] * half});
    const roomAt = p => rooms.find(r => inside(p, r.poly));
    const leftRoom = roomAt(at(left)), rightRoom = roomAt(at(right));
    const outsideSide = !leftRoom && rightRoom ? left : !rightRoom && leftRoom ? right : null;
    const swingDeclared = !!o.swing, hinge = o.swing ? o.swing.hinge : 'start', side = o.swing ? o.swing.side : 'left';
    // The tag goes outside when there is an outside; on an inner door, to the side the leaf does NOT sweep.
    const tagNormal = outsideSide || (o.kind === 'door' ? (side === 'right' ? left : right) : left), tagOff = w.thicknessMm / 2 + 450;
    const handAsDrawn = o.kind === 'door' ? handOf(hinge, side, handConvention) : null;
    const hand = o.kind === 'door' && swingDeclared ? handAsDrawn : null;
    const opensTo = o.kind === 'door' ? (side === 'right' ? rightRoom : leftRoom) : null;
    const sides = [leftRoom ? leftRoom.label : OUTSIDE, rightRoom ? rightRoom.label : OUTSIDE];
    const shownSides = sides[0] === OUTSIDE ? [sides[1], sides[0]] : sides;
    return {
      openingId: o.id, wallId: w.id, kind: o.kind, kindLabel: CLASSES[o.kind].label,
      widthMm: o.widthMm, heightMm: o.heightMm, sillHeightMm: o.sillHeightMm, headHeightMm: o.sillHeightMm + o.heightMm,
      wallThicknessMm: w.thicknessMm, wallStatus: w.status, wallStructure: w.structure, wallDeclaredExterior: w.structure === 'exterior',
      wallCurved: !!w.curve, entrance: !!o.isEntrance,
      roomIds: leftRoom ? [leftRoom.id, rightRoom ? rightRoom.id : null] : [rightRoom ? rightRoom.id : null, null],
      sides, connects: shownSides.join(' ↔ '), facesOutside: !leftRoom !== !rightRoom, sameRoomBothSides: !!leftRoom && leftRoom === rightRoom,
      swingDeclared: o.kind === 'door' ? swingDeclared : null, hand, handAsDrawn, opensTo: o.kind === 'door' ? (opensTo ? opensTo.label : OUTSIDE) : null,
      remarks: remarksOf(o, w),
      anchor: {x: place.center[0], y: place.center[1]}, tag: {x: place.center[0] + tagNormal[0] * tagOff, y: place.center[1] + tagNormal[1] * tagOff}
    };
  }

  // Hand of a swing door. The contract gives the hinge end (start/end of the opening along the wall) and the side the
  // leaf opens to, looking from wall.start to wall.end. Seen from the side it opens to (default convention), the
  // viewer's right hand points to wall.start when side = left and to wall.end when side = right.
  function handOf(hinge, side, convention) {
    const rightEnd = side === 'right' ? 'end' : 'start';
    const h = hinge === rightEnd ? 'derecha' : 'izquierda';
    return convention === 'push-side' ? (h === 'derecha' ? 'izquierda' : 'derecha') : h;
  }

  function remarksOf(o, w) {
    const r = [];
    if (o.isEntrance) r.push('Acceso');
    if (w.status === 'new') r.push('En muro nuevo');
    if (w.curve) r.push('En muro curvo');
    if (o.kind === 'window' && o.sillHeightMm === 0) r.push('Antepecho 0 mm');
    return r;
  }

  function typeKey(f) { return [f.kind, f.widthMm, f.heightMm, f.sillHeightMm, f.entrance ? 'acceso' : ''].join('|'); }
  function publicType(t) { const {key, ...rest} = t; return Object.assign({key}, rest); }

  function placementIndex(g) {
    const m = new Map(), put = (id, rect) => { if (id && rect && rect.center) m.set(id, {center: rect.center, angle: rect.angle}); };
    for (const r of g.windows || []) put(r.openingId, r);
    for (const d of g.doors || []) put(d.id, d.rect);
    for (const s of g.slides || []) put(s.id, s.rect);
    for (const r of g.voids || []) put(r.openingId, r);
    return m;
  }

  function roomLabel(room, index, displayName) {
    const shown = displayName ? displayName(room.name, room) : room.name;
    if (typeof shown === 'string' && shown.trim() && !CJK.test(shown)) return shown.trim();
    const fam = room.family && FAMILY_LABEL[room.family];
    return fam || `Estancia ${index + 1}`;
  }

  function inside(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  function issue(code, message, openingId) { return openingId ? {code, message, openingId} : {code, message}; }

  // CSV for a spreadsheet: one row per type (mode type) or per opening (mode instance). Semicolon, Spanish decimals.
  function toCsv(result) {
    const q = v => { const s = v == null ? '' : String(v); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const lines = [];
    if (result.mode === 'type') {
      lines.push(['Marca', 'Clase', 'Ancho (mm)', 'Alto (mm)', 'Antepecho (mm)', 'Unidades', 'Mano derecha', 'Mano izquierda', 'Mano sin declarar', 'Hacia exterior', 'Huecos'].join(';'));
      for (const t of result.types) lines.push([t.mark, t.kindLabel, t.widthMm, t.heightMm, t.sillHeightMm, t.units, t.hands.derecha || 0, t.hands.izquierda || 0, t.hands['sin declarar'] || 0, t.exteriorUnits, t.openingIds.join(' ')].map(q).join(';'));
    } else {
      lines.push(['Marca', 'Clase', 'Ancho (mm)', 'Alto (mm)', 'Antepecho (mm)', 'Mano', 'Comunica', 'Observaciones', 'Hueco'].join(';'));
      for (const r of result.rows) lines.push([r.mark, r.kindLabel, r.widthMm, r.heightMm, r.sillHeightMm, r.kind === 'door' ? (r.hand || 'sin declarar') : '', r.connects, r.remarks.join(', '), r.openingId].map(q).join(';'));
    }
    return lines.join('\r\n') + '\r\n';
  }

  const ISSUE_LABEL = Object.freeze({
    'swing-undeclared': 'Giro sin declarar', 'same-room': 'Misma estancia', 'inner-window': 'Ventana interior',
    'exterior-undeclared': 'Exterior sin declarar', 'duplicate-mark': 'Marca repetida', 'foreign-mark': 'Marca fuera de serie',
    'missing-wall': 'Muro inexistente', 'not-drawn': 'Sin dibujar'
  });
  const api = Object.freeze({SCHEMA, CLASSES, FAMILY_LABEL, ISSUE_LABEL, buildSchedule, facts, assign, typeKey, toCsv, handOf});
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FloorPlanCarpentry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
