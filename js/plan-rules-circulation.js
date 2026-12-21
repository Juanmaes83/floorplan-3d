/* SCULPT AL-05 · Circulación, accesos y privacidad. Reglas adaptadas de ArchLang
   (src/lint/rules/reachability.ts: W_BATH_VIA_BEDROOM, W_ROOM_UNREACHABLE; src/lint/rules/circulation.ts:
   W_ROOM_NO_CLEAR_PATH, con src/analyze/occupancy.ts; src/lint/rules/circulation-facts.ts: W_PATH_TOO_NARROW,
   W_CIRCUITOUS_PATH, con src/analyze/circulation.ts; src/lint/rules/entrance.ts: W_NO_ENTRANCE,
   W_EXTERIOR_DOOR_ONTO_ROOF; src/lint/rules/privacy.ts: W_ROOM_VIA_PRIVATE, W_ENTRANCE_INTO_PRIVATE,
   W_CORRIDOR_DRAWN_INSIDE; src/lint/rules/per-room.ts: W_ROOM_DISCONNECTED) y los umbrales de src/lint/ruleset.ts,
   ChanMeng666/archlang@9cf98d7a9e67a88f0b4782599f721c44981533e3 (MIT, © 2026 Chan Meng). Copia fiel: labs/sculpt/archlang-9cf98d7/.
   Normalizado a FloorPlanProjectV1:
   - Grafo de accesos por planta: estancias y el exterior. Une dos nodos una puerta, una corredera o un hueco (la estancia de
     cada lado se toma a medio muro más 60 mm del centro del hueco) y un tramo de borde compartido sin muro de al menos
     300 mm (el «tramo abierto» del donante, src/analyze.ts openRunsOf). Una terraza de la planta baja con un tramo sin
     muro de al menos 700 mm hacia fuera también se abre al exterior.
   - Entradas: aristas con el exterior. En una planta alta con escalera, las aristas con el exterior no son entradas
     (balcones, terrazas, puertas al vacío); se llega por la escalera: la estancia que pisa la huella o el hueco de una
     escalera cuyo otro extremo está en una estancia alcanzada.
   - Rejilla de navegación propia de 50 mm (la ruta de la presentación usa celdas de 200 mm y holgura fija, y no sirve
     para medir anchos): los muros bloquean, las puertas y huecos abren su vano, los muebles sólidos (no las alfombras ni
     los equipos colgados) bloquean. El ancho libre de una celda es el doble de su distancia al muro o mueble más cercano;
     en el vano de una puerta batiente, su ancho menos 60 mm. ArchLang mide solo muebles y puertas; RUBIK también cuenta
     los muros, de modo que un pasillo estrecho se ve en el recorrido.
   Puro: no escribe en el proyecto. Muros curvos: la planta no se mide. */
