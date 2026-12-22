/* SCULPT PSC-50 · Lecciones 4 y 5 contra el cargador REAL de modelos de RUBIK (js/asset-loader.mjs), en el navegador.
 * Los GLB de prueba se construyen aquí, en memoria: ninguno sale de la página. El único activo real es el banco
 * sintético del catálogo propio (assets/f3/synthetic-bench.glb, MIT). */
import {load, inspectGLB} from '../../../../js/asset-loader.mjs';

const enc = new TextEncoder();
// GLB 2.0: cabecera + trozo JSON (relleno con espacios) + trozo BIN opcional (relleno con ceros).
export function glb(doc, bin) {
  let json = enc.encode(JSON.stringify(doc)); const jp = (4 - json.length % 4) % 4;
  const jl = json.length + jp, bl = bin ? bin.length + ((4 - bin.length % 4) % 4) : 0, total = 12 + 8 + jl + (bin ? 8 + bl : 0);
  const out = new Uint8Array(total), v = new DataView(out.buffer);
  v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, total, true);
  v.setUint32(12, jl, true); v.setUint32(16, 0x4e4f534a, true); out.set(json, 20); out.fill(0x20, 20 + json.length, 20 + jl);
  if (bin) { const o = 20 + jl; v.setUint32(o, bl, true); v.setUint32(o + 4, 0x004e4942, true); out.set(bin, o + 8); }
  return out.buffer;
}
const triangle = () => new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]).buffer);
const doc = (extra = {}) => ({asset: {version: '2.0'}, buffers: [{byteLength: 36}], bufferViews: [{buffer: 0, byteOffset: 0, byteLength: 36}],
  accessors: [{bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0]}], meshes: [{primitives: [{attributes: {POSITION: 0}}]}], nodes: [{mesh: 0}], scenes: [{nodes: [0]}], scene: 0, ...extra});

const verdict = (lesson, id, title, holds, observed) => ({lesson, id, title, verdict: 'protegido', severity: null, holds: !!holds, observed});
const tryInspect = buffer => { try { inspectGLB(buffer); return 'aceptado'; } catch (e) { return `rechazado: ${e.message}`; } };
const tryLoad = async (entry, base) => { try { const r = await load(entry, {base, timeoutMs: 8000}); return {ok: true, text: `carga: ${r.triangles} triángulos`}; } catch (e) { return {ok: false, text: `rechazado: ${e.message || e.code}`}; } };

export async function assetCases({root, entry}) {
  const out = [];
  // ===== L5 · URL anidadas dentro del GLB =====
  const valid = tryInspect(glb(doc(), triangle()));
  out.push(verdict('L5', 'glb-valido', 'Un GLB autocontenido (todo dentro del archivo) se acepta', valid === 'aceptado', valid));
  const nested = [
    ['buffer con URL externa', doc({buffers: [{byteLength: 36, uri: 'https://evil.example/b.bin'}]})],
    ['buffer con data:', doc({buffers: [{byteLength: 36, uri: 'data:application/octet-stream;base64,AAAA'}]})],
    ['segundo buffer externo', doc({buffers: [{byteLength: 36}, {byteLength: 4, uri: 'https://evil.example/c.bin'}]})],
    ['imagen con URL externa', doc({images: [{uri: 'https://evil.example/t.jpg'}], textures: [{source: 0}], materials: [{pbrMetallicRoughness: {baseColorTexture: {index: 0}}}]})],
    ['extensión que puede traer recursos', doc({extensionsUsed: ['KHR_texture_basisu'], extensionsRequired: ['KHR_texture_basisu']})],
    ['extensión escondida en un nodo', doc({nodes: [{mesh: 0, extensions: {EXT_x: {uri: 'https://evil.example/n'}}}]})]];
  const got = nested.map(([n, d]) => `${n}: ${tryInspect(glb(d, triangle()))}`);
  out.push(verdict('L5', 'glb-anidadas', 'Un GLB que nombra archivos de fuera, o extensiones, se rechaza antes de leerlo', got.every(g => /: rechazado/.test(g)), got.join(' · ')));

  // ===== L4 · Lista blanca de activos (load) =====
  const ok = await tryLoad(entry, root);
  out.push(verdict('L4', 'activo-aprobado', 'El activo aprobado del catálogo carga, con su permiso y su huella', ok.ok, ok.text));
  const bad = [
    ['modelo en otro sitio', {...entry, url: 'https://evil.example/m.glb'}],
    ['el mismo camino en otro sitio', {...entry, url: 'https://evil.example/assets/f3/synthetic-bench.glb'}],
    ['permiso en otro sitio', {...entry, permissionUrl: 'https://evil.example/LICENSE.txt'}],
    ['fuera de assets/f3', {...entry, url: 'assets/materials/catalog.json'}],
    ['subir de carpeta', {...entry, url: 'assets/f3/../materials/catalog.json'}],
    ['con parámetros', {...entry, url: entry.url + '?v=1'}],
    ['con fragmento', {...entry, url: entry.url + '#x'}],
    ['protocolo data:', {...entry, url: 'data:model/gltf-binary;base64,Z2xURg=='}]];
  const r = []; for (const [n, e] of bad) r.push(`${n}: ${(await tryLoad(e, root)).text}`);
  out.push(verdict('L4', 'activo-fuera', 'Cualquier otra URL se rechaza antes de pedirla: otro sitio, otra carpeta, subir de carpeta, parámetros o data:', r.every(x => /Asset path is not approved/.test(x)), r.join(' · ')));
  const integrity = [
    ['modelo cambiado', {...entry, sha256: '0'.repeat(64)}], ['permiso cambiado', {...entry, permissionSha256: '0'.repeat(64)}], ['tamaño distinto', {...entry, bytes: entry.bytes - 1}]];
  const ri = []; for (const [n, e] of integrity) ri.push(`${n}: ${(await tryLoad(e, root)).text}`);
  out.push(verdict('L4', 'activo-huella', 'Aun en la carpeta aprobada, un modelo o un permiso que no coincide con su huella SHA-256 no se usa', ri.every(x => /rechazado: (Model integrity changed|Permission document changed|Resource limit exceeded)/.test(x)), ri.join(' · ')));
  const red = await tryLoad({...entry, url: 'assets/f3/psc50-redireccion.glb'}, root);
  out.push(verdict('L4', 'activo-redireccion', 'Una redirección desde la carpeta aprobada no se sigue (redirect: error)', !red.ok && /fetch|network|redirect/i.test(red.text), red.text));
  return out;
}
