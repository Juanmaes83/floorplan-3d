# Convivencia · Ferrow en Entregar con los accesos piloto de Codex

Prueba de que la candidata Ferrow y `codex/entregar-accesos-piloto` funcionan juntas.

- **No es una candidata de integración.** Es un árbol de prueba, separado de la evidencia de Ferrow.
- La rama de Codex queda a cargo de Codex; aquí no se ha cambiado.
- Sin PR, fusión, activación, Production ni gasto. Los datos son el proyecto de ejemplo de RUBIK, Villa Linde de ejemplo y un emplazamiento sintético.

## Árbol probado

| Qué | Commit (completo) | Árbol |
|---|---|---|
| **Combinación** (rama `claude/ferrow-convivencia-accesos-piloto`) | `4ac381e98a53332d85be650714f1183fb209d514` | `8758032be2b8d8b66a0718d129b0175c12bda02f` |
| Padre 1 · candidata Ferrow (`claude/ferrow-entregar-candidata`) | `942011dac92604e4823ef1213ef0c5e1e75423bf` (código = `ae4c05ee`) | `1c2c9c18d02245f15a8ed00ecee57e0723526784` |
| Padre 2 · Codex (`codex/entregar-accesos-piloto`) | `cfc8a8dc820b147b0bb49f151cd2045e962d7acd` | — |
| Base común | `master@133c3a092af04a69e9b01a1f54c5224fe3e66707` | — |

- La fusión se hizo sin conflictos. Los dos lados solo comparten `index.html` y `tests/regression-partitions.json`, en zonas distintas.
- Codex añade la carga bajo demanda de Gesture Labs, `css/pelicula-efectos.css`, los scripts de películas y `material-tokens-core.js` con `scene-site-core.js` antes de la escena de Blender.
- Codex añade además la partición `pelicula-efectos`.
- Todo lo que figura aquí se midió sobre `4ac381e9`. Este documento va en un commit posterior que solo añade `docs/`.

## Resultado

**Funcionan juntos. No hay ningún fallo exclusivo de la combinación** y no se propone ningún delta.

### CI sobre `4ac381e9`

| Run | Resultado |
|---|---|
| [Consolidation regression · 47457905190](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457905190) | **26/26 trabajos verdes, sin reintentos.** `contract` 2571 s con 86/86 y 271/271. Los 24 shards `historical` (incluido el nuevo `pelicula-efectos`): 62 archivos `ok`, ninguno `RED`. `pelicula-efectos` 135 s, `gesture-labs-v2` 650 s, `ferrow-apertura` 808 s, `ferrow-render-capitulos` 1319 s, `render-estancia` 2693 s, `visita-3d` 341 s ([detalle](ci/ci-47457905190.txt)) |
| [OP-10 Blender scene · 47457963337](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47457963337) | Verde. Núcleo de la escena 28/28 y `scene-export` 8/8 en Chromium, incluido «Cerrar» tras descargar ([detalle](ci/op10-47457963337.txt)) |

### Pruebas locales sobre `4ac381e9` ([`pruebas-4ac381e9/`](pruebas-4ac381e9/resumen.txt))

Chromium 1243 (Playwright, SwiftShader) y Node 22.23.5, un archivo cada vez. **28 de 28 archivos con código 0.**