(function (root) {
  'use strict';
  const node = typeof module === 'object';
  const Core = node ? require('./project-core.js') : root.FloorPlanCore;
  const Rules = node ? require('./plan-rules-core.js') : root.FloorPlanRulesCore;
  const Openings = node ? require('./plan-rules-openings.js') : root.FloorPlanRulesOpenings;
  const RoomsRules = node ? require('./plan-rules-rooms.js') : root.FloorPlanRulesRooms;
  const Tracing = node ? require('./tracing-core.js') : root.FloorPlanTracing;
  const Building = () => node ? require('./building-core.js') : root.FloorPlanBuilding;

  const t = (es, en, zh) => ({ es, en, zh });
  const r0 = v => Math.round(v);
  const m2 = mm2 => Math.round(mm2 / 1e4) / 100;
  const fmt = v => String(v).replace('.', ',');
  const mt = mm => Math.round(mm / 100) / 10;          // mm a metros con un decimal
  const CELL = 50;                        // rejilla de navegación, mm
  const MAX_CELLS = 400000;               // presupuesto de la rejilla por planta
  const SIDE_PROBE_MM = 60;               // más allá de la cara del muro para saber qué hay a cada lado de un hueco
  const MIN_OPEN_RUN_MM = 300;            // tramo sin muro que une dos estancias
  const MIN_OPEN_OUT_MM = 700;            // tramo sin muro de una terraza hacia fuera que cuenta como entrada
  const MIN_STRAIGHT_MM = 1000;           // por debajo, la razón de rodeo no es estable
  const PROBE = 50;
  const OUTDOOR = new Set(['terrace', 'balcony']);
  const WET = new Set(['bathroom', 'toilet']);
  const PRIVATE = new Set(['bedroom', 'bathroom', 'toilet']);
  const PASSABLE = new Set(['door', 'sliding-door', 'opening']);
  const NOT_SOLID = new Set(['rug', 'acwall']);
  const STORE_NAME = /\b(?:almac[eé]n|trastero|despensa|armario|vestidor|store|storage|closet|pantry|cupboard|wardrobe)\b/i;
  const EXT = -1;

  // ---------- geometría ----------
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), dot = (a, b) => a.x * b.x + a.y * b.y;
  function area(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a.x * b.y - b.x * a.y; } return s / 2; }
  function inside(p, ring) {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  }
  function segDist(p, a, b) {
    const d = sub(b, a), L2 = dot(d, d), k = L2 ? Math.max(0, Math.min(1, dot(sub(p, a), d) / L2)) : 0;
    return Math.hypot(p.x - a.x - d.x * k, p.y - a.y - d.y * k);
  }
  const ringDist = (p, ring) => { let d = Infinity; for (let i = 0; i < ring.length; i++) d = Math.min(d, segDist(p, ring[i], ring[(i + 1) % ring.length])); return d; };
  function bbox(P) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return { x0, y0, x1, y1 };
  }
  const centroid = P => { const b = bbox(P); const c = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], k = p.x * q.y - q.x * p.y; a += k; cx += (p.x + q.x) * k; cy += (p.y + q.y) * k; }
    return Math.abs(a) > 1e-6 ? { x: cx / (3 * a), y: cy / (3 * a) } : c; };
  function perimeterSamples(ring, step = PROBE) {
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / step));
      const u = L ? { x: (b.x - a.x) / L, y: (b.y - a.y) / L } : { x: 1, y: 0 };
      for (let k = 0; k < n; k++) out.push({ p: { x: a.x + (b.x - a.x) * (k + 0.5) / n, y: a.y + (b.y - a.y) * (k + 0.5) / n }, len: L / n, n: { x: -u.y, y: u.x } });
    }
    return out;
  }
  function longestRun(samples, ok) {
    const flags = samples.map(ok);
    if (flags.every(Boolean)) return samples.reduce((s, x) => s + x.len, 0);
    const start = flags.indexOf(false);
    let best = 0, run = 0;
    for (let k = 1; k <= samples.length; k++) {
      const i = (start + k) % samples.length;
      if (flags[i]) { run += samples[i].len; best = Math.max(best, run); } else run = 0;
    }
    return best;
  }
  const fin = v => Number.isFinite(v);
  const pointOk = p => !!p && fin(p.x) && fin(p.y);
  const wallOk = w => !!w && pointOk(w.start) && pointOk(w.end) && fin(w.thicknessMm) && w.thicknessMm > 0;
  const openingOk = o => !!o && fin(o.offsetMm) && fin(o.widthMm) && o.widthMm > 0;
  const roomOk = r => !!r && Array.isArray(r.polygon) && r.polygon.length >= 3 && r.polygon.every(pointOk);
  const objectOk = o => !!o && typeof o.type === 'string' && pointOk(o.position) && !!o.size && fin(o.size.widthMm) && fin(o.size.depthMm) && o.size.widthMm > 0 && o.size.depthMm > 0;
  const at = (f, s, d) => ({ x: f.S.x + f.u.x * s + f.n.x * d, y: f.S.y + f.u.y * s + f.n.y * d });
  const rect = (f, s0, s1, d0, d1) => [at(f, s0, d0), at(f, s1, d0), at(f, s1, d1), at(f, s0, d1)];
  // Uso: el declarado; si no, el del nombre. Un nombre que empieza por una palabra de paso («Galería de dormitorios»,
  // «Pasillo del baño») es un paso aunque luego nombre otro uso; la lista común de RUBIK lo leería como dormitorio.
  const PASSAGE_NAME = /^\s*(?:galer[ií]a|pasillo|distribuidor|corredor|recibidor|vest[ií]bulo|rellano|gallery|corridor|hallway|landing)\b/i;
  function familyOf(room) {
    const declared = Core.roomFamily(room);
    if (declared !== 'unspecified') return declared;
    if (PASSAGE_NAME.test(room.name || '')) return 'hallway';
    return Core.roomFamilyFromName(room.name) || 'unspecified';
  }
  const polysTouch = (A, B) => RoomsRules.overlap(A, B).area > 1e4;   // más de 0,01 m² en común

  // ---------- modelo de una planta: estancias, huecos, tramos abiertos, aristas ----------
  function model(source, { profile, stairZones = [] }) {
    const tol = Rules.threshold(profile, 'roomEdgeTolMm').value;
    const allowance = Rules.threshold(profile, 'doorClearAllowanceMm').value;
    const walls = (source?.walls || []).filter(w => wallOk(w) && w.status !== 'demolished');
    const curved = walls.filter(w => w.curve);
    const frames = walls.map(Openings.frame).filter(Boolean);
    const frameOf = new Map(frames.map(f => [f.w.id, f]));
    const bodies = frames.map(f => ({ f, id: f.w.id, poly: rect(f, 0, f.L, -f.t / 2, f.t / 2) }));
    const rooms = (source?.rooms || []).filter(roomOk).map((r, i) => {
      const ring = Core.roomRing(source, r).points.map(p => ({ x: p.x, y: p.y }));
      const family = familyOf(r);
      return { i, r, ring, family, annex: r.countsTowardArea === false, outdoor: OUTDOOR.has(family), area: Math.abs(area(ring)), box: bbox(ring) };
    });
    const zones = (stairZones || []).filter(z => Array.isArray(z.polygon) && z.polygon.length >= 3 && z.polygon.every(pointOk));
    for (const x of rooms) x.stairs = zones.filter(z => polysTouch(x.ring, z.polygon)).map(z => z.stairId);
    // Estancia en un punto: la más pequeña que lo contiene (una anexa dentro de otra gana).
    const bySize = rooms.slice().sort((a, b) => a.area - b.area);
    const roomAt = p => bySize.find(x => p.x >= x.box.x0 && p.x <= x.box.x1 && p.y >= x.box.y0 && p.y <= x.box.y1 && inside(p, x.ring)) || null;
    const walled = p => bodies.some(b => inside(p, b.poly) || ringDist(p, b.poly) <= tol);

    const edges = [];
    const ops = [];
    for (const o of source?.openings || []) {
      if (!openingOk(o) || !PASSABLE.has(o.kind)) continue;
      const f = frameOf.get(o.wallId);
      if (!f) continue;
      const s = o.offsetMm + o.widthMm / 2, d = f.t / 2 + SIDE_PROBE_MM;
      const c = at(f, s, 0), pa = at(f, s, d), pb = at(f, s, -d);
      const A = roomAt(pa), B = roomAt(pb);
      const clear = o.kind === 'door' ? Math.max(0, o.widthMm - allowance) : o.widthMm;
      const op = { o, f, c, clear, hinged: o.kind === 'door', sides: [A, B], outside: !A ? pa : !B ? pb : null, outDir: !A ? 1 : !B ? -1 : 0 };
      ops.push(op);
      if (!A && !B) continue;
      if (A && B && A === B) continue;
      edges.push({ a: A ? A.i : EXT, b: B ? B.i : EXT, via: 'opening', id: o.id, op, width: clear, hinged: op.hinged });
    }
    // Tramos abiertos entre estancias: borde compartido sin muro.
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
      const A = rooms[i], B = rooms[j];
      if (A.box.x1 + tol < B.box.x0 || B.box.x1 + tol < A.box.x0 || A.box.y1 + tol < B.box.y0 || B.box.y1 + tol < A.box.y0) continue;
      if ((A.annex && B.ring.some(p => inside(p, A.ring))) || (B.annex && A.ring.some(p => inside(p, B.ring)))) continue;
      const run = longestRun(perimeterSamples(A.ring), s => ringDist(s.p, B.ring) <= tol && !walled(s.p));
      if (run >= MIN_OPEN_RUN_MM) edges.push({ a: A.i, b: B.i, via: 'open', id: null, width: r0(run), hinged: false });
    }
    // Anexa dentro de otra estancia (un mirador): se une a ella por todo lo que no tiene muro.
    for (const x of rooms) if (x.annex) {
      const host = rooms.find(y => y !== x && !y.annex && x.ring.some(p => inside(p, y.ring)));
      if (host && !edges.some(e => (e.a === x.i && e.b === host.i) || (e.a === host.i && e.b === x.i))) {
        const run = longestRun(perimeterSamples(x.ring), s => inside(s.p, host.ring) || ringDist(s.p, host.ring) <= 1 ? !walled(s.p) : false);
        if (run >= MIN_OPEN_RUN_MM) edges.push({ a: host.i, b: x.i, via: 'open', id: null, width: r0(run), hinged: false });
      }
    }
    return { tol, walls, curved, frames, frameOf, bodies, rooms, zones, edges, ops, roomAt, walled, objects: (source?.objects || []).filter(objectOk) };
  }

  // Terraza con un tramo sin muro hacia fuera de al menos 700 mm: se entra por ella.
  function openOut(M) {
    const out = [];
    for (const x of M.rooms.filter(y => y.family === 'terrace' && !y.annex)) {
      const run = longestRun(perimeterSamples(x.ring), s => {
        if (M.walled(s.p)) return false;
        const q1 = { x: s.p.x + s.n.x * 100, y: s.p.y + s.n.y * 100 }, q2 = { x: s.p.x - s.n.x * 100, y: s.p.y - s.n.y * 100 };
        const q = inside(q1, x.ring) ? q2 : q1;
        return !M.roomAt(q);
      });
      if (run >= MIN_OPEN_OUT_MM) out.push({ a: x.i, b: EXT, via: 'open-out', id: null, width: r0(run), hinged: false });
    }
    return out;
  }

  function neighbours(M, edges) {
    const adj = M.rooms.map(() => []);
    for (const e of edges) {
      if (e.a !== EXT && e.b !== EXT) { adj[e.a].push({ to: e.b, e }); adj[e.b].push({ to: e.a, e }); }
    }
    return adj;
  }
  function reach(adj, sources, blocked = () => false) {
    const seen = new Set(), q = [];
    for (const s of sources) if (!blocked(s) && !seen.has(s)) { seen.add(s); q.push(s); }
    while (q.length) {
      const k = q.shift();
      for (const { to } of adj[k]) if (!seen.has(to) && !blocked(to)) { seen.add(to); q.push(to); }
    }
    return seen;
  }

  // ---------- rejilla de navegación ----------
  function navGrid(M) {
    const polys = M.rooms.map(x => x.ring).concat(M.bodies.map(b => b.poly));
    if (!polys.length) return { error: 'empty' };
    const B = bbox(polys.flat()), x0 = B.x0 - 3 * CELL, y0 = B.y0 - 3 * CELL;
    const W = Math.ceil((B.x1 - x0) / CELL) + 4, H = Math.ceil((B.y1 - y0) / CELL) + 4;
    if (W * H > MAX_CELLS) return { error: 'budget', cells: W * H };
    const N = W * H;
    const wall = new Uint8Array(N), furn = new Int32Array(N).fill(-1), owner = new Int32Array(N).fill(-1), carve = new Int32Array(N).fill(-1);
    const centre = k => ({ x: x0 + (k % W + 0.5) * CELL, y: y0 + (Math.floor(k / W) + 0.5) * CELL });
    const index = p => { const i = Math.floor((p.x - x0) / CELL), j = Math.floor((p.y - y0) / CELL); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
    const fill = (poly, fn) => {
      const bb = bbox(poly);
      for (let j = Math.max(0, Math.floor((bb.y0 - y0) / CELL)); j <= Math.min(H - 1, Math.floor((bb.y1 - y0) / CELL)); j++)
        for (let i = Math.max(0, Math.floor((bb.x0 - x0) / CELL)); i <= Math.min(W - 1, Math.floor((bb.x1 - x0) / CELL)); i++) {
          const k = j * W + i;
          if (inside(centre(k), poly)) fn(k);
        }
    };
    for (const b of M.bodies) {
      fill(b.poly, k => { wall[k] = 1; });
      for (let s = 0; s <= b.f.L; s += CELL / 2) { const k = index(at(b.f, s, 0)); if (k >= 0) wall[k] = 1; }
    }
    // Estancias de mayor a menor: la más pequeña se queda la celda.
    for (const x of M.rooms.slice().sort((a, b) => b.area - a.area)) fill(x.ring, k => { owner[k] = x.i; });
    M.ops.forEach((op, n) => {
      const d = op.f.t / 2 + SIDE_PROBE_MM;
      fill(rect(op.f, op.o.offsetMm, op.o.offsetMm + op.o.widthMm, -d, d), k => { carve[k] = n; wall[k] = 0; });
    });
    // Un anillo de celda alrededor de cada estancia (dibujo al eje o a la cara del muro): se queda con su dueño vecino.
    const grown = Int32Array.from(owner);
    for (let k = 0; k < N; k++) {
      if (owner[k] >= 0 || wall[k]) continue;
      for (const d of [1, -1, W, -W]) { const kk = k + d; if (kk >= 0 && kk < N && owner[kk] >= 0) { grown[k] = owner[kk]; break; } }
    }
    owner.set(grown);
    M.objects.forEach((o, n) => { if (!NOT_SOLID.has(o.type)) fill(Tracing.footprint(o), k => { if (owner[k] >= 0 || carve[k] >= 0) furn[k] = n; }); });
    const walk = new Uint8Array(N);
    for (let k = 0; k < N; k++) walk[k] = !wall[k] && (owner[k] >= 0 || carve[k] >= 0) ? 1 : 0;
    // Ancho libre: el doble de la distancia al muro o mueble más cercano (chaflán 1 y √2).
    const dist = new Float64Array(N).fill(Infinity);
    for (let k = 0; k < N; k++) if (wall[k] || furn[k] >= 0) dist[k] = 0;
    const D1 = CELL, D2 = CELL * Math.SQRT2;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; let v = dist[k];
      if (i > 0) v = Math.min(v, dist[k - 1] + D1);
      if (j > 0) { v = Math.min(v, dist[k - W] + D1); if (i > 0) v = Math.min(v, dist[k - W - 1] + D2); if (i < W - 1) v = Math.min(v, dist[k - W + 1] + D2); }
      dist[k] = v;
    }
    for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
      const k = j * W + i; let v = dist[k];
      if (i < W - 1) v = Math.min(v, dist[k + 1] + D1);
      if (j < H - 1) { v = Math.min(v, dist[k + W] + D1); if (i < W - 1) v = Math.min(v, dist[k + W + 1] + D2); if (i > 0) v = Math.min(v, dist[k + W - 1] + D2); }
      dist[k] = v;
    }
    const width = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      if (!walk[k] || furn[k] >= 0) { width[k] = 0; continue; }
      let w = fin(dist[k]) ? 2 * Math.max(0, dist[k] - CELL / 2) : Infinity;
      if (carve[k] >= 0) w = Math.min(w, M.ops[carve[k]].clear);
      width[k] = w;
    }
    return { W, H, N, wall, furn, owner, carve, walk, width, centre, index, fill };
  }

  // Camino más ancho (máx-mín) desde las semillas, 4 vecinos; guarda la celda que limita cada camino.
  function widest(G, seeds) {
    const B = new Float64Array(G.N).fill(-1), lim = new Int32Array(G.N).fill(-1);
    const heap = [];
    const push = (k, v) => { heap.push([v, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] >= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] > heap[m][0]) m = l; if (r < heap.length && heap[r][0] > heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    for (const k of seeds) if (G.width[k] > 0 && G.width[k] > B[k]) { B[k] = G.width[k]; lim[k] = k; push(k, B[k]); }
    while (heap.length) {
      const [v, k] = pop();
      if (v < B[k]) continue;
      for (const d of [1, -1, G.W, -G.W]) {
        const kk = k + d;
        if (kk < 0 || kk >= G.N || G.width[kk] <= 0) continue;
        if ((d === 1 && kk % G.W === 0) || (d === -1 && k % G.W === 0)) continue;
        const nv = Math.min(v, G.width[kk]);
        if (nv > B[kk]) { B[kk] = nv; lim[kk] = G.width[kk] < v ? kk : lim[k]; push(kk, nv); }
      }
    }
    return { B, lim };
  }
  // Recorrido más corto a pie (8 vecinos, sin cortar esquinas) desde las semillas; cada semilla lleva su punto de origen.
  function walkFrom(G, seeds) {
    const dist = new Float64Array(G.N).fill(Infinity), from = new Int32Array(G.N).fill(-1);
    const heap = [];
    const push = (k, v) => { heap.push([v, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    seeds.forEach(({ k, origin }) => { if (G.width[k] > 0 && dist[k] > 0) { dist[k] = 0; from[k] = origin; push(k, 0); } });
    const free = k => k >= 0 && k < G.N && G.width[k] > 0;
    while (heap.length) {
      const [v, k] = pop();
      if (v > dist[k]) continue;
      const i = k % G.W;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (i + di < 0 || i + di >= G.W) continue;
        const kk = k + di + dj * G.W;
        if (!free(kk)) continue;
        if (di && dj && (!free(k + di) || !free(k + dj * G.W))) continue;
        const nv = v + (di && dj ? CELL * Math.SQRT2 : CELL);
        if (nv < dist[kk]) { dist[kk] = nv; from[kk] = from[k]; push(kk, nv); }
      }
    }
    return { dist, from };
  }

  // ---------- reglas de una planta ----------
  // `ctx`: { levelId, waysIn: aristas con el exterior que son entradas, arrivals: estancias a las que se llega por una
  // escalera alcanzada, arrivalZones, canArrive: hay escalera que llega a alguna estancia, upper, roofDoors }.
  function rules(M, ctx, profile) {
    const th = key => Rules.threshold(profile, key).value;
    const findings = [], skipped = [];
    const push = (code, o) => findings.push(Rules.finding({ code, levelId: ctx.levelId, profile, ...o }));
    const rooms = M.rooms;
    const main = x => !x.annex;
    const label = x => x.family === 'unspecified';
    const noUses = new Set();
    const skipUses = x => { if (!noUses.has(x.i)) { noUses.add(x.i); skipped.push({ id: x.r.id, reason: 'no-uses' }); } };
    const edges = M.edges.concat(ctx.extraEdges || []);
    const adj = neighbours(M, edges);
    const extEdges = edges.filter(e => (e.a === EXT) !== (e.b === EXT));
    const roomOfExt = e => e.a === EXT ? e.b : e.a;
    const ways = ctx.waysIn;
    const sources = new Set([...ways.map(roomOfExt), ...ctx.arrivals]);
    const reached = reach(adj, sources);
    const degree = x => edges.filter(e => e.a === x.i || e.b === x.i).length;

    // W_NO_ENTRANCE
    if (rooms.some(main) && !ways.length && !ctx.arrivals.length) {
      const ids = ctx.levelId ? [ctx.levelId] : [rooms.find(main).r.id];
      push('W_NO_ENTRANCE', { ids, params: { level: !!ctx.levelId },
        message: ctx.levelId
          ? t('Esta planta no tiene ninguna puerta ni hueco al exterior y ninguna escalera llega a ella desde una planta con entrada: no se puede entrar.', 'This level has no door or opening to the outside and no stair reaches it from a level with a way in: there is no way in.', '该楼层没有通向室外的门或洞口，也没有楼梯从有入口的楼层到达：无法进入。')
          : t('El plano no tiene ninguna puerta ni hueco al exterior: no se puede entrar.', 'The plan has no door or opening to the outside: there is no way in.', '平面图没有通向室外的门或洞口：无法进入。') });
    }
    // W_ROOM_DISCONNECTED
    for (const x of rooms) {
      if (!main(x) || x.outdoor || degree(x) || x.stairs.length) continue;
      push('W_ROOM_DISCONNECTED', { ids: [x.r.id],
        message: t('Ninguna puerta, hueco ni tramo sin muro da a esta estancia: está aislada.', 'No door, opening or unwalled run gives onto this room: it is cut off.', '没有门、洞口或无墙段通向该房间：它是孤立的。') });
    }
    if (!sources.size) { if (rooms.length) skipped.push({ id: null, reason: 'no-entrance' }); return { findings, skipped }; }
    // W_ROOM_UNREACHABLE
    for (const x of rooms) {
      if (!main(x) || !degree(x) || reached.has(x.i)) continue;
      push('W_ROOM_UNREACHABLE', { ids: [x.r.id],
        message: ctx.arrivals.length && !ways.length
          ? t('Tiene puertas o huecos, pero no se llega a ella desde la escalera.', 'It has doors or openings, but it cannot be reached from the stair.', '房间有门或洞口，但从楼梯无法到达。')
          : t('Tiene puertas o huecos, pero no se llega a ella desde ninguna entrada.', 'It has doors or openings, but it cannot be reached from any entrance.', '房间有门或洞口，但从任何入口都无法到达。') });
    }

    // --- Privacidad ---
    for (const x of rooms) if (main(x) && label(x)) skipUses(x);
    const isPrivate = x => PRIVATE.has(x.family);
    const bedroom = x => x.family === 'bedroom';
    // W_BATH_VIA_BEDROOM: ningún baño o aseo se alcanza sin pasar por un dormitorio.
    const wet = rooms.filter(x => main(x) && WET.has(x.family) && reached.has(x.i));
    const viaBedroom = new Set();
    // Si todas las entradas dan a un dormitorio, todo pasa por él: lo explica W_ENTRANCE_INTO_PRIVATE, no este aviso.
    if (wet.length && [...sources].some(s => !bedroom(rooms[s]))) {
      const avoid = reach(adj, [...sources].filter(s => !bedroom(rooms[s])), s => bedroom(rooms[s]));
      if (!wet.some(x => avoid.has(x.i))) for (const x of wet) {
        const through = adj[x.i].map(n => rooms[n.to]).find(bedroom);
        viaBedroom.add(x.i);
        push('W_BATH_VIA_BEDROOM', { ids: through ? [x.r.id, through.r.id] : [x.r.id],
          message: t('Solo se llega a este baño o aseo atravesando un dormitorio: no hay ninguno al que se llegue sin hacerlo.', 'This bathroom or WC can only be reached through a bedroom: none can be reached without crossing one.', '只能穿过卧室到达该卫生间：没有不经过卧室即可到达的卫生间。') });
      }
    }
    // W_ENTRANCE_INTO_PRIVATE y W_CORRIDOR_DRAWN_INSIDE: solo con entradas propias (sin llegada por escalera).
    const behindEntrance = new Set();
    if (!ctx.arrivals.length && ways.length) {
      const ground = ways.filter(e => rooms[roomOfExt(e)].family !== 'balcony');
      const hasPublic = rooms.some(x => main(x) && !x.outdoor && !label(x) && !isPrivate(x));
      if (ground.length && hasPublic && ground.every(e => isPrivate(rooms[roomOfExt(e)]))) {
        for (const e of ground) {
          const x = rooms[roomOfExt(e)];
          behindEntrance.add(x.i);
          push('W_ENTRANCE_INTO_PRIVATE', { ids: [e.id || x.r.id, x.r.id].filter((v, i, a) => a.indexOf(v) === i),
            message: t('Todas las entradas dan a un dormitorio, baño o aseo: para entrar en casa hay que atravesar una estancia privada.', 'Every way in lands in a bedroom, bathroom or WC: entering the home means crossing a private room.', '所有入口都通向卧室或卫生间：进门必须穿过私密房间。') });
        }
      }
      if (!ground.length) {
        const exteriorBodies = M.bodies.filter(b => b.f.w.structure === 'exterior');
        const outerEdge = x => perimeterSamples(x.ring, 200).some(s => exteriorBodies.some(b => ringDist(s.p, b.poly) <= M.tol));
        for (const x of rooms) {
          if (!main(x) || x.family !== 'hallway' || STORE_NAME.test(x.r.name || '') || x.stairs.length || outerEdge(x)) continue;
          const mine = edges.filter(e => e.a === x.i || e.b === x.i);
          const others = new Set(mine.map(e => e.a === x.i ? e.b : e.a));
          if (!mine.length || others.size !== 1 || others.has(EXT) || !mine.some(e => e.hinged)) continue;
          push('W_CORRIDOR_DRAWN_INSIDE', { ids: [x.r.id, rooms[[...others][0]].r.id],
            message: t('El recibidor está dibujado dentro de otra estancia y todas las puertas al exterior dan a un balcón: falta la entrada real.', 'The entrance hall is drawn inside another room and every exterior door opens onto a balcony: the real way in is missing.', '玄关画在另一房间内，且所有外门都通向阳台：缺少真正的入口。') });
        }
      }
    }
    // W_ROOM_VIA_PRIVATE: quitar una sola estancia privada con al menos dos salidas deja estancias sin acceso. ArchLang
    // avisa estancia por estancia; aquí, un aviso por estancia privada con todas las que quedan detrás.
    for (const p of rooms) {
      if (!main(p) || !isPrivate(p) || sources.has(p.i) || adj[p.i].length < 2) continue;
      const without = reach(adj, sources, s => s === p.i);
      const behind = rooms.filter(x => x !== p && reached.has(x.i) && !without.has(x.i) && main(x) && !x.outdoor && !WET.has(x.family) &&
        x.family !== 'storage' && !viaBedroom.has(x.i) && !behindEntrance.has(x.i) && !label(x) && !ways.some(e => roomOfExt(e) === x.i));
      if (!behind.length) continue;
      const n = behind.length, through = p.family === 'bedroom' ? t('un dormitorio', 'a bedroom', '卧室') : t('un baño o aseo', 'a bathroom or WC', '卫生间');
      push('W_ROOM_VIA_PRIVATE', { ids: [p.r.id, ...behind.map(x => x.r.id)], measured: n, params: { rooms: n, private: p.family },
        message: t(n === 1 ? `Solo se llega a una estancia atravesando ${through.es}.` : `Solo se llega a ${n} estancias atravesando ${through.es}.`,
          n === 1 ? `One room can only be reached through ${through.en}.` : `${n} rooms can only be reached through ${through.en}.`,
          `有 ${n} 个房间只能穿过${through.zh}到达。`) });
    }
    // W_EXTERIOR_DOOR_ONTO_ROOF
    for (const id of ctx.roofDoors || []) {
      push('W_EXTERIOR_DOOR_ONTO_ROOF', { ids: [id],
        message: t('Esta puerta exterior de una planta alta da sobre el tejado de la planta de abajo: no es una entrada.', 'This exterior door on an upper level opens over the roof of the level below: it is not a way in.', '该上层外门开向下层屋顶：不是入口。') });
    }

    // --- Rejilla: anchos, rodeos, suelo libre ---
    if (M.curved.length) { skipped.push({ id: null, reason: 'curved-wall' }); return { findings, skipped }; }
    const G = navGrid(M);
    if (G.error) { skipped.push({ id: null, reason: G.error === 'budget' ? 'budget' : 'empty' }); return { findings, skipped }; }
    const opIndex = new Map(M.ops.map((op, n) => [op.o.id, n]));
    const seedsOf = list => {
      const out = [];
      for (const e of list) {
        if (e.via === 'opening') {
          const n = opIndex.get(e.id);
          for (let k = 0; k < G.N; k++) if (G.carve[k] === n && G.width[k] > 0) out.push({ k, origin: e.op.c });
        } else if (e.via === 'open-out') {
          const x = rooms[roomOfExt(e)];
          for (let k = 0; k < G.N; k++) if (G.owner[k] === x.i && G.width[k] > 0 && [1, -1, G.W, -G.W].some(d => !G.walk[k + d] && !G.wall[k + d])) out.push({ k, origin: G.centre(k) });
        }
      }
      return out;
    };
    const arrivalSeeds = [];
    for (const z of ctx.arrivalZones || []) G.fill(z, k => { if (G.width[k] > 0) arrivalSeeds.push({ k, origin: centroid(z) }); });
    const entrance = ways.filter(e => e.op?.o.isEntrance);
    const allSeeds = seedsOf(ways).concat(arrivalSeeds);
    const mainSeeds = entrance.length ? seedsOf(entrance) : allSeeds;
    const cellsOf = new Map(rooms.map(x => [x.i, []]));
    for (let k = 0; k < G.N; k++) if (G.owner[k] >= 0 && G.walk[k]) cellsOf.get(G.owner[k]).push(k);
    const ownWay = x => ways.some(e => roomOfExt(e) === x.i) || ctx.arrivals.includes(x.i);

    // W_PATH_TOO_NARROW: el paso más estrecho del camino más ancho desde la entrada, agrupado por lo que lo limita.
    if (allSeeds.length) {
      const minW = th('minPathClearWidthMm');
      const wMain = widest(G, mainSeeds.map(s => s.k)), wAll = mainSeeds === allSeeds ? wMain : widest(G, allSeeds.map(s => s.k));
      const groups = new Map();
      for (const x of rooms) {
        if (!main(x)) continue;
        const R = ownWay(x) ? wAll : wMain;
        let best = -1, lim = -1;
        for (const k of cellsOf.get(x.i)) if (R.B[k] > best) { best = R.B[k]; lim = R.lim[k]; }
        if (!(best > 0) || best >= minW || lim < 0) continue;
        const key = limiterOf(G, M, lim);
        const g = groups.get(key.id) || { ...key, width: best, rooms: [] };
        g.width = Math.min(g.width, best); g.rooms.push(x.r.id);
        groups.set(key.id, g);
      }
      for (const g of groups.values()) {
        const w = r0(g.width);
        const what = g.kind === 'opening' ? t('el vano de una puerta o hueco', 'a door or opening', '门或洞口')
          : g.kind === 'object' ? t('un mueble', 'a piece of furniture', '家具') : t('un muro', 'a wall', '墙体');
        push('W_PATH_TOO_NARROW', { ids: [g.id, ...g.rooms], measured: w, thresholdKey: 'minPathClearWidthMm', params: { limiter: g.kind, rooms: g.rooms.length },
          message: t(`El camino más ancho desde la entrada se estrecha a ${w} mm en ${what.es}; ${g.rooms.length === 1 ? 'afecta a una estancia' : `afecta a ${g.rooms.length} estancias`}.`,
            `The widest route from the entrance narrows to ${w} mm at ${what.en}; it affects ${g.rooms.length === 1 ? 'one room' : `${g.rooms.length} rooms`}.`,
            `从入口出发的最宽路径在${what.zh}处收窄至 ${w} mm；影响 ${g.rooms.length} 个房间。`) });
      }
      // W_CIRCUITOUS_PATH: recorrido a pie desde la entrada más cercana frente a la línea recta.
      const maxR = th('maxDetourRatio');
      const origins = allSeeds.map(s => s.origin);
      const walked = walkFrom(G, allSeeds.map((s, n) => ({ k: s.k, origin: n })));
      for (const x of rooms) {
        if (!main(x) || ownWay(x)) continue;
        const c = centroid(x.ring);
        let target = -1, best = Infinity;
        for (const k of cellsOf.get(x.i)) {
          if (!fin(walked.dist[k])) continue;
          const p = G.centre(k), d = Math.hypot(p.x - c.x, p.y - c.y);
          if (d < best) { best = d; target = k; }
        }
        if (target < 0) continue;
        const o = origins[walked.from[target]], p = G.centre(target);
        const straight = Math.hypot(p.x - o.x, p.y - o.y);
        if (straight < MIN_STRAIGHT_MM) continue;
        const ratio = Math.round(walked.dist[target] / straight * 10) / 10;
        if (ratio > maxR) push('W_CIRCUITOUS_PATH', { ids: [x.r.id], measured: ratio, thresholdKey: 'maxDetourRatio',
          params: { walkMm: r0(walked.dist[target]), straightMm: r0(straight) },
          message: t(`Para llegar desde la entrada hay que andar ${fmt(mt(walked.dist[target]))} m, ${fmt(ratio)} veces la línea recta (${fmt(mt(straight))} m).`,
            `Reaching it from the entrance takes a ${mt(walked.dist[target])} m walk, ${ratio} times the straight line (${mt(straight)} m).`,
            `从入口步行需 ${mt(walked.dist[target])} m，是直线距离（${mt(straight)} m）的 ${ratio} 倍。`) });
      }
    }

    // W_ROOM_NO_CLEAR_PATH: desde sus puertas, el suelo libre de muebles que se alcanza.
    if (M.objects.length) {
      const minA = th('minClearAreaM2') * 1e6, cellA = CELL * CELL;
      const zones = M.zones.map(z => z.polygon);
      for (const x of rooms) {
        if (!main(x) || !degree(x)) continue;
        const cells = cellsOf.get(x.i), free = cells.filter(k => G.furn[k] < 0);
        if (!cells.some(k => G.furn[k] >= 0) || free.length * cellA < minA) continue;
        const mine = new Set(free), seen = new Set(), q = [];
        for (const k of free) {
          const door = [1, -1, G.W, -G.W].some(d => { const kk = k + d; return G.walk[kk] && G.owner[kk] !== x.i && (G.owner[kk] >= 0 || G.carve[kk] >= 0); });
          if (door || (G.carve[k] >= 0) || zones.some(z => inside(G.centre(k), z))) { seen.add(k); q.push(k); }
        }
        while (q.length) {
          const k = q.pop();
          for (const d of [1, -1, G.W, -G.W]) { const kk = k + d; if (mine.has(kk) && !seen.has(kk)) { seen.add(kk); q.push(kk); } }
        }
        const got = seen.size * cellA;
        if (got < minA) push('W_ROOM_NO_CLEAR_PATH', { ids: [x.r.id], measured: m2(got), thresholdKey: 'minClearAreaM2',
          params: { freeM2: m2(free.length * cellA) },
          message: t(`Desde la puerta solo se alcanzan ${fmt(m2(got))} m² de suelo libre; los muebles cierran el resto (${fmt(m2(free.length * cellA))} m² libres en total).`,
            `From the door only ${m2(got)} m² of clear floor can be reached; furniture closes off the rest (${m2(free.length * cellA)} m² clear in all).`,
            `从门口只能到达 ${m2(got)} m² 的空地；其余被家具阻隔（共 ${m2(free.length * cellA)} m² 空地）。`) });
      }
    }
    return { findings, skipped };
  }

  // Qué limita el paso en una celda: el hueco cuyo vano la contiene, si no el mueble o el muro más cercano.
  function limiterOf(G, M, k) {
    if (G.carve[k] >= 0 && G.width[k] >= M.ops[G.carve[k]].clear - 1) return { kind: 'opening', id: M.ops[G.carve[k]].o.id };
    // Un mueble a la distancia que marca el ancho es lo que se puede mover: se nombra antes que el muro.
    const p = G.centre(k), reachMm = G.width[k] / 2 + CELL;
    let obj = null, dObj = Infinity, wall = null, dWall = Infinity;
    for (const o of M.objects) {
      if (NOT_SOLID.has(o.type)) continue;
      const dd = inside(p, Tracing.footprint(o)) ? 0 : ringDist(p, Tracing.footprint(o));
      if (dd < dObj) { dObj = dd; obj = o; }
    }
    for (const b of M.bodies) { const dd = ringDist(p, b.poly); if (dd < dWall) { dWall = dd; wall = b; } }
    // En el vano de una puerta que no la limita su propio ancho, lo que estrecha está al otro lado del marco: más alcance.
    const inVano = G.carve[k] >= 0;
    if (obj && dObj <= (inVano ? G.width[k] + CELL : reachMm)) return { kind: 'object', id: obj.id };
    if (inVano) return { kind: 'opening', id: M.ops[G.carve[k]].o.id };
    return wall ? { kind: 'wall', id: wall.id } : { kind: 'wall', id: null };
  }

  // Una planta sola (proyecto suelto): se entra por las aristas con el exterior.
  function check(source, { profile = Rules.DEFAULT_PROFILE, levelId = null, stairZones = [] } = {}) {
    const M = model(source, { profile, stairZones: stairZones.map((p, n) => Array.isArray(p) ? { polygon: p, stairId: 'zone-' + n } : p) });
    const extra = openOut(M);
    const ext = M.edges.concat(extra).filter(e => (e.a === EXT) !== (e.b === EXT));
    const out = rules(M, { levelId, waysIn: ext, arrivals: [], arrivalZones: [], canArrive: false, extraEdges: extra }, profile);
    for (const r of source?.rooms || []) if (!roomOk(r)) out.skipped.push({ id: r?.id ?? null, reason: 'incomplete' });
    return { profile, findings: out.findings, skipped: out.skipped };
  }

  // Edificio (dos plantas como mucho): llegadas por escalera y puertas que dan sobre el tejado de la planta de abajo.
  function checkBuilding(building, { profile = Rules.DEFAULT_PROFILE } = {}) {
    const B = Building();
    const levels = (building?.levels || []).slice().sort((a, b) => a.order - b.order);
    const lowest = levels[0]?.id;
    const off = l => l.offsetMm && fin(l.offsetMm.x) && fin(l.offsetMm.y) ? l.offsetMm : { x: 0, y: 0 };
    // Solo escaleras con geometría completa: un edificio parcial (sin arranque, giro o largo) no inventa su huella.
    const stairOk = s => s && s.startMm && fin(s.startMm.x) && fin(s.startMm.y) && [s.rotationDeg, s.widthMm, s.runLengthMm].every(fin);
    const placed = { ...building, stairs: (building?.stairs || []).filter(stairOk) };
    const info = new Map();
    for (const l of levels) {
      const zones = B.stairZonesOf(placed, { ...l, offsetMm: off(l) });
      const M = model(l.project, { profile, stairZones: zones });
      const extra = l.id === lowest || levels.length === 1 ? openOut(M) : [];
      info.set(l.id, { l, M, extra, zones });
    }
    // Puertas exteriores de una planta alta cuyo exterior cae sobre una estancia interior de una planta inferior.
    for (const l of levels) {
      const I = info.get(l.id);
      I.roof = new Set();
      if (l.id === lowest) continue;
      const below = levels.filter(x => x.order < l.order).map(x => info.get(x.id));
      for (const e of I.M.edges) {
        if (!((e.a === EXT) !== (e.b === EXT)) || e.via !== 'opening' || !['door', 'sliding-door'].includes(e.op.o.kind)) continue;
        const op = e.op, q = at(op.f, op.o.offsetMm + op.o.widthMm / 2, op.outDir * (op.f.t / 2 + op.f.t));
        const g = { x: q.x + off(l).x, y: q.y + off(l).y };
        if (below.some(J => J.M.rooms.some(x => !x.annex && !x.outdoor && inside({ x: g.x - off(J.l).x, y: g.y - off(J.l).y }, x.ring)))) I.roof.add(op.o.id);
      }
    }
    // Llegadas: punto fijo sobre las escaleras (el otro extremo en una estancia alcanzada).
    const stairs = placed.stairs;
    const zoneRooms = (I, stairId) => I.M.rooms.filter(x => x.stairs.includes(stairId)).map(x => x.i);
    for (const I of info.values()) {
      I.canArrive = I.zones.some(z => I.M.rooms.some(x => x.stairs.includes(z.stairId)));
      const ext = I.M.edges.concat(I.extra).filter(e => (e.a === EXT) !== (e.b === EXT) && !I.roof.has(e.id));
      I.ext = ext;
      I.waysIn = I.l.id === lowest || !I.canArrive ? ext : [];
      I.arrivals = new Set();
      I.adj = neighbours(I.M, I.M.edges.concat(I.extra));
    }
    const settle = () => {
      for (let round = 0; round < 4; round++) {
        let changed = false;
        for (const I of info.values()) I.reached = reach(I.adj, [...I.waysIn.map(e => e.a === EXT ? e.b : e.a), ...I.arrivals]);
        for (const s of stairs) {
          const A = info.get(s.fromLevelId), C = info.get(s.toLevelId);
          if (!A || !C) continue;
          const ra = zoneRooms(A, s.id), rc = zoneRooms(C, s.id);
          if (ra.some(i => A.reached.has(i))) for (const i of rc) if (!C.arrivals.has(i)) { C.arrivals.add(i); C.arrivalStairs = (C.arrivalStairs || new Set()).add(s.id); changed = true; }
          if (rc.some(i => C.reached.has(i))) for (const i of ra) if (!A.arrivals.has(i) && !A.reached.has(i)) { A.arrivals.add(i); A.arrivalStairs = (A.arrivalStairs || new Set()).add(s.id); changed = true; }
        }
        if (!changed) break;
      }
    };
    settle();
    // Casa en ladera: una planta alta a la que no llega ninguna escalera alcanzada se entra por sus propias puertas.
    let hillside = false;
    for (const I of info.values()) if (!I.waysIn.length && !I.arrivals.size && I.ext.length) { I.waysIn = I.ext; hillside = true; }
    if (hillside) settle();
    const out = new Map();
    for (const I of info.values()) {
      const arrivalZones = I.zones.filter(z => I.arrivalStairs?.has(z.stairId)).map(z => z.polygon);
      const res = rules(I.M, { levelId: I.l.id, waysIn: I.waysIn, arrivals: [...I.arrivals], arrivalZones, canArrive: I.canArrive,
        roofDoors: [...I.roof], extraEdges: I.extra }, profile);
      for (const r of I.l.project?.rooms || []) if (!roomOk(r)) res.skipped.push({ id: r?.id ?? null, reason: 'incomplete' });
      out.set(I.l.id, { profile, findings: res.findings, skipped: res.skipped });
    }
    return out;
  }

  // Grafo de accesos de una planta, para pruebas y diagnóstico: aristas con los ids de sus estancias.
  function graph(source, { profile = Rules.DEFAULT_PROFILE } = {}) {
    const M = model(source, { profile });
    const id = i => i === EXT ? 'EXT' : M.rooms[i].r.id;
    return M.edges.concat(openOut(M)).map(e => ({ a: id(e.a), b: id(e.b), via: e.via, id: e.id, width: e.width }));
  }

  // Las 11 comprobaciones de la familia «Circulación, accesos y privacidad» del anexo (AL-05).
  const C = (code, status, note) => Object.freeze({ code, status, note });
  const MEASURED = t('Se mide en «Comprobar el plano».', 'Measured in «Check the plan».', '在平面图检查中测量。');
  const COVERAGE = Object.freeze([
    ...['W_BATH_VIA_BEDROOM', 'W_CORRIDOR_DRAWN_INSIDE', 'W_ENTRANCE_INTO_PRIVATE', 'W_EXTERIOR_DOOR_ONTO_ROOF', 'W_NO_ENTRANCE',
      'W_ROOM_DISCONNECTED', 'W_ROOM_NO_CLEAR_PATH', 'W_ROOM_UNREACHABLE', 'W_ROOM_VIA_PRIVATE', 'W_CIRCUITOUS_PATH'].map(code => C(code, 'measured', MEASURED)),
    C('W_PATH_TOO_NARROW', 'measured', t('Se mide en una rejilla propia de 50 mm; además de muebles y puertas, cuenta los muros, que ArchLang no cuenta.', 'Measured on RUBIK\'s own 50 mm grid; besides furniture and doors it counts walls, which ArchLang does not.', '在 RUBIK 自有的 50 mm 网格上测量；除家具和门外还计入墙体，ArchLang 不计入。'))
  ]);

  const api = { check, checkBuilding, graph, COVERAGE };
  if (node) module.exports = api;
  else root.FloorPlanRulesCirculation = api;
})(globalThis);
