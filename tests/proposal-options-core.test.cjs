'use strict';
/* ENT-04 · Opciones de la propuesta (SCULPT Ferrow, piedra 2). Núcleo puro con el presupuesto SINTÉTICO del laboratorio
   UX-07 (precios ficticios rotulados). Cubre: extra incluido al abrir, extra excluido, partida sin precio, suma, resta una
   sola vez, IVA y redondeo de Presupuestar, dependencias, repetición de la misma acción, opción con vista y sin vista,
   revisión obsoleta, base incompleta y HTML de solo lectura con su hash CSP. */
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const O = require('../js/proposal-options-core.js'), B = require('../js/budget-core.js'), F = require('../labs/ux07-ent04/fixtures.js');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const VIEWS = [{ id: 'room:rom_living', label: 'Salón', dataUrl: PNG }, { id: 'overview', label: 'Vista general', dataUrl: PNG }];
const budget = () => F.budget('complete', F.after());
const line = (b, id) => B.calculateBudget(b).lines.find(l => l.id === id);
const sum = (b, drop) => B.calculateBudget({ ...b, items: b.items.filter(i => !drop.includes(i.id)) }).totals;
// Caso de aceptación: ventana incluida al abrir (sin vista), tabiquería nueva excluida con vista y que requiere demolición
// (también opcional), y una partida sin precio (puerta corredera) marcada como opcional.
function caso(over = {}) {
  const b = budget(); const sl = b.items.findIndex(i => i.id === 'opening:sliding-door'); b.items[sl] = B.clearPrice(b.items[sl]);
  const options = { items: [{ itemId: 'opening:window', initial: 'included' }, { itemId: 'partition-new', initial: 'excluded', viewId: 'room:rom_living', requires: ['demolition'] },
    { itemId: 'demolition', initial: 'excluded' }, { itemId: 'opening:sliding-door', initial: 'excluded' }], ...over };
  return { b, m: O.evaluate({ budget: b, options, revisionOk: true, views: VIEWS, lang: 'es' }) };
}

test('normalize: identificadores válidos, máximo de opciones, estado inicial y vistas', () => {
  const n = O.normalize({ items: [{ itemId: 'paint', initial: 'included', viewId: 'x y', requires: ['paint', 'skirting', 'skirting', '<b>'] }, { itemId: 'paint' }, { itemId: '' },
    ...Array.from({ length: 9 }, (_, i) => ({ itemId: 'floor:m' + i }))], baseViewId: 'overview' });
  assert.equal(n.items.length, O.MAX); assert.deepEqual(n.items[0], { itemId: 'paint', initial: 'included', viewId: null, requires: ['skirting'] });
  assert.equal(n.items[1].initial, 'excluded'); assert.equal(n.baseViewId, 'overview');
});

test('incluido al abrir, excluido y sin precio: estados, importes de Presupuestar y motivo visible', () => {
  const { b, m } = caso();
  assert.equal(m.status, 'ready');
  const o = id => m.options.find(x => x.itemId === id);
  assert.equal(o('opening:window').initial, 'included'); assert.equal(o('partition-new').initial, 'excluded');
  assert.equal(o('opening:sliding-door').available, false); assert.equal(o('opening:sliding-door').code, 'unpriced');
  assert.match(o('opening:sliding-door').reason, /Sin precio/);
  // Base = presupuesto guardado sin las opciones excluidas ni la partida sin precio (nunca se valora).
  const t0 = sum(b, ['partition-new', 'demolition', 'opening:sliding-door']), c0 = m.combos[m.initialKey];
  assert.deepEqual([c0.net, c0.tax, c0.gross], [t0.net.amount, t0.tax.amount, t0.gross.amount]);
  assert.equal(o('partition-new').view.id, 'room:rom_living'); assert.equal(o('opening:window').view, null, 'una opción incluida al abrir no lleva vista propia');
});

test('suma, resta una sola vez, IVA y redondeo: cada combinación es la de Presupuestar y cuadra al céntimo', () => {
  const { b, m } = caso(), init = O.initialSet(m);
  // Quitar la ventana (incluida al abrir): resta su importe UNA vez, aunque se pulse varias veces.
  let s = O.toggle(m, init, 'opening:window', false); s = O.toggle(m, s, 'opening:window', false);
  const w = line(b, 'opening:window'), d1 = O.breakdown(m, s);
  assert.equal(d1.changes.length, 1); assert.equal(d1.changes[0].net, -w.subtotalNet);
  assert.equal(Math.round(d1.total.net * 100), Math.round((d1.base.net - w.subtotalNet) * 100));
  assert.equal(Math.round(d1.total.gross * 100), Math.round((d1.base.gross - w.subtotalGross) * 100));
  // Volver a elegirla devuelve exactamente la base.
  assert.deepEqual(O.breakdown(m, O.toggle(m, s, 'opening:window', true)).total, d1.base);
  // Todas las combinaciones = Presupuestar sobre el presupuesto filtrado (IVA por partida y redondeo de budget-core).
  const avail = m.options.filter(x => x.available);
  for (const [k, c] of Object.entries(m.combos)) {
    const drop = ['opening:sliding-door', ...avail.filter((x, i) => k[i] === '0').map(x => x.itemId)], t = sum(b, drop);
    assert.deepEqual([c.net, c.tax, c.gross], [t.net.amount, t.tax.amount, t.gross.amount], k);
  }
  // Céntimos con fracción: tabiquería 3,12 m × 38 € × (1+3 %) = 122,1216 → 122,12 € (redondeo por partida de Presupuestar).
  assert.equal(line(b, 'partition-new').subtotalNet, 122.12);
});

