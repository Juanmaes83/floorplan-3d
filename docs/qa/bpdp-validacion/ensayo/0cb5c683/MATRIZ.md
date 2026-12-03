# Matriz Blueprint 3D / Despiece 3D · ensayo sobre `0cb5c683`

> ENSAYO sobre este SHA · no es la aceptación visual. Generado con `scripts/qa/bpdp-validacion/informe.cjs` a partir de [`matriz.json`](matriz.json).

- **SHA:** `0cb5c683bf2e3f8ca587f22ab688a5159b9d1756`
- **Navegador:** Chromium 153.0.8010.12 · SwiftShader (CPU)
- **Fecha:** 2026-12-03T22:52:10.171Z
- **Totales:** PASS 296 · NOT_RUN 8 · INFO 8 · FAIL 18
- **NOT_RUN en este entorno:** GPU física, Firefox, WebKit / Safari, teléfonos y tabletas físicos, impresión A3 física

## Resumen

Comprobaciones PASS sobre las ejecutadas, por dimensión, módulo y pantalla (las filas informativas NOT_RUN no cuentan).

| Dimensión | BP movil-vertical | DP movil-vertical | BP movil-horizontal | DP movil-horizontal | BP tableta | DP tableta | BP escritorio | DP escritorio |
|---|---|---|---|---|---|---|---|---|
| encuadre | **1 FAIL** / 10 | **1 FAIL** / 10 | **1 FAIL** / 9 | **3 FAIL** / 9 | **1 FAIL** / 9 | **1 FAIL** / 9 | 9/9 | 9/9 |
| paneles | 9/9 | 9/9 | **2 FAIL** / 9 | **2 FAIL** / 9 | **1 FAIL** / 9 | **1 FAIL** / 9 | 9/9 | 9/9 |
| capas | **2 FAIL** / 4 | **1 FAIL** / 4 | 4/4 | **1 FAIL** / 4 | 4/4 | 4/4 | 4/4 | 4/4 |
| real/sintético | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 |
| salidas | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| retorno | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |
| misma revisión | — | — | — | — | — | — | 13/13 | 13/13 |
| idioma | 2/2 | 2/2 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| errores | 2/2 | 2/2 | 1/1 | 1/1 | 1/1 | 1/1 | 2/2 | 2/2 |

BP = Blueprint 3D, DP = Despiece 3D.

## Fallos

| Módulo | Pantalla | Dimensión | Comprobación | Esperado | Real |
|---|---|---|---|---|---|
| blueprint | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1470 de 1508 (en la ventana 1508) |
| blueprint | movil-vertical-390x844 | capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 0.14 % distinto |
| blueprint | movil-vertical-390x844 | capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 0.08 % distinto |
| despiece | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1480 de 1508 (en la ventana 1480) |
| despiece | movil-vertical-390x844 | capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 0.46 % distinto |
| blueprint | movil-horizontal-844x390 | encuadre | botones dentro de la ventana | todos | Volver |
| blueprint | movil-horizontal-844x390 | paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 2 de 6 (alto útil 134 px, desplazable) |
| blueprint | movil-horizontal-844x390 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true |
| despiece | movil-horizontal-844x390 | encuadre | botones dentro de la ventana | todos | Vídeo, Lámina, Volver |
| despiece | movil-horizontal-844x390 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 528 de 1508 (en la ventana 1508) |
| despiece | movil-horizontal-844x390 | encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 7.5 % |
| despiece | movil-horizontal-844x390 | paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 0 de 6 (alto útil 28 px, desplazable) |
| despiece | movil-horizontal-844x390 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true |
| despiece | movil-horizontal-844x390 | capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.61 % distinto |
| blueprint | tableta-820x1180 | encuadre | botones dentro de la ventana | todos | Lámina, Volver |
| blueprint | tableta-820x1180 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true |
| despiece | tableta-820x1180 | encuadre | botones dentro de la ventana | todos | Vídeo, Lámina, Volver |
| despiece | tableta-820x1180 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true |

## Detalle

