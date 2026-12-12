// SCULPT «Material board → Render» · transporte opcional de UV y mapas en OP-10 (js/scene-capture-core.js, textures: true).
// node --test tests/sculpt-material-render.test.mjs
// Escena sintética (tests/fixtures/sculpt-material/escena-sintetica.mjs): suelo 4 × 3 m, UV en metros, tablero de 0,6 m.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import * as THREE from '../vendor/three/build/three.module.js';
import { escena } from './fixtures/sculpt-material/escena-sintetica.mjs';
const require = createRequire(import.meta.url);
const C = require('../js/scene-capture-core.js');
const PREVIA = new URL('./fixtures/sculpt-material/escena-version-anterior.glb', import.meta.url);
const PREVIA_SHA = 'f7b85f6ca4773f1e4c010a3fc7dd0fb077801dd2e03a14a534519c775eac6689';
const sha = b => createHash('sha256').update(b).digest('hex');
const cap = (root, o = {}) => C.capture(root, { unitsToMetres: 1, scope: 'qa', ...o });

// PNG RGBA mínimo (sin filtros) para que las pruebas no dependan de un lienzo; el navegador usa canvas.toBlob.
function png(width, height, rgba) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height); for (let y = 0; y < height; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const imagesOf = doc => new Map((doc.texturesTransport?.textures || []).map(t => [t.id, png(t.width, t.height, t.source.image.data)]));
function readGLB(bytes) {
  const b = Buffer.from(bytes), jl = b.readUInt32LE(12), gltf = JSON.parse(b.subarray(20, 20 + jl).toString()), bin = b.subarray(28 + jl);
  const view = i => { const v = gltf.bufferViews[i]; return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); };
  const floats = a => { const acc = gltf.accessors[a], v = view(acc.bufferView); return new Float32Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)); };
  return { gltf, view, floats };
}
const floorOf = g => { const m = g.gltf.meshes.find(x => g.gltf.materials[x.primitives[0].material].extras.rubik_has_map); return { prim: m.primitives[0], mat: g.gltf.materials[m.primitives[0].material] }; };
const variante = (tono, o) => { const d = cap(escena(tono, o), { textures: true }); return { doc: d, glb: C.toGLB(d, { textures: true, images: imagesOf(d) }) }; };
const ROBLE = [220, 192, 154], NOGAL = [165, 124, 86]; // tonos de plank('wood') y plank('walnut') en index.html

test('sin la opción, la captura y el GLB son byte a byte los de la versión anterior (fijación 1.0.0)', () => {
  const previa = readFileSync(PREVIA); assert.equal(sha(previa), PREVIA_SHA, 'la fijación no ha cambiado');
  assert.equal(sha(C.toGLB(cap(escena()))), PREVIA_SHA);
  const d = cap(escena()); assert.equal(d.texturesTransport, undefined); assert.ok(d.meshes.every(m => !m.uvs && !m.material.map));
});

test('la versión anterior sigue legible: geometría, materiales y extras de OP-10 sin mapas ni UV', () => {
  const g = readGLB(readFileSync(PREVIA)), { prim, mat } = floorOf(g);
  assert.equal(g.gltf.asset.version, '2.0'); assert.equal(g.gltf.textures, undefined); assert.equal(prim.attributes.TEXCOORD_0, undefined);
  assert.equal(mat.extras.rubik_has_map, true, 'la 1.0.0 solo decía que había mapa'); assert.equal(mat.pbrMetallicRoughness.baseColorTexture, undefined);
  assert.equal(g.gltf.scenes[0].extras.rubik_textures, undefined);
  // El lector nuevo no exige nada de la 1.1: abrir la anterior da la misma geometría que la actual.
  const actual = readGLB(variante(ROBLE).glb), fa = floorOf(actual).prim;
  assert.deepEqual([...g.floats(prim.attributes.POSITION)], [...actual.floats(fa.attributes.POSITION)]);
});

