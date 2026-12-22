/* SCULPT PSC-37 · Proyectos de prueba sintéticos (sin datos reales; ningún fichero IFC de terceros).
 *   node labs/sculpt/psc-37/fixtures/build.cjs   → escribe los JSON y fixtures.js
 *  · vivienda: la de PSC-03 tal cual (puertas con y sin giro, corredera, hueco de paso, tabique nuevo y otro demolido).
 *  · curvo: la misma con el tabique del armario curvo y un murete inclinado en la parcela: se omiten y se dice.
 *  · nombres: estancias con apóstrofo y tildes, y una con nombre en chino (se muestra y se exporta por su uso). */
'use strict';
const fs = require('fs'), path = require('path');
const Core = require('../../../../js/project-core.js');
const Base = require('../../psc-03/fixtures/build.cjs');
function vivienda() { const p = Base.tal(); p.id = 'prj_psc37-vivienda'; p.name = 'Vivienda de prueba · IFC'; return p; }
function curvo() {
  const p = vivienda();
  p.schemaVersion = '2.0.0';   // muros curvos e inclinados son de la versión 2 del contrato (OP-07)
  p.walls.find(w => w.id === 'wal_armario').curve = {control: {x: 3300, y: 5100}};
  p.walls.push({id: 'wal_murete', start: {x: 10600, y: 0}, end: {x: 10600, y: 3000}, thicknessMm: 150, heightMm: 1000, heightEndMm: 600,
    structure: 'low', status: 'new', source: {method: 'manual', review: 'confirmed'}});
  Core.validate(p, {strict: true});
  return p;
}
function nombres() {
  const p = vivienda();
  p.rooms.find(r => r.id === 'rom_salon').name = "Habitación d'Àlex";
  p.rooms.find(r => r.id === 'rom_cocina').name = String.fromCodePoint(0x53a8, 0x623f);
  return p;
}
const ALL = {vivienda, curvo, nombres};
// Los caracteres chinos de los datos se escriben escapados (\uXXXX): ningún fichero del laboratorio los lleva en claro.
const ascii = s => s.replace(/[\u2E80-\uFFEF]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
function browserModule() {
  return `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc37Fixtures = ${ascii(JSON.stringify(Object.fromEntries(Object.entries(ALL).map(([k, f]) => [k, f()])), null, 1))};\n`;
}
if (require.main === module) {
  for (const [k, f] of Object.entries(ALL)) fs.writeFileSync(path.join(__dirname, `${k}.json`), ascii(JSON.stringify(f(), null, 2)) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {vivienda, curvo, nombres, ALL, browserModule};
