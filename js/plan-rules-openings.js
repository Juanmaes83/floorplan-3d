/* SCULPT AL-02 · Puertas y huecos. Reglas adaptadas de ArchLang
   (src/lint/rules/doors.ts, doorway.ts, openings.ts y privacy.ts: W_SWING_OBSTRUCTED, W_DOORWAY_BLOCKED,
   W_DOOR_NEAR_CORNER, W_LEAF_ACROSS_DOORWAY, W_LEAF_TOO_WIDE, W_POCKET_RUN, W_EXIT_APPROACH_BLOCKED,
   W_CONNECTOR_AMBIGUOUS, W_OPENING_AT_JUNCTION, W_OPENING_LONGER_THAN_WALL, W_OPENING_OVERLAP,
   W_OPENING_PAST_WALL_END y W_WET_ROOM_DOOR), con el tramo recto de src/lint/in-line-run.ts y la esquina de
   src/lint/corner-nib.ts, ChanMeng666/archlang@9cf98d7a9e67 (MIT, © 2026 Chan Meng). Copia fiel: labs/sculpt/archlang-9cf98d7/.
   W_DOOR_CLEARANCE ya existía en RUBIK como `door-opening-width` (plan-validation-core) y allí se atribuye.
   Normalizado a FloorPlanProjectV1: reutiliza la geometría de project-core, las huellas de tracing-core y la
   intersección de layout-review; no crea un motor ni escribe en el proyecto. Muros curvos: no se miden. */
