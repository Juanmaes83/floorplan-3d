# CIERRE-18 · Regresión final conjunta

**Estado: CERRADO en local el 23/12/2026.** Versión de la aplicación: `ceb450de6a23e14bc4742c69558ae7881914361d` (árbol `74a5bb12a93e7c7b3ac1ec6d887d9c8656fbe407`). Los commits posteriores de este cierre solo cambian documentos. Sin CI de GitHub ni teléfonos físicos: eso pertenece a [CIERRE-19](CIERRE-19.md).

## Alcance
Batería local de 525 archivos de prueba (`tools/mod-qa/bateria-local.sh todo`), sin GitHub Actions. Cada fallo se compara con `master` antes de decidir si es de la aplicación o de la prueba.

## Pasadas
1. **`7d0ae91d…`**: detenida al 90 % (483 de 525 archivos) para corregir lo encontrado; 475 en verde.
2. **`19d17eff…`**: los 50 archivos pendientes o fallidos. 42 en verde y 8 con fallo: 4 por falta de una dependencia en la máquina de pruebas, 3 corregidos y 1 igual que en `master`.
3. **`c20fdc61b52d8de7b8de27fcf542dce5aa99ef16`, completa**: 525 archivos, 3.965 comprobaciones superadas, 523 archivos en verde y 2 con fallo (`browser.test` y `visual-studio.browser`), corregidos después.
4. **`ceb450de…`, versión final**: los 9 archivos que tocan esas dos correcciones, 83 de 83 comprobaciones.

Entre la pasada completa y la versión final solo cambia un archivo de la aplicación, `js/visual-reform-core.js` (la medida del Estudio de imágenes), además de dos pruebas y un documento. Los otros 516 archivos no se han repetido sobre la versión final.

## Fallos encontrados

| Archivo | Causa | ¿En `master`? | Solución |
|---|---|---|---|
| `presupuestar-analizar-estados.browser` | **Aplicación.** En Plan de obra, pulsar «Cerrar» mientras se guardaba la revisión dejaba un aviso falso de «cambios sin guardar» | Sí | `js/construction-plan-ui.js`: «Cerrar» espera al guardado. También «1 tareas» → «1 tarea» |
| `k4-room-type.browser` | Prueba: exigía ver contenido de un cajón cerrado, que desde QA-12 es inaccesible a propósito | No | Abre el cajón y exige que se vea |
| `op07-s6-dxf` | Prueba: QA-09 añade al DXF una nota por hueco | No | Quita las notas, vuelve a sellar y exige la **misma** huella de `master`: el dibujo no cambia ni un byte |
| `pdf-measurements.browser` | Prueba: pedía un PDF con la ventana ya imprimiendo | Sí | La prueba cuenta la impresión y genera el PDF ella |
| `wall-structure.browser` | **Aplicación, grave en móvil.** Al tocar un muro con «Modificar muros», el mismo toque confirmaba «Marcar retirada» sin que se viera la revisión (DIS-01 a 12) | No | `index.html`: la revisión se abre al terminar el toque |
| `presentation.browser` (cámara) | **Aplicación.** Girar el móvil dentro de Presentación perdía la vista 3D previa al salir | No | `index.html`: se devuelve la vista de la persona |
| `professional-workspace.browser` (exterior) | **Aplicación.** «Revisar exterior 3D» dejó de explicar por qué no hay cubierta (ANA-13) | No | `js/professional-workspace-ui.js`: vuelve el aviso |
| `ux07-integration-audit.browser` | **Aplicación, menor.** Con una distribución dañada, el comparador decía que «ya no está» | No | `comparar/comparar.js`: dice que está dañada y que no se ha modificado nada |
| `presentation.browser` (proyecto vacío, 4 tamaños) | Prueba: esperaba el proyecto vacío que el propietario pidió eliminar al cancelar | No | Crea el vacío a propósito |
| `professional-workspace.browser` (móvil), `ux03-wall-faces.browser` | Prueba: leía un cajón cerrado | No | Abre el cajón y exige que se vea |
| `rubik-mcp` (4 archivos) | Entorno: faltaba `npm ci` en `tools/rubik-mcp` | — | Instalada en la máquina de pruebas: 13 de 13 |
| `r03-clearance-in-rubik.browser` | Límite de 50 ms con la máquina cargada; pasa en la segunda pasada. Código sin cambios desde `master` | Pasa con margen escaso | Ninguna: no se relaja el límite |
| `visual-studio.browser` | **Aplicación, menor.** Una fila de píxeles que toca el borde de la zona marcada contaba como cambio «fuera» (0,1 %) | Sí | `js/visual-reform-core.js`: un píxel atravesado por el borde no es exterior. Prueba y tolerancias intactas, con comprobación nueva |
| `browser.test` | Prueba: simulaba medio toque sobre el muro | — | Toque completo; exige que la revisión no salga antes de terminarlo |

## Corregido durante el examen premium previo
Detalle en [QA-01](QA-01.md), [QA-02/03/04/12](QA-02-03-04-12.md), [QA-05/09](QA-05-09.md), [QA-06/10/11](QA-06-10-11.md), [QA-07](QA-07.md) y [QA-08](QA-08.md).

## Recorrido grabado
`tools/mod-qa/recorrido18.cjs` sobre la versión final: 72 pasos en escritorio (1440×900), móvil (390×844), móvil horizontal (844×390) y tableta (820×1180), con vídeo y captura de cada paso.

- Sin errores de página, desbordes horizontales ni texto en chino en los 288 pasos.
- 71 de 72 pasos por tamaño. «Comparar proyectos» no se pudo pulsar porque un paso anterior crea una variante y entonces ese botón desaparece. Repetido desde el ejemplo limpio en escritorio y móvil: abre bien.
- Vídeos y capturas sueltas (77 MB) superan el límite de subida a Drive de esta sesión: allí quedan los mosaicos y los resultados. Se regeneran con el mismo guion.
- Dos pasos cambian de proyecto a propósito (historia por capas y Villa Linde).
- Revisión visual de las 288 capturas en mosaico: sin roturas. A ese tamaño no se aprecian detalles finos.
- El botón «Asistente» flota sobre los diálogos y puede tapar una acción; en los cuatro tamaños se comprobó que siempre se descubre al desplazarse.

## Límites
Chromium con gráficos por software. No se han ejecutado Firefox, WebKit, lectores de pantalla, teléfonos físicos ni programas externos (Revit, ArchiCAD, AutoCAD, Presto, Arquímedes, Excel).
