'use strict';
// Gesture Labs V2 · «Presentación con gestos» en la app real (?gesture-lab=1), desde Entregar → P11.
// Recorrido: plano enrollado → planta desplegada → transición continua a la axonometría → maqueta que gira alrededor de la
// vivienda, siempre sobre la misma revisión; vuelta a Entregar con su foco y su desplazamiento.
// Entradas: gestos SINTÉTICOS (RubikGestureCore.V2.syntheticHand, por el gancho del laboratorio y con reloj virtual de 33 ms),
// teclado y toque (panel «Controles»). La cámara se sustituye por una pista de canvas y, cuando se indica, el modelo de
// manos por un sustituto local que cuenta sus cierres; nunca hay cámara física ni red. La prueba física es de Juanma y Codex.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const K = require('./ux07/kit.cjs'), { accion } = require('./helpers-perla-entregar.cjs');
let env; test.before(async () => { env = await K.start({ authority: true }); }); test.after(async () => { await env?.stop(); });
const REC = process.env.GL_REC, SHOTS = process.env.GL_SHOTS;
const CJK = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const HANDS_URL = '**/@mediapipe/hands@0.4.1675469240/hands.js';
// Sustituto del modelo de manos: devuelve en cada envío los puntos de window.__fakeLm y cuenta creaciones y cierres.
// window.__sendMode: 'fail' = cada envío se rechaza (detector roto) · 'hang' = el envío queda pendiente hasta que la prueba lo
// rechace (window.__pending), para simular el fallo TARDÍO de una activación anterior.
const FAKE_HANDS = `window.Hands=class{constructor(){window.__fakeMade=(window.__fakeMade||0)+1;this.cb=null;}setOptions(){}onResults(cb){this.cb=cb;if(!window.__fakeFirstCb)window.__fakeFirstCb=cb;}
 async send(){const m=window.__sendMode;if(m==='fail'){window.__sendErr=(window.__sendErr||0)+1;throw new Error('inference failed');}
 if(m==='hang')return new Promise((_,rej)=>{(window.__pending=window.__pending||[]).push(rej);});
 const lm=window.__fakeLm;if(this.cb)this.cb({multiHandLandmarks:lm?[lm]:[],multiHandedness:lm?[{score:.95}]:[]});}close(){window.__fakeClosed=(window.__fakeClosed||0)+1;return Promise.resolve();}};`;

async function boot(vp, { camera = 'granted', delay = 0, model = null, modelGate = false, threeGate = false, noWebGL = false } = {}) {
  const ctx = await env.browser.newContext({ viewport: { width: vp.width, height: vp.height }, ...(vp.reduced ? { reducedMotion: 'reduce' } : {}), ...(vp.touch ? { isMobile: true, hasTouch: true } : {}), ...(REC && vp.rec ? { recordVideo: { dir: REC, size: { width: vp.width, height: vp.height } } } : {}) });
  await ctx.addInitScript(([cam, delay, model, noWebGL]) => {
    if (!model) window.__glNoModel = true; window.__gum = 0; window.__glTracks = [];
    const md = navigator.mediaDevices || (navigator.mediaDevices = {});
    md.getUserMedia = async () => { window.__gum++;
      if (cam === 'denied') { const e = new Error('Permission denied'); e.name = 'NotAllowedError'; throw e; }
      const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); let n = 0; setInterval(() => { g.fillStyle = n++ % 2 ? '#333' : '#444'; g.fillRect(0, 0, 64, 48); }, 60);
      const s = c.captureStream(15); window.__glTracks.push(...s.getTracks()); if (delay) await new Promise(r => setTimeout(r, delay)); return s; };
    // Equipo sin 3D: ningún lienzo ofrece WebGL (el 2D sigue funcionando).
    if (noWebGL) { const g0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/i.test(k) ? null : g0.call(this, k, ...a); }; }
    // Espía de la autoridad de guardado (la presentación debe pedirle la confirmación de la revisión).
    window.__rs = 0; const hook = () => { const p = window.FloorPlanApp?.persistence; if (!p?.requireSaved || p.__glSpy) return !!p?.__glSpy; const f = p.requireSaved; p.requireSaved = (...a) => { window.__rs++; return f.apply(p, a); }; p.__glSpy = true; return true; };
    const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 20);
  }, [camera, delay, model, noWebGL]);
  // El visor 3D (módulo de three.js) llega tarde: se retiene hasta que la prueba lo libera (release), así la presentación se
  // abre SIEMPRE antes de que exista window.View3D, como en la máquina de Codex.
  let release = () => { }; if (threeGate) { const gate = new Promise(r => { release = r; }); await ctx.route('**/three.module.js', async r => { await gate; await r.continue(); }); }
  let releaseModel;
  const pendingModel = modelGate && new Promise(resolve => { releaseModel = resolve; });
  if (model) await ctx.route(HANDS_URL, async r => { if (pendingModel) await pendingModel; await r.fulfill({ contentType: 'application/javascript', body: FAKE_HANDS }); });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  // Con el 3D retenido, el evento «load» puede esperar al módulo: basta con el DOM y, después, con el editor listo.
  await page.goto(env.base + '?gesture-lab=1', threeGate ? { waitUntil: 'domcontentloaded' } : undefined); await page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true' && !!window.RubikGestureLab);
  if (await page.locator('#welcomeDialog').evaluate(d => d.open).catch(() => false)) await page.keyboard.press('Escape');
  return { ctx, page, errors, release, releaseModel };
}
const pause = (p, ms = 900) => REC ? p.waitForTimeout(ms) : null;
test('Entregar · P11 visible y abre desde la URL normal sin activar la cámara', { timeout: 120000 }, async t => {
  const ctx=await env.browser.newContext({viewport:{width:1440,height:900}});
  t.after(()=>ctx.close());
  const page=await ctx.newPage();
  await page.goto(env.base);
  await page.locator('#welcomeExample').click();
  await page.locator('#workArea-deliver').click();
  assert.equal(await page.evaluate(()=>!!window.RubikGestureLab),false,'carga diferida');
  await (await accion(page,'[data-route="gesture-presentation"]')).click();
  await page.locator('#gestureLab[open]').waitFor();
  assert.equal(await lab(page,'origin'),'P11');
  assert.deepEqual((await lab(page,'camera')).tracks,[]);
  assert.equal(new URL(page.url()).search,'');
  await page.locator('#glBack').click();
  await page.locator('#gestureLab[open]').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>FloorPlanProfessionalUI.area),'deliver');
});
const save = async (ctx, page, name) => { const v = REC && page.video(); await ctx.close(); if (v) fs.renameSync(await v.path(), path.join(REC, name)); };
const shot = (page, n) => SHOTS ? page.screenshot({ path: path.join(SHOTS, n) }) : null;
// Fotogramas sintéticos con RELOJ VIRTUAL (33 ms por fotograma, como una cámara a 30 fps): el resultado no depende de la carga
// de la máquina. kind: open | fist | point (o.dir: right | left | up) · o.hand: right | left · null = sin mano.
const hold = (page, kind, ms, o = {}) => page.evaluate(async ([k, ms, o]) => { const t0 = Math.max(performance.now(), (window.__glT || 0) + 33), n = Math.max(1, Math.round(ms / 33));
  for (let i = 0; i < n; i++) { RubikGestureLab.feed(k ? RubikGestureLab.synthetic(k, { ...o, x: (o.x ?? 0.5) + (o.dx || 0) * i }) : null, window.__glT = t0 + i * 33); if (i % 6 === 5) await new Promise(r => setTimeout(r, 0)); } }, [kind, ms, o]);
