/* PSC-78 · Lista de materiales del proyecto, base de un libro FF&E (núcleo puro: sin DOM, sin red).
 * Tanda 1 (23/12/2026): conectado al producto en solo lectura («Archivo → Lista de materiales», js/material-list-ui.js).
 * merge()/prune() escriben una COPIA y no tienen botón en el producto: escribir el proyecto pasa por PSC-41 (tanda 2).
 *
 * Principio del donante (pascalorg/editor, packages/editor/src/lib/scene-material-refs.ts, MIT), reimplementado:
 * «toda referencia a un material, esté donde esté, cuenta». Un único recorrido del proyecto encuentra cada campo
 * `materialId` / `…MaterialId`, y de ese mismo recorrido salen el recuento de usos, los materiales sin uso, las
 * referencias rotas, la unificación de duplicados y la lista. Así no pueden contradecirse, y un campo nuevo (el peto,
 * una extensión futura) aparece sin tocar este código: si la lista no sabe medirlo, lo enseña como «otra referencia»
 * en vez de callarlo.
 *
 * El proyecto (FloorPlanProjectV1) sigue siendo la única autoridad. Las cantidades salen de los módulos del producto,
 * usados en solo lectura: superficies de FloorPlanQuantities, rodapié de FloorPlanFinishTakeoff y vínculos de catálogo
 * de RubikCatalogPlacement (CAT-03). Nada se inventa: lo que no se sabe se dice («material no declarado»,
 * «medición no disponible»).
 *
 * UMD: window.FloorPlanMaterialList / module.exports. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const deps = node
    ? {Q: require('./quantity-core.js'), FT: require('./finish-takeoff-core.js'),
       Core: require('./project-core.js'), Links: require('./catalog-placement-core.js')}
    : {Q: root.FloorPlanQuantities, FT: root.FloorPlanFinishTakeoff, Core: root.FloorPlanCore, Links: root.RubikCatalogPlacement};
  const api = factory(deps);
  if (node) module.exports = api; else root.FloorPlanMaterialList = api;
})(typeof self !== 'undefined' ? self : globalThis, function (deps) {
  'use strict';
  const {Q, FT, Core, Links} = deps;

  const SIDE_PROBE_MM = 60;           // distancia extra a la cara para saber a qué estancia da
  const SAMPLE_MM = 200;              // paso de muestreo a lo largo de un muro
  const AREA_TOL = 0.01;              // m², para las comprobaciones de concordancia
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const round2 = n => n === null || n === undefined ? null : Math.round(n * 100) / 100;
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;

  const KIND = {window: 'Ventana', door: 'Puerta', 'sliding-door': 'Corredera', opening: 'Hueco de paso'};
  const TYPE = {sofa: 'Sofá', table: 'Mesa', bed: 'Cama', dresser: 'Aparador', cabinet: 'Mueble', chair: 'Silla',
    wardrobe: 'Armario', floorlamp: 'Lámpara de pie', sidetable: 'Mesa auxiliar', vanity: 'Mueble de baño', ovencol: 'Columna de horno'};
  const CATEGORY = {floor: 'Suelo', wall: 'Pared'};

  /** Nombre visible: los nombres latinos pasan intactos; uno con caracteres chinos cae a un genérico (regla del
   *  propietario: nunca se muestra chino en ES/EN). El producto usaría window.FloorPlanDisplayName. */
  function defaultDisplayName(name, kind, fallback) {
    const text = typeof name === 'string' ? name.trim() : '';
    if (text && !CJK.test(text)) return text;
    return fallback || ({room: 'Estancia', material: 'Material', object: 'Objeto'})[kind] || 'Elemento';
  }

  // ---- 1 · un único recorrido -------------------------------------------------------------------------------------

  const isMaterialKey = k => k === 'materialId' || /[a-z]MaterialId$/.test(k);
  const pathText = path => path.map((p, i) => typeof p === 'number' ? `[${p}]` : (i ? '.' : '') + p).join('');

  /** Cada referencia a un material del proyecto: {materialId, path, at, owner}. Las declaraciones (`materials`) no
   *  son usos. `owner` es el id del elemento más cercano que la contiene. */
  function refs(project) {
    const out = [];
    const walk = (value, path, owner) => {
      if (Array.isArray(value)) { value.forEach((x, i) => walk(x, path.concat(i), owner)); return; }
      if (!isObj(value)) return;
      const own = typeof value.id === 'string' ? value.id : owner;
      for (const [key, x] of Object.entries(value)) {
        if (typeof x === 'string' && isMaterialKey(key)) out.push({materialId: x, path: path.concat(key), at: pathText(path.concat(key)), owner: own});
        else walk(x, path.concat(key), own);
      }
    };
    for (const [key, value] of Object.entries(project || {})) if (key !== 'materials') walk(value, [key], null);
    return out;
  }

  /** Usos por material, materiales declarados sin uso y referencias a materiales que no existen. */
  function usage(project) {
    const declared = (project?.materials || []).map(m => m.id);
    const known = new Set(declared), counts = Object.fromEntries(declared.map(id => [id, 0])), broken = [];
    for (const r of refs(project)) {
      if (known.has(r.materialId)) counts[r.materialId]++;
      else broken.push({materialId: r.materialId, at: r.at, owner: r.owner});
    }
    return {counts, unused: declared.filter(id => counts[id] === 0), broken};
  }

  // ---- 2 · duplicados y unificación ---------------------------------------------------------------------------------

  /** Igualdad de valores sin importar el orden de las claves (como el `equal` del donante). */
  function equal(a, b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => equal(v, b[i]));
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && equal(a[k], b[k]));
  }
  const lowerColors = v => Array.isArray(v) ? v.map(lowerColors)
    : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'color' && typeof x === 'string' ? x.toLowerCase() : lowerColors(x)])) : v;

  /** Grupos de materiales que el proyecto declara por separado pero son el mismo: misma categoría y mismo aspecto
   *  (color sin distinguir mayúsculas, claves en cualquier orden). El nombre no cuenta: dos nombres para lo mismo es
   *  precisamente lo que duplica la lista. Se conserva el más usado (a igualdad, el primero declarado). */
  function duplicates(project) {
    const mats = project?.materials || [], {counts} = usage(project), groups = [];
    for (const m of mats) {
      const g = groups.find(x => x.category === m.category && equal(x.appearance, lowerColors(m.appearance)));
      if (g) g.ids.push(m.id); else groups.push({category: m.category, appearance: lowerColors(m.appearance), ids: [m.id]});
    }
    return groups.filter(g => g.ids.length > 1).map(g => {
      const keep = g.ids.reduce((best, id) => counts[id] > counts[best] ? id : best, g.ids[0]);
      return {keep, drop: g.ids.filter(id => id !== keep), category: g.category};
    });
  }

  /** `value` con cada referencia de material del mapa reescrita. Las ramas sin cambios conservan su identidad. */
  function remap(value, idMap, key) {
    if (typeof value === 'string') return key !== undefined && isMaterialKey(String(key)) && idMap.has(value) ? idMap.get(value) : value;
    if (Array.isArray(value)) {
      let changed = false;
      const next = value.map((x, i) => { const y = remap(x, idMap, i); if (y !== x) changed = true; return y; });
      return changed ? next : value;
    }
    if (isObj(value)) {
      let changed = false; const next = {};
      for (const [k, x] of Object.entries(value)) { const y = remap(x, idMap, k); if (y !== x) changed = true; next[k] = y; }
      return changed ? next : value;
    }
    return value;
  }

  const refuse = (code, reason) => ({ok: false, code, reason});
  function checked(next) {
    try { Core.validate(next, {strict: true}); return null; }
    catch (e) { return refuse('invalid', 'El proyecto resultante no pasa el validador: ' + e.message); }
  }

  /** Unifica `fromId` en `intoId`: reescribe todas sus referencias y retira la declaración. No toca el proyecto de
   *  entrada. Solo entre materiales de la misma categoría (un suelo no puede ir en una pared). */
  function merge(project, fromId, intoId, {displayName = defaultDisplayName} = {}) {
    const mats = project?.materials || [], from = mats.find(m => m.id === fromId), into = mats.find(m => m.id === intoId);
    if (!from || !into) return refuse('unknown-material', 'Uno de los dos materiales no existe en el proyecto.');
    if (fromId === intoId) return refuse('same-material', 'Es el mismo material.');
    if (from.category !== into.category) return refuse('category-mismatch', `«${displayName(from.name, 'material')}» es de ${CATEGORY[from.category] || from.category} y «${displayName(into.name, 'material')}» de ${CATEGORY[into.category] || into.category}: no se pueden unificar.`);
    const moved = refs(project).filter(r => r.materialId === fromId);
    const next = remap(project, new Map([[fromId, intoId]]));
    const out = next === project ? {...project} : {...next};
    out.materials = mats.filter(m => m.id !== fromId);
    const bad = checked(out); if (bad) return bad;
    return {ok: true, project: out, removed: fromId, kept: intoId, rewritten: moved.map(r => r.at)};
  }

  /** Retira los materiales declarados que nada usa. */
  function prune(project) {
    const {unused} = usage(project);
    if (!unused.length) return refuse('nothing-to-prune', 'Todos los materiales declarados se usan.');
    const out = {...project, materials: project.materials.filter(m => !unused.includes(m.id))};
    const bad = checked(out); if (bad) return bad;
    return {ok: true, project: out, removed: unused};
  }

  // ---- 3 · la lista -----------------------------------------------------------------------------------------------

  function inside(pt, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  const roomAt = (project, pt) => (project.rooms || []).find(r => Array.isArray(r.polygon) && r.polygon.length >= 3 && inside(pt, r.polygon)) || null;

  /** Punto a un lado (side = ±1, como las caras de FloorPlanQuantities) de la posición `s` (mm) de un muro. */
  function probe(w, s, side) {
    const dx = w.end.x - w.start.x, dy = w.end.y - w.start.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const d = side * ((w.thicknessMm || 0) / 2 + SIDE_PROBE_MM);
    return {x: w.start.x + ux * s - uy * d, y: w.start.y + uy * s + ux * d};
  }
  const wallLength = w => Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y);

  function objectRoom(project, o) {
    if (o.roomId) return (project.rooms || []).find(r => r.id === o.roomId) || null;
    return o.position ? roomAt(project, o.position) : null;
  }

  /** Lista de materiales y productos por estancia, con totales y comprobaciones. */
  function book(project, {displayName = defaultDisplayName} = {}) {
    const mats = new Map((project.materials || []).map(m => [m.id, m]));
    const use = usage(project), dup = duplicates(project);
    const level = Q.level(project), takeoff = FT.calculate(project, level.quantities);
    const walls = new Map((project.walls || []).map(w => [w.id, w]));
    const qWall = new Map(level.walls.map(w => [w.id, w]));
    const roomName = new Map((project.rooms || []).map((r, i) => [r.id, displayName(r.name, 'room', `Estancia ${i + 1}`)]));
    const matName = id => mats.has(id) ? displayName(mats.get(id).name, 'material', `Material ${[...mats.keys()].indexOf(id) + 1}`) : null;
    const placed = new Set();                       // rutas que la lista ha colocado en una fila
    const sideOf = (w, side) => { const r = roomAt(project, probe(w, wallLength(w) / 2, side)); return r ? r.id : null; };
    // Qué hay al otro lado, solo en los tramos de la cara que dan a `roomId` (un tabique largo cambia de vecino).
    const across = (w, side, roomId) => {
      const L = wallLength(w), out = new Set();
      for (let s = SAMPLE_MM / 2; s < L; s += SAMPLE_MM) {
        const here = roomAt(project, probe(w, s, side));
        if ((here ? here.id : null) !== roomId) continue;
        const there = roomAt(project, probe(w, s, -side)); out.add(there ? there.id : null);
      }
      return out;
    };

    // Caras: las que FloorPlanQuantities asocia a una estancia y, aparte, las caras enteras que no asocia a ninguna.
    const facesSeen = new Set(), rowsByRoom = new Map(), outsideFaces = [];
    const addFace = (bucket, roomId, f) => {
      const key = `${f.materialId || '-'}|${f.lifecycle}`;
      const row = bucket.get(key) || {slot: 'wall', label: 'Paredes', materialId: f.materialId, lifecycle: f.lifecycle, qty: 0, unit: 'm2', status: 'estimated', walls: [], otherSide: new Set(), inner: false};
      row.qty += f.netAreaM2 ?? 0; if (f.netAreaM2 === null) row.status = 'unavailable';
      if (!row.walls.includes(f.wallId)) row.walls.push(f.wallId);
      if (f.materialId) for (const o of f.other) if (o !== roomId) row.otherSide.add(o === null ? 'exterior' : o);
      if (f.inner) row.inner = true;
      bucket.set(key, row);
    };
    for (const r of level.rooms) {
      const bucket = new Map(); rowsByRoom.set(r.id, bucket);
      for (const s of r.wallFaces?.segments || []) {
        const w = walls.get(s.wallId); if (!w || w.status === 'demolished') continue;
        facesSeen.add(`${s.wallId}:${s.face}`);
        addFace(bucket, r.id, {wallId: s.wallId, materialId: s.materialId, lifecycle: s.lifecycleStatus, netAreaM2: s.netAreaM2, other: across(w, s.face, r.id)});
      }
    }
    for (const w of project.walls || []) {
      if (w.status === 'demolished') continue;
      const qw = qWall.get(w.id); if (!qw) continue;
      for (const side of [1, -1]) {
        if (facesSeen.has(`${w.id}:${side}`)) continue;            // cara (al menos en parte) dentro de una estancia
        const here = sideOf(w, side), f = {wallId: w.id, materialId: w.surfaceMaterialId ?? null, lifecycle: w.status, netAreaM2: qw.quantities?.faceNetAreaM2 ?? null, other: across(w, side, here), inner: !!here};
        if (here) addFace(rowsByRoom.get(here) || rowsByRoom.set(here, new Map()).get(here), here, f);
        else outsideFaces.push(f);
      }
      if (w.surfaceMaterialId) placed.add(`walls[${project.walls.indexOf(w)}].surfaceMaterialId`);
    }
    const finishRow = (row, roomId) => {
      const notes = [];
      if (row.lifecycle === 'new') notes.push('obra nueva');
      if (row.inner) notes.push('muro dentro de la estancia: cuenta sus caras enteras');
      if (row.materialId && row.otherSide.size) notes.push('el mismo material va en la otra cara (' + [...row.otherSide].map(x => x === 'exterior' ? 'exterior' : roomName.get(x)).join(', ') + ')');
      return {slot: 'wall', label: 'Paredes', materialId: row.materialId, materialName: row.materialId ? matName(row.materialId) : null,
        fallback: row.materialId ? null : 'Acabado predeterminado (sin material asignado)', qty: round2(row.qty), unit: 'm2', status: row.status, walls: row.walls, notes, roomId};
    };

    // Huecos: a qué da cada lado.
    const openingsOf = new Map();
    for (const o of project.openings || []) {
      const w = walls.get(o.wallId); if (!w || w.status === 'demolished') continue;
      const s = o.offsetMm + o.widthMm / 2, a = roomAt(project, probe(w, s, 1)), b = roomAt(project, probe(w, s, -1));
      for (const [here, there] of [[a, b], [b, a]]) {
        if (!here) continue;
        const list = openingsOf.get(here.id) || []; openingsOf.set(here.id, list);
        if (list.some(x => x.id === o.id)) continue;
        list.push({id: o.id, kind: o.kind, label: KIND[o.kind] || 'Hueco', widthMm: o.widthMm, heightMm: o.heightMm,
          to: !there ? 'exterior' : there.id === here.id ? 'la misma estancia' : roomName.get(there.id), shared: !!there && there.id !== here.id, inner: !!there && there.id === here.id});
      }
    }

    // Productos: vínculos de catálogo (CAT-03) de los objetos que existen.
    const linkInfo = Links.links(project);
    const itemOf = (o, i) => {
      const link = linkInfo.active[o.id] || null;
      const typeLabel = TYPE[o.type] || 'Objeto';
      return {objectId: o.id, name: displayName(o.name, 'object', typeLabel), type: o.type, typeLabel,
        size: o.size ? {widthMm: o.size.widthMm ?? null, depthMm: o.size.depthMm ?? null, heightMm: o.size.heightMm ?? null} : null,
        product: link ? {sku: link.sku, displayName: displayName(link.displayName, 'object', typeLabel), catalogId: link.catalogId, productVersion: link.productVersion,
          representation: link.representation === 'validated-model' ? 'Modelo 3D validado' : 'Volumen genérico con sus medidas'} : null,
        model: o.assetRef ? `${o.assetRef.catalog} / ${o.assetRef.assetId}` : null};
    };

    const rooms = level.rooms.map(qr => {
      const room = project.rooms.find(r => r.id === qr.id), idx = project.rooms.indexOf(room);
      const finishes = [];
      finishes.push({slot: 'floor', label: 'Suelo', materialId: room.floorMaterialId, materialName: matName(room.floorMaterialId),
        fallback: null, qty: round2(qr.floor?.areaM2 ?? null), unit: 'm2', status: qr.floor?.status || 'unavailable', notes: [], roomId: room.id});
      placed.add(`rooms[${idx}].floorMaterialId`);
      const bucket = rowsByRoom.get(room.id) || new Map();
      for (const row of [...bucket.values()].sort((a, b) => (a.materialId ? 0 : 1) - (b.materialId ? 0 : 1) || b.qty - a.qty)) finishes.push(finishRow(row, room.id));
      const sk = takeoff.rooms.find(x => x.roomId === room.id);
      finishes.push({slot: 'skirting', label: 'Rodapié', materialId: null, materialName: null, fallback: 'Material no declarado en el proyecto',
        qty: sk ? round2(sk.netM) : null, unit: 'm', status: sk && sk.complete ? 'estimated' : 'unavailable', notes: sk && sk.deductedM ? [`descontados ${round2(sk.deductedM).toLocaleString('es-ES')} m de puertas y pasos`] : [], roomId: room.id});
      const items = (project.objects || []).filter(o => objectRoom(project, o)?.id === room.id).map(itemOf);
      return {roomId: room.id, name: roomName.get(room.id), areaM2: round2(qr.floor?.areaM2 ?? null), finishes, openings: openingsOf.get(room.id) || [], items};
    });

    // Fuera de las estancias: caras exteriores, peto y objetos sueltos.
    const outBucket = new Map(); for (const f of outsideFaces) addFace(outBucket, null, f);
    const outside = {
      finishes: [...outBucket.values()].map(row => ({...finishRow(row, null), label: 'Fachada (cara exterior)'})),
      items: (project.objects || []).filter(o => !objectRoom(project, o)).map(itemOf),
      parapet: null};
    if (project.roofParapet) {
      const p = project.roofParapet;
      if (p.materialId) placed.add('roofParapet.materialId');
      outside.parapet = {slot: 'parapet', label: 'Peto de cubierta', materialId: p.materialId || null, materialName: p.materialId ? matName(p.materialId) : null,
        fallback: p.materialId ? null : 'Acabado predeterminado (sin material asignado)', enabled: p.enabled === true, heightMm: p.heightMm ?? null,
        qty: null, unit: 'm2', status: 'unavailable', notes: ['medición no disponible: la longitud del peto depende de la cubierta, que esta lista no calcula'], roomId: null};
    }

    // Referencias que la lista no sabe medir: se enseñan, no se callan.
    const all = refs(project);
    const others = all.filter(r => !placed.has(r.at)).map(r => ({materialId: r.materialId, materialName: matName(r.materialId), at: r.at, owner: r.owner}));

    // Totales por material: usos (del recorrido) y superficies (de las filas).
    const rows = [...rooms.flatMap(r => r.finishes), ...outside.finishes, ...(outside.parapet ? [outside.parapet] : [])];
    const totals = (project.materials || []).map(m => {
      const mine = rows.filter(r => r.materialId === m.id);
      const sum = slot => round2(mine.filter(r => r.slot === slot).reduce((s, r) => s + (r.qty || 0), 0));
      const where = [...new Set(mine.map(r => r.slot === 'parapet' ? 'Peto' : r.roomId ? roomName.get(r.roomId) : 'Fachada'))];
      if (others.some(o => o.materialId === m.id)) where.push('Otras referencias');
      return {materialId: m.id, name: matName(m.id), category: m.category, categoryLabel: CATEGORY[m.category] || m.category,
        color: lowerColors(m.appearance)?.color || null, uses: use.counts[m.id], floorM2: sum('floor'), wallM2: sum('wall'), where};
    });

    // Productos agrupados: mismo producto de catálogo (o mismo tipo genérico) → una línea con su cantidad.
    const products = new Map();
    for (const r of [...rooms, {name: 'Sin estancia', items: outside.items}]) for (const it of r.items) {
      const key = it.product ? `cat:${it.product.catalogId}:${it.product.sku}` : `gen:${it.type}`;
      const line = products.get(key) || {key, label: it.product ? it.product.displayName : `${it.typeLabel} (genérico)`, sku: it.product?.sku || null,
        catalogId: it.product?.catalogId || null, representation: it.product?.representation || null, count: 0, rooms: []};
      line.count++; if (!line.rooms.includes(r.name)) line.rooms.push(r.name); products.set(key, line);
    }

    // Comprobaciones. Concordancia: el suelo por material de la lista es el de FloorPlanQuantities.
    const floorAgree = (level.quantities.floorMaterials || []).every(f => {
      const t = totals.find(x => x.materialId === f.materialId); return t && Math.abs(t.floorM2 - f.areaM2) <= AREA_TOL;
    });
    const usesAgree = totals.every(t => t.uses === all.filter(r => r.materialId === t.materialId).length);
    return {
      project: {id: project.id, name: displayName(project.name, 'project', 'Proyecto')},
      rooms, outside, others, totals, products: [...products.values()],
      checks: {
        unused: use.unused.map(id => ({materialId: id, name: matName(id)})),
        broken: use.broken,
        duplicates: dup.map(d => ({...d, keepName: matName(d.keep), dropNames: d.drop.map(matName)})),
        orphanLinks: linkInfo.orphans.map(id => ({objectId: id, sku: project.extensions?.[Links.EXT]?.links?.[id]?.sku || null})),
        agree: {floor: floorAgree, uses: usesAgree}
      }
    };
  }

  // ---- 4 · exportación ---------------------------------------------------------------------------------------------

  /** Campo CSV seguro: entre comillas y sin fórmulas (una celda que empieza por = + - @ se neutraliza). */
  const csvCell = v => { let s = v === null || v === undefined ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const STATUS = {estimated: 'Estimada', measured: 'Medida', unavailable: 'No disponible'};

  /** CSV (separador «;», coma decimal) para abrir en una hoja de cálculo. Una fila por partida.
   *  text: traduce cada celda de texto; decimal: separador decimal. Sin ellos, en español. */
  function toCsv(b, {text = v => v, decimal = ','} = {}) {
    const cell = v => csvCell(text(v)), num = n => n === null || n === undefined ? '' : String(round2(n)).replace('.', decimal);
    const head = ['Estancia', 'Partida', 'Material o producto', 'Referencia', 'Cantidad', 'Unidad', 'Estado', 'Notas'];
    const lines = [head.map(cell).join(';')];
    const fin = (where, f) => lines.push([where, f.label, f.materialName || f.fallback, f.materialId || '', num(f.qty), f.unit === 'm2' ? 'm²' : f.unit, STATUS[f.status] || f.status, (f.notes || []).map(text).join('; ')].map(cell).join(';'));
    for (const r of b.rooms) {
      for (const f of r.finishes) fin(r.name, f);
      for (const o of r.openings) lines.push([r.name, 'Carpintería', `${o.label} ${o.widthMm}×${o.heightMm} mm`, o.id, '1', 'ud', 'Del proyecto', o.inner ? 'dentro de la estancia' : o.shared ? `compartido con ${o.to}` : 'da al exterior'].map(cell).join(';'));
      for (const it of r.items) lines.push([r.name, 'Mobiliario', it.product ? it.product.displayName : `${it.name} (genérico)`, it.product ? it.product.sku : '', '1', 'ud', 'Del proyecto', it.product ? it.product.representation : 'sin producto de catálogo'].map(cell).join(';'));
    }
    for (const f of b.outside.finishes) fin('Exterior', f);
    if (b.outside.parapet) fin('Exterior', b.outside.parapet);
    for (const it of b.outside.items) lines.push(['Sin estancia', 'Mobiliario', it.name, it.product ? it.product.sku : '', '1', 'ud', 'Del proyecto', ''].map(cell).join(';'));
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  return Object.freeze({SIDE_PROBE_MM, SAMPLE_MM, AREA_TOL, defaultDisplayName, isMaterialKey, refs, usage, equal, duplicates, remap, merge, prune, book, toCsv});
});
