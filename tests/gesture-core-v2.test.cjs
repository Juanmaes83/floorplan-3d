'use strict';
// Gesture Labs V2 · núcleo puro: cuatro gestos (mano abierta, puño, índice a la derecha y a la izquierda) para las dos manos y
// en la dirección que percibe la persona (vista en espejo); una sola orden por gesto sostenido; movimientos rápidos, baja
// confianza y pérdida de mano sin órdenes; la mano que vuelve no repite la última orden. Máquina de las cuatro escenas.
const test = require('node:test'), assert = require('node:assert/strict');
const { V2 } = require('../gesture-lab/gesture-core.js');
const H = V2.syntheticHand;
const DT = 33; // 30 fps
// Fotogramas: [kind, ms, opciones de mano]; null = sin mano. Devuelve los eventos con su instante.
function play(det, seq, t0 = 0) {
  const ev = []; let t = t0;
  for (const [kind, ms, o = {}] of seq) { const n = Math.max(1, Math.round(ms / DT));
    for (let i = 0; i < n; i++) { const lm = kind ? H(kind, { ...o, x: (o.x ?? 0.5) + (o.dx ?? 0) * i }) : null; for (const e of det.frame(lm, t, o.score !== undefined ? { score: o.score } : {}).events) ev.push({ ...e, t }); t += DT; } }
  return ev;
}
const orders = ev => ev.filter(e => e.type === 'gesture').map(e => e.g);

test('cuatro gestos con las dos manos, en la dirección que ve la persona', () => {
  for (const hand of ['right', 'left']) {
    assert.equal(V2.classify(H('open', { hand })).label, 'OPEN', hand);
    assert.equal(V2.classify(H('fist', { hand })).label, 'FIST', hand);
    assert.equal(V2.classify(H('point', { hand, dir: 'right' })).label, 'RIGHT', hand);
    assert.equal(V2.classify(H('point', { hand, dir: 'left' })).label, 'LEFT', hand);
    assert.equal(V2.classify(H('point', { hand, dir: 'up' })).label, 'NONE', hand + ': índice hacia arriba = zona neutra');
  }
});
test('espejo: la misma imagen de cámara se lee al revés si la vista no es un espejo', () => {
  const raw = H('point', { dir: 'right', mirror: false }); // coordenadas tal cual, sin reflejar
  assert.equal(V2.classify(raw).label, 'LEFT', 'con vista en espejo (por defecto), señalar a la derecha de la imagen es la izquierda de la persona');
  assert.equal(V2.classify(raw, { mirror: false }).label, 'RIGHT');
  assert.equal(V2.classify(H('point', { dir: 'right' })).label, 'RIGHT', 'la mano sintética se describe como la ve la persona');
});
test('gesto sostenido: una sola orden aunque dure 3 s', () => {
  for (const g of [['open'], ['fist'], ['point', { dir: 'right' }], ['point', { dir: 'left' }]]) {
    assert.equal(orders(play(V2.detector(), [[g[0], 3000, g[1]]])).length, 1, g.join(' '));
  }
});
test('un gesto breve (< 220 ms) no da orden', () => {
  assert.deepEqual(orders(play(V2.detector(), [['point', 150, { dir: 'right' }], ['open', 150]])), []);
});
test('rearme: repetir exige pasar por la mano neutra o por otro gesto', () => {
  assert.deepEqual(orders(play(V2.detector(), [['point', 600, { dir: 'right' }], ['point', 600, { dir: 'up' }], ['point', 600, { dir: 'right' }]])), ['RIGHT', 'RIGHT']);
  assert.deepEqual(orders(play(V2.detector(), [['point', 600, { dir: 'right' }], ['point', 600, { dir: 'left' }]])), ['RIGHT', 'LEFT']);
});
test('cambio de mano sin perderla: la orden no se duplica', () => {
  assert.deepEqual(orders(play(V2.detector(), [['point', 600, { dir: 'right', hand: 'right' }], ['point', 600, { dir: 'right', hand: 'left' }]])), ['RIGHT']);
});
test('pérdida de mano: pausa inmediata, «perdida» y, al volver, la última orden no se repite', () => {
  const det = V2.detector();
  const ev = play(det, [['point', 600, { dir: 'right' }], [null, 400], ['point', 1500, { dir: 'right' }]]);
  assert.deepEqual(orders(ev), ['RIGHT'], 'volver señalando lo mismo no repite');
  const pause = ev.find(e => e.type === 'pause'), lost = ev.find(e => e.type === 'lost');
  assert.ok(pause && lost && pause.t < lost.t, 'pausa en el primer fotograma sin mano y «perdida» después');
  assert.ok(ev.some(e => e.type === 'found') && ev.some(e => e.type === 'blocked' && e.g === 'RIGHT'));
  assert.deepEqual(orders(play(det, [['point', 600, { dir: 'up' }], ['point', 600, { dir: 'right' }]], 10000)), ['RIGHT'], 'tras pasar por neutro sí');
  assert.deepEqual(orders(play(V2.detector(), [['point', 600, { dir: 'right' }], [null, 400], ['fist', 600]])), ['RIGHT', 'FIST'], 'otro gesto al volver sí vale');
});
test('un fotograma sin mano cancela el candidato en curso', () => {
  assert.deepEqual(orders(play(V2.detector(), [['point', 150, { dir: 'right' }], [null, 33], ['point', 150, { dir: 'right' }]])), []);
});
test('movimientos rápidos: no confirman nada hasta que la mano se asienta', () => {
  const ev = play(V2.detector(), [['point', 800, { dir: 'right', x: 0.2, dx: 0.06 }]]);
  assert.deepEqual(orders(ev), [], 'barrido a ~1,8 anchos/s');
  assert.ok(ev.some(e => e.type === 'fast'));
  assert.deepEqual(orders(play(V2.detector(), [['open', 300, { x: 0.2, dx: 0.06 }], ['open', 600, { x: 0.74 }]])), ['OPEN'], 'quieta después, sí');
});
test('histéresis de dirección: a 45° se mantiene si ya señalaba; desde cero es zona neutra', () => {
  const d45 = [Math.SQRT1_2, -Math.SQRT1_2];
  assert.deepEqual(orders(play(V2.detector(), [['point', 400, { dir: d45 }]])), [], '45° desde cero: neutra');
  const det = V2.detector(); const ev = play(det, [['point', 400, { dir: 'right' }], ['point', 600, { dir: d45 }]]);
  assert.deepEqual(orders(ev), ['RIGHT']); assert.equal(det.stable, 'RIGHT', 'sigue confirmada a 45°');
});
test('baja confianza del detector: no confirma', () => {
  assert.deepEqual(orders(play(V2.detector(), [['open', 800, { score: 0.4 }]])), []);
  assert.deepEqual(orders(play(V2.detector(), [['open', 800, { score: 0.9 }]])), ['OPEN']);
});