const neutral = page => hold(page, 'point', 400, { dir: 'up' });
const lab = (page, k) => page.evaluate(k => RubikGestureLab[k], k);
const settle = page => page.waitForFunction(() => !RubikGestureLab.busy, null, { timeout: 30000 });
const pose = page => page.evaluate(() => View3D.presentationPose());
const az = p => Math.atan2(p.position[0] - p.target[0], p.position[2] - p.target[2]);
const dist = p => Math.hypot(p.position[0] - p.target[0], p.position[1] - p.target[1], p.position[2] - p.target[2]);
const dAz = (a, b) => { let d = az(b) - az(a); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const commands = async (page, since = 0) => (await lab(page, 'log')).filter(e => e.type === 'command' && e.n > since);
const mark = async page => (await lab(page, 'log')).at(-1)?.n || 0;
const tracks = page => page.evaluate(() => window.__glTracks.map(t => t.readyState));
async function visibleText(page) { return page.evaluate(() => { const d = document.getElementById('gestureLab'); const svg = [...d.querySelectorAll('svg text')].map(t => t.textContent).join(' '); return d.innerText + ' ' + svg; }); }
async function noCJK(page, where) { const t = await visibleText(page); const m = t.match(CJK); assert.equal(m, null, `${where}: texto chino visible «${m && t.slice(Math.max(0, m.index - 20), m.index + 20)}»`); }

// Entregar → P11: devuelve el contexto que debe recuperarse al volver.
async function toP11(page, hit) {
  await hit(page.locator('#workArea-deliver')); await page.waitForSelector('#professionalWorkspace [data-entrega-code="P11"]', { state: 'attached' });
  const card = page.locator('#professionalWorkspace [data-entrega-code="P11"]'); await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await pause(page, 1500);
  assert.match(await card.innerText(), /Presentación con gestos/); await shot(page, `gl2-0-entregar-p11-${page.viewportSize().width}.png`);
  const go = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]'); await go.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => new Promise(r => { const s = document.getElementById('professionalWorkspace'), a = s.scrollTop; setTimeout(() => r(Math.abs(s.scrollTop - a) < 1), 250); }), null, { timeout: 10000 }); // desplazamiento suave terminado
  let before = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: View3D.suspended, rs: window.__rs }));
  await hit(go); await page.waitForSelector('#gestureLab[open]');
  await page.waitForFunction(() => RubikGestureLab.prepared, null, { timeout: 60000 });
  assert.equal(await lab(page, 'origin'), 'P11');
  // Revisión confirmada por la persistencia de RUBIK (origen de prueba con autoridad de guardado) antes de mostrar el plano.
  assert.equal(await page.evaluate(() => window.__rs), before.rs + 1, 'la presentación pide la confirmación a requireSaved');
  const rv = await lab(page, 'revision'); assert.equal((await lab(page, 'revState')).state, 'ok'); assert.ok(Number.isInteger(rv.revision) && rv.revision > 0, 'número de revisión confirmado: ' + rv.revision);
  assert.match(await page.locator('#glRev').innerText(), new RegExp('Revisión guardada n\\.º ' + rv.revision + ' '));
  // Posición de Entregar en el momento de abrir (el toque puede ajustarla para que el botón quede visible; no cambia después).
  before.y = await page.evaluate(() => document.getElementById('professionalWorkspace').scrollTop);
  return before;
}
// La instrucción (y la confirmación) no quedan debajo del panel «Controles» abierto.
async function instrVisible(page, where) { const r = await page.evaluate(() => { const a = document.getElementById('glInstr').getBoundingClientRect(), b = document.getElementById('glCtl').getBoundingClientRect();
  return { a: [a.left, a.top, a.right, a.bottom], b: [b.left, b.top, b.right, b.bottom], overlap: !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top), inView: a.top >= 0 && a.bottom <= innerHeight }; });
  assert.ok(!r.overlap && r.inView, `${where}: instrucción tapada por «Controles» ${JSON.stringify(r)}`); }
async function focusExperience(page) {
  const r = await page.evaluate(() => { const vis = s => { const n = document.querySelector(s); return n ? getComputedStyle(n).visibility : 'missing'; };
    return { header: vis('.app>header') === 'missing' ? vis('header') : vis('.app>header'), workspace: vis('#professionalWorkspace'), lib: vis('aside.lib'), modal: document.getElementById('gestureLab').matches(':modal'),
      back: document.getElementById('glBack').textContent, cam: document.getElementById('glCam').textContent, dots: document.querySelectorAll('#glDots li').length, assistant: !!document.querySelector('#gestureLab>#assistantAccess') && getComputedStyle(document.querySelector('#gestureLab>#assistantAccess')).display }; });
  assert.equal(r.header, 'hidden'); assert.equal(r.workspace, 'hidden'); assert.equal(r.lib, 'hidden'); assert.equal(r.modal, true, 'el editor queda inerte (diálogo modal)');
  assert.equal(r.back, '← Volver a Entregar'); assert.equal(r.cam, 'Activar cámara'); assert.equal(r.dots, 4); assert.ok(r.assistant === false || r.assistant === 'none', 'sin el acceso del Asistente encima');
  assert.equal(await page.locator('#glCtl').isVisible(), false, 'los controles alternativos solo a demanda');
}
// Cierre COMPLETO de la presentación: sin atributo open, registro «exit» posterior a la última apertura y restauración terminada.
const closed = page => page.waitForFunction(() => { const l = RubikGestureLab.log, o = l.findLast(e => e.type === 'open'); return !document.querySelector('#gestureLab[open]') && !!o && l.some(e => e.type === 'exit' && e.n > o.n) && !RubikGestureLab.restoring; }, null, { timeout: 30000 });
async function backToEntregar(page, before, { scroll = true } = {}) {
  await page.waitForFunction(() => { const l = RubikGestureLab.log, o = l.findLast(e => e.type === 'open'); return !document.querySelector('#gestureLab[open]') && l.some(e => e.type === 'exit' && e.n > o.n) && !RubikGestureLab.restoring; }, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, hidden: document.getElementById('professionalWorkspace').hidden, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: window.View3D?.suspended,
    focus: document.activeElement?.dataset?.route || document.activeElement?.id || document.activeElement?.tagName, focus3d: document.body.classList.contains('gl-focus') }));
  assert.equal(after.hidden, false, 'sigue en Entregar'); assert.equal(after.focus, 'gesture-presentation', 'foco en «Preparar la presentación» de P11');
  if (scroll) assert.ok(Math.abs(after.y - before.y) <= 4, `desplazamiento de Entregar ${before.y} → ${after.y}`);
  assert.equal(after.entry, before.entry); assert.equal(after.viewMode, before.viewMode, 'vista del editor restaurada'); assert.equal(after.suspended, before.suspended, 'suspensión del visor restaurada');
  assert.equal(after.focus3d, false);
}

