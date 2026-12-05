/* RUBIK SOTA · Gesture Labs V2 · «Presentación con gestos» (EN ENSAYO; candidata para revisión, no publicada).
   Se carga al abrir P11 o mediante el acceso de ensayo ?gesture-lab=1 (index.html).
   Recorrido (encargo V2, §2), siempre sobre el MISMO proyecto y la MISMA revisión guardada, confirmada al abrir por la
   persistencia de RUBIK (FloorPlanApp.persistence.requireSaved); si no se puede confirmar, la presentación no empieza, lo
   explica y permite reintentar o volver:
     01 plano enrollado → 02 planta desplegada y legible → 03 transición continua de la vista cenital a la axonometría →
     04 maqueta que gira alrededor de la vivienda, sin cambiar de escala, y conserva su orientación al detenerse.
   Reutiliza: el despliegue del plano de V1 (.gl-roll), la planta de FloorPlanRevisionCompare.planSvg, los encuadres de RUBIK
   (#vTop → topWhole, #vIso → isoWhole: flyTo interpola en esfera alrededor del centro de la vivienda) y View3D.orbitBy.
   Gestos (V2 del núcleo; las dos manos, en la dirección que ve la persona): mano abierta = desplegar (01) y activar el giro
   (04); índice a la derecha / izquierda = avanzar / retroceder y, en modo giro, girar; puño = detener el giro, fijar la
   orientación y volver a la navegación. Equivalencias sin cámara: teclado (→ ← · A o Intro = mano abierta · P o Espacio =
   puño · Esc = volver) y el panel «Controles» (toque y ratón).
   Focus Experience: el editor queda oculto e inerte (diálogo modal + body.gl-focus); solo se ve la vivienda. Al salir se
   restauran la vista, la cámara 3D, la suspensión del visor, la entrada activa y, en Entregar, el desplazamiento y el foco.
   Cámara (P0): nunca se activa sola. Se apaga al volver, con «Apagar», Escape, Atrás del navegador, al abandonar la página, con
   la pestaña oculta (también mientras se pide permiso o se carga el modelo), ante un error, si falla el detector de manos o
   si la pista de vídeo termina; se liberan pistas, srcObject,
   bucle, callbacks y el modelo de manos (hands.close). Una promesa o un resultado tardíos no la reactivan ni dan órdenes.
   Vista 3D: se espera a que el visor exista y se distingue «preparando», «lista» y «no disponible»; sin 3D la planta sigue
   disponible y se puede volver. Textos nuevos en ES/EN (el resto del laboratorio, en español: límite declarado).
   No se graba, guarda ni transmite imagen; MediaPipe Hands (CDN) solo se descarga al activar la cámara. Nada se escribe en el
   proyecto. */
