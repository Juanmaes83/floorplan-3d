/* SCULPT PSC-78 · Proyecto de prueba sintético (sin datos reales).
 *   node labs/sculpt/psc-78/fixtures/build.cjs   → escribe obra.json y fixtures.js
 * Parte de la vivienda de PSC-59 y le da lo que una lista de materiales tiene que saber leer:
 *  · suelos distintos por estancia, pintura en tabiques y mortero en un muro exterior (el contrato pone el material
 *    del muro en sus DOS caras, así que también aparece dentro del salón y la cocina);
 *  · un material de peto (roofParapet), que hoy no ve rubik-materiales.json;
 *  · dos materiales iguales con distinto nombre y orden de claves (duplicado), y uno declarado sin uso;
 *  · un aparador vinculado a un producto del catálogo sintético de piloto (CAT-03) y un vínculo huérfano. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../../..');
const Base = require('../../psc-59/fixtures/build.cjs');
const Catalog = require(path.join(ROOT, 'js/catalog-product-core.js'));
const Placement = require(path.join(ROOT, 'js/catalog-placement-core.js'));
const AT = '2026-12-22T10:00:00.000Z';

function pilotCatalog() {
  const pilot = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/cat-ia/fixtures/pilot-collection.json'), 'utf8'));
  return Catalog.importCollection(Catalog.createCatalog({catalogId: 'piloto-sintetico-qa', studioId: 'local', at: AT}), pilot, {today: '2026-11-14', at: AT}).catalog;
}

function obra() {
  const p = Base.vivienda();
  p.id = 'prj_psc78-vivienda';
  p.name = 'Vivienda de prueba · lista de materiales';
  p.schemaVersion = '1.12.0';
  p.materials = [
    {id: 'mat_wood', name: 'Tarima de roble', category: 'floor', appearance: {color: '#b08a5a'}},
    {id: 'mat_tile', name: 'Porcelánico gris claro', category: 'floor', appearance: {color: '#d9d4c7', repeatMm: {x: 600, y: 600}}},
    {id: 'mat_tile-importado', name: 'Porcelánico gris (importado)', category: 'floor', appearance: {repeatMm: {y: 600, x: 600}, color: '#D9D4C7'}},
    {id: 'mat_marmol', name: 'Mármol blanco', category: 'floor', appearance: {color: '#ecebe6'}},
    {id: 'mat_pintura', name: 'Pintura plástica blanca mate', category: 'wall', appearance: {color: '#f2f0ea'}},
    {id: 'mat_mortero', name: 'Mortero monocapa', category: 'wall', appearance: {color: '#d8cdb8'}}
  ];
  const floor = {rom_salon: 'mat_wood', rom_dormitorio: 'mat_wood', rom_cocina: 'mat_tile', rom_comedor: 'mat_tile-importado'};
  for (const r of p.rooms) r.floorMaterialId = floor[r.id];
  const wall = {'wal_eje': 'mat_pintura', 'wal_oeste-medio': 'mat_pintura', 'wal_este-medio': 'mat_pintura', 'wal_armario': 'mat_pintura', 'wal_norte': 'mat_mortero'};
  for (const w of p.walls) if (wall[w.id]) w.surfaceMaterialId = wall[w.id];
  p.roofParapet = {enabled: true, heightMm: 1000, materialId: 'mat_pintura'};

  const catalog = pilotCatalog();
  const product = catalog.products.find(x => x.sku === 'QA-LUMEN-160-NG');
  const plan = {representation: 'generic-volume', fallbackReason: 'model-not-validated', asset: null};
  p.objects.push({id: 'obj_aparador', type: 'dresser', name: `${product.displayName} · volumen genérico`,
    position: {x: 7000, y: 7600}, rotationDeg: 0,
    size: {widthMm: product.dimensionsMm.width, depthMm: product.dimensionsMm.depth, heightMm: product.dimensionsMm.height}});
  Placement.attach(p, 'obj_aparador', Placement.linkOf(catalog, product, plan, AT));
  const lamp = catalog.products.find(x => x.sku === 'QA-ORBE-40-AM');
  // El objeto de este vínculo ya no existe (se borró la lámpara): el vínculo queda huérfano.
  p.extensions['x-cat03-catalog-link'].links['obj_lampara-retirada'] = Placement.linkOf(catalog, lamp, plan, AT);
  p.updatedAt = AT;
  return p;
}
function browserModule() {
  return `/* Generado por build.cjs: no editar a mano. */\nwindow.RubikPsc78Fixtures = ${JSON.stringify({obra: obra()}, null, 1)};\n`;
}
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'obra.json'), JSON.stringify(obra(), null, 2) + '\n');
  fs.writeFileSync(path.join(__dirname, 'fixtures.js'), browserModule());
  console.log('ok');
}
module.exports = {obra, pilotCatalog, browserModule};
