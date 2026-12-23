/* Tanda 1 (23/12/2026) · Tres documentos del proyecto en «Archivo», junto a «Abrir lámina». Solo LEEN el proyecto,
 * salvo «Guardar marcas», que escribe el campo `mark` por FloorPlanApp.applyOpeningMarks (un paso de deshacer).
 *   · Verificar proyecto (PSC-05, js/project-verify-core.js): informe único con lo comprobado y lo NO comprobado.
 *   · Lista de materiales (PSC-78, js/material-list-core.js): por estancia, exterior, totales, productos y CSV.
 *   · Cuadro de carpintería (PSC-36, js/carpentry-schedule-core.js + js/carpentry-marks-core.js): marcas guardadas de
 *     dos formas (campo del hueco y mapa del expediente) y CSV; la lámina dibuja las marcas guardadas.
 * Texto de interfaz en español o inglés (en chino, inglés: nunca se escribe chino literal en el código). Los textos que
 * generan los núcleos están en español. Todo nombre visible pasa por FloorPlanDisplayName / roomDisplay. */
(function () {
  'use strict';
  const app = window.FloorPlanApp, Core = window.FloorPlanCore;
  const Verify = window.FloorPlanVerify, List = window.FloorPlanMaterialList, Carpentry = window.FloorPlanCarpentry, Marks = window.FloorPlanCarpentryMarks;
  if (!app || !Core || !Verify || !List || !Carpentry || !Marks) return;
  const tr = (es, en) => (typeof LANG !== 'undefined' && LANG === 'es') ? es : en;
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const GENERIC = new Set(['Elemento', 'Item']);
  // Nombre visible: el embudo del producto; si solo puede dar un genérico, el respaldo concreto del núcleo («Estancia 2»).
  const show = (name, fallback) => {
    const t = typeof name === 'string' ? name.trim() : '';
    if (!t) return fallback;
    const d = typeof window.FloorPlanDisplayName === 'function' ? window.FloorPlanDisplayName(t) : (CJK.test(t) ? '' : t);
    return !d || (GENERIC.has(d) && CJK.test(t)) ? fallback : d;
  };
  const roomName = (name, room) => { try { if (room && typeof roomDisplay === 'function') return roomDisplay(room); } catch {} return show(name, ''); };
  const say = m => { if (typeof toast === 'function') toast(m, 4500); };
  const save = (name, text, type) => { const blob = new Blob([text], {type}); if (typeof download === 'function') download(name, blob); };
  const fmt = n => n === null || n === undefined ? '—' : (Math.round(n * 100) / 100).toLocaleString(tr('es-ES', 'en-GB'));
  const slug = () => String(app.project?.id || 'proyecto').replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 48);
  function el(tag, text, parent, cls) { const n = document.createElement(tag); if (text !== undefined && text !== null) n.textContent = String(text); if (cls) n.className = cls; parent?.append(n); return n; }
  function table(parent, head, rows, cls) {
    const t = el('table', null, parent, 'pd-table' + (cls ? ' ' + cls : '')), h = el('tr', null, el('thead', null, t)), b = el('tbody', null, t);
    for (const c of head) el('th', c, h).scope = 'col';
    for (const r of rows) { const tr_ = el('tr', null, b); r.forEach((c, i) => { const td = el('td', c, tr_); if (typeof c === 'number' || /^\d[\d.,\s]*( m²| m| mm)?$/.test(String(c))) td.classList.add('num'); if (i === 0) td.classList.add('first'); }); }
    return t;
  }

  // ── Diálogo común ───────────────────────────────────────────────────────────────────────────────────────────────────
  function shell(id, titles) {
    const dialog = el('dialog', null, document.body, 'pd-dialog'); dialog.id = id; dialog.setAttribute('aria-labelledby', id + 'Title'); dialog.setAttribute('data-assistant-inline', '');
    const head = el('div', null, dialog, 'pd-head'), title = el('h2', null, head); title.id = id + 'Title'; title.tabIndex = -1;
    const close = el('button', null, head, 'btn pd-close'); close.type = 'button'; close.onclick = () => dialog.close();
    const body = el('div', null, dialog, 'pd-body'), actions = el('div', null, dialog, 'pd-actions');
    let focus = null;
    dialog.addEventListener('close', () => { focus?.focus?.({preventScroll: true}); focus = null; });
    const relabel = () => { title.textContent = tr(...titles); close.textContent = tr('Cerrar', 'Close'); };
    return {dialog, body, actions, relabel, open(render) { focus = document.activeElement; relabel(); render(); if (!dialog.open) dialog.showModal(); title.focus(); }};
  }
  const anchor = () => document.querySelector('#openSheet') || document.querySelector('#exportPng');
  const entries = [];
  function entry(id, titles, onOpen) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = id;
    b.onclick = () => { b.closest('details')?.removeAttribute('open'); onOpen(); };
    entries.push([b, titles]); return b;
  }
  const relabelEntries = () => { for (const [b, t] of entries) b.textContent = tr(...t); };

  // ── PSC-05 · Verificar proyecto ─────────────────────────────────────────────────────────────────────────────────────
  const STATE = {blocked: ['Bloqueado', 'Blocked'], findings: ['Con avisos', 'With warnings'], partial: ['Incompleto', 'Incomplete'], clear: ['Sin avisos en lo comprobado', 'No warnings in what was checked']};
  const RUN = {checked: ['Comprobado', 'Checked'], partial: ['Parcial', 'Partial'], not_run: ['Sin ejecutar', 'Not run'], failed: ['Falló', 'Failed']};
  const previous = new Map();   // projectId → {project, report}: «desde la verificación anterior», solo en esta sesión
  let clearanceMm = null;
  const verify = shell('verifyDialog', ['Verificar proyecto', 'Check project']);
  function renderVerify() {
    const {body, actions} = verify, p = app.project; body.replaceChildren(); actions.replaceChildren();
    const report = Verify.verify(p, {clearanceMm, displayName: show});
    const box = el('div', null, body, 'pd-verdict'); box.dataset.state = report.verdict.state;
    el('strong', tr(...STATE[report.verdict.state]), box); el('p', report.verdict.text, box);
    el('p', report.disclaimer, body, 'pd-note');
    if (tr('es', 'en') === 'en') el('p', 'The findings below are written in Spanish.', body, 'pd-note');
    // Holgura mínima: sin valor por defecto (D-PSC05-3); al darla, la revisión de holguras se ejecuta.
    const row = el('label', null, body, 'pd-field'); el('span', tr('Holgura mínima entre muebles (mm, opcional)', 'Minimum clearance between furniture (mm, optional)'), row);
    const input = el('input', null, row); input.type = 'number'; input.min = '0'; input.step = '50'; input.id = 'verifyClearance'; input.value = clearanceMm ?? '';
    input.onchange = () => { const v = Number(input.value); clearanceMm = input.value === '' || !Number.isFinite(v) || v < 0 ? null : Math.round(v); renderVerify(); };
    const g = el('section', null, body, 'pd-section'); el('h3', tr('Hallazgos', 'Findings'), g);
    if (!report.groups.length) el('p', tr('Ningún hallazgo en lo comprobado.', 'No findings in what was checked.'), g, 'pd-muted');
    for (const grp of report.groups) {
      const item = el('div', null, g, 'pd-group'); item.dataset.priority = grp.priority; item.dataset.severity = grp.severity; item.dataset.code = grp.code;
      el('strong', `${grp.title} · ${grp.count}`, item); el('p', grp.message, item);
      if (grp.elements.length) el('p', grp.elements.slice(0, 8).map(e => e.name).join(' · ') + (grp.elements.length > 8 ? ' …' : ''), item, 'pd-muted');
    }
    const n = el('section', null, body, 'pd-section'); el('h3', tr('No comprobado', 'Not checked'), n);
    const ul = el('ul', null, n);
    for (const x of report.notChecked) { const li = el('li', null, ul); el('strong', x.what + ': ', li); el('span', x.why, li); }
    const c = el('section', null, body, 'pd-section'); el('h3', tr('Comprobaciones', 'Checks'), c);
    table(c, [tr('Comprobación', 'Check'), tr('Estado', 'Status'), tr('Hallazgos', 'Findings')], report.checks.map(r => [r.label, tr(...(RUN[r.status] || [r.status, r.status])) + (r.reason ? ` · ${r.reason}` : ''), r.count]));
    const prev = previous.get(p.id);
    if (prev) {
      const d = Verify.since(prev.project, p, {before: prev.report, after: report}), s = el('section', null, body, 'pd-section');
      el('h3', tr('Desde la verificación anterior', 'Since the previous check'), s);
      el('p', tr(`Elementos creados ${d.totals.created} · cambiados ${d.totals.changed} · borrados ${d.totals.deleted}.`, `Elements created ${d.totals.created} · changed ${d.totals.changed} · deleted ${d.totals.deleted}.`), s);
      el('p', tr(`Hallazgos nuevos ${d.findings.added.length} · resueltos ${d.findings.resolved.length} · ya no comprobados ${d.findings.unverified.length} · siguen ${d.findings.kept.length}.`,
        `Findings new ${d.findings.added.length} · resolved ${d.findings.resolved.length} · no longer checked ${d.findings.unverified.length} · still there ${d.findings.kept.length}.`), s).dataset.since = 'true';
    }
    previous.set(p.id, {project: JSON.parse(JSON.stringify(p)), report});
    const again = el('button', tr('Verificar de nuevo', 'Check again'), actions, 'btn'); again.type = 'button'; again.id = 'verifyAgain'; again.onclick = renderVerify;
  }

  // ── PSC-78 · Lista de materiales ────────────────────────────────────────────────────────────────────────────────────
  const STATUS = {estimated: ['Estimada', 'Estimated'], measured: ['Medida', 'Measured'], unavailable: ['No disponible', 'Not available']};
  const unit = u => u === 'm2' ? 'm²' : u;
  const list = shell('materialListDialog', ['Lista de materiales', 'Material list']);
  function renderList() {
    const {body, actions} = list, p = app.project; body.replaceChildren(); actions.replaceChildren();
    const book = List.book(p, {displayName: (name, kind, fallback) => show(name, fallback)});
    el('p', tr('Cantidades del proyecto (las mismas de «Cantidades del proyecto»). Orientativas: verifica in situ antes de pedir material.',
      'Quantities from the project (the same as «Project quantities»). Indicative: verify on site before ordering.'), body, 'pd-note');
    if (tr('es', 'en') === 'en') el('p', 'Item names and notes are written in Spanish.', body, 'pd-note');
    const finRow = f => [f.label, f.materialName || f.fallback || '—', f.qty === null ? '—' : `${fmt(f.qty)} ${unit(f.unit)}`, tr(...(STATUS[f.status] || [f.status, f.status])), (f.notes || []).join('; ')];
    const head = [tr('Partida', 'Item'), tr('Material', 'Material'), tr('Cantidad', 'Quantity'), tr('Estado', 'Status'), tr('Notas', 'Notes')];
    for (const r of book.rooms) {
      const s = el('section', null, body, 'pd-section'); s.dataset.room = r.roomId;
      el('h3', `${r.name}${r.areaM2 !== null ? ` · ${fmt(r.areaM2)} m²` : ''}`, s);
      table(s, head, r.finishes.map(finRow));
      if (r.openings.length) el('p', tr(`Carpintería: ${r.openings.length} ${r.openings.length === 1 ? 'hueco' : 'huecos'} (ver «Cuadro de carpintería»).`, `Joinery: ${r.openings.length} ${r.openings.length === 1 ? 'opening' : 'openings'} (see «Joinery schedule»).`), s, 'pd-muted');
      if (r.items.length) el('p', tr('Mobiliario: ', 'Furniture: ') + r.items.map(i => i.product ? i.product.displayName : i.name).join(' · '), s, 'pd-muted');
    }
    const out = el('section', null, body, 'pd-section'); el('h3', tr('Exterior', 'Exterior'), out);
    const outRows = [...book.outside.finishes, ...(book.outside.parapet ? [book.outside.parapet] : [])].map(finRow);
    if (outRows.length) table(out, head, outRows); else el('p', tr('Sin acabados exteriores.', 'No exterior finishes.'), out, 'pd-muted');
    const tot = el('section', null, body, 'pd-section'); el('h3', tr('Totales por material', 'Totals by material'), tot);
    table(tot, [tr('Material', 'Material'), tr('Categoría', 'Category'), tr('Suelo', 'Floor'), tr('Paredes', 'Walls'), tr('Dónde', 'Where')],
      book.totals.map(t => [t.name, t.categoryLabel, `${fmt(t.floorM2)} m²`, `${fmt(t.wallM2)} m²`, t.where.join(' · ') || tr('Sin uso', 'Unused')]));
    if (book.products.length) {
      const pr = el('section', null, body, 'pd-section'); el('h3', tr('Mobiliario y productos', 'Furniture and products'), pr);
      table(pr, [tr('Producto', 'Product'), tr('Referencia', 'Reference'), tr('Unidades', 'Units'), tr('Estancias', 'Rooms')], book.products.map(x => [x.label, x.sku || '—', x.count, x.rooms.join(' · ')]));
    }
    const ch = book.checks, warn = el('section', null, body, 'pd-section'); el('h3', tr('Comprobaciones', 'Checks'), warn);
    const ul = el('ul', null, warn), li = t => el('li', t, ul);
    if (ch.unused.length) li(tr('Sin uso: ', 'Unused: ') + ch.unused.map(u => u.name).join(', '));
    if (ch.duplicates.length) for (const d of ch.duplicates) li(tr(`Iguales: ${d.dropNames.join(', ')} = ${d.keepName}`, `Identical: ${d.dropNames.join(', ')} = ${d.keepName}`));
    if (ch.broken.length) li(tr(`Referencias a materiales que no existen: ${ch.broken.length}`, `References to missing materials: ${ch.broken.length}`));
    if (ch.orphanLinks.length) li(tr(`Vínculos de catálogo sin objeto: ${ch.orphanLinks.length}`, `Catalogue links without an object: ${ch.orphanLinks.length}`));
    if (book.others.length) li(tr(`Referencias que la lista no sabe medir: ${book.others.map(o => o.materialName || o.materialId).join(', ')}`, `References the list cannot measure: ${book.others.map(o => o.materialName || o.materialId).join(', ')}`));
    li(ch.agree.floor && ch.agree.uses ? tr('La lista concuerda con las cantidades del proyecto.', 'The list agrees with the project quantities.') : tr('Atención: la lista no concuerda con las cantidades del proyecto.', 'Warning: the list does not agree with the project quantities.')).dataset.agree = String(ch.agree.floor && ch.agree.uses);
    const csv = el('button', tr('Descargar CSV', 'Download CSV'), actions, 'btn'); csv.type = 'button'; csv.id = 'materialListCsv';
    csv.onclick = () => { save(`lista-materiales-${slug()}.csv`, List.toCsv(List.book(app.project, {displayName: (name, kind, fallback) => show(name, fallback)})), 'text/csv;charset=utf-8'); say(tr('Lista de materiales descargada (CSV).', 'Material list downloaded (CSV).')); };
  }

  // ── PSC-36 · Cuadro de carpintería ──────────────────────────────────────────────────────────────────────────────────
  const KIND = {door: ['Puerta abatible', 'Hinged door'], 'sliding-door': ['Puerta corredera', 'Sliding door'], window: ['Ventana', 'Window'], opening: ['Hueco de paso', 'Passage opening']};
  const HAND = {derecha: ['derecha', 'right'], izquierda: ['izquierda', 'left'], 'sin declarar': ['sin declarar', 'not declared']};
  const kindOf = k => tr(...(KIND[k] || [k, k])), handOf = h => h ? tr(...(HAND[h] || [h, h])) : '';
  let carpentryMode = null;
  const carpentry = shell('carpentryDialog', ['Cuadro de carpintería', 'Joinery schedule']);
  function currentSchedule() {
    const p = app.project; let map = null, mapError = null;
    try { const doc = Marks.loadMap(localStorage, p.id); if (doc) map = Marks.readMap(doc, p); } catch (e) { mapError = e.message; }
    const r = Marks.scheduleFor(p, {geometry: app.geometry, map, mode: carpentryMode || undefined, displayName: roomName});
    return {...r, map, mapError, field: Marks.readField(p).openings};
  }
  function renderCarpentry() {
    const {body, actions} = carpentry; body.replaceChildren(); actions.replaceChildren();
    const {schedule: s, conflicts, map, mapError, field} = currentSchedule();
    const saved = Object.keys(field).length;
    el('p', saved ? tr(`Marcas guardadas en el proyecto: ${saved}${map ? ' (y en el mapa del expediente)' : ''}.`, `Marks saved in the project: ${saved}${map ? ' (and in the expediente map)' : ''}.`)
      : tr('Sin marcas guardadas: el cuadro propone una numeración. Guárdala para que no cambie al editar y para que salga en la lámina.', 'No saved marks: the schedule proposes a numbering. Save it so it stays put while editing and appears on the sheet.'), body, 'pd-note').id = 'carpentryState';
    if (mapError) el('p', tr('El mapa de marcas guardado no se ha podido leer: ', 'The saved marks map could not be read: ') + mapError, body, 'pd-warn');
    const row = el('label', null, body, 'pd-field'); el('span', tr('Numeración', 'Numbering'), row);
    const sel = el('select', null, row); sel.id = 'carpentryMode';
    for (const [v, es, en] of [['type', 'Por tipo (una marca por tipo; habitual en España)', 'By type (one mark per type)'], ['instance', 'Por unidad (una marca por hueco)', 'By unit (one mark per opening)']]) { const o = el('option', tr(es, en), sel); o.value = v; }
    sel.value = s.mode; sel.onchange = () => { carpentryMode = sel.value; renderCarpentry(); };
    el('p', tr('Mano de la puerta vista desde el lado hacia el que abre la hoja.', 'Door hand seen from the side the leaf opens towards.'), body, 'pd-muted');
    const sec = el('section', null, body, 'pd-section');
    if (s.mode === 'type') table(sec, [tr('Marca', 'Mark'), tr('Clase', 'Class'), tr('Ancho × alto (mm)', 'Width × height (mm)'), tr('Antepecho (mm)', 'Sill (mm)'), tr('Uds.', 'Units'), tr('Manos (der./izq./sin declarar)', 'Hands (right/left/undeclared)'), tr('Hacia exterior', 'Facing outside')],
      s.types.map(t => [t.mark, kindOf(t.kind), `${t.widthMm} × ${t.heightMm}`, t.sillHeightMm, t.units, t.kind === 'door' ? `${t.hands.derecha || 0} / ${t.hands.izquierda || 0} / ${t.hands['sin declarar'] || 0}` : '—', t.exteriorUnits]), 'pd-carpentry');
    else table(sec, [tr('Marca', 'Mark'), tr('Clase', 'Class'), tr('Ancho × alto (mm)', 'Width × height (mm)'), tr('Antepecho (mm)', 'Sill (mm)'), tr('Mano', 'Hand'), tr('Comunica', 'Connects'), tr('Observaciones', 'Remarks')],
      s.rows.map(r => [r.mark, kindOf(r.kind), `${r.widthMm} × ${r.heightMm}`, r.sillHeightMm, r.kind === 'door' ? handOf(r.hand || 'sin declarar') : '—', r.connects, r.remarks.join(', ')]), 'pd-carpentry');
    if (s.issues.length || conflicts.length || s.excluded.length) {
      const w = el('section', null, body, 'pd-section'); el('h3', tr('Avisos', 'Warnings'), w); const ul = el('ul', null, w);
      for (const i of s.issues) el('li', `${Carpentry.ISSUE_LABEL[i.code] || i.code}: ${i.message}`, ul);
      for (const c of conflicts) el('li', tr('Marca del campo y del mapa distintas', 'Field and map marks differ') + `: ${c.openingId || c.typeKey} (${[c.field, c.map, c.mark, ...(c.marks || [])].filter(Boolean).join(' / ')})`, ul);
      for (const x of s.excluded) el('li', tr('Fuera del cuadro', 'Left out') + `: ${x.reason}`, ul);
    }
    const pending = s.rows.filter(r => field[r.openingId] !== r.mark).length + Object.keys(field).filter(id => !s.rows.some(r => r.openingId === id)).length;
    const todo = pending > 0 || !map;
    const store = el('button', todo ? tr('Guardar marcas en el proyecto', 'Save marks in the project') : tr('Marcas guardadas', 'Marks saved'), actions, 'btn'); store.type = 'button'; store.id = 'carpentrySave'; store.disabled = !todo;
    store.onclick = () => {
      const now = currentSchedule(), both = Marks.saveBoth(app.project, now.schedule);
      const r = both.written + both.cleared ? app.applyOpeningMarks(both.marks) : {ok: true, schemaVersion: app.project.schemaVersion};
      if (!r.ok) { say(tr('No se han guardado las marcas: ', 'The marks were not saved: ') + (r.error || tr('el proyecto no lo admite.', 'the project refused them.'))); renderCarpentry(); return; }
      // Segunda forma: el mapa, con el id del proyecto ya guardado. Si falla, el campo ya está y se dice.
      try { Marks.saveMap(localStorage, Marks.mapDocument(app.project, now.schedule)); say(tr(`Marcas guardadas en el proyecto (versión ${r.schemaVersion}) y en el mapa del expediente. «Deshacer» las quita del proyecto.`, `Marks saved in the project (version ${r.schemaVersion}) and in the expediente map. «Undo» removes them from the project.`)); }
      catch (e) { say(tr('Marcas guardadas en el proyecto, pero no en el mapa del expediente: ', 'Marks saved in the project, but not in the expediente map: ') + e.message); }
      renderCarpentry();
    };
    const csv = el('button', tr('Descargar CSV', 'Download CSV'), actions, 'btn'); csv.type = 'button'; csv.id = 'carpentryCsv';
    csv.onclick = () => { save(`cuadro-carpinteria-${slug()}.csv`, '\uFEFF' + Carpentry.toCsv(currentSchedule().schedule), 'text/csv;charset=utf-8'); say(tr('Cuadro de carpintería descargado (CSV).', 'Joinery schedule downloaded (CSV).')); };
  }

  // ── Entradas en «Archivo» ───────────────────────────────────────────────────────────────────────────────────────────
  const where = anchor();
  if (!where) return;
  const buttons = [
    entry('carpentryBtn', ['Cuadro de carpintería', 'Joinery schedule'], () => carpentry.open(renderCarpentry)),
    entry('materialListBtn', ['Lista de materiales', 'Material list'], () => list.open(renderList)),
    entry('verifyBtn', ['Verificar proyecto', 'Check project'], () => verify.open(renderVerify))
  ];
  for (const b of buttons) where.after(b);
  relabelEntries();
  const rerender = [[verify, renderVerify], [list, renderList], [carpentry, renderCarpentry]];
  document.addEventListener('rubik:languagechange', () => queueMicrotask(() => { relabelEntries(); for (const [d, r] of rerender) { d.relabel(); if (d.dialog.open) r(); } }));
  window.FloorPlanProjectDocuments = Object.freeze({verify: () => verify.open(renderVerify), materials: () => list.open(renderList), carpentry: () => carpentry.open(renderCarpentry)});
})();
