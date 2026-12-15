# Procedencia · ArchLang @ 9cf98d7a (SCULPT AL-00, ampliada en AL-03)

- **Donante:** ArchLang 1.74.1, de **Chan Meng**.
- **Licencia:** MIT. La copia íntegra está en `donor/LICENSE` y en `docs/licenses/archlang-MIT.txt`, con el mismo sha256 `92feb88c…`.
- **Repositorio:** `ChanMeng666/archlang`.
- **Commit:** `9cf98d7a9e67a88f0b4782599f721c44981533e3`.
- **Extracción:** 15/12/2026, con `git show <commit>:<ruta>`, sin modificar ningún byte. AL-00 copió 16 archivos y AL-03 añadió 17.
- **Comprobación:** `cd donor && sha256sum -c ../MANIFEST.sha256`. Se verificaron los 33 archivos contra el commit: 33 idénticos, 0 distintos.

## Qué se ha copiado y por qué

Solo las familias funcionales de los cortes ya hechos: AL-02 (puertas y huecos) y AL-03 (mobiliario y holguras). Cada corte posterior añadirá la suya. El donante completo, con más de 100 MB entre dependencias y ejemplos, no se incorpora al repositorio.

| Archivo | Para qué sirve en RUBIK |
|---|---|
| `src/lint/rules/doors.ts` | `W_DOOR_CLEARANCE`, `W_SWING_OBSTRUCTED`, `W_DOOR_NEAR_CORNER`, `W_LEAF_ACROSS_DOORWAY`, `W_LEAF_TOO_WIDE`, `W_POCKET_RUN`, `W_EXIT_APPROACH_BLOCKED` |
| `src/lint/rules/doorway.ts` | `W_DOORWAY_BLOCKED` (rellano y paso ancho de 1200 mm) |
| `src/lint/rules/openings.ts` | `W_OPENING_AT_JUNCTION`, `W_OPENING_OVERLAP`, `W_CONNECTOR_AMBIGUOUS`, `W_OPENING_LONGER_THAN_WALL`, `W_OPENING_PAST_WALL_END` |
| `src/lint/rules/privacy.ts` | `W_WET_ROOM_DOOR` |
| `src/lint/in-line-run.ts`, `src/opening-junctions.ts` | Tramo recto y huella de un muro que acomete |
| `src/lint/corner-nib.ts` | Qué es una esquina y el machón hasta ella |
| `src/lint/doorway-move.ts` | Movimientos que propone el donante (referencia para futuras correcciones) |
| `src/lint/ruleset.ts` | Perfil y umbrales por defecto, con sus fuentes |
| `src/error-catalog.ts`, `src/error-catalog/{openings,circulation}.ts`, `docs/error-codes.md` | Causa y corrección de cada código |
| `test/doors.test.ts`, `test/door-corner.test.ts` | Casos del donante usados como referencia de comportamiento |

### Añadido en AL-03 (mobiliario y holguras)

| Archivo | Para qué sirve en RUBIK |
|---|---|
| `src/lint/rules/furniture.ts` | `W_FIXTURE_FLOATING`, `W_FIXTURE_BACK_TO_ROOM`, `W_FIXTURE_WRONG_ROOM`, `W_FURN_CLEARANCE` |
| `src/lint/rules/footprint.ts` | `W_FOOTPRINT_TRANSPOSED`, `W_BED_UNDERSIZED` |
| `src/lint/rules/clearances.ts` | `W_WC_SIDE_CLEARANCE`, `W_ACCESSIBLE_WC_SIDE_WALL`, `W_FURNITURE_OVER_WINDOW`, `W_HOB_UNDER_WINDOW`, `W_HOB_FRIDGE_GAP`, `W_HOB_NO_LANDING` |
| `src/lint/rules/furniture-relations.ts` | `W_SEAT_FACING_AWAY`, `W_SEAT_FACING_WALL` |
| `src/lint/rules/room-contents.ts` | `W_TABLE_NO_SEAT` |
| `src/fixtures-catalog.ts` | Banderas de cada pieza (de pared, con dorso, alta, forma fija) y su fondo libre |
| `src/fixture-orientation.ts` | Lado apoyado en un muro y lados que pueden ser el dorso |
| `src/lint/clearance-measure.ts`, `src/lint/hob-landing.ts` | Franjas a los lados del inodoro y de la placa |
| `src/analyze/rooms.ts` | Holgura de la franja del muro al decidir si un mueble está en su estancia |
| `src/error-catalog/furniture-checks.ts`, `src/error-catalog/rooms.ts` | Causa y corrección de cada código de la familia |
| `test/furniture-lint.test.ts`, `test/furniture-relations.test.ts`, `test/lint-accessible-wc-side-wall.test.ts`, `test/lint-clearances-wc-window.test.ts`, `test/lint-clearances-transposed-leaf.test.ts` | Casos del donante usados como referencia de comportamiento |

## Línea base del donante (15/12/2026)

Se ejecutó sobre una copia aislada (`git archive` del commit) en el directorio temporal de la sesión, con Node v22.23.4 y `npm ci --workspaces=false --ignore-scripts` (resultado 0). Sin coste ni red, salvo el registro npm.

1. **Suite completa** (`npx vitest run`, 691 archivos). Se cortó a los 25 minutos (código 124). Hasta ese momento había **489 archivos correctos y 49 con fallo**, con 15 pruebas fallidas. Los fallos dependen del entorno:
   - paquetes del workspace sin instalar (`packages/archlang-3d`, `packages/mcp`, `packages/mcp-worker`, `editors/vscode`, `playground`), que cargan 0 pruebas;
   - pruebas que leen el historial o los archivos de git (`local-gate-hook`, `*-byte-identity`, `mutants-sampler`, `task-skills`, `release-compat`, `gate-select`), cuando la copia no tiene `.git`.

   Ningún fallo corresponde a las reglas de puertas y huecos.
2. **Suite dirigida a AL-02.** Son los 79 archivos de `test/` que citan alguno de los 14 códigos. Resultado: **77 archivos correctos y 2 con fallo; 5505 pruebas correctas, 1 fallida y 1 omitida** (605 s). Los dos fallos son de entorno:
   - `test/task-skills.test.ts` exige archivos `SKILL.md` registrados en git;
   - `packages/mcp/test/fuzz.test.ts` necesita su paquete del workspace.

**Conclusión:** el comportamiento de referencia de las 14 reglas está verde en el donante. La adaptación de RUBIK (`js/plan-rules-openings.js`) se prueba con sus propios casos en `tests/al02-plan-rules-openings.test.cjs`, ya que el lenguaje `.arch` del donante no es el modelo de RUBIK.

## Idioma

La copia es fiel byte a byte y no se traduce. Tres archivos (`src/lint/ruleset.ts`, `src/lint/rules/privacy.ts` y `docs/error-codes.md`) contienen en comentarios y citas los títulos originales de normas del perfil chino del donante. Son código fuente de laboratorio: no se cargan en RUBIK ni se muestran en la interfaz, en evidencias ni en entregables. Los textos visibles de RUBIK están en `js/plan-rules-core.js` (ES/EN/ZH), y en español e inglés no muestran chino.

Los 17 archivos añadidos en AL-03 no contienen chino.
