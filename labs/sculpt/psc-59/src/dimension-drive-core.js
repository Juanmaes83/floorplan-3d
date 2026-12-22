/* SCULPT PSC-59 · Cotas motrices (LABORATORIO, sin conectar al producto).
 *
 * Escribir un número en una cota del plano NO cambia el rótulo: MUEVE la geometría para que la cota sea verdad, como
 * una cota motriz de CAD. Núcleo puro: sin DOM, red ni almacenamiento. Devuelve un proyecto NUEVO o un rechazo con su
 * motivo; nunca deja el proyecto a medias. Nada del producto lo carga.
 *
 * Principio del donante (pascalorg/editor@297a8800, MIT, reimplementado sin copia literal):
 *   packages/editor/src/lib/floorplan/dimension-drive.ts → el valor se aplica como DELTA sobre la medida actual (los
 *   datos de cara o eje se anulan), resolución conservadora (si nada encaja, no se mueve nada) y las uniones siguen.
 * Lo que cambia en RUBIK (GENERALISE):
 *   - Milímetros enteros (FloorPlanProjectV1). Entrada en castellano: «4800», «480 cm», «4,8 m», y RELATIVA «+20 cm».
 *   - Las uniones en T cuentan (un tabique que acaba a mitad de otro muro), no solo los extremos compartidos.
 *   - Las estancias a ambos lados del muro movido se actualizan; en RUBIK un muro compartido es lo normal y
 *     js/room-layout.js (resize) lo rechaza hoy.
 *   - Los huecos de los muros que se estiran conservan su posición física; un muro no puede tapar un hueco.
 *   - Un muro existente exterior o de carga no se mueve sin confirmación expresa: es una decisión de proyecto.
 *   - Postcondición: tras mover, la cota se vuelve a medir y debe dar EXACTAMENTE lo escrito.
 *   - Sin muros oblicuos al movimiento ni curvos: se rechaza con su motivo (el donante tampoco mueve curvos). */
