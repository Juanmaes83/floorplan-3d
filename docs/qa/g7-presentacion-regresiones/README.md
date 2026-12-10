# G7 · Regresiones de Presentación en la candidata de integración

**Rama:** `claude/g7-presentacion-regresiones` · **Base:** `e49b5fb8f8b7d7938a86c6669c84c36271a1daf6` (`codex/integracion-entregar-paisaje-g7`, «Dar 75 minutos al job contract de Consolidation»).
**Referencia:** Consolidation [run 48404282256](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48404282256).
- Job `contract` [148662137951](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48404282256/job/148662137951): 252 correctas y 20 fallos bloqueantes en 42 min.
- Shards históricos en rojo:
  - `details` (`share-image` 0/3);
  - `movil-revision` (`presentacion-panel` 3/9 y `presentacion-video-render` 5/6).
- 8C-D pasó sobre el mismo SHA.

**Estado:** parche para que Codex lo incorpore a su candidata. No hay PR, fusión, activación ni despliegue. No se tocan las ramas de origen, el límite de 75 minutos ni la cobertura de Consolidation (`tests/regression-partitions.json` sin cambios).

## Cuadro de fallos

| Fallo | Causa | Tipo | Corrección | Resultado local |
|---|---|---|---|---|
| `a0-browser-residuals` · 18 casos de ResizeObserver (R1-T02/T02b/T04, hojas del `<body>` en frío, escrituras en la entrega; normal y F0.2b; 1440×900 y 390×844) | `js/presentation-ui.js`: el observador de la cabecera y la barra inferior escribía `--pres-head` y `--pres-dock` en el overlay y en `<html>` **dentro** de la entrega (y medía la geometría dentro de ella), contra el contrato de `js/app-shell.js` (A0 #273). | Producto | El callback solo programa la medida para el fotograma siguiente (una por fotograma) y no reescribe un valor sin cambios. La maqueta, los avisos (`#toast`), «Capas» y el selector se recolocan con el valor medido un fotograma después. | Base `e49b5fb8`: 3/21. Parche: **21/21**, sin aserciones cambiadas. |
| `client-review` nº 92 · Escape sobre «Añadir observación» | La prueba pulsaba `#presentationNote`, que con el panel acordado vive dentro de «Más» (estaba oculto). | Prueba con la navegación anterior | Ruta visible «Más → Añadir observación». Escape cierra la capa activa: primero el diálogo (la presentación sigue y el foco vuelve a «Añadir observación»), después «Más» (foco en «Más») y por último la presentación. | Base: 4/5 (agota los 120 s). Parche: **5/5**. |
| `share-image` · 3 casos | Igual: `#presentationShare` está dentro de «Más». | Prueba con la navegación anterior | «Más → Compartir imagen» con ratón en escritorio y toque en móvil. Se conservan descarga PNG, WhatsApp/correo, diálogo nativo simulado dentro del toque, foco e integridad del proyecto; Escape cierra diálogo, «Más» y presentación en ese orden. | CI base: 0/3. Parche: **3/3**. |
| `tour-recorder` nº 259 · grabar de nuevo | La acción de la cabecera se renombró a «Vídeo» y la prueba esperaba «Grabar vídeo». | Prueba con la navegación anterior | Tras la primera grabación, «Vídeo» (estado `listo`) → «Grabar recorrido» graba de nuevo por la ruta visible. Se comprueba un archivo de vídeo de 1280×720, más de 2 s y con imagen de la escena 3D, que se descarga (más de 20 KB y ffprobe si existe); «Grabar de nuevo» sigue disponible y el foco vuelve a «Vídeo». | Base: 3/4. Parche: **4/4**. |
| `presentacion-panel` · 6 casos del panel (escritorio, vertical y horizontal; ES/EN; ratón, teclado y toque) | Carrera con el final natural de la vista previa, que dura unos segundos y corre en tiempo real. En la CI la prueba leía la barra o pulsaba «Detener» cuando ya había terminado sola. Entonces la barra de exploración ya era visible (`[1,1,1,1]`), el texto ya no estaba o el diálogo del vídeo se había reabierto («sin diálogo encima»: 1). | Prueba dependiente del tiempo | Cada transición se comprueba por su estado real, con un registro en la página de los eventos `floorplan-tour-video-state` (una pasada por vista previa y su avance máximo). Se leen en la misma tarea que confirma que sigue en marcha el texto «Vista previa · n de 2», el avance (mayor que 0 %), «Vídeo» sin «Grabando», la barra de exploración oculta y «Detener vista previa» visible, entera y pulsable. **Final natural** (avance 1): vuelve el diálogo con el foco en «Grabar recorrido», y la prueba lo comprueba y relanza. **Detención** con botón, toque o Esc (avance < 1): vuelve la exploración sin diálogo y con el foco en «Vídeo». Render se abre desde la misma vista (paso 3 de la prueba). | CI base: 3/9. Parche: **9/9**; con el final natural forzado, ver abajo. |
| `presentacion-video-render` nº 1 · escritorio | Misma carrera: el estado se leyó cuando la vista previa ya había terminado (`'Vídeo'` en lugar de «Detener vista previa»). | Prueba dependiente del tiempo | Las lecturas durante la vista previa se hacen en una sola tarea. Si terminó sola, se comprueba el final natural (diálogo con el foco en «Grabar recorrido») y se relanza. También la comprobación de que «Preparar esta vista» no está durante la vista previa. | CI base: 5/6. Parche: **6/6**. |

`VISTA_PREVIA_RETRASO_MS=<ms>` (opcional, solo en estas dos pruebas) reproduce un runner lento: el primer intento espera hasta que la vista previa termina sola, se comprueba ese final natural y después se detiene por botón, toque o Esc.

Resultados locales con `VISTA_PREVIA_RETRASO_MS=60000`:
- `presentacion-panel`: **9/9**. Los seis casos del panel comprueban un final natural y después la detención (botón, Esc o toque).
- `presentacion-video-render`: **6/6**, con un final natural comprobado en escritorio y en móvil.

Sin el retraso, las dos pruebas dan 9/9 y 6/6 sin finales naturales. En la base, con un solo núcleo (`taskset -c 0`), también pasan en local: el fallo depende del reparto de tiempo del runner de la CI, no de la carga local.

## Archivos modificados

- `js/presentation-ui.js`: observador de las barras fuera de la entrega de ResizeObserver; una medida que llega al destino de la transición de la lente en curso no la reinicia (`lensGoal`).
- `tests/client-review.browser.test.cjs`, `tests/share-image.browser.test.cjs`, `tests/tour-recorder.browser.test.cjs`: ruta visible del panel; `tour-recorder` espera al evento `close` del diálogo antes de comprobar el foco.
- `tests/presentacion-panel.browser.test.cjs`, `tests/presentacion-video-render.browser.test.cjs`: transiciones de la vista previa por su estado real, leídas y detenidas dentro de un fotograma; el toque va a las coordenadas medidas en ese fotograma.
- `tests/presentacion-panel-estancia.browser.test.cjs`: `libre()` mide con la imagen quieta.
- Este README.

## Cómo repetir

Con Playwright y Chromium, `CHROME` apuntando al ejecutable y `THREE_LOCAL_DIR=$PWD/vendor/three`, igual que el job `contract`:

```bash
node --test --test-concurrency=1 tests/a0-browser-residuals.browser.test.cjs tests/client-review.browser.test.cjs tests/share-image.browser.test.cjs tests/tour-recorder.browser.test.cjs tests/presentacion-panel.browser.test.cjs tests/presentacion-video-render.browser.test.cjs
```

Para el runner lento simulado, añadir `VISTA_PREVIA_RETRASO_MS=60000` a las dos últimas.

## Estado a 10/12/2026 y punto de reanudación

### Historial de la CI

| SHA | Consolidation | `contract` | Shards en rojo | 8C-D | ENT-09/13 |
|---|---|---|---|---|---|
| `9da3a572` | [48504711767](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48504711767) rojo | 271/272 (`tour-recorder` nº 259) | `presentacion-panel` 4/9, `presentacion-panel-estancia` 11/12, `gesture-lab` 18/19 | [verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48504717178) | [verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48504720801) |
| `8178ecbc` | [48516015886](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48516015886) verde | verde | `movil-revision`: `presentacion-panel` 6/9, `presentacion-video-render` 5/6 | [verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48516020462) | [verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48516024915) |
| `602166cd` | [48535861838](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48535861838) verde | verde (53 min) | `movil-revision`: `presentacion-panel` 8/9 (horizontal · es · toque) | [verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48535865403) | [verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48535868696) |
| **`e8f4f4a3`** | [**48545885708**](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48545885708) **verde** | **verde (45 min)** | `movil-revision` **verde** (9/9 y 6/6). Rojos ajenos: `editor` (`opening-contextual` nº 3) y `gesture-labs-v2` (`gesture-lab` nº 19), en verde al reintentarlos: **29/29**. | [**verde**](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48545889924) | [**verde**](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48545894683) |

En `9da3a572` y `8178ecbc` también estaban en verde `presentacion-panel-estancia` (12/12), `details` (con `share-image`) y el resto de shards.

### Fallos posteriores a `8178ecbc` y su corrección

| Prueba (CI) | Fallo | Causa | Corrección | Resultado |
|---|---|---|---|---|
| `presentacion-panel` nº 1–2 (escritorio, ratón y teclado) y `presentacion-video-render` nº 1 (escritorio), CI de `8178ecbc` | «la vista previa terminó sola cuatro veces antes de poder detenerla», con un avance visto de 0,43 → 0,77 → 1; «terminó sola antes de poder leerla». | En el runner sin GPU cada fotograma de la vista previa tarda segundos y ocupa el hilo principal. Las evaluaciones sueltas de la prueba (leer el estado y, después, pulsar «Detener») no entraban hasta que la vista previa había terminado sola. Los callbacks de fotograma sí se ejecutan. | Solo pruebas (`602166cd`), con las mismas aserciones. La lectura se **arma antes** de lanzar la vista previa y se hace **dentro de un fotograma** (`waitForFunction` con `polling:'raf'`), en la misma tarea en que se comprueba que sigue en marcha. Con ratón el botón y con teclado Esc se pulsan en ese mismo fotograma. Si es final natural o detención lo decide lo que hace el producto: si vuelve o no el diálogo del vídeo. | CI de `602166cd`: escritorio en verde sin ningún final natural; `presentacion-video-render` 6/6. |
| `presentacion-panel` nº 5 (horizontal · es · toque), CI de `8178ecbc` y `602166cd` | `finalNatural` agota 90 s; después, cuatro vistas previas completas (unos 16 fotogramas cada una) sin que llegue el toque. | 1) Un toque tardío caía sobre el diálogo del vídeo que vuelve al terminar. 2) `locator.tap()` consulta antes la página para localizar el botón, y esas consultas esperan como cualquier evaluación. | Solo prueba. 1) `602166cd`: una guarda descarta el toque que llega cuando la vista previa ya terminó, y esa pasada cuenta como final natural. 2) `e8f4f4a3`: el toque real se envía con `touchscreen.tap` a las coordenadas del centro del botón medidas en el fotograma de la lectura. | CI de `e8f4f4a3`: **9/9**. En local, los cuatro casos táctiles se detienen al primer intento. |
| `editor` · `opening-contextual` nº 3 (844×390), CI de `e8f4f4a3` | «false !== true» en la línea 124: tocar una puerta en el plano no abre su panel. | Ajeno al parche: entre `602166cd` (verde) y `e8f4f4a3` solo cambian `presentacion-panel` y `presentacion-video-render`. En verde en las Consolidation de `e49b5fb8`, `8178ecbc` y `602166cd`. | Ninguna: es intermitente. | Reintento: 9/9. |
| `gesture-labs-v2` · `gesture-lab` nº 19, CI de `e8f4f4a3` | `waitForFunction` agota 60 s (movimiento reducido, vuelta al editor en 3D). | Ajeno al parche: P11, `gesture-lab/` sin cambios. En `9da3a572` falló el nº 10 y en `8178ecbc` y `602166cd` pasó entero. | Ninguna: es intermitente. | Reintento: 19/19. |

