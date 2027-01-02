/* BP-DP · ALCANCE: PROYECTO COMPLETO O UNA ESTANCIA (módulo ES). Común a Blueprint y Despiece.
 *
 * Un selector nativo (teclado y toque, también en móvil) con «Proyecto completo» y las estancias de la planta que se ve.
 * Elegir una estancia muestra solo sus piezas (BpdpModel.scopeForRoom) y encuadra su caja; volver a «Proyecto completo»
 * restaura todas las piezas. La geometría, la revisión y el proyecto de RUBIK no cambian.
 * Nombres VISIBLES por el embudo de RUBIK: el nombre traducido del paquete, FloorPlanDisplayName o un genérico; nunca el
 * nombre guardado en bruto si no está en alfabeto latino (regla de idioma visible).
 */
const tx = (es, en) => typeof FloorPlanText === 'function' ? FloorPlanText(es, en) : es;
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Nombre visible de una estancia (nunca chino en ES/EN). */
export function nombreEstancia(pkg, room, i = 0) {
  const n = pkg.displayNames?.[room.id] || window.FloorPlanDisplayName?.(room.name, 'room') || room.name || '';
  return n && !CJK.test(n) ? n : `${tx('Estancia ', 'Room ')}${i + 1}`;
}
/** Nombre visible de la planta que se presenta, o null si el proyecto tiene una sola. */
export function nombrePlanta(pkg, levelId) {
  if (pkg.scenario === 'synthetic') { const l = (pkg.project.levels || []).find(x => x.id === levelId); return l ? l.name : null; }
  const L = pkg.level; if (!L || !(L.count > 1)) return null;
  const n = window.FloorPlanDisplayName?.(L.name, 'level') || L.name || '';
  return n && !CJK.test(n) ? n : `${tx('Planta ', 'Level ')}${L.index || 1}`;
}

/**
 * Monta el selector en `host` (antes de su primer hijo). `onChange(alcance)` recibe null (proyecto completo) o el alcance de
 * la estancia con { roomId, nombre, planta, keys, walls, levelId, box, counts }.
 */
export function montarAlcance(shell, S, { onChange } = {}) {
  const pkg = S.pkg, P = pkg.project, M = S.model, synthetic = pkg.scenario === 'synthetic';
  const rooms = (P.rooms || []).map((r, i) => ({ r, nombre: nombreEstancia(pkg, r, i), planta: synthetic ? r.levelId : null }))
    .filter(x => window.BpdpModel.scopeForRoom(M, pkg, x.r.id)?.keys.length);
  const wrap = document.createElement('label'); wrap.className = 'scope';
  const plantaUnica = nombrePlanta(pkg);
  const grupos = synthetic ? [...new Set(rooms.map(x => x.planta))].map(id => [nombrePlanta(pkg, id) || id, rooms.filter(x => x.planta === id)]) : [[plantaUnica, rooms]];
  wrap.innerHTML = `<span class="scope-k">${tx('Mostrar', 'Show')}</span><select data-scope aria-label="${tx('Qué parte del proyecto se muestra', 'Which part of the project is shown')}"><option value="">${tx('Proyecto completo', 'Whole project')}</option>${grupos.map(([g, xs]) => {
    const ops = xs.map(x => `<option value="${esc(x.r.id)}">${esc(x.nombre)}</option>`).join(''); return g ? `<optgroup label="${esc(g)}">${ops}</optgroup>` : ops; }).join('')}</select>`;
  // Sitio: en escritorio y tableta, primera fila del dock; en el teléfono vertical, la fila de acciones de la barra
  // (deslizable, junto a «Volver»), para no robar al modelo una fila del dock. En horizontal, el dock la pone en línea.
  const phone = window.matchMedia('(max-width:720px)');
  const place = () => { const acts = shell.top.querySelector('.acts'); const target = phone.matches && acts ? acts : shell.dock;
    if (wrap.parentElement !== target) { const f = document.activeElement === sel; target.prepend(wrap); if (f) sel.focus({ preventScroll: true }); } };
  const sel = wrap.querySelector('select');
  const listeners = new AbortController();
  place();
  phone.addEventListener?.('change', place, { signal: listeners.signal });
  let actual = null;
  function set(roomId) {
    const x = rooms.find(y => y.r.id === roomId);
    if (!x) { actual = null; S.setScope(null); sel.value = ''; }
    else { const sc = window.BpdpModel.scopeForRoom(M, pkg, roomId); actual = { ...sc, nombre: x.nombre, planta: synthetic ? nombrePlanta(pkg, x.planta) : plantaUnica }; S.setScope(sc); sel.value = roomId; }
    wrap.dataset.scope = actual ? 'room' : 'project';
    onChange?.(actual); return actual;
  }
  sel.addEventListener('change', () => set(sel.value || null), { signal: listeners.signal });
  const dispose = () => { listeners.abort(); wrap.remove(); };
  return { el: wrap, select: sel, set, dispose, get actual() { return actual; }, rooms: rooms.map(x => ({ id: x.r.id, nombre: x.nombre, levelId: x.planta })) };
}

/** Sufijo legible para títulos, rótulos y nombres de archivo. */
export const rotuloAlcance = a => a ? `${a.nombre}${a.planta ? ' · ' + a.planta : ''}` : tx('Proyecto completo', 'Whole project');
export const sufijoArchivo = a => a ? '-' + String(a.roomId).replace(/[^a-z0-9_-]+/gi, '').slice(0, 32) : '';
