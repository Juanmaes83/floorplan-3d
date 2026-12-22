# SCULPT · ISOLATE · Prueba base del donante Pascal en `297a8800`

**Fecha:** 22/12/2026. **Alcance:** ejecutar las pruebas propias del donante sin modificar su código, como exige el gate ISOLATE. **No** se ejecutó ninguna adaptación RUBIK. Estas pruebas no acreditan que nada funcione dentro de RUBIK.

## Entorno

| Elemento | Valor | Desviación frente al CI del donante |
|---|---|---|
| Commit | `297a880032d408fc8ab6d7320fbe873b73a241b9`, en un worktree separado del snapshot de lectura | Ninguna |
| bun | 1.5.0 (`packageManager` del donante), instalado localmente | Ninguna |
| Node | 22.24.0 | El CI fija 22.23.4; ambas cumplen `engines` |
| Dependencias | `bun install`, 1 202 paquetes | **Sí.** Los 9 plugins `github:` de `apps/editor/package.json` dan 403 al descargarse como tarball de la API, porque la red de esta sesión solo deja la API de GitHub para los repositorios de la sesión. Se clonaron con git en sus commits exactos y se instalaron como `file:`. Por eso el lockfile se regeneró y no es `--frozen-lockfile`. |
| Comando | `bunx turbo run test --continue` (el CI ejecuta `bun run test`, que se para en el primer fallo), más `test:i18n-scripts` y las pruebas de `scripts/` de la raíz | `--continue`, para medir todos los paquetes |
| Caché | cli y geometry-script se repitieron con `--force` porque turbo había reutilizado el resultado de un intento previo con bun 1.4.5 | Corregido |

## Resultados

| Paquete | Pruebas | Fallos | Observación |
|---|---:|---:|---|
| `@pascal-app/core` | 11 768 | 0 | |
| `@pascal-app/nodes` | 7 038 | 1 | `repeated wall carries and undo keep previews quiet and every commit fast` (`src/wall/move-tool.test.tsx`) es una prueba de **tiempo**. Falla con la máquina cargada por los paquetes en paralelo; el archivo aislado pasa 22/22. Clasificación: **sensible a carga**, no funcional. |
| `@pascal-app/editor` | 3 070 | 0 | |
| `@pascal-app/viewer` | 2 391 | 0 | |
| `@pascal-app/mcp` | 1 612 | 0 | |
| `@pascal-app/ifc-converter` | 179 | 0 | |
| `@pascal-app/cli` | 258 (2 omitidas) | 0 | Sin caché |
| `@pascal-app/geometry-script` | 70 (2 omitidas) | 0 | Sin caché |
| `editor` (app Next) `lib` | 155 | 1 | `lib/streetscape-lighting.test.tsx`: `Export named 'transformedNormalView' not found in three.tsl.js`. **NO ATRIBUIDO**: puede deberse a instalar los plugins como `file:` (desviación de entorno). No se imputa al donante. |
| `editor` (app Next) `proxy.test.ts` | 14 | 0 | Ejecutado aparte, porque la cadena `&&` del script lo salta tras el fallo anterior |
| `scripts` i18n | 75 | 0 | |
| `scripts` arquitectura y ciclos | 142 | 0 | |
| **Total** | **26 772** | **2** | 0 fallos funcionales atribuidos al donante |

## Qué no se ha ejecutado

- La compilación Next de producción (`build`) ni la ejecución del editor en navegador. No hay Preview del donante.
- Las pruebas propias de los 9 plugins en sus repositorios. Solo se ejercitaron a través de las pruebas de `apps/editor`.
- No se consultó el CI oficial de `pascalorg/editor` para `297a8800`: la API de GitHub de esta sesión no da acceso a ese repositorio.

## Reproducir

```bash
git -C <checkout-pascal> worktree add <dir> 297a880032d408fc8ab6d7320fbe873b73a241b9
# clonar cada plugin de apps/editor/package.json en su commit y sustituir github: por file:
bun install            # bun 1.5.0
bunx turbo run test --continue
```
