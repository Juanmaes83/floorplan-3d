# SCULPT PSC-59 · Cotas motrices (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).
- No modifica `index.html`, `js/`, `FloorPlanProjectV1`, los workflows ni ramas ajenas.
- Solo **lee** `js/project-core.js` (validador estricto), `js/tracing-core.js` (avisos W1–W4) y `js/room-layout.js` (comparación).
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-59 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md).

## Qué resuelve

En un estudio, el cambio más frecuente sobre un plano es una medida: «el salón tiene que tener 5 m», «la ventana, 20 cm más ancha», «deja 1,20 m hasta la esquina». Hoy en RUBIK se arrastra el muro y se comprueba a ojo; la única cota editable (`js/room-layout.js`) solo admite estancias rectangulares sueltas y **rechaza el caso normal: un tabique compartido con la estancia vecina**.

Con una cota motriz se escribe el número y **la geometría se mueve para que la cota sea verdad**:
- mueve los muros que se unen;
- mueve las estancias de los dos lados;
- los huecos conservan su sitio.

Si algo no encaja, no se mueve nada y se explica por qué.

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante | Qué se toma |
|---|---|
| `packages/editor/src/lib/floorplan/dimension-drive.ts` | El valor escrito se aplica como **delta** sobre la medida actual: los datos de cara o de eje se anulan. Resolución conservadora: si nada encaja, no se mueve nada. Las uniones siguen al muro |
| `packages/nodes/src/construction-dimension`, `wiki/architecture/measurements.md` | Una cota es una relación entre elementos, no un rótulo |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| Milímetros enteros. Entrada en castellano: `4800`, `480 cm`, `4,8 m` y **relativa** `+20 cm` | El contrato trabaja en mm enteros; «amplía 20 cm» es como habla un estudio. Precisión mayor que 1 mm: rechazada |
| **Uniones en T**: un tabique que acaba a mitad de otro muro se estira o se acorta | El donante solo sigue extremos compartidos; en esta vivienda dejaría sueltos el armario y los tabiques medianeros |
| Las **estancias a los dos lados** del muro movido se actualizan | Es el caso que `room-layout.resize` rechaza hoy. Prueba: el área total se conserva al céntimo |
| Muro en prolongación: se queda si la unión la sostiene un tercer muro | Los dos tabiques medianeros acaban en el eje; mover uno no arrastra al otro |
| Los huecos de los muros que se estiran **conservan su posición física**; ningún muro puede tapar un hueco | Una ventana no debe desplazarse porque cambie el arranque de su muro |
| **Muro existente exterior o de carga: confirmación expresa** | Moverlo es una decisión de proyecto que debe revisar la dirección técnica, no un retoque de dibujo |
| **Postcondición**: tras mover se vuelve a medir y debe dar exactamente lo escrito | El donante confía en el delta. Aquí, si no coincide, no se aplica |
| El resultado pasa por el **validador estricto** y no puede crear avisos W2/W3 nuevos (`tracing-core`) | Contornos de estancia lejos del muro o muebles fuera: el dibujo nunca queda incoherente |

## Qué cotas son motrices

| Cota | Qué mueve | Opciones |
|---|---|---|
| Ancho o fondo libre de una estancia (entre dos muros paralelos enfrentados) | Uno de los dos muros, trasladado entero | Qué lado se mueve. Por defecto, el no estructural |
| Distancia de un hueco a la cara de muro anterior o siguiente | El hueco, a lo largo de su muro | — |
| Anchura de un hueco | El hueco | Qué se mantiene: el centro, el borde de inicio o el final |
| Longitud de un muro con un extremo libre | Ese extremo; el otro queda fijo | — |

## Qué se rechaza, siempre sin tocar el proyecto

| Código | Situación |
|---|---|
| `structural` | Muro existente exterior o de carga sin confirmación |
| `covers-opening` | El muro quedaría delante de una ventana o puerta, o el hueco cruzaría la cara de otro muro |
| `opening-outside` | Un hueco se saldría de un muro acortado |
| `opening-overlap` | Dos huecos del mismo muro se solaparían |
| `opening-too-small` | Menos de 300 mm |
| `hits-object` | El muro chocaría con un mueble |
| `object-outside` | Un mueble quedaría en otra estancia |
| `room-too-small` | Una estancia (también la vecina que encoge) con menos de 500 mm de luz. **Umbral del laboratorio, no normativa** |
| `room-collapses` | Una estancia quedaría deformada |
| `oblique-joint` | Un muro unido en ángulo no puede seguir al movimiento |
| `collinear-joint` | Un muro en prolongación sin un tercer muro que sostenga la unión |
| `leaves-junction` | El muro saldría de la unión por la que desliza |
| `crosses-wall` | El muro cruzaría otro muro |
| `measurement` | Una cota dibujada por la persona quedaría desactualizada |
| `invalid` | El validador estricto rechaza el resultado |
| `drawing-inconsistent` | Aparecerían avisos W2/W3 nuevos |
| `postcondition` | Medida de nuevo, la cota no da lo escrito |
| `bad-input`, `not-drivable`, `bad-moving` | Entrada no válida, cota sin elemento que mover, o lado elegido que no es de esa cota |

## Hallazgo en los datos de prueba de PSC-36

