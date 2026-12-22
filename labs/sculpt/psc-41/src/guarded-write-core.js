/* SCULPT PSC-41 · Escritura protegida (laboratorio aislado, NO conectado al producto).
 * Principio tomado de pascalorg/editor@297a880 (MIT): packages/mcp/src/tools/apply-patch.ts, patch-guards.ts,
 * honest-patch-guard.ts, door-wall-top-guard.ts, packages/editor/src/lib/node-patch-preview.ts y
 * packages/core/src/agent-operations/set-checkpoint.ts. Reimplementado sobre FloorPlanProjectV1, sin copia literal.
 *
 * Un lote de operaciones (crear, cambiar, quitar) sobre muros, huecos, estancias, muebles y materiales:
 *   · pasa por guardas ORDENADAS; cada una rechaza con {code, opIndex, id, guard, message} o dice en notas lo que cambió;
 *   · es atómico: o entra entero o no entra nada; el proyecto de entrada nunca cambia;
 *   · se ve antes de aplicarse (cambios legibles y elementos afectados);
 *   · solo una persona lo confirma; al aplicarlo se revalida sobre el proyecto VIGENTE (ninguna copia guardada vale);
 *   · deja un deshacer exacto, que es otro lote y pasa por las mismas guardas;
 *   · los puntos de control recuerdan el proyecto con un nombre, dicen qué cambió desde entonces y vuelven a él con
 *     otro lote guardado.
 * Lee del producto, sin cambiarlo: FloorPlanCore (validate estricto, guardSave, wallFeaturesActive),
 * FloorPlanSchema (campos de cada elemento), FloorPlanLayoutReview (conflictos de muebles y puertas),
 * RubikAssistantDomainTools.revision (huella rv1), RubikProposalCore.checkFresh (vigencia ProposalV1) y
 * FloorPlanOpenings.guard (la guarda de tramo que usan todas las rutas del editor que crean o cambian un hueco).
 * UMD: window.RubikGuardedWriteLab / module.exports. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const deps = node ? {
    Core: require('../../../../js/project-core.js'), Schema: require('../../../../js/project-schema.js'),
    Review: require('../../../../js/layout-review.js'), Tools: require('../../../../js/assistant-domain-tools-core.js'),
    Proposal: require('../../../../js/proposal-core.js'), Openings: require('../../../../js/opening-edit.js')
  } : {Core: root.FloorPlanCore, Schema: root.FloorPlanSchema, Review: root.FloorPlanLayoutReview, Tools: root.RubikAssistantDomainTools, Proposal: root.RubikProposalCore, Openings: root.FloorPlanOpenings};
  const api = factory(deps);
  if (node) module.exports = api; else root.RubikGuardedWriteLab = api;
})(typeof self !== 'undefined' ? self : this, function (deps) {
  'use strict';
  const {Core, Schema, Review, Tools, Proposal, Openings} = deps;
  const VERSION = 'RubikGuardedBatchV1';
  const MAX_OPS = 40, MAX_CHECKPOINTS = 8, MAX_CHECKPOINT_ITEMS = 2000;
  const COLLECTIONS = Object.freeze({
    walls: {def: 'wall', prefix: 'wal_'}, openings: {def: 'opening', prefix: 'opn_'}, rooms: {def: 'room', prefix: 'rom_'},
    objects: {def: 'object', prefix: 'obj_'}, materials: {def: 'material', prefix: 'mat_'}
  });
  const OPS = ['create', 'update', 'delete'];
  const ACTORS = ['agent', 'person'];
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const FAMILY = {living: 'Salón', dining: 'Comedor', kitchen: 'Cocina', bedroom: 'Dormitorio', bathroom: 'Baño', toilet: 'Aseo',
    office: 'Despacho', hallway: 'Pasillo', storage: 'Trastero', laundry: 'Lavadero', terrace: 'Terraza', balcony: 'Balcón',
    garage: 'Garaje', utility: 'Cuarto de instalaciones'};
  const KIND = {door: 'puerta', 'sliding-door': 'corredera', window: 'ventana', opening: 'hueco de paso'};
  const OBJECT_TYPE = {sofa: 'Sofá', table: 'Mesa', bed: 'Cama', dresser: 'Aparador', chair: 'Silla', wardrobe: 'Armario'};
  const STATUS = {existing: 'existente', new: 'nuevo', demolished: 'a demoler'};
  const STRUCTURE = {exterior: 'exterior', partition: 'tabique', 'load-bearing': 'de carga', low: 'murete', unknown: 'sin indicar', other: 'otro'};
  const FIELD = {offsetMm: 'posición en el muro', widthMm: 'ancho', heightMm: 'alto', sillHeightMm: 'altura del alféizar', thicknessMm: 'grosor',
    status: 'estado', structure: 'uso', floorMaterialId: 'suelo', surfaceMaterialId: 'acabado', name: 'nombre', family: 'uso', kind: 'tipo',
    swing: 'giro', isEntrance: 'puerta de entrada', position: 'posición', rotationDeg: 'orientación', size: 'medidas', start: 'extremo inicial',
    end: 'extremo final', polygon: 'contorno', wallId: 'muro', countsTowardArea: 'cuenta en la superficie', source: 'origen',
    elevationMm: 'altura sobre el suelo', color: 'color', category: 'categoría', appearance: 'aspecto', roomId: 'estancia', type: 'tipo',
    labelAt: 'posición del rótulo', structureSource: 'fuente del uso', assetRef: 'modelo', curve: 'curva', heightEndMm: 'altura final'};
  const BLOCKING = new Set(['solape', 'puerta', 'escalera']);

  const clone = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const revision = p => Tools.revision(p);
  const m2 = v => `${(v / 1000).toFixed(2).replace('.', ',')} m`;

  // ---------- nombres visibles: nunca chino ni id ----------
  const shown = s => (typeof s === 'string' && s.trim() && !CJK.test(s) ? s.trim() : null);
  const roomName = r => shown(r && r.name) || FAMILY[r && r.family] || 'Estancia';
  const objectName = o => shown(o && o.name) || OBJECT_TYPE[o && o.type] || 'Mueble';
  const materialName = m => shown(m && m.name) || 'Material';
  function inside(q, ring) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
  const wallLength = w => Math.round(Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y));
  const wallKind = w => (w.structure === 'exterior' ? 'muro exterior' : w.structure === 'load-bearing' ? 'muro de carga' : w.structure === 'low' ? 'murete' : 'tabique');
  // Dónde está algo, por las estancias a 100 mm de cada cara: «entre Cocina y Comedor», «dentro de Dormitorio»,
  // «junto a Salón» (una sola cara con estancia), «suelto». `ks`: puntos del muro (0..1) que se miran.
  const join = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
  function place(project, w, ks) {
    const dx = w.end.x - w.start.x, dy = w.end.y - w.start.y, L = Math.hypot(dx, dy) || 1, n = {x: -dy / L, y: dx / L}, off = w.thicknessMm / 2 + 100;
    const look = s => { const f = []; for (const k of ks) { const q = {x: w.start.x + dx * k + n.x * off * s, y: w.start.y + dy * k + n.y * off * s}; const r = (project.rooms || []).find(x => inside(q, x.polygon)); if (r && !f.includes(r)) f.push(r); } return f; };
    const a = look(1), b = look(-1), names = [...new Set([...a, ...b].map(roomName))];
    if (!names.length) return 'suelto';
    if (!a.length || !b.length) return `junto a ${join(names)}`;
    return names.length === 1 ? `dentro de ${names[0]}` : `entre ${join(names)}`;
  }
  const wallPlace = (project, w) => `el ${wallKind(w)} ${place(project, w, [0.25, 0.5, 0.75])}`;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const FEMININE = new Set(['puerta', 'ventana', 'corredera']);
  // Con artículo: «la puerta de 0,80 m entre Salón y Cocina», «el tabique de 2,00 m dentro de Dormitorio».
  function the(project, collection, item) {
    const l = label(project, collection, item);
    if (collection === 'openings') return `${FEMININE.has(KIND[item.kind]) ? 'la' : 'el'} ${l}`;
    if (collection === 'walls') return `el ${l}`;
    if (collection === 'rooms') return `la estancia ${l}`;
    if (collection === 'materials') return `el material «${l}»`;
    return l;
  }
  function label(project, collection, item) {
    if (!item) return 'elemento';
    if (collection === 'walls') return `${wallKind(item)} de ${m2(wallLength(item))} ${place(project, item, [0.25, 0.5, 0.75])}`;
    if (collection === 'openings') {
      const w = (project.walls || []).find(x => x.id === item.wallId), L = w ? wallLength(w) : 0;
      const at = w && L ? place(project, w, [(item.offsetMm + item.widthMm / 2) / L]) : '';
      return `${KIND[item.kind] || 'hueco'} de ${m2(item.widthMm)}${at && at !== 'suelto' ? ` ${at}` : ''}`;
    }
    if (collection === 'rooms') return roomName(item);
    if (collection === 'objects') return objectName(item);
    return materialName(item);
  }
  const Label = (p, c, i) => cap(label(p, c, i));

  // ---------- rechazo ----------
  class Refusal extends Error {
    constructor(code, opIndex, id, message, extra = {}) { super(message); this.code = code; this.opIndex = opIndex; this.id = id; this.extra = extra; }
  }
  const refuse = (code, opIndex, id, message, extra) => { throw new Refusal(code, opIndex, id, message, extra); };

  // ---------- campos de cada elemento, del propio esquema del producto ----------
  const defOf = c => Schema.$defs[COLLECTIONS[c].def];
  const fieldsOf = c => Object.keys(defOf(c).properties || {});
  const requiredOf = c => defOf(c).required || [];
  const isMmKey = k => /Mm$/.test(k);

  // ---------- simulación: el lote sobre una copia, operación a operación ----------
  function find(scene, c, id) { const i = scene[c].findIndex(x => x.id === id); return i < 0 ? null : {i, item: scene[c][i]}; }
  function applyOp(scene, op) {
    const list = scene[op.collection];
    if (op.op === 'create') { const at = Number.isInteger(op.at) ? Math.max(0, Math.min(op.at, list.length)) : list.length; list.splice(at, 0, clone(op.item)); return; }
    const f = find(scene, op.collection, op.id);
    if (op.op === 'delete') { list.splice(f.i, 1); return; }
    if (op.replace) { list[f.i] = clone(op.data); return; }
    const next = clone(f.item);
    for (const [k, v] of Object.entries(op.data)) { if (v === null) delete next[k]; else next[k] = clone(v); }
    list[f.i] = next;
  }

  // ---------- registro de guardas ----------
  const guards = [];
  function registerGuard(g) {
    if (!g || typeof g.name !== 'string' || !Number.isFinite(g.order) || typeof g.run !== 'function') throw new TypeError('Guarda mal formada.');
    const at = guards.findIndex(x => x.name === g.name);
    if (at >= 0) guards[at] = g; else guards.push(g);
    guards.sort((a, b) => a.order - b.order);
  }
  const unregisterGuard = name => { const at = guards.findIndex(x => x.name === name); if (at >= 0) guards.splice(at, 1); };
  const listGuards = () => guards.map(g => ({name: g.name, order: g.order, codes: [...(g.codes || [])], what: g.what || ''}));

  // 10 · forma del lote
  registerGuard({name: 'forma', order: 10, codes: ['invalid_input', 'empty_batch', 'batch_too_large'], what: 'Un lote es una lista de operaciones cerradas: crear, cambiar o quitar un muro, hueco, estancia, mueble o material.',
    run(ctx) {
      const b = ctx.ops;
      if (!Array.isArray(b)) refuse('invalid_input', null, null, 'El lote debe ser una lista de operaciones.');
      if (!b.length) refuse('empty_batch', null, null, 'El lote no tiene ninguna operación.');
      if (b.length > MAX_OPS) refuse('batch_too_large', null, null, `Un lote admite como mucho ${MAX_OPS} operaciones y este tiene ${b.length}. Pártelo en pasos.`);
      b.forEach((op, i) => {
        if (!isObj(op) || !OPS.includes(op.op)) refuse('invalid_input', i, null, `La operación ${i + 1} no es «create», «update» ni «delete».`);
        if (!COLLECTIONS[op.collection]) refuse('invalid_input', i, null, `La operación ${i + 1} no dice sobre qué trabaja (muros, huecos, estancias, muebles o materiales).`);
        const allowed = {create: ['op', 'collection', 'item', 'at'], update: ['op', 'collection', 'id', 'data', 'replace'], delete: ['op', 'collection', 'id', 'cascade']}[op.op];
        const extra = Object.keys(op).filter(k => !allowed.includes(k));
        if (extra.length) refuse('invalid_input', i, op.id || null, `La operación ${i + 1} trae campos que no entiende: ${extra.join(', ')}.`);
        if (op.op === 'create' && (!isObj(op.item) || typeof op.item.id !== 'string')) refuse('invalid_input', i, null, `La operación ${i + 1} crea un elemento sin id.`);
        if (op.op !== 'create' && typeof op.id !== 'string') refuse('invalid_input', i, null, `La operación ${i + 1} no dice qué elemento cambia o quita.`);
        if (op.op === 'update' && (!isObj(op.data) || !Object.keys(op.data).length)) refuse('invalid_input', i, op.id, `La operación ${i + 1} no dice qué cambia.`);
        if ('cascade' in op && typeof op.cascade !== 'boolean') refuse('invalid_input', i, op.id, `En la operación ${i + 1}, «cascade» debe ser sí o no.`);
        if ('replace' in op && op.replace !== true) refuse('invalid_input', i, op.id, `En la operación ${i + 1}, «replace» solo puede ser sí.`);
        if ('at' in op && !(Number.isInteger(op.at) && op.at >= 0)) refuse('invalid_input', i, op.item && op.item.id, `En la operación ${i + 1}, «at» debe ser una posición de la lista.`);
      });
    }});

  // 15 · lo que el agente no puede hacer
  registerGuard({name: 'permisos', order: 15, codes: ['review_reserved', 'activation_pending'], what: 'El agente no marca nada como revisado por una persona, y nadie crea muros curvos o inclinados mientras no estén activados en RUBIK.',
    run(ctx) {
      ctx.ops.forEach((op, i) => {
        const data = op.op === 'create' ? op.item : op.op === 'update' ? op.data : null;
        if (!data) return;
        if (ctx.actor === 'agent' && isObj(data.source) && data.source.review === 'confirmed' && !(op.op === 'update' && same(data.source, (find(ctx.project, op.collection, op.id) || {}).item?.source)))
          refuse('review_reserved', i, op.id || data.id, 'Solo una persona puede dar un elemento por revisado. El agente lo deja «sin revisar».');
        if (op.collection === 'walls' && ((data.curve != null) || (data.heightEndMm != null)) && !Core.wallFeaturesActive()) {
          const was = op.op === 'update' ? (find(ctx.project, 'walls', op.id) || {}).item : null;
          const restates = was && (data.curve == null || same(data.curve, was.curve)) && (data.heightEndMm == null || data.heightEndMm === was.heightEndMm);
          if (!restates) refuse('activation_pending', i, op.id || data.id, 'Los muros curvos e inclinados todavía no están activados en RUBIK: no se pueden crear ni cambiar.');
        }
        if (ctx.actor === 'agent' && op.op === 'create' && ['walls', 'openings', 'rooms'].includes(op.collection) && !data.source) {
          op.item = {...data, source: {method: 'suggested', review: 'unreviewed'}};
          ctx.note(i, op.item.id, `${Label(ctx.project, op.collection, op.item)}: queda como propuesta del asistente, sin revisar.`);
        }
      });
    }});

  // 20 · identidad (sobre la escena según la deja cada operación)
  registerGuard({name: 'identidad', order: 20, codes: ['node_exists', 'invalid_id', 'not_found', 'deleted_in_batch', 'identity_change'], what: 'No se crea lo que ya existe, no se toca lo que no existe o el lote ya quitó, y un elemento no cambia de id.',
    run(ctx) {
      const scene = clone(ctx.project), gone = new Map();
      ctx.ops.forEach((op, i) => {
        const id = op.op === 'create' ? op.item.id : op.id;
        if (op.op === 'create') {
          if (find(scene, op.collection, id)) refuse('node_exists', i, id, `Ya existe un elemento con el id «${id}». Para sustituirlo, quítalo antes en el mismo lote.`);
          if (!id.startsWith(COLLECTIONS[op.collection].prefix) || !/^[A-Za-z0-9][A-Za-z0-9_-]{2,63}$/.test(id.slice(4)))
            refuse('invalid_id', i, id, `El id «${id}» no vale: debe empezar por «${COLLECTIONS[op.collection].prefix}» y llevar solo letras, cifras, guiones y guiones bajos.`);
        } else {
          if (gone.has(id)) refuse('deleted_in_batch', i, id, `La operación ${gone.get(id) + 1} de este mismo lote ya quita ese elemento.`);
          if (!find(scene, op.collection, id)) refuse('not_found', i, id, `No existe ese elemento (${id}) en el proyecto.`);
          if (op.op === 'update' && 'id' in op.data && op.data.id !== id) refuse('identity_change', i, id, 'Un elemento no puede cambiar de id: quítalo y crea otro.');
        }
        applyOp(scene, op);
        if (op.op === 'delete') gone.set(id, i);
      });
    }});

  // 30 · cada cambio hace lo que dice
  registerGuard({name: 'honestidad', order: 30, codes: ['unknown_field', 'field_required', 'no_change'], what: 'Un campo que el elemento no tiene se rechaza nombrándolo; vaciar un campo obligatorio se rechaza; lo que no cambia nada se omite y se dice; los milímetros se redondean y se dice.',
    run(ctx) {
      const scene = clone(ctx.project), keep = [], origin = [];
      ctx.ops.forEach((op, i) => {
        const fields = fieldsOf(op.collection), required = requiredOf(op.collection);
        const data = op.op === 'create' ? op.item : op.op === 'update' ? op.data : null;
        if (data) {
          const unknown = Object.keys(data).filter(k => !fields.includes(k));
          if (unknown.length) refuse('unknown_field', i, op.id || data.id, `${unknown.length > 1 ? 'Los campos' : 'El campo'} «${unknown.join('», «')}» no ${unknown.length > 1 ? 'existen' : 'existe'} en un ${{walls: 'muro', openings: 'hueco', rooms: 'estancia', objects: 'mueble', materials: 'material'}[op.collection]}: no se puede escribir.`);
          const rounded = [];
          const round = (o, path) => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'number' && (isMmKey(k) || ((k === 'x' || k === 'y') && path)) && !Number.isInteger(v) && Number.isFinite(v)) { o[k] = Math.round(v); rounded.push(FIELD[k] || FIELD[path] || k); } else if (isObj(v)) round(v, isMmKey(k) || ['position', 'start', 'end', 'labelAt', 'size'].includes(k) ? k : path); else if (Array.isArray(v)) v.forEach(p => isObj(p) && round(p, k)); } };
          round(data, null);
          if (rounded.length) ctx.note(i, op.id || data.id, `${Label(scene, op.collection, op.op === 'create' ? data : find(scene, op.collection, op.id).item)}: ${[...new Set(rounded)].join(', ')} redondeado al milímetro.`);
        }
        if (op.op === 'update' && !op.replace) {
          const cur = find(scene, op.collection, op.id).item, name = Label(scene, op.collection, cur);
          for (const [k, v] of Object.entries(op.data)) {
            if (v === null && required.includes(k)) refuse('field_required', i, op.id, `«${FIELD[k] || k}» es obligatorio en ${label(scene, op.collection, cur)}: no se puede vaciar.`);
            if ((v === null && !(k in cur)) || (v !== null && same(v, cur[k]))) delete op.data[k];
          }
          if (!Object.keys(op.data).length) { ctx.note(i, op.id, `${name}: la operación no cambia nada y se omite.`); applyOp(scene, {op: 'update', collection: op.collection, id: op.id, data: {}}); return; }
        }
        if (op.op === 'update' && op.replace) {
          const missing = required.filter(k => !(k in op.data));
          if (missing.length) refuse('field_required', i, op.id, `Para sustituir un elemento entero faltan campos obligatorios: ${missing.join(', ')}.`);
          if (op.data.id !== op.id) refuse('identity_change', i, op.id, 'Un elemento no puede cambiar de id: quítalo y crea otro.');
          if (same(op.data, find(scene, op.collection, op.id).item)) { ctx.note(i, op.id, `${Label(scene, op.collection, op.data)}: la operación no cambia nada y se omite.`); return; }
        }
        applyOp(scene, op); keep.push(op); origin.push(ctx.origin[i]);
      });
      ctx.ops = keep; ctx.origin = origin;   // las guardas siguientes siguen nombrando la operación por su número en el lote pedido
      if (!keep.length) refuse('no_change', null, null, 'Nada de lo que pide el lote cambia el proyecto.');
    }});

  // 40 · referencias: lo que depende de lo que se quita, y lo que se nombra debe existir
  registerGuard({name: 'referencias', order: 40, codes: ['has_dependents', 'in_use', 'dangling_reference'], what: 'Quitar un muro con huecos exige quitarlos con él (y se dice); no se quita un material o una estancia en uso; un hueco, un suelo o un acabado deben nombrar algo que existe.',
    run(ctx) {
      const scene = clone(ctx.project), out = [];
      ctx.ops.forEach((op, k) => {
        const i = ctx.origin[k];
        if (op.op === 'delete' && op.collection === 'walls') {
          const hosted = scene.openings.filter(o => o.wallId === op.id);
          const later = new Set(ctx.ops.slice(k + 1).filter(x => x.op === 'delete' && x.collection === 'openings').map(x => x.id));
          const left = hosted.filter(o => !later.has(o.id));
          const w = find(scene, 'walls', op.id).item;
          if (left.length && !op.cascade) refuse('has_dependents', i, op.id, `${Label(scene, 'walls', w)} tiene ${left.length === 1 ? 'un hueco' : `${left.length} huecos`} (${left.map(o => label(scene, 'openings', o)).join(', ')}). Quítalos antes o pide quitarlos con él.`, {dependents: left.map(o => o.id)});
          for (const o of left) {
            const d = {op: 'delete', collection: 'openings', id: o.id, cascaded: op.id};
            ctx.note(i, o.id, `Con ${the(scene, 'walls', w)} se quita también ${the(scene, 'openings', o)}.`);
            applyOp(scene, d); out.push({...d, opIndex: i});
          }
        }
        if (op.op === 'delete' && op.collection === 'materials') {
          const users = [...scene.rooms.filter(r => r.floorMaterialId === op.id).map(r => `el suelo de ${roomName(r)}`), ...scene.walls.filter(w => w.surfaceMaterialId === op.id).map(w => `el acabado de ${wallPlace(scene, w)}`)];
          if (users.length) refuse('in_use', i, op.id, `«${materialName(find(scene, 'materials', op.id).item)}» está en uso (${users.join(', ')}). Cámbialo antes.`);
        }
        if (op.op === 'delete' && op.collection === 'rooms') {
          const users = scene.objects.filter(o => o.roomId === op.id);
          if (users.length) refuse('in_use', i, op.id, `${roomName(find(scene, 'rooms', op.id).item)} tiene muebles asignados (${users.map(objectName).join(', ')}).`);
        }
        const item = op.op === 'create' ? op.item : op.op === 'update' ? {...find(scene, op.collection, op.id).item, ...op.data} : null;
        if (item) {
          const ref = (field, coll, what) => { if (item[field] != null && !find(scene, coll, item[field])) refuse('dangling_reference', i, item.id, `${cap(what)} «${item[field]}» no existe en el proyecto.`); };
          if (op.collection === 'openings') ref('wallId', 'walls', 'el muro');
          if (op.collection === 'rooms') ref('floorMaterialId', 'materials', 'el material de suelo');
          if (op.collection === 'walls') ref('surfaceMaterialId', 'materials', 'el material de acabado');
          if (op.collection === 'objects') ref('roomId', 'rooms', 'la estancia');
        }
        applyOp(scene, op); out.push({...op, opIndex: i});
      });
      ctx.applied = out;   // lo que de verdad se escribe, en orden, con las bajas en cascada
    }});

  // 50 · huecos en su muro (el principio de door-wall-top-guard: solo lo que el lote empeora)
  registerGuard({name: 'huecos', order: 50, codes: ['host_demolished', 'opening_outside_wall', 'openings_overlap', 'wall_too_low'], what: 'Un hueco cabe en su muro y no se monta sobre otro (la misma guarda que el editor de huecos), no supera la altura del muro y no se abre en un muro que se va a demoler. Solo se rechaza lo que el lote causa: lo que ya estaba así no bloquea.',
    run(ctx) {
      const before = ctx.project, after = ctx.next;
      const touchedWalls = new Set(), touched = new Set();
      for (const op of ctx.applied) {
        if (op.collection === 'openings' && op.op !== 'delete') touched.add(op.op === 'create' ? op.item.id : op.id);
        if (op.collection === 'walls' && op.op !== 'delete') touchedWalls.add(op.op === 'create' ? op.item.id : op.id);
      }
      const opIndexOf = (id, wallId) => { const r = [...ctx.applied].reverse().find(op => (op.op === 'create' ? op.item.id : op.id) === id || (wallId && op.collection === 'walls' && op.id === wallId)); return r ? r.opIndex : null; };
      const OUTSIDE = new Set(['before-start', 'past-end']);
      const tooLow = (p, o) => { const w = p.walls.find(x => x.id === o.wallId); return !!w && o.sillHeightMm + o.heightMm > w.heightMm; };
      for (const o of after.openings) {
        if (!touched.has(o.id) && !touchedWalls.has(o.wallId)) continue;
        const w = after.walls.find(x => x.id === o.wallId), was = before.openings.find(x => x.id === o.id), at = opIndexOf(o.id, o.wallId), name = cap(label(after, 'openings', o));
        if (!w) continue;   // un muro que no existe lo rechaza «referencias»
        if (w.status === 'demolished' && (!was || was.wallId !== o.wallId)) refuse('host_demolished', at, o.id, `${cap(the(after, 'walls', w))} está marcado para demoler: no se le abre un hueco nuevo.`);
        // La guarda del editor: fuera del muro, o un solape nuevo o mayor (un solape que ya existía no bloquea).
        // «Fuera del muro» y «más alto que el muro» no pueden venir de antes: el contrato ya los rechaza.
        for (const pr of Openings.guard(before, after, o.id)) {
          if (OUTSIDE.has(pr.code)) {
            refuse('opening_outside_wall', at, o.id, `${name} no cabe: ocupa de ${m2(o.offsetMm)} a ${m2(o.offsetMm + o.widthMm)} y el muro mide ${m2(wallLength(w))}.`, {productCode: pr.code}); }
          if (pr.code === 'overlap') { const other = after.openings.find(q => q.id === pr.other);
            refuse('openings_overlap', at, o.id, `${name} se monta ${Math.round(pr.overlapMm)} mm sobre ${the(after, 'openings', other)}.`, {with: pr.other, productCode: pr.code}); }
        }
        if (tooLow(after, o)) refuse('wall_too_low', at, o.id, `${name} llega a ${m2(o.sillHeightMm + o.heightMm)} y el muro solo tiene ${m2(w.heightMm)} de alto.`);
      }
    }});

  // 60 · el contrato del proyecto (FloorPlanProjectV1 estricto), la última palabra sobre la forma
  registerGuard({name: 'contrato', order: 60, codes: ['invalid_update'], what: 'El resultado cumple el contrato del proyecto (validación estricta del producto).',
    run(ctx) {
      try { Core.validate(ctx.next, {strict: true}); } catch (e) {
        const msg = String(e.message || e), m = /\/(walls|openings|rooms|objects|materials)\/([^/:]+)/.exec(msg);
        let id = null, idx = null;
        if (m) { const list = ctx.next[m[1]]; id = /^\d+$/.test(m[2]) ? (list[+m[2]] || {}).id : m[2]; const op = [...ctx.applied].reverse().find(o => (o.op === 'create' ? o.item.id : o.id) === id); idx = op ? op.opIndex : null; }
        const field = (/\/([A-Za-z]+)(?:\/[^/:]*)?:/.exec(msg) || [])[1], why = (/:\s*(.*)$/.exec(msg) || [])[1] || '';
        const human = /^minimum (\S+)/.test(why) ? `por debajo del mínimo (${why.split(' ')[1]}${isMmKey(field || '') ? ' mm' : ''})` : /^maximum (\S+)/.test(why) ? `por encima del máximo (${why.split(' ')[1]}${isMmKey(field || '') ? ' mm' : ''})`
          : /integer/.test(why) ? 'debe ser un número entero' : /unknown field/.test(why) ? 'campo desconocido' : /enum|one of/.test(why) ? 'valor no admitido' : 'no válido';
        refuse('invalid_update', idx, id, `El resultado no cumple el contrato del proyecto: ${FIELD[field] || field || 'un dato'} ${human}.`, {detail: msg.slice(0, 200)});
      }
    }});

  // 65 · la barrera de guardado del producto: ninguna pérdida de muros o huecos que el lote no haya dicho
  registerGuard({name: 'guardado', order: 65, codes: ['save_gate'], what: 'La barrera de guardado del producto (guardSave) solo admite perder los muros y huecos que el lote quita expresamente.',
    run(ctx) {
      const removed = ctx.applied.filter(o => o.op === 'delete' && o.collection === 'walls').map(o => o.id);
      const removedOpenings = ctx.applied.filter(o => o.op === 'delete' && o.collection === 'openings').map(o => o.id);
      ctx.intent = {projectId: ctx.project.id, removed, removedOpenings};
      const r = Core.guardSave(ctx.project, ctx.next, {intent: ctx.intent});
      if (!r.ok) refuse('save_gate', null, null, `La barrera de guardado lo rechaza: ${r.issues.map(x => x.code).join(', ')}.`, {issues: r.issues});
    }});

  // 70 · muebles y puertas: ningún conflicto NUEVO (FloorPlanLayoutReview)
  registerGuard({name: 'distribución', order: 70, codes: ['new_conflict'], what: 'La revisión de la distribución del producto no encuentra ningún solape, choque de puerta o escalera nuevo. Lo que ya existía no bloquea.',
    run(ctx) {
      const key = f => f.code + ':' + [...(f.objects || [])].sort().join('|');
      const was = new Set(Review.review(ctx.project).findings.filter(f => BLOCKING.has(f.code)).map(key));
      const now = Review.review(ctx.next).findings.filter(f => BLOCKING.has(f.code) && !was.has(key(f)));
      if (!now.length) return;
      const f = now[0], names = (f.objects || []).map(id => { const o = ctx.next.objects.find(x => x.id === id); if (o) return objectName(o); const q = ctx.next.openings.find(x => x.id === id); return q ? the(ctx.next, 'openings', q) : 'otro elemento'; });
      const op = [...ctx.applied].reverse().find(o => (f.objects || []).includes(o.op === 'create' ? o.item.id : o.id));
      const text = f.code === 'solape' ? `${names.join(' y ')} quedarían uno encima del otro.` : f.code === 'puerta' ? `La hoja de ${names[0]} chocaría con ${names.slice(1).join(' y ')} al abrir.` : `${names.join(' y ')} quedarían sobre la escalera.`;
      refuse('new_conflict', op ? op.opIndex : null, op ? (op.op === 'create' ? op.item.id : op.id) : null, `La revisión de la distribución encuentra un conflicto nuevo: ${text}`, {conflicts: now.map(x => ({code: x.code, objects: x.objects}))});
    }});

  // ---------- diferencias legibles ----------
  function value(project, k, v) {
    if (v === undefined || v === null) return k === 'swing' ? 'sin giro' : k === 'isEntrance' ? 'no' : '—';
    if (isMmKey(k) && typeof v === 'number') return m2(v);
    if (k === 'status') return STATUS[v] || v;
    if (k === 'structure') return STRUCTURE[v] || v;
    if (k === 'kind') return KIND[v] || v;
    if (k === 'family') return FAMILY[v] || v;
    if (k === 'floorMaterialId' || k === 'surfaceMaterialId') return materialName((project.materials || []).find(m => m.id === v));
    if (k === 'rotationDeg') return `${v}°`;
    if (k === 'swing' && v === '—') return 'sin giro';
    if (k === 'swing') return `bisagra ${v.hinge === 'start' ? 'A' : 'B'}, abre hacia ${v.side === 'left' ? 'la izquierda' : 'la derecha'}`;
    if (k === 'isEntrance' || k === 'countsTowardArea') return v ? 'sí' : 'no';
    if (k === 'name') return shown(v) || '(nombre no latino)';
    if (k === 'size') return `${m2(v.widthMm)} × ${m2(v.depthMm)}`;
    if (k === 'source') return v.review === 'confirmed' ? 'revisado' : 'sin revisar';
    if (isObj(v) && 'x' in v) return `(${m2(v.x)}, ${m2(v.y)})`;
    return typeof v === 'object' ? 'cambiado' : String(v);
  }
  function moveText(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, part = (d, neg, pos) => (d ? `${Math.abs(d)} mm ${d < 0 ? neg : pos}` : '');
    return [part(dx, 'a la izquierda', 'a la derecha'), part(dy, 'hacia arriba', 'hacia abajo')].filter(Boolean).join(' y ') + ' en el plano';
  }
  function describe(before, after, applied) {
    return applied.map(op => {
      const id = op.op === 'create' ? op.item.id : op.id, c = op.collection;
      if (op.op === 'create') { const it = after[c].find(x => x.id === id); return {opIndex: op.opIndex, kind: 'create', collection: c, id, text: `Nuevo: ${the(after, c, it)}.`, fields: []}; }
      if (op.op === 'delete') { const it = before[c].find(x => x.id === id); return {opIndex: op.opIndex, kind: 'delete', collection: c, id, cascaded: op.cascaded || null, text: `Se quita ${the(before, c, it)}${op.cascaded ? ', con su muro' : ''}.`, fields: []}; }
      const a = before[c].find(x => x.id === id), b = after[c].find(x => x.id === id), keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => !same(a[k], b[k]));
      const fields = keys.map(k => ({field: k, before: a[k] ?? null, after: b[k] ?? null,
        text: k === 'position' ? `se mueve ${moveText(a.position, b.position)}` : `${FIELD[k] || k}: ${value(before, k, a[k])} → ${value(after, k, b[k])}`}));
      return {opIndex: op.opIndex, kind: 'update', collection: c, id, text: `${Label(before, c, a)}: ${fields.map(f => f.text).join('; ')}.`, fields};
    });
  }

  // ---------- deshacer exacto: otro lote ----------
  function inverse(before, applied) {
    const created = [], updated = new Map(), deleted = [];
    for (const op of applied) {
      const id = op.op === 'create' ? op.item.id : op.id;
      if (op.op === 'create') created.push({c: op.collection, id});
      else if (op.op === 'update') { const k = op.collection + ':' + id; if (!updated.has(k) && before[op.collection].some(x => x.id === id)) updated.set(k, {c: op.collection, id}); }
      else { const i = before[op.collection].findIndex(x => x.id === id); if (i >= 0) deleted.push({c: op.collection, id, i}); }
    }
    const order = Object.keys(COLLECTIONS);
    const ops = [];
    // primero lo que creó el lote (huecos antes que muros), luego lo cambiado, luego lo quitado en su sitio original
    for (const x of created.reverse().sort((a, b) => (a.c === 'openings' ? -1 : 0) - (b.c === 'openings' ? -1 : 0))) ops.push({op: 'delete', collection: x.c, id: x.id});
    for (const x of updated.values()) if (!deleted.some(d => d.c === x.c && d.id === x.id)) ops.push({op: 'update', collection: x.c, id: x.id, replace: true, data: clone(before[x.c].find(y => y.id === x.id))});
    for (const x of deleted.sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c) || a.i - b.i)) ops.push({op: 'create', collection: x.c, at: x.i, item: clone(before[x.c][x.i])});
    return ops;
  }

  // ---------- revisar (vista previa): nunca escribe ----------
  /* preview(proyecto, lote, {actor}) → {ok:true, ops, applied, next, base, nextRevision, notes, diff, affected, intent, undo}
   *                                   | {ok:false, refusal:{code, opIndex, id, guard, message, ...}} */
  function preview(project, batch, {actor = 'agent'} = {}) {
    if (!ACTORS.includes(actor)) return {ok: false, refusal: {code: 'not_authorized', opIndex: null, id: null, guard: null, message: 'Solo escriben el asistente o una persona.'}};
    const original = clone(project), ctx = {project: original, ops: clone(batch), origin: Array.isArray(batch) ? batch.map((_, i) => i) : [], actor, notes: [], applied: [], next: null, intent: null,
      note(opIndex, id, text) { this.notes.push({opIndex, id, text}); }};
    let current = null;
    try {
      for (const g of guards) {
        current = g.name;
        if (g.order >= 50 && !ctx.next) { ctx.next = clone(original); for (const op of ctx.applied) applyOp(ctx.next, op); }
        const extra = g.run(ctx);
        if (Array.isArray(extra)) for (const t of extra) ctx.note(null, null, String(t));
      }
    } catch (e) {
      if (!(e instanceof Refusal)) throw e;
      if (!same(original, project)) throw new Error('Una guarda ha cambiado el proyecto de entrada.');
      return {ok: false, applied: false, refusal: {code: e.code, opIndex: e.opIndex, id: e.id, guard: current, message: e.message, ...e.extra}};
    }
    if (!same(original, project)) throw new Error('Una guarda ha cambiado el proyecto de entrada.');
    const diff = describe(original, ctx.next, ctx.applied);
    const affected = {created: [], updated: [], deleted: []};
    for (const d of diff) affected[{create: 'created', update: 'updated', delete: 'deleted'}[d.kind]].push(d.id);
    return {ok: true, ops: ctx.ops, applied: ctx.applied.map(({opIndex, cascaded, ...op}) => op), next: ctx.next,
      base: {kind: 'revision', value: revision(original)}, nextRevision: revision(ctx.next), notes: ctx.notes, diff, affected,
      intent: ctx.intent, undo: inverse(original, ctx.applied)};
  }

  // ---------- propuesta → confirmación (persona) → aplicar revalidando ----------
  let seq = 0;
  function propose(project, batch, {actor = 'agent', title = ''} = {}) {
    const p = preview(project, batch, {actor});
    const id = `lote_${(++seq).toString(36)}`;
    if (!p.ok) return {version: VERSION, id, projectId: project.id, actor, title, state: 'blocked', batch: clone(batch), refusal: p.refusal};
    return {version: VERSION, id, projectId: project.id, actor, title, state: 'proposed', batch: clone(batch), base: p.base, nextRevision: p.nextRevision,
      diff: p.diff, notes: p.notes, affected: p.affected};
  }
  function confirm(proposal, {by} = {}) {
    if (by !== 'person') return {ok: false, error: {code: 'not_authorized', message: 'Solo una persona confirma un cambio; el asistente no puede confirmarse a sí mismo.'}};
    if (!proposal || proposal.state !== 'proposed') return {ok: false, error: {code: 'conflict', message: 'Esa propuesta no está pendiente de confirmar.'}};
    return {ok: true, proposal: {...proposal, state: 'confirmed'}};
  }
  function apply(project, proposal) {
    if (!proposal || proposal.version !== VERSION) return {ok: false, error: {code: 'invalid_input', message: 'No es un lote de este laboratorio.'}};
    if (proposal.projectId !== project.id) return {ok: false, error: {code: 'not_authorized', message: 'La propuesta es de otro proyecto.'}};
    if (proposal.state !== 'confirmed') return {ok: false, error: {code: 'not_confirmed', message: 'Falta que una persona confirme el cambio.'}};
    const fresh = Proposal.checkFresh(proposal.base, revision(project));
    if (!fresh.ok) return {ok: false, error: {code: fresh.legacyCode, internal: fresh.code, message: 'El proyecto ha cambiado desde la propuesta: hay que revisarla de nuevo.'}};
    const p = preview(project, proposal.batch, {actor: proposal.actor});   // nada guardado se da por bueno
    if (!p.ok) return {ok: false, error: {code: p.refusal.code, message: p.refusal.message}, refusal: p.refusal};
    if (p.nextRevision !== proposal.nextRevision) return {ok: false, error: {code: 'preview_changed', message: 'El resultado ya no es el que se revisó.'}};
    return {ok: true, project: p.next, revision: p.nextRevision, intent: p.intent, diff: p.diff, notes: p.notes,
      undo: {version: VERSION, projectId: project.id, actor: 'person', title: `Deshacer: ${proposal.title || 'cambio'}`, batch: p.undo, base: {kind: 'revision', value: p.nextRevision}, expect: proposal.base.value}};
  }
  // El deshacer es otro lote: pasa por las mismas guardas y debe devolver exactamente la revisión anterior.
  function undo(project, ticket) {
    const fresh = Proposal.checkFresh(ticket.base, revision(project));
    if (!fresh.ok) return {ok: false, error: {code: fresh.legacyCode, message: 'El proyecto ha cambiado después de aplicar: el deshacer ya no es seguro.'}};
    const p = preview(project, ticket.batch, {actor: 'person'});
    if (!p.ok) return {ok: false, error: {code: p.refusal.code, message: p.refusal.message}, refusal: p.refusal};
    if (p.nextRevision !== ticket.expect) return {ok: false, error: {code: 'preview_changed', message: 'Deshacer no devolvería el proyecto anterior exacto.'}};
    return {ok: true, project: p.next, revision: p.nextRevision, intent: p.intent, diff: p.diff};
  }

  // ---------- puntos de control (van con la sesión, no con el proyecto) ----------
  const emptySession = () => ({checkpoints: {}, made: 0});
  function checkpoint(session, project, name) {
    const s = session || emptySession(), n = typeof name === 'string' ? name.trim() : '';
    if (!n) return {ok: false, error: {code: 'name_required', message: 'Pon un nombre al punto de control, por ejemplo «antes del asistente».'}};
    const names = Object.keys(s.checkpoints), replaced = names.includes(n);
    if (!replaced && names.length >= MAX_CHECKPOINTS) return {ok: false, error: {code: 'too_many_checkpoints', message: `Una sesión guarda como mucho ${MAX_CHECKPOINTS} puntos de control. Usa uno de los nombres que ya tiene para sustituirlo.`}};
    const size = Object.keys(COLLECTIONS).reduce((t, c) => t + (project[c] || []).length, 0);
    if (size > MAX_CHECKPOINT_ITEMS) return {ok: false, error: {code: 'scene_too_large', message: `El proyecto tiene ${size} elementos; un punto de control guarda como mucho ${MAX_CHECKPOINT_ITEMS}.`}};
    const next = {checkpoints: {...s.checkpoints, [n]: {name: n, order: s.made, revision: revision(project), projectId: project.id, snapshot: clone(project)}}, made: s.made + 1};
    return {ok: true, session: next, name: n, replaced, revision: next.checkpoints[n].revision};
  }
  function since(session, project, name) {
    const cp = session && session.checkpoints[name];
    if (!cp) return {ok: false, error: {code: 'not_found', message: 'No hay ningún punto de control con ese nombre.'}};
    if (cp.projectId !== project.id) return {ok: false, error: {code: 'not_authorized', message: 'Ese punto de control es de otro proyecto.'}};
    const rows = [], then = cp.snapshot;
    for (const c of Object.keys(COLLECTIONS)) {
      const a = new Map((then[c] || []).map(x => [x.id, x])), b = new Map((project[c] || []).map(x => [x.id, x]));
      for (const [id, x] of b) if (!a.has(id)) rows.push({kind: 'added', collection: c, id, text: `Nuevo: ${the(project, c, x)}.`});
      for (const [id, x] of a) if (!b.has(id)) rows.push({kind: 'removed', collection: c, id, text: `Quitado: ${the(then, c, x)}.`});
      for (const [id, x] of b) if (a.has(id) && !same(a.get(id), x)) { const keys = [...new Set([...Object.keys(a.get(id)), ...Object.keys(x)])].filter(k => !same(a.get(id)[k], x[k])); rows.push({kind: 'changed', collection: c, id, fields: keys, text: `${Label(project, c, x)}: cambia ${keys.map(k => FIELD[k] || k).join(', ')}.`}); }
    }
    return {ok: true, name, same: revision(project) === cp.revision, changes: rows};
  }
  // Volver a un punto de control es otro lote (de la persona), con sus guardas.
  function restoreBatch(session, project, name) {
    const cp = session && session.checkpoints[name];
    if (!cp) return {ok: false, error: {code: 'not_found', message: 'No hay ningún punto de control con ese nombre.'}};
    if (cp.projectId !== project.id) return {ok: false, error: {code: 'not_authorized', message: 'Ese punto de control es de otro proyecto.'}};
    const then = cp.snapshot, ops = [], order = Object.keys(COLLECTIONS);
    for (const c of ['openings', ...order.filter(x => x !== 'openings')]) for (const x of project[c] || []) if (!then[c].some(y => y.id === x.id)) ops.push({op: 'delete', collection: c, id: x.id});
    for (const c of order) for (const x of project[c] || []) { const y = then[c].find(z => z.id === x.id); if (y && !same(x, y)) ops.push({op: 'update', collection: c, id: x.id, replace: true, data: clone(y)}); }
    for (const c of order) (then[c] || []).forEach((y, i) => { if (!project[c].some(x => x.id === y.id)) ops.push({op: 'create', collection: c, at: i, item: clone(y)}); });
    if (!ops.length) return {ok: false, error: {code: 'no_change', message: 'El proyecto ya está como en ese punto de control.'}};
    return {ok: true, batch: ops, expect: cp.revision};
  }

  return Object.freeze({VERSION, MAX_OPS, MAX_CHECKPOINTS, COLLECTIONS, registerGuard, unregisterGuard, listGuards, preview, propose, confirm, apply, undo,
    checkpoint, since, restoreBatch, emptySession, revision, label, the, wallPlace, roomName, objectName, wallLength});
});
