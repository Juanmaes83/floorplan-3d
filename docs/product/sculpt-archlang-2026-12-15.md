# SCULPT · ArchLang: comprobaciones, perfiles normativos, encargo, edición bloqueada y MCP

**Fecha:** 15/12/2026. **Responsable de la cartera:** Claude Code, por encargo del propietario. **Método:** [cartera canónica SCULPT](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/product/sculpt-metodologia-y-cartera-2026-11-10.md), con sus gates del §6 y los campos del §7. **Autoridad de producto:** [catálogo maestro](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/product/rubik-catalogo-maestro-mejoras-2026-11-09.md) (fila F13) y Documento Maestro (`docs/ESTADO-MAESTRO-RUBIK-SOTA.md`, vigente en la PR de Codex [#339](https://github.com/Juanmaes83/floorplan-3d/pull/339)).
**Base de RUBIK consultada:** `master@74169a160dda` (fusión de [#376](https://github.com/Juanmaes83/floorplan-3d/pull/376)).

> **Este anexo no autoriza implementación, fusión, publicación ni gasto.** Documenta la cartera y define los cortes. Cada corte pide la orden del propietario sobre su SHA, como en el resto de SCULPT.

## 0. Mandato del propietario (15/12/2026)

> «Nos interesa centrarnos en ArchLang y contar con las 86 comprobaciones suyas citando la autoría. Y que nuestro layout-review.js detecte todo lo que pueda. La parte de los perfiles por país me interesa también con sus umbrales y su normativa. Además, tenemos que añadir la española, es importante, y los decretos de habitabilidad autonómicos. La parte de contrato con encargo, editar la estancia bloqueando las demás, y el servidor de MCP con conector de Claude y app de ChatGPT […]. En definitiva debemos implementar todas las mejoras que aportan ArchLang a nuestra plataforma. […] Documentar primero y ejecutar después con SCULPT e integrar las piedras en Floor Plan 3D RUBIK.»

Este documento es la parte «documentar primero». La ejecución sigue los cortes del §11, en orden y con sus gates.

## 1. SOURCE · procedencia, licencia y autoría

| Campo | Valor |
|---|---|
| Donante | **ArchLang**, de **Chan Meng** (`ChanMeng666/archlang`). Fork propio: [`Juanmaes83/archlang`](https://github.com/Juanmaes83/archlang) |
| Commit revisado | `9cf98d7a9e67a88f0b4782599f721c44981533e3` (15/12/2026, fusión de la PR upstream #1596) |
| Paquete | `@chanmeng666/archlang` **1.74.1**; subpaquetes `archlang-3d`, `mcp`, `mcp-worker`, `web-component` y `font-cjk` |
| Licencia | **MIT**, «Copyright (c) 2026 Chan Meng». Copia literal en [`docs/licenses/archlang-MIT.txt`](../licenses/archlang-MIT.txt) (SHA-256 `92feb88c…083953`) |
| Pila | TypeScript, cero dependencias en el núcleo, pruebas con `vitest` |
| Decisión SOURCE | **GO** para adaptar reglas, perfiles, contrato de encargo, informe de impacto y patrón de MCP, con atribución. **HOLD** para el subpaquete `font-cjk`, que no aplica, y para cualquier texto en chino, que no se traslada a la interfaz (regla de idioma visible de `AGENTS.md`) |

**Cómo se cita la autoría.** Es obligatorio en todo corte y forma parte de su aceptación:

1. **Código.** Cada módulo o bloque adaptado abre con un comentario como el que ya usa `js/plan-validation-core.js` para su donante:
   ```js
   // SCULPT AL-02. Reglas W_DOOR_CLEARANCE y W_SWING_OBSTRUCTED adaptadas de ArchLang
   // (src/lint/rules/doors.ts), ChanMeng666/archlang@9cf98d7a9e67 (MIT, © 2026 Chan Meng).
   ```
2. **Dato.** Cada hallazgo lleva `origin: { donor: 'ArchLang', code: 'W_…', license: 'MIT' }`. Su umbral lleva la fuente normativa y el grado [V]/[S] del §6.
3. **Interfaz.** El detalle de un hallazgo muestra «Criterio adaptado de ArchLang (MIT, Chan Meng)». La lista de hallazgos no lo muestra, para no cargarla.
4. **Documentación.** Este anexo, `docs/licenses/archlang-MIT.txt` y el informe de cada corte.

## 2. Qué tiene RUBIK hoy y dónde encaja cada pieza

Regla de cirugía SCULPT: **ningún segundo motor**. Las comprobaciones de ArchLang entran en los dos revisores que ya existen y en el MCP local, no en un módulo paralelo.

| Pieza de RUBIK en master | Qué comprueba hoy | Consumidores |
|---|---|---|
| `js/layout-review.js` | 4 códigos de mobiliario en planta: `solape`, `holgura` (umbral manual), `escalera` (BW5) y `puerta` (barrido de hoja contra muebles). Estados `checked`, `partial` e `insufficient_evidence` | Editor (`furniture-overlaps-ui`, `plan-analysis-ui`), Asistente, amueblado inteligente, R03, MCP `review_layout` |
| `js/plan-validation-core.js` (SCULPT 1.1, donante `floorplan-to-3d-house`) | 6 comprobaciones de plano: ancho de puerta (700 mm; 900 en la entrada), altura de paso (2.100), altura libre declarada (2.100), dormitorio ≥ 9 m², ancho de escalera (900), altura libre de escalera (sin datos). Más el retranqueo a parcela | `plan-analysis-ui`, edificio |
| `tools/rubik-mcp` (`@rubik-sota/floorplan-mcp` 0.1.5) | Local por stdio y de solo lectura. 11 herramientas: `get_project_summary`, `list_project_elements`, `get_project_element`, `review_layout`, `diagnose_project`, `measure_elements`, `inspect_pair_clearance`, `check_route_2d`, `propose_layout`, `simulate_layout` y `get_workflow_guidance` | Claude Code, por `claude mcp add --transport stdio …` (uso real del propietario el 07/10/2026) |
| `js/project-core.js` | Familias de estancia (`roomFamily`, `roomFamilyFromContents`, `suggestRoomFamily`) | Tipo de estancia (#280), revisores |
| `js/label-layout-core.js`, `js/live-dimensions-core.js` | Colocación de rótulos y cotas en vivo | Plano 2D y láminas |
| `js/solar-core.js` | Sol y orientación del emplazamiento | Exterior y solar |
| ProposalV1 (K13, #287) y `js/assistant-proposals-core.js` | Propuestas revisables con diff y aplicación local | Asistente, MCP etapa 2, Comparar |

**Hallazgo de esta auditoría.** Los umbrales actuales de `plan-validation-core.js` (700, 900, 2.100, 9 m²) **no citan norma**. El corte AL-01 los conserva como perfil por defecto marcado «sin fuente verificada», y no los cambia hasta que el perfil España (AL-10) aporte la cita.

## 3. ISOLATE · familia funcional del donante

| Familia | Archivos del donante | Destino en RUBIK |
|---|---|---|
| Reglas | `src/lint/rules/*.ts` (24 archivos), `src/lint/ruleset.ts` (`LINT_PROFILES`, `DEFAULT_RULESET`), `src/error-catalog/*.ts` (causa) y `src/error-catalog-fixes.ts` (corrección) | `layout-review.js`, `plan-validation-core.js` y el contrato del AL-01 |
| Hechos | `src/describe/*` (adyacencias, huecos, estancias, mobiliario, comunicación vertical), `src/analyze/*` (circulación, superficie útil y construida, mediciones, ocupación) | Asistente (AG-1) y MCP |
| Encargo | `src/intent.ts`, esquema `intent.schema.json`, `docs/intent.md` | AL-12 |
| Edición bloqueada | `src/impact.ts`, `src/lock.ts`, `docs/edit-one-room.md` | AL-13 |
| MCP | `packages/mcp` (stdio), `packages/mcp-worker` (Cloudflare, `https://mcp.archlang.uk/mcp`, ADR 0026), `plugins/archlang/` (paquete para ChatGPT/Codex), `docs/integrations.md` | AL-15 |
| Evaluación | `eval/` (fidelidad y autoría) | AL-16 |
| Documentación de reglas | `docs/error-codes.md` (causa y corrección por código), `docs/analysis.md` (perfiles con fuente) | Traducción al español en este anexo |

**Línea base (AL-00, 15/12/2026).** La familia de AL-02 está copiada sin cambios en `labs/sculpt/archlang-9cf98d7/` (16 archivos, `MANIFEST.sha256` verificado contra el commit). Los 79 archivos de prueba del donante que citan los 14 códigos dan 5505 pruebas correctas y 1 fallo de entorno. La suite completa se cortó a los 25 minutos, con 489 archivos correctos y fallos solo de entorno. Detalle en `PROCEDENCIA.md`. Las demás familias se apoyan aún en la lectura del código, **no en una prueba**, hasta su corte.

## 4. CLASSIFY · las 86 comprobaciones de ArchLang

Las 86 son los códigos `W_*` de `src/lint/rules/`. La descripción en español traduce la del donante (`docs/error-codes.md`, MIT, © Chan Meng). Columnas:

- **Corte:** corte de ejecución del §11.
- **Equivalente en RUBIK:** «Sí» si ya existe una comprobación igual; «Parcial» si existe una parecida que hay que ampliar; «Ninguna» si no existe.
- **Dato que necesita RUBIK:** campos de `FloorPlanProjectV1` o del edificio de los que depende.
- **Clase SCULPT:** KEEP (adaptar la regla tal cual), GENERALISE (ampliar una comprobación de RUBIK), OPTIONALISE (activar solo con un perfil o en láminas), REPLACE (se queda la de RUBIK, que ya cubre el caso).

**Resumen:** RUBIK ya cubre **4**, cubre **20** en parte y no tiene **62**. Por clase: 51 KEEP, 17 GENERALISE, 14 OPTIONALISE y 4 REPLACE. Ninguna se descarta.

| # | Código | Corte | Qué detecta | Equivalente en RUBIK | Dato que necesita RUBIK | Clase |
|---|---|---|---|---|---|---|
| 1 | `W_CONNECTOR_AMBIGUOUS` | AL-02 | Una puerta o paso no une limpiamente dos estancias. | Ninguna | Huecos, muros y polígonos de estancia | KEEP |
| 2 | `W_DOORWAY_BLOCKED` | AL-02 | El rellano de llegada de una puerta está ocupado. | Ninguna | Huecos, muebles y lado de apertura | KEEP |
| 3 | `W_DOOR_CLEARANCE` | AL-02 | Puerta más estrecha que el paso libre mínimo del perfil. | Parcial: `plan-validation-core` `door-opening-width` (700/900 mm, sin fuente citada) | Hueco: `kind`, `widthMm`, `isEntrance` | GENERALISE |
| 4 | `W_DOOR_NEAR_CORNER` | AL-02 | Entre la jamba y la esquina queda menos muro que su espesor. | Ninguna | Hueco: posición en el muro; espesor y encuentros de muros | KEEP |
| 5 | `W_EXIT_APPROACH_BLOCKED` | AL-02 | Un mueble ocupa el espacio libre interior de una salida al exterior. | Ninguna | Hueco con `isEntrance`; muebles | KEEP |
| 6 | `W_LEAF_ACROSS_DOORWAY` | AL-02 | La hoja abierta queda atravesada delante de otra puerta. | Ninguna | Dos huecos y sus barridos | KEEP |
| 7 | `W_LEAF_TOO_WIDE` | AL-02 | Hoja batiente más ancha de lo que se fabrica. | Ninguna | Hueco: `widthMm` y tipo de hoja | OPTIONALISE |
| 8 | `W_OPENING_AT_JUNCTION` | AL-02 | El hueco invade un encuentro de muros o deja un machón demasiado corto. | Ninguna | Hueco y encuentros de muros | KEEP |
| 9 | `W_OPENING_LONGER_THAN_WALL` | AL-02 | El hueco es más ancho que el muro que lo aloja. | Ninguna (el editor limita al dibujar; falta en importaciones) | Hueco y longitud del muro | KEEP |
| 10 | `W_OPENING_OVERLAP` | AL-02 | Dos huecos del mismo muro se solapan o dejan un machón más fino que un parteluz. | Ninguna | Huecos del mismo muro | KEEP |
| 11 | `W_OPENING_PAST_WALL_END` | AL-02 | El hueco sobrepasa el extremo libre del muro. | Ninguna | Hueco y extremos del muro | KEEP |
| 12 | `W_POCKET_RUN` | AL-02 | Puerta corredera sin muro libre donde esconderse. | Ninguna (existe `sliding-door`) | Hueco `sliding-door`, longitud libre del muro | KEEP |
| 13 | `W_SWING_OBSTRUCTED` | AL-02 | El barrido de la hoja choca con un mueble, muro u otra hoja. | Parcial: `layout-review` `puerta` (solo contra muebles) | Hueco: bisagra y sentido; muros; muebles | GENERALISE |
| 14 | `W_WET_ROOM_DOOR` | AL-02 | Baño o aseo sin puerta, abierto a la cocina o usado como paso. | Ninguna | Familia de estancia; huecos | KEEP |
| 15 | `W_ACCESSIBLE_WC_SIDE_WALL` | AL-03 | En un aseo accesible, el inodoro queda demasiado lejos de todo muro lateral. | Ninguna | Marca de aseo accesible; inodoro | OPTIONALISE |
| 16 | `W_BED_UNDERSIZED` | AL-03 | Cama dibujada menor que la cama estándar más pequeña. | Ninguna | Mueble `bed`: anchura y largo | KEEP |
| 17 | `W_FIXTURE_BACK_TO_ROOM` | AL-03 | Aparato contra el muro pero orientado al revés. | Ninguna | Mueble: giro y muro de apoyo | KEEP |
| 18 | `W_FIXTURE_FLOATING` | AL-03 | Aparato sanitario o de cocina separado del muro. | Ninguna | Mueble: tipo (inodoro, lavabo, fregadero, placa) | KEEP |
| 19 | `W_FIXTURE_WRONG_ROOM` | AL-03 | El aparato no está dentro de la estancia que le corresponde. | Parcial: `roomFamilyFromContents` de `project-core` | Familia de estancia y tipo de mueble | GENERALISE |
| 20 | `W_FOOTPRINT_TRANSPOSED` | AL-03 | Pieza girada un cuarto de vuelta: el lado largo está en el eje equivocado. | Ninguna | Huella del catálogo frente a la dibujada | KEEP |
| 21 | `W_FURNITURE_ON_STAIR` | AL-03 | Mueble sobre una escalera o su meseta. | Sí: `layout-review` `escalera` (aviso BW5) | — | REPLACE (se conserva el de RUBIK) |
| 22 | `W_FURNITURE_ON_VOID` | AL-03 | Mueble sobre un hueco de forjado, ascensor o escalera mecánica. | Parcial: `layout-review` `escalera` (zona `hueco`) | Huecos de forjado del edificio | GENERALISE |
| 23 | `W_FURNITURE_OVERLAP` | AL-03 | Dos muebles se solapan. | Sí: `layout-review` `solape` | — | REPLACE (se conserva el de RUBIK) |
| 24 | `W_FURNITURE_OVER_WINDOW` | AL-03 | Mueble alto delante de una ventana, o mueble bajo ante una ventana hasta el suelo. | Ninguna | Ventanas (antepecho y altura); altura del mueble | KEEP |
| 25 | `W_FURNITURE_WALL_COLLISION` | AL-03 | Un mueble atraviesa un muro. | Sí: aviso W3 de solapes con muros (`furniture-overlaps-ui`) | — | REPLACE (se conserva el de RUBIK) |
| 26 | `W_FURN_CLEARANCE` | AL-03 | Está ocupado el espacio de uso de un aparato o mueble. | Parcial: `layout-review` `holgura` (umbral manual, entre muebles) | Mueble: tipo y espacio de uso por tipo | GENERALISE |
| 27 | `W_FURN_CLEAR_FRONT` | AL-03 | No está libre el frente que el mueble declara necesitar. | Parcial: `layout-review` `holgura` | Espacio frontal por tipo de mueble | GENERALISE |
| 28 | `W_FURN_CLEAR_SIDES` | AL-03 | No están libres los laterales que el mueble declara necesitar. | Parcial: `layout-review` `holgura` | Espacio lateral por tipo de mueble | GENERALISE |
| 29 | `W_HOB_FRIDGE_GAP` | AL-03 | Frigorífico u otro mueble alto demasiado cerca de la placa. | Ninguna | Tipos placa y frigorífico | KEEP |
| 30 | `W_HOB_NO_LANDING` | AL-03 | Poca encimera junto a la placa para dejar una olla. | Ninguna (R03 armarios paramétricos aporta encimeras) | Placa y encimera contigua | KEEP |
| 31 | `W_HOB_UNDER_WINDOW` | AL-03 | Placa de cocina bajo una ventana. | Ninguna | Placa y ventanas | KEEP |
| 32 | `W_SEAT_DRAWN_TWICE` | AL-03 | Una silla se dibuja sobre un asiento que otra pieza ya incluye. | Ninguna | Piezas compuestas del catálogo (mesa con sillas) | OPTIONALISE |
| 33 | `W_SEAT_FACING_AWAY` | AL-03 | Una silla de la mesa mira hacia fuera. | Ninguna | Sillas, mesa y giro | KEEP |
| 34 | `W_SEAT_FACING_WALL` | AL-03 | Sofá o butaca con el frente contra un muro. | Ninguna | Asientos y muros | KEEP |
| 35 | `W_TABLE_NO_SEAT` | AL-03 | Mesa de comedor en la estancia de día sin asientos. | Ninguna | Mesa, sillas y familia de estancia | KEEP |
| 36 | `W_WC_SIDE_CLEARANCE` | AL-03 | El eje del inodoro queda demasiado cerca de un muro o aparato lateral. | Ninguna | Inodoro: eje y giro; muros y aparatos laterales | KEEP |
| 37 | `W_ALIAS_MATCH` | AL-04 | El uso de la estancia se dedujo de un nombre indirecto, no declarado. | Sí: tipo declarado frente a `suggestRoomFamily` (#280) | — | REPLACE (se conserva el de RUBIK) |
| 38 | `W_BALCONY_NO_DOOR` | AL-04 | Balcón sin acceso. | Ninguna | Familia balcón/terraza; huecos | KEEP |
| 39 | `W_BEDROOM_NO_WINDOW` | AL-04 | Dormitorio sin ventana. | Ninguna | Familia de estancia; ventanas | KEEP |
| 40 | `W_BOUNDARY_NO_WALL` | AL-04 | Dos estancias se tocan sin muro entre ellas. | Ninguna | Bordes compartidos y muros | OPTIONALISE |
| 41 | `W_EXTERIOR_RING_OPEN` | AL-04 | Los muros exteriores no cierran: la envolvente tiene un hueco. | Ninguna | Muros con tipo exterior | KEEP |
| 42 | `W_FLOOR_UNASSIGNED` | AL-04 | Suelo cerrado por muros que no pertenece a ninguna estancia. | Ninguna | Muros y estancias | KEEP |
| 43 | `W_GARAGE_OPENING_UNDERSIZED` | AL-04 | Puerta de vehículos del garaje demasiado estrecha. | Ninguna | Hueco de garaje | OPTIONALISE |
| 44 | `W_GARAGE_TOO_NARROW` | AL-04 | Garaje demasiado estrecho o corto para aparcar. | Ninguna | Familia garaje; dimensiones | OPTIONALISE |
| 45 | `W_HABITABLE_NO_WINDOW` | AL-04 | Salón, comedor o cocina sin ventana. | Ninguna | Familia de estancia; ventanas | KEEP |
| 46 | `W_LABEL_PIECE_MISSING` | AL-04 | El nombre de la estancia cita una pieza que no contiene. | Ninguna | Nombre visible (`nm()`) y contenidos | OPTIONALISE |
| 47 | `W_OUTDOOR_OVERLAPS_ROOM` | AL-04 | Una superficie exterior se superpone al suelo de una estancia. | Ninguna (exterior editable P-07) | Superficies de exterior y estancias | KEEP |
| 48 | `W_ROOM_MISSING_DEFINING` | AL-04 | Estancia amueblada a la que le falta la pieza que la define. | Parcial: `roomFamilyFromContents` | Familia y contenidos | GENERALISE |
| 49 | `W_ROOM_NOT_ENCLOSED` | AL-04 | Baño no cerrado del todo. | Ninguna | Bordes de la estancia y muros | KEEP |
| 50 | `W_ROOM_NO_FIXTURE` | AL-04 | Baño o cocina sin aparatos. | Ninguna | Familia de estancia; muebles | KEEP |
| 51 | `W_ROOM_OUTSIDE_SHELL` | AL-04 | La estancia queda en parte fuera de los muros del edificio. | Ninguna | Estancias y envolvente de muros | KEEP |
| 52 | `W_ROOM_OVERLAP` | AL-04 | Dos estancias se solapan. | Ninguna | Polígonos de estancia | KEEP |
| 53 | `W_ROOM_TOO_NARROW` | AL-04 | Estancia o pasillo más estrecho de lo que el perfil pide a su uso. | Ninguna | Estancia: polígono, familia; anchura libre entre muros | KEEP |
| 54 | `W_ROOM_TOO_SMALL` | AL-04 | Estancia menor que la superficie mínima de su uso en el perfil. | Parcial: `plan-validation-core` `bedroom-area` (9 m², sin fuente citada) | Estancia: polígono, familia, superficie útil | GENERALISE |
| 55 | `W_WALL_END_SHORT` | AL-04 | Un muro se queda a pocos milímetros del muro al que va. | Ninguna | Extremos de muros | KEEP |
| 56 | `W_WALL_OUTSIDE_SHELL` | AL-04 | Un muro interior sale fuera de la envolvente. | Ninguna | Muros interiores y envolvente | KEEP |
| 57 | `W_BATH_VIA_BEDROOM` | AL-05 | Solo se llega al baño a través de un dormitorio. | Ninguna | Grafo de accesos y familias | KEEP |
| 58 | `W_CIRCUITOUS_PATH` | AL-05 | Se llega a una estancia por un rodeo excesivo. | Ninguna | Ruta real frente a distancia directa (límite 3,0×) | KEEP |
| 59 | `W_CORRIDOR_DRAWN_INSIDE` | AL-05 | La única entrada parece ser el balcón: el vestíbulo no tiene puerta al exterior. | Ninguna | Familias de paso; huecos exteriores | KEEP |
| 60 | `W_ENTRANCE_INTO_PRIVATE` | AL-05 | La entrada desde el exterior da a un dormitorio, baño o aseo. | Ninguna | Hueco de entrada y familia | KEEP |
| 61 | `W_EXTERIOR_DOOR_ONTO_ROOF` | AL-05 | Una puerta exterior abre sobre la cubierta de la planta inferior teniendo otra entrada. | Ninguna | Edificio multiplanta; huellas por planta | KEEP |
| 62 | `W_NO_ENTRANCE` | AL-05 | El plano no tiene puerta exterior. | Ninguna (existe `isEntrance`) | Huecos con `isEntrance` | KEEP |
| 63 | `W_PATH_TOO_NARROW` | AL-05 | El recorrido hasta una estancia se estrecha por debajo del paso mínimo. | Parcial: MCP `check_route_2d` | Ruta, puertas y muebles; paso del perfil | GENERALISE |
| 64 | `W_ROOM_DISCONNECTED` | AL-05 | Estancia sin puerta: no se puede entrar. | Ninguna | Grafo de estancias y huecos | KEEP |
| 65 | `W_ROOM_NO_CLEAR_PATH` | AL-05 | No se puede entrar ni cruzar la estancia por el mobiliario. | Parcial: MCP `check_route_2d` (disco de diámetro explícito) | Muebles; diámetro de paso del perfil | GENERALISE |
| 66 | `W_ROOM_UNREACHABLE` | AL-05 | Estancia inalcanzable desde la entrada. | Parcial: ruta de NAV-3D y MCP `check_route_2d` | Grafo de accesos desde la entrada | GENERALISE |
| 67 | `W_ROOM_VIA_PRIVATE` | AL-05 | Todo camino a una estancia pasa por un dormitorio, baño o aseo concreto. | Ninguna | Grafo de accesos y familias | KEEP |
| 68 | `W_SHAFT_FOOTPRINT_MISMATCH` | AL-06 | El hueco de ascensor no coincide entre plantas contiguas. | Ninguna | Huecos verticales por planta | OPTIONALISE |
| 69 | `W_STAIR_HEAD_VOID` | AL-06 | Se abre un hueco en la meseta de llegada. | Ninguna | Escalera y huecos de forjado | KEEP |
| 70 | `W_STAIR_NO_LANDING` | AL-06 | Tramo sin meseta al pie o en cabeza, o meseta intermedia demasiado corta. | Ninguna | Escalera y mesetas | KEEP |
| 71 | `W_STAIR_NO_VOID` | AL-06 | El forjado superior tapa la llegada de la escalera. | Parcial: `plan-validation-core` `stair-headroom` (sin datos) | Hueco de forjado de la planta superior | GENERALISE |
| 72 | `W_STAIR_RISER_TOO_HIGH` | AL-06 | Las tabicas resultan demasiado altas. | Ninguna | Número de peldaños y altura entre plantas | KEEP |
| 73 | `W_STAIR_SIDE_ENTRY` | AL-06 | Una puerta abre al costado de un tramo. | Ninguna | Escalera y huecos | KEEP |
| 74 | `W_STAIR_TOO_STEEP` | AL-06 | Escalera demasiado corta para salvar la altura de planta. | Parcial: `plan-validation-core` `stair-width` (solo anchura) | Escalera: longitud, peldaños, altura de planta | KEEP |
| 75 | `W_STAIR_UNMATCHED` | AL-06 | Comunicación vertical presente solo en una planta. | Ninguna | Escaleras con `fromLevelId` y planta de llegada | KEEP |
| 76 | `W_SWING_OVER_STAIR` | AL-06 | El barrido de una puerta invade una escalera o su meseta. | Parcial: `layout-review` `puerta` (solo muebles) | Barrido y escalera | GENERALISE |
| 77 | `W_ANNOTATION_OVERLAP` | AL-07 | Un rótulo o cota se imprime sobre un símbolo, muro, barrido u otro rótulo, o sale de su estancia. | Parcial: `label-layout-core` | Cajas de rótulos de la lámina | GENERALISE |
| 78 | `W_DIM_INSIDE` | AL-07 | Una cota manual cae dentro del edificio. | Ninguna | Cotas manuales (medición M) | OPTIONALISE |
| 79 | `W_DIM_OVERLAP` | AL-07 | Dos cotas manuales se dibujan una encima de otra. | Ninguna | Cotas manuales | OPTIONALISE |
| 80 | `W_DIM_TEXT_MISMATCH` | AL-07 | El número de una cota no coincide con lo que mide. | Ninguna (aplica a cotas leídas de un PDF importado) | Cotas importadas y su texto | OPTIONALISE |
| 81 | `W_DIM_THICKNESS_UNPLACED` | AL-07 | Falta la cota de espesor de un muro porque taparía un rótulo. | Parcial: `live-dimensions-core` | Cotas automáticas y rótulos | OPTIONALISE |
| 82 | `W_OPENING_NOT_DIMENSIONED` | AL-07 | Un hueco de fachada no está en ninguna cadena de cotas. | Parcial: `live-dimensions-core` | Cadenas de cotas exteriores | OPTIONALISE |
| 83 | `W_ROOM_LABEL_OUTSIDE` | AL-07 | El ancla del rótulo de una estancia cae fuera de ella. | Parcial: `label-layout-core` | Ancla del rótulo y polígono | GENERALISE |
| 84 | `W_SCALE_WITHOUT_PAPER` | AL-07 | La escala declarada no tiene tamaño de papel. | Ninguna (las láminas fijan papel) | Lámina: escala y formato | OPTIONALISE |
| 85 | `W_TITLE_OVERFLOW` | AL-07 | Un dato del cajetín no cabe en su fila. | Ninguna | Cajetín de lámina | KEEP |
| 86 | `W_ROOM_NOT_EQUATOR_FACING` | AL-08 | Una estancia habitable tiene ventanas, pero ninguna hacia el sol (al sur en España). | Parcial: `solar-core` y orientación del emplazamiento | Norte del proyecto; ventanas por estancia | GENERALISE |

**Cómo mide ArchLang, y cómo se adapta.** Las superficies son **útiles**, medidas por dentro de los muros, como piden las normas. Las anchuras son **libres** entre caras interiores. Un dormitorio es doble por su cama, no por su nombre. Una estancia poligonal o circular no se mide y devuelve «sin datos». RUBIK adopta las mismas reglas de medida, con los estados que ya usa (`review`, `insufficient-data` y `within-reference` en el plano; `checked`, `partial` e `insufficient_evidence` en el mobiliario). Ningún hallazgo dice «cumple» o «incumple»: todos son **orientativos**.

## 5. Perfiles de ArchLang: umbrales y normativa

Fuente: `docs/analysis.md` del donante (MIT, © Chan Meng). **[V]** = texto oficial leído por el autor. **[S]** = copia de terceros o fuente secundaria. ArchLang los declara **orientativos, nunca de cumplimiento**, y RUBIK mantiene esa advertencia.

| Perfil | Umbrales |
|---|---|
| Por defecto (sin perfil) | Puertas ≥ 700 mm, estancias ≥ 4 m², paso libre ≥ 700 mm, rodeo ≤ 3,0×, sin margen de barrido. Las comprobaciones de vivienda no se aplican a un plano no residencial |
| `residential-basic` | Los del perfil por defecto, juzgando siempre el plano como vivienda |
| `accessibility-advisory` | Puertas ≥ 850 mm, estancias ≥ 5 m², paso libre ≥ 900 mm, rodeo ≤ 3,0×, 150 mm de margen de barrido, eje del inodoro a ≥ 450 mm de muro o aparato lateral |
| `cn-residential-advisory` | Los del perfil por defecto, más superficies, anchos de dormitorio y anchos de paso de la normativa residencial china |
| `uk-residential-advisory` | Los del perfil por defecto, más superficies y anchos de dormitorio del estándar de espacio de Inglaterra, anchos de vestíbulo y fondo de garaje |
| `us-residential-advisory` | Los del perfil por defecto, más superficies y anchos de estancias habitables y anchos de pasillo del código residencial modelo de EE. UU. |

| Comprobación | China | Reino Unido | EE. UU. |
|---|---|---|---|
| Superficie de dormitorio (`W_ROOM_TOO_SMALL`) | 5 m² (GB 55038-2025 §4.1.1(1) [V]); doble 9 m² (GB 50096-2011 §5.2.1(1) [S]) | Sencillo 7,5 m² y doble 11,5 m² (NDSS 10(c) y 10(d) [V]) | 6,5 m² (IRC R304.1 [S]) |
| Salón y comedor | Salón 10 m² (GB 50096-2011 §5.2.2 [S]) | — | 6,5 m² cada uno (IRC R304.1 [S]) |
| Cocina | 3,5 m² (GB 55038-2025 §4.1.4 [V]) | — | Exenta: se aplica el mínimo general de 4 m² |
| Anchura de estancia (`W_ROOM_TOO_NARROW`) | Dormitorio 1.800 mm libres (GB 55038-2025 §4.1.1(3) [V]) | Dormitorio 2.150 mm (NDSS 10(c) [V]); doble 2.550 mm; un doble por vivienda 2.750 mm (NDSS 10(e) [V]) | Salón, comedor y dormitorio 2.134 mm (IRC R304.2 [S]) |
| Anchura de paso (`W_ROOM_TOO_NARROW`) | Entrada 1.200 mm (recomendación, no obligación); hacia dormitorio o salón 1.000 mm; hacia cocina, baño, aseo o trastero 900 mm (GB 50096-2011 §5.7.1 [S]) | Vestíbulo, pasillo y entrada 900 mm (Approved Document M4(2) [S]) | Vestíbulo, pasillo y entrada 914 mm (IRC R311.6 [S]) |
| Iluminación natural (criterio R7) | 1/7 (GB 50096-2011 §7.1.5 [V]) | 8 %, valor genérico (sin cifra inglesa leída) | 8 % (IRC R303.1 [S]) |
| Eje del inodoro a muro o aparato lateral (`W_WC_SIDE_CLEARANCE`) | 400 mm por defecto (GB 50096-2011 no da cifra) | 400 mm (Approved Document M4(2), Diagrama 2.5, 400–500 mm [V]) | 381 mm, 15 in (IRC P2705.1 [S]) |
| Fondo libre de garaje (`W_GARAGE_TOO_NARROW`) | 5.000 mm por defecto (plaza: Buckinghamshire, Tabla 9 [V]) | 6.000 mm (Monmouthshire SPG Domestic Garages 2013 ¶12, que cita Manual for Streets; Buckinghamshire, Tabla 11 [V]) | 5.000 mm por defecto (sin cifra leída) |

Pendientes en el propio donante: el espacio frontal del inodoro (IRC R307.1) y la ventana de evacuación del dormitorio (IRC R310; Approved Document B 2.10) esperan su regla. **Ningún perfil de ArchLang es español.**

## 6. Perfil España y decretos autonómicos de habitabilidad

Es la aportación propia de RUBIK. ArchLang aporta el mecanismo (perfil con umbral, fuente y grado). RUBIK aporta el contenido: la normativa estatal, la de cada comunidad autónoma y, más adelante, la municipal.

### 6.1 Reglas de verificación (obligatorias)

1. **Ningún umbral sin cita.** Cada cifra lleva norma, artículo o apartado, versión consolidada, fecha de consulta, URL oficial y SHA-256 del documento descargado.
2. **Grado [V] solo con texto oficial:** BOE para la normativa estatal, el boletín de cada comunidad (DOGC, BOPV, DOG, BOC, BOIB, DOGV, BON, BOCM, BOJA, BOA, BOCYL, BORM, BOPA, DOE, BOR, DOCM) y `codigotecnico.org` para los documentos del CTE. Una web de terceros solo da **[S]**, y el hallazgo lo indica.
3. **Vigencia comprobada.** Se registran las modificaciones y derogaciones. Si una norma se sustituye, el perfil se versiona y no se reescribe.
4. **Orientativo.** El texto visible dice «Revisión orientativa según [norma]. No sustituye la cédula o licencia ni el criterio del técnico competente». Nunca «cumple».
5. **Ámbito.** Cada umbral indica a qué se aplica: obra nueva, reforma, vivienda protegida o libre, y si existe régimen transitorio. Si el proyecto no aporta ese dato, el hallazgo devuelve «sin datos» y no supone nada.
6. **Elección del perfil.** El emplazamiento del proyecto (Catastro y parcela, ya en master) **sugiere** la comunidad y el municipio. El profesional lo confirma; nada se aplica en silencio.
7. **Capas.** Estatal + autonómica + municipal. Se aplica la más exigente de las que el profesional active, y el hallazgo nombra la capa que lo motiva.

### 6.2 Normativa estatal candidata

Identificación preliminar. Cada fila se verifica en el corte AL-10 antes de extraer una sola cifra.

| Norma | Qué aporta al perfil | Códigos que alimenta |
|---|---|---|
| Código Técnico de la Edificación (RD 314/2006 y modificaciones), **DB-SUA** | Seguridad de utilización y accesibilidad: escaleras (huella, contrahuella, mesetas), barreras, puertas en itinerarios accesibles, vivienda accesible | `W_STAIR_*`, `W_DOOR_CLEARANCE`, `W_PATH_TOO_NARROW`, `W_ACCESSIBLE_WC_SIDE_WALL` |
| CTE **DB-HS 3** | Calidad del aire interior: ventilación por tipo de local | `W_HABITABLE_NO_WINDOW`, `W_BEDROOM_NO_WINDOW` (como comprobación de ventilación, no de luz) |
| CTE **DB-SI** | Evacuación (sobre todo en edificios y locales) | `W_NO_ENTRANCE`, `W_EXIT_APPROACH_BLOCKED`, `W_CIRCUITOUS_PATH` |
| CTE **DB-HE** | Envolvente y energía (comparativa de envolvente de P-03) | Fuera de las 86; hechos para P-03 |
| RD 505/2007, condiciones básicas de accesibilidad | Marco de accesibilidad en edificación | Perfil de accesibilidad España |
| Ordenanzas provisionales de vivienda de protección oficial (1969), donde sigan siendo supletorias | Superficies y dimensiones mínimas de piezas | `W_ROOM_TOO_SMALL`, `W_ROOM_TOO_NARROW` |

### 6.3 Comunidades autónomas

Identificación **preliminar**: número, fecha, vigencia y modificaciones de cada norma se comprueban en su boletín oficial en el corte AL-11. Donde no hay decreto autonómico general identificado, rige la normativa municipal y así se indicará.

| Comunidad | Norma de habitabilidad candidata | Estado |
|---|---|---|
| Andalucía | Sin decreto autonómico general identificado; planeamiento y ordenanzas municipales | Por verificar |
| Aragón | Por identificar | Por identificar |
| Principado de Asturias | Decreto 39/1998, normas de diseño en edificios destinados a viviendas | Por verificar |
| Illes Balears | Decreto 145/1997, condiciones de dimensionamiento, higiene e instalaciones de las viviendas, y sus modificaciones | Por verificar |
| Canarias | Decreto 117/2006, condiciones de habitabilidad de las viviendas | Por verificar |
| Cantabria | Decreto 141/1991, condiciones mínimas de habitabilidad | Por verificar |
| Castilla-La Mancha | Por identificar | Por identificar |
| Castilla y León | Por identificar | Por identificar |
| Cataluña | Decreto 141/2012, condiciones mínimas de habitabilidad de las viviendas y cédula de habitabilidad | Por verificar |
| Comunitat Valenciana | Normas de diseño y calidad DC-09 (Decreto 151/2009 y Orden de 7/12/2009); comprobar si han sido sustituidas | Por verificar vigencia |
| Extremadura | Por identificar | Por identificar |
| Galicia | Decreto 29/2010, normas de habitabilidad de viviendas de Galicia | Por verificar |
| Comunidad de Madrid | Sin decreto autonómico general identificado; en Madrid capital, Normas Urbanísticas del Plan General de 1997 | Por verificar |
| Región de Murcia | Por identificar | Por identificar |
| Comunidad Foral de Navarra | Decreto Foral 142/2004, condiciones mínimas de habitabilidad | Por verificar |
| País Vasco | Decreto 80/2022, condiciones mínimas de habitabilidad y normas de diseño de las viviendas | Por verificar |
| La Rioja | Por identificar | Por identificar |
| Ceuta y Melilla | Ordenanzas municipales | Por identificar |

### 6.4 Qué se extrae de cada norma

Sin cifras hasta verificar la fuente. Cada concepto se asigna a un código existente siempre que sea posible, para no multiplicar reglas.

| Concepto habitual en los decretos | Código de ArchLang que lo aplica | Ampliación necesaria en RUBIK |
|---|---|---|
| Superficie útil mínima de vivienda | — (nuevo) | `vivienda-superficie-util`, sobre `Surface.home` |
| Superficie útil mínima por pieza (estancia, dormitorio sencillo y doble, cocina, baño) | `W_ROOM_TOO_SMALL` | Tabla por uso y por número de dormitorios |
| Figura libre inscribible (círculo o rectángulo mínimo) por pieza | `W_ROOM_TOO_NARROW` | Comprobar el círculo inscrito, además del lado corto |
| Anchura mínima de pasillo y vestíbulo | `W_ROOM_TOO_NARROW` (paso), `W_PATH_TOO_NARROW` | — |
| Altura libre mínima | — | `declared-room-height` de `plan-validation-core`, con cita |
| Iluminación y ventilación natural (superficie de hueco respecto a la pieza) | `W_HABITABLE_NO_WINDOW`, `W_BEDROOM_NO_WINDOW`, criterio R7 | Proporción hueco/suelo por pieza |
| El baño no abre a la cocina ni se accede a él solo desde un dormitorio cuando es el único | `W_WET_ROOM_DOOR`, `W_BATH_VIA_BEDROOM` | — |
| Ancho de puerta de paso y de entrada | `W_DOOR_CLEARANCE` | `door-opening-width`, con cita |
| Escalera interior (huella, contrahuella, anchura) | `W_STAIR_RISER_TOO_HIGH`, `W_STAIR_TOO_STEEP`, `W_STAIR_NO_LANDING` | `stair-width`, con cita |
| Espacio para tender y para la lavadora | — (nuevo) | `tendedero`, `lavadero` |
| Vivienda exterior (fachada a vía o espacio público) | — (nuevo) | Necesita el emplazamiento y las fachadas |

## 7. Contrato de encargo (AL-12)

ArchLang convierte un encargo («un piso de dos dormitorios, un baño de unos 6 m², unos 55 m² en total») en un `intent.json`: estancias por concepto, número, horquillas de superficie, ventanas y orientación, aparatos, adyacencias y alcanzabilidad. Cada expectativa conserva la frase del encargo de la que sale (`source`). Ofrece dos usos:

- **Puerta** (`validate --intent`): falla si no se cumple una expectativa obligatoria.
- **Medidor** (`score --brief`): devuelve una fracción de satisfacción y subpuntuaciones, para seguir el avance edición a edición.

**Adaptación en RUBIK.** Se crea `RubikEncargoV1` dentro de la propuesta del proyecto. No es un proyecto paralelo: se guarda con la persistencia F0 y se lee con los hechos de AL-14. El Asistente redacta el borrador desde el texto del cliente y **el profesional lo confirma**. En Diseñar, un panel muestra «Encargo: 7 de 9 expectativas cumplidas» con la frase del encargo junto a cada una. GEN-01 lo usa como criterio de aceptación de las distribuciones generadas. **ID maestro:** GEN-01 (dependencia «Criterios y pruebas») y AG-1. La decisión queda **PENDIENTE DEL PROPIETARIO**.

## 8. Editar una estancia bloqueando las demás (AL-13)

ArchLang compara el plano antes y después de una edición (`archlang impact`). El informe lista lo que se movió y por qué (cadena de dependencias), lo que se mantuvo, lo que se rompió y lo que se arregló. Con `--lock` declara qué elementos no pueden cambiar, y la herramienta sale con código 2 si alguno cambia: se movió, cambió de tamaño o de anfitrión, cambió el sentido de la hoja o el tipo, desapareció o apareció. Renombrar no cuenta como cambio.

**Adaptación en RUBIK.** En Diseñar, al editar una estancia, la opción «Bloquear las demás» marca el resto de estancias, muros y huecos. Antes de aplicar, RUBIK muestra el informe de impacto con el mismo diff de ProposalV1 (K13) y el preflight PRE-01. Si un elemento bloqueado cambia, **no se aplica** y se dice cuál y cuánto («El salón pasa de 16,2 m² a 15,1 m²; borde inferior −200 mm»). Encaja con el Asistente (AG-2/AG-3) y con el MCP (`simulate_layout`). **ID maestro:** PRE-01 y AG-3. La decisión queda **PENDIENTE DEL PROPIETARIO**.

## 9. MCP: conector de Claude y app de ChatGPT (AL-15)

**Lo que tenemos.** Un MCP local por stdio, de solo lectura, con 11 herramientas, que lee un JSON exportado. Ya funciona en Claude Code y en Claude Desktop sin coste:

```bash
claude mcp add --transport stdio rubik-floorplan -- node /ruta/al/repo/tools/rubik-mcp/src/server.mjs --project /ruta/al/proyecto.json
```

**Lo que hace ArchLang** (según su ADR 0026 y `docs/integrations.md`):

- El mismo registro de herramientas se sirve por dos vías: npm por stdio y un servidor remoto en Cloudflare Workers (`POST /mcp`, Streamable HTTP sin estado, sin inicio de sesión ni cookies).
- Límites por recuento, nunca por reloj: 64 KB por argumento (`E_INPUT_TOO_LARGE`) y 600 peticiones por minuto y dirección (`E_RATE_LIMITED`).
- No registra cuerpos ni fuentes. Solo telemetría de nombre de herramienta y códigos de diagnóstico.
- Un visor MCP App (`ui://archlang/viewer`) muestra el plano dentro del chat.
- Para ChatGPT y Codex publica un paquete «Agent Plugins» (`plugin.json`, `mcp.json`, `skills/` e icono) que apunta al servidor remoto. Lleva revisión de OpenAI y un nuevo escaneo cada vez que cambian las herramientas.

**Plan por etapas para RUBIK:**

| Etapa | Qué | Coste o decisión |
|---|---|---|
| 15.0 Investigación | Verificar en la documentación oficial vigente de Anthropic (conectores personalizados) y de OpenAI (apps y plugins) los requisitos de transporte, autenticación, revisión y política de datos. No se decide de memoria | Sin coste |
| 15.1 Herramientas nuevas en el MCP local | `lint_plan` con perfil, `describe_plan` (hechos), `check_encargo` (AL-12) e `impact_lock` (AL-13), sobre el mismo registro (C3 del plan v1.12) | Sin coste |
| 15.2 Servidor remoto sin estado | El mismo registro por HTTP. El proyecto llega como argumento con límite de tamaño o por un enlace compartido de solo lectura (`api/share.js`). Sin guardar nada, sin registrar cuerpos y con límite de peticiones. Candidatos: función de Vercel en el proyecto actual o Worker | **Decisión del propietario:** alojamiento, gasto, privacidad y autenticación |
| 15.3 Conector de Claude | Alta del servidor remoto como conector personalizado; guía de uso en español | Decisión de publicación |
| 15.4 App de ChatGPT | Paquete de plugin y visor `ui://rubik/plano` con el plano 2D; envío a revisión | **Publicación externa: autorización expresa** |
| 15.5 Catálogo Docker MCP | Ficha en el registro (fork `Juanmaes83/mcp-registry`) | Posterior |

**Límites que no cambian.** El servidor remoto **nunca escribe** en el proyecto del usuario: devuelve diagnósticos, hechos o una variante JSON que el profesional importa y revisa (OP-12, «MCP por permisos»). Los datos de clientes no salen sin su consentimiento. **ID maestro:** OP-12 y etapas MCP 3/4, con AG-1. La parte remota queda **PENDIENTE DE DECISIÓN** por gasto y publicación.

## 10. Hechos del plano y evaluación (AL-14, AL-16)

- **Hechos (`describe`).** Adyacencias, huecos por estancia, superficie útil y construida, circulación y comunicación vertical, como datos sin dibujo. Alimentan al Asistente (AG-1), al encargo (AL-12), a los textos de entrega (la película de RUBIK puede rotular cifras verificadas, como hace `film-archlang`) y al MCP.
- **Evaluación.** El arnés de ArchLang mide fidelidad y autoría con casos fijos. RUBIK adopta un arnés propio con planos sintéticos y públicos con permiso: cada regla tiene un caso que debe saltar y otro que no, y cada perfil una tabla de valores límite.

## 11. Cortes, orden y gates

Los alias AL-xx **no son IDs maestros**. Cada corte declara su ID o «PENDIENTE DE DECISIÓN». **Sobre P-03:** es la propuesta «servicios técnicos… habitabilidad previa» del Documento Maestro v1.0.30 (§6, Fase 3). El catálogo de 98 IDs no tiene un ID propio de normativa, así que se propone anclar ahí las comprobaciones y los perfiles. Si el propietario prefiere un ID nuevo, se da de alta primero en el catálogo. Cada corte sigue los gates del §6 de la cartera (SOURCE → ISOLATE → CLASSIFY/SCULPT → NORMALIZE → TEST → PREVIEW → HUMAN REVIEW → MERGE/PRODUCTION) y publica rama, SHA, árbol, pruebas, Preview y límites. Estado inicial de todos: **identificada**.

| Orden | Corte | Contenido | ID maestro | Pruebas mínimas | Depende de |
|---|---|---|---|---|---|
| 1 | **AL-00** Fuente y baseline | Copia fiel en `labs/sculpt/archlang-9cf98d7/` con manifiesto y procedencia; ejecución de `vitest` del donante; licencia ya en `docs/licenses/` | Transversal (F13) | Resultado del baseline por suite | — |
| 2 | **AL-01** Contrato común | Forma única de hallazgo (código RUBIK, `origin`, perfil, umbral, fuente, grado, estado); módulo de datos de perfiles; umbrales actuales como perfil por defecto «sin fuente verificada»; textos ES/EN/ZH, sin chino visible en ES/EN | P-03 | Unitarias del contrato; regresión de `layout-review` y `plan-validation`; guarda de idioma | AL-00 |
| 3 | **AL-02** Puertas y huecos | 14 reglas | P-03 | Un caso que salta y otro que no por regla; navegador con la vivienda de ejemplo | AL-01 |
| 4 | **AL-03** Mobiliario y holguras | 22 reglas sobre `layout-review.js` | P-03 | Ídem; regresión de amueblado inteligente y R03 | AL-01 |
| 5 | **AL-04** Estancias y cerramiento | 20 reglas | P-03 | Ídem; importaciones PDF/DXF | AL-01 |
| 6 | **AL-05** Circulación, accesos y privacidad | 11 reglas, reutilizando la ruta de `check_route_2d` y NAV-3D | P-03 | Ídem; multiplanta | AL-01 |
| 7 | **AL-09** Perfiles de ArchLang | Accesibilidad, China, Reino Unido y EE. UU. con sus fuentes y grados (§5) | P-03 | Tabla de valores límite por perfil | AL-02 a AL-05 |
| 8 | **AL-10** Perfil España estatal | CTE y normas del §6.2, verificadas | P-03 | Cada umbral con cita [V]; valores límite | AL-09 |
| 9 | **AL-06** Escaleras | 9 reglas sobre las escaleras del edificio | P-03 | Edificio de dos plantas | AL-01 |
| 10 | **AL-07** Rótulos, cotas y láminas | 9 reglas sobre láminas y cotas | PENDIENTE DE DECISIÓN | Láminas de Blueprint y Entregar | AL-01 |
| 11 | **AL-08** Orientación | 1 regla, con `solar-core` | P-03 | Norte girado | AL-01 |
| 12 | **AL-11** Comunidades autónomas | Un subcorte por comunidad (AL-11.CT, AL-11.PV, AL-11.GA…), empezando por las de decreto identificado | P-03 | Ídem AL-10 | AL-10 |
| 13 | **AL-14** Hechos del plano | Adyacencias, superficies, circulación | AG-1 | Unitarias; Asistente | AL-01 |
| 14 | **AL-12** Encargo | `RubikEncargoV1`, puerta y medidor | GEN-01 / AG-1 (PENDIENTE) | Casos de encargo; persistencia F0 | AL-14 |
| 15 | **AL-13** Edición bloqueada | Informe de impacto y bloqueo sobre ProposalV1 | PRE-01 / AG-3 (PENDIENTE) | Bloqueo que falla y que pasa; deshacer intacto | PRE-01 |
| 16 | **AL-15** MCP | Etapas 15.0 a 15.5 del §9 | OP-12 / AG-1 (remoto PENDIENTE) | Pruebas del MCP local; seguridad y límites del remoto | AL-01, AL-12, AL-13 |
| 17 | **AL-16** Evaluación | Arnés de reglas y perfiles | Transversal | Corre en CI | Paralelo desde AL-02 |

**Primer corte propuesto.** AL-00 + AL-01 + AL-02 en una sola rama de laboratorio, porque puertas y huecos son lo más cercano a lo que ya existe y prueban el contrato completo. Cada regla nueva entra en una partición bloqueante de `tests/regression-partitions.json`.

## 12. Decisiones del propietario

1. Confirmar los IDs propuestos (P-03 del Documento Maestro para las comprobaciones y perfiles, o un ID nuevo en el catálogo; GEN-01/AG-1 para el encargo; PRE-01/AG-3 para la edición bloqueada; OP-12 para el MCP) o asignar otros.
2. Autorizar el primer corte (AL-00 + AL-01 + AL-02) como laboratorio con PR en borrador.
3. Orden de las comunidades autónomas en AL-11 (propuesta: Cataluña, País Vasco, Galicia, Comunitat Valenciana, Canarias, Illes Balears, Navarra; después Madrid y Andalucía con su capa municipal).
4. MCP remoto: alojamiento, gasto, autenticación y política de datos (15.2), y por separado la publicación del conector y de la app (15.3 y 15.4).
5. Si los umbrales actuales sin fuente de `plan-validation-core.js` se sustituyen por los del perfil España cuando estén verificados.

## 13. Registro de piedras (campos del §7 de la cartera)

| Alias | ID maestro | Fuente | Licencia | Estado | Autoridad del dato | Riesgos |
|---|---|---|---|---|---|---|
| AL-00 | Transversal | `9cf98d7a9e67`: 56 archivos de AL-02 (16), AL-03 (17), AL-04 (16) y AL-05 (7) en `labs/sculpt/archlang-9cf98d7/donor/` con `MANIFEST.sha256` | MIT | **aislada** (15/12/2026; línea base en `PROCEDENCIA.md`) | — | Copia parcial: cada corte añade sus archivos |
| AL-01 | P-03 | `src/lint/ruleset.ts`, `src/error-catalog*` | MIT | **adaptada y probada** (`js/plan-rules-core.js`) | `FloorPlanProjectV1` | Ningún consumidor roto (regresiones en `docs/integration/AL-00-02-ARCHLANG-CLAUDE.md`) |
| AL-02 | P-03 | `src/lint/rules/{doors,doorway,openings,privacy}.ts`, `in-line-run.ts`, `corner-nib.ts` | MIT | **adaptada y probada** (`js/plan-rules-openings.js`; laboratorio, PR #380 en borrador) | `FloorPlanProjectV1` | `W_POCKET_RUN` inactiva hasta que el contrato declare el tipo de corredera; ventanas de esquina sin dato |
| AL-03 | P-03 | `src/lint/rules/{furniture,footprint,clearances,furniture-relations,room-contents}.ts`, `fixtures-catalog.ts`, `fixture-orientation.ts`, `clearance-measure.ts`, `hob-landing.ts` | MIT | **adaptada y probada** (`js/plan-rules-furniture.js`; laboratorio, PR #380 en borrador) | `FloorPlanProjectV1` | De las 22: 15 se miden; 4 ya las hace RUBIK (`W_FURNITURE_OVERLAP`, `W_FURNITURE_WALL_COLLISION`, `W_FURNITURE_ON_STAIR` y `W_FURNITURE_ON_VOID`, porque el contrato solo tiene huecos de escalera); 3 sin datos (`W_FURN_CLEAR_FRONT` y `W_FURN_CLEAR_SIDES`: el contrato no declara la zona libre de cada pieza; `W_SEAT_DRAWN_TWICE`: ningún símbolo de RUBIK dibuja sillas). Informe: `docs/integration/AL-03-ARCHLANG-CLAUDE.md` |
| AL-04 | P-03 | `src/lint/rules/{per-room,enclosure,outdoor,room-contents,alias-match}.ts`, `src/ir/checks.ts`, `src/lint/defining.ts`, `src/furnish-table.ts`, `src/analyze/unassigned-pieces.ts` | MIT | **adaptada y probada** (`js/plan-rules-rooms.js`; laboratorio, PR #380 en borrador) | `FloorPlanProjectV1` y edificio (escaleras) | De las 20: 18 se miden (`W_ROOM_TOO_NARROW` no avisa con el perfil predeterminado: su tabla está vacía, como en ArchLang); `W_ALIAS_MATCH` la cubre RUBIK (sugerencia de uso #280); `W_GARAGE_OPENING_UNDERSIZED` sin datos (el contrato no distingue la puerta de vehículos), y por lo mismo `W_GARAGE_TOO_NARROW` mide el ancho pero no el fondo. El suelo cerrado se calcula en rejilla de 25 mm. Informe: `docs/integration/AL-04-ARCHLANG-CLAUDE.md` |
| AL-05 | P-03 | `src/lint/rules/{entrance,reachability,circulation-facts,circulation,privacy,per-room}.ts`, `src/analyze/{entrance,nav-grid,occupancy}.ts` | MIT | **adaptada y probada** (`js/plan-rules-circulation.js`; laboratorio, PR #380 en borrador) | `FloorPlanProjectV1` y edificio (escaleras) | Se miden las 11. Rejilla propia de 50 mm (no la ruta de NAV-3D, de 200 mm), que cuenta también los muros; plantas de más de 400 000 celdas o con muro curvo omiten las tres reglas de rejilla. `W_ROOM_VIA_PRIVATE` y `W_PATH_TOO_NARROW` se agrupan por dormitorio y por lo que estrecha el paso. Corrige el fallo previo de «Comprobar el plano» con un edificio abierto. Informe: `docs/integration/AL-05-ARCHLANG-CLAUDE.md` |
| AL-06 a AL-08 | P-03 (AL-07 pendiente) | `src/lint/rules/*.ts` | MIT | identificada | `FloorPlanProjectV1` y edificio | Falsos positivos con escala estimada; textos sin chino visible |
| AL-09 | P-03 | `docs/analysis.md`, `ruleset.ts` | MIT (normas citadas: texto de cada emisor) | identificada | Perfil | Umbrales [S] |
| AL-10, AL-11 | P-03 | BOE y boletines autonómicos | Normas públicas | identificada | Perfil | Vigencia y ámbito; nunca «cumple» |
| AL-12 | PENDIENTE | `src/intent.ts` | MIT | identificada | Propuesta F0 | Segundo contrato si no se ancla a ProposalV1 |
| AL-13 | PENDIENTE | `src/impact.ts`, `src/lock.ts` | MIT | identificada | ProposalV1 | Deshacer y concurrencia |
| AL-14 | AG-1 | `src/describe/*`, `src/analyze/*` | MIT | identificada | `FloorPlanProjectV1` | Duplicar `Surface.home` |
| AL-15 | OP-12 (remoto PENDIENTE) | `packages/mcp`, `packages/mcp-worker`, `plugins/archlang` | MIT | identificada | Solo lectura | Privacidad, gasto, publicación externa |
| AL-16 | Transversal | `eval/` | MIT | identificada | — | — |

## 14. Bloque para el Documento Maestro

El Documento Maestro vigente (v1.0.30) vive en la PR de Codex #339. Este bloque está preparado para incorporarse tal cual en su próxima versión, como nueva cola en el §5 y una línea en el historial:

> **Cola SCULPT ArchLang (15/12/2026).** Orden del propietario: documentar primero y ejecutar después con SCULPT. Donante ArchLang, de Chan Meng (MIT), `9cf98d7a9e67`. Anexo: `docs/product/sculpt-archlang-2026-12-15.md` (fila F13 del catálogo). Comprende las 86 comprobaciones con autoría citada (RUBIK cubre hoy 4, 20 en parte y le faltan 62), los perfiles por país con umbral, fuente y grado [V]/[S], el **perfil España** (CTE y decretos autonómicos de habitabilidad, verificados en BOE y boletines), el contrato de encargo, la edición de una estancia con las demás bloqueadas y el MCP con conector de Claude y app de ChatGPT. Cortes AL-00 a AL-16. A 16/12/2026 están hechos AL-00 a AL-05 en la PR #380 en borrador (67 de las 86 comprobaciones tratadas: 57 se miden, 5 ya las hacía RUBIK y 5 sin datos o inactivas); el siguiente es AL-09. Sin segundo motor: las reglas entran en `layout-review.js`, `plan-validation-core.js` y el MCP local. IDs propuestos: P-03, GEN-01/AG-1, PRE-01/AG-3 y OP-12, pendientes de confirmar. Todo es orientativo, nunca de cumplimiento. El MCP remoto y su publicación requieren autorización de gasto y de publicación.
