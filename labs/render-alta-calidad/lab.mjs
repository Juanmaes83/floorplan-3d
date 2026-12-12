// Laboratorio AISLADO · Render de alta calidad (trazado de trayectorias) frente a la captura del visor.
// No lo carga el producto. Entrada: un GLB de OP-10 («Escena para Blender», js/scene-capture-core.js) con su cámara RUBIK_camera.
// Motor: three-gpu-pathtracer 0.0.23 (WebGL2, MIT) sobre three-mesh-bvh 0.8.3 y el three 0.160.0 incluido en vendor/three.
// No usa WebGPU: si el navegador no tiene WebGL2 con render a coma flotante, el laboratorio no rueda el trazador y entrega la
// captura rápida, diciéndolo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WebGLPathTracer } from 'three-gpu-pathtracer';

export const VERSION = '0.1.0-lab';
// three 0.160 no tiene Scene.environmentRotation ni backgroundRotation (llegan en r162); el trazador 0.0.23 los lee, también
// en la escena vacía que crea su constructor. Solo en esta página del laboratorio: el producto no carga este módulo.
for (const k of ['environmentRotation', 'backgroundRotation']) if (!(k in THREE.Scene.prototype) && !(k in new THREE.Scene()))
  Object.defineProperty(THREE.Scene.prototype, k, { configurable: true, get() { return this['_lab_' + k] ??= new THREE.Euler(); }, set(v) { this['_lab_' + k] = v; } });
export const ENGINE = { tracer: 'three-gpu-pathtracer 0.0.23', bvh: 'three-mesh-bvh 0.8.3', three: THREE.REVISION };
const err = (code, message) => Object.assign(new Error(message), { code });

/** Qué puede hacer este navegador. `webgpu` se informa pero no se usa. */
export function capabilities() {
  const c = document.createElement('canvas'); let gl = null;
  try { gl = c.getContext('webgl2'); } catch { gl = null; }
  const floatRT = !!(gl && gl.getExtension('EXT_color_buffer_float'));
  const out = { webgpu: typeof navigator !== 'undefined' && !!navigator.gpu, webgl2: !!gl, floatRenderTargets: floatRT,
    renderer: gl ? String(gl.getParameter(gl.RENDERER) || '') : null, tracer: !!gl && floatRT };
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return out;
}

/** Abre un GLB de OP-10 y devuelve escena + cámara declarada (la misma con la que se capturó). */
export async function openScene(bytes) {
  const buf = bytes instanceof ArrayBuffer ? bytes : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new GLTFLoader().parseAsync(buf, '');
  let camera = gltf.cameras?.[0] || null;
  if (!camera) throw err('SIN-CAMARA', 'El GLB no declara la cámara de la captura (RUBIK_camera).');
  const extras = gltf.scene.userData || {};
  gltf.scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  return { scene: gltf.scene, camera, extras };
}

/** Luz del visor (C7 de OP-10) si el GLB la declara; si no, una luz neutra fija. LA MISMA para la captura y el trazador:
 *  un entorno cielo/suelo (equirectangular, colores del hemisférico del visor) y el sol direccional. El trazador no admite
 *  HemisphereLight, así que el hemisférico se convierte en entorno para los dos. */
// OP-10 serializes rubik_view as JSON in scene extras. Only consume validated lighting.
function embeddedLighting(extras) {
  let v = extras?.rubik_view;
  if (typeof v === 'string') {
    try { v = JSON.parse(v); } catch { return null; }
  }
  const l = v?.light;
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
  const color = x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x : undefined;
  const strength = x => Number.isFinite(x) && x >= 0 ? x : undefined;
  const d = l.sun?.direction;
  const direction = Array.isArray(d) && d.length === 3 && d.every(Number.isFinite) && Math.hypot(...d) > 0 ? d : undefined;
  return { light: {
    exposure: strength(l.exposure), background: color(l.background),
    hemi: { sky: color(l.hemi?.sky), ground: color(l.hemi?.ground), intensity: strength(l.hemi?.intensity) },
    sun: { color: color(l.sun?.color), intensity: strength(l.sun?.intensity), direction }
  } };
}


