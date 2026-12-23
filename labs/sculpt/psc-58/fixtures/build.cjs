/* SCULPT PSC-58 · Datos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-58/fixtures/build.cjs   → escribe piso.json, divisiones.json y fixtures.js
 *  · piso: el de PSC-57 (12 × 9 m, pasillo de lado a lado), con el salón abierto como «Salón».
 *  · divisiones: la línea que trazaría una persona, si es separador o tabique, y el resultado que debe dar. */
'use strict';
const fs = require('fs'), path = require('path');
const Psc57 = require('../../psc-57/fixtures/build.cjs');

function piso() {
  const p = Psc57.piso();
  p.id = 'prj_psc58-piso'; p.name = 'Piso de prueba · dividir estancias';
  p.rooms.find(r => r.id === 'rom_salon').name = 'Salón';
  return p;
}

const L = (x0, y0, x1, y1) => ({from: {x: x0, y: y0}, to: {x: x1, y: y1}});
const DIVISIONES = [
  {id: 'comedor', titulo: 'Separar el comedor del salón, sin muro', roomId: 'rom_salon', ...L(4750, 5050, 4750, 8850), mode: 'separator', name: 'Comedor', family: 'dining', expect: 'ok'},
  {id: 'sofa-a-caballo', titulo: 'Separador que pasa por el sofá', roomId: 'rom_salon', ...L(4500, 5050, 4500, 8850), mode: 'separator', name: 'Comedor', family: 'dining', expect: 'ok'},
  {id: 'diagonal', titulo: 'Separador en diagonal', roomId: 'rom_salon', ...L(150, 5050, 7450, 8850), mode: 'separator', name: 'Rincón de lectura', family: 'living', expect: 'ok'},
  {id: 'tabique-comedor', titulo: 'Tabique entre salón y comedor', roomId: 'rom_salon', ...L(4750, 5050, 4750, 8850), mode: 'wall', name: 'Comedor', family: 'dining', expect: 'ok'},
  {id: 'vestidor', titulo: 'Vestidor en el Dormitorio 2', roomId: 'rom_dorm2', ...L(10000, 150, 10000, 3750), mode: 'wall', name: 'Vestidor', family: 'storage', expect: 'ok'},
  {id: 'tabique-ventana', titulo: 'Tabique que acaba en la ventana', roomId: 'rom_salon', ...L(4500, 5050, 4500, 8850), mode: 'wall', name: 'Comedor', family: 'dining', expect: 'wall_meets_opening'},
  {id: 'tabique-sofa', titulo: 'Tabique que atraviesa el sofá', roomId: 'rom_salon', ...L(4650, 5050, 4650, 8850), mode: 'wall', name: 'Comedor', family: 'dining', expect: 'furniture_in_the_way'},
  {id: 'tabique-puerta', titulo: 'Tabique en el pasillo, en una puerta', roomId: 'rom_pasillo', ...L(9500, 3850, 9500, 4950), mode: 'wall', name: 'Recibidor', family: 'hallway', expect: 'wall_meets_opening'},
  {id: 'tabique-oblicuo', titulo: 'Tabique en diagonal', roomId: 'rom_salon', ...L(150, 5050, 7450, 8850), mode: 'wall', name: 'Comedor', family: 'dining', expect: 'oblique_cut'},
  {id: 'zona-pequena', titulo: 'Zona de 45 cm', roomId: 'rom_salon', ...L(600, 5050, 600, 8850), mode: 'separator', name: 'Rincón', family: 'living', expect: 'part_too_small'},
  {id: 'fuera', titulo: 'Línea que se sale de la estancia', roomId: 'rom_salon', ...L(4750, 5050, 4750, 9500), mode: 'separator', name: 'Comedor', family: 'dining', expect: 'not_on_boundary'}
];

const browserModule = () => `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc58Fixtures = ${JSON.stringify({piso: piso(), divisiones: DIVISIONES})};\n`;
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'piso.json'), JSON.stringify(piso(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'divisiones.json'), JSON.stringify(DIVISIONES, null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {piso, DIVISIONES, browserModule};
