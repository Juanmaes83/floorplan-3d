# Ferrow y accesos piloto · revisión de integración

Base de la revisión del 5 de diciembre de 2026: `master@133c3a092af04a69e9b01a1f54c5224fe3e66707`.

| Entrada | Comprobación en GitHub |
| --- | --- |
| Ferrow, `4e44dd93c5c1876353c7169527f71c8eb3e96d4c` | [25 trabajos completados en verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47465458324). `contract` dio 86/86 y 271/271 en 39 min 14 s. |
| Convivencia con accesos piloto, `4ac381e98a53332d85be650714f1183fb209d514` | [26 trabajos completados en verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457905190) y [OP-10 en verde](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457963337). La evidencia adicional está en `0430d7bd3459606c9e7ea301c6865201bbb65333`. |

El recorrido combinado incluye la apertura, los extras con imagen y precio, los hitos sincronizados, el retorno a los capítulos desde Render y los accesos piloto de Entregar. El código de producto es idéntico al de `4ac381e9`. Paleta y Fachada de #344 siguen en su propio corte.

## Guarda de integración

La comprobación de los workflows de PR fallaba sobre `4e44dd93` porque su consolidación manual modificaba el presupuesto de `contract` y añadía dos invocaciones al workflow compartido. Esta composición restaura ese archivo de `master`, incluido su límite de 45 minutos, y ejecuta las dos nuevas suites unitarias en `ferrow-core.yml`. Los grupos históricos de Ferrow y la prueba de extras en `contract` conservan sus asignaciones. La ampliación a 60 minutos queda pendiente de un cambio de infraestructura que pase la guarda.

La prueba de preservación comprueba los 45 workflows originales. El inventario valida 46 workflows y 431 archivos de pruebas, con todos sus responsables resueltos. La guarda de cobertura da cero pruebas de navegador sin cubrir. Se corrigieron espacios finales en los registros de evidencia de Ferrow.

## Comprobaciones de Codex en Windows

- Los cuatro MP4 del expediente se decodifican enteros. Cada uno es H.264 a 1280 × 720 y 30 fps. La apertura tiene 979 fotogramas y la versión habitual tiene 859, tanto en escritorio como en móvil.
- La apertura y el recorrido de extras pasan 4/4 en Chromium 151. El recorrido abre el ZIP y confirma el mismo resultado sin conexión.
- La prueba de hitos a 390 × 844 agotaba 30 s esperando un elemento estable dentro del iframe. Los datos del hito ya estaban cargados. El ajuste desplaza primero el iframe a la vista y después el bloque de hitos. La prueba dirigida pasa y captura los cuatro hitos sin vídeo. El ajuste se limita a la prueba.

El [expediente de Claude Code 3](claude/cierre/README.md) conserva los vídeos y sus comprobaciones. La revisión de la composición en Safari y en dispositivos físicos queda pendiente.
