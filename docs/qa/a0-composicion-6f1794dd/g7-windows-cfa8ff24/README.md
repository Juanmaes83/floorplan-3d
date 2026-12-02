# G7 de A0 · candidata cfa8ff24 · WebKit Windows

- Repositorio `Juanmaes83/floorplan-3d`.
- Candidata `cfa8ff2423fdbec9ba9db65e60ab5ecde2ef4091`. Árbol `6ee6c42305023b539d9431d9af1980c0126d504b`.
- Base `935189ce39be063b3108b9433678b83bd735c3d5`. El cálculo del árbol compuesto coincide con el de la candidata.
- Windows, Node 24, Playwright 1.63.0 y WebKit 26.6. Perfil persistente temporal por contexto, sin reemplazar `VideoEncoder.isConfigSupported`. Safari nativo queda NOT_RUN.
- [Expediente de Claude](https://github.com/Juanmaes83/floorplan-3d/blob/cfa8ff2423fdbec9ba9db65e60ab5ecde2ef4091/docs/qa/a0-composicion-6f1794dd/README.md) · [G7 anterior](https://github.com/Juanmaes83/floorplan-3d/blob/5e43075fc49297524879610ec27abcc169bc3c1d/docs/qa/a0-composicion-6f1794dd/g7-windows/README.md)

## Resultados

| Gate | Resultado |
|---|---|
| Escritorio 1440 × 900, batería natural | **18/18**. R1‑T05 pasó en ambos orígenes, con sus aserciones de consola. [Salida](escritores-escritorio-natural.tap) |
| Escritorio 1440 × 900, batería con traza | **17/18**. R1‑T05 pasó en ambos orígenes. La traza de 32 páginas registró **0 avisos**. R1‑T02 F0.2b terminó con `EPERM` en la limpieza del perfil temporal, tras las comprobaciones del recorrido. La batería natural lo cubrió en verde. [Salida](escritores-escritorio-traza.tap) · [Traza](escritores-escritorio-traza.jsonl) |
| Arranque bloqueado ES y EN | **2/2** en la prueba publicada y **2/2** en el control de seis segundos. Se inspeccionaron 302 fotogramas en ES y 304 en EN, sin editor ni texto en chino visible. IndexedDB conservó la revisión válida y el editor volvió a abrir el proyecto al retirar el bloqueo. [Salida de seis segundos](idioma-es-en-6s.tap) |
| Móvil emulado 390 × 844 | **18/18** al limpiar los perfiles después de salir de Node. Las primeras pasadas quedaron en 17/18 y 15/18 por `EPERM` al borrar perfiles. WebKit cerró cada contexto con normalidad en la última pasada y los 18 perfiles se eliminaron al finalizar. [Pasada válida](escritores-movil-perfil-diferido.tap) · [Limpieza](limpieza-diferida.txt) |
| Residuales de plano, 3D y ResizeObserver | **19/19**. [Salida](residuales.tap) |
| Persistencia unitaria | **15/15**. [Salida](persistence-unit.tap) |

El aviso de ResizeObserver del G7 anterior no reapareció en las baterías válidas y la instrumentación tampoco lo registró. Su origen anterior queda sin atribuir.

El control de idioma ejecutado aparte exige que el muestreador realmente alcance los seis segundos. La prueba publicada parametriza el muestreador para seis segundos y recoge su resultado a partir de 4,5 s. El preload independiente extiende la lectura y añade el recuento de fotogramas. No se editaron el producto ni las pruebas en la rama auditada.

## Reproducción

Ejecutar desde el checkout del SHA auditado, con Playwright resoluble por Node.

```powershell
$env:PW_BROWSER = 'webkit'
$env:WEBKIT_PERSISTENT_CONTEXTS = '1'
$env:WEBKIT_VIDEOENCODER_UNSUPPORTED = '0'
$env:A0_VIEWPORT = '1440x900'
$sel = (Resolve-Path 'docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs').Path
$traza = (Resolve-Path 'docs/qa/a0-composicion-6f1794dd/herramientas/ro-traza-ligera-preload.cjs').Path
$suite = 'tests/a0-writer-fence.browser.test.cjs'
$env:RO_TRAZA_OUTPUT = 'escritores-escritorio-traza.jsonl'
node --require $sel --require $traza --test --test-concurrency=1 $suite
node --require $sel --test --test-concurrency=1 $suite
node --require $sel --require <ruta-six-second-probe.cjs> --test --test-concurrency=1 '--test-name-pattern=Arranque bloqueado' $suite
$env:A0_VIEWPORT = '390x844'
node --require $sel --test --test-concurrency=1 $suite
Remove-Item Env:A0_VIEWPORT
node --require $sel --test --test-concurrency=1 tests/a0-browser-residuals.browser.test.cjs
```

El escritorio y el tamaño móvil emulado usan el mismo motor WebKit. En la evidencia de terminal se han sustituido los prefijos de ruta local por `[TEMP]`. No se copiaron los datos del proyecto ni capturas de la pantalla.

En Windows se puede diferir la limpieza de los perfiles. Crear un directorio temporal nuevo para la tanda, apuntar `TEMP`, `TMP` y `A0_ISOLATED_PROFILES` a ese mismo directorio y cargar `windows-deferred-profile-cleanup.cjs` antes del selector. El perfil sigue siendo independiente en cada contexto y se cierra con la llamada original a WebKit. Borrar solo los perfiles de esa tanda una vez cerrado Node. `windows-profile-cleanup.cjs` reproduce el intento anterior con reintentos de Node, que resultó insuficiente.

## Dictamen

**G7 dirigido PASS sobre `cfa8ff24`. GO para preparar la PR en borrador y ejecutar la CI.** El fallo de idioma quedó corregido y la batería de Windows mantiene apertura, integridad de la revisión y bloqueo del escritor obsoleto. El aviso residual del SHA anterior queda documentado como riesgo intermitente con causa pendiente de atribución. No hay CI de GitHub para este SHA. `contract` registra dos suites adicionales. Las ejecuciones Linux reportadas para esas suites suman aproximadamente cuatro minutos, de modo que conviene vigilar el límite de 45 minutos al abrir la PR.

A0, F0, C‑06 y cualquier activación conservan sus propios gates. La fusión requiere autorización sobre el SHA revisado. La prueba dirigida de Windows no sustituye la CI del corte de producto.
