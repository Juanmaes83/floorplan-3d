/* PSC-36 · Cuadro de carpintería con marcas coherentes en el plano (núcleo puro: sin DOM, sin red, no escribe).
 *
 * El cuadro, las marcas del plano y los avisos salen del MISMO cálculo. Marcas deterministas por clase (P abatible,
 * PC corredera, V ventana, H hueco de paso), recorrido horario desde el muro exterior más al noroeste; por TIPO (lo
 * habitual en España) o por UNIDAD. Una marca fijada nunca se reasigna y la de un hueco borrado queda reservada.
 * Un edificio comparte la serie entre plantas. Salida en códigos: los textos los pone la interfaz en su idioma.
 *
 * Las marcas fijadas se guardan en `extensions['x-rubik-carpentry']`, admitida por el contrato vigente. El campo `mark`
 * por hueco (contrato 1.13.0) sigue siendo una decisión de contrato pendiente y aquí no se usa.
 * Principio de pascalorg/editor (MIT), reimplementado sin copiar código. window.RubikCarpentry / module.exports. */
(function (root, factory) {
  const api = factory(() => root.FloorPlanCore || (typeof require === 'function' ? require('./project-core.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = api; else root.RubikCarpentry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (core) {
  'use strict';
  const FIELD = 'x-rubik-carpentry', KINDS = ['door', 'sliding-door', 'window', 'opening'];
  const PREFIX = Object.freeze({door: 'P', 'sliding-door': 'PC', window: 'V', opening: 'H'});
  // Diagonal noroeste con la y hacia abajo; atan2 creciente es sentido horario en pantalla.
  const NORTH_WEST = -3 * Math.PI / 4, SIDE_PROBE_MM = 150;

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

  function rowFacts(o, w, at0, rooms) {
    const u = [Math.cos(at0.angle), Math.sin(at0.angle)], left = [u[1], -u[0]], right = [-u[1], u[0]], half = w.thicknessMm / 2 + SIDE_PROBE_MM;
    const roomAt = n => rooms.find(r => inside({x: at0.center[0] + n[0] * half, y: at0.center[1] + n[1] * half}, r.poly)) || null;
    const L = roomAt(left), R = roomAt(right), out = !L && R ? left : !R && L ? right : null, side = o.swing ? o.swing.side : 'left';
    // La marca va hacia el exterior si lo hay; en una puerta interior, al lado que la hoja NO barre.
    const n = out || (o.kind === 'door' && side !== 'right' ? right : left), off = w.thicknessMm / 2 + 450;
    const flags = [o.isEntrance && 'entrance', w.status === 'new' && 'new-wall', w.curve && 'curved-wall', o.kind === 'window' && o.sillHeightMm === 0 && 'zero-sill'].filter(Boolean);
    return {openingId: o.id, kind: o.kind, widthMm: o.widthMm, heightMm: o.heightMm, sillHeightMm: o.sillHeightMm, entrance: !!o.isEntrance, flags,
      rooms: L ? [L.id, R && R.id] : [R && R.id, null], outside: !L !== !R, sameRoom: !!L && L === R, exteriorWall: w.structure === 'exterior',
      hand: o.kind === 'door' ? (o.swing ? handOf(o.swing.hinge, side) : 'undeclared') : null, opensTo: o.kind === 'door' && o.swing ? (side === 'right' ? R && R.id : L && L.id) : undefined,
      anchor: {x: at0.center[0], y: at0.center[1]}, tag: {x: at0.center[0] + n[0] * off, y: at0.center[1] + n[1] * off}};
  }
  // Mano vista desde el lado hacia el que abre la hoja (convención declarada en el cuadro).
  const handOf = (hinge, side) => hinge === (side === 'right' ? 'end' : 'start') ? 'right' : 'left';
  const typeKey = f => [f.kind, f.widthMm, f.heightMm, f.sillHeightMm, f.entrance ? 'e' : ''].join('|');

  const sameNumber = (mark, prefix, n) => { const r = new RegExp(`^${prefix}0*(\\d+)$`, 'i').exec(mark); return !!r && Number(r[1]) === n; };

  // Siguiente número libre por clase; lo ya fijado manda y lo fijado que ya no existe queda reservado.
  function assign(items, keyOf, previous, issues) {
    const used = new Map(KINDS.map(k => [k, new Set()])), marks = new Map(), live = new Set(items.map(keyOf));
    const byLength = KINDS.slice().sort((a, b) => PREFIX[b].length - PREFIX[a].length);
    for (const [key, m] of previous) { if (live.has(key)) continue; const kind = byLength.find(k => new RegExp(`^${PREFIX[k]}\\d+$`, 'i').test(m)); if (kind) used.get(kind).add(m.toUpperCase()); }
    for (const it of items) {
      const m = previous.get(keyOf(it)); if (!m) continue;
      if (used.get(it.kind).has(m.toUpperCase())) { issues.push({code: 'duplicate-mark', mark: m}); continue; }
      used.get(it.kind).add(m.toUpperCase()); marks.set(keyOf(it), m);
    }
    const added = [];
    for (const it of items) {
      const key = keyOf(it); if (marks.has(key)) continue;
      let n = 1; while ([...used.get(it.kind)].some(m => sameNumber(m, PREFIX[it.kind], n))) n++;
      const m = PREFIX[it.kind] + String(n).padStart(2, '0'); used.get(it.kind).add(m); marks.set(key, m); added.push(m);
    }
    return {marks, added};
  }

  // Marcas fijadas: la extensión más reciente entre las plantas. Un dato ajeno o mal formado se ignora.
  function read(levels) {
    let best = null;
    for (const l of levels) { const x = l.project.extensions?.[FIELD]; if (x && x.v === 1 && Array.isArray(x.types) && Array.isArray(x.units) && typeof x.at === 'string' && (!best || x.at > best.at)) best = x; }
    const map = list => new Map((list || []).filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string' && /^[A-Z]{1,3}\d{1,4}$/i.test(e[1])).map(e => [e[0], e[1]]));
    return best ? {at: best.at, types: map(best.types), units: map(best.units)} : null;
  }

  // levels: [{id, project}] en orden de planta (una vivienda: [{id: '', project}]).
  function build(levels, {mode = 'type'} = {}) {
    const Core = core(), fixed = read(levels), issues = [], rows = [], skipped = {demolished: 0, unplaced: 0};
    for (const {id: levelId, project} of levels) {
      const g = Core.geometry(project), placed = placementIndex(g), walls = new Map(project.walls.map(w => [w.id, w])), rooms = (g.rooms || []).map(r => ({id: r.id, poly: r.poly})), live = [];
      for (const o of project.openings || []) { const w = walls.get(o.wallId); if (!w || !PREFIX[o.kind]) continue; if (w.status === 'demolished') skipped.demolished++; else if (!placed.has(o.id)) skipped.unplaced++; else live.push(o); }
      for (const o of orderOpenings(live, walls, placed)) rows.push({levelId, unit: levelId ? `${levelId}/${o.id}` : o.id, ...rowFacts(o, walls.get(o.wallId), placed.get(o.id), rooms)});
    }
    const types = [], byKey = new Map();
    for (const f of rows) {
      const key = typeKey(f); let t = byKey.get(key);
      if (!t) { t = {key, kind: f.kind, widthMm: f.widthMm, heightMm: f.heightMm, sillHeightMm: f.sillHeightMm, entrance: f.entrance, count: 0, outside: 0, hands: {right: 0, left: 0, undeclared: 0}, openingIds: []}; byKey.set(key, t); types.push(t); }
      t.count++; t.openingIds.push(f.unit); if (f.outside) t.outside++; if (f.hand) t.hands[f.hand]++;
    }
    const T = assign(types, t => t.key, fixed?.types || new Map(), issues), U = assign(rows, r => r.unit, fixed?.units || new Map(), issues);
    for (const t of types) t.mark = T.marks.get(t.key);
    for (const r of rows) { r.typeMark = T.marks.get(typeKey(r)); r.unitMark = U.marks.get(r.unit); r.mark = mode === 'unit' ? r.unitMark : r.typeMark; }
    for (const r of rows) {
      const at = {mark: r.mark, openingId: r.openingId, levelId: r.levelId, rooms: r.rooms};
      if (r.hand === 'undeclared') issues.push({code: 'swing-undeclared', ...at});
      if (r.sameRoom) issues.push({code: 'same-room', ...at});
      if (r.kind === 'window' && !r.outside) issues.push({code: r.rooms[0] ? 'inner-window' : 'no-room', ...at});
      if (r.outside && !r.exteriorWall) issues.push({code: 'exterior-undeclared', ...at});
    }
    const added = mode === 'unit' ? U.added : T.added;
    return {mode, rows, types, issues, skipped, fixedAt: fixed?.at || null, pending: fixed ? added : [], store: at => ({v: 1, at, types: merged(fixed?.types, types.map(t => [t.key, t.mark])), units: merged(fixed?.units, rows.map(r => [r.unit, r.unitMark]))})};
  }
  const merged = (old, now) => [...new Map([...(old || []), ...now])];

  function placementIndex(g) {
    const m = new Map(), put = (id, rect) => { if (id && rect && rect.center) m.set(id, {center: rect.center, angle: rect.angle}); };
    for (const r of g.windows || []) put(r.openingId, r);
    for (const d of g.doors || []) put(d.id, d.rect);
    for (const s of g.slides || []) put(s.id, s.rect);
    for (const r of g.voids || []) put(r.openingId, r);
    return m;
  }

  function inside(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }


  return Object.freeze({FIELD, PREFIX, build, read, handOf});
});