| Lado | Prueba | Resultado |
|---|---|---|
| Codex · Desde el paisaje y Villa Linde | `pelicula-efectos` (Home y Entregar, escritorio y móvil, ES y EN; «Ver del mapa al 3D», «Preparar con mi proyecto», «Abrir copia del chalet» con dos plantas y el proyecto anterior conservado) | 4/4 |
| Codex · películas | `pelicula-efectos-zip` (ZIP de la revisión, cancelar, cambio de proyecto, aislamiento de Render por estancia) | 1/1 |
| Codex · «Cerrar» de Blender | `scene-export` (exportación de escena y vuelta con «Cerrar» después de descargar) | 8/8 |
| Codex · fichas de Gesture Labs | `gesture-lab` (P11 desde la URL normal, carga bajo demanda, cámara voluntaria) | 19/19 |
| Entregar común | `professional-workspace` (jerarquía y navegación de Entregar) | 17/17 |
| Ferrow A | `ferrow-apertura` | 3/3 |
| Ferrow · capítulos → Render | `ferrow-render-capitulos` (MP4 real con apertura; Dormitorio principal y Salón abren su estancia; vuelta al mismo segundo y a «Preparar entrega») | 1/1 |
| Ferrow B | `proposal-options` · `story-proposal` | 1/1 · 4/4 |
| Ferrow C | `ft3d-8-delivery` (hitos en la entrega al cliente) | 6/6 |
| Render por estancia de master | `c2-render-estancia` (C2-A…C2-F) | 8/8 |
| Visita y Home | `visita-3d-controles` · `c1-home-video-capitulos` | 5/5 · 3/3 |
| Idioma visible | `no-chinese-display` | 7/7 |
| Núcleos de los dos lados | `pelicula-efectos-core` 6, `scene-delivery` 7, `scene-delivery-kit` 7, `scene-site-core` 9, `scene-kit-heads` 1, `material-tokens` 4, `pieza-relevo` 3, `gesture-core` 11, `gesture-core-v2` 14, `proposal-options-core` 7, `story-proposal-core` 7, `construction-delivery-core` 16, `presentation-maqueta-core` 6, guarda de cobertura 1 | Todas en verde |

### Índice de Entregar con las dos ramas ([`sondas/`](sondas/))

- **Sonda del índice** ([script](sondas/sonda-indice-entregar.cjs.txt) · [resultado](sondas/sonda-indice-entregar.txt)). Recorre 1440 × 900 y 390 × 844 (móvil táctil), en ES y en EN.
  - Las fichas P12 (Películas del proyecto), P11 (Presentación con gestos) y P13 (Villa Linde) aparecen tras P1, junto a las fichas de Ferrow.
  - No hay chino visible, ni desbordes, ni errores de página.
- **Capturas** ([script](sondas/sonda-fichas.cjs.txt) · [textos](sondas/sonda-fichas.txt)): [P1 · P12 · P11 · P13 a 1440](capturas/fichas-P12-1440.png) · [a 390](capturas/fichas-P12-390.png) · [P13 y siguientes a 1440](capturas/fichas-P13-1440.png) · [a 390](capturas/fichas-P13-390.png) · índice [ES](capturas/indice-entregar-1440-es.png) · [EN](capturas/indice-entregar-1440-en.png). Revisadas una a una: sin texto en chino.
- **Ancho móvil.** A 390 px, la captura de página completa sale a 742 px de ancho. Lo he medido en los tres árboles con la [sonda de ancho](sondas/sonda-ancho.cjs.txt):
  - `innerWidth` y `scrollWidth` valen 390 en master, en la candidata y en la combinación ([master](sondas/ancho-master.txt) · [candidata](sondas/ancho-cierre.txt) · [combinación](sondas/ancho-conviv.txt)).
  - El único elemento que sobresale es `#fullscreen`, 3 px (393), igual en los tres. Viene de master y no es de la combinación.
  - Los 742 px son cosa de la captura de página completa en móvil emulado.

## Límites

- Chromium (SwiftShader) en Linux. Faltan Safari/iOS, Firefox, Android físicos y la Preview en un móvil físico.
- La validación completa de OP-10 con Blender (bajo demanda, bpy) no se lanzó.
- Materiales 09 (`material-tokens-core.js`) llega aquí por la rama de Codex. Su corte propio es de Claude Code 2 y no se ha revisado en este documento.

## Siguiente acción

Codex decide el orden de integración: Ferrow (`claude/ferrow-entregar-candidata`) y los accesos piloto. Esta rama solo acredita que el resultado combinado funciona. No se integra.
