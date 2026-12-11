# Matriz Blueprint 3D / Despiece 3D · ensayo sobre `e43e1cdd`

> ENSAYO sobre este SHA · no es la aceptación visual. Generado con `scripts/qa/bpdp-validacion/informe.cjs` a partir de [`matriz.json`](matriz.json).

- **SHA:** `e43e1cdd99a8cce61b9aa804f8f3f17559ad03e6`
- **Navegador:** Chromium 153.0.8010.12 · SwiftShader (CPU)
- **Fecha:** 2026-12-04T08:19:42.853Z
- **Totales:** PASS 269 · NOT_RUN 10 · INFO 8 · FAIL 7
- **NOT_RUN en este entorno:** GPU física, Firefox, WebKit / Safari, teléfonos y tabletas físicos, impresión A3 física

## Resumen

Comprobaciones PASS sobre las ejecutadas, por dimensión, módulo y pantalla (las filas informativas NOT_RUN no cuentan).

| Dimensión | BP movil-vertical | DP movil-vertical | BP movil-horizontal | DP movil-horizontal | BP tableta | DP tableta | BP escritorio | DP escritorio |
|---|---|---|---|---|---|---|---|---|
| encuadre | **1 FAIL** / 9 | **1 FAIL** / 9 | 9/9 | **1 FAIL** / 9 | 9/9 | 9/9 | 9/9 | 9/9 |
| paneles | 9/9 | 9/9 | 9/9 | **1 FAIL** / 9 | 9/9 | 9/9 | 9/9 | 9/9 |
| capas | **2 FAIL** / 4 | **1 FAIL** / 4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |
| real/sintético | 4/4 | 4/4 | 4/4 | 4/4 | 5/5 | 5/5 | 5/5 | 5/5 |
| salidas | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| retorno | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |
| idioma | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| errores | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |

BP = Blueprint 3D, DP = Despiece 3D.

## Fallos

| Módulo | Pantalla | Dimensión | Comprobación | Esperado | Real |
|---|---|---|---|---|---|
| blueprint | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1470 de 1508 (en la ventana 1508) |
| blueprint | movil-vertical-390x844 | capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 0.14 % distinto |
| blueprint | movil-vertical-390x844 | capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 0.08 % distinto |
| despiece | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1480 de 1508 (en la ventana 1480) |
| despiece | movil-vertical-390x844 | capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 0.46 % distinto |
| despiece | movil-horizontal-844x390 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 528 de 1508 (en la ventana 1508) |
| despiece | movil-horizontal-844x390 | paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 2 de 6 (alto útil 147 px, desplazable) |

## Detalle

### Blueprint 3D · movil-vertical-390x844

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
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

### Blueprint 3D · movil-horizontal-844x390

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–56 px de 390 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 264–374 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 14 de 14 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 22.7 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | BLUEPRINT 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 472,60 → 832,314 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 3 de 6 (alto útil 196 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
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
| encuadre | barra superior dentro de la ventana | visible completa | 0–105 px de 390 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 148–374 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 40.1 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 528 de 1508 (en la ventana 1508) | **FAIL** |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 16.1 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | DESPIECE 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 472,109 → 832,314 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 2 de 6 (alto útil 147 px, desplazable) | **FAIL** |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 1.22 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 1.69 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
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
| encuadre | barra superior dentro de la ventana | visible completa | 0–105 px de 1180 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 1054–1164 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 14 de 14 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 35.2 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | BLUEPRINT 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 448,109 → 808,1042 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 633 px) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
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
| encuadre | barra superior dentro de la ventana | visible completa | 0–105 px de 1180 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 938–1164 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 96.8 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 55.4 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | DESPIECE 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 448,109 → 808,926 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 758 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 6.27 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 4.57 % distinto | PASS |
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

### Blueprint 3D · escritorio-1440x900

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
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
