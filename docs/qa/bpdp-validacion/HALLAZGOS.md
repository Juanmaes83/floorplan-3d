# Hallazgos · Blueprint 3D y Despiece 3D

**Ensayo sobre `0cb5c683bf2e3f8ca587f22ab688a5159b9d1756`. No es la aceptación visual.** Entorno: Chromium 153.0.8010.12 (Playwright, SwiftShader por CPU) en Linux, Node 22.23.5. Las 18 filas FAIL de la [matriz](ensayo/0cb5c683/MATRIZ.md) se reparten así:

- 17 filas corresponden a 4 hallazgos del producto (BD-01 a BD-04);
- 1 fila es un falso positivo de la prueba (BD-A1).

En la matriz, cada comprobación conserva el veredicto automático; esta clasificación es aparte. Ningún hallazgo se ha corregido en el producto: este corte solo valida.

- **Severidad:** alta, media o baja.
- **Estado:** abierto (a decidir con Codex y el propietario).

## Resumen

| ID | Pantallas | Resumen | Filas FAIL | Severidad |
|---|---|---|---|---|
| [BD-01](#bd-01) | Móvil horizontal y tableta · ambos módulos | La barra superior se sale de la ventana: «Volver» (y en Despiece «Vídeo» y «Lámina») quedan fuera de alcance | 4 | Alta |
| [BD-02](#bd-02) | Móvil horizontal y tableta · ambos módulos | Con el cajón de capas abierto, «Volver» no se puede pulsar | 4 | Media |
| [BD-03](#bd-03) | Móvil vertical · ambos módulos | El cajón de capas y los paneles de modo tapan el modelo; ocultar o aislar una capa apenas se ve, y parte del modelo queda bajo la barra o el dock | 5 | Media |
| [BD-04](#bd-04) | Móvil horizontal · Despiece (y el cajón de Blueprint) | El modelo ocupa el 7,5 % del área libre y queda bajo el panel «Separar»; el cajón de capas mide 28 px y no muestra ninguna capa | 4 | Alta en Despiece |
| [BD-A1](#bd-a1) | Móvil horizontal · Despiece | «Volver a mostrar Muros» difiere un 0,61 % de la imagen inicial | 1 | Falso positivo de la prueba |

Lo que **sí** se cumple en las cuatro pantallas y en los dos módulos:

- el componente real frente al sintético: el distintivo de datos reales, 70 muros, 20 carpinterías y ningún sistema inventado;
- la lámina PNG A3 a 200 ppp con la revisión del proyecto abierto;
- el retorno a Entregar con el foco, la posición y el desplazamiento de partida;
- ni texto chino ni errores de página;
- en escritorio, todo.

## BD-01

| Campo | Valor |
|---|---|
| Pantallas | Blueprint: móvil horizontal 844 × 390 («Volver»), tableta 820 × 1180 («Lámina», «Volver»). Despiece: móvil horizontal y tableta («Vídeo», «Lámina», «Volver») |
| Esperado | Todos los botones de la barra superior dentro de la ventana y pulsables sin desplazar nada |
| Real | La barra no se pliega: los últimos botones quedan a la derecha del borde. No hay desplazamiento horizontal de página que permita alcanzarlos |
| Impacto | En un teléfono apaisado o en una tableta, la salida a Entregar («Volver») no está a la vista. En Despiece, tampoco el vídeo ni la lámina |
| Evidencia | [Despiece, móvil horizontal](ensayo/0cb5c683/movil-horizontal-844x390/despiece-01-abierto.png) · [Blueprint, tableta](ensayo/0cb5c683/tableta-820x1180/blueprint-01-abierto.png) · [Despiece, tableta](ensayo/0cb5c683/tableta-820x1180/despiece-01-abierto.png) |
| Ubicación probable | `bpdp/runtime/*`, región `.top`: la fila de acciones no envuelve ni pasa a un menú por debajo de cierto ancho |
| Estado | Abierto |

## BD-02

| Campo | Valor |
|---|---|
| Pantallas | Móvil horizontal y tableta, ambos módulos |
| Esperado | Con el cajón de capas abierto siguen pulsables «Capas», «Volver» y «✕» (comprobado con `elementFromPoint` en el centro de cada uno) |
| Real | «Capas» y «✕» sí; «Volver» no: queda fuera de la ventana (BD-01) o bajo el cajón |
| Impacto | Para salir hay que cerrar antes el cajón. No bloquea, pero rompe el retorno directo que sí funciona en móvil vertical y escritorio |
| Evidencia | `*-02-capas.png` de [móvil horizontal](ensayo/0cb5c683/movil-horizontal-844x390/) y [tableta](ensayo/0cb5c683/tableta-820x1180/) |
| Estado | Abierto. Probablemente se resuelve junto con BD-01 |

## BD-03

| Campo | Valor |
|---|---|
| Pantallas | Móvil vertical 390 × 844, ambos módulos |
| Esperado | Al ocultar o aislar «Muros», el cambio se ve en el modelo (más de un 0,5 % de la imagen del lienzo cambia) y el modelo queda dentro del área libre |
| Real | El estado de la capa cambia (`visible=false`, `isolate=walls`), pero la imagen apenas cambia: el 0,14 % al ocultar en Blueprint y el 0,08 % al aislar; el 0,46 % al ocultar en Despiece. El cajón de capas y los dos paneles de modo cubren casi todo el modelo. Además, 38 de 1508 centros de malla de Blueprint y 28 de Despiece quedan bajo la barra, bajo el dock o fuera de la ventana |
| Impacto | En un teléfono vertical no se ve el efecto de lo que se toca en el cajón: hay que cerrarlo para comprobarlo |
| Evidencia | [Comparación, Blueprint: antes y después de ocultar Muros](hallazgos/BD-03-blueprint-vertical-capas-tapan-modelo.png) · [lienzo inicial](ensayo/0cb5c683/movil-vertical-390x844/blueprint-lienzo-0-inicial.png) y [con la capa oculta](ensayo/0cb5c683/movil-vertical-390x844/blueprint-lienzo-1-oculta.png) |
| Estado | Abierto. No es un fallo de las capas: es la composición de los paneles en vertical |

## BD-04

| Campo | Valor |
|---|---|
| Pantallas | Móvil horizontal 844 × 390: Despiece (encuadre y cajón) y Blueprint (cajón) |
| Esperado | El modelo ocupa una parte útil del área libre y la mayoría de sus mallas quedan dentro de ella. Las seis capas están a la vista en el cajón sin desplazarlo |
| Real | En Despiece, el modelo ocupa el 7,5 % del área libre y solo 528 de 1508 centros de malla quedan dentro: el panel «Separar» lo tapa. El cajón de capas tiene 28 px de alto útil y no muestra ninguna capa. En Blueprint, el cajón muestra 2 de 6 capas (134 px) |
| Impacto | En un teléfono apaisado, Despiece no se puede usar: el modelo es una miniatura tapada y las capas no se ven |
| Evidencia | [Despiece abierto](ensayo/0cb5c683/movil-horizontal-844x390/despiece-01-abierto.png) · [Despiece con el cajón](ensayo/0cb5c683/movil-horizontal-844x390/despiece-02-capas.png) · [Blueprint con el cajón](ensayo/0cb5c683/movil-horizontal-844x390/blueprint-02-capas.png) |
| Estado | Abierto |

## BD-A1

| Campo | Valor |
|---|---|
| Fila | Despiece · móvil horizontal · capas · «volver a mostrar Muros»: 0,61 % distinto de la imagen inicial |
| Causa | La captura del lienzo incluye lo que hay encima, y el cajón de capas (28 px, BD-04) se desplazó hasta la fila de Muros entre las dos capturas. El modelo es el mismo en las dos imágenes |
| Evidencia | [Comparación: imagen inicial y después de volver a mostrar](hallazgos/BD-arnes-despiece-horizontal-cajon-desplazado.png) |
| Clasificación | **Falso positivo de la prueba.** Su síntoma real ya está en BD-04. Esto explica también el 0,42 % de «quitar el aislamiento», que no llega al umbral |
| Corrección prevista | En el próximo ensayo, medir las capas con los paneles ocultos durante la captura y mantener aparte la comprobación de oclusión (BD-03), para que no se pierda |
