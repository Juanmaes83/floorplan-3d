# NAV-3D · Waypoint y UX móvil premium de la visita 3D

Versión 1.0 · 30/11/2026 · Claude Code 1 · rama `claude/nav3d-waypoint` (base `origin/master` `dacb5d39`).
Sin PR, fusión ni Production: quedan pendientes de autorización del propietario.

## 1. Preflight (NAV-00): lo que había, con evidencia

Sondeo con Chromium 1243 sobre el Archivo para el cliente (vista previa desde Entregar, piso de ejemplo), en la visita «Explorar la vivienda» a 1440×900 y a 390×844 táctil, antes de cualquier cambio:

| # | Hallazgo | Prioridad | Evidencia |
|---|---|---|---|
| H1 | Dos minimapas a la vez: `#nav3dMap` (del 3D) y `#deliveryMap` (propio del archivo). Los botones dicen «Ocultar plano» y «Ver plano». | P0 | `maps:["nav3dMap","deliveryMap"]` en los dos tamaños |
| H2 | En el teléfono, la visita del cliente mostraba el dock del EDITOR: Deshacer, Rehacer, Construir, Inspector y Asistente, además de «Vista aérea / Recorrer». | P0 | `NAV#mobileDock … #undo #redo #tgLib #tgPanel #assistantOpen` visibles |
| H3 | La tarjeta del paseo del cliente decía «Salir del recorrido vuelve a la vista aérea», pero ese botón no es la salida del archivo («Salir de la visita» en la barra vuelve a la portada). Además invitaba a «Presentar mi vivienda». | P0 | texto de `#wo3` y `#wo4` |
| H4 | El panel «Navegación» del editor también aparecía en el archivo. | P1 | `#nav3d` visible |
| H5 | No había destino: «Ir a una estancia» y los polígonos del plano solo saltaban (`walkToRoom`), y nada indicaba el camino. | P0 (problema A) | `js/nav3d-ui.js` `goRoom`, `js/delivery-client.js` `openMap` |
| H6 | No había «Volver a la entrada». | P1 | — |

Reutilizable, comprobado en código:
- `FloorPlanPresentationRoute.plan` (`js/presentation-route.js`): Dijkstra en rejilla alineada con los muros, margen de paso de 220 mm, puertas como paso, muebles como obstáculo y validación de cada tramo. Devuelve `interior`, `aerial` o `unavailable`.
- `View3D.walkPose`, `walkToRoom`, `walkDoors`, `walkBlockedAt` y `renderedGeometry` (`index.html`).
- `RubikNav3DCore` (grupos por planta, `parseKey`, marcador) y el bucle único de `js/nav3d-ui.js` (sondeo cada 250 ms).
- PR #296 (`chatgpt/r02a-route-cache-fix-20261120`, borrador, `0dd5e0af`) solo toca `js/r02a-passage-indicative.js`: es la caché del paso indicativo R02-A, no esta ruta. No se copia ni se fusiona nada de él. La firma de invalidación de NAV-3D es propia (§4.4).

## 2. Máquina de estados de la visita

```
PREPARADO ──(Empezar el recorrido)──▶ INTRODUCCIÓN ──▶ EXPLORANDO ──(Marcar destino)──▶ DESTINO ACTIVO
                                                     ▲                                  │
                                                     └──(Cancelar destino / llegada)────┤
                                                                                        ▼
                                                                              DESTINO ALCANZADO
Cualquier estado ──(Salir de la visita)──▶ SALIDA/RETORNO (contexto anterior)
```

- **PREPARADO**: portada del archivo o vista 3D del editor. **INTRODUCCIÓN**: tarjeta «Recorre la vivienda» con una sola acción, «Empezar el recorrido».
- **EXPLORANDO**: un plano, sus acciones de destino y la salida única.
- La salida devuelve el contexto anterior: en el archivo, la portada (`FloorPlanDeliveryClient.leave`); en el editor, la vista aérea (`setMode('orbit')`). Nunca lleva a Inicio.

### 2.1 Estados del destino (`js/nav3d-waypoint.js`, `TRANSITIONS`)

`none` (sin destino) · `selected` · `computing` (calculando) · `ready` (ruta disponible) · `navigating` · `arrived` (alcanzado) · `unreachable` (inaccesible) · `invalidated` (invalidada) · `cancelled` (cancelada).