(function (root) {
  'use strict';
  const node = typeof module === 'object' && module.exports;
  const Core = node ? require('../../../../js/project-core.js') : root.FloorPlanCore;
  const Tracing = node ? require('../../../../js/tracing-core.js') : root.FloorPlanTracing;
  const TOL = 1;                       // mm: un punto «está» en un muro o en una cara
  const MIN_OPENING = 300, MIN_WALL = 100, MIN_CLEAR = 500;   // umbrales del laboratorio, no normativa
  const clone = o => JSON.parse(JSON.stringify(o));
  const sub = (a, b) => ({x: a.x - b.x, y: a.y - b.y}), add = (a, b) => ({x: a.x + b.x, y: a.y + b.y});
  const mul = (a, k) => ({x: a.x * k, y: a.y * k}), dot = (a, b) => a.x * b.x + a.y * b.y, cross = (a, b) => a.x * b.y - a.y * b.x;
  const len = a => Math.hypot(a.x, a.y), unit = a => { const l = len(a); return l ? mul(a, 1 / l) : null; };
  const same = (a, b) => Math.abs(a.x - b.x) <= TOL && Math.abs(a.y - b.y) <= TOL;
  const active = w => w.status !== 'demolished';
  const fmt = mm => `${mm.toLocaleString('es-ES')} mm`;

  // ── Entrada ──────────────────────────────────────────────────────────
  // Devuelve milímetros ENTEROS. Sin unidad = mm (RUBIK trabaja en mm). «+»/«−» delante = cambio relativo.
  function parseValue(raw, {currentMm} = {}) {
    const text = String(raw == null ? '' : raw).trim().toLowerCase().replace(/\s+/g, ' ').replace(/−/g, '-');
    if (!text) return {ok: false, reason: 'Escribe una medida.'};
    const m = /^([+-]?)\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?$/.exec(text);
    if (!m) return {ok: false, reason: 'No se entiende la medida. Ejemplos: 4800, 480 cm, 4,8 m o +20 cm.'};
    const value = Number(m[2].replace(',', '.')) * ({mm: 1, cm: 10, m: 1000}[m[3] || 'mm']);
    if (!Number.isFinite(value)) return {ok: false, reason: 'Medida no válida.'};
    if (Math.abs(value - Math.round(value)) > 1e-6) return {ok: false, reason: 'La precisión máxima es 1 mm.'};
    const amount = Math.round(value), relative = !!m[1];
    if (relative && !Number.isFinite(currentMm)) return {ok: false, reason: 'Falta la medida actual para un cambio relativo.'};
    const mm = relative ? currentMm + (m[1] === '-' ? -amount : amount) : amount;
    if (mm <= 0) return {ok: false, reason: 'La medida debe ser mayor que cero.'};
    return {ok: true, mm, relative};
  }

  // ── Geometría de muros ───────────────────────────────────────────────
  const axisOf = w => ({a: w.start, b: w.end, u: unit(sub(w.end, w.start)), L: len(sub(w.end, w.start))});
  const normalOf = w => { const {u} = axisOf(w); return {x: -u.y, y: u.x}; };
  const along = (w, p) => dot(sub(p, w.start), axisOf(w).u);
  const offLine = (w, p) => dot(sub(p, w.start), normalOf(w));
  const onSegment = (w, p, tol = TOL) => { const s = along(w, p), L = axisOf(w).L; return Math.abs(offLine(w, p)) <= tol && s >= -tol && s <= L + tol; };
  function wallPoly(w) {
    const n = normalOf(w), h = w.thicknessMm / 2;
    return [add(w.start, mul(n, h)), add(w.end, mul(n, h)), sub(w.end, mul(n, h)), sub(w.start, mul(n, h))];
  }
  // Penetración estricta entre polígonos convexos (ejes separadores): tocar no es invadir.
  function overlaps(A, B, tol = TOL) {
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
      const e = sub(P[(i + 1) % P.length], P[i]), ax = unit({x: -e.y, y: e.x}); if (!ax) continue;
      const pa = A.map(p => dot(p, ax)), pb = B.map(p => dot(p, ax));
      if (Math.min(...pa) >= Math.max(...pb) - tol || Math.min(...pb) >= Math.max(...pa) - tol) return false;
    }
    return true;
  }
  function inside(poly, p) {
    let r = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) r = !r; }
    return r;
  }
  const area = P => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a.x * b.y - b.x * a.y; }, 0) / 2;
  function simple(P) {
    const seg = (a, b, c, d) => { const o = (p, q, r) => Math.sign(cross(sub(q, p), sub(r, p))); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      if (Math.abs(i - j) <= 1 || (i === 0 && j === P.length - 1)) continue;
      if (seg(P[i], P[(i + 1) % P.length], P[j], P[(j + 1) % P.length])) return false;
    }
    return true;
  }
  const footprint = o => { const a = (o.rotationDeg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = o.size.widthMm / 2, d = o.size.depthMm / 2;
    return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => ({x: o.position.x + x * c - y * s, y: o.position.y + x * s + y * c})); };

  // Lados de estancia apoyados en la cara de un muro: el borde es paralelo al eje, a grosor/2 y solapa su tramo.
  function faceEdges(p, w) {
    const out = [], h = w.thicknessMm / 2, {L} = axisOf(w);
    for (const r of p.rooms) for (let i = 0; i < r.polygon.length; i++) {
      const a = r.polygon[i], b = r.polygon[(i + 1) % r.polygon.length], da = offLine(w, a), db = offLine(w, b);
      if (Math.abs(Math.abs(da) - h) > TOL || Math.abs(da - db) > TOL) continue;
      const s0 = Math.min(along(w, a), along(w, b)), s1 = Math.max(along(w, a), along(w, b));
      if (Math.min(s1, L) - Math.max(s0, 0) <= TOL) continue;
      out.push({roomId: r.id, i, side: Math.sign(da), s0, s1});
    }
    return out;
  }
  const roomName = (p, id, displayName) => { const r = p.rooms.find(x => x.id === id), i = p.rooms.indexOf(r); return displayName ? displayName(r, i) : (r && r.name) || `Estancia ${i + 1}`; };
  function wallLabel(p, w, displayName) {
    const kind = {exterior: 'Muro exterior', 'load-bearing': 'Muro de carga', partition: 'Tabique', low: 'Murete'}[w.structure] || 'Muro';
    const rooms = [...new Set(faceEdges(p, w).map(e => e.roomId))].map(id => roomName(p, id, displayName));
    return rooms.length ? `${kind} · ${rooms.join(' / ')}` : kind;
  }

  const KIND = {window: 'Ventana', door: 'Puerta', 'sliding-door': 'Corredera', opening: 'Hueco de paso'};
  // «Ventana · Salón»: el tipo y las estancias a las que da, medidas en su centro sobre las caras del muro.
  function openingLabel(p, o, displayName) {
    const host = p.walls.find(w => w.id === o.wallId), c = o.offsetMm + o.widthMm / 2;
    const rooms = [...new Set(faceEdges(p, host).filter(e => e.s0 <= c && e.s1 >= c).map(e => e.roomId))].map(id => roomName(p, id, displayName));
    return `${KIND[o.kind] || 'Hueco'}${rooms.length ? ' · ' + rooms.join(' / ') : ''}`;
  }

  // ── Cotas motrices disponibles ───────────────────────────────────────
  // Caras de otros muros activos que cortan el eje del muro anfitrión, en coordenada a lo largo del anfitrión.
  function facesAlong(p, host) {
    const out = [];
    for (const q of p.walls) {
      if (q.id === host.id || !active(q)) continue;
      const qa = axisOf(q); if (!qa.u || Math.abs(cross(qa.u, axisOf(host).u)) < 1e-9) continue;
      let hit = null;
      for (const pt of [q.start, q.end]) if (onSegment(host, pt)) hit = pt;
      for (const pt of [host.start, host.end]) if (!hit && onSegment(q, pt)) hit = pt;
      if (!hit) continue;
      const s = along(host, hit), half = q.thicknessMm / 2 / Math.abs(cross(qa.u, axisOf(host).u));
      out.push({wallId: q.id, lo: s - half, hi: s + half});
    }
    return out;
  }
  function openingGaps(p, o) {
    const host = p.walls.find(w => w.id === o.wallId), faces = facesAlong(p, host), L = axisOf(host).L;
    const s0 = o.offsetMm, s1 = o.offsetMm + o.widthMm;
    const before = Math.max(0, ...faces.filter(f => f.hi <= s0 + TOL).map(f => f.hi)), after = Math.min(L, ...faces.filter(f => f.lo >= s1 - TOL).map(f => f.lo));
    return {host, before, after, s0, s1};
  }
  function dimensions(project, {displayName} = {}) {
    const p = project, out = [];
    // 1) Luz libre de una estancia entre dos muros paralelos enfrentados.
    for (const r of p.rooms) {
      const edges = [];
      for (const w of p.walls) if (active(w) && axisOf(w).u) for (const e of faceEdges(p, w)) if (e.roomId === r.id) edges.push({w, e});
      for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
        const A = edges[i], B = edges[j]; if (A.w.id === B.w.id) continue;
        const ua = axisOf(A.w).u, ub = axisOf(B.w).u; if (Math.abs(cross(ua, ub)) > 1e-9) continue;
        const n = normalOf(A.w), faceA = add(A.w.start, mul(n, A.e.side * A.w.thicknessMm / 2));
        const faceB = add(B.w.start, mul(normalOf(B.w), B.e.side * B.w.thicknessMm / 2));
        const gap = dot(sub(faceB, faceA), n); if (Math.abs(gap) <= TOL) continue;
        if (Math.sign(gap) !== A.e.side) continue;                     // la estancia queda entre las dos caras
        // Solape de los dos lados de la estancia, proyectados sobre el eje de A.
        const bS = [B.e.s0, B.e.s1].map(s => along(A.w, add(B.w.start, mul(ub, s))));
        const o0 = Math.max(A.e.s0, Math.min(...bS)), o1 = Math.min(A.e.s1, Math.max(...bS)); if (o1 - o0 <= TOL) continue;
        const mid = (o0 + o1) / 2, a = add(add(A.w.start, mul(ua, mid)), mul(n, A.e.side * A.w.thicknessMm / 2)), b = add(a, mul(n, gap));
        const id = `room:${r.id}:${[A.w.id, B.w.id].sort().join('|')}`;
        if (out.some(d => d.id === id)) continue;
        out.push({id, kind: 'room-clear', roomId: r.id, walls: [A.w.id, B.w.id], a, b, u: ua, spanMm: Math.round(o1 - o0), valueMm: Math.round(Math.abs(gap)),
          label: `${roomName(p, r.id, displayName)}: ${Math.abs(n.x) > Math.abs(n.y) ? 'ancho' : 'fondo'} libre`});
      }
    }
    // 2) Huecos: distancia a la cara más próxima a cada lado, y su anchura.
    for (const o of p.openings) {
      const host = p.walls.find(w => w.id === o.wallId); if (!host || !active(host) || !axisOf(host).u) continue;
      const g = openingGaps(p, o), u = axisOf(host).u, n = normalOf(host), off = mul(n, host.thicknessMm / 2 + 250);
      const at = s => add(host.start, mul(u, s));
      out.push({id: `gap:${o.id}:before`, kind: 'opening-gap', openingId: o.id, side: 'before', a: add(at(g.before), off), b: add(at(g.s0), off), valueMm: Math.round(g.s0 - g.before), label: `${openingLabel(p, o, displayName)}: distancia a la cara anterior`});
      out.push({id: `gap:${o.id}:after`, kind: 'opening-gap', openingId: o.id, side: 'after', a: add(at(g.s1), off), b: add(at(g.after), off), valueMm: Math.round(g.after - g.s1), label: `${openingLabel(p, o, displayName)}: distancia a la cara siguiente`});
      out.push({id: `width:${o.id}`, kind: 'opening-width', openingId: o.id, a: add(at(g.s0), mul(off, -1)), b: add(at(g.s1), mul(off, -1)), valueMm: o.widthMm, label: `${openingLabel(p, o, displayName)}: anchura`});
    }
    // 3) Longitud de un muro con un extremo libre (no toca a ningún otro muro).
    for (const w of p.walls) {
      if (!active(w) || !axisOf(w).u) continue;
      for (const end of ['start', 'end']) {
        const pt = w[end], touched = p.walls.some(q => q.id !== w.id && active(q) && (onSegment(q, pt) || same(q.start, pt) || same(q.end, pt)));
        if (touched) continue;
        out.push({id: `length:${w.id}:${end}`, kind: 'wall-length', wallId: w.id, end, a: w[end === 'end' ? 'start' : 'end'], b: w[end], valueMm: Math.round(axisOf(w).L), label: `${wallLabel(p, w, displayName)}: longitud (extremo libre)`});
      }
    }
    return out;
  }

  // ── Aplicar ──────────────────────────────────────────────────────────
  const refuse = (code, reason) => ({ok: false, code, reason});
  const STRUCTURAL = new Set(['exterior', 'load-bearing']);

  // Desplaza un muro entero por d (perpendicular a su eje). Muta `next`. Devuelve notas o lanza {code, reason}.
  function translateWall(before, next, wallId, d, {allowStructural, displayName}) {
    const W0 = before.walls.find(w => w.id === wallId), W = next.walls.find(w => w.id === wallId), notes = [];
    const stop = (code, reason) => { const e = new Error(reason); e.code = code; throw e; };
    if (W0.curve || W0.arc || W0.sagittaMm) stop('curved', 'Los muros curvos no son motrices todavía.');
    if (W0.status === 'existing' && STRUCTURAL.has(W0.structure) && !allowStructural)
      stop('structural', `«${wallLabel(before, W0, displayName)}» es un muro existente ${W0.structure === 'exterior' ? 'exterior' : 'de carga'}: moverlo cambia el proyecto, no solo el dibujo. Confírmalo expresamente.`);
    const dHat = unit(d), slides = [];
    for (const q0 of before.walls) {
      if (q0.id === wallId) continue;
      const q = next.walls.find(w => w.id === q0.id), qu = axisOf(q0).u; if (!qu) continue;
      for (const end of ['start', 'end']) {
        if (!onSegment(W0, q0[end])) continue;
        if (Math.abs(cross(qu, axisOf(W0).u)) < 1e-6) {
          // Muro en prolongación: puede quedarse si la unión la sostiene un tercer muro por el que el movido desliza.
          const held = before.walls.some(r => r.id !== wallId && r.id !== q0.id && active(r) && onSegment(r, q0[end]) && Math.abs(cross(axisOf(r).u, dHat)) < 1e-6);
          if (held) continue;
          stop('collinear-joint', `«${wallLabel(before, q0, displayName)}» continúa en línea con este muro: muévelos juntos.`);
        }
        if (Math.abs(cross(qu, dHat)) > 1e-6) stop('oblique-joint', `«${wallLabel(before, q0, displayName)}» llega en ángulo y no puede seguir al muro.`);
        q[end] = add(q0[end], d);
        if (len(sub(q.end, q.start)) < MIN_WALL) stop('wall-too-short', `«${wallLabel(before, q0, displayName)}» quedaría con menos de ${MIN_WALL} mm.`);
        if (dot(sub(q.end, q.start), qu) <= 0) stop('wall-too-short', `«${wallLabel(before, q0, displayName)}» se invertiría.`);
        notes.push({id: q0.id, label: `${wallLabel(before, q0, displayName)}: ${fmt(Math.round(axisOf(q0).L))} → ${fmt(Math.round(len(sub(q.end, q.start))))}`});
      }
      for (const end of ['start', 'end']) if (!onSegment(W0, q0.start) && !onSegment(W0, q0.end) && onSegment(q0, W0[end])) {
        if (Math.abs(cross(qu, dHat)) > 1e-6) stop('oblique-joint', `El muro acaba contra «${wallLabel(before, q0, displayName)}» en ángulo: no puede deslizar por él.`);
        slides.push({q0, end});
      }
    }
    W.start = add(W0.start, d); W.end = add(W0.end, d);
    for (const {q0, end} of slides) if (!onSegment(q0, W[end])) stop('leaves-junction', `El muro saldría de su unión con «${wallLabel(before, q0, displayName)}».`);
    // Estancias: los lados apoyados en las caras del muro le acompañan.
    for (const e of faceEdges(before, W0)) {
      const r = next.rooms.find(x => x.id === e.roomId), n = r.polygon.length;
      for (const k of [e.i, (e.i + 1) % n]) r.polygon[k] = add(before.rooms.find(x => x.id === e.roomId).polygon[k], d);
    }
    return {notes, slides};
  }

  function moveEnd(next, w, end, newPoint) { w[end] = newPoint; }

  // Huecos de muros cuyo arranque se movió: conservan su posición física. Ninguno puede quedar tapado o fuera.
  function covered(p, o) {
    const w = p.walls.find(x => x.id === o.wallId), g = openingGaps(p, o);
    return g.s0 < g.before - TOL || g.s1 > g.after + TOL || facesAlong(p, w).some(f => f.lo < g.s1 - TOL && f.hi > g.s0 + TOL);
  }
  function fixOpenings(before, next, movedIds, displayName) {
    const notes = [];
    for (const o of next.openings) {
      const w0 = before.walls.find(w => w.id === o.wallId), w = next.walls.find(w => w.id === o.wallId);
      if (!movedIds.has(o.wallId) || !w0) continue;
      const o0 = before.openings.find(x => x.id === o.id), world = add(w0.start, mul(axisOf(w0).u, o0.offsetMm));
      const sameAxis = Math.abs(cross(axisOf(w0).u, axisOf(w).u)) < 1e-9 && Math.abs(offLine(w, world)) <= TOL;
      if (!sameAxis) continue;                                         // el muro se trasladó entero: el hueco va con él
      const off = Math.round(along(w, world));
      if (off !== o.offsetMm) { notes.push({id: o.id, label: `${openingLabel(before, o, displayName)}: conserva su sitio; distancia al inicio del muro ${fmt(o.offsetMm)} → ${fmt(off)}`}); o.offsetMm = off; }
    }
    for (const o of next.openings) {
      const w = next.walls.find(x => x.id === o.wallId); if (!w || !active(w)) continue;
      if (o.offsetMm < -TOL || o.offsetMm + o.widthMm > axisOf(w).L + TOL) throw Object.assign(new Error(`${openingLabel(before, o, displayName)} quedaría fuera de su muro.`), {code: 'opening-outside'});
      const o0 = before.openings.find(x => x.id === o.id);
      if (covered(next, o) && !(o0 && covered(before, o0)))
        throw Object.assign(new Error(`Un muro taparía ${openingLabel(before, o, displayName).replace(/^\w/, c => c.toLowerCase())}.`), {code: 'covers-opening'});
    }
    return notes;
  }

  function guards(before, next, changedWallIds, displayName) {
    const stop = (code, reason) => { throw Object.assign(new Error(reason), {code}); };
    for (const id of changedWallIds) {
      const w = next.walls.find(x => x.id === id), w0 = before.walls.find(x => x.id === id); if (!active(w)) continue;
      const P = wallPoly(w), P0 = wallPoly(w0);
      for (const q of next.walls) {
        if (q.id === id || !active(q) || changedWallIds.has(q.id)) continue;
        const joined = [q.start, q.end].some(pt => onSegment(w, pt)) || [w.start, w.end].some(pt => onSegment(q, pt));
        if (!joined && overlaps(P, wallPoly(q)) && !overlaps(P0, wallPoly(before.walls.find(x => x.id === q.id)))) stop('crosses-wall', `El muro cruzaría «${wallLabel(before, q, displayName)}».`);
      }
      for (const o of next.objects || []) {
        const F = footprint(o), was = (before.objects || []).find(x => x.id === o.id);
        if (overlaps(P, F) && !(was && overlaps(P0, footprint(was)))) stop('hits-object', `El muro chocaría con «${o.name || o.type}». Muévelo primero.`);
      }
    }
    for (const r of next.rooms) {
      if (!simple(r.polygon) || Math.sign(area(r.polygon)) !== Math.sign(area(before.rooms.find(x => x.id === r.id).polygon)))
        stop('room-collapses', `La estancia «${roomName(before, r.id, displayName)}» quedaría deformada.`);
      if (r.labelAt && !inside(r.polygon, r.labelAt)) r.labelAt = r.polygon.reduce((s, q) => ({x: s.x + q.x / r.polygon.length, y: s.y + q.y / r.polygon.length}), {x: 0, y: 0}), r.labelAt = {x: Math.round(r.labelAt.x), y: Math.round(r.labelAt.y)};
    }
    // Ninguna estancia tocada puede quedar con una luz menor que el mínimo (también las vecinas que encogen).
    const touched = new Set(before.rooms.filter(r => JSON.stringify(r.polygon) !== JSON.stringify(next.rooms.find(x => x.id === r.id).polygon)).map(r => r.id));
    const narrow = dimensions(next, {displayName}).find(d => d.kind === 'room-clear' && touched.has(d.roomId) && d.valueMm < MIN_CLEAR);
    if (narrow) stop('room-too-small', `«${roomName(before, narrow.roomId, displayName)}» quedaría con ${fmt(narrow.valueMm)} de luz (mínimo del laboratorio: ${fmt(MIN_CLEAR)}).`);
    for (const o of next.objects || []) {
      const was = before.objects.find(x => x.id === o.id), room0 = before.rooms.find(r => footprint(was).every(pt => inside(r.polygon, pt)));
      if (room0 && !footprint(o).every(pt => inside(next.rooms.find(r => r.id === room0.id).polygon, pt))) stop('object-outside', `«${o.name || o.type}» quedaría fuera de su estancia. Muévelo primero.`);
    }
    for (const m of before.measurements || []) for (const pt of [m.a, m.b].filter(Boolean)) {
      if ([...changedWallIds].some(id => { const w0 = before.walls.find(x => x.id === id); return Math.abs(Math.abs(offLine(w0, pt)) - w0.thicknessMm / 2) <= TOL || onSegment(w0, pt); }))
        stop('measurement', 'Una cota dibujada por la persona quedaría desactualizada. Corrígela o elimínala antes.');
    }
  }

  function drive(project, dimension, input, {moving, allowStructural = false, anchor = 'center', displayName} = {}) {
    const dims = dimensions(project, {displayName}), dim = typeof dimension === 'string' ? dims.find(d => d.id === dimension) : dims.find(d => d.id === dimension.id);
    if (!dim) return refuse('not-drivable', 'Esa cota no mueve nada: no está ligada a un muro o hueco que se pueda desplazar.');
    const parsed = typeof input === 'number' ? {ok: Number.isInteger(input) && input > 0, mm: input, reason: 'La medida debe ser un entero positivo en mm.'} : parseValue(input, {currentMm: dim.valueMm});
    if (!parsed.ok) return refuse('bad-input', parsed.reason);
    const delta = parsed.mm - dim.valueMm;
    if (!delta) return {ok: true, project, unchanged: true, dimension: dim, beforeMm: dim.valueMm, afterMm: dim.valueMm, changes: [], notes: ['La cota ya mide eso: no se cambia nada.']};
    const before = project, next = clone(project), changed = new Set(), changes = [];
    try {
      if (dim.kind === 'room-clear') {
        if (parsed.mm < MIN_CLEAR) return refuse('room-too-small', `Una luz de menos de ${fmt(MIN_CLEAR)} no deja una estancia utilizable (umbral del laboratorio).`);
        const movingId = moving || dim.walls[1];
        if (!dim.walls.includes(movingId)) return refuse('bad-moving', 'Elige cuál de los dos muros se mueve.');
        const fixedId = dim.walls.find(id => id !== movingId), M = before.walls.find(w => w.id === movingId), Fx = before.walls.find(w => w.id === fixedId);
        const n = normalOf(M), fixedFace = dim.walls[0] === fixedId ? dim.a : dim.b, movingFace = dim.walls[0] === fixedId ? dim.b : dim.a;
        const outward = Math.sign(dot(sub(movingFace, fixedFace), n)) || 1, d = mul(n, outward * delta);
        changes.push({id: movingId, label: `${wallLabel(before, M, displayName)}: se desplaza ${fmt(Math.abs(delta))} (${delta > 0 ? 'amplía' : 'reduce'} la estancia). Queda fijo: ${wallLabel(before, Fx, displayName)}`});
        const {notes} = translateWall(before, next, movingId, d, {allowStructural, displayName});
        changed.add(movingId); for (const x of notes) { changed.add(x.id); changes.push(x); }
        for (const r of before.rooms) if (faceEdges(before, M).some(e => e.roomId === r.id)) {
          const a0 = Math.abs(area(r.polygon)) / 1e6, a1 = Math.abs(area(next.rooms.find(x => x.id === r.id).polygon)) / 1e6;
          changes.push({id: r.id, label: `${roomName(before, r.id, displayName)}: ${a0.toFixed(2).replace('.', ',')} → ${a1.toFixed(2).replace('.', ',')} m²`});
        }
      } else if (dim.kind === 'opening-gap' || dim.kind === 'opening-width') {
        const o = next.openings.find(x => x.id === dim.openingId), o0 = before.openings.find(x => x.id === dim.openingId);
        if (dim.kind === 'opening-gap') o.offsetMm = o0.offsetMm + (dim.side === 'before' ? delta : -delta);
        else {
          if (parsed.mm < MIN_OPENING) return refuse('opening-too-small', `Un hueco de menos de ${MIN_OPENING} mm no es practicable.`);
          o.widthMm = parsed.mm;
          o.offsetMm = anchor === 'start' ? o0.offsetMm : anchor === 'end' ? o0.offsetMm - delta : o0.offsetMm - Math.floor(delta / 2);
        }
        changes.push({id: o.id, label: dim.kind === 'opening-width' ? `${openingLabel(before, o0, displayName)}: anchura ${fmt(o0.widthMm)} → ${fmt(o.widthMm)}${anchor === 'center' && delta % 2 ? ' (el centro se desplaza 0,5 mm: milímetros enteros)' : ''}` : `${openingLabel(before, o0, displayName)}: se desplaza ${fmt(Math.abs(delta))} a lo largo del muro`});
        const others = next.openings.filter(x => x.wallId === o.wallId && x.id !== o.id);
        if (others.some(x => x.offsetMm < o.offsetMm + o.widthMm && o.offsetMm < x.offsetMm + x.widthMm)) return refuse('opening-overlap', 'El hueco se solaparía con otro del mismo muro.');
      } else if (dim.kind === 'wall-length') {
        const w = next.walls.find(x => x.id === dim.wallId), w0 = before.walls.find(x => x.id === dim.wallId);
        if (w0.status === 'existing' && STRUCTURAL.has(w0.structure) && !allowStructural) return refuse('structural', `«${wallLabel(before, w0, displayName)}» es un muro existente estructural: confírmalo expresamente.`);
        const fixed = w0[dim.end === 'end' ? 'start' : 'end'], u = unit(sub(w0[dim.end], fixed));
        if (parsed.mm < MIN_WALL) return refuse('wall-too-short', `Un muro de menos de ${MIN_WALL} mm no se dibuja.`);
        moveEnd(next, w, dim.end, add(fixed, mul(u, parsed.mm)));
        changed.add(w.id);
        changes.push({id: w.id, label: `${wallLabel(before, w0, displayName)}: longitud ${fmt(dim.valueMm)} → ${fmt(parsed.mm)}; el otro extremo queda fijo`});
      }
      for (const x of fixOpenings(before, next, changed, displayName)) changes.push(x);
      guards(before, next, changed, displayName);
    } catch (e) {
      if (e.code) return refuse(e.code, e.message);
      throw e;
    }
    try { Core.validate(next, {strict: true}); } catch (e) { return refuse('invalid', `El resultado no es un proyecto válido: ${e.message}`); }
    // Coherencia del dibujo: el cambio no puede crear avisos nuevos de contorno o de mueble fuera (W2/W3).
    const key = w => `${w.code}:${w.id}`, w0 = new Set(Tracing.warnings(before).map(key));
    const fresh = Tracing.warnings(next).filter(w => ['W2', 'W3'].includes(w.code) && !w0.has(key(w)));
    if (fresh.length) return refuse('drawing-inconsistent', `El dibujo quedaría incoherente: ${fresh.map(w => w.message).join(' ')}`);
    // Postcondición: la misma cota, medida de nuevo, da exactamente lo escrito.
    const again = dimensions(next, {displayName}).find(d => d.id === dim.id);
    if (!again || again.valueMm !== parsed.mm) return refuse('postcondition', `Tras mover, la cota mediría ${again ? fmt(again.valueMm) : 'otra cosa'} y no ${fmt(parsed.mm)}: no se aplica.`);
    return {ok: true, project: next, dimension: dim, beforeMm: dim.valueMm, afterMm: again.valueMm, deltaMm: delta, changes, notes: []};
  }

  const api = Object.freeze({TOL, MIN_OPENING, MIN_WALL, MIN_CLEAR, parseValue, dimensions, drive, wallLabel, openingLabel, faceEdges, facesAlong, openingGaps});
  if (node) module.exports = api; else root.RubikDimensionDriveLab = api;
})(typeof self !== 'undefined' ? self : this);
