// Banco del laboratorio: el mismo suelo, la misma cámara y la misma luz para el acabado del catálogo tal como se ve hoy
// (solo color) y para la receta FastNoise (color + relieve + rugosidad). Los mapas pasan por recipeTextures() de la app
// (js/surface-fidelity.mjs): si la receta encaja aquí, encaja en SurfaceRenderer sin cambiar su contrato.
import * as THREE from 'three';
import { bitmapPixels, meanColor, recipeTextures } from '../../js/surface-fidelity.mjs';
import { bakeNoise, seamStats, CATALOG, FAMILIES, LABELS, ENGINE, VERSION } from './recetas-ruido.mjs';

export { FAMILIES, LABELS, ENGINE, VERSION, seamStats };
const ROOT = new URL('../../', import.meta.url);
let catalog = null;

/** Mapa de color del catálogo, verificado igual que SurfaceRenderer (tamaño, formato WebP y SHA-256). */
export async function catalogMap(family) {
  catalog ??= await (await fetch(new URL('assets/materials/catalog.json', ROOT))).json();
  const entry = catalog.entries.find(e => e.id === CATALOG[family]), file = entry.maps.baseColor;
  const data = await (await fetch(new URL(file.path, ROOT))).arrayBuffer();
  if (data.byteLength !== file.bytes) throw Error('Tamaño incorrecto: ' + file.path);
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), v => v.toString(16).padStart(2, '0')).join('');
  if (hash !== file.sha256) throw Error('SHA-256 incorrecto: ' + file.path);
  const bitmap = await createImageBitmap(new Blob([data], { type: file.format }), { imageOrientation: 'flipY' });
  try{return { entry, bitmap, mean: meanColor(bitmapPixels(bitmap)) };}
  catch(error){bitmap.close();throw error;}
}