Solo valen las transiciones de la tabla. Por ejemplo, `none → move` o `unreachable → move` se rechazan (pruebas unitarias). Al salir del paseo el destino vuelve a `none`: el destino es de la visita y nunca se guarda en el proyecto.

## 3. Contrato de interfaz

| Acción | Qué hace | Dónde | Nunca |
|---|---|---|---|
| **Marcar destino** | Calcula la ruta desde la posición ACTUAL, la dibuja en el plano y guía («Cocina · 6,2 m · gira a la izquierda»). La persona camina. | Lista «Elegir destino». El dibujo del plano sigue dejando pasar el gesto a la escena (contrato UX-22 vigente), así que no se elige tocándolo | Mover la cámara |
| **Ir directamente** | Salto de cámara a un punto libre de la estancia (`focusRoom`/`walkToRoom`), dicho así en el botón y en el aviso. El aviso de éxito exige que `goRoom` confirme el salto Y que la cámara quede dentro de la estancia; si no, se dice el fallo («no te hemos movido» / «no damos el salto por hecho»). | Lista, o alternativa de una ruta imposible | Presentarse como recorrido; anunciar un salto no confirmado |
| **Caminar hasta la entrada** | Destino «punto»: ruta a pie desde la posición actual hasta la entrada REAL (`View3D.entranceSpot`); se llega a menos de 60 cm. | Primera fila de «Elegir destino», separada de las estancias | Inventar una entrada o un acceso: sin `entry` el botón queda desactivado; sin camino, `unreachable` con «Ir a la entrada (salto)» como alternativa |
| **Ir a la entrada (salto de cámara)** | Salto a un punto libre junto a la puerta de entrada REAL, mirando hacia dentro. | Misma fila, como alternativa | Igual que arriba |
| **Cancelar destino** | Quita ruta y marcador. | Junto a «Cambiar destino» en el plano (solo con destino). En el teléfono los rótulos son «Cambiar» y «Cancelar», con el nombre completo en `aria-label` | — |
| **Salir de la visita** | Vuelve al contexto anterior. | Barra del archivo; en el editor, «Salir del recorrido» | Duplicarse: en el archivo se oculta `#walkExit` |
| **Mostrar plano / Ocultar plano** | Pliega el plano. La guía y sus acciones siguen visibles. | Único botón del único plano | — |

Lista accesible: diálogo no modal `#nav3dDest`, agrupado por planta (con «· planta actual»), nombres por `roomDisplay`/`nm`, botones con `aria-label` completo. Escape cierra y devuelve el foco a quien la abrió. En el teléfono es una hoja inferior (toques de 44 px). Vive en `#stage` con z 65, por encima de las barras del lienzo PERLA (z 60).

## 4. Contrato de ruta

1. **Origen**: `View3D.walkPose()` (mm del plano). `presentation-route.js` acepta `options.origin=[x,y]`. Sin ese parámetro su comportamiento es el de siempre: desde la entrada, para la Presentación.
2. **Resultado**: solo `interior` es ruta. `aerial` o `unavailable` → `unreachable` con su código (`obstructed`, `no_free`, `budget`, `interpolation`, `other_level`, `no_room`, `no_pose`, `planner_error`) y alternativas (`direct`, `open_doors`, `change_level`). La cámara no se mueve: «No te hemos movido».
3. **Guía**: el punto de la ruta ~1,4 m por delante, respecto a la mirada (±30° de frente, ≥140° date la vuelta). Convención: con y hacia abajo en el plano, +z queda a la derecha de quien mira +x (igual en el 3D). Si una puerta CERRADA corta la ruta, se avisa.
4. **Desvío e invalidación**:
   - A más de 900 mm de la ruta, se recalcula como mucho una vez cada 1,5 s (`shouldReplan`). Quieto, no se recalcula: la prueba comprueba 0 cálculos en 2,5 s.
   - La firma (`signature`) es la AUTORIDAD CANÓNICA del producto para lo que cambia un recorrido, `RubikPassageIndicative.signature` (R02-A, en master): estancias con sus vértices, muros con centro, ángulo, largo, grosor y estado, puertas con rectángulo y altura, ventanas, correderas, envolvente y mobiliario con posición, tamaño y giro. Se le añade el estado abierto/cerrado de cada puerta (de la visita). Formato `proyecto|planta|hash`; `scope()` lee el alcance.
   - Si cambia el proyecto o la planta, o desaparece la estancia, el destino pasa a `invalidated`. Si cambian las puertas o la geometría, se recalcula.
