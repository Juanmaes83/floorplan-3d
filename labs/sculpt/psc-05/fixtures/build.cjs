/* SCULPT PSC-05 · Proyectos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-05/fixtures/build.cjs   → escribe los JSON y fixtures.js
 * Cuatro momentos de la misma vivienda, para verificar y comparar:
 *  · tal: la vivienda de PSC-78 como se publicó al principio. El verificador encontró en ella un error que se coló
 *    al hacer PSC-78: la puerta de entrada choca con el aparador al abrir unos 2°. PSC-78 ya está corregido
 *    (23/12/2026); aquí se reproduce el aparador en su sitio original (x = 7000) para seguir comprobando el hallazgo.
 *  · corregida: el aparador fuera del barrido de la puerta (x = 5900), como está hoy en PSC-78.
 *  · asistente: sobre la corregida, cambios de prueba como los que podría proponer un asistente: se quitan la puerta
 *    salón–cocina y el hueco cocina–comedor (la cocina queda sin acceso), la puerta del armario baja a 600 mm y el sofá
 *    se mete en el tabique.
 *  · invalida: una estancia apunta a un material que no existe (el validador estricto la rechaza). */
'use strict';
const fs = require('fs'), path = require('path');
const Base = require('../../psc-78/fixtures/build.cjs');
const copy = v => JSON.parse(JSON.stringify(v));
function tal() {
  const p = Base.obra(); p.id = 'prj_psc05-vivienda'; p.name = 'Vivienda de prueba · verificación';
  p.objects.find(o => o.id === 'obj_aparador').position.x = 7000; // el sitio original, dentro del barrido de la puerta
  return p;
}
function corregida() { const p = tal(); p.objects.find(o => o.id === 'obj_aparador').position.x = 5900; return p; }
function asistente() {
  const p = corregida();
  p.openings = p.openings.filter(o => !['opn_p-salon-cocina', 'opn_hueco-paso'].includes(o.id));
  p.openings.find(o => o.id === 'opn_p-armario').widthMm = 600;
  p.objects.find(o => o.id === 'obj_sofa').position.y = 3700;
  return p;
}
function invalida() { const p = corregida(); p.rooms[1].floorMaterialId = 'mat_borrado'; return p; }
const ALL = {tal, corregida, asistente, invalida};
function browserModule() {
  return `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc05Fixtures = ${JSON.stringify(Object.fromEntries(Object.entries(ALL).map(([k, f]) => [k, f()])), null, 1)};\n`;
}
if (require.main === module) {
  for (const [k, f] of Object.entries(ALL)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(f(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {...ALL, copy, browserModule};
