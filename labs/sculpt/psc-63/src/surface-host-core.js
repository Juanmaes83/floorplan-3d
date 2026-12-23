/* SCULPT PSC-63 · Colocar objetos sobre superficies: pared, techo, encimera o mesa, y suelo.
 * Principio del donante (pascalorg/editor@297a880: core/services/surface-hosting, hosting, item-slab-support,
 * editor/active-placement-surface), sin copiar código: el objeto se coloca SOBRE un soporte y su altura se deduce
 * del soporte (cara de un muro y altura de montaje; techo y descuelgue; tapa de un mueble).
 * No cambia el contrato: FloorPlanProjectV1 ya tiene `elevationMm` (opcional) en los objetos. El soporte NO se
 * guarda: se deduce de la geometría (hostOf), para que ninguna herramienta lo deje desfasado.
 * Autoridades del producto: FloorPlanCore.validate (estricto), FloorPlanTracing.footprint/warnings,
 * FloorPlanLayoutReview y FloorPlanOpenings.spanSides. Solo PROPONE: no escribe. UMD: window.RubikSurfaceHostLab. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.RubikSurfaceHostLab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const TOL = 5, MIN_HEADROOM_MM = 2100, OVER_FURNITURE_MM = 600;
  // Muebles cuya tapa sirve de soporte (lo que en el donante son superficies de apoyo). Los demás no.
  const SUPPORT = new Set(['table', 'roundtable', 'coffeetable', 'sidetable', 'desk', 'counter', 'island', 'dresser', 'nightstand', 'tvstand', 'cabinet', 'bookshelf', 'vanity']);
  const req = n => { try { return typeof require === 'function' ? require(n) : null; } catch { return null; } };
  const deps = d => ({
    Core: d?.Core || root.FloorPlanCore || req('../../../../js/project-core.js'),
    Tracing: d?.Tracing || root.FloorPlanTracing || req('../../../../js/tracing-core.js'),
    Review: d?.Review || root.FloorPlanLayoutReview || req('../../../../js/layout-review.js'),
    Openings: d?.Openings || root.FloorPlanOpenings || req('../../../../js/opening-edit.js')
  });
  const clone = v => JSON.parse(JSON.stringify(v));
  const sub = (a, b) => ({x: a.x - b.x, y: a.y - b.y}), dot = (a, b) => a.x * b.x + a.y * b.y, crs = (a, b) => a.x * b.y - a.y * b.x;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const mm = n => `${(n / 1000).toFixed(2).replace('.', ',')} m`;
  const inside = (poly, q) => { let yes = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) yes = !yes; } return yes; };
  const centroid = poly => { let a = 0, x = 0, y = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], c = p.x * q.y - q.x * p.y; a += c; x += (p.x + q.x) * c; y += (p.y + q.y) * c; }); return {x: x / (3 * a), y: y / (3 * a)}; };
  // Huella girada (misma convención que el producto: giro horario en planta, y hacia abajo; el fondo del objeto es -y local).
  const footprint = o => { const a = (o.rotationDeg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), hw = o.size.widthMm / 2, hd = o.size.depthMm / 2;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({x: o.position.x + x * hw * c - y * hd * s, y: o.position.y + x * hw * s + y * hd * c})); };
  // ¿Se solapan dos rectángulos girados? (ejes separadores, tolerancia TOL para el contacto).
  const overlap = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 4; i++) { const e = sub(P[(i + 1) % 4], P[i]), n = {x: -e.y, y: e.x}, L = Math.hypot(n.x, n.y), u = {x: n.x / L, y: n.y / L};
    const pa = A.map(q => dot(q, u)), pb = B.map(q => dot(q, u)); if (Math.max(...pa) <= Math.min(...pb) + TOL || Math.max(...pb) <= Math.min(...pa) + TOL) return false; } return true; };
  const span = o => Number.isInteger(o.size?.heightMm) ? [o.elevationMm || 0, (o.elevationMm || 0) + o.size.heightMm] : null;
  const name = o => o?.name || 'El objeto';
  const TEXT = {
    invalid_input: 'Indica el objeto y el soporte: pared, techo, la tapa de un mueble o el suelo.',
    not_found: 'No se encuentra el objeto, la estancia o el soporte.',
    height_unknown: 'Para colgarlo o apoyarlo hace falta su altura (size.heightMm).',
    not_room_wall: 'Ese muro no cierra la estancia del objeto.',
    off_wall: 'El objeto no cabe en ese tramo de pared.',
    above_wall: 'El objeto sobresaldría por encima del muro.',
    covers_opening: 'El objeto taparía una puerta o una ventana.',
    vertical_clash: 'El objeto chocaría en altura con otro mueble.',
    low_clearance: 'Colgaría demasiado bajo.',
    not_a_support: 'Ese mueble no sirve de apoyo.',
    off_support: 'El objeto no queda entero sobre la tapa del mueble.',
    invalid_result: 'El resultado no supera la validación del proyecto.'
  };
  const fail = (code, message, detail = null) => ({ok: false, code, message: message || TEXT[code], detail});

  function roomOf(project, o) { return project.rooms.find(r => r.id === o.roomId) || project.rooms.find(r => inside(r.polygon, o.position)) || null; }
  // Techo de la estancia: lo dan sus muros (el más bajo). Se dice de dónde sale.
  function ceiling(project, room) {
    const faces = wallFaces(project, room), hs = faces.map(f => f.wall.heightMm).filter(Number.isInteger);
    return hs.length ? {heightMm: Math.min(...hs), source: 'muros de la estancia'} : {heightMm: project.defaults?.wallHeightMm || null, source: 'altura por defecto del proyecto'};
  }
  // Tramos de pared de una estancia: cada lado de su contorno que está en la cara de un muro activo.
  function wallFaces(project, room) {
    const out = [];
    room.polygon.forEach((a, i) => { const b = room.polygon[(i + 1) % room.polygon.length], L = dist(a, b); if (L < 1) return;
      for (const w of project.walls.filter(x => x.status !== 'demolished')) { const W = dist(w.start, w.end), u = {x: (w.end.x - w.start.x) / W, y: (w.end.y - w.start.y) / W};
        const off = q => crs(u, sub(q, w.start)), oa = off(a), ob = off(b), h = w.thicknessMm / 2;
        if (Math.abs(Math.abs(oa) - h) > TOL || Math.abs(Math.abs(ob) - h) > TOL || Math.sign(oa) !== Math.sign(ob)) continue;
        const c = centroid(room.polygon), side = Math.sign(off(c)); if (side !== Math.sign(oa)) continue;
        const n = {x: -u.y * side, y: u.x * side}; // normal hacia dentro de la estancia
        out.push({wall: w, a, b, n, along: [dot(sub(a, w.start), u), dot(sub(b, w.start), u)].sort((x, y) => x - y), u}); break; } });
    return out;
  }
  const rotFor = n => ((Math.round(Math.atan2(-n.x, n.y) * 180 / Math.PI) % 360) + 360) % 360;

  /** Coloca `objectId` sobre un soporte. host: {kind:'wall', wallId, alongMm, mountMm} | {kind:'ceiling', dropMm}
   *  | {kind:'top', supportId, at?:{x,y}} | {kind:'floor'}. Devuelve {ok, next, report} o {ok:false, code, message}. */
  function place(project, objectId, host = {}, d) {
    const {Core, Review, Openings} = deps(d);
    const o0 = project.objects.find(x => x.id === objectId); if (!o0) return fail('not_found');
    if (!host || !['wall', 'ceiling', 'top', 'floor'].includes(host.kind)) return fail('invalid_input');
    const next = clone(project), o = next.objects.find(x => x.id === objectId), room = roomOf(project, o0);
    if (host.kind !== 'floor' && !Number.isInteger(o0.size.heightMm)) return fail('height_unknown', `Para ${host.kind === 'wall' ? 'colgar' : 'colocar'} ${name(o0)} hace falta su altura.`);
    let report = {kind: host.kind};
    if (host.kind === 'wall') {
      if (!Number.isInteger(host.alongMm) || !Number.isInteger(host.mountMm) || host.mountMm < 0) return fail('invalid_input');
      if (!room) return fail('not_found');
      const f = wallFaces(project, room).find(x => x.wall.id === host.wallId);
      if (!f) return fail('not_room_wall', `Ese muro no cierra ${room.name}.`);
      const half = o0.size.widthMm / 2, lo = host.alongMm - half, hi = host.alongMm + half;
      if (lo < f.along[0] - TOL || hi > f.along[1] + TOL) return fail('off_wall', `${name(o0)} no cabe ahí: ese tramo de pared va de ${mm(f.along[0])} a ${mm(f.along[1])} y el objeto ocuparía de ${mm(lo)} a ${mm(hi)}.`);
      const top = host.mountMm + o0.size.heightMm;
      if (top > f.wall.heightMm) return fail('above_wall', `${name(o0)} llegaría a ${mm(top)} y el muro mide ${mm(f.wall.heightMm)}.`);
      for (const op of project.openings.filter(x => x.wallId === f.wall.id)) {
        const oz = [op.sillHeightMm || 0, (op.sillHeightMm || 0) + op.heightMm];
        if (Math.min(hi, op.offsetMm + op.widthMm) > Math.max(lo, op.offsetMm) + TOL && Math.min(top, oz[1]) > Math.max(host.mountMm, oz[0]) + TOL) {
          return fail('covers_opening', `${name(o0)} taparía ${openingName(project, op, Openings)}: el hueco llega a ${mm(oz[1])}.`, {openingId: op.id}); }
      }
      const p = {x: f.wall.start.x + f.u.x * host.alongMm + f.n.x * (f.wall.thicknessMm / 2 + o0.size.depthMm / 2), y: f.wall.start.y + f.u.y * host.alongMm + f.n.y * (f.wall.thicknessMm / 2 + o0.size.depthMm / 2)};
      o.position = {x: Math.round(p.x), y: Math.round(p.y)}; o.rotationDeg = rotFor(f.n); o.elevationMm = host.mountMm;
      report = {...report, wallId: f.wall.id, mountMm: host.mountMm, topMm: top};
    } else if (host.kind === 'ceiling') {
      if (!Number.isInteger(host.dropMm) || host.dropMm < 0) return fail('invalid_input');
      if (host.at) { o.position = {x: Math.round(host.at.x), y: Math.round(host.at.y)}; if (!inside(room.polygon, o.position)) return fail('not_found', `Ese punto no está dentro de ${room.name}.`); }
      if (!room) return fail('not_found');
      const c = ceiling(project, room), bottom = c.heightMm - host.dropMm - o0.size.heightMm;
      if (bottom < 0) return fail('low_clearance', `${name(o0)} llegaría al suelo.`);
      const below = project.objects.filter(x => x.id !== o0.id && span(x) && overlap(footprint(x), footprint(o)));
      const need = below.length ? Math.max(...below.map(x => span(x)[1])) + OVER_FURNITURE_MM : MIN_HEADROOM_MM;
      if (bottom < need) return fail('low_clearance', below.length
        ? `${name(o0)} quedaría a ${mm(bottom - Math.max(...below.map(x => span(x)[1])))} de ${andList(below.map(name))}; deja al menos ${mm(OVER_FURNITURE_MM)}.`
        : `${name(o0)} quedaría a ${mm(bottom)} del suelo en una zona de paso; deja al menos ${mm(MIN_HEADROOM_MM)}.`, {bottomMm: bottom, needMm: need});
      o.elevationMm = bottom; report = {...report, ceilingMm: c.heightMm, ceilingSource: c.source, dropMm: host.dropMm, bottomMm: bottom, over: below.map(x => x.id)};
    } else if (host.kind === 'top') {
      const s = project.objects.find(x => x.id === host.supportId); if (!s || s.id === o0.id) return fail('not_found');
      if (!SUPPORT.has(s.type)) return fail('not_a_support', `${name(s)} no sirve de apoyo en este laboratorio.`);
      if (!Number.isInteger(s.size.heightMm)) return fail('height_unknown', `Falta la altura de ${name(s)} para saber dónde queda su tapa.`);
      if (host.at) o.position = {x: Math.round(host.at.x), y: Math.round(host.at.y)};
      const S = footprint(s), out = footprint(o).filter(q => !inside(S, q) && !S.some((a, i) => Math.abs(crs(sub(S[(i + 1) % 4], a), sub(q, a))) / dist(a, S[(i + 1) % 4]) < TOL));
      if (out.length) return fail('off_support', `${name(o0)} no queda entero sobre ${name(s)}.`);
      o.elevationMm = (s.elevationMm || 0) + s.size.heightMm; o.roomId = s.roomId ?? o.roomId; report = {...report, supportId: s.id, elevationMm: o.elevationMm};
    } else { delete o.elevationMm; report = {...report, elevationMm: 0}; }
    if (o.elevationMm === 0) delete o.elevationMm;
    // Choques en altura con otros objetos: huellas que se pisan y alturas que se cruzan. Lo que va encima de su soporte, no.
    const z = span(o);
    for (const x of next.objects) { if (x.id === o.id || (host.kind === 'top' && x.id === host.supportId)) continue; const zx = span(x);
      if (!zx || !z || !overlap(footprint(x), footprint(o))) continue;
      if (Math.min(z[1], zx[1]) > Math.max(z[0], zx[0]) + TOL) return fail('vertical_clash', `${name(o0)} chocaría con ${name(x)}: ${name(o0)} va de ${mm(z[0])} a ${mm(z[1])} y ${name(x)} de ${mm(zx[0])} a ${mm(zx[1])}.`, {with: x.id}); }
    try { Core.validate(next, {strict: true}); } catch (e) { return fail('invalid_result', null, {error: e.message}); }
    report.planOverlaps = verticalReview(next, d).filter(f => f.objects.includes(o.id)).map(f => ({code: f.code, with: f.code === 'puerta' ? f.openingId : f.objects.find(id => id !== o.id), verdict: f.verdict, message: f.message}));
    return {ok: true, next, report: {format: 'rubik-sota.surface-host', version: '0.1.0', objectId, ...report, host: hostOf(next, objectId)}};
  }
  function openingName(project, op, Openings) {
    const w = project.walls.find(x => x.id === op.wallId), s = Openings.spanSides(project, w, op.offsetMm, op.offsetMm + op.widthMm);
    const rooms = [s.left, s.right].filter(x => x.roomId).map(x => project.rooms.find(r => r.id === x.roomId)?.name);
    const what = op.kind === 'door' ? 'la puerta' : op.kind === 'window' ? 'la ventana' : 'el hueco';
    return rooms.length === 2 ? `${what} entre ${rooms[0]} y ${rooms[1]}` : rooms.length ? `${what} de ${rooms[0]}` : what;
  }
  const andList = l => l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;

  /** Sobre qué se apoya un objeto, deducido de la geometría (no se guarda). */
  function hostOf(project, objectId) {
    const o = project.objects.find(x => x.id === objectId); if (!o) return null;
    const e = o.elevationMm || 0, room = roomOf(project, o), fp = footprint(o);
    if (room) for (const f of wallFaces(project, room)) { const back = [fp[0], fp[1]], on = back.every(q => Math.abs(dot(sub(q, f.a), f.n)) <= TOL);
      if (on && rotFor(f.n) === (o.rotationDeg || 0) && e > 0) return {kind: 'wall', wallId: f.wall.id, mountMm: e}; }
    const s = project.objects.find(x => x.id !== o.id && SUPPORT.has(x.type) && span(x) && span(x)[1] === e && fp.every(q => inside(footprint(x), q) || footprint(x).some((a, i, S) => Math.abs(crs(sub(S[(i + 1) % 4], a), sub(q, a))) / dist(a, S[(i + 1) % 4]) < TOL)));
    if (s && e > 0) return {kind: 'top', supportId: s.id};
    if (e === 0) return {kind: 'floor'};
    if (room && span(o)) { const c = ceiling(project, room); if (c.heightMm && span(o)[1] <= c.heightMm && Math.abs(span(o)[1] - c.heightMm) > TOL) return {kind: 'ceiling', dropMm: c.heightMm - span(o)[1]}; }
    return {kind: 'unsupported', message: `${name(o)} está a ${mm(e)} del suelo y no se apoya en ninguna pared, techo ni mueble.`};
  }

  /** La revisión del producto compara huellas en planta y declara que no mira la altura. Aquí se añade la altura:
   *  cada «solape» se marca como real (se cruzan en altura), libre (uno encima del otro) o sin datos (falta una altura). */
  function verticalReview(project, d) {
    const {Review, Openings} = deps(d);
    const rev = Review.review(project).findings;
    // Una hoja de puerta barre desde el suelo hasta la altura del hueco: lo que cuelga por encima no la estorba.
    const doors = rev.filter(f => f.code === 'puerta').map(f => { const op = project.openings.find(x => x.id === f.openingId), o = project.objects.find(x => x.id === f.objects.find(id => id !== f.openingId)), so = span(o);
      const verdict = !so || !Number.isInteger(op?.heightMm) ? 'sin-datos' : so[0] >= op.heightMm - TOL ? 'libre-en-altura' : 'real';
      return {code: 'puerta', objects: [o.id], openingId: op?.id, verdict, message: verdict === 'libre-en-altura' ? `${name(o)} está en el barrido de ${openingName(project, op, Openings)} en planta, pero cuelga por encima de ella.` : verdict === 'real' ? `${name(o)} estorba a ${openingName(project, op, Openings)}.` : `Falta la altura de ${name(o)} para saberlo.`}; });
    return [...rev.filter(f => f.code === 'solape').map(f => {
      const [a, b] = f.objects.map(id => project.objects.find(o => o.id === id)), sa = span(a), sb = span(b);
      const verdict = !sa || !sb ? 'sin-datos' : Math.min(sa[1], sb[1]) > Math.max(sa[0], sb[0]) + TOL ? 'real' : 'libre-en-altura';
      return {code: 'solape', objects: f.objects, verdict, message: verdict === 'libre-en-altura' ? `${name(a)} y ${name(b)} se pisan en planta, pero uno va encima del otro.` : verdict === 'real' ? `${name(a)} y ${name(b)} chocan.` : `Falta la altura de ${!sa ? name(a) : name(b)} para saberlo.`};
    }), ...doors];
  }

  /** Lo que queda en el aire: objetos con altura que no se apoyan en nada (datos importados o editados a mano). */
  function audit(project) { return project.objects.map(o => ({id: o.id, host: hostOf(project, o.id)})).filter(x => x.host.kind === 'unsupported'); }

  /** Lote para la escritura protegida (PSC-41): una actualización completa del objeto. */
  const toBatch = (before, next, objectId) => ({title: 'Colocar sobre una superficie', ops: [{op: 'update', collection: 'objects', id: objectId, data: clone(next.objects.find(o => o.id === objectId)), replace: true}]});

  return Object.freeze({VERSION: '0.1.0', SUPPORT: [...SUPPORT], MIN_HEADROOM_MM, OVER_FURNITURE_MM, CODES: Object.freeze(Object.keys(TEXT)), place, hostOf, verticalReview, audit, wallFaces, ceiling, footprint, toBatch});
});
