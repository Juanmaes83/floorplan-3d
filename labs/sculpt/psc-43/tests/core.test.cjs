/* SCULPT PSC-43 · Pruebas de señalar y preguntar (laboratorio, sin navegador, sin modelo).
 *   node --test labs/sculpt/psc-43/tests/core.test.cjs
 * D = principio del donante (pick, region, suggestions, pin-machine, point-ask); R = propias de RUBIK. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Notes = require(path.join(ROOT, 'js/review-notes-core.js'));
const Reference = require(path.join(ROOT, 'js/reference-project.js'));
const PA = require('../src/point-ask-core.js');
const Host = require('../src/lab-host.js');
const F = require('../fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const AT = '2026-12-22T12:00:00Z';
const setup = () => { const p = F.furnished(); return {p, g: Core.geometry(p)}; };
const ctxFor = (p, g, point, extra = {}) => PA.buildContext(p, g, Object.assign({askId: 'ask_lab0001', capturedAt: AT, gesture: 'click', point, targets: [PA.pick(p, g, point)]}, extra));

test('R · el proyecto de prueba es válido para el validador real (también en estricto)', () => {
  assert.doesNotThrow(() => Core.validate(F.furnished(), {strict: true}));
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
});

test('D · selección: lo más interior primero (hueco › mueble › muro › estancia) y «más adentro» toma el siguiente', () => {
  const {p, g} = setup();
  assert.deepEqual(PA.candidatesAt(p, g, {x: 2300, y: 2900}).map(t => t.type), ['object', 'room']);
  assert.equal(PA.pick(p, g, {x: 2300, y: 2900}).id, 'obj_sofa');
  assert.equal(PA.pick(p, g, {x: 2300, y: 2900}, {deeper: true}).id, 'rom_salon');
  assert.equal(PA.pick(p, g, {x: 2550, y: 30}).id, 'opn_v-salon', 'la ventana gana al muro que la aloja');
  assert.equal(PA.pick(p, g, {x: 5000, y: 1000}).type, 'wall');
  assert.equal(PA.pick(p, g, {x: 1000, y: 1000}).id, 'rom_salon');
  assert.equal(PA.pick(p, g, {x: -3000, y: -3000}), null);
});

test('R · un muro a demoler no se puede señalar', () => {
  const {p, g} = setup();
  assert.ok(!PA.candidatesAt(p, g, {x: 1500, y: 900}).some(t => t.id === 'wal_tabique-viejo'));
});

test('D · región: es una vista, no una selección; ordena por superficie cubierta y cuenta el resto', () => {
  const {p, g} = setup();
  const r = PA.regionPick(p, g, {x0: 3500, y0: 3500, x1: 1000, y1: 1500});
  assert.deepEqual(r.rectMm, {x: 1000, y: 1500, width: 2500, height: 2000});
  assert.deepEqual(r.ids, ['rom_salon', 'obj_sofa', 'obj_mesa-centro']);
  const small = PA.regionPick(p, g, {x0: 0, y0: 0, x1: 10000, y1: 8000}, {limit: 3});
  assert.equal(small.ids.length, 3); assert.ok(small.more > 0);
  const ctx = PA.buildContext(p, g, {askId: 'ask_region01', capturedAt: AT, gesture: 'region', rect: {x0: 1000, y0: 1500, x1: 3500, y1: 3500}});
  assert.deepEqual(ctx.targets, []);
});

test('R · cada objetivo lleva el ancla de las observaciones del cliente, intacta tras anchorOf', () => {
  const {p, g} = setup();
  for (const point of [{x: 2300, y: 2900}, {x: 2550, y: 30}, {x: 5000, y: 1900}, {x: 5000, y: 1000}, {x: 1000, y: 1000}, {x: 7800, y: 4000}]) {
    const t = PA.describe(p, PA.pick(p, g, point));
    assert.deepEqual(Notes.anchorOf(t.anchor), t.anchor, `${t.type} ${t.id}`);
    assert.notEqual(Notes.anchorOf(t.anchor).kind, 'project', 'nunca degrada a «todo el proyecto»');
  }
  assert.equal(PA.describe(p, {type: 'opening', id: 'opn_hueco-paso'}).anchor.kind, 'point', 'un hueco de paso no es puerta ni ventana: ancla de punto');
});

test('R · nombres y medidas: lo que se ve en el plano, en mm y m²', () => {
  const {p} = setup();
  assert.equal(PA.describe(p, {type: 'object', id: 'obj_sofa'}).name, 'Sofá · Salón');
  assert.equal(PA.describe(p, {type: 'opening', id: 'opn_p-salon-cocina'}).name, 'Puerta · Cocina / Salón');
  assert.equal(PA.describe(p, {type: 'wall', id: 'wal_norte'}).name, 'Muro exterior · Salón / Cocina');
  assert.equal(PA.describe(p, {type: 'wall', id: 'wal_eje'}).name, 'Muro · Cocina / Salón / Comedor / Dormitorio');
  assert.deepEqual(PA.describe(p, {type: 'room', id: 'rom_salon'}).sizeMm, {areaM2: 18.24, width: 4800, depth: 3800});
  assert.deepEqual(PA.describe(p, {type: 'opening', id: 'opn_v-salon'}).sizeMm, {width: 1500, height: 1200, sill: 900});
});

test('D · contexto: los ids mandan; se comprueba que siguen existiendo antes de actuar', () => {
  const {p, g} = setup();
  const ctx = ctxFor(p, g, {x: 2300, y: 2900});
  assert.equal(ctx.kind, 'rubik-point'); assert.equal(ctx.version, 1); assert.equal(ctx.capturedAt, AT);
  assert.ok(!('image' in ctx), 'sin imagen por defecto');
  assert.deepEqual(PA.checkContext(p, ctx), {ok: true, errors: []});
  const q = F.furnished(); q.objects = q.objects.filter(o => o.id !== 'obj_sofa');
  assert.deepEqual(PA.checkContext(q, ctx), {ok: false, errors: ['ya no existe obj_sofa']});
  assert.throws(() => PA.buildContext(p, g, {askId: 'malo', targets: []}), /askId/);
});

test('D · varios objetivos a la vez (gesto «multi»): todos con su ancla, y uno que desaparece invalida el contexto', () => {
  const {p, g} = setup();
  const ctx = PA.buildContext(p, g, {askId: 'ask_multi01', capturedAt: AT, gesture: 'multi', targets: [{type: 'object', id: 'obj_sofa'}, {type: 'object', id: 'obj_mesa-centro'}]});
  assert.deepEqual(ctx.targets.map(t => t.name), ['Sofá · Salón', 'Mesa de centro · Salón']);
  assert.ok(ctx.targets.every(t => t.anchor.kind === 'element'));
  const q = F.furnished(); q.objects = q.objects.filter(o => o.id !== 'obj_mesa-centro');
  assert.deepEqual(PA.checkContext(q, ctx).errors, ['ya no existe obj_mesa-centro']);
});

test('D · sugerencias locales según lo señalado, sin llamar a ningún modelo', () => {
  const {p} = setup();
  assert.deepEqual(PA.suggestionsFor(p, {type: 'room', id: 'rom_salon'}).map(s => s.id), ['room-area', 'room-rearrange', 'room-floor']);
  assert.deepEqual(PA.suggestionsFor(p, {type: 'room', id: 'rom_cocina'}).map(s => s.id), ['room-area', 'room-furnish', 'room-floor'], 'sin muebles: amueblar');
  assert.equal(PA.suggestionsFor(p, {type: 'object', id: 'obj_sofa'}).length, 3);
});

test('R · la chincheta sigue a su elemento (mueble movido y girado, hueco desplazado) y queda huérfana si desaparece', () => {
  const {p} = setup();
  const anchor = PA.pinAnchor(p, {type: 'object', id: 'obj_sofa'}, {x: 2800, y: 2900});
  assert.deepEqual(PA.pinPosition(p, anchor), {x: 2800, y: 2900});
  const q = JSON.parse(JSON.stringify(p)), s = q.objects.find(o => o.id === 'obj_sofa'); s.position.x += 300; s.rotationDeg = 90;
  const at = PA.pinPosition(q, anchor);
  assert.ok(Math.abs(at.x - 2600) < 1e-6 && Math.abs(at.y - 3400) < 1e-6, JSON.stringify(at));
  const oa = PA.pinAnchor(p, {type: 'opening', id: 'opn_v-salon'}, {x: 2550, y: 0});
  const r = JSON.parse(JSON.stringify(p)); r.openings.find(o => o.id === 'opn_v-salon').offsetMm += 500;
  assert.equal(Math.round(PA.pinPosition(r, oa).x), 3050);
  q.objects = q.objects.filter(o => o.id !== 'obj_sofa');
  assert.equal(PA.pinPosition(q, anchor), null);
});

test('D · máquina de la chincheta: en cola → trabajando → pregunta → respondida', () => {
  let pin = PA.createPin({askId: 'ask_lab0001', text: '¿Cuántos m²?', anchor: null});
  const st = s => ({type: 'status', status: Object.assign({askId: 'ask_lab0001'}, s)});
  pin = PA.reducePin(pin, st({status: 'queued'}));
  pin = PA.reducePin(pin, st({status: 'working', sentence: 'Midiendo'}));
  pin = PA.reducePin(pin, st({status: 'asking', question: '¿Incluyo el armario?'}));
  assert.equal(pin.state, 'needs-input');
  pin = PA.reducePin(pin, st({status: 'working'}));
  pin = PA.reducePin(pin, st({status: 'ended', outcome: 'completed', answer: '18,24 m²'}));
  assert.deepEqual(pin.history, ['sent', 'queued', 'working', 'needs-input', 'working', 'answered']);
  assert.equal(PA.reducePin(pin, st({status: 'working'})), pin, 'una chincheta cerrada no se reabre');
  assert.equal(PA.reducePin(pin, {type: 'status', status: {askId: 'otra', status: 'queued'}}), pin);
});

test('R · el asistente nunca escribe: «escribí» sin propuesta deja la chincheta en error', () => {
  let pin = PA.createPin({askId: 'ask_lab0002', text: 'x', anchor: null});
  pin = PA.reducePin(pin, {type: 'status', status: {askId: 'ask_lab0002', status: 'ended', outcome: 'completed', wroteScene: true}});
  assert.equal(pin.state, 'error'); assert.equal(pin.code, 'direct-write');
});

test('R · circuito completo con propuesta real de RUBIK: confirmar aplica; descartar no toca nada', async () => {
  const {p, g} = setup();
  let project = p; const events = [];
  const host = PA.createHost();
  host.register(Host.createLabHandler({getProject: () => project, emit: s => events.push(s)}));
  const ctx = ctxFor(p, g, {x: 2300, y: 2900}, {suggestion: 'object-right'});
  assert.deepEqual(await host.submit({askId: ctx.askId, text: 'Muévelo 30 cm a la derecha', context: ctx}), {ok: true});
  await new Promise(r => setImmediate(r));
  let pin = PA.createPin({askId: ctx.askId, text: 'x', anchor: PA.pinAnchor(p, ctx.targets[0], {x: 2300, y: 2900})});
  for (const s of events) pin = PA.reducePin(pin, {type: 'status', status: s});
  assert.equal(pin.state, 'proposed');
  assert.equal(project, p, 'proponer no cambia el proyecto');
  assert.equal(pin.proposal.diff[0].label, 'Sofá: 300 mm a la derecha en el plano');
  const discarded = PA.reducePin(pin, {type: 'discard'});
  assert.equal(discarded.state, 'discarded');
  const r = Host.confirm(project, pin.proposal);
  pin = PA.reducePin(pin, {type: 'confirm', result: r});
  assert.equal(pin.state, 'applied');
  project = r.project;
  assert.equal(project.objects.find(o => o.id === 'obj_sofa').position.x, 2600);
  assert.deepEqual(PA.pinPosition(project, pin.anchor), {x: 2600, y: 2900}, 'la chincheta acompaña al sofá');
});

test('R · si el proyecto cambió desde la propuesta, confirmar la deja «desfasada» y no aplica nada', async () => {
  const {p, g} = setup();
  const ctx = PA.buildContext(p, g, {askId: 'ask_lab0003', capturedAt: AT, targets: [{type: 'room', id: 'rom_salon'}], suggestion: 'room-floor'});
  const a = Host.answer(p, ctx, 'Cambia el suelo');
  assert.equal(a.proposal.operation, 'set_room_floor_material');
  const changed = JSON.parse(JSON.stringify(p)); changed.objects.find(o => o.id === 'obj_cama').position.x += 100;
  let pin = PA.reducePin(PA.createPin({askId: 'ask_lab0003', text: 'x', anchor: null}), {type: 'status', status: {askId: 'ask_lab0003', status: 'ended', outcome: 'completed', proposal: a.proposal}});
  pin = PA.reducePin(pin, {type: 'confirm', result: Host.confirm(changed, a.proposal)});
  assert.equal(pin.state, 'stale');
});

test('D · frontera con el asistente: sin asistente, ocupado o con fallo, la pregunta vuelve con su motivo', async () => {
  const host = PA.createHost();
  assert.equal((await host.submit({})).code, 'no-handler');
  host.register(() => { throw new Error('caído'); });
  assert.equal((await host.submit({})).code, 'handler-error');
  host.register(async () => ({ok: true})); host.setBusy(true);
  assert.equal((await host.submit({})).code, 'busy');
  host.setBusy(false);
  assert.deepEqual(await host.submit({}), {ok: true});
});

test('R · el asistente simulado se niega a actuar sobre lo que ya no existe', async () => {
  const {p, g} = setup();
  const ctx = ctxFor(p, g, {x: 2300, y: 2900});
  const q = F.furnished(); q.objects = q.objects.filter(o => o.id !== 'obj_sofa');
  const handler = Host.createLabHandler({getProject: () => q, emit: () => {}});
  assert.equal((await handler({askId: ctx.askId, text: 'x', context: ctx})).code, 'stale-context');
});

test('R · texto libre: el laboratorio declara que no hay modelo y pregunta', () => {
  const {p, g} = setup();
  const a = Host.answer(p, ctxFor(p, g, {x: 2300, y: 2900}), 'pon el sofá bonito');
  assert.equal(a.asked, true); assert.match(a.question, /no usa ningún modelo/);
});

test('R · una pregunta señalada se guarda como observación del cliente con su ancla', () => {
  const {p, g} = setup();
  const ctx = ctxFor(p, g, {x: 2550, y: 30});
  const doc = Notes.add(Notes.create(p, 'rv1'), PA.toReviewNote(ctx, '¿Se puede agrandar?'), AT);
  assert.deepEqual(doc.notes[0].anchor, {kind: 'element', elementId: 'opn_v-salon', elementType: 'window', roomId: 'rom_salon', label: 'Ventana · Salón'});
  assert.equal(Notes.match(doc, p).missing.length, 0);
});

test('R · proyecto de ejemplo con nombres en chino: ninguna descripción ni sugerencia lleva CJK', () => {
  const p = JSON.parse(JSON.stringify(Reference)), g = Core.geometry(p);
  const all = [...p.rooms.map(r => ({type: 'room', id: r.id})), ...p.openings.map(o => ({type: 'opening', id: o.id})), ...p.objects.map(o => ({type: 'object', id: o.id}))];
  const text = JSON.stringify(all.map(t => [PA.describe(p, t), PA.suggestionsFor(p, t)]));
  assert.ok(!CJK.test(text));
  assert.ok(g);
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-43|point-ask-core|RubikPointAskLab/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