En la vivienda de prueba de PSC-36, heredada por PSC-43, el tabique del armario (x = 3600) arranca **en mitad de la corredera** entre salón y dormitorio (3000–4600 mm). En obra es imposible.

PSC-59 lo detectó al calcular las caras: la distancia de la corredera a la cara siguiente salía de 350 mm, medida contra un tabique que la corta. El laboratorio usa su propio proyecto con la corredera en 1000–2600 mm.

**Corregido el 23/12/2026** en la rama `claude/sculpt-datos-prueba`: PSC-36 pone la corredera en 1000–2600 mm, igual que aquí, y una prueba de PSC-36 comprueba que ningún muro corta un hueco en sus datos. La corrección propia de este laboratorio queda como está y ya no cambia nada. El aviso de hueco cortado por un muro, como comprobación del producto, sigue pendiente.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/dimension-drive-core.js` | Núcleo puro (Node y navegador): `parseValue`, `dimensions`, `drive`, `wallLabel`, `openingLabel` |
| `fixtures/build.cjs` | `vivienda` (la amueblada de PSC-43 con la corredera corregida) y `estudio` (una estancia rectangular para comparar con `room-layout`) |
| `index.html` | Página del laboratorio |
| `tests/core.test.cjs` | 15 pruebas del núcleo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/` | Capturas revisadas: plano, previsualización, confirmación estructural y capa de huecos, en escritorio y móvil |

La página del laboratorio:
- muestra las cotas en capas: estancias, huecos y muros;
- tiene un editor con previsualización en naranja, que solo dibuja lo que cambia;
- deja elegir qué lado se mueve y pide confirmación estructural;
- tiene historial, y deshacer y rehacer con Ctrl+Z / Ctrl+Mayús+Z.

## Reproducir

```sh
node labs/sculpt/psc-59/fixtures/build.cjs
node --test labs/sculpt/psc-59/tests/core.test.cjs
node --test labs/sculpt/psc-59/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-59/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 15/15.** Destacan:
- en las cuatro clases de cota, medir de nuevo da exactamente lo escrito;
- tabique compartido: Salón 18,24 → 19,00 m² y Cocina 18,24 → 17,48 m², con el área total conservada;
- **mismo resultado que `FloorPlanRoomLayout.resize`** en una estancia rectangular aislada (muros y contorno idénticos);
- deshacer por la misma cota devuelve el proyecto **idéntico**, huecos incluidos;
- uniones en T: el armario se estira y su puerta conserva su sitio;
- confirmación estructural;
- 14 códigos de rechazo con su caso, sin tocar el proyecto de entrada. Seis son defensas **sin caso de prueba** en estos datos: `leaves-junction`, `crosses-wall`, `room-collapses`, `invalid`, `drawing-inconsistent` y `postcondition`;
- proyecto de ejemplo sin CJK;
- aislamiento.

**Navegador: 1/1, en escritorio y en móvil.** Comprueba:
- cero errores de consola;
- previsualizar no cambia el proyecto; aplicar sí, y la cota pasa a 5000;
- durante la previsualización el plano conserva ventanas, muebles y nombres, y el editor no lo tapa;
- muro exterior: rechazo, casilla y entonces sí;
- rechazo por tapar la ventana del salón;
- anchura de ventana con el centro fijo;
- deshacer dos veces vuelve al proyecto **inicial exacto**; rehacer recupera el cambio;
- sin desborde horizontal; botones de al menos 44 px;
- ningún carácter chino visible.

**Revisión visual de las capturas (corregido antes de publicar):**
- **durante la previsualización el plano perdía ventanas, puertas, muebles y nombres** (un `else` mal enlazado). Ahora hay una comprobación que falla con el error y pasa con la corrección; se verificó en los dos sentidos;
- en móvil, el editor fijo abajo era más alto que la pantalla y **tapaba el plano entero**: ahora va en el flujo, tras el plano;
- la previsualización marcaba todo el edificio: ahora solo lo que cambia;
- la casilla de confirmación estructural desaparecía al marcarla: ahora sigue visible.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC59-1 | Muros existentes estructurales | Confirmación expresa (actual), prohibido en el plano de estado actual, o permitido solo en el plano reformado |
| D-PSC59-2 | Lado que se mueve por defecto | El no estructural (actual), o siempre preguntar |
| D-PSC59-3 | Mínimos | 500 mm de luz y 300 mm de hueco (actuales, del laboratorio). Si se quieren umbrales normativos (paso, iluminación, ventilación), la fuente y la versión las decide el propietario |
| D-PSC59-4 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficie natural: las cotas del plano en Diseñar y `js/room-layout.js`, al que esta pieza generaliza |

## Límites

- **Solo planta 2D y muros rectos.** Los muros curvos y los oblicuos al movimiento se rechazan; el donante tampoco mueve curvos.
- **No mueve muebles:** si estorban, lo dice y hay que moverlos primero. Las cotas dibujadas por la persona tampoco se reescriben: bloquean.
- **No es una comprobación normativa ni estructural.** «Muro de carga» y «exterior» son etiquetas declaradas en el proyecto, no un dictamen.
- **Aberturas de giro:** no se comprueba que el barrido de una puerta siga libre tras mover un muro (lo cubre `layout-review` en el producto).
- **Datos sintéticos:** una vivienda de 4 estancias, el estudio rectangular y el proyecto de ejemplo. No se ha probado con proyectos reales de usuarios.
