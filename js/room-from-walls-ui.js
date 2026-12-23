/* PSC-03 · «Estancias desde los muros»: propuesta revisable en un diálogo. Nada cambia hasta «Aplicar lo marcado», y entonces
 * es UNA mutación del editor (un paso de deshacer, validación, guarda de escaleras, techos y guardado). */
(function (root) {
  'use strict';
  const R = () => root.RubikRoomsFromWalls, NS = 'http://www.w3.org/2000/svg', COLORS = ['#7b3143', '#2f5d62', '#8a5a16', '#4b4a8a', '#3f6b35', '#a3462f'];
  const lang = () => typeof LANG === 'string' ? LANG : 'es';
  const tx = (es, en, zh) => lang() === 'en' ? en : lang() === 'zh' ? zh : es;
  const m2 = v => v.toLocaleString(lang() === 'en' ? 'en-GB' : 'es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0m²';
  const el = (tag, parent, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent?.append(e); return e; };
  const find = () => R().detect(project, { nameOf: roomDisplay, familyName: f => f === 'unspecified' ? tx('Estancia', 'Room', '房间') : familyLabel(f) });
  const nameOf = id => roomDisplay(project.rooms.find(r => r.id === id));
  const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${tx('y', 'and', '和')} ${names[names.length - 1]}`;
  const quoted = ids => list(ids.map(id => `«${nameOf(id)}»`));
  const gapNote = c => c.suspect.length ? ' ' + tx(`Ojo: hay un muro que se queda a ${c.suspect[0].gapMm}\u00a0mm de cerrar; quizá falte alargarlo.`, `Note: a wall stops ${c.suspect[0].gapMm}\u00a0mm short of closing; it may need extending.`, `注意：有一面墙差 ${c.suspect[0].gapMm}\u00a0毫米未闭合，可能需要延长。`) : '';

  function text(c) {
    if (c.kind === 'create') return [tx('Estancia nueva', 'New room', '新房间') + ` · «${c.room.name}» · ${m2(c.after.areaM2)}`, (c.room.fromContents ? tx('Los muros encierran un espacio sin estancia. Nombre propuesto por los muebles que contiene.', 'The walls enclose a space with no room. Name suggested by the furniture inside.', '墙体围合了一个没有房间的空间。名称依据其中的家具建议。') : tx('Los muros encierran un espacio sin estancia.', 'The walls enclose a space with no room.', '墙体围合了一个没有房间的空间。')) + gapNote(c)];
    if (c.kind === 'split') { const b = c.born.map(x => `«${x.name}» (${m2(x.areaM2)})`); return [tx('Partir', 'Split', '拆分') + ` · «${nameOf(c.roomId)}»`, tx(`Un muro la divide. Conserva su nombre, sus acabados y ${m2(c.after.areaM2)}; sale ${list(b)} con el mismo suelo.`, `A wall divides it. It keeps its name, finishes and ${m2(c.after.areaM2)}; ${list(b)} is created with the same floor.`, `一面墙将其分开。原房间保留名称、饰面和 ${m2(c.after.areaM2)}；新建 ${list(b)}，地面相同。`) + gapNote(c)]; }
    if (c.kind === 'merge') {
      const ids = [c.roomId, ...c.removed], why = c.cause === 'removed-wall' ? tx('Se retira el muro que las separaba.', 'The wall between them is removed.', '两者之间的墙已拆除。') : c.cause === 'open' ? tx('Ningún muro las separa. Si son zonas de un espacio abierto, déjalas como están.', 'No wall separates them. If they are zones of an open space, leave them as they are.', '它们之间没有墙。若是开放空间的分区，请保持原样。') : tx('El muro que las separa no llega a cerrar.', 'The wall between them does not close.', '两者之间的墙未闭合。');
      return [tx('Unir', 'Join', '合并') + ` · ${quoted(ids)}`, why + ' ' + tx(`Quedaría una sola, «${nameOf(c.roomId)}», de ${m2(c.after.areaM2)}.`, `A single room would remain, «${nameOf(c.roomId)}», of ${m2(c.after.areaM2)}.`, `将只保留“${nameOf(c.roomId)}”，${m2(c.after.areaM2)}。`) + (c.cause === 'gap' ? gapNote(c) : '')];
    }
    return [tx('Ajustar a sus muros', 'Fit to its walls', '贴合墙体') + ` · «${nameOf(c.roomId)}»`, tx(`Su contorno se separa hasta ${c.deviationMm}\u00a0mm de las caras de los muros: ${m2(c.before.areaM2)} → ${m2(c.after.areaM2)}.`, `Its outline is up to ${c.deviationMm}\u00a0mm away from the wall faces: ${m2(c.before.areaM2)} → ${m2(c.after.areaM2)}.`, `其轮廓与墙面最多相差 ${c.deviationMm}\u00a0毫米：${m2(c.before.areaM2)} → ${m2(c.after.areaM2)}。`) + gapNote(c)];
  }

  function drawing(report, colorOf) {
    const svg = document.createElementNS(NS, 'svg'), put = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); parent.append(e); return e; };
    const pts = project.walls.flatMap(w => [w.start, w.end]).concat(project.rooms.flatMap(r => r.polygon)), xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, pad = Math.max(w, h) * 0.04 + 150, u = Math.max(w, h) / 420;
    svg.id = 'roomsFromWallsSvg'; svg.setAttribute('viewBox', `${x - pad} ${y - pad} ${w + 2 * pad} ${h + 2 * pad}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', tx('Plano con los cambios propuestos numerados', 'Plan with the proposed changes numbered', '标注编号的建议更改平面图'));
    const poly = ring => ring.map(p => `${p.x},${p.y}`).join(' ');
    for (const r of project.rooms) put('polygon', { points: poly(r.polygon), fill: '#fff', stroke: '#d8d2c6', 'stroke-width': u });
    report.changes.forEach((c, i) => {
      const color = colorOf(i), g = put('g', { 'data-proposal': c.id });
      for (const ring of [c.polygon, ...(c.born || []).map(b => b.polygon)]) put('polygon', { points: poly(ring), fill: color, 'fill-opacity': 0.16, stroke: color, 'stroke-width': u * 2, 'stroke-dasharray': `${u * 8} ${u * 5}` }, g);
    });
    for (const s of project.walls) put('line', { x1: s.start.x, y1: s.start.y, x2: s.end.x, y2: s.end.y, stroke: s.status === 'demolished' ? '#d9b3a6' : '#5a5650', 'stroke-width': s.thicknessMm });
    report.changes.forEach((c, i) => {
      const at = (c.born ? c.born[0].polygon : c.polygon), X = at.map(p => p.x), Y = at.map(p => p.y), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2, g = put('g', {});
      put('circle', { cx, cy, r: u * 13, fill: colorOf(i) }, g); put('text', { x: cx, y: cy + u * 5.5, 'text-anchor': 'middle', 'font-size': u * 16, 'font-weight': 700, fill: '#fff' }, g).textContent = String(i + 1);
    });
    return svg;
  }

  let dialog = null, opener = null;
  function open() {
    if (!dialog) {
      if (!document.getElementById('roomsFromWallsStyle')) { const st = el('style', document.head); st.id = 'roomsFromWallsStyle'; st.textContent = '#roomsFromWallsDialog{max-height:min(92vh,92dvh);overflow:auto;overscroll-behavior:contain}#roomsFromWallsSvg{width:100%;height:clamp(180px,34vh,320px);background:#faf8f3;border:1px solid var(--line);border-radius:8px}.rfw-row{display:grid;grid-template-columns:32px minmax(0,1fr);gap:2px 10px;align-items:start;padding:10px 0;border-top:1px solid var(--line)}.rfw-row input[type=checkbox]{margin:2px 0 0!important}.rfw-row label{display:block;font-weight:600;overflow-wrap:anywhere;margin:0;padding:1px 0;min-height:26px;line-height:1.4}.rfw-row p{margin:0;grid-column:2}.rfw-row .rfw-floor{grid-column:2;font-weight:400}.rfw-row select{width:100%}.rfw-n{display:inline-block;min-width:22px;height:22px;line-height:22px;border-radius:11px;color:#fff;text-align:center;font-size:13px;margin-right:6px}.rfw-foot{position:sticky;bottom:-16px;background:var(--panel,#fff);padding:10px 0 12px;border-top:1px solid var(--line)}'; }
      dialog = el('dialog', document.body, '', 'room-design'); dialog.id = 'roomsFromWallsDialog'; dialog.setAttribute('data-assistant-inline', ''); dialog.setAttribute('aria-labelledby', 'roomsFromWallsTitle');
      dialog.addEventListener('close', () => opener?.isConnected && opener.focus({ preventScroll: true }));
    }
    opener = document.activeElement; paint(); if (!dialog.open) dialog.showModal();
  }
  function paint(message) {
    const report = find(), colorOf = i => COLORS[i % COLORS.length], picks = new Map(), floors = {};
    dialog.replaceChildren();
    const h = el('h2', dialog, tx('Estancias desde los muros', 'Rooms from walls', '由墙体生成房间')); h.id = 'roomsFromWallsTitle';
    const matched = report.rooms.filter(r => r.status === 'matched').length, main = report.changes.filter(c => c.kind !== 'reshape'), fits = report.changes.filter(c => c.kind === 'reshape');
    el('p', dialog, main.length ? tx('Marca lo que quieras aplicar. Los nombres que ya tienes no se cambian y todo se deshace en un paso.', 'Tick what you want to apply. Existing names never change and everything is undone in one step.', '勾选要应用的项目。现有名称不会更改，可一步撤销。') : tx('No falta ninguna estancia: cada espacio cerrado por muros ya tiene la suya.', 'No room is missing: every space enclosed by walls already has one.', '没有缺少的房间：每个由墙围合的空间均已有房间。'), 'muted').id = 'roomsFromWallsLead';
    if (report.changes.length) dialog.append(drawing(report, colorOf));
    const apply = document.createElement('button'), refresh = () => { const n = [...picks.values()].filter(b => b.checked).length; apply.disabled = !n || report.changes.some(c => picks.get(c.id)?.checked && c.kind === 'merge' && c.floorChoice && !floors[c.id]); apply.textContent = n ? tx(`Aplicar lo marcado (${n})`, `Apply ticked (${n})`, `应用所选（${n}）`) : tx('Aplicar lo marcado', 'Apply ticked', '应用所选'); };
    const row = (c, parent) => {
      const i = report.changes.indexOf(c), [title, body] = text(c), box = el('div', parent, '', 'rfw-row'); box.dataset.change = c.kind;
      const check = el('input', box); check.type = 'checkbox'; check.id = `rfw-${c.id}`; check.checked = c.preselected; check.onchange = refresh; picks.set(c.id, check);
      const label = el('label', box); label.htmlFor = check.id; const n = el('span', label, String(i + 1), 'rfw-n'); n.style.background = colorOf(i); label.append(title); el('p', box, body, 'muted');
      if (c.floorChoice && (c.kind === 'merge' || c.floorChoice.length > 1)) {
        const l = el('label', box, tx('Suelo', 'Floor', '地面'), 'rfw-floor'), s = el('select', l); if (c.kind === 'merge') { const o = el('option', s, tx('Elige qué suelo queda…', 'Choose which floor stays…', '选择保留的地面…')); o.value = ''; }
        for (const id of c.floorChoice) { const o = el('option', s, nm(project.materials.find(m => m.id === id)?.name || '') || tx('Suelo', 'Floor', '地面')); o.value = id; }
        s.value = c.floorDefault || ''; if (s.value) floors[c.id] = s.value; s.onchange = () => { floors[c.id] = s.value || undefined; if (s.value && c.kind === 'merge') check.checked = true; refresh(); };
      }
    };
    for (const c of main) row(c, dialog);
    if (fits.length) { const d = el('details', dialog, '', 'rfw-more'); d.id = 'roomsFromWallsFits'; el('summary', d, tx(`Contornos que no llegan justo a sus muros (${fits.length})`, `Outlines that do not reach their walls exactly (${fits.length})`, `轮廓未精确贴合墙体（${fits.length}）`)); el('p', d, tx('Puede ser a propósito (un mirador, un retranqueo). No vienen marcados.', 'This may be intentional (a bay window, a recess). They are not ticked.', '可能是有意为之（飘窗、凹处）。默认不勾选。'), 'muted'); for (const c of fits) row(c, d); }
    const facts = [project.rooms.length && matched ? tx(`${matched} de ${project.rooms.length} estancias coinciden con sus muros.`, `${matched} of ${project.rooms.length} rooms match their walls.`, `${project.rooms.length} 个房间中有 ${matched} 个与墙体一致。`) : '', report.open.length ? tx(`Los muros no cierran ${quoted(report.open.map(o => o.roomId))}: se dejan como están.`, `Walls do not enclose ${quoted(report.open.map(o => o.roomId))}: left as they are.`, `墙体未围合 ${quoted(report.open.map(o => o.roomId))}：保持原样。`) : '', report.skipped.curved.length ? tx('Los espacios con muros curvos no se proponen.', 'Spaces with curved walls are not proposed.', '含曲墙的空间不作建议。') : '', report.islands ? tx('Un espacio que rodea a otro recinto no se propone.', 'A space that surrounds another enclosure is not proposed.', '环绕另一围合体的空间不作建议。') : ''].filter(Boolean).join(' ');
    if (facts) el('p', dialog, facts, 'muted').id = 'roomsFromWallsFacts';
    const err = el('p', dialog, message || ''); err.id = 'roomsFromWallsError'; err.setAttribute('role', 'alert');
    const foot = el('div', dialog, '', 'actions rfw-foot'), back = el('button', foot, tx('← Volver', '← Back', '← 返回'), 'btn'); back.type = 'button'; back.id = 'roomsFromWallsClose'; back.onclick = () => dialog.close();
    if (!report.changes.length) return;
    apply.type = 'button'; apply.id = 'roomsFromWallsApply'; apply.className = 'btn primary'; foot.append(apply); refresh();
    apply.onclick = () => {
      const ids = report.changes.filter(c => picks.get(c.id).checked).map(c => c.id); let next;
      try { next = R().apply(project, report, ids, floors).project; } catch (e) { console.warn('rooms-from-walls', e.code || e.message); return paint(e.code === 'stale' ? tx('El plano ha cambiado: estas son las propuestas actuales.', 'The plan has changed: these are the current proposals.', '平面图已更改：以下为当前建议。') : tx('No se ha aplicado el cambio. El plano sigue intacto.', 'The change was not applied. The plan is unchanged.', '未应用更改。平面图保持不变。')); }
      if (!applyWallMove(next)) { err.textContent = tx('No se ha aplicado el cambio. El plano sigue intacto.', 'The change was not applied. The plan is unchanged.', '未应用更改。平面图保持不变。'); return; }
      dialog.close(); toast(tx(`Estancias actualizadas (${ids.length}). Deshacer: Ctrl+Z o ↶.`, `Rooms updated (${ids.length}). Undo: Ctrl+Z or ↶.`, `房间已更新（${ids.length}）。撤销：Ctrl+Z 或 ↶。`));
    };
  }
  // Para «Comprobar el plano»: sólo lo que un muro nuevo, retirado o sin estancia deja pendiente con seguridad.
  const pending = () => { try { return find().changes.filter(c => c.preselected); } catch { return []; } };
  root.RubikRoomsFromWallsUI = Object.freeze({ open, pending, title: c => text(c)[0] });
})(window);
