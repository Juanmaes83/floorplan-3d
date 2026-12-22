/* SCULPT PSC-50 · Resultados de los casos contra api/ (Node), para la página y como evidencia.
 *   node labs/sculpt/psc-50/fixtures/build.cjs   → escribe api-results.json y api-results.js
 * No hay datos reales: entorno, códigos y almacén son inventados. */
'use strict';
const fs = require('fs'), path = require('path');
const {cases} = require('../src/api-cases.cjs');
async function results() { const log = console.log; console.log = () => {}; try { return await cases(); } finally { console.log = log; } }
const browserModule = r => `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc50Api = ${JSON.stringify(r, null, 1)};\n`;
if (require.main === module) results().then(r => {
  fs.writeFileSync(path.join(__dirname, 'api-results.json'), JSON.stringify(r, null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'api-results.js'), browserModule(r));
  console.log('ok', r.length, 'casos');
});
module.exports = {results, browserModule};
