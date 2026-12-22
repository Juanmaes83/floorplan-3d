#!/usr/bin/env node
/* SCULPT PSC-43 · Vivienda de laboratorio: la de PSC-36 con muebles y un segundo suelo (FloorPlanProjectV1 válido).
 *   node labs/sculpt/psc-43/fixtures/build.cjs   → escribe vivienda-amueblada.json y fixtures.js */
'use strict';
const fs = require('fs'), path = require('path');
const Base = require('../../psc-36/fixtures/build.cjs');

function furnished() {
  const p = Base.base();
  p.id = 'prj_psc43-vivienda-amueblada';
  p.name = 'Vivienda amueblada de laboratorio PSC-43';
  p.materials.push({id: 'mat_tile', name: 'Baldosa clara', category: 'floor', appearance: {color: '#d9d4c7'}});
  const obj = (id, type, name, x, y, w, d, rot = 0) => ({id, type, name, position: {x, y}, rotationDeg: rot, size: {widthMm: w, depthMm: d}});
  p.objects = [
    obj('obj_sofa', 'sofa', 'Sofá', 2300, 2900, 2000, 900),
    obj('obj_mesa-centro', 'table', 'Mesa de centro', 2300, 1900, 1000, 600),
    obj('obj_mesa-comedor', 'table', 'Mesa de comedor', 7500, 6000, 1600, 900),
    obj('obj_cama', 'bed', 'Cama', 1700, 6500, 1500, 2000, 90)
  ];
  return p;
}

function browserModule() { return '/* Generado por fixtures/build.cjs: no editar a mano. */\nwindow.RubikPsc43Fixtures = ' + JSON.stringify({amueblada: furnished()}) + ';\n'; }

if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'vivienda-amueblada.json'), JSON.stringify(furnished(), null, 1) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('fixtures →', __dirname);
}
module.exports = {furnished, browserModule};
