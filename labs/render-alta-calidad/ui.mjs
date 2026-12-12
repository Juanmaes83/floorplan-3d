// Interfaz del laboratorio. Expone window.RubikRenderLab para las pruebas (tests/render-alta-calidad.browser.test.cjs).
import * as Lab from './lab.mjs';
import * as Prueba from './escena-prueba.mjs';

const $ = s => document.querySelector(s), W = 640, H = 360;
let bytes = null, view = null, bench = null, abort = null;
const set = (t) => { $('#estado').textContent = t; };
const datos = rows => { $('#datos').replaceChildren(...rows.flatMap(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; return [dt, dd]; })); };
const caps = Lab.capabilities();
if (!caps.tracer) { $('#aviso').textContent = 'Este navegador no puede ejecutar el trazador (sin WebGL2 con render a coma flotante). Se entrega la captura rápida.'; }
function ready(b, v) { bytes = b; view = v; $('#captura').disabled = false; $('#trazar').disabled = false; set('Escena lista.'); }
async function freshBench() { bench?.dispose(); bench = Lab.createBench({ width: W, height: H, view }); await bench.load(bytes); return bench; }
async function capture() { const b = await freshBench(), r = b.capture(); $('#imgCaptura').src = r.dataURL; return r; }
async function trace(o = {}) {
  if (!caps.tracer) { const r = await capture(); $('#capTrazado').textContent = 'Sin trazador en este navegador: se muestra la captura rápida.'; $('#imgTrazado').src = r.dataURL; return { fallback: true, ...r }; }
  abort = new AbortController(); $('#cancelar').disabled = false; $('#trazar').disabled = true; $('#progreso').hidden = false;
  try {
    const b = await freshBench();
    const r = await b.trace({ samples: o.samples ?? 64, usefulSamples: o.usefulSamples ?? 16, signal: abort.signal,
      onProgress: p => { $('#progreso').value = p.samples / p.of; set(`Trazando · ${p.samples} de ${p.of} muestras`); } });
    $('#imgTrazado').src = r.dataURL; $('#capTrazado').textContent = `Render de alta calidad · ${r.samples} muestras`; set('Listo.');
    datos([['Motor', `${Lab.ENGINE.tracer} · ${Lab.ENGINE.bvh} · three r${Lab.ENGINE.three}`], ['Preparación', `${Math.round(r.setupMs)} ms`],
      ['Imagen útil', r.usefulMs == null ? '—' : `${Math.round(r.usefulMs)} ms`], ['Total', `${Math.round(r.totalMs)} ms`], ['WebGPU', caps.webgpu ? 'disponible (no se usa)' : 'no disponible (no hace falta)']]);
    return r;
  } catch (e) { set(e.code === 'CANCELADO' ? e.message : `No se pudo trazar: ${e.message}`); throw e; }
  finally { abort = null; $('#cancelar').disabled = true; $('#trazar').disabled = false; $('#progreso').hidden = true; }
}
$('#glb').onchange = async e => { const f = e.target.files[0]; if (f) ready(new Uint8Array(await f.arrayBuffer()), null); };
$('#ejemplo').onclick = () => { const g = Prueba.glb(); ready(g.bytes, g.view); };
$('#captura').onclick = () => capture();
$('#trazar').onclick = () => trace().catch(() => {});
$('#cancelar').onclick = () => abort?.abort();
window.RubikRenderLab = { Lab, Prueba, caps, capture, trace, cancel: () => abort?.abort(), useExample: () => $('#ejemplo').click(),
  load: (b, v) => ready(b, v), get bench() { return bench; }, dispose: () => { const m = bench?.dispose(); bench = null; return m; } };
document.documentElement.dataset.labReady = 'true';
