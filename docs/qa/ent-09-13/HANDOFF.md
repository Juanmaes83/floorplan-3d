# ENT-09 · Paleta y ENT-13 · Fachada en la entrega al cliente · relevo

- **Encargo:** «Encargo para Claude Code 2 · Materiales y fachada en la entrega al cliente» (09 · Paleta y 13 · Fachada).
- **Repositorio y rama:** `Juanmaes83/floorplan-3d`, `claude/compassionate-galileo-mlgigy`.
- **Base:** master `133c3a09` («Integrar Gesture Labs V2 en Entregar (#343)»).
- **Commits del corte**, identificables por separado:

| Pieza | Commit | Contenido |
|---|---|---|
| 09 · Paleta | `0ba077890bf9b15fd4d28781007784d70eafbded` | P5 → paleta → pieza de entrega → D3 / PDF / HTML / P7 → observación |
| 13 · Fachada | `20fc773a8296f7b542d367501b9f665dc6b29332` | Render → fachada → comparación → comprobaciones → «Fachada y acceso» |
| QA conjunta y CI | `f96f74c382bc277620e0f34819f870e0a549451a` | Una entrega con las dos piezas, enlace P7 real, límite de 4 MB; pruebas en «Project-First regressions» |
| Regresión C2 y relevo | `6912de918cc6e051fe715ada597c3cd04eee02aa` y el commit de evidencia | La lista de tarjetas de `c2-render-estancia` incluye las fachadas; este documento y su evidencia |

PR en borrador: [Juanmaes83/floorplan-3d#344](https://github.com/Juanmaes83/floorplan-3d/pull/344). El SHA y el árbol finales, junto con la CI de ese SHA, se publican en el PR. Esta nota no cita su propio commit.

- **Fuera del alcance de este corte:** fusión, despliegue, activación, migración o gasto. No se ha hecho ninguna llamada real al proveedor de imagen. La revisión de aceptación y la fusión corresponden a Codex y Juanma.

## Qué se entrega

### 09 · Paleta propuesta desde una referencia

1. **Entregar → P5 · Material board → «Paleta propuesta desde una referencia».** «Abrir imagen de referencia» carga la imagen del navegador; no se sube.
2. El profesional toma muestras de dos maneras:
   - tocando la imagen: la muestra se incluye y se puede nombrar;
   - con las sugerencias automáticas (k-means determinista), que empiezan **sin incluir**: elige el profesional.
3. Cada muestra lleva:
   - nombre (obligatorio para entregar);
   - superficie o uso: suelo, pared, carpintería, textil, mobiliario, metal o acento;
   - nota breve;
   - opcionalmente, un producto: una superficie de la biblioteca o un producto del catálogo, con su `selectionHash` congelado.

   Admite hasta 6 muestras.
4. **Tablero de 1600 × 1100.**
   - A la izquierda va «**Paleta propuesta**» (lo que propone el profesional). A la derecha, «**Acabados del proyecto**» (lo que ya tiene el modelo, de `FloorPlanMoodboard.derive`).
   - El pie lleva la versión del proyecto.
   - La imagen fuente **se queda en preparación**. Solo viaja si se marca «Incluir la imagen de referencia en la entrega»; entonces se recodifica sin metadatos, a JPEG de 1600 px como máximo.
5. «**Vista previa del tablero**» → «**Añadir a la entrega**». El botón se invalida con cualquier cambio posterior.

### 13 · Fachada o acceso desde Render

1. **Entregar → Render.** Aparece una tarjeta por cada fachada que demuestra el modelo, con el mismo cálculo que la Presentación (`FloorPlanPresentationElevation`).
   - La **principal** va primero: la que tiene más superficie de huecos reales.
   - La cámara es exterior, a 1,6 m, ligeramente oblicua, y encuadra el ancho de la fachada desde su plano.
   - En la «Vista 3D actual», el profesional puede marcar «Es una vista exterior» y encuadrarla a mano, por ejemplo para un acceso o un escaparate concretos.
2. **«Capturar»** produce la captura real del modelo (PNG).
3. **«Imagen con IA»** genera el render orientativo desde **la misma captura**.
   - Envía `scene:'facade'`. El servidor (`api/render.js`) aplica una instrucción **exterior cerrada**:
     - conservar cámara, volumen y forma;
     - conservar puertas, ventanas y escaparates, con su tamaño;
     - conservar escala y alturas de planta;
     - conservar la relación con el suelo y la acera;
     - conservar los rótulos existentes;
     - no inventar texto, rótulos, marcas ni personas.
   - Las alternativas de suelo y paredes son de interior: se ocultan, y el servidor rechaza combinarlas con la fachada (400 `finish`).
   - Se mantienen el acceso por código, el consentimiento y los controles de coste y cuota del flujo real.
4. **«Fachada y acceso para el cliente».**
   - Muestra «Vista del modelo» y «Render orientativo» lado a lado, de la misma cámara, planta y revisión.
   - Se elige qué muestra (fachada, escaparate, acceso u oficinas), un título y una nota.
   - Hay **7 comprobaciones obligatorias** antes de aprobar: luz, acabado, forma, huecos, escala, rótulos existentes y relación con la acera.
   - Se elige **qué ve el cliente**: las dos imágenes etiquetadas, solo el render o solo la vista del modelo.
   - La opción «primera en la galería» queda marcada por defecto.
5. «**Aprobar y añadir a la entrega**» solo funciona si la captura es de la revisión y la planta actuales.

### Camino común al cliente (09 y 13)

- **Pieza de entrega** (`rubik-delivery-pieces/1`, `js/delivery-pieces-core.js`, puro y probado):
  - va ligada al proyecto (`entryId`, `projectId`) y a la revisión (`versionCode`);
  - sus imágenes se guardan en IndexedDB por hash (`entrega/<sha256>`), y los datos en `localStorage`. Si el navegador no permite guardar, se avisa de que no se ha guardado.
  - el proyecto editable no cambia.
- **D3 → Cliente → Revisar el dossier → «Piezas preparadas para el cliente»** muestra el estado de cada pieza (vigente, pendiente de revisar, de otro proyecto) y tiene dos acciones: «Revisada: mantener en la entrega» y «Quitar de la entrega».
- **Dossier PDF, HTML descargable y enlace P7.** Los tres usan el mismo `FloorPlanClientShare.build`.
  - La paleta va en la sección «**Materiales y acabados**».
  - La fachada va en «Imágenes de la vivienda» como «**Fachada y acceso**», y primera si es prioritaria.
- Cada pieza tiene su botón: «**Comentar esta paleta**» o «**Comentar esta fachada**». La observación lleva el ancla `{kind:'view', viewId:'piece:<id>'}` y llega al profesional con el título de la pieza.

## Tres orígenes de imagen, sin confusión

| Origen | Dónde aparece | Cómo se sabe | Estado en este corte |
|---|---|---|---|
| **Captura real del modelo** | «Vista del modelo» | `role:'model-capture'`; el pie dice «Captura real del modelo 3D del proyecto · versión …» | Real, en todas las pruebas (Chromium con SwiftShader) |
| **Render simulado de prueba** | «Render orientativo» en las pruebas | `/api/render` interceptado por Playwright; `model:'simulado-prueba'`, imagen sintética | Todas las pruebas de 13 y la QA conjunta. **Nunca** sale una petición al proveedor |
| **Generación del proveedor** | «Render orientativo» en producción | `role:'render-provider'` con `model`, `style`, `generatedAt` y `scene:'facade'` devueltos por `api/render.js` | **NOT_RUN.** Toda llamada real implica gasto y requiere la autorización correspondiente. El flujo real (código, consentimiento, coste y cuota) no se ha tocado; `api/render.js` está cubierto por `ai-render-api` 14/14 y `ent13-render-scene` 2/2 con `fetch` simulado |

## Rutas exactas para repetir

```bash
export CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome NODE_PATH=/opt/node-tools/node_modules/
```

```bash
node --test tests/delivery-pieces-core.test.cjs tests/ent13-render-scene.test.cjs
```

```bash
QA_ALL=1 ENT_SHOTS=docs/qa/ent-09-13/evidencia node --test --test-concurrency=1 tests/ent09-paleta-entrega.browser.test.cjs tests/ent13-fachada-entrega.browser.test.cjs
```

```bash
ENT_SHOTS=docs/qa/ent-09-13/evidencia ENT_FILES=docs/qa/ent-09-13/evidencia node --test tests/ent-qa-paleta-fachada.browser.test.cjs
```

A mano, en la aplicación:

- **Paleta:** abrir la vivienda de ejemplo.
  1. Entregar → P5 · Material board → «Abrir imagen de referencia».
  2. Tocar el sofá; nombrar y elegir uso; incluir dos sugerencias más.
  3. «Vista previa del tablero» → «Añadir a la entrega».
  4. Recargar.
  5. D3 → Estilo «Cliente» → «Revisar el dossier».
  6. «Materiales y acabados» → «Imprimir / Guardar PDF», o P7 → descargar o publicar el enlace.
- **Fachada:**
  1. Proyecto de una planta → Entregar → Render.
  2. «Fachada …» → «Capturar».
  3. «Imagen con IA» → «Abrir Imagen con IA». Necesita el código del Render IA; **con proveedor real, gasta**.
  4. Cerrar → marcar las 7 comprobaciones → «Aprobar y añadir a la entrega».
  5. D3 como en la paleta.

## Pruebas locales

Entorno: Chromium 1243 headless con SwiftShader, Linux, sobre el árbol de `6912de91`. La evidencia se generó en ese mismo árbol.

| Suite | Resultado | Qué cubre |
|---|---|---|
| `delivery-pieces-core` | 6/6 | Límites, nombres, prioridad única, comprobaciones de fachada, estado ok / stale / other-project, «Mantener», anclas, imagen elegida |
| `ent13-render-scene` | 2/2 | Instrucción exterior cerrada; rechazo de `scene` desconocida y de fachada combinada con suelo o paredes |
| `ent09-paleta-entrega.browser` (`QA_ALL=1`) | 4/4 | Escritorio ES/EN y móvil ES/EN; con y sin referencia; cierre y reapertura; PDF; HTML sin red; observación; otro proyecto |
| `ent13-fachada-entrega.browser` (`QA_ALL=1`) | 5/5 | Local comercial: escritorio ES con las dos imágenes, móvil EN solo con el modelo (sin llamada al proveedor). Oficinas: escritorio EN solo con el render. Reapertura; HTML sin red; «Comentar esta fachada»; importación |
| `ent-qa-paleta-fachada.browser` | 2/2 | Escritorio ES y móvil EN. Una entrega con las dos piezas; enlace P7 con `api/share.js` y `api/view.js` reales; límite de 4 MB; revisión y «Mantener»; quitar; copia enviada y enlace intactos; otro proyecto |
| Regresiones de Material board, D3, P7 y observaciones | 15 suites en verde | `moodboard` (2 + 2), `dossier-cliente` 6, `project-dossier` 3, `client-share` 2, `anchored-comments` 1, `gov08-view-isolation` 8, `share-link` 1, `client-review` 4, `h01-dossier-inventario` 4, `ft3d-8-dossier` 6, `review-anchors` 3, `review-notes-core` 3, `no-chinese-display` 7 |
| Regresiones de Render | 13 suites en verde | `ai-render-api` 14, `render-cost-core` 9, `render-global-quota` 11, `render-styles` 3, `op02-render-demand` 3 + 3, `ai-render` 1, `render-ia-resolucion` 2, `op07-s4b-render` 1, `render-budget` 1, `c2-render-cruzado` 6, `c2-render-estancia` 8/8 (ver abajo) |

**`c2-render-estancia`:**
- C2-A y C2-C comprobaban la lista exacta de tarjetas de la vivienda de ejemplo. Tras añadir las fachadas, fallaban solo por esa expectativa, con las 4 «Fachada …» de más.
- Es un cambio intencionado del producto, así que se ha actualizado la expectativa: estancias, después las fachadas con la principal primero, y por último «Vista 3D actual». No se ha relajado ninguna otra comprobación.
- Tras la corrección: C2-A y C2-C en verde. C2-B y C2-D a C2-G ya pasaban en la ejecución completa sin cambios. Total: 8/8.

## Límites verificados

- **Enlace P7.** El límite es de 4 MB (`LIMIT` en `share-link-ui.js` y `api/share.js`).
  - Una entrega con paleta y fachada pesa unos **383 KB en escritorio y 375 KB en móvil**, con las dos imágenes de fachada y el tablero.
  - Por encima de 4 MB **no se sube nada** y el diálogo lo explica: «El archivo supera 4 MB y no se puede publicar…».
  - Con 12 piezas, el máximo por entrega, el peso depende de las capturas. La alternativa es descargar el HTML.
- **Cambio de revisión.**
  - Todas las piezas pasan a «pendiente de revisar» y **salen de la entrega**.
  - «Revisada: mantener en la entrega» las devuelve con la versión nueva. Es una decisión del profesional, por ejemplo cuando el cambio no afecta a la fachada.
  - El aviso de pendiente se muestra en D3.
- **Cambio de proyecto.** Las piezas son del proyecto en el que se prepararon; otro proyecto no las ve.
- **Retirada.** Quitar una pieza no altera lo ya enviado: el HTML descargado es un archivo cerrado, y el enlace publicado sirve la copia del almacén. Ambas cosas se comprueban en la QA conjunta.
- **Fachadas.**
  - Las tarjetas aparecen solo en proyectos **de una planta**. En un edificio, se usa «Vista 3D actual» marcada como exterior, o «Ajustar».
  - Sin orientación norte en el proyecto, las fachadas se nombran por letra (A–D), sin punto cardinal.
  - En la vivienda de ejemplo, la fachada es ancha y baja (2,8 m) y queda cielo por encima: es el encuadre del ancho completo.
- **Idioma.**
  - No se muestra ningún carácter chino en ES ni en EN: interfaz, dossier, HTML del cliente, enlace y capturas. Lo verifican la guarda y las pruebas.
  - Los nombres de la biblioteca de superficies salen en español también en EN (es su único idioma). Los textos de la pieza los escribe el profesional.
- **No ejecutado (NOT_RUN):**
  - generación real con el proveedor (gasto: requiere autorización);
  - dispositivos físicos (móvil real);
  - Firefox y WebKit para estos recorridos nuevos;
  - el enlace P7 en Vercel con Blob real. Se prueba con las funciones reales sobre un almacén en memoria.

## Evidencia

En `evidencia/`, generada por las rutas de arriba. Todas las capturas se han revisado con el criterio de que no haya chino visible.

- 09:
  - `ent09-p5-paleta-*.png`: P5;
  - `ent09-d3-materiales-*.png`: D3;
  - `ent09-cliente-materiales-*.png` y `ent09-cliente-observacion-*.png`: el archivo del cliente sin red;
  - `ent09-profesional-observacion-*.png`: la observación importada.
- 13:
  - `ent13-render-fachada-*.png`: comparación y comprobaciones;
  - `ent13-d3-fachada-*.png`;
  - `ent13-cliente-fachada-*.png`;
  - `ent13-profesional-observacion-*.png`.
- QA conjunta:
  - `entqa-d3-dos-piezas-*.png`;
  - `entqa-enlace-p7-*.png`: el enlace publicado abierto;
  - `entqa-d3-revision-*.png`: piezas pendientes tras el cambio de revisión.
- **Entrega de ejemplo:** `entrega-ejemplo-paleta-fachada-escritorio-es.html` (383 KB) y `entrega-ejemplo-paleta-fachada-movil-en.html` (375 KB). Es el archivo que recibe el cliente (vivienda de ejemplo: paleta del salón y fachada principal con render **simulado**), se abre sin conexión y permite devolver observaciones.

## Siguiente acción

Revisión de aceptación por Codex y Juanma sobre el PR en borrador. Para validar la generación real de fachada con el proveedor hace falta autorizar el gasto de **una** llamada y repetir la ruta manual de 13 con el código del Render IA.
