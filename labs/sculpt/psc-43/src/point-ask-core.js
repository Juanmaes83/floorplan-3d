/* SCULPT PSC-43 · Señalar y preguntar (LABORATORIO, sin conectar al producto).
 *
 * La persona señala algo en el plano y pregunta: «hazla más ancha», «¿cuántos m² tiene?». El dedo dice QUÉ (ids), las
 * palabras dicen QUÉ HACER, y la respuesta queda en una chincheta donde se señaló. Núcleo puro: sin DOM, sin red, sin
 * modelo. Nada del producto lo carga.
 *
 * Principio del donante (pascalorg/editor@297a8800, MIT, reimplementado sin copia literal):
 *   packages/core/src/agent-operations/point-context.ts  → un único contexto: ids que mandan, la imagen solo como prueba
 *   packages/core/src/lib/point-ask.ts                   → frontera con el anfitrión: un rechazo vuelve con su motivo
 *   packages/editor/src/lib/point-ask/{pick,region,suggestions,pin-machine}.ts y wiki/architecture/point-and-ask.md
 * Lo que cambia en RUBIK (GENERALISE):
 *   - Plano 2D en mm (FloorPlanProjectV1), no escena 3D en metros; sin recorte de imagen por defecto (privacidad, coste).
 *   - Cada objetivo lleva el ANCLA de las observaciones del cliente (js/review-notes-core.js anchorOf): una pregunta
 *     señalada puede guardarse como observación sin un segundo formato.
 *   - El agente NUNCA escribe: lo que cambia el proyecto llega como propuesta (AG-2/AG-3, js/assistant-proposals-core.js)
 *     y solo se aplica cuando la persona confirma. Un anfitrión que dice haber escrito sin propuesta deja la chincheta
 *     en error (`direct-write`). Estados propios: proposed, applied, discarded, stale.
 *   - Sugerencias locales en castellano según lo señalado; ninguna llamada a un modelo.
 */