// ── 1 · Recorrido con gestos simulados (las dos manos), en escritorio, móvil vertical y móvil horizontal ──
for (const vp of [{ width: 1440, height: 900, tag: 'escritorio', rec: true }, { width: 390, height: 844, tag: 'movil', touch: true, rec: true }, { width: 844, height: 390, tag: 'movil-horizontal', touch: true }]) {
  test('gestos · Entregar → P11 → enrollado → desplegado → axonometría → maqueta que gira → vuelta · ' + vp.tag, { timeout: 300000 }, async () => {
    const { ctx, page, errors } = await boot(vp); const hit = l => vp.touch ? l.tap() : l.click(), W = vp.width;
    const before = await toP11(page, hit); await focusExperience(page);
    const rev = await lab(page, 'revision');
    assert.equal(await lab(page, 'camera').then(c => c.state), 'off', 'la cámara no se activa sola'); assert.equal(await page.evaluate(() => window.__gum), 0);
    assert.equal(await lab(page, 'scene'), 'rolled'); assert.match(await page.locator('#glInstr').innerText(), /desplegar el plano/);
    await noCJK(page, 'escena 1'); await pause(page, 1500); await shot(page, `gl2-1-enrollado-${W}.png`);
    // Cámara voluntaria (pista sustituta): «Activar cámara» → activa.
    await hit(page.locator('#glCam')); await page.waitForFunction(() => RubikGestureLab.camera.state === 'on'); assert.deepEqual(await tracks(page), ['live']);
    assert.match(await page.locator('#glInstr').innerText(), /Abre la mano para desplegar el plano/); await pause(page, 1200);
    // 01 → 02 · mano abierta (derecha), sostenida 3 s: una sola orden.
    let t = await mark(page); await hold(page, 'open', 3000, { hand: 'right' });
    await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
    assert.equal((await commands(page, t)).length, 1, 'gesto sostenido = una orden'); assert.equal(await page.locator('#glRoll').getAttribute('data-state'), 'open');
    assert.match(await page.locator('#glAck').innerText(), /✓ Mano abierta → Planta desplegada/);
    await noCJK(page, 'escena 2'); await pause(page, 2200); await shot(page, `gl2-2-desplegado-${W}.png`);
    // En una escena intermedia la mano abierta no avanza; un barrido rápido señalando tampoco.
    await neutral(page); await hold(page, 'open', 600); assert.equal(await lab(page, 'scene'), 'plan'); assert.equal((await commands(page)).at(-1).reason, 'open-only-first-and-last');
    await neutral(page); t = await mark(page); await hold(page, 'point', 700, { dir: 'right', x: 0.15, dx: 0.06 });
    assert.equal(await lab(page, 'scene'), 'plan', 'el movimiento rápido no da órdenes'); assert.ok((await lab(page, 'log')).some(e => e.type === 'fast' && e.n > t));
    // 02 → 03 · índice a la derecha con la mano IZQUIERDA; durante la transición no se acepta ni se acumula nada.
    // La secuencia va en UNA tarea, sin ceder el hilo: la transición (≈2 s de reloj real) no puede terminar entre la orden y el
    // gesto contrario, sea cual sea la velocidad de la máquina (con SwiftShader cargado, ceder el hilo la dejaba acabar antes).
    await neutral(page); t = await mark(page);
    const during = await page.evaluate(() => { const seq = [['point', 600, { dir: 'right', hand: 'left' }], ['point', 400, { dir: 'up' }], ['point', 600, { dir: 'left' }]]; let busy = null;
      for (const [k, ms, o] of seq) { const t0 = Math.max(performance.now(), (window.__glT || 0) + 33), n = Math.max(1, Math.round(ms / 33));
        for (let i = 0; i < n; i++) RubikGestureLab.feed(RubikGestureLab.synthetic(k, o), window.__glT = t0 + i * 33); if (busy === null) busy = RubikGestureLab.busy; }
      return busy; });
    assert.equal(during, true, 'la orden derecha inicia la transición');
    const sent = await commands(page, t); assert.deepEqual(sent.map(c => c.reason || 'ok'), ['ok', 'transition'], 'derecha aceptada; la izquierda, rechazada en transición: ' + JSON.stringify(sent));
    await settle(page); assert.equal(await lab(page, 'scene'), 'axo', 'la orden recibida en transición no quedó guardada');
    assert.equal(await page.evaluate(() => FloorPlanApp.viewMode), '3d');
    const { iso, k } = await lab(page, 'framing'), p0 = await pose(page);
    if (vp.height > vp.width) assert.ok(k > 2, 'en vertical la cámara se aleja para ver la vivienda entera: k=' + k); else assert.equal(k, 1, 'encuadre de RUBIK sin cambios');
    assert.ok(Math.hypot(...p0.position.map((v, i) => v - iso.position[i])) < 1e-3, 'encuadre axonométrico de RUBIK (isoWhole, mismo eje)');
    assert.ok(Math.hypot(...p0.target.map((v, i) => v - iso.target[i])) < 1e-6, 'centro: el de la vivienda');
    await page.waitForTimeout(300); await noCJK(page, 'escena 3'); await pause(page, 2000); await shot(page, `gl2-3-axonometria-${W}.png`);
    // 03 → 04 · el índice sigue en LEFT (estable): volver a señalar a la izquierda exige rearme; la derecha avanza.
    await neutral(page); await hold(page, 'point', 600, { dir: 'right' }); await settle(page); assert.equal(await lab(page, 'scene'), 'maqueta');
    // El puño nunca avanza.
    await neutral(page); await hold(page, 'fist', 600); assert.equal(await lab(page, 'scene'), 'maqueta'); assert.equal((await commands(page)).at(-1).reason, 'nothing-to-stop');
    // Modo giro: mano abierta; índice a la derecha sostenido = una orden de giro; gira alrededor de la vivienda sin cambiar la escala.
    await neutral(page); await hold(page, 'open', 600); assert.equal(await lab(page, 'mode'), 'rotate'); assert.match(await page.locator('#glInstr').innerText(), /puño para detener/);
    await neutral(page); t = await mark(page); const a0 = await pose(page), sR = await lab(page, 'spinAngle');
    await hold(page, 'point', 1500, { dir: 'right' }); assert.equal(await lab(page, 'spin'), 1); assert.equal((await commands(page, t)).length, 1);
    // Se espera por el ÁNGULO aplicado, no por tiempo (la velocidad real depende de los fps de la máquina y de la grabación).
    await page.waitForFunction(s => RubikGestureLab.spinAngle - s > 1.0, sR, { timeout: 30000 }); const a1 = await pose(page); const right = dAz(a0, a1);
    assert.ok(Math.abs(right) > 0.9, 'la maqueta gira: ' + right); assert.ok(Math.abs(dist(a1) - dist(a0)) < 1e-6 * dist(a0), 'misma escala (distancia)');
    assert.ok(Math.abs(a1.position[1] - a0.position[1]) < 1e-6, 'misma altura'); assert.deepEqual(a1.target, a0.target, 'gira alrededor del centro de la vivienda');
    await shot(page, `gl2-4-maqueta-gira-${W}.png`); await pause(page, 1200);
    // Pérdida de mano: el giro se detiene al instante y, al volver señalando lo mismo, no se repite la orden.
    await hold(page, null, 33); assert.equal(await lab(page, 'spin'), 0); assert.equal(await lab(page, 'spinning'), false);
    const l0 = await pose(page); await page.waitForTimeout(500); assert.deepEqual((await pose(page)).position, l0.position, 'detenido al perder la mano');
    await hold(page, null, 300); assert.equal(await lab(page, 'camera').then(c => c.state), 'lost'); assert.match(await page.locator('#glCamText').innerText(), /Mano perdida/);
    t = await mark(page); await hold(page, 'point', 900, { dir: 'right' });
    assert.equal((await commands(page, t)).length, 0, 'la mano que vuelve no repite la última orden'); assert.equal(await lab(page, 'spin'), 0); assert.equal(await lab(page, 'mode'), 'rotate');
    // Hacia la izquierda (rearme por la zona neutra): gira en sentido contrario.
    // Más corto que el de la derecha: el giro NETO queda claramente del lado derecho (ver la comprobación tras el puño).
    await neutral(page); const b0 = await pose(page), sL = await lab(page, 'spinAngle'); await hold(page, 'point', 600, { dir: 'left', hand: 'left' }); assert.equal(await lab(page, 'spin'), -1);
    await page.waitForFunction(s => RubikGestureLab.spinAngle - s < -0.2, sL, { timeout: 30000 }); const left = dAz(b0, await pose(page)); assert.ok(Math.sign(left) === -Math.sign(right) && Math.abs(left) > 0.1, `sentido contrario: ${right} / ${left}`);
    // Puño: se detiene, fija la orientación y vuelve a la navegación.
    await hold(page, 'fist', 600); assert.equal(await lab(page, 'mode'), 'nav'); await page.waitForFunction(() => !RubikGestureLab.spinning, null, { timeout: 10000 });
    const s0 = await pose(page); await page.waitForTimeout(800); const s1 = await pose(page);
    assert.deepEqual(s1.position, s0.position, 'la orientación se conserva al detenerse');
    // Giro neto inequívoco: la pose final coincide con la suma de todos los giros aplicados (spinAngle) y queda lejos del
    // encuadre inicial, del lado del giro más largo. Un reinicio al encuadre inicial daría ~0 y no coincidiría.
    const net = dAz(p0, s1), applied = await lab(page, 'spinAngle');
    assert.ok(Math.abs(applied) > 0.3, 'giro neto aplicado: ' + applied); assert.ok(Math.abs(Math.abs(net) - Math.abs(applied)) < 0.03, `pose final = giros aplicados: ${net} / ${applied}`);
    assert.equal(Math.sign(net), Math.sign(right), `neto del lado del giro a la derecha: derecha ${right}, izquierda ${left}, neto ${net}`);
    assert.ok(Math.abs(dist(s1) - dist(p0)) < 1e-6 * dist(p0), 'misma escala al terminar');
    assert.match(await page.locator('#glAck').innerText(), /giro detenido · orientación fijada/); await noCJK(page, 'escena 4');
    await pause(page, 1800); await shot(page, `gl2-5-maqueta-detenida-${W}.png`);
    // Misma revisión de principio a fin; el proyecto no cambia.
    const rev1 = await lab(page, 'revision'); assert.equal(rev1.id, rev.id); assert.equal(rev1.now, rev.hash, 'el proyecto no se ha modificado');
    // Volver a Entregar: cámara apagada y pistas terminadas; vista, foco y desplazamiento recuperados.
    await hit(page.locator('#glBack')); await backToEntregar(page, before);
    assert.deepEqual(await tracks(page), ['ended']); assert.equal(await lab(page, 'camera').then(c => c.state), 'off');
    await pause(page, 1500); await shot(page, `gl2-6-vuelta-entregar-${W}.png`);
    assert.deepEqual(errors, []); await save(ctx, page, `gl2-recorrido-gestos-${vp.tag}.webm`);
  });
}