5. **Multiplanta**: la ruta solo existe en la planta activa. Un destino en otra planta da `other_level` («la visita no tiene escaleras ni conexiones verticales modeladas») con «Ir directamente» y «Cambiar de planta». No se inventan escaleras.
6. **Rendimiento**: sin bucle nuevo ni renderizador nuevo. Todo cuelga del sondeo de 250 ms de `nav3d-ui.js`. Un cálculo sobre el piso de ejemplo cabe holgado en 400 ms (prueba unitaria); una firma cuesta ~0,5 ms.
7. **Destino en el 3D** (`View3D.setWaypointMarker`): aro en el suelo, columna fina y translúcida que se apaga a menos de 1,8 m (nunca se interpone de cerca) y la ruta como línea discontinua sobre el suelo. Misma escena y mismo pintado bajo demanda; no entra en ningún rayo de selección; solo se ve en el paseo y solo con una ruta a pie vigente; se libera al cancelar, al llegar, al salir del paseo y al salir del 3D. Lo alimenta únicamente el destino de `nav3d-ui.js` (una sola autoridad: el plano y el 3D señalan el mismo punto, prueba incluida).

## 5. Archivo para el cliente

- **Un plano**: el del 3D (`#nav3dMap`). `delivery-client.js` ya no crea `#deliveryMap`; `FloorPlanDeliveryClient.map` lee el plano único. Antes, tocar una estancia del plano del archivo saltaba a ella; ahora se hace con «Elegir destino → Ir directamente» (un toque más, declarado como salto).
- **Una salida**: la barra «Salir de la visita». En la visita del cliente se ocultan `#walkExit`, `#mobileDock`, `#modes3d`, `#nav3d`, `#assistantOpen` y `#fab`.
- **Texto honesto**: «Toca una puerta para abrirla o cerrarla · "Salir de la visita" vuelve a la portada». Sin invitación a «Presentar mi vivienda».
- **Portada**: se mantiene la existente (imagen en color del proyecto o esquema axonométrico, «Explorar la vivienda», «Necesita conexión a internet»). No se ha rediseñado en este corte (§8).

## 6. Matriz de dueños y conflictos

