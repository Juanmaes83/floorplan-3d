# BD-R1 en Windows · revisión de Codex

**Retorno táctil verificado en Windows con Chromium 151.** El código anterior reproduce el salto de 189 px al forzar el repintado que sustituye el botón durante la apertura. La candidata conserva tarjeta, altura y foco en ambos módulos. La revisión en móvil físico sigue pendiente.

## Código y entorno

- Rama revisada `claude/bpdp-movil-barra` a `85e9809ca1e07e82c5f21844fd247e4efa44e08c`, árbol `5874b2ec58cbcdf0d518a9d5138f56d69fbe2aef`.
- Control anterior `7651252250851814b46ff01a51f859ea41831d76`, con el arnés de BD-R1 y sin la corrección. Candidata de producto `ee918e0697536019173f588ea14a03dd4af897b0`, árbol `ec92c50eefc2a53b0cf1b56c7b615e71202efc6a`.
- Windows, Node 24.14.1, Chromium 151.0.7922.34. Traza y arnés con SwiftShader. `bpdp-routes` con GPU NVIDIA GeForce RTX 5070 Ti y H.264 exigido.
- Revisé el delta de `bpdp/runtime/entregar.js`. Captura el origen antes de `await deps()`, recupera un botón que ya fue reemplazado a través de su ID y evita corregir la altura si falta una medición válida. Así evita la altura espuria del nodo desconectado. [Corrección revisada](https://github.com/Juanmaes83/floorplan-3d/commit/ee918e0697536019173f588ea14a03dd4af897b0)

## Retorno en 844 × 390

| Toque en «Volver» | Antes | Candidata |
|---|---|---|
| Blueprint con repintado forzado | 3/3 reproducen el salto. Botón de 189 a 0 px y desplazamiento de 2740 a 2929. | 3/3 conservan 189 px, desplazamiento 2740 y foco. |
| Blueprint sin repintado forzado | 20/20 conservan posición y foco. | 20/20 conservan posición y foco. |
| Despiece con repintado forzado | — | 3/3 conservan 189 px, desplazamiento 2740 y foco. |

La escritura de 2740 a 2929 viene de `restaurarOrigen`. No reapareció el fallo espontáneo en esta tanda de Windows, por lo que queda sin confirmar qué dispara ese repintado concreto en uso normal. El repintado forzado reprodujo el síntoma exacto y sirve de control para la corrección. [Resumen de los 49 intentos](retorno-resumen.json)

## Regresiones

- **Encuadre y retorno:** 9 pruebas en verde, incluidas las ocho combinaciones de pantalla y módulo y la aserción final que rechaza filas FAIL. El arnés registró **348 PASS, 0 FAIL, 10 NOT_RUN y 8 INFO**. Los cuatro subtests omitidos quedan fuera del filtro `BPDP_VAL_SOLO=encuadre`. [TAP](encuadre-final.tap) · [Ocho retornos con repintado](encuadre-resumen.json)
- **`bpdp-routes`:** 2/2 sobre la candidata. Abrí las dos demos y los dos visores. Se descargaron las dos láminas y se decodificaron completamente los dos MP4. Pasó el caso de edificio de dos plantas con escalera y cierre reversible. [TAP](bpdp-routes.tap)
- **Lectura visual:** en horizontal con Capas abierto, el modelo y los controles principales quedan accesibles. En Despiece, «Volver» ocupa la segunda fila. [Blueprint](blueprint-horizontal-capas.png) · [Despiece](despiece-horizontal-capas.png)

## Composición con master

Compuse localmente la revisión de Claude Code con `master@8203d09b20cf757362a747f5b7ffb4bc3143533f`, donde ya está #342. La fusión de prueba se aplicó sin conflictos y dio el árbol `a95e4956e4f6adb286af013252cd0de98171aea2`. La revisión de espacios del código pasó. Cuatro líneas de los TAP anteriores contienen espacios finales.

**`bpdp-candidate` sobre el árbol compuesto:** 12/12 en 363 s con Chromium 151 y SwiftShader. Pasaron el retorno exacto desde ambos módulos y Escape por pasos, el vídeo firmado descargado con los mismos bytes que la previsualización, la vigencia, la firma y las láminas y vídeos del catálogo, incluida su cancelación. La matriz y el control comparativo se ejecutaron por separado sobre el SHA de producto indicado arriba. [TAP de la composición](bpdp-candidate-composicion.tap)

## Repetición y límites

- Ejecuté la traza publicada desde el commit de evidencia sobre los dos árboles de producto. Para el segundo intento de la traza añadí localmente una espera de visibilidad y una nueva lectura de las coordenadas del botón. El primer intento con la candidata había encontrado `boundingBox() === null` antes de enviar el toque. El ajuste solo afecta a cómo la sonda local encuentra el botón. El arnés de regresión quedó intacto.
- En PowerShell el primer arranque del arnés encontró `spawnSync python3 ENOENT`. Repetí con un entorno local que expone `python3.exe` y Pillow en `PATH`. El comando acreditado fue `node --test --test-concurrency=1 scripts/qa/bpdp-validacion/validar.cjs` con `CHROME` apuntando a Chromium 151 y `BPDP_VAL_SOLO=encuadre`.
- Para `bpdp-routes`, serví la candidata mediante `python -m http.server 43987 --bind 127.0.0.1`, en el puerto del test. Ejecuté `node --test --test-concurrency=1 tests/bpdp-routes.browser.test.cjs` con `BPDP_REQUIRE_H264=1` y el mismo ejecutable Chromium.
- **Pendiente para G7:** teléfono físico y CI sobre la candidata de integración. En el teléfono, abrir la tarjeta desde Entregar en vista 3D, tocar «Volver» y comprobar altura y foco. Repetir en Blueprint y Despiece en horizontal y vertical. Comprobar la visibilidad y el giro del modelo con Capas abierto. [Recorrido de móvil físico](../../README.md#prueba-en-m%C3%B3vil-f%C3%ADsico-not_run-aqu%C3%AD--codexjuanma)