// ── 2 · Teclado (escritorio): todo el recorrido sin cámara ni ratón ──
test('teclado · P11 → cuatro escenas → giro → Escape devuelve el foco a P11', { timeout: 240000 }, async () => {
  const { ctx, page, errors } = await boot({ width: 1280, height: 800 });
  await page.click('#workArea-deliver'); await page.waitForSelector('#professionalWorkspace [data-entrega-code="P11"]', { state: 'attached' });
  const route = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]'); await route.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: View3D.suspended }));
  await route.focus(); await page.keyboard.press('Enter'); await page.waitForSelector('#gestureLab[open]'); await page.waitForFunction(() => RubikGestureLab.prepared, null, { timeout: 60000 });
  assert.match(await page.locator('#glInstr').innerText(), /Pulsa → o abre «Controles»/);
  for (const sc of ['plan', 'axo', 'maqueta']) { await page.keyboard.press('ArrowRight'); await page.waitForFunction(s => RubikGestureLab.scene === s, sc); await settle(page); }
  await page.keyboard.press('ArrowRight'); assert.equal((await commands(page)).at(-1).reason, 'last-scene');
  await page.keyboard.press('a'); assert.equal(await lab(page, 'mode'), 'rotate'); const p0 = await pose(page);
  await page.keyboard.press('ArrowLeft'); assert.equal(await lab(page, 'spin'), -1); await page.waitForFunction(() => RubikGestureLab.spinAngle < -0.3, null, { timeout: 30000 });
  await page.keyboard.press('p'); await page.waitForFunction(() => !RubikGestureLab.spinning, null, { timeout: 10000 }); const p1 = await pose(page);
  assert.ok(Math.abs(dAz(p0, p1)) > 0.1); assert.equal(await lab(page, 'mode'), 'nav'); assert.ok(Math.abs(dist(p1) - dist(p0)) < 1e-6 * dist(p0));
  await page.keyboard.press('ArrowLeft'); await page.waitForFunction(() => RubikGestureLab.scene === 'axo'); await settle(page);
  await page.keyboard.press('ArrowLeft'); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
  assert.equal(await page.locator('#gestureLab').getAttribute('data-view'), 'plan');
  await page.keyboard.press('ArrowLeft'); await page.waitForFunction(() => RubikGestureLab.scene === 'rolled'); await settle(page); assert.equal(await page.locator('#glRoll').getAttribute('data-state'), 'rolled');
  await page.keyboard.press('Escape'); await backToEntregar(page, before);
  assert.equal(await page.evaluate(() => window.__gum), 0, 'sin cámara en todo el recorrido');
  assert.ok((await commands(page)).every(c => c.source === 'keyboard'));
  assert.deepEqual(errors, []); await ctx.close();
});

// ── 3 · Toque (móvil vertical y horizontal): panel «Controles» ──
for (const vp of [{ width: 390, height: 844, tag: 'vertical', touch: true }, { width: 844, height: 390, tag: 'horizontal', touch: true }]) {
  test('toque · «Controles» recorre las cuatro escenas, gira y detiene · móvil ' + vp.tag, { timeout: 240000 }, async () => {
    const { ctx, page, errors } = await boot(vp); const hit = l => l.tap();
    const before = await toP11(page, hit);
    await hit(page.locator('#glCtlToggle')); assert.equal(await page.locator('#glCtl').isVisible(), true); await instrVisible(page, 'toque ' + vp.tag);
    for (const id of ['#glNext', '#glPrev', '#glNext', '#glOpen', '#glNext', '#glOpen', '#glFist']) { const b = page.locator(id); assert.equal(await b.isVisible(), true, id + ' visible'); const box = await b.boundingBox(); assert.ok(box.y + box.height <= vp.height && box.x + box.width <= vp.width, id + ' dentro de la pantalla'); }
    await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
    await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.scene === 'axo'); await settle(page);
    await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.scene === 'maqueta'); await settle(page);
    await shot(page, `gl2-toque-maqueta-${vp.tag}.png`);
    await hit(page.locator('#glOpen')); assert.equal(await lab(page, 'mode'), 'rotate'); assert.equal(await page.locator('#glNext').innerText(), 'Girar a la derecha ⟳');
    const p0 = await pose(page); await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.spinAngle > 0.3, null, { timeout: 30000 }); await hit(page.locator('#glFist'));
    await page.waitForFunction(() => !RubikGestureLab.spinning, null, { timeout: 10000 }); const p1 = await pose(page);
    assert.ok(Math.abs(dAz(p0, p1)) > 0.1); assert.ok(Math.abs(dist(p1) - dist(p0)) < 1e-6 * dist(p0)); assert.equal(await lab(page, 'mode'), 'nav');
    await noCJK(page, 'toque ' + vp.tag); await shot(page, `gl2-toque-girada-${vp.tag}.png`);
    await hit(page.locator('#glBack')); await backToEntregar(page, before);
    assert.equal(await page.evaluate(() => window.__gum), 0); assert.ok((await commands(page)).every(c => c.source === 'button'));
    assert.deepEqual(errors, []); await ctx.close();
  });
}

// ── 4 · Cámara (P0, regresión): activación voluntaria y apagado en todas las salidas ──
test('cámara · «Apagar», Escape, Atrás del navegador, abandono de página y pestaña oculta durante el permiso', { timeout: 240000 }, async () => {
  const { ctx, page, errors } = await boot({ width: 1280, height: 800 }, { delay: 700 });
  const hit = l => l.click(); const before = await toP11(page, hit);
  const on = async () => { await page.click('#glCam'); await page.waitForFunction(() => RubikGestureLab.camera.state === 'on'); };
  const allEnded = async () => (await tracks(page)).every(s => s === 'ended');
  // «Apagar» sin salir.
  await on(); await page.click('#glCam'); assert.ok(await allEnded()); assert.equal(await lab(page, 'camera').then(c => c.state), 'off'); assert.equal(await page.locator('#gestureLab').evaluate(d => d.open), true);
  // Escape con la cámara activa.
  await on(); await page.keyboard.press('Escape'); await backToEntregar(page, before); assert.ok(await allEnded());
  // «Atrás» del navegador: cierra la presentación, apaga la cámara y deja a la persona en Entregar.
  await page.click('#professionalWorkspace [data-route="gesture-presentation"]'); await page.waitForSelector('#gestureLab[open]'); await on();
  await page.evaluate(() => history.back()); await backToEntregar(page, before, { scroll: false }); assert.ok(await allEnded());
  assert.ok((await lab(page, 'log')).some(e => e.type === 'camera-stop' && (e.why === 'exit' || e.why === 'pagehide')));
  // Abandono de la página (pagehide).
  await page.click('#professionalWorkspace [data-route="gesture-presentation"]'); await page.waitForSelector('#gestureLab[open]'); await on();
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))); assert.ok(await allEnded());
  await page.waitForFunction(() => !document.querySelector('#gestureLab[open]'));
  // Pestaña oculta MIENTRAS se pide permiso: la promesa tardía no la activa. (Se reabre sin esperar a que termine la salida
  // anterior: la apertura espera a la restauración y el «Atrás» de esa salida no cierra la nueva.)
  await page.click('#professionalWorkspace [data-route="gesture-presentation"]'); await page.waitForSelector('#gestureLab[open]'); await page.waitForTimeout(1600);
  assert.equal(await page.locator('#gestureLab').evaluate(d => d.open), true, 'la reapertura sigue abierta');
  await page.click('#glCam'); assert.equal(await lab(page, 'camera').then(c => c.state), 'starting');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(1200); assert.ok(await allEnded()); assert.equal(await lab(page, 'camera').then(c => c.state), 'off');
  await page.evaluate(() => { delete document.hidden; });
  // Salir MIENTRAS se pide permiso.
  await page.click('#glCam'); await page.click('#glBack'); await page.waitForTimeout(1200); assert.ok(await allEnded()); assert.equal(await lab(page, 'camera').then(c => c.state), 'off');
  assert.ok((await lab(page, 'log')).filter(e => e.type === 'camera-abort').length >= 2, 'las promesas tardías se descartan');
  assert.deepEqual(errors, []); await ctx.close();
});

test('cámara · modelo de manos: los gestos llegan por la cámara; «Apagar» cierra el modelo; un resultado tardío no da órdenes', { timeout: 240000 }, async () => {
  const { ctx, page, errors } = await boot({ width: 1280, height: 800 }, { model: 'fake' });
  await page.evaluate(() => RubikGestureLab.open({ origin: 'P11' })); await page.waitForFunction(() => RubikGestureLab.prepared, null, { timeout: 60000 });
  await page.click('#glCam'); await page.waitForFunction(() => RubikGestureLab.camera.state === 'on' && RubikGestureLab.camera.model === 'loaded');
  await page.evaluate(() => { window.__fakeLm = RubikGestureLab.synthetic('open', { hand: 'left' }); });
  await page.waitForFunction(() => RubikGestureLab.scene === 'plan', null, { timeout: 20000 }); await settle(page);
  assert.equal((await commands(page)).filter(c => c.source === 'gesture').length, 1, 'mano abierta sostenida por la cámara = una orden');
  await page.evaluate(() => { window.__fakeLm = null; }); await page.waitForFunction(() => RubikGestureLab.camera.state === 'lost', null, { timeout: 10000 });
  await page.evaluate(() => { window.__fakeLm = RubikGestureLab.synthetic('open', { hand: 'left' }); }); await page.waitForTimeout(1500);
  assert.equal(await lab(page, 'scene'), 'plan'); assert.equal((await commands(page)).filter(c => c.source === 'gesture').length, 1, 'al volver la mano no se repite');
  await page.click('#glCam'); const cam = await lab(page, 'camera');
  assert.equal(cam.handsCreated, 1); assert.equal(cam.handsClosed, 1); assert.equal(await page.evaluate(() => window.__fakeClosed), 1, 'hands.close()'); assert.equal(cam.running, false);
  assert.ok((await tracks(page)).every(s => s === 'ended'));
  const n = (await commands(page)).length;
  await page.evaluate(() => window.__fakeFirstCb({ multiHandLandmarks: [RubikGestureLab.synthetic('point', { dir: 'right' })], multiHandedness: [{ score: .99 }] }));
  for (let i = 0; i < 10; i++) await page.evaluate(i => window.__fakeFirstCb({ multiHandLandmarks: [RubikGestureLab.synthetic('point', { dir: 'right' })], multiHandedness: [{ score: .99 }] }), i);
  assert.equal((await commands(page)).length, n, 'resultado tardío ignorado'); assert.equal(await lab(page, 'scene'), 'plan');
  // Reactivar crea un modelo nuevo y el cierre al salir lo libera.
  await page.click('#glCam'); await page.waitForFunction(() => RubikGestureLab.camera.state === 'on' || RubikGestureLab.camera.state === 'lost');
  // Se espera al cierre COMPLETO (evento close → registro «exit» posterior a la última apertura y restauración terminada): el
  // atributo open desaparece antes de que se ejecute el cierre, y leer la cámara en ese hueco daba handsClosed 1 de 2 (G7 de Codex).
  await page.click('#glBack'); await closed(page);
  const c2 = await lab(page, 'camera'); assert.equal(c2.handsCreated, 2); assert.equal(c2.handsClosed, 2, 'el segundo modelo se cierra al salir'); assert.equal(await page.evaluate(() => window.__fakeClosed), 2, 'hands.close() del segundo modelo');
  assert.equal(c2.running, false, 'bucle de detección detenido'); assert.equal(c2.model, 'none'); assert.deepEqual(c2.tracks, [], 'sin flujo retenido');
  assert.ok((await tracks(page)).every(s => s === 'ended'), 'todas las pistas terminadas: ' + (await tracks(page)).join(','));
  assert.deepEqual(errors, []); await ctx.close();
});

