/* PSC-03 · Estancias que salen de los muros, como PROPUESTA revisable (núcleo puro: sin DOM, sin red, nunca escribe solo).
 *
 * La piedra del laboratorio trazaba la red de EJES de muro. En los planos reales de RUBIK los muros se tocan por la CARA
 * (el proyecto de ejemplo: 0 de 13 estancias reconocidas), así que aquí se trabaja con el CUERPO de cada muro: los bordes
 * de todos los cuerpos forman un grafo plano y sus caras que no pisa ningún muro son los espacios libres, ya medidos a
 * caras interiores, que es como RUBIK guarda una estancia. Vale con cualquier ángulo, grosor o encuentro.
 *
 *  · create: espacio cerrado sin estancia · split: un muro nuevo parte una estancia · merge: varias estancias en un mismo
 *    espacio (sólo viene marcado si las separaba un muro que se retira; si no, puede ser un espacio abierto a propósito) ·
 *    reshape: la estancia se aparta de las caras de sus muros (nunca viene marcado).
 *  · Al partir, la estancia conserva id, nombre y acabados en la parte mayor; la otra hereda el suelo.
 *  · `apply` sólo aplica lo aceptado, sobre el mismo estado con el que se detectó. Ningún nombre existente se cambia.
 * Principio de pascalorg/editor (MIT), reimplementado sin copiar código. Unidades mm. window.RubikRoomsFromWalls / module.exports. */
