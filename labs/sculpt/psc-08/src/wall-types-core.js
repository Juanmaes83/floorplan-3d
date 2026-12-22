/* SCULPT PSC-08 · Tipos de muro por capas y su medición por capa (núcleo puro: sin DOM, sin red).
 *
 * Principio del donante (pascalorg/editor: packages/core/src/systems/wall/wall-assembly.ts y
 * packages/core/src/agent-operations/wall-type.ts, MIT), reimplementado para FloorPlanProjectV1:
 *  · un TIPO de muro es una pila de capas con grosor real, ordenadas de fuera a dentro; el grosor del muro es la suma;
 *  · cada muro sabe qué lado da al exterior (aquí: el lado sin estancia); si no se puede saber, se dibuja igual al grosor
 *    real, se usa un lado por defecto y SE DICE (el donante: `exteriorSideResolved`);
 *  · un tabique (sin capa exterior) lleva su acabado interior en las dos caras;
 *  · lo que no sale de una norma citada se marca «sin verificar»: no se inventan grosores.
 *
 * Diferencias para RUBIK:
 *  · se guarda como EXTENSIÓN opcional del proyecto (`x-psc08-wall-types`), que el contrato ya admite: no cambia el
 *    esquema y un proyecto sin ella se comporta igual que hoy;
 *  · los tipos de partida son construcciones habituales en España con grosores NOMINALES de producto, todos «sin
 *    verificar» (no son datos del Catálogo de Elementos Constructivos del CTE);
 *  · la medición por capa usa la misma base que el producto (FloorPlanQuantities.wall: cara al eje, huecos
 *    descontados) para poder compararse con el presupuesto de hoy (FloorPlanBudgetDraft.lines);
 *  · no es una comprobación estructural, térmica ni acústica.
 *
 * Unidades mm. UMD: window.RubikWallTypesLab / module.exports. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const deps = node
    ? {Core: require('../../../../js/project-core.js'), Q: require('../../../../js/quantity-core.js'), Draft: require('../../../../js/budget-draft-core.js')}
    : {Core: root.FloorPlanCore, Q: root.FloorPlanQuantities, Draft: root.FloorPlanBudgetDraft};
  const api = factory(deps);
  if (node) module.exports = api; else root.RubikWallTypesLab = api;
})(typeof self !== 'undefined' ? self : globalThis, function (deps) {
  'use strict';
  const {Core, Q, Draft} = deps;
  const KEY = 'x-psc08-wall-types', VERSION = 1, TOLERANCE_MM = 10, PROBE_MM = 100;
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const ROLE = {
    'exterior-finish': 'Revestimiento exterior', leaf: 'Hoja', insulation: 'Aislamiento', cavity: 'Cámara de aire',
    lining: 'Trasdosado', 'interior-finish': 'Revestimiento interior',
  };
  const NOMINAL = 'Grosor nominal habitual de producto: sin verificar con la ficha del fabricante ni con el CTE.';
  const L = (role, material, thicknessMm) => ({role, material, thicknessMm});
  // Construcciones habituales. `use`: 'facade' (una cara al exterior) o 'interior' (estancias a los dos lados).
  const PRESETS = Object.freeze([
    {id: 'fachada-ladrillo-camara', name: 'Fachada de ladrillo con cámara y aislamiento', use: 'facade', paint: {exterior: false, interior: true},
      layers: [L('exterior-finish', 'Mortero monocapa', 15), L('leaf', 'Ladrillo perforado', 115), L('insulation', 'Lana mineral', 50),
        L('cavity', 'Cámara de aire', 30), L('leaf', 'Ladrillo hueco doble', 70), L('interior-finish', 'Enlucido de yeso', 15)]},
    {id: 'fachada-ladrillo-trasdosado', name: 'Fachada de ladrillo con trasdosado de placa', use: 'facade', paint: {exterior: false, interior: true},
      layers: [L('exterior-finish', 'Mortero monocapa', 15), L('leaf', 'Ladrillo perforado', 115), L('cavity', 'Cámara de aire', 10),
        L('lining', 'Perfilería con lana mineral', 46), L('interior-finish', 'Placa de yeso laminado', 15)]},
    {id: 'fachada-bloque', name: 'Fachada de bloque de hormigón', use: 'facade', paint: {exterior: true, interior: true},
      layers: [L('exterior-finish', 'Enfoscado de mortero', 15), L('leaf', 'Bloque de hormigón', 200), L('interior-finish', 'Enlucido de yeso', 15)]},
    {id: 'tabique-lhd', name: 'Tabique de ladrillo hueco doble', use: 'interior', paint: {exterior: true, interior: true},
      layers: [L('interior-finish', 'Enlucido de yeso', 15), L('leaf', 'Ladrillo hueco doble', 70), L('interior-finish', 'Enlucido de yeso', 15)]},
    {id: 'tabique-pyl-100', name: 'Tabique de placa de yeso de 100 mm', use: 'interior', paint: {exterior: true, interior: true},
      layers: [L('interior-finish', 'Placa de yeso laminado', 15), L('leaf', 'Perfilería con lana mineral', 70), L('interior-finish', 'Placa de yeso laminado', 15)]},
    {id: 'tabique-pyl-doble', name: 'Tabique de placa doble', use: 'interior', paint: {exterior: true, interior: true},
      layers: [L('interior-finish', 'Placa de yeso laminado', 12.5), L('interior-finish', 'Placa de yeso laminado', 12.5), L('leaf', 'Perfilería con lana mineral', 48),
        L('interior-finish', 'Placa de yeso laminado', 12.5), L('interior-finish', 'Placa de yeso laminado', 12.5)]},
  ].map(t => Object.freeze({...t, verified: false, note: NOMINAL})));

  const clone = x => JSON.parse(JSON.stringify(x));
  const total = t => Math.round(t.layers.reduce((s, l) => s + l.thicknessMm, 0) * 10) / 10;
  const mm = x => (Number.isInteger(x) ? String(x) : String(x).replace('.', ',')) + ' mm';
  const num = (x, d = 2) => x.toFixed(d).replace('.', ',');
  // Qué caras se pintan: si el tipo no lo dice, la exterior de una fachada no (lleva revestimiento) y el resto sí.
  const paintOf = t => ({exterior: t.paint && typeof t.paint.exterior === 'boolean' ? t.paint.exterior : t.use !== 'facade',
    interior: t.paint && typeof t.paint.interior === 'boolean' ? t.paint.interior : true});
  const shown = s => (typeof s === 'string' && s.trim() && !CJK.test(s) ? s.trim() : null);

  // ---------- tipos: validar y leer ----------
  function validateType(t) {
    const errs = [];
    if (!t || typeof t !== 'object') return ['El tipo no es un objeto.'];
    if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(t.id || '')) errs.push('id: letras minúsculas, cifras y guiones.');
    if (!shown(t.name)) errs.push('Falta un nombre visible (sin caracteres chinos).');
    if (!['facade', 'interior'].includes(t.use)) errs.push('uso: «facade» o «interior».');
    if (!Array.isArray(t.layers) || !t.layers.length) errs.push('Hace falta al menos una capa.');
    else {
      t.layers.forEach((l, i) => {
        if (!ROLE[l.role]) errs.push(`capa ${i + 1}: función desconocida.`);
        if (!shown(l.material)) errs.push(`capa ${i + 1}: falta el material.`);
        if (!(Number.isFinite(l.thicknessMm) && l.thicknessMm > 0 && l.thicknessMm <= 1000)) errs.push(`capa ${i + 1}: grosor entre 0 y 1000 mm.`);
      });
      if (!t.layers.some(l => l.role === 'leaf')) errs.push('Hace falta al menos una hoja.');
      if (t.use === 'interior' && t.layers.some(l => l.role === 'exterior-finish')) errs.push('Un tipo interior no lleva revestimiento exterior.');
    }
    return errs;
  }
  // Lo que el proyecto guarda (o nada). Nunca lanza: lo que no se entiende se dice.
  function read(project) {
    const ext = project.extensions && project.extensions[KEY];
    const out = {types: [], assign: {}, problems: []};
    if (!ext) return out;
    if (ext.version !== VERSION) { out.problems.push({code: 'version', text: `Versión ${ext.version} de los tipos de muro: este laboratorio lee la ${VERSION}.`}); return out; }
    for (const t of ext.types || []) {
      const e = validateType(t);
      if (e.length) out.problems.push({code: 'bad-type', typeId: t && t.id, text: `Tipo «${shown(t && t.name) || 'sin nombre'}»: ${e.join(' ')}`});
      else out.types.push(t);
    }
    const ids = new Set(out.types.map(t => t.id)), walls = new Set((project.walls || []).map(w => w.id));
    for (const [wallId, a] of Object.entries(ext.assign || {})) {
      if (!walls.has(wallId)) { out.problems.push({code: 'orphan-wall', wallId, text: 'Una asignación apunta a un muro que ya no existe.'}); continue; }
      if (!a || !ids.has(a.type)) { out.problems.push({code: 'orphan-type', wallId, text: 'Un muro tiene asignado un tipo que no existe.'}); continue; }
      out.assign[wallId] = {type: a.type, flip: !!a.flip};
    }
    return out;
  }

  // ---------- lados del muro: qué estancia hay a cada lado ----------
  function inside(pt, ring) {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  // +1 = lado izquierdo (normal (-dy, dx)), -1 = derecho. Se mira a 100 mm de cada cara en tres puntos.
  function sides(project, w) {
    const dx = w.end.x - w.start.x, dy = w.end.y - w.start.y, len = Math.hypot(dx, dy);
    const n = {x: -dy / len, y: dx / len}, off = w.thicknessMm / 2 + PROBE_MM;
    const look = s => { const found = new Set();
      for (const f of [0.25, 0.5, 0.75]) { const q = {x: w.start.x + dx * f + n.x * off * s, y: w.start.y + dy * f + n.y * off * s};
        const r = (project.rooms || []).find(x => inside(q, x.polygon)); if (r) found.add(r.id); }
      return [...found]; };
    return {left: look(1), right: look(-1), normal: n, lengthMm: len};
  }
  const roomLabel = r => shown(r && r.name) || 'Estancia';
  const list = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
  function wallLabel(project, w) {
    const s = sides(project, w), R = id => roomLabel((project.rooms || []).find(r => r.id === id));
    const names = [...new Set([...s.left, ...s.right].map(R))];
    const kind = w.structure === 'exterior' ? 'Muro exterior' : w.structure === 'load-bearing' ? 'Muro de carga' : 'Tabique';
    if (!names.length) return `${kind} de ${Math.round(s.lengthMm)} mm`;
    if (!s.left.length || !s.right.length) return `${kind} de ${list(names)}`;
    return names.length === 1 ? `${kind} dentro de ${names[0]}` : `${kind} entre ${list(names)}`;
  }

  // ---------- resolver cada muro: capas, cara exterior y comprobaciones ----------
  function resolve(project, options = {}) {
    const tol = options.toleranceMm ?? TOLERANCE_MM, data = read(project);
    const types = new Map(data.types.map(t => [t.id, t])), walls = [];
    const findings = data.problems.map(p => ({...p, severity: 'warning'}));
    for (const w of project.walls || []) {
      const a = data.assign[w.id], t = a && types.get(a.type), s = sides(project, w);
      const outLeft = !s.left.length && s.right.length > 0, outRight = !s.right.length && s.left.length > 0;
      // exteriorSide: +1 el exterior está a la izquierda, -1 a la derecha, null sin resolver.
      const exteriorSide = outLeft ? 1 : outRight ? -1 : null;
      const row = {wallId: w.id, label: wallLabel(project, w), status: w.status, structure: w.structure, thicknessMm: w.thicknessMm,
        curved: !!(w.curve && w.curve.control), typeId: t ? t.id : null, typeName: t ? t.name : null, sides: s, exteriorSide,
        exteriorSideResolved: exteriorSide || (a && a.flip ? 1 : -1), layers: [], totalMm: null, deltaMm: null, notes: []};
      if (t) {
        row.totalMm = total(t); row.deltaMm = Math.round((w.thicknessMm - row.totalMm) * 10) / 10;
        // Capas de fuera a dentro; un tabique, de la cara izquierda a la derecha (o al revés si se da la vuelta).
        let order = t.layers.slice();
        const fromLeft = t.use === 'facade' ? row.exteriorSideResolved === 1 : !(a && a.flip);
        if (!fromLeft) order = order.slice().reverse();
        // `order` va de la cara izquierda a la derecha. Si las capas no suman el grosor dibujado, se centran en el eje:
        // el dibujo no se toca. fromLeftMm: distancia a la cara izquierda del muro dibujado.
        const start = (w.thicknessMm - row.totalMm) / 2;
        let k = 0;
        for (const l of order) { row.layers.push({...l, fromLeftMm: [start + k, start + k + l.thicknessMm], face: faceOf(l, order)}); k += l.thicknessMm; }
        if (Math.abs(row.deltaMm) > tol) findings.push({code: 'thickness', severity: 'warning', wallId: w.id,
          text: `${row.label}: dibujado a ${mm(w.thicknessMm)} y su tipo suma ${mm(row.totalMm)} (${row.deltaMm > 0 ? 'sobran' : 'faltan'} ${mm(Math.abs(row.deltaMm))}). Si se ajusta el grosor sin mover el eje, cada cara se mueve ${mm(Math.abs(row.deltaMm) / 2)} y las estancias vecinas cambian de tamaño.`});
        else if (row.deltaMm !== 0) row.notes.push(`Dibujado a ${mm(w.thicknessMm)}; el tipo suma ${mm(row.totalMm)}: dentro de la tolerancia de ${mm(tol)}.`);
        const bothRooms = s.left.length > 0 && s.right.length > 0;
        // Una sola causa, un solo aviso: el lado mal puesto ya explica la declaración y el lado sin resolver.
        const misuse = t.use === 'facade' && bothRooms ? 'facade-inside' : t.use === 'interior' && exteriorSide ? 'interior-outside' : null;
        if (misuse === 'facade-inside') findings.push({code: misuse, severity: 'warning', wallId: w.id,
          text: `${row.label}: tiene estancias a los dos lados y lleva un tipo de fachada: ninguna de sus caras da al exterior.`});
        if (misuse === 'interior-outside') findings.push({code: misuse, severity: 'warning', wallId: w.id,
          text: `${row.label}: da al exterior y lleva un tipo interior, sin revestimiento exterior.`});
        if (!misuse && t.use === 'facade' && !exteriorSide) findings.push({code: 'side-unresolved', severity: 'info', wallId: w.id,
          text: `${row.label}: no se sabe qué lado da al exterior (no hay estancia a un solo lado); las capas se dibujan con el exterior a la ${row.exteriorSideResolved === 1 ? 'izquierda' : 'derecha'} del muro.`});
        if (!misuse && w.structure === 'exterior' && t.use === 'interior') findings.push({code: 'structure', severity: 'info', wallId: w.id, text: `${row.label}: está declarado «exterior» y su tipo es interior.`});
        if (!misuse && w.structure === 'partition' && t.use === 'facade') findings.push({code: 'structure', severity: 'info', wallId: w.id, text: `${row.label}: está declarado tabique y su tipo es de fachada.`});
        if (row.curved) row.notes.push('Muro curvo: las capas se miden con la superficie del producto, pero no se dibujan.');
      }
      walls.push(row);
    }
    const untyped = walls.filter(r => !r.typeId && r.status !== 'demolished');
    if (untyped.length) findings.push({code: 'untyped', severity: 'info', walls: untyped.map(r => r.wallId),
      text: `${untyped.length} ${untyped.length === 1 ? 'muro sin tipo' : 'muros sin tipo'}: se miden como hoy, sin desglose por capa.`});
    return {walls, findings, types: data.types, presets: PRESETS};
  }
  // A qué cara pertenece una capa de acabado: la primera mitad de la pila mira a la cara izquierda.
  function faceOf(l, order) {
    if (l.role !== 'exterior-finish' && l.role !== 'interior-finish') return null;
    const i = order.indexOf(l), leaf = order.findIndex(x => x.role === 'leaf');
    return i < leaf ? 'left' : 'right';
  }

  // ---------- medición por capa (base del producto: cara al eje, huecos descontados) ----------
  function measure(project, options = {}) {
    const res = resolve(project, options), rows = new Map(), untyped = {new: 0, demolished: 0, newWalls: [], demolishedWalls: []};
    let paintInt = 0, paintExt = 0;
    const outer = {painted: 0, notPainted: 0, walls: 0}, typedNew = {value: 0, walls: 0, facades: 0};
    const add = (key, chapter, description, value, wallId) => {
      const r = rows.get(key) || {key, chapter, description, unit: 'm2', value: 0, walls: []};
      r.value += value; if (!r.walls.includes(wallId)) r.walls.push(wallId); rows.set(key, r);
    };
    for (const r of res.walls) {
      const q = Q.wall(project, r.wallId).quantities, net = q.faceNetAreaM2, gross = q.faceGrossAreaM2;
      if (net === null || gross === null) continue;
      const t = r.typeId && res.types.find(x => x.id === r.typeId);
      if (r.status === 'demolished') {
        if (t) add(`demolicion:${t.id}`, 'partitions', `Demolición de ${t.name.charAt(0).toLowerCase() + t.name.slice(1)}`, gross, r.wallId);
        else { untyped.demolished += gross; untyped.demolishedWalls.push(r.wallId); }
        continue;
      }
      // Pintura: las caras interiores (y la exterior si el tipo la pinta). Sin tipo, como hoy: las dos caras.
      if (!t) { paintInt += 2 * net; if (r.status === 'new') { untyped.new += net; untyped.newWalls.push(r.wallId); } continue; }
      const extFaces = t.use === 'facade' ? 1 : 0, paint = paintOf(t);
      paintInt += (2 - extFaces) * net * (paint.interior ? 1 : 0);
      paintExt += extFaces * net * (paint.exterior ? 1 : 0);
      if (extFaces) { outer.walls++; outer[paint.exterior ? 'painted' : 'notPainted'] += net; }
      if (r.status !== 'new') continue;
      typedNew.value += net; typedNew.walls++; if (extFaces) typedNew.facades++;
      for (const l of t.layers) add(`capa:${l.role}:${l.material}:${l.thicknessMm}`, l.role === 'exterior-finish' || l.role === 'interior-finish' ? 'walls' : 'partitions',
        ROLE[l.role] === l.material ? `${l.material} ${mm(l.thicknessMm)}` : `${ROLE[l.role]} · ${l.material} ${mm(l.thicknessMm)}`, net, r.wallId);
    }
    const lines = [...rows.values()];
    if (untyped.new) lines.push({key: 'sin-tipo:nuevo', chapter: 'partitions', description: 'Muros nuevos sin tipo (sin desglose)', unit: 'm2', value: untyped.new, walls: untyped.newWalls});
    if (untyped.demolished) lines.push({key: 'sin-tipo:demolicion', chapter: 'partitions', description: 'Demolición de muros sin tipo', unit: 'm2', value: untyped.demolished, walls: untyped.demolishedWalls});
    if (paintInt) lines.unshift({key: 'pintura:interior', chapter: 'walls', description: 'Pintura plástica en caras interiores', unit: 'm2', value: paintInt, walls: []});
    if (paintExt) lines.splice(1, 0, {key: 'pintura:exterior', chapter: 'walls', description: 'Pintura de fachada', unit: 'm2', value: paintExt, walls: []});
    for (const l of lines) l.value = Math.round(l.value * 100) / 100;
    const r2 = x => Math.round(x * 100) / 100;
    return {...res, lines, outer: {walls: outer.walls, painted: r2(outer.painted), notPainted: r2(outer.notPainted)},
      typedNew: {walls: typedNew.walls, facades: typedNew.facades, value: r2(typedNew.value)}, untyped: {new: r2(untyped.new), demolished: r2(untyped.demolished)}};
  }
  // Qué cambia frente al presupuesto de hoy, en frases.
  function compare(project, options = {}) {
    const m = measure(project, options), hoy = Object.fromEntries(today(project).map(l => [l.key, l.value])), out = [];
    const v = key => (m.lines.find(l => l.key === key) || {value: 0}).value, m2 = x => `${num(x)} m²`;
    if (m.outer.walls) {
      const real = m.walls.filter(r => r.typeId && r.status !== 'demolished' && m.types.find(x => x.id === r.typeId).use === 'facade').every(r => r.exteriorSide);
      const n = real ? (m.outer.walls === 1 ? 'una fachada' : `${m.outer.walls} fachadas`) : (m.outer.walls === 1 ? 'un muro con tipo de fachada' : `${m.outer.walls} muros con tipo de fachada`), both = m.outer.painted + m.outer.notPainted;
      const where = m.outer.notPainted && m.outer.painted ? `; de ella, ${m2(m.outer.painted)} va a «Pintura de fachada» y ${m2(m.outer.notPainted)} lleva revestimiento y no se pinta`
        : m.outer.painted ? ', que aquí va a «Pintura de fachada»' : ', que lleva revestimiento y no se pinta';
      out.push({key: 'paint', from: hoy.paint ?? 0, to: v('pintura:interior'),
        text: `La pintura interior pasa de ${m2(hoy.paint ?? 0)} a ${m2(v('pintura:interior'))}: hoy cuenta también la cara exterior de ${n} (${m2(both)})${where}.`});
    }
    if (m.typedNew.walls) {
      const k = m.lines.filter(l => l.key.startsWith('capa:')).length;
      out.push({key: 'partition-new', from: hoy['partition-new'] ?? 0, to: m.untyped.new,
        text: `Hoy, «Tabiquería nueva» junta ${m2(hoy['partition-new'] ?? 0)} de muro nuevo${m.typedNew.facades ? ` (incluidas ${m.typedNew.facades === 1 ? 'una fachada' : `${m.typedNew.facades} fachadas`})` : ''}; con tipo, ${m.typedNew.walls === 1 ? 'el muro se reparte' : `los ${m.typedNew.walls} muros se reparten`} en ${k} partidas por capa${m.untyped.new ? ` y ${m2(m.untyped.new)} sin tipo siguen juntos` : ''}.`});
    }
    const demTyped = m.lines.filter(l => l.key.startsWith('demolicion:'));
    if (demTyped.length) out.push({key: 'demolition', from: hoy.demolition ?? 0, to: hoy.demolition ?? 0,
      text: `La demolición mide lo mismo (${m2(hoy.demolition ?? 0)}) y ahora dice qué se derriba: ${demTyped.map(l => l.description.replace(/^Demolición de /, '')).join(', ')}${m.untyped.demolished ? `; ${m2(m.untyped.demolished)} sin tipo` : ''}.`});
    if (!out.length) out.push({key: 'none', text: 'Sin tipos de muro: las partidas son las de hoy.'});
    return {...m, today: today(project), changes: out};
  }
  // Las partidas de muros que el presupuesto del producto saca hoy, para comparar.
  function today(project) {
    const labels = {floor: 'Suelo', skirting: 'Rodapié', paint: 'Pintura plástica en paredes (caras netas)', newWalls: 'Tabiquería nueva',
      demolition: 'Demolición de tabiquería', door: 'Puertas', slidingDoor: 'Correderas', window: 'Ventanas'};
    return Draft.lines(project, {labels}).filter(l => ['paint', 'partition-new', 'demolition'].includes(l.key))
      .map(l => ({key: l.key, description: l.description, unit: l.quantity.unit, value: Math.round(l.quantity.value * 100) / 100}));
  }

  // ---------- escribir (solo lo que se pide, en una copia) ----------
  function ensure(p) {
    p.extensions = p.extensions || {};
    p.extensions[KEY] = p.extensions[KEY] || {version: VERSION, types: [], assign: {}};
    return p.extensions[KEY];
  }
  function assign(project, wallIds, typeId, {flip = false} = {}) {
    const p = Core.clone(project), ext = ensure(p);
    const ids = [...new Set(wallIds)];
    for (const id of ids) if (!p.walls.some(w => w.id === id)) throw Error('Ese muro no está en el proyecto: no se ha cambiado nada.');
    if (typeId === null) { for (const id of ids) delete ext.assign[id]; }
    else {
      let t = ext.types.find(x => x.id === typeId);
      if (!t) { const preset = PRESETS.find(x => x.id === typeId); if (!preset) throw Error('Tipo de muro desconocido: no se ha cambiado nada.'); t = clone(preset); ext.types.push(t); }
      for (const id of ids) ext.assign[id] = flip ? {type: typeId, flip: true} : {type: typeId};
    }
    // Los tipos que ya no usa nadie se quitan (los de partida siguen disponibles).
    const used = new Set(Object.values(ext.assign).map(a => a.type));
    ext.types = ext.types.filter(x => used.has(x.id));
    if (!ext.types.length && !Object.keys(ext.assign).length) delete p.extensions[KEY];
    if (p.extensions && !Object.keys(p.extensions).length) delete p.extensions;
    Core.validate(p, {strict: true});
    return p;
  }
  function defineType(project, type) {
    const errs = validateType(type);
    if (errs.length) throw Error(errs.join(' '));
    if (PRESETS.some(x => x.id === type.id)) throw Error('Ese id es de un tipo de partida: usa otro.');
    const p = Core.clone(project), ext = ensure(p);
    ext.types = ext.types.filter(x => x.id !== type.id).concat([{...clone(type), verified: false}]);
    Core.validate(p, {strict: true});
    return p;
  }
  // Propuesta inicial por el uso declarado (exterior → fachada, tabique → tabique de ladrillo). Nunca pisa un tipo puesto.
  function suggest(project) {
    const data = read(project), out = [];
    for (const w of project.walls || []) {
      if (data.assign[w.id] || w.status === 'demolished') continue;
      const s = sides(project, w), outside = (!s.left.length) !== (!s.right.length);
      const typeId = w.structure === 'exterior' || outside ? 'fachada-ladrillo-camara' : 'tabique-lhd';
      out.push({wallId: w.id, typeId, why: w.structure === 'exterior' ? 'declarado exterior' : outside ? 'da al exterior' : 'estancias a los dos lados'});
    }
    return out;
  }

  return {KEY, VERSION, TOLERANCE_MM, ROLE, PRESETS, validateType, read, sides, wallLabel, roomLabel, resolve, measure, compare, today, paintOf, assign, defineType, suggest, total};
});
