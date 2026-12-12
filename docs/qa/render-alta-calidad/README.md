# Render de alta calidad · laboratorio aislado

Corte N4 del Documento Maestro (#339). Compara la **captura rápida** del visor con un **render por trazado de trayectorias** sobre la misma escena y la misma cámara (GLB de OP‑10, «Escena para Blender»).

Es un laboratorio: no toca la aplicación ni ningún proyecto, y no se publica en Vercel (`labs/` está en `.vercelignore`).

- **Página:** `labs/render-alta-calidad/index.html`. Se sirve con cualquier servidor estático desde la raíz del repositorio.
- **Prueba:** `tests/render-alta-calidad.browser.test.cjs` (5 casos).
- **CI:** `.github/workflows/render-alta-calidad.yml`. Es un workflow nuevo y no cambia ningún contrato existente.

## 1. Qué se ha probado (Chromium headless, SwiftShader por CPU)

| Requisito | Prueba | Resultado |
|---|---|---|
| Trazador y captura con **encuadre idéntico** | 1 | IoU de siluetas **0,991**, desplazamiento del centro **0,14 px** (320×180). Las dos imágenes se renderizan sobre fondo magenta liso, que no coincide con ningún material. |
| **Tiempo hasta imagen útil** | 1 | Imagen útil (8 muestras) a **27,1 s**. Primera muestra a 25,9 s, de los que la mayor parte es compilación del shader. Después, **166 ms por muestra**. 16 muestras a 28,4 s. Captura rápida: 0,39 s. |
| La imagen mejora con las muestras | 1 | Ruido (|laplaciano| medio): 25,7 con 8 muestras y 14,2 con 16. |
| **Cancelación** | 2 | Se detiene, no entrega imagen («Render cancelado. No se ha entregado ninguna imagen.»), el trazador queda liberado, y «Render de alta calidad» vuelve a estar activo y «Cancelar» inactivo. Dentro de la página tarda **3 ms** desde que llega el clic. |
| **Liberación de recursos** | 1, 2, 4 | Tras `dispose()`: 0 geometrías y 1 textura en contabilidad. Después se fuerza la pérdida de contexto, que libera toda la memoria de GPU. Un segundo trazado en el mismo banco no hace crecer la memoria (25 texturas antes y después). 20 bancos seguidos sin el aviso «too many active WebGL contexts». |
| **Fallback sin WebGPU** | 1 | Con `navigator.gpu` retirado, el trazador funciona igual. Solo necesita WebGL2 con render a coma flotante. |
| Fallback sin WebGL2 | 3 | No hay trazador. Se entrega la captura rápida y se avisa: «Este navegador no puede ejecutar el trazador…». |
| Móvil 390×844 | 5 | Sin desbordes y sin texto en chino. |
| Sin peticiones externas | 1 | Todo se sirve desde el repositorio. |

Las cifras son de CPU (SwiftShader), no de una GPU real: **se informan, no se exigen**. Están en [`capturas/informe.json`](capturas/informe.json).

## 2. Evidencia

Todas las capturas se han revisado: no muestran texto en chino ni iconos de imagen rota.

| Archivo | Qué muestra |
|---|---|
| [`captura-320x180.png`](capturas/captura-320x180.png) | Captura rápida del visor |
| [`trazado-16-muestras-320x180.png`](capturas/trazado-16-muestras-320x180.png) | Trazado, 16 muestras, misma cámara |
| [`encuadre-captura.png`](capturas/encuadre-captura.png) / [`encuadre-trazado.png`](capturas/encuadre-trazado.png) | Comprobación de encuadre sobre fondo magenta |
| [`cancelado-escritorio.png`](capturas/cancelado-escritorio.png) | Interfaz tras cancelar |
| [`sin-webgl2-escritorio.png`](capturas/sin-webgl2-escritorio.png) | Fallback sin WebGL2: captura en los dos paneles, con aviso |
| [`movil-390x844.png`](capturas/movil-390x844.png) | Móvil |

## 3. Motor vendorizado (solo en `labs/render-alta-calidad/vendor/`)

| Archivo | Origen | Licencia |
|---|---|---|
| `three-gpu-pathtracer-0.0.23.module.js` | npm `three-gpu-pathtracer@0.0.23`, sin la línea `sourceMappingURL` | MIT |
| `three-mesh-bvh-0.8.3.module.js` | npm `three-mesh-bvh@0.8.3` | MIT |
| `three-0.160.0-Pass.js` | npm `three@0.160.0`, `examples/jsm/postprocessing/Pass.js` | MIT |

Los textos de licencia están al lado (`LICENSE-*.txt`). Los sha256 están en `vendor/SHA256SUMS`, y CI los comprueba con `sha256sum -c` antes de la prueba.

Se usa la 0.0.23 porque es la última versión compatible con el three r160 del repositorio; la 0.0.24 exige three ≥ 0.180. El resto de la aplicación no cambia de versión de three.

## 4. Defectos del motor encontrados y cómo se sortean (sin parchear el vendor)

1. **`Scene.environmentRotation` y `backgroundRotation` no existen en three r160**, y el trazador los lee. `lab.mjs` define en `Scene.prototype` unos accesores que devuelven un `Euler` nulo, solo si faltan.
2. **`WebGLPathTracer.dispose()` lanza un error**: usa `_renderQuad`, pero el campo se llama `_quad`. `releaseTracer()` libera a mano los materiales, los render targets y el quad.
3. **Fugas al liberar.** `LightsInfoUniformStruct` no tiene `dispose()`, y su textura de luces (3×3) quedaba viva. Tampoco se liberaba el `GradientEquirectTexture` del fondo de color. `releaseTracer()` recorre las texturas de los uniformes que no tienen `dispose()` y libera también `_colorBackground`. Medido: memoria estable entre trazados.
4. **`renderSample()` solo encola trabajo en la GPU.** Para medir tiempos reales, cada muestra espera a la GPU con un `readPixels` de 1 px.
5. **El trazador no admite `HemisphereLight`.** La luz hemisférica del visor se convierte en un entorno equirectangular cielo/suelo y se usa igual en la captura y en el trazado, junto con el sol direccional. Así la comparación se hace con la misma luz.

## 5. Límites declarados

- **La cancelación tiene granularidad de una muestra.** El clic solo llega entre dos muestras (166 ms a 320×180 con SwiftShader). Durante la compilación inicial del shader (unos 25 s con SwiftShader) no se puede interrumpir, porque la compilación es síncrona. En la prueba, los ~7 s que mide Playwright incluyen sus propias comprobaciones por fotograma antes del clic.
- **No hay medidas con GPU real.** Falta medir en un equipo con GPU; se espera que la compilación y el tiempo por muestra bajen mucho.
- **No se usa WebGPU.** El motor es WebGL2. «Sin WebGPU» funciona porque no hace falta WebGPU.
- **Materiales.** Se usan los PBR estándar del GLB (color, rugosidad, metalicidad y transparencia del vidrio). Los mapas de textura dependen del transporte opcional de SCULPT (PR #349), que no está en esta rama.

## 6. Pendiente y fuera de alcance

- **360° con dos acabados:** necesita su propia prueba (dos órbitas completas con acabados distintos, mismo encuadre por fotograma). No está hecho y no se declara como hecho.
- **Asistente e IFC:** no están definidos en el Documento Maestro para este corte, así que no se han tocado.
- **Integración en la aplicación** (botón en «Imágenes»): requiere una decisión del propietario sobre el motor (vendor de 0.0.23 frente a subir three) y un corte propio.

## 7. Cómo reproducir

```bash
npm install --prefix /tmp/pw --no-save playwright@1.62.1 && node /tmp/pw/node_modules/playwright/cli.js install chromium
NODE_PATH=/tmp/pw/node_modules QA_SHOTS=qa-results/render-alta-calidad node --test --test-concurrency=1 tests/render-alta-calidad.browser.test.cjs
```

En el navegador, sirve la raíz del repositorio (por ejemplo `npx serve .`) y abre `/labs/render-alta-calidad/`. Pulsa «Usar la escena de prueba» y luego «Render de alta calidad».