function lights(scene, view) {
  const L = view?.light, sky = new THREE.Color(L?.hemi?.sky || '#eef3f8'), ground = new THREE.Color(L?.hemi?.ground || '#cbbfae'), k = L?.hemi?.intensity ?? 1;
  const w = 64, h = 32, data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) { const t = y / (h - 1), c = ground.clone().lerp(sky, t); for (let x = 0; x < w; x++) data.set([c.r * k, c.g * k, c.b * k, 1], (y * w + x) * 4); }
  const env = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); env.mapping = THREE.EquirectangularReflectionMapping; env.needsUpdate = true;
  scene.environment = env;
  const g = new THREE.Group(); g.name = 'lab-lights';
  const sun = new THREE.DirectionalLight(L?.sun?.color || '#ffffff', L?.sun?.intensity ?? 2.5);
  sun.position.fromArray(L?.sun?.direction || [0.4, 1, 0.3]).multiplyScalar(30); g.add(sun, sun.target);
  scene.add(g); return env;
}

/**
 * Crea un banco sobre un lienzo propio. Todo lo que crea lo libera `dispose()`.
 * - `capture()`: el render rasterizado del visor (lo que hoy da «Imágenes»), con la cámara del GLB.
 * - `trace({samples, usefulSamples, signal, onProgress})`: acumula muestras hasta `samples` o hasta que `signal` aborta.
 */
export function createBench({ width = 480, height = 270, view = null } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = view?.light?.exposure ?? 1;
  let scene = null, camera = null, tracer = null, disposed = false;
  const owned = new Set();
  function own(root) { root.traverse(o => { if (o.geometry) owned.add(o.geometry); for (const m of [].concat(o.material || [])) { owned.add(m); for (const v of Object.values(m)) if (v && v.isTexture) owned.add(v); } }); }
  function pixels() { const g = renderer.getContext(), px = new Uint8Array(width * height * 4); g.readPixels(0, 0, width, height, g.RGBA, g.UNSIGNED_BYTE, px); return px; }
  async function load(bytes) {
    if (disposed) throw err('LIBERADO', 'El banco ya se ha liberado.');
    const s = await openScene(bytes);
    const effective = view ?? embeddedLighting(s.extras);
    renderer.toneMappingExposure = effective?.light?.exposure ?? 1;
    scene = new THREE.Scene(); scene.background = new THREE.Color(effective?.light?.background || '#f2f2f0');
    scene.add(s.scene); owned.add(lights(scene, effective)); own(scene);
    camera = s.camera; if (camera.isPerspectiveCamera) { camera.aspect = width / height; camera.updateProjectionMatrix(); }
    return { meshes: countMeshes(scene), extras: s.extras };
  }
  function capture() {
    const t0 = performance.now(); renderer.render(scene, camera); const px = pixels();
    return { ms: performance.now() - t0, pixels: px, dataURL: canvas.toDataURL('image/png') };
  }
  async function trace({ samples = 32, usefulSamples = 8, signal = null, onProgress = null, tiles = 1, sync = true } = {}) {
    const one = new Uint8Array(4);
    const cap = capabilities();
    if (!cap.tracer) throw err('SIN-TRAZADOR', 'Este navegador no tiene WebGL2 con render a coma flotante: se entrega la captura rápida.');
    releaseTracer(); // un segundo trazado en el mismo banco no debe dejar huérfano el anterior (fuga detectada en la prueba 1)
    const t0 = performance.now();
    tracer = new WebGLPathTracer(renderer); tracer.tiles.set(tiles, tiles); tracer.renderDelay = 0; tracer.fadeDuration = 0; tracer.minSamples = 1;
    tracer.dynamicLowRes = false; tracer.bounces = 4; tracer.filterGlossyFactor = 0.5; tracer.renderToCanvas = true;
    tracer.setScene(scene, camera);
    const ready = performance.now(); let useful = null, usefulPixels = null, last = 0, frames = 0;
    while (tracer.samples < samples) {
      if (signal?.aborted) { const n = tracer.samples; releaseTracer(); throw Object.assign(err('CANCELADO', 'Render cancelado. No se ha entregado ninguna imagen.'), { samples: n, ms: performance.now() - t0 }); }
      tracer.renderSample(); frames++; if (sync) { const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one); } // espera a la GPU: tiempo real, no encolado
      if (useful == null && tracer.samples >= usefulSamples) { useful = performance.now() - t0; usefulPixels = pixels(); }
      if (tracer.samples !== last) { last = tracer.samples; onProgress?.({ samples: tracer.samples, of: samples, ms: performance.now() - t0 }); }
      await new Promise(r => requestAnimationFrame(r));
    }
    const totalMs = performance.now() - t0, out = { samples: tracer.samples, frames, setupMs: ready - t0, totalMs, usefulMs: useful, usefulPixels, pixels: pixels(), dataURL: canvas.toDataURL('image/png') };
    return out;
  }
  // three-gpu-pathtracer 0.0.23 · WebGLPathTracer.dispose() usa `_renderQuad`, que no existe (el campo es `_quad`) y lanza.
  // Se libera pieza a pieza, incluidos los uniformes del material de trazado (BVH, atributos, materiales, entorno).
  function releaseTracer() {
    if (!tracer) return; const t = tracer; tracer = null;
    const disposeMaterial = m => { if (!m) return; for (const u of Object.values(m.uniforms || {})) { const v = u && u.value; if (!v || v === m) continue;
      if (typeof v.dispose === 'function') v.dispose(); else for (const x of Object.values(v)) if (x && x.isTexture) x.dispose(); }
      m.dispose?.(); }; // LightsInfoUniformStruct no tiene dispose(): sin el recorrido de texturas, su `tex` quedaba vivo
    for (const r of [t._pathTracer, t._lowResPathTracer]) { if (!r) continue; disposeMaterial(r.material); r.dispose?.(); }
    t._quad?.material && disposeMaterial(t._quad.material); t._quad?.dispose?.(); t._internalBackground?.dispose?.(); t._colorBackground?.dispose?.(); // fondo de color: GradientEquirectTexture que dispose() tampoco libera
    t._generator = null; t._materials = null;
  }
  /** Fondo liso (p. ej. magenta) para medir el encuadre: ningún material de la escena se le parece. */
  function setBackground(hex) { if (scene) scene.background = new THREE.Color(hex); }
  function memory() { return { ...renderer.info.memory, programs: renderer.info.programs?.length ?? null }; }
  function dispose() {
    if (disposed) return memory(); releaseTracer();
    for (const o of owned) o.dispose?.(); owned.clear(); scene = null; camera = null;
    renderer.renderLists.dispose(); renderer.dispose(); const m = memory();
    renderer.forceContextLoss(); disposed = true; return m;
  }
  return { canvas, renderer, load, capture, trace, dispose, memory, setBackground, get tracing() { return !!tracer; }, get disposed() { return disposed; } };
}
function countMeshes(root) { let n = 0; root.traverse(o => { if (o.isMesh) n++; }); return n; }

