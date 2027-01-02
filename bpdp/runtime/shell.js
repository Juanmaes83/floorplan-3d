/* BP-DP · MARCO DE LA EXPERIENCIA (módulo ES): el mismo en la página propia y en la capa sobre RUBIK.
 * Reservas de interfaz MEDIDAS (no supuestas): alto real de la barra superior y del dock → --top-h y --dock-h. Todo lo que
 * flota (cajón, rótulo de fase, leyenda, títulos HERO) se coloca ENTRE ambas, así nada se solapa aunque los botones pasen
 * a dos filas en móvil. El encuadre del modelo usa las mismas medidas (shell.reserves). */
const tx = (es, en) => typeof FloorPlanText === 'function' ? FloorPlanText(es, en) : es;
export const MARKUP = `<div class="stage"></div><div class="annot"></div><div class="caption" aria-live="polite"></div><header class="top"></header><section class="drawer" hidden aria-live="polite"></section><div class="dock"></div>`;
export function shellFor(host) {
  const q = s => host.querySelector(s);
  const shell = { app: host, stage: q('.stage'), annot: q('.annot'), top: q('.top'), dock: q('.dock'), drawer: q('.drawer'), caption: q('.caption'), state: {} };
  // Oyentes de maquetación (las aplicaciones reencuadran el modelo cuando cambian las reservas): se avisan en el fotograma siguiente.
  const fns = new Set(); let pend = 0; const notify = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; for (const f of fns) f(); }); };
  const sync = () => { const a = host.getBoundingClientRect(), t = shell.top.getBoundingClientRect(), d = shell.dock.getBoundingClientRect();
    host.style.setProperty('--top-h', Math.max(56, Math.round(t.bottom - a.top)) + 'px'); host.style.setProperty('--dock-h', Math.max(0, Math.round(a.bottom - d.top)) + 'px'); notify(); };
  const obs = [new ResizeObserver(sync), new ResizeObserver(sync), new ResizeObserver(sync), new ResizeObserver(notify)]; obs[0].observe(shell.top); obs[1].observe(shell.dock); obs[2].observe(host); obs[3].observe(shell.drawer);
  const mo = new MutationObserver(sync); mo.observe(shell.dock, { childList: true, subtree: true }); mo.observe(shell.drawer, { attributes: true, attributeFilter: ['hidden'] });
  /** BD-03/04 · Reservas MEDIDAS (px) en los cuatro bordes de `ref` (el lienzo): lo que la interfaz tapa de verdad.
   *  Barra superior → arriba. Dock (sus paneles visibles, no su caja) → abajo. Cajón: hoja inferior si ocupa casi todo el ancho
   *  (móvil vertical) o panel lateral a la derecha. Leyenda: franja superior si es ancha (móvil vertical); si es una columna de al menos
   *  un 20 % del ancho (móvil horizontal, tableta), se reserva a su derecha y, como alternativa (`alt`), por debajo; el
   *  estudio usa la que deja el modelo mayor. En
   *  escritorio es estrecha y no resta encuadre. */
  shell.reserves = ref => {
    const c = ref.getBoundingClientRect(), gap = 8, out = { top: 0, bottom: 0, left: 0, right: 0 };
    const vis = el => !!el && !el.hidden && el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) !== false && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
    const t = shell.top.getBoundingClientRect(); if (t.height) out.top = Math.max(0, t.bottom - c.top + gap);
    const dk = [...shell.dock.children].filter(vis).map(e => e.getBoundingClientRect()); if (dk.length) out.bottom = Math.max(0, c.bottom - Math.min(...dk.map(r => r.top)) + gap);
    if (vis(shell.drawer)) { const r = shell.drawer.getBoundingClientRect();
      if (r.width >= .6 * c.width) out.bottom = Math.max(out.bottom, c.bottom - r.top + gap); else out.right = Math.max(out.right, c.right - r.left + gap); }
    const lg = shell.stage.querySelector('.legend'); if (vis(lg) && lg.childElementCount) { const r = lg.getBoundingClientRect();
      if (r.width >= .6 * c.width) out.top = Math.max(out.top, r.bottom - c.top + gap);
      else if (r.width >= .2 * c.width) { // columna: el modelo va a su derecha o por debajo; el estudio elige la que lo deja mayor
        const T = { ...out, top: Math.max(out.top, r.bottom - c.top + gap) }; out.left = Math.max(out.left, r.right - c.left + gap); out.alt = [T]; } }
    const rd = o => { for (const k of ['top', 'bottom', 'left', 'right']) o[k] = Math.round(o[k]); return o; }; (out.alt || []).forEach(rd); return rd(out); };
  /** Avisa a `fn` cuando cambia la maquetación (barra, dock, cajón, ventana o un elemento vigilado con watch). Devuelve la baja. */
  shell.onLayout = fn => { fns.add(fn); return () => fns.delete(fn); };
  // Solo en el visor interactivo de Entregar. Las exportaciones conservan sus reservas.
  shell.mobileControls = () => {
    if (!host.matches('dialog.bpdp-host')) return;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn bp-controls';
    shell.dock.prepend(toggle);
    const compact = matchMedia('(max-height:500px) and (orientation:landscape)');
    const mobile = matchMedia('(max-width:720px), (max-height:500px)');
    function set(open) {
      host.classList.toggle('bp-folded', !open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? tx('Ocultar controles', 'Hide controls') : tx('Mostrar controles', 'Show controls');
      sync();
    }
    const reset = () => set(!mobile.matches);
    toggle.onclick = () => set(host.classList.contains('bp-folded'));
    compact.addEventListener('change', reset);
    mobile.addEventListener('change', reset);
    shell.stopMobile = () => {
      compact.removeEventListener('change', reset);
      mobile.removeEventListener('change', reset);
      host.classList.remove('bp-folded');
    };
    reset();
  };
  shell.watch = el => { obs[3].observe(el); };
  shell.release = () => { shell.stopMobile?.(); obs.forEach(o => o.disconnect()); mo.disconnect(); fns.clear(); cancelAnimationFrame(pend); pend = 0; };
  shell.clear = () => { shell.stopMobile?.(); shell.annot.innerHTML = ''; shell.top.innerHTML = ''; shell.dock.innerHTML = ''; shell.drawer.hidden = true; shell.drawer.innerHTML = ''; shell.caption.textContent = '';
    shell.stage.querySelectorAll('.catcher,.legend').forEach(n => n.remove()); host.querySelectorAll('.modal').forEach(n => n.remove()); };
  return shell;
}
