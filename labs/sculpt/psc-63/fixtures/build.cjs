/* SCULPT PSC-63 · Datos de prueba sintéticos (sin datos reales).
 *   node labs/sculpt/psc-63/fixtures/build.cjs   → escribe piso.json, colocaciones.json y fixtures.js
 *  · piso: el de PSC-58 (salón abierto), con la altura de cada mueble y objetos por colocar: televisor, espejo,
 *    lámpara colgante, jarrón y cuadro; y una lámpara «flotante» como la que dejaría un dato importado.
 *  · colocaciones: qué soporte pediría una persona y el resultado que debe dar. */
'use strict';
const fs = require('fs'), path = require('path');
const Psc58 = require('../../psc-58/fixtures/build.cjs');
const H = {obj_cama: 500, obj_armario: 2200, obj_banera: 550, obj_lavabo: 850, obj_cama2: 500, obj_sofa: 850, obj_mesa: 750, obj_encimera: 900};
const obj = (id, type, name, x, y, widthMm, depthMm, heightMm, roomId, extra = {}) => ({id, type, name, position: {x, y}, rotationDeg: 0, size: {widthMm, depthMm, heightMm}, roomId, ...extra});

function piso() {
  const p = Psc58.piso();
  p.id = 'prj_psc63-piso'; p.name = 'Piso de prueba · colocar sobre superficies';
  delete p.extensions; // por si el piso base vuelve a traer extensiones: este piso no las necesita
  for (const o of p.objects) o.size.heightMm = H[o.id];
  p.objects.push(
    obj('obj_mueble-tv', 'tvstand', 'Mueble de televisión', 4500, 5275, 1600, 450, 500, 'rom_salon'),
    obj('obj_tele', 'tv', 'Televisor', 6000, 7600, 1400, 60, 800, 'rom_salon'),
    obj('obj_espejo', 'mirror', 'Espejo', 5200, 2000, 600, 30, 800, 'rom_bano'),
    obj('obj_lampara', 'pendant', 'Lámpara colgante', 1000, 6000, 400, 400, 300, 'rom_salon'),
    obj('obj_lampara-pasillo', 'pendant', 'Lámpara del pasillo', 9000, 4400, 300, 300, 300, 'rom_pasillo'),
    obj('obj_jarron', 'vase', 'Jarrón', 1600, 6000, 200, 200, 300, 'rom_salon'),
    obj('obj_cuadro', 'painting', 'Cuadro', 2400, 6000, 900, 30, 500, 'rom_salon'),
    obj('obj_cuadro-sin-altura', 'painting', 'Lámina', 1000, 7000, 500, 20, undefined, 'rom_salon'),
    obj('obj_flotante', 'floorlamp', 'Lámpara de pie', 10500, 6000, 400, 400, 1600, 'rom_cocina', {elevationMm: 1500})
  );
  for (const o of p.objects) if (o.size.heightMm === undefined) delete o.size.heightMm;
  return p;
}

const COLOCACIONES = [
  {id: 'tele', titulo: 'Televisor en la pared, sobre su mueble', objectId: 'obj_tele', host: {kind: 'wall', wallId: 'wal_pasillo-s', alongMm: 4500, mountMm: 1000}, expect: 'ok'},
  {id: 'tele-baja', titulo: 'Televisor demasiado bajo', objectId: 'obj_tele', host: {kind: 'wall', wallId: 'wal_pasillo-s', alongMm: 4500, mountMm: 300}, expect: 'vertical_clash'},
  {id: 'espejo', titulo: 'Espejo en la pared del baño', objectId: 'obj_espejo', host: {kind: 'wall', wallId: 'wal_bano-dorm2', alongMm: 2400, mountMm: 1200}, expect: 'ok'},
  {id: 'espejo-alto', titulo: 'Espejo que no cabe en altura', objectId: 'obj_espejo', host: {kind: 'wall', wallId: 'wal_bano-dorm2', alongMm: 2400, mountMm: 2200}, expect: 'above_wall'},
  {id: 'cuadro-puerta', titulo: 'Cuadro delante de la puerta', objectId: 'obj_cuadro', host: {kind: 'wall', wallId: 'wal_pasillo-s', alongMm: 2450, mountMm: 1000}, expect: 'covers_opening'},
  {id: 'cuadro-sobre-puerta', titulo: 'Cuadro por encima de la puerta', objectId: 'obj_cuadro', host: {kind: 'wall', wallId: 'wal_pasillo-s', alongMm: 2450, mountMm: 2150}, expect: 'ok'},
  {id: 'cuadro-fuera', titulo: 'Cuadro que se sale del tramo', objectId: 'obj_cuadro', host: {kind: 'wall', wallId: 'wal_pasillo-s', alongMm: 7300, mountMm: 1500}, expect: 'off_wall'},
  {id: 'cuadro-muro-ajeno', titulo: 'Cuadro en un muro de otra estancia', objectId: 'obj_cuadro', host: {kind: 'wall', wallId: 'wal_dorm-bano', alongMm: 2000, mountMm: 1500}, expect: 'not_room_wall'},
  {id: 'lamina', titulo: 'Lámina sin altura', objectId: 'obj_cuadro-sin-altura', host: {kind: 'wall', wallId: 'wal_sur', alongMm: 11000, mountMm: 1500}, expect: 'height_unknown'},
  {id: 'lampara', titulo: 'Lámpara colgada sobre la mesa', objectId: 'obj_lampara', host: {kind: 'ceiling', dropMm: 700, at: {x: 5600, y: 6600}}, expect: 'ok'},
  {id: 'lampara-baja', titulo: 'Lámpara casi encima de la mesa', objectId: 'obj_lampara', host: {kind: 'ceiling', dropMm: 1400, at: {x: 5600, y: 6600}}, expect: 'low_clearance'},
  {id: 'lampara-pasillo', titulo: 'Lámpara del pasillo, por encima de las puertas', objectId: 'obj_lampara-pasillo', host: {kind: 'ceiling', dropMm: 300}, expect: 'ok'},
  {id: 'lampara-paso', titulo: 'Lámpara baja en el pasillo', objectId: 'obj_lampara-pasillo', host: {kind: 'ceiling', dropMm: 900}, expect: 'low_clearance'},
  {id: 'jarron', titulo: 'Jarrón sobre la mesa', objectId: 'obj_jarron', host: {kind: 'top', supportId: 'obj_mesa', at: {x: 5600, y: 6600}}, expect: 'ok'},
  {id: 'jarron-borde', titulo: 'Jarrón fuera de la mesa', objectId: 'obj_jarron', host: {kind: 'top', supportId: 'obj_mesa', at: {x: 6450, y: 6600}}, expect: 'off_support'},
  {id: 'jarron-sofa', titulo: 'Jarrón sobre el sofá', objectId: 'obj_jarron', host: {kind: 'top', supportId: 'obj_sofa', at: {x: 3600, y: 8350}}, expect: 'not_a_support'}
];

const browserModule = () => `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc63Fixtures = ${JSON.stringify({piso: piso(), colocaciones: COLOCACIONES})};\n`;
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'piso.json'), JSON.stringify(piso(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'colocaciones.json'), JSON.stringify(COLOCACIONES, null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {piso, COLOCACIONES, browserModule};
