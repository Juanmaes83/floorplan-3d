/* SCULPT AL-04 · Estancias y cerramiento. Reglas adaptadas de ArchLang
   (src/lint/rules/per-room.ts: W_ROOM_TOO_SMALL, W_BEDROOM_NO_WINDOW, W_ROOM_NOT_ENCLOSED, W_ROOM_NO_FIXTURE,
   W_GARAGE_TOO_NARROW, W_ROOM_TOO_NARROW; src/lint/rules/enclosure.ts: W_BOUNDARY_NO_WALL, W_FLOOR_UNASSIGNED,
   W_ROOM_OUTSIDE_SHELL, W_WALL_OUTSIDE_SHELL, W_WALL_END_SHORT, W_EXTERIOR_RING_OPEN; src/lint/rules/outdoor.ts:
   W_OUTDOOR_OVERLAPS_ROOM, W_BALCONY_NO_DOOR; src/lint/rules/room-contents.ts: W_HABITABLE_NO_WINDOW,
   W_ROOM_MISSING_DEFINING, W_LABEL_PIECE_MISSING; src/ir/checks.ts: W_ROOM_OVERLAP), con las piezas que definen cada uso
   de src/lint/defining.ts y los umbrales de src/lint/ruleset.ts,
   ChanMeng666/archlang@9cf98d7a9e67a88f0b4782599f721c44981533e3 (MIT, © 2026 Chan Meng). Copia fiel: labs/sculpt/archlang-9cf98d7/.
   Normalizado a FloorPlanProjectV1:
   - El suelo cerrado por muros (la «cara» del donante: un agujero de la unión de los cuerpos de muro, con puertas y ventanas
     sin recortar) se obtiene en una rejilla de 25 mm: lo que no alcanza el exterior sin cruzar un muro. Así los encuentros
     en T de un plano calcado, que no comparten vértice, cierran igual que en el dibujo.
   - El cuerpo de un muro de RUBIK acaba en su punto final (sin el remate de medio espesor del donante): un extremo está
     unido si su último tramo, a lo ancho del muro, toca el cuerpo de otro muro.
   - RUBIK no tiene superficies exteriores: terraza y balcón son estancias. Una puerta corredera que da al exterior, a una
     terraza, a un balcón o a una estancia anexa cuenta como luz natural (puerta balconera); el donante solo cuenta ventanas.
   - Una estancia anexa (countsTowardArea === false, como un mirador) presta sus ventanas a la estancia con la que linda.
   Las otras dos comprobaciones de la familia se declaran en COVERAGE. Puro: no escribe en el proyecto. Muros curvos:
   las reglas de cerramiento no se miden en esa planta. */
