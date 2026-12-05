# Ferrow en Entregar · candidata única de cierre para G7

Rama `claude/ferrow-entregar-candidata`, sobre `master@133c3a092af04a69e9b01a1f54c5224fe3e66707` (Gesture Labs V2, #343).

Integra:
- Ferrow A·B·C, de `claude/sculpt-ferrow-composicion@7cbc2bb961604e6a272c1f3c90c1db9e92dad8f9`;
- el encuadre móvil, de `claude/sculpt-ferrow-encuadre-movil@348c8ee1dd0147107734721acdb31a7977db34fc`;
- `contract` a 60 minutos;
- tres correcciones de los fallos encontrados por el camino.

Sin PR, fusión, activación ni gasto. Datos: el proyecto de ejemplo de RUBIK y los fixtures sintéticos de las pruebas. No hay datos catastrales ni reales, y la IA y la publicación están simuladas.

## Referencias

| Qué | Rama | Commit (completo) | Árbol |
|---|---|---|---|
| Base | `master` | `133c3a092af04a69e9b01a1f54c5224fe3e66707` | — |
| Ferrow A·B·C (entrada) | `claude/sculpt-ferrow-composicion` | `7cbc2bb961604e6a272c1f3c90c1db9e92dad8f9` | — |
| Encuadre móvil (entrada) | `claude/sculpt-ferrow-encuadre-movil` | `348c8ee1dd0147107734721acdb31a7977db34fc` | — |
| Candidata · primeras correcciones | `claude/ferrow-entregar-candidata` | `c6fcb1efee77aec5ed7bfc429cdd8410d8099df9` | `5664ef034eb87ce369206d62f2d0c1fd08c751a6` |
| **Candidata · código final** | `claude/ferrow-entregar-candidata` | `ae4c05eef69eb9d85a82f296da541ae2987ffc6e` | `be99678b9f361430ae9b4e8864dbdc183bf27297` |
| Candidata · este expediente | `claude/ferrow-entregar-candidata` | El commit que contiene este documento (hijo de `ae4c05ee`; solo `docs/`) | — |

`master` seguía en `133c3a09` al cerrar este expediente (comprobado en GitHub el 05/12/2026).

## Qué puede hacer cada uno

- **El profesional** prepara la entrega desde Entregar:
  - el vídeo cinematográfico, con o sin la apertura «De los dibujos a la maqueta»;
  - los extras que define en la propuesta (partidas opcionales, dependencias, imagen preparada) y su efecto en el total;
  - los hitos de obra del plan.
- **El cliente** ve:
  - la propuesta y elige extras: el total se recalcula y cada partida explica el cambio;
  - los «Hitos del plan» en su entrega, que llevan al momento del vídeo.
- **La película** conserva el encuadre móvil (el mismo guion en escritorio y en móvil). Desde los capítulos Dormitorio principal y Salón, Render abre **su** estancia y vuelve al mismo segundo y al mismo control.

## Composición

| Paso | Commit | Qué hace |
|---|---|---|
| 1 | `8aca9f6a` | Fusión sin conflictos de `claude/sculpt-ferrow-composicion@7cbc2bb9` sobre `master@133c3a09` |
| 2 | `13c177a3` | Fusión sin conflictos de `claude/sculpt-ferrow-encuadre-movil@348c8ee1`. El workflow es idéntico en las dos ramas (blob `11601086`) |
| 3 | `c6fcb1ef` | Visita 3D: capturado no hay pausa. C2-F registra la escucha del retorno de Render antes de Escape |
| 4 | `ae4c05ee` | Recorrido: se recoge el rechazo de `requestPointerLock` sin gesto |
| 5 | este expediente | Solo `docs/` |

Comprobaciones de la composición:
- Los 10 archivos que master cambió desde `8203d09b` (Gesture Labs V2) y Ferrow no toca son **idénticos** a master. Los 126 que Ferrow toca y master no son idénticos a su rama.
- En los dos compartidos (`index.html` y `tests/regression-partitions.json`), las líneas que añade o quita cada lado coinciden exactamente con las de su rama.
- La guarda de cobertura da 234 archivos de navegador, 119 en el manifiesto (59 bloqueantes) y 0 sin cubrir. Hay 23 particiones `historical`, incluidas `gesture-labs-v2`, `ferrow-apertura` y `ferrow-render-capitulos`.

## Fallos encontrados y corregidos

### 1 · `historical (visita-3d)` en #382 (encuadre `348c8ee`)

**El fallo.** A 1024 × 560, tras pausar con Escape, «Exterior» quedó atenuado y sin clic: `reach:false, dim:true`, aunque `hit:true` e `inside:true`.
- TAP del primer intento: [`rojos-ci/visita-3d-382/`](rojos-ci/visita-3d-382/visita-3d-controles-intento-1.tap.txt).
- El reintento dirigido de solo ese trabajo sobre el mismo SHA pasó: [job 145428417994](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47435408918/job/145428417994), con 10/10 en C05 y 5/5 en controles.

**Causa reproducida** ([`rojos-ci/visita-3d-sonda/`](rojos-ci/visita-3d-sonda/)).
- Al reanudar, la capa del recorrido conservaba la clase `paused` aunque el ratón estuviera capturado (`display:none`).
- Tras el siguiente Escape, `document.pointerLockElement` ya es nulo, pero el `unlock` (`pointerlockchange`), que quita `data-walk-lock`, aún no ha llegado.
- La espera de la prueba (`!pointerLockElement && paused`) se cumplía con la pausa **vieja**. La barra seguía atenuada por la regla de `data-walk-lock`.

**Sonda.** Es una copia de la prueba, no publicada en `tests/`, que solo retrasa 400 ms el `unlock` en la página. Sobre `master@133c3a09`:

| Paso | Resultado |
|---|---|
| Retraso uniforme ([1](rojos-ci/visita-3d-sonda/1-master-retraso-uniforme.txt)) y solo `unlock` ([2](rojos-ci/visita-3d-sonda/2-master-retraso-unlock.txt)) | Pasa: el `lock` de la reanudación también llega tarde ([traza 3](rojos-ci/visita-3d-sonda/3-master-traza.txt)) |
| `lock` ya recibido y `unlock` retrasado ([4](rojos-ci/visita-3d-sonda/4-master-reproducido.txt)) | **Falla con la misma firma que CI.** Estado: `ple:false, walkLock:"on", paused:true, display:"none"` |
| Con la corrección ([5](rojos-ci/visita-3d-sonda/5-corregido.txt)) | Pasa: la espera dura hasta el `unlock` real (unos 420 ms) |

**Corrección** (`index.html`, manejador `lock`). Al capturar, la capa deja de marcarse `paused`; `unlock` la vuelve a marcar en la siguiente pausa. `paused` vuelve a significar «en pausa». También protege la misma espera de `tests/nav3d-waypoint.browser.test.cjs:264`.

**Prueba.** `tests/visita-3d-controles.browser.test.cjs` (escritorio) añade, tras reanudar y recibir `lock`, que la capa no siga en pausa. Sin la corrección falla ([6](rojos-ci/visita-3d-sonda/6-prueba-sin-correccion.txt)); con ella pasa ([7](rojos-ci/visita-3d-sonda/7-prueba-con-correccion.txt)). No se ha quitado ni relajado ninguna aserción.

### 2 · `historical (render-estancia)` en #381 (composición `7cbc2bb`)

**El fallo.** `RED … # pass 7 # fail 0`. En el TAP ([`rojos-ci/render-estancia-381/`](rojos-ci/render-estancia-381/c2-render-estancia.tap.txt)), C2-F, la prueba de master (#342) «Imagen con IA», agotó sus 900 s (`testTimeoutFailure`, 1 cancelada).
- Según su [diagnóstico](rojos-ci/render-estancia-381/c2-diagnostico-C2-F.json), se quedó desde los 106 s en «3 · volver y cerrar Render».
- En ese punto Render ya estaba cerrado (`open:false`, `restoring:false`), sin errores de página ni de consola.

**Causa.** Por `js/render-flow-ui.js:158-162`, `restoring:false` sin errores implica que `rubik:render-flow-restored` se emitió. La prueba registraba la escucha con un `page.evaluate` **sin esperar** y pulsaba Escape a continuación. En un runner lento, Chromium atiende antes la tecla (prioridad de entrada) que la evaluación, y el evento salía sin nadie escuchando.

**Corrección** (`tests/c2-render-estancia.browser.test.cjs`). La escucha se registra (y se espera) antes de Escape. La aserción `{moved:true}` no cambia. Es la única aparición de ese patrón en `tests/`.

### 3 · C1-A: «A user gesture is required to request Pointer Lock.» (local, intermitente)

**El fallo.** C1-A a 1440 en ES lo vio como error de página dos veces en local: en `ac66fea5` y en `c6fcb1ef`.

**Causa reproducida 3/3** ([`sonda-demo-recorrido.cjs`](sonda/sonda-demo-recorrido.cjs.txt) · [antes](sonda/demo-antes.txt)). La demo `?demo=recorrido` pulsa «Empezar» por script, lo que pide Pointer Lock sin gesto.
- Chromium rechaza la promesa de `requestPointerLock`, y `walkCtl.lock()` no la devolvía, así que el rechazo quedaba sin tratar.
- El producto ya atiende el fallo con `pointerlockerror`, que pasa al recorrido con joystick, y eso no cambia.
- Pasa o falla según quede activación del clic anterior.

**Corrección** (`index.html`, `startWalkInput`). Se recoge la promesa ([después](sonda/demo-despues.txt)).

## Pruebas locales

Chromium 1243 (Playwright, SwiftShader), Node 22.23.5, sin `RENDER_TIME_SCALE`, un archivo cada vez.

### Tanda principal sobre `c6fcb1ef` ([`pruebas-c6fcb1ef/`](pruebas-c6fcb1ef/resumen.txt))

| Prueba | Resultado | Tiempo |
|---|---|---|
| `gesture-core` · `gesture-core-v2` (Gesture Labs V2, núcleo) | 11/11 · 14/14 | 0 s |
| `gesture-lab` (Gesture Labs V2, navegador) | 18/18 | 387 s |
| `visita-3d-controles` (con la aserción nueva) | 5/5 | 68 s |
| `c05-visita-movil` | 10/10 | 124 s |
| `nav3d-waypoint` | 9/9 | 95 s |
| `proposal-options` (extras: ZIP y entrega al cliente) | 1/1 | 20 s |
| `story-proposal` | 4/4 | 12 s |
| `ft3d-8-delivery` (hitos en la entrega) | 6/6 | 355 s |
| `ferrow-apertura` | 3/3 | 110 s |
| `ferrow-encuadre-salida` (por defecto: escritorio y móvil) | 3/3 | 138 s |
| `ferrow-render-capitulos` (MP4 real con apertura) | 1/1 | 516 s |
| `c1-video-cinematografico` (C1-C de master) | 1/1 | 429 s |
| `c1-home-video-capitulos` | **2/3**: C1-A, error de página de Pointer Lock (fallo 3, corregido en `ae4c05ee`) | 34 s |
| `tour-video` (Por paradas) | 6/6 | 352 s |
| `no-chinese-display` | 7/7 | 33 s |
| `c2-render-estancia` completo (C2-A…C2-F, con la corrección de C2-F) | **8/8** | 676 s |

Nota de procedencia: la corrección de `ae4c05ee` (solo `index.html`, +5/−1) se escribió a las 23:52:19 UTC, mientras esta tanda seguía en curso. `tour-video` empezó antes y terminó después, así que se repitió sobre `ae4c05ee` (abajo). `no-chinese-display` y `c2-render-estancia` empezaron después y corrieron ya con el árbol de `ae4c05ee`.

### Sobre el código final `ae4c05ee` ([`pruebas-ae4c05ee/`](pruebas-ae4c05ee/))

| Prueba | Resultado | Tiempo |
|---|---|---|
| Sonda de la demo `?demo=recorrido` sin gesto ([después](sonda/demo-despues.txt)) | **0 errores en 3/3** (antes, 3/3 con error); el recorrido con joystick sigue activo | — |
| `c1-home-video-capitulos`, tres repeticiones ([registros](pruebas-ae4c05ee/c1-home-repeticiones/)) | **3/3 · 3/3 · 3/3** | 33 s cada una |
| `visita-3d-controles` | 5/5 | 67 s |
| `c05-visita-movil` | 10/10 | 123 s |
| `nav3d-waypoint` | 9/9 | 91 s |
| `tour-video` | 6/6 | 368 s |
| `walk` · `walk-controls` sin `THREE_LOCAL_DIR` | 0 pass, 2 y 8 **omitidas** por diseño («the walk needs 3D»): no cuentan como acreditación | — |

Pruebas puras sobre `ae4c05ee` (cobertura de la CI, Presupuestar, opciones de la propuesta, propuesta, entrega de obra, maqueta, identidad del proyecto y notas de revisión; 13 archivos): **109/109**, código 0 ([registro](pruebas-ae4c05ee/puros.txt)).

### Recorrido con 3D (`walk`, `walk-controls`), master frente a la candidata ([`recorrido-3d/`](pruebas-ae4c05ee/recorrido-3d/))

Las dos pruebas solo corren con `THREE_LOCAL_DIR` (como en `nav3d-pro-v1`). Como la candidata toca el bloqueo del puntero, se ejecutaron sobre `master@133c3a09` y sobre la candidata (`942011da`, mismo código que `ae4c05ee`), y se compararon con el comparador del repositorio (`scripts/qa/compare-walk-controls.cjs`).

| Lado | `walk` | `walk-controls` |
|---|---|---|
| `master@133c3a09` | 2/2 | 8/8 |
| Candidata | 2/2 | 8/8 |

Comparación control a control (teclas, Mayús, ratón, Esc, foco, reanudar, E cerca y fuera de alcance, joystick, puertas táctiles, salir, panel de entrada y captura rechazada, en 1440 × 900, 390 × 844 y 844 × 390): **0 pasos nuevos rotos** ([tabla](pruebas-ae4c05ee/recorrido-3d/comparacion.md.txt)). En master, la fila «E fuera de alcance (3.7 m)» no llegó a registrarse en la matriz, aunque su prueba pasó; en la candidata, PASS.

### MP4 completos (`SCULPT_FULL_FILM=1`) sobre `ae4c05ee` ([registro](pruebas-ae4c05ee/mp4-completos/))

`ferrow-encuadre-salida` con `SCULPT_FULL_FILM=1`: **7/7**, código 0, 1944 s. Graba desde la interfaz (Entregar → Preparar presentación → Grabar vídeo → Cinematográfico, con la casilla de la apertura o sin ella) y descarga con «Descargar» el mismo archivo revisado. Una primera tanda se interrumpió por un reinicio del contenedor tras dos MP4 y se repitió entera; la que figura es la completa.

| Archivo | Fotogramas | Duración | Bytes | sha256 |
|---|---|---|---|---|
| [encuadre-habitual-escritorio.mp4](mp4/encuadre-habitual-escritorio.mp4) | 859 | 28,633 s | 2.982.257 | `18df4c5f37cfd89c24099226e91f1bbb8d7a271f330c462a9de3e4a877c30efe` |
| [encuadre-habitual-movil.mp4](mp4/encuadre-habitual-movil.mp4) | 859 | 28,633 s | 2.979.859 | `f63971da5915d2ff3e90b5ec3ba03dcde1dba4fadaf6df567192a6444e2e277a` |
| [encuadre-apertura-escritorio.mp4](mp4/encuadre-apertura-escritorio.mp4) | 979 | 32,633 s | 3.649.582 | `2ea03106ca402e514cccef74003525c1069cea186e15462a3d8423b1f797b0bf` |
| [encuadre-apertura-movil.mp4](mp4/encuadre-apertura-movil.mp4) | 979 | 32,633 s | 3.614.558 | `143cad324c054acf7f5de2ca41c5e9aaeabacf39d10484ab9cfeb61e5d93aa0c` |

- Los cuatro: H.264 Constrained Baseline, 1280 × 720, 30/1, y descodificación completa con `ffmpeg -v error -xerror` con código 0 ([medición](mp4/mp4-ffprobe-ffmpeg.txt)). Mismos fotogramas que en el corte del encuadre (859 y 979).
- La prueba exige, en cada MP4: capítulos en su sitio (0:00 «De los dibujos a la maqueta» o «Del plano a la vivienda», Dormitorio principal y Salón); tamaño ≤ 4 MiB; `entryId`/`revision` iguales a los del proyecto; pose, lienzo y luz de vuelta exactos; foco en «Grabar vídeo»; y nada de chino visible.
- Revisión visual con fotogramas extraídos de los MP4: con apertura a 0,5 · 3 · 6 · 10,3 · 16,2 · 22 · 26,6 · 30,6 s ([escritorio](mp4/hoja-apertura-escritorio.png) · [móvil](mp4/hoja-apertura-movil.png)); habitual a 1,8 · 4,5 · 6,3 · 9 · 12,2 · 18 · 24,4 · 26,6 s ([escritorio arriba, móvil abajo](mp4/hoja-habitual-escritorio-movil.png)). En escritorio y en móvil, los planos coinciden; los dibujos, la maqueta y las estancias caben enteros.

## Experiencia acreditada

Todo con el proyecto de ejemplo de RUBIK, en Chromium. Capturas revisadas una a una: ninguna muestra texto en chino.

**Apertura y vídeo habitual, en escritorio y en móvil.**
- `ferrow-encuadre-salida` por defecto (3/3) comprueba en escritorio 1440 × 900 y en móvil 390 × 844 que dentro de la salida la cámara es 16:9 con búfer 1280 × 720, que el guion habitual y el de la apertura son los mismos en los dos (planos, tiempos ±1 µs y capítulos), y una exportación corta real de cada uno.
- `ferrow-apertura` (3/3): opción y motivo, etapas, cancelar, movimiento reducido, sin H.264 y edificio. Capturas: [dibujos](capturas/apertura-1-dibujos.png) · [recorrido](capturas/apertura-4-recorrido.png).
- Los cuatro MP4 completos desde la interfaz: ver «MP4 completos» arriba.
- El solape breve del rótulo sobre el plano en la apertura móvil está aceptado por Juanma y no cambia.

**Capítulos → Render → vuelta** (`ferrow-render-capitulos`, MP4 real con apertura; 1/1 en local y en CI).
- 0:00 «De los dibujos a la maqueta» + 1,2 s → «Preparar entrega de esta vista» → Render con «Vista general» ([captura](capturas/capitulos-1-apertura-render.png)).
- «Dormitorio principal» y «Salón», a +0,4 s de su marca → «Preparar entrega de esta estancia» → Render con **esa** estancia elegida, origen «desde el vídeo» y la parada del capítulo (`selected.label`, `selected.stopId`), con un solo diálogo abierto ([dormitorio](capturas/capitulos-3-dormitorio-render.png) · [salón](capturas/capitulos-4-salon-render.png)).
- Al pulsar «Volver», el reproductor vuelve al **mismo segundo** (±0,05 s) con el foco en el **mismo control**, «Preparar entrega» (`#tourVideoPrepare`), y la Presentación sigue activa ([vuelta](capturas/capitulos-vuelta-reproductor.png)).
- C2-C de master (Render por estancia desde el reproductor) sigue pasando: `c2-render-estancia` 8/8.

**Extras y total** (`proposal-options` 1/1 en la entrega descargada; `story-proposal` 4/4).
- El profesional marca partidas como opcionales, decide si van incluidas al abrir, su vista preparada y de qué dependen ([captura](capturas/extras-profesional.png)).
- En la entrega del cliente, al abrir: 9.452,45 € sin IVA · 11.437,47 € con IVA ([vista previa](capturas/extras-vista-previa-cliente.png)).
- Al elegir «Pintura de paredes» se añade «Rodapié», del que depende, la imagen pasa a la vista preparada y el total se recalcula: 13.329,81 € sin IVA, 2.799,27 € de IVA, **16.129,08 €** con IVA. Cada partida dice por qué cambia («Necesaria para «Pintura de paredes»») ([1440](capturas/extras-entrega-1440.png) · [390](capturas/extras-entrega-390.png)).
- La prueba exige que cada combinación coincida con Presupuestar, que quitar resta una sola vez y que volver a la base devuelve los importes iniciales exactos.

**Hitos de obra en la entrega al cliente** (`ft3d-8-delivery` 6/6).
- «Hitos del plan» aparece en el documento del cliente, descargado y publicado (simulado). Cada hito lleva el vídeo a su fotograma (±0,05 s), con teclado y táctil, y se marca el activo ([1440](capturas/hitos-entrega-1440.png) · [390](capturas/hitos-entrega-390.png)).

**Visita 3D tras la corrección.** A 1024 × 560, tras pausar con Escape, la barra queda libre y «Exterior» responde ([captura](capturas/visita-pausa-barra-1024.png)).

## CI

`Consolidation regression` por `workflow_dispatch`, sin PR. Los shards `historical` no bloquean la ejecución, así que se ha revisado cada trabajo y no solo la conclusión.

| Run | SHA | Resultado |
|---|---|---|
| [#381 · 47435404342](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47435404342) | `7cbc2bb9` (composición) | `contract` verde (42 min 10 s). `historical (render-estancia)`: **rojo**, C2-F agotó sus 900 s (fallo 2) |
| [#382 · 47435408918](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47435408918) | `348c8ee1` (encuadre) | `contract` verde (39 min). `historical (visita-3d)`: **rojo** en el [primer intento](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47435408918/job/145399609390) (fallo 1); verde en el [reintento dirigido](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47435408918/job/145428417994) |
| [47444793061](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47444793061) | `c6fcb1ef` (candidata) | **25/25 trabajos verdes.** `contract` 2735 s (45 min 35 s: con el límite anterior de 45 min se habría cortado), `visita-3d` 369 s, `render-estancia` 1593 s, `gesture-labs-v2` 504 s, `ferrow-apertura` 820 s, `ferrow-render-capitulos` 1111 s, `video-cine` 1924 s, `render-cruzado` 2363 s ([detalle](ci/ci-47444793061.txt)) |
| [47450221977](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47450221977) | `ae4c05ee` (código final) | **25/25 trabajos verdes, sin ningún reintento.** `contract` 2436 s (40 min 36 s) con 86/86 y 271/271. Los 23 shards `historical`: 60 archivos `ok`, ninguno `RED`, sin cancelaciones. `visita-3d` 308 s, `render-estancia` 2094 s, `gesture-labs-v2` 739 s, `ferrow-apertura` 804 s, `ferrow-render-capitulos` 2217 s (1/1 con MP4 real, sin omitir), `video-cine` 1041 s ([detalle por trabajo y por archivo](ci/ci-47450221977.txt)) |

| [47457667998](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457667998) | `942011da` (avance del expediente; código = `ae4c05ee`) | **25/25 trabajos verdes, sin reintentos.** `contract` 2929 s (48 min 49 s) con 86/86 y 271/271; 60 archivos `historical` `ok`, ninguno `RED`. `visita-3d` 443 s, `render-estancia` 2121 s, `gesture-labs-v2` 504 s, `ferrow-apertura` 1013 s, `ferrow-render-capitulos` 2229 s ([detalle](ci/ci-47457667998.txt)) |
| [OP-10 · 47457966225](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457966225) | `942011da` | Verde. Núcleo de la escena 26/26 y `scene-export` 8/8 en Chromium, con «Cerrar» tras descargar ([detalle](ci/op10-47457966225.txt)). La validación completa con Blender (bajo demanda) no se lanzó |

`contract` tardó 2436 s y 2929 s con el mismo código: es variación del runner, y los dos quedan por debajo del límite de 60 minutos.

La CI sobre el commit final de este expediente (solo `docs/`) se lanza al publicarlo y se comunica en el informe de entrega.

## Preview

Vercel despliega cada cabeza de la rama (Preview, sin Production).
- `942011da`: `floorplan-3d-ax1i6g8wd-juanma-espinosas-projects.vercel.app`, estado READY.
- Comprobado sobre el `index.html` servido: lleva las dos correcciones del recorrido y la salida del encuadre (`presentationOutput`).
- La Preview del commit final se indica en el informe de entrega.
- La revisión en un móvil físico queda pendiente.

## Convivencia con `codex/entregar-accesos-piloto@cfc8a8dc`

Se probó en un árbol aparte, sin tocar la rama de Codex, y con evidencia propia: rama `claude/ferrow-convivencia-accesos-piloto`, código `4ac381e98a53332d85be650714f1183fb209d514`, árbol `8758032be2b8d8b66a0718d129b0175c12bda02f`. Es la fusión sin conflictos de `942011da` con `cfc8a8dc`.

**Funcionan juntos y no hay ningún fallo exclusivo de la combinación.**
- CI de consolidación [47457905190](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457905190): 26/26 verdes, incluida la partición nueva `pelicula-efectos`.
- [OP-10](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457963337): verde, con «Cerrar» de Blender.
- En local, 28/28 archivos: Desde el paisaje y Villa Linde, Gesture Labs (P11), Entregar, Ferrow A/B/C, capítulos → Render y Render por estancia.

Expediente: [`convivencia-accesos-piloto/`](https://github.com/Juanmaes83/floorplan-3d/tree/0430d7bd3459606c9e7ea301c6865201bbb65333/docs/qa/ferrow-entregar/claude/convivencia-accesos-piloto) (commit `0430d7bd`, solo `docs/`).

## Cómo reproducir

```bash
git fetch origin claude/ferrow-entregar-candidata && git checkout --detach origin/claude/ferrow-entregar-candidata
```

Pruebas (con `CHROME` apuntando al Chromium de Playwright):

```bash
node --test tests/visita-3d-controles.browser.test.cjs tests/c05-visita-movil.browser.test.cjs tests/nav3d-waypoint.browser.test.cjs
```

```bash
node --test tests/proposal-options.browser.test.cjs tests/story-proposal.browser.test.cjs tests/ft3d-8-delivery.browser.test.cjs
```

```bash
node --test tests/ferrow-apertura.browser.test.cjs tests/ferrow-encuadre-salida.browser.test.cjs tests/ferrow-render-capitulos.browser.test.cjs
```

```bash
SCULPT_FULL_FILM=1 QA_SHOTS=./mp4 node --test tests/ferrow-encuadre-salida.browser.test.cjs
```

```bash
node --test tests/gesture-lab.browser.test.cjs tests/c2-render-estancia.browser.test.cjs
```

```bash
THREE_LOCAL_DIR="$PWD/vendor/three" node --test --test-concurrency=1 tests/walk.browser.test.cjs tests/walk-controls.browser.test.cjs
```

A mano, con el proyecto de ejemplo:
- **Película:** Entregar → Preparar presentación → Grabar vídeo → Cinematográfico, con o sin «Apertura: de los dibujos a la maqueta» → Grabar. En el reproductor, el capítulo «Dormitorio principal» → Render (vista elegida: Dormitorio principal · desde el vídeo) → Volver: el mismo segundo, con el foco en el control de origen. Lo mismo con «Salón».
- **Extras:** Entregar → Propuesta de cambio → Opciones. Marcar «Pintura de paredes»: se añade «Rodapié», del que depende, y el total con IVA se recalcula con cada partida explicada.
- **Hitos:** en la entrega al cliente del plan de obra, «Hitos del plan»: al pulsar un hito, el vídeo va a ese momento.

## Límites

- Probado en Chromium (Playwright, SwiftShader): escritorio 1440 × 900 y 1024 × 560, y móvil emulado 390 × 844 táctil. **Quedan pendientes Safari/iOS, Firefox y Android físicos.**
- El solape breve del rótulo sobre el plano en la apertura móvil queda aceptado por Juanma (04/12/2026).
- Durante la exportación, el lienzo de la pantalla se ve a 16:9 con bandas, detrás del diálogo modal. La vista previa en tiempo real sigue el aspecto de la pantalla.
- **Observado, no cambiado (master):** en el reproductor de «Vídeo del recorrido» a 1440 × 900, el botón flotante «Asistente» tapa la esquina inferior derecha del vídeo en revisión ([captura](capturas/capitulos-vuelta-reproductor.png)). En el plan de obra del fixture A, la fase se llama «Cimentacion (sin geometria en RUBIK)» sin tildes; es un dato del fixture.
- **Observado, no cambiado (Presupuestar, master):** en los extras, el IVA se redondea por partida y luego se suma (`js/budget-core.js:334,358`). Por eso 13.329,81 € × 21 % da 2.799,26 €, y la entrega muestra 2.799,27 €. Es correcto contablemente, y Ferrow B toma Presupuestar como única autoridad de importes.
- **Observado, no cambiado (master):** a 390 px, `#fullscreen` sobresale 3 px (393), igual en master, en la candidata y en la combinación.
- El arnés del ZIP (`proposal-options`) no se ha ejecutado en Windows. La validación completa de OP-10 con Blender (bajo demanda) no se lanzó.
- Materiales 09 y Fachada 13 van en el corte de Claude Code 2; no están en esta candidata.
- Codex revisa G7 y coordina la PR de integración y la fusión.

## Siguiente acción

Codex revisa G7 sobre esta rama: el código de `ae4c05ee` y el commit de este expediente. Codex coordina también la PR de integración y el orden respecto a los accesos piloto. Claude no abre PR ni fusiona. El propietario decide el SHA exacto que se integra.
