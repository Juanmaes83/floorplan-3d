/* SCULPT PSC-57 · Mover una estancia arrastrándola: sus muros compartidos la acompañan y el resto del plano se adapta.
 * Principio del donante (pascalorg/editor@297a880, room-transform-session / room-push-dimensions / move-plan), sin copiar
 * código: mover una estancia es desplazar las caras que la delimitan, conservando la topología, y medir en vivo cómo
 * cambian las estancias vecinas. Aquí se reimplementa sobre FloorPlanProjectV1 componiendo autoridades del producto:
 *  - RubikWallMove.plan (M08): desplaza cada muro con su contexto (muros que acometen, contornos, huecos, muebles apoyados);
 *  - FloorPlanQuantities.room: qué caras de muro delimitan la estancia;
 *  - FloorPlanOpenings.spanSides: a qué estancias abre cada hueco antes y después;
 *  - FloorPlanCore.validate (estricto), FloorPlanTracing.warnings (W2/W3) y FloorPlanLayoutReview (solapes, puertas).
 * Solo PROPONE: devuelve el proyecto siguiente, un informe y un lote para la escritura protegida (PSC-41). No escribe.
 * UMD: window.RubikRoomMoveLab / module.exports. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.RubikRoomMoveLab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const MAX_MM = 5000, AXIS_SIN = 1e-6;
  const BLOCKING = new Set(['solape', 'puerta', 'escalera']);
  const req = n => { try { return typeof require === 'function' ? require(n) : null; } catch { return null; } };
  const deps = d => ({
    Core: d?.Core || root.FloorPlanCore || req('../../../../js/project-core.js'),
    Moves: d?.Moves || root.RubikWallMove || req('../../../../js/wall-move-core.js'),
    Openings: d?.Openings || root.FloorPlanOpenings || req('../../../../js/opening-edit.js'),
    Quantities: d?.Quantities || root.FloorPlanQuantities || req('../../../../js/quantity-core.js'),
    Tracing: d?.Tracing || root.FloorPlanTracing || req('../../../../js/tracing-core.js'),
    Review: d?.Review || root.FloorPlanLayoutReview || req('../../../../js/layout-review.js')
  });
  const clone = v => JSON.parse(JSON.stringify(v));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const structural = w => w.structure === 'load-bearing' || w.structure === 'exterior';
  const area = poly => Math.abs(poly.reduce((s, p, i) => s + p.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * p.y, 0)) / 2;
  const box = poly => { const xs = poly.map(q => q.x), ys = poly.map(q => q.y); return {x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys)}; };
  const inside = (poly, q) => { let yes = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) yes = !yes; } return yes; };
  const wallLen = w => Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y);
  const unitOf = w => { const L = wallLen(w); return {x: (w.end.x - w.start.x) / L, y: (w.end.y - w.start.y) / L}; };

  const TEXT = {
    invalid_input: 'Indica una estancia y un desplazamiento entero, distinto de cero y de como mucho 5 m en cada eje.',
    not_found: 'No se encuentra la estancia.',
    room_not_bounded: 'La estancia no está cerrada por muros: no se sabe qué caras arrastrar.',
    oblique_wall: 'Algún lado de la estancia no es horizontal ni vertical: este movimiento solo admite estancias con lados rectos en los dos ejes.',
    structural: 'Habría que mover un muro de carga o de fachada. Solo se mueven estancias entre tabiques en ese sentido.',
    room_deformed: 'La estancia no conservaría su forma al moverla.',
    opening_changes_room: 'Un hueco pasaría a abrir a otra estancia.',
    facade_opening: 'Habría que deslizar una puerta o ventana de fachada: eso cambia la fachada y no se hace al mover una estancia.',
    wall_meets_opening: 'Un tabique acabaría en medio de una puerta o ventana.',
    new_warning: 'El plano tendría un aviso nuevo de contorno o de mueble.',
    new_conflict: 'La revisión de la distribución encuentra un conflicto nuevo.',
    invalid_result: 'El resultado no supera la validación del proyecto.'
  };
  const fail = (code, message, detail = null) => ({ok: false, code, message: message || TEXT[code] || code, detail});

  // Caras que delimitan la estancia según la autoridad de mediciones, agrupadas por tramo colineal de muro.
  function boundary(p, roomId, d) {
    const {Quantities: Q, Moves} = deps(d);
    const q = Q.room(p, roomId);
    if (!q?.wallFaces?.associationComplete) return null;
    const runs = new Map();
    for (const s of q.wallFaces.segments || []) {
      const w = p.walls.find(x => x.id === s.wallId), u = unitOf(w);
      const axis = Math.abs(u.x) < AXIS_SIN ? 'x' : Math.abs(u.y) < AXIS_SIN ? 'y' : null; // eje en que se MUEVE la cara
      const r = Moves.run(p, s.wallId), key = [...r.ids].sort().join('+');
      if (!runs.has(key)) runs.set(key, {key, wallId: s.wallId, ids: r.ids, axis, at: axis === 'x' ? w.start.x : axis === 'y' ? w.start.y : null, n: r.n, walls: r.walls});
    }
    return [...runs.values()];
  }

  // Huecos y a qué estancias abren (misma regla que «Abre hacia»).
  function opensTo(p, d) {
    const {Openings} = deps(d), out = {};
    for (const o of p.openings) { const w = p.walls.find(x => x.id === o.wallId); if (!w || w.status === 'demolished') continue; const s = Openings.spanSides(p, w, o.offsetMm, o.offsetMm + o.widthMm); out[o.id] = [s.left.roomId, s.right.roomId].sort().join('|'); if (s.left.reason === 'mixed' || s.right.reason === 'mixed') out[o.id] += '|~'; }
    return out;
  }
  // Nombres para las personas: «la puerta del Baño», «la ventana del Dormitorio 2», «el tabique entre Baño y Dormitorio 2».
  const KIND = {door: ['la puerta', 'La puerta'], window: ['la ventana', 'La ventana']};
  function openingName(p, o, rooms, upper = false) {
    const k = (KIND[o.kind] || ['el hueco', 'El hueco'])[upper ? 1 : 0], w = p.walls.find(x => x.id === o.wallId), facade = w && structural(w) ? ' de fachada' : '';
    const named = String(rooms).split('|').filter(x => x && x !== '~').map(id => p.rooms.find(r => r.id === id)?.name).filter(Boolean);
    return named.length === 1 ? `${k}${facade} que da a ${named[0]}` : named.length === 2 ? `${k}${facade} entre ${named[0]} y ${named[1]}` : k + facade;
  }
  const dirName = (axis, delta) => axis === 'x' ? (delta > 0 ? 'a la derecha' : 'a la izquierda') : (delta > 0 ? 'hacia abajo' : 'hacia arriba');
  // Lado de la estancia en el plano (y hacia abajo): arriba, abajo, izquierda o derecha.
  function sideName(face, room) { const b = box(room.polygon); return face.axis === 'y' ? (face.at < (b.y0 + b.y1) / 2 ? 'por arriba' : 'por abajo') : (face.at < (b.x0 + b.x1) / 2 ? 'por la izquierda' : 'por la derecha'); }
  function wallName(p, w, d) {
    const {Openings} = deps(d), s = Openings.spanSides(p, w, 0, wallLen(w)), a = s.left.name, b = s.right.name;
    return a && b ? `el tabique entre ${a} y ${b}` : a || b ? `el tabique de ${a || b}` : 'un tabique';
  }

  function plan(project, roomId, {dx = 0, dy = 0, carryOpenings = false} = {}, d) {
    const {Core, Moves, Openings, Tracing, Review} = deps(d);
    if (![dx, dy].every(Number.isInteger) || (!dx && !dy) || Math.abs(dx) > MAX_MM || Math.abs(dy) > MAX_MM) return fail('invalid_input');
    const room0 = project.rooms.find(r => r.id === roomId);
    if (!room0) return fail('not_found');
    const runs = boundary(project, roomId, d);
    if (!runs) return fail('room_not_bounded');
    if (runs.some(r => !r.axis)) return fail('oblique_wall');
    const name = r => r?.name || 'la estancia';
    let next = clone(project);
    const steps = [], movedWalls = [], wallReports = [];
    // Por eje: primero la cara que va delante (así nunca cruza a la que la sigue), después las demás.
    for (const [axis, delta] of [['x', dx], ['y', dy]]) {
      if (!delta) continue;
      const faces = runs.filter(r => r.axis === axis).sort((a, b) => delta > 0 ? b.at - a.at : a.at - b.at);
      const blocked = faces.find(r => r.walls.some(structural));
      if (blocked) return fail('structural', `Para mover ${name(room0)} ${Math.abs(delta)} mm ${dirName(axis, delta)} habría que mover el muro ${blocked.walls.some(w => w.structure === 'exterior') ? 'de fachada' : 'de carga'} que cierra ${name(room0)} ${sideName(blocked, room0)}. En ese sentido solo se mueven estancias entre tabiques.`, {walls: blocked.ids});
      for (const f of faces) {
        const off = delta * Math.sign(axis === 'x' ? f.n.x : f.n.y), r = Moves.plan(next, f.wallId, off);
        if (!r.ok) return fail(r.code, `Al mover ${name(room0)} ${Math.abs(delta)} mm ${dirName(axis, delta)}: ${r.message.charAt(0).toLowerCase() + r.message.slice(1)}`, {wallId: f.wallId, step: steps.length, ...(r.detail || {})});
        next = r.next; steps.push({wallId: f.wallId, run: f.ids, axis, offsetMm: delta}); movedWalls.push(...f.ids); wallReports.push(r.report);
      }
    }
    // La estancia se traslada entera: su contorno debe ser el de antes desplazado (si no, se deformaría).
    const room1 = next.rooms.find(r => r.id === roomId), expected = room0.polygon.map(q => ({x: q.x + dx, y: q.y + dy}));
    if (!same(room1.polygon, expected)) return fail('room_deformed', null, {expected, got: room1.polygon});
    // Sus muebles la acompañan exactamente; los de otras estancias apoyados en una cara movida ya los ha llevado su muro.
    const own = project.objects.filter(o => o.roomId === roomId || (!o.roomId && o.position && inside(room0.polygon, o.position)));
    for (const o of own) { const t = next.objects.find(x => x.id === o.id); t.position = {x: o.position.x + dx, y: o.position.y + dy}; }
    // Huecos de la estancia en las caras que solo se alargan o acortan (paralelas al movimiento).
    const parallel = runs.filter(r => (r.axis === 'x' && dy && !dx) || (r.axis === 'y' && dx && !dy));
    const before = opensTo(project, d), carried = [];
    if (carryOpenings) for (const f of parallel) for (const o of next.openings.filter(o => f.ids.includes(o.wallId))) {
      if (!String(before[o.id]).split('|').includes(roomId)) continue; // solo los huecos de esta estancia
      const w = next.walls.find(x => x.id === o.wallId), u = unitOf(w), along = Math.round(dx * u.x + dy * u.y);
      const keeps = (() => { const s = Openings.spanSides(next, w, o.offsetMm, o.offsetMm + o.widthMm); return [s.left.roomId, s.right.roomId].sort().join('|') === before[o.id]; })();
      if (keeps || !along) continue;
      if (structural(w)) return fail('facade_opening', `Habría que deslizar ${openingName(project, o, before[o.id])}: eso cambia la fachada y no se hace al mover una estancia.`, {openingId: o.id, wallId: w.id});
      const prev = clone(next); o.offsetMm += along; carried.push({id: o.id, alongMm: along});
      const problems = Openings.guard(prev, next, o.id);
      if (problems.length) return fail('opening_changes_room', `${openingName(project, o, before[o.id], true)} no cabe en su nuevo sitio: ${problems[0].code === 'overlap' ? 'se solaparía con otro hueco' : 'se saldría del muro'}.`, {openingId: o.id, problem: problems[0].code});
    }
    // Ningún hueco pasa a abrir a otra estancia (ni el propio que se queda atrás, ni el de una vecina que se tragaría).
    const after = opensTo(next, d);
    for (const id of Object.keys(before)) if (before[id] !== after[id]) {
      const o = next.openings.find(x => x.id === id), names = s => s.split('|').filter(Boolean).map(rid => name(next.rooms.find(r => r.id === rid))).join(' y ') || 'ninguna estancia';
      const tip = parallel.some(f => f.ids.includes(o.wallId)) && !carryOpenings && String(before[id]).split('|').includes(roomId) ? ' Puedes llevarla con la estancia.' : '';
      const where = after[id].endsWith('~') ? 'quedaría a caballo entre dos estancias' : `pasaría a abrir a ${names(after[id])}`;
      return fail('opening_changes_room', `${openingName(project, o, before[id], true)} ${where}.${tip}`, {openingId: id, before: before[id], after: after[id]});
    }
    // Ningún tabique acaba en medio de un hueco del muro al que acomete.
    for (const w of next.walls.filter(w => w.status !== 'demolished')) for (const E of [w.start, w.end]) for (const h of next.walls) {
      if (h.id === w.id || h.status === 'demolished') continue;
      const u = unitOf(h), t = (E.x - h.start.x) * u.x + (E.y - h.start.y) * u.y, off = Math.abs((E.x - h.start.x) * u.y - (E.y - h.start.y) * u.x);
      if (off > h.thicknessMm / 2 + 1 || t <= 0 || t >= wallLen(h)) continue;
      const hit = next.openings.find(o => o.wallId === h.id && t > o.offsetMm - w.thicknessMm / 2 && t < o.offsetMm + o.widthMm + w.thicknessMm / 2);
      if (hit) { const own = runs.find(f => f.ids.includes(w.id)), nm = own ? `el tabique que cierra ${name(room0)} ${sideName(own, room0)}` : wallName(next, w, d), host = next.walls.find(x => x.id === hit.wallId);
        return fail('wall_meets_opening', `${nm[0].toUpperCase() + nm.slice(1)} acabaría en medio de ${openingName(project, hit, before[hit.id])}.`, {wallId: w.id, openingId: hit.id}); }
    }
    try { Core.validate(next, {strict: true}); } catch (e) { return fail('invalid_result', null, {error: e.message}); }
    const key = x => x.code + ':' + x.id;
    const was = new Set(Tracing.warnings(project).map(key)), fresh = Tracing.warnings(next).filter(x => ['W2', 'W3'].includes(x.code) && !was.has(key(x)));
    if (fresh.length) { const o = next.objects.find(x => x.id === fresh[0].id), r = next.rooms.find(x => x.id === fresh[0].id);
      return fail('new_warning', fresh[0].code === 'W3' ? `${o?.name || 'Un mueble'} quedaría fuera de su estancia o contra un muro.` : `El contorno de ${name(r)} dejaría de seguir sus muros.`, {warnings: fresh}); }
    const fkey = f => f.code + ':' + [...(f.objects || [])].sort().join('|');
    const had = new Set(Review.review(project).findings.filter(f => BLOCKING.has(f.code)).map(fkey));
    const conflict = Review.review(next).findings.find(f => BLOCKING.has(f.code) && !had.has(fkey(f)));
    if (conflict) { const names = (conflict.objects || []).map(id => next.objects.find(x => x.id === id)?.name || next.openings.find(x => x.id === id)?.id || 'otro elemento');
      const lead = `Al mover ${name(room0)} ${Math.abs(dx || dy)} mm ${dx ? dirName('x', dx) : dirName('y', dy)}, `;
      return fail('new_conflict', lead + (conflict.code === 'puerta' ? `la hoja de ${names[0]} chocaría con ${names.slice(1).join(' y ')}.` : `${names.join(' y ')} quedarían uno encima del otro.`), {finding: {code: conflict.code, objects: conflict.objects}}); }
    // Informe: cómo cambia cada estancia (medidas interiores, lo que en el donante son las cotas que se empujan).
    const rooms = project.rooms.map(r0 => { const r1 = next.rooms.find(r => r.id === r0.id), b0 = box(r0.polygon), b1 = box(r1.polygon);
      return {id: r0.id, name: r0.name, areaBeforeM2: +(area(r0.polygon) / 1e6).toFixed(2), areaAfterM2: +(area(r1.polygon) / 1e6).toFixed(2),
        widthBeforeMm: b0.x1 - b0.x0, widthAfterMm: b1.x1 - b1.x0, depthBeforeMm: b0.y1 - b0.y0, depthAfterMm: b1.y1 - b1.y0, moved: r0.id === roomId}; })
      .filter(r => r.moved || r.areaBeforeM2 !== r.areaAfterM2 || r.widthBeforeMm !== r.widthAfterMm || r.depthBeforeMm !== r.depthAfterMm);
    const objects = next.objects.filter(o => { const a = project.objects.find(x => x.id === o.id); return a && !same(a.position, o.position); }).map(o => ({id: o.id, name: o.name, own: own.some(x => x.id === o.id)}));
    return {ok: true, next, report: {format: 'rubik-sota.room-move', version: '0.1.0', roomId, dx, dy, carryOpenings, steps, walls: [...new Set(movedWalls)], rooms, objects, carried, wallMoves: wallReports.length}, batch: toBatch(project, next)};
  }

  // Lote de la escritura protegida (PSC-41): una actualización completa por elemento que cambia, en orden estable.
  function toBatch(before, next) {
    const ops = [];
    for (const collection of ['walls', 'openings', 'rooms', 'objects']) for (const item of next[collection]) {
      const a = before[collection].find(x => x.id === item.id);
      if (a && !same(a, item)) ops.push({op: 'update', collection, id: item.id, data: clone(item), replace: true});
    }
    return {title: 'Mover una estancia', ops};
  }

  // Hasta dónde se puede llevar en un sentido, en pasos de `step` mm (lo que el donante enseña como límite del arrastre).
  function reach(project, roomId, axis, sign, {step = 100, carryOpenings = false} = {}, d) {
    let best = 0, reason = null;
    for (let k = step; k <= MAX_MM; k += step) {
      const r = plan(project, roomId, {dx: axis === 'x' ? sign * k : 0, dy: axis === 'y' ? sign * k : 0, carryOpenings}, d);
      if (!r.ok) { reason = {code: r.code, message: r.message}; break; }
      best = k;
    }
    return {mm: best, stoppedBy: reason};
  }

  return Object.freeze({VERSION: '0.1.0', MAX_MM, CODES: Object.freeze(Object.keys(TEXT)), plan, reach, toBatch, boundary});
});