### Blueprint 3D · movil-vertical-390x844

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| real/sintético | escena sintética rotulada como tal | ESCENA SINTÉTICA | ESCENA SINTÉTICA | PASS |
| encuadre | sintética sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sintética sin texto chino visible | ninguno | ninguno | PASS |
| errores | sintética sin errores de página | 0 | 0 | PASS |
| encuadre | barra superior dentro de la ventana | visible completa | 0–152 px de 844 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 458–828 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 14 de 14 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 89.9 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1470 de 1508 (en la ventana 1508) | **FAIL** |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 38.8 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | BLUEPRINT 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 18,160 → 378,450 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 3 de 6 (alto útil 232 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 0.14 % distinto | **FAIL** |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 0.08 % distinto | **FAIL** |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 390,844 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 1.10 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-blueprint | deliver · bpdpOpen-blueprint | PASS |
| retorno | misma posición en pantalla de la acción de origen | 441 px ±1 | 441 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,2979,0,0,0,0] | [0,2979,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Despiece 3D · movil-vertical-390x844

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| real/sintético | escena sintética rotulada como tal | ESCENA SINTÉTICA | ESCENA SINTÉTICA | PASS |
| encuadre | sintética sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sintética sin texto chino visible | ninguno | ninguno | PASS |
| errores | sintética sin errores de página | 0 | 0 | PASS |
| encuadre | barra superior dentro de la ventana | visible completa | 0–189 px de 844 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 560–828 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 70.7 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1480 de 1508 (en la ventana 1480) | **FAIL** |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 79.6 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | DESPIECE 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 18,197 → 378,552 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 4 de 6 (alto útil 297 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 0.46 % distinto | **FAIL** |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 1.09 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 390,844 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 0.88 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-despiece | deliver · bpdpOpen-despiece | PASS |
| retorno | misma posición en pantalla de la acción de origen | 441 px ±1 | 441 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,3272,0,0,0,0] | [0,3272,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Blueprint 3D · escritorio-1440x900

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| misma revisión | PNG y MP4 con la misma revisión | idéntica | 2f755be470b3 · 2f755be470b3 | PASS |
| misma revisión | esa revisión es la del proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| misma revisión | los nombres de archivo llevan la misma revisión | …-2f755be4.png / .mp4 | lamina-blueprint-prj_reference-home-2f755be4.png · blueprint-prj_reference-home-2f755be4.mp4 | PASS |
| misma revisión | las dos salidas vigentes al prepararlas | vigente · vigente | true · true | PASS |
| misma revisión | huellas de los archivos guardados | coinciden con las del catálogo | 393ed489aeb2 · 90ba46798097 | PASS |
| misma revisión | MP4 legible fuera del navegador | H.264 1920 × 1080, decodifica entero | h264 1920 × 1080 · 30/1 · 19.03 s · decodifica | PASS |
| misma revisión | PNG A3 apaisado a 200 ppp | 3307 × 2339 | 3307 × 2339 | PASS |
| misma revisión | descarga real de la lámina | mismo archivo que el preparado | mismo | PASS |
| misma revisión | descarga real de el vídeo | mismo archivo que el preparado | mismo | PASS |
| misma revisión | al cambiar el proyecto, PNG y MP4 obsoletos a la vez | false · false | false · false | PASS |
| misma revisión | y ninguno se descarga | STALE · STALE | STALE · STALE | PASS |
| misma revisión | al volver a la misma revisión, vigentes otra vez | true · true | true · true | PASS |
| misma revisión | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |
| encuadre | barra superior dentro de la ventana | visible completa | 0–64 px de 900 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 774–884 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 48.1 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | BLUEPRINT 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 1068,68 → 1428,762 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 628 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 4.27 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 2.91 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 1440,900 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 0.92 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-blueprint | deliver · bpdpOpen-blueprint | PASS |
| retorno | misma posición en pantalla de la acción de origen | 449 px ±1 | 449 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,1962,0,0,0,0,0] | [0,1962,0,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Despiece 3D · escritorio-1440x900

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| misma revisión | PNG y MP4 con la misma revisión | idéntica | 2f755be470b3 · 2f755be470b3 | PASS |
| misma revisión | esa revisión es la del proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| misma revisión | los nombres de archivo llevan la misma revisión | …-2f755be4.png / .mp4 | lamina-despiece-prj_reference-home-2f755be4.png · despiece-prj_reference-home-2f755be4.mp4 | PASS |
| misma revisión | las dos salidas vigentes al prepararlas | vigente · vigente | true · true | PASS |
| misma revisión | huellas de los archivos guardados | coinciden con las del catálogo | a1e1336bf11b · 92bf9968b5d0 | PASS |
| misma revisión | MP4 legible fuera del navegador | H.264 1920 × 1080, decodifica entero | h264 1920 × 1080 · 30/1 · 21.53 s · decodifica | PASS |
| misma revisión | PNG A3 apaisado a 200 ppp | 3307 × 2339 | 3307 × 2339 | PASS |
| misma revisión | descarga real de la lámina | mismo archivo que el preparado | mismo | PASS |
| misma revisión | descarga real de el vídeo | mismo archivo que el preparado | mismo | PASS |
| misma revisión | al cambiar el proyecto, PNG y MP4 obsoletos a la vez | false · false | false · false | PASS |
| misma revisión | y ninguno se descarga | STALE · STALE | STALE · STALE | PASS |
| misma revisión | al volver a la misma revisión, vigentes otra vez | true · true | true · true | PASS |
| misma revisión | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |
| encuadre | barra superior dentro de la ventana | visible completa | 0–64 px de 900 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 750–884 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 19.6 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | DESPIECE 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 1068,68 → 1428,738 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 604 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 4.38 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 3.55 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 1440,900 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 0.88 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-despiece | deliver · bpdpOpen-despiece | PASS |
| retorno | misma posición en pantalla de la acción de origen | 450 px ±1 | 450 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,2165,0,0,0,0,0] | [0,2165,0,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Blueprint 3D · movil-horizontal-844x390

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–56 px de 390 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 264–374 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | Volver | **FAIL** |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 14 de 14 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 22.7 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | BLUEPRINT 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 472,60 → 832,252 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 2 de 6 (alto útil 134 px, desplazable) | **FAIL** |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true | **FAIL** |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 1.96 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 0.98 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 844,390 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 0.92 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-blueprint | deliver · bpdpOpen-blueprint | PASS |
| retorno | misma posición en pantalla de la acción de origen | 189 px ±1 | 189 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,2740,0,0,0,0] | [0,2740,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Despiece 3D · movil-horizontal-844x390

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–56 px de 390 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 148–374 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | Vídeo, Lámina, Volver | **FAIL** |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 40.1 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 528 de 1508 (en la ventana 1508) | **FAIL** |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 7.5 % | **FAIL** |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | DESPIECE 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 472,60 → 832,136 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 0 de 6 (alto útil 28 px, desplazable) | **FAIL** |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true | **FAIL** |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 1.25 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.61 % distinto | **FAIL** |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 0.99 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.42 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 844,390 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 0.88 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-despiece | deliver · bpdpOpen-despiece | PASS |
| retorno | misma posición en pantalla de la acción de origen | 189 px ±1 | 189 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,2740,0,0,0,0] | [0,2740,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Blueprint 3D · tableta-820x1180

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–56 px de 1180 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 1054–1164 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | Lámina, Volver | **FAIL** |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 14 de 14 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 33.5 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | BLUEPRINT 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 448,60 → 808,1042 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 633 px) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true | **FAIL** |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 2.16 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 0.98 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 820,1180 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 0.94 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-blueprint | deliver · bpdpOpen-blueprint | PASS |
| retorno | misma posición en pantalla de la acción de origen | 590 px ±1 | 590 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,2342,0,0,0,0] | [0,2342,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Despiece 3D · tableta-820x1180

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–56 px de 1180 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 938–1164 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | Vídeo, Lámina, Volver | **FAIL** |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 96.8 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 52.3 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | DESPIECE 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 448,60 → 808,926 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 804 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver false · ✕ true | **FAIL** |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 6.28 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 4.58 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | cerrar el cajón con ✕ | cajón oculto, Capas sin pulsar | oculto=true · aria-pressed=false | PASS |
| paneles | panel de firma dentro de la ventana | dentro (o con desplazamiento propio) | 0,0 → 820,1180 | PASS |
| paneles | panel de firma sin solapes de texto | ninguno | ninguno | PASS |
| paneles | Escape cierra la firma y devuelve el foco a «Firma» | foco en Firma | firma | PASS |
| salidas | vista previa de la lámina sin solapes | ninguno | ninguno | PASS |
| salidas | lámina PNG descargada en esta pantalla | PNG 3307 × 2339 a 200 ppp | 3307 × 2339 · 7874 px/m · 0.88 MB | PASS |
| salidas | revisión de la lámina = proyecto abierto | 2f755be470b3 | 2f755be470b3 | PASS |
| retorno | «Volver» regresa a Entregar con el foco en la acción de origen | deliver · bpdpOpen-despiece | deliver · bpdpOpen-despiece | PASS |
| retorno | misma posición en pantalla de la acción de origen | 590 px ±1 | 590 px | PASS |
| retorno | mismo desplazamiento de Entregar | [0,2342,0,0,0,0] | [0,2342,0,0,0,0] | PASS |
| retorno | proyecto intacto | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |
