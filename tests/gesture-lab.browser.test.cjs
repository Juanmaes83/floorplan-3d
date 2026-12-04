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
const FAKE_HANDS = `window.Hands=class{constructor(){window.__fakeMade=(window.__fakeMade||0)+1;this.cb=null;}setOptions(){}onResults(cb){this.cb=cb;if(!window.__fakeFirstCb)window.__fakeFirstCb=cb;}
 async send(){const lm=window.__fakeLm;if(this.cb)this.cb({multiHandLandmarks:lm?[lm]:[],multiHandedness:lm?[{score:.95}]:[]});}close(){window.__fakeClosed=(window.__fakeClosed||0)+1;return Promise.resolve();}};`;

async function boot(vp, { camera = 'granted', delay = 0, model = null, modelDelay = 0 } = {}) {
  const ctx = await env.browser.newContext({ viewport: { width: vp.width, height: vp.height }, ...(vp.touch ? { isMobile: true, hasTouch: true } : {}), ...(REC && vp.rec ? { recordVideo: { dir: REC, size: { width: vp.width, height: vp.height } } } : {}) });
  await ctx.addInitScript(([cam, delay, model]) => {
    if (!model) window.__glNoModel = true; window.__gum = 0; window.__glTracks = [];
    const md = navigator.mediaDevices || (navigator.mediaDevices = {});
    md.getUserMedia = async () => { window.__gum++;
      if (cam === 'denied') { const e = new Error('Permission denied'); e.name = 'NotAllowedError'; throw e; }
      const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); let n = 0; setInterval(() => { g.fillStyle = n++ % 2 ? '#333' : '#444'; g.fillRect(0, 0, 64, 48); }, 60);
      const s = c.captureStream(15); window.__glTracks.push(...s.getTracks()); if (delay) await new Promise(r => setTimeout(r, delay)); return s; };
  }, [camera, delay, model]);
  if (model) await ctx.route(HANDS_URL, async r => { if (modelDelay) await new Promise(res => setTimeout(res, modelDelay)); await r.fulfill({ contentType: 'application/javascript', body: FAKE_HANDS }); });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(env.base + '?gesture-lab=1'); await page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true' && !!window.RubikGestureLab);
  if (await page.locator('#welcomeDialog').evaluate(d => d.open).catch(() => false)) await page.keyboard.press('Escape');
  return { ctx, page, errors };
}
const pause = (p, ms = 900) => REC ? p.waitForTimeout(ms) : null;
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
  let before = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: View3D.suspended }));
  await hit(go); await page.waitForSelector('#gestureLab[open]');
  await page.waitForFunction(() => RubikGestureLab.prepared, null, { timeout: 60000 });
  assert.equal(await lab(page, 'origin'), 'P11');
  // Posición de Entregar en el momento de abrir (el toque puede ajustarla para que el botón quede visible; no cambia después).
  before.y = await page.evaluate(() => document.getElementById('professionalWorkspace').scrollTop);
  return before;
}
async function focusExperience(page) {
  const r = await page.evaluate(() => { const vis = s => { const n = document.querySelector(s); return n ? getComputedStyle(n).visibility : 'missing'; };
    return { header: vis('.app>header') === 'missing' ? vis('header') : vis('.app>header'), workspace: vis('#professionalWorkspace'), lib: vis('aside.lib'), modal: document.getElementById('gestureLab').matches(':modal'),
      back: document.getElementById('glBack').textContent, cam: document.getElementById('glCam').textContent, dots: document.querySelectorAll('#glDots li').length, assistant: !!document.querySelector('#gestureLab>#assistantAccess') && getComputedStyle(document.querySelector('#gestureLab>#assistantAccess')).display }; });
  assert.equal(r.header, 'hidden'); assert.equal(r.workspace, 'hidden'); assert.equal(r.lib, 'hidden'); assert.equal(r.modal, true, 'el editor queda inerte (diálogo modal)');
  assert.equal(r.back, '← Volver a Entregar'); assert.equal(r.cam, 'Activar cámara'); assert.equal(r.dots, 4); assert.ok(r.assistant === false || r.assistant === 'none', 'sin el acceso del Asistente encima');
  assert.equal(await page.locator('#glCtl').isVisible(), false, 'los controles alternativos solo a demanda');
}
async function backToEntregar(page, before, { scroll = true } = {}) {
  await page.waitForFunction(() => { const l = RubikGestureLab.log, o = l.findLast(e => e.type === 'open'); return !document.querySelector('#gestureLab[open]') && l.some(e => e.type === 'exit' && e.n > o.n) && !RubikGestureLab.restoring; }, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ y: document.getElementById('professionalWorkspace').scrollTop, hidden: document.getElementById('professionalWorkspace').hidden, entry: FloorPlanApp.entryId, viewMode: FloorPlanApp.viewMode, suspended: View3D.suspended,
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
    await neutral(page); await hold(page, 'point', 600, { dir: 'right', hand: 'left' }); assert.equal(await lab(page, 'busy'), true);
    await neutral(page); await hold(page, 'point', 600, { dir: 'left' }); assert.equal((await commands(page)).at(-1).reason, 'transition');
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
    await neutral(page); t = await mark(page); const a0 = await pose(page);
    await hold(page, 'point', 1500, { dir: 'right' }); assert.equal(await lab(page, 'spin'), 1); assert.equal((await commands(page, t)).length, 1);
    await page.waitForTimeout(1800); const a1 = await pose(page); const right = dAz(a0, a1);
    assert.ok(Math.abs(right) > 0.15, 'la maqueta gira: ' + right); assert.ok(Math.abs(dist(a1) - dist(a0)) < 1e-6 * dist(a0), 'misma escala (distancia)');
    assert.ok(Math.abs(a1.position[1] - a0.position[1]) < 1e-6, 'misma altura'); assert.deepEqual(a1.target, a0.target, 'gira alrededor del centro de la vivienda');
    await shot(page, `gl2-4-maqueta-gira-${W}.png`); await pause(page, 1200);
    // Pérdida de mano: el giro se detiene al instante y, al volver señalando lo mismo, no se repite la orden.
    await hold(page, null, 33); assert.equal(await lab(page, 'spin'), 0); assert.equal(await lab(page, 'spinning'), false);
    const l0 = await pose(page); await page.waitForTimeout(500); assert.deepEqual((await pose(page)).position, l0.position, 'detenido al perder la mano');
    await hold(page, null, 300); assert.equal(await lab(page, 'camera').then(c => c.state), 'lost'); assert.match(await page.locator('#glCamText').innerText(), /Mano perdida/);
    t = await mark(page); await hold(page, 'point', 900, { dir: 'right' });
    assert.equal((await commands(page, t)).length, 0, 'la mano que vuelve no repite la última orden'); assert.equal(await lab(page, 'spin'), 0); assert.equal(await lab(page, 'mode'), 'rotate');
    // Hacia la izquierda (rearme por la zona neutra): gira en sentido contrario.
    await neutral(page); const b0 = await pose(page); await hold(page, 'point', 600, { dir: 'left', hand: 'left' }); assert.equal(await lab(page, 'spin'), -1);
    await page.waitForTimeout(1500); const left = dAz(b0, await pose(page)); assert.ok(Math.sign(left) === -Math.sign(right) && Math.abs(left) > 0.1, `sentido contrario: ${right} / ${left}`);
    // Puño: se detiene, fija la orientación y vuelve a la navegación.
    await hold(page, 'fist', 600); assert.equal(await lab(page, 'mode'), 'nav'); await page.waitForFunction(() => !RubikGestureLab.spinning, null, { timeout: 10000 });
    const s0 = await pose(page); await page.waitForTimeout(800); const s1 = await pose(page);
    assert.deepEqual(s1.position, s0.position, 'la orientación se conserva al detenerse'); assert.ok(Math.abs(dAz(p0, s1)) > 0.05, 'no vuelve al encuadre inicial');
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
  await page.keyboard.press('ArrowLeft'); assert.equal(await lab(page, 'spin'), -1); await page.waitForTimeout(1200);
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
    await hit(page.locator('#glCtlToggle')); assert.equal(await page.locator('#glCtl').isVisible(), true);
    for (const id of ['#glNext', '#glPrev', '#glNext', '#glOpen', '#glNext', '#glOpen', '#glFist']) { const b = page.locator(id); assert.equal(await b.isVisible(), true, id + ' visible'); const box = await b.boundingBox(); assert.ok(box.y + box.height <= vp.height && box.x + box.width <= vp.width, id + ' dentro de la pantalla'); }
    await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.scene === 'plan'); await settle(page);
    await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.scene === 'axo'); await settle(page);
    await hit(page.locator('#glNext')); await page.waitForFunction(() => RubikGestureLab.scene === 'maqueta'); await settle(page);
    await shot(page, `gl2-toque-maqueta-${vp.tag}.png`);
    await hit(page.locator('#glOpen')); assert.equal(await lab(page, 'mode'), 'rotate'); assert.equal(await page.locator('#glNext').innerText(), 'Girar a la derecha ⟳');
    const p0 = await pose(page); await hit(page.locator('#glNext')); await page.waitForTimeout(1200); await hit(page.locator('#glFist'));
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
  await page.click('#glBack'); await page.waitForFunction(() => !document.querySelector('#gestureLab[open]'));
  const c2 = await lab(page, 'camera'); assert.equal(c2.handsCreated, 2); assert.equal(c2.handsClosed, 2); assert.equal(await page.evaluate(() => window.__fakeClosed), 2);
  assert.deepEqual(errors, []); await ctx.close();
});

test('cámara · salir mientras carga el modelo: nada se reactiva; permiso denegado: el recorrido sigue sin cámara', { timeout: 240000 }, async () => {
  {
    const { ctx, page, errors } = await boot({ width: 1280, height: 800 }, { model: 'fake', modelDelay: 2000 });
    await page.evaluate(() => RubikGestureLab.open({ origin: 'P11' }));
    await page.click('#glCam'); await page.waitForFunction(() => window.__glTracks.length === 1); assert.equal(await lab(page, 'camera').then(c => c.state), 'starting');
    await page.click('#glBack'); await page.waitForTimeout(3000);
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
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#gestureLab[open]') && !RubikGestureLab.restoring);
  }
  await page.evaluate(() => setLang('es')); assert.deepEqual(errors, []); await ctx.close();
});
