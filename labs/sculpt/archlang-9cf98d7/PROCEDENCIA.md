# Procedencia · ArchLang @ 9cf98d7a (SCULPT AL-00)

- **Donante:** ArchLang 1.74.1, de **Chan Meng**.
- **Licencia:** MIT. La copia íntegra está en `donor/LICENSE` y en `docs/licenses/archlang-MIT.txt`, con el mismo sha256 `92feb88c…`.
- **Repositorio:** `ChanMeng666/archlang`.
- **Commit:** `9cf98d7a9e67a88f0b4782599f721c44981533e3`.
- **Extracción:** 15/12/2026, con `git show <commit>:<ruta>`, sin modificar ningún byte.
- **Comprobación:** `cd donor && sha256sum -c ../MANIFEST.sha256`. Se verificaron los 16 archivos contra el commit: 16 idénticos, 0 distintos.

## Qué se ha copiado y por qué

Solo la familia funcional que sostiene el corte AL-02 (puertas y huecos). Cada corte posterior añadirá la suya. El donante completo, con más de 100 MB entre dependencias y ejemplos, no se incorpora al repositorio.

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
