# Matriz Blueprint 3D / Despiece 3D · ensayo sobre `76512522`

> ENSAYO sobre este SHA · no es la aceptación visual. Generado con `scripts/qa/bpdp-validacion/informe.cjs` a partir de [`matriz.json`](matriz.json).

- **SHA:** `7651252250851814b46ff01a51f859ea41831d76`
- **Navegador:** Chromium 153.0.8010.12 · SwiftShader (CPU)
- **Fecha:** 2026-12-04T12:38:33.184Z
- **Totales:** PASS 340 · NOT_RUN 10 · INFO 8 · FAIL 8
- **NOT_RUN en este entorno:** GPU física, Firefox, WebKit / Safari, teléfonos y tabletas físicos, impresión A3 física
- **Esta ejecución** (decide el código de salida) · BPDP_VAL_SOLO=encuadre: 366 filas · PASS 340 · NOT_RUN 10 · INFO 8 · FAIL 8 · FAIL: blueprint · movil-vertical-390x844 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-blueprint@441px/2979 → bpdpOpen-blueprint@0px/3420 ; despiece · movil-vertical-390x844 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-despiece@441px/3272 → bpdpOpen-despiece@0px/3713 ; blueprint · movil-horizontal-844x390 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-blueprint@189px/2740 → bpdpOpen-blueprint@0px/2929 ; despiece · movil-horizontal-844x390 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-despiece@189px/2740 → bpdpOpen-despiece@0px/2929 ; blueprint · tableta-820x1180 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-blueprint@590px/2342 → bpdpOpen-blueprint@0px/2932 ; despiece · tableta-820x1180 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-despiece@590px/2342 → bpdpOpen-despiece@0px/2932 ; blueprint · escritorio-1440x900 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-blueprint@449px/1962 → bpdpOpen-blueprint@0px/2411 ; despiece · escritorio-1440x900 · con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento: bpdpOpen-despiece@450px/2165 → bpdpOpen-despiece@0px/2615

## Resumen

Comprobaciones PASS sobre las ejecutadas, por dimensión, módulo y pantalla (las filas informativas NOT_RUN no cuentan).

| Dimensión | BP movil-vertical | DP movil-vertical | BP movil-horizontal | DP movil-horizontal | BP tableta | DP tableta | BP escritorio | DP escritorio |
|---|---|---|---|---|---|---|---|---|
| encuadre | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 |
| paneles | 11/11 | 11/11 | 11/11 | 11/11 | 11/11 | 11/11 | 11/11 | 11/11 |
| capas | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 |
| real/sintético | 4/4 | 4/4 | 4/4 | 4/4 | 5/5 | 5/5 | 5/5 | 5/5 |
| salidas | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| retorno | **1 FAIL** / 8 | **1 FAIL** / 8 | **1 FAIL** / 8 | **1 FAIL** / 8 | **1 FAIL** / 8 | **1 FAIL** / 8 | **1 FAIL** / 8 | **1 FAIL** / 8 |
| idioma | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| errores | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |

BP = Blueprint 3D, DP = Despiece 3D.

## Fallos

| Módulo | Pantalla | Dimensión | Comprobación | Esperado | Real |
|---|---|---|---|---|---|
| blueprint | movil-vertical-390x844 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@441px/2979 → bpdpOpen-blueprint@0px/3420 |
| despiece | movil-vertical-390x844 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@441px/3272 → bpdpOpen-despiece@0px/3713 |
| blueprint | movil-horizontal-844x390 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@189px/2740 → bpdpOpen-blueprint@0px/2929 |
| despiece | movil-horizontal-844x390 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@189px/2740 → bpdpOpen-despiece@0px/2929 |
| blueprint | tableta-820x1180 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@590px/2342 → bpdpOpen-blueprint@0px/2932 |
| despiece | tableta-820x1180 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@590px/2342 → bpdpOpen-despiece@0px/2932 |
| blueprint | escritorio-1440x900 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@449px/1962 → bpdpOpen-blueprint@0px/2411 |
| despiece | escritorio-1440x900 | retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@450px/2165 → bpdpOpen-despiece@0px/2615 |

## Detalle

