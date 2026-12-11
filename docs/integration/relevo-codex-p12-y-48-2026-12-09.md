# Relevo a Codex · acceso «Elegir efecto» (P12) y resultados de #48 · 09/12/2026

Para: Codex (revisión e integración G7). Supervisan y validan: Codex y Juanma.
Fusión, enlace público compartido y Producción: bajo su control. Este relevo no autoriza ninguna de esas acciones.

## 1. Acceso «Elegir efecto» en P12 · contrato que debe respetar la otra cuenta

La otra cuenta termina los fallos del panel de Presentación 3D y luego los accesos de Entregar.
Si reubica, renombra o envuelve el acceso de P12, debe conservar la ruta, el estado y la salida que se describen aquí.
Fuente: `js/pelicula-efectos-ui.js`, `js/scene-export-ui.js` y `js/professional-workspace-ui.js` en `claude/paisaje-entorno-urbano`.

### Ruta

| Elemento | Contrato | Código |
|---|---|---|
| Índice de Entregar | La tarjeta pertenece al grupo `experience` con el código **P12** (módulo `pelicula-efectos`). | `professional-workspace-ui.js:132` |
| Tarjeta | `#peliculaEfectosCard` (`data-module="pelicula-efectos"`) con estado `#peliculaEfectosState` (`role=status`): «Revisión activa: …». | `pelicula-efectos-ui.js:61-71` |
| Acceso | Botón `#peliculaEfectosOpen` «Elegir efecto» / «Choose effect», `data-route="pelicula-efectos"`. Lo abre `launch(() => open(), 'pelicula-efectos')` del área profesional, que devuelve el foco y el desplazamiento al cerrar. | `:66-67`, `professional-workspace-ui.js:59` |
| Acceso secundario | `#peliculaEfectosExample` «Ver del mapa al 3D», `data-route="pelicula-example"`. Abre el ejemplo sin tocar el proyecto. | `:68-70` |
| API | `RubikPeliculaEfectos.openDeliver(id)` cierra la bienvenida, pulsa `#workArea-deliver` y abre el diálogo con `id` preseleccionado. Es la entrada desde la portada (`#peliculaEfectosPrepare`). | `:184`, `:45` |

### Estado

- El diálogo es `#peliculaEfectosDialog`. `data-state` toma los valores `choose`, `example` o `confirm` (`:81-82`, `:138`).
- `RubikPeliculaEfectos.state()` devuelve `{ selected, dialog }` (`:184`).
- Entorno urbano en «Desde el paisaje»: caja `#peliculaUrban[data-urban]` con uno de estos valores (`:108-118`, `urban-context-ui.js:120-121`):
  - `ready`
  - `not-loaded`: guardado pero no cargado en esta sesión;
  - `absent`
  - `parcel`: sin parcela.
- `#peliculaUrbanToggle`: si el valor es `ready`, está marcado por defecto; en cualquier otro caso, desactivado. La línea informativa es `#peliculaUrbanInfo`.
- En la confirmación, `#peliculaConfirmUrban[data-urban=on|off]` describe el entorno que llevará el paquete (`:143`).
- El acceso **no escribe en el proyecto**. Hacerlo invalidaría la huella con la que se comprueba la salida.

### Salida

1. `#peliculaGo` «Descargar el paquete para Blender» guarda `RubikPeliculaEfectos._last` (`:151`) con estos campos:
   - `effect`, `profile`, `script`;
   - `urban`: `true` solo en «Desde el paisaje» con la casilla marcada;
   - `entryId`, `projectId`;
   - `fingerprint = RubikSceneDelivery.canonical(project)`.

   Después cierra el diálogo y pulsa `#sceneExportOpen` (T1 · Escena para Blender).
2. `filmScript()` en `scene-export-ui.js:134-138` descarta la elección en estos casos:
   - cambió la entrada o el proyecto: motivo `project`;
   - el canónico del proyecto difiere de `fingerprint`: motivo `edited`.

   Al descartarla avisa de que se elija de nuevo en Entregar › Vídeo (`:165`). Si no la descarta, añade `environment: { urban }` al guion.
3. Paquete ZIP:
   - el manifiesto lleva `site` 1.1.0;
   - lleva el bloque `urban` solo si se pidió (`:116`, `:143-146`);
   - la referencia catastral no figura en ningún archivo;
   - `#sePrimary` prepara el paquete y luego pasa a «Descargar ZIP».

**Pruebas que deben seguir en verde:**
- `tests/pelicula-efectos.browser.test.cjs` (pulsa `#peliculaEfectosOpen`);
- `tests/pelicula-efectos-zip.browser.test.cjs`;
- `tests/paisaje-urbano.browser.test.cjs`, 4/4 (`#peliculaUrban*`, ZIP con y sin entorno, invariancia de revisión).

Si la otra cuenta mueve el botón, las pruebas deben seguir encontrándolo por `id` y `data-route`. No se deben relajar.

## 2. #48 · elegir y encuadrar una estancia en Blueprint 3D y Despiece 3D