**Ralentizar la CPU no reproduce la CI.** Con la CPU de la página seis veces más lenta (`Emulation.setCPUThrottlingRate`), la versión de `8178ecbc` de `presentacion-video-render` pasa 6/6 en local. El cuello de botella del runner está en el dibujo por software (SwiftShader), no en el JavaScript de la página. Por eso no se deja ese gancho en las pruebas. `VISTA_PREVIA_RETRASO_MS` sigue disponible para forzar y comprobar el final natural.

### Resultados locales sobre `e8f4f4a3`

Mismo entorno que el job `contract` (Chromium 1243, `THREE_LOCAL_DIR`, `--test-concurrency=1`):

| Suite | Resultado |
|---|---|
| `a0-browser-residuals` | 21/21 |
| `client-review` | 5/5 |
| `share-image` | 3/3 |
| `tour-recorder` | 4/4 |
| `presentacion-panel` | 9/9. Con `VISTA_PREVIA_RETRASO_MS=60000`: 9/9, y cada caso comprueba un final natural antes de detenerla. |
| `presentacion-video-render` | 6/6. Con `VISTA_PREVIA_RETRASO_MS=60000`: 6/6, con un final natural por dispositivo. |
| `presentacion-panel-estancia` | 12/12 |
| `gesture-lab` | 19/19 |

