/* SCULPT PSC-58 · Dividir una estancia y separar zonas sin muro (planta abierta).
 * Principio del donante (pascalorg/editor@297a880: room-divide-session, separator-lines, nodes/separator,
 * absorb-wall-separators), sin copiar código: una línea entre dos puntos del contorno parte la estancia en dos;
 * el límite puede ser un TABIQUE nuevo o un SEPARADOR (límite sin muro, p. ej. salón y comedor); un muro levantado
 * encima de un separador lo absorbe.
 * El separador se guarda hoy en extensions['x-rubik-separadores'] (válido con el contrato actual, sin cambiarlo);
 * la alternativa de contrato (colección `separators`) queda propuesta en contract-proposal.json, NO aplicada.
 * Autoridades del producto: FloorPlanCore.validate (estricto) y guardSave, FloorPlanQuantities, FloorPlanFinishTakeoff,
 * FloorPlanTracing.warnings (W2/W3), FloorPlanLayoutReview y FloorPlanOpenings.spanSides.
 * Solo PROPONE: devuelve el proyecto siguiente y un informe; no escribe. UMD: window.RubikRoomDivideLab / module.exports. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.RubikRoomDivideLab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const EXT = 'x-rubik-separadores', WALL_MM = 100, MIN_PART_M2 = 1, MIN_PART_MM = 700, ON_EDGE_MM = 2;
  const BLOCKING = new Set(['solape', 'puerta', 'escalera']);
  const req = n => { try { return typeof require === 'function' ? require(n) : null; } catch { return null; } };
  const deps = d => ({
    Core: d?.Core || root.FloorPlanCore || req('../../../../js/project-core.js'),
    Quantities: d?.Quantities || root.FloorPlanQuantities || req('../../../../js/quantity-core.js'),
    Takeoff: d?.Takeoff || root.FloorPlanFinishTakeoff || req('../../../../js/finish-takeoff-core.js'),
    Tracing: d?.Tracing || root.FloorPlanTracing || req('../../../../js/tracing-core.js'),
    Review: d?.Review || root.FloorPlanLayoutReview || req('../../../../js/layout-review.js'),
    Openings: d?.Openings || root.FloorPlanOpenings || req('../../../../js/opening-edit.js')
  });
  const clone = v => JSON.parse(JSON.stringify(v));
  const sub = (a, b) => ({x: a.x - b.x, y: a.y - b.y}), dot = (a, b) => a.x * b.x + a.y * b.y, crs = (a, b) => a.x * b.y - a.y * b.x;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const area = poly => Math.abs(poly.reduce((s, p, i) => s + p.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * p.y, 0)) / 2;
  const inside = (poly, q) => { let yes = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) yes = !yes; } return yes; };
  const centroid = poly => { let a = 0, x = 0, y = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], c = p.x * q.y - q.x * p.y; a += c; x += (p.x + q.x) * c; y += (p.y + q.y) * c; }); return {x: x / (3 * a), y: y / (3 * a)}; };
  // Distancia de q al lado a→b y parámetro t de su proyección.
  const onSeg = (q, a, b) => { const d = sub(b, a), l2 = dot(d, d), t = l2 ? Math.max(0, Math.min(1, dot(sub(q, a), d) / l2)) : 0; return {t, dist: dist(q, {x: a.x + d.x * t, y: a.y + d.y * t})}; };
  const segCross = (a, b, c, d) => { const o = (p, q, r) => crs(sub(q, p), sub(r, p)); const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b); return d1 * d2 < 0 && d3 * d4 < 0; };
  const width = poly => { const xs = poly.map(q => q.x), ys = poly.map(q => q.y); return Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };
  const list = p => p.extensions?.[EXT]?.items || [];
  const setList = (p, items) => { p.extensions = p.extensions || {}; if (items.length) p.extensions[EXT] = {version: 1, items}; else delete p.extensions[EXT]; if (!Object.keys(p.extensions).length) delete p.extensions; };
  const nextId = (ids, base) => { let i = 1, id; do id = `${base}-${i++}`; while (ids.has(id)); return id; };

  const TEXT = {
    invalid_input: 'Indica una estancia, dos puntos de su contorno y si el límite es un tabique o un separador.',
    not_found: 'No se encuentra la estancia o el separador.',
    not_on_boundary: 'Los dos extremos de la línea deben estar sobre el contorno de la estancia.',
    cut_outside: 'La línea debe ir por dentro de la estancia, de un lado a otro, sin cruzar su contorno.',
    oblique_cut: 'Un tabique nuevo solo se traza en horizontal o en vertical en este laboratorio; un separador puede ir en cualquier dirección.',
    part_too_small: `Cada parte debe tener al menos ${MIN_PART_M2} m² y ${MIN_PART_MM} mm de ancho.`,
    wall_meets_opening: 'El tabique nuevo acabaría en medio de una puerta o ventana.',
    furniture_in_the_way: 'El tabique nuevo atravesaría un mueble.',
    new_conflict: 'La revisión de la distribución encuentra un conflicto nuevo.',
    unexplained_warning: 'El plano tendría un aviso nuevo que no explica ningún separador.',
    not_adjacent: 'Las dos zonas del separador ya no comparten ese lado: no se pueden unir.',
    invalid_result: 'El resultado no supera la validación del proyecto.'
  };
  const es = n => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',');
  const andList = l => l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
  // «la ventana de fachada de Salón», «la puerta entre Dormitorio 2 y Pasillo».
  function openingName(p, o, Openings) {
    const w = p.walls.find(x => x.id === o.wallId), s = Openings.spanSides(p, w, o.offsetMm, o.offsetMm + o.widthMm);
    const rooms = [s.left, s.right].filter(x => x.roomId).map(x => p.rooms.find(r => r.id === x.roomId)?.name || 'una estancia');
    const what = o.kind === 'door' ? 'la puerta' : o.kind === 'window' ? 'la ventana' : 'el hueco';
    return rooms.length === 2 ? `${what} entre ${rooms[0]} y ${rooms[1]}` : rooms.length === 1 ? `${what} de ${w.structure === 'exterior' ? 'fachada de ' : ''}${rooms[0]}` : what;
  }
  const fail = (code, message, detail = null) => ({ok: false, code, message: message || TEXT[code], detail});

  // Parte un polígono simple por la cuerda from→to (ambos sobre el contorno). Devuelve [A, B] o null.
  function split(poly, from, to) {
    const where = q => { for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], s = onSeg(q, a, b); if (s.dist <= ON_EDGE_MM) return {i, t: s.t}; } return null; };
    const A = where(from), B = where(to); if (!A || !B) return null;
    const ring = (s, e, P, Q) => { const out = [P]; let i = s.i; if (!(s.i === e.i && e.t > s.t)) { for (;;) { i = (i + 1) % poly.length; out.push(poly[i]); if (i === e.i) break; } } out.push(Q); return out; };
    const clean = r => r.filter((q, k) => k === 0 || dist(q, r[k - 1]) > 0.5).filter((q, k, arr) => !(k === arr.length - 1 && dist(q, arr[0]) <= 0.5));
    return [clean(ring(A, B, from, to)), clean(ring(B, A, to, from))];
  }
  const round = poly => poly.map(q => ({x: Math.round(q.x), y: Math.round(q.y)}));
  // Conserva el punto de partida del contorno original cuando sigue existiendo (deshacer exacto, diferencias legibles).
  const startAt = (poly, first) => { const i = poly.findIndex(q => q.x === first.x && q.y === first.y); return i > 0 ? [...poly.slice(i), ...poly.slice(0, i)] : poly; };

  function check(project, next, {explainedRooms = new Set(), explainedObjects = new Set(), d} = {}) {
    const {Core, Tracing, Review} = deps(d);
    try { Core.validate(next, {strict: true}); } catch (e) { return fail('invalid_result', null, {error: e.message}); }
    const k = x => x.code + ':' + x.id, was = new Set(Tracing.warnings(project).map(k));
    const fresh = Tracing.warnings(next).filter(x => ['W2', 'W3'].includes(x.code) && !was.has(k(x)));
    const unexplained = fresh.filter(x => !(x.code === 'W2' && explainedRooms.has(x.id)) && !(x.code === 'W3' && explainedObjects.has(x.id)));
    if (unexplained.length) { const o = next.objects.find(x => x.id === unexplained[0].id);
      return unexplained[0].code === 'W3' && o ? fail('furniture_in_the_way', `${o.name || 'Un mueble'} quedaría atravesado por el tabique o fuera de su estancia.`, {warnings: unexplained}) : fail('unexplained_warning', null, {warnings: unexplained}); }
    const fk = f => f.code + ':' + [...(f.objects || [])].sort().join('|'), had = new Set(Review.review(project).findings.filter(f => BLOCKING.has(f.code)).map(fk));
    const c = Review.review(next).findings.find(f => BLOCKING.has(f.code) && !had.has(fk(f)));
    if (c) return fail('new_conflict', null, {finding: {code: c.code, objects: c.objects}});
    const g = Core.guardSave ? Core.guardSave(project, next, {}) : {ok: true};
    if (g && g.ok === false) return fail('invalid_result', g.message || null, {guard: g});
    return {ok: true, explained: fresh.map(x => x.id)};
  }

  /** Divide `roomId` por la línea from→to. mode 'separator' (sin muro) o 'wall' (tabique nuevo de 100 mm). */
  function divide(project, roomId, {from, to, mode = 'separator', name = '', family = 'unspecified'} = {}, d) {
    const {Quantities: Q, Openings} = deps(d);
    if (!from || !to || !['separator', 'wall'].includes(mode) || ![from.x, from.y, to.x, to.y].every(Number.isFinite) || dist(from, to) < 1) return fail('invalid_input');
    const room = project.rooms.find(r => r.id === roomId); if (!room) return fail('not_found');
    const poly = room.polygon, on = q => poly.some((a, i) => onSeg(q, a, poly[(i + 1) % poly.length]).dist <= ON_EDGE_MM);
    if (!on(from) || !on(to)) return fail('not_on_boundary');
    const mid = {x: (from.x + to.x) / 2, y: (from.y + to.y) / 2};
    if (on(mid) || !inside(poly, mid) || poly.some((a, i) => segCross(from, to, a, poly[(i + 1) % poly.length]))) return fail('cut_outside');
    const axis = Math.abs(from.x - to.x) < 0.5 ? 'x' : Math.abs(from.y - to.y) < 0.5 ? 'y' : null; // x: línea vertical
    if (mode === 'wall' && !axis) return fail('oblique_cut');
    let parts = split(poly, from, to); if (!parts) return fail('not_on_boundary');
    // Con tabique, cada parte llega a SU cara del tabique (mitad del grosor a cada lado).
    if (mode === 'wall') { const h = WALL_MM / 2, key = axis === 'x' ? 'x' : 'y', at = from[key];
      parts = parts.map(P => { const c = centroid(P), s = Math.sign(c[key] - at); return P.map(q => Math.abs(q[key] - at) < 0.5 ? {...q, [key]: at + s * h} : q); }); }
    parts = parts.map(P => startAt(round(P), poly[0]));
    const small = parts.find(P => area(P) / 1e6 < MIN_PART_M2 || width(P) < MIN_PART_MM);
    if (small) return fail('part_too_small', `La zona más pequeña tendría ${es(width(small) / 1000)} m de ancho y ${es(area(small) / 1e6)} m²; cada parte necesita al menos ${es(MIN_PART_MM / 1000)} m de ancho y ${MIN_PART_M2} m².`, {areaM2: +(area(small) / 1e6).toFixed(2), widthMm: width(small)});
    // La parte mayor conserva la estancia (id, nombre, uso, suelo); la otra es nueva.
    const [keep, fresh] = area(parts[0]) >= area(parts[1]) ? parts : [parts[1], parts[0]];
    const next = clone(project), ids = new Set(project.rooms.map(r => r.id)), newId = nextId(ids, roomId);
    const kept = next.rooms.find(r => r.id === roomId); kept.polygon = keep;
    const names = new Set(project.rooms.map(r => r.name)); let auto = 2; while (names.has(`${room.name || 'Estancia'} ${auto}`)) auto++;
    const created = {...clone(room), id: newId, name: name.trim() || `${room.name || 'Estancia'} ${auto}`, family, polygon: fresh, source: {method: 'manual', review: 'confirmed'}};
    next.rooms.splice(next.rooms.indexOf(kept) + 1, 0, created);
    // Los muebles van a la parte donde cae su centro; los que quedan a caballo se dicen.
    const moved = [], straddling = [];
    for (const o of next.objects) {
      if (o.roomId !== roomId && !(o.roomId === undefined && inside(poly, o.position))) continue;
      const target = inside(fresh, o.position) ? newId : roomId;
      if (o.roomId !== undefined && o.roomId !== target) { o.roomId = target; moved.push(o.id); }
      const hw = o.size.widthMm / 2, hd = o.size.depthMm / 2, a = (o.rotationDeg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      const fp = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({x: o.position.x + x * hw * c - y * hd * s, y: o.position.y + x * hw * s + y * hd * c}));
      if (fp.some((q, i) => segCross(from, to, q, fp[(i + 1) % 4]))) straddling.push(o.id);
    }
    const notes = [];
    let separator = null, wall = null;
    if (mode === 'separator') {
      const items = list(next), sid = nextId(new Set(items.map(x => x.id)), 'sep');
      separator = {id: sid, start: {x: Math.round(from.x), y: Math.round(from.y)}, end: {x: Math.round(to.x), y: Math.round(to.y)}, rooms: [roomId, newId]};
      // Los separadores que delimitaban la estancia partida siguen siendo de la parte que los toca.
      for (const it of items) if (it.rooms.includes(roomId)) { const m = {x: (it.start.x + it.end.x) / 2, y: (it.start.y + it.end.y) / 2};
        if (fresh.some((a, i) => onSeg(m, a, fresh[(i + 1) % fresh.length]).dist <= ON_EDGE_MM)) it.rooms = it.rooms.map(r => r === roomId ? newId : r); }
      setList(next, [...items, separator]);
      for (const id of straddling) notes.push(`${next.objects.find(o => o.id === id).name} queda a caballo entre las dos zonas; cuenta en ${next.rooms.find(r => r.id === next.objects.find(o => o.id === id).roomId).name}.`);
    } else {
      // El tabique llega al eje de los muros en que se apoya (encuentro en T).
      const segs = Q.room(project, roomId)?.wallFaces?.segments || [], hostAt = q => { for (const s of segs) { const w = project.walls.find(x => x.id === s.wallId), r = onSeg(q, w.start, w.end); if (r.dist <= w.thicknessMm / 2 + ON_EDGE_MM) return w; } return null; };
      const hf = hostAt(from), ht = hostAt(to), u = {x: (to.x - from.x) / dist(from, to), y: (to.y - from.y) / dist(from, to)};
      const A = hf ? {x: from.x - u.x * hf.thicknessMm / 2, y: from.y - u.y * hf.thicknessMm / 2} : from, B = ht ? {x: to.x + u.x * ht.thicknessMm / 2, y: to.y + u.y * ht.thicknessMm / 2} : to;
      for (const [E, host] of [[A, hf], [B, ht]]) if (host) { const L = dist(host.start, host.end), t = onSeg(E, host.start, host.end).t * L;
        const hit = project.openings.find(o => o.wallId === host.id && t > o.offsetMm - WALL_MM / 2 && t < o.offsetMm + o.widthMm + WALL_MM / 2);
        if (hit) return fail('wall_meets_opening', `El tabique nuevo acabaría en medio de ${openingName(project, hit, Openings)}.`, {openingId: hit.id}); }
      const wid = nextId(new Set(project.walls.map(w => w.id)), `wal_${roomId.replace(/^rom_/, '')}`);
      if (straddling.length) return fail('furniture_in_the_way', `El tabique nuevo atravesaría ${andList(straddling.map(id => next.objects.find(o => o.id === id).name))}.`, {objects: straddling});
      wall = {id: wid, start: {x: Math.round(A.x), y: Math.round(A.y)}, end: {x: Math.round(B.x), y: Math.round(B.y)}, thicknessMm: WALL_MM, heightMm: Math.max(...project.walls.filter(w => w.status !== 'demolished').map(w => w.heightMm)), structure: 'partition', status: 'new', source: {method: 'manual', review: 'confirmed'}};
      const paint = project.walls.find(w => w.surfaceMaterialId)?.surfaceMaterialId; if (paint) wall.surfaceMaterialId = paint;
      next.walls.push(wall);
    }
    // ¿La parte nueva tiene por dónde entrar?
    const doorTo = id => next.openings.some(o => { if (o.kind !== 'door' && o.kind !== 'opening') return false; const w = next.walls.find(x => x.id === o.wallId); if (!w) return false; const s = Openings.spanSides(next, w, o.offsetMm, o.offsetMm + o.widthMm); return s.left.roomId === id || s.right.roomId === id; });
    if (mode === 'wall' && !doorTo(newId)) notes.push(`${created.name} no tiene puerta: el tabique la deja cerrada.`);
    if (mode === 'wall' && !doorTo(roomId)) notes.push(`${kept.name} no tiene puerta: el tabique la deja cerrada.`);
    // Con separador, un mueble a caballo entre zonas es normal en planta abierta (no hay muro que lo corte); con tabique, no.
    const verdict = check(project, next, {explainedRooms: mode === 'separator' ? new Set([roomId, newId]) : new Set(), explainedObjects: new Set(mode === 'separator' ? straddling : []), d});
    if (!verdict.ok) return verdict;
    return {ok: true, next, report: {format: 'rubik-sota.room-divide', version: '0.1.0', mode, roomId, newRoomId: newId,
      areasM2: [+(area(keep) / 1e6).toFixed(2), +(area(fresh) / 1e6).toFixed(2)], objectsReassigned: moved, straddling, separator, wall, notes, explainedW2: verdict.explained}};
  }

  /** Une las dos zonas de un separador en una sola estancia (la primera conserva su identidad). */
  function join(project, separatorId, d) {
    const sep = list(project).find(x => x.id === separatorId); if (!sep) return fail('not_found');
    const [aId, bId] = sep.rooms, a = project.rooms.find(r => r.id === aId), b = project.rooms.find(r => r.id === bId);
    if (!a || !b) return fail('not_adjacent');
    // Unión de dos polígonos que comparten exactamente el lado del separador: se recorre A sin ese lado y luego B.
    const edgeIndex = P => P.findIndex((q, i) => { const r = P[(i + 1) % P.length]; return (dist(q, sep.start) < 1 && dist(r, sep.end) < 1) || (dist(q, sep.end) < 1 && dist(r, sep.start) < 1); });
    const ia = edgeIndex(a.polygon), ib = edgeIndex(b.polygon); if (ia < 0 || ib < 0) return fail('not_adjacent');
    const walk = (P, i) => { const out = []; for (let k = 1; k < P.length; k++) out.push(P[(i + 1 + k - 1) % P.length]); return out; };
    let ring = [...walk(a.polygon, ia), ...walk(b.polygon, ib)];
    ring = ring.filter((q, k) => dist(q, ring[(k + ring.length - 1) % ring.length]) > 0.5);
    ring = ring.filter((q, k) => { const p = ring[(k + ring.length - 1) % ring.length], r = ring[(k + 1) % ring.length]; return Math.abs(crs(sub(q, p), sub(r, q))) > 0.5; }); // sin vértices alineados
    const next = clone(project);
    next.rooms.find(r => r.id === aId).polygon = startAt(startAt(round(ring), b.polygon[0]), a.polygon[0]);
    next.rooms = next.rooms.filter(r => r.id !== bId);
    for (const o of next.objects) if (o.roomId === bId) o.roomId = aId;
    setList(next, list(next).filter(x => x.id !== separatorId).map(x => ({...x, rooms: x.rooms.map(r => r === bId ? aId : r)})));
    const others = new Set(list(next).flatMap(x => x.rooms));
    const verdict = check(project, next, {explainedRooms: others, d}); if (!verdict.ok) return verdict;
    return {ok: true, next, report: {format: 'rubik-sota.room-join', version: '0.1.0', kept: aId, removed: bId, areaM2: +(area(ring) / 1e6).toFixed(2)}};
  }

  /** Absorbe los separadores que un muro activo cubre (regla del donante: un muro encima de un separador lo sustituye). */
  function absorb(project) {
    const walls = project.walls.filter(w => w.status !== 'demolished'), next = clone(project), out = [], changed = [];
    for (const s of list(project)) {
      const L = dist(s.start, s.end), u = {x: (s.end.x - s.start.x) / L, y: (s.end.y - s.start.y) / L}; let ranges = [[0, L]];
      for (const w of walls) {
        const off = q => Math.abs(crs(u, sub(q, s.start)));
        if (off(w.start) > w.thicknessMm / 2 + ON_EDGE_MM || off(w.end) > w.thicknessMm / 2 + ON_EDGE_MM) continue;
        const ts = [w.start, w.end].map(q => dot(sub(q, s.start), u)), lo = Math.min(...ts), hi = Math.max(...ts);
        ranges = ranges.flatMap(([a, b]) => hi <= a || lo >= b ? [[a, b]] : [...(lo > a ? [[a, lo]] : []), ...(hi < b ? [[hi, b]] : [])]);
      }
      if (ranges.length === 1 && ranges[0][0] === 0 && ranges[0][1] === L) { out.push(s); continue; }
      changed.push(s.id);
      ranges.filter(([a, b]) => b - a >= 1).forEach(([a, b], i) => out.push({...s, id: i ? `${s.id}-${i + 1}` : s.id, start: {x: Math.round(s.start.x + u.x * a), y: Math.round(s.start.y + u.y * a)}, end: {x: Math.round(s.start.x + u.x * b), y: Math.round(s.start.y + u.y * b)}}));
    }
    setList(next, out);
    return {next, changed};
  }

  /** Convierte un separador en tabique («cerrar la cocina»): las dos zonas conservan su identidad, uso y muebles;
   *  cada una llega a su cara del tabique nuevo. Compone join + divide(wall) y la regla de absorción. */
  function toWall(project, separatorId, d) {
    const sep = list(project).find(x => x.id === separatorId); if (!sep) return fail('not_found');
    const [aId, bId] = sep.rooms, a0 = project.rooms.find(r => r.id === aId), b0 = project.rooms.find(r => r.id === bId);
    const j = join(project, separatorId, d); if (!j.ok) return j;
    const r = divide(j.next, aId, {from: sep.start, to: sep.end, mode: 'wall', name: b0.name, family: b0.family}, d);
    if (!r.ok) return r;
    const next = r.next, ra = next.rooms.find(x => x.id === aId), rn = next.rooms.find(x => x.id === r.report.newRoomId);
    // La parte que contiene el centro de la zona A original es A; la otra recupera la identidad de B.
    const aPart = inside(ra.polygon, centroid(a0.polygon)) ? ra : rn, bPart = aPart === ra ? rn : ra, polys = {a: aPart.polygon, b: bPart.polygon};
    const ia = next.rooms.indexOf(ra);
    next.rooms = next.rooms.filter(x => x !== ra && x !== rn);
    next.rooms.splice(ia, 0, {...clone(a0), polygon: polys.a});
    next.rooms.splice(project.rooms.findIndex(x => x.id === bId) > project.rooms.findIndex(x => x.id === aId) ? ia + 1 : ia, 0, {...clone(b0), polygon: polys.b});
    for (const o of next.objects) { const was = project.objects.find(x => x.id === o.id); if (was && (was.roomId === aId || was.roomId === bId)) o.roomId = inside(polys.a, o.position) ? aId : bId; }
    // Nada debe quedar de separador encima del muro nuevo.
    const left = absorb(next); if (list(left.next).some(x => x.id === separatorId)) return fail('invalid_result');
    const verdict = check(project, left.next, {explainedRooms: new Set(list(left.next).flatMap(x => x.rooms)), d}); if (!verdict.ok) return verdict;
    return {ok: true, next: left.next, report: {format: 'rubik-sota.separator-to-wall', version: '0.1.0', separatorId, rooms: [aId, bId], wall: r.report.wall,
      areasM2: [+(area(polys.a) / 1e6).toFixed(2), +(area(polys.b) / 1e6).toFixed(2)], notes: r.report.notes}};
  }

  /** Revisa los separadores guardados. El producto aún no los conoce: si alguien borra una zona o mueve un muro desde
   *  el editor, el separador puede quedar huérfano o fuera de sitio. Devuelve los problemas; no corrige nada. */
  function audit(project) {
    const ext = project.extensions?.[EXT], out = [];
    if (ext === undefined) return {ok: true, problems: out};
    if (!ext || ext.version !== 1 || !Array.isArray(ext.items)) return {ok: false, problems: [{code: 'bad_extension', message: 'El bloque de separadores no tiene el formato esperado (version 1, items).'}]};
    const seen = new Set();
    for (const s of ext.items) {
      const bad = (code, message) => out.push({code, id: s?.id ?? null, message});
      if (!s || typeof s.id !== 'string' || !/^sep-[0-9]+(-[0-9]+)?$/.test(s.id) || seen.has(s.id)) { bad('bad_item', 'Separador sin identificador válido o repetido.'); continue; }
      seen.add(s.id);
      if (![s.start, s.end].every(q => q && Number.isInteger(q.x) && Number.isInteger(q.y)) || dist(s.start, s.end) < 1) { bad('bad_item', 'Extremos del separador no válidos.'); continue; }
      if (!Array.isArray(s.rooms) || s.rooms.length !== 2 || s.rooms[0] === s.rooms[1]) { bad('bad_item', 'Un separador une exactamente dos zonas distintas.'); continue; }
      const rs = s.rooms.map(id => project.rooms.find(r => r.id === id));
      if (rs.some(r => !r)) { bad('room_missing', 'Una de las dos zonas ya no existe.'); continue; }
      const onEdge = r => [s.start, s.end, {x: (s.start.x + s.end.x) / 2, y: (s.start.y + s.end.y) / 2}].every(q => r.polygon.some((a, i) => onSeg(q, a, r.polygon[(i + 1) % r.polygon.length]).dist <= ON_EDGE_MM));
      if (!rs.every(onEdge)) bad('not_on_shared_edge', `El separador ya no está en el lado común de ${rs.map(r => r.name).join(' y ')}.`);
    }
    return {ok: !out.length, problems: out};
  }

  // Lado común de dos estancias (tramos colineales que se solapan), unido en tramos continuos.
  function sharedEdges(A, B) {
    const segs = [];
    for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length], L = dist(a, b); if (L < 1) continue; const u = {x: (b.x - a.x) / L, y: (b.y - a.y) / L};
      for (let j = 0; j < B.length; j++) { const c = B[j], e = B[(j + 1) % B.length];
        if ([c, e].some(q => Math.abs(crs(u, sub(q, a))) > ON_EDGE_MM)) continue;
        const ts = [c, e].map(q => dot(sub(q, a), u)), lo = Math.max(0, Math.min(...ts)), hi = Math.min(L, Math.max(...ts));
        if (hi - lo > 1) segs.push({start: {x: Math.round(a.x + u.x * lo), y: Math.round(a.y + u.y * lo)}, end: {x: Math.round(a.x + u.x * hi), y: Math.round(a.y + u.y * hi)}}); } }
    for (let k = 0; k < segs.length; k++) for (let m = k + 1; m < segs.length; m++) { const s = segs[k], q = segs[m];
      const join2 = [[s.end, q.start, s.start, q.end], [s.start, q.end, q.start, s.end], [s.end, q.end, s.start, q.start], [s.start, q.start, s.end, q.end]].find(([x, y]) => dist(x, y) < 1);
      if (join2 && Math.abs(crs(sub(s.end, s.start), sub(q.end, q.start))) < 1e-6 * dist(s.start, s.end) * dist(q.start, q.end) + 1) { segs[k] = {start: join2[2], end: join2[3]}; segs.splice(m, 1); m = k; } }
    return segs;
  }

  /** Recoloca cada separador en el lado común actual de sus dos zonas (las estancias mandan; el separador solo
   *  marca que ese lado no tiene muro). Lo que no se puede recolocar se informa y no se toca. */
  function reconcile(project) {
    const next = clone(project), fixed = [], problems = [];
    const items = list(next).map(s => {
      const [a, b] = s.rooms.map(id => next.rooms.find(r => r.id === id));
      if (!a || !b) { problems.push({code: 'room_missing', id: s.id}); return s; }
      const e = sharedEdges(a.polygon, b.polygon);
      if (e.length !== 1) { problems.push({code: e.length ? 'several_shared_edges' : 'not_adjacent', id: s.id}); return s; }
      const sameDir = dot(sub(e[0].end, e[0].start), sub(s.end, s.start)) >= 0, g = sameDir ? e[0] : {start: e[0].end, end: e[0].start};
      if (same(g.start, s.start) && same(g.end, s.end)) return s;
      fixed.push(s.id); return {...s, start: g.start, end: g.end};
    });
    setList(next, items);
    return {next: fixed.length ? next : project, fixed, problems};
  }

  /** Lote para la escritura protegida (PSC-41): altas, actualizaciones completas y bajas en orden estable.
   *  PSC-41 no escribe `extensions`: el bloque de separadores va aparte (`extension`) y lo aplica quien llama. */
  function toBatch(before, next, title = 'Dividir una estancia') {
    // Altas y cambios primero (muros → muebles); las bajas al final y al revés, para no borrar nada que siga en uso.
    const ops = [], C = ['walls', 'openings', 'rooms', 'objects'];
    for (const collection of C) next[collection].forEach((item, at) => { const a = before[collection].find(x => x.id === item.id);
      if (!a) ops.push({op: 'create', collection, item: clone(item), at}); else if (!same(a, item)) ops.push({op: 'update', collection, id: item.id, data: clone(item), replace: true}); });
    for (const collection of [...C].reverse()) for (const item of before[collection]) if (!next[collection].some(x => x.id === item.id)) ops.push({op: 'delete', collection, id: item.id});
    const was = before.extensions?.[EXT] ?? null, now = next.extensions?.[EXT] ?? null;
    return {title, ops, extension: same(was, now) ? null : {key: EXT, value: clone(now)}};
  }
  const withExtension = (project, ext) => { const p = clone(project); if (ext) setList(p, ext.value ? ext.value.items : []); return p; };

  /** Mediciones de una estancia con separadores: lo que dice el producto y lo que es límite sin muro. */
  function measure(project, roomId, d) {
    const {Quantities: Q, Takeoff} = deps(d), q = Q.room(project, roomId), t = Takeoff.calculate(project).rooms.find(r => r.roomId === roomId);
    const sepM = list(project).filter(s => s.rooms.includes(roomId)).reduce((s, x) => s + dist(x.start, x.end), 0) / 1000;
    return {roomId, floorM2: q.floor.areaM2, perimeterM: +q.perimeter.lengthM.toFixed(2), wallBoundM: q.wallFaces.matchedBoundaryM, separatorM: +sepM.toFixed(2),
      unexplainedM: +Math.max(0, q.wallFaces.missingBoundaryM - sepM).toFixed(2), wallAssociation: q.wallFaces.associationComplete ? 'completa' : 'incompleta',
      skirtingNetM: t?.netM == null ? null : +t.netM.toFixed(2), skirtingGrossM: t?.grossM == null ? null : +t.grossM.toFixed(2)};
  }

  return Object.freeze({VERSION: '0.1.0', EXT, CODES: Object.freeze(Object.keys(TEXT)), divide, join, toWall, absorb, audit, reconcile, sharedEdges, measure, toBatch, withExtension, separators: list, split});
});
