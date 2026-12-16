# SCULPT ArchLang · corte AL-04, estancias y cerramiento (15/12/2026)

Autorización del propietario: «AUTORIZO EL CORTE AL-04 como laboratorio en este mismo PR en borrador» (#380). Anexo de referencia: `docs/product/sculpt-archlang-2026-12-15.md` (P-03). Cortes anteriores: `docs/integration/AL-00-02-ARCHLANG-CLAUDE.md` y `docs/integration/AL-03-ARCHLANG-CLAUDE.md`. No hay fusión, activación, despliegue ni gasto.

**Donante.** ArchLang 1.74.1, de Chan Meng, licencia MIT (`ChanMeng666/archlang` @ `9cf98d7a9e67a88f0b4782599f721c44981533e3`). Cada hallazgo lleva `origin` con donante, autor, licencia, commit, código y archivo de origen.

## Fuente fiel (AL-00, ampliada)

Se añaden 16 archivos del donante a `labs/sculpt/archlang-9cf98d7/donor/`. La copia pasa de 33 a 49 archivos.

- **Reglas:** `src/lint/rules/{per-room,enclosure,outdoor,alias-match}.ts` y `src/ir/checks.ts`. `room-contents.ts` ya estaba desde AL-03.
- **Apoyo:** `src/lint/defining.ts` y `src/furnish-table.ts` (pieza que define cada uso), `src/analyze/unassigned-pieces.ts` (suelo sin estancia en el que cabe una persona).
- **Planos de defecto del donante:** ocho `.arch` de `test/defect-corpus/`, usados como referencia de comportamiento.

`MANIFEST.sha256` se ha regenerado y `sha256sum -c` da todo correcto. Cada archivo coincide byte a byte con el commit. Ninguno de los 16 contiene chino. `PROCEDENCIA.md` lo detalla.

## Contrato (AL-01, ampliado; `js/plan-rules-core.js`)

- **18 códigos nuevos** en el catálogo, familia `rooms`, con título, causa y corrección en ES/EN/ZH. El catálogo pasa a 47 códigos.
- **13 umbrales nuevos** en `rubik-predeterminado`. Todos son valores por defecto de ArchLang, sin norma citada (grado nulo):

  | Clave | Valor | Para qué |
  |---|---|---|
  | `minRoomAreaM2` · `minWcAreaM2` · `minBathAreaM2` | 4 · 1,1 · 2 m² | Superficie mínima verosímil, general, de aseo y de baño |
  | `roomShortSideByUseMm` | tabla vacía | Lado mínimo por uso; vacía como en ArchLang, así que la regla no avisa |
  | `roomEdgeTolMm` | 200 mm | Distancia a la que un muro o un hueco cuenta en el borde de una estancia |
  | `maxUnenclosedMm` · `maxBoundaryGapMm` | 300 · 900 mm | Tramo sin muro en un baño; entre dos estancias |
  | `minFaceCoverRatio` · `minUnassignedM2` · `minStandableMm` | 0,95 · 0,5 m² · 600 mm | Suelo cerrado sin estancia |
  | `minOutsideShellM2` | 0,1 m² | Estancia fuera de los muros |
  | `wallGapMm` | 100 mm | Rendija entre dos muros que iban a encontrarse (nunca más de 500) |
  | `carBayWidthMm` | 2700 mm | Ancho de plaza de garaje; práctica común según ArchLang |

  Ninguno es normativa española: eso corresponde a AL-10 y AL-11. El fondo de garaje de ArchLang (5000 mm, grado V) no se incorpora, porque sin puerta de vehículos no se sabe qué lado es el fondo.

## AL-04 · Estancias y cerramiento (`js/plan-rules-rooms.js`)

El módulo es puro: no escribe en el proyecto. Reutiliza el marco de muro de `plan-rules-openings` (`frame`), el anillo de cada estancia de `project-core` (`roomRing`) y la familia de uso declarada o deducida del nombre (`roomFamily`, `roomFamilyFromName`).

### Decisiones de adaptación

1. **Suelo cerrado en rejilla de 25 mm.** La «cara» del donante es un agujero de la unión de los cuerpos de muro, con puertas y ventanas sin recortar. RUBIK la calcula en rejilla: lo que no alcanza el exterior sin cruzar un muro. En un plano calcado, los encuentros en T no comparten vértice; la rejilla cierra igual que el dibujo sin necesitar un grafo de ejes.
2. **Extremo de muro.** El cuerpo de un muro de RUBIK acaba en su punto final, sin el remate de medio espesor del donante. Un extremo está unido si su último tramo, a lo ancho del muro, toca el cuerpo de otro muro.
3. **Envolvente sin depender de la categoría.** En la casa de ejemplo, el muro de la puerta de entrada y el de la corredera del balcón son tabiques (`partition`) de fachada. Por eso `W_WALL_OUTSIDE_SHELL` no forma la envolvente solo con muros exteriores y de carga: un tramo de tabique está fuera cuando, a un lado y otro de su eje, el suelo es exterior. La profundidad se mide hasta el muro de envolvente más cercano.
4. **Terraza y balcón son estancias.** RUBIK no tiene superficies exteriores. `W_OUTDOOR_OVERLAPS_ROOM` mide una estancia `terrace` o `balcony` que pisa una interior; `W_ROOM_OVERLAP`, dos interiores.
5. **Luz natural.**
   - Una corredera que da al exterior, a una terraza, a un balcón o a una estancia anexa cuenta como ventana (puerta balconera); el donante solo cuenta ventanas. Sin esto, todos los dormitorios de Villa Linde, que se abren con correderas, salían sin ventana.
   - Una estancia anexa (`countsTowardArea === false`, como un mirador) presta sus ventanas a la estancia con la que linda: los dormitorios con mirador de la casa de ejemplo.
6. **Contenido solo en planos amueblados.** `W_ROOM_NO_FIXTURE`, `W_ROOM_MISSING_DEFINING` y `W_LABEL_PIECE_MISSING` no se juzgan si la planta no tiene ningún mueble: un PDF o un DXF importados darían un aviso por cada baño y cocina. Se declara como omisión `unfurnished`.
7. **Un código por estancia.** Un dormitorio sin ventana no se repite en `W_HABITABLE_NO_WINDOW`, y una estancia con `W_ROOM_NO_FIXTURE` no se repite en `W_ROOM_MISSING_DEFINING` (como en el donante).
8. **Dormitorios fuera de `W_ROOM_TOO_SMALL`.** Ya los mide el aviso de RUBIK `bedroom-area` (9 m²).
9. **Escaleras.** En un edificio, `inspectPlan` pasa la huella y el hueco de cada escalera de la planta (`Building.stairZonesOf`): son suelo asignado, no suelo sin estancia.
10. **Muros curvos.** Si una planta tiene alguno, las reglas de cerramiento no se miden en ella y cada muro curvo se declara como omitido. Las reglas por estancia sí se miden.

### Cobertura de los 20 códigos del grupo

| Estado | Códigos |
|---|---|
| **Se mide (18)** | `W_ROOM_TOO_SMALL`, `W_ROOM_TOO_NARROW`, `W_GARAGE_TOO_NARROW`, `W_BEDROOM_NO_WINDOW`, `W_HABITABLE_NO_WINDOW`, `W_BALCONY_NO_DOOR`, `W_ROOM_OVERLAP`, `W_OUTDOOR_OVERLAPS_ROOM`, `W_ROOM_NO_FIXTURE`, `W_ROOM_MISSING_DEFINING`, `W_LABEL_PIECE_MISSING`, `W_ROOM_NOT_ENCLOSED`, `W_BOUNDARY_NO_WALL`, `W_FLOOR_UNASSIGNED`, `W_ROOM_OUTSIDE_SHELL`, `W_WALL_OUTSIDE_SHELL`, `W_WALL_END_SHORT`, `W_EXTERIOR_RING_OPEN` |
| **Ya lo hace RUBIK (1)** | `W_ALIAS_MATCH`: RUBIK propone el uso por el nombre y el contenido (#280) y pide confirmarlo |
| **Sin datos (1)** | `W_GARAGE_OPENING_UNDERSIZED`: el contrato no distingue la puerta de vehículos y no admite campos nuevos |

`W_ROOM_TOO_NARROW` se mide contra la tabla del perfil, que está vacía en `rubik-predeterminado`, como en ArchLang: no avisa hasta que un perfil (por ejemplo, el de España) la llene. La cobertura se publica en `COVERAGE` (ES/EN/ZH).

### Qué avisa cada regla medida

| Código | Qué avisa en RUBIK |
|---|---|
| `W_ROOM_TOO_SMALL` | Estancia por debajo de 4 m² (aseo 1,1; baño 2). Pasos, trasteros, lavaderos y dormitorios fuera |
| `W_ROOM_TOO_NARROW` | Lado corto por debajo del mínimo del perfil para ese uso (inactiva por defecto) |
| `W_GARAGE_TOO_NARROW` | Garaje rectangular más estrecho que 2700 mm por coche; el nombre dice si son dos plazas |
| `W_BEDROOM_NO_WINDOW` | Dormitorio sin ventana ni puerta balconera en sus muros |
| `W_HABITABLE_NO_WINDOW` | Salón, comedor o cocina sin ventana ni puerta balconera |
| `W_BALCONY_NO_DOOR` | Balcón sin puerta, hueco ni ventana a ras de suelo a menos de un espesor de muro; si hay una ventana con antepecho, da su altura |
| `W_ROOM_OVERLAP` | Dos estancias interiores que comparten suelo (área exacta, por triángulos) |
| `W_OUTDOOR_OVERLAPS_ROOM` | Terraza o balcón sobre el suelo de una estancia interior |
| `W_ROOM_NO_FIXTURE` | Baño, aseo o cocina sin ningún aparato de su zona, en un plano amueblado |
| `W_ROOM_MISSING_DEFINING` | Estancia amueblada sin su pieza: cama o cuna; mesa; fregadero, placa y encimera; bañera o ducha; inodoro; lavabo junto al inodoro, salvo que haya uno en una estancia unida por un hueco que no sea la cocina |
| `W_LABEL_PIECE_MISSING` | El nombre cita una pieza tras «con»/«with» o entre paréntesis, sin negación, y no está dentro |
| `W_ROOM_NOT_ENCLOSED` | Baño o aseo con más de 300 mm de borde sin muro |
| `W_BOUNDARY_NO_WALL` | Dos estancias que se tocan más de 900 mm sin muro, puerta, hueco ni encimera o isla a caballo; cocina, comedor y salón entre sí no avisan |
| `W_FLOOR_UNASSIGNED` | Suelo cerrado fuera de toda estancia: al menos 0,5 m² con menos del 95 % cubierto, o un trozo en el que cabe una persona de pie |
| `W_ROOM_OUTSIDE_SHELL` | Al menos 0,1 m² de una estancia fuera de todo suelo cerrado y de todo muro (solo si la mitad o más está dentro) |
| `W_WALL_OUTSIDE_SHELL` | Tabique que sale más allá de la cara exterior de una envolvente cerrada |
| `W_WALL_END_SHORT` | Muro que se queda entre 1 y 100 mm del muro hacia el que va |
| `W_EXTERIOR_RING_OPEN` | Muro exterior de altura de puerta o más que acaba sin encontrarse con otro; da la distancia entre los dos extremos abiertos |

### Integración

- **`inspectPlan`** (`js/plan-validation-core.js`) añade, por planta, los hallazgos `rooms` a `rules` y las omisiones a `rulesSkipped`, con familia `rooms`. `findings` no cambia.
- **Interfaz** («Comprobar el plano»):
  - Hay una sección nueva, «Estancias y cerramiento en el plano», después de «Muebles y holguras en el plano».
  - Cada aviso muestra el nombre visible de la estancia (o de las dos), con su planta en un edificio, y nunca el id ni chino. Un muro se nombra por su tipo y largo («Tabique de 1,42 m»).
  - «Ver en el plano» selecciona la estancia o el muro.
  - La referencia muestra su unidad (mm o m²).
- `index.html` y `labs/plan-lab.html` cargan el módulo tras `plan-rules-furniture.js`.

## Planos reales revisados

**Vivienda de ejemplo (la que abre RUBIK).** 70 muros, 22 huecos, 13 estancias y 46 muebles. Da **2 avisos**, los dos reales: cocina (6,04 m²) y comedor (7,03 m²) sin ninguna ventana en sus muros. El calco no tiene ventanas en esa fachada. El suelo cerrado, las estancias, los tabiques y los extremos de muro no dan ningún aviso, pese a los encuentros en T del calco.

**Variantes de la casa de ejemplo** (en memoria, para ver que cada regla responde):

| Cambio | Aviso |
|---|---|
| Quitar el tabique entre el baño principal y el paso | `W_ROOM_NOT_ENCLOSED` 1143 mm |
| Borrar la estancia del lavadero | `W_FLOOR_UNASSIGNED` 2,8 m² |
| Sacar el dormitorio principal por la fachada | `W_ROOM_OUTSIDE_SHELL` 2,06 m² y `W_ROOM_OVERLAP` con el mirador |
| Acortar un tabique 60 mm | `W_WALL_END_SHORT` 60 mm |
| Quitar un muro de fachada | `W_EXTERIOR_RING_OPEN` 4590 mm |
| Tabique que sale por la fachada | `W_WALL_OUTSIDE_SHELL` 1300 mm |
| Quitar la corredera del balcón | `W_BALCONY_NO_DOOR` (ventana con antepecho a 900 mm) |

**Villa Linde** (`assets/delivery/examples/villa-linde.json`, edificio de dos plantas). Da **3 avisos**, todos de los datos:

- `W_GARAGE_TOO_NARROW`: «Garaje · 2 plazas» de 5200 mm; dos coches necesitan 5400 mm. El donante lo calibra así a propósito.
- `W_ROOM_NO_FIXTURE`: «Paso de baños» está declarado como baño.
- `W_BEDROOM_NO_WINDOW`: «Galería de dormitorios», un pasillo, está declarada como dormitorio.

El hueco de la escalera de la planta alta no sale como suelo sin estancia.

**Ejemplos del contrato** (`floorplan-project-v1` y sus variantes `f1b`, `f3`, `surfaces`). Ningún aviso de cerramiento. Dan avisos de contenido en el baño, que es real: el baño de ejemplo tiene inodoro pero no ducha ni lavabo, o no tiene aparatos.

**Importaciones.** `vivienda-mm.dxf`, `vivienda-dos-estancias.dxf`, el PDF vectorial (`plano-vectorial-extract.json`) y el IFC (`vivienda-ifc-extract.json`) no dan ningún aviso de cerramiento. Las estancias que crea la importación ocupan exactamente sus caras. Sin uso declarado, las reglas por uso las omiten como `no-uses`. Con usos, el salón del DXF de dos estancias da `W_HABITABLE_NO_WINDOW`, que es real: la única ventana cae en el dormitorio.

## Pruebas

| Prueba | Resultado |
|---|---|
| `tests/al04-plan-rules-rooms.test.cjs` (nueva). Se ejecuta en CI desde el final de `tests/al02-plan-rules-openings.test.cjs`, por la guarda de un archivo nuevo por PR. El flujo de CI no cambia. | 23/23 |
| `tests/al04-plan-rules-rooms.browser.test.cjs` (nueva; partición **bloqueante**), 1440×900 y 390×844 | 2/2 |
| `tests/al02-plan-rules-openings.test.cjs` (incluye AL-03 y AL-04; expectativas ajustadas a propósito: familia `rooms` en el catálogo y el umbral de tabla) | 62/62 |
| Importaciones unitarias: `plan-intake` · `g02-dxf` · `op07-s6-dxf` · `pdf-measurements` | 11/11 · 6/6 · 2/2 · 9/9 |
| `labs/plan-validator-poc.test.cjs` · `layout-review` unitaria · navegador | 7/7 · 16/16 · 2/2 |
| `al02` y `al03` navegador (orden de secciones ajustado a propósito) | 2/2 · 2/2 |
| `no-chinese-display.browser` · `presupuestar-analizar-corte2.browser` | 7/7 · 2/2 |
| Importaciones en navegador: `pdf-measurements` · `pdf-inspection` · `multiformat-guide` | 1/1 · 1/1 · 9/9 |
| `g02-dxf.browser` | 2/3: falla igual en el commit anterior a AL-04 (`10e1439d`). El navegador del contenedor nombra la descarga `download`, no `<planta>.dxf`; no lo causa este corte |
| `prove-workflows.py` contra la base · cobertura de pruebas de navegador | 1 alta certificada, sin cambios en el flujo · 0 sin cubrir |

`pdf-measurements.browser` falló una vez con la máquina cargada por otras ejecuciones en paralelo; sola pasa 1/1.

La prueba unitaria tiene, por regla, un caso que dispara y otro que no. Además comprueba:

- el catálogo de 18 códigos y la cobertura de los 20;
- las fuentes de los umbrales;
- mensajes en tres idiomas sin id ni chino, con el origen del donante;
- las omisiones de muros curvos, planos sin amueblar y estancias sin uso;
- la integración con `inspectPlan`, también en el edificio Villa Linde;
- los ejemplos del contrato y las importaciones DXF, PDF vectorial e IFC.

## Límites

1. **Rejilla de 25 mm.** Una rendija más estrecha que una celda entre dos muros puede quedar cerrada en la rejilla. Las rendijas pequeñas las avisa `W_WALL_END_SHORT`.
2. **Envolvente abierta simplificada.** El donante solo avisa si el último tramo del muro bordea una estancia con suelo fuera de todo anillo exterior. RUBIK avisa de todo extremo libre de un muro exterior de 2100 mm o más, en una planta con estancias. Un muro de jardín dibujado como `exterior` avisaría: debe ir como murete (`low`) o con otra categoría.
3. **Garaje.** Solo se mide el ancho: sin puerta de vehículos no se sabe dónde está el fondo.
4. **Nombres con piezas.** Se leen en español e inglés y solo tras «con»/«with» o entre paréntesis. Un nombre cuyo sustantivo principal es la pieza («Cama») no cuenta.
5. **Muros curvos.** Las reglas de cerramiento no se miden en esa planta.
6. **Fuentes en español.** Las cadenas `source` solo están en español y se ven así en la interfaz inglesa. Viene de AL-02.
7. **Umbrales.** Son de ArchLang y sin norma citada. Los sustituirán el perfil España (AL-10) y los decretos autonómicos (AL-11).

**Siguiente corte propuesto:** AL-05, cuando el propietario lo autorice.
