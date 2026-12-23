/* PSC-36 · «Cuadro de carpintería»: plano con marcas + cuadro + avisos, del mismo cálculo. Se abre desde Cantidades.
 * Sólo «Fijar marcas» escribe en el proyecto (una mutación que se deshace); descargar e imprimir no lo tocan. */
(function (root) {
  'use strict';
  const K = root.RubikCarpentry, CLASS_COLOR = { door: '#7b3143', 'sliding-door': '#8a5a16', window: '#1f5670', opening: '#5c6470' };
  const lang = () => typeof LANG === 'string' ? LANG : 'es', tx = (es, en, zh) => lang() === 'en' ? en : lang() === 'zh' ? zh : es;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mm = n => String(n);
  const el = (tag, parent, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent?.append(e); return e; };
  const KIND = k => ({ door: tx('Puerta abatible', 'Hinged door', '平开门'), 'sliding-door': tx('Puerta corredera', 'Sliding door', '推拉门'), window: tx('Ventana', 'Window', '窗'), opening: tx('Hueco de paso', 'Passage opening', '过道洞口') })[k];
  const HAND = h => ({ right: tx('derecha', 'right', '右'), left: tx('izquierda', 'left', '左'), undeclared: tx('sin declarar', 'not declared', '未声明') })[h] || '';
  const FLAG = f => ({ entrance: tx('Acceso', 'Entrance', '入户'), 'new-wall': tx('En muro nuevo', 'In a new wall', '位于新墙'), 'curved-wall': tx('En muro curvo', 'In a curved wall', '位于曲墙'), 'zero-sill': tx('Hasta el suelo', 'To the floor', '落地') })[f];

  // Una vivienda, o todas las plantas del edificio en orden: la serie de marcas es única.
  function levels() {
    const ui = root.FloorPlanBuildingUI, ctx = ui?.context, b = ctx && ui.snapshot?.(); if (!b) return [{ id: '', name: '', project }];
    return b.levels.slice().sort((x, y) => x.order - y.order).map(l => ({ id: l.id, name: nm(l.name), project: l.id === ctx.levelId ? project : l.project }));
  }
  const activeId = () => root.FloorPlanBuildingUI?.context?.levelId || '';
  const roomIn = (list, levelId, id) => { const r = list.find(l => l.id === levelId)?.project.rooms.find(x => x.id === id); return r ? roomDisplay(r) : tx('Exterior', 'Outside', '室外'); };
  const joins = (list, r) => (r.rooms[0] || r.rooms[1]) ? r.rooms.map(id => roomIn(list, r.levelId, id)).join(' ↔ ') : tx('Sin estancia dibujada', 'No room drawn', '未绘制房间');
  function issueText(list, i) {
    if (i.code === 'map-unreadable') return tx('No se ha podido leer el registro de marcas guardado.', 'The saved marks record could not be read.', '无法读取已保存的标记记录。');
    const who = i.openingId ? `${i.mark} (${joins(list, i)})` : i.mark;
    return who + ': ' + ({ 'duplicate-mark': tx('marca repetida; se ha dado otra.', 'repeated mark; another one was given.', '标记重复；已另行编号。'), 'swing-undeclared': tx('puerta sin sentido de apertura declarado.', 'door with no declared swing.', '门未声明开启方向。'), 'same-room': tx('las dos caras dan a la misma estancia.', 'both sides face the same room.', '两侧为同一房间。'), 'mark-conflict': tx('el hueco y el registro de marcas no coinciden; se usa la del hueco.', 'the opening and the marks record differ; the opening wins.', '洞口与标记记录不一致；以洞口为准。'), 'inner-window': tx('ventana entre dos estancias.', 'window between two rooms.', '位于两个房间之间的窗。'), 'no-room': tx('ventana sin estancia dibujada a ningún lado.', 'window with no room drawn on either side.', '窗两侧均未绘制房间。'), 'exterior-undeclared': tx('da a una zona sin estancia y su muro no está declarado exterior.', 'faces an area with no room and its wall is not declared exterior.', '朝向无房间区域，且其墙未声明为外墙。') })[i.code];
  }

  function planSvg(result, list) {
    const id = activeId(), p = list.find(l => l.id === id).project, g = Core.geometry(p), pts = q => q.map(v => v.map(n => Math.round(n)).join(',')).join(' '), out = [];
    const tags = result.rows.filter(r => r.levelId === id), xs = [], ys = []; for (const w of g.walls) for (const [x, y] of w.poly) { xs.push(x); ys.push(y); } for (const r of tags) { xs.push(r.tag.x - 300, r.tag.x + 300); ys.push(r.tag.y - 300, r.tag.y + 300); }
    const x = Math.min(...xs) - 200, y = Math.min(...ys) - 200, w = Math.max(...xs) - x + 200, h = Math.max(...ys) - y + 750;
    for (const r of g.rooms) out.push(`<polygon points="${pts(r.poly)}" fill="#f6f2ea"/>`);
    for (const q of g.walls) if (q.status !== 'demolished') out.push(`<polygon points="${pts(q.poly)}" fill="#3c3a37"/>`);
    for (const r of g.windows) out.push(`<polygon points="${pts(r.poly)}" fill="#dbe8ee" stroke="#1f5670" stroke-width="16"/>`);
    for (const r of g.voids || []) out.push(`<polygon points="${pts(r.poly)}" fill="#fff" stroke="#5c6470" stroke-width="12" stroke-dasharray="60 40"/>`);
    for (const s of g.slides) out.push(`<polygon points="${pts(s.rect.poly)}" fill="#fff" stroke="#3c3a37" stroke-width="16"/>`);
    for (const d of g.doors) { const a = [d.h[0] + d.o[0] * d.len, d.h[1] + d.o[1] * d.len], c = [d.h[0] + d.c[0] * d.len, d.h[1] + d.c[1] * d.len]; out.push(`<polygon points="${pts(d.rect.poly)}" fill="#fff"/><path d="M${d.h[0]},${d.h[1]}L${a[0]},${a[1]}" stroke="#3c3a37" stroke-width="20"/><path d="M${c[0]},${c[1]}A${d.len},${d.len} 0 0 ${d.c[0] * d.o[1] - d.c[1] * d.o[0] > 0 ? 1 : 0} ${a[0]},${a[1]}" fill="none" stroke="#3c3a37" stroke-width="9" stroke-dasharray="40 30"/>`); }
    // Dos marcas que caerían una encima de otra se separan a lo largo de su línea.
    const spots = [];
    for (const r of tags) { const t = { ...r.tag }, dx = t.x - r.anchor.x, dy = t.y - r.anchor.y, L = Math.hypot(dx, dy) || 1; for (let k = 0; k < 8 && spots.some(s => Math.hypot(s.x - t.x, s.y - t.y) < 570); k++) { t.x += dx / L * 180 + dy / L * 120; t.y += dy / L * 180 - dx / L * 120; } spots.push(t); const c = CLASS_COLOR[r.kind]; out.push(`<g data-mark="${esc(r.mark)}" data-opening="${esc(r.openingId)}"><path d="M${r.anchor.x},${r.anchor.y}L${t.x},${t.y}" stroke="${c}" stroke-width="12"/><circle cx="${t.x}" cy="${t.y}" r="275" fill="#fff" stroke="${c}" stroke-width="22"/><text x="${t.x}" y="${t.y + 72}" font-size="${r.mark.length > 3 ? 165 : 215}" font-weight="700" text-anchor="middle" fill="${c}">${esc(r.mark)}</text></g>`); }
    // El nombre de la estancia se aparta de las marcas (arriba o abajo); si no cabe limpio, se queda en el centro.
    for (const r of p.rooms) {
      const q = g.rooms.find(v => v.id === r.id)?.poly; if (!q) continue; const X = q.map(v => v[0]), Y = q.map(v => v[1]), lo = Math.min(...Y), hi = Math.max(...Y), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (lo + hi) / 2, name = roomDisplay(r), half = name.length * 52;
      if (Math.max(...X) - Math.min(...X) < 1200) continue;
      const free = v => v > lo + 250 && v < hi - 100 && !spots.some(t => Math.abs(t.x - cx) < half + 280 && Math.abs(t.y - v + 60) < 360), at = [0, 400, -400, 750, -750, 1100, -1100].map(d => cy + d).find(free) ?? cy;
      out.push(`<text x="${cx}" y="${at}" font-size="190" text-anchor="middle" fill="#6b6257">${esc(name)}</text>`);
    }
    const sx = x + 250, sy = y + h - 330; out.push(`<g><rect x="${sx}" y="${sy}" width="500" height="55" fill="#3c3a37"/><rect x="${sx + 500}" y="${sy}" width="500" height="55" fill="#fff" stroke="#3c3a37" stroke-width="10"/><text x="${sx}" y="${sy + 210}" font-size="150" fill="#5c6470">0</text><text x="${sx + 1000}" y="${sy + 210}" font-size="150" text-anchor="middle" fill="#5c6470">1 m</text></g>`);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="${esc(tx('Plano con las marcas de carpintería', 'Plan with door and window marks', '带门窗标记的平面图'))}" font-family="Inter,Arial,sans-serif">${out.join('')}</svg>`;
  }
  function table(result, list) {
    const multi = list.length > 1;
    if (result.mode === 'type') return { head: [tx('Marca', 'Mark', '标记'), tx('Clase', 'Class', '类别'), tx('Ancho mm', 'Width mm', '宽 mm'), tx('Alto mm', 'Height mm', '高 mm'), tx('Antepecho mm', 'Sill mm', '窗台 mm'), tx('Unidades', 'Units', '数量'), tx('Mano', 'Hand', '开启方向'), tx('A exterior', 'To outside', '朝室外')],
      rows: result.types.map(t => [t.mark, KIND(t.kind) + (t.entrance ? ` · ${FLAG('entrance')}` : ''), mm(t.widthMm), mm(t.heightMm), mm(t.sillHeightMm), String(t.count), Object.entries(t.hands).filter(([, n]) => n).map(([h, n]) => `${n} ${HAND(h)}`).join(', ') || '—', String(t.outside)]) };
    return { head: [tx('Marca', 'Mark', '标记'), tx('Clase', 'Class', '类别'), tx('Ancho mm', 'Width mm', '宽 mm'), tx('Alto mm', 'Height mm', '高 mm'), tx('Antepecho mm', 'Sill mm', '窗台 mm'), tx('Mano', 'Hand', '开启方向'), ...(multi ? [tx('Planta', 'Level', '楼层')] : []), tx('Comunica', 'Connects', '连通'), tx('Observaciones', 'Notes', '备注')],
      rows: result.rows.map(r => [r.mark, KIND(r.kind), mm(r.widthMm), mm(r.heightMm), mm(r.sillHeightMm), r.hand ? HAND(r.hand) : '—', ...(multi ? [list.find(l => l.id === r.levelId).name] : []), joins(list, r), r.flags.map(FLAG).join(', ')]) };
  }
  const cell = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d/.test(v)) v = "'" + v; return /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  const csv = t => '\ufeff' + [t.head, ...t.rows].map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';
  const notes = (result, list) => [tx('Medidas del hueco en el proyecto; confirmar en obra antes de fabricar. Mano vista desde el lado hacia el que abre la hoja.', 'Opening sizes as in the project; confirm on site before manufacturing. Hand seen from the side the leaf opens towards.', '洞口尺寸以项目为准；加工前请现场复核。开启方向以门扇开启一侧观察。'),
    result.skipped.demolished ? tx(`${result.skipped.demolished} en muros a demoler, fuera del cuadro.`, `${result.skipped.demolished} in walls to demolish, left out.`, `${result.skipped.demolished} 个位于拟拆墙体，未计入。`) : '', list.length > 1 ? tx('Cuadro de todas las plantas; el plano muestra la planta activa.', 'Schedule of all levels; the plan shows the active level.', '门窗表包含所有楼层；平面图显示当前楼层。') : ''].filter(Boolean).join(' ');

  function print(result, list) {
    const t = table(result, list), doc = `<!doctype html><html lang="${lang()}"><head><meta charset="utf-8"><title>${esc(tx('Cuadro de carpintería', 'Door and window schedule', '门窗表'))}</title><style>@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{margin:0;font:10pt Inter,Arial,sans-serif;color:#23211f}h1{font-size:15pt;margin:0 0 1mm}p{margin:0 0 3mm;color:#5b6266;font-size:8.5pt}svg{display:block;width:100%;height:158mm}section{break-before:page}table{width:100%;border-collapse:collapse}th,td{border-bottom:.3mm solid #cfc9bd;padding:1.4mm 2mm;text-align:left;vertical-align:top}th{font-size:8pt;text-transform:uppercase;letter-spacing:.03em}thead{display:table-header-group}tr{break-inside:avoid}td:first-child{font-weight:700}</style></head><body><h1>${esc(tx('Cuadro de carpintería', 'Door and window schedule', '门窗表'))} · ${esc(nm(project.name))}</h1><p>${esc(notes(result, list))}</p>${planSvg(result, list)}<section><table><thead><tr>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></section></body></html>`;
    document.getElementById('carpentryPrint')?.remove();
    const f = el('iframe', document.body); f.id = 'carpentryPrint'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.style.cssText = 'position:fixed;left:-300vw;top:0;width:1100px;height:780px;border:0';
    f.onload = () => { f.contentWindow.onafterprint = () => f.remove(); f.contentWindow.focus(); f.contentWindow.print(); }; f.srcdoc = doc;
  }

  let dialog = null, mode = null, opener = null;
  const maps = () => { try { return root.FloorPlanCarpentryMarks.readStore(localStorage); } catch { return {}; } };
  function open() {
    if (!dialog) {
      const st = el('style', document.head); st.textContent = '#carpentryDialog .carp-plan svg{width:100%;height:clamp(300px,70vh,760px);background:#fff;border:1px solid var(--line);border-radius:8px}#carpentryDialog .actions{margin:10px 0}#carpentryDialog .actions .btn{min-height:44px}#carpentryDialog td:first-child{font-weight:700}@media(max-width:640px){#carpentryDialog .carp-plan{overflow:auto;border:1px solid var(--line);border-radius:8px}#carpentryDialog .carp-plan svg{width:820px;height:auto;border:0;display:block}#carpentryDialog caption{display:block;text-align:left}#carpentryDialog thead{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}#carpentryDialog tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px;padding:10px 0;border-bottom:1px solid var(--line)}#carpentryDialog td{border:0;padding:0;text-align:left;overflow-wrap:anywhere}#carpentryDialog td::before{content:attr(data-label);display:block;font-size:12px;font-weight:400;color:var(--muted,#5b6266)}#carpentryDialog table{min-width:0;display:block}#carpentryDialog tbody{display:block}}';
      dialog = el('dialog', document.body, '', 'ai-render-dialog quantity-dialog'); dialog.id = 'carpentryDialog'; dialog.setAttribute('data-assistant-inline', ''); dialog.setAttribute('aria-labelledby', 'carpentryTitle');
      dialog.addEventListener('close', () => opener?.isConnected && opener.focus({ preventScroll: true }));
    }
    opener = document.activeElement; mode = null; paint(); if (!dialog.open) dialog.showModal();
  }
  function paint(focusId) {
    const list = levels(), result = K.build(list, { mode: mode || undefined, maps: maps() }), t = table(result, list), button = (parent, id, text, fn, cls = 'btn') => { const b = el('button', parent, text, cls); b.type = 'button'; b.id = id; b.onclick = fn; return b; };
    dialog.replaceChildren();
    const head = el('div', dialog, '', 'ai-render-head'); el('h2', head, tx('Cuadro de carpintería', 'Door and window schedule', '门窗表')).id = 'carpentryTitle'; button(head, 'carpentryClose', tx('Cerrar', 'Close', '关闭'), () => dialog.close());
    if (!result.rows.length) { el('p', dialog, tx('Este plano todavía no tiene puertas ni ventanas.', 'This plan has no doors or windows yet.', '此平面图尚无门窗。'), 'ai-render-note'); return; }
    el('p', dialog, notes(result, list), 'ai-render-note').id = 'carpentryNote';
    const modes = el('div', dialog, '', 'actions'); modes.setAttribute('role', 'group'); modes.setAttribute('aria-label', tx('Marcar', 'Mark', '标记方式'));
    for (const [m, text] of [['type', tx('Marca por tipo', 'Mark by type', '按类型标记')], ['unit', tx('Marca por unidad', 'Mark by unit', '按单个标记')]]) { const b = button(modes, 'carpentryMode-' + m, text, () => { mode = m; paint('carpentryMode-' + m); }, 'btn chip' + (result.mode === m ? ' on' : '')); b.setAttribute('aria-pressed', String(result.mode === m)); }
    const plan = el('div', dialog, '', 'carp-plan'); plan.tabIndex = 0; plan.setAttribute('role', 'group'); plan.setAttribute('aria-label', tx('Plano con marcas; desplázalo si no cabe', 'Plan with marks; scroll if it does not fit', '带标记的平面图；可滚动查看')); plan.innerHTML = planSvg(result, list);
    const wrap = el('div', dialog, '', 'quantity-table-wrap'), tb = el('table', wrap, '', 'quantity-table'); tb.id = 'carpentryTable'; el('caption', tb, result.mode === 'type' ? tx(`${result.types.length} tipos · ${result.rows.length} unidades`, `${result.types.length} types · ${result.rows.length} units`, `${result.types.length} 种 · ${result.rows.length} 个`) : tx(`${result.rows.length} unidades`, `${result.rows.length} units`, `${result.rows.length} 个`));
    const hr = el('tr', el('thead', tb)); for (const h of t.head) { const th = el('th', hr, h); th.scope = 'col'; }
    const body = el('tbody', tb); for (const r of t.rows) { const tr = el('tr', body); r.forEach((c, i) => { const td = el('td', tr, c); td.dataset.label = t.head[i]; }); }
    if (result.issues.length) { const d = el('details', dialog); d.id = 'carpentryIssues'; el('summary', d, tx(`Revisar antes de entregar (${result.issues.length})`, `Check before delivering (${result.issues.length})`, `交付前检查（${result.issues.length}）`)); const ul = el('ul', d); for (const i of result.issues) el('li', ul, issueText(list, i)); }
    const todo = result.field(activeId()), unsaved = Object.keys(todo).length > 0;
    const state = el('p', dialog, result.fixedAt ? (result.pending.length ? tx(`Marcas fijadas. Nuevas desde entonces: ${result.pending.join(', ')}.`, `Marks fixed. New since then: ${result.pending.join(', ')}.`, `标记已固定。此后新增：${result.pending.join(', ')}。`) : unsaved ? tx('Marcas fijadas, pero la lámina no lleva estas. Fíjalas para que coincidan.', 'Marks fixed, but the sheet does not carry these. Fix them so they match.', '标记已固定，但图纸尚未使用这些标记。请固定以保持一致。') : tx('Marcas fijadas: no cambian aunque añadas o quites huecos, y salen en la lámina.', 'Marks fixed: they do not change when you add or remove openings, and the sheet shows them.', '标记已固定：增删门窗时不会改变，并显示在图纸中。')) : tx('Marcas provisionales: si añades un hueco pueden renumerarse. Fíjalas antes de entregar el plano.', 'Provisional marks: adding an opening may renumber them. Fix them before delivering the plan.', '临时标记：新增门窗可能会重新编号。交付前请固定。'), 'ai-render-note'); state.id = 'carpentryState'; state.setAttribute('role', 'status');
    const foot = el('div', dialog, '', 'actions');
    if (!result.fixedAt || result.pending.length || unsaved) button(foot, 'carpentryFix', tx('Fijar marcas', 'Fix marks', '固定标记'), () => { const at = new Date().toISOString(), done = root.FloorPlanApp.applyOpeningMarks(todo, { [K.FIELD]: result.store(at) }); if (done.ok) { try { root.FloorPlanCarpentryMarks.saveMap(localStorage, result.map(activeId(), at)); } catch { /* el proyecto ya las lleva; el mapa del expediente se rehace al volver a fijarlas */ } mode = null; paint('carpentryClose'); toast(tx('Marcas fijadas. Deshacer: Ctrl+Z o ↶.', 'Marks fixed. Undo: Ctrl+Z or ↶.', '标记已固定。撤销：Ctrl+Z 或 ↶。')); } }, 'btn primary');
    button(foot, 'carpentryCsv', tx('Descargar cuadro (CSV)', 'Download schedule (CSV)', '下载门窗表 (CSV)'), () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv(t)], { type: 'text/csv;charset=utf-8' })); a.download = tx('cuadro-carpinteria', 'door-window-schedule', 'door-window-schedule') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
    button(foot, 'carpentryPrintBtn', tx('Imprimir o guardar en PDF', 'Print or save as PDF', '打印或存为 PDF'), () => print(result, list));
    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  }
  document.addEventListener('rubik:languagechange', () => queueMicrotask(() => { if (dialog?.open) paint(); }));
  root.RubikCarpentryUI = Object.freeze({ open });
})(window);
