/* BP-DP PREMIUM · MODELO DE COMPONENTES (UMD, puro). Común a Blueprint y Despiece.
 *
 * A partir de un paquete de escena (real de RUBIK o sintético) construye:
 *   componentes = piezas explicables con identidad (id canónico), sistema constructivo, nivel, mallas y límites;
 *   sistemas    = capas seleccionables, en orden constructivo, con disponibilidad (presente / no modelado);
 *   ausencias   = lo que el proyecto NO modela (se declara, nunca se dibuja ni se inventa).
 * Regla de identidad (lección G1): la clave de pieza es «sistema:entidad»; una estancia aporta su suelo y su techo como
 * dos piezas distintas de la misma entidad. Una malla nunca se cuenta como componente.
 */
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.BpdpModel = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const tx = (es, en) => typeof FloorPlanText === 'function' ? FloorPlanText(es, en) : es;
  // Sistemas en orden constructivo (abajo → arriba, estructura → acabados). `fixed`: referencia del montaje.
  const SYSTEMS = [
    { id: 'foundation', get label() { return tx('Cimentación', 'Foundations'); }, fixed: true },
    { id: 'floors', get label() { return tx('Suelos de estancias', 'Room floors'); }, fixed: true },
    { id: 'slab', get label() { return tx('Soleras y forjados', 'Ground and floor slabs'); } },
    { id: 'stairs', get label() { return tx('Escaleras', 'Stairs'); } },
    { id: 'structure', get label() { return tx('Estructura (pilares y vigas)', 'Structure (columns and beams)'); } },
    { id: 'walls', get label() { return tx('Muros', 'Walls'); } },
    { id: 'envelope', get label() { return tx('Cerramientos', 'Envelope'); } },
    { id: 'partitions', get label() { return tx('Particiones', 'Partitions'); } },
    { id: 'openings', get label() { return tx('Carpinterías y huecos', 'Doors and windows'); } },
    { id: 'ceilings', get label() { return tx('Techos', 'Ceilings'); } },
    { id: 'fixtures', get label() { return tx('Luminarias', 'Lights'); } },
    { id: 'roof-structure', get label() { return tx('Estructura de cubierta', 'Roof structure'); } },
    { id: 'roof', get label() { return tx('Faldones de cubierta', 'Roof slopes'); } },
    { id: 'roof-finish', get label() { return tx('Cobertura de cubierta', 'Roof covering'); } },
    { id: 'finishes', get label() { return tx('Acabados de suelo', 'Floor finishes'); } },
    { id: 'furniture', get label() { return tx('Mobiliario', 'Furniture'); } }];
  const SYS = Object.fromEntries(SYSTEMS.map((s, i) => [s.id, Object.assign(s, { order: i })]));
  // Lo que un proyecto de RUBIK no modela hoy: se declara Desconocido / No modelado.
  const NOT_MODELLED_REAL = [
    { id: 'foundation', get label() { return tx('Cimentación', 'Foundations'); }, get reason() { return tx('El proyecto de RUBIK no modela cimentación.', 'The RUBIK project does not model foundations.'); } },
    { id: 'structure', get label() { return tx('Pilares y vigas', 'Columns and beams'); }, get reason() { return tx('No hay elementos estructurales modelados; el tipo de muro es un dato de plantilla sin declarar.', 'No structural elements are modelled; the wall type is an undeclared template value.'); } },
    { id: 'slab', get label() { return tx('Forjados y soleras', 'Floor and ground slabs'); }, get reason() { return tx('No hay forjados modelados; los «suelos» son superficies de estancia.', 'No slabs are modelled; the “floors” are room surfaces.'); } },
    { id: 'roof', get label() { return tx('Cubierta', 'Roof'); }, get reason() { return tx('El proyecto no tiene cubierta modelada.', 'The project has no modelled roof.'); } },
    { id: 'services', get label() { return tx('Instalaciones', 'Building services'); }, get reason() { return tx('No hay instalaciones modeladas.', 'No building services are modelled.'); } },
    { id: 'layers', get label() { return tx('Capas de muro', 'Wall layers'); }, get reason() { return tx('Los muros son volúmenes con espesor, sin capas constructivas.', 'Walls are volumes with thickness, without construction layers.'); } }];
  const NOT_MODELLED_SYN = [
    { id: 'stairs', get label() { return tx('Escalera', 'Staircase'); }, get reason() { return tx('La escena sintética no incluye escalera.', 'The synthetic scene does not include a staircase.'); } },
    { id: 'services', get label() { return tx('Instalaciones', 'Building services'); }, get reason() { return tx('La escena sintética no incluye instalaciones.', 'The synthetic scene does not include building services.'); } },
    { id: 'layers', get label() { return tx('Capas de cerramiento', 'Envelope layers'); }, get reason() { return tx('Los cerramientos sintéticos son volúmenes monolíticos.', 'The synthetic envelope is made of solid volumes.'); } }];
  const ROLE_SYS_REAL = { room: 'floors', stair: 'stairs', wall: 'walls', opening: 'openings', 'opening-leaf': 'openings', ceiling: 'ceilings', fixture: 'fixtures', object: 'furniture' };
  const OPENING = { get door() { return tx('Puerta', 'Door'); }, get 'sliding-door'() { return tx('Puerta corredera', 'Sliding door'); }, get window() { return tx('Ventana', 'Window'); }, get void() { return tx('Hueco de paso', 'Doorway'); } };
  const union = (a, b) => { for (let i = 0; i < 3; i++) { a.min[i] = Math.min(a.min[i], b.min[i]); a.max[i] = Math.max(a.max[i], b.max[i]); } return a; };
  const empty = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });

  function build(pkg) {
    if (!pkg || !Array.isArray(pkg.meshes) || !pkg.project) throw Error(tx('model: paquete de escena inválido', 'model: invalid scene package'));
    const synthetic = pkg.scenario === 'synthetic';
    const P = pkg.project, byId = new Map();
    for (const k of ['walls', 'openings', 'rooms', 'objects']) for (const e of P[k] || []) byId.set(e.id, { ...e, _kind: k });
    const names = pkg.displayNames || {};
    const comps = new Map(), unclassified = [];
    pkg.meshes.forEach((m, i) => {
      const role = m.entity && m.entity.role, id = m.entity && m.entity.id || null;
      const meta = synthetic && id ? pkg.components[id] : null;
      const sys = synthetic ? (meta ? meta.system : null) : ROLE_SYS_REAL[role];
      if (!sys || !SYS[sys]) { unclassified.push(i); return; }
      const key = `${sys}:${id || 'aux-' + role}`;
      let c = comps.get(key);
      if (!c) { const canon = id ? byId.get(id) || (role === 'stair' ? { id, _kind: 'stairs' } : null) : null; // la escalera es del edificio, no de la planta
        c = { key, entityId: id, system: sys, roles: new Set(), meshIdx: [], bounds: empty(), level: meta ? meta.level : (m.level || null),
          canonical: !!canon || !!meta, synthetic, auxiliary: !(canon || meta), meta: meta || null, entity: canon || null };
        comps.set(key, c); }
      c.roles.add(role); c.meshIdx.push(i); union(c.bounds, m.bounds);
    });
    const list = [...comps.values()].map(c => {
      c.roles = [...c.roles].sort(); c.center = [0, 1, 2].map(i => (c.bounds.min[i] + c.bounds.max[i]) / 2);
      c.name = c.meta ? c.meta.name : nameOf(c, names); return c; })
      .sort((a, b) => SYS[a.system].order - SYS[b.system].order || a.key.localeCompare(b.key));
    const systems = SYSTEMS.map(s => { const cs = list.filter(c => c.system === s.id); return { ...s, order: SYS[s.id].order, available: cs.length > 0, count: cs.filter(c => c.canonical).length,
      auxiliary: cs.filter(c => c.auxiliary).length, meshes: cs.reduce((n, c) => n + c.meshIdx.length, 0), components: cs.map(c => c.key) }; }).filter(s => s.available);
    const levels = synthetic ? (P.levels || []).map(l => ({ id: l.id, name: l.name })).concat([{ id: 'roof', name: tx('Cubierta', 'Roof') }]) : [{ id: null, name: tx('Planta única', 'Single level') }];
    return Object.freeze({ scenario: pkg.scenario, synthetic, label: pkg.label, notice: pkg.notice || null, revision: pkg.revision, projectId: pkg.projectId || P.id,
      components: list, byKey: new Map(list.map(c => [c.key, c])), systems, levels, unclassifiedMeshes: unclassified.length,
      notModelled: synthetic ? NOT_MODELLED_SYN : NOT_MODELLED_REAL,
      summary: { visualMeshes: pkg.meshes.length, components: list.length, canonicalEntities: new Set(list.filter(c => c.canonical).map(c => c.entityId)).size,
        auxiliary: list.filter(c => c.auxiliary).length, systems: systems.length } });

    function nameOf(c, names) {
      const e = c.entity;
      if (c.system === 'walls' && e) { const L = Math.hypot(e.end.x - e.start.x, e.end.y - e.start.y); return `${tx('Muro de ', 'Wall · ')}${(L / 1000).toFixed(2)} m`; }
      if (c.system === 'openings' && e) return `${OPENING[e.kind] || tx('Hueco', 'Opening')}${tx(' de ', ' · ')}${(e.widthMm / 1000).toFixed(2)} m`;
      if ((c.system === 'floors' || c.system === 'ceilings') && e) return `${c.system === 'floors' ? tx('Suelo', 'Floor') : tx('Techo', 'Ceiling')} · ${names[e.id] || tx('Estancia', 'Room')}`;
      if (c.system === 'furniture' && e) return names[e.id] || tx('Mueble', 'Furniture');
      if (c.system === 'fixtures') return tx('Luminaria (generada por el visor)', 'Light fitting (generated by the viewer)');
      return SYS[c.system].label;
    }
  }
  /**
   * ALCANCE POR ESTANCIA (puro). Qué piezas pertenecen a la estancia `roomId` de la planta que se ve:
   *  - suelo, techo y acabado de la propia estancia;
   *  - muros, cerramientos y tabiques que forman parte de su contorno (tramo de al menos dos muestras del eje junto al
   *    polígono y con la estancia a un lado) y los huecos alojados en ellos que caen sobre ese contorno;
   *  - pilares en el contorno o dentro, y muebles, luminarias y acabados cuyo centro está dentro.
   * Nunca piezas de otra planta: en RUBIK solo la planta activa (sin `level`); en la escena sintética, la planta de la estancia.
   * Las piezas auxiliares que abarcan varias estancias (p. ej. todas las luminarias en un bloque) no se atribuyen a ninguna.
   * Devuelve null si la estancia no existe. */
  function scopeForRoom(model, pkg, roomId) {
    const P = pkg && pkg.project, room = P && (P.rooms || []).find(r => r.id === roomId);
    if (!room || !Array.isArray(room.polygon) || room.polygon.length < 3) return null;
    const synthetic = model.synthetic, origin = (pkg.frame && pkg.frame.originPlanMm) || { x: 0, y: 0 }, poly = room.polygon, level = synthetic ? room.levelId || null : null;
    const plan = c => ({ x: c.center[0] * 1000 + origin.x, y: c.center[2] * 1000 + origin.y });
    const inside = pt => { let k = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) k = !k; } return k; };
    const edge = pt => { let d = Infinity; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((pt.x - a.x) * vx + (pt.y - a.y) * vy) / L2)); d = Math.min(d, Math.hypot(pt.x - a.x - t * vx, pt.y - a.y - t * vy)); } return d; };
    const minX = Math.min(...poly.map(p => p.x)), maxX = Math.max(...poly.map(p => p.x)), minY = Math.min(...poly.map(p => p.y)), maxY = Math.max(...poly.map(p => p.y));
    const sameLevel = c => synthetic ? c.level === level : !c.level;
    const onContour = w => { const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y); if (L < 1) return false;
      const ux = (w.end.x - w.start.x) / L, uy = (w.end.y - w.start.y) / L, half = (w.thicknessMm || 100) / 2, reach = half + 150; let ok = 0;
      for (let t = .05; t < 1; t += .1) { const p = { x: w.start.x + ux * L * t, y: w.start.y + uy * L * t };
        if (edge(p) <= half + 80 && (inside({ x: p.x - uy * reach, y: p.y + ux * reach }) || inside({ x: p.x + uy * reach, y: p.y - ux * reach }))) ok++; }
      return ok >= 2 || (L < 1500 && ok >= 1); };
    const keys = new Set(), walls = new Set();
    for (const c of model.components) { if (!sameLevel(c)) continue; const e = c.entity;
      if (['walls', 'envelope', 'partitions'].includes(c.system) && e && e.start && e.end && e.status !== 'demolished' && onContour(e)) { keys.add(c.key); walls.add(e.id); } }
    for (const c of model.components) { if (!sameLevel(c) || keys.has(c.key)) continue; const e = c.entity, at = plan(c);
      if (c.system === 'floors' || c.system === 'ceilings') { if (synthetic ? inside(at) : c.entityId === roomId) keys.add(c.key); continue; }
      if (c.system === 'openings') { const host = (e && e.wallId) || (c.meta && c.meta.host); if (host && walls.has(host) && edge(at) <= 600) keys.add(c.key); continue; }
      if (c.system === 'structure') { if (inside(at) || edge(at) <= 400) keys.add(c.key); continue; }
      if (['finishes', 'furniture', 'fixtures'].includes(c.system)) {
        if (c.auxiliary) { const b = c.bounds, x0 = b.min[0] * 1000 + origin.x, x1 = b.max[0] * 1000 + origin.x, y0 = b.min[2] * 1000 + origin.y, y1 = b.max[2] * 1000 + origin.y;
          if (x0 < minX - 300 || x1 > maxX + 300 || y0 < minY - 300 || y1 > maxY + 300) continue; }
        if (inside(at)) keys.add(c.key); } }
    const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (const k of keys) union(box, model.byKey.get(k).bounds);
    return Object.freeze({ type: 'room', roomId, levelId: level, keys: [...keys], walls: [...walls], box, counts: SYSTEMS.map(s => [s.id, [...keys].filter(k => model.byKey.get(k).system === s.id).length]).filter(x => x[1]) });
  }
  return Object.freeze({ build, scopeForRoom, SYSTEMS, SYS });
});