test('dependencias: elegir añade lo requerido; quitarlo quita lo que depende; la combinación sin su requisito no existe', () => {
  const { m } = caso(), init = O.initialSet(m), idx = id => m.options.find(x => x.itemId === id).index;
  const s = O.toggle(m, init, 'partition-new', true);
  assert.ok(s.has(idx('partition-new')) && s.has(idx('demolition')), 'tabiquería nueva arrastra la demolición');
  const d = O.breakdown(m, s); assert.deepEqual(d.changes.map(c => c.itemId).sort(), ['demolition', 'partition-new']);
  const s2 = O.toggle(m, s, 'demolition', false); assert.ok(!s2.has(idx('partition-new')), 'sin demolición no queda la tabiquería');
  assert.ok(!Object.keys(m.combos).some(k => k[idx('partition-new')] === '1' && k[idx('demolition')] === '0'));
  // Elegir dos veces la misma opción es idempotente.
  assert.deepEqual([...O.toggle(m, s, 'partition-new', true)].sort(), [...s].sort());
  // Requisito fuera de las opciones y valorado: se explica como ya incluido.
  const r = caso({ items: [{ itemId: 'opening:window', initial: 'excluded', requires: ['paint'] }, { itemId: 'opening:sliding-door' }] }).m, data = O.clientData(r, { title: 'x' });
  assert.match(data.options[0].dependency[0], /Requiere «Pintura de paredes», ya incluida en la base/);
  // Requisito sin precio: la opción queda indisponible con el motivo.
  const u = caso({ items: [{ itemId: 'opening:window', initial: 'excluded', requires: ['opening:sliding-door'] }, { itemId: 'opening:sliding-door' }] }).m;
  assert.equal(u.options[0].available, false); assert.match(u.options[0].reason, /Requiere «Puerta corredera», que no se puede valorar/);
});

test('imagen: base al abrir, vista propia cuando corresponde, base explicada en el resto', () => {
  const { m } = caso(), init = O.initialSet(m), fb = { id: 'plan', label: 'Planta', src: PNG };
  assert.equal(O.image(m, init, fb).kind, 'base');
  const withWall = O.toggle(m, init, 'partition-new', true), im = O.image(m, withWall, fb);
  assert.equal(im.kind, 'option'); assert.equal(im.view.id, 'room:rom_living');
  const noWindow = O.toggle(m, init, 'opening:window', false), im2 = O.image(m, noWindow, fb);
  assert.equal(im2.kind, 'other'); assert.equal(im2.view.id, 'plan', 'sin vista para esa combinación: se conserva la imagen base');
  assert.equal(O.image(m, O.toggle(m, withWall, 'opening:window', false), fb).kind, 'other');
});

test('indisponibles: sin presupuesto, otra revisión, base incompleta, moneda y sin opciones', () => {
  const b = budget();
  assert.equal(O.evaluate({ budget: null, options: { items: [{ itemId: 'paint' }] }, revisionOk: true }).code, 'no-budget');
  const rev = O.evaluate({ budget: b, options: { items: [{ itemId: 'paint' }] }, revisionOk: false });
  assert.equal(rev.status, 'unavailable'); assert.match(rev.reason, /no corresponde a esta revisión/);
  const p = budget(); const i = p.items.findIndex(x => x.id === 'skirting'); p.items[i] = B.clearPrice(p.items[i]);
  const inc = O.evaluate({ budget: p, options: { items: [{ itemId: 'paint' }] }, revisionOk: true }); assert.equal(inc.code, 'base-incomplete'); assert.match(inc.reason, /1 partida/);
  assert.equal(O.evaluate({ budget: b, options: { items: [] }, revisionOk: true }).status, 'none');
  const gone = O.evaluate({ budget: b, options: { items: [{ itemId: 'floor:mat_inexistente' }] }, revisionOk: true });
  assert.equal(gone.options[0].code, 'missing');
});

test('HTML del cliente: solo lectura, sin red, script fijo con hash CSP, datos congelados y textos en el idioma', () => {
  const { m } = caso(), data = O.clientData(m, { title: 'Salón más cálido', fallback: { id: 'plan', label: 'Planta', src: PNG }, revisionDetail: ['Pavimento Moqueta · +100,00 €'] });
  const h = crypto.createHash('sha256').update(O.SCRIPT).digest('base64'); assert.equal(h, O.SCRIPT_HASH, 'el hash de la CSP corresponde al script fijo');
  const html = O.clientHtml(data, { brand: 'Estudio Norte', credit: 'Preparado con RUBIK SOTA' });
  assert.match(html, new RegExp(`script-src 'sha256-${h.replace(/[+/=]/g, c => '\\' + c)}'`)); assert.match(html, /connect-src 'none'/); assert.match(html, /form-action 'none'/);
  assert.doesNotMatch(html, /https?:\/\/(?!www\.w3)/); assert.doesNotMatch(html, /<form|fetch\(|XMLHttpRequest/);
  assert.equal([...html.matchAll(/<script>/g)].length, 1); assert.ok(html.includes(`<script>${O.SCRIPT}</script>`));
  assert.doesNotMatch(html, /[　-鿿]/); assert.match(html, /Opciones de la propuesta/); assert.match(html, /Total con IVA/);
  const en = O.clientHtml(O.clientData(O.evaluate({ budget: caso().b, options: caso().m.config, revisionOk: true, views: VIEWS, lang: 'en' }), { title: 'x' }));
  assert.match(en, /Total incl\. VAT/); assert.doesNotMatch(en, /Total con IVA/);
  // El dato congelado del total inicial es el de Presupuestar.
  assert.equal(data.combos[data.initialKey].grossText, O.eur(m.combos[m.initialKey].gross, 'es'));
});