(function (root) {
  'use strict';
  const VERSION = 1, KIND = 'rubik-point';
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const FAMILY = {living: 'Salón', dining: 'Comedor', kitchen: 'Cocina', bedroom: 'Dormitorio', bathroom: 'Baño', toilet: 'Aseo', office: 'Despacho', hallway: 'Pasillo', storage: 'Almacén', laundry: 'Lavadero', terrace: 'Terraza', balcony: 'Balcón', garage: 'Garaje', utility: 'Cuarto técnico'};
  const OPENING = {door: 'Puerta', 'sliding-door': 'Puerta corredera', window: 'Ventana', opening: 'Hueco de paso'};
  const ORDER = {opening: 0, object: 1, wall: 2, room: 3};

  // ── Geometry helpers (plan mm, y down) ─────────────────────────────────────────────────────────────────────────────
  const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const area = poly => Math.abs(poly.reduce((s, [x, y], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
  const centroid = poly => poly.reduce((a, [x, y]) => [a[0] + x / poly.length, a[1] + y / poly.length], [0, 0]);
  const pts = poly => poly.map(p => Array.isArray(p) ? p : [p.x, p.y]);
  function objectPoly(o) {
    const a = o.rotationDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = o.size.widthMm / 2, d = o.size.depthMm / 2;
    return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => [o.position.x + x * c - y * s, o.position.y + x * s + y * c]);
  }
  const bbox = poly => poly.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const grow = (poly, mm) => { const [cx, cy] = centroid(poly); return poly.map(([x, y]) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; return [x + dx / l * mm, y + dy / l * mm]; }); };

  // Everything that can be pointed at, as polygons, from the geometry RUBIK already draws (FloorPlanCore.geometry).
  function shapes(project, geometry) {
    const out = [];
    const openingRects = [...(geometry.windows || []).map(r => [r.openingId, r]), ...(geometry.doors || []).map(d => [d.id, d.rect]), ...(geometry.slides || []).map(s => [s.id, s.rect]), ...(geometry.voids || []).map(r => [r.openingId, r])];
    for (const [id, r] of openingRects) if (id && r && r.poly) out.push({type: 'opening', id, poly: r.poly});
    for (const o of project.objects || []) out.push({type: 'object', id: o.id, poly: objectPoly(o)});
    for (const w of geometry.walls || []) if (w.status !== 'demolished' && w.poly) out.push({type: 'wall', id: w.id, poly: w.poly});
    for (const r of geometry.rooms || []) out.push({type: 'room', id: r.id, poly: r.poly});
    return out;
  }

  // ── Pick: what is under the finger, innermost first (opening › object › wall › room) ──────────────────────────────
  function candidatesAt(project, geometry, point, {toleranceMm = 60} = {}) {
    const seen = new Set(), hits = [];
    for (const s of shapes(project, geometry)) {
      const poly = s.type === 'opening' || s.type === 'object' ? grow(s.poly, toleranceMm) : s.poly;
      if (inside(point, poly) && !seen.has(s.id)) { seen.add(s.id); hits.push({type: s.type, id: s.id}); }
    }
    return hits.sort((a, b) => ORDER[a.type] - ORDER[b.type]);
  }
  // `deeper` (Alt, or a second press on the same place) takes the next element under the first one.
  function pick(project, geometry, point, options = {}) {
    const list = candidatesAt(project, geometry, point, options);
    return list[options.deeper ? Math.min(1, list.length - 1) : 0] || null;
  }

  // A region is a view, not a selection: the elements it covers ranked by covered area, with no targets.
  function regionPick(project, geometry, rect, {limit = 12} = {}) {
    const box = [Math.min(rect.x0, rect.x1), Math.min(rect.y0, rect.y1), Math.max(rect.x0, rect.x1), Math.max(rect.y0, rect.y1)];
    const ranked = shapes(project, geometry).map(s => ({type: s.type, id: s.id, covered: overlap(box, bbox(s.poly))})).filter(s => s.covered > 0)
      .sort((a, b) => b.covered - a.covered || ORDER[a.type] - ORDER[b.type] || (a.id < b.id ? -1 : 1));
    return {rectMm: {x: Math.round(box[0]), y: Math.round(box[1]), width: Math.round(box[2] - box[0]), height: Math.round(box[3] - box[1])}, ids: ranked.slice(0, limit).map(s => s.id), more: Math.max(0, ranked.length - limit)};
  }

  // ── Describe: name, room, size and the review-notes anchor of a target ──────────────────────────────────────────────
  function roomName(room, index, displayName) {
    const shown = displayName ? displayName(room.name, 'room') : room.name;
    if (typeof shown === 'string' && shown.trim() && !CJK.test(shown)) return shown.trim();
    return FAMILY[room.family] || `Estancia ${index + 1}`;
  }
  function roomOfPoint(project, p) { const i = (project.rooms || []).findIndex(r => inside(p, pts(r.polygon))); return i < 0 ? null : {room: project.rooms[i], index: i}; }
  function openingCenter(project, o) {
    const w = project.walls.find(x => x.id === o.wallId); if (!w) return null;
    const len = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) || 1, t = (o.offsetMm + o.widthMm / 2) / len;
    return {x: w.start.x + (w.end.x - w.start.x) * t, y: w.start.y + (w.end.y - w.start.y) * t, wall: w, ux: (w.end.x - w.start.x) / len, uy: (w.end.y - w.start.y) / len};
  }
  function openingRooms(project, o, displayName) {
    const c = openingCenter(project, o); if (!c) return [];
    const off = c.wall.thicknessMm / 2 + 150, out = [];
    for (const n of [[c.uy, -c.ux], [-c.uy, c.ux]]) { const r = roomOfPoint(project, {x: c.x + n[0] * off, y: c.y + n[1] * off}); if (r && !out.some(x => x.id === r.room.id)) out.push({id: r.room.id, name: roomName(r.room, r.index, displayName)}); }
    return out;
  }
  function describe(project, target, {displayName} = {}) {
    if (!target) return null;
    if (target.type === 'room') {
      const index = project.rooms.findIndex(r => r.id === target.id), r = project.rooms[index]; if (!r) return null;
      const name = roomName(r, index, displayName), poly = pts(r.polygon), [cx, cy] = centroid(poly), b = bbox(poly);
      return {type: 'room', id: r.id, name, roomId: r.id, anchor: {kind: 'room', roomId: r.id, label: name},
        sizeMm: {areaM2: Math.round(area(poly) / 1e4) / 100, width: Math.round(b[2] - b[0]), depth: Math.round(b[3] - b[1])}, centerMm: {x: Math.round(cx), y: Math.round(cy)}};
    }
    if (target.type === 'opening') {
      const o = project.openings.find(x => x.id === target.id); if (!o) return null;
      const rooms = openingRooms(project, o, displayName), c = openingCenter(project, o), base = OPENING[o.kind] || 'Hueco';
      const name = rooms.length ? `${base} · ${rooms.map(r => r.name).join(' / ')}` : base;
      const elementType = o.kind === 'window' ? 'window' : o.kind === 'door' || o.kind === 'sliding-door' ? 'door' : null;
      const anchor = elementType ? {kind: 'element', elementId: o.id, elementType, ...(rooms[0] ? {roomId: rooms[0].id} : {}), label: name}
        : {kind: 'point', x: Math.round(c.x), y: Math.round(c.y), ...(rooms[0] ? {roomId: rooms[0].id} : {}), label: name};
      return {type: 'opening', kind: o.kind, id: o.id, name, roomId: rooms[0] ? rooms[0].id : null, rooms: rooms.map(r => r.id), hostWallId: o.wallId, anchor,
        sizeMm: {width: o.widthMm, height: o.heightMm, sill: o.sillHeightMm}, centerMm: {x: Math.round(c.x), y: Math.round(c.y)}};
    }
    if (target.type === 'object') {
      const o = project.objects.find(x => x.id === target.id); if (!o) return null;
      const r = roomOfPoint(project, o.position), base = displayName ? displayName(o.name, o.type) : o.name;
      const label = typeof base === 'string' && base.trim() && !CJK.test(base) ? base.trim() : 'Elemento';
      const name = r ? `${label} · ${roomName(r.room, r.index, displayName)}` : label;
      return {type: 'object', id: o.id, objectType: o.type, name, roomId: r ? r.room.id : null, anchor: {kind: 'element', elementId: o.id, elementType: 'object', ...(r ? {roomId: r.room.id} : {}), label: name},
        sizeMm: {width: o.size.widthMm, depth: o.size.depthMm, ...(o.size.heightMm ? {height: o.size.heightMm} : {})}, centerMm: {x: o.position.x, y: o.position.y}};
    }
    if (target.type === 'wall') {
      const w = project.walls.find(x => x.id === target.id); if (!w) return null;
      const len = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), mid = {x: (w.start.x + w.end.x) / 2, y: (w.start.y + w.end.y) / 2};
      const ux = (w.end.x - w.start.x) / (len || 1), uy = (w.end.y - w.start.y) / (len || 1), off = w.thicknessMm / 2 + 150, rooms = [];
      // Sample along the wall: its middle may fall on a junction with another wall, where no room is drawn.
      for (let k = 1; k <= 9; k++) for (const n of [[uy, -ux], [-uy, ux]]) {
        const at = {x: w.start.x + (w.end.x - w.start.x) * k / 10 + n[0] * off, y: w.start.y + (w.end.y - w.start.y) * k / 10 + n[1] * off}, r = roomOfPoint(project, at);
        if (r && !rooms.some(x => x.id === r.room.id)) rooms.push({id: r.room.id, name: roomName(r.room, r.index, displayName)});
      }
      const kind = w.structure === 'exterior' ? 'Muro exterior' : 'Muro';
      const name = rooms.length ? `${kind} · ${rooms.map(r => r.name).join(' / ')}` : kind;
      // Review notes have no wall anchor: a point at the middle of the wall keeps the note findable.
      return {type: 'wall', id: w.id, name, roomId: rooms[0] ? rooms[0].id : null, rooms: rooms.map(r => r.id), structure: w.structure,
        anchor: {kind: 'point', x: Math.round(mid.x), y: Math.round(mid.y), ...(rooms[0] ? {roomId: rooms[0].id} : {}), label: name},
        sizeMm: {length: Math.round(len), height: w.heightMm, thickness: w.thicknessMm}, centerMm: {x: Math.round(mid.x), y: Math.round(mid.y)}};
    }
    return null;
  }

  // ── PointContext (RUBIK v1) ────────────────────────────────────────────────────────────────────────────────────────
  // Ids are authoritative; sizes come from sizeMm («una imagen no es una medida»). No image unless the caller adds one.
  function buildContext(project, geometry, {askId, capturedAt, gesture = 'click', point = null, rect = null, targets = [], view = 'plan', revision = null, displayName, suggestion} = {}) {
    if (!/^ask_[A-Za-z0-9_-]{4,60}$/.test(askId || '')) throw new TypeError('askId «ask_…» required');
    if (!['click', 'multi', 'region'].includes(gesture)) throw new TypeError('gesture');
    const described = gesture === 'region' ? [] : targets.map(t => describe(project, t, {displayName})).filter(Boolean);
    if (gesture !== 'region' && !described.length) throw new TypeError('a click needs at least one target');
    const ctx = {kind: KIND, version: VERSION, askId, capturedAt: capturedAt || new Date().toISOString(), source: 'editor', view, gesture,
      project: {id: project.id, ...(revision ? {revision} : {})}, targets: described};
    if (point) ctx.pointMm = {x: Math.round(point.x), y: Math.round(point.y)};
    if (gesture === 'region') { if (!rect) throw new TypeError('region needs rect'); ctx.region = regionPick(project, geometry, rect); }
    if (suggestion) ctx.suggestion = suggestion;
    return ctx;
  }
  // Before acting, the host checks the context still names this project's elements (the scene may have changed).
  function checkContext(project, ctx) {
    const errors = [];
    if (!ctx || ctx.kind !== KIND || ctx.version !== VERSION) errors.push('formato');
    else {
      if (ctx.project.id !== project.id) errors.push('otro proyecto');
      const exists = t => t.type === 'room' ? project.rooms.some(r => r.id === t.id) : t.type === 'opening' ? project.openings.some(o => o.id === t.id) : t.type === 'object' ? project.objects.some(o => o.id === t.id) : project.walls.some(w => w.id === t.id);
      for (const t of ctx.targets) if (!exists(t)) errors.push(`ya no existe ${t.id}`);
    }
    return {ok: !errors.length, errors};
  }

  // ── Local suggestions (no model call) ─────────────────────────────────────────────────────────────────────────────
  function suggestionsFor(project, target) {
    if (!target) return [];
    if (target.type === 'room') {
      const r = project.rooms.find(x => x.id === target.id), poly = r ? pts(r.polygon) : [];
      const furnished = (project.objects || []).some(o => inside(o.position, poly));
      return [
        {id: 'room-area', text: '¿Cuántos m² tiene?'},
        furnished ? {id: 'room-rearrange', text: 'Reorganiza los muebles'} : {id: 'room-furnish', text: 'Amuebla esta estancia'},
        {id: 'room-floor', text: 'Cambia el suelo', operation: 'set_room_floor_material'}
      ];
    }
    if (target.type === 'opening') {
      const o = project.openings.find(x => x.id === target.id);
      return [{id: 'opening-rooms', text: '¿A qué estancias da?'}, {id: 'opening-wider', text: o && o.kind === 'window' ? 'Hazla más ancha' : 'Hazla más ancha (paso)'}, {id: 'opening-size', text: '¿Qué medidas tiene?'}];
    }
    if (target.type === 'object') return [{id: 'object-right', text: 'Muévelo 30 cm a la derecha', operation: 'move_object'}, {id: 'object-rotate', text: 'Gíralo 90°', operation: 'move_object'}, {id: 'object-size', text: '¿Qué medidas tiene?'}];
    if (target.type === 'wall') return [{id: 'wall-kind', text: '¿Qué tipo de muro es?'}, {id: 'wall-length', text: '¿Cuánto mide?'}, {id: 'wall-opening', text: 'Abre un hueco aquí'}];
    return [];
  }

  // ── Pin: anchored in the element's own frame, so it follows the element ───────────────────────────────────────────
  function pinAnchor(project, target, point) {
    if (target.type === 'object') {
      const o = project.objects.find(x => x.id === target.id), a = -o.rotationDeg * Math.PI / 180, dx = point.x - o.position.x, dy = point.y - o.position.y;
      return {type: 'object', id: o.id, local: {x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a)}};
    }
    if (target.type === 'opening') {
      const o = project.openings.find(x => x.id === target.id), c = openingCenter(project, o), along = (point.x - c.x) * c.ux + (point.y - c.y) * c.uy;
      return {type: 'opening', id: o.id, local: {t: Math.max(-0.5, Math.min(0.5, along / o.widthMm))}};
    }
    if (target.type === 'wall') {
      const w = project.walls.find(x => x.id === target.id), len = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y);
      return {type: 'wall', id: w.id, local: {t: Math.max(0, Math.min(1, ((point.x - w.start.x) * (w.end.x - w.start.x) + (point.y - w.start.y) * (w.end.y - w.start.y)) / (len * len)))}};
    }
    const r = project.rooms.find(x => x.id === target.id), [cx, cy] = centroid(pts(r.polygon));
    return {type: 'room', id: r.id, local: {x: point.x - cx, y: point.y - cy}};
  }
  // Where the pin is NOW; null when its element is gone (the pin says so instead of floating somewhere wrong).
  function pinPosition(project, anchor) {
    if (anchor.type === 'object') { const o = project.objects.find(x => x.id === anchor.id); if (!o) return null; const a = o.rotationDeg * Math.PI / 180, {x, y} = anchor.local; return {x: o.position.x + x * Math.cos(a) - y * Math.sin(a), y: o.position.y + x * Math.sin(a) + y * Math.cos(a)}; }
    if (anchor.type === 'opening') { const o = project.openings.find(x => x.id === anchor.id); if (!o) return null; const c = openingCenter(project, o); if (!c) return null; return {x: c.x + c.ux * anchor.local.t * o.widthMm, y: c.y + c.uy * anchor.local.t * o.widthMm}; }
    if (anchor.type === 'wall') { const w = project.walls.find(x => x.id === anchor.id); if (!w) return null; return {x: w.start.x + (w.end.x - w.start.x) * anchor.local.t, y: w.start.y + (w.end.y - w.start.y) * anchor.local.t}; }
    const r = project.rooms.find(x => x.id === anchor.id); if (!r) return null; const [cx, cy] = centroid(pts(r.polygon)); return {x: cx + anchor.local.x, y: cy + anchor.local.y};
  }

  // ── Pin state machine ─────────────────────────────────────────────────────────────────────────────────────────────
  // sent → queued → working ⇄ needs-input → answered | proposed → applied | discarded | stale ; no-change ; error.
  const OPEN = ['sent', 'queued', 'working', 'needs-input'];
  function createPin({askId, text, anchor, targetIds = []}) { return {askId, text, anchor, targetIds: [...targetIds], state: 'sent', history: ['sent']}; }
  function reducePin(pin, event) {
    const to = (state, extra = {}) => Object.assign({}, pin, extra, {state, history: [...pin.history, state]});
    if (event.type === 'status') {
      const s = event.status;
      if (s.askId !== pin.askId || !OPEN.includes(pin.state)) return pin;
      if (s.status === 'queued') return pin.state === 'sent' ? to('queued') : pin;
      if (s.status === 'working') return to('working', {sentence: s.sentence || pin.sentence, question: undefined});
      if (s.status === 'asking') return to('needs-input', {question: s.question});
      if (s.status === 'ended') {
        if (s.outcome === 'errored') return to('error', {error: s.error || 'Error del asistente'});
        // RUBIK: the assistant never writes. A host that reports a write without a proposal breaks the boundary.
        if (s.wroteScene) return to('error', {error: 'El asistente no puede cambiar el proyecto sin una propuesta confirmada.', code: 'direct-write'});
        if (s.proposal) return to('proposed', {proposal: s.proposal, answer: s.answer});
        if (s.asked) return to('needs-input', {question: s.question || pin.question});
        if (s.answer) return to('answered', {answer: s.answer});
        return to('no-change');
      }
      return pin;
    }
    if (event.type === 'confirm') {
      if (pin.state !== 'proposed') return pin;
      const r = event.result;
      if (r && r.ok) return to('applied', {diff: r.diff});
      if (r && r.error && r.error.code === 'revision_mismatch') return to('stale', {error: r.error.message});
      return to('error', {error: (r && r.error && r.error.message) || 'No se pudo aplicar'});
    }
    if (event.type === 'discard') return pin.state === 'proposed' ? to('discarded') : pin;
    return pin;
  }
  const PIN_LABEL = Object.freeze({sent: 'Enviada', queued: 'En cola', working: 'Trabajando', 'needs-input': 'Necesita tu respuesta', answered: 'Respondida',
    proposed: 'Propuesta pendiente de confirmar', applied: 'Aplicada', discarded: 'Descartada', stale: 'El proyecto cambió: pide una nueva', 'no-change': 'Sin cambios', error: 'Error'});

  // ── Host boundary: an ask is never dropped; a refusal comes back with its reason ──────────────────────────────────
  function createHost() {
    let handler = null, busy = false;
    return {
      register(fn) { handler = typeof fn === 'function' ? fn : null; return () => { if (handler === fn) handler = null; }; },
      available: () => !!handler,
      setBusy(v) { busy = !!v; },
      async submit(ask) {
        if (!handler) return {ok: false, code: 'no-handler', message: 'No hay asistente disponible: la pregunta no se ha enviado.'};
        if (busy) return {ok: false, code: 'busy', message: 'El asistente está ocupado: tu pregunta se conserva.'};
        try { const r = await handler(ask); return r && r.ok ? {ok: true} : {ok: false, code: (r && r.code) || 'refused', message: (r && r.message) || 'El asistente no aceptó la pregunta.'}; }
        catch (e) { return {ok: false, code: 'handler-error', message: 'El asistente falló al recibir la pregunta: ' + String(e && e.message || e).slice(0, 160)}; }
      }
    };
  }

  // A pointed question kept as a client/professional observation (js/review-notes-core.js `add`).
  function toReviewNote(ctx, text) {
    const t = ctx.targets[0];
    const anchor = t ? t.anchor : ctx.pointMm ? {kind: 'point', x: ctx.pointMm.x, y: ctx.pointMm.y, label: 'Zona señalada'} : {kind: 'project'};
    return {anchor, text: String(text || '').trim()};
  }

  const api = Object.freeze({VERSION, KIND, PIN_LABEL, candidatesAt, pick, regionPick, describe, buildContext, checkContext, suggestionsFor,
    pinAnchor, pinPosition, createPin, reducePin, createHost, toReviewNote});
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RubikPointAskLab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