(function (root, factory) {
  const api = factory(() => root.FloorPlanCore || (typeof require === 'function' ? require('./project-core.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = api; else root.RubikRoomsFromWalls = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (core) {
  'use strict';
  const DEFAULTS = Object.freeze({
    snapMm: 20,          // dos cuerpos de muro a menos de esto se tocan
    gapMm: 400,          // un extremo suelto a menos de esto de otro muro «casi cierra»
    minAreaM2: 0.5,      // espacios menores (cámaras, patinillos) no se proponen
    fitIoU: 0.97,        // por encima, la estancia coincide con sus muros (retranqueos y pilastras no son un aviso)
    matchIoU: 0.9, adoptShare: 0.5, adoptCover: 0.5,
  });
  const NODE_MM = 0.6;   // dos vértices a menos de esto son el mismo nudo del grafo

  // ---------- geometría básica ----------
  const sub = (a, b) => ({x: a.x - b.x, y: a.y - b.y});
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const crs = (a, b) => a.x * b.y - a.y * b.x;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const area = ring => { let s = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; s += p.x * q.y - q.x * p.y; } return s / 2; };
  const m2 = mm2 => Math.abs(mm2) / 1e6;
  function segDist(p, a, b) {
    const d = sub(b, a), L2 = dot(d, d);
    const t = L2 ? Math.max(0, Math.min(1, dot(sub(p, a), d) / L2)) : 0;
    return {d: dist(p, {x: a.x + d.x * t, y: a.y + d.y * t}), t, at: {x: a.x + d.x * t, y: a.y + d.y * t}};
  }
  function inside(pt, ring) {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  function properCross(a, b, c, d) {
    const r = sub(b, a), s = sub(d, c), den = crs(r, s);
    if (Math.abs(den) < 1e-12) return null;
    const t = crs(sub(c, a), s) / den, u = crs(sub(c, a), r) / den;
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9 ? {t, u, p: {x: a.x + r.x * t, y: a.y + r.y * t}} : null;
  }
  function selfIntersects(ring) {
    const n = ring.length;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (properCross(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) return true;
    }
    return false;
  }
  // Positivo y empezando por el vértice de arriba a la izquierda, sin repetidos ni vértices alineados.
  function normalize(ring) {
    let r = ring.map(p => ({x: Math.round(p.x), y: Math.round(p.y)}));
    r = r.filter((p, i) => { const q = r[(i + 1) % r.length]; return p.x !== q.x || p.y !== q.y; });
    let changed = true;
    while (changed && r.length > 3) {
      changed = false;
      for (let i = 0; i < r.length; i++) {
        const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length];
        if (crs(sub(b, a), sub(c, b)) === 0 || (dot(sub(b, a), sub(c, b)) > 0 && segDist(b, a, c).d <= 1)) { r.splice(i, 1);   // medio milímetro de redondeo no es un vértice
          changed = true; break; }
      }
    }
    if (area(r) < 0) r.reverse();
    let k = 0;
    r.forEach((p, i) => { if (p.y < r[k].y || (p.y === r[k].y && p.x < r[k].x)) k = i; });
    return r.slice(k).concat(r.slice(0, k));
  }
  // Triangulación por orejas (polígono simple, orientación positiva).
  function triangulate(ring) {
    const pts = area(ring) < 0 ? ring.slice().reverse() : ring.slice(), out = [];
    let guard = 0;
    while (pts.length > 3 && guard++ < 10000) {
      let cut = false;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
        const k = crs(sub(b, a), sub(c, b));
        if (k === 0) { pts.splice(i, 1); cut = true; break; }
        if (k < 0) continue;
        const tri = [a, b, c];
        if (pts.some(p => p !== a && p !== b && p !== c && !(p.x === a.x && p.y === a.y) && !(p.x === b.x && p.y === b.y) && !(p.x === c.x && p.y === c.y) && inTri(p, tri))) continue;
        out.push(tri); pts.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (pts.length === 3 && area(pts) > 0) out.push(pts.slice());
    return out;
  }
  function inTri(p, [a, b, c]) {
    const d1 = crs(sub(b, a), sub(p, a)), d2 = crs(sub(c, b), sub(p, b)), d3 = crs(sub(a, c), sub(p, c));
    return d1 >= 0 && d2 >= 0 && d3 >= 0;
  }
  // Recorte de un polígono cualquiera por una ventana convexa positiva (Sutherland–Hodgman): el área es exacta.
  function clip(subject, win) {
    let out = subject;
    for (let i = 0; i < win.length && out.length; i++) {
      const a = win[i], b = win[(i + 1) % win.length], input = out; out = [];
      const side = p => crs(sub(b, a), sub(p, a));
      for (let j = 0; j < input.length; j++) {
        const p = input[j], q = input[(j + 1) % input.length], sp = side(p), sq = side(q);
        if (sp >= 0) out.push(p);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push({x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t}); }
      }
    }
    return out;
  }
  const overlap = (a, b) => triangulate(b).reduce((s, tri) => s + Math.abs(area(clip(a, tri))), 0);
  // Máxima distancia de un vértice de un polígono al contorno del otro (en los dos sentidos).
  function deviation(a, b) {
    const one = (p, ring) => Math.min(...ring.map((q, i) => segDist(p, q, ring[(i + 1) % ring.length]).d));
    return Math.max(...a.map(p => one(p, b)), ...b.map(p => one(p, a)));
  }
  // ---------- 1. cuerpos de muro → espacios libres ----------
  const curved = w => w.curve !== undefined || w.path !== undefined;
  function body(w, more = [0, 0]) {
    const L = dist(w.start, w.end); if (!L) return null;
    const u = {x: (w.end.x - w.start.x) / L, y: (w.end.y - w.start.y) / L}, n = {x: -u.y, y: u.x}, h = w.thicknessMm / 2;
    const a = {x: w.start.x - u.x * more[0], y: w.start.y - u.y * more[0]}, b = {x: w.end.x + u.x * more[1], y: w.end.y + u.y * more[1]};
    const at = (p, k) => ({x: p.x + n.x * k, y: p.y + n.y * k});
    return {w, u, n, h, L, ring: [at(a, -h), at(b, -h), at(b, h), at(a, h)]};
  }
  // Distancia de la testa de un muro al cuerpo de otro (0 si lo pisa).
  function capGap([a, b], o) {
    const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}; if ([a, mid, b].some(p => inside(p, o.ring))) return {d: 0, at: mid};
    let best = {d: Infinity};
    for (let i = 0; i < 4; i++) {
      const p = o.ring[i], q = o.ring[(i + 1) % 4], back = segDist(p, a, b);
      if (properCross(a, b, p, q)) return {d: 0, at: mid};
      if (back.d < best.d) best = {d: back.d, at: p, from: back.at};
      for (const e of [mid, a, b]) { const h = segDist(e, p, q); if (h.d < best.d - 1e-6) best = {d: h.d, at: h.at, from: e}; }
    }
    return best;
  }
  // Un extremo que se queda a menos de snapMm de otro cuerpo se alarga hasta tocarlo; el resto no se toca.
  function bodies(walls, opt) {
    const raw = walls.map(w => body(w)).filter(Boolean);
    return raw.map(b => {
      const reach = (p, s) => {
        for (let d = 0; d <= opt.snapMm; d += 2) for (const k of [0, 0.8, -0.8]) {
          const q = {x: p.x + b.u.x * s * (d + 0.5) + b.n.x * b.h * k, y: p.y + b.u.y * s * (d + 0.5) + b.n.y * b.h * k};
          if (raw.some(o => o !== b && inside(q, o.ring))) return d;
        }
        return null;
      };
      const more = [reach(b.w.start, -1), reach(b.w.end, 1)];
      // Extremo libre: su testa no toca ningún otro cuerpo.
      const caps = [[b.ring[0], b.ring[3]], [b.ring[1], b.ring[2]]];
      return {...body(b.w, more.map(v => v || 0)), caps, free: caps.map(c => !raw.some(o => o !== b && capGap(c, o).d <= opt.snapMm))};
    });
  }
  // Dos muros que acaban en el mismo punto de sus ejes dejan sin cubrir la esquina de fuera: se completa a inglete.
  function corners(list, opt) {
    const ends = list.flatMap(b => [{b, p: b.w.start, u: mulv(b.u, -1)}, {b, p: b.w.end, u: b.u}]), out = [];
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const A = ends[i], B = ends[j], den = crs(A.u, B.u); if (A.b === B.b || Math.abs(den) < 0.1 || dist(A.p, B.p) > opt.snapMm) continue;
      const side = (e, o) => { const k = Math.sign(dot(e.b.n, o.u)) * e.b.h; return {x: A.p.x + e.b.n.x * k, y: A.p.y + e.b.n.y * k}; };
      const a = side(A, B), b = side(B, A), t = crs(sub(b, a), B.u) / den; if (t <= 0 || t > 8 * Math.max(A.b.h, B.b.h)) continue;
      out.push({corner: true, ring: [A.p, a, {x: a.x + A.u.x * t, y: a.y + A.u.y * t}, b]});
    }
    return out;
  }
  const mulv = (a, k) => ({x: a.x * k, y: a.y * k});
  function graph(list) {
    const segs = [];
    for (const b of list) for (let i = 0; i < 4; i++) segs.push({a: b.ring[i], b: b.ring[(i + 1) % 4], cuts: []});
    const box = s => [Math.min(s.a.x, s.b.x) - 1, Math.max(s.a.x, s.b.x) + 1, Math.min(s.a.y, s.b.y) - 1, Math.max(s.a.y, s.b.y) + 1];
    const boxes = segs.map(box);
    for (const s of segs) s.cuts.push({t: 0, p: s.a}, {t: 1, p: s.b});
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
      const A = boxes[i], B = boxes[j]; if (A[1] < B[0] || B[1] < A[0] || A[3] < B[2] || B[3] < A[2]) continue;
      const s = segs[i], t = segs[j], x = properCross(s.a, s.b, t.a, t.b);
      if (x) { s.cuts.push({t: x.t, p: x.p}); t.cuts.push({t: x.u, p: x.p}); }
      for (const [m, o] of [[s, t], [t, s]]) for (const end of [o.a, o.b]) { const h = segDist(end, m.a, m.b); if (h.d <= NODE_MM) m.cuts.push({t: h.t, p: end}); }
    }
    const nodes = [], cell = new Map();
    const nodeAt = p => {
      const cx = Math.round(p.x), cy = Math.round(p.y);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of cell.get(`${cx + i},${cy + j}`) || []) if (dist(nodes[k], p) <= NODE_MM) return k;
      nodes.push({x: p.x, y: p.y}); const key = `${cx},${cy}`; cell.set(key, [...(cell.get(key) || []), nodes.length - 1]); return nodes.length - 1;
    };
    const edges = new Map();
    for (const s of segs) {
      const cuts = s.cuts.sort((x, y) => x.t - y.t).map(c => nodeAt(c.p));
      for (let k = 0; k + 1 < cuts.length; k++) { const u = cuts[k], v = cuts[k + 1]; if (u !== v) { const key = u < v ? `${u}-${v}` : `${v}-${u}`; if (!edges.has(key)) edges.set(key, {u, v, alive: true}); } }
    }
    return {nodes, edges: [...edges.values()]};
  }
  function traceFaces(g) {
    const out = g.nodes.map(() => []);
    g.edges.forEach(e => { if (!e.alive) return; out[e.u].push({to: e.v, e}); out[e.v].push({to: e.u, e}); });
    for (let n = 0; n < out.length; n++) out[n].sort((a, b) => ang(g.nodes[n], g.nodes[a.to]) - ang(g.nodes[n], g.nodes[b.to]));
    const seen = new Set(), faces = [];
    for (let n = 0; n < out.length; n++) for (const h0 of out[n]) {
      const k0 = `${n}>${h0.to}`;
      if (seen.has(k0)) continue;
      const ring = [], edges = [];
      let from = n, h = h0, guard = 0;
      while (!seen.has(`${from}>${h.to}`) && guard++ < 100000) {
        seen.add(`${from}>${h.to}`); ring.push(from); edges.push(h.e);
        const list = out[h.to], back = list.findIndex(x => x.to === from && x.e === h.e);
        const next = list[(back + 1) % list.length];
        from = h.to; h = next;
      }
      faces.push({nodes: ring, edges, centre: ring.map(k => g.nodes[k])});
    }
    return faces;
  }
  const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  // Un punto pegado al borde por dentro de la cara: dice si la cara es libre o está ocupada por un muro.
  function justInside(ring) {
    let best = null;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = dist(a, b); if (!L) continue;
      const n = {x: (b.y - a.y) / L, y: -(b.x - a.x) / L};
      for (const e of [1, 0.2]) for (const s of [1, -1]) { const q = {x: (a.x + b.x) / 2 + n.x * e * s, y: (a.y + b.y) / 2 + n.y * e * s}; if (inside(q, ring) && (!best || L > best.L)) best = {q, L}; }
    }
    return best && best.q;
  }
  function freeFaces(list) {
    const g = graph(list), all = traceFaces(g).map(f => ({ring: f.centre, signed: area(f.centre)}));
    const free = [], outer = all.filter(f => f.signed > 0);
    for (const f of all) {
      if (f.signed >= 0) continue;
      const q = justInside(f.ring); if (!q || list.some(b => inside(q, b.ring))) continue;
      const polygon = normalize(f.ring); if (polygon.length < 3 || selfIntersects(polygon)) continue;
      free.push({polygon, holes: [], areaM2: m2(area(polygon))});
    }
    return {free, outer};
  }
  const faceAt = (free, p) => free.find(f => inside(p, f.polygon)) || null;
  // Lo que hay a cada lado de un muro, mirado junto a sus caras en tres puntos.
  function around(b, free) {
    return [0.25, 0.5, 0.75].map(t => [1, -1].map(s => {
      const p = {x: b.w.start.x + b.u.x * b.L * t + b.n.x * (b.h + 5) * s, y: b.w.start.y + b.u.y * b.L * t + b.n.y * (b.h + 5) * s};
      return {p, face: faceAt(free, p)};
    }));
  }
  function spaces(project, opt) {
    const skipped = {curved: []}, used = [];
    for (const w of project.walls || []) { if (w.status === 'demolished') continue; if (curved(w)) { skipped.curved.push(w.id); continue; } used.push(w); }
    const all = l => freeFaces([...l, ...corners(l, opt)]);
    let list = bodies(used, opt), r = all(list);
    // Muros sueltos: con el mismo espacio a los dos lados no separan nada (un armario abierto, un murete exento).
    const loose = list.filter(b => (b.free[0] || b.free[1]) && around(b, r.free).every(([x, y]) => x.face && x.face === y.face));
    if (loose.length) { list = list.filter(b => !loose.includes(b)); r = all(list); }
    // Recintos cerrados dentro de otro espacio: el contrato no admite estancias con agujero.
    for (const f of r.free) for (const o of r.outer) {
      const ring = normalize(o.ring); if (!ring.every(p => inside(p, f.polygon))) continue;
      if (r.free.some(q => q !== f && q.areaM2 >= opt.minAreaM2 && inside(justInside(q.polygon) || q.polygon[0], ring))) f.holes.push(ring);
    }
    r.free.sort((a, b) => a.polygon[0].y - b.polygon[0].y || a.polygon[0].x - b.polygon[0].x).forEach((f, i) => { f.key = `esp-${i + 1}`; });
    // Extremos que casi tocan otro muro: explican por qué un espacio no se cierra.
    const gaps = [];
    for (const b of [...list, ...loose]) b.caps.forEach((cap, i) => {
      if (!b.free[i]) return;
      let best = null;
      for (const o of [...list, ...loose]) { if (o === b) continue; const h = capGap(cap, o); if (h.d <= opt.gapMm && (!best || h.d < best.d)) best = {...h, o}; }
      const pair = best && [b.w.id, best.o.w.id].sort().join();
      if (best && !gaps.some(g => [g.wallId, g.toWallId].sort().join() === pair)) gaps.push({wallId: b.w.id, toWallId: best.o.w.id, at: {x: Math.round(best.from.x), y: Math.round(best.from.y)}, to: {x: Math.round(best.at.x), y: Math.round(best.at.y)}, gapMm: Math.round(best.d)});
    });
    return {faces: r.free, gaps, skipped, loose: loose.map(b => b.w.id)};
  }

  // ---------- 2. identidad: qué estancia es cada espacio ----------
  function signature(project) {
    const w = (project.walls || []).map(x => [x.id, x.start.x, x.start.y, x.end.x, x.end.y, x.thicknessMm, x.status, curved(x) ? 1 : 0].join(','));
    const r = (project.rooms || []).map(x => [x.id, x.polygon.map(p => p.x + ':' + p.y).join(' '), x.floorMaterialId].join(','));
    const o = (project.objects || []).map(x => [x.id, x.roomId || '', x.position ? x.position.x + ':' + x.position.y : ''].join(','));
    return `w[${w.join(';')}]r[${r.join(';')}]o[${o.join(';')}]`;
  }
  // options.nameOf(room) y options.familyName(family): los nombres visibles los pone el editor, en su idioma.
  function detect(project, options = {}) {
    const opt = {...DEFAULTS, ...options}, Core = core(), sp = spaces(project, opt);
    const nameOf = opt.nameOf || (r => r.name || 'Estancia'), familyName = opt.familyName || (() => 'Estancia');
    const rooms = project.rooms || [], objects = project.objects || [];
    const usable = sp.faces.filter(f => !f.holes.length && f.areaM2 >= opt.minAreaM2), fit = new Map();
    for (const r of rooms) { const ar = Math.abs(area(r.polygon)); for (const f of usable) { const af = Math.abs(area(f.polygon)), inter = overlap(r.polygon, f.polygon); if (inter > 0) fit.set(`${r.id}|${f.key}`, {inter, share: inter / ar, cover: inter / af, iou: inter / (ar + af - inter)}); } }
    const F = (r, f) => fit.get(`${r.id}|${f.key}`) || {inter: 0, share: 0, cover: 0, iou: 0};
    const usedRoom = new Set(), usedFace = new Set(), changes = [], status = new Map();
    const gapsIn = ring => sp.gaps.filter(g => inside(g.at, ring));
    const gapsNear = ring => sp.gaps.filter(g => inside(g.at, ring) || ring.some((p, i) => segDist(g.at, p, ring[(i + 1) % ring.length]).d <= opt.gapMm));
    const ids = new Set(rooms.map(r => r.id)), mint = base => { let k = 1, id; do id = `rom_${base}-${k++}`; while (ids.has(id)); ids.add(id); return id; };
    const names = new Set(rooms.map(nameOf)), nameFor = family => { const base = familyName(family); let n = base, k = 2; while (names.has(n)) n = `${base} ${k++}`; names.add(n); return n; };
    const floors = (project.materials || []).filter(m => m.category === 'floor').map(m => m.id);
    const contents = ring => objects.filter(o => o && o.position && inside(o.position, ring));
    const born = (base, f) => { const s = Core.suggestRoomFamily({}, contents(f.polygon)), family = s ? s.family : 'unspecified'; return {id: mint(base), name: nameFor(family), family, fromContents: !!s && s.source === 'contents', face: f.key, polygon: f.polygon, areaM2: f.areaM2}; };

    // a) UNIR
    const removedWalls = (project.walls || []).filter(w => w.status === 'demolished').map(w => body(w)).filter(Boolean);
    for (const f of usable) {
      const inFace = rooms.filter(r => !usedRoom.has(r.id) && F(r, f).share >= opt.adoptShare).sort((a, b) => F(b, f).inter - F(a, f).inter || rooms.indexOf(a) - rooms.indexOf(b));
      if (inFace.length < 2) continue;
      const [keep, ...gone] = inFace, suspect = gapsIn(f.polygon), ring = id => rooms.find(r => r.id === id).polygon;
      const between = removedWalls.some(b => { const s = [1, -1].map(k => ({x: (b.w.start.x + b.w.end.x) / 2 + b.n.x * (b.h + 60) * k, y: (b.w.start.y + b.w.end.y) / 2 + b.n.y * (b.h + 60) * k})).map(p => inFace.find(r => inside(p, ring(r.id)))); return s[0] && s[1] && s[0] !== s[1]; });
      const floorIds = [...new Set(inFace.map(r => r.floorMaterialId))];
      changes.push({kind: 'merge', roomId: keep.id, removed: gone.map(r => r.id), face: f.key, polygon: f.polygon, before: {areaM2: inFace.reduce((s, r) => s + m2(area(r.polygon)), 0)}, after: {areaM2: f.areaM2},
        cause: suspect.length ? 'gap' : between ? 'removed-wall' : 'open', floorChoice: floorIds.length > 1 ? floorIds : null, moved: objects.filter(o => o.roomId && gone.some(r => r.id === o.roomId)).map(o => ({objectId: o.id, to: keep.id})),
        suspect, preselected: between && inFace.length === 2 && !suspect.length && floorIds.length === 1});
      for (const r of inFace) { usedRoom.add(r.id); status.set(r.id, 'merge'); }
      usedFace.add(f.key);
    }
    // b) PARTIR
    for (const r of rooms) {
      if (usedRoom.has(r.id)) continue;
      const parts = usable.filter(f => !usedFace.has(f.key) && F(r, f).cover >= opt.adoptCover).sort((a, b) => F(r, b).inter - F(r, a).inter || a.key.localeCompare(b.key));
      if (parts.length < 2) continue;
      const [keep, ...rest] = parts, suspect = parts.flatMap(f => gapsIn(f.polygon)), kids = rest.map(f => born(r.id.replace(/^rom_/, ''), f));
      changes.push({kind: 'split', roomId: r.id, face: keep.key, polygon: keep.polygon, born: kids, suspect, before: {areaM2: m2(area(r.polygon))}, after: {areaM2: keep.areaM2},
        moved: objects.filter(o => o.roomId === r.id && o.position).map(o => ({objectId: o.id, to: kids.find(b => inside(o.position, b.polygon))?.id})).filter(m => m.to), preselected: !suspect.length});
      usedRoom.add(r.id); status.set(r.id, 'split'); for (const f of parts) usedFace.add(f.key);
    }
    // c) COINCIDE o AJUSTAR
    for (const r of rooms) {
      if (usedRoom.has(r.id)) continue;
      const best = usable.filter(f => !usedFace.has(f.key)).map(f => ({f, x: F(r, f)})).filter(({x}) => x.iou >= opt.matchIoU || (x.share >= opt.adoptShare && x.cover >= opt.adoptCover)).sort((a, b) => b.x.iou - a.x.iou || a.f.key.localeCompare(b.f.key))[0];
      if (!best) continue;
      usedRoom.add(r.id); usedFace.add(best.f.key);
      if (best.x.iou >= opt.fitIoU) { status.set(r.id, 'matched'); continue; }
      status.set(r.id, 'reshape');
      changes.push({kind: 'reshape', roomId: r.id, face: best.f.key, polygon: best.f.polygon, deviationMm: Math.round(deviation(r.polygon, best.f.polygon)), before: {areaM2: m2(area(r.polygon))}, after: {areaM2: best.f.areaM2}, suspect: gapsIn(best.f.polygon), preselected: false});
    }
    // d) SIN CERRAR: se dicen, no se tocan.
    const open = [];
    for (const r of rooms) if (!usedRoom.has(r.id)) { status.set(r.id, 'open'); open.push({roomId: r.id, gaps: gapsNear(r.polygon)}); }
    // e) NUEVAS
    for (const f of usable) {
      if (usedFace.has(f.key) || rooms.some(r => F(r, f).cover > 0.05 || F(r, f).share > 0.05)) continue;
      const room = born('muros', f), suspect = gapsIn(f.polygon);
      changes.push({kind: 'create', face: f.key, polygon: f.polygon, room, after: {areaM2: f.areaM2}, suspect, floorChoice: floors.length ? floors : null, floorDefault: floors[0] || null, preselected: !suspect.length && floors.length > 0});
    }
    changes.sort((a, b) => b.preselected - a.preselected);   // lo seguro, primero
    changes.forEach((c, i) => { c.id = `cam-${i + 1}`; });
    return {basis: signature(project), spaces: sp.faces, rooms: rooms.map(r => ({roomId: r.id, status: status.get(r.id)})), changes, open, gaps: sp.gaps, skipped: sp.skipped, loose: sp.loose, islands: sp.faces.filter(f => f.holes.length).length};
  }

  // ---------- 3. aplicar SOLO lo aceptado ----------
  const stop = (code, message) => { throw Object.assign(Error(message), {code}); };
  function apply(project, report, accepted, choices = {}) {
    if (!report || report.basis !== signature(project)) stop('stale', 'El plano cambió desde la propuesta: vuelve a buscar.');
    const Core = core(), want = new Set(accepted || []), p = Core.clone(project), room = id => p.rooms.find(r => r.id === id), src = () => ({method: 'suggested', review: 'unreviewed'}), copy = ring => ring.map(q => ({x: q.x, y: q.y}));
    for (const id of want) if (!report.changes.some(c => c.id === id)) stop('unknown', `No hay ningún cambio «${id}» en la propuesta.`);
    const applied = [];
    const reshape = (r, polygon) => { r.polygon = copy(polygon); r.source = src(); if (r.labelAt && !inside(r.labelAt, r.polygon)) delete r.labelAt; };
    for (const c of report.changes) {
      if (!want.has(c.id)) continue;
      const pick = choices[c.id] ?? c.floorDefault;
      if (c.kind === 'create') {
        if (!c.floorChoice?.includes(pick)) stop('floor', 'Elige un suelo del proyecto para la estancia nueva.');
        p.rooms.push({id: c.room.id, name: c.room.name, family: c.room.family, polygon: copy(c.polygon), floorMaterialId: pick, countsTowardArea: true, source: src()});
      } else {
        const r = room(c.roomId);
        if (c.kind === 'merge') { if (c.floorChoice) { if (!c.floorChoice.includes(pick)) stop('floor', 'Elige qué suelo queda antes de unir.'); r.floorMaterialId = pick; } p.rooms = p.rooms.filter(x => !c.removed.includes(x.id)); }
        reshape(r, c.polygon);
        if (c.kind === 'split') p.rooms.splice(p.rooms.indexOf(r) + 1, 0, ...c.born.map(b => ({id: b.id, name: b.name, family: b.family, polygon: copy(b.polygon), ...(r.floorMaterialId !== undefined && {floorMaterialId: r.floorMaterialId}), ...(r.countsTowardArea !== undefined && {countsTowardArea: r.countsTowardArea}), source: src()})));
        for (const m of c.moved || []) p.objects.find(x => x.id === m.objectId).roomId = m.to;
      }
      applied.push(c.id);
    }
    if (applied.length && p.rooms.some(r => r.family !== undefined)) Core.raiseVersion?.(p, '1.6.0');
    Core.validate(p, {strict: true});
    return {project: p, applied};
  }

  return Object.freeze({VERSION: '1.0.0', DEFAULTS, detect, apply, signature, spaces});
});
