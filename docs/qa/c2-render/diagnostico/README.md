# Diagnóstico de C2-C en CI · `eb1807eb`

**Estado: causa del rojo de CI PENDIENTE. C2-C ha fallado en los dos intentos sobre el mismo SHA (ver «Intento 2 en CI»).** El fallo no se reproduce en local. No se cambia el producto ni se amplía la espera de la prueba sin evidencia de la causa. El SHA `eb1807eb7e73ba8ac01932cb711ad2057e6b719b` (árbol `2ae9ec35d4f1f4667c25113b67ab209cf9bcd6ea`, base `0cb5c683`) se conserva en #342 para un reintento dirigido.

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

Datos del registro del trabajo (`ubuntu-latest`, runner «GitHub Actions 1000049684», Chromium 1234, `RENDER_TIME_SCALE=3`):

- El paso de la suite duró de 07:24:41 a 08:11:58 UTC: **2837 s**, frente a unos 2040 s en el intento 1. No llegó al límite del paso (`timeout 3300`).
- De las 8 pruebas, el resumen solo cuenta 7: 6 en verde y 1 en rojo. La octava no aparece como superada ni como fallida, probablemente cancelada. El resumen solo extrae las líneas `# pass` y `# fail` del TAP.
- El TAP del intento 2 está en el artefacto [15821023528](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47216489868/artifacts/15821023528), de 1492 bytes. No se puede descargar desde este entorno: el proxy bloquea el almacenamiento de artefactos. Por eso **no está confirmado qué prueba falló ni con qué mensaje**.

**Inferencia, no confirmada:** en el intento 1, las siete pruebas distintas de C2-C sumaron unos 466 s en CI. Si este intento tardó algo parecido, a C2-C le quedan unos 2370 s, muy cerca de su plazo de prueba de 2400 s (línea 160) y por encima de la espera de 1500 s del reproductor (línea 183).

Una explicación posible:
- el reproductor apareció antes de los 1500 s, es decir, la exportación terminó, aunque cerca del límite;
- después, el resto de C2-C agotó el plazo de la prueba;
- la prueba siguiente, C2-D, quedó cancelada.

Si es así, el síntoma ha cambiado respecto al intento 1, pero sigue siendo de tiempo y no de función. Hace falta el TAP para afirmarlo.

**Qué hace falta para cerrar la causa**, según el relevo:

1. Publicar en el repositorio el TAP del artefacto 15821023528, como se hizo con el del intento 1.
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