test('cámara · salir mientras carga el modelo: nada se reactiva; permiso denegado: el recorrido sigue sin cámara', { timeout: 240000 }, async () => {
  {
    const { ctx, page, errors, releaseModel } = await boot({ width: 1280, height: 800 }, { model: 'fake', modelGate: true });
    await page.evaluate(() => RubikGestureLab.open({ origin: 'P11' }));
    // Retener la respuesta hasta salir, incluso si el navegador tarda en procesar el clic.
    try {
      await Promise.all([page.waitForRequest(HANDS_URL), page.click('#glCam')]);
      assert.equal(await lab(page, 'camera').then(c => c.state), 'starting');
      assert.deepEqual(await tracks(page), ['live']);
      await page.click('#glBack'); await closed(page);
    } finally { releaseModel(); }
    await page.waitForFunction(() => window.Hands && RubikGestureLab.log.some(e => e.type === 'camera-abort' && e.at === 'model'));
    const cam = await lab(page, 'camera'); assert.equal(cam.state, 'off'); assert.equal(cam.handsCreated, 0, 'el modelo cargado tarde no se instancia'); assert.equal(cam.running, false);
    assert.deepEqual(await tracks(page), ['ended']); assert.ok((await lab(page, 'log')).some(e => e.type === 'camera-abort' && e.at === 'model'));
    assert.deepEqual(errors, []); await ctx.close();
  }
  {
    const { ctx, page, errors } = await boot({ width: 1280, height: 800 }, { camera: 'denied' });
    await page.evaluate(() => RubikGestureLab.open({ origin: 'P11' })); await page.click('#glCam');
    await page.waitForFunction(() => RubikGestureLab.camera.state === 'denied'); assert.match(await page.locator('#glCamText').innerText(), /Permiso denegado · sigue sin cámara/);
    await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.scene === 'plan');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

// ── 5 · Idioma visible: nada en chino en la presentación (ES y EN) ──
test('sin texto chino visible en la presentación, en ES y en EN', { timeout: 180000 }, async () => {
  const { ctx, page, errors } = await boot({ width: 1280, height: 800 });
  for (const l of ['es', 'en']) {
    await page.evaluate(l => setLang(l), l); await page.waitForTimeout(300);
    await page.evaluate(() => RubikGestureLab.open({ origin: 'P11' })); await page.waitForFunction(() => RubikGestureLab.prepared, null, { timeout: 60000 });
    await noCJK(page, l + ' · enrollado'); await page.keyboard.press('ArrowRight'); await settle(page); await noCJK(page, l + ' · planta');
    await page.keyboard.press('ArrowRight'); await settle(page); await page.keyboard.press('ArrowRight'); await settle(page); await page.keyboard.press('a'); await noCJK(page, l + ' · maqueta');
    await page.keyboard.press('Escape'); await closed(page);
  }
  await page.evaluate(() => setLang('es')); assert.deepEqual(errors, []); await ctx.close();
});

// ── 6 · Relevo Codex (aacb15e3): cámara ante el fallo del detector y sesión antigua ──
test('cámara · si falla el detector se apaga (pista, modelo y bucle) y siguen teclado y toque; un fallo tardío no apaga la reactivada', { timeout: 240000 }, async () => {
  const { ctx, page, errors } = await boot({ width: 1280, height: 800 }, { model: 'fake' }); const hit = l => l.click();
  const before = await toP11(page, hit);
  // a) Cada envío al detector falla: la cámara pasa a «error» y se libera todo.
  await page.click('#glCam'); await page.waitForFunction(() => RubikGestureLab.camera.state === 'on' && RubikGestureLab.camera.model === 'loaded');
  await page.evaluate(() => { window.__sendMode = 'fail'; }); await page.waitForFunction(() => RubikGestureLab.camera.state === 'error', null, { timeout: 10000 });
  let cam = await lab(page, 'camera'); assert.equal(cam.running, false); assert.equal(cam.model, 'none'); assert.equal(cam.handsClosed, 1); assert.deepEqual(cam.tracks, []);
  assert.deepEqual(await tracks(page), ['ended']); assert.equal(await page.evaluate(() => window.__sendErr), 1, 'un solo envío fallido: no sigue enviando');
  assert.match(await page.locator('#glCamText').innerText(), /reconocimiento de manos ha fallado · cámara apagada/); assert.equal(await page.locator('#glCam').innerText(), 'Activar cámara');
  assert.match(await page.locator('#glInstr').innerText(), /Pulsa →/, 'instrucción sin cámara');
  await shot(page, 'gl2-camara-detector-error.png');
  await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
  await page.click('#glCtlToggle'); await page.click('#glPrev'); await page.waitForFunction(() => RubikGestureLab.scene === 'rolled'); await settle(page); await page.click('#glCtlToggle');
  // b) Activación 2 con el envío colgado; se apaga y se reactiva (3); el fallo TARDÍO de la 2 no toca la 3.
  await page.evaluate(() => { window.__sendMode = 'hang'; window.__pending = []; });
  await page.click('#glCam'); await page.waitForFunction(() => RubikGestureLab.camera.state === 'on' && (window.__pending || []).length === 1);
  await page.click('#glCam'); assert.equal(await lab(page, 'camera').then(c => c.state), 'off');
  await page.evaluate(() => { window.__sendMode = null; window.__fakeLm = null; }); await page.click('#glCam');
  await page.waitForFunction(() => ['on', 'lost'].includes(RubikGestureLab.camera.state) && RubikGestureLab.camera.model === 'loaded');
  cam = await lab(page, 'camera'); assert.equal(cam.handsCreated, 3); assert.equal(cam.handsClosed, 2);
  await page.evaluate(() => window.__pending.forEach(r => r(new Error('late failure')))); await page.waitForTimeout(800);
  cam = await lab(page, 'camera'); assert.ok(['on', 'lost'].includes(cam.state), 'la cámara reactivada sigue: ' + cam.state); assert.equal(cam.running, true); assert.deepEqual(cam.tracks, ['live']); assert.equal(cam.handsClosed, 2);
  assert.ok((await lab(page, 'log')).some(e => e.type === 'detector-error' && e.stale === true), 'el fallo tardío se registra como de otra activación');
  // c) La pista termina (cámara desconectada): se apaga igual.
  await page.evaluate(() => window.__glTracks.at(-1).dispatchEvent(new Event('ended'))); await page.waitForFunction(() => RubikGestureLab.camera.state === 'error');
  cam = await lab(page, 'camera'); assert.equal(cam.running, false); assert.equal(cam.handsClosed, 3); assert.ok((await tracks(page)).every(s => s === 'ended'));
  assert.match(await page.locator('#glCamText').innerText(), /se ha desconectado/);
  // d) El detector falla MIENTRAS la maqueta gira: el giro se detiene al instante y la orientación se conserva.
  for (const sc of ['plan', 'axo', 'maqueta']) { await page.keyboard.press('ArrowRight'); await page.waitForFunction(x => RubikGestureLab.scene === x, sc); await settle(page); }
  await page.evaluate(() => { window.__sendMode = null; window.__fakeLm = null; }); await page.click('#glCam'); await page.waitForFunction(() => ['on', 'lost'].includes(RubikGestureLab.camera.state) && RubikGestureLab.camera.model === 'loaded');
  await page.locator('#gestureLab').focus(); await page.keyboard.press('a'); await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.spinAngle > 0.3, null, { timeout: 30000 });
  await page.evaluate(() => { window.__sendMode = 'fail'; }); await page.waitForFunction(() => RubikGestureLab.camera.state === 'error', null, { timeout: 10000 });
  assert.equal(await lab(page, 'spinning'), false, 'el giro se detiene con el fallo'); assert.equal(await lab(page, 'spin'), 0);
  const f0 = await pose(page); await page.waitForTimeout(600); assert.deepEqual((await pose(page)).position, f0.position, 'orientación conservada');
  assert.equal((await lab(page, 'camera')).running, false); assert.ok((await tracks(page)).every(s => s === 'ended'));
  await page.click('#glBack'); await backToEntregar(page, before);
  assert.deepEqual(errors, []); await ctx.close();
});

// ── 7 · Relevo Codex: apertura antes de que cargue el 3D y equipo sin 3D, desde P11 ──
test('3D · abrir P11 antes de que exista el visor: espera, llega al 3D y vuelve; equipo sin 3D: la planta sigue y se vuelve a Entregar', { timeout: 300000 }, async () => {
  {
    const { ctx, page, errors, release } = await boot({ width: 1280, height: 800 }, { threeGate: true });
    assert.equal(await page.evaluate(() => !!window.View3D), false, 'el visor aún no existe');
    await page.click('#workArea-deliver'); const go = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]'); await go.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => document.getElementById('professionalWorkspace').scrollTop);
    await go.click(); await page.waitForSelector('#gestureLab[open]');
    await page.waitForFunction(() => RubikGestureLab.revState.state === 'ok');
    const st = await page.evaluate(() => ({ viewer: !!window.View3D, d3: RubikGestureLab.d3 }));
    assert.equal(st.viewer, false, 'se abre antes de que exista el visor'); assert.deepEqual(st.d3, { state: 'waiting', why: 'viewer' });
    await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
    // Hacia el 3D con el visor aún cargando: se espera y se dice; no hay error ni se queda en 2D.
    await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => /Preparando la vista 3D/.test(document.getElementById('glInstr').textContent));
    await page.waitForTimeout(1500); assert.equal(await lab(page, 'busy'), true); assert.equal((await lab(page, 'd3')).state, 'waiting'); await noCJK(page, 'preparando 3D'); await shot(page, 'gl2-3d-preparando.png');
    release(); await page.waitForFunction(() => RubikGestureLab.scene === 'axo' && !RubikGestureLab.busy, null, { timeout: 90000 });
    assert.equal(await page.evaluate(() => FloorPlanApp.viewMode), '3d'); assert.equal((await lab(page, 'd3')).state, 'ready'); assert.equal(await page.locator('#gestureLab').getAttribute('data-view'), '3d');
    const log = await lab(page, 'log'); assert.ok(!log.some(e => e.type === '3d-error'), 'sin «cámara de presentación todavía no lista»');
    await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.scene === 'maqueta'); await settle(page);
    await page.click('#glBack'); await backToEntregar(page, { y, entry: await page.evaluate(() => FloorPlanApp.entryId), viewMode: '2d', suspended: true });
    assert.deepEqual(errors, []); await ctx.close();
  }
  {
    // Salir MIENTRAS el visor aún carga: la preparación se abandona; cuando el 3D llega, el editor sigue en 2D.
    const { ctx, page, errors, release } = await boot({ width: 1280, height: 800 }, { threeGate: true });
    await page.click('#workArea-deliver'); const go = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]'); await go.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    const before = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: window.View3D?.suspended }));
    await go.click(); await page.waitForFunction(() => RubikGestureLab.d3.state === 'waiting' && RubikGestureLab.d3.why === 'viewer');
    await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page); await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => /Preparando la vista 3D/.test(document.getElementById('glInstr').textContent));
    await page.click('#glBack'); await backToEntregar(page, before);
    release(); await page.waitForFunction(() => !!window.View3D, null, { timeout: 60000 }); await page.waitForTimeout(2500);
    assert.equal(await page.evaluate(() => FloorPlanApp.viewMode), '2d', 'la preparación abandonada no pasa el editor a 3D');
    const log = await lab(page, 'log'), exit = log.findLast(e => e.type === 'exit'); assert.ok(!log.some(e => e.n > exit.n && (e.type === 'prepared' || e.type === '3d')), 'nada de la sesión cerrada tras la salida');
    assert.deepEqual(errors, []); await ctx.close();
  }
  {
    const { ctx, page, errors } = await boot({ width: 390, height: 844, touch: true }, { noWebGL: true }); const hit = l => l.tap();
    await hit(page.locator('#workArea-deliver')); const go = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]'); await go.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600); const before = await page.evaluate(() => ({ entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: window.View3D?.suspended }));
    await hit(go); await page.waitForSelector('#gestureLab[open]'); before.y = await page.evaluate(() => document.getElementById('professionalWorkspace').scrollTop);
    await page.waitForFunction(() => RubikGestureLab.d3.state === 'failed'); assert.equal((await lab(page, 'd3')).why, 'webgl');
    await hit(page.locator('#glCtlToggle')); await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
    assert.equal(await page.locator('#glNext').isDisabled(), true, '«Siguiente» desactivado en la planta sin 3D');
    assert.match(await page.locator('#glInstr').innerText(), /La vista 3D no está disponible en este equipo/); await instrVisible(page, 'sin 3D');
    await page.keyboard.press('ArrowRight'); assert.equal((await commands(page)).at(-1).reason, 'no-3d'); assert.equal(await lab(page, 'scene'), 'plan'); assert.equal(await page.locator('#gestureLab').getAttribute('data-view'), 'plan');
    await noCJK(page, 'sin 3D'); await shot(page, 'gl2-sin-3d-planta-390.png');
    await hit(page.locator('#glPrev')); await page.waitForFunction(() => RubikGestureLab.scene === 'rolled'); await settle(page);
    await hit(page.locator('#glBack')); await backToEntregar(page, before);
    assert.equal(await page.evaluate(() => FloorPlanApp.viewMode), '2d');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

