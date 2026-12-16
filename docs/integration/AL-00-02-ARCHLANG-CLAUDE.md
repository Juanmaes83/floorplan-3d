# SCULPT ArchLang · primer corte AL-00 + AL-01 + AL-02 (15/12/2026)

Autorización del propietario: «AUTORIZO» al primer corte (AL-00, AL-01 y AL-02) como laboratorio con PR en borrador (#380). Anexo de referencia: `docs/product/sculpt-archlang-2026-12-15.md`. No hay fusión, activación, despliegue ni gasto.

**Donante.** ArchLang 1.74.1, de Chan Meng, licencia MIT (`ChanMeng666/archlang` @ `9cf98d7a9e67a88f0b4782599f721c44981533e3`). La licencia está en `docs/licenses/archlang-MIT.txt`. Cada archivo de RUBIK que adapta un criterio lo cita en su cabecera. Cada hallazgo lleva `origin` con donante, autor, licencia, commit, código y archivo de origen, y la interfaz muestra «Criterio adaptado de ArchLang (MIT, Chan Meng)».

## AL-00 · Fuente fiel y línea base

- **Copia fiel** en `labs/sculpt/archlang-9cf98d7/donor/`. Son los 16 archivos que sostienen las 14 reglas de este corte: reglas, perfil, tramo recto, esquina, catálogo, documentación de códigos y dos pruebas del donante. `MANIFEST.sha256` permite comprobar que son idénticos al commit. La copia del donante completo (más de 100 MB con dependencias) no se incorpora; cada corte AL-0x añadirá sus archivos.
- **Línea base** del donante, sobre una copia aislada en el directorio temporal de la sesión y sin coste. Detalle en `labs/sculpt/archlang-9cf98d7/PROCEDENCIA.md`.
  - **Suite dirigida** (79 archivos que citan los 14 códigos): 77 correctos y 2 con fallo de entorno; 5505 pruebas correctas, 1 fallida (de entorno) y 1 omitida.
  - **Suite completa** (691 archivos): se cortó a los 25 minutos, con 489 archivos correctos y 49 con fallo. Todos los fallos son de entorno: paquetes del workspace sin instalar y pruebas que leen git.

## AL-01 · Contrato común de hallazgos y perfiles (`js/plan-rules-core.js`)

- **Forma única de hallazgo:** `code`, `family`, `ids`, `levelId`, `status`, `profile`, `measured`, `reference {key, value, unit, source, grade}`, `params`, `message {es, en, zh}`, `evidence` y `origin`.
  - `finding()` rechaza un código desconocido y un mensaje al que le falte un idioma.
- **Perfil `rubik-predeterminado`:**
  - Los umbrales que RUBIK ya tenía no cambian (700 / 900 mm de anchura de puerta).
  - Los nuevos son los valores por defecto de ArchLang, cada uno con su fuente.
  - Dos llevan grado **[S]** (fuente secundaria citada por ArchLang): hoja batiente máxima de 1219 mm (IBC 2018 1010.1.1) y 914 mm libres tras la entrada (IRC R311.3).
  - El resto dice «Valor por defecto de ArchLang; sin norma citada». Ninguno es un umbral normativo español: eso corresponde a AL-10.
- **Catálogo** de los 14 códigos: título, causa y corrección en ES/EN/ZH, traducidos de `docs/error-codes.md` del donante.
- **`inspectPlan`** (`js/plan-validation-core.js`) añade `rules`, `rulesSkipped` y `profile` sin tocar `findings`. El hallazgo `door-opening-width`, que ya existía, se atribuye como `W_DOOR_CLEARANCE` (campo `origin`).

## AL-02 · Puertas y huecos (`js/plan-rules-openings.js`)

Las 13 reglas nuevas se suman a la de anchura de puerta. Sin segundo motor: reutilizan la geometría de `project-core` (rectángulo de muro, barridos de puertas), las huellas de `tracing-core` y la intersección de polígonos de `layout-review`. No escriben en el proyecto.

| Código | Qué avisa en RUBIK |
|---|---|
| `W_OPENING_LONGER_THAN_WALL` | Hueco más ancho que su tramo de muro |
| `W_OPENING_PAST_WALL_END` | Hueco que sobresale de un extremo libre |
| `W_DOOR_NEAR_CORNER` | Puerta con menos machón que el espesor del muro hasta el punto de esquina |
| `W_OPENING_AT_JUNCTION` | Muro dentro del hueco, o machón hasta la cara de un muro que acomete menor que máx(100 mm, ½ espesor) |
| `W_LEAF_TOO_WIDE` | Hoja batiente de más de 1219 mm [S] |
| `W_POCKET_RUN` | Corredera de bolsillo sin muro libre donde esconderse (**inactiva**: ver límites) |
| `W_OPENING_OVERLAP` | Huecos del mismo tramo solapados o con un machón menor que un parteluz (100 mm); la puerta doble queda exenta |
| `W_SWING_OBSTRUCTED` | Barridos de dos hojas que se cruzan (m²) |
| `W_LEAF_ACROSS_DOORWAY` | Hoja abierta atravesada en el rellano (300 mm) de otro paso |
| `W_DOORWAY_BLOCKED` | Mueble en el rellano; en un paso de más de 1200 mm basta un tramo libre de 1200 mm; alfombras y equipos colgados no cuentan, y una encimera ante un paso abierto tampoco |
| `W_CONNECTOR_AMBIGUOUS` | Paso que da a la misma estancia por los dos lados, o con un lado en varias estancias |
| `W_EXIT_APPROACH_BLOCKED` | Muebles en los 914 mm libres tras la entrada [S], sin contar los que ya avisa el rellano |
| `W_WET_ROOM_DOOR` | Baño o aseo abierto a cocina o comedor, sin hoja hacia una estancia habitable, o usado como paso entre dos estancias no privadas |

**Fidelidad al donante.** Cada hueco se mide contra su **tramo recto** completo (ArchLang `in-line-run.ts`): tramos colineales del mismo grosor, unidos extremo con extremo a menos de 1 mm y con menos de 5° de giro. Así se leen bien los planos calcados de RUBIK, donde cada hueco es un tramo de muro propio. Una **esquina** es un extremo del que sale otro muro sin que ninguno siga recto (`corner-nib.ts`). La huella de un muro que acomete se mide en las caras del anfitrión, no solo en su eje. Un paso sin hoja enrasado con la cara de un muro usa esa cara de jamba.

**Interfaz.** En «Comprobar el plano» hay una sección nueva, «Puertas y huecos en el plano», justo después de «Puertas», que conserva su orden y su primer «Ver en el plano». Tiene un grupo plegable por tipo de aviso, con título y número. Dentro van la causa, la corrección y la referencia con su fuente, y cada caso con su nombre reconocible (tipo y estancias a ambos lados; nunca el id), el mensaje con medidas y «Ver en el plano». Al pie: «Comprobaciones orientativas de geometría, no de cumplimiento normativo. Criterio adaptado de ArchLang (MIT, Chan Meng)». Sin chino visible en ES ni EN.

**Lo que no se mide se declara.** Muros curvos (`curved-wall`), datos incompletos (`incomplete`), puertas sin sentido de giro (`no-swing`), pasos sin estancias a ningún lado (`no-rooms`) y entradas con estancias a ambos lados (`exterior-side-unknown`) van a `rulesSkipped`. La interfaz dice cuántos elementos no se revisan por muro curvo o dato incompleto.

## Vivienda de ejemplo (la que abre RUBIK)

Da 24 avisos: 20 `W_OPENING_AT_JUNCTION` y 4 `W_DOORWAY_BLOCKED`.

- **Encuentros.** Son, sobre todo, ventanas de mirador y fachada calcadas de muro a muro, enrasadas con la cara del muro perpendicular, sin machón. ArchLang las avisa igual, salvo que el autor las declare ventanas de esquina, y FloorPlanProjectV1 no tiene ese dato.
- **Pasos ocupados:** un mueble de lavabo en el rellano de la puerta del baño, dos butacas ante la corredera del balcón y los cojines de asiento de los miradores.

Los dos proyectos de ejemplo del contrato dan 0 avisos.

## Pruebas

| Prueba | Resultado |
|---|---|
| `tests/al02-plan-rules-openings.test.cjs` (nueva; en CI: «Multiformat guided import», paso de unitarias) | 22/22 |
| `tests/al02-plan-rules-openings.browser.test.cjs` (nueva; partición **bloqueante**), 1440×900 y 390×844 | 2/2 |
| `labs/plan-validator-poc.test.cjs` (local; fuera de CI: la guarda `prove-workflows.py` solo certifica añadir **un** fichero `tests/*.test.cjs` por corte) | 7/7 |
| `tests/layout-review.test.cjs` · `layout-review.browser` | 16/16 · 2/2 |
| `presupuestar-analizar-corte2` · `-estados` · `-estandar` (navegador) | 2/2 · 2/2 · 3/3 |
| `tests/no-chinese-display.browser.test.cjs` | 7/7 |
| `tests/tour-video.browser.test.cjs` | No usa la validación del plano; la ejecuta CI (`project-first`) |
| `scripts/qa/check-browser-test-coverage.cjs` | 0 sin cubrir |

La prueba unitaria tiene, por regla, un caso que dispara y otro que no. Además cubre: el tramo recto (hueco como tramo propio, tramo inverso, otro grosor), la esquina frente a la T, el paso sin hoja enrasado, la puerta doble, los datos incompletos y los muros curvos. También comprueba el contrato del hallazgo, el catálogo en tres idiomas, el perfil y sus grados, la licencia y la compatibilidad de `inspectPlan`.

## Límites y decisiones pendientes del propietario

1. **Corredera de bolsillo.** `W_POCKET_RUN` solo tiene sentido en puertas de bolsillo. El contrato FloorPlanProjectV1 no permite declarar el tipo de corredera (bolsillo, de superficie o de dos hojas), porque `additionalProperties` es `false`. La regla queda preparada e inactiva. Activarla exige ampliar el contrato: es una decisión.
2. **Ventana de esquina.** ArchLang excusa una ventana declarada de esquina. RUBIK no tiene ese dato, así que las ventanas calcadas de muro a muro se avisan como encuentro. Si se quiere, puede añadirse el dato al contrato.
3. **Umbrales.** Son los valores por defecto de ArchLang ([S] o sin norma). El perfil España (AL-10) y los decretos autonómicos (AL-11) sustituirán los que tengan cita oficial verificada.
4. **Multiplanta.** Cada planta se revisa por separado; las escaleras quedan para AL-06.
5. **Muros curvos.** No se miden; se declaran omitidos.

**Siguiente corte propuesto:** AL-03 (mobiliario y holguras, 22 reglas sobre `layout-review.js`), cuando el propietario lo autorice.
