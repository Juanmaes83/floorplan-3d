# SCULPT PSC-08 · Tipos de muro por capas (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).

- No modifica `index.html`, `js/`, `tools/`, `FloorPlanProjectV1`, los workflows ni ramas ajenas.
- Solo **lee** del producto:
  - `js/project-core.js`: validador estricto y `clone`;
  - `js/quantity-core.js`: `wall` (superficie de cara al eje con huecos descontados), `home`;
  - `js/budget-draft-core.js`: `lines`, para comparar con el presupuesto de hoy.
- Parte de la vivienda de prueba de PSC-03 (que a su vez viene de PSC-05).
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-08 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md). Valor para RUBIK: medición de obra (C1–C4) y partidas BC3 por capa, en obra nueva y en reforma.

## Qué resuelve

En RUBIK un muro tiene **un grosor, un uso declarado (exterior, tabique…) y un estado de obra**, pero no sabe de qué está hecho. El presupuesto de hoy (`budget-draft-core`) lo nota en tres partidas:

1. **Pintura.** «Pintura plástica en paredes (caras netas)» suma **las dos caras de todos los muros**, también la cara de fuera de las fachadas. En la vivienda de prueba son 260,46 m², y **86,94 m² son fachada a la calle**: la pintura interior real es 173,52 m².
2. **Muro nuevo.** «Tabiquería nueva» junta en una sola partida todo lo que se levanta. En obra nueva son 130,23 m², **fachadas incluidas**, sin distinguir ladrillo, aislamiento, cámara o enlucido.
3. **Demolición.** Mide bien la superficie, pero no dice qué se derriba.

El laboratorio da a cada muro un **tipo por capas** (de fuera a dentro, con su grosor) y con eso:

- mide **cada capa** del muro nuevo en su partida;
- pinta solo **las caras que dan a una estancia** (y la de fuera solo si el tipo lo pide);
- dice **qué** se derriba;
- comprueba que el tipo **cuadra** con el muro dibujado y con su sitio en el plano.

Sin tipos, todo se mide exactamente como hoy.

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante (`packages/core/src/`) | Qué se toma |
|---|---|
| `systems/wall/wall-assembly.ts` | Un tipo de muro es una **pila de capas con grosor**, ordenada de fuera a dentro, con su función (revestimiento, hoja, aislamiento, cámara…). Un tabique lleva su acabado interior en las dos caras. **No se inventan grosores**: lo que no sale de una norma citada se marca «sin verificar». Es una ayuda de dibujo, no ingeniería |
| `systems/wall/wall-layer-bands.ts` | Cada capa ocupa una banda del grosor del muro; las capas se apilan desde la cara exterior o desde la cara de delante. Si el grosor guardado no coincide con la suma de capas, se dice (`thickness-mismatch`) |
| `systems/wall/wall-room-sides.ts` | Qué cara de cada muro da a una estancia: una en un muro exterior, las dos en un tabique |
| `agent-operations/wall-type.ts` | Asignar un tipo a uno o varios muros. Un tipo desconocido o un muro que no existe se rechazan sin cambiar nada; poner «ninguno» quita el tipo |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| Se guarda como **extensión opcional** del proyecto (`extensions["x-psc08-wall-types"]`): los tipos usados y qué muro lleva cuál | El contrato ya admite extensiones `x-…` con validación estricta: **no cambia el esquema** y un proyecto sin ella se comporta igual que hoy. El riesgo del registro («cambio de contrato si se persiste la capa») no se materializa |
| Tipos de partida **habituales en España**: fachada de ladrillo con cámara y aislamiento (295 mm), fachada con trasdosado de placa (201 mm), fachada de bloque (230 mm), tabique de ladrillo hueco doble (100 mm), tabique de placa de 100 mm y de placa doble (98 mm) | El donante trae construcciones de entramado de madera de EE. UU., que aquí no sirven. **Todos los grosores son nominales de producto y están marcados «sin verificar»**: no salen del Catálogo de Elementos Constructivos del CTE ni de fichas de fabricante |
| El lado exterior es **el que no tiene estancia**: se mira a 100 mm de cada cara en tres puntos | RUBIK no guarda caras de muro; las estancias sí. Si no se puede saber (estancias a los dos lados o a ninguno), se usa el lado derecho, se dice, y el tipo se puede **dar la vuelta** |
| Si el tipo no suma el grosor dibujado, las capas se **dibujan centradas en el eje** con el grosor dibujado en línea discontinua, y se avisa de cuánto se movería cada cara | El donante no dibuja bandas en ese caso. Aquí se ven para que la diferencia se entienda, pero **el laboratorio nunca cambia el grosor**: mover una cara cambia las estancias vecinas |
| Tolerancia de **10 mm** entre tipo y grosor dibujado | Un muro de 300 dibujado con un tipo de 295 no es un error |
| **Se mide con la base del producto** (`FloorPlanQuantities.wall`: cara al eje, huecos descontados) | Para que la comparación con el presupuesto de hoy sea justa: la diferencia sale del tipo, no de otra forma de medir |
| Lo existente **solo se pinta**; lo nuevo se mide capa a capa; lo demolido, por tipo | Es la lógica de una reforma: no se presupuesta una hoja de ladrillo que ya está |
| **Un aviso por causa**: un tipo de fachada en un tabique no repite «está declarado tabique» ni «no se sabe el lado» | Tres avisos por el mismo error tapan los demás |
| «Proponer tipos por el uso» pone fachada de ladrillo a lo exterior y tabique de ladrillo a lo demás, **sin pisar nunca un tipo puesto** | Arranque rápido; la persona lo corrige muro a muro |

