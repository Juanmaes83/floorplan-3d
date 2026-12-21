/* SCULPT AL-03 · Mobiliario y holguras. Reglas adaptadas de ArchLang
   (src/lint/rules/furniture.ts: W_FIXTURE_FLOATING, W_FIXTURE_BACK_TO_ROOM, W_FIXTURE_WRONG_ROOM, W_FURN_CLEARANCE;
   src/lint/rules/footprint.ts: W_FOOTPRINT_TRANSPOSED, W_BED_UNDERSIZED; src/lint/rules/clearances.ts: W_WC_SIDE_CLEARANCE,
   W_ACCESSIBLE_WC_SIDE_WALL, W_FURNITURE_OVER_WINDOW, W_HOB_UNDER_WINDOW, W_HOB_FRIDGE_GAP, W_HOB_NO_LANDING;
   src/lint/rules/furniture-relations.ts: W_SEAT_FACING_AWAY, W_SEAT_FACING_WALL; src/lint/rules/room-contents.ts:
   W_TABLE_NO_SEAT), con el catálogo de piezas de src/fixtures-catalog.ts, la orientación de src/fixture-orientation.ts,
   las franjas de src/lint/clearance-measure.ts y src/lint/hob-landing.ts, y la holgura de estancia de src/analyze/rooms.ts,
   ChanMeng666/archlang@9cf98d7a9e67a88f0b4782599f721c44981533e3 (MIT, © 2026 Chan Meng). Copia fiel: labs/sculpt/archlang-9cf98d7/.
   Normalizado a FloorPlanProjectV1: el dorso de una pieza es su lado local −y (como `rotate 0` en ArchLang) y cualquier giro
   se mide, no solo los cuartos de vuelta. Las otras siete comprobaciones de la familia se declaran en COVERAGE: cuatro ya
   las hace RUBIK y tres no tienen datos en el contrato. Puro: no escribe en el proyecto. Muros curvos: no se miden. */
