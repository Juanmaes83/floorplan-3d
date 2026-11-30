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
| **Ir directamente** | Salto de cámara a un punto libre de la estancia (`focusRoom`/`walkToRoom`), dicho así en el botón y en el aviso. | Lista, o alternativa de una ruta imposible | Presentarse como recorrido |
| **Volver a la entrada** | Salto a un punto libre junto a la puerta de entrada REAL (`door.entry`), mirando hacia dentro. | Primera fila de «Elegir destino», separada de las estancias y rotulada «(salto de cámara)» | Inventar una entrada: sin `entry`, el botón queda desactivado y lo explica |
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
   - La firma (`signature`) combina proyecto, planta, muros (hash), estancias y estado de cada puerta.
   - Si cambia el proyecto o la planta, o desaparece la estancia, el destino pasa a `invalidated`. Si cambian las puertas o la geometría, se recalcula.
5. **Multiplanta**: la ruta solo existe en la planta activa. Un destino en otra planta da `other_level` («la visita no tiene escaleras ni conexiones verticales modeladas») con «Ir directamente» y «Cambiar de planta». No se inventan escaleras.
6. **Rendimiento**: sin bucle nuevo ni renderizador nuevo. Todo cuelga del sondeo de 250 ms de `nav3d-ui.js`. Un cálculo sobre el piso de ejemplo cabe holgado en 400 ms (prueba unitaria).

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
| `index.html` | juanmaes83 `aa2c2702` | `walkToEntrance`, `hasEntrance`, texto del paseo del cliente y carga del script | #324 (líneas 649, 826, 2924 y 6175–6204; las de NAV-3D están en ~700, ~940, ~4760, ~4880 y ~6125: sin solape textual) |
| `tests/ent01-preview.browser.test.cjs` | Juanmaes83 | un plano y una salida | ninguno |

## 7. Traspaso a Claude Code 2 · Blueprint (P0, solo contrato)

No se ha modificado código de Blueprint (`bpdp/runtime/blueprint-app.js`, `bpdp/runtime/g1/blueprint-core.js`). Contrato UX que debe cumplir para ser coherente con la visita:

- **BP-01 · Atrás/Escape**: hoy `back()` cierra el panel, luego vuelve a la intención «limpia» y después llama a `onBack()`. Es la escalera correcta: mantenerla y aplicarla también al botón Atrás del sistema (`popstate`), sin salir de la app con un solo gesto.
- **BP-02 · Un plano y una salida**: si Blueprint añade un plano de situación o un recorrido, debe ser uno solo, con «Mostrar plano / Ocultar plano», y una sola salida rotulada con su destino real («Volver a…», nunca «Inicio» si no lleva a Inicio).
- **BP-03 · Destino**: si incorpora ir a una estancia, usar `RubikNav3DWaypoint` (núcleo puro, sin DOM): `planFrom` con su propio planificador o `FloorPlanPresentationRoute`, los estados de §2.1 y los textos de `guidance`. «Ir directamente» siempre se declara salto. Nunca hay teletransporte silencioso ni escaleras inventadas.
- Pruebas que debe añadir: Escape/Atrás por niveles, un plano visible, una salida visible, sin chino en ES/EN, 360×800 y 844×390 sin desbordes.

## 8. Matriz de pruebas (estado real de esta entrega)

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
| NAV-13 | Volver a la entrada real | browser 1440 | PASS |
| NAV-14..18 | Atrás del sistema, etiquetas de estancias menos invasivas, ajuste fino del joystick, portada rediseñada, ZH | — | PENDIENTE (siguiente corte) |
| UX-01 | Un plano en la visita (editor y archivo) | browser + `ent01-preview` | PASS |
| UX-02 | Una salida en el archivo; sin controles del editor | `ent01-preview` 1440 y 390 | PASS |
| UX-03 | Hoja móvil 390×844, 360×800, 844×390: 44 px, sin desbordes, la guía se ve con el plano plegado, el plano no tapa el joystick | browser | PASS |
| UX-04..07 | Foco por intención, Atrás, Escape en el resto de capas | — | PARCIAL (solo Escape en la lista) |
| BP-01..03 | Blueprint | §7 | Solo contrato (no se toca código) |
| DATA-01 | Proyecto, historial y biblioteca intactos; sin peticiones externas | browser 1440 | PASS |
| PERF-01 | Sin recálculo por fotograma; un cálculo < 400 ms | unit + browser | PASS |

Navegadores: solo **Chromium** (Playwright 1243). Firefox y WebKit no se han ejecutado en este entorno: no se declara PASS para ellos.