## Hallazgos

1. **La pintura de hoy cuenta la fachada a la calle como pintura interior.** `budget-draft-core` suma `wallSurfaceNetArea` (las dos caras) de todos los muros en pie. En la vivienda de prueba son 86,94 m² de más sobre 173,52 m² reales (+50 %). La prueba comprueba que la diferencia es exactamente una cara de cada fachada.
2. **«Tabiquería nueva» incluye las fachadas.** En obra nueva, la partida mide 130,23 m² y mezcla 86,94 m² de fachada de cuatro capas con 43,29 m² de tabiques. A un precio de tabique, la fachada queda muy por debajo de su coste real.
3. **El contrato ya admite guardar la capa sin cambiarlo.** Una extensión `x-…` pasa el validador estricto y no altera ninguna medición ni partida del producto (comprobado con `FloorPlanQuantities.home` y `FloorPlanBudgetDraft.lines`, con y sin la extensión).
4. **Mover un muro ya existe.** `js/wall-move-core.js` desplaza un muro recto en perpendicular con su contexto (muros unidos, contornos de estancias, huecos y muebles). Por eso «tirar/empujar» del registro no se reimplementa aquí; ajustar el grosor manteniendo una cara (D-PSC08-4) se apoyaría en él.

## Estados de prueba

| Estado | Qué tiene | Qué se ve |
|---|---|---|
| Sin tipos | La vivienda de PSC-03 tal cual | Las partidas son las de hoy. «Proponer tipos por el uso» ofrece 8 (el demolido no) |
| Con tipos | Fachada de ladrillo con cámara en los 4 exteriores, tabique de ladrillo en los interiores, placa en el del armario (nuevo) | Pintura interior 173,52 m² en lugar de 260,46. El armario se mide en placa y perfilería. La demolición dice «tabique de ladrillo hueco doble» |
| Obra nueva | Con tipos y todo nuevo (sin el tabique demolido) | 8 partidas por capa en lugar de una «Tabiquería nueva» de 130,23 m² |
| Reforma | Con tipos; se derriba el tabique cocina–comedor y se cierra el armario con un frente de placa | Demolición 18,36 m² de tabique de ladrillo; 7,71 m² de placa nueva por capas |
| Tipos mal puestos | Bloque de 230 en un muro de 300; fachada en el tabique central; placa en una fachada; un muro sin tipo | 5 avisos y una nota, uno por causa |

## Estructura

| Ruta | Contenido |
|---|---|
| `src/wall-types-core.js` | Núcleo puro (Node y navegador): `PRESETS`, `read`, `resolve`, `measure`, `compare`, `today`, `assign`, `defineType`, `suggest`, `sides`, `wallLabel` |
| `fixtures/build.cjs` | Los cinco estados, derivados de la vivienda de PSC-03 |
| `index.html` | Página del laboratorio |
| `tests/core.test.cjs` | 17 pruebas del núcleo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/` | Capturas revisadas de los cinco estados, en escritorio y móvil |

La página tiene:
- un resumen (muros con tipo y avisos);
- el plano con las capas de cada muro a escala; se pulsa un muro en el plano o en la lista;
- el muro elegido: su tipo, «dar la vuelta», el corte por capas con lo que hay a cada lado, la tabla de capas y sus avisos;
- las partidas de hoy frente a las de con tipos, y **qué cambia** en frases;
- las comprobaciones;
- «Proponer tipos por el uso» y la descarga del proyecto con la extensión.

## Reproducir

```sh
node labs/sculpt/psc-08/fixtures/build.cjs
node --test labs/sculpt/psc-08/tests/core.test.cjs
node --test labs/sculpt/psc-08/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-08/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 17/17.** Cubre:
- datos de prueba válidos, iguales a los JSON y a `fixtures.js`, sin chino;
- tipos de partida: suma de capas, «sin verificar», congelados;
- **la extensión no cambia nada del producto**: mediciones y presupuesto idénticos con y sin ella;
- sin tipos se mide como hoy;
- la pintura de hoy cuenta una cara de más en cada fachada;
- obra nueva por capas, cuadrando cada partida con las superficies del producto;
- lado exterior, orden de capas, capas centradas y acabado en las dos caras de un tabique;
- reforma: demolición por tipo y lo nuevo por capas;
- avisos de grosor, de uso y de declaración, uno por causa, y tolerancia ajustable;
- asignar en una copia validada, rechazar muro o tipo desconocido, limpiar la extensión al quitar;
- tipos propios validados y «dar la vuelta»;
- leer nunca lanza: versión, tipo roto y asignaciones huérfanas se dicen;
- «qué cambia» en frases, sin perder ni un metro;
- pintura por defecto de un tipo propio;
- propuesta por el uso sin pisar tipos puestos;
- ningún nombre chino ni id;
- aislamiento.