test('escenas: plano enrollado → desplegado → axonometría → maqueta; mano abierta solo en la primera y la última', () => {
  const x = V2.experience(), step = c => { const r = x.command(c); if (r.ok && r.action.type === 'scene') x.done(); return r; };
  assert.equal(x.scene, 'rolled');
  assert.deepEqual(step('FIST'), { ok: false, reason: 'nothing-to-stop' }, 'el puño nunca avanza');
  assert.deepEqual(step('LEFT'), { ok: false, reason: 'first-scene' });
  assert.deepEqual(step('OPEN').action, { type: 'scene', from: 'rolled', to: 'plan' });
  assert.equal(step('OPEN').reason, 'open-only-first-and-last', 'en las intermedias la mano abierta no avanza');
  assert.deepEqual(step('RIGHT').action, { type: 'scene', from: 'plan', to: 'axo' });
  assert.deepEqual(step('RIGHT').action, { type: 'scene', from: 'axo', to: 'maqueta' });
  assert.equal(step('RIGHT').reason, 'last-scene');
  assert.deepEqual(step('LEFT').action, { type: 'scene', from: 'maqueta', to: 'axo' });
  step('RIGHT'); assert.equal(x.scene, 'maqueta');
  // Modo giro: el índice gira, el puño detiene, fija la orientación y vuelve a la navegación.
  assert.deepEqual(step('OPEN').action, { type: 'mode', mode: 'rotate' });
  assert.deepEqual(step('RIGHT').action, { type: 'spin', dir: 1 }); assert.equal(x.scene, 'maqueta', 'girar no cambia de escena');
  assert.equal(step('RIGHT').reason, 'already');
  assert.deepEqual(step('LEFT').action, { type: 'spin', dir: -1 });
  assert.deepEqual(x.lost(), { type: 'spin', dir: 0 }, 'perder la mano detiene el giro'); assert.equal(x.mode, 'rotate');
  step('RIGHT'); assert.deepEqual(step('FIST').action, { type: 'stop' }); assert.equal(x.mode, 'nav'); assert.equal(x.spin, 0);
  assert.equal(step('RIGHT').reason, 'last-scene', 'de vuelta en navegación');
});
test('escena en transición: no se aceptan ni se acumulan cambios de escena', () => {
  const x = V2.experience();
  assert.ok(x.command('RIGHT').ok); assert.equal(x.busy, true);
  assert.deepEqual(x.command('RIGHT'), { ok: false, reason: 'transition' });
  assert.deepEqual(x.command('LEFT'), { ok: false, reason: 'transition' });
  x.done(); assert.equal(x.scene, 'plan', 'ninguna orden quedó guardada');
});

test('goTo: vuelve a una escena sin transición (3D no disponible), en navegación y sin giro', () => {
  const x = V2.experience();
  x.command('RIGHT'); x.done(); assert.ok(x.command('RIGHT').ok); assert.equal(x.scene, 'axo'); assert.equal(x.busy, true);
  assert.equal(x.goTo('plan'), true); assert.equal(x.scene, 'plan'); assert.equal(x.busy, false); assert.equal(x.mode, 'nav');
  x.command('RIGHT'); x.done(); x.command('RIGHT'); x.done(); x.command('OPEN'); x.command('RIGHT'); assert.equal(x.spin, 1);
  assert.equal(x.goTo('plan'), true); assert.equal(x.mode, 'nav'); assert.equal(x.spin, 0);
  assert.equal(x.goTo('nada'), false); assert.equal(x.scene, 'plan');
});
