// Laboratorio AISLADO · recetas procedurales con FastNoise Lite (MIT, vendor/FastNoiseLite-1.1.1.mjs).
// Mismo contrato que bakeSurface() de js/surface-fidelity.mjs: {size, color, normal, roughness, height}, relieve en METROS,
// y el mismo campo (vetas, áridos, granos, lajas) define color, relieve y rugosidad a la vez.
// FastNoise Lite NO es periódico (solo 2D/3D, sin modo «tileable»): cada primitiva de ruido se hace periódica (ver
// «Primitivas periódicas»); el interior de la baldosa conserva el ruido tal cual. No toca la aplicación.
import FastNoiseLite from './vendor/FastNoiseLite-1.1.1.mjs';
import { normalsFromHeights } from '../../js/surface-fidelity.mjs';

export const VERSION = 'ruido-procedural-lab-1';
export const ENGINE = 'FastNoiseLite 1.1.1 (MIT)';
export const FAMILIES = Object.freeze(['terrazzo', 'granite', 'marble', 'slate']);
/** Acabado del catálogo (assets/materials/catalog.json) del que se toma el color medio en el laboratorio. */
export const CATALOG = Object.freeze({ terrazzo: 'surface-terrazzo-tiles', granite: 'surface-granite-tile-02', marble: 'surface-marble-tiles', slate: 'surface-slate-floor' });
export const LABELS = Object.freeze({ terrazzo: 'Terrazo', granite: 'Granito', marble: 'Mármol con vetas', slate: 'Pizarra' });

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const fract = x => x - Math.floor(x);

// ── Primitivas periódicas ───────────────────────────────────────────────────────────────────────────────────────────
// FastNoise Lite no es periódico. Cada primitiva se hace periódica en SU propio espacio (periodo = frecuencia × baldosa):
// junto al borde (banda `BAND`) se combinan la muestra y su copia desplazada un periodo; en el borde exacto manda al 100 %
// la copia que continúa el lado opuesto, así que el borde derecho es la continuación del izquierdo (sin costura).
const BAND = 0.15;
function axis(x, P, seamless) {
  if (!seamless) return [[x, 1]];
  const u = fract(x / P), t = smooth(1 - BAND, 1, u);
  return t > 0 ? [[u * P, 1 - t], [(u - 1) * P, t]] : [[u * P, 1]];
}
function make({ seed, type = 'OpenSimplex2', fractal = null, octaves = 3, gain = 0.5, ret = null, jitter = 1 }) {
  const n = new FastNoiseLite(seed); n.SetFrequency(1); n.SetNoiseType(type);
  if (fractal) { n.SetFractalType(fractal); n.SetFractalOctaves(octaves); n.SetFractalGain(gain); }
  if (ret) { n.SetCellularReturnType(ret); n.SetCellularJitter(jitter); n.SetCellularDistanceFunction('Euclidean'); }
  return n;
}
/** Ruido continuo (simplex, FBm, ridged): media ponderada y desviación reescalada por 1/√Σw², que conserva el contraste
 *  porque estas señales están centradas (media `mean`). `f`: ciclos por metro. */
function continuous(opts, Px, Py, seamless, mean = 0) {
  const n = make(opts);
  return (x, y, f, fy = f) => {
    const xs = axis(x * f, Px * f, seamless), ys = axis(y * fy, Py * fy, seamless);
    if (xs.length === 1 && ys.length === 1) return n.GetNoise(xs[0][0], ys[0][0]);
    let s = 0, w2 = 0;
    for (const [a, wa] of xs) for (const [b, wb] of ys) { const w = wa * wb; if (!w) continue; s += w * (n.GetNoise(a, b) - mean); w2 += w * w; }
    return mean + s / Math.sqrt(w2);
  };
}
/** Celular (granos, áridos): NO se mezclan dos celdas (saldría un grano fantasma a medio tono). Se ELIGE una de las
 *  candidatas por sorteo ponderado por celda (clave h^(1/w), gana la mayor): en el borde gana siempre la copia que
 *  continúa el lado opuesto, y en la banda cada grano sale entero y la densidad se conserva. Devuelve [distancia, valor]. */