test('UV y mapa llegan al GLB: TEXCOORD_0 por vértice, PNG incrustado, sRGB, repetición en metros', () => {
  const { doc, glb } = variante(ROBLE), g = readGLB(glb), { prim, mat } = floorOf(g);
  const tt = doc.texturesTransport; assert.equal(tt.version, C.TEXTURES_VERSION); assert.equal(tt.textures.length, 1);
  assert.deepEqual({ ...tt.textures[0] }, { id: 'tex0', name: 'tablero-qa', width: 2, height: 2, flipY: false, colorSpace: 'srgb', wrap: ['repeat', 'repeat'], repeat: [1.666667, 1.666667], offset: [0, 0], rotation: 0 });
  assert.ok(!JSON.stringify(tt.textures).includes('source') && C.toJSON(doc).length < 20000, 'la imagen no se serializa en el documento');
  const pos = g.gltf.accessors[prim.attributes.POSITION], uv = g.gltf.accessors[prim.attributes.TEXCOORD_0];
  assert.equal(uv.type, 'VEC2'); assert.equal(uv.componentType, 5126); assert.equal(uv.count, pos.count);
  assert.deepEqual(mat.pbrMetallicRoughness.baseColorTexture, { index: 0, texCoord: 0 });
  assert.equal(mat.extras.rubik_map, 'tex0'); assert.deepEqual(mat.extras.rubik_map_tile_m, [0.6, 0.6]);
  const img = g.gltf.images[g.gltf.textures[0].source]; assert.equal(img.mimeType, 'image/png');
  assert.equal(Buffer.from(g.view(img.bufferView).subarray(0, 4)).toString('hex'), '89504e47');
  assert.deepEqual(g.gltf.samplers[0], { magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 });
  assert.deepEqual(JSON.parse(g.gltf.scenes[0].extras.rubik_textures), { version: C.TEXTURES_VERSION, written: 1, omitted: {} });
  // Las UV llevan ya la repetición: 4 m de suelo son 4 / 0,6 ≈ 6,67 tableros.
  const u = g.floats(prim.attributes.TEXCOORD_0), us = [...u].filter((_, i) => i % 2 === 0);
  assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - 4 / 0.6) < 1e-4);
  // Solo el suelo tiene mapa: muro y mueble siguen como en 1.0.0, sin UV.
  for (const m of g.gltf.meshes) if (m !== g.gltf.meshes.find(x => x.primitives[0] === prim)) assert.equal(m.primitives[0].attributes.TEXCOORD_0, undefined);
});

test('roble frente a nogal: misma geometría, cámara, escala y UV; solo cambia la imagen, y se distingue al reabrir', () => {
  const a = variante(ROBLE), b = variante(NOGAL), ga = readGLB(a.glb), gb = readGLB(b.glb), fa = floorOf(ga), fb = floorOf(gb);
  assert.deepEqual([...ga.floats(fa.prim.attributes.POSITION)], [...gb.floats(fb.prim.attributes.POSITION)]);
  assert.deepEqual([...ga.floats(fa.prim.attributes.TEXCOORD_0)], [...gb.floats(fb.prim.attributes.TEXCOORD_0)]);
  assert.deepEqual(fa.mat.extras.rubik_map_tile_m, fb.mat.extras.rubik_map_tile_m);
  assert.deepEqual(a.doc.view, b.doc.view); assert.deepEqual(a.doc.stats, b.doc.stats);
  const ia = ga.view(ga.gltf.images[0].bufferView), ib = gb.view(gb.gltf.images[0].bufferView);
  assert.notEqual(sha(ia), sha(ib), 'la variante se distingue por su mapa');
  assert.notEqual(sha(a.glb), sha(b.glb));
  assert.equal(sha(variante(ROBLE).glb), sha(a.glb), 'determinista');
});

test('regresión · si el mapa desaparece, el GLB lo dice (sin-imagen) y conserva el color', () => {
  const d = cap(escena(ROBLE), { textures: true }), g = readGLB(C.toGLB(d, { textures: true, images: new Map() })), { prim, mat } = floorOf(g);
  assert.equal(mat.pbrMetallicRoughness.baseColorTexture, undefined); assert.equal(mat.extras.rubik_map_omitted, 'sin-imagen');
  assert.equal(g.gltf.textures, undefined); assert.ok(prim.attributes.TEXCOORD_0 !== undefined, 'las UV viajan igual');
  assert.deepEqual(JSON.parse(g.gltf.scenes[0].extras.rubik_textures).omitted, { 'sin-imagen': 1 });
  // Un PNG falso (no empieza por la firma) cuenta como ausente.
  const fake = new Map([['tex0', new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9])]]);
  assert.equal(floorOf(readGLB(C.toGLB(d, { textures: true, images: fake }))).mat.extras.rubik_map_omitted, 'sin-imagen');
});

test('regresión · un cambio de escala del tablero se detecta en el manifiesto (rubik_map_tile_m)', () => {
  const base = floorOf(readGLB(variante(ROBLE).glb)).mat.extras.rubik_map_tile_m, otra = floorOf(readGLB(variante(ROBLE, { tile: 0.9 }).glb)).mat.extras.rubik_map_tile_m;
  assert.deepEqual(base, [0.6, 0.6]); assert.deepEqual(otra, [0.9, 0.9]);
});

