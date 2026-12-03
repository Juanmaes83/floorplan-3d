# Corte 2 · Render por estancia · evidencia

Encargo: `ENCARGO-CLAUDE-CODE-2-ENTREGABLES-POR-ESTANCIA.md` (`89b521cb`). Auditoría: `AUDITORIA-C1-C2-VIDEO-RENDER-2026-12-03.md` (`be6e8820`).
Rama: `claude/c2-render-estilos`, sobre #340 (`0464ab12`, que contiene master `e1e7a438`). Sin llamadas reales a la IA ni a proveedores: la IA de las pruebas y de esta evidencia es **simulada** y devuelve la imagen que recibe.

## Recorrido

Este es el recorrido que se pide aceptar:

1. Desde el capítulo **Dormitorio principal** del reproductor, «Preparar entrega de esta estancia» abre la galería con su tarjeta visible y elegida.
2. Se ajusta el encuadre.
3. Se preparan el PNG, la escena para Blender y la imagen con IA desde la misma vista, planta y revisión.
4. El mismo flujo se abre desde el Visor 3D (antes de grabar) y desde Entregar.
5. Al cerrar desde el reproductor, se vuelve al mismo segundo y al mismo botón.

**Recorrido grabado:** [`recorrido-c2.mp4`](https://github.com/Juanmaes83/floorplan-3d/blob/5f77b8bca4514007f4cfd791077d2011f808a9ba/docs/qa/c2-render/recorrido-c2.mp4) (1280 × 800, 54,1 s, 1,27 MB). Va de Presentación a MP4 cinematográfico real, capítulo Dormitorio principal, Render con su tarjeta, Salón y vuelta al mismo segundo. La espera de la grabación del MP4 se recorta. Se genera con `scripts/qa/c2-evidencia.cjs video`.

## Evidencia pesada: en la rama de evidencia, por SHA

Los vídeos, ZIP, PNG y capturas no van en la PR de producto. Quedan en `claude/c2-render-estilos`, fijados en el commit `5f77b8bca4514007f4cfd791077d2011f808a9ba`:
- [`archivos/`](https://github.com/Juanmaes83/floorplan-3d/tree/5f77b8bca4514007f4cfd791077d2011f808a9ba/docs/qa/c2-render/archivos): PNG de entrega y limpia, ZIP de Blender y referencia extraída;
- [`capturas/`](https://github.com/Juanmaes83/floorplan-3d/tree/5f77b8bca4514007f4cfd791077d2011f808a9ba/docs/qa/c2-render/capturas): `c2-ev-1…6`;
- [`recorrido-c2.mp4`](https://github.com/Juanmaes83/floorplan-3d/blob/5f77b8bca4514007f4cfd791077d2011f808a9ba/docs/qa/c2-render/recorrido-c2.mp4);
- [`cruzado/`](https://github.com/Juanmaes83/floorplan-3d/tree/5f77b8bca4514007f4cfd791077d2011f808a9ba/docs/qa/c2-render/cruzado): capturas por motor, hoja de contactos, WebM por paradas y PNG.

`evidencia.json` y `cruzado/evidencia-cruzada.json`, con los tamaños, `sha256` y manifiestos de cada archivo, sí van en la PR.

## Archivos reales de la misma vista y revisión (`archivos/`, `evidencia.json`)

Todos son de Dormitorio principal, parada `room:rom_master`, revisión `e33407d8`, con encuadre ajustado.

| Archivo | Qué es |
|---|---|
| `rubik-sota-proyecto-de-ejemplo-dormitorio-principal-re33407d8-entrega-1600x1000.png` | PNG de entrega (compositor existente, banda en ES) |
| `rubik-sota-proyecto-de-ejemplo-dormitorio-principal-re33407d8-limpia-1600x900.png` | Vista limpia nativa |
| `rubik-escena-blender-proyecto-de-ejemplo-dormitorio-principal-re33407d8.zip` | Escena para Blender: GLB, manifiesto con `selection` y `RUBIK_camera`, y `referencia-rubik.png` |
| `referencia-rubik-del-zip.png` | La referencia extraída del ZIP |
| `rubik-sota-example-project-living-room-re33407d8-entrega-1600x1000.png` | PNG de entrega en **inglés**, generado en el móvil: «1 room · Approx. usable area 21.5 m² · Indicative image created with Rubik Sota» |

**Una cámara para todas las salidas.** La pose confirmada, la del PNG y la de `RUBIK_camera` coinciden:
- confirmada frente a PNG: diferencia máxima de 8,9 × 10⁻¹⁶ m;
- PNG frente a manifiesto: 2,4 × 10⁻⁷ m (redondeo del manifiesto a µm).

Las revisiones de tarjeta, PNG, ZIP y manifiesto son `e33407d8`. La deriva que vio la auditoría venía de la inercia de OrbitControls y del reencuadre del PNG. Se corrigió en `presentationRestorePose` y en `deliveryShot({frame:false})`.

**IA simulada:**
- Abrir el diálogo hace **0 peticiones**.
- Con la captura 1 se genera su resultado (`c2-ev-3`).
- Después se reencuadra y se vuelve a capturar con la misma luz y estilo:
  - la comparación de la captura nueva queda **vacía** (`c2-ev-4`), sin el resultado anterior;
  - al generar, muestra **su** antes/después (`c2-ev-5`).
- Las claves terminan en `cap1-…` y `cap2-…`.

## Pruebas en Chromium (headless con SwiftShader, Linux, sin `RENDER_TIME_SCALE`)

`tests/c2-render-estancia.browser.test.cjs` está registrada en el shard histórico `render-estancia`. El 03/12/2026 pasó **8/8 en 900 s**. Después de `a56588d2` se repitieron C2-A y C2-B sobre `14a5f61e`: 2/2.

| Caso | Qué demuestra | Resultado |
|---|---|---|
| C2-A · Visor 3D, 1440 ES | Abre con tarjetas con miniatura real. Al elegir Dormitorio y ajustar el encuadre, la pose se mide en el clic de confirmación. Produce el PNG y el ZIP con la misma cámara y revisión, con el alcance de la luz y sin que el Asistente tape controles. Con IA simulada: reencuadre y nueva captura, cada una con su antes/después y el anterior retirado. Ante un cambio de revisión no etiqueta nada. Escape restaura | ok (89 s) |
| C2-B · Entregar, móvil 390 EN táctil | Salón, PNG, alcance en EN. Sin solapes del Asistente. Al volver a Entregar se restaura la suspensión del visor y el foco | ok (22 s) |
| C2-C · Presentación y capítulo, 1440 ES | MP4 cinematográfico real. Desde el capítulo Dormitorio, la etiqueta «… de esta estancia» y su tarjeta elegida y visible. Después Salón y vuelta al mismo segundo y botón | ok (644 s) |
| C2-D · Dos plantas con la misma estancia | En dos variantes: misma ID y IDs distintas. En cada planta:<ul><li>Captura, PNG de entrega y vista limpia con la planta en el nombre.</li><li>ZIP de Blender con `levelId`, `levelName`, `projectId`, `roomId`, revisión y planta activa de esa planta, y la misma cámara que el PNG.</li><li>IA simulada con título «Render IA · Cocina · Planta», `viewId` con la planta y nombre de descarga propio.</li></ul>Los hashes de PNG, GLB y referencia y los límites difieren entre plantas. Al terminar se vuelve a la planta de origen, con el edificio y el historial intactos | ok (2 variantes, 22 s + 22 s) |
| C2-E · Sin 3D | Lo explica y no cambia el proyecto | ok (2 s) |
| C2-G · Vigencia al USAR una imagen ya generada | **Durante la espera:** la prueba pausa la composición y el reescalado justo después de generar el archivo y antes de entregarlo. Así reproduce la carrera de la auditoría de Codex.<ul><li>Si todo sigue vigente, el archivo sale.</li><li>Si cambia la revisión durante la composición, el 2K o el 4K de Render, no sale nada.</li><li>Si cambia el proyecto (copia) durante la composición, no sale nada.</li><li>Si se cierra y reabre el diálogo durante el 4K, no sale nada y el diálogo reabierto queda intacto. En él, la descarga vigente sí funciona.</li></ul>Sin la corrección, falla en W1 (IA) y en R (Render). **Antes de pulsar**, con dos resultados:<ul><li>Tras un cambio de revisión, «Descargar», 2K/4K y las alternativas se niegan con el mensaje «…esta imagen no se descarga ni se usa…». No sale ningún archivo.</li><li>Al deshacer el cambio se reutiliza la imagen guardada, sin nueva petición.</li><li>Al cerrar, Render marca la captura como de otra revisión y deshabilita la IA.</li><li>En una copia del proyecto, la imagen generada en el original no se descarga.</li></ul>Sin la corrección de `ai-render-ui.js`, la prueba falla | ok (46 s) |
| C2-F · Vigencia de la IA | 0 peticiones al abrir. Cambio de revisión con el diálogo abierto: no se envía nada. Cambio de revisión mientras llega la respuesta: no se guarda ni se compara. Cambio de proyecto (copia): no se envía nada y se respeta la navegación nueva | ok (53 s) |

**Regresiones en esta rama** (03/12/2026, sobre `e9376e69` y su trabajo sin publicar). Después de la corrección en EN (`a56588d2`) se repitieron las que tocan las etiquetas: `render-ia-resolucion`, `render-styles`, C2-A, C2-B y X4:
- `ai-render` 1/1, `render-ia-resolucion` 2/2, `scene-export` 8/8.
- `client-share` (B1) 2/2, `share-link` (B4) 1/1, `tour-video` (B3) 6/6.
- `professional-entry` 10/10, `welcome-capabilities` 8/8, `no-chinese-display` 7/7.
- `share-withdraw` (S2) 2/2, `gov08-s3-expiry` (S3) 4/4, `c1-home-video-capitulos` 3/3.
- Pruebas puras:
  - `delivery-image`: 6/6;
  - `ai-render-api`: 14/14;
  - `scene-delivery`: 5/5;
  - `scene-delivery-kit`: 6/6;
  - `blender-review-core`: 7/7;
  - `render-styles`: 3/3, con la etiqueta 2K/4K en EN.
- Guarda de cobertura: 0 sin cubrir (229 archivos).

**Regresión encontrada en CI de #342 y corregida (03/12/2026).** R2 P16 1440×900 de `presentation.browser.test.cjs` fallaba en `7c92b5d1`: el acceso de Render añadía una fila a las herramientas de la tarjeta de Presentación en escritorio y la parada activa quedaba bajo el borde. `js/presentation-ui.js` mantiene ahora la parada activa a la vista desplazando solo el cuerpo de la tarjeta. P16 5/5 en local; detalle en [HANDOFF.md](HANDOFF.md#relevo-nocturno-del-03122026-c21).

## Recorridos cruzados: Chromium, Firefox y WebKit

`tests/c2-render-cruzado.browser.test.cjs` (shard histórico `render-cruzado`) usa `tests/helpers/c2-render-kit.cjs`.
- El motor se elige con `RENDER_ENGINE`.
- La IA es simulada: `/api/render` está interceptado y cualquier otra petición externa se aborta y hace fallar la prueba.
- Cada caso empieza registrando lo que el navegador ofrece de verdad: WebGL, H.264 en WebCodecs y MediaRecorder. Si falta una capacidad, el caso se omite y dice cuál falta. No se finge.

| Caso | Qué demuestra |
|---|---|
| X0 · sin 3D | Render explica por qué no hay tarjetas. La Presentación no arranca y lo avisa («3D no disponible. Puedes seguir editando en 2D.»). El archivo para el cliente se descarga con su CSP. El proyecto no cambia |
| X1 · Presentación → estancia | Desde la parada Dormitorio principal, «Preparar entrega de esta estancia» abre Render con esa parada elegida. Produce el PNG de entrega 1600 × 1000, la vista limpia 1600 × 900, el ZIP (`stopId`, `roomId`, revisión y la misma cámara que el PNG) y la IA simulada (0 peticiones al abrir, una al generar, comparación con la clave de esa captura). Escape vuelve a la misma parada, pose y botón |
| X2 · vídeo real | Graba un MP4 cinematográfico real. Desde el capítulo Dormitorio principal, Render se abre con su tarjeta y produce el PNG. Al cerrar, el vídeo vuelve al mismo segundo (< 0,05 s) con el foco en «Preparar entrega…» |
| X3 · sin H.264 | Sin WebCodecs H.264, el modo cinematográfico aparece deshabilitado con su motivo y queda la grabación «Por paradas» (MediaRecorder): se graba, se descarga y «Preparar entrega de esta vista» vuelve al mismo segundo. Si el navegador tampoco tiene MediaRecorder (WebKit), «Grabar vídeo» queda deshabilitado con el texto «Este navegador no puede grabar el recorrido. Prueba en otro navegador.». En los dos casos, Render sigue disponible desde la Presentación |
| X4 · móvil 390 EN táctil | Entregar → Render → Living Room → vista limpia. La etiqueta 4K va en inglés y cabe en el panel, sin español ni chino visibles. Al cerrar, el foco vuelve a Entregar |
| X5 · IA simulada | Un cambio de revisión impide enviar (0 peticiones). En otro proyecto (copia) no se descarga la imagen ya generada |

| Motor | Cómo se ejecuta | Capacidades reales | X0 | X1 | X2 | X3 | X4 | X5 |
|---|---|---|---|---|---|---|---|---|
| WebKit 26.6 | headless | 3D, H.264, sin MediaRecorder | ok | ok | ok (MP4 real, 337 s) | ok (sin grabación, explicado) | ok | ok |
| Firefox 155 | headless | sin 3D | ok (sin 3D natural) | omitido | omitido | omitido | omitido | omitido |
| Firefox 155 | con ventana (`xvfb-run`, llvmpipe) | 3D, H.264, MediaRecorder | ok | ok | ok (MP4 real, 339 s) | ok (WebM por paradas, 10 s) | ok | ok |
| Chromium 153 | headless (SwiftShader) | 3D, H.264, MediaRecorder | ok | ok | ok (MP4 real, 617 s) | ok (por paradas) | ok | ok |

- En X0, la falta de 3D se fuerza en los motores que sí tienen WebGL. En Firefox headless, la falta es natural.
- En X3, la falta de H.264 se simula retirando WebCodecs, porque los tres motores lo ofrecen en `http://127.0.0.1`.
- Hay evidencia en [`cruzado/`](https://github.com/Juanmaes83/floorplan-3d/tree/5f77b8bca4514007f4cfd791077d2011f808a9ba/docs/qa/c2-render/cruzado): capturas por motor, una hoja de contactos de WebKit y Firefox, la vista limpia en EN de Firefox, el PNG de entrega de WebKit y el WebM por paradas de Firefox sin H.264.
- En [`evidencia-cruzada.json`](cruzado/evidencia-cruzada.json) están las versiones, las capacidades y los resultados con su duración. También el tamaño, el `sha256` y los píxeles de cada archivo descargado, y el resumen del manifiesto de cada ZIP: mismo `stopId`, `roomId`, revisión y cámara en los tres motores.

**Fallo encontrado y corregido** (`a56588d2`). En EN, el botón 4K de Render y los de 2K/4K de la IA decían «Download 4K **reescalado desde** …». El texto venía de `js/render-resolution.js`, que estaba solo en español en master. A 390 px, además, el botón se salía del panel. Ahora `options(w, h, lang)` traduce la etiqueta y, sin idioma, sigue en español, así que `render-ia-resolucion` no cambia. X4 lo comprueba en los tres motores.

**Grabador y reproductor (#340).** En Firefox y WebKit no apareció ningún fallo en el código compartido con #340 (`tour-video-ui.js`, `presentation-film.js`, `tour-recorder.js`). No se ha cambiado nada de eso en este corte.

### Decisión del propietario (03/12/2026): encuadre centrado de entrega

Se conserva el encuadre centrado de entrega. La **previa de Render es la referencia de la salida**, y el ajuste manual llega al PNG, al ZIP y a la captura que usa la IA.
- **C2-A lo comprueba:**
  - la pose confirmada es la misma en el PNG y en `RUBIK_camera`;
  - la previa de Render, la vista limpia descargada y la imagen «real» del diálogo de IA son los mismos bytes (`sha256`).
- **X1 lo mide al venir de la Presentación:**
  - el visor de la Presentación encuadra en la zona libre junto a su tarjeta: `5.834, 4.667, −4.182`;
  - la entrega va centrada: `5.639, 4.398, −3.595`;
  - es igual en los tres motores, y al volver se restaura la pose de la Presentación.

## Cómo reproducir

```bash
CHROME=/opt/pw-browsers/chromium node --test tests/c2-render-estancia.browser.test.cjs
CHROME=/opt/pw-browsers/chromium node scripts/qa/c2-evidencia.cjs            # archivos, EN y recorrido grabado
CHROME=/opt/pw-browsers/chromium node scripts/qa/c2-evidencia.cjs archivos en # sin el vídeo (unos 3 min)
```

Recorridos cruzados. Firefox y WebKit se instalan una vez con `npx playwright install firefox webkit` y `install-deps`:

```bash
RENDER_ENGINE=chromium CHROME=/opt/pw-browsers/chromium node --test tests/c2-render-cruzado.browser.test.cjs
```

```bash
RENDER_ENGINE=webkit node --test tests/c2-render-cruzado.browser.test.cjs
```

```bash
RENDER_ENGINE=firefox node --test tests/c2-render-cruzado.browser.test.cjs
```

```bash
RENDER_ENGINE=firefox RENDER_HEADED=1 xvfb-run -a -s "-screen 0 1920x1080x24" node --test tests/c2-render-cruzado.browser.test.cjs
```

`QA_SHOTS=<dir>` guarda las capturas y `QA_FILES=<dir>`, los archivos descargados.

## Límites

- Firefox 155 y WebKit 26.6 se han ejecutado en Linux con Playwright: WebKit headless y Firefox headless y con ventana. Safari de macOS/iOS y un móvil físico no se han ejecutado (NOT_RUN). El móvil se emula a 390 × 844 con toque. La ruta física queda preparada en [MOVIL-FISICO.md](MOVIL-FISICO.md).
- En CI, el shard `render-cruzado` solo corre con Chromium, porque el workflow instala solo ese motor. Firefox y WebKit se ejecutan con los comandos de arriba.
- La IA solo es simulada. El proveedor real no se ha llamado.
- Para una estancia, `RUBIK_camera` la encuadra y el ZIP contiene la planta completa, como dice la galería.
- El entorno (Estudio, Jardín, Ciudad) solo se aplica a la captura y a la imagen de referencia. La luz elegida viaja al kit de Blender.
- Quedan para cortes posteriores, con su propio alcance: clip independiente, Dibujo vivo, películas Blender, Blueprint, Despiece y Evolución.