export function createBench({ width = 480, height = 270 } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#ece7df');
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 50); camera.position.set(0, 1.25, 1.35); camera.lookAt(0, 0, -0.35);
  const hemi = new THREE.HemisphereLight('#f4f1ec', '#8a7f72', 0.55), sun = new THREE.DirectionalLight('#ffffff', 2.6); scene.add(hemi, sun, sun.target);
  const geometry = new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), mesh = new THREE.Mesh(geometry); scene.add(mesh);
  // recipeTextures uses UV in metres, PlaneGeometry starts with unit UV.
  const uv = geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,4*uv.getX(i),4*uv.getY(i));
  const owned = new Set([geometry]);
  // Luz rasante (20° de elevación) desde dos acimuts: un suelo plano cambia casi uniforme; uno con relieve, punto a punto.
  const light = az => { const e = 20 * Math.PI / 180, a = az * Math.PI / 180; sun.position.set(Math.cos(e) * Math.sin(a) * 10, Math.sin(e) * 10, Math.cos(e) * Math.cos(a) * 10); };
  function shot(material, az) {
    mesh.material = material; light(az); renderer.render(scene, camera);
    const gl = renderer.getContext(), px = new Uint8Array(width * height * 4); gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return { px, dataURL: canvas.toDataURL('image/png') };
  }
  /** Respuesta al relieve: desviación típica de (luz A − luz B) en el centro del suelo. Plano ≈ bajo; con relieve, alto. */
  function relief(a, b) {
    const x0 = width * 0.2 | 0, x1 = width * 0.8 | 0, y0 = height * 0.1 | 0, y1 = height * 0.6 | 0; let s = 0, ss = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * width + x) * 4, d = (a[i] + a[i + 1] + a[i + 2] - b[i] - b[i + 1] - b[i + 2]) / 3; s += d; ss += d * d; n++; }
    return Math.sqrt(Math.max(0, ss / n - (s / n) ** 2));
  }
  /** Rugosidad: el catálogo hoy usa UN valor para todo el suelo; la receta la varía grano a grano (brillo del pulido). */
  function roughStats(map, today) {
    let s = 0, ss = 0, lo = 1, hi = 0; const n = map.length / 4; for (let i = 0; i < map.length; i += 4) { const v = map[i + 1] / 255; s += v; ss += v * v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const mean = s / n; return { today, mean, std: Math.sqrt(Math.max(0, ss / n - mean * mean)), min: lo, max: hi };
  }
  async function compare(family, { size = 512, detail = false } = {}) {
    camera.position.set(0,detail ? .24:1.25,detail ? .32:1.35);
    camera.lookAt(0,0,detail?0:-.35);
    const { entry, bitmap, mean } = await catalogMap(family), repeat = entry.repeatMm;
    const resources=[];
    const own=resource=>{resources.push(resource);owned.add(resource);return resource;};
    try {
      const bake = bakeNoise(family, mean, repeat, { size }), maps = recipeTextures(THREE, bake, repeat);
      maps.forEach(own);
      const base = own(new THREE.Texture(bitmap));
      base.wrapS = base.wrapT = THREE.RepeatWrapping;
      base.repeat.set(1000 / repeat.x, 1000 / repeat.y);
      base.colorSpace = THREE.SRGBColorSpace; base.anisotropy = 4; base.needsUpdate = true;
      const today = own(new THREE.MeshStandardMaterial({ map: base, roughness: entry.roughness }));
      const noise = own(new THREE.MeshStandardMaterial({ map: maps[0], normalMap: maps[1], roughnessMap: maps[2], roughness: 1 }));
      const flat = own(new THREE.MeshStandardMaterial({map:maps[0],roughness:entry.roughness}));
      const hybrid = own(new THREE.MeshStandardMaterial({map:base,normalMap:maps[1],roughnessMap:maps[2],roughness:1}));
      const t1 = shot(today, 35), h1 = shot(hybrid, 35), f1 = shot(flat, 35), n1 = shot(noise, 35);
      // Respuesta al relieve SIN el color (blanco): así solo cuentan normal y rugosidad, no el dibujo del mapa de color.
      const bare = m => { const keep = m.map; m.map = null; m.color.set('#d9d4cc'); m.needsUpdate = true; const a = shot(m, 35).px, b = shot(m, -55).px; m.map = keep; m.color.set('#ffffff'); m.needsUpdate = true; return relief(a, b); };
      const reliefToday = bare(today), reliefNoise = bare(noise);
      // Same albedo and roughness for each pair. The sole variable is the normal map.
      hybrid.normalMap=null;hybrid.needsUpdate=true;
      const smooth=shot(hybrid,35).px;
      const delta=(a,b)=>{
        let total=0;
        for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)total+=Math.abs(a[i+k]-b[i+k]);
        return total/(width*height*3);
      };
      const normalDelta=delta(h1.px,smooth),roughnessDelta=delta(smooth,t1.px);
      const lum = new Float32Array(bake.size * bake.size); for (let i = 0; i < lum.length; i++) lum[i] = (bake.color[i * 4] + bake.color[i * 4 + 1] + bake.color[i * 4 + 2]) / 3;
      const peak=bake.normal.reduce((m,v,i)=>i%4<2?Math.max(m,Math.abs(v-127.5)):m,0);
      return { detail, normalDelta, roughnessDelta, peak, family, label: LABELS[family], catalogId: entry.id, mean: mean.map(Math.round), size: bake.size, bakeMs: Math.round(bake.ms),
        gpuBytes: 4 * (4 * bake.size * bake.size - 1), seam: { color: seamStats(lum, bake.size), height: seamStats(bake.height, bake.size) },
        relief: { today: reliefToday, noise: reliefNoise }, roughness: roughStats(bake.roughness, entry.roughness), images: { hybrid: h1.dataURL, flat: f1.dataURL, today: t1.dataURL, noise: n1.dataURL } };
    } finally { bitmap.close(); for (const r of resources) { r.dispose(); owned.delete(r); } mesh.material = null; }
  }
  function memory() { return { ...renderer.info.memory, programs: renderer.info.programs?.length ?? null }; }
  function dispose() { for (const o of owned) o.dispose?.(); owned.clear(); renderer.renderLists.dispose(); renderer.dispose(); const m = memory(); renderer.forceContextLoss(); return m; }
  return { canvas, compare, memory, dispose };
}
