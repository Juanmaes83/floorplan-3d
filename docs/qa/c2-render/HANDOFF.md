# Corte 2 · Render por estancia · relevo

- **Encargo:** `ENCARGO-CLAUDE-CODE-2-ENTREGABLES-POR-ESTANCIA.md` (`89b521cb`) y su referencia anterior `5bda9361`.
- **Auditoría:** `AUDITORIA-C1-C2-VIDEO-RENDER-2026-12-03.md` (`be6e8820`).
- **Rama:** `claude/c2-render-estilos`. Incluye #340 (`0464ab12`) por fusión (`05d082ff`); la base de master es `e1e7a438`.
- **Estado:** PR en borrador [#342](https://github.com/Juanmaes83/floorplan-3d/pull/342) desde `claude/c2-render-por-estancia` sobre master `0cb5c683`, con el delta exclusivo de Render ([DELTA.md](DELTA.md)). Esta rama conserva la evidencia pesada y el mismo árbol más esa evidencia. Pruebas y matriz en [README.md](README.md). Ruta de móvil físico preparada en [MOVIL-FISICO.md](MOVIL-FISICO.md) (NOT_RUN). Sin fusión: la decide el propietario sobre el SHA exacto.

## Bloqueos de la auditoría y su corrección

| Bloqueo | Corrección | Prueba |
|---|---|---|
| **Identidad de la captura en la IA:** tras reencuadrar y volver a capturar, «Después» mostraba el resultado anterior | Cada captura tiene su id (`cap<n>-…`), que forma parte de la clave de la IA (`aiKey`). La comparación filtra por esa clave | C2-A; evidencia `c2-ev-3…5` |
| **Vigencia al enviar:** con el diálogo abierto, un cambio de muro enviaba la imagen anterior | El diálogo recibe `view.isCurrent()` con la identidad congelada: entrada, proyecto, planta, revisión y captura. Se comprueba antes de calcular la clave, antes del `fetch` y al recibir la respuesta. Hay errores `stale` y `stale-reply` | C2-F: cambio de revisión al enviar y en la respuesta, y cambio de proyecto. 0 peticiones al abrir |
| **Una cámara para todas las salidas:** PNG y ZIP derivaban | `presentationRestorePose` anula la inercia de OrbitControls. `goTo` restaura la pose confirmada y la comprueba. Todas las tomas usan `deliveryShot({frame:false})` | C2-A: pose medida en el clic de confirmación = PNG = `RUBIK_camera`. Evidencia: diferencia de 2,4 × 10⁻⁷ m |
| **Retorno en móvil:** la suspensión del visor no se restauraba a tiempo | `state.restoring` cubre el cierre hasta restaurar planta, vista, luz y suspensión. Después vuelve el foco | C2-B (`suspended:true`, foco en la tarjeta de Entregar) |
| **Cambio de proyecto** | Al cerrar se respeta la navegación nueva: ni foco ni vídeo del proyecto anterior. Solo se retiran la luz y el corte de la preparación | C2-F (`rubik:render-flow-restored` con `moved:true`) |
| **Banda del PNG en EN** | `FloorPlanDeliveryImage.content({lang})`. En ES no cambia nada | `delivery-image` 6/6; PNG EN en `archivos/` |
| **Asistente sobre el diálogo** | Render declara `[data-assistant-inline]` y el acceso va en flujo, sin sticky | C2-A y C2-B: ningún botón visible se solapa |
| **Opciones de luz** | Neutra y Cálida, las de la Presentación. «La del visor» solo aparece fuera de la Presentación. Una nota explica el alcance por salida y se avisa si falta el HDR, como en la Presentación | C2-A y C2-B (`#renderFlowLightScope`) |

Correcciones de prueba que pidió la auditoría:
- la clave de idioma real `rubik-sota-floorplan-lang`;
- esperar a que se actualice la etiqueta del capítulo;
- buscar las estancias por planta e ID (`state.cards[].roomId`).

## Actualización del 03/12/2026: validación cruzada y cierre de vigencia

| Pedido | Resultado | Prueba |
|---|---|---|
| Recorridos en Firefox y WebKit, incluida la salida sin 3D o sin H.264 | WebKit 26.6: 6/6. Firefox 155 con ventana: 6/6. Firefox headless: X0 en verde y el resto omitido por falta real de 3D. Chromium 153: 6/6. Sin 3D: Render lo explica, la Presentación avisa y el archivo para el cliente sigue disponible. Sin H.264: queda la grabación «Por paradas» o, sin MediaRecorder (WebKit), el botón deshabilitado con su motivo. Render sigue disponible en los dos casos | `c2-render-cruzado` X0…X5, [`cruzado/`](https://github.com/Juanmaes83/floorplan-3d/tree/5f77b8bca4514007f4cfd791077d2011f808a9ba/docs/qa/c2-render/cruzado) |
| Dos estancias con el mismo nombre en plantas distintas | Cada planta entrega su PNG, su ZIP (`levelId`, `levelName`, `projectId`, `roomId`, revisión, planta activa, misma cámara) y su IA (título y `viewId` con la planta). Se prueba con IDs iguales y con IDs distintas | C2-D (2 variantes) |
| Una revisión o un proyecto distintos impiden enviar o aplicar una imagen obsoleta | Cerrado un hueco real: una imagen ya mostrada se podía descargar, ampliar a 2K/4K o volver a aplicar tras cambiar de revisión. Ahora todo uso pasa por `isCurrent()` y se niega con «…no se descarga ni se usa…» (`a69e3bc8`). Enviar ya estaba protegido | C2-F, C2-G, X5 |
| Fallo en EN | La etiqueta 2K/4K salía en español y el botón se cortaba a 390 px (`a56588d2`) | `render-styles`, X4 en los tres motores |
| Grabador y reproductor compartidos con #340 | Sin fallos en Firefox ni WebKit. No se ha tocado `tour-video-ui.js` (más allá del acceso ya integrado), `presentation-film.js` ni `tour-recorder.js` | X2, X3 |

**Encuadre (decidido el 03/12/2026):** se conserva el encuadre centrado de entrega. La previa de Render es la referencia, y el ajuste manual llega al PNG, al ZIP y a la captura de la IA (C2-A).

**Carrera de descarga (auditoría de Codex, `e6f47559`).** Corregida en `js/ai-render-ui.js`:
- se conserva la comprobación al pulsar;
- tras componer o reescalar, justo antes de entregar el archivo, se valida otra vez: la sesión del diálogo que inició la operación (cada apertura y cada cierre abren otra), la vista que la inició y el resultado vigente para la entrada, el proyecto y la revisión;
- una respuesta de generación que llega después de cerrar y reabrir no se pinta en el diálogo nuevo.

`js/render-flow-ui.js` aplica la misma regla a PNG, vista limpia, 4K y ZIP. C2-G la cubre durante la espera.

## Relevo nocturno del 03/12/2026 (C2.1)

**CI de la cabeza `7c92b5d1` de #342.** 94 checks en verde al cierre de esta nota, con `project-first`, `delivery-image`, los cuatro `cruzado` (Firefox y WebKit, escritorio y móvil) y `video` entre ellos. Un fallo reproducible:

| Check | Síntoma | Causa | Corrección |
|---|---|---|---|
| [`presentation-regressions (presentation)`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47210109320/job/144624909054) · R2 P16 1440×900 | La parada activa queda bajo el borde de la tarjeta de la Presentación (`stop.bottom` 894,5 > `card.bottom` 882) | El acceso «Preparar entrega de esta vista» de Render añade una fila a las herramientas del profesional, que en escritorio se apilan sobre las paradas. En master pasa con unos 40 px de margen; con Contexto exterior y Material visibles fallaría igual | `js/presentation-ui.js`: en la tarjeta de escritorio, el cuerpo se desplaza lo justo para mantener la parada activa a la vista (la cabecera y «Volver a editar» no se mueven). Móvil y pantallas bajas conservan su regla. Nunca durante un lote |

Reproducción local, Chromium 153: P16 1440×900 falla en `7c92b5d1` y pasa con la corrección. P16, 5/5 en los cuatro tamaños y en la variante de idioma.

**Pruebas locales sobre el árbol de `7c92b5d1`** (Chromium 153, Linux, render por CPU):

| Suite | Resultado |
|---|---|
| `c2-render-estancia` (C2-A…G) | 8/8 en 919 s |
| `ai-render`, `render-ia-resolucion`, `scene-export` | 1/1, 2/2 y 8/8 |
| `c2-render-cruzado` X1, X4, X5 | 3/3 |
| `delivery-image`, `ai-render-api`, `render-styles` | 6/6, 14/14 y 3/3 |

**Qué queda acreditado.** La regresión de descarga obsoleta al cambiar de proyecto, de revisión o de diálogo durante la espera (C2-G). La coherencia de encuadre entre previa, PNG, ZIP y fuente de la IA, comparada por bytes (C2-A). La IA sigue simulada.

**Móvil físico: NOT_RUN.** No hay teléfono en este entorno. La ruta capítulo de vídeo → Preparar entrega → revisar encuadre y descargar → volver al mismo segundo y control está en [MOVIL-FISICO.md](MOVIL-FISICO.md), con la Preview del SHA y lo que hay que anotar.

## Siguiente paso

1. Codex repite G7 sobre la nueva cabeza de #342: CI `contract`, `project-first`, `presentation-regressions (presentation)` y los shards `render-estancia` y `render-cruzado`.
2. Codex o Juanma ejecutan [MOVIL-FISICO.md](MOVIL-FISICO.md) en un Android y un iPhone sobre la Preview de esa cabeza.
3. Con ambas cosas, Juanma decide la fusión del SHA exacto. Producción es otra decisión.
4. Cortes posteriores, cada uno con su alcance demostrado: clip independiente, Dibujo vivo, películas Blender, Blueprint, Despiece y Evolución.