| Archivo | Último autor en master | Cambio NAV-3D | PR abiertos que lo tocan |
|---|---|---|---|
| `js/nav3d-waypoint.js` | nuevo | núcleo puro | — |
| `js/nav3d-ui.js` | juanmaes83 `ca80d8b0` | destino en el plano único | ninguno |
| `js/presentation-route.js` | Claude `f7cf38c7` | `options.origin` (compatible) | ninguno (#296 no lo toca) |
| `js/delivery-client.js` | Claude `8c5ee2a7` | fuera el segundo plano | ninguno |
| `css/nav3d.css`, `css/delivery-client.css` | juanmaes83, Juanmaes83 | estilos del destino; ocultar el editor en la visita | ninguno |
| `index.html` | juanmaes83 `aa2c2702` | `entranceSpot`, `walkToEntrance`, `hasEntrance`, `setWaypointMarker`, texto del paseo del cliente y carga del script | #324 (líneas 649, 826, 2924 y 6175–6204; las de NAV-3D están en ~700, ~940, ~4760, ~4880 y ~6125: sin solape textual) |
| `tests/ent01-preview.browser.test.cjs` | Juanmaes83 | un plano y una salida | ninguno |

## 7. Traspaso a Claude Code 2 · Blueprint (P0, solo contrato)

No se ha modificado código de Blueprint (`bpdp/runtime/blueprint-app.js`, `bpdp/runtime/g1/blueprint-core.js`). Contrato UX que debe cumplir para ser coherente con la visita:

- **BP-01 · Atrás/Escape**: hoy `back()` cierra el panel, luego vuelve a la intención «limpia» y después llama a `onBack()`. Es la escalera correcta: mantenerla y aplicarla también al botón Atrás del sistema (`popstate`), sin salir de la app con un solo gesto.
- **BP-02 · Un plano y una salida**: si Blueprint añade un plano de situación o un recorrido, debe ser uno solo, con «Mostrar plano / Ocultar plano», y una sola salida rotulada con su destino real («Volver a…», nunca «Inicio» si no lleva a Inicio).
- **BP-03 · Destino**: si incorpora ir a una estancia, usar `RubikNav3DWaypoint` (núcleo puro, sin DOM): `planFrom` con su propio planificador o `FloorPlanPresentationRoute`, los estados de §2.1 y los textos de `guidance`. «Ir directamente» siempre se declara salto. Nunca hay teletransporte silencioso ni escaleras inventadas.
- Pruebas que debe añadir: Escape/Atrás por niveles, un plano visible, una salida visible, sin chino en ES/EN, 360×800 y 844×390 sin desbordes.

## 8. Auditoría independiente (30/11/2026) · HOLD → hallazgos y evidencia

HEAD auditado `53a8403e`. Las pruebas nuevas se ejecutaron sobre ese HEAD (antes) y sobre el HEAD corregido (después).

| # | Hallazgo | Antes (53a8403e) | Corrección | Después |
|---|---|---|---|---|
| A1 (P0) | La firma no recogía toda la geometría | De 8 cambios que alteran una ruta, solo detectaba el estado de una puerta. No detectaba: rotación de muro, vértice de estancia, ancho de puerta, altura de puerta, ventana, mueble movido, mueble girado. `NAV-10b` FALLA | Firma = autoridad canónica `RubikPassageIndicative.signature` + estado de puertas; `scope()` aparte | 8/8 detectados; `NAV-10b` PASA |
| A2 (P0) | «Ir directamente» anunciaba éxito sin confirmarlo | Con la cámara ocupada: «Salto de cámara a Balcón-lavadero: no es un recorrido.» y la cámara NO se movió. Con una estancia inexistente: «Salto de cámara a : no es un recorrido.». Las pruebas P0 FALLAN | `goRoom` devuelve `{ok,reason}`; éxito solo si se confirma y la cámara queda dentro de la estancia | Estancia inválida, cámara ocupada, planta que no carga y posición no confirmada: aviso de fallo, la cámara no se mueve; éxito real anunciado. PASA |
| A3 (P1) | Sin destino dentro del 3D | No existía | `View3D.setWaypointMarker` (§4.7) | Visible en el paseo, mismo punto que el plano, sin canvas nuevo, sin selección, retirado al cancelar o salir. PASA |
| A4 (P1) | Sin «Caminar hasta la entrada» | Solo salto | Destino «punto» a la entrada real (§3) | Ruta desde la posición actual, llegada a < 60 cm; sin entrada no hay destino. `NAV-13b` y recorrido continuo PASAN |
| A5 (P1) | Prueba continua solo con `K.standAt` | — | Recorrido con W y ratón bajo el puntero capturado (como `walk-controls`) | Llegada, desvío con recálculo (1 recálculo; ruta nueva), caminar hasta la entrada y salida con el proyecto intacto. PASA |

**Composición** (sin fusionar): `git merge-tree` del HEAD con `origin/master` `dacb5d39` (que ya es ancestro) y con #324 `7cea42dd` sale limpio, sin conflictos. #324 está en verde en CI en `7cea42dd`.

**Riesgos abiertos**:
- Firefox y WebKit: NOT_RUN.
- La columna del marcador 3D es de color fijo (ámbar) y no se ha medido su contraste sobre todos los acabados.
- En el teléfono en horizontal el dibujo del plano encoge a 36 px con un destino activo.
- El recorrido continuo usa el ratón bajo puntero capturado (escritorio); el joystick táctil no se recorre de punta a punta (el joystick sí está cubierto por `nav3d.browser` y `walk-controls`).

## 8 bis. Auditoría 2 (30/11/2026) · confirmadas las cinco correcciones en `cdc91ee9`; tres verificaciones previas a integración

| # | Verificación | Antes (`cdc91ee9`) | Corrección | Después |
|---|---|---|---|---|
| B1 | Plano y 3D con una ruta nueva de igual longitud redondeada y número de puntos | Las claves de repintado eran `[lengthMm, nº de puntos]`. El plano solo se repintaba si cambiaba el texto de la guía; el marcador 3D no se reconstruía. Sonda: longitud 8948 → 8948, 9 → 9 puntos, trazado distinto. `NAV-22` y la prueba de navegador «Auditoría 2» FALLAN | `routeKey` (trazado al mm) en ambas claves; el marcador expone `first`/`last` | Con la ruta desplazada 6 cm por un planificador sustituido, plano y 3D dibujan la ruta vigente. PASA |
| B2 | «Caminar hasta la entrada» cuando cambia la geometría de la entrada | Tras estrechar 300 mm la puerta de entrada real (`mutate`), la entrada pasó a `[5520,8605]` y el destino siguió en `[5520,8755]` con estado «alcanzado». Al quitar `isEntrance` sí se invalidaba | Al cambiar la firma se vuelve a leer `View3D.entranceSpot()`: si se movió, el destino la sigue y se recalcula; si no hay entrada, se invalida y se retira el marcador | El destino sigue a la entrada desplazada; sin entrada pasa a `invalidated`, sin marcador 3D y con «Caminar hasta la entrada» desactivado. PASA |
| B3 | Marcador de estancia en un punto accesible, también en cóncavas | Centroide de vértices: en una L delgada cae FUERA de la estancia. En el piso de ejemplo ninguna estancia es cóncava (sonda) | `roomAnchor`: final de la ruta (validado con margen) o punto interior más alejado de los bordes (rejilla 40×40 con refinado) | L y U: dentro y a ≥ 400/500 mm de los bordes (`NAV-23`). En el ejemplo, cada destino con ruta: dentro, sin colisión (`walkBlockedAt`), ≥ 200 mm del borde y el mismo punto en plano y 3D. PASA |

**Pendientes de la misión, NO cerrados por terminar Waypoint:**

| Pendiente | Estado |
|---|---|
| Botón Atrás del sistema (`popstate`) en la visita | Sin implementar |
| Joystick táctil: ergonomía, precisión y modo inmersivo (cabecera fuera de la vista, pantalla completa), según el hallazgo en móvil físico (`codex/auditoria-324-villa-linde` · `HANDOFF-RECORRIDO-3D-MOVIL.md`, 28/11) | Sin implementar |
| Etiquetas de estancias durante la visita (menos invasivas) | Sin implementar |
| Portada del Archivo para el cliente (rediseño, imagen en color, declaraciones online/offline) | Sin implementar; se mantiene la existente |
| Blueprint (BP-01..03) | Responsabilidad de Claude Code 2; aquí solo el contrato del §7 |

## 9. Matriz de pruebas (estado real de esta entrega)

| Id | Qué | Prueba | Estado |
|---|---|---|---|
| NAV-01 | Estados válidos y transiciones rechazadas | `nav3d-waypoint.test.cjs` | PASS |
| NAV-02/03 | Ruta desde la posición actual (no desde la entrada) y la cámara no se mueve al marcar | unit + browser 1440 | PASS |
| NAV-04 | Cancelar | browser 1440 | PASS |
| NAV-05 | Caminar → `navigating`, el restante baja | browser 1440 (`K.standAt`) | PASS |
| NAV-06 | Desvío → recálculo limitado | unit + browser (Dormitorio principal) | PASS |
| NAV-07 | Llegada | browser 1440 | PASS |
| NAV-08 | Ruta imposible, sin salto, con alternativas; «Ir directamente» declarado | browser (Balcón de estar, `obstructed`) | PASS |
| NAV-09 | Otra planta: sin escaleras, alternativas | unit + browser 1280 | PASS |
| NAV-10 | Invalidación (planta) y recálculo (puertas) | unit + browser | PASS |
| NAV-11 | Guía ES/EN sin chino | unit | PASS |
| NAV-12 | Lista accesible: grupos, foco, Escape | browser 1440 | PASS |
| NAV-13 | Ir a la entrada real (salto) | browser 1440 | PASS |
| NAV-13b | Caminar hasta la entrada (ruta) | unit + browser continuo | PASS |
| NAV-10b | Firma completa (8 cambios) | unit (antes: FALLA) | PASS |
| NAV-19 | «Ir directamente» confirmado (4 fallos y éxito) | browser 1440 y 1280 (antes: FALLA) | PASS |
| NAV-20 | Destino en el 3D | browser 1440 | PASS |
| NAV-21 | Recorrido continuo con controles reales | browser 1440 (antes: FALLA) | PASS |
| NAV-14..18 | Atrás del sistema, etiquetas de estancias menos invasivas, ajuste fino del joystick, portada rediseñada, ZH | — | PENDIENTE (siguiente corte) |
| UX-01 | Un plano en la visita (editor y archivo) | browser + `ent01-preview` | PASS |
| UX-02 | Una salida en el archivo; sin controles del editor | `ent01-preview` 1440 y 390 | PASS |
| UX-03 | Hoja móvil 390×844, 360×800, 844×390: 44 px, sin desbordes, la guía se ve con el plano plegado, el plano no tapa el joystick | browser | PASS |
| UX-04..07 | Foco por intención, Atrás, Escape en el resto de capas | — | PARCIAL (solo Escape en la lista) |
| BP-01..03 | Blueprint | §7 | Solo contrato (no se toca código) |
| DATA-01 | Proyecto, historial y biblioteca intactos; sin peticiones externas | browser 1440 | PASS |
| PERF-01 | Sin recálculo por fotograma; un cálculo < 400 ms | unit + browser | PASS |

Navegadores: **Chromium** (Playwright 1243). **Firefox: NOT_RUN. WebKit: NOT_RUN.**

## 9 bis. Regresión sobre el código definitivo `fb89283d` (30/11/2026, Chromium 1243, una suite cada vez)

| Suite | Resultado | Tiempo | Notas |
|---|---|---|---|
| Unitarias: `nav3d-waypoint` 12, `nav3d-core` 8, `presentation-route` 5, `r02a-passage-indicative` 13, `ent01-preview-unit` 3, `client-delivery-core` 9 | PASS | ≤ 1 s | — |
| `nav3d-waypoint.browser` | PASS 9/9 | 324 s | incluye P0, P1 continuo y Auditoría 2 |
| `nav3d.browser` | PASS 6/6 | 201 s | — |
| `ent01-preview.browser` | PASS 3/3 | 52 s | un plano, una salida |
| `walk-controls.browser` | PASS 8/8 | 442 s | el fallo anterior era por carga en paralelo |
| `walk.browser` | PASS 2/2 | 102 s | — |
| `presentation-route.browser` | PASS 8/8 | 523 s | el tiempo agotado anterior era por carga en paralelo |
| `presentation-minimap.browser` | PASS 5/5 | 153 s | — |
| `presentation-visit.browser` | PASS 6/6 | 246 s | — |
| `delivery-3d-link.browser` | PASS 1/1 | 6 s | — |
| `no-chinese-display.browser` | PASS 7/7 | 51 s | — |
| `bpdp-routes.browser` | PASS 2/2 | 782 s | con su servidor en 43987 sobre el mismo árbol |
| `ft3d-8-delivery.browser` | PASS 6/6 | 437 s | — |
| `presentation.browser` | 58 PASS · **1 FAIL heredado** | 1627 s | R2 P16 «long HTML-like room name… 1440x900» falla igual en master `dacb5d39` (mismo error, misma prueba; el código de master `a0a6e2a9` es idéntico) |

Firefox: **NOT_RUN**. WebKit: **NOT_RUN** (no instalado en este entorno). Hardware físico: **NOT_RUN**.

## 10. Solicitud de auditoría independiente (Codex)

Se pide a Codex una auditoría independiente de `claude/nav3d-waypoint` en el HEAD publicado en el informe, sin fusionar ni abrir PR. Incluye las verificaciones B1–B3 del §8 bis: reproducir `NAV-22`, `NAV-23` y la prueba «Auditoría 2», e intentar romperlas con rutas, entradas y polígonos propios. Alcance:

1. **A1:** comprobar que `RubikNav3DWaypoint.signature` cambia con cualquier mutación de geometría que altere `FloorPlanPresentationRoute.plan`. Probar mutaciones propias además de las 8 de `NAV-10b`. Comprobar también que el alcance (`scope`) solo cambia con el proyecto o la planta.
2. **A2:** intentar provocar un «Salto de cámara a…» sin que la cámara esté dentro de la estancia. Caminos: `RubikNav3D.direct`, alternativas de ruta imposible, cambio de planta.
3. **A3:** confirmar que el marcador 3D no crea renderizador ni bucle, no entra en `walkAim` ni en la selección, y se libera (`View3D.waypointMarker === null`) en cancelación, llegada, salida del paseo y salida del 3D.
4. **A4:** «Caminar hasta la entrada» en un plano sin `door.entry`: no debe aparecer ningún destino ni acceso inventado.
5. **A5:** reproducir el recorrido continuo (`P1 recorrido continuo…` en `tests/nav3d-waypoint.browser.test.cjs`) y revisar que no usa `K.standAt`.
6. **Regresión:** ejecutar `nav3d.browser`, `walk-controls`, `presentation-route`, `ft3d-8-delivery`, `ent01-preview` y las pruebas NAV, y caracterizar cualquier tiempo agotado.
7. **Navegadores:** Firefox y WebKit si el entorno lo permite. Si no, mantener NOT_RUN.
