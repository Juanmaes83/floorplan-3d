# Antes y después · `e43e1cdd` → `b6446f9c`

Generado con `scripts/qa/bpdp-validacion/comparar.cjs`. Filas comparables (misma comprobación en las dos ejecuciones): 294.

| | Antes `e43e1cdd` | Después `b6446f9c` |
|---|---|---|
| PASS | 269 | 276 |
| FAIL | 7 | 0 |
| NOT_RUN | 10 | 10 |
| INFO | 8 | 8 |

## Filas que cambian de estado (7)

| Módulo | Pantalla | Dimensión | Comprobación | Antes | Después |
|---|---|---|---|---|---|
| blueprint | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | FAIL · 1470 de 1508 (en la ventana 1508) | PASS · 1508 de 1508 (en la ventana 1508) |
| blueprint | movil-vertical-390x844 | capas | ocultar «Muros» | FAIL · visible=false · 0.14 % distinto | PASS · visible=false · 3.89 % distinto |
| blueprint | movil-vertical-390x844 | capas | aislar «Muros» | FAIL · walls · 0.08 % distinto | PASS · walls · 2.17 % distinto |
| despiece | movil-vertical-390x844 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | FAIL · 1480 de 1508 (en la ventana 1480) | PASS · 1508 de 1508 (en la ventana 1508) |
| despiece | movil-vertical-390x844 | capas | ocultar «Muros» | FAIL · visible=false · 0.46 % distinto | PASS · visible=false · 4.58 % distinto |
| despiece | movil-horizontal-844x390 | encuadre | centros de malla dentro del área libre (ni cortados por el borde ni bajo la barra o el dock) | FAIL · 528 de 1508 (en la ventana 1508) | PASS · 1508 de 1508 (en la ventana 1508) |
| despiece | movil-horizontal-844x390 | paneles | capas a la vista en el cajón sin desplazar | FAIL · 2 de 6 (alto útil 147 px, desplazable) | PASS · 3 de 6 (alto útil 147 px, desplazable) |

## Siguen en FAIL después (0)

Ninguna.

## Sin pareja

Solo después: 40. Solo antes, en pruebas repetidas: 0.
