/* SCULPT PSC-03 · Estancias que salen de los muros, como PROPUESTA revisable (núcleo puro: sin DOM, sin red).
 *
 * Principio del donante (pascalorg/editor, packages/core/src/lib: room-graph.ts, space-detection.ts,
 * structure-kernel.ts y room-zone-adoption.ts, MIT), reimplementado para FloorPlanProjectV1:
 *  · la red de muros se convierte en un grafo plano (cruces y encuentros en T partidos, ramas sueltas fuera) y sus
 *    caras cerradas son los espacios; cada espacio se lleva a las CARAS de los muros, que es como RUBIK guarda una
 *    estancia (polígono de caras: exterior 300 mm → 150 mm hacia dentro);
 *  · IDENTIDAD: una estancia declarada es la de un espacio si coinciden (IoU ≥ 0,9) o si el espacio contiene la mayor
 *    parte de la estancia y la estancia cubre la mayor parte del espacio (regla de adopción del donante, 0,5 / 0,5);
 *  · al PARTIR una estancia con un tabique nuevo, conserva su id, su nombre y sus acabados en la parte mayor; la otra
 *    parte es una estancia nueva que hereda el suelo; al QUITAR un tabique, sobrevive la estancia que más solapa;
 *  · los muebles ligados a una estancia (roomId) siguen a la parte en la que quedan;
 *  · un hueco pequeño entre un muro y otro explica por qué no se cierra una estancia («casi cierra»).
 *
 * Diferencia de fondo con el donante: allí la detección ESCRIBE la escena en la misma edición. Aquí NUNCA escribe:
 * `detect` devuelve una propuesta y `apply` solo aplica los cambios que una persona acepta, sobre el mismo estado de
 * muros y estancias que se usó al detectar (si cambió, se niega). Ningún nombre puesto por una persona se cambia.
 * No hay forjados ni techos que reconciliar: en RUBIK el suelo y el techo salen del polígono de la estancia.
 *
 * Unidades mm, plano con y hacia abajo. UMD: window.RubikSpaceLab / module.exports. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const deps = node
    ? {Core: require('../../../../js/project-core.js'), Walls: require('../../../../js/wall-geometry-core.js')}
    : {Core: root.FloorPlanCore, Walls: root.FloorPlanWallGeometry};
  const api = factory(deps);
  if (node) module.exports = api; else root.RubikSpaceLab = api;
})(typeof self !== 'undefined' ? self : globalThis, function (deps) {
  'use strict';
  const {Core, Walls} = deps;

  const DEFAULTS = Object.freeze({
    phase: 'final',        // 'final': después de la obra (sin demolidos) · 'actual': antes (sin nuevos)
    snapMm: 20,            // dos extremos o un extremo y un muro a menos de esto se tocan
    gapMm: 400,            // un extremo suelto a menos de esto de otro muro «casi cierra» (alcance en T del donante)
    toleranceMm: 10,       // una estancia que se aparta menos de esto de las caras de los muros coincide
    minAreaM2: 0.5,        // espacios menores (huecos técnicos, cámaras entre muros) no se proponen como estancia
    matchIoU: 0.9, adoptShare: 0.5, adoptCover: 0.5,   // regla de adopción del donante (room-zone-adoption.ts)
  });
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const FAMILY = {unspecified: 'Estancia', living: 'Salón', dining: 'Comedor', kitchen: 'Cocina', bedroom: 'Dormitorio',
    bathroom: 'Baño', toilet: 'Aseo', office: 'Despacho', hallway: 'Pasillo', storage: 'Almacén', laundry: 'Lavadero',
    terrace: 'Terraza', balcony: 'Balcón', garage: 'Garaje', utility: 'Cuarto técnico', other: 'Estancia'};
  const KIND = {
    reshape: 'Ajustar a las caras de los muros', split: 'Partir la estancia', merge: 'Unir estancias',
    create: 'Estancia nueva',
  };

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
        if (crs(sub(b, a), sub(c, b)) === 0) { r.splice(i, 1); changed = true; break; }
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
  function interiorPoint(ring) {
    const tris = triangulate(ring);
    const big = tris.sort((s, t) => Math.abs(area(t)) - Math.abs(area(s)))[0] || ring;
    return {x: Math.round((big[0].x + big[1].x + big[2].x) / 3), y: Math.round((big[0].y + big[1].y + big[2].y) / 3)};
  }

  // ---------- nombres visibles: nunca chino, nunca ids ----------
  function roomLabel(room) {
    const n = room && typeof room.name === 'string' ? room.name.trim() : '';
    if (n && !CJK.test(n)) return n;
    return FAMILY[Core.roomFamily(room)] || 'Estancia';
  }
  function objectLabel(o) {
    const n = o && typeof o.name === 'string' ? o.name.trim() : '';
    return n && !CJK.test(n) ? n : 'Mueble';
  }
  // «el tabique entre Cocina y Comedor»: lo que hay a cada lado del muro, mirado a 100 mm de sus caras en tres puntos.
  const list = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
  function wallLabel(p, wall) {
    const kind = wall.structure === 'exterior' ? 'muro exterior' : wall.structure === 'load-bearing' ? 'muro de carga' : wall.structure === 'low' ? 'muro bajo' : 'tabique';
    const d = sub(wall.end, wall.start), L = Math.hypot(d.x, d.y);
    if (!L) return `el ${kind}`;
    const n = {x: -d.y / L, y: d.x / L}, off = wall.thicknessMm / 2 + 100, side = s => {
      const found = new Set();
      for (const f of [0.25, 0.5, 0.75]) {
        const q = {x: wall.start.x + d.x * f + n.x * off * s, y: wall.start.y + d.y * f + n.y * off * s};
        const r = (p.rooms || []).find(x => inside(q, x.polygon));
        if (r) found.add(roomLabel(r));
      }
      return [...found];
    };
    const a = side(1), b = side(-1), all = [...new Set([...a, ...b])];
    if (!all.length) return `un ${kind} de ${Math.round(L)} mm`;
    if (!a.length || !b.length) return `el ${kind} de ${list(all)}`;
    if (all.length === 1) return `el ${kind} dentro de ${all[0]}`;
    return `el ${kind} entre ${list(all)}`;
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const of = s => s.replace(/^el /, 'del ').replace(/^un /, 'de un ');

  // ---------- 1. grafo plano de la red de muros ----------
  function phaseWalls(project, phase) {
    const all = (project.walls || []), used = [], skipped = {phase: [], curved: [], low: []};
    for (const w of all) {
      if (phase === 'final' ? w.status === 'demolished' : w.status === 'new') { skipped.phase.push(w.id); continue; }
      if (Walls.isCurved(w)) { skipped.curved.push(w.id); continue; }
      if (w.structure === 'low') { skipped.low.push(w.id); continue; }
      used.push(w);
    }
    return {used, skipped};
  }

  function buildGraph(walls, opt) {
    const segs = walls.map(w => ({w, a: {x: w.start.x, y: w.start.y}, b: {x: w.end.x, y: w.end.y}, cuts: [{t: 0}, {t: 1}]}));
    const overlaps = new Set();
    for (let i = 0; i < segs.length; i++) for (let j = 0; j < segs.length; j++) {
      if (i === j) continue;
      const S = segs[i], T = segs[j];
      if (i < j) { const x = properCross(S.a, S.b, T.a, T.b); if (x) { S.cuts.push({t: x.t, p: x.p}); T.cuts.push({t: x.u, p: x.p}); } }
      for (const end of [T.a, T.b]) {   // encuentro en T: el extremo de T toca el interior de S
        const h = segDist(end, S.a, S.b), L = dist(S.a, S.b);
        if (h.d <= opt.snapMm && h.t * L > opt.snapMm && (1 - h.t) * L > opt.snapMm) S.cuts.push({t: h.t, p: h.at});
      }
      if (i < j) {   // dos muros en la misma línea que se solapan
        const L = dist(S.a, S.b), r = sub(S.b, S.a);
        if (L && Math.abs(crs(r, sub(T.a, S.a))) / L <= opt.snapMm && Math.abs(crs(r, sub(T.b, S.a))) / L <= opt.snapMm) {
          const ta = dot(sub(T.a, S.a), r) / (L * L), tb = dot(sub(T.b, S.a), r) / (L * L);
          if (Math.min(1, Math.max(ta, tb)) - Math.max(0, Math.min(ta, tb)) > opt.snapMm / L) overlaps.add([S.w.id, T.w.id].sort().join('|'));
        }
      }
    }
    const nodes = [];
    const nodeAt = p => {
      for (let k = 0; k < nodes.length; k++) if (dist(nodes[k], p) <= opt.snapMm) return k;
      nodes.push({x: p.x, y: p.y}); return nodes.length - 1;
    };
    // primero los puntos que caen en el interior de un muro (cruces y T), para que el nudo quede sobre el muro
    for (const S of segs) for (const c of S.cuts) if (c.p) c.n = nodeAt(c.p);
    for (const S of segs) for (const c of S.cuts) if (c.n === undefined) c.n = nodeAt(c.t === 0 ? S.a : S.b);
    const edges = new Map();
    for (const S of segs) {
      const cuts = S.cuts.slice().sort((x, y) => x.t - y.t);
      for (let k = 0; k + 1 < cuts.length; k++) {
        const u = cuts[k].n, v = cuts[k + 1].n;
        if (u === v) continue;
        const key = u < v ? `${u}-${v}` : `${v}-${u}`;
        const e = edges.get(key);
        if (e) { if (!e.walls.includes(S.w.id)) e.walls.push(S.w.id); e.t = Math.max(e.t, S.w.thicknessMm); }
        else edges.set(key, {key, u, v, walls: [S.w.id], t: S.w.thicknessMm, alive: true});
      }
    }
    return {nodes, edges: [...edges.values()], overlaps: [...overlaps].map(k => k.split('|'))};
  }

  // Ramas sueltas (grado 1) y puentes entre dos recintos: no encierran nada.
  function prune(g) {
    const loose = new Set();
    const degree = () => { const d = new Array(g.nodes.length).fill(0); for (const e of g.edges) if (e.alive) { d[e.u]++; d[e.v]++; } return d; };
    let again = true;
    while (again) {
      again = false;
      let d = degree();
      for (const e of g.edges) if (e.alive && (d[e.u] <= 1 || d[e.v] <= 1)) { e.alive = false; loose.add(e); again = true; d = degree(); }
      for (const e of bridges(g)) { e.alive = false; loose.add(e); again = true; }
    }
    return loose;
  }
  function bridges(g) {
    const adj = g.nodes.map(() => []);
    g.edges.forEach((e, i) => { if (e.alive) { adj[e.u].push([e.v, i]); adj[e.v].push([e.u, i]); } });
    const disc = new Array(g.nodes.length).fill(-1), low = new Array(g.nodes.length).fill(0), out = [];
    let time = 0;
    const visit = (u, via) => {
      disc[u] = low[u] = time++;
      for (const [v, i] of adj[u]) {
        if (i === via) continue;
        if (disc[v] < 0) { visit(v, i); low[u] = Math.min(low[u], low[v]); if (low[v] > disc[u]) out.push(g.edges[i]); }
        else low[u] = Math.min(low[u], disc[v]);
      }
    };
    for (let u = 0; u < g.nodes.length; u++) if (disc[u] < 0) visit(u, -1);
    return out;
  }

  // Caras: recorrido de medias aristas girando siempre al primer muro a la derecha.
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

  // Polígono de caras de muro: cada lado se lleva hacia dentro la mitad del grosor de su muro.
  function wallFaces(face, sign) {
    const n = face.centre.length, lines = [];
    for (let i = 0; i < n; i++) {
      const a = face.centre[i], b = face.centre[(i + 1) % n], d = sub(b, a), L = Math.hypot(d.x, d.y);
      const u = {x: d.x / L, y: d.y / L}, nor = sign > 0 ? {x: -u.y, y: u.x} : {x: u.y, y: -u.x}, off = face.edges[i].t / 2;
      lines.push({p: {x: a.x + nor.x * off, y: a.y + nor.y * off}, u, off, node: a});
    }
    const pts = [];
    for (let i = 0; i < n; i++) {
      const A = lines[(i + n - 1) % n], B = lines[i], den = crs(A.u, B.u);
      if (Math.abs(den) < 1e-9) {
        if (dot(A.u, B.u) < 0) return null;
        if (Math.abs(A.off - B.off) < 1e-9) continue;
        const pa = dot(sub(B.node, A.p), A.u), pb = dot(sub(B.node, B.p), B.u);
        pts.push({x: A.p.x + A.u.x * pa, y: A.p.y + A.u.y * pa}, {x: B.p.x + B.u.x * pb, y: B.p.y + B.u.y * pb});
        continue;
      }
      const t = crs(sub(B.p, A.p), B.u) / den;
      pts.push({x: A.p.x + A.u.x * t, y: A.p.y + A.u.y * t});
    }
    if (pts.length < 3) return null;
    const ring = normalize(pts);
    if (ring.length < 3 || Math.sign(area(pts)) !== Math.sign(sign) || selfIntersects(ring) || area(ring) <= 0) return null;
    return ring;
  }

  function spaces(project, opt) {
    const {used, skipped} = phaseWalls(project, opt.phase);
    const g = buildGraph(used, opt);
    const loose = prune(g);
    const raw = traceFaces(g).map(f => ({...f, signed: area(f.centre)}));
    // Una cara por componente es la de fuera: la de signo contrario (giro a la derecha → las cerradas son negativas).
    const bounded = raw.filter(f => f.signed < 0), outer = raw.filter(f => f.signed > 0);
    const list = bounded.map(f => {
      const walls = [...new Set(f.edges.flatMap(e => e.walls))].sort();
      const polygon = wallFaces(f, -1);
      return {walls, centre: normalize(f.centre), edges: f.edges, polygon, holes: [], areaM2: polygon ? m2(area(polygon)) : 0};
    });
    // Islas: una red de muros suelta dentro de un espacio de otra red (el contrato no admite estancias con agujero).
    for (const o of outer) for (const f of list) if (o.centre.every(p => inside(p, f.centre)) && o.centre.some(p => !f.centre.some(q => dist(p, q) < 1))) f.holes.push(normalize(o.centre));
    list.sort((a, b) => a.centre[0].y - b.centre[0].y || a.centre[0].x - b.centre[0].x);
    list.forEach((f, i) => { f.key = `esp-${i + 1}`; });
    // A qué da cada lado de cada muro.
    const sides = new Map();
    const mark = (e, label) => { for (const w of e.walls) { const s = sides.get(w) || []; s.push(label); sides.set(w, s); } };
    for (const f of list) for (const e of f.edges) mark(e, f.key);
    for (const o of outer) for (const e of o.edges) mark(e, 'outside');
    // Extremos sueltos que casi tocan otro muro.
    const gaps = [];
    const deg = new Array(g.nodes.length).fill(0);
    for (const e of g.edges) { deg[e.u]++; deg[e.v]++; }
    for (const w of used) for (const end of [w.start, w.end]) {
      const k = g.nodes.findIndex(n => dist(n, end) <= opt.snapMm);
      if (k < 0 || deg[k] !== 1) continue;
      let best = null;
      for (const o of used) {
        if (o.id === w.id) continue;
        const h = segDist(end, o.start, o.end);
        if (h.d > opt.snapMm && h.d <= opt.gapMm && (!best || h.d < best.d)) best = {wallId: w.id, toWallId: o.id, at: {x: end.x, y: end.y}, to: {x: Math.round(h.at.x), y: Math.round(h.at.y)}, d: h.d};
      }
      // El mismo hueco visto desde los dos extremos se cuenta una vez.
      if (best && !gaps.some(g => [g.wallId, g.toWallId].sort().join() === [best.wallId, best.toWallId].sort().join() && Math.abs(g.d - best.d) <= opt.snapMm)) gaps.push({...best, gapMm: Math.round(best.d)});
    }
    const looseByWall = new Map();
    for (const e of loose) for (const w of e.walls) looseByWall.set(w, (looseByWall.get(w) || 0) + dist(g.nodes[e.u], g.nodes[e.v]));
    const free = [];
    for (const w of used) {
      const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), off = looseByWall.get(w.id) || 0;
      if (off > opt.snapMm) free.push({wallId: w.id, looseMm: Math.round(off), whole: off >= L - opt.snapMm});
    }
    return {faces: list, sides, gaps, free, overlaps: g.overlaps, skipped, used: used.map(w => w.id)};
  }

  // ---------- 2. identidad: qué estancia es cada espacio ----------
  function signature(project) {
    const w = (project.walls || []).map(x => [x.id, x.start.x, x.start.y, x.end.x, x.end.y, x.thicknessMm, x.status, x.structure, x.curve ? 1 : 0].join(','));
    const r = (project.rooms || []).map(x => [x.id, x.polygon.map(p => p.x + ':' + p.y).join(' ')].join(','));
    const o = (project.objects || []).map(x => [x.id, x.roomId || '', x.position ? x.position.x + ':' + x.position.y : ''].join(','));
    return `w[${w.join(';')}]r[${r.join(';')}]o[${o.join(';')}]`;
  }

  function detect(project, options = {}) {
    const opt = {...DEFAULTS, ...options};
    if (!['final', 'actual'].includes(opt.phase)) throw Error('Fase desconocida: usa «final» (después de la obra) o «actual» (antes).');
    const sp = spaces(project, opt);
    const rooms = project.rooms || [], objects = project.objects || [];
    const usable = sp.faces.filter(f => f.polygon && !f.holes.length && f.areaM2 >= opt.minAreaM2);
    const fit = new Map();   // `${roomId}|${key}` → {inter, share, cover, iou}
    for (const r of rooms) {
      const ar = Math.abs(area(r.polygon));
      for (const f of usable) {
        const af = Math.abs(area(f.polygon)), inter = overlap(r.polygon, f.polygon);
        if (inter <= 0) continue;
        fit.set(`${r.id}|${f.key}`, {inter, share: inter / ar, cover: inter / af, iou: inter / (ar + af - inter)});
      }
    }
    const F = (r, f) => fit.get(`${r.id}|${f.key}`) || {inter: 0, share: 0, cover: 0, iou: 0};
    const order = new Map(rooms.map((r, i) => [r.id, i]));
    const byOverlap = f => (a, b) => F(b, f).inter - F(a, f).inter || order.get(a.id) - order.get(b.id);
    const usedRoom = new Set(), usedFace = new Set(), changes = [], status = new Map();
    // Un extremo suelto DENTRO de un espacio explica que ese espacio no se haya partido: la propuesta es sospechosa.
    const gapsIn = ring => sp.gaps.filter(g => inside(g.at, ring));
    // Para una estancia que no cierra basta con que el extremo suelto esté cerca de su contorno.
    const gapsNear = ring => sp.gaps.filter(g => inside(g.at, ring) || ring.some((p, i) => segDist(g.at, p, ring[(i + 1) % ring.length]).d <= opt.gapMm));
    const confirmed = r => r.source && r.source.review === 'confirmed';
    const ids = new Set(rooms.map(r => r.id));
    const mint = base => { let k = 1, id; do id = `rom_${base}-${k++}`; while (ids.has(id)); ids.add(id); return id; };
    // Nombre de una estancia nueva: el de su uso y, si ya existe, numerado («Estancia 2»). Nunca se renombra otra.
    const names = new Set(rooms.map(r => roomLabel(r)));
    const nameFor = family => { const base = FAMILY[family] || 'Estancia'; let n = base, k = 2; while (names.has(n)) n = `${base} ${k++}`; names.add(n); return n; };
    const floors = (project.materials || []).filter(m => m.category === 'floor').map(m => m.id);
    const contents = ring => objects.filter(o => o && o.position && inside(o.position, ring));
    const roomOfObject = (o, ring) => o.roomId && inside(o.position, ring);

    // a) UNIR: dos o más estancias caben casi enteras en un mismo espacio (se quitó un tabique).
    for (const f of usable) {
      const inFace = rooms.filter(r => !usedRoom.has(r.id) && F(r, f).share >= opt.adoptShare).sort(byOverlap(f));
      if (inFace.length < 2) continue;
      const [keep, ...gone] = inFace, suspect = gapsIn(f.polygon);
      const floorIds = [...new Set(inFace.map(r => r.floorMaterialId))];
      const moved = objects.filter(o => o.roomId && gone.some(r => r.id === o.roomId)).map(o => ({objectId: o.id, from: o.roomId, to: keep.id}));
      const sum = inFace.reduce((s, r) => s + m2(area(r.polygon)), 0);
      changes.push({kind: 'merge', roomId: keep.id, removed: gone.map(r => r.id), face: f.key, polygon: f.polygon,
        before: {areaM2: sum}, after: {areaM2: f.areaM2}, wallM2: Math.max(0, f.areaM2 - sum),
        floorChoice: floorIds.length > 1 ? floorIds : null, moved, suspect,
        preselected: !suspect.length && floorIds.length === 1});
      for (const r of inFace) { usedRoom.add(r.id); status.set(r.id, r === keep ? 'merge-keep' : 'merge-gone'); }
      usedFace.add(f.key);
    }
    // b) PARTIR: una estancia cubre casi enteros dos o más espacios (se añadió un tabique).
    for (const r of rooms) {
      if (usedRoom.has(r.id)) continue;
      const parts = usable.filter(f => !usedFace.has(f.key) && F(r, f).cover >= opt.adoptCover)
        .sort((a, b) => F(r, b).inter - F(r, a).inter || a.key.localeCompare(b.key));
      if (parts.length < 2) continue;
      const [keep, ...rest] = parts, suspect = parts.flatMap(f => gapsIn(f.polygon));
      const born = rest.map(f => {
        const inside_ = contents(f.polygon), sug = Core.suggestRoomFamily({}, inside_);
        const family = sug ? sug.family : 'unspecified';
        return {id: mint(r.id.replace(/^rom_/, '')), name: nameFor(family), face: f.key, polygon: f.polygon, areaM2: f.areaM2,
          family, familySource: sug ? sug.source : null};
      });
      const moved = [];
      for (const o of objects) {
        if (o.roomId !== r.id || !o.position) continue;
        const to = born.find(b => inside(o.position, b.polygon));
        if (to) moved.push({objectId: o.id, from: r.id, to: to.id});
      }
      const parted = parts.reduce((s, f) => s + f.areaM2, 0), before = m2(area(r.polygon));
      changes.push({kind: 'split', roomId: r.id, face: keep.key, polygon: keep.polygon, born, moved, suspect,
        before: {areaM2: before}, after: {areaM2: keep.areaM2}, wallM2: Math.max(0, before - parted),
        preselected: !suspect.length});
      usedRoom.add(r.id); status.set(r.id, 'split');
      for (const f of parts) usedFace.add(f.key);
    }
    // c) Una estancia, un espacio: coincide, o se propone ajustarla a las caras de los muros.
    for (const r of rooms) {
      if (usedRoom.has(r.id)) continue;
      const cands = usable.filter(f => !usedFace.has(f.key)).map(f => ({f, x: F(r, f)}))
        .filter(({x}) => x.iou >= opt.matchIoU || (x.share >= opt.adoptShare && x.cover >= opt.adoptCover))
        .sort((a, b) => b.x.iou - a.x.iou || a.f.key.localeCompare(b.f.key));
      if (!cands.length) continue;
      const {f, x} = cands[0], dev = deviation(r.polygon, f.polygon);
      usedRoom.add(r.id); usedFace.add(f.key);
      if (dev <= opt.toleranceMm) { status.set(r.id, 'matched'); continue; }
      status.set(r.id, 'reshape');
      changes.push({kind: 'reshape', roomId: r.id, face: f.key, polygon: f.polygon, deviationMm: Math.round(dev), iou: x.iou,
        before: {areaM2: m2(area(r.polygon))}, after: {areaM2: f.areaM2}, suspect: gapsIn(f.polygon),
        protected: confirmed(r), preselected: !confirmed(r) && !gapsIn(f.polygon).length});
    }
    // d) Estancias en un espacio con una isla de muros dentro: el contrato no admite agujeros; se dice y no se toca.
    const islands = sp.faces.filter(f => f.polygon && f.holes.length);
    for (const r of rooms) {
      if (usedRoom.has(r.id)) continue;
      const f = islands.find(x => overlap(r.polygon, x.polygon) / Math.abs(area(r.polygon)) >= opt.adoptShare);
      if (f) { usedRoom.add(r.id); status.set(r.id, 'island'); }
    }
    // e) Estancias que ningún espacio cerrado explica: se dicen, no se tocan (puede ser un espacio abierto a propósito).
    const open = [];
    for (const r of rooms) if (!usedRoom.has(r.id)) {
      status.set(r.id, 'open');
      open.push({roomId: r.id, gaps: gapsNear(r.polygon)});
    }
    // f) Espacios cerrados sin estancia: se proponen como estancias nuevas si no pisan ninguna declarada.
    const overlapping = [];
    for (const f of usable) {
      if (usedFace.has(f.key)) continue;
      const hit = rooms.filter(r => F(r, f).cover > 0.05 || F(r, f).share > 0.05);
      if (hit.length) { overlapping.push({face: f.key, rooms: hit.map(r => r.id)}); continue; }
      const inside_ = contents(f.polygon), sug = Core.suggestRoomFamily({}, inside_), family = sug ? sug.family : 'unspecified';
      // El contrato exige un suelo: se propone el primero del proyecto, se dice y se puede cambiar.
      changes.push({kind: 'create', face: f.key, polygon: f.polygon, after: {areaM2: f.areaM2}, suspect: gapsIn(f.polygon),
        room: {id: mint('nueva'), name: nameFor(family), family, familySource: sug ? sug.source : null},
        floorChoice: floors.length ? floors : null, floorDefault: floors[0] || null,
        preselected: !gapsIn(f.polygon).length && floors.length > 0});
      usedFace.add(f.key);
    }
    // Número y unidad nunca se separan al partir la línea.
    changes.forEach((c, i) => { c.id = `cam-${i + 1}`; c.title = KIND[c.kind]; c.text = describe(project, c).replace(/(\d) (mm|m²)/g, '$1\u00a0$2'); });

    // Lados de los muros: lo declarado frente a lo que encierran (solo informa).
    const sideNotes = [];
    for (const w of (project.walls || [])) {
      const s = sp.sides.get(w.id);
      if (!s) continue;
      const out = s.includes('outside'), rooms2 = s.filter(x => x !== 'outside').length;
      if (w.structure === 'exterior' && !out && rooms2) sideNotes.push({wallId: w.id, note: 'exterior-inside'});
      if (w.structure === 'partition' && out) sideNotes.push({wallId: w.id, note: 'partition-outside'});
    }
    const faceRoom = new Map();
    for (const r of rooms) if (status.get(r.id) === 'matched') { const c = usable.filter(f => F(r, f).iou >= opt.matchIoU || (F(r, f).share >= opt.adoptShare && F(r, f).cover >= opt.adoptCover)).sort((a, b) => F(r, b).iou - F(r, a).iou)[0]; if (c) faceRoom.set(c.key, r.id); }
    for (const c of changes) faceRoom.set(c.face, c.roomId || (c.room && c.room.id));
    for (const c of changes) if (c.born) for (const b of c.born) faceRoom.set(b.face, b.id);

    const notHandled = [];
    if (sp.skipped.curved.length) notHandled.push({what: 'Muros curvos', why: 'No se usan para cerrar estancias en este laboratorio: las estancias que dependan de ellos no se proponen.', walls: sp.skipped.curved});
    if (sp.skipped.low.length) notHandled.push({what: 'Muros bajos', why: 'Un muro bajo no cierra una estancia: separa, pero no encierra.', walls: sp.skipped.low});
    const holes = sp.faces.filter(f => f.holes.length).map(f => f.key);
    if (holes.length) notHandled.push({what: 'Espacios con una isla de muros dentro', why: 'El contrato no admite estancias con agujero interior: no se proponen.', faces: holes});
    const thin = sp.faces.filter(f => !f.polygon).map(f => f.key);
    if (thin.length) notHandled.push({what: 'Espacios más estrechos que sus muros', why: 'Al llevar los lados a las caras de los muros no queda superficie.', faces: thin});
    const small = sp.faces.filter(f => f.polygon && !f.holes.length && f.areaM2 < opt.minAreaM2).map(f => f.key);
    if (small.length) notHandled.push({what: 'Huecos pequeños', why: `Espacios cerrados de menos de ${String(opt.minAreaM2).replace('.', ',')} m² (cámaras, patinillos): no se proponen como estancia.`, faces: small});
    notHandled.push({what: 'Varias plantas', why: 'Se detecta una planta: escaleras, dobles alturas y altillos no se tratan.'});

    const report = {
      phase: opt.phase, options: opt, basis: signature(project),
      spaces: sp.faces.map(f => ({key: f.key, polygon: f.polygon, centre: f.centre, areaM2: f.areaM2, walls: f.walls, holes: f.holes.length, roomId: faceRoom.get(f.key) || null})),
      rooms: rooms.map(r => ({roomId: r.id, status: status.get(r.id)})),
      changes, open, overlapping, gaps: sp.gaps, free: sp.free, overlaps: sp.overlaps, sideNotes, notHandled,
      skipped: sp.skipped,
    };
    report.summary = summarize(project, report);
    return report;
  }

  const num = (x, d = 2) => x.toFixed(d).replace('.', ',');
  function describe(project, c) {
    const R = id => roomLabel((project.rooms || []).find(r => r.id === id));
    const O = id => objectLabel((project.objects || []).find(o => o.id === id));
    const born = id => (c.born || []).find(b => b.id === id) || (c.room && c.room.id === id ? c.room : null);
    const to = id => born(id) ? `«${born(id).name}»` : `«${R(id)}»`;
    const mv = c.moved && c.moved.length ? ' ' + c.moved.map(m => `«${O(m.objectId)}» pasa a ${to(m.to)}.`).join(' ') : '';
    const gap = c.suspect && c.suspect.length ? ` Ojo: un muro se queda a ${c.suspect.map(g => `${g.gapMm} mm`).join(', ')} de cerrar; quizá falte alargarlo.` : '';
    const M = id => { const m = (project.materials || []).find(x => x.id === id); const n = m && typeof m.name === 'string' ? m.name.trim() : ''; return n && !CJK.test(n) ? n : 'suelo sin nombre'; };
    if (c.kind === 'reshape') return `«${R(c.roomId)}» se aparta hasta ${c.deviationMm} mm de las caras de sus muros: pasa de ${num(c.before.areaM2)} a ${num(c.after.areaM2)} m².${c.protected ? ' Su forma la confirmó una persona: no viene marcado.' : ''}${gap}`;
    if (c.kind === 'split') return `Un muro parte «${R(c.roomId)}» (${num(c.before.areaM2)} m²): conserva su nombre, sus acabados y ${num(c.after.areaM2)} m²; ${c.born.length === 1 ? 'la otra parte es una estancia nueva' : `las otras ${c.born.length} partes son estancias nuevas`}, ${c.born.map(b => `«${b.name}» de ${num(b.areaM2)} m²`).join(', ')}, con el mismo suelo.${c.wallM2 >= 0.01 ? ` El muro nuevo ocupa ${num(c.wallM2)} m².` : ''}${mv}${gap}`;
    if (c.kind === 'merge') {
      const who = `«${R(c.roomId)}» y ${c.removed.map(id => `«${R(id)}»`).join(', ')}`;
      const head = c.suspect.length
        ? `${who} quedan en un mismo espacio porque el muro que las separa no llega a cerrar (le faltan ${c.suspect.map(g => `${g.gapMm} mm`).join(', ')}). Únelas solo si es lo que quieres; si no, alarga el muro.`
        : `Ya no hay muro entre ${who}: queda una sola, «${R(c.roomId)}», de ${num(c.after.areaM2)} m²${c.wallM2 >= 0.01 ? ` (el muro que se quita suma ${num(c.wallM2)} m²)` : ''}.`;
      return `${head}${c.floorChoice ? ` Tenían suelos distintos (${c.floorChoice.map(M).join(' y ')}): elige cuál queda.` : ''}${mv}`;
    }
    return `Espacio cerrado sin estancia: «${c.room.name}» de ${num(c.after.areaM2)} m²${c.room.familySource === 'contents' ? ', por lo que contiene' : ''}. ${c.floorDefault ? `Suelo: ${M(c.floorDefault)}, el primero del proyecto; cámbialo si no es.` : 'El proyecto no tiene ningún suelo: añade uno antes.'}${gap}`;
  }
  function summarize(project, r) {
    const n = (r.rooms.filter(x => x.status === 'matched')).length, total = (project.rooms || []).length;
    const parts = [];
    if (total) parts.push(`${n} de ${total} ${total === 1 ? 'estancia coincide' : 'estancias coinciden'} con lo que encierran los muros`);
    else parts.push('El proyecto no tiene estancias declaradas');
    if (r.changes.length) parts.push(`${r.changes.length} ${r.changes.length === 1 ? 'cambio propuesto' : 'cambios propuestos'}`);
    if (r.open.length) parts.push(`${r.open.length} ${r.open.length === 1 ? 'estancia no la cierran' : 'estancias no las cierran'} los muros`);
    if (r.gaps.length) parts.push(`${r.gaps.length} ${r.gaps.length === 1 ? 'muro casi cierra' : 'muros casi cierran'}`);
    return parts.join(' · ') + '.';
  }

  // ---------- 3. aplicar SOLO lo aceptado ----------
  function apply(project, report, accepted, choices = {}) {
    if (!report || report.basis !== signature(project)) throw Error('Los muros, las estancias o los muebles cambiaron desde la propuesta: vuelve a detectar.');
    const want = new Set(accepted || []);
    for (const id of want) if (!report.changes.some(c => c.id === id)) throw Error(`No hay ningún cambio «${id}» en la propuesta.`);
    const p = Core.clone(project), suggested = {method: 'suggested', review: 'unreviewed'}, applied = [], moved = [];
    const room = id => p.rooms.find(r => r.id === id);
    for (const c of report.changes) {
      if (!want.has(c.id)) continue;
      if (c.kind === 'reshape') { const r = room(c.roomId); r.polygon = c.polygon.map(q => ({...q})); r.source = {...suggested}; }
      if (c.kind === 'split') {
        const r = room(c.roomId); r.polygon = c.polygon.map(q => ({...q})); r.source = {...suggested};
        const at = p.rooms.indexOf(r);
        c.born.forEach((b, k) => {
          const nr = {id: b.id, name: b.name, family: b.family, polygon: b.polygon.map(q => ({...q})), source: {...suggested}};
          for (const key of ['floorMaterialId', 'countsTowardArea']) if (r[key] !== undefined) nr[key] = r[key];
          p.rooms.splice(at + 1 + k, 0, nr);
        });
      }
      if (c.kind === 'merge') {
        const r = room(c.roomId);
        if (c.floorChoice) {
          const pick = choices[c.id];
          if (!c.floorChoice.includes(pick)) throw Error(`«${roomLabel(r)}»: elige qué suelo queda antes de unir.`);
          r.floorMaterialId = pick;
        }
        r.polygon = c.polygon.map(q => ({...q})); r.source = {...suggested};
        p.rooms = p.rooms.filter(x => !c.removed.includes(x.id));
      }
      if (c.kind === 'create') {
        if (!c.floorChoice) throw Error('El proyecto no tiene ningún material de suelo: añade uno antes de crear estancias.');
        const pick = choices[c.id] === undefined ? c.floorDefault : choices[c.id];
        if (!c.floorChoice.includes(pick)) throw Error(`«${c.room.name}»: ese suelo no está en el proyecto.`);
        p.rooms.push({id: c.room.id, name: c.room.name, family: c.room.family, polygon: c.polygon.map(q => ({...q})),
          floorMaterialId: pick, countsTowardArea: true, source: {...suggested}});
      }
      for (const m of c.moved || []) { const o = p.objects.find(x => x.id === m.objectId); o.roomId = m.to; moved.push(m); }
      applied.push(c.id);
    }
    Core.validate(p, {strict: true});
    return {project: p, applied, moved};
  }

  return {DEFAULTS, FAMILY, detect, apply, signature, roomLabel, wallLabel, cap, of, _geo: {area, overlap, triangulate, normalize, deviation, inside, interiorPoint}};
});