### Blueprint 3D · movil-vertical-390x844

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–152 px de 844 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 682–828 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 14 de 14 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 44.7 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | BLUEPRINT 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 18,443 → 378,730 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 4 de 6 (alto útil 229 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 3.89 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 3.94 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 2.17 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 2.22 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 16.5° · cajón abierto | PASS |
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
| retorno | «Volver» tocado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-blueprint@441px/2979 → bpdpOpen-blueprint@441px/2979 ; bpdpOpen-blueprint@441px/2979 → bpdpOpen-blueprint@441px/2979 ; bpdpOpen-blueprint@441px/2979 → bpdpOpen-blueprint@441px/2979 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@441px/2979 → bpdpOpen-blueprint@0px/3420 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@441px/2979 → bpdpOpen-blueprint@441px/2979 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Despiece 3D · movil-vertical-390x844

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–189 px de 844 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 656–828 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 30.2 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | DESPIECE 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 18,485 → 378,772 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 4 de 6 (alto útil 229 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 4.58 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 4.63 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 3.44 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 4.02 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 19.4° · cajón abierto | PASS |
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
| retorno | «Volver» tocado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-despiece@441px/3272 → bpdpOpen-despiece@441px/3272 ; bpdpOpen-despiece@441px/3272 → bpdpOpen-despiece@441px/3272 ; bpdpOpen-despiece@441px/3272 → bpdpOpen-despiece@441px/3272 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@441px/3272 → bpdpOpen-despiece@0px/3713 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@441px/3272 → bpdpOpen-despiece@441px/3272 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Blueprint 3D · movil-horizontal-844x390

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–56 px de 390 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 270–374 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 38 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 14 de 14 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 22.7 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | BLUEPRINT 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 472,60 → 832,314 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 4 de 6 (alto útil 196 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 3.39 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 3.44 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 1.88 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 1.94 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 33.2° · cajón abierto | PASS |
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
| retorno | «Volver» tocado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-blueprint@189px/2740 → bpdpOpen-blueprint@189px/2740 ; bpdpOpen-blueprint@189px/2740 → bpdpOpen-blueprint@189px/2740 ; bpdpOpen-blueprint@189px/2740 → bpdpOpen-blueprint@189px/2740 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@189px/2740 → bpdpOpen-blueprint@0px/2929 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@189px/2740 → bpdpOpen-blueprint@189px/2740 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Despiece 3D · movil-horizontal-844x390

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–105 px de 390 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 300–374 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 17.5 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca <br><small>La marca muestra un rótulo propio del módulo</small> | Proyecto de ejemplo | DESPIECE 3D | NOT_RUN |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 472,109 → 832,314 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 3 de 6 (alto útil 147 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 3.05 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 2.99 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 2.91 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 3.49 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 40.2° · cajón abierto | PASS |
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
| retorno | «Volver» tocado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-despiece@189px/2740 → bpdpOpen-despiece@189px/2740 ; bpdpOpen-despiece@189px/2740 → bpdpOpen-despiece@189px/2740 ; bpdpOpen-despiece@189px/2740 → bpdpOpen-despiece@189px/2740 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@189px/2740 → bpdpOpen-despiece@0px/2929 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@189px/2740 → bpdpOpen-despiece@189px/2740 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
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
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 52.5 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | BLUEPRINT 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 448,109 → 808,1042 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 633 px) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 1.80 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 1.82 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 1.05 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 1.07 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 12.0° · cajón abierto | PASS |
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
| retorno | «Volver» tocado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-blueprint@590px/2342 → bpdpOpen-blueprint@590px/2342 ; bpdpOpen-blueprint@590px/2342 → bpdpOpen-blueprint@590px/2342 ; bpdpOpen-blueprint@590px/2342 → bpdpOpen-blueprint@590px/2342 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@590px/2342 → bpdpOpen-blueprint@0px/2932 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@590px/2342 → bpdpOpen-blueprint@590px/2342 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |

### Despiece 3D · tableta-820x1180

| Dimensión | Comprobación | Esperado | Real | Estado |
|---|---|---|---|---|
| encuadre | barra superior dentro de la ventana | visible completa | 0–105 px de 1180 | PASS |
| encuadre | dock dentro de la ventana y sin pisar la barra | visible, debajo de la barra | 1030–1164 px | PASS |
| encuadre | sin desplazamiento horizontal | 0 px | 0 px | PASS |
| encuadre | botones dentro de la ventana | todos | todos | PASS |
| encuadre | tamaño mínimo de los controles (WCAG 2.2 · 24 px) | ≥ 24 × 24 px | mín. 36 px | PASS |
| encuadre | objetivo táctil recomendado (44 px) <br><small>Informativo: 44 px es recomendación de plataforma, no requisito de A-05</small> | ≥ 44 px | 12 de 12 por debajo | NOT_RUN |
| encuadre | modelo completo dentro del área libre (entre barra y dock) <br><small>Informativo: la caja envolvente en perspectiva es mayor que la silueta: se contrasta con la captura y con los centros de malla</small> | ≥ 98 % de la caja envolvente proyectada | 100.0 % | NOT_RUN |
| encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | 1508 de 1508 | 1508 de 1508 (en la ventana 1508) | PASS |
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 35.0 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | DESPIECE 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 448,109 → 808,1018 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 828 px) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 2.00 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 2.02 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 1.67 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 1.94 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 14.0° · cajón abierto | PASS |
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
| retorno | «Volver» tocado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-despiece@590px/2342 → bpdpOpen-despiece@590px/2342 ; bpdpOpen-despiece@590px/2342 → bpdpOpen-despiece@590px/2342 ; bpdpOpen-despiece@590px/2342 → bpdpOpen-despiece@590px/2342 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@590px/2342 → bpdpOpen-despiece@0px/2932 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@590px/2342 → bpdpOpen-despiece@590px/2342 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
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
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 49.3 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | BLUEPRINT 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 1068,68 → 1428,762 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 628 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 4.30 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 4.31 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 2.95 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 2.97 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 15.5° · cajón abierto | PASS |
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
| retorno | «Volver» pulsado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-blueprint@449px/1962 → bpdpOpen-blueprint@449px/1962 ; bpdpOpen-blueprint@449px/1962 → bpdpOpen-blueprint@449px/1962 ; bpdpOpen-blueprint@449px/1962 → bpdpOpen-blueprint@449px/1962 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@449px/1962 → bpdpOpen-blueprint@0px/2411 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-blueprint@449px/1962 → bpdpOpen-blueprint@449px/1962 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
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
| encuadre | centros de malla sin tapar por barra, dock ni leyenda | 1508 de 1508 | 1508 de 1508 | PASS |
| encuadre | modelo legible (ocupa parte útil del área libre) | ≥ 15 % | 33.7 % | PASS |
| encuadre | sin solapes de texto | ninguno | ninguno | PASS |
| idioma | sin texto chino visible | ninguno | ninguno | PASS |
| real/sintético | distintivo de datos reales | PROYECTO RUBIK · DATOS REALES | PROYECTO RUBIK · DATOS REALES | PASS |
| real/sintético | nombre del proyecto activo en la marca | Proyecto de ejemplo | DESPIECE 3D Proyecto de ejemplo | PASS |
| real/sintético | muros del visor = muros no derribados del proyecto | 70 | 70 (muros 70 + cerramientos 0 + particiones 0) | PASS |
| real/sintético | carpinterías del visor = huecos con carpintería del proyecto <br><small>Un hueco sin carpintería (kind «opening») es un vacío en el muro, no una pieza</small> | 20 (22 huecos, 2 sin carpintería) | 20 | PASS |
| real/sintético | sistemas sin datos no se inventan (estructura, cubierta) <br><small>El proyecto de ejemplo no modela pilares ni cubierta</small> | no disponibles o 0 | structure:0 roof:0 roof-structure:0 | PASS |
| paneles | modelo a la vista con el cajón abierto (centros de malla sin tapar) | 1508 de 1508 | 1508 de 1508 | PASS |
| paneles | cajón de capas dentro de la ventana | dentro | 1068,68 → 1428,738 | PASS |
| paneles | capas a la vista en el cajón sin desplazar | ≥ 3 de 6 | 6 de 6 (alto útil 604 px, desplazable) | PASS |
| paneles | estado del botón Capas | aria-pressed=true | aria-pressed=true | PASS |
| paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | los tres | Capas true · Volver true · ✕ true | PASS |
| paneles | sin solapes de texto con el cajón abierto | ninguno | ninguno | PASS |
| capas | ocultar «Muros» | estado oculto y la imagen cambia (> 0,5 %) | visible=false · 7.23 % distinto | PASS |
| capas | ocultar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 7.25 % distinto | PASS |
| capas | volver a mostrar «Muros» | mismo estado e imagen que al abrir (< 0,5 %) | estado igual · 0.00 % distinto | PASS |
| capas | aislar «Muros» | aislado walls y la imagen cambia (> 0,5 %) | walls · 5.90 % distinto | PASS |
| capas | aislar «Muros» se nota en pantalla con el cajón abierto | la pantalla cambia (> 0,5 %) | 6.11 % distinto | PASS |
| capas | quitar el aislamiento | ninguno aislado e imagen inicial (< 0,5 %) | ninguno · 0.00 % distinto | PASS |
| paneles | modelo manipulable con el cajón abierto (arrastrar sobre él gira la cámara) | el gesto llega al lienzo y gira | llega al lienzo · giro 18.2° · cajón abierto | PASS |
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
| retorno | «Volver» pulsado en sus coordenadas, 3 veces seguidas: mismo foco, posición y desplazamiento | 3/3 | 3/3 · bpdpOpen-despiece@450px/2165 → bpdpOpen-despiece@450px/2165 ; bpdpOpen-despiece@450px/2165 → bpdpOpen-despiece@450px/2165 ; bpdpOpen-despiece@450px/2165 → bpdpOpen-despiece@450px/2165 | PASS |
| retorno | con la tarjeta repintada durante la apertura: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@450px/2165 → bpdpOpen-despiece@0px/2615 | **FAIL** |
| retorno | con Escape: mismo foco, posición y desplazamiento | igual | bpdpOpen-despiece@450px/2165 → bpdpOpen-despiece@450px/2165 | PASS |
| retorno | proyecto intacto tras los ciclos de retorno | 2f755be470b3 | 2f755be470b3 | PASS |
| errores | sin errores de página | 0 | 0 | PASS |