(function boot(tries) {
  'use strict';
  tries = tries || 0;
  const app = window.FloorPlanApp, G = window.RubikGestureCore?.V2, R = window.FloorPlanRevisionCompare;
  if (!app?.storyTargets || !G || !R) { if (tries < 200) setTimeout(() => boot(tries + 1), 100); return; }
  const nm2 = n => typeof nm === 'function' ? nm(n) : n;
  const el = (tag, attrs, parent, text) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; parent?.append(n); return n; };
  const when = at => at ? new Date(at).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : null;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (es, en) => typeof LANG === 'string' && LANG === 'en' ? en : es;
  const log = []; let seq = 0; const note = (type, data = {}) => { log.push({ n: ++seq, t: Math.round(performance.now()), type, ...data }); if (log.length > 1000) log.shift(); };
  const hashOf = o => { const s = JSON.stringify(o); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };

  // ── Revisión: la ACTIVA y guardada (una basta). Se fija al abrir y no cambia durante el recorrido. ──
  // revState: checking (pidiendo la confirmación) · ok · blocked (la persistencia no la confirma: conflicto, error, otra pestaña).
  let rev = null, single = null, revState = 'checking', revError = '';
  function load(saved) {
    const info = app.entryInfo?.() || {}, p = app.project;
    rev = { id: app.entryId, revision: saved?.revision ?? null, name: nm2(info.name || p?.name || 'Proyecto'), at: p?.updatedAt || null, project: structuredClone(p), hash: hashOf(p) };
    single = R.compare(rev.project, rev.project, { relation: 'library-variant', beforeLabel: 'Revisión', afterLabel: 'Revisión' });
  }

  // ── Interfaz: lo mínimo sobre la vivienda ──
  const SC = { rolled: 'Plano enrollado', plan: 'Planta desplegada', axo: 'Del plano al 3D', maqueta: 'Maqueta' };
  const GN = { OPEN: 'Mano abierta', FIST: 'Puño', RIGHT: 'Índice a la derecha', LEFT: 'Índice a la izquierda' };
  const exp = G.experience(), det = G.detector();
  const dlg = el('dialog', { id: 'gestureLab', class: 'gl2', 'aria-labelledby': 'glTitle', tabindex: '-1' }, document.body);
  const top = el('div', { class: 'gl-top' }, dlg);
  const back = el('button', { type: 'button', class: 'gl-chip gl-back', id: 'glBack' }, top, '← Volver a RUBIK');
  const mid = el('div', { class: 'gl-title' }, top);
  const title = el('h2', { id: 'glTitle' }, mid); const revLine = el('p', { class: 'gl-revline', id: 'glRev' }, mid);
  const camBox = el('div', { class: 'gl-chip gl-cam', role: 'status', 'aria-live': 'polite' }, top);
  const dot = el('span', { class: 'gl-dot', 'data-cam': 'off', 'aria-hidden': 'true' }, camBox), camText = el('span', { id: 'glCamText' }, camBox, 'Cámara apagada');
  const camB = el('button', { type: 'button', class: 'gl-cambtn', id: 'glCam' }, camBox, 'Activar cámara');
  const camNote = el('p', { class: 'gl-camnote', id: 'glCamNote' }, dlg, 'Cámara opcional: reconoce tu mano en este equipo para pasar escenas y girar la maqueta. No se graba, guarda ni envía imagen; el modelo de manos se descarga al activarla.');
  const stage = el('div', { class: 'gl-scene', id: 'glStage' }, dlg);
  const roll = el('div', { class: 'gl-roll', id: 'glRoll', 'data-state': 'rolled' }, stage);
  const block = el('div', { class: 'gl-block', id: 'glBlock', role: 'alert', hidden: '' }, stage);
  const blockH = el('h3', {}, block), blockMsg = el('p', { id: 'glBlockMsg' }, block), blockHelp = el('p', { class: 'gl-block-help' }, block);
  const blockRow = el('div', { class: 'gl-block-row' }, block);
  const bRetry = el('button', { type: 'button', class: 'btn primary', id: 'glRetry' }, blockRow), bBlockBack = el('button', { type: 'button', class: 'btn', id: 'glBlockBack' }, blockRow);
  const bottom = el('div', { class: 'gl-bottom' }, dlg);
  const dots = el('ol', { class: 'gl-dots', id: 'glDots', 'aria-label': 'Escenas' }, bottom);
  for (const k of G.SCENES) el('li', { 'data-scene': k, 'aria-label': SC[k] }, dots);
  const instr = el('p', { class: 'gl-instr', id: 'glInstr', 'aria-live': 'polite' }, bottom);
  const ack = el('p', { class: 'gl-ack', id: 'glAck', role: 'status', 'aria-live': 'assertive', hidden: '' }, bottom);
  const ctlB = el('button', { type: 'button', class: 'gl-chip gl-ctlbtn', id: 'glCtlToggle', 'aria-expanded': 'false', 'aria-controls': 'glCtl' }, dlg, 'Controles');
  const ctl = el('div', { class: 'gl-ctl', id: 'glCtl', hidden: '', role: 'group', 'aria-label': 'Controles sin cámara' }, dlg);
  const bPrev = el('button', { type: 'button', class: 'btn', id: 'glPrev' }, ctl), bOpen = el('button', { type: 'button', class: 'btn', id: 'glOpen' }, ctl, '✋ Mano abierta');
  const bFist = el('button', { type: 'button', class: 'btn', id: 'glFist' }, ctl, '✊ Puño · detener'), bNext = el('button', { type: 'button', class: 'btn primary', id: 'glNext' }, ctl);
  el('p', { class: 'gl-keys' }, ctl, 'Teclado: → avanzar o girar a la derecha · ← retroceder o girar a la izquierda · A o Intro: mano abierta · P o Espacio: puño · Esc: volver.');
  const video = el('video', { playsinline: '', muted: '', hidden: '' }, dlg); video.muted = true; video.playsInline = true;

  let origin = null, entry0 = null, ctx0 = null, session = 0, prep = null, restoring = false, restoreDone = Promise.resolve(); const poses = {};
  let d3 = 'waiting', d3Why = null; // vista 3D: waiting (el visor aún carga o se prepara) · ready · failed (sin WebGL, sin visor o error)
  const INSTR = {
    rolled: ['Abre la mano para desplegar el plano', 'Pulsa → o abre «Controles» para desplegar el plano'],
    plan: ['Señala a la derecha para verla en 3D · a la izquierda, para enrollarla', '→ para verla en 3D · ← para enrollarla'],
    axo: ['Señala a la derecha para la maqueta · a la izquierda, para volver a la planta', '→ para la maqueta · ← para volver a la planta'],
    maqueta: ['Abre la mano para girar la maqueta · señala a la izquierda para volver', 'A o «Mano abierta» para girar · ← para volver'],
    rotate: ['Señala a un lado para girar · puño para detener y fijar la orientación', '→ / ← para girar · P o «Puño» para detener'] };
  const camOn = () => dot.dataset.cam === 'on' || dot.dataset.cam === 'lost';
  function render() {
    const sc = exp.scene, rot = exp.mode === 'rotate';
    dlg.dataset.scene = sc; dlg.dataset.mode = exp.mode; dlg.dataset.spin = String(exp.spin);
    for (const li of dots.children) li.toggleAttribute('data-on', li.dataset.scene === sc);
    dots.setAttribute('aria-label', `Escena ${exp.index + 1} de 4 · ${SC[sc]}`);
    const ready = revState === 'ok', no3d = sc === 'plan' && d3 === 'failed', wait3d = dlg.dataset.trans === 'plan-axo' && d3 === 'waiting';
    dlg.dataset.rev = revState; dlg.dataset.d3 = d3;
    instr.textContent = revState === 'checking' ? T('Confirmando la revisión guardada…', 'Confirming the saved revision…')
      : revState === 'blocked' ? T('La presentación no ha empezado: la revisión no está confirmada', 'The presentation has not started: the revision is not confirmed')
      : wait3d ? T('Preparando la vista 3D de la vivienda…', 'Preparing the 3D view of the home…')
      : no3d ? T('La vista 3D no está disponible en este equipo · ← para enrollar el plano o «Volver»', '3D view is not available on this device · ← to roll up the plan or "Back"')
      : INSTR[rot ? 'rotate' : sc][camOn() ? 0 : 1];
    back.textContent = origin === 'P11' ? '← Volver a Entregar' : origin === 'P1' ? '← Volver a P1' : origin === 'home' ? '← Volver al inicio' : '← Volver a RUBIK';
    bPrev.textContent = rot ? '⟲ Girar a la izquierda' : '← Anterior'; bNext.textContent = rot ? 'Girar a la derecha ⟳' : 'Siguiente →';
    bPrev.disabled = !ready || (!rot && exp.index === 0); bNext.disabled = !ready || (!rot && (exp.index === 3 || no3d));
    bOpen.disabled = !ready || rot || !(exp.index === 0 || exp.index === 3); bFist.disabled = !ready || !rot;
    camB.disabled = !ready && !(stream || dot.dataset.cam === 'starting'); ctlB.disabled = !ready;
    roll.hidden = !ready; block.hidden = revState !== 'blocked';
    if (revState === 'blocked') { blockH.textContent = T('No se puede presentar todavía', 'The presentation cannot start yet');
      blockMsg.textContent = revError; blockHelp.textContent = T('La presentación solo muestra una revisión guardada y confirmada. Resuelve el guardado en RUBIK y vuelve a intentarlo.', 'The presentation only shows a saved, confirmed revision. Resolve saving in RUBIK and try again.');
      bRetry.textContent = T('Reintentar', 'Try again'); bBlockBack.textContent = back.textContent; }
    // Un control con foco que se desactiva (p. ej., «Siguiente» en la última escena) cede el foco al otro control del panel.
    const fa = document.activeElement; if (fa?.disabled && dlg.contains(fa)) { const alt = [...ctl.querySelectorAll('button')].find(b => !b.disabled); (alt && !ctl.hidden ? alt : dlg).focus(); }
    title.textContent = rev ? rev.name : 'Presentación con gestos';
    revLine.textContent = rev ? `${rev.revision != null ? T(`Revisión guardada n.º ${rev.revision}`, `Saved revision no. ${rev.revision}`) : T('Revisión guardada', 'Saved revision')}${rev.at ? ' · ' + when(rev.at) : ''} · ${T('la misma en las cuatro escenas', 'the same in all four scenes')}` : '';
  }
  let ackT = 0; function confirmMsg(text) { ack.textContent = text; ack.dataset.kind = text.startsWith('✓') ? 'ok' : 'hint'; ack.hidden = false; clearTimeout(ackT); ackT = setTimeout(() => { ack.hidden = true; }, 2200); note('ack', { text }); }
  const HINT = { 'open-only-first-and-last': 'La mano abierta despliega el plano (escena 1) y activa el giro (escena 4). Para avanzar, señala a la derecha.',
    'nothing-to-stop': 'El puño detiene el giro de la maqueta; aquí no hay nada que detener.', 'last-scene': 'Es la última escena: abre la mano para girar la maqueta.',
    'first-scene': 'Es la primera escena.', transition: 'Un momento: termina la transición.', 'already-rotate': 'El giro ya está activado: señala a un lado o cierra el puño.', already: '' };

  // ── Órdenes (gestos, teclado y controles llegan aquí) ──
  function act(cmd, source) {
    if (!dlg.open || revState !== 'ok') return null;
    // Sin 3D en este equipo: desde la planta no se avanza (la escena 3D no existiría); se explica y la persona sigue en la planta.
    if (cmd === 'RIGHT' && exp.scene === 'plan' && exp.mode === 'nav' && !exp.busy && d3 === 'failed') {
      note('command', { cmd, source, ok: false, reason: 'no-3d', action: null, scene: exp.scene, mode: exp.mode });
      confirmMsg(T('La vista 3D no está disponible en este equipo: la planta sigue disponible.', '3D view is not available on this device: the plan is still available.')); render(); return { ok: false, reason: 'no-3d' }; }
    const r = exp.command(cmd); note('command', { cmd, source, ok: r.ok, reason: r.reason || null, action: r.action || null, scene: exp.scene, mode: exp.mode });
    const by = source === 'gesture' ? GN[cmd] : `${GN[cmd]} (${source === 'keyboard' ? 'teclado' : 'control'})`;
    if (!r.ok) { const h = HINT[r.reason]; if (h && !(source === 'gesture' && r.reason === 'transition')) confirmMsg(h); return r; }
    const a = r.action;
    if (a.type === 'scene') { confirmMsg(`✓ ${by} → ${SC[a.to]}`); transition(a.from, a.to); }
    else if (a.type === 'mode') confirmMsg(`✓ ${by} → giro activado`);
    else if (a.type === 'spin') { spinTo(a.dir); confirmMsg(`✓ ${by} → la maqueta gira a la ${a.dir > 0 ? 'derecha' : 'izquierda'}`); }
    else if (a.type === 'stop') { stopSpin(false); confirmMsg(`✓ ${by} → giro detenido · orientación fijada`); }
    render(); return r;
  }
  bPrev.onclick = () => act('LEFT', 'button'); bNext.onclick = () => act('RIGHT', 'button'); bOpen.onclick = () => act('OPEN', 'button'); bFist.onclick = () => act('FIST', 'button');
  // Con el panel abierto en pantallas estrechas, la instrucción y la confirmación suben por encima de él (no quedan tapadas).
  const syncCtl = () => { dlg.toggleAttribute('data-ctl-open', !ctl.hidden); dlg.style.setProperty('--gl-ctl-h', ctl.hidden ? '0px' : ctl.offsetHeight + 'px'); };
  ctlB.onclick = () => { const on = ctl.hidden; ctl.hidden = !on; ctlB.setAttribute('aria-expanded', String(on)); syncCtl(); note('controls', { open: on }); if (on) (bNext.disabled ? bPrev : bNext).focus(); };
  addEventListener('resize', () => { if (dlg.open) syncCtl(); });
  // En el documento (no solo en el diálogo): si el control pulsado se desactiva, el foco cae al body y el teclado debe seguir.
  document.addEventListener('keydown', e => {
    if (!dlg.open || e.repeat || e.target.closest?.('input,textarea,select')) return; const onBtn = !!e.target.closest?.('button'), k = e.key;
    const cmd = k === 'ArrowRight' ? 'RIGHT' : k === 'ArrowLeft' ? 'LEFT' : /^a$/i.test(k) || (k === 'Enter' && !onBtn) ? 'OPEN' : /^p$/i.test(k) || (k === ' ' && !onBtn) ? 'FIST' : null;
    if (cmd) { e.preventDefault(); act(cmd, 'keyboard'); }
  });

  // ── Escenas: despliegue del plano (V1) y encuadres de RUBIK ──
  async function waitIdle(ms = 5000) { const t0 = performance.now(); await sleep(40); while (performance.now() - t0 < ms) { const m = window.View3D?.lifecycleMetrics; if (m && !m.flying && !m.animating) return true; await sleep(40); } return false; }
  // Encuadres de RUBIK (topWhole e isoWhole, capturados de #vTop y #vIso al preparar). En pantallas estrechas RUBIK no aleja
  // la cámara (solo lo hace con varias plantas apiladas) y la vivienda quedaría cortada: aquí se aleja a lo largo del MISMO eje
  // (misma dirección y centro; solo la distancia, × k). En escritorio y en horizontal, k = 1.
  const fitK = () => { const st = document.getElementById('stage'), w = st?.clientWidth || innerWidth, h = st?.clientHeight || innerHeight; return Math.min(3, Math.max(1, 1.3 / (w / Math.max(1, h)))); /* margen para la diagonal al girar */ };
  const framed = kind => { const p = poses[kind], k = fitK(); return p && { ...p, position: p.position.map((v, i) => p.target[i] + (v - p.target[i]) * k) }; };
  const V = { sub: (a, b) => a.map((v, i) => v - b[i]), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); } };
  function lookQuat(pos, t) { // cámara mirando a t con «arriba» = +Y (como camera.lookAt)
    const z = V.norm(V.sub(pos, t)); let x = V.cross([0, 1, 0], z); x = Math.hypot(...x) < 1e-9 ? [1, 0, 0] : V.norm(x); const y = V.cross(z, x);
    const [m00, m10, m20] = x, [m01, m11, m21] = y, [m02, m12, m22] = z, tr = m00 + m11 + m22;
    if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; }
    if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
    if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
  }
  const sph = p => { const d = V.sub(p.position, p.target), r = Math.hypot(...d); return { r, phi: Math.acos(Math.max(-1, Math.min(1, d[1] / r))), th: Math.atan2(d[0], d[2]) }; };
  // Paso continuo de un encuadre a otro: interpolación esférica alrededor del centro de la vivienda, como camTween de RUBIK.
  function tweenTo(B, ms, my) {
    let A; try { A = window.View3D.presentationPose(); } catch { A = null; }
    if (!A || ms <= 0) { window.View3D.presentationRestorePose(B); return Promise.resolve(); }
    const a = sph(A), b = sph(B); let dth = Math.atan2(Math.sin(b.th - a.th), Math.cos(b.th - a.th)); const t0 = performance.now();
    return new Promise(res => { const step = now => {
      if (my !== session) return res();
      const u = Math.min(1, (now - t0) / ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      if (u >= 1) { window.View3D.presentationRestorePose(B); return res(); }
      const t = A.target.map((v, i) => v + (B.target[i] - v) * e), r = a.r + (b.r - a.r) * e, ph = a.phi + (b.phi - a.phi) * e, th = a.th + dth * e;
      const pos = [t[0] + r * Math.sin(ph) * Math.sin(th), t[1] + r * Math.cos(ph), t[2] + r * Math.sin(ph) * Math.cos(th)];
      window.View3D.presentationRestorePose({ position: pos, quaternion: lookQuat(pos, t), target: t, fov: B.fov });
      requestAnimationFrame(step); };
      requestAnimationFrame(step); });
  }
  async function frame(kind, my, ms) { if (my !== session || !poses[kind]) return; await tweenTo(framed(kind), reduced() ? 0 : ms, my); }
  // Se prepara detrás de las escenas de plano (opacas): 3D activo, poses cenital y axonométrica de la vivienda entera.
  // El visor (módulo de three.js) puede llegar DESPUÉS de abrir: se espera a que exista. Estados: waiting → ready | failed.
  const set3d = (my, state, why) => { if (my !== session) return; d3 = state; d3Why = why || null; note('3d', { state, why: d3Why }); render(); };
  async function prepare3D(my) {
    const fail = why => { set3d(my, 'failed', why); return false; };
    try {
      const probe = document.createElement('canvas'); if (!probe.getContext('webgl2') && !probe.getContext('webgl')) return fail('webgl');
      set3d(my, 'waiting', window.View3D ? 'view' : 'viewer');
      const t0 = performance.now();
      while (!window.View3D) { if (my !== session) return false; if (performance.now() - t0 > 45000) return fail('viewer-timeout'); await sleep(100); }
      if (my !== session) return false;
      // setView no cambia si otra transición está en curso: se reintenta; si sigue en 2D, el navegador no abre el 3D.
      for (let i = 0; app.viewMode !== '3d'; i++) { if (i === 4) return fail('view'); await setView('3d'); if (my !== session) return false; if (app.viewMode !== '3d') await sleep(600); }
      window.View3D?.setSuspended?.(false); window.RubikNav3D?.setOpen?.(false);
      const t1 = performance.now(); while (performance.now() - t1 < 20000) { const m = window.View3D?.lifecycleMetrics; if (m && !m.pendingAssets && !m.animating) break; await sleep(80); }
      if (my !== session) return false;
      document.getElementById('vIso')?.click(); await waitIdle(); if (my !== session) return false; poses.iso = window.View3D.presentationPose();
      document.getElementById('vTop')?.click(); await waitIdle(); if (my !== session) return false; poses.top = window.View3D.presentationPose();
      note('prepared', { target: poses.iso.target }); set3d(my, 'ready'); return true;
    } catch (e) { note('3d-error', { message: e.message }); return fail('error'); }
  }
  addEventListener('floorplan-3d-context-lost', () => { if (!dlg.open) return; const my = session; stopSpin(true); delete poses.iso; delete poses.top; dlg.dataset.view = 'plan';
    if (exp.index >= 2) exp.goTo('plan'); set3d(my, 'failed', 'context-lost'); });
  async function transition(from, to) {
    const my = session, rm = reduced(); dlg.dataset.trans = `${from}-${to}`; note('transition', { from, to, reduced: rm });
    try {
      if (from === 'rolled' && to === 'plan') { roll.dataset.state = 'open'; await sleep(rm ? 0 : 1450); }
      else if (to === 'rolled') { roll.dataset.state = 'rolled'; await sleep(rm ? 0 : 1450); }
      else if (from === 'plan' && to === 'axo') {
        if (d3 === 'waiting') render(); // «Preparando la vista 3D…»: el visor aún carga
        const ok = await prep; if (my !== session) return;
        if (!ok) { exp.goTo('plan'); confirmMsg(T('La vista 3D no está disponible en este equipo: la planta sigue disponible.', '3D view is not available on this device: the plan is still available.')); }
        else { await frame('top', my, 0); dlg.dataset.view = '3d'; await sleep(rm ? 0 : 700); await frame('iso', my, 1200); }
      } else if (from === 'axo' && to === 'plan') { await frame('top', my, 1000); dlg.dataset.view = 'plan'; await sleep(rm ? 0 : 700); }
      else await sleep(rm ? 0 : 350);
    } finally { if (my === session) { delete dlg.dataset.trans; exp.done(); note('scene', { scene: exp.scene }); render(); } }
  }

  // ── Giro de la maqueta: velocidad angular suavizada alrededor del centro de la vivienda; la distancia (escala) no cambia ──
  let omega = 0, target = 0, spinAngle = 0, raf = 0, lastT = 0;
  function tick(now) {
    const dt = Math.min(0.25, Math.max(0, (now - lastT) / 1000)); lastT = now; // por tiempo real: la velocidad no depende de los fps
    omega += (target - omega) * (1 - Math.exp(-dt / 0.3));
    if (target === 0 && Math.abs(omega) < 0.01) { omega = 0; raf = 0; note('spin-stopped', { angle: +spinAngle.toFixed(3) }); return; }
    if (dt > 0) { const r = window.View3D?.orbitBy?.(-omega * dt); if (r?.ok) spinAngle += omega * dt; }
    raf = requestAnimationFrame(tick);
  }
  function spinTo(dir) { target = dir * (reduced() ? 0.3 : 0.6); if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); } }
  function stopSpin(now) { target = 0; if (now) { omega = 0; if (raf) cancelAnimationFrame(raf); raf = 0; } }

  // ── Cámara (opcional, explícita) ──
  let stream = null, hands = null, token = 0, running = false, handsCreated = 0, handsClosed = 0, lastLabel = null;
  const camState = (s, t) => { dot.dataset.cam = s; camText.textContent = t; camB.textContent = s === 'on' || s === 'lost' || s === 'starting' ? 'Apagar cámara' : 'Activar cámara'; camNote.hidden = s !== 'off' && s !== 'denied' && s !== 'error'; note('camera', { state: s }); render(); };
  function onGesture(lm, t, meta) {
    if (!dlg.open) return;
    const r = det.frame(lm, t, meta || {});
    for (const e of r.events) {
      if (e.type === 'gesture') act(e.g, 'gesture');
      else if (e.type === 'pause') { const s = exp.lost(); if (s) { stopSpin(true); confirmMsg('Mano perdida · giro detenido; la orientación se conserva'); render(); } note('hand', { state: 'pause' }); }
      else if (e.type === 'lost') camState('lost', 'Mano perdida · en pausa, no se ha cambiado nada');
      else if (e.type === 'found') camState('on', 'Cámara activa · mano detectada');
      else if (e.type === 'blocked') note('blocked', { g: e.g });
      else if (e.type === 'fast') note('fast', { speed: e.speed });
    }
    if (r.hand && dot.dataset.cam === 'on' && r.label !== lastLabel) { lastLabel = r.label; camText.textContent = 'Cámara activa · ' + (GN[r.label] ? GN[r.label].toLowerCase() : 'mano detectada'); }
  }
  async function startCam() {
    const my = ++token; camState('starting', 'Pidiendo permiso y cargando el modelo de manos… puedes volver o seguir sin cámara');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
      if (my !== token || !dlg.open || document.hidden) { s.getTracks().forEach(t => t.stop()); note('camera-abort', { at: 'permission' }); return; }
      stream = s; video.srcObject = s; await video.play().catch(() => { });
      for (const tr of s.getVideoTracks()) tr.addEventListener('ended', () => camFail(my, 'track-ended', 'La cámara se ha desconectado · sigue con «Controles» o el teclado.', 'The camera was disconnected · continue with "Controls" or the keyboard.'));
      if (!window.Hands && !window.__glNoModel) await new Promise((ok, ko) => { const sc = el('script', { src: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js', crossorigin: 'anonymous' }, document.head); sc.onload = ok; sc.onerror = () => ko(Error('No se pudo cargar el modelo de manos.')); });
      if (my !== token || !stream) { note('camera-abort', { at: 'model' }); return; }
      if (window.Hands) { const h = new window.Hands({ locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${f}` }); handsCreated++; hands = h;
        h.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.5 });
        h.onResults(res => { if (my !== token || !stream) return; onGesture(res.multiHandLandmarks?.[0] || null, performance.now(), { score: res.multiHandedness?.[0]?.score }); }); }
      if (my !== token || !stream) { note('camera-abort', { at: 'start' }); return; }
      det.reset(); camState('on', 'Cámara activa · procesamiento en este equipo; no se graba ni se guarda imagen'); running = true; loop(my);
    } catch (e) { if (my !== token) return; stopCam('error'); const denied = /NotAllowed|Permission|denied/i.test(e.name + e.message); camState('denied', denied ? 'Permiso denegado · sigue sin cámara' : 'No se pudo activar la cámara · sigue sin cámara'); note('camera-error', { name: e.name }); }
  }
  // Si el detector falla, la cámara se APAGA (pistas, modelo y bucle) y el recorrido sigue con controles y teclado. Un fallo
  // tardío de una activación anterior (token distinto) no toca la cámara reactivada.
  const camFail = (my, why, es, en) => { if (my !== token) return; note('camera-fail', { why }); stopCam(why); camState('error', T(es, en)); };
  async function loop(my) {
    if (!running || my !== token) return;
    if (hands && video.readyState >= 2) { try { await hands.send({ image: video }); }
      catch (e) { note('detector-error', { message: String(e?.message || e).slice(0, 120), stale: my !== token });
        return camFail(my, 'detector-error', 'El reconocimiento de manos ha fallado · cámara apagada. Sigue con «Controles» o el teclado.', 'Hand recognition failed · camera off. Continue with "Controls" or the keyboard.'); } }
    if (running && my === token) requestAnimationFrame(() => loop(my));
  }
  function stopCam(why) {
    token++; running = false;
    if (stream) { stream.getTracks().forEach(t => { try { t.stop(); } catch { } }); stream = null; }
    try { video.pause(); } catch { } video.srcObject = null;
    if (hands) { const h = hands; hands = null; try { h.onResults?.(() => { }); } catch { } try { const p = h.close?.(); handsClosed++; p?.catch?.(() => { }); } catch { } }
    det.reset(); lastLabel = null; if (exp.lost()) stopSpin(true);
    if (dot.dataset.cam !== 'off' && dot.dataset.cam !== 'denied') note('camera-stop', { why: why || 'stop' });
    if (dot.dataset.cam !== 'denied' || why === 'exit') camState('off', 'Cámara apagada');
  }
  camB.onclick = () => (stream || dot.dataset.cam === 'starting') ? stopCam('button') : startCam();
  back.onclick = () => dlg.close();
  document.addEventListener('visibilitychange', () => { if (document.hidden && (stream || dot.dataset.cam === 'starting')) stopCam('hidden'); });
  addEventListener('pagehide', () => { stopCam('pagehide'); if (dlg.open) dlg.close(); });
  addEventListener('popstate', () => { if (dlg.open) { note('back-navigation'); dlg.close(); } });
  addEventListener('hashchange', () => { if (dlg.open) { note('back-navigation'); dlg.close(); } });

  // ── Entrar y volver ──
  // Devuelve una promesa que se cumple cuando el diálogo está abierto: launch() (Entregar) la espera para devolver foco y
  // desplazamiento al cerrar, también si la apertura tuvo que esperar a que terminase la salida anterior.
  async function open(opts) {
    if (dlg.open) return;
    // Reabrir mientras termina la salida anterior: se espera a que acabe (vista, cámara 3D e historial), para no capturar un
    // contexto a medias ni que el «Atrás» de la salida anterior cierre esta.
    if (restoring) { note('open-deferred'); await restoreDone; if (dlg.open) return; }
    origin = opts?.origin || 'launcher'; entry0 = app.entryId; rev = null; single = null; revState = 'checking'; revError = ''; d3 = 'waiting'; d3Why = null; prep = null;
    exp.reset(); det.reset(); stopSpin(true); spinAngle = 0; delete poses.iso; delete poses.top;
    let pose = null; try { if (app.viewMode === '3d') pose = window.View3D?.presentationPose?.(); } catch { }
    // Sin visor todavía (abre antes de que cargue el 3D): la suspensión se decide al salir con la regla de la app (Entregar
    // visible = visor suspendido, como setInert).
    ctx0 = { viewMode: app.viewMode, pose, suspended: window.View3D ? !!window.View3D.suspended : null, area: window.FloorPlanProfessionalUI?.area || null };
    const my = ++session; roll.replaceChildren(); roll.dataset.state = 'rolled'; dlg.dataset.view = 'plan'; delete dlg.dataset.trans;
    ctl.hidden = true; ctlB.setAttribute('aria-expanded', 'false'); syncCtl(); ack.hidden = true;
    document.body.classList.add('gl-active', 'gl-focus');
    camState('off', 'Cámara apagada'); render(); dlg.showModal(); dlg.focus();
    // «Atrás» del navegador cierra la presentación y deja a la persona donde estaba (entrada propia, misma URL).
    try { history.pushState({ ...history.state, rubikGestureLab: true }, '', location.href); } catch { }
    note('open', { origin, entry: entry0, ctx: { viewMode: ctx0.viewMode, suspended: ctx0.suspended, area: ctx0.area } });
    confirmRevision(my);
  }
  // La revisión que se presenta es la que la persistencia de RUBIK confirma como guardada (sin cambios pendientes ni otra
  // pestaña más reciente). Hasta entonces no se muestra el plano ni se aceptan órdenes; si no se confirma, se explica.
  async function confirmRevision(my) {
    revState = 'checking'; render();
    let saved;
    try { saved = app.persistence?.requireSaved ? await app.persistence.requireSaved() : { status: 'saved', revision: null }; }
    catch (e) { if (my !== session || !dlg.open) return; revState = 'blocked'; revError = e?.message || String(e); note('revision-blocked', { message: revError }); render(); bRetry.focus(); return; }
    if (my !== session || !dlg.open) return;
    load(saved); revState = 'ok';
    const w = el('div', { class: 'gl-plan' }, roll); w.innerHTML = R.planSvg(single, 'before', rev.project, { title: '' });
    el('span', { class: 'gl-roll-edge', 'aria-hidden': 'true' }, roll);
    note('revision', { id: rev.id, revision: rev.revision, hash: rev.hash }); render();
    if (!dlg.contains(document.activeElement) || block.contains(document.activeElement)) dlg.focus();
    prep = prepare3D(my);
  }
  bRetry.onclick = () => { note('revision-retry'); dlg.focus(); confirmRevision(session); };
  bBlockBack.onclick = () => dlg.close();
  const suspendedAtExit = () => ctx0?.suspended ?? !(document.getElementById('professionalWorkspace')?.hidden ?? true);
  dlg.addEventListener('close', async () => {
    const my = ++session; stopSpin(true); stopCam('exit'); exp.reset(); delete dlg.dataset.trans; revState = 'checking';
    document.body.classList.remove('gl-active', 'gl-focus'); restoring = true; let done; restoreDone = new Promise(r => { done = r; });
    try { if (ctx0) window.View3D?.setSuspended?.(suspendedAtExit()); } catch { }
    // Si se sale mientras se prepara el 3D (p. ej., cambiando a la vista 3D), se espera a que la preparación lo note y pare:
    // si no, terminaría después de restaurar y dejaría el editor en 3D.
    if (prep) { await Promise.race([prep, sleep(8000)]); prep = null; }
    try { if (ctx0?.viewMode === '3d') { if (app.viewMode !== '3d') await setView('3d'); if (ctx0.pose) window.View3D.presentationRestorePose(ctx0.pose); } else if (app.viewMode === '3d') await setView('2d'); } catch (e) { note('restore-error', { message: e.message }); }
    try { if (ctx0) window.View3D?.setSuspended?.(suspendedAtExit()); } catch { }
    try { if (entry0 && app.entryId !== entry0) app.openEntry(entry0); } catch { }
    // Cerrada sin «Atrás»: se retira la entrada propia del historial y se conserva el foco que dejó la ruta de origen
    // (Entregar restaura foco y desplazamiento al recibir «close»; el «popstate» de la app movería el foco).
    if (history.state?.rubikGestureLab) { await sleep(0); const f = document.activeElement;
      await new Promise(r => { const t = setTimeout(r, 1500); addEventListener('popstate', () => { clearTimeout(t); r(); }, { once: true }); history.back(); });
      await sleep(0); if (f && f !== document.body && f.isConnected && document.activeElement !== f) f.focus({ preventScroll: true }); }
    restoring = false; done(); note('exit', { origin, session: my, viewMode: app.viewMode, suspended: !!window.View3D?.suspended });
    if (origin === 'home') window.FloorPlanGuideUI?.openWelcome?.();
  });
  async function demo() { const ex = document.getElementById('welcomeExample'); if (ex) { ex.click(); await sleep(900); } open({ origin: 'home' }); }

  // ── Accesos adicionales del laboratorio, reservados al enlace de ensayo ──
  function injectP1() { const card = document.querySelector('#professionalWorkspace [data-entrega-code="P1"]'); if (!card || card.querySelector('#glFromP1')) return;
    const host = card.querySelector('button:not(.perla-card-selector)')?.parentElement || card.querySelector('.body') || card;
    const b = el('button', { type: 'button', class: 'btn', id: 'glFromP1', 'data-route': 'gesture-lab-p1' }, null, 'Presentar con gestos (en ensayo)'); host.append(b); b.onclick = () => open({ origin: 'P1' }); }
  function injectHome() { const ul = document.querySelector('#welcomeModules .welcome-modules-grid'); if (!ul || ul.querySelector('[data-service="gesture-presentation"]')) return;
    const li = el('li', { class: 'ai-service is-featured gl-home', 'data-service': 'gesture-presentation', 'data-state': 'pilot' }); ul.prepend(li);
    const meta = el('p', { class: 'ai-service-meta' }, li); el('span', { class: 'capability-state', 'data-state': 'pilot' }, meta, 'En ensayo · para revisión');
    el('h4', {}, li, 'Presentación con gestos');
    el('p', { class: 'ai-service-what' }, li, 'El plano enrollado se despliega, pasa al 3D de la misma vivienda y termina en una maqueta que gira. Con botones, teclado o, si quieres, con la cámara.');
    const more = el('details', { class: 'ai-service-more' }, li); el('summary', {}, more, 'Qué no es y condiciones');
    el('p', { class: 'ai-service-not' }, more, 'No graba ni guarda imagen; la cámara es opcional y se apaga al salir.');
    el('p', { class: 'ai-service-limits' }, more, 'En ensayo: gestos validados con entrada sintética; falta la prueba con cámara física. Necesita HTTPS para la cámara.');
    const b = el('button', { type: 'button', class: 'btn ai-service-go', id: 'welcomeAI-gesture-presentation' }, li, 'Ver la demo con la vivienda de ejemplo'); b.onclick = () => demo(); }
  if (new URLSearchParams(location.search).get('gesture-lab') === '1') {
    let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; injectP1(); injectHome(); }); }).observe(document.body, { childList: true, subtree: true });
    injectP1(); injectHome();
    const launch = el('button', { type: 'button', class: 'btn gl-launch', id: 'gestureLabOpen' }, document.body, 'Presentar con gestos · laboratorio'); launch.onclick = () => open({ origin: 'launcher' });
  }

  // Gancho de ensayo: fotogramas SINTÉTICOS (rotulado; no simula una cámara real) y lectura del estado.
  window.RubikGestureLab = { open, demo, feed: (lm, t, meta) => onGesture(lm, t, meta), synthetic: G.syntheticHand, params: G.PARAMS,
    get origin() { return origin; }, get scene() { return exp.scene; }, get mode() { return exp.mode; }, get spin() { return exp.spin; }, get busy() { return exp.busy; },
    get spinAngle() { return spinAngle; }, get spinning() { return !!raf; }, get prepared() { return !!poses.iso; }, get d3() { return { state: d3, why: d3Why }; }, get revState() { return { state: revState, error: revError }; }, get framing() { return { k: fitK(), top: framed('top'), iso: framed('iso') }; }, get restoring() { return restoring; }, get poses() { return structuredClone(poses); },
    get revision() { return rev && { id: rev.id, revision: rev.revision, hash: rev.hash, now: hashOf(app.project), entry: app.entryId }; },
    get camera() { return { state: dot.dataset.cam, tracks: stream ? stream.getTracks().map(t => t.readyState) : [], handsCreated, handsClosed, model: hands ? 'loaded' : 'none', running }; },
    get log() { return log.slice(); } };
  document.dispatchEvent(new CustomEvent('rubik:gesture-lab-ready'));
})();
