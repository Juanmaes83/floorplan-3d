(function (root) {
  'use strict';

  // SCULPT 1.1. Door, stair and bedroom references adapted from validate_layout.py
  // Juanmaes83/floorplan-to-3d-house@1ec97dc01f997dfd99ebf607ab4e7186f7a6c5d2 (MIT).
  const node = typeof module === 'object';
  const Core = node ? require('./project-core.js') : root.FloorPlanCore;
  const Surface = node ? require('./surface-core.js') : root.FloorPlanSurfaceMetrics;
  const Parcel = node ? require('./parcel-core.js') : root.FloorPlanParcelCore;
  const Territory = node ? require('./territory-integration-core.js') : root.FloorPlanTerritoryIntegration;
  const Ceiling = node ? require('./r02a-ceiling-contract.js') : root.RubikCeilingContract;
  const Tracing = node ? require('./tracing-core.js') : root.FloorPlanTracing;
  // SCULPT AL-01/AL-02: reglas de puertas y huecos adaptadas de ArchLang (MIT, Chan Meng), ver plan-rules-openings.js.
  const RulesCore = node ? require('./plan-rules-core.js') : root.FloorPlanRulesCore;
  const Openings = node ? require('./plan-rules-openings.js') : root.FloorPlanRulesOpenings;
  // SCULPT AL-03: mobiliario y holguras, mismas reglas de atribución (plan-rules-furniture.js).
  const Furniture = node ? require('./plan-rules-furniture.js') : root.FloorPlanRulesFurniture;
  // SCULPT AL-04: estancias y cerramiento (plan-rules-rooms.js); la huella y el hueco de cada escalera cuentan como suelo asignado.
  const RoomsRules = node ? require('./plan-rules-rooms.js') : root.FloorPlanRulesRooms;
  // SCULPT AL-05: circulación, accesos y privacidad (plan-rules-circulation.js); un edificio se mide entero, con sus escaleras.
  const Circulation = node ? require('./plan-rules-circulation.js') : root.FloorPlanRulesCirculation;
  const stairZones = (building, level) => {
    const B = node ? require('./building-core.js') : root.FloorPlanBuilding;
    return building && B && level?.offsetMm ? B.stairZonesOf(building, level).map(z => z.polygon) : [];
  };
  const DOOR_CLEARANCE_ORIGIN = Object.freeze({ ...RulesCore.DONOR, code: 'W_DOOR_CLEARANCE', file: 'src/lint/rules/doors.ts' });

  const edges = ring => ring.map((point, i) => [point, ring[(i + 1) % ring.length]]);
  function inside(point, ring) {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) {
        hit = !hit;
      }
    }
    return hit;
  }
  const contains = (point, polygon) => inside(point, polygon[0]) && polygon.slice(1).every(ring => !inside(point, ring));

  function segmentDistance(a, b, c, d) {
    const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
    return Math.min(Tracing.segmentPoint(a, c, d).distance, Tracing.segmentPoint(b, c, d).distance,
      Tracing.segmentPoint(c, a, b).distance, Tracing.segmentPoint(d, a, b).distance);
  }

  function footprintSetback(project, site, referenceMm) {
    if (!Number.isFinite(referenceMm) || referenceMm < 0) return { status: 'insufficient-data', reason: 'setback-reference' };
    if (!site?.parcel || !site.buildingPlacement) return { status: 'insufficient-data', reason: 'parcel-placement' };
    const polygons = Parcel.toLocalGeometry(site.parcel).polygons.map(p => p.rings.map(r => r.map(([x, y]) => ({ x, y }))));
    const walls = project.walls.filter(w => w.status !== 'demolished').map(w => Core.wallRect(w).poly.map(([x, y]) => ({ x, y })));
    const roomFootprints = project.rooms.filter(r => !['balcony', 'terrace'].includes(Core.roomFamily(r))).map(r => r.polygon);
    const footprint = [...walls, ...roomFootprints];
    if (!footprint.length) return { status: 'insufficient-data', reason: 'footprint' };
    let measuredMm = Infinity;
    for (const part of footprint) {
      const ring = part.map(point => Territory.modelToParcel(site, point));
      const polygon = polygons.find(p => ring.every(point => contains(point, p)));
      if (!polygon) return { status: 'review', reason: 'outside-parcel', measuredMm: null, referenceMm };
      for (const [a, b] of edges(ring)) {
        for (const boundary of polygon) {
          for (const [c, d] of edges(boundary)) {
            measuredMm = Math.min(measuredMm, segmentDistance(a, b, c, d));
          }
        }
      }
      if (polygon.slice(1).some(hole => inside(hole[0], ring))) measuredMm = 0;
    }
    if (measuredMm < 0.001) return { status: 'review', reason: 'parcel-boundary-contact', measuredMm: 0, referenceMm };
    return { status: measuredMm < referenceMm ? 'review' : 'within-reference', measuredMm, referenceMm };
  }

  function inspectPlan(source, { setbackMm, profile = RulesCore.DEFAULT_PROFILE } = {}) {
    const building = Array.isArray(source.levels);
    const levels = building ? source.levels : [{ id: null, project: source }];
    const findings = [], rules = [], rulesSkipped = [];
    const circulation = building ? Circulation.checkBuilding(source, { profile }) : null;
    function check(kind, id, levelId, value, reference, unit) {
      if (Number.isFinite(value) && value >= reference) return;
      findings.push({
        kind, id, levelId, reference, unit, measured: Number.isFinite(value) ? value : null,
        status: Number.isFinite(value) ? 'review' : 'insufficient-data',
        ...(kind === 'door-opening-width' ? { origin: DOOR_CLEARANCE_ORIGIN } : {})
      });
    }
    for (const { id, project } of levels) {
      const opened = Openings.check(project, { profile, levelId: id });
      rules.push(...opened.findings);
      rulesSkipped.push(...opened.skipped.map(s => ({ ...s, family: 'openings', levelId: id })));
      const furnished = Furniture.check(project, { profile, levelId: id });
      rules.push(...furnished.findings);
      rulesSkipped.push(...furnished.skipped.map(s => ({ ...s, family: 'furniture', levelId: id })));
      const enclosed = RoomsRules.check(project, { profile, levelId: id, stairZones: building ? stairZones(source, source.levels.find(l => l.id === id)) : [] });
      rules.push(...enclosed.findings);
      rulesSkipped.push(...enclosed.skipped.map(s => ({ ...s, family: 'rooms', levelId: id })));
      const walked = building ? circulation.get(id) : Circulation.check(project, { profile, levelId: id });
      rules.push(...walked.findings);
      rulesSkipped.push(...walked.skipped.map(s => ({ ...s, family: 'circulation', levelId: id })));
      const hasValidCeiling = Ceiling.validateExtension(project).ok;
      const activeWalls = new Set(project.walls.filter(wall => wall.status !== 'demolished').map(wall => wall.id));
      for (const opening of project.openings) {
        if (!activeWalls.has(opening.wallId)) continue;
        if (['door', 'sliding-door'].includes(opening.kind)) {
          check('door-opening-width', opening.id, id, opening.widthMm, opening.isEntrance ? 900 : 700, 'mm');
        }
        if (['door', 'sliding-door', 'opening'].includes(opening.kind)) {
          check('passage-opening-height', opening.id, id, opening.heightMm, 2100, 'mm');
        }
      }
      for (const room of project.rooms) {
        if (!['balcony', 'terrace'].includes(Core.roomFamily(room))) {
          const vertical = hasValidCeiling ? Ceiling.verticalFor(project, room.id) : null;
          check('declared-room-height', room.id, id, vertical?.clearHeightMm, 2100, 'mm');
        }
        if (Core.roomFamily(room) === 'bedroom' && room.countsTowardArea !== false) {
          check('bedroom-area', room.id, id, Surface.polygonAreaM2(room.polygon), 9, 'm²');
        }
      }
    }
    for (const stair of building ? source.stairs : []) {
      check('stair-width', stair.id, stair.fromLevelId, stair.widthMm, 900, 'mm');
      findings.push({ kind: 'stair-headroom', id: stair.id, levelId: stair.fromLevelId,
        status: 'insufficient-data', reason: 'requires-overhead-obstacle-profile' });
    }
    return { status: 'indicative', findings, rules, rulesSkipped, profile, surfaces: Surface.home(source),
      setback: footprintSetback(levels[0].project, source.site, setbackMm) };
  }

  const api = { inspectPlan };
  if (node) module.exports = api;
  else root.FloorPlanValidation = api;
})(globalThis);
