/* «Desde el paisaje» · entorno urbano (calles y edificios vecinos) a partir de OpenStreetMap.
 *
 * Puro (sin red, sin DOM): lee un extracto OSM (XML 0.6 de openstreetmap.org/Exportar o JSON de Overpass), lo pasa al marco
 * LOCAL de la parcela (mm, el mismo que usa RUBIK para terreno y ortofoto: FloorPlanTerritoryIntegration.sourceToLocal) y prepara:
 *  - edificios vecinos (huella, altura con su procedencia: etiqueta «height», plantas × 3 m o valor por tipo, siempre declarado);
 *  - calles (eje, clase y anchura orientativa por clase) y muros/vallas de parcela cuando OSM los tiene;
 *  - las calles candidatas para el ACCESO (con nombre, ordenadas por distancia a la parcela) y el recorrido de llegada por la
 *    calle elegida hasta el punto más cercano a la parcela.
 * Reglas:
 *  - Los edificios OSM que tocan la parcela se retiran: la parcela la ocupa el proyecto (solar o sustitución).
 *  - Las relaciones multipolígono no se reconstruyen (se cuentan como omitidas); los edificios con huella inválida se omiten.
 *  - Licencia ODbL 1.0 con atribución «© colaboradores de OpenStreetMap»: exportable con atribución (política existente).
 *  - Nada de lo que se calcula aquí sitúa la vivienda: el emplazamiento sigue siendo el que introduce el profesional.
 * Persistencia: solo metadatos pequeños en project.extensions['x-urban-context'] (sin cambiar el esquema); los datos pesados
 * (extracto, ortofoto y terreno ampliados) viven en la sesión, como la ortofoto y el terreno de la parcela.
 * UMD: window.FloorPlanUrbanContext / module.exports. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.FloorPlanUrbanContext = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const KEY = 'x-urban-context', VERSION = 1;
  const LIMITS = Object.freeze({ bytes: 8_000_000, nodes: 150_000, ways: 12_000, buildings: 2_000, roads: 800, barriers: 1_500, radiusM: Object.freeze({ min: 60, max: 250, default: 150 }), approachM: 70, accessMaxM: 90 });
  const ATTRIBUTION = '© colaboradores de OpenStreetMap (ODbL)';
  const LICENSE = Object.freeze({ status: 'verified', name: 'Open Database License (ODbL) 1.0', url: 'https://www.openstreetmap.org/copyright',
    note: 'Datos abiertos con atribución; las alturas no etiquetadas se estiman y se declaran.' });
  // Anchura orientativa de calzada por clase (m). No es un dato medido: se declara como estimación.
  const ROAD_WIDTH = Object.freeze({ motorway: 14, trunk: 12, primary: 11, secondary: 10, tertiary: 8.5, unclassified: 6.5, residential: 6.5, living_street: 5,
    service: 4, pedestrian: 5, road: 6, motorway_link: 6, trunk_link: 6, primary_link: 6, secondary_link: 6, tertiary_link: 6, track: 3, footway: 2, path: 1.5, cycleway: 2.5, steps: 2, bridleway: 2 });
  const ACCESS_CLASSES = Object.freeze(['residential', 'living_street', 'unclassified', 'tertiary', 'secondary', 'primary', 'service', 'pedestrian', 'road', 'trunk']);
  const BARRIER_HEIGHT = Object.freeze({ wall: 1.8, fence: 1.6, hedge: 1.6, retaining_wall: 1.2 });
  // Altura por tipo cuando OSM no la trae (m). Viviendas de dos plantas por defecto: se declara «estimada».
  const TYPE_HEIGHT = Object.freeze({ house: 6.5, detached: 6.5, semidetached_house: 6.5, terrace: 7, residential: 7, yes: 6.5, apartments: 13, school: 8, university: 10,
    commercial: 6, retail: 5, office: 10, industrial: 8, warehouse: 8, church: 12, hospital: 14, hotel: 13, garage: 3, garages: 3, shed: 2.6, hut: 2.6, kiosk: 3, roof: 3, carport: 2.6,
    service: 3, construction: 0, sports_hall: 9, public: 8, civic: 8, government: 9, dormitory: 10, kindergarten: 5 });
  const fail = (reason) => { const e = new Error(reason); e.reason = reason; throw e; };
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const r1 = (v) => Math.round(v * 10) / 10;

  // ── Lectura ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const unescape = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)) : ENT[k.toLowerCase()]);
  const attrs = (s) => { const o = {}; for (const m of String(s).matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) o[m[1]] = unescape(m[2]); for (const m of String(s).matchAll(/([\w:-]+)\s*=\s*'([^']*)'/g)) o[m[1]] = unescape(m[2]); return o; };

  /** Extracto OSM → { nodes: Map(id → [lon, lat]), ways: [{ id, refs, tags }], relations, bounds }. */
  function parseOsm(input) {
    let text = input;
    if (typeof input !== 'string') { if (isObj(input) && Array.isArray(input.elements)) return fromOverpass(input); fail('urban-osm-invalid'); }
    if (new TextEncoder().encode(text).length > LIMITS.bytes) fail('urban-osm-too-large');
    text = text.replace(/^﻿/, '').trim();
    if (text.startsWith('{')) { let json; try { json = JSON.parse(text); } catch { fail('urban-osm-invalid'); } if (!Array.isArray(json.elements)) fail('urban-osm-invalid'); return fromOverpass(json); }
    if (!text.startsWith('<') || !/<osm[\s>]/.test(text)) fail('urban-osm-invalid');
    if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text)) fail('urban-osm-invalid');
    const nodes = new Map(), ways = [];
    let relations = 0, bounds = null;
    const b = text.match(/<bounds\b([^>]*)\/?>/); if (b) { const a = attrs(b[1]); const v = ['minlat', 'minlon', 'maxlat', 'maxlon'].map((k) => Number(a[k])); if (v.every(Number.isFinite)) bounds = { minLat: v[0], minLon: v[1], maxLat: v[2], maxLon: v[3] }; }
    for (const m of text.matchAll(/<node\b([^>]*?)(\/>|>)/g)) {
      const a = attrs(m[1]); const lat = Number(a.lat), lon = Number(a.lon);
      if (a.visible === 'false' || !a.id || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      nodes.set(String(a.id), [lon, lat]); if (nodes.size > LIMITS.nodes) fail('urban-osm-too-large');
    }
    for (const m of text.matchAll(/<way\b([^>]*?)>([\s\S]*?)<\/way>/g)) {
      const a = attrs(m[1]); if (a.visible === 'false' || !a.id) continue;
      const refs = [...m[2].matchAll(/<nd\b[^>]*\bref\s*=\s*["'](\d+)["']/g)].map((x) => x[1]);
      const tags = {}; for (const t of m[2].matchAll(/<tag\b([^>]*?)\/?>/g)) { const ta = attrs(t[1]); if (ta.k !== undefined) tags[ta.k] = ta.v ?? ''; }
      ways.push({ id: String(a.id), refs, tags }); if (ways.length > LIMITS.ways) fail('urban-osm-too-large');
    }
    relations = (text.match(/<relation\b/g) || []).length;
    if (!nodes.size || !ways.length) fail('urban-osm-empty');
    return { nodes, ways, relations, bounds };
  }
  function fromOverpass(json) {
    const nodes = new Map(), ways = []; let relations = 0;
    for (const e of json.elements) {
      if (!isObj(e)) continue;
      if (e.type === 'node' && Number.isFinite(e.lat) && Number.isFinite(e.lon)) { nodes.set(String(e.id), [e.lon, e.lat]); if (nodes.size > LIMITS.nodes) fail('urban-osm-too-large'); }
      else if (e.type === 'way' && Array.isArray(e.nodes)) {
        ways.push({ id: String(e.id), refs: e.nodes.map(String), tags: isObj(e.tags) ? { ...e.tags } : {} });
        // Overpass «out geom»: geometría en línea sin nodos aparte
        if (Array.isArray(e.geometry) && e.geometry.length === e.nodes.length) e.geometry.forEach((g, i) => { if (g && Number.isFinite(g.lat) && Number.isFinite(g.lon)) nodes.set(String(e.nodes[i]), [g.lon, g.lat]); });
        if (ways.length > LIMITS.ways) fail('urban-osm-too-large');
      } else if (e.type === 'relation') relations++;
    }
    if (!nodes.size || !ways.length) fail('urban-osm-empty');
    return { nodes, ways, relations, bounds: null };
  }

  // ── Geometría plana (mm) ─────────────────────────────────────────────────────────────────────────────────────────
  const area2 = (ring) => { let s = 0; for (let i = 0; i < ring.length; i++) { const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length]; s += x0 * y1 - x1 * y0; } return s; };
  const centroid = (ring) => { const n = ring.length; return [ring.reduce((a, p) => a + p[0], 0) / n, ring.reduce((a, p) => a + p[1], 0) / n]; };
  function inside(p, ring) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
  function segX(a, b, c, d) { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); }
  function ringsTouch(A, B) {
    if (A.some((p) => inside(p, B)) || B.some((p) => inside(p, A))) return true;
    for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (segX(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return true;
    return false;
  }
  function nearestOnPolyline(pts, p) {
    let best = { d: Infinity, s: 0, point: pts[0], seg: 0 }, acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, L = Math.sqrt(L2);
      const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0, q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < best.d) best = { d, s: acc + L * t, point: q, seg: i };
      acc += L;
    }
    return best;
  }
  const lengthOf = (pts) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  /** Subpolilínea entre las abscisas s0 < s1 (mm). */
  function slice(pts, s0, s1) {
    const out = []; let acc = 0;
    const at = (i, t) => [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    for (let i = 0; i < pts.length - 1; i++) {
      const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), a = acc, b = acc + L;
      if (b >= s0 && a <= s1 && L > 0) { if (!out.length) out.push(at(i, Math.max(0, (s0 - a) / L))); if (b <= s1) out.push(pts[i + 1].slice()); else { out.push(at(i, (s1 - a) / L)); break; } }
      acc = b;
    }
    return out;
  }

  function heightOf(tags) {
    const num = (v) => { const m = String(v ?? '').replace(',', '.').match(/^\s*(\d+(?:\.\d+)?)\s*(m|metres|meters)?\s*$/i); return m ? Number(m[1]) : NaN; };
    const h = num(tags.height); if (Number.isFinite(h) && h > 0 && h < 400) return { heightM: r1(h), heightSource: 'height' };
    const l = num(tags['building:levels']); if (Number.isFinite(l) && l > 0 && l < 120) return { heightM: r1(l * 3 + (num(tags['roof:levels']) || 0) * 1.5 + 0.5), heightSource: 'levels' };
    const v = TYPE_HEIGHT[tags.building] ?? TYPE_HEIGHT.yes; return { heightM: v, heightSource: 'type-default' };
  }

  /**
   * Prepara el entorno en el marco local de la parcela.
   * @param osm        resultado de parseOsm
   * @param toLocal    (lon, lat) → [xMm, yMm] en el marco local de la parcela (y hacia el sur, como RUBIK)
   * @param parcelRings anillos de la parcela en el mismo marco (mm) — para retirar lo que la ocupa
   * @param centerMm   centro de interés (mm), normalmente el centro de la parcela
   * @param radiusM    radio del entorno (m)
   */
  function build({ osm, toLocal, parcelRings = [], centerMm, radiusM = LIMITS.radiusM.default } = {}) {
    if (!osm || !(osm.nodes instanceof Map) || !Array.isArray(osm.ways) || typeof toLocal !== 'function') fail('urban-input-invalid');
    if (!Array.isArray(centerMm) || !centerMm.every(Number.isFinite)) fail('urban-input-invalid');
    const R = Math.max(LIMITS.radiusM.min, Math.min(LIMITS.radiusM.max, Number(radiusM) || LIMITS.radiusM.default)) * 1000;
    const cache = new Map(), P = (id) => { if (cache.has(id)) return cache.get(id); const ll = osm.nodes.get(id); const v = ll ? toLocal(ll[0], ll[1]) : null; cache.set(id, v && v.every(Number.isFinite) ? v : null); return cache.get(id); };
    const dist = (p) => Math.hypot(p[0] - centerMm[0], p[1] - centerMm[1]);
    const buildings = [], roads = [], barriers = [];
    const counts = { buildings: 0, roads: 0, namedRoads: 0, barriers: 0, heightTagged: 0, heightFromLevels: 0, heightByType: 0, excludedOnParcel: 0, excludedInvalid: 0, outOfRadius: 0, relationsIgnored: osm.relations || 0, construction: 0 };
    for (const w of osm.ways) {
      const t = w.tags || {}, pts = w.refs.map(P);
      if (pts.some((p) => !p)) { if (t.building || t.highway) counts.excludedInvalid++; continue; }
      if (t.building && t.building !== 'no') {
        if (w.refs.length < 4 || w.refs[0] !== w.refs[w.refs.length - 1]) { counts.excludedInvalid++; continue; }
        let ring = pts.slice(0, -1); if (Math.abs(area2(ring)) < 2 * 4e6) { counts.excludedInvalid++; continue; } // < 4 m²
        if (area2(ring) < 0) ring = ring.reverse();
        const c = centroid(ring); if (dist(c) > R) { counts.outOfRadius++; continue; }
        if (parcelRings.some((pr) => pr.length >= 3 && ringsTouch(ring, pr))) { counts.excludedOnParcel++; continue; }
        const h = heightOf(t); if (h.heightM <= 0) { counts.construction++; continue; }
        counts[h.heightSource === 'height' ? 'heightTagged' : h.heightSource === 'levels' ? 'heightFromLevels' : 'heightByType']++;
        buildings.push({ id: 'w' + w.id, kind: t.building, ring: ring.map((p) => [Math.round(p[0]), Math.round(p[1])]), ...h });
      } else if (t.highway && ROAD_WIDTH[t.highway] !== undefined && t.area !== 'yes' && !/^(proposed|construction)$/.test(t.highway)) {
        if (!pts.some((p) => dist(p) <= R * 1.15)) { counts.outOfRadius++; continue; }
        const lanes = Number(t.lanes), width = Number(String(t.width || '').replace(',', '.'));
        const widthM = Number.isFinite(width) && width > 1 && width < 60 ? width : Number.isFinite(lanes) && lanes > 0 && lanes < 12 && ROAD_WIDTH[t.highway] >= 6 ? Math.max(ROAD_WIDTH[t.highway], lanes * 3.2) : ROAD_WIDTH[t.highway];
        roads.push({ id: 'w' + w.id, name: typeof t.name === 'string' && t.name.trim() ? t.name.trim().slice(0, 120) : null, highway: t.highway, widthM: r1(widthM), widthSource: Number.isFinite(width) && width > 1 ? 'width' : 'class-estimate',
          bridge: t.bridge === 'yes' || undefined, tunnel: t.tunnel === 'yes' || undefined, refs: w.refs.slice(), points: pts.map((p) => [Math.round(p[0]), Math.round(p[1])]) });
      } else if (t.barrier && BARRIER_HEIGHT[t.barrier] !== undefined) {
        if (!pts.some((p) => dist(p) <= R)) continue;
        // lo que está dentro de la parcela o la cruza no se conserva (el proyecto la ocupa)
        if (parcelRings.some((pr) => pr.length >= 3 && (pts.some((p) => inside(p, pr)) || pts.slice(1).some((p, i) => pr.some((q, j) => segX(pts[i], p, q, pr[(j + 1) % pr.length])))))) { counts.excludedOnParcel++; continue; }
        barriers.push({ id: 'w' + w.id, kind: t.barrier, heightM: Number(String(t.height || '').replace(',', '.')) > 0 ? r1(Number(String(t.height).replace(',', '.'))) : BARRIER_HEIGHT[t.barrier], points: pts.map((p) => [Math.round(p[0]), Math.round(p[1])]) });
      }
    }
    if (buildings.length > LIMITS.buildings) buildings.sort((a, b) => dist(centroid(a.ring)) - dist(centroid(b.ring))).length = LIMITS.buildings;
    if (roads.length > LIMITS.roads) roads.length = LIMITS.roads;
    if (barriers.length > LIMITS.barriers) barriers.length = LIMITS.barriers;
    counts.buildings = buildings.length; counts.roads = roads.length; counts.namedRoads = roads.filter((r) => r.name).length; counts.barriers = barriers.length;
    return { radiusM: R / 1000, centerMm: centerMm.slice(), buildings, roads, barriers, counts };
  }

  /** Une los tramos con el mismo nombre en cadenas continuas (por nodos compartidos en los extremos). */
  function chains(roads, name) {
    const parts = roads.filter((r) => r.name === name && ACCESS_CLASSES.includes(r.highway) && r.refs.length >= 2).map((r) => ({ ids: [r.id], refs: r.refs.slice(), pts: r.points.map((p) => p.slice()), highway: r.highway }));
    let merged = true;
    while (merged) {
      merged = false;
      outer: for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i], b = parts[j], ae = a.refs.at(-1), as = a.refs[0], be = b.refs.at(-1), bs = b.refs[0];
        let joined = null;
        if (ae === bs) joined = { refs: a.refs.concat(b.refs.slice(1)), pts: a.pts.concat(b.pts.slice(1)) };
        else if (ae === be) joined = { refs: a.refs.concat(b.refs.slice(0, -1).reverse()), pts: a.pts.concat(b.pts.slice(0, -1).reverse()) };
        else if (as === be) joined = { refs: b.refs.concat(a.refs.slice(1)), pts: b.pts.concat(a.pts.slice(1)) };
        else if (as === bs) joined = { refs: b.refs.slice().reverse().concat(a.refs.slice(1)), pts: b.pts.slice().reverse().concat(a.pts.slice(1)) };
        if (joined && joined.refs[0] !== joined.refs.at(-1)) { parts[i] = { ids: a.ids.concat(b.ids), highway: a.highway, ...joined }; parts.splice(j, 1); merged = true; break outer; }
      }
    }
    return parts;
  }

  /** Calles con nombre candidatas para el acceso, de la más cercana a la más lejana (≤ LIMITS.accessMaxM). */
  function streets(urban, targetMm) {
    const names = [...new Set((urban?.roads || []).filter((r) => r.name && ACCESS_CLASSES.includes(r.highway)).map((r) => r.name))];
    const out = [];
    for (const name of names) {
      let best = null;
      for (const c of chains(urban.roads, name)) { const n = nearestOnPolyline(c.pts, targetMm); if (!best || n.d < best.d) best = { ...n, highway: c.highway }; }
      if (best && best.d <= LIMITS.accessMaxM * 1000) out.push({ name, highway: best.highway, distanceM: r1(best.d / 1000) });
    }
    return out.sort((a, b) => a.distanceM - b.distanceM || (a.name < b.name ? -1 : 1));
  }

  /**
   * Recorrido de llegada por la calle elegida hasta el punto más cercano a la parcela.
   * @returns { streetName, highway, wayIds, streetPointMm, pathMm (de la entrada al punto de acceso), lengthM, distanceM, reverse, short }
   */
  function access(urban, name, targetMm, { reverse = false, lengthM = LIMITS.approachM } = {}) {
    let best = null;
    for (const c of chains(urban?.roads || [], name)) { const n = nearestOnPolyline(c.pts, targetMm); if (!best || n.d < best.n.d) best = { c, n }; }
    if (!best) return null;
    const { c, n } = best, total = lengthOf(c.pts), L = lengthM * 1000;
    // Por defecto se llega desde el lado con más calle disponible; «reverse» llega desde el otro extremo.
    const before = n.s, after = total - n.s, fromStart = reverse ? before < after : before >= after;
    let path = fromStart ? slice(c.pts, Math.max(0, n.s - L), n.s) : slice(c.pts, n.s, Math.min(total, n.s + L)).reverse();
    path = path.filter((p, i) => i === 0 || Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) > 1);
    if (path.length < 2) return null;
    const len = lengthOf(path), end = path.at(-1), prev = path.at(-2), dl = Math.hypot(end[0] - prev[0], end[1] - prev[1]) || 1;
    return { streetName: name, highway: c.highway, wayIds: c.ids.slice(), streetPointMm: [Math.round(n.point[0]), Math.round(n.point[1])], pathMm: path.map((p) => [Math.round(p[0]), Math.round(p[1])]),
      directionMm: [r1((end[0] - prev[0]) / dl * 1000) / 1000, r1((end[1] - prev[1]) / dl * 1000) / 1000], lengthM: r1(len / 1000), distanceM: r1(n.d / 1000), reverse: !!reverse, short: len < 25000 };
  }

  // ── Metadatos persistentes (extensión del proyecto, sin cambiar el esquema) ──────────────────────────────────────────
  // Huella de la parcela (FNV-1a de 32 bits): identifica a cuál pertenece el entorno sin copiar la referencia catastral en la extensión.
  const parcelKey = (parcel) => { if (!parcel) return null; let h = 0x811c9dc5; for (const ch of [parcel.reference, parcel.sourceCrs, parcel.frame?.originX, parcel.frame?.originY].join('|')) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return 'p' + h.toString(16).padStart(8, '0'); };
  function toExtension({ parcel, radiusM, extent, sources, counts, access: acc }) {
    if (!parcel) fail('urban-requires-parcel');
    const src = (s) => s ? { providerId: s.providerId, sourceName: s.sourceName, retrievedAt: s.retrievedAt, attribution: s.attribution, license: s.license ? { status: s.license.status, name: s.license.name, url: s.license.url } : undefined } : null;
    // revisionNeutral: contexto de presentación; no cambia la revisión del proyecto ni deja obsoleta la Historia del cambio (P10).
    return { version: VERSION, revisionNeutral: true, parcelKey: parcelKey(parcel), radiusM, extent: extent ? { minX: extent.minX, minY: extent.minY, maxX: extent.maxX, maxY: extent.maxY } : null,
      sources: { osm: src(sources?.osm), orthophoto: src(sources?.orthophoto), terrain: src(sources?.terrain) },
      counts: counts ? { buildings: counts.buildings, roads: counts.roads, namedRoads: counts.namedRoads, barriers: counts.barriers, heightTagged: counts.heightTagged, heightFromLevels: counts.heightFromLevels, heightByType: counts.heightByType, excludedOnParcel: counts.excludedOnParcel } : null,
      access: acc ? { streetName: acc.streetName, reverse: !!acc.reverse, source: acc.source || 'osm' } : null };
  }
  /** Lee la extensión; `stale` si pertenece a otra parcela. */
  function fromProject(project) {
    const ext = project?.extensions?.[KEY];
    if (!isObj(ext) || ext.version !== VERSION) return null;
    return { ...ext, stale: ext.parcelKey !== parcelKey(project?.site?.parcel) };
  }
  /** Extensión ampliada alrededor de la parcela (CRS de origen, m). */
  function extentAround(parcel, radiusM) {
    const pts = (parcel?.sourceGeometry?.polygons || []).flatMap((p) => p.rings.flat()); if (!pts.length) fail('urban-requires-parcel');
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const r = Math.max(LIMITS.radiusM.min, Math.min(LIMITS.radiusM.max, Number(radiusM) || LIMITS.radiusM.default));
    const f = (v) => Math.round(v * 100) / 100;
    return { minX: f(cx - r), minY: f(cy - r), maxX: f(cx + r), maxY: f(cy + r), centerX: cx, centerY: cy, radiusM: r };
  }
  /** Fuente OSM con la licencia ODbL (verificada con atribución) para la política de exportación existente. */
  function osmSource({ providerId = 'osm', sourceName = 'OpenStreetMap', retrievedAt = null } = {}) {
    return { providerId, type: 'official-source', sourceName, retrievedAt, attribution: ATTRIBUTION, license: { ...LICENSE } };
  }
  return { KEY, VERSION, LIMITS, ATTRIBUTION, LICENSE, ROAD_WIDTH, ACCESS_CLASSES, parseOsm, build, streets, access, chains, heightOf, parcelKey, toExtension, fromProject, extentAround, osmSource,
    _geom: { inside, ringsTouch, nearestOnPolyline, slice, lengthOf, area2 } };
});
