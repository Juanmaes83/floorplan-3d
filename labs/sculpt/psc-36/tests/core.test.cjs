/* SCULPT PSC-36 · Pruebas del núcleo del cuadro de carpintería (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-36/tests/core.test.cjs
 * D = principio portado de las pruebas del donante (schedules.test.ts / marks.ts); R = propias de RUBIK. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const Reference = require(path.join(ROOT, 'js/reference-project.js'));
const S = require('../src/carpentry-schedule-core.js');
const F = require('../fixtures/build.cjs');

const run = (p, o = {}) => S.buildSchedule(p, Object.assign({geometry: Core.geometry(p)}, o));
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;

test('R · los proyectos de prueba son FloorPlanProjectV1 válidos para el validador real', () => {
  for (const p of [F.base(), F.insertion()]) assert.doesNotThrow(() => Core.validate(p));
});

test('R · ningún muro corta un hueco en los datos de prueba (corregido el 23/12/2026: el tabique del armario cortaba la corredera)', () => {
  // Un muro que entra en el tramo de un hueco de otro muro: imposible en obra. Se mira en planta, por los ejes.
  const cuts = p => {
    const out = [];
    for (const o of p.openings) {
      const w = p.walls.find(x => x.id === o.wallId), L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y);
      const u = {x: (w.end.x - w.start.x) / L, y: (w.end.y - w.start.y) / L};
      for (const v of p.walls) {
        if (v.id === w.id || v.status === 'demolished') continue;
        for (const q of [v.start, v.end]) {
          const s = (q.x - w.start.x) * u.x + (q.y - w.start.y) * u.y, d = Math.abs((q.x - w.start.x) * u.y - (q.y - w.start.y) * u.x);
          if (d <= 1 && s > o.offsetMm + 1 && s < o.offsetMm + o.widthMm - 1) out.push(`${v.id} corta ${o.id}`);
        }
      }
    }
    return out;
  };
  for (const p of [F.base(), F.insertion()]) assert.deepEqual(cuts(p), [], p.id);
  // La regla detecta el dato antiguo (la corredera en 3000–4600 mm y el tabique del armario en x = 3600).
  const old = F.base(); old.openings.find(o => o.id === 'opn_corredera').offsetMm = 3000;
  assert.deepEqual(cuts(old), ['wal_armario corta opn_corredera']);
});

test('R · los archivos de prueba publicados coinciden con el generador', () => {
  const dir = path.join(__dirname, '../fixtures');
  assert.equal(fs.readFileSync(path.join(dir, 'fixtures.js'), 'utf8'), F.browserModule());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'vivienda-base.json'), 'utf8')), F.base());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'vivienda-insercion.json'), 'utf8')), F.insertion());
});

test('D · numeración por clase en modo unidad: V01…, P01…, PC01, H01', () => {
  const r = run(F.base(), {mode: 'instance'});
  assert.deepEqual(r.rows.map(x => x.mark), ['V01', 'V02', 'V03', 'P01', 'V04', 'V05', 'P02', 'P03', 'H01', 'P04', 'PC01']);
  assert.deepEqual(r.summary.window, {units: 5, types: 3});
});

test('D · orden horario desde el noroeste, muros exteriores primero', () => {
  const ids = run(F.base(), {mode: 'instance'}).rows.map(x => x.openingId);
  assert.deepEqual(ids.slice(0, 6), ['opn_v-salon', 'opn_v-cocina', 'opn_v-comedor', 'opn_acceso', 'opn_balconera', 'opn_v-dormitorio']);
  assert.ok(ids.indexOf('opn_p-salon-cocina') > ids.indexOf('opn_v-dormitorio'), 'interiores después');
});

test('R · dentro de un muro se lee en sentido horario aunque el muro esté dibujado al revés', () => {
  const p = F.base();
  p.openings.push({id: 'opn_v-norte-2', wallId: 'wal_norte', kind: 'window', offsetMm: 300, widthMm: 600, heightMm: 600, sillHeightMm: 1500});
  const flipped = F.base();
  flipped.walls.find(w => w.id === 'wal_norte').start = {x: 10000, y: 0};
  flipped.walls.find(w => w.id === 'wal_norte').end = {x: 0, y: 0};
  for (const o of flipped.openings) if (o.wallId === 'wal_norte') o.offsetMm = 10000 - o.offsetMm - o.widthMm;
  flipped.openings.push({id: 'opn_v-norte-2', wallId: 'wal_norte', kind: 'window', offsetMm: 10000 - 300 - 600, widthMm: 600, heightMm: 600, sillHeightMm: 1500});
  const a = run(p, {mode: 'instance'}).rows.map(x => x.openingId), b = run(flipped, {mode: 'instance'}).rows.map(x => x.openingId);
  assert.deepEqual(a, b);
  assert.equal(a[0], 'opn_v-norte-2');
});

test('D · modo tipo: huecos idénticos comparten marca y el cuadro cuenta las unidades', () => {
  const r = run(F.base());
  const v01 = r.types.find(t => t.mark === 'V01');
  assert.equal(v01.units, 2); assert.deepEqual(v01.openingIds, ['opn_v-salon', 'opn_v-cocina']);
  const p02 = r.types.find(t => t.mark === 'P02');
  assert.equal(p02.units, 2); assert.deepEqual(p02.hands, {derecha: 1, 'sin declarar': 1});
  assert.equal(r.types.reduce((s, t) => s + t.units, 0), r.rows.length);
  assert.notEqual(r.types.find(t => t.openingIds.includes('opn_acceso')).mark, p02.mark, 'la puerta de acceso es tipo propio');
});

test('D · cada marca del plano coincide con su fila del cuadro (las dos salen del mismo cálculo)', () => {
  for (const mode of ['type', 'instance']) {
    const r = run(F.base(), {mode});
    assert.equal(r.tags.length, r.rows.length);
    const byId = new Map(r.rows.map(x => [x.openingId, x.mark]));
    for (const t of r.tags) assert.equal(t.mark, byId.get(t.openingId));
    if (mode === 'type') for (const t of r.tags) assert.ok(r.types.some(ty => ty.mark === t.mark && ty.openingIds.includes(t.openingId)));
  }
});

test('R · la etiqueta se coloca fuera del muro, hacia el exterior cuando lo hay', () => {
  const r = run(F.base(), {mode: 'instance'});
  const north = r.tags.find(t => t.openingId === 'opn_v-salon');
  assert.ok(north.y < -150, 'la ventana norte se rotula al norte, fuera de la vivienda');
});

test('R · huecos en muros a demoler quedan fuera del cuadro y se declaran', () => {
  const r = run(F.base());
  assert.ok(!r.rows.some(x => x.openingId === 'opn_p-demolida'));
  assert.deepEqual(r.excluded, [{openingId: 'opn_p-demolida', reason: 'muro a demoler'}]);
});

test('R · mano deducida del giro declarado y convención configurable', () => {
  assert.equal(S.handOf('start', 'left'), 'derecha');
  assert.equal(S.handOf('end', 'left'), 'izquierda');
  assert.equal(S.handOf('end', 'right'), 'derecha');
  assert.equal(S.handOf('start', 'right'), 'izquierda');
  assert.equal(S.handOf('start', 'left', 'push-side'), 'izquierda');
  const r = run(F.base(), {mode: 'instance'}), row = id => r.rows.find(x => x.openingId === id);
  assert.equal(row('opn_acceso').hand, 'izquierda');
  assert.equal(row('opn_acceso').opensTo, 'Comedor');
  assert.equal(row('opn_p-salon-cocina').hand, 'derecha');
  assert.equal(row('opn_p-salon-cocina').opensTo, 'Cocina');
  assert.equal(row('opn_p-sin-giro').hand, null);
  assert.equal(row('opn_p-sin-giro').handAsDrawn, 'derecha');
  assert.ok(r.issues.some(i => i.code === 'swing-undeclared' && i.openingId === 'opn_p-sin-giro'));
});

test('R · estancias que comunica, con el exterior al final', () => {
  const r = run(F.base(), {mode: 'instance'}), row = id => r.rows.find(x => x.openingId === id);
  assert.equal(row('opn_v-salon').connects, 'Salón ↔ Exterior');
  assert.equal(row('opn_hueco-paso').connects, 'Cocina ↔ Comedor');
  assert.equal(row('opn_corredera').connects, 'Salón ↔ Dormitorio');
  assert.ok(r.issues.some(i => i.code === 'same-room' && i.openingId === 'opn_p-armario'));
  assert.ok(row('opn_p-armario').remarks.includes('En muro nuevo'));
  assert.ok(row('opn_balconera').remarks.includes('Antepecho 0 mm'));
});

test('D · estabilidad: con el mapa previo una inserción no renumera; sin él, sí (por eso hace falta persistirlo)', () => {
  const before = run(F.base(), {mode: 'instance'});
  const without = run(F.insertion(), {mode: 'instance'});
  const renumbered = r => Object.entries(before.marks.openings).filter(([id, m]) => r.marks.openings[id] !== m).length;
  assert.equal(renumbered(without), 4);
  const withMap = run(F.insertion(), {mode: 'instance', previousMarks: before.marks});
  assert.equal(renumbered(withMap), 0);
  assert.deepEqual(withMap.assignments, {'opn_v-nueva': 'V06'});
  const t0 = run(F.base()), t1 = run(F.insertion(), {previousMarks: t0.marks});
  assert.deepEqual(t1.assignments, {'window|600|600|1500|': 'V04'});
  for (const [k, m] of Object.entries(t0.marks.types)) assert.equal(t1.marks.types[k], m);
});

test('R · la marca de un hueco borrado queda reservada (salvo que se pida reutilizar)', () => {
  const before = run(F.base(), {mode: 'instance'});
  const p = F.base(); p.openings = p.openings.filter(o => o.id !== 'opn_v-comedor');
  p.openings.push({id: 'opn_v-otra', wallId: 'wal_oeste', kind: 'window', offsetMm: 5500, widthMm: 900, heightMm: 900, sillHeightMm: 1200});
  const r = run(p, {mode: 'instance', previousMarks: before.marks});
  assert.deepEqual(r.released, [{key: 'opn_v-comedor', mark: 'V03'}]);
  assert.equal(r.marks.openings['opn_v-otra'], 'V06');
  const reuse = run(p, {mode: 'instance', previousMarks: before.marks, reuseReleased: true});
  assert.equal(reuse.marks.openings['opn_v-otra'], 'V03');
});

test('D · marcas previas duplicadas: se avisa y se asigna otra', () => {
  const r = run(F.base(), {mode: 'instance', previousMarks: {openings: {'opn_v-salon': 'V01', 'opn_v-cocina': 'V01'}}});
  assert.equal(r.marks.openings['opn_v-salon'], 'V01');
  assert.notEqual(r.marks.openings['opn_v-cocina'], 'V01');
  assert.ok(r.issues.some(i => i.code === 'duplicate-mark'));
});

test('R · muro curvo (contrato 2.x): el hueco se sitúa con la geometría dibujada', () => {
  const p = F.base(); p.schemaVersion = '2.0.0';
  p.walls.find(w => w.id === 'wal_norte').curve = {control: {x: 5000, y: -900}};
  assert.doesNotThrow(() => Core.validate(p));
  const r = run(p, {mode: 'instance'}), row = r.rows.find(x => x.openingId === 'opn_v-salon');
  assert.ok(row.remarks.includes('En muro curvo'));
  assert.equal(row.connects, 'Salón ↔ Exterior');
});

test('R · proyecto de ejemplo con nombres en chino: ningún carácter CJK en la salida', () => {
  const p = JSON.parse(JSON.stringify(Reference));
  const r = run(p);
  assert.equal(r.rows.length + r.excluded.length, p.openings.length);
  assert.ok(!CJK.test(JSON.stringify({rows: r.rows, types: r.types, issues: r.issues, csv: S.toCsv(r)})));
  assert.ok(r.rows.some(x => /Estancia \d+/.test(x.connects)), 'sin traducción se usa un genérico');
  const named = run(p, {displayName: () => 'Dormitorio principal'});
  assert.ok(named.rows.some(x => x.connects.includes('Dormitorio principal')), 'acepta el embudo de nombres visibles');
});

test('R · no modifica el proyecto de entrada', () => {
  const p = F.base(), copy = JSON.stringify(p);
  run(p); run(p, {mode: 'instance', previousMarks: {openings: {'opn_v-salon': 'V09'}}});
  assert.equal(JSON.stringify(p), copy);
});

test('R · CSV con punto y coma, una fila por tipo y comillas cuando hacen falta', () => {
  const csv = S.toCsv(run(F.base())).trim().split('\r\n');
  assert.match(csv[0], /^Marca;Clase;Ancho \(mm\)/);
  assert.equal(csv.length, 1 + run(F.base()).types.length);
  const inst = S.toCsv(run(F.base(), {mode: 'instance'}));
  assert.ok(inst.includes('Salón ↔ Exterior'));
});

test('R · aislamiento: el producto no carga el laboratorio (no está conectado)', () => {
  const product = [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))];
  for (const f of product) {
    const text = fs.readFileSync(f, 'utf8');
    assert.ok(!/psc-36|carpentry-schedule-core|RubikCarpentryScheduleLab/.test(text), `${path.relative(ROOT, f)} no debe referenciar el laboratorio`);
  }
});