(function (root) {
  'use strict';
  const node = typeof module === 'object';
  const Core = node ? require('./project-core.js') : root.FloorPlanCore;
  const Tracing = node ? require('./tracing-core.js') : root.FloorPlanTracing;
  const Review = node ? require('./layout-review.js') : root.FloorPlanLayoutReview;
  const Rules = node ? require('./plan-rules-core.js') : root.FloorPlanRulesCore;

  const EPS = 0.5, PROBE_MM = 50, PAIR_SLACK_MM = 2, FLUSH_MM = 0.5;
  const NOT_BLOCKING = new Set(['rug', 'acwall']);           // revestimiento de suelo y equipo colgado (como layout-review)
  const SERVERY = new Set(['counter', 'island']);             // una encimera ante un paso abierto es su uso (ArchLang PS2.11e)
  const HABITABLE = new Set(['living', 'dining', 'kitchen', 'bedroom', 'office']);
  const FOOD = new Set(['kitchen', 'dining']);
  const PRIVATE = new Set(['bedroom', 'bathroom', 'toilet', 'storage']);
  const WET = new Set(['bathroom', 'toilet']);
  const t = (es, en, zh) => ({ es, en, zh });
  const r0 = v => Math.round(v);

  // ---------- geometría pura en mm ----------
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), dot = (a, b) => a.x * b.x + a.y * b.y;
  function inside(p, ring) {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  }
  function area(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a.x * b.y - b.x * a.y; } return s / 2; }
  // Tramo [t0, t1] (0..1) del segmento a→b dentro del polígono convexo P (Cyrus-Beck), o null.
  function clipSegment(a, b, P) {
    const d = sub(b, a), ccw = area(P) > 0;
    let t0 = 0, t1 = 1;
    for (let i = 0; i < P.length; i++) {
      const v = P[i], w = P[(i + 1) % P.length], e = sub(w, v);
      const n = ccw ? { x: e.y, y: -e.x } : { x: -e.y, y: e.x };   // normal exterior
      const num = dot(n, sub(a, v)), den = dot(n, d);
      if (Math.abs(den) < 1e-12) { if (num > 0) return null; continue; }
      const tt = -num / den;
      if (den < 0) t0 = Math.max(t0, tt); else t1 = Math.min(t1, tt);
      if (t0 > t1) return null;
    }
    return [t0, t1];
  }
  const overlaps = (A, B) => Review.penetration(A, B) > 1;
  function sector(door, steps = 16) {
    const h = { x: door.h[0], y: door.h[1] }, pts = [h];
    for (let i = 0; i <= steps; i++) {
      const a = (Math.PI / 2) * i / steps, c = Math.cos(a), s = Math.sin(a);
      pts.push({ x: h.x + door.len * (c * door.c[0] + s * door.o[0]), y: h.y + door.len * (c * door.c[1] + s * door.o[1]) });
    }
    return pts;
  }

  // Marco de un muro recto: eje, normal y longitud. null para muros curvos o degenerados.
  function frame(w) {
    if (w.curve) return null;
    const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y);
    if (!(L > 0)) return null;
    const u = { x: (w.end.x - w.start.x) / L, y: (w.end.y - w.start.y) / L };
    return { w, L, u, n: { x: -u.y, y: u.x }, t: w.thicknessMm, S: w.start };
  }
  const at = (f, s, d) => ({ x: f.S.x + f.u.x * s + f.n.x * d, y: f.S.y + f.u.y * s + f.n.y * d });
  const rect = (f, s0, s1, d0, d1) => [at(f, s0, d0), at(f, s1, d0), at(f, s1, d1), at(f, s0, d1)];
  const ringOf = poly => poly.map(([x, y]) => ({ x, y }));

  // Tramos del eje del muro ocupados por otros muros (encuentros), y si cada extremo queda libre.
  function junctions(f, walls, skip = g => g.w === f.w) {
    const out = [], ends = { start: true, end: true };
    for (const g of walls) {
      if (skip(g)) continue;
      // Huella del otro muro sobre este: se recorta el eje y las dos caras (un muro que acomete justo al eje o a una
      // cara queda en el borde de su rectángulo) y se toma el tramo que cubren entre todas.
      const P = ringOf(Core.wallRect(g.w).poly);
      const hits = [0, -f.t / 2, f.t / 2].map(d => clipSegment(at(f, 0, d), at(f, f.L, d), P)).filter(h => h && (h[1] - h[0]) * f.L >= 1);
      if (hits.length) out.push({ lo: Math.min(...hits.map(h => h[0])) * f.L, hi: Math.max(...hits.map(h => h[1])) * f.L, wallId: g.w.id });
      for (const [key, s] of [['start', 0], ['end', f.L]]) {
        // Un extremo que toca otro muro no es libre; si su eje no entra en él (unión a tope), el encuentro es su cara.
        if (segDist(at(f, s, 0), g) <= g.t / 2 + 1) {
          ends[key] = false;
          const collinear = Math.abs(dot(f.u, g.u)) > 0.99;   // el mismo muro que sigue en línea: no es esquina
          if (!collinear && !out.some(j => (key === 'start' ? j.lo <= 1 : j.hi >= f.L - 1))) out.push({ lo: s, hi: s, wallId: g.w.id });
        }
      }
    }
    return { list: out, freeEnd: ends };
  }
  // Tramo recto (ArchLang src/lint/in-line-run.ts): muros rectos del mismo grosor que siguen la misma línea,
  // unidos extremo con extremo a menos de 1 mm y con menos de 5° de giro. Un hueco se mide contra todo su tramo.
  const MEET_TOL_MM = 1, PARALLEL_SIN = Math.sin(5 * Math.PI / 180);
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const endsOf = f => [f.S, at(f, f.L, 0)];
  function runsOf(walls) {
    const parent = walls.map((_, i) => i), find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < walls.length; i++) for (let k = i + 1; k < walls.length; k++) {
      const a = walls[i], b = walls[k];
      if (Math.abs(a.t - b.t) > 1e-6 || Math.abs(cross(a.u, b.u)) > PARALLEL_SIN) continue;
      if (endsOf(a).some(p => endsOf(b).some(q => Math.hypot(p.x - q.x, p.y - q.y) <= MEET_TOL_MM))) parent[find(i)] = find(k);
    }
    const groups = new Map();
    walls.forEach((f, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(f); });
    const runs = [];
    const single = f => ({ f, members: [{ f, a: 0, dir: 1 }] });
    for (const g of groups.values()) {
      if (g.length === 1) { runs.push(single(g[0])); continue; }
      const u0 = g[0].u, pts = g.flatMap(endsOf), along = q => dot(sub(q, g[0].S), u0);
      const lo = pts.reduce((m, q) => (along(q) < along(m) ? q : m)), hi = pts.reduce((m, q) => (along(q) > along(m) ? q : m));
      const L = Math.hypot(hi.x - lo.x, hi.y - lo.y), u = { x: (hi.x - lo.x) / L, y: (hi.y - lo.y) / L };
      if (!(L > 0) || pts.some(q => Math.abs(cross(u, sub(q, lo))) > MEET_TOL_MM)) { g.forEach(f => runs.push(single(f))); continue; }
      const f = { w: null, L, u, n: { x: -u.y, y: u.x }, t: g[0].t, S: lo };
      runs.push({ f, members: g.map(m => ({ f: m, a: dot(sub(m.S, lo), u), dir: dot(m.u, u) > 0 ? 1 : -1 })) });
    }
    return runs;
  }
  // ¿Gira el muro en este extremo del tramo? Sí cuando otro muro sale de ese punto y ninguno sigue recto
  // (ArchLang src/lint/corner-nib.ts, isCorner). Devuelve los muros que forman la esquina, o null.
  function cornerAt(run, key, walls, member) {
    const f = run.f, p = key === 'start' ? f.S : at(f, f.L, 0), out = key === 'start' ? { x: -f.u.x, y: -f.u.y } : f.u;
    const tol = Math.max(1, f.t / 2), turning = [];
    for (const g of walls) {
      if (member(g)) continue;
      for (const [q, r] of [[g.S, at(g, g.L, 0)], [at(g, g.L, 0), g.S]]) {
        if (Math.hypot(q.x - p.x, q.y - p.y) > tol) continue;
        const d = { x: (r.x - q.x) / g.L, y: (r.y - q.y) / g.L };
        if (Math.abs(cross(d, out)) <= PARALLEL_SIN && dot(d, out) > 0) return null;   // sigue recto: no es esquina
        turning.push(g.w.id);
      }
    }
    return turning.length ? turning : null;
  }
  function segDist(p, g) {
    const v = sub(p, g.S), s = Math.max(0, Math.min(g.L, dot(v, g.u)));
    return Math.hypot(p.x - (g.S.x + g.u.x * s), p.y - (g.S.y + g.u.y * s));
  }

  function familyOf(room) {
    const declared = Core.roomFamily(room);
    if (declared !== 'unspecified') return { family: declared, source: 'declared' };
    const named = Core.roomFamilyFromName(room.name);
    return named ? { family: named, source: 'name' } : { family: 'unspecified', source: 'none' };
  }

  // Datos mínimos para medir: un muro con extremos y grosor, un hueco con posición y anchura, una estancia con polígono.
  const fin = v => Number.isFinite(v);
  const pointOk = p => !!p && fin(p.x) && fin(p.y);
  const wallOk = w => !!w && pointOk(w.start) && pointOk(w.end) && fin(w.thicknessMm) && w.thicknessMm > 0;
  const openingOk = o => !!o && fin(o.offsetMm) && fin(o.widthMm) && o.widthMm > 0;
  const roomOk = r => !!r && Array.isArray(r.polygon) && r.polygon.length >= 3 && r.polygon.every(pointOk);

  function check(source, { profile = Rules.DEFAULT_PROFILE, levelId = null } = {}) {
    const th = key => Rules.threshold(profile, key).value;
    const findings = [], skipped = [];
    const push = (code, o) => findings.push(Rules.finding({ code, levelId, profile, ...o }));
    // Lo incompleto no se mide: se declara omitido y el resto del plano se revisa igual.
    const okWalls = [];
    for (const w of source?.walls || []) if (wallOk(w)) okWalls.push(w); else if (w?.status !== 'demolished') skipped.push({ id: w?.id ?? null, reason: 'incomplete' });
    const okWallIds = new Set(okWalls.map(w => w.id));
    const okOpenings = [];
    for (const o of source?.openings || []) {
      if (!okWallIds.has(o?.wallId)) continue;
      if (openingOk(o)) okOpenings.push(o); else skipped.push({ id: o?.id ?? null, reason: 'incomplete' });
    }
    const project = { ...source, walls: okWalls, openings: okOpenings, rooms: (source?.rooms || []).filter(roomOk) };
    const walls = [];
    for (const w of project.walls) {
      if (w.status === 'demolished') continue;
      const f = frame(w);
      if (f) walls.push(f); else skipped.push({ id: w.id, reason: 'curved-wall' });
    }
    const wallOf = new Map(walls.map(f => [f.w.id, f]));
    const rooms = (project.rooms || []).map(r => ({ r, ring: Core.roomRing(project, r).points, ...familyOf(r) }));
    const roomsAt = p => rooms.filter(x => inside(p, x.ring));
    const objects = (project.objects || []).filter(o => o?.position && o.size && [o.position.x, o.position.y, o.size.widthMm, o.size.depthMm, o.rotationDeg].every(Number.isFinite))
      .map(o => ({ o, poly: Tracing.footprint(o) }));
    const openings = (project.openings || []).map(o => ({ o, f: wallOf.get(o.wallId) })).filter(x => {
      if (x.f) return true;
      const w = (project.walls || []).find(v => v.id === x.o.wallId);
      if (w && w.status !== 'demolished') skipped.push({ id: x.o.id, reason: 'curved-wall' });
      return false;
    });
    // Cada hueco en coordenadas de su tramo recto: s0..s1 desde el origen del tramo.
    const runs = runsOf(walls), runOfWall = new Map();
    for (const run of runs) {
      const ids = new Set(run.members.map(m => m.f.w.id)), member = g => ids.has(g.w.id);
      Object.assign(run, { member, J: junctions(run.f, walls, member),
        corners: { start: cornerAt(run, 'start', walls, member), end: cornerAt(run, 'end', walls, member) } });
      for (const m of run.members) runOfWall.set(m.f.w.id, { run, m });
    }
    for (const x of openings) {
      const { run, m } = runOfWall.get(x.f.w.id);
      const s0 = m.dir > 0 ? m.a + x.o.offsetMm : m.a - x.o.offsetMm - x.o.widthMm;
      Object.assign(x, { run, s0, s1: s0 + x.o.widthMm });
    }
    const passable = k => k === 'door' || k === 'sliding-door' || k === 'opening';
    const landing = (x, depth) => rect(x.f, x.o.offsetMm, x.o.offsetMm + x.o.widthMm, -(x.f.t / 2 + depth), x.f.t / 2 + depth);
    const sides = x => {
      const mid = x.o.offsetMm + x.o.widthMm / 2, d = x.f.t / 2 + PROBE_MM;
      return { plus: roomsAt(at(x.f, mid, d)), minus: roomsAt(at(x.f, mid, -d)) };
    };

    // --- Longitud, extremos, esquinas, encuentros y huecos vecinos sobre el mismo tramo ---
    for (const x of openings) {
      const { o, run, s0, s1 } = x, f = run.f, junc = run.J;
      if (o.widthMm > f.L + EPS) {
        push('W_OPENING_LONGER_THAN_WALL', { ids: [o.id, x.f.w.id], measured: o.widthMm, params: { wallLengthMm: r0(f.L) },
          message: t(`El hueco mide ${r0(o.widthMm)} mm y su muro ${r0(f.L)} mm.`, `The opening is ${r0(o.widthMm)} mm and its wall ${r0(f.L)} mm.`, `洞口 ${r0(o.widthMm)} mm，墙长 ${r0(f.L)} mm。`) });
        continue;
      }
      const past = Math.max(junc.freeEnd.end ? s1 - f.L : 0, junc.freeEnd.start ? -s0 : 0);
      if (past > EPS) {
        push('W_OPENING_PAST_WALL_END', { ids: [o.id, x.f.w.id], measured: r0(past),
          message: t(`El hueco sobresale ${r0(past)} mm del extremo libre del muro.`, `The opening runs ${r0(past)} mm past the free end of its wall.`, `洞口超出墙体自由端 ${r0(past)} mm。`) });
      }
      const isDoor = o.kind === 'door' || o.kind === 'sliding-door';
      // Puerta junto a una esquina: machón hasta el punto de la esquina menor que el espesor del muro.
      let corner = null;
      if (isDoor) for (const [key, have] of [['start', Math.max(0, s0)], ['end', Math.max(0, f.L - s1)]]) {
        const need = f.t * th('minCornerNibRatio');
        if (run.corners[key] && have < need - EPS && (!corner || have < corner.have)) corner = { key, have, need, walls: run.corners[key] };
      }
      if (corner) push('W_DOOR_NEAR_CORNER', { ids: [o.id, x.f.w.id, ...corner.walls], measured: r0(corner.have), thresholdKey: 'minCornerNibRatio', params: { requiredMm: r0(corner.need) },
        message: t(`Quedan ${r0(corner.have)} mm de muro hasta la esquina; el espesor del muro es ${r0(corner.need)} mm.`, `${r0(corner.have)} mm of wall remain to the corner; the wall is ${r0(corner.need)} mm thick.`, `到墙角仅剩 ${r0(corner.have)} mm，墙厚 ${r0(corner.need)} mm。`) });
      // Encuentros: un muro dentro del hueco, o un machón hasta su cara más corto que el mínimo. Una esquina que ya
      // se ha avisado como tal no se repite; un paso sin hoja enrasado con la cara de un muro usa esa cara de jamba.
      const excused = new Set(corner ? corner.walls : []), need = Math.max(th('minJunctionNibMm'), f.t * th('junctionNibThicknessRatio'));
      let junction = null;
      for (const j of junc.list) {
        if (excused.has(j.wallId)) continue;
        const crosses = Math.min(s1, j.hi) - Math.max(s0, j.lo) > EPS || (j.hi - j.lo < 1 && s0 < j.lo - EPS && s1 > j.hi + EPS);
        const gap = crosses ? 0 : Math.max(0, j.hi <= s0 + EPS ? s0 - j.hi : j.lo - s1);
        if (!crosses && o.kind === 'opening' && gap <= FLUSH_MM) continue;
        if ((crosses || gap < need - EPS) && (!junction || gap < junction.gap)) junction = { j, gap, crosses };
      }
      if (junction) push('W_OPENING_AT_JUNCTION', { ids: [o.id, x.f.w.id, junction.j.wallId], measured: r0(junction.gap), thresholdKey: 'minJunctionNibMm', params: { requiredMm: r0(need), crosses: junction.crosses },
        message: junction.crosses
          ? t('El hueco invade el encuentro con otro muro.', 'The opening runs into another wall.', '洞口侵入另一道墙。')
          : t(`Junto a la jamba quedan ${r0(junction.gap)} mm de muro; el mínimo es ${r0(need)} mm.`, `${r0(junction.gap)} mm of wall remain beside the jamb; the minimum is ${r0(need)} mm.`, `门框旁仅剩 ${r0(junction.gap)} mm 墙段，最小值 ${r0(need)} mm。`) });
      if (o.kind === 'door' && o.widthMm > th('maxHingedLeafMm') + EPS) {
        push('W_LEAF_TOO_WIDE', { ids: [o.id], measured: o.widthMm, thresholdKey: 'maxHingedLeafMm',
          message: t(`Hoja batiente de ${r0(o.widthMm)} mm; una hoja se fabrica hasta ${th('maxHingedLeafMm')} mm.`, `Hinged leaf ${r0(o.widthMm)} mm wide; a leaf is made up to ${th('maxHingedLeafMm')} mm.`, `平开门扇宽 ${r0(o.widthMm)} mm，常规最大 ${th('maxHingedLeafMm')} mm。`) });
      }
      // ArchLang solo lo mide en puertas de bolsillo. FloorPlanProjectV1 aún no declara si una corredera es de bolsillo,
      // de superficie o de dos hojas: hasta que el contrato lo diga (decisión pendiente), la regla no se aplica.
      if (o.kind === 'sliding-door' && o.pocket === true) {
        const others = openings.filter(y => y !== x && y.run === run).map(y => ({ lo: y.s0, hi: y.s1 }));
        const stops = [...others, ...junc.list, { lo: 0, hi: 0 }, { lo: f.L, hi: f.L }];
        const left = s0 - Math.max(...stops.filter(k => k.hi <= s0 + EPS).map(k => k.hi));
        const right = Math.min(...stops.filter(k => k.lo >= s1 - EPS).map(k => k.lo)) - s1;
        const needRun = o.widthMm + Math.max(th('pocketRunClearanceMm'), o.widthMm * th('pocketRunRatio'));
        const best = Math.max(0, left, right);
        if (best < needRun - EPS) push('W_POCKET_RUN', { ids: [o.id, x.f.w.id], measured: r0(best), thresholdKey: 'pocketRunClearanceMm', params: { requiredMm: r0(needRun) },
          message: t(`La hoja necesita ${r0(needRun)} mm de muro libre a un lado; el tramo más largo tiene ${r0(best)} mm.`, `The panel needs ${r0(needRun)} mm of free wall on one side; the longest stretch is ${r0(best)} mm.`, `推拉门一侧需 ${r0(needRun)} mm 空墙段，最长仅 ${r0(best)} mm。`) });
      }
    }
    for (const run of runs) {
      const list = openings.filter(x => x.run === run).sort((a, b) => a.s0 - b.s0);
      for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
        const A = list[i], B = list[k], a = A.o, b = B.o, pier = B.s0 - A.s1;
        if (pier >= th('minMullionMm') - PAIR_SLACK_MM) break;
        const [first, second] = A.f === B.f && a.offsetMm > b.offsetMm ? [b, a] : [a, b];
        const pairDoor = a.kind === 'door' && b.kind === 'door' && pier >= -PAIR_SLACK_MM && pier <= PAIR_SLACK_MM &&
          first.swing?.hinge === 'start' && second.swing?.hinge === 'end' && a.swing?.side === b.swing?.side;
        if (pairDoor) continue;   // dos hojas que se encuentran: una puerta doble, un solo hueco
        push('W_OPENING_OVERLAP', { ids: [a.id, b.id], measured: r0(pier), thresholdKey: 'minMullionMm',
          message: pier < -EPS
            ? t(`Los dos huecos se solapan ${r0(-pier)} mm.`, `The two openings overlap by ${r0(-pier)} mm.`, `两个洞口重叠 ${r0(-pier)} mm。`)
            : t(`Entre los dos huecos quedan ${r0(pier)} mm de muro; un parteluz necesita ${th('minMullionMm')} mm.`, `${r0(pier)} mm of wall remain between the openings; a mullion needs ${th('minMullionMm')} mm.`, `两洞口之间仅 ${r0(pier)} mm，窗间柱需 ${th('minMullionMm')} mm。`) });
      }
    }

    // --- Barridos y rellanos ---
    const geometry = Core.geometry(project);
    const swingDoors = openings.filter(x => x.o.kind === 'door').map(x => {
      if (!x.o.swing) { skipped.push({ id: x.o.id, reason: 'no-swing' }); return null; }
      const d = geometry.doors.find(g => g.id === x.o.id);
      return d ? { x, d, sector: sector(d) } : null;
    }).filter(Boolean);
    for (let i = 0; i < swingDoors.length; i++) for (let k = i + 1; k < swingDoors.length; k++) {
      const A = swingDoors[i], B = swingDoors[k], I = Review.intersection(A.sector, B.sector), a = I.length >= 3 ? Math.abs(area(I)) : 0;
      if (a > 100) push('W_SWING_OBSTRUCTED', { ids: [A.x.o.id, B.x.o.id], measured: Math.round(a / 1e4) / 100, thresholdKey: 'swingClearanceMm', params: { overlapM2: Math.round(a / 1e4) / 100 },
        evidence: { kind: 'swings', sectors: [A.sector, B.sector] },
        message: t(`Las hojas de las dos puertas se cruzan en ${Math.round(a / 1e4) / 100} m² al abrir.`, `The two door leaves overlap ${Math.round(a / 1e4) / 100} m² when they open.`, `两扇门开启时重叠 ${Math.round(a / 1e4) / 100} m²。`) });
    }
    const landings = openings.filter(x => passable(x.o.kind)).map(x => ({ x, poly: landing(x, th('doorwayLandingMm')) }));
    for (const A of swingDoors) {
      const h = { x: A.d.h[0], y: A.d.h[1] }, tip = { x: h.x + A.d.len * A.d.o[0], y: h.y + A.d.len * A.d.o[1] };
      for (const B of landings) {
        if (B.x === A.x) continue;
        const hit = clipSegment(h, tip, B.poly);
        if (hit && (hit[1] - hit[0]) * A.d.len > 1) {
          push('W_LEAF_ACROSS_DOORWAY', { ids: [A.x.o.id, B.x.o.id], measured: r0((hit[1] - hit[0]) * A.d.len), thresholdKey: 'doorwayLandingMm',
            message: t(`Abierta del todo, la hoja ocupa ${r0((hit[1] - hit[0]) * A.d.len)} mm del rellano de la otra puerta.`, `Fully open, the leaf takes ${r0((hit[1] - hit[0]) * A.d.len)} mm of the other doorway's landing.`, `门完全打开后占据另一门口通行区 ${r0((hit[1] - hit[0]) * A.d.len)} mm。`) });
        }
      }
    }
    for (const B of landings) {
      const { o, f } = B.x, wide = o.kind === 'opening' && o.widthMm > th('doorwayWidthMm');
      const blockers = objects.filter(b => !NOT_BLOCKING.has(b.o.type) && !(o.kind === 'opening' && SERVERY.has(b.o.type)) && overlaps(b.poly, B.poly));
      if (!blockers.length) continue;
      if (wide) {
        const s0 = o.offsetMm, s1 = s0 + o.widthMm;
        const spans = blockers.map(b => { const s = b.poly.map(p => dot(sub(p, f.S), f.u)); return [Math.max(s0, Math.min(...s)), Math.min(s1, Math.max(...s))]; })
          .filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
        let cursor = s0, free = 0;
        for (const [a, b] of spans) { free = Math.max(free, a - cursor); cursor = Math.max(cursor, b); }
        free = Math.max(free, s1 - cursor);
        if (free >= th('doorwayWidthMm') - EPS) continue;
        push('W_DOORWAY_BLOCKED', { ids: [o.id, ...blockers.map(b => b.o.id)], measured: r0(free), thresholdKey: 'doorwayWidthMm', params: { blockers: blockers.map(b => b.o.id), wide: true },
          message: t(`El paso abierto deja libres ${r0(free)} mm; hace falta un tramo de ${th('doorwayWidthMm')} mm.`, `The open join leaves ${r0(free)} mm clear; it needs a ${th('doorwayWidthMm')} mm stretch.`, `开放连接仅剩 ${r0(free)} mm 通行，需 ${th('doorwayWidthMm')} mm。`) });
        continue;
      }
      push('W_DOORWAY_BLOCKED', { ids: [o.id, ...blockers.map(b => b.o.id)], thresholdKey: 'doorwayLandingMm', params: { blockers: blockers.map(b => b.o.id) },
        message: t(`${blockers.length === 1 ? 'Un mueble ocupa' : blockers.length + ' muebles ocupan'} los ${th('doorwayLandingMm')} mm de rellano a un lado u otro del hueco.`,
          `${blockers.length === 1 ? 'A piece stands' : blockers.length + ' pieces stand'} in the ${th('doorwayLandingMm')} mm landing on either side of the opening.`, `${blockers.length} 件家具占据洞口两侧 ${th('doorwayLandingMm')} mm 通行区。`) });
    }

    // --- Estancias a cada lado: salida exterior, conectores y baños ---
    const links = [];
    for (const x of openings.filter(y => passable(y.o.kind))) {
      const { plus, minus } = sides(x);
      if (plus.length > 1 || minus.length > 1 || (plus.length === 1 && minus.length === 1 && plus[0] === minus[0])) {
        const same = plus.length === 1 && minus.length === 1 && plus[0] === minus[0];
        push('W_CONNECTOR_AMBIGUOUS', { ids: [x.o.id, ...new Set([...plus, ...minus].map(r => r.r.id))], params: { reason: same ? 'same-room' : 'several-rooms' },
          message: same ? t('Por ambos lados da a la misma estancia.', 'It opens onto the same room on both sides.', '两侧为同一房间。')
            : t('Un lado del hueco cae en varias estancias superpuestas.', 'One side of the opening falls in several overlapping rooms.', '洞口一侧位于多个重叠房间内。') });
        continue;
      }
      if (!plus.length && !minus.length) { skipped.push({ id: x.o.id, reason: 'no-rooms' }); continue; }
      links.push({ x, a: plus[0] || null, b: minus[0] || null, inward: plus.length ? 1 : -1 });
      if (x.o.isEntrance) {
        if (plus.length && minus.length) { skipped.push({ id: x.o.id, reason: 'exterior-side-unknown' }); continue; }
        const sgn = plus.length ? 1 : -1, f = x.f, s0 = x.o.offsetMm, s1 = s0 + x.o.widthMm;
        const strip = rect(f, s0, s1, sgn * f.t / 2, sgn * (f.t / 2 + th('exitApproachMm')));
        const near = landing(x, th('doorwayLandingMm'));
        const hits = objects.filter(b => !NOT_BLOCKING.has(b.o.type) && overlaps(b.poly, strip) && !overlaps(b.poly, near));
        if (hits.length) push('W_EXIT_APPROACH_BLOCKED', { ids: [x.o.id, ...hits.map(b => b.o.id)], thresholdKey: 'exitApproachMm', params: { blockers: hits.map(b => b.o.id) },
          message: t(`Hay muebles en los ${th('exitApproachMm')} mm libres que necesita la entrada por dentro.`, `There is furniture in the ${th('exitApproachMm')} mm of clear floor the entrance needs inside.`, `入口内侧 ${th('exitApproachMm')} mm 净空内有家具。`) });
      }
    }
    for (const wet of rooms.filter(r => WET.has(r.family))) {
      const conns = links.filter(l => l.a === wet || l.b === wet).map(l => ({ l, other: l.a === wet ? l.b : l.a })).filter(c => c.other !== wet);
      const via = wet.source === 'name' ? 'name' : 'declared';
      if (conns.length === 1 && conns[0].l.x.o.kind === 'opening' && conns[0].other && HABITABLE.has(conns[0].other.family)) {
        push('W_WET_ROOM_DOOR', { ids: [wet.r.id, conns[0].l.x.o.id], params: { case: 'no-leaf', familySource: via },
          message: t('Su único acceso es un hueco sin hoja hacia una estancia habitable: no puede cerrarse.', 'Its only way in is a leaf-less opening onto a habitable room: it cannot be closed.', '唯一入口是通向居室的无门洞口，无法关闭。') });
      }
      for (const c of conns) if (c.other && FOOD.has(c.other.family)) {
        push('W_WET_ROOM_DOOR', { ids: [wet.r.id, c.l.x.o.id, c.other.r.id], params: { case: 'food', familySource: via },
          message: t('Abre directamente a la cocina o al comedor, sin distribuidor entre medias.', 'It opens straight onto the kitchen or dining room, with no lobby between.', '直接通向厨房或餐厅，中间没有过道。') });
      }
      const public_ = [...new Set(conns.map(c => c.other).filter(r => r && !PRIVATE.has(r.family)))];
      if (public_.length >= 2) push('W_WET_ROOM_DOOR', { ids: [wet.r.id, ...public_.map(r => r.r.id)], params: { case: 'passage', familySource: via },
        message: t(`Une ${public_.length} estancias que no son privadas: hace de paso.`, `It joins ${public_.length} rooms that are not private: it is a passage.`, `连接 ${public_.length} 个非私密房间，成为通道。`) });
    }
    return { profile, findings, skipped };
  }

  const api = { check, frame, clipSegment, junctions, runsOf };
  if (node) module.exports = api;
  else root.FloorPlanRulesOpenings = api;
})(globalThis);