| Dato | Valor |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/movil-usabilidad-revision` |
| Commit | `d1b27fe97b55cdb385efe6e296ba811022e7a530` |
| Árbol | `3527b5a13280e6c6788b4fca43631afe9d3820b3` |
| Padre | `8f1571f035c01519d8864156a2319acc5917ce98` (móvil horizontal) |
| CI | **31/31 checks en verde** en ese SHA. |

El job `contract` de *Consolidation regression* agotó su límite de 45 min en el primer intento: 271 pruebas en unos 40,5 min, sin fallos. Al relanzarlo terminó en verde en 39 min.

**Implementación:**
- Módulo `bpdp/runtime/estancia.js`, que exporta `roomsOf(pkg)`, `roomKeys(M, pkg, roomId)`, `boxOf` y `pickerHtml`.
  - Asigna cada pieza a una estancia solo con la geometría del proyecto: suelo y techo, muros sobre el contorno, huecos, muebles con su apoyo dentro y piezas sin entidad de planta con su centro dentro.
  - No muestra nunca nombres CJK en bruto.
- Los visores lo exponen como `rooms()` y `setRoom(id)` (`blueprint-app.js:378`, `despiece-app.js:225`). El selector está en el cajón de Capas. `studio.js` solo añade el aislamiento por conjunto de piezas (`isolate.type === 'keys'`).
- Estilos en `ui.css` y `ui.scoped.css`.
- Workflow `bpdp-browser.yml`, que añade la prueba.

**Pruebas:**
- `tests/bpdp-estancia.test.cjs` (nueva);
- `tests/movil-revision.browser.test.cjs` (+27 líneas).

Regresión local en el momento de la entrega:

| Prueba | Resultado |
|---|---|
| bpdp-estancia | verde |
| movil-revision | 15/15 |
| bpdp-candidate | 12/12 |
| bpdp-routes | 2/2 |

**Para la comparación de Codex:** conservar una sola implementación de «elegir estancia».
- Criterio sugerido: la que reutilice el modelo de estancias del proyecto, no una lista propia, y no escriba en él.
- `estancia.js` solo lee el proyecto del paquete (`rooms`, `walls`, `openings`, `objects`, `levels`) y no escribe en él.

**Aviso honesto.** Antes del cambio de alcance redirigí el alias de revisión `rubik-sota-revision.vercel.app` a d1b27fe9 (`dpl_5LxYJgXnHuc7vYHsqAYsYetWnHkH`) y lo certifiqué.
- Desde entonces no lo he vuelto a tocar.
- Su control pasa a Codex y Juanma.
- Producción sigue congelada en #324.

## 3. Hallazgos para G7

- **CI.**
  - `contract` (Consolidation regression) corre cerca de su límite de 45 min. Propuesta: partirlo en dos jobs; el cambio está preparado en local en la candidata integrada, sin publicar.
  - Evidencia en `claude/paisaje-entorno-urbano`:
    - En 44d36a23 terminó en verde en 41 min 49 s ([run 48305767137](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48305767137)).
    - En e5165cba ([run 48309150994](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48309150994)) se canceló por el límite en los dos intentos, ambos con **323 `ok` y 0 `not ok`**. En el segundo intento ([job 148379322308](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48309150994/job/148379322308)) el corte llegó en la prueba 248. Los 25 jobs `historical` y `guard` terminaron en verde.
    - Las 320 pruebas comunes a ambos commits sumaron 37,2 min en 44d36a23 y 44,3 min en e5165cba.
    - La ralentización se reparte por igual: entre 7 y 12 s más por prueba, en todas las áreas. No se concentra en P12 ni en Paisaje.
    - Lectura: es variación de velocidad de la máquina de CI sobre un job al límite, no una regresión del cambio.
    - Tercera ejecución, sobre `eee27e90` (mismo código que e5165cba; solo cambia documentación): [run 48377227599](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48377227599). `contract` se canceló otra vez por el límite: el [job 148565189718](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48377227599/job/148565189718) acabó con **332 `ok` y 0 `not ok`** y se cortó en la prueba 259. Los otros 25 jobs, en verde. 8C-D en verde sobre el mismo SHA ([run 48377221926](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48377221926)). No se relanza más: el resultado se repite y lo que falta es tiempo para el job, no una corrección.
    - Partir el job, o subir su límite, es decisión de Codex y Juanma.
  - Los nombres de los checks obligatorios de la protección de rama no se pudieron leer (403). Hay que confirmarlos antes de fusionar.
- **Huella de revisión.**
  - Historia del cambio (P10) usa ahora `revision-v2`: excluye `updatedAt` y las extensiones `revisionNeutral` (el entorno urbano). Las historias antiguas siguen comparándose con la huella heredada.
  - `before-after-dossier-core.js` todavía usa la huella del proyecto completo. Hoy solo se carga en `labs/ux07-ent04`; si pasa al producto, debe usar `revisionFingerprint`.
- **Overpass.**
  - Detalle en `docs/qa/pelicula-efectos/desde-el-paisaje/04-entorno-urbano/README.md`, apartado «Recorrido en la Preview exacta».
  - Desde el contenedor, overpass-api.de corta la conexión TLS.
  - overpass.kumi.systems responde HTTP 200 con una página HTML de error del servidor (`runtime error … osm3s_osm_base`).
  - El producto rechaza ambas respuestas, como debe, y ofrece el archivo OSM.
  - Es un fallo externo, no del producto.
