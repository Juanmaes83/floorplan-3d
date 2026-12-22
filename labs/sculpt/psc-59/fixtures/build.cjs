/* SCULPT PSC-59 · Proyectos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-59/fixtures/build.cjs   → escribe los JSON y fixtures.js
 * Parte de la vivienda amueblada de PSC-43 con UNA corrección: allí la corredera (3000–4600 mm del tabique
 * salón/dormitorio) quedaba cortada por el tabique del armario (x = 3600), algo imposible en obra. Aquí la corredera
 * va de 1000 a 2600 mm. */
'use strict';
const fs = require('fs'), path = require('path');
const Base = require('../../psc-43/fixtures/build.cjs');
function vivienda() {
  const p = Base.furnished();
  p.id = 'prj_psc59-vivienda';
  p.name = 'Vivienda de prueba · cotas motrices';
  p.openings.find(o => o.id === 'opn_corredera').offsetMm = 1000;
  return p;
}
// Una sola estancia rectangular: permite comparar con FloorPlanRoomLayout.resize, que hoy solo admite este caso.
function estudio() {
  const L = require('../../../../js/room-layout.js');
  const p = L.blank('Estudio de prueba');
  return L.create(p, {name: 'Estudio', width: 4000, depth: 3000, x: 1000, y: 1000}).project;
}
function browserModule() {
  return `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc59Fixtures = ${JSON.stringify({vivienda: vivienda()}, null, 1)};\n`;
}
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'vivienda.json'), JSON.stringify(vivienda(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {vivienda, estudio, browserModule};
