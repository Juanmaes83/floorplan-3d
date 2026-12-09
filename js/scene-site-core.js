/* Película · «Desde el paisaje» · entorno para la «Escena para Blender» (rama claude/pelicula-efectos, fuera de #324).
 *
 * Puro (sin red, sin DOM): convierte el entorno YA cargado en RUBIK (terreno MDT05 y ortofoto PNOA de la sesión) a un documento
 * `rubik-entorno.json` en las coordenadas del PLANO del proyecto (mm) y cotas del modelo (m), usando las transformaciones de
 * emplazamiento existentes (FloorPlanTerritoryIntegration: parcela-local ↔ modelo, giro al norte y cota cero del modelo).
 *
 * Reglas:
 *  - Cada capa pasa por la política existente (FloorPlanTerritoryExportPolicy.layer): solo se exporta si su licencia es
 *    «verified» con atribución (o «not-applicable»). La atribución obligatoria viaja en el documento (y el informe/vídeo la repite).
 *  - La PARCELA catastral (licencia «restricted») NUNCA se exporta: sirve para comprobar el emplazamiento dentro de RUBIK.
 *  - Sin emplazamiento (sin parcela o sin colocación del edificio) el resultado es `status:'absent'` y el ZIP no cambia.
 *  - Si falta un dato imprescindible, `status:'incomplete'` con la lista `missing` (Entregar lo muestra).
 * Entorno urbano (opcional, 1.1.0): con `urban` (FloorPlanUrbanContext + ortofoto y terreno AMPLIADOS de la sesión) el documento
 * lleva además edificios vecinos, calles, muros/vallas y el ACCESO elegido, todo en el plano del modelo; sin `urban`, el
 * documento es exactamente el 1.0.0 de siempre (mismo terreno y ortofoto de la parcela).
 * UMD: window.FloorPlanSceneSite / module.exports. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.FloorPlanSceneSite = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const FORMAT = 'rubik-sota.scene-site', VERSION = '1.0.0', URBAN_VERSION = '1.1.0', FILE = 'rubik-entorno.json', ORTHO = 'rubik-ortofoto.jpg';
  const req = (name, path) => (typeof module === 'object' && module.exports) ? require(path) : root[name];
  const Terrain = () => req('FloorPlanTerrainCore', './terrain-core.js');
  const Territory = () => req('FloorPlanTerritoryIntegration', './territory-integration-core.js');
  const Policy = () => req('FloorPlanTerritoryExportPolicy', './territory-export-policy.js');
  const r3 = v => Math.round(v * 1000) / 1000;

  // Keep the published dataset credit, not an identifier or request URL for this site.
  function layerCredit({ providerId, type, sourceName, retrievedAt, version, edition, attribution, license } = {}) {
    return { providerId, type, sourceName, retrievedAt, version, edition, attribution, license };
  }

  /** Qué falta para exportar el entorno (lista vacía = completo). */
  function missing(site, session, urban) {
    const out = [];
    if (!site || !site.parcel) return ['parcel'];
    if (!site.buildingPlacement || !site.buildingPlacement.horizontal) out.push('buildingPlacement.horizontal');
    if (!site.buildingPlacement || !site.buildingPlacement.vertical) out.push('buildingPlacement.vertical');
    if (!Number.isFinite(site.northOffsetDeg)) out.push('northOffsetDeg');
    // Con entorno urbano, el terreno y la ortofoto AMPLIADOS del entorno sustituyen a los de la parcela (misma fuente, más superficie).
    if (urban) {
      if (!(urban.terrain && urban.terrain.grid)) out.push('urban.terrain');
      if (!(urban.orthophoto && urban.orthophoto.bytes)) out.push('urban.orthophoto');
      if (!urban.model) out.push('urban.model');
      return out;
    }
    if (!site.terrain) out.push('terrain'); else if (!(session && session.terrain && session.terrain.grid)) out.push('terrain.session');
    if (!site.orthophoto) out.push('orthophoto'); else if (!(session && session.orthophoto && session.orthophoto.bytes)) out.push('orthophoto.session');
    return out;
  }

  /**
   * @param site     project.site (parcel, terrain, orthophoto, buildingPlacement, northOffsetDeg)
   * @param session  { terrain:{grid}, orthophoto:{bytes:Uint8Array} } (activos de sesión: FloorPlanTerritorySession)
   * @returns {status:'absent'} | {status:'incomplete', missing:[…]} | {status:'ready', doc, files:Map}
   */
  function build({ site, session, urban } = {}) {
    if (!site || !site.parcel) return { status: 'absent' };
    const miss = missing(site, session, urban);
    const T = Territory(), P = Policy(), frame = site.parcel.frame;
    // Capas de origen: las de la parcela o, con entorno urbano, las ampliadas del entorno (misma política de licencias).
    const terrainSrc = urban ? urban.terrain && urban.terrain.source : site.terrain && site.terrain.source;
    const orthoSrc = urban ? urban.orthophoto && urban.orthophoto.source : site.orthophoto && site.orthophoto.source;
    const layers = {
      parcel: { exported: false, reason: 'restricted-geometry-stays-in-rubik', policy: P.layer(site.parcel.source, true) },
      terrain: { policy: P.layer(terrainSrc, urban ? !!(urban.terrain && urban.terrain.grid) : !!(session && session.terrain)) },
      orthophoto: { policy: P.layer(orthoSrc, urban ? !!(urban.orthophoto && urban.orthophoto.bytes) : !!(session && session.orthophoto)) },
    };
    if (urban) layers.urban = { policy: P.layer(urban.source, !!urban.model) };
    for (const k of ['terrain', 'orthophoto']) if ((urban || site[k]) && layers[k].policy.reason !== 'not-loaded' && !layers[k].policy.canExport && !miss.includes(k + '.session')) miss.push(k + '.licence:' + layers[k].policy.reason);
    if (urban && urban.model && !layers.urban.policy.canExport) miss.push('urban.licence:' + layers.urban.policy.reason);
    if (miss.length) return { status: 'incomplete', missing: miss, layers };
    const grid = urban ? urban.terrain.grid : session.terrain.grid, orthoBytes = urban ? urban.orthophoto.bytes : session.orthophoto.bytes;
    const ortho = urban ? urban.orthophoto : site.orthophoto, terrainMeta = urban ? urban.terrain : site.terrain;
    // Terreno: superficie derivada por RUBIK (parcela-local, mm) → plano del modelo (mm) y cota del modelo (m).
    const surf = Terrain().deriveSurface(grid, frame);
    const vertices = surf.vertices.map(v => {
      const m = T.parcelToModel(site, { x: v.xMm, y: v.yMm });
      return v.elevationM === null ? null : [r3(m.x), r3(m.y), r3(T.elevationToModel(site, v.elevationM))];
    });
    // Ortofoto: UV de cada vértice del terreno en su extensión (misma fórmula que el visor: FloorPlanTerritoryIntegration.uv);
    // las esquinas de la extensión pasan también al plano del modelo (evidencia de alineación).
    const e = ortho.extent, uvs = surf.vertices.map(v => { const q = T.uv(e, v.sourceX, v.sourceY); return [r3(q.u), r3(q.v)]; }), corner = (x, y) => { const l = T.sourceToLocal(frame, x, y), m = T.parcelToModel(site, l); return [r3(m.x), r3(m.y)]; };
    const attributions = P.attributions([layers.terrain.policy, layers.orthophoto.policy].concat(urban ? [layers.urban.policy] : []));
    const { horizontal, vertical } = site.buildingPlacement;
    const doc = {
      format: FORMAT, version: VERSION, units: { plan: 'mm (RUBIK plan, same frame as rubik-estancias.json)', elevation: 'm above the model zero (ground floor finished level)' },
      placement: { northOffsetDeg: site.northOffsetDeg, horizontal,
        vertical: { verticalReference: vertical.verticalReference, source: { type: vertical.source.type } },
        meaning: 'site geometry is relative to the project plan and model zero; the cadastral parcel and absolute coordinates are not exported' },
      terrain: { source: layerCredit(terrainMeta.source), product: terrainMeta.productName || null, resolutionM: terrainMeta.resolutionM || null,
        verticalReference: 'orthometric', cols: grid.cols, rows: grid.rows, vertices, uv: uvs, uvConvention: 'u east, v south (0,0 = north-west corner of the orthophoto)', triangles: surf.triangles,
        coverage: urban ? 'urban-context' : 'parcel' },
      orthophoto: { file: ORTHO, source: layerCredit(ortho.source), mediaType: 'image/jpeg', widthPx: ortho.widthPx, heightPx: ortho.heightPx,
        cornersPlanMm: { nw: corner(e.minX, e.maxY), ne: corner(e.maxX, e.maxY), se: corner(e.maxX, e.minY), sw: corner(e.minX, e.minY) } },
      parcel: { exported: false, reference: null, reason: 'Catastro INSPIRE CP licence is restricted: the geometry is used inside RUBIK to check the site and is not distributed' },
      attributions, layers: { parcel: layers.parcel.policy, terrain: layers.terrain.policy, orthophoto: layers.orthophoto.policy },
    };
    if (urban) {
      doc.version = URBAN_VERSION; doc.layers.urban = layers.urban.policy;
      Object.assign(doc, urbanSection(site, urban, e));
    }
    const bytes = new TextEncoder().encode(JSON.stringify(doc) + '\n');
    return { status: 'ready', doc, files: new Map([[FILE, bytes], [ORTHO, orthoBytes]]) };
  }

  /** Entorno urbano en el PLANO del modelo (mm): edificios con altura y procedencia, calles, muros/vallas y el ACCESO elegido.
   *  Las cubiertas de los edificios llevan las UV de la ortofoto (se ven con su color real desde el aire). */
  function urbanSection(site, urban, e) {
    const T = Territory(), frame = site.parcel.frame, m = urban.model;
    const plan = ([x, y]) => { const q = T.parcelToModel(site, { x, y }); return [Math.round(q.x), Math.round(q.y)]; };
    const uvOf = ([x, y]) => { const s = T.localToSource(frame, { x, y }), q = T.uv(e, s.x, s.y); return [r3(q.u), r3(q.v)]; };
    const heights = { height: 0, levels: 0, 'type-default': 0 };
    const buildings = m.buildings.map((b) => { heights[b.heightSource]++; return { id: b.id, kind: b.kind, heightM: b.heightM, heightSource: b.heightSource, ringPlanMm: b.ring.map(plan), roofUv: b.ring.map(uvOf) }; });
    const roads = m.roads.map((r) => ({ id: r.id, name: r.name, highway: r.highway, widthM: r.widthM, widthSource: r.widthSource, bridge: r.bridge || undefined, tunnel: r.tunnel || undefined, pathPlanMm: r.points.map(plan) }));
    const barriers = (m.barriers || []).map((b) => ({ id: b.id, kind: b.kind, heightM: b.heightM, pathPlanMm: b.points.map(plan) }));
    const a = urban.access;
    const access = a ? { streetName: a.streetName, highway: a.highway, wayIds: a.wayIds, streetPointPlanMm: plan(a.streetPointMm), pathPlanMm: a.pathMm.map(plan), lengthM: a.lengthM, distanceToSiteM: a.distanceM,
      roadWidthM: (m.roads.find((r) => a.wayIds.includes(r.id)) || {}).widthM || null, reverse: !!a.reverse, short: !!a.short, source: a.source || 'osm' } : null;
    return {
      urban: { source: layerCredit(urban.source), radiusM: m.radiusM, buildings, roads, barriers,
        counts: { buildings: buildings.length, roads: roads.length, barriers: barriers.length, heights, excludedOnParcel: m.counts.excludedOnParcel, relationsIgnored: m.counts.relationsIgnored },
        meaning: 'OpenStreetMap context around the parcel: neighbouring buildings (height from the «height» tag, from levels × 3 m or a declared default by type), road centrelines with an indicative width by class, and walls/fences. OSM buildings touching the parcel are removed: the project occupies it.' },
      access,
    };
  }
  return { FORMAT, VERSION, URBAN_VERSION, FILE, ORTHO, missing, build };
});
