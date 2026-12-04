# Diagnóstico de C2-C en CI · `eb1807eb`

**Estado: causa de C2-C CONFIRMADA en la CI instrumentada de `e5cac6d4`: la exportación avanza sin errores, pero más despacio que la espera fija de 1500 s. Corrección solo en la prueba, con el presupuesto de C1-C (ver «Resultado de la CI instrumentada»).** El fallo no se reproduce en local. No se cambia el producto ni se amplía la espera de la prueba sin evidencia de la causa. El SHA `eb1807eb7e73ba8ac01932cb711ad2057e6b719b` (árbol `2ae9ec35d4f1f4667c25113b67ab209cf9bcd6ea`, base `0cb5c683`) se conserva en #342 para un reintento dirigido.

Esta rama de evidencia tiene el mismo código de producto y las mismas pruebas que `eb1807eb`: `git diff eb1807eb HEAD -- js tests index.html css bpdp` está vacío.

## Qué falló en CI

| Dato | Valor |
|---|---|
| Trabajo | [`historical (render-estancia)`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47216489868/job/144648515744) · Chromium 1234 (Chrome for Testing 151.0.7922.34) · `RENDER_TIME_SCALE=3` |
| Resultado | 7/8. C2-C `not ok` a los 1574 s ([TAP publicado](https://github.com/Juanmaes83/floorplan-3d/blob/7a494ea72710a7cecd0ef2580c7042e5f68956b8/docs/qa/mvp-piloto/ci-342-eb1807eb-render-estancia.tap#L12-L27)) |
| Síntoma | `locator.waitFor: Timeout 1500000ms exceeded`, esperando `#tourVideoPreview`, en la [línea 183 de la prueba](https://github.com/Juanmaes83/floorplan-3d/blob/eb1807eb7e73ba8ac01932cb711ad2057e6b719b/tests/c2-render-estancia.browser.test.cjs#L179-L185), después de pulsar «Grabar recorrido» en modo cinematográfico |
| No registrado por CI | `#tourVideoStatus`, la fase de la exportación, los errores de página y los del codificador. El TAP solo guarda la aserción |

En el mismo run, `contract` se canceló al llegar a su límite de 45 minutos sin ningún fallo: 266 pruebas en verde hasta el corte. En `master` (`0cb5c683`), el mismo trabajo tardó 35,5 minutos.

## Intento 2 en CI (mismo SHA)

Codex relanzó el run [47216489868](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47216489868) sobre `eb1807eb`, sin cambios.

| Trabajo | Resultado |
|---|---|
| [`contract`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47216489868/job/144892076621) | **success**: esta vez terminó dentro de su límite |
| [`historical (render-estancia)`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47216489868/job/144892080071) | **failure**: `RED tests/c2-render-estancia.browser.test.cjs # pass 6 # fail 1` |

TAP publicado por Codex: [`ci-342-eb1807eb-render-estancia-intento-2.tap`](https://github.com/Juanmaes83/floorplan-3d/blob/e48c605ad580c14283c8f0c93e63074eb30bcff2/docs/qa/mvp-piloto/ci-342-eb1807eb-render-estancia-intento-2.tap). Suite en 2836 s.

| Prueba | Intento 1 (s) | Intento 2 (s) | Intento 2 |
|---|---|---|---|
| C2-A | 173,4 | 171,9 | ok |
| C2-B | 31,4 | 32,0 | ok |
| **C2-C** | 1574,1 | **1574,6** | **not ok**: `locator.waitFor: Timeout 1500000ms exceeded`, otra vez sin reproductor |
| C2-D · misma ID | 28,3 | 28,6 | ok |
| C2-D · IDs distintas | 27,3 | 28,0 | ok |
| C2-E | 2,1 | 2,3 | ok |
| **C2-F** | 105,8 | **900,0** | **not ok**: `test timed out after 900000ms` (plazo de la prueba; el TAP no dice en qué paso) |
| C2-G | 98,2 | 98,8 | ok |

Lectura:
- **C2-C repite el mismo síntoma con el mismo tiempo**, 1574 s, en dos runners distintos. Las demás pruebas tardan casi lo mismo en los dos intentos. Eso hace menos probable la hipótesis 1, un runner puntualmente lento, y más probables la 2 o la 3: la exportación no termina o vuelve al inicio con un error en Chromium 1234 sobre Linux.
- **C2-F es nueva**: pasó en 106 s en el intento 1 y ahora agota sus 900 s. Corre después de C2-C en el mismo navegador, con otro contexto.
- Antes de ver este TAP se anotó aquí, a partir solo de la duración, que C2-C habría agotado su plazo de prueba de 2400 s. **Era incorrecto**: C2-C falló otra vez en la espera de 1500 s del reproductor, y la diferencia de duración la explica C2-F.

**Instrumentación para el próximo intento.** La prueba ya registra el último paso, el estado del grabador y los errores: ver «Instrumentación» más abajo y la rama de #342.

**Qué hace falta para cerrar la causa**, según el relevo:

1. ~~Publicar el TAP del intento 2~~ (hecho por Codex, enlace arriba).
2. Ejecutar `c2c-grabacion.cjs` en Linux con Chromium 1234 (paso 2 del reintento dirigido, más abajo) para medir el ritmo real de la exportación y descartar la segunda codificación y el error de exportación.

## Ejecución local sobre el mismo código

Linux, 4 vCPU Xeon a 2,3 GHz, Chromium 153.0.8010.12 (Playwright 1243) con SwiftShader.

**Suite completa:** 8/8 en 854 s ([TAP](render-estancia-local-eb1807eb.tap)).

| Prueba | CI (s) | Local (s) | CI / local |
|---|---|---|---|
| C2-A | 173,4 | 82,7 | 2,10 |
| C2-B | 31,4 | 19,0 | 1,66 |
| **C2-C** | **1574,1 (plazo agotado)** | **601,2 (PASS)** | — |
| C2-D · misma ID | 28,3 | 21,6 | 1,31 |
| C2-D · IDs distintas | 27,3 | 21,1 | 1,29 |
| C2-E | 2,1 | 2,3 | 0,93 |
| C2-F | 105,8 | 52,5 | 2,01 |
| C2-G | 98,2 | 53,6 | 1,83 |

**Diagnóstico aislado de C2-C:** el mismo camino que la prueba hasta el reproductor, con `#tourVideoStatus` muestreado cada 10 s. Script: [`c2c-grabacion.cjs`](c2c-grabacion.cjs) · datos: [`c2c-grabacion-local-eb1807eb.json`](c2c-grabacion-local-eb1807eb.json).

| Dato | Valor local |
|---|---|
| Codificador | H.264 disponible: `avc1.42001f`, `4d001f` y `64001f` admitidos |
| Exportación | 827 fotogramas a 30 fps (27,57 s de vídeo) en **559 s**, 0,68 s por fotograma |
| Fases de `#tourVideoStatus` | «Del plano a la vivienda» desde 14 s → «Entrar en Dormitorio principal» a los 106 s → «Dormitorio principal» a los 168 s → «Salón» a los 178 s → reproductor a los 576 s |
| Tamaño | 2,88 MB, por debajo del límite del enlace (4,19 MB): **sin segunda codificación** («Ajustando el tamaño para el enlace») |
| Errores | Ninguno de página ni del codificador. Solo el aviso de rendimiento de WebGL «GPU stall due to ReadPixels», que se repite cuatro veces antes de grabar |
| Resultado | Reproductor visible a los 576 s, con 5 capítulos |

Codex obtuvo además PASS en C2-C aislado en Windows con Chromium 1234 sobre el mismo SHA, en 25,6 s.

## Qué se puede afirmar y qué no

- **No hay un fallo funcional reproducido.** El mismo código exporta el vídeo y pasa C2-C en Linux con SwiftShader (Chromium 153) y en Windows (Chromium 1234).
- **Para agotar el plazo**, la exportación en CI habría necesitado más de 1500 s, es decir, al menos 2,7 veces el tiempo local. En las demás pruebas del mismo trabajo, CI fue entre 0,9 y 2,1 veces más lento. El mismo run agotó además el límite de `contract`. Es compatible con un runner especialmente lento, pero no lo demuestra.
- **Hipótesis abiertas**, que el TAP de CI no permite distinguir:
  1. **Lentitud del runner** en la exportación (dibujo por CPU, lectura de píxeles y codificación).
  2. **Segunda codificación por tamaño con Chrome 151**: si su codificador superara los 4,19 MB, la exportación se repetiría entera. Localmente no ocurre con Chrome 153.
  3. **Error de exportación que devuelve el diálogo al inicio**: la prueba seguiría esperando el reproductor hasta el plazo. El mensaje quedaría en `#tourVideoStatus`, que CI no registra.
- **NOT_RUN aquí:** el diagnóstico con Chromium 1234 en Linux. Este entorno solo tiene Chromium 1243 y no se instala otro.

## Reintento dirigido (para Codex)

1. Volver a ejecutar sobre `eb1807eb` el trabajo [`historical (render-estancia)`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47216489868/job/144648515744) y, si se quiere el `contract` completo, [`contract`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47216489868/job/144647378066), sin cambiar el SHA.
2. Si C2-C vuelve a fallar, ejecutar el diagnóstico en el mismo tipo de runner o en Linux con Chromium 1234. Copiar antes el script en el árbol de `eb1807eb`:

   ```bash
   CHROME=<ruta de chromium-1234>/chrome-linux64/chrome node docs/qa/c2-render/diagnostico/c2c-grabacion.cjs c2c-ci.json
   ```

   Distingue las tres hipótesis:
   - la exportación avanza despacio pero avanza;
   - aparece «Ajustando el tamaño para el enlace»;
   - el diálogo vuelve al inicio con el mensaje de error.

   También registra los errores de página y de consola.
3. Solo con esa evidencia se decide la corrección: ajustar la espera al ritmo medido, evitar la segunda codificación o corregir el error. Ninguna se aplica antes.

## Instrumentación para el próximo intento (`e5cac6d4`)

Commit [`e5cac6d4ea3f927dfad1688474c21c8dae0b1a05`](https://github.com/Juanmaes83/floorplan-3d/commit/e5cac6d4ea3f927dfad1688474c21c8dae0b1a05) en la rama de #342 (`claude/c2-render-por-estancia`), sobre `eb1807eb`. Solo cambia `tests/c2-render-estancia.browser.test.cjs`. **No cambia el producto ni ninguna espera:**
- la espera del reproductor sigue en 1500 s;
- C2-C mantiene su plazo de 2400 s y C2-F el de 900 s.

C2-C y C2-F registran ahora:

- **Cada paso** de la prueba, con los segundos desde su inicio. Por ejemplo: «grabar el vídeo cinematográfico (espera del reproductor)» o «2 · cambiar la revisión y soltar la respuesta».
- **Una muestra cada 30 s** (`C2_DIAG_MS`):
  - grabador: texto de `#tourVideoStatus` (porcentaje y fase de la exportación, o el mensaje de error si el diálogo vuelve al inicio), `FloorPlanPresentationFilm.busy`, si el diálogo está grabando, al inicio o con el reproductor, y el resultado (fotogramas, bytes, tiempo de exportación);
  - Render (`open`, `busy`, `restoring`, modo, origen, tarjeta elegida, aviso de vista obsoleta);
  - IA simulada (estado y resultados);
  - diálogos abiertos y visibilidad de la página.

  Si la página no responde en 5 s, la muestra lo dice.
- **Avisos y errores** de consola, errores de página y un posible cierre inesperado de la página. Los del codificador y del grabador (`presentation-film`, `VideoEncoder`, `tour-video`) salen en el acto.
- **Al terminar, falle o no**, también cuando se agota el plazo: el último paso, el estado final y el recuento de errores como diagnósticos del TAP. Todo queda además en `qa-results/historical/c2-diagnostico-C2-C.json` y `…-C2-F.json` (`C2_DIAG_DIR`), dentro del artefacto que CI ya sube.

### Comprobado en local (Linux, Chromium 153, SwiftShader)

| Ejecución | Resultado |
|---|---|
| C2-C y C2-F reales ([TAP](e5cac6d4/local/c2c-c2f-local.tap), [JSON](e5cac6d4/local/)) | **PASS 2/2**. C2-C en 698 s: exportación de 827 fotogramas en 642 s, 2,90 MB, sin segunda codificación ni errores. C2-F en 62 s |
| Fallos forzados en una copia temporal: espera del reproductor de 60 s y plazo de C2-F de 30 s ([TAP](e5cac6d4/forzado/c2c-c2f-forzado.tap), [JSON](e5cac6d4/forzado/)) | C2-C deja «último paso: grabar el vídeo cinematográfico… · 94 s» y su estado: «Exportando 13 % · Del plano a la vivienda», grabador ocupado. C2-F, con el plazo agotado, deja «último paso: actualizar la vista a la revisión vigente · 30 s» y su estado: Render abierto y ocupado. Las dos indican 0 errores |
| Guarda de cobertura (`check-browser-test-coverage.cjs`) | 0 sin cubrir |

La copia forzada no se publica: solo cambia esos dos plazos.

### Qué leer en el próximo intento

- **C2-C:**
  - si el porcentaje avanza pero no llega, es la hipótesis 1, lentitud; el ritmo sale de las muestras;
  - si aparece «Ajustando el tamaño para el enlace», es la hipótesis 2;
  - si el diálogo vuelve al inicio con un mensaje, es la hipótesis 3, con el error del codificador en la consola;
  - si las muestras dicen «la página no respondió», el hilo principal está bloqueado.
- **C2-F:** el último paso dice qué espera se agotó: la captura (`idle`), un mensaje de estado de la IA o la actualización de la vista. Las muestras indican si Render seguía ocupado.

## Resultado de la CI instrumentada (`e5cac6d4`)

[Run 47300217239](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47300217239), [`historical (render-estancia)`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47300217239/job/144930049235): 7 de 8 en verde. El artefacto completo está en [`e5cac6d4/ci/`](e5cac6d4/ci/): TAP, resumen y los dos JSON.

**C2-C** falló otra vez en la espera de 1500 s del reproductor, a los 1579 s. Ahora se sabe en qué estado:

| Dato | CI |
|---|---|
| Último paso | «grabar el vídeo cinematográfico (espera del reproductor)» |
| Estado final | «Exportando 76 % · Salón», grabador ocupado, sin reproductor ni vuelta al inicio |
| Avance (desde «Grabar») | 20 % a 233 s · 52 % a ~500 s · 60 % a 863 s · 67 % a 1163 s · 75 % a 1463 s. Lineal, sin paradas |
| Segunda codificación | No: nunca aparece «Ajustando el tamaño para el enlace» |
| Errores | 0 de página y 0 de consola, tampoco del codificador |
| Página | respondió a las 52 muestras |

Con eso se descartan las hipótesis 2 (segunda codificación) y 3 (error de exportación). **Queda la hipótesis 1: la exportación es lenta en el runner y no cabe en la espera fija.**

**C2-F** pasó en 109 s. El agotamiento de 900 s del intento 2, anterior a la instrumentación, no se ha repetido. La instrumentación sigue activa por si reaparece.

**El mismo vídeo en el mismo run.** C1-C (`historical (video-cine)`, [TAP](e5cac6d4/ci/ci-video-cine-c1.tap)) exporta el mismo recorrido: modo cinematográfico, Dormitorio principal y Salón, 1440 × 900, 827 fotogramas. Lo hizo en **1274 s** y pasó, porque espera con `budget(840000)` = 2520 s, el presupuesto escalado por `RENDER_TIME_SCALE` que el propietario aprobó para CI el 17/11/2026 (`tests/helpers/render-budget.cjs`). C2-C usaba una espera fija sin escalar.

| Avance | C1-C en CI (s) | C2-C en CI (s) | C2-C / C1-C |
|---|---|---|---|
| 20 % | 183 | 233 | 1,27 |
| 52 % | 399 | ~500 | 1,25 |
| 76 % | 1096 | 1508 | 1,38 |
| Archivo | 1274 | — (≈ 1750-1850 por proyección) | — |

**¿Ralentiza la exportación el paso previo por Render de C2-C?** Se midió en local, misma máquina y mismo código, con [`c2c-grabacion.cjs`](c2c-grabacion.cjs) y `C2C_CON_RENDER=1` ([datos](ab-render/)):

| Variante | Exportación | Fotogramas | Segunda codificación | Antes de grabar |
|---|---|---|---|---|
| Sin Render | 641,8 s | 827 | no | 88 rAF/s, 1 contexto WebGL en el documento |
| Con Render (abrir, Escape, dos paradas) | 647,7 s (+0,9 %) | 827 | no | 71 rAF/s, 1 contexto WebGL en el documento |

No hay coste residual de Render. La diferencia entre C2-C y C1-C en CI se debe al runner: son trabajos distintos en máquinas distintas.

### Corrección (solo en la prueba, en la rama de #342)

C2-C pasa a usar el mismo presupuesto que C1-C para el mismo vídeo:
- **espera del reproductor:** `budget(840000)`, 2520 s en CI y 840 s en local;
- **plazo de la prueba:** `budget(1000000)`, 3000 s en CI y 1000 s en local.

No cambia ninguna aserción, paso ni el producto.

Presupuesto del trabajo: con la exportación proyectada, de unos 1800 s, la suite tarda unos 2400 s. En el peor caso, con la espera agotada, se queda por debajo del límite por archivo de 3300 s y de los 60 minutos del trabajo.

Commit [`8b46572c78a4937a3c9423086cb06943cc520462`](https://github.com/Juanmaes83/floorplan-3d/commit/8b46572c78a4937a3c9423086cb06943cc520462) (árbol `c4e6d1e0af427b0eea17c492440339db6470af64`), en la rama de #342 sobre `e5cac6d4`.
- **Suite local:** **8/8 PASS** en 985 s; C2-C en 698 s ([TAP](8b46572c/suite-local.tap)).
- **Guarda de cobertura:** 0 sin cubrir.
- **CI:** **8/8 PASS**; ver la sección siguiente.

## Resultado en CI de `8b46572c` (04/12/2026)

Run [47313628263](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47313628263), job `historical (render-estancia)` ([144975303971](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47313628263/job/144975303971)), Linux, `RENDER_TIME_SCALE=3`. Artefacto `historical-render-estancia-8b46572c…` copiado en [`8b46572c/ci/`](8b46572c/ci/): [TAP](8b46572c/ci/c2-render-estancia.browser.test.cjs.tap), [diagnóstico C2-C](8b46572c/ci/c2-diagnostico-C2-C.json), [diagnóstico C2-F](8b46572c/ci/c2-diagnostico-C2-F.json) y [resumen](8b46572c/ci/summary-render-estancia.txt).

**render-estancia: PASS, 8/8** en 2881 s. En el mismo run también pasan `contract`, `guard`, `nav3d-empezar-aqui` y el resto de fragmentos históricos.

| Prueba | Resultado | Duración |
|---|---|---|
| C2-A | ok | 204 s |
| C2-B | ok | 39 s |
| **C2-C** | **ok** | **2319 s** |
| C2-D (×2) | ok | 33 s y 33 s |
| C2-E | ok | 3 s |
| **C2-F** | **ok** | **130 s** |
| C2-G | ok | 119 s |

**C2-C grabó el MP4.** El estado final del grabador registra 827 fotogramas, 30 fps, 27 567 ms y 2 846 205 bytes, con `grabando=false`, `filmOcupado=false` y el reproductor visible. La exportación tardó 2164 s. El diagnóstico muestra el avance de «Exportando 0 %» a «Revisa el vídeo antes de descargarlo» sin errores ni mensajes de consola.

**C2-C completó el recorrido desde el capítulo.** Los pasos registrados, con su segundo, son:
- 2253 s: reproductor visible;
- capítulo Dormitorio principal;
- Render desde el capítulo;
- 2295 s: Salón (previa, captura y Blender);
- 2313 s: volver al reproductor;
- 2319 s: comprobaciones finales, en verde.

Al final, Render está cerrado con Salón seleccionado y sin obsolescencia, y el diálogo de vídeo sigue abierto.

**C2-F pasó** en 130 s. Su diagnóstico no registra errores y termina en «comprobaciones finales».

### Riesgo que queda: los márgenes son estrechos

La exportación real (2164 s) superó la proyección (~1800 s).

| Límite | Usado | Margen |
|---|---|---|
| Espera del reproductor, 2520 s | 2253 s | 267 s (11 %) |
| Plazo de C2-C, 3000 s | 2319 s | 681 s |
| Límite por archivo, 3300 s | 2881 s | 419 s |
| Trabajo de 60 min | 48,7 min | 11 min |

Si el runner es un 12 % más lento, la espera del reproductor se agota. No es un rojo y no se cambia nada sin decisión. Si vuelve a ocurrir, la opción de menor alcance es separar C2-C en su propio fragmento de `regression-partitions.json`. Se decide con Codex, que lleva la integración.