test('regresión · un mapa lineal no se mezcla como baseColor sRGB (espacio-color)', () => {
  const d = cap(escena(ROBLE, { colorSpace: THREE.LinearSRGBColorSpace }), { textures: true });
  assert.equal(d.texturesTransport.textures[0].colorSpace, 'srgb-linear');
  const { mat } = floorOf(readGLB(C.toGLB(d, { textures: true, images: imagesOf(d) })));
  assert.equal(mat.pbrMetallicRoughness.baseColorTexture, undefined); assert.equal(mat.extras.rubik_map_omitted, 'espacio-color');
});

test('una malla con mapa pero sin UV queda declarada (sin-uv) y no inventa coordenadas', () => {
  const root = escena(ROBLE); root.children[0].geometry.deleteAttribute('uv');
  const d = cap(root, { textures: true }), floor = d.meshes.find(m => m.material.map);
  assert.deepEqual(floor.material.map, { texture: 'tex0', uv: false, colorSpace: 'srgb', omitted: 'sin-uv' }); assert.equal(floor.uvs, undefined);
  const { prim, mat } = floorOf(readGLB(C.toGLB(d, { textures: true, images: imagesOf(d) })));
  assert.equal(prim.attributes.TEXCOORD_0, undefined); assert.equal(mat.extras.rubik_map_omitted, 'sin-uv');
});

test('tileMetres mide la repetición en la malla (independiente de cómo se generen las UV)', () => {
  const v = [[0, 0, 0], [1.2, 0, 0], [0, 0, 1.2]], uv = [[0, 0], [2, 0], [0, 2]];
  assert.deepEqual(C.tileMetres(v, uv, [[0, 1, 2]]), [0.6, 0.6]); assert.equal(C.tileMetres(v, [[0, 0], [0, 0], [0, 0]], [[0, 1, 2]]), null);
  // Tablón 1,8 × 0,36 m (repeat de floorMat 'wood'): la misma medida en un triángulo alargado y en uno girado.
  const plank = (a, b) => C.tileMetres([[0, 0, 0], a, b], [[0, 0], [a[0] / 1.8, a[2] / 0.36], [b[0] / 1.8, b[2] / 0.36]], [[0, 1, 2]]);
  assert.deepEqual(plank([5, 0, 0], [0, 0, 0.4]), [1.8, 0.36]); assert.deepEqual(plank([1, 0, 1], [-2, 0, 3]), [1.8, 0.36]);
});

test('ZIP de la versión anterior: se abre, su GLB 1.0.0 se describe como «solo color» y no se confunde con una variante', async () => {
  const P = require('../js/project-package.js'), any = name => name;
  const previa = new Uint8Array(readFileSync(PREVIA)), manifest = new TextEncoder().encode(JSON.stringify({ format: 'rubik-sota.scene-delivery', scene: { version: '1.0.0' } }));
  const zip = P.zip(new Map([['scene.glb', previa], ['manifest.json', manifest]]), { check: any });
  const files = await P.unzip(await zip.arrayBuffer(), { check: any, required: 'scene.glb', jsonNames: [] });
  const glb = files.get('scene.glb'), bytes = glb instanceof Uint8Array ? glb : new Uint8Array(await new Response(glb).arrayBuffer());
  assert.equal(sha(bytes), PREVIA_SHA, 'el GLB sale del ZIP intacto');
  const d = C.describeTextures(bytes), floor = d.meshes.find(m => m.hasMap);
  assert.equal(d.transport, null); assert.equal(d.images.length, 0); assert.match(d.generator, /scene-capture 1\.0\.0/);
  assert.deepEqual({ uv: floor.uv, map: floor.map, omitted: floor.omitted }, { uv: false, map: null, omitted: 'version-anterior' });
  // La variante nueva, en cambio, declara transporte, mapa, imagen y repetición.
  const n = C.describeTextures(variante(NOGAL).glb), nf = n.meshes.find(m => m.hasMap);
  assert.equal(n.transport.version, C.TEXTURES_VERSION); assert.equal(nf.uv, true); assert.deepEqual(nf.map.tileMetres, [0.6, 0.6]);
  assert.equal(Buffer.from(n.images[nf.map.image].bytes.subarray(0, 4)).toString('hex'), '89504e47');
  assert.throws(() => C.describeTextures(new Uint8Array(40)), /glTF 2\.0/);
});
