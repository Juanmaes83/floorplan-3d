'use strict';
// Proyectos de prueba de la tanda 1 (PSC-05, PSC-78, PSC-36), generados en los laboratorios de las piedras
// (rama claude/sculpt-datos-prueba, labs/sculpt/psc-*/fixtures) y copiados tal cual. Cada llamada devuelve una copia.
const fs = require('fs'), path = require('path');
const load = name => () => JSON.parse(fs.readFileSync(path.join(__dirname, name + '.json'), 'utf8'));
module.exports = {
  asistente: load('asistente'), corregida: load('corregida'), invalida: load('invalida'), tal: load('tal'),
  obra: load('obra'), vivienda: load('vivienda'), base: load('vivienda-base'), insertion: load('vivienda-insercion')
};