Las suites del parche que no cambian entre `8178ecbc` y `e8f4f4a3` (`a0-browser-residuals`, `client-review`, `share-image`, `tour-recorder`, `presentacion-panel-estancia` y `gesture-lab`) se ejecutaron sobre `8178ecbc`. El código del producto es el mismo.

### Reintento de los dos rojos ajenos

Se relanzaron solo los jobs fallidos de [48545885708](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48545885708) (intento 2), sobre el mismo SHA y sin cambios:
- `editor`: verde, con `opening-contextual` 9/9.
- `gesture-labs-v2`: verde, con `gesture-lab` 19/19.

En el intento 2 están en verde los **29 de 29 jobs** de Consolidation. Los dos rojos del intento 1 fueron intermitentes y ajenos al parche.

### Convivencia con Entregar y Paisaje urbano

8C-D (terreno y Paisaje urbano) y ENT-09/13 (piezas de Entregar) en verde sobre `e8f4f4a3`. `js/presentation-ui.js` es el único archivo de producto del parche.

### Siguiente paso

1. Codex revisa `e8f4f4a3` (código) y el commit de este README, y los incorpora a `codex/integracion-entregar-paisaje-g7`.
2. Codex y Juanma deciden la fusión y Producción. No hay PR, fusión ni despliegue.
3. Si al integrarlo reaparece un rojo en `movil-revision`, descargar el TAP del artefacto `historical-movil-revision-<SHA>`. El texto del fallo incluye el avance de cada pasada.
