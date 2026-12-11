# Antes y después · `0cb5c683` → `b6446f9c`

Generado con `scripts/qa/bpdp-validacion/comparar.cjs`. Filas comparables (misma comprobación en las dos ejecuciones): 294.

| | Antes `0cb5c683` | Después `b6446f9c` |
|---|---|---|
| PASS | 260 | 276 |
| FAIL | 18 | 0 |
| NOT_RUN | 8 | 10 |
| INFO | 8 | 8 |

## Filas que cambian de estado (20)

| Módulo | Pantalla | Dimensión | Comprobación | Antes | Después |
|---|---|---|---|---|---|
| blueprint | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | FAIL · 1470 de 1508 (en la ventana 1508) | PASS · 1508 de 1508 (en la ventana 1508) |
| blueprint | movil-vertical-390x844 | capas | ocultar «Muros» | FAIL · visible=false · 0.14 % distinto | PASS · visible=false · 3.89 % distinto |
| blueprint | movil-vertical-390x844 | capas | aislar «Muros» | FAIL · walls · 0.08 % distinto | PASS · walls · 2.17 % distinto |
| despiece | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | FAIL · 1480 de 1508 (en la ventana 1480) | PASS · 1508 de 1508 (en la ventana 1508) |
| despiece | movil-vertical-390x844 | capas | ocultar «Muros» | FAIL · visible=false · 0.46 % distinto | PASS · visible=false · 4.58 % distinto |
| blueprint | movil-horizontal-844x390 | encuadre | botones dentro de la ventana | FAIL · Volver | PASS · todos |
| blueprint | movil-horizontal-844x390 | real/sintético | nombre del proyecto activo en la marca | PASS · BLUEPRINT 3D Proyecto de ejemplo | NOT_RUN · BLUEPRINT 3D |
| blueprint | movil-horizontal-844x390 | paneles | capas a la vista en el cajón sin desplazar | FAIL · 2 de 6 (alto útil 134 px, desplazable) | PASS · 4 de 6 (alto útil 196 px, desplazable) |
| blueprint | movil-horizontal-844x390 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | FAIL · Capas true · Volver false · ✕ true | PASS · Capas true · Volver true · ✕ true |
| despiece | movil-horizontal-844x390 | encuadre | botones dentro de la ventana | FAIL · Vídeo, Lámina, Volver | PASS · todos |
| despiece | movil-horizontal-844x390 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | FAIL · 528 de 1508 (en la ventana 1508) | PASS · 1508 de 1508 (en la ventana 1508) |
| despiece | movil-horizontal-844x390 | encuadre | modelo legible (ocupa parte útil del área libre) | FAIL · 7.5 % | PASS · 17.5 % |
| despiece | movil-horizontal-844x390 | real/sintético | nombre del proyecto activo en la marca | PASS · DESPIECE 3D Proyecto de ejemplo | NOT_RUN · DESPIECE 3D |
| despiece | movil-horizontal-844x390 | paneles | capas a la vista en el cajón sin desplazar | FAIL · 0 de 6 (alto útil 28 px, desplazable) | PASS · 3 de 6 (alto útil 147 px, desplazable) |
| despiece | movil-horizontal-844x390 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | FAIL · Capas true · Volver false · ✕ true | PASS · Capas true · Volver true · ✕ true |
| despiece | movil-horizontal-844x390 | capas | volver a mostrar «Muros» | FAIL · estado igual · 0.61 % distinto | PASS · estado igual · 0.00 % distinto |
| blueprint | tableta-820x1180 | encuadre | botones dentro de la ventana | FAIL · Lámina, Volver | PASS · todos |
| blueprint | tableta-820x1180 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | FAIL · Capas true · Volver false · ✕ true | PASS · Capas true · Volver true · ✕ true |
| despiece | tableta-820x1180 | encuadre | botones dentro de la ventana | FAIL · Vídeo, Lámina, Volver | PASS · todos |
| despiece | tableta-820x1180 | paneles | Capas, Volver y Cerrar siguen pulsables con el cajón abierto | FAIL · Capas true · Volver false · ✕ true | PASS · Capas true · Volver true · ✕ true |

## Siguen en FAIL después (0)

Ninguna.

## Sin pareja

Solo después: 40. Solo antes, en pruebas repetidas: 0.
