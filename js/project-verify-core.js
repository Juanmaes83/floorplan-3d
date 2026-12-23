/* PSC-05 · Verificación honesta del proyecto (tanda 1, 23/12/2026: «Archivo → Verificar proyecto», js/project-verify-ui.js): un informe único, agrupado, que dice también lo que NO comprobó
 * (núcleo puro: sin DOM, sin red).
 *
 * Principio del donante (pascalorg/editor, packages/core/src/agent-operations: verify-scene.ts, scene-issue-groups.ts,
 * scene-check-policy.ts y scene-review.ts, MIT), reimplementado:
 *  · un REGISTRO de comprobaciones con orden; cada una dice qué encontró y en qué estado quedó;
 *  · hallazgos tipados, AGRUPADOS por clase y ordenados: primero lo que impide usar la casa (sin acceso, puerta que no
 *    abre, proyecto inválido), las notas informativas al final; las notas no cuentan como «hay problemas»;
 *  · una POLÍTICA que quita lo repetido cuando dos comprobaciones dicen lo mismo, y lo declara;
 *  · lo que no se pudo comprobar se dice, no se calla (el donante: «a plugin's, not checked here»);
 *  · una REVISIÓN «desde la verificación anterior»: qué se creó, cambió o borró, por clase, y qué hallazgos son nuevos,
 *    cuáles se resolvieron y cuáles siguen.
 *
 * Reúne lo que RUBIK ya comprueba por separado, usado en solo lectura: validador estricto (project-core), avisos W1–W4
 * (tracing-core), referencias orientativas de plan (plan-validation-core), revisión de distribución (layout-review),
 * materiales (PSC-78, js/material-list-core.js) y, si se le da, el diagnóstico del servidor MCP (tools/rubik-mcp). Añade una
 * comprobación propia: acceso a cada estancia por sus huecos.
 *
 * Nunca dice «cumple» ni «correcto»: como mucho, «sin avisos en lo comprobado». No es una comprobación normativa ni
 * estructural. UMD: window.FloorPlanVerify / module.exports. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const deps = node
    ? {Core: require('./project-core.js'), Tracing: require('./tracing-core.js'),
       Plan: require('./plan-validation-core.js'), Layout: require('./layout-review.js'),
       Materials: require('./material-list-core.js')}
    : {Core: root.FloorPlanCore, Tracing: root.FloorPlanTracing, Plan: root.FloorPlanValidation, Layout: root.FloorPlanLayoutReview, Materials: root.FloorPlanMaterialList};
  const api = factory(deps);
  if (node) module.exports = api; else root.FloorPlanVerify = api;
})(typeof self !== 'undefined' ? self : globalThis, function (deps) {
  'use strict';
  const {Core, Tracing, Plan, Layout, Materials} = deps;

  const DOOR_STOPPED_DEG = 30;      // como el donante: una hoja que se para antes de 30° no deja pasar
  const IDS_PER_KIND = 12;          // la revisión enumera como mucho estos ids por clase (los recuentos son exactos)
  const PROBE_MM = 60;
  // Paso abierto (planta abierta: salón, comedor, recibidor sin tabique entre ellos). Tanda 1, 23/12/2026: el proyecto de
  // ejemplo del producto daba 11 estancias «sin acceso» porque solo se miraban los huecos.
  const OPEN_PASSAGE_MM = 600, OPEN_SAMPLE_MM = 100, OPEN_REACH_MM = 150, WALL_TOL_MM = 20;
  const KINDS = ['walls', 'openings', 'rooms', 'objects', 'materials', 'measurements'];
  const KIND_LABEL = {walls: 'Muros', openings: 'Huecos', rooms: 'Estancias', objects: 'Objetos', materials: 'Materiales', measurements: 'Cotas'};
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const OPENING = {window: 'Ventana', door: 'Puerta', 'sliding-door': 'Corredera', opening: 'Hueco de paso'};
  const STRUCTURE = {exterior: 'Muro exterior', 'load-bearing': 'Muro de carga', partition: 'Tabique', low: 'Murete'};
  const OBJECT = {sofa: 'Sofá', table: 'Mesa', bed: 'Cama', dresser: 'Aparador'};

  // Títulos de grupo y prioridad (0 impide usar la casa · 1 aviso · 3 nota). Una clase no listada es un aviso.
  const CODES = {
    'invalid': {title: 'El proyecto no pasa el validador estricto', priority: 0},
    'room-unreachable': {title: 'Estancia sin acceso', priority: 0},
    'no-entrance': {title: 'Sin puerta de entrada', priority: 0},
    'door-blocked': {title: 'Puerta que no llega a abrir', priority: 0},
    'door-swing': {title: 'Puerta que roza al abrir', priority: 1},
    'overlap': {title: 'Muebles que se solapan', priority: 1},
    'clearance': {title: 'Muebles demasiado juntos', priority: 2},
    'W1': {title: 'Geometría pendiente de revisar', priority: 1},
    'W2': {title: 'Contorno de estancia lejos de los muros', priority: 1},
    'W3': {title: 'Objeto fuera de su estancia o dentro de un muro', priority: 1},
    'W4': {title: 'Escala no confirmada: medidas orientativas', priority: 3},
    'door-opening-width': {title: 'Puerta más estrecha que la referencia orientativa', priority: 1},
    'passage-opening-height': {title: 'Paso más bajo que la referencia orientativa', priority: 1},
    'bedroom-area': {title: 'Dormitorio por debajo de la referencia orientativa de superficie', priority: 1},
    'stair-width': {title: 'Escalera más estrecha que la referencia orientativa', priority: 1},
    'material-unused': {title: 'Material declarado sin uso', priority: 3},
    'material-duplicate': {title: 'Material repetido con otro nombre', priority: 3},
    'catalog-orphan': {title: 'Vínculo de catálogo sin objeto', priority: 3},
    'material-other': {title: 'Referencia de material en un sitio sin medir', priority: 3},
    'spatial-relation': {title: 'Elemento sin estancia clara', priority: 2}
  };
  const titleOf = code => (CODES[code] || {title: code}).title;
  const priorityOf = f => f.severity === 'info' ? 3 : (CODES[f.code]?.priority ?? 1);

  // ---- nombres visibles (nunca chino; sin ids técnicos cuando hay algo mejor) --------------------------------------
  function inside(pt, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  const roomAt = (p, pt) => (p.rooms || []).find(r => Array.isArray(r.polygon) && r.polygon.length >= 3 && inside(pt, r.polygon)) || null;
  function distToSegment(pt, a, b) {
    const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((pt.x - a.x) * vx + (pt.y - a.y) * vy) / l2)) : 0;
    return Math.hypot(pt.x - (a.x + vx * t), pt.y - (a.y + vy * t));
  }
  /** Pares de estancias que se tocan a lo largo de al menos OPEN_PASSAGE_MM sin ningún muro en pie entre ellas. Se mide por
   *  muestras cada OPEN_SAMPLE_MM sobre el contorno de cada estancia; un muro curvo se aproxima por su cuerda. */
  function openLinks(p, rooms, walls) {
    const blocked = pt => walls.some(w => distToSegment(pt, w.start, w.end) <= (w.thicknessMm || 0) / 2 + WALL_TOL_MM);
    const open = new Map();
    for (const r of rooms) {
      const poly = r.polygon;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b.x - a.x, b.y - a.y);
        if (!L) continue;
        const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
        for (let s = OPEN_SAMPLE_MM / 2; s < L; s += OPEN_SAMPLE_MM) {
          const pt = {x: a.x + ux * s, y: a.y + uy * s};
          for (const k of [1, -1]) {
            const q = {x: pt.x - uy * k * OPEN_REACH_MM, y: pt.y + ux * k * OPEN_REACH_MM};
            if (inside(q, poly)) continue;
            const other = rooms.find(x => x !== r && inside(q, x.polygon));
            if (!other || blocked(pt) || blocked({x: (pt.x + q.x) / 2, y: (pt.y + q.y) / 2})) continue;
            const key = r.id + '>' + other.id; open.set(key, (open.get(key) || 0) + OPEN_SAMPLE_MM);
          }
        }
      }
    }
    return [...open].filter(([, mm]) => mm >= OPEN_PASSAGE_MM).map(([key]) => key.split('>'));
  }
  function probe(w, s, side) {
    const dx = w.end.x - w.start.x, dy = w.end.y - w.start.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, d = side * ((w.thicknessMm || 0) / 2 + PROBE_MM);
    return {x: w.start.x + ux * s - uy * d, y: w.start.y + uy * s + ux * d};
  }
  function namer(p, displayName) {
    const show = (name, fallback) => { const t = typeof name === 'string' ? name.trim() : ''; return t && !CJK.test(t) ? t : fallback; };
    const dn = displayName || show;
    const room = id => { const i = (p.rooms || []).findIndex(r => r.id === id); return i < 0 ? 'Estancia' : dn(p.rooms[i].name, `Estancia ${i + 1}`); };
    const sides = (w, s) => [...new Set([1, -1].map(k => roomAt(p, probe(w, s, k))).map(r => r ? room(r.id) : 'exterior'))];
    return function name(id) {
      if (id === p.id) return 'El proyecto';
      const w = (p.walls || []).find(x => x.id === id);
      if (w) { const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), rs = new Set(); for (let s = 150; s < L; s += 300) for (const r of sides(w, s)) rs.add(r); return `${STRUCTURE[w.structure] || 'Muro'} · ${[...rs].join(' / ')}`; }
      const o = (p.openings || []).find(x => x.id === id);
      if (o) { const host = (p.walls || []).find(x => x.id === o.wallId); return `${OPENING[o.kind] || 'Hueco'} ${o.widthMm} mm${host ? ' · ' + sides(host, o.offsetMm + o.widthMm / 2).join(' / ') : ''}`; }
      if ((p.rooms || []).some(r => r.id === id)) return room(id);
      const ob = (p.objects || []).find(x => x.id === id);
      if (ob) return dn(ob.name, OBJECT[ob.type] || 'Objeto');
      const m = (p.materials || []).find(x => x.id === id);
      if (m) return dn(m.name, 'Material');
      return 'Elemento';
    };
  }

  // ---- comprobaciones registradas ---------------------------------------------------------------------------------
  // run(project, ctx) → {status: 'checked'|'partial'|'not_run'|'failed', findings: [...], notChecked: [...], reason?}
  // Un hallazgo: {code, severity: 'warning'|'info', message, elements: [ids], measured?, reference?, unit?}
  const checks = [];
  /** Añade (o sustituye, por id) una comprobación. Las que el producto conecte se registran igual. */
  function unregister(id) { const at = checks.findIndex(c => c.id === id); if (at >= 0) checks.splice(at, 1); return at >= 0; }
  function register(check) {
    const at = checks.findIndex(c => c.id === check.id);
    if (at >= 0) checks[at] = check; else checks.push(check);
    checks.sort((a, b) => a.order - b.order);
  }

  register({id: 'contract', order: 0, label: 'Contrato del proyecto', source: 'FloorPlanCore.validate (estricto)', run(p) {
    try { Core.validate(p, {strict: true}); return {status: 'checked', findings: [], notChecked: []}; }
    catch (e) {
      return {status: 'failed', findings: [{code: 'invalid', severity: 'warning', message: `El validador estricto rechaza el proyecto: ${e.message}`, elements: []}],
        notChecked: [{what: 'Otros errores del contrato', why: 'El validador informa solo del primero: corrígelo y vuelve a verificar.'}]};
    }
  }});

  register({id: 'tracing', order: 10, label: 'Coherencia del dibujo (W1–W4)', source: 'FloorPlanTracing.warnings', run(p) {
    const findings = Tracing.warnings(p).map(w => ({code: w.code, severity: w.code === 'W4' ? 'info' : 'warning', message: w.message, elements: [w.id]}));
    return {status: 'checked', findings, notChecked: []};
  }});

  register({id: 'access', order: 20, label: 'Acceso a cada estancia', source: 'PSC-05 (grafo de huecos)', run(p, ctx) {
    const active = new Map(p.walls.filter(w => w.status !== 'demolished').map(w => [w.id, w]));
    const links = [], entrances = [];
    for (const o of p.openings) {
      if (o.kind === 'window') continue;
      const w = active.get(o.wallId); if (!w) continue;
      const s = o.offsetMm + o.widthMm / 2, a = roomAt(p, probe(w, s, 1)), b = roomAt(p, probe(w, s, -1));
      if (a && b) { if (a.id !== b.id) links.push([a.id, b.id]); }
      else if (a || b) entrances.push({opening: o.id, room: (a || b).id});
    }
    const rooms = p.rooms.filter(r => Array.isArray(r.polygon) && r.polygon.length >= 3);
    links.push(...openLinks(p, rooms, [...active.values()]));
    // Sin entrada no se llega a ninguna estancia: la comprobación lo dice todo y la política quita lo repetido.
    const noEntrance = !entrances.length && rooms.length ? [{code: 'no-entrance', severity: 'warning', message: 'Ninguna puerta ni paso da al exterior: no hay por dónde entrar.', elements: [p.id]}] : [];
    const seen = new Set(entrances.map(e => e.room)), queue = [...seen];
    while (queue.length) { const r = queue.shift(); for (const [a, b] of links) for (const [x, y] of [[a, b], [b, a]]) if (x === r && !seen.has(y)) { seen.add(y); queue.push(y); } }
    const findings = noEntrance.concat(rooms.filter(r => !seen.has(r.id)).map(r => ({code: 'room-unreachable', severity: 'warning', elements: [r.id],
      message: `No se llega a «${ctx.name(r.id)}» desde la entrada por ninguna puerta, paso ni tramo abierto.`})));
    return {status: 'checked', findings, notChecked: [{what: 'Paso libre hasta cada puerta', why: 'El acceso se mide por huecos y por tramos abiertos de al menos 600 mm sin muro entre estancias (topología): no comprueba anchura útil ni muebles en el camino; los barridos de puerta los revisa la distribución.'}]};
  }});

  register({id: 'plan', order: 30, label: 'Referencias orientativas de plan', source: 'FloorPlanValidation.inspectPlan', run(p, ctx) {
    const r = Plan.inspectPlan(p, {setbackMm: ctx.input.setbackMm}), findings = [], missing = new Map();
    for (const f of r.findings) {
      if (f.status === 'review') findings.push({code: f.kind, severity: 'warning', elements: [f.id], measured: f.measured, reference: f.reference, unit: f.unit,
        message: `${ctx.name(f.id)}: ${fmt(f.measured)} ${f.unit}, por debajo de la referencia orientativa de ${fmt(f.reference)} ${f.unit}.`});
      else { const list = missing.get(f.kind) || []; list.push(f.id); missing.set(f.kind, list); }
    }
    const WHAT = {'declared-room-height': ['Altura libre de las estancias', 'Falta el techo declarado'], 'door-opening-width': ['Anchura de puertas', 'Falta la anchura'],
      'passage-opening-height': ['Altura de pasos', 'Falta la altura'], 'bedroom-area': ['Superficie de dormitorios', 'Falta el contorno'], 'stair-headroom': ['Altura libre de escaleras', 'Falta el perfil de lo que hay encima'], 'stair-width': ['Anchura de escaleras', 'Falta la anchura']};
    const notChecked = [...missing].map(([kind, ids]) => ({aspect: kind, elements: ids, what: (WHAT[kind] || [kind])[0], why: `${(WHAT[kind] || [, 'Sin dato'])[1]} en ${ids.length} ${ids.length === 1 ? 'elemento' : 'elementos'}: ${ids.map(ctx.name).join(', ')}.`}));
    if (r.setback.status === 'insufficient-data') notChecked.push({what: 'Retranqueo a la parcela', why: r.setback.reason === 'setback-reference' ? 'No se ha indicado la distancia de referencia.' : 'Falta la parcela o la posición del edificio en ella.'});
    else if (r.setback.status === 'review') findings.push({code: 'setback', severity: 'warning', elements: [p.id], message: 'El edificio queda más cerca del lindero que la referencia indicada, o fuera de la parcela.'});
    notChecked.push({what: 'Normativa', why: 'Las referencias (puertas 700/900 mm, pasos 2100 mm, dormitorio 9 m²) son orientativas: no sustituyen la normativa aplicable.'});
    return {status: missing.size || r.setback.status === 'insufficient-data' ? 'partial' : 'checked', findings, notChecked};
  }});

  register({id: 'layout', order: 40, label: 'Distribución: solapes, holguras y puertas', source: 'FloorPlanLayoutReview.review', run(p, ctx) {
    const r = Layout.review(p, {clearanceMm: ctx.input.clearanceMm ?? null, label: o => ctx.name(o.id)});
    const findings = r.findings.map(f => {
      if (f.code === 'puerta') {
        const stopped = Number.isFinite(f.measurementDeg) && f.measurementDeg < DOOR_STOPPED_DEG;
        return {code: stopped ? 'door-blocked' : 'door-swing', severity: 'warning', elements: f.objects, measured: f.measurementDeg, unit: '°', message: f.message, evidence: f.evidence};
      }
      return {code: f.code === 'solape' ? 'overlap' : f.code === 'holgura' ? 'clearance' : f.code, severity: 'warning', elements: f.objects || [], measured: f.measurementMm, reference: f.thresholdMm, unit: 'mm', message: f.message};
    });
    const notChecked = [];
    // Si hay puertas concretas sin bisagra, se listan ellas; el aviso general sobraría.
    const ASPECT = {solapes: 'overlap', holgura: 'clearance', puertas: 'door'};
    for (const [k, c] of Object.entries(r.checks)) if (c.status !== 'checked' && !(k === 'puertas' && r.skipped.some(s => s.check === 'puertas') && c.status === 'partial' && !/incompleta/i.test(c.reason || ''))) notChecked.push({what: {solapes: 'Solapes entre muebles', holgura: 'Holgura entre muebles', puertas: 'Barrido de puertas'}[k] || k, why: c.reason || 'Incompleto.', aspect: ASPECT[k]});
    for (const s of r.skipped) notChecked.push({what: 'Barrido de puertas', why: `${ctx.name(s.id)}: ${s.reason}`, element: s.id, elements: [s.id]});
    for (const u of r.unsupported) notChecked.push({what: 'Fuera del alcance de la revisión', why: u.reason});
    return {status: r.status === 'checked' ? 'checked' : r.status === 'insufficient_evidence' ? 'not_run' : 'partial', findings, notChecked};
  }});

  register({id: 'materials', order: 50, label: 'Materiales y productos', source: 'PSC-78 (lista de materiales)', run(p, ctx) {
    const b = Materials.book(p), c = b.checks, findings = [];
    for (const u of c.unused) findings.push({code: 'material-unused', severity: 'info', elements: [u.materialId], message: `«${ctx.name(u.materialId)}» está declarado y nada lo usa.`});
    for (const d of c.duplicates) findings.push({code: 'material-duplicate', severity: 'info', elements: [d.keep, ...d.drop], message: `${d.drop.map(id => '«' + ctx.name(id) + '»').join(', ')} es igual que «${ctx.name(d.keep)}».`});
    for (const o of c.orphanLinks) findings.push({code: 'catalog-orphan', severity: 'info', elements: [], message: `El vínculo de catálogo ${o.sku || ''} apunta a un objeto que ya no existe.`});
    for (const o of b.others) findings.push({code: 'material-other', severity: 'info', elements: [o.materialId], message: `«${ctx.name(o.materialId)}» se usa en ${o.at}, un sitio que la lista no sabe medir.`});
    return {status: 'checked', findings, notChecked: [{what: 'Medición del peto', why: 'La longitud del peto depende de la cubierta, que no se calcula aquí.'}]};
  }});

  register({id: 'mcp', order: 60, label: 'Diagnóstico del servidor MCP', source: 'tools/rubik-mcp (diagnose)', run(p, ctx) {
    const d = ctx.input.diagnostics;
    if (!d) return {status: 'not_run', findings: [], notChecked: [], reason: 'Solo se ejecuta en Node, con el servidor MCP; en el navegador no está disponible.'};
    const findings = [], notChecked = [];
    for (const f of d.findings || []) {
      if (f.category === 'scale') findings.push({code: 'W4', severity: 'info', elements: [f.elementId || p.id], message: f.note || 'Escala no confirmada.', from: 'mcp'});
      else if (f.category === 'provenance') findings.push({code: 'W1', severity: 'warning', elements: [f.elementId], message: 'Origen sin revisar.', from: 'mcp'});
      else if (f.rule === 'door.swing_optional') notChecked.push({what: 'Barrido de puertas', why: `${ctx.name(f.elementId)}: ${f.evidence}`, element: f.elementId, from: 'mcp'});
      else if (f.category === 'spatial_relation') findings.push({code: 'spatial-relation', severity: 'warning', elements: [f.elementId], from: 'mcp', mcpKind: f.elementType,
        message: `${ctx.name(f.elementId)}: ${f.evidence?.status === 'ambiguous' ? 'toca más de una estancia o un muro' : 'no se asocia a ninguna estancia'}.`});
      else findings.push({code: f.category || 'mcp', severity: f.severity === 'info' ? 'info' : 'warning', elements: f.elementId ? [f.elementId] : [], message: typeof f.evidence === 'string' ? f.evidence : (f.rule || 'Hallazgo del diagnóstico.'), from: 'mcp'});
    }
    if (d.truncated) notChecked.push({what: 'Hallazgos del diagnóstico', why: `Se muestran ${d.findings.length} de ${d.totalFindings}.`});
    return {status: d.status === 'blocked' ? 'failed' : 'checked', findings, notChecked};
  }});

  const fmt = n => n === null || n === undefined ? 'sin dato' : Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100).replace('.', ',');

  // ---- política: lo repetido no se cuenta dos veces, y se dice ------------------------------------------------------
  const POLICY = [
    {id: 'mcp-repeats-tracing', text: 'El diagnóstico MCP repite un aviso W1 o W4 del dibujo', test: (f, all) => f.from === 'mcp' && ['W1', 'W4'].includes(f.code) && all.some(g => !g.from && g.code === f.code && g.elements[0] === f.elements[0])},
    {id: 'mcp-repeats-w3', text: 'El diagnóstico MCP señala un objeto que W3 ya da por fuera de su estancia', test: (f, all) => f.from === 'mcp' && f.code === 'spatial-relation' && f.mcpKind === 'objects' && all.some(g => g.code === 'W3' && g.elements[0] === f.elements[0])},
    {id: 'unreachable-without-entrance', text: 'Sin entrada, ninguna estancia tiene acceso: basta con decirlo una vez', test: (f, all) => f.code === 'room-unreachable' && all.some(g => g.code === 'no-entrance')}
  ];
  const NOT_CHECKED_POLICY = {id: 'same-door-twice', text: 'Una puerta sin bisagra registrada aparece una sola vez en «sin comprobar»'};

  // ---- informe -----------------------------------------------------------------------------------------------------
  /** Verifica el proyecto. input: {clearanceMm?, setbackMm?, diagnostics?, displayName?}. */
  function verify(project, input = {}) {
    const name = namer(project, input.displayName), ctx = {input, name};
    const runs = [], all = [], notChecked = [];
    let blocked = false;
    for (const check of checks) {
      if (blocked) { runs.push({id: check.id, label: check.label, source: check.source, status: 'not_run', reason: 'El proyecto no pasa el validador: corrígelo y vuelve a verificar.', count: 0}); continue; }
      let r;
      try { r = check.run(project, ctx); }
      catch (e) { r = {status: 'failed', findings: [], notChecked: [], reason: 'La comprobación falló: ' + String(e.message || e).slice(0, 200)}; }
      for (const f of r.findings) all.push({...f, check: check.id});
      for (const n of r.notChecked) notChecked.push({...n, check: check.id});
      runs.push({id: check.id, label: check.label, source: check.source, status: r.status, reason: r.reason || null, count: r.findings.length});
      if (check.id === 'contract' && r.status === 'failed') blocked = true;
    }
    // Política.
    const dropped = [];
    const findings = all.filter(f => { const rule = POLICY.find(x => x.test(f, all)); if (rule) { dropped.push({rule: rule.id, text: rule.text, code: f.code}); return false; } return true; });
    const seenDoor = new Set(), notes = [];
    for (const n of notChecked) {
      if (n.element && n.what === 'Barrido de puertas') { if (seenDoor.has(n.element)) { dropped.push({rule: NOT_CHECKED_POLICY.id, text: NOT_CHECKED_POLICY.text, code: 'not-checked'}); continue; } seenDoor.add(n.element); }
      notes.push(n);
    }
    findings.forEach(f => { f.title = titleOf(f.code); f.priority = priorityOf(f); f.key = `${f.check}|${f.code}|${[...f.elements].sort().join(',')}`; f.names = f.elements.map(name); });
    findings.sort((a, b) => a.priority - b.priority);
    const groups = group(findings, name);
    const hasIssues = findings.some(f => f.severity !== 'info');
    const incomplete = runs.filter(r => r.status !== 'checked');
    const verdict = blocked ? {state: 'blocked', text: 'Bloqueado: el proyecto no es válido y no se ha comprobado nada más.'}
      : hasIssues ? {state: 'findings', text: verdictText(findings)}
      : incomplete.length ? {state: 'partial', text: 'Sin avisos en lo comprobado, pero hay comprobaciones incompletas o sin ejecutar.'}
      : {state: 'clear', text: 'Sin avisos en lo comprobado.'};
    return {project: {id: project.id, name: name(project.id) === 'El proyecto' ? (typeof project.name === 'string' && !CJK.test(project.name) ? project.name : 'Proyecto') : 'Proyecto'},
      verdict, hasIssues, findings, groups, checks: runs, notChecked: notes, policy: dropped,
      disclaimer: 'No es una comprobación normativa ni estructural: reúne lo que RUBIK sabe medir y dice lo que no.'};
  }

  function verdictText(findings) {
    const warn = findings.filter(f => f.severity !== 'info'), grave = warn.filter(f => f.priority === 0).length, notes = findings.length - warn.length;
    return `Con avisos: ${warn.length} ${warn.length === 1 ? 'aviso' : 'avisos'}${grave ? ` (${grave === warn.length && grave === 1 ? 'impide' : grave + (grave === 1 ? ' impide' : ' impiden')} usar la vivienda)` : ''} y ${notes} ${notes === 1 ? 'nota' : 'notas'}.`;
  }

  /** Agrupa por clase, en orden de prioridad; cada grupo dice cuántos hallazgos hay y qué elementos toca. */
  function group(findings, name) {
    const groups = new Map();
    findings.forEach((f, index) => {
      const g = groups.get(f.code) || {code: f.code, title: f.title, priority: f.priority, severity: 'info', count: 0, elements: [], indexes: [], message: f.message};
      g.count++; g.indexes.push(index); g.priority = Math.min(g.priority, f.priority);
      if (f.severity !== 'info') g.severity = 'warning';
      for (const id of f.elements) { const e = g.elements.find(x => x.id === id); if (e) e.count++; else g.elements.push({id, name: name(id), count: 1}); }
      groups.set(f.code, g);
    });
    for (const g of groups.values()) if (g.count > 1) g.message = `${g.count} hallazgos${g.elements.length ? ` en ${g.elements.length} elementos` : ''}.`;
    return [...groups.values()].sort((a, b) => a.priority - b.priority);
  }

  // ---- desde la verificación anterior ----------------------------------------------------------------------------------
  function canonical(v) { return Array.isArray(v) ? '[' + v.map(canonical).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}' : JSON.stringify(v); }
  /** Qué cambió entre dos estados del proyecto, por clase, y qué hallazgos son nuevos, se resolvieron o siguen. */
  function since(before, after, reports = {}) {
    const groups = [];
    for (const kind of KINDS) {
      const a = new Map((before[kind] || []).map(x => [x.id, canonical(x)])), b = new Map((after[kind] || []).map(x => [x.id, canonical(x)]));
      const created = [...b.keys()].filter(id => !a.has(id)), deleted = [...a.keys()].filter(id => !b.has(id)), changed = [...b.keys()].filter(id => a.has(id) && a.get(id) !== b.get(id));
      if (created.length + deleted.length + changed.length) {
        const cap = ids => ids.slice().sort().slice(0, IDS_PER_KIND);
        groups.push({kind, label: KIND_LABEL[kind], created: created.length, changed: changed.length, deleted: deleted.length, ids: {created: cap(created), changed: cap(changed), deleted: cap(deleted)}});
      }
    }
    const ra = reports.before || verify(before), rb = reports.after || verify(after);
    const ka = new Map(ra.findings.map(f => [f.key, f])), kb = new Map(rb.findings.map(f => [f.key, f]));
    // «Resuelto» solo si se volvió a comprobar y ya no aparece. Si la comprobación no se ejecutó, o lo que lo medía quedó
    // sin comprobar (se quitó la holgura mínima, la puerta perdió su bisagra), no está resuelto: ya no se comprueba.
    const gone = ra.findings.filter(f => !kb.has(f.key));
    const unverifiedIn = f => {
      const run = rb.checks.find(c => c.id === f.check);
      if (!run || run.status === 'not_run' || run.status === 'failed') return true;
      const family = f.code.startsWith('door-') ? 'door' : f.code;
      return rb.notChecked.some(n => n.check === f.check && ((n.aspect && (n.aspect === f.code || n.aspect === family) && (!n.elements || n.elements.some(id => f.elements.includes(id)))) || (n.elements && !n.aspect && n.elements.some(id => f.elements.includes(id)))));
    };
    return {groups, totals: groups.reduce((t, g) => ({created: t.created + g.created, changed: t.changed + g.changed, deleted: t.deleted + g.deleted}), {created: 0, changed: 0, deleted: 0}),
      findings: {added: rb.findings.filter(f => !ka.has(f.key)), resolved: gone.filter(f => !unverifiedIn(f)), unverified: gone.filter(unverifiedIn), kept: rb.findings.filter(f => ka.has(f.key))}};
  }

  return Object.freeze({DOOR_STOPPED_DEG, IDS_PER_KIND, CODES, POLICY, register, unregister, get: id => checks.find(c => c.id === id) || null, checks: () => checks.map(c => ({id: c.id, order: c.order, label: c.label, source: c.source})), verify, since, group});
});