// ── 8 · Relevo Codex: revisión no confirmada por la persistencia (conflicto) y reapertura rápida ──
test('revisión · si requireSaved no confirma, la presentación no empieza, lo explica, permite reintentar y volver a Entregar', { timeout: 240000 }, async () => {
  const { ctx, page, errors } = await boot({ width: 1280, height: 800 });
  await page.click('#workArea-deliver'); const go = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]'); await go.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  const card = await page.locator('#professionalWorkspace [data-entrega-code="P11"]').evaluate(c => c.textContent);
  assert.ok(!/Antes y después/.test(card), 'la ficha P11 ya no promete «Antes y después»'); assert.match(card, /revisión guardada/); assert.match(card, /maqueta que gira/);
  const before = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: View3D.suspended }));
  await page.evaluate(() => { const p = FloorPlanApp.persistence; window.__realRS = p.requireSaved; p.requireSaved = async () => { window.__conflicts = (window.__conflicts || 0) + 1; throw new Error('Hay una revisión más reciente en otra pestaña. Recarga RUBIK antes de continuar.'); }; });
  await go.click(); await page.waitForSelector('#gestureLab[open]'); await page.waitForFunction(() => RubikGestureLab.revState.state === 'blocked');
  assert.equal(await page.evaluate(() => window.__conflicts), 1);
  assert.equal(await page.locator('#glBlock').isVisible(), true); assert.match(await page.locator('#glBlockMsg').innerText(), /revisión más reciente en otra pestaña/);
  assert.equal(await page.locator('#glRoll').isVisible(), false, 'no se muestra el plano'); assert.equal(await page.locator('#glRev').innerText(), '', 'no se rotula ninguna revisión');
  assert.equal(await page.locator('#glCam').isDisabled(), true, 'sin cámara mientras no hay revisión'); assert.equal(await page.locator('#glCtlToggle').isDisabled(), true);
  await page.keyboard.press('ArrowRight'); assert.equal((await commands(page)).length, 0, 'no se aceptan órdenes'); assert.equal(await lab(page, 'scene'), 'rolled');
  assert.equal(await page.evaluate(() => FloorPlanApp.viewMode), '2d', 'no se prepara el 3D'); await noCJK(page, 'revisión bloqueada');
  await shot(page, 'gl2-revision-no-confirmada.png');
  // Reintentar con la autoridad real: confirma la revisión y el recorrido empieza.
  await page.evaluate(() => { FloorPlanApp.persistence.requireSaved = window.__realRS; }); await page.click('#glRetry');
  await page.waitForFunction(() => RubikGestureLab.revState.state === 'ok' && RubikGestureLab.prepared, null, { timeout: 60000 });
  assert.equal(await page.locator('#glRoll').isVisible(), true); assert.match(await page.locator('#glRev').innerText(), /Revisión guardada n\.º \d+/);
  await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
  await page.click('#glBack'); await backToEntregar(page, before);
  // Bloqueada → «Volver a Entregar» del propio aviso.
  await page.evaluate(() => { FloorPlanApp.persistence.requireSaved = async () => { throw new Error('Los cambios aún no están confirmados. Vuelve a intentarlo.'); }; });
  await page.click('#professionalWorkspace [data-route="gesture-presentation"]'); await page.waitForFunction(() => RubikGestureLab.revState.state === 'blocked');
  assert.equal(await page.locator('#glBlockBack').innerText(), '← Volver a Entregar'); await page.click('#glBlockBack'); await backToEntregar(page, before);
  await page.evaluate(() => { FloorPlanApp.persistence.requireSaved = window.__realRS; });
  assert.deepEqual(errors, []); await ctx.close();
});

for (const vp of [{ width: 1280, height: 800, tag: 'escritorio' }, { width: 390, height: 844, tag: 'movil', touch: true }]) {
  test('reapertura rápida · reabrir mientras termina la salida: se recuperan foco y desplazamiento de Entregar · ' + vp.tag, { timeout: 240000 }, async () => {
    const { ctx, page, errors } = await boot(vp); const hit = l => vp.touch ? l.tap() : l.click();
    const before = await toP11(page, hit);
    // «Volver» y, en cuanto empieza la restauración (tras el evento close), «Preparar la presentación» con el foco en ella,
    // como un segundo toque inmediato. Se hace en la página para que no dependa de la velocidad de la máquina.
    const r = await page.evaluate(() => new Promise(res => { const d = document.getElementById('gestureLab');
      d.addEventListener('close', () => setTimeout(() => { const restoring = RubikGestureLab.restoring, b = document.querySelector('#professionalWorkspace [data-route="gesture-presentation"]');
        b.focus({ preventScroll: true }); b.click(); res({ restoring }); }, 0), { once: true }); document.getElementById('glBack').click(); }));
    assert.equal(r.restoring, true, 'la salida aún se estaba restaurando al reabrir');
    assert.ok((await lab(page, 'log')).some(e => e.type === 'open-deferred'), 'la apertura espera a que termine la salida');
    await page.waitForSelector('#gestureLab[open]'); await page.waitForFunction(() => RubikGestureLab.prepared && !RubikGestureLab.restoring, null, { timeout: 60000 });
    await page.waitForTimeout(1500); assert.equal(await page.locator('#gestureLab').evaluate(d => d.open), true, 'la salida anterior no cierra la reapertura');
    // La reapertura conserva la altura ORIGINAL de P11 (no la intermedia de la restauración) y la vuelta la recupera.
    const y2 = await page.evaluate(() => document.getElementById('professionalWorkspace').scrollTop);
    assert.ok(Math.abs(y2 - before.y) <= 4, `altura de P11 al reabrir ${before.y} → ${y2}`);
    await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
    await hit(page.locator('#glBack')); await backToEntregar(page, before);
    assert.deepEqual(errors, []); await ctx.close();
  });
}

