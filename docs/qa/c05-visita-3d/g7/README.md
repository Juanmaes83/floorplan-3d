# C-05 · G7 · evidencia

Chromium 1234 (Chrome for Testing 151.0.7922.34), Playwright 1.62.1, `RENDER_TIME_SCALE=3`, táctil emulado (CDP) en headless con SwiftShader.

| Archivo | Qué es |
|---|---|
| `g7-casos-f6a2a4d9.tap` | Los 4 casos G7 de `tests/c05-visita-movil.browser.test.cjs` con el producto de `f6a2a4d9`: **0/4** (los cuatro fallan por el defecto, ver el error de cada uno) |
| `g7-casos-corregido.tap` | Los mismos 4 casos con la corrección: **4/4** |
| `c05-visita-movil-completa-corregido.tap` | La suite completa con la corrección: **8/8** (los 4 casos previos de C-05 y los 4 del G7) |
| `regresion-dirigida.txt` | Regresión dirigida con la corrección: unitarias de la entrega y 11 suites de navegador (visita, recorrido, NAV-3D, vista previa, idioma visible, comparativas), todo en verde |
| `g7b-sin-click-befac45b.tap` | 2.ª revisión: los 2 casos nuevos (toque sin click sintetizado; teclado) con el producto de `befac45b`: **0/2** (el toque deja la portada abierta, como en Windows) |
| `g7b-sin-click-corregido.tap` | La suite completa con la corrección final (incluidos los 2 casos nuevos y los casos que detectaron el clic fantasma): **10/10** |
| `regresion-dirigida-2.txt` | Regresión dirigida del SHA final (suite móvil completa, escritorio, recorrido, entrega, idioma visible y `share-link`) |
| `observacion-modes3d-tarjeta-f6a2a4d9.png` | Observación previa a este corte (ver el README del expediente): con la tarjeta de entrada abierta se ve `#modes3d` del editor |

El contrato de identidad (`tests/client-delivery-core.test.cjs`) da 9/10 con el núcleo de `f6a2a4d9` (`D.identity is not a function`) y 10/10 con la corrección.
