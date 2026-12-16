# SCULPT ArchLang · corte AL-03, mobiliario y holguras (15/12/2026)

Autorización del propietario: «AUTORIZO EL CORTE AL-03 como laboratorio en este mismo PR en borrador» (#380). Anexo de referencia: `docs/product/sculpt-archlang-2026-12-15.md` (P-03). Corte anterior: `docs/integration/AL-00-02-ARCHLANG-CLAUDE.md`. No hay fusión, activación, despliegue ni gasto.

**Donante.** ArchLang 1.74.1, de Chan Meng, licencia MIT (`ChanMeng666/archlang` @ `9cf98d7a9e67a88f0b4782599f721c44981533e3`). Cada hallazgo lleva `origin` con donante, autor, licencia, commit, código y archivo de origen.

## Fuente fiel (AL-00, ampliada)

Se añaden 17 archivos del donante a `labs/sculpt/archlang-9cf98d7/donor/`. La copia pasa de 16 a 33 archivos.

- **Reglas:** `src/lint/rules/{furniture,footprint,clearances,furniture-relations,room-contents}.ts`.
- **Catálogo y orientación:** `src/fixtures-catalog.ts`, `src/fixture-orientation.ts`.
- **Medidas:** `src/lint/clearance-measure.ts`, `src/lint/hob-landing.ts`, `src/analyze/rooms.ts`.
- **Textos de los códigos:** `src/error-catalog/{furniture-checks,rooms}.ts`.
- **Pruebas del donante:** cinco archivos de `test/`.

`MANIFEST.sha256` se ha regenerado y `sha256sum -c` da todo correcto. Cada archivo coincide byte a byte con el commit. Ninguno de los 17 contiene chino.

## Contrato (AL-01, ampliado; `js/plan-rules-core.js`)

- **15 códigos nuevos** en el catálogo, familia `furniture`, con título, causa y corrección en ES/EN/ZH. El catálogo pasa a 29 códigos.
- **Umbrales nuevos** en `rubik-predeterminado`, cada uno con su fuente:

  | Clave | Valor | Grado | Fuente |
  |---|---|---|---|
  | `wcSideClearanceMm` | 400 mm | V | Approved Document M, citado por ArchLang |
  | `wcAccessibleSideWallMaxMm` | 500 mm | V | Approved Document M |
  | `hobLandingMm` / `hobLandingLongMm` | 305 / 381 mm | V | NKBA, pauta 17 |
  | `bedMinLengthMm` / `bedMinWidthMm` | 1900 / 750 mm | **M** | Fuente divulgativa (Which?), no es norma |
  | `seatTableReachMm` | 600 mm | — | Convención de ArchLang |
  | `fixtureWallTolMm` / `roomContainmentSlackMm` | 300 / 100 mm | — | Tolerancias de ArchLang |

  El grado **M** es nuevo. Marca una fuente divulgativa, que no es una norma. Ninguno de estos umbrales es normativa española: eso corresponde a AL-10 y AL-11.
- El fondo libre de cada pieza (450, 550, 600 o 900 mm) se cita como «Fondo libre que el catálogo de ArchLang da a cada tipo de pieza; sin norma citada».

## AL-03 · Mobiliario y holguras (`js/plan-rules-furniture.js`)

El módulo no tiene motor propio. Reutiliza:

- la geometría de `project-core` (muros, huecos y barridos de puertas);
- las huellas de `tracing-core`;
- los polígonos de `layout-review`;
- el recorte de segmentos de `plan-rules-openings`.

No escribe en el proyecto. Una tabla `SPEC` relaciona cada tipo de RUBIK con su familia en ArchLang: si va contra muro, si su proporción es fija, el fondo libre, si es alto y su huella típica.

**Orientación en RUBIK.** El fondo de una pieza es su eje local −y y el frente es +y. Se ha comprobado en el símbolo SVG: el inodoro dibuja la cisterna en y = −fondo/2. Como RUBIK guarda el tamaño en ejes locales, la corrección propuesta para una pieza de lado es girar ±90° **e** intercambiar ancho y fondo. El mensaje lo dice con el giro exacto.

### Cobertura de los 22 códigos del grupo

| Estado | Códigos |
|---|---|
| **Se mide (15)** | `W_FIXTURE_FLOATING`, `W_FIXTURE_BACK_TO_ROOM`, `W_FIXTURE_WRONG_ROOM`, `W_FOOTPRINT_TRANSPOSED`, `W_BED_UNDERSIZED`, `W_FURN_CLEARANCE`, `W_WC_SIDE_CLEARANCE`, `W_ACCESSIBLE_WC_SIDE_WALL`, `W_HOB_UNDER_WINDOW`, `W_FURNITURE_OVER_WINDOW`, `W_HOB_FRIDGE_GAP`, `W_HOB_NO_LANDING`, `W_SEAT_FACING_AWAY`, `W_SEAT_FACING_WALL`, `W_TABLE_NO_SEAT` |
| **Ya lo hace RUBIK (4)** | `W_FURNITURE_OVERLAP` (layout-review, solape), `W_FURNITURE_WALL_COLLISION` (trazado), `W_FURNITURE_ON_STAIR` y `W_FURNITURE_ON_VOID` (revisión de edificio BW5; el contrato solo tiene huecos de escalera) |
| **Sin datos (3)** | `W_FURN_CLEAR_FRONT` y `W_FURN_CLEAR_SIDES`: el contrato no declara la zona libre de cada pieza y no admite campos nuevos. `W_SEAT_DRAWN_TWICE`: ningún símbolo de RUBIK dibuja sus propias sillas |

La cobertura se publica en `COVERAGE` (ES/EN/ZH), así que ningún código queda sin explicar.

### Qué avisa cada regla medida

| Código | Qué avisa en RUBIK |
|---|---|
| `W_FIXTURE_FLOATING` | Pieza de muro (inodoro, lavabo, bañera, fregadero, frigorífico, armario, aire acondicionado…) a más de 300 mm de cualquier muro |
| `W_FIXTURE_BACK_TO_ROOM` | Pieza de muro que toca el muro con el costado o el frente; propone el giro y, si hace falta, el cambio de ancho por fondo |
| `W_FIXTURE_WRONG_ROOM` | Pieza que se sale de la estancia a la que pertenece (holgura de 100 mm) |
| `W_FOOTPRINT_TRANSPOSED` | Pieza de proporción fija con ancho y fondo cambiados |
| `W_BED_UNDERSIZED` | Cama de menos de 1900 × 750 mm [M] |
| `W_FURN_CLEARANCE` | Otro mueble dentro del fondo libre ante el frente de la pieza |
| `W_WC_SIDE_CLEARANCE` | Menos de 400 mm desde el eje del inodoro hasta un muro, un mueble o el barrido de una puerta |
| `W_ACCESSIBLE_WC_SIDE_WALL` | Aseo accesible sin muro lateral a menos de 500 mm del eje del inodoro |
| `W_HOB_UNDER_WINDOW` | Placa bajo una ventana, con la encimera contra ese muro |
| `W_FURNITURE_OVER_WINDOW` | Mueble alto ante una ventana, o pieza baja ante una ventana que llega al suelo |
| `W_HOB_FRIDGE_GAP` | Frigorífico u otra pieza alta a menos de 305 mm de la placa |
| `W_HOB_NO_LANDING` | Placa sin 305 mm de encimera a un lado y 381 mm al otro |
| `W_SEAT_FACING_AWAY` | Silla junto a una mesa (600 mm o menos) cuyo frente no llega a la mesa |
| `W_SEAT_FACING_WALL` | Sofá o sillón con el frente contra un muro; en el sofá rinconero cuentan los dos frentes interiores |
| `W_TABLE_NO_SEAT` | Mesa de comedor sin silla, taburete ni banco cerca, en estancia de día |

### Integración

- **`inspectPlan`** (`js/plan-validation-core.js`) añade, por planta, los hallazgos de mobiliario a `rules` y las omisiones a `rulesSkipped`. Cada omisión lleva ahora su familia (`openings` o `furniture`). `findings` no cambia.
- **Interfaz** («Comprobar el plano»):
  - Hay una sección nueva, «Muebles y holguras en el plano», después de «Puertas y huecos en el plano».
  - El código de la sección de huecos se ha generalizado (`ruleSection`) y sirve a las dos.
  - Cada aviso muestra el nombre reconocible del mueble (`FloorPlanDisplayName`; nunca el id ni chino), el mensaje con medidas, la referencia con su fuente y «Ver en el plano», que selecciona el mueble.
  - Al pie aparece cuántos muebles no se revisan por datos incompletos.
- `index.html` y `labs/plan-lab.html` cargan el módulo tras `plan-rules-openings.js`.

## Vivienda de ejemplo (la que abre RUBIK)

Da **2 avisos de mobiliario**, los dos reales y por exceso de muebles:

- **`W_FURN_CLEARANCE`:** una silla a 205 mm del frente del frigorífico; el frigorífico necesita 550 mm.
- **`W_WC_SIDE_CLEARANCE`:** la ducha a 240 mm del eje del inodoro; hacen falta 400 mm.

Ningún falso positivo.

**Proyecto de ejemplo del contrato** (`floorplan-project-v1.example.json` y su variante `.surfaces`): **1 aviso** real, `W_FIXTURE_BACK_TO_ROOM` en el inodoro. Está girado 270°, así que su frente da al muro este. La corrección propuesta es girarlo a 90°. No se ha cambiado el ejemplo: es un dato del contrato y la decisión corresponde al propietario. Los ejemplos f1b y f3 dan 0.

## Pruebas

| Prueba | Resultado |
|---|---|
| `tests/al03-plan-rules-furniture.test.cjs` (nueva). Se ejecuta en CI desde el final de `tests/al02-plan-rules-openings.test.cjs`, porque la guarda `prove-workflows.py` solo admite un archivo nuevo por PR en la línea de unitarias y AL-02 ya lo usó. El flujo de CI no cambia. | 17/17 (dentro de al02: 39/39) |
| `tests/al03-plan-rules-furniture.browser.test.cjs` (nueva; partición **bloqueante**), 1440×900 y 390×844 | 2/2 |
| `tests/al02-plan-rules-openings.test.cjs` · `.browser` (expectativas ajustadas a propósito: orden de secciones, familia, grado M solo en las claves de cama) | 39/39 · 2/2 |
| `labs/plan-validator-poc.test.cjs` | 7/7 |
| Amueblado inteligente: `tests/smart-furnishing.test.cjs` · `.browser` | 18/18 · 4/4 |
| Revisión de distribución: `tests/layout-review.test.cjs` · `.browser` | 16/16 · 2/2 |
| R03: `r03-cabinet-{audit,bridge,clearance,contract,editor}` | 6 · 8 · 13 · 15 · 13, todas correctas |
| R03: `r03-integration-core` · `r03-editor.browser` · `r03-clearance-in-rubik.browser` · `r03-editor-in-rubik.browser` | 8/8 · 16/16 · 2/2 · 8/8 |
| `r02a-r03-coexistence.browser` · `presupuestar-analizar-corte2.browser` · `no-chinese-display.browser` | 1/1 · 2/2 · 7/7 |
| `scripts/qa/check-browser-test-coverage.cjs` | 0 sin cubrir |

La prueba unitaria tiene, por regla, un caso que dispara y otro que no. Además comprueba:

- el catálogo y la cobertura de los 22 códigos;
- los grados de los umbrales;
- mensajes sin id ni chino;
- que el proyecto no se modifica;
- la omisión de datos incompletos;
- la integración con `inspectPlan`, también en edificios de varias plantas;
- los ejemplos del contrato.

## Límites

1. **Fuentes en español.** Las cadenas `source` de umbrales y referencias solo están en español y se ven así en la interfaz inglesa. Viene de AL-02 y no hay chino. Propuesta: fuentes en tres idiomas en un corte posterior.
2. **Muros curvos.** No se miden.
3. **Estancias poligonales.** ArchLang omite algunas comprobaciones en estancias no rectangulares; RUBIK trabaja con aristas en coordenadas de mundo y las aplica igual.
4. **Silla de espaldas.** `W_SEAT_FACING_AWAY` mide la separación exacta entre polígonos, no «600 mm en los dos ejes» como el donante.
5. **Encimera de la placa.** `W_HOB_NO_LANDING` corta la encimera en fregaderos, placas y piezas altas.
6. **Tres códigos sin datos** (arriba). Activarlos exige ampliar el contrato, y eso es una decisión.
7. **Umbrales.** Son de ArchLang (V, M o sin norma). Los sustituirán el perfil España (AL-10) y los decretos autonómicos (AL-11).

**Siguiente corte propuesto:** AL-04, cuando el propietario lo autorice.
