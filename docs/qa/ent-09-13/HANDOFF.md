# ENT-09 · Paleta y ENT-13 · Fachada en la entrega al cliente · relevo

- **Encargo:** «Encargo para Claude Code 2 · Materiales y fachada en la entrega al cliente» (09 · Paleta y 13 · Fachada).
- **Repositorio y rama:** `Juanmaes83/floorplan-3d`, `claude/compassionate-galileo-mlgigy`.
- **Base:** master `133c3a09` («Integrar Gesture Labs V2 en Entregar (#343)»).
- **Commits del corte**, identificables por separado:

| Pieza | Commit | Contenido |
|---|---|---|
| 09 · Paleta | `0ba077890bf9b15fd4d28781007784d70eafbded` | P5 → paleta → pieza de entrega → D3 / PDF / HTML / P7 → observación |
| 13 · Fachada | `20fc773a8296f7b542d367501b9f665dc6b29332` | Render → fachada → comparación → comprobaciones → «Fachada y acceso» |
| QA conjunta y CI | `f96f74c382bc277620e0f34819f870e0a549451a` | Una entrega con las dos piezas, enlace P7 real, límite de 4 MB. Desde G7, las pruebas van en el workflow propio `ent09-13-entrega-piezas.yml` |
| Regresión C2 y relevo | `6912de918cc6e051fe715ada597c3cd04eee02aa` y el commit de evidencia | La lista de tarjetas de `c2-render-estancia` incluye las fachadas; este documento y su evidencia |

PR en borrador: [Juanmaes83/floorplan-3d#344](https://github.com/Juanmaes83/floorplan-3d/pull/344). El SHA y el árbol finales, junto con la CI de ese SHA, se publican en el PR. Esta nota no cita su propio commit.

- **Fuera del alcance de este corte:** fusión, despliegue, activación, migración o gasto. No se ha hecho ninguna llamada real al proveedor de imagen. La revisión de aceptación y la fusión corresponden a Codex y Juanma.

## Actualización · G7 de Codex sobre `927212ff` (procedencia de la paleta y reapertura de Render)

[Informe de Codex](G7-CODEX-PROCEDENCIA-Y-RETORNO.md). Su corrección `3e3580fa637f3cf6708041d024dc4e9b516073b4` es hija directa de `927212ff` y entra en #344 por avance rápido, sin cambios. Sobre ella, este corte añade la acreditación en móvil y EN y cierra un rojo de sincronización que apareció al repetir las regresiones.

| Criterio | Antes (código de `927212ff`) | Después |
|---|---|---|
| Cambiar de proyecto mientras P5 convierte el tablero en imagen | La paleta de A entra en B **como vigente** (misma revisión). G7-1b falla: «la paleta que se está convirtiendo no entra en B». | P5 fija el destino al pulsar «Añadir a la entrega». Si cambia el proyecto, la planta o la revisión, el alta se cancela con aviso y la entrega de B queda intacta. |
| Cerrar y reabrir Render durante la vuelta a 2D | La galería nueva toma el visor aún en 3D. El cierre anterior lo suspende y el diálogo se queda en «Abriendo la vista 3D…». G7-3b falla: «la apertura espera al retorno anterior». | La apertura espera al retorno anterior y comprueba que siguen el mismo proyecto, planta y área. Se abre una galería con tarjetas y el visor en 3D; al cerrar vuelve a 2D. |
| Captura o variante nueva de fachada | Ya corregido en G7-3 (`22b8960a`). | Las siete comprobaciones son de la imagen nueva: 0 marcadas, «Aprobar y añadir» desactivado. |

**Escritorio y móvil, ES y EN.** Nuevo caso `G7 · <contexto>` en `tests/ent-g7-correcciones.browser.test.cjs`. Recorre los tres criterios con la interfaz real: P5 con toques en móvil, Render cerrado mientras vuelve a 2D y reabierto, y fachada capturada, aprobada y recapturada. Sin `QA_ALL` corre en móvil EN; con `QA_ALL=1` corre también en escritorio EN y móvil ES. El paso G7 del workflow propio usa ahora `QA_ALL=1`. G7-1b y G7-3b cubren el escritorio ES.

**Rojo de sincronización en `c2-render-estancia` C2-F.**
- En la tanda local sobre `3e3580fa`, C2-F agotó sus 900 s en «3 · volver y cerrar Render».
- Repetido en solitario, falló 2 de 7 veces (3 de 8 contando la tanda). Con el mismo código de prueba sobre `927212ff` pasó 7 de 7.
- Con trazas de `close`/`showModal` del diálogo se vio la causa. Render se cierra con Esc y emite `rubik:render-flow-restored` con `{moved:true}` 1 ms después, igual en las dos cabezas. Pero la prueba registraba su escucha con un `page.evaluate` sin esperar y pulsaba Esc a continuación. Chromium puede atender la tecla antes que el `evaluate` pendiente, y el evento llegaba antes que la escucha.
- Corrección en la prueba: la escucha se registra y se espera **antes** de pulsar Esc. La aserción `{moved:true}` no cambia.
- Resultado: 8 de 8, y la consolidación de CI de `3e3580fa` ya pasaba.

**CI de `3e3580fa` en la PR.** 33 workflows, todos en verde salvo [NAV3D V1 · `walk-controls-vs-master`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47510293933/job/145643759934). Diagnóstico de infraestructura, no de 09/13:
- Falla la prueba «desktop controls: keys, Shift, mouse, Esc, resume, focus, leave and return 1440x900» en HEAD y pasa en master. Sus 18 pasos registrados pasan («Pasos nuevos rotos: 0»); cae una aserción interna del caso.
- El mismo caso, con el mismo patrón, ya falló en tres ramas sin relación con 09/13: [`codex/pdf-inspection`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46858418400/job/143380937655), [`claude/integracion-cabecera-entregar`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46064371308/job/140726113535) y [`claude/nav3d-empezar-aqui`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47116175992/job/144287675163).
- En `927212ff` el mismo workflow pasó. El delta `927212ff..3e3580fa` no toca el recorrido 3D.
- No se ha cambiado la prueba. El artefacto `nav3d-walk-controls-3e3580fa…` está en el run.

**Alcance de lo simulado.**
- La IA de fachada usa `/api/render` interceptado con modelo `simulado-prueba`.
- El enlace P7 usa las funciones reales `api/share.js` y `api/view.js` sobre un almacén Blob en memoria, con su límite de 4 MB.
- No se ha hecho ninguna llamada al proveedor ni a Vercel Blob.

**Entrega ya enviada.** La QA conjunta (`ent-qa-paleta-fachada`, cuatro contextos) comprueba que, tras cambiar la revisión, mantener y quitar una pieza, la copia HTML enviada y el enlace publicado conservan su revisión y sus piezas.

**Pruebas sobre `3e3580fa` y la cabeza final** (Chromium 1243, Linux, `QA_ALL=1`):

| Suite | Resultado |
|---|---|
| `delivery-pieces-core` · `ent13-render-scene` | 6/6 · 2/2 |
| `ent-g7-correcciones` (G7-1, G7-1b, G7-2, G7-3b, G7-3 y móvil EN, escritorio EN, móvil ES) | 8/8 |
| `ent09-paleta-entrega` · `ent13-fachada-entrega` | 4/4 · 5/5 |
| `ent-qa-paleta-fachada` (escritorio ES/EN, móvil EN/ES) | 4/4 |
| `project-dossier` · `c2-render-cruzado` · `no-chinese-display` | 3/3 · 6/6 · 7/7 |
| `c2-render-estancia` | 7/8 en la tanda con C2-F bloqueado; tras la corrección, C2-F 8 de 8 en solitario |
| Guardas de CI: cobertura, inventario, `observe` y `prove-workflows` | 0 sin cubrir · 46 workflows y 423 pruebas sin dueños sin resolver · 45 contratos preservados |

Evidencia en [`evidencia/g7-codex/`](evidencia/g7-codex/): TAP del «antes» (`g7-antes-927212ff.tap`) y del «después», traza del bloqueo de C2-F (`c2f-bloqueo-traza.tap`) y las repeticiones (`c2f-repeticiones.txt`), y capturas `g7-matriz-*-fachada-recaptura.png` con la fachada recapturada pendiente.

## Actualización G7 · correcciones de la revisión de Codex (05/12/2026)

Revisión de Codex sobre `d63df1aaedd016335173e20f2f1ff8fcac9bd2db` ([informe](https://github.com/Juanmaes83/floorplan-3d/blob/72477f078337982815ad9f0c3c21c9e2087ff15e/docs/qa/ent-09-13/REVISION-CODEX-2026-12-05.md#correcciones-antes-de-la-revisi%C3%B3n-final)). Se cierran los cuatro puntos sobre la misma base `133c3a09`. Cada fallo de producto tiene una regresión dirigida en `tests/ent-g7-correcciones.browser.test.cjs`, que se ejecutó primero contra el código anterior (falla) y después contra la corrección (pasa).

| Punto | Commit | Antes (código de `d63df1aa`) | Después |
|---|---|---|---|
| G7-1 · Guardado al cambiar de proyecto | `bfb8d5f1bb37a30fa3da719d9a88e0e9a3aa7ddd` | El alta de A, pausada mientras se escribe la imagen, termina en B: `add()` se resuelve sin error. Con dos altas cercanas en B se pierde «Paleta B1». | El alta guarda su destino (entrada, proyecto, planta y revisión) y lo comprueba antes y después de escribir la imagen. Si cambia, cancela con el aviso «Mientras se guardaba la pieza se abrió otro proyecto, otra planta o cambió la revisión: no se ha añadido…», y la lista de B queda intacta. `write()` recibe el destino explícito. Las altas van en cola dentro de la guarda del almacén: se conservan las dos piezas. |
| G7-2 · Vigencia de la paleta | `447bfd584fe4a4017b8aa5dfa54473669cc91920` | Tras cambiar un muro 10 mm y reabrir P5, no hay aviso y «Añadir a la entrega» sigue activo con el tablero anterior. | El tablero guarda su procedencia al componerse. En otra revisión, P5 lo marca pendiente («Este tablero se compuso con la versión X…»), desactiva «Añadir» y ofrece «Regenerar el tablero» o «Mantener este tablero». Si se mantiene, la pieza conserva `versionCode` de origen y registra `verifiedVersion` y `keptAt`. «Revisada: mantener» en D3 también conserva el origen. |
| G7-3 · Aprobación de la fachada | `22b8960ac8b278f473470fcc4ff74059ca9d8f13` | Al recapturar la misma tarjeta siguen marcadas las 7 casillas y «Aprobar y añadir» está activo (estado por tarjeta). | Las comprobaciones son de la salida exacta: captura y variante. Recapturar o generar otra variante las deja pendientes, con aviso. Volver a la misma salida las conserva. El estado editorial va por proyecto y vista, así que otro proyecto no hereda nada. La pieza guarda `source.captureId` y `source.resultId`, y la planta del edificio (`levelContext.levelId`; antes se leía `activeLevelId`, que el getter público no expone). El dossier usa «Imágenes del proyecto» y «Planta del proyecto». |
| G7-4 · CI | `21841e898381a29fd9929a7762fbefa52814ce1e` y `65c305f52b3b890984fbd31a336a5ea91deee27c` | `observe` falla en `prove-workflows.py` («project-first.yml changed execution contracts») y `integration-gate` falla por eso. | `project-first.yml` es idéntico al de la base. Las pruebas del corte y las regresiones G7 van en `.github/workflows/ent09-13-entrega-piezas.yml` (`pull_request`, `push` a master y `workflow_dispatch`). En local: `scripts/ci/*.test.cjs` 34/34; inventario «46 workflows, 423 test files, zero unresolved owners»; «45 original workflow contracts checked»; cobertura de pruebas de navegador con 0 sin cubrir. |

**Regresiones dirigidas** (`tests/ent-g7-correcciones.browser.test.cjs`, Chromium, escritorio 1440 × 900):

- **G7-1:** se abre B mientras se escribe la imagen de A. El alta se rechaza con el aviso, la lista persistida de B es la misma y A no recibe nada. Después, dos altas cercanas en B: están las tres piezas.
- **G7-2:** tablero → cerrar P5 → muro +10 mm → reabrir. El tablero preparado se conserva tal cual, pero pendiente, con las dos versiones y «Añadir» desactivado. «Regenerar» lo compone en la revisión nueva. Otro cambio → «Mantener» → añadir: la pieza tiene la revisión de composición, la de la decisión y su hora. Tras otro cambio, D3 la muestra pendiente; «Revisada: mantener» conserva el origen.
- **G7-3:**
  - Local de una planta: capturar fachada → 7 comprobaciones → otra vista y vuelta: se conservan. Recapturar: 0 marcadas, «Aprobar» desactivado y aviso. Variante nueva del proveedor simulado: pendiente otra vez. Al añadir, la pieza guarda la captura y el resultado aprobados.
  - Dossier del local: «Imágenes del proyecto», sin «de la vivienda».
  - El local convertido en edificio de dos plantas, en la planta baja: la «Vista 3D actual» marcada como exterior empieza pendiente, y la pieza guarda el `levelId` y el nombre de esa planta.
  - Otro proyecto: su fachada empieza sin nada marcado.

- **CI · `project-first` (rojo en `65c305f5`, corregido en `3f895ade87cf897bb2111ed33bafa0612b3dfe17`):** `tests/project-dossier.browser.test.cjs` esperaba «IMÁGENES DE LA VIVIENDA» en escritorio y móvil. La base `133c3a09` mostraba ese rótulo y G7-3 lo cambia a propósito. Se actualizan solo las dos expectativas (orden de secciones y primera sección del estilo cliente); las demás aserciones del dossier no cambian. Ninguna otra prueba ni script depende del rótulo (búsqueda en `tests/` y `scripts/`, mayúsculas y minúsculas).
- **Botones desactivados visibles:** en los diálogos de P5 y Render, un botón principal desactivado se veía igual que uno activo (estilo de la base). En los paneles de 09 y 13 (`.palette-ref`, `.render-flow-facade`) se atenúa, para que «Añadir» y «Aprobar» no parezcan disponibles cuando no lo están.
- **Recorrido conjunto:** se añaden los casos escritorio EN y móvil ES a `ent-qa-paleta-fachada` (con `QA_ALL=1`, como en el workflow). Ya cubre escritorio y móvil emulado, en ES y en EN.

**Pruebas sobre el árbol final** (Chromium 1243 headless, Linux, `QA_ALL=1`):

| Suite | Resultado |
|---|---|
| `delivery-pieces-core` · `ent13-render-scene` | 6/6 · 2/2 |
| `ent-g7-correcciones.browser` | 3/3 |
| `ent09-paleta-entrega.browser` · `ent13-fachada-entrega.browser` | 4/4 · 5/5 |
| `ent-qa-paleta-fachada.browser` (escritorio ES y EN, móvil EN y ES) | 4/4 |
| `project-dossier.browser` | 3/3 |
| `c2-render-estancia.browser` · `c2-render-cruzado.browser` | 8/8 · 6/6 |
| `no-chinese-display.browser` | 7/7 |
| `scripts/ci/*.test.cjs`, inventario, `prove-workflows`, cobertura de navegador | 34/34 · 46 workflows y 423 pruebas sin dueños sin resolver · 45 contratos preservados · 0 sin cubrir |

**Comandos** (desde la raíz; `CHROME` y `NODE_PATH` apuntan al Chromium y al Playwright 1.62.1 locales):

```bash
QA_ALL=1 node --test --test-concurrency=1 tests/delivery-pieces-core.test.cjs tests/ent13-render-scene.test.cjs tests/ent-g7-correcciones.browser.test.cjs tests/ent09-paleta-entrega.browser.test.cjs tests/ent13-fachada-entrega.browser.test.cjs tests/ent-qa-paleta-fachada.browser.test.cjs tests/project-dossier.browser.test.cjs
```

```bash
ENT_SHOTS=out ENT_FILES=out QA_ALL=1 node --test --test-concurrency=1 tests/ent-qa-paleta-fachada.browser.test.cjs tests/ent-g7-correcciones.browser.test.cjs
```

**Evidencia G7** (`evidencia/g7/`):

- `g7-1-antes.txt`, `g7-1-altas-cercanas-antes.txt`, `g7-2-antes.txt` y `g7-3-recaptura-antes.txt`: las regresiones contra el código de `d63df1aa`, que fallan.
  - En G7-3, la reproducción mínima registra: «casillas marcadas 7 · aprobar deshabilitado false» tras recapturar.
- `g7-3-recaptura-despues.txt` («casillas marcadas 0 · aprobar deshabilitado true»), `g7-y-conjunto-despues.txt` y `conjunto-escritorio-movil-es-en-despues.txt`: las mismas pruebas sobre la corrección.
- Capturas:
  - `g7-2-p5-tablero-pendiente.png`: aviso en P5 con las dos versiones, «Regenerar» o «Mantener», y «Añadir» desactivado;
  - `g7-2-d3-pieza-pendiente.png`: la pieza pendiente en D3 con «Revisada: mantener»;
  - `g7-3-render-recaptura-pendiente.png`: aviso de captura nueva y las siete comprobaciones sin marcar.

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
  - La fachada va en «Imágenes del proyecto» como «**Fachada y acceso**», y primera si es prioritaria.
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
  - «Revisada: mantener en la entrega» las devuelve a la entrega. La pieza **conserva su versión de origen** y registra la revisión en que se decidió mantenerla (`verifiedVersion`, `keptAt`). Es una decisión del profesional, por ejemplo cuando el cambio no afecta a la fachada.
  - El tablero de P5 que se compuso en una revisión anterior queda pendiente en P5: hay que regenerarlo o mantenerlo antes de añadirlo (G7-2).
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
  - `entqa-d3-dos-piezas-*.png` (la fachada) y `entqa-d3-paleta-*.png` (la paleta), en escritorio ES y EN y en móvil EN y ES;
  - `entqa-enlace-p7-*.png`: el enlace publicado abierto;
  - `entqa-d3-revision-*.png`: piezas pendientes tras el cambio de revisión.
- **Entrega de ejemplo:** `entrega-ejemplo-paleta-fachada-{escritorio-es,escritorio-en,movil-es,movil-en}.html` (de 375 a 383 KB), regenerados sobre el árbol final. Es el archivo que recibe el cliente (vivienda de ejemplo: paleta del salón y fachada principal con render **simulado**), se abre sin conexión y permite devolver observaciones.

## Siguiente acción

Revisión G7 por Codex sobre el SHA final que figura en la PR. Codex compone con Ferrow cuando entre #345 y lleva la fusión. La aceptación y la fusión corresponden a Codex y Juanma. Para validar la generación real de fachada con el proveedor hace falta autorizar el gasto de **una** llamada y repetir la ruta manual de 13 con el código del Render IA.

**NOT_RUN en G7:**
- generación real con el proveedor (requiere autorización de gasto);
- dispositivos físicos iOS y Android: el móvil está emulado a 390 × 844;
- Firefox y WebKit para estos recorridos;
- enlace P7 en Vercel con Blob real: se usa `api/share.js` y `api/view.js` sobre almacén en memoria;
- impresión física y PDF final inspeccionado: se abre la ventana que se envía a imprimir.
