# Seguimiento de C-06 y del corte de Home · 03/12/2026

| Responsable | Trabajo |
|---|---|
| Claude Code 1 | C-06 Muros y geometría en [#338](https://github.com/Juanmaes83/floorplan-3d/pull/338). Después, entrada puntual en NAV‑3D. |
| Claude Code 2 | Home, vídeo y capítulos en [claude/c1-home-video-capitulos](https://github.com/Juanmaes83/floorplan-3d/tree/claude/c1-home-video-capitulos). Después, Render y estilos. El nombre de la rama identifica el corte. |
| Codex | Auditoría independiente, diagnóstico, correcciones e implementación coordinadas, G7 e integración sobre el SHA autorizado por Juanma. |

## C-06 · comprobación de Codex

- Candidata `66efc24bc8edea9dd40b4f587508bbe8ab88bb0f`, árbol `a11307b0ca457b29d0dc8c80b508a35c5b0bd88b`, base `d4228d9823db6d5d3bd2665d9ac9d57a21caccf7`. Frente a `28df435c` cambia el workflow dedicado y la carga del núcleo en cuatro laboratorios.
- Codex ejecutó las 13 suites unitarias `tests/op07*.test.cjs` sin las de navegador en Windows y Node 24.14.1. Resultado **79/79**. Los dos errores del intento con un archivo parcial se debían a que faltaba `vendor/g02-dxf` en ese archivo temporal. Tras incorporar la dependencia del mismo commit, pasan las 13 suites.
- En el workflow propio de C-06, Firefox escritorio pasa los 39 casos de A0 y los 15 de Muros. En Firefox móvil y WebKit móvil, A0 acaba 38/39 en ambos por el mismo caso de plano a 1440×900. [Firefox escritorio](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47088349409/job/144190355634) · [Firefox móvil](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47088349409/job/144190355646) · [WebKit móvil](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47088349409/job/144190355842)
- La prueba de encuadre solicita 1440×900 y después reduce a 1399×873. Con `A0_SIZE=mobile`, el arnés reemplaza el tamaño inicial por 390×844, así que el paso amplía el plano. Reproduje el cambio de ancho en Firefox 153 y Playwright 1.62.1 sobre Windows con el mismo arnés y ambos modos. El control de 1440 → 1399 pasa cuando el arnés respeta el tamaño solicitado. El ensayo local acredita la causa del fallo de prueba. La cobertura funcional completa corresponde a la CI del SHA que corrija el workflow. [Arnés de A0](https://github.com/Juanmaes83/floorplan-3d/blob/66efc24bc8edea9dd40b4f587508bbe8ab88bb0f/docs/integration/op07-a0-2026-11-20/a0-run.cjs#L30) · [Prueba de encuadre](https://github.com/Juanmaes83/floorplan-3d/blob/66efc24bc8edea9dd40b4f587508bbe8ab88bb0f/tests/a0-browser-residuals.browser.test.cjs#L153)

**Corrección propuesta para el workflow dedicado.** Mantener la barrera de escritores en los cuatro trabajos. Ejecutar los residuales una vez por motor en el trabajo de escritorio, respetando los tamaños declarados dentro de la propia suite. La suite contiene los dos tamaños. Conservar sus aserciones, las pruebas de Muros y `contract`. Claude Code 1 puede incluirlo en su próxima publicación de #338 y Codex verificar ese SHA. El gate queda pendiente hasta completar la CI corregida.

## Composición con Home

Al comparar C-06 con Home `e8f8620cdafc00808483bc4548f727ea3ee67faf`, el único archivo común es `index.html`. `git merge-tree --write-tree 66efc24b e8f8620c` compone ambos árboles sin conflictos en ese punto. Antes de integrar se comprobarán los SHA finales y los recorridos de ambas superficies sobre la base efectiva. [Encargo de Claude Code 2](ENCARGO-CLAUDE-CODE-2-UX-PRESENTACION-RENDER.md)

## C‑06 sobre master con NAV‑3D «Empezar aquí»

**G7 técnico dirigido en verde.** #338 permanece en `b294b3144e60cce2c78fc7c8a4d1883d9ed90c6a`, árbol `1f4036e9df88a447afd754e2bc1675431d504480`. Su composición con el master efectivo `f994a1f72d5f7891404faa7d68d2732bb84f9a5a` da, sin conflictos, el árbol `08c002f83373aba2cbd9a98baff679feb07c040e`. [PR #338](https://github.com/Juanmaes83/floorplan-3d/pull/338)

- CI de la candidata con 116 comprobaciones correctas, una omitida y cero fallos. Pasaron `contract` y los cuatro trabajos cruzados de WebKit y Firefox. [Contract](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47098593761/job/144226069472) · [CI cruzada](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47098593089)
- Pruebas independientes sobre el árbol compuesto, en Windows con Node 24.14.1, Playwright 1.62.1 y Chromium 1234. Unitarias `tests/op07-*.test.cjs` sin los archivos de navegador, **79/79**. Navegador con `--test-concurrency=1`, **11/11** entre `c06-muros-recorrido` (6), `op07-s7-persistence` (1) y `nav3d-empezar-aqui` (4). Acreditan cotas, cantidades, 3D, Deshacer, guardado, reapertura, protección del escritor obsoleto y el recorrido desde un punto. Las pruebas móviles son tamaños emulados.
- La CI de master tras #341 completa sus cinco workflows con éxito. Project-First confirmó 244/244 unitarias y 47/47 de navegador. [Project-First de master](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47153207503/job/144420053734)

La fusión de #338 requiere autorización del SHA indicado y la comprobación de la base y el árbol en el momento de integrar. La incorporación conserva OP-07 en modo integrado. Su activación y Production tienen su propia decisión.