/** Diferencia de encuadre entre dos imágenes del mismo tamaño: IoU de las siluetas sobre el fondo, y desplazamiento del centro. */
export function framing(a, b, width, height, background) {
  // Fondo de cada imagen por separado (esquina superior izquierda): el trazador y la captura no lo tiñen igual.
  const corner = px => { const i = ((height - 1) * width) * 4; return [px[i], px[i + 1], px[i + 2]]; }, ba = background || corner(a), bb = background || corner(b);
  const fgOf = bg => (px, i) => Math.abs(px[i] - bg[0]) + Math.abs(px[i + 1] - bg[1]) + Math.abs(px[i + 2] - bg[2]) > 24, fA = fgOf(ba), fB = fgOf(bb);
  let inter = 0, union = 0, ax = 0, ay = 0, an = 0, bx = 0, by = 0, bn = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = (y * width + x) * 4, fa = fA(a, i), fb = fB(b, i);
    if (fa && fb) inter++; if (fa || fb) union++; if (fa) { ax += x; ay += y; an++; } if (fb) { bx += x; by += y; bn++; } }
  return { iou: union ? inter / union : 1, shiftPx: an && bn ? Math.hypot(ax / an - bx / bn, ay / an - by / bn) : null, foregroundA: an, foregroundB: bn };
}

/** Ruido de una imagen: media de |laplaciano| de la luminancia (baja al converger el trazado). */
export function noise(px, width, height) {
  const Y = i => 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; let s = 0, n = 0;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) { const i = (y * width + x) * 4;
    s += Math.abs(4 * Y(i) - Y(i - 4) - Y(i + 4) - Y(i - width * 4) - Y(i + width * 4)); n++; }
  return n ? s / n : 0;
}