(function (root) {
  'use strict';
  const node = typeof module === 'object';
  const Core = node ? require('./project-core.js') : root.FloorPlanCore;
  const Tracing = node ? require('./tracing-core.js') : root.FloorPlanTracing;
  const Review = node ? require('./layout-review.js') : root.FloorPlanLayoutReview;
  const Rules = node ? require('./plan-rules-core.js') : root.FloorPlanRulesCore;
  const Openings = node ? require('./plan-rules-openings.js') : root.FloorPlanRulesOpenings;

  const t = (es, en, zh) => ({ es, en, zh });
  const r0 = v => Math.round(v);
  const PARALLEL_SIN = Math.sin(5 * Math.PI / 180);
  const WALL_SLACK_MM = 30;          // ArchLang WALL_COLLISION_SLACK_MM (src/lint/measure.ts)
  const DOOR_HEAD_MM = 2100;         // una ventana con antepecho a esta altura o más no queda detrás de un mueble
  const SIDE_WALL_REACH_MM = 10000;  // ArchLang SIDE_WALL_REACH_MM (clearances.ts)
  const AREA_EPS = 1, ABUT_EPS_MM = 1;
  const oblong = (long, short) => 4 * long >= 5 * short;

  // Catálogo de piezas: cada tipo de RUBIK con la familia de ArchLang que hace su papel y sus banderas
  // (src/fixtures-catalog.ts). `foot` es el [a lo largo, fondo] con que el donante juzga la forma; la cuna usa el de
  // RUBIK, que la dibuja apaisada. El `vanity` de RUBIK es un mueble de lavabo (el `basin` del donante).
  const SPEC = Object.freeze({
    toilet: { as: 'wc', wall: true, fixed: true, clear: 450, foot: [400, 700] },
    vanity: { as: 'basin', wall: true, clear: 450, foot: [600, 450] },
    bathtub: { as: 'bathtub', wall: true, fixed: true, clear: 550, foot: [1700, 700] },
    shower: { as: 'shower', wall: true, symmetric: true, foot: [900, 900] },
    ksink: { as: 'kitchen_sink', wall: true, clear: 550, foot: [800, 600] },
    counter: { as: 'counter', wall: true, clear: 550, foot: [600, 600] },
    stove: { as: 'stove', wall: true, clear: 550, foot: [600, 600] },
    fridge: { as: 'fridge', wall: true, clear: 550, tall: true, foot: [600, 650] },
    dishwasher: { as: 'dishwasher', wall: true, clear: 550, foot: [600, 600] },
    washer: { as: 'washer', wall: true, clear: 550, foot: [600, 600] },
    dryer: { as: 'dryer', wall: true, clear: 550, foot: [600, 600] },
    waterheater: { as: 'water_heater', wall: true, foot: [600, 600] },
    acwall: { as: 'air_conditioner', wall: true, fixed: true, overhead: true, directional: true, foot: [900, 250] },
    bed: { as: 'bed', fixed: true, directional: true, foot: [1500, 2000] },
    crib: { as: 'crib', fixed: true, directional: true, foot: [1250, 700] },
    nightstand: { as: 'nightstand', directional: true, foot: [450, 400] },
    wardrobe: { as: 'wardrobe', directional: true, tall: true, foot: [1800, 600] },
    bookshelf: { as: 'bookshelf', directional: true, tall: true, foot: [900, 300] },
    dresser: { as: 'dresser', directional: true, clear: 600, foot: [1200, 500] },
    tv: { as: 'tv', fixed: true, directional: true, wallMounted: true, foot: [1200, 80] },
    treadmill: { as: 'treadmill', fixed: true, directional: true, clear: 900, foot: [800, 1800] },
    shoecab: { as: 'shoe_cabinet', directional: true, foot: [800, 300] },
    tvstand: { as: 'tv_unit', directional: true, foot: [1500, 450] },
    ovencol: { as: 'tall_cabinet', directional: true, tall: true, foot: [600, 600] },
    cabinet: { as: 'sideboard', directional: true, foot: [1600, 450] },
    cornersofa: { as: 'corner_sofa', fixed: true, foot: [2600, 1600] },
    rug: { as: 'rug', symmetric: true, underlay: true }
  });
  const specOf = type => SPEC[type] || {};
  const orientationMatters = s => !s.symmetric && !!(s.wall || s.directional);
  const backsOntoWall = s => !!(s.wall || s.wallMounted);
  const NOT_SOLID = new Set(['rug', 'acwall']);                  // revestimiento de suelo y equipo colgado
  const WORKTOP = new Set(['counter', 'island']);
  const INSERT = new Set(['stove', 'ksink']);                    // piezas que RUBIK pone sobre una encimera
  const SEATS = new Set(['chair', 'officechair']);
  const SEAT_TABLES = new Set(['table', 'roundtable', 'desk']);
  const DINING_TABLES = new Set(['table', 'roundtable']);
  const TABLE_SEATS = new Set(['chair', 'officechair', 'barstool']);
  const LOUNGE = new Set(['sofa', 'armchair', 'cornersofa']);
  const DAY = new Set(['living', 'dining', 'kitchen']);
  // Una estancia accesible lo dice su nombre (ArchLang labelSaysAccessible), en inglés o en español, sin negación delante.
  const ACCESSIBLE_RE = /\b(?:accessible|wheelchair|disabled|accesible|adaptad[oa]|pmr|minusv[aá]lid[oa]s?)\b/gi;
  const NEGATED_RE = /\b(?:non|not|no)[\s-]*$/i;
  function labelSaysAccessible(label) {
    if (typeof label !== 'string') return false;
    for (const m of label.matchAll(ACCESSIBLE_RE)) if (!NEGATED_RE.test(label.slice(0, m.index))) return true;
    return false;
  }

  // ---------- geometría pura en mm ----------
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const mul = (a, k) => ({ x: a.x * k, y: a.y * k }), dot = (a, b) => a.x * b.x + a.y * b.y, neg = a => ({ x: -a.x, y: -a.y });
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  function area(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a.x * b.y - b.x * a.y; } return s / 2; }
  function inside(p, ring) {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  }
  // Recorte de un polígono por el semiplano f(p) >= 0, con f lineal (Sutherland-Hodgman).
  function clipHalf(P, f) {
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const k = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); }
    }
    return out;
  }
  // Franja delante de una cara: origen O en la cara, eje `a` a lo largo (s en [lo, hi]) y normal exterior `n` (t en [0, depth]).
  const strip = (O, a, n, lo, hi, depth) => ({ O, a, n, lo, hi, depth });
  const sOf = (S, p) => dot(sub(p, S.O), S.a), tOf = (S, p) => dot(sub(p, S.O), S.n);
  function inBand(S, P, depth = S.depth) {
    let Q = clipHalf(P, p => sOf(S, p) - S.lo);
    Q = clipHalf(Q, p => S.hi - sOf(S, p));
    if (depth !== Infinity) Q = clipHalf(Q, p => depth - tOf(S, p));
    return Q;
  }
  // Distancia desde la cara hasta el primer obstáculo dentro de la franja, o null si no hay ninguno.
  function standoff(S, P, depth = S.depth) {
    const Q = clipHalf(inBand(S, P, depth), p => tOf(S, p));
    return Q.length >= 3 && Math.abs(area(Q)) > AREA_EPS ? Math.max(0, Math.min(...Q.map(p => tOf(S, p)))) : null;
  }
  function nearest(S, obstacles, depth = S.depth) {
    let best = null;
    for (const ob of obstacles) {
      const d = standoff(S, ob.poly, depth);
      if (d !== null && (!best || d < best.d)) best = { d, ob };
    }
    return best;
  }
  function sector(door, steps = 16) {
    const h = { x: door.h[0], y: door.h[1] }, pts = [h];
    for (let i = 0; i <= steps; i++) {
      const a = (Math.PI / 2) * i / steps, c = Math.cos(a), s = Math.sin(a);
      pts.push({ x: h.x + door.len * (c * door.c[0] + s * door.o[0]), y: h.y + door.len * (c * door.c[1] + s * door.o[1]) });
    }
    return pts;
  }
  const at = (f, s, d) => ({ x: f.S.x + f.u.x * s + f.n.x * d, y: f.S.y + f.u.y * s + f.n.y * d });
  const rect = (f, s0, s1, d0, d1) => [at(f, s0, d0), at(f, s1, d0), at(f, s1, d1), at(f, s0, d1)];
  // Tramos [a, b] unidos y su longitud total.
  function merged(spans) {
    const list = spans.filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]), out = [];
    for (const [a, b] of list) { const last = out[out.length - 1]; if (last && a <= last[1]) last[1] = Math.max(last[1], b); else out.push([a, b]); }
    return out;
  }
  const total = spans => merged(spans).reduce((s, [a, b]) => s + b - a, 0);

  // ---------- la pieza en su marco local: x a lo ancho, y hacia el frente; dorso en −y ----------
  function piece(o) {
    const r = o.rotationDeg * Math.PI / 180, ex = { x: Math.cos(r), y: Math.sin(r) }, ey = { x: -Math.sin(r), y: Math.cos(r) };
    const hw = o.size.widthMm / 2, hd = o.size.depthMm / 2, c = o.position;
    const L = (lx, ly) => ({ x: c.x + ex.x * lx + ey.x * ly, y: c.y + ex.y * lx + ey.y * ly });
    const edge = (a, b, out, along, len) => ({ a, b, mid: mul(add(a, b), 0.5), out, along, len });
    return {
      o, spec: specOf(o.type), ex, ey, hw, hd, L, poly: Tracing.footprint(o),
      edges: {
        back: edge(L(-hw, -hd), L(hw, -hd), neg(ey), ex, 2 * hw),
        front: edge(L(-hw, hd), L(hw, hd), ey, ex, 2 * hw),
        left: edge(L(-hw, -hd), L(-hw, hd), neg(ex), ey, 2 * hd),
        right: edge(L(hw, -hd), L(hw, hd), ex, ey, 2 * hd)
      }
    };
  }
  // Franja de un lado de la pieza a todo lo largo del lado (o de [lo, hi] en coordenadas del lado, desde su centro).
  const sideStrip = (e, depth, lo = -e.len / 2, hi = e.len / 2) => strip(e.mid, e.along, e.out, lo, hi, depth);
  // Lados que pueden ser el dorso según la forma (ArchLang backCandidateEdges): el lado largo de la pieza ha de ser el
  // eje del fondo del catálogo; una pieza o un catálogo cuadrados admiten los cuatro.
  function backCandidates(o, foot) {
    const w = o.size.widthMm, h = o.size.depthMm;
    if (!foot || foot[0] === foot[1] || w === h) return ['back', 'front', 'left', 'right'];
    return (h > w) === (foot[1] > foot[0]) ? ['back', 'front'] : ['left', 'right'];
  }
  const TURN = { left: -90, right: 90, front: 180 };

  // Datos mínimos para medir (como AL-02).
  const fin = v => Number.isFinite(v);
  const pointOk = p => !!p && fin(p.x) && fin(p.y);
  const wallOk = w => !!w && pointOk(w.start) && pointOk(w.end) && fin(w.thicknessMm) && w.thicknessMm > 0;
  const openingOk = o => !!o && fin(o.offsetMm) && fin(o.widthMm) && o.widthMm > 0;
  const roomOk = r => !!r && Array.isArray(r.polygon) && r.polygon.length >= 3 && r.polygon.every(pointOk);
  const objectOk = o => !!o && typeof o.type === 'string' && pointOk(o.position) && !!o.size && fin(o.size.widthMm) && fin(o.size.depthMm) &&
    o.size.widthMm > 0 && o.size.depthMm > 0 && fin(o.rotationDeg);
  function familyOf(room) {
    const declared = Core.roomFamily(room);
    if (declared !== 'unspecified') return declared;
    return Core.roomFamilyFromName(room.name) || 'unspecified';
  }

  function check(source, { profile = Rules.DEFAULT_PROFILE, levelId = null } = {}) {
    const th = key => Rules.threshold(profile, key).value;
    const findings = [], skipped = [];
    const push = (code, o) => findings.push(Rules.finding({ code, levelId, profile, ...o }));
    // Muros, huecos y estancias se sanean igual que en AL-02 (allí se declaran los omitidos); aquí solo los muebles.
    const walls0 = (source?.walls || []).filter(wallOk), wallIds = new Set(walls0.map(w => w.id));
    const project = { ...source, walls: walls0, openings: (source?.openings || []).filter(o => wallIds.has(o?.wallId) && openingOk(o)), rooms: (source?.rooms || []).filter(roomOk) };
    const objects = [];
    for (const o of source?.objects || []) if (objectOk(o)) objects.push(o); else skipped.push({ id: o?.id ?? null, reason: 'incomplete' });
    if (!objects.length) return { profile, findings, skipped };

    const frames = project.walls.filter(w => w.status !== 'demolished').map(Openings.frame).filter(Boolean);
    const passable = k => k === 'door' || k === 'sliding-door' || k === 'opening';
    // Cuerpo de cada muro recto, sin los huecos de paso (un hueco es suelo; una ventana deja muro debajo).
    const bodies = [];
    for (const f of frames) {
      const cuts = merged(project.openings.filter(o => o.wallId === f.w.id && passable(o.kind)).map(o => [Math.max(0, o.offsetMm), Math.min(f.L, o.offsetMm + o.widthMm)]));
      let s = 0;
      for (const [a, b] of [...cuts, [f.L, f.L]]) { if (a - s > ABUT_EPS_MM) bodies.push({ kind: 'wall', id: f.w.id, f, s0: s, s1: a, poly: rect(f, s, a, -f.t / 2, f.t / 2) }); s = Math.max(s, b); }
    }
    const rooms = project.rooms.map(r => ({ r, ring: Core.roomRing(project, r).points, family: familyOf(r) }));
    const pieces = objects.map(piece);
    for (const p of pieces) {
      const c = p.o.position;
      p.room = rooms.find(x => inside(c, x.ring)) || null;
      p.on = INSERT.has(p.o.type) ? pieces.find(q => q !== p && WORKTOP.has(q.o.type) && Review.penetration(p.poly, q.poly) > 1) || null : null;
    }
    const solid = pieces.filter(p => !NOT_SOLID.has(p.o.type)).map(p => ({ kind: 'piece', id: p.o.id, p, poly: p.poly }));
    let swings = null;
    const doorSwings = () => {
      if (swings) return swings;
      const ids = new Set(project.openings.filter(o => o.kind === 'door' && o.swing && frames.some(f => f.w.id === o.wallId)).map(o => o.id));
      swings = ids.size ? Core.geometry(project).doors.filter(d => ids.has(d.id)).map(d => ({ kind: 'swing', id: d.id, poly: sector(d) })) : [];
      return swings;
    };

    // Lado apoyado en un muro (ArchLang wallBackedEdges): un muro recto paralelo, con su eje a menos de la tolerancia de la
    // línea del lado y que cubre al menos la mitad del lado.
    const tol = th('fixtureWallTolMm');
    function backing(e) {
      const spans = [], ids = [];
      for (const f of frames) {
        if (Math.abs(cross(f.u, e.along)) > PARALLEL_SIN) continue;
        if (Math.abs(dot(sub(e.mid, f.S), f.n)) > tol) continue;
        const a = dot(sub(f.S, e.a), e.along), b = dot(sub(at(f, f.L, 0), e.a), e.along);
        const span = [Math.max(0, Math.min(a, b)), Math.min(e.len, Math.max(a, b))];
        if (span[1] > span[0]) { spans.push(span); ids.push(f.w.id); }
      }
      return total(spans) >= 0.5 * e.len - 1e-6 ? ids : null;
    }

    // --- Piezas de pared: flotando, de espaldas a la estancia ---
    for (const p of pieces) {
      const s = p.spec;
      if (p.on || !orientationMatters(s)) continue;
      const backed = {};
      for (const k of ['back', 'front', 'left', 'right']) backed[k] = backing(p.edges[k]);
      const walled = Object.keys(backed).filter(k => backed[k]);
      if (!walled.length) {
        if (s.wall) push('W_FIXTURE_FLOATING', { ids: [p.o.id], thresholdKey: 'fixtureWallTolMm',
          message: t(`Ningún lado se apoya en un muro: no hay muro a menos de ${tol} mm de ninguno de sus lados.`, `No side stands against a wall: there is no wall within ${tol} mm of any side.`, `没有任何一侧靠墙：各侧 ${tol} mm 内均无墙。`) });
        continue;
      }
      if (backed.back) continue;
      const targets = walled.filter(k => backCandidates(p.o, s.foot).includes(k));
      if (!targets.length && !backsOntoWall(s) && !walled.includes('front')) continue;   // de lado o de testa al muro: es una distribución
      // En RUBIK el tamaño es local y el giro mueve la huella: para apoyar la espalda en un costado sin mover la pieza hay que
      // girarla y además intercambiar ancho y fondo; de frente basta media vuelta.
      const only = targets.length === 1 ? targets[0] : null;
      const turn = only ? ((Math.round(p.o.rotationDeg + TURN[only]) % 360) + 360) % 360 : null;
      const swap = !!only && only !== 'front';
      const message = !targets.length
        ? t('Toca el muro con un costado y no con la espalda: hay que girarla un cuarto de vuelta y arrimar la espalda al muro.', 'It touches the wall with a side, not its back: turn it a quarter and bring its back to the wall.', '侧面而非背面靠墙：需旋转 90° 并使背面靠墙。')
        : only === 'front'
          ? t(`Da la espalda a la estancia: tiene el frente contra el muro. Girada a ${turn}° quedaría de espaldas al muro.`, `It has its back to the room: its front is against the wall. Rotated to ${turn}° its back would be on the wall.`, `背对房间：正面贴墙。旋转至 ${turn}° 即可背靠墙。`)
          : only
            ? t(`Se apoya en el muro con un costado: girada a ${turn}° e intercambiando ancho y fondo quedaría de espaldas al muro.`, `It stands against the wall with a side: rotated to ${turn}° with width and depth swapped its back would be on the wall.`, `侧面靠墙：旋转至 ${turn}° 并交换宽深即可背靠墙。`)
            : t('Da la espalda a la estancia: los muros en que se apoya quedan delante o en un costado.', 'It has its back to the room: the walls it stands against are in front or at a side.', '背对房间：所靠的墙在前方或侧面。');
      push('W_FIXTURE_BACK_TO_ROOM', { ids: [p.o.id, ...new Set(walled.flatMap(k => backed[k]))], thresholdKey: 'fixtureWallTolMm', params: { walled, suggestedRotationDeg: turn, swapSize: swap }, message });
    }

    // --- Pieza fuera de su estancia (ArchLang rectInRoomBox con la holgura de la franja del muro) ---
    const slack = th('roomContainmentSlackMm');
    for (const p of pieces) {
      if (!p.o.roomId) continue;
      const room = rooms.find(x => x.r.id === p.o.roomId);
      if (!room) { if (!(source?.rooms || []).some(r => r?.id === p.o.roomId)) skipped.push({ id: p.o.id, reason: 'unknown-room' }); continue; }
      const k = Math.min(slack, p.hw, p.hd), ax = p.hw - k, ay = p.hd - k;
      const out = [[-ax, -ay], [ax, -ay], [ax, ay], [-ax, ay]].filter(([x, y]) => !inside(p.L(x, y), room.ring)).length;
      if (out) push('W_FIXTURE_WRONG_ROOM', { ids: [p.o.id, room.r.id], measured: out, thresholdKey: 'roomContainmentSlackMm',
        message: t(`Su huella sale de la estancia a la que está asignado más allá de la franja de ${slack} mm del muro.`, `Its footprint leaves the room it is assigned to, past the ${slack} mm wall band.`, `其占地超出所属房间（墙边 ${slack} mm 范围之外）。`) });
    }

    // --- Forma: ancho y fondo cambiados; cama corta o estrecha ---
    for (const p of pieces) {
      const s = p.spec, w = p.o.size.widthMm, d = p.o.size.depthMm;
      if (s.fixed && !s.symmetric && s.foot) {
        const wide = s.foot[0] > s.foot[1];
        if (wide ? oblong(d, w) : oblong(w, d)) push('W_FOOTPRINT_TRANSPOSED', { ids: [p.o.id], params: { catalogMm: s.foot.slice() },
          message: t(`Mide ${r0(w)} × ${r0(d)} mm, con el lado largo donde el catálogo tiene el corto (${s.foot[0]} × ${s.foot[1]} mm): ancho y fondo están cambiados.`,
            `It is ${r0(w)} × ${r0(d)} mm, with its long side where the catalogue has the short one (${s.foot[0]} × ${s.foot[1]} mm): width and depth are swapped.`,
            `尺寸 ${r0(w)} × ${r0(d)} mm，长边与目录（${s.foot[0]} × ${s.foot[1]} mm）相反：宽深颠倒。`) });
      }
      if (p.o.type === 'bed') {
        const long = Math.max(w, d), short = Math.min(w, d), minL = th('bedMinLengthMm'), minW = th('bedMinWidthMm');
        if (long < minL || short < minW) {
          const shortLen = long < minL;
          push('W_BED_UNDERSIZED', { ids: [p.o.id], measured: r0(shortLen ? long : short), thresholdKey: shortLen ? 'bedMinLengthMm' : 'bedMinWidthMm',
            message: shortLen
              ? t(`La cama mide ${r0(long)} mm de largo; la individual más pequeña mide ${minL} mm.`, `The bed is ${r0(long)} mm long; the smallest single is ${minL} mm.`, `床长 ${r0(long)} mm，最小单人床 ${minL} mm。`)
              : t(`La cama mide ${r0(short)} mm de ancho; la individual más pequeña mide ${minW} mm.`, `The bed is ${r0(short)} mm wide; the smallest single is ${minW} mm.`, `床宽 ${r0(short)} mm，最小单人床 ${minW} mm。`) });
        }
      }
    }

    // --- Fondo libre delante de cada pieza de servicio (un mueble dentro de la zona) ---
    for (const p of pieces) {
      const clear = p.spec.clear;
      if (!clear || p.on) continue;
      const blockers = pieces.filter(q => q !== p && !q.spec.wall && !q.spec.underlay && !NOT_SOLID.has(q.o.type) && q.on !== p).map(q => ({ id: q.o.id, poly: q.poly }));
      const hit = nearest(sideStrip(p.edges.front, clear), blockers);
      if (!hit) continue;
      const gap = r0(hit.d);
      push('W_FURN_CLEARANCE', { ids: [p.o.id, hit.ob.id], measured: gap, params: { requiredMm: clear, shortMm: clear - gap },
        reference: { key: 'fixtureClearanceMm', value: clear, unit: 'mm', source: 'Fondo libre que el catálogo de ArchLang da a cada tipo de pieza (src/fixtures-catalog.ts); sin norma citada' },
        message: t(`Necesita ${clear} mm libres delante y otro mueble los deja en ${gap} mm (faltan ${clear - gap} mm).`, `It needs ${clear} mm clear in front and another piece leaves ${gap} mm (${clear - gap} mm short).`, `前方需 ${clear} mm 净空，另一家具仅留 ${gap} mm（差 ${clear - gap} mm）。`) });
    }

    // --- Inodoro: holgura a cada lado del eje y pared lateral en un aseo accesible ---
    const KIND = { wall: t('un muro', 'a wall', '墙'), piece: t('un mueble', 'a piece', '家具'), swing: t('el barrido de una puerta', 'a door swing', '门扇开启范围') };
    for (const p of pieces.filter(x => x.o.type === 'toilet')) {
      const inset = Math.min(WALL_SLACK_MM, p.hd), lo = -p.hd + inset, hi = p.hd;   // el fondo de la taza, sin el tramo pegado al dorso
      const sides = ['left', 'right'].map(k => ({ k, S: sideStrip(p.edges[k], 0, lo, hi) }));
      const need = th('wcSideClearanceMm'), depth = need - p.hw;
      if (depth > 0) {
        const world = [...bodies, ...solid.filter(ob => ob.p !== p), ...doorSwings()];
        let worst = null;
        for (const side of sides) { const m = nearest(side.S, world, depth); if (m && (!worst || m.d < worst.d)) worst = m; }
        if (worst) {
          const axis = r0(p.hw + worst.d), what = KIND[worst.ob.kind];
          push('W_WC_SIDE_CLEARANCE', { ids: [p.o.id, worst.ob.id], measured: axis, thresholdKey: 'wcSideClearanceMm', params: { obstacle: worst.ob.kind },
            message: t(`Del eje del inodoro a ${what.es} hay ${axis} mm; hacen falta ${need} mm.`, `There are ${axis} mm from the WC centreline to ${what.en}; it needs ${need} mm.`, `马桶中线到${what.zh}仅 ${axis} mm，需 ${need} mm。`) });
        }
      } else skipped.push({ id: p.o.id, reason: 'wide-wc-pan' });
      if (p.room && labelSaysAccessible(p.room.r.name)) {
        const max = th('wcAccessibleSideWallMaxMm');
        let far = null;
        for (const side of sides) { const m = nearest(side.S, bodies, SIDE_WALL_REACH_MM); if (m && (!far || m.d < far.d)) far = m; }
        if (far && p.hw + far.d <= max + 1e-6) continue;
        const axis = far ? Math.ceil(p.hw + far.d - 1e-6) : null;
        push('W_ACCESSIBLE_WC_SIDE_WALL', { ids: [p.o.id, p.room.r.id], measured: axis, thresholdKey: 'wcAccessibleSideWallMaxMm',
          message: far
            ? t(`El eje del inodoro queda a ${axis} mm del muro lateral más cercano; en un aseo accesible ha de estar a ${max} mm o menos (sobran ${axis - max} mm).`, `The WC centreline is ${axis} mm from the nearer side wall; an accessible WC needs one within ${max} mm (${axis - max} mm too far).`, `马桶中线距最近侧墙 ${axis} mm，无障碍卫生间需在 ${max} mm 以内（超出 ${axis - max} mm）。`)
            : t(`No hay muro lateral en ${SIDE_WALL_REACH_MM} mm desde el eje del inodoro; en un aseo accesible ha de haber uno a ${max} mm o menos.`, `There is no side wall within ${SIDE_WALL_REACH_MM} mm of the WC centreline; an accessible WC needs one within ${max} mm.`, `马桶中线 ${SIDE_WALL_REACH_MM} mm 内无侧墙，无障碍卫生间需在 ${max} mm 以内有墙。`) });
      }
    }

    // --- Ventanas: muebles altos delante, muebles bajos ante un ventanal, placa bajo una ventana ---
    const coverArea = (P, Q) => { const I = Review.intersection(P, Q); return I.length >= 3 ? Math.abs(area(I)) : 0; };
    const nearHost = (f, P) => {
      const d = P.map(q => dot(sub(q, f.S), f.n));
      return Math.min(...d) <= 0 && Math.max(...d) >= 0 ? 0 : Math.min(...d.map(Math.abs));
    };
    const windows = project.openings.filter(o => o.kind === 'window' && fin(o.sillHeightMm) && o.sillHeightMm < DOOR_HEAD_MM)
      .map(o => ({ o, f: frames.find(f => f.w.id === o.wallId) })).filter(x => x.f)
      .map(x => ({ ...x, band: rect(x.f, x.o.offsetMm, x.o.offsetMm + x.o.widthMm, -tol, tol) }));
    for (const win of windows) {
      const floor = win.o.sillHeightMm <= 0, against = P => nearHost(win.f, P) <= win.f.t / 2 + WALL_SLACK_MM;
      for (const p of pieces) {
        if (coverArea(p.poly, win.band) <= AREA_EPS) continue;
        if (p.o.type === 'stove') {
          if (against((p.on || p).poly)) push('W_HOB_UNDER_WINDOW', { ids: [p.o.id, win.o.id],
            message: t('La placa de cocina está delante de una ventana: el viento apaga la llama y la cortina o la hoja abierta quedan sobre el fuego.', 'The hob is in front of a window: a draught blows the flame and a curtain or open sash hangs over the heat.', '灶台位于窗前：风会吹灭火焰，窗帘或开启的窗扇会位于火上。') });
          continue;
        }
        const low = !p.spec.tall && !NOT_SOLID.has(p.o.type) && !p.on;
        if (p.spec.tall || (floor && low && against(p.poly))) push('W_FURNITURE_OVER_WINDOW', { ids: [p.o.id, win.o.id], params: { tall: !!p.spec.tall, floorLength: floor },
          message: p.spec.tall
            ? t('Un mueble alto tapa la ventana.', 'A tall unit covers the window.', '高柜遮挡窗户。')
            : t('Un mueble pegado al muro tapa un ventanal que llega al suelo.', 'A piece against the wall covers a floor-length window.', '靠墙家具遮挡落地窗。') });
      }
    }

    // --- Placa: muebles altos al lado y encimera a cada lado (NKBA, pauta 17) ---
    const tall = pieces.filter(p => p.spec.tall).map(p => ({ kind: 'piece', id: p.o.id, poly: p.poly }));
    const lesser = th('hobLandingMm'), greater = th('hobLandingLongMm');
    for (const p of pieces.filter(x => x.o.type === 'stove')) {
      const sides = ['left', 'right'].map(k => sideStrip(p.edges[k], lesser));
      const gap = sides.map(S => nearest(S, [...tall, ...bodies])).filter(m => m && m.ob.kind === 'piece').sort((a, b) => a.d - b.d)[0];
      if (gap) {
        push('W_HOB_FRIDGE_GAP', { ids: [p.o.id, gap.ob.id], measured: r0(gap.d), thresholdKey: 'hobLandingMm',
          message: t(`Hay un mueble alto a ${r0(gap.d)} mm de la placa; hacen falta ${lesser} mm de encimera entre ambos.`, `A tall unit stands ${r0(gap.d)} mm from the hob; it needs ${lesser} mm of worktop between them.`, `高柜距灶台 ${r0(gap.d)} mm，两者之间需 ${lesser} mm 台面。`) });
        continue;
      }
      const caps = [...pieces.filter(q => q !== p && (INSERT.has(q.o.type) || q.spec.tall)).map(q => ({ poly: q.poly })), ...bodies];
      const land = sides.map(S => {
        const spans = pieces.filter(q => q !== p && WORKTOP.has(q.o.type)).map(q => inBand(S, q.poly, Infinity)).filter(Q => Q.length >= 3 && Math.abs(area(Q)) > AREA_EPS)
          .map(Q => { const ts = Q.map(q => tOf(S, q)); return [Math.min(...ts), Math.max(...ts)]; }).sort((a, b) => a[0] - b[0]);
        let run = 0;
        for (const [a, b] of spans) { if (a > run + ABUT_EPS_MM) break; run = Math.max(run, b); }
        const cap = nearest(S, caps, Infinity), wall = nearest(S, bodies, Math.max(lesser, greater));
        return { landing: Math.max(0, Math.min(run, cap ? cap.d : Infinity)), wall: wall ? wall.d : null };
      });
      const room = (s, need) => s.wall === null || s.wall >= need;
      const [a, b] = land;
      if (!((room(a, lesser) && room(b, greater)) || (room(b, lesser) && room(a, greater)))) continue;   // final de un tramo: los muros no dejan sitio
      const [lo, hi] = a.landing <= b.landing ? [a, b] : [b, a];
      if (lo.landing >= lesser && hi.landing >= greater) continue;
      const x = r0(lo.landing), y = r0(hi.landing);
      push('W_HOB_NO_LANDING', { ids: [p.o.id, ...(p.on ? [p.on.o.id] : [])], measured: x, thresholdKey: lo.landing < lesser ? 'hobLandingMm' : 'hobLandingLongMm', params: { landingsMm: [x, y] },
        message: t(`Tiene ${x} mm de encimera a un lado y ${y} mm al otro; una placa necesita ${lesser} mm a un lado y ${greater} mm al otro para dejar una olla.`,
          `It has ${x} mm of worktop on one side and ${y} mm on the other; a hob needs ${lesser} mm on one side and ${greater} mm on the other to land a pan.`,
          `一侧台面 ${x} mm，另一侧 ${y} mm；灶台需一侧 ${lesser} mm、另一侧 ${greater} mm。`) });
    }

    // --- Asientos: silla de espaldas a su mesa, sofá de cara al muro, mesa sin asiento ---
    const reach = th('seatTableReachMm');
    const tables = pieces.filter(p => SEAT_TABLES.has(p.o.type));
    for (const p of pieces.filter(x => SEATS.has(x.o.type))) {
      const near = tables.filter(q => q.room === p.room).map(q => ({ q, d: Review.separation(p.poly, q.poly).d })).filter(x => x.d <= reach).sort((a, b) => a.d - b.d);
      if (!near.length) continue;
      const m = p.edges.front.mid, tip = add(m, mul(p.ey, reach));
      if (near.some(x => Openings.clipSegment(m, tip, x.q.poly))) continue;
      push('W_SEAT_FACING_AWAY', { ids: [p.o.id, near[0].q.o.id], measured: r0(near[0].d), thresholdKey: 'seatTableReachMm',
        message: t(`Está a ${r0(near[0].d)} mm de una mesa y le da la espalda.`, `It stands ${r0(near[0].d)} mm from a table with its back to it.`, `距桌子 ${r0(near[0].d)} mm，却背对桌子。`) });
    }
    for (const p of pieces.filter(x => LOUNGE.has(x.o.type))) {
      const fronts = [p.edges.front];
      if (p.o.type === 'cornersofa') {
        const k = Math.min(950, 0.56 * 2 * p.hd, 0.4 * 2 * p.hw), { hw, hd } = p;
        const e = (a, b, out, along) => ({ a, b, mid: mul(add(a, b), 0.5), out, along, len: Math.hypot(b.x - a.x, b.y - a.y) });
        fronts.splice(0, 1, e(p.L(-hw + k, -hd + k), p.L(hw, -hd + k), p.ey, p.ex), e(p.L(-hw + k, -hd + k), p.L(-hw + k, hd), p.ex, p.ey));
      }
      let hit = null;
      for (const e of fronts) for (const f of frames) {
        if (hit || Math.abs(cross(f.u, e.along)) > PARALLEL_SIN) continue;
        const q = dot(sub(f.S, e.mid), e.out);
        if (!(q > -f.t / 2 && q <= f.t / 2 + 1e-6)) continue;
        const spans = bodies.filter(b => b.f === f).map(b => { const s0 = dot(sub(at(f, b.s0, 0), e.a), e.along), s1 = dot(sub(at(f, b.s1, 0), e.a), e.along); return [Math.max(0, Math.min(s0, s1)), Math.min(e.len, Math.max(s0, s1))]; });
        if (total(spans) >= 0.5 * e.len - 1e-6) hit = f.w.id;
      }
      if (hit) push('W_SEAT_FACING_WALL', { ids: [p.o.id, hit],
        message: t('Tiene el frente contra un muro: no queda sitio para sentarse.', 'Its front is against a wall: there is no room to sit.', '正面贴墙：无法就座。') });
    }
    for (const p of pieces.filter(x => DINING_TABLES.has(x.o.type))) {
      if (!p.room) continue;
      if (p.room.family === 'unspecified') { skipped.push({ id: p.o.id, reason: 'no-uses' }); continue; }
      if (!DAY.has(p.room.family)) continue;
      if (pieces.some(q => TABLE_SEATS.has(q.o.type) && q.room === p.room)) continue;
      push('W_TABLE_NO_SEAT', { ids: [p.o.id, p.room.r.id],
        message: t('La mesa está en una estancia de día sin ninguna silla ni taburete.', 'The table stands in a day room with no chair or stool.', '餐桌所在的日间房间没有椅子或凳子。') });
    }
    return { profile, findings, skipped };
  }

  // Las 22 comprobaciones de la familia «Mobiliario y holguras» del anexo (AL-03), con lo que hace RUBIK con cada una.
  const C = (code, status, note) => Object.freeze({ code, status, note });
  const COVERAGE = Object.freeze([
    ...['W_ACCESSIBLE_WC_SIDE_WALL', 'W_BED_UNDERSIZED', 'W_FIXTURE_BACK_TO_ROOM', 'W_FIXTURE_FLOATING', 'W_FIXTURE_WRONG_ROOM', 'W_FOOTPRINT_TRANSPOSED',
      'W_FURNITURE_OVER_WINDOW', 'W_FURN_CLEARANCE', 'W_HOB_FRIDGE_GAP', 'W_HOB_NO_LANDING', 'W_HOB_UNDER_WINDOW', 'W_SEAT_FACING_AWAY', 'W_SEAT_FACING_WALL',
      'W_TABLE_NO_SEAT', 'W_WC_SIDE_CLEARANCE'].map(code => C(code, 'measured', t('Se mide en «Comprobar el plano».', 'Measured in «Check the plan».', '在平面图检查中测量。'))),
    C('W_FURNITURE_OVERLAP', 'covered-by-rubik', t('Ya lo avisa la revisión de distribución de RUBIK (layout-review, solape).', 'Already reported by RUBIK layout review (overlap).', '已由 RUBIK 布局检查报告。')),
    C('W_FURNITURE_WALL_COLLISION', 'covered-by-rubik', t('Ya lo avisa RUBIK al trazar (mueble que pisa un muro).', 'Already reported by RUBIK tracing (piece over a wall).', '已由 RUBIK 描图检查报告。')),
    C('W_FURNITURE_ON_STAIR', 'covered-by-rubik', t('Ya lo avisa la revisión de edificio de RUBIK (BW5, escalera).', 'Already reported by RUBIK building review (stair).', '已由 RUBIK 建筑检查报告。')),
    C('W_FURNITURE_ON_VOID', 'covered-by-rubik', t('Ya lo avisa la revisión de edificio de RUBIK (BW5, hueco); el contrato solo tiene huecos de escalera.', 'Already reported by RUBIK building review (void); the contract only has stair voids.', '已由 RUBIK 建筑检查报告。')),
    C('W_FURN_CLEAR_FRONT', 'no-data', t('El contrato no declara la zona libre de cada pieza y no admite campos nuevos.', 'The contract declares no clear zone per piece and admits no new fields.', '合同未声明每件家具的净空区。')),
    C('W_FURN_CLEAR_SIDES', 'no-data', t('El contrato no declara la zona libre de cada pieza y no admite campos nuevos.', 'The contract declares no clear zone per piece and admits no new fields.', '合同未声明每件家具的净空区。')),
    C('W_SEAT_DRAWN_TWICE', 'no-data', t('Ningún símbolo de RUBIK dibuja sus propias sillas: no puede haber un asiento dibujado dos veces.', 'No RUBIK symbol draws its own seats: no seat can be drawn twice.', 'RUBIK 符号不自带座椅。'))
  ]);

  const api = { check, COVERAGE, SPEC, labelSaysAccessible, backCandidates };
  if (node) module.exports = api;
  else root.FloorPlanRulesFurniture = api;
})(globalThis);
