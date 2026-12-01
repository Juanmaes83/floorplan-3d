# C-02b · Cero fallos heredados en master: candidata

**Rama:** `claude/c02b-cero-fallos`. **Base:** master `bf79a52e03dce1df4389806c2adba334db6af175`, con C-02 integrado.

**Cambio:** solo una prueba, `tests/tour-recorder.browser.test.cjs`. Recupera el parche de Codex [`190ea8b6`](https://github.com/Juanmaes83/floorplan-3d/commit/190ea8b68a24e03b0f4de6a69eaeafc260e99749) (rama `codex/c02b-tour-recorder-contract`), aplicado sin conflictos como `18894db7`. El propietario autorizó actualizar solo ese contrato:
- **Antes**, la aserción final de V1 exigía que no hubiera ningún texto «grabar/record» en pantalla. Era obsoleta: la grabación existe desde P10.
- **Ahora** comprueba que, al terminar, el botón «Grabar vídeo» vuelve a estar listo (`#presentationVideo[data-state="listo"][aria-disabled="false"]`).
- **No cambian** las comprobaciones del vídeo (fotogramas, paradas, MP4 1280×720 con FFprobe) ni la restauración de cámara y vista.

## Resultados (Chromium local, sin GPU)

| Prueba | Resultado | TAP |
|---|---|---|
| `tour-recorder` | **4/4 PASS** (V1 pasa con el contrato actualizado; en master fallaba en la l.83) | [`tour-recorder.browser.test.tap`](tour-recorder.browser.test.tap) |
| `tour-recorder-ci` | **1/1 PASS** | [`tour-recorder-ci.browser.test.tap`](tour-recorder-ci.browser.test.tap) |
| P10 · `story-assist` (§8.3, vídeo exportado = vista previa = ZIP) | **1/1 PASS** | [`story-assist.browser.test.tap`](story-assist.browser.test.tap) |

Codex validó también la suite `tour-recorder` 4/4 y que FFprobe reconoce el MP4 H.264 1280×720 (Documento Maestro v1.0.5).

## Resto de fallos de la lista de C-02b

| Fallo | Estado | Evidencia |
|---|---|---|
| G-02 · Estudio de imágenes · P16 | PASS en las pruebas dirigidas de Codex sobre `bf79a52e` | Documento Maestro v1.0.5 |
| Partición historical completa | **35 suites, 245/245, 0 rojos** sobre el árbol `476834d1`, idéntico a master `bf79a52e` | CI de #327, [run 46609788701](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46609788701) |
| `presentation` · «R2 P16 … 1440x900» | **Depende del entorno.** En este Chromium sin GPU falla 2/2 **igual en master `bf79a52e` y en la candidata**: la parada seleccionada acaba en 894,5 px y la tarjeta en 882 px. Los otros cuatro casos de P16 pasan. En la CI (historical `presentation` 59/59) y en el entorno de Codex pasa. C-02b no lo introduce ni lo cambia. | [`p16-1.tap`](p16-1.tap), [`p16-2.tap`](p16-2.tap), [`p16-master-1.tap`](p16-master-1.tap), [`p16-master-2.tap`](p16-master-2.tap) |
| `tour-recorder` V1 l.83 | **Resuelto** con esta candidata | arriba |

## Checks de master `bf79a52e`

Los 6 workflows del push están en verde: `ent01-preview`, `goals-and-editor`, `import-and-regressions`, `integration-gate`, `observe` y `project-first`. `full-regression` se omite, como siempre. No hay ningún check en rojo ni pendiente.