function cellular(seed, jitter, Px, Py, seamless) {
  const D = make({ seed, type: 'Cellular', ret: 'Distance', jitter }), V = make({ seed, type: 'Cellular', ret: 'CellValue', jitter });
  return (x, y, f) => {
    const xs = axis(x * f, Px * f, seamless), ys = axis(y * f, Py * f, seamless);
    let best = null, key = -1;
    for (const [a, wa] of xs) for (const [b, wb] of ys) {
      const w = wa * wb; if (!w) continue; const v = V.GetNoise(a, b), k = w >= 1 ? 2 : fract(Math.abs(v) * 7919.31) ** (1 / w);
      if (k > key) { key = k; best = [D.GetNoise(a, b) + 1, v]; }
    }
    return best;
  };
}

/**
 * Campos por familia en coordenadas FÍSICAS (metros), no en UV: el tamaño de grano, árido o veta no cambia con la repetición.
 * Devuelven [altura m, rugosidad 0–1, [r,g,b] multiplicador del color medio].
 */
function makeField(family, Px, Py, seamless) {
  const C = (o, mean) => continuous(o, Px, Py, seamless, mean);
  if (family === 'terrazzo') {
    // Áridos de 6–14 mm (~70 celdas por metro) sobre matriz de cemento con nubes suaves; pulido.
    const cell = cellular(11, 0.9, Px, Py, seamless), cloud = C({ seed: 12, fractal: 'FBm', octaves: 3 });
    const palette = [[0.55, 0.52, 0.48], [1.28, 1.24, 1.16], [1.12, 0.86, 0.7], [0.82, 0.9, 0.96], [1.05, 1.02, 0.95]];
    return (x, y) => {
      const [d, v] = cell(x, y, 70), size = 0.3 + 0.18 * fract(v * 7.31);
      const chip = fract(v * 13.7) < 0.78 ? 1 - smooth(size - 0.04, size + 0.04, d) : 0;
      const p = palette[Math.floor(fract(v * 3.17) * palette.length)], c = 1 + 0.07 * cloud(x, y, 5);
      return [0.00004 * chip + 0.00002 * cloud(x, y, 40), mix(0.46, 0.2, chip), [0, 1, 2].map(i => mix(c, p[i], chip))];
    };
  }
  if (family === 'granite') {
    // Granos de ~8 mm: ~20 % minerales oscuros, feldespato rosado y cuarzo claro; pulido (relieve casi nulo).
    const grain = cellular(21, 1, Px, Py, seamless), fine = cellular(22, 1, Px, Py, seamless), cloud = C({ seed: 23, fractal: 'FBm', octaves: 3 });
    return (x, y) => {
      const g = grain(x, y, 120)[1], h = fine(x, y, 260)[1], base = (1 + 0.05 * cloud(x, y, 3)) * (1 + 0.05 * h);
      const dark = smooth(0.56, 0.64, -g), quartz = smooth(0.56, 0.66, g), feld = smooth(0.12, 0.2, g) * (1 - quartz);
      const tone = [0, 1, 2].map(i => base * mix(mix(mix(1, [1.16, 0.96, 0.9][i], feld), 1.34, quartz), 0.4, dark));
      return [0.00001 * g, 0.18 + 0.08 * dark, tone];
    };
  }
  if (family === 'marble') {
    // Vetas clásicas: seno de una onda con números de onda ENTEROS por baldosa (periódico por construcción) perturbado por
    // turbulencia FBm periódica. Solo se mezcla ruido continuo y centrado. Las vetas atraviesan la losa entera, como en una
    // pieza real: su número va ligado al tamaño de baldosa (`repeatMm`), no a los metros. Pulido: relieve casi nulo.
    const turb = C({ seed: 31, fractal: 'FBm', octaves: 5 }), turb2 = C({ seed: 32, fractal: 'FBm', octaves: 4 }), cloud = C({ seed: 34, fractal: 'FBm', octaves: 3 });
    return (x, y) => {
      const u = x / Px, v = y / Py;
      const main = 1 - Math.abs(Math.sin(Math.PI * (u + v) + 1.7 * turb(x, y, 1.2))), sec = 1 - Math.abs(Math.sin(Math.PI * (3 * u - 2 * v) + 2.6 * turb2(x, y, 2)));
      const vein = main ** 14, fine = sec ** 40;
      const t = 1.05 + 0.035 * cloud(x, y, 2) - 0.38 * vein - 0.18 * fine;
      return [-0.000006 * vein, 0.17 + 0.09 * vein, [t * 0.995, t, t * 1.01]];
    };
  }
  if (family === 'slate') {
    // Lajas: «ridged» anisótropo (las capas corren en una dirección) con relieve real de hasta ~1 mm. Mate.
    const layerA = C({ seed: 41, fractal: 'Ridged', octaves: 5 }, 0.06), w = C({ seed: 42, fractal: 'FBm', octaves: 3 }), fine = C({ seed: 43, fractal: 'FBm', octaves: 4 });
    return (x, y) => {
      // Anisotropía con una frecuencia por eje (2,5 ciclos/m en X y 9 en Y): cada eje conserva su propio periodo.
      const X = x + 0.05 * w(x, y, 3), r = layerA(X, y, 2.5, 9), f = fine(x, y, 30);
      return [0.0005 * r + 0.00012 * f, clamp(0.62 + 0.12 * f - 0.06 * r, 0.4, 0.9), [1 + 0.14 * f - 0.1 * r, 1 + 0.14 * f - 0.09 * r, 1 + 0.14 * f - 0.06 * r]];
    };
  }
  throw Error('Familia desconocida: ' + family);
}