Las pruebas detectan **los doce errores introducidos a propósito** en el núcleo:
- lado exterior invertido;
- capas sin invertir;
- pintar dos caras en una fachada;
- sin aviso de grosor;
- demolición sin tipo;
- capas sin centrar;
- tipo sin hoja aceptado;
- tipos sin uso que no se limpian;
- muro inexistente aceptado;
- la propuesta pisa tipos puestos;
- sin aviso de uso;
- nombre chino aceptado.

**Navegador: 1/1, en escritorio y en móvil.** Comprueba:
- cada estado y su resumen;
- proponer tipos por el uso;
- pulsar un muro en el plano: capas, lados y corte;
- cambiar el tipo desde la página (aviso de grosor) y quitarlo, sin tocar los datos de prueba;
- Escape;
- partidas por capa en obra nueva y «qué cambia»;
- avisos de los tipos mal puestos;
- la descarga con la extensión;
- sin desborde horizontal; controles de al menos 44 px; rótulos del plano de al menos 11 px;
- ningún carácter chino visible;
- cero errores de consola.

**Corregido antes de publicar:**
- un tipo de fachada en un tabique daba tres avisos por la misma causa: ahora uno;
- «4 fachadas» contaba un tabique con tipo de fachada: ahora dice «muros con tipo de fachada» cuando alguno no da al exterior;
- los rótulos del corte se veían a menos de 8 px en el móvil: ahora son texto de la página;
- los tabiques finos no se podían pulsar en el plano: cada muro tiene una zona de toque de 120 mm a cada lado.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC08-1 | Dónde vive el tipo | Extensión opcional `x-…` (actual, sin cambio de contrato), o campo propio del muro en una versión nueva del contrato |
| D-PSC08-2 | Catálogo de tipos | Los seis de partida «sin verificar» (actual), o tipos con grosores tomados del CEC del CTE o de fichas de fabricante, citados. **Hace falta la fuente: no se inventa** |
| D-PSC08-3 | Cómo llega al presupuesto | Partidas por capa en lugar de «Tabiquería nueva» (actual en el laboratorio), por tipo completo (una partida por tipo de muro), o ligadas a partidas BC3 con su código. Afecta a C1–C4 y al comparador BC3 |
| D-PSC08-4 | Si el tipo no cuadra con el grosor | Solo avisar (actual); ajustar el grosor manteniendo la cara interior (con `wall-move-core`); o manteniendo el eje |
| D-PSC08-5 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficies naturales: el panel de propiedades del muro, el paso de medición/presupuesto y la importación de planos |

## Límites

- **No es una comprobación estructural, térmica ni acústica.** No calcula transmitancia, aislamiento acústico ni resistencia al fuego.
- **Grosores nominales sin verificar.** Sirven para dibujar y medir, no para justificar el CTE.
- **Encuentros entre muros.** Se mide como el producto, con la longitud al eje: en cada esquina, las capas de fuera quedan cortas y las de dentro largas en medio grosor de muro, y en los encuentros en T el tabique se mide hasta el eje del muro al que llega.
- **Muros curvos:** se miden con la superficie del producto, pero sus capas no se dibujan.
- **Caras parciales.** Un muro que solo en parte da a una estancia (por ejemplo, sigue hacia un patio) se trata entero según sus tres puntos de muestra.
- **Huecos:** se descuentan como en el producto; no se miden dinteles, jambas ni remates de cada capa.
- **Una planta y datos sintéticos.** No se ha probado con planos reales importados.
