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

- `js/presentation-ui.js`: observador de las barras fuera de la entrega de ResizeObserver.
- `tests/client-review.browser.test.cjs`, `tests/share-image.browser.test.cjs`, `tests/tour-recorder.browser.test.cjs`: ruta visible del panel.
- `tests/presentacion-panel.browser.test.cjs`, `tests/presentacion-video-render.browser.test.cjs`: transiciones de la vista previa por su estado real.
- Este README.

## Cómo repetir

Con Playwright y Chromium, `CHROME` apuntando al ejecutable y `THREE_LOCAL_DIR=$PWD/vendor/three`, igual que el job `contract`:

```bash
node --test --test-concurrency=1 tests/a0-browser-residuals.browser.test.cjs tests/client-review.browser.test.cjs tests/share-image.browser.test.cjs tests/tour-recorder.browser.test.cjs tests/presentacion-panel.browser.test.cjs tests/presentacion-video-render.browser.test.cjs
```

Para el runner lento simulado, añadir `VISTA_PREVIA_RETRASO_MS=60000` a las dos últimas.

## Estado a 10/12/2026 y punto de reanudación

**CI sobre `9da3a572`:**
- [Consolidation 48504711767](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48504711767): rojo.
- [8C-D 48504717178](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48504717178): verde.
- [ENT-09/13 48504720801](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48504720801): verde.

Fallos de esa Consolidation y su corrección en el commit siguiente (pendiente de verificación en CI):

| Job / prueba | Fallo en CI | Causa | Corrección |
|---|---|---|---|
| `contract` · `tour-recorder` nº 259 (271/272) | El foco quedaba en `tourVideoClose`. | El diálogo devuelve el foco en su evento `close`, que llega en una tarea posterior; la prueba leía el foco antes. | La prueba espera al evento `close` antes de comprobar el foco. La aserción no cambia. Local: 4/4. |
| `presentacion-panel-estancia` nº 3 y `presentacion-panel` nº 3–4 | «Vistas» o «Capas» tapan el 8,7 % o el 16 % de la maqueta. | Con la medida un fotograma más tarde (corrección del ResizeObserver), la nueva medida reiniciaba la transición de la lente hacia el mismo destino; con fotogramas lentos, `libre()` medía a los 500 ms fijos con la lente aún en movimiento. | Producto (`js/presentation-ui.js`): una medida que llega al destino de la transición en curso no la reinicia (`lensGoal`). Pruebas: `libre()` mide con la imagen quieta (lente, maqueta y panel iguales durante tres fotogramas seguidos). El umbral del 4 % no cambia. |
| `presentacion-panel` nº 1, 5 y 6 | «la vista previa terminó sola cuatro veces» | La vista previa va al reloj real: con fotogramas muy lentos pasa de 0 % al final sin pasos intermedios, y la condición «avance > 0» nunca se cumplía con la vista previa en marcha. | La barra se compara con el avance del último evento, sea 0 % o más. El toque de «Detener vista previa» es real e inmediato (`tap({force:true})` justo tras comprobar que sigue en marcha). El mensaje de fallo incluye el avance de cada pasada. |
| `gesture-labs-v2` · `gesture-lab` nº 10 (18/19) | «el modelo cargado tarde no se instancia 1 !== 0» | No guarda relación con este parche (P11, `gesture-lab/gesture-ui.js`, sin cambios). La prueba pulsa «Volver» tras ver «starting»; si pasan más de 2 s (retraso del modelo simulado) en un runner cargado, el modelo ya se ha creado. Estaba verde en las 8 Consolidation anteriores. | Ninguna: es intermitente. Confirmar en la siguiente Consolidation. |

**Siguiente paso:**
1. Repetir en local: `presentacion-panel` (9/9), `presentacion-panel-estancia` (12/12), `a0-browser-residuals` (21/21) y `gesture-lab` (19/19). `tour-recorder` ya dio 4/4 en local.
2. Lanzar de nuevo Consolidation, 8C-D y ENT-09/13 sobre el SHA nuevo.
3. Actualizar este cuadro con los resultados.