/**
 * Genera los mapas. `mean`: color medio sRGB 0–255 (en la app, el del acabado del catálogo). `repeat`: mm por baldosa.
 * `seamless:false` da la versión SIN mezcla (para demostrar la costura). Determinista: misma entrada, mismos bytes.
 */
export function bakeNoise(family, mean, repeat = { x: 1000, y: 1000 }, { size = 512, seamless = true } = {}) {
  if (!FAMILIES.includes(family)) throw Error('Familia no admitida: ' + family);
  if (![128,256,512].includes(size) || !Array.isArray(mean) || mean.length!==3 || !mean.every(v=>Number.isFinite(v)&&v>=0&&v<=255)) throw Error('Parámetros de textura no válidos');
  if (![repeat.x,repeat.y].every(v=>Number.isFinite(v)&&v>0)) throw Error('Repetición física no válida');
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const Px = repeat.x / 1000, Py = repeat.y / 1000, F = makeField(family, Px, Py, seamless), field = (u, v) => F(u * Px, v * Py);
  const color = new Uint8Array(size * size * 4), roughness = new Uint8Array(size * size * 4), height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [h, r, t] = field((x + 0.5) / size, (y + 0.5) / size), i = (y * size + x) * 4;
    height[y * size + x] = h;
    for (let c = 0; c < 3; c++) { color[i + c] = Math.round(clamp(mean[c] * t[c], 0, 255)); roughness[i + c] = Math.round(clamp(r, 0.05, 1) * 255); }
    color[i + 3] = roughness[i + 3] = 255;
  }
  const normal = normalsFromHeights(height, size, { x: Px, y: Py });
  const ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  return { size, color, normal, roughness, height, ms, family, recipe: `${family}-fastnoise-v1`, seamless };
}

/**
 * Costura. Para cada eje se compara el salto medio a través del borde (última → primera columna/fila, lo que se ve al
 * repetir) con TODOS los saltos entre columnas/filas vecinas del interior. Devuelve `ratio` (borde / media interior) y
 * `rank` (fracción de saltos interiores menores que el del borde, el peor de los dos ejes). Un borde continuo es «una
 * fila más» (rank típico < 0,95); una costura real supera a casi todas (rank ≈ 1).
 */
export function seamStats(values, size, channels = 1, channel = 0) {
  const at = (x, y) => values[(y * size + x) * channels + channel], out = {};
  for (const ax of ['x', 'y']) {
    const step = (i, k, j) => ax === 'x' ? Math.abs(at(i, k) - at(j, k)) : Math.abs(at(k, i) - at(k, j));
    const inner = []; let seam = 0;
    for (let i = 1; i < size; i++) { let d = 0; for (let k = 0; k < size; k++) d += step(i, k, i - 1); inner.push(d / size); }
    for (let k = 0; k < size; k++) seam += step(0, k, size - 1); seam /= size;
    out[ax] = { seam, mean: inner.reduce((p, c) => p + c, 0) / inner.length, rank: inner.filter(d => d < seam).length / inner.length };
  }
  return { ratio: Math.max(out.x.seam / (out.x.mean || 1e-12), out.y.seam / (out.y.mean || 1e-12)), rank: Math.max(out.x.rank, out.y.rank), x: out.x, y: out.y };
}
export const seamRatio = (values, size, channels, channel) => seamStats(values, size, channels, channel).ratio;