// ── 8b · Relevo Codex (a6cf2312, G7): la posición recuperada pertenece a SU ruta, área y proyecto ──
// Entregar «Ver ficha» a 620 px → cierre → cambio rápido a Presupuestar → «Consultar superficies del proyecto» a 0 px → cierre.
// Antes (6e425b66) Presupuestar heredaba los 620 px de Entregar. También: volver a Entregar en el mismo intervalo y abrir la
// ficha desde arriba no reutiliza la posición de la visita anterior; y la reapertura rápida de la MISMA ficha sí la conserva.
for (const vp of [{ width: 1440, height: 900, tag: 'escritorio' }, { width: 390, height: 844, tag: 'movil', touch: true }]) {
  test('Entregar → Presupuestar · cambio rápido de área con una segunda ficha: cada área conserva su posición y su foco · ' + vp.tag, { timeout: 240000 }, async () => {
    const { ctx, page, errors } = await boot(vp);
    const r = await page.evaluate(async () => {
      const area = document.getElementById('professionalWorkspace'), dialog = document.getElementById('surfaceSheetDialog');
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const waitFor = async c => { const end = performance.now() + 8000; while (!c()) { if (performance.now() > end) throw Error('waitFor agotado'); await sleep(12); } };
      const nav = name => document.getElementById('workArea-' + name).click();
      const enter = async (route, y) => { const b = area.querySelector('[data-route="' + route + '"]'); if (!b) throw Error('Ruta ausente ' + route);
        area.scrollTo({ top: y, behavior: 'instant' }); b.focus({ preventScroll: true }); const at = area.scrollTop; b.click(); await waitFor(() => dialog.open); return at; };
      const leave = async (route, ms) => { document.getElementById('surfaceSheetClose').click(); await waitFor(() => !dialog.open && document.activeElement?.dataset.route === route); await sleep(ms); return { y: area.scrollTop, focus: document.activeElement?.dataset.route }; };
      const out = {};
      // 1 · Entregar a 620 px; Presupuestar a 0 px dentro de la ventana de 2,5 s de la vuelta anterior.
      nav('deliver'); await waitFor(() => area.querySelector('[data-route="surface-sheet"]'));
      out.d1 = { before: await enter('surface-sheet', 620) }; Object.assign(out.d1, await leave('surface-sheet', 110));
      const t0 = performance.now(); nav('budget'); await waitFor(() => area.querySelector('[data-route="budget-surfaces"]'));
      out.b = { before: await enter('budget-surfaces', 0) }; out.elapsed = Math.round(performance.now() - t0);
      Object.assign(out.b, await leave('budget-surfaces', 900)); out.b.max = area.scrollHeight - area.clientHeight;
      // 2 · Vuelta rápida a Entregar: la misma ficha abierta desde arriba vuelve arriba (otra visita al área).
      const t1 = performance.now(); nav('deliver'); await waitFor(() => area.querySelector('[data-route="surface-sheet"]'));
      out.d2 = { before: await enter('surface-sheet', 0) }; out.elapsed2 = Math.round(performance.now() - t1); Object.assign(out.d2, await leave('surface-sheet', 900));
      // 3 · Misma ruta, misma visita: la persona desplaza (rueda) hasta 620 px y abre; reabrir mientras se restaura conserva
      // esa posición (retorno rápido).
      area.dispatchEvent(new WheelEvent('wheel', { deltaY: 620, bubbles: true }));
      out.d3 = { before: await enter('surface-sheet', 620) }; document.getElementById('surfaceSheetClose').click();
      await waitFor(() => !dialog.open && document.activeElement?.dataset.route === 'surface-sheet'); await sleep(0);
      out.d3.mid = area.scrollTop; area.querySelector('[data-route="surface-sheet"]').click(); await waitFor(() => dialog.open); await sleep(300);
      Object.assign(out.d3, await leave('surface-sheet', 900));
      // La barra nativa desplaza sin emitir rueda, toque o teclas sobre el área.
      out.d4 = { before: await enter('surface-sheet', 420) };
      Object.assign(out.d4, await leave('surface-sheet', 110));
      return out;
    });
    assert.ok(r.d1.before > 300, 'Entregar admite 620 px: ' + JSON.stringify(r.d1));
    assert.equal(r.d1.y, r.d1.before, 'Entregar vuelve a su posición'); assert.equal(r.d1.focus, 'surface-sheet', 'foco en «Ver ficha»');
    assert.ok(r.elapsed < 2300, 'el cambio de área ocurre dentro de la ventana de 2,5 s: ' + r.elapsed + ' ms');
    assert.equal(r.b.before, 0); assert.equal(r.b.y, 0, `Presupuestar vuelve a SU posición (0), no a la de Entregar: ${JSON.stringify(r.b)}`);
    assert.equal(r.b.focus, 'budget-surfaces', 'foco en «Consultar superficies del proyecto»');
    assert.ok(r.elapsed2 < 2300); assert.equal(r.d2.y, 0, 'nueva visita a Entregar: no hereda la posición de la anterior ' + JSON.stringify(r.d2)); assert.equal(r.d2.focus, 'surface-sheet');
    assert.ok(Math.abs(r.d3.y - r.d3.before) <= 2, 'reapertura rápida de la misma ficha: conserva la posición ' + JSON.stringify(r.d3)); assert.equal(r.d3.focus, 'surface-sheet');
    assert.equal(r.d4.before, 420); assert.equal(r.d4.y, 420, 'un desplazamiento posterior gana al retorno anterior');
    assert.equal(r.d4.focus, 'surface-sheet');
    console.log('# ' + vp.tag + ' ' + JSON.stringify(r));
    assert.deepEqual(errors, []); await ctx.close();
  });
}

// ── 9 · Movimiento reducido y vuelta con el editor en 3D (vista y pose) ──
test('movimiento reducido · transiciones sin animación; vuelta con el editor en 3D: misma vista y pose', { timeout: 240000 }, async t => {
  const { ctx, page, errors, release } = await boot({ width: 1280, height: 800, reduced: true }, { threeGate: true });
  t.after(() => ctx.close());
  assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
  // El editor está en 3D, con una órbita propia, antes de ir a Entregar.
  assert.equal(await page.evaluate(() => !!window.View3D), false, 'el motor 3D sigue retenido');
  release();
  await page.waitForFunction(() => !!window.View3D, null, { timeout: 60000 });
  await page.evaluate(() => setView('3d'));
  await page.waitForFunction(() => FloorPlanApp.viewMode === '3d' && !View3D.lifecycleMetrics.animating && !View3D.lifecycleMetrics.flying, null, { timeout: 60000 });
  await page.evaluate(() => View3D.orbitBy(0.3)); await page.waitForTimeout(500);
  const pose3d = await pose(page);
  await page.click('#workArea-deliver'); const go = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]'); await go.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  const before = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: View3D.suspended }));
  assert.equal(before.viewMode, '3d');
  await go.click(); await page.waitForFunction(() => RubikGestureLab.prepared, null, { timeout: 60000 });
  // Sin animación: duraciones CSS a 0 y cada transición marcada como reducida (sin esperas de 1,45 s, 0,7 s ni 1,2 s). No se
  // mide el reloj: con el 3D por software (SwiftShader) cada fotograma tarda ~0,5–1 s y el tiempo no dice nada.
  const css = await page.evaluate(() => ['glRoll', 'glStage'].map(id => getComputedStyle(document.getElementById(id)).transitionDuration));
  assert.ok(css.every(d => d.split(',').every(x => parseFloat(x) === 0)), 'transiciones CSS a 0 s: ' + css);
  for (const sc of ['plan', 'axo', 'maqueta']) { await page.keyboard.press('ArrowRight'); await page.waitForFunction(x => RubikGestureLab.scene === x && !RubikGestureLab.busy, sc); }
  const tr = (await lab(page, 'log')).filter(e => e.type === 'transition'); assert.equal(tr.length, 3); assert.ok(tr.every(e => e.reduced === true));
  const { iso } = await lab(page, 'framing'); const p0 = await pose(page); assert.ok(Math.hypot(...p0.position.map((v, i) => v - iso.position[i])) < 1e-3, 'encuadre axonométrico al instante');
  await page.keyboard.press('a'); await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => RubikGestureLab.spinAngle > 0.2, null, { timeout: 30000 }); await page.keyboard.press('p');
  await page.waitForFunction(() => !RubikGestureLab.spinning, null, { timeout: 10000 }); const p1 = await pose(page); assert.ok(Math.abs(dAz(p0, p1)) > 0.15); assert.ok(Math.abs(dist(p1) - dist(p0)) < 1e-6 * dist(p0));
  await noCJK(page, 'movimiento reducido');
  await page.click('#glBack'); await backToEntregar(page, before);
  const back = await pose(page);
  assert.ok(Math.hypot(...back.position.map((v, i) => v - pose3d.position[i])) < 1e-4, 'misma pose 3D del editor al volver'); assert.deepEqual(back.target.map(v => +v.toFixed(5)), pose3d.target.map(v => +v.toFixed(5)));
  assert.deepEqual(errors, []);
});
