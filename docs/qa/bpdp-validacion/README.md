# Validación reproducible de Blueprint 3D y Despiece 3D (C2.3)

> **ENSAYO sobre `0cb5c683` · no es la aceptación visual.** El dictamen visual anterior se mantiene: G1 está en NO-GO visual ([issue #3 del laboratorio](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab/issues/3)) hasta que haya evidencia nueva y aceptación de Codex y del propietario. Este corte mide y documenta; no cambia el producto.

## Qué es

Una matriz reproducible de lo que la decisión A-05 dejó abierto para Blueprint 3D y Despiece 3D:

- encuadre en móvil;
- paneles;
- capas;
- componente real frente a sintético;
- retorno a Entregar;
- PNG y MP4 de la misma revisión.

Complementa, sin sustituirlas, a `tests/bpdp-candidate.browser.test.cjs` y `tests/bpdp-routes.browser.test.cjs`, que ya acreditan la ruta de escritorio, la firma, la vigencia y los recursos. No las repite.

| Dato | Valor |
|---|---|
| Producto | `master` `0cb5c683bf2e3f8ca587f22ab688a5159b9d1756` (#340), sin cambios |
| Rama | `claude/qa-bpdp-validacion`, nacida de esa base |
| Proyecto | Vivienda de ejemplo (`prj_reference-home`) · revisión `2f755be470b38048b197d07e285d057de9758a9900bbd27ef92f985e12303448` |
| Entorno | Chromium 153.0.8010.12 (Playwright, `/opt/pw-browsers/chromium`), SwiftShader por CPU, Linux, Node 22.23.5, ffmpeg/ffprobe y Python con PIL para medir |
| Pantallas | Móvil vertical 390 × 844, móvil horizontal 844 × 390 y tableta 820 × 1180 (las tres táctiles); escritorio 1440 × 900 |
| Datos | Sintéticos; ninguna llamada a servicios externos |

## Cómo se reproduce

```bash
CHROME=/opt/pw-browsers/chromium node --test --test-concurrency=1 scripts/qa/bpdp-validacion/validar.cjs
```

```bash
node scripts/qa/bpdp-validacion/informe.cjs docs/qa/bpdp-validacion/ensayo/0cb5c683
```

- `BPDP_VAL_OUT=<dir>` cambia la carpeta de evidencias (por defecto `docs/qa/bpdp-validacion/ensayo/<sha8>`).
- `BPDP_VAL_SOLO=encuadre|sintetica|revision` repite solo esas pruebas. Sus filas se funden con las anteriores del mismo SHA.

La última prueba, «matriz sin filas en FAIL», falla mientras quede alguna fila en FAIL. Así la ejecución no termina en verde con hallazgos abiertos.

## Resultado del ensayo sobre `0cb5c683`

**296 PASS · 18 FAIL · 8 NOT_RUN · 8 INFO**, en 330 filas. La tabla completa está en [`ensayo/0cb5c683/MATRIZ.md`](ensayo/0cb5c683/MATRIZ.md) y los datos en [`matriz.json`](ensayo/0cb5c683/matriz.json).

| Dimensión | Resultado |
|---|---|
| Real / sintético | **PASS** en las 8 combinaciones. Distintivo «PROYECTO RUBIK · DATOS REALES» con el proyecto y «ESCENA SINTÉTICA» en las demos. 70 muros (los no derribados), 20 carpinterías, y ni estructura ni cubierta inventadas |
| Salidas | **PASS** en las 8. Lámina PNG de 3307 × 2339 px a 200 ppp, con la revisión del proyecto abierto y sin solapes en la vista previa |
| Retorno | **PASS** en las 8. «Volver» regresa a Entregar con el foco en la acción de origen, la misma posición y el mismo desplazamiento, sin tocar el proyecto |
| Misma revisión (PNG + MP4) | **PASS**, 13/13 por módulo. Lámina y vídeo comparten la revisión y la llevan en el nombre. El MP4 es H.264 1920 × 1080 y se decodifica entero. Si el proyecto cambia, los dos pasan a obsoletos a la vez y no se descargan (`STALE`). Al volver a la misma revisión, vuelven a estar vigentes |
| Idioma y errores | **PASS**. Ningún texto chino visible y ningún error de página |
| Encuadre | **FAIL** en móvil y tableta: [BD-01](HALLAZGOS.md#bd-01), [BD-03](HALLAZGOS.md#bd-03) y [BD-04](HALLAZGOS.md#bd-04). Escritorio PASS |
| Paneles | **FAIL** en móvil horizontal y tableta: [BD-02](HALLAZGOS.md#bd-02) y [BD-04](HALLAZGOS.md#bd-04). Móvil vertical y escritorio PASS |
| Capas | Funcionan en las 8 combinaciones (estado, `aria-pressed`, aislar y restaurar). Las 4 filas FAIL son la oclusión de [BD-03](HALLAZGOS.md#bd-03) y un falso positivo de la prueba ([BD-A1](HALLAZGOS.md#bd-a1)) |

Las 18 filas FAIL se clasifican así ([`HALLAZGOS.md`](HALLAZGOS.md)):

- 17 son 4 hallazgos del producto: dos de severidad alta (BD-01, la barra se sale de la ventana; BD-04, Despiece inutilizable en un teléfono apaisado) y dos de severidad media (BD-02 y BD-03);
- 1 es un falso positivo de la prueba (BD-A1).

Las filas NOT_RUN e INFO son informativas:

- **objetivo táctil de 44 px:** ningún control lo alcanza; todos superan el mínimo WCAG 2.2 de 24 px, que sí se comprueba;
- **nombre del proyecto en la marca:** en móvil vertical no se muestra;
- **caja envolvente del modelo:** sobrestima el tamaño, así que el criterio que cuenta son los centros de malla.

## Evidencias

- `ensayo/0cb5c683/<pantalla>/`, en cada pantalla y módulo:
  - `01-abierto` · `02-capas` · `03-capa-oculta` · `04-capa-aislada` · `05-firma` · `06-lamina` · `07-retorno`;
  - las cinco capturas del lienzo usadas para medir las capas;
  - la lámina descargada en esa pantalla;
  - la demo sintética.
- [`ensayo/0cb5c683/misma-revision/`](ensayo/0cb5c683/misma-revision/): para cada módulo, la lámina PNG y el MP4 (Blueprint 11,26 MB y 19,03 s; Despiece 12,21 MB y 21,53 s), tres fotogramas extraídos del MP4 (inicio, mitad y final) y `*-huellas.json` con los SHA-256, ffprobe y la firma.
- [`HOJA-A3.md`](HOJA-A3.md): la hoja A3 de Blueprint con su huella, la escala verificada en píxeles (barra de 5 m = 50,3 mm, PASS ±0,5 mm), instrucciones de impresión y la fila de registro de la impresión física.
- [`hallazgos/`](hallazgos/): las comparaciones visuales que clasifican BD-03 y BD-A1.

## No ejecutado en este entorno (NOT_RUN)

- GPU física: SwiftShader no mide el rendimiento ni los defectos de un controlador real.
- Firefox y WebKit / Safari.
- Teléfonos y tabletas físicos: la emulación táctil no sustituye al gesto real, la barra del navegador ni la zona segura.
- Impresión A3 física: el procedimiento y la fila de registro están en [`HOJA-A3.md`](HOJA-A3.md).

## Límites

- Es un ensayo sobre un SHA. No acredita una candidata ni sustituye al examen grabado.
- La medida de las capas captura el lienzo con los paneles encima: por eso detecta la oclusión de BD-03, pero también produjo el falso positivo BD-A1.
- Los umbrales son propios de esta prueba:
  - imagen distinta si cambia más del 0,5 % de los píxeles;
  - modelo legible si ocupa una parte útil del área libre;
  - mallas dentro si sus centros quedan entre la barra y el dock.
- Codex debe validarlos antes de usarlos como criterio de aceptación.

## Punto de reanudación

1. Codex revisa [`HALLAZGOS.md`](HALLAZGOS.md) y decide si BD-01 a BD-04 se corrigen antes del examen del viernes o quedan como límites declarados de la pantalla móvil.
2. Si se corrigen en una rama de producto: repetir los dos comandos de arriba sobre su SHA. Las evidencias quedan en `ensayo/<sha8>` y la matriz debe quedar sin filas FAIL salvo las aceptadas.
3. Antes de ese ensayo, corregir BD-A1 en `validar.cjs`: ocultar los paneles al capturar el lienzo y mantener aparte la comprobación de oclusión.
4. Lo físico (GPU, Safari, teléfonos y la impresión A3) lo hacen Codex o el propietario con los pasos de [`HOJA-A3.md`](HOJA-A3.md) y registran el resultado allí.
