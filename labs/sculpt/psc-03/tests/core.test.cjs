/* SCULPT PSC-03 · Pruebas de la detección de espacios (laboratorio, sin navegador).
 *   node --test labs/sculpt/psc-03/tests/core.test.cjs
 * D = principio del donante (room-graph.ts, space-detection.ts, structure-kernel.ts, room-zone-adoption.ts); R = propias. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..');
const Core = require(path.join(ROOT, 'js/project-core.js'));
const S = require('../src/space-core.js');
const F = require('../fixtures/build.cjs');
const Base = require('../../psc-05/fixtures/build.cjs');
const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const HAN = (...cp) => String.fromCodePoint(...cp);
const NAMES = Object.keys(F.ALL);
const st = r => Object.fromEntries(r.rooms.map(x => [x.roomId, x.status]));
const P = (...xy) => { const out = []; for (let i = 0; i < xy.length; i += 2) out.push({x: xy[i], y: xy[i + 1]}); return out; };
const all = (p, r, choices = {}) => S.apply(p, r, r.changes.map(c => c.id), choices);
// Un proyecto solo de muros, para probar la geometría.
function walls(list) {
  const p = F.tal();
  p.rooms = []; p.openings = []; p.objects = []; p.measurements = []; delete p.extensions;
  p.walls = list.map(([id, x1, y1, x2, y2, t = 100, structure = 'partition', status = 'existing']) =>
    ({id, start: {x: x1, y: y1}, end: {x: x2, y: y2}, thicknessMm: t, heightMm: 2700, structure, status, source: {method: 'manual', review: 'confirmed'}}));
  return p;
}

test('R · proyectos de prueba: válidos, fixtures.js coincide y solo difieren en lo declarado', () => {
  for (const k of NAMES) assert.doesNotThrow(() => Core.validate(F.ALL[k](), {strict: true}), k);
  assert.equal(fs.readFileSync(path.join(__dirname, '../fixtures/fixtures.js'), 'utf8'), F.browserModule());
  for (const k of NAMES) assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname, `../fixtures/${k}.json`), 'utf8')), F.ALL[k](), k);
  const base = Base.corregida(), tal = F.tal();
  assert.deepEqual({...tal, id: base.id, name: base.name}, base, '«tal» es la vivienda corregida de PSC-05');
  assert.ok(!CJK.test(JSON.stringify(NAMES.map(k => F.ALL[k]()))));
});

test('D · la red de muros da los espacios y cada uno se lleva a las caras de los muros (como RUBIK guarda la estancia)', () => {
  const r = S.detect(F.tal());
  assert.equal(r.spaces.length, 4);
  for (const s of r.spaces) assert.equal(s.areaM2.toFixed(2), '18.24');
  const salon = r.spaces.find(s => s.roomId === 'rom_salon');
  assert.deepEqual(salon.polygon, F.tal().rooms.find(x => x.id === 'rom_salon').polygon, 'exterior 300 → 150; tabique 100 → 50');
  assert.deepEqual(st(r), {rom_salon: 'matched', rom_cocina: 'matched', rom_comedor: 'matched', rom_dormitorio: 'matched'});
  assert.equal(r.changes.length, 0);
  assert.deepEqual(r.free.map(x => x.wallId), ['wal_armario'], 'el tabique del armario está suelto: no encierra nada');
  assert.equal(r.summary, '4 de 4 estancias coinciden con lo que encierran los muros.');
});

test('R · fase: «final» sin lo demolido, «actual» sin lo nuevo', () => {
  const p = F.cocinaAbierta();
  assert.equal(S.detect(p, {phase: 'actual'}).changes.length, 0, 'antes de la obra el tabique sigue');
  const fin = S.detect(p);
  assert.deepEqual(fin.changes.map(c => c.kind), ['merge']);
  assert.ok(S.detect(F.tal(), {phase: 'actual'}).free.some(x => x.wallId === 'wal_tabique-viejo'), 'el tabique demolido existe antes');
  assert.ok(!S.detect(F.tal(), {phase: 'actual'}).free.some(x => x.wallId === 'wal_armario'), 'el armario nuevo aún no');
  assert.throws(() => S.detect(p, {phase: 'luego'}), /Fase desconocida/);
});

test('D · partir: la estancia conserva id, nombre y acabados en la parte mayor; la otra hereda el suelo; los muebles la siguen', () => {
  const p = F.armario(), r = S.detect(p);
  assert.equal(r.changes.length, 1);
  const c = r.changes[0];
  assert.equal(c.kind, 'split'); assert.equal(c.roomId, 'rom_dormitorio'); assert.equal(c.preselected, true);
  assert.equal(c.after.areaM2.toFixed(2), '15.44'); assert.equal(c.born[0].areaM2.toFixed(2), '2.47');
  assert.equal(c.wallM2.toFixed(2), '0.33', 'lo que ocupa el muro nuevo se dice');
  assert.deepEqual(c.born[0].polygon, P(3650, 4050, 4950, 4050, 4950, 5950, 3650, 5950));
  assert.deepEqual(c.moved, [{objectId: 'obj_cajonera', from: 'rom_dormitorio', to: 'rom_dormitorio-1'}], 'la cama se queda');
  const a = S.apply(p, r, [c.id]);
  const d = a.project.rooms.find(x => x.id === 'rom_dormitorio'), n = a.project.rooms.find(x => x.id === 'rom_dormitorio-1');
  assert.equal(d.name, 'Dormitorio'); assert.equal(d.family, 'bedroom');
  assert.equal(n.floorMaterialId, d.floorMaterialId); assert.equal(n.countsTowardArea, d.countsTowardArea);
  assert.deepEqual(n.source, {method: 'suggested', review: 'unreviewed'});
  assert.equal(a.project.objects.find(o => o.id === 'obj_cajonera').roomId, 'rom_dormitorio-1');
  assert.equal(a.project.objects.find(o => o.id === 'obj_cama').roomId, 'rom_dormitorio');
  assert.deepEqual(Core.roomObjects(a.project, n).map(o => o.id), ['obj_cajonera'], 'el producto ya lo cuenta en su estancia');
});

test('D · unir: sobrevive la que más solapa; suelos distintos exigen elegir; los muebles ligados pasan a la que queda', () => {
  const p = F.cocinaAbierta(), r = S.detect(p), c = r.changes[0];
  assert.equal(c.roomId, 'rom_cocina'); assert.deepEqual(c.removed, ['rom_comedor']);
  assert.deepEqual(c.floorChoice, ['mat_tile', 'mat_tile-importado']);
  assert.equal(c.preselected, false, 'con suelos distintos no viene marcado');
  assert.equal(c.wallM2.toFixed(2), '0.48');
  assert.throws(() => S.apply(p, r, [c.id]), /elige qué suelo/);
  const a = S.apply(p, r, [c.id], {[c.id]: 'mat_tile-importado'});
  assert.deepEqual(a.project.rooms.map(x => x.id), ['rom_salon', 'rom_cocina', 'rom_dormitorio']);
  assert.equal(a.project.rooms[1].floorMaterialId, 'mat_tile-importado');
  assert.equal(a.project.objects.find(o => o.id === 'obj_mesa-comedor').roomId, 'rom_cocina');
});

test('R · un muro que casi cierra se dice, y la propuesta que provoca no viene marcada', () => {
  const r = S.detect(F.hueco());
  assert.deepEqual(r.gaps.map(g => [g.wallId, g.toWallId, g.gapMm]), [['wal_este-medio', 'wal_eje', 250]]);
  const merge = r.changes.find(c => c.kind === 'merge');
  assert.equal(merge.preselected, false);
  const same = F.hueco(); same.rooms.find(x => x.id === 'rom_comedor').floorMaterialId = 'mat_tile';
  assert.equal(S.detect(same).changes.find(c => c.kind === 'merge').preselected, false, 'aun con el mismo suelo, el hueco basta para no marcarla');
  assert.equal(S.detect((() => { const q = F.cocinaAbierta(); q.rooms.find(x => x.id === 'rom_comedor').floorMaterialId = 'mat_tile'; return q; })()).changes[0].preselected, true, 'sin hueco y con el mismo suelo, sí');
  assert.match(merge.text, /no llega a cerrar \(le faltan 250\smm\).*alarga el muro/);
  const reshape = r.changes.find(c => c.kind === 'reshape');
  assert.equal(reshape.roomId, 'rom_salon'); assert.equal(reshape.preselected, true, 'el salón no se confirmó: viene marcado');
  assert.equal(reshape.before.areaM2.toFixed(2), '20.00'); assert.equal(reshape.after.areaM2.toFixed(2), '18.24');
  assert.equal(reshape.deviationMm, 212);
  const near = walls([['a', 0, 0, 4000, 0], ['b', 4000, 0, 4000, 3000], ['c', 4000, 3000, 0, 3000], ['d', 0, 3000, 0, 15]]);
  assert.equal(S.detect(near).spaces.length, 1, 'a 15 mm (menos que el ajuste de 20 mm) se toca');
  const far = walls([['a', 0, 0, 4000, 0], ['b', 4000, 0, 4000, 3000], ['c', 4000, 3000, 0, 3000], ['d', 0, 3000, 0, 120]]);
  const rf = S.detect(far);
  assert.equal(rf.spaces.length, 0); assert.deepEqual(rf.gaps.map(g => g.gapMm), [120]);
});

test('D · regla de adopción: una forma confirmada por una persona se propone ajustar, pero no viene marcada', () => {
  const p = F.tal(), d = p.rooms.find(x => x.id === 'rom_dormitorio');
  d.polygon = P(0, 4000, 5000, 4000, 5000, 8000, 0, 8000);       // a ejes, confirmada
  const c = S.detect(p).changes[0];
  assert.equal(c.kind, 'reshape'); assert.equal(c.protected, true); assert.equal(c.preselected, false);
  assert.match(c.text, /la confirmó una persona/);
  // La que solo comparte una parte con su espacio no se adopta: queda «sin cerrar».
  const q = F.tal(); q.rooms.find(x => x.id === 'rom_dormitorio').polygon = P(150, 4050, 2000, 4050, 2000, 5000, 150, 5000);
  assert.equal(st(S.detect(q)).rom_dormitorio, 'open');
  assert.ok(!S.detect(q).changes.some(x => x.roomId === 'rom_dormitorio'));
});

test('R · plano importado sin estancias: se proponen todas, con su uso por lo que contienen y sin repetir nombres', () => {
  const p = F.importado(), r = S.detect(p);
  assert.deepEqual(r.changes.map(c => [c.kind, c.room.name, c.room.family]), [
    ['create', 'Salón', 'living'], ['create', 'Estancia', 'unspecified'], ['create', 'Dormitorio', 'bedroom'], ['create', 'Estancia 2', 'unspecified']]);
  assert.ok(r.changes.every(c => c.floorDefault === 'mat_wood' && c.preselected));
  assert.match(r.changes[0].text, /el primero del proyecto; cámbialo/);
  const a = all(p, r, {[r.changes[1].id]: 'mat_tile'});
  assert.equal(a.project.rooms[1].floorMaterialId, 'mat_tile');
  assert.throws(() => all(p, r, {[r.changes[1].id]: 'mat_pintura'}), /ese suelo no está/);
  const none = F.importado(); none.materials = none.materials.filter(m => m.category !== 'floor');
  assert.ok(S.detect(none).changes.every(c => !c.preselected));
});

test('R · aplicar y volver a detectar no propone nada (punto fijo) en todos los estados', () => {
  for (const k of NAMES) {
    const p = F.ALL[k](), r = S.detect(p), choices = {};
    for (const c of r.changes) if (c.floorChoice && c.kind === 'merge') choices[c.id] = c.floorChoice[0];
    const a = all(p, r, choices);
    assert.doesNotThrow(() => Core.validate(a.project, {strict: true}), k);
    assert.equal(S.detect(a.project).changes.length, 0, k);
    assert.equal(S.detect(a.project).open.length, 0, k);
  }
});

test('R · nunca escribe solo: detectar no cambia el proyecto; aplicar solo lo aceptado y sobre el mismo estado', () => {
  const p = F.hueco(), before = JSON.stringify(p), r = S.detect(p);
  assert.equal(JSON.stringify(p), before);
  const a = S.apply(p, r, [r.changes.find(c => c.kind === 'reshape').id]);
  assert.equal(JSON.stringify(p), before, 'aplicar devuelve una copia');
  assert.deepEqual(a.project.rooms.map(x => x.id), p.rooms.map(x => x.id), 'la unión no aceptada no se aplica');
  assert.deepEqual(S.apply(p, r, []).project, p);
  assert.throws(() => S.apply(p, r, ['cam-99']), /No hay ningún cambio/);
  const moved = Core.clone(p); moved.walls[0].end.x += 10;
  assert.throws(() => S.apply(moved, r, []), /cambiaron desde la propuesta/);
  const tied = Core.clone(p); tied.objects[0].roomId = 'rom_salon';
  assert.throws(() => S.apply(tied, r, []), /cambiaron/);
  for (const k of NAMES) { const q = F.ALL[k](), r2 = S.detect(q), choices = {};
    for (const c of r2.changes) if (c.kind === 'merge' && c.floorChoice) choices[c.id] = c.floorChoice[0];
    const out = all(q, r2, choices).project;
    for (const room of q.rooms) { const o = out.rooms.find(x => x.id === room.id); if (o) assert.equal(o.name, room.name, 'ningún nombre se cambia'); } }
});

test('R · geometría: L, cruce que sobresale, grosores distintos en una línea, solapes, muros curvos, bajos e islas', () => {
  const L = walls([['a', 0, 0, 6000, 0, 200], ['b', 6000, 0, 6000, 3000, 200], ['c', 6000, 3000, 3000, 3000, 200],
    ['d', 3000, 3000, 3000, 6000, 200], ['e', 3000, 6000, 0, 6000, 200], ['f', 0, 6000, 0, 0, 200]]);
  assert.deepEqual(S.detect(L).changes[0].polygon, P(100, 100, 5900, 100, 5900, 2900, 2900, 2900, 2900, 5900, 100, 5900));
  assert.equal(S._geo.overlap(P(0, 0, 6, 0, 6, 3, 3, 3, 3, 6, 0, 6), P(0, 0, 6, 0, 6, 3, 3, 3, 3, 6, 0, 6)), 27, 'solape exacto de una L');
  assert.equal(S._geo.overlap(P(0, 0, 6, 0, 6, 3, 3, 3, 3, 6, 0, 6), P(2, 2, 5, 2, 5, 5, 2, 5)), 5, 'L contra cuadrado: 3 arriba + 2 abajo');
  const over = walls([['a', -300, 0, 4000, 0], ['b', 4000, 0, 4000, 3000], ['c', 4000, 3000, 0, 3000], ['d', 0, 3000, 0, 0]]);
  const ro = S.detect(over);
  assert.equal(ro.spaces.length, 1);
  assert.deepEqual(ro.free, [{wallId: 'a', looseMm: 300, whole: false}], 'el tramo que sobresale queda suelto');
  const step = walls([['a1', 0, 0, 2000, 0, 300], ['a2', 2000, 0, 4000, 0, 100], ['b', 4000, 0, 4000, 3000], ['c', 4000, 3000, 0, 3000], ['d', 0, 3000, 0, 0]]);
  assert.deepEqual(S.detect(step).changes[0].polygon, P(2000, 50, 3950, 50, 3950, 2950, 50, 2950, 50, 150, 2000, 150), 'un escalón donde cambia el grosor');
  const dup = walls([['a', 0, 0, 4000, 0], ['a-bis', 1000, 0, 3000, 0], ['b', 4000, 0, 4000, 3000], ['c', 4000, 3000, 0, 3000], ['d', 0, 3000, 0, 0]]);
  assert.deepEqual(S.detect(dup).overlaps, [['a', 'a-bis']]); assert.equal(S.detect(dup).spaces.length, 1);
  const curved = F.tal(); curved.walls.find(w => w.id === 'wal_este').curve = {control: {x: 10600, y: 4000}};
  const rc = S.detect(curved);
  assert.deepEqual(rc.skipped.curved, ['wal_este']);
  assert.ok(rc.notHandled.some(n => n.what === 'Muros curvos'));
  assert.equal(st(rc).rom_cocina, 'open');
  const low = F.tal(); low.walls.find(w => w.id === 'wal_este-medio').structure = 'low';
  assert.deepEqual(S.detect(low).changes.map(c => c.kind), ['merge'], 'un muro bajo no cierra');
  const isl = F.tal();
  isl.walls.push(...walls([['p1', 2000, 1000, 2600, 1000], ['p2', 2600, 1000, 2600, 1600], ['p3', 2600, 1600, 2000, 1600], ['p4', 2000, 1600, 2000, 1000]]).walls);
  const ri = S.detect(isl);
  assert.equal(st(ri).rom_salon, 'island'); assert.ok(ri.notHandled.some(n => /isla/.test(n.what)));
  assert.ok(!ri.changes.some(c => c.roomId === 'rom_salon'), 'no se toca');
  const shed = walls([['a', 0, 0, 3000, 0], ['b', 3000, 0, 3000, 3000], ['c', 3000, 3000, 0, 3000], ['d', 0, 3000, 0, 0],
    ['link', 3000, 1500, 6000, 1500], ['e', 6000, 0, 9000, 0], ['f', 9000, 0, 9000, 3000], ['g', 9000, 3000, 6000, 3000], ['h', 6000, 3000, 6000, 0]]);
  const rs = S.detect(shed);
  assert.equal(rs.spaces.length, 2); assert.ok(rs.free.some(x => x.wallId === 'link' && x.whole), 'un muro puente no encierra');
  const tiny = walls([['a', 0, 0, 4000, 0], ['b', 4000, 0, 4000, 3000], ['c', 4000, 3000, 0, 3000], ['d', 0, 3000, 0, 0], ['e', 3400, 0, 3400, 600], ['f', 3400, 600, 4000, 600]]);
  const rt = S.detect(tiny);
  assert.equal(rt.changes.length, 1, 'el patinillo de 0,25 m² no se propone');
  assert.ok(rt.notHandled.some(n => n.what === 'Huecos pequeños'));
});

test('R · lados de los muros: lo declarado frente a lo que encierran (solo informa)', () => {
  const p = F.tal();
  p.walls.find(w => w.id === 'wal_eje').structure = 'exterior';
  p.walls.find(w => w.id === 'wal_norte').structure = 'partition';
  assert.deepEqual(S.detect(p).sideNotes, [{wallId: 'wal_norte', note: 'partition-outside'}, {wallId: 'wal_eje', note: 'exterior-inside'}]);
  assert.deepEqual(S.detect(F.tal()).sideNotes, []);
});

test('R · nombres visibles: nunca chino ni ids', () => {
  const p = F.armario();
  p.rooms.find(x => x.id === 'rom_dormitorio').name = HAN(0x5367, 0x5ba4);
  p.objects.find(o => o.id === 'obj_cajonera').name = HAN(0x67dc, 0x5b50);
  const r = S.detect(p), text = JSON.stringify([r.summary, r.changes.map(c => c.text), r.notHandled]);
  assert.ok(!CJK.test(text)); assert.ok(!/rom_|obj_|wal_|mat_/.test(r.changes.map(c => c.text).join(' ')));
  assert.match(r.changes[0].text, /«Dormitorio»/); assert.match(r.changes[0].text, /«Mueble» pasa a «Estancia»/);
});

test('R · aislamiento: el producto no carga el laboratorio', () => {
  for (const f of [path.join(ROOT, 'index.html'), ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js|cjs)$/.test(f)).map(f => path.join(ROOT, 'js', f))])
    assert.ok(!/psc-03|space-core|RubikSpaceLab/.test(fs.readFileSync(f, 'utf8')), path.relative(ROOT, f));
});
