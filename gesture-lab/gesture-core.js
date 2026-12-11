/* RUBIK SOTA · Gesture Labs §6 · núcleo PURO de gestos (UMD: window.RubikGestureCore / module.exports). Sin DOM ni cámara.
   Procedencia (autorizada por el propietario, 27/11/2026; donantes públicos y suyos):
   - Director de Orquesta @ dcf4b7ac · gesture-lab/before-after-reforma v2.1.2: clasificación por dedos extendidos + EMA de
     apertura (0,52/0,48), estabilización por fotogramas (OPEN 2 · FIST 4 · HOLDING 5), deslizamiento (|dx|≥0,18, |dy|≤0,11,
     velocidad ≥0,55/s, ventana 520 ms, 850 ms entre disparos) y mano perdida a 700 ms sin disparo. Adaptado, no copiado.
   Dos gestos como máximo (encargo §3):
   - MANO ABIERTA sostenida (OPEN estable ≥ 600 ms) → «siguiente paso» (plano → 3D → comparar). Se rearma al cerrar la mano o
     al perderla: un gesto sostenido nunca dispara dos veces.
   - DESLIZAR en horizontal con la mano cerrada → «cambiar de revisión» (solo en el paso comparar).
   Perder la mano no dispara nada y anula lo que estuviera en curso. */
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.RubikGestureCore = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const P = Object.freeze({ emaKeep: 0.52, required: { OPEN: 2, FIST: 4, HOLDING: 5 }, holdOpenMs: 600, lostMs: 700,
    swipe: { windowMs: 520, dx: 0.18, dy: 0.11, velocity: 0.55, cooldownMs: 850 },
    // Ensayo «palma que se desplaza despacio» (guía c532877a): con la mano ABIERTA, un desplazamiento horizontal lento orienta
    // la maqueta. Zona muerta acumulada antes de empezar (no se confunde con la mano quieta de «siguiente»), y por encima de
    // maxVelocity es un barrido rápido: no gira nada.
    orbit: { startDx: 0.035, maxVelocity: 0.45, maxDy: 0.08 } });
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const palmOf = lm => { const ids = [0, 5, 9, 13, 17]; const s = ids.reduce((a, i) => ({ x: a.x + lm[i].x, y: a.y + lm[i].y }), { x: 0, y: 0 }); return { x: s.x / ids.length, y: s.y / ids.length }; };

  function create(params = {}) {
    const p = { ...P, ...params };
    const s = { ema: null, candidate: 'HOLDING', frames: 0, stable: 'HOLDING', openSince: null, openFired: false, history: [], lastSwipe: -Infinity, lastHand: null, lost: true, orb: null };
    function reset() { s.ema = null; s.candidate = 'HOLDING'; s.frames = 0; s.stable = 'HOLDING'; s.openSince = null; s.openFired = false; s.history.length = 0; s.orb = null; }
    function classify(lm) {
      const palm = palmOf(lm), scale = Math.max(0.04, d2(lm[0], lm[9]));
      let extended = 0, open = 0;
      for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) { const t = d2(lm[tip], palm), q = d2(lm[pip], palm); open += t / scale; if (t > q * 1.08 && t > scale * 1.16) extended++; }
      open /= 4; s.ema = s.ema === null ? open : s.ema * p.emaKeep + open * (1 - p.emaKeep);
      const g = extended >= 3 || s.ema > 1.65 || (extended >= 2 && s.ema > 1.55) ? 'OPEN' : extended <= 1 && s.ema < 1.78 ? 'FIST' : 'HOLDING';
      return { gesture: g, palm, extended, openness: s.ema };
    }
    function stabilize(g) { if (s.candidate === g) s.frames++; else { s.candidate = g; s.frames = 1; } if (s.frames >= p.required[g]) s.stable = g; return s.stable; }
    /** Un fotograma. lm: 21 puntos normalizados (o null si no hay mano). t: ms. Devuelve { state, events[] }. */
    function frame(lm, t) {
      const events = [];
      if (!lm) {
        if (!s.lost && s.lastHand !== null && t - s.lastHand > p.lostMs) { s.lost = true; reset(); events.push({ type: 'lost' }); }
        return { state: s.lost ? 'LOST' : s.stable, events };
      }
      if (s.lost) { s.lost = false; events.push({ type: 'found' }); }
      s.lastHand = t;
      const info = classify(lm), g = stabilize(info.gesture);
      // Gesto 1 · mano abierta sostenida.
      // Gesto 3 (ensayo) · palma abierta que se desplaza despacio → 'orbit' con el desplazamiento horizontal de pantalla.
      // Va ANTES de «siguiente»: si la palma se mueve, la espera de mano quieta se reinicia y «siguiente» no se dispara.
      if (g === 'OPEN') {
        const x = 1 - info.palm.x, y = info.palm.y;
        if (!s.orb) s.orb = { x0: x, y0: y, x, y, t, moving: false };
        else { const dx = x - s.orb.x, dt = Math.max(1, t - s.orb.t), v = Math.abs(dx) / (dt / 1000);
          if (!s.orb.moving && Math.abs(x - s.orb.x0) >= p.orbit.startDx && Math.abs(y - s.orb.y0) <= p.orbit.maxDy) s.orb.moving = true;
          if (s.orb.moving) { s.openSince = t; if (v <= p.orbit.maxVelocity && dx !== 0) events.push({ type: 'orbit', dx }); }
          s.orb.x = x; s.orb.y = y; s.orb.t = t; }
      } else s.orb = null;
      if (g === 'OPEN') { if (s.openSince === null) s.openSince = t; if (!s.openFired && !s.orb?.moving && t - s.openSince >= p.holdOpenMs) { s.openFired = true; events.push({ type: 'next' }); } s.history.length = 0; }
      else { s.openSince = null; if (g === 'FIST') s.openFired = false; }
      // Gesto 2 · deslizar con la mano cerrada (en espejo: x de pantalla = 1 - x de cámara).
      if (g === 'FIST' && t - s.lastSwipe >= p.swipe.cooldownMs) {
        const h = s.history; h.push({ x: 1 - info.palm.x, y: info.palm.y, t }); while (h.length && t - h[0].t > p.swipe.windowMs) h.shift();
        if (h.length >= 2) { const a = h[0], b = h[h.length - 1], dx = b.x - a.x, dy = b.y - a.y, el = b.t - a.t;
          if (el > 0 && Math.abs(dx) >= p.swipe.dx && Math.abs(dy) <= p.swipe.dy && Math.abs(dx) / (el / 1000) >= p.swipe.velocity) { events.push({ type: 'swipe', dir: dx > 0 ? 'right' : 'left' }); s.lastSwipe = t; h.length = 0; } }
      } else if (g !== 'FIST') s.history.length = 0;
      return { state: g, events, info };
    }
    return { frame, reset, get state() { return s.lost ? 'LOST' : s.stable; } };
  }

  /** Mano sintética (21 puntos) para ensayos reproducibles sin cámara: abierta o cerrada, centrada en (x, y). */
  function syntheticHand(kind, x = 0.5, y = 0.5) {
    const lm = Array.from({ length: 21 }, () => ({ x, y }));
    lm[0] = { x, y: y + 0.12 }; const base = [[5, -0.05], [9, -0.015], [13, 0.015], [17, 0.045]];
    for (const [i, dx] of base) lm[i] = { x: x + dx, y: y + 0.02 };
    const len = kind === 'open' ? 0.2 : 0.03;
    [[6, 8, -0.05], [10, 12, -0.015], [14, 16, 0.015], [18, 20, 0.045]].forEach(([pip, tip, dx]) => { lm[pip] = { x: x + dx, y: y - len * 0.45 }; lm[tip] = { x: x + dx, y: y - len }; lm[pip + 1] = { x: x + dx, y: y - len * 0.7 }; });
    lm[4] = { x: x - 0.08, y: y + 0.02 };
    return lm;
  }

  /** Máquina de la presentación (decisión del propietario 27/11): plano ENROLLADO → plano desplegado y legible → 3D de la misma
   *  revisión. Funciona con UNA revisión guardada. «Antes y después» es un paso OPCIONAL: solo existe cuando se pide
   *  (compare: true o enableCompare()), y entonces necesita una variante. Botones, teclado y gestos llaman a estas acciones. */
  const STEPS = Object.freeze(['rolled', 'plan', '3d', 'compare']);
  function presentation(opts) {
    let i = 0, side = 'before', compare = !!(opts && opts.compare);
    const last = () => compare ? 3 : 2;
    return { get step() { return STEPS[i]; }, get side() { return side; }, get compare() { return compare; },
      enableCompare(on = true) { compare = !!on; if (!compare && i > 2) i = 2; return compare; },
      next() { if (i < last()) i++; return STEPS[i]; }, prev() { if (i > 0) i--; return STEPS[i]; },
      go(k) { const j = STEPS.indexOf(k); if (j >= 0 && j <= last()) i = j; return STEPS[i]; },
      toggle(dir) { if (STEPS[i] !== 'compare') return null; side = dir === 'right' ? 'after' : dir === 'left' ? 'before' : side === 'before' ? 'after' : 'before'; return side; } };
  }
  // ═════════════════════════ V2 · Focus Experience (encargo Gesture Labs V2, §2) ═════════════════════════
  // Cuatro gestos con el MISMO significado para las dos manos y en la dirección que percibe la persona (la vista de la
  // cámara frontal es un espejo): MANO ABIERTA, PUÑO, ÍNDICE A LA DERECHA e ÍNDICE A LA IZQUIERDA. Un gesto sostenido produce
  // UNA sola orden; para repetirla hay que pasar por otro gesto o por la mano neutra. Al perder la mano se cancela lo que
  // estuviera en curso y, al recuperarla, la última orden queda bloqueada hasta pasar por neutro: nunca se repite sola.
  // Umbrales INICIALES (documentados; no se declaran óptimos sin la validación física del propietario).
  const P2 = Object.freeze({
    mirror: true,          // coordenadas de la cámara → dirección percibida (vista en espejo)
    extTip: 1.08,          // un dedo está extendido si su punta está ≥ 8 % más lejos del centro de la palma que su falange media…
    extScale: 1.16,        // …y a más de 1,16 × (muñeca → nudillo medio)
    pointEnterDeg: 35,     // el índice señala a un lado si se aparta ≤ 35° de la horizontal (zona neutra por encima)…
    pointKeepDeg: 50,      // …y se mantiene hasta 50° (histéresis)
    confirmMs: 220,        // tiempo mínimo del candidato antes de confirmarlo…
    confirmFrames: 5,      // …y fotogramas mínimos
    maxSpeed: 1.1,         // velocidad de la palma (ancho de imagen por segundo) por encima de la cual es un movimiento rápido
    settleMs: 180,         // tras un movimiento rápido, nada se confirma durante este tiempo
    minScore: 0.6,         // confianza mínima del detector (si la da)
    lostMs: 150 });        // sin mano durante este tiempo → «mano perdida» (lo en curso ya se canceló en el primer fotograma)
  const GESTURES = Object.freeze(['OPEN', 'FIST', 'RIGHT', 'LEFT']);

  function classify2(lm, p, prevDir) {
    const palm = palmOf(lm), scale = Math.max(0.04, d2(lm[0], lm[9]));
    const ext = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([tip, pip]) => { const t = d2(lm[tip], palm), q = d2(lm[pip], palm); return t > q * p.extTip && t > scale * p.extScale; });
    const n = ext.filter(Boolean).length; const sx = v => p.mirror ? 1 - v : v;
    const screenPalm = { x: sx(palm.x), y: palm.y };
    if (n >= 4) return { label: 'OPEN', palm: screenPalm, extended: n };
    if (n === 0) return { label: 'FIST', palm: screenPalm, extended: n };
    if (ext[0] && !ext[1] && !ext[2] && !ext[3]) {
      const vx = sx(lm[8].x) - sx(lm[5].x), vy = lm[8].y - lm[5].y, deg = Math.atan2(Math.abs(vy), Math.abs(vx)) * 180 / Math.PI;
      const dir = vx > 0 ? 'RIGHT' : 'LEFT', lim = prevDir === dir ? p.pointKeepDeg : p.pointEnterDeg;
      return { label: deg <= lim ? dir : 'NONE', palm: screenPalm, extended: n, pointDeg: Math.round(deg), pointing: true };
    }
    return { label: 'NONE', palm: screenPalm, extended: n };
  }

  /** Detector V2. frame(lm|null, t, { score }) → { label, stable, hand, events[] }. Eventos: gesture{g}, lost, found, fast. */
  function detector(params = {}) {
    const p = { ...P2, ...params };
    const s = { cand: null, since: 0, frames: 0, stable: 'NONE', blocked: null, last: null, hand: false, lastSeen: null, lostSent: true, prev: null, settle: -Infinity, dir: null };
    const cancel = () => { s.cand = null; s.frames = 0; s.prev = null; };
    function frame(lm, t, meta = {}) {
      const events = [];
      if (!lm) {
        if (s.hand) { s.hand = false; cancel(); s.stable = 'NONE'; s.blocked = s.last; events.push({ type: 'pause' }); }
        if (!s.lostSent && s.lastSeen !== null && t - s.lastSeen >= p.lostMs) { s.lostSent = true; events.push({ type: 'lost' }); }
        return { label: null, stable: s.stable, hand: false, events };
      }
      if (!s.hand) { s.hand = true; if (s.lostSent) events.push({ type: 'found' }); s.lostSent = false; s.blocked = s.last; }
      s.lastSeen = t;
      const c = classify2(lm, p, s.dir);
      if (c.label === 'RIGHT' || c.label === 'LEFT') s.dir = c.label; else if (!c.pointing) s.dir = null;
      let label = c.label;
      if (meta.score !== undefined && meta.score < p.minScore) label = 'UNSURE';
      // Movimiento rápido: se descarta el candidato y se espera a que la mano se asiente.
      if (s.prev) { const dt = Math.max(1, t - s.prev.t), v = Math.hypot(c.palm.x - s.prev.x, c.palm.y - s.prev.y) / (dt / 1000); if (v > p.maxSpeed) { if (t >= s.settle) events.push({ type: 'fast', speed: +v.toFixed(2) }); s.settle = t + p.settleMs; } }
      s.prev = { x: c.palm.x, y: c.palm.y, t };
      if (label === 'UNSURE' || t < s.settle) { s.cand = null; s.frames = 0; return { label, stable: s.stable, hand: true, events, info: c }; }
      if (s.cand !== label) { s.cand = label; s.since = t; s.frames = 1; } else s.frames++;
      if (label !== s.stable && s.frames >= p.confirmFrames && t - s.since >= p.confirmMs) {
        s.stable = label;
        if (label === 'NONE') s.blocked = null;
        else if (label === s.blocked) events.push({ type: 'blocked', g: label });
        else { s.blocked = null; s.last = label; events.push({ type: 'gesture', g: label }); }
      }
      return { label, stable: s.stable, hand: true, events, info: c, progress: s.cand === s.stable ? 1 : Math.min(1, (t - s.since) / p.confirmMs) };
    }
    return { frame, reset() { cancel(); s.stable = 'NONE'; s.blocked = s.last; }, get stable() { return s.stable; }, get hand() { return s.hand; }, get blocked() { return s.blocked; }, params: p };
  }

  /** Mano sintética V2 en el espacio QUE VE LA PERSONA (vista en espejo) y devuelta en coordenadas de la cámara.
   *  kind: open | fist | point. dir: right | left | up (índice). hand: right | left (lado del pulgar). */
  function syntheticHand2(kind, o = {}) {
    const { x = 0.5, y = 0.5, dir = 'right', hand = 'right', mirror = true, size = 1 } = o, k = size, side = hand === 'right' ? -1 : 1;
    const lm = Array.from({ length: 21 }, () => ({ x, y }));
    lm[0] = { x, y: y + 0.12 * k };
    const base = [[5, 0.045], [9, 0.015], [13, -0.015], [17, -0.045]].map(([i, dx]) => [i, -side * dx]);
    for (const [i, dx] of base) lm[i] = { x: x + dx * k, y: y + 0.02 * k };
    const finger = (mcp, len, ux, uy) => { const b = lm[mcp]; lm[mcp + 1] = { x: b.x + ux * len * 0.45, y: b.y + uy * len * 0.45 }; lm[mcp + 2] = { x: b.x + ux * len * 0.7, y: b.y + uy * len * 0.7 }; lm[mcp + 3] = { x: b.x + ux * len, y: b.y + uy * len }; };
    const curl = mcp => { const b = lm[mcp]; lm[mcp + 1] = { x: b.x, y: b.y - 0.02 * k }; lm[mcp + 2] = { x: b.x, y: b.y - 0.01 * k }; lm[mcp + 3] = { x: b.x, y: b.y + 0.01 * k }; };
    for (const m of [5, 9, 13, 17]) { if (kind === 'open') finger(m, 0.2 * k, 0, -1); else curl(m); }
    if (kind === 'point') { const [ux, uy] = dir === 'right' ? [1, 0] : dir === 'left' ? [-1, 0] : dir === 'up' ? [0, -1] : dir; finger(5, 0.2 * k, ux, uy); }
    lm[1] = { x: x + side * 0.03 * k, y: y + 0.09 * k }; lm[2] = { x: x + side * 0.05 * k, y: y + 0.06 * k }; lm[3] = { x: x + side * 0.055 * k, y: y + 0.04 * k }; lm[4] = { x: x + side * (kind === 'open' ? 0.1 : 0.03) * k, y: y + 0.03 * k };
    return mirror ? lm.map(q => ({ x: 1 - q.x, y: q.y, z: 0 })) : lm.map(q => ({ ...q, z: 0 }));
  }

  /** Máquina de la experiencia V2: cuatro escenas sobre la vivienda real y el modo de giro de la maqueta. Botones, teclado y
   *  gestos llaman a command(); durante una transición no se aceptan cambios de escena ni se guardan para después. */
  const SCENES = Object.freeze(['rolled', 'plan', 'axo', 'maqueta']);
  function experience() {
    let i = 0, mode = 'nav', spin = 0, busy = false;
    const scene = () => SCENES[i];
    const go = to => { const from = SCENES[i]; i = to; busy = true; return { ok: true, action: { type: 'scene', from, to: SCENES[to] } }; };
    const no = reason => ({ ok: false, reason });
    function command(cmd) {
      if (!GESTURES.includes(cmd)) return no('unknown');
      if (mode === 'rotate') {
        if (cmd === 'RIGHT' || cmd === 'LEFT') { const d = cmd === 'RIGHT' ? 1 : -1; if (spin === d) return no('already'); spin = d; return { ok: true, action: { type: 'spin', dir: d } }; }
        if (cmd === 'FIST') { spin = 0; mode = 'nav'; return { ok: true, action: { type: 'stop' } }; }
        return no('already-rotate');
      }
      if (busy) return no('transition');
      if (cmd === 'FIST') return no('nothing-to-stop');
      if (cmd === 'OPEN') { if (i === 0) return go(1); if (i === 3) { mode = 'rotate'; return { ok: true, action: { type: 'mode', mode } }; } return no('open-only-first-and-last'); }
      if (cmd === 'RIGHT') return i < 3 ? go(i + 1) : no('last-scene');
      return i > 0 ? go(i - 1) : no('first-scene');
    }
    return { command, done() { busy = false; }, lost() { if (!spin) return null; spin = 0; return { type: 'spin', dir: 0 }; },
      reset() { i = 0; mode = 'nav'; spin = 0; busy = false; },
      // Vuelve a una escena sin transición (p. ej., la planta cuando el 3D no está disponible): navegación, sin giro.
      goTo(name) { const k = SCENES.indexOf(name); if (k < 0) return false; i = k; mode = 'nav'; spin = 0; busy = false; return true; },
      get scene() { return scene(); }, get index() { return i; }, get mode() { return mode; }, get spin() { return spin; }, get busy() { return busy; } };
  }
  const V2 = Object.freeze({ PARAMS: P2, GESTURES, SCENES, detector, experience, syntheticHand: syntheticHand2, classify: (lm, o) => classify2(lm, { ...P2, ...o }, null) });

  return Object.freeze({ PARAMS: P, create, syntheticHand, presentation, STEPS, V2 });
});