(function (root) {
  'use strict';
  const node = typeof module === 'object';
  const Core = node ? require('./project-core.js') : root.FloorPlanCore;
  const Rules = node ? require('./plan-rules-core.js') : root.FloorPlanRulesCore;
  const Openings = node ? require('./plan-rules-openings.js') : root.FloorPlanRulesOpenings;

  const t = (es, en, zh) => ({ es, en, zh });
  const r0 = v => Math.round(v);
  const m2 = mm2 => Math.round(mm2 / 1e4) / 100;
  const fmt = v => String(v).replace('.', ',');
  const CELL = 25;                       // rejilla de las caras cerradas, mm
  const PROBE = 50;                      // paso de muestreo de bordes y ejes, mm (ArchLang RUN_PROBE_MM)
  const MIN_INSIDE_SHARE = 0.5;          // ArchLang MIN_INSIDE_SHARE (enclosure.ts)
  const SCAN_CAP_MM = 500;               // ArchLang: el hueco de W_WALL_END_SHORT nunca pasa de 500 mm
  const DOOR_HEAD_MM = 2100;             // un muro exterior más bajo no cierra el anillo (enclosure.ts)
  const PARALLEL_SIN = Math.sin(5 * Math.PI / 180);
  const OUTDOOR = new Set(['terrace', 'balcony']);
  const WET = new Set(['bathroom', 'toilet']);
  const OPEN_PLAN = new Set(['kitchen', 'dining', 'living']);       // ArchLang OPEN_PLAN (enclosure.ts)
  const HABITABLE = ['living', 'dining', 'kitchen'];
  const PASSABLE = new Set(['door', 'sliding-door', 'opening']);
  // Piezas de zona (ArchLang WET_FIX / KITCHEN_FIX) con los tipos de RUBIK.
  const WET_FIX = new Set(['toilet', 'vanity', 'bathtub', 'shower']);
  const KITCHEN_FIX = new Set(['ksink', 'stove', 'counter', 'fridge', 'dishwasher', 'island', 'ovencol']);
  const BOUNDARY_FIXTURES = new Set(['counter', 'island']);         // ArchLang BOUNDARY_FIXTURES (barra incluida en counter)
  // Piezas que definen cada uso (ArchLang src/lint/defining.ts): cada grupo es «una de estas».
  const DEFINING = Object.freeze({
    bedroom: [['bed', 'crib']],
    dining: [['table', 'roundtable']],
    kitchen: [['ksink'], ['stove'], ['counter', 'island']],
    bathroom: [['bathtub', 'shower']],
    toilet: [['toilet']]
  });
  const PIECE_NAME = {
    bed: t('cama', 'bed', '床'), crib: t('cuna', 'crib', '婴儿床'), table: t('mesa', 'table', '桌子'), roundtable: t('mesa', 'table', '桌子'),
    ksink: t('fregadero', 'kitchen sink', '水槽'), stove: t('placa', 'hob', '灶台'), counter: t('encimera', 'worktop', '台面'), island: t('isla', 'island', '岛台'),
    bathtub: t('bañera', 'bathtub', '浴缸'), shower: t('ducha', 'shower', '淋浴'), toilet: t('inodoro', 'WC', '马桶'), vanity: t('lavabo', 'basin', '洗手盆'),
    desk: t('escritorio', 'desk', '书桌'), wardrobe: t('armario', 'wardrobe', '衣柜'), sofa: t('sofá', 'sofa', '沙发'), washer: t('lavadora', 'washing machine', '洗衣机'),
    dryer: t('secadora', 'dryer', '烘干机'), fridge: t('frigorífico', 'fridge', '冰箱'), dishwasher: t('lavavajillas', 'dishwasher', '洗碗机'), ovencol: t('horno', 'oven', '烤箱')
  };
  const groupName = (g, lang) => g.map(type => PIECE_NAME[type]?.[lang] || type).filter((v, i, a) => a.indexOf(v) === i).join(lang === 'zh' ? '或' : lang === 'en' ? ' or ' : ' o ');

  // Piezas que el nombre de una estancia dice que tiene (ArchLang labelPieces), en español o inglés, solo tras «con» o
  // «with» o entre paréntesis, y sin negación delante. Un sustantivo que nombra el uso («dormitorio») no es una pieza.
  const LABEL_WORDS = [
    [/\b(?:camas?|beds?)\b/i, ['bed', 'crib']], [/\b(?:cunas?|cribs?|cots?)\b/i, ['crib']],
    [/\b(?:bañeras?|bañera|bath\s*tubs?|bathtubs?)\b/i, ['bathtub']], [/\b(?:duchas?|showers?)\b/i, ['shower']],
    [/\b(?:inodoros?|v[áa]ter|wc|toilets?)\b/i, ['toilet']], [/\b(?:lavabos?|basins?)\b/i, ['vanity']],
    [/\b(?:islas?|islands?)\b/i, ['island']], [/\b(?:escritorios?|desks?)\b/i, ['desk']],
    [/\b(?:armarios?|wardrobes?)\b/i, ['wardrobe']], [/\b(?:sof[áa]s?|sofas?)\b/i, ['sofa', 'cornersofa']],
    [/\b(?:lavadoras?|washing\s+machines?|washers?)\b/i, ['washer']], [/\b(?:secadoras?|dryers?)\b/i, ['dryer']],
    [/\b(?:frigor[íi]ficos?|neveras?|fridges?)\b/i, ['fridge']], [/\b(?:lavavajillas|dishwashers?)\b/i, ['dishwasher']],
    [/\b(?:hornos?|ovens?)\b/i, ['ovencol']]
  ];
  const NEGATION = /\b(?:sin|no|without|ex|futur[oa]s?|future|libres?|free|quitad[oa]s?|removed)\s*$/i;
  function labelPieces(name) {
    if (typeof name !== 'string' || !/[a-záéíóúñ]/i.test(name)) return [];
    const clauses = [];
    for (const m of name.matchAll(/\(([^)]*)\)/g)) clauses.push(m[1]);
    const w = name.replace(/\([^)]*\)/g, ' ').match(/\b(?:con|with)\b(.*)$/i);
    if (w) clauses.push(w[1]);
    const out = [];
    for (const clause of clauses) {
      for (const part of clause.split(/,|\by\b|\band\b|\+|&/i)) {
        for (const [re, types] of LABEL_WORDS) {
          const m = part.match(re);
          if (!m) continue;
          const before = part.slice(0, m.index);
          if (NEGATION.test(before.trim()) || /\b(?:sin|no|without)\b/i.test(before)) continue;
          out.push({ word: m[0], types });
        }
      }
    }
    return out;
  }

  // ---------- geometría pura en mm ----------
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), dot = (a, b) => a.x * b.x + a.y * b.y;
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
  function segDist(p, a, b) {
    const d = sub(b, a), L2 = dot(d, d), k = L2 ? Math.max(0, Math.min(1, dot(sub(p, a), d) / L2)) : 0;
    return Math.hypot(p.x - a.x - d.x * k, p.y - a.y - d.y * k);
  }
  const ringDist = (p, ring) => Math.min(...ring.map((a, i) => segDist(p, a, ring[(i + 1) % ring.length])));
  function bbox(P) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return { x0, y0, x1, y1 };
  }
  // Punto dentro o en el borde de un polígono convexo (con holgura eps).
  const insideOrOn = (p, P, eps = 0.5) => inside(p, P) || ringDist(p, P) <= eps;
  function segsCross(a, b, c, d) {
    const o = (p, q, r) => cross(sub(q, p), sub(r, p));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }
  // Distancia entre dos polígonos convexos (0 si se tocan o se cortan).
  function polyDist(P, Q) {
    if (P.some(p => inside(p, Q)) || Q.some(q => inside(q, P))) return 0;
    let d = Infinity;
    for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) {
      const a = P[i], b = P[(i + 1) % P.length], c = Q[j], e = Q[(j + 1) % Q.length];
      if (segsCross(a, b, c, e)) return 0;
      d = Math.min(d, segDist(a, c, e), segDist(b, c, e), segDist(c, a, b), segDist(e, a, b));
    }
    return d;
  }
  // Recorte de un polígono por el semiplano f(p) >= 0 (Sutherland-Hodgman).
  function clipHalf(P, f) {
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const k = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); }
    }
    return out;
  }
  // Triangulación por orejas de un anillo simple.
  function triangles(ring) {
    let P = ring.slice();
    if (area(P) < 0) P.reverse();
    const out = [];
    let guard = 0;
    while (P.length > 3 && guard++ < 10000) {
      let cut = false;
      for (let i = 0; i < P.length; i++) {
        const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length];
        if (cross(sub(b, a), sub(c, b)) <= 1e-9) continue;
        if (P.some(p => p !== a && p !== b && p !== c && inside(p, [a, b, c]))) continue;
        out.push([a, b, c]); P.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (P.length === 3) out.push(P);
    return out;
  }
  // Intersección exacta de dos anillos simples: suma de los recortes triángulo a triángulo; área y caja.
  function overlap(A, B) {
    const TA = triangles(A), TB = triangles(B);
    let a = 0; const pts = [];
    for (const ta of TA) for (const tb of TB) {
      let Q = ta;
      for (let i = 0; i < 3 && Q.length; i++) {
        const p = tb[i], q = tb[(i + 1) % 3];
        Q = clipHalf(Q, x => cross(sub(q, p), sub(x, p)));
      }
      if (Q.length >= 3) { const s = Math.abs(area(Q)); if (s > 1e-6) { a += s; pts.push(...Q); } }
    }
    return { area: a, box: pts.length ? bbox(pts) : null };
  }
  // Anchura mínima del anillo: el menor alcance perpendicular a una de sus aristas (calibres giratorios); en un
  // rectángulo, su lado corto.
  function shortSide(ring) {
    let best = Infinity;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b.x - a.x, b.y - a.y);
      if (!L) continue;
      const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L }, n = { x: -u.y, y: u.x };
      const ns = ring.map(p => dot(p, n));
      best = Math.min(best, Math.max(...ns) - Math.min(...ns));
    }
    return best;
  }
  function isRectangle(ring) {
    if (ring.length !== 4) return false;
    for (let i = 0; i < 4; i++) {
      const a = ring[i], b = ring[(i + 1) % 4], c = ring[(i + 2) % 4];
      const u = sub(b, a), v = sub(c, b), lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y);
      if (!lu || !lv || Math.abs(dot(u, v)) / (lu * lv) > Math.sin(Math.PI / 180)) return false;
    }
    return true;
  }
  // Muestras cada `step` a lo largo de un anillo, con la arista de cada una.
  function perimeterSamples(ring, step = PROBE) {
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / step));
      for (let k = 0; k < n; k++) out.push({ p: { x: a.x + (b.x - a.x) * (k + 0.5) / n, y: a.y + (b.y - a.y) * (k + 0.5) / n }, len: L / n, edge: i });
    }
    return out;
  }
  // Tramo continuo más largo de muestras que cumplen `bad`, recorriendo el anillo cerrado.
  function longestRun(samples, bad) {
    const flags = samples.map(bad);
    if (flags.every(Boolean)) return samples.reduce((s, x) => s + x.len, 0);
    const start = flags.indexOf(false);
    let best = 0, run = 0;
    for (let k = 1; k <= samples.length; k++) {
      const i = (start + k) % samples.length;
      if (flags[i]) { run += samples[i].len; best = Math.max(best, run); } else run = 0;
    }
    return best;
  }

  // ---------- muros ----------
  const fin = v => Number.isFinite(v);
  const pointOk = p => !!p && fin(p.x) && fin(p.y);
  const wallOk = w => !!w && pointOk(w.start) && pointOk(w.end) && fin(w.thicknessMm) && w.thicknessMm > 0;
  const openingOk = o => !!o && fin(o.offsetMm) && fin(o.widthMm) && o.widthMm > 0;
  const roomOk = r => !!r && Array.isArray(r.polygon) && r.polygon.length >= 3 && r.polygon.every(pointOk);
  const objectOk = o => !!o && typeof o.type === 'string' && pointOk(o.position) && !!o.size && fin(o.size.widthMm) && fin(o.size.depthMm);
  const at = (f, s, d) => ({ x: f.S.x + f.u.x * s + f.n.x * d, y: f.S.y + f.u.y * s + f.n.y * d });
  const rect = (f, s0, s1, d0, d1) => [at(f, s0, d0), at(f, s1, d0), at(f, s1, d1), at(f, s0, d1)];
  function familyOf(room) {
    const declared = Core.roomFamily(room);
    if (declared !== 'unspecified') return declared;
    return Core.roomFamilyFromName(room.name) || 'unspecified';
  }

  // Rejilla de suelo cerrado: 1 muro, 2 exterior (alcanzable desde el borde sin cruzar un muro), 0 suelo cerrado.
  function grid(bodies, extra = []) {
    const all = bodies.map(b => b.poly).concat(extra);
    if (!all.length) return null;
    const B = bbox(all.flat()), x0 = B.x0 - 2 * CELL, y0 = B.y0 - 2 * CELL;
    const W = Math.ceil((B.x1 - x0) / CELL) + 3, H = Math.ceil((B.y1 - y0) / CELL) + 3;
    if (W * H > 4e6) return null;
    const cell = new Uint8Array(W * H), id = new Int32Array(W * H).fill(-1);
    const centre = (i, j) => ({ x: x0 + (i + 0.5) * CELL, y: y0 + (j + 0.5) * CELL });
    for (const b of bodies) {
      const bb = bbox(b.poly);
      for (let j = Math.max(0, Math.floor((bb.y0 - y0) / CELL)); j <= Math.min(H - 1, Math.floor((bb.y1 - y0) / CELL)); j++)
        for (let i = Math.max(0, Math.floor((bb.x0 - x0) / CELL)); i <= Math.min(W - 1, Math.floor((bb.x1 - x0) / CELL)); i++)
          if (!cell[j * W + i] && insideOrOn(centre(i, j), b.poly)) cell[j * W + i] = 1;
    }
    const q = [0]; cell[0] = 2;
    while (q.length) {
      const k = q.pop(), i = k % W, j = (k - i) / W;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= W || b >= H) continue;
        const kk = b * W + a;
        if (!cell[kk]) { cell[kk] = 2; q.push(kk); }
      }
    }
    // Caras: componentes conexas del suelo cerrado.
    const faces = [];
    for (let k = 0; k < W * H; k++) {
      if (cell[k] || id[k] >= 0) continue;
      const f = faces.length, list = [k], stack = [k]; id[k] = f;
      while (stack.length) {
        const c = stack.pop(), i = c % W, j = (c - i) / W;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const kk = (j + dj) * W + i + di;
          if (!cell[kk] && id[kk] < 0) { id[kk] = f; list.push(kk); stack.push(kk); }
        }
      }
      faces.push(list);
    }
    const index = p => { const i = Math.floor((p.x - x0) / CELL), j = Math.floor((p.y - y0) / CELL); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
    return { W, H, x0, y0, cell, id, faces, centre: k => centre(k % W, Math.floor(k / W)), index };
  }

  function check(source, { profile = Rules.DEFAULT_PROFILE, levelId = null, stairZones = [] } = {}) {
    const th = key => Rules.threshold(profile, key).value;
    const findings = [], skipped = [];
    const push = (code, o) => findings.push(Rules.finding({ code, levelId, profile, ...o }));
    const walls = (source?.walls || []).filter(w => wallOk(w) && w.status !== 'demolished');
    const wallIds = new Set(walls.map(w => w.id));
    const openings = (source?.openings || []).filter(o => wallIds.has(o?.wallId) && openingOk(o));
    const project = { ...source, walls, openings, rooms: (source?.rooms || []).filter(roomOk) };
    for (const r of source?.rooms || []) if (!roomOk(r)) skipped.push({ id: r?.id ?? null, reason: 'incomplete' });
    const objects = (source?.objects || []).filter(objectOk);
    const curved = walls.filter(w => w.curve);
    for (const w of curved) skipped.push({ id: w.id, reason: 'curved-wall' });
    const frames = walls.map(Openings.frame).filter(Boolean);
    const frameOf = new Map(frames.map(f => [f.w.id, f]));
    const bodies = frames.map(f => ({ f, id: f.w.id, poly: rect(f, 0, f.L, -f.t / 2, f.t / 2) }));
    const maxT = frames.reduce((m, f) => Math.max(m, f.t), 0);
    const tol = th('roomEdgeTolMm');

    const rooms = project.rooms.map(r => {
      const ring = Core.roomRing(project, r).points.map(p => ({ x: p.x, y: p.y }));
      return { r, ring, family: familyOf(r), annex: r.countsTowardArea === false, area: Math.abs(area(ring)), box: bbox(ring) };
    });
    const indoor = x => !OUTDOOR.has(x.family);
    const main = x => indoor(x) && !x.annex;
    const contents = x => objects.filter(o => inside(o.position, x.ring));
    const furnished = objects.length > 0;
    const opCentre = o => { const f = frameOf.get(o.wallId); return f ? at(f, o.offsetMm + o.widthMm / 2, 0) : null; };
    const touches = (a, b, gap) => a.ring.some(p => ringDist(p, b.ring) <= gap) || b.ring.some(p => ringDist(p, a.ring) <= gap) ||
      perimeterSamples(a.ring, 200).some(s => ringDist(s.p, b.ring) <= gap);
    // Un hueco «da» a una estancia si su centro queda en el borde de ella, a menos de medio muro más la tolerancia.
    const onEdge = (o, x) => { const c = opCentre(o), f = frameOf.get(o.wallId); return !!c && ringDist(c, x.ring) <= f.t / 2 + tol; };

    // --- Por estancia: tamaño, estrechez, garaje ---
    const minArea = { toilet: th('minWcAreaM2'), bathroom: th('minBathAreaM2') };
    const EXEMPT_AREA = new Set(['hallway', 'storage', 'utility', 'laundry']);
    const narrow = Rules.threshold(profile, 'roomShortSideByUseMm');
    for (const x of rooms) {
      if (!main(x)) continue;
      if (x.family === 'unspecified') { skipped.push({ id: x.r.id, reason: 'no-uses' }); continue; }
      if (x.family !== 'bedroom' && !EXEMPT_AREA.has(x.family)) {
        const key = x.family === 'toilet' ? 'minWcAreaM2' : x.family === 'bathroom' ? 'minBathAreaM2' : 'minRoomAreaM2';
        const need = minArea[x.family] ?? th('minRoomAreaM2'), a = m2(x.area);
        if (a < need) push('W_ROOM_TOO_SMALL', { ids: [x.r.id], measured: a, thresholdKey: key,
          message: t(`Tiene ${fmt(a)} m²; para su uso se esperan al menos ${fmt(need)} m².`, `It is ${a} m²; its use expects at least ${need} m².`, `面积 ${a} m²；该用途至少应为 ${need} m²。`) });
      }
      const want = narrow.value && narrow.value[x.family];
      if (fin(want)) {
        const s = r0(shortSide(x.ring));
        if (s < want) push('W_ROOM_TOO_NARROW', { ids: [x.r.id], measured: s, reference: { key: 'roomShortSideByUseMm', value: want, unit: 'mm', source: narrow.source, grade: narrow.grade },
          message: t(`Su lado corto mide ${s} mm; el perfil pide ${want} mm para su uso.`, `Its short side is ${s} mm; the profile asks ${want} mm for its use.`, `短边 ${s} mm；该配置要求 ${want} mm。`) });
      }
      if (x.family === 'garage' && isRectangle(x.ring)) {
        const cars = /\b(?:doble|double|dos\s+(?:coches|plazas)|two[-\s]car|2\s*(?:coches|plazas|cars?))\b/i.test(x.r.name || '') ? 2 : 1;
        const s = r0(shortSide(x.ring)), need = th('carBayWidthMm') * cars;
        if (s < need) push('W_GARAGE_TOO_NARROW', { ids: [x.r.id], measured: s, thresholdKey: 'carBayWidthMm', params: { cars },
          message: t(`Mide ${s} mm de ancho; ${cars === 2 ? 'dos coches necesitan' : 'un coche necesita'} ${need} mm para aparcar y abrir las puertas.`,
            `It is ${s} mm wide; ${cars === 2 ? 'two cars need' : 'a car needs'} ${need} mm to park and open the doors.`, `宽 ${s} mm；停车需 ${need} mm。`) });
      }
    }

    // Puerta balconera: corredera cuyo otro lado no es suelo de otra estancia interior computable (es exterior, terraza,
    // balcón o una estancia anexa).
    const opensOut = (o, x) => {
      const f = frameOf.get(o.wallId), c = opCentre(o), d = f.t / 2 + 150;
      return [1, -1].map(k => ({ x: c.x + f.n.x * d * k, y: c.y + f.n.y * d * k })).filter(p => !inside(p, x.ring))
        .some(p => !rooms.some(y => y !== x && main(y) && inside(p, y.ring)));
    };
    // --- Luz natural: dormitorio y estancias vivideras sin ventana ---
    const daylight = x => {
      const own = o => onEdge(o, x) && (o.kind === 'window' || (o.kind === 'sliding-door' && opensOut(o, x)));
      if (openings.some(own)) return true;
      return rooms.some(y => y.annex && y !== x && (touches(x, y, tol) || y.ring.some(p => inside(p, x.ring))) && openings.some(o => o.kind === 'window' && onEdge(o, y)));
    };
    for (const x of rooms) {
      if (!main(x) || x.family === 'unspecified') continue;
      const kind = x.family === 'bedroom' ? 'bedroom' : HABITABLE.includes(x.family) ? x.family : null;
      if (!kind || daylight(x)) continue;
      const a = m2(x.area);
      if (kind === 'bedroom') push('W_BEDROOM_NO_WINDOW', { ids: [x.r.id], measured: a, params: { areaM2: a },
        message: t(`Dormitorio de ${fmt(a)} m² sin ninguna ventana en sus muros.`, `A ${a} m² bedroom with no window on any of its walls.`, `${a} m² 卧室的墙上没有窗户。`) });
      else push('W_HABITABLE_NO_WINDOW', { ids: [x.r.id], measured: a, params: { areaM2: a, use: kind },
        message: t(`Estancia de ${fmt(a)} m² donde se vive y sin ninguna ventana en sus muros.`, `A ${a} m² room people live in with no window on any of its walls.`, `${a} m² 起居空间的墙上没有窗户。`) });
    }

    // --- Balcón al que no se puede salir ---
    for (const x of rooms.filter(y => y.family === 'balcony')) {
      const reach = o => { const f = frameOf.get(o.wallId); if (!f) return false;
        const a = at(f, o.offsetMm, 0), b = at(f, o.offsetMm + o.widthMm, 0);
        return perimeterSamples([a, b], PROBE).some(s => ringDist(s.p, x.ring) <= maxT) || ringDist(a, x.ring) <= maxT || ringDist(b, x.ring) <= maxT; };
      const near = openings.filter(reach);
      if (near.some(o => PASSABLE.has(o.kind) || (o.kind === 'window' && !(o.sillHeightMm > 0)))) continue;
      const sill = near.filter(o => o.kind === 'window').map(o => o.sillHeightMm).sort((a, b) => a - b)[0];
      push('W_BALCONY_NO_DOOR', { ids: [x.r.id], measured: fin(sill) ? sill : null, params: fin(sill) ? { sillMm: sill } : {},
        message: fin(sill)
          ? t(`Ninguna puerta da al balcón; la ventana más cercana tiene el antepecho a ${sill} mm.`, `No door opens onto the balcony; the nearest window has its sill at ${sill} mm.`, `没有门通向阳台；最近窗户的窗台高 ${sill} mm。`)
          : t('Ninguna puerta ni ventana a ras de suelo da al balcón: no se puede salir a él.', 'No door or floor-level window opens onto the balcony: it cannot be reached.', '没有门或落地窗通向阳台：无法进入。') });
    }

    // --- Solapes: estancia con estancia y exterior sobre interior ---
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
      const A = rooms[i], B = rooms[j];
      if (A.box.x1 <= B.box.x0 || B.box.x1 <= A.box.x0 || A.box.y1 <= B.box.y0 || B.box.y1 <= A.box.y0) continue;
      const out = OUTDOOR.has(A.family) !== OUTDOOR.has(B.family);
      if (!out && (!indoor(A) || !indoor(B))) continue;
      const o = overlap(A.ring, B.ring);
      if (!o.box || o.box.x1 - o.box.x0 <= 1 || o.box.y1 - o.box.y0 <= 1) continue;
      const a = m2(o.area);
      if (out) {
        const [od, ind] = OUTDOOR.has(A.family) ? [A, B] : [B, A];
        push('W_OUTDOOR_OVERLAPS_ROOM', { ids: [od.r.id, ind.r.id], measured: a, params: { areaM2: a },
          message: t(`La terraza o balcón pisa ${fmt(a)} m² del suelo de una estancia interior.`, `The terrace or balcony covers ${a} m² of an indoor room's floor.`, `露台或阳台覆盖室内房间 ${a} m²。`) });
      } else push('W_ROOM_OVERLAP', { ids: [A.r.id, B.r.id], measured: a, params: { areaM2: a },
        message: t(`Dos estancias se solapan en ${fmt(a)} m².`, `Two rooms overlap by ${a} m².`, `两个房间重叠 ${a} m²。`) });
    }

    // --- Contenido: piezas de zona, pieza que define el uso, pieza que nombra la etiqueta ---
    if (furnished) {
      const doorsBetween = (x, y) => openings.some(o => PASSABLE.has(o.kind) && onEdge(o, x) && onEdge(o, y));
      for (const x of rooms) {
        if (!main(x)) continue;
        const inRoom = contents(x), types = new Set(inRoom.map(o => o.type));
        const zone = WET.has(x.family) ? WET_FIX : x.family === 'kitchen' ? KITCHEN_FIX : null;
        const noFixture = !!zone && ![...types].some(k => zone.has(k));
        if (noFixture) push('W_ROOM_NO_FIXTURE', { ids: [x.r.id],
          message: WET.has(x.family) ? t('Baño o aseo sin ningún aparato sanitario dibujado.', 'Bathroom or WC with no sanitary fixture drawn.', '卫生间未绘制任何洁具。')
            : t('Cocina sin ningún fregadero, placa, encimera ni electrodoméstico dibujado.', 'Kitchen with no sink, hob, worktop or appliance drawn.', '厨房未绘制水槽、灶台、台面或电器。') });
        if (!noFixture && inRoom.length && DEFINING[x.family]) {
          const missing = DEFINING[x.family].filter(g => !g.some(k => types.has(k)));
          // Un baño o aseo con inodoro pide lavabo, salvo que lo haya en una estancia unida por un hueco que no sea la cocina.
          if (WET.has(x.family) && types.has('toilet') && !types.has('vanity') &&
            !rooms.some(y => y !== x && y.family !== 'kitchen' && contents(y).some(o => o.type === 'vanity') && doorsBetween(x, y))) missing.push(['vanity']);
          if (missing.length) {
            const list = lang => missing.map(g => groupName(g, lang)).join(lang === 'zh' ? '、' : ', ');
            push('W_ROOM_MISSING_DEFINING', { ids: [x.r.id], params: { missing: missing.map(g => g.slice()) },
              message: t(`Tiene muebles pero le falta lo que define su uso: ${list('es')}.`, `It is furnished but lacks what defines its use: ${list('en')}.`, `已布置家具，但缺少定义其用途的物品：${list('zh')}。`) });
          }
        }
        for (const p of labelPieces(x.r.name)) {
          if (p.types.some(k => types.has(k))) continue;
          push('W_LABEL_PIECE_MISSING', { ids: [x.r.id], params: { word: p.word, types: p.types.slice() },
            message: t(`Su nombre dice «${p.word}», pero no hay ninguna dentro.`, `Its name says "${p.word}", but there is none inside.`, `名称中提到“${p.word}”，但房间内没有。`) });
        }
      }
    } else if (rooms.some(x => main(x) && (WET.has(x.family) || x.family === 'kitchen' || DEFINING[x.family]))) skipped.push({ id: null, reason: 'unfurnished' });

    // --- Cerramiento: necesita muros rectos en toda la planta ---
    if (curved.length || !frames.length) return { profile, findings, skipped };

    // Extremos de muro: unido si su último tramo, a lo ancho del muro, toca el cuerpo de otro muro.
    const endZone = (f, end, len) => end ? rect(f, Math.max(0, f.L - len), f.L, -f.t / 2, f.t / 2) : rect(f, 0, Math.min(f.L, len), -f.t / 2, f.t / 2);
    const others = f => bodies.filter(b => b.f !== f);
    const joined = (f, end) => others(f).some(b => polyDist(endZone(f, end, Math.min(f.L, f.t)), b.poly) <= 1);
    const ends = [];
    for (const f of frames) for (const end of [false, true]) if (!joined(f, end)) ends.push({ f, end, p: end ? at(f, f.L, 0) : f.S });

    // W_WALL_END_SHORT: prolongar el extremo libre como mucho `wallGapMm` lo haría tocar otro muro.
    const gapMax = Math.min(th('wallGapMm'), SCAN_CAP_MM), short = new Set(), pairs = new Set();
    for (const e of ends) {
      const dir = e.end ? 1 : -1, s = e.end ? e.f.L : 0;
      const ahead = others(e.f).filter(b => polyDist(rect(e.f, Math.min(s, s + dir * gapMax), Math.max(s, s + dir * gapMax), -e.f.t / 2, e.f.t / 2), b.poly) <= 1);
      if (!ahead.length) continue;
      let gap = null, hit = null;
      for (let d = 1; d <= gapMax && gap === null; d++) {
        const z = rect(e.f, Math.min(s, s + dir * d), Math.max(s, s + dir * d), -e.f.t / 2, e.f.t / 2);
        const b = ahead.find(x => polyDist(z, x.poly) <= 0.5);
        if (b) { gap = d; hit = b; }
      }
      if (gap === null) continue;
      short.add(e);
      const key = [e.f.w.id, hit.id].sort().join('|');
      if (pairs.has(key)) continue;
      pairs.add(key);
      push('W_WALL_END_SHORT', { ids: [e.f.w.id, hit.id], measured: gap, thresholdKey: 'wallGapMm',
        message: t(`El muro se queda a ${gap} mm del muro hacia el que va: deja una rendija.`, `The wall stops ${gap} mm short of the wall it runs toward, leaving a slit.`, `墙体距其延伸方向的墙还差 ${gap} mm，留下缝隙。`) });
    }

    // W_EXTERIOR_RING_OPEN: extremos libres de muros exteriores (de altura de puerta o más) en una planta con estancias.
    const exteriorEnds = ends.filter(e => e.f.w.structure === 'exterior' && !(e.f.w.heightMm < DOOR_HEAD_MM) && !short.has(e));
    if (rooms.length && exteriorEnds.length) {
      const used = new Set();
      for (const e of exteriorEnds) {
        if (used.has(e)) continue;
        used.add(e);
        const mate = exteriorEnds.filter(x => !used.has(x)).map(x => ({ x, d: Math.hypot(x.p.x - e.p.x, x.p.y - e.p.y) })).sort((a, b) => a.d - b.d)[0];
        const back = mate && exteriorEnds.filter(x => x !== mate.x).map(x => ({ x, d: Math.hypot(x.p.x - mate.x.p.x, x.p.y - mate.x.p.y) })).sort((a, b) => a.d - b.d)[0];
        if (mate && back && back.x === e) {
          used.add(mate.x);
          const gap = r0(mate.d);
          push('W_EXTERIOR_RING_OPEN', { ids: [...new Set([e.f.w.id, mate.x.f.w.id])], measured: gap, params: { gapMm: gap },
            message: t(`Los muros exteriores no cierran: quedan ${gap} mm abiertos entre sus extremos.`, `The exterior walls do not close: ${gap} mm are left open between their ends.`, `外墙未闭合：端部之间留有 ${gap} mm 的开口。`) });
        } else push('W_EXTERIOR_RING_OPEN', { ids: [e.f.w.id],
          message: t('Un muro exterior acaba sin encontrarse con ningún otro: la envolvente queda abierta.', 'An exterior wall ends without meeting any other: the shell is left open.', '一面外墙端部未与其他墙相接：外围护结构不闭合。') });
      }
    }

    // Caras de suelo cerrado por todos los muros (puertas y ventanas sin recortar).
    const G = grid(bodies);
    if (!G) { skipped.push({ id: null, reason: 'grid-too-large' }); return { profile, findings, skipped }; }
    const cellArea = CELL * CELL;
    const zones = (stairZones || []).filter(z => Array.isArray(z) && z.length >= 3 && z.every(pointOk));
    const roomAt = p => rooms.find(x => p.x >= x.box.x0 && p.x <= x.box.x1 && p.y >= x.box.y0 && p.y <= x.box.y1 && inside(p, x.ring));
    const zoneAt = p => zones.some(z => inside(p, z));

    // W_FLOOR_UNASSIGNED
    if (rooms.length) {
      const minUn = th('minUnassignedM2') * 1e6, ratio = th('minFaceCoverRatio'), rCells = Math.ceil(th('minStandableMm') / 2 / CELL);
      const disk = [];
      for (let dj = -rCells; dj <= rCells; dj++) for (let di = -rCells; di <= rCells; di++) if (di * di + dj * dj <= rCells * rCells) disk.push([di, dj]);
      for (const face of G.faces) {
        if (face.length * cellArea < minUn) continue;
        const empty = new Set(), around = new Set();
        for (const k of face) { const p = G.centre(k), x = roomAt(p); if (x) around.add(x.r.id); else if (!zoneAt(p)) empty.add(k); }
        if (!empty.size) continue;
        const un = empty.size * cellArea, cover = 1 - empty.size / face.length;
        let standable = 0;
        const seen = new Set();
        for (const k of empty) {
          if (seen.has(k)) continue;
          const comp = [k], stack = [k]; seen.add(k);
          while (stack.length) {
            const c = stack.pop();
            for (const d of [1, -1, G.W, -G.W]) { const kk = c + d; if (empty.has(kk) && !seen.has(kk)) { seen.add(kk); comp.push(kk); stack.push(kk); } }
          }
          if (comp.length * cellArea < minUn) continue;
          const core = comp.some(c => { const i = c % G.W, j = (c - i) / G.W; return disk.every(([di, dj]) => empty.has((j + dj) * G.W + i + di)); });
          if (core) standable = Math.max(standable, comp.length * cellArea);
        }
        if (!((un >= minUn && cover < ratio) || standable)) continue;
        const a = m2(un), wallsAround = new Set();
        for (const k of face) for (const d of [1, -1, G.W, -G.W]) if (G.cell[k + d] === 1) { const p = G.centre(k + d), b = bodies.find(x => insideOrOn(p, x.poly)); if (b) wallsAround.add(b.id); }
        push('W_FLOOR_UNASSIGNED', { ids: around.size ? [...around] : [...wallsAround].slice(0, 4), measured: a, thresholdKey: 'minUnassignedM2',
          params: { coverRatio: Math.round(cover * 1000) / 1000, standable: !!standable, faceM2: m2(face.length * cellArea) },
          message: t(`Quedan ${fmt(a)} m² de suelo cerrado por muros fuera de cualquier estancia.`, `${a} m² of walled floor are in no room.`, `墙体围合的地面中有 ${a} m² 不属于任何房间。`) });
      }
    }

    // W_ROOM_OUTSIDE_SHELL: suelo de la estancia fuera de toda cara cerrada y de todo cuerpo de muro.
    const minOut = th('minOutsideShellM2') * 1e6;
    for (const x of rooms) {
      if (!main(x)) continue;
      let n = 0, inFace = 0, out = 0;
      for (let y = Math.floor(x.box.y0 / CELL) * CELL + CELL / 2; y < x.box.y1; y += CELL)
        for (let xx = Math.floor(x.box.x0 / CELL) * CELL + CELL / 2; xx < x.box.x1; xx += CELL) {
          const p = { x: xx, y };
          if (!inside(p, x.ring)) continue;
          n++;
          const k = G.index(p), c = k < 0 ? 2 : G.cell[k];
          if (c === 0) inFace++;
          else if (c === 2 && !bodies.some(b => insideOrOn(p, b.poly))) out++;
        }
      if (!n || inFace < MIN_INSIDE_SHARE * n) continue;
      const a = out * cellArea;
      if (a < minOut) continue;
      push('W_ROOM_OUTSIDE_SHELL', { ids: [x.r.id], measured: m2(a), thresholdKey: 'minOutsideShellM2',
        message: t(`${fmt(m2(a))} m² de la estancia quedan fuera de los muros del edificio.`, `${m2(a)} m² of the room lie outside the building's walls.`, `房间有 ${m2(a)} m² 位于建筑墙体之外。`) });
    }

    // W_WALL_OUTSIDE_SHELL: un tramo de tabique está fuera de la envolvente cuando, a un lado y otro de su eje, el suelo
    // es exterior (alcanzable desde fuera sin cruzar un muro). La profundidad se mide hasta el muro de envolvente más
    // cercano: el que separa suelo cerrado de exterior. Si algún extremo de un muro exterior queda libre, la envolvente
    // no está cerrada y la planta no se juzga; tampoco sin muros exteriores ni sin suelo cerrado.
    if (G.faces.length && frames.some(f => f.w.structure === 'exterior') && !ends.some(e => e.f.w.structure === 'exterior')) {
      const cellAt = p => { const k = G.index(p); return k < 0 ? 2 : G.cell[k]; };
      // Muro de envolvente: su cuerpo linda a la vez con suelo cerrado y con exterior.
      const shellIds = new Set();
      for (const b of bodies) {
        const bb = bbox(b.poly), seen = new Set();
        for (let y = bb.y0 - CELL; y <= bb.y1 + CELL && seen.size < 2; y += CELL / 2)
          for (let x = bb.x0 - CELL; x <= bb.x1 + CELL && seen.size < 2; x += CELL / 2) {
            const p = { x, y };
            if (insideOrOn(p, b.poly) || ringDist(p, b.poly) > CELL) continue;
            const c = cellAt(p);
            if (c !== 1) seen.add(c);
          }
        if (seen.has(0) && seen.has(2)) shellIds.add(b.id);
      }
      const shell = bodies.filter(b => shellIds.has(b.id));
      const outdoorRooms = rooms.filter(x => OUTDOOR.has(x.family));
      for (const f of frames.filter(g => g.w.structure === 'partition' && !shellIds.has(g.w.id))) {
        let depth = 0;
        const n = Math.max(1, Math.ceil(f.L / PROBE));
        for (let i = 0; i <= n; i++) {
          const s = f.L * i / n, p = at(f, s, 0), off = f.t / 2 + CELL;
          if (cellAt(at(f, s, off)) !== 2 || cellAt(at(f, s, -off)) !== 2) continue;
          if (outdoorRooms.some(x => inside(p, x.ring))) continue;
          depth = Math.max(depth, Math.min(...shell.filter(b => b.f !== f).map(b => ringDist(p, b.poly))));
        }
        if (depth > CELL) push('W_WALL_OUTSIDE_SHELL', { ids: [f.w.id], measured: r0(depth),
          message: t(`El tabique sale ${r0(depth)} mm fuera de la cara exterior de la envolvente.`, `The partition runs ${r0(depth)} mm past the outer face of the shell.`, `隔墙超出外围护结构外表面 ${r0(depth)} mm。`) });
      }
    }

    // W_BOUNDARY_NO_WALL y W_ROOM_NOT_ENCLOSED: tramos del borde de una estancia sin muro.
    const walled = p => bodies.some(b => inside(p, b.poly) || ringDist(p, b.poly) <= tol);
    const straddled = p => objects.some(o => BOUNDARY_FIXTURES.has(o.type) && Math.abs(dot(sub(p, o.position), { x: Math.cos(o.rotationDeg * Math.PI / 180), y: Math.sin(o.rotationDeg * Math.PI / 180) })) <= o.size.widthMm / 2 + 1 &&
      Math.abs(dot(sub(p, o.position), { x: -Math.sin(o.rotationDeg * Math.PI / 180), y: Math.cos(o.rotationDeg * Math.PI / 180) })) <= o.size.depthMm / 2 + 1);
    for (const x of rooms.filter(y => main(y) && WET.has(y.family))) {
      const run = r0(longestRun(perimeterSamples(x.ring), s => !walled(s.p)));
      if (run > th('maxUnenclosedMm')) push('W_ROOM_NOT_ENCLOSED', { ids: [x.r.id], measured: run, thresholdKey: 'maxUnenclosedMm',
        message: t(`Un tramo de ${run} mm de su borde no tiene muro: queda abierto a la estancia de al lado.`, `A ${run} mm run of its edge has no wall: it is open to the room next door.`, `其边界有 ${run} mm 没有墙体：与相邻空间相通。`) });
    }
    const maxGap = th('maxBoundaryGapMm');
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
      const A = rooms[i], B = rooms[j];
      if (!main(A) || !main(B)) continue;
      if (A.box.x1 + tol < B.box.x0 || B.box.x1 + tol < A.box.x0 || A.box.y1 + tol < B.box.y0 || B.box.y1 + tol < A.box.y0) continue;
      if (A.family === 'unspecified' || B.family === 'unspecified') continue;
      if (OPEN_PLAN.has(A.family) && OPEN_PLAN.has(B.family)) continue;
      // Borde compartido: muestras del borde de A a menos de la tolerancia del borde de B, recorridas en orden.
      let best = 0, run = 0;
      for (const s of perimeterSamples(A.ring)) {
        const shared = ringDist(s.p, B.ring) <= tol && !inside(s.p, B.ring) || ringDist(s.p, B.ring) <= 1;
        if (shared && !walled(s.p) && !straddled(s.p)) { run += s.len; best = Math.max(best, run); } else run = 0;
      }
      if (best > maxGap) push('W_BOUNDARY_NO_WALL', { ids: [A.r.id, B.r.id], measured: r0(best), thresholdKey: 'maxBoundaryGapMm',
        message: t(`Las dos estancias se tocan a lo largo de ${r0(best)} mm sin muro, puerta ni hueco entre ellas.`, `The two rooms meet along ${r0(best)} mm with no wall, door or opening between them.`, `两个房间相接 ${r0(best)} mm，之间没有墙、门或洞口。`) });
    }
    return { profile, findings, skipped };
  }

  // Las 20 comprobaciones de la familia «Estancias y cerramiento» del anexo (AL-04), con lo que hace RUBIK con cada una.
  const C = (code, status, note) => Object.freeze({ code, status, note });
  const COVERAGE = Object.freeze([
    ...['W_BALCONY_NO_DOOR', 'W_BEDROOM_NO_WINDOW', 'W_BOUNDARY_NO_WALL', 'W_EXTERIOR_RING_OPEN', 'W_FLOOR_UNASSIGNED', 'W_GARAGE_TOO_NARROW',
      'W_HABITABLE_NO_WINDOW', 'W_LABEL_PIECE_MISSING', 'W_OUTDOOR_OVERLAPS_ROOM', 'W_ROOM_MISSING_DEFINING', 'W_ROOM_NOT_ENCLOSED', 'W_ROOM_NO_FIXTURE',
      'W_ROOM_OUTSIDE_SHELL', 'W_ROOM_OVERLAP', 'W_ROOM_TOO_SMALL', 'W_WALL_END_SHORT', 'W_WALL_OUTSIDE_SHELL'].map(code => C(code, 'measured', t('Se mide en «Comprobar el plano».', 'Measured in «Check the plan».', '在平面图检查中测量。'))),
    C('W_ROOM_TOO_NARROW', 'measured', t('Se mide contra la tabla de lados mínimos por uso del perfil; en el perfil predeterminado está vacía, como en ArchLang, y no avisa.', 'Measured against the profile table of minimum sides per use; it is empty in the default profile, as in ArchLang, so it does not warn.', '按配置中各用途的最小边长测量；默认配置为空，与 ArchLang 相同，不发出提示。')),
    C('W_ALIAS_MATCH', 'covered-by-rubik', t('RUBIK ya propone el uso por el nombre y el contenido (sugerencia de uso de estancia) y pide confirmarlo.', 'RUBIK already suggests the use from the name and contents (room use suggestion) and asks to confirm it.', 'RUBIK 已根据名称和内容建议房间用途并请求确认。')),
    C('W_GARAGE_OPENING_UNDERSIZED', 'no-data', t('El contrato no distingue la puerta de vehículos de las demás puertas y no admite campos nuevos.', 'The contract does not tell the vehicle door from other doors and admits no new fields.', '合同未区分车库门与其他门。'))
  ]);

  const api = { check, COVERAGE, DEFINING, labelPieces, overlap, shortSide };
  if (node) module.exports = api;
  else root.FloorPlanRulesRooms = api;
})(globalThis);
