# Ferrow en Entregar · comprobación de preparación

**04/12/2026.** Repositorio `Juanmaes83/floorplan-3d`. Cabeza comprobada de `claude/sculpt-ferrow-cierre`: `e01e25213f367d85556c600a3707cd69b283f09f`, árbol `0cb1e2f8646555afcb7182ec6d420a08327a5ff3`. La composición se contrastó con `master@8203d09b20cf757362a747f5b7ffb4bc3143533f`. La rama de Claude sigue sin PR ni ejecuciones de GitHub Actions.

| Bloque | Estado comprobado | Siguiente acción |
| --- | --- | --- |
| A · De los dibujos a la maqueta | Código publicado. Núcleo 6/6 dentro de la verificación de Codex. Generación completa de los dos MP4 en curso según Claude Code 3. | Claude Code 3 publica los MP4 completos a 1280 × 720 y 30 fps en escritorio y móvil emulado, los resultados y la comparación con el prototipo. Juanma revisa los vídeos de la apertura. |
| B · Opciones de la propuesta | Código en `25ef8f91`, registros en `0bf9f444`; ambos incluidos en la cabeza. Cliente simula extras, partidas y total de una propuesta desde el ZIP. | Claude Code 3 ajusta el intérprete del arnés de ZIP para Windows. Codex vuelve a ejecutar el recorrido sobre la composición. [Evidencia](claude/b-opciones/README.md). |
| C · Hitos del plan | Publicado en `31ef9a6c`, incluido en la cabeza. Claude Code 3 acredita núcleo 16/16 y navegador 6/6 en Chromium; la publicación se simuló. | Codex conserva la sincronización con el MP4 y los hitos de lectura cuando falta un reloj verificable. [Evidencia](claude/c-hitos/README.md). |

## Windows · verificación de Codex

- `node --test tests/presentation-maqueta-core.test.cjs tests/proposal-options-core.test.cjs tests/story-proposal-core.test.cjs tests/construction-delivery-core.test.cjs` → 36/36.
- `node scripts/qa/check-browser-test-coverage.cjs` → 228 archivos de navegador, 0 sin cubrir.
- `node --test tests/proposal-options.browser.test.cjs` → falla en la extracción del ZIP en la línea 110 con `spawnSync python3 ENOENT`. Al redirigir únicamente el ejecutable a `python.exe` (3.11.9) desde una precarga local de Node, el recorrido pasa 1/1 en Windows con Chromium 151. El código de producto y el test publicado se conservaron. Se puede aplicar la selección de intérprete que usa `tests/browser.test.cjs`: `process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')`.

## Composición

La simulación `git merge-tree --write-tree --name-only 8203d09b e01e2521` devuelve un único conflicto de contenido, en `js/tour-video-ui.js`. Codex compone al recibir la candidata final. El recorrido debe comprobar apertura en 0:00, «Preparar entrega» en la vista general y en una estancia, y retorno al mismo capítulo y foco. La modificación del workflow de regresión añade dos pruebas unitarias; el registro en el workflow y la guarda local de cobertura son distintos de una ejecución CI sobre la candidata compuesta. Quedan la validación en Safari/iOS, Firefox y Android físico indicada en cada relevo.
